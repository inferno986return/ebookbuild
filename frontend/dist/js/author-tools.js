// Wave B Authoring Power Tools:
// 1. Unicode Character Map (HTML entities, curly quotes, primes, Esperanto, polytonic Greek, Cyrillic, Hebrew, Arabic, NFO box drawing, emoji)
// 2. Universal OneNote-Style Notes Tab & Sidebar (Notebooks -> Sections -> Pages stored in SQLite)
// 3. CSS Class & ID IntelliSense Overlay Popup

import { api } from './api.js';
import { escapeHTML, renderMarkdownToHTML } from './editor.js';

// =============================================================================
// 1. UNICODE CHARACTER MAP (Unicode Blocks Default + By Language + Hyperglot Font Support + Literata Serif)
// =============================================================================
const UNICODE_BLOCKS = [
  { id: 'basic-latin', name: 'Basic Latin', start: 0x0020, end: 0x007E },
  { id: 'latin-1', name: 'Latin-1 Supplement', start: 0x00A0, end: 0x00FF },
  { id: 'latin-ext-a', name: 'Latin Extended-A', start: 0x0100, end: 0x017F },
  { id: 'latin-ext-b', name: 'Latin Extended-B', start: 0x0180, end: 0x024F },
  { id: 'spacing-mod', name: 'Spacing Modifier Letters', start: 0x02B0, end: 0x02FF },
  { id: 'greek', name: 'Greek and Coptic', start: 0x0370, end: 0x03FF },
  { id: 'cyrillic', name: 'Cyrillic (Modern & Pre-1918)', start: 0x0400, end: 0x04FF },
  { id: 'hebrew', name: 'Hebrew', start: 0x0590, end: 0x05FF },
  { id: 'arabic', name: 'Arabic', start: 0x0600, end: 0x06FF },
  { id: 'latin-ext-add', name: 'Latin Extended Additional', start: 0x1E00, end: 0x1EFF },
  { id: 'greek-ext', name: 'Greek Extended (Polytonic / Koine)', start: 0x1F00, end: 0x1FFF },
  { id: 'punctuation', name: 'General Punctuation', start: 0x2000, end: 0x206F },
  { id: 'super-sub', name: 'Superscripts and Subscripts', start: 0x2070, end: 0x209F },
  { id: 'currency', name: 'Currency Symbols', start: 0x20A0, end: 0x20CF },
  { id: 'letterlike', name: 'Letterlike & Number Forms', start: 0x2100, end: 0x218F },
  { id: 'arrows', name: 'Arrows', start: 0x2190, end: 0x21FF },
  { id: 'math-ops', name: 'Mathematical Operators', start: 0x2200, end: 0x22FF },
  { id: 'box-drawing', name: 'Box Drawing & Block Elements (NFO)', start: 0x2500, end: 0x259F },
  { id: 'geometric', name: 'Geometric Shapes', start: 0x25A0, end: 0x25FF },
  { id: 'misc-sym', name: 'Miscellaneous Symbols', start: 0x2600, end: 0x26FF },
  { id: 'dingbats', name: 'Dingbats & Book Ornaments', start: 0x2700, end: 0x27BF },
  { id: 'hiragana', name: 'Hiragana', start: 0x3040, end: 0x309F },
  { id: 'katakana', name: 'Katakana', start: 0x30A0, end: 0x30FF },
];

const NAMED_ENTITIES = {
  0x0022: ['&quot;', 'Quotation Mark'], 0x0026: ['&amp;', 'Ampersand'], 0x0027: ['&apos;', 'Apostrophe'],
  0x003C: ['&lt;', 'Less-Than Sign'], 0x003E: ['&gt;', 'Greater-Than Sign'],
  0x00A0: ['&nbsp;', 'No-Break Space'], 0x00A1: ['&iexcl;', 'Inverted Exclamation'], 0x00A2: ['&cent;', 'Cent Sign'],
  0x00A3: ['&pound;', 'Pound Sterling'], 0x00A5: ['&yen;', 'Yen Sign'], 0x00A7: ['&sect;', 'Section Sign'],
  0x00A9: ['&copy;', 'Copyright Sign'], 0x00AB: ['&laquo;', 'Left Guillemet'], 0x00AD: ['&shy;', 'Soft Hyphen'],
  0x00AE: ['&reg;', 'Registered Sign'], 0x00B0: ['&deg;', 'Degree Sign'], 0x00B1: ['&plusmn;', 'Plus-Minus Sign'],
  0x00B5: ['&micro;', 'Micro Sign'], 0x00B6: ['&para;', 'Pilcrow / Paragraph'], 0x00B7: ['&middot;', 'Middle Dot'],
  0x00BB: ['&raquo;', 'Right Guillemet'], 0x00BC: ['&frac14;', 'Fraction One Quarter'], 0x00BD: ['&frac12;', 'Fraction One Half'],
  0x00BE: ['&frac34;', 'Fraction Three Quarters'], 0x00BF: ['&iquest;', 'Inverted Question Mark'],
  0x00C6: ['&AElig;', 'Latin Capital Ligature AE'], 0x00DF: ['&szlig;', 'Latin Small Letter Sharp S'],
  0x00E6: ['&aelig;', 'Latin Small Ligature ae'], 0x00D7: ['&times;', 'Multiplication Sign'], 0x00F7: ['&divide;', 'Division Sign'],
  0x0152: ['&OElig;', 'Latin Capital Ligature OE'], 0x0153: ['&oelig;', 'Latin Small Ligature oe'],
  0x2009: ['&thinsp;', 'Thin Space'], 0x2013: ['&ndash;', 'En Dash'], 0x2014: ['&mdash;', 'Em Dash'],
  0x2018: ['&lsquo;', 'Left Single Quotation Mark'], 0x2019: ['&rsquo;', 'Right Single Quotation Mark'],
  0x201A: ['&sbquo;', 'Single Low-9 Quotation Mark'], 0x201C: ['&ldquo;', 'Left Double Quotation Mark'],
  0x201D: ['&rdquo;', 'Right Double Quotation Mark'], 0x201E: ['&bdquo;', 'Double Low-9 Quotation Mark'],
  0x2020: ['&dagger;', 'Dagger'], 0x2021: ['&Dagger;', 'Double Dagger'], 0x2022: ['&bull;', 'Bullet'],
  0x2026: ['&hellip;', 'Horizontal Ellipsis'], 0x202F: ['&#8239;', 'Narrow No-Break Space'],
  0x2030: ['&permil;', 'Per Mille Sign'], 0x2032: ['&prime;', 'Prime (Feet / Minutes)'], 0x2033: ['&Prime;', 'Double Prime (Inches / Seconds)'],
  0x2039: ['&lsaquo;', 'Single Left-Pointing Angle Quote'], 0x203A: ['&rsaquo;', 'Single Right-Pointing Angle Quote'],
  0x203B: ['&#8251;', 'Reference Mark'], 0x2042: ['&#8258;', 'Asterism (Scene Break)'],
  0x20AC: ['&euro;', 'Euro Sign'], 0x2116: ['&#8470;', 'Numero Sign'], 0x2117: ['&#8471;', 'Sound Recording Copyright'],
  0x2122: ['&trade;', 'Trade Mark Sign'], 0x2190: ['&larr;', 'Leftwards Arrow'], 0x2191: ['&uarr;', 'Upwards Arrow'],
  0x2192: ['&rarr;', 'Rightwards Arrow'], 0x2193: ['&darr;', 'Downwards Arrow'],
  0x221A: ['&radic;', 'Square Root'], 0x221E: ['&infin;', 'Infinity'], 0x2248: ['&asymp;', 'Almost Equal To'],
  0x2260: ['&ne;', 'Not Equal To'], 0x2264: ['&le;', 'Less-Than or Equal To'], 0x2265: ['&ge;', 'Greater-Than or Equal To'],
  0x2766: ['&#10086;', 'Floral Heart Fleuron'], 0x2767: ['&#10087;', 'Rotated Floral Heart Bullet'],
};

