// Shared Google Play Books-style Footnote/Ref Popup, Built-in Offline Dictionary,
// and 4-Colour Per-Project Review Annotations (Red, Yellow, Blue, Green) for
// both the EPUB Reader Tab and XHTML Preview!

import { api } from './api.js';
import { escapeHTML } from './editor.js';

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

export function closeReaderPopovers() {
  if (activePopover) {
    activePopover.remove();
    activePopover = null;
  }
}

document.addEventListener('mousedown', (e) => {
  if (activePopover && !activePopover.contains(e.target)) {
    closeReaderPopovers();
  }
});

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && activePopover) {
    closeReaderPopovers();
  }
});

function positionPopover(pop, clientX, clientY) {
  document.body.appendChild(pop);
  const r = pop.getBoundingClientRect();
  const pad = 12;
  let left = Math.min(window.innerWidth - r.width - pad, Math.max(pad, clientX - r.width / 2));
  let top = clientY + 14;
  if (top + r.height > window.innerHeight - pad) {
    top = Math.max(pad, clientY - r.height - 14);
  }
  pop.style.left = `${left}px`;
  pop.style.top = `${top}px`;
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

// Google Play Books-style floating Reference / Footnote Card
export function showFootnotePopup({ label, text, clientX, clientY, onJump }) {
  closeReaderPopovers();
  const pop = document.createElement('div');
  pop.className = 'studio-popover playbooks-ref-pop';
  pop.innerHTML = `
    <div class="pop-header">
      <span class="pop-badge">Reference · ${escapeHTML(label || 'Note')}</span>
      <button type="button" class="pop-close" title="Close">×</button>
    </div>
    <div class="pop-ref-body">${escapeHTML(text)}</div>
    <div class="pop-footer">
      ${onJump ? '<button type="button" class="small-btn" id="pop-jump-ref">Go to Reference →</button>' : ''}
      <button type="button" class="small-btn" id="pop-dismiss">Dismiss</button>
    </div>
  `;
  pop.querySelector('.pop-close').addEventListener('click', closeReaderPopovers);
  pop.querySelector('#pop-dismiss').addEventListener('click', closeReaderPopovers);
  pop.querySelector('#pop-jump-ref')?.addEventListener('click', () => {
    closeReaderPopovers();
    onJump();
  });
  activePopover = pop;
  positionPopover(pop, clientX, clientY);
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
  activePopover = pop;
  positionPopover(pop, clientX, clientY);
}

// Show Dictionary Lookup + 4-Colour Annotation Popover for selected text inside iframe
async function showSelectionPopover({ selectedText, projectPath, fileHref, clientX, clientY, onSaved, toast }) {
  closeReaderPopovers();
  const words = selectedText.trim().split(/\s+/);
  const singleWord = words.length === 1 ? words[0] : '';

  let dictHTML = '';
  let dictWord = '';
  let dictFound = false;
  if (singleWord) {
    try {
      const res = await api.lookupWord(singleWord);
      dictWord = res.entry?.word || singleWord;
      dictFound = Boolean(res.found);
      if (dictFound) {
        dictHTML = `
          <div class="pop-dict">
            <div class="pop-dict-head" style="flex-wrap:wrap;gap:5px">
              <strong>${escapeHTML(res.entry.word)}</strong>
              <span class="pop-dict-pos">${escapeHTML(res.entry.partOfSpeech)}</span>
              <span class="pop-dict-src">${escapeHTML(res.entry.source)}</span>
              ${res.entry.unuaLibro ? '<span class="lib-val-pill clean" title="Original L. L. Zamenhof 1887 Unua Libro Vortaro (unua_libro = true)">★ Unua Libro (1887)</span>' : ''}
            </div>
            <div class="pop-dict-def">${escapeHTML(res.entry.definition)}</div>
          </div>
        `;
      } else {
        dictHTML = `
          <div class="pop-dict">
            <div class="pop-dict-head"><strong>${escapeHTML(dictWord)}</strong><span class="pop-dict-src">Not in studio dictionary</span></div>
            <div style="display:flex;gap:4px;margin-top:5px">
              <input type="text" id="pop-custom-def" placeholder="Add custom definition to SQLite glossary…" style="flex:1;background:var(--bg-input);color:var(--fg);border:1px solid var(--border);border-radius:3px;padding:3px 6px;font-size:11.5px"/>
              <button type="button" class="small-btn" id="pop-save-def">Save</button>
            </div>
          </div>
        `;
      }
    } catch (_) {}
  }

  const snippet = selectedText.length > 140 ? selectedText.slice(0, 140) + '…' : selectedText;
  const pop = document.createElement('div');
  pop.className = 'studio-popover';
  pop.innerHTML = `
    <div class="pop-header">
      <span class="pop-badge">${singleWord ? 'Dictionary & Annotate' : 'Highlight & Annotate'}</span>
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

  activePopover = pop;
  positionPopover(pop, clientX, clientY);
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

// Dictionary + 4-colour annotation popover for selections made inside a PDF.js text layer in the main document.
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
      });
    }, 30);
  });
}

// Attach mouseup/dblclick selection handler inside an iframe for Dictionary + 4-Colour Annotations
export function bindSelectionOverlay(doc, iframe, { projectPath, fileHref, onSaved, toast }) {
  if (!doc) return;
  const handleSelect = (e) => {
    setTimeout(() => {
      const sel = doc.getSelection ? doc.getSelection() : null;
      const text = sel ? sel.toString().trim() : '';
      if (!text || text.length > 600) return;
      const fr = iframe.getBoundingClientRect();
      showSelectionPopover({
        selectedText: text,
        projectPath,
        fileHref,
        clientX: fr.left + e.clientX,
        clientY: fr.top + e.clientY,
        onSaved,
        toast,
      });
    }, 30);
  };
  doc.addEventListener('mouseup', handleSelect);
}
