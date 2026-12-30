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
    snippet: '@page {\n\tsize: 5in 8in;\n\tmargin: 0.75in;\n}',
    epubStatus: 'EPUB 2 & 3.3 · Print CSS',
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
    snippet: '@media (prefers-color-scheme: dark) {\n\th1 { color: #ff8080; }\n}',
    epubStatus: 'EPUB 3.3 Media Queries',
    desc: 'Applies conditional CSS rules based on viewport size, monochrome e-ink screens, or dark mode preference.',
    tip: 'Use @media (prefers-color-scheme: dark) and @media amzn-kf8 / amzn-mobi for device-specific polish.',
    mdn: MDN_CSS_BASE + '@media',
    epubUrl: EPUB_SPEC_BASE + '#sec-css-req',
    epubLabel: 'W3C EPUB 3.3 § CSS Profile',
  },
  {
    prop: '@supports',
    category: 'At-Rules',
    syntax: '@supports (display: flex) { ... }',
    snippet: '@supports (display: flex) {\n\t.meta-row { display: flex; gap: 0.5em; }\n}',
    epubStatus: 'EPUB 3.3 Feature Query',
    desc: 'Applies modern CSS rules only when the reading system actually supports a given property/value pair.',
    tip: 'Ideal for progressive enhancement without breaking legacy EPUB 2 / Adobe ADE readers.',
    mdn: MDN_CSS_BASE + '@supports',
    epubUrl: EPUB_SPEC_BASE + '#sec-css-req',
    epubLabel: 'W3C EPUB 3.3 § CSS Profile',
  },
  {
    prop: '@namespace',
    category: 'At-Rules',
    syntax: '@namespace epub "http://www.idpf.org/2007/ops";',
    snippet: '@namespace epub "http://www.idpf.org/2007/ops";',
    epubStatus: 'EPUB 3.3 XML Namespaces',
    desc: 'Declares XML namespace prefixes inside CSS so you can style epub:type attributes directly (e.g. aside[epub|type~="footnote"]).',
    tip: 'Must appear at the top of the stylesheet after @charset/@import.',
    mdn: MDN_CSS_BASE + '@namespace',
    epubUrl: EPUB_SPEC_BASE + '#sec-css-req',
    epubLabel: 'W3C EPUB 3.3 § CSS Profile',
  },
  {
    prop: '@import',
    category: 'At-Rules',
    syntax: '@import url("base.css");',
    snippet: '@import url("base.css");',
    epubStatus: 'EPUB 2 & 3.3 Core',
    desc: 'Imports another stylesheet from within a CSS file. Prefer direct <link> tags in XHTML for fastest e-reader loading.',
    tip: 'All imported CSS files must still be listed in content.opf manifest.',
    mdn: MDN_CSS_BASE + '@import',
    epubUrl: EPUB_SPEC_BASE + '#sec-css-req',
    epubLabel: 'W3C EPUB 3.3 § CSS Profile',
  },
];