const CURATED_QUICK_SETS = [
  {
    id: 'book',
    label: 'Book Typography & Quotes',
    chars: '“”‘’′″—–…\u00A0\u202F\u2009\u00AD«»‹›„§¶†‡•·※⁂❦❧©®™℗',
  },
  {
    id: 'esperanto',
    label: 'Esperanto Supersignoj',
    chars: 'ĈĉĜĝĤĥĴĵŜŝŬŭ',
  },
  {
    id: 'nfo',
    label: 'NFO Box Drawing & Shading',
    chars: '╔═╗║╚╝╠╣╦╩╬┌─┐│└┘█▓▒░▀▄',
  },
  {
    id: 'emoji',
    label: 'Publishing & Studio Emoji',
    chars: '📖📚✒✍📄📑🔖🏷✅⚠⭐🔥🎵🌍',
  },
];

const CHARMAP_FONTS = [
  { id: 'literata', label: 'Literata (Default Book Serif)', css: '"Literata", Georgia, serif' },
  { id: 'charis', label: 'Charis SIL — Charter (Bundled Serif · SIL OFL)', css: '"Charis SIL", "Charter", Georgia, serif' },
  { id: 'vollkorn', label: 'Vollkorn (Bundled Serif)', css: '"Vollkorn", Georgia, serif' },
  { id: 'merriweather', label: 'Merriweather (Bundled Serif)', css: '"Merriweather", Georgia, serif' },
  { id: 'goudy', label: 'Sorts Mill Goudy (Bundled Serif)', css: '"Sorts Mill Goudy", Georgia, serif' },
  { id: 'roboto', label: 'Roboto (Bundled Sans-Serif)', css: '"Roboto", sans-serif' },
  { id: 'cascadia', label: 'Cascadia Mono (Bundled Mono)', css: '"Cascadia Mono", monospace' },
];

function codePointHex(cp) {
  return 'U+' + cp.toString(16).toUpperCase().padStart(4, '0');
}

function entityForCP(cp) {
  return NAMED_ENTITIES[cp] ? NAMED_ENTITIES[cp][0] : `&#x${cp.toString(16).toUpperCase()};`;
}

function labelForCP(cp) {
  if (NAMED_ENTITIES[cp]) return NAMED_ENTITIES[cp][1];
  const blk = UNICODE_BLOCKS.find((b) => cp >= b.start && cp <= b.end);
  return blk ? `${blk.name} · ${codePointHex(cp)}` : codePointHex(cp);
}

function displayGlyphLabel(cp) {
  if (cp === 0x0020) return 'SP';
  if (cp === 0x00A0) return 'NBSP';
  if (cp === 0x00AD) return 'SHY';
  if (cp >= 0x2000 && cp <= 0x200F) return `SP${(cp - 0x2000).toString(16).toUpperCase()}`;
  if (cp === 0x202F) return 'NNBSP';
  if (cp >= 0x2028 && cp <= 0x202E) return 'CTRL';
  if (cp >= 0x2060 && cp <= 0x206F) return 'FMT';
  return String.fromCodePoint(cp);
}

// Fast binary search on sorted inclusive cmap ranges [[start, end], ...]
function fontSupportsCP(ranges, cp) {
  if (!ranges || !ranges.length) return true;
  let lo = 0;
  let hi = ranges.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const r = ranges[mid];
    if (cp < r[0]) hi = mid - 1;
    else if (cp > r[1]) lo = mid + 1;
    else return true;
  }
  return false;
}

function countBlockCoverage(ranges, blk) {
  if (!ranges || !ranges.length) return { covered: 0, total: blk.end - blk.start + 1 };
  let covered = 0;
  const total = blk.end - blk.start + 1;
  for (let cp = blk.start; cp <= blk.end; cp++) {
    if (fontSupportsCP(ranges, cp)) covered++;
  }
  return { covered, total };
}

