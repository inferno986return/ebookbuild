// VS Code-style CSS Reference Catalog, Inline IntelliSense Autocomplete,
// Hover/Cursor Doc Cards, and Searchable Reference Tab with direct links to
// Mozilla MDN Web Docs & W3C EPUB 3.3 CSS Specifications.

import { api } from './api.js';
import { escapeHTML } from './editor.js';

const EPUB_SPEC_BASE = 'https://www.w3.org/TR/epub-33/';
const MDN_CSS_BASE = 'https://developer.mozilla.org/en-US/docs/Web/CSS/';

export const CSS_REFERENCE = [
  // --- Typography & Fonts ---
  {
    prop: 'font-family',
    category: 'Typography',
    syntax: '<family-name> [, <generic-family>]',
    snippet: 'font-family: "Literata", Georgia, serif;',
    epubStatus: 'EPUB 2 & 3.3 Core',
    desc: 'Specifies a prioritized list of font family names and/or generic family fallbacks (serif, sans-serif, monospace).',
    tip: 'Always include a generic fallback (e.g. serif) because many e-readers allow users to override publisher fonts.',
    mdn: MDN_CSS_BASE + 'font-family',
    epubUrl: EPUB_SPEC_BASE + '#sec-css-fonts',
    epubLabel: 'W3C EPUB 3.3 § Fonts',
  },
  {
    prop: 'font-size',
    category: 'Typography',
    syntax: '<length> | <percentage> | <relative-size>',
    snippet: 'font-size: 1em;',
    epubStatus: 'EPUB 2 & 3.3 Core',
    desc: 'Sets the size of the font. Prefer relative units (em or rem) so reader text-scaling works smoothly.',
    tip: 'Motley Press style recommends ems rather than px or named keywords like small/large.',
    mdn: MDN_CSS_BASE + 'font-size',
    epubUrl: EPUB_SPEC_BASE + '#sec-css-req',
    epubLabel: 'W3C EPUB 3.3 § CSS Profile',
  },
  {
    prop: 'font-weight',
    category: 'Typography',
    syntax: 'normal | bold | 100..900',
    snippet: 'font-weight: 400;',
    epubStatus: 'EPUB 2 & 3.3 Core',
    desc: 'Sets the weight (boldness) of the font. Variable fonts like Literata support continuous weights from 200 to 900.',
    tip: 'Ensure any embedded @font-face declares matching font-weight ranges so e-readers avoid faux bolding.',
    mdn: MDN_CSS_BASE + 'font-weight',
    epubUrl: EPUB_SPEC_BASE + '#sec-css-fonts',
    epubLabel: 'W3C EPUB 3.3 § Fonts',
  },
  {
    prop: 'font-style',
    category: 'Typography',
    syntax: 'normal | italic | oblique',
    snippet: 'font-style: italic;',
    epubStatus: 'EPUB 2 & 3.3 Core',
    desc: 'Selects normal, italic, or oblique face from the font family.',
    tip: 'Use with <em xml:lang="..."> for foreign loanwords and book titles in editorial style guides.',
    mdn: MDN_CSS_BASE + 'font-style',
    epubUrl: EPUB_SPEC_BASE + '#sec-css-fonts',
    epubLabel: 'W3C EPUB 3.3 § Fonts',
  },
  {
    prop: 'font-variant',
    category: 'Typography',
    syntax: 'normal | small-caps | oldstyle-nums | ...',
    snippet: 'font-variant: small-caps;',
    epubStatus: 'EPUB 2 & 3.3 Core',
    desc: 'Controls typographic variants such as small caps, ligatures, and numeric figure styles.',
    tip: 'Used on Motley Press h2.heading subheads and chapter lead-ins.',
    mdn: MDN_CSS_BASE + 'font-variant',
    epubUrl: EPUB_SPEC_BASE + '#sec-css-req',
    epubLabel: 'W3C EPUB 3.3 § CSS Profile',
  },
  {
    prop: 'line-height',
    category: 'Typography',
    syntax: 'normal | <number> | <length> | <percentage>',
    snippet: 'line-height: 1.55;',
    epubStatus: 'EPUB 2 & 3.3 Core',
    desc: 'Sets the vertical distance between lines of text (leading).',
    tip: 'Use unitless numbers (e.g. 1.45–1.6) rather than fixed px so line spacing scales when readers enlarge text.',
    mdn: MDN_CSS_BASE + 'line-height',
    epubUrl: EPUB_SPEC_BASE + '#sec-css-req',
    epubLabel: 'W3C EPUB 3.3 § CSS Profile',
  },
  {
    prop: 'letter-spacing',
    category: 'Typography',
    syntax: 'normal | <length>',
    snippet: 'letter-spacing: 0.04em;',
    epubStatus: 'EPUB 2 & 3.3 Core',
    desc: 'Adjusts horizontal tracking between characters.',
    tip: 'Subtle positive tracking (0.03em–0.06em) improves readability of small-caps and all-caps titles.',
    mdn: MDN_CSS_BASE + 'letter-spacing',
    epubUrl: EPUB_SPEC_BASE + '#sec-css-req',
    epubLabel: 'W3C EPUB 3.3 § CSS Profile',
  },
  {
    prop: 'color',
    category: 'Typography',
    syntax: '<color>',
    snippet: 'color: #D31F26;',
    epubStatus: 'EPUB 2 & 3.3 Core',
    desc: 'Sets the foreground text color.',
    tip: 'Avoid hardcoding color: #000 on body prose if you want Dark Mode / Night reading themes to invert cleanly; accent colors like #D31F26 work great on headings and drop caps.',
    mdn: MDN_CSS_BASE + 'color',
    epubUrl: EPUB_SPEC_BASE + '#sec-css-req',
    epubLabel: 'W3C EPUB 3.3 § CSS Profile',
  },

  // --- Paragraphs & Spacing ---
  {
    prop: 'text-indent',
    category: 'Paragraphs',
    syntax: '<length> | <percentage>',
    snippet: 'text-indent: 1.5em;',
    epubStatus: 'EPUB 2 & 3.3 Core',
    desc: 'Sets the indentation of the first line in a block of text.',
    tip: 'Motley Press standard: 1.5em on body <p>, reset to 0 on p.noindent, p.top, and paragraphs immediately after headings, <hr/>, or blockquotes.',
    mdn: MDN_CSS_BASE + 'text-indent',
    epubUrl: EPUB_SPEC_BASE + '#sec-css-req',
    epubLabel: 'W3C EPUB 3.3 § CSS Profile',
  },
  {
    prop: 'text-align',
    category: 'Paragraphs',
    syntax: 'left | right | center | justify | start | end',
    snippet: 'text-align: justify;',
    epubStatus: 'EPUB 2 & 3.3 Core',
    desc: 'Sets horizontal alignment of inline content inside a block element.',
    tip: 'Avoid forcing justify on narrow tables, poetry, or headings; left/start is safer for short captions.',
    mdn: MDN_CSS_BASE + 'text-align',
    epubUrl: EPUB_SPEC_BASE + '#sec-css-req',
    epubLabel: 'W3C EPUB 3.3 § CSS Profile',
  },
  {
    prop: 'hyphens',
    category: 'Paragraphs',
    syntax: 'none | manual | auto',
    snippet: 'hyphens: auto;\n-webkit-hyphens: auto;',
    epubStatus: 'EPUB 3.3 (Needs xml:lang)',
    desc: 'Controls automatic hyphenation of words across line breaks.',
    tip: 'Requires accurate xml:lang / lang on <html>; set hyphens: none on headings and code blocks.',
    mdn: MDN_CSS_BASE + 'hyphens',
    epubUrl: EPUB_SPEC_BASE + '#sec-css-req',
    epubLabel: 'W3C EPUB 3.3 § CSS Profile',
  },
  {
    prop: 'margin',
    category: 'Spacing & Box',
    syntax: '[<length> | <percentage> | auto]{1,4}',
    snippet: 'margin: 1em 0;',
    epubStatus: 'EPUB 2 & 3.3 Core',
    desc: 'Shorthand for top, right, bottom, and left outer margins.',
    tip: 'Keep body horizontal margins minimal so e-readers control page margins consistently.',
    mdn: MDN_CSS_BASE + 'margin',
    epubUrl: EPUB_SPEC_BASE + '#sec-css-req',
    epubLabel: 'W3C EPUB 3.3 § CSS Profile',
  },
  {
    prop: 'margin-top',
    category: 'Spacing & Box',
    syntax: '<length> | <percentage> | auto',
    snippet: 'margin-top: 1em;',
    epubStatus: 'EPUB 2 & 3.3 Core',
    desc: 'Sets top margin above an element. When non-zero above a paragraph, reset first-line text-indent to 0.',
    tip: 'Some legacy readers collapse top margins at the start of a new page; padding-top is a common fallback for title pages.',
    mdn: MDN_CSS_BASE + 'margin-top',
    epubUrl: EPUB_SPEC_BASE + '#sec-css-req',
    epubLabel: 'W3C EPUB 3.3 § CSS Profile',
  },
  {
    prop: 'margin-bottom',
    category: 'Spacing & Box',
    syntax: '<length> | <percentage> | auto',
    snippet: 'margin-bottom: 0.35em;',
    epubStatus: 'EPUB 2 & 3.3 Core',
    desc: 'Sets bottom margin below an element.',
    tip: 'Use small or 0 bottom margins for indented novel prose; larger em margins for non-fiction or block separations.',
    mdn: MDN_CSS_BASE + 'margin-bottom',
    epubUrl: EPUB_SPEC_BASE + '#sec-css-req',
    epubLabel: 'W3C EPUB 3.3 § CSS Profile',
  },
  {
    prop: 'padding',
    category: 'Spacing & Box',
    syntax: '[<length> | <percentage>]{1,4}',
    snippet: 'padding: 0.5em 1em;',
    epubStatus: 'EPUB 2 & 3.3 Core',
    desc: 'Sets inner spacing between an element’s content and its border.',
    tip: 'Reliable for callout boxes, epigraphs, and vertical spacing at the top of a chapter file.',
    mdn: MDN_CSS_BASE + 'padding',
    epubUrl: EPUB_SPEC_BASE + '#sec-css-req',
    epubLabel: 'W3C EPUB 3.3 § CSS Profile',
  },

  // --- Pagination & Breaks ---
  {
    prop: 'break-before',
    category: 'Pagination',
    syntax: 'auto | avoid | page | left | right | recto | verso',
    snippet: 'break-before: page;',
    epubStatus: 'EPUB 3.3 Recommended',
    desc: 'Controls page or column breaks before an element (modern replacement for page-break-before).',
    tip: 'Pair with page-break-before: always for backward compatibility with older EPUB 2 / Kindle devices.',
    mdn: MDN_CSS_BASE + 'break-before',
    epubUrl: EPUB_SPEC_BASE + '#sec-css-req',
    epubLabel: 'W3C EPUB 3.3 § Pagination',
  },
  {
    prop: 'break-after',
    category: 'Pagination',
    syntax: 'auto | avoid | page | column',
    snippet: 'break-after: avoid;',
    epubStatus: 'EPUB 3.3 Recommended',
    desc: 'Controls page or column breaks immediately after an element.',
    tip: 'Apply break-after: avoid (and page-break-after: avoid) to h1, h2, h3 so headings are never stranded at the bottom of a page.',
    mdn: MDN_CSS_BASE + 'break-after',
    epubUrl: EPUB_SPEC_BASE + '#sec-css-req',
    epubLabel: 'W3C EPUB 3.3 § Pagination',
  },
  {
    prop: 'break-inside',
    category: 'Pagination',
    syntax: 'auto | avoid | avoid-page | avoid-column',
    snippet: 'break-inside: avoid;',
    epubStatus: 'EPUB 3.3 Recommended',
    desc: 'Prevents page or column splits inside an element.',
    tip: 'Essential on <figure> blocks so captions stay attached to their illustration.',
    mdn: MDN_CSS_BASE + 'break-inside',
    epubUrl: EPUB_SPEC_BASE + '#sec-css-req',
    epubLabel: 'W3C EPUB 3.3 § Pagination',
  },
  {
    prop: 'page-break-before',
    category: 'Pagination',
    syntax: 'auto | always | avoid | left | right',
    snippet: 'page-break-before: always;',
    epubStatus: 'EPUB 2 & 3.3 Legacy Alias',
    desc: 'Legacy CSS 2.1 property for forcing or avoiding a page break before an element.',
    tip: 'Keep alongside break-before for maximum compatibility across Adobe ADE and older Kindle firmware.',
    mdn: MDN_CSS_BASE + 'page-break-before',
    epubUrl: EPUB_SPEC_BASE + '#sec-css-req',
    epubLabel: 'W3C EPUB 3.3 § CSS Profile',
  },
  {
    prop: 'widows',
    category: 'Pagination',
    syntax: '<integer>',
    snippet: 'widows: 2;',
    epubStatus: 'EPUB 2 & 3.3 Core',
    desc: 'Minimum number of lines in a block container that must appear at the top of a new page.',
    tip: 'Setting widows: 2 and orphans: 2 prevents single-line stragglers across page turns.',
    mdn: MDN_CSS_BASE + 'widows',
    epubUrl: EPUB_SPEC_BASE + '#sec-css-req',
    epubLabel: 'W3C EPUB 3.3 § CSS Profile',
  },
  {
    prop: 'orphans',
    category: 'Pagination',
    syntax: '<integer>',
    snippet: 'orphans: 2;',
    epubStatus: 'EPUB 2 & 3.3 Core',
    desc: 'Minimum number of lines in a block container that must remain at the bottom of a page before a break.',
    tip: 'Pair with widows: 2 on body or p rules.',
    mdn: MDN_CSS_BASE + 'orphans',
    epubUrl: EPUB_SPEC_BASE + '#sec-css-req',
    epubLabel: 'W3C EPUB 3.3 § CSS Profile',
  },

  // --- Layout, Floats & Media ---
  {
    prop: 'float',
    category: 'Layout',
    syntax: 'none | left | right | inline-start | inline-end',
    snippet: 'float: left;',
    epubStatus: 'EPUB 2 & 3.3 (Use Carefully)',
    desc: 'Places an element on the left or right side of its container, allowing inline text to wrap around it.',
    tip: 'Ideal for Motley Press drop caps (span.initial { float: left; }); avoid floats for complex multi-column layouts.',
    mdn: MDN_CSS_BASE + 'float',
    epubUrl: EPUB_SPEC_BASE + '#sec-css-req',
    epubLabel: 'W3C EPUB 3.3 § CSS Profile',
  },
  {
    prop: 'display',
    category: 'Layout',
    syntax: 'block | inline | inline-block | flex | grid | none',
    snippet: 'display: block;',
    epubStatus: 'EPUB 2 (block/inline) · EPUB 3.3 (flex)',
    desc: 'Defines an element’s outer and inner display layout type.',
    tip: 'Use display: block with margin: 0 auto to center cover images; test flex/grid carefully on older e-ink readers.',
    mdn: MDN_CSS_BASE + 'display',
    epubUrl: EPUB_SPEC_BASE + '#sec-css-req',
    epubLabel: 'W3C EPUB 3.3 § CSS Profile',
  },
  {
    prop: 'max-width',
    category: 'Layout',
    syntax: '<length> | <percentage> | none',
    snippet: 'max-width: 100%;',
    epubStatus: 'EPUB 2 & 3.3 Core',
    desc: 'Constrains the maximum width of an element.',
    tip: 'Always set img, svg { max-width: 100%; height: auto; } so images never overflow small e-reader viewports.',
    mdn: MDN_CSS_BASE + 'max-width',
    epubUrl: EPUB_SPEC_BASE + '#sec-css-req',
    epubLabel: 'W3C EPUB 3.3 § CSS Profile',
  },
  {
    prop: 'vertical-align',
    category: 'Layout',
    syntax: 'baseline | sub | super | top | middle | bottom | <length>',
    snippet: 'vertical-align: super;',
    epubStatus: 'EPUB 2 & 3.3 Core',
    desc: 'Sets vertical alignment of an inline or table-cell box.',
    tip: 'For superscript footnote links, pair vertical-align: super with line-height: 0 so line spacing stays even.',
    mdn: MDN_CSS_BASE + 'vertical-align',
    epubUrl: EPUB_SPEC_BASE + '#sec-css-req',
    epubLabel: 'W3C EPUB 3.3 § CSS Profile',
  },

  // --- EPUB Writing Modes & Prefixed Properties ---
  {
    prop: 'writing-mode',
    category: 'EPUB & Writing Modes',
    syntax: 'horizontal-tb | vertical-rl | vertical-lr',
    snippet: 'writing-mode: horizontal-tb;',
    epubStatus: 'EPUB 3.3 Standard',
    desc: 'Sets whether lines of text are laid out horizontally or vertically (essential for CJK vertical typesetting).',
    tip: 'EPUB 3.3 standardizes unprefixed writing-mode; legacy EPUB 3.0 readers also recognize -epub-writing-mode.',
    mdn: MDN_CSS_BASE + 'writing-mode',
    epubUrl: EPUB_SPEC_BASE + '#sec-css-prefixed',
    epubLabel: 'W3C EPUB 3.3 § Prefixed Properties',
  },
  {
    prop: '-epub-text-transform',
    category: 'EPUB & Writing Modes',
    syntax: 'none | capitalize | uppercase | lowercase | full-width',
    snippet: '-epub-text-transform: full-width;',
    epubStatus: 'EPUB 3 Prefixed Legacy',
    desc: 'EPUB 3 prefixed text-transform property for full-width/kana transformations on older reading systems.',
    tip: 'Prefer standard CSS text-transform alongside the -epub- prefix when targeting older EPUB 3.0 devices.',
    mdn: MDN_CSS_BASE + 'text-transform',
    epubUrl: EPUB_SPEC_BASE + '#sec-css-prefixed',
    epubLabel: 'W3C EPUB 3.3 § Prefixed Properties',
  },
  {
    prop: 'text-emphasis',
    category: 'EPUB & Writing Modes',
    syntax: '<text-emphasis-style> || <text-emphasis-color>',
    snippet: 'text-emphasis: dot;',
    epubStatus: 'EPUB 3.3 Standard',
    desc: 'Applies emphasis marks (such as bouten dots) to text characters.',
    tip: 'Replaces legacy -epub-text-emphasis in EPUB 3.3.',
    mdn: MDN_CSS_BASE + 'text-emphasis',
    epubUrl: EPUB_SPEC_BASE + '#sec-css-prefixed',
    epubLabel: 'W3C EPUB 3.3 § Prefixed Properties',
  },

  // --- At-Rules ---
  {
    prop: '@font-face',
    category: 'At-Rules',
    syntax: '@font-face { font-family: ...; src: url(...); }',
    snippet: '@font-face {\n\tfont-family: "Literata";\n\tsrc: url("../fonts/Literata-Roman.ttf") format("truetype");\n\tfont-weight: 200 900;\n\tfont-style: normal;\n}',
    epubStatus: 'EPUB 2 & 3.3 Core',
    desc: 'Declares custom embedded fonts packaged inside the EPUB fonts/ folder and listed in content.opf manifest.',
    tip: 'Verify your font licence permits e-book embedding in Studio’s Font Licensing Manager before bundling.',
    mdn: MDN_CSS_BASE + '@font-face',
    epubUrl: EPUB_SPEC_BASE + '#sec-css-fonts',
    epubLabel: 'W3C EPUB 3.3 § Embedded Fonts',
  },
  {
    prop: '@page',
    category: 'At-Rules',
    syntax: '@page { size: 5in 8in; margin: 0.75in; }',
    epubStatus: 'Print CSS & Paged EPUB',
    desc: 'Configures page box dimensions, margins, and running headers/footers for paged media and print PDFs.',
    tip: 'Default Motley Press print trim size is 5in 8in.',
    mdn: MDN_CSS_BASE + '@page',
    epubUrl: EPUB_SPEC_BASE + '#sec-css-req',
    epubLabel: 'W3C EPUB 3.3 § CSS Profile',
  },
  {
    prop: '@media',
    category: 'At-Rules',
    syntax: '@media (prefers-color-scheme: dark) { ... }',
    epubStatus: 'EPUB 3.3 Media Queries',
    desc: 'Applies conditional CSS rules based on viewport size, monochrome e-ink screens, or dark mode preference.',
    tip: 'Use @media (prefers-color-scheme: dark) to fine-tune accent contrast in night reading modes.',
    mdn: MDN_CSS_BASE + '@media',
    epubUrl: EPUB_SPEC_BASE + '#sec-css-req',
    epubLabel: 'W3C EPUB 3.3 § CSS Profile',
  },
];

