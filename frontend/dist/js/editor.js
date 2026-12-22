// Lightweight zero-dependency syntax highlighter (XHTML, CSS, JSON, Markdown, JS,
// Python, Perl, Visual Basic for Applications, Batch .cmd/.bat) + Markdown live preview renderer.

export function escapeHTML(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function detectLanguageLabel(ext) {
  switch ((ext || '').toLowerCase()) {
    case '.xhtml': return 'XHTML';
    case '.html':
    case '.htm': return 'HTML';
    case '.xml':
    case '.opf':
    case '.ncx': return 'XML';
    case '.svg': return 'SVG';
    case '.css': return 'CSS';
    case '.json':
    case '.jsonc': return 'JSON';
    case '.md':
    case '.markdown': return 'Markdown';
    case '.js':
    case '.mjs':
    case '.cjs': return 'JavaScript';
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

export function highlightCode(text, ext) {
  const safe = escapeHTML(text);
  const e = (ext || '').toLowerCase();

  if (e === '.md' || e === '.markdown') {
    return safe
      .replace(/^(#{1,6}\s.*)$/gm, '<span class="syn-heading">$1</span>')
      .replace(/^(&gt;\s?.*)$/gm, '<span class="syn-quote">$1</span>')
      .replace(/^(```.*)$/gm, '<span class="syn-comment">$1</span>')
      .replace(/(\*\*[^*\n]+\*\*)/g, '<span class="syn-bold">$1</span>')
      .replace(/(^|[^*])(\*[^*\n]+\*)(?!\*)/g, '$1<span class="syn-italic">$2</span>')
      .replace(/(`[^`\n]+`)/g, '<span class="syn-code">$1</span>')
      .replace(/(\[[^\]]+\]\([^)]+\))/g, '<span class="syn-link">$1</span>')
      .replace(/^(\s*(?:[-*+]|\d+\.)\s)/gm, '<span class="syn-keyword">$1</span>');
  }

  if (e === '.xhtml' || e === '.html' || e === '.htm' || e === '.xml' || e === '.opf' || e === '.ncx' || e === '.svg') {
    return safe
      .replace(/(&lt;!--[\s\S]*?--&gt;)/g, '<span class="syn-comment">$1</span>')
      .replace(/(&lt;\/?[a-zA-Z0-9:_-]+)([\s\S]*?)(\/?&gt;)/g, (_, open, attrs, close) => {
        const hiAttrs = attrs.replace(/([a-zA-Z0-9:_-]+)(=)(&quot;[^&]*&quot;|"[^"]*"|'[^']*')/g,
          '<span class="syn-attr">$1</span>$2<span class="syn-string">$3</span>');
        return `<span class="syn-tag">${open}</span>${hiAttrs}<span class="syn-tag">${close}</span>`;
      });
  }

  if (e === '.css') {
    return safe
      .replace(/(\/\*[\s\S]*?\*\/)/g, '<span class="syn-comment">$1</span>')
      .replace(/([a-zA-Z-]+)(\s*:)/g, '<span class="syn-attr">$1</span>$2')
      .replace(/(#[0-9a-fA-F]{3,8}\b|\b\d+(?:\.\d+)?(?:px|em|rem|%|pt|in|vh|vw)?\b)/g, '<span class="syn-number">$1</span>');
  }

  if (e === '.json' || e === '.jsonc') {
    const m = maskTokens(safe, [
      ...(e === '.jsonc' ? [{ re: /\/\*[\s\S]*?\*\/|\/\/.*$/gm, cls: 'syn-comment' }] : []),
    ]);
    let s = m.text
      .replace(/("([^"\\]|\\.)*")(\s*:)/g, '<span class="syn-key">$1</span>$3')
      .replace(/(:\s*)("([^"\\]|\\.)*")/g, '$1<span class="syn-string">$2</span>')
      .replace(/\b(true|false|null)\b/g, '<span class="syn-keyword">$1</span>')
      .replace(/\b(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)\b/g, '<span class="syn-number">$1</span>');
    return m.restore(s);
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

  const fontStackMap = {
    sans: '"Roboto", -apple-system, BlinkMacSystemFont, "Segoe UI", Inter, Helvetica, sans-serif',
    serif: '"Literata", Georgia, "Times New Roman", serif',
    mono: '"Cascadia Mono", "Cascadia Code", Consolas, "Courier New", monospace',
  };
  const paperMap = {
    light: { bg: '#FFFFFF', fg: '#1F2328', muted: '#59636E', border: '#D1D9E0', codeBg: '#F6F8FA' },
    sepia: { bg: '#F7F1E3', fg: '#33281A', muted: '#6E5E49', border: '#DDD3BE', codeBg: '#EFE7D4' },
    dark:  { bg: '#1B1C1E', fg: '#E2E4E8', muted: '#9AA0A6', border: '#34373C', codeBg: '#25272B' },
  };
  const pal = paperMap[paper] || paperMap.light;
  const origin = (typeof window !== 'undefined' && window.location && window.location.origin) ? window.location.origin : '';

  const lines = String(md || '').replace(/\r\n/g, '\n').split('\n');
  let html = '';
  let para = [];
  let listType = '';
  let inCode = false;
  let codeLines = [];

  const inline = (s) => escapeHTML(s)
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/`([^`]+)`/g, '<code>$1</code>');

  const flushPara = () => {
    if (!para.length) return;
    html += `<p>${inline(para.join(' '))}</p>\n`;
    para = [];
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

  for (let idx = 0; idx < lines.length; idx++) {
    const raw = lines[idx];
    const t = raw.trim();
    if (t.startsWith('```')) {
      flushPara();
      closeList();
      if (!inCode) {
        inCode = true;
        codeLines = [];
      } else {
        html += `<pre><code>${escapeHTML(codeLines.join('\n'))}</code></pre>\n`;
        inCode = false;
      }
      continue;
    }
    if (inCode) {
      codeLines.push(raw);
      continue;
    }
    if (!t) {
      flushPara();
      closeList();
      continue;
    }
    // GFM Pipe Table: header row followed by | --- | --- | separator row
    if (t.includes('|') && idx + 1 < lines.length && isTableSep(lines[idx + 1])) {
      flushPara();
      closeList();
      const headers = splitTableCells(t);
      const aligns = parseTableAligns(lines[idx + 1]);
      idx += 2;
      const bodyRows = [];
      while (idx < lines.length) {
        const rowT = lines[idx].trim();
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
      closeList();
      const lvl = hMatch[1].length;
      html += `<h${lvl}>${inline(hMatch[2])}</h${lvl}>\n`;
      continue;
    }
    if (t.startsWith('> ')) {
      flushPara();
      closeList();
      html += `<blockquote><p>${inline(t.slice(2))}</p></blockquote>\n`;
      continue;
    }
    if (t === '---' || t === '***') {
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
    if (t.startsWith('- ') || t.startsWith('* ')) {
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
    html += `<pre><code>${escapeHTML(codeLines.join('\n'))}</code></pre>\n`;
  }
  flushPara();
  closeList();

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
      font-family: ${fontStackMap[fontChoice] || fontStackMap.sans};
      font-size: ${fontSize}px;
      line-height: 1.65;
    }
    main {
      max-width: 780px;
      margin: 0 auto;
      padding: 28px 34px 48px;
    }
    h1, h2, h3, h4 {
      font-weight: 600;
      line-height: 1.3;
      margin: 1.35em 0 0.5em;
    }
    h1 { font-size: 1.9em; border-bottom: 1px solid ${pal.border}; padding-bottom: 0.25em; }
    h2 { font-size: 1.45em; border-bottom: 1px solid ${pal.border}; padding-bottom: 0.2em; }
    h3 { font-size: 1.2em; }
    p { margin: 0 0 0.9em; }
    a { color: #D31F26; text-decoration: none; }
    a:hover { text-decoration: underline; }
    ul, ol { padding-left: 1.6em; margin: 0 0 0.9em; }
    ul.md-tasks { list-style: none; padding-left: 0.4em; }
    blockquote { border-left: 3px solid #D31F26; margin: 1em 0; padding: 0.25em 1em; color: ${pal.muted}; background: ${pal.codeBg}; border-radius: 0 4px 4px 0; }
    pre { background: ${pal.codeBg}; border: 1px solid ${pal.border}; padding: 12px 14px; border-radius: 6px; overflow-x: auto; }
    code { font-family: "Cascadia Code", Consolas, monospace; font-size: 0.88em; background: ${pal.codeBg}; padding: 2px 5px; border-radius: 4px; }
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
