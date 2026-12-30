// Traditional VS Code-style Menu Bar (with Style & Markdown support),
// Compact Toolbar (underneath Menu Bar), and Optional Tabbed Ribbon UI.

import { escapeHTML } from './editor.js';

const IS_MAC = typeof navigator !== 'undefined' && /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent || '');

export function formatPlatformShortcut(shortcut) {
  if (!shortcut || !IS_MAC) return shortcut || '';
  return String(shortcut)
    .replace(/\bCtrl\+Y\b/g, '⇧⌘Z')
    .replace(/\bAlt\+F4\b/g, '⌘Q')
    .replace(/\bCtrl\+/g, '⌘')
    .replace(/\bAlt\+/g, '⌥')
    .replace(/\bShift\+/g, '⇧');
}

export function createMenuModel(ctx) {
  return [
    {
      id: 'file',
      label: 'File',
      items: [
        { label: 'New Ad-Hoc / Scratch File (No Project Needed)', shortcut: 'Ctrl+Alt+N', action: () => ctx.newScratchFile('.txt') },
        { label: 'New Book Project…', shortcut: 'Ctrl+N', action: () => ctx.newProject() },
        { label: 'New XHTML Chapter…', action: () => ctx.newFile('xhtml'), enabled: () => Boolean(ctx.getProject()) },
        { label: 'New Page from Shared Template…', action: () => ctx.openSharedTemplates() },
        { label: 'Save Active Page as Shared Template…', action: () => ctx.saveActiveAsTemplate(), enabled: () => Boolean(ctx.getActiveTab() && !ctx.getActiveTab().isBinary) },
        { label: 'New Markdown Draft (.md)…', action: () => ctx.newFile('md'), enabled: () => Boolean(ctx.getProject()) },
        { label: 'New SVG Graphic (.svg)…', action: () => ctx.newFile('svg'), enabled: () => Boolean(ctx.getProject()) },
        { label: 'New Script (Go / V / JS / Python / Perl / VBA / Batch)…', action: () => ctx.newFile('script'), enabled: () => Boolean(ctx.getProject()) },
        { type: 'sep' },
        { label: 'Open File…', shortcut: 'Ctrl+Shift+O', action: () => ctx.openAnyFileDialog() },
        { label: 'Open Project Folder…', shortcut: 'Ctrl+O', action: () => ctx.openProjectDialog() },
        { label: 'Open EPUB / PDF in Reader Tab…', action: () => ctx.openBookReaderDialog() },
        { label: 'Open CBZ Comic (.cbz) in CBZ Reader…', action: () => ctx.openCBZFileDialog() },
        { label: 'Open XPS / OpenXPS (.xps) in XPS Reader…', action: () => ctx.openXPSFileDialog() },
        { label: 'Open Font in Font Previewer…', action: () => ctx.openFontFileDialog() },
        { label: 'Open Image in Image Previewer…', action: () => ctx.openImageFileDialog() },
        { label: 'Open SQLite Database (.db / .sqlite)…', action: () => ctx.openSQLiteDialog() },
        { label: 'Open Repository Sample Book (e-book/)', action: () => ctx.openSample(), enabled: () => Boolean(ctx.getAppInfo()?.hasSample) },
        { type: 'sep' },
        { label: 'Save', shortcut: 'Ctrl+S', action: () => ctx.saveActive(), enabled: () => Boolean(ctx.getActiveTab()) },
        { label: 'Save As…', shortcut: 'Ctrl+Shift+Alt+S', action: () => ctx.saveActiveAs(), enabled: () => Boolean(ctx.getActiveTab() && !ctx.getActiveTab().isBinary && (!ctx.getActiveTab().kind || ctx.getActiveTab().kind === 'file')) },
        { label: 'Save All', shortcut: 'Ctrl+Shift+S', action: () => ctx.saveAll(), enabled: () => ctx.hasDirtyTabs() },
        { label: 'Local History & Diffs…', shortcut: 'Alt+Shift+H', action: () => ctx.openLocalHistory(), enabled: () => Boolean(ctx.getActiveTab() && !ctx.getActiveTab().isBinary) },
        { label: 'Local History: Put Named Label…', action: () => ctx.putLocalHistoryLabel(), enabled: () => Boolean(ctx.getActiveTab() && !ctx.getActiveTab().isBinary) },
        { type: 'sep' },
        { label: 'Import Manuscript…', action: () => ctx.openImport() },
        { label: 'Import .epub Archive into Project…', action: () => ctx.importEPUBProject() },
        { label: 'Build / Export EPUB', shortcut: 'Ctrl+Shift+B', action: () => ctx.buildEPUB(), enabled: () => Boolean(ctx.getProject()) },
        { label: 'Print Active Document / Pages…', shortcut: 'Ctrl+Alt+P', action: () => ctx.openPrintDialog(), enabled: () => Boolean(ctx.getActiveTab()) },
        { type: 'sep' },
        { label: 'Close Editor Tab', shortcut: 'Ctrl+W', action: () => ctx.closeActiveTab(), enabled: () => Boolean(ctx.getActiveTab()) },
        { label: 'Exit', shortcut: 'Alt+F4', action: () => ctx.windowClose() },
      ],
    },
    {
      id: 'edit',
      label: 'Edit',
      items: [
        { label: 'Undo', shortcut: 'Ctrl+Z', action: () => ctx.editorCmd('undo') },
        { label: 'Redo', shortcut: 'Ctrl+Y', action: () => ctx.editorCmd('redo') },
        { type: 'sep' },
        { label: 'Cut', shortcut: 'Ctrl+X', action: () => ctx.editorCmd('cut') },
        { label: 'Copy', shortcut: 'Ctrl+C', action: () => ctx.editorCmd('copy') },
        { label: 'Paste', shortcut: 'Ctrl+V', action: () => ctx.editorCmd('paste') },
        { label: 'Paste from Clipboard History…', shortcut: 'Ctrl+Shift+Insert', action: () => ctx.openClipboardHistory() },
        { label: 'Intention Actions / Quick Fix…', shortcut: 'Alt+Enter', action: () => ctx.triggerIntentions() },
        { label: 'Spelling & Grammar Review (MS Word Wavy)…', shortcut: 'F7', action: () => ctx.openProofingReview() },
        { type: 'sep' },
        { label: 'Find in File (Go RE2 Regex)', shortcut: 'Ctrl+F', action: () => ctx.openFindWidget(false) },
        { label: 'Find & Replace in File (Go RE2)', shortcut: 'Ctrl+H', action: () => ctx.openFindWidget(true) },
        { label: 'Find & Replace in Book', shortcut: 'Ctrl+Shift+F', action: () => ctx.focusSearch() },
        { label: 'Open Go RE2 Regex Lab & Saved Catalogue', action: () => ctx.openRegexLabTab() },
        { label: 'Unicode Character Map & HTML Entities…', action: () => ctx.openCharMapTab() },
        { type: 'sep' },
        { label: 'Style Guide: Lint Smart Quotes & Ellipses', action: () => ctx.runTypographyLint() },
        { label: 'Style Guide: Auto-Fix Smart Quotes & Ellipses', action: () => ctx.runTypographyFix() },
        { label: 'Typography: Drop Cap (.initial) + 4-Word Small Caps (.sc)', shortcut: 'Ctrl+Alt+D', action: () => ctx.applyDropCapLeadIn(), enabled: () => ctx.isXHTMLActive() },
        { label: 'Insert Table (Google Docs Visual Grid)…', shortcut: 'Ctrl+Alt+T', action: () => ctx.openTablePicker() },
        { label: 'Insert Drop Cap / Fleuron Ornament (Vellum Gallery)…', shortcut: 'Ctrl+Alt+O', action: () => ctx.openOrnamentsGallery() },
        { label: 'References: Insert Next Auto-Numbered Citation', shortcut: 'Ctrl+Alt+R', action: () => ctx.insertNextCitation() },
        { label: 'References: Renumber All Citations & References (1…N)', action: () => ctx.renumberReferences() },
        { label: 'Language: Wrap Selection in <span xml:lang="…">', shortcut: 'Ctrl+Alt+L', action: () => ctx.wrapSelectionLang() },
        { label: 'Language: Auto-Wrap Untagged Foreign Phrases in File', action: () => ctx.autoWrapForeignInFile() },
        { type: 'sep' },
        { label: 'JSON: Format / Prettify Active File', action: () => ctx.formatActiveJSON(false), enabled: () => ctx.isJSONActive() },
        { label: 'JSON: Minify Active File', action: () => ctx.formatActiveJSON(true), enabled: () => ctx.isJSONActive() },
        { type: 'sep' },
        { label: 'Indent Line(s)', shortcut: 'Tab / Ctrl+]', action: () => ctx.indentLines() },
        { label: 'Outdent Line(s)', shortcut: 'Shift+Tab / Ctrl+[', action: () => ctx.outdentLines() },
        { label: 'Delete Line(s)', shortcut: 'Ctrl+Shift+K', action: () => ctx.deleteLine() },
        { label: 'Move Line Up', shortcut: 'Alt+Up', action: () => ctx.moveLineUp() },
        { label: 'Move Line Down', shortcut: 'Alt+Down', action: () => ctx.moveLineDown() },
        { label: 'Join Lines', shortcut: 'Ctrl+Shift+J', action: () => ctx.joinLines() },
        { label: 'Toggle Line Comment', shortcut: 'Ctrl+/', action: () => ctx.toggleComment() },
        { type: 'sep' },
        { label: 'Line Ops: Sort Lines (A → Z)', action: () => ctx.sortLines(false) },
        { label: 'Line Ops: Sort Lines (Z → A)', action: () => ctx.sortLines(true) },
        { label: 'Line Ops: Sort Lines Numerically (1, 2, 10)', action: () => ctx.sortLinesNumeric() },
        { label: 'Line Ops: Wrap Each Line (<p>, <li>, Custom)…', action: () => ctx.openWrapLines() },
        { label: 'Line Ops: Remove Blank Lines', action: () => ctx.removeBlankLines() },
        { label: 'Line Ops: Remove Duplicate Lines', action: () => ctx.dedupeLines() },
        { label: 'Line Ops: Trim Trailing Whitespace', action: () => ctx.trimTrailingWS() },
        { type: 'sep' },
        { label: 'XML Tools: Pretty-Print Active File (Indented)', action: () => ctx.formatXMLPretty() },
        { label: 'XML Tools: Linearize Active File (Single Line)', action: () => ctx.formatXMLLinear() },
        { label: 'Macro: Start / Stop Recording', shortcut: 'Ctrl+Shift+M', checked: () => ctx.isMacroRecording(), action: () => ctx.toggleMacroRecording() },
        { label: 'Macro: Replay Last Macro Once', action: () => ctx.replayMacro(1) },
        { label: 'Macro: Replay Last Macro N Times…', action: () => ctx.replayMacroMulti() },
        { label: 'Indent: Convert Tabs → Spaces', action: () => ctx.convertIndent('spaces') },
        { label: 'Indent: Convert Spaces → Tabs', action: () => ctx.convertIndent('tabs') },
        { type: 'sep' },
        { label: 'Case: UPPERCASE', action: () => ctx.transformCase('upper') },
        { label: 'Case: lowercase', action: () => ctx.transformCase('lower') },
        { label: 'Case: Title Case (Editorial)', action: () => ctx.transformCase('title') },
        { type: 'sep' },
        { label: 'Bookmark: Toggle on Current Line', shortcut: 'Ctrl+F2', action: () => ctx.toggleBookmark() },
        { label: 'Bookmark: Next Bookmark', shortcut: 'F2', action: () => ctx.jumpBookmark(1) },
        { label: 'Bookmark: Previous Bookmark', shortcut: 'Shift+F2', action: () => ctx.jumpBookmark(-1) },
        { label: 'Bookmark: Clear All in File', action: () => ctx.clearBookmarks() },
      ],
    },
    {
      id: 'selection',
      label: 'Selection',
      items: [
        { label: 'Select All', shortcut: 'Ctrl+A', action: () => ctx.selectAll() },
        { label: 'Expand Smart Selection', shortcut: 'Alt+Shift+Right', action: () => ctx.expandSmartSelection() },
        { label: 'Shrink Smart Selection', shortcut: 'Alt+Shift+Left', action: () => ctx.shrinkSmartSelection() },
        { label: 'Duplicate Line', shortcut: 'Ctrl+D', action: () => ctx.duplicateLine() },
        { type: 'sep' },
        { label: 'Format Bold (XHTML / Markdown)', action: () => ctx.formatSmart('bold') },
        { label: 'Format Italic (XHTML / Markdown)', action: () => ctx.formatSmart('italic') },
        { label: 'Wrap with Foreign Loanword <em>', action: () => ctx.wrapSelection('<em xml:lang="fr">', '</em>', 'loanword') },
        { label: 'Wrap with Motley Drop Cap', action: () => ctx.wrapSelection('<span class="initial">', '</span>', 'A') },
      ],
    },
    {
      id: 'view',
      label: 'View',
      items: [
        { label: 'Search Everywhere…', shortcut: 'Shift+Shift', action: () => ctx.openSearchEverywhere() },
        { label: 'Recent Files…', shortcut: 'Ctrl+E', action: () => ctx.openRecentFiles() },
        { label: 'File Structure / Outline…', shortcut: 'Ctrl+F12', action: () => ctx.openFileStructure() },
        { label: 'Command Palette…', shortcut: 'Ctrl+Shift+P', action: () => ctx.openCommandPalette('>') },
        { label: 'Quick Open File…', shortcut: 'Ctrl+P', action: () => ctx.openCommandPalette('') },
        { label: 'Go to Line…', shortcut: 'Ctrl+G', action: () => ctx.openCommandPalette(':') },
        { type: 'sep' },
        { label: 'Primary Side Bar', shortcut: 'Ctrl+B', checked: () => ctx.isSidebarVisible(), action: () => ctx.toggleSidebar() },
        { label: 'Live Preview (XHTML / Markdown / SVG)', shortcut: 'Ctrl+Shift+V', checked: () => ctx.isPreviewVisible(), action: () => ctx.togglePreview() },
        { label: 'Scripture Viewer (Right Panel · WEB Bible)', shortcut: 'Ctrl+Alt+B', checked: () => ctx.isScriptureVisible(), action: () => ctx.toggleScripture() },
        { label: 'Map Viewer (Right Panel · OSM & What3Words)', shortcut: 'Ctrl+Alt+M', checked: () => ctx.isMapVisible(), action: () => ctx.toggleMap() },
        { label: 'Status Bar', checked: () => ctx.isStatusBarVisible(), action: () => ctx.toggleStatusBar() },
        { label: 'Bottom Panel', shortcut: 'Ctrl+J', checked: () => ctx.isPanelVisible(), action: () => ctx.togglePanel() },
        { type: 'sep' },
        { label: 'Word Wrap', shortcut: 'Alt+Z', checked: () => ctx.isWordWrapEnabled(), action: () => ctx.toggleWordWrap() },
        { label: 'Focus Mode (Highlight Active Paragraph)', checked: () => ctx.isFocusModeEnabled(), action: () => ctx.toggleFocusMode() },
        { label: 'Typewriter Scrolling (Keep Cursor Centered)', checked: () => ctx.isTypewriterModeEnabled(), action: () => ctx.toggleTypewriterMode() },
        { label: 'Editor Inline Bold/Italic (<b>/<strong>/<i>/<em>)', checked: () => ctx.isInlineStylesEnabled(), action: () => ctx.toggleInlineStyles() },
        { label: 'Auto Rename Tag (Paired XHTML/XML Tags)', checked: () => ctx.isAutoRenameTagEnabled(), action: () => ctx.toggleAutoRenameTag() },
        { label: 'Editor Dictionary Lookup Overlay', checked: () => ctx.isEditorDictOverlayEnabled(), action: () => ctx.toggleEditorDictOverlay() },
        { label: 'Live Spelling & Grammar Wavy Lines (5 Colours)', checked: () => ctx.isProofingEnabled(), action: () => ctx.toggleProofing() },
        { label: 'Per-File Localisation (en-GB / en-US / eo…)', action: () => ctx.pickActiveFileLocale() },
        { label: 'Sticky Scroll Scope Header', checked: () => ctx.isStickyScrollEnabled(), action: () => ctx.toggleStickyScroll() },
        { label: 'Vertical Indent Guides', checked: () => ctx.isIndentGuidesEnabled(), action: () => ctx.toggleIndentGuides() },
        { label: 'Whitespace: All (Arrows & Dots)', checked: () => ctx.getWhitespaceMode() === 'all', action: () => ctx.setWhitespaceMode('all') },
        { label: 'Whitespace: Indentation & Trailing', checked: () => ctx.getWhitespaceMode() === 'boundary', action: () => ctx.setWhitespaceMode('boundary') },
        { label: 'Whitespace: Off', checked: () => ctx.getWhitespaceMode() === 'off', action: () => ctx.setWhitespaceMode('off') },
        { label: 'Whitespace: Show Inside HTML/XML Tags', checked: () => ctx.isWhitespaceInTagsEnabled(), action: () => ctx.toggleWhitespaceInTags() },
        { label: 'Open Active File in Markdown Reader Tab', action: () => ctx.openMarkdownReaderTab(), enabled: () => ctx.isMarkdownActive() },
        { type: 'sep' },
        { label: 'Compact Toolbar', checked: () => ctx.getToolbarMode() === 'toolbar', action: () => ctx.setToolbarMode('toolbar') },
        { label: 'Ribbon UI', checked: () => ctx.getToolbarMode() === 'ribbon', action: () => ctx.setToolbarMode('ribbon') },
        { label: 'Hide Toolbar / Ribbon', checked: () => ctx.getToolbarMode() === 'none', action: () => ctx.setToolbarMode('none') },
        { type: 'sep' },
        { label: 'Explorer', shortcut: 'Ctrl+Shift+E', action: () => ctx.switchView('explorer') },
        { label: 'Book Spine & TOC', action: () => ctx.switchView('spine') },
        { label: 'Search', shortcut: 'Ctrl+Shift+F', action: () => ctx.focusSearch() },
        { label: 'Metadata & Print', action: () => ctx.switchView('metadata') },
        { label: 'Build & Validate', action: () => ctx.switchView('build') },
        { label: 'Library (EPUB Library & PDF Collection)', action: () => ctx.openLibraryTab() },
        { label: 'Micropublisher CRM', action: () => ctx.switchView('crm') },
        { type: 'sep' },
        { label: 'Toggle Full Screen', shortcut: 'F11', action: () => ctx.toggleFullscreen() },
      ],
    },
    {
      id: 'book',
      label: 'Book',
      items: [
        { label: 'Build EPUB & Validate', shortcut: 'Ctrl+Shift+B', action: () => ctx.buildEPUB(), enabled: () => Boolean(ctx.getProject()) },
        { label: '⚡ EPUB Simulator (Test Project Live Without Compiling)', shortcut: 'Ctrl+Alt+S', action: () => ctx.openLiveEPUBSimulator(), enabled: () => Boolean(ctx.getProject()) },
        { label: 'Open Library — EPUB Library', action: () => ctx.openLibraryTab('epub') },
        { label: 'Open Library — PDF Collection', action: () => ctx.openLibraryTab('pdf') },
        { label: 'Read Built EPUB in Reader Tab', action: () => ctx.readLastBuiltEPUB(), enabled: () => Boolean(ctx.getLastBuild()?.outputPath) },
        { label: 'Open EPUB / PDF in Reader Tab…', action: () => ctx.openBookReaderDialog() },
        { label: 'Open CBZ Comic (.cbz) in CBZ Reader…', action: () => ctx.openCBZFileDialog() },
        { label: 'Open XPS / OpenXPS (.xps) in XPS Reader…', action: () => ctx.openXPSFileDialog() },
        { label: '⚡ Run Early Pre-Flight (Separate Rulelist)', action: () => ctx.validate(), enabled: () => Boolean(ctx.getProject()) },
        { label: '⚙ Pre-Flight Rulelist Manager…', action: () => ctx.showPreflightRulelist() },
        { label: '✓ Run W3C EPUBCheck on Built EPUB', action: () => ctx.runEPUBCheck(), enabled: () => Boolean(ctx.getLastBuild()?.outputPath || ctx.getProject()) },
        { label: 'Jump to Next Problem (Line & Col)', shortcut: 'F8', action: () => ctx.jumpDiagnostic(1) },
        { type: 'sep' },
        { label: 'Open Active Markdown in Markdown Reader Tab', action: () => ctx.openMarkdownReaderTab(), enabled: () => ctx.isMarkdownActive() },
        { label: 'Convert Active Markdown → EPUB 3 XHTML', action: () => ctx.convertActiveMarkdown(), enabled: () => ctx.isMarkdownActive() },
        { label: 'New Markdown Draft (.md)…', action: () => ctx.newFile('md'), enabled: () => Boolean(ctx.getProject()) },
        { type: 'sep' },
        { label: 'Edit Metadata & Print Specs…', action: () => ctx.switchView('metadata') },
        { label: 'ONIX for Books 3.0 Feed Generator…', action: () => ctx.openONIXTab() },
        { type: 'sep' },
        { label: '📊 Book Reports Dashboard (Words, CSS, Images, Chars, Links)…', action: () => ctx.openSigilToolsTab('reports'), enabled: () => Boolean(ctx.getProject()) },
        { label: '🔎 Saved Regex Searches & Chained Cleanup Pipelines…', action: () => ctx.openSigilToolsTab('searches') },
        { label: '📎 Quick Clips Palette (Wrap Selection $1)…', shortcut: 'Ctrl+Alt+C', action: () => ctx.openQuickClips() },
        { label: '📑 Auto-Rebuild TOC (nav.xhtml + toc.ncx) & Semantics…', action: () => ctx.openSigilToolsTab('toc'), enabled: () => Boolean(ctx.getProject()) },
        { label: '✂ Split Active Chapter at Cursor', shortcut: 'Ctrl+Enter', action: () => ctx.splitChapterAtCursor(), enabled: () => Boolean(ctx.getProject()) },
        { label: '🔗 Merge Selected Chapters…', action: () => ctx.openSigilToolsTab('split-merge'), enabled: () => Boolean(ctx.getProject()) },
        { type: 'sep' },
        { label: '✨ Vellum & Atticus Book Style Studio (WYSIWYG → Clean CSS)…', action: () => ctx.openVellumStudioTab('styles') },
        { label: '📖 Print Interior @page & Two-Page Spread Designer…', action: () => ctx.openVellumStudioTab('print') },
        { label: '🎯 Writing Goals, Streaks & Chapter Pacing Chart…', action: () => ctx.openVellumStudioTab('goals'), enabled: () => Boolean(ctx.getProject()) },
        { label: '📄 Front & Back Matter Element Wizards (10 Scaffolds)…', action: () => ctx.openVellumStudioTab('elements'), enabled: () => Boolean(ctx.getProject()) },
        { label: '💬 Special Editorial Blocks (SMS, Letters, Newspapers, Callouts)…', action: () => ctx.openVellumStudioTab('blocks') },
        { label: '📝 Footnote → Backmatter Endnotes Converter…', action: () => ctx.openVellumStudioTab('endnotes'), enabled: () => Boolean(ctx.getProject()) },
        { label: '🏪 Store-Specific EPUB Build Profiles (KDP / Apple / Kobo / Direct)…', action: () => ctx.openVellumStudioTab('stores'), enabled: () => Boolean(ctx.getProject()) },
        { type: 'sep' },
        { label: '📋 Editorial TODO / FIXME / NOTE Tree…', action: () => ctx.openPowerPluginsTab('todos'), enabled: () => Boolean(ctx.getProject()) },
        { label: '♿ EPUB Accessibility 1.1 Auditor & Alt-Text Gallery (Access-Aide)…', action: () => ctx.openPowerPluginsTab('a11y'), enabled: () => Boolean(ctx.getProject()) },
        { label: '🔧 TagMechanic (Bulk Unwrap / Rename / Class Transform)…', action: () => ctx.openPowerPluginsTab('tagmechanic'), enabled: () => Boolean(ctx.getProject()) },
        { label: '🔍 Project-Wide XPath / Tag Query & XML Tools…', action: () => ctx.openPowerPluginsTab('xpath'), enabled: () => Boolean(ctx.getProject()) },
        { label: '✨ Standard Ebooks Typogrify Polish (Initials/SI NBSP & Smart Quotes)…', action: () => ctx.openPowerPluginsTab('typogrify'), enabled: () => Boolean(ctx.getProject()) },
        { label: '✓ Project-Wide 5-Colour Proofing Queue (All Chapters)…', action: () => ctx.openPowerPluginsTab('proofqueue'), enabled: () => Boolean(ctx.getProject()) },
        { label: '🌐 Set Project-Wide xml:lang for All XHTML Files…', action: () => ctx.openProjectXMLLangModal(), enabled: () => Boolean(ctx.getProject()) },
        { label: '📚 Standard Ebooks Workflow Studio (se create-draft, lint, semanticate, cover & kepub)…', action: () => ctx.openPowerPluginsTab('se'), enabled: () => Boolean(ctx.getProject()) },
        { type: 'sep' },
        { label: 'PDF Toolkit (Merge, Split, Compress, Encrypt, E-Sign)…', action: () => ctx.openPDFToolkitTab() },
        { label: 'Scan & OCR (Acquire & Proof + Tesseract)…', action: () => ctx.openScanOCRTab() },
        { label: 'Manage Book Spine & TOC', action: () => ctx.switchView('spine') },
        { label: 'Open metadata.json', action: () => ctx.openFile('metadata.json'), enabled: () => Boolean(ctx.getProject()?.hasMetadata) },
        { type: 'sep' },
        { label: 'Show ARC Checksums', action: () => ctx.selectPanelTab('checksums') },
        { label: 'Show Validation Problems', action: () => ctx.selectPanelTab('problems') },
        { label: 'Show Studio Shell (Git, Fossil, cd/ls/dir/mkdir)', shortcut: 'Ctrl+`', action: () => ctx.selectPanelTab('shell') },
      ],
    },
    {
      id: 'style',
      label: 'Style',
      items: [
        { label: 'Editor Font & Typography Studio…', action: () => ctx.showFontPicker() },
        { type: 'sep' },
        { label: 'Dark · Catppuccin Mocha', checked: () => ctx.getTheme() === 'catppuccin-mocha', action: () => ctx.setTheme('catppuccin-mocha') },
        { label: 'Dark · Dracula Classic (Free)', checked: () => ctx.getTheme() === 'dracula', action: () => ctx.setTheme('dracula') },
        { label: 'Dark · Dracula Soft (Free)', checked: () => ctx.getTheme() === 'dracula-soft', action: () => ctx.setTheme('dracula-soft') },
        { label: 'Dark · Everforest Dark', checked: () => ctx.getTheme() === 'everforest-dark', action: () => ctx.setTheme('everforest-dark') },
        { label: 'Dark · Gruvbox Dark', checked: () => ctx.getTheme() === 'gruvbox-dark', action: () => ctx.setTheme('gruvbox-dark') },
        { label: 'Dark · Kanagawa Wave', checked: () => ctx.getTheme() === 'kanagawa', action: () => ctx.setTheme('kanagawa') },
        { label: 'Dark · Monokai Classic', checked: () => ctx.getTheme() === 'monokai', action: () => ctx.setTheme('monokai') },
        { label: 'Dark · Motley Press Dark (Default)', checked: () => ctx.getTheme() === 'motley-dark', action: () => ctx.setTheme('motley-dark') },
        { label: 'Dark · Nord', checked: () => ctx.getTheme() === 'nord', action: () => ctx.setTheme('nord') },
        { label: 'Dark · One Dark Pro', checked: () => ctx.getTheme() === 'one-dark', action: () => ctx.setTheme('one-dark') },
        { label: 'Dark · Rosé Pine', checked: () => ctx.getTheme() === 'rose-pine', action: () => ctx.setTheme('rose-pine') },
        { label: 'Dark · Solarized Dark', checked: () => ctx.getTheme() === 'solarized-dark', action: () => ctx.setTheme('solarized-dark') },
        { label: 'Dark · Tokyo Night', checked: () => ctx.getTheme() === 'tokyo-night', action: () => ctx.setTheme('tokyo-night') },
        { type: 'sep' },
        { label: 'Light · Alucard Classic (Free)', checked: () => ctx.getTheme() === 'alucard', action: () => ctx.setTheme('alucard') },
        { label: 'Light · Catppuccin Latte', checked: () => ctx.getTheme() === 'catppuccin-latte', action: () => ctx.setTheme('catppuccin-latte') },
        { label: 'Light · Motley Press Light', checked: () => ctx.getTheme() === 'motley-light', action: () => ctx.setTheme('motley-light') },
        { label: 'Light · Solarized Light', checked: () => ctx.getTheme() === 'solarized-light', action: () => ctx.setTheme('solarized-light') },
        { type: 'sep' },
        { label: '🎨 Custom Themes Studio (Create / Import JSON)…', action: () => ctx.showCustomThemesModal() },
        { type: 'sep' },
        { label: 'CSS: Open Project Stylesheet', action: () => ctx.openProjectCSS(), enabled: () => Boolean(ctx.getProject()) },
        { label: 'CSS: Reference Tab (W3C EPUB 3.3 & MDN)', action: () => ctx.openCSSRefTab() },
        { label: 'CSS: Suggest / Inspect Property at Cursor', shortcut: 'Ctrl+Space', action: () => ctx.triggerCSSSuggest() },
        { label: 'CSS: Insert @font-face Snippet', action: () => ctx.insertCSSSnippet('font-face') },
        { label: 'CSS: Insert Motley Drop Cap (.initial)', action: () => ctx.insertCSSSnippet('dropcap') },
        { label: 'CSS: Insert 5×8" Print @page Rule', action: () => ctx.insertCSSSnippet('page-5x8') },
        { label: 'CSS: Insert Foreign Loanword & Small Caps', action: () => ctx.insertCSSSnippet('typography') },
        { label: 'CSS: Minify Active Stylesheet', action: () => ctx.transformCSS('minify'), enabled: () => ctx.isCSSActive() },
        { label: 'CSS: Format Active Stylesheet', action: () => ctx.transformCSS('format'), enabled: () => ctx.isCSSActive() },
        { label: 'XHTML: Format (Motley Press Tab Style)', action: () => ctx.formatMotleyXHTML(), enabled: () => ctx.isXHTMLActive() },
        { type: 'sep' },
        { label: 'Preview Font: Book CSS + Literata Serif', action: () => ctx.setPreviewFont('book-literata') },
        { label: 'Preview Font: Literata (Bundled)', action: () => ctx.setPreviewFont('serif-literata') },
        { label: 'Preview Font: Goudy (Bundled)', action: () => ctx.setPreviewFont('serif-goudy') },
        { label: 'Preview Font: Vollkorn (Bundled)', action: () => ctx.setPreviewFont('serif-vollkorn') },
        { label: 'Preview Font: Merriweather (Bundled)', action: () => ctx.setPreviewFont('serif-merriweather') },
        { label: 'Preview Font: Cascadia Mono (Bundled)', action: () => ctx.setPreviewFont('mono-cascadia') },
        { label: 'Preview Font: Times New Roman', action: () => ctx.setPreviewFont('serif-times') },
        { label: 'Preview Font: Georgia', action: () => ctx.setPreviewFont('serif-georgia') },
        { label: 'Preview Font: Iowan Old Style (macOS)', action: () => ctx.setPreviewFont('serif-iowan') },
        { label: 'Preview Font: Courier New', action: () => ctx.setPreviewFont('mono-courier') },
        { label: 'Preview Font: Monaco (macOS)', action: () => ctx.setPreviewFont('mono-monaco') },
        { label: 'Preview Font: Sans-Serif (Roboto)', action: () => ctx.setPreviewFont('sans') },
        { label: 'Preview Font: Math', action: () => ctx.setPreviewFont('math') },
      ],
    },
    {
      id: 'studio',
      label: 'Studio',
      items: [
        { label: 'Micropublisher Book Catalog', action: () => ctx.openCRMTab('catalog') },
        { label: 'Business CRM (1-Page Marketing, ITILv5, Cyber Essentials & ISO 9001)', action: () => ctx.openBusinessCRMTab() },
        { label: 'Multi-Language Dictionaries & Esperanto 101', action: () => ctx.openDictionariesTab() },
        { label: 'Git & GitHub Source Control', action: () => ctx.openGitTab() },
        { label: 'Focus Music & Listening Guide…', action: () => ctx.openHelpCenterTab('music-reading') },
        { label: 'Studio Notes (OneNote-Style · SQLite)', action: () => ctx.openNotesTab() },
        { label: 'Unicode Character Map & HTML Entities', action: () => ctx.openCharMapTab() },
        { label: 'Font Licensing Manager', action: () => ctx.openCRMTab('fonts') },
        { label: 'Copyright & Public Domain Reference', action: () => ctx.openCRMTab('rights') },
        { label: 'Production Tasks', action: () => ctx.openCRMTab('tasks') },
        { type: 'sep' },
        { label: 'Inspect Studio SQLite Database (studio.db)', action: () => ctx.openStudioDB() },
        { label: 'Backup Studio DB (Portable VACUUM INTO)…', action: () => ctx.backupStudioDB() },
        { label: 'Restore Studio DB (Full Replace)…', action: () => ctx.restoreStudioDB(false) },
        { label: 'Smart Merge Portable Studio Backup…', action: () => ctx.restoreStudioDB(true) },
        { label: 'Enable Portable Mode (Save DB Beside .exe)', action: () => ctx.enablePortableMode() },
        { label: 'Studio Settings', action: () => ctx.switchView('settings') },
      ],
    },
    {
      id: 'help',
      label: 'Help',
      items: [
        { label: '❓ Comprehensive Help & Micropublisher Handbook', action: () => ctx.openHelpCenterTab('overview') },
        { label: 'Welcome Screen', action: () => ctx.showWelcome() },
        { label: 'Keyboard Shortcuts Reference', action: () => ctx.showShortcuts() },
        { label: 'CSS & W3C EPUB 3.3 / MDN Reference', action: () => ctx.openCSSRefTab() },
        { label: 'Dracula & Alucard Pro Attribution…', action: () => ctx.showDraculaProModal() },
        { type: 'sep' },
        { label: 'About Ebookbuild Studio', action: () => ctx.showAbout() },
      ],
    },
  ];
}

