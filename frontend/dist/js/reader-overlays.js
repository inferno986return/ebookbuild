// Shared Google Play Books-style Footnote/Ref Popup, Built-in Offline Dictionary,
// and 4-Colour Per-Project Review Annotations (Red, Yellow, Blue, Green) for
// both the EPUB Reader Tab and XHTML Preview!

import { api } from './api.js';
import { escapeHTML } from './editor.js';
import { lookupEPUBCodeReference, renderEPUBCodeRefCardHTML } from './help-tags.js';

export const ANNOTATION_HIGHLIGHT_CSS = `
mark.studio-hl {
  border-radius: 2px;
  padding: 0 1px;
  cursor: pointer;
  color: inherit !important;
}
mark.studio-hl-red    { background: rgba(235, 64, 52, 0.34) !important; border-bottom: 2px solid #E53935; }
mark.studio-hl-yellow { background: rgba(248, 222, 126, 0.58) !important; border-bottom: 2px solid #D4A017; }
mark.studio-hl-blue   { background: rgba(66, 165, 245, 0.34) !important; border-bottom: 2px solid #1E88E5; }
mark.studio-hl-green  { background: rgba(102, 187, 106, 0.36) !important; border-bottom: 2px solid #43A047; }
mark.studio-hl-resolved { opacity: 0.45; text-decoration: line-through; }
span.studio-hl-span { cursor: pointer; border-radius: 2px; }
span.studio-hl-span-red    { background: rgba(235, 64, 52, 0.34); }
span.studio-hl-span-yellow { background: rgba(248, 222, 126, 0.58); }
span.studio-hl-span-blue   { background: rgba(66, 165, 245, 0.34); }
span.studio-hl-span-green  { background: rgba(102, 187, 106, 0.36); }
span.studio-hl-span-resolved { opacity: 0.45; }
`;

let activePopover = null;
const popoverStack = [];
let popoverSeq = 0;

// Shared, persisted optional overlay preferences (across XHTML Previewer, Markdown Reader, EPUB Reader & PDF Reader)
let _dictOverlayOn = (() => {
  try { return localStorage.getItem('ebs.dictionaryOverlay') !== 'off'; } catch (_) { return true; }
})();
let _fnOverlayOn = (() => {
  try { return localStorage.getItem('ebs.footnoteOverlays') !== 'off'; } catch (_) { return true; }
})();

export function syncOverlayPrefsFromSettings(settings) {
  if (!settings) return;
  if (settings.dictionaryOverlay === 'off' || settings.dictionaryOverlay === 'on') {
    _dictOverlayOn = settings.dictionaryOverlay !== 'off';
    try { localStorage.setItem('ebs.dictionaryOverlay', settings.dictionaryOverlay); } catch (_) {}
  }
  if (settings.footnoteOverlays === 'off' || settings.footnoteOverlays === 'on') {
    _fnOverlayOn = settings.footnoteOverlays !== 'off';
    try { localStorage.setItem('ebs.footnoteOverlays', settings.footnoteOverlays); } catch (_) {}
  }
}

export function isDictionaryOverlayEnabled() {
  return _dictOverlayOn;
}

export function setDictionaryOverlayEnabled(enabled) {
  _dictOverlayOn = Boolean(enabled);
  const val = _dictOverlayOn ? 'on' : 'off';
  try { localStorage.setItem('ebs.dictionaryOverlay', val); } catch (_) {}
  api.setSetting('dictionaryOverlay', val).catch(() => {});
  if (!_dictOverlayOn) closeReaderPopovers();
}

export function isFootnoteOverlayEnabled() {
  return _fnOverlayOn;
}

export function setFootnoteOverlayEnabled(enabled) {
  _fnOverlayOn = Boolean(enabled);
  const val = _fnOverlayOn ? 'on' : 'off';
  try { localStorage.setItem('ebs.footnoteOverlays', val); } catch (_) {}
  api.setSetting('footnoteOverlays', val).catch(() => {});
  if (!_fnOverlayOn) closeReaderPopovers();
}

export function closeReaderPopovers() {
  popoverSeq++;
  while (popoverStack.length) {
    const p = popoverStack.pop();
    p?.remove();
  }
  if (activePopover) {
    activePopover.remove();
    activePopover = null;
  }
  // Defensive sweep: guarantee zero orphaned/stuck popovers ever remain in the DOM
  document.querySelectorAll('.studio-popover').forEach((el) => el.remove());
}

function closePopoverFromStack(targetPop) {
  const idx = popoverStack.indexOf(targetPop);
  if (idx >= 0) {
    const removed = popoverStack.splice(idx);
    removed.forEach((p) => p?.remove());
  } else {
    targetPop?.remove();
  }
  activePopover = popoverStack.length ? popoverStack[popoverStack.length - 1] : null;
}

document.addEventListener('mousedown', (e) => {
  if (!popoverStack.length && !activePopover) return;
  const insideAny = popoverStack.some((p) => p && p.contains(e.target)) || (activePopover && activePopover.contains(e.target));
  if (!insideAny) {
    closeReaderPopovers();
  }
});

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && (popoverStack.length || activePopover)) {
    if (popoverStack.length > 1) {
      const top = popoverStack.pop();
      top?.remove();
      activePopover = popoverStack[popoverStack.length - 1] || null;
    } else {
      closeReaderPopovers();
    }
  }
});

// Universal pointer-event overlay drag helper (supports mouse click-and-drag AND touchscreen finger hold-and-drag!)
export function makeOverlayDraggable(pop, handleSelector = '.pop-header', onDragStart = null) {
  if (!pop || pop.dataset.dragBound === '1') return;
  const handle = pop.querySelector(handleSelector) || pop.firstElementChild;
  if (!handle) return;
  pop.dataset.dragBound = '1';
  handle.style.cursor = 'grab';
  handle.style.touchAction = 'none';
  handle.title = handle.title ? `${handle.title} · Drag to move` : 'Click & drag (or touch & drag) to move';

  let dragging = false;
  let pointerId = null;
  let startX = 0, startY = 0, origLeft = 0, origTop = 0;

  handle.addEventListener('pointerdown', (ev) => {
    if (ev.pointerType === 'mouse' && ev.button !== 0) return;
    if (ev.target && ev.target.closest?.('button, input, select, textarea, a')) return;
    dragging = true;
    pointerId = ev.pointerId;
    const r = pop.getBoundingClientRect();
    startX = ev.clientX;
    startY = ev.clientY;
    origLeft = r.left;
    origTop = r.top;
    handle.style.cursor = 'grabbing';
    pop.style.transition = 'none';
    try { handle.setPointerCapture(pointerId); } catch (_) {}
    onDragStart?.();
    ev.preventDefault();
  });

  handle.addEventListener('pointermove', (ev) => {
    if (!dragging || ev.pointerId !== pointerId) return;
    const r = pop.getBoundingClientRect();
    const pad = 6;
    const nextLeft = Math.max(pad, Math.min(window.innerWidth - r.width - pad, origLeft + (ev.clientX - startX)));
    const nextTop = Math.max(pad, Math.min(window.innerHeight - r.height - pad, origTop + (ev.clientY - startY)));
    pop.style.left = `${Math.round(nextLeft)}px`;
    pop.style.top = `${Math.round(nextTop)}px`;
  });

  const endDrag = (ev) => {
    if (!dragging || (pointerId !== null && ev.pointerId !== pointerId)) return;
    dragging = false;
    handle.style.cursor = 'grab';
    try { handle.releasePointerCapture(pointerId); } catch (_) {}
    pointerId = null;
  };
  handle.addEventListener('pointerup', endDrag);
  handle.addEventListener('pointercancel', endDrag);
}

function positionPopover(pop, clientX, clientY, nestedDepth = 0) {
  document.body.appendChild(pop);
  pop.style.zIndex = String(1400 + nestedDepth * 15);
  const r = pop.getBoundingClientRect();
  const pad = 12;
  const shift = nestedDepth * 22;
  let left = Math.min(window.innerWidth - r.width - pad, Math.max(pad, clientX - r.width / 2 + shift));
  let top = clientY + 14 + shift;
  if (top + r.height > window.innerHeight - pad) {
    top = Math.max(pad, clientY - r.height - 14 - Math.min(shift, 44));
  }
  pop.style.left = `${left}px`;
  pop.style.top = `${top}px`;
  if (!popoverStack.includes(pop)) popoverStack.push(pop);
  activePopover = pop;
  makeOverlayDraggable(pop, '.pop-header');
}

