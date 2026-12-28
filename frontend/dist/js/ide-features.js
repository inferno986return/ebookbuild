// Commercial-IDE Powerhouse Module (JetBrains IntelliJ / WebStorm / Fleet, VS Code, Sublime):
// 1. Shift+Shift Search Everywhere (All / Files / Headings / CSS / Actions / Help)
// 2. Alt+Enter Context-Aware Intention Actions & Floating Yellow Lightbulb
// 3. Alt+Shift+Right / Left Structural Smart Selection Expand & Shrink
// 4. Ctrl+F12 File Structure / Outline Popup
// 5. Sticky Scroll Scope Header (XHTML / CSS / Markdown enclosing ancestor trail)
// 6. Ctrl+E Recent Files Switcher
// 7. Ctrl+Shift+Insert Clipboard History Ring (last 20 snippets)
// 8. Alt+Shift+H JetBrains Local History Timeline + LCS Line Diff + Restore

import { escapeHTML } from './editor.js';
import { replaceTextareaRange } from './code-editor.js';
import { getFileIconHTML } from './file-icons.js';

const VOID_TAGS = new Set([
  'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr',
]);

const EPUB3_ENTITY_MAP = {
  '&nbsp;': '&#160;',
  '&mdash;': '—',
  '&ndash;': '–',
  '&hellip;': '…',
  '&ldquo;': '“',
  '&rdquo;': '”',
  '&lsquo;': '‘',
  '&rsquo;': '’',
  '&copy;': '©',
  '&reg;': '®',
  '&trade;': '™',
  '&sect;': '§',
  '&para;': '¶',
  '&deg;': '°',
  '&times;': '×',
  '&divide;': '÷',
  '&bull;': '•',
  '&middot;': '·',
  '&laquo;': '«',
  '&raquo;': '»',
};

const CLIPBOARD_RING_KEY = 'ebookbuild_clipboard_ring_v1';
const MAX_CLIPBOARD_RING = 20;

function fuzzyMatchScore(needle, haystack) {
  if (!needle) return 1;
  const n = needle.toLowerCase();
  const h = String(haystack || '').toLowerCase();
  const idx = h.indexOf(n);
  if (idx !== -1) return 1000 - idx * 2 - Math.min(200, h.length - n.length);
  let qi = 0, score = 0, streak = 0;
  for (let i = 0; i < h.length && qi < n.length; i++) {
    if (h[i] === n[qi]) {
      qi++;
      streak++;
      score += 10 + streak * 4;
    } else {
      streak = 0;
    }
  }
  return qi === n.length ? score : 0;
}

// --- 1. Shared Overlay Popup Helper ---
function closeIDEPopup() {
  document.getElementById('ide-popup-backdrop')?.remove();
  document.getElementById('ide-intention-menu')?.remove();
}

export function dismissIDEPopups() {
  closeIDEPopup();
}

// --- 2. JetBrains Clipboard History Ring (Last 20 Copies) ---
export function loadClipboardRing() {
  try {
    const raw = localStorage.getItem(CLIPBOARD_RING_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr.filter((x) => typeof x === 'string' && x.length > 0) : [];
  } catch {
    return [];
  }
}

export function pushClipboardRing(text) {
  const val = String(text || '');
  if (!val || val.length > 100000) return;
  const cur = loadClipboardRing().filter((x) => x !== val);
  cur.unshift(val);
  try {
    localStorage.setItem(CLIPBOARD_RING_KEY, JSON.stringify(cur.slice(0, MAX_CLIPBOARD_RING)));
  } catch {}
}

export function openClipboardHistoryPopup({ onPaste, onClear, toast }) {
  closeIDEPopup();
  const ring = loadClipboardRing();
  const bd = document.createElement('div');
  bd.id = 'ide-popup-backdrop';
  bd.className = 'ide-popup-backdrop';
  bd.innerHTML = `
    <div class="ide-popup-card ide-popup-wide">
      <div class="ide-popup-head">
        <span class="ide-popup-title">📋 Clipboard History Ring <span class="ide-popup-badge">${ring.length} / ${MAX_CLIPBOARD_RING}</span></span>
        <div style="display:flex;gap:6px;align-items:center">
          <button class="btn btn-sm" id="ide-clip-clear">Clear Ring</button>
          <span class="ide-kbd">Enter to Paste · Esc</span>
        </div>
      </div>
      <input class="ide-popup-input" id="ide-clip-filter" type="text" placeholder="Filter clipboard history…" autocomplete="off" />
      <div class="ide-clip-split">
        <div class="ide-popup-list" id="ide-clip-list"></div>
        <pre class="ide-clip-preview" id="ide-clip-preview">Select a snippet to preview…</pre>
      </div>
    </div>
  `;
  document.body.appendChild(bd);

  let items = ring.slice();
  let idx = 0;

  const render = () => {
    const list = bd.querySelector('#ide-clip-list');
    const prev = bd.querySelector('#ide-clip-preview');
    if (!items.length) {
      list.innerHTML = `<div class="ide-popup-empty">No snippets in Clipboard History yet. Copy or cut text in the editor to populate the ring.</div>`;
      prev.textContent = '';
      return;
    }
    if (idx >= items.length) idx = 0;
    list.innerHTML = items.map((txt, i) => {
      const single = txt.replace(/\s+/g, ' ').trim();
      const lines = txt.split('\n').length;
      return `
        <div class="ide-popup-item ${i === idx ? 'active' : ''}" data-idx="${i}">
          <span class="ide-item-num">${i + 1}</span>
          <span class="ide-item-label">${escapeHTML(single.slice(0, 72))}${single.length > 72 ? '…' : ''}</span>
          <span class="ide-item-meta">${lines > 1 ? `${lines} ln` : `${txt.length} ch`}</span>
        </div>
      `;
    }).join('');
    prev.textContent = items[idx] || '';
    list.querySelectorAll('.ide-popup-item').forEach((row) => {
      row.addEventListener('mouseenter', () => {
        idx = Number(row.dataset.idx);
        list.querySelectorAll('.ide-popup-item').forEach((r, ri) => r.classList.toggle('active', ri === idx));
        prev.textContent = items[idx] || '';
      });
      row.addEventListener('click', () => {
        const chosen = items[Number(row.dataset.idx)];
        closeIDEPopup();
        if (chosen && onPaste) onPaste(chosen);
      });
    });
  };

  render();
  const inp = bd.querySelector('#ide-clip-filter');
  inp.focus();

  inp.addEventListener('input', () => {
    const q = inp.value.trim().toLowerCase();
    items = q ? ring.filter((x) => x.toLowerCase().includes(q)) : ring.slice();
    idx = 0;
    render();
  });

  inp.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.preventDefault(); closeIDEPopup(); }
    else if (e.key === 'ArrowDown' && items.length) { e.preventDefault(); idx = (idx + 1) % items.length; render(); }
    else if (e.key === 'ArrowUp' && items.length) { e.preventDefault(); idx = (idx - 1 + items.length) % items.length; render(); }
    else if (e.key === 'Enter' && items.length) {
      e.preventDefault();
      const chosen = items[idx];
      closeIDEPopup();
      if (chosen && onPaste) onPaste(chosen);
    }
  });

  bd.querySelector('#ide-clip-clear')?.addEventListener('click', () => {
    try { localStorage.removeItem(CLIPBOARD_RING_KEY); } catch {}
    items = [];
    render();
    if (onClear) onClear();
    if (toast) toast('Clipboard History cleared');
  });
  bd.addEventListener('click', (e) => { if (e.target === bd) closeIDEPopup(); });
}

