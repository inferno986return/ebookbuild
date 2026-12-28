// Best-of VS Code + Notepad++ + Sublime + UltraEdit Find & Replace Engine
// Supports Normal, Extended (\n \r \t \\), and Go RE2 Regex modes, Preserve Case (AB),
// Selection Scope, File Glob Include/Exclude, Search History, and Live Match Highlighting.

const HISTORY_MAX = 20;

export function loadFindHistory(key) {
  try {
    const raw = localStorage.getItem(`ebs.hist.${key}`);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (_) {
    return [];
  }
}

export function pushFindHistory(key, value) {
  if (!value) return;
  try {
    const list = loadFindHistory(key).filter((x) => x !== value);
    list.unshift(value);
    localStorage.setItem(`ebs.hist.${key}`, JSON.stringify(list.slice(0, HISTORY_MAX)));
  } catch (_) {}
}

// Notepad++ Extended Search Mode: unescapes \n, \r, \t, \\, \0 without needing regex syntax.
export function unescapeExtended(str) {
  let out = '';
  const s = String(str || '');
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '\\' && i + 1 < s.length) {
      const n = s[i + 1];
      if (n === 'n') { out += '\n'; i++; continue; }
      if (n === 'r') { out += '\r'; i++; continue; }
      if (n === 't') { out += '\t'; i++; continue; }
      if (n === '\\') { out += '\\'; i++; continue; }
      if (n === '0') { out += '\0'; i++; continue; }
    }
    out += s[i];
  }
  return out;
}

// Converts raw UI pattern + replacement according to search mode ('normal' | 'extended' | 'regex').
export function prepareFindArgs(rawPattern, rawReplacement, mode = 'normal') {
  if (mode === 'extended') {
    return {
      pattern: unescapeExtended(rawPattern),
      replacement: unescapeExtended(rawReplacement),
      literal: true,
    };
  }
  if (mode === 'regex') {
    return {
      pattern: rawPattern,
      replacement: rawReplacement,
      literal: false,
    };
  }
  return {
    pattern: rawPattern,
    replacement: rawReplacement,
    literal: true,
  };
}

// VS Code "Preserve Case" (AB): adapts replacement casing to match each found occurrence.
export function applyPreserveCase(matched, replacement) {
  if (!matched || !replacement) return replacement;
  const letters = matched.replace(/[^A-Za-zÀ-ÖØ-öø-ÿĈĉĜĝĤĥĴĵŜŝŬŭ]/g, '');
  if (!letters) return replacement;
  if (letters === letters.toUpperCase() && letters !== letters.toLowerCase()) {
    return replacement.toUpperCase();
  }
  if (letters === letters.toLowerCase()) {
    return replacement.toLowerCase();
  }
  // Title Case (e.g. "Color" -> "Colour" or "First Word" -> "Second Word")
  const first = matched[0];
  if (first === first.toUpperCase() && first !== first.toLowerCase()) {
    if (matched.includes(' ')) {
      return replacement.replace(/\b(\p{L})(\p{L}*)/gu, (_, a, b) => a.toUpperCase() + b.toLowerCase());
    }
    return replacement[0].toUpperCase() + replacement.slice(1).toLowerCase();
  }
  return replacement;
}

// VS Code Files to Include / Exclude glob matcher (comma-separated globs like "*.xhtml, OEBPS/styles/*").
function globToRegex(glob) {
  const g = glob.trim().replace(/\\/g, '/');
  if (!g) return null;
  const escaped = g
    .replace(/[.+^${}()|[\]\\]/g, '\\$&')
    .replace(/\*\*/g, '::DBLSTAR::')
    .replace(/\*/g, '[^/]*')
    .replace(/\?/g, '[^/]')
    .replace(/::DBLSTAR::/g, '.*');
  // Match either full path or basename if glob has no slash
  const prefix = g.includes('/') ? '^' : '(?:^|/)';
  return new RegExp(`${prefix}${escaped}$`, 'i');
}

export function matchesFileGlobs(relPath, includeStr = '', excludeStr = '') {
  const norm = String(relPath || '').replace(/\\/g, '/');
  const incParts = String(includeStr || '').split(',').map((s) => s.trim()).filter(Boolean);
  const excParts = String(excludeStr || '').split(',').map((s) => s.trim()).filter(Boolean);

  if (incParts.length) {
    const ok = incParts.some((g) => {
      const re = globToRegex(g);
      return re ? re.test(norm) : false;
    });
    if (!ok) return false;
  }
  if (excParts.length) {
    const blocked = excParts.some((g) => {
      const re = globToRegex(g);
      return re ? re.test(norm) : false;
    });
    if (blocked) return false;
  }
  return true;
}

