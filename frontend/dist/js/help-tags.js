// Comprehensive EPUB 2.0.1 & EPUB 3+ XHTML Tag Reference (100% table-free, list/card-first)
// W3C EPUB 3.3 / XHTML 1.1 authoritative accuracy paired with W3Schools-style plain-English friendliness.

import { api } from './api.js';
import { escapeHTML } from './editor.js';
import { CSS_REFERENCE } from './css-reference.js';

export const EPUB_TAG_REFERENCE = [
  // --- 1. DOCUMENT HEADER & BOILERPLATE ---
  {
    cat: 'head', tag: '<?xml version="1.0" encoding="UTF-8"?>', name: 'XML Declaration',
    epub2: 'Recommended', epub3: 'Recommended', e2Cls: 'clean', e3Cls: 'clean',
    summary: 'Tells XML parsers and e-readers that this chapter file is strict XML 1.0 encoded in UTF-8 (essential for curly quotes, accents, Greek, Esperanto & Japanese). Must be the very first characters on Line 1 if present.',
    attrs: 'version="1.0", encoding="UTF-8"',
    example: '<?xml version="1.0" encoding="UTF-8"?>',
  },
  {
    cat: 'head', tag: '<!DOCTYPE html>', name: 'Document Type Declaration',
    epub2: 'XHTML 1.1 DTD', epub3: 'Required (HTML5)', e2Cls: 'muted', e3Cls: 'clean',
    summary: 'Declares the markup standard. EPUB 3 uses the ultra-clean HTML5 <!DOCTYPE html>. Legacy EPUB 2.0.1 used the verbose XHTML 1.1 DTD (which allowed HTML4 named entities like &mdash;, whereas EPUB 3 forbids them in favour of raw UTF-8 or numeric &#8212;!).',
    attrs: 'None',
    example: '<!DOCTYPE html>',
  },
  {
    cat: 'head', tag: '<html xmlns="…">', name: 'Root Document Element',
    epub2: 'Required', epub3: 'Required (+ epub ns)', e2Cls: 'clean', e3Cls: 'clean',
    summary: 'Wraps the entire chapter. Always declare the XHTML namespace, plus xmlns:epub on EPUB 3 if using epub:type semantics, AND set xml:lang + lang (e.g. en-GB) for accessibility, hyphenation, and screen readers!',
    attrs: 'xmlns, xmlns:epub, xml:lang, lang, dir',
    example: '<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="en-GB" lang="en-GB">',
  },
  {
    cat: 'head', tag: '<head>', name: 'Document Header Container',
    epub2: 'Required', epub3: 'Required', e2Cls: 'clean', e3Cls: 'clean',
    summary: 'Holds non-visible metadata for the chapter: character set, chapter title, and CSS stylesheet links. Nothing inside <head> appears directly on the page.',
    attrs: 'None',
    example: '<head>\n\t<meta charset="UTF-8"/>\n\t<title>Chapter 1</title>\n\t<link href="styles/zstylesheet.css" rel="stylesheet" type="text/css"/>\n</head>',
  },
  {
    cat: 'head', tag: '<meta/>', name: 'Metadata Tag',
    epub2: 'Supported (http-equiv)', epub3: 'Supported (charset)', e2Cls: 'clean', e3Cls: 'clean',
    summary: 'Declares character encoding (<meta charset="UTF-8"/>) or Fixed-Layout viewport dimensions. Remember the self-closing slash /> required in strict XML/XHTML!',
    attrs: 'charset, name, content',
    example: '<meta charset="UTF-8"/>',
  },
  {
    cat: 'head', tag: '<title>', name: 'Document Title',
    epub2: 'Required', epub3: 'Required', e2Cls: 'clean', e3Cls: 'clean',
    summary: 'Names the XHTML document for accessibility tools, browser tabs, and reading-system headers. Must be non-empty inside every chapter <head> to pass EPUBCheck.',
    attrs: 'None',
    example: '<title>Chapter 1 — The Dark Pillar</title>',
  },
  {
    cat: 'head', tag: '<link/>', name: 'External Stylesheet Link',
    epub2: 'Required for CSS', epub3: 'Required for CSS', e2Cls: 'clean', e3Cls: 'clean',
    summary: 'Connects your chapter to your shared house CSS stylesheet (e.g. styles/zstylesheet.css). Paths are case-sensitive inside the EPUB ZIP container!',
    attrs: 'href, rel="stylesheet", type="text/css"',
    example: '<link href="styles/zstylesheet.css" rel="stylesheet" type="text/css"/>',
  },
  {
    cat: 'head', tag: '<style>', name: 'Embedded CSS Block',
    epub2: 'Supported', epub3: 'Supported', e2Cls: 'muted', e3Cls: 'muted',
    summary: 'Embeds page-specific CSS directly inside <head>. Valid, though putting rules in one shared external <link> stylesheet keeps your book cleaner and easier to maintain.',
    attrs: 'type="text/css"',
    example: '<style type="text/css">p.epigraph { font-style: italic; }</style>',
  },

  // --- 2. SECTIONING, LANDMARKS & HEADINGS ---
  {
    cat: 'structure', tag: '<body>', name: 'Document Body',
    epub2: 'Required', epub3: 'Required', e2Cls: 'clean', e3Cls: 'clean',
    summary: 'Contains all visible book content — headings, paragraphs, poetry, tables, images, and footnotes. In EPUB 3, you can put epub:type="bodymatter chapter" directly on <body> or an inner <section>.',
    attrs: 'epub:type, id, class, xml:lang',
    example: '<body epub:type="bodymatter">',
  },
  {
    cat: 'structure', tag: '<section>', name: 'Thematic Section (HTML5)',
    epub2: '✕ EPUB 3 Only', epub3: '★ Semantic Preferred', e2Cls: 'warn', e3Cls: 'clean',
    summary: 'Groups a logical chapter, preface, appendix, or endnotes block. Paired with epub:type="chapter" and role="doc-chapter", it powers screen-reader navigation and EPUB Accessibility 1.1 compliance.',
    attrs: 'epub:type, role, id, class, aria-labelledby',
    example: '<section epub:type="chapter" role="doc-chapter" id="ch1">\n\t<h1>Chapter One</h1>\n</section>',
  },
  {
    cat: 'structure', tag: '<nav>', name: 'Navigation Document (TOC / Landmarks)',
    epub2: '✕ EPUB 3 Only', epub3: '★ Mandatory in toc.xhtml', e2Cls: 'warn', e3Cls: 'clean',
    summary: 'Defines the machine-readable Table of Contents (<nav epub:type="toc">), Landmarks (<nav epub:type="landmarks">), or Page List (<nav epub:type="page-list">) inside EPUB 3’s Navigation Document.',
    attrs: 'epub:type, id, hidden',
    example: '<nav epub:type="toc" id="toc">\n\t<h1>Contents</h1>\n\t<ol><li><a href="chapter1.xhtml">Chapter 1</a></li></ol>\n</nav>',
  },
  {
    cat: 'structure', tag: '<aside>', name: 'Sidebar / Popup Footnote',
    epub2: '✕ EPUB 3 Only', epub3: '★ Popup Footnotes!', e2Cls: 'warn', e3Cls: 'clean',
    summary: 'Marks tangential sidebars, pull-quotes, or — crucially in EPUB 3 — popup footnotes (<aside epub:type="footnote" id="fn1">)! Apple Books, Kobo, Kindle, and Ebookbuild Studio automatically pop <aside epub:type="footnote"> into a clean overlay when tapped!',
    attrs: 'epub:type="footnote", role="doc-footnote", id',
    example: '<aside epub:type="footnote" id="fn1"><p>First printed in 1813.</p></aside>',
  },
  {
    cat: 'structure', tag: '<article>', name: 'Self-Contained Composition',
    epub2: '✕ EPUB 3 Only', epub3: 'Supported', e2Cls: 'warn', e3Cls: 'clean',
    summary: 'Wraps an independent short story, essay, letter, or newspaper clipping embedded inside a chapter or anthology.',
    attrs: 'epub:type, id, class',
    example: '<article class="newspaper"><p>Monthly Critical Gazette, Dec 1824.</p></article>',
  },
  {
    cat: 'structure', tag: '<header> / <footer>', name: 'Section Header & Footer',
    epub2: '✕ EPUB 3 Only', epub3: 'Supported', e2Cls: 'warn', e3Cls: 'clean',
    summary: 'Wraps introductory chapter title/epigraph blocks (<header>) or closing colophon/source notes (<footer>) inside a <section>. (Not for running print page headers — those use CSS @page.)',
    attrs: 'class, id',
    example: '<header><h1 class="heading">Editor’s Notes</h1></header>',
  },
  {
    cat: 'structure', tag: '<h1> – <h6>', name: 'Heading Levels 1 through 6',
    epub2: 'Supported', epub3: '★ Accessibility Core', e2Cls: 'clean', e3Cls: 'clean',
    summary: 'Defines the structural outline of your book (<h1> chapter title, <h2> major section, <h3> subheading). Never skip levels (e.g. jumping <h1> straight to <h4>) or use bold <p> tags as fake headings — screen readers and auto-TOC builders rely on real headings!',
    attrs: 'id, class',
    example: '<h1 id="dramatis-personae" class="subheading">Dramatis Personae</h1>',
  },
  {
    cat: 'structure', tag: '<div>', name: 'Generic Block Container',
    epub2: 'Supported', epub3: 'Supported', e2Cls: 'clean', e3Cls: 'clean',
    summary: 'A neutral block wrapper with no built-in meaning — ideal for styling image boxes, letters, terminal mockups, or newspaper clippings when no more specific semantic tag fits.',
    attrs: 'class, id, xml:lang',
    example: '<div class="image-center"><img src="images/plate1.jpg" alt="Plate 1"/></div>',
  },

  // --- 3. TEXT & BLOCKS ---
  {
    cat: 'blocks', tag: '<p>', name: 'Paragraph',
    epub2: 'Supported', epub3: 'Supported', e2Cls: 'clean', e3Cls: 'clean',
    summary: 'The workhorse of every book! Represents a single paragraph of prose or poetry line. Avoid empty spacer paragraphs (<p>&#160;</p>) — use CSS margin-top classes like class="top" instead.',
    attrs: 'class, id, xml:lang',
    example: '<p class="noindent top">The year was 1934…</p>',
  },
  {
    cat: 'blocks', tag: '<blockquote>', name: 'Block Quotation',
    epub2: 'Supported', epub3: 'Supported', e2Cls: 'clean', e3Cls: 'clean',
    summary: 'Marks an extended quotation from another work, letter, or Scripture passage. Always put block-level <p> tags inside <blockquote> in strict XHTML (never bare text directly inside <blockquote> in EPUB 2!).',
    attrs: 'cite, class, xml:lang',
    example: '<blockquote class="scripture"><p>The one who sows to please the Spirit…</p></blockquote>',
  },
  {
    cat: 'blocks', tag: '<pre>', name: 'Preformatted Text',
    epub2: 'Supported', epub3: 'Supported', e2Cls: 'clean', e3Cls: 'clean',
    summary: 'Preserves exact spaces and line breaks in monospace font — essential for code listings, terminal calendars, and ASCII diagrams. Keep lines ≤64–72 characters so they fit cleanly on 6″ e-ink screens!',
    attrs: 'class',
    example: '<pre><code>cal September 1967</code></pre>',
  },
  {
    cat: 'blocks', tag: '<hr/>', name: 'Thematic / Scene Break',
    epub2: 'Supported', epub3: 'Supported', e2Cls: 'clean', e3Cls: 'clean',
    summary: 'Represents a scene break or shift in topic. Style via CSS (e.g. centered rule or fleuron ❦) and always self-close with /> in XHTML.',
    attrs: 'class',
    example: '<hr class="scene-break"/>',
  },
  {
    cat: 'blocks', tag: '<br/>', name: 'Line Break',
    epub2: 'Supported', epub3: 'Supported', e2Cls: 'clean', e3Cls: 'clean',
    summary: 'Forces a single line break inside poetry stanzas, postal addresses, or two-line headings. Never stack <br/><br/> to fake paragraph spacing!',
    attrs: 'class',
    example: 'On Christ’s Hospital, and the<br/>Character of the Boys',
  },
  {
    cat: 'blocks', tag: '<figure> & <figcaption>', name: 'Illustration Figure & Caption',
    epub2: '✕ EPUB 3 Only', epub3: '★ Semantic Preferred', e2Cls: 'warn', e3Cls: 'clean',
    summary: 'Semantically binds an image, SVG, poem, or code listing together with its caption so e-readers (with CSS break-inside: avoid) keep the picture and its caption on the same page!',
    attrs: 'class, id',
    example: '<figure class="plate">\n\t<img src="images/uranias-mirror.jpg" alt="Urania’s Mirror Box"/>\n\t<figcaption>Figure 1: Urania’s Mirror (1824).</figcaption>\n</figure>',
  },
  {
    cat: 'blocks', tag: '<details> & <summary>', name: 'Collapsible Disclosure (EPUB 3)',
    epub2: '✕ EPUB 3 Only', epub3: 'Partial Reader Support', e2Cls: 'warn', e3Cls: 'muted',
    summary: 'Creates a toggleable answer/spoiler box in modern HTML5 reading systems (degrades cleanly to open text on older e-ink Kindles).',
    attrs: 'open',
    example: '<details><summary>Translator’s Note</summary><p>Original 1907 French text…</p></details>',
  },

  // --- 4. LISTS ---
  {
    cat: 'lists', tag: '<ul> & <li>', name: 'Unordered (Bulleted) List',
    epub2: 'Supported', epub3: 'Supported', e2Cls: 'clean', e3Cls: 'clean',
    summary: 'Creates a bulleted list (e.g. recipe ingredients, dramatis personae, bibliographies). Only <li> elements may be direct children of <ul> (nest sub-lists inside an <li>, never directly inside <ul>!).',
    attrs: 'class',
    example: '<ul>\n\t<li>340 g unsalted butter</li>\n\t<li>4 eggs</li>\n</ul>',
  },
  {
    cat: 'lists', tag: '<ol> & <li>', name: 'Ordered (Numbered) List',
    epub2: 'Supported', epub3: 'Supported', e2Cls: 'clean', e3Cls: 'clean',
    summary: 'Creates a sequentially numbered or lettered list (recipe steps, chronological timelines, TOC items). Use CSS list-style-type (lower-alpha, upper-roman) rather than deprecated HTML type attributes.',
    attrs: 'start, reversed (EPUB 3), class',
    example: '<ol class="lower-alpha">\n\t<li>Preheat oven to 160°C.</li>\n\t<li>Fold in currants.</li>\n</ol>',
  },
  {
    cat: 'lists', tag: '<dl>, <dt> & <dd>', name: 'Description / Glossary List',
    epub2: 'Supported', epub3: '★ Ideal for Glossaries!', e2Cls: 'clean', e3Cls: 'clean',
    summary: 'Pairs terms (<dt>) with their definitions (<dd>) — tailor-made for book glossaries, Dramatis Personae, and multilingual vocabulary appendices.',
    attrs: 'class',
    example: '<dl>\n\t<dt>Fleuron</dt>\n\t<dd>A floral typographic ornament (❦).</dd>\n</dl>',
  },

  // --- 5. INLINE SEMANTICS, TYPOGRAPHY & RUBY ---
  {
    cat: 'inline', tag: '<span>', name: 'Generic Inline Wrapper',
    epub2: 'Supported', epub3: 'Supported', e2Cls: 'clean', e3Cls: 'clean',
    summary: 'The essential inline styling & language hook: powers Motley Press drop caps (<span class="initial">), small caps (<span class="sc">), and foreign language tagging (<span xml:lang="fr">).',
    attrs: 'class, xml:lang, lang, dir, id',
    example: '<span class="initial">I</span> <span class="sc">Had One Just</span> flogging.',
  },
  {
    cat: 'inline', tag: '<i> vs <em>', name: 'Italic (Typographic vs Stress Emphasis)',
    epub2: 'Supported', epub3: 'Supported (Distinct Roles)', e2Cls: 'clean', e3Cls: 'clean',
    summary: 'HTML5 / EPUB 3 makes a clean editorial distinction: use <em> for vocal stress (“He <em>was</em> one of us”) so screen readers inflect it, and <i> for book titles, foreign loanwords, taxonomic names, and ships (<i>Ursa Major</i>, <i>Le Guide culinaire</i>).',
    attrs: 'xml:lang, class',
    example: 'Read <i>The Dark Pillar</i> — it <em>really</em> shines.',
  },
  {
    cat: 'inline', tag: '<b> vs <strong>', name: 'Bold (Offset vs Strong Importance)',
    epub2: 'Supported', epub3: 'Supported (Distinct Roles)', e2Cls: 'clean', e3Cls: 'clean',
    summary: 'Use <strong> for genuinely urgent/important warnings or key assertions (announced with emphasis by screen readers), and <b> for purely visual lead-ins such as speaker names or recipe step labels.',
    attrs: 'class',
    example: '<b>Hollandaise.</b> — <strong>Warning:</strong> do not overheat.',
  },
  {
    cat: 'inline', tag: '<a href="…">', name: 'Hyperlink & Footnote Callout',
    epub2: 'Supported', epub3: '★ Bidirectional Footnotes', e2Cls: 'clean', e3Cls: 'clean',
    summary: 'Creates internal chapter jumps (<a href="chapter1.xhtml">), external web links, and clickable EPUB 3 popup footnote links (<a epub:type="noteref" href="#fn1">1</a>). Never nest an <a> inside another <a>!',
    attrs: 'href, id, epub:type="noteref", role="doc-noteref"',
    example: '<a id="cit-1" epub:type="noteref" href="#ref-1">1</a>',
  },
  {
    cat: 'inline', tag: '<cite> & <q>', name: 'Work Title Citation & Inline Quote',
    epub2: 'Supported', epub3: 'Supported', e2Cls: 'clean', e3Cls: 'clean',
    summary: '<cite> semantically marks the title of a book, play, painting, or film (default italic). <q> marks a short inline quotation (be aware some e-readers auto-add curly quotes around <q>, so most presses prefer explicit “…” instead).',
    attrs: 'cite, class',
    example: 'In <cite>Waiting for Godot</cite>, Beckett observes the classical unities.',
  },
  {
    cat: 'inline', tag: '<sup> & <sub>', name: 'Superscript & Subscript',
    epub2: 'Supported', epub3: 'Supported', e2Cls: 'clean', e3Cls: 'clean',
    summary: 'Raises or lowers inline text — indispensable for chemical formulas (BaSO<sub>4</sub>, H<sub>2</sub>SO<sub>4</sub>), ordinals (19<sup>th</sup>), fractions, and footnote numbers. Set CSS line-height: 0 on sup/sub so lines don’t gap unevenly!',
    attrs: 'class',
    example: 'Barium sulphate (BaSO<sub>4</sub>) in the 20<sup>th</sup> century.',
  },
  {
    cat: 'inline', tag: '<code>, <kbd> & <samp>', name: 'Code, Keyboard & Output',
    epub2: 'Supported', epub3: 'Supported', e2Cls: 'clean', e3Cls: 'clean',
    summary: 'Monospace semantic tags: <code> for programming/markup snippets, <kbd> for keyboard shortcuts (Ctrl+S), and <samp> for program output.',
    attrs: 'class',
    example: 'Press <kbd>Ctrl+Alt+T</kbd> to insert a <code>&lt;table&gt;</code>.',
  },
  {
    cat: 'inline', tag: '<abbr> & <dfn>', name: 'Abbreviation & Defining Instance',
    epub2: 'Supported', epub3: 'Supported', e2Cls: 'clean', e3Cls: 'clean',
    summary: '<abbr title="…"> gives screen readers the full expansion of an acronym/initialism; <dfn> marks the exact spot where a specialist term is first defined.',
    attrs: 'title',
    example: '<abbr title="International Standard Book Number">ISBN</abbr>',
  },
  {
    cat: 'inline', tag: '<small>, <mark> & <time>', name: 'Fine Print, Highlight & Machine Date',
    epub2: '<small> only', epub3: 'All Supported', e2Cls: 'muted', e3Cls: 'clean',
    summary: '<small> marks copyright fine print/side comments; <mark> highlights reference matches; <time datetime="1967-09-04"> encodes unambiguous ISO-8601 dates for assistive tech.',
    attrs: 'datetime (on <time>)',
    example: '<time datetime="1967-09-04">4 September 1967</time>',
  },
  {
    cat: 'inline', tag: '<del> & <ins>', name: 'Editorial Deletion & Insertion',
    epub2: 'Supported', epub3: 'Supported', e2Cls: 'clean', e3Cls: 'clean',
    summary: 'Marks scholarly textual variants, manuscript redactions, or tracked errata (strikethrough for <del>, underline for <ins>).',
    attrs: 'cite, datetime',
    example: '<del>brownie</del> <ins>Brownie</ins>',
  },
  {
    cat: 'inline', tag: '<ruby>, <rt> & <rp>', name: 'Ruby / Furigana Glosses',
    epub2: '✕ EPUB 3 Only', epub3: '★ Essential for Japanese/CJK!', e2Cls: 'warn', e3Cls: 'clean',
    summary: 'Places tiny phonetic reading guides (Japanese furigana, Chinese pinyin, or glosses) directly above base characters, with <rp> fallback parentheses for older reading systems.',
    attrs: 'None',
    example: '<ruby>積<rp>(</rp><rt>つ</rt><rp>)</rp></ruby>ん<ruby>読<rp>(</rp><rt>どく</rt><rp>)</rp></ruby>',
  },
  {
    cat: 'inline', tag: '<bdi> & <bdo>', name: 'Bidirectional Text Isolation / Override',
    epub2: '<bdo> only', epub3: 'Both Supported', e2Cls: 'muted', e3Cls: 'clean',
    summary: 'Essential when quoting Right-to-Left Hebrew or Arabic words inside Left-to-Right English prose so adjacent punctuation doesn’t jump to the wrong side!',
    attrs: 'dir="rtl" | "ltr"',
    example: 'Hebrew <bdi dir="rtl" xml:lang="he">שָׁלוֹם</bdi> (shalom).',
  },

  // --- 6. TABLES ---
  {
    cat: 'tables', tag: '<table>', name: 'Data Table Container',
    epub2: 'Supported', epub3: 'Supported', e2Cls: 'clean', e3Cls: 'clean',
    summary: 'Holds genuine tabular data (ingredient grids, verb conjugations, calendars, indices). Keep tables narrow (2–4 columns) for 6″ e-readers — and use Studio’s Google Docs–style Grid Picker (Ctrl+Alt+T) to generate clean visual table syntax!',
    attrs: 'class, id',
    example: '<table>\n\t<tr><th>Column 1</th><th>Column 2</th></tr>\n\t<tr><td>Row 1, Col 1</td><td>Row 1, Col 2</td></tr>\n</table>',
  },
  {
    cat: 'tables', tag: '<caption>', name: 'Table Caption / Title',
    epub2: 'Supported', epub3: '★ Accessibility Best Practice', e2Cls: 'clean', e3Cls: 'clean',
    summary: 'Provides an official title for a <table> (must be the very first child inside <table>) — read aloud first by screen readers before traversing cells.',
    attrs: 'class',
    example: '<table>\n\t<caption>Spanish vs. French Conjugation of “to run”</caption>',
  },
  {
    cat: 'tables', tag: '<thead>, <tbody> & <tfoot>', name: 'Table Row Groups',
    epub2: 'Supported', epub3: '★ Repeating Print Headers', e2Cls: 'clean', e3Cls: 'clean',
    summary: 'Groups header rows (<thead>), data rows (<tbody>), and summary/totals rows (<tfoot>). When a long table breaks across pages, CSS print engines automatically repeat <thead> at the top of the next page!',
    attrs: 'class',
    example: '<thead>\n\t<tr><th>Person</th><th>Present</th></tr>\n</thead>',
  },
  {
    cat: 'tables', tag: '<tr>, <th> & <td>', name: 'Table Row, Header Cell & Data Cell',
    epub2: 'Supported', epub3: 'Supported', e2Cls: 'clean', e3Cls: 'clean',
    summary: '<tr> defines one horizontal row; <th> marks a bold/semantic column or row header (add scope="col" or scope="row" for accessibility!); <td> holds regular cell data. Writing each <tr> on a single line makes your XHTML read visually just like a real table!',
    attrs: 'scope="col"|"row", colspan, rowspan, class',
    example: '<tr><th scope="col">Column 1</th><th scope="col">Column 2</th></tr>',
  },
  {
    cat: 'tables', tag: '<colgroup> & <col/>', name: 'Column Width & Styling Groups',
    epub2: 'Supported', epub3: 'Supported', e2Cls: 'clean', e3Cls: 'clean',
    summary: 'Lets you assign percentage widths or classes to entire vertical columns at once without repeating class="…" on every single <td> cell.',
    attrs: 'span, class, style',
    example: '<colgroup><col style="width:35%"/><col style="width:65%"/></colgroup>',
  },

  // --- 7. MEDIA, GRAPHICS & MATH ---
  {
    cat: 'media', tag: '<img/>', name: 'Embedded Image',
    epub2: 'Supported (PNG/JPG/GIF/SVG)', epub3: 'Supported (+ WebP)', e2Cls: 'clean', e3Cls: 'clean',
    summary: 'Embeds an illustration, photograph, or diagram. ALWAYS include an alt="…" attribute (use alt="" only for purely decorative ornaments) and always self-close with /> in XHTML. Keep sRGB colour space!',
    attrs: 'src, alt (REQUIRED), class, width, height',
    example: '<img class="image" src="images/Bouillabaisse_01.jpg" alt="A bowl of Marseille bouillabaisse"/>',
  },
  {
    cat: 'media', tag: '<svg>', name: 'Inline Scalable Vector Graphics',
    epub2: 'Supported (Partial)', epub3: '★ Native Core Media Type', e2Cls: 'muted', e3Cls: 'clean',
    summary: 'Renders razor-sharp diagrams, cover wrappers, fleurons, maps, and callouts at any zoom level on HiDPI and e-ink screens with tiny file sizes.',
    attrs: 'xmlns="http://www.w3.org/2000/svg", viewBox, role="img"',
    example: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" role="img"><circle cx="50" cy="50" r="40"/></svg>',
  },
  {
    cat: 'media', tag: '<audio> & <video>', name: 'Native Multimedia (EPUB 3)',
    epub2: '✕ EPUB 3 Only', epub3: 'Supported (+ <source/>)', e2Cls: 'warn', e3Cls: 'clean',
    summary: 'Embeds pronunciation clips (ideal for language courses!) or companion media using MP3/AAC audio or MP4/WebM video, with text fallback inside the tag for e-ink readers.',
    attrs: 'controls, src, preload',
    example: '<audio controls="controls" src="audio/esperanto-01.mp3">Audio clip unavailable on this device.</audio>',
  },
  {
    cat: 'media', tag: '<math>', name: 'MathML Equations',
    epub2: '✕ EPUB 3 Only', epub3: '★ Native MathML Core', e2Cls: 'warn', e3Cls: 'clean',
    summary: 'Typesets accessible, reflowable mathematical notation natively inside EPUB 3 (declare properties="mathml" in content.opf manifest item!).',
    attrs: 'xmlns="http://www.w3.org/1998/Math/MathML", alttext',
    example: '<math xmlns="http://www.w3.org/1998/Math/MathML"><msup><mi>E</mi><none/></msup></math>',
  },

  {
    cat: 'structure', tag: '<main>', name: 'Main Landmark Content (HTML5)',
    epub2: '✕ EPUB 3 Only', epub3: '★ Accessibility Core', e2Cls: 'warn', e3Cls: 'clean',
    summary: 'Identifies the primary content region of an XHTML chapter (use at most once per file) so screen-reader “Skip to main content” shortcuts work cleanly.',
    attrs: 'id, class, epub:type, role="main"',
    example: '<main epub:type="bodymatter">\n\t<section epub:type="chapter">…</section>\n</main>',
  },
  {
    cat: 'structure', tag: '<address>', name: 'Contact / Publisher Information',
    epub2: 'Supported', epub3: 'Supported', e2Cls: 'clean', e3Cls: 'clean',
    summary: 'Provides publisher, colophon, or author contact information (renders italic by default; style cleanly via CSS).',
    attrs: 'class, id',
    example: '<address class="colophon">Motley Press · London</address>',
  },
  {
    cat: 'inline', tag: '<wbr/>', name: 'Word Break Opportunity',
    epub2: '✕ EPUB 3 Only', epub3: 'Supported', e2Cls: 'warn', e3Cls: 'clean',
    summary: 'Suggests an optional line-break point inside long URLs, file paths, or compound words without inserting a visible hyphen.',
    attrs: 'None',
    example: 'https://example.org/<wbr/>catalogue/<wbr/>2026',
  },
  {
    cat: 'inline', tag: '<u> & <s>', name: 'Unarticulated Annotation & Stale Strikethrough',
    epub2: '⚠ Deprecated (HTML4)', epub3: 'Supported (Semantic)', e2Cls: 'warn', e3Cls: 'clean',
    summary: 'Redefined in HTML5/EPUB 3: <u> marks non-textual annotations (e.g. Chinese proper-name marks or deliberate misspellings — avoid for emphasis since underlines look like hyperlinks!), and <s> marks no-longer-accurate text (e.g. old prices).',
    attrs: 'class, id',
    example: '<p>Was <s>£12.99</s> — now £7.99.</p>',
  },
  {
    cat: 'inline', tag: '<var>, <data> & <output>', name: 'Variable, Machine Value & Script Output',
    epub2: '<var> only', epub3: 'All Supported', e2Cls: 'muted', e3Cls: 'clean',
    summary: '<var> italicises mathematical/programming variables; <data value="…"> attaches machine-readable metadata to human text; <output> holds results of scripted EPUB 3 calculations.',
    attrs: 'value (on <data>), for/name (on <output>)',
    example: 'Solve for <var>x</var> where <data value="9780141439518">ISBN-13</data>.',
  },
  {
    cat: 'media', tag: '<picture>, <source/> & <track/>', name: 'Responsive Media & Captions (EPUB 3)',
    epub2: '✕ EPUB 3 Only', epub3: 'Supported (Reader-Dependent)', e2Cls: 'warn', e3Cls: 'muted',
    summary: '<picture> wraps alternate image <source/> formats (e.g. WebP + JPEG fallback) around a mandatory <img/>; <track/> adds WebVTT subtitles/captions to <video>/<audio>. Test fallbacks on older Kindles!',
    attrs: 'srcset, type, media, src, kind, srclang, label',
    example: '<picture>\n\t<source srcset="images/map.webp" type="image/webp"/>\n\t<img src="images/map.jpg" alt="Map of Gibraltar"/>\n</picture>',
  },
  {
    cat: 'media', tag: '<canvas>', name: 'Scriptable 2D/WebGL Drawing Surface',
    epub2: '✕ EPUB 3 Only', epub3: 'Scripted EPUB 3 Only', e2Cls: 'warn', e3Cls: 'muted',
    summary: 'Pixel canvas drawn via JavaScript (requires properties="scripted" in content.opf). Always place fallback text or an <img/> inside <canvas>…</canvas> because e-ink Kindles & non-scripted readers ignore it!',
    attrs: 'width, height, role="img", aria-label',
    example: '<canvas id="chart" width="400" height="220"><img src="images/chart-fallback.png" alt="Sales chart"/></canvas>',
  },
  {
    cat: 'scripting', tag: '<script>', name: 'Embedded or External JavaScript',
    epub2: '✕ Strictly Forbidden!', epub3: 'Optional (properties="scripted")', e2Cls: 'err', e3Cls: 'muted',
    summary: 'Loads local JavaScript in EPUB 3 interactive textbooks, quizzes, or diagrams. MANDATORY: declare properties="scripted" on the chapter’s <item> in content.opf, keep scripts local (never external CDNs), and ensure full readability when JS is disabled (e.g. Kindle KFX!).',
    attrs: 'src, type="text/javascript", defer',
    example: '<script src="js/quiz.js" defer="defer"></script>',
  },
  {
    cat: 'scripting', tag: '<noscript>', name: 'No-JavaScript Fallback Block',
    epub2: '✕ Forbidden', epub3: '★ Essential for Scripted EPUBs!', e2Cls: 'err', e3Cls: 'clean',
    summary: 'Displays graceful fallback prose, answers, or static images whenever a reading system disables JavaScript (Kindle, legacy RMSDK, accessibility modes). Every scripted EPUB 3 chapter should include <noscript>!',
    attrs: 'None',
    example: '<noscript><p>Interactive quiz requires JavaScript — see Appendix B for answers.</p></noscript>',
  },
  {
    cat: 'scripting', tag: '<form>, <input/>, <button>, <select>, <textarea>, <label>', name: 'Interactive HTML Forms & Controls',
    epub2: '✕ Not Supported', epub3: 'Scripted EPUB 3 (Partial)', e2Cls: 'err', e3Cls: 'muted',
    summary: 'Valid in EPUB 3 XHTML for local interactive exercises/workbooks (e.g. Apple Books, Thorium, Kobo KEPUB), but form submission to external URLs is blocked and Kindle/RMSDK strip or flatten interactive controls. Never rely on forms for core book prose!',
    attrs: 'type, name, value, id, for (on <label>), disabled, checked, placeholder',
    example: '<label for="q1">Capital of Esperantujo?</label>\n<input id="q1" type="text" placeholder="Type answer…"/>',
  },
  {
    cat: 'scripting', tag: '<progress>, <meter> & <dialog>', name: 'Progress Bar, Gauge & Modal Dialog',
    epub2: '✕ EPUB 3 Only', epub3: 'Partial (Modern WebKit/Blink)', e2Cls: 'warn', e3Cls: 'muted',
    summary: 'HTML5 semantic indicators and modal dialog boxes. Supported on Apple Books & Thorium; degrade gracefully by putting readable fallback text inside the element.',
    attrs: 'value, max, min, low, high, open',
    example: '<progress value="70" max="100">70%</progress>',
  },
  {
    cat: 'deprecated', tag: '<iframe>, <object> & <embed>', name: 'External/Nested Frames & Plugins',
    epub2: '⚠ <object> SVG/Fallback Only', epub3: '⚠ Restricted / Mostly Stripped!', e2Cls: 'warn', e3Cls: 'warn',
    summary: '<iframe> is heavily sandboxed or blocked across reading systems (and breaks pagination/CFI!). <embed> and <object> plugins (Flash/PDF) are forbidden in EPUB 3 — use inline <svg>, <img/>, <audio>, or <video> instead!',
    attrs: 'Avoid in reflowable books',
    example: '<!-- Avoid <iframe>/<embed>; use native inline <svg> or <img/> instead -->',
  },
  {
    cat: 'deprecated', tag: '<center>, <font>, <big>, <strike>, <tt>, <blink>', name: 'Obsolete HTML4 Presentational Tags',
    epub2: '⚠ Deprecated', epub3: '✕ Forbidden (EPUBCheck Error!)', e2Cls: 'warn', e3Cls: 'err',
    summary: 'Strictly obsolete in HTML5 & EPUB 3 — EPUBCheck will reject your book if these appear! Replace <center> with class="center", <font> with CSS font-family/color, <big> with font-size, <strike> with <del>/<s>, and <tt> with <code>.',
    attrs: 'Do not use',
    example: '<!-- Replace <center>Text</center> with: -->\n<p class="center">Text</p>',
  },
  {
    cat: 'deprecated', tag: '<acronym>, <applet>, <base/>, <frame>, <frameset>, <marquee>', name: 'Removed / Unsafe Legacy Elements',
    epub2: '⚠ Obsolete / Forbidden', epub3: '✕ Forbidden (EPUBCheck Error!)', e2Cls: 'warn', e3Cls: 'err',
    summary: 'Completely removed from HTML5 & EPUB 3 (<applet> Java plugins, <frameset>/<frame> layouts, <marquee> scrolling text, <acronym> -> use <abbr>). <base/> breaks relative OPF ZIP resolution across reading systems!',
    attrs: 'Do not use',
    example: '<abbr title="Digital Millennium Copyright Act">DMCA</abbr>',
  },
];

