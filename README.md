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
  - **Syntax Highlighting** for XHTML, HTML, XML, CSS, Markdown, JSON, Go, V, JS, Python, Perl, PHP/WordPress, LaTeX/LyX, LilyPond, VBA, Batch, Bash, EPUB SMIL/WebVTT, and CP437 `.nfo` / `.diz`.
  - **Style Guide Typography Linter & Auto-Fixer**: tag-safe smart quotes (`“ ” ‘ ’`), primes (`′ ″`), em dashes (`—`), and ellipses (`…`).
  - **Go RE2 Regex Lab & Saved Catalogue**: test, match, replace in file, across project, or across all open tabs.
  - **Monospace Editor Font Studio**: bundled SIL OFL **Cascadia Mono** default plus curated monospace presets, variable weight/size/line-height sliders, and live typographic specimens.
  - **6 Built-in Themes**: Motley Press Dark (Default), Motley Press Light, Dracula, Alucard (Light), Solarized Dark, and Solarized Light — each with standard theme selection colours.

### Live Side-by-Side Previewers
- **Live XHTML & Markdown Previewer**: opens automatically side-by-side when editing `.xhtml`, `.html`, `.md`, `.markdown`, `.svg`, or `.nfo` files.
  - **Device Size Emulation**: Fluid, Smartphone, 6" Kindle/E-Reader, **5×8" Print Page**, iPad Mini, iPad, and iPad Pro, with Portrait/Landscape rotation, Zoom (`50%–200%`), Paper / Sepia / Night themes, and Full Screen (`Esc`).
  - **Bundled Offline Typography**: SIL OFL **Literata** (serif fallback), **Roboto** (default Markdown sans-serif), **Sorts Mill Goudy**, **Vollkorn**, **Merriweather**, and **Cascadia Mono**.
  - **GFM Markdown Engine**: tables with column alignment, task lists, strikethrough, fenced code language badges, heading anchor slugs, relative project image inlining, and clickable links — plus one-click **Markdown → EPUB 3 XHTML** conversion.

### Readers & Fast Library
- **EPUB Reader**: 1-Page & 2-Page spread views, toggleable 3D **Page Turn** vs **Slide** animation, collapsible nested **Contents** & **Landmarks**, device emulation, live **OpenType** feature toggles (`Liga`, `SmCp`, `Oldstyle`, `Lining`, `Tabular`), offline **Read Aloud (TTS)**, and persistent 4-colour highlights & notes.
- **Offline Mozilla PDF.js Reader**: 1-Page & 2-Page book spreads with **Cover Solo** toggle, exact total page counts, collapsible **Contents** outline drawer, offline TTS, and persistent 4-colour text annotations & page notes.
- **Library (EPUB Library & PDF Collection)**:
  - Fast SQLite-indexed search by **All Fields**, **Title**, **Author**, **Publisher**, **Subject**, **Language**, **Folder / Path**, or **Checksum**.
  - On-demand cover streaming (`/library-cover/<id>`), background **First-Page PDF Cover Generator**, **Parent Folder** filter, **HTML description toggle**, and **SHA-256 Deduplicator** (`×N` badges).
- **SQLite Cross-Path Annotation & Notes Preservation**: highlights, reader notes, and OneNote-style **Studio Notes** are matched across exact path, SHA-256, MD5, and filename so moving, renaming, or rebuilding a book never loses your notes.

### Typography, Media & Language Tools
- **Unicode Character Map & Hyperglot Engine**: official **Unicode Blocks** default, **By Language** sorting, and pure-Go SFNT `cmap` (Format 4 & 12) **Hyperglot Font Support** across 28 languages (bundled fonts + any local `.ttf`/`.otf`/`.woff` file) with **Literata** serif glyph previews.
- **Dedicated Font Previewer**: pure-Go SFNT / WOFF 1.0 / WOFF 2.0 metadata parser, variable `fvar` axes & OpenType `GSUB`/`GPOS` toggles, live pangram waterfall, clickable Glyph Map, and `@font-face` generator.
- **Image Previewer & Quick Edit**: `.png`, `.apng`, `.jpg`, `.gif`, `.webp`, `.avif`, `.bmp`, `.ico`, and `.svg` viewer with EXIF/DPI/alpha/animation inspection, checkerboard backdrop, pure-Go crop/resize, and **Test in XHTML** before saving.
- **Multi-Language Offline Dictionaries & Esperanto 101**: US/UK English, Esperanto (`vortaro` + morphological stemmer + 16 rules & correlatives), French, German, Spanish, Italian, Koine/Polytonic & Modern Greek, plus an **EPUB Folder Corpus Scanner**.

