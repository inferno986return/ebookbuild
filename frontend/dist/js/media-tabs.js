// Dedicated asset inspection tabs:
//   1. Font Previewer  (.ttf .otf .woff .woff2) — live specimen, waterfall, glyph map, metadata, @font-face CSS
//   2. Image Previewer (.png .apng .jpg .gif .webp .avif .bmp .ico) — transparency, animation, zoom, metadata & EXIF

import { api } from './api.js';
import { escapeHTML } from './editor.js';

// =============================================================================
// 1. FONT PREVIEWER
// =============================================================================
const FONT_DEFAULT_SAMPLE =
  'The quick brown fox jumps over the lazy dog. Pack my box with five dozen liquor jugs.\n' +
  '\u201CJosh\u2019s height was 5\u20327\u2033.\u201D \u2014 "Josh\'s height was 5\'7\'\'." Sphinx of black quartz, judge my vow! 0123456789';

const GLYPH_GROUPS = [
  ['Uppercase', 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'],
  ['Lowercase', 'abcdefghijklmnopqrstuvwxyz'],
  ['Figures', '0123456789'],
  ['Punctuation', '!"#$%&\'()*+,-./:;<=>?@[\\]^_`{|}~'],
  ['Quotes, Dashes & Primes', '\u2018\u2019\u201C\u201D\u2032\u2033\u2013\u2014\u2026\u00AB\u00BB\u2039\u203A\u00B7\u2022'],
  ['Latin-1 Accents', '\u00C0\u00C1\u00C2\u00C3\u00C4\u00C5\u00C6\u00C7\u00C8\u00C9\u00CA\u00CB\u00CC\u00CD\u00CE\u00CF\u00D1\u00D2\u00D3\u00D4\u00D5\u00D6\u00D8\u00D9\u00DA\u00DB\u00DC\u00DD\u00DF\u00E0\u00E1\u00E2\u00E3\u00E4\u00E5\u00E6\u00E7\u00E8\u00E9\u00EA\u00EB\u00EC\u00ED\u00EE\u00EF\u00F1\u00F2\u00F3\u00F4\u00F5\u00F6\u00F8\u00F9\u00FA\u00FB\u00FC\u00FD\u00FF'],
  ['Esperanto & Extended Latin', '\u0108\u0109\u011C\u011D\u0124\u0125\u0134\u0135\u015C\u015D\u016C\u016D\u0141\u0142\u0152\u0153\u0160\u0161\u017D\u017E'],
  ['Symbols & Currency', '\u00A9\u00AE\u2122\u00A7\u00B6\u2020\u2021\u00B0\u00B1\u00D7\u00F7\u20AC\u00A3\u00A5\u00A2\u2116\u2190\u2192\u2191\u2193'],
  ['Ligatures', '\uFB00\uFB01\uFB02\uFB03\uFB04'],
];

const OT_FEATURE_LABELS = {
  liga: 'Ligatures', dlig: 'Discretionary Lig.', smcp: 'Small Caps', c2sc: 'Caps to Small Caps',
  onum: 'Oldstyle Figures', lnum: 'Lining Figures', tnum: 'Tabular Figures', pnum: 'Proportional Figures',
  frac: 'Fractions', sups: 'Superscript', subs: 'Subscript', swsh: 'Swashes', salt: 'Stylistic Alts',
  kern: 'Kerning', zero: 'Slashed Zero', case: 'Case-Sensitive Forms', calt: 'Contextual Alts',
};
const TOGGLEABLE_FEATURES = ['liga', 'dlig', 'smcp', 'c2sc', 'onum', 'lnum', 'tnum', 'pnum', 'frac', 'sups', 'subs', 'swsh', 'salt', 'zero', 'case', 'calt'];

function fontFormatHint(fi) {
  const m = (fi.mimeType || '').toLowerCase();
  const ext = String(fi.fileName || fi.filePath || '').toLowerCase();
  if (m.includes('woff2') || ext.endsWith('.woff2')) return 'woff2';
  if (m.includes('woff') || ext.endsWith('.woff')) return 'woff';
  if (m.includes('otf') || m.includes('opentype') || ext.endsWith('.otf')) return 'opentype';
  return 'truetype';
}

function fontFamilyToken(fi) {
  const tail = String(fi.url || fi.fileName).split('/').pop();
  return `StudioPreview-${tail.replace(/[^A-Za-z0-9_-]/g, '')}`;
}

function resolveFontAssetURL(rawUrl) {
  if (!rawUrl) return '';
  if (/^(?:https?:|data:|blob:)/i.test(rawUrl)) return rawUrl;
  const origin = (typeof window !== 'undefined' && window.location?.origin) ? window.location.origin : '';
  return origin ? `${origin}${rawUrl.startsWith('/') ? '' : '/'}${rawUrl}` : rawUrl;
}

function buildFontFaceCSS(fi, forExport = false) {
  const wAxis = (fi.axes || []).find((a) => a.tag === 'wght');
  const family = forExport ? (fi.family || fi.fileName) : fontFamilyToken(fi);
  if (forExport) {
    const weight = wAxis ? `${Math.round(wAxis.min)} ${Math.round(wAxis.max)}` : String(fi.weightClass || 400);
    return `@font-face {\n  font-family: "${family}";\n  src: url("../fonts/${fi.fileName}") format("${fontFormatHint(fi)}");\n  font-weight: ${weight};\n  font-style: ${fi.isItalic ? 'italic' : 'normal'};\n  font-display: swap;\n}`;
  }
  // For live preview: omit brittle format() & allow full weight range so OTF CFF fonts (like Calluna)
  // NEVER get rejected or fall back to sans-serif!
  const src = resolveFontAssetURL(fi.url);
  return `@font-face {\n  font-family: "${family}";\n  src: url("${src}");\n  font-weight: 100 900;\n  font-style: normal;\n  font-display: swap;\n}`;
}

const FONT_BOOK_PRESETS = [
  { id: 'pangram', label: 'Classic Pangrams & Primes (5′7″)', text: FONT_DEFAULT_SAMPLE },
  { id: 'web-gen1', label: '📜 Genesis 1:1–5 (Offline WEB Bible)', webRef: 'Genesis 1:1-5' },
  { id: 'web-ps23', label: '📜 Psalm 23 (Offline WEB Bible)', webRef: 'Psalms 23:1-6' },
  { id: 'web-eccl3', label: '📜 Ecclesiastes 3:1–8 (Offline WEB Bible)', webRef: 'Ecclesiastes 3:1-8' },
  { id: 'web-john1', label: '📜 John 1:1–5 (Offline WEB Bible)', webRef: 'John 1:1-5' },
  { id: 'web-1cor13', label: '📜 1 Corinthians 13:1–7 (Offline WEB Bible)', webRef: '1 Corinthians 13:1-7' },
  { id: 'web-rev21', label: '📜 Revelation 21:1–4 (Offline WEB Bible)', webRef: 'Revelation 21:1-4' },
  { id: 'eo-unua', label: '★ Esperanto (Ĉapelo & Hoko Test)', text: 'Eĥoŝanĝo ĉiuĵaŭde! La internacia lingvo Esperanto havas ĉapelojn (ĉ, ĝ, ĥ, ĵ, ŝ) kaj hokon (ŭ). “Ĉiurilate bela libro. Stilo vere internacia.”' },
  { id: 'koine', label: '☧ Koine Greek (John 1:1 Polytonic)', text: 'Ἐν ἀρχῇ ἦν ὁ Λόγος, καὶ ὁ Λόγος ἦν πρὸς τὸν Θεόν, καὶ Θεὸς ἦν ὁ Λόγος.' },
];

export function renderFontPreviewTab(container, tab, hooks) {
  const fi = tab.fontInfo;
  if (!fi) {
    container.innerHTML = '<div class="empty-state">No font loaded.</div>';
    return;
  }
  if (!tab.fontState) {
    const wAxis = (fi.axes || []).find((a) => a.tag === 'wght');
    const axisVals = {};
    (fi.axes || []).forEach((a) => { axisVals[a.tag] = a.default; });
    tab.fontState = {
      sub: 'specimen',      // specimen | waterfall | glyphs | meta
      theme: 'light',       // macOS Font Book crisp Paper default (light | sepia | paperwhite | dark)
      preset: 'pangram',
      size: 38,
      weight: wAxis ? Math.round(wAxis.default) : (fi.weightClass || 400),
      lineHeight: 1.4,
      tracking: 0,
      text: FONT_DEFAULT_SAMPLE,
      features: { liga: true, kern: true },
      axisVals,
      glyph: 'A',
      loadStatus: 'loading',
    };
  }
  const fs = tab.fontState;
  const fam = fontFamilyToken(fi);
  const wAxis = (fi.axes || []).find((a) => a.tag === 'wght');
  const featureTags = (fi.features || []).filter((t) => TOGGLEABLE_FEATURES.includes(t));

  // Explicitly load font binary via Browser FontFace API (guarantees OTF CFF like Calluna loads cleanly!)
  if (typeof FontFace !== 'undefined' && fi.url && !tab._fontFaceLoadedKey) {
    tab._fontFaceLoadedKey = fam;
    const face = new FontFace(fam, `url("${resolveFontAssetURL(fi.url)}")`);
    face.load().then((loaded) => {
      document.fonts.add(loaded);
      fs.loadStatus = 'loaded';
      const pill = container.querySelector('#fp-load-pill');
      if (pill) { pill.textContent = '✓ Font Loaded'; pill.className = 'lib-val-pill clean'; }
    }).catch((err) => {
      fs.loadStatus = 'error';
      const pill = container.querySelector('#fp-load-pill');
      if (pill) { pill.textContent = `⚠ Load Error`; pill.title = String(err); pill.className = 'lib-val-pill err'; }
    });
  }

  const previewStyle = () => {
    const feats = Object.entries(fs.features).filter(([, on]) => on).map(([t]) => `"${t}" 1`);
    const vars = (fi.axes || []).map((a) => `"${a.tag}" ${fs.axisVals[a.tag] ?? a.default}`);
    return [
      `font-family:"${fam}", Georgia, serif`,
      wAxis ? `font-weight:${fs.weight}` : 'font-weight:400',
      'font-style:normal',
      `letter-spacing:${fs.tracking}em`,
      feats.length ? `font-feature-settings:${feats.join(', ')}` : '',
      vars.length ? `font-variation-settings:${vars.join(', ')}` : '',
    ].filter(Boolean).join(';');
  };

  const metaRows = [
    ['Family', fi.family], ['Style', fi.subfamily], ['Full Name', fi.fullName], ['PostScript Name', fi.postScriptName],
    ['Format', fi.format], ['Version', fi.version], ['Designer', fi.designer], ['Manufacturer', fi.manufacturer],
    ['Copyright', fi.copyright], ['License', fi.license], ['License URL', fi.licenseUrl],
    ['Glyph Count', fi.glyphCount ? fi.glyphCount.toLocaleString() : ''], ['Units per Em', fi.unitsPerEm],
    ['Weight Class', fi.weightClass], ['Italic', fi.isItalic ? 'Yes' : 'No'], ['Monospaced', fi.isMonospace ? 'Yes' : 'No'],
    ['Variable Font', fi.isVariable ? `Yes (${fi.axes.length} axes)` : 'No'], ['SFNT Tables', fi.tableCount || ''],
    ['File Size', fmtBytes(fi.sizeBytes)],
    ['File', fi.filePath],
  ].filter(([, v]) => v !== '' && v !== undefined && v !== null);

  const specimenHTML = () => `
    <div class="font-controls">
      <label>Specimen
        <select id="fp-preset" class="reader-select">
          ${FONT_BOOK_PRESETS.map((p) => `<option value="${p.id}" ${fs.preset === p.id ? 'selected' : ''}>${escapeHTML(p.label)}</option>`).join('')}
        </select>
      </label>
      <button type="button" class="small-btn" id="fp-web-custom" title="Load any offline World English Bible passage as your font sample">📜 Custom WEB Verse…</button>
      <label>Size <input type="range" id="fp-size" min="10" max="120" value="${fs.size}"/> <span id="fp-size-v">${fs.size}px</span></label>
      ${wAxis
        ? `<label>Weight <input type="range" id="fp-weight" min="${Math.round(wAxis.min)}" max="${Math.round(wAxis.max)}" value="${fs.weight}"/> <span id="fp-weight-v">${fs.weight}</span></label>`
        : `<span class="mini-card-sub">Weight ${fi.weightClass || 400}</span>`}
      <label>Leading <input type="range" id="fp-lh" min="0.9" max="2.2" step="0.05" value="${fs.lineHeight}"/> <span id="fp-lh-v">${fs.lineHeight}</span></label>
      <label>Tracking <input type="range" id="fp-track" min="-0.08" max="0.3" step="0.01" value="${fs.tracking}"/> <span id="fp-track-v">${fs.tracking}em</span></label>
    </div>
    ${(fi.axes || []).filter((a) => a.tag !== 'wght').length ? `
      <div class="font-controls">
        ${(fi.axes || []).filter((a) => a.tag !== 'wght').map((a) => `
          <label>${escapeHTML(a.tag)} <input type="range" data-axis="${escapeHTML(a.tag)}" min="${a.min}" max="${a.max}" step="${(a.max - a.min) / 100 || 1}" value="${fs.axisVals[a.tag] ?? a.default}"/></label>
        `).join('')}
      </div>` : ''}
    ${featureTags.length ? `
      <div class="font-controls font-feature-pills">
        <span class="mini-card-sub">OpenType:</span>
        ${featureTags.map((t) => `<button type="button" class="small-btn ${fs.features[t] ? 'active-btn' : ''}" data-feature="${t}" title="${escapeHTML(OT_FEATURE_LABELS[t] || t)}">${t}</button>`).join('')}
      </div>` : ''}
    <textarea id="fp-text" class="font-sample-input" rows="3" spellcheck="false">${escapeHTML(fs.text)}</textarea>
    <div class="font-specimen" id="fp-main" style="${previewStyle()};font-size:${fs.size}px;line-height:${fs.lineHeight}">${escapeHTML(fs.text).replace(/\n/g, '<br>')}</div>
    <div class="reader-toc-head">Type Waterfall</div>
    <div class="font-waterfall">
      ${[12, 14, 16, 18, 24, 32, 48, 64].map((px) => `
        <div class="font-wf-row"><span class="font-wf-size">${px}px</span><span class="font-wf-line" style="${previewStyle()};font-size:${px}px;line-height:${fs.lineHeight}">${escapeHTML(fs.text.split('\n')[0].slice(0, 64))}</span></div>
      `).join('')}
    </div>
    <div class="reader-toc-head">Book Paragraph (16px / 1.6)</div>
    <p class="font-book-para" style="${previewStyle()}">${escapeHTML(fs.text.replace(/\n/g, ' '))} ${escapeHTML(FONT_DEFAULT_SAMPLE.split('\n')[0])} ${escapeHTML(FONT_DEFAULT_SAMPLE.split('\n')[0])}</p>
  `;

  const glyphsHTML = () => `
    <div class="font-glyph-detail">
      <div class="font-glyph-big" style="${previewStyle()}">${escapeHTML(fs.glyph)}</div>
      <div class="mini-card-sub">U+${(fs.glyph.codePointAt(0) || 0).toString(16).toUpperCase().padStart(4, '0')} · click any glyph to copy it</div>
    </div>
    ${GLYPH_GROUPS.map(([label, chars]) => `
      <div class="reader-toc-head">${escapeHTML(label)}</div>
      <div class="font-glyph-grid">
        ${Array.from(chars).map((ch) => `<button type="button" class="font-glyph-cell ${ch === fs.glyph ? 'active' : ''}" data-glyph="${escapeHTML(ch)}" style="${previewStyle()}">${escapeHTML(ch)}</button>`).join('')}
      </div>
    `).join('')}
  `;

  const metaHTML = () => `
    <table class="lib-meta-table font-meta-table">
      ${metaRows.map(([k, v]) => `<tr><td>${escapeHTML(k)}</td><td>${escapeHTML(String(v))}</td></tr>`).join('')}
    </table>
    ${(fi.axes || []).length ? `
      <div class="reader-toc-head">Variable Axes</div>
      <table class="lib-meta-table">
        ${fi.axes.map((a) => `<tr><td>${escapeHTML(a.tag)}</td><td>${a.min} \u2013 ${a.max} (default ${a.default})</td></tr>`).join('')}
      </table>` : ''}
    ${(fi.features || []).length ? `
      <div class="reader-toc-head">OpenType Features (${fi.features.length})</div>
      <div class="font-feature-list">${fi.features.map((t) => `<span class="lib-val-pill muted" title="${escapeHTML(OT_FEATURE_LABELS[t] || '')}">${escapeHTML(t)}</span>`).join(' ')}</div>` : ''}
    <div class="reader-toc-head">@font-face CSS</div>
    <pre class="font-css-block" id="fp-css">${escapeHTML(buildFontFaceCSS(fi, true))}</pre>
  `;

  container.className = 'special-tab-view reader-shell';
  container.innerHTML = `
    <style>${buildFontFaceCSS(fi)}</style>
    <div class="reader-toolbar">
      <div class="reader-tb-group">
        <span class="reader-book-title" title="${escapeHTML(fi.filePath)}">${escapeHTML(fi.family || fi.fileName)}</span>
        <span class="reader-book-sub">${escapeHTML(fi.subfamily || '')} · ${escapeHTML(fi.format)}${fi.glyphCount ? ` · ${fi.glyphCount.toLocaleString()} glyphs` : ''}${fi.isVariable ? ' · Variable' : ''}</span>
        <span id="fp-load-pill" class="lib-val-pill ${fs.loadStatus === 'loaded' ? 'clean' : fs.loadStatus === 'error' ? 'err' : 'muted'}">${fs.loadStatus === 'loaded' ? '✓ Font Loaded' : fs.loadStatus === 'error' ? '⚠ Load Error' : 'Loading…'}</span>
      </div>
      <div class="reader-tb-group">
        <div class="seg-group" title="macOS Font Book View Modes">
          <button class="seg-btn ${fs.sub === 'specimen' ? 'active' : ''}" data-fsub="specimen">Sample &amp; Waterfall</button>
          <button class="seg-btn ${fs.sub === 'glyphs' ? 'active' : ''}" data-fsub="glyphs">Repertoire</button>
          <button class="seg-btn ${fs.sub === 'meta' ? 'active' : ''}" data-fsub="meta">Info &amp; CSS</button>
        </div>
        <select id="fp-theme" class="reader-select" title="Specimen Background">
          <option value="light" ${fs.theme === 'light' ? 'selected' : ''}>Paper (Font Book)</option>
          <option value="sepia" ${fs.theme === 'sepia' ? 'selected' : ''}>Sepia</option>
          <option value="dark" ${fs.theme === 'dark' ? 'selected' : ''}>Dark</option>
        </select>
        <button class="small-btn" id="fp-copy-css" title="Copy @font-face CSS">Copy @font-face</button>
        <button class="small-btn" id="fp-add-license" title="Add to the Font Licensing Manager">+ Font License</button>
      </div>
    </div>
    <div class="font-stage font-theme-${fs.theme}">
      ${fs.sub === 'specimen' ? specimenHTML() : fs.sub === 'glyphs' ? glyphsHTML() : metaHTML()}
    </div>
  `;

  const rerender = () => renderFontPreviewTab(container, tab, hooks);
  container.querySelectorAll('[data-fsub]').forEach((b) => b.addEventListener('click', () => { fs.sub = b.dataset.fsub; rerender(); }));
  container.querySelector('#fp-theme').addEventListener('change', (e) => { fs.theme = e.target.value; rerender(); });
  container.querySelector('#fp-copy-css').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(buildFontFaceCSS(fi, true)); hooks.toast('Copied @font-face CSS'); } catch (_) {}
  });
  container.querySelector('#fp-add-license').addEventListener('click', async () => {
    try {
      const wAx = (fi.axes || []).find((a) => a.tag === 'wght');
      await api.addFontLicense({
        family: fi.family || fi.fileName,
        weights: wAx ? `${Math.round(wAx.min)}\u2013${Math.round(wAx.max)}` : String(fi.weightClass || 400),
        styles: fi.isItalic ? 'Italic' : 'Regular',
        licenseType: (fi.license || '').slice(0, 60) || 'Unknown \u2014 verify before embedding',
        ebookAllowed: true,
        printAllowed: true,
        webAllowed: true,
        licensedUsers: 1,
        notes: [fi.copyright, fi.licenseUrl].filter(Boolean).join(' \u00B7 '),
      });
      hooks.toast(`Added "${fi.family}" to the Font Licensing Manager`);
    } catch (err) {
      hooks.toast(`Could not add font licence: ${err}`);
    }
  });

  if (fs.sub === 'specimen') {
    const live = () => {
      const main = container.querySelector('#fp-main');
      if (main) {
        main.setAttribute('style', `${previewStyle()};font-size:${fs.size}px;line-height:${fs.lineHeight}`);
      }
      container.querySelectorAll('.font-wf-line').forEach((el) => {
        const px = el.parentElement.querySelector('.font-wf-size').textContent;
        el.setAttribute('style', `${previewStyle()};font-size:${parseInt(px, 10)}px;line-height:${fs.lineHeight}`);
      });
      const para = container.querySelector('.font-book-para');
      if (para) para.setAttribute('style', previewStyle());
    };
    const bind = (id, apply, label) => {
      const el = container.querySelector(id);
      if (!el) return;
      el.addEventListener('input', () => {
        apply(el.value);
        const out = container.querySelector(`${id}-v`);
        if (out) out.textContent = label(el.value);
        live();
      });
    };
    const loadWEBPassageSample = async (ref) => {
      try {
        const res = await api.lookupWEBPassage(ref);
        if (res && res.verses && res.verses.length) {
          fs.text = `${res.reference} (World English Bible)\n` + res.verses.map((v) => `${v.verse} ${v.text}`).join(' ');
          rerender();
        } else {
          hooks.toast?.(`No offline WEB passage found for "${ref}"`);
        }
      } catch (err) {
        hooks.toast?.(`WEB Bible sample failed: ${err}`);
      }
    };
    container.querySelector('#fp-preset')?.addEventListener('change', async (e) => {
      fs.preset = e.target.value;
      const chosen = FONT_BOOK_PRESETS.find((p) => p.id === fs.preset);
      if (!chosen) return;
      if (chosen.webRef) {
        await loadWEBPassageSample(chosen.webRef);
      } else if (chosen.text) {
        fs.text = chosen.text;
        rerender();
      }
    });
    container.querySelector('#fp-web-custom')?.addEventListener('click', async () => {
      const ref = window.prompt('Enter any World English Bible reference (e.g. Isaiah 40:28-31, Romans 8:31-39, Judges 5:25):', 'Psalms 23:1-6');
      if (ref && ref.trim()) await loadWEBPassageSample(ref.trim());
    });
    bind('#fp-size', (v) => { fs.size = Number(v); }, (v) => `${v}px`);
    bind('#fp-weight', (v) => { fs.weight = Number(v); }, (v) => v);
    bind('#fp-lh', (v) => { fs.lineHeight = Number(v); }, (v) => v);
    bind('#fp-track', (v) => { fs.tracking = Number(v); }, (v) => `${v}em`);
    container.querySelectorAll('[data-axis]').forEach((el) => {
      el.addEventListener('input', () => { fs.axisVals[el.dataset.axis] = Number(el.value); live(); });
    });
    container.querySelectorAll('[data-feature]').forEach((b) => {
      b.addEventListener('click', () => {
        fs.features[b.dataset.feature] = !fs.features[b.dataset.feature];
        b.classList.toggle('active-btn', fs.features[b.dataset.feature]);
        live();
      });
    });
    container.querySelector('#fp-text').addEventListener('input', (e) => {
      fs.text = e.target.value;
      const main = container.querySelector('#fp-main');
      if (main) main.innerHTML = escapeHTML(fs.text).replace(/\n/g, '<br>');
      const first = fs.text.split('\n')[0].slice(0, 64);
      container.querySelectorAll('.font-wf-line').forEach((el) => { el.textContent = first; });
    });
  } else if (fs.sub === 'glyphs') {
    container.querySelectorAll('[data-glyph]').forEach((b) => {
      b.addEventListener('click', async () => {
        fs.glyph = b.dataset.glyph;
        try { await navigator.clipboard.writeText(fs.glyph); } catch (_) {}
        rerender();
      });
    });
  }
}

