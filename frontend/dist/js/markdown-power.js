// Dedicated Markdown & Long-Form Authoring Enhancements
// Inspired by Typora, Obsidian, iA Writer, Bear, Zettlr & MarkText:
//  1. Focus Mode (dims surrounding paragraphs so the active paragraph shines)
//  2. Typewriter Scrolling (smoothly keeps active line vertically centered ~45%)
//  3. Smart Formatting Shortcuts (Ctrl+B bold, Ctrl+I italic, Ctrl+K link)
//  4. Paste-URL-Over-Selection ([selected text](url) in Markdown / <a href="url"> in XHTML)
//  5. Slash-Command Block Inserter ('/' at start of line in Markdown: /h1, /h2, /quote, /figure, /footnote, /table, /callout, /hr, /code)

import { escapeHTML } from './editor.js';

const SLASH_COMMANDS = [
  { cmd: '/h1', label: 'Heading 1', desc: '# Chapter Title', insert: '# ' },
  { cmd: '/h2', label: 'Heading 2', desc: '## Section Heading', insert: '## ' },
  { cmd: '/h3', label: 'Heading 3', desc: '### Subheading', insert: '### ' },
  { cmd: '/quote', label: 'Blockquote + Attribution', desc: '> Quote\n> —Author', insert: '> “Quote text here.”\n>\n> —Author Name\n' },
  { cmd: '/figure', label: 'Figure / Image', desc: '![Alt text](images/file.jpg)', insert: '![Descriptive alt text](images/figure.jpg)\n*Figure caption.*\n' },
  { cmd: '/footnote', label: 'Auto-Numbered Footnote', desc: '[^N] + bottom definition', action: 'footnote' },
  { cmd: '/hr', label: 'Scene Break / Divider', desc: '---', insert: '\n---\n\n' },
  { cmd: '/table', label: 'Markdown Table', desc: '2-column GFM table', insert: '| Column 1 | Column 2 |\n| --- | --- |\n| Value 1 | Value 2 |\n' },
  { cmd: '/callout', label: 'Editorial Callout Note', desc: '> [!NOTE]', insert: '> [!NOTE]\n> Editorial or archival note here.\n' },
  { cmd: '/code', label: 'Fenced Code Block', desc: '```xhtml ... ```', insert: '```xhtml\n\n```\n' },
];

