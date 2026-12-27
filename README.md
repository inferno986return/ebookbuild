# Ebookbuild Studio

**An all-in-one, 100% offline desktop IDE, reader, library, and micropublisher production suite for crafting standards-compliant EPUB 2.0.1 & EPUB 3.3 books.**

Built in pure Go (`CGO_ENABLED=0`) with **Wails v2** and embedded **SQLite** (`modernc.org/sqlite`), Ebookbuild Studio compiles into a single self-contained native binary with zero cloud dependencies, zero telemetry, and zero AI required.

---

## Highlights

### Authoring & Code Editor
- **Dedicated Code Editor Engine** (`code-editor.js`):
  - Undo-safe multi-line & whole-line **`Tab` / `Shift+Tab`** (plus `Ctrl+]` / `Ctrl+[`), **`Ctrl+Shift+K`** delete line(s), **`Ctrl+Shift+J`** join lines, **`Alt+Up` / `Alt+Down`** move lines, **`Ctrl+D`** duplicate line(s), and smart `Backspace` outdent.
  - **Motley Press / VS Code Smart Auto-Indent** on `Enter`: root parent tags (`<html>`, `<head>`, `<body>`, `<!DOCTYPE`, `<?xml`) at `0` indent, standard body children at `1` indent, continuation `<p>` tags and nested container children at `2+` indents, `<tag>|</tag>` auto-split, and blank-line reset.
  - **Auto-close XHTML tags & pairs** (`() [] {} ""`), **matching tag/bracket partner jump**, **active-line highlight**, **vertical indent guides**, clickable **gutter bookmarks** (`Ctrl+F2` / `F2` / `Shift+F2`), and **zero-drift visible whitespace** (`→` tab arrows & `·` space dots in `All`, `Indentation & Trailing`, or `Off` modes).
  - **Notepad++ / UltraEdit Line & Text Ops**: Sort lines (`A→Z` / `Z→A`), Remove Duplicates, Trim Trailing Whitespace, Convert Tabs↔Spaces, `UPPERCASE` / `lowercase` / Editorial `Title Case`, and clickable `LF` / `CRLF` status-bar toggle.
  - **Command Palette (`Ctrl+Shift+P`)**, **Fuzzy Quick Open (`Ctrl+P`)**, and **Go to Line (`Ctrl+G` / `:line`)**.
  - **CSS `.class` / `#id` IntelliSense**: indexes project stylesheets, flags undefined XHTML classes/IDs with wavy red underlines, previews live CSS rules in breadcrumbs with jump-to-line, and provides `Ctrl+Space` autocomplete + W3C EPUB 3.3 / MDN reference cards.
  - **Syntax Highlighting** for XHTML, HTML, XML/DocBook, CSS, Markdown, JSON/Bibis-Go (`.bibis`), **RTF (`.rtf`)**, LaTeX/TeX/LyX (`.tex`/`.latex`/`.ltx`/`.lyx`), Go, V, JS, Python, Perl, PHP/WordPress, LilyPond, VBA, Batch, Bash, EPUB SMIL/WebVTT, and CP437 `.nfo` / `.diz`.
  - **Style Guide Typography Linter & Auto-Fixer**: tag-safe smart quotes (`“ ” ‘ ’`), primes (`′ ″`), em dashes (`—`), and ellipses (`…`).
  - **Go RE2 Regex Lab & Saved Catalogue**: test, match, replace in file, across project, or across all open tabs.
  - **Monospace Editor Font Studio**: bundled SIL OFL **Cascadia Mono** default plus curated monospace presets, variable weight/size/line-height sliders, and live typographic specimens.
  - **6 Built-in Themes**: Motley Press Dark (Default), Motley Press Light, Dracula, Alucard (Light), Solarized Dark, and Solarized Light — each with standard theme selection colours.

### Live Side-by-Side Previewers
- **Live XHTML & Markdown Previewer**: opens automatically side-by-side when editing `.xhtml`, `.html`, `.md`, `.markdown`, `.svg`, or `.nfo` files.
  - **Device Size Emulation**: Fluid, Smartphone, 6" Kindle/E-Reader, **5×8" Print Page**, iPad Mini, iPad, and iPad Pro, with Portrait/Landscape rotation, Zoom (`50%–200%`), Paper / Sepia / Night / **Kindle Paperwhite (E-Ink Monochrome)** themes, and Full Screen (`Esc`).
  - **Bundled Offline Typography**: SIL OFL **Literata** (serif fallback), **Roboto** (default Markdown sans-serif), **Sorts Mill Goudy**, **Vollkorn**, **Merriweather**, and **Cascadia Mono**.
  - **GFM Markdown Engine**: tables with column alignment, task lists, strikethrough, fenced code language badges, heading anchor slugs, relative project image inlining, and clickable links — plus one-click **Markdown → EPUB 3 XHTML** conversion.