// Enable nested dictionary overlays when highlighting words inside an already-open dictionary card!
function bindNestedSelectionLookup(pop, opts) {
  if (!pop) return;
  let selTimer = null;
  pop.addEventListener('mouseup', (ev) => {
    if (ev.button !== 0 || ev.target.closest?.('button, input, select, textarea, a')) return;
    clearTimeout(selTimer);
    selTimer = setTimeout(() => {
      const sel = window.getSelection ? window.getSelection() : null;
      const raw = sel ? sel.toString().trim() : '';
      if (!raw || raw.length > 48) return;
      const node = sel.anchorNode;
      const el = node && (node.nodeType === 1 ? node : node.parentElement);
      if (!el || !pop.contains(el)) return;
      const cleaned = raw.replace(/^[\s"'“”‘’«»„‚()[\]{},;:!?\-—–…*•·]+|[\s"'“”‘’«»„‚()[\]{},;:!?\-—–…*•·]+$/g, '');
      if (!cleaned || cleaned.split(/\s+/).length > 4) return;
      showDictionaryPopup({
        word: cleaned,
        lang: '',
        clientX: ev.clientX,
        clientY: ev.clientY,
        toast: opts?.toast,
        onAddProjectWord: opts?.onAddProjectWord,
        onTagLang: opts?.onTagLang,
        nested: true,
      });
    }, 130);
  });
}

// Detect if an <a href> looks like a footnote / endnote / citation reference
export function isFootnoteRefAnchor(anchor, fragment) {
  if (!anchor || !fragment) return false;
  const epubType = (anchor.getAttribute('epub:type') || anchor.getAttribute('role') || '').toLowerCase();
  if (epubType.includes('noteref') || epubType.includes('biblioref') || epubType.includes('glossref')) {
    return true;
  }
  if (anchor.querySelector('sup') || anchor.closest('sup')) {
    return true;
  }
  return /^(?:fn|ref|note|endnote|cit|bib|footnote)[-_]?\d*/i.test(fragment);
}

// Extract clean text/HTML for a footnote target element from a Document
export function extractFootnoteContent(doc, fragment) {
  if (!doc || !fragment) return null;
  const target = doc.getElementById(fragment) || doc.querySelector(`[name="${CSS.escape(fragment)}"]`);
  if (!target) return null;
  const container = target.closest('aside, li, p, dd, div.footnote, div.note') || target;
  const clone = container.cloneNode(true);
  // Strip any script tags for safety
  clone.querySelectorAll('script').forEach((s) => s.remove());
  return {
    text: (clone.textContent || '').replace(/\s+/g, ' ').trim(),
    html: clone.innerHTML,
  };
}

// Google Play Books / Kindle-style floating Reference / Footnote Card
export function showFootnotePopup({ label, text, clientX, clientY, onJump }) {
  closeReaderPopovers();
  const pop = document.createElement('div');
  pop.className = 'studio-popover playbooks-ref-pop';
  pop.innerHTML = `
    <div class="pop-header">
      <span class="pop-badge">¶ Footnote · ${escapeHTML(label || 'Note')}</span>
      <button type="button" class="pop-close" title="Close">×</button>
    </div>
    <div class="pop-ref-body">${escapeHTML(text)}</div>
    <div class="pop-footer">
      <button type="button" class="small-btn" id="pop-copy-ref" title="Copy footnote text">Copy</button>
      ${onJump ? '<button type="button" class="small-btn" id="pop-jump-ref">Go to Footnote →</button>' : ''}
      <button type="button" class="small-btn" id="pop-dismiss">Dismiss</button>
    </div>
  `;
  pop.querySelector('.pop-close').addEventListener('click', closeReaderPopovers);
  pop.querySelector('#pop-dismiss').addEventListener('click', closeReaderPopovers);
  pop.querySelector('#pop-copy-ref')?.addEventListener('click', () => {
    navigator.clipboard?.writeText(text || '').catch(() => {});
  });
  pop.querySelector('#pop-jump-ref')?.addEventListener('click', () => {
    closeReaderPopovers();
    onJump();
  });
  positionPopover(pop, clientX, clientY, 0);
}

// Show existing annotation detail popover when clicking a highlighted passage
export function showAnnotationDetailPopup(ann, clientX, clientY, onChanged) {
  closeReaderPopovers();
  const colorLabel = { red: 'Red (Critical)', yellow: 'Yellow (Review)', blue: 'Blue (Fact-Check)', green: 'Green (Approved)' }[ann.color] || ann.color;
  const pop = document.createElement('div');
  pop.className = 'studio-popover';
  pop.innerHTML = `
    <div class="pop-header">
      <span class="pop-dot dot-${escapeHTML(ann.color)}"></span>
      <span class="pop-badge">${escapeHTML(colorLabel)}${ann.resolved ? ' · Resolved' : ''}</span>
      <button type="button" class="pop-close" title="Close">×</button>
    </div>
    <div class="pop-quote">“${escapeHTML(ann.selectedText)}”</div>
    <div class="field" style="margin:6px 0">
      <textarea id="pop-ann-note" rows="2" placeholder="Revision note…">${escapeHTML(ann.note || '')}</textarea>
    </div>
    <div class="pop-colors" style="margin-bottom:8px">
      ${['red', 'yellow', 'blue', 'green'].map((c) => `
        <button type="button" class="swatch swatch-${c} ${ann.color === c ? 'selected' : ''}" data-c="${c}" title="${c}"></button>
      `).join('')}
    </div>
    <div class="pop-footer">
      <button type="button" class="small-btn" id="pop-ann-toggle">${ann.resolved ? 'Reopen' : '✓ Resolve'}</button>
      <button type="button" class="small-btn" id="pop-ann-save">Save Note</button>
      <button type="button" class="small-btn" id="pop-ann-del" style="color:var(--error)">Delete</button>
    </div>
  `;
  let chosenColor = ann.color;
  pop.querySelector('.pop-close').addEventListener('click', closeReaderPopovers);
  pop.querySelectorAll('[data-c]').forEach((b) => {
    b.addEventListener('click', () => {
      chosenColor = b.dataset.c;
      pop.querySelectorAll('[data-c]').forEach((x) => x.classList.toggle('selected', x === b));
    });
  });
  pop.querySelector('#pop-ann-save').addEventListener('click', async () => {
    await api.updateAnnotation(ann.id, pop.querySelector('#pop-ann-note').value, chosenColor, ann.resolved);
    closeReaderPopovers();
    onChanged();
  });
  pop.querySelector('#pop-ann-toggle').addEventListener('click', async () => {
    await api.updateAnnotation(ann.id, pop.querySelector('#pop-ann-note').value, chosenColor, !ann.resolved);
    closeReaderPopovers();
    onChanged();
  });
  pop.querySelector('#pop-ann-del').addEventListener('click', async () => {
    await api.deleteAnnotation(ann.id);
    closeReaderPopovers();
    onChanged();
  });
  positionPopover(pop, clientX, clientY, 0);
}

// Detect XML/HTML entities (e.g. &amp;, &lt;, &#160;, &#x2014;, &nbsp;, &mdash;) and explain their
// exact meaning and XHTML / HTML / EPUB 3 standard compliance (bypassing regular dictionary lookup!).
const ENTITY_META = {
  amp:    { cp: 0x0026, name: 'Ampersand', status: 'mandatory', note: 'MANDATORY in XHTML/XML text and attributes (XML 1.0 §2.4). A bare "&" breaks XML parsers (EPUBCheck RSC-005).' },
  lt:     { cp: 0x003C, name: 'Less-Than Sign', status: 'mandatory', note: 'MANDATORY in XHTML/XML text and attributes (XML 1.0 §2.4). A bare "<" starts a tag and breaks XML.' },
  gt:     { cp: 0x003E, name: 'Greater-Than Sign', status: 'core', note: 'Core XML predefined entity (recommended when escaping "]]>" or literal angle brackets in text).' },
  quot:   { cp: 0x0022, name: 'Double Quotation Mark', status: 'core', note: 'Core XML predefined entity — MANDATORY inside double-quoted attributes (e.g. alt="…&quot;…").' },
  apos:   { cp: 0x0027, name: 'Apostrophe / Single Quote', status: 'core', note: 'Core XML 1.0 predefined entity — MANDATORY inside single-quoted XML attributes (note: legacy HTML4 lacked &apos;).' },
  nbsp:   { cp: 0x00A0, name: 'No-Break Space', status: 'html4', note: 'HTML4 named entity — FORBIDDEN in EPUB 3 / strict XHTML5 without a DTD! Replace with numeric &#160; or UTF-8 U+00A0.' },
  mdash:  { cp: 0x2014, name: 'Em Dash', status: 'html4', note: 'HTML4 named entity — FORBIDDEN in EPUB 3 / strict XHTML5! Use numeric &#8212; or literal UTF-8 "—".' },
  ndash:  { cp: 0x2013, name: 'En Dash', status: 'html4', note: 'HTML4 named entity — FORBIDDEN in EPUB 3 / strict XHTML5! Use numeric &#8211; or literal UTF-8 "–".' },
  hellip: { cp: 0x2026, name: 'Horizontal Ellipsis', status: 'html4', note: 'HTML4 named entity — FORBIDDEN in EPUB 3 / strict XHTML5! Use numeric &#8230; or literal UTF-8 "…".' },
  ldquo:  { cp: 0x201C, name: 'Left Double Quotation Mark', status: 'html4', note: 'HTML4 named entity — FORBIDDEN in EPUB 3 / strict XHTML5! Use numeric &#8220; or literal UTF-8 "“".' },
  rdquo:  { cp: 0x201D, name: 'Right Double Quotation Mark', status: 'html4', note: 'HTML4 named entity — FORBIDDEN in EPUB 3 / strict XHTML5! Use numeric &#8221; or literal UTF-8 "”".' },
  lsquo:  { cp: 0x2018, name: 'Left Single Quotation Mark', status: 'html4', note: 'HTML4 named entity — FORBIDDEN in EPUB 3 / strict XHTML5! Use numeric &#8216; or literal UTF-8 "‘".' },
  rsquo:  { cp: 0x2019, name: 'Right Single Quotation Mark', status: 'html4', note: 'HTML4 named entity — FORBIDDEN in EPUB 3 / strict XHTML5! Use numeric &#8217; or literal UTF-8 "’".' },
  copy:   { cp: 0x00A9, name: 'Copyright Sign', status: 'html4', note: 'HTML4 named entity — FORBIDDEN in EPUB 3 / strict XHTML5! Use numeric &#169; or literal UTF-8 "©".' },
  reg:    { cp: 0x00AE, name: 'Registered Sign', status: 'html4', note: 'HTML4 named entity — FORBIDDEN in EPUB 3 / strict XHTML5! Use numeric &#174; or literal UTF-8 "®".' },
  trade:  { cp: 0x2122, name: 'Trade Mark Sign', status: 'html4', note: 'HTML4 named entity — FORBIDDEN in EPUB 3 / strict XHTML5! Use numeric &#8482; or literal UTF-8 "™".' },
  pound:  { cp: 0x00A3, name: 'Pound Sterling Sign', status: 'html4', note: 'HTML4 named entity — FORBIDDEN in EPUB 3 / strict XHTML5! Use numeric &#163; or literal UTF-8 "£".' },
  euro:   { cp: 0x20AC, name: 'Euro Sign', status: 'html4', note: 'HTML4 named entity — FORBIDDEN in EPUB 3 / strict XHTML5! Use numeric &#8364; or literal UTF-8 "€".' },
  times:  { cp: 0x00D7, name: 'Multiplication Sign', status: 'html4', note: 'HTML4 named entity — FORBIDDEN in EPUB 3 / strict XHTML5! Use numeric &#215; or literal UTF-8 "×".' },
  prime:  { cp: 0x2032, name: 'Single Prime', status: 'html4', note: 'HTML4 named entity — FORBIDDEN in EPUB 3 / strict XHTML5! Use numeric &#8242; or literal UTF-8 "′".' },
  Prime:  { cp: 0x2033, name: 'Double Prime', status: 'html4', note: 'HTML4 named entity — FORBIDDEN in EPUB 3 / strict XHTML5! Use numeric &#8243; or literal UTF-8 "″".' },
  oelig:  { cp: 0x0153, name: 'Latin Small Ligature oe', status: 'html4', note: 'HTML4 named entity — FORBIDDEN in EPUB 3 / strict XHTML5! Use numeric &#339; or literal UTF-8 "œ".' },
  aelig:  { cp: 0x00E6, name: 'Latin Small Ligature ae', status: 'html4', note: 'HTML4 named entity — FORBIDDEN in EPUB 3 / strict XHTML5! Use numeric &#230; or literal UTF-8 "æ".' },
};

export function inspectXMLEntity(raw) {
  const s = String(raw || '').trim();
  const m = s.match(/^&(#x[0-9a-fA-F]{1,6}|#[0-9]{1,7}|[a-zA-Z][a-zA-Z0-9]{1,31});$/);
  if (!m) return null;
  const body = m[1];
  if (body.startsWith('#x') || body.startsWith('#X')) {
    const cp = parseInt(body.slice(2), 16);
    if (!Number.isFinite(cp) || cp < 0 || cp > 0x10FFFF) return null;
    const known = Object.values(ENTITY_META).find((x) => x.cp === cp);
    const glyph = cp === 0x00A0 ? 'NBSP' : String.fromCodePoint(cp);
    return {
      raw: s,
      cp,
      glyph,
      name: known ? known.name : `Unicode Character U+${cp.toString(16).toUpperCase().padStart(4, '0')}`,
      badge: '✓ Valid Hex Numeric Ref',
      badgeClass: 'clean',
      dec: `&#${cp};`,
      hex: `&#x${cp.toString(16).toUpperCase()};`,
      uCode: `U+${cp.toString(16).toUpperCase().padStart(4, '0')}`,
      note: 'Hexadecimal numeric character reference — 100% valid in XML 1.0, HTML5, EPUB 2.0.1, and EPUB 3.3 without a DTD.',
    };
  }
  if (body.startsWith('#')) {
    const cp = parseInt(body.slice(1), 10);
    if (!Number.isFinite(cp) || cp < 0 || cp > 0x10FFFF) return null;
    const known = Object.values(ENTITY_META).find((x) => x.cp === cp);
    const glyph = cp === 0x00A0 ? 'NBSP' : String.fromCodePoint(cp);
    return {
      raw: s,
      cp,
      glyph,
      name: known ? known.name : `Unicode Character U+${cp.toString(16).toUpperCase().padStart(4, '0')}`,
      badge: '✓ Valid Decimal Numeric Ref',
      badgeClass: 'clean',
      dec: `&#${cp};`,
      hex: `&#x${cp.toString(16).toUpperCase()};`,
      uCode: `U+${cp.toString(16).toUpperCase().padStart(4, '0')}`,
      note: 'Decimal numeric character reference — universally valid in XML 1.0, HTML5, EPUB 2.0.1, and EPUB 3.3.',
    };
  }
  const info = ENTITY_META[body] || ENTITY_META[body.toLowerCase()];
  if (info) {
    const glyph = info.cp === 0x00A0 ? 'NBSP' : String.fromCodePoint(info.cp);
    const badge = info.status === 'mandatory'
      ? '★ Mandatory in EPUB 2.0.1 & EPUB 3+'
      : info.status === 'core'
        ? '✓ Core XML (EPUB 2.0.1 & 3+ Safe)'
        : '⚠ HTML4 Named (EPUB 2 DTD Only · Forbidden in EPUB 3+)';
    const epub2Status = info.status === 'mandatory' ? 'Mandatory' : 'Allowed';
    const epub3Status = info.status === 'mandatory' ? 'Mandatory' : (info.status === 'core' ? 'Valid (XML Core)' : 'Forbidden (use numeric or UTF-8)');
    const badgeClass = info.status === 'html4' ? 'warn' : 'clean';
    return {
      raw: s,
      cp: info.cp,
      glyph,
      name: info.name,
      badge,
      epub2Status,
      epub3Status,
      badgeClass,
      dec: `&#${info.cp};`,
      hex: `&#x${info.cp.toString(16).toUpperCase()};`,
      uCode: `U+${info.cp.toString(16).toUpperCase().padStart(4, '0')}`,
      note: info.note,
    };
  }
  return {
    raw: s,
    cp: 0,
    glyph: s,
    name: `Named HTML Entity (${s})`,
    badge: '⚠ HTML Named Entity (Not EPUB 3 Safe)',
    epub2Status: 'Allowed (HTML4 DTD)',
    epub3Status: 'Forbidden (use numeric &#…; or UTF-8)',
    badgeClass: 'warn',
    dec: '',
    hex: '',
    uCode: '',
    note: 'Not one of the 5 predefined XML 1.0 core entities (&amp;, &lt;, &gt;, &quot;, &apos;). Valid in HTML5/EPUB 2 DTD, but EPUB 3 XHTML requires numeric character references (&#...;) or raw UTF-8.',
  };
}

function renderEntityCardHTML(ent) {
  const e2 = ent.epub2Status || 'Valid (Numeric Ref)';
  const e3 = ent.epub3Status || 'Valid (Numeric Ref)';
  return `
    <div class="pop-header">
      <span class="pop-badge" style="color:var(--syn-entity,#BD93F9)">&amp; XML / HTML Entity</span>
      <button type="button" class="pop-close" title="Close">×</button>
    </div>
    <div class="pop-dict">
      <div class="pop-dict-head" style="flex-wrap:wrap;gap:6px;align-items:center">
        <span style="display:inline-flex;align-items:center;justify-content:center;min-width:28px;height:28px;padding:0 6px;border-radius:5px;background:rgba(189,147,249,0.18);border:1px solid rgba(189,147,249,0.5);font-size:17px;font-weight:700;color:var(--fg-strong)">${escapeHTML(ent.glyph)}</span>
        <strong style="font-size:14.5px;color:var(--fg-strong)">${escapeHTML(ent.name)}</strong>
        <code style="font-size:13px;color:var(--syn-entity,#BD93F9);font-weight:700">${escapeHTML(ent.raw)}</code>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:5px;margin-top:6px">
        <span class="lib-val-pill ${ent.badgeClass}">${escapeHTML(ent.badge)}</span>
        <span class="lib-val-pill muted">EPUB 2.0.1: ${escapeHTML(e2)}</span>
        <span class="lib-val-pill ${ent.badgeClass}">EPUB 3+: ${escapeHTML(e3)}</span>
      </div>
      <div style="margin-top:7px;padding:6px 8px;border-radius:5px;background:var(--bg-workbench);border:1px solid var(--border);font-family:Consolas,monospace;font-size:11.5px;display:flex;flex-wrap:wrap;gap:10px">
        <span>Symbol: <strong>${escapeHTML(ent.glyph)}</strong></span>
        <span>Entity: <code>${escapeHTML(ent.raw)}</code></span>
        ${ent.dec ? `<span>Decimal: <code>${escapeHTML(ent.dec)}</code></span>` : ''}
        ${ent.hex ? `<span>Hex: <code>${escapeHTML(ent.hex)}</code></span>` : ''}
        ${ent.uCode ? `<span>Unicode: <code>${escapeHTML(ent.uCode)}</code></span>` : ''}
      </div>
      <div class="pop-dict-def" style="margin-top:6px">${escapeHTML(ent.note)}</div>
    </div>
  `;
}

// =============================================================================
// Find / Search & Replace + Regex Token Dictionary Inspector (\t, \T, \n, \s, $1, .*?, (?i), etc.)
// =============================================================================
const REGEX_TOKEN_DB = {
  '\\t': {
    name: 'Horizontal Tab',
    cat: 'Escape / Whitespace',
    equiv: 'U+0009 (ASCII 9)',
    pair: '\\T',
    engines: 'Extended (\\n/\\t) · Go RE2 · JS · PCRE · Notepad++ · Google Docs',
    status: 'clean',
    note: 'Matches or inserts a single horizontal tab character (U+0009). Essential in Ebookbuild Studio for indenting XHTML paragraphs (e.g. \\t\\t<p>…</p>) and cleaning TSV/tabbed tables.',
    example: 'Find: ^\\t\\t([A-Z])  →  Replace: \\t\\t<p>$1',
  },
  '\\T': {
    name: 'Not a Tab (Non-Tab Character)',
    cat: 'Negated Shorthand',
    equiv: '[^\\t]',
    pair: '\\t',
    engines: 'Conceptual Inverse · Use [^\\t] in Go RE2 / JS / PCRE / Notepad++',
    status: 'warn',
    note: 'Inverted counterpart to \\t (following regex’s lowercase = match / UPPERCASE = negate convention, like \\d/\\D, \\s/\\S, \\w/\\W). Note: Go RE2, JS, and standard PCRE do NOT define \\T natively — write [^\\t] for universal portable matching of any non-tab character!',
    example: 'Portable equivalent: [^\\t]+  (matches any run of non-tab characters)',
  },
  '\\n': {
    name: 'Newline / Line Feed (LF)',
    cat: 'Escape / Line Break',
    equiv: 'U+000A (LF)',
    pair: '\\N',
    engines: 'Extended (\\n/\\t) · Go RE2 · JS · PCRE · Notepad++ · Google Docs',
    status: 'clean',
    note: 'Matches or inserts a Unix/EPUB line-feed newline (LF). Used constantly in e-book cleanup to join OCR-wrapped lines or split paragraphs onto separate lines.',
    example: 'Find: (\\w+)-\\n([a-z])  →  Replace: $1$2  (rejoin hyphenated line breaks)',
  },
  '\\N': {
    name: 'Not a Newline (Any Non-LF Character)',
    cat: 'Negated Shorthand',
    equiv: '[^\\n]',
    pair: '\\n',
    engines: 'Perl 5.12+ · PCRE · Notepad++ (use [^\\n] or . in Go RE2 / JS)',
    status: 'warn',
    note: 'Matches any single character EXCEPT a newline — even when Dot-All / (?s) mode is active. In Go RE2 (Studio/GDocs) and JS (VS Code), write [^\\n] instead.',
    example: 'Portable equivalent: [^\\n]+  (matches everything up to end of line)',
  },
  '\\r': {
    name: 'Carriage Return (CR)',
    cat: 'Escape / Line Break',
    equiv: 'U+000D (CR)',
    pair: '\\R',
    engines: 'Extended (\\n/\\t) · Go RE2 · JS · PCRE · Notepad++',
    status: 'clean',
    note: 'Matches or inserts a carriage return (part of Windows CRLF \\r\\n line endings). Studio normalises open editor buffers to LF (\\n), while files on disk may contain \\r\\n.',
    example: 'Find: \\r\\n  →  Replace: \\n  (convert Windows CRLF to Unix LF)',
  },
  '\\R': {
    name: 'Any Unicode Line Break',
    cat: 'Line Break Shorthand',
    equiv: '\\r\\n|[\\n\\v\\f\\r\\u0085\\u2028\\u2029]',
    pair: '\\r',
    engines: 'PCRE · Perl · Notepad++ (use \\r?\\n in Go RE2 / JS)',
    status: 'warn',
    note: 'Matches any cross-platform line break sequence (Windows \\r\\n, Unix \\n, old Mac \\r, or Unicode line/paragraph separators). In Go RE2 & JS, use \\r?\\n.',
    example: 'Portable equivalent: \\r?\\n',
  },
  '\\s': {
    name: 'Whitespace Character',
    cat: 'Character Class',
    equiv: '[ \\t\\n\\r\\f\\v]',
    pair: '\\S',
    engines: 'Go RE2 · JS · PCRE · Python · Notepad++ · Google Docs',
    status: 'clean',
    note: 'Matches any whitespace character: space, tab (\\t), newline (\\n), carriage return (\\r), form feed (\\f), or vertical tab (\\v). Caution: \\s+ can jump across line breaks — use [ \\t]+ to stay on one line!',
    example: 'Find: [ \\t]{2,}  →  Replace: (single space) to collapse double spaces safely',
  },
  '\\S': {
    name: 'Non-Whitespace Character',
    cat: 'Negated Character Class',
    equiv: '[^\\s]',
    pair: '\\s',
    engines: 'Go RE2 · JS · PCRE · Python · Notepad++ · Google Docs',
    status: 'clean',
    note: 'Matches any visible character that is NOT whitespace (letters, digits, punctuation, symbols, HTML tags).',
    example: 'Find: ^\\s*(\\S+)  (captures first non-space token on each line)',
  },
  '\\d': {
    name: 'Decimal Digit',
    cat: 'Character Class',
    equiv: '[0-9]',
    pair: '\\D',
    engines: 'Go RE2 · JS · PCRE · Python · Notepad++ · Google Docs',
    status: 'clean',
    note: 'Matches any single ASCII digit 0–9. Add + (\\d+) to match whole numbers like footnote IDs, years, or page numbers.',
    example: 'Find: <a id="cit-\\d+" href="#ref-\\d+"><sup>(\\d+)</sup></a>',
  },
  '\\D': {
    name: 'Non-Digit Character',
    cat: 'Negated Character Class',
    equiv: '[^0-9]',
    pair: '\\d',
    engines: 'Go RE2 · JS · PCRE · Python · Notepad++ · Google Docs',
    status: 'clean',
    note: 'Matches any single character that is NOT a digit 0–9 (letters, spaces, punctuation, newlines).',
    example: 'Find: \\D+  (matches text segments between numbers)',
  },
  '\\w': {
    name: 'Word Character',
    cat: 'Character Class',
    equiv: '[A-Za-z0-9_]',
    pair: '\\W',
    engines: 'Go RE2 · JS · PCRE · Python · Notepad++ · Google Docs',
    status: 'clean',
    note: 'Matches any ASCII letter, digit, or underscore. Note: for accented/Unicode letters (é, ĉ, α, 漢), prefer \\p{L} in Go RE2!',
    example: 'Find: (\\w+)-\\n([a-z])  →  Replace: $1$2',
  },
  '\\W': {
    name: 'Non-Word Character',
    cat: 'Negated Character Class',
    equiv: '[^A-Za-z0-9_]',
    pair: '\\w',
    engines: 'Go RE2 · JS · PCRE · Python · Notepad++ · Google Docs',
    status: 'clean',
    note: 'Matches any character that is NOT a letter, digit, or underscore — including spaces, punctuation, quotes, and HTML angle brackets.',
    example: 'Find: \\W+  (matches punctuation/space separators between words)',
  },
  '\\b': {
    name: 'Word Boundary (Zero-Width Anchor)',
    cat: 'Anchor',
    equiv: 'Between \\w and \\W',
    pair: '\\B',
    engines: 'Go RE2 · JS · PCRE · Python · Notepad++ · Google Docs',
    status: 'clean',
    note: 'Matches the invisible boundary between a word character (\\w) and a non-word character (\\W) without consuming any text — ensures "cat" does not match "catalog".',
    example: 'Find: \\bcolour\\b  (matches whole word "colour" only)',
  },
  '\\B': {
    name: 'Non-Word Boundary (Zero-Width Anchor)',
    cat: 'Negated Anchor',
    equiv: 'Inside a word or between non-words',
    pair: '\\b',
    engines: 'Go RE2 · JS · PCRE · Python · Notepad++ · Google Docs',
    status: 'clean',
    note: 'Matches any position that is NOT a word boundary (e.g. inside the middle of a word).',
    example: 'Find: \\Bing\\B  (matches "ing" only inside a word like "sings")',
  },
  '\\h': {
    name: 'Horizontal Whitespace',
    cat: 'Whitespace Shorthand',
    equiv: '[ \\t]',
    pair: '\\H',
    engines: 'PCRE · Perl · Notepad++ (use [ \\t] in Go RE2 / JS)',
    status: 'warn',
    note: 'Matches horizontal spaces & tabs WITHOUT matching newlines. In Go RE2 (Studio/GDocs) and JS, write [ \\t] (or [ \\t\\u00A0] to include NBSP).',
    example: 'Portable equivalent: [ \\t]+',
  },
  '\\H': {
    name: 'Non-Horizontal Whitespace',
    cat: 'Negated Shorthand',
    equiv: '[^ \\t]',
    pair: '\\h',
    engines: 'PCRE · Perl · Notepad++ (use [^ \\t] in Go RE2 / JS)',
    status: 'warn',
    note: 'Matches any character except horizontal whitespace (spaces/tabs). In Go RE2 and JS, write [^ \\t].',
    example: 'Portable equivalent: [^ \\t]',
  },
  '\\v': {
    name: 'Vertical Tab / Vertical Whitespace',
    cat: 'Escape / Whitespace',
    equiv: 'U+000B (VT)',
    pair: '\\V',
    engines: 'Go RE2 · JS (VT) · PCRE/Notepad++ (all vertical breaks)',
    status: 'clean',
    note: 'Matches ASCII Vertical Tab (U+000B) in Go RE2 / JS (often left behind by InDesign/Word soft line-breaks!), or any vertical whitespace in PCRE/Perl.',
    example: 'Find: \\v  →  Replace: <br />  (convert soft line breaks)',
  },
  '\\V': {
    name: 'Non-Vertical Whitespace',
    cat: 'Negated Shorthand',
    equiv: '[^\\n\\r\\v\\f]',
    pair: '\\v',
    engines: 'PCRE · Perl · Notepad++ (use [^\\n\\r] in Go RE2 / JS)',
    status: 'warn',
    note: 'Matches any character that is NOT a vertical whitespace/line-break character in PCRE/Notepad++. In Go RE2/JS, use [^\\n\\r].',
    example: 'Portable equivalent: [^\\n\\r]+',
  },
  '\\f': {
    name: 'Form Feed (Page Break)',
    cat: 'Escape / Control Char',
    equiv: 'U+000C (FF)',
    pair: '\\n',
    engines: 'Go RE2 · JS · PCRE · Python · Notepad++',
    status: 'clean',
    note: 'Matches a Form Feed / legacy page-break control character (U+000C), frequently found in OCR text dumps and Project Gutenberg plain-text scans.',
    example: 'Find: \\f  →  Replace: \\n<hr />\\n',
  },
  '\\0': {
    name: 'Null Character (NUL)',
    cat: 'Escape / Control Char',
    equiv: 'U+0000',
    pair: '',
    engines: 'Extended · JS · PCRE · Notepad++',
    status: 'clean',
    note: 'Represents the ASCII NUL byte (U+0000). Illegal inside XML/XHTML — strip if ever encountered in corrupted OCR dumps.',
    example: 'Find: \\0  →  Replace: (empty)',
  },
  '\\\\': {
    name: 'Literal Backslash',
    cat: 'Escape',
    equiv: '\\ (U+005C)',
    pair: '',
    engines: 'Extended (\\n/\\t) · Go RE2 · JS · PCRE · Python · Notepad++',
    status: 'clean',
    note: 'Escapes the backslash itself so you match or insert a literal "\\" character (important in LaTeX, Windows file paths, and CSS content escapes).',
    example: 'Find: \\\\textbf\\{(.+?)\\}  →  Replace: <strong>$1</strong>',
  },
  '\\A': {
    name: 'Start of Entire File / String',
    cat: 'Anchor',
    equiv: 'Offset 0 (ignores multiline ^)',
    pair: '\\z',
    engines: 'Go RE2 · PCRE · Perl · Python · Notepad++',
    status: 'clean',
    note: 'Matches ONLY at the very start of the entire document, even when multiline mode (?m) makes ^ match every line start.',
    example: 'Find: \\A\\s+  (strip leading blank lines at top of file)',
  },
  '\\z': {
    name: 'Absolute End of File / String',
    cat: 'Anchor',
    equiv: 'Final offset (ignores multiline $)',
    pair: '\\A',
    engines: 'Go RE2 · PCRE · Perl · Notepad++',
    status: 'clean',
    note: 'Matches ONLY at the very end of the entire document (after any trailing newline), unlike $ in multiline mode.',
    example: 'Find: \\s+\\z  (trim trailing blank lines at bottom of file)',
  },
  '\\Z': {
    name: 'End of File (or Before Final Newline)',
    cat: 'Anchor',
    equiv: 'Before final \\n or EOF',
    pair: '\\A',
    engines: 'PCRE · Perl · Python · Notepad++ (use \\z in Go RE2)',
    status: 'warn',
    note: 'Matches at the end of the string or right before a single trailing newline. In Go RE2, use \\z for strict end-of-string.',
    example: 'Portable equivalent in Go RE2: \\n?\\z',
  },
  '^': {
    name: 'Start of Line Anchor (or Negation in [^…])',
    cat: 'Anchor / Operator',
    equiv: 'Line start (multiline) / NOT inside […]',
    pair: '$',
    engines: 'Go RE2 · JS · PCRE · Python · Notepad++ · Google Docs',
    status: 'clean',
    note: 'At the start of a pattern, matches the beginning of each line (multiline mode is ON by default in Studio). Inside square brackets [^a-z], it NEGATES the character class.',
    example: 'Find: ^([A-Z].+?)$  →  Replace: \\t\\t<p>$1</p>',
  },
  '$': {
    name: 'End of Line Anchor (or Replacement Variable)',
    cat: 'Anchor / Replacement',
    equiv: 'Line end (Find) / Capture prefix $1 (Replace)',
    pair: '^',
    engines: 'Go RE2 · JS · PCRE · Python · Notepad++ · Google Docs',
    status: 'clean',
    note: 'In Find: matches the end of a line before \\n. In Replace: introduces captured groups ($1, $2) or full match ($&). Use \\$ in Find to match a literal dollar sign.',
    example: 'Find: (\\w+)-$\\n([a-z])  →  Replace: $1$2',
  },
  '.': {
    name: 'Wildcard — Any Character (Except Newline)',
    cat: 'Wildcard',
    equiv: 'Any char ≠ \\n (or any char with .s / (?s))',
    pair: '\\.',
    engines: 'Go RE2 · JS · PCRE · Python · Notepad++ · Google Docs',
    status: 'clean',
    note: 'Matches any single character except \\n (unless Dot-All .s / (?s) is toggled ON). To match a literal full stop/period, escape it as \\.!',
    example: 'Find: Dr\\.  (literal "Dr.", NOT "Dra" or "Dry"!)',
  },
  '*': {
    name: 'Zero or More (Greedy Quantifier)',
    cat: 'Quantifier',
    equiv: '{0,}',
    pair: '*?',
    engines: 'Go RE2 · JS · PCRE · Python · Notepad++ · Google Docs',
    status: 'clean',
    note: 'Repeats the preceding token 0 or more times as greedily as possible (e.g. \\s* matches optional whitespace). Add ? (*?) to make it lazy.',
    example: 'Find: ^\\s*<p>  (matches <p> with any leading indentation)',
  },
  '+': {
    name: 'One or More (Greedy Quantifier)',
    cat: 'Quantifier',
    equiv: '{1,}',
    pair: '+?',
    engines: 'Go RE2 · JS · PCRE · Python · Notepad++ · Google Docs',
    status: 'clean',
    note: 'Repeats the preceding token 1 or more times (e.g. \\d+ matches a whole number, \\w+ matches a word). Add ? (+?) to match as little as possible.',
    example: 'Find: (\\w+[a-z])\\n([a-z]\\w+)  →  Replace: $1 $2',
  },
  '?': {
    name: 'Optional (0 or 1) / Lazy Modifier',
    cat: 'Quantifier / Modifier',
    equiv: '{0,1} or lazy suffix (*?, +?)',
    pair: '+',
    engines: 'Go RE2 · JS · PCRE · Python · Notepad++ · Google Docs',
    status: 'clean',
    note: 'After a token: makes it optional (0 or 1 times, e.g. colou?r matches color & colour). After *, +, or {n,m}: switches the quantifier from greedy to lazy!',
    example: 'Find: <em>(.+?)</em>  (stops at the FIRST </em> instead of the last!)',
  },
  '.*?': {
    name: 'Lazy Match-All (0 or More)',
    cat: 'Quantifier Combo',
    equiv: 'Shortest match between delimiters',
    pair: '.*',
    engines: 'Go RE2 · JS · PCRE · Python · Notepad++ · Google Docs',
    status: 'clean',
    note: 'Matches 0 or more characters as SHORTLY as possible — the #1 safest pattern for matching inside XHTML tags or quotes without swallowing the entire paragraph!',
    example: 'Find: <span class="calibre\\d+">(.*?)</span>  →  Replace: $1',
  },
  '.+?': {
    name: 'Lazy Match-All (1 or More)',
    cat: 'Quantifier Combo',
    equiv: 'Shortest non-empty match',
    pair: '.+',
    engines: 'Go RE2 · JS · PCRE · Python · Notepad++ · Google Docs',
    status: 'clean',
    note: 'Matches 1 or more characters as shortly as possible — ensures the captured text inside tags/quotes is non-empty without over-matching.',
    example: 'Find: ^([A-Z])(.+?)$  →  Replace: \\t\\t<p>$1$2</p>',
  },
  '.*': {
    name: 'Greedy Match-All (0 or More)',
    cat: 'Quantifier Combo',
    equiv: 'Longest match to end of line',
    pair: '.*?',
    engines: 'Go RE2 · JS · PCRE · Python · Notepad++ · Google Docs',
    status: 'clean',
    note: 'Matches 0 or more characters as GREEDILY as possible to the end of the line (or file if .s is ON). Prefer .*? when matching XHTML tags!',
    example: 'Find: <!--.*-->  (warning: use <!--.*?--> if two comments share a line)',
  },
  '.+': {
    name: 'Greedy Match-All (1 or More)',
    cat: 'Quantifier Combo',
    equiv: 'Longest non-empty match',
    pair: '.+?',
    engines: 'Go RE2 · JS · PCRE · Python · Notepad++ · Google Docs',
    status: 'clean',
    note: 'Matches 1 or more characters greedily to the end of the line.',
    example: 'Find: ^#\\s+(.+)$  →  Replace: <h1>$1</h1>',
  },
  '*?': {
    name: 'Lazy Zero-or-More Quantifier',
    cat: 'Quantifier',
    equiv: '{0,}? (non-greedy)',
    pair: '*',
    engines: 'Go RE2 · JS · PCRE · Python · Notepad++ · Google Docs',
    status: 'clean',
    note: 'Non-greedy version of *: matches as few repetitions as possible.',
    example: 'Find: <p[^>]*?>  (matches a single opening <p> tag)',
  },
  '+?': {
    name: 'Lazy One-or-More Quantifier',
    cat: 'Quantifier',
    equiv: '{1,}? (non-greedy)',
    pair: '+',
    engines: 'Go RE2 · JS · PCRE · Python · Notepad++ · Google Docs',
    status: 'clean',
    note: 'Non-greedy version of +: matches at least 1 character, stopping at the earliest possible point.',
    example: 'Find: “(.+?)”  (matches each quoted dialogue span individually)',
  },
  '|': {
    name: 'Alternation (Logical OR)',
    cat: 'Operator',
    equiv: 'A OR B',
    pair: '(?:…)',
    engines: 'Go RE2 · JS · PCRE · Python · Notepad++ · Google Docs',
    status: 'clean',
    note: 'Matches either the expression on the left OR the expression on the right. Wrap in parentheses to limit scope: (I|he|she|it|they).',
    example: 'Find: " (I|he|she|it|they)  →  Replace: ” $1',
  },
  '(?:': {
    name: 'Non-Capturing Group',
    cat: 'Grouping',
    equiv: '(?:pattern)',
    pair: '(',
    engines: 'Go RE2 · JS · PCRE · Python · Notepad++ · Google Docs',
    status: 'clean',
    note: 'Groups alternatives or quantifiers together WITHOUT creating a numbered $1/$2 capture slot — keeps replacement numbers clean and speeds up matching.',
    example: 'Find: (?:Mr|Mrs|Dr)\\.\\s+([A-Z]\\w+)  ($1 is the surname only)',
  },
  '(?i)': {
    name: 'Inline Flag: Case-Insensitive',
    cat: 'Inline Flag',
    equiv: 'Ignore case from here on',
    pair: '(?-i)',
    engines: 'Go RE2 · PCRE · Perl · Python · Notepad++ (JS uses /i flag)',
    status: 'clean',
    note: 'Turns case-insensitive matching ON inside a regex pattern (works in Go RE2, Google Docs, PCRE & Notepad++). Turn back off with (?-i).',
    example: 'Find: (?i)<br\\s*/?>  (matches <br>, <BR/>, <Br />)',
  },
  '(?-i)': {
    name: 'Inline Flag: Case-Sensitive',
    cat: 'Inline Flag',
    equiv: 'Require exact case',
    pair: '(?i)',
    engines: 'Go RE2 · PCRE · Perl · Notepad++',
    status: 'clean',
    note: 'Disables case-insensitive matching for the rest of the pattern or current group.',
    example: 'Find: (?-i)\\bGod\\b  (matches capitalised "God" only)',
  },
  '(?m)': {
    name: 'Inline Flag: Multiline (^ and $ per line)',
    cat: 'Inline Flag',
    equiv: '^/$ match every line boundary',
    pair: '(?s)',
    engines: 'Go RE2 · PCRE · Perl · Python · Notepad++',
    status: 'clean',
    note: 'Makes ^ and $ match the start and end of every line rather than only the start and end of the whole file.',
    example: 'Find: (?m)^\\s+$  (matches whitespace-only blank lines)',
  },
  '(?s)': {
    name: 'Inline Flag: Dot-All (. matches \\n)',
    cat: 'Inline Flag',
    equiv: '. matches newlines too',
    pair: '(?m)',
    engines: 'Go RE2 · PCRE · Perl · Python · Notepad++ (Studio .s toggle)',
    status: 'clean',
    note: 'Allows the dot wildcard (.) to match newline characters (\\n) so patterns like <!--.*?--> work across multi-line blocks!',
    example: 'Find: (?s)<!--.*?-->  (matches multi-line XHTML comments)',
  },
  '(?U)': {
    name: 'Inline Flag: Ungreedy / Lazy Swap (Go RE2)',
    cat: 'Inline Flag',
    equiv: 'Swaps * / *? and + / +?',
    pair: '.*?',
    engines: 'Go RE2 · PCRE',
    status: 'clean',
    note: 'In Go RE2 & PCRE, makes all quantifiers (*, +) lazy by default and (*?, +?) greedy.',
    example: 'Find: (?U)<p>.*</p>',
  },
  '(?=': {
    name: 'Positive Lookahead (Zero-Width)',
    cat: 'Lookaround',
    equiv: 'Followed by … (without consuming)',
    pair: '(?!',
    engines: 'JS (VS Code) · PCRE · Perl · Python · Notepad++ (NOT Go RE2)',
    status: 'warn',
    note: 'Asserts that what follows matches the pattern without including it in the match. Supported in Studio’s in-editor JS regex engine & VS Code/Notepad++, NOT in Go RE2 (use capturing groups in Go RE2).',
    example: 'Find: (?<=\\w)(?=[A-Z])  (split camelCase boundaries)',
  },
  '(?!': {
    name: 'Negative Lookahead (Zero-Width)',
    cat: 'Lookaround',
    equiv: 'NOT followed by …',
    pair: '(?=',
    engines: 'JS (VS Code) · PCRE · Perl · Python · Notepad++ (NOT Go RE2)',
    status: 'warn',
    note: 'Asserts that what follows does NOT match the pattern. Supported in Studio’s in-editor JS regex engine, VS Code & Notepad++, NOT in Go RE2.',
    example: 'Find: <(?!/?(?:p|em|strong)\\b)[^>]+>  (match tags other than p/em/strong)',
  },
  '(?<=': {
    name: 'Positive Lookbehind (Zero-Width)',
    cat: 'Lookaround',
    equiv: 'Preceded by … (without consuming)',
    pair: '(?<!',
    engines: 'JS (ES2018+ / VS Code) · PCRE · Python · Notepad++ (NOT Go RE2)',
    status: 'warn',
    note: 'Asserts that what precedes the current position matches without consuming it. Works in Studio’s in-editor JS regex engine, VS Code & Notepad++ (not Go RE2).',
    example: 'Find: (?<=<p>)"  →  Replace: “  (smart-open quote right after <p>)',
  },
  '(?<!': {
    name: 'Negative Lookbehind (Zero-Width)',
    cat: 'Lookaround',
    equiv: 'NOT preceded by …',
    pair: '(?<=',
    engines: 'JS (ES2018+ / VS Code) · PCRE · Python · Notepad++ (NOT Go RE2)',
    status: 'warn',
    note: 'Asserts that what precedes the current position does NOT match. Works in Studio’s in-editor JS regex engine, VS Code & Notepad++ (not Go RE2).',
    example: 'Find: (?<!\\\\)"  (match unescaped quotes only)',
  },
  '$&': {
    name: 'Entire Matched Text (Replacement Token)',
    cat: 'Replacement Variable',
    equiv: '$0 (Full Match)',
    pair: '$1',
    engines: 'Studio S&R · JS (VS Code) · Perl · Google Docs',
    status: 'clean',
    note: 'In the Replace box, inserts the ENTIRE matched substring — great for wrapping matches in XHTML tags without needing outer capturing parentheses!',
    example: 'Find: \\b1984\\b  →  Replace: <em>$&</em>',
  },
  '$0': {
    name: 'Entire Matched Text (Replacement Token)',
    cat: 'Replacement Variable',
    equiv: '$& (Full Match)',
    pair: '$1',
    engines: 'Go RE2 · Notepad++ · PCRE (use $& in JS / VS Code)',
    status: 'clean',
    note: 'Refers to the entire regex match in Go RE2 & Notepad++ replacements (use $& in Studio’s in-editor JS Replace box).',
    example: 'Find: ISBN\\s+[0-9-]+  →  Replace: <code>$0</code>',
  },
  '$$': {
    name: 'Literal Dollar Sign (Replacement Escape)',
    cat: 'Replacement Escape',
    equiv: '$ (literal)',
    pair: '$1',
    engines: 'Studio S&R · Go RE2 · JS (VS Code)',
    status: 'clean',
    note: 'In the Replace box, outputs a single literal "$" character so it is not treated as a capture group reference.',
    example: 'Replace: $$9.99  →  outputs "$9.99"',
  },
};

export function inspectRegexToken(raw) {
  const s = String(raw || '').trim();
  if (!s || s.length > 24) return null;

  // 1. Direct lookup in core token table
  if (Object.prototype.hasOwnProperty.call(REGEX_TOKEN_DB, s)) {
    return { token: s, ...REGEX_TOKEN_DB[s] };
  }

  // 2. Replacement capture groups: $1..$99 or ${1}..${99}
  const capM = s.match(/^\$\{?(\d{1,2})\}?$/);
  if (capM) {
    const n = Number(capM[1]);
    return {
      token: s,
      name: n === 0 ? 'Entire Matched Text' : `Capture Group #${n} (Replacement)`,
      cat: 'Replacement Variable',
      equiv: n === 0 ? '$&' : `Text captured by (...) #${n}`,
      pair: n > 0 ? `\\${n}` : '$1',
      engines: 'Studio S&R · Go RE2 · JS (VS Code) · Google Docs · Notepad++',
      status: 'clean',
      note: n === 0
        ? 'Inserts the entire text matched by the Find pattern.'
        : `Inserts the text captured by the #${n} pair of parentheses (...) in your Find pattern. Use \${${n}} when a digit immediately follows (e.g. \${${n}}0).`,
      example: `Find: (\\w+)-\\n([a-z])  →  Replace: $1$2`,
    };
  }

  // 3. Backreference \1..\9
  const backM = s.match(/^\\([1-9])$/);
  if (backM) {
    const n = backM[1];
    return {
      token: s,
      name: `Backreference to Group #${n}`,
      cat: 'Backreference',
      equiv: `Matches same text as group #${n} (or Replace $` + n + `)`,
      pair: `$${n}`,
      engines: 'JS (VS Code) · Perl · Python · PCRE · Notepad++ (NOT Go RE2 Find)',
      status: 'warn',
      note: `In Find (JS/PCRE/Python/Notepad++): matches the exact same text previously captured by group #${n} (e.g. \\b(\\w+)\\s+\\1\\b catches duplicate words like "the the"). In Replace, prefer $${n} in Studio/VS Code/Google Docs!`,
      example: `Find: \\b(\\w+)\\s+\\1\\b  (finds repeated words like "the the")`,
    };
  }

  // 4. Unicode property classes \p{...} / \P{...}
  const uniM = s.match(/^\\([pP])\{([A-Za-z_]+)\}$/);
  if (uniM) {
    const neg = uniM[1] === 'P';
    const prop = uniM[2];
    const descMap = {
      L: 'any Unicode letter (Latin, Greek, Cyrillic, Han, Arabic, Hebrew, etc.)',
      Lu: 'any uppercase Unicode letter',
      Ll: 'any lowercase Unicode letter',
      N: 'any Unicode numeric digit',
      P: 'any Unicode punctuation mark',
      Z: 'any Unicode space/separator (including NBSP)',
      Greek: 'any Greek & Polytonic Greek character',
      Han: 'any CJKV Hanzi / Kanji / Hanja character',
      Hiragana: 'any Japanese Hiragana character',
      Katakana: 'any Japanese Katakana character',
      Hangul: 'any Korean Hangeul syllable/jamo',
      Arabic: 'any Arabic / Persian script character',
      Hebrew: 'any Hebrew / Yiddish script character',
      Cyrillic: 'any Cyrillic script character',
      Latin: 'any Latin / accented European letter',
    };
    return {
      token: s,
      name: `${neg ? 'Negated ' : ''}Unicode Property: ${prop}`,
      cat: 'Unicode Character Class',
      equiv: neg ? `NOT \\p{${prop}}` : `Unicode category/script "${prop}"`,
      pair: `\\${neg ? 'p' : 'P'}{${prop}}`,
      engines: 'Go RE2 · JS (with /u) · PCRE · Perl',
      status: 'clean',
      note: `Matches any single character ${neg ? 'NOT belonging to' : 'belonging to'} ${descMap[prop] || `Unicode property/script "${prop}"`}. Far superior to [a-zA-Z] for multilingual e-books!`,
      example: `Find: \\p{Greek}+  (matches Greek words including Polytonic breathings)`,
    };
  }

  // 5. Quantifier range {n}, {n,}, {n,m}, {n,m}?
  const qM = s.match(/^\{(\d+)(,(\d*))?\}(\?)?$/);
  if (qM) {
    const min = qM[1];
    const hasComma = Boolean(qM[2]);
    const max = qM[3];
    const lazy = Boolean(qM[4]);
    const desc = !hasComma
      ? `exactly ${min} time(s)`
      : max
        ? `between ${min} and ${max} time(s)`
        : `${min} or more time(s)`;
    return {
      token: s,
      name: `Repetition Quantifier (${desc}${lazy ? ', lazy' : ''})`,
      cat: 'Quantifier',
      equiv: desc,
      pair: lazy ? s.slice(0, -1) : `${s}?`,
      engines: 'Go RE2 · JS · PCRE · Python · Notepad++ · Google Docs',
      status: 'clean',
      note: `Repeats the preceding token ${desc}${lazy ? ' as lazily (shortly) as possible' : ''}.`,
      example: 'Find: \\d{4}  (matches a 4-digit year like 1984 or 2026)',
    };
  }

  // 6. Hex / Unicode escapes: \uXXXX, \xXX, \x{XXXX}
  const hexM = s.match(/^\\(?:u([0-9a-fA-F]{4})|x([0-9a-fA-F]{2})|x\{([0-9a-fA-F]{1,6})\})$/);
  if (hexM) {
    const hex = (hexM[1] || hexM[2] || hexM[3]).toUpperCase();
    const cp = parseInt(hex, 16);
    const glyph = cp === 0x00A0 ? 'NBSP' : (cp >= 32 && cp <= 0x10FFFF ? String.fromCodePoint(cp) : `CTRL U+${hex.padStart(4, '0')}`);
    return {
      token: s,
      name: `Unicode / Hex Character Escape (U+${hex.padStart(4, '0')})`,
      cat: 'Code Point Escape',
      equiv: `“${glyph}” (U+${hex.padStart(4, '0')} · dec ${cp})`,
      pair: '',
      engines: s.startsWith('\\x{') ? 'Go RE2 · PCRE · Perl · Notepad++' : 'JS (VS Code) · Python · PCRE',
      status: 'clean',
      note: `Matches the exact Unicode code point U+${hex.padStart(4, '0')} (${glyph}). In Go RE2 use \\x{${hex}}; in JS/VS Code use \\u${hex.padStart(4, '0')}.`,
      example: 'Common EPUB escapes: \\u00A0 (NBSP), \\u2014 (—), \\u201C (“), \\u201D (”)',
    };
  }

  // 7. POSIX character classes [:alpha:], [:digit:], etc.
  const posixM = s.match(/^\[:(alpha|alnum|ascii|blank|cntrl|digit|graph|lower|print|punct|space|upper|word|xdigit):\]$/);
  if (posixM) {
    return {
      token: s,
      name: `POSIX Character Class [:${posixM[1]}:]`,
      cat: 'POSIX Class (Inside […])',
      equiv: `[[:${posixM[1]}:]]`,
      pair: `[^[:${posixM[1]}:]]`,
      engines: 'Go RE2 · PCRE · Perl · Notepad++ (wrap inside outer […])',
      status: 'clean',
      note: `POSIX named character class for "${posixM[1]}" characters. Always place inside outer square brackets like [[:${posixM[1]}:]] in Go RE2/PCRE.`,
      example: `Find: [[:${posixM[1]}:]]+`,
    };
  }

  // 8. Escaped literal punctuation (\., \?, \*, \+, \[, \], \(, \), \{, \}, \^, \$, \|, \/)
  const escM = s.match(/^\\([.?*+[\](){}^$|/\-])$/);
  if (escM) {
    return {
      token: s,
      name: `Escaped Literal “${escM[1]}”`,
      cat: 'Literal Escape',
      equiv: `Literal character "${escM[1]}"`,
      pair: escM[1],
      engines: 'Go RE2 · JS · PCRE · Python · Notepad++ · Google Docs',
      status: 'clean',
      note: `The backslash removes the special regex meaning of "${escM[1]}" so it matches a plain literal "${escM[1]}" character in your text.`,
      example: `Find: \\${escM[1]}  (matches literal "${escM[1]}" safely)`,
    };
  }

  return null;
}

function renderRegexTokenCardHTML(tok) {
  return `
    <div class="pop-header">
      <span class="pop-badge" style="color:var(--accent)">.* Regex &amp; S&amp;R Token</span>
      <button type="button" class="pop-close" title="Close">×</button>
    </div>
    <div class="pop-dict">
      <div class="pop-dict-head" style="flex-wrap:wrap;gap:6px;align-items:center">
        <span style="display:inline-flex;align-items:center;justify-content:center;min-width:30px;height:28px;padding:0 7px;border-radius:5px;background:rgba(99,102,241,0.18);border:1px solid rgba(99,102,241,0.5);font-family:Consolas,monospace;font-size:15px;font-weight:700;color:var(--fg-strong)">${escapeHTML(tok.token)}</span>
        <strong style="font-size:14px;color:var(--fg-strong)">${escapeHTML(tok.name)}</strong>
        <span class="lib-val-pill muted" style="font-size:10px">${escapeHTML(tok.cat)}</span>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:5px;margin-top:6px">
        <span class="lib-val-pill ${tok.status === 'warn' ? 'warn' : 'clean'}">${escapeHTML(tok.engines)}</span>
      </div>
      <div style="margin-top:7px;padding:6px 8px;border-radius:5px;background:var(--bg-workbench);border:1px solid var(--border);font-family:Consolas,monospace;font-size:11.5px;display:flex;flex-wrap:wrap;gap:10px;align-items:center">
        <span>Meaning / Equiv: <strong>${escapeHTML(tok.equiv)}</strong></span>
        ${tok.pair ? `<button type="button" class="small-btn" data-regex-pair="${escapeHTML(tok.pair)}" style="margin-left:auto;padding:1px 6px;font-size:10.5px" title="Inspect opposite / paired token">Opposite / Pair: <code>${escapeHTML(tok.pair)}</code> →</button>` : ''}
      </div>
      <div class="pop-dict-def" style="margin-top:6px;line-height:1.5">${escapeHTML(tok.note)}</div>
      ${tok.example ? `<div style="margin-top:6px;padding:5px 8px;border-radius:4px;background:rgba(128,128,128,0.1);font-family:Consolas,monospace;font-size:11px;color:var(--fg-strong)"><strong>Example:</strong> ${escapeHTML(tok.example)}</div>` : ''}
    </div>
  `;
}

function renderExternalRefButtonsHTML(term, langHint = '') {
  const cleanTerm = String(term || '').trim();
  if (!cleanTerm) return '';
  const enc = encodeURIComponent(cleanTerm);
  const wiktTitle = encodeURIComponent(cleanTerm.toLowerCase().replace(/\s+/g, '_'));
  const baseLang = String(langHint || '').toLowerCase().split(/[-_]/)[0];
  const wiktSub = ['fr', 'it', 'es', 'de', 'pt', 'la', 'eo', 'el', 'pl', 'cs', 'sk'].includes(baseLang) ? baseLang : 'en';
  const wiktLabel = wiktSub === 'en' ? 'Wiktionary ↗' : `Wiktionary (${wiktSub}) ↗`;
  return `
    <div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:8px;padding-top:6px;border-top:1px solid var(--border)">
      <button type="button" class="small-btn" data-dict-ext="https://en.wikipedia.org/wiki/Special:Search?search=${enc}" title="Search Wikipedia in web browser">Wikipedia ↗</button>
      <button type="button" class="small-btn" data-dict-ext="https://${wiktSub}.wiktionary.org/wiki/${wiktTitle}" title="Open Wiktionary entry in web browser">${wiktLabel}</button>
      <button type="button" class="small-btn" data-dict-ext="https://www.oed.com/search/dictionary/?scope=Entries&q=${enc}" title="Search Oxford English Dictionary in web browser">Oxford ↗</button>
      <button type="button" class="small-btn" data-dict-ext="https://www.merriam-webster.com/dictionary/${enc}" title="Open Merriam-Webster entry in web browser">Webster’s ↗</button>
    </div>
  `;
}

// --- Specialized Rich Cards: Scripture (WEB), Chemistry/Drugs, Periodic Elements & Astronomy ---
// Complete 118 IUPAC Periodic Table symbols -> [Atomic Number, Element Name]
const PERIODIC_SYM_META = {
  H: [1, 'Hydrogen'], He: [2, 'Helium'], Li: [3, 'Lithium'], Be: [4, 'Beryllium'], B: [5, 'Boron'],
  C: [6, 'Carbon'], N: [7, 'Nitrogen'], O: [8, 'Oxygen'], F: [9, 'Fluorine'], Ne: [10, 'Neon'],
  Na: [11, 'Sodium'], Mg: [12, 'Magnesium'], Al: [13, 'Aluminium'], Si: [14, 'Silicon'], P: [15, 'Phosphorus'],
  S: [16, 'Sulfur'], Cl: [17, 'Chlorine'], Ar: [18, 'Argon'], K: [19, 'Potassium'], Ca: [20, 'Calcium'],
  Sc: [21, 'Scandium'], Ti: [22, 'Titanium'], V: [23, 'Vanadium'], Cr: [24, 'Chromium'], Mn: [25, 'Manganese'],
  Fe: [26, 'Iron'], Co: [27, 'Cobalt'], Ni: [28, 'Nickel'], Cu: [29, 'Copper'], Zn: [30, 'Zinc'],
  Ga: [31, 'Gallium'], Ge: [32, 'Germanium'], As: [33, 'Arsenic'], Se: [34, 'Selenium'], Br: [35, 'Bromine'],
  Kr: [36, 'Krypton'], Rb: [37, 'Rubidium'], Sr: [38, 'Strontium'], Y: [39, 'Yttrium'], Zr: [40, 'Zirconium'],
  Nb: [41, 'Niobium'], Mo: [42, 'Molybdenum'], Tc: [43, 'Technetium'], Ru: [44, 'Ruthenium'], Rh: [45, 'Rhodium'],
  Pd: [46, 'Palladium'], Ag: [47, 'Silver'], Cd: [48, 'Cadmium'], In: [49, 'Indium'], Sn: [50, 'Tin'],
  Sb: [51, 'Antimony'], Te: [52, 'Tellurium'], I: [53, 'Iodine'], Xe: [54, 'Xenon'], Cs: [55, 'Caesium'],
  Ba: [56, 'Barium'], La: [57, 'Lanthanum'], Ce: [58, 'Cerium'], Pr: [59, 'Praseodymium'], Nd: [60, 'Neodymium'],
  Pm: [61, 'Promethium'], Sm: [62, 'Samarium'], Eu: [63, 'Europium'], Gd: [64, 'Gadolinium'], Tb: [65, 'Terbium'],
  Dy: [66, 'Dysprosium'], Ho: [67, 'Holmium'], Er: [68, 'Erbium'], Tm: [69, 'Thulium'], Yb: [70, 'Ytterbium'],
  Lu: [71, 'Lutetium'], Hf: [72, 'Hafnium'], Ta: [73, 'Tantalum'], W: [74, 'Tungsten'], Re: [75, 'Rhenium'],
  Os: [76, 'Osmium'], Ir: [77, 'Iridium'], Pt: [78, 'Platinum'], Au: [79, 'Gold'], Hg: [80, 'Mercury'],
  Tl: [81, 'Thallium'], Pb: [82, 'Lead'], Bi: [83, 'Bismuth'], Po: [84, 'Polonium'], At: [85, 'Astatine'],
  Rn: [86, 'Radon'], Fr: [87, 'Francium'], Ra: [88, 'Radium'], Ac: [89, 'Actinium'], Th: [90, 'Thorium'],
  Pa: [91, 'Protactinium'], U: [92, 'Uranium'], Np: [93, 'Neptunium'], Pu: [94, 'Plutonium'], Am: [95, 'Americium'],
  Cm: [96, 'Curium'], Bk: [97, 'Berkelium'], Cf: [98, 'Californium'], Es: [99, 'Einsteinium'], Fm: [100, 'Fermium'],
  Md: [101, 'Mendelevium'], No: [102, 'Nobelium'], Lr: [103, 'Lawrencium'], Rf: [104, 'Rutherfordium'], Db: [105, 'Dubnium'],
  Sg: [106, 'Seaborgium'], Bh: [107, 'Bohrium'], Hs: [108, 'Hassium'], Mt: [109, 'Meitnerium'], Ds: [110, 'Darmstadtium'],
  Rg: [111, 'Roentgenium'], Cn: [112, 'Copernicium'], Nh: [113, 'Nihonium'], Fl: [114, 'Flerovium'], Mc: [115, 'Moscovium'],
  Lv: [116, 'Livermorium'], Ts: [117, 'Tennessine'], Og: [118, 'Oganesson'],
};

const LOOKUP_LANG_OPTIONS = [
  ['', '🌐 Auto-detect'],
  ['en-GB', '🇬🇧 English (UK)'],
  ['en-US', '🇺🇸 English (US)'],
  ['chem', '⚛️ Chemistry & Formulas'],
  ['elements', '🧪 Periodic Elements'],
  ['pharma', '💊 Medicine & WHO EML'],
  ['pokedex', '🐾 Pokédex'],
  ['astro', '🌌 Astronomy & Stars'],
  ['places', '🗺 Places & Gazetteer'],
  ['brands', '🏢 Brands & Trademarks'],
  ['acronyms', '🔤 Acronyms & Initialisms'],
  ['firearms', '🔫 Firearms & Calibres'],
  ['gaming', '⚔ Gaming & Fiction'],
  ['lit', '📜 Literature, Plays & Food'],
  ['fr', '🇫🇷 French'],
  ['it', '🇮🇹 Italian'],
  ['es', '🇪🇸 Spanish'],
  ['de', '🇩🇪 German'],
  ['nl', '🇳🇱 Dutch / Afrikaans'],
  ['pt', '🇵🇹 Portuguese'],
  ['la', '🏛 Latin'],
  ['eo', '★ Esperanto'],
  ['el', '🇬🇷 Monotonic Greek'],
  ['grc', '📜 Koine Greek'],
  ['cop', '☥ Coptic'],
  ['ja', '🇯🇵 Japanese'],
  ['ko', '🇰🇷 Korean'],
  ['pl', '🇵🇱 Polish'],
  ['ru', '🇷🇺 Russian'],
  ['mi', '🇳🇿 Māori'],
  ['cs', '🇨🇿 Czech'],
  ['sk', '🇸🇰 Slovak'],
  ['isv', '🜲 Interslavic'],
];

// Render [[Term]] or [[Term|Label]] inline clickable cross-links inside any dictionary/card definition.
function renderLinkedDefHTML(rawText) {
  const escaped = escapeHTML(String(rawText || ''));
  const linked = escaped.replace(/\[\[([^|\]]+)(?:\|([^\]]+))?\]\]/g, (_, target, label) => {
    const cleanTarget = String(target || '').trim();
    const display = String(label || target || '').trim();
    return `<button type="button" class="pop-inline-link" data-pop-thes="${cleanTarget}" title="Open “${cleanTarget}” in Dictionary Card">${display}</button>`;
  });
  return linked.replace(/(?:^|\n)🏛 Greek origin:\s*([^\n]+)/g, (_, origin) =>
    `<div class="pop-greek-origin"><strong>🏛 Greek origin:</strong> <span>${origin}</span></div>`
  );
}

// Match an exact or title-cased 1–2 letter chemical element symbol (e.g. "C", "Ba", "Au", "In", "He", "I")
function matchChemicalSymbolMeta(rawToken) {
  const t = String(rawToken || '').trim().replace(/^["'“”‘’(\[]+|["'“”‘’)\],.;:!?]+$/g, '');
  if (!t || t.length > 2) return null;
  if (PERIODIC_SYM_META[t]) return { sym: t, z: PERIODIC_SYM_META[t][0], name: PERIODIC_SYM_META[t][1] };
  const cap = t.charAt(0).toUpperCase() + t.slice(1).toLowerCase();
  if (PERIODIC_SYM_META[cap]) return { sym: cap, z: PERIODIC_SYM_META[cap][0], name: PERIODIC_SYM_META[cap][1] };
  return null;
}

// Render smart disambiguation cross-links inside cards so single-letter symbols, short words,
// placenames, and element cards never suffer false positives and let you jump between senses in 1 click!
function renderDisambigBarHTML(rawQuery, entry, langHint = '', special = null) {
  const chips = [];
  const q = String(rawQuery || '').trim();
  const symMeta = matchChemicalSymbolMeta(q);
  const defStr = String(entry?.definition || '');
  const isElemCard = Boolean(special && special.headerBadge && special.headerBadge.includes('Periodic Table'));
  const isPlaceCard = Boolean(special && special.cardClass === 'pop-card-place');
  const isBrandCard = /Trademark|Service Mark|Standard Mark/i.test(String(entry?.source || ''));
  const isAcroCard = Boolean(special && special.cardClass === 'pop-card-acro');

  if (symMeta && !isElemCard) {
    chips.push(`<button type="button" class="pop-elem-chip" data-pop-thes="${escapeHTML(symMeta.name)}" data-pop-lang="chem" title="View Periodic Table Element Card for ${escapeHTML(symMeta.name)} (${escapeHTML(symMeta.sym)}, Z=${symMeta.z})">⚛ Element: ${escapeHTML(symMeta.sym)} · ${escapeHTML(symMeta.name)} (Z=${symMeta.z})</button>`);
  }
  if (isElemCard && q && q.length <= 2) {
    chips.push(`<button type="button" class="sv-chip" data-pop-thes="${escapeHTML(q.toLowerCase())}" data-pop-lang="en-GB" title="Look up “${escapeHTML(q.toLowerCase())}” as an English word/letter instead">📖 English sense: “${escapeHTML(q.toLowerCase())}”</button>`);
  }
  if ((isPlaceCard || isBrandCard || isAcroCard) && q && !q.includes(' ') && q.length >= 2) {
    chips.push(`<button type="button" class="sv-chip" data-pop-thes="${escapeHTML(q.toLowerCase())}" data-pop-lang="en-GB" title="Look up “${escapeHTML(q.toLowerCase())}” in general English dictionary">📖 Also English sense: “${escapeHTML(q.toLowerCase())}”</button>`);
  }
  if (!chips.length) return '';
  return `<div class="pop-disambig-row"><span class="pop-meta-lbl">See also / Disambiguate:</span> ${chips.join(' ')}</div>`;
}

// Render sleek "Lookup in another language" switcher bar right inside any Dictionary Card
function renderLangSwitchBarHTML(rawQuery, langHint = '') {
  const cur = String(langHint || '').trim();
  const normCur = cur.toLowerCase();
  return `
    <div class="pop-lang-switch-row">
      <label class="pop-meta-lbl" style="white-space:nowrap">🔍 Lookup in:</label>
      <select class="pop-lang-select" data-pop-lang-switch="${escapeHTML(rawQuery || '')}" title="Re-look up this term in another language dictionary">
        ${LOOKUP_LANG_OPTIONS.map(([code, lbl]) => {
          const sel = code.toLowerCase() === normCur || (!normCur && code === '');
          return `<option value="${escapeHTML(code)}" ${sel ? 'selected' : ''}>${escapeHTML(lbl)}</option>`;
        }).join('')}
      </select>
    </div>
  `;
}

function formatChemFormulaHTML(formula) {
  return escapeHTML(String(formula || '')).replace(/(\d+)/g, '<sub>$1</sub>');
}

const SCRIPTURE_REF_RE = /\b(?:(?:1|2|3|I|II|III)\s+)?(?:Genesis|Gen\.?|Exodus|Exod?\.?|Leviticus|Lev\.?|Numbers|Num\.?|Deuteronomy|Deut\.?|Joshua|Josh\.?|Judges|Judg\.?|Ruth|Samuel|Sam\.?|Kings|Kgs\.?|Chronicles|Chron?\.?|Ezra|Nehemiah|Neh\.?|Esther|Esth?\.?|Job|Psalms?|Ps\.?|Proverbs|Prov\.?|Ecclesiastes|Eccl\.?|Song\s+of\s+Solomon|Song\s+of\s+Songs|Isaiah|Isa\.?|Jeremiah|Jer\.?|Lamentations|Lam\.?|Ezekiel|Ezek\.?|Daniel|Dan\.?|Hosea|Hos\.?|Joel|Amos|Obadiah|Obad\.?|Jonah|Micah|Mic\.?|Nahum|Habakkuk|Hab\.?|Zephaniah|Zeph\.?|Haggai|Hag\.?|Zechariah|Zech\.?|Malachi|Mal\.?|Matthew|Matt?\.?|Mark|Mk\.?|Luke|Lk\.?|John|Jn\.?|Acts|Romans|Rom\.?|Corinthians|Cor\.?|Galatians|Gal\.?|Ephesians|Eph\.?|Philippians|Phil\.?|Colossians|Col\.?|Thessalonians|Thess\.?|Timothy|Tim\.?|Titus|Philemon|Phlm\.?|Hebrews|Heb\.?|James|Jas\.?|Peter|Pet\.?|Jude|Revelation|Rev\.?|Tobit|Judith|Wisdom|Sirach|Baruch|Maccabees)\s+\d{1,3}:\d{1,3}(?:\s*[–—-]\s*\d{1,3})?\b/g;

function looksLikeScriptureRef(s) {
  const t = String(s || '').trim().replace(/^["'“”‘’(\[]+|["'“”‘’)\],.;:!?]+$/g, '');
  if (!t || t.length > 48 || !t.includes(':')) return '';
  SCRIPTURE_REF_RE.lastIndex = 0;
  const m = SCRIPTURE_REF_RE.exec(t);
  return (m && m[0].length >= t.length - 2) ? m[0].replace(/[–—]/g, '-') : '';
}

function renderScriptureCardHTML(passage) {
  const versesHTML = (passage.verses || []).slice(0, 14).map((v) =>
    `<span class="pop-sc-vnum">${v.verse}</span> ${escapeHTML(v.text)}`
  ).join(' ');
  const moreNote = (passage.verses || []).length > 14
    ? `<div class="mini-card-sub" style="margin-top:4px">+ ${passage.verses.length - 14} more verses in Scripture Viewer…</div>`
    : '';
  return `
    <div class="pop-header pop-header-scripture">
      <span class="pop-badge" style="color:#fde047">📜 Scripture · World English Bible</span>
      <button type="button" class="pop-close" title="Close">×</button>
    </div>
    <div class="pop-dict pop-card-scripture">
      <div class="pop-dict-head" style="justify-content:space-between;align-items:center">
        <strong style="font-size:14px;color:var(--fg-strong)">${escapeHTML(passage.reference || '')}</strong>
        <span class="lib-val-pill clean" style="font-size:10px">WEB · Public Domain</span>
      </div>
      <div class="pop-sc-text">${versesHTML}</div>
      ${moreNote}
    </div>
    <div class="pop-footer">
      <button type="button" class="small-btn" id="pop-sc-copy">📋 Copy Passage</button>
      <button type="button" class="small-btn btn-primary" id="pop-sc-open">📖 Open in Scripture Panel →</button>
    </div>
  `;
}

export async function showScriptureCardPopup(refText, clientX, clientY, toast = null) {
  const cleanRef = String(refText || '').trim().replace(/[–—]/g, '-');
  if (!cleanRef || typeof api.lookupWEBPassage !== 'function') return false;
  try {
    const passage = await api.lookupWEBPassage(cleanRef);
    if (!passage || !passage.verses || !passage.verses.length) return false;
    closeReaderPopovers();
    document.querySelectorAll('.studio-popover').forEach((el) => el.remove());
    const pop = document.createElement('div');
    pop.className = 'studio-popover pop-scripture-shell';
    pop.innerHTML = renderScriptureCardHTML(passage);
    pop.querySelector('.pop-close')?.addEventListener('click', closeReaderPopovers);
    pop.querySelector('#pop-sc-copy')?.addEventListener('click', () => {
      const plain = `${passage.reference} (WEB)\n` + passage.verses.map((v) => `${v.verse} ${v.text}`).join(' ');
      navigator.clipboard?.writeText(plain).catch(() => {});
      if (toast) toast(`Copied ${passage.reference} (WEB)`);
      closeReaderPopovers();
    });
    pop.querySelector('#pop-sc-open')?.addEventListener('click', () => {
      closeReaderPopovers();
      window.dispatchEvent(new CustomEvent('studio:open-scripture', { detail: { ref: passage.reference || cleanRef } }));
    });
    activePopover = pop;
    positionPopover(pop, clientX, clientY);
    return true;
  } catch (_) {
    return false;
  }
}

// Parse specialized card metadata ([PLACE|...], [ACRO|...], [FIREARM|...], [FICT|...], [CHEM|...], [ASTRO|...], or Periodic Table Element)
function renderSpecializedCardBlock(entry) {
  const def = String(entry?.definition || '');

  // 0. Placename & Geography Card: [PLACE|country|region|lat|lon|kind] definition
  const placeM = def.match(/^\[PLACE\|([^|\]]*)\|([^|\]]*)\|([^|\]]*)\|([^|\]]*)\|([^\]]*)\]\s*([\s\S]*)$/);
  if (placeM) {
    const [, country, region, latStr, lonStr, kind, body] = placeM;
    const lat = parseFloat(latStr);
    const lon = parseFloat(lonStr);
    const hasCoords = Number.isFinite(lat) && Number.isFinite(lon);
    const fmtLat = hasCoords ? `${Math.abs(lat).toFixed(4)}° ${lat >= 0 ? 'N' : 'S'}` : '';
    const fmtLon = hasCoords ? `${Math.abs(lon).toFixed(4)}° ${lon >= 0 ? 'E' : 'W'}` : '';
    const placeName = String(entry.word || '');
    const mapQuery = region ? `${placeName}, ${country}` : placeName;
    const qEnc = encodeURIComponent(placeName);
    const gMaps = hasCoords ? `https://www.google.com/maps/search/?api=1&query=${lat},${lon}` : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQuery)}`;
    const bMaps = hasCoords ? `https://www.bing.com/maps?cp=${lat}~${lon}&lvl=13&sp=point.${lat}_${lon}_${qEnc}` : `https://www.bing.com/maps?q=${encodeURIComponent(mapQuery)}`;
    const aMaps = hasCoords ? `https://maps.apple.com/?ll=${lat},${lon}&q=${qEnc}` : `https://maps.apple.com/?q=${encodeURIComponent(mapQuery)}`;
    const osmUrl = hasCoords ? `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=13/${lat}/${lon}` : `https://www.openstreetmap.org/search?query=${encodeURIComponent(mapQuery)}`;
    const hereUrl = hasCoords ? `https://wego.here.com/?map=${lat},${lon},13` : `https://wego.here.com/search/${encodeURIComponent(mapQuery)}`;
    const isUK = /united kingdom|uk|england|scotland|wales/i.test(country);
    const osUrl = hasCoords ? `https://explore.osmaps.com/?lat=${lat}&lon=${lon}&zoom=13` : '';
    return {
      headerBadge: `📍 Placename · ${escapeHTML(country || 'Geography')}`,
      cardClass: 'pop-card-place',
      bodyHTML: `
        <div class="pop-place-hero">
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
            <strong style="font-size:15px;color:var(--fg-strong)">${escapeHTML(placeName)}</strong>
            ${kind ? `<span class="lib-val-pill clean" style="font-size:10px">${escapeHTML(kind)}</span>` : ''}
            ${country ? `<span class="lib-val-pill muted" style="font-size:10px">${escapeHTML(country)}</span>` : ''}
          </div>
          ${region ? `<div class="mini-card-sub" style="margin-top:3px"><strong>Region:</strong> ${escapeHTML(region)}</div>` : ''}
          ${hasCoords ? `
            <div class="pop-place-coords">
              <code>${escapeHTML(fmtLat)}, ${escapeHTML(fmtLon)}</code>
              <span class="mini-card-sub">(${escapeHTML(latStr)}, ${escapeHTML(lonStr)})</span>
              <button type="button" class="small-btn" data-copy-coords="${escapeHTML(latStr + ', ' + lonStr)}" title="Copy decimal coordinates" style="padding:1px 6px;font-size:10px;margin-left:auto">📋 Copy</button>
            </div>
          ` : ''}
        </div>
        <div class="pop-place-btns">
          <button type="button" class="small-btn btn-primary" data-open-map-query="${escapeHTML(mapQuery)}" data-open-map-lat="${escapeHTML(latStr)}" data-open-map-lon="${escapeHTML(lonStr)}" title="Open this location in Ebookbuild Studio's built-in Map Viewer">🗺 Open in Map Viewer</button>
          <button type="button" class="small-btn" data-dict-ext="${escapeHTML(gMaps)}" title="Open in Google Maps">Google ↗</button>
          <button type="button" class="small-btn" data-dict-ext="${escapeHTML(bMaps)}" title="Open in Bing Maps">Bing ↗</button>
          <button type="button" class="small-btn" data-dict-ext="${escapeHTML(aMaps)}" title="Open in Apple Maps">Apple ↗</button>
          <button type="button" class="small-btn" data-dict-ext="${escapeHTML(osmUrl)}" title="Open in OpenStreetMap">OSM ↗</button>
          <button type="button" class="small-btn" data-dict-ext="${escapeHTML(hereUrl)}" title="Open in HERE WeGo Maps">HERE ↗</button>
          ${(isUK && osUrl) ? `<button type="button" class="small-btn" data-dict-ext="${escapeHTML(osUrl)}" title="Open in Ordnance Survey Maps (UK)">OS Maps ↗</button>` : ''}
        </div>
        <div class="pop-dict-def" style="margin-top:6px;line-height:1.5">${renderLinkedDefHTML(body)}</div>
      `,
    };
  }

  // 0a. Acronym & Initialism Card: [ACRO|form|expansion|domain|pronunciation|editorialNote] definition
  const acroM = def.match(/^\[ACRO\|([^|\]]*)\|([^|\]]*)\|([^|\]]*)\|([^|\]]*)\|([^\]]*)\]\s*([\s\S]*)$/);
  if (acroM) {
    const [, form, expansion, domain, pron, note, body] = acroM;
    const formLow = String(form || '').toLowerCase();
    const formPill = formLow === 'acronym'
      ? '<span class="lib-val-pill clean" title="Pronounced as a spoken word (e.g. RAM, BIOS, NATO, RAID)">Acronym (spoken word)</span>'
      : formLow === 'hybrid'
        ? '<span class="lib-val-pill muted" title="Pronounced either as a word or letter-by-letter">Acronym / Initialism</span>'
        : formLow === 'abbreviation'
          ? '<span class="lib-val-pill muted" title="Shortened form or numeronym">Abbreviation</span>'
          : '<span class="lib-val-pill warn" title="Pronounced letter-by-letter (e.g. DNS, TCP, GDPR, NDA)">Initialism (letter-by-letter)</span>';
    return {
      headerBadge: `🔤 ${escapeHTML(formLow === 'acronym' ? 'Acronym' : formLow === 'abbreviation' ? 'Abbreviation' : 'Initialism')} · ${escapeHTML(domain || 'Reference')}`,
      cardClass: 'pop-card-acro',
      bodyHTML: `
        <div class="pop-acro-hero">
          <div class="pop-acro-badge">${escapeHTML(entry.word)}</div>
          <div class="pop-chem-meta">
            <div style="font-size:13.5px;font-weight:700;color:var(--fg-strong);line-height:1.3">${escapeHTML(expansion)}</div>
            <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;margin-top:4px">
              ${formPill}
              ${domain ? `<span class="lib-val-pill muted" style="font-size:10px">${escapeHTML(domain)}</span>` : ''}
            </div>
            ${pron ? `<div class="mini-card-sub" style="margin-top:3px"><strong>Pronunciation:</strong> <em>/${escapeHTML(pron)}/</em></div>` : ''}
          </div>
        </div>
        ${note ? `<div class="pop-nick-box"><span class="pop-meta-lbl">Editorial &amp; Usage Note:</span> ${escapeHTML(note)}</div>` : ''}
        <div class="pop-dict-def" style="margin-top:6px;line-height:1.5">${renderLinkedDefHTML(body)}</div>
      `,
    };
  }

  // 0b. Firearms & Calibres Reference Card: [FIREARM|kind|origin|era|calibreOrRole|specs|editorialNote] definition
  const fireM = def.match(/^\[FIREARM\|([^|\]]*)\|([^|\]]*)\|([^|\]]*)\|([^|\]]*)\|([^|\]]*)\|([^\]]*)\]\s*([\s\S]*)$/);
  if (fireM) {
    const [, kind, origin, era, role, specs, note, body] = fireM;
    const kindLabel = kind === 'manufacturer' ? 'Manufacturer ®'
      : kind === 'calibre' ? 'Calibre / Gauge'
      : kind === 'historic_model' ? 'Historic Model'
      : 'Editorial Term';
    const kindPillCls = kind === 'manufacturer' ? 'warn' : (kind === 'calibre' ? 'clean' : 'muted');
    return {
      headerBadge: `🎯 Firearms &amp; Calibres · ${escapeHTML(kindLabel)}`,
      cardClass: 'pop-card-firearm',
      bodyHTML: `
        <div class="pop-firearm-hero">
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
            <strong style="font-size:15px;color:var(--fg-strong)">${escapeHTML(entry.word)}</strong>
            <span class="lib-val-pill ${kindPillCls}" style="font-size:10px">${escapeHTML(kindLabel)}</span>
            ${era ? `<span class="lib-val-pill muted" style="font-size:10px">${escapeHTML(era)}</span>` : ''}
          </div>
          ${origin ? `<div class="mini-card-sub" style="margin-top:3px"><strong>Origin:</strong> ${escapeHTML(origin)}</div>` : ''}
          ${role ? `<div class="mini-card-sub" style="margin-top:2px"><strong>Role / Chambering:</strong> ${escapeHTML(role)}</div>` : ''}
          ${specs ? `<div class="mini-card-sub" style="margin-top:2px"><strong>Specs / Mark:</strong> <code>${escapeHTML(specs)}</code></div>` : ''}
        </div>
        ${note ? `<div class="pop-nick-box"><span class="pop-meta-lbl">Editorial &amp; Historical Accuracy:</span> ${escapeHTML(note)}</div>` : ''}
        <div class="pop-dict-def" style="margin-top:6px;line-height:1.5">${renderLinkedDefHTML(body)}</div>
      `,
    };
  }

  // 0b2. Job Role & Industry Card: [ROLE|industry|department|aliases] definition
  const roleM = def.match(/^\[ROLE\|([^|\]]*)\|([^|\]]*)\|([^\]]*)\]\s*([\s\S]*)$/);
  if (roleM) {
    const [, industry, dept, aliases, body] = roleM;
    return {
      headerBadge: `💼 Job Role · ${escapeHTML(industry || 'Industry')}`,
      cardClass: 'pop-card-role',
      bodyHTML: `
        <div class="pop-role-hero">
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
            <strong style="font-size:15px;color:var(--fg-strong)">${escapeHTML(entry.word)}</strong>
            ${industry ? `<span class="lib-val-pill clean" style="font-size:10px">${escapeHTML(industry)}</span>` : ''}
          </div>
          ${dept ? `<div class="mini-card-sub" style="margin-top:3px"><strong>Department:</strong> ${escapeHTML(dept)}</div>` : ''}
          ${aliases ? `<div class="mini-card-sub" style="margin-top:2px"><strong>Aliases / UK–US Equivalents:</strong> ${escapeHTML(aliases)}</div>` : ''}
        </div>
        <div class="pop-dict-def" style="margin-top:6px;line-height:1.5">${renderLinkedDefHTML(body)}</div>
      `,
    };
  }

  // 0b3. International & Regional Literary Prize Card: [PRIZE|scope|region|founded|eligibility|prizeValue] definition
  const prizeM = def.match(/^\[PRIZE\|([^|\]]*)\|([^|\]]*)\|([^|\]]*)\|([^|\]]*)\|([^\]]*)\]\s*([\s\S]*)$/);
  if (prizeM) {
    const [, scope, region, founded, elig, value, body] = prizeM;
    return {
      headerBadge: `🏆 Literary Prize · ${escapeHTML(scope || 'Award')}`,
      cardClass: 'pop-card-prize',
      bodyHTML: `
        <div class="pop-prize-hero">
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
            <strong style="font-size:15px;color:var(--fg-strong)">${escapeHTML(entry.word)}</strong>
            ${scope ? `<span class="lib-val-pill clean" style="font-size:10px">${escapeHTML(scope)}</span>` : ''}
            ${founded ? `<span class="lib-val-pill muted" style="font-size:10px">Est. ${escapeHTML(founded)}</span>` : ''}
          </div>
          ${region ? `<div class="mini-card-sub" style="margin-top:3px"><strong>Region / Body:</strong> ${escapeHTML(region)}</div>` : ''}
          ${value ? `<div class="mini-card-sub" style="margin-top:2px"><strong>Award / Impact:</strong> ${escapeHTML(value)}</div>` : ''}
        </div>
        ${elig ? `<div class="pop-nick-box"><span class="pop-meta-lbl">Eligibility:</span> ${escapeHTML(elig)}</div>` : ''}
        <div class="pop-dict-def" style="margin-top:6px;line-height:1.5">${renderLinkedDefHTML(body)}</div>
      `,
    };
  }

  // 0c. Fictional Entity Card: [FICT|entityType|franchise|rightsHolder|ipStatus|medium|editorialAdvice] definition
  const fictM = def.match(/^\[FICT\|([^|\]]*)\|([^|\]]*)\|([^|\]]*)\|([^|\]]*)\|([^|\]]*)\|([^\]]*)\]\s*([\s\S]*)$/);
  if (fictM) {
    const [, eType, franchise, holder, ipStatus, medium, advice, body] = fictM;
    const statusPill = ipStatus === 'public_domain'
      ? '<span class="lib-val-pill clean" title="Public Domain literary/classic fictional entity — verify territory notes">✓ Public Domain</span>'
      : ipStatus === 'trademarked'
        ? '<span class="lib-val-pill warn" title="Active trademarked &amp; copyrighted fictional brand/organisation">® Trademarked &amp; ©</span>'
        : '<span class="lib-val-pill muted" title="Copyrighted fictional entity — nominative reference in criticism/commentary is lawful">© Copyrighted</span>';
    return {
      headerBadge: `🎭 Fictional ${escapeHTML(String(eType || 'entity').replace(/_/g, ' '))}`,
      cardClass: 'pop-card-fict',
      bodyHTML: `
        <div class="pop-fict-hero">
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
            <strong style="font-size:15px;color:var(--fg-strong)">${escapeHTML(entry.word)}</strong>
            ${statusPill}
            ${medium ? `<span class="lib-val-pill muted" style="font-size:10px">${escapeHTML(medium)}</span>` : ''}
          </div>
          ${franchise ? `<div class="mini-card-sub" style="margin-top:3px"><strong>Universe / Work:</strong> ${escapeHTML(franchise)}</div>` : ''}
          ${holder ? `<div class="mini-card-sub" style="margin-top:2px"><strong>Rights Holder:</strong> ${escapeHTML(holder)}</div>` : ''}
        </div>
        ${advice ? `<div class="pop-nick-box"><span class="pop-meta-lbl">IP &amp; Editorial Note:</span> ${escapeHTML(advice)}</div>` : ''}
        <div class="pop-dict-def" style="margin-top:6px;line-height:1.5">${renderLinkedDefHTML(body)}</div>
      `,
    };
  }

  // 0d. Pokédex Card: [POKEDEX|dexNum|types|region|category|jpName|ipNote] definition
  const pokeM = def.match(/^\[POKEDEX\|([^|\]]*)\|([^|\]]*)\|([^|\]]*)\|([^|\]]*)\|([^|\]]*)\|([^\]]*)\]\s*([\s\S]*)$/);
  if (pokeM) {
    const [, dexNum, typesRaw, region, category, jpName, ipNote, body] = pokeM;
    const typeColors = {
      Electric: '#facc15', Fire: '#f97316', Water: '#38bdf8', Grass: '#4ade80',
      Psychic: '#f472b6', Ghost: '#a78bfa', Dragon: '#818cf8', Dark: '#94a3b8',
      Fairy: '#f9a8d4', Steel: '#cbd5e1', Fighting: '#ef4444', Poison: '#c084fc',
      Ground: '#d97706', Flying: '#93c5fd', Bug: '#a3e635', Rock: '#b45309',
      Ice: '#67e8f9', Normal: '#d4d4d8',
    };
    const typePills = typesRaw.split('/').map((t) => t.trim()).filter(Boolean).map((t) => {
      const col = typeColors[t] || '#94a3b8';
      return `<span class="pop-poke-type" style="border-color:${col};color:${col}">${escapeHTML(t)}</span>`;
    }).join('');
    const numDisp = dexNum && dexNum !== '—' ? dexNum : 'DEX';
    return {
      headerBadge: `🔴 Pokédex · ${escapeHTML(dexNum && dexNum !== '—' ? dexNum : (category || 'Pokémon Lore'))}`,
      cardClass: 'pop-card-pokedex',
      bodyHTML: `
        <div class="pop-poke-hero">
          <div class="pop-poke-badge">
            <span class="pop-poke-lens"></span>
            <span class="pop-poke-num">${escapeHTML(numDisp)}</span>
          </div>
          <div class="pop-chem-meta">
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
              <strong style="font-size:15px;color:var(--fg-strong)">${escapeHTML(entry.word)}</strong>
              ${typePills}
            </div>
            ${category ? `<div class="mini-card-sub" style="margin-top:2px"><strong>${escapeHTML(category)}</strong>${region ? ` · ${escapeHTML(region)}` : ''}</div>` : (region ? `<div class="mini-card-sub" style="margin-top:2px">${escapeHTML(region)}</div>` : '')}
            ${jpName ? `<div class="mini-card-sub" style="margin-top:2px"><strong>JP:</strong> ${escapeHTML(jpName)}</div>` : ''}
          </div>
        </div>
        ${ipNote ? `<div class="pop-nick-box"><span class="pop-meta-lbl">Trademark &amp; Editorial Note:</span> ${escapeHTML(ipNote)}</div>` : ''}
        <div class="pop-dict-def" style="margin-top:6px;line-height:1.5">${renderLinkedDefHTML(body)}</div>
      `,
    };
  }

  // 0e. The Elder Scrolls Lore Card: [TES|category|region|era|title|ipNote] definition
  const tesM = def.match(/^\[TES\|([^|\]]*)\|([^|\]]*)\|([^|\]]*)\|([^|\]]*)\|([^\]]*)\]\s*([\s\S]*)$/);
  if (tesM) {
    const [, category, region, era, title, ipNote, body] = tesM;
    return {
      headerBadge: `🐉 The Elder Scrolls · ${escapeHTML(category || 'Tamriel Lore')}`,
      cardClass: 'pop-card-tes',
      bodyHTML: `
        <div class="pop-tes-hero">
          <div class="pop-tes-crest" title="Imperial Dragon Emblem — Tamriel / Nirn">🐉</div>
          <div class="pop-chem-meta">
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
              <strong style="font-size:15px;color:var(--fg-strong)">${escapeHTML(entry.word)}</strong>
              ${era ? `<span class="lib-val-pill muted" style="font-size:10px">${escapeHTML(era)}</span>` : ''}
              ${category ? `<span class="lib-val-pill warn" style="font-size:10px">${escapeHTML(category)}</span>` : ''}
            </div>
            ${region ? `<div class="mini-card-sub" style="margin-top:2px"><strong>Region / Realm:</strong> ${escapeHTML(region)}</div>` : ''}
            ${title ? `<div class="mini-card-sub" style="margin-top:2px"><strong>Games / Sources:</strong> ${escapeHTML(title)}</div>` : ''}
          </div>
        </div>
        ${ipNote ? `<div class="pop-nick-box"><span class="pop-meta-lbl">IP &amp; Editorial Note:</span> ${escapeHTML(ipNote)} — nominative reference in commentary/essays is lawful; fictional proper nouns belong to the rights holder.</div>` : ''}
        <div class="pop-dict-def" style="margin-top:6px;line-height:1.5">${renderLinkedDefHTML(body)}</div>
      `,
    };
  }

  // 0f. Fallout Wasteland Card: [FALLOUT|category|region|debut|faction|ipNote] definition
  const foM = def.match(/^\[FALLOUT\|([^|\]]*)\|([^|\]]*)\|([^|\]]*)\|([^|\]]*)\|([^\]]*)\]\s*([\s\S]*)$/);
  if (foM) {
    const [, category, region, debut, faction, ipNote, body] = foM;
    return {
      headerBadge: `☢️ Fallout · ${escapeHTML(category || 'Wasteland Lore')}`,
      cardClass: 'pop-card-fallout',
      bodyHTML: `
        <div class="pop-fallout-hero">
          <div class="pop-fallout-crest" title="Pip-Boy / Vault-Tec Wasteland Dossier">☢️</div>
          <div class="pop-chem-meta">
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
              <strong style="font-size:15px;color:var(--fg-strong)">${escapeHTML(entry.word)}</strong>
              ${category ? `<span class="lib-val-pill clean" style="font-size:10px">${escapeHTML(category)}</span>` : ''}
              ${faction ? `<span class="lib-val-pill muted" style="font-size:10px">${escapeHTML(faction)}</span>` : ''}
            </div>
            ${region ? `<div class="mini-card-sub" style="margin-top:2px"><strong>Location / Scope:</strong> ${escapeHTML(region)}</div>` : ''}
            ${debut ? `<div class="mini-card-sub" style="margin-top:2px"><strong>Debut / Title:</strong> ${escapeHTML(debut)}</div>` : ''}
          </div>
        </div>
        ${ipNote ? `<div class="pop-nick-box"><span class="pop-meta-lbl">IP &amp; Editorial Note:</span> ${escapeHTML(ipNote)} — trademarked fictional universe; nominative reference in commentary is lawful.</div>` : ''}
        <div class="pop-dict-def" style="margin-top:6px;line-height:1.5">${renderLinkedDefHTML(body)}</div>
      `,
    };
  }

  // 1. Chemistry, WHO Essential Medicines (EML / EMLc) & Narcotics Card:
  //    [CHEM|formula|empirical|elements|class|molarMass(|nicknames)]
  const chemM = def.match(/^\[CHEM\|([^|\]]*)\|([^|\]]*)\|([^|\]]*)\|([^|\]]*)\|([^|\]]*)(?:\|([^\]]*))?\]\s*([\s\S]*)$/);
  if (chemM) {
    const [, formula, empirical, elemsRaw, chemClass, molarMass, nicknames = '', body] = chemM;
    const elemChips = elemsRaw.split(',').map((s) => s.trim()).filter(Boolean).map((sym) => {
      const meta = PERIODIC_SYM_META[sym];
      const label = meta ? `${sym} · ${meta[1]} (${meta[0]})` : sym;
      const lookup = meta ? meta[1] : sym;
      return `<button type="button" class="pop-elem-chip" data-pop-thes="${escapeHTML(lookup)}" title="Inspect Periodic Element ${escapeHTML(label)}">${escapeHTML(label)}</button>`;
    }).join('');
    const isWHO = /WHO\s+EML/i.test(chemClass);
    const isKids = /EMLc|Children/i.test(chemClass);
    const isNarc = /controlled|opioid|narcotic|psychedelic|stimulant|dissociative|sedative|barbiturate/i.test(chemClass);
    const badgeTitle = isKids
      ? '⚕️ WHO Essential Medicine (Children · EMLc)'
      : isWHO
        ? '⚕️ WHO Essential Medicine (EML)'
        : isNarc
          ? '⚠ Controlled Substance / Pharmacology'
          : '⚗️ Chemistry &amp; Pharmacology';
    const nickHTML = nicknames.trim()
      ? `<div class="pop-nick-box"><span class="pop-meta-lbl">${isNarc ? 'Nicknames / Street &amp; Literary:' : 'Common Brands / Aliases:'}</span> <strong>${escapeHTML(nicknames.trim())}</strong></div>`
      : '';
    return {
      headerBadge: badgeTitle,
      cardClass: 'pop-card-chem',
      bodyHTML: `
        <div class="pop-chem-hero">
          <div class="pop-chem-formula">${formatChemFormulaHTML(formula)}</div>
          <div class="pop-chem-meta">
            <div><span class="pop-meta-lbl">Empirical / IUPAC:</span> <strong>${escapeHTML(empirical)}</strong></div>
            <div style="display:flex;flex-wrap:wrap;gap:5px;margin-top:4px">
              ${chemClass ? `<span class="lib-val-pill ${isWHO ? 'clean' : (isNarc ? 'warn' : 'muted')}">${escapeHTML(chemClass)}</span>` : ''}
              ${molarMass ? `<span class="lib-val-pill clean">${escapeHTML(molarMass)}</span>` : ''}
            </div>
          </div>
        </div>
        ${nickHTML}
        ${elemChips ? `<div class="pop-elem-row"><span class="pop-meta-lbl">Periodic Elements:</span> ${elemChips}</div>` : ''}
        <div class="pop-dict-def" style="margin-top:6px;line-height:1.5">${renderLinkedDefHTML(body)}</div>
      `,
    };
  }

  // 2. Astronomy Card: [ASTRO|constellation|Latin|English|IAU|Hemisphere|Brightest|Notable]
  const astroC = def.match(/^\[ASTRO\|constellation\|([^|\]]*)\|([^|\]]*)\|([^|\]]*)\|([^|\]]*)\|([^|\]]*)\|([^\]]*)\]\s*([\s\S]*)$/);
  if (astroC) {
    const [, latin, eng, abbr, hemi, brightest, notable, body] = astroC;
    const starChips = [brightest, ...notable.split(',')].map((s) => s.trim()).filter(Boolean);
    const uniqueStars = Array.from(new Set(starChips));
    const chipsHTML = uniqueStars.slice(0, 8).map((st) => {
      const cleanStar = st.replace(/\s*\([^)]*\)/g, '').trim();
      return `<button type="button" class="pop-star-chip" data-pop-thes="${escapeHTML(cleanStar)}" title="Inspect star ${escapeHTML(st)}">★ ${escapeHTML(st)}</button>`;
    }).join('');
    return {
      headerBadge: '✨ Constellation (IAU)',
      cardClass: 'pop-card-astro',
      bodyHTML: `
        <div class="pop-astro-hero">
          <div class="pop-astro-code">${escapeHTML(abbr)}</div>
          <div class="pop-astro-titles">
            <div class="pop-astro-latin">${escapeHTML(latin)}</div>
            <div class="pop-astro-eng">${escapeHTML(eng)} · <span>${escapeHTML(hemi)}</span></div>
          </div>
        </div>
        <div class="pop-elem-row"><span class="pop-meta-lbl">Key Stars:</span> ${chipsHTML}</div>
        <div class="pop-dict-def" style="margin-top:6px;line-height:1.5">${renderLinkedDefHTML(body)}</div>
      `,
    };
  }

  // 3. Named Star Card: [ASTRO|star|Name|Constellation|Stats]
  const astroS = def.match(/^\[ASTRO\|star\|([^|\]]*)\|([^|\]]*)\|([^\]]*)\]\s*([\s\S]*)$/);
  if (astroS) {
    const [, starName, constell, stats, body] = astroS;
    return {
      headerBadge: '⭐ Proper Named Star (IAU)',
      cardClass: 'pop-card-astro',
      bodyHTML: `
        <div class="pop-astro-hero">
          <div class="pop-astro-code">★</div>
          <div class="pop-astro-titles">
            <div class="pop-astro-latin">${escapeHTML(starName)}</div>
            <div class="pop-astro-eng">Constellation: <button type="button" class="pop-star-chip" data-pop-thes="${escapeHTML(constell)}">${escapeHTML(constell)}</button></div>
          </div>
        </div>
        <div class="pop-astro-stats">${escapeHTML(stats)}</div>
        <div class="pop-dict-def" style="margin-top:6px;line-height:1.5">${renderLinkedDefHTML(body)}</div>
      `,
    };
  }

  // 4. Planet / Dwarf Planet / Moon / Sun Card: [ASTRO|body|Name|Kind|Stats]
  const astroB = def.match(/^\[ASTRO\|body\|([^|\]]*)\|([^|\]]*)\|([^\]]*)\]\s*([\s\S]*)$/);
  if (astroB) {
    const [, bName, kind, stats, body] = astroB;
    const icon = bName === 'Moon' ? '🌙' : bName === 'Sun' ? '☀️' : '🪐';
    return {
      headerBadge: `${icon} Astronomy · ${escapeHTML(kind)}`,
      cardClass: 'pop-card-astro',
      bodyHTML: `
        <div class="pop-astro-hero">
          <div class="pop-astro-code" style="font-size:18px">${icon}</div>
          <div class="pop-astro-titles">
            <div class="pop-astro-latin">${escapeHTML(bName)}</div>
            <div class="pop-astro-eng">${escapeHTML(kind)}</div>
          </div>
        </div>
        <div class="pop-astro-stats">${escapeHTML(stats)}</div>
        <div class="pop-dict-def" style="margin-top:6px;line-height:1.5;white-space:pre-wrap">${escapeHTML(body)}</div>
      `,
    };
  }

  // 5. Individual Periodic Table Element Card (ALL 118 IUPAC elements — [ELEM|...] or inline IUPAC format!)
  let elemData = null;
  const tagEl = def.match(/^\[ELEM\|(\d+)\|([A-Za-z]{1,2})\|([^|\]]*)\|([^|\]]*)\|([^|\]]*)\|([^|\]]*)\|([^|\]]*)\|([^\]]*)\]\s*([\s\S]*)$/);
  if (tagEl) {
    const [, zNum, sym, elName, mass, ptable, cat, shells, cfg, restBody] = tagEl;
    elemData = { zNum, sym, elName, mass, ptable, cat, shells, cfg, restBody };
  } else {
    const inlineEl = def.match(/Chemical element\s*\(([A-Z][a-z]?)\),\s*([^.]+)\.\s*Atomic number\s*\(Z\):\s*(\d+)\s*·\s*Atomic mass:\s*([^·]+?)\s*·\s*Periodic table:\s*([^·]+?)\s*·\s*Electrons:\s*\d+\s*\(shells:\s*([^;]+);\s*configuration:\s*([^)]+)\)\./i);
    if (inlineEl) {
      const [, sym, cat, zNum, mass, ptable, shells, cfg] = inlineEl;
      elemData = { zNum, sym, elName: entry.word, mass: mass.trim(), ptable: ptable.trim(), cat: cat.trim(), shells: shells.trim(), cfg: cfg.trim(), restBody: def };
    }
  }
  if (elemData) {
    const shellNames = ['K', 'L', 'M', 'N', 'O', 'P', 'Q'];
    const shellChips = elemData.shells.split(',').map((s, idx) => {
      const v = s.trim();
      if (!v) return '';
      return `<span class="pop-shell-chip">${shellNames[idx] || (idx + 1)}:${escapeHTML(v)}</span>`;
    }).filter(Boolean).join('');
    // Show secondary senses cleanly below without repeating the header stats
    const otherPart = elemData.restBody.includes('| Other senses:')
      ? elemData.restBody.slice(elemData.restBody.indexOf('| Other senses:') + 2).replace(/\s+\|\s+/g, '\n')
      : (elemData.restBody.includes('| 2.') ? elemData.restBody.replace(/\s+\|\s+/g, '\n\n') : elemData.restBody.replace(/\s+\|\s+/g, '\n'));
    return {
      headerBadge: `⚛️ Periodic Table · Element #${escapeHTML(elemData.zNum)}`,
      cardClass: 'pop-card-chem',
      bodyHTML: `
        <div class="pop-elem-tile-row">
          <div class="pop-pt-tile">
            <span class="pop-pt-z">${escapeHTML(elemData.zNum)}</span>
            <span class="pop-pt-sym">${escapeHTML(elemData.sym)}</span>
            <span class="pop-pt-mass">${escapeHTML(elemData.mass.replace(/\s*u$/i, ''))}</span>
          </div>
          <div class="pop-chem-meta">
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
              <strong style="font-size:15px;color:var(--fg-strong)">${escapeHTML(elemData.elName || entry.word)}</strong>
              <span class="lib-val-pill clean" style="font-size:10px">${escapeHTML(elemData.cat)}</span>
            </div>
            <div class="mini-card-sub" style="margin-top:2px">${escapeHTML(elemData.ptable)} · Mass ${escapeHTML(elemData.mass)}</div>
            <div style="margin-top:4px;font-size:11px"><span class="pop-meta-lbl">Config:</span> <code>${escapeHTML(elemData.cfg)}</code></div>
          </div>
        </div>
        ${shellChips ? `<div class="pop-elem-row"><span class="pop-meta-lbl">Electron Shells (${escapeHTML(elemData.zNum)}e⁻):</span> ${shellChips}</div>` : ''}
        <div class="pop-dict-def" style="margin-top:6px;max-height:190px;overflow:auto;white-space:pre-wrap;line-height:1.5">${renderLinkedDefHTML(otherPart)}</div>
      `,
    };
  }

  return null;
}