// Comprehensive Additional EPUB 2.0.1 (CSS 2.1) & EPUB 3.0–3.3 Properties (MDN-Style Reference)
const EXTRA_EPUB_CSS = [
  ['font', 'Typography', '[style] [variant] [weight] <size>[/<line-height>] <family>', 'font: italic 1em/1.5 "Literata", serif;', 'EPUB 2 & 3.3 Core', 'Shorthand setting font-style, font-variant, font-weight, font-size, line-height, and font-family in one line.', 'Explicit longhand properties are easier to audit and less prone to resetting line-height unintentionally.'],
  ['font-variant-caps', 'Typography', 'normal | small-caps | all-small-caps | petite-caps | unicase', 'font-variant-caps: small-caps;', 'EPUB 3.3 OpenType', 'Activates true OpenType small capitals rather than scaled-down fake capitals when supported by the bundled font.', 'Pair with font-variant: small-caps fallback for EPUB 2 readers.'],
  ['font-variant-numeric', 'Typography', 'normal | oldstyle-nums | lining-nums | tabular-nums | diagonal-fractions', 'font-variant-numeric: oldstyle-nums;', 'EPUB 3.3 OpenType', 'Selects oldstyle (text) figures for running prose or tabular-nums for aligned tables and dates.', 'Use tabular-nums on recipe quantities, calendars, and financial columns!'],
  ['font-variant-ligatures', 'Typography', 'normal | none | common-ligatures | discretionary-ligatures', 'font-variant-ligatures: common-ligatures;', 'EPUB 3.3 OpenType', 'Enables or disables OpenType ligatures (fi, fl, ffi) in book prose.', 'Disable (none) inside <code> and <pre> blocks so programming operators stay literal.'],
  ['font-feature-settings', 'Typography', 'normal | "<4-char-tag>" [on | off | <int>]', 'font-feature-settings: "smcp" 1, "onum" 1;', 'EPUB 3.3 OpenType', 'Low-level control over OpenType font features (smcp, onum, tnum, liga, frac, locl).', 'Prefer higher-level font-variant-* properties where available; test in Studio’s Font Previewer!'],
  ['font-kerning', 'Typography', 'auto | normal | none', 'font-kerning: normal;', 'EPUB 3.3 Typography', 'Controls whether the font’s built-in kerning pairs (AV, To, We) are applied.', 'Keep normal on display headings and serif body type.'],
  ['font-stretch', 'Typography', 'normal | condensed | expanded | 50%..200%', 'font-stretch: condensed;', 'EPUB 3.3 Fonts', 'Selects a condensed or expanded face from a variable or multi-width font family.', 'Requires a matching condensed/variable font file bundled in fonts/.'],
  ['word-spacing', 'Typography', 'normal | <length>', 'word-spacing: 0.05em;', 'EPUB 2 & 3.3 Core', 'Adjusts horizontal space between words.', 'Subtle adjustments help open up dense all-caps headings.'],
  ['text-transform', 'Typography', 'none | capitalize | uppercase | lowercase | full-width', 'text-transform: uppercase;', 'EPUB 2 & 3.3 Core', 'Transforms text casing visually without altering underlying XHTML characters (keeping screen readers and search happy!).', 'Always type real Title Case in XHTML and use CSS text-transform: uppercase for all-caps headings!'],
  ['text-decoration', 'Typography', 'none | underline | overline | line-through', 'text-decoration: none;', 'EPUB 2 & 3.3 Core', 'Shorthand controlling underlines, overlines, and strikethrough lines on text.', 'Useful for styling clean footnote links without distracting blue underlines.'],
  ['text-decoration-style', 'Typography', 'solid | double | dotted | dashed | wavy', 'text-decoration-style: dotted;', 'EPUB 3.3 Typography', 'Sets the line style of text decorations (solid, dotted, wavy).', 'Gracefully falls back to solid underline on older EPUB 2 readers.'],
  ['text-shadow', 'Typography', 'none | <offset-x> <offset-y> [<blur>] <color>', 'text-shadow: 0 1px 2px rgba(0,0,0,0.25);', 'EPUB 3.3 Visual', 'Adds drop shadows to display titles or cover text.', 'Avoid on small body text — blurs badly on 16-greyscale e-ink!'],
  ['text-align-last', 'Paragraphs', 'auto | start | end | left | right | center | justify', 'text-align-last: left;', 'EPUB 3.3 Typography', 'Controls alignment of the final line of a justified paragraph.', 'Prevents awkward stretched final lines in justified prose.'],
  ['white-space', 'Paragraphs', 'normal | nowrap | pre | pre-wrap | pre-line', 'white-space: pre-wrap;', 'EPUB 2 & 3.3 Core', 'Controls how whitespace and line breaks collapse or wrap.', 'Use pre-wrap on <pre><code> blocks so long code lines wrap cleanly on narrow phones instead of overflowing!'],
  ['word-break', 'Paragraphs', 'normal | break-all | keep-all | break-word', 'word-break: break-word;', 'EPUB 3.3 Text Flow', 'Controls where long words (such as archive.org URLs in bibliographies!) break across lines.', 'Essential on p.ref bibliography entries so long URLs don’t shatter page width!'],
  ['overflow-wrap', 'Paragraphs', 'normal | break-word | anywhere', 'overflow-wrap: break-word;', 'EPUB 3.3 Text Flow', 'Allows an otherwise unbreakable string (URL, ISBN, chemical formula) to wrap onto the next line rather than overflowing.', 'Modern standard replacement for word-wrap: break-word.'],
  ['line-break', 'Paragraphs', 'auto | loose | normal | strict | anywhere', 'line-break: strict;', 'EPUB 3.3 CJK / Kinsoku', 'Controls strictness of CJK kinsoku punctuation line-breaking rules.', 'Important for Japanese and Chinese EPUB 3 typography.'],
  ['hanging-punctuation', 'Paragraphs', 'none | first | last | allow-end', 'hanging-punctuation: first;', 'EPUB 3.3 Fine Press', 'Hangs opening quotation marks slightly into the margin for crisp optical left alignment (supported in Apple Books / Safari).', 'Degrades gracefully on Kindle & ADE.'],
  ['quotes', 'Paragraphs', 'none | auto | "<open>" "<close>"', 'quotes: "“" "”" "‘" "’";', 'EPUB 2 & 3.3 Core', 'Defines quotation marks automatically generated around <q> elements.', 'Set language-appropriate guillemets (« ») for French or „ “ for German.'],
  ['margin-left', 'Spacing & Box', '<length> | <percentage> | auto', 'margin-left: 1.5em;', 'EPUB 2 & 3.3 Core', 'Sets left outer margin (classic for blockquotes, poetry stanzas, and indented lists).', 'Use em units so indentation scales proportionally with reader font size.'],
  ['margin-right', 'Spacing & Box', '<length> | <percentage> | auto', 'margin-right: 1.5em;', 'EPUB 2 & 3.3 Core', 'Sets right outer margin.', 'Pair margin-left: auto; margin-right: auto with a width to center block elements.'],
  ['padding-top', 'Spacing & Box', '<length> | <percentage>', 'padding-top: 2em;', 'EPUB 2 & 3.3 Core', 'Sets inner top spacing — unlike margin-top, e-readers NEVER collapse padding-top at the start of a new chapter page!', 'Gold-standard trick for reliable chapter-opening sink spacing on Kindle & Kobo.'],
  ['padding-bottom', 'Spacing & Box', '<length> | <percentage>', 'padding-bottom: 0.75em;', 'EPUB 2 & 3.3 Core', 'Sets inner bottom spacing inside a box or heading.', 'Pairs cleanly with border-bottom decorative chapter rules.'],
  ['padding-left', 'Spacing & Box', '<length> | <percentage>', 'padding-left: 1em;', 'EPUB 2 & 3.3 Core', 'Sets inner left padding (ideal beside border-left callout bars and blockquotes).', 'Avoid mixing large padding-left with negative text-indent unless tested in Paperwhite preview.'],
  ['padding-right', 'Spacing & Box', '<length> | <percentage>', 'padding-right: 1em;', 'EPUB 2 & 3.3 Core', 'Sets inner right padding.', 'Keep callout boxes balanced on both left and right sides.'],
  ['width', 'Spacing & Box', 'auto | <length> | <percentage>', 'width: 100%;', 'EPUB 2 & 3.3 Core', 'Sets element width. Always prefer percentages (%) or em over fixed px in reflowable EPUBs!', 'Never hardcode pixel widths wider than 300px on tables or boxes.'],
  ['height', 'Spacing & Box', 'auto | <length> | <percentage>', 'height: auto;', 'EPUB 2 & 3.3 Core', 'Sets element height. Always pair img { max-width: 100%; height: auto; } to preserve aspect ratio.', 'Avoid fixed heights on text containers so enlarged fonts never clip!'],
  ['min-width', 'Spacing & Box', '<length> | <percentage>', 'min-width: 2.5em;', 'EPUB 2 & 3.3 Core', 'Sets minimum width floor for an element.', 'Handy for aligned number columns or badge pills.'],
  ['max-height', 'Spacing & Box', '<length> | <percentage> | none', 'max-height: 92vh;', 'EPUB 2 & 3.3 (vh: EPUB 3)', 'Prevents full-page illustrations from spilling onto a second page.', 'In EPUB 3, max-height: 90vh keeps tall vertical plates cleanly inside one viewport.'],
  ['box-sizing', 'Spacing & Box', 'content-box | border-box', 'box-sizing: border-box;', 'EPUB 3.3 Layout', 'Makes width/height include padding and border so 100%-wide callout boxes never overflow the page margin!', 'Essential whenever combining width: 100% with padding or borders.'],
  ['overflow', 'Spacing & Box', 'visible | hidden | auto | scroll', 'overflow: hidden;', 'EPUB 2 & 3.3 Core', 'Controls how content exceeding a box is handled.', 'Avoid overflow: hidden on text containers in reflowable e-books (can silently chop off enlarged text!).'],
  ['visibility', 'Spacing & Box', 'visible | hidden | collapse', 'visibility: hidden;', 'EPUB 2 & 3.3 Core', 'Hides an element visually while keeping its layout space reserved (unlike display: none).', 'Rarely needed in books; prefer display: none for non-visual blocks.'],
  ['opacity', 'Spacing & Box', '0.0 .. 1.0', 'opacity: 0.78;', 'EPUB 3.3 Visual', 'Controls transparency of text, rules, or ornaments.', 'Watch contrast on e-ink screens — avoid opacity below 0.65 for readable captions!'],
  ['border', 'Borders & Backgrounds', '<width> <style> <color>', 'border: 1px solid #888;', 'EPUB 2 & 3.3 Core', 'Shorthand for border-width, border-style (solid/dashed/dotted/double), and border-color.', 'Great for classic newspaper clippings (div.newspaper), letters, and terminal boxes.'],
  ['border-top', 'Borders & Backgrounds', '<width> <style> <color>', 'border-top: 1px solid currentColor;', 'EPUB 2 & 3.3 Core', 'Draws a crisp horizontal rule above an element (uses currentColor to auto-invert cleanly in Dark Mode!).', 'Prefer currentColor over hardcoded #000!'],
  ['border-bottom', 'Borders & Backgrounds', '<width> <style> <color>', 'border-bottom: 1px solid currentColor;', 'EPUB 2 & 3.3 Core', 'Draws a horizontal rule below chapter headings or table headers.', 'Clean alternative to <hr/> beneath headings.'],
  ['border-left', 'Borders & Backgrounds', '<width> <style> <color>', 'border-left: 3px solid #D31F26;', 'EPUB 2 & 3.3 Core', 'Adds a vertical accent bar on the left side of blockquotes or editorial callouts.', 'Pair with padding-left: 0.9em for crisp spacing.'],
  ['border-right', 'Borders & Backgrounds', '<width> <style> <color>', 'border-right: 1px solid #ccc;', 'EPUB 2 & 3.3 Core', 'Draws a vertical border on the right side of a cell or box.', 'Useful in restrained tabular grids.'],
  ['border-radius', 'Borders & Backgrounds', '<length> | <percentage>', 'border-radius: 4px;', 'EPUB 3.3 Visual', 'Rounds corners of callout boxes, badges, and terminal blocks.', 'Gracefully degrades to sharp corners on EPUB 2 readers.'],
  ['background-color', 'Borders & Backgrounds', '<color> | transparent', 'background-color: rgba(128,128,128,0.10);', 'EPUB 2 & 3.3 Core', 'Sets fill color behind an element.', 'Subtle semi-transparent rgba(128,128,128,0.1) tints look great in BOTH Light Mode AND Dark Mode without blinding readers!'],
  ['background-image', 'Borders & Backgrounds', 'none | url("…") | linear-gradient(…)', 'background-image: url("../images/ornament.svg");', 'EPUB 2 & 3.3 (Gradients: EPUB 3)', 'Places a background image or gradient behind an element.', 'Remember to declare any url() image in content.opf manifest; some e-ink readers ignore background images on <body>.'],
  ['background-repeat', 'Borders & Backgrounds', 'repeat | repeat-x | repeat-y | no-repeat', 'background-repeat: no-repeat;', 'EPUB 2 & 3.3 Core', 'Controls tiling of background images.', 'Use no-repeat with background-position: center for decorative chapter fleurons.'],
  ['background-position', 'Borders & Backgrounds', 'left | center | right | top | bottom | <length>', 'background-position: center top;', 'EPUB 2 & 3.3 Core', 'Positions a background image within its container.', 'Pair with background-size: contain for scalable ornaments.'],
  ['background-size', 'Borders & Backgrounds', 'auto | cover | contain | <length>', 'background-size: contain;', 'EPUB 3.3 Visual', 'Scales background images proportionally to fit or fill their box.', 'Not supported in legacy EPUB 2 ADE.'],
  ['box-shadow', 'Borders & Backgrounds', 'none | <x> <y> <blur> <color>', 'box-shadow: 0 2px 8px rgba(0,0,0,0.15);', 'EPUB 3.3 Visual', 'Adds soft depth shadows to boxed plates or sidebars.', 'Ignored gracefully on monochrome e-ink.'],
  ['page-break-after', 'Pagination', 'auto | always | avoid | left | right', 'page-break-after: avoid;', 'EPUB 2 & 3.3 Legacy Alias', 'CSS 2.1 rule preventing a page break immediately after headings.', 'Always pair page-break-after: avoid with break-after: avoid on h1–h4!'],
  ['page-break-inside', 'Pagination', 'auto | avoid', 'page-break-inside: avoid;', 'EPUB 2 & 3.3 Legacy Alias', 'CSS 2.1 rule preventing splits inside figures, short poems, or ingredient lists.', 'Always pair page-break-inside: avoid with break-inside: avoid!'],
  ['size', 'Pagination', '<length>{1,2} | auto | portrait | landscape', 'size: 5in 8in;', 'Print CSS (@page)', 'Declares physical print trim dimensions inside @page (Motley Press standard: 5in 8in).', 'Used by PDF print engines (WeasyPrint / Prince / Chromium Print).'],
  ['clear', 'Layout', 'none | left | right | both', 'clear: both;', 'EPUB 2 & 3.3 Core', 'Prevents an element from sitting alongside a preceding floated drop cap or image.', 'Apply clear: both to headings and scene breaks so drop caps never bleed into the next section!'],
  ['position', 'Layout', 'static | relative | absolute | fixed', 'position: relative;', 'EPUB 2 (relative) · EPUB 3 (FXL absolute)', 'Controls element positioning. Keep reflowable books static/relative; reserve absolute strictly for Fixed-Layout EPUBs!', 'position: fixed is forbidden or unreliable in reflowable EPUBs.'],
  ['z-index', 'Layout', 'auto | <integer>', 'z-index: 2;', 'EPUB 2 & 3.3 (Positioned)', 'Controls vertical stacking order of positioned elements (primarily Fixed-Layout EPUBs).', 'Only takes effect on non-static positioned elements.'],
  ['flex', 'Layout', 'none | <grow> [<shrink>] [<basis>]', 'flex: 1 1 auto;', 'EPUB 3.3 Modern Layout', 'Controls how flex children grow or shrink inside display: flex containers.', 'Test fallback appearance on older e-ink devices that ignore Flexbox.'],
  ['justify-content', 'Layout', 'flex-start | center | flex-end | space-between', 'justify-content: space-between;', 'EPUB 3.3 Flexbox', 'Distributes horizontal space between items inside a display: flex container.', 'Handy for aligned epigraph credits or TOC dot-leader alternatives in modern EPUB 3.'],
  ['align-items', 'Layout', 'stretch | center | flex-start | flex-end | baseline', 'align-items: center;', 'EPUB 3.3 Flexbox', 'Vertically aligns children inside a display: flex container.', 'Great for side-by-side constellation icon + heading titles.'],
  ['column-count', 'Layout', 'auto | <integer>', 'column-count: 2;', 'EPUB 3.3 Multi-Column', 'Splits a long glossary or index into newspaper-style vertical columns on wide tablets.', 'Wrap inside @media (min-width: 600px) so phones stay cleanly single-column!'],
  ['column-gap', 'Layout', 'normal | <length>', 'column-gap: 1.5em;', 'EPUB 3.3 Multi-Column', 'Sets gutter spacing between multi-column text columns.', 'Use with column-count for print-like indices.'],
  ['object-fit', 'Layout', 'fill | contain | cover | none | scale-down', 'object-fit: contain;', 'EPUB 3.3 Media', 'Controls how an <img> or <video> fits inside its box without stretching.', 'Use contain for full-page book cover plates!'],
  ['list-style', 'Lists & Counters', '<type> || <position> || <image>', 'list-style: disc outside;', 'EPUB 2 & 3.3 Core', 'Shorthand for bullet/number style, marker position, and custom bullet image.', 'Use list-style: none on EPUB 3 <nav epub:type="toc"> <ol> lists!'],
  ['list-style-type', 'Lists & Counters', 'none | disc | circle | square | decimal | lower-alpha | upper-roman', 'list-style-type: lower-alpha;', 'EPUB 2 & 3.3 Core', 'Selects the bullet symbol or numbering system for <ul> and <ol> lists (replaces deprecated HTML type attribute!).', 'Classic for legal outlines and sub-steps in recipe procedures.'],
  ['list-style-position', 'Lists & Counters', 'outside | inside', 'list-style-position: outside;', 'EPUB 2 & 3.3 Core', 'Places list bullets/numbers outside (hanging indent) or flush inside the text block.', 'outside yields much cleaner multi-line wrapped list items.'],
  ['content', 'Lists & Counters', 'normal | none | "<string>" | counter(…)', 'content: "§ ";', 'EPUB 2 & 3.3 Core (::before/::after)', 'Generates decorative prefixes, fleurons, or chapter counters on ::before / ::after pseudo-elements.', 'Keep essential words in real XHTML (not CSS content) so search and screen readers always see them!'],
  ['counter-reset', 'Lists & Counters', 'none | <name> [<integer>]', 'counter-reset: fig 0;', 'EPUB 2 & 3.3 Core', 'Initialises or resets a CSS counter for automatic figure/footnote numbering.', 'Pair with counter-increment and content: "Figure " counter(fig) ": ".'],
  ['counter-increment', 'Lists & Counters', 'none | <name> [<integer>]', 'counter-increment: fig 1;', 'EPUB 2 & 3.3 Core', 'Increments a named CSS counter on each matching element.', 'Handy for print-CSS automatic figure/table numbering.'],
  ['border-collapse', 'Tables', 'collapse | separate', 'border-collapse: collapse;', 'EPUB 2 & 3.3 Core', 'Merges adjacent <table> cell borders into crisp single hairlines instead of clunky double boxes.', 'Always set border-collapse: collapse on clean editorial tables!'],
  ['border-spacing', 'Tables', '<length> [<length>]', 'border-spacing: 0.4em;', 'EPUB 2 & 3.3 Core', 'Sets gap between cells when border-collapse is separate.', 'Has no effect when border-collapse: collapse is active.'],
  ['table-layout', 'Tables', 'auto | fixed', 'table-layout: fixed;', 'EPUB 2 & 3.3 Core', 'fixed distributes column widths evenly/predictably without letting one long word crush neighbouring columns.', 'Pair with width: 100% and overflow-wrap: break-word on dense reference tables!'],
  ['caption-side', 'Tables', 'top | bottom', 'caption-side: top;', 'EPUB 2 & 3.3 Core', 'Places a table’s <caption> above (top) or below (bottom) the grid.', 'Default is top; set bottom if matching figure-caption house style.'],
  ['empty-cells', 'Tables', 'show | hide', 'empty-cells: show;', 'EPUB 2 & 3.3 Core', 'Controls whether borders/backgrounds paint around empty table cells when border-collapse is separate.', 'Use &#160; or clean borders so calendar blanks stay aligned.'],
  ['direction', 'EPUB & Writing Modes', 'ltr | rtl', 'direction: rtl;', 'EPUB 2 & 3.3 Core', 'Sets inline text direction (Left-to-Right or Right-to-Left for Hebrew, Arabic, Urdu, Persian).', 'Always pair with HTML dir="rtl" attribute so semantics survive even if CSS is stripped!'],
  ['unicode-bidi', 'EPUB & Writing Modes', 'normal | embed | isolate | bidi-override', 'unicode-bidi: isolate;', 'EPUB 2 & 3.3 (isolate: EPUB 3)', 'Controls how mixed LTR/RTL phrases interact with surrounding punctuation.', 'Prefer HTML <bdi> or unicode-bidi: isolate for inline Hebrew/Arabic quotes.'],
  ['text-orientation', 'EPUB & Writing Modes', 'mixed | upright | sideways', 'text-orientation: upright;', 'EPUB 3.3 Vertical CJK', 'Controls character rotation inside vertical-rl Japanese/Chinese layouts.', 'Use mixed for normal Japanese vertical books; upright for vertical acronyms.'],
  ['text-combine-upright', 'EPUB & Writing Modes', 'none | all', 'text-combine-upright: all;', 'EPUB 3.3 Vertical CJK (Tate-chū-yoko)', 'Sets 2-digit numbers (e.g. “24”) horizontally side-by-side inside a single vertical CJK character cell.', 'Essential for dates and chapter numbers in vertical Japanese EPUBs!'],
  ['ruby-position', 'EPUB & Writing Modes', 'over | under | inter-character', 'ruby-position: over;', 'EPUB 3.3 Ruby / Furigana', 'Controls whether <rt> furigana glosses appear above (horizontal) / right (vertical) or beneath base characters.', 'Defaults cleanly to over for Japanese furigana.'],
  ['-epub-writing-mode', 'EPUB & Writing Modes', 'horizontal-tb | vertical-rl | vertical-lr', '-epub-writing-mode: vertical-rl;', 'EPUB 3.0 Prefixed Alias', 'Legacy EPUB 3.0 prefixed alias for writing-mode.', 'Always place standard unprefixed writing-mode right after -epub-writing-mode.'],
  ['-epub-hyphens', 'EPUB & Writing Modes', 'none | manual | auto', '-epub-hyphens: auto;', 'EPUB 3.0 Prefixed Alias', 'Legacy EPUB 3.0 prefixed alias for hyphens (often paired with -webkit-hyphens and standard hyphens).', 'Disable on headings: -epub-hyphens: none; -webkit-hyphens: none; hyphens: none;'],
];

