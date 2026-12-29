// Right-Panel Map Viewer — Leaflet.js + OpenStreetMap + Geo-Coordinates & What3Words
// Auto-scans the active editor file for decimal/DMS coordinates and ///what.three.words pins,
// plots them on an interactive OSM map, supports clicking to drop pins & insert HTML coord
// comments, Nominatim address lookup, and optional What3Words v3 API key two-way conversion.

import { api } from './api.js';
import { escapeHTML } from './editor.js';

const W3W_KEY_STORAGE = 'ebs.w3wApiKey';

const mapState = {
  initialized: false,
  map: null,
  markersLayer: null,
  clickMarker: null,
  tileLayers: {},
  activeLayerKey: 'osm', // OpenStreetMap Street default (no API key required!)
  resizeObserver: null,
  filePins: [],         // [{ lat, lng, w3w, label, line, raw }]
  searchResults: [],    // [{ lat, lng, label, type, source }]
  selectedPin: null,    // { lat, lng, w3w, label, line }
  activeFilePath: '',
  tileErrors: 0,
  w3wApiKey: '',
  showW3WConfig: false,
  statusMsg: '',
};

let hostEl = null;
let hooks = {};

try {
  mapState.w3wApiKey = localStorage.getItem(W3W_KEY_STORAGE) || '';
} catch (_) {}

// --- Coordinate & What3Words Extraction ---

const RE_W3W = /\/\/\/([\p{L}\p{N}-]{2,}\.[\p{L}\p{N}-]{2,}\.[\p{L}\p{N}-]{2,})/gu;
// Matches decimal pairs like "-37.8191098, 145.1032874" or "41.8962° N, 12.4702° E"
const RE_DECIMAL_PAIR = /([+-]?\d{1,2}\.\d{3,8})\s*°?\s*([NS])?\s*[,;\s]\s*([+-]?\d{1,3}\.\d{3,8})\s*°?\s*([EW])?/gi;

function isValidLatLng(lat, lng) {
  return Number.isFinite(lat) && Number.isFinite(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180;
}

function cleanPinLabel(lineText, fallback) {
  let s = String(lineText || '')
    .replace(/<!--+|--+>/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/coordinates?\s*:\s*/gi, ' ')
    .replace(/what3words\s*:\s*/gi, ' ')
    .replace(RE_W3W, ' ')
    .replace(RE_DECIMAL_PAIR, ' ')
    .replace(/[;:|]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  s = s.replace(/^The address is now\s+/i, '').trim();
  if (s.length > 78) s = `${s.slice(0, 75).trim()}…`;
  return s || fallback;
}

export function extractGeoPinsFromText(text) {
  if (!text || typeof text !== 'string') return [];
  const lines = text.split(/\r?\n/);
  const pins = [];
  const seen = new Set();

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line || (line.indexOf('.') === -1 && line.indexOf('///') === -1)) continue;

    // Collect W3W on this line
    const lineW3W = [];
    RE_W3W.lastIndex = 0;
    let wm;
    while ((wm = RE_W3W.exec(line)) !== null) {
      const words = wm[1].toLowerCase();
      if (!lineW3W.includes(words)) lineW3W.push(words);
    }

    // Collect decimal coordinates on this line
    const lineCoords = [];
    RE_DECIMAL_PAIR.lastIndex = 0;
    let cm;
    while ((cm = RE_DECIMAL_PAIR.exec(line)) !== null) {
      let lat = parseFloat(cm[1]);
      let lng = parseFloat(cm[3]);
      const ns = (cm[2] || '').toUpperCase();
      const ew = (cm[4] || '').toUpperCase();
      if (ns === 'S' && lat > 0) lat = -lat;
      if (ns === 'N' && lat < 0) lat = -lat;
      if (ew === 'W' && lng > 0) lng = -lng;
      if (ew === 'E' && lng < 0) lng = -lng;
      if (isValidLatLng(lat, lng)) {
        // Avoid accidental CSS/version matches like "1.234 5.678" inside style declarations
        const before = line.slice(Math.max(0, cm.index - 24), cm.index);
        if (/(?:rgba?|hsla?|matrix|cubic-bezier|translate|scale|viewBox)\s*\([^)]*$/i.test(before)) continue;
        lineCoords.push({ lat, lng, raw: cm[0] });
      }
    }

    if (lineCoords.length > 0) {
      lineCoords.forEach((c, idx) => {
        const w3w = lineW3W[idx] || (lineCoords.length === 1 ? lineW3W[0] || '' : '');
        const key = `${c.lat.toFixed(5)},${c.lng.toFixed(5)},${w3w}`;
        if (seen.has(key)) return;
        seen.add(key);
        pins.push({
          lat: c.lat,
          lng: c.lng,
          w3w,
          label: cleanPinLabel(line, `${c.lat.toFixed(5)}, ${c.lng.toFixed(5)}`),
          line: i + 1,
          raw: c.raw,
        });
      });
      // Any leftover W3W on the same line without paired coords
      for (let j = lineCoords.length; j < lineW3W.length; j++) {
        const key = `w3w:${lineW3W[j]}`;
        if (seen.has(key)) continue;
        seen.add(key);
        pins.push({
          lat: null,
          lng: null,
          w3w: lineW3W[j],
          label: cleanPinLabel(line, `///${lineW3W[j]}`),
          line: i + 1,
          raw: `///${lineW3W[j]}`,
        });
      }
    } else if (lineW3W.length > 0) {
      lineW3W.forEach((w) => {
        const key = `w3w:${w}`;
        if (seen.has(key)) return;
        seen.add(key);
        pins.push({
          lat: null,
          lng: null,
          w3w: w,
          label: cleanPinLabel(line, `///${w}`),
          line: i + 1,
          raw: `///${w}`,
        });
      });
    }
  }
  return pins;
}