function bindExternalRefButtons(root) {
  root?.querySelectorAll('[data-dict-ext]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const url = btn.dataset.dictExt;
      if (url && typeof api.openExternalURL === 'function') {
        api.openExternalURL(url).catch(() => window.open(url, '_blank', 'noopener'));
      } else if (url) {
        window.open(url, '_blank', 'noopener');
      }
    });
  });
  root?.querySelectorAll('[data-open-map-query]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const query = btn.dataset.openMapQuery || '';
      const lat = btn.dataset.openMapLat || '';
      const lon = btn.dataset.openMapLon || '';
      closeReaderPopovers();
      window.dispatchEvent(new CustomEvent('studio:open-map', { detail: { query, lat, lon } }));
    });
  });
  root?.querySelectorAll('[data-copy-coords]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const txt = btn.dataset.copyCoords || '';
      if (txt) {
        navigator.clipboard?.writeText(txt).catch(() => {});
        const orig = btn.textContent;
        btn.textContent = '✓ Copied';
        setTimeout(() => { btn.textContent = orig; }, 1200);
      }
    });
  });
}

// Show Dictionary Lookup (+ optional 4-Colour Annotation) Popover for selected text
async function showSelectionPopover({
  selectedText, projectPath, fileHref, clientX, clientY, onSaved, toast,
  dictionaryOnly = false,
  showDictionary = isDictionaryOverlayEnabled(),
  lang = '',
  onTagLang = null,
}) {
  if (document.querySelector('.lang-picker-pop, .editor-ctx-menu')) return;
  closeReaderPopovers();
  const mySeq = ++popoverSeq;
  const trimmedSel = selectedText.trim();

  // Entity Detection: ALWAYS bypass regular dictionary and show XML/HTML Entity Standard Inspector!
  const ent = inspectXMLEntity(trimmedSel);
  if (ent) {
    document.querySelectorAll('.studio-popover').forEach((el) => el.remove());
    const pop = document.createElement('div');
    pop.className = 'studio-popover';
    pop.innerHTML = renderEntityCardHTML(ent);
    pop.querySelector('.pop-close')?.addEventListener('click', closeReaderPopovers);
    activePopover = pop;
    positionPopover(pop, clientX, clientY);
    return;
  }

  // Scripture Citation Detection: show dedicated World English Bible Scripture Card in Previewer & EPUB Reader!
  const scRef = looksLikeScriptureRef(trimmedSel);
  if (scRef) {
    const shown = await showScriptureCardPopup(scRef, clientX, clientY, toast);
    if (shown) return;
  }

  const cleanLookup = trimmedSel.replace(/^[\s"'“”‘’«»„‚‹›()[\]{},;:!?\-—–…]+|[\s"'“”‘’«»„‚‹›()[\]{},;:!?\-—–…]+$/g, '');
  const words = cleanLookup ? cleanLookup.split(/\s+/) : [];
  // Support single words AND multi-word entities (e.g. "New York", "Ursa Major", ".455 Webley", "Smith & Wesson", "Planet Notak")
  const lookupTerm = (words.length >= 1 && words.length <= 6 && cleanLookup.length <= 64) ? cleanLookup : '';
  const singleWord = words.length === 1 ? words[0] : '';
  const langHint = String(lang || '').trim();

  if (dictionaryOnly && (!showDictionary || !lookupTerm)) {
    return;
  }

  let dictHTML = '';
  let dictWord = '';
  let dictFound = false;
  if (lookupTerm && showDictionary) {
    try {
      const res = langHint ? await api.lookupWordInLang(lookupTerm, langHint) : await api.lookupWord(lookupTerm);
      if (mySeq !== popoverSeq) return;
      dictWord = res.entry?.word || lookupTerm;
      dictFound = Boolean(res.found);
      const langBadge = langHint ? `<span class="lib-val-pill muted" title="Inherited from enclosing xml:lang / lang tag">🌐 ${escapeHTML(langHint)}</span>` : '';
      if (dictFound) {
        const srcStr = String(res.entry.source || '');
        const tmBadge = srcStr.includes('Non-Profit')
          ? '<span class="lib-val-pill clean" title="Non-Profit / Charity / NGO / Learned Society">🤝 Non-Profit / Charity</span>'
          : srcStr.includes('Gov Dept')
            ? '<span class="lib-val-pill muted" title="Government Department, Ministry, Agency, or National Institution">🏛 Gov Dept / Agency</span>'
            : srcStr.includes('Service Mark')
              ? '<span class="lib-val-pill warn" title="Active registered service mark (®/℠) — capitalise properly and avoid generic use in published prose">®/℠ Service Mark</span>'
              : srcStr.includes('Trademark ®')
                ? '<span class="lib-val-pill warn" title="Active registered trademark (®) — capitalise properly and avoid generic use in published prose">® Registered Trademark</span>'
                : srcStr.includes('Standard Mark')
                  ? '<span class="lib-val-pill muted" title="Unregistered / common-law standard trademark (™) — capitalise properly">™ Standard Mark</span>'
                  : srcStr.includes('Genericised')
                    ? '<span class="lib-val-pill clean" title="Former trademark now genericised into standard lowercase English usage">✓ Genericised Trademark</span>'
                    : '';
        const synHTML = res.entry.synonyms ? `<div class="pop-dict-thes" style="margin-top:5px;font-size:11px"><strong style="color:var(--accent)">Synonyms:</strong> ${escapeHTML(res.entry.synonyms)}</div>` : '';
        const antHTML = res.entry.antonyms ? `<div class="pop-dict-thes" style="margin-top:3px;font-size:11px"><strong style="color:var(--warning,#eab308)">Antonyms:</strong> ${escapeHTML(res.entry.antonyms)}</div>` : '';
        const special = renderSpecializedCardBlock(res.entry);
        const disambigHTML = renderDisambigBarHTML(lookupTerm, res.entry, langHint, special);
        const langSwitchHTML = renderLangSwitchBarHTML(lookupTerm, langHint);
        dictHTML = special ? `
          <div class="pop-dict ${special.cardClass}">
            ${special.bodyHTML}
            ${disambigHTML}
            ${langSwitchHTML}
            ${renderExternalRefButtonsHTML(res.entry.word || lookupTerm, langHint)}
          </div>
        ` : `
          <div class="pop-dict">
            <div class="pop-dict-head" style="flex-wrap:wrap;gap:5px">
              <strong>${escapeHTML(res.entry.word)}</strong>
              <span class="pop-dict-pos">${escapeHTML(res.entry.partOfSpeech)}</span>
              <span class="pop-dict-src">${escapeHTML(res.entry.source)}</span>
              ${tmBadge}
              ${langBadge}
              ${res.entry.unuaLibro ? '<span class="lib-val-pill clean" title="Original L. L. Zamenhof 1887 Unua Libro Vortaro (unua_libro = true)">★ Unua Libro (1887)</span>' : ''}
              ${res.entry.universalaVortaro ? '<span class="lib-val-pill muted" title="Official 1905 Fundamento Universala Vortaro">🏛 UV 1905</span>' : ''}
              ${(res.entry.category === 'modern' || res.entry.category === 'phrase') ? '<span class="lib-val-pill clean" title="Modern Esperanto / Phrase">💬 Modern</span>' : ''}
            </div>
            <div class="pop-dict-def" style="white-space:pre-wrap;line-height:1.5">${renderLinkedDefHTML(res.entry.definition).replace(/\s+(\d+\.\s+\()/g, '\n$1')}</div>
            ${synHTML}${antHTML}
            ${disambigHTML}
            ${langSwitchHTML}
            ${renderExternalRefButtonsHTML(res.entry.word || lookupTerm, langHint)}
          </div>
        `;
      } else {
        const disambigHTML = renderDisambigBarHTML(lookupTerm, null, langHint, null);
        const langSwitchHTML = renderLangSwitchBarHTML(lookupTerm, langHint);
        dictHTML = `
          <div class="pop-dict">
            <div class="pop-dict-head" style="flex-wrap:wrap;gap:5px"><strong>${escapeHTML(dictWord)}</strong><span class="pop-dict-src">Not in studio dictionary</span>${langBadge}</div>
            ${disambigHTML}
            ${langSwitchHTML}
            <div style="display:flex;gap:4px;margin-top:5px">
              <input type="text" id="pop-custom-def" placeholder="Add custom definition to SQLite glossary…" style="flex:1;background:var(--bg-input);color:var(--fg);border:1px solid var(--border);border-radius:3px;padding:3px 6px;font-size:11.5px"/>
              <button type="button" class="small-btn" id="pop-save-def">Save</button>
            </div>
            ${renderExternalRefButtonsHTML(dictWord, langHint)}
          </div>
        `;
      }
    } catch (_) {}
  }

  if (dictionaryOnly) {
    if (!dictHTML || mySeq !== popoverSeq) return;
    if (document.querySelector('.lang-picker-pop, .editor-ctx-menu')) return;
    document.querySelectorAll('.studio-popover').forEach((el) => el.remove());
    const pop = document.createElement('div');
    pop.className = 'studio-popover';
    pop.innerHTML = `
      <div class="pop-header">
        <span class="pop-badge">📖 Dictionary</span>
        <div style="display:flex;align-items:center;gap:6px">
          ${onTagLang ? '<button type="button" class="small-btn" id="pop-tag-lang" title="Wrap selected text in &lt;span xml:lang=&quot;…&quot;&gt; using Searchable Language Picker" style="padding:1px 7px;font-size:10.5px">🌐 Tag xml:lang…</button>' : ''}
          <button type="button" class="pop-close" title="Close">×</button>
        </div>
      </div>
      ${dictHTML}
    `;
    pop.querySelector('.pop-close').addEventListener('click', closeReaderPopovers);
    pop.querySelector('#pop-tag-lang')?.addEventListener('mousedown', (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      const r = pop.getBoundingClientRect();
      closeReaderPopovers();
      onTagLang?.(r.left, r.top);
    });
    bindExternalRefButtons(pop);
    pop.querySelectorAll('[data-pop-thes]').forEach((b) => {
      b.addEventListener('click', (ev) => {
        ev.stopPropagation();
        const target = b.dataset.popThes;
        const targetLang = b.dataset.popLang !== undefined ? b.dataset.popLang : langHint;
        if (target) showDictionaryPopup({ word: target, lang: targetLang, clientX, clientY, toast, onTagLang });
      });
    });
    pop.querySelectorAll('[data-pop-lang-switch]').forEach((sel) => {
      sel.addEventListener('change', (ev) => {
        ev.stopPropagation();
        const target = sel.dataset.popLangSwitch || lookupTerm;
        showDictionaryPopup({ word: target, lang: sel.value, clientX, clientY, toast, onTagLang });
      });
    });
    pop.querySelector('#pop-save-def')?.addEventListener('click', async () => {
      const def = pop.querySelector('#pop-custom-def').value.trim();
      if (!def) return;
      await api.saveDictionaryWord(dictWord, 'term', def);
      if (toast) toast(`Saved "${dictWord}" to built-in SQLite dictionary`);
      closeReaderPopovers();
    });
    activePopover = pop;
    positionPopover(pop, clientX, clientY);
    return;
  }

  const snippet = selectedText.length > 140 ? selectedText.slice(0, 140) + '…' : selectedText;
  const pop = document.createElement('div');
  pop.className = 'studio-popover';
  pop.innerHTML = `
    <div class="pop-header">
      <span class="pop-badge">${(singleWord && showDictionary) ? 'Dictionary & Annotate' : 'Highlight & Annotate'}</span>
      <button type="button" class="pop-close" title="Close">×</button>
    </div>
    ${dictHTML}
    <div class="pop-quote">“${escapeHTML(snippet)}”</div>
    <div class="pop-colors">
      <span class="mini-card-sub" style="margin-right:4px">Colour:</span>
      <button type="button" class="swatch swatch-red" data-col="red" title="Red — Error / Critical Revision"></button>
      <button type="button" class="swatch swatch-yellow selected" data-col="yellow" title="Yellow — General Review Note"></button>
      <button type="button" class="swatch swatch-blue" data-col="blue" title="Blue — Fact-Check / Query"></button>
      <button type="button" class="swatch swatch-green" data-col="green" title="Green — Approved / Good Style"></button>
    </div>
    <div class="field" style="margin:6px 0">
      <textarea id="pop-note" rows="2" placeholder="Optional revision note (saved per project in SQLite)…"></textarea>
    </div>
    <div class="pop-footer">
      <button type="button" class="btn btn-primary" id="pop-add-ann" style="padding:4px 10px;font-size:11.5px">Save Annotation</button>
    </div>
  `;

  let selectedColor = 'yellow';
  pop.querySelector('.pop-close').addEventListener('click', closeReaderPopovers);
  bindExternalRefButtons(pop);
  pop.querySelectorAll('[data-col]').forEach((b) => {
    b.addEventListener('click', () => {
      selectedColor = b.dataset.col;
      pop.querySelectorAll('[data-col]').forEach((x) => x.classList.toggle('selected', x === b));
    });
  });

  pop.querySelector('#pop-save-def')?.addEventListener('click', async () => {
    const def = pop.querySelector('#pop-custom-def').value.trim();
    if (!def) return;
    await api.saveDictionaryWord(dictWord, 'term', def);
    if (toast) toast(`Saved "${dictWord}" to built-in SQLite dictionary`);
    closeReaderPopovers();
  });

  pop.querySelector('#pop-add-ann').addEventListener('click', async () => {
    const note = pop.querySelector('#pop-note').value.trim();
    try {
      await api.addAnnotation({
        projectPath: projectPath || '',
        fileHref: fileHref || '',
        selectedText,
        note,
        color: selectedColor,
        resolved: false,
      });
      closeReaderPopovers();
      if (toast) toast(`Saved ${selectedColor} annotation`);
      if (onSaved) onSaved();
    } catch (err) {
      if (toast) toast(`Annotation save failed: ${err}`);
    }
  });

  positionPopover(pop, clientX, clientY, 0);
}

// Highlight saved per-project annotations inline inside an iframe Document
export function applyHighlightsToDoc(doc, iframe, annotations, onChanged) {
  if (!doc || !doc.body || !annotations || !annotations.length) return;
  const root = doc.getElementById('studio-epub-track') || doc.body;

  // Unwrap previous marks cleanly before re-applying
  root.querySelectorAll('mark.studio-hl').forEach((m) => {
    const parent = m.parentNode;
    if (!parent) return;
    while (m.firstChild) parent.insertBefore(m.firstChild, m);
    parent.removeChild(m);
    parent.normalize();
  });

  for (const ann of annotations) {
    const needle = (ann.selectedText || '').trim();
    if (!needle || needle.length < 2) continue;

    const walker = doc.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      if (!node.nodeValue || node.parentElement?.closest('script, style, mark.studio-hl')) continue;
      const idx = node.nodeValue.indexOf(needle);
      if (idx === -1) continue;

      const range = doc.createRange();
      range.setStart(node, idx);
      range.setEnd(node, idx + needle.length);
      const mark = doc.createElement('mark');
      mark.className = `studio-hl studio-hl-${ann.color || 'yellow'}${ann.resolved ? ' studio-hl-resolved' : ''}`;
      mark.title = ann.note ? `[${ann.color}] ${ann.note}` : `Annotated (${ann.color})`;
      mark.dataset.annId = String(ann.id);
      try {
        range.surroundContents(mark);
        mark.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          const fr = iframe.getBoundingClientRect();
          showAnnotationDetailPopup(ann, fr.left + e.clientX, fr.top + e.clientY, onChanged);
        });
      } catch (_) {}
      break;
    }
  }
}

