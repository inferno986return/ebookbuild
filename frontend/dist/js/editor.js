// Lightweight zero-dependency syntax highlighter (XHTML, CSS, JSON, Markdown, JS,
// Python, Perl, Visual Basic for Applications, Batch .cmd/.bat) + Markdown live preview renderer.

export function escapeHTML(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

// Click-to-type inline numeric badge for Font Size (px/pt) and Zoom (%) across all Readers & Previewers.
export function bindInlineNumericBadge(btn, { getValue, min = 8, max = 400, step = 1, suffix = '', defaultValue = null, onApply }) {
  if (!btn || btn.dataset.inlineNumBound === '1') return;
  btn.dataset.inlineNumBound = '1';
  btn.title = (btn.title ? `${btn.title} · ` : '') + 'Click to type exact value (Enter to apply' + (defaultValue !== null ? `, double-click resets to ${defaultValue}${suffix}` : '') + ')';

  let dblTimer = null;
  btn.addEventListener('dblclick', (e) => {
    if (defaultValue === null) return;
    e.preventDefault();
    e.stopPropagation();
    clearTimeout(dblTimer);
    onApply?.(defaultValue);
  });

  btn.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (btn.querySelector('input.inline-num-input')) return;
    clearTimeout(dblTimer);
    dblTimer = setTimeout(() => {
      const cur = Number(getValue?.()) || min;
      const inp = document.createElement('input');
      inp.type = 'number';
      inp.className = 'inline-num-input';
      inp.min = String(min);
      inp.max = String(max);
      inp.step = String(step);
      inp.value = String(cur);
      inp.style.cssText = 'width:48px;background:var(--bg-input);color:var(--fg-strong);border:1px solid var(--accent);border-radius:3px;padding:0 3px;font-size:11px;text-align:center;outline:none;';

      const origText = btn.textContent;
      btn.textContent = '';
      btn.appendChild(inp);
      inp.focus();
      inp.select();

      let done = false;
      const finish = (commit) => {
        if (done) return;
        done = true;
        const parsed = parseFloat(inp.value);
        inp.remove();
        if (commit && Number.isFinite(parsed)) {
          const clamped = Math.min(max, Math.max(min, step >= 1 ? Math.round(parsed) : Math.round(parsed * 10) / 10));
          btn.textContent = `${clamped}${suffix}`;
          onApply?.(clamped);
        } else {
          btn.textContent = origText;
        }
      };

      inp.addEventListener('keydown', (ke) => {
        if (ke.key === 'Enter') { ke.preventDefault(); ke.stopPropagation(); finish(true); }
        else if (ke.key === 'Escape') { ke.preventDefault(); ke.stopPropagation(); finish(false); }
      });
      inp.addEventListener('click', (ce) => ce.stopPropagation());
      inp.addEventListener('blur', () => finish(true));
    }, defaultValue !== null ? 160 : 0);
  });
}

export function detectLanguageLabel(ext) {
  switch ((ext || '').toLowerCase()) {
    case '.xhtml': return 'XHTML';
    case '.html':
    case '.htm': return 'HTML';
    case '.xml':
    case '.opf':
    case '.ncx':
    case '.smil':
    case '.pls':
    case '.ttml':
    case '.docbook': return 'XML / EPUB';
    case '.vtt': return 'WebVTT';
    case '.svg': return 'SVG';
    case '.css': return 'CSS';
    case '.json':
    case '.jsonc':
    case '.bibis': return 'JSON / Bibis-Go';
    case '.rtf': return 'RTF (Rich Text)';
    case '.md':
    case '.markdown': return 'Markdown';
    case '.js':
    case '.mjs':
    case '.cjs': return 'JavaScript';
    case '.php':
    case '.phtml': return 'PHP / WordPress';
    case '.tex':
    case '.latex':
    case '.ltx':
    case '.sty':
    case '.cls':
    case '.bib': return 'LaTeX';
    case '.lyx': return 'LyX';
    case '.ly':
    case '.ily': return 'LilyPond';
    case '.nfo':
    case '.diz': return 'NFO / ASCII Art';
    case '.go': return 'Go';
    case '.v':
    case '.vsh':
    case '.vv': return 'V';
    case '.py':
    case '.pyw': return 'Python';
    case '.pl':
    case '.pm':
    case '.t':
    case '.pod': return 'Perl';
    case '.vba':
    case '.bas':
    case '.cls':
    case '.frm':
    case '.vbs': return 'VBA';
    case '.cmd':
    case '.bat': return 'Batch (.cmd)';
    case '.sh':
    case '.bash': return 'Bash';
    default: return 'Plain Text';
  }
}

// Helper: tokenizes comments/strings into placeholders so keyword/number regexes never corrupt HTML spans.
function maskTokens(src, regexes) {
  const stash = [];
  let out = src;
  for (const { re, cls } of regexes) {
    out = out.replace(re, (m) => {
      const idx = stash.length;
      stash.push(`<span class="${cls}">${m}</span>`);
      return `\u0000TOK${idx}\u0000`;
    });
  }
  return {
    text: out,
    restore: (s) => s.replace(/\u0000TOK(\d+)\u0000/g, (_, i) => stash[Number(i)]),
  };
}

