// Comprehensive Help & Micropublisher Handbook (vertical '?' Activity Bar tab)
// 100% table-free, list-first 17-chapter manual inspired by Bibis-Go documentation:
// Complete Guide to E-Books, Polytonic vs Monotonic Greek 101, Esperanto (16 rules,
// word list, literature, Kongresoj, Esperantujo, Vikipedio & Sten's OLE),
// World Religions (Christianity, Judaism, Islam), Link Rot & Web Archival,
// Stock Images & Wikimedia Commons, External Apps (Affinity, Adobe CC, Artcraft),
// Allan Dib Marketing (1-Page Marketing Plan & Lean Marketing),
// Recommended Reading & Focus Music Guide, PDFium/OCR/Git/Portable DB, Troubleshooting & Shortcuts.

import { escapeHTML } from './editor.js';

export const HELP_SECTIONS = [
  // Group 1: Getting Started & The Complete Guide to E-Books
  { id: 'overview',        group: 'Getting Started & E-Books',      num: '01', readMin: 4, icon: '🏠', title: 'Quick Start & Walkthroughs',        sub: '6-step pipeline, replaced tools & tutorials' },
  { id: 'ebook-guide',     group: 'Getting Started & E-Books',      num: '02', readMin: 7, icon: '🧬', title: 'Complete Guide to E-Books',          sub: 'Formats, OCF/OPF, Valid vs Publishable & EPUB 2/3' },
  { id: 'craft',           group: 'Getting Started & E-Books',      num: '03', readMin: 5, icon: '💧', title: 'EPUB Craft & Philosophy',            sub: 'Content is Like Water, Bjarnason essays & DRM-free' },
  // Group 2: Studio Authoring, Pre-Flight & Readers
  { id: 'authoring',       group: 'Authoring, Pre-Flight & Readers', num: '04', readMin: 5, icon: '✍', title: 'Code Editor, CSS & Typography',      sub: 'Dial-1 editor, Motley indent, house CSS & Smart Quotes' },
  { id: 'preflight',       group: 'Authoring, Pre-Flight & Readers', num: '05', readMin: 5, icon: '⚡', title: 'Early Pre-Flight & EPUBCheck',       sub: '27-rule list, Ln/Col flags, F8 jump & preflight-rules.json' },
  { id: 'readers',         group: 'Authoring, Pre-Flight & Readers', num: '06', readMin: 4, icon: '📖', title: 'Readers, E-Ink & Accessibility',     sub: 'Paperwhite mono, crisp 300% zoom, 5×8″ & NVDA audit' },
  // Group 3: Deep Editorial & Publishing Craft
  { id: 'greek-scripts',   group: 'Editorial & Publishing Craft',   num: '07', readMin: 9, icon: '🏛', title: 'Greek, Cyrillic & World Scripts',    sub: 'Polytonic 101, Minoan/Phaistos Disc, Bulgarian/Serbian/Ukrainian/Mongolian Cyrillic, Hebrew, Arabic & CJKV' },
  { id: 'esperanto',       group: 'Editorial & Publishing Craft',   num: '08', readMin: 8, icon: '★',  title: 'Esperanto: Rules, Literature & OLE', sub: '16 rules, word list, X/H-system, Kongresoj, Esperantujo & Vikipedio' },
  { id: 'religions',       group: 'Editorial & Publishing Craft',   num: '09', readMin: 7, icon: '🕊', title: 'Religions: Christianity, Judaism & Islam', sub: 'Bible 101, KJV Crown Copyright, Tanakh/Talmud, Qur’an & Hadith' },
  { id: 'archival',        group: 'Editorial & Publishing Craft',   num: '10', readMin: 5, icon: '🗄', title: 'Link Rot & Web Archival',            sub: 'archive.org, archive.today mirrors, Perma.cc & PRE-LINK-004' },
  { id: 'images',          group: 'Editorial & Publishing Craft',   num: '11', readMin: 6, icon: '🖼', title: 'Stock Images & Wikimedia Commons',   sub: 'CC0/PD/CC BY TASL credits, Museums, RGB & Quick Edit' },
  { id: 'external-apps',   group: 'Editorial & Publishing Craft',   num: '12', readMin: 5, icon: '🧩', title: 'External Apps: Adobe, Affinity & Artcraft', sub: 'Pairing Studio with Affinity, Adobe CC, Artcraft & Bibis-Go' },
  // Group 4: Marketing, Reading, Operations & Reference
  { id: 'dib-marketing',   group: 'Marketing, Reading & Reference', num: '13', readMin: 7, icon: '📈', title: 'Dib Marketing & Distribution',       sub: '1-Page Marketing Plan (9 squares), Lean Marketing, KDP vs Wide & CRM' },
  { id: 'music-reading',   group: 'Marketing, Reading & Reference', num: '14', readMin: 5, icon: '📚', title: 'Recommended Reading & Focus Music',  sub: 'Dib, 1-Hour Bible, Tim Owen, Gerda Malaperis! & SomaFM/Ambient guide' },
  { id: 'production-ops',  group: 'Marketing, Reading & Reference', num: '15', readMin: 6, icon: '📄', title: 'PDFium, OCR, Library, Git & SQLite', sub: 'Pro PDF/Bates/E-Sign, CBZ/XPS, Git 101 & VACUUM Portable Mode' },
  { id: 'troubleshooting', group: 'Marketing, Reading & Reference', num: '16', readMin: 5, icon: '🛠', title: 'Troubleshooting, FAQ & Glossary',    sub: 'Symptom → Fix playbook & 24-term publishing glossary' },
  { id: 'shortcuts',       group: 'Marketing, Reading & Reference', num: '17', readMin: 3, icon: '⌨', title: 'Shortcuts & Go RE2 Regex',           sub: 'All hotkeys & copyable e-book regex recipes' },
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
    tip:  { icon: '💡', label: 'TIP' },
    warn: { icon: '⚠',  label: 'WARNING' },
    note: { icon: '📘', label: 'PUBLISHER NOTE' },
    best: { icon: '★',  label: 'BEST PRACTICE' },
  }[kind] || { icon: 'ℹ', label: 'NOTE' };
  return `
    <div class="help-callout kind-${kind}">
      <div class="help-callout-title">${meta.icon} <span>${meta.label}</span> — ${escapeHTML(title)}</div>
      <div class="help-callout-body">${bodyHTML}</div>
    </div>
  `;
}