const REF_BY_PROP = new Map(CSS_REFERENCE.map((item) => [item.prop.toLowerCase(), item]));

export function lookupCSSProperty(rawName) {
  if (!rawName) return null;
  return REF_BY_PROP.get(String(rawName).trim().toLowerCase()) || null;
}

export function extractCSSWordAtCursor(text, pos) {
  if (!text || pos == null) return '';
  let start = pos;
  let end = pos;
  const isIdent = (ch) => /[a-zA-Z0-9_@-]/.test(ch);
  while (start > 0 && isIdent(text[start - 1])) start--;
  while (end < text.length && isIdent(text[end])) end++;
  return text.slice(start, end);
}

// =============================================================================
// VS CODE-STYLE CSS HOVER / INFO CARD (MDN + W3C EPUB 3.3 LINKS)
// =============================================================================
let cssCardEl = null;

export function closeCSSPopups() {
  if (cssCardEl) {
    cssCardEl.remove();
    cssCardEl = null;
  }
}

document.addEventListener('mousedown', (e) => {
  if (cssCardEl && !cssCardEl.contains(e.target)) {
    closeCSSPopups();
  }
});

export function showCSSDocCard(entry, anchorRect) {
  closeCSSPopups();
  if (!entry) return;

  const card = document.createElement('div');
  card.className = 'studio-popover css-doc-card';
  card.innerHTML = `
    <div class="pop-header">
      <code class="css-doc-prop">${escapeHTML(entry.prop)}</code>
      <span class="tab-badge">${escapeHTML(entry.epubStatus)}</span>
      <button type="button" class="pop-close" title="Close">×</button>
    </div>
    <div class="css-doc-syntax">${escapeHTML(entry.syntax)}</div>
    <div class="pop-dict-def" style="margin:6px 0">${escapeHTML(entry.desc)}</div>
    ${entry.tip ? `<div class="mini-card-sub" style="margin-bottom:8px"><strong>E-Book Tip:</strong> ${escapeHTML(entry.tip)}</div>` : ''}
    <div class="css-doc-links">
      <button type="button" class="small-btn" id="css-open-mdn">MDN Reference ↗</button>
      <button type="button" class="small-btn" id="css-open-epub">${escapeHTML(entry.epubLabel)} ↗</button>
    </div>
  `;

  card.querySelector('.pop-close').addEventListener('click', closeCSSPopups);
  card.querySelector('#css-open-mdn').addEventListener('click', () => api.openExternalURL(entry.mdn).catch(() => {}));
  card.querySelector('#css-open-epub').addEventListener('click', () => api.openExternalURL(entry.epubUrl).catch(() => {}));

  document.body.appendChild(card);
  const r = card.getBoundingClientRect();
  const left = Math.min(window.innerWidth - r.width - 14, Math.max(14, anchorRect.left));
  const top = Math.min(window.innerHeight - r.height - 14, Math.max(46, anchorRect.top));
  card.style.left = `${left}px`;
  card.style.top = `${top}px`;
  cssCardEl = card;
}

