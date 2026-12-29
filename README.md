# Ebookbuild Studio

**An all-in-one, 100% offline desktop IDE, e-book reader, OCR workshop, typography lab, dictionary suite, and micropublisher CRM for crafting standards-compliant EPUB 2.0.1 & EPUB 3.3 books.**

Built in pure Go (`CGO_ENABLED=0`) with **Wails v2**, embedded **SQLite** (`modernc.org/sqlite`), and in-process Apache-2.0 **PDFium**, Ebookbuild Studio compiles into a single self-contained native desktop executable with zero cloud dependencies, zero telemetry, and zero AI required.

---

## Screenshots

### Dracula XHTML Editor, 5-Colour Proofing & Specialized Offline Reference Cards
![Ebookbuild Studio — Dracula XHTML Editor, Placename Map Card, IT/Legal Acronym Card, Firearms Reference & Periodic Element Card](docs/screenshots/studio-editor-cards.png)

### Dedicated Live Book Tester (`▶ Test Book`) & Font Previewer (Hyperglot + OpenType)
![Ebookbuild Studio — Dedicated Book Previewer & Font Previewer with Beatrice Warde Specimen](docs/screenshots/studio-preview-fonts.png)

---

## What Ebookbuild Studio Aims to Be — And What It Replaces

Ebookbuild Studio is built for independent micropublishers, archival editors, translators, and book craftspeople who are tired of juggling **a dozen disconnected, bloated, or subscription-locked apps** just to edit, proofread, validate, preview, OCR, and ship a single clean book.

Its goal is to serve as **one cohesive, 100% offline, single-binary publishing workbench** replacing or consolidating:

- **Code, XHTML & Manuscript Editors** — *replaces **VS Code**, **Notepad++**, **Sigil**, and **Calibre Editor** for book production*: zero-drift XHTML/HTML/CSS/Markdown editing, Find & Replace 2.0, side-by-side LCS diff, Google Docs-style review comment bubbles, 5-colour 15-language proofing, inline `xml:lang`, and Drop Cap + Small Caps automation.
- **Web Browsers (for Local XHTML, Font & Map Checking)** — *replaces juggling tabs in **Brave**, **Microsoft Edge**, **Google Chrome**, and **Mozilla Firefox***: built-in live XHTML/HTML Previewer, `▶ Test Book` full-book simulator with click-to-inspect CSS/XHTML debugger, local `@font-face` Font Previewer, and integrated OpenStreetMap Map Viewer.
- **PDF & E-Reader Suites** — *replaces **Adobe Acrobat DC / Pro**, **Adobe Digital Editions (ADE)**, **Foxit**, **SumatraPDF**, **Calibre Viewer**, and **Kindle Previewer***: native in-process Apache-2.0 **PDFium** reader + Pro PDF Studio (split, merge, rotate, Bates numbering, watermarks, e-signatures, permanent redaction, AES-256 encryption) alongside native Reflowable EPUB 2/3, Kindle Paperwhite E-Ink simulation, CBZ Manga, and XPS readers.
- **Scanning, OCR, Image Viewers, Typography & Quick Asset Prep** — *replaces **Windows Scan**, **NAPS2**, **ABBYY FineReader**, **FreeOCR**, **Windows Photos**, **macOS Preview / Windows Previewer**, **macOS Font Book**, and everyday **Adobe Creative Cloud (InDesign EPUB export / Bridge)**, **Affinity**, **CorelDRAW**, and **Artcraft** touch-ups*: WIA/flatbed & webcam book scanning, offline pre-OCR image enhancement + WinRT/Tesseract OCR with deterministic proofing, arrow-key image browsing & transparency-aware preview (crop/resize/EXIF/SVG OCR), and Hyperglot/OpenType font specimens *(while keeping clean handoff hints to Affinity / Corel / Artcraft for bespoke vector cover art)*.
- **CLI Validators, Git Clients, File Managers & Legacy Scripts** — *replaces **Java W3C `epubcheck`**, **GitHub Desktop**, **Windows File Explorer** (for day-to-day book project navigation & asset management), the **original Python/V `ebookbuild` scripts**, **manual Excel ONIX sheets**, and scattered **Zotero / Readeck** clipping tools*: native Go EPUB 2.0.1 & 3.3 compiler + `.epub` project importer, built-in **Git Studio** (stage, diff, commit, branch, push/pull & Local History), numerical-sorted Project Explorer with inline rename/templates/previewers, 27-rule Pre-Flight + EPUBCheck 5.4 port, MD5/SHA-256/SHA-512 checksums (retaining MD5 for shadow-library leak verification), ONIX 3.0 Studio, dynamic `bibliography.md` sourcing, and integrated Micropublisher CRM.