export function initMenuBar(hostEl, menuModel) {
  let openMenuId = null;

  function closeMenus() {
    openMenuId = null;
    hostEl.querySelectorAll('.menubar-item').forEach((item) => item.classList.remove('open'));
    const existing = document.getElementById('active-menu-dropdown');
    if (existing) existing.remove();
  }

  function openMenu(menuDef, anchorEl) {
    closeMenus();
    openMenuId = menuDef.id;
    anchorEl.classList.add('open');

    const dd = document.createElement('div');
    dd.id = 'active-menu-dropdown';
    dd.className = 'menu-dropdown';

    for (const item of menuDef.items) {
      if (item.type === 'sep') {
        const sep = document.createElement('div');
        sep.className = 'menu-sep';
        dd.appendChild(sep);
        continue;
      }
      const disabled = item.enabled && !item.enabled();
      const checked = item.checked ? item.checked() : false;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `menu-dd-item ${disabled ? 'disabled' : ''}`;
      btn.disabled = disabled;
      btn.innerHTML = `
        <span class="menu-dd-check">${checked ? '✓' : ''}</span>
        <span class="menu-dd-label">${escapeHTML(item.label)}</span>
        ${item.shortcut ? `<span class="menu-dd-shortcut">${escapeHTML(formatPlatformShortcut(item.shortcut))}</span>` : ''}
      `;
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        closeMenus();
        if (!disabled && item.action) item.action();
      });
      dd.appendChild(btn);
    }

    const rect = anchorEl.getBoundingClientRect();
    dd.style.left = `${Math.max(4, rect.left)}px`;
    dd.style.top = `${rect.bottom}px`;
    document.body.appendChild(dd);

    const ddRect = dd.getBoundingClientRect();
    if (ddRect.right > window.innerWidth - 6) {
      dd.style.left = `${Math.max(4, window.innerWidth - ddRect.width - 6)}px`;
    }
    if (ddRect.bottom > window.innerHeight - 6) {
      dd.style.maxHeight = `${window.innerHeight - rect.bottom - 10}px`;
      dd.style.overflowY = 'auto';
    }
  }

  hostEl.innerHTML = '';
  for (const m of menuModel) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'menubar-item';
    btn.textContent = m.label;
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (openMenuId === m.id) {
        closeMenus();
      } else {
        openMenu(m, btn);
      }
    });
    btn.addEventListener('mouseenter', () => {
      if (openMenuId && openMenuId !== m.id) {
        openMenu(m, btn);
      }
    });
    hostEl.appendChild(btn);
  }

  document.addEventListener('click', () => {
    if (openMenuId) closeMenus();
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && openMenuId) closeMenus();
  });
  window.addEventListener('blur', closeMenus);

  return { closeMenus };
}