// --- 3. JetBrains Ctrl+F12 File Structure / Outline Extractor & Popup ---
export function extractFileStructure(content, ext) {
  const e = (ext || '').toLowerCase();
  const lines = String(content || '').split('\n');
  const items = [];

  if (e === '.xhtml' || e === '.html' || e === '.htm' || e === '.xml' || e === '.docbook') {
    const headRe = /<(h[1-6]|section|nav|aside|figure|article|header|footer|div|p)\b([^>]*)>([\s\S]*?)(?:<\/\1>|$)/gi;
    // Fast line-by-line scan for crisp line numbers + nesting depth
    for (let i = 0; i < lines.length; i++) {
      const ln = lines[i];
      const hMatch = ln.match(/<(h([1-6]))\b([^>]*)>([\s\S]*?)(?:<\/\1>|$)/i);
      if (hMatch) {
        const level = Number(hMatch[2]);
        const inner = hMatch[4].replace(/<[^>]+>/g, '').trim() || `<${hMatch[1]}>`;
        const idM = hMatch[3].match(/\bid\s*=\s*["']([^"']+)["']/i);
        items.push({
          kind: `H${level}`,
          badgeCls: 'badge-heading',
          label: inner.slice(0, 90),
          sub: idM ? `#${idM[1]}` : '',
          line: i + 1,
          indent: level - 1,
        });
        continue;
      }
      const lmMatch = ln.match(/<(section|nav|aside|figure|blockquote)\b([^>]*)>/i);
      if (lmMatch) {
        const tag = lmMatch[1].toLowerCase();
        const attrs = lmMatch[2] || '';
        const idM = attrs.match(/\bid\s*=\s*["']([^"']+)["']/i);
        const typeM = attrs.match(/\b(?:epub:type|role|class)\s*=\s*["']([^"']+)["']/i);
        if (idM || typeM) {
          items.push({
            kind: tag,
            badgeCls: 'badge-tag',
            label: idM ? `#${idM[1]}` : (typeM ? `${tag}.${typeM[1].split(/\s+/)[0]}` : `<${tag}>`),
            sub: typeM ? typeM[1] : '',
            line: i + 1,
            indent: 0,
          });
        }
        continue;
      }
      // Anchors / Footnotes with id="..."
      const idOnly = ln.match(/<([a-zA-Z0-9:_-]+)\b[^>]*\bid\s*=\s*["']([^"']+)["']/);
      if (idOnly && !/^h[1-6]$/i.test(idOnly[1])) {
        items.push({
          kind: '#id',
          badgeCls: 'badge-id',
          label: `#${idOnly[2]}`,
          sub: `<${idOnly[1].toLowerCase()}>`,
          line: i + 1,
          indent: 1,
        });
      }
    }
    void headRe;
    return items;
  }

  if (e === '.md' || e === '.markdown') {
    let inFence = false;
    for (let i = 0; i < lines.length; i++) {
      const ln = lines[i];
      if (/^\s*```/.test(ln)) { inFence = !inFence; continue; }
      if (inFence) continue;
      const hm = ln.match(/^(#{1,6})\s+(.+?)\s*#*$/);
      if (hm) {
        const level = hm[1].length;
        items.push({
          kind: `H${level}`,
          badgeCls: 'badge-heading',
          label: hm[2].trim(),
          sub: '',
          line: i + 1,
          indent: level - 1,
        });
      }
    }
    return items;
  }

  if (e === '.css') {
    for (let i = 0; i < lines.length; i++) {
      const trimmed = lines[i].trim();
      if (!trimmed || trimmed.startsWith('/*') || trimmed.startsWith('*')) continue;
      const atM = trimmed.match(/^(@(?:media|page|font-face|keyframes|supports|layer)[^{]*)\{/i);
      if (atM) {
        items.push({ kind: '@rule', badgeCls: 'badge-tag', label: atM[1].trim(), sub: '', line: i + 1, indent: 0 });
        continue;
      }
      const selM = trimmed.match(/^([.#a-zA-Z*:[][^{;]{0,110})\{/);
      if (selM && !trimmed.includes(': ') && !trimmed.startsWith('}')) {
        const sel = selM[1].trim();
        items.push({
          kind: sel.startsWith('#') ? '#id' : sel.startsWith('.') ? '.cls' : 'css',
          badgeCls: sel.startsWith('#') ? 'badge-id' : 'badge-css',
          label: sel,
          sub: '',
          line: i + 1,
          indent: /^\s{2,}|\t/.test(lines[i]) ? 1 : 0,
        });
      }
    }
    return items;
  }

  // Generic code structure (JS, Go, Python, PHP, LaTeX)
  for (let i = 0; i < lines.length; i++) {
    const ln = lines[i];
    const m = ln.match(/^\s*(?:export\s+)?(?:async\s+)?(?:function|class|func|def|sub|\\(?:chapter|section|subsection))\s*\*?\{?([A-Za-z0-9_.*: ()-]{1,70})/);
    if (m) {
      items.push({ kind: 'sym', badgeCls: 'badge-tag', label: m[0].trim().slice(0, 80), sub: '', line: i + 1, indent: 0 });
    }
  }
  return items;
}

export function openFileStructurePopup({ tab, onJump }) {
  closeIDEPopup();
  if (!tab || tab.isBinary) return;
  const allItems = extractFileStructure(tab.content, tab.ext);

  const bd = document.createElement('div');
  bd.id = 'ide-popup-backdrop';
  bd.className = 'ide-popup-backdrop';
  bd.innerHTML = `
    <div class="ide-popup-card">
      <div class="ide-popup-head">
        <span class="ide-popup-title">🌳 File Structure — ${escapeHTML(tab.name)} <span class="ide-popup-badge">${allItems.length}</span></span>
        <span class="ide-kbd">Ctrl+F12 · Enter · Esc</span>
      </div>
      <input class="ide-popup-input" id="ide-struct-filter" type="text" placeholder="Type to filter headings, anchors, landmarks, selectors…" autocomplete="off" />
      <div class="ide-popup-list" id="ide-struct-list"></div>
    </div>
  `;
  document.body.appendChild(bd);

  let filtered = allItems.slice();
  let idx = 0;

  const render = () => {
    const list = bd.querySelector('#ide-struct-list');
    if (!filtered.length) {
      list.innerHTML = `<div class="ide-popup-empty">No matching structural elements in ${escapeHTML(tab.name)}.</div>`;
      return;
    }
    if (idx >= filtered.length) idx = 0;
    list.innerHTML = filtered.map((it, i) => `
      <div class="ide-popup-item ${i === idx ? 'active' : ''}" data-idx="${i}" style="padding-left:${10 + Math.min(4, it.indent) * 14}px">
        <span class="ide-struct-badge ${it.badgeCls}">${escapeHTML(it.kind)}</span>
        <span class="ide-item-label">${escapeHTML(it.label)}</span>
        ${it.sub ? `<span class="ide-item-sub">${escapeHTML(it.sub)}</span>` : ''}
        <span class="ide-item-meta">Ln ${it.line}</span>
      </div>
    `).join('');
    list.querySelectorAll('.ide-popup-item').forEach((row) => {
      row.addEventListener('click', () => {
        const chosen = filtered[Number(row.dataset.idx)];
        closeIDEPopup();
        if (chosen && onJump) onJump(chosen.line);
      });
    });
    list.querySelector('.ide-popup-item.active')?.scrollIntoView({ block: 'nearest' });
  };

  render();
  const inp = bd.querySelector('#ide-struct-filter');
  inp.focus();
  inp.addEventListener('input', () => {
    const q = inp.value.trim();
    filtered = q
      ? allItems.map((it) => ({ it, s: fuzzyMatchScore(q, `${it.label} ${it.sub} ${it.kind}`) })).filter((x) => x.s > 0).sort((a, b) => b.s - a.s).map((x) => x.it)
      : allItems.slice();
    idx = 0;
    render();
  });
  inp.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.preventDefault(); closeIDEPopup(); }
    else if (e.key === 'ArrowDown' && filtered.length) { e.preventDefault(); idx = (idx + 1) % filtered.length; render(); }
    else if (e.key === 'ArrowUp' && filtered.length) { e.preventDefault(); idx = (idx - 1 + filtered.length) % filtered.length; render(); }
    else if (e.key === 'Enter' && filtered.length) {
      e.preventDefault();
      const chosen = filtered[idx];
      closeIDEPopup();
      if (chosen && onJump) onJump(chosen.line);
    }
  });
  bd.addEventListener('click', (e) => { if (e.target === bd) closeIDEPopup(); });
}

// --- 4. JetBrains / VS Code Sticky Scroll Scope Header ---
export function computeStickyScope(content, ext, topLine) {
  const e = (ext || '').toLowerCase();
  const lines = String(content || '').split('\n');
  const limit = Math.min(lines.length, Math.max(1, topLine));

  if (e === '.xhtml' || e === '.html' || e === '.htm' || e === '.xml' || e === '.docbook') {
    const stack = [];
    const tagRe = /<\/?([a-zA-Z0-9:_-]+)([^>]*)>/g;
    for (let i = 0; i < limit; i++) {
      const ln = lines[i];
      let m;
      tagRe.lastIndex = 0;
      while ((m = tagRe.exec(ln)) !== null) {
        const full = m[0];
        const tag = m[1].toLowerCase();
        const attrs = m[2] || '';
        if (full.startsWith('</')) {
          for (let s = stack.length - 1; s >= 0; s--) {
            if (stack[s].tag === tag) { stack.splice(s); break; }
          }
        } else if (!full.endsWith('/>') && !VOID_TAGS.has(tag) && !tag.startsWith('?') && !tag.startsWith('!')) {
          const idM = attrs.match(/\bid\s*=\s*["']([^"']+)["']/i);
          const clsM = attrs.match(/\bclass\s*=\s*["']([^"']+)["']/i);
          let label = `<${tag}>`;
          if (idM) label = `<${tag}#${idM[1]}>`;
          else if (clsM) label = `<${tag}.${clsM[1].trim().split(/\s+/)[0]}>`;
          stack.push({ tag, label, line: i + 1 });
        }
      }
    }
    return stack.filter((x) => x.tag !== 'html').slice(-5);
  }

  if (e === '.md' || e === '.markdown') {
    const stack = [];
    let inFence = false;
    for (let i = 0; i < limit; i++) {
      const ln = lines[i];
      if (/^\s*```/.test(ln)) { inFence = !inFence; continue; }
      if (inFence) continue;
      const hm = ln.match(/^(#{1,6})\s+(.+?)\s*#*$/);
      if (hm) {
        const lvl = hm[1].length;
        while (stack.length && stack[stack.length - 1].lvl >= lvl) stack.pop();
        stack.push({ lvl, label: `${hm[1]} ${hm[2].trim().slice(0, 42)}`, line: i + 1 });
      }
    }
    return stack.slice(-4);
  }

  if (e === '.css') {
    const stack = [];
    for (let i = 0; i < limit; i++) {
      const trimmed = lines[i].trim();
      const opens = (trimmed.match(/\{/g) || []).length;
      const closes = (trimmed.match(/\}/g) || []).length;
      if (opens > 0) {
        const before = trimmed.split('{')[0].trim() || 'rule';
        for (let k = 0; k < opens; k++) {
          stack.push({ label: before.slice(0, 48), line: i + 1 });
        }
      }
      for (let k = 0; k < closes; k++) stack.pop();
    }
    return stack.slice(-4);
  }

  return [];
}

// --- 5. JetBrains Structural Smart Selection Expand / Shrink ---
let smartSelStack = [];

export function resetSmartSelection() {
  smartSelStack = [];
}

function findEnclosingTagElement(text, selStart, selEnd) {
  // Scan backwards for an unclosed opening tag enclosing [selStart, selEnd], then find its matching closing tag.
  const tokenRe = /<(\/)?([a-zA-Z0-9:_-]+)(?:\s[^>]*)?(\/)?>/g;
  const stack = [];
  const pairs = [];
  let m;
  while ((m = tokenRe.exec(text)) !== null) {
    const isClose = Boolean(m[1]);
    const tag = m[2].toLowerCase();
    const isSelf = Boolean(m[3]) || VOID_TAGS.has(tag);
    if (isSelf) {
      pairs.push({ tag, openStart: m.index, openEnd: tokenRe.lastIndex, closeStart: tokenRe.lastIndex, closeEnd: tokenRe.lastIndex, self: true });
      continue;
    }
    if (!isClose) {
      stack.push({ tag, openStart: m.index, openEnd: tokenRe.lastIndex });
    } else {
      for (let i = stack.length - 1; i >= 0; i--) {
        if (stack[i].tag === tag) {
          const open = stack.splice(i, 1)[0];
          pairs.push({ tag, openStart: open.openStart, openEnd: open.openEnd, closeStart: m.index, closeEnd: tokenRe.lastIndex, self: false });
          break;
        }
      }
    }
  }
  // Return all enclosing ranges strictly larger than [selStart, selEnd], sorted smallest-first.
  const candidates = [];
  for (const p of pairs) {
    if (!p.self && p.openEnd <= selStart && selEnd <= p.closeStart) {
      if (p.openEnd < selStart || p.closeStart > selEnd) {
        candidates.push({ start: p.openEnd, end: p.closeStart, desc: `Inner <${p.tag}>` });
      }
    }
    if (p.openStart <= selStart && selEnd <= p.closeEnd) {
      if (p.openStart < selStart || p.closeEnd > selEnd) {
        candidates.push({ start: p.openStart, end: p.closeEnd, desc: `Element <${p.tag}>` });
      }
    }
  }
  candidates.sort((a, b) => (a.end - a.start) - (b.end - b.start));
  return candidates[0] || null;
}

export function expandSmartSelection(input, ext) {
  if (!input) return null;
  const text = input.value;
  const s = input.selectionStart || 0;
  const e = input.selectionEnd || 0;

  if (!smartSelStack.length || smartSelStack[smartSelStack.length - 1].start !== s || smartSelStack[smartSelStack.length - 1].end !== e) {
    smartSelStack = [{ start: s, end: e, desc: 'Cursor' }];
  }

  let next = null;

  // Step 1: Word under cursor
  if (s === e) {
    let ws = s, we = e;
    while (ws > 0 && /[\w\u00C0-\u024F\u0370-\u03FF\u0400-\u04FF'-]/.test(text[ws - 1])) ws--;
    while (we < text.length && /[\w\u00C0-\u024F\u0370-\u03FF\u0400-\u04FF'-]/.test(text[we])) we++;
    if (we > ws) next = { start: ws, end: we, desc: 'Word' };
  }

  // Step 2: Quoted string / attribute value on same line
  if (!next) {
    const lineStart = text.lastIndexOf('\n', Math.max(0, s - 1)) + 1;
    const rawLineEnd = text.indexOf('\n', e);
    const lineEnd = rawLineEnd === -1 ? text.length : rawLineEnd;
    for (const q of ['"', "'", '“']) {
      const closeQ = q === '“' ? '”' : q;
      const qs = text.lastIndexOf(q, Math.max(lineStart, s - 1));
      const qe = text.indexOf(closeQ, e);
      if (qs >= lineStart && qe !== -1 && qe < lineEnd) {
        if (qs + 1 < s || qe > e) {
          next = { start: qs + 1, end: qe, desc: 'Quoted text' };
          break;
        }
        if (qs < s || qe + 1 > e) {
          next = { start: qs, end: qe + 1, desc: 'Quoted string' };
          break;
        }
      }
    }
  }

  // Step 3: Enclosing XHTML/HTML/XML tag inner content -> full element -> parent element
  const extLow = (ext || '').toLowerCase();
  if (!next && (extLow === '.xhtml' || extLow === '.html' || extLow === '.htm' || extLow === '.xml' || extLow === '.svg' || extLow === '.docbook')) {
    next = findEnclosingTagElement(text, s, e);
  }

  // Step 4: Current line -> entire document
  if (!next) {
    const lineStart = text.lastIndexOf('\n', Math.max(0, s - 1)) + 1;
    const rawLineEnd = text.indexOf('\n', e);
    const lineEnd = rawLineEnd === -1 ? text.length : rawLineEnd;
    if (lineStart < s || lineEnd > e) {
      next = { start: lineStart, end: lineEnd, desc: 'Line' };
    } else if (s > 0 || e < text.length) {
      next = { start: 0, end: text.length, desc: 'Entire Document' };
    }
  }

  if (!next) return null;
  smartSelStack.push(next);
  input.focus();
  input.setSelectionRange(next.start, next.end);
  return next.desc;
}

export function shrinkSmartSelection(input) {
  if (!input || smartSelStack.length <= 1) return null;
  smartSelStack.pop();
  const prev = smartSelStack[smartSelStack.length - 1];
  input.focus();
  input.setSelectionRange(prev.start, prev.end);
  return prev.desc;
}

// --- 6. JetBrains Alt+Enter Context-Aware Intention Actions & Lightbulb ---
function hexToRgbHsl(hex) {
  let h = hex.replace('#', '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  if (h.length !== 6) return null;
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  const rn = r / 255, gn = g / 255, bn = b / 255;
  const max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn);
  let hh = 0, s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === rn) hh = (gn - bn) / d + (gn < bn ? 6 : 0);
    else if (max === gn) hh = (bn - rn) / d + 2;
    else hh = (rn - gn) / d + 4;
    hh *= 60;
  }
  return {
    rgb: `rgb(${r}, ${g}, ${b})`,
    hsl: `hsl(${Math.round(hh)}, ${Math.round(s * 100)}%, ${Math.round(l * 100)}%)`,
  };
}

function findImmediateEnclosingTag(text, pos) {
  const tokenRe = /<(\/)?([a-zA-Z0-9:_-]+)([^>]*?)(\/)?>/g;
  const stack = [];
  let best = null;
  let m;
  while ((m = tokenRe.exec(text)) !== null) {
    const isClose = Boolean(m[1]);
    const tag = m[2].toLowerCase();
    const attrs = m[3] || '';
    const isSelf = Boolean(m[4]) || VOID_TAGS.has(tag);
    if (isSelf) {
      if (m.index <= pos && pos <= tokenRe.lastIndex) {
        best = { tag, attrs, openStart: m.index, openEnd: tokenRe.lastIndex, closeStart: tokenRe.lastIndex, closeEnd: tokenRe.lastIndex, self: true };
      }
      continue;
    }
    if (!isClose) {
      stack.push({ tag, attrs, openStart: m.index, openEnd: tokenRe.lastIndex });
    } else {
      for (let i = stack.length - 1; i >= 0; i--) {
        if (stack[i].tag === tag) {
          const open = stack.splice(i, 1)[0];
          const cand = { ...open, closeStart: m.index, closeEnd: tokenRe.lastIndex, self: false };
          if (cand.openStart <= pos && pos <= cand.closeEnd) {
            if (!best || (cand.closeEnd - cand.openStart) < (best.closeEnd - best.openStart)) {
              best = cand;
            }
          }
          break;
        }
      }
    }
  }
  return best;
}

export function computeIntentionActions({ input, tab, cssSymbols, onCreateCSSStub, onJumpCSS, onExtractChapter, onToggleInlineStyles, onDropSnapshot, inlineStylesEnabled }) {
  if (!input || !tab || tab.isBinary) return [];
  const text = input.value;
  const s = input.selectionStart || 0;
  const e = input.selectionEnd || 0;
  const ext = (tab.ext || '').toLowerCase();
  const isMarkup = ext === '.xhtml' || ext === '.html' || ext === '.htm';
  const isCSS = ext === '.css';
  const actions = [];

  const lineStart = text.lastIndexOf('\n', Math.max(0, s - 1)) + 1;
  const rawLineEnd = text.indexOf('\n', s);
  const lineEnd = rawLineEnd === -1 ? text.length : rawLineEnd;
  const line = text.slice(lineStart, lineEnd);

  const applyEdit = (start, end, repl, cursorPos = null) => {
    replaceTextareaRange(input, start, end, repl, cursorPos ?? start, cursorPos ?? (start + repl.length));
    input.dispatchEvent(new Event('input'));
  };

  if (isMarkup) {
    // 1. Tag semantic conversions (<i> <-> <em>, <b> <-> <strong>, heading level, unwrap)
    const enc = findImmediateEnclosingTag(text, s);
    if (enc && !enc.self) {
      const swapTag = (newTag) => {
        const inner = text.slice(enc.openEnd, enc.closeStart);
        applyEdit(enc.openStart, enc.closeEnd, `<${newTag}${enc.attrs}>${inner}</${newTag}>`);
      };
      if (enc.tag === 'i') {
        actions.push({ icon: '✨', title: 'Convert <i>…</i> → semantic <em>…</em>', sub: 'EPUB 3 Accessibility / W3C best practice', run: () => swapTag('em') });
      } else if (enc.tag === 'em') {
        actions.push({ icon: '🔤', title: 'Convert <em>…</em> → visual <i>…</i>', sub: 'Foreign word, ship name, or typographic italic', run: () => swapTag('i') });
      } else if (enc.tag === 'b') {
        actions.push({ icon: '✨', title: 'Convert <b>…</b> → semantic <strong>…</strong>', sub: 'EPUB 3 Accessibility / screen-reader emphasis', run: () => swapTag('strong') });
      } else if (enc.tag === 'strong') {
        actions.push({ icon: '🔤', title: 'Convert <strong>…</strong> → visual <b>…</b>', sub: 'Stylistic bold without vocal emphasis', run: () => swapTag('b') });
      } else if (/^h([1-6])$/.test(enc.tag)) {
        const lvl = Number(enc.tag[1]);
        if (lvl < 6) actions.push({ icon: '↓', title: `Demote Heading <h${lvl}> → <h${lvl + 1}>`, sub: 'Adjust outline hierarchy', run: () => swapTag(`h${lvl + 1}`) });
        if (lvl > 1) actions.push({ icon: '↑', title: `Promote Heading <h${lvl}> → <h${lvl - 1}>`, sub: 'Adjust outline hierarchy', run: () => swapTag(`h${lvl - 1}`) });
      }
      if (!['html', 'head', 'body'].includes(enc.tag)) {
        actions.push({
          icon: '🧹',
          title: `Unwrap <${enc.tag}>…</${enc.tag}> (Keep Inner Text)`,
          sub: 'JetBrains Unwrap Tag',
          run: () => applyEdit(enc.openStart, enc.closeEnd, text.slice(enc.openEnd, enc.closeStart)),
        });
      }
    }

    // 2. Missing alt="" on <img> on current line
    const imgMatch = line.match(/<img\b(?![^>]*\balt\s*=)([^>]*?)(\/?)>/i);
    if (imgMatch) {
      actions.push({
        icon: '♿',
        title: 'Add alt="" attribute to <img>',
        sub: 'Fixes EPUBCheck / WCAG accessibility error',
        run: () => {
          const idx = line.indexOf(imgMatch[0]);
          const fixed = `<img alt=""${imgMatch[1]}${imgMatch[2]}>`;
          applyEdit(lineStart + idx, lineStart + idx + imgMatch[0].length, fixed, lineStart + idx + 10);
        },
      });
    }

    // 3. CSS class / id under cursor
    const col = s - lineStart;
    const attrRe = /\b(class|id)\s*=\s*(["'])([^"']*)\2/g;
    let am;
    while ((am = attrRe.exec(line)) !== null) {
      if (col >= am.index && col <= am.index + am[0].length) {
        const kind = am[1];
        const val = am[3].trim();
        const token = kind === 'id' ? val : (val.split(/\s+/)[0] || '');
        if (token) {
          const defs = (kind === 'id' ? cssSymbols?.ids?.[token] : cssSymbols?.classes?.[token]) || [];
          if (defs.length > 0 && onJumpCSS) {
            actions.push({ icon: '→', title: `Jump to CSS ${kind === 'id' ? '#' : '.'}${token} (${defs[0].file}:${defs[0].line})`, sub: 'Navigate to stylesheet definition', run: () => onJumpCSS(defs[0].file, defs[0].line) });
          } else if (onCreateCSSStub) {
            actions.push({ icon: '🎨', title: `Create ${kind === 'id' ? '#' : '.'}${token} { } in Stylesheet`, sub: 'Append CSS rule stub & jump to it', run: () => onCreateCSSStub(kind, token) });
          }
        }
      }
    }

    // 4. Forbidden HTML4 named entities on current line
    const foundEnt = Object.keys(EPUB3_ENTITY_MAP).filter((ent) => line.includes(ent));
    if (foundEnt.length) {
      actions.push({
        icon: '⚡',
        title: `Replace HTML4 entities (${foundEnt.slice(0, 3).join(', ')}) → EPUB 3 Unicode`,
        sub: 'Fixes RSC-005 undeclared entity errors',
        run: () => {
          let nextLine = line;
          for (const ent of foundEnt) nextLine = nextLine.split(ent).join(EPUB3_ENTITY_MAP[ent]);
          applyEdit(lineStart, lineEnd, nextLine);
        },
      });
    }

    // 5. Bare URL -> <a href="...">
    const urlM = line.match(/(^|[\s(])(https?:\/\/[^\s<>"')]+)/);
    if (urlM && !line.includes(`href="${urlM[2]}"`) && !line.includes(`href='${urlM[2]}'`)) {
      actions.push({
        icon: '🔗',
        title: `Wrap URL in <a href="…"> link`,
        sub: urlM[2].slice(0, 56),
        run: () => {
          const urlStart = lineStart + urlM.index + urlM[1].length;
          const u = urlM[2];
          applyEdit(urlStart, urlStart + u.length, `<a href="${u}">${u}</a>`);
        },
      });
    }

    // 6. Selection refactoring actions
    if (e > s) {
      const selText = text.slice(s, e);
      actions.push({ icon: 'I', title: 'Wrap Selection in <em>…</em> (Italic Emphasis)', sub: 'Semantic emphasis', run: () => applyEdit(s, e, `<em>${selText}</em>`) });
      actions.push({ icon: 'B', title: 'Wrap Selection in <strong>…</strong> (Bold)', sub: 'Strong importance', run: () => applyEdit(s, e, `<strong>${selText}</strong>`) });
      actions.push({ icon: '❝', title: 'Wrap Selection in <blockquote>…</blockquote>', sub: 'Block quotation', run: () => applyEdit(s, e, `<blockquote>\n\t<p>${selText}</p>\n</blockquote>`) });
      if (onExtractChapter && selText.length >= 20) {
        actions.push({ icon: '📄', title: 'Extract Selection → New XHTML Chapter File…', sub: 'JetBrains Extract Refactoring for Authors', run: () => onExtractChapter(selText, s, e) });
      }
    }
  }

  // 7. Typography smart quotes / em-dash / ellipsis on current line
  if (/--|(?<!\.)\.{3}(?!\.)|"[^"<>=]+"/.test(line) && (isMarkup || ext === '.md' || ext === '.txt')) {
    actions.push({
      icon: '✒',
      title: 'Polish Line Typography (— em-dash, … ellipsis, curly quotes)',
      sub: 'Apply typographic punctuation to current line',
      run: () => {
        // Avoid touching tag attributes by only replacing outside <...>
        const nextLine = line.replace(/(<[^>]+>)|([^<]+)/g, (m, tag, txt) => {
          if (tag) return tag;
          return txt
            .replace(/--/g, '—')
            .replace(/\.\.\./g, '…')
            .replace(/(^|[\s(\[—])"/g, '$1“')
            .replace(/"/g, '”')
            .replace(/(\w)'(\w)/g, '$1’$2');
        });
        applyEdit(lineStart, lineEnd, nextLine);
      },
    });
  }

  // 8. CSS Hex Colour Converter right at cursor
  if (isCSS) {
    const col = s - lineStart;
    const hexRe = /#[0-9a-fA-F]{3}(?:[0-9a-fA-F]{3})?\b/g;
    let hm;
    while ((hm = hexRe.exec(line)) !== null) {
      if (col >= hm.index && col <= hm.index + hm[0].length) {
        const conv = hexToRgbHsl(hm[0]);
        if (conv) {
          actions.push({
            icon: '🎨',
            title: `Convert ${hm[0]} → ${conv.rgb}`,
            sub: 'CSS colour format conversion',
            run: () => applyEdit(lineStart + hm.index, lineStart + hm.index + hm[0].length, conv.rgb),
          });
          actions.push({
            icon: '🎨',
            title: `Convert ${hm[0]} → ${conv.hsl}`,
            sub: 'CSS colour format conversion',
            run: () => applyEdit(lineStart + hm.index, lineStart + hm.index + hm[0].length, conv.hsl),
          });
        }
      }
    }
  }

  // Always offer quick IDE toggles & snapshot drop at the bottom of Alt+Enter
  if (isMarkup && onToggleInlineStyles) {
    actions.push({
      icon: 'Aa',
      title: `${inlineStylesEnabled ? 'Disable' : 'Enable'} Inline Bold/Italic Preview for <b>/<strong>/<i>/<em>`,
      sub: 'Toggle WYSIWYG bold & italic rendering in code editor',
      run: () => onToggleInlineStyles(),
    });
  }
  if (onDropSnapshot) {
    actions.push({
      icon: '🕒',
      title: 'Local History: Put Named Snapshot Label…',
      sub: 'Save a milestone revision in studio.db before major edits',
      run: () => onDropSnapshot(),
    });
  }

  return actions;
}

export function showIntentionMenu({ actions, anchorRect }) {
  closeIDEPopup();
  if (!actions || !actions.length) return;

  const menu = document.createElement('div');
  menu.id = 'ide-intention-menu';
  menu.className = 'ide-intention-menu';
  let idx = 0;

  const render = () => {
    menu.innerHTML = `
      <div class="ide-intention-head">💡 Intention Actions <span class="ide-kbd">Alt+Enter</span></div>
      <div class="ide-intention-list">
        ${actions.map((a, i) => `
          <div class="ide-intention-item ${i === idx ? 'active' : ''}" data-idx="${i}">
            <span class="ide-intention-ico">${escapeHTML(a.icon || '💡')}</span>
            <div class="ide-intention-txt">
              <div class="ide-intention-title">${escapeHTML(a.title)}</div>
              ${a.sub ? `<div class="ide-intention-sub">${escapeHTML(a.sub)}</div>` : ''}
            </div>
          </div>
        `).join('')}
      </div>
    `;
    menu.querySelectorAll('.ide-intention-item').forEach((row) => {
      row.addEventListener('mouseenter', () => {
        idx = Number(row.dataset.idx);
        menu.querySelectorAll('.ide-intention-item').forEach((r, ri) => r.classList.toggle('active', ri === idx));
      });
      row.addEventListener('mousedown', (ev) => {
        ev.preventDefault();
        const act = actions[Number(row.dataset.idx)];
        cleanup();
        if (act?.run) act.run();
      });
    });
  };

  render();
  document.body.appendChild(menu);

  const mw = Math.min(430, window.innerWidth - 20);
  const left = Math.max(12, Math.min(window.innerWidth - mw - 12, (anchorRect?.left || 160)));
  const top = Math.max(40, Math.min(window.innerHeight - 280, (anchorRect?.top || 160)));
  menu.style.left = `${left}px`;
  menu.style.top = `${top}px`;

  const onKey = (e) => {
    if (e.key === 'Escape') { e.preventDefault(); cleanup(); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); idx = (idx + 1) % actions.length; render(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); idx = (idx - 1 + actions.length) % actions.length; render(); }
    else if (e.key === 'Enter') {
      e.preventDefault();
      const act = actions[idx];
      cleanup();
      if (act?.run) act.run();
    }
  };
  const onDocClick = (e) => {
    if (!menu.contains(e.target)) cleanup();
  };
  const cleanup = () => {
    window.removeEventListener('keydown', onKey, true);
    document.removeEventListener('mousedown', onDocClick, true);
    menu.remove();
  };
  window.addEventListener('keydown', onKey, true);
  document.addEventListener('mousedown', onDocClick, true);
}

// --- 7. JetBrains Shift+Shift Search Everywhere ---
export function openSearchEverywhere({
  files = [],
  openTabs = [],
  cssSymbols = { classes: {}, ids: {} },
  commands = [],
  helpSections = [],
  onOpenFile,
  onOpenHelp,
}) {
  closeIDEPopup();

  // Build unified index lazily once when modal opens
  const fileItems = files.map((f) => ({
    tab: 'files',
    badge: 'FILE',
    iconHTML: getFileIconHTML(f.name, false),
    label: f.name,
    sub: f.path,
    run: () => onOpenFile(f.path),
  }));

  const headingItems = [];
  for (const t of openTabs) {
    if (!t.isBinary && (!t.kind || t.kind === 'file') && t.content) {
      const structs = extractFileStructure(t.content, t.ext);
      for (const st of structs) {
        headingItems.push({
          tab: 'headings',
          badge: st.kind,
          iconHTML: getFileIconHTML(t.name, false),
          label: st.label,
          sub: `${t.path}:${st.line}`,
          run: () => onOpenFile(t.path, st.line),
        });
      }
    }
  }

  const cssItems = [];
  for (const [cls, defs] of Object.entries(cssSymbols?.classes || {})) {
    const first = defs[0];
    cssItems.push({
      tab: 'css',
      badge: '.class',
      iconHTML: '<span class="ide-css-dot">.</span>',
      label: `.${cls}`,
      sub: first ? `${first.file}:${first.line}` : '',
      run: () => first && onOpenFile(first.file, first.line),
    });
  }
  for (const [id, defs] of Object.entries(cssSymbols?.ids || {})) {
    const first = defs[0];
    cssItems.push({
      tab: 'css',
      badge: '#id',
      iconHTML: '<span class="ide-css-dot">#</span>',
      label: `#${id}`,
      sub: first ? `${first.file}:${first.line}` : '',
      run: () => first && onOpenFile(first.file, first.line),
    });
  }

  const actionItems = commands.map((c) => ({
    tab: 'actions',
    badge: 'ACTION',
    iconHTML: '<span>⚡</span>',
    label: c.label,
    sub: c.kbd || '',
    run: c.run,
  }));

  const helpItems = (helpSections || []).map((h) => ({
    tab: 'help',
    badge: 'HELP',
    iconHTML: '<span>📖</span>',
    label: h.title,
    sub: `${h.group || 'Handbook'} · ${h.subtitle || ''}`.slice(0, 72),
    run: () => onOpenHelp && onOpenHelp(h.id),
  }));

  const tabs = [
    { id: 'all', label: 'All' },
    { id: 'files', label: `Files (${fileItems.length})` },
    { id: 'headings', label: `Headings (${headingItems.length})` },
    { id: 'css', label: `CSS (${cssItems.length})` },
    { id: 'actions', label: `Actions (${actionItems.length})` },
    { id: 'help', label: `Help (${helpItems.length})` },
  ];

  const allPool = [...fileItems, ...headingItems, ...cssItems, ...actionItems, ...helpItems];

  const bd = document.createElement('div');
  bd.id = 'ide-popup-backdrop';
  bd.className = 'ide-popup-backdrop';
  bd.innerHTML = `
    <div class="ide-popup-card ide-popup-wide">
      <div class="ide-se-tabs" id="ide-se-tabs">
        ${tabs.map((t, i) => `<button class="ide-se-tab ${i === 0 ? 'active' : ''}" data-tab="${t.id}">${escapeHTML(t.label)}</button>`).join('')}
        <span class="ide-kbd" style="margin-left:auto">Shift+Shift · Tab to Switch</span>
      </div>
      <input class="ide-popup-input" id="ide-se-input" type="text" placeholder="Search Everywhere — files, chapter headings, CSS .classes/#ids, actions, help docs…" autocomplete="off" />
      <div class="ide-popup-list" id="ide-se-list"></div>
    </div>
  `;
  document.body.appendChild(bd);

  let activeTab = 'all';
  let results = [];
  let idx = 0;

  const getPool = () => {
    if (activeTab === 'files') return fileItems;
    if (activeTab === 'headings') return headingItems;
    if (activeTab === 'css') return cssItems;
    if (activeTab === 'actions') return actionItems;
    if (activeTab === 'help') return helpItems;
    return allPool;
  };

  const render = () => {
    const q = bd.querySelector('#ide-se-input').value.trim();
    const pool = getPool();
    if (!q) {
      results = pool.slice(0, 40);
    } else {
      results = pool
        .map((it) => ({ it, s: fuzzyMatchScore(q, `${it.label} ${it.sub}`) }))
        .filter((x) => x.s > 0)
        .sort((a, b) => b.s - a.s)
        .slice(0, 45)
        .map((x) => x.it);
    }
    if (idx >= results.length) idx = 0;

    bd.querySelectorAll('.ide-se-tab').forEach((b) => b.classList.toggle('active', b.dataset.tab === activeTab));
    const list = bd.querySelector('#ide-se-list');
    if (!results.length) {
      list.innerHTML = `<div class="ide-popup-empty">No matches for "${escapeHTML(q)}" in ${escapeHTML(activeTab)}.</div>`;
      return;
    }
    list.innerHTML = results.map((it, i) => `
      <div class="ide-popup-item ${i === idx ? 'active' : ''}" data-idx="${i}">
        <span class="ide-item-ico">${it.iconHTML || ''}</span>
        <span class="ide-item-label">${escapeHTML(it.label)}</span>
        ${it.sub ? `<span class="ide-item-sub">${escapeHTML(it.sub)}</span>` : ''}
        <span class="ide-struct-badge badge-tag">${escapeHTML(it.badge)}</span>
      </div>
    `).join('');
    list.querySelectorAll('.ide-popup-item').forEach((row) => {
      row.addEventListener('click', () => {
        const chosen = results[Number(row.dataset.idx)];
        closeIDEPopup();
        if (chosen?.run) chosen.run();
      });
    });
    list.querySelector('.ide-popup-item.active')?.scrollIntoView({ block: 'nearest' });
  };

  render();
  const inp = bd.querySelector('#ide-se-input');
  inp.focus();

  bd.querySelectorAll('.ide-se-tab').forEach((b) => {
    b.addEventListener('click', () => {
      activeTab = b.dataset.tab;
      idx = 0;
      render();
      inp.focus();
    });
  });

  inp.addEventListener('input', () => { idx = 0; render(); });
  inp.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.preventDefault(); closeIDEPopup(); }
    else if (e.key === 'Tab') {
      e.preventDefault();
      const ti = tabs.findIndex((t) => t.id === activeTab);
      activeTab = tabs[(ti + (e.shiftKey ? -1 : 1) + tabs.length) % tabs.length].id;
      idx = 0;
      render();
    } else if (e.key === 'ArrowDown' && results.length) {
      e.preventDefault(); idx = (idx + 1) % results.length; render();
    } else if (e.key === 'ArrowUp' && results.length) {
      e.preventDefault(); idx = (idx - 1 + results.length) % results.length; render();
    } else if (e.key === 'Enter' && results.length) {
      e.preventDefault();
      const chosen = results[idx];
      closeIDEPopup();
      if (chosen?.run) chosen.run();
    }
  });
  bd.addEventListener('click', (e) => { if (e.target === bd) closeIDEPopup(); });
}