export async function renderCharMapTab(container, tab, hooks) {
  if (!tab.cmState) {
    tab.cmState = {
      mode: 'blocks',         // 'blocks' (default) | 'languages' | 'hyperglot' | 'curated'
      blockId: 'punctuation', // default to General Punctuation or Basic Latin (let's start at Basic Latin -> easy click to any block!)
      langCode: 'eo',
      langSort: 'support',    // 'support' | 'alpha' | 'script'
      fontId: 'literata',     // default to Literata serif for every glyph preview!
      customFontCSS: '',
      customFontFace: '',
      onlySupported: false,
      query: '',
      selectedCP: 0x2014,     // Em Dash default selection
      insertMode: 'char',     // 'char' | 'entity' | 'hex'
      report: null,
      loadedFontKey: '',
    };
    tab.cmState.blockId = 'basic-latin';
  }
  const st = tab.cmState;

  if (!st.report || (st.fontId !== '__custom__' && st.loadedFontKey !== st.fontId)) {
    try {
      st.report = await api.inspectBundledFontCoverage(st.fontId);
      st.loadedFontKey = st.fontId;
    } catch (_) {
      st.report = { fontName: 'Literata', ranges: [], languages: [], supportedCount: 0, partialCount: 0, totalLanguages: 0, totalMapped: 0, totalGlyphs: 0 };
    }
  }

  const rep = st.report || {};
  const ranges = rep.ranges || [];
  const langs = rep.languages || [];
  const fontPreset = CHARMAP_FONTS.find((f) => f.id === st.fontId);
  const previewFontCSS = st.fontId === '__custom__' && st.customFontCSS
    ? st.customFontCSS
    : (fontPreset ? fontPreset.css : '"Literata", Georgia, serif');

  const q = (st.query || '').trim().toLowerCase();
  const selCP = st.selectedCP || 0x2014;
  const selChar = String.fromCodePoint(selCP);
  const selEntity = entityForCP(selCP);
  const selHex = `&#x${selCP.toString(16).toUpperCase()};`;
  const selSupported = fontSupportsCP(ranges, selCP);
  const selBlock = UNICODE_BLOCKS.find((b) => selCP >= b.start && selCP <= b.end);

  const sortedLangs = langs.slice().sort((a, b) => {
    if (st.langSort === 'alpha') return a.name.localeCompare(b.name);
    if (st.langSort === 'script') return a.script.localeCompare(b.script) || a.name.localeCompare(b.name);
    const rank = { supported: 0, partial: 1, unsupported: 2 };
    return (rank[a.status] - rank[b.status]) || (b.coveragePct - a.coveragePct) || a.name.localeCompare(b.name);
  });

  const renderGlyphCell = (cp) => {
    const supported = fontSupportsCP(ranges, cp);
    if (st.onlySupported && !supported) return '';
    const ch = String.fromCodePoint(cp);
    const hex = codePointHex(cp);
    const disp = displayGlyphLabel(cp);
    const isSpecialLabel = disp.length > 2;
    return `
      <button type="button"
              class="charmap-cell ${cp === selCP ? 'active' : ''} ${supported ? '' : 'charmap-missing'}"
              data-cm-cp="${cp}"
              title="${escapeHTML(labelForCP(cp))} · ${hex} · ${escapeHTML(entityForCP(cp))}${supported ? '' : ` · Missing in ${rep.fontName || 'font'}`}">
        <span class="charmap-glyph ${isSpecialLabel ? 'charmap-glyph-tag' : ''}" style="font-family:${escapeHTML(previewFontCSS)}">${escapeHTML(disp)}</span>
        <span class="charmap-code">${hex.slice(2)}</span>
      </button>
    `;
  };

  let leftRailHTML = '';
  let centerHTML = '';

  if (st.mode === 'blocks') {
    const activeBlock = UNICODE_BLOCKS.find((b) => b.id === st.blockId) || UNICODE_BLOCKS[0];
    leftRailHTML = `
      <aside class="reader-toc" style="width:245px">
        <div class="reader-toc-head">Unicode Blocks (${UNICODE_BLOCKS.length})</div>
        <div class="reader-toc-list">
          ${UNICODE_BLOCKS.map((b) => {
            const cov = countBlockCoverage(ranges, b);
            const active = b.id === activeBlock.id && !q;
            const pillCls = cov.covered === 0 ? 'muted' : cov.covered >= cov.total * 0.8 ? 'clean' : 'warn';
            return `
              <button type="button" class="charmap-nav-item ${active ? 'active' : ''}" data-cm-block="${b.id}">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:4px">
                  <span style="font-weight:${active ? '600' : '400'};overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escapeHTML(b.name)}</span>
                  <span class="lib-val-pill ${pillCls}" style="font-size:9.5px">${cov.covered}/${cov.total}</span>
                </div>
                <div class="mini-card-sub" style="font-family:Consolas,monospace;font-size:10px">${codePointHex(b.start)}–${codePointHex(b.end)}</div>
              </button>
            `;
          }).join('')}
        </div>
      </aside>
    `;

    let cps = [];
    let heading = `${activeBlock.name} (${codePointHex(activeBlock.start)}–${codePointHex(activeBlock.end)})`;
    if (q) {
      heading = `Search Results for “${st.query}”`;
      // Hex direct lookup e.g. "2014" or "U+2014"
      const hexMatch = q.match(/^(?:u\+)?([0-9a-f]{2,6})$/i);
      if (hexMatch) {
        const parsed = parseInt(hexMatch[1], 16);
        if (parsed >= 0x20 && parsed <= 0x10FFFF) cps.push(parsed);
      }
      // Single pasted character lookup
      if (Array.from(st.query.trim()).length === 1) {
        const directCP = st.query.trim().codePointAt(0);
        if (directCP && !cps.includes(directCP)) cps.push(directCP);
      }
      // Search named entities and matching Unicode block names
      for (const [cpStr, [ent, name]] of Object.entries(NAMED_ENTITIES)) {
        const n = Number(cpStr);
        if (ent.toLowerCase().includes(q) || name.toLowerCase().includes(q)) {
          if (!cps.includes(n)) cps.push(n);
        }
      }
      for (const blk of UNICODE_BLOCKS) {
        if (blk.name.toLowerCase().includes(q)) {
          for (let cp = blk.start; cp <= blk.end && cps.length < 256; cp++) {
            if (!cps.includes(cp)) cps.push(cp);
          }
        }
      }
    } else {
      for (let cp = activeBlock.start; cp <= activeBlock.end; cp++) {
        cps.push(cp);
      }
    }

    const cellsHTML = cps.map(renderGlyphCell).join('');
    centerHTML = `
      <div class="lib-grid-scroll" style="flex:1">
        <div class="reader-toc-head" style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px">
          <span>${escapeHTML(heading)}</span>
          <label class="lib-desc-toggle"><input type="checkbox" id="cm-only-sup" ${st.onlySupported ? 'checked' : ''}/> Supported in ${escapeHTML(rep.fontName || 'Literata')} only</label>
        </div>
        <div class="charmap-grid">${cellsHTML || '<div class="mini-card-sub" style="padding:14px">No matching glyphs in this block for the active filter.</div>'}</div>
      </div>
    `;
  } else if (st.mode === 'languages') {
    const visibleLangs = sortedLangs.filter((l) => !q || l.name.toLowerCase().includes(q) || l.nativeName.toLowerCase().includes(q) || l.script.toLowerCase().includes(q) || l.code.toLowerCase() === q);
    const activeLang = visibleLangs.find((l) => l.code === st.langCode) || visibleLangs[0] || null;
    if (activeLang) st.langCode = activeLang.code;

    leftRailHTML = `
      <aside class="reader-toc" style="width:255px">
        <div class="reader-toc-head" style="display:flex;align-items:center;justify-content:space-between;gap:4px">
          <span>Languages (${visibleLangs.length})</span>
          <select id="cm-lang-sort" class="reader-select" style="font-size:10.5px;padding:1px 4px" title="Sort Languages">
            <option value="support" ${st.langSort === 'support' ? 'selected' : ''}>By Support</option>
            <option value="alpha" ${st.langSort === 'alpha' ? 'selected' : ''}>A → Z</option>
            <option value="script" ${st.langSort === 'script' ? 'selected' : ''}>By Script</option>
          </select>
        </div>
        <div class="reader-toc-list">
          ${visibleLangs.map((l) => {
            const pillCls = l.status === 'supported' ? 'clean' : l.status === 'partial' ? 'warn' : 'err';
            const badge = l.status === 'supported' ? '✓' : l.status === 'partial' ? `${l.coveragePct}%` : '✕';
            return `
              <button type="button" class="charmap-nav-item ${activeLang && l.code === activeLang.code ? 'active' : ''}" data-cm-lang="${escapeHTML(l.code)}">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:4px">
                  <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escapeHTML(l.name)}</span>
                  <span class="lib-val-pill ${pillCls}" style="font-size:9.5px">${badge}</span>
                </div>
                <div class="mini-card-sub">${escapeHTML(l.nativeName)} · ${escapeHTML(l.script)}</div>
              </button>
            `;
          }).join('')}
        </div>
      </aside>
    `;

    if (activeLang) {
      const baseCPs = Array.from(new Set(Array.from(activeLang.baseChars || '').map((c) => c.codePointAt(0))));
      const auxCPs = Array.from(new Set(Array.from(activeLang.auxChars || '').map((c) => c.codePointAt(0))));
      const pillCls = activeLang.status === 'supported' ? 'clean' : activeLang.status === 'partial' ? 'warn' : 'err';
      centerHTML = `
        <div class="lib-grid-scroll" style="flex:1">
          <div class="mini-card" style="margin-bottom:12px">
            <div class="mini-card-head">
              <span style="font-size:15px">${escapeHTML(activeLang.name)} <span class="mini-card-sub">(${escapeHTML(activeLang.nativeName)} · ${escapeHTML(activeLang.script)})</span></span>
              <span class="lib-val-pill ${pillCls}">${escapeHTML(rep.fontName || 'Literata')}: ${activeLang.status === 'supported' ? '✓ Fully Supported' : activeLang.status === 'partial' ? `◐ Partial (${activeLang.coveredCount}/${activeLang.totalBase})` : `✕ Unsupported (${activeLang.coveredCount}/${activeLang.totalBase})`}</span>
            </div>
            <div style="font-family:${escapeHTML(previewFontCSS)};font-size:18px;line-height:1.5;margin:8px 0 4px;color:var(--fg-strong)">${escapeHTML(activeLang.sample)}</div>
            ${activeLang.missingChars ? `<div class="mini-card-sub" style="color:var(--error);margin-top:4px">Missing base glyphs in ${escapeHTML(rep.fontName || 'font')}: <span style="font-size:14px">${escapeHTML(activeLang.missingChars)}</span></div>` : ''}
          </div>
          <div class="reader-toc-head">Base Orthography (${baseCPs.length} glyphs)</div>
          <div class="charmap-grid">${baseCPs.map(renderGlyphCell).join('')}</div>
          ${auxCPs.length ? `
            <div class="reader-toc-head">Auxiliary &amp; Punctuation (${auxCPs.length} glyphs)</div>
            <div class="charmap-grid">${auxCPs.map(renderGlyphCell).join('')}</div>
          ` : ''}
        </div>
      `;
    } else {
      centerHTML = '<div class="empty-state">No matching languages.</div>';
    }
  } else if (st.mode === 'hyperglot') {
    const supported = sortedLangs.filter((l) => l.status === 'supported');
    const partial = sortedLangs.filter((l) => l.status === 'partial');
    const unsupported = sortedLangs.filter((l) => l.status === 'unsupported');
    const renderLangCards = (arr, cls) => arr.map((l) => `
      <div class="mini-card" style="cursor:pointer;margin:0" data-hg-open-lang="${escapeHTML(l.code)}">
        <div class="mini-card-head">
          <span><strong>${escapeHTML(l.name)}</strong> <span class="mini-card-sub">(${escapeHTML(l.code)})</span></span>
          <span class="lib-val-pill ${cls}">${l.coveredCount}/${l.totalBase} (${l.coveragePct}%)</span>
        </div>
        <div style="font-family:${escapeHTML(previewFontCSS)};font-size:14px;margin-top:4px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escapeHTML(l.sample)}</div>
        ${l.missingChars ? `<div class="mini-card-sub" style="color:var(--error);margin-top:4px">Missing: ${escapeHTML(l.missingChars)}</div>` : `<div class="mini-card-sub" style="margin-top:4px">${escapeHTML(l.script)} · Complete base orthography</div>`}
      </div>
    `).join('');

    centerHTML = `
      <div class="lib-grid-scroll" style="flex:1">
        <div class="quote-box" style="margin-bottom:14px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px">
          <div>
            <strong style="font-size:14px">Hyperglot-Style Font Language Support — ${escapeHTML(rep.fontName || 'Literata')}</strong><br/>
            <span class="mini-card-sub">Parsed directly from SFNT <code>cmap</code> table: <strong>${(rep.totalMapped || 0).toLocaleString()}</strong> mapped Unicode codepoints (${(rep.totalGlyphs || 0).toLocaleString()} glyphs)</span>
          </div>
          <div style="display:flex;gap:6px">
            <span class="lib-val-pill clean">✓ ${supported.length} Supported</span>
            <span class="lib-val-pill warn">◐ ${partial.length} Partial</span>
            <span class="lib-val-pill err">✕ ${unsupported.length} Unsupported</span>
          </div>
        </div>
        <div class="reader-toc-head">Supported Languages (${supported.length})</div>
        <div class="css-ref-grid" style="margin:8px 0 16px">${renderLangCards(supported, 'clean') || '<div class="mini-card-sub">None</div>'}</div>
        ${partial.length ? `<div class="reader-toc-head">Partially Supported Languages (${partial.length})</div><div class="css-ref-grid" style="margin:8px 0 16px">${renderLangCards(partial, 'warn')}</div>` : ''}
        ${unsupported.length ? `<div class="reader-toc-head">Unsupported Languages (${unsupported.length})</div><div class="css-ref-grid" style="margin:8px 0 16px">${renderLangCards(unsupported, 'err')}</div>` : ''}
      </div>
    `;
  } else if (st.mode === 'entities') {
    const q = (st.query || '').trim().toLowerCase();
    const extraEntities = [
      [0x2034, '&tprime;', 'Triple Prime'], [0x2057, '&qprime;', 'Quadruple Prime'],
      [0x2120, '&#8480;', 'Service Mark Sign'], [0x2212, '&minus;', 'Minus Sign'],
      [0x2002, '&ensp;', 'En Space'], [0x2003, '&emsp;', 'Em Space'], [0x200B, '&#8203;', 'Zero-Width Space'],
      [0x20B9, '&#8377;', 'Indian Rupee Sign'], [0x20A9, '&#8361;', 'Korean Won Sign'],
    ];
    const xmlCore = new Set([0x0026, 0x003C, 0x003E, 0x0022, 0x0027]);
    const allEntries = Object.entries(NAMED_ENTITIES).map(([cpStr, [named, name]]) => ({
      cp: Number(cpStr),
      named,
      name,
    }));
    extraEntities.forEach(([cp, named, name]) => {
      if (!allEntries.some((x) => x.cp === cp)) allEntries.push({ cp, named, name });
    });
    allEntries.sort((a, b) => a.cp - b.cp);

    const rows = allEntries.filter((it) => {
      if (!q) return true;
      const dec = `&#${it.cp};`;
      const hex = `&#x${it.cp.toString(16).toUpperCase()};`;
      const ucp = `u+${it.cp.toString(16).padStart(4, '0')}`;
      return it.name.toLowerCase().includes(q)
        || it.named.toLowerCase().includes(q)
        || dec.includes(q)
        || hex.toLowerCase().includes(q)
        || ucp.includes(q)
        || String.fromCodePoint(it.cp).toLowerCase() === q;
    });

    centerHTML = `
      <div class="lib-grid-scroll" style="flex:1">
        <div class="reader-toc-head" style="margin-bottom:8px">XML &amp; HTML Entity Reference Table (${rows.length} entries · EPUB 3 Safe Numeric Codes Highlighted)</div>
        <table class="lib-meta-table" style="width:100%">
          <thead>
            <tr>
              <th>Glyph</th>
              <th>Entity Name</th>
              <th>EPUB 3 / XML Safe</th>
              <th>HTML4 Named</th>
              <th>Hex / Unicode</th>
              <th>Insert</th>
            </tr>
          </thead>
          <tbody>
            ${rows.map((it) => {
              const ch = String.fromCodePoint(it.cp);
              const xmlCode = xmlCore.has(it.cp) ? it.named : `&#${it.cp};`;
              const hexCode = `&#x${it.cp.toString(16).toUpperCase()};`;
              const ucp = `U+${it.cp.toString(16).toUpperCase().padStart(4, '0')}`;
              return `
                <tr>
                  <td style="font-size:17px;text-align:center;font-family:${escapeHTML(previewFontCSS)}">${escapeHTML(displayGlyphLabel(it.cp))}</td>
                  <td>${escapeHTML(it.name)} ${xmlCore.has(it.cp) ? '<span class="lib-val-pill clean" style="font-size:9.5px">XML Core</span>' : ''}</td>
                  <td><code class="syn-entity">${escapeHTML(xmlCode)}</code></td>
                  <td><code>${escapeHTML(it.named)}</code></td>
                  <td><code>${escapeHTML(hexCode)}</code> <span class="mini-card-sub">${ucp}</span></td>
                  <td style="white-space:nowrap">
                    <button type="button" class="small-btn" data-ent-ins="${escapeHTML(xmlCode)}">Code</button>
                    <button type="button" class="small-btn" data-ent-ins="${escapeHTML(ch)}">Glyph</button>
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    `;
  } else {
    centerHTML = `
      <div class="lib-grid-scroll" style="flex:1">
        ${CURATED_QUICK_SETS.map((g) => {
          const cps = Array.from(new Set(Array.from(g.chars).map((c) => c.codePointAt(0))));
          return `
            <div class="reader-toc-head" style="margin-top:6px">${escapeHTML(g.label)} (${cps.length})</div>
            <div class="charmap-grid">${cps.map(renderGlyphCell).join('')}</div>
          `;
        }).join('')}
      </div>
    `;
  }

  container.className = 'special-tab-view reader-shell';
  container.innerHTML = `
    ${st.customFontFace ? `<style>${st.customFontFace}</style>` : ''}
    <div class="reader-toolbar">
      <div class="reader-tb-group">
        <div class="seg-group" title="Character Map View Mode">
          <button class="seg-btn ${st.mode === 'blocks' ? 'active' : ''}" data-cm-mode="blocks">Unicode Blocks</button>
          <button class="seg-btn ${st.mode === 'languages' ? 'active' : ''}" data-cm-mode="languages">By Language</button>
          <button class="seg-btn ${st.mode === 'hyperglot' ? 'active' : ''}" data-cm-mode="hyperglot">Hyperglot Support (${rep.supportedCount || 0}/${rep.totalLanguages || 0})</button>
          <button class="seg-btn ${st.mode === 'entities' ? 'active' : ''}" data-cm-mode="entities">&amp; Entities Table</button>
          <button class="seg-btn ${st.mode === 'curated' ? 'active' : ''}" data-cm-mode="curated">Quick Sets</button>
        </div>
        <input type="text" id="cm-search" value="${escapeHTML(st.query)}" placeholder="Search U+2014, &mdash;, Greek, Esperanto…" style="width:210px;background:var(--bg-input);color:var(--fg-strong);border:1px solid var(--border-strong);border-radius:4px;padding:3px 8px;font-size:12px"/>
      </div>
      <div class="reader-tb-group">
        <span class="reader-book-sub">Preview &amp; Check Font:</span>
        <select id="cm-font" class="reader-select" title="Preview every glyph &amp; check Hyperglot language support in this font">
          ${CHARMAP_FONTS.map((f) => `<option value="${f.id}" ${st.fontId === f.id ? 'selected' : ''}>${escapeHTML(f.label)}</option>`).join('')}
          ${st.fontId === '__custom__' ? `<option value="__custom__" selected>Custom: ${escapeHTML(rep.fontName || 'Font')}</option>` : ''}
        </select>
        <button type="button" class="small-btn" id="cm-pick-font" title="Analyze any local .ttf / .otf / .woff font with Hyperglot">Check Font File…</button>
      </div>
    </div>

    <div class="lib-layout">
      ${leftRailHTML}
      ${centerHTML}

      <aside class="lib-inspector" style="width:280px">
        <div class="font-glyph-big" style="margin:4px auto 10px;text-align:center;font-family:${escapeHTML(previewFontCSS)}">${escapeHTML(displayGlyphLabel(selCP))}</div>
        <div style="text-align:center;font-weight:700;color:var(--fg-strong);margin-bottom:6px">${escapeHTML(labelForCP(selCP))}</div>
        <div style="text-align:center;margin-bottom:10px">
          <span class="lib-val-pill ${selSupported ? 'clean' : 'err'}">${selSupported ? `✓ Supported in ${escapeHTML(rep.fontName || 'Literata')}` : `✕ Missing in ${escapeHTML(rep.fontName || 'Literata')}`}</span>
        </div>
        <table class="lib-meta-table">
          <tr><td>Codepoint</td><td><code>${codePointHex(selCP)}</code> (${selCP})</td></tr>
          <tr><td>Block</td><td>${escapeHTML(selBlock ? selBlock.name : 'Unicode')}</td></tr>
          <tr><td>HTML Ref</td><td><code>${escapeHTML(selEntity)}</code></td></tr>
          <tr><td>XML Hex</td><td><code>${escapeHTML(selHex)}</code></td></tr>
        </table>
        <div class="field">
          <label>Insert Mode</label>
          <select id="cm-mode-ins">
            <option value="char" ${st.insertMode === 'char' ? 'selected' : ''}>Unicode Character (${escapeHTML(selChar)})</option>
            <option value="entity" ${st.insertMode === 'entity' ? 'selected' : ''}>HTML Entity (${escapeHTML(selEntity)})</option>
            <option value="hex" ${st.insertMode === 'hex' ? 'selected' : ''}>XML Hex (${escapeHTML(selHex)})</option>
          </select>
        </div>
        <button type="button" class="btn btn-primary btn-block" id="cm-insert-btn">Insert into Active Editor</button>
        <div style="height:6px"></div>
        <div class="field-row">
          <button type="button" class="btn" id="cm-copy-char">Copy Char</button>
          <button type="button" class="btn" id="cm-copy-ent">Copy Entity</button>
        </div>
        <p class="mini-card-sub" style="margin-top:10px;line-height:1.45">
          Double-click any glyph tile to insert directly into your editor. Dimmed tiles indicate glyphs absent from <strong>${escapeHTML(rep.fontName || 'Literata')}</strong>’s <code>cmap</code> table.
        </p>
      </aside>
    </div>
  `;

  const valueToInsert = (cp) => {
    if (st.insertMode === 'entity') return entityForCP(cp);
    if (st.insertMode === 'hex') return `&#x${cp.toString(16).toUpperCase()};`;
    return String.fromCodePoint(cp);
  };

  container.querySelectorAll('[data-cm-mode]').forEach((b) => {
    b.addEventListener('click', () => { st.mode = b.dataset.cmMode; renderCharMapTab(container, tab, hooks); });
  });
  container.querySelector('#cm-search').addEventListener('input', (e) => {
    st.query = e.target.value;
    renderCharMapTab(container, tab, hooks).then(() => {
      const inp = container.querySelector('#cm-search');
      if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
    });
  });
  container.querySelector('#cm-font').addEventListener('change', (e) => {
    st.fontId = e.target.value;
    if (st.fontId !== '__custom__') {
      st.customFontFace = '';
      st.customFontCSS = '';
    }
    renderCharMapTab(container, tab, hooks);
  });
  container.querySelector('#cm-pick-font').addEventListener('click', async () => {
    try {
      const customRep = await api.inspectCustomFontCoverageDialog();
      if (!customRep) return;
      const tok = `CMCustomFont-${Date.now()}`;
      st.fontId = '__custom__';
      st.loadedFontKey = '__custom__';
      st.report = customRep;
      st.customFontCSS = `"${tok}", "Literata", serif`;
      st.customFontFace = customRep.fontUrl
        ? `@font-face { font-family: "${tok}"; src: url("${customRep.fontUrl}"); font-display: swap; }`
        : '';
      hooks.toast(`Hyperglot analyzed "${customRep.fontName}": ${customRep.supportedCount}/${customRep.totalLanguages} languages supported`);
      renderCharMapTab(container, tab, hooks);
    } catch (err) {
      hooks.toast(`Font analysis failed: ${err}`);
    }
  });
  container.querySelector('#cm-only-sup')?.addEventListener('change', (e) => {
    st.onlySupported = Boolean(e.target.checked);
    renderCharMapTab(container, tab, hooks);
  });
  container.querySelector('#cm-lang-sort')?.addEventListener('change', (e) => {
    st.langSort = e.target.value;
    renderCharMapTab(container, tab, hooks);
  });
  container.querySelectorAll('[data-cm-block]').forEach((b) => {
    b.addEventListener('click', () => { st.blockId = b.dataset.cmBlock; st.query = ''; renderCharMapTab(container, tab, hooks); });
  });
  container.querySelectorAll('[data-cm-lang]').forEach((b) => {
    b.addEventListener('click', () => { st.langCode = b.dataset.cmLang; renderCharMapTab(container, tab, hooks); });
  });
  container.querySelectorAll('[data-ent-ins]').forEach((b) => {
    b.addEventListener('click', () => {
      const txt = b.dataset.entIns || '';
      if (!txt) return;
      if (hooks.insertIntoLastEditor) hooks.insertIntoLastEditor(txt);
      else navigator.clipboard?.writeText(txt).catch(() => {});
      hooks.toast?.(`Inserted ${txt}`);
    });
  });
  container.querySelectorAll('[data-hg-open-lang]').forEach((el) => {
    el.addEventListener('click', () => { st.mode = 'languages'; st.langCode = el.dataset.hgOpenLang; renderCharMapTab(container, tab, hooks); });
  });
  container.querySelector('#cm-mode-ins').addEventListener('change', (e) => {
    st.insertMode = e.target.value;
    renderCharMapTab(container, tab, hooks);
  });
  container.querySelectorAll('[data-cm-cp]').forEach((btn) => {
    const cp = Number(btn.dataset.cmCp);
    btn.addEventListener('click', () => { st.selectedCP = cp; renderCharMapTab(container, tab, hooks); });
    btn.addEventListener('dblclick', () => {
      const val = valueToInsert(cp);
      if (hooks.insertIntoLastCodeTab && hooks.insertIntoLastCodeTab(val)) {
        hooks.toast(`Inserted ${codePointHex(cp)} (${val})`);
      } else {
        navigator.clipboard?.writeText(val).catch(() => {});
        hooks.toast(`Copied ${val} to clipboard`);
      }
    });
  });
  container.querySelector('#cm-insert-btn').addEventListener('click', () => {
    const val = valueToInsert(selCP);
    if (hooks.insertIntoLastCodeTab && hooks.insertIntoLastCodeTab(val)) {
      hooks.toast(`Inserted ${codePointHex(selCP)} into editor`);
    } else {
      navigator.clipboard?.writeText(val).catch(() => {});
      hooks.toast(`Copied ${val} to clipboard`);
    }
  });
  container.querySelector('#cm-copy-char').addEventListener('click', () => {
    navigator.clipboard?.writeText(selChar).catch(() => {});
    hooks.toast(`Copied "${selChar}"`);
  });
  container.querySelector('#cm-copy-ent').addEventListener('click', () => {
    navigator.clipboard?.writeText(selEntity).catch(() => {});
    hooks.toast(`Copied ${selEntity}`);
  });
}

