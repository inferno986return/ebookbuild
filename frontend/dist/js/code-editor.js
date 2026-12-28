// Dedicated Code Editor Engine for Ebookbuild Studio:
// - Undo-safe range replacement (preserves Ctrl+Z / Ctrl+Y across Tab, Shift+Tab, Enter, Backspace, Delete Line)
// - Multi-line & single-line Tab / Shift+Tab indentation
// - Smart Backspace outdent (deletes full indent stop in leading whitespace)
// - Delete Line (Ctrl+Shift+K), Duplicate Line (Ctrl+D), Move Lines Up/Down (Alt+Up / Alt+Down)
// - Motley Press / VS Code Smart Auto-Indent on Enter:
//     * Parent root tags (<html>, <head>, <body>, <!DOCTYPE, <?xml): 0 indent
//     * Standard body/head children (<h1>, <h2>, <p class="noindent">, <hr/>, etc.): 1 indent
//     * Continuation <p> tags & nested container children (<blockquote>, <ul>, <section>, etc.): 2+ indents
//     * Split between <tag>|</tag>: auto-expands onto indented middle line
// - Zero-drift Visible Whitespace overlay (SVG tab arrows → & radial-gradient space dots ·)

const XHTML_EXTS = new Set(['.xhtml', '.html', '.htm', '.xml', '.svg', '.opf', '.ncx', '.smil']);
const VOID_TAGS = new Set(['meta', 'link', 'br', 'hr', 'img', 'input', 'source', 'col', 'area', 'base', 'param', 'track', 'wbr']);
const PARENT_ROOT_RE = /^(<\?xml|<!doctype|<html\b|<\/html>|<\/head>|<\/body>)/i;
const ROOT_OPEN_RE = /^<(head|body)\b[^>]*>$/i;
const AUTO_PAIRS = { '(': ')', '[': ']', '{': '}', '"': '"' };
const CLOSING_PAIR_CHARS = new Set([')', ']', '}', '"']);
const TITLE_MINOR_WORDS = new Set(['a', 'an', 'and', 'as', 'at', 'but', 'by', 'for', 'in', 'nor', 'of', 'on', 'or', 'per', 'so', 'the', 'to', 'up', 'via', 'yet']);

// Mandatory / standard default attributes for EPUB 2.0.1 & EPUB 3+ XHTML/HTML tags when auto-closing bare <tag>
const EPUB_DEFAULT_TAG_COMPLETIONS = {
  a:      { insert: ' href=""></a>', caretOffset: 7 },
  img:    { insert: ' src="" alt="" />', caretOffset: 6, isVoid: true },
  link:   { insert: ' rel="stylesheet" type="text/css" href="" />', caretOffset: 40, isVoid: true },
  meta:   { insert: ' name="" content="" />', caretOffset: 7, isVoid: true },
  area:   { insert: ' shape="rect" coords="" href="" alt="" />', caretOffset: 22, isVoid: true },
  input:  { insert: ' type="text" name="" />', caretOffset: 7, isVoid: true },
  source: { insert: ' src="" type="" />', caretOffset: 6, isVoid: true },
  track:  { insert: ' src="" kind="subtitles" srclang="en" />', caretOffset: 6, isVoid: true },
  audio:  { insert: ' controls="controls" src=""></audio>', caretOffset: 26 },
  video:  { insert: ' controls="controls" src=""></video>', caretOffset: 26 },
  iframe: { insert: ' src="" title=""></iframe>', caretOffset: 6 },
  object: { insert: ' data="" type=""></object>', caretOffset: 7 },
  abbr:   { insert: ' title=""></abbr>', caretOffset: 8 },
  style:  { insert: ' type="text/css"></style>', caretOffset: 17 },
  script: { insert: ' type="text/javascript"></script>', caretOffset: 23 },
  time:   { insert: ' datetime=""></time>', caretOffset: 11 },
  bdo:    { insert: ' dir="ltr"></bdo>', caretOffset: 6 },
  br:     { insert: ' />', caretOffset: 3, isVoid: true },
  hr:     { insert: ' />', caretOffset: 3, isVoid: true },
};

// Undo-preserving textarea edit helper (WebView2 / Chromium safe, fast on bulk Replace All,
// and never double-dispatches 'input' events!). Returns true if an 'input' event was already fired.
export function replaceTextareaRange(input, start, end, text, nextSelStart = null, nextSelEnd = null, opts = {}) {
  const prevActive = opts.preserveFocus ? document.activeElement : null;
  const prevScrollTop = input.scrollTop;
  const prevScrollLeft = input.scrollLeft;
  const prevVal = input.value;
  const expectedChanged = start !== end || text.length > 0;
  const isHugeBulk = (end - start) > 16000 || text.length > 16000;

  let applied = false;
  let firedInput = false;
  // For small/normal edits, execCommand preserves native Ctrl+Z undo cleanly;
  // for huge bulk Replace All (>16KB), setRangeText avoids WebView2 execCommand stalls!
  if (!isHugeBulk) {
    input.focus({ preventScroll: true });
    input.setSelectionRange(start, end);
    try {
      if (text === '') {
        applied = document.execCommand('delete', false);
      } else {
        applied = document.execCommand('insertText', false, text);
      }
      if (applied && (!expectedChanged || input.value !== prevVal)) {
        firedInput = true;
      }
    } catch (_) {
      applied = false;
    }
  }
  if (!applied || (expectedChanged && input.value === prevVal)) {
    if (typeof input.setRangeText === 'function') {
      input.setRangeText(text, start, end, 'end');
    } else {
      input.value = input.value.slice(0, start) + text + input.value.slice(end);
    }
    input.dispatchEvent(new Event('input', { bubbles: true }));
    firedInput = true;
  }
  if (nextSelStart !== null) {
    const endPos = nextSelEnd !== null ? nextSelEnd : nextSelStart;
    input.setSelectionRange(nextSelStart, endPos);
  }
  if (opts.preserveScroll) {
    input.scrollTop = prevScrollTop;
    input.scrollLeft = prevScrollLeft;
  }
  if (prevActive && prevActive !== input && typeof prevActive.focus === 'function') {
    prevActive.focus({ preventScroll: true });
  }
  return firedInput;
}