const TAG_CATS = [
  ['all', 'All Tags'],
  ['head', '1. Document Head'],
  ['structure', '2. Structure & Headings'],
  ['blocks', '3. Text & Blocks'],
  ['lists', '4. Lists'],
  ['inline', '5. Inline & Ruby'],
  ['tables', '6. Tables'],
  ['media', '7. Media & SVG'],
  ['scripting', '8. Scripting & Forms'],
  ['epub3only', '★ EPUB 3 Only'],
  ['deprecated', '✕ Unsupported / Deprecated'],
];

// Comprehensive HTML, XHTML, ARIA & EPUB Attributes Catalog (Supported + Deprecated)
export const EPUB_ATTR_REFERENCE = [
  { attr: 'xmlns', scope: '<html>, <svg>, <math>', epub2: 'Required', epub3: 'Required', e2Cls: 'clean', e3Cls: 'clean', summary: 'Declares the default XML namespace (`http://www.w3.org/1999/xhtml` on root `<html>`). Missing or misspelled `xmlns` fails EPUBCheck immediately!', example: '<html xmlns="http://www.w3.org/1999/xhtml">' },
  { attr: 'xmlns:epub', scope: '<html>', epub2: '✕ EPUB 3 Only', epub3: 'Required when using epub:*', e2Cls: 'warn', e3Cls: 'clean', summary: 'Declares the EPUB structural semantics namespace (`http://www.idpf.org/2007/ops`) required before using `epub:type` or `epub:prefix`.', example: '<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops">' },
  { attr: 'epub:type', scope: 'Any element (EPUB 3)', epub2: '✕ EPUB 3 Only', epub3: '★ Core Semantic Hook', e2Cls: 'warn', e3Cls: 'clean', summary: 'Assigns W3C EPUB Structural Semantics (`chapter`, `bodymatter`, `frontmatter`, `backmatter`, `toc`, `landmarks`, `noteref`, `footnote`, `endnote`, `epigraph`, `dedication`, `titlepage`, `glossary`). Powers Apple Books/Kobo/Studio popup footnotes!', example: '<a epub:type="noteref" role="doc-noteref" href="#fn1">1</a>' },
  { attr: 'epub:prefix', scope: '<html> / <package>', epub2: '✕ EPUB 3 Only', epub3: 'Supported', e2Cls: 'warn', e3Cls: 'clean', summary: 'Registers custom vocabulary prefixes (e.g. `z3998`, `schema`, `rendition`) for extended `epub:type` or OPF metadata terms.', example: '<html epub:prefix="z3998: http://www.daisy.org/z3998/2012/vocab/structure/#">' },
  { attr: 'xml:lang', scope: 'Global (Strict XML)', epub2: '★ Recommended', epub3: '★ Accessibility Core', e2Cls: 'clean', e3Cls: 'clean', summary: 'BCP-47 language tag (`en-GB`, `en-US`, `eo`, `fr`, `ja`, `ar`, `he`, `mi`) guiding hyphenation engines, dictionary popups, and screen-reader voices. Pair with `lang` in EPUB 3!', example: '<span xml:lang="eo" lang="eo">La Espero</span>' },
  { attr: 'lang', scope: 'Global', epub2: 'Optional (pair xml:lang)', epub3: '★ Required with xml:lang', e2Cls: 'muted', e3Cls: 'clean', summary: 'HTML language tag matching `xml:lang` on `<html>` and foreign-language inline `<span>`/`<i>` elements for WCAG / EPUB Accessibility 1.1 compliance.', example: '<html xml:lang="en-GB" lang="en-GB">' },
  { attr: 'dir', scope: 'Global', epub2: 'Supported', epub3: '★ Essential for RTL', e2Cls: 'clean', e3Cls: 'clean', summary: 'Sets text base direction (`ltr`, `rtl`, or `auto`). Mandatory on Arabic/Hebrew/Yiddish documents and `<bdi dir="rtl">` quotes!', example: '<bdi dir="rtl" xml:lang="he">שָׁלוֹם</bdi>' },
  { attr: 'id', scope: 'Global', epub2: 'Supported', epub3: 'Supported', e2Cls: 'clean', e3Cls: 'clean', summary: 'Unique document-wide fragment identifier (must contain no spaces and be unique per XHTML file!) targeted by `#anchor` TOC links, footnote backlinks, and `aria-labelledby`.', example: '<h2 id="ch1-sec2">The Crossing</h2>' },
  { attr: 'class', scope: 'Global', epub2: 'Supported', epub3: 'Supported', e2Cls: 'clean', e3Cls: 'clean', summary: 'Space-separated CSS styling class hooks (`class="noindent top"`). Prefer semantic CSS classes over inline `style="…"` for maintainable house style.', example: '<p class="noindent top">First paragraph…</p>' },
  { attr: 'style', scope: 'Global', epub2: 'Supported', epub3: 'Supported (Use Sparingly)', e2Cls: 'muted', e3Cls: 'muted', summary: 'Inline CSS declaration on one element. Valid in EPUB 2 & 3, though external stylesheet `class="…"` rules keep ebooks cleaner and easier to theme.', example: '<col style="width: 35%;"/>' },
  { attr: 'href', scope: '<a>, <link/>, <area/>', epub2: 'Required on links', epub3: 'Required on links', e2Cls: 'clean', e3Cls: 'clean', summary: 'Relative ZIP path (`styles/ebookbuild.css`, `chapter2.xhtml#fn1`) or external `https://…` URL. Case-sensitive inside EPUB containers — broken case passes on Windows but fails EPUBCheck & Kobo!', example: '<a href="biographies/thewolfqueen.xhtml#vol1">Vol. 1</a>' },
  { attr: 'src', scope: '<img/>, <audio>, <video>, <script>', epub2: 'Required', epub3: 'Required', e2Cls: 'clean', e3Cls: 'clean', summary: 'Relative path to an embedded local resource inside the EPUB container (remote `https://` images/scripts are forbidden unless explicitly declared `properties="remote-resources"` and usually blocked offline!).', example: '<img src="../images/cover.jpg" alt="Front cover"/>' },
  { attr: 'alt', scope: '<img/>', epub2: '★ Mandatory', epub3: '★ Mandatory (Accessibility)', e2Cls: 'clean', e3Cls: 'clean', summary: 'Alternative text read aloud by screen readers and shown if an image fails to load. ALWAYS required by EPUBCheck on every `<img/>` — use empty `alt=""` ONLY for purely decorative rules/ornaments!', example: '<img src="images/map.png" alt="Map of Skyrim’s nine holds"/>' },
  { attr: 'role', scope: 'Global (DPUB-ARIA)', epub2: '✕ EPUB 3 Only', epub3: '★ Accessibility Core', e2Cls: 'warn', e3Cls: 'clean', summary: 'WAI-ARIA / DPUB-ARIA accessibility role (`doc-chapter`, `doc-noteref`, `doc-footnote`, `doc-toc`, `doc-epigraph`, `presentation`, `img`) bridging EPUB semantics directly to NVDA, JAWS, and VoiceOver.', example: '<section epub:type="chapter" role="doc-chapter">' },
  { attr: 'aria-label / aria-labelledby / aria-hidden', scope: 'Global (ARIA)', epub2: '✕ EPUB 3 Only', epub3: '★ Accessibility Core', e2Cls: 'warn', e3Cls: 'clean', summary: 'Provides accessible names (`aria-label`, `aria-labelledby="h1-id"`) or hides decorative ornaments (`aria-hidden="true"`) from assistive technologies.', example: '<span class="fleuron" aria-hidden="true">❦</span>' },
  { attr: 'title', scope: 'Global / <abbr>', epub2: 'Supported', epub3: 'Supported', e2Cls: 'clean', e3Cls: 'clean', summary: 'Advisory tooltip / full expansion text (most valuable on `<abbr title="International Standard Book Number">ISBN</abbr>`).', example: '<abbr title="World Wide Web Consortium">W3C</abbr>' },
  { attr: 'rel & type', scope: '<link/>, <a>', epub2: 'Required on <link/>', epub3: 'Required on <link/>', e2Cls: 'clean', e3Cls: 'clean', summary: '`rel="stylesheet"` + `type="text/css"` attaches your EPUB CSS file cleanly across both EPUB 2.0.1 and EPUB 3+.', example: '<link href="styles/book.css" rel="stylesheet" type="text/css"/>' },
  { attr: 'charset', scope: '<meta/>', epub2: 'Use http-equiv', epub3: '★ Recommended', e2Cls: 'muted', e3Cls: 'clean', summary: 'Declares UTF-8 character encoding inside `<head>` (`<meta charset="UTF-8"/>`).', example: '<meta charset="UTF-8"/>' },
  { attr: 'colspan / rowspan / scope', scope: '<th>, <td>', epub2: 'Supported', epub3: '★ Table Accessibility', e2Cls: 'clean', e3Cls: 'clean', summary: '`colspan`/`rowspan` merge table cells across columns or rows; `scope="col"` or `scope="row"` on `<th>` tells screen readers which cells a header labels.', example: '<th scope="col" colspan="2">Totals</th>' },
  { attr: 'start & reversed', scope: '<ol>', epub2: '⚠ Deprecated in XHTML 1.1', epub3: 'Supported', e2Cls: 'warn', e3Cls: 'clean', summary: 'Starts an ordered list at an arbitrary number (`start="5"`) or counts down (`reversed="reversed"` — XML requires explicit value!).', example: '<ol start="4"><li>Fourth item</li></ol>' },
  { attr: 'hidden', scope: 'Global (HTML5)', epub2: '✕ EPUB 3 Only', epub3: 'Supported (e.g. Landmarks nav)', e2Cls: 'warn', e3Cls: 'clean', summary: 'Hides auxiliary navigation lists (such as `<nav epub:type="landmarks" hidden="">`) from visual TOC display while keeping them machine-readable to e-readers!', example: '<nav epub:type="landmarks" hidden="hidden">…</nav>' },
  { attr: 'data-*', scope: 'Global (HTML5)', epub2: '✕ EPUB 3 Only', epub3: 'Supported', e2Cls: 'warn', e3Cls: 'clean', summary: 'Valid custom author/script data attributes (`data-answer="42"`, `data-verse="1"`) readable via JavaScript `el.dataset`.', example: '<div class="quiz" data-answer="b">…</div>' },
  { attr: 'properties', scope: 'OPF <item> (content.opf)', epub2: '✕ EPUB 3 Only', epub3: '★ Mandatory Manifest Flags', e2Cls: 'warn', e3Cls: 'clean', summary: 'Space-separated EPUB 3 manifest flags in `content.opf`: `nav` (toc.xhtml), `cover-image`, `scripted` (JS chapters), `mathml`, `svg`, `remote-resources`, `switch`. Forgetting `scripted` or `mathml` causes an EPUBCheck error!', example: '<item id="ch4" href="ch4.xhtml" media-type="application/xhtml+xml" properties="scripted mathml"/>' },
  { attr: 'align / bgcolor / border / cellpadding / cellspacing / valign', scope: 'Obsolete HTML4 Presentational Attrs', epub2: '⚠ Deprecated', epub3: '✕ Forbidden (EPUBCheck Error!)', e2Cls: 'warn', e3Cls: 'err', summary: 'Obsolete HTML4 layout attributes rejected by EPUBCheck 5 in EPUB 3! Move all alignment, borders, backgrounds, and cell spacing into CSS (`text-align`, `background-color`, `border`, `padding`, `vertical-align`).', example: '<!-- Use CSS class instead of <p align="center"> -->\n<p class="center">Centered</p>' },
  { attr: 'onclick / onload / onmouseover', scope: 'Inline JS Event Handlers', epub2: '✕ Forbidden', epub3: '⚠ Avoid — Use addEventListener()', e2Cls: 'err', e3Cls: 'warn', summary: 'Inline JavaScript event attributes require `properties="scripted"` in `content.opf`, pollute XHTML markup, and are often stripped by strict reading-system CSP policies. Prefer unobtrusive `addEventListener()` in a deferred local `.js` file!', example: 'btn.addEventListener("click", () => { /* … */ });' },
];

