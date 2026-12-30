# Ebookbuild Studio

**An offline craft IDE for standards-compliant EPUB 2.0.1 & EPUB 3.3 publishing, archival OCR, typography inspection, and ONIX 3.0 metadata — built in pure Go.**

Built in pure Go (`CGO_ENABLED=0`) with **Wails v2**, embedded **SQLite** (`modernc.org/sqlite`), and in-process Apache-2.0 **PDFium**, Ebookbuild Studio compiles into a single self-contained native desktop executable (`Windows`, `macOS`, `Linux`) with zero cloud dependencies, zero subscriptions, zero telemetry, and zero AI required.

---

## Screenshots

### Dracula XHTML Editor, 5-Colour Proofing & Toggleable Editorial Reference Cards
![Ebookbuild Studio — Dracula XHTML Editor, Placename Map Card, IT/Legal Acronym Card, Firearms Reference & Periodic Element Card](docs/screenshots/studio-editor-cards.png)

### Dedicated Live Book Tester (`▶ Test Book`) & Font Previewer (Hyperglot + OpenType + Unicode Blocks)
![Ebookbuild Studio — Dedicated Book Previewer & Font Previewer with Beatrice Warde Specimen](docs/screenshots/studio-preview-fonts.png)

---

## Why Ebookbuild Studio Exists

Independent micropublishers, archival editors, and self-publishers routinely bounce across a dozen disconnected or subscription-locked tools just to digitise, proofread, typeset, validate, preview, and ship a single clean book.

Ebookbuild Studio consolidates the complete offline bookmaking workflow into **one cohesive, single-binary desktop workbench**:

- **XHTML, CSS & Markdown Craft IDE** — *consolidates **VS Code**, **Notepad++**, **Sigil**, **Vellum**, and **Atticus*** for book production: zero-drift syntax editing, casual scratch files (`Ctrl+Alt+N`) with clickable status-bar syntax switching, Find & Replace 2.0, Saved Regex Pipelines, Book Reports Dashboard, Split/Merge Chapters, Auto-Rebuild TOC (`nav.xhtml` + `toc.ncx`), Vellum-style WYSIWYG Book Style Gallery & Front/Back Matter Wizards, Atticus-style Print `@page` Spread Designer, Writing Goals/Streaks, and EPUB 3 Footnote→Endnotes conversion.
- **Live Previewers, Book Tester & Readers** — *replaces juggling browser tabs, **Adobe Acrobat**, **Adobe Digital Editions**, **SumatraPDF**, **Calibre Viewer**, and **Kindle Previewer***: single-scroll live XHTML/Markdown Previewer (Paper, Google Play Books Sepia & Dark + universal/per-pane brightness controls), `▶ Test Book` live project simulator with click-to-inspect CSS/XHTML debugger, native in-process **PDFium** Reader + Pro PDF Studio, Reflowable EPUB 2/3, CBZ Manga, and XPS readers.
- **Archival OCR & Typography Lab** — *consolidates **ABBYY FineReader**, **NAPS2**, **Windows Photos**, **macOS Font Book**, and **Hyperglot***: flatbed/webcam scanning, pure-Go pre-OCR enhancement, WinRT/Tesseract OCR with deterministic cleanup, transparency-aware Image Previewer, and a definitive Font Previewer with **Unicode 15.1 Block Coverage**, Hyperglot language matrices, OpenType Off-vs-On toggles, and bundled Garamontio, Libertinus, Ubuntu Mono, Literata, Charis SIL, and Wikimedia SVG Fleurons.
- **Native Compiler, Validator, VCS & Metadata** — *replaces **Java W3C `epubcheck`**, **GitHub Desktop**, manual ONIX sheets, and ad-hoc scripts*: native Go EPUB 2.0.1 & 3.3 compiler + `.epub` importer, 27-rule Pre-Flight + EPUBCheck 5.4 port, built-in **Git Studio**, interactive **Studio Shell** (`git`, `fossil`, `cd`, `ls`, `mkdir`), ONIX 3.0 Studio, Store-Specific EPUB Build Profiles (KDP, Apple, Kobo, B&N, Google Play, Direct), and Micropublisher CRM.

---

## Core Capabilities