export function getIndentUnit(indentStyle, indentSize) {
  return indentStyle === 'spaces' ? ' '.repeat(Number(indentSize) === 2 ? 2 : 4) : '\t';
}

// Return [blockStart, blockEnd] covering all full lines touched by selection [selStart, selEnd]
function getSelectedLineBounds(val, selStart, selEnd) {
  const lineStart = val.lastIndexOf('\n', Math.max(0, selStart) - 1) + 1;
  // If selection ends cleanly at column 0 of a later line, don't include that untouched trailing line
  let effectiveEnd = selEnd;
  if (selEnd > selStart && val[selEnd - 1] === '\n') {
    effectiveEnd = selEnd - 1;
  }
  let lineEnd = val.indexOf('\n', effectiveEnd);
  if (lineEnd === -1) lineEnd = val.length;
  return [lineStart, lineEnd];
}

// Indent single caret or every line in a selection (forceLineMode always indents full lines)
export function indentSelection(input, indentUnit, forceLineMode = false) {
  const val = input.value;
  const s = input.selectionStart ?? 0;
  const e = input.selectionEnd ?? s;

  const [blockStart, blockEnd] = getSelectedLineBounds(val, s, e);
  const isMultiLine = e > s && val.slice(s, e).includes('\n');
  const isWholeSingleLine = e > s && s === blockStart && e === blockEnd && blockEnd > blockStart;
  if (!forceLineMode && !isMultiLine && !isWholeSingleLine) {
    replaceTextareaRange(input, s, e, indentUnit, s + indentUnit.length, s + indentUnit.length);
    return;
  }

  const block = val.slice(blockStart, blockEnd);
  const lines = block.split('\n');
  const updated = lines.map((ln) => (ln.length > 0 || forceLineMode ? indentUnit + ln : ln)).join('\n');

  const firstAdded = (lines[0].length > 0 || forceLineMode) ? indentUnit.length : 0;
  const totalAdded = updated.length - block.length;
  replaceTextareaRange(input, blockStart, blockEnd, updated, s + firstAdded, e + totalAdded);
}

// Outdent current line or every line in a multi-line selection by 1 indent stop
export function outdentSelection(input, indentUnit, indentSize = 4) {
  const val = input.value;
  const s = input.selectionStart ?? 0;
  const e = input.selectionEnd ?? s;
  const [blockStart, blockEnd] = getSelectedLineBounds(val, s, e);
  const block = val.slice(blockStart, blockEnd);
  const lines = block.split('\n');

  let firstRemoved = 0;
  let totalRemoved = 0;
  const outLines = lines.map((ln, idx) => {
    let rem = 0;
    if (ln.startsWith('\t')) {
      rem = 1;
    } else if (ln.startsWith(indentUnit)) {
      rem = indentUnit.length;
    } else {
      const m = ln.match(/^ +/);
      if (m) rem = Math.min(m[0].length, indentSize);
    }
    if (idx === 0) firstRemoved = rem;
    totalRemoved += rem;
    return rem > 0 ? ln.slice(rem) : ln;
  });

  if (totalRemoved === 0) return;
  const updated = outLines.join('\n');
  const nextS = Math.max(blockStart, s - firstRemoved);
  const nextE = Math.max(nextS, e - totalRemoved);
  replaceTextareaRange(input, blockStart, blockEnd, updated, nextS, nextE);
}

// Delete the entire current line or all lines spanned by selection (VS Code Ctrl+Shift+K)
export function deleteSelectedLines(input) {
  const val = input.value;
  const s = input.selectionStart ?? 0;
  const e = input.selectionEnd ?? s;
  const [blockStart, blockEnd] = getSelectedLineBounds(val, s, e);

  let delStart = blockStart;
  let delEnd = blockEnd;
  if (delEnd < val.length && val[delEnd] === '\n') {
    delEnd += 1; // consume trailing newline
  } else if (delStart > 0 && val[delStart - 1] === '\n') {
    delStart -= 1; // last line of file: consume preceding newline
  }

  const nextPos = Math.min(delStart, val.length - (delEnd - delStart));
  replaceTextareaRange(input, delStart, delEnd, '', nextPos, nextPos);
}

// Smart Backspace: when caret is strictly inside leading indentation, delete one full indent stop cleanly
export function handleSmartBackspace(input, indentStyle, indentSize = 4) {
  const s = input.selectionStart ?? 0;
  const e = input.selectionEnd ?? s;
  if (s !== e || s === 0) return false;

  const val = input.value;
  const lineStart = val.lastIndexOf('\n', s - 1) + 1;
  const beforeCaretOnLine = val.slice(lineStart, s);

  // Only intercept if everything before the caret on this line is pure indentation whitespace
  if (!beforeCaretOnLine || !/^[ \t]+$/.test(beforeCaretOnLine)) return false;

  if (beforeCaretOnLine.endsWith('\t')) {
    replaceTextareaRange(input, s - 1, s, '', s - 1, s - 1);
    return true;
  }

  if (indentStyle === 'spaces') {
    const step = Number(indentSize) === 2 ? 2 : 4;
    const rem = beforeCaretOnLine.length % step || step;
    const count = Math.min(rem, beforeCaretOnLine.length);
    replaceTextareaRange(input, s - count, s, '', s - count, s - count);
    return true;
  }
  return false;
}