// JavaScript in EPUB 3+ Reference Catalog (for both Handbook & In-Editor Dictionary Popups!)
export const EPUB_JS_REFERENCE = [
  { token: 'epubReadingSystem', name: 'navigator.epubReadingSystem', epub2: '✕ Forbidden', epub3: '★ Official EPUB 3 JS API', e2Cls: 'err', e3Cls: 'clean', summary: 'Standard read-only object injected by EPUB 3 reading systems onto `navigator` so scripts can inspect the reader’s `name`, `version`, `layoutStyle`, and test capabilities safely via `hasFeature()`. Always guard with `if (navigator.epubReadingSystem)`!', example: 'const rs = navigator.epubReadingSystem;\nif (rs && rs.hasFeature("dom-manipulation")) {\n\tconsole.log(rs.name, rs.version);\n}' },
  { token: 'hasFeature', name: 'epubReadingSystem.hasFeature(feature, version?)', epub2: '✕ Forbidden', epub3: '★ Core Capability Check', e2Cls: 'err', e3Cls: 'clean', summary: 'Queries whether the host e-reader supports a scripted capability before running code. Standard W3C feature strings: `"dom-manipulation"`, `"layout-changes"`, `"touch-events"`, `"mouse-events"`, `"keyboard-events"`, and `"spine-scripting"`.', example: 'if (navigator.epubReadingSystem?.hasFeature("layout-changes")) {\n\t// Safe to resize/reflow elements dynamically\n}' },
  { token: 'layoutStyle', name: 'epubReadingSystem.layoutStyle', epub2: '✕ Forbidden', epub3: 'EPUB 3 Standard', e2Cls: 'err', e3Cls: 'clean', summary: 'Reports whether the reader is currently displaying the chapter in `"paginated"` or `"scrolling"` mode so interactive widgets can adapt.', example: 'const mode = navigator.epubReadingSystem?.layoutStyle || "paginated";' },
  { token: 'DOMContentLoaded', name: 'DOMContentLoaded Event', epub2: '✕ Forbidden', epub3: '★ Recommended Init Hook', e2Cls: 'err', e3Cls: 'clean', summary: 'Fires as soon as the XHTML DOM is parsed — the cleanest, safest moment to wire interactive buttons, quizzes, or progressive-enhancement toggles in an EPUB 3 chapter.', example: 'document.addEventListener("DOMContentLoaded", () => {\n\tinitQuiz();\n});' },
  { token: 'addEventListener', name: 'EventTarget.addEventListener()', epub2: '✕ Forbidden', epub3: '★ Best Practice', e2Cls: 'err', e3Cls: 'clean', summary: 'Attaches unobtrusive click, pointer, or keyboard listeners without inline `onclick` attributes. Watch out: many e-readers reserve left/right tap zones and swipes for page turning, so call `ev.stopPropagation()` on interactive controls!', example: 'btn.addEventListener("click", (ev) => {\n\tev.stopPropagation();\n\tpanel.hidden = !panel.hidden;\n});' },
  { token: 'querySelector', name: 'document.querySelector() / querySelectorAll()', epub2: '✕ Forbidden', epub3: 'Supported (Scripted)', e2Cls: 'err', e3Cls: 'clean', summary: 'Standard DOM selection methods for finding elements in scripted EPUB 3 chapters cleanly without external libraries like jQuery.', example: 'document.querySelectorAll(".flashcard").forEach((el) => { /* … */ });' },
  { token: 'classList', name: 'Element.classList (.add / .remove / .toggle)', epub2: '✕ Forbidden', epub3: 'Supported (Scripted)', e2Cls: 'err', e3Cls: 'clean', summary: 'Toggles CSS classes cleanly for reveal-answer boxes, language switches, or dark-mode aware interactive diagrams without clobbering inline styles.', example: 'card.classList.toggle("revealed");' },
  { token: 'localStorage', name: 'window.localStorage / sessionStorage', epub2: '✕ Forbidden', epub3: '⚠ Sandboxed / Unreliable!', e2Cls: 'err', e3Cls: 'warn', summary: 'Frequently throws `SecurityError` or gets wiped between reading sessions inside sandboxed EPUB WebViews (Apple Books, Readium, Kobo). ALWAYS wrap `localStorage` access in `try { … } catch (_) {}`!', example: 'try { localStorage.setItem("quizScore", "9"); } catch (_) {}' },
  { token: 'document.write', name: 'document.write()', epub2: '✕ Forbidden', epub3: '✕ Broken in Strict XHTML!', e2Cls: 'err', e3Cls: 'err', summary: 'DOES NOT WORK in XML/XHTML (`application/xhtml+xml`) documents — throws `InvalidStateError` or silently fails! Always build DOM nodes with `document.createElement()` / `textContent`.', example: '// Never use document.write() in EPUB XHTML!\nconst p = document.createElement("p");\np.textContent = "Safe in strict XML!";' },
  { token: 'innerHTML', name: 'Element.innerHTML', epub2: '✕ Forbidden', epub3: '⚠ Strict XML Parsing!', e2Cls: 'err', e3Cls: 'warn', summary: 'In strict XHTML (`application/xhtml+xml`), assigning malformed HTML to `innerHTML` throws a `SyntaxError`! Prefer `textContent` or `document.createElementNS("http://www.w3.org/1999/xhtml", …)` for rock-solid reliability.', example: 'statusEl.textContent = "Correct!";' },
  { token: 'eval', name: 'eval() & new Function()', epub2: '✕ Forbidden', epub3: '✕ Blocked by Reader CSP!', e2Cls: 'err', e3Cls: 'err', summary: 'Dynamic code evaluation is blocked by Content Security Policies in Apple Books, Thorium, and Kobo — and flagged as a malware risk during store ingestion.', example: '// Avoid eval() — use JSON.parse() or plain functions instead.' },
  { token: 'alert', name: 'window.alert() / confirm() / prompt()', epub2: '✕ Forbidden', epub3: '✕ Blocked / Poor UX!', e2Cls: 'err', e3Cls: 'err', summary: 'Native browser popup dialogs are suppressed or break pagination in virtually all e-book reading systems. Render inline feedback inside the chapter DOM instead!', example: 'feedbackEl.textContent = "Try again!";' },
  { token: 'fetch', name: 'fetch() / XMLHttpRequest', epub2: '✕ Forbidden', epub3: '⚠ Offline-Only / CORS Sandboxed', e2Cls: 'err', e3Cls: 'warn', summary: 'E-books are offline archival packages: external network `fetch()` calls are blocked by most e-readers (and fail on airplane mode!). Embed small JSON datasets locally or inline as a JS module.', example: '// Keep all book data self-contained inside the EPUB ZIP!' },
  { token: 'matchMedia', name: 'window.matchMedia()', epub2: '✕ Forbidden', epub3: 'Supported (Modern Readers)', e2Cls: 'err', e3Cls: 'clean', summary: 'Detects reader preferences such as `prefers-color-scheme: dark` or `prefers-reduced-motion: reduce` so scripted canvases and SVG charts adapt cleanly to Night Mode.', example: 'const isDark = window.matchMedia("(prefers-color-scheme: dark)").matches;' },
  { token: 'scripted', name: 'properties="scripted" (OPF Manifest Flag)', epub2: '✕ EPUB 3 Only', epub3: '★ Mandatory for JS Chapters', e2Cls: 'err', e3Cls: 'clean', summary: 'Required OPF manifest attribute on EVERY XHTML file in `content.opf` that contains `<script>`, `<form>` scripts, or inline `on*` handlers — omitting it fails EPUBCheck!', example: '<item id="quiz" href="quiz.xhtml" media-type="application/xhtml+xml" properties="scripted"/>' },
];