// --- Network Lookups (OSM Nominatim + Optional What3Words API v3) ---

async function lookupW3WToCoords(words) {
  const clean = String(words || '').replace(/^\/+/, '').trim().toLowerCase();
  if (!mapState.w3wApiKey) {
    return { error: 'no-key', words: clean };
  }
  const url = `https://api.what3words.com/v3/convert-to-coordinates?words=${encodeURIComponent(clean)}&key=${encodeURIComponent(mapState.w3wApiKey)}`;
  const res = await fetch(url);
  const data = await res.json();
  if (!res.ok || data.error) {
    throw new Error(data.error?.message || `HTTP ${res.status}`);
  }
  return {
    lat: data.coordinates?.lat,
    lng: data.coordinates?.lng,
    words: data.words || clean,
    nearestPlace: data.nearestPlace || '',
    country: data.country || '',
  };
}

async function lookupCoordsToW3W(lat, lng) {
  if (!mapState.w3wApiKey) return null;
  const url = `https://api.what3words.com/v3/convert-to-3wa?coordinates=${lat.toFixed(6)},${lng.toFixed(6)}&key=${encodeURIComponent(mapState.w3wApiKey)}`;
  const res = await fetch(url);
  const data = await res.json();
  if (!res.ok || data.error) return null;
  return { words: data.words || '', nearestPlace: data.nearestPlace || '' };
}

async function lookupPlaceSearch(query) {
  // Primary: native Wails Go RPC (Nominatim + Komoot Photon OSM fallback, bypasses WebView2 fetch quirks!)
  if (typeof api.geocodeMapPlace === 'function') {
    const arr = await api.geocodeMapPlace(query);
    if (Array.isArray(arr)) {
      return arr
        .map((r) => ({
          lat: Number(r.lat),
          lng: Number(r.lng ?? r.lon),
          label: r.label || r.display_name || query,
          type: r.type || '',
          source: r.source || 'OSM',
        }))
        .filter((r) => isValidLatLng(r.lat, r.lng));
    }
  }
  const url = `/map-geocode?q=${encodeURIComponent(query)}`;
  const res = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error(`Geocode HTTP ${res.status}`);
  const arr = await res.json();
  if (!Array.isArray(arr)) return [];
  return arr
    .map((r) => ({
      lat: parseFloat(r.lat),
      lng: parseFloat(r.lng ?? r.lon),
      label: r.label || r.display_name || query,
      type: r.type || '',
      source: r.source || 'OSM',
    }))
    .filter((r) => isValidLatLng(r.lat, r.lng));
}