function kvList(items, twoCol = false) {
  return `
    <div class="${twoCol ? 'help-two-col-list' : 'help-kv-list'}">
      ${items.map(({ title, badge, badgeClass, meta, body }) => `
        <div class="help-kv-item">
          <div class="help-kv-head">
            <strong>${title}</strong>
            ${badge ? `<span class="lib-val-pill ${badgeClass || 'muted'}">${escapeHTML(badge)}</span>` : ''}
            ${meta ? `<span class="help-kv-meta">${meta}</span>` : ''}
          </div>
          ${body ? `<div class="help-kv-body">${body}</div>` : ''}
        </div>
      `).join('')}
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

const SAMPLE_POLYTONIC_XHTML = `<!-- Polytonic Koine Greek (NFC precomposed U+1F00-U+1FFF) + Hebrew & Arabic RTL -->
<p>John 1:1 in Polytonic Koine Greek:
  <span xml:lang="grc" lang="grc">Ἐν ἀρχῇ ἦν ὁ λόγος, καὶ ὁ λόγος ἦν πρὸς τὸν θεόν</span>.
</p>
<p>Genesis 1:1 in Hebrew:
  <span xml:lang="he" lang="he" dir="rtl">בְּרֵאשִׁית בָּרָא אֱלֹהִים</span>.
</p>
<p>Surah Al-Fatihah 1:1 in Arabic:
  <span xml:lang="ar" lang="ar" dir="rtl">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</span>.
</p>`;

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
            <li><strong>Acquire or Import (100% Pure Go)</strong> — Start from a new book template (<code>File → New Book Project…</code>), import <strong>Microsoft Word (<code>.docx</code>)</strong>, <strong>Apple Pages (<code>.pages</code>)</strong>, <strong>LibreOffice Writer (<code>.odt</code>)</strong>, <strong>RTF (<code>.rtf</code>)</strong>, <strong>LaTeX / TeX (<code>.tex</code>/<code>.latex</code>)</strong>, <strong>bibisco (<code>.bibisco2</code>)</strong>, <strong>Bibis-Go (<code>.bibis</code>/<code>.json</code>/<code>.db</code>)</strong>, <strong>PDF (<code>.pdf</code>)</strong>, or <strong>Markdown</strong> with zero external tools required — or digitise a physical print book via <strong>Scan &amp; OCR</strong>.</li>
            <li><strong>Author &amp; Style with Live Proofing</strong> — Write in Markdown or clean XHTML with automatic side-by-side preview (5×8″ print page, 6″ Kindle Paperwhite monochrome e-ink, phone, iPad), Motley Press auto-indent, CSS IntelliSense, and Smart Quotes cleanup.</li>
            <li><strong>Catch Errors Early (Before EPUBCheck)</strong> — Resolve red/amber/blue diagnostics live via the top Pre-Flight strip, clickable gutter dots, and <code>F8</code> (jumps to exact <strong>Line &amp; Column</strong>), including unarchived external citations (link rot).</li>
            <li><strong>Compile &amp; Fingerprint</strong> — Press <code>Ctrl+Shift+B</code> to build standards-compliant EPUB 2.0.1 or EPUB 3.3 packages with Nav/NCX, OPF Dewey Decimal (DDC), ARC checksums (MD5 / SHA-256 / SHA-512), and W3C EPUBCheck / Go validation.</li>
            <li><strong>Proof Like a Reader</strong> — Inspect the compiled book in Studio’s <strong>EPUB Reader</strong> (crisp 200%–300% zoom, Paperwhite E-Ink, OpenType toggles, TTS, ♿ NVDA Accessibility Audit, SQLite highlights &amp; revision notes).</li>
            <li><strong>Catalogue, Market &amp; Back Up</strong> — Export trade-ready <strong>ONIX 3.0 XML</strong>, run your 1-Page Marketing Plan &amp; ITILv5 CRM, and take clean <code>VACUUM INTO</code> SQLite backups.</li>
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
          ${kvList([
            { title: 'VS Code / Notepad++ / Sublime / UltraEdit', body: 'Replaced by Studio’s dedicated <code>code-editor.js</code> engine: undo-safe multi-line Tab/Shift+Tab, Ctrl+Shift+K/J, bookmarks, Command Palette, Go RE2 Regex Lab, CSS IntelliSense &amp; 20+ syntax highlighters.' },
            { title: 'Adobe Digital Editions / Web Browsers', body: 'Replaced by Studio’s built-in EPUB Reader + Live XHTML/Markdown Previewer with device emulation (6″ E-Ink Paperwhite, 5×8″, iPad), OpenType toggles &amp; NVDA Accessibility Audit.' },
            { title: 'Adobe Acrobat DC / iLovePDF / Paperbat / PDFsam', body: 'Replaced by the native in-process <strong>PDFium</strong> Reader (zero PDF.js) + pure-Go <code>pdfcpu</code> Pro PDF Suite (Split/Subsets, Organizer, Bates Numbering, Visual E-Sign, Redact, AES-256).' },
            { title: 'ABBYY FineReader / NAPS2 / FreeOCR', body: 'Replaced by Scan &amp; OCR: Phone Link / USB Webcam capture, WIA/TWAIN/NAPS2/SANE 300 DPI acquisition, zero-install Windows Built-in OCR + Tesseract OCR → EPUB 3 XHTML.' },
            { title: 'ONIXEDIT / Excel ISBN Trackers', body: 'Replaced by Studio’s ONIX for Books 2.1/3.0 Importer, Multi-Edition Editor, GS1 ISBN-13 validator, Dewey Decimal (DDC) field, and SQLite Micropublisher CRM.' },
            { title: 'GitHub Desktop / Microsoft OneNote', body: 'Replaced by the built-in Git &amp; Diff SCM tab + OneNote-style SQLite Studio Notes preserved across file moves/renames via path + filename + SHA-256/MD5 checksums.' },
          ])}
        </div>
      `;

    case 'ebook-guide':
      return `
        <div class="mini-card help-card">
          <h3>02 · The Complete Guide to E-Books — Formats, History &amp; Architecture</h3>
          <p class="help-p">Over the last two decades, dozens of proprietary e-book formats came and went (Sony <code>.lrx</code>, Newton <code>.pkg</code>, Archos <code>.aeh</code>, Apple <code>.ibooks</code>, legacy Amazon <code>.mobi</code> / KF7). Today, <strong>EPUB</strong> (governed by the W3C) is the universal open publishing standard accepted by <strong>Amazon KDP</strong> (which now ingests EPUB directly rather than MOBI!), <strong>Apple Books</strong>, <strong>Google Play Books</strong>, <strong>Kobo</strong>, <strong>Barnes &amp; Noble</strong>, <strong>Draft2Digital</strong>, <strong>Smashwords</strong>, and public libraries worldwide.</p>
          ${kvList([
            { title: 'Reflowable EPUB (Gold Standard for Prose)', badge: 'Recommended', badgeClass: 'clean', body: 'Text reflows dynamically across any screen size, font choice, magnification (50%–300%), night mode, or screen reader. Use for novels, non-fiction, theology, history, essays, and poetry.' },
            { title: 'Fixed-Layout EPUB (FXL)', badge: 'Special Cases Only', badgeClass: 'warn', body: 'Pixel-locked pages meant strictly for children’s picture books, graphic novels, or coffee-table art books. Avoid FXL for prose — it breaks accessibility and frustrates phone/e-ink readers.' },
            { title: 'PDF (Portable Document Format)', badge: 'Print & Archival', badgeClass: 'muted', body: 'Designed to freeze exact physical pages for print-on-demand (5×8″ trade paperbacks, hardbacks), legal filings (Bates numbering), and scholarly handouts — not a substitute for reflowable e-books.' },
            { title: 'CBZ & XPS / OpenXPS', badge: 'Niche Readers Built In', badgeClass: 'muted', body: 'CBZ (ZIP archive of numbered images + <code>ComicInfo.xml</code>) is the open standard for digital comics &amp; manga; XPS/OpenXPS is Microsoft’s XML fixed-page format. Studio reads both natively.' },
          ])}
        </div>

        <div class="mini-card help-card">
          <h3>Inside an EPUB Archive (OCF 3.3 &amp; 2.0.1 Anatomy)</h3>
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
    ├── images/cover.jpg     # Cover art & interior illustrations (RGB, 1600×2560 cover)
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
            <li><strong>Cover &amp; Image Hygiene</strong>: Export covers in <strong>sRGB</strong> JPEG at <code>1600×2560 px</code> (1:1.6 ratio), keep interior images under <code>4 MB</code> / 4 MP, and test greyscale legibility in Kindle Paperwhite mode.</li>
          </ul>
        </div>

        <div class="mini-card help-card">
          <h3>Subtle Legacy Support: Dual EPUB 2.0.1 &amp; EPUB 3.3 Craftsmanship</h3>
          ${callout('best', 'Graceful Backwards Compatibility for Literary & Academic Houses', 'Many readers, libraries, and specialist houses (like <strong>Oxford eBooks</strong>) still serve older Adobe Digital Editions (RMSDK), Sony Reader, legacy Kobo, and early Kindle hardware alongside modern Apple Books and KDP apps. Studio supports both worlds effortlessly:')}
          <ul class="help-list">
            <li><strong>Hybrid EPUB 3.3 + Legacy NCX/Guide</strong>: Keep <code>"enableNcx": true</code> and <code>"enableGuide": true</code> in <code>metadata.json</code> so your EPUB 3.3 package includes both modern <code>toc.xhtml</code> landmarks AND legacy <code>toc.ncx</code> / OPF <code>&lt;guide&gt;</code> navigation.</li>
            <li><strong>First-Class EPUB 2.0.1 Mode</strong>: Set <code>"epubVersion": "2.0.1"</code> in <code>metadata.json</code> for pure XHTML 1.1 / OPF 2.0.1 backlist editions — Studio’s Pre-Flight engine automatically adapts (accepting XHTML 1.1 DOCTYPEs, skipping EPUB-3-only <code>epub:type</code> notices, and flagging EPUB-2 hazards like WebP images).</li>
            <li><strong>Legacy-Safe Book CSS (RMSDK &amp; Older Kindle)</strong>: Keep narrative prose CSS grounded in reliable CSS 2.1 properties (<code>margin</code>, <code>text-indent</code>, <code>page-break-after: avoid</code>). Avoid relying on CSS Grid, Flexbox, or CSS variables (<code>var(--...)</code>) for essential book layout.</li>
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
          ${kvList([
            { title: '<code>PRE-XML-002 → RSC-005</code> · Forbidden HTML Named Entities or Bare &amp;', badge: 'Error', badgeClass: 'err', body: 'Flags <code>&amp;nbsp;</code>, <code>&amp;mdash;</code>, <code>&amp;copy;</code>, or unescaped <code>&amp;</code>. <strong>Fix:</strong> Use UTF-8 characters (—, “, ”) or numeric entities (<code>&amp;#160;</code>) and escape bare <code>&amp;</code> as <code>&amp;amp;</code>.' },
            { title: '<code>PRE-XML-001 → RSC-005</code> · Malformed XML / Unclosed Void Tags', badge: 'Error', badgeClass: 'err', body: 'Flags unclosed <code>&lt;br&gt;</code>, <code>&lt;hr&gt;</code>, <code>&lt;img&gt;</code>, or mismatched closing tags at exact Line &amp; Column. <strong>Fix:</strong> Self-close void tags (<code>&lt;br /&gt;</code>, <code>&lt;img ... /&gt;</code>).' },
            { title: '<code>PRE-XML-003 → HTM-004</code> · Missing XHTML / EPUB XML Namespaces', badge: 'Error', badgeClass: 'err', body: 'Checks <code>xmlns="http://www.w3.org/1999/xhtml"</code> and <code>xmlns:epub="http://www.idpf.org/2007/ops"</code> whenever <code>epub:type</code> is used.' },
            { title: '<code>PRE-LINK-001 → RSC-007</code> · Broken Local Links &amp; Windows Case Mismatch', badge: 'Error', badgeClass: 'err', body: 'ZIP/EPUB paths are strictly case-sensitive even when Windows opens both! Studio checks actual disk casing via <code>os.ReadDir</code> and flags <code>Cover.jpg</code> vs <code>cover.jpg</code> early.' },
            { title: '<code>PRE-LINK-002 → RSC-012</code> · Broken Internal #Fragment Anchors', badge: 'Error', badgeClass: 'err', body: 'Checks every same-file and cross-chapter <code>#section-id</code> against real <code>id="..."</code> targets.' },
            { title: '<code>PRE-LINK-004 → ARCH-001</code> · Link Rot / Missing Web Archive Backup', badge: 'Info', badgeClass: 'muted', body: 'Flags external <code>http(s)://</code> links lacking a companion <code>web.archive.org</code> or <code>archive.today</code> (<code>.today/.is/.ph/.fo/.li/.md/.vn</code>) snapshot.' },
            { title: '<code>PRE-XHTML-001 / 002 → RSC-005</code> · Duplicate or Invalid IDs', badge: 'Error', badgeClass: 'err', body: 'Every <code>id</code> in an XHTML file must be unique and begin with a letter or underscore.' },
            { title: '<code>PRE-XHTML-003 → RSC-005</code> · Obsolete HTML4 Elements', badge: 'Error', badgeClass: 'err', body: 'Flags <code>&lt;font&gt;</code>, <code>&lt;center&gt;</code>, <code>&lt;big&gt;</code>, <code>&lt;strike&gt;</code>, <code>&lt;tt&gt;</code>. Replace with semantic XHTML + CSS.' },
            { title: '<code>PRE-XHTML-004 → HTM-009</code> · Missing or Empty &lt;title&gt;', badge: 'Warning', badgeClass: 'warn', body: 'Every chapter needs a non-empty <code>&lt;title&gt;</code> inside <code>&lt;head&gt;</code> matching its <code>&lt;h1&gt;</code>.' },
            { title: '<code>PRE-A11Y-001 / 002 → ACC-001/002</code> · Missing alt &amp; Heading Skips', badge: 'Warning', badgeClass: 'warn', body: 'Checks every <code>&lt;img&gt;</code> for <code>alt="..."</code> and ensures sequential headings (<code>h1 → h2 → h3</code>).' },
            { title: '<code>PRE-CSS-001 / 002 → CSS-008/001</code> · CSS Braces, Missing url(...) &amp; Unsafe Rules', badge: 'Error / Warn', badgeClass: 'warn', body: 'Catches unbalanced <code>{ }</code>, broken <code>@font-face url(...)</code>, <code>position: fixed</code>, CSS <code>direction:</code>, and external <code>@import</code>.' },
            { title: '<code>PRE-EPUB-002 → PKG-009</code> · Spaces or Non-ASCII in Filenames', badge: 'Warning', badgeClass: 'warn', body: 'Use clean lowercase ASCII filenames (<code>chapter-01.xhtml</code>) so older e-readers never choke.' },
          ])}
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
          <h3>E-Reader Fonts (Kindle, Apple Books, Google Play) &amp; Official Download Links</h3>
          <p class="help-p">Both Studio’s <strong>EPUB Reader</strong> and live <strong>XHTML Previewer</strong> include full font presets for <strong>Google Play Books</strong> (bundled SIL OFL <strong>Literata</strong>), <strong>Amazon Kindle</strong> (<strong>Bookerly</strong>, <strong>PMN Caecilia</strong>, <strong>Amazon Ember</strong>, Baskerville, Palatino, Futura, OpenDyslexic), <strong>Apple Books</strong> (<strong>New York</strong>, <strong>San Francisco / SF Pro</strong>, Iowan Old Style, Athelas, Charter, Seravek, Hoefler Text, Georgia), plus latest <strong>Garamontio</strong> and <strong>Gentium Plus</strong>. Proprietary platform fonts activate automatically the instant you install them on Windows/macOS!</p>
          ${kvList([
            { title: 'Amazon Kindle &amp; Alexa Developer Fonts (Bookerly &amp; Amazon Ember)', badge: 'Official Amazon Download', badgeClass: 'clean', body: 'Download official <strong>Bookerly</strong> (excellent Polytonic Greek support ✓) and <strong>Amazon Ember</strong> from Amazon’s Alexa Developer Typography Guidelines, install locally, and select them in Studio’s Reader &amp; Previewer. <button type="button" class="small-btn" style="margin-left:6px" data-help-url="https://developer.amazon.com/en-US/alexa/branding/echo-guidelines/identity-guidelines/typography">Download Amazon Fonts ↗</button>' },
            { title: 'Apple Developer Fonts for UI Testing (New York &amp; San Francisco / SF Pro)', badge: 'Official Apple Download', badgeClass: 'clean', body: 'Download Apple’s <strong>New York</strong> (Apple Books default serif) and <strong>SF Pro / San Francisco</strong> directly from Apple Developer Fonts for realistic Apple Books proofing. <button type="button" class="small-btn" style="margin-left:6px" data-help-url="https://developer.apple.com/fonts/">Download Apple Fonts ↗</button>' },
            { title: 'Google Play Books — Literata (Already Bundled in Studio!)', badge: 'SIL OFL · Bundled ✓', badgeClass: 'clean', body: 'Studio already bundles variable SIL OFL <strong>Literata</strong> (complete Polytonic Greek &amp; Esperanto coverage ✓) as the default serif fallback — you can also download standalone copies from Google Fonts. <button type="button" class="small-btn" style="margin-left:6px" data-help-url="https://fonts.google.com/specimen/Literata">Google Fonts: Literata ↗</button>' },
            { title: 'SIL Gentium Plus &amp; Latest Garamontio (EB Garamond Heritage)', badge: 'SIL OFL · Scholarly', badgeClass: 'muted', body: 'Install <strong>Gentium Plus</strong> for gold-standard Polytonic Greek &amp; biblical linguistics, or install the latest <strong>Garamontio</strong> / <strong>EB Garamond</strong> release — Studio’s EPUB Reader &amp; Previewer pick them up automatically. <button type="button" class="small-btn" style="margin-left:6px" data-help-url="https://software.sil.org/gentium/">SIL Gentium Plus ↗</button> <button type="button" class="small-btn" style="margin-left:4px" data-help-url="https://fonts.google.com/specimen/EB+Garamond">EB Garamond ↗</button>' },
          ])}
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

    case 'greek-scripts':
      return `
        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">07 · Monotonic vs. Polytonic Greek — History, Liturgy &amp; Marks 101</h3>
            <button type="button" class="small-btn" data-help-act="charmap">Ω Open Character Map &amp; Hyperglot</button>
          </div>
          <p class="help-p">For more than 2,000 years, Greek was written in <strong>polytonic</strong> orthography — a remarkably consistent phonological notation invented by Alexandrian scholars (traditionally <strong>Aristophanes of Byzantium</strong>, c. 200 BCE) to preserve the exact pitch contours and aspiration of Classical and Hellenistic Greek as spoken Greek evolved.</p>
          <ul class="help-list">
            <li><strong>The 1982 Monotonic Reform</strong>: In 1982 (Presidential Decree 297/1982), the Greek state officially replaced polytonic with <strong>monotonic Greek</strong> (<code>xml:lang="el"</code>) for government, schools, and modern everyday publishing. Monotonic stripped away every breathing and pitch distinction, keeping just a single stress mark — the <strong><em>tonos</em></strong> (<code>´</code>, e.g. <code>ά έ ή ί ό ύ ώ</code>) — plus the <em>diaeresis</em> (<code>¨</code>) when two vowels must be pronounced separately.</li>
            <li><strong>Where Polytonic Lives On Today</strong>: Even after 1982, polytonic was never abandoned! It is faithfully maintained by the <strong>Greek Orthodox Church &amp; liturgical publishing</strong>, traditionalist literary presses, classical scholars, and historic Greek newspapers such as the Athens daily <strong><em>Estia</em></strong> (<em>Εστία</em>), which famously continues printing in polytonic orthography.</li>
            <li><strong>Why Polytonic Still Matters Enormously for Publishers</strong>: Over two millennia of foundational human literature — Homer, Hesiod, Sophocles, Plato, Aristotle, Thucydides, the <strong>Septuagint (LXX)</strong>, the <strong>Koine Greek New Testament</strong>, the Church Fathers, and Byzantine historians — is documented in <strong>polytonic Greek</strong> (<code>xml:lang="grc"</code>). Removing polytonic marks collapses grammatical distinctions (e.g. <code>ἦν</code> vs <code>ἥν</code>, <code>εἰς</code> vs <code>εἷς</code>, <code>αὐτῇ</code> vs <code>αὕτη</code>)!</li>
          </ul>
          ${callout('best', 'Polytonic as Musical Notation — Consistent Phonology', 'Think of polytonic Greek diacritics like <strong>musical notation printed above the vowels</strong>: whereas modern English uses stress loudness, Ancient Greek had a genuine <em>musical pitch accent</em> (high, low, and rising-falling tones) plus explicit aspiration. Once you learn the 6 symbols below, polytonic orthography is extraordinarily logical and consistent.')}

          <h4 style="margin:12px 0 6px;font-size:12.5px;color:var(--accent)">Eras of Greek &amp; Pre-Greek Aegean Scripts (Minoan, Linear A/B &amp; the Phaistos Disc)</h4>
          <p class="help-p">Greek writing spans more than three and a half millennia — and rests atop mysterious <strong>Pre-Greek Aegean scripts</strong> that predate the Greek alphabet by over a thousand years. Note that there are only two diacritic systems for the Greek alphabet (<strong>polytonic</strong> and <strong>monotonic</strong>), yet <em>monotonic / unaccented Greek</em> itself spans distinct historical eras:</p>
          ${kvList([
            { title: 'Pre-Greek Aegean: Minoan Cretan Hieroglyphs &amp; Linear A (<code>U+10600–U+1077F</code>)', badge: 'Undeciphered · Pre-Greek', badgeClass: 'warn', body: 'Used by the Bronze Age Minoan civilisation on Crete (c. 1800–1450 BCE). Linear A records a non-Greek Minoan language and remains undeciphered to this day.' },
            { title: 'The Mysterious Phaistos Disc (<code>U+101D0–U+101FF</code>)', badge: 'Undeciphered · Earliest Stamped Type!', badgeClass: 'warn', body: 'Discovered in 1908 at the Minoan palace of Phaistos on Crete (c. 1700 BCE): a fired clay disc stamped on both sides in a spiral with 45 unique signs impressed via pre-formed punches — arguably humanity’s earliest surviving movable-type stamp artifact! Encoded in Unicode, still undeciphered.' },
            { title: 'Mycenaean Linear B (<code>U+10000–U+100FF</code>) &amp; Cypriot Syllabary (<code>U+10800–U+1083F</code>)', badge: 'Earliest Greek · 1952 Decipherment', badgeClass: 'clean', body: 'Deciphered by Michael Ventris &amp; John Chadwick in 1952, proving Linear B tablets (c. 1450–1200 BCE) were written in an archaic syllabic form of Greek five centuries before Homer.' },
            { title: 'Archaic &amp; Classical Unaccented Alphabet (c. 800–200 BCE)', badge: 'Pre-Polytonic Era', body: 'Adapted from Phoenician — earliest inscriptions ran right-to-left or <em>boustrophedon</em> (“as the ox ploughs”, alternating line direction), written in ALL-CAPS with no accents, breathings, or word spaces.' },
            { title: 'Alexandrian / Koine / Byzantine Polytonic Era (c. 200 BCE – 1982 CE)', badge: 'Polytonic Orthography', badgeClass: 'clean', body: 'Aristophanes of Byzantium introduced breathings and pitch accents like musical notation; later Byzantine minuscule scribes unified lowercase letters with full polytonic marks (preserved today in <em>Estia</em>, the Orthodox liturgy, and all Ancient/Koine editions).' },
            { title: 'Modern Monotonic Eras (Informal 20th c. → Official 1982 Reform)', badge: 'Monotonic (Tonos Only)', body: 'After decades of debate between archaising <em>Katharevousa</em> and spoken <em>Dimotiki</em>, the 1982 reform made monotonic (<code>xml:lang="el"</code>) official — keeping only the single <em>tonos</em> (<code>´</code>) and diaeresis (<code>¨</code>).' },
          ])}

          <h4 style="margin:12px 0 6px;font-size:12.5px;color:var(--accent)">Unicode Greek Blocks &amp; E-Reader Font Coverage</h4>
          ${kvList([
            { title: 'Essential Unicode Blocks for Greek &amp; Aegean Scripts', body: '<strong>Greek and Coptic</strong> (<code>U+0370–U+03FF</code> — monotonic &amp; base alphabet), <strong>Greek Extended</strong> (<code>U+1F00–U+1FFF</code> — NFC precomposed polytonic breathings, pitch accents &amp; iota subscripts), <strong>Ancient Greek Numbers</strong> (<code>U+10140–U+1018F</code>), <strong>Linear B</strong> (<code>U+10000–U+100FF</code>), <strong>Phaistos Disc</strong> (<code>U+101D0–U+101FF</code>), and <strong>Linear A</strong> (<code>U+10600–U+1077F</code>).' },
            { title: 'Literata (Google Play Books — Bundled in Studio)', badge: 'Polytonic Greek ✓', badgeClass: 'clean', body: 'Supports both monotonic AND full Polytonic Greek Extended cleanly out of the box — Studio’s default bundled serif!' },
            { title: 'Bookerly (Amazon Kindle)', badge: 'Polytonic Greek ✓', badgeClass: 'clean', body: 'Amazon’s flagship Kindle serif includes remarkably solid Polytonic Greek support — download from Amazon Alexa Developer Typography to proof locally in Studio.' },
            { title: 'Apple Books New York (macOS / iOS)', badge: 'Verify Polytonic in Hyperglot', badgeClass: 'warn', body: 'Crisp Latin &amp; monotonic Greek, but check exact <strong>Greek Extended (<code>U+1F00–U+1FFF</code>)</strong> coverage on your installed version using Studio’s <strong>Character Map → Check Font File…</strong>; for scholarly Ancient/Koine Greek EPUBs, embed SIL OFL <strong>Literata</strong>, <strong>Gentium Plus</strong>, or <strong>Vollkorn</strong> so every reader renders breathings flawlessly.' },
          ])}

          <h4 style="margin:12px 0 6px;font-size:12.5px;color:var(--accent)">Polytonic Marks 101 — Complete Field Guide</h4>
          ${kvList([
            { title: '1. Smooth Breathing — Psilī (ψιλή · <code>᾽</code> · e.g. <code>ἀ ἐ ἠ ἰ ὀ ὐ ὠ</code>)', badge: 'No /h/ sound', body: 'Placed over an initial vowel (or second vowel of an initial diphthong) to indicate a clean, unaspirated vowel onset — e.g. <code>ἀρχή</code> (<em>arkhē</em>, “beginning”).' },
            { title: '2. Rough Breathing — Daseîa (δασεῖα · <code>῾</code> · e.g. <code>ἁ ἑ ἡ ἱ ὁ ὑ ὡ ῥ</code>)', badge: 'Initial /h/', body: 'Indicates an aspirated <code>/h/</code> before the vowel (and on initial rho <code>ῥ</code>, giving English <code>rh-</code>!). Source of English <em>h-</em> in <code>ἱστορία</code> (history), <code>ἁρμονία</code> (harmony), <code>ῥυθμός</code> (rhythm), <code>ὕδωρ</code> (hydro-).' },
            { title: '3. Acute Accent — Oxeîa (ὀξεῖα · <code>´</code> · e.g. <code>ά έ ή ί ό ύ ώ</code>)', badge: 'Rising Pitch', body: 'Like a high musical note: raised pitch on one of the last three syllables of a word (e.g. <code>λόγος</code>, <em>lógos</em>). Can combine with a breathing on the same letter (<code>ἄ</code>, <code>ἅ</code>).' },
            { title: '4. Grave Accent — Bareîa (βαρεῖα · <code>`</code> · e.g. <code>ὰ ὲ ὴ ὶ ὸ ὺ ὼ</code>)', badge: 'Lowered Pitch', body: 'Replaces a final-syllable acute when another accented word immediately follows in connected speech (e.g. <code>πρὸς τὸν θεόν</code> — lowering the pitch smoothly into the next word).' },
            { title: '5. Circumflex — Perispōménē (περισπωμένη · <code>῀</code> / <code>ˆ</code> · e.g. <code>ᾶ ῆ ῖ ῦ ῶ</code>)', badge: 'Rise–Fall Slur', body: 'Occurs ONLY on long vowels or diphthongs on the last two syllables: the voice rises and falls within a single long vowel like a two-note musical slur (e.g. <code>ἦν</code>, <code>φῶς</code>, <code>αὐτοῦ</code>).' },
            { title: '6. Iota Subscript (<code>ᾳ ῃ ῳ</code>) &amp; Iota Adscript (<code>ᾼ ῌ ῼ</code>)', badge: 'Grammar Marker', body: 'A small historical iota tucked underneath long vowels <code>α, η, ω</code> (silent in Koine/Byzantine pronunciation, written beside capitals as adscript) that visibly marks dative singulars and subjunctive verbs (e.g. <code>ἐν ἀρχῇ</code>, “in [the] beginning”).' },
            { title: '7. Diaeresis — Dialytiká (διαλυτικά · <code>¨</code> · e.g. <code>ϊ ϋ ΐ ΰ</code>)', badge: 'Vowel Split', body: 'Shared by both polytonic and monotonic Greek: tells the reader to pronounce two adjacent vowels separately rather than merging them into a single diphthong (e.g. <code>Μωϋσῆς</code>, <em>Mō-y-sēs</em>).' },
            { title: 'EPUB &amp; Font Tip: Always Use NFC Precomposed Unicode (U+1F00–U+1FFF)', badge: 'Critical for E-Readers', badgeClass: 'warn', body: 'Never stack loose combining diacritics onto base Greek letters — older e-ink readers scatter them across the line! Use precomposed characters from the <strong>Greek Extended</strong> block (<code>U+1F00–U+1FFF</code>) and verify your font in Studio’s <strong>Hyperglot Character Map</strong> (bundled <strong>Literata</strong> supports polytonic Greek beautifully, as do Gentium Plus, Cardo, and Brill).' },
          ])}
        </div>

        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">In-Depth Koine Greek (ἡ κοινὴ διάλεκτος, c. 300 BCE–300 CE)</h3>
            <button type="button" class="small-btn" data-help-act="koine">☧ Open Koine SQLite Lexicon</button>
          </div>
          <p class="help-p"><strong>Koine Greek</strong> (“the common dialect”) was the international lingua franca of the Mediterranean and Near East following Alexander the Great’s conquests. Simplifying Classical Attic grammar into an extraordinarily clear, direct prose medium, Koine became the language of the <strong>Septuagint (LXX)</strong> (the Greek Old Testament translated in Alexandria, c. 250 BCE), the entire <strong>New Testament</strong>, Philo of Alexandria, Flavius Josephus, Epictetus, Marcus Aurelius’s <em>Meditations</em>, and tens of thousands of everyday letters, receipts, and contracts recovered from the <strong>Oxyrhynchus Papyri</strong>.</p>
          ${kvList([
            { title: 'Key Koine Shifts vs. Classical Attic', badge: 'Linguistics', body: 'Replacement of the optative mood with subjunctive, simpler verb forms, abundant compound prepositions, and the phonological shift known as <strong><em>itacism</em></strong> (vowels/diphthongs <code>η, ι, υ, ει, οι</code> gradually converging toward <code>/i/</code>, explaining why many early biblical manuscripts swap <code>εἰ/ἰ</code> or <code>οἱ/ὑ</code>).' },
            { title: 'Studio’s Built-in SQLite <code>koine_lexicon</code> Table (with Bible Verse Cross-Refs!)', badge: '89+ Terms · SQLite ✓', badgeClass: 'clean', body: 'Stores every term in <strong>polytonic Greek</strong> (<code>πνεῦμα</code>), <strong>accent-stripped Greek</strong> (<code>πνευμα</code>), and <strong>Latin transliteration</strong> (<code>pneuma</code> → “spirit, wind, breath”) alongside its Strong’s number (<code>G4151</code>), NT occurrence count, definition, and a dedicated <code>bible_verses</code> cross-reference column (e.g. <code>John 3:5–8; John 4:24; Rom 8:9–16; Gen 1:2 (LXX)</code>). Works automatically in spellcheck, EPUB/PDF Reader word lookup, and the Dictionaries tab!' },
            { title: 'Essential Koine Terms Publishers Encounter Daily', body: '<code>λόγος</code> (<em>logos</em>, word/reason — John 1:1), <code>πνεῦμα</code> (<em>pneuma</em>, spirit/breath — John 3:5–8), <code>ἀγάπη</code> (<em>agape</em>, self-giving love — 1 Cor 13), <code>χάρις</code> (<em>charis</em>, grace — Eph 2:8), <code>πίστις</code> (<em>pistis</em>, faith/trust — Heb 11:1), <code>μετάνοια</code> (<em>metanoia</em>, repentance/change of mind — Matt 3:8), <code>εὐαγγέλιον</code> (<em>euangelion</em>, good news/gospel — Mark 1:1), <code>ἐκκλησία</code> (<em>ekklesia</em>, assembly/church — Matt 16:18).' },
          ])}
        </div>

        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">In-Depth Coptic Greek / Coptic Script (Ⲙⲉⲧⲣⲉⲙ̀ⲛⲭⲏⲙⲓ)</h3>
            <button type="button" class="small-btn" data-help-act="coptic">Ⲁ Open Coptic SQLite Lexicon</button>
          </div>
          <p class="help-p"><strong>Coptic</strong> is the final, vocalised stage of the <strong>Ancient Egyptian language</strong> — descending directly from Hieroglyphs → Hieratic → Demotic — written using the <strong>24-letter Greek uncial alphabet</strong> supplemented by <strong>6 to 7 Demotic letters</strong> for Egyptian consonants that Greek lacked! Because Coptic wrote out vowels for the first time in Egyptian history, it unlocked Champollion’s decipherment of the Rosetta Stone and preserves both early Christian scripture and the Nag Hammadi codices.</p>
          ${kvList([
            { title: 'The 7 Demotic Letters Added to the Greek Alphabet', badge: 'U+03E2–U+03EF', badgeClass: 'clean', body: '<code>Ϣ ϣ</code> (<em>shai</em>, /ʃ/ “sh”), <code>Ϥ ϥ</code> (<em>fai</em>, /f/), <code>Ϧ ϧ</code> (<em>khai</em>, /x/ in Bohairic), <code>Ϩ ϩ</code> (<em>hori</em>, /h/), <code>Ϫ ϫ</code> (<em>janja</em>, /dʒ/ or /tʃ/), <code>Ϭ ϭ</code> (<em>chima</em>, /kʲ/ or /tʃ/), and <code>Ϯ ϯ</code> (<em>ti</em>, /ti/ ligature). Core Coptic letters live in Unicode block <strong>Coptic</strong> (<code>U+2C80–U+2CFF</code>, disunified from Greek in Unicode 4.1!).' },
            { title: 'Two Principal Dialects: Sahidic vs. Bohairic', badge: 'xml:lang="cop"', body: '<strong>Sahidic</strong> (Upper Egypt / Thebes) was the classical literary &amp; monastic dialect of St. Anthony, St. Shenoute, early Coptic Bible translations, and the Nag Hammadi library. <strong>Bohairic</strong> (Nile Delta / Alexandria) became the enduring liturgical language of the <strong>Coptic Orthodox Church</strong>, still chanted across Egypt and the diaspora today.' },
            { title: 'Pioneers of the Bound Codex (ϫⲱⲱⲙⲉ, jōōme)', badge: 'Book History', body: 'Egyptian Coptic bookbinders invented the leather-sewn multi-quire <strong>codex</strong> (the ancestor of every modern book and EPUB!) — transitioning humanity from fragile papyrus scrolls to flip-open, indexed pages.' },
            { title: 'Studio’s Built-in SQLite <code>coptic_lexicon</code> Table &amp; Fonts', badge: '48+ Terms · SQLite ✓', badgeClass: 'clean', body: 'Includes native Egyptian vocabulary (<code>ⲛⲟⲩⲧⲉ</code> <em>noute</em> = God, <code>ϣⲁϫⲉ</code> <em>shaje</em> = word, <code>ⲟⲩⲟⲉⲓⲛ</code> <em>ouoein</em> = light, <code>ⲱⲛϩ</code> <em>ōnh</em> = life, <code>ϫⲱⲱⲙⲉ</code> <em>jōōme</em> = book/codex) alongside Greek loanwords adopted directly into Coptic (<code>ⲡⲛⲉⲩⲙⲁ</code> <em>pneuma</em>, <code>ⲗⲟⲅⲟⲥ</code> <em>logos</em>, <code>ⲁⲅⲁⲡⲏ</code> <em>agapē</em>). For Coptic EPUBs, embed SIL OFL <strong>Antinoou</strong> or <strong>Noto Sans Coptic</strong>.' },
          ])}
        </div>

        <div class="mini-card help-card">
          <h3>Cyrillic — History, Regional Letterforms &amp; Non-Slavic Cyrillic</h3>
          <p class="help-p">Created in the <strong>First Bulgarian Empire (Preslav Literary School, c. 890s CE)</strong> by disciples of Saints Cyril and Methodius (notably St. Clement of Ohrid and St. Naum), Cyrillic succeeded the earlier <strong>Glagolitic</strong> alphabet (<code>U+2C00–U+2C5F</code>) by adapting Greek uncial letters (<code>А, В, Г, Д, Е, И, К, Л, М, Н, О, П, Р, С, Т, Ф, Х</code>) and adding Slavonic characters (<code>Б, Ж, Ч, Ш, Щ, Ъ, Ы, Ь, Ю, Я</code>). In 1708–1710, Peter the Great introduced the Westernised <em>Civil Script</em> (<em>Grazhdanka</em>) for secular books while Church Slavonic retained traditional <em>Poluustav</em> forms.</p>
          ${kvList([
            { title: 'Bulgarian Cyrillic (<code>xml:lang="bg"</code>) — Closest to Greek!', badge: 'Humanist Forms · locl ✓', badgeClass: 'clean', body: 'Modern Bulgarian typography is the <strong>closest living Cyrillic form to Greek</strong>: rather than boxy Russian small-cap shapes, Bulgarian upright lowercase uses warm calligraphic ascenders &amp; descenders (<code>в, г, д, з, и, й, к, л, н, п, т, ц, ш, щ, ю</code> — e.g. peaked <code>л</code> like Greek <code>λ</code>, rounded <code>в</code>, cursive-shaped <code>д</code>, <code>п</code>, <code>т</code>). Always tag <code>xml:lang="bg"</code> and use a <code>locl</code>-aware font like bundled <strong>Literata</strong>!' },
            { title: 'Serbian &amp; Macedonian Cyrillic (<code>xml:lang="sr"</code> / <code>"mk"</code>)', badge: 'Vuk Karadžić Reform · locl ✓', badgeClass: 'clean', body: 'Shaped by Vuk Karadžić’s 1818 phonetic reform (“write as you speak”), introducing unique letters <code>Ђ ђ, Ј ј, Љ љ, Њ њ, Ћ ћ, Џ џ</code> (plus Macedonian <code>Ѓ ѓ, Ѕ ѕ, Ќ ќ</code>) and distinctive italic <code>locl</code> forms for <code>б, г, д, п, т</code> (e.g. italic <code>т</code> looks like a stroked <code>ɯ̄</code>). Serbian is uniquely digraphic across Cyrillic and Latin (<em>Gajica</em>).' },
            { title: 'Russian Cyrillic (<code>xml:lang="ru"</code>) &amp; Pre-1918 Liturgical', badge: '33 Letters + Historical', body: 'Standard modern Russian uses 33 letters including <code>Ё ё</code> (keep the dots in learner, children’s, and reference editions!), <code>Ы ы</code>, <code>Э э</code>, hard sign <code>Ъ</code>, and soft sign <code>Ь</code>. Orthodox liturgical and pre-revolutionary reprints preserve pre-1918 letters: <code>ѣ</code> (yat), <code>і</code> (decimal i), <code>ѳ</code> (fita), and <code>ѵ</code> (izhitsa).' },
            { title: 'Ukrainian (<code>xml:lang="uk"</code>) &amp; Belarusian (<code>xml:lang="be"</code>)', badge: 'Unique Letters', body: 'Ukrainian uses 33 letters with unique <code>Ґ ґ</code> (hard /g/ vs fricative <code>Г г</code>), <code>Є є</code>, <code>І і</code>, <code>Ї ї</code>, and hard apostrophe <code>’</code> (omitting Russian <code>ё, ъ, ы, э</code>). Belarusian features unique short-u <code>Ў ў</code> alongside <code>І і</code>.' },
            { title: 'Non-Slavic Cyrillic — Mongolian (Before Switching Back to Vertical Script!)', badge: 'mn-Cyrl → mn-Mong', badgeClass: 'warn', body: 'Cyrillic spread widely across non-Slavic languages in Central Asia, the Caucasus, and Siberia using extended Unicode blocks (<code>U+0500–U+052F</code>). <strong>Mongolian</strong> adopted Cyrillic in 1941 (adding two unique rounded vowels <code>Ө ө</code> and <code>Ү ү</code>), powering nearly all modern Mongolian print &amp; digital publishing — even as Mongolia transitions back toward its historic vertical <strong>Traditional Mongolian script</strong> (<em>Hudum Mongol Bichig</em>, <code>U+1800–U+18AF</code>, official dual-script government use from 2025!). Other major non-Slavic Cyrillic languages include <strong>Kazakh</strong> (<code>Ә, Ғ, Қ, Ң, Ө, Ұ, Ү, Һ, І</code>), <strong>Kyrgyz</strong>, <strong>Tajik</strong> (an Iranic/Persian language in Cyrillic: <code>Ғ, Ӣ, Қ, Ӯ, Ҳ, Ҷ</code>), <strong>Tatar</strong>, <strong>Sakha/Yakut</strong>, and <strong>Abkhaz</strong>.' },
          ])}
        </div>

        <div class="mini-card help-card">
          <h3>Latin, Hebrew, Arabic &amp; CJKV Typesetting</h3>
          ${kvList([
            { title: 'Latin &amp; Extended Scripts (<code>en-GB</code>, <code>en-US</code>, <code>eo</code>, <code>fr</code>, <code>de</code>, <code>es</code>, <code>it</code>)', body: 'Declare accurate BCP-47 <code>xml:lang</code> so hyphenation and NVDA speech synthesisers switch properly. Wrap foreign loan words in <code>&lt;em xml:lang="fr"&gt;</code> and verify diacritics (Esperanto <code>ĉ ĝ ĥ ĵ ŝ ŭ</code>, guillemets <code>« »</code>, <code>ß</code>) in Hyperglot.' },
            { title: 'Hebrew (<code>xml:lang="he" dir="rtl"</code>)', body: 'Always set HTML <code>dir="rtl"</code> (never CSS <code>direction: rtl</code>). Note <em>Yod</em> (<code>י</code>, resembling an apostrophe and the calligraphic root of Hebrew strokes), <em>niqqud</em> vowel points, cantillation marks (<em>te’amim</em>), and respectful rendering of the Tetragrammaton (<code>יהוה</code>).' },
            { title: 'Arabic (<code>xml:lang="ar" dir="rtl"</code>)', body: 'Set HTML <code>dir="rtl"</code>. Distinguish <em>Naskh</em> (legible book body text) from <em>Kufic</em> (geometric display headings), understand <em>Kashida</em> (<code>ـ</code>) baseline elongation, 3-consonant trilateral roots (e.g. <em>k-t-b</em> = write/book), and Eastern (<code>٠١٢٣٤٥٦٧٨٩</code>) vs Western Arabic numerals.' },
            { title: 'CJKV — Chinese, Japanese, Korean &amp; Vietnamese (<code>zh-Hans</code>, <code>zh-Hant</code>, <code>ja</code>, <code>ko</code>, <code>vi</code>)', body: 'Tag exact regional BCP-47 locales so Unicode’s unified Hanzi / Kanji / Hanja / Chữ Hán codepoints pick the correct regional stroke variant. See the full CJKV Top-30 Hanzi, Hangul 101, and Simplified vs. Traditional Chinese guide below!' },
          ])}
          ${codeBlock('Proper Polytonic Greek & Inline RTL Hebrew/Arabic Markup in EPUB 3.3', 'xhtml', SAMPLE_POLYTONIC_XHTML)}
        </div>

        <div class="mini-card help-card">
          <h3>CJKV — Top 30 Most Used Hanzi Across Chinese, Japanese, Korean &amp; Vietnamese</h3>
          <p class="help-p">Across East Asia, classical Chinese characters — called <strong>Hanzi</strong> (漢字, China), <strong>Kanji</strong> (漢字, Japan), <strong>Hanja</strong> (漢字/한자, Korea), and <strong>Chữ Hán / Hán-Việt</strong> (漢字, historical Vietnam) — form a shared cultural and literary bedrock. Here are <strong>30 of the highest-frequency characters</strong> shared across all four traditions (with Mandarin <em>Pinyin</em> · Japanese <em>On/Kun</em> · Korean <em>Hanja</em> · Vietnamese <em>Hán-Việt</em>):</p>
          ${kvList([
            { title: '1. 一 (one) · 2. 二 (two) · 3. 三 (three)', body: '<code>一</code>: yī · ichi/hito · il (일) · nhất · <code>二</code>: èr · ni/futa · i (이) · nhị · <code>三</code>: sān · san/mi · sam (삼) · tam.' },
            { title: '4. 人 (person) · 5. 大 (big) · 6. 小 (small)', body: '<code>人</code>: rén · jin/hito · in (인) · nhân · <code>大</code>: dà · dai/ō · dae (대) · đại · <code>小</code>: xiǎo · shō/chii · so (소) · tiểu.' },
            { title: '7. 日 (sun / day) · 8. 月 (moon / month) · 9. 年 (year)', body: '<code>日</code>: rì · nichi/hi · il (일) · nhật · <code>月</code>: yuè · getsu/tsuki · wol (월) · nguyệt · <code>年</code>: nián · nen/toshi · nyeon (년) · niên.' },
            { title: '10. 中 (middle / centre) · 11. 上 (up / above) · 12. 下 (down / below)', body: '<code>中</code>: zhōng · chū/naka · jung (중) · trung · <code>上</code>: shàng · jō/ue · sang (상) · thượng · <code>下</code>: xià · ka/shita · ha (하) · hạ.' },
            { title: '13. 水 (water) · 14. 火 (fire) · 15. 山 (mountain)', body: '<code>水</code>: shuǐ · sui/mizu · su (수) · thủy · <code>火</code>: huǒ · ka/hi · hwa (화) · hỏa · <code>山</code>: shān · san/yama · san (산) · sơn.' },
            { title: '16. 木 (tree / wood) · 17. 金 (gold / metal) · 18. 土 (earth / soil)', body: '<code>木</code>: mù · moku/ki · mok (목) · mộc · <code>金</code>: jīn · kin/kane · geum (금) · kim · <code>土</code>: tǔ · do/tsuchi · to (토) · thổ.' },
            { title: '19. 口 (mouth) · 20. 心 (heart / mind) · 21. 手 (hand)', body: '<code>口</code>: kǒu · kō/kuchi · gu (구) · khẩu · <code>心</code>: xīn · shin/kokoro · sim (심) · tâm · <code>手</code>: shǒu · shu/te · su (수) · thủ.' },
            { title: '22. 天 (heaven / sky) · 23. 生 (life / birth) · 24. 行 (go / walk)', body: '<code>天</code>: tiān · ten/ama · cheon (천) · thiên · <code>生</code>: shēng · sei/ikiru · saeng (생) · sinh · <code>行</code>: xíng · kō/iku · haeng (행) · hành.' },
            { title: '25. 國 / 国 (country) · 26. 學 / 学 (study / learn) · 27. 書 / 书 (book / write)', body: '<code>國/国</code>: guó · koku/kuni · guk (국) · quốc · <code>學/学</code>: xué · gaku/manabu · hak (학) · học · <code>書/书</code>: shū · sho/kaku · seo (서) · thư.' },
            { title: '28. 文 (writing / culture) · 29. 道 (way / path) · 30. 和 (harmony / peace)', body: '<code>文</code>: wén · bun/fumi · mun (문) · văn · <code>道</code>: dào · dō/michi · do (도) · đạo · <code>和</code>: hé · wa/yawara · hwa (화) · hòa.' },
          ])}
        </div>

        <div class="mini-card help-card">
          <h3>Intro to Korean Hangul (한글) — Jamo into Unified Syllable Blocks (음절 · Eumjeol)</h3>
          <p class="help-p">Commissioned in 1443 and promulgated in 1446 by <strong>King Sejong the Great</strong> in the <em>Hunminjeongeum</em> (훈민정음, “The Proper Sounds for the Instruction of the People”), <strong>Hangul</strong> was explicitly engineered for <strong>universal mass literacy</strong> so ordinary citizens no longer needed years of elite Hanja study to read and write. As the 1446 preface famously declared: <em>“A wise person can learn it before the morning is over; even a slow learner can master it in ten days.”</em></p>
          ${kvList([
            { title: 'Featural Consonants — Drawn from Your Mouth &amp; Throat!', badge: '14 Basic Jamo', badgeClass: 'clean', body: 'Hangul’s basic consonant letters (<strong><em>jamo</em> · 자모</strong>) visually picture the speech organs that produce them: <code>ㄱ</code> (g/k — back of tongue blocking soft palate), <code>ㄴ</code> (n — tongue tip touching upper gum ridge), <code>ㅁ</code> (m — shape of closed lips), <code>ㅅ</code> (s — outline of a tooth), and <code>ㅇ</code> (silent/ng — open throat). Adding a single stroke marks aspiration (<code>ㄱ → ㅋ</code>, <code>ㄴ → ㄷ → ㅌ</code>, <code>ㅁ → ㅂ → ㅍ</code>)!' },
            { title: 'Philosophical Vowels — Sky, Earth &amp; Human', badge: '10 Basic Jamo', body: 'Every Hangul vowel combines just three strokes: a dot/short tick (originally <code>•</code>, Heaven), a horizontal bar (<code>ㅡ</code>, Earth), and a vertical line (<code>ㅣ</code>, Human) → giving <code>ㅏ</code> (a), <code>ㅓ</code> (eo), <code>ㅗ</code> (o), <code>ㅜ</code> (u), <code>ㅡ</code> (eu), <code>ㅣ</code> (i), plus an extra tick for <em>y-</em> glides (<code>ㅑ</code> ya, <code>ㅕ</code> yeo, <code>ㅛ</code> yo, <code>ㅠ</code> yu)!' },
            { title: 'How Jamo Stack into a Unified Syllable Block — Eumjeol (음절 / 글자)', badge: 'Modular Block Architecture', badgeClass: 'clean', body: 'Instead of writing letters strictly left-to-right like Latin, Hangul packs 2 to 4 <em>jamo</em> into a square, self-contained <strong>syllable block (<em>eumjeol</em>, 음절 — or <em>geulja</em>, 글자)</strong>: (1) Initial consonant (<em>choseong</em>), (2) Medial vowel (<em>jungseong</em> — placed to the right if vertical like <code>ㅏ</code>, or underneath if horizontal like <code>ㅗ</code>), and (3) Optional final consonant (<em>jongseong / batchim</em> 받침) underneath. Example: <code>ㅎ</code>(h) + <code>ㅏ</code>(a) + <code>ㄴ</code>(n) = <strong><code>한</code> (han)</strong>; <code>ㄱ</code>(g) + <code>ㅡ</code>(eu) + <code>ㄹ</code>(l) = <strong><code>글</code> (geul)</strong> → <strong><code>한글</code> (Hangul)</strong>!' },
            { title: 'EPUB &amp; Unicode Note (<code>xml:lang="ko"</code>)', body: 'Unicode encodes all 11,172 precomposed Hangul syllable blocks in <code>U+AC00–U+D7AF</code> (alongside individual Jamo in <code>U+1100–U+11FF</code>). Always store prose in <strong>NFC precomposed Hangul Syllables</strong> so every e-reader renders crisp blocks without broken combining stacks.' },
          ])}
        </div>

        <div class="mini-card help-card">
          <h3>Simplified Chinese (<code>zh-Hans</code>) vs. Traditional Chinese (<code>zh-Hant</code>)</h3>
          <p class="help-p">Speaking of literacy reforms: in the 1950s–1960s, the People’s Republic of China systematically reduced stroke counts across ~2,200 common characters to boost mass literacy — creating <strong>Simplified Chinese</strong> (简体字, <code>zh-Hans</code>, used in mainland China, Singapore, and Malaysia), while <strong>Traditional Chinese</strong> (繁體字 / 正體字, <code>zh-Hant</code>) remained the standard in Taiwan, Hong Kong, Macau, classical scholarship, and many overseas publishing houses.</p>
          ${kvList([
            { title: 'How Simplification Works (Concrete Side-by-Side Examples)', badge: 'Traditional → Simplified', body: '<code>愛 → 爱</code> (love — removed central heart 心), <code>書 → 书</code> (book — from cursive calligraphy), <code>國 → 国</code> (country — jade 玉 inside border), <code>學 → 学</code> (study), <code>龍 → 龙</code> (dragon), <code>體 → 体</code> (body — person 人 + root 本), <code>語 → 语</code> (language), <code>電 → 电</code> (electricity/lightning), <code>門 → 门</code> (gate/door), <code>漢 → 汉</code> (Han).' },
            { title: 'Systematic Radical Reductions', body: 'Entire recurring radicals were streamlined consistently: speech <code>言 → 讠</code> (<code>語→语, 說→说</code>), metal/gold <code>金 → 钅</code> (<code>銀→银, 鐵→铁</code>), silk <code>糹 → 纟</code> (<code>經→经, 紙→纸</code>), horse <code>馬 → 马</code>, bird <code>鳥 → 鸟</code>, gate <code>門 → 门</code>.' },
            { title: 'Publishing &amp; EPUB Gotcha: One-to-Many Mergers &amp; BCP-47 Tagging', badge: 'Critical for Typesetters', badgeClass: 'warn', body: 'Never blindly machine-convert Simplified → Traditional without human proofreading: several distinct Traditional characters merged into one Simplified form (e.g. <code>發</code> “emit/send” and <code>髮</code> “hair” both became <code>发</code>; <code>後</code> “after” and <code>后</code> “queen” both became <code>后</code>!). Always declare exact <code>xml:lang="zh-Hans"</code> or <code>xml:lang="zh-Hant"</code> in <code>&lt;html&gt;</code> and <code>content.opf</code> so Unicode Han Unification renders the proper regional glyph shapes (and consider vertical <code>writing-mode: vertical-rl</code> for traditional literary editions).' },
          ])}
        </div>
      `;

    case 'esperanto':
      return `
        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">08 · Esperanto — Introduction, 16 Rules &amp; Core Word List</h3>
            <button type="button" class="small-btn" data-help-act="dict">★ Open Esperanto Vortaro &amp; Predictor</button>
          </div>
          <p class="help-p">Published in Warsaw in 1887 by ophthalmologist <strong>L. L. Zamenhof</strong> under the pseudonym <em>Doktoro Esperanto</em> (“One Who Hopes”, symbolised by <em>La Verda Stelo</em> ★), Esperanto is the world’s most widely spoken constructed international auxiliary language. Built on a strictly phonetic 28-letter alphabet, completely regular grammar with zero irregular verbs, and productive agglutinative word-building, it has matured over more than a century into a vibrant global literary culture.</p>

          <h4 style="margin:12px 0 6px;font-size:12.5px;color:var(--accent)">The 16 Fundamental Rules (Fundamento de Esperanto, 1887 / 1905)</h4>
          <ol class="help-list">
            <li><strong>Article</strong> — One invariable definite article: <code>la</code> (no gender, plural, or case changes). No indefinite article.</li>
            <li><strong>Nouns</strong> — All nouns end in <code>-o</code>; plural adds <code>-j</code> (<code>-oj</code>); accusative (direct object) adds <code>-n</code> (<code>-on</code>, <code>-ojn</code>).</li>
            <li><strong>Adjectives</strong> — End in <code>-a</code> and agree with their noun in number and case (<code>bona libro</code>, <code>bonajn librojn</code>).</li>
            <li><strong>Numerals</strong> — <code>unu, du, tri, kvar, kvin, ses, sep, ok, naŭ, dek, cent, mil</code>. Ordinals add <code>-a</code> (<code>unua</code>); multiples <code>-obl-</code>; fractions <code>-on-</code>.</li>
            <li><strong>Pronouns</strong> — <code>mi, vi, li, ŝi, ĝi, si, ni, ili, oni</code>. Possessives add <code>-a</code> (<code>mia, via</code>); accusative adds <code>-n</code> (<code>min</code>).</li>
            <li><strong>Verbs</strong> — Never change for person or number: <code>-i</code> (infinitive), <code>-as</code> (present), <code>-is</code> (past), <code>-os</code> (future), <code>-us</code> (conditional), <code>-u</code> (imperative). Participles: <code>-ant/-int/-ont</code> (active), <code>-at/-it/-ot</code> (passive).</li>
            <li><strong>Adverbs</strong> — Derived adverbs end in <code>-e</code> (<code>bone</code> = well, <code>rapide</code> = quickly).</li>
            <li><strong>Prepositions</strong> — All prepositions govern the nominative (<code>al la domo</code>), unless showing motion toward (<code>-n</code>).</li>
            <li><strong>Phonetics</strong> — Strictly phonetic: every letter has one sound across 28 letters including <code>ĉ, ĝ, ĥ, ĵ, ŝ, ŭ</code>.</li>
            <li><strong>Stress</strong> — Word stress <em>always</em> falls on the second-to-last (penultimate) syllable (<code>li-BRO</code>, <code>es-pe-RAN-to</code>, <code>po-mar-BA-ro</code>).</li>
            <li><strong>Compounds</strong> — Words combine directly with the main (head) root last (<code>pom-arb-ar-o</code> = apple orchard, <code>vapor-ŝip-o</code> = steamship).</li>
            <li><strong>Negation</strong> — Only one negative per clause (<code>mi nenion vidis</code> = I saw nothing).</li>
            <li><strong>Direction</strong> — Accusative <code>-n</code> expresses motion toward a destination (<code>iri hejmen</code> = to go home).</li>
            <li><strong>Universal “je”</strong> — The preposition <code>je</code> is used whenever no specific preposition fits clearly (<code>je la tria horo</code>).</li>
            <li><strong>International Words</strong> — Shared international terms enter directly with Esperanto spelling and endings (<code>tipografio, teatro, biblioteko</code>).</li>
            <li><strong>Elision</strong> — In poetry, final noun <code>-o</code> and the <code>-a</code> of <code>la</code> may be elided with an apostrophe (<code>l’ esper’</code>).</li>
          </ol>

          <h4 style="margin:14px 0 6px;font-size:12.5px;color:var(--accent)">Upfront Core Word List (Baza Vortaro &amp; Publishing Terms)</h4>
          ${kvList([
            { title: 'Greetings &amp; Basics', body: '<code>saluton</code> (hello) · <code>dankon</code> (thank you) · <code>bonvolu</code> (please) · <code>jes</code> (yes) · <code>ne</code> (no) · <code>kaj</code> (and) · <code>sed</code> (but)' },
            { title: 'People &amp; Community', body: '<code>homo</code> (person) · <code>amiko</code> (friend) · <code>samideano</code> (fellow thinker / Esperantist) · <code>verkisto</code> (author) · <code>tradukisto</code> (translator) · <code>leganto</code> (reader)' },
            { title: 'Books &amp; Publishing', body: '<code>libro</code> (book) · <code>paĝo</code> (page) · <code>ĉapitro</code> (chapter) · <code>vortaro</code> (dictionary) · <code>eldonejo</code> (publishing house) · <code>librovendejo</code> (bookshop) · <code>tiparo</code> (typeface)' },
            { title: 'Nature &amp; Daily Life', body: '<code>domo</code> (house) · <code>hejmo</code> (home) · <code>akvo</code> (water) · <code>pano</code> (bread) · <code>pomo</code> (apple) · <code>pomarbo</code> (apple tree) · <code>pomarbaro</code> (apple orchard) · <code>malsanulejo</code> (hospital)' },
            { title: 'Core Verbs &amp; Qualities', body: '<code>legi</code> (read) · <code>skribi</code> (write) · <code>eldoni</code> (publish) · <code>korekti</code> (proofread) · <code>presi</code> (print) · <code>bona / malbona</code> (good / bad) · <code>espero</code> (hope) · <code>paco</code> (peace) · <code>stelo</code> (star)' },
          ], true)}

          <h4 style="margin:14px 0 6px;font-size:12.5px;color:var(--accent)">ASCII Orthography — X-System vs. Fundamento H-System</h4>
          <p class="help-p">When typing without Esperanto diacritics (<code>ĉ ĝ ĥ ĵ ŝ ŭ</code>), two conventions exist — Studio supports <strong>both</strong> live alongside Unicode:</p>
          ${kvList([
            { title: '<code>ĉ / Ĉ</code>', meta: 'X: cx · H: ch', body: '<code>ĉerizarbaro</code> · <code>cxerizarbaro</code> · <code>cherizarbaro</code> → <em>cherry orchard</em>' },
            { title: '<code>ĝ / Ĝ</code>', meta: 'X: gx · H: gh', body: '<code>manĝoĉambro</code> · <code>mangxocxambro</code> · <code>manghochambro</code> → <em>dining room</em>' },
            { title: '<code>ĥ / Ĥ</code>', meta: 'X: hx · H: hh', body: '<code>eĥo</code> · <code>ehxo</code> · <code>ehho</code> → <em>echo</em>' },
            { title: '<code>ĵ / Ĵ</code>', meta: 'X: jx · H: jh', body: '<code>ĵurnalo</code> · <code>jxurnalo</code> · <code>jhurnalo</code> → <em>newspaper / journal</em>' },
            { title: '<code>ŝ / Ŝ</code>', meta: 'X: sx · H: sh', body: '<code>vaporŝipo</code> · <code>vaporsxipo</code> · <code>vaporshipo</code> → <em>steamship</em>' },
            { title: '<code>ŭ / Ŭ</code>', meta: 'X: ux · H: u', body: '<code>aŭtuno</code> · <code>auxtuno</code> · <code>autuno</code> → <em>autumn</em> (H-system drops breve after <code>a</code>/<code>e</code>)' },
          ], true)}
          ${callout('best', 'Predictive Agglutinative Analyzer Built Into Studio', 'Select any Esperanto word in the EPUB Reader, PDF Reader, or <strong>★ Esperanto Vortaro &amp; Predictor</strong> — even an unrecognised compound! Studio decomposes prefixes, roots, linking vowels (<code>-o-/-a-/-e-/-i-</code>), suffixes, and endings:<br/>• <code>pomarbaro</code> → <code>pom</code> (apple) + <code>arb</code> (tree) + <code>-ar-</code> (collection) + <code>-o</code> (noun) = <strong>apple orchard</strong><br/>• <code>librovendejo</code> → <code>libr</code> + <code>o</code> + <code>vend</code> + <code>-ej-</code> + <code>-o</code> = <strong>bookshop</strong><br/>• <code>flughaveno</code> → preserves true <code>flug</code> + <code>haven</code> boundary (airport) instead of mangling <code>gh</code> into <code>ĝ</code>!')}
        </div>

        <div class="mini-card help-card">
          <h3>Well-Known Works in Esperanto — Original, Learning &amp; Translated</h3>
          <div class="help-grid-3">
            <div class="help-step-box">
              <strong>Original Literature &amp; Learning Classics</strong>
              <ul class="help-list">
                <li><strong>Tim Owen</strong> (with Judith Meyer) — <em>Complete Esperanto</em> (Teach Yourself) &amp; <em>Enjoy Esperanto</em> — the modern gold-standard English courses</li>
                <li><strong>Claude Piron</strong> — <em>Gerda Malaperis!</em> (beloved graded learner mystery novella!) &amp; <em>La Bona Lingvo</em></li>
                <li><strong>William Auld</strong> — <em>La Infana Raso</em> (1956, epic poem nominated for the Nobel Prize in Literature)</li>
                <li><strong>Kálmán Kalocsay</strong> — <em>Streĉita Kordo</em> &amp; <em>Parnasa Gvidlibro</em> (Budapest School)</li>
                <li><strong>Julio Baghy</strong> — <em>Viktimoj</em> &amp; <em>Hura!</em></li>
                <li><strong>Raymond Schwartz</strong> — <em>Kiel Akvo de l’ Rivero</em> (1963 classic novel)</li>
                <li><strong>Marjorie Boulton</strong> — <em>Zamenhof: Creator of Esperanto</em>, poetry &amp; stories</li>
                <li><strong>Sten Johansson</strong> — <em>Dis!</em>, <em>Marina</em>, <em>Skabio</em> (modern novelist &amp; OLE curator)</li>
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
            <li><strong><em>Esperantujo</em> (“Esperanto-Land”)</strong>: The borderless global community wherever Esperanto is spoken — complete with native speakers raised in Esperanto-speaking families (<em>denaskuloj</em>), independent record label <strong>Vinilkosmo</strong> (Persone, Dolchamar, Kajto, JoMo, La Perdita Generacio), literary journals (<strong><em>Beletra Almanako</em></strong>, <strong><em>Monato</em></strong>, <strong><em>Libera Folio</em></strong>, <strong><em>La Ondo de Esperanto</em></strong>), and <strong><em>Pasporta Servo</em></strong> (worldwide hospitality hosting for Esperanto travellers).</li>
            <li><strong><em>Kongresoj</em> (International Gatherings)</strong>: Flagship events include the annual <strong>Universala Kongreso (UK)</strong> running since Boulogne-sur-Mer (1905), youth congress <strong>IJK</strong> (TEJO), <strong>JES</strong> (<em>Junulara E-Semajno</em>), <strong>SES</strong> (<em>Somera Esperanto-Studado</em>), <strong>NASK</strong> (North American Summer Courses), and national gatherings like the <strong>Brita Kongreso de Esperanto</strong> — vibrant book fairs and literary launches happen at every UK!</li>
            <li><strong><em>Vikipedio</em> (Esperanto Wikipedia — <code>eo.wikipedia.org</code>)</strong>: With 360,000+ articles, <em>Vikipedio</em> is one of the world’s largest and most active Wikipedias, serving as a vital hub for cross-cultural translation alongside <strong>Vikifontaro</strong> (Esperanto Wikisource) and <strong>Vikivortaro</strong>.</li>
            <li><strong>OLE — <em>Originala Literaturo Esperanta</em> by Sten Johansson</strong> (<code>esperanto.net/literaturo/</code>): The indispensable online bibliography, author directory, and critical review portal covering original Esperanto novels, novellas, poetry, and drama.</li>
            <li><strong>Essential Reference &amp; Publishing Sites</strong>: <strong>PMEG</strong> (<code>bertilow.com/pmeg/</code>, Bertilo Wennergren’s authoritative grammar), <strong>PIV / Vortaro.net</strong> (<code>vortaro.net</code>), <strong>Reta Vortaro</strong> (<code>reta-vortaro.de</code>), <strong>Tekstaro de Esperanto</strong> (<code>tekstaro.com</code>), <strong>UEA Retbutiko</strong> (<code>katalogo.uea.org</code>), <strong>Mondial</strong>, <strong>FEL</strong>, and <strong>Project Gutenberg Esperanto</strong>. Tag books <code>xml:lang="eo"</code> and distribute wide via Google Play Books, Kobo, Mondial &amp; UEA (since Amazon KDP restricts storefront languages).</li>
          </ul>
        </div>
      `;

    case 'religions':
      return `
        <div class="mini-card help-card">
          <h3>09 · Christianity &amp; Bible 101 for Publishers</h3>
          <p class="help-p">Publishing Christian theology, liturgical editions, devotionals, or scripture-quoting works requires careful attention to textual history, translation copyright, and clean verse typography (see also <strong><em>The 1-Hour Bible</em></strong> in Chapter 14 for a rapid big-picture grounding in the biblical arc).</p>
          <ul class="help-list">
            <li><strong>Textual Origins</strong>: The Old Testament rests primarily on the Hebrew <em>Masoretic Text</em> (Leningrad &amp; Aleppo Codices), illuminated by the <em>Dead Sea Scrolls</em> (Qumran) and the ancient Greek <em>Septuagint (LXX)</em>. The New Testament rests on thousands of Koine Greek manuscripts edited in the critical <em>Novum Testamentum Graece</em> (Nestle-Aland / UBS) alongside the traditional <em>Byzantine / Majority Text</em> and <em>Textus Receptus</em>.</li>
            <li><strong>Liturgical &amp; Scripture Typography</strong>: Style chapter/verse numbers cleanly with <code>&lt;sup class="verse-num"&gt;</code>, render the Hebrew Tetragrammaton translation in genuine CSS small caps (<code>&lt;span class="smcp"&gt;Lord&lt;/span&gt;</code>) rather than crude fake all-caps, and test poetic psalms in 6″ Kindle Paperwhite mode so wrapped lines use clean hanging indents.</li>
          </ul>
          <h4 style="margin:12px 0 6px;font-size:12.5px;color:var(--accent)">The 4 Bible Translation Philosophies &amp; Copyright Status</h4>
          ${kvList([
            { title: '1. Formal Equivalence (Word-for-Word)', meta: 'KJV (1611), ASV (1901), NASB, ESV, NKJV, RSV', body: 'Fidelity to original Hebrew/Greek syntax &amp; vocabulary. <strong>ASV 1901</strong> is Public Domain; <strong>ESV / NASB / NKJV</strong> are strictly copyrighted (quotation limits apply!).' },
            { title: '2. Optimal Equivalence', meta: 'CSB (Christian Standard Bible), NET Bible', body: 'Balances original-language structure with natural target-language cadence. Copyrighted (NET offers generous open quotation terms with attribution — verify current licence).' },
            { title: '3. Dynamic Equivalence (Thought-for-Thought)', meta: 'NIV, NLT, GNT, WEB (World English Bible)', body: 'Prioritises natural modern readability. <strong>WEB</strong> is dedicated to the Public Domain (ideal for open EPUBs!); NIV &amp; NLT are strictly copyrighted.' },
            { title: '4. Paraphrase', meta: 'The Message, The Living Bible, J. B. Phillips', body: 'Free contemporary literary retelling. Strictly copyrighted — never quote extended passages without written permission.' },
          ])}
          ${callout('warn', 'UK Indefinite Crown Copyright — King James Bible (KJV) & Book of Common Prayer (BCP)', 'In the United Kingdom (England, Scotland, Wales, and Northern Ireland), the <strong>King James Bible (Authorised Version, 1611)</strong> and the <strong>Book of Common Prayer (1662)</strong> remain protected under <strong>perpetual Crown Copyright</strong> via Royal Letters Patent (administered by Cambridge University Press / King’s Printer), even though both are Public Domain in the United States. Always verify UK clearance before distributing KJV/BCP editions to UK storefronts.')}
        </div>

        <div class="mini-card help-card">
          <h3>Judaism &amp; Hebrew Scriptural Literature</h3>
          <ul class="help-list">
            <li><strong>The Tanakh (Hebrew Bible)</strong>: Acronym for its three canonical divisions: <strong>Torah</strong> (The Five Books of Moses — Genesis through Deuteronomy), <strong>Nevi’im</strong> (The Prophets), and <strong>Ketuvim</strong> (The Writings — Psalms, Proverbs, Job, Song of Songs, etc.).</li>
            <li><strong>The Talmud</strong>: The central rabbinic legal and narrative compendium, combining the <strong>Mishnah</strong> (codified Oral Law, c. 200 CE) with the <strong>Gemara</strong> (rabbinic commentary and debate) in two editions: the authoritative <strong>Babylonian Talmud (<em>Bavli</em>)</strong> and the <strong>Jerusalem Talmud (<em>Yerushalmi</em>)</strong>.</li>
            <li><strong>The Zohar</strong>: The foundational mystical commentary of <em>Kabbalah</em> (primarily in Aramaic, published in 13th-century Spain).</li>
            <li><strong>Editorial &amp; Typesetting Respect</strong>: Wrap Hebrew/Aramaic phrases in <code>&lt;span xml:lang="he" dir="rtl"&gt;</code>, verify vowel points (<em>niqqud</em>) and <em>Yod</em> spacing in Hyperglot, and honour house conventions for the Divine Name (<em>HaShem</em>, <em>Adonai</em>, <em>G-d</em>, or unvocalised <code>יהוה</code>). The 1917 JPS Tanakh is public domain in the US; modern JPS (1985), ArtScroll, and Koren editions are copyrighted.</li>
          </ul>
        </div>

        <div class="mini-card help-card">
          <h3>Islam — The Qur’an, Translations &amp; Hadith Source Hierarchy</h3>
          <ul class="help-list">
            <li><strong>Structure of the Qur’an</strong>: Comprises <strong>114 Surahs</strong> (chapters, revealed in Mecca or Medina) subdivided into <strong>Ayahs</strong> (verses), traditionally also grouped into <strong>30 Juz’</strong> for liturgical recitation. Cite cleanly as <em>Qur’an 2:255</em> (Surah:Ayah).</li>
            <li><strong>Major English Translations</strong>: Distinguish classic public-domain translations (<strong>Marmaduke Pickthall</strong> [1930], <strong>Abdullah Yusuf Ali</strong> [1934] — verify territory terms!) from modern copyrighted translations widely favoured for clarity and scholarship, such as <strong><em>The Clear Qur’an</em></strong> (Dr Mustafa Khattab), <strong>M. A. S. Abdel Haleem</strong> (Oxford World’s Classics), and <strong><em>Sahih International</em></strong>.</li>
            <li><strong>Hadith &amp; The <em>Kutub al-Sittah</em> (Six Canonical Sunni Collections) — Reliability Hierarchy</strong>:
              <ol class="help-list" style="margin-top:4px">
                <li><strong><em>Sahih al-Bukhari</em> &amp; <em>Sahih Muslim</em> (<em>Sahihayn</em>)</strong> — Highest canonical tier of authenticated prophetic traditions (<em>sahih</em> chains of transmission / <em>isnad</em>).</li>
                <li><strong>The Four <em>Sunan</em></strong> — <em>Sunan Abi Dawud</em>, <em>Jami’ at-Tirmidhi</em>, <em>Sunan an-Nasa’i</em>, and <em>Sunan Ibn Majah</em> (graded individually from <em>sahih</em> and <em>hasan</em> down to <em>da’if</em>).</li>
                <li><strong>Early Compendia &amp; <em>Sirah</em> (Biographical Literature)</strong> — Works like <em>Muwatta Malik</em>, <em>Musnad Ahmad</em>, and historical/biographical <em>Sirah</em> narratives (Ibn Ishaq / Ibn Hisham, al-Tabari), which historians treat with far looser <em>isnad</em> scrutiny than <em>Sahih</em> legal Hadith — never conflate popular <em>Sirah</em> anecdotes with <em>Sahih</em> Hadith in scholarly footnotes!</li>
              </ol>
            </li>
            <li><strong>Arabic Typesetting Tips</strong>: Use <code>xml:lang="ar" dir="rtl"</code>, test <em>Naskh</em> readability at small e-ink sizes, and test honourific ligatures such as <code>ﷺ</code> (<code>U+FDFA</code>) in Hyperglot — many Latin fonts lack Arabic presentation forms, so embed a SIL OFL Arabic font (e.g. Amiri or Scheherazade New) or spell out <em>(peace be upon him)</em>.</li>
          </ul>
        </div>
      `;

    case 'archival':
      return `
        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">10 · Link Rot, Reference Rot &amp; Permanent Citations</h3>
            <button type="button" class="small-btn" data-help-act="rulelist">⚙ Configure PRE-LINK-004</button>
          </div>
          <p class="help-p">Books are meant to outlive websites. Empirical studies show that <strong>25%–50%+ of external web URLs suffer “link rot”</strong> (404 errors, expired domains, paywalls, or silent content drift — “reference rot”) within a decade. Every unarchived external link in a non-fiction EPUB is a ticking time bomb for future readers.</p>
          ${callout('best', 'Automatic Link-Rot Detection Built Into Ebookbuild Studio (PRE-LINK-004)', 'Studio’s separate Pre-Flight Rulelist includes rule <strong><code>PRE-LINK-004</code> (<code>ARCH-001</code>)</strong>, which inspects every external <code>http(s)://</code> citation in your XHTML chapters and flags any link lacking a companion archival snapshot from <strong>Internet Archive</strong> or <strong>archive.today</strong> (including all approved mirrors)! Open <strong>⚙ Rulelist</strong> to promote <code>PRE-LINK-004</code> from <em>Info</em> to <em>Warning</em> or <em>Error</em> on non-fiction and academic titles.')}
        </div>

        <div class="mini-card help-card">
          <h3>Approved Web Archival Services &amp; Domains Recognised by Studio</h3>
          ${kvList([
            { title: 'Internet Archive (Wayback Machine)', meta: 'web.archive.org · archive.org', body: 'Gold-standard non-profit digital library; capture any URL instantly at <code>https://web.archive.org/save/</code>.' },
            { title: 'archive.today &amp; All 7 Approved Mirrors', meta: 'archive.today · archive.is · archive.ph · archive.fo · archive.li · archive.md · archive.vn', body: 'Produces crisp static snapshots (often bypassing JS-heavy breakage); Studio recognises <strong>every official archive.today domain</strong> automatically!' },
            { title: 'Perma.cc &amp; Ghostarchive', meta: 'perma.cc · ghostarchive.org · webcitation.org', body: 'Harvard Law School’s <em>Perma.cc</em> is widely trusted by legal and university presses (including Oxford-style academic footnotes).' },
            { title: 'DOI (Digital Object Identifier)', meta: 'doi.org · dx.doi.org', body: 'Persistent resolver for peer-reviewed journal articles and academic monographs — always prefer DOI over fragile publisher URLs.' },
          ])}
          ${codeBlock('Recommended Dual-Link Archival Footnote Pattern (Passes PRE-LINK-004 Cleanly!)', 'xhtml', SAMPLE_ARCHIVAL_CITATION)}
          ${callout('tip', 'Dual-Archive Redundancy', 'For pivotal primary sources (news reports, government announcements, blog essays like Baldur Bjarnason’s or Stallman’s), archive the page on <strong>both</strong> <code>web.archive.org</code> AND <code>archive.today</code>, and save a local PDF snapshot inside your project’s <code>source/</code> research folder!')}
        </div>
      `;

    case 'images':
      return `
        <div class="mini-card help-card">
          <h3>11 · Wikimedia Commons &amp; Public-Domain Museum Archives</h3>
          <p class="help-p"><strong>Wikimedia Commons</strong> (<code>commons.wikimedia.org</code>) is one of the finest resources on Earth for independent and academic publishers: over 100 million freely usable historical engravings, woodcuts, title pages, maps, botanical plates, portraits, SVG diagrams, and high-resolution photographs — with clear provenance and licence templates on every file page.</p>
          <ul class="help-list">
            <li><strong>Always Open the Full Commons File Page</strong>: Never just right-click a Wikipedia thumbnail! Click through to <code>File:...</code> on Commons, inspect the <strong>Licensing</strong> box, verify the original source/author/date, download the highest-resolution master, and archive the Commons URL!</li>
            <li><strong>Open-Access Museum Goldmines (CC0 / Public Domain)</strong>: Pair Wikimedia Commons with the <strong>Metropolitan Museum of Art Open Access</strong>, <strong>Rijksmuseum</strong>, <strong>Library of Congress (LOC)</strong>, <strong>British Library Flickr Commons</strong>, <strong>Wellcome Collection</strong>, <strong>Smithsonian Open Access</strong>, and <strong>Biodiversity Heritage Library</strong> — all offering crisp high-DPI public-domain scans ideal for covers and chapter vignettes.</li>
          </ul>
        </div>

        <div class="mini-card help-card">
          <h3>Complete Image Licensing Matrix for Commercial &amp; Independent Books</h3>
          ${kvList([
            { title: 'Public Domain (PD-Old / PD-US) &amp; CC0', badge: 'Yes · Safest', badgeClass: 'clean', body: 'No legal attribution required (though scholarly credit is good practice). Verify territory PD rules (e.g. Life+70 in UK/EU vs Life+100 in Mexico).' },
            { title: 'CC BY 4.0 (Attribution)', badge: 'Yes · Credit Required', badgeClass: 'clean', body: 'Must give full <strong>TASL attribution</strong> (Title, Author, Source URL + archive link, Licence URL) and note if you cropped or edited the image.' },
            { title: 'CC BY-SA 4.0 (ShareAlike)', badge: 'Caution', badgeClass: 'warn', body: 'Safe for standalone unmodified illustrations inside a collection with full credit; avoid for modified cover art unless you understand ShareAlike derivative obligations.' },
            { title: 'CC BY-NC / CC BY-ND', badge: 'Avoid in Commercial Books', badgeClass: 'err', body: '<strong>NC</strong> forbids commercial book sales (even £0.99); <strong>ND</strong> forbids cropping, resizing, or adding cover typography!' },
            { title: 'Unsplash / Pexels / Pixabay', badge: 'Yes · Check Releases', badgeClass: 'clean', body: 'Royalty-free for commercial covers/interiors, BUT watch for recognisable people (model release), private buildings, logos, and trademarks!' },
            { title: 'Paid Stock (Bridgeman, Alamy, Shutterstock, Getty)', badge: 'Licence-Dependent', badgeClass: 'muted', body: 'Check print-run caps (often 250k–500k on standard licences), “Editorial Use Only” restrictions (cannot be used on commercial fiction covers), and store receipts in Studio CRM.' },
          ])}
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
          <h3>12 · Companion &amp; External Apps Ecosystem</h3>
          <p class="help-p">Ebookbuild Studio is built to handle the core e-book production pipeline under one roof, yet great publishing houses pair Studio with specialist creative, layout, and device-testing applications where each shines:</p>
          ${kvList([
            { title: 'Affinity Suite (Designer, Photo, Publisher)', badge: 'Covers, Vector & Print DTP', badgeClass: 'clean', body: 'Superb for designing crisp print/e-book covers, vector typography diagrams (like <code>docs/ligature_example.afdesign</code>), photo retouching, and complex print-ready CMYK PDF interiors. Export sRGB covers/SVGs straight into Studio’s <code>OEBPS/images/</code>.' },
            { title: 'Adobe Creative Cloud (Photoshop, Illustrator, InDesign)', badge: 'Industry Interchange', badgeClass: 'muted', body: 'Ideal when collaborating with external cover designers, photographers, or print agencies exchanging PSD/AI/INDD masters. Avoid raw InDesign EPUB div-soup exports — export clean artwork &amp; text and assemble handcrafted EPUB 2/3 in Studio!' },
            { title: 'Artcraft', badge: 'Creative Direction', badgeClass: 'muted', body: 'Excellent companion for visual art direction, creative exploration, and concept work alongside Studio’s optional AI-off / Agentic workflow.' },
            { title: 'FOSS Graphics &amp; Print (Inkscape, GIMP, Krita, Scribus)', badge: 'Open Source', badgeClass: 'clean', body: '100% open-source pipeline for clean SVG illustrations, cover photo editing, and CMYK print layout matching Studio’s GPLv3 ethos.' },
            { title: 'Long-Form Novel &amp; Book Drafting (Bibisco, Bibis-Go, Scrivener, LibreOffice)', badge: 'Manuscript Drafting', badgeClass: 'clean', body: 'Develop novel structure, character sheets, scenes, and research binders (like <code>docs/ebookbuild-manual.scriv</code>), then export DOCX or Markdown straight into Studio for final EPUB &amp; 5×8″ production.' },
            { title: 'Font Creation (FontForge, Glyphs, BirdFont)', badge: 'Type Design', badgeClass: 'muted', body: 'Build custom display fonts or add missing Esperanto/polytonic Greek glyphs, then verify SFNT <code>cmap</code> coverage in Studio’s Font Previewer &amp; Hyperglot Character Map.' },
            { title: 'Validation, Scanning &amp; Device Proofing (W3C EPUBCheck, Calibre, Kindle Previewer, NVDA, NAPS2, Tesseract)', badge: 'QA &amp; Capture', badgeClass: 'muted', body: 'Studio integrates directly with local <code>epubcheck</code>, <code>NAPS2</code>, <code>Tesseract</code>, and Calibre/ADE folders. Run final KFX checks in Kindle Previewer and real spoken-audio testing in free Windows <strong>NVDA</strong>!' },
          ])}
        </div>
      `;

    case 'dib-marketing':
      return `
        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">13 · Allan Dib Marketing — The 1-Page Marketing Plan &amp; Lean Marketing</h3>
            <span class="lib-val-pill clean">Direct Response for Micropublishers</span>
          </div>
          <p class="help-p">Most independent authors and small presses waste money on “big-brand” awareness ads that don’t pay back. <strong>Allan Dib</strong>’s two landmark books — <em>The 1-Page Marketing Plan</em> and <em>Lean Marketing</em> — give micropublishers a practical, repeatable <strong>Direct Response</strong> system you can track directly inside Studio’s <strong>CRM → Business &amp; ITILv5</strong> tab.</p>

          <h4 style="margin:12px 0 6px;font-size:12.5px;color:var(--accent)">The 1-Page Marketing Plan — The 9 Squares Applied to Books</h4>
          <p class="mini-card-sub" style="margin-bottom:6px"><strong>PHASE 1 · BEFORE (Turning Strangers into Prospects)</strong></p>
          <ol class="help-list">
            <li><strong>Square 1 · Selecting Your Target Market (Niche &amp; PVP Index)</strong>: Never market a book to “everyone”. Score your niche on Dib’s <strong>PVP Index</strong> — <em>Personal fulfilment</em>, <em>Value to the marketplace</em>, and <em>Profitability</em> (e.g. lovers of literary Esperanto classics, handcrafted theology/philosophy editions, or niche historical reprints).</li>
            <li><strong>Square 2 · Crafting Your Compelling Message</strong>: Lead with one clear, irresistible hook per book — why this edition matters to <em>this</em> reader, what makes it distinct (e.g. handcrafted typography, fresh commentary, DRM-free ownership), and one clear call to action.</li>
            <li><strong>Square 3 · Reaching Prospects with Media</strong>: Meet your niche where they already gather — dedicated reader newsletters, BookBub / specialist blogs, podcasts, Esperanto <em>Kongresoj</em>, academic/church groups, and clean Amazon/Google Play metadata + ONIX 3.0 feeds.</li>
          </ol>

          <p class="mini-card-sub" style="margin:10px 0 6px"><strong>PHASE 2 · DURING (Turning Prospects into Leads &amp; Buyers)</strong></p>
          <ol class="help-list" start="4">
            <li><strong>Square 4 · Capturing Leads (Never Sell Cold Traffic!)</strong>: Offer a high-value <strong>Lead Magnet</strong> — a free DRM-free sample chapter, companion short story, Esperanto quick-start booklet, or historical map — in exchange for joining your own email list.</li>
            <li><strong>Square 5 · Nurturing Leads</strong>: Build genuine trust with an automated, value-first welcome sequence sharing behind-the-scenes book craft, excerpts, and reader stories — turning subscribers into warm fans long before launch day.</li>
            <li><strong>Square 6 · Sales Conversion</strong>: Make buying effortless and low-risk: crisp cover, honest blurb, clear format options (DRM-free EPUB, 5×8″ paperback, hardback), transparent pricing, and social proof from early ARC readers.</li>
          </ol>

          <p class="mini-card-sub" style="margin:10px 0 6px"><strong>PHASE 3 · AFTER (Turning Buyers into Lifelong Fans &amp; Referrers)</strong></p>
          <ol class="help-list" start="7">
            <li><strong>Square 7 · Delivering a World-Class Experience</strong>: Obsess over craft — clean typography, zero EPUBCheck errors, working nested TOC, Kindle Paperwhite contrast, and a genuine <strong>Hospitality Mindset</strong> so readers immediately notice your house imprint.</li>
            <li><strong>Square 8 · Increasing Customer Lifetime Value (CLV)</strong>: Your best customer for Book 2 is someone who loved Book 1! Offer omnibus box sets, signed print + DRM-free e-book bundles, companion study guides, or micropublishing services (typesetting, OCR, EPUB production from £50).</li>
            <li><strong>Square 9 · Orchestrating &amp; Stimulating Referrals</strong>: Don’t leave word-of-mouth to chance — include a polite, memorable back-matter note inviting honest reviews, build a loyal ARC reader street team (tracked with Studio’s ARC checksums), and partner with complementary authors/imprints.</li>
          </ol>

          <h4 style="margin:14px 0 6px;font-size:12.5px;color:var(--accent)">Lean Marketing (Allan Dib) — Doing Less, Better</h4>
          <ul class="help-list">
            <li><strong>Build Marketing Assets, Not Exhausting Campaigns</strong>: A permanent back-matter newsletter opt-in, an evergreen Esperanto/craft guide, or a well-indexed ONIX catalogue works for you for years — unlike ephemeral social-media posts that vanish in 24 hours.</li>
            <li><strong>Own Your Audience</strong>: Storefront algorithms change overnight; your direct reader email list and house website are durable assets no platform can take away.</li>
            <li><strong>Cut the Busywork (80/20 Focus)</strong>: Ruthlessly drop channels that don’t convert; double down on the two or three highest-leverage levers (killer covers, clear positioning, email list nurturing, and backlist read-through).</li>
            <li><strong>Systems Beat Hustle</strong>: Track every lead, ITILv5 service request (e-book production, scanning/OCR, typesetting), SLA/OLA, Cyber Essentials &amp; ISO 9001 check inside Studio’s SQLite CRM so your press runs calmly and reliably.</li>
          </ul>
        </div>

        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">Retail Distribution, ONIX 3.0 &amp; Global Copyright Territories</h3>
            <button type="button" class="small-btn" data-help-act="onix">📦 Open ONIX 3.0 Studio</button>
          </div>
          ${kvList([
            { title: 'Amazon KDP &amp; Kindle Unlimited', meta: 'Largest English-language reach · 70% band ($2.99–$9.99)', body: 'KDP Select (Kindle Unlimited) requires 90-day digital exclusivity and strict public-domain annotation rules; watch delivery fees on oversized image-heavy files.' },
            { title: 'Google Play Books', meta: 'Global reach · Broad language support · Optional DRM-free', body: 'Excellent EPUB 3 support and ideal partner for Esperanto, European, and international editions.' },
            { title: 'Apple Books', meta: 'High-craft typography · Global storefronts', body: 'Enforces strict title-case metadata rules and zero-error EPUBCheck compliance.' },
            { title: 'Kobo Writing Life &amp; IngramSpark', meta: 'Commonwealth e-ink + Bookstore Print-on-Demand', body: 'Assign separate GS1-validated ISBN-13s per format (EPUB, Paperback, Hardback, Audiobook) and export ONIX 3.0 XML from Studio.' },
            { title: 'Copyright Territories &amp; Font Licences', meta: 'Life+70 (UK/EU/US) · Mexico Life+100 · UK KJV Crown Copyright', body: 'Always verify territory PD status (especially <strong>Mexico Life+100</strong> and <strong>UK indefinite Crown Copyright on KJV &amp; BCP</strong>) and confirm commercial EPUB embedding rights in <strong>CRM → Font Licences</strong> (SIL OFL fonts are free for commercial EPUBs).' },
          ])}
        </div>
      `;

    case 'music-reading':
      return `
        <div class="mini-card help-card">
          <h3>14 · Recommended Reading Shelf</h3>
          <p class="help-p">A curated shelf of high-signal books on micropublisher marketing, scripture overview, Esperanto mastery, and typographic craft:</p>

          <h4 style="margin:10px 0 6px;font-size:12.5px;color:var(--accent)">Marketing &amp; Independent Business</h4>
          ${kvList([
            { title: '<em>The 1-Page Marketing Plan</em> — Allan Dib', badge: 'Essential', badgeClass: 'clean', body: 'The clearest, no-fluff Direct Response marketing blueprint for small presses and solo entrepreneurs — breaks the entire customer journey into 9 actionable squares (Before, During, After).' },
            { title: '<em>Lean Marketing</em> — Allan Dib', badge: 'Essential', badgeClass: 'clean', body: 'How to achieve stronger results by doing <em>less</em> marketing, better: building evergreen assets, owning your audience, cutting algorithm busywork, and systemising growth.' },
          ])}

          <h4 style="margin:12px 0 6px;font-size:12.5px;color:var(--accent)">Scripture &amp; Big-Picture Foundations</h4>
          ${kvList([
            { title: '<em>The 1-Hour Bible</em>', badge: 'Quick Overview', badgeClass: 'clean', body: 'A brisk, unified walkthrough of the entire biblical narrative from Genesis to Revelation in a single sitting — superb context for editors and publishers working with Christian, historical, or literary texts.' },
          ])}

          <h4 style="margin:12px 0 6px;font-size:12.5px;color:var(--accent)">Esperanto Learning &amp; Literature</h4>
          ${kvList([
            { title: '<em>Complete Esperanto</em> (with Judith Meyer) &amp; <em>Enjoy Esperanto</em> — Tim Owen', badge: 'Top Courses', badgeClass: 'clean', body: 'The gold-standard modern English-language Esperanto textbooks (Teach Yourself series) — crystal-clear grammar explanations, real idiomatic dialogue, and cultural depth.' },
            { title: '<em>Gerda Malaperis!</em> — Claude Piron', badge: 'Learner Classic', badgeClass: 'clean', body: 'The beloved graded mystery novella cleverly engineered to introduce Esperanto grammar and core vocabulary step-by-step until you are reading real Esperanto fiction effortlessly.' },
            { title: '<em>La Bona Lingvo</em> (Claude Piron) · <em>Zamenhof: Creator of Esperanto</em> (Marjorie Boulton) · <em>La Infana Raso</em> (William Auld)', badge: 'Culture &amp; Canon', badgeClass: 'muted', body: 'Deepen your feel for Esperanto’s expressive style, history, and Nobel-nominated poetry — and browse <strong>Sten Johansson’s OLE</strong> (<code>esperanto.net/literaturo/</code>) for original Esperanto books.' },
          ])}

          <h4 style="margin:12px 0 6px;font-size:12.5px;color:var(--accent)">Typography &amp; Book Craft Classics</h4>
          ${kvList([
            { title: '<em>The Elements of Typographic Style</em> — Robert Bringhurst', badge: 'Typography Bible', badgeClass: 'muted', body: 'Timeless masterwork on proportion, rhythm, punctuation, small caps, oldstyle figures, and page harmony.' },
            { title: '<em>New Hart’s Rules</em> (Oxford Style Manual) &amp; Baldur Bjarnason’s E-Book Essays', badge: 'House Craft', badgeClass: 'muted', body: 'Essential editorial punctuation/typesetting authority paired with Bjarnason’s candid essays on e-book workflows (archived in <code>source/</code>).' },
          ])}
        </div>

        <div class="mini-card help-card">
          <h3>🎧 Focus Music &amp; Listening Guide (While Writing &amp; Typesetting)</h3>
          <p class="help-p">Rather than embedding a heavy audio/streaming player inside Ebookbuild Studio, we keep the IDE lean and reliable and recommend running your favourite dedicated player (VLC, foobar2000, MusicBee, or a browser tab) alongside Studio with these great lyric-free focus streams:</p>
          ${kvList([
            { title: 'SomaFM — Ad-Free Listener-Supported Ambient &amp; Electronic Radio (<code>somafm.com</code>)', badge: 'Free · No Ads', badgeClass: 'clean', body: 'Top focus channels: <strong>Groove Salad</strong> (ambient downtempo), <strong>Drone Zone</strong> (atmospheric space), <strong>Space Station Soma</strong>, <strong>Deep Space One</strong>, <strong>DEF CON Radio</strong> (coding/focus), <strong>Vaporwaves</strong>, <strong>ThistleRadio</strong> (Celtic), and <strong>Suburbs of Goa</strong>.' },
            { title: 'Odysseus — Chillwave &amp; Synthwave Mixes (YouTube)', badge: 'Synthwave Focus', badgeClass: 'muted', body: 'Long uninterrupted chillwave/synthwave sessions such as <em>Waves</em> and <em>O A S I S</em> — great momentum for late-night CSS &amp; XHTML proofing.' },
            { title: 'GTA IV — <em>The Journey</em> Ambient Radio Playlist', badge: 'Ambient Classics', badgeClass: 'muted', body: 'Classic electronic &amp; minimalist ambient set featuring Jean-Michel Jarre (<em>Oxygène Pt. 4</em>), Tangerine Dream, Aphex Twin (<em>Selected Ambient Works Vol. II</em>), Brian Eno, Steve Roach, Philip Glass (<em>Pruit Igoe</em>), Ray Lynch, Michael Shrieve, and Global Communication.' },
            { title: 'Your Local <code>~/Music</code> Library', badge: '100% Offline', badgeClass: 'clean', body: 'Play FLAC/MP3/OGG albums locally in foobar2000, MusicBee, or VLC for zero buffering and full offline reliability anywhere — even on holiday in Gibraltar!' },
          ])}
        </div>
      `;

    case 'production-ops':
      return `
        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">15 · Native PDFium Studio, CBZ/XPS &amp; Scan/OCR</h3>
            <button type="button" class="small-btn" data-help-act="pdftools">Open PDF Toolkit</button>
          </div>
          <ul class="help-list">
            <li><strong>Native PDFium Reader (Zero PDF.js)</strong>: Embedded Apache-2.0 <code>pdfium.dll</code> loaded via pure-Go <code>LazyDLL</code> with zero Windows file locking. Supports <code>1 Page</code>, <code>2 Pages</code> (+ <code>Cover Solo</code>), <code>Continuous Scroll</code>, Thumbnails rail, nested Contents, <code>Ctrl+F</code> search, selectable text + SQLite annotations, TTS, and Full Screen.</li>
            <li><strong>Pro PDF Studio (Pure-Go <code>pdfcpu</code>)</strong>: iLovePDF-style Split &amp; Subsets (visual page picker, custom ranges → separate or merged PDF, split every N pages, split by bookmarks), Visual Page Organizer (reorder/rotate/duplicate/delete), single &amp; batch <strong>Bates Numbering</strong> (<code>MP-0001</code>), Watermarks/Headers/Footers/Stamps, <strong>Visual E-Signature PNG placement</strong>, <strong>Permanent Black-Box Redaction</strong>, Print Preflight &amp; AES-256 Encrypt/Decrypt.</li>
            <li><strong>Separate CBZ Comic Reader &amp; XPS / OpenXPS Reader</strong>: CBZ (<code>.cbz</code>, natural sort, <code>ComicInfo.xml</code>, 1/2-page spread &amp; RTL Manga mode) and XPS/OpenXPS (<code>.xps</code>/<code>.oxps</code>, pure-Go FixedPage XML → crisp vector SVG + TTS).</li>
            <li><strong>Scan &amp; OCR (Acquire &amp; Proof)</strong>: Phone Link / USB Webcam live viewfinder, WIA/TWAIN/NAPS2/SANE 300 DPI acquisition, zero-install <strong>Windows Built-in OCR (WinRT)</strong> + <strong>Tesseract OCR</strong> (<code>winget install UB-Mannheim.TesseractOCR</code>) → Motley Press EPUB 3 XHTML chapter.</li>
          </ul>
        </div>

        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">Unified Library, Git 101 &amp; Portable SQLite Backup</h3>
            <button type="button" class="small-btn" data-help-act="library">Open Library</button>
          </div>
          <ul class="help-list">
            <li><strong>EPUB Library &amp; PDF Collection</strong>: Instant SQLite search (Title, Author, Publisher, Subject, <strong>Dewey Decimal DDC</strong>, Language, Path, Checksum), Unified Left-Sidebar Scanner (auto-detecting Calibre, Adobe Digital Editions <code>My Digital Editions</code>, Kindle, Apple Books, Downloads), Reload Book/All, Right-Click Context Menu, Collapsible Organisers (including Dewey 000–900), SHA-256 deduplicator, and one-click <strong>📚 Words → Dict</strong> vocabulary harvest.</li>
            <li><strong>Git 101 (Filing Cabinet Metaphor — from <code>docs/ebookbuild_gittutorial.md</code>)</strong>: <em>Repository</em> = the filing cabinet holding your book + full edit history; <em>Branch</em> = a drawer (<code>main</code> vs <code>second-edition</code>); <em>Commit</em> = a colour-diffed snapshot; <em>Push/Pull</em> = syncing with GitHub, GitLab, Bitbucket, or self-hosted Gitea/Forgejo right from Studio’s built-in Git tab.</li>
            <li><strong>Portable SQLite Backup, Smart Merge &amp; Portable Mode</strong>: Use <code>Studio → Backup Studio Database…</code> (WAL-checkpointed <code>VACUUM INTO</code>) to export one clean <code>studio.db</code> snapshot; restore via Full Replace (with automatic safety backup) or <strong>Smart Merge</strong> across PCs; or drop <code>studio.db</code> / <code>portable.txt</code> beside <code>ebookbuild-studio.exe</code> for zero-config Portable Mode.</li>
          </ul>
        </div>
      `;

    case 'troubleshooting':
      return `
        <div class="mini-card help-card">
          <h3>16 · Troubleshooting &amp; FAQ Playbook</h3>
          ${kvList([
            { title: 'EPUBCheck fails with RSC-005 on &amp;nbsp; or &amp;mdash;', meta: 'Cause: EPUB 3 XHTML forbids HTML4 named entities', body: '<strong>Fix:</strong> Run Studio Early Pre-Flight (<code>F8</code> jumps to exact <code>Ln, Col</code>). Replace with UTF-8 characters (—, “, ”) or numeric <code>&amp;#160;</code>.' },
            { title: 'Image shows on Windows, fails EPUBCheck (RSC-007)', meta: 'Cause: NTFS is case-insensitive, ZIP/EPUB is case-sensitive', body: '<strong>Fix:</strong> Watch Studio’s <code>PRE-LINK-001</code> error — it checks actual disk casing via <code>os.ReadDir</code> and reports exact mismatches before build.' },
            { title: 'External citation flagged by PRE-LINK-004 (Link Rot)', meta: 'Cause: Live URL has no nearby archive.org / archive.today link', body: '<strong>Fix:</strong> Save at <code>web.archive.org/save</code> or <code>archive.today</code> and place the archived URL beside the live link (or toggle <code>PRE-LINK-004</code> in ⚙ Rulelist).' },
            { title: 'Polytonic Greek breathings/accents scatter on older e-ink', meta: 'Cause: Loose combining diacritics or incomplete font cmap', body: '<strong>Fix:</strong> Use NFC precomposed characters (<code>U+1F00–U+1FFF</code>) and verify your embedded font in Studio’s Hyperglot Character Map.' },
            { title: 'Chapter looks crisp on desktop, washed out on Kindle', meta: 'Cause: Low-contrast pastel colours on 16-greyscale e-ink', body: '<strong>Fix:</strong> Switch both XHTML Previewer and EPUB Reader to <strong>Kindle Paperwhite (E-Ink Mono)</strong> to verify contrast early.' },
            { title: 'Image colours invert or look neon in EPUB', meta: 'Cause: CMYK colour profile exported for print', body: '<strong>Fix:</strong> Always export EPUB covers &amp; interior images in <strong>sRGB</strong> PNG/JPEG; keep CMYK strictly for print PDFs.' },
            { title: 'Tesseract OCR not detected on Windows', meta: 'Cause: Tesseract binary not installed or not on PATH', body: '<strong>Fix:</strong> Windows 10/11 Built-in OCR (WinRT) works automatically with zero install! For Esperanto/Ancient Greek, run <code>winget install UB-Mannheim.TesseractOCR</code>.' },
            { title: 'Moving Studio to a new computer safely', meta: 'Cause: Copying a live WAL SQLite file manually can miss frames', body: '<strong>Fix:</strong> Use <code>Studio → Backup Studio Database…</code> (<code>VACUUM INTO</code>), then Restore or Smart Merge on the new PC — or enable Portable Mode!' },
          ])}
        </div>

        <div class="mini-card help-card">
          <h3>Publishing, Typography &amp; EPUB Glossary (24 Terms)</h3>
          <div class="help-glossary-grid">
            ${[
              ['ARC Checksums', 'Cryptographic hashes (MD5, SHA-256, SHA-512) generated on build to verify file integrity and identify exact Advance Reader Copy editions.'],
              ['Agglutination', 'Forming words seamlessly from roots &amp; affixes (Esperanto: pom + arb + -ar- + -o = pomarbaro, “apple orchard”).'],
              ['Bates Numbering', 'Sequential alphanumeric page stamping (e.g. MP-0001) across single or multi-PDF batches for legal, archival, and editorial production.'],
              ['BCP-47', 'Standard language tags used in xml:lang and OPF dc:language (en-GB, en-US, eo, grc, el, zh-Hans, he, ar).'],
              ['DDC (Dewey Decimal)', 'Dewey Decimal Classification (000–999) stored in Studio’s Library, metadata.json, and OPF <dc:subject>.'],
              ['EPUBCheck', 'Official W3C validator for EPUB 2 &amp; 3 packages. Studio catches most errors early via its separate 27-rule Pre-Flight list.'],
              ['Estia (Εστία)', 'Historic Athens daily newspaper famous for maintaining polytonic Greek orthography after Greece’s 1982 monotonic reform.'],
              ['FXL (Fixed-Layout)', 'Pixel-locked EPUB layout for picture books/comics — avoid for prose where reflowable text is superior.'],
              ['H-System &amp; X-System', 'Esperanto ASCII diacritic conventions: Zamenhof’s 1887 H-system (ch/gh/hh/jh/sh) and lossless X-system (cx/gx/hx/jx/sx/ux).'],
              ['Hyperglot', 'Auditing a font’s SFNT cmap table to prove whether it supports every required glyph of a language before embedding.'],
              ['Kashida (Tatweel)', 'Arabic horizontal baseline elongation character (ـ) used in traditional calligraphic justification.'],
              ['Link Rot', 'Decay of external web URLs over time (404s, domain expiry, paywalls) — defeated by pairing citations with archive.org / archive.today.'],
              ['NavDoc (toc.xhtml)', 'Mandatory EPUB 3 HTML5 Navigation Document (<nav epub:type="toc"> and <nav epub:type="landmarks">).'],
              ['NCX (toc.ncx)', 'Legacy EPUB 2 XML TOC; Studio generates it alongside EPUB 3 NavDoc when enableNcx is true for older ADE/Kobo/Kindle support.'],
              ['OCF &amp; OPF', 'OCF = strict EPUB ZIP container rules; OPF (content.opf) = metadata, manifest, spine &amp; guide XML.'],
              ['OLE (Originala Literaturo Esperanta)', 'Sten Johansson’s comprehensive online bibliography &amp; review portal for original Esperanto literature (esperanto.net/literaturo/).'],
              ['ONIX for Books 3.0', 'International XML trade metadata standard sent to wholesalers, Ingram, Amazon, Apple, and libraries.'],
              ['Orphan / Widow', 'Orphan: first line of a paragraph stranded at page bottom. Widow: last line stranded at top of next page.'],
              ['PDFium', 'Google’s Apache-2.0 native PDF engine embedded compressed inside Studio and loaded via pure-Go LazyDLL (zero PDF.js).'],
              ['Polytonic / Monotonic', 'Polytonic Greek preserves breathings &amp; 3 pitch accents (like musical notation); Monotonic (1982) uses only the tonos (´) + diaeresis.'],
              ['PVP Index', 'Allan Dib’s niche selection score: Personal fulfilment, Value to market, and Profitability.'],
              ['Recto / Verso', 'Recto = right-hand (odd) page of a physical spread; Verso = left-hand (even) page.'],
              ['TASL Attribution', 'Creative Commons credit formula: Title, Author, Source URL (+ archive link), and Licence URL.'],
              ['Vortaro', 'Esperanto for “dictionary” (vort = word + -ar- = collection + -o = noun).'],
            ].map(([term, def]) => `
              <div class="help-gloss-item">
                <strong>${term}</strong>
                <div>${escapeHTML(def)}</div>
              </div>
            `).join('')}
          </div>
        </div>
      `;

    case 'shortcuts':
      return `
        <div class="mini-card help-card">
          <h3>17 · Complete Keyboard Shortcuts Reference</h3>
          <h4 style="margin:10px 0 6px;font-size:12.5px;color:var(--accent)">Navigation, Palette &amp; Files</h4>
          ${kvList([
            { title: '<kbd class="help-kbd">Ctrl+Shift+P</kbd> · Command Palette', body: 'Search and run any Studio command.' },
            { title: '<kbd class="help-kbd">Ctrl+P</kbd> · Fuzzy Quick Open', body: 'Open any project file (or type <code>:42</code> to jump directly to line 42).' },
            { title: '<kbd class="help-kbd">Ctrl+G</kbd> · Go to Line', body: 'Jump immediately to any line number.' },
            { title: '<kbd class="help-kbd">Ctrl+S</kbd> / <kbd class="help-kbd">Ctrl+Shift+S</kbd> · Save / Save All', body: 'Save the active file or every modified open tab.' },
            { title: '<kbd class="help-kbd">Ctrl+Shift+O</kbd> · Open Any External File', body: 'Auto-routes EPUB, PDF, CBZ, XPS, Fonts, Images, SQLite DBs &amp; source code.' },
            { title: '<kbd class="help-kbd">F11</kbd> · Toggle Full Screen', body: 'Distraction-free writing and proofing.' },
          ], true)}

          <h4 style="margin:12px 0 6px;font-size:12.5px;color:var(--accent)">Dial-1 Code Editor &amp; Line Operations</h4>
          ${kvList([
            { title: '<kbd class="help-kbd">Tab</kbd> / <kbd class="help-kbd">Shift+Tab</kbd> · Indent / Outdent', body: 'Undo-safe multi-line &amp; whole-line indentation (also <kbd class="help-kbd">Ctrl+]</kbd> / <kbd class="help-kbd">Ctrl+[</kbd>).' },
            { title: '<kbd class="help-kbd">Ctrl+Shift+K</kbd> · Delete Line(s)', body: 'Delete current line or all selected lines cleanly.' },
            { title: '<kbd class="help-kbd">Ctrl+Shift+J</kbd> · Join Lines', body: 'Join selected lines or pull the next line up.' },
            { title: '<kbd class="help-kbd">Alt+Up</kbd> / <kbd class="help-kbd">Alt+Down</kbd> · Move Line(s)', body: 'Shift current or selected lines up or down.' },
            { title: '<kbd class="help-kbd">Ctrl+D</kbd> · Duplicate Line(s)', body: 'Duplicate the active line or selection.' },
            { title: '<kbd class="help-kbd">Ctrl+/</kbd> · Toggle Line Comment', body: 'Works across XHTML, CSS, JS, Go, Python, LaTeX, etc.' },
            { title: '<kbd class="help-kbd">Ctrl+Space</kbd> / <kbd class="help-kbd">F1</kbd> · CSS IntelliSense &amp; Reference', body: 'Project <code>.class</code>/<code>#id</code> &amp; CSS property autocomplete + contextual W3C/MDN card.' },
            { title: '<kbd class="help-kbd">Alt+Z</kbd> · Toggle Word Wrap', body: 'Switch soft line wrapping on or off (persisted in SQLite).' },
          ], true)}

          <h4 style="margin:12px 0 6px;font-size:12.5px;color:var(--accent)">Pre-Flight, Bookmarks, Find &amp; Build</h4>
          ${kvList([
            { title: '<kbd class="help-kbd">F8</kbd> / <kbd class="help-kbd">Shift+F8</kbd> · Next / Prev Problem (Ln &amp; Col)', body: 'Step directly through Pre-Flight Errors, Warnings &amp; Info by exact line and column.' },
            { title: '<kbd class="help-kbd">Ctrl+F2</kbd> / <kbd class="help-kbd">F2</kbd> / <kbd class="help-kbd">Shift+F2</kbd> · Bookmarks', body: 'Toggle or cycle clickable gutter line bookmarks.' },
            { title: '<kbd class="help-kbd">Ctrl+F</kbd> / <kbd class="help-kbd">Ctrl+H</kbd> / <kbd class="help-kbd">Ctrl+Shift+F</kbd> · Find &amp; Replace', body: 'Go RE2 regex search in active file or across the entire book project.' },
            { title: '<kbd class="help-kbd">Ctrl+Shift+B</kbd> · Build EPUB &amp; Validate', body: 'Compile EPUB 2.0.1/3.3 with ARC checksums and validation.' },
            { title: '<kbd class="help-kbd">Ctrl+Shift+V</kbd> · Toggle Live Preview', body: 'Side-by-side XHTML, Markdown, or SVG live preview.' },
          ], true)}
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
      : `<div class="empty-state" style="padding:32px">No handbook topics matched “${escapeHTML(st.query)}”. Try <code>polytonic</code>, <code>tonos</code>, <code>allan dib</code>, <code>tim owen</code>, <code>gerda malaperis</code>, <code>1-hour bible</code>, <code>somafm</code>, <code>archive.today</code>, or <code>wikimedia</code>.</div>`;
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
        <span class="lib-val-pill muted">${HELP_SECTIONS.length} Chapters · List-First · Offline</span>
      </div>
      <div class="reader-tb-group">
        <input type="text" id="help-search" value="${escapeHTML(st.query)}" placeholder="Search 17 chapters: Polytonic Greek, Dib, Tim Owen, 1-Hour Bible, SomaFM…" style="width:360px;background:var(--bg-input);color:var(--fg-strong);border:1px solid var(--border-strong);border-radius:4px;padding:4px 9px;font-size:12px"/>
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
  container.querySelectorAll('[data-help-url]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (hooks && hooks.openExternalURL) hooks.openExternalURL(btn.dataset.helpUrl);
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