for (const [prop, category, syntax, snippet, epubStatus, desc, tip] of EXTRA_EPUB_CSS) {
  CSS_REFERENCE.push({
    prop,
    category,
    syntax,
    snippet,
    epubStatus,
    desc,
    tip,
    mdn: MDN_CSS_BASE + prop.replace(/^-epub-/, ''),
    epubUrl: EPUB_SPEC_BASE + '#sec-css-req',
    epubLabel: 'W3C EPUB 3.3 § CSS Profile',
  });
}

function getCSSEpubBadges(entry) {
  const st = String(entry?.epubStatus || '');
  const isE2 = /EPUB 2/i.test(st);
  const isPrint = /Print CSS/i.test(st) && !isE2;
  const e2 = isE2 ? '✓ Supported' : (isPrint ? 'Print / Paged' : '✕ EPUB 3 Only');
  const e2Cls = isE2 ? 'clean' : (isPrint ? 'muted' : 'warn');
  const e3 = /Legacy|Prefixed/i.test(st) ? '✓ Alias (Legacy)' : '✓ Supported';
  return { e2, e2Cls, e3, e3Cls: 'clean', isE2 };
}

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
  const b = getCSSEpubBadges(entry);

  const card = document.createElement('div');
  card.className = 'studio-popover css-doc-card';
  card.innerHTML = `
    <div class="pop-header">
      <code class="css-doc-prop">${escapeHTML(entry.prop)}</code>
      <span class="tab-badge">${escapeHTML(entry.category)}</span>
      <button type="button" class="pop-close" title="Close">×</button>
    </div>
    <div style="display:flex;gap:5px;flex-wrap:wrap;margin:5px 0">
      <span class="lib-val-pill ${b.e2Cls}" style="font-size:10px">EPUB 2.0.1: ${escapeHTML(b.e2)}</span>
      <span class="lib-val-pill ${b.e3Cls}" style="font-size:10px">EPUB 3+: ${escapeHTML(b.e3)}</span>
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
    tab.cssRefState = { query: '', category: 'All', epubVer: 'all' };
  }
  const st = tab.cssRefState;
  const categories = ['All', ...Array.from(new Set(CSS_REFERENCE.map((x) => x.category)))];
  const q = st.query.trim().toLowerCase();

  const filtered = CSS_REFERENCE.filter((it) => {
    if (st.category !== 'All' && it.category !== st.category) return false;
    const b = getCSSEpubBadges(it);
    if (st.epubVer === 'epub2' && !b.isE2) return false;
    if (st.epubVer === 'epub3only' && b.isE2) return false;
    if (!q) return true;
    return it.prop.toLowerCase().includes(q)
      || it.desc.toLowerCase().includes(q)
      || it.tip.toLowerCase().includes(q)
      || it.syntax.toLowerCase().includes(q)
      || it.epubStatus.toLowerCase().includes(q);
  });

  container.className = 'special-tab-view regex-lab-view';
  container.innerHTML = `
    <div class="regex-lab-inner">
      <div class="regex-lab-header">
        <div>
          <h2>CSS Reference — Complete EPUB 2.0.1 &amp; EPUB 3+ Property Guide (${CSS_REFERENCE.length} Properties)</h2>
          <p class="mini-card-sub">MDN-style reference for every CSS property &amp; at-rule supported across EPUB 2.0.1 (CSS 2.1) and EPUB 3.0–3.3 — with compatibility pills, e-reader notes, 1-click snippet insertion, and direct Mozilla MDN &amp; W3C links. Tip: press <code>Ctrl+Space</code> or <code>F1</code> on any property inside a <code>.css</code> file (or any tag in <code>.xhtml</code>!).</p>
        </div>
        <div style="display:flex;gap:6px;flex-shrink:0">
          <button class="btn" id="cr-open-w3c">W3C EPUB 3.3 Spec ↗</button>
          <button class="btn" id="cr-open-mdn">MDN CSS Reference ↗</button>
        </div>
      </div>

      <div class="proj-switcher-controls" style="margin-bottom:12px">
        <input type="text" id="cr-search" value="${escapeHTML(st.query)}" placeholder="Filter ${CSS_REFERENCE.length} CSS properties (e.g. text-indent, border-collapse, @font-face, hyphens, ruby-position)…" />
        <select id="cr-cat">
          ${categories.map((c) => `<option value="${escapeHTML(c)}" ${st.category === c ? 'selected' : ''}>${escapeHTML(c)}</option>`).join('')}
        </select>
        <select id="cr-epub-ver" title="Filter by EPUB Version Support">
          <option value="all" ${(st.epubVer || 'all') === 'all' ? 'selected' : ''}>All EPUB Versions (${CSS_REFERENCE.length})</option>
          <option value="epub2" ${st.epubVer === 'epub2' ? 'selected' : ''}>✓ EPUB 2.0.1 Safe</option>
          <option value="epub3only" ${st.epubVer === 'epub3only' ? 'selected' : ''}>★ EPUB 3+ Only</option>
        </select>
      </div>

      <div class="css-ref-grid">
        ${filtered.map((it) => {
          const b = getCSSEpubBadges(it);
          return `
          <div class="mini-card css-ref-card">
            <div class="mini-card-head" style="flex-wrap:wrap;gap:5px">
              <code style="font-size:13.5px;color:var(--syn-attr)">${escapeHTML(it.prop)}</code>
              <span class="lib-val-pill ${b.e2Cls}" style="font-size:10px">EPUB 2.0.1: ${escapeHTML(b.e2)}</span>
              <span class="lib-val-pill ${b.e3Cls}" style="font-size:10px">EPUB 3+: ${escapeHTML(b.e3)}</span>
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
        `;
        }).join('')}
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
  container.querySelector('#cr-epub-ver')?.addEventListener('change', (e) => {
    st.epubVer = e.target.value;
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