// --- Leaflet Map Lifecycle ---

function makePinIcon(color = '#b91c1c') {
  if (!window.L) return undefined;
  return window.L.divIcon({
    className: 'mp-leaflet-pin',
    html: `<svg width="24" height="32" viewBox="0 0 24 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M12 1C5.9 1 1 5.9 1 12c0 8.2 11 19 11 19s11-10.8 11-19C23 5.9 18.1 1 12 1z" fill="${color}" stroke="#ffffff" stroke-width="2"/>
      <circle cx="12" cy="11.5" r="4" fill="#ffffff"/>
    </svg>`,
    iconSize: [24, 32],
    iconAnchor: [12, 31],
    popupAnchor: [0, -28],
  });
}

function ensureLeafletMap() {
  const canvas = hostEl?.querySelector('#mp-map-canvas');
  if (!canvas) return;
  if (mapState.map) {
    setTimeout(() => mapState.map?.invalidateSize(), 60);
    return;
  }
  if (!window.L) {
    canvas.innerHTML = `<div class="mp-offline-box">Leaflet library not loaded. Coordinate &amp; What3Words links still work below.</div>`;
    return;
  }

  const L = window.L;
  const map = L.map(canvas, {
    center: [45.0, 12.0],
    zoom: 3,
    zoomControl: true,
    attributionControl: true,
  });

  // Route tiles through Studio's compliant local Go proxy (/map-tile/...) with honest User-Agent & caching
  // so WebView2's wails:// origin never triggers OpenStreetMap's Tile Usage Policy block!
  const cartoLayer = L.tileLayer('/map-tile/carto/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; OpenStreetMap &copy; CARTO',
  });
  const osmLayer = L.tileLayer('/map-tile/osm/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; OpenStreetMap contributors',
  });
  const topoLayer = L.tileLayer('/map-tile/topo/{z}/{x}/{y}.png', {
    maxZoom: 17,
    attribution: '&copy; OpenStreetMap, SRTM | OpenTopoMap',
  });

  const onTileError = () => {
    mapState.tileErrors++;
    const banner = hostEl?.querySelector('#mp-offline-banner');
    if (banner && mapState.tileErrors >= 3) {
      banner.classList.remove('hidden');
    }
  };
  const onTileLoad = () => {
    mapState.tileErrors = 0;
    hostEl?.querySelector('#mp-offline-banner')?.classList.add('hidden');
  };
  [osmLayer, topoLayer, cartoLayer].forEach((tl) => {
    tl.on('tileerror', onTileError);
    tl.on('tileload', onTileLoad);
  });

  mapState.tileLayers = { osm: osmLayer, topo: topoLayer, carto: cartoLayer };
  (mapState.tileLayers[mapState.activeLayerKey] || osmLayer).addTo(map);
  mapState.markersLayer = L.layerGroup().addTo(map);
  mapState.map = map;

  map.on('click', async (ev) => {
    const lat = Number(ev.latlng.lat.toFixed(7));
    const lng = Number(ev.latlng.lng.toFixed(7));
    const pin = { lat, lng, w3w: '', label: 'Dropped Pin', line: 0 };
    selectPin(pin, false);
    dropClickMarker(pin);
    if (mapState.w3wApiKey) {
      setStatus('Resolving What3Words…');
      try {
        const res = await lookupCoordsToW3W(lat, lng);
        if (res && res.words) {
          pin.w3w = res.words;
          if (res.nearestPlace) pin.label = `Near ${res.nearestPlace}`;
          selectPin(pin, false);
          dropClickMarker(pin);
          setStatus(`Resolved ///${res.words}`);
        }
      } catch (_) {
        setStatus('');
      }
    }
  });

  if (typeof ResizeObserver !== 'undefined') {
    mapState.resizeObserver?.disconnect();
    mapState.resizeObserver = new ResizeObserver(() => {
      mapState.map?.invalidateSize();
    });
    mapState.resizeObserver.observe(canvas);
  }
  setTimeout(() => map.invalidateSize(), 100);
}