export function renderCommandBar(hostEl, mode, activeRibbonTab, ctx) {
  hostEl.innerHTML = '';
  if (mode === 'none') {
    hostEl.classList.add('hidden');
    return;
  }
  hostEl.classList.remove('hidden');

  if (mode === 'toolbar') {
    const dirtyCount = ctx.dirtyCount ? ctx.dirtyCount() : 0;
    hostEl.className = 'commandbar commandbar-toolbar';
    hostEl.innerHTML = `
      <div class="tb-group">
        <button class="tb-btn" data-act="new-book" title="New Book Project (Ctrl+N)">New Book</button>
        <button class="tb-btn" data-act="open-file" title="Open Any File (Ctrl+Shift+O)">Open File</button>
        <button class="tb-btn" data-act="open" title="Open Project Folder (Ctrl+O)">Open Folder</button>
        <button class="tb-btn" data-act="save" title="Save Active File (Ctrl+S)">Save</button>
        <button class="tb-btn ${dirtyCount > 0 ? 'tb-btn-dirty' : ''}" data-act="save-all" title="Save All Open Modified Files (Ctrl+Shift+S — Notepad++ style)">Save All${dirtyCount > 0 ? ` (${dirtyCount})` : ''}</button>
        <button class="tb-btn" data-act="import" title="Import Manuscript (.docx, .md, .pdf)">Import</button>
        <button class="tb-btn" data-act="print-doc" title="Universal Print Dialogue — PDF pages, EPUB chapters, Markdown, XHTML &amp; Source Code (Ctrl+Alt+P)">🖨 Print</button>
      </div>
      <div class="tb-sep"></div>
      <div class="tb-group">
        <button class="tb-btn tb-btn-accent" data-act="sim-book" title="Test Book Live (Play Preview Interface — inspect XHTML/CSS &amp; jump straight to source · Ctrl+Alt+S)">▶ Test Book</button>
        <button class="tb-btn" data-act="build" title="Build EPUB &amp; Validate (Ctrl+Shift+B)">Build EPUB</button>
        <button class="tb-btn" data-act="open-library" title="Open Library (EPUB Library &amp; PDF Collection)">Library</button>
        <button class="tb-btn" data-act="read-book" title="Open EPUB or PDF in 1/2-Page Reader Tab">Read EPUB/PDF</button>
        <button class="tb-btn" data-act="validate" title="Validate Source XHTML">Validate</button>
      </div>
      <div class="tb-sep"></div>
      <div class="tb-group">
        <button class="tb-btn tb-mono" data-act="h1" title="Heading 1 (XHTML / Markdown)">H1</button>
        <button class="tb-btn tb-mono" data-act="h2" title="Heading 2 (XHTML / Markdown)">H2</button>
        <button class="tb-btn tb-mono" data-act="p" title="Paragraph">¶</button>
        <button class="tb-btn tb-mono" data-act="bold" title="Bold (XHTML / Markdown)"><strong>B</strong></button>
        <button class="tb-btn tb-mono" data-act="italic" title="Italic (XHTML / Markdown)"><em>I</em></button>
        <button class="tb-btn" data-act="dropcap" title="Insert Motley Press Drop Cap">Drop Cap</button>
        <button class="tb-btn" data-act="insert-table" title="Insert / Populate Visual Table Grid (Google Docs Style · Ctrl+Alt+T)">⊞ Table</button>
        <button class="tb-btn" data-act="ornaments" title="Vellum-Style Drop Caps &amp; Fleuron Gallery (Ctrl+Alt+O)">❦ Ornaments</button>
        <button class="tb-btn" data-act="shell" title="Open Ebookbuild Studio Shell (Git, Fossil, cd/ls/dir/mkdir · Ctrl+&#96;)">❯_ Shell</button>
        <button class="tb-btn" data-act="quote" title="Blockquote (XHTML / Markdown)">Quote</button>
        <button class="tb-btn" data-act="md-reader" title="Open Active Markdown in Dedicated Sans-Serif Markdown Reader Tab">MD Reader</button>
        <button class="tb-btn" data-act="md-to-xhtml" title="Convert Active Markdown Draft to EPUB 3 XHTML">MD → XHTML</button>
      </div>
      <div class="tb-sep"></div>
      <div class="tb-group">
        <button class="tb-btn ${ctx.isEditorDictOverlayEnabled?.() ? 'active-btn' : ''}" data-act="toggle-editor-dict" title="Toggle Dictionary Lookup Overlay in Text Editor">📖 Dict</button>
        <button class="tb-btn" data-act="add-review-comment" title="Add Google Docs / MS Word-Style Code Review Comment Bubble (Ctrl+Alt+M)">💬 Comment</button>
        <button class="tb-btn" data-act="regex-lab" title="Open Go RE2 Regex Lab &amp; Saved Catalogue">Regex</button>
        <button class="tb-btn" data-act="charmap" title="Unicode Character Map &amp; HTML Entities">Ω CharMap</button>
        <button class="tb-btn" data-act="notes" title="Studio Notes (OneNote-Style)">Notes</button>
        <button class="tb-btn" data-act="open-css" title="Open Project CSS Stylesheet">CSS</button>
        <button class="tb-btn" data-act="css-ref" title="Open CSS Reference (W3C EPUB 3.3 &amp; Mozilla MDN)">CSS Ref</button>
        <button class="tb-btn" data-act="font-picker" title="Dynamic Editor Font, Size &amp; Weight Picker">Aa Font</button>
      </div>
      <div class="tb-spacer"></div>
      <div class="tb-group">
        <button class="tb-btn tb-subtle" data-act="mode-ribbon" title="Switch to Tabbed Ribbon UI">Ribbon UI</button>
        <button class="tb-btn tb-subtle" data-act="mode-none" title="Hide Toolbar">×</button>
      </div>
    `;
    bindCommandActions(hostEl, ctx);
    return;
  }

  // Optional Tabbed Ribbon UI (underneath Menu Bar)
  hostEl.className = 'commandbar commandbar-ribbon';
  const tabs = [
    { id: 'home', label: 'Home' },
    { id: 'insert', label: 'Insert' },
    { id: 'style', label: 'Style & Themes' },
    { id: 'book', label: 'Book & Markdown' },
    { id: 'review', label: 'Review & Preview' },
    { id: 'crm', label: 'CRM & Studio' },
  ];

  const groupsByTab = {
    home: [
      {
        title: 'Project',
        buttons: [
          { act: 'new-book', label: 'New Book' },
          { act: 'open', label: 'Open Folder' },
          { act: 'save', label: 'Save' },
          { act: 'save-all', label: ctx.dirtyCount && ctx.dirtyCount() > 0 ? `Save All (${ctx.dirtyCount()})` : 'Save All' },
          { act: 'import', label: 'Import…' },
        ],
      },
      {
        title: 'XHTML & Markdown',
        buttons: [
          { act: 'h1', label: 'H1 Heading' },
          { act: 'h2', label: 'H2 Subhead' },
          { act: 'p', label: 'Paragraph' },
          { act: 'bold', label: 'Bold' },
          { act: 'italic', label: 'Italic' },
          { act: 'dropcap', label: 'Drop Cap' },
        ],
      },
      {
        title: 'Publish',
        buttons: [
          { act: 'build', label: '▶ Build EPUB', primary: true },
          { act: 'validate', label: 'Validate' },
        ],
      },
      {
        title: 'Workbench',
        buttons: [
          { act: 'toggle-sidebar', label: 'Side Bar' },
          { act: 'toggle-preview', label: 'Preview' },
          { act: 'toggle-panel', label: 'Panel' },
        ],
      },
    ],
    insert: [
      {
        title: 'Structure',
        buttons: [
          { act: 'section', label: 'Chapter Section' },
          { act: 'p-first', label: 'First Para' },
          { act: 'insert-table', label: '⊞ Table Grid…' },
          { act: 'quote', label: 'Blockquote' },
          { act: 'hr', label: 'Scene Break' },
        ],
      },
      {
        title: 'Style Guide & Semantics',
        buttons: [
          { act: 'loanword', label: 'Foreign Loanword' },
          { act: 'smallcaps', label: 'Small Caps' },
          { act: 'code', label: 'Inline Code' },
          { act: 'footnote', label: 'Footnote Ref' },
        ],
      },
      {
        title: 'Files & Media',
        buttons: [
          { act: 'new-file', label: 'New XHTML' },
          { act: 'new-md', label: 'New Markdown' },
          { act: 'new-svg', label: 'New SVG' },
          { act: 'img', label: 'Image Tag' },
          { act: 'audio-tag', label: 'EPUB 3 Audio' },
          { act: 'video-tag', label: 'EPUB 3 Video' },
        ],
      },
    ],
    style: [
      {
        title: 'Dark Themes (A–Z)',
        buttons: [
          { act: 'theme-catppuccin-mocha', label: 'Catppuccin Mocha' },
          { act: 'theme-dracula', label: 'Dracula Classic (Free)' },
          { act: 'theme-dracula-soft', label: 'Dracula Soft (Free)' },
          { act: 'theme-everforest-dark', label: 'Everforest' },
          { act: 'theme-gruvbox-dark', label: 'Gruvbox Dark' },
          { act: 'theme-kanagawa', label: 'Kanagawa' },
          { act: 'theme-monokai', label: 'Monokai' },
          { act: 'theme-motley-dark', label: 'Motley Dark' },
          { act: 'theme-nord', label: 'Nord' },
          { act: 'theme-one-dark', label: 'One Dark' },
          { act: 'theme-rose-pine', label: 'Rosé Pine' },
          { act: 'theme-solarized-dark', label: 'Solarized Dark' },
          { act: 'theme-tokyo-night', label: 'Tokyo Night' },
        ],
      },
      {
        title: 'Light Themes (A–Z)',
        buttons: [
          { act: 'theme-alucard', label: 'Alucard Classic (Free)' },
          { act: 'custom-themes', label: '🎨 Custom Themes…' },
          { act: 'theme-catppuccin-latte', label: 'Catppuccin Latte' },
          { act: 'theme-motley-light', label: 'Motley Light' },
          { act: 'theme-solarized-light', label: 'Solarized Light' },
        ],
      },
      {
        title: 'Book CSS Tools',
        buttons: [
          { act: 'open-css', label: 'Open CSS' },
          { act: 'css-ref', label: 'EPUB & MDN Ref' },
          { act: 'ornaments', label: '❦ Drop Caps & Fleurons' },
          { act: 'css-fontface', label: '@font-face' },
          { act: 'css-dropcap', label: '.initial Drop Cap' },
          { act: 'css-page', label: '5×8" @page' },
          { act: 'css-minify', label: 'Minify CSS' },
          { act: 'css-format', label: 'Format CSS' },
          { act: 'xhtml-motley', label: 'Motley XHTML Format' },
        ],
      },
      {
        title: 'Editor Font & Pro',
        buttons: [
          { act: 'font-picker', label: 'Aa Editor Font & Weight', primary: true },
          { act: 'dracula-pro', label: 'Dracula / Alucard Pro Info' },
        ],
      },
    ],
    book: [
      {
        title: 'EPUB Packaging & Readers',
        buttons: [
          { act: 'build', label: '▶ Build EPUB', primary: true },
          { act: 'read-book', label: 'Open EPUB / PDF' },
          { act: 'validate', label: 'Run Validator' },
          { act: 'checksums', label: 'ARC Checksums' },
        ],
      },
      {
        title: 'Markdown Workflow',
        buttons: [
          { act: 'new-md', label: 'New .md Draft' },
          { act: 'md-reader', label: 'Markdown Reader' },
          { act: 'md-to-xhtml', label: 'Convert MD → XHTML' },
        ],
      },
      {
        title: 'Metadata & Print (5×8")',
        buttons: [
          { act: 'view-metadata', label: 'Metadata & Specs' },
          { act: 'open-metadata', label: 'Edit metadata.json' },
          { act: 'view-spine', label: 'Spine & TOC' },
        ],
      },
    ],
    review: [
      {
        title: 'Quality Assurance & Regex',
        buttons: [
          { act: 'validate', label: 'Validate XHTML' },
          { act: 'regex-lab', label: 'Go RE2 Regex Lab' },
          { act: 'problems', label: 'Problems Panel' },
          { act: 'search', label: 'Search in Book' },
          { act: 'output', label: 'Build Log' },
        ],
      },
      {
        title: 'Preview Fonts & Paper',
        buttons: [
          { act: 'toggle-preview', label: 'Toggle Preview' },
          { act: 'font-source', label: 'Source Serif 4' },
          { act: 'font-literata', label: 'Literata' },
          { act: 'font-garamontio', label: 'Garamontio' },
          { act: 'paper-sepia', label: 'Sepia Paper' },
          { act: 'paper-light', label: 'Light Paper' },
        ],
      },
    ],
    crm: [
      {
        title: 'Micropublisher CRM',
        buttons: [
          { act: 'crm-catalog', label: 'Book Catalog' },
          { act: 'crm-fonts', label: 'Font Licences' },
          { act: 'crm-rights', label: 'Copyright & PD' },
          { act: 'crm-tasks', label: 'Tasks' },
        ],
      },
      {
        title: 'Studio',
        buttons: [
          { act: 'view-settings', label: 'Settings' },
          { act: 'shortcuts', label: 'Shortcuts' },
          { act: 'about', label: 'About' },
        ],
      },
    ],
  };

  const tabBarHTML = `
    <div class="ribbon-tabs">
      <div class="ribbon-tabs-left">
        ${tabs.map((t) => `<button type="button" class="ribbon-tab ${t.id === activeRibbonTab ? 'active' : ''}" data-ribbon-tab="${t.id}">${t.label}</button>`).join('')}
      </div>
      <div class="ribbon-tabs-right">
        <button type="button" class="tb-btn tb-subtle" data-act="mode-toolbar" title="Switch to Compact Toolbar">Compact Toolbar</button>
        <button type="button" class="tb-btn tb-subtle" data-act="mode-none" title="Hide Ribbon">×</button>
      </div>
    </div>
  `;

  const groups = groupsByTab[activeRibbonTab] || groupsByTab.home;
  const deckHTML = `
    <div class="ribbon-deck">
      ${groups.map((g) => `
        <div class="ribbon-group">
          <div class="ribbon-group-btns">
            ${g.buttons.map((b) => `<button type="button" class="ribbon-btn ${b.primary ? 'ribbon-btn-primary' : ''}" data-act="${b.act}">${b.label}</button>`).join('')}
          </div>
          <div class="ribbon-group-title">${g.title}</div>
        </div>
      `).join('')}
    </div>
  `;

  hostEl.innerHTML = tabBarHTML + deckHTML;
  hostEl.querySelectorAll('[data-ribbon-tab]').forEach((btn) => {
    btn.addEventListener('click', () => ctx.setRibbonTab(btn.dataset.ribbonTab));
  });
  bindCommandActions(hostEl, ctx);
}