// Move current line or selected lines up (-1) or down (+1) (VS Code Alt+Up / Alt+Down)
export function moveSelectedLines(input, dir) {
  const val = input.value;
  const s = input.selectionStart ?? 0;
  const e = input.selectionEnd ?? s;
  const [blockStart, blockEnd] = getSelectedLineBounds(val, s, e);

  if (dir < 0) {
    if (blockStart === 0) return;
    const prevEnd = blockStart - 1;
    const prevStart = val.lastIndexOf('\n', prevEnd - 1) + 1;
    const prevLine = val.slice(prevStart, prevEnd);
    const curBlock = val.slice(blockStart, blockEnd);
    const swapped = curBlock + '\n' + prevLine;
    const shift = prevLine.length + 1;
    replaceTextareaRange(input, prevStart, blockEnd, swapped, s - shift, e - shift);
  } else {
    if (blockEnd >= val.length) return;
    const nextStart = blockEnd + 1;
    let nextEnd = val.indexOf('\n', nextStart);
    if (nextEnd === -1) nextEnd = val.length;
    const nextLine = val.slice(nextStart, nextEnd);
    const curBlock = val.slice(blockStart, blockEnd);
    const swapped = nextLine + '\n' + curBlock;
    const shift = nextLine.length + 1;
    replaceTextareaRange(input, blockStart, nextEnd, swapped, s + shift, e + shift);
  }
}

// Duplicate current line or selected lines (Ctrl+D)
export function duplicateSelectedLines(input) {
  const val = input.value;
  const s = input.selectionStart ?? 0;
  const e = input.selectionEnd ?? s;
  const [blockStart, blockEnd] = getSelectedLineBounds(val, s, e);
  const block = val.slice(blockStart, blockEnd);
  const nextS = blockEnd + 1 + (s - blockStart);
  const nextE = blockEnd + 1 + (e - blockStart);
  replaceTextareaRange(input, blockEnd, blockEnd, '\n' + block, nextS, nextE);
}