function dropClickMarker(pin) {
  if (!mapState.map || !window.L || !isValidLatLng(pin.lat, pin.lng)) return;
  if (mapState.clickMarker) {
    mapState.clickMarker.remove();
    mapState.clickMarker = null;
  }
  const popupHtml = `<strong>${escapeHTML(pin.label || 'Dropped Pin')}</strong><br/><code>${pin.lat.toFixed(6)}, ${pin.lng.toFixed(6)}</code>${pin.w3w ? `<br/><code>///${escapeHTML(pin.w3w)}</code>` : ''}`;
  mapState.clickMarker = window.L.marker([pin.lat, pin.lng], { icon: makePinIcon('#2563eb') })
    .addTo(mapState.map)
    .bindPopup(popupHtml)
    .openPopup();
}

function plotFileMarkers(fitBounds = true) {
  if (!mapState.map || !mapState.markersLayer || !window.L) return;
  mapState.markersLayer.clearLayers();
  const validCoords = [];

  mapState.filePins.forEach((pin) => {
    if (!isValidLatLng(pin.lat, pin.lng)) return;
    validCoords.push([pin.lat, pin.lng]);
    const popupHtml = `
      <strong>${escapeHTML(pin.label)}</strong>
      <div style="font-size:11px;margin-top:3px"><code>${pin.lat.toFixed(6)}, ${pin.lng.toFixed(6)}</code></div>
      ${pin.w3w ? `<div style="font-size:11px"><code>///${escapeHTML(pin.w3w)}</code></div>` : ''}
      ${pin.line ? `<div style="font-size:10.5px;opacity:0.8">Line ${pin.line}</div>` : ''}
    `;
    const m = window.L.marker([pin.lat, pin.lng], { icon: makePinIcon('#b91c1c') })
      .addTo(mapState.markersLayer)
      .bindPopup(popupHtml);
    m.on('click', () => {
      selectPin(pin, false);
    });
  });

  if (fitBounds && validCoords.length === 1) {
    mapState.map.setView(validCoords[0], 15, { animate: true });
    selectPin(mapState.filePins.find((p) => isValidLatLng(p.lat, p.lng)), false);
  } else if (fitBounds && validCoords.length > 1) {
    mapState.map.fitBounds(validCoords, { padding: [32, 32], maxZoom: 15 });
  }
}

function setStatus(msg) {
  mapState.statusMsg = msg || '';
  const el = hostEl?.querySelector('#mp-status-msg');
  if (el) {
    el.textContent = mapState.statusMsg;
    el.classList.toggle('hidden', !mapState.statusMsg);
  }
}

function selectPin(pin, fly = true) {
  mapState.selectedPin = pin || null;
  if (fly && pin && isValidLatLng(pin.lat, pin.lng) && mapState.map) {
    mapState.map.setView([pin.lat, pin.lng], Math.max(mapState.map.getZoom(), 15), { animate: true });
  }
  renderSelectedPinCard();
  renderFilePinsList();
}

function buildCoordComment(pin) {
  const parts = [];
  if (pin.label && pin.label !== 'Dropped Pin' && !/^-?\d/.test(pin.label)) parts.push(pin.label);
  if (isValidLatLng(pin.lat, pin.lng)) parts.push(`coordinates: ${pin.lat.toFixed(7)}, ${pin.lng.toFixed(7)}`);
  if (pin.w3w) parts.push(`What3Words: ///${pin.w3w}`);
  return `<!-- ${parts.join('; ')} -->`;
}

function renderSelectedPinCard() {
  const el = hostEl?.querySelector('#mp-selected-card');
  if (!el) return;
  const p = mapState.selectedPin;
  if (!p) {
    el.innerHTML = `<div class="mp-empty-hint">Click anywhere on the map to drop a pin, search a place / coordinates / <code>///what.three.words</code>, or click a pin detected in your active chapter.</div>`;
    return;
  }
  const hasCoords = isValidLatLng(p.lat, p.lng);
  const coordStr = hasCoords ? `${p.lat.toFixed(6)}, ${p.lng.toFixed(6)}` : 'Coordinates not yet resolved';
  const encLbl = encodeURIComponent(p.label || coordStr);
  const extMaps = hasCoords ? [
    { label: 'Google Maps', url: `https://www.google.com/maps/search/?api=1&query=${p.lat},${p.lng}` },
    { label: 'Bing Maps', url: `https://www.bing.com/maps?cp=${p.lat}~${p.lng}&lvl=16&sp=point.${p.lat}_${p.lng}_${encLbl}` },
    { label: 'OSM (Web)', url: `https://www.openstreetmap.org/?mlat=${p.lat}&mlon=${p.lng}#map=16/${p.lat}/${p.lng}` },
    { label: 'Apple Maps', url: `https://maps.apple.com/?ll=${p.lat},${p.lng}&q=${encLbl}` },
    { label: 'HERE WeGo', url: `https://wego.here.com/?map=${p.lat},${p.lng},16,normal` },
    { label: 'Ordnance Survey', url: `https://explore.osmaps.com/?lat=${p.lat}&lon=${p.lng}&zoom=15` },
  ] : [];
  if (p.w3w) {
    extMaps.push({ label: 'What3Words', url: `https://what3words.com/${encodeURIComponent(p.w3w)}` });
  }

  el.innerHTML = `
    <div class="mp-sel-title">${escapeHTML(p.label || 'Location')}</div>
    <div class="mp-sel-meta">
      <span>📍 <code>${escapeHTML(coordStr)}</code></span>
      ${p.w3w ? `<span class="mp-w3w-pill">///${escapeHTML(p.w3w)}</span>` : ''}
      ${p.line ? `<span class="mp-line-pill">Ln ${p.line}</span>` : ''}
    </div>
    <div class="mp-sel-actions">
      <button class="btn btn-sm" id="mp-act-insert" title="Insert HTML comment with coordinates/What3Words at cursor">+ Insert Comment</button>
      <button class="btn btn-sm" id="mp-act-copy" title="Copy coordinates to clipboard">Copy</button>
      ${p.line ? `<button class="btn btn-sm" id="mp-act-jump" title="Jump to Line ${p.line} in active editor">Go to Ln ${p.line}</button>` : ''}
    </div>
    ${extMaps.length ? `
      <div class="mp-sel-actions" style="margin-top:5px;gap:4px">
        ${extMaps.map((m) => `<button type="button" class="btn btn-sm mp-ext-link" data-ext-map-url="${escapeHTML(m.url)}" title="Open in web browser: ${escapeHTML(m.label)}">${escapeHTML(m.label)} ↗</button>`).join('')}
      </div>
    ` : ''}
  `;

  el.querySelectorAll('[data-ext-map-url]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const url = btn.dataset.extMapUrl;
      if (url && typeof api.openExternalURL === 'function') {
        api.openExternalURL(url).catch(() => window.open(url, '_blank', 'noopener'));
      } else if (url) {
        window.open(url, '_blank', 'noopener');
      }
    });
  });

  el.querySelector('#mp-act-insert')?.addEventListener('click', () => {
    const comment = buildCoordComment(p);
    hooks.onInsertText?.(comment);
  });
  el.querySelector('#mp-act-copy')?.addEventListener('click', () => {
    const txt = hasCoords ? `${p.lat.toFixed(7)}, ${p.lng.toFixed(7)}${p.w3w ? ` (///${p.w3w})` : ''}` : `///${p.w3w}`;
    navigator.clipboard?.writeText(txt).catch(() => {});
    hooks.toast?.(`Copied ${txt}`);
  });
  el.querySelector('#mp-act-jump')?.addEventListener('click', () => {
    if (p.line) hooks.onJumpToLine?.(p.line);
  });
}