### Readers & Fast Library
- **EPUB Reader**: 1-Page & 2-Page spread views, toggleable 3D **Page Turn** vs **Slide** animation, **crisp vector zoom (`50%–300%`) with horizontal scrolling**, **Kindle Paperwhite Monochrome E-Ink** testing mode, collapsible nested **Contents** & **Landmarks**, **♿ Accessibility & NVDA Screen Reader Audit** (checks missing `alt`, heading skips, `xml:lang`, `<title>`, empty links, ARIA/`epub:type` landmarks, and linear NVDA reading order), device emulation, live **OpenType** feature toggles (`Liga`, `SmCp`, `Oldstyle`, `Lining`, `Tabular`), offline **Read Aloud (TTS)**, and persistent 4-colour highlights & notes.
- **Native PDFium Reader & Pro PDF Studio** *(zero PDF.js)*:
  - Powered in-process by Google's Apache-2.0 **PDFium** engine (`pdfium.dll` embedded compressed and loaded via pure-Go `LazyDLL` with zero file locking) + pure-Go **`pdfcpu`**.
  - **SumatraPDF-Inspired Reading**: `1 Page`, `2 Pages` (+ `Cover Solo`), `Continuous Scroll`, interactive **Thumbnails** rail, nested **Contents** outline, full-document `Ctrl+F` search, selectable text layer, SQLite 4-colour annotations & page notes, `↻ Reload`, offline TTS, and Full Screen.
  - **Pro PDF Studio Drawer**: **iLovePDF-style Split & Subsets** (visual page picker, custom ranges → separate files or merged subset, split every N pages, split by bookmarks), **Visual Page Organizer** (reorder, rotate 90°, duplicate, delete), **Bates Numbering** (single or multi-PDF batch), **Watermarks / Headers / Footers / Stamps**, **Visual E-Signature Placement** (draw/type/upload PNG → click page to place → bake into PDF), **Permanent Black-Box Redaction**, and **Print Preflight & AES-256 Encrypt/Decrypt**.
- **Native CBZ Comic Reader & XPS / OpenXPS Reader**:
  - **CBZ Comic Reader** (`.cbz`): natural page sorting, `ComicInfo.xml` metadata, `1 Page` / `2 Pages` spread + `Cover Solo`, and **RTL Manga** reading order.
  - **XPS / OpenXPS Reader** (`.xps`, `.oxps`): pure-Go FixedPage XML → crisp vector SVG renderer with text extraction and offline TTS.
- **Library (EPUB Library & PDF Collection)**:
  - Fast SQLite-indexed search by **All Fields**, **Title**, **Author**, **Publisher**, **Subject**, **Dewey Decimal (DDC)**, **Language**, **Folder / Path**, or **Checksum**, plus inline **Dewey Decimal** editing and OPF `<dc:subject>` extraction/emission.
  - **Reload / Re-Index from Disk** (single-book `↻ Reload Book`, `↻ Reload All`, and full **Right-Click Context Menu** with Open, Reload, Validate/Regenerate Cover, Move to Shelf, Reveal in Explorer, Copy Path/SHA-256, and Remove).
  - **Collapsible Organisers** across All Books, Studio Builds, or any Shelf (group by **Author**, **Publisher**, **Language**, **Subject**, **Dewey Decimal (000–900)**, **Parent Folder**, or **Shelf**), plus a **Unified Left-Sidebar Library & Cross-Platform Folder Scanner** (auto-detecting Calibre Library, Adobe Digital Editions `My Digital Editions`, Kindle, Apple Books, Books, and Downloads).
  - On-demand cover streaming (`/library-cover/<id>`), native **PDFium First-Page PDF Cover Generator** (`/library-pdf-cover/<id>`), one-click **Index All EPUB Library Words → Dictionary**, **Parent Folder** filter, **HTML description toggle**, and **SHA-256 Deduplicator** (`×N` badges).
- **Portable SQLite Backup, Restore, Smart Merge & Portable Mode**:
  - Clean WAL-checkpointed snapshots via `VACUUM INTO` (`Studio → Backup Studio Database…`), **Full Replace** (with automatic safety backup), **Smart Merge** across multiple PCs, and zero-config **Portable Mode** (place `studio.db` or `portable.txt` next to `ebookbuild-studio.exe`).