// Converts UTF-8 byte offsets from Go's regex engine into JS UTF-16 code unit indices cleanly
// (handles Unicode characters like —, “, ”, ĉ, πνεῦμα without drift!).
export function utf8ByteToUTF16IndexMap(str) {
  // Fast path: pure ASCII
  let ascii = true;
  for (let i = 0; i < str.length; i++) {
    if (str.charCodeAt(i) >= 128) { ascii = false; break; }
  }
  if (ascii) return null;
  const encoder = new TextEncoder();
  const map = new Map();
  let byteOff = 0;
  for (let i = 0; i < str.length; ) {
    map.set(byteOff, i);
    const cp = str.codePointAt(i);
    const step = cp > 0xFFFF ? 2 : 1;
    byteOff += encoder.encode(str.slice(i, i + step)).length;
    i += step;
  }
  map.set(byteOff, str.length);
  return map;
}

export function normalizeGoMatchesToUTF16(text, goMatches) {
  if (!goMatches || !goMatches.length) return [];
  const byteMap = utf8ByteToUTF16IndexMap(text);
  if (!byteMap) return goMatches;
  return goMatches.map((m) => ({
    ...m,
    start: byteMap.get(m.start) ?? m.start,
    end: byteMap.get(m.end) ?? m.end,
  }));
}

// Overlays <mark class="find-hit"> / <mark class="find-hit-cur"> onto syntax-highlighted HTML
// by walking text characters while skipping HTML tags & entities so syntax colours stay intact!
export function overlayFindHighlightsHTML(highlightedHTML, matches, activeIdx) {
  if (!highlightedHTML || !matches || !matches.length) return highlightedHTML;

  // Cap live DOM marks to 1,500 hits for instant 60fps typing on huge chapters
  const capped = matches.length > 1500 ? matches.slice(0, 1500) : matches;
  let mPtr = 0;
  let plainPos = 0;
  let out = '';
  let inMark = false;
  let i = 0;
  const len = highlightedHTML.length;

  const closeMark = () => {
    if (inMark) {
      out += '</mark>';
      inMark = false;
    }
  };
  const openMark = (isCur) => {
    if (!inMark) {
      out += isCur ? '<mark class="find-hit find-hit-cur">' : '<mark class="find-hit">';
      inMark = true;
    }
  };

  while (i < len) {
    if (highlightedHTML[i] === '<') {
      const closeIdx = highlightedHTML.indexOf('>', i);
      if (closeIdx !== -1) {
        const wasIn = inMark;
        const wasCur = wasIn && mPtr < capped.length && mPtr === activeIdx;
        closeMark();
        out += highlightedHTML.slice(i, closeIdx + 1);
        i = closeIdx + 1;
        if (wasIn && mPtr < capped.length && plainPos < capped[mPtr].end) {
          openMark(wasCur);
        }
        continue;
      }
    }

    // Advance past matches already ended
    while (mPtr < capped.length && plainPos >= capped[mPtr].end) {
      closeMark();
      mPtr++;
    }

    // Read one rendered plain-text unit (either an HTML entity like &lt; or a single char)
    let token = highlightedHTML[i];
    let step = 1;
    if (highlightedHTML[i] === '&') {
      const semi = highlightedHTML.indexOf(';', i);
      if (semi !== -1 && semi - i <= 10) {
        token = highlightedHTML.slice(i, semi + 1);
        step = semi - i + 1;
      }
    }

    if (mPtr < capped.length && plainPos >= capped[mPtr].start && plainPos < capped[mPtr].end) {
      openMark(mPtr === activeIdx);
    } else {
      closeMark();
    }

    out += token;
    plainPos++;
    i += step;

    if (mPtr < capped.length && plainPos >= capped[mPtr].end) {
      closeMark();
      mPtr++;
    }
  }
  closeMark();
  return out;
}