function renderFilePinsList() {
  const el = hostEl?.querySelector('#mp-file-pins');
  if (!el) return;
  const countBadge = hostEl?.querySelector('#mp-pins-count');
  if (countBadge) countBadge.textContent = String(mapState.filePins.length);

  if (!mapState.filePins.length) {
    el.innerHTML = `<div class="mp-empty-hint">No geo-coordinates or <code>///what.three.words</code> found in this file yet.<br/><span style="opacity:0.75">Tip: Comments like <code>&lt;!-- -37.8191, 145.1032; ///ranch.noon.hogs --&gt;</code> appear automatically!</span></div>`;
    return;
  }

  el.innerHTML = mapState.filePins.map((p, idx) => {
    const active = mapState.selectedPin && mapState.selectedPin.line === p.line && mapState.selectedPin.raw === p.raw;
    const hasCoords = isValidLatLng(p.lat, p.lng);
    return `
      <div class="mp-pin-item ${active ? 'active' : ''}" data-pin-idx="${idx}">
        <div class="mp-pin-item-top">
          <span class="mp-pin-label">${escapeHTML(p.label)}</span>
          <span class="mp-line-pill">Ln ${p.line}</span>
        </div>
        <div class="mp-pin-item-sub">
          ${hasCoords ? `<code>${p.lat.toFixed(5)}, ${p.lng.toFixed(5)}</code>` : '<span style="opacity:0.75">Click to look up</span>'}
          ${p.w3w ? `<span class="mp-w3w-pill">///${escapeHTML(p.w3w)}</span>` : ''}
        </div>
      </div>
    `;
  }).join('');

  el.querySelectorAll('.mp-pin-item[data-pin-idx]').forEach((row) => {
    row.addEventListener('click', async () => {
      const p = mapState.filePins[Number(row.dataset.pinIdx)];
      if (!p) return;
      if (isValidLatLng(p.lat, p.lng)) {
        selectPin(p, true);
        dropClickMarker(p);
      } else if (p.w3w) {
        await handleUnifiedSearch(`///${p.w3w}`, p);
      }
      if (p.line) hooks.onJumpToLine?.(p.line);
    });
  });
}