const PDF_PAGE_NOTE_PREFIX = '\u{1F4CC} Page';

export function isPageNoteAnnotation(ann) {
  return Boolean(ann && String(ann.selectedText || '').startsWith(PDF_PAGE_NOTE_PREFIX));
}

export function pageNoteSelectedText(pageNum) {
  return `${PDF_PAGE_NOTE_PREFIX} ${pageNum}`;
}

function normalizeWS(s) {
  return String(s || '').replace(/\s+/g, ' ').trim();
}

// Highlight saved annotations inside a PDF.js text layer (absolutely positioned <span> children).
// Single-span matches are wrapped in <mark>; multi-line selections tint every overlapped span.
export function applyHighlightsToRoot(root, annotations, onChanged) {
  if (!root) return;
  root.querySelectorAll('mark.studio-hl').forEach((m) => {
    const parent = m.parentNode;
    if (!parent) return;
    while (m.firstChild) parent.insertBefore(m.firstChild, m);
    parent.removeChild(m);
    parent.normalize();
  });
  root.querySelectorAll('span.studio-hl-span').forEach((s) => {
    s.className = s.className.replace(/\bstudio-hl-span\S*/g, '').trim();
    delete s.dataset.annId;
  });
  if (!annotations || !annotations.length) return;

  const spans = Array.from(root.children).filter((el) => el.tagName === 'SPAN');
  const open = (ann) => (e) => {
    e.preventDefault();
    e.stopPropagation();
    showAnnotationDetailPopup(ann, e.clientX, e.clientY, onChanged);
  };

  for (const ann of annotations) {
    if (isPageNoteAnnotation(ann)) continue;
    const needle = normalizeWS(ann.selectedText);
    if (needle.length < 2) continue;

    let done = false;
    for (const span of spans) {
      const tn = span.firstChild;
      if (!tn || tn.nodeType !== Node.TEXT_NODE) continue;
      const idx = tn.nodeValue.indexOf(needle);
      if (idx === -1) continue;
      const range = document.createRange();
      range.setStart(tn, idx);
      range.setEnd(tn, idx + needle.length);
      const mark = document.createElement('mark');
      mark.className = `studio-hl studio-hl-${ann.color || 'yellow'}${ann.resolved ? ' studio-hl-resolved' : ''}`;
      mark.title = ann.note ? `[${ann.color}] ${ann.note}` : `Annotated (${ann.color})`;
      mark.dataset.annId = String(ann.id);
      try {
        range.surroundContents(mark);
        mark.addEventListener('click', open(ann));
        done = true;
      } catch (_) {}
      if (done) break;
    }
    if (done) continue;

    // Multi-span fallback: join span texts and tint every overlapped span
    let joined = '';
    const bounds = [];
    spans.forEach((s) => {
      const start = joined.length;
      joined += (s.textContent || '') + ' ';
      bounds.push([start, joined.length - 1, s]);
    });
    const at = joined.indexOf(needle);
    if (at === -1) continue;
    const endAt = at + needle.length;
    for (const [s0, s1, s] of bounds) {
      if (s1 > at && s0 < endAt) {
        s.classList.add('studio-hl-span', `studio-hl-span-${ann.color || 'yellow'}`);
        if (ann.resolved) s.classList.add('studio-hl-span-resolved');
        s.dataset.annId = String(ann.id);
        s.title = ann.note ? `[${ann.color}] ${ann.note}` : `Annotated (${ann.color})`;
        s.addEventListener('click', open(ann));
      }
    }
  }
}