// Toggle line comment across all supported languages
export function toggleLineComment(input, ext) {
  const val = input.value;
  const s = input.selectionStart ?? 0;
  const e = input.selectionEnd ?? s;
  const [blockStart, blockEnd] = getSelectedLineBounds(val, s, e);
  const lines = val.slice(blockStart, blockEnd).split('\n');
  const lc = (ext || '').toLowerCase();

  const toggleOne = (line) => {
    const leadMatch = line.match(/^[ \t]*/);
    const lead = leadMatch ? leadMatch[0] : '';
    const body = line.slice(lead.length);
    const trimmed = body.trim();
    if (!trimmed) return line;
    if (lc === '.css') {
      return (trimmed.startsWith('/*') && trimmed.endsWith('*/'))
        ? lead + body.replace(/^\/\*\s?/, '').replace(/\s?\*\/$/, '')
        : `${lead}/* ${body} */`;
    }
    if (['.go', '.v', '.vsh', '.vv', '.js', '.mjs', '.cjs', '.php', '.phtml'].includes(lc)) {
      return trimmed.startsWith('//') ? lead + body.replace(/^\/\/\s?/, '') : `${lead}// ${body}`;
    }
    if (['.py', '.pyw', '.pl', '.pm', '.sh', '.bash'].includes(lc)) {
      return trimmed.startsWith('#') ? lead + body.replace(/^#\s?/, '') : `${lead}# ${body}`;
    }
    if (['.tex', '.latex', '.sty', '.cls', '.bib', '.lyx', '.ly', '.ily'].includes(lc)) {
      return trimmed.startsWith('%') ? lead + body.replace(/^%\s?/, '') : `${lead}% ${body}`;
    }
    if (['.vba', '.bas', '.cls', '.frm', '.vbs'].includes(lc)) {
      return trimmed.startsWith("'") ? lead + body.replace(/^'\s?/, '') : `${lead}' ${body}`;
    }
    if (['.cmd', '.bat'].includes(lc)) {
      return /^rem\b/i.test(trimmed) ? lead + body.replace(/^rem\s?/i, '') : `${lead}REM ${body}`;
    }
    return (trimmed.startsWith('<!--') && trimmed.endsWith('-->'))
      ? lead + body.replace(/^<!--\s?/, '').replace(/\s?-->$/, '')
      : `${lead}<!-- ${body} -->`;
  };

  const updated = lines.map(toggleOne).join('\n');
  replaceTextareaRange(input, blockStart, blockEnd, updated, blockStart, blockStart + updated.length);
}

export function wrapSelection(input, before, after, placeholder = '') {
  const s = input.selectionStart ?? input.value.length;
  const e = input.selectionEnd ?? input.value.length;
  const selected = input.value.slice(s, e) || placeholder;
  const replacement = before + selected + after;
  replaceTextareaRange(input, s, e, replacement, s + before.length, s + before.length + selected.length);
}

export function insertSnippet(input, snippet) {
  const s = input.selectionStart ?? input.value.length;
  const e = input.selectionEnd ?? input.value.length;
  replaceTextareaRange(input, s, e, snippet, s + snippet.length, s + snippet.length);
}

// Compute Motley Press / VS Code auto-indent for Enter key
export function computeAutoIndent(textBeforeCursor, textAfterCursor, ext, indentUnit = '\t') {
  const e = (ext || '').toLowerCase();
  const lastNL = textBeforeCursor.lastIndexOf('\n');
  const curLine = textBeforeCursor.slice(lastNL + 1);
  const leadingMatch = curLine.match(/^[ \t]*/);
  const curIndent = leadingMatch ? leadingMatch[0] : '';
  const trimmed = curLine.trim();
  const afterTrimmed = (textAfterCursor || '').trimStart();

  if (XHTML_EXTS.has(e)) {
    const low = trimmed.toLowerCase();
    // 1. Splitting directly between an opening tag and its matching closing tag: <tag>|</tag>
    const openBefore = low.match(/<([a-z][a-z0-9:-]*)\b[^>]*>$/);
    if (openBefore && !low.endsWith('/>') && afterTrimmed.toLowerCase().startsWith(`</${openBefore[1]}>`)) {
      const innerIndent = ROOT_OPEN_RE.test(trimmed) ? indentUnit : curIndent + indentUnit;
      const closeIndent = ROOT_OPEN_RE.test(trimmed) ? '' : curIndent;
      return { beforeCaret: '\n' + innerIndent, afterCaret: '\n' + closeIndent, trimLineWS: false };
    }

    // 2. Root parent declarations stay at column 0 (no tab)
    if (PARENT_ROOT_RE.test(low)) {
      return { beforeCaret: '\n', afterCaret: '', trimLineWS: false };
    }

    // 3. Opening <head> or <body> (parent tags at 0) -> standard children start at 1 indent
    if (ROOT_OPEN_RE.test(low)) {
      return { beforeCaret: '\n' + indentUnit, afterCaret: '', trimLineWS: false };
    }

    // 4. Pressing Enter on a blank / whitespace-only line trims that blank line and resets 2-tab continuation -> 1 tab
    if (!trimmed) {
      const next = curIndent.length >= indentUnit.length * 2 ? indentUnit : curIndent;
      return { beforeCaret: '\n' + next, afterCaret: '', trimLineWS: curIndent.length > 0 };
    }

    // 5. Unclosed opening container tag -> increase by +1 indent level (2+ tabs for nested tags)
    const openMatch = low.match(/^<([a-z][a-z0-9:-]*)\b[^>]*>$/);
    if (openMatch && !low.endsWith('/>')) {
      const tag = openMatch[1];
      if (!VOID_TAGS.has(tag) && !low.includes(`</${tag}>`)) {
        return { beforeCaret: '\n' + curIndent + indentUnit, afterCaret: '', trimLineWS: false };
      }
    }

    // 6. Motley Press paragraph continuation: complete <p ...>...</p> at 1 indent -> next line 2 indents
    if (/^<p\b[^>]*>.*<\/p>$/.test(low) && curIndent === indentUnit) {
      return { beforeCaret: '\n' + indentUnit + indentUnit, afterCaret: '', trimLineWS: false };
    }

    return { beforeCaret: '\n' + curIndent, afterCaret: '', trimLineWS: false };
  }

  // Brace/bracket auto-indent for CSS, JS, Go, PHP, JSON, V, LaTeX
  if (trimmed.endsWith('{') || trimmed.endsWith('[') || trimmed.endsWith('(')) {
    const closePair = trimmed.endsWith('{') ? '}' : trimmed.endsWith('[') ? ']' : ')';
    if (afterTrimmed.startsWith(closePair)) {
      return { beforeCaret: '\n' + curIndent + indentUnit, afterCaret: '\n' + curIndent, trimLineWS: false };
    }
    return { beforeCaret: '\n' + curIndent + indentUnit, afterCaret: '', trimLineWS: false };
  }
  return { beforeCaret: '\n' + curIndent, afterCaret: '', trimLineWS: !trimmed && curIndent.length > 0 };
}

// Unified keydown handler for the Studio Code Editor textarea
export function handleEditorKeydown(e, input, ctx) {
  const indentUnit = getIndentUnit(ctx.indentStyle, ctx.indentSize);

  // Tab / Shift+Tab (single-line AND multi-line selection safe!)
  if (e.key === 'Tab') {
    e.preventDefault();
    if (e.shiftKey) {
      outdentSelection(input, indentUnit, ctx.indentSize);
    } else {
      indentSelection(input, indentUnit, false);
    }
    return true;
  }

  // Ctrl+] / Ctrl+[: Always indent / outdent current line(s) regardless of caret position
  if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && (e.key === ']' || e.key === '[')) {
    e.preventDefault();
    if (e.key === ']') {
      indentSelection(input, indentUnit, true);
    } else {
      outdentSelection(input, indentUnit, ctx.indentSize);
    }
    return true;
  }

  // Ctrl+Shift+K: Delete entire line / selected lines (standard VS Code shortcut)
  if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    deleteSelectedLines(input);
    return true;
  }

  // Alt+Up / Alt+Down: Move line(s) up or down
  if (e.altKey && !e.ctrlKey && !e.metaKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
    e.preventDefault();
    moveSelectedLines(input, e.key === 'ArrowUp' ? -1 : 1);
    return true;
  }

  // Smart Backspace: delete empty auto-pair () [] {} "" OR full indent stop in leading whitespace
  if (e.key === 'Backspace' && !e.ctrlKey && !e.metaKey && !e.altKey) {
    const s = input.selectionStart ?? 0;
    const end = input.selectionEnd ?? s;
    if (s === end && s > 0 && s < input.value.length) {
      const prevCh = input.value[s - 1];
      const nextCh = input.value[s];
      if (AUTO_PAIRS[prevCh] && AUTO_PAIRS[prevCh] === nextCh) {
        e.preventDefault();
        replaceTextareaRange(input, s - 1, s + 1, '', s - 1, s - 1);
        return true;
      }
    }
    if (handleSmartBackspace(input, ctx.indentStyle, ctx.indentSize)) {
      e.preventDefault();
      return true;
    }
  }

  // Ctrl+Shift+J: Join selected lines (or current + next line)
  if ((e.ctrlKey || e.metaKey) && e.shiftKey && !e.altKey && e.key.toLowerCase() === 'j') {
    e.preventDefault();
    joinSelectedLines(input);
    return true;
  }

  // Auto-close XHTML/HTML/XML tags when typing '>' (with EPUB 2.0.1 & 3+ mandatory default attributes!)
  if (e.key === '>' && !e.ctrlKey && !e.metaKey && !e.altKey && XHTML_EXTS.has((ctx.ext || '').toLowerCase())) {
    const s = input.selectionStart ?? 0;
    const end = input.selectionEnd ?? s;
    if (s === end) {
      const before = input.value.slice(Math.max(0, s - 260), s);
      const openM = before.match(/<([a-zA-Z][a-zA-Z0-9:-]*)(\s[^<>]*)?$/);
      if (openM && !before.endsWith('/')) {
        const tag = openM[1];
        const tagLow = tag.toLowerCase();
        const attrPart = openM[2] || '';
        const hasAttrs = attrPart.trim().length > 0;
        const after = input.value.slice(end, end + tag.length + 4);
        const alreadyClosed = after.toLowerCase().startsWith(`</${tagLow}>`);

        // 1. Bare tag with EPUB 2.0.1 / 3+ mandatory default attributes (e.g. <a> -> <a href=""></a>, <img> -> <img src="" alt="" />)
        const defSpec = EPUB_DEFAULT_TAG_COMPLETIONS[tagLow];
        if (!hasAttrs && defSpec && !alreadyClosed) {
          e.preventDefault();
          const ins = attrPart.length > 0 ? defSpec.insert.trimStart() : defSpec.insert;
          const delta = attrPart.length > 0 ? defSpec.caretOffset - 1 : defSpec.caretOffset;
          replaceTextareaRange(input, s, end, ins, s + delta, s + delta);
          return true;
        }

        // 2. Void XHTML tags with existing attributes (e.g. <img src="cover.jpg"> -> ensure alt="" & valid XHTML '/>')
        if (VOID_TAGS.has(tagLow)) {
          if (tagLow === 'img' && !/\balt\s*=/i.test(attrPart)) {
            e.preventDefault();
            const prefix = before.endsWith(' ') ? '' : ' ';
            const ins = `${prefix}alt="" />`;
            const caretPos = s + prefix.length + 5;
            replaceTextareaRange(input, s, end, ins, caretPos, caretPos);
            return true;
          }
          e.preventDefault();
          const ins = before.endsWith(' ') ? '/>' : ' />';
          replaceTextareaRange(input, s, end, ins, s + ins.length, s + ins.length);
          return true;
        }

        // 3. Standard non-void XHTML element auto-close
        if (!alreadyClosed) {
          e.preventDefault();
          replaceTextareaRange(input, s, end, `></${tag}>`, s + 1, s + 1);
          return true;
        }
      }
    }
  }

  // Auto-close brackets & quotes ( ) [ ] { } " " and skip over existing closer
  if (!e.ctrlKey && !e.metaKey && !e.altKey && e.key.length === 1) {
    const s = input.selectionStart ?? 0;
    const end = input.selectionEnd ?? s;
    const nextCh = input.value[end] || '';
    if (CLOSING_PAIR_CHARS.has(e.key) && s === end && nextCh === e.key) {
      e.preventDefault();
      input.setSelectionRange(s + 1, s + 1);
      return true;
    }
    if (AUTO_PAIRS[e.key]) {
      const closeCh = AUTO_PAIRS[e.key];
      if (end > s) {
        // Wrap selection with pair cleanly (VS Code / Sublime style!)
        e.preventDefault();
        const selected = input.value.slice(s, end);
        replaceTextareaRange(input, s, end, e.key + selected + closeCh, s + 1, end + 1);
        return true;
      }
      if (!nextCh || /[\s)\]}><,.;:]/.test(nextCh)) {
        // Avoid auto-pairing quotes right after a word character (apostrophes/inches)
        const prevCh = s > 0 ? input.value[s - 1] : '';
        if (e.key !== '"' || !/[A-Za-z0-9]/.test(prevCh)) {
          e.preventDefault();
          replaceTextareaRange(input, s, end, e.key + closeCh, s + 1, s + 1);
          return true;
        }
      }
    }
  }

  // Smart Auto-Indent on Enter
  if (e.key === 'Enter' && !e.ctrlKey && !e.metaKey && !e.altKey) {
    e.preventDefault();
    const s = input.selectionStart ?? 0;
    const end = input.selectionEnd ?? s;
    const before = input.value.slice(0, s);
    const after = input.value.slice(end);
    const plan = computeAutoIndent(before, after, ctx.ext, indentUnit);

    let replaceStart = s;
    if (plan.trimLineWS) {
      const lineStart = before.lastIndexOf('\n') + 1;
      if (/^[ \t]+$/.test(before.slice(lineStart))) {
        replaceStart = lineStart;
      }
    }
    const fullInsert = plan.beforeCaret + plan.afterCaret;
    const caretPos = replaceStart + plan.beforeCaret.length;
    replaceTextareaRange(input, replaceStart, end, fullInsert, caretPos, caretPos);
    return true;
  }

  return false;
}

// Motley Press XHTML Formatter respecting user's Tabs/Spaces preference:
// - Root tags (<html>, <head>, <body>, etc.): 0 indent
// - Standard body tags (<h1>, <h2>, <p class="noindent">, etc.): 1 indent
// - Continuation <p> tags & nested children inside containers: 2+ indents
export function formatMotleyXHTMLSource(src, indentUnit = '\t') {
  const bodyMatch = String(src || '').match(/(<body\b[^>]*>)([\s\S]*?)(<\/body>)/i);
  if (!bodyMatch) return null;

  const lines = bodyMatch[2].replace(/\r\n/g, '\n').split('\n');
  const formatted = [];
  let resetIndent = true;
  let nestDepth = 0;
  const containerTags = new Set(['section', 'blockquote', 'ul', 'ol', 'div', 'figure', 'table', 'thead', 'tbody', 'tr', 'nav', 'aside', 'dl']);

  for (const raw of lines) {
    const line = raw.trim();
    if (!line) {
      resetIndent = true;
      if (formatted.length && formatted[formatted.length - 1] !== '') {
        formatted.push('');
      }
      continue;
    }
    const lower = line.toLowerCase();

    // Closing container tag decreases depth before emitting
    const closeM = lower.match(/^<\/([a-z][a-z0-9:-]*)>$/);
    if (closeM && containerTags.has(closeM[1])) {
      nestDepth = Math.max(0, nestDepth - 1);
      formatted.push(indentUnit.repeat(1 + nestDepth) + line);
      resetIndent = true;
      continue;
    }

    const isPara = lower.startsWith('<p>') || lower.startsWith('<p ');
    const hasMarginAbove = lower.includes('noindent') || lower.includes('top') || lower.includes('first');

    if (isPara) {
      const level = (resetIndent || hasMarginAbove) ? (1 + nestDepth) : (2 + nestDepth);
      formatted.push(indentUnit.repeat(level) + line);
      resetIndent = false;
    } else {
      const openM = lower.match(/^<([a-z][a-z0-9:-]*)\b[^>]*>$/);
      const isContainerOpen = openM && !lower.endsWith('/>') && containerTags.has(openM[1]) && !lower.includes(`</${openM[1]}>`);

      if (nestDepth === 0 && formatted.length && formatted[formatted.length - 1] !== '') {
        formatted.push('');
      }
      formatted.push(indentUnit.repeat(1 + nestDepth) + line);
      if (isContainerOpen) {
        nestDepth++;
      } else if (nestDepth === 0) {
        formatted.push('');
      }
      resetIndent = true;
    }
  }
  while (formatted.length && formatted[formatted.length - 1] === '') formatted.pop();

  return src.replace(bodyMatch[0], `${bodyMatch[1]}\n${formatted.join('\n')}\n${bodyMatch[3]}`);
}

// --- Notepad++ / UltraEdit / Sublime Line & Text Operations (all Undo-safe) ---

export function detectLineEnding(text) {
  return String(text || '').includes('\r\n') ? 'CRLF' : 'LF';
}

export function convertLineEndings(input, targetEOL) {
  const val = input.value;
  const normalized = val.replace(/\r\n/g, '\n');
  const next = targetEOL === 'CRLF' ? normalized.replace(/\n/g, '\r\n') : normalized;
  if (next === val) return false;
  const pos = input.selectionStart ?? 0;
  replaceTextareaRange(input, 0, val.length, next, Math.min(pos, next.length), Math.min(pos, next.length));
  return true;
}

export function convertIndentInDocument(input, targetStyle, indentSize = 4) {
  const step = Number(indentSize) === 2 ? 2 : 4;
  const spacesUnit = ' '.repeat(step);
  const val = input.value;
  const lines = val.split('\n');
  let changed = 0;

  const out = lines.map((ln) => {
    const m = ln.match(/^([ \t]+)/);
    if (!m) return ln;
    const lead = m[1];
    let nextLead = lead;
    if (targetStyle === 'spaces') {
      nextLead = lead.replace(/\t/g, spacesUnit);
    } else {
      // Expand any existing tabs to spaces first, then fold groups of `step` spaces into tabs
      const expanded = lead.replace(/\t/g, spacesUnit);
      const tabCount = Math.floor(expanded.length / step);
      const rem = expanded.length % step;
      nextLead = '\t'.repeat(tabCount) + ' '.repeat(rem);
    }
    if (nextLead !== lead) changed++;
    return nextLead + ln.slice(lead.length);
  });

  if (changed === 0) return 0;
  const updated = out.join('\n');
  const pos = Math.min(input.selectionStart ?? 0, updated.length);
  replaceTextareaRange(input, 0, val.length, updated, pos, pos);
  return changed;
}

export function trimTrailingWhitespace(input) {
  const val = input.value;
  let trimmed = 0;
  const updated = val.split('\n').map((ln) => {
    const next = ln.replace(/[ \t]+$/, '');
    if (next.length !== ln.length) trimmed++;
    return next;
  }).join('\n');
  if (trimmed === 0) return 0;
  const pos = Math.min(input.selectionStart ?? 0, updated.length);
  replaceTextareaRange(input, 0, val.length, updated, pos, pos);
  return trimmed;
}

export function sortSelectedLines(input, descending = false) {
  const val = input.value;
  const s = input.selectionStart ?? 0;
  const e = input.selectionEnd ?? s;
  const hasMulti = e > s && val.slice(s, e).includes('\n');
  const [blockStart, blockEnd] = hasMulti ? getSelectedLineBounds(val, s, e) : [0, val.length];
  const lines = val.slice(blockStart, blockEnd).split('\n');
  const sorted = [...lines].sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base', numeric: true }));
  if (descending) sorted.reverse();
  const updated = sorted.join('\n');
  if (updated === val.slice(blockStart, blockEnd)) return 0;
  replaceTextareaRange(input, blockStart, blockEnd, updated, blockStart, blockStart + updated.length);
  return lines.length;
}

export function removeDuplicateLines(input) {
  const val = input.value;
  const s = input.selectionStart ?? 0;
  const e = input.selectionEnd ?? s;
  const hasMulti = e > s && val.slice(s, e).includes('\n');
  const [blockStart, blockEnd] = hasMulti ? getSelectedLineBounds(val, s, e) : [0, val.length];
  const lines = val.slice(blockStart, blockEnd).split('\n');
  const seen = new Set();
  const unique = [];
  let removed = 0;
  for (const ln of lines) {
    if (seen.has(ln)) {
      removed++;
    } else {
      seen.add(ln);
      unique.push(ln);
    }
  }
  if (removed === 0) return 0;
  const updated = unique.join('\n');
  replaceTextareaRange(input, blockStart, blockEnd, updated, blockStart, blockStart + updated.length);
  return removed;
}

export function joinSelectedLines(input) {
  const val = input.value;
  const s = input.selectionStart ?? 0;
  const e = input.selectionEnd ?? s;
  let [blockStart, blockEnd] = getSelectedLineBounds(val, s, e);
  // If single line selected or caret collapsed, join current line with the next line
  if (!val.slice(blockStart, blockEnd).includes('\n')) {
    if (blockEnd >= val.length) return false;
    let nextEnd = val.indexOf('\n', blockEnd + 1);
    if (nextEnd === -1) nextEnd = val.length;
    blockEnd = nextEnd;
  }
  const lines = val.slice(blockStart, blockEnd).split('\n');
  const joined = lines.map((ln, i) => (i === 0 ? ln.replace(/[ \t]+$/, '') : ln.trim())).filter((x, i) => i === 0 || x.length > 0).join(' ');
  replaceTextareaRange(input, blockStart, blockEnd, joined, blockStart + joined.length, blockStart + joined.length);
  return true;
}

export function transformCase(input, mode) {
  const val = input.value;
  let s = input.selectionStart ?? 0;
  let e = input.selectionEnd ?? s;
  if (s === e) {
    // Expand to current word if no selection
    while (s > 0 && /[\w'-]/.test(val[s - 1])) s--;
    while (e < val.length && /[\w'-]/.test(val[e])) e++;
    if (s === e) return false;
  }
  const src = val.slice(s, e);
  let out = src;
  if (mode === 'upper') {
    out = src.toUpperCase();
  } else if (mode === 'lower') {
    out = src.toLowerCase();
  } else if (mode === 'title') {
    const words = src.split(/(\s+)/);
    const wordIndices = words.map((w, i) => (/\S/.test(w) ? i : -1)).filter((i) => i >= 0);
    const firstW = wordIndices[0];
    const lastW = wordIndices[wordIndices.length - 1];
    out = words.map((tok, i) => {
      if (!/\S/.test(tok)) return tok;
      const lower = tok.toLowerCase();
      const plain = lower.replace(/^[^a-z]+|[^a-z]+$/g, '');
      if (i !== firstW && i !== lastW && TITLE_MINOR_WORDS.has(plain)) {
        return lower;
      }
      return lower.replace(/[a-z]/, (c) => c.toUpperCase());
    }).join('');
  }
  if (out === src) return false;
  replaceTextareaRange(input, s, e, out, s, s + out.length);
  return true;
}

// --- Matching Bracket & HTML/XHTML Tag Pair Finder ---
function lineAtOffset(text, offset) {
  let ln = 1;
  for (let i = 0; i < offset && i < text.length; i++) {
    if (text.charCodeAt(i) === 10) ln++;
  }
  return ln;
}

export function findMatchingPair(text, pos, ext) {
  if (!text || text.length > 220000) return null;
  const openMap = { '(': ')', '[': ']', '{': '}' };
  const closeMap = { ')': '(', ']': '[', '}': '{' };

  // 1. Check bracket right at pos or pos - 1
  const probeIdx = (openMap[text[pos]] || closeMap[text[pos]]) ? pos
    : (pos > 0 && (openMap[text[pos - 1]] || closeMap[text[pos - 1]]) ? pos - 1 : -1);

  if (probeIdx >= 0) {
    const ch = text[probeIdx];
    if (openMap[ch]) {
      const target = openMap[ch];
      let depth = 0;
      for (let i = probeIdx; i < text.length; i++) {
        if (text[i] === ch) depth++;
        else if (text[i] === target) {
          depth--;
          if (depth === 0) {
            return {
              kind: 'bracket',
              name: `${ch}…${target}`,
              openStart: probeIdx,
              openEnd: probeIdx + 1,
              closeStart: i,
              closeEnd: i + 1,
              openLine: lineAtOffset(text, probeIdx),
              closeLine: lineAtOffset(text, i),
            };
          }
        }
      }
    } else if (closeMap[ch]) {
      const target = closeMap[ch];
      let depth = 0;
      for (let i = probeIdx; i >= 0; i--) {
        if (text[i] === ch) depth++;
        else if (text[i] === target) {
          depth--;
          if (depth === 0) {
            return {
              kind: 'bracket',
              name: `${target}…${ch}`,
              openStart: i,
              openEnd: i + 1,
              closeStart: probeIdx,
              closeEnd: probeIdx + 1,
              openLine: lineAtOffset(text, i),
              closeLine: lineAtOffset(text, probeIdx),
            };
          }
        }
      }
    }
  }

  // 2. Check XHTML/HTML/XML opening or closing tag enclosing caret
  if (!XHTML_EXTS.has((ext || '').toLowerCase())) return null;
  const lt = text.lastIndexOf('<', pos);
  if (lt < 0) return null;
  const gt = text.indexOf('>', lt);
  if (gt < 0 || pos > gt + 1) return null;
  const tagChunk = text.slice(lt, gt + 1);
  if (tagChunk.startsWith('<!--') || tagChunk.startsWith('<!') || tagChunk.startsWith('<?') || tagChunk.endsWith('/>')) return null;

  const isClose = tagChunk.startsWith('</');
  const m = tagChunk.match(/^<\/?([a-zA-Z][a-zA-Z0-9:-]*)/);
  if (!m) return null;
  const tagName = m[1].toLowerCase();
  if (VOID_TAGS.has(tagName)) return null;

  const tagRe = new RegExp(`<(\\/)?${tagName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?=[\\s/>])[^>]*>`, 'gi');
  if (!isClose) {
    tagRe.lastIndex = gt + 1;
    let depth = 1;
    let match;
    while ((match = tagRe.exec(text)) !== null) {
      if (match[0].endsWith('/>')) continue;
      if (match[1]) depth--;
      else depth++;
      if (depth === 0) {
        return {
          kind: 'tag',
          name: tagName,
          openStart: lt,
          openEnd: gt + 1,
          closeStart: match.index,
          closeEnd: match.index + match[0].length,
          openLine: lineAtOffset(text, lt),
          closeLine: lineAtOffset(text, match.index),
        };
      }
    }
  } else {
    // Scan backwards from lt using all matches before lt
    const matches = [];
    let match;
    while ((match = tagRe.exec(text)) !== null && match.index < lt) {
      if (!match[0].endsWith('/>')) matches.push(match);
    }
    let depth = 1;
    for (let i = matches.length - 1; i >= 0; i--) {
      if (matches[i][1]) depth++;
      else depth--;
      if (depth === 0) {
        return {
          kind: 'tag',
          name: tagName,
          openStart: matches[i].index,
          openEnd: matches[i].index + matches[i][0].length,
          closeStart: lt,
          closeEnd: gt + 1,
          openLine: lineAtOffset(text, matches[i].index),
          closeLine: lineAtOffset(text, lt),
        };
      }
    }
  }
  return null;
}

// Zero-drift visible whitespace & vertical indent guide decorator:
// Modes:
//   'all'      -> arrows (→) for all tabs + dots (·) for all spaces
//   'boundary' -> arrows (→) for all tabs + dots (·) for leading/trailing/multiple spaces
//   'off'      -> indent guides only (if enabled), no whitespace dots/arrows
// Uses CSS background images & inset box-shadow so zero pseudo-elements or width changes can ever shift caret alignment!
export function decorateWhitespaceHTML(highlightedHTML, mode = 'all', indentSize = 4, showIndentGuides = true, showWhitespaceInTags = false) {
  const hasWS = mode && mode !== 'off';
  if (!hasWS && !showIndentGuides) return highlightedHTML;
  // Performance safety cap on enormous single-line minified files (> 260 KB)
  if (highlightedHTML.length > 260000) return highlightedHTML;

  const step = Number(indentSize) === 2 ? 2 : 4;
  const decorateIndentLead = (leadStr) => {
    let out = '';
    let col = 0;
    for (let i = 0; i < leadStr.length; i++) {
      const ch = leadStr[i];
      if (ch === '\t') {
        const cls = hasWS
          ? (showIndentGuides ? 'ws-tab ws-guide' : 'ws-tab')
          : 'ws-guide';
        out += `<span class="${cls}">\t</span>`;
        col += step;
      } else {
        const isGuideCol = showIndentGuides && (col % step === 0);
        if (hasWS && isGuideCol) out += '<span class="ws-space ws-guide"> </span>';
        else if (hasWS) out += '<span class="ws-space"> </span>';
        else if (isGuideCol) out += '<span class="ws-guide"> </span>';
        else out += ' ';
        col++;
      }
    }
    return out;
  };

  let inDocTag = false;
  const decorateRest = (str, isLastTextChunk, rawChunk) => {
    if (!str || !hasWS) return str;
    if (showWhitespaceInTags) {
      if (mode === 'all') {
        return str
          .replace(/\t/g, '<span class="ws-tab">\t</span>')
          .replace(/ /g, '<span class="ws-space"> </span>');
      }
      if (mode === 'boundary') {
        let out = str
          .replace(/\t/g, '<span class="ws-tab">\t</span>')
          .replace(/ {2,}/g, (m) => m.replace(/ /g, '<span class="ws-space"> </span>'));
        if (isLastTextChunk && / $/.test(rawChunk) && !/ {2,}$/.test(rawChunk)) {
          out = out.replace(/ $/, '<span class="ws-space"> </span>');
        }
        return out;
      }
      return str;
    }

    // VS Code-style clean markup: skip grey space dots & tab arrows inside document <...> tags!
    const segs = str.split(/(&lt;|&gt;)/g);
    let out = '';
    for (let s = 0; s < segs.length; s++) {
      const seg = segs[s];
      if (!seg) continue;
      if (seg === '&lt;') {
        inDocTag = true;
        out += seg;
        continue;
      }
      if (seg === '&gt;') {
        inDocTag = false;
        out += seg;
        continue;
      }
      if (inDocTag) {
        out += seg;
        continue;
      }
      if (mode === 'all') {
        out += seg
          .replace(/\t/g, '<span class="ws-tab">\t</span>')
          .replace(/ /g, '<span class="ws-space"> </span>');
      } else if (mode === 'boundary') {
        let tmp = seg
          .replace(/\t/g, '<span class="ws-tab">\t</span>')
          .replace(/ {2,}/g, (m) => m.replace(/ /g, '<span class="ws-space"> </span>'));
        if (isLastTextChunk && s === segs.length - 1 && / $/.test(rawChunk) && !/ {2,}$/.test(rawChunk)) {
          tmp = tmp.replace(/ $/, '<span class="ws-space"> </span>');
        }
        out += tmp;
      } else {
        out += seg;
      }
    }
    return out;
  };

  return String(highlightedHTML || '').split('\n').map((line) => {
    const parts = line.split(/(<[^>]+>)/g);
    let inLeading = true;
    let lastTextIdx = -1;
    for (let i = 0; i < parts.length; i++) {
      if (parts[i] && !parts[i].startsWith('<')) lastTextIdx = i;
    }

    for (let i = 0; i < parts.length; i++) {
      const chunk = parts[i];
      if (!chunk || chunk.startsWith('<')) continue;

      let leadHTML = '';
      let rest = chunk;
      if (inLeading) {
        const leadM = chunk.match(/^[ \t]+/);
        if (leadM) {
          leadHTML = (!inDocTag || showWhitespaceInTags) ? decorateIndentLead(leadM[0]) : leadM[0];
          rest = chunk.slice(leadM[0].length);
        }
        if (rest.length > 0) inLeading = false;
      }

      if (rest.length > 0) {
        rest = decorateRest(rest, i === lastTextIdx, chunk);
      }
      parts[i] = leadHTML + rest;
    }
    return parts.join('');
  }).join('\n');
}