// =============================================================================
// VS CODE-STYLE CSS INTELLISENSE AUTOCOMPLETE POPUP (Ctrl+Space)
// =============================================================================
export function showCSSSuggestPopup(textarea, onInsert) {
  closeCSSPopups();
  const pos = textarea.selectionStart || 0;
  const word = extractCSSWordAtCursor(textarea.value, pos);
  const prefix = word.toLowerCase();

  const matches = CSS_REFERENCE.filter((it) =>
    !prefix || it.prop.toLowerCase().includes(prefix) || it.category.toLowerCase().includes(prefix)
  ).slice(0, 12);

  if (!matches.length) return false;

  let selectedIdx = 0;
  const pop = document.createElement('div');
  pop.className = 'studio-popover css-suggest-pop';

  function render() {
    const active = matches[selectedIdx] || matches[0];
    pop.innerHTML = `
      <div class="css-suggest-layout">
        <div class="css-suggest-list">
          ${matches.map((m, i) => `
            <button type="button" class="css-suggest-row ${i === selectedIdx ? 'active' : ''}" data-idx="${i}">
              <code>${escapeHTML(m.prop)}</code>
              <span class="mini-card-sub">${escapeHTML(m.category)}</span>
            </button>
          `).join('')}
        </div>
        <div class="css-suggest-doc">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:4px">
            <strong>${escapeHTML(active.prop)}</strong>
            <span class="tab-badge">${escapeHTML(active.epubStatus)}</span>
          </div>
          <div class="css-doc-syntax">${escapeHTML(active.syntax)}</div>
          <div class="pop-dict-def" style="margin:6px 0">${escapeHTML(active.desc)}</div>
          <div class="mini-card-sub" style="margin-bottom:8px">${escapeHTML(active.tip)}</div>
          <div class="css-doc-links">
            <button type="button" class="small-btn" id="sug-mdn">MDN Reference ↗</button>
            <button type="button" class="small-btn" id="sug-epub">EPUB 3.3 Spec ↗</button>
          </div>
        </div>
      </div>
    `;
    pop.querySelectorAll('[data-idx]').forEach((b) => {
      b.addEventListener('mouseenter', () => {
        selectedIdx = Number(b.dataset.idx);
        render();
      });
      b.addEventListener('click', () => commit(matches[Number(b.dataset.idx)]));
    });
    pop.querySelector('#sug-mdn').addEventListener('click', () => api.openExternalURL(active.mdn).catch(() => {}));
    pop.querySelector('#sug-epub').addEventListener('click', () => api.openExternalURL(active.epubUrl).catch(() => {}));
  }

  function commit(entry) {
    closeCSSPopups();
    if (!entry) return;
    const val = textarea.value;
    let start = pos;
    const isIdent = (ch) => /[a-zA-Z0-9_@-]/.test(ch);
    while (start > 0 && isIdent(val[start - 1])) start--;
    const insertText = entry.prop.startsWith('@') ? entry.snippet : `${entry.prop}: `;
    onInsert(start, pos, insertText);
  }

  const keyHandler = (e) => {
    if (!cssCardEl) {
      window.removeEventListener('keydown', keyHandler, true);
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      selectedIdx = (selectedIdx + 1) % matches.length;
      render();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      selectedIdx = (selectedIdx - 1 + matches.length) % matches.length;
      render();
    } else if (e.key === 'Enter' || e.key === 'Tab') {
      e.preventDefault();
      window.removeEventListener('keydown', keyHandler, true);
      commit(matches[selectedIdx]);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      window.removeEventListener('keydown', keyHandler, true);
      closeCSSPopups();
    }
  };
  window.addEventListener('keydown', keyHandler, true);

  render();
  document.body.appendChild(pop);
  const tr = textarea.getBoundingClientRect();
  pop.style.left = `${Math.min(window.innerWidth - 540, Math.max(16, tr.left + 32))}px`;
  pop.style.top = `${Math.min(window.innerHeight - 300, Math.max(52, tr.top + 44))}px`;
  cssCardEl = pop;
  return true;
}