// Dictionary + 4-colour annotation popover for selections made inside a PDF text layer in the main document.
export function bindElementSelectionOverlay(rootEl, { projectPath, getFileHref, onSaved, toast }) {
  if (!rootEl) return;
  rootEl.addEventListener('mouseup', (e) => {
    setTimeout(() => {
      const sel = window.getSelection ? window.getSelection() : null;
      const text = sel ? normalizeWS(sel.toString()) : '';
      if (!text || text.length > 600) return;
      const node = sel.anchorNode;
      const anchorEl = node && (node.nodeType === 1 ? node : node.parentElement);
      if (!anchorEl || !rootEl.contains(anchorEl) || !anchorEl.closest('.pdf-text-layer')) return;
      showSelectionPopover({
        selectedText: text,
        projectPath,
        fileHref: getFileHref(anchorEl),
        clientX: e.clientX,
        clientY: e.clientY,
        onSaved,
        toast,
        showDictionary: isDictionaryOverlayEnabled(),
      });
    }, 30);
  });
}

const SUPERSCRIPT_DIGITS = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9' };
function normalizeFootnoteMarker(raw) {
  let s = String(raw || '').trim();
  s = s.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g, (ch) => SUPERSCRIPT_DIGITS[ch] || ch);
  s = s.replace(/^[\[(]+|[\])]+$/g, '').trim();
  return s;
}