- **SQLite Cross-Path Annotation & Notes Preservation**: highlights, reader notes, and OneNote-style **Studio Notes** are matched across exact path, SHA-256, MD5, and filename so moving, renaming, or rebuilding a book never loses your notes.

### Typography, Media & Language Tools
- **Unicode Character Map & Hyperglot Engine**: official **Unicode Blocks** default, **By Language** sorting, and pure-Go SFNT `cmap` (Format 4 & 12) **Hyperglot Font Support** across 28 languages (bundled fonts + any local `.ttf`/`.otf`/`.woff` file) with **Literata** serif glyph previews.
- **Dedicated Font Previewer**: pure-Go SFNT / WOFF 1.0 / WOFF 2.0 metadata parser, variable `fvar` axes & OpenType `GSUB`/`GPOS` toggles, live pangram waterfall, clickable Glyph Map, and `@font-face` generator.
- **Image Previewer & Quick Edit**: `.png`, `.apng`, `.jpg`, `.gif`, `.webp`, `.avif`, `.bmp`, `.ico`, and `.svg` viewer with EXIF/DPI/alpha/animation inspection, checkerboard backdrop, pure-Go crop/resize, and **Test in XHTML** before saving.
- **Multi-Language Offline Dictionaries, Koine & Coptic SQLite Lexicons, Typo-Guarded Project Dictionary & Esperanto Vortaro**: US/UK English, dedicated SQLite **`koine_lexicon`** (polytonic Greek + transliteration like `pneuma`, Strong’s numbers, NT occurrences & **Bible verse cross-references**) and **`coptic_lexicon`** (Unicode Coptic + Demotic letters, Sahidic/Bohairic dialects & Egyptian/Greek origins), **Project-Scoped Dictionary (`project_dictionary`) with Typo-Guard Harvester** (pre-checks consistent proper nouns & recurring terms while leaving 1× hapax, Damerau-Levenshtein near-misses, and casing slips unchecked with context & one-click Jump & Fix), comprehensive **Esperanto Vortaro** (including all ~920 original L. L. Zamenhof 1887 *Unua Libro* roots stored in SQLite `esperanto_vortaro` with `unua_libro = true` and badged **`★ Unua Libro (1887)`** in the dictionary overlay, Unicode + X-system + H-system + dynamic-programming predictive agglutination), French, German, Spanish, Italian, plus an **EPUB Folder Corpus Scanner** and one-click **Index All EPUB Library Words**.
- **Comprehensive Offline Help & Micropublisher Handbook** (`?` vertical icon above Settings): 17 deep, **table-free, list-first** searchable handbook chapters (with reading times, 4-group TOC, Prev/Next navigation, callout boxes, one-click Copy templates, and official e-reader font download links) covering Quick Start & Walkthroughs, Complete Guide to E-Books (Valid vs. Publishable + Dual EPUB 2.0.1/3.3), EPUB Craft & Philosophy, Code Editor & CSS, Early Pre-Flight (27 rules including Link Rot / `archive.org` & `archive.today` mirrors), Readers/E-Ink/Apple Books & Kindle Fonts/NVDA, **Greek (Pre-Greek Minoan/Linear A & B/Phaistos Disc, Monotonic vs. Polytonic 101, *Estia* & Liturgy, In-Depth Koine & Coptic Greek), Cyrillic (Bulgarian, Serbian, Russian, Ukrainian & Non-Slavic Mongolian), & CJKV (Top 30 Most Used Hanzi across Chinese/Japanese/Korean/Vietnamese, Intro to Korean Hangul *jamo* → *eumjeol* syllable blocks & Simplified vs. Traditional Chinese)**, **Esperanto (16 Rules, Word List, X/H-System, Works, *Esperantujo*, *Kongresoj*, *Vikipedio* & Sten’s OLE)**, **Religions (Christianity/Bible 101/UK KJV Crown Copyright, Judaism/Tanakh–Talmud–Zohar, Islam/Qur’an & *Kutub al-Sittah*)**, **Link Rot & Web Archival**, **Stock Images & Wikimedia Commons**, **External Apps (Affinity, Adobe CC, Artcraft, Bibis-Go)**, **Allan Dib Marketing (1-Page Marketing Plan & Lean Marketing)**, **Recommended Reading (*1-Page Marketing Plan*, *Lean Marketing*, *1-Hour Bible*, Tim Owen, *Gerda Malaperis!*) & Focus Music Guide**, PDFium/OCR/Library/Git 101/Portable SQLite, Troubleshooting & 24-term Glossary, and Keyboard Shortcuts + Go RE2 Regexes.