// =============================================================================
// FULL SEARCHABLE CSS & W3C EPUB 3.3 + MDN REFERENCE TAB
// =============================================================================
export function renderCSSReferenceTab(container, tab, hooks) {
  if (!tab.cssRefState) {
    tab.cssRefState = { query: '', category: 'All' };
  }
  const st = tab.cssRefState;
  const categories = ['All', ...Array.from(new Set(CSS_REFERENCE.map((x) => x.category)))];
  const q = st.query.trim().toLowerCase();

  const filtered = CSS_REFERENCE.filter((it) => {
    if (st.category !== 'All' && it.category !== st.category) return false;
    if (!q) return true;
    return it.prop.toLowerCase().includes(q)
      || it.desc.toLowerCase().includes(q)
      || it.tip.toLowerCase().includes(q)
      || it.epubStatus.toLowerCase().includes(q);
  });

  container.className = 'special-tab-view regex-lab-view';
  container.innerHTML = `
    <div class="regex-lab-inner">
      <div class="regex-lab-header">
        <div>
          <h2>CSS Reference — W3C EPUB 3.3 &amp; Mozilla MDN</h2>
          <p class="mini-card-sub">VS Code-style CSS property guide with EPUB 2/3.3 compliance notes, one-click snippet insertion, and direct links to Mozilla MDN Web Docs and W3C EPUB 3.3 specifications. Tip: press <code>Ctrl+Space</code> or <code>F1</code> on any property inside a <code>.css</code> file for inline suggestions &amp; docs.</p>
        </div>
        <div style="display:flex;gap:6px;flex-shrink:0">
          <button class="btn" id="cr-open-w3c">W3C EPUB 3.3 Spec ↗</button>
          <button class="btn" id="cr-open-mdn">MDN CSS Reference ↗</button>
        </div>
      </div>

      <div class="proj-switcher-controls" style="margin-bottom:12px">
        <input type="text" id="cr-search" value="${escapeHTML(st.query)}" placeholder="Filter CSS properties (e.g. text-indent, @font-face, break-before, hyphens, widows)…" />
        <select id="cr-cat">
          ${categories.map((c) => `<option value="${escapeHTML(c)}" ${st.category === c ? 'selected' : ''}>${escapeHTML(c)}</option>`).join('')}
        </select>
      </div>

      <div class="css-ref-grid">
        ${filtered.map((it) => `
          <div class="mini-card css-ref-card">
            <div class="mini-card-head">
              <code style="font-size:13.5px;color:var(--syn-attr)">${escapeHTML(it.prop)}</code>
              <span class="tab-badge">${escapeHTML(it.epubStatus)}</span>
            </div>
            <div class="css-doc-syntax">${escapeHTML(it.syntax)}</div>
            <div class="pop-dict-def" style="margin:6px 0">${escapeHTML(it.desc)}</div>
            <div class="mini-card-sub" style="margin-bottom:8px"><strong>E-Book Note:</strong> ${escapeHTML(it.tip)}</div>
            <div class="css-doc-links">
              <button type="button" class="small-btn" data-ins-prop="${escapeHTML(it.prop)}">+ Insert Snippet</button>
              <button type="button" class="small-btn" data-url="${escapeHTML(it.mdn)}">MDN Reference ↗</button>
              <button type="button" class="small-btn" data-url="${escapeHTML(it.epubUrl)}">${escapeHTML(it.epubLabel)} ↗</button>
            </div>
          </div>
        `).join('')}
      </div>
    </div>
  `;

  container.querySelector('#cr-open-w3c').addEventListener('click', () => api.openExternalURL(EPUB_SPEC_BASE + '#sec-css-req').catch(() => {}));
  container.querySelector('#cr-open-mdn').addEventListener('click', () => api.openExternalURL(MDN_CSS_BASE + 'Reference').catch(() => {}));

  container.querySelector('#cr-search').addEventListener('input', (e) => {
    st.query = e.target.value;
    renderCSSReferenceTab(container, tab, hooks);
    const inp = container.querySelector('#cr-search');
    if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
  });
  container.querySelector('#cr-cat').addEventListener('change', (e) => {
    st.category = e.target.value;
    renderCSSReferenceTab(container, tab, hooks);
  });

  container.querySelectorAll('[data-url]').forEach((b) => {
    b.addEventListener('click', () => api.openExternalURL(b.dataset.url).catch(() => {}));
  });
  container.querySelectorAll('[data-ins-prop]').forEach((b) => {
    b.addEventListener('click', () => {
      const entry = lookupCSSProperty(b.dataset.insProp);
      if (!entry) return;
      if (hooks.insertIntoLastCodeTab && hooks.insertIntoLastCodeTab('\n' + entry.snippet + '\n')) {
        hooks.toast(`Inserted "${entry.prop}" snippet into active editor`);
      } else {
        hooks.toast('Open a .css file tab first to insert snippet');
      }
    });
  });
}