// =============================================================================
// 2. IMAGE PREVIEWER
// =============================================================================
function fmtBytes(n) {
  if (!n) return '0 B';
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  if (n < 1024 * 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(2)} MB`;
  return `${(n / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

export function renderImagePreviewTab(container, tab, hooks) {
  const ii = tab.imageInfo;
  if (!ii) {
    container.innerHTML = '<div class="empty-state">No image loaded.</div>';
    return;
  }
  if (!tab.imageState) {
    tab.imageState = {
      // Only show checkerboard by default for images with transparency (PNG/WebP/GIF with alpha); opaque JPGs use clean Dark backdrop!
      backdrop: ii.hasAlpha ? 'checker' : 'dark',
      zoom: 'fit',
      crisp: false,
      paused: false,
      editOpen: false,
      siblings: null,
      siblingIdx: -1,
      cropX: 0,
      cropY: 0,
      cropW: ii.width || 0,
      cropH: ii.height || 0,
      resizeW: ii.width || 0,
      resizeH: ii.height || 0,
      lockAspect: true,
      outFmt: '',
      quality: 88,
      tempResult: null,
      testXHTMLPath: '',
      testXHTMLHtml: '',
    };
  }
  const st = tab.imageState;
  const canRasterEdit = ['PNG', 'JPEG', 'JPG', 'GIF'].includes((ii.format || '').toUpperCase());
  const srcForTag = String(tab.srcPath || ii.fileName).replace(/^OEBPS\//, '');

  const pills = [
    ii.format + (ii.codecInfo ? ` \u00B7 ${ii.codecInfo}` : ''),
    ii.width && ii.height ? `${ii.width} \u00D7 ${ii.height} px` : '',
    ii.hasAlpha ? 'Alpha / Transparency' : '',
    ii.isAnimated ? `Animated \u00B7 ${ii.frameCount} frames` : '',
  ].filter(Boolean);

  const propRows = [
    ['Format', ii.format], ['Codec', ii.codecInfo], ['MIME Type', ii.mimeType],
    ['Dimensions', ii.width ? `${ii.width} \u00D7 ${ii.height} px` : ''], ['Aspect Ratio', ii.aspectRatio],
    ['Megapixels', ii.megapixels], ['File Size', fmtBytes(ii.sizeBytes)], ['Resolution', ii.dpi],
    ['Colour', ii.colorInfo], ['Transparency', ii.hasAlpha ? 'Yes (alpha channel / transparent index)' : 'No'],
    ['Animation', ii.isAnimated ? `Yes \u2014 ${ii.frameCount} frames` : (ii.frameCount > 1 ? `${ii.frameCount} sizes` : 'No')],
    ['File', ii.filePath],
  ].filter(([, v]) => v);

  container.className = 'special-tab-view reader-shell';
  container.innerHTML = `
    <div class="reader-toolbar">
      <div class="reader-tb-group">
        <div class="seg-group" title="Navigate Folder Images (← / → Arrow Keys like Windows 11 Photos)">
          <button class="seg-btn" id="ip-prev-img" title="Previous Image (←)">◀</button>
          <span class="seg-btn" id="ip-img-pos" style="cursor:default;opacity:0.85">${st.siblings && st.siblingIdx >= 0 ? `${st.siblingIdx + 1} / ${st.siblings.length}` : '1 / 1'}</span>
          <button class="seg-btn" id="ip-next-img" title="Next Image (→)">▶</button>
        </div>
        <span class="reader-book-title" title="${escapeHTML(ii.filePath)}">${escapeHTML(ii.fileName)}</span>
        ${pills.map((p) => `<span class="lib-val-pill muted">${escapeHTML(p)}</span>`).join('')}
      </div>
      <div class="reader-tb-group">
        <select id="ip-backdrop" class="reader-select" title="Backdrop (shows PNG / WebP / GIF transparency)">
          <option value="checker" ${st.backdrop === 'checker' ? 'selected' : ''}>Checkerboard</option>
          <option value="dark" ${st.backdrop === 'dark' ? 'selected' : ''}>Dark</option>
          <option value="light" ${st.backdrop === 'light' ? 'selected' : ''}>Light</option>
          <option value="white" ${st.backdrop === 'white' ? 'selected' : ''}>White</option>
        </select>
        <div class="seg-group" title="Zoom">
          <button class="seg-btn" id="ip-zoom-out">\u2212</button>
          <button class="seg-btn ${st.zoom === 'fit' ? 'active' : ''}" id="ip-zoom-fit" title="Click to toggle Fit / 100%"><span id="ip-zoom-label">${st.zoom === 'fit' ? 'Fit' : `${st.zoom}%`}</span></button>
          <button class="seg-btn" id="ip-zoom-in">+</button>
        </div>
        <button class="small-btn ${st.crisp ? 'active-btn' : ''}" id="ip-crisp" title="Nearest-neighbour scaling for pixel art">Pixel Crisp</button>
        ${canRasterEdit ? `<button class="small-btn ${st.editOpen ? 'active-btn' : ''}" id="ip-edit-toggle" title="Quick Resize, Crop &amp; Test in XHTML before saving">✂ Resize / Crop</button>` : ''}
        <button class="small-btn" id="ip-ocr-btn" title="Run Offline OCR (Windows Built-in WinRT / Tesseract) on this image">🔍 OCR</button>
        ${ii.isAnimated ? `<button class="small-btn" id="ip-pause">${st.paused ? '\u25B6 Play' : '\u23F8 Pause'}</button>` : ''}
        <button class="small-btn" id="ip-copy-tag" title="Copy an EPUB-ready <img> tag">Copy &lt;img&gt;</button>
      </div>
    </div>
    <div class="reader-body">
      <div class="image-stage backdrop-${st.backdrop}" id="ip-stage">
        <div class="image-canvas-host" id="ip-host"></div>
      </div>
      ${st.testXHTMLHtml ? `
        <div class="image-xhtml-test-pane">
          <div class="reader-toc-head" style="display:flex;align-items:center;justify-content:space-between">
            <span>Temp XHTML Preview (${escapeHTML(st.testXHTMLPath)})</span>
            <button type="button" class="icon-mini" id="ip-close-xhtml-test">×</button>
          </div>
          <iframe id="ip-xhtml-test-frame" sandbox="allow-same-origin" style="flex:1;width:100%;border:none;background:#fff"></iframe>
        </div>
      ` : ''}
      <aside class="lib-inspector image-inspector">
        ${st.editOpen && canRasterEdit ? `
          <div class="mini-card" style="margin-bottom:10px;border-left:3px solid var(--accent)">
            <div class="mini-card-head">
              <span>Quick Resize &amp; Crop</span>
              ${st.tempResult ? `<span class="lib-val-pill clean">${st.tempResult.width}×${st.tempResult.height} · ${fmtBytes(st.tempResult.sizeBytes)}</span>` : ''}
            </div>
            <div class="field-row">
              <div class="field"><label>Crop X</label><input type="number" id="ipe-cx" min="0" value="${st.cropX}"/></div>
              <div class="field"><label>Crop Y</label><input type="number" id="ipe-cy" min="0" value="${st.cropY}"/></div>
            </div>
            <div class="field-row">
              <div class="field"><label>Crop W</label><input type="number" id="ipe-cw" min="1" value="${st.cropW}"/></div>
              <div class="field"><label>Crop H</label><input type="number" id="ipe-ch" min="1" value="${st.cropH}"/></div>
            </div>
            <div class="field-row">
              <div class="field"><label>Resize W</label><input type="number" id="ipe-rw" min="1" value="${st.resizeW}"/></div>
              <div class="field"><label>Resize H</label><input type="number" id="ipe-rh" min="1" value="${st.resizeH}"/></div>
            </div>
            <label class="check-row"><input type="checkbox" id="ipe-lock" ${st.lockAspect ? 'checked' : ''}/> Lock aspect ratio</label>
            <div class="field-row" style="margin-top:6px">
              <div class="field"><label>Format</label>
                <select id="ipe-fmt">
                  <option value="" ${st.outFmt === '' ? 'selected' : ''}>Keep (${escapeHTML(ii.format)})</option>
                  <option value="png" ${st.outFmt === 'png' ? 'selected' : ''}>PNG</option>
                  <option value="jpeg" ${st.outFmt === 'jpeg' ? 'selected' : ''}>JPEG</option>
                  <option value="gif" ${st.outFmt === 'gif' ? 'selected' : ''}>GIF</option>
                </select>
              </div>
              <div class="field"><label>JPEG Quality</label><input type="number" id="ipe-q" min="10" max="100" value="${st.quality}"/></div>
            </div>
            <div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:8px">
              <button type="button" class="btn btn-primary" style="flex:1" id="ipe-preview">Preview Temp</button>
              <button type="button" class="btn" id="ipe-reset">Reset</button>
            </div>
            ${st.tempResult ? `
              <div class="mini-card-sub" style="margin-top:6px">
                Size: ${fmtBytes(st.tempResult.origSizeBytes)} → <strong>${fmtBytes(st.tempResult.sizeBytes)}</strong>
              </div>
              <div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:6px">
                <button type="button" class="small-btn" id="ipe-test-xhtml" title="Preview this temp edited image inside a project XHTML file before saving">Test in XHTML…</button>
                <button type="button" class="small-btn" id="ipe-save-copy">Save As Copy</button>
                <button type="button" class="small-btn" style="color:var(--error)" id="ipe-overwrite">Overwrite Original</button>
              </div>
            ` : ''}
          </div>
        ` : ''}
        <div class="reader-toc-head" style="margin:-14px -14px 8px">Image Properties</div>
        <table class="lib-meta-table">
          ${propRows.map(([k, v]) => `<tr><td>${escapeHTML(k)}</td><td style="word-break:break-word">${escapeHTML(String(v))}</td></tr>`).join('')}
        </table>
        <div class="reader-toc-head" style="margin:10px -14px 8px">EXIF Metadata</div>
        ${ii.exif && ii.exif.length
          ? `<table class="lib-meta-table">${ii.exif.map((e) => `<tr><td>${escapeHTML(e.tag)}</td><td style="word-break:break-word">${escapeHTML(e.value)}</td></tr>`).join('')}</table>`
          : '<div class="lib-val-pill clean" style="margin-top:4px">\u2713 No EXIF metadata \u2014 privacy-clean for EPUB</div>'}
      </aside>
    </div>
  `;

  const stage = container.querySelector('#ip-stage');
  const host = container.querySelector('#ip-host');
  const img = document.createElement('img');
  img.alt = ii.fileName;
  img.draggable = false;
  img.className = 'image-preview-img';
  img.style.imageRendering = st.crisp ? 'pixelated' : 'auto';
  host.appendChild(img);

  let frozenCanvas = null;
  const target = () => frozenCanvas || img;

  function applyZoom() {
    const w = ii.width || img.naturalWidth || 1;
    const h = ii.height || img.naturalHeight || 1;
    let scale = 1;
    if (st.zoom === 'fit') {
      scale = Math.min(1, (stage.clientWidth - 40) / w, (stage.clientHeight - 40) / h);
      scale = Math.max(0.02, scale);
    } else {
      scale = Number(st.zoom) / 100;
    }
    const el = target();
    el.style.width = `${Math.max(1, Math.round(w * scale))}px`;
    el.style.height = `${Math.max(1, Math.round(h * scale))}px`;
    const label = container.querySelector('#ip-zoom-label');
    if (label) label.textContent = st.zoom === 'fit' ? `Fit ${Math.round(scale * 100)}%` : `${st.zoom}%`;
  }

  img.onload = () => applyZoom();
  img.onerror = () => { host.innerHTML = '<div class="mini-card-sub">This image format could not be decoded by the embedded WebView.</div>'; };
  img.src = (st.tempResult && st.tempResult.dataUrl) ? st.tempResult.dataUrl : ii.url;

  if (st.testXHTMLHtml) {
    const tf = container.querySelector('#ip-xhtml-test-frame');
    if (tf) tf.srcdoc = st.testXHTMLHtml;
    container.querySelector('#ip-close-xhtml-test')?.addEventListener('click', () => {
      st.testXHTMLHtml = '';
      renderImagePreviewTab(container, tab, hooks);
    });
  }

  container.querySelector('#ip-edit-toggle')?.addEventListener('click', () => {
    st.editOpen = !st.editOpen;
    renderImagePreviewTab(container, tab, hooks);
  });

  if (st.editOpen && canRasterEdit) {
    const syncEditFields = () => {
      st.cropX = Math.max(0, parseInt(container.querySelector('#ipe-cx')?.value, 10) || 0);
      st.cropY = Math.max(0, parseInt(container.querySelector('#ipe-cy')?.value, 10) || 0);
      st.cropW = Math.max(1, parseInt(container.querySelector('#ipe-cw')?.value, 10) || ii.width || 1);
      st.cropH = Math.max(1, parseInt(container.querySelector('#ipe-ch')?.value, 10) || ii.height || 1);
      st.resizeW = Math.max(1, parseInt(container.querySelector('#ipe-rw')?.value, 10) || st.cropW);
      st.resizeH = Math.max(1, parseInt(container.querySelector('#ipe-rh')?.value, 10) || st.cropH);
      st.lockAspect = Boolean(container.querySelector('#ipe-lock')?.checked);
      st.outFmt = container.querySelector('#ipe-fmt')?.value || '';
      st.quality = Math.min(100, Math.max(10, parseInt(container.querySelector('#ipe-q')?.value, 10) || 88));
    };
    const rwInp = container.querySelector('#ipe-rw');
    const rhInp = container.querySelector('#ipe-rh');
    rwInp?.addEventListener('input', () => {
      syncEditFields();
      if (st.lockAspect && st.cropW > 0 && st.cropH > 0) {
        st.resizeH = Math.max(1, Math.round(st.resizeW * (st.cropH / st.cropW)));
        if (rhInp) rhInp.value = String(st.resizeH);
      }
    });
    rhInp?.addEventListener('input', () => {
      syncEditFields();
      if (st.lockAspect && st.cropW > 0 && st.cropH > 0) {
        st.resizeW = Math.max(1, Math.round(st.resizeH * (st.cropW / st.cropH)));
        if (rwInp) rwInp.value = String(st.resizeW);
      }
    });
    const buildReq = () => {
      syncEditFields();
      return {
        sourcePath: ii.filePath,
        cropX: st.cropX,
        cropY: st.cropY,
        cropW: st.cropW,
        cropH: st.cropH,
        resizeW: st.resizeW,
        resizeH: st.resizeH,
        outputFormat: st.outFmt,
        quality: st.quality,
      };
    };
    container.querySelector('#ipe-preview')?.addEventListener('click', async () => {
      try {
        st.tempResult = await api.previewImageEdit(buildReq());
        hooks.toast(`Temp preview ready: ${st.tempResult.width}×${st.tempResult.height} (${fmtBytes(st.tempResult.sizeBytes)})`);
        renderImagePreviewTab(container, tab, hooks);
      } catch (err) {
        hooks.toast(`Preview failed: ${err}`);
      }
    });
    container.querySelector('#ipe-reset')?.addEventListener('click', () => {
      st.cropX = 0; st.cropY = 0;
      st.cropW = ii.width || 0; st.cropH = ii.height || 0;
      st.resizeW = ii.width || 0; st.resizeH = ii.height || 0;
      st.outFmt = ''; st.tempResult = null; st.testXHTMLHtml = '';
      renderImagePreviewTab(container, tab, hooks);
    });
    container.querySelector('#ipe-test-xhtml')?.addEventListener('click', async () => {
      if (!st.tempResult?.dataUrl) return;
      const defaultXHTML = st.testXHTMLPath || (hooks.getLastXHTMLPath ? hooks.getLastXHTMLPath() : '') || 'OEBPS/title.xhtml';
      const rel = window.prompt('Enter project XHTML relative path to preview this edited image in:', defaultXHTML);
      if (!rel || !rel.trim()) return;
      try {
        st.testXHTMLPath = rel.trim();
        st.testXHTMLHtml = await api.renderXHTMLWithTempImage(st.testXHTMLPath, ii.fileName, st.tempResult.dataUrl);
        renderImagePreviewTab(container, tab, hooks);
      } catch (err) {
        hooks.toast(`XHTML test failed: ${err}`);
      }
    });
    container.querySelector('#ipe-save-copy')?.addEventListener('click', async () => {
      const req = buildReq();
      const ext = req.outputFormat ? (req.outputFormat === 'jpeg' ? '.jpg' : '.' + req.outputFormat) : (ii.fileName.includes('.') ? '.' + ii.fileName.split('.').pop() : '.png');
      const stem = ii.filePath.replace(/\.[^.\\/]+$/, '');
      const suggested = `${stem}_edited${ext}`;
      const dest = window.prompt('Save edited image as:', suggested);
      if (!dest || !dest.trim()) return;
      try {
        const res = await api.commitImageEdit(req, dest.trim());
        hooks.toast(`Saved edited image (${res.width}×${res.height}, ${fmtBytes(res.sizeBytes)})`);
      } catch (err) {
        hooks.toast(`Save failed: ${err}`);
      }
    });
    container.querySelector('#ipe-overwrite')?.addEventListener('click', async () => {
      if (!window.confirm(`Overwrite original image "${ii.fileName}" on disk?`)) return;
      try {
        const res = await api.commitImageEdit(buildReq(), ii.filePath);
        const refreshed = await api.inspectImageFile(ii.filePath);
        tab.imageInfo = refreshed;
        st.tempResult = null;
        st.cropX = 0; st.cropY = 0;
        st.cropW = refreshed.width; st.cropH = refreshed.height;
        st.resizeW = refreshed.width; st.resizeH = refreshed.height;
        hooks.toast(`Overwrote ${ii.fileName} (${res.width}×${res.height}, ${fmtBytes(res.sizeBytes)})`);
        renderImagePreviewTab(container, tab, hooks);
      } catch (err) {
        hooks.toast(`Overwrite failed: ${err}`);
      }
    });
  }

  const setZoom = (z) => { st.zoom = z; container.querySelector('#ip-zoom-fit').classList.toggle('active', z === 'fit'); applyZoom(); };
  const curPct = () => (st.zoom === 'fit' ? Math.round(parseFloat(target().style.width) / (ii.width || 1) * 100) || 100 : Number(st.zoom));
  container.querySelector('#ip-zoom-in').addEventListener('click', () => setZoom(Math.min(1600, Math.round(curPct() * 1.25))));
  container.querySelector('#ip-zoom-out').addEventListener('click', () => setZoom(Math.max(5, Math.round(curPct() / 1.25))));
  container.querySelector('#ip-zoom-fit').addEventListener('click', () => setZoom(st.zoom === 'fit' ? 100 : 'fit'));
  stage.addEventListener('wheel', (e) => {
    if (!e.ctrlKey) return;
    e.preventDefault();
    setZoom(Math.min(1600, Math.max(5, Math.round(curPct() * (e.deltaY < 0 ? 1.12 : 1 / 1.12)))));
  }, { passive: false });

  // Drag-to-pan when zoomed in beyond the stage
  let drag = null;
  stage.addEventListener('mousedown', (e) => { drag = { x: e.clientX, y: e.clientY, sl: stage.scrollLeft, st: stage.scrollTop }; stage.classList.add('panning'); });
  window.addEventListener('mouseup', () => { drag = null; stage.classList.remove('panning'); });
  stage.addEventListener('mousemove', (e) => {
    if (!drag) return;
    stage.scrollLeft = drag.sl - (e.clientX - drag.x);
    stage.scrollTop = drag.st - (e.clientY - drag.y);
  });

  container.querySelector('#ip-backdrop').addEventListener('change', (e) => {
    st.backdrop = e.target.value;
    stage.className = `image-stage backdrop-${st.backdrop}`;
  });
  container.querySelector('#ip-crisp').addEventListener('click', (e) => {
    st.crisp = !st.crisp;
    e.currentTarget.classList.toggle('active-btn', st.crisp);
    img.style.imageRendering = st.crisp ? 'pixelated' : 'auto';
    if (frozenCanvas) frozenCanvas.style.imageRendering = st.crisp ? 'pixelated' : 'auto';
  });
  container.querySelector('#ip-copy-tag').addEventListener('click', async () => {
    const tag = `<img src="${srcForTag}" alt="" width="${ii.width}" height="${ii.height}" />`;
    try { await navigator.clipboard.writeText(tag); hooks.toast('Copied <img> tag'); } catch (_) {}
  });

  // One-click OCR directly from the Image Previewer (uses Windows Built-in WinRT OCR / Tesseract offline)
  container.querySelector('#ip-ocr-btn')?.addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    btn.disabled = true;
    btn.textContent = '⏳ OCR…';
    try {
      const res = await api.runImageOCR(ii.filePath, 'eng');
      const txt = (res?.text || '').trim();
      if (!txt) {
        hooks.toast?.('OCR completed — no readable text detected in this image.');
      } else {
        try { await navigator.clipboard.writeText(txt); } catch (_) {}
        const preview = txt.length > 260 ? txt.slice(0, 260) + '…' : txt;
        hooks.toast?.(`OCR (${res.engine || 'Offline'}): copied ${txt.length} chars to clipboard!`);
        // Show quick inspectable OCR overlay strip inside the image viewer
        let ocrBox = container.querySelector('#ip-ocr-result-box');
        if (!ocrBox) {
          ocrBox = document.createElement('div');
          ocrBox.id = 'ip-ocr-result-box';
          ocrBox.style.cssText = 'padding:8px 12px;border-top:1px solid var(--border);background:var(--bg-panel);display:flex;flex-direction:column;gap:6px;max-height:190px;overflow:auto';
          container.appendChild(ocrBox);
        }
        ocrBox.innerHTML = `
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
            <strong style="font-size:11.5px">🔍 OCR Result (${escapeHTML(res.engine || 'Offline')} · ${txt.length} chars · copied!)</strong>
            <div style="display:flex;gap:4px">
              <button type="button" class="small-btn" id="ip-ocr-copy">Copy</button>
              <button type="button" class="small-btn btn-primary" id="ip-ocr-save">+ Save as Chapter</button>
              <button type="button" class="icon-mini" id="ip-ocr-close">✕</button>
            </div>
          </div>
          <textarea id="ip-ocr-ta" rows="4" style="width:100%;font-family:var(--editor-font-family);font-size:11.5px;background:var(--bg-input);color:var(--fg-strong);border:1px solid var(--border);border-radius:4px;padding:6px">${escapeHTML(txt)}</textarea>
        `;
        ocrBox.querySelector('#ip-ocr-copy')?.addEventListener('click', () => {
          navigator.clipboard?.writeText(ocrBox.querySelector('#ip-ocr-ta')?.value || txt).catch(() => {});
          hooks.toast?.('Copied OCR text to clipboard');
        });
        ocrBox.querySelector('#ip-ocr-save')?.addEventListener('click', async () => {
          const bodyText = ocrBox.querySelector('#ip-ocr-ta')?.value || txt;
          const title = ii.fileName.replace(/\.[^.]+$/, '');
          try {
            const rel = await api.saveOCRAsChapter(title, bodyText, '', false);
            hooks.toast?.(`Saved OCR text → ${rel}`);
            if (rel && hooks.openFile) hooks.openFile(rel);
          } catch (err) {
            hooks.toast?.(`Save chapter failed: ${err}`);
          }
        });
        ocrBox.querySelector('#ip-ocr-close')?.addEventListener('click', () => ocrBox.remove());
      }
    } catch (err) {
      hooks.toast?.(`OCR failed: ${err}`);
    } finally {
      btn.disabled = false;
      btn.textContent = '🔍 OCR';
    }
  });

  // Windows 11 Photos-Style Sibling Image Navigation (◀ / ▶ buttons + Left / Right Arrow keys!)
  const updateSiblingPosUI = () => {
    const posEl = container.querySelector('#ip-img-pos');
    if (posEl && st.siblings && st.siblings.length) {
      posEl.textContent = `${Math.max(0, st.siblingIdx) + 1} / ${st.siblings.length}`;
    }
  };
  const navigateSiblingImage = async (delta) => {
    if (!st.siblings || st.siblings.length <= 1) return;
    const nextIdx = (st.siblingIdx + delta + st.siblings.length) % st.siblings.length;
    const targetPath = st.siblings[nextIdx];
    if (!targetPath) return;
    try {
      const nextInfo = await api.inspectImageFile(targetPath);
      if (!nextInfo) return;
      tab.imageInfo = nextInfo;
      tab.name = nextInfo.fileName;
      tab.srcPath = targetPath;
      st.siblingIdx = nextIdx;
      st.backdrop = nextInfo.hasAlpha ? 'checker' : 'dark';
      st.cropX = 0; st.cropY = 0;
      st.cropW = nextInfo.width || 0; st.cropH = nextInfo.height || 0;
      st.resizeW = nextInfo.width || 0; st.resizeH = nextInfo.height || 0;
      renderImagePreviewTab(container, tab, hooks);
    } catch (err) {
      hooks.toast?.(`Cannot load image: ${err}`);
    }
  };
  container.querySelector('#ip-prev-img')?.addEventListener('click', () => navigateSiblingImage(-1));
  container.querySelector('#ip-next-img')?.addEventListener('click', () => navigateSiblingImage(1));

  if (!st.siblings) {
    api.listSiblingImages(ii.filePath).then((list) => {
      if (!Array.isArray(list) || !list.length) return;
      st.siblings = list;
      const curLow = String(ii.filePath || '').replace(/\\/g, '/').toLowerCase();
      st.siblingIdx = list.findIndex((p) => String(p).replace(/\\/g, '/').toLowerCase() === curLow);
      if (st.siblingIdx < 0) st.siblingIdx = 0;
      updateSiblingPosUI();
    }).catch(() => {});
  } else {
    updateSiblingPosUI();
  }

  if (tab._ipKeyHandler) window.removeEventListener('keydown', tab._ipKeyHandler);
  tab._ipKeyHandler = (ev) => {
    // Only navigate when this Image Previewer is actively visible and user isn't typing in an input/textarea
    if (!container.isConnected || container.classList.contains('hidden')) return;
    const tag = (ev.target?.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select' || ev.ctrlKey || ev.altKey || ev.metaKey) return;
    if (ev.key === 'ArrowLeft') {
      ev.preventDefault();
      navigateSiblingImage(-1);
    } else if (ev.key === 'ArrowRight') {
      ev.preventDefault();
      navigateSiblingImage(1);
    }
  };
  window.addEventListener('keydown', tab._ipKeyHandler);

  // Pause/Play for animated GIF / APNG / WebP: freeze the current frame onto a canvas.
  container.querySelector('#ip-pause')?.addEventListener('click', (e) => {
    st.paused = !st.paused;
    if (st.paused) {
      try {
        const c = document.createElement('canvas');
        c.width = img.naturalWidth;
        c.height = img.naturalHeight;
        c.getContext('2d').drawImage(img, 0, 0);
        c.className = 'image-preview-img';
        c.style.imageRendering = st.crisp ? 'pixelated' : 'auto';
        frozenCanvas = c;
        img.style.display = 'none';
        host.appendChild(c);
      } catch (_) {
        st.paused = false;
      }
    } else {
      if (frozenCanvas) { frozenCanvas.remove(); frozenCanvas = null; }
      img.style.display = '';
      img.src = ii.url; // restart the animation
    }
    e.currentTarget.textContent = st.paused ? '\u25B6 Play' : '\u23F8 Pause';
    applyZoom();
  });

  if (typeof ResizeObserver !== 'undefined') {
    if (tab._ipResizeObserver) { try { tab._ipResizeObserver.disconnect(); } catch (_) {} }
    const ro = new ResizeObserver(() => { if (st.zoom === 'fit') applyZoom(); });
    ro.observe(stage);
    tab._ipResizeObserver = ro;
  }
}