// Extract a matching bottom-of-page footnote block from PDF page text for marker (e.g. "1", "12", "*", "†")
export function findPDFFootnoteText(pageText, rawMarker) {
  const mk = normalizeFootnoteMarker(rawMarker);
  if (!mk || !pageText) return '';
  const lines = String(pageText).split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (lines.length < 2) return '';
  const esc = mk.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pat = new RegExp(`^(?:\\[${esc}\\]|\\(${esc}\\)|${esc}[.\\):]?)[\\s\\u00a0]+(.{8,})`);
  // Prefer matches in the lower 55% of the page (where footnotes live!)
  const startBottom = Math.floor(lines.length * 0.45);
  for (let pass = 0; pass < 2; pass++) {
    const from = pass === 0 ? startBottom : 0;
    const to = pass === 0 ? lines.length : startBottom;
    for (let i = from; i < to; i++) {
      const m = lines[i].match(pat);
      if (m) {
        const collected = [m[1]];
        // Gather up to 3 continuation lines that don't start a new numbered footnote
        for (let j = i + 1; j < Math.min(lines.length, i + 4); j++) {
          if (/^(?:\[\d+\]|\(\d+\)|\d+[.\):]\s|[*†‡]\s)/.test(lines[j])) break;
          collected.push(lines[j]);
        }
        return collected.join(' ').trim();
      }
    }
  }
  return '';
}

// Make superscript / bracketed footnote markers inside a PDFium text layer clickable for Play-Books-style overlays!
export function bindPDFFootnoteOverlay(textLayer, pageTextObj) {
  if (!textLayer || !pageTextObj || !pageTextObj.text) return;
  const spans = Array.from(textLayer.children).filter((el) => el.tagName === 'SPAN');
  if (!spans.length) return;
  const heights = spans.map((s) => parseFloat(s.style.height) || 0).filter((h) => h > 0).sort((a, b) => a - b);
  const medianH = heights.length ? heights[Math.floor(heights.length / 2)] : 0;

  for (const sp of spans) {
    const txt = (sp.textContent || '').trim();
    if (!txt || txt.length > 6) continue;
    const norm = normalizeFootnoteMarker(txt);
    const isNumOrSym = /^(?:\d{1,3}|[*†‡§])$/.test(norm);
    if (!isNumOrSym) continue;
    const h = parseFloat(sp.style.height) || 0;
    const yPct = parseFloat(sp.style.top) || 0;
    // Footnote reference markers in body text are usually superscript-sized OR bracketed [1] and not at the very bottom margin
    const looksLikeRef = yPct < 82 && (/^[\[(]\d{1,3}[\])]$/.test(txt) || /^[¹²³⁴⁵⁶⁷⁸⁹]+$/.test(txt) || (medianH > 0 && h > 0 && h < medianH * 0.85));
    if (!looksLikeRef) continue;
    const noteText = findPDFFootnoteText(pageTextObj.text, norm);
    if (!noteText) continue;
    sp.style.cursor = 'pointer';
    sp.title = `Footnote ${norm} (click to preview)`;
    sp.addEventListener('click', (e) => {
      if (!isFootnoteOverlayEnabled()) return;
      e.preventDefault();
      e.stopPropagation();
      showFootnotePopup({
        label: norm,
        text: noteText,
        clientX: e.clientX,
        clientY: e.clientY,
        onJump: null,
      });
    });
  }
}