// Supplemental CSS properties (merged with CSS_REFERENCE for universal in-editor CSS popups!)
const EXTRA_CSS_PROPS = [
  ['page-break-after', 'EPUB 2 & 3 Core', 'Controls page breaks immediately after an element — use `page-break-after: avoid;` on headings (`h1`–`h6`) so headings never sit orphaned at the bottom of a page!'],
  ['page-break-inside', 'EPUB 2 & 3 Core', 'Prevents splitting an element across two pages (`page-break-inside: avoid;` on `<figure>`, short poems, and callout boxes; pair with `break-inside: avoid;`).'],
  ['background', 'EPUB 2 & 3 Core', 'Shorthand for background colour/image. Night-Mode Rule: never set `background: #fff` on `body` or you will blind readers in Dark Mode!'],
  ['background-color', 'EPUB 2 & 3 Core', 'Sets an element’s background fill colour (`rgba()` semi-transparent tints adapt gracefully across Light, Sepia & Dark reading themes).'],
  ['border', 'EPUB 2 & 3 Core', 'Shorthand for `border-width`, `border-style`, and `border-color` (`border-left: 3px solid currentColor;` adapts automatically to Night Mode!).'],
  ['border-top', 'EPUB 2 & 3 Core', 'Sets the top border rule (great for section dividers, epigraph rules, or chapter header ornaments).'],
  ['border-bottom', 'EPUB 2 & 3 Core', 'Sets the bottom border rule (great for clean heading underlines and table header dividers).'],
  ['border-left', 'EPUB 2 & 3 Core', 'Sets the left border rule — classic styling for `<blockquote>` pull-quotes and callouts.'],
  ['border-right', 'EPUB 2 & 3 Core', 'Sets the right border rule (useful for RTL blockquotes!).'],
  ['border-radius', 'EPUB 3 Core (Ignored on ADE 2)', 'Rounds box corners cleanly (`border-radius: 6px;`) — degrades harmlessly to crisp square corners on legacy EPUB 2 readers.'],
  ['border-collapse', 'EPUB 2 & 3 Core', 'Merges adjacent `<table>` cell borders into single crisp 1px hairlines (`border-collapse: collapse;`).'],
  ['width', 'EPUB 2 & 3 Core', 'Sets element width — prefer `%` or `em` rather than fixed `px` so layouts reflow across phones, 6″ Kindles, and tablets!'],
  ['height', 'EPUB 2 & 3 Core', 'Sets element height — use `height: auto;` alongside `max-width: 100%;` on images to preserve exact aspect ratios!'],
  ['max-height', 'EPUB 2 & 3 Core', 'Caps vertical height (`max-height: 92vh;` on full-page illustrations prevents image overflow onto blank trailing pages).'],
  ['min-width', 'EPUB 2 & 3 Core', 'Sets minimum horizontal width (use cautiously on 6″ e-readers to avoid horizontal clipping).'],
  ['margin-left', 'EPUB 2 & 3 Core', 'Left outer spacing (use `em` for blockquotes/hanging indents; `margin-left: auto; margin-right: auto;` centers fixed-width blocks).'],
  ['margin-right', 'EPUB 2 & 3 Core', 'Right outer spacing (pairs with `margin-left` for balanced blockquotes and centered figures).'],
  ['padding-top', 'EPUB 2 & 3 Core', 'Top inner spacing inside borders/backgrounds.'],
  ['padding-bottom', 'EPUB 2 & 3 Core', 'Bottom inner spacing inside borders/backgrounds.'],
  ['padding-left', 'EPUB 2 & 3 Core', 'Left inner spacing — essential for hanging-indent lists and poetry stanzas (`padding-left: 1.5em; text-indent: -1.5em;`).'],
  ['padding-right', 'EPUB 2 & 3 Core', 'Right inner spacing inside a box.'],
  ['text-decoration', 'EPUB 2 & 3 Core', 'Controls underline, overline, or line-through (`text-decoration: none;` on clean chapter links).'],
  ['text-transform', 'EPUB 2 & 3 Core', 'Transforms letter casing visually (`uppercase`, `lowercase`, `capitalize`) while keeping underlying XHTML text natural for screen readers!'],
  ['word-spacing', 'EPUB 2 & 3 Core', 'Adjusts spacing between words (normally leave `normal` for justified book prose).'],
  ['white-space', 'EPUB 2 & 3 Core', 'Controls whitespace collapsing and line wrapping (`pre-wrap` on `<pre>` code blocks prevents right-edge clipping on narrow e-ink screens!).'],
  ['overflow-wrap', 'EPUB 3 Core', 'Allows long unbreakable URLs or German/Esperanto compounds to wrap cleanly (`overflow-wrap: break-word;`).'],
  ['word-break', 'EPUB 3 Core', 'Controls line-breaking rules inside words (`break-word` or CJK `keep-all`).'],
  ['font-feature-settings', 'EPUB 3 Core', 'Enables OpenType features such as true small caps (`"smcp"`), oldstyle figures (`"onum"`), tabular numerals (`"tnum"`), and ligatures (`"liga"`).'],
  ['list-style-type', 'EPUB 2 & 3 Core', 'Sets list marker style (`none` for EPUB 3 `<nav epub:type="toc"><ol>`, `lower-roman`, `upper-alpha`, `disc`).'],
  ['list-style', 'EPUB 2 & 3 Core', 'Shorthand for `list-style-type`, `list-style-position`, and `list-style-image` (`list-style: none;` strips default bullets from TOC `<ol>` lists).'],
  ['clear', 'EPUB 2 & 3 Core', 'Moves an element below preceding floated drop caps or side images (`clear: both;`).'],
  ['position', '⚠ Restricted in Reflowable EPUB!', 'Controls element positioning (`static`, `relative`, `absolute`, `fixed`). Avoid `position: fixed` / `absolute` in reflowable prose — it breaks pagination on Kindle/Kobo (use only in Fixed-Layout EPUB 3!).'],
  ['z-index', 'EPUB 3 (Fixed-Layout Only)', 'Controls stacking order of positioned layers (relevant mainly to Fixed-Layout EPUB 3 spreads).'],
  ['opacity', 'EPUB 3 Core', 'Sets element transparency (`0.0` to `1.0`) — great for subtle decorative dividers (`opacity: 0.55;`).'],
  ['box-sizing', 'EPUB 3 Core', 'Controls width/padding box calculation (`box-sizing: border-box;` keeps padded callout boxes from overflowing 100% width).'],
  ['direction', 'EPUB 2 (Partial) & EPUB 3 Core', 'Sets inline/block text direction (`rtl` / `ltr`) — always pair with HTML `dir="rtl"` for Arabic, Hebrew, and Yiddish!'],
  ['unicode-bidi', 'EPUB 2 & 3 Core', 'Controls the Unicode Bidirectional Algorithm (`embed`, `isolate`, `bidi-override`) when mixing RTL and LTR scripts.'],
  ['text-orientation', 'EPUB 3 (Vertical CJK)', 'Controls character rotation inside `writing-mode: vertical-rl` Japanese/Chinese books (`mixed`, `upright`).'],
  ['text-combine-upright', 'EPUB 3 (Vertical CJK)', 'Sets 2-digit numbers upright horizontally (*tate-chū-yoko*) inside vertical Japanese text (`text-combine-upright: digits 2;`).'],
  ['flex', '⚠ EPUB 3 Only (Breaks on ADE/Legacy Kindle)', 'Flexbox layout shorthand — works in Apple Books, Thorium & Kobo KEPUB, but fails on legacy Adobe RMSDK and older e-ink Kindles!'],
  ['grid', '⚠ EPUB 3 Only (Breaks on Legacy Readers)', 'CSS Grid layout — supported on modern WebKit/Chromium readers, unsupported on ADE / older Kindles. Provide graceful block fallbacks!'],
  ['content', 'EPUB 2 (Partial) & EPUB 3 Core', 'Inserts generated CSS content via `::before` / `::after` (e.g. scene-break fleurons — note screen readers may read or skip generated text variably).'],
  ['visibility', 'EPUB 2 & 3 Core', 'Hides an element visually while keeping its layout space (`hidden` vs `display: none`).'],
  ['text-align-last', 'EPUB 3 Core', 'Controls alignment of the final line of a justified paragraph (`left`, `center`, `right`).'],
];