function bindCommandActions(root, ctx) {
  const map = {
    'new-book': () => ctx.newProject(),
    'new-file': () => ctx.newFile('xhtml'),
    'new-md': () => ctx.newFile('md'),
    'new-svg': () => ctx.newFile('svg'),
    'audio-tag': () => ctx.insertSnippet('<audio controls="controls" src="audio/narration.mp3">\n  <p>Your reading system does not support EPUB 3 audio playback.</p>\n</audio>'),
    'video-tag': () => ctx.insertSnippet('<video controls="controls" width="480" src="video/clip.mp4">\n  <p>Your reading system does not support EPUB 3 video playback.</p>\n</video>'),
    'font-picker': () => ctx.showFontPicker(),
    'open-file': () => ctx.openAnyFileDialog(),
    'open': () => ctx.openProjectDialog(),
    'save': () => ctx.saveActive(),
    'save-all': () => ctx.saveAll(),
    'import': () => ctx.openImport(),
    'build': () => ctx.buildEPUB(),
    'open-library': () => ctx.openLibraryTab(),
    'sim-book': () => ctx.openLiveEPUBSimulator(),
    'toggle-editor-dict': () => { ctx.toggleEditorDictOverlay(); },
    'add-review-comment': () => ctx.addCodeReviewComment?.(),
    'read-book': () => ctx.openBookReaderDialog(),
    'regex-lab': () => ctx.openRegexLabTab(),
    'charmap': () => ctx.openCharMapTab(),
    'notes': () => ctx.openNotesTab(),
    'validate': () => ctx.validate(),
    'print-doc': () => ctx.openPrintDialog(),
    'h1': () => ctx.formatSmart('h1'),
    'h2': () => ctx.formatSmart('h2'),
    'p': () => ctx.formatSmart('p'),
    'p-first': () => ctx.wrapSelection('<p class="first">', '</p>', 'Opening paragraph…'),
    'bold': () => ctx.formatSmart('bold'),
    'italic': () => ctx.formatSmart('italic'),
    'dropcap': () => ctx.wrapSelection('<span class="initial">', '</span>', 'A'),
    'insert-table': (ev) => ctx.openTablePicker(ev),
    'loanword': () => ctx.wrapSelection('<em xml:lang="fr">', '</em>', 'loanword'),
    'smallcaps': () => ctx.wrapSelection('<span class="smallcaps">', '</span>', 'Small Caps'),
    'code': () => ctx.formatSmart('code'),
    'quote': () => ctx.formatSmart('quote'),
    'section': () => ctx.wrapSelection('<section epub:type="chapter">\n  ', '\n</section>', '<h1 class="heading">New Chapter</h1>'),
    'hr': () => ctx.formatSmart('hr'),
    'footnote': () => ctx.insertSnippet('<a epub:type="noteref" href="#fn1">1</a>'),
    'img': () => ctx.formatSmart('img'),
    'md-reader': () => ctx.openMarkdownReaderTab(),
    'md-to-xhtml': () => ctx.convertActiveMarkdown(),
    'open-css': () => ctx.openProjectCSS(),
    'css-ref': () => ctx.openCSSRefTab(),
    'css-fontface': () => ctx.insertCSSSnippet('font-face'),
    'css-dropcap': () => ctx.insertCSSSnippet('dropcap'),
    'css-page': () => ctx.insertCSSSnippet('page-5x8'),
    'css-minify': () => ctx.transformCSS('minify'),
    'css-format': () => ctx.transformCSS('format'),
    'xhtml-motley': () => ctx.formatMotleyXHTML(),
    'theme-motley-dark': () => ctx.setTheme('motley-dark'),
    'theme-motley-light': () => ctx.setTheme('motley-light'),
    'theme-dracula': () => ctx.setTheme('dracula'),
    'theme-dracula-soft': () => ctx.setTheme('dracula-soft'),
    'theme-alucard': () => ctx.setTheme('alucard'),
    'custom-themes': () => ctx.showCustomThemesModal(),
    'theme-solarized-dark': () => ctx.setTheme('solarized-dark'),
    'theme-solarized-light': () => ctx.setTheme('solarized-light'),
    'theme-catppuccin-mocha': () => ctx.setTheme('catppuccin-mocha'),
    'theme-catppuccin-latte': () => ctx.setTheme('catppuccin-latte'),
    'theme-nord': () => ctx.setTheme('nord'),
    'theme-gruvbox-dark': () => ctx.setTheme('gruvbox-dark'),
    'theme-tokyo-night': () => ctx.setTheme('tokyo-night'),
    'theme-one-dark': () => ctx.setTheme('one-dark'),
    'theme-monokai': () => ctx.setTheme('monokai'),
    'theme-rose-pine': () => ctx.setTheme('rose-pine'),
    'theme-everforest-dark': () => ctx.setTheme('everforest-dark'),
    'theme-kanagawa': () => ctx.setTheme('kanagawa'),
    'ornaments': () => ctx.openOrnamentsGallery(),
    'shell': () => ctx.selectPanelTab('shell'),
    'dracula-pro': () => ctx.showDraculaProModal(),
    'toggle-sidebar': () => ctx.toggleSidebar(),
    'toggle-preview': () => ctx.togglePreview(),
    'toggle-panel': () => ctx.togglePanel(),
    'view-metadata': () => ctx.switchView('metadata'),
    'open-metadata': () => ctx.openFile('metadata.json'),
    'view-spine': () => ctx.switchView('spine'),
    'view-settings': () => ctx.switchView('settings'),
    'search': () => ctx.focusSearch(),
    'problems': () => ctx.selectPanelTab('problems'),
    'checksums': () => ctx.selectPanelTab('checksums'),
    'output': () => ctx.selectPanelTab('output'),
    'font-source': () => ctx.setPreviewFont('serif-source'),
    'font-literata': () => ctx.setPreviewFont('serif-literata'),
    'font-garamontio': () => ctx.setPreviewFont('serif-garamontio'),
    'paper-sepia': () => ctx.setPreviewPaper('sepia'),
    'paper-light': () => ctx.setPreviewPaper('light'),
    'crm-catalog': () => ctx.openCRMTab('catalog'),
    'crm-fonts': () => ctx.openCRMTab('fonts'),
    'crm-rights': () => ctx.openCRMTab('rights'),
    'crm-tasks': () => ctx.openCRMTab('tasks'),
    'shortcuts': () => ctx.showShortcuts(),
    'about': () => ctx.showAbout(),
    'mode-toolbar': () => ctx.setToolbarMode('toolbar'),
    'mode-ribbon': () => ctx.setToolbarMode('ribbon'),
    'mode-none': () => ctx.setToolbarMode('none'),
  };

  root.querySelectorAll('[data-act]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const fn = map[btn.dataset.act];
      if (fn) fn();
    });
  });
}
