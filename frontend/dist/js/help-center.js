// Comprehensive Help & Micropublisher Handbook (vertical '?' Activity Bar tab)
// Deep, book-grade 16-chapter manual inspired by Bibis-Go documentation:
// structured callouts, copyable code templates, worked walkthroughs,
// Languages & Esperanto, World Religions (Christianity, Judaism, Islam),
// Link Rot & Web Archival, Stock Images & Wikimedia Commons,
// External Apps (Adobe CC, Affinity, Artcraft, Bibis-Go), troubleshooting & glossary.

import { escapeHTML } from './editor.js';

export const HELP_SECTIONS = [
  // Group 1: Getting Started & Craft
  { id: 'overview',        group: 'Getting Started & Craft',         num: '01', readMin: 4, icon: '🏠', title: 'Quick Start & Walkthroughs',        sub: '6-step pipeline, replaced tools & tutorials' },
  { id: 'anatomy',         group: 'Getting Started & Craft',         num: '02', readMin: 6, icon: '🧬', title: 'EPUB Anatomy: Valid vs Publishable', sub: 'OCF/OPF/Nav/NCX, EPUB 2.0.1/3.3 & templates' },
  { id: 'craft',           group: 'Getting Started & Craft',         num: '03', readMin: 4, icon: '💧', title: 'EPUB Craft & Philosophy',            sub: 'Content is Like Water, Bjarnason essays & DRM-free' },
  // Group 2: Studio Tools & Authoring
  { id: 'authoring',       group: 'Studio Tools & Authoring',        num: '04', readMin: 5, icon: '✍', title: 'Code Editor, CSS & Typography',      sub: 'Dial-1 editor, Motley indent, house CSS & Smart Quotes' },
  { id: 'preflight',       group: 'Studio Tools & Authoring',        num: '05', readMin: 5, icon: '⚡', title: 'Early Pre-Flight & EPUBCheck',       sub: '27-rule list, Ln/Col flags, F8 jump & preflight-rules.json' },
  { id: 'readers',         group: 'Studio Tools & Authoring',        num: '06', readMin: 4, icon: '📖', title: 'Readers, E-Ink & Accessibility',     sub: 'Paperwhite mono, crisp 300% zoom, 5×8″ & NVDA audit' },
  // Group 3: Deep Editorial & Publishing Craft
  { id: 'languages',       group: 'Editorial & Publishing Craft',    num: '07', readMin: 7, icon: '🌐', title: 'Languages, Scripts & Esperanto',     sub: 'Greek, Cyrillic, Hebrew, Arabic, CJKV, X/H-system & Vortaro' },
  { id: 'religions',       group: 'Editorial & Publishing Craft',    num: '08', readMin: 7, icon: '🕊', title: 'Religions: Christianity, Judaism & Islam', sub: 'Bible 101, KJV Crown Copyright, Tanakh/Talmud, Qur’an & Hadith' },
  { id: 'archival',        group: 'Editorial & Publishing Craft',    num: '09', readMin: 5, icon: '🏛', title: 'Link Rot & Web Archival',            sub: 'archive.org, archive.today mirrors, Perma.cc & PRE-LINK-004' },
  { id: 'images',          group: 'Editorial & Publishing Craft',    num: '10', readMin: 6, icon: '🖼', title: 'Stock Images & Wikimedia Commons',   sub: 'CC0/PD/CC BY TASL credits, Museums, RGB & Quick Edit' },
  { id: 'external-apps',   group: 'Editorial & Publishing Craft',    num: '11', readMin: 5, icon: '🧩', title: 'External Apps: Adobe, Affinity & Artcraft', sub: 'Pairing Studio with Affinity, Adobe CC, Artcraft & Bibis-Go' },
  // Group 4: Production, Operations & Reference
  { id: 'pdf-ocr',         group: 'Production, Ops & Reference',     num: '12', readMin: 5, icon: '📄', title: 'PDFium Studio, CBZ/XPS & OCR',       sub: 'Split, Bates, E-Sign, Redact, Webcam & WinRT OCR' },
  { id: 'publish',         group: 'Production, Ops & Reference',     num: '13', readMin: 5, icon: '📦', title: 'Micropublishing, Stores & CRM',      sub: 'KDP vs Wide, ONIX 3.0, Territories, ITILv5 & Marketing' },
  { id: 'library',         group: 'Production, Ops & Reference',     num: '14', readMin: 5, icon: '💾', title: 'Library, Git 101 & Portable DB',     sub: 'Organisers, Git filing-cabinet guide, VACUUM & Jukebox' },
  { id: 'troubleshooting', group: 'Production, Ops & Reference',     num: '15', readMin: 5, icon: '🛠', title: 'Troubleshooting, FAQ & Glossary',    sub: 'Symptom → Fix playbook & 24-term publishing glossary' },
  { id: 'shortcuts',       group: 'Production, Ops & Reference',     num: '16', readMin: 3, icon: '⌨', title: 'Shortcuts & Go RE2 Regex',           sub: 'All hotkeys & copyable e-book regex recipes' },
];

function codeBlock(label, lang, code) {
  return `
    <div class="help-code-wrap">
      <div class="help-code-head">
        <span>${escapeHTML(label)}</span>
        <div style="display:flex;align-items:center;gap:6px">
          <span class="mini-card-sub">${escapeHTML(lang)}</span>
          <button type="button" class="small-btn help-copy-btn" data-copy-code="${escapeHTML(code)}">Copy</button>
        </div>
      </div>
      <pre class="help-code"><code>${escapeHTML(code)}</code></pre>
    </div>
  `;
}

function callout(kind, title, bodyHTML) {
  const meta = {
    tip:      { icon: '💡', label: 'TIP' },
    warn:     { icon: '⚠',  label: 'WARNING' },
    note:     { icon: '📘', label: 'PUBLISHER NOTE' },
    best:     { icon: '★',  label: 'BEST PRACTICE' },
  }[kind] || { icon: 'ℹ', label: 'NOTE' };
  return `
    <div class="help-callout kind-${kind}">
      <div class="help-callout-title">${meta.icon} <span>${meta.label}</span> — ${escapeHTML(title)}</div>
      <div class="help-callout-body">${bodyHTML}</div>
    </div>
  `;
}

const SAMPLE_METADATA_JSON = `{
  "containerFolder": "OEBPS",
  "cssFolder": "styles",
  "imagesFolder": "images",
  "fontsFolder": "fonts",
  "epubCover": "cover.jpg",
  "fileName": "my-book.epub",
  "epubVersion": "3.3",
  "enableNcx": true,
  "enableGuide": true,
  "title": "Crafting Beautiful Books",
  "creator": "Jane Author",
  "publisher": "Motley Press",
  "language": "en-GB",
  "ISBN": "978-0-306-40615-7",
  "deweyDecimal": "070.5",
  "subject": "Publishing; Typography; E-Books",
  "description": "A handcrafted EPUB 3.3 edition built with Ebookbuild Studio.",
  "print": { "formFactor": "paperback", "trimWidthIn": 5.0, "trimHeightIn": 8.0 },
  "enableChecksums": true,
  "md5": true,
  "sha256": true,
  "pages": [
    { "pageName": "Title Page", "fileName": "title.xhtml", "type": "titlepage" },
    { "pageName": "Chapter 1",  "fileName": "chapter1.xhtml", "type": "bodymatter" }
  ]
}`;

const SAMPLE_MOTLEY_XHTML = `<?xml version="1.0" encoding="utf-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml"
      xmlns:epub="http://www.idpf.org/2007/ops"
      xml:lang="en-GB" lang="en-GB">
<head>
	<meta charset="utf-8" />
	<title>Chapter 1 — Content Is Like Water</title>
	<link rel="stylesheet" type="text/css" href="styles/book.css" />
</head>
<body epub:type="bodymatter">
	<section epub:type="chapter" role="doc-chapter" aria-labelledby="ch1-title">
		<h1 id="ch1-title">Chapter 1 — Content Is Like Water</h1>
		<p class="first">Opening paragraphs after a heading omit first-line indent.</p>
		<p>Subsequent narrative paragraphs sit at two tabs in Motley Press style, using true UTF-8 curly quotes (“like this”) and em dashes (—) instead of HTML4 named entities.</p>
	</section>
</body>
</html>`;

const SAMPLE_EPUB2_XHTML = `<?xml version="1.0" encoding="utf-8"?>
<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.1//EN"
  "http://www.w3.org/TR/xhtml11/DTD/xhtml11.dtd">
<html xmlns="http://www.w3.org/1999/xhtml" xml:lang="en-GB">
<head>
	<title>Chapter 1 — Legacy-Compatible Edition</title>
	<link rel="stylesheet" type="text/css" href="styles/book.css" />
</head>
<body>
	<div class="chapter" id="ch1">
		<h1>Chapter 1 — Legacy-Compatible Edition</h1>
		<p class="first">Clean XHTML 1.1 renders reliably across older ADE, RMSDK, Sony, Kobo, and Kindle devices as well as modern EPUB 3 readers.</p>
		<p>Keep body CSS grounded in rock-solid CSS 2.1 rules so every generation of e-reader displays handsome typography.</p>
	</div>
</body>
</html>`;

const SAMPLE_HOUSE_CSS = `/* Motley Press / Oxford-Grade Reflowable House Stylesheet (EPUB 2.0.1 & 3.3 Safe) */
body {
  font-family: "Literata", Georgia, serif;
  line-height: 1.55;
  margin: 0 5%;
  text-align: left;
  widows: 2;
  orphans: 2;
}
h1, h2, h3 {
  font-weight: 600;
  line-height: 1.25;
  page-break-after: avoid;
  break-after: avoid;
}
h1 { font-size: 1.65em; margin: 1.8em 0 1em; text-align: center; }
p  { margin: 0; text-indent: 1.5em; }
p.first, h1 + p, h2 + p, hr + p { text-indent: 0; }
blockquote { margin: 1em 1.5em; font-style: italic; }
figure { margin: 1.2em 0; text-align: center; page-break-inside: avoid; }
img { max-width: 100%; height: auto; }
figcaption { font-size: 0.88em; margin-top: 0.4em; opacity: 0.82; }
hr.scene { border: 0; text-align: center; margin: 1.4em 0; }
hr.scene::before { content: "* * *"; letter-spacing: 0.4em; }`;

const SAMPLE_PREFLIGHT_JSON = `{
  "disabledRules": [
    "PRE-INFO-003"
  ],
  "severityOverrides": {
    "PRE-A11Y-001": "error",
    "PRE-XHTML-004": "error",
    "PRE-LINK-004": "warning"
  }
}`;

const SAMPLE_ARCHIVAL_CITATION = `<p class="citation" id="ref-1">
  1. BBC News, “Microsoft closes its e-book store and deletes users’ libraries” (2019):
  <a href="https://www.bbc.co.uk/news/technology-47810367">live article</a>
  [<a href="https://archive.fo/RqF33">archive.today snapshot</a> ·
   <a href="https://web.archive.org/web/20190404/https://www.bbc.co.uk/news/technology-47810367">Wayback Machine</a>].
</p>`;

const SAMPLE_TASL_CREDIT = `<p class="credit">
  <strong>Figure 3:</strong> “Gutenberg Press Woodcut” by Jost Amman (1568), via
  <a href="https://commons.wikimedia.org/wiki/File:Buchdrucker-1568.png">Wikimedia Commons</a>
  (<a href="https://web.archive.org/web/20240101/https://commons.wikimedia.org/wiki/File:Buchdrucker-1568.png">archived</a>),
  Public Domain (PD-Old-100).
</p>
<p class="credit">
  <strong>Figure 4:</strong> “Reading Room Interior” by Jane Photographer, via
  <a href="https://commons.wikimedia.org/wiki/File:Example.jpg">Wikimedia Commons</a>
  (<a href="https://archive.ph/Example">archived</a>), licensed under
  <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a> (cropped for 5×8″ trim).
</p>`;

const SAMPLE_RTL_XHTML = `<!-- Inline Hebrew & Arabic with proper BCP-47 language & HTML dir="rtl" -->
<p>In Genesis 1:1, the Hebrew phrase
  <span xml:lang="he" lang="he" dir="rtl">בְּרֵאשִׁית בָּרָא אֱלֹהִים</span>
  opens the Tanakh.
</p>
<p>In Arabic, the opening verse of Surah Al-Fatihah reads:
  <span xml:lang="ar" lang="ar" dir="rtl">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</span>.
</p>`;

const TOP_EPUBCHECK_CODES = [
  ['PRE-XML-002 → RSC-005', 'Error', 'Forbidden HTML named entity (&nbsp;, &mdash;, &copy;) or bare &', 'Use UTF-8 characters (—, “, ”) or numeric entities (&#160;) and escape bare & as &amp;.'],
  ['PRE-XML-001 → RSC-005', 'Error', 'Malformed XML (unclosed <br>, <hr>, <img>, or mismatched tags)', 'Self-close void tags (<br/>, <img .../>) and click the exact Ln, Col in the Pre-Flight strip.'],
  ['PRE-XML-003 → HTM-004', 'Error', 'Missing xmlns="http://www.w3.org/1999/xhtml" or xmlns:epub', 'Declare both namespaces on <html> whenever using epub:type attributes.'],
  ['PRE-LINK-001 → RSC-007', 'Error', 'Broken local href/src or Windows case mismatch (Cover.jpg vs cover.jpg)', 'ZIP/EPUB paths are strictly case-sensitive even when Windows opens both!'],
  ['PRE-LINK-002 → RSC-012', 'Error', 'Broken #fragment anchor in same file or target chapter', 'Ensure target element has a unique id="..." matching the #fragment.'],
  ['PRE-LINK-004 → ARCH-001', 'Info', 'External http(s):// citation lacks archive.org / archive.today backup', 'Add a companion web.archive.org or archive.today (.is/.ph/.fo/.li/.md/.vn) link to defeat link rot!'],
  ['PRE-XHTML-001 → RSC-005', 'Error', 'Duplicate id="..." inside the same XHTML document', 'Every id in an XHTML file must be unique and start with a letter or underscore.'],
  ['PRE-XHTML-003 → RSC-005', 'Error', 'Obsolete HTML4 elements (<font>, <center>, <big>, <strike>, <tt>)', 'Replace with semantic XHTML styled via external CSS classes.'],
  ['PRE-XHTML-004 → HTM-009', 'Warning', 'Missing or empty <title> element inside <head>', 'Add a descriptive <title>Chapter Title</title> matching your <h1>.'],
  ['PRE-A11Y-001 → ACC-001', 'Warning', '<img> missing alt attribute (WCAG / EAA / NVDA)', 'Provide descriptive alt="...", or alt="" for purely decorative ornaments.'],
  ['PRE-A11Y-002 → ACC-002', 'Warning', 'Heading skip (<h1> straight to <h3>) or empty heading', 'Keep headings strictly sequential (h1 → h2 → h3) for screen readers.'],
  ['PRE-CSS-001 → CSS-008', 'Error', 'Unbalanced CSS { } braces or missing @font-face url(...)', 'Balance blocks and check relative font/image paths from the CSS folder.'],
  ['PRE-CSS-002 → CSS-001', 'Warning', 'position: fixed, CSS direction:, or external @import URL', 'Avoid position: fixed in reflowable EPUBs; use HTML dir="rtl"/"ltr".'],
  ['PRE-EPUB-002 → PKG-009', 'Warning', 'Spaces or non-ASCII characters in EPUB filenames', 'Use lowercase ASCII letters, digits, hyphens, or underscores (chapter-01.xhtml).'],
];