// Mandatory vs. Optional Attribute map derived from official W3C EPUB 3.3 & IDPF EPUB 2.0.1 specs
const TAG_ATTR_SPEC = {
  '<?xml version="1.0" encoding="UTF-8"?>': { req: 'version="1.0"', opt: 'encoding="UTF-8", standalone' },
  '<html xmlns="…">': { req: 'xmlns="http://www.w3.org/1999/xhtml"', opt: 'xmlns:epub="http://www.idpf.org/2007/ops", xml:lang, lang, dir' },
  '<meta/>': { req: 'charset (or name + content)', opt: 'http-equiv, content, property' },
  '<link/>': { req: 'href, rel="stylesheet"', opt: 'type="text/css", media, title' },
  '<nav>': { req: 'epub:type ("toc" / "landmarks" / "page-list")', opt: 'id, role, aria-label, hidden' },
  '<aside>': { req: 'id (when targeted by noteref)', opt: 'epub:type="footnote", role="doc-footnote", class' },
  '<a href="…">': { req: 'href (for hyperlinks)', opt: 'id, epub:type="noteref", role="doc-noteref", title, class' },
  '<img/>': { req: 'src, alt (empty alt="" ONLY for pure ornament!)', opt: 'width, height, class, id, title, role="presentation"' },
  '<svg>': { req: 'xmlns="http://www.w3.org/2000/svg", viewBox', opt: 'width, height, preserveAspectRatio, role="img", aria-label' },
  '<audio> / <video>': { req: 'src (or child <source src type>)', opt: 'controls, poster, preload, width, height, loop' },
  '<math>': { req: 'xmlns="http://www.w3.org/1998/Math/MathML"', opt: 'display="block|inline", alttext' },
  '<td> / <th>': { req: 'None (scope recommended on <th>)', opt: 'scope="col|row", colspan, rowspan, headers, class' },
  '<ol> / <ul> / <li>': { req: 'None', opt: 'start, reversed, type, value (on <li>), class, id' },
};

function formatTagReqOptAttrs(t) {
  const spec = TAG_ATTR_SPEC[t.tag];
  if (spec) {
    return `<strong>Mandatory:</strong> <code>${escapeHTML(spec.req)}</code> &nbsp;·&nbsp; <strong>Optional:</strong> <code>${escapeHTML(spec.opt)}</code>`;
  }
  return `<strong>Mandatory:</strong> <code>None</code> &nbsp;·&nbsp; <strong>Optional:</strong> <code>${escapeHTML(t.attrs || 'id, class, xml:lang, dir, epub:type')}</code>`;
}