async function handleUnifiedSearch(rawQuery, existingPin = null) {
  const q = String(rawQuery || '').trim();
  if (!q) return;

  // 1) Direct decimal lat, lng?
  const dm = q.match(/^([+-]?\d{1,2}(?:\.\d+)?)\s*°?\s*([NS])?\s*[,;\s]\s*([+-]?\d{1,3}(?:\.\d+)?)\s*°?\s*([EW])?$/i);
  if (dm) {
    let lat = parseFloat(dm[1]);
    let lng = parseFloat(dm[3]);
    if ((dm[2] || '').toUpperCase() === 'S' && lat > 0) lat = -lat;
    if ((dm[4] || '').toUpperCase() === 'W' && lng > 0) lng = -lng;
    if (isValidLatLng(lat, lng)) {
      const pin = { lat, lng, w3w: '', label: `${lat.toFixed(5)}, ${lng.toFixed(5)}`, line: 0 };
      setStatus('');
      selectPin(pin, true);
      dropClickMarker(pin);
      return;
    }
  }

  // 2) What3Words address (///word.word.word or word.word.word)?
  const w3m = q.match(/^(?:\/\/\/)?([\p{L}\p{N}-]{2,}\.[\p{L}\p{N}-]{2,}\.[\p{L}\p{N}-]{2,})$/u);
  if (w3m) {
    const words = w3m[1].toLowerCase();
    if (!mapState.w3wApiKey) {
      const pin = existingPin || { lat: null, lng: null, w3w: words, label: `What3Words ///${words}`, line: 0 };
      selectPin(pin, false);
      setStatus(`Add a free What3Words API key (⚙) for in-map geocoding, or click W3W ↗ to open ///${words}.`);
      return;
    }
    setStatus(`Geocoding ///${words} via What3Words API…`);
    try {
      const res = await lookupW3WToCoords(words);
      if (isValidLatLng(res.lat, res.lng)) {
        const pin = existingPin
          ? { ...existingPin, lat: res.lat, lng: res.lng, w3w: res.words }
          : { lat: res.lat, lng: res.lng, w3w: res.words, label: res.nearestPlace ? `${res.nearestPlace} (${res.country})` : `///${res.words}`, line: 0 };
        setStatus(`Found ///${res.words} (${res.nearestPlace || 'What3Words'})`);
        selectPin(pin, true);
        dropClickMarker(pin);
      }
    } catch (err) {
      setStatus(`What3Words lookup failed: ${err.message || err}`);
    }
    return;
  }

  // 3) Place name / street address via OpenStreetMap Nominatim + Photon fallback
  mapState.searchResults = [];
  renderSearchResults();
  setStatus(`Searching OpenStreetMap for “${q}”…`);
  try {
    const hits = await lookupPlaceSearch(q);
    if (!hits || !hits.length) {
      setStatus(`No OpenStreetMap results for “${q}”. Try a broader town/street name or decimal lat, lng.`);
      return;
    }
    mapState.searchResults = hits;
    renderSearchResults();
    const hit = hits[0];
    const pin = { lat: hit.lat, lng: hit.lng, w3w: '', label: hit.label, line: 0 };
    setStatus(hits.length > 1 ? `Found ${hits.length} matches (${hit.source}) — showing top hit` : `Found via ${hit.source}`);
    selectPin(pin, true);
    dropClickMarker(pin);
  } catch (err) {
    setStatus(`Map search error: ${err?.message || err}`);
  }
}