---

## Core Capabilities

### 1. Code Editor, Proofing & Code Review
- **Zero-Drift Syntax-Highlighted Editor** (`XHTML`, `HTML`, `CSS`, `Markdown`, `JSON`, `XML/OPF/NCX`, `LaTeX`, `RTF`, `Bibis-Go`, `Go`, `Python`, `JS`, `SVG`, `CP437 .nfo`):
  - Multi-line `Tab`/`Shift+Tab`, `Ctrl+Shift+K` delete line, `Ctrl+Shift+J` join lines, `Alt+Up/Down` move lines, `Ctrl+D` duplicate, smart XHTML auto-indent, auto-close tags, gutter bookmarks (`Ctrl+F2`), vertical indent guides, and toggleable visible whitespace.
  - **Find & Replace 2.0**: synchronous Plain Text, Extended (`\n`, `\t`), and Regex (`$1`/`$2` preview) engine with pixel-locked scroll alignment, resizable command card, Preserve Case, All Matches drawer, and Open-Tabs batch replace.
  - **Tab Management & Side-by-Side Diff Comparison**: draggable right-edge tab width handles (`↔`), rich **Tab Context Menu** (Close Left / Right / Others / All of Filetype / Saved, Resize presets, Clone Tab), and a built-in **Side-by-Side Split & LCS Diff Comparison Tool** (Side-by-Side Diff with inline word highlights, Unified Diff, Live Split Edit with Sync Scroll, and Copy Patch).
  - **Google Docs / MS Word-Style Code Review Comment Bubbles (`Ctrl+Alt+M`)**: line-anchored margin comment bubbles persisted per-project/per-file in SQLite with colour tags (Review / Critical / Question / Approved), threaded replies, and Resolve / Reopen controls.
  - **5-Colour Wavy Proofing Engine** (Red Spelling · Green Grammar & SI Units · Blue Style/UK–US · Purple Smart Hints & Addresses · Gold World English Bible Scripture):
    - Supports **English (`en-GB` / `en-US`)**, **Portuguese (`pt-PT` / `pt-BR`)**, **Spanish (`es-ES` / `es-419`)**, **French**, **Italian**, **German**, **Esperanto** (full *Unua Libro* + *Universala Vortaro* + agglutination), **Monotonic Greek (`el`)**, **Koine / Polytonic Greek (`grc`)**, **Latin (`la`)**, **Polish (`pl`)**, **Czech (`cs`)**, **Slovak (`sk`)**, **Interslavic (`isv`)**, and **Coptic (`cop`)**.
    - Overlapping issues never let Smart Links swallow Spelling Typos — click/hover shows all overlapping items so you choose what to fix next, plus **“Different language?”** 1-click `<span xml:lang="…">` tagging directly in the spelling card.
    - Outer quotation marks and symbols are automatically kept outside `<span xml:lang="…">`, while guillemets (`« »`) and German quotes (`„ “`) assist language detection.
    - Toggleable **Editor Dictionary Overlay** (`📖 Dict` in toolbar, status bar & View menu), per-file localisation (`en-US` stories + `en-GB` commentaries), auto-numbered citations & references (`Ctrl+Alt+R`), and Motley Press Drop-Cap + 4-Word Small-Caps lead-in (`Ctrl+Alt+D`).