export function renderEPUBTagReferenceSection({ kvList, callout, docFigure }, filterState = { cat: 'all', q: '' }) {
  const cat = filterState.cat || 'all';
  const q = String(filterState.q || '').trim().toLowerCase();

  const filtered = EPUB_TAG_REFERENCE.filter((item) => {
    if (cat === 'epub3only' && !item.epub2.includes('EPUB 3 Only')) return false;
    else if (cat !== 'all' && cat !== 'epub3only' && item.cat !== cat) return false;
    if (!q) return true;
    const hay = `${item.tag} ${item.name} ${item.summary} ${item.attrs} ${item.example}`.toLowerCase();
    return hay.includes(q);
  });

  return `
    <div class="mini-card help-card">
      <div class="mini-card-head">
        <h3 style="margin:0">🌐 HTML, XHTML, CSS, JS &amp; Every Format in the EPUB Standard</h3>
        <span class="lib-val-pill clean">100% Native Support in Ebookbuild Studio</span>
      </div>
      <p class="help-p">An EPUB file is literally a self-contained, archival website packed inside a strict ZIP container — yet with one huge, deliberate rule that trips up web developers on day one: <strong>EPUB 3 does not merely “support” XHTML; it strictly <em>enforces</em> XHTML (XML serialization)</strong>.</p>
      ${callout('best', 'Why EPUB 3 Enforces Strict XHTML Instead of Permissive HTML5', '<strong>1. Exact Reading-Position Sync (EPUB CFI):</strong> E-readers bookmark your exact paragraph and highlights using <em>Canonical Fragment Identifiers</em> (DOM tree paths). Loose HTML5 error-recovery produces subtly different trees across browsers — strict XML guarantees every device parses the exact same DOM!<br/><strong>2. Native XML Namespaces:</strong> EPUB 3 relies on XML namespaces to mix <code>epub:type="footnote"</code> semantics, inline <code>&lt;svg&gt;</code> diagrams, and <code>&lt;math&gt;</code> MathML equations cleanly in one document without parser hacks.<br/><strong>3. Low-Power E-Ink &amp; 50-Year Archival Durability:</strong> Lightweight e-ink devices and future library archives can parse well-formed XML deterministically with zero guesswork — every tag closed (<code>&lt;br/&gt;</code>, <code>&lt;img …/&gt;</code>), attributes quoted, and bare <code>&amp;</code> escaped as <code>&amp;amp;</code>.<br/><strong>4. Zero External DTD / Entity Traps:</strong> Only the 5 predefined XML entities (<code>&amp;amp; &amp;lt; &amp;gt; &amp;quot; &amp;apos;</code>), numeric references (<code>&amp;#160;</code>), and raw UTF-8 are permitted — eliminating legacy HTML4 DTD fetches and broken <code>&amp;nbsp;</code>/<code>&amp;mdash;</code> crashes.')}
      ${docFigure?.('assets/docs/Historical_ampersand_evolution.svg', 'Historical evolution of the ampersand ligature from Latin Et', 'Evolution of the ampersand (&amp;) from the Latin ligature “Et” — always escape literal ampersands as <code>&amp;amp;</code> in strict EPUB XHTML!', 'Source: Wikimedia Commons (File:Historical_ampersand_evolution.svg) · Licence: Public Domain / CC BY-SA 3.0.') || ''}
      ${kvList([
        { title: 'XHTML 1.1 (EPUB 2.0.1) &amp; HTML5-XHTML (EPUB 3.0–3.3) + Plain HTML', badge: 'Native IDE + Live Preview', badgeClass: 'clean', body: 'Studio natively highlights, lints (27-rule Pre-Flight + EPUBCheck 5.4), previews (identical XHTML &amp; HTML Previewer with point-size &amp; Paperwhite mono), inspects XML entities, provides Google Docs–style Visual Table Insertion (<code>Ctrl+Alt+T</code>), and simulates full EPUBs before compilation!' },
        { title: 'CSS 2.1 / CSS 3 / EPUB CSS &amp; Print @page', badge: 'IntelliSense + Ctrl+Click', badgeClass: 'clean', body: 'Full live project <code>.class</code>/<code>#id</code> autocomplete (<code>Ctrl+Space</code>), W3C/MDN CSS Reference Cards (<code>F1</code>), Ctrl+Click jump straight from XHTML class names to their CSS rule line, <code>@font-face</code> &amp; 5×8″ <code>@page</code> templates, plus formatter/minifier.' },
        { title: 'JavaScript (JS) — Scripted EPUB 3 &amp; Graceful Degradation', badge: 'Supported · Use Sparingly!', badgeClass: 'warn', body: 'EPUB 3 supports optional JavaScript (declare <code>properties="scripted"</code> in <code>content.opf</code>) for interactive quizzes, SVG charts, or language flashcards. Studio edits and highlights <code>.js</code> natively — just remember e-ink Kindles &amp; many reading systems disable JS, so always design books to read gracefully without scripts!' },
        { title: 'XML Packaging Standards (OCF, OPF, NCX, NavDoc &amp; ONIX 3.0)', badge: 'Auto-Generated &amp; Editable', badgeClass: 'clean', body: 'Studio manages <code>mimetype</code> (uncompressed ZIP entry #1), <code>META-INF/container.xml</code>, <code>content.opf</code> (EPUB 2 &amp; 3), backward-compatible <code>toc.ncx</code>, EPUB 3 <code>toc.xhtml</code> NavDoc, and trade <strong>ONIX for Books 3.0/3.1 XML</strong>.' },
        { title: 'Core Media Images &amp; Vector Graphics (PNG, JPEG, GIF, WebP &amp; SVG)', badge: 'Built-In Viewer + OCR', badgeClass: 'clean', body: 'Inspect raster PNG/JPEG/GIF/WebP (EPUB 3.3 Core Media Type!) with smart transparency checkerboard, resize/sRGB tools, and WinRT/Tesseract OCR — plus native inline &amp; standalone <strong>SVG</strong> live preview and text extraction!' },
        { title: 'Typography &amp; Font Formats (OTF, TTF, WOFF &amp; WOFF2)', badge: 'Font Lab + Hyperglot', badgeClass: 'clean', body: 'Inspect embedded or local OpenType/TrueType/WOFF/WOFF2 fonts in Studio’s Fontbook-style Font Previewer with book samples, OpenType feature toggles (<code>smcp</code>, <code>onum</code>, <code>liga</code>), Hyperglot language coverage audits, and Font Licensing tracking.' },
        { title: 'Audio / Video, MathML, SMIL Overlays &amp; Companion Formats', badge: 'Full Ecosystem', body: 'Supports EPUB 3 <code>&lt;audio&gt;</code> (MP3/AAC), <code>&lt;video&gt;</code> (MP4/WebM), MathML equations, and SMIL read-aloud overlays — alongside native studio readers/importers for <strong>PDF (Apache-2.0 PDFium)</strong>, <strong>CBZ</strong>, <strong>XPS/OpenXPS</strong>, <strong>Markdown</strong>, and <strong>DOCX/RTF</strong>.' },
      ])}
    </div>

    <div class="mini-card help-card">
      <div class="mini-card-head">
        <h3 style="margin:0">🏷 Complete EPUB 2.0.1 &amp; EPUB 3+ XHTML Tag Reference</h3>
        <span class="lib-val-pill clean">W3C Accuracy × W3Schools Clarity · ${EPUB_TAG_REFERENCE.length} Tag Groups</span>
      </div>
      <p class="help-p">Every supported tag from the <code>&lt;?xml?&gt;</code> declaration and <code>&lt;head&gt;</code> down to semantic sections, popup footnotes, Ruby furigana, visual tables, SVG, and forbidden HTML4 tags — explained in plain English so you never have to wade through dry RFC prose mid-chapter.</p>
      ${callout('note', 'An E-Book as a Reference for Making E-Books', 'One of the best publishing craft philosophies is that the finest reference manual for crafting e-books is <em>itself</em> a living, inspectable e-book! This repository’s own bundled <code>e-book/</code> handbook demonstrates every single tag below in real working EPUB 2.0.1 / 3.3 XHTML you can inspect, test in Studio’s Live Simulator, and build yourself.')}
      <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:8px">
        <input type="text" id="tag-ref-search" value="${escapeHTML(filterState.q || '')}" placeholder="Filter tags (e.g. table, footnote, ruby, head, alt, svg, deprecated)…" style="flex:1;min-width:220px;background:var(--bg-input);color:var(--fg-strong);border:1px solid var(--border-strong);border-radius:4px;padding:5px 9px;font-size:12px"/>
        <button type="button" class="small-btn" data-help-url="https://www.w3.org/TR/epub-33/">W3C EPUB 3.3 Spec ↗</button>
        <button type="button" class="small-btn" data-help-url="https://developer.mozilla.org/en-US/docs/Web/HTML/Element">MDN HTML Ref ↗</button>
        <button type="button" class="small-btn" data-help-url="https://www.w3schools.com/tags/">W3Schools Tags ↗</button>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:8px">
        ${TAG_CATS.map(([k, lbl]) => `
          <button type="button" class="sv-tab-btn ${cat === k ? 'active' : ''}" data-tag-cat="${k}" style="font-size:11px;padding:3px 8px">${lbl}</button>
        `).join('')}
      </div>
    </div>

    <div class="mini-card help-card">
      <div class="mini-card-head">
        <h3 style="margin:0">Showing ${filtered.length} of ${EPUB_TAG_REFERENCE.length} Tag References</h3>
        <span class="mini-card-sub">Tip: Press <kbd class="help-kbd">Ctrl+Alt+T</kbd> in the editor for the Google Docs–style Visual Table Grid Picker!</span>
      </div>
      <div class="help-kv-list" style="margin-top:8px">
        ${filtered.map((t) => `
          <div class="help-kv-item">
            <div class="help-kv-head" style="flex-wrap:wrap;gap:6px">
              <code style="font-size:13px;color:var(--accent);font-weight:700">${escapeHTML(t.tag)}</code>
              <strong>${escapeHTML(t.name)}</strong>
              <span class="lib-val-pill ${t.e2Cls}" style="font-size:10px">EPUB 2.0.1: ${escapeHTML(t.epub2)}</span>
              <span class="lib-val-pill ${t.e3Cls}" style="font-size:10px">EPUB 3+: ${escapeHTML(t.epub3)}</span>
            </div>
            <div class="help-kv-body" style="margin-top:4px">
              <div>${escapeHTML(t.summary)}</div>
              <div class="mini-card-sub" style="margin-top:4px">${formatTagReqOptAttrs(t)}</div>
              <div class="help-code-wrap" style="margin-top:6px">
                <div class="help-code-head">
                  <span>Example XHTML</span>
                  <button type="button" class="small-btn help-copy-btn" data-copy-code="${escapeHTML(t.example)}">Copy</button>
                </div>
                <pre class="help-code" style="margin:0"><code>${escapeHTML(t.example)}</code></pre>
              </div>
            </div>
          </div>
        `).join('') || '<div class="empty-state" style="padding:20px">No tags matched that filter. Try clearing the search box.</div>'}
      </div>
    </div>

    <div class="mini-card help-card">
      <div class="mini-card-head">
        <h3 style="margin:0">∑ MathML 101 — Native Equations in EPUB 3, E-Reader Support &amp; Live Demos</h3>
        <span class="lib-val-pill clean">EPUB 3 Core · Live MathML Core Rendering</span>
      </div>
      <p class="help-p"><strong>MathML (Mathematical Markup Language)</strong> is the official W3C XML vocabulary for encoding real, scalable, accessible mathematical equations directly inside EPUB 3 XHTML chapters — without blurry raster screenshots! Unlike static PNGs, MathML scales cleanly when readers resize text, adapts to Dark Mode automatically, and lets screen readers (NVDA, VoiceOver, MathCAT) speak equations aloud step-by-step.</p>
      ${callout('best', 'The 3 Golden Rules of EPUB 3 MathML', '<strong>1. Declare the namespace:</strong> wrap every formula in <code>&lt;math xmlns="http://www.w3.org/1998/Math/MathML" display="block" alttext="…"&gt;</code>.<br/><strong>2. Flag the chapter in <code>content.opf</code>:</strong> EPUBCheck requires <code>properties="mathml"</code> on the manifest <code>&lt;item&gt;</code> for any XHTML file containing <code>&lt;math&gt;</code>!<br/><strong>3. Always include <code>alttext="…"</code>:</strong> gives screen readers and legacy non-MathML devices a clean fallback description (use <code>&lt;mi&gt;</code> for variables/identifiers, <code>&lt;mn&gt;</code> for numbers, <code>&lt;mo&gt;</code> for operators, <code>&lt;msup&gt;</code> for superscripts, <code>&lt;mfrac&gt;</code> for fractions, and <code>&lt;msqrt&gt;</code> for square roots).')}

      <h4 style="margin:12px 0 6px;font-size:12.5px;color:var(--accent)">Live Rendered MathML Demos (Rendered Natively by Your Engine!)</h4>
      <div class="help-grid-3" style="grid-template-columns:repeat(auto-fit,minmax(280px,1fr))">
        <div class="help-step-box">
          <strong>Demo 1 · Einstein’s Mass–Energy Equivalence (<em>E = mc²</em>)</strong>
          <div style="margin:10px 0;padding:12px;border-radius:6px;background:var(--bg-workbench);border:1px solid var(--border);font-size:20px;text-align:center;color:var(--fg-strong)">
            <math xmlns="http://www.w3.org/1998/Math/MathML" display="block" alttext="E equals m c squared">
              <mi>E</mi>
              <mo>=</mo>
              <mi>m</mi>
              <msup>
                <mi>c</mi>
                <mn>2</mn>
              </msup>
            </math>
          </div>
          <div class="help-code-wrap" style="margin-top:6px">
            <div class="help-code-head">
              <span>EPUB 3 MathML Source</span>
              <button type="button" class="small-btn help-copy-btn" data-copy-code="${escapeHTML('<math xmlns="http://www.w3.org/1998/Math/MathML" display="block" alttext="E equals m c squared">\n\t<mi>E</mi><mo>=</mo><mi>m</mi><msup><mi>c</mi><mn>2</mn></msup>\n</math>')}">Copy</button>
            </div>
            <pre class="help-code" style="margin:0"><code>${escapeHTML('<math xmlns="http://www.w3.org/1998/Math/MathML" display="block" alttext="E equals m c squared">\n\t<mi>E</mi><mo>=</mo><mi>m</mi><msup><mi>c</mi><mn>2</mn></msup>\n</math>')}</code></pre>
          </div>
        </div>

        <div class="help-step-box">
          <strong>Demo 2 · The Quadratic Formula</strong>
          <div style="margin:10px 0;padding:12px;border-radius:6px;background:var(--bg-workbench);border:1px solid var(--border);font-size:19px;text-align:center;color:var(--fg-strong)">
            <math xmlns="http://www.w3.org/1998/Math/MathML" display="block" alttext="x equals negative b plus or minus the square root of b squared minus 4 a c, all over 2 a">
              <mi>x</mi>
              <mo>=</mo>
              <mfrac>
                <mrow>
                  <mo>&#8722;</mo>
                  <mi>b</mi>
                  <mo>&#177;</mo>
                  <msqrt>
                    <msup><mi>b</mi><mn>2</mn></msup>
                    <mo>&#8722;</mo>
                    <mn>4</mn><mi>a</mi><mi>c</mi>
                  </msqrt>
                </mrow>
                <mrow>
                  <mn>2</mn><mi>a</mi>
                </mrow>
              </mfrac>
            </math>
          </div>
          <div class="help-code-wrap" style="margin-top:6px">
            <div class="help-code-head">
              <span>EPUB 3 MathML Source</span>
              <button type="button" class="small-btn help-copy-btn" data-copy-code="${escapeHTML('<math xmlns="http://www.w3.org/1998/Math/MathML" display="block" alttext="x equals (-b ± sqrt(b^2 - 4ac)) / 2a">\n\t<mi>x</mi><mo>=</mo>\n\t<mfrac>\n\t\t<mrow><mo>&#8722;</mo><mi>b</mi><mo>&#177;</mo><msqrt><msup><mi>b</mi><mn>2</mn></msup><mo>&#8722;</mo><mn>4</mn><mi>a</mi><mi>c</mi></msqrt></mrow>\n\t\t<mrow><mn>2</mn><mi>a</mi></mrow>\n\t</mfrac>\n</math>')}">Copy</button>
            </div>
            <pre class="help-code" style="margin:0"><code>${escapeHTML('<math xmlns="http://www.w3.org/1998/Math/MathML" display="block" alttext="x equals (-b ± sqrt(b^2 - 4ac)) / 2a">\n\t<mi>x</mi><mo>=</mo>\n\t<mfrac>\n\t\t<mrow><mo>&#8722;</mo><mi>b</mi><mo>&#177;</mo><msqrt><msup><mi>b</mi><mn>2</mn></msup><mo>&#8722;</mo><mn>4</mn><mi>a</mi><mi>c</mi></msqrt></mrow>\n\t\t<mrow><mn>2</mn><mi>a</mi></mrow>\n\t</mfrac>\n</math>')}</code></pre>
          </div>
        </div>
      </div>

      <h4 style="margin:12px 0 6px;font-size:12.5px;color:var(--accent)">Real-World MathML Support Across E-Book Readers (Honest Compatibility Guide)</h4>
      ${kvList([
        { title: 'Apple Books (macOS / iOS / iPadOS) &amp; Safari', badge: '✓ Excellent Native Support', badgeClass: 'clean', body: 'WebKit renders MathML Core cleanly with crisp fractions, roots, matrices, Dark Mode inversion, and VoiceOver spoken math.' },
        { title: 'Thorium Reader / Readium / Calibre Viewer / Ebookbuild Studio', badge: '✓ Full Native Support', badgeClass: 'clean', body: 'Modern Chromium/Blink (since Chrome/Edge 109!) ships native W3C <strong>MathML Core</strong> — rendering both live previews and desktop EPUB reading cleanly with zero JavaScript required.' },
        { title: 'Kobo (KEPUB vs. Standard EPUB)', badge: '⚠ KEPUB ✓ · Legacy RMSDK ✕', badgeClass: 'warn', body: 'Kobo’s modern WebKit-based KEPUB renderer supports MathML Core cleanly, whereas sideloaded plain <code>.epub</code> files routed through legacy Adobe RMSDK ignore MathML!' },
        { title: 'Amazon Kindle (KDP / KFX / Paperwhite)', badge: '⚠ Partial / Flaky — Test Carefully!', badgeClass: 'warn', body: 'Kindle’s KFX pipeline handles simple Presentation MathML on newer apps/devices, but complex matrices or nested roots still misalign or flatten on older e-ink Kindles. For heavy STEM books targeting KDP, consider crisp <strong>inline SVG equations with <code>role="img"</code> &amp; descriptive <code>aria-label</code></strong> (or LaTeX-generated SVG) as a rock-solid universal fallback!' },
        { title: 'Adobe Digital Editions (ADE 2/3/4.5) &amp; EPUB 2.0.1 Readers', badge: '✕ Not Supported', badgeClass: 'err', body: 'EPUB 2.0.1 and legacy Adobe RMSDK lack MathML support entirely — always include <code>alttext</code> or inline SVG fallbacks if distributing to EPUB 2 libraries.' },
        { title: 'Google Play Books', badge: '⚠ Limited / Variable', badgeClass: 'warn', body: 'Web/Android Play Books has improved Chromium MathML support, but complex multi-line displays still benefit from concise MathML Core + <code>alttext</code> testing.' },
      ])}
      <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:10px;padding-top:8px;border-top:1px solid var(--border)">
        <button type="button" class="small-btn btn-primary" data-help-url="https://developer.mozilla.org/en-US/docs/Web/MathML">📘 MDN MathML Reference ↗</button>
        <button type="button" class="small-btn" data-help-url="https://www.w3.org/TR/mathml-core/">🏛 W3C MathML Core Spec ↗</button>
        <button type="button" class="small-btn" data-help-url="https://www.w3.org/TR/epub-33/#sec-mathml">📖 W3C EPUB 3.3 § MathML ↗</button>
      </div>
    </div>

    <div class="mini-card help-card">
      <div class="mini-card-head">
        <h3 style="margin:0">🎨 Complete CSS Reference — EPUB 2.0.1 (IDPF) vs. EPUB 3+ (W3C)</h3>
        <span class="lib-val-pill clean">W3Schools Style · Official W3C EPUB CSS Profile</span>
      </div>
      <p class="help-p">Every major CSS property family supported across <strong>EPUB 2.0.1</strong> (CSS 2.1 subset) and <strong>EPUB 3.0–3.3</strong> (CSS 2.1 + CSS3 Typography, Writing Modes, Fonts &amp; Media Queries), noting real-world e-reader caveats so your stylesheet degrades gracefully everywhere:</p>
      ${kvList([
        { title: 'Typography &amp; Text Flow', badge: 'EPUB 2 ✓ · EPUB 3 ✓', badgeClass: 'clean', body: '• <strong>Core (Both):</strong> <code>font-family</code>, <code>font-size</code> (use <code>em</code>/<code>rem</code>/<code>%</code>, never fixed <code>px</code> on body!), <code>font-style</code>, <code>font-weight</code>, <code>font-variant: small-caps</code>, <code>line-height</code> (unitless e.g. <code>1.45</code>), <code>text-indent</code>, <code>text-align</code> (<code>left | right | center | justify</code>), <code>text-decoration</code>, <code>text-transform</code>, <code>letter-spacing</code>, <code>word-spacing</code>, <code>vertical-align</code>.<br/>• <strong>EPUB 3 Additions:</strong> <code>font-feature-settings</code> (<code>"smcp", "onum", "liga"</code>), <code>hyphens: auto | none</code> (+ <code>-epub-hyphens</code> / <code>-webkit-hyphens</code>), <code>text-align-last</code>, <code>overflow-wrap: break-word</code>, <code>text-emphasis</code> (CJK).' },
        { title: 'Embedded Fonts (<code>@font-face</code>)', badge: 'EPUB 2 (OTF/TTF) · EPUB 3 (+ WOFF/WOFF2)', badgeClass: 'clean', body: '• <strong>EPUB 2.0.1:</strong> Supports <code>.otf</code> and <code>.ttf</code> via <code>@font-face { font-family; src: url(...); font-weight; font-style; }</code>.<br/>• <strong>EPUB 3+:</strong> Adds <strong>WOFF</strong> and <strong>WOFF2</strong> (EPUB 3.3 Core Media Type — ~40% smaller!), variable font weight ranges (<code>font-weight: 200 900</code>), and OpenType <code>unicode-range</code>.' },
        { title: 'Box Model, Borders &amp; Backgrounds', badge: 'EPUB 2 ✓ · EPUB 3 ✓', badgeClass: 'clean', body: '• <strong>Core (Both):</strong> <code>margin</code> / <code>padding</code> (shorthand &amp; sides), <code>border</code>, <code>width</code>, <code>height</code>, <code>max-width: 100%</code> (essential for responsive images!), <code>display</code> (<code>block | inline | inline-block | list-item | none | table</code>), <code>float</code>, <code>clear</code>, <code>list-style-type</code>.<br/>• <strong>EPUB 3 Additions:</strong> <code>border-radius</code>, <code>box-sizing: border-box</code>, <code>opacity</code>, <code>rgba()</code>, <code>calc()</code>. <strong>Night-Mode Rule:</strong> Never hardcode <code>background: #fff; color: #000;</code> on <code>body</code>!' },
        { title: 'Pagination, Widows, Orphans &amp; Page Breaks', badge: 'Critical Book Layout', badgeClass: 'clean', body: '• <strong>EPUB 2.0.1 (Universal):</strong> <code>page-break-before: always</code>, <code>page-break-after: avoid</code> (on headings!), <code>page-break-inside: avoid</code> (on figures &amp; short poems!), <code>widows: 2</code>, <code>orphans: 2</code>.<br/>• <strong>EPUB 3+ Modern Equivalent:</strong> <code>break-before</code>, <code>break-after: avoid</code>, <code>break-inside: avoid</code> (pair both <code>page-break-*</code> and <code>break-*</code> for 100% coverage!), plus print <code>@page</code> margin rules.' },
        { title: 'RTL &amp; Vertical Writing Modes (Arabic, Hebrew, CJK)', badge: 'EPUB 2 Partial · EPUB 3 Full ✓', badgeClass: 'clean', body: '• <strong>RTL (Both):</strong> <code>direction: rtl</code>, <code>unicode-bidi: embed | bidi-override</code> (always pair with HTML <code>dir="rtl"</code>!).<br/>• <strong>EPUB 3 Vertical CJK:</strong> <code>writing-mode: vertical-rl</code> (+ <code>-epub-writing-mode</code>), <code>text-orientation: upright | mixed</code>, <code>text-combine-upright: digits 2</code> (<em>tate-chū-yoko</em>).' },
        { title: 'Modern CSS Caveats (Flexbox, Grid, Variables &amp; Media Queries)', badge: 'EPUB 3 Only · Test on Kindle!', badgeClass: 'warn', body: '• <strong><code>@media</code> Queries:</strong> Supported in EPUB 3 (<code>@media amzn-kf8</code>, <code>@media (prefers-color-scheme: dark)</code>, <code>@media print</code>).<br/>• <strong>Flexbox &amp; CSS Grid:</strong> Work on Apple Books, Kobo KEPUB, Thorium, and Studio, but <strong>break on legacy Adobe RMSDK / older Kindles</strong> — keep prose layout grounded in rock-solid CSS 2.1 flow!<br/>• <strong>CSS Custom Properties (<code>--var</code>):</strong> Supported on modern Chromium/WebKit readers, stripped on older KFX/ADE — always provide a fallback value before <code>var()</code>.' },
      ])}
    <div class="mini-card help-card">
      <div class="mini-card-head">
        <h3 style="margin:0">🔖 Complete HTML, ARIA &amp; EPUB Attributes Reference (EPUB 2.0.1 vs. 3+)</h3>
        <span class="lib-val-pill clean">${EPUB_ATTR_REFERENCE.length} Core &amp; Deprecated Attributes · In-Editor Popup Enabled</span>
      </div>
      <p class="help-p">Highlight any attribute name (such as <code>epub:type</code>, <code>xml:lang</code>, <code>alt</code>, <code>role</code>, <code>colspan</code>, or obsolete <code>align</code>) right inside Studio’s code editor to open its instant compatibility card!</p>
      <div class="help-kv-list" style="margin-top:8px">
        ${EPUB_ATTR_REFERENCE.map((a) => `
          <div class="help-kv-item">
            <div class="help-kv-head" style="flex-wrap:wrap;gap:6px">
              <code style="font-size:12.5px;color:var(--accent);font-weight:700">${escapeHTML(a.attr)}</code>
              <span class="mini-card-sub">on ${escapeHTML(a.scope)}</span>
              <span class="lib-val-pill ${a.e2Cls}" style="font-size:10px">EPUB 2.0.1: ${escapeHTML(a.epub2)}</span>
              <span class="lib-val-pill ${a.e3Cls}" style="font-size:10px">EPUB 3+: ${escapeHTML(a.epub3)}</span>
            </div>
            <div class="help-kv-body" style="margin-top:4px">
              <div>${escapeHTML(a.summary)}</div>
              <pre class="help-code" style="margin:6px 0 0"><code>${escapeHTML(a.example)}</code></pre>
            </div>
          </div>
        `).join('')}
      </div>
    </div>

    <div class="mini-card help-card">
      <div class="mini-card-head">
        <h3 style="margin:0">⚡ JavaScript in EPUB — Official EPUB 3 Scripting Guide &amp; Reader Matrix</h3>
        <span class="lib-val-pill warn">EPUB 2.0.1: ✕ Forbidden · EPUB 3+: Optional (properties="scripted")</span>
      </div>
      <p class="help-p">EPUB 2.0.1 forbids JavaScript completely. <strong>EPUB 3.0–3.3</strong> allows optional, sandboxed local JavaScript for interactive textbooks, language-learning flashcards, quizzes, interactive maps, and animated SVG/Canvas diagrams — provided you follow the W3C EPUB 3 Scripting Contract and design for graceful fallback when scripts are disabled.</p>
      ${callout('best', 'The 5 Golden Rules of EPUB 3 JavaScript', '<strong>1. Declare <code>properties="scripted"</code> in <code>content.opf</code>:</strong> Every XHTML chapter containing <code>&lt;script&gt;</code> or inline event handlers MUST carry <code>properties="scripted"</code> on its manifest <code>&lt;item&gt;</code>, or EPUBCheck will reject it.<br/><strong>2. Probe <code>navigator.epubReadingSystem</code> First:</strong> Use <code>rs.hasFeature("dom-manipulation")</code>, <code>"layout-changes"</code>, <code>"touch-events"</code>, <code>"mouse-events"</code>, and <code>"keyboard-events"</code> before mutating layout.<br/><strong>3. Progressive Enhancement &amp; <code>&lt;noscript&gt;</code>:</strong> Treat JS as a bonus layer — every book must remain 100% readable without JS (especially on Amazon Kindle!).<br/><strong>4. Strict XML DOM Only:</strong> Never call <code>document.write()</code> (throws in <code>application/xhtml+xml</code>!), <code>eval()</code>, or <code>alert()</code>/<code>confirm()</code>; prefer <code>createElement()</code>, <code>textContent</code>, and <code>addEventListener()</code>.<br/><strong>5. 100% Offline &amp; Local:</strong> Bundle scripts inside your EPUB ZIP — never load remote CDN scripts, and wrap <code>localStorage</code> inside <code>try / catch</code>.')}
      <div class="help-code-wrap" style="margin:10px 0">
        <div class="help-code-head">
          <span>W3C EPUB 3.3 Safe Script Bootstrap (navigator.epubReadingSystem)</span>
          <button type="button" class="small-btn help-copy-btn" data-copy-code="${escapeHTML('document.addEventListener("DOMContentLoaded", () => {\n  const rs = navigator.epubReadingSystem;\n  if (rs && !rs.hasFeature("dom-manipulation")) return;\n  document.querySelectorAll(".reveal-btn").forEach((btn) => {\n    btn.addEventListener("click", (ev) => {\n      ev.stopPropagation(); // Don’t trigger e-reader page-turn tap!\n      const ans = document.getElementById(btn.dataset.target);\n      if (ans) ans.hidden = !ans.hidden;\n    });\n  });\n});')}">Copy</button>
        </div>
        <pre class="help-code" style="margin:0"><code>${escapeHTML('document.addEventListener("DOMContentLoaded", () => {\n  const rs = navigator.epubReadingSystem;\n  if (rs && !rs.hasFeature("dom-manipulation")) return;\n  document.querySelectorAll(".reveal-btn").forEach((btn) => {\n    btn.addEventListener("click", (ev) => {\n      ev.stopPropagation(); // Don’t trigger e-reader page-turn tap!\n      const ans = document.getElementById(btn.dataset.target);\n      if (ans) ans.hidden = !ans.hidden;\n    });\n  });\n});')}</code></pre>
      </div>
      <h4 style="margin:12px 0 6px;font-size:12.5px;color:var(--accent)">Real-World JavaScript Support Across E-Book Readers</h4>
      ${kvList([
        { title: 'Apple Books (macOS / iOS / iPadOS)', badge: '✓ Strongest JS Support', badgeClass: 'clean', body: 'Full WebKit JavaScript execution for both reflowable and Fixed-Layout EPUB 3 with <code>navigator.epubReadingSystem</code> support (ideal for interactive textbooks &amp; children’s read-aloud books).' },
        { title: 'Thorium Reader / Readium / Calibre Viewer / Ebookbuild Studio', badge: '✓ Full EPUB 3 Scripting', badgeClass: 'clean', body: 'Chromium-based EPUB 3 engines support <code>properties="scripted"</code>, SVG/Canvas interactivity, and <code>navigator.epubReadingSystem</code> (sandboxed safely from local OS files).' },
        { title: 'Kobo (KEPUB vs. Sideloaded EPUB)', badge: '⚠ KEPUB ✓ · RMSDK ✕', badgeClass: 'warn', body: 'Kobo’s store-delivered WebKit KEPUB engine executes clean local JS, while sideloaded plain <code>.epub</code> files routed through legacy Adobe RMSDK ignore scripts entirely.' },
        { title: 'Amazon Kindle (KDP / KFX / Paperwhite)', badge: '✕ Stripped / Unsupported', badgeClass: 'err', body: 'Amazon KDP strips JavaScript during KFX conversion — <strong>never</strong> ship a KDP book whose core text, footnotes, or puzzles depend on JS! Always provide static XHTML + <code>&lt;noscript&gt;</code> content.' },
        { title: 'Google Play Books &amp; Adobe Digital Editions (ADE)', badge: '✕ Disabled / Sandboxed', badgeClass: 'err', body: 'Play Books strips scripting for security across web/mobile apps, and ADE 2/3/4.5 has minimal-to-zero JS execution.' },
      ])}
      <h4 style="margin:12px 0 6px;font-size:12.5px;color:var(--accent)">Key EPUB 3 JavaScript APIs &amp; Gotchas (Also Available via Editor Dictionary Popup!)</h4>
      <div class="help-kv-list" style="margin-top:6px">
        ${EPUB_JS_REFERENCE.map((j) => `
          <div class="help-kv-item">
            <div class="help-kv-head" style="flex-wrap:wrap;gap:6px">
              <code style="font-size:12.5px;color:var(--accent);font-weight:700">${escapeHTML(j.name)}</code>
              <span class="lib-val-pill ${j.e2Cls}" style="font-size:10px">EPUB 2.0.1: ${escapeHTML(j.epub2)}</span>
              <span class="lib-val-pill ${j.e3Cls}" style="font-size:10px">EPUB 3+: ${escapeHTML(j.epub3)}</span>
            </div>
            <div class="help-kv-body" style="margin-top:4px">${escapeHTML(j.summary)}</div>
          </div>
        `).join('')}
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:10px;padding-top:8px;border-top:1px solid var(--border)">
        <button type="button" class="small-btn btn-primary" data-help-url="https://www.w3.org/TR/epub-33/#sec-scripted-content">🏛 W3C EPUB 3.3 § Scripted Content ↗</button>
        <button type="button" class="small-btn" data-help-url="https://www.w3.org/TR/epub-rs-33/#sec-epub-reading-system-object">📘 epubReadingSystem Spec ↗</button>
      </div>
    </div>
  `;
}