// =============================================================================
// LIVE NETWORKING INSPECTOR POPUP: IPv4/CIDR SUBNET CALCULATOR, IPv6 & OSI L1-L8
// =============================================================================
const OSI_LAYERS_INFO = {
  1: { name: 'Physical Layer', pdu: 'Bits (0s / 1s)', protos: 'Ethernet PHY, 1000BASE-T, Wi-Fi RF, SONET, Bluetooth, DSL', hw: 'UTP/Cat6 cables, Single-Mode / Multi-Mode Fibre, Hubs, Repeaters, NICs, SFP Optics', desc: 'Transmits raw electrical, optical, or radio signals across physical media between directly linked nodes.' },
  2: { name: 'Data Link Layer', pdu: 'Frames', protos: 'Ethernet (802.3), Wi-Fi (802.11), VLAN (802.1Q), STP/RSTP, ARP, PPP, LACP, CDP/LLDP', hw: 'Network Switches (Managed/Unmanaged), Bridges, Wireless Access Points (WAPs)', desc: 'Provides node-to-node framing, 48-bit MAC addressing, VLAN tagging, loop prevention, and frame error detection (CRC/FCS).' },
  3: { name: 'Network Layer', pdu: 'Packets', protos: 'IPv4, IPv6, CIDR, ICMP (ping/traceroute), OSPF, BGP, EIGRP, IPsec, NAT', hw: 'Routers, Layer 3 Multilayer Switches, Next-Gen Firewalls', desc: 'Handles logical IP addressing, subnetting, and end-to-end packet routing across interconnected networks.' },
  4: { name: 'Transport Layer', pdu: 'Segments (TCP) / Datagrams (UDP)', protos: 'TCP, UDP, QUIC, SCTP · Port numbers 0–65535', hw: 'Load Balancers, Stateful Firewalls (Host OS TCP/IP stack)', desc: 'Delivers process-to-process transport with port multiplexing, TCP three-way handshakes, sequencing, and flow/congestion control.' },
  5: { name: 'Session Layer', pdu: 'Data / Sessions', protos: 'NetBIOS, RPC, SIP, PPTP, SMB Sessions', hw: 'Session Gateways / OS Network Stack', desc: 'Establishes, synchronises, checkpoints, and cleanly tears down ongoing dialogues between applications.' },
  6: { name: 'Presentation Layer', pdu: 'Data', protos: 'TLS/SSL Encryption, UTF-8 / ASCII, JSON, XML, MIME, Gzip, JPEG/PNG', hw: 'SSL Offloaders / Application Libraries', desc: 'Translates, encodes, compresses, and encrypts payloads so different systems interpret data identically.' },
  7: { name: 'Application Layer', pdu: 'Data / Messages', protos: 'HTTP/HTTPS, DNS, DHCP, SMTP, IMAP, SSH, FTP/SFTP, SNMP, NTP, RDP', hw: 'WAFs, Reverse Proxies, Application Servers, End-User Browsers', desc: 'Closest layer to the user — exposes high-level network services directly to software applications.' },
  8: { name: 'User / Human Layer (Informal Sysadmin Joke!)', pdu: 'Coffee & Tickets', protos: 'PEBKAC, PICNIC, RTFM, Social Engineering, Organisational Politics', hw: 'Chair ↔ Keyboard Interface (Human User / Budget Committee)', desc: 'Classic networking humour extending the 7-layer OSI model: when L1–L7 all check out, the root cause is usually Layer 8 (human error, unclear requirements, or policy)!' },
};

function ipToUint32(parts) {
  return (((parts[0] << 24) >>> 0) + (parts[1] << 16) + (parts[2] << 8) + parts[3]) >>> 0;
}

function uint32ToIp(n) {
  return `${(n >>> 24) & 255}.${(n >>> 16) & 255}.${(n >>> 8) & 255}.${n & 255}`;
}

function classifyIPv4(a, b, c, d) {
  if (a === 10) return { scope: 'Private LAN (RFC 1918 · Class A)', cls: 'clean', desc: 'Non-internet-routable enterprise/home private IPv4 block (`10.0.0.0/8`, 16,777,216 addresses).' };
  if (a === 172 && b >= 16 && b <= 31) return { scope: 'Private LAN (RFC 1918 · Class B)', cls: 'clean', desc: 'Non-internet-routable private IPv4 block (`172.16.0.0/12`, commonly used in corporate VLANs & Docker!).' };
  if (a === 192 && b === 168) return { scope: 'Private LAN (RFC 1918 · Class C)', cls: 'clean', desc: 'Most ubiquitous home & small-office private IPv4 range (`192.168.0.0/16`, e.g. router gateway `.1.1` / `.0.1`).' };
  if (a === 127) return { scope: 'Loopback / localhost (RFC 1122)', cls: 'muted', desc: 'Internal host loopback (`127.0.0.0/8`) — packets never leave the local machine.' };
  if (a === 169 && b === 254) return { scope: 'APIPA / Link-Local (RFC 3927)', cls: 'warn', desc: 'Auto-assigned fallback IP (`169.254.0.0/16`) when DHCP fails — or AWS/Azure/GCP cloud metadata (`169.254.169.254`).' };
  if (a === 100 && b >= 64 && b <= 127) return { scope: 'CGNAT Shared Address Space (RFC 6598)', cls: 'warn', desc: 'Carrier-Grade NAT block (`100.64.0.0/10`) used by ISPs & Tailscale (`100.x.y.z`) between CPE routers and carrier NAT gateways.' };
  if (a === 0) return { scope: 'Unspecified / Default Route (RFC 1122)', cls: 'muted', desc: 'Represents “all interfaces” (`0.0.0.0`) or default gateway route (`0.0.0.0/0`).' };
  if (a === 255 && b === 255 && c === 255 && d === 255) return { scope: 'Limited Broadcast (Layer 3)', cls: 'warn', desc: 'Targets every host on the current local subnet (used in DHCP Discover before an IP is leased).' };
  if (a >= 224 && a <= 239) return { scope: 'Multicast (Class D · 224.0.0.0/4)', cls: 'muted', desc: 'One-to-many IPv4 multicast group address (e.g. OSPF `224.0.0.5`, mDNS `224.0.0.251`, IPTV streams).' };
  if ((a === 192 && b === 0 && c === 2) || (a === 198 && b === 51 && c === 100) || (a === 203 && b === 0 && c === 113)) {
    return { scope: 'Documentation / Example Range (RFC 5737)', cls: 'muted', desc: 'Reserved TEST-NET range safe for books, tutorials, and documentation!' };
  }
  if (a >= 240) return { scope: 'Reserved / Experimental (Class E)', cls: 'warn', desc: 'Historically reserved (`240.0.0.0/4`) for future/experimental use.' };
  return { scope: 'Public Internet Routable IPv4', cls: 'clean', desc: 'Globally unique public IPv4 address routable across the open Internet via BGP.' };
}

export function inspectNetworkingToken(raw) {
  const s = String(raw || '').trim();
  if (!s || s.length > 64) return null;

  // 1. OSI Layer 1–8 ("Layer 1", "Layer 8", "L1".."L8", "OSI Layer 3")
  const lm = s.match(/^(?:osi\s+)?(?:layer\s*|l)([1-8])$/i);
  if (lm) {
    const num = parseInt(lm[1], 10);
    const info = OSI_LAYERS_INFO[num];
    if (info) return { kind: 'osi', num, ...info };
  }

  // 2. IPv4 or IPv4/CIDR (e.g. 192.168.1.1 or 10.0.0.0/24)
  const ipm = s.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})(?:\/(\d{1,2}))?$/);
  if (ipm) {
    const octs = [1, 2, 3, 4].map((i) => parseInt(ipm[i], 10));
    const prefix = ipm[5] !== undefined ? parseInt(ipm[5], 10) : null;
    if (octs.every((o) => o >= 0 && o <= 255) && (prefix === null || (prefix >= 0 && prefix <= 32))) {
      const clsInfo = classifyIPv4(octs[0], octs[1], octs[2], octs[3]);
      let cidrInfo = null;
      if (prefix !== null) {
        const mask = prefix === 0 ? 0 : ((0xFFFFFFFF << (32 - prefix)) >>> 0);
        const wild = (~mask) >>> 0;
        const ipNum = ipToUint32(octs);
        const net = (ipNum & mask) >>> 0;
        const bcast = (net | wild) >>> 0;
        const total = Math.pow(2, 32 - prefix);
        const usable = prefix <= 30 ? Math.max(0, total - 2) : (prefix === 31 ? 2 : 1);
        const firstHost = prefix <= 30 ? uint32ToIp((net + 1) >>> 0) : uint32ToIp(net);
        const lastHost = prefix <= 30 ? uint32ToIp((bcast - 1) >>> 0) : uint32ToIp(bcast);
        cidrInfo = {
          prefix,
          mask: uint32ToIp(mask),
          wildcard: uint32ToIp(wild),
          network: uint32ToIp(net),
          broadcast: uint32ToIp(bcast),
          firstHost,
          lastHost,
          total: total.toLocaleString(),
          usable: usable.toLocaleString(),
        };
      }
      return { kind: 'ipv4', raw: s, ip: octs.join('.'), ...clsInfo, cidr: cidrInfo };
    }
  }

  // 3. IPv6 address or prefix (must contain at least two colons or `::`)
  if (/^[0-9a-f:]+(?:\/\d{1,3})?$/i.test(s) && s.includes(':') && (s.includes('::') || s.split(':').length >= 3)) {
    const [addrPart, prefPart] = s.split('/');
    const low = addrPart.toLowerCase();
    let scope = 'Global Unicast IPv6 (2000::/3)';
    let cls = 'clean';
    let desc = 'Globally routable 128-bit IPv6 address (eliminates NAT!).';
    if (low === '::1') {
      scope = 'IPv6 Loopback (::1/128)'; cls = 'muted'; desc = 'IPv6 equivalent of `127.0.0.1` (`localhost`).';
    } else if (low === '::') {
      scope = 'IPv6 Unspecified / Default Route (::/0)'; cls = 'muted'; desc = 'IPv6 equivalent of `0.0.0.0` (all interfaces / default route).';
    } else if (low.startsWith('fe80:')) {
      scope = 'IPv6 Link-Local (fe80::/10)'; cls = 'clean'; desc = 'Automatically generated on every IPv6 interface for local LAN neighbour discovery (NDP) and default gateways — never routed past the local VLAN.';
    } else if (low.startsWith('fc') || low.startsWith('fd')) {
      scope = 'IPv6 Unique Local — ULA (fc00::/7)'; cls = 'clean'; desc = 'Private internal IPv6 space (the IPv6 counterpart to RFC 1918 private addresses).';
    } else if (low.startsWith('ff')) {
      scope = 'IPv6 Multicast (ff00::/8)'; cls = 'muted'; desc = 'IPv6 multicast group address (e.g. `ff02::1` all local nodes, `ff02::2` all local routers — replaces IPv4 broadcast!).';
    } else if (low.startsWith('2001:db8:') || low.startsWith('2001:0db8:')) {
      scope = 'IPv6 Documentation Prefix (2001:db8::/32)'; cls = 'muted'; desc = 'RFC 3849 address space reserved strictly for books, manuals, and examples.';
    }
    return { kind: 'ipv6', raw: s, addr: addrPart, prefix: prefPart || null, scope, cls, desc };
  }

  return null;
}

function renderNetworkingCardHTML(info) {
  if (info.kind === 'osi') {
    return `
      <div class="pop-header">
        <span class="pop-badge">🌐 OSI Model · Layer ${info.num}</span>
        <button type="button" class="pop-close" title="Close">×</button>
      </div>
      <div class="pop-dict">
        <div class="pop-dict-head" style="flex-wrap:wrap;gap:6px">
          <strong>Layer ${info.num} — ${escapeHTML(info.name)}</strong>
          <span class="lib-val-pill ${info.num === 8 ? 'warn' : 'clean'}" style="font-size:10px">PDU: ${escapeHTML(info.pdu)}</span>
        </div>
        <div class="pop-dict-def" style="margin-top:6px;line-height:1.5">${escapeHTML(info.desc)}</div>
        <div class="mini-card-sub" style="margin-top:6px"><strong>Protocols / Concepts:</strong> ${escapeHTML(info.protos)}</div>
        <div class="mini-card-sub" style="margin-top:4px"><strong>Hardware / Layer Scope:</strong> ${escapeHTML(info.hw)}</div>
        <div class="mini-card-sub" style="margin-top:6px;opacity:0.85"><em>Mnemonic (L1→L7): Please Do Not Throw Sausage Pizza Away</em></div>
      </div>
    `;
  }
  if (info.kind === 'ipv4') {
    const c = info.cidr;
    return `
      <div class="pop-header">
        <span class="pop-badge">🌐 IPv4 ${c ? 'CIDR Subnet' : 'Address'} Inspector</span>
        <button type="button" class="pop-close" title="Close">×</button>
      </div>
      <div class="pop-dict">
        <div class="pop-dict-head" style="flex-wrap:wrap;gap:6px">
          <code style="font-size:14px;color:var(--accent);font-weight:700">${escapeHTML(info.raw)}</code>
          <span class="lib-val-pill ${info.cls}" style="font-size:10px">${escapeHTML(info.scope)}</span>
        </div>
        <div class="pop-dict-def" style="margin-top:6px;line-height:1.5">${escapeHTML(info.desc)}</div>
        ${c ? `
          <div style="margin-top:8px;padding:7px 9px;border-radius:5px;background:var(--bg-workbench);border:1px solid var(--border);font-size:11.5px;line-height:1.6">
            <div><strong>Subnet Mask:</strong> <code>${escapeHTML(c.mask)}</code> &nbsp;·&nbsp; <strong>Wildcard:</strong> <code>${escapeHTML(c.wildcard)}</code></div>
            <div><strong>Network:</strong> <code>${escapeHTML(c.network)}/${c.prefix}</code> &nbsp;·&nbsp; <strong>Broadcast:</strong> <code>${escapeHTML(c.broadcast)}</code></div>
            <div><strong>Usable Range:</strong> <code>${escapeHTML(c.firstHost)}</code> – <code>${escapeHTML(c.lastHost)}</code></div>
            <div><strong>Usable Hosts:</strong> <code>${escapeHTML(c.usable)}</code> <span style="opacity:0.75">(Total IPs: ${escapeHTML(c.total)})</span></div>
          </div>
        ` : `<div class="mini-card-sub" style="margin-top:6px">Tip: Highlight a CIDR prefix like <code>${escapeHTML(info.ip)}/24</code> to calculate subnet mask, network, broadcast &amp; host range live!</div>`}
      </div>
    `;
  }
  return `
    <div class="pop-header">
      <span class="pop-badge">🌐 IPv6 Inspector</span>
      <button type="button" class="pop-close" title="Close">×</button>
    </div>
    <div class="pop-dict">
      <div class="pop-dict-head" style="flex-wrap:wrap;gap:6px">
        <code style="font-size:13.5px;color:var(--accent);font-weight:700">${escapeHTML(info.raw)}</code>
        <span class="lib-val-pill ${info.cls}" style="font-size:10px">${escapeHTML(info.scope)}</span>
      </div>
      <div class="pop-dict-def" style="margin-top:6px;line-height:1.5">${escapeHTML(info.desc)}</div>
      ${info.prefix ? `<div class="mini-card-sub" style="margin-top:6px"><strong>Prefix Length:</strong> <code>/${escapeHTML(info.prefix)}</code> (${info.prefix === '64' ? 'Standard single IPv6 LAN subnet — 18.4 quintillion addresses!' : `${128 - parseInt(info.prefix, 10)} host bits`})</div>` : ''}
    </div>
  `;
}

// Standalone floating Dictionary & XML Entity Lookup Card (used by Code Editor overlay & Right-Click Context Menu)
export async function showDictionaryPopup({ word, lang = '', clientX, clientY, toast = null, onAddProjectWord = null, onTagLang = null, nested = false, codeContext = 'auto' }) {
  const clean = String(word || '').trim();
  if (!clean) return;
  if (document.querySelector('.lang-picker-pop, .editor-ctx-menu')) return;
  const nestedDepth = nested ? Math.min(5, popoverStack.length) : 0;
  if (!nested) {
    closeReaderPopovers();
  }

  // Entity Detection FIRST: selecting &amp;, &lt;, &#160;, &#x26;, &mdash;, etc. shows the XML/HTML Entity Standard Card!
  const ent = inspectXMLEntity(clean);
  if (ent) {
    if (!nested) document.querySelectorAll('.studio-popover').forEach((el) => el.remove());
    const pop = document.createElement('div');
    pop.className = `studio-popover${nestedDepth > 0 ? ' studio-popover-nested' : ''}`;
    pop.innerHTML = renderEntityCardHTML(ent);
    pop.querySelector('.pop-close')?.addEventListener('click', () => closePopoverFromStack(pop));
    positionPopover(pop, clientX, clientY, nestedDepth);
    return;
  }

  // Networking Live Inspector: IPv4 / CIDR subnet calculator, IPv6 classifier & OSI Layer 1–8 card!
  const netInfo = inspectNetworkingToken(clean);
  if (netInfo) {
    if (!nested) document.querySelectorAll('.studio-popover').forEach((el) => el.remove());
    const pop = document.createElement('div');
    pop.className = `studio-popover${nestedDepth > 0 ? ' studio-popover-nested' : ''}`;
    pop.innerHTML = renderNetworkingCardHTML(netInfo);
    pop.querySelector('.pop-close')?.addEventListener('click', () => closePopoverFromStack(pop));
    positionPopover(pop, clientX, clientY, nestedDepth);
    return;
  }

  // XHTML/HTML Tag, Attribute, CSS Property & EPUB JavaScript Reference Card!
  const codeHit = lookupEPUBCodeReference(clean, codeContext);
  if (codeHit) {
    if (!nested) document.querySelectorAll('.studio-popover').forEach((el) => el.remove());
    const pop = document.createElement('div');
    pop.className = `studio-popover${nestedDepth > 0 ? ' studio-popover-nested' : ''}`;
    pop.style.maxWidth = '430px';
    pop.innerHTML = renderEPUBCodeRefCardHTML(codeHit);
    pop.querySelector('.pop-close')?.addEventListener('click', () => closePopoverFromStack(pop));
    pop.querySelector('#pop-coderef-copy')?.addEventListener('click', () => {
      navigator.clipboard?.writeText(codeHit.example || '').catch(() => {});
      toast?.(`Copied ${codeHit.title} snippet`);
    });
    pop.querySelectorAll('[data-coderef-url]').forEach((btn) => {
      btn.addEventListener('click', () => api.openExternalURL(btn.dataset.coderefUrl).catch(() => {}));
    });
    positionPopover(pop, clientX, clientY, nestedDepth);
    return;
  }

  // Regex & Find/Replace Token Inspector: selecting \t, \T, \n, \N, \s, \d, $1, .*?, (?i), etc.
  const rtok = inspectRegexToken(clean);
  if (rtok) {
    if (!nested) document.querySelectorAll('.studio-popover').forEach((el) => el.remove());
    const pop = document.createElement('div');
    pop.className = `studio-popover${nestedDepth > 0 ? ' studio-popover-nested' : ''}`;
    pop.innerHTML = renderRegexTokenCardHTML(rtok);
    pop.querySelector('.pop-close')?.addEventListener('click', () => closePopoverFromStack(pop));
    pop.querySelectorAll('[data-regex-pair]').forEach((btn) => {
      btn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        const nextTok = btn.dataset.regexPair;
        if (nextTok) showDictionaryPopup({ word: nextTok, lang: '', clientX: ev.clientX || clientX, clientY: ev.clientY || clientY, toast, nested: true });
      });
    });
    positionPopover(pop, clientX, clientY, nestedDepth);
    return;
  }

  // Scripture Citation Detection SECOND: dedicated World English Bible Scripture Card!
  const scRef = looksLikeScriptureRef(clean);
  if (scRef) {
    const shown = await showScriptureCardPopup(scRef, clientX, clientY, toast);
    if (shown) return;
  }

  const langHint = String(lang || '').trim();
  const mySeq = ++popoverSeq;
  let res = { found: false, entry: { word: clean } };
  try {
    res = langHint ? await api.lookupWordInLang(clean, langHint) : await api.lookupWord(clean);
  } catch (_) {}
  if (mySeq !== popoverSeq) return;
  if (document.querySelector('.lang-picker-pop, .editor-ctx-menu')) return;
  document.querySelectorAll('.studio-popover').forEach((el) => el.remove());

  const dictWord = res.entry?.word || clean;
  const langBadge = langHint ? `<span class="lib-val-pill muted" title="Inherited from enclosing xml:lang / lang tag or file locale">🌐 ${escapeHTML(langHint)}</span>` : '';
  const pop = document.createElement('div');
  pop.className = 'studio-popover';
  if (res.found) {
    const srcStr = String(res.entry.source || '');
    const tmBadge = srcStr.includes('Service Mark')
      ? '<span class="lib-val-pill warn" title="Active registered service mark (®/℠) — capitalise properly and avoid generic use in published prose">®/℠ Service Mark</span>'
      : srcStr.includes('Trademark ®')
        ? '<span class="lib-val-pill warn" title="Active registered trademark (®) — capitalise properly and avoid generic use in published prose">® Registered Trademark</span>'
        : srcStr.includes('Standard Mark')
          ? '<span class="lib-val-pill muted" title="Unregistered / common-law standard trademark (™) — capitalise properly">™ Standard Mark</span>'
          : srcStr.includes('Genericised')
            ? '<span class="lib-val-pill clean" title="Former trademark now genericised into standard lowercase English usage">✓ Genericised Trademark</span>'
            : '';
    const syns = (res.entry.synonyms || '').split(',').map((s) => s.trim()).filter(Boolean);
    const ants = (res.entry.antonyms || '').split(',').map((s) => s.trim()).filter(Boolean);
    const synRow = syns.length ? `
      <div style="margin-top:6px;display:flex;flex-wrap:wrap;gap:4px;align-items:center;font-size:11px">
        <strong style="color:var(--accent)">Syn:</strong>
        ${syns.slice(0, 10).map((sw) => `<button type="button" class="sv-chip" data-pop-thes="${escapeHTML(sw)}" title="Look up synonym “${escapeHTML(sw)}”">${escapeHTML(sw)}</button>`).join('')}
      </div>` : '';
    const antRow = ants.length ? `
      <div style="margin-top:4px;display:flex;flex-wrap:wrap;gap:4px;align-items:center;font-size:11px">
        <strong style="color:var(--warning,#eab308)">Ant:</strong>
        ${ants.slice(0, 8).map((aw) => `<button type="button" class="sv-chip" data-pop-thes="${escapeHTML(aw)}" title="Look up antonym “${escapeHTML(aw)}”">${escapeHTML(aw)}</button>`).join('')}
      </div>` : '';
    const special = renderSpecializedCardBlock(res.entry);
    const disambigHTML = renderDisambigBarHTML(clean, res.entry, langHint, special);
    const langSwitchHTML = renderLangSwitchBarHTML(clean, langHint);
    const tagLangBtn = onTagLang
      ? '<button type="button" class="small-btn" id="pop-tag-lang" title="Wrap selected text in &lt;span xml:lang=&quot;…&quot;&gt; using Searchable Language Picker">🌐 Tag xml:lang…</button>'
      : '';
    pop.innerHTML = special ? `
      <div class="pop-header">
        <span class="pop-badge">${special.headerBadge}</span>
        <button type="button" class="pop-close" title="Close">×</button>
      </div>
      <div class="pop-dict ${special.cardClass}">
        ${special.bodyHTML}
        ${disambigHTML}
        ${langSwitchHTML}
        ${renderExternalRefButtonsHTML(res.entry.word || clean, langHint)}
      </div>
      <div class="pop-footer">
        ${tagLangBtn}
        <button type="button" class="small-btn" id="pop-copy-def">📋 Copy</button>
        ${onAddProjectWord ? '<button type="button" class="small-btn" id="pop-add-proj">+ Project Dict</button>' : ''}
      </div>
    ` : `
      <div class="pop-header">
        <span class="pop-badge">📖 Dictionary &amp; Thesaurus</span>
        <button type="button" class="pop-close" title="Close">×</button>
      </div>
      <div class="pop-dict">
        <div class="pop-dict-head" style="flex-wrap:wrap;gap:5px">
          <strong>${escapeHTML(res.entry.word)}</strong>
          <span class="pop-dict-pos">${escapeHTML(res.entry.partOfSpeech || '')}</span>
          <span class="pop-dict-src">${escapeHTML(res.entry.source || '')}</span>
          ${tmBadge}
          ${langBadge}
          ${res.entry.unuaLibro ? '<span class="lib-val-pill clean">★ Unua Libro (1887)</span>' : ''}
          ${res.entry.universalaVortaro ? '<span class="lib-val-pill muted">🏛 UV 1905</span>' : ''}
        </div>
        <div class="pop-dict-def" style="max-height:240px;overflow:auto;white-space:pre-wrap;line-height:1.5">${renderLinkedDefHTML(res.entry.definition || '').replace(/\s+(\d+\.\s+\()/g, '\n$1').replace(/\s+\|\s+Other senses:\s*/g, '\n\nOther senses:\n')}</div>
        ${synRow}
        ${antRow}
        ${disambigHTML}
        ${langSwitchHTML}
        ${renderExternalRefButtonsHTML(res.entry.word || clean, langHint)}
      </div>
      <div class="pop-footer">
        ${tagLangBtn}
        <button type="button" class="small-btn" id="pop-copy-def">📋 Copy</button>
        ${onAddProjectWord ? '<button type="button" class="small-btn" id="pop-add-proj">+ Project Dict</button>' : ''}
      </div>
    `;
  } else {
    const disambigHTML = renderDisambigBarHTML(clean, null, langHint, null);
    const langSwitchHTML = renderLangSwitchBarHTML(clean, langHint);
    const tagLangBtn = onTagLang
      ? '<button type="button" class="small-btn" id="pop-tag-lang" title="Wrap selected text in &lt;span xml:lang=&quot;…&quot;&gt; using Searchable Language Picker">🌐 Tag xml:lang…</button>'
      : '';
    pop.innerHTML = `
      <div class="pop-header">
        <span class="pop-badge">📖 Dictionary</span>
        <button type="button" class="pop-close" title="Close">×</button>
      </div>
      <div class="pop-dict">
        <div class="pop-dict-head" style="flex-wrap:wrap;gap:5px"><strong>${escapeHTML(dictWord)}</strong><span class="pop-dict-src">Not in studio dictionary</span>${langBadge}</div>
        ${disambigHTML}
        ${langSwitchHTML}
        <div style="display:flex;gap:4px;margin-top:6px">
          <input type="text" id="pop-custom-def" placeholder="Add definition to SQLite glossary…" style="flex:1;background:var(--bg-input);color:var(--fg);border:1px solid var(--border);border-radius:3px;padding:3px 6px;font-size:11.5px"/>
          <button type="button" class="small-btn" id="pop-save-def">Save</button>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px">
          ${tagLangBtn}
          ${onAddProjectWord ? '<button type="button" class="small-btn" id="pop-add-proj">+ Add Word to Project Dictionary</button>' : ''}
        </div>
        ${renderExternalRefButtonsHTML(dictWord, langHint)}
      </div>
    `;
  }

  pop.querySelector('.pop-close')?.addEventListener('click', () => closePopoverFromStack(pop));
  pop.querySelector('#pop-tag-lang')?.addEventListener('mousedown', (ev) => {
    ev.preventDefault();
    ev.stopPropagation();
    const r = pop.getBoundingClientRect();
    closeReaderPopovers();
    onTagLang?.(r.left, r.top);
  });
  bindExternalRefButtons(pop);
  bindNestedSelectionLookup(pop, { toast, onAddProjectWord, onTagLang });
  pop.querySelectorAll('[data-pop-thes]').forEach((b) => {
    b.addEventListener('click', (ev) => {
      ev.stopPropagation();
      const target = b.dataset.popThes;
      const targetLang = b.dataset.popLang !== undefined ? b.dataset.popLang : langHint;
      if (target) showDictionaryPopup({ word: target, lang: targetLang, clientX: ev.clientX || clientX, clientY: ev.clientY || clientY, toast, onAddProjectWord, onTagLang, nested: true });
    });
  });
  pop.querySelectorAll('[data-pop-lang-switch]').forEach((sel) => {
    sel.addEventListener('change', (ev) => {
      ev.stopPropagation();
      const target = sel.dataset.popLangSwitch || clean;
      closePopoverFromStack(pop);
      showDictionaryPopup({ word: target, lang: sel.value, clientX, clientY, toast, onAddProjectWord, onTagLang, nested: nestedDepth > 0 });
    });
  });
  pop.querySelector('#pop-copy-def')?.addEventListener('click', () => {
    navigator.clipboard?.writeText(`${res.entry.word}: ${res.entry.definition}`).catch(() => {});
    if (toast) toast(`Copied definition for "${res.entry.word}"`);
    closeReaderPopovers();
  });
  pop.querySelector('#pop-save-def')?.addEventListener('click', async () => {
    const def = pop.querySelector('#pop-custom-def')?.value.trim();
    if (!def) return;
    await api.saveDictionaryWord(dictWord, 'term', def);
    if (toast) toast(`Saved "${dictWord}" to SQLite dictionary`);
    closeReaderPopovers();
  });
  pop.querySelector('#pop-add-proj')?.addEventListener('click', () => {
    closeReaderPopovers();
    onAddProjectWord?.(clean);
  });

  if (nestedDepth > 0) {
    pop.classList.add('studio-popover-nested');
    const hdr = pop.querySelector('.pop-header');
    if (hdr) {
      const pill = document.createElement('span');
      pill.className = 'lib-val-pill muted';
      pill.style.cssText = 'font-size:9.5px;padding:0 5px;margin-left:auto;margin-right:4px';
      pill.textContent = `Nested #${nestedDepth + 1}`;
      const closeBtn = hdr.querySelector('.pop-close');
      if (closeBtn) hdr.insertBefore(pill, closeBtn);
    }
  }
  positionPopover(pop, clientX, clientY, nestedDepth);
}