### Publishing, Scanning & Production Suite
- **EPUB 2.0.1 & 3.3 Builder & Validator**: builds clean EPUB archives from `metadata.json` + spine/TOC, generates **SHA-256 / MD5 ARC Checksums**, and reports live diagnostics with click-to-line navigation.
- **Full ONIXEdit Replacement**: import/edit **ONIX 2.1 / 3.0 XML** or `metadata.json`, manage multiple editions (EPUB, Paperback, Hardback, Audiobook), multi-contributor roles, territory pricing, BISAC/THEMA, **GS1 ISBN-13 check-digit validation**, live XML preview, and ONIX 3.0 export.
- **Scan & OCR (Acquire & Proof)**:
  - Capture pages via **📷 Phone Link / USB Webcam** live viewfinder (with rotation & high-res snapshot), **WIA / TWAIN / NAPS2 / SANE** scanners (300 DPI JPG/TIFF), or local scanned images.
  - Run offline OCR via **Tesseract OCR** or zero-install **Windows Built-in OCR (WinRT)** automatic fallback, proof side-by-side with Smart Quotes cleanup, and export straight to a Motley Press **EPUB 3 XHTML** chapter.
- **Offline PDF Toolkit**: text extraction, merge, split, compress, AES-256 encrypt, active HTML/Markdown → PDF, and pure-Go **E-Signature Approval Proof PDF**.
- **Built-in Git / GitHub SCM**, **SQLite Database Inspector**, **Studio Notes** (OneNote-style), **Micropublisher & Business CRM** (Catalog, Font Licenses, Copyright/Public Domain, Tasks, 1-Page Marketing, ITILv5, Cyber Essentials & ISO 9001), **Project Folder Manager** (Relink / Prune Missing), and **Studio Jukebox** (SomaFM, Spotify, `~/Music`).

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
│   ├── db/                     # Pure-Go SQLite (projects, library, annotations, notes, CRM)
│   ├── dictionary/             # Multi-language offline dictionaries + Esperanto 101 + corpus scanner
│   ├── epub/                   # EPUB 2.0.1/3.3 builder, validator, reader, library & PDF indexer
│   ├── gitclient/              # Built-in Git/GitHub SCM integration
│   ├── importer/               # DOCX / Markdown / PDF manuscript importer
│   ├── jukebox/                # SomaFM & local ~/Music player backend
│   ├── mediaview/              # SFNT/WOFF font parser, Hyperglot cmap engine, image EXIF & crop/resize
│   ├── onix/                   # ONIX 2.1/3.0 XML importer, ISBN-13 validator & ONIX 3.0 exporter
│   ├── pdftools/               # Offline PDF merge/split/compress/encrypt/extract/e-sign proof
│   ├── regexlab/               # Go RE2 regex engine & batch replacer
│   ├── scanocr/                # WIA/NAPS2/SANE scanner, webcam capture, Tesseract & Windows WinRT OCR
│   ├── sqliteview/             # Built-in SQLite database browser & SQL runner
│   └── workspace/              # File tree, CSS symbol indexer & real-time workspace watcher
└── frontend/dist/
    ├── index.html              # Workbench shell
    ├── css/studio.css          # 6 themes, zero-drift whitespace & reader/preview styling
    ├── fonts/                  # Bundled SIL OFL fonts (Cascadia Mono, Literata, Roboto, Goudy, Vollkorn, Merriweather)
    ├── vendor/pdfjs/           # Offline Mozilla PDF.js (Apache-2.0)
    └── js/                     # 13 zero-build native ES modules
```

---

## License

Licensed under the **GNU General Public License v3.0** — see [LICENSE.md](LICENSE.md) for details. Bundled fonts are licensed under the **SIL Open Font License 1.1**, and bundled PDF.js is licensed under **Apache-2.0**.