### 2. Offline Dictionaries & Specialized Reference Cards
- **130,900+ Modern English Dictionary & Thesaurus** (Open English WordNet 2026 + Concise Webster + synonyms/antonyms + Wikipedia/Wiktionary/Oxford/Webster’s links) plus **570+ Brands, Trademarks & Pharmacy Marks** (Big Four / Historic Big Five, FTSE/Fortune 500, UK High Street, US Main Street, OTC/Rx pharmacy brands, THPS/skate sponsors & game studios), **Non-Profits/Charities**, and **Government Departments**.
- **Dedicated Rich Popup Cards** (across Code Editor, XHTML/HTML Previewer, EPUB Reader & PDF Reader):
  - **📍 Placename & Geography Cards**: 147+ real-world cities, landmarks, and historic towns (including *Assassin’s Creed* locales like **Monteriggioni**, **Masyaf**, **Alamut**, **Siwa**, **Jorvik**) with decimal geo-coordinates, 1-click **🗺 Open in Map Viewer**, and direct web buttons for **Google Maps, Bing Maps, Apple Maps, OSM, HERE, and UK OS Maps**.
  - **🔤 IT & Legal Acronym / Initialism Cards**: 235+ IT career (Networking, Windows/AD/M365, Cloud/DevOps, Security/GRC, Hardware/Storage) and Legal/IP/Privacy/Corporate acronyms clearly tagged as **Acronym (spoken word)** vs **Initialism (letter-by-letter)** with pronunciation and `a`/`an` usage notes.
  - **🎯 Firearms & Calibres Reference Cards**: 90+ manufacturers, historic models, imperial/metric calibres & shotgun gauges (`.455 Webley`, `.303 British`, `9mm`, `12-gauge`, `Walther PPK`, `M1 Garand`) with era-accuracy and copy-editing notes.
  - **🎭 Fictional Entities Cards**: 210+ fictional companies, agencies, planets, gadgets & literary institutions (*Control*, *Assassin’s Creed*, *GTA*, *Ratchet & Clank*, *Fallout*, and Public Domain classics) tagged by IP status (`® Trademarked`, `© Copyrighted`, `✓ Public Domain`).
  - **💼 Job Roles & Professions Cards**: 90+ specialist human job roles across **Film & TV Production**, **IT & Engineering**, **FIRE**, **Oil & Gas**, **Logistics & Maritime**, **Gambling & Betting**, and **Publishing** with UK/US title equivalents.
  - **⚛️ Individual Periodic Table Element Cards** for all **118 IUPAC elements** (atomic tile, group/period/block, electron shell breakdown & configuration).
  - **⚗️ Chemistry, WHO Essential Medicines (EML & Children’s EMLc) & Pharmacology Cards**: subscripted molecular formulas (`BaSO₄`, `C₈H₁₀N₄O₂`), Empirical/IUPAC names, molar mass, WHO EML/EMLc badges, narcotic/brand nickname context, and clickable Periodic Element chips.
  - **✨ Astronomy Cards**: all **88 official IAU constellations** (Latin & English names, IAU code, hemisphere, clickable named stars), **47 proper named stars**, planets, the Sun, and the Moon.
  - **📜 World English Bible (WEB) Scripture Cards**: clickable inline Bible citations and selection lookups in both the XHTML/HTML Previewer and EPUB Reader, backed by the complete offline WEB Bible in SQLite.
  - **& XML/HTML Entity Standard Cards**: explains `&amp;`, `&lt;`, numeric refs (`&#160;`), archaic `&c.`, and EPUB 2.0.1 vs EPUB 3.3 compliance.