// =============================================================================
// 2. UNIVERSAL ONENOTE-STYLE NOTES TAB (SQLite Notebooks -> Sections -> Pages)
// =============================================================================
export async function renderNotesTab(container, tab, hooks) {
  if (!tab.notesState) {
    tab.notesState = { query: '', notebook: 'All Notebooks', notes: [], selectedId: null, preview: false, loaded: false };
  }
  const st = tab.notesState;
  if (!st.loaded) {
    try {
      st.notes = (await api.listNotes(st.query)) || [];
      st.loaded = true;
    } catch (_) {
      st.notes = [];
    }
  }

  const notebooks = Array.from(new Set(st.notes.map((n) => n.notebook || 'General'))).sort();
  const filtered = st.notebook === 'All Notebooks'
    ? st.notes
    : st.notes.filter((n) => (n.notebook || 'General') === st.notebook);
  let activeNote = filtered.find((n) => n.id === st.selectedId) || filtered[0] || null;
  if (activeNote) st.selectedId = activeNote.id;

  container.className = 'special-tab-view reader-shell';
  container.innerHTML = `
    <div class="reader-toolbar">
      <div class="reader-tb-group">
        <span class="reader-book-title">Studio Notes (OneNote-Style · SQLite)</span>
        <input type="text" id="nt-search" value="${escapeHTML(st.query)}" placeholder="Search notes &amp; tags…" style="width:200px;background:var(--bg-input);color:var(--fg-strong);border:1px solid var(--border-strong);border-radius:4px;padding:3px 8px;font-size:12px"/>
        <select id="nt-nb-filter" class="reader-select">
          <option value="All Notebooks" ${st.notebook === 'All Notebooks' ? 'selected' : ''}>All Notebooks (${notebooks.length})</option>
          ${notebooks.map((nb) => `<option value="${escapeHTML(nb)}" ${st.notebook === nb ? 'selected' : ''}>${escapeHTML(nb)}</option>`).join('')}
        </select>
      </div>
      <div class="reader-tb-group">
        <button type="button" class="small-btn" id="nt-new">+ New Page</button>
        <button type="button" class="small-btn ${st.preview ? 'active-btn' : ''}" id="nt-preview">${st.preview ? '✎ Edit' : '👁 Preview'}</button>
        ${activeNote ? '<button type="button" class="btn btn-primary" style="padding:3px 10px" id="nt-save">Save Note</button>' : ''}
      </div>
    </div>

    <div class="reader-body">
      <aside class="reader-toc" style="width:260px">
        <div class="reader-toc-head">Pages (${filtered.length})</div>
        <div class="reader-toc-list">
          ${filtered.map((n) => `
            <div class="ann-item ${activeNote && n.id === activeNote.id ? 'active-btn' : ''}" data-nt-id="${n.id}">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:4px">
                <strong style="font-size:12.5px;color:var(--fg-strong);overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${n.pinned ? '📌 ' : ''}${escapeHTML(n.title)}</strong>
              </div>
              <div class="mini-card-sub">${escapeHTML(n.notebook)} › ${escapeHTML(n.section)}</div>
              ${n.tags ? `<div class="mini-card-sub" style="color:var(--accent)">${escapeHTML(n.tags)}</div>` : ''}
            </div>
          `).join('') || '<div class="mini-card-sub" style="padding:10px">No notes yet. Click "+ New Page".</div>'}
        </div>
      </aside>

      <div class="font-studio-main" style="display:flex;flex-direction:column;gap:10px">
        ${activeNote ? `
          <div style="display:grid;grid-template-columns:1fr 1fr 1fr auto auto;gap:8px;align-items:end">
            <div class="field" style="margin:0"><label>Notebook</label><input type="text" id="nt-notebook" value="${escapeHTML(activeNote.notebook)}"/></div>
            <div class="field" style="margin:0"><label>Section</label><input type="text" id="nt-section" value="${escapeHTML(activeNote.section)}"/></div>
            <div class="field" style="margin:0"><label>Tags</label><input type="text" id="nt-tags" value="${escapeHTML(activeNote.tags || '')}" placeholder="epub, research, plot…"/></div>
            <label class="check-row" style="margin:0 0 6px"><input type="checkbox" id="nt-pin" ${activeNote.pinned ? 'checked' : ''}/> Pin</label>
            <button type="button" class="small-btn" id="nt-del" style="color:var(--error);margin-bottom:3px">Delete</button>
          </div>
          <div class="field" style="margin:0">
            <input type="text" id="nt-title" value="${escapeHTML(activeNote.title)}" style="font-size:16px;font-weight:700;padding:7px 10px"/>
          </div>
          ${st.preview
            ? `<iframe id="nt-md-frame" style="flex:1;width:100%;border:1px solid var(--border);border-radius:5px;background:#fff"></iframe>`
            : `<textarea id="nt-body" style="flex:1;min-height:300px;width:100%;background:var(--bg-input);color:var(--fg-strong);border:1px solid var(--border-strong);border-radius:5px;padding:12px;font-family:var(--editor-font-family);font-size:13.5px;line-height:1.6;resize:none">${escapeHTML(activeNote.content)}</textarea>`}
        ` : '<div class="empty-state">Click "+ New Page" to create your first universal note.</div>'}
      </div>
    </div>
  `;

  if (activeNote && st.preview) {
    const f = container.querySelector('#nt-md-frame');
    if (f) f.srcdoc = renderMarkdownToHTML(activeNote.content, { font: 'sans', paper: 'light', fontSize: 15 });
  }

  const reload = async (keepFocus = false) => {
    st.loaded = false;
    await renderNotesTab(container, tab, hooks);
    if (keepFocus) {
      const inp = container.querySelector('#nt-search');
      if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
    }
  };

  container.querySelector('#nt-search').addEventListener('input', (e) => {
    st.query = e.target.value;
    reload(true);
  });
  container.querySelector('#nt-nb-filter').addEventListener('change', (e) => {
    st.notebook = e.target.value;
    renderNotesTab(container, tab, hooks);
  });
  container.querySelector('#nt-preview').addEventListener('click', () => {
    if (activeNote && !st.preview) {
      activeNote.content = container.querySelector('#nt-body')?.value ?? activeNote.content;
    }
    st.preview = !st.preview;
    renderNotesTab(container, tab, hooks);
  });
  container.querySelector('#nt-new').addEventListener('click', async () => {
    const nb = st.notebook !== 'All Notebooks' ? st.notebook : (activeNote?.notebook || 'General');
    const sec = activeNote?.section || 'Quick Notes';
    const created = await api.saveNote({
      notebook: nb, section: sec, title: 'New Note', content: '# New Note\n\n', tags: '', pinned: false,
    });
    st.selectedId = created.id;
    st.preview = false;
    await reload();
    hooks.toast('Created new note page');
  });
  container.querySelectorAll('[data-nt-id]').forEach((el) => {
    el.addEventListener('click', () => {
      st.selectedId = Number(el.dataset.ntId);
      renderNotesTab(container, tab, hooks);
    });
  });

  if (activeNote) {
    container.querySelector('#nt-save')?.addEventListener('click', async () => {
      const payload = {
        id: activeNote.id,
        notebook: container.querySelector('#nt-notebook')?.value.trim() || 'General',
        section: container.querySelector('#nt-section')?.value.trim() || 'Quick Notes',
        title: container.querySelector('#nt-title')?.value.trim() || 'Untitled Note',
        tags: container.querySelector('#nt-tags')?.value.trim() || '',
        pinned: Boolean(container.querySelector('#nt-pin')?.checked),
        content: st.preview ? activeNote.content : (container.querySelector('#nt-body')?.value ?? activeNote.content),
      };
      await api.saveNote(payload);
      hooks.toast(`Saved "${payload.title}" to SQLite`);
      await reload();
    });
    container.querySelector('#nt-del')?.addEventListener('click', async () => {
      if (!window.confirm(`Delete note "${activeNote.title}"?`)) return;
      await api.deleteNote(activeNote.id);
      st.selectedId = null;
      hooks.toast('Deleted note');
      await reload();
    });
  }
}