// --- In-Editor Contextual XHTML Tag Reference Lookup & Floating Doc Card (F1 & Breadcrumb) ---
const TAG_BY_NAME = new Map();
for (const entry of EPUB_TAG_REFERENCE) {
  const names = entry.tag.match(/[a-z][a-z0-9]*/gi) || [];
  for (const n of names) {
    const low = n.toLowerCase();
    if (low === 'xml' || low === 'doctype' || low === 'version' || low === 'encoding' || low === 'utf' || low === 'xmlns' || low === 'href' || low === 'vs') continue;
    if (!TAG_BY_NAME.has(low)) TAG_BY_NAME.set(low, entry);
  }
}
for (let h = 1; h <= 6; h++) {
  const hEntry = EPUB_TAG_REFERENCE.find((e) => e.tag.includes('<h1>'));
  if (hEntry) TAG_BY_NAME.set(`h${h}`, hEntry);
}
// Extra individual aliases so every tag resolves cleanly
const EXTRA_TAG_MAP = {
  main: EPUB_TAG_REFERENCE.find((e) => e.tag === '<section>'),
  address: EPUB_TAG_REFERENCE.find((e) => e.tag === '<p>'),
  hgroup: EPUB_TAG_REFERENCE.find((e) => e.tag.includes('<h1>')),
  var: EPUB_TAG_REFERENCE.find((e) => e.tag.includes('<code>')),
  wbr: EPUB_TAG_REFERENCE.find((e) => e.tag === '<br/>'),
  u: EPUB_TAG_REFERENCE.find((e) => e.tag.includes('<i>')),
  source: EPUB_TAG_REFERENCE.find((e) => e.tag.includes('<audio>')),
  track: EPUB_TAG_REFERENCE.find((e) => e.tag.includes('<audio>')),
  object: EPUB_TAG_REFERENCE.find((e) => e.tag === '<svg>'),
  base: EPUB_TAG_REFERENCE.find((e) => e.tag === '<link/>'),
};
for (const [k, v] of Object.entries(EXTRA_TAG_MAP)) {
  if (v && !TAG_BY_NAME.has(k)) TAG_BY_NAME.set(k, v);
}

export function lookupEPUBTag(rawTagName) {
  if (!rawTagName) return null;
  const clean = String(rawTagName).trim().replace(/^[</!\s?]+|[/>\s]+$/g, '').toLowerCase();
  if (!clean) return null;
  return TAG_BY_NAME.get(clean) || null;
}

export function extractTagNameAtCursor(text, pos) {
  if (!text || pos == null) return '';
  const before = text.slice(Math.max(0, pos - 240), pos);
  const lastLt = before.lastIndexOf('<');
  const lastGt = before.lastIndexOf('>');
  if (lastLt > lastGt) {
    const tagStart = Math.max(0, pos - 240) + lastLt;
    const afterLt = text.slice(tagStart, Math.min(text.length, tagStart + 60));
    const m = afterLt.match(/^<\/?\s*([a-zA-Z][a-zA-Z0-9]*)/);
    if (m) return m[1].toLowerCase();
  }
  return '';
}

let activeTagDocCard = null;
export function closeXHTMLTagDocCard() {
  if (activeTagDocCard) {
    activeTagDocCard.remove();
    activeTagDocCard = null;
  }
}

document.addEventListener('mousedown', (e) => {
  if (activeTagDocCard && !activeTagDocCard.contains(e.target)) {
    closeXHTMLTagDocCard();
  }
});