// --- 8. JetBrains Ctrl+E Recent Files Switcher ---
export function openRecentFilesPopup({ recentFiles, openTabs, activePath, onSelect }) {
  closeIDEPopup();
  const openMap = new Map((openTabs || []).map((t) => [t.path, t]));
  const items = (recentFiles || []).filter((r) => r && r.path).slice(0, 25);

  const bd = document.createElement('div');
  bd.id = 'ide-popup-backdrop';
  bd.className = 'ide-popup-backdrop';
  bd.innerHTML = `
    <div class="ide-popup-card">
      <div class="ide-popup-head">
        <span class="ide-popup-title">⏱ Recent Files <span class="ide-popup-badge">${items.length}</span></span>
        <span class="ide-kbd">Ctrl+E · Enter · Esc</span>
      </div>
      <input class="ide-popup-input" id="ide-recent-filter" type="text" placeholder="Filter recent files…" autocomplete="off" />
      <div class="ide-popup-list" id="ide-recent-list"></div>
    </div>
  `;
  document.body.appendChild(bd);

  let filtered = items.slice();
  // Default select the 2nd item (previous file!) when current file is at index 0, just like JetBrains Ctrl+E!
  let idx = filtered.length > 1 && filtered[0].path === activePath ? 1 : 0;

  const render = () => {
    const list = bd.querySelector('#ide-recent-list');
    if (!filtered.length) {
      list.innerHTML = `<div class="ide-popup-empty">No recent files yet. Open a chapter or stylesheet to build MRU history.</div>`;
      return;
    }
    if (idx >= filtered.length) idx = 0;
    list.innerHTML = filtered.map((r, i) => {
      const openTab = openMap.get(r.path);
      return `
        <div class="ide-popup-item ${i === idx ? 'active' : ''}" data-idx="${i}">
          <span class="ide-item-ico">${getFileIconHTML(r.name, false)}</span>
          <span class="ide-item-label">${escapeHTML(r.name)}${openTab?.dirty ? ' <span class="dirty-dot">●</span>' : ''}</span>
          <span class="ide-item-sub">${escapeHTML(r.path)}</span>
          <span class="ide-item-meta">${r.line ? `Ln ${r.line}` : (openTab ? 'Open' : '')}</span>
        </div>
      `;
    }).join('');
    list.querySelectorAll('.ide-popup-item').forEach((row) => {
      row.addEventListener('click', () => {
        const chosen = filtered[Number(row.dataset.idx)];
        closeIDEPopup();
        if (chosen && onSelect) onSelect(chosen.path, chosen.line || 0);
      });
    });
    list.querySelector('.ide-popup-item.active')?.scrollIntoView({ block: 'nearest' });
  };

  render();
  const inp = bd.querySelector('#ide-recent-filter');
  inp.focus();
  inp.addEventListener('input', () => {
    const q = inp.value.trim();
    filtered = q
      ? items.map((r) => ({ r, s: fuzzyMatchScore(q, `${r.name} ${r.path}`) })).filter((x) => x.s > 0).sort((a, b) => b.s - a.s).map((x) => x.r)
      : items.slice();
    idx = 0;
    render();
  });
  inp.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.preventDefault(); closeIDEPopup(); }
    else if (e.key === 'ArrowDown' && filtered.length) { e.preventDefault(); idx = (idx + 1) % filtered.length; render(); }
    else if (e.key === 'ArrowUp' && filtered.length) { e.preventDefault(); idx = (idx - 1 + filtered.length) % filtered.length; render(); }
    else if (e.key === 'Enter' && filtered.length) {
      e.preventDefault();
      const chosen = filtered[idx];
      closeIDEPopup();
      if (chosen && onSelect) onSelect(chosen.path, chosen.line || 0);
    }
  });
  bd.addEventListener('click', (e) => { if (e.target === bd) closeIDEPopup(); });
}