const SHORTCUT_GROUPS = [
  {
    title: 'Navigation, Palette & Files',
    rows: [
      ['Ctrl+Shift+P', 'Command Palette — search and run any Studio command'],
      ['Ctrl+P', 'Fuzzy Quick Open File (type :42 to jump straight to line 42)'],
      ['Ctrl+G', 'Go to Line'],
      ['Ctrl+S / Ctrl+Shift+S', 'Save Active File / Save All Modified Files'],
      ['Ctrl+Shift+O', 'Open Any External File (routes EPUB, PDF, CBZ, XPS, Font, Image, SQLite, Code)'],
      ['F11', 'Toggle Full Screen'],
    ],
  },
  {
    title: 'Dial-1 Code Editor & Line Operations',
    rows: [
      ['Tab / Shift+Tab', 'Undo-Safe Multi-Line & Whole-Line Indent / Outdent'],
      ['Ctrl+] / Ctrl+[', 'Force Indent / Outdent Selected Lines'],
      ['Ctrl+Shift+K', 'Delete Entire Line(s)'],
      ['Ctrl+Shift+J', 'Join Selected or Next Line'],
      ['Alt+Up / Alt+Down', 'Move Line(s) Up / Down'],
      ['Ctrl+D', 'Duplicate Current Line(s) or Selection'],
      ['Ctrl+/', 'Toggle Line Comment (XHTML, CSS, JS, Go, Python, LaTeX, etc.)'],
      ['Ctrl+Space', 'CSS .class / #id & Property IntelliSense Autocomplete'],
      ['F1', 'Contextual CSS Reference Card (or full W3C EPUB 3.3 / MDN Reference)'],
      ['Alt+Z', 'Toggle Word Wrap'],
    ],
  },
  {
    title: 'Pre-Flight, Bookmarks, Find & Build',
    rows: [
      ['F8 / Shift+F8', 'Jump to Next / Previous Pre-Flight Error, Warning, or Info (Exact Line & Col)'],
      ['Ctrl+F2 / F2 / Shift+F2', 'Toggle / Next / Previous Gutter Line Bookmark'],
      ['Ctrl+F / Ctrl+H', 'In-File Find & Replace (Go RE2 Regex)'],
      ['Ctrl+Shift+F', 'Search & Replace Across Entire Book Project'],
      ['Ctrl+Shift+B', 'Build EPUB (2.0.1 or 3.3) & Run Validator'],
      ['Ctrl+Shift+V', 'Toggle Live Side-by-Side Preview (XHTML / Markdown / SVG)'],
    ],
  },
];

const GLOSSARY_TERMS = [
  ['ARC Checksums', 'Advance Reader Copy cryptographic hashes (MD5, SHA-256, SHA-512) generated on build to verify file integrity and identify exact editions.'],
  ['Agglutination', 'Word formation by combining roots and affixes seamlessly (classic in Esperanto: pom + arb + -ar- + -o = pomarbaro, “apple orchard”).'],
  ['Bates Numbering', 'Sequential alphanumeric page stamping (e.g. MP-0001) stamped across single or multi-PDF batches for legal, archival, and editorial production.'],
  ['BCP-47', 'Standard language tags used in xml:lang and OPF dc:language (e.g. en-GB, en-US, eo, grc, zh-Hans, he, ar).'],
  ['DDC (Dewey Decimal)', 'Dewey Decimal Classification (000–999, e.g. 823.92 or 070.5) stored in Studio’s Library, metadata.json, and OPF <dc:subject>.'],
  ['EPUBCheck', 'The official W3C validator for EPUB 2 & 3 packages. Studio catches most EPUBCheck errors live via its separate 27-rule Pre-Flight engine first.'],
  ['FXL (Fixed-Layout)', 'Pixel-locked EPUB layout meant for children’s picture books or comics — avoid for prose where reflowable text is superior.'],
  ['H-System & X-System', 'Esperanto ASCII conventions for diacritics: Zamenhof’s 1887 H-system (ch/gh/hh/jh/sh) and the modern lossless X-system (cx/gx/hx/jx/sx/ux).'],
  ['Hyperglot', 'Method of auditing a font’s SFNT cmap table to prove whether it supports every required character of a target language before embedding.'],
  ['Kashida (Tatweel)', 'The Arabic horizontal baseline elongation character (ـ) used in traditional calligraphic justification.'],
  ['KDP Select / KU', 'Amazon Kindle Unlimited programme requiring 90-day digital exclusivity in exchange for KENP page-read royalties.'],
  ['Link Rot', 'The decay of external web URLs over time (404s, domain expiry, paywalls) — prevented by pairing live citations with archive.org / archive.today snapshots.'],
  ['NavDoc (toc.xhtml)', 'The mandatory EPUB 3 HTML5 Navigation Document (<nav epub:type="toc"> and <nav epub:type="landmarks">).'],
  ['NCX (toc.ncx)', 'Legacy EPUB 2 XML Table of Contents; Studio generates it alongside EPUB 3 NavDoc when enableNcx is true for legacy ADE/Kobo/Kindle support.'],
  ['OCF', 'Open Container Format — the strict ZIP packaging rules for EPUB (uncompressed mimetype first, META-INF/container.xml).'],
  ['ONIX for Books 3.0', 'International XML trade metadata standard sent to wholesalers, Ingram, Amazon, Apple, and libraries.'],
  ['OPF (content.opf)', 'Open Packaging Format XML declaring book metadata, full file manifest, spine reading order, and guide/landmarks.'],
  ['Orphan / Widow', 'Orphan: first line of a paragraph stranded at page bottom. Widow: last line stranded at top of next page (controlled with CSS orphans/widows: 2).'],
  ['PDFium', 'Google’s Apache-2.0 native C++ PDF rendering engine embedded compressed inside Studio and called via pure-Go LazyDLL (zero PDF.js).'],
  ['Recto / Verso', 'Recto = right-hand (odd-numbered) page of a physical spread; Verso = left-hand (even-numbered) page.'],
  ['Reflowable', 'Text that dynamically wraps to fit any viewport, font size, or e-ink screen — the gold standard for narrative books.'],
  ['Spine', 'The ordered <itemref> reading sequence in content.opf (and the bound back edge of a physical book).'],
  ['TASL Attribution', 'Best-practice Creative Commons credit formula: Title, Author, Source URL (+ archive link), and Licence URL.'],
  ['Vortaro', 'Esperanto for “dictionary” (vort = word + -ar- = collection + -o = noun).'],
];

const TROUBLESHOOT_ROWS = [
  ['EPUBCheck fails with RSC-005 on &nbsp; or &mdash;', 'EPUB 3 XHTML forbids HTML4 named entities without a DTD.', 'Run Studio Early Pre-Flight (F8 jumps to exact Ln, Col). Replace with UTF-8 characters (—, “, ”) or numeric &#160;.'],
  ['Image shows in Windows Previewer, fails EPUBCheck (RSC-007)', 'Windows NTFS is case-insensitive, but ZIP/EPUB paths are strictly case-sensitive.', 'Watch Studio’s PRE-LINK-001 error — it checks actual disk casing via os.ReadDir and reports the exact case mismatch before build!'],
  ['External citation flagged by PRE-LINK-004 (Link Rot)', 'A live http(s):// link has no nearby archive.org or archive.today snapshot.', 'Save the page at web.archive.org/save or archive.today and add the archived URL beside the link (or disable PRE-LINK-004 in ⚙ Rulelist for fiction).'],
  ['Chapter looks crisp in XHTML Previewer, washed out on Kindle', 'Low-contrast pastel colours or faint borders disappear on 16-level greyscale e-ink.', 'Switch both XHTML Previewer and EPUB Reader to Kindle Paperwhite (E-Ink Mono) to verify contrast early.'],
  ['Image renders with bizarre colours in EPUB', 'Image was exported from Photoshop/Affinity/InDesign in CMYK instead of sRGB.', 'Always export EPUB covers & interior images in RGB (sRGB) PNG/JPEG; reserve CMYK strictly for print PDFs.'],
  ['Tesseract OCR not detected on Windows', 'Tesseract binary isn’t installed or on PATH yet.', 'Windows 10/11 Built-in OCR (WinRT) works automatically with zero install! For Esperanto/Ancient Greek, run: winget install UB-Mannheim.TesseractOCR.'],
  ['Moving or renaming an EPUB/PDF might lose notes?', 'Path-only databases break when files move.', 'Studio indexes exact path, filename, SHA-256, and MD5 in SQLite so annotations & Studio Notes follow your books automatically.'],
  ['Need to move entire Studio setup to a new computer', 'Copying a live WAL SQLite file manually can miss journal frames.', 'Use Studio → Backup Studio Database… (WAL-checkpointed VACUUM INTO), then Restore or Smart Merge on the new PC — or enable Portable Mode!'],
];