export function showXHTMLTagDocCard(tagName, entry, anchorRect = { left: 260, top: 90 }) {
  closeXHTMLTagDocCard();
  const ref = entry || lookupEPUBTag(tagName);
  if (!ref) return;
  const cleanName = String(tagName || '').replace(/[^a-z0-9]/gi, '').toLowerCase() || 'html';
  const mdnUrl = `https://developer.mozilla.org/en-US/docs/Web/HTML/Element/${encodeURIComponent(cleanName)}`;
  const w3sUrl = `https://www.w3schools.com/tags/tag_${encodeURIComponent(cleanName)}.asp`;
  const w3cUrl = 'https://www.w3.org/TR/epub-33/#sec-xhtml';

  const card = document.createElement('div');
  card.className = 'studio-popover css-doc-card';
  card.style.maxWidth = '430px';
  card.innerHTML = `
    <div class="pop-header">
      <span class="pop-badge">🏷 XHTML Tag Reference</span>
      <button type="button" class="pop-close" title="Close">×</button>
    </div>
    <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin:6px 0">
      <code class="css-doc-prop">&lt;${escapeHTML(cleanName)}&gt;</code>
      <strong style="font-size:12.5px;color:var(--fg-strong)">${escapeHTML(ref.name)}</strong>
    </div>
    <div style="display:flex;gap:5px;flex-wrap:wrap;margin-bottom:6px">
      <span class="lib-val-pill ${ref.e2Cls}" style="font-size:10px">EPUB 2.0.1: ${escapeHTML(ref.epub2)}</span>
      <span class="lib-val-pill ${ref.e3Cls}" style="font-size:10px">EPUB 3+: ${escapeHTML(ref.epub3)}</span>
    </div>
    <div class="pop-dict-def" style="margin:6px 0;line-height:1.5">${escapeHTML(ref.summary)}</div>
    <div class="mini-card-sub" style="margin-bottom:6px"><strong>Key Attributes:</strong> <code>${escapeHTML(ref.attrs)}</code></div>
    <pre class="tp-preview" style="margin:0 0 8px;color:var(--fg)">${escapeHTML(ref.example)}</pre>
    <div class="css-doc-links" style="display:flex;flex-wrap:wrap;gap:5px">
      <button type="button" class="small-btn" id="tag-doc-copy">📋 Copy Example</button>
      <button type="button" class="small-btn" id="tag-doc-mdn">MDN ↗</button>
      <button type="button" class="small-btn" id="tag-doc-w3s">W3Schools ↗</button>
      <button type="button" class="small-btn" id="tag-doc-w3c">W3C EPUB 3.3 ↗</button>
    </div>
  `;
  card.querySelector('.pop-close')?.addEventListener('click', closeXHTMLTagDocCard);
  card.querySelector('#tag-doc-copy')?.addEventListener('click', () => {
    navigator.clipboard?.writeText(ref.example).catch(() => {});
    const b = card.querySelector('#tag-doc-copy');
    if (b) b.textContent = '✓ Copied';
  });
  card.querySelector('#tag-doc-mdn')?.addEventListener('click', () => api.openExternalURL(mdnUrl).catch(() => {}));
  card.querySelector('#tag-doc-w3s')?.addEventListener('click', () => api.openExternalURL(w3sUrl).catch(() => {}));
  card.querySelector('#tag-doc-w3c')?.addEventListener('click', () => api.openExternalURL(w3cUrl).catch(() => {}));

  document.body.appendChild(card);
  const r = card.getBoundingClientRect();
  const left = Math.min(window.innerWidth - r.width - 14, Math.max(14, anchorRect.left));
  const top = Math.min(window.innerHeight - r.height - 14, Math.max(46, anchorRect.top));
  card.style.left = `${left}px`;
  card.style.top = `${top}px`;
  activeTagDocCard = card;
}

// =============================================================================
// UNIFIED IN-EDITOR DICTIONARY POPUP LOOKUP: XHTML/HTML TAGS, ATTRIBUTES, CSS & EPUB JS
// =============================================================================
const ATTR_BY_NAME = new Map();
for (const a of EPUB_ATTR_REFERENCE) {
  for (const part of a.attr.split(/\s*[/&]\s*/)) {
    const clean = part.trim().toLowerCase();
    if (clean && !ATTR_BY_NAME.has(clean)) ATTR_BY_NAME.set(clean, a);
  }
}

const JS_BY_NAME = new Map();
for (const j of EPUB_JS_REFERENCE) {
  JS_BY_NAME.set(j.token.toLowerCase(), j);
  if (j.token.includes('.')) JS_BY_NAME.set(j.token.split('.').pop().toLowerCase(), j);
}
JS_BY_NAME.set('navigator.epubreadingsystem', EPUB_JS_REFERENCE[0]);
JS_BY_NAME.set('queryselectorall', JS_BY_NAME.get('queryselector'));
JS_BY_NAME.set('sessionstorage', JS_BY_NAME.get('localstorage'));
JS_BY_NAME.set('confirm', JS_BY_NAME.get('alert'));
JS_BY_NAME.set('prompt', JS_BY_NAME.get('alert'));
JS_BY_NAME.set('xmlhttprequest', JS_BY_NAME.get('fetch'));

const CSS_BY_NAME = new Map();
for (const c of CSS_REFERENCE) {
  CSS_BY_NAME.set(c.prop.toLowerCase(), {
    kind: 'css',
    title: c.prop,
    category: c.category || 'CSS Property',
    epub2: /EPUB 2/i.test(c.epubStatus || '') ? 'Supported' : (/EPUB 3/i.test(c.epubStatus || '') ? '✕ EPUB 3 Only' : 'Supported'),
    epub3: c.epubStatus || 'EPUB 3 Core',
    e2Cls: /EPUB 2/i.test(c.epubStatus || '') ? 'clean' : 'warn',
    e3Cls: 'clean',
    summary: `${c.desc}${c.tip ? ` Tip: ${c.tip}` : ''}`,
    extra: c.syntax ? `Syntax: ${c.syntax}` : '',
    example: c.snippet || `${c.prop}: …;`,
    mdn: c.mdn || `https://developer.mozilla.org/en-US/docs/Web/CSS/${encodeURIComponent(c.prop)}`,
    w3s: `https://www.w3schools.com/cssref/pr_${encodeURIComponent(c.prop.replace(/^@/, ''))}.php`,
    w3c: c.epubUrl || 'https://www.w3.org/TR/epub-33/#sec-css',
  });
}
for (const [prop, status, desc] of EXTRA_CSS_PROPS) {
  if (!CSS_BY_NAME.has(prop)) {
    const hasE2 = /EPUB 2/i.test(status);
    const isWarn = /⚠|Restricted|Breaks/i.test(status);
    CSS_BY_NAME.set(prop, {
      kind: 'css',
      title: prop,
      category: 'EPUB CSS Property',
      epub2: hasE2 ? (isWarn ? '⚠ Partial / Restricted' : 'Supported') : '✕ EPUB 3 Only',
      epub3: status,
      e2Cls: hasE2 ? (isWarn ? 'warn' : 'clean') : 'warn',
      e3Cls: isWarn ? 'warn' : 'clean',
      summary: desc,
      extra: '',
      example: `${prop}: …;`,
      mdn: `https://developer.mozilla.org/en-US/docs/Web/CSS/${encodeURIComponent(prop)}`,
      w3s: `https://www.w3schools.com/cssref/`,
      w3c: 'https://www.w3.org/TR/epub-33/#sec-css',
    });
  }
}

export function lookupEPUBCodeReference(rawToken, context = 'auto') {
  const raw = String(rawToken || '').trim();
  if (!raw) return null;
  const low = raw.toLowerCase();

  // 1. Explicit <tag> or tag-context lookup
  const looksBracketedTag = /^<\/?\s*[a-z][a-z0-9]*\s*\/?>$/i.test(raw);
  if (context === 'tag' || looksBracketedTag) {
    const tagHit = lookupEPUBTag(raw);
    if (tagHit) {
      const cleanTag = raw.replace(/^[</!\s?]+|[/>\s]+$/g, '').toLowerCase();
      return {
        kind: 'tag',
        badge: '🏷 XHTML / EPUB Tag Reference',
        title: `<${cleanTag}>`,
        subtitle: tagHit.name,
        epub2: tagHit.epub2,
        epub3: tagHit.epub3,
        e2Cls: tagHit.e2Cls,
        e3Cls: tagHit.e3Cls,
        summary: tagHit.summary,
        extraHTML: formatTagReqOptAttrs(tagHit),
        example: tagHit.example,
        mdn: `https://developer.mozilla.org/en-US/docs/Web/HTML/Element/${encodeURIComponent(cleanTag)}`,
        w3s: `https://www.w3schools.com/tags/tag_${encodeURIComponent(cleanTag)}.asp`,
        w3c: 'https://www.w3.org/TR/epub-33/#sec-xhtml',
      };
    }
  }

  // 2. HTML / ARIA / EPUB Attribute lookup (explicit context OR namespaced like epub:type, xml:lang, xmlns:epub, aria-*, data-*)
  const cleanAttr = low.replace(/=.*$/, '').replace(/^[^a-z]+|[^a-z0-9:_-]+$/g, '');
  const looksNamespacedAttr = /^(?:epub:|xml:|xmlns(?::[a-z]+)?$|aria-|data-)/i.test(cleanAttr);
  if (context === 'attr' || looksNamespacedAttr) {
    let attrHit = ATTR_BY_NAME.get(cleanAttr);
    if (!attrHit && cleanAttr.startsWith('aria-')) attrHit = ATTR_BY_NAME.get('aria-label');
    if (!attrHit && cleanAttr.startsWith('data-')) attrHit = ATTR_BY_NAME.get('data-*');
    if (attrHit) {
      return {
        kind: 'attr',
        badge: '🔖 HTML / EPUB Attribute Reference',
        title: cleanAttr,
        subtitle: `Applies to: ${attrHit.scope}`,
        epub2: attrHit.epub2,
        epub3: attrHit.epub3,
        e2Cls: attrHit.e2Cls,
        e3Cls: attrHit.e3Cls,
        summary: attrHit.summary,
        extraHTML: '',
        example: attrHit.example,
        mdn: `https://developer.mozilla.org/en-US/docs/Web/HTML/Attributes`,
        w3s: `https://www.w3schools.com/tags/ref_attributes.asp`,
        w3c: 'https://www.w3.org/TR/epub-33/#sec-xhtml',
      };
    }
  }

  // 3. CSS Property or @at-rule lookup
  const cleanCSS = low.replace(/:.*$/, '').replace(/[;{}\s]+/g, '');
  const looksAtRuleOrHyphenCSS = cleanCSS.startsWith('@') || (cleanCSS.includes('-') && CSS_BY_NAME.has(cleanCSS));
  if (context === 'css' || looksAtRuleOrHyphenCSS) {
    const cssHit = CSS_BY_NAME.get(cleanCSS);
    if (cssHit) {
      return {
        kind: 'css',
        badge: '🎨 EPUB CSS Property Reference',
        title: cssHit.title,
        subtitle: cssHit.category,
        epub2: cssHit.epub2,
        epub3: cssHit.epub3,
        e2Cls: cssHit.e2Cls,
        e3Cls: cssHit.e3Cls,
        summary: cssHit.summary,
        extraHTML: cssHit.extra ? `<strong>${escapeHTML(cssHit.extra)}</strong>` : '',
        example: cssHit.example,
        mdn: cssHit.mdn,
        w3s: cssHit.w3s,
        w3c: cssHit.w3c,
      };
    }
  }

  // 4. JavaScript in EPUB API / keyword lookup
  const cleanJS = low.replace(/\(\)$/, '').trim();
  const looksExplicitEPUBJS = cleanJS === 'epubreadingsystem' || cleanJS === 'navigator.epubreadingsystem' || cleanJS === 'domcontentloaded' || cleanJS === 'addeventlistener' || cleanJS === 'queryselector' || cleanJS === 'queryselectorall' || cleanJS === 'localstorage' || cleanJS === 'document.write' || cleanJS === 'hasfeature' || cleanJS === 'layoutstyle';
  if (context === 'js' || looksExplicitEPUBJS) {
    const jsHit = JS_BY_NAME.get(cleanJS);
    if (jsHit) {
      return {
        kind: 'js',
        badge: '⚡ JavaScript in EPUB Reference',
        title: jsHit.name,
        subtitle: 'EPUB 3 Scripted Content API',
        epub2: jsHit.epub2,
        epub3: jsHit.epub3,
        e2Cls: jsHit.e2Cls,
        e3Cls: jsHit.e3Cls,
        summary: jsHit.summary,
        extraHTML: '<strong>Remember:</strong> Declare <code>properties="scripted"</code> in <code>content.opf</code> &amp; keep books readable without JS!',
        example: jsHit.example,
        mdn: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript',
        w3s: 'https://www.w3schools.com/js/',
        w3c: 'https://www.w3.org/TR/epub-33/#sec-scripted-content',
      };
    }
  }

  return null;
}

export function renderEPUBCodeRefCardHTML(hit) {
  return `
    <div class="pop-header">
      <span class="pop-badge">${escapeHTML(hit.badge)}</span>
      <button type="button" class="pop-close" title="Close">×</button>
    </div>
    <div class="pop-dict">
      <div class="pop-dict-head" style="flex-wrap:wrap;gap:6px;align-items:center">
        <code style="font-size:13.5px;color:var(--accent);font-weight:700">${escapeHTML(hit.title)}</code>
        <span class="pop-dict-pos">${escapeHTML(hit.subtitle || '')}</span>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:5px;margin:6px 0">
        <span class="lib-val-pill ${hit.e2Cls}" style="font-size:10px">EPUB 2.0.1: ${escapeHTML(hit.epub2)}</span>
        <span class="lib-val-pill ${hit.e3Cls}" style="font-size:10px">EPUB 3+: ${escapeHTML(hit.epub3)}</span>
      </div>
      <div class="pop-dict-def" style="line-height:1.5">${escapeHTML(hit.summary)}</div>
      ${hit.extraHTML ? `<div class="mini-card-sub" style="margin-top:6px">${hit.extraHTML}</div>` : ''}
      ${hit.example ? `<pre class="tp-preview" style="margin:7px 0 4px;color:var(--fg);white-space:pre-wrap">${escapeHTML(hit.example)}</pre>` : ''}
    </div>
    <div class="pop-footer" style="flex-wrap:wrap;gap:5px">
      ${hit.example ? `<button type="button" class="small-btn" id="pop-coderef-copy">📋 Copy Example</button>` : ''}
      <button type="button" class="small-btn" data-coderef-url="${escapeHTML(hit.mdn)}">MDN ↗</button>
      <button type="button" class="small-btn" data-coderef-url="${escapeHTML(hit.w3s)}">W3Schools ↗</button>
      <button type="button" class="small-btn" data-coderef-url="${escapeHTML(hit.w3c)}">W3C EPUB 3.3 ↗</button>
    </div>
  `;
}