// Smart XML/EPUB-3-Safe Entity Catalog (for instant '&' popup with search in XHTML/HTML/XML/Markdown)
export const SMART_ENTITIES = [
  { glyph: '&', xml: '&amp;', named: '&amp;', hex: '&#x26;', cp: 'U+0026', name: 'Ampersand (XML Core)', core: true },
  { glyph: '<', xml: '&lt;', named: '&lt;', hex: '&#x3C;', cp: 'U+003C', name: 'Less-Than Sign (XML Core)', core: true },
  { glyph: '>', xml: '&gt;', named: '&gt;', hex: '&#x3E;', cp: 'U+003E', name: 'Greater-Than Sign (XML Core)', core: true },
  { glyph: '"', xml: '&quot;', named: '&quot;', hex: '&#x22;', cp: 'U+0022', name: 'Double Quote (XML Core)', core: true },
  { glyph: "'", xml: '&apos;', named: '&apos;', hex: '&#x27;', cp: 'U+0027', name: 'Apostrophe (XML Core)', core: true },
  { glyph: '\u00A0', disp: 'NBSP', xml: '&#160;', named: '&nbsp;', hex: '&#xA0;', cp: 'U+00A0', name: 'No-Break Space (EPUB 3 Numeric)' },
  { glyph: '–', xml: '&#8211;', named: '&ndash;', hex: '&#x2013;', cp: 'U+2013', name: 'En Dash (Ranges & UK Clauses)' },
  { glyph: '—', xml: '&#8212;', named: '&mdash;', hex: '&#x2014;', cp: 'U+2014', name: 'Em Dash (Attributions & US Clauses)' },
  { glyph: '…', xml: '&#8230;', named: '&hellip;', hex: '&#x2026;', cp: 'U+2026', name: 'Horizontal Ellipsis' },
  { glyph: '“', xml: '&#8220;', named: '&ldquo;', hex: '&#x201C;', cp: 'U+201C', name: 'Left Double Quotation Mark' },
  { glyph: '”', xml: '&#8221;', named: '&rdquo;', hex: '&#x201D;', cp: 'U+201D', name: 'Right Double Quotation Mark' },
  { glyph: '‘', xml: '&#8216;', named: '&lsquo;', hex: '&#x2018;', cp: 'U+2018', name: 'Left Single Quotation Mark' },
  { glyph: '’', xml: '&#8217;', named: '&rsquo;', hex: '&#x2019;', cp: 'U+2019', name: 'Right Single Quote / Apostrophe' },
  { glyph: '′', xml: '&#8242;', named: '&prime;', hex: '&#x2032;', cp: 'U+2032', name: 'Single Prime (Feet / Minutes / ′76)' },
  { glyph: '″', xml: '&#8243;', named: '&Prime;', hex: '&#x2033;', cp: 'U+2033', name: 'Double Prime (Inches / Seconds)' },
  { glyph: '‴', xml: '&#8244;', named: '&tprime;', hex: '&#x2034;', cp: 'U+2034', name: 'Triple Prime' },
  { glyph: '⁗', xml: '&#8279;', named: '&qprime;', hex: '&#x2057;', cp: 'U+2057', name: 'Quadruple Prime' },
  { glyph: '\u2009', disp: 'THIN', xml: '&#8201;', named: '&thinsp;', hex: '&#x2009;', cp: 'U+2009', name: 'Thin Space' },
  { glyph: '\u202F', disp: 'NNBSP', xml: '&#8239;', named: '&#8239;', hex: '&#x202F;', cp: 'U+202F', name: 'Narrow No-Break Space (French ;?!)' },
  { glyph: '\u00AD', disp: 'SHY', xml: '&#173;', named: '&shy;', hex: '&#xAD;', cp: 'U+00AD', name: 'Soft Hyphen' },
  { glyph: '©', xml: '&#169;', named: '&copy;', hex: '&#xA9;', cp: 'U+00A9', name: 'Copyright Sign' },
  { glyph: '®', xml: '&#174;', named: '&reg;', hex: '&#xAE;', cp: 'U+00AE', name: 'Registered Trademark Sign' },
  { glyph: '™', xml: '&#8482;', named: '&trade;', hex: '&#x2122;', cp: 'U+2122', name: 'Trade Mark Sign' },
  { glyph: '℠', xml: '&#8480;', named: '&#8480;', hex: '&#x2120;', cp: 'U+2120', name: 'Service Mark Sign' },
  { glyph: '℗', xml: '&#8471;', named: '&#8471;', hex: '&#x2117;', cp: 'U+2117', name: 'Sound Recording Copyright' },
  { glyph: '£', xml: '&#163;', named: '&pound;', hex: '&#xA3;', cp: 'U+00A3', name: 'Pound Sterling (GBP)' },
  { glyph: '€', xml: '&#8364;', named: '&euro;', hex: '&#x20AC;', cp: 'U+20AC', name: 'Euro Sign (EUR)' },
  { glyph: '¥', xml: '&#165;', named: '&yen;', hex: '&#xA5;', cp: 'U+00A5', name: 'Yen / Yuan Sign (JPY/CNY)' },
  { glyph: '¢', xml: '&#162;', named: '&cent;', hex: '&#xA2;', cp: 'U+00A2', name: 'Cent Sign' },
  { glyph: '§', xml: '&#167;', named: '&sect;', hex: '&#xA7;', cp: 'U+00A7', name: 'Section Sign' },
  { glyph: '¶', xml: '&#182;', named: '&para;', hex: '&#xB6;', cp: 'U+00B6', name: 'Pilcrow / Paragraph Sign' },
  { glyph: '†', xml: '&#8224;', named: '&dagger;', hex: '&#x2020;', cp: 'U+2020', name: 'Dagger (Footnote)' },
  { glyph: '‡', xml: '&#8225;', named: '&Dagger;', hex: '&#x2021;', cp: 'U+2021', name: 'Double Dagger' },
  { glyph: '•', xml: '&#8226;', named: '&bull;', hex: '&#x2022;', cp: 'U+2022', name: 'Bullet' },
  { glyph: '·', xml: '&#183;', named: '&middot;', hex: '&#xB7;', cp: 'U+00B7', name: 'Middle Dot / Interpunct' },
  { glyph: '×', xml: '&#215;', named: '&times;', hex: '&#xD7;', cp: 'U+00D7', name: 'Multiplication Sign (5×8 in)' },
  { glyph: '÷', xml: '&#247;', named: '&divide;', hex: '&#xF7;', cp: 'U+00F7', name: 'Division Sign' },
  { glyph: '−', xml: '&#8722;', named: '&minus;', hex: '&#x2212;', cp: 'U+2212', name: 'Minus Sign' },
  { glyph: '±', xml: '&#177;', named: '&plusmn;', hex: '&#xB1;', cp: 'U+00B1', name: 'Plus-Minus Sign' },
  { glyph: '°', xml: '&#176;', named: '&deg;', hex: '&#xB0;', cp: 'U+00B0', name: 'Degree Sign' },
  { glyph: '½', xml: '&#189;', named: '&frac12;', hex: '&#xBD;', cp: 'U+00BD', name: 'Fraction One Half' },
  { glyph: '¼', xml: '&#188;', named: '&frac14;', hex: '&#xBC;', cp: 'U+00BC', name: 'Fraction One Quarter' },
  { glyph: '¾', xml: '&#190;', named: '&frac34;', hex: '&#xBE;', cp: 'U+00BE', name: 'Fraction Three Quarters' },
  { glyph: '«', xml: '&#171;', named: '&laquo;', hex: '&#xAB;', cp: 'U+00AB', name: 'Left Guillemet' },
  { glyph: '»', xml: '&#187;', named: '&raquo;', hex: '&#xBB;', cp: 'U+00BB', name: 'Right Guillemet' },
  { glyph: 'œ', xml: '&#339;', named: '&oelig;', hex: '&#x153;', cp: 'U+0153', name: 'Latin Small Ligature oe (homœopathy)' },
  { glyph: 'æ', xml: '&#230;', named: '&aelig;', hex: '&#xE6;', cp: 'U+00E6', name: 'Latin Small Ligature ae' },
  { glyph: '⁂', xml: '&#8258;', named: '&#8258;', hex: '&#x2042;', cp: 'U+2042', name: 'Asterism (Scene Break)' },
  { glyph: '❦', xml: '&#10086;', named: '&#10086;', hex: '&#x2766;', cp: 'U+2766', name: 'Floral Heart Fleuron' },
  { glyph: '←', xml: '&#8592;', named: '&larr;', hex: '&#x2190;', cp: 'U+2190', name: 'Leftwards Arrow' },
  { glyph: '→', xml: '&#8594;', named: '&rarr;', hex: '&#x2192;', cp: 'U+2192', name: 'Rightwards Arrow' },
];