// =============================================================================
// Preview / Reader In-Document Find Bar (Ctrl+F / Cmd+F inside XHTML & Markdown Previewers)
// =============================================================================
export function attachPreviewFindController({ hostEl, getDoc, toggleBtn = null }) {
  if (!hostEl) return null;
  let bar = hostEl.querySelector('.preview-find-bar');
  if (!bar) {
    bar = document.createElement('div');
    bar.className = 'preview-find-bar hidden';
    bar.innerHTML = `
      <input type="text" class="pf-input" placeholder="Find in preview…" spellcheck="false" />
      <button type="button" class="fw-toggle pf-case" title="Match Case">Aa</button>
      <span class="fw-count pf-count">0/0</span>
      <button type="button" class="fw-btn pf-prev" title="Previous Match (Shift+Enter)">↑</button>
      <button type="button" class="fw-btn pf-next" title="Next Match (Enter)">↓</button>
      <button type="button" class="fw-btn pf-close" title="Close (Esc)">×</button>
    `;
    hostEl.appendChild(bar);
  }

  const input = bar.querySelector('.pf-input');
  const caseBtn = bar.querySelector('.pf-case');
  const countEl = bar.querySelector('.pf-count');
  let marks = [];
  let curIdx = -1;

  const ensureStyle = (doc) => {
    if (!doc || !doc.head || doc.getElementById('studio-preview-find-css')) return;
    const st = doc.createElement('style');
    st.id = 'studio-preview-find-css';
    st.textContent = `
      mark.studio-prev-hit { background: rgba(250, 204, 21, 0.45) !important; color: #111 !important; border-radius: 2px; padding: 0 1px; }
      mark.studio-prev-hit-cur { background: #f97316 !important; color: #fff !important; outline: 2px solid #fb923c; }
    `;
    doc.head.appendChild(st);
  };

  const clearHighlights = () => {
    const doc = getDoc();
    if (doc && doc.body) {
      doc.body.querySelectorAll('mark.studio-prev-hit').forEach((m) => {
        const p = m.parentNode;
        if (!p) return;
        while (m.firstChild) p.insertBefore(m.firstChild, m);
        p.removeChild(m);
        p.normalize();
      });
    }
    marks = [];
    curIdx = -1;
    countEl.textContent = '0/0';
  };

  const jump = (dir) => {
    if (!marks.length) return;
    if (curIdx >= 0 && marks[curIdx]) marks[curIdx].classList.remove('studio-prev-hit-cur');
    curIdx = (curIdx + dir + marks.length) % marks.length;
    const el = marks[curIdx];
    if (el) {
      el.classList.add('studio-prev-hit-cur');
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    countEl.textContent = `${curIdx + 1}/${marks.length}`;
  };

  const run = (autoJump = true) => {
    clearHighlights();
    const q = input.value;
    if (!q) return;
    const doc = getDoc();
    if (!doc || !doc.body) return;
    ensureStyle(doc);

    const caseSens = caseBtn.classList.contains('active');
    const needle = caseSens ? q : q.toLowerCase();
    const walker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT);
    const nodes = [];
    let n;
    while ((n = walker.nextNode())) {
      if (!n.nodeValue || !n.parentElement || n.parentElement.closest('script, style, mark.studio-prev-hit')) continue;
      const hay = caseSens ? n.nodeValue : n.nodeValue.toLowerCase();
      if (hay.includes(needle)) nodes.push(n);
    }

    for (const textNode of nodes) {
      let cur = textNode;
      while (cur && cur.nodeValue) {
        const hay = caseSens ? cur.nodeValue : cur.nodeValue.toLowerCase();
        const at = hay.indexOf(needle);
        if (at === -1) break;
        const matchNode = cur.splitText(at);
        const afterNode = matchNode.splitText(q.length);
        const mk = doc.createElement('mark');
        mk.className = 'studio-prev-hit';
        matchNode.parentNode.insertBefore(mk, matchNode);
        mk.appendChild(matchNode);
        marks.push(mk);
        cur = afterNode;
        if (marks.length >= 1500) break;
      }
      if (marks.length >= 1500) break;
    }

    if (marks.length && autoJump) {
      curIdx = -1;
      jump(1);
    } else {
      countEl.textContent = `0/0`;
    }
  };

  const open = (seed = '') => {
    bar.classList.remove('hidden');
    if (seed && !seed.includes('\n') && seed.length < 80) {
      input.value = seed;
    }
    input.focus();
    input.select();
    run(true);
  };

  const close = () => {
    clearHighlights();
    bar.classList.add('hidden');
  };

  if (!bar.dataset.bound) {
    bar.dataset.bound = '1';
    input.addEventListener('input', () => run(true));
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); jump(e.shiftKey ? -1 : 1); }
      else if (e.key === 'Escape') { e.preventDefault(); close(); }
    });
    caseBtn.addEventListener('click', () => { caseBtn.classList.toggle('active'); run(true); });
    bar.querySelector('.pf-prev').addEventListener('click', () => jump(-1));
    bar.querySelector('.pf-next').addEventListener('click', () => jump(1));
    bar.querySelector('.pf-close').addEventListener('click', close);
  }
  if (toggleBtn && !toggleBtn.dataset.pfBound) {
    toggleBtn.dataset.pfBound = '1';
    toggleBtn.addEventListener('click', () => {
      if (bar.classList.contains('hidden')) open('');
      else close();
    });
  }

  // Bind Ctrl+F / Cmd+F directly inside the preview iframe Document so hotkeys work seamlessly!
  const bindDocHotkey = (doc) => {
    if (!doc || doc._studioFindBound) return;
    doc._studioFindBound = true;
    doc.addEventListener('keydown', (e) => {
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        e.stopPropagation();
        const sel = doc.getSelection ? doc.getSelection().toString().trim() : '';
        open(sel);
      } else if (e.key === 'Escape' && !bar.classList.contains('hidden')) {
        e.preventDefault();
        close();
      } else if (e.key === 'F3' && !bar.classList.contains('hidden')) {
        e.preventDefault();
        jump(e.shiftKey ? -1 : 1);
      }
    }, true);
    if (!bar.classList.contains('hidden') && input.value) {
      run(false);
    }
  };

  return { open, close, run, bindDocHotkey, isOpen: () => !bar.classList.contains('hidden') };
}