// --- 9. JetBrains Local History Timeline + Line Diff Modal ---
function computeLineDiff(oldText, newText) {
  const a = String(oldText || '').split('\n');
  const b = String(newText || '').split('\n');
  // Guard LCS memory for very large files by falling back to simple prefix/suffix diff
  if (a.length * b.length > 600000) {
    const out = [];
    const maxL = Math.max(a.length, b.length);
    for (let i = 0; i < maxL; i++) {
      if (a[i] === b[i]) {
        if (a[i] !== undefined) out.push({ type: 'eq', oldLn: i + 1, newLn: i + 1, text: a[i] });
      } else {
        if (a[i] !== undefined) out.push({ type: 'del', oldLn: i + 1, newLn: null, text: a[i] });
        if (b[i] !== undefined) out.push({ type: 'add', oldLn: null, newLn: i + 1, text: b[i] });
      }
    }
    return out;
  }

  const m = a.length, n = b.length;
  const dp = Array.from({ length: m + 1 }, () => new Uint16Array(n + 1));
  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const out = [];
  let i = 0, j = 0;
  while (i < m && j < n) {
    if (a[i] === b[j]) {
      out.push({ type: 'eq', oldLn: i + 1, newLn: j + 1, text: a[i] });
      i++; j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      out.push({ type: 'del', oldLn: i + 1, newLn: null, text: a[i] });
      i++;
    } else {
      out.push({ type: 'add', oldLn: null, newLn: j + 1, text: b[j] });
      j++;
    }
  }
  while (i < m) { out.push({ type: 'del', oldLn: i + 1, newLn: null, text: a[i] }); i++; }
  while (j < n) { out.push({ type: 'add', oldLn: null, newLn: j + 1, text: b[j] }); j++; }
  return out;
}