let slashMenuEl = null;
let slashSelectedIdx = 0;
let slashRange = null; // { start, end }
let slashItems = [];

let entityMenuEl = null;
let entitySelectedIdx = 0;
let entityRange = null; // { start, end }
let entityItems = [];

export function closeSlashMenu() {
  if (slashMenuEl) {
    slashMenuEl.remove();
    slashMenuEl = null;
  }
  slashRange = null;
  slashItems = [];
}

export function closeEntityMenu() {
  if (entityMenuEl) {
    entityMenuEl.remove();
    entityMenuEl = null;
  }
  entityRange = null;
  entityItems = [];
}

// Compute active paragraph byte/line bounds and apply dimmed focus classes to rendered HTML lines
export function applyFocusModeHTML(renderedHTML, plainText, caretPos) {
  if (!plainText) return renderedHTML;
  const norm = String(plainText).replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const lines = norm.split('\n');
  // Find active line index
  let pos = 0;
  let activeLine = 0;
  for (let i = 0; i < lines.length; i++) {
    const end = pos + lines[i].length;
    if (caretPos <= end || i === lines.length - 1) {
      activeLine = i;
      break;
    }
    pos = end + 1;
  }
  // Expand to contiguous non-blank paragraph around activeLine
  let pStart = activeLine;
  let pEnd = activeLine;
  while (pStart > 0 && lines[pStart - 1].trim() !== '') pStart--;
  while (pEnd < lines.length - 1 && lines[pEnd + 1].trim() !== '') pEnd++;

  const htmlLines = renderedHTML.split('\n');
  return htmlLines.map((ln, idx) => {
    if (idx >= pStart && idx <= pEnd) {
      return `<span class="fm-active-line">${ln}</span>`;
    }
    return `<span class="fm-dim-line">${ln}</span>`;
  }).join('\n');
}