### Publishing, Scanning & Production Suite
- **EPUB 2.0.1 & 3.3 Builder, Early Pre-Flight (Separate Rulelist) & EPUBCheck**:
  - **Early Pre-Flight Rulelist** (`preflight_rules.go` + `preflight.go`): 27 independent rules across 7 categories flagging **Errors**, **Warnings**, and **Info** *live while editing*, on save, and before EPUBCheck — including **Link Rot / Web Archival** flagging (`PRE-LINK-004` checking for `archive.org` / `web.archive.org` and all approved `archive.today` mirrors `.today`/`.is`/`.ph`/`.fo`/`.li`/`.md`/`.vn`), EPUB-2.0.1-aware checks, **exact `Ln, Col`** reporting, inline offending-column code snippets, clickable editor gutter dots, live top-of-editor error strip, `F8` / `Shift+F8` jump, EPUBCheck equivalent code tags (`PRE-XML-002 → RSC-005`), per-rule enable/disable & severity overrides, and optional per-project `preflight-rules.json` export.
  - Builds clean EPUB archives from `metadata.json` + spine/TOC, generates **SHA-256 / MD5 ARC Checksums**, and runs local **W3C EPUBCheck** (CLI/JAR) or native Go OCF/OPF validation.
- **Full ONIXEdit Replacement**: import/edit **ONIX 2.1 / 3.0 XML** or `metadata.json`, manage multiple editions (EPUB, Paperback, Hardback, Audiobook), multi-contributor roles, territory pricing, BISAC/THEMA, **GS1 ISBN-13 check-digit validation**, live XML preview, and ONIX 3.0 export.
- **Scan & OCR (Acquire & Proof)**:
  - Capture pages via **📷 Phone Link / USB Webcam** live viewfinder (with rotation & high-res snapshot), **WIA / TWAIN / NAPS2 / SANE** scanners (300 DPI JPG/TIFF), or local scanned images.
  - Run offline OCR via **Tesseract OCR** or zero-install **Windows Built-in OCR (WinRT)** automatic fallback, proof side-by-side with Smart Quotes cleanup, and export straight to a Motley Press **EPUB 3 XHTML** chapter.
- **Offline PDF Toolkit**: text extraction, merge, split, compress, AES-256 encrypt, active HTML/Markdown → PDF, and pure-Go **E-Signature Approval Proof PDF**.
- **100% Pure-Go Multi-Format Manuscript Importer**: converts **Word (`.docx`)**, **Apple Pages (`.pages`)**, **LibreOffice Writer (`.odt`)**, **RTF (`.rtf`)**, **LaTeX / TeX (`.tex`, `.latex`)**, **bibisco (`.bibisco2`)**, **Bibis-Go (`.bibis`, `.json`, `.db`)**, **PDF (`.pdf`)**, **Markdown**, and **HTML/XHTML** directly into clean Motley Press EPUB 3 XHTML with zero external dependencies required.
- **Universal VCS & Anti-MITM TLS Guard (Git · SVN · Fossil Ready)**: built-in Git SCM (stage/unstage, diff, commit, branches, pull/push) guarded by pure-Go **HTTPS Certificate Scrutiny & SQLite SPKI Pinning (`vcs_tls_pins`)** across GitHub, GitLab, Codeberg, Forgejo/Gitea, self-hosted Git servers, and future SVN/Fossil HTTPS remotes — blocking plaintext `http://`/`git://` downgrades, `http.sslVerify=false` tampering, on-path MITM proxy issuers, and unexpected certificate swaps before transmitting credentials.
- **SQLite Database Inspector**, **Studio Notes** (OneNote-style), **Micropublisher & Business CRM** (Catalog, Font Licenses, Copyright/Public Domain, Tasks, 1-Page Marketing, ITILv5, Cyber Essentials & ISO 9001), and **Project Folder Manager** (Relink / Prune Missing).

---

## Building from Source