export async function openLocalHistoryModal({ tab, api, onRestore, toast }) {
  closeIDEPopup();
  if (!tab || tab.isBinary) { toast?.('Open a text file first to view Local History'); return; }

  let entries = [];
  try {
    entries = (await api.listFileHistory(tab.path)) || [];
  } catch (err) {
    toast?.(`Local History error: ${err}`);
    return;
  }

  const bd = document.createElement('div');
  bd.id = 'ide-popup-backdrop';
  bd.className = 'ide-popup-backdrop';
  bd.innerHTML = `
    <div class="ide-popup-card ide-lh-modal">
      <div class="ide-popup-head">
        <span class="ide-popup-title">🕒 Local History — ${escapeHTML(tab.name)} <span class="ide-popup-badge">${entries.length} snapshots</span></span>
        <div style="display:flex;gap:6px;align-items:center">
          <button class="btn btn-sm btn-primary" id="ide-lh-label">+ Put Named Label…</button>
          <button class="btn btn-sm" id="ide-lh-close">Close</button>
        </div>
      </div>
      <div class="ide-lh-body">
        <div class="ide-lh-list" id="ide-lh-list"></div>
        <div class="ide-lh-diff-pane">
          <div class="ide-lh-diff-bar" id="ide-lh-diff-bar">
            <span id="ide-lh-diff-meta">Select a snapshot on the left to compare against your current editor buffer.</span>
            <div style="display:flex;gap:6px">
              <button class="btn btn-sm" id="ide-lh-copy" disabled>📋 Copy</button>
              <button class="btn btn-sm btn-primary" id="ide-lh-restore" disabled>↩ Restore to Editor</button>
              <button class="btn btn-sm" id="ide-lh-del" disabled>🗑 Delete</button>
            </div>
          </div>
          <div class="ide-lh-diff-view" id="ide-lh-diff-view"></div>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(bd);

  let selectedSnap = null;

  const fmtTime = (iso) => {
    try { return new Date(iso).toLocaleString(); } catch { return iso || ''; }
  };

  const loadSnapshot = async (id) => {
    const view = bd.querySelector('#ide-lh-diff-view');
    const meta = bd.querySelector('#ide-lh-diff-meta');
    view.innerHTML = `<div class="ide-popup-empty">Loading snapshot…</div>`;
    try {
      const snap = await api.getFileHistorySnapshot(id);
      selectedSnap = snap;
      bd.querySelector('#ide-lh-copy').disabled = false;
      bd.querySelector('#ide-lh-restore').disabled = false;
      bd.querySelector('#ide-lh-del').disabled = false;

      const diff = computeLineDiff(snap.content, tab.content);
      const added = diff.filter((d) => d.type === 'add').length;
      const removed = diff.filter((d) => d.type === 'del').length;
      meta.innerHTML = `<strong>${escapeHTML(snap.label)}</strong> · ${escapeHTML(fmtTime(snap.createdAt))} · <span class="lh-stat-del">−${removed}</span> <span class="lh-stat-add">+${added}</span> vs. current editor`;

      if (added === 0 && removed === 0) {
        view.innerHTML = `<div class="ide-popup-empty">Snapshot is 100% identical to your current editor buffer (${snap.lineCount} lines).</div>`;
      } else {
        view.innerHTML = diff.map((row) => {
          const sign = row.type === 'add' ? '+' : row.type === 'del' ? '−' : ' ';
          return `<div class="lh-diff-row lh-diff-${row.type}"><span class="lh-ln">${row.oldLn ?? ''}</span><span class="lh-ln">${row.newLn ?? ''}</span><span class="lh-sign">${sign}</span><span class="lh-code">${escapeHTML(row.text)}</span></div>`;
        }).join('');
      }
    } catch (err) {
      view.innerHTML = `<div class="ide-popup-empty">Failed to load snapshot: ${escapeHTML(String(err))}</div>`;
    }
  };

  const renderList = () => {
    const list = bd.querySelector('#ide-lh-list');
    if (!entries.length) {
      list.innerHTML = `<div class="ide-popup-empty">No Local History snapshots yet.<br/><br/>Snapshots are automatically recorded in SQLite every time you save, or click <strong>+ Put Named Label…</strong> now.</div>`;
      return;
    }
    list.innerHTML = entries.map((e, i) => `
      <div class="ide-lh-item ${selectedSnap?.id === e.id ? 'active' : ''}" data-id="${e.id}" data-idx="${i}">
        <div class="ide-lh-item-top">
          <span class="ide-lh-badge ${e.label !== 'Saved' && e.label !== 'Before Edit' ? 'ide-lh-badge-custom' : ''}">${escapeHTML(e.label)}</span>
          <span class="ide-item-meta">${e.lineCount} ln</span>
        </div>
        <div class="ide-lh-item-time">${escapeHTML(fmtTime(e.createdAt))}</div>
      </div>
    `).join('');
    list.querySelectorAll('.ide-lh-item').forEach((row) => {
      row.addEventListener('click', () => {
        list.querySelectorAll('.ide-lh-item').forEach((r) => r.classList.remove('active'));
        row.classList.add('active');
        loadSnapshot(Number(row.dataset.id));
      });
    });
  };

  renderList();
  if (entries.length) {
    bd.querySelector('.ide-lh-item')?.classList.add('active');
    loadSnapshot(entries[0].id);
  }

  bd.querySelector('#ide-lh-label')?.addEventListener('click', async () => {
    const lbl = window.prompt('Local History Label name (e.g. "Before Chapter 4 Rewrite"):', 'Milestone');
    if (!lbl || !lbl.trim()) return;
    try {
      await api.createManualFileSnapshot(tab.path, lbl.trim(), tab.content);
      entries = (await api.listFileHistory(tab.path)) || [];
      renderList();
      if (entries.length) loadSnapshot(entries[0].id);
      toast?.(`Local History label "${lbl.trim()}" saved`);
    } catch (err) {
      toast?.(`Snapshot failed: ${err}`);
    }
  });

  bd.querySelector('#ide-lh-copy')?.addEventListener('click', () => {
    if (!selectedSnap) return;
    navigator.clipboard?.writeText(selectedSnap.content).catch(() => {});
    toast?.('Snapshot content copied to clipboard');
  });

  bd.querySelector('#ide-lh-restore')?.addEventListener('click', () => {
    if (!selectedSnap) return;
    if (!window.confirm(`Restore "${selectedSnap.label}" (${fmtTime(selectedSnap.createdAt)}) into the editor? You can undo with Ctrl+Z.`)) return;
    const restored = selectedSnap.content;
    closeIDEPopup();
    onRestore?.(restored, selectedSnap.label);
  });

  bd.querySelector('#ide-lh-del')?.addEventListener('click', async () => {
    if (!selectedSnap) return;
    await api.deleteFileHistorySnapshot(selectedSnap.id);
    selectedSnap = null;
    entries = (await api.listFileHistory(tab.path)) || [];
    renderList();
    bd.querySelector('#ide-lh-diff-view').innerHTML = '';
    bd.querySelector('#ide-lh-diff-meta').textContent = 'Snapshot deleted.';
    bd.querySelector('#ide-lh-copy').disabled = true;
    bd.querySelector('#ide-lh-restore').disabled = true;
    bd.querySelector('#ide-lh-del').disabled = true;
  });

  bd.querySelector('#ide-lh-close')?.addEventListener('click', closeIDEPopup);
  bd.addEventListener('click', (e) => { if (e.target === bd) closeIDEPopup(); });
}