### 1. Code Editor, Proofing & Sigil-Inspired EPUB Power Tools
- **Zero-Drift Syntax-Highlighted Editor** (`XHTML`, `HTML`, `CSS`, `Markdown`, `JSON`, `XML/OPF/NCX`, `MathML`, `LaTeX`, `RTF`, `Bibis-Go`, `Go`, `Python`, `JS`, `Perl`, `VBA`, `Batch`, `SVG`, `CP437 .nfo`):
  - **16+ Alphabetised Light & Dark Themes** (Dracula Classic, Alucard Classic, Catppuccin, Nord, Gruvbox, Tokyo Night, One Dark, Monokai, Solarized, Rosé Pine, Everforest, Kanagawa) + **Custom JSON Theme Importer** and universal/per-pane brightness sliders.
  - **Casual Ad-Hoc Editing (`Ctrl+Alt+N`)** with Save As and a clickable status-bar syntax switcher (`#status-language`) so you can edit standalone files without opening a full project.
  - **GDocs-Style Visual Table Picker**, inline **EPUB 2.0.1 / 3+ Tag & CSS Attribute Reference** popups, **Affinity/Vellum Drop Cap & SVG Fleuron Gallery**, and **Universal Brightness Controls**.
  - **Sigil-Class EPUB Power Suite**: Book Reports Dashboard (files/words, CSS classes & unused CSS audit, images audit + prune, characters, links & anchors), Saved Regex Searches & Chained Cleanup Pipelines (Dry-Run Diff + Apply), Quick Clips Bar (`Ctrl+Alt+C`), Auto-Rebuild TOC & Chapter Semantics Picker, Split Chapter at Cursor (`Ctrl+Enter`) & Merge Chapters.
  - **Find & Replace 2.0, Tab Diffs & Review Bubbles**: synchronous Plain/Extended/Go RE2 Regex search, side-by-side LCS diff, and SQLite-persisted Google Docs-style margin review bubbles (`Ctrl+Alt+M`).
  - **5-Colour Wavy Proofing Engine** (Red Spelling · Green Grammar & SI Units · Blue Style/UK–US · Purple Smart Hints & Addresses · Gold World English Bible Scripture & Date-Range Context):
    - Supports **15+ languages** including English (`en-GB`/`en-US`), Portuguese (`pt-PT`/`pt-BR`), Spanish (`es-ES`/`es-419`), French, Italian, German, **Esperanto** (*Unua Libro* + *Universala Vortaro* + agglutinative predictor), Monotonic & Koine Greek, Latin, Polish, Czech, Slovak, Interslavic, and Coptic.
    - Synchronous 0ms offset delta-shifting on edits, caret-exact pinned click-to-fix cards, overlapping issue selection, and 1-click `<span xml:lang="…">` tagging with automatic quote-trimming.

### 2. Vellum & Atticus Book Design Studios (Handcrafted CSS Output)
- **Vellum-Style Book Style Gallery & Wizards**: 8 classic presets + granular typography, drop cap, ornament, indent, and accent controls writing clean, minimal, tab-indented CSS (`styles/zstylesheet.css`); 10 Front/Back Matter Element Wizards; 6 Special Editorial Blocks; and **Store-Specific EPUB Build Profiles** (smart-link swapping into `dist-stores/`).
- **Atticus-Style Print Interior, Writing Goals & Endnotes**: live Two-Page Recto/Verso Print Spread Designer generating clean `@page` `styles/print.css`, SQLite Writing Goals/Streaks/Chapter Pacing chart, and an EPUB 3 Inline Footnote → Backmatter `endnotes.xhtml` converter.

### 3. Font Previewer, Unicode 15.1 Block Coverage & Archival OCR
- **Definitive Font Previewer** (`.ttf`, `.otf`, `.woff`, `.woff2`):
  - Instant persistent `@font-face` cache, Book Specimen (*The Crystal Goblet* / *An Essay on Typography* + live WEB Bible passages), OpenType Off-vs-On feature cards, **Hyperglot Language Coverage**, and **Unicode 15.1 Block Coverage** (~90 official blocks with status filters, category/hex search, progress bars, and live click-to-copy sample glyphs rendered in the inspected font).
- **FineReader-Grade Offline OCR & Image Suite**: pure-Go pre-OCR image enhancement, Tesseract + zero-install Windows WinRT OCR, 85+ deterministic OCR cleanup rules, live proofing overlay, transparency-aware Image Previewer with EXIF/DPI/crop/resize, and SVG text OCR.