// Reusable inline Rich Dictionary Card renderer (used by the combined Right-Panel Book Reference: Dictionary + Scripture!)
export function renderEmbeddedDictionaryCardHTML(rawQuery, res, langHint = '') {
  const clean = String(rawQuery || '').trim();
  const dictWord = res?.entry?.word || clean;
  const langBadge = langHint ? `<span class="lib-val-pill muted">🌐 ${escapeHTML(langHint)}</span>` : '';
  const langSwitchHTML = renderLangSwitchBarHTML(clean, langHint);

  if (res && res.found && res.entry) {
    const special = renderSpecializedCardBlock(res.entry);
    const disambigHTML = renderDisambigBarHTML(clean, res.entry, langHint, special);
    const syns = (res.entry.synonyms || '').split(',').map((s) => s.trim()).filter(Boolean);
    const ants = (res.entry.antonyms || '').split(',').map((s) => s.trim()).filter(Boolean);
    const synRow = syns.length ? `
      <div style="margin-top:6px;display:flex;flex-wrap:wrap;gap:4px;align-items:center;font-size:11px">
        <strong style="color:var(--accent)">Syn:</strong>
        ${syns.slice(0, 12).map((sw) => `<button type="button" class="sv-chip" data-pop-thes="${escapeHTML(sw)}">${escapeHTML(sw)}</button>`).join('')}
      </div>` : '';
    const antRow = ants.length ? `
      <div style="margin-top:4px;display:flex;flex-wrap:wrap;gap:4px;align-items:center;font-size:11px">
        <strong style="color:var(--warning,#eab308)">Ant:</strong>
        ${ants.slice(0, 10).map((aw) => `<button type="button" class="sv-chip" data-pop-thes="${escapeHTML(aw)}">${escapeHTML(aw)}</button>`).join('')}
      </div>` : '';

    if (special) {
      return `
        <div class="ref-dict-card ${special.cardClass}">
          <div class="ref-dict-badge">${special.headerBadge}</div>
          ${special.bodyHTML}
          ${disambigHTML}
          ${langSwitchHTML}
          ${renderExternalRefButtonsHTML(res.entry.word || clean, langHint)}
        </div>
      `;
    }
    return `
      <div class="ref-dict-card">
        <div class="pop-dict-head" style="flex-wrap:wrap;gap:5px">
          <strong style="font-size:15px;color:var(--fg-strong)">${escapeHTML(res.entry.word)}</strong>
          <span class="pop-dict-pos">${escapeHTML(res.entry.partOfSpeech || '')}</span>
          <span class="pop-dict-src">${escapeHTML(res.entry.source || '')}</span>
          ${langBadge}
          ${res.entry.unuaLibro ? '<span class="lib-val-pill clean">★ Unua Libro (1887)</span>' : ''}
          ${res.entry.universalaVortaro ? '<span class="lib-val-pill muted">🏛 UV 1905</span>' : ''}
        </div>
        <div class="pop-dict-def" style="white-space:pre-wrap;line-height:1.55;margin-top:6px">${renderLinkedDefHTML(res.entry.definition || '').replace(/\s+(\d+\.\s+\()/g, '\n$1').replace(/\s+\|\s+Other senses:\s*/g, '\n\nOther senses:\n')}</div>
        ${synRow}
        ${antRow}
        ${disambigHTML}
        ${langSwitchHTML}
        ${renderExternalRefButtonsHTML(res.entry.word || clean, langHint)}
      </div>
    `;
  }

  const disambigHTML = renderDisambigBarHTML(clean, null, langHint, null);
  return `
    <div class="ref-dict-card">
      <div class="pop-dict-head" style="flex-wrap:wrap;gap:5px">
        <strong>${escapeHTML(dictWord)}</strong>
        <span class="pop-dict-src">Not found in studio dictionary</span>
        ${langBadge}
      </div>
      ${disambigHTML}
      ${langSwitchHTML}
      ${renderExternalRefButtonsHTML(dictWord, langHint)}
    </div>
  `;
}

export function bindEmbeddedDictionaryCardEvents(rootEl, { onLookup, onCopy }) {
  if (!rootEl) return;
  bindExternalRefButtons(rootEl);
  rootEl.querySelectorAll('[data-pop-thes]').forEach((b) => {
    b.addEventListener('click', (ev) => {
      ev.stopPropagation();
      const target = b.dataset.popThes;
      const targetLang = b.dataset.popLang !== undefined ? b.dataset.popLang : '';
      if (target) onLookup?.(target, targetLang);
    });
  });
  rootEl.querySelectorAll('[data-pop-lang-switch]').forEach((sel) => {
    sel.addEventListener('change', (ev) => {
      ev.stopPropagation();
      const target = sel.dataset.popLangSwitch || '';
      if (target) onLookup?.(target, sel.value);
    });
  });
  if (onCopy) {
    rootEl.querySelector('#ref-dict-copy')?.addEventListener('click', onCopy);
  }
}

// Walk up DOM ancestors to inherit the innermost xml:lang or lang attribute (falls back to <html>)
function detectDOMElementLang(node, doc) {
  let el = node && (node.nodeType === 1 ? node : node.parentElement);
  while (el && el.nodeType === 1) {
    const l = (el.getAttribute && (el.getAttribute('xml:lang') || el.getAttribute('lang'))) || '';
    if (l && l.trim()) return l.trim();
    el = el.parentElement;
  }
  const root = doc?.documentElement;
  if (root && root.getAttribute) {
    const rl = root.getAttribute('xml:lang') || root.getAttribute('lang') || '';
    if (rl && rl.trim()) return rl.trim();
  }
  return '';
}

// Decorate inline Bible citations in XHTML/HTML Previewer & EPUB Reader iframes so clicking them opens the Scripture Card!
function decorateClickableScriptureRefs(doc, iframe, toast) {
  if (!doc || !doc.body || doc.body.dataset.studioScDecorated === '1') return;
  doc.body.dataset.studioScDecorated = '1';
  if (!doc.getElementById('studio-sc-ref-style')) {
    const st = doc.createElement('style');
    st.id = 'studio-sc-ref-style';
    st.textContent = `.studio-sc-ref{border-bottom:1.5px dotted #eab308;cursor:pointer;border-radius:2px;transition:background .12s}.studio-sc-ref:hover{background:rgba(234,179,8,0.18)}`;
    (doc.head || doc.body).appendChild(st);
  }
  const root = doc.getElementById('studio-epub-track') || doc.body;
  const walker = doc.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes = [];
  let n;
  while ((n = walker.nextNode())) {
    if (!n.nodeValue || !n.nodeValue.includes(':')) continue;
    const p = n.parentElement;
    if (!p || p.closest('script, style, a, code, pre, .studio-sc-ref')) continue;
    SCRIPTURE_REF_RE.lastIndex = 0;
    if (SCRIPTURE_REF_RE.test(n.nodeValue)) nodes.push(n);
  }
  for (const tn of nodes.slice(0, 120)) {
    const text = tn.nodeValue;
    const frag = doc.createDocumentFragment();
    let last = 0;
    SCRIPTURE_REF_RE.lastIndex = 0;
    let m;
    while ((m = SCRIPTURE_REF_RE.exec(text)) !== null) {
      if (m.index > last) frag.appendChild(doc.createTextNode(text.slice(last, m.index)));
      const sp = doc.createElement('span');
      sp.className = 'studio-sc-ref';
      sp.textContent = m[0];
      sp.title = `Click to open World English Bible Scripture Card for ${m[0]}`;
      const refVal = m[0].replace(/[–—]/g, '-');
      sp.addEventListener('click', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        const fr = iframe.getBoundingClientRect();
        showScriptureCardPopup(refVal, fr.left + ev.clientX, fr.top + ev.clientY, toast);
      });
      frag.appendChild(sp);
      last = m.index + m[0].length;
    }
    if (last < text.length) frag.appendChild(doc.createTextNode(text.slice(last)));
    tn.parentNode?.replaceChild(frag, tn);
  }
}

// Kindle-Style Fullscreen Image Lightbox with Smooth Zoom (25%–800%), Pan, Wheel Zoom & Canvas Toggle
export function openImageZoomLightbox({ src, alt = '', caption = '', darkCanvas = false } = {}) {
  if (!src) return;
  document.getElementById('studio-img-lightbox')?.remove();

  let scale = 1;
  let tx = 0;
  let ty = 0;
  let lightCanvas = !darkCanvas;
  let dragging = false;
  let dragStartX = 0;
  let dragStartY = 0;
  let startTx = 0;
  let startTy = 0;

  const bd = document.createElement('div');
  bd.id = 'studio-img-lightbox';
  bd.className = 'img-lightbox-backdrop';
  bd.setAttribute('role', 'dialog');
  bd.setAttribute('aria-modal', 'true');
  bd.innerHTML = `
    <div class="img-lightbox-bar">
      <span class="img-lightbox-title">${escapeHTML(alt || 'Image Viewer')}</span>
      <div class="img-lightbox-controls">
        <button type="button" class="small-btn" data-lb="out" title="Zoom Out (−)">−</button>
        <span class="img-lightbox-pct" id="lb-zoom-pct">100%</span>
        <button type="button" class="small-btn" data-lb="in" title="Zoom In (+)">+</button>
        <button type="button" class="small-btn" data-lb="fit" title="Fit to Screen (0)">Fit</button>
        <button type="button" class="small-btn" data-lb="200" title="Zoom 200%">2×</button>
        <button type="button" class="small-btn" data-lb="400" title="Zoom 400%">4×</button>
        <button type="button" class="small-btn" data-lb="bg" title="Toggle White / Dark Paper Backing (useful for SVGs &amp; diagrams)">◐ Canvas</button>
        <button type="button" class="small-btn" data-lb="close" title="Close (Esc)">✕ Close</button>
      </div>
    </div>
    <div class="img-lightbox-stage ${lightCanvas ? 'is-light-canvas' : ''}" id="lb-stage">
      <img class="img-lightbox-img" id="lb-img" src="${escapeHTML(src)}" alt="${escapeHTML(alt)}" draggable="false" />
    </div>
    ${caption ? `<div class="img-lightbox-caption">${escapeHTML(caption)}</div>` : ''}
    <div class="img-lightbox-hint">Scroll to zoom · Drag to pan · Double-click to toggle 2.5× zoom · Esc to close</div>
  `;
  document.body.appendChild(bd);

  const stage = bd.querySelector('#lb-stage');
  const img = bd.querySelector('#lb-img');
  const pctEl = bd.querySelector('#lb-zoom-pct');

  const applyTransform = () => {
    img.style.transform = `translate(${tx}px, ${ty}px) scale(${scale})`;
    pctEl.textContent = `${Math.round(scale * 100)}%`;
    stage.classList.toggle('is-zoomed', scale > 1.01);
  };

  const setZoom = (nextScale, resetPan = false) => {
    scale = Math.max(0.25, Math.min(8, Math.round(nextScale * 100) / 100));
    if (resetPan || scale <= 1.01) {
      tx = 0;
      ty = 0;
    }
    applyTransform();
  };

  const close = () => {
    window.removeEventListener('keydown', onKey);
    window.removeEventListener('mousemove', onMove);
    window.removeEventListener('mouseup', onUp);
    bd.remove();
  };

  const onKey = (e) => {
    if (e.key === 'Escape') { e.preventDefault(); close(); }
    else if (e.key === '+' || e.key === '=') { e.preventDefault(); setZoom(scale * 1.25); }
    else if (e.key === '-' || e.key === '_') { e.preventDefault(); setZoom(scale / 1.25); }
    else if (e.key === '0') { e.preventDefault(); setZoom(1, true); }
  };
  const onMove = (e) => {
    if (!dragging) return;
    tx = startTx + (e.clientX - dragStartX);
    ty = startTy + (e.clientY - dragStartY);
    applyTransform();
  };
  const onUp = () => {
    if (!dragging) return;
    dragging = false;
    stage.classList.remove('is-dragging');
  };

  window.addEventListener('keydown', onKey);
  window.addEventListener('mousemove', onMove);
  window.addEventListener('mouseup', onUp);

  bd.querySelectorAll('[data-lb]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const act = btn.dataset.lb;
      if (act === 'close') close();
      else if (act === 'in') setZoom(scale * 1.3);
      else if (act === 'out') setZoom(scale / 1.3);
      else if (act === 'fit') setZoom(1, true);
      else if (act === '200') setZoom(2, false);
      else if (act === '400') setZoom(4, false);
      else if (act === 'bg') {
        lightCanvas = !lightCanvas;
        stage.classList.toggle('is-light-canvas', lightCanvas);
      }
    });
  });

  stage.addEventListener('wheel', (e) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.18 : (1 / 1.18);
    setZoom(scale * factor);
  }, { passive: false });

  stage.addEventListener('mousedown', (e) => {
    if (e.button !== 0) return;
    if (e.target === stage && scale <= 1.01) {
      close();
      return;
    }
    if (scale > 1.01) {
      dragging = true;
      dragStartX = e.clientX;
      dragStartY = e.clientY;
      startTx = tx;
      startTy = ty;
      stage.classList.add('is-dragging');
      e.preventDefault();
    }
  });

  img.addEventListener('dblclick', (e) => {
    e.stopPropagation();
    if (scale > 1.2) setZoom(1, true);
    else setZoom(2.5, true);
  });

  bd.addEventListener('click', (e) => {
    if (e.target === bd) close();
  });

  applyTransform();
}

// Attach mouseup selection handler inside an iframe for Dictionary (+ optional 4-Colour Annotations),
// clickable Scripture Cards, and Kindle-style Click-to-Zoom Image Lightbox!
export function bindSelectionOverlay(doc, iframe, { projectPath = '', fileHref = '', onSaved = null, toast = null, dictionaryOnly = false } = {}) {
  if (!doc) return;
  decorateClickableScriptureRefs(doc, iframe, toast);
  // Kindle-style image zoom on click inside EPUB Reader, Live Book Tester & XHTML/Markdown Previewer
  try {
    doc.querySelectorAll('img').forEach((im) => {
      if (im.dataset.studioZoomBound === '1') return;
      const w = im.naturalWidth || im.width || 0;
      const h = im.naturalHeight || im.height || 0;
      if ((w > 0 && w < 32) && (h > 0 && h < 32)) return;
      im.dataset.studioZoomBound = '1';
      im.style.cursor = 'zoom-in';
      if (!im.title) im.title = 'Click to open & zoom image (Kindle-style)';
    });
    doc.addEventListener('click', (ev) => {
      if (ev.ctrlKey || ev.metaKey) return;
      const im = ev.target && ev.target.closest ? ev.target.closest('img') : null;
      if (!im || !im.src) return;
      // Don't hijack tiny inline symbol icons (< 28px) or images inside links
      if (im.closest('a[href]')) return;
      const rect = im.getBoundingClientRect();
      if (rect.width < 28 && rect.height < 28) return;
      ev.preventDefault();
      ev.stopPropagation();
      const fig = im.closest('figure');
      const capEl = fig ? fig.querySelector('figcaption') : null;
      const nextCap = (!capEl && im.parentElement?.nextElementSibling?.classList?.contains('caption'))
        ? im.parentElement.nextElementSibling
        : null;
      const capText = (capEl?.textContent || nextCap?.textContent || im.alt || '').trim();
      openImageZoomLightbox({
        src: im.currentSrc || im.src,
        alt: im.alt || 'Book Illustration',
        caption: capText,
      });
    });
  } catch (_) {}
  doc.addEventListener('mousedown', () => closeReaderPopovers());
  const handleSelect = (e) => {
    setTimeout(() => {
      const sel = doc.getSelection ? doc.getSelection() : null;
      const text = sel ? sel.toString().trim() : '';
      if (!text || text.length > 600) return;
      const inheritedLang = detectDOMElementLang(sel?.anchorNode, doc);
      const fr = iframe.getBoundingClientRect();
      showSelectionPopover({
        selectedText: text,
        projectPath,
        fileHref,
        clientX: fr.left + e.clientX,
        clientY: fr.top + e.clientY,
        onSaved,
        toast,
        dictionaryOnly,
        showDictionary: isDictionaryOverlayEnabled(),
        lang: inheritedLang,
      });
    }, 30);
  };
  doc.addEventListener('mouseup', handleSelect);
}