### 3. Live Book Testing (`▶ Test Book`), Readers & EPUB Compiler
- **Dedicated Live Book Tester (`▶ Test Book` / `Ctrl+Alt+S`)**: test an entire book project directly from disk without compiling — with 1/2-page spreads, device presets, Kindle Paperwhite monochrome E-Ink mode, **1-click `</> Edit Chapter XHTML`**, **`🎨 Edit CSS`**, and **🔍 Click-to-Inspect XHTML/CSS Element Debugger**.
- **Native Go EPUB 2.0.1 & EPUB 3.3 Compiler + Early Pre-Flight (27 Rules) + EPUBCheck 5.4 Port**: builds from `metadata.json` (or imports/extracts existing `.epub` files into compliant projects), generates MD5/SHA-256/SHA-512 ARC checksums, and validates offline.
- **Native PDFium Reader & Pro PDF Studio** *(zero PDF.js)*: 1/2-page & continuous scroll, selectable text + Reading Mode, thumbnails, annotations, split/merge/reorder/rotate, Bates numbering, watermarks, visual e-signatures, permanent redaction, AES-256 encryption, and a **Universal Print Dialogue (`File → Print…` / `Ctrl+Alt+P`, or `Ctrl+P` in readers)** for PDFs (page ranges via PDFium), EPUB chapters/full books, typeset Markdown/XHTML, and line-numbered source code.
- **CBZ Comic Reader** (RTL Manga support) & **XPS / OpenXPS Vector Reader**.
- **SQLite Library Manager**: full-text search, Dewey Decimal (DDC) editing, collapsible organisers, automatic PDFium first-page covers, deduplication, and portable `VACUUM INTO` backup/merge.

### 4. FineReader-Grade Offline OCR, Font Previewer & Media Suite
- **Offline Scan & OCR Suite**: pure-Go pre-OCR image enhancement (grayscale, smart ~300-DPI upscale, auto-contrast, unsharp mask, quiet-zone padding), Tesseract + zero-install Windows WinRT OCR, 85+ deterministic OCR confusion rules in SQLite, 1-click **📖 Clean Book Page**, live 5-colour proofing overlay, Undo/Redo, and SVG/Image OCR.
- **Font Previewer & Hyperglot Engine** (`.ttf`, `.otf`, `.woff`, `.woff2`): instant persistent `@font-face` caching, Book Specimen featuring **Beatrice Warde’s *The Crystal Goblet* (1930)** and **Eric Gill’s *An Essay on Typography* (1931)**, OpenType Off-vs-On feature cards, Hyperglot language coverage with authentic per-language pangrams, and Glyph Repertoire.
- **Image Previewer**: transparency-aware checkerboard (PNG/GIF/WebP only), arrow-key sibling browsing, EXIF/DPI inspection, crop/resize, and SVG text copy/OCR.

### 5. Publishing Business, Referencing & Documentation
- **Dynamic Sourcing & Bibliography Panel (`Ctrl+Alt+C`)**: Readeck-style URL clipping, Wayback archive checks, Zotero ISBN lookup, Chicago/Harvard/Wikipedia/MHRA citation formatting, BibTeX export, and auto-generated root `bibliography.md`.
- **ONIX 3.0 Studio**: full code list support, version control, XML + spreadsheet (`.xlsx`, `.ods`) export, and ISO 4217 currencies.
- **Micropublisher & Business CRM**: Portfolio linked to IDE projects, Font Licensing Manager, Copyright & Rights Tracker, Publishing/Audiobook Cost Calculator, Allan Dib 1-Page Marketing, and ITILv5/GRC workflows.
- **Offline Micropublisher Handbook (`?`)**: 40+ table-free deep reference chapters covering EPUB 2/3, Arts & Crafts fine printing, 16 specialist publishing niches (Esperanto, Christianity, Judaism, Islam, Norwegian, Maltese, Brythonic, Goidelic, Slavic Catholic-Latin vs Orthodox-Cyrillic & Interslavic, Classics, Academic, Fiction, Tech, Heritage, Cookbooks, Language Learning), **Global Copyright Terms, DMCA, First Sale Doctrine (*Bobbs-Merrill v. Straus* / Macy’s), AI Book Destruction Case Law (*Bartz v. Anthropic*, *Warhol*, *Hachette v. IA*)**, and a read-only SQLite DB explorer in Settings.

---

## Building from Source

### Prerequisites
- **Go 1.26+** (`CGO_ENABLED=0` — pure Go, no C compiler required)
- **Windows 10/11** (WebView2 runtime; Linux/macOS supported via Wails v2)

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