### 4. Readers, Live Book Tester (`▶ Test Book`) & Native EPUB/PDF Engines
- **Live Book Tester (`▶ Test Book` / `Ctrl+Alt+S`)**: 1/2-page spreads, device presets, Kindle Paperwhite E-Ink simulation, 1-click chapter/CSS edit, and click-to-inspect element debugger.
- **Native Go EPUB 2.0.1 & 3.3 Compiler + Early Pre-Flight (27 Rules) + EPUBCheck 5.4 Port**: builds from `metadata.json` or imports existing `.epub` files with MD5/SHA-256/SHA-512 checksums.
- **Native In-Process PDFium Reader & Pro PDF Studio** *(zero PDF.js)*: continuous & 2-page view, selectable text, Reading Mode, split/merge/rotate, Bates numbering, watermarks, e-signatures, permanent redaction, AES-256 encryption, and **Universal Print (`Ctrl+Alt+P`)** alongside CBZ Manga and XPS readers.

### 5. Offline Dictionaries, Scripture & Toggleable Editorial Reference Packs
- **131,900+ Modern English Dictionary & Thesaurus** (OEWN 2026 + Webster 1913 + A–Z jump bars + Greek-origin etymology badges + full Nadsat, Te Reo Māori, Japanese/Korean/French/Italian/Russian loanwords, Jewish/Islamic terminology & Cryptozoology) paired with the complete offline **World English Bible (WEB)** in a unified Scripture & Dictionary Reference Drawer.
- **Optional Toggleable Editorial Reference Packs** (`📖 Dict` toggle): Placenames & Geography (with built-in OSM Map Viewer), IT & Legal Acronyms/Initialisms, Brands & Trademarks, Non-Profits & Government Depts, Job Roles, All 118 Periodic Elements & Chemistry/WHO Essential Medicines, All 88 IAU Constellations & Named Stars, Firearms & Calibres, Fictional Entities, Pokédex, and XML/HTML Entities.

### 6. Publishing Business, VCS, Shell & 53-Chapter Offline Handbook
- **Interactive Studio Shell, Git Studio & Fossil Support**: built-in terminal (`git`, `fossil`, `cd`, `ls`, `mkdir`) alongside visual Git staging, diffs, commits, branches, and Local History.
- **ONIX 3.0 Studio, Dynamic Sourcing (`bibliography.md`) & Micropublisher CRM**: Nielsen/ONIX code lists, XML/XLSX/ODS export, Wayback archive checks, ISBN lookup, BibTeX export, Font Licensing Manager, Copyright & Rights Tracker, and Allan Dib / Lean Marketing CRM workflows.
- **53-Chapter Illustrated Offline Handbook (`?`)**: 100% table-free deep reference covering EPUB 2/3, HTML/XHTML/CSS/MathML/Regex, book design & typography, Git/Fossil/SMB/NFS/RAID/Cloud/Email DNS (`SPF`/`DKIM`/`DMARC`/`BIMI`), indie marketing, Tiferet-balanced DRM & Copyright case law, a World Language & Romanisation Atlas (Esperanto — including archival preservation against house clearances — Japanese, Korean, Dutch/Afrikaans, Te Reo Māori, Greek, Latin, Slavic, Celtic, Maltese, Nordic), and Bible translation history.

---

## Building from Source

### Prerequisites
- **Go 1.26+** (`CGO_ENABLED=0` — pure Go, no C compiler required)
- **Windows 10/11** (WebView2 runtime; macOS & GNU/Linux supported via Wails v2)

### Run Tests & Vet
```bash
go test -count=1 ./internal/...
GOOS=windows GOARCH=amd64 CGO_ENABLED=0 go vet -tags "desktop,production" ./...
```

### Build Windows Production Binary (from Windows or WSL Linux)
> **Important**: Always pass `-tags "desktop,production"` so Wails embeds the production frontend assets instead of the dev stub.

```bash
GOOS=windows GOARCH=amd64 CGO_ENABLED=0 go build \
  -tags "desktop,production" \
  -ldflags "-H=windowsgui -s -w" \
  -o build/bin/ebookbuild-studio.exe .
```

### Portable Mode
Place an empty `portable.txt` (or an existing `studio.db`) beside `ebookbuild-studio.exe` to store all settings, libraries, dictionaries, notes, and backups alongside the executable.