### Prerequisites
- **Go 1.26+** (`CGO_ENABLED=0` — no C compiler required)
- **Windows 10/11** (uses system WebView2 runtime; Linux/macOS supported via Wails v2)
- *Optional*: [Tesseract OCR](https://github.com/UB-Mannheim/tesseract/wiki) (`winget install UB-Mannheim.TesseractOCR`) for multi-language OCR (`eng`, `epo`, `grc`, `fra`, `deu`, etc. — Windows 10/11 Built-in OCR works automatically without installing Tesseract), and [NAPS2](https://www.naps2.com/) for TWAIN/ADF scanners.

### Run Tests
```bash
go vet ./internal/...
go test -v ./internal/...
```

### Build Windows Production Binary (works from Windows or WSL Linux)
```bash
GOOS=windows GOARCH=amd64 CGO_ENABLED=0 go build \
  -tags desktop,production \
  -ldflags "-w -s -H windowsgui" \
  -o build/bin/ebookbuild-studio.exe .
```

---

## Keyboard Shortcuts Quick Reference

| Shortcut | Action |
| :--- | :--- |
| `Ctrl+Shift+P` | Command Palette |
| `Ctrl+P` | Fuzzy Quick Open File (or type `:42` to jump to line) |
| `Ctrl+G` | Go to Line |
| `Ctrl+S` / `Ctrl+Shift+S` | Save Active File / Save All Modified Files |
| `Ctrl+Shift+B` | Build EPUB & Run Validator |
| `Ctrl+Shift+V` | Toggle Live Side-by-Side Preview (XHTML / Markdown / SVG) |
| `Ctrl+F` / `Ctrl+H` | In-File Find & Replace (Go RE2 Regex) |
| `Ctrl+Shift+F` | Search & Replace in Book |
| `Tab` / `Shift+Tab` | Indent / Outdent Line(s) (Multi-line & selection safe) |
| `Ctrl+]` / `Ctrl+[` | Force Indent / Outdent Line(s) |
| `Ctrl+Shift+K` | Delete Entire Line(s) |
| `Ctrl+Shift+J` | Join Selected / Next Lines |
| `Alt+Up` / `Alt+Down` | Move Line(s) Up / Down |
| `Ctrl+D` | Duplicate Current Line(s) |
| `Ctrl+/` | Toggle Line Comment |
| `Ctrl+F2` / `F2` / `Shift+F2` | Toggle / Next / Previous Line Bookmark |
| `F8` / `Shift+F8` | Jump to Next / Previous Pre-Flight Error, Warning, or Info (Exact Line & Col) |
| `Ctrl+Space` | CSS `.class` / `#id` & Property IntelliSense |
| `Alt+Z` | Toggle Word Wrap |
| `F11` | Toggle Full Screen |

---

## Project Layout

```text
ebookbuild/
├── main.go                     # Wails v2 entry point & embedded frontend assets
├── app.go                      # Go backend API bindings & HTTP asset streamer
├── window_windows.go           # Windows Per-Monitor V2 DPI & taskbar-safe placement
├── internal/
│   ├── db/                     # Pure-Go SQLite (projects, library, annotations, notes, CRM, VACUUM INTO backup/merge)
│   ├── dictionary/             # Multi-language offline dictionaries + Esperanto 101 + EPUB corpus scanner
│   ├── docreaders/             # Pure-Go CBZ Comic Reader (ComicInfo.xml) & XPS/OpenXPS → SVG Reader
│   ├── epub/                   # EPUB 2.0.1/3.3 builder, validator, reader, library, Dewey DDC & PDF indexer
│   ├── gitclient/              # Built-in Git/GitHub SCM integration
│   ├── importer/               # DOCX / Markdown / PDF manuscript importer
│   ├── jukebox/                # SomaFM loopback HTTP/1.1 streamer & local ~/Music player backend
│   ├── mediaview/              # SFNT/WOFF font parser, Hyperglot cmap engine, image EXIF & crop/resize
│   ├── onix/                   # ONIX 2.1/3.0 XML importer, ISBN-13 validator & ONIX 3.0 exporter
│   ├── pdfium/                 # Embedded Apache-2.0 pdfium.dll + pure-Go Windows LazyDLL wrapper
│   ├── pdftools/               # Pure-Go pdfcpu Pro PDF Suite (Split, Organize, Bates, Stamps, E-Sign, Redact, Encrypt)
│   ├── regexlab/               # Go RE2 regex engine & batch replacer
│   ├── scanocr/                # WIA/NAPS2/SANE scanner, webcam capture, Tesseract & Windows WinRT OCR
│   ├── sqliteview/             # Built-in SQLite database browser & SQL runner
│   └── workspace/              # File tree, CSS symbol indexer & real-time workspace watcher
└── frontend/dist/
    ├── index.html              # Workbench shell
    ├── css/studio.css          # 6 themes, Paperwhite E-Ink, zero-drift whitespace & reader/preview styling
    ├── fonts/                  # Bundled SIL OFL fonts (Cascadia Mono, Literata, Roboto, Goudy, Vollkorn, Merriweather)
    └── js/                     # 15 zero-build native ES modules
```

---

## License

Licensed under the **GNU General Public License v3.0** — see [LICENSE.md](LICENSE.md) for details. Bundled fonts are licensed under the **SIL Open Font License 1.1**, and bundled **PDFium** (`pdfium.dll`) and **`pdfcpu`** are licensed under **Apache-2.0**.