// =============================================================================
// 3. CSS CLASS & ID INTELLISENSE POPUP (for class="..." and id="..." in XHTML)
// =============================================================================
export function detectHTMLClassOrIDContext(text, cursorPos) {
  const before = text.slice(Math.max(0, cursorPos - 200), cursorPos);
  const m = before.match(/\b(class|id)\s*=\s*(["'])([^"']*)$/i);
  if (!m) return null;
  const attr = m[1].toLowerCase();
  const inside = m[3];
  const lastSpace = inside.lastIndexOf(' ');
  const prefix = attr === 'class' ? inside.slice(lastSpace + 1) : inside;
  const start = cursorPos - prefix.length;
  // Find end of current token
  const after = text.slice(cursorPos);
  const endMatch = after.match(/^[A-Za-z0-9_-]*/);
  const end = cursorPos + (endMatch ? endMatch[0].length : 0);
  return { attr, prefix, start, end };
}

export function showCSSSymbolSuggestPopup(textarea, ctxInfo, cssSymbols, onInsert) {
  document.getElementById('studio-css-suggest')?.remove();
  const map = ctxInfo.attr === 'id' ? (cssSymbols?.ids || {}) : (cssSymbols?.classes || {});
  const names = Object.keys(map).sort();
  const pref = (ctxInfo.prefix || '').toLowerCase();
  const matches = names.filter((n) => !pref || n.toLowerCase().includes(pref)).slice(0, 40);
  if (!matches.length) return false;

  const rect = textarea.getBoundingClientRect();
  const pop = document.createElement('div');
  pop.id = 'studio-css-suggest';
  pop.className = 'reader-popover css-suggest-pop';
  pop.style.left = `${Math.min(window.innerWidth - 560, Math.max(12, rect.left + 40))}px`;
  pop.style.top = `${Math.min(window.innerHeight - 310, Math.max(40, rect.top + 48))}px`;

  let selIdx = 0;
  const render = () => {
    const activeName = matches[selIdx];
    const defs = map[activeName] || [];
    pop.innerHTML = `
      <div class="css-suggest-layout">
        <div class="css-suggest-list">
          ${matches.map((name, i) => `
            <button type="button" class="css-suggest-row ${i === selIdx ? 'active' : ''}" data-sym-i="${i}">
              <code>${ctxInfo.attr === 'id' ? '#' : '.'}${escapeHTML(name)}</code>
              <span class="mini-card-sub">${(map[name] || []).length} rule${(map[name] || []).length === 1 ? '' : 's'}</span>
            </button>
          `).join('')}
        </div>
        <div class="css-suggest-doc">
          <div class="css-doc-prop">${ctxInfo.attr === 'id' ? '#' : '.'}${escapeHTML(activeName)}</div>
          ${defs.map((d) => `
            <div class="mini-card" style="margin-top:6px">
              <div class="mini-card-head"><code>${escapeHTML(d.selector)}</code><span class="mini-card-sub">${escapeHTML(d.file)}:${d.line}</span></div>
              <div class="css-doc-syntax" style="margin-top:4px;white-space:pre-wrap">${escapeHTML(d.rules)}</div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
    pop.querySelectorAll('[data-sym-i]').forEach((btn) => {
      btn.addEventListener('mouseenter', () => { selIdx = Number(btn.dataset.symI); render(); });
      btn.addEventListener('click', () => {
        onInsert(ctxInfo.start, ctxInfo.end, matches[Number(btn.dataset.symI)]);
        pop.remove();
      });
    });
  };

  render();
  document.body.appendChild(pop);

  const onDocClick = (e) => {
    if (!pop.contains(e.target)) {
      pop.remove();
      document.removeEventListener('mousedown', onDocClick);
    }
  };
  document.addEventListener('mousedown', onDocClick);
  return true;
}

// VS Code / JetBrains-style Floating CSS Class & ID Hover Overlay with Instant Jump to CSS File
let _cssHoverPop = null;
let _cssHoverHideTimer = null;

export function hideCSSHoverOverlay(immediate = false) {
  if (_cssHoverHideTimer) {
    clearTimeout(_cssHoverHideTimer);
    _cssHoverHideTimer = null;
  }
  if (immediate) {
    if (_cssHoverPop) {
      _cssHoverPop.remove();
      _cssHoverPop = null;
    }
    return;
  }
  _cssHoverHideTimer = setTimeout(() => {
    if (_cssHoverPop) {
      _cssHoverPop.remove();
      _cssHoverPop = null;
    }
    _cssHoverHideTimer = null;
  }, 190);
}

export function isPointInsideCSSHoverOverlay(clientX, clientY) {
  if (!_cssHoverPop) return false;
  const r = _cssHoverPop.getBoundingClientRect();
  return clientX >= r.left - 6 && clientX <= r.right + 6 && clientY >= r.top - 6 && clientY <= r.bottom + 6;
}

function formatCSSRuleLines(rules) {
  return String(rules || '')
    .split(';')
    .map((s) => s.trim())
    .filter(Boolean)
    .map((decl) => {
      const colon = decl.indexOf(':');
      if (colon === -1) return `  ${escapeHTML(decl)};`;
      const prop = decl.slice(0, colon).trim();
      const val = decl.slice(colon + 1).trim();
      return `  <span class="syn-attr">${escapeHTML(prop)}</span>: <span class="syn-string">${escapeHTML(val)}</span>;`;
    })
    .join('\n');
}

export function showCSSHoverOverlay({ kind, name, defs = [], cssFiles = [], anchorRect, onJump, onCreateStub }) {
  if (_cssHoverHideTimer) {
    clearTimeout(_cssHoverHideTimer);
    _cssHoverHideTimer = null;
  }
  const key = `${kind}:${name}`;
  if (_cssHoverPop && _cssHoverPop.dataset.cssKey === key) return;
  if (_cssHoverPop) {
    _cssHoverPop.remove();
    _cssHoverPop = null;
  }

  const prefix = kind === 'id' ? '#' : '.';
  const defined = defs && defs.length > 0;
  const isAnchorOnlyID = kind === 'id' && !defined;
  const pop = document.createElement('div');
  pop.id = 'studio-css-hover-overlay';
  pop.dataset.cssKey = key;
  pop.className = 'studio-popover css-hover-overlay';

  pop.innerHTML = `
    <div class="pop-header">
      <span style="display:flex;align-items:center;gap:6px;min-width:0">
        <code style="font-size:13px;font-weight:700;color:var(--fg-strong)">${escapeHTML(prefix + name)}</code>
        <span class="lib-val-pill ${defined ? 'clean' : (isAnchorOnlyID ? 'muted' : 'err')}">${defined ? `${defs.length} CSS rule${defs.length === 1 ? '' : 's'}` : (isAnchorOnlyID ? 'Anchor / Element ID' : 'Undefined in CSS')}</span>
      </span>
      <span style="display:flex;align-items:center;gap:4px">
        <span class="mini-card-sub" style="font-size:10px">${defined ? 'Ctrl+Click to jump' : (isAnchorOnlyID ? 'No CSS required' : 'Missing class')}</span>
        <button type="button" class="pop-close" title="Close">×</button>
      </span>
    </div>
    <div class="css-hover-body">
      ${defined ? defs.map((d, idx) => `
        <div class="css-hover-rule-card">
          <div class="css-hover-rule-head">
            <span class="css-hover-file" title="${escapeHTML(d.file)}">${escapeHTML(d.file.split('/').pop())} <span class="mini-card-sub">Ln ${d.line}</span></span>
            <div style="display:flex;gap:4px">
              <button type="button" class="small-btn css-hover-copy" data-hcopy="${idx}" title="Copy CSS rule">Copy</button>
              <button type="button" class="btn btn-primary css-hover-jump" style="padding:2px 8px;font-size:11px" data-hjump="${idx}" title="Open ${escapeHTML(d.file)} at line ${d.line}">→ Jump to CSS (Ln ${d.line})</button>
            </div>
          </div>
          <pre class="css-hover-code"><span class="syn-tag">${escapeHTML(d.selector)}</span> {\n${formatCSSRuleLines(d.rules)}\n}</pre>
        </div>
      `).join('') : `
        <div class="css-hover-rule-card">
          <p class="mini-card-sub" style="margin:0 0 8px;line-height:1.45">
            ${isAnchorOnlyID
              ? `Element anchor <code>id="${escapeHTML(name)}"</code> — used to target links (<code>href="#${escapeHTML(name)}"</code>), TOC entries, footnotes, and ARIA references. A CSS <code>#${escapeHTML(name)}</code> rule is completely optional.`
              : `No matching <code>${escapeHTML(prefix + name)}</code> selector was found in ${cssFiles.length ? `<code>${escapeHTML(cssFiles.join(', '))}</code>` : 'any project stylesheet'}.`}
          </p>
          ${onCreateStub ? `<button type="button" class="btn btn-primary" style="padding:3px 10px;font-size:11.5px" id="css-hover-create">+ Create ${escapeHTML(prefix + name)} { } in Stylesheet</button>` : ''}
        </div>
      `}
    </div>
  `;

  pop.addEventListener('mouseenter', () => {
    if (_cssHoverHideTimer) { clearTimeout(_cssHoverHideTimer); _cssHoverHideTimer = null; }
  });
  pop.addEventListener('mouseleave', () => hideCSSHoverOverlay(false));
  pop.querySelector('.pop-close')?.addEventListener('click', () => hideCSSHoverOverlay(true));
  pop.querySelectorAll('[data-hjump]').forEach((b) => {
    b.addEventListener('click', () => {
      const d = defs[Number(b.dataset.hjump)];
      hideCSSHoverOverlay(true);
      if (d && onJump) onJump(d.file, d.line);
    });
  });
  pop.querySelectorAll('[data-hcopy]').forEach((b) => {
    b.addEventListener('click', () => {
      const d = defs[Number(b.dataset.hcopy)];
      if (d) navigator.clipboard?.writeText(`${d.selector} {\n  ${d.rules}\n}`).catch(() => {});
    });
  });
  pop.querySelector('#css-hover-create')?.addEventListener('click', () => {
    hideCSSHoverOverlay(true);
    if (onCreateStub) onCreateStub(kind, name);
  });

  document.body.appendChild(pop);
  const pr = pop.getBoundingClientRect();
  const pad = 10;
  let left = Math.min(window.innerWidth - pr.width - pad, Math.max(pad, anchorRect.left));
  let top = anchorRect.bottom + 6;
  if (top + pr.height > window.innerHeight - pad) {
    top = Math.max(pad, anchorRect.top - pr.height - 6);
  }
  pop.style.left = `${left}px`;
  pop.style.top = `${top}px`;
  _cssHoverPop = pop;
}