export function applyTypewriterScroll(editor, lineHeight) {
  if (!editor || !lineHeight) return;
  const text = editor.value || '';
  const caret = editor.selectionStart || 0;
  const lineIdx = text.slice(0, caret).split('\n').length - 1;
  const targetTop = Math.max(0, (lineIdx * lineHeight) - (editor.clientHeight * 0.44));
  editor.scrollTop = targetTop;
}

export function initMarkdownPowerFeatures(editor, hooks) {
  if (!editor) return;

  const isMarkdownActive = () => {
    const t = hooks.getActiveTab?.();
    if (!t || t.isBinary || (t.kind && t.kind !== 'file')) return false;
    return /\.(?:md|markdown)$/i.test(t.ext || t.name || '');
  };
  const isXHTMLActive = () => {
    const t = hooks.getActiveTab?.();
    if (!t || t.isBinary || (t.kind && t.kind !== 'file')) return false;
    return /\.(?:xhtml|html|htm|xml)$/i.test(t.ext || t.name || '');
  };

  // 1. Smart Paste-URL-Over-Selection: pasting https://... over selected text wraps it as a link!
  editor.addEventListener('paste', (e) => {
    const s = editor.selectionStart || 0;
    const en = editor.selectionEnd || 0;
    if (en <= s) return;
    const clip = (e.clipboardData?.getData('text/plain') || '').trim();
    if (!/^https?:\/\/\S+$/i.test(clip)) return;
    const sel = editor.value.slice(s, en);
    if (!sel.trim() || /\n/.test(sel)) return;

    if (isMarkdownActive()) {
      e.preventDefault();
      hooks.onReplaceRange?.(s, en, `[${sel}](${clip})`);
      hooks.toast?.('Wrapped selection as Markdown link [text](url)');
    } else if (isXHTMLActive()) {
      e.preventDefault();
      hooks.onReplaceRange?.(s, en, `<a href="${clip}">${sel}</a>`);
      hooks.toast?.('Wrapped selection as XHTML <a href="…"> link');
    }
  });

  // 2. Smart Ctrl+I (Italic) & Ctrl+K (Link) & Slash-Command / Smart Entity navigation
  editor.addEventListener('keydown', (e) => {
    // Smart Entity Popup keyboard control
    if (entityMenuEl) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        entitySelectedIdx = (entitySelectedIdx + 1) % Math.max(1, entityItems.length);
        renderEntityMenuRows();
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        entitySelectedIdx = (entitySelectedIdx - 1 + entityItems.length) % Math.max(1, entityItems.length);
        renderEntityMenuRows();
        return;
      }
      if (e.key === 'Enter' || e.key === 'Tab') {
        e.preventDefault();
        const chosen = entityItems[entitySelectedIdx];
        if (chosen) executeEntityInsert(chosen, false);
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        closeEntityMenu();
        return;
      }
    }

    // Slash menu keyboard control
    if (slashMenuEl) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        slashSelectedIdx = (slashSelectedIdx + 1) % Math.max(1, slashItems.length);
        renderSlashMenuRows();
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        slashSelectedIdx = (slashSelectedIdx - 1 + slashItems.length) % Math.max(1, slashItems.length);
        renderSlashMenuRows();
        return;
      }
      if (e.key === 'Enter' || e.key === 'Tab') {
        e.preventDefault();
        const chosen = slashItems[slashSelectedIdx];
        if (chosen) executeSlashCommand(chosen);
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        closeSlashMenu();
        return;
      }
    }

    const mod = e.ctrlKey || e.metaKey;
    if (!mod || e.altKey) return;
    const k = e.key.toLowerCase();

    if (k === 'i' && !e.shiftKey) {
      if (isMarkdownActive()) {
        e.preventDefault();
        hooks.onWrap?.('*', '*', 'italic');
      } else if (isXHTMLActive()) {
        e.preventDefault();
        hooks.onWrap?.('<em>', '</em>', 'italic');
      }
    } else if (k === 'k' && !e.shiftKey) {
      if (isMarkdownActive()) {
        e.preventDefault();
        hooks.onWrap?.('[', '](https://)', 'link text');
      } else if (isXHTMLActive()) {
        e.preventDefault();
        hooks.onWrap?.('<a href="https://">', '</a>', 'link text');
      }
    }
  });

  const executeSlashCommand = (item) => {
    const r = slashRange;
    closeSlashMenu();
    if (!r) return;
    if (item.action === 'footnote') {
      hooks.onReplaceRange?.(r.start, r.end, '');
      hooks.onInsertCitation?.();
      return;
    }
    hooks.onReplaceRange?.(r.start, r.end, item.insert || '');
  };

  const renderSlashMenuRows = () => {
    if (!slashMenuEl) return;
    slashMenuEl.innerHTML = `
      <div class="editor-ctx-head">Markdown Slash Commands (↑↓ · Enter · Esc)</div>
      ${slashItems.map((it, i) => `
        <button type="button" class="editor-ctx-item ${i === slashSelectedIdx ? 'ctx-bold slash-active' : ''}" data-sidx="${i}">
          <span><strong>${escapeHTML(it.cmd)}</strong> · ${escapeHTML(it.label)}</span>
          <span class="editor-ctx-kbd">${escapeHTML(it.desc)}</span>
        </button>
      `).join('')}
    `;
    slashMenuEl.querySelectorAll('[data-sidx]').forEach((b) => {
      b.addEventListener('mousedown', (ev) => {
        ev.preventDefault();
        const chosen = slashItems[Number(b.dataset.sidx)];
        if (chosen) executeSlashCommand(chosen);
      });
    });
  };

  // 3. Detect '/' at start of a line in Markdown to open the Slash-Command menu
  editor.addEventListener('input', () => {
    if (!isMarkdownActive()) {
      closeSlashMenu();
      return;
    }
    const val = editor.value || '';
    const pos = editor.selectionStart || 0;
    const lineStart = val.lastIndexOf('\n', pos - 1) + 1;
    const lineBefore = val.slice(lineStart, pos);
    const m = lineBefore.match(/^(\s*)\/([a-z0-9]*)$/i);
    if (!m) {
      closeSlashMenu();
      return;
    }
    const query = (m[2] || '').toLowerCase();
    const filtered = SLASH_COMMANDS.filter((c) => !query || c.cmd.slice(1).startsWith(query) || c.label.toLowerCase().includes(query));
    if (!filtered.length) {
      closeSlashMenu();
      return;
    }
    slashRange = { start: lineStart + m[1].length, end: pos };
    slashItems = filtered;
    slashSelectedIdx = Math.min(slashSelectedIdx, filtered.length - 1);

    if (!slashMenuEl) {
      slashMenuEl = document.createElement('div');
      slashMenuEl.className = 'editor-ctx-menu slash-cmd-menu';
      document.body.appendChild(slashMenuEl);
    }
    renderSlashMenuRows();

    const rect = editor.getBoundingClientRect();
    const lineIdx = val.slice(0, pos).split('\n').length - 1;
    const lh = hooks.getLineHeight?.() || 21;
    const top = Math.min(window.innerHeight - 280, Math.max(rect.top + 24, rect.top + (lineIdx * lh) - editor.scrollTop + lh + 6));
    const left = Math.min(window.innerWidth - 360, rect.left + 54);
    slashMenuEl.style.left = `${left}px`;
    slashMenuEl.style.top = `${top}px`;
  });

  // 4. Smart '&' Entity Autocomplete Popup with Live Search (XHTML, HTML, XML & Markdown)
  const executeEntityInsert = (item, useGlyph = false) => {
    const r = entityRange;
    closeEntityMenu();
    if (!r || !item) return;
    hooks.onReplaceRange?.(r.start, r.end, useGlyph ? item.glyph : item.xml);
  };

  const filterEntities = (q) => {
    const low = String(q || '').toLowerCase().trim();
    if (!low) return SMART_ENTITIES.slice(0, 14);
    return SMART_ENTITIES.filter((it) => (
      it.xml.toLowerCase().includes(low) ||
      it.named.toLowerCase().includes(low) ||
      it.hex.toLowerCase().includes(low) ||
      it.cp.toLowerCase().includes(low) ||
      it.name.toLowerCase().includes(low) ||
      it.glyph.toLowerCase() === low
    )).slice(0, 16);
  };

  const renderEntityMenuRows = (searchQuery = '') => {
    if (!entityMenuEl) return;
    entityMenuEl.innerHTML = `
      <div class="editor-ctx-head" style="display:flex;align-items:center;justify-content:space-between;gap:6px">
        <span>Smart XML/HTML Entities (↑↓ · Enter · Esc)</span>
        <button type="button" class="icon-mini" id="ent-open-charmap" title="Open Full Entities Table in Character Map" style="font-size:10px">Table ↗</button>
      </div>
      <div style="padding:4px 6px;border-bottom:1px solid var(--border)">
        <input type="text" id="ent-pop-search" value="${escapeHTML(searchQuery)}" placeholder="Search entity name, &amp;mdash;, #160, U+2014…" style="width:100%;font-size:11px;padding:3px 6px;background:var(--bg-input);color:var(--fg-strong);border:1px solid var(--border-strong);border-radius:3px"/>
      </div>
      <div style="max-height:240px;overflow-y:auto">
        ${entityItems.map((it, i) => `
          <div class="editor-ctx-item ${i === entitySelectedIdx ? 'ctx-bold slash-active' : ''}" data-eidx="${i}" style="display:flex;align-items:center;justify-content:space-between;gap:6px;cursor:pointer">
            <span style="display:flex;align-items:center;gap:6px;min-width:0">
              <strong style="display:inline-block;min-width:26px;text-align:center;color:var(--syn-entity,#BD93F9)">${escapeHTML(it.disp || it.glyph)}</strong>
              <code class="syn-entity">${escapeHTML(it.xml)}</code>
              <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:11px;opacity:0.88">${escapeHTML(it.name)}</span>
            </span>
            <span style="display:flex;align-items:center;gap:4px;flex-shrink:0">
              <span class="editor-ctx-kbd">${escapeHTML(it.named !== it.xml ? it.named : it.cp)}</span>
              <button type="button" class="icon-mini" data-eglyph="${i}" title="Insert raw UTF-8 glyph instead">UTF-8</button>
            </span>
          </div>
        `).join('') || '<div class="mini-card-sub" style="padding:8px">No matching entities.</div>'}
      </div>
    `;
    entityMenuEl.querySelector('#ent-open-charmap')?.addEventListener('mousedown', (ev) => {
      ev.preventDefault();
      closeEntityMenu();
      hooks.onOpenEntitiesTable?.();
    });
    const srch = entityMenuEl.querySelector('#ent-pop-search');
    srch?.addEventListener('input', (ev) => {
      const q = ev.target.value;
      entityItems = filterEntities(q);
      entitySelectedIdx = 0;
      renderEntityMenuRows(q);
      const nextInp = entityMenuEl?.querySelector('#ent-pop-search');
      if (nextInp) { nextInp.focus(); nextInp.setSelectionRange(q.length, q.length); }
    });
    srch?.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape') { ev.preventDefault(); closeEntityMenu(); editor.focus(); }
      else if (ev.key === 'ArrowDown') { ev.preventDefault(); entitySelectedIdx = (entitySelectedIdx + 1) % Math.max(1, entityItems.length); renderEntityMenuRows(srch.value); }
      else if (ev.key === 'ArrowUp') { ev.preventDefault(); entitySelectedIdx = (entitySelectedIdx - 1 + entityItems.length) % Math.max(1, entityItems.length); renderEntityMenuRows(srch.value); }
      else if (ev.key === 'Enter') { ev.preventDefault(); const ch = entityItems[entitySelectedIdx]; if (ch) executeEntityInsert(ch, false); }
    });
    entityMenuEl.querySelectorAll('[data-eglyph]').forEach((b) => {
      b.addEventListener('mousedown', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        const ch = entityItems[Number(b.dataset.eglyph)];
        if (ch) executeEntityInsert(ch, true);
      });
    });
    entityMenuEl.querySelectorAll('[data-eidx]').forEach((row) => {
      row.addEventListener('mousedown', (ev) => {
        ev.preventDefault();
        const ch = entityItems[Number(row.dataset.eidx)];
        if (ch) executeEntityInsert(ch, false);
      });
    });
  };

  editor.addEventListener('input', () => {
    if (!isXHTMLActive() && !isMarkdownActive()) {
      closeEntityMenu();
      return;
    }
    const val = editor.value || '';
    const pos = editor.selectionStart || 0;
    const before = val.slice(Math.max(0, pos - 24), pos);
    const em = before.match(/&(#?x?[a-zA-Z0-9]{0,16})$/);
    if (!em) {
      closeEntityMenu();
      return;
    }
    const query = em[1] || '';
    const matches = filterEntities(query);
    if (!matches.length) {
      closeEntityMenu();
      return;
    }
    entityRange = { start: pos - em[0].length, end: pos };
    entityItems = matches;
    entitySelectedIdx = Math.min(entitySelectedIdx, matches.length - 1);

    if (!entityMenuEl) {
      entityMenuEl = document.createElement('div');
      entityMenuEl.className = 'editor-ctx-menu slash-cmd-menu';
      entityMenuEl.style.minWidth = '380px';
      entityMenuEl.style.maxWidth = '460px';
      document.body.appendChild(entityMenuEl);
    }
    renderEntityMenuRows(query);

    const rect = editor.getBoundingClientRect();
    const lineIdx = val.slice(0, pos).split('\n').length - 1;
    const lh = hooks.getLineHeight?.() || 21;
    const top = Math.min(window.innerHeight - 310, Math.max(rect.top + 24, rect.top + (lineIdx * lh) - editor.scrollTop + lh + 6));
    const left = Math.min(window.innerWidth - 460, Math.max(rect.left + 44, rect.left + 120));
    entityMenuEl.style.left = `${left}px`;
    entityMenuEl.style.top = `${top}px`;
  });

  document.addEventListener('mousedown', (ev) => {
    if (entityMenuEl && !entityMenuEl.contains(ev.target) && ev.target !== editor) {
      closeEntityMenu();
    }
  });
  editor.addEventListener('blur', () => setTimeout(() => {
    closeSlashMenu();
    if (entityMenuEl && !entityMenuEl.contains(document.activeElement)) closeEntityMenu();
  }, 150));
}