function renderSectionBody(secId) {
  switch (secId) {
    case 'overview':
      return `
        <div class="help-hero">
          <div class="mini-card-head">
            <h2 style="margin:0">01 · Welcome to Ebookbuild Studio</h2>
            <span class="lib-val-pill clean">100% Offline · Pure Go + SQLite · Zero Telemetry</span>
          </div>
          <p class="help-p">Ebookbuild Studio is an all-in-one desktop IDE, EPUB/PDF/CBZ/XPS reader, library, OCR workbench, Esperanto &amp; multilingual dictionary, and micropublisher CRM crafted for traditional and independent houses alike (such as <strong>Motley Press</strong>, <strong>Oxford eBooks</strong>, and literary/academic publishers). Everything lives in one fast native binary and one portable SQLite database (<code>studio.db</code>), supporting both modern <strong>EPUB 3.3</strong> and battle-tested <strong>EPUB 2.0.1</strong> seamlessly.</p>
          <div class="help-quick-grid">
            <button type="button" class="btn" data-help-act="library">📚 Open Library</button>
            <button type="button" class="btn" data-help-act="rulelist">⚙ Pre-Flight Rulelist</button>
            <button type="button" class="btn" data-help-act="dict">★ Esperanto Vortaro</button>
            <button type="button" class="btn" data-help-act="charmap">Ω Character Map</button>
            <button type="button" class="btn" data-help-act="onix">📦 ONIX 3.0 Studio</button>
            <button type="button" class="btn" data-help-act="scan">📷 Scan &amp; OCR</button>
            <button type="button" class="btn" data-help-act="cssref">🎨 CSS Reference</button>
            <button type="button" class="btn" data-help-act="pdftools">📄 PDF Toolkit</button>
          </div>
        </div>

        <div class="mini-card help-card">
          <h3>End-to-End 6-Step Book Production Pipeline</h3>
          <ol class="help-list">
            <li><strong>Acquire or Import</strong> — Start from a new book template (<code>File → New Book Project…</code>), import <code>.docx</code> / <code>.md</code> / <code>.rtf</code> / <code>.pdf</code> / <code>.tex</code>, or digitise a physical print book via <strong>Scan &amp; OCR</strong>.</li>
            <li><strong>Author &amp; Style with Live Proofing</strong> — Write in Markdown or clean XHTML with automatic side-by-side preview (5×8″ print page, 6″ Kindle Paperwhite monochrome e-ink, phone, iPad), Motley Press auto-indent, CSS IntelliSense, and Smart Quotes cleanup.</li>
            <li><strong>Catch Errors Early (Before EPUBCheck)</strong> — Resolve red/amber/blue diagnostics live via the top Pre-Flight strip, clickable gutter dots, and <code>F8</code> (jumps to exact <strong>Line &amp; Column</strong>), including unarchived external citations (link rot).</li>
            <li><strong>Compile &amp; Fingerprint</strong> — Press <code>Ctrl+Shift+B</code> to build standards-compliant EPUB 2.0.1 or EPUB 3.3 packages with Nav/NCX, OPF Dewey Decimal (DDC), ARC checksums (MD5 / SHA-256 / SHA-512), and W3C EPUBCheck / Go validation.</li>
            <li><strong>Proof Like a Reader</strong> — Inspect the compiled book in Studio’s <strong>EPUB Reader</strong> (crisp 200%–300% zoom, Paperwhite E-Ink, OpenType toggles, TTS, ♿ NVDA Accessibility Audit, SQLite highlights &amp; revision notes).</li>
            <li><strong>Catalogue, Distribute &amp; Back Up</strong> — Export trade-ready <strong>ONIX 3.0 XML</strong>, manage ISBNs/font licences/CRM tasks, and take clean <code>VACUUM INTO</code> SQLite backups.</li>
          </ol>
        </div>

        <div class="mini-card help-card">
          <h3>Three Guided Walkthroughs</h3>
          <div class="help-grid-3">
            <div class="help-step-box">
              <strong>Walkthrough A · Raw Manuscript → EPUB 3.3</strong>
              <ol class="help-list">
                <li>Click <code>File → New Book Project…</code> and enter Title, Author, Language (<code>en-GB</code>), and 5×8″ print spec.</li>
                <li>Open <code>File → Import Manuscript…</code> (or draft in <code>.md</code> with live Markdown preview, then <code>Book → Convert Markdown → EPUB 3 XHTML</code>).</li>
                <li>Run <strong>Style Guide Fix</strong> for curly quotes/dashes, clear Pre-Flight red dots (<code>F8</code>), then hit <code>Ctrl+Shift+B</code>.</li>
              </ol>
            </div>
            <div class="help-step-box">
              <strong>Walkthrough B · Physical Book → Digital Edition</strong>
              <ol class="help-list">
                <li>Open the <strong>Scan &amp; OCR</strong> vertical tab.</li>
                <li>Acquire pages at <code>300 DPI</code> JPG/TIFF via Phone Link / USB Webcam or WIA/NAPS2 scanner.</li>
                <li>Run offline OCR (zero-install Windows WinRT OCR or Tesseract), proof side-by-side with Smart Quotes, and click <strong>Save → EPUB 3 XHTML Chapter</strong>.</li>
              </ol>
            </div>
            <div class="help-step-box">
              <strong>Walkthrough C · Pro PDF Packet (Legal / Print)</strong>
              <ol class="help-list">
                <li>Open any PDF in the native <strong>PDFium Studio</strong> tab (zero PDF.js).</li>
                <li>Open the <strong>Pro PDF</strong> drawer: split subsets, reorder/rotate pages, stamp sequential <strong>Bates numbers</strong> (<code>MP-0001</code>), place a transparent PNG <strong>E-Signature</strong>, or redact boxes.</li>
                <li>Run <strong>Print Preflight</strong> and optional <strong>AES-256 Encrypt</strong> before distribution.</li>
              </ol>
            </div>
          </div>
        </div>

        <div class="mini-card help-card">
          <h3>What Ebookbuild Studio Replaces</h3>
          <table class="sql-grid">
            <thead><tr><th>Traditional Software</th><th>Ebookbuild Studio Native Equivalent</th></tr></thead>
            <tbody>
              <tr><td><strong>VS Code / Notepad++ / Sublime / UltraEdit</strong></td><td>Dedicated <code>code-editor.js</code> engine: undo-safe multi-line Tab/Shift+Tab, Ctrl+Shift+K/J, bookmarks, Command Palette, Go RE2 Regex Lab, CSS IntelliSense &amp; 20+ highlighters.</td></tr>
              <tr><td><strong>Adobe Digital Editions / Web Browsers</strong></td><td>Built-in EPUB Reader + Live XHTML/Markdown Previewer with device emulation (6″ E-Ink Paperwhite, 5×8″, iPad), OpenType toggles &amp; NVDA Accessibility Audit.</td></tr>
              <tr><td><strong>Adobe Acrobat DC / iLovePDF / Paperbat / PDFsam</strong></td><td>Native in-process <strong>PDFium</strong> Reader (zero PDF.js) + pure-Go <code>pdfcpu</code> Pro PDF Suite (Split/Subsets, Organizer, Bates Numbering, Visual E-Sign, Redact, AES-256).</td></tr>
              <tr><td><strong>ABBYY FineReader / NAPS2 / FreeOCR</strong></td><td>Scan &amp; OCR tab: Phone Link / USB Webcam capture, WIA/TWAIN/NAPS2/SANE 300 DPI acquisition, zero-install Windows Built-in OCR + Tesseract OCR → EPUB 3 XHTML.</td></tr>
              <tr><td><strong>ONIXEDIT / Excel ISBN Trackers</strong></td><td>ONIX for Books 2.1/3.0 Importer, Multi-Edition Editor, GS1 ISBN-13 validator, Dewey Decimal (DDC) field, and SQLite Micropublisher CRM.</td></tr>
              <tr><td><strong>GitHub Desktop / OneNote</strong></td><td>Built-in Git &amp; Diff SCM tab + OneNote-style SQLite Studio Notes preserved across file moves/renames via path + filename + SHA-256/MD5 checksums.</td></tr>
            </tbody>
          </table>
        </div>
      `;

    case 'anatomy':
      return `
        <div class="mini-card help-card">
          <h3>02 · Inside an EPUB Archive (OCF 3.3 &amp; 2.0.1 Anatomy)</h3>
          <p class="help-p">An <code>.epub</code> file is a strictly ordered ZIP archive governed by the W3C Open Container Format (OCF). Ebookbuild Studio builds every required packaging file automatically from your project folder and <code>metadata.json</code>:</p>
          ${codeBlock('Standard Ebookbuild Studio Project & EPUB Package Tree', 'text', `my-book/
├── metadata.json            # Book metadata, spine/TOC order, DDC, print trim, checksum flags
├── preflight-rules.json     # (Optional) Per-project overrides for the 27-rule Pre-Flight list
├── mimetype                 # Generated: MUST be 1st ZIP entry, uncompressed (Store), exact ASCII "application/epub+zip"
├── META-INF/
│   └── container.xml        # Generated: points readers to OEBPS/content.opf
└── OEBPS/                   # Container folder (configurable in metadata.json)
    ├── content.opf          # Generated: Dublin Core metadata, full <manifest>, <spine>, <guide>
    ├── toc.xhtml            # Generated: EPUB 3 Navigation Document (TOC + Landmarks)
    ├── toc.ncx              # Generated: Legacy EPUB 2 NCX for older e-readers
    ├── title.xhtml          # Title page (required by retail distributors)
    ├── copyright.xhtml      # Copyright / indicia page
    ├── chapter1.xhtml       # Narrative chapters (strict XHTML5 or XHTML 1.1, UTF-8)
    ├── styles/book.css      # External house stylesheet
    ├── images/cover.jpg     # Cover art & interior illustrations (RGB)
    └── fonts/               # Embedded SIL OFL / licensed .otf / .ttf / .woff2 fonts`)}
        </div>

        <div class="mini-card help-card">
          <h3>“Valid” vs. “Publishable” — The Distributor Reality Check</h3>
          ${callout('warn', 'Passing EPUBCheck is necessary, NOT sufficient for retail acceptance!', 'An EPUB can pass validation with zero errors and STILL be rejected by Apple Books, Amazon KDP, Lulu, or Ingram if distributor-specific publishing rules are ignored.')}
          <ul class="help-list">
            <li><strong>UTF-8 Without BOM &amp; Lowercase Tags</strong>: Always save XHTML as clean UTF-8, keep all element/attribute names strictly lowercase, and close every void tag (<code>&lt;br /&gt;</code>, <code>&lt;hr /&gt;</code>, <code>&lt;img ... /&gt;</code>).</li>
            <li><strong>Title-Case Discipline</strong>: Apple Books rejects books whose title metadata or headings violate grammatical title casing (or use ALL CAPS inappropriately).</li>
            <li><strong>Matching <code>&lt;title&gt;</code> &amp; <code>&lt;h1&gt;</code></strong>: Make sure every chapter’s <code>&lt;head&gt;&lt;title&gt;</code> matches its opening <code>&lt;h1&gt;</code> heading, and keep chapter titles inside genuine <code>&lt;h1&gt;</code> elements.</li>
            <li><strong>Essential Front &amp; Back Matter</strong>: Include dedicated <code>cover.xhtml</code>, <code>title.xhtml</code>, <code>copyright.xhtml</code>, navigable <code>toc.xhtml</code>, and optionally an author bio, illustration credits/colophon, or back-cover page.</li>
            <li><strong>Semantic Inline Formatting</strong>: Prefer semantic <code>&lt;em&gt;</code> / <code>&lt;i&gt;</code> and <code>&lt;strong&gt;</code> / <code>&lt;b&gt;</code> over fragile CSS-variable <code>&lt;span&gt;</code> wrappers that older Kindle renderers strip.</li>
          </ul>
        </div>

        <div class="mini-card help-card">
          <h3>Subtle Legacy Support: Dual EPUB 2.0.1 &amp; EPUB 3.3 Craftsmanship</h3>
          ${callout('best', 'Graceful Backwards Compatibility for Literary & Academic Houses', 'Many readers, libraries, and specialist houses (like <strong>Oxford eBooks</strong>) still serve older Adobe Digital Editions (RMSDK), Sony Reader, legacy Kobo, and early Kindle hardware alongside modern Apple Books and KDP apps. Studio supports both worlds effortlessly without cluttering your workflow:')}
          <ul class="help-list">
            <li><strong>Hybrid EPUB 3.3 + Legacy NCX/Guide</strong>: Keep <code>"enableNcx": true</code> and <code>"enableGuide": true</code> in <code>metadata.json</code> so your EPUB 3.3 package includes both modern <code>toc.xhtml</code> landmarks AND legacy <code>toc.ncx</code> / OPF <code>&lt;guide&gt;</code> navigation.</li>
            <li><strong>First-Class EPUB 2.0.1 Mode</strong>: Set <code>"epubVersion": "2.0.1"</code> in <code>metadata.json</code> for pure XHTML 1.1 / OPF 2.0.1 backlist editions — Studio’s Pre-Flight engine automatically adapts (accepting XHTML 1.1 DOCTYPEs, skipping EPUB-3-only <code>epub:type</code> notices, and flagging EPUB-2 hazards like WebP images).</li>
            <li><strong>Legacy-Safe Book CSS (RMSDK &amp; Older Kindle)</strong>: Keep narrative prose CSS grounded in reliable CSS 2.1 properties (<code>margin</code>, <code>text-indent</code>, <code>page-break-after: avoid</code>, standard <code>&lt;em&gt;</code>/<code>&lt;strong&gt;</code>). Avoid relying on CSS Grid, Flexbox, or CSS variables (<code>var(--...)</code>) for essential book layout, as older ADE/RMSDK engines silently ignore them.</li>
          </ul>
        </div>

        <div class="mini-card help-card">
          <h3>Copyable Templates: <code>metadata.json</code>, EPUB 3.3 XHTML5 &amp; EPUB 2.0.1 XHTML 1.1</h3>
          ${codeBlock('metadata.json (EPUB 3.3 + Legacy NCX/Guide + Dewey DDC + 5×8″ Print + ARC Checksums)', 'json', SAMPLE_METADATA_JSON)}
          ${codeBlock('Motley Press EPUB 3.3 Chapter Template (Strict XHTML5 + Accessibility Landmarks)', 'xhtml', SAMPLE_MOTLEY_XHTML)}
          ${codeBlock('Legacy-Compatible EPUB 2.0.1 Chapter Template (XHTML 1.1 — ADE / RMSDK / Older Kindles)', 'xhtml', SAMPLE_EPUB2_XHTML)}
        </div>
      `;

    case 'craft':
      return `
        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">03 · 💧 “Content Is Like Water” — Reflowable Craft</h3>
            <span class="lib-val-pill clean">Reflowable First</span>
          </div>
          <p class="help-p">Print pages are rigid containers; e-books are liquid. The same chapter must read gracefully on a 390 px phone, a 6″ 16-greyscale Kindle Paperwhite, an 11″ iPad Pro, a 5×8″ trade paperback proof, and an NVDA screen reader speaking aloud.</p>
          ${callout('best', 'Graceful Degradation vs. Progressive Enhancement (W3C)', 'Build an indestructible semantic core first (clean <code>&lt;h1&gt;</code>–<code>&lt;h3&gt;</code>, <code>&lt;p&gt;</code>, <code>&lt;blockquote&gt;</code>, <code>&lt;figure&gt;</code>, relative <code>em</code> spacing). Then layer EPUB 3 landmarks, OpenType ligatures/oldstyle figures, and refined typography cleanly so older readers degrade without breaking.')}
          <ul class="help-list">
            <li><strong>Never Fight the Reader</strong>: Do not lock body font size in <code>px</code>, do not use <code>position: fixed</code>, and do not hardcode black text on white backgrounds that break Night Mode.</li>
            <li><strong>Never Use Spacer Paragraphs</strong>: Replace empty <code>&lt;p&gt;&lt;/p&gt;</code> or <code>&lt;p&gt;&amp;#160;&lt;/p&gt;</code> hacks with clean CSS margin classes (Studio’s <code>PRE-INFO-001</code> rule flags these automatically).</li>
          </ul>
        </div>

        <div class="mini-card help-card">
          <h3>Baldur Bjarnason’s E-Book Craft Principles</h3>
          <p class="mini-card-sub" style="margin-bottom:8px">Distilled from <em>The End of Ebook Development</em>, <em>The Web and Ebooks Have Little in Common</em>, and <em>Aftermath</em> (archived in <code>source/</code>)</p>
          <ol class="help-list">
            <li><strong>Strict XML Means Zero Tolerance for Hand-Editing Slip-Ups</strong>: Web browsers hide broken HTML behind massive error-recovery parsers. E-readers parse XHTML as strict XML — one stray <code>&amp;</code> or unclosed tag can fail the entire spine document. That is why Studio catches XML &amp; entity errors live by exact Line and Column.</li>
            <li><strong>Decouple Writing from Production Tag-Goo</strong>: Writing in Word and “converting” afterwards with ad-hoc regexes or InDesign div-soup creates expensive QA loops. Maintain tested house CSS themes (like Penguin’s iconic series grids), draft in clean Markdown or structured XHTML templates, and compile with one click.</li>
            <li><strong>Preview in Final Form <em>While</em> Writing</strong>: Previewing live at 6″ e-ink or 5×8″ print scale during drafting catches bloated blockquotes, deep heading nesting, and awkward image breaks immediately rather than weeks later.</li>
            <li><strong>The 4-Tier Tooling Maturity Ladder</strong>: (1) Reliable one-button export for standard books → (2) Reusable publisher themes → (3) Capable multi-platform craft tools like Ebookbuild Studio → (4) Standards-first developers focused on reusable systems instead of firefighting vendor quirks.</li>
            <li><strong>Expert Readers vs. Casual Readers &amp; Ecosystem Health</strong>: Avid book-lovers value open, portable libraries they genuinely own across devices; proprietary single-vendor lock-in harms both publishers and the open tooling ecosystem.</li>
          </ol>
        </div>

        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">🔓 Non-Oppressive, DRM-Free Publishing</h3>
            <span class="lib-val-pill muted">source/ebooks.pdf · Defective by Design</span>
          </div>
          <p class="help-p">In <em>The Danger of Ebooks</em>, Richard Stallman contrasts traditional printed book freedoms (buy anonymously, genuinely own, lend/sell, keep permanently without surveillance or remote deletion) with locked-down DRM stores — underscored by Amazon’s 2009 remote deletion of George Orwell’s <em>1984</em> from customers’ Kindles and Microsoft’s 2019 e-book store shutdown.</p>
          ${callout('note', 'Why Studio Champions DRM-Free EPUB 3.3 + ARC Checksums', 'Ebookbuild Studio produces clean, DRM-free EPUB 2.0.1 &amp; 3.3 files with cryptographic MD5/SHA-256/SHA-512 ARC fingerprints, zero telemetry, and a 100% offline SQLite library you own forever.')}
        </div>
      `;

    case 'authoring':
      return `
        <div class="mini-card help-card">
          <h3>04 · Dial-1 Code Editor &amp; Motley Press Indentation</h3>
          <p class="help-p">Studio’s dedicated <code>code-editor.js</code> engine brings VS Code, Notepad++, Sublime Text, and UltraEdit ergonomics directly into an e-book IDE — with full native Undo/Redo safety:</p>
          <ul class="help-list">
            <li><strong>Smart Motley Press Auto-Indent</strong>: Pressing <code>Enter</code> places root tags (<code>&lt;html&gt;</code>, <code>&lt;head&gt;</code>, <code>&lt;body&gt;</code>, <code>&lt;!DOCTYPE</code>, <code>&lt;?xml</code>) at <code>0</code> indent, standard children at <code>1</code> indent, and continuation <code>&lt;p&gt;</code> / nested container children at <code>2+</code> indents (plus blank-line reset and <code>&lt;tag&gt;|&lt;/tag&gt;</code> auto-split).</li>
            <li><strong>Tabs vs. Spaces &amp; Zero-Drift Whitespace</strong>: Click <code>Tabs: 4</code> / <code>Spaces: 4</code> in the status bar to switch; toggle visible greyed-out tab arrows (<code>→</code>) and space dots (<code>·</code>) in <code>All</code>, <code>Indentation &amp; Trailing</code>, or <code>Off</code> mode, alongside vertical indent guides.</li>
            <li><strong>CSS <code>.class</code> &amp; <code>#id</code> IntelliSense</strong>: Indexes every <code>.css</code> file in your project, underlines undefined XHTML classes/IDs in wavy red, shows the live CSS rule definition in the breadcrumb bar with jump-to-line, and offers <code>Ctrl+Space</code> autocomplete.</li>
            <li><strong>Line Ops, Bookmarks &amp; Live Markdown Preview</strong>: Sort lines, deduplicate, trim trailing whitespace, convert <code>LF</code>/<code>CRLF</code>, drop clickable gutter bookmarks (<code>Ctrl+F2</code>/<code>F2</code>), and open any <code>.md</code> file for immediate side-by-side GFM Markdown preview (tables, task lists, local image inlining, and one-click Markdown → EPUB 3 XHTML conversion).</li>
          </ul>
        </div>

        <div class="mini-card help-card">
          <h3>Copyable Reflowable EPUB 2.0.1 &amp; 3.3 House CSS Template</h3>
          ${codeBlock('OEBPS/styles/book.css — Clean, Dark-Mode, Legacy-ADE & E-Ink Safe House Stylesheet', 'css', SAMPLE_HOUSE_CSS)}
          ${callout('tip', 'Typography Linter & Auto-Fixer', 'In Settings (or Style menu), choose Curly vs Straight quotes and optional space before ellipsis, then run <strong>Lint Active File</strong> or <strong>Auto-Fix Typography</strong> — it safely converts straight quotes (<code>“ ” ‘ ’</code>), primes (<code>′ ″</code>), em dashes (<code>—</code>), and ellipses (<code>…</code>) while leaving XML tags and attribute quotes untouched!')}
        </div>
      `;

    case 'preflight':
      return `
        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">05 · Two-Stage Validation: Early Pre-Flight → EPUBCheck</h3>
            <button type="button" class="small-btn" data-help-act="rulelist">⚙ Open Separate Rulelist Manager</button>
          </div>
          <p class="help-p">Instead of waiting until after packaging to discover dozens of EPUBCheck errors, Studio runs a <strong>separate 27-rule Pre-Flight engine</strong> continuously in &lt;2 ms while you write, save, or open a project — completely decoupled from the OCF/OPF validator and W3C EPUBCheck.</p>
          <ul class="help-list">
            <li><strong>Transparent Line &amp; Column Pinpointing</strong>: Every XHTML, XML, CSS, and JSON finding records exact 1-based <code>Line</code>, <code>Column</code>, <code>EndColumn</code>, and the offending source line snippet.</li>
            <li><strong>3 Visual Surfaces at Once</strong>: (1) Live top-of-editor <strong>Pre-Flight Strip</strong> with <code>↑</code>/<code>↓</code> (<code>F8</code>/<code>Shift+F8</code>) jump; (2) Clickable red/amber/blue <strong>Gutter Dots</strong> with hover tooltips; (3) Filterable <strong>Problems Panel</strong> (<code>All</code> / <code>Errors</code> / <code>Warnings</code> / <code>Info</code>) with highlighted-column code snippets and actionable Fix Tips.</li>
            <li><strong>Per-Project Customisation</strong>: Open <strong>⚙ Rulelist</strong> to toggle individual rules, promote Warnings/Info → Errors (e.g. making missing <code>alt</code> or unarchived external links mandatory for non-fiction), or click <strong>Export preflight-rules.json</strong> to commit project-specific rules in Git.</li>
          </ul>
          ${codeBlock('preflight-rules.json — Optional Per-Project Rulelist Override', 'json', SAMPLE_PREFLIGHT_JSON)}
        </div>

        <div class="mini-card help-card">
          <h3>Top 14 Pre-Flight &amp; EPUBCheck Checks Caught Early</h3>
          <table class="sql-grid">
            <thead><tr><th>Rule → EPUBCheck</th><th>Sev</th><th>What It Flags Early</th><th>How to Fix</th></tr></thead>
            <tbody>
              ${TOP_EPUBCHECK_CODES.map(([code, sev, what, fix]) => `
                <tr>
                  <td><code>${escapeHTML(code)}</code></td>
                  <td><span class="diag-sev ${sev.toLowerCase()}">${escapeHTML(sev)}</span></td>
                  <td>${escapeHTML(what)}</td>
                  <td>${escapeHTML(fix)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
          ${callout('tip', 'Optional External W3C EPUBCheck Integration', 'Click <strong>✓ Run W3C EPUBCheck</strong> in Problems or Build to invoke local <code>epubcheck</code> on your <code>PATH</code> or <code>epubcheck.jar</code> (set <code>EPUBCHECK_JAR</code> or place it in <code>C:\\epubcheck\\epubcheck.jar</code>). If Java/EPUBCheck is not installed, Studio runs its native Go OCF/OPF validator automatically.')}
        </div>
      `;

    case 'readers':
      return `
        <div class="mini-card help-card">
          <h3>06 · EPUB Reader, Crisp Zoom &amp; Kindle Paperwhite E-Ink</h3>
          <ul class="help-list">
            <li><strong>1-Page &amp; 2-Page Book Spreads</strong>: Switch smoothly between 1-page and 2-page spread layouts, with toggleable 3D <strong>Page Turn</strong> or clean <strong>Slide</strong> animation, nested collapsible Contents, and EPUB 3 Landmarks.</li>
            <li><strong>Crisp Vector Zoom (50%–300%) + Horizontal Scrolling</strong>: Uses native vector CSS zoom with exact unzoomed column pagination math — text stays razor-sharp at 200%+ and pans cleanly both horizontally and vertically.</li>
            <li><strong>Kindle Paperwhite (E-Ink Monochrome) Mode</strong>: Available in <strong>both</strong> the EPUB Reader and live XHTML Previewer (<code>#EAE8E1</code> matte backdrop, <code>#141414</code> ink, <code>grayscale(100%) contrast(1.12)</code>) so you can proof greyscale contrast before uploading to KDP.</li>
            <li><strong>Live OpenType Feature Toggles</strong>: Toggle <code>Liga</code> (ligatures), <code>SmCp</code> (small caps), <code>Oldstyle</code> (medieval figures), <code>Lining</code>, and <code>Tabular</code> numerals live while reading.</li>
            <li><strong>Persistent Cross-Path SQLite Annotations &amp; TTS</strong>: Highlight in 4 colours, attach revision notes, look up words (including Esperanto compounds!), and listen via offline Read Aloud (TTS). Annotations match by path, filename, SHA-256, and MD5 so moving or rebuilding a book never loses your notes.</li>
          </ul>
        </div>

        <div class="mini-card help-card">
          <h3>♿ Accessibility &amp; NVDA Screen Reader Proofing (WCAG / EAA)</h3>
          <p class="help-p">Under the European Accessibility Act (EAA) and EPUB Accessibility 1.1, trade e-books increasingly require clean semantic accessibility. Open the <strong><code>♿ A11y</code></strong> drawer inside Studio’s EPUB Reader to audit every chapter live:</p>
          <ol class="help-list">
            <li><strong>Image Descriptions</strong>: Flags every <code>&lt;img&gt;</code> lacking an <code>alt</code> attribute. Use meaningful descriptions for informative graphics and <code>alt=""</code> for purely decorative flourishes.</li>
            <li><strong>Heading Hierarchy</strong>: Ensures logical outline flow (<code>h1 → h2 → h3</code>) with zero skipped levels or empty headings (NVDA users navigate chapters using the <code>H</code> key!).</li>
            <li><strong>Language Declarations</strong>: Confirms <code>xml:lang</code> and <code>lang</code> on <code>&lt;html&gt;</code> so NVDA switches speech synthesisers automatically on multilingual quotes.</li>
            <li><strong>Document Titles, Links &amp; Landmarks</strong>: Checks non-empty <code>&lt;title&gt;</code>, empty/ambiguous links, and <code>epub:type</code> + ARIA <code>role="doc-chapter"</code> landmarks, plus renders a linear <strong>NVDA Reading-Order Preview</strong>.</li>
          </ol>
          ${callout('note', '5×8″ Print Page Estimates', 'Studio’s status bar estimates physical page count automatically from your book’s total word count and trim size (default 5×8″ trade paperback at 11/12 pt body text). Adjust trim dimensions anytime in the Metadata sidebar.')}
        </div>
      `;

    case 'languages':
      return `
        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">07 · World Writing Systems &amp; Multilingual Typesetting</h3>
            <button type="button" class="small-btn" data-help-act="charmap">Ω Open Character Map &amp; Hyperglot</button>
          </div>
          <p class="help-p">Always verify a font’s real SFNT <code>cmap</code> glyph coverage before embedding it in a multilingual EPUB. Open Studio’s <strong>Unicode Character Map</strong> (official Unicode Blocks default with bundled <strong>Literata</strong> serif previews) and switch to <strong>By Language / Hyperglot Support</strong> to test bundled fonts or any local <code>.ttf</code>/<code>.otf</code>/<code>.woff</code> across 28 languages.</p>
          <table class="sql-grid">
            <thead><tr><th>Writing System</th><th>BCP-47 &amp; Direction</th><th>Typesetting, Orthography &amp; Font Details</th></tr></thead>
            <tbody>
              <tr><td><strong>Latin &amp; Extended</strong></td><td><code>en-GB</code>, <code>en-US</code>, <code>eo</code>, <code>fr</code>, <code>de</code>, <code>es</code>, <code>it</code> (LTR)</td><td>Check diacritics (Esperanto <code>ĉ ĝ ĥ ĵ ŝ ŭ</code>, French guillemets <code>« »</code>, German <code>ß</code>), curly quotes, primes (<code>′ ″</code>), and italic loan-word spans (<code>&lt;em xml:lang="fr"&gt;</code>).</td></tr>
              <tr><td><strong>Greek (Monotonic &amp; Polytonic / Koine)</strong></td><td><code>el</code> (Modern) / <code>grc</code> (Ancient &amp; Koine)</td><td>Modern Greek uses single acute accents (monotonic). Classical &amp; Biblical Koine Greek requires full Polytonic breathings, circumflexes, and iota subscripts in <strong>Greek Extended</strong> (<code>U+1F00–U+1FFF</code>) — test fonts carefully!</td></tr>
              <tr><td><strong>Cyrillic (Modern &amp; Pre-1918 Liturgical)</strong></td><td><code>ru</code>, <code>sr</code>, <code>bg</code>, <code>uk</code>, <code>cu</code></td><td>Watch regional italic forms via OpenType <code>locl</code> (Serbian &amp; Bulgarian cursive shapes differ from Russian) and pre-1918 liturgical letters still used by Orthodox presses: <code>ѣ</code> (yat), <code>і</code> (decimal i), <code>ѳ</code> (fita), <code>ѵ</code> (izhitsa).</td></tr>
              <tr><td><strong>Hebrew</strong></td><td><code>xml:lang="he" dir="rtl"</code></td><td>Always use HTML <code>dir="rtl"</code> (never CSS <code>direction</code>). Pay attention to <em>Yod</em> (<code>י</code>, visually resembling an apostrophe and the calligraphic seed of Hebrew letterforms), <em>niqqud</em> vowel points, and cantillation marks (<em>te’amim</em>).</td></tr>
              <tr><td><strong>Arabic</strong></td><td><code>xml:lang="ar" dir="rtl"</code></td><td>Understand major calligraphic hands (<em>Naskh</em> for legible book prose vs <em>Kufic</em> for geometric headings/display), <em>Kashida</em> (<code>ـ</code>, tatweel) horizontal justification elongation, 3-consonant trilateral roots (e.g. <em>k-t-b</em> = writing/book), and Eastern (<code>٠١٢٣٤٥٦٧٨٩</code>) vs Western Arabic numerals.</td></tr>
              <tr><td><strong>CJKV (Chinese, Japanese, Korean, Vietnamese)</strong></td><td><code>zh-Hans</code>, <code>zh-Hant</code>, <code>ja</code>, <code>ko</code>, <code>vi</code></td><td>Tag exact regional locale so unified Hanzi / Kanji / Hanja codepoints render proper regional glyph shapes alongside Japanese <em>Hiragana</em> &amp; <em>Katakana</em> and Korean <em>Hangul</em>.</td></tr>
            </tbody>
          </table>
          ${codeBlock('Proper Inline RTL Hebrew & Arabic Markup in an LTR EPUB Chapter', 'xhtml', SAMPLE_RTL_XHTML)}
        </div>

        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">★ Esperanto — Complete Introduction, 16 Rules &amp; Core Word List</h3>
            <button type="button" class="small-btn" data-help-act="dict">★ Open Esperanto Vortaro &amp; Predictor</button>
          </div>
          <p class="help-p">Published in Warsaw in 1887 by ophthalmologist <strong>L. L. Zamenhof</strong> under the pseudonym <em>Doktoro Esperanto</em> (“One Who Hopes”, symbolised by <em>La Verda Stelo</em> ★), Esperanto is the world’s most widely spoken constructed international auxiliary language. Built on a strictly phonetic 28-letter alphabet, regular grammar with zero irregular verbs, and productive agglutinative word-building, it has grown over more than a century into a rich living literary language.</p>

          <h4 style="margin:12px 0 6px;font-size:12.5px;color:var(--accent)">The 16 Fundamental Rules (Fundamento de Esperanto, 1887 / 1905)</h4>
          <table class="sql-grid">
            <thead><tr><th style="width:160px">Rule</th><th>Summary</th></tr></thead>
            <tbody>
              <tr><td><strong>1. Article</strong></td><td>One invariable definite article: <code>la</code> (no gender, plural, or case changes). No indefinite article.</td></tr>
              <tr><td><strong>2. Nouns</strong></td><td>All nouns end in <code>-o</code>; plural adds <code>-j</code> (<code>-oj</code>); accusative (direct object) adds <code>-n</code> (<code>-on</code>, <code>-ojn</code>).</td></tr>
              <tr><td><strong>3. Adjectives</strong></td><td>End in <code>-a</code> and agree with their noun in number and case (<code>bona libro</code>, <code>bonajn librojn</code>).</td></tr>
              <tr><td><strong>4. Numerals</strong></td><td><code>unu, du, tri, kvar, kvin, ses, sep, ok, naŭ, dek, cent, mil</code>. Ordinals add <code>-a</code> (<code>unua</code>); multiples <code>-obl-</code>; fractions <code>-on-</code>.</td></tr>
              <tr><td><strong>5. Pronouns</strong></td><td><code>mi, vi, li, ŝi, ĝi, si, ni, ili, oni</code>. Possessives add <code>-a</code> (<code>mia, via</code>); accusative adds <code>-n</code> (<code>min</code>).</td></tr>
              <tr><td><strong>6. Verbs</strong></td><td>Never change for person or number: <code>-i</code> (infinitive), <code>-as</code> (present), <code>-is</code> (past), <code>-os</code> (future), <code>-us</code> (conditional), <code>-u</code> (imperative). Participles: <code>-ant/-int/-ont</code> (active), <code>-at/-it/-ot</code> (passive).</td></tr>
              <tr><td><strong>7. Adverbs</strong></td><td>Derived adverbs end in <code>-e</code> (<code>bone</code> = well, <code>rapide</code> = quickly).</td></tr>
              <tr><td><strong>8. Prepositions</strong></td><td>All prepositions govern the nominative (<code>al la domo</code>), unless showing motion toward (<code>-n</code>).</td></tr>
              <tr><td><strong>9. Phonetics</strong></td><td>Strictly phonetic: every letter has one sound across 28 letters including <code>ĉ, ĝ, ĥ, ĵ, ŝ, ŭ</code>.</td></tr>
              <tr><td><strong>10. Stress</strong></td><td>Word stress <em>always</em> falls on the second-to-last (penultimate) syllable (<code>li-BRO</code>, <code>es-pe-RAN-to</code>, <code>po-mar-BA-ro</code>).</td></tr>
              <tr><td><strong>11. Compounds</strong></td><td>Words combine directly with the main (head) root last (<code>pom-arb-ar-o</code> = apple orchard, <code>vapor-ŝip-o</code> = steamship).</td></tr>
              <tr><td><strong>12. Negation</strong></td><td>Only one negative per clause (<code>mi nenion vidis</code> = I saw nothing).</td></tr>
              <tr><td><strong>13. Direction</strong></td><td>Accusative <code>-n</code> expresses motion toward a destination (<code>iri hejmen</code> = to go home).</td></tr>
              <tr><td><strong>14. Universal “je”</strong></td><td>The preposition <code>je</code> is used whenever no specific preposition fits clearly (<code>je la tria horo</code>).</td></tr>
              <tr><td><strong>15. International Words</strong></td><td>Shared international terms enter directly with Esperanto spelling and endings (<code>tipografio, teatro, biblioteko</code>).</td></tr>
              <tr><td><strong>16. Elision</strong></td><td>In poetry, final noun <code>-o</code> and the <code>-a</code> of <code>la</code> may be elided with an apostrophe (<code>l’ esper’</code>).</td></tr>
            </tbody>
          </table>

          <h4 style="margin:14px 0 6px;font-size:12.5px;color:var(--accent)">Upfront Core Word List (Baza Vortaro &amp; Publishing Terms)</h4>
          <table class="sql-grid">
            <thead><tr><th>Esperanto</th><th>English</th><th>Esperanto</th><th>English</th></tr></thead>
            <tbody>
              <tr><td><code>saluton</code> / <code>dankon</code> / <code>bonvolu</code></td><td>hello / thank you / please</td><td><code>libro</code> / <code>paĝo</code> / <code>ĉapitro</code></td><td>book / page / chapter</td></tr>
              <tr><td><code>jes</code> / <code>ne</code> / <code>kaj</code> / <code>sed</code></td><td>yes / no / and / but</td><td><code>vortaro</code> / <code>litero</code> / <code>frazo</code></td><td>dictionary / letter / sentence</td></tr>
              <tr><td><code>homo</code> / <code>amiko</code> / <code>samideano</code></td><td>person / friend / fellow thinker</td><td><code>verkisto</code> / <code>tradukisto</code> / <code>leganto</code></td><td>author / translator / reader</td></tr>
              <tr><td><code>domo</code> / <code>hejmo</code> / <code>ĉambro</code></td><td>house / home / room</td><td><code>eldonejo</code> / <code>librovendejo</code></td><td>publishing house / bookshop</td></tr>
              <tr><td><code>akvo</code> / <code>pano</code> / <code>pomo</code></td><td>water / bread / apple</td><td><code>pomarbo</code> / <code>pomarbaro</code></td><td>apple tree / apple orchard</td></tr>
              <tr><td><code>suno</code> / <code>luno</code> / <code>stelo</code></td><td>sun / moon / star</td><td><code>malsanulejo</code> / <code>lernejo</code></td><td>hospital / school</td></tr>
              <tr><td><code>mondo</code> / <code>paco</code> / <code>espero</code></td><td>world / peace / hope</td><td><code>legi</code> / <code>skribi</code> / <code>eldoni</code></td><td>to read / to write / to publish</td></tr>
              <tr><td><code>bona</code> / <code>malbona</code> / <code>nova</code></td><td>good / bad / new</td><td><code>korekti</code> / <code>presi</code> / <code>tiparo</code></td><td>to proofread / to print / typeface</td></tr>
            </tbody>
          </table>

          <h4 style="margin:14px 0 6px;font-size:12.5px;color:var(--accent)">ASCII Orthography — X-System vs. Fundamento H-System</h4>
          <p class="help-p">When typing without Esperanto diacritics (<code>ĉ ĝ ĥ ĵ ŝ ŭ</code>), two conventions are standard — Studio supports <strong>both</strong> automatically alongside Unicode:</p>
          <table class="sql-grid">
            <thead><tr><th>Unicode Letter</th><th>X-System (Modern Lossless)</th><th>H-System (Fundamento, 1887)</th><th>Example &amp; Predicted Meaning</th></tr></thead>
            <tbody>
              <tr><td><strong>ĉ / Ĉ</strong></td><td><code>cx</code></td><td><code>ch</code></td><td><code>ĉerizarbaro</code> · <code>cxerizarbaro</code> · <code>cherizarbaro</code> → <em>cherry orchard</em></td></tr>
              <tr><td><strong>ĝ / Ĝ</strong></td><td><code>gx</code></td><td><code>gh</code></td><td><code>manĝoĉambro</code> · <code>mangxocxambro</code> · <code>manghochambro</code> → <em>dining room</em></td></tr>
              <tr><td><strong>ĥ / Ĥ</strong></td><td><code>hx</code></td><td><code>hh</code></td><td><code>eĥo</code> · <code>ehxo</code> · <code>ehho</code> → <em>echo</em></td></tr>
              <tr><td><strong>ĵ / Ĵ</strong></td><td><code>jx</code></td><td><code>jh</code></td><td><code>ĵurnalo</code> · <code>jxurnalo</code> · <code>jhurnalo</code> → <em>newspaper / journal</em></td></tr>
              <tr><td><strong>ŝ / Ŝ</strong></td><td><code>sx</code></td><td><code>sh</code></td><td><code>vaporŝipo</code> · <code>vaporsxipo</code> · <code>vaporshipo</code> → <em>steamship</em></td></tr>
              <tr><td><strong>ŭ / Ŭ</strong></td><td><code>ux</code></td><td><code>u</code> (after <code>a</code> / <code>e</code>)</td><td><code>aŭtuno</code> · <code>auxtuno</code> · <code>autuno</code> → <em>autumn</em></td></tr>
            </tbody>
          </table>
          ${callout('best', 'Predictive Agglutinative Analyzer Built Into Studio', 'Select any Esperanto word in the EPUB Reader, PDF Reader, or <strong>★ Esperanto Vortaro &amp; Predictor</strong> — even an unrecognised compound! Studio decomposes prefixes, roots, linking vowels (<code>-o-/-a-/-e-/-i-</code>), suffixes, and endings:<br/>• <code>pomarbaro</code> → <code>pom</code> (apple) + <code>arb</code> (tree) + <code>-ar-</code> (collection) + <code>-o</code> (noun) = <strong>apple orchard</strong><br/>• <code>librovendejo</code> → <code>libr</code> + <code>o</code> + <code>vend</code> + <code>-ej-</code> + <code>-o</code> = <strong>bookshop</strong><br/>• <code>flughaveno</code> → preserves true <code>flug</code> + <code>haven</code> boundary (airport) instead of mangling <code>gh</code> into <code>ĝ</code>!')}
        </div>

        <div class="mini-card help-card">
          <h3>Well-Known Works in Esperanto — Original &amp; Translated</h3>
          <div class="help-grid-3">
            <div class="help-step-box">
              <strong>Original Esperanto Literature</strong>
              <ul class="help-list">
                <li><strong>William Auld</strong> — <em>La Infana Raso</em> (1956, epic poem nominated for the Nobel Prize in Literature)</li>
                <li><strong>Kálmán Kalocsay</strong> — <em>Streĉita Kordo</em> &amp; <em>Parnasa Gvidlibro</em> (Budapest School)</li>
                <li><strong>Julio Baghy</strong> — <em>Viktimoj</em> &amp; <em>Hura!</em></li>
                <li><strong>Raymond Schwartz</strong> — <em>Kiel Akvo de l’ Rivero</em> (1963 classic novel)</li>
                <li><strong>Marjorie Boulton</strong> — <em>Zamenhof: Creator of Esperanto</em>, poetry &amp; short stories</li>
                <li><strong>Claude Piron</strong> — <em>Gerda Malaperis!</em> (beloved learner mystery) &amp; <em>La Bona Lingvo</em></li>
                <li><strong>Sten Johansson</strong> — <em>Dis!</em>, <em>Marina</em>, <em>Skabio</em> (prolific modern novelist &amp; OLE curator)</li>
                <li><strong>Spomenka Štimec</strong> (<em>Ombro sur interna pejzaĝo</em>) &amp; <strong>Trevor Steele</strong> (<em>Sed nur fragmento</em>)</li>
              </ul>
            </div>
            <div class="help-step-box">
              <strong>Landmark Translations into Esperanto</strong>
              <ul class="help-list">
                <li><strong>L. L. Zamenhof</strong> — <em>La Sankta Biblio</em> (Old Testament direct from Hebrew!), Shakespeare’s <em>Hamleto</em>, Gogol’s <em>La Revizoro</em>, Dickens’s <em>La Batalo de l’ Vivo</em>, Andersen’s <em>Fabeloj</em></li>
                <li><strong>William Auld</strong> — J. R. R. Tolkien’s <em>La Mastro de l’ Ringoj</em> (<em>The Lord of the Rings</em>) &amp; <em>La Hobito</em> (with Christopher Gledhill)</li>
                <li><strong>Antoni Grabowski</strong> — Adam Mickiewicz’s <em>Sinjoro Tadeo</em> (<em>Pan Tadeusz</em>)</li>
                <li><strong>Kálmán Kalocsay</strong> — Dante’s <em>Infero</em>, Madách’s <em>La Tragedio de l’ Homo</em>, Baudelaire’s <em>La Floroj de l’ Malbono</em></li>
                <li><strong>World Classics</strong> — <em>La Eta Princo</em> (<em>The Little Prince</em>), <em>Alico en Mirlando</em>, <em>Don Kiĥoto</em>, <em>Krimo kaj Puno</em>, <em>La Kalevala</em></li>
              </ul>
            </div>
          </div>
        </div>

        <div class="mini-card help-card">
          <h3>Esperanto Subculture: <em>Esperantujo</em>, <em>Kongresoj</em>, <em>Vikipedio</em> &amp; Key Websites</h3>
          <ul class="help-list">
            <li><strong><em>Esperantujo</em> (“Esperanto-Land”)</strong>: The borderless global community wherever Esperanto is spoken — complete with native speakers raised in Esperanto-speaking families (<em>denaskuloj</em>), independent record label <strong>Vinilkosmo</strong> (Persone, Dolchamar, Kajto, JoMo, La Perdita Generacio), literary journals (<strong><em>Beletra Almanako</em></strong>, <strong><em>Monato</em></strong>, <strong><em>Libera Folio</em></strong>, <strong><em>La Ondo de Esperanto</em></strong>), and <strong><em>Pasporta Servo</em></strong> (a worldwide hospitality hosting directory for Esperanto travellers).</li>
            <li><strong><em>Kongresoj</em> (International Gatherings)</strong>: Flagship events include the annual <strong>Universala Kongreso (UK)</strong> held continuously since Boulogne-sur-Mer (1905), the youth congress <strong>IJK</strong> (<em>Internacia Junulara Kongreso</em> / TEJO), <strong>JES</strong> (<em>Junulara E-Semajno</em>), <strong>SES</strong> (<em>Somera Esperanto-Studado</em>), <strong>NASK</strong> (North American Summer Courses), and national gatherings like the <strong>Brita Kongreso de Esperanto</strong> — vibrant book fairs and literary launches happen at every UK!</li>
            <li><strong><em>Vikipedio</em> (Esperanto Wikipedia — <code>eo.wikipedia.org</code>)</strong>: With 360,000+ articles, <em>Vikipedio</em> is one of the world’s largest and most active Wikipedias, serving as a vital hub for cross-cultural translation alongside <strong>Vikifontaro</strong> (Esperanto Wikisource, rich with public-domain texts) and <strong>Vikivortaro</strong>.</li>
            <li><strong>Essential Ancillary Websites &amp; Literary Portals</strong>:
              <ul class="help-list" style="margin-top:4px">
                <li><strong>OLE — <em>Originala Literaturo Esperanta</em> (by Sten Johansson)</strong> (<code>esperanto.net/literaturo/</code>): The indispensable online bibliography, author directory, and critical review archive covering original Esperanto novels, novellas, poetry, and drama.</li>
                <li><strong>PMEG</strong> (<code>bertilow.com/pmeg/</code>): Bertilo Wennergren’s authoritative <em>Plena Manlibro de Esperanta Gramatiko</em>.</li>
                <li><strong>PIV / Vortaro.net</strong> (<code>vortaro.net</code>) &amp; <strong>Reta Vortaro</strong> (<code>reta-vortaro.de</code>): Premier comprehensive and multilingual Esperanto dictionaries.</li>
                <li><strong>Tekstaro de Esperanto</strong> (<code>tekstaro.com</code>): Searchable corpus of classic and modern Esperanto literature for verifying natural usage.</li>
                <li><strong>Publishing &amp; Distribution</strong>: Tag Esperanto books with <code>"language": "eo"</code> and <code>xml:lang="eo"</code>. Distribute via <strong>Google Play Books</strong>, <strong>Kobo</strong>, <strong>UEA Retbutiko</strong> (<code>katalogo.uea.org</code>), <strong>Mondial</strong>, <strong>FEL</strong>, and <strong>Project Gutenberg Esperanto</strong> (note that Amazon KDP historically restricts supported storefront languages).</li>
              </ul>
            </li>
          </ul>
        </div>
      `;

    case 'religions':
      return `
        <div class="mini-card help-card">
          <h3>08 · Christianity &amp; Bible 101 for Publishers</h3>
          <p class="help-p">Publishing Christian theology, liturgical editions, devotionals, or scripture-quoting works requires careful attention to textual history, translation copyright, and clean verse typography.</p>
          <ul class="help-list">
            <li><strong>Textual Origins</strong>: The Old Testament rests primarily on the Hebrew <em>Masoretic Text</em> (Leningrad &amp; Aleppo Codices), illuminated by the <em>Dead Sea Scrolls</em> (Qumran) and the ancient Greek <em>Septuagint (LXX)</em>. The New Testament rests on thousands of Koine Greek manuscripts edited in the critical <em>Novum Testamentum Graece</em> (Nestle-Aland / UBS) alongside the traditional <em>Byzantine / Majority Text</em> and <em>Textus Receptus</em>.</li>
            <li><strong>Liturgical &amp; Scripture Typography</strong>: Style chapter/verse numbers cleanly with <code>&lt;sup class="verse-num"&gt;</code> (avoid giant inline brackets), render the Hebrew Tetragrammaton translation in genuine CSS small caps (<code>&lt;span class="smcp"&gt;Lord&lt;/span&gt;</code>) rather than crude fake all-caps, and test poetic psalms/stanzas in 6″ Kindle Paperwhite mode so line-wraps indent cleanly with hanging indents.</li>
          </ul>
          <table class="sql-grid" style="margin-top:8px">
            <thead><tr><th>Translation Philosophy</th><th>Approach</th><th>Notable Examples</th><th>Copyright / Licensing Notes</th></tr></thead>
            <tbody>
              <tr><td><strong>1. Formal Equivalence</strong></td><td>Word-for-word fidelity to Hebrew/Greek syntax &amp; vocabulary</td><td>KJV (1611), ASV (1901), NASB, ESV, NKJV, RSV</td><td><strong>ASV 1901</strong> is Public Domain; <strong>ESV / NASB / NKJV</strong> are strictly copyrighted (quote limits apply!).</td></tr>
              <tr><td><strong>2. Optimal Equivalence</strong></td><td>Balances original-language structure with natural target-language cadence</td><td>CSB (Christian Standard Bible), NET Bible</td><td>Copyrighted (NET offers generous open quotation terms with attribution — verify current licence).</td></tr>
              <tr><td><strong>3. Dynamic Equivalence</strong></td><td>Thought-for-thought clarity prioritising natural modern readability</td><td>NIV, NLT, GNT (Good News), WEB (World English Bible)</td><td><strong>WEB</strong> is dedicated to the Public Domain (ideal for open EPUBs!); NIV &amp; NLT are strictly copyrighted.</td></tr>
              <tr><td><strong>4. Paraphrase</strong></td><td>Free contemporary literary retelling of passages</td><td>The Message, The Living Bible, J. B. Phillips</td><td>Strictly copyrighted; never quote extended blocks without written permission.</td></tr>
            </tbody>
          </table>
          ${callout('warn', 'UK Indefinite Crown Copyright — King James Bible (KJV) & Book of Common Prayer (BCP)', 'In the United Kingdom (England, Scotland, Wales, and Northern Ireland), the <strong>King James Bible (Authorised Version, 1611)</strong> and the <strong>Book of Common Prayer (1662)</strong> remain protected under <strong>perpetual Crown Copyright</strong> via Royal Letters Patent (administered by Cambridge University Press / King’s Printer), even though both are Public Domain in the United States. Always check UK rights clearance before publishing KJV/BCP editions into UK storefronts.')}
        </div>

        <div class="mini-card help-card">
          <h3>Judaism &amp; Hebrew Scriptural Literature</h3>
          <ul class="help-list">
            <li><strong>The Tanakh (Hebrew Bible)</strong>: Acronym for its three canonical divisions: <strong>Torah</strong> (The Five Books of Moses — Genesis through Deuteronomy), <strong>Nevi’im</strong> (The Prophets), and <strong>Ketuvim</strong> (The Writings — Psalms, Proverbs, Job, Song of Songs, etc.).</li>
            <li><strong>The Talmud</strong>: The central rabbinic legal and narrative compendium, combining the <strong>Mishnah</strong> (codified Oral Law, c. 200 CE) with the <strong>Gemara</strong> (rabbinic commentary and debate) in two editions: the authoritative <strong>Babylonian Talmud (<em>Bavli</em>)</strong> and the <strong>Jerusalem Talmud (<em>Yerushalmi</em>)</strong>.</li>
            <li><strong>The Zohar</strong>: The foundational mystical commentary of <em>Kabbalah</em> (primarily in Aramaic, published in 13th-century Spain).</li>
            <li><strong>Editorial &amp; Typesetting Respect</strong>: Wrap Hebrew/Aramaic phrases in <code>&lt;span xml:lang="he" dir="rtl"&gt;</code>, verify vowel points (<em>niqqud</em>) and <em>Yod</em> spacing in Hyperglot, and honour house conventions for the Divine Name (e.g. <em>HaShem</em>, <em>Adonai</em>, <em>G-d</em>, or unvocalised <code>יהוה</code> depending on audience). Note that the 1917 JPS Tanakh is public domain in the US, while modern JPS (1985) and ArtScroll/Koren editions are copyrighted.</li>
          </ul>
        </div>

        <div class="mini-card help-card">
          <h3>Islam — The Qur’an, Translations &amp; Hadith Source Hierarchy</h3>
          <ul class="help-list">
            <li><strong>Structure of the Qur’an</strong>: Comprises <strong>114 Surahs</strong> (chapters, revealed in Mecca or Medina) subdivided into <strong>Ayahs</strong> (verses), traditionally also grouped into <strong>30 Juz’</strong> for liturgical recitation. Cite cleanly as <em>Qur’an 2:255</em> (Surah:Ayah).</li>
            <li><strong>Major English Translations</strong>: Publishers distinguish between classic public-domain translations (e.g. <strong>Marmaduke Pickthall</strong> [1930], <strong>Abdullah Yusuf Ali</strong> [1934] — verify territory terms!) and modern copyrighted translations widely favoured for clarity and scholarship, such as <strong><em>The Clear Qur’an</em></strong> (Dr Mustafa Khattab), <strong>M. A. S. Abdel Haleem</strong> (Oxford World’s Classics), and <strong><em>Sahih International</em></strong> (check licensing/permission policies before quoting long sections).</li>
            <li><strong>Hadith &amp; The <em>Kutub al-Sittah</em> (Six Canonical Sunni Collections) — Reliability Hierarchy</strong>:
              <ol class="help-list" style="margin-top:4px">
                <li><strong><em>Sahih al-Bukhari</em> &amp; <em>Sahih Muslim</em> (<em>Sahihayn</em>)</strong> — Highest canonical tier of authenticated prophetic traditions (<em>sahih</em> chains of transmission / <em>isnad</em>).</li>
                <li><strong>The Four <em>Sunan</em></strong> — <em>Sunan Abi Dawud</em>, <em>Jami’ at-Tirmidhi</em>, <em>Sunan an-Nasa’i</em>, and <em>Sunan Ibn Majah</em> (graded individually from <em>sahih</em> [sound] and <em>hasan</em> [good] down to <em>da’if</em> [weak]).</li>
                <li><strong>Early Compendia &amp; <em>Sirah</em> (Biographical Literature)</strong> — Works like <em>Muwatta Malik</em>, <em>Musnad Ahmad</em>, and historical/biographical <em>Sirah</em> narratives (Ibn Ishaq / Ibn Hisham, al-Tabari), which historians treat with far looser <em>isnad</em> scrutiny than <em>Sahih</em> legal Hadith — never conflate popular <em>Sirah</em> anecdotes with <em>Sahih</em> Hadith in scholarly footnotes!</li>
              </ol>
            </li>
            <li><strong>Arabic Typesetting Tips</strong>: Use <code>xml:lang="ar" dir="rtl"</code>, test <em>Naskh</em> readability at small e-ink sizes, and test honourific ligatures such as <code>ﷺ</code> (<code>U+FDFA</code>) in Studio’s Hyperglot Character Map — many Latin fonts lack Arabic presentation forms, so fall back cleanly to <em>(peace be upon him)</em> or embed a dedicated SIL OFL Arabic font (e.g. Amiri or Scheherazade New).</li>
          </ul>
        </div>
      `;

    case 'archival':
      return `
        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">09 · Link Rot, Reference Rot &amp; Permanent Citations</h3>
            <button type="button" class="small-btn" data-help-act="rulelist">⚙ Configure PRE-LINK-004</button>
          </div>
          <p class="help-p">Books are meant to outlive websites. Empirical studies of academic and journalistic publishing show that <strong>25%–50%+ of external web URLs suffer “link rot”</strong> (404 errors, expired domains, paywalls, or silent content drift — “reference rot”) within a decade. Every unarchived external link in a non-fiction EPUB is a ticking time bomb for future readers.</p>
          ${callout('best', 'Automatic Link-Rot Detection Built Into Ebookbuild Studio (PRE-LINK-004)', 'Studio’s separate Pre-Flight Rulelist includes rule <strong><code>PRE-LINK-004</code> (<code>ARCH-001</code>)</strong>, which automatically inspects every external <code>http(s)://</code> citation in your XHTML chapters and flags any link that lacks an archival snapshot from <strong>Internet Archive</strong> or <strong>archive.today</strong> (including all approved mirrors) right beside it! Open <strong>⚙ Rulelist</strong> to promote <code>PRE-LINK-004</code> from <em>Info</em> to <em>Warning</em> or <em>Error</em> on non-fiction and academic titles.')}
        </div>

        <div class="mini-card help-card">
          <h3>Approved Web Archival Services &amp; Domains Recognised by Studio</h3>
          <table class="sql-grid">
            <thead><tr><th>Service</th><th>Approved Domain(s)</th><th>Best Use &amp; Notes</th></tr></thead>
            <tbody>
              <tr><td><strong>Internet Archive (Wayback Machine)</strong></td><td><code>web.archive.org</code>, <code>archive.org</code></td><td>Gold standard non-profit digital library; save pages at <code>https://web.archive.org/save/</code>.</td></tr>
              <tr><td><strong>archive.today (All Approved Mirrors)</strong></td><td><code>archive.today</code>, <code>archive.is</code>, <code>archive.ph</code>, <code>archive.fo</code>, <code>archive.li</code>, <code>archive.md</code>, <code>archive.vn</code></td><td>Captures clean static snapshots (often bypassing JS-heavy breakage); Studio recognises <strong>every official archive.today domain</strong> automatically!</td></tr>
              <tr><td><strong>Perma.cc &amp; Ghostarchive</strong></td><td><code>perma.cc</code>, <code>ghostarchive.org</code>, <code>webcitation.org</code></td><td>Harvard Law School’s <em>Perma.cc</em> is widely used by legal/university presses (including Oxford-style academic footnotes).</td></tr>
              <tr><td><strong>DOI (Digital Object Identifier)</strong></td><td><code>doi.org</code>, <code>dx.doi.org</code></td><td>Persistent resolver for peer-reviewed journal articles and academic monographs — always prefer DOI over fragile publisher URLs.</td></tr>
            </tbody>
          </table>
          ${codeBlock('Recommended Dual-Link Archival Footnote Pattern (Passes PRE-LINK-004 Cleanly!)', 'xhtml', SAMPLE_ARCHIVAL_CITATION)}
          ${callout('tip', 'Dual-Archive Redundancy', 'For pivotal primary sources (news reports, government announcements, blog essays like Baldur Bjarnason’s or Stallman’s), archive the page on <strong>both</strong> <code>web.archive.org</code> AND <code>archive.today</code>, and save a local PDF snapshot inside your project’s <code>source/</code> research folder — exactly as Ebookbuild does!')}
        </div>
      `;

    case 'images':
      return `
        <div class="mini-card help-card">
          <h3>10 · Wikimedia Commons &amp; Public-Domain Museum Archives</h3>
          <p class="help-p"><strong>Wikimedia Commons</strong> (<code>commons.wikimedia.org</code>) is one of the finest resources on Earth for independent and academic publishers: over 100 million freely usable historical engravings, woodcuts, title pages, maps, botanical plates, portraits, SVG diagrams, and high-resolution photographs — with clear provenance and licence templates on every file page.</p>
          <ul class="help-list">
            <li><strong>Always Open the Full Commons File Page</strong>: Never just right-click a Wikipedia thumbnail! Click through to <code>File:...</code> on Commons, inspect the <strong>Licensing</strong> box, verify the original source/author/date (especially for 19th/20th-century art where country-of-origin copyright matters), download the highest-resolution master, and archive the Commons URL!</li>
            <li><strong>Open-Access Museum Goldmines (CC0 / Public Domain)</strong>: Pair Wikimedia Commons with the <strong>Metropolitan Museum of Art Open Access</strong>, <strong>Rijksmuseum</strong>, <strong>Library of Congress (LOC)</strong>, <strong>British Library Flickr Commons</strong>, <strong>Wellcome Collection</strong>, <strong>Smithsonian Open Access</strong>, and <strong>Biodiversity Heritage Library</strong> — all offering crisp high-DPI public-domain scans ideal for book covers and chapter vignettes.</li>
          </ul>
        </div>

        <div class="mini-card help-card">
          <h3>Complete Image Licensing Matrix for Commercial &amp; Independent Books</h3>
          <table class="sql-grid">
            <thead><tr><th>Licence / Source</th><th>Safe for Commercial Books?</th><th>Requirements &amp; Publisher Caveats</th></tr></thead>
            <tbody>
              <tr><td><strong>Public Domain (PD-Old / PD-US) &amp; CC0</strong></td><td><span class="lib-val-pill clean">Yes · Safest</span></td><td>No legal attribution required (though scholarly credit is good practice). Verify territory PD rules (e.g. Life+70 in UK/EU vs Life+100 in Mexico).</td></tr>
              <tr><td><strong>CC BY 4.0 (Attribution)</strong></td><td><span class="lib-val-pill clean">Yes · Credit Required</span></td><td>Must give full <strong>TASL attribution</strong> (Title, Author, Source URL + archive, Licence URL) and note if you cropped/edited the image.</td></tr>
              <tr><td><strong>CC BY-SA 4.0 (ShareAlike)</strong></td><td><span class="lib-val-pill warn">Caution</span></td><td>Safe for standalone unmodified illustrations inside a collection with full credit; avoid for modified cover art unless you understand ShareAlike derivative obligations.</td></tr>
              <tr><td><strong>CC BY-NC / CC BY-ND</strong></td><td><span class="lib-val-pill err">Avoid</span></td><td><strong>NC</strong> forbids commercial book sales (even £0.99); <strong>ND</strong> forbids cropping, resizing, or adding cover typography!</td></tr>
              <tr><td><strong>Unsplash / Pexels / Pixabay</strong></td><td><span class="lib-val-pill clean">Yes · Check Releases</span></td><td>Royalty-free for commercial covers/interiors, BUT watch for recognisable people (model release), private buildings, logos, and trademarks!</td></tr>
              <tr><td><strong>Paid Stock (Bridgeman, Alamy, Shutterstock, Getty)</strong></td><td><span class="lib-val-pill muted">Licence-Dependent</span></td><td>Check print-run caps (often 250k–500k on standard licences), “Editorial Use Only” restrictions (cannot be used on commercial fiction covers), and store receipts in Studio CRM.</td></tr>
            </tbody>
          </table>
          ${codeBlock('TASL Illustration Credit Pattern for Colophon / Credits Page', 'xhtml', SAMPLE_TASL_CREDIT)}
        </div>

        <div class="mini-card help-card">
          <h3>EPUB Image Preparation &amp; Studio’s Image Previewer Quick Edit</h3>
          <ul class="help-list">
            <li><strong>RGB Only for EPUB (Never CMYK)</strong>: E-readers expect <strong>sRGB</strong> PNG, JPEG, GIF, or SVG. CMYK print images can invert or turn neon in Adobe Digital Editions and older Kindles.</li>
            <li><strong>Format Selection</strong>: Use <strong>JPEG</strong> for photographs &amp; painted covers (<code>1600×2560 px</code>, 1:1.6 aspect ratio), <strong>PNG</strong> for crisp diagrams/screenshots/transparency, and <strong>SVG</strong> for sharp vector emblems, publisher colophons, and typography diagrams.</li>
            <li><strong>Edit &amp; Test Live Inside Studio</strong>: Open any image in Studio’s <strong>Image Previewer</strong> to inspect EXIF, DPI, alpha transparency (checkerboard backdrop), and animation frames, then use <strong>Quick Edit (Crop / Resize)</strong> and click <strong>Test in XHTML…</strong> to verify layout before overwriting!</li>
          </ul>
        </div>
      `;

    case 'external-apps':
      return `
        <div class="mini-card help-card">
          <h3>11 · The Companion &amp; External Apps Ecosystem</h3>
          <p class="help-p">Ebookbuild Studio is designed to handle the entire e-book production pipeline under one roof, yet no single app does <em>everything</em> — great publishing houses pair Studio with specialist creative, layout, and testing applications where each excels:</p>
          <table class="sql-grid">
            <thead><tr><th>Category</th><th>Recommended External Apps</th><th>How They Pair with Ebookbuild Studio</th></tr></thead>
            <tbody>
              <tr><td><strong>Graphic Design, Covers &amp; Print Layout (One-Time / Canva)</strong></td><td><strong>Affinity Suite</strong> (<em>Affinity Designer</em>, <em>Affinity Photo</em>, <em>Affinity Publisher</em>)</td><td>Superb for designing crisp print/e-book covers, vector typography diagrams (like <code>docs/ligature_example.afdesign</code>), photo retouching, and complex print-ready CMYK PDF interiors. Export sRGB covers/SVGs directly into Studio’s <code>OEBPS/images/</code> folder.</td></tr>
              <tr><td><strong>Industry-Standard Creative Suite</strong></td><td><strong>Adobe Creative Cloud</strong> (<em>Photoshop</em>, <em>Illustrator</em>, <em>InDesign</em>)</td><td>Ideal when collaborating with external cover designers, photographers, or print agencies exchanging PSD/AI/INDD masters. Avoid raw InDesign EPUB div-soup exports — instead export clean artwork/manuscript text and assemble handcrafted EPUB 3.3 in Studio!</td></tr>
              <tr><td><strong>Creative Direction &amp; Visual Studio</strong></td><td><strong>Artcraft</strong></td><td>Excellent companion for visual art direction, creative exploration, and concept work alongside Studio’s optional AI-off / Agentic workflow.</td></tr>
              <tr><td><strong>Free &amp; Open-Source Graphics</strong></td><td><strong>Inkscape</strong> (SVG), <strong>GIMP</strong> / <strong>Krita</strong> (Raster), <strong>Scribus</strong> (Print DTP)</td><td>100% open-source pipeline for clean vector illustrations, cover photo editing, and CMYK print layout matching Studio’s GPLv3 ethos.</td></tr>
              <tr><td><strong>Long-Form Novel &amp; Book Drafting</strong></td><td><strong>Bibisco</strong>, <strong>Bibis-Go</strong>, <strong>Scrivener</strong>, <strong>LibreOffice Writer</strong></td><td>Develop novel structure, character sheets, scenes, and research binders (like <code>docs/ebookbuild-manual.scriv</code>), then export DOCX or Markdown straight into Studio for final EPUB 2/3 &amp; 5×8″ production.</td></tr>
              <tr><td><strong>Font Creation &amp; Hinting</strong></td><td><strong>FontForge</strong> (FOSS), <strong>Glyphs</strong> (macOS), <strong>BirdFont</strong></td><td>Build custom publisher display fonts, fix missing Esperanto/Greek glyphs, then verify SFNT <code>cmap</code> coverage in Studio’s Font Previewer &amp; Hyperglot Character Map.</td></tr>
              <tr><td><strong>Validation, Scanning &amp; Device Testing</strong></td><td><strong>W3C EPUBCheck</strong>, <strong>Calibre</strong>, <strong>Kindle Previewer</strong>, <strong>NVDA</strong>, <strong>NAPS2</strong>, <strong>Tesseract OCR</strong></td><td>Studio integrates directly with local <code>epubcheck</code>, <code>NAPS2</code>, <code>Tesseract</code>, and Calibre/ADE library directories. Run final KFX checks in Kindle Previewer and live speech testing in free Windows <strong>NVDA</strong>!</td></tr>
            </tbody>
          </table>
          ${callout('tip', 'Best-of-Both-Worlds Print + E-Book Workflow', 'Design your cover &amp; bespoke vector ornaments in <strong>Affinity Designer / Photo</strong> (or <strong>Adobe CC</strong> / <strong>Inkscape</strong>), explore visual direction in <strong>Artcraft</strong>, draft fiction in <strong>Bibis-Go / Bibisco</strong>, and bring everything into <strong>Ebookbuild Studio</strong> for clean semantic XHTML, Early Pre-Flight, EPUB 2.0.1/3.3 packaging, ONIX 3.0 feeds, and PDF Studio finishing!')}
        </div>
      `;

    case 'pdf-ocr':
      return `
        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">12 · Native PDFium Reader &amp; Pro PDF Studio (Zero PDF.js)</h3>
            <button type="button" class="small-btn" data-help-act="pdftools">Open PDF Toolkit</button>
          </div>
          <p class="help-p">Studio embeds Google’s Apache-2.0 <strong>PDFium</strong> engine (<code>pdfium.dll</code> compressed inside the binary and loaded in-process via pure-Go <code>LazyDLL</code> with zero file locking) paired with pure-Go <strong><code>pdfcpu</code></strong> for heavyweight PDF production:</p>
          <ul class="help-list">
            <li><strong>SumatraPDF-Inspired Reader</strong>: Instant <code>1 Page</code>, <code>2 Pages</code> (+ <code>Cover Solo</code>), and <code>Continuous Scroll</code> modes, interactive Thumbnails rail, collapsible nested Contents outline, full-document <code>Ctrl+F</code> search, selectable text layer + SQLite 4-colour annotations, <code>↻ Reload</code>, offline TTS, and Full Screen.</li>
            <li><strong>iLovePDF Split &amp; Subsets</strong>: Click page tiles to build visual subsets, specify custom ranges (e.g. <code>1-5, 10, 14-20</code>) exported as separate PDFs or one merged subset PDF, split every <em>N</em> pages, or split at bookmark breaks.</li>
            <li><strong>Visual Page Organizer</strong>: Reorder pages freely, rotate 90° CW/CCW, duplicate, or delete pages cleanly.</li>
            <li><strong>Bates Numbering (Single &amp; Multi-PDF Batch)</strong>: Stamp sequential production identifiers (prefix, zero-padded start number, suffix, corner placement, e.g. <code>MP-0001</code> → <code>MP-0250</code>) seamlessly across one document or an entire folder of exhibits/proofs.</li>
            <li><strong>Watermarks, Stamps, Visual E-Signatures &amp; Permanent Redaction</strong>: Add diagonal watermarks or headers/footers, draw/type/upload a transparent PNG signature and click directly on the page to bake it permanently into the PDF, black-box redact sensitive regions, inspect Print Preflight, or AES-256 Encrypt/Decrypt.</li>
          </ul>
          ${callout('warn', 'Redaction vs. Highlighting', 'Drawing a black rectangle in a browser does NOT remove underlying text. Studio’s Redaction tool bakes opaque redaction boxes into a fresh output PDF; always verify sensitive documents with text-extract before publishing.')}
        </div>

        <div class="mini-card help-card">
          <h3>Separate CBZ Comic Reader &amp; XPS / OpenXPS Reader</h3>
          <ul class="help-list">
            <li><strong>CBZ Comic Reader (<code>.cbz</code>)</strong>: Natural numeric page sorting (<code>page2.jpg</code> before <code>page10.jpg</code>), <code>ComicInfo.xml</code> metadata panel, 1/2-page spread + Cover Solo, and <strong>RTL Manga</strong> reading order.</li>
            <li><strong>XPS / OpenXPS Reader (<code>.xps</code>, <code>.oxps</code>)</strong>: Pure-Go XML FixedPage → crisp vector SVG renderer with full text extraction and offline TTS.</li>
          </ul>
        </div>

        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">📷 Scan &amp; OCR (Acquire &amp; Proof)</h3>
            <button type="button" class="small-btn" data-help-act="scan">Open Scan &amp; OCR</button>
          </div>
          <ul class="help-list">
            <li><strong>Capture Options</strong>: Live <strong>Phone Link / USB Webcam</strong> viewfinder (with 90° rotation &amp; crisp snapshot), WIA/TWAIN/NAPS2/SANE book/flatbed scanners (300 DPI JPG default + TIFF/PNG), or local scanned images.</li>
            <li><strong>Dual Offline OCR Engines</strong>: Uses <strong>Windows Built-in OCR (WinRT)</strong> automatically on Windows 10/11 with zero install, and upgrades automatically when <strong>Tesseract OCR</strong> (<code>winget install UB-Mannheim.TesseractOCR</code>) is present for 100+ languages (<code>eng</code>, <code>epo</code>, <code>grc</code>, <code>fra</code>, <code>deu</code>). Proof side-by-side with Smart Quotes cleanup and export directly into a Motley Press EPUB 3 XHTML chapter.</li>
          </ul>
        </div>
      `;

    case 'publish':
      return `
        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">13 · Micropublishing 101, Distribution &amp; ONIX 3.0</h3>
            <button type="button" class="small-btn" data-help-act="onix">📦 Open ONIX 3.0 Studio</button>
          </div>
          <table class="sql-grid">
            <thead><tr><th>Channel</th><th>Strengths</th><th>Watch-Outs / Terms</th></tr></thead>
            <tbody>
              <tr><td><strong>Amazon KDP / Kindle Unlimited</strong></td><td>Largest English-language e-book reach; 70% royalty band ($2.99–$9.99).</td><td>KDP Select (Kindle Unlimited) requires 90-day digital exclusivity; strict public-domain annotation rules; delivery fees on huge image-heavy files.</td></tr>
              <tr><td><strong>Google Play Books</strong></td><td>Wide international reach, strong non-English language support, optional DRM-free.</td><td>Supports EPUB 3 cleanly; ideal partner for Esperanto, European, and global editions.</td></tr>
              <tr><td><strong>Apple Books</strong></td><td>High-craft typography support, global storefronts, clean EPUB 3 compliance.</td><td>Strict metadata/title-case review and zero-error EPUBCheck requirement.</td></tr>
              <tr><td><strong>Kobo Writing Life &amp; IngramSpark</strong></td><td>Strong Commonwealth/international e-ink market (Kobo) &amp; print-on-demand bookstore catalogue (Ingram).</td><td>Assign separate GS1-validated ISBN-13s per format (EPUB, Paperback, Hardback, Audiobook) and export ONIX 3.0 XML from Studio.</td></tr>
            </tbody>
          </table>
        </div>

        <div class="mini-card help-card">
          <h3>Copyright, Royalties &amp; Public Domain Territories</h3>
          <ul class="help-list">
            <li><strong>Global Public Domain Terms Vary Widely</strong>: UK, EU, Australia &amp; modern US = <strong>Life + 70 years</strong>; select jurisdictions = <strong>Life + 50</strong>; <strong>Mexico = Life + 100 years</strong>! Always check territory clearance before clicking “Worldwide Rights” on classic editions.</li>
            <li><strong>Font Licensing</strong>: Commercial desktop font licences rarely include EPUB embedding by default — track family, weights, seat counts, and EPUB embedding checkboxes in Studio’s <strong>CRM → Font Licences</strong>. Open <strong>SIL OFL</strong> fonts (Literata, Roboto, Vollkorn, Merriweather, Sorts Mill Goudy) allow free commercial EPUB embedding.</li>
            <li><strong>Literary Agents vs. Direct Micropublishing</strong>: Traditional trade advances require an agent (typically 15% domestic / 20% foreign commission) and long lead times; independent micropublishing retains full creative control, higher unit royalties (60%–70%), and permanent backlist rights.</li>
          </ul>
        </div>

        <div class="mini-card help-card">
          <h3>Micropublisher Business CRM, Marketing &amp; ITILv5 Operations</h3>
          <ul class="help-list">
            <li><strong>1-Page Marketing Plan &amp; Lean Marketing</strong> (Allan Dib): Track niche, target readers, leads, prospects, and customer journeys in Studio’s <strong>CRM → Business &amp; ITILv5</strong> tab.</li>
            <li><strong>ITILv5 Service &amp; Request Catalog</strong>: Define standard micropublishing services (e.g. e-book production from £50, book scanning &amp; OCR, typesetting, ONIX distribution) with SLAs, OLAs, and compliance tracking for <strong>Cyber Essentials</strong>, <strong>ISO 9001</strong>, and a <strong>Hospitality Mindset</strong>.</li>
          </ul>
        </div>
      `;

    case 'library':
      return `
        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">14 · Unified Library, Organisers &amp; Vocabulary Indexing</h3>
            <button type="button" class="small-btn" data-help-act="library">Open Library</button>
          </div>
          <ul class="help-list">
            <li><strong>Separated EPUB Library &amp; PDF Collection</strong>: Search instantaneously across Title, Author, Publisher, Subject, <strong>Dewey Decimal (DDC)</strong>, Language, Folder/Path, or Checksum, with on-demand cover streaming and SHA-256 deduplication (<code>×N</code> badges).</li>
            <li><strong>Unified Left-Sidebar Scanner</strong>: Auto-detects <strong>Calibre Library</strong>, <strong>Adobe Digital Editions</strong> (<code>My Digital Editions</code>), Kindle, Apple Books, Books, and Downloads for one-click indexing.</li>
            <li><strong>Reload &amp; Context Menu</strong>: Right-click any card or row to Open, <code>↻ Reload / Re-Index from Disk</code>, Validate / Regenerate PDFium Cover, Move to Shelf, Reveal in Explorer, or Copy Path / SHA-256.</li>
            <li><strong>Collapsible Organisers &amp; Vocabulary Harvest</strong>: Group All Books, Studio Builds, or any Shelf by Author, Publisher, Language, Subject, <strong>Dewey Decimal (000–900)</strong>, Parent Folder, or Shelf — and click <strong>📚 Words → Dict</strong> to index vocabulary from your entire EPUB Library into SQLite!</li>
          </ul>
        </div>

        <div class="mini-card help-card">
          <h3>Git 101 for E-Book Developers (The Filing Cabinet Metaphor)</h3>
          <p class="help-p">From <em>ebookbuild — How to Use Git</em> (in <code>docs/ebookbuild_gittutorial.md</code>): instead of overwriting live shared folders over SMB, keep every book in a Git repository using Studio’s built-in <strong>Git &amp; GitHub SCM</strong> tab:</p>
          <ul class="help-list">
            <li><strong>Repository</strong> = The filing cabinet holding your entire book project and its full edit history.</li>
            <li><strong>Branch</strong> = An individual drawer (e.g. <code>main</code> for the published edition, <code>second-edition</code> for revisions).</li>
            <li><strong>Commit</strong> = A timestamped, colour-diffed snapshot of your edits with a clear message.</li>
            <li><strong>Push / Pull</strong> = Syncing commits to/from GitHub, GitLab, Bitbucket, or a self-hosted Gitea/Forgejo server so you can work across multiple PCs seamlessly.</li>
          </ul>
        </div>

        <div class="mini-card help-card">
          <h3>💾 Portable SQLite Backup, Smart Merge &amp; Portable Mode</h3>
          <p class="help-p">Every setting, library record, highlight, Studio Note, custom dictionary entry, CRM item, and saved Jukebox mix lives inside one SQLite database (<code>studio.db</code>).</p>
          <ul class="help-list">
            <li><strong>Clean Snapshot Backup</strong>: <code>Studio → Backup Studio Database…</code> runs SQLite’s WAL-checkpointed <code>VACUUM INTO</code> so the exported <code>.db</code> is compacted, self-contained, and safe to copy onto any PC or USB drive.</li>
            <li><strong>Full Replace vs. Smart Merge</strong>: Restore a backup by either replacing your current DB (Studio automatically creates a timestamped safety copy first) or <strong>Smart Merging</strong> notes, annotations, dictionary words, library entries, and CRM items from another machine!</li>
            <li><strong>Zero-Config Portable Mode</strong>: Drop <code>studio.db</code> or an empty <code>portable.txt</code> file directly beside <code>ebookbuild-studio.exe</code> and Studio automatically stores all data right next to the executable.</li>
          </ul>
        </div>

        <div class="mini-card help-card">
          <h3>🎵 Studio Jukebox</h3>
          <p class="help-p">Stream ad-free <strong>SomaFM</strong> ambient radio (via a dedicated local Go HTTP/1.1 loopback server on <code>127.0.0.1:0</code> with automatic mirror failover across <code>ice1</code>–<code>ice6</code>), enjoy embedded <strong>Odysseus Chillwave</strong> mixes &amp; <strong>GTA IV — <em>The Journey</em></strong>, save custom YouTube/Spotify mixes to SQLite, or play local audio from <code>~/Music</code>.</p>
        </div>
      `;

    case 'troubleshooting':
      return `
        <div class="mini-card help-card">
          <h3>15 · Troubleshooting &amp; FAQ Playbook</h3>
          <table class="sql-grid">
            <thead><tr><th>Symptom</th><th>Root Cause</th><th>Exact Fix in Ebookbuild Studio</th></tr></thead>
            <tbody>
              ${TROUBLESHOOT_ROWS.map(([sym, cause, fix]) => `
                <tr>
                  <td><strong>${escapeHTML(sym)}</strong></td>
                  <td>${escapeHTML(cause)}</td>
                  <td>${escapeHTML(fix)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>

        <div class="mini-card help-card">
          <h3>Publishing, Typography &amp; EPUB Glossary (${GLOSSARY_TERMS.length} Terms)</h3>
          <div class="help-glossary-grid">
            ${GLOSSARY_TERMS.map(([term, def]) => `
              <div class="help-gloss-item">
                <strong>${escapeHTML(term)}</strong>
                <div>${escapeHTML(def)}</div>
              </div>
            `).join('')}
          </div>
        </div>
      `;

    case 'shortcuts':
      return `
        <div class="mini-card help-card">
          <h3>16 · Complete Keyboard Shortcuts Reference</h3>
          ${SHORTCUT_GROUPS.map((g) => `
            <h4 style="margin:12px 0 6px;font-size:12.5px;color:var(--accent)">${escapeHTML(g.title)}</h4>
            <table class="sql-grid">
              <thead><tr><th style="width:220px">Shortcut</th><th>Action</th></tr></thead>
              <tbody>
                ${g.rows.map(([k, desc]) => `<tr><td><kbd class="help-kbd">${escapeHTML(k)}</kbd></td><td>${escapeHTML(desc)}</td></tr>`).join('')}
              </tbody>
            </table>
          `).join('')}
        </div>

        <div class="mini-card help-card">
          <h3>Copyable Go RE2 E-Book Production Regex Recipes</h3>
          ${codeBlock('Find Forbidden HTML4 Named Entities in XHTML', 'regex', '&(?!(?:amp|lt|gt|quot|apos);)[a-zA-Z][a-zA-Z0-9]*;')}
          ${codeBlock('Indent Continuation <p> Tags to 2 Tabs (Motley Press)', 'regex', 'Find:    ^\\t?<p>\\nReplace: \\t\\t<p>')}
          ${codeBlock('Find Empty Spacer Paragraphs (<p></p> / <p>&#160;</p>)', 'regex', '(?i)<p\\b[^>]*>(?:\\s|&#160;|&nbsp;|<br\\s*/?>)*</p>')}
          ${codeBlock('Find Bare Unescaped Ampersands in XHTML', 'regex', '&(?:[^#a-zA-Z]|#[xX]?[^0-9a-fA-F;]|[a-zA-Z][a-zA-Z0-9]*[^;a-zA-Z0-9]|$)')}
        </div>
      `;

    default:
      return '';
  }
}

export function renderHelpCenterTab(container, tab, hooks) {
  if (!tab.helpState) {
    tab.helpState = { section: 'overview', query: '' };
  }
  const st = tab.helpState;
  const q = (st.query || '').trim().toLowerCase();
  const curIdx = Math.max(0, HELP_SECTIONS.findIndex((s) => s.id === st.section));
  const prevSec = curIdx > 0 ? HELP_SECTIONS[curIdx - 1] : null;
  const nextSec = curIdx < HELP_SECTIONS.length - 1 ? HELP_SECTIONS[curIdx + 1] : null;

  let bodyHTML = '';
  if (q) {
    const matched = [];
    for (const sec of HELP_SECTIONS) {
      const html = renderSectionBody(sec.id);
      const plain = html.replace(/<[^>]+>/g, ' ').toLowerCase();
      if (plain.includes(q) || sec.title.toLowerCase().includes(q) || sec.sub.toLowerCase().includes(q)) {
        matched.push({ sec, html });
      }
    }
    bodyHTML = matched.length
      ? `<div class="mini-card-sub" style="margin-bottom:10px">Found matches for <strong>“${escapeHTML(st.query)}”</strong> across ${matched.length} of ${HELP_SECTIONS.length} chapters:</div>` +
        matched.map(({ sec, html }) => `
          <div style="margin-bottom:18px">
            <div class="mini-card-head" style="margin-bottom:6px">
              <strong>${sec.num} · ${sec.icon} ${escapeHTML(sec.title)}</strong>
              <button type="button" class="small-btn" data-jump-sec="${escapeHTML(sec.id)}">Open Chapter →</button>
            </div>
            ${html}
          </div>
        `).join('')
      : `<div class="empty-state" style="padding:32px">No handbook topics matched “${escapeHTML(st.query)}”. Try <code>pomarbaro</code>, <code>h-system</code>, <code>archive.today</code>, <code>wikimedia</code>, <code>affinity</code>, <code>artcraft</code>, <code>crown copyright</code>, <code>hadith</code>, or <code>F8</code>.</div>`;
  } else {
    const sec = HELP_SECTIONS[curIdx];
    bodyHTML = `
      <div class="help-chapter-meta">
        <span>Chapter ${sec.num} of ${String(HELP_SECTIONS.length).padStart(2, '0')} · ${escapeHTML(sec.group)}</span>
        <span>~${sec.readMin} min read</span>
      </div>
      ${renderSectionBody(st.section)}
      <div class="help-pager">
        ${prevSec ? `<button type="button" class="btn" data-jump-sec="${escapeHTML(prevSec.id)}">← ${prevSec.num} · ${escapeHTML(prevSec.title)}</button>` : '<span></span>'}
        ${nextSec ? `<button type="button" class="btn btn-primary" data-jump-sec="${escapeHTML(nextSec.id)}">${nextSec.num} · ${escapeHTML(nextSec.title)} →</button>` : '<span></span>'}
      </div>
    `;
  }

  const groups = [];
  for (const s of HELP_SECTIONS) {
    let g = groups.find((x) => x.name === s.group);
    if (!g) {
      g = { name: s.group, items: [] };
      groups.push(g);
    }
    g.items.push(s);
  }

  container.className = 'special-tab-view reader-shell';
  container.innerHTML = `
    <div class="reader-toolbar">
      <div class="reader-tb-group">
        <span class="reader-book-title">❓ Ebookbuild Studio — Comprehensive Help &amp; Micropublisher Handbook</span>
        <span class="lib-val-pill muted">${HELP_SECTIONS.length} Chapters · Offline</span>
      </div>
      <div class="reader-tb-group">
        <input type="text" id="help-search" value="${escapeHTML(st.query)}" placeholder="Search 16 chapters: Esperanto, Islam, archive.today, Wikimedia, Affinity, Artcraft…" style="width:360px;background:var(--bg-input);color:var(--fg-strong);border:1px solid var(--border-strong);border-radius:4px;padding:4px 9px;font-size:12px"/>
        ${st.query ? '<button type="button" class="small-btn" id="help-clear">Clear</button>' : ''}
      </div>
    </div>

    <div class="help-layout">
      <nav class="help-nav">
        ${groups.map((g) => `
          <div class="help-nav-group">${escapeHTML(g.name)}</div>
          ${g.items.map((s) => `
            <button type="button" class="help-nav-item ${!q && st.section === s.id ? 'active' : ''}" data-help-sec="${escapeHTML(s.id)}">
              <span class="help-nav-num">${s.num}</span>
              <span class="help-nav-text">
                <strong>${s.icon} ${escapeHTML(s.title)}</strong>
                <small>${escapeHTML(s.sub)}</small>
              </span>
            </button>
          `).join('')}
        `).join('')}
      </nav>
      <div class="help-content" id="help-content-scroll">
        ${bodyHTML}
      </div>
    </div>
  `;

  container.querySelectorAll('[data-help-sec], [data-jump-sec]').forEach((btn) => {
    btn.addEventListener('click', () => {
      st.section = btn.dataset.helpSec || btn.dataset.jumpSec;
      st.query = '';
      renderHelpCenterTab(container, tab, hooks);
      container.querySelector('#help-content-scroll')?.scrollTo(0, 0);
    });
  });
  container.querySelector('#help-search')?.addEventListener('input', (e) => {
    st.query = e.target.value;
    renderHelpCenterTab(container, tab, hooks);
    const inp = container.querySelector('#help-search');
    if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
  });
  container.querySelector('#help-clear')?.addEventListener('click', () => {
    st.query = '';
    renderHelpCenterTab(container, tab, hooks);
  });
  container.querySelectorAll('[data-help-act]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (hooks && hooks.runHelpAction) hooks.runHelpAction(btn.dataset.helpAct);
    });
  });
  container.querySelectorAll('.help-copy-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const txt = btn.dataset.copyCode || '';
      try {
        await navigator.clipboard.writeText(txt);
        const orig = btn.textContent;
        btn.textContent = 'Copied ✓';
        setTimeout(() => { btn.textContent = orig; }, 1400);
        if (hooks && hooks.toast) hooks.toast('Copied code snippet to clipboard');
      } catch (_) {}
    });
  });
}