function highlightHTMLInlineRichText(safe, checkCSS, defClasses, defIDs, enableInlineStyles) {
  // Single-pass HTML/XML tokenizer so comments, tags, attributes, CSS symbols, and
  // optional inline <b>/<strong> bold & <i>/<em> italic text never collide or corrupt spans.
  const tokenRe = /(&lt;!--[\s\S]*?--&gt;)|(&lt;\/?[a-zA-Z0-9:_-]+)([\s\S]*?)(\/?&gt;)/g;
  let out = '';
  let lastIdx = 0;
  let boldDepth = 0;
  let italicDepth = 0;

  const highlightEntitiesAndURLs = (s) => {
    const entityRe = /&amp;([a-zA-Z][a-zA-Z0-9]{1,31}|#[0-9]{1,7}|#x[0-9a-fA-F]{1,6});/g;
    const urlRe = /(https?:\/\/[^\s"'<>()]+?)(?=[.,;:!?)]*(?:\s|&lt;|&gt;|&quot;|"|'|$))/g;
    // Highlight URLs and entities in a single non-overlapping pass so entity spans NEVER get injected inside data-url attributes!
    let res = '';
    let pos = 0;
    let m;
    while ((m = urlRe.exec(s)) !== null) {
      if (m.index > pos) {
        res += s.slice(pos, m.index).replace(entityRe, (full) => `<span class="syn-entity">${full}</span>`);
      }
      const u = m[1];
      const safeDataUrl = u.replace(/&amp;/g, '&').replace(/"/g, '&quot;');
      const innerU = u.replace(entityRe, (full) => `<span class="syn-entity">${full}</span>`);
      res += `<span class="syn-url" data-url="${safeDataUrl}">${innerU}</span>`;
      pos = m.index + u.length;
    }
    if (pos < s.length) {
      res += s.slice(pos).replace(entityRe, (full) => `<span class="syn-entity">${full}</span>`);
    }
    return res;
  };
  const highlightEntities = highlightEntitiesAndURLs;

  const emitText = (chunk) => {
    if (!chunk) return;
    if (!enableInlineStyles || (boldDepth <= 0 && italicDepth <= 0)) {
      out += highlightEntities(chunk);
      return;
    }
    const cls = boldDepth > 0 && italicDepth > 0
      ? 'syn-inline-bold syn-inline-italic'
      : boldDepth > 0
        ? 'syn-inline-bold'
        : 'syn-inline-italic';
    // Split on newlines so each line's span stays self-contained for whitespace/indent decorators.
    const parts = chunk.split('\n');
    out += parts.map((p) => (p ? `<span class="${cls}">${highlightEntities(p)}</span>` : '')).join('\n');
  };

  let m;
  while ((m = tokenRe.exec(safe)) !== null) {
    if (m.index > lastIdx) {
      emitText(safe.slice(lastIdx, m.index));
    }
    if (m[1]) {
      // Better Comments colour-coding inside XHTML comments (TODO / FIXME / ! / ? / NOTE / EDITORIAL)
      const cText = m[1];
      let cCls = 'syn-comment';
      if (/&lt;!--\s*(?:FIXME|XXX|!)\b/i.test(cText)) cCls = 'syn-comment syn-comment-alert';
      else if (/&lt;!--\s*(?:TODO|CHECK)\b/i.test(cText)) cCls = 'syn-comment syn-comment-todo';
      else if (/&lt;!--\s*(?:NOTE|EDITORIAL)\b/i.test(cText)) cCls = 'syn-comment syn-comment-note';
      else if (/&lt;!--\s*\?/.test(cText)) cCls = 'syn-comment syn-comment-query';
      out += `<span class="${cCls}">${highlightEntities(cText)}</span>`;
    } else {
      const open = m[2];
      const attrs = m[3] || '';
      const close = m[4];
      const isClosing = open.startsWith('&lt;/');
      const isSelfClosing = close.startsWith('/');
      const tagName = open.replace(/^&lt;\/?/, '').toLowerCase();

      const hiAttrs = attrs.replace(/([a-zA-Z0-9:_-]+)(=)(&quot;[^&]*&quot;|"[^"]*"|'[^']*')/g,
        (am, attrName, eq, rawVal) => {
          if (checkCSS && (attrName === 'class' || attrName === 'id')) {
            const q = rawVal[0];
            const inner = rawVal.slice(1, -1);
            if (attrName === 'class') {
              const marked = inner.replace(/[A-Za-z_-][A-Za-z0-9_-]*/g, (tok) => (
                Object.prototype.hasOwnProperty.call(defClasses, tok)
                  ? `<span class="syn-css-ok" data-css-kind="class" data-css-name="${tok}">${tok}</span>`
                  : `<span class="syn-css-undef" data-css-kind="class" data-css-name="${tok}">${tok}</span>`
              ));
              return `<span class="syn-attr">${attrName}</span>${eq}<span class="syn-string">${q}${marked}${q}</span>`;
            }
            const trimmedId = inner.trim();
            if (trimmedId) {
              const ok = Object.prototype.hasOwnProperty.call(defIDs, trimmedId);
              const cls = ok ? 'syn-css-ok' : 'syn-css-id-undef';
              return `<span class="syn-attr">${attrName}</span>${eq}<span class="syn-string">${q}<span class="${cls}" data-css-kind="id" data-css-name="${trimmedId}">${inner}</span>${q}</span>`;
            }
          }
          return `<span class="syn-attr">${attrName}</span>${eq}<span class="syn-string">${highlightEntities(rawVal)}</span>`;
        });

      out += `<span class="syn-tag">${open}</span>${hiAttrs}<span class="syn-tag">${close}</span>`;

      if (enableInlineStyles && !isSelfClosing) {
        if (tagName === 'b' || tagName === 'strong') {
          boldDepth = isClosing ? Math.max(0, boldDepth - 1) : boldDepth + 1;
        } else if (tagName === 'i' || tagName === 'em') {
          italicDepth = isClosing ? Math.max(0, italicDepth - 1) : italicDepth + 1;
        } else if (isClosing && (tagName === 'p' || tagName === 'div' || tagName === 'li' || tagName === 'body' || tagName === 'section' || /^h[1-6]$/.test(tagName))) {
          // Guard against unclosed inline tags bleeding past block boundaries.
          boldDepth = 0;
          italicDepth = 0;
        }
      }
    }
    lastIdx = tokenRe.lastIndex;
  }
  if (lastIdx < safe.length) {
    emitText(safe.slice(lastIdx));
  }
  return out;
}

// CommonMark-grade nested asterisk/underscore emphasis parser!
// Properly handles ***bold italic***, **bold *italic* bold**, ***italic* bold**, **bold *italic***,
// *italic **bold** italic*, and ___nested___ without regex backtracking bugs.
function parseMarkdownEmphasis(str, { highlightMode = false } = {}) {
  const src = String(str || '');
  // Split into tokens: delimiter runs (*+ or _+) and normal text chunks (skipping already-rendered HTML tags)
  const tokens = [];
  const re = /(<[^>]+>)|(\*+)|(_+)/g;
  let last = 0;
  let m;
  while ((m = re.exec(src)) !== null) {
    if (m.index > last) tokens.push({ type: 'text', text: src.slice(last, m.index) });
    if (m[1]) {
      tokens.push({ type: 'html', text: m[1] });
    } else {
      const ch = m[2] ? '*' : '_';
      const len = m[0].length;
      const before = m.index > 0 ? src[m.index - 1] : '';
      const after = re.lastIndex < src.length ? src[re.lastIndex] : '';
      const wsBefore = !before || /\s/.test(before);
      const wsAfter = !after || /\s/.test(after);
      const punctBefore = !wsBefore && /[^\p{L}\p{N}_]/u.test(before);
      const punctAfter = !wsAfter && /[^\p{L}\p{N}_]/u.test(after);
      const leftFlank = !wsAfter && (!punctAfter || wsBefore || punctBefore);
      const rightFlank = !wsBefore && (!punctBefore || wsAfter || punctAfter);
      // Underscore intra-word restriction (e.g. snake_case_var stays literal)
      const canOpen = ch === '*' ? leftFlank : (leftFlank && (!rightFlank || punctBefore));
      const canClose = ch === '*' ? rightFlank : (rightFlank && (!leftFlank || punctAfter));
      tokens.push({
        type: 'delim',
        ch,
        origLen: len,
        rem: len,
        canOpen,
        canClose,
        openTags: [],
        closeTags: [],
      });
    }
    last = re.lastIndex;
  }
  if (last < src.length) tokens.push({ type: 'text', text: src.slice(last) });

  // Match closing delimiter runs against innermost compatible opening delimiter runs
  for (let c = 0; c < tokens.length; c++) {
    const closer = tokens[c];
    if (closer.type !== 'delim' || !closer.canClose || closer.rem <= 0) continue;
    while (closer.rem > 0) {
      let openerIdx = -1;
      for (let o = c - 1; o >= 0; o--) {
        const cand = tokens[o];
        if (cand.type !== 'delim' || cand.ch !== closer.ch || !cand.canOpen || cand.rem <= 0) continue;
        // CommonMark rule of 3 for dual-flanking delimiters
        if ((closer.canOpen || cand.canClose) && (closer.origLen + cand.origLen) % 3 === 0 && (closer.origLen % 3 !== 0 || cand.origLen % 3 !== 0)) {
          continue;
        }
        openerIdx = o;
        break;
      }
      if (openerIdx === -1) break;
      const opener = tokens[openerIdx];
      const use = (opener.rem >= 2 && closer.rem >= 2) ? 2 : 1;
      opener.rem -= use;
      closer.rem -= use;
      if (highlightMode) {
        const cls = use === 2 ? 'syn-bold' : 'syn-italic';
        const mark = opener.ch.repeat(use);
        opener.openTags.unshift(`<span class="${cls}">${mark}`);
        closer.closeTags.push(`${mark}</span>`);
      } else {
        const tag = use === 2 ? 'strong' : 'em';
        opener.openTags.unshift(`<${tag}>`);
        closer.closeTags.push(`</${tag}>`);
      }
    }
  }

  let out = '';
  for (const t of tokens) {
    if (t.type !== 'delim') {
      out += t.text;
    } else {
      // Order: unmatched closing tags -> remaining literal delimiters -> opening tags
      out += t.closeTags.join('') + (t.rem > 0 ? t.ch.repeat(t.rem) : '') + t.openTags.join('');
    }
  }
  return out;
}

// Single-pass, zero-drift CSS lexer & syntax highlighter:
// - Accurately highlights class selectors (.foo, sub.fraction), IDs (#id), element tags,
//   pseudo-classes/elements (:hover, ::before), attribute selectors, @at-rules, strings,
//   comments (with Better Comments), properties, functions, !important, hex swatches & units.
// - Flags empty CSS rulesets (e.g. `.foo { }` or `.bar { /* only comment */ }`) with a
//   VS Code-style red wavy underline (.syn-css-empty) without ever altering character count!
function highlightCSS(rawText) {
  const src = String(rawText || '');
  const n = src.length;
  const tokens = [];

  // Pass 1: tokenize raw CSS into atomic non-overlapping tokens whose concatenation === src
  let i = 0;
  let braceDepth = 0;
  while (i < n) {
    const ch = src[i];

    // Block comment /* ... */
    if (ch === '/' && src[i + 1] === '*') {
      const end = src.indexOf('*/', i + 2);
      const stop = end === -1 ? n : end + 2;
      tokens.push({ type: 'comment', text: src.slice(i, stop), depth: braceDepth });
      i = stop;
      continue;
    }

    // Quoted string "..." or '...'
    if (ch === '"' || ch === "'") {
      const q = ch;
      let j = i + 1;
      while (j < n) {
        if (src[j] === '\\' && j + 1 < n) { j += 2; continue; }
        if (src[j] === q) { j++; break; }
        if (src[j] === '\n') break;
        j++;
      }
      tokens.push({ type: 'string', text: src.slice(i, j), depth: braceDepth });
      i = j;
      continue;
    }

    if (ch === '{') {
      tokens.push({ type: 'lbrace', text: '{', depth: braceDepth });
      braceDepth++;
      i++;
      continue;
    }
    if (ch === '}') {
      braceDepth = Math.max(0, braceDepth - 1);
      tokens.push({ type: 'rbrace', text: '}', depth: braceDepth });
      i++;
      continue;
    }
    if (ch === ';' || ch === ':' || ch === ',' || ch === '(' || ch === ')' || ch === '[' || ch === ']') {
      tokens.push({ type: 'punct', text: ch, depth: braceDepth });
      i++;
      continue;
    }
    if (/\s/.test(ch)) {
      let j = i + 1;
      while (j < n && /\s/.test(src[j])) j++;
      tokens.push({ type: 'ws', text: src.slice(i, j), depth: braceDepth });
      i = j;
      continue;
    }

    // Identifier / selector / value chunk up to next delimiter
    let j = i + 1;
    while (j < n) {
      const c = src[j];
      if (/\s/.test(c) || c === '{' || c === '}' || c === ';' || c === ':' || c === ',' || c === '(' || c === ')' || c === '[' || c === ']' || c === '"' || c === "'" || (c === '/' && src[j + 1] === '*')) {
        break;
      }
      j++;
    }
    tokens.push({ type: 'word', text: src.slice(i, j), depth: braceDepth });
    i = j;
  }

  // Pass 2: detect empty CSS rulesets (a `{` followed only by whitespace/comments before its matching `}`)
  const emptyRuleTokenIdx = new Set();
  for (let t = 0; t < tokens.length; t++) {
    if (tokens[t].type !== 'lbrace') continue;
    let k = t + 1;
    while (k < tokens.length && (tokens[k].type === 'ws' || tokens[k].type === 'comment')) k++;
    if (k < tokens.length && tokens[k].type === 'rbrace') {
      // Mark the empty `{`, `}`, and its selector tokens backwards until previous `;`, `{`, `}`, or start
      emptyRuleTokenIdx.add(t);
      emptyRuleTokenIdx.add(k);
      let s = t - 1;
      while (s >= 0 && tokens[s].type !== 'rbrace' && tokens[s].type !== 'lbrace' && !(tokens[s].type === 'punct' && tokens[s].text === ';')) {
        if (tokens[s].type !== 'ws' && tokens[s].type !== 'comment') {
          emptyRuleTokenIdx.add(s);
        }
        s--;
      }
    }
  }

  // Helper: look ahead to see if this word at depth > 0 is followed by `:` (making it a CSS property name)
  const isPropName = (idx) => {
    // Only inside a declaration block (not inside selector before `{`)
    if (tokens[idx].depth <= 0) return false;
    // Ensure previous non-ws/comment token is `{` or `;` (start of declaration, not after `:`)
    let p = idx - 1;
    while (p >= 0 && (tokens[p].type === 'ws' || tokens[p].type === 'comment')) p--;
    if (p >= 0 && tokens[p].type !== 'lbrace' && !(tokens[p].type === 'punct' && tokens[p].text === ';')) {
      return false;
    }
    let f = idx + 1;
    while (f < tokens.length && (tokens[f].type === 'ws' || tokens[f].type === 'comment')) f++;
    return f < tokens.length && tokens[f].type === 'punct' && tokens[f].text === ':';
  };

  // Helper: determine if token is inside a selector header (before the next `{` at same depth)
  const isInSelectorContext = (idx) => {
    // Walk backward to nearest structural boundary (`;`, `{`, `}`)
    let p = idx - 1;
    while (p >= 0) {
      const tk = tokens[p];
      if (tk.type === 'punct' && tk.text === ';') break;
      if (tk.type === 'lbrace' || tk.type === 'rbrace') break;
      if (tk.type === 'punct' && tk.text === ':') {
        // Could be pseudo-class (`a:hover`) OR property value (`color: red`).
        // Check if a `{` comes before `;` or `}` ahead!
        break;
      }
      p--;
    }
    // Walk forward to see whether `{` comes before `;` or `}`
    for (let f = idx + 1; f < tokens.length; f++) {
      const tk = tokens[f];
      if (tk.type === 'lbrace') return true;
      if (tk.type === 'rbrace') return false;
      if (tk.type === 'punct' && tk.text === ';') return false;
    }
    return false;
  };

  // Highlight compound CSS selector chunks like `sub.fraction`, `p.noindent.top`, `div#main.card`, `*`
  const renderSelectorWord = (word, isEmpty) => {
    const emptyCls = isEmpty ? ' syn-css-empty' : '';
    const emptyTitle = isEmpty ? ' title="Empty CSS ruleset (add declarations or remove unused rule)"' : '';
    if (word.startsWith('@')) {
      return `<span class="syn-keyword${emptyCls}"${emptyTitle}>${escapeHTML(word)}</span>`;
    }
    // Split on `.` / `#` / combinators (`>`, `+`, `~`, `*`) while preserving exact characters
    const parts = word.match(/(?:\.[A-Za-z_-][A-Za-z0-9_-]*|#[A-Za-z_-][A-Za-z0-9_-]*|[>+~*]|[A-Za-z_-][A-Za-z0-9_-]*|.)/g) || [word];
    return parts.map((seg) => {
      const esc = escapeHTML(seg);
      if (seg.startsWith('.')) return `<span class="syn-css-class${emptyCls}"${emptyTitle}>${esc}</span>`;
      if (seg.startsWith('#')) return `<span class="syn-css-id${emptyCls}"${emptyTitle}>${esc}</span>`;
      if (/^[A-Za-z_-][A-Za-z0-9_-]*$/.test(seg)) return `<span class="syn-tag${emptyCls}"${emptyTitle}>${esc}</span>`;
      if (isEmpty) return `<span class="syn-css-empty"${emptyTitle}>${esc}</span>`;
      return esc;
    }).join('');
  };

  // Highlight CSS value chunks: hex colours, numbers/units, !important, functions, keywords
  const renderValueWord = (word, nextToken) => {
    if (word === '!important') return `<span class="syn-heading">${escapeHTML(word)}</span>`;
    if (word.startsWith('@')) return `<span class="syn-keyword">${escapeHTML(word)}</span>`;
    if (nextToken && nextToken.type === 'punct' && nextToken.text === '(' && /^[a-zA-Z_-][a-zA-Z0-9_-]*$/.test(word)) {
      return `<span class="syn-keyword">${escapeHTML(word)}</span>`;
    }
    // Hex color (#rgb, #rrggbb, #rrggbbaa)
    if (/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(word)) {
      const esc = escapeHTML(word);
      return `<span class="syn-number syn-css-color" style="--swatch:${esc}">${esc}</span>`;
    }
    // Number with optional CSS unit (e.g. 1.1em, -0.5rem, 100%, 12pt, 0)
    if (/^[+-]?(?:\d+\.?\d*|\.\d+)(?:px|em|rem|ex|ch|%|pt|pc|in|cm|mm|vh|vw|vmin|vmax|deg|rad|turn|s|ms|fr)?$/i.test(word)) {
      return `<span class="syn-number">${escapeHTML(word)}</span>`;
    }
    // Split embedded numbers/hexes inside slash/shorthand tokens (e.g. `1.4em/1.6`, `1px`)
    if (/[#0-9]/.test(word)) {
      return escapeHTML(word).replace(/(#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{4}|[0-9a-fA-F]{3})\b)|([+-]?\b\d+(?:\.\d+)?(?:px|em|rem|%|pt|in|cm|mm|vh|vw|deg|s|ms|fr)?\b)/gi, (m, hex) => {
        if (hex) return `<span class="syn-number syn-css-color" style="--swatch:${hex}">${hex}</span>`;
        return `<span class="syn-number">${m}</span>`;
      });
    }
    return escapeHTML(word);
  };

  let out = '';
  for (let t = 0; t < tokens.length; t++) {
    const tk = tokens[t];
    const isEmpty = emptyRuleTokenIdx.has(t);

    if (tk.type === 'ws') {
      out += tk.text;
      continue;
    }
    if (tk.type === 'comment') {
      const esc = escapeHTML(tk.text);
      let cCls = 'syn-comment';
      if (/\/\*\s*(?:FIXME|XXX|!)\b/i.test(tk.text)) cCls = 'syn-comment syn-comment-alert';
      else if (/\/\*\s*(?:TODO|CHECK)\b/i.test(tk.text)) cCls = 'syn-comment syn-comment-todo';
      else if (/\/\*\s*(?:NOTE|EDITORIAL)\b/i.test(tk.text)) cCls = 'syn-comment syn-comment-note';
      else if (/\/\*\s*\?/.test(tk.text)) cCls = 'syn-comment syn-comment-query';
      out += `<span class="${cCls}">${esc}</span>`;
      continue;
    }
    if (tk.type === 'string') {
      out += `<span class="syn-string">${escapeHTML(tk.text)}</span>`;
      continue;
    }
    if (tk.type === 'lbrace' || tk.type === 'rbrace') {
      out += isEmpty
        ? `<span class="syn-css-empty" title="Empty CSS ruleset">${tk.text}</span>`
        : tk.text;
      continue;
    }
    if (tk.type === 'punct') {
      out += isEmpty
        ? `<span class="syn-css-empty" title="Empty CSS ruleset">${escapeHTML(tk.text)}</span>`
        : escapeHTML(tk.text);
      continue;
    }

    // Word token
    const prev = t > 0 ? tokens[t - 1] : null;
    const next = t + 1 < tokens.length ? tokens[t + 1] : null;

    if (tk.text.startsWith('@')) {
      out += `<span class="syn-keyword${isEmpty ? ' syn-css-empty' : ''}">${escapeHTML(tk.text)}</span>`;
    } else if (isPropName(t)) {
      out += `<span class="syn-attr">${escapeHTML(tk.text)}</span>`;
    } else if (isInSelectorContext(t)) {
      if (prev && prev.type === 'punct' && prev.text === ':') {
        out += `<span class="syn-css-pseudo${isEmpty ? ' syn-css-empty' : ''}">${escapeHTML(tk.text)}</span>`;
      } else if (prev && prev.type === 'punct' && prev.text === '[') {
        out += `<span class="syn-attr${isEmpty ? ' syn-css-empty' : ''}">${escapeHTML(tk.text)}</span>`;
      } else {
        out += renderSelectorWord(tk.text, isEmpty);
      }
    } else {
      out += renderValueWord(tk.text, next);
    }
  }
  return out;
}

// Single-pass, zero-drift JSON / JSONC lexer + structural error linter:
// - Highlights keys, strings (inside objects AND arrays!), numbers, booleans/null, comments (.jsonc)
// - Marks file reference values ("fileName", "epubCover", "tocFile", etc.) with .syn-json-filelink for Ctrl+Click open
// - Detects missing commas across multiple pairs, missing commas between '}' and '{' in arrays,
//   trailing commas, and unclosed braces/brackets with exact Line & Column numbers + inline red underlines!
const JSON_FILE_LINK_KEYS = new Set([
  'filename', 'epubcover', 'mobicover', 'tocfile', 'startreadingfile', 'frontcoverfile', 'stylesheet', 'css', 'cover',
]);

function tokenizeJSON(rawText, allowComments = false) {
  const src = String(rawText || '');
  const n = src.length;
  const tokens = [];
  let i = 0;
  let line = 1;
  let col = 1;

  const advanceStr = (s) => {
    for (let k = 0; k < s.length; k++) {
      if (s[k] === '\n') { line++; col = 1; }
      else col++;
    }
  };

  while (i < n) {
    const startLine = line;
    const startCol = col;
    const ch = src[i];

    // Whitespace
    if (ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r') {
      let j = i + 1;
      while (j < n && (src[j] === ' ' || src[j] === '\t' || src[j] === '\n' || src[j] === '\r')) j++;
      const t = src.slice(i, j);
      tokens.push({ type: 'ws', text: t, start: i, end: j, line: startLine, col: startCol });
      advanceStr(t);
      i = j;
      continue;
    }

    // Comments (for .jsonc or flagged as error in strict .json)
    if (ch === '/' && src[i + 1] === '/') {
      let j = src.indexOf('\n', i + 2);
      if (j === -1) j = n;
      const t = src.slice(i, j);
      tokens.push({ type: allowComments ? 'comment' : 'error', text: t, start: i, end: j, line: startLine, col: startCol, errMsg: allowComments ? '' : 'Comments are not allowed in strict JSON' });
      advanceStr(t);
      i = j;
      continue;
    }
    if (ch === '/' && src[i + 1] === '*') {
      const close = src.indexOf('*/', i + 2);
      const j = close === -1 ? n : close + 2;
      const t = src.slice(i, j);
      tokens.push({ type: allowComments ? 'comment' : 'error', text: t, start: i, end: j, line: startLine, col: startCol, errMsg: allowComments ? '' : 'Comments are not allowed in strict JSON' });
      advanceStr(t);
      i = j;
      continue;
    }

    // Quoted string
    if (ch === '"') {
      let j = i + 1;
      let closed = false;
      while (j < n) {
        if (src[j] === '\\' && j + 1 < n) { j += 2; continue; }
        if (src[j] === '"') { j++; closed = true; break; }
        if (src[j] === '\n') break;
        j++;
      }
      const t = src.slice(i, j);
      tokens.push({ type: 'string', text: t, start: i, end: j, line: startLine, col: startCol, unclosed: !closed });
      advanceStr(t);
      i = j;
      continue;
    }

    // Punctuation
    if (ch === '{' || ch === '}' || ch === '[' || ch === ']' || ch === ':' || ch === ',') {
      tokens.push({ type: 'punct', text: ch, start: i, end: i + 1, line: startLine, col: startCol });
      col++;
      i++;
      continue;
    }

    // Number
    if (ch === '-' || (ch >= '0' && ch <= '9')) {
      const m = src.slice(i).match(/^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/);
      if (m) {
        const t = m[0];
        tokens.push({ type: 'number', text: t, start: i, end: i + t.length, line: startLine, col: startCol });
        col += t.length;
        i += t.length;
        continue;
      }
    }

    // Word (true / false / null / invalid bare identifier)
    const wm = src.slice(i).match(/^[A-Za-z_$][A-Za-z0-9_$-]*/);
    if (wm) {
      const t = wm[0];
      const isLit = t === 'true' || t === 'false' || t === 'null';
      tokens.push({ type: isLit ? 'keyword' : 'error', text: t, start: i, end: i + t.length, line: startLine, col: startCol, errMsg: isLit ? '' : `Unexpected bare identifier "${t}" (strings/keys must be double-quoted in JSON)` });
      col += t.length;
      i += t.length;
      continue;
    }

    // Single unknown char
    tokens.push({ type: 'error', text: ch, start: i, end: i + 1, line: startLine, col: startCol, errMsg: `Unexpected character "${ch}" in JSON` });
    col++;
    i++;
  }
  return tokens;
}

function analyzeJSONTokens(rawText, allowComments = false) {
  const tokens = tokenizeJSON(rawText, allowComments);
  const errors = [];
  const errTokenIndices = new Map(); // token index -> message

  const markErr = (idx, tk, msg) => {
    if (!errTokenIndices.has(idx)) {
      errTokenIndices.set(idx, msg);
      errors.push({ line: tk.line, col: tk.col, column: tk.col, endColumn: tk.col + Math.max(1, tk.text.length), message: msg });
    }
  };

  // Significant non-ws/comment tokens with original indices
  const sig = [];
  for (let idx = 0; idx < tokens.length; idx++) {
    const tk = tokens[idx];
    if (tk.type === 'ws' || tk.type === 'comment') continue;
    if (tk.type === 'error') markErr(idx, tk, tk.errMsg || 'JSON syntax error');
    if (tk.type === 'string' && tk.unclosed) markErr(idx, tk, 'Unterminated JSON string literal');
    sig.push({ idx, tk });
  }

  // Structural state machine checking objects/arrays for missing commas (including }{ and key/value pairs!) & trailing commas
  // Stack frames: { kind: 'obj' | 'arr', expect: ... }
  // obj expect: 'key_or_end' | 'colon' | 'value' | 'comma_or_end'
  // arr expect: 'value_or_end' | 'comma_or_end'
  const stack = [];
  const isValueStart = (tk) => tk.type === 'string' || tk.type === 'number' || tk.type === 'keyword' || (tk.type === 'punct' && (tk.text === '{' || tk.text === '['));

  for (let s = 0; s < sig.length; s++) {
    const { idx, tk } = sig[s];
    const top = stack.length ? stack[stack.length - 1] : null;
    const isP = (c) => tk.type === 'punct' && tk.text === c;

    if (!top) {
      if (isP('{')) stack.push({ kind: 'obj', expect: 'key_or_end', openIdx: idx, openTk: tk });
      else if (isP('[')) stack.push({ kind: 'arr', expect: 'value_or_end', openIdx: idx, openTk: tk });
      else if (s > 0) markErr(idx, tk, `Unexpected token "${tk.text}" after root JSON value (missing comma or extra brace?)`);
      continue;
    }

    if (top.kind === 'obj') {
      if (top.expect === 'key_or_end') {
        if (isP('}')) {
          stack.pop();
          if (stack.length) stack[stack.length - 1].expect = 'comma_or_end';
        } else if (tk.type === 'string') {
          top.expect = 'colon';
        } else {
          markErr(idx, tk, `Expected property name string or "}" (found "${tk.text}")`);
        }
      } else if (top.expect === 'colon') {
        if (isP(':')) top.expect = 'value';
        else {
          markErr(idx, tk, `Expected ":" after object key (found "${tk.text}")`);
          if (isValueStart(tk)) top.expect = 'comma_or_end';
        }
      } else if (top.expect === 'value') {
        if (isP('{')) {
          top.expect = 'comma_or_end';
          stack.push({ kind: 'obj', expect: 'key_or_end', openIdx: idx, openTk: tk });
        } else if (isP('[')) {
          top.expect = 'comma_or_end';
          stack.push({ kind: 'arr', expect: 'value_or_end', openIdx: idx, openTk: tk });
        } else if (tk.type === 'string' || tk.type === 'number' || tk.type === 'keyword') {
          top.expect = 'comma_or_end';
        } else {
          markErr(idx, tk, `Expected JSON value after ":" (found "${tk.text}")`);
        }
      } else if (top.expect === 'comma_or_end') {
        if (isP(',')) {
          top.expect = 'key_after_comma';
        } else if (isP('}')) {
          stack.pop();
          if (stack.length) stack[stack.length - 1].expect = 'comma_or_end';
        } else {
          // Missing comma between key/value pairs!
          markErr(idx, tk, `Missing comma "," before ${tk.text} (between object key/value pairs)`);
          if (tk.type === 'string') top.expect = 'colon';
          else if (isP('{')) stack.push({ kind: 'obj', expect: 'key_or_end', openIdx: idx, openTk: tk });
        }
      } else if (top.expect === 'key_after_comma') {
        if (isP('}')) {
          markErr(sig[s - 1].idx, sig[s - 1].tk, 'Trailing comma "," before "}" is not allowed in JSON');
          stack.pop();
          if (stack.length) stack[stack.length - 1].expect = 'comma_or_end';
        } else if (tk.type === 'string') {
          top.expect = 'colon';
        } else {
          markErr(idx, tk, `Expected property key string after "," (found "${tk.text}")`);
        }
      }
    } else {
      // Array frame
      if (top.expect === 'value_or_end' || top.expect === 'value_after_comma') {
        if (isP(']')) {
          if (top.expect === 'value_after_comma') {
            markErr(sig[s - 1].idx, sig[s - 1].tk, 'Trailing comma "," before "]" is not allowed in JSON');
          }
          stack.pop();
          if (stack.length) stack[stack.length - 1].expect = 'comma_or_end';
        } else if (isP('{')) {
          top.expect = 'comma_or_end';
          stack.push({ kind: 'obj', expect: 'key_or_end', openIdx: idx, openTk: tk });
        } else if (isP('[')) {
          top.expect = 'comma_or_end';
          stack.push({ kind: 'arr', expect: 'value_or_end', openIdx: idx, openTk: tk });
        } else if (tk.type === 'string' || tk.type === 'number' || tk.type === 'keyword') {
          top.expect = 'comma_or_end';
        } else {
          markErr(idx, tk, `Expected array value or "]" (found "${tk.text}")`);
        }
      } else if (top.expect === 'comma_or_end') {
        if (isP(',')) {
          top.expect = 'value_after_comma';
        } else if (isP(']')) {
          stack.pop();
          if (stack.length) stack[stack.length - 1].expect = 'comma_or_end';
        } else {
          // Missing comma between array items — e.g. missing comma between '}' and '{'!
          const hint = isP('{') ? 'Missing comma "," between "}" and "{" in array' : `Missing comma "," before ${tk.text} in array`;
          markErr(idx, tk, hint);
          if (isP('{')) stack.push({ kind: 'obj', expect: 'key_or_end', openIdx: idx, openTk: tk });
          else if (isP('[')) stack.push({ kind: 'arr', expect: 'value_or_end', openIdx: idx, openTk: tk });
        }
      }
    }
  }

  for (const unclosed of stack) {
    markErr(unclosed.openIdx, unclosed.openTk, `Unclosed "${unclosed.kind === 'obj' ? '{' : '['}" opened at Line ${unclosed.openTk.line}`);
  }
  return { tokens, errors, errTokenIndices };
}

export function lintJSONWithLines(rawText, allowComments = false) {
  return analyzeJSONTokens(rawText, allowComments).errors;
}

function highlightJSON(rawText, allowComments = false) {
  const { tokens, errTokenIndices } = analyzeJSONTokens(rawText, allowComments);
  const escapeAttr = (s) => escapeHTML(s).replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  let lastKeyName = '';
  let seenColon = false;
  let out = '';

  for (let i = 0; i < tokens.length; i++) {
    const tk = tokens[i];
    const errMsg = errTokenIndices.get(i) || '';
    const errCls = errMsg ? ' syn-json-err' : '';
    const errAttr = errMsg ? ` title="${escapeAttr(errMsg)}"` : '';

    if (tk.type === 'ws') {
      out += tk.text;
      continue;
    }
    if (tk.type === 'comment') {
      out += `<span class="syn-comment${errCls}"${errAttr}>${escapeHTML(tk.text)}</span>`;
      continue;
    }
    if (tk.type === 'punct') {
      if (tk.text === ':') seenColon = true;
      else if (tk.text === ',' || tk.text === '{' || tk.text === '}' || tk.text === '[' || tk.text === ']') {
        seenColon = false;
        if (tk.text !== ':') lastKeyName = '';
      }
      out += errMsg ? `<span class="syn-json-err"${errAttr}>${escapeHTML(tk.text)}</span>` : escapeHTML(tk.text);
      continue;
    }
    if (tk.type === 'string') {
      // Check next non-ws token: if `:`, this is an object key!
      let nextIdx = i + 1;
      while (nextIdx < tokens.length && (tokens[nextIdx].type === 'ws' || tokens[nextIdx].type === 'comment')) nextIdx++;
      const isKey = nextIdx < tokens.length && tokens[nextIdx].type === 'punct' && tokens[nextIdx].text === ':';
      if (isKey) {
        lastKeyName = tk.text.slice(1, -1).toLowerCase();
        seenColon = false;
        out += `<span class="syn-key${errCls}"${errAttr}>${escapeHTML(tk.text)}</span>`;
      } else {
        const inner = tk.text.length >= 2 ? tk.text.slice(1, -1) : '';
        const isFileLink = seenColon && JSON_FILE_LINK_KEYS.has(lastKeyName) && inner && !inner.includes('\n') && /\.[a-z0-9]{2,5}(?:#.*)?$/i.test(inner);
        if (isFileLink) {
          out += `<span class="syn-string syn-json-filelink${errCls}" data-json-file="${escapeAttr(inner)}" title="${escapeAttr(errMsg || `Ctrl+Click to open ${inner}`)}">${escapeHTML(tk.text)}</span>`;
        } else {
          out += `<span class="syn-string${errCls}"${errAttr}>${escapeHTML(tk.text)}</span>`;
        }
      }
      continue;
    }
    if (tk.type === 'number') {
      out += `<span class="syn-number${errCls}"${errAttr}>${escapeHTML(tk.text)}</span>`;
      continue;
    }
    if (tk.type === 'keyword') {
      out += `<span class="syn-keyword${errCls}"${errAttr}>${escapeHTML(tk.text)}</span>`;
      continue;
    }
    out += `<span class="syn-json-err"${errAttr}>${escapeHTML(tk.text)}</span>`;
  }
  return out;
}


export function highlightCode(text, ext, cssSymbols = null, opts = null) {
  const safe = escapeHTML(text);
  const e = (ext || '').toLowerCase();
  const inlineStyles = !opts || opts.inlineStyles !== false;

  if (e === '.nfo' || e === '.diz') {
    return safe
      .replace(/([═║╔╗╚╝╠╣╦╩╬─│┌┐└┘├┤┬┴┼█▓▒░▀▄▌▐■□▪▫]+)/g, '<span class="syn-nfo-box">$1</span>')
      .replace(/(https?:\/\/[^\s&lt;&gt;]+)/g, '<span class="syn-link">$1</span>');
  }

  if (e === '.md' || e === '.markdown') {
    return safe.split('\n').map((line) => {
      if (/^#{1,6}\s/.test(line)) return `<span class="syn-heading">${line}</span>`;
      if (/^```/.test(line)) return `<span class="syn-comment">${line}</span>`;
      let l = line;
      const codeMask = [];
      l = l.replace(/(`[^`\n]+`)/g, (tok) => {
        const idx = codeMask.length;
        codeMask.push(`<span class="syn-code">${tok}</span>`);
        return `\u0000MDC${idx}\u0000`;
      });
      l = l
        .replace(/^(&gt;\s?.*)$/, '<span class="syn-quote">$1</span>')
        .replace(/(\[[^\]]+\]\((https?:\/\/[^)]+)\))/g, (full, _m, u) => `<span class="syn-link syn-url" data-url="${u.replace(/&amp;/g, '&').replace(/"/g, '&quot;')}">${full}</span>`)
        .replace(/(\[[^\]]+\]\([^)]+\))/g, '<span class="syn-link">$1</span>')
        .replace(/(^|[\s(])(https?:\/\/[^\s"'<>()]+?)(?=[.,;:!?)]*(?:\s|&lt;|&gt;|"|'|$))/g, (_, pre, u) => `${pre}<span class="syn-url" data-url="${u.replace(/&amp;/g, '&').replace(/"/g, '&quot;')}">${u}</span>`)
        .replace(/^(\s*(?:[-*+]|\d+\.)\s)/, '<span class="syn-keyword">$1</span>');
      if (inlineStyles) {
        l = parseMarkdownEmphasis(l, { highlightMode: true });
      }
      return l.replace(/\u0000MDC(\d+)\u0000/g, (_, idx) => codeMask[Number(idx)] || '');
    }).join('\n');
  }

  if (e === '.xhtml' || e === '.html' || e === '.htm' || e === '.xml' || e === '.opf' || e === '.ncx' || e === '.svg' || e === '.smil' || e === '.pls' || e === '.ttml' || e === '.docbook') {
    const checkCSS = (e === '.xhtml' || e === '.html' || e === '.htm') && cssSymbols && cssSymbols.files && cssSymbols.files.length > 0;
    const defClasses = checkCSS ? (cssSymbols.classes || {}) : null;
    const defIDs = checkCSS ? (cssSymbols.ids || {}) : null;
    const useInline = inlineStyles && (e === '.xhtml' || e === '.html' || e === '.htm' || e === '.xml' || e === '.docbook');
    return highlightHTMLInlineRichText(safe, checkCSS, defClasses, defIDs, useInline);
  }

  // PHP & WordPress (.php, .phtml)
  if (e === '.php' || e === '.phtml') {
    const m = maskTokens(safe, [
      { re: /\/\*[\s\S]*?\*\/|\/\/.*$|#.*$/gm, cls: 'syn-comment' },
      { re: /"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'/g, cls: 'syn-string' },
    ]);
    let s = m.text
      .replace(/(&lt;\?php|&lt;\?=|\?&gt;)/g, '<span class="syn-heading">$1</span>')
      .replace(/(\$[a-zA-Z_][a-zA-Z0-9_]*)/g, '<span class="syn-attr">$1</span>')
      .replace(/\b(function|class|interface|trait|namespace|use|extends|implements|public|private|protected|static|final|abstract|return|if|elseif|else|endif|switch|case|default|endswitch|for|foreach|endforeach|while|endwhile|do|break|continue|try|catch|finally|throw|new|echo|print|include|include_once|require|require_once|array|match|fn|true|false|null|as|instanceof|const|global)\b/g, '<span class="syn-keyword">$1</span>')
      .replace(/\b(add_action|add_filter|do_action|apply_filters|wp_enqueue_script|wp_enqueue_style|get_template_part|get_header|get_footer|get_sidebar|the_title|the_content|the_excerpt|the_permalink|have_posts|the_post|WP_Query|get_posts|get_option|update_option|register_post_type|register_taxonomy|add_shortcode|esc_html|esc_attr|esc_url|wp_kses_post|sanitize_text_field|is_admin|is_singular|is_front_page|bloginfo|home_url|admin_url)\b/g, '<span class="syn-tag">$1</span>')
      .replace(/\b(\d+(?:\.\d+)?)\b/g, '<span class="syn-number">$1</span>');
    return m.restore(s);
  }

  // Rich Text Format (.rtf) — plaintext importable manuscript format
  if (e === '.rtf') {
    const m = maskTokens(safe, [
      { re: /\\\*\\[a-zA-Z]+(?:-?\d+)?/g, cls: 'syn-comment' },
      { re: /\\'[0-9a-fA-F]{2}|\\u-?\d+\??/g, cls: 'syn-string' },
    ]);
    let s = m.text
      .replace(/(\\(?:rtf\d*|ansi|ansicpg\d+|deff\d+|fonttbl|colortbl|stylesheet|info|pard|par|line|tab|sect|page|b0?|i0?|ul0?|ulnone|fs\d+|f\d+|cf\d+|qc|ql|qr|qj|fi-?\d+|li\d+|ri\d+|sb\d+|sa\d+|sl\d+|footnote|header|footer|title|author)\b)/g, '<span class="syn-keyword">$1</span>')
      .replace(/(\\[a-zA-Z]+)(-?\d+)?/g, (_, cw, num) => `<span class="syn-tag">${cw}</span>${num ? `<span class="syn-number">${num}</span>` : ''}`)
      .replace(/(\\[{}~_\\-])/g, '<span class="syn-attr">$1</span>')
      .replace(/([{}])/g, '<span class="syn-heading">$1</span>');
    return m.restore(s);
  }

  // LaTeX / LyX (.tex, .latex, .ltx, .sty, .cls, .bib, .lyx)
  if (e === '.tex' || e === '.latex' || e === '.ltx' || e === '.sty' || e === '.cls' || e === '.bib' || e === '.lyx') {
    const m = maskTokens(safe, [
      { re: /(^|[^\\])(%.*$)/gm, cls: 'syn-comment' },
      { re: /\$\$[\s\S]*?\$\$|\$[^$\n]+\$/g, cls: 'syn-string' },
    ]);
    let s = m.text
      .replace(/(\\(?:begin|end)(?:_[a-zA-Z]+)?(?:\{[^}]*\})?)/g, '<span class="syn-keyword">$1</span>')
      .replace(/(\\[a-zA-Z@]+[\*]?)/g, '<span class="syn-tag">$1</span>')
      .replace(/(\[[^\]]*\])/g, '<span class="syn-attr">$1</span>')
      .replace(/(@(?:article|book|inbook|inproceedings|misc|phdthesis|techreport|unpublished)\b)/gi, '<span class="syn-heading">$1</span>')
      .replace(/\b(\d+(?:\.\d+)?)\b/g, '<span class="syn-number">$1</span>');
    return m.restore(s);
  }

  // LilyPond (.ly, .ily)
  if (e === '.ly' || e === '.ily') {
    const m = maskTokens(safe, [
      { re: /%\{[\s\S]*?%\}|%.*$/gm, cls: 'syn-comment' },
      { re: /"(?:\\.|[^"\\\n])*"/g, cls: 'syn-string' },
    ]);
    let s = m.text
      .replace(/(\\(?:version|header|score|book|bookpart|layout|midi|paper|new|context|relative|fixed|absolute|transpose|clef|key|time|tempo|repeat|alternative|lyricmode|addlyrics|chordmode|drummode|mark|bar|break|override|set|unset|include|major|minor)\b)/g, '<span class="syn-keyword">$1</span>')
      .replace(/(\\[a-zA-Z-]+)/g, '<span class="syn-tag">$1</span>')
      .replace(/\b([a-g](?:is|es|isis|eses)?[',]*\d*\.?)\b/g, '<span class="syn-attr">$1</span>')
      .replace(/\b(\d+)\b/g, '<span class="syn-number">$1</span>');
    return m.restore(s);
  }

  // WebVTT (.vtt)
  if (e === '.vtt') {
    return safe
      .replace(/^(WEBVTT.*)$/gm, '<span class="syn-heading">$1</span>')
      .replace(/(\d{2}:\d{2}:\d{2}\.\d{3}\s*--&gt;\s*\d{2}:\d{2}:\d{2}\.\d{3})/g, '<span class="syn-keyword">$1</span>')
      .replace(/(&lt;\/?[a-zA-Z0-9._-]+&gt;)/g, '<span class="syn-tag">$1</span>');
  }

  if (e === '.css') {
    return highlightCSS(text);
  }

  if (e === '.json' || e === '.jsonc' || e === '.bibis') {
    return highlightJSON(text, e === '.jsonc');
  }

  // V Language (.v, .vsh, .vv)
  if (e === '.v' || e === '.vsh' || e === '.vv') {
    const m = maskTokens(safe, [
      { re: /\/\*[\s\S]*?\*\/|\/\/.*$/gm, cls: 'syn-comment' },
      { re: /r?'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"/g, cls: 'syn-string' },
    ]);
    let s = m.text
      .replace(/(\$[a-zA-Z_][a-zA-Z0-9_]*)/g, '<span class="syn-attr">$1</span>')
      .replace(/(\[[a-zA-Z0-9_:\s"']+\])/g, '<span class="syn-attr">$1</span>')
      .replace(/\b(module|import|pub|fn|struct|mut|const|type|enum|interface|union|return|if|else|for|in|match|or|defer|go|spawn|lock|rlock|unsafe|assert|as|is|none|true|false|nil|break|continue|goto|select|shared|static|volatile|__global|asm)\b/g, '<span class="syn-keyword">$1</span>')
      .replace(/\b(string|bool|rune|byte|char|voidptr|byteptr|charptr|i8|i16|int|i64|isize|u8|u16|u32|u64|usize|f32|f64|any|map|chan|println|eprintln|print|panic|exit|sizeof|typeof|dump)\b/g, '<span class="syn-tag">$1</span>')
      .replace(/\b(0x[0-9a-fA-F_]+|\d+(?:\.\d+)?)\b/g, '<span class="syn-number">$1</span>');
    return m.restore(s);
  }

  // Visual Basic for Applications (.vba, .bas, .cls, .frm, .vbs)
  if (e === '.vba' || e === '.bas' || e === '.cls' || e === '.frm' || e === '.vbs') {
    const m = maskTokens(safe, [
      { re: /"(?:""|[^"\n])*"/g, cls: 'syn-string' },
      { re: /'.*$/gm, cls: 'syn-comment' },
      { re: /^\s*Rem\b.*$/gim, cls: 'syn-comment' },
    ]);
    let s = m.text
      .replace(/\b(Option|Explicit|Public|Private|Friend|Static|Const|Dim|ReDim|Preserve|Sub|Function|Property|Get|Let|Set|End|Exit|Call|If|Then|Else|ElseIf|Select|Case|For|Each|In|To|Step|Next|Do|While|Until|Loop|Wend|With|On|Error|Resume|GoTo|ByVal|ByRef|Optional|ParamArray|As|New|Nothing|Empty|Null|True|False|And|Or|Not|Xor|Mod|Is|Like|Type|Enum|Class|Implements|RaiseEvent|WithEvents)\b/gi, '<span class="syn-keyword">$1</span>')
      .replace(/\b(String|Integer|Long|LongPtr|Single|Double|Currency|Decimal|Byte|Boolean|Date|Variant|Object|Collection|Range|Document|Selection|Paragraph|Worksheet|Workbook)\b/gi, '<span class="syn-tag">$1</span>')
      .replace(/\b(\d+(?:\.\d+)?)\b/g, '<span class="syn-number">$1</span>');
    return m.restore(s);
  }

  // Perl (.pl, .pm, .t, .pod)
  if (e === '.pl' || e === '.pm' || e === '.t' || e === '.pod') {
    const m = maskTokens(safe, [
      { re: /#.*$/gm, cls: 'syn-comment' },
      { re: /"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'/g, cls: 'syn-string' },
    ]);
    let s = m.text
      .replace(/([$@%][a-zA-Z_][a-zA-Z0-9_]*|\$_|\$@|\$!|\$1|\$2)/g, '<span class="syn-attr">$1</span>')
      .replace(/\b(use|no|strict|warnings|utf8|my|our|local|state|sub|return|if|elsif|else|unless|while|until|for|foreach|next|last|redo|given|when|default|package|require|do|eval|print|say|printf|sprintf|open|close|die|warn|chomp|chop|split|join|map|grep|sort|push|pop|shift|unshift|keys|values|each|exists|delete|defined|undef|scalar|ref|bless|eq|ne|lt|gt|le|ge|cmp|and|or|not)\b/g, '<span class="syn-keyword">$1</span>')
      .replace(/\b(\d+(?:\.\d+)?)\b/g, '<span class="syn-number">$1</span>');
    return m.restore(s);
  }

  // Windows Batch (.bat, .cmd)
  if (e === '.bat' || e === '.cmd') {
    const m = maskTokens(safe, [
      { re: /^\s*(?:@?REM\b.*|::.*)$/gim, cls: 'syn-comment' },
      { re: /"(?:[^"\n])*"/g, cls: 'syn-string' },
    ]);
    let s = m.text
      .replace(/^\s*(:[a-zA-Z0-9_.-]+)/gm, '<span class="syn-heading">$1</span>')
      .replace(/(%%?[a-zA-Z0-9_~*]+%?|\![a-zA-Z0-9_]+\!)/g, '<span class="syn-attr">$1</span>')
      .replace(/\b(@?echo|off|on|setlocal|endlocal|enabledelayedexpansion|set|if|else|exist|defined|not|equ|neq|lss|leq|gtr|geq|for|in|do|goto|call|exit|shift|pause|cls|cd|chdir|dir|copy|xcopy|robocopy|move|del|erase|md|mkdir|rd|rmdir|pushd|popd|start|title|color|chcp|type|find|findstr|where|timeout|errorlevel|nul)\b/gi, '<span class="syn-keyword">$1</span>')
      .replace(/\b(\d+)\b/g, '<span class="syn-number">$1</span>');
    return m.restore(s);
  }

  // Python (.py, .pyw)
  if (e === '.py' || e === '.pyw') {
    const m = maskTokens(safe, [
      { re: /#.*$/gm, cls: 'syn-comment' },
      { re: /"""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'/g, cls: 'syn-string' },
    ]);
    let s = m.text
      .replace(/(^\s*@[a-zA-Z0-9_.]+)/gm, '<span class="syn-attr">$1</span>')
      .replace(/\b(def|class|import|from|as|return|yield|if|elif|else|for|in|while|break|continue|try|except|finally|raise|with|pass|lambda|async|await|and|or|not|is|None|True|False|global|nonlocal|del|assert|match|case)\b/g, '<span class="syn-keyword">$1</span>')
      .replace(/\b(print|len|range|open|str|int|float|dict|list|set|tuple|bool|enumerate|zip|sorted|isinstance|type|super|self)\b/g, '<span class="syn-tag">$1</span>')
      .replace(/\b(\d+(?:\.\d+)?)\b/g, '<span class="syn-number">$1</span>');
    return m.restore(s);
  }

  // Go (.go)
  if (e === '.go') {
    const m = maskTokens(safe, [
      { re: /\/\*[\s\S]*?\*\/|\/\/.*$/gm, cls: 'syn-comment' },
      { re: /`[^`]*`|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'/g, cls: 'syn-string' },
    ]);
    let s = m.text
      .replace(/\b(package|import|func|return|type|struct|interface|map|chan|var|const|if|else|for|range|switch|case|default|select|go|defer|break|continue|fallthrough|goto|nil|true|false|iota)\b/g, '<span class="syn-keyword">$1</span>')
      .replace(/\b(string|bool|byte|rune|error|any|int|int8|int16|int32|int64|uint|uint8|uint16|uint32|uint64|uintptr|float32|float64|make|new|len|cap|append|copy|delete|close|panic|recover)\b/g, '<span class="syn-tag">$1</span>')
      .replace(/\b(\d+(?:\.\d+)?)\b/g, '<span class="syn-number">$1</span>');
    return m.restore(s);
  }

  // JavaScript / Bash
  if (e === '.js' || e === '.mjs' || e === '.cjs' || e === '.sh' || e === '.bash') {
    const isJS = e === '.js' || e === '.mjs' || e === '.cjs';
    const m = maskTokens(safe, [
      { re: isJS ? /(\/\*[\s\S]*?\*\/|\/\/.*$)/gm : /#.*$/gm, cls: 'syn-comment' },
      { re: /"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`/g, cls: 'syn-string' },
    ]);
    let s = m.text
      .replace(/\b(function|return|const|let|var|if|else|for|while|switch|case|break|continue|import|from|export|default|class|extends|new|try|catch|finally|throw|async|await|true|false|null|undefined|typeof|instanceof|of|in|fi|then|elif|done|esac|echo|local)\b/g, '<span class="syn-keyword">$1</span>')
      .replace(/\b(\d+(?:\.\d+)?)\b/g, '<span class="syn-number">$1</span>');
    return m.restore(s);
  }

  return safe;
}

export function renderMarkdownToHTML(md, opts = {}) {
  const fontChoice = opts.font || 'sans';
  const paper = opts.paper || 'light';
  const fontSize = opts.fontSize || 15;
  const customFontStack = opts.fontStack || '';
  const compact = Boolean(opts.compact);

  const fontStackMap = {
    sans: '"Roboto", -apple-system, BlinkMacSystemFont, "Segoe UI", Inter, Helvetica, sans-serif',
    serif: '"Literata", Georgia, "Times New Roman", serif',
    mono: '"Cascadia Mono", "Cascadia Code", Consolas, "Courier New", monospace',
  };
  const paperMap = {
    light: { bg: '#FFFFFF', fg: '#1F2328', muted: '#59636E', border: '#D1D9E0', codeBg: '#F6F8FA', link: '#0969DA' },
    sepia: { bg: '#EFE3C8', fg: '#5B4636', muted: '#7A624B', border: '#CBB794', codeBg: '#E5D6B6', link: '#8B4513' },
    dark:  { bg: '#1B1C1E', fg: '#E2E4E8', muted: '#9AA0A6', border: '#34373C', codeBg: '#25272B', link: '#58A6FF' },
  };
  const pal = paperMap[paper] || paperMap.light;
  const origin = (typeof window !== 'undefined' && window.location && window.location.origin) ? window.location.origin : '';

  const lines = String(md || '').replace(/\r\n/g, '\n').split('\n');
  let html = '';
  let para = [];
  let listType = '';
  let inCode = false;
  let codeLang = '';
  let codeLines = [];
  let quoteLines = [];
  const usedSlugs = new Map();

  const slugify = (rawText) => {
    const base = String(rawText || '')
      .toLowerCase()
      .replace(/<[^>]+>/g, '')
      .replace(/[^a-z0-9\s-]/g, '')
      .trim()
      .replace(/\s+/g, '-') || 'section';
    const n = usedSlugs.get(base) || 0;
    usedSlugs.set(base, n + 1);
    return n === 0 ? base : `${base}-${n}`;
  };

  const inline = (s) => {
    // Protect inline code spans first so *, _, ~~ inside `code` are not formatted
    const codeTokens = [];
    let out = escapeHTML(s).replace(/`([^`]+)`/g, (_, c) => {
      const idx = codeTokens.length;
      codeTokens.push(`<code>${c}</code>`);
      return `\u0000CODE${idx}\u0000`;
    });
    out = out
      .replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '<img src="$2" alt="$1"/>')
      .replace(/\[\^([A-Za-z0-9_-]+)\]/g, (_, fid) => {
        const safeId = escapeHTML(fid);
        return `<sup class="md-fnref"><a href="#fn-${safeId}" id="fnref-${safeId}" epub:type="noteref" role="doc-noteref" class="footnote-ref">${safeId}</a></sup>`;
      })
      .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>')
      .replace(/~~(.+?)~~/g, '<del>$1</del>');
    out = parseMarkdownEmphasis(out, { highlightMode: false });
    return out.replace(/\u0000CODE(\d+)\u0000/g, (_, idx) => codeTokens[Number(idx)] || '');
  };

  const flushPara = () => {
    if (!para.length) return;
    html += `<p>${inline(para.join(' '))}</p>\n`;
    para = [];
  };
  const flushQuote = () => {
    if (!quoteLines.length) return;
    html += `<blockquote><p>${inline(quoteLines.join(' '))}</p></blockquote>\n`;
    quoteLines = [];
  };
  const closeList = () => {
    if (listType) {
      html += `</${listType}>\n`;
      listType = '';
    }
  };

  const splitTableCells = (rowLine) => {
    let s = rowLine.trim();
    if (s.startsWith('|')) s = s.slice(1);
    if (s.endsWith('|')) s = s.slice(0, -1);
    return s.split('|').map((c) => c.trim());
  };
  const isTableSep = (rowLine) => {
    const t = rowLine.trim();
    if (!t.includes('-')) return false;
    const cells = splitTableCells(t);
    return cells.length >= 1 && cells.every((c) => /^:?-{3,}:?$/.test(c));
  };
  const parseTableAligns = (rowLine) => splitTableCells(rowLine).map((c) => {
    if (c.startsWith(':') && c.endsWith(':')) return 'center';
    if (c.endsWith(':')) return 'right';
    if (c.startsWith(':')) return 'left';
    return '';
  });

  const fnDefs = [];
  const filteredLines = [];
  for (let i = 0; i < lines.length; i++) {
    const fnm = lines[i].match(/^\[\^([A-Za-z0-9_-]+)\]:\s+(.*)$/);
    if (fnm) {
      let body = fnm[2];
      while (i + 1 < lines.length && /^(?:  |\t)\S/.test(lines[i + 1])) {
        i++;
        body += ' ' + lines[i].trim();
      }
      fnDefs.push({ id: fnm[1], body });
    } else {
      filteredLines.push(lines[i]);
    }
  }

  for (let idx = 0; idx < filteredLines.length; idx++) {
    const raw = filteredLines[idx];
    const t = raw.trim();
    if (t.startsWith('```')) {
      flushPara();
      flushQuote();
      closeList();
      if (!inCode) {
        inCode = true;
        codeLang = t.slice(3).trim();
        codeLines = [];
      } else {
        const langAttr = codeLang ? ` data-lang="${escapeHTML(codeLang)}"` : '';
        html += `<pre${langAttr}><code>${escapeHTML(codeLines.join('\n'))}</code></pre>\n`;
        inCode = false;
        codeLang = '';
      }
      continue;
    }
    if (inCode) {
      codeLines.push(raw);
      continue;
    }
    if (!t) {
      flushPara();
      flushQuote();
      closeList();
      continue;
    }
    // GFM Pipe Table: header row followed by | --- | --- | separator row
    if (t.includes('|') && idx + 1 < filteredLines.length && isTableSep(filteredLines[idx + 1])) {
      flushPara();
      flushQuote();
      closeList();
      const headers = splitTableCells(t);
      const aligns = parseTableAligns(filteredLines[idx + 1]);
      idx += 2;
      const bodyRows = [];
      while (idx < filteredLines.length) {
        const rowT = filteredLines[idx].trim();
        if (!rowT || !rowT.includes('|')) {
          idx--;
          break;
        }
        bodyRows.push(splitTableCells(rowT));
        idx++;
      }
      html += '<table class="md-table"><thead><tr>';
      headers.forEach((h, ci) => {
        const al = aligns[ci] ? ` style="text-align:${aligns[ci]}"` : '';
        html += `<th${al}>${inline(h)}</th>`;
      });
      html += '</tr></thead><tbody>\n';
      for (const r of bodyRows) {
        html += '<tr>';
        for (let ci = 0; ci < headers.length; ci++) {
          const al = aligns[ci] ? ` style="text-align:${aligns[ci]}"` : '';
          html += `<td${al}>${inline(r[ci] || '')}</td>`;
        }
        html += '</tr>\n';
      }
      html += '</tbody></table>\n';
      continue;
    }
    const hMatch = t.match(/^(#{1,6})\s+(.*)$/);
    if (hMatch) {
      flushPara();
      flushQuote();
      closeList();
      const lvl = hMatch[1].length;
      const slug = slugify(hMatch[2]);
      html += `<h${lvl} id="${slug}">${inline(hMatch[2])}</h${lvl}>\n`;
      continue;
    }
    if (t.startsWith('> ') || t === '>') {
      flushPara();
      closeList();
      quoteLines.push(t === '>' ? '' : t.slice(2));
      continue;
    }
    flushQuote();
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(t)) {
      flushPara();
      closeList();
      html += '<hr/>\n';
      continue;
    }
    if (t.startsWith('- [x] ') || t.startsWith('- [X] ')) {
      flushPara();
      if (listType !== 'ul') { closeList(); listType = 'ul'; html += '<ul class="md-tasks">\n'; }
      html += `<li><input type="checkbox" checked disabled/> ${inline(t.slice(6))}</li>\n`;
      continue;
    }
    if (t.startsWith('- [ ] ') || t.startsWith('[] ')) {
      flushPara();
      if (listType !== 'ul') { closeList(); listType = 'ul'; html += '<ul class="md-tasks">\n'; }
      const body = t.startsWith('[] ') ? t.slice(3) : t.slice(6);
      html += `<li><input type="checkbox" disabled/> ${inline(body)}</li>\n`;
      continue;
    }
    if (t.startsWith('- ') || t.startsWith('* ') || t.startsWith('+ ')) {
      flushPara();
      if (listType !== 'ul') {
        closeList();
        listType = 'ul';
        html += '<ul>\n';
      }
      html += `<li>${inline(t.slice(2))}</li>\n`;
      continue;
    }
    const olMatch = t.match(/^\d+\.\s+(.*)$/);
    if (olMatch) {
      flushPara();
      if (listType !== 'ol') {
        closeList();
        listType = 'ol';
        html += '<ol>\n';
      }
      html += `<li>${inline(olMatch[1])}</li>\n`;
      continue;
    }
    closeList();
    para.push(t);
  }
  if (inCode) {
    const langAttr = codeLang ? ` data-lang="${escapeHTML(codeLang)}"` : '';
    html += `<pre${langAttr}><code>${escapeHTML(codeLines.join('\n'))}</code></pre>\n`;
  }
  flushPara();
  flushQuote();
  closeList();

  if (fnDefs.length) {
    html += '<section class="md-footnotes" epub:type="footnotes" role="doc-endnotes"><hr/><ol>\n';
    for (const fn of fnDefs) {
      const sid = escapeHTML(fn.id);
      html += `<li id="fn-${sid}" epub:type="footnote">${inline(fn.body)} <a href="#fnref-${sid}" class="footnote-backref" title="Back to text">↩</a></li>\n`;
    }
    html += '</ol></section>\n';
  }

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8"/>
  <style>
    @font-face {
      font-family: "Roboto";
      src: url("${origin}/fonts/Roboto-Roman.ttf") format("truetype");
      font-weight: 100 900;
      font-style: normal;
    }
    @font-face {
      font-family: "Roboto";
      src: url("${origin}/fonts/Roboto-Italic.ttf") format("truetype");
      font-weight: 100 900;
      font-style: italic;
    }
    @font-face {
      font-family: "Literata";
      src: url("${origin}/fonts/Literata-Roman.ttf") format("truetype");
      font-weight: 200 900;
      font-style: normal;
    }
    @font-face {
      font-family: "Cascadia Mono";
      src: url("${origin}/fonts/CascadiaMono-Regular.ttf") format("truetype");
      font-weight: 400;
      font-style: normal;
    }
    table.md-table {
      width: 100%;
      border-collapse: collapse;
      margin: 16px 0;
      font-size: 0.94em;
    }
    table.md-table th,
    table.md-table td {
      border: 1px solid ${pal.border};
      padding: 7px 11px;
      text-align: left;
      vertical-align: top;
    }
    table.md-table thead th {
      background: ${pal.codeBg};
      font-weight: 600;
    }
    table.md-table tbody tr:nth-child(even) td {
      background: rgba(127, 127, 127, 0.05);
    }
    html, body {
      margin: 0;
      padding: 0;
      background: ${pal.bg};
      color: ${pal.fg};
      font-family: ${customFontStack || fontStackMap[fontChoice] || fontStackMap.sans};
      font-size: ${fontSize}px;
      line-height: 1.65;
    }
    main {
      max-width: 780px;
      margin: 0 auto;
      padding: ${compact ? '16px 20px 32px' : '28px 34px 48px'};
    }
    h1, h2, h3, h4, h5, h6 {
      font-weight: 600;
      line-height: 1.3;
      margin: 1.35em 0 0.5em;
    }
    h1 { font-size: 1.85em; border-bottom: 1px solid ${pal.border}; padding-bottom: 0.25em; }
    h2 { font-size: 1.42em; border-bottom: 1px solid ${pal.border}; padding-bottom: 0.2em; }
    h3 { font-size: 1.18em; }
    p { margin: 0 0 0.9em; }
    a { color: ${pal.link}; text-decoration: none; cursor: pointer; }
    a:hover { text-decoration: underline; }
    img { max-width: 100%; height: auto; border-radius: 4px; margin: 6px 0; }
    del { opacity: 0.72; }
    ul, ol { padding-left: 1.6em; margin: 0 0 0.9em; }
    ul.md-tasks { list-style: none; padding-left: 0.4em; }
    blockquote { border-left: 3px solid ${pal.link}; margin: 1em 0; padding: 0.3em 1em; color: ${pal.muted}; background: ${pal.codeBg}; border-radius: 0 4px 4px 0; }
    blockquote p:last-child { margin-bottom: 0; }
    pre { position: relative; background: ${pal.codeBg}; border: 1px solid ${pal.border}; padding: 12px 14px; border-radius: 6px; overflow-x: auto; }
    pre[data-lang]::after { content: attr(data-lang); position: absolute; top: 4px; right: 8px; font-size: 10px; text-transform: uppercase; letter-spacing: 0.05em; color: ${pal.muted}; font-family: "Roboto", sans-serif; }
    code { font-family: "Cascadia Mono", "Cascadia Code", Consolas, monospace; font-size: 0.88em; background: ${pal.codeBg}; padding: 2px 5px; border-radius: 4px; }
    pre code { background: none; padding: 0; }
    hr { border: none; border-top: 1px solid ${pal.border}; margin: 1.6em 0; }
  </style>
</head>
<body><main>${html}</main></body>
</html>`;
}

export function renderSVGToHTML(svgCode) {
  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8"/>
  <style>
    html, body {
      margin: 0;
      padding: 20px;
      min-height: 100vh;
      box-sizing: border-box;
      display: flex;
      align-items: center;
      justify-content: center;
      background-image: linear-gradient(45deg, rgba(128,128,128,0.12) 25%, transparent 25%),
                        linear-gradient(-45deg, rgba(128,128,128,0.12) 25%, transparent 25%),
                        linear-gradient(45deg, transparent 75%, rgba(128,128,128,0.12) 75%),
                        linear-gradient(-45deg, transparent 75%, rgba(128,128,128,0.12) 75%);
      background-size: 16px 16px;
      background-position: 0 0, 0 8px, 8px -8px, -8px 0;
    }
    svg {
      max-width: 100%;
      max-height: 85vh;
      height: auto;
      filter: drop-shadow(0 4px 12px rgba(0, 0, 0, 0.22));
    }
  </style>
</head>
<body>${svgCode || ''}</body>
</html>`;
}

export function countEditorWords(text, ext) {
  let clean = text || '';
  const e = (ext || '').toLowerCase();
  if (e === '.xhtml' || e === '.html' || e === '.htm' || e === '.xml') {
    const bodyIdx = clean.toLowerCase().indexOf('<body');
    if (bodyIdx !== -1) clean = clean.slice(bodyIdx);
    clean = clean.replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ');
  }
  const m = clean.trim().match(/\S+/g);
  return m ? m.length : 0;
}

export function renderNFOToHTML(nfoText) {
  const safe = escapeHTML(nfoText || '');
  const origin = (typeof window !== 'undefined' && window.location && window.location.origin) ? window.location.origin : '';
  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8"/>
  <style>
    @font-face {
      font-family: "Cascadia Mono";
      src: url("${origin}/fonts/CascadiaMono-Roman.ttf") format("truetype");
      font-weight: 200 700;
    }
    html, body {
      margin: 0; padding: 20px 24px;
      background: #101216; color: #E2E8F0;
      font-family: "Cascadia Mono", Consolas, "Courier New", monospace;
    }
    pre {
      margin: 0 auto;
      width: fit-content;
      font-size: 13px;
      line-height: 1.08;
      letter-spacing: 0;
      color: #D6E4FF;
      text-shadow: 0 0 8px rgba(86, 156, 214, 0.2);
    }
  </style>
</head>
<body><pre>${safe}</pre></body>
</html>`;
}

// Style Guide Smart-Quote, Prime & Ellipsis Linter + Auto-Fixer (safe for XHTML tags/attributes)
export function lintBookTypography(text, ext, opts = {}) {
  const quoteStyle = opts.quoteStyle || 'curly'; // 'curly' | 'straight'
  const spaceBeforeEllipsis = Boolean(opts.spaceBeforeEllipsis);
  const isMarkup = ['.xhtml', '.html', '.htm', '.xml'].includes((ext || '').toLowerCase());
  const issues = [];
  const src = String(text || '');

  // Split into markup tags vs text chunks so attributes like class="heading" are never touched
  const parts = isMarkup ? src.split(/(<[^>]+>)/g) : [src];
  let inSkipTag = false;
  let lineNum = 1;

  for (let i = 0; i < parts.length; i++) {
    const chunk = parts[i];
    if (!chunk) continue;
    if (isMarkup && chunk.startsWith('<')) {
      const low = chunk.toLowerCase();
      if (/^<(script|style|code|pre)\b/.test(low)) inSkipTag = true;
      else if (/^<\/(script|style|code|pre)\b/.test(low)) inSkipTag = false;
      lineNum += (chunk.match(/\n/g) || []).length;
      continue;
    }
    if (inSkipTag) {
      lineNum += (chunk.match(/\n/g) || []).length;
      continue;
    }
    const lines = chunk.split('\n');
    for (let li = 0; li < lines.length; li++) {
      const ln = lines[li];
      const curLine = lineNum + li;
      if (quoteStyle === 'curly') {
        if (/"/.test(ln)) issues.push({ line: curLine, code: 'TYPO-QUOTE', severity: 'warning', message: 'Straight double quote (") in text — House Style prefers curly “ ” or prime ″.' });
        if (/'/.test(ln)) issues.push({ line: curLine, code: 'TYPO-APOS', severity: 'warning', message: 'Straight apostrophe/quote (\') in text — House Style prefers curly ’ or prime ′.' });
      } else {
        if (/[“”‘’]/.test(ln)) issues.push({ line: curLine, code: 'TYPO-QUOTE', severity: 'warning', message: 'Curly quotation mark found — straight-quote style selected.' });
      }
      if (/\.\.\./.test(ln)) {
        issues.push({ line: curLine, code: 'TYPO-ELLIPSIS', severity: 'warning', message: 'ASCII three dots (...) found — use Unicode horizontal ellipsis (…).' });
      }
      if (spaceBeforeEllipsis && /\S…/.test(ln)) {
        issues.push({ line: curLine, code: 'TYPO-ELLIPSIS-SP', severity: 'warning', message: 'Missing space before ellipsis (…), per active Style Guide setting.' });
      } else if (!spaceBeforeEllipsis && /\s…/.test(ln)) {
        issues.push({ line: curLine, code: 'TYPO-ELLIPSIS-SP', severity: 'warning', message: 'Extra space before ellipsis (…), per active Style Guide setting.' });
      }
      if (/--/.test(ln)) {
        issues.push({ line: curLine, code: 'TYPO-DASH', severity: 'warning', message: 'Double hyphen (--) found — consider an em dash (—).' });
      }
    }
    lineNum += lines.length - 1;
  }
  return issues;
}

export function fixBookTypography(text, ext, opts = {}) {
  const quoteStyle = opts.quoteStyle || 'curly'; // 'curly' | 'straight'
  const spaceBeforeEllipsis = Boolean(opts.spaceBeforeEllipsis);
  const fixDashes = opts.fixDashes !== false;
  const isMarkup = ['.xhtml', '.html', '.htm', '.xml'].includes((ext || '').toLowerCase());
  const src = String(text || '');
  const parts = isMarkup ? src.split(/(<[^>]+>)/g) : [src];
  let inSkipTag = false;

  const transformText = (t) => {
    let s = t;
    // Ellipsis normalization
    s = s.replace(/\.\.\./g, '…');
    if (spaceBeforeEllipsis) {
      s = s.replace(/(\S)…/g, '$1 …');
    } else {
      s = s.replace(/[ \t]+…/g, '…');
    }
    if (fixDashes) {
      s = s.replace(/\s*---\s*/g, '—').replace(/\s*--\s*/g, '—');
    }
    if (quoteStyle === 'curly') {
      // Feet/inches primes first: 5'7'' or 5'7"
      s = s.replace(/(\d)''/g, '$1″').replace(/(\d)"/g, '$1″').replace(/(\d)'/g, '$1′');
      // Opening & closing double quotes
      s = s.replace(/(^|[\s(\[{—–])"/g, '$1“').replace(/"/g, '”');
      // Opening & closing single quotes / apostrophes
      s = s.replace(/(^|[\s(\[{—–])'/g, '$1‘').replace(/'/g, '’');
    } else {
      s = s.replace(/[“”]/g, '"').replace(/[‘’]/g, "'");
    }
    return s;
  };

  for (let i = 0; i < parts.length; i++) {
    const chunk = parts[i];
    if (!chunk) continue;
    if (isMarkup && chunk.startsWith('<')) {
      const low = chunk.toLowerCase();
      if (/^<(script|style|code|pre)\b/.test(low)) inSkipTag = true;
      else if (/^<\/(script|style|code|pre)\b/.test(low)) inSkipTag = false;
      continue;
    }
    if (!inSkipTag) {
      parts[i] = transformText(chunk);
    }
  }
  return parts.join('');
}