function renderSearchResults() {
  const box = hostEl?.querySelector('#mp-search-results');
  if (!box) return;
  if (!mapState.searchResults || mapState.searchResults.length <= 1) {
    box.classList.add('hidden');
    box.innerHTML = '';
    return;
  }
  box.classList.remove('hidden');
  box.innerHTML = mapState.searchResults.map((h, i) => `
    <button type="button" class="mp-search-hit" data-sr-idx="${i}" title="${escapeHTML(h.label)}">
      <span class="mp-search-hit-label">${escapeHTML(h.label)}</span>
      <span class="mp-search-hit-coord">${h.lat.toFixed(4)}, ${h.lng.toFixed(4)}</span>
    </button>
  `).join('');
  box.querySelectorAll('[data-sr-idx]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const h = mapState.searchResults[Number(btn.dataset.srIdx)];
      if (!h) return;
      const pin = { lat: h.lat, lng: h.lng, w3w: '', label: h.label, line: 0 };
      selectPin(pin, true);
      dropClickMarker(pin);
      box.classList.add('hidden');
    });
  });
}

function renderPanelShell() {
  if (!hostEl) return;
  hostEl.innerHTML = `
    <div class="sv-header mp-header">
      <div class="sv-title-row">
        <div style="display:flex;align-items:center;gap:5px">
          <strong style="font-size:12px">Map Viewer</strong>
          <span class="mp-osm-badge">OSM · W3W</span>
        </div>
        <div style="display:flex;align-items:center;gap:4px">
          <button class="icon-mini" id="mp-btn-rescan" title="Re-scan Active File for Coordinates &amp; What3Words">↻</button>
          <button class="icon-mini" id="mp-btn-w3w-cfg" title="Optional What3Words API Key Settings">⚙</button>
          <button class="icon-mini" id="mp-btn-close" title="Close Map Viewer (Ctrl+Alt+M)">✕</button>
        </div>
      </div>
      <form class="mp-search-row" id="mp-search-form">
        <input type="text" id="mp-search-input" placeholder="Place, lat,lng, or ///word.word.word…" autocomplete="off" spellcheck="false" />
        <button type="submit" class="btn btn-sm btn-primary">Go</button>
      </form>
      <div class="mp-layer-row">
        <button type="button" class="sv-tab-btn ${mapState.activeLayerKey === 'osm' ? 'active' : ''}" data-mp-layer="osm">OSM Street</button>
        <button type="button" class="sv-tab-btn ${mapState.activeLayerKey === 'topo' ? 'active' : ''}" data-mp-layer="topo">OpenTopo</button>
        <button type="button" class="sv-tab-btn ${mapState.activeLayerKey === 'carto' ? 'active' : ''}" data-mp-layer="carto" title="CARTO Voyager (may require external access)">Voyager</button>
      </div>
      <div class="mp-search-results hidden" id="mp-search-results"></div>
      <div class="mp-w3w-cfg hidden" id="mp-w3w-cfg-box">
        <label style="font-size:10.5px;color:var(--fg-muted)">Optional What3Words v3 API Key (for live ///3wa ↔ lat/lng inside map):</label>
        <div style="display:flex;gap:4px;margin-top:4px">
          <input type="password" id="mp-w3w-key-input" placeholder="Paste W3W API key (stored locally)" value="${escapeHTML(mapState.w3wApiKey)}" style="flex:1;font-size:11px;padding:3px 6px" />
          <button type="button" class="btn btn-sm" id="mp-w3w-key-save">Save</button>
        </div>
      </div>
      <div class="mp-status-msg hidden" id="mp-status-msg"></div>
    </div>

    <div class="mp-map-wrap">
      <div id="mp-map-canvas" class="mp-map-canvas"></div>
      <div id="mp-offline-banner" class="mp-offline-banner hidden">Offline / tile server unreachable — coordinates, file pins &amp; external links still work.</div>
    </div>

    <div class="mp-body">
      <div class="mp-section-head">Selected Pin</div>
      <div id="mp-selected-card" class="mp-selected-card"></div>

      <div class="mp-section-head" style="margin-top:8px">
        <span>Pins in Active File</span>
        <span class="mp-count-pill" id="mp-pins-count">0</span>
      </div>
      <div id="mp-file-pins" class="mp-file-pins"></div>
    </div>
  `;

  hostEl.querySelector('#mp-btn-close')?.addEventListener('click', () => hooks.onClose?.());
  hostEl.querySelector('#mp-btn-rescan')?.addEventListener('click', () => {
    refreshMapPanelFromEditor(true);
    hooks.toast?.(`Scanned active file: ${mapState.filePins.length} location pin(s) found`);
  });
  hostEl.querySelector('#mp-btn-w3w-cfg')?.addEventListener('click', () => {
    mapState.showW3WConfig = !mapState.showW3WConfig;
    hostEl.querySelector('#mp-w3w-cfg-box')?.classList.toggle('hidden', !mapState.showW3WConfig);
  });
  hostEl.querySelector('#mp-w3w-key-save')?.addEventListener('click', () => {
    const val = (hostEl.querySelector('#mp-w3w-key-input')?.value || '').trim();
    mapState.w3wApiKey = val;
    try {
      if (val) localStorage.setItem(W3W_KEY_STORAGE, val);
      else localStorage.removeItem(W3W_KEY_STORAGE);
    } catch (_) {}
    hostEl.querySelector('#mp-w3w-cfg-box')?.classList.add('hidden');
    mapState.showW3WConfig = false;
    hooks.toast?.(val ? 'Saved What3Words API key locally' : 'Cleared What3Words API key');
  });

  hostEl.querySelector('#mp-search-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const inp = hostEl.querySelector('#mp-search-input');
    handleUnifiedSearch(inp?.value || '');
  });

  hostEl.querySelectorAll('[data-mp-layer]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.mpLayer;
      if (!mapState.map || !mapState.tileLayers[key]) return;
      Object.values(mapState.tileLayers).forEach((tl) => {
        if (mapState.map.hasLayer(tl)) mapState.map.removeLayer(tl);
      });
      mapState.tileLayers[key].addTo(mapState.map);
      mapState.activeLayerKey = key;
      hostEl.querySelectorAll('[data-mp-layer]').forEach((b) => b.classList.toggle('active', b === btn));
    });
  });
}

export function initMapPanel(container, panelHooks = {}) {
  hostEl = container;
  hooks = panelHooks;
  if (!mapState.initialized) {
    renderPanelShell();
    mapState.initialized = true;
  }
  ensureLeafletMap();
  refreshMapPanelFromEditor(true);
}

export function refreshMapPanelFromEditor(fitBounds = false) {
  if (!mapState.initialized || !hostEl) return;
  const info = hooks.getActiveEditorContent?.() || { path: '', content: '' };
  const fileChanged = info.path !== mapState.activeFilePath;
  mapState.activeFilePath = info.path || '';
  mapState.filePins = extractGeoPinsFromText(info.content || '');
  renderFilePinsList();
  renderSelectedPinCard();
  if (mapState.map) {
    plotFileMarkers(fitBounds || fileChanged);
    setTimeout(() => mapState.map?.invalidateSize(), 60);
  }
}

export function openMapPanelQuery(query) {
  if (!mapState.initialized) return;
  const inp = hostEl?.querySelector('#mp-search-input');
  if (inp) inp.value = query || '';
  if (query) handleUnifiedSearch(query);
}
