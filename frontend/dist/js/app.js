import { api } from './api.js';
import { escapeHTML, bindInlineNumericBadge, highlightCode, lintJSONWithLines, countEditorWords, renderMarkdownToHTML, renderSVGToHTML, renderNFOToHTML, detectLanguageLabel, lintBookTypography, fixBookTypography } from './editor.js';
import { initSourcesPanel, refreshSourcesPanel } from './sources-panel.js';
import { createFindReplaceController } from './find-replace-ui.js';
import { renderOCREditorBarHTML, wireOCREditorArea } from './ocr-editor-bar.js';
import {
  getIndentUnit as computeIndentUnit,
  replaceTextareaRange,
  handleEditorKeydown,
  indentSelection,
  outdentSelection,
  deleteSelectedLines,
  moveSelectedLines,
  duplicateSelectedLines,
  toggleLineComment,
  wrapSelection as editorWrapSelection,
  insertSnippet as editorInsertSnippet,
  formatMotleyXHTMLSource,
  decorateWhitespaceHTML,
  convertIndentInDocument,
  trimTrailingWhitespace,
  sortSelectedLines,
  removeDuplicateLines,
  joinSelectedLines,
  transformCase,
  detectLineEnding,
  convertLineEndings,
  findMatchingPair,
} from './code-editor.js';
import { createMenuModel, initMenuBar, renderCommandBar } from './chrome.js';
import { renderEPUBReaderTab, renderPDFReaderTab, renderRegexLabTab, renderMarkdownReaderTab, renderSQLiteViewerTab, renderLibraryTab } from './studio-tabs.js';
import { renderCBZReaderTab, renderXPSReaderTab } from './pdf-studio.js';
import { renderFontPreviewTab, renderImagePreviewTab } from './media-tabs.js';
import {
  renderCharMapTab,
  renderNotesTab,
  detectHTMLClassOrIDContext,
  showCSSSymbolSuggestPopup,
  showCSSHoverOverlay,
  hideCSSHoverOverlay,
  isPointInsideCSSHoverOverlay,
} from './author-tools.js';
import {
  loadFindHistory,
  pushFindHistory,
  prepareFindArgs,
  applyPreserveCase,
  matchesFileGlobs,
  findMatchesLocally,
  applyMatchesReplacement,
  overlayFindHighlightsHTML,
  attachPreviewFindController,
} from './find-replace.js';
import {
  dismissIDEPopups,
  pushClipboardRing,
  openClipboardHistoryPopup,
  openFileStructurePopup,
  computeStickyScope,
  resetSmartSelection,
  expandSmartSelection,
  shrinkSmartSelection,
  computeIntentionActions,
  showIntentionMenu,
  openSearchEverywhere,
  openRecentFilesPopup,
  openLocalHistoryModal,
} from './ide-features.js';
import {
  overlayProofingHTML,
  sortIssuesByPriority,
  showProofingPopup,
  hideProofingPopup,
  isPointInsideProofingPopup,
  isProofingPopupPinned,
  openProofingModal,
} from './proofing-ui.js';
import { renderHelpCenterTab, HELP_SECTIONS } from './help-center.js';
import { initScripturePanel, openScripturePanelQuery } from './scripture-panel.js';
import { initMapPanel, refreshMapPanelFromEditor, openMapPanelQuery } from './map-panel.js';
import { applyFocusModeHTML, applyTypewriterScroll, initMarkdownPowerFeatures } from './markdown-power.js';
import { initEditorContextAndDictOverlay, closeEditorContextMenu, trimSelectionRangeForLangTag } from './editor-context.js';
import { openTabContextMenu, renderCompareSplitTab } from './tab-compare.js';
import { createCodeCommentsController } from './code-comments.js';
import { openUniversalPrintDialog } from './universal-print.js';
import { openTableGridPicker, buildVisualTableCode, detectEmptyOrEnclosingTable } from './table-picker.js';
import { showOrnamentsGalleryModal } from './ornaments-picker.js';
import { renderSigilToolsTab, showQuickClipsModal } from './sigil-tools.js';
import { renderVellumStudioTab } from './vellum-studio.js';
import {
  computeAutoRenameTagEdit,
  removeBlankLinesInEditor,
  sortLinesNumericallyInEditor,
  openWrapLinesModal,
  createMacroRecorder,
  renderPowerPluginsTab,
} from './power-plugins.js';
import { createStudioShell } from './studio-shell.js';
import { loadCustomThemesFromSettings, applyCustomThemeObject, clearCustomThemeVars, openCustomThemesModal } from './custom-themes.js';
import { lookupEPUBTag, extractTagNameAtCursor, showXHTMLTagDocCard } from './help-tags.js';
import {
  renderDictionariesTab,
  renderPDFToolkitTab,
  renderScanOCRTab,
  renderGitTab,
  renderONIXTab,
  renderBusinessCRMTab,
} from './production-tabs.js';
import { BUNDLED_FONT_NAMES, bundledFontFaceCSS, READER_FONT_STACKS, DEVICE_PRESETS, rewriteSerifFallback } from './fonts.js';
import { getFileIconHTML } from './file-icons.js';
import {
  lookupCSSProperty,
  extractCSSWordAtCursor,
  showCSSDocCard,
  showCSSSuggestPopup,
  renderCSSReferenceTab,
} from './css-reference.js';
import {
  bindSelectionOverlay,
  isFootnoteRefAnchor,
  extractFootnoteContent,
  showFootnotePopup,
  isDictionaryOverlayEnabled,
  setDictionaryOverlayEnabled,
  isFootnoteOverlayEnabled,
  setFootnoteOverlayEnabled,
  syncOverlayPrefsFromSettings,
} from './reader-overlays.js';

const DARK_THEMES = new Set([
  'motley-dark', 'dracula', 'dracula-soft', 'solarized-dark', 'catppuccin-mocha', 'nord',
  'gruvbox-dark', 'tokyo-night', 'one-dark', 'monokai', 'rose-pine',
  'everforest-dark', 'kanagawa',
]);

let studioShellController = null;

function applyCustomProPalette(rawJson) {
  const root = document.documentElement;
  const keys = [
    '--accent', '--accent-hover', '--accent-soft', '--bg-workbench', '--bg-titlebar',
    '--bg-activity', '--bg-sidebar', '--bg-panel', '--bg-tab', '--bg-tab-active',
    '--bg-input', '--border', '--border-strong', '--fg', '--fg-muted', '--fg-strong',
    '--status-bg', '--status-fg', '--error', '--warning', '--success',
    '--syn-tag', '--syn-attr', '--syn-string', '--syn-comment', '--syn-key',
    '--syn-number', '--syn-keyword', '--syn-entity', '--syn-prop',
  ];
  keys.forEach((k) => root.style.removeProperty(k));
  if (!rawJson) return;
  try {
    const parsed = typeof rawJson === 'string' ? JSON.parse(rawJson) : rawJson;
    if (parsed && typeof parsed === 'object') {
      for (const k of keys) {
        if (typeof parsed[k] === 'string' && parsed[k].trim()) {
          root.style.setProperty(k, parsed[k].trim());
        }
      }
    }
  } catch (_) {}
}

function applyBrightnessSettings(universalPct, editorPct, previewPct, persist = false) {
  const clamp = (v, min, max, fallback) => {
    const n = Number(v);
    if (!Number.isFinite(n)) return fallback;
    return Math.max(min, Math.min(max, Math.round(n)));
  };
  const u = clamp(universalPct, 50, 125, 100);
  const e = clamp(editorPct, 50, 130, 100);
  const p = clamp(previewPct, 50, 130, 100);
  state.brightnessUniversal = u;
  state.brightnessEditor = e;
  state.brightnessPreview = p;

  const root = document.documentElement;
  root.style.setProperty('--brightness-universal', (u / 100).toFixed(2));
  root.style.setProperty('--brightness-editor', (e / 100).toFixed(2));
  root.style.setProperty('--brightness-preview', (p / 100).toFixed(2));
  if (u !== 100) root.setAttribute('data-bright-u', '1'); else root.removeAttribute('data-bright-u');
  if (e !== 100) root.setAttribute('data-bright-e', '1'); else root.removeAttribute('data-bright-e');
  if (p !== 100) root.setAttribute('data-bright-p', '1'); else root.removeAttribute('data-bright-p');

  try {
    localStorage.setItem('ebs.brightness', JSON.stringify({ u, e, p }));
  } catch (_) {}

  if (persist) {
    state.settings.brightnessUniversal = String(u);
    state.settings.brightnessEditor = String(e);
    state.settings.brightnessPreview = String(p);
    api.saveSetting('brightnessUniversal', String(u)).catch(() => {});
    api.saveSetting('brightnessEditor', String(e)).catch(() => {});
    api.saveSetting('brightnessPreview', String(p)).catch(() => {});
  }
}

const EDITOR_FONT_PRESETS = [
  { name: 'Cascadia Mono', note: 'Bundled in Studio (SIL OFL) · Default' },
  { name: 'Ubuntu Mono', note: 'Bundled in Studio (Ubuntu Font Licence) · Compact Crisp Mono' },
  { name: 'Libertinus Mono', note: 'Bundled in Studio (SIL OFL) · Editorial Monospace' },
  { name: 'Google Sans Mono', note: 'Google · Clean Geometric Mono (if installed)' },
  { name: 'Google Sans Code', note: 'Google · High-Legibility Code Mono (if installed)' },
  { name: 'Cascadia Code', note: 'Microsoft · Programming Ligatures' },
  { name: 'Geist Mono', note: 'Vercel · Clean Geometric Mono' },
  { name: 'Inconsolata', note: 'Raph Levien · Humanist Mono' },
  { name: 'Reddit Mono', note: 'Reddit · Crisp UI & Code Mono' },
  { name: 'Source Code Pro', note: 'Adobe · Classic Monospace' },
  { name: 'Atkinson Hyperlegible Mono', note: 'Braille Institute · Maximum Legibility' },
  { name: 'Space Mono', note: 'Colophon · Editorial Geometric Mono' },
  { name: 'Consolas', note: 'Windows Built-In' },
  { name: 'Courier New', note: 'Cross-Platform Classic' },
  { name: 'Monaco', note: 'macOS Classic' },
];

function formatFileSize(bytes) {
  if (!bytes) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

const WEIGHT_LABELS = {
  100: '100 — Thin',
  200: '200 — ExtraLight',
  300: '300 — Light',
  350: '350 — SemiLight',
  400: '400 — Regular',
  450: '450 — Book / Retina',
  500: '500 — Medium',
  600: '600 — SemiBold',
  700: '700 — Bold',
  800: '800 — ExtraBold',
  900: '900 — Black',
};

const state = {
  appInfo: null,
  settings: {},
  project: null,          // ProjectState from Go
  recentProjects: [],
  projectSort: 'recent',  // 'recent' | 'alpha_asc' | 'alpha_desc' | 'added_desc' | 'added_asc'
  projectQuery: '',
  projectsExpanded: true,
  activeView: 'explorer',
  crmSubtab: 'catalog',
  toolbarMode: 'toolbar', // 'toolbar' | 'ribbon' | 'none'
  ribbonTab: 'home',
  isMaximised: false,
  openTabs: [],           // { path, name, ext, content, savedContent, dirty, isBinary, dataUrl, wordCount, pinned, groupId }
  tabGroups: [],          // { id, name, color, collapsed }
  activeTabPath: null,
  expandedDirs: new Set(['OEBPS', 'META-INF', 'OEBPS/styles']),
  explorerSearch: '',
  explorerSearchCase: false,
  explorerSearchRegex: false,
  explorerSearchScope: 'both', // 'names' | 'contents' | 'both'
  explorerContentHits: [],     // Go RE2 hits when searching contents/both
  explorerSearchErr: '',
  explorerSelectedPath: '',
  explorerSelectedIsDir: false,
  explorerClipboard: null,     // { op: 'cut' | 'copy', path, isDir }
  searchQuery: '',
  searchReplace: '',
  searchMode: 'regex',     // 'normal' | 'extended' | 'regex'
  searchRegex: true,
  searchCase: false,
  searchWord: false,
  searchPreserveCase: false,
  searchInclude: '',
  searchExclude: '',
  searchScope: 'project',  // 'project' | 'open-tabs'
  searchResults: [],
  searchCollapsedFiles: new Set(),
  searchDismissed: new Set(),
  findMode: 'normal',      // 'normal' | 'extended' | 'regex' (Plain Text default — zero regex surprises!)
  findMatches: [],
  findIndex: -1,
  findSelRange: null,
  findListOpen: false,
  lastCodeTabPath: null,
  diagnostics: [],
  diagFilter: 'all',        // 'all' | 'error' | 'warning' | 'info'
  preflightTimer: null,
  activeDiagIdx: 0,
  lastBuild: null,
  buildHistory: [],
  fonts: [],
  tasks: [],
  outputLogs: [],
  previewVisible: true,
  scriptureVisible: false,
  mapVisible: false,
  statusBarVisible: true,
  editorDictOverlay: true,
  fileLocales: {},        // relPath -> locale ('en-GB', 'en-US', 'eo', etc.) from SQLite project_file_locales
  previewZoom: 100,       // 50..200 (%)
  previewFontSize: 16,    // 10..36 (px) for XHTML / HTML / Markdown Live Previewer
  previewLandscape: false,
  previewFullscreen: false,
  panelVisible: true,
  activePanelTab: 'output',
  wordWrap: false,
  wrapIndent: 'standard',   // 'standard' | 'hanging'
  indentStyle: 'tabs',      // 'tabs' | 'spaces'
  indentSize: 4,            // 2 | 4
  renderWhitespace: 'all',  // 'all' | 'boundary' | 'off'
  showIndentGuides: true,
  showWhitespaceInTags: false, // Hide grey space dots & tab arrows inside <...> HTML/XML tags by default (VS Code style)
  editorInlineStyles: true, // Render <b>/<strong>/<i>/<em> as bold & italic inside editor
  autoRenameTag: true,      // VS Code Auto Rename Tag for paired XHTML/XML/HTML tags
  stickyScroll: true,       // JetBrains / VS Code Sticky Scroll Scope Header
  truncateTabs: true,       // Truncate long tab filenames with ellipsis by default (configurable in Settings)
  tabMaxWidth: 168,         // Max pixel width of each editor tab when truncation is enabled (96–320px)
  focusMode: false,         // iA Writer-style paragraph focus dimming
  typewriterMode: false,    // iA Writer-style vertical cursor centering
  proofingEnabled: true,    // MS Word-style 4-colour wavy spelling & grammar proofing
  proofingLang: 'auto',     // auto | en-GB | en-US | pt | pt-PT | pt-BR | fr | es | it | de | eo | grc
  proofRed: true,
  proofGreen: true,
  proofBlue: true,
  proofPurple: true,
  proofYellow: true,
  proofIgnored: [],
  recentFiles: [],          // MRU list for Ctrl+E Recent Files switcher
  activeLine: 1,
  cssSymbols: { classes: {}, ids: {}, files: [] },
  previewTimer: null,
};

const $ = (id) => document.getElementById(id);

// --- Initialization ---
async function init() {
  bindTopBar();
  bindActivityBar();
  bindEditorEvents();
  bindFindWidget();
  bindPreviewControls();
  bindBottomPanel();
  bindResizers();
  bindKeyboardShortcuts();

  // Apply cached colour scheme + brightness + last workspace layout immediately on frame 0 BEFORE Go IPC returns!
  let cachedLayoutSnap = null;
  try {
    const cachedTheme = (window.__STUDIO_BOOT__?.theme) || localStorage.getItem('ebs.theme') || 'motley-dark';
    document.documentElement.setAttribute('data-theme', cachedTheme);
    api.setNativeWindowTheme(DARK_THEMES.has(cachedTheme)).catch(() => {});
    const cachedBrightRaw = localStorage.getItem('ebs.brightness');
    if (cachedBrightRaw) {
      const cb = JSON.parse(cachedBrightRaw);
      if (cb && typeof cb === 'object') applyBrightnessSettings(cb.u ?? 100, cb.e ?? 100, cb.p ?? 100, false);
    }
    cachedLayoutSnap = restoreCachedLayoutFrame0();
    initMenuBar($('menubar'), createMenuModel(buildChromeContext()));
    refreshCommandBar();
  } catch (_) {}

  codeCommentsCtrl = createCodeCommentsController({
    surfaceEl: document.querySelector('.code-surface'),
    editorEl: $('code-input'),
    getActiveTab,
    getProjectPath: () => state.project?.path || '',
    getEditorMetrics,
    jumpToEditorLine,
    toast,
  });

  try {
    // Use pre-injected /studio-boot.js settings when available to eliminate a startup IPC round-trip!
    const bootSettings = window.__STUDIO_BOOT__?.settings;
    const [appInfo, settings] = bootSettings
      ? [await api.getAppInfo(), bootSettings]
      : await Promise.all([api.getAppInfo(), api.getSettings()]);
    state.appInfo = appInfo || {};
    state.settings = (settings && typeof settings === 'object') ? settings : {};
    syncOverlayPrefsFromSettings(state.settings);
    $('btn-preview-dict')?.classList.toggle('active-btn', isDictionaryOverlayEnabled());
    $('btn-preview-fn')?.classList.toggle('active-btn', isFootnoteOverlayEnabled());
    const initialTheme = state.settings.theme || 'motley-dark';
    document.documentElement.setAttribute('data-theme', initialTheme);
    let initDark = DARK_THEMES.has(initialTheme);
    if (initialTheme.startsWith('custom:')) {
      const cList = loadCustomThemesFromSettings(state.settings);
      const found = cList.find((t) => `custom:${t.id}` === initialTheme);
      if (found) initDark = applyCustomThemeObject(found);
    } else if (initialTheme === 'dracula-pro-custom' && state.settings.customThemeVars) {
      applyCustomProPalette(state.settings.customThemeVars);
    }
    try { localStorage.setItem('ebs.theme', initialTheme); } catch (_) {}
    api.setNativeWindowTheme(initDark).catch(() => {});
    applyBrightnessSettings(
      parseInt(state.settings.brightnessUniversal || '100', 10) || 100,
      parseInt(state.settings.brightnessEditor || '100', 10) || 100,
      parseInt(state.settings.brightnessPreview || '100', 10) || 100,
      false,
    );
    applyEditorTypographyFromSettings();
    applyWordWrap(state.settings.editorWordWrap === 'on', false);
    applyWrapIndentMode(state.settings.editorWrapIndent || 'standard', false);
    applyStatusBarSetting((state.settings.statusBarVisible || 'on') !== 'off', false);
    applyInlineStyleSetting((state.settings.editorInlineStyles || 'on') !== 'off', false);
    applyEditorDictOverlaySetting((state.settings.editorDictOverlay || 'on') !== 'off', false);
    applyStickyScrollSetting((state.settings.editorStickyScroll || 'on') !== 'off', false);
    applyTabTruncationSettings(
      (state.settings.editorTruncateTabs || 'on') !== 'off',
      parseInt(state.settings.editorTabMaxWidth || '168', 10) || 168,
      false,
    );
    applyProofingSettings({
      enabled: (state.settings.editorProofing || 'on') !== 'off',
      lang: state.settings.editorProofingLang || 'auto',
      red: (state.settings.proofRed || 'on') !== 'off',
      green: (state.settings.proofGreen || 'on') !== 'off',
      blue: (state.settings.proofBlue || 'on') !== 'off',
      purple: (state.settings.proofPurple || 'on') !== 'off',
      yellow: (state.settings.proofYellow || 'on') !== 'off',
    }, false);
    applyIndentSettings(
      state.settings.editorIndentStyle || 'tabs',
      parseInt(state.settings.editorIndentSize || '4', 10) || 4,
      state.settings.editorRenderWhitespace || 'all',
      false,
      (state.settings.editorIndentGuides || 'on') !== 'off',
      state.settings.editorWhitespaceInTags === 'on',
    );
    bindCommandPalette();
    bindWorkspaceWatcher();
    if (state.settings.toolbarMode && ['toolbar', 'ribbon', 'none'].includes(state.settings.toolbarMode)) {
      state.toolbarMode = state.settings.toolbarMode;
    }
    if (state.settings.projectSort) {
      state.projectSort = state.settings.projectSort;
    }
    appendLog(`Ebookbuild Studio ${state.appInfo.version} ready (${state.appInfo.goVersion}, SQLite: ${state.appInfo.dbPath})`, 'ok');

    // Hydrate non-blocking sidebar/CRM lists in background so the workspace & last active file open immediately!
    Promise.all([
      api.listProjectsFiltered(state.projectSort, state.projectQuery).then((p) => { state.recentProjects = p || []; }).catch(() => {}),
      api.listFontLicenses().then((f) => { state.fonts = f || []; }).catch(() => {}),
      api.listTasks(0).then((t) => { state.tasks = t || []; }).catch(() => {}),
    ]).then(() => {
      if (!state.project) renderWelcome();
    });

    // Auto-restore last opened project folder + last active file immediately
    let openedStartupFiles = false;
    const openStartupCLIArgs = async () => {
      try {
        const cliFiles = await api.getStartupFiles();
        if (Array.isArray(cliFiles) && cliFiles.length) {
          openedStartupFiles = true;
          for (const fp of cliFiles) {
            await openFile(fp);
          }
          toast(`Opened ${cliFiles.length} file${cliFiles.length > 1 ? 's' : ''} in Ebookbuild Studio`);
        }
      } catch (_) {}
    };

    if (state.settings.lastOpenedProject) {
      try {
        const restored = await api.openProject(state.settings.lastOpenedProject);
        if (restored) {
          initMenuBar($('menubar'), createMenuModel(buildChromeContext()));
          refreshCommandBar();
          await applyProjectState(restored);
          await openStartupCLIArgs();
          if (!openedStartupFiles) {
            const lastFile = cachedLayoutSnap?.activeTabPath || state.settings.lastActiveFile;
            if (lastFile && !state.openTabs.some((t) => t.path === lastFile)) {
              openFile(lastFile).catch(() => {});
            }
          }
          return;
        }
      } catch (_) {}
    }
    await openStartupCLIArgs();
  } catch (err) {
    appendLog(`Startup notice: ${err.message || err}`, 'err');
  }

  initMenuBar($('menubar'), createMenuModel(buildChromeContext()));
  refreshCommandBar();
  renderWelcome();
  renderSidebar();
  renderTabs();
  renderProblems();
  renderChecksums();
  updateStatusBar();
}

// --- Real-Time Workspace Watcher & Word Wrap ---
function bindWorkspaceWatcher() {
  if (window.runtime && typeof window.runtime.EventsOn === 'function') {
    let watchTimer = null;
    window.runtime.EventsOn('workspace:changed', () => {
      if (!state.project) return;
      clearTimeout(watchTimer);
      watchTimer = setTimeout(() => {
        refreshWorkspaceInBackground();
      }, 250);
    });
  }
}

async function refreshWorkspaceInBackground() {
  if (!state.project) return;
  try {
    const ps = await api.refreshProject();
    if (!ps) return;
    state.project.tree = ps.tree;
    state.project.stats = ps.stats;
    state.project.metadata = ps.metadata;
    state.project.hasMetadata = ps.hasMetadata;
    state.diagnostics = ps.diagnostics || [];

    // Silently refresh open clean (non-dirty) text tabs whose content changed on disk
    let activeChanged = false;
    for (const tab of state.openTabs) {
      if (!tab.dirty && !tab.isBinary && (!tab.kind || tab.kind === 'file')) {
        try {
          const fc = await api.readFile(tab.path);
          const normDisk = normalizeLF(fc?.content || '');
          if (fc && normDisk !== tab.savedContent) {
            tab.content = normDisk;
            tab.savedContent = normDisk;
            tab.wordCount = fc.wordCount || 0;
            if (tab.path === state.activeTabPath) activeChanged = true;
          }
        } catch (_) {}
      }
    }

    if (activeChanged) renderActiveEditor();
    await reloadCSSSymbols();
    if (state.activeView === 'explorer' || state.activeView === 'spine') renderSidebar();
    renderProblems();
    updateStatusBar();
  } catch (_) {}
}

async function reloadCSSSymbols() {
  if (!state.project) {
    state.cssSymbols = { classes: {}, ids: {}, files: [] };
    return;
  }
  try {
    state.cssSymbols = (await api.extractProjectCSSSymbols()) || { classes: {}, ids: {}, files: [] };
    const tab = getActiveTab();
    if (tab && !tab.isBinary && (!tab.kind || tab.kind === 'file')) {
      updateCodeHighlight(tab);
    }
  } catch (_) {}
}

function getIndentUnit() {
  return computeIndentUnit(state.indentStyle, state.indentSize);
}

function normalizeWhitespaceMode(val) {
  if (val === false || val === 'off' || val === 'none') return 'off';
  if (val === 'boundary') return 'boundary';
  return 'all'; // maps true / 'on' / 'all'
}

function applyIndentSettings(style, size, renderWS, persist = true, indentGuides = state.showIndentGuides, wsInTags = state.showWhitespaceInTags) {
  state.indentStyle = style === 'spaces' ? 'spaces' : 'tabs';
  state.indentSize = Number(size) === 2 ? 2 : 4;
  state.renderWhitespace = normalizeWhitespaceMode(renderWS);
  state.showIndentGuides = Boolean(indentGuides);
  state.showWhitespaceInTags = Boolean(wsInTags);
  state.settings.editorIndentStyle = state.indentStyle;
  state.settings.editorIndentSize = String(state.indentSize);
  state.settings.editorRenderWhitespace = state.renderWhitespace;
  state.settings.editorIndentGuides = state.showIndentGuides ? 'on' : 'off';
  state.settings.editorWhitespaceInTags = state.showWhitespaceInTags ? 'on' : 'off';

  document.documentElement.style.setProperty('--editor-tab-size', String(state.indentSize));
  const indEl = $('status-indent');
  if (indEl) {
    indEl.textContent = `${state.indentStyle === 'spaces' ? 'Spaces' : 'Tabs'}: ${state.indentSize}`;
  }
  const tab = getActiveTab();
  if (tab && !tab.isBinary && (!tab.kind || tab.kind === 'file')) {
    updateCodeHighlight(tab);
  }
  if (persist) {
    api.setSetting('editorIndentStyle', state.indentStyle).catch(() => {});
    api.setSetting('editorIndentSize', String(state.indentSize)).catch(() => {});
    api.setSetting('editorRenderWhitespace', state.renderWhitespace).catch(() => {});
    api.setSetting('editorIndentGuides', state.showIndentGuides ? 'on' : 'off').catch(() => {});
    api.setSetting('editorWhitespaceInTags', state.showWhitespaceInTags ? 'on' : 'off').catch(() => {});
  }
}

function applyWrapIndentMode(mode, persist = true) {
  state.wrapIndent = mode === 'hanging' ? 'hanging' : 'standard';
  state.settings.editorWrapIndent = state.wrapIndent;
  const isHanging = state.wrapIndent === 'hanging';
  const wrapEl = $('code-editor-wrap');
  if (wrapEl) wrapEl.classList.toggle('wrap-hanging', isHanging);
  const mirror = document.querySelector('.wrap-measure-mirror');
  if (mirror) mirror.classList.toggle('wrap-hanging', isHanging);
  requestAnimationFrame(() => {
    syncEditorScroll();
    const tab = getActiveTab();
    if (tab && !tab.isBinary && (!tab.kind || tab.kind === 'file')) {
      renderGutterLineNumbers(String(tab.content || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n'));
      updateActiveLineAndGutter();
    }
  });
  if (persist) {
    api.setSetting('editorWrapIndent', state.wrapIndent).catch(() => {});
  }
}

function applyWordWrap(enabled, persist = true) {
  state.wordWrap = Boolean(enabled);
  state.settings.editorWordWrap = state.wordWrap ? 'on' : 'off';
  const wrapEl = $('code-editor-wrap');
  if (wrapEl) wrapEl.classList.toggle('word-wrap', state.wordWrap);
  const statusWrap = $('status-wrap');
  if (statusWrap) statusWrap.textContent = state.wordWrap ? 'Wrap: On' : 'Wrap: Off';
  requestAnimationFrame(() => {
    syncEditorScroll();
    const tab = getActiveTab();
    if (tab && !tab.isBinary && (!tab.kind || tab.kind === 'file')) {
      renderGutterLineNumbers(String(tab.content || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n'));
      updateActiveLineAndGutter();
    }
  });
  if (persist) {
    api.setSetting('editorWordWrap', state.wordWrap ? 'on' : 'off').catch(() => {});
  }
}

function applyInlineStyleSetting(enabled, persist = true) {
  state.editorInlineStyles = Boolean(enabled);
  state.settings.editorInlineStyles = state.editorInlineStyles ? 'on' : 'off';
  const pill = $('status-inline-bi');
  if (pill) {
    pill.innerHTML = `<b>B</b>/<i>I</i>: ${state.editorInlineStyles ? 'On' : 'Off'}`;
    pill.classList.toggle('status-pill-off', !state.editorInlineStyles);
  }
  const tab = getActiveTab();
  if (tab && !tab.isBinary && (!tab.kind || tab.kind === 'file')) {
    updateCodeHighlight(tab);
  }
  if (persist) {
    api.setSetting('editorInlineStyles', state.editorInlineStyles ? 'on' : 'off').catch(() => {});
  }
}

function applyEditorDictOverlaySetting(enabled, persist = true) {
  state.editorDictOverlay = Boolean(enabled);
  state.settings.editorDictOverlay = state.editorDictOverlay ? 'on' : 'off';
  const pill = $('status-editor-dict');
  if (pill) {
    pill.textContent = `📖 Dict: ${state.editorDictOverlay ? 'On' : 'Off'}`;
    pill.classList.toggle('status-pill-off', !state.editorDictOverlay);
  }
  document.querySelectorAll('[data-act="toggle-editor-dict"]').forEach((b) => {
    b.classList.toggle('active-btn', state.editorDictOverlay);
  });
  if (persist) {
    api.setSetting('editorDictOverlay', state.editorDictOverlay ? 'on' : 'off').catch(() => {});
  }
}

function applyStatusBarSetting(visible, persist = true) {
  state.statusBarVisible = Boolean(visible);
  state.settings.statusBarVisible = state.statusBarVisible ? 'on' : 'off';
  $('statusbar')?.classList.toggle('hidden', !state.statusBarVisible);
  if (persist) {
    api.setSetting('statusBarVisible', state.statusBarVisible ? 'on' : 'off').catch(() => {});
  }
}

function detectHTMLTagLang(content) {
  if (!content) return '';
  const m = String(content).slice(0, 1200).match(/<html\b[^>]*\b(?:xml:lang|lang)\s*=\s*["']([a-zA-Z]{2,3}(?:-[a-zA-Z0-9]{2,4})?)["']/i);
  return m ? m[1] : '';
}

function getEffectiveLocaleForTab(tab) {
  if (!tab || !tab.path || (tab.kind && tab.kind !== 'file')) return state.proofingLang || 'auto';
  const norm = String(tab.path).replace(/\\/g, '/').replace(/^\.\//, '');
  if (state.fileLocales && state.fileLocales[norm]) {
    return state.fileLocales[norm];
  }
  const htmlLang = detectHTMLTagLang(tab.content);
  if (htmlLang) return htmlLang;
  return state.proofingLang || 'auto';
}

function updateFileLocalePill(tab) {
  const pill = $('status-file-locale');
  if (!pill) return;
  if (!tab || tab.isBinary || (tab.kind && tab.kind !== 'file')) {
    pill.textContent = '🌐 Auto';
    return;
  }
  const norm = String(tab.path || '').replace(/\\/g, '/').replace(/^\.\//, '');
  const override = state.fileLocales?.[norm] || '';
  const htmlLang = detectHTMLTagLang(tab.content);
  if (override) {
    pill.textContent = `🌐 ${override}`;
    pill.title = `Per-file localisation override for ${tab.name}: ${override} (click to change)`;
  } else if (htmlLang) {
    pill.textContent = `🌐 ${htmlLang} (xml)`;
    pill.title = `Detected from <html xml:lang="${htmlLang}"> in ${tab.name} (click to set per-file override)`;
  } else {
    pill.textContent = `🌐 ${state.proofingLang === 'auto' ? 'Auto' : state.proofingLang}`;
    pill.title = `Using project/global proofing locale (${state.proofingLang}) — click to set a per-file locale for ${tab.name}`;
  }
}

function patchHTMLTagLangInSource(src, lang) {
  if (typeof src !== 'string' || !lang || !/<html\b[^>]*>/i.test(src)) return src;
  return src.replace(/<html\b([^>]*)>/i, (full, attrs) => {
    let a = attrs;
    if (/\bxml:lang\s*=\s*["'][^"']*["']/i.test(a)) {
      a = a.replace(/\bxml:lang\s*=\s*["'][^"']*["']/i, `xml:lang="${lang}"`);
    } else {
      a += ` xml:lang="${lang}"`;
    }
    if (/\blang\s*=\s*["'][^"']*["']/i.test(a)) {
      a = a.replace(/\blang\s*=\s*["'][^"']*["']/i, `lang="${lang}"`);
    } else {
      a += ` lang="${lang}"`;
    }
    return `<html${a}>`;
  });
}

async function applyProjectXMLLang(langCode, updateMetadata = true) {
  const lang = String(langCode || '').trim();
  if (!lang || lang === 'auto') return null;
  if (!state.project?.path) {
    toast('Open a book project first to set xml:lang across all XHTML files');
    return null;
  }
  const res = await api.setProjectXHTMLLang(lang, updateMetadata);
  const updatedSet = new Set((res?.updatedFiles || []).map((p) => String(p).replace(/\\/g, '/')));

  // Sync EVERY open XHTML/HTML tab in memory — both clean tabs and dirty unsaved tabs!
  for (const t of state.openTabs) {
    if (!t || t.isBinary || (t.kind && t.kind !== 'file')) continue;
    const norm = String(t.path || '').replace(/\\/g, '/').replace(/^\.\//, '');
    const isHTML = /\.(?:xhtml|html|htm)$/i.test(norm);
    if (!isHTML && !updatedSet.has(norm)) continue;
    if (!t.dirty && updatedSet.has(norm)) {
      try {
        const fresh = await api.readFile(t.path);
        if (typeof fresh === 'string') {
          t.content = fresh;
          t.savedContent = fresh;
        }
      } catch (_) {}
    } else if (isHTML && typeof t.content === 'string') {
      const patched = patchHTMLTagLangInSource(t.content, lang);
      if (patched !== t.content) {
        t.content = patched;
        t.savedContent = patchHTMLTagLangInSource(t.savedContent || '', lang);
      }
    }
  }

  if (updateMetadata && state.project?.metadata) {
    state.project.metadata.language = lang;
  }

  const cur = getActiveTab();
  if (cur && !cur.isBinary && (!cur.kind || cur.kind === 'file')) {
    const ed = $('code-input');
    if (ed && ed.value !== cur.content) {
      ed.value = cur.content;
      updateCodeHighlight(cur);
    }
    updateFileLocalePill(cur);
    if (isProofableTab(cur)) runProofingForTab(cur);
  }
  renderSidebar();
  renderTabs();
  toast(res?.summary || `Set xml:lang="${lang}" across all XHTML files`);
  appendLog(res?.summary || `Set project-wide xml:lang="${lang}"`, 'ok');
  return res;
}

function showFileLocaleModal(relPath) {
  if (!relPath) {
    if (state.project?.path) {
      openProjectXMLLangModal();
      return;
    }
    toast('Open or right-click a file first to set its language');
    return;
  }
  const norm = String(relPath).replace(/\\/g, '/').replace(/^\.\//, '');
  const openTab = state.openTabs.find((t) => String(t.path || '').replace(/\\/g, '/').replace(/^\.\//, '') === norm);
  const current = state.fileLocales?.[norm] || detectHTMLTagLang(openTab?.content) || state.project?.metadata?.language || 'auto';
  const isXHTML = /\.(?:xhtml|html|htm)$/i.test(norm);
  const hasProject = Boolean(state.project?.path);
  const locales = [
    ['auto', 'Auto (Detect / Project Default)'],
    ['en-GB', 'English — UK / British (en-GB)'],
    ['en-US', 'English — US / American (en-US)'],
    ['en', 'English — Generic (en)'],
    ['eo', 'Esperanto (eo) · Full Vortaro + Agglutination'],
    ['fr', 'French — Français (fr)'],
    ['es-ES', 'Spanish — Castilian / Spain (es-ES)'],
    ['es-419', 'Spanish — Latin America (es-419)'],
    ['es', 'Spanish — General (es)'],
    ['it', 'Italian — Italiano (it)'],
    ['de', 'German — Deutsch (de)'],
    ['pt-PT', 'Portuguese — European (pt-PT)'],
    ['pt-BR', 'Portuguese — Brazilian (pt-BR)'],
    ['pt', 'Portuguese — Português (pt)'],
    ['nl', 'Dutch — Nederlands (nl)'],
    ['af', 'Afrikaans (af)'],
    ['el', 'Greek — Modern Monotonic (el)'],
    ['grc', 'Ancient / Koine Greek — Polytonic (grc)'],
    ['la', 'Latin — Lingua Latina (la)'],
    ['ja', 'Japanese — 日本語 (ja)'],
    ['ko', 'Korean — 한국어 (ko)'],
    ['zh-Hans', 'Chinese — Simplified (zh-Hans)'],
    ['zh-Hant', 'Chinese — Traditional (zh-Hant)'],
    ['ar', 'Arabic — العربية (ar · RTL)'],
    ['fa', 'Persian — فارسی (fa · RTL)'],
    ['he', 'Hebrew — עברית (he · RTL)'],
    ['yi', 'Yiddish — ייִדיש (yi · RTL)'],
    ['tr', 'Turkish — Türkçe (tr)'],
    ['nb', 'Norwegian Bokmål (nb)'],
    ['nn', 'Norwegian Nynorsk (nn)'],
    ['mt', 'Maltese — Malti (mt)'],
    ['mi', 'Te Reo Māori (mi)'],
    ['cy', 'Welsh — Cymraeg (cy)'],
    ['ga', 'Irish — Gaeilge (ga)'],
    ['gd', 'Scottish Gaelic — Gàidhlig (gd)'],
    ['pl', 'Polish — Polski (pl)'],
    ['cs', 'Czech — Čeština (cs)'],
    ['sk', 'Slovak — Slovenčina (sk)'],
    ['ru', 'Russian — Русский (ru)'],
    ['isv', 'Interslavic — Medžuslovjansky (isv)'],
  ];
  const presetMatch = locales.some(([v]) => v.toLowerCase() === current.toLowerCase());
  openModal(`
    <h3>🌐 Document &amp; Project Language (<code>xml:lang</code>)</h3>
    <p class="mini-card-sub" style="margin-bottom:10px">Set the language for <strong><code>${escapeHTML(norm)}</code></strong> alone, or automatically apply <code>&lt;html xml:lang="…" lang="…"&gt;</code> across <strong>every XHTML file in the entire project</strong> at once.</p>
    <form id="modal-file-locale-form">
      ${hasProject ? `
        <div class="field" style="display:flex;flex-direction:column;gap:6px;margin-bottom:10px;padding:8px 10px;border-radius:6px;background:var(--bg-workbench);border:1px solid var(--border)">
          <label class="check-row" style="margin:0"><input type="radio" name="localeScope" value="project" checked/> <strong>Entire Project (All XHTML files)</strong> — automatically set <code>&lt;html xml:lang="…" lang="…"&gt;</code> on every XHTML file + <code>content.opf</code> &amp; <code>metadata.json</code></label>
          <label class="check-row" style="margin:0"><input type="radio" name="localeScope" value="file"/> <strong>This file only</strong> (<code>${escapeHTML(norm)}</code>) — per-file override for mixed-language books</label>
        </div>
      ` : ''}
      <div class="field">
        <label>Language Preset</label>
        <select id="m-file-locale-sel">
          ${locales.map(([v, lbl]) => `<option value="${v}" ${current.toLowerCase() === v.toLowerCase() ? 'selected' : ''}>${escapeHTML(lbl)}</option>`).join('')}
        </select>
      </div>
      <div class="field">
        <label>BCP-47 Language Code (auto-filled or type custom)</label>
        <input type="text" id="m-file-locale-code" value="${escapeHTML(presetMatch ? current : current)}" placeholder="e.g. en-GB, en-US, eo, el, grc, fr, ja, ar"/>
      </div>
      ${isXHTML ? `<label class="check-row" id="m-file-locale-sync-row" style="margin-top:6px;${hasProject ? 'display:none' : ''}"><input type="checkbox" id="m-file-locale-sync-html" checked/> Also update <code>&lt;html xml:lang="…" lang="…"&gt;</code> in this XHTML file</label>` : ''}
      <div class="modal-actions">
        <button type="button" class="btn" id="m-cancel">Cancel</button>
        <button type="submit" class="btn btn-primary" id="m-locale-submit">${hasProject ? 'Apply to All XHTML Files' : 'Apply Locale'}</button>
      </div>
    </form>
  `);
  const selEl = $('m-file-locale-sel');
  const codeEl = $('m-file-locale-code');
  const submitBtn = $('m-locale-submit');
  const syncRow = $('m-file-locale-sync-row');
  selEl?.addEventListener('change', () => {
    if (codeEl) codeEl.value = selEl.value;
  });
  $('modal-file-locale-form')?.querySelectorAll('input[name="localeScope"]').forEach((r) => {
    r.addEventListener('change', () => {
      const isProj = r.value === 'project' && r.checked;
      if (submitBtn) submitBtn.textContent = isProj ? 'Apply to All XHTML Files' : 'Apply to This File';
      if (syncRow) syncRow.style.display = isProj ? 'none' : '';
    });
  });
  $('m-cancel')?.addEventListener('click', closeModal);
  $('modal-file-locale-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const scope = $('modal-file-locale-form')?.querySelector('input[name="localeScope"]:checked')?.value || 'file';
    const chosen = (codeEl?.value || selEl?.value || 'auto').trim();
    const syncHTML = $('m-file-locale-sync-html')?.checked;
    closeModal();
    try {
      if (scope === 'project' && hasProject) {
        if (!chosen || chosen === 'auto') {
          toast('Choose a specific language code (e.g. en-GB, en-US, eo, el) to apply across all XHTML files');
          return;
        }
        await applyProjectXMLLang(chosen, true);
        return;
      }
      if (state.project?.path) {
        state.fileLocales = await api.setFileLocale(norm, chosen);
      } else {
        if (chosen === 'auto') delete state.fileLocales[norm];
        else state.fileLocales[norm] = chosen;
      }
      if (syncHTML && isXHTML && chosen !== 'auto') {
        const targetTab = openTab || (getActiveTab()?.path === norm ? getActiveTab() : null);
        if (targetTab && typeof targetTab.content === 'string') {
          const next = patchHTMLTagLangInSource(targetTab.content, chosen);
          if (next !== targetTab.content) {
            targetTab.content = next;
            targetTab.dirty = true;
            if (getActiveTab()?.path === targetTab.path) {
              const ed = $('code-input');
              if (ed) ed.value = next;
              updateCodeHighlight(targetTab);
            }
            renderTabs();
          }
        }
      }
      renderSidebar();
      const active = getActiveTab();
      updateFileLocalePill(active);
      if (active && isProofableTab(active)) {
        runProofingForTab(active);
      }
      toast(chosen === 'auto' ? `Reset locale for ${norm} to Auto` : `Set ${norm} locale to ${chosen} (Proofing updated!)`);
    } catch (err) {
      toast(`Failed to set language: ${err}`);
    }
  });
}

function toggleScripturePane(show, initialQuery = '') {
  state.scriptureVisible = Boolean(show);
  const pane = $('scripture-pane');
  const resizer = $('scripture-resizer');
  const btn = $('btn-toggle-scripture');
  pane?.classList.toggle('hidden', !state.scriptureVisible);
  resizer?.classList.toggle('hidden', !state.scriptureVisible);
  btn?.classList.toggle('active', state.scriptureVisible);
  if (state.scriptureVisible && pane) {
    initScripturePanel(pane, {
      onClose: () => toggleScripturePane(false),
      onOpenFullTab: (q) => openWEBBibleTab(q),
      onInsertText: (txt) => {
        const ed = $('code-input');
        const tab = getActiveTab();
        if (!ed || !tab || tab.isBinary || (tab.kind && tab.kind !== 'file')) {
          navigator.clipboard?.writeText(txt).catch(() => {});
          toast('Copied verse to clipboard (open a chapter to insert directly)');
          return;
        }
        editorInsertSnippet(ed, txt);
        toast('Inserted WEB Scripture verse at cursor (Ctrl+Z to undo)');
      },
      toast,
    }).then(() => {
      if (initialQuery) openScripturePanelQuery(initialQuery);
    });
  }
}

function openScripturePanel(refOrQuery = '') {
  toggleScripturePane(true, refOrQuery);
}

function toggleMapPane(show, initialQuery = '') {
  state.mapVisible = Boolean(show);
  const pane = $('map-pane');
  const resizer = $('map-resizer');
  const btn = $('btn-toggle-map');
  pane?.classList.toggle('hidden', !state.mapVisible);
  resizer?.classList.toggle('hidden', !state.mapVisible);
  btn?.classList.toggle('active', state.mapVisible);
  if (state.mapVisible && pane) {
    initMapPanel(pane, {
      onClose: () => toggleMapPane(false),
      getActiveEditorContent: () => {
        const tab = getActiveTab();
        if (!tab || tab.isBinary || (tab.kind && tab.kind !== 'file')) return { path: '', content: '' };
        return { path: tab.path || '', content: tab.content || '' };
      },
      onJumpToLine: (lineNum) => {
        if (lineNum > 0) jumpToEditorLine(lineNum);
      },
      onInsertText: (txt) => {
        const ed = $('code-input');
        const tab = getActiveTab();
        if (!ed || !tab || tab.isBinary || (tab.kind && tab.kind !== 'file')) {
          navigator.clipboard?.writeText(txt).catch(() => {});
          toast('Copied coordinates comment to clipboard (open a chapter to insert directly)');
          return;
        }
        editorInsertSnippet(ed, txt);
        toast('Inserted geo-coordinates comment at cursor (Ctrl+Z to undo)');
        setTimeout(() => refreshMapPanelFromEditor(false), 120);
      },
      toast,
    });
    if (initialQuery) openMapPanelQuery(initialQuery);
  }
}

function openMapPanel(query = '') {
  toggleMapPane(true, query);
}

function toggleSourcesPane(show) {
  state.sourcesVisible = Boolean(show);
  const pane = $('sources-pane');
  const resizer = $('sources-resizer');
  const btn = $('btn-toggle-sources');
  pane?.classList.toggle('hidden', !state.sourcesVisible);
  resizer?.classList.toggle('hidden', !state.sourcesVisible);
  btn?.classList.toggle('active', state.sourcesVisible);
  if (state.sourcesVisible && pane) {
    initSourcesPanel(pane, {
      onClose: () => toggleSourcesPane(false),
      getActiveFileName: () => {
        const tab = getActiveTab();
        return tab && !tab.isBinary && (!tab.kind || tab.kind === 'file') ? tab.name : '';
      },
      getNextCitationNumber: () => {
        const tab = getActiveTab();
        const txt = tab?.content || '';
        const nums = Array.from(txt.matchAll(/id=["']cit-(\d+)["']/g)).map((m) => parseInt(m[1], 10) || 0);
        return (nums.length ? Math.max(...nums) : 0) + 1;
      },
      onInsertText: (txt) => {
        const ed = $('code-input');
        const tab = getActiveTab();
        if (!ed || !tab || tab.isBinary || (tab.kind && tab.kind !== 'file')) {
          navigator.clipboard?.writeText(txt).catch(() => {});
          toast('Copied citation to clipboard (open a chapter to insert directly)');
          return;
        }
        editorInsertSnippet(ed, txt);
        toast('Inserted citation at cursor (Ctrl+Z to undo)');
      },
      onOpenFile: (relPath) => openFile(relPath),
      onRefreshTree: () => refreshProjectFromDisk(),
      toast,
    });
  }
}

function applyStickyScrollSetting(enabled, persist = true) {
  state.stickyScroll = Boolean(enabled);
  state.settings.editorStickyScroll = state.stickyScroll ? 'on' : 'off';
  updateStickyScopeBar();
  if (persist) {
    api.setSetting('editorStickyScroll', state.stickyScroll ? 'on' : 'off').catch(() => {});
  }
}

function applyTabTruncationSettings(truncate, maxWidth = state.tabMaxWidth, persist = true) {
  state.truncateTabs = Boolean(truncate);
  state.tabMaxWidth = Math.max(96, Math.min(320, parseInt(maxWidth, 10) || 168));
  state.settings.editorTruncateTabs = state.truncateTabs ? 'on' : 'off';
  state.settings.editorTabMaxWidth = String(state.tabMaxWidth);
  renderTabs();
  if (persist) {
    api.setSetting('editorTruncateTabs', state.settings.editorTruncateTabs).catch(() => {});
    api.setSetting('editorTabMaxWidth', state.settings.editorTabMaxWidth).catch(() => {});
  }
}

// --- MS Word-Style 4-Colour Wavy Spelling & Grammar Proofing (EN, FR, ES, IT, DE, EO, Koine Greek) ---
let proofTimer = null;
let proofSeq = 0;

function isProofableTab(tab) {
  if (!tab || tab.isBinary || (tab.kind && tab.kind !== 'file')) return false;
  const ext = (tab.ext || '').toLowerCase();
  return ['.xhtml', '.html', '.htm', '.xml', '.docbook', '.md', '.markdown', '.txt', '.tex', '.latex', '.rtf'].includes(ext);
}

function updateProofingStatusPill(tab) {
  const pill = $('status-proofing');
  if (!pill) return;
  if (!state.proofingEnabled) {
    pill.textContent = 'ABC Off';
    pill.classList.add('status-pill-off');
    return;
  }
  pill.classList.remove('status-pill-off');
  const rep = tab?._proofReport;
  if (!rep || !isProofableTab(tab)) {
    pill.textContent = 'ABC ✓';
    return;
  }
  const total = (rep.issues || []).length;
  if (total === 0) {
    pill.textContent = `ABC ✓ (${rep.detectedLanguage || state.proofingLang})`;
  } else {
    pill.textContent = `ABC ${total} · ${rep.detectedLanguage || state.proofingLang}`;
    pill.title = `Spelling (Red): ${rep.spellingCount} · Grammar (Green): ${rep.grammarCount} · Style (Blue): ${rep.styleCount} · Smart (Purple): ${rep.smartCount} — Click or press F7 to review`;
  }
}

function applyProofingSettings(cfg, persist = true) {
  if (cfg.enabled !== undefined) state.proofingEnabled = Boolean(cfg.enabled);
  if (cfg.lang !== undefined) state.proofingLang = cfg.lang || 'auto';
  if (cfg.red !== undefined) state.proofRed = Boolean(cfg.red);
  if (cfg.green !== undefined) state.proofGreen = Boolean(cfg.green);
  if (cfg.blue !== undefined) state.proofBlue = Boolean(cfg.blue);
  if (cfg.purple !== undefined) state.proofPurple = Boolean(cfg.purple);
  if (cfg.yellow !== undefined) state.proofYellow = Boolean(cfg.yellow);

  state.settings.editorProofing = state.proofingEnabled ? 'on' : 'off';
  state.settings.editorProofingLang = state.proofingLang;
  state.settings.proofRed = state.proofRed ? 'on' : 'off';
  state.settings.proofGreen = state.proofGreen ? 'on' : 'off';
  state.settings.proofBlue = state.proofBlue ? 'on' : 'off';
  state.settings.proofPurple = state.proofPurple ? 'on' : 'off';
  state.settings.proofYellow = state.proofYellow ? 'on' : 'off';

  const tab = getActiveTab();
  if (!state.proofingEnabled) {
    if (tab) tab._proofReport = null;
    hideProofingPopup(true);
    if (tab && !tab.isBinary && (!tab.kind || tab.kind === 'file')) updateCodeHighlight(tab);
    updateProofingStatusPill(tab);
  } else if (isProofableTab(tab)) {
    runProofingForTab(tab);
  } else {
    updateProofingStatusPill(tab);
  }

  if (persist) {
    api.setSetting('editorProofing', state.settings.editorProofing).catch(() => {});
    api.setSetting('editorProofingLang', state.proofingLang).catch(() => {});
    api.setSetting('proofRed', state.settings.proofRed).catch(() => {});
    api.setSetting('proofGreen', state.settings.proofGreen).catch(() => {});
    api.setSetting('proofBlue', state.settings.proofBlue).catch(() => {});
    api.setSetting('proofPurple', state.settings.proofPurple).catch(() => {});
    api.setSetting('proofYellow', state.settings.proofYellow).catch(() => {});
  }
}

async function runProofingForTab(tab) {
  if (!state.proofingEnabled || !isProofableTab(tab)) {
    if (tab) tab._proofReport = null;
    updateProofingStatusPill(tab);
    return;
  }
  const mySeq = ++proofSeq;
  const targetPath = tab.path;
  const effectiveLang = getEffectiveLocaleForTab(tab);
  updateFileLocalePill(tab);
  // Normalize CRLF -> LF to match <textarea>.value 1-to-1 (prevents +1/line offset drift on Windows CRLF files!)
  const normContent = String(tab.content || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  try {
    const rep = await api.proofDocument(
      normContent,
      effectiveLang,
      tab.ext || '.xhtml',
      state.proofRed,
      state.proofGreen,
      state.proofBlue,
      state.proofPurple,
      state.proofYellow,
      state.proofIgnored,
    );
    if (mySeq !== proofSeq) return;
    const cur = getActiveTab();
    if (!cur || cur.path !== targetPath) return;
    cur._proofReport = rep;
    updateCodeHighlight(cur);
    updateProofingStatusPill(cur);
  } catch (_) {}
}

function scheduleProofingForTab(tab, delay = 420) {
  if (proofTimer) clearTimeout(proofTimer);
  if (!state.proofingEnabled || !isProofableTab(tab)) return;
  proofTimer = setTimeout(() => runProofingForTab(tab), delay);
}

function shiftProofingIssuesForEdit(tab, editStart, editEnd, insertedText) {
  const rep = tab?._proofReport;
  if (!rep || !Array.isArray(rep.issues) || !rep.issues.length) return;
  const oldLen = Math.max(0, editEnd - editStart);
  const newLen = String(insertedText || '').length;
  const delta = newLen - oldLen;
  const next = [];
  for (let i = 0; i < rep.issues.length; i++) {
    const it = rep.issues[i];
    if (!it) continue;
    // Drop any issue overlapping the edited range so replaced/typed words never linger with stale underlines!
    if (it.end > editStart && it.start < editEnd) continue;
    if (editStart === editEnd && it.start <= editStart && it.end >= editStart) continue;
    if (it.start >= editEnd) {
      next.push({ ...it, start: it.start + delta, end: it.end + delta });
    } else {
      next.push(it);
    }
  }
  rep.issues = next;
}

function shiftProofingIssuesByTextDiff(tab, oldText, newText) {
  const rep = tab?._proofReport;
  if (!rep || !Array.isArray(rep.issues) || !rep.issues.length) return;
  const a = String(oldText || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const b = String(newText || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  if (a === b) return;
  let prefix = 0;
  const minLen = Math.min(a.length, b.length);
  while (prefix < minLen && a.charCodeAt(prefix) === b.charCodeAt(prefix)) prefix++;
  let suffix = 0;
  const maxSuffix = minLen - prefix;
  while (suffix < maxSuffix && a.charCodeAt(a.length - 1 - suffix) === b.charCodeAt(b.length - 1 - suffix)) suffix++;
  shiftProofingIssuesForEdit(tab, prefix, a.length - suffix, b.slice(prefix, b.length - suffix));
}

function removeProofingWordFromReport(tab, word) {
  const rep = tab?._proofReport;
  const target = String(word || '').trim().toLowerCase();
  if (!rep || !Array.isArray(rep.issues) || !target) return;
  rep.issues = rep.issues.filter((it) => String(it?.text || '').trim().toLowerCase() !== target);
  updateCodeHighlight(tab);
  updateProofingStatusPill(tab);
}

function applyProofingReplacement(issue, repl) {
  const editor = $('code-input');
  const tab = getActiveTab();
  if (!editor || !tab || !issue) return;
  const val = editor.value || '';
  let start = Number(issue.start) || 0;
  let end = Number(issue.end) || 0;
  const expected = String(issue.text || '');
  // Defensive verification: ensure we ONLY ever replace the exact target word/span!
  if (expected && val.slice(start, end) !== expected) {
    const winStart = Math.max(0, start - 120);
    const winEnd = Math.min(val.length, end + 120);
    const windowStr = val.slice(winStart, winEnd);
    let bestIdx = -1;
    let bestDist = Infinity;
    let searchFrom = 0;
    while (true) {
      const idx = windowStr.indexOf(expected, searchFrom);
      if (idx < 0) break;
      const absIdx = winStart + idx;
      const dist = Math.abs(absIdx - start);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = absIdx;
      }
      searchFrom = idx + 1;
    }
    if (bestIdx >= 0) {
      start = bestIdx;
      end = bestIdx + expected.length;
    } else {
      runProofingForTab(tab);
      toast(`Text moved since last check — refreshed proofing for “${expected}”`);
      return;
    }
  }
  const replStr = String(repl ?? '');
  const caretPos = start + replStr.length;
  // Collapse caret cleanly at end of replacement (not leaving word selected!) and avoid double-dispatching input
  const firedInput = replaceTextareaRange(editor, start, end, replStr, caretPos, caretPos, { preserveScroll: true });
  if (!firedInput) {
    editor.dispatchEvent(new Event('input'));
  }
  scheduleProofingForTab(tab, 120);
  toast(`Replaced “${issue.text}” → “${replStr}” (Ctrl+Z to undo)`);
}

async function addProofWordToProjectDict(word) {
  const clean = String(word || '').trim();
  if (!clean) return;
  if (!state.project?.path) {
    return addProofWordToCustomDict(clean);
  }
  try {
    await api.saveProjectWord(state.project.path, clean, 'term', 'Added from Spelling & Grammar Proofing');
    toast(`Added “${clean}” to Project Dictionary`);
    const tab = getActiveTab();
    if (tab) {
      removeProofingWordFromReport(tab, clean);
      runProofingForTab(tab);
    }
  } catch (err) {
    toast(`Could not add word: ${err}`);
  }
}

async function addProofWordToCustomDict(word) {
  const clean = String(word || '').trim();
  if (!clean) return;
  try {
    await api.saveCustomWord(clean, 'term', 'Added from Spelling & Grammar Proofing');
    toast(`Added “${clean}” to Studio Custom Dictionary`);
    const tab = getActiveTab();
    if (tab) {
      removeProofingWordFromReport(tab, clean);
      runProofingForTab(tab);
    }
  } catch (err) {
    toast(`Could not add word: ${err}`);
  }
}

function ignoreProofWord(word) {
  const lw = String(word || '').trim().toLowerCase();
  if (!lw) return;
  if (!state.proofIgnored.includes(lw)) state.proofIgnored.push(lw);
  const tab = getActiveTab();
  if (tab) {
    removeProofingWordFromReport(tab, lw);
    runProofingForTab(tab);
  }
  toast(`Ignored “${word}” for this session`);
}

function openWEBBibleTab(initialQuery = 'Judges 5:25') {
  openDictionariesTab();
  const t = state.openTabs.find((x) => x.kind === 'esperanto');
  if (t) {
    t.dictState = {
      ...(t.dictState || {}),
      sub: 'web-bible',
      webQuery: initialQuery || '',
      webTestament: 'ALL',
      loaded: false,
    };
    renderActiveEditor();
  }
}

async function triggerProofingReviewModal() {
  const tab = getActiveTab();
  if (!isProofableTab(tab)) {
    toast('Open an XHTML, HTML, Markdown, or text file to run Spelling & Grammar Review (F7)');
    return;
  }
  if (!state.proofingEnabled) {
    applyProofingSettings({ enabled: true }, true);
  }
  await runProofingForTab(tab);
  openProofingModal({
    tabName: tab.name,
    report: tab._proofReport || { detectedLanguage: state.proofingLang, issues: [] },
    isMarkup: /\.(?:xhtml|html|htm|xml)$/i.test(tab.ext || tab.name || ''),
    getText: () => $('code-input')?.value || tab.content || '',
    onRefreshReport: async () => {
      const cur = getActiveTab();
      if (!cur) return { detectedLanguage: state.proofingLang, issues: [] };
      await runProofingForTab(cur);
      return cur._proofReport || { detectedLanguage: state.proofingLang, issues: [] };
    },
    onJump: (issue, opts = {}) => {
      const ed = $('code-input');
      if (!ed || !issue) return;
      jumpToEditorLine(issue.line);
      setTimeout(() => {
        if (!opts.keepModal) ed.focus();
        try { ed.setSelectionRange(issue.start, issue.end); } catch (_) {}
      }, 30);
    },
    onReplace: (issue, repl) => {
      applyProofingReplacement(issue, repl);
    },
    onReplaceAll: (issue, repl) => {
      const ed = $('code-input');
      const cur = getActiveTab();
      if (!ed || !cur || !issue?.text) return;
      const needle = String(issue.text);
      const replStr = String(repl ?? '');
      const src = ed.value || '';
      const esc = needle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const isWord = /^[A-Za-zÀ-ÖØ-öø-ÿ’'-]+$/.test(needle);
      const re = new RegExp(isWord ? `(?<![\\p{L}\\p{N}_])${esc}(?![\\p{L}\\p{N}_])` : esc, 'gu');
      let count = 0;
      const next = src.replace(re, () => { count++; return replStr; });
      if (count > 0 && next !== src) {
        const fired = replaceTextareaRange(ed, 0, src.length, next, ed.selectionStart || 0, ed.selectionStart || 0, { preserveScroll: true });
        if (!fired) ed.dispatchEvent(new Event('input', { bubbles: true }));
        toast(`Changed all ${count} occurrence(s) of “${needle}” → “${replStr}” (Ctrl+Z to undo)`);
      } else {
        applyProofingReplacement(issue, replStr);
      }
    },
    onWrapLang: wrapProofIssueWithLang,
    onAddProjectWord: addProofWordToProjectDict,
    onAddCustomWord: addProofWordToCustomDict,
    onIgnore: ignoreProofWord,
  });
}

async function openProjectXMLLangModal() {
  if (!state.project?.path) {
    toast('Open a book project first to set xml:lang across all XHTML files');
    return;
  }
  const active = getActiveTab();
  const guessed = detectHTMLLangFromContent(active?.content || '') || state.project?.language || 'en-GB';
  const presets = [
    ['en-GB', 'English (United Kingdom) — en-GB'],
    ['en-US', 'English (United States) — en-US'],
    ['en', 'English (Generic) — en'],
    ['eo', 'Esperanto — eo'],
    ['fr', 'French (Français) — fr'],
    ['de', 'German (Deutsch) — de'],
    ['es', 'Spanish (Español) — es'],
    ['it', 'Italian (Italiano) — it'],
    ['pt', 'Portuguese (Português) — pt'],
    ['nl', 'Dutch (Nederlands) — nl'],
    ['af', 'Afrikaans — af'],
    ['el', 'Greek (Modern Monotonic) — el'],
    ['grc', 'Ancient / Koine Greek (Polytonic) — grc'],
    ['la', 'Latin — la'],
    ['ja', 'Japanese (日本語) — ja'],
    ['ko', 'Korean (한국어) — ko'],
    ['zh-Hans', 'Chinese (Simplified) — zh-Hans'],
    ['zh-Hant', 'Chinese (Traditional) — zh-Hant'],
    ['ar', 'Arabic (العربية) — ar'],
    ['fa', 'Persian (فارسی) — fa'],
    ['he', 'Hebrew (עברית) — he'],
    ['yi', 'Yiddish (ייִדיש) — yi'],
    ['tr', 'Turkish (Türkçe) — tr'],
    ['nb', 'Norwegian Bokmål — nb'],
    ['nn', 'Norwegian Nynorsk — nn'],
    ['mt', 'Maltese (Malti) — mt'],
    ['mi', 'Te Reo Māori — mi'],
    ['cy', 'Welsh (Cymraeg) — cy'],
    ['ga', 'Irish (Gaeilge) — ga'],
    ['gd', 'Scottish Gaelic (Gàidhlig) — gd'],
    ['pl', 'Polish (Polski) — pl'],
    ['cs', 'Czech (Čeština) — cs'],
    ['ru', 'Russian (Русский) — ru'],
  ];
  openModal(`
    <h3>🌐 Set Project-Wide <code>xml:lang</code> for All XHTML Files</h3>
    <p class="mini-card-sub" style="margin-bottom:10px">Updates <code>&lt;html xml:lang="…" lang="…"&gt;</code> across <strong>every <code>.xhtml</code> / <code>.html</code> file</strong> in <code>${escapeHTML(state.project.name || state.project.path)}</code> in one click.</p>
    <form id="modal-proj-xmllang-form">
      <div class="field">
        <label>Preset Language</label>
        <select id="m-proj-lang-preset">
          ${presets.map(([code, lbl]) => `<option value="${code}" ${guessed.toLowerCase() === code.toLowerCase() ? 'selected' : ''}>${escapeHTML(lbl)}</option>`).join('')}
        </select>
      </div>
      <div class="field">
        <label>Or Enter Any BCP 47 / ISO 639 Language Tag</label>
        <input type="text" id="m-proj-lang-code" value="${escapeHTML(guessed)}" placeholder="e.g. en-GB, en-US, eo, el, grc, fr, ja, ar" required />
      </div>
      <label class="check-row" style="margin-top:8px">
        <input type="checkbox" id="m-proj-lang-meta" checked />
        Also update <code>&lt;dc:language&gt;</code> in <code>content.opf</code> and <code>"language"</code> in <code>metadata.json</code>
      </label>
      <div class="modal-actions">
        <button type="button" class="btn" id="m-cancel">Cancel</button>
        <button type="submit" class="btn btn-primary">Apply to All XHTML Files</button>
      </div>
    </form>
  `);
  const presetEl = $('m-proj-lang-preset');
  const codeEl = $('m-proj-lang-code');
  presetEl?.addEventListener('change', () => {
    if (codeEl) codeEl.value = presetEl.value;
  });
  $('m-cancel')?.addEventListener('click', closeModal);
  $('modal-proj-xmllang-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const lang = (codeEl?.value || '').trim();
    const updateMeta = Boolean($('m-proj-lang-meta')?.checked);
    if (!lang) return;
    closeModal();
    try {
      await applyProjectXMLLang(lang, updateMeta);
    } catch (err) {
      toast(`Set project xml:lang failed: ${err}`);
    }
  });
}

function recordRecentFile(tab, line = 0) {
  if (!tab || !tab.path || (tab.kind && tab.kind !== 'file')) return;
  const idx = state.recentFiles.findIndex((r) => r.path === tab.path);
  const prevLine = idx >= 0 ? state.recentFiles[idx].line : 1;
  if (idx >= 0) state.recentFiles.splice(idx, 1);
  state.recentFiles.unshift({
    path: tab.path,
    name: tab.name || tab.path.split('/').pop(),
    line: line || prevLine || 1,
  });
  if (state.recentFiles.length > 30) state.recentFiles.length = 30;
}

function updateStickyScopeBar() {
  const bar = $('sticky-scope-bar');
  if (!bar) return;
  const tab = getActiveTab();
  const input = $('code-input');
  if (!state.stickyScroll || !tab || tab.isBinary || (tab.kind && tab.kind !== 'file') || !input) {
    bar.classList.add('hidden');
    return;
  }
  const { lineHeight, padTop } = getEditorMetrics();
  const topLine = Math.max(1, Math.floor(Math.max(0, input.scrollTop - padTop) / Math.max(12, lineHeight)) + 1);
  if (topLine <= 1) {
    bar.classList.add('hidden');
    return;
  }
  const trail = computeStickyScope(tab.content, tab.ext, topLine);
  if (!trail.length) {
    bar.classList.add('hidden');
    return;
  }
  bar.classList.remove('hidden');
  bar.innerHTML = trail.map((t, i) => `
    ${i > 0 ? '<span class="sticky-sep">›</span>' : ''}
    <button type="button" class="sticky-chip" data-line="${t.line}" title="Jump to Ln ${t.line}">${escapeHTML(t.label)} <span class="sticky-ln">:${t.line}</span></button>
  `).join('');
  bar.querySelectorAll('.sticky-chip').forEach((btn) => {
    btn.addEventListener('click', () => jumpToEditorLine(Number(btn.dataset.line) || 1));
  });
}

let lightbulbTimer = null;
function scheduleLightbulbRefresh() {
  if (lightbulbTimer) clearTimeout(lightbulbTimer);
  lightbulbTimer = setTimeout(updateEditorLightbulb, 130);
}

function getIntentionContext() {
  const input = $('code-input');
  const tab = getActiveTab();
  return {
    input,
    tab,
    cssSymbols: state.cssSymbols,
    inlineStylesEnabled: state.editorInlineStyles,
    onJumpCSS: (file, line) => openFile(file, line),
    onCreateCSSStub: async (kind, name) => {
      if (!state.project) { toast('Open a project first'); return; }
      const targetFile = (state.cssSymbols?.files && state.cssSymbols.files[0]) || findFirstCSSPath(state.project.tree);
      if (!targetFile) { toast('No .css stylesheet found in project'); return; }
      await openFile(targetFile);
      const cssTab = getActiveTab();
      if (!cssTab || cssTab.isBinary) return;
      const prefix = kind === 'id' ? '#' : '.';
      const stub = `\n\n${prefix}${name} {\n\t\n}\n`;
      const newLine = cssTab.content.split('\n').length + 2;
      const ed = $('code-input');
      replaceTextareaRange(ed, ed.value.length, ed.value.length, stub);
      ed.dispatchEvent(new Event('input'));
      await saveActiveTab();
      await reloadCSSSymbols();
      jumpToEditorLine(newLine);
      toast(`Created ${prefix}${name} in ${targetFile} (Ln ${newLine})`);
    },
    onExtractChapter: async (selText, s, e) => {
      if (!state.project) { toast('Open a project folder first to extract a chapter'); return; }
      const rawName = window.prompt('New XHTML chapter path (relative to project):', 'OEBPS/extracted-chapter.xhtml');
      if (!rawName || !rawName.trim()) return;
      const rel = rawName.trim().endsWith('.xhtml') ? rawName.trim() : `${rawName.trim()}.xhtml`;
      const title = rel.split('/').pop().replace(/\.xhtml$/i, '').replace(/[-_]+/g, ' ');
      const projLang = state.project?.metadata?.language || detectHTMLTagLang(tab?.content) || 'en';
      const xhtml = `<?xml version="1.0" encoding="utf-8"?>\n<!DOCTYPE html>\n<html xmlns="http://www.w3.org/1999/xhtml" xml:lang="${projLang}" lang="${projLang}">\n<head>\n\t<title>${title}</title>\n\t<link rel="stylesheet" type="text/css" href="styles/zstylesheet.css" />\n</head>\n<body>\n\t<h1>${title}</h1>\n\t${selText}\n</body>\n</html>\n`;
      try {
        await api.saveFile(rel, xhtml);
        const refreshed = await api.refreshProject();
        state.project = refreshed;
        renderSidebar();
        const ed = $('code-input');
        replaceTextareaRange(ed, s, e, `<!-- Extracted to ${rel} -->`);
        ed.dispatchEvent(new Event('input'));
        await openFile(rel);
        toast(`Extracted selection to ${rel}`);
      } catch (err) {
        toast(`Extract failed: ${err}`);
      }
    },
    onToggleInlineStyles: () => {
      applyInlineStyleSetting(!state.editorInlineStyles, true);
      toast(`Editor <b>/<strong>/<i>/<em> styling ${state.editorInlineStyles ? 'enabled' : 'disabled'}`);
    },
    onDropSnapshot: () => handlePutLocalHistoryLabel(),
  };
}

function updateEditorLightbulb() {
  const bulb = $('editor-lightbulb');
  const input = $('code-input');
  const tab = getActiveTab();
  if (!bulb || !input || !tab || tab.isBinary || (tab.kind && tab.kind !== 'file')) {
    bulb?.classList.add('hidden');
    return;
  }
  const acts = computeIntentionActions(getIntentionContext());
  // Only show the floating lightbulb if there is a contextual (non-generic) intention for this line/cursor
  const hasContextual = acts.some((a) => !a.title.startsWith('Local History:') && !a.title.includes('Inline Bold/Italic'));
  if (!hasContextual || state.wordWrap) {
    bulb.classList.add('hidden');
    return;
  }
  const { lineHeight, padTop } = getEditorMetrics();
  const topPx = padTop + (Math.max(1, state.activeLine) - 1) * lineHeight - input.scrollTop;
  if (topPx < 0 || topPx > input.clientHeight - 18) {
    bulb.classList.add('hidden');
    return;
  }
  bulb.style.top = `${Math.max(4, topPx)}px`;
  bulb.title = `💡 ${acts[0].title} (${acts.length} Intention Action${acts.length === 1 ? '' : 's'} — Alt+Enter)`;
  bulb.classList.remove('hidden');
}

function triggerIntentionActions() {
  const input = $('code-input');
  const tab = getActiveTab();
  if (!input || !tab || tab.isBinary || (tab.kind && tab.kind !== 'file')) {
    toast('Open a text file to use Intention Actions (Alt+Enter)');
    return;
  }
  const actions = computeIntentionActions(getIntentionContext());
  if (!actions.length) {
    toast('No intention actions available here');
    return;
  }
  const r = input.getBoundingClientRect();
  const { lineHeight, padTop } = getEditorMetrics();
  const lineTop = r.top + padTop + (Math.max(1, state.activeLine) - 1) * lineHeight - input.scrollTop;
  showIntentionMenu({
    actions,
    anchorRect: {
      left: r.left + 44,
      top: Math.max(r.top + 24, Math.min(r.bottom - 60, lineTop + lineHeight + 4)),
    },
  });
}

async function handlePutLocalHistoryLabel() {
  const tab = getActiveTab();
  if (!tab || tab.isBinary || (tab.kind && tab.kind !== 'file')) {
    toast('Open a text file first');
    return;
  }
  const lbl = window.prompt('Local History Label name (e.g. "Before Chapter 4 Rewrite"):', 'Milestone');
  if (!lbl || !lbl.trim()) return;
  try {
    await api.createManualFileSnapshot(tab.path, lbl.trim(), tab.content);
    toast(`Saved Local History label "${lbl.trim()}" for ${tab.name}`);
  } catch (err) {
    toast(`Snapshot failed: ${err}`);
  }
}

function triggerOpenLocalHistory() {
  const tab = getActiveTab();
  openLocalHistoryModal({
    tab,
    api,
    toast,
    onRestore: (content, label) => {
      const ed = $('code-input');
      if (!ed) return;
      replaceTextareaRange(ed, 0, ed.value.length, content, 0, 0);
      ed.dispatchEvent(new Event('input'));
      toast(`Restored "${label}" into ${tab.name} (Ctrl+Z to undo, Ctrl+S to save)`);
    },
  });
}

function triggerSearchEverywhere() {
  const files = state.project ? flattenProjectFiles(state.project.tree) : [];
  openSearchEverywhere({
    files,
    openTabs: state.openTabs,
    cssSymbols: state.cssSymbols,
    commands: buildCommandPaletteCommands(),
    helpSections: HELP_SECTIONS,
    onOpenFile: (path, line) => openFile(path, line || 0),
    onOpenHelp: (sectionId) => openHelpCenterTab(sectionId),
  });
}

function triggerRecentFiles() {
  openRecentFilesPopup({
    recentFiles: state.recentFiles,
    openTabs: state.openTabs,
    activePath: state.activeTabPath,
    onSelect: (path, line) => openFile(path, line || 0),
  });
}

function triggerFileStructure() {
  const tab = getActiveTab();
  if (!tab || tab.isBinary || (tab.kind && tab.kind !== 'file')) {
    toast('Open a chapter, Markdown, or CSS file to inspect File Structure (Ctrl+F12)');
    return;
  }
  openFileStructurePopup({ tab, onJump: (ln) => jumpToEditorLine(ln) });
}

function triggerClipboardHistory() {
  openClipboardHistoryPopup({
    toast,
    onPaste: (snippet) => {
      const ed = $('code-input');
      if (!ed || ed.closest('.hidden')) {
        navigator.clipboard?.writeText(snippet).catch(() => {});
        toast('Copied snippet to system clipboard');
        return;
      }
      const s = ed.selectionStart || 0;
      const e = ed.selectionEnd || 0;
      replaceTextareaRange(ed, s, e, snippet, s + snippet.length, s + snippet.length);
      ed.dispatchEvent(new Event('input'));
      toast('Pasted from Clipboard History');
    },
  });
}

// --- Logging & Toasts ---
function appendLog(msg, kind = '') {
  const ts = new Date().toLocaleTimeString();
  state.outputLogs.push({ ts, msg, kind });
  const el = $('panel-output');
  const div = document.createElement('div');
  div.className = `log-line ${kind ? 'log-' + kind : ''}`;
  div.textContent = `[${ts}] ${msg}`;
  el.appendChild(div);
  el.scrollTop = el.scrollHeight;
}

function toast(message) {
  const host = $('toast-host');
  if (!host) return;
  while (host.children.length >= 3) {
    host.firstElementChild?.remove();
  }
  const t = document.createElement('div');
  t.className = 'toast';
  t.textContent = message;
  host.appendChild(t);
  setTimeout(() => t.remove(), 3000);
}

// --- Project Loading (Safe Dirty-Tab Guard, Instant Visual Feedback & Fast Non-Blocking Hydration) ---
let _projectSwitching = false;
function setProjectSwitchBanner(label = '') {
  let el = document.getElementById('proj-switch-banner');
  if (!label) {
    if (el) el.remove();
    return;
  }
  if (!el) {
    el = document.createElement('div');
    el.id = 'proj-switch-banner';
    el.style.cssText = 'position:fixed;top:40px;right:16px;z-index:9900;background:var(--accent);color:#fff;padding:7px 13px;border-radius:7px;font-size:12px;font-weight:600;box-shadow:0 6px 20px rgba(0,0,0,0.4);display:flex;align-items:center;gap:8px;pointer-events:none';
    document.body.appendChild(el);
  }
  el.textContent = `⏳ ${label}`;
}

async function switchToProjectPath(dirPath) {
  if (!dirPath || _projectSwitching) return;
  if (state.project && state.project.path === dirPath) return;
  const dirtyTabs = state.openTabs.filter((t) => t.dirty);
  if (dirtyTabs.length) {
    const ok = window.confirm(`You have ${dirtyTabs.length} unsaved file(s). Switch project folder and discard unsaved edits?`);
    if (!ok) return;
  }
  const shortName = String(dirPath).split(/[\\/]/).filter(Boolean).pop() || dirPath;
  _projectSwitching = true;
  setProjectSwitchBanner(`Switching project to “${shortName}”…`);
  const stProj = $('status-project');
  if (stProj) stProj.textContent = `⏳ Loading ${shortName}…`;
  // Let browser paint the loading indicator on frame 0 before Go IPC starts!
  await new Promise((r) => requestAnimationFrame(r));
  try {
    const ps = await api.openProject(dirPath);
    if (ps) {
      await applyProjectState(ps);
      if (state.sourcesVisible) refreshSourcesPanel();
    }
  } catch (err) {
    toast(`Could not open project: ${err}`);
  } finally {
    _projectSwitching = false;
    setProjectSwitchBanner('');
  }
}

async function applyProjectState(projState) {
  if (!projState) return;
  state.project = projState;
  state.diagnostics = projState.diagnostics || [];
  state.openTabs = [];
  state.tabGroups = [];
  state.activeTabPath = null;
  state.lastCodeTabPath = null;
  state.searchResults = [];
  state.findMatches = [];
  state.findIndex = -1;
  state.expandedDirs = new Set(['OEBPS', 'META-INF', 'OEBPS/styles']);

  updateTitlePill();
  $('statusbar').classList.add('project-open');

  // Immediately clear stale editor & preview buffers and render the new project tree so switching feels instantaneous!
  const codeInp = $('code-input');
  const codeHl = $('code-highlight');
  const prevFr = $('preview-frame');
  if (codeInp) codeInp.value = '';
  if (codeHl) codeHl.innerHTML = '';
  if (prevFr) prevFr.srcdoc = '';

  renderSidebar();
  renderProblems();
  renderTabs();
  updateStatusBar();

  // Open the first chapter right away while hydrating secondary metadata in parallel background!
  const firstChapter = findFirstEditableFile(projState.tree);
  const bgHydrate = Promise.all([
    api.listProjectsFiltered(state.projectSort, state.projectQuery).then((v) => { state.recentProjects = v || []; }).catch(() => {}),
    api.listBuildHistory().then((v) => { state.buildHistory = v || []; }).catch(() => {}),
    api.listTasks(projState.project?.id || 0).then((v) => { state.tasks = v || []; }).catch(() => {}),
    api.listProjectFileLocales().then((v) => { state.fileLocales = v || {}; }).catch(() => {}),
    reloadCSSSymbols().catch(() => {}),
  ]).then(() => {
    if (state.project?.path === projState.path) {
      renderSidebar();
      updateStatusBar();
    }
  });

  if (firstChapter) {
    await openFile(firstChapter);
  } else {
    renderActiveEditor();
  }
  appendLog(`Opened project "${projState.name}" (${projState.stats.totalWords.toLocaleString()} words, ~${projState.stats.estimatedPages} pp @ ${projState.stats.trimWidthIn}×${projState.stats.trimHeightIn}")`, 'ok');
  toast(`✓ Switched to project: ${projState.name}`);
  void bgHydrate;
}

function findFirstEditableFile(nodes) {
  if (!nodes) return null;
  const pickByExts = (list, exts) => {
    for (const n of list) {
      if (!n.isDir && exts.includes((n.ext || '').toLowerCase())) return n.path;
    }
    for (const n of list) {
      if (n.isDir && n.children) {
        const hit = pickByExts(n.children, exts);
        if (hit) return hit;
      }
    }
    return null;
  };
  return pickByExts(nodes, ['.xhtml', '.html', '.htm'])
    || pickByExts(nodes, ['.md', '.markdown', '.txt'])
    || pickByExts(nodes, ['.json', '.css', '.xml']);
}

async function openFile(relPath, jumpLine = 0, jumpCol = 0, jumpEndCol = 0) {
  const lower = (relPath || '').toLowerCase();
  if (lower.endsWith('.epub')) {
    return openEPUBInReaderTab(relPath);
  }
  if (lower.endsWith('.pdf')) {
    return openPDFInReaderTab(relPath);
  }
  if (lower.endsWith('.cbz')) {
    return openCBZInReaderTab(relPath);
  }
  if (lower.endsWith('.xps') || lower.endsWith('.oxps')) {
    return openXPSInReaderTab(relPath);
  }
  if (lower.endsWith('.ttf') || lower.endsWith('.otf') || lower.endsWith('.woff') || lower.endsWith('.woff2')) {
    return openFontPreviewTab(relPath);
  }
  if (['.png', '.apng', '.jpg', '.jpeg', '.gif', '.webp', '.avif', '.bmp', '.ico'].some((e) => lower.endsWith(e))) {
    return openImagePreviewTab(relPath);
  }
  if (lower.endsWith('.db') || lower.endsWith('.sqlite') || lower.endsWith('.sqlite3') || lower.endsWith('.db3')) {
    // Verify genuine SQLite 3 magic header before assuming .db is SQLite (per GNOME Recipes lesson!)
    try {
      const info = await api.openSQLiteDB(relPath);
      if (info) {
        return openSQLiteInfoTab(info);
      }
    } catch (err) {
      toast(`${relPath}: ${err}`);
      appendLog(`SQLite check for ${relPath}: ${err}`, 'err');
      // Fall through to open normally if it's a text-based .db file
    }
  }

  const existing = state.openTabs.find((t) => t.path === relPath);
  if (existing) {
    state.activeTabPath = relPath;
    if (!existing.isBinary && !existing.kind) state.lastCodeTabPath = relPath;
    renderTabs();
    renderActiveEditor(jumpLine, jumpCol, jumpEndCol);
    renderSidebar();
    return;
  }
  try {
    const fc = await api.readFile(relPath);
    const rawText = fc.content || '';
    const fileEOL = detectLineEnding(rawText);
    const normText = fc.isBinary ? '' : rawText.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    state.openTabs.push({
      kind: 'file',
      path: fc.path,
      name: fc.name,
      ext: fc.ext,
      content: normText,
      savedContent: normText,
      eol: fileEOL,
      dirty: false,
      isBinary: fc.isBinary,
      mediaKind: fc.mediaKind || '',
      mediaUrl: fc.mediaUrl || '',
      mimeType: fc.mimeType || '',
      sizeBytes: fc.sizeBytes || 0,
      dataUrl: fc.dataUrl || '',
      wordCount: fc.wordCount || 0,
    });
    state.activeTabPath = fc.path;
    if (!fc.isBinary) state.lastCodeTabPath = fc.path;
    renderTabs();
    renderActiveEditor(jumpLine, jumpCol, jumpEndCol);
    renderSidebar();
    updateStatusBar();
  } catch (err) {
    toast(`Cannot open ${relPath}: ${err}`);
  }
}

async function openEPUBInReaderTab(pathOrRel) {
  const projScope = state.project?.path || 'ext';
  const tabKey = `epub-reader::${projScope}::${pathOrRel}`;
  const existing = state.openTabs.find((t) => t.path === tabKey);
  if (existing) {
    state.activeTabPath = tabKey;
    renderTabs();
    renderActiveEditor();
    try { document.activeElement?.blur?.(); } catch (_) {}
    return;
  }
  try {
    const book = await api.openEPUBReader(pathOrRel);
    state.openTabs.push({
      kind: 'epub-reader',
      badge: 'EPUB',
      path: tabKey,
      name: book.title || book.fileName,
      ext: '.epub',
      dirty: false,
      epubBook: book,
    });
    state.activeTabPath = tabKey;
    renderTabs();
    renderActiveEditor();
    updateStatusBar();
    try { document.activeElement?.blur?.(); } catch (_) {}
    appendLog(`Opened EPUB Reader: "${book.title}" (${book.chapters.length} chapters)`, 'ok');
  } catch (err) {
    toast(`Cannot open EPUB: ${err}`);
  }
}

async function openPDFInReaderTab(pathOrRel) {
  const tabKey = `pdf-reader::${pathOrRel}`;
  const existing = state.openTabs.find((t) => t.path === tabKey);
  if (existing) {
    state.activeTabPath = tabKey;
    renderTabs();
    renderActiveEditor();
    return;
  }
  try {
    const pdf = await api.openPDFReader(pathOrRel);
    state.openTabs.push({
      kind: 'pdf-reader',
      badge: 'PDF',
      path: tabKey,
      name: pdf.fileName,
      ext: '.pdf',
      dirty: false,
      pdfDoc: pdf,
    });
    state.activeTabPath = tabKey;
    renderTabs();
    renderActiveEditor();
    updateStatusBar();
    appendLog(`Opened PDF Reader: "${pdf.fileName}"`, 'ok');
  } catch (err) {
    toast(`Cannot open PDF: ${err}`);
  }
}

async function openCBZInReaderTab(pathOrRel) {
  const tabKey = `cbz-reader::${pathOrRel}`;
  const existing = state.openTabs.find((t) => t.path === tabKey);
  if (existing) {
    state.activeTabPath = tabKey;
    renderTabs();
    renderActiveEditor();
    return;
  }
  try {
    const cbz = await api.openCBZReader(pathOrRel);
    state.openTabs.push({ kind: 'cbz-reader', badge: 'CBZ', path: tabKey, name: cbz.meta?.title || cbz.fileName, ext: '.cbz', dirty: false, cbzDoc: cbz });
    state.activeTabPath = tabKey;
    renderTabs();
    renderActiveEditor();
    updateStatusBar();
    appendLog(`Opened CBZ Comic Reader: "${cbz.fileName}" (${cbz.pageCount} pages)`, 'ok');
  } catch (err) { toast(`Cannot open CBZ: ${err}`); }
}

async function openCBZFileDialog() {
  try {
    const cbz = await api.openCBZFileDialog();
    if (!cbz) return;
    const tabKey = `cbz-reader::${cbz.filePath}`;
    if (!state.openTabs.some((t) => t.path === tabKey)) {
      state.openTabs.push({ kind: 'cbz-reader', badge: 'CBZ', path: tabKey, name: cbz.meta?.title || cbz.fileName, ext: '.cbz', dirty: false, cbzDoc: cbz });
    }
    state.activeTabPath = tabKey;
    renderTabs();
    renderActiveEditor();
    updateStatusBar();
  } catch (err) { toast(`Cannot open CBZ: ${err}`); }
}

async function openXPSInReaderTab(pathOrRel) {
  const tabKey = `xps-reader::${pathOrRel}`;
  const existing = state.openTabs.find((t) => t.path === tabKey);
  if (existing) {
    state.activeTabPath = tabKey;
    renderTabs();
    renderActiveEditor();
    return;
  }
  try {
    const xps = await api.openXPSReader(pathOrRel);
    state.openTabs.push({ kind: 'xps-reader', badge: 'XPS', path: tabKey, name: xps.fileName, ext: '.xps', dirty: false, xpsDoc: xps });
    state.activeTabPath = tabKey;
    renderTabs();
    renderActiveEditor();
    updateStatusBar();
    appendLog(`Opened XPS Reader: "${xps.fileName}" (${xps.pageCount} pages)`, 'ok');
  } catch (err) { toast(`Cannot open XPS: ${err}`); }
}

async function openXPSFileDialog() {
  try {
    const xps = await api.openXPSFileDialog();
    if (!xps) return;
    const tabKey = `xps-reader::${xps.filePath}`;
    if (!state.openTabs.some((t) => t.path === tabKey)) {
      state.openTabs.push({ kind: 'xps-reader', badge: 'XPS', path: tabKey, name: xps.fileName, ext: '.xps', dirty: false, xpsDoc: xps });
    }
    state.activeTabPath = tabKey;
    renderTabs();
    renderActiveEditor();
    updateStatusBar();
  } catch (err) { toast(`Cannot open XPS: ${err}`); }
}

async function openBookReaderDialog() {
  try {
    const res = await api.openBookFileDialog();
    if (!res) return;
    if (res.kind === 'epub' && res.epub) {
      const tabKey = `epub-reader::${res.epub.filePath}`;
      state.openTabs = state.openTabs.filter((t) => t.path !== tabKey);
      state.openTabs.push({
        kind: 'epub-reader',
        badge: 'EPUB',
        path: tabKey,
        name: res.epub.title || res.epub.fileName,
        ext: '.epub',
        dirty: false,
        epubBook: res.epub,
      });
      state.activeTabPath = tabKey;
      renderTabs();
      renderActiveEditor();
      updateStatusBar();
    } else if (res.kind === 'pdf' && res.pdf) {
      const tabKey = `pdf-reader::${res.pdf.filePath}`;
      state.openTabs = state.openTabs.filter((t) => t.path !== tabKey);
      state.openTabs.push({
        kind: 'pdf-reader',
        badge: 'PDF',
        path: tabKey,
        name: res.pdf.fileName,
        ext: '.pdf',
        dirty: false,
        pdfDoc: res.pdf,
      });
      state.activeTabPath = tabKey;
      renderTabs();
      renderActiveEditor();
      updateStatusBar();
    }
  } catch (err) {
    toast(`Open book failed: ${err}`);
  }
}

function openMarkdownReaderTab(sourceTab = getActiveTab()) {
  if (!sourceTab || !isMarkdownTab(sourceTab)) {
    toast('Open a .md Markdown file first');
    return;
  }
  const tabKey = `md-reader::${sourceTab.path}`;
  const existing = state.openTabs.find((t) => t.path === tabKey);
  if (!existing) {
    state.openTabs.push({
      kind: 'md-reader',
      badge: 'MD',
      path: tabKey,
      sourcePath: sourceTab.path,
      name: `${sourceTab.name} (Reader)`,
      ext: '.mdreader',
      mdContent: sourceTab.content,
      dirty: false,
    });
  } else {
    existing.mdContent = sourceTab.content;
  }
  state.activeTabPath = tabKey;
  renderTabs();
  renderActiveEditor();
  updateStatusBar();
}

function openFontPreviewTab(pathOrRel, existingInfo = null) {
  // If already open by relative/abs path suffix match, switch instantly with zero re-inspection flicker!
  if (!existingInfo && pathOrRel) {
    const normReq = String(pathOrRel).replace(/\\/g, '/').toLowerCase();
    const already = state.openTabs.find((t) => {
      if (t.kind !== 'font-preview' || !t.fontInfo?.filePath) return false;
      const fp = t.fontInfo.filePath.replace(/\\/g, '/').toLowerCase();
      return fp === normReq || fp.endsWith('/' + normReq);
    });
    if (already) {
      state.activeTabPath = already.path;
      renderTabs();
      renderActiveEditor();
      updateStatusBar();
      return Promise.resolve();
    }
  }
  const openWithInfo = (info) => {
    const tabKey = `font::${info.filePath}`;
    const existing = state.openTabs.find((t) => t.path === tabKey);
    if (existing) {
      if (!existing.fontInfo) existing.fontInfo = info;
    } else {
      const ext = info.fileName.includes('.') ? '.' + info.fileName.split('.').pop().toLowerCase() : '.ttf';
      state.openTabs.push({
        kind: 'font-preview',
        path: tabKey,
        name: info.fileName,
        ext,
        dirty: false,
        fontInfo: info,
      });
    }
    state.activeTabPath = tabKey;
    renderTabs();
    renderActiveEditor();
    updateStatusBar();
    appendLog(`Opened Font Previewer: "${info.family || info.fileName}" (${info.format})`, 'ok');
  };
  if (existingInfo) {
    openWithInfo(existingInfo);
    return Promise.resolve();
  }
  return api.inspectFontFile(pathOrRel)
    .then((info) => { if (info) openWithInfo(info); })
    .catch((err) => toast(`Cannot open font: ${err}`));
}

async function openFontFileDialog() {
  try {
    const info = await api.openFontFileDialog();
    if (info) openFontPreviewTab(info.filePath, info);
  } catch (err) {
    toast(`Cannot open font: ${err}`);
  }
}

function openImagePreviewTab(pathOrRel, existingInfo = null) {
  const openWithInfo = (info) => {
    const tabKey = `image::${info.filePath}`;
    const existing = state.openTabs.find((t) => t.path === tabKey);
    if (existing) {
      existing.imageInfo = info;
    } else {
      const ext = info.fileName.includes('.') ? '.' + info.fileName.split('.').pop().toLowerCase() : '.png';
      state.openTabs.push({
        kind: 'image-preview',
        path: tabKey,
        srcPath: pathOrRel || info.fileName,
        name: info.fileName,
        ext,
        dirty: false,
        imageInfo: info,
      });
    }
    state.activeTabPath = tabKey;
    renderTabs();
    renderActiveEditor();
    updateStatusBar();
    appendLog(`Opened Image Previewer: "${info.fileName}" (${info.format} ${info.width}×${info.height})`, 'ok');
  };
  if (existingInfo) {
    openWithInfo(existingInfo);
    return Promise.resolve();
  }
  return api.inspectImageFile(pathOrRel)
    .then((info) => { if (info) openWithInfo(info); })
    .catch((err) => toast(`Cannot open image: ${err}`));
}

async function openImageFileDialog() {
  try {
    const info = await api.openImageFileDialog();
    if (info) openImagePreviewTab(info.filePath, info);
  } catch (err) {
    toast(`Cannot open image: ${err}`);
  }
}

function openLibraryTab(collection = null, shelf = null, folder = null) {
  const tabKey = 'studio::library';
  let existing = state.openTabs.find((t) => t.path === tabKey);
  if (!existing) {
    existing = {
      kind: 'library',
      badge: 'LIB',
      path: tabKey,
      name: 'Library',
      ext: '.library',
      dirty: false,
    };
    state.openTabs.push(existing);
  }
  if (collection || shelf || folder) {
    if (!existing.libState) {
      existing.libState = {
        collection: collection || 'epub',
        viewMode: 'grid',
        sortBy: 'added_desc',
        groupBy: 'none',
        collapsedGroups: new Set(),
        shelf: shelf || (collection === 'pdf' ? 'All PDFs' : 'All Books'),
        folder: folder || 'All Folders',
        searchField: 'all',
        query: '',
        dedupe: true,
        renderDescHTML: true,
        books: [],
        epubCount: 0,
        pdfCount: 0,
        epubFolders: [],
        pdfFolders: [],
        suggestedDirs: null,
        dismissedSuggest: false,
        coverNonce: 0,
        selectedId: null,
        loaded: false,
        coverGenEpoch: 0,
      };
    } else {
      if (collection) existing.libState.collection = collection;
      if (shelf) existing.libState.shelf = shelf;
      if (folder) existing.libState.folder = folder;
      existing.libState.coverNonce = Date.now();
      existing.libState.loaded = false;
    }
  } else if (existing.libState) {
    existing.libState.coverNonce = Date.now();
    existing.libState.loaded = false;
  }
  state.activeTabPath = tabKey;
  renderTabs();
  renderActiveEditor();
  updateStatusBar();
}

function openSQLiteInfoTab(info) {
  const tabKey = `sqlite::${info.filePath}`;
  const existing = state.openTabs.find((t) => t.path === tabKey);
  if (existing) {
    existing.dbInfo = info;
  } else {
    state.openTabs.push({
      kind: 'sqlite',
      badge: 'SQL',
      path: tabKey,
      name: info.fileName,
      ext: '.sqlite',
      dirty: false,
      dbInfo: info,
    });
  }
  state.activeTabPath = tabKey;
  renderTabs();
  renderActiveEditor();
  updateStatusBar();
  appendLog(`Opened verified SQLite 3 database "${info.fileName}" (${info.tables.length} tables, ${info.views.length} views)`, 'ok');
}

async function openSQLiteDialog() {
  try {
    const info = await api.openSQLiteFileDialog();
    if (info) openSQLiteInfoTab(info);
  } catch (err) {
    toast(`Cannot open SQLite DB: ${err}`);
    appendLog(`SQLite open failed: ${err}`, 'err');
  }
}

async function openStudioDB() {
  try {
    const info = await api.openStudioSQLiteDB();
    if (info) openSQLiteInfoTab(info);
  } catch (err) {
    toast(`Cannot inspect studio.db: ${err}`);
  }
}

function openCSSRefTab() {
  const tabKey = 'studio::css-ref';
  const existing = state.openTabs.find((t) => t.path === tabKey);
  if (!existing) {
    state.openTabs.push({
      kind: 'css-ref',
      badge: 'CSS',
      path: tabKey,
      name: 'CSS & EPUB 3.3 Reference',
      ext: '.cssref',
      dirty: false,
    });
  }
  state.activeTabPath = tabKey;
  renderTabs();
  renderActiveEditor();
  updateStatusBar();
}

function triggerCSSSuggestOrDoc() {
  const tab = getActiveTab();
  if (!tab || tab.isBinary || (tab.kind && tab.kind !== 'file')) {
    openCSSRefTab();
    return;
  }
  const input = $('code-input');
  const ext = (tab.ext || '').toLowerCase();
  if (ext === '.json' || ext === '.jsonc') {
    showJSONSuggestPopup(input, tab, true);
    return;
  }
  const pos = input.selectionStart || 0;
  // In XHTML/HTML files, check if cursor is inside class="..." or id="..." for CSS Symbol IntelliSense!
  if (tab.ext === '.xhtml' || tab.ext === '.html' || tab.ext === '.htm') {
    const symCtx = detectHTMLClassOrIDContext(input.value, pos);
    if (symCtx) {
      const shown = showCSSSymbolSuggestPopup(input, symCtx, state.cssSymbols, (start, end, val) => {
        input.value = input.value.slice(0, start) + val + input.value.slice(end);
        input.focus();
        const caret = start + val.length;
        input.setSelectionRange(caret, caret);
        input.dispatchEvent(new Event('input'));
      });
      if (shown) return;
      toast(`No CSS ${symCtx.attr} definitions found in project stylesheets`);
      return;
    }
  }
  const word = extractCSSWordAtCursor(input.value, pos);
  const exact = lookupCSSProperty(word);
  if (exact && tab.ext !== '.css') {
    const r = input.getBoundingClientRect();
    showCSSDocCard(exact, { left: r.left + 40, top: r.top + 40 });
    return;
  }
  showCSSSuggestPopup(input, (start, end, snippet) => {
    input.value = input.value.slice(0, start) + snippet + input.value.slice(end);
    input.focus();
    const caret = start + snippet.length;
    input.setSelectionRange(caret, caret);
    input.dispatchEvent(new Event('input'));
  });
}

function openCharMapTab() {
  const tabKey = 'studio::charmap';
  if (!state.openTabs.some((t) => t.path === tabKey)) {
    state.openTabs.push({ kind: 'charmap', badge: 'Ω', path: tabKey, name: 'Unicode Character Map', ext: '.charmap', dirty: false });
  }
  state.activeTabPath = tabKey;
  renderTabs();
  renderActiveEditor();
  updateStatusBar();
}

function openNotesTab() {
  const tabKey = 'studio::notes';
  let existing = state.openTabs.find((t) => t.path === tabKey);
  if (!existing) {
    existing = { kind: 'notes', badge: 'NOTE', path: tabKey, name: 'Studio Notes', ext: '.notes', dirty: false };
    state.openTabs.push(existing);
  } else if (existing.notesState) {
    existing.notesState.loaded = false;
  }
  state.activeTabPath = tabKey;
  renderTabs();
  renderActiveEditor();
  updateStatusBar();
}

function openSpecialSingletonTab(key, kind, name, ext, resetProp = '') {
  let existing = state.openTabs.find((t) => t.path === key);
  if (!existing) {
    existing = { kind, path: key, name, ext, dirty: false };
    state.openTabs.push(existing);
  } else if (resetProp && existing[resetProp]) {
    existing[resetProp].loaded = false;
  }
  state.activeTabPath = key;
  renderTabs();
  renderActiveEditor();
  updateStatusBar();
}

const openDictionariesTab = () => openSpecialSingletonTab('studio::dictionaries', 'esperanto', 'Dictionaries & Esperanto 101', '.dict', 'dictState');
const openPDFToolkitTab = () => openSpecialSingletonTab('studio::pdf-tools', 'pdf-tools', 'PDF Toolkit', '.pdftools');
const openScanOCRTab = () => openSpecialSingletonTab('studio::scan-ocr', 'scan-ocr', 'Scan & OCR', '.scanocr');
const openGitTab = () => openSpecialSingletonTab('studio::git', 'git', 'Git & GitHub SCM', '.git', 'gitState');
const openONIXTab = () => openSpecialSingletonTab('studio::onix', 'onix', 'ONIX for Books 3.0', '.onix');
const openSigilToolsTab = (initialSub = 'reports') => {
  const existing = state.openTabs.find((t) => t.path === 'studio::sigil');
  if (existing && existing.sigilState && initialSub) {
    existing.sigilState.sub = initialSub;
    existing.sigilState.loaded = false;
  }
  const tab = openSpecialSingletonTab('studio::sigil', 'sigil-tools', 'Sigil Book Tools', '.sigil');
  if (tab && !tab.sigilState) tab.initialSub = initialSub;
  return tab;
};
const openVellumStudioTab = (initialSub = 'styles') => {
  const existing = state.openTabs.find((t) => t.path === 'studio::vellum');
  if (existing && existing.vellumState && initialSub) {
    existing.vellumState.sub = initialSub;
  }
  const tab = openSpecialSingletonTab('studio::vellum', 'vellum-studio', 'Vellum Book Style Studio', '.vellum');
  if (tab && !tab.vellumState) tab.initialSub = initialSub;
  return tab;
};
const openPowerPluginsTab = (initialSub = 'todos') => {
  const existing = state.openTabs.find((t) => t.path === 'studio::power-plugins');
  if (existing && existing.pluginState && initialSub) {
    existing.pluginState.sub = initialSub;
    if (initialSub === 'todos') existing.pluginState.todos = null;
    if (initialSub === 'a11y') existing.pluginState.a11y = null;
    if (initialSub === 'proofqueue') existing.pluginState.proofQueue = null;
  }
  const tab = openSpecialSingletonTab('studio::power-plugins', 'power-plugins', 'Power Plugins Hub', '.plugins');
  if (tab && !tab.pluginState) tab.pluginState = { sub: initialSub, todos: null, todoFilter: 'ALL', a11y: null, altDrafts: {}, tm: { scope: 'all', tagName: 'span', classFilter: '', action: 'unwrap', newTag: 'em', newClass: '', res: null }, xpathQuery: `//img[not(@alt) or @alt='']`, xpathHits: null, typ: { scope: 'all', initialsNbsp: true, siUnitsNbsp: true, smartQuotes: true, dashesEllipsis: true, collapseSpaces: true, res: null }, proofQueue: null, proofFilter: 'all' };
  return tab;
};

let studioMacroRecorder = null;
function getMacroRecorder() {
  if (!studioMacroRecorder) {
    studioMacroRecorder = createMacroRecorder({
      toast,
      runAction: (name) => {
        const ed = $('code-input');
        if (!ed) return;
        if (name === 'delete-line') deleteSelectedLines(ed);
        else if (name === 'dup-line') duplicateSelectedLines(ed);
        else if (name === 'trim-ws') trimTrailingWhitespace(ed);
      },
    });
  }
  return studioMacroRecorder;
}

async function formatActiveXMLInEditor(linearize = false) {
  const ed = $('code-input');
  const tab = getActiveTab();
  if (!ed || !tab || tab.isBinary || (tab.kind && tab.kind !== 'file')) {
    toast('Open an XHTML/HTML/XML file first');
    return;
  }
  try {
    const formatted = await api.formatXMLPrettyOrLinear(ed.value || '', linearize);
    if (formatted && formatted !== ed.value) {
      replaceTextareaRange(ed, 0, ed.value.length, formatted, 0, 0);
      toast(linearize ? 'Linearized XML/XHTML to single line (Ctrl+Z to undo)' : 'Pretty-printed XML/XHTML (Ctrl+Z to undo)');
    } else {
      toast('Already formatted');
    }
  } catch (err) {
    toast(`XML format failed: ${err}`);
  }
}
const openBusinessCRMTab = () => openSpecialSingletonTab('studio::business-crm', 'business-crm', 'Business & ITILv5 CRM', '.bizcrm', 'bizState');

function openHelpCenterTab(sectionId = '') {
  const key = 'studio::help';
  let existing = state.openTabs.find((t) => t.path === key);
  if (!existing) {
    existing = { kind: 'help', path: key, name: 'Help & Handbook', ext: '.help', dirty: false, helpState: { section: sectionId || 'overview', query: '' } };
    state.openTabs.push(existing);
  } else if (sectionId) {
    if (!existing.helpState) existing.helpState = { section: sectionId, query: '' };
    existing.helpState.section = sectionId;
    existing.helpState.query = '';
  }
  state.activeTabPath = key;
  renderTabs();
  renderActiveEditor();
  updateStatusBar();
}

function runTypographyLint() {
  const tab = getActiveTab();
  if (!tab || tab.isBinary || (tab.kind && tab.kind !== 'file')) {
    toast('Open an XHTML, Markdown, or text file to lint typography');
    return;
  }
  const opts = {
    quoteStyle: state.settings.styleQuoteMode || 'curly',
    spaceBeforeEllipsis: state.settings.styleSpaceBeforeEllipsis === 'on',
  };
  const issues = lintBookTypography(tab.content, tab.ext, opts).map((it) => ({ ...it, file: tab.path }));
  state.diagnostics = issues;
  renderProblems();
  selectPanelTab('problems');
  toast(issues.length ? `Style Guide Lint: ${issues.length} typography issue(s) found` : 'Style Guide Lint: Clean! No quote/ellipsis issues.');
}

function runTypographyFix() {
  const tab = getActiveTab();
  if (!tab || tab.isBinary || (tab.kind && tab.kind !== 'file')) {
    toast('Open an XHTML, Markdown, or text file to fix typography');
    return;
  }
  const opts = {
    quoteStyle: state.settings.styleQuoteMode || 'curly',
    spaceBeforeEllipsis: state.settings.styleSpaceBeforeEllipsis === 'on',
  };
  const fixed = fixBookTypography(tab.content, tab.ext, opts);
  if (fixed === tab.content) {
    toast('Already conforms to active Style Guide typography');
    return;
  }
  const input = $('code-input');
  input.value = fixed;
  input.dispatchEvent(new Event('input'));
  toast('Applied Style Guide smart quotes, primes, dashes & ellipses (Ctrl+S to save)');
}

async function applyRegexToAllOpenTabs({ pattern, replacement, caseSensitive, multiline, dotAll, wholeWord, literal = false }) {
  let filesChanged = 0;
  let totalMatches = 0;
  for (const t of state.openTabs) {
    if (t.isBinary || (t.kind && t.kind !== 'file')) continue;
    const res = await api.regexEvaluate(t.content, pattern, replacement, caseSensitive, multiline, dotAll, wholeWord, literal);
    if (!res.valid) {
      toast(`Regex error: ${res.error}`);
      return;
    }
    if (res.matchCount > 0 && res.replaced !== t.content) {
      t.content = res.replaced;
      t.dirty = t.content !== t.savedContent;
      t.wordCount = countEditorWords(t.content, t.ext);
      filesChanged++;
      totalMatches += res.matchCount;
    }
  }
  renderTabs();
  renderActiveEditor();
  updateStatusBar();
  toast(filesChanged ? `Replaced ${totalMatches} match(es) across ${filesChanged} open tab(s) — Save All (Ctrl+Shift+S)` : 'No open tabs matched that pattern');
}

function openRegexLabTab() {
  const tabKey = 'studio::regex-lab';
  const existing = state.openTabs.find((t) => t.path === tabKey);
  if (!existing) {
    state.openTabs.push({
      kind: 'regex-lab',
      badge: 'RE2',
      path: tabKey,
      name: 'Go RE2 Regex Lab',
      ext: '.regex',
      dirty: false,
    });
  }
  state.activeTabPath = tabKey;
  renderTabs();
  renderActiveEditor();
  updateStatusBar();
}

function getActiveTab() {
  return state.openTabs.find((t) => t.path === state.activeTabPath) || null;
}

function serializeTabContentForDisk(tab) {
  const lf = String(tab?.content || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  return tab?.eol === 'CRLF' ? lf.replace(/\n/g, '\r\n') : lf;
}

async function saveActiveTab() {
  const tab = getActiveTab();
  if (!tab || tab.isBinary || (tab.kind && tab.kind !== 'file')) return;
  if (tab.isScratch) {
    return saveActiveTabAs();
  }
  try {
    const stats = await api.saveFile(tab.path, serializeTabContentForDisk(tab));
    tab.savedContent = tab.content;
    tab.dirty = false;
    if (state.project) {
      state.project.stats = stats;
    }
    renderTabs();
    updateStatusBar();
    toast(`Saved ${tab.name}`);
    appendLog(`Saved ${tab.path}`);
    if (tab.ext === '.css') {
      await reloadCSSSymbols();
    }
    if (isPreflightableTab(tab)) {
      runLivePreflightForTab(tab);
    }
    if (tab.path === 'metadata.json') {
      const refreshed = await api.refreshProject();
      state.project.metadata = refreshed.metadata;
      state.project.hasMetadata = refreshed.hasMetadata;
      renderSidebar();
    }
  } catch (err) {
    toast(`Save failed: ${err}`);
  }
}

async function saveActiveTabAs() {
  const tab = getActiveTab();
  if (!tab || tab.isBinary || (tab.kind && tab.kind !== 'file')) return;
  try {
    const savedPath = await api.saveFileAsDialog(tab.name || 'Untitled.txt', serializeTabContentForDisk(tab));
    if (!savedPath) return;
    const oldPath = tab.path;
    const norm = savedPath.replace(/\\/g, '/');
    const newName = norm.split('/').pop() || tab.name;
    const dot = newName.lastIndexOf('.');
    const newExt = dot >= 0 ? newName.slice(dot).toLowerCase() : (tab.ext || '.txt');
    tab.path = savedPath;
    tab.name = newName;
    tab.ext = newExt;
    tab.isScratch = false;
    tab.savedContent = tab.content;
    tab.dirty = false;
    if (state.activeTabPath === oldPath) state.activeTabPath = savedPath;
    state.lastCodeTabPath = savedPath;
    renderTabs();
    renderActiveEditor();
    updateStatusBar();
    toast(`Saved as ${newName}`);
    appendLog(`Saved file to ${savedPath}`);
  } catch (err) {
    toast(`Save As failed: ${err}`);
  }
}

let scratchSeq = 0;

function createAdHocScratchFile(ext = '.txt', initialContent = '') {
  scratchSeq += 1;
  const cleanExt = ext.startsWith('.') ? ext.toLowerCase() : `.${String(ext || 'txt').toLowerCase()}`;
  const name = `Untitled-${scratchSeq}${cleanExt}`;
  const path = `scratch::${name}`;
  const tab = {
    path,
    name,
    ext: cleanExt,
    content: initialContent || '',
    savedContent: '',
    dirty: Boolean(initialContent),
    isBinary: false,
    isScratch: true,
    eol: 'LF',
    wordCount: countEditorWords(initialContent || '', cleanExt),
    kind: 'file',
  };
  state.openTabs.push(tab);
  state.activeTabPath = path;
  state.lastCodeTabPath = path;
  renderTabs();
  renderActiveEditor();
  updateStatusBar();
  $('code-input')?.focus();
  toast(`Created casual scratch file ${name} — click "${detectLanguageLabel(cleanExt)}" in status bar to switch syntax highlighting`);
}

const SYNTAX_MODE_OPTIONS = [
  { ext: '.txt',   label: 'Plain Text',        hint: '.txt' },
  { ext: '.xhtml', label: 'XHTML (EPUB 3)',    hint: '.xhtml' },
  { ext: '.html',  label: 'HTML',              hint: '.html' },
  { ext: '.md',    label: 'Markdown',          hint: '.md' },
  { ext: '.css',   label: 'CSS',               hint: '.css' },
  { ext: '.js',    label: 'JavaScript',        hint: '.js' },
  { ext: '.json',  label: 'JSON / Bibis-Go',   hint: '.json' },
  { ext: '.xml',   label: 'XML / OPF / NCX',   hint: '.xml' },
  { ext: '.svg',   label: 'SVG Vector',        hint: '.svg' },
  { ext: '.go',    label: 'Go',                hint: '.go' },
  { ext: '.py',    label: 'Python',            hint: '.py' },
  { ext: '.pl',    label: 'Perl',              hint: '.pl' },
  { ext: '.php',   label: 'PHP / WordPress',   hint: '.php' },
  { ext: '.tex',   label: 'LaTeX',             hint: '.tex' },
  { ext: '.sql',   label: 'SQL',               hint: '.sql' },
  { ext: '.yaml',  label: 'YAML',              hint: '.yaml' },
  { ext: '.sh',    label: 'Shell / Bash',      hint: '.sh' },
  { ext: '.bat',   label: 'Windows Batch',     hint: '.bat' },
  { ext: '.vba',   label: 'VBA / Macro',       hint: '.vba' },
  { ext: '.nfo',   label: 'NFO / ASCII Art',   hint: '.nfo' },
];

function openStatusLanguageModePicker() {
  document.querySelectorAll('.lang-mode-pop').forEach((el) => el.remove());
  const tab = getActiveTab();
  if (!tab || tab.isBinary || (tab.kind && tab.kind !== 'file')) {
    createAdHocScratchFile('.txt', '');
    return;
  }

  const pop = document.createElement('div');
  pop.className = 'lang-mode-pop';
  let query = '';

  const renderPop = () => {
    const q = query.trim().toLowerCase();
    const list = SYNTAX_MODE_OPTIONS.filter((m) => !q || m.label.toLowerCase().includes(q) || m.ext.includes(q));
    pop.innerHTML = `
      <div class="lang-mode-head">
        <input type="text" id="lm-filter" value="${escapeHTML(query)}" placeholder="Select Syntax Highlighting Mode…"/>
      </div>
      <div class="lang-mode-list">
        ${list.map((m) => `
          <button type="button" class="lang-mode-item ${(tab.ext || '').toLowerCase() === m.ext ? 'active' : ''}" data-lm-ext="${m.ext}">
            <span>${escapeHTML(m.label)}</span>
            <span class="mini-card-sub" style="font-family:monospace">${escapeHTML(m.hint)}</span>
          </button>
        `).join('') || '<div class="mini-card-sub" style="padding:8px">No matching language mode.</div>'}
      </div>
      <div class="lang-mode-foot">
        <span class="mini-card-sub">Changes highlighting live</span>
        <button type="button" class="small-btn" id="lm-font-studio">Font Studio…</button>
      </div>
    `;
    const inp = pop.querySelector('#lm-filter');
    if (inp) {
      inp.focus();
      inp.setSelectionRange(inp.value.length, inp.value.length);
      inp.addEventListener('input', (e) => { query = e.target.value; renderPop(); });
      inp.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') pop.remove();
        if (e.key === 'Enter' && list.length) {
          applySyntaxModeToTab(tab, list[0].ext);
          pop.remove();
        }
      });
    }
    pop.querySelectorAll('[data-lm-ext]').forEach((btn) => {
      btn.addEventListener('click', () => {
        applySyntaxModeToTab(tab, btn.dataset.lmExt);
        pop.remove();
      });
    });
    pop.querySelector('#lm-font-studio')?.addEventListener('click', () => {
      pop.remove();
      openFontStudioTab();
    });
  };

  renderPop();
  document.body.appendChild(pop);

  const onOutside = (ev) => {
    if (!pop.contains(ev.target) && ev.target !== $('status-language')) {
      pop.remove();
      document.removeEventListener('mousedown', onOutside, true);
    }
  };
  setTimeout(() => document.addEventListener('mousedown', onOutside, true), 0);
}

function applySyntaxModeToTab(tab, newExt) {
  if (!tab || !newExt) return;
  tab.ext = newExt.toLowerCase();
  if (tab.isScratch) {
    const stem = tab.name.replace(/\.[^.]+$/, '');
    tab.name = `${stem}${tab.ext}`;
  }
  updateCodeHighlight(tab);
  renderTabs();
  updateStatusBar();
  if (isPreviewableTab(tab)) {
    if (state.previewVisible) renderLivePreview();
  }
  toast(`Syntax highlighting set to ${detectLanguageLabel(tab.ext)} (${tab.ext})`);
}

function closeTab(relPath) {
  const idx = state.openTabs.findIndex((t) => t.path === relPath);
  if (idx === -1) return;
  state.openTabs.splice(idx, 1);
  if (state.activeTabPath === relPath) {
    state.activeTabPath = state.openTabs[Math.max(0, idx - 1)]?.path || null;
  }
  renderTabs();
  renderActiveEditor();
  updateStatusBar();
}

async function saveAllTabs() {
  let saved = 0;
  let savedMetadata = false;
  for (const tab of state.openTabs) {
    if (tab.dirty && !tab.isBinary && (!tab.kind || tab.kind === 'file')) {
      const stats = await api.saveFile(tab.path, serializeTabContentForDisk(tab));
      tab.savedContent = tab.content;
      tab.dirty = false;
      if (state.project) state.project.stats = stats;
      if (tab.path === 'metadata.json') savedMetadata = true;
      saved++;
    }
  }
  renderTabs();
  updateStatusBar();
  refreshCommandBar();
  if (savedMetadata && state.project) {
    const refreshed = await api.refreshProject().catch(() => null);
    if (refreshed) {
      state.project.metadata = refreshed.metadata;
      state.project.hasMetadata = refreshed.hasMetadata;
      renderSidebar();
    }
  }
  if (saved > 0) {
    toast(`Saved all ${saved} modified file(s)`);
    appendLog(`Save All: saved ${saved} modified file(s).`, 'ok');
  } else {
    toast('All files are already saved');
  }
}

function updateTitlePill() {
  const pill = $('titlebar-project-pill');
  const tab = getActiveTab();
  const projName = state.project ? (state.project.project?.title || state.project.name) : '';
  const parts = [];
  if (tab) parts.push(tab.dirty ? `● ${tab.name}` : tab.name);
  if (projName) parts.push(projName);
  parts.push('Ebookbuild Studio');
  const titleStr = parts.join(' — ');
  if (pill) pill.textContent = titleStr;
  api.setWindowTitle(titleStr).catch(() => {});
}

function isMarkdownTab(tab = getActiveTab()) {
  if (!tab) return false;
  const ext = (tab.ext || '').toLowerCase();
  return ext === '.md' || ext === '.markdown';
}

function isSVGTab(tab = getActiveTab()) {
  if (!tab) return false;
  return (tab.ext || '').toLowerCase() === '.svg';
}

function isNFOTab(tab = getActiveTab()) {
  if (!tab) return false;
  const e = (tab.ext || '').toLowerCase();
  return e === '.nfo' || e === '.diz';
}

function isPreviewableTab(tab = getActiveTab()) {
  if (!tab || tab.isBinary) return false;
  const ext = (tab.ext || '').toLowerCase();
  // Live side-by-side preview for XHTML, HTML, Markdown, SVG, and NFO
  return ext === '.xhtml' || ext === '.html' || ext === '.htm' || ext === '.md' || ext === '.markdown' || ext === '.svg' || ext === '.nfo' || ext === '.diz';
}

function formatSmart(kind) {
  const md = isMarkdownTab();
  switch (kind) {
    case 'h1':
      return md ? wrapEditorSelection('# ', '', 'Chapter Title') : wrapEditorSelection('<h1 class="heading">', '</h1>', 'Chapter Title');
    case 'h2':
      return md ? wrapEditorSelection('## ', '', 'Section Heading') : wrapEditorSelection('<h2 class="heading">', '</h2>', 'Section Heading');
    case 'p':
      return md ? wrapEditorSelection('\n', '\n', 'Paragraph text…') : wrapEditorSelection('<p>', '</p>', 'Paragraph text…');
    case 'bold':
      return md ? wrapEditorSelection('**', '**', 'bold text') : wrapEditorSelection('<strong>', '</strong>', 'bold text');
    case 'italic':
      return md ? wrapEditorSelection('*', '*', 'italic text') : wrapEditorSelection('<em>', '</em>', 'italic text');
    case 'code':
      return md ? wrapEditorSelection('`', '`', 'code') : wrapEditorSelection('<code>', '</code>', 'code');
    case 'quote':
      return md ? wrapEditorSelection('> ', '', 'Quotation…') : wrapEditorSelection('<blockquote>\n  <p>', '</p>\n</blockquote>', 'Quotation…');
    case 'hr':
      return md ? insertEditorSnippet('\n---\n') : insertEditorSnippet('\n<hr/>\n');
    case 'img':
      return md
        ? insertEditorSnippet('![Illustration caption](images/illustration.png)')
        : insertEditorSnippet('<figure>\n  <img src="images/illustration.png" alt="Description"/>\n  <figcaption>Caption</figcaption>\n</figure>');
  }
}

function findFirstCSSPath(nodes) {
  for (const n of nodes || []) {
    if (!n.isDir && n.ext === '.css') return n.path;
  }
  for (const n of nodes || []) {
    if (n.isDir && n.children) {
      const hit = findFirstCSSPath(n.children);
      if (hit) return hit;
    }
  }
  return null;
}

async function openProjectCSS() {
  if (!state.project) {
    toast('Open a book project first');
    return;
  }
  const cssPath = findFirstCSSPath(state.project.tree);
  if (!cssPath) {
    toast('No .css file found in project');
    return;
  }
  await openFile(cssPath);
}

function insertCSSSnippet(kind) {
  const snippets = {
    'font-face': `\n@font-face {\n  font-family: "Source Serif 4";\n  src: url("../fonts/SourceSerif4-Regular.otf") format("opentype");\n  font-weight: 400;\n  font-style: normal;\n}\n`,
    'dropcap': `\nspan.initial {\n  float: left;\n  font-weight: bold;\n  font-size: 3.6em;\n  line-height: 0.8em;\n  margin-right: 0.1em;\n  color: #D31F26;\n}\n`,
    'page-5x8': `\n@page {\n  size: 5in 8in;\n  margin: 0.75in 0.65in;\n}\n`,
    'typography': `\nem[xml\\:lang], em[lang] {\n  font-style: italic;\n}\n\n.smallcaps {\n  font-variant: small-caps;\n  letter-spacing: 0.04em;\n}\n`,
  };
  if (snippets[kind]) insertEditorSnippet(snippets[kind]);
}

function transformActiveCSS(mode) {
  const tab = getActiveTab();
  if (!tab || tab.ext !== '.css') {
    toast('Open a .css stylesheet first');
    return;
  }
  const input = $('code-input');
  let css = input.value;
  if (mode === 'minify') {
    css = css
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/\s+/g, ' ')
      .replace(/\s*([{}:;,>~+])\s*/g, '$1')
      .replace(/;}/g, '}')
      .trim();
    toast('Minified CSS (unsaved — press Ctrl+S to save)');
  } else {
    css = css
      .replace(/\s*\{\s*/g, ' {\n  ')
      .replace(/;\s*/g, ';\n  ')
      .replace(/\s*\}\s*/g, '\n}\n\n')
      .replace(/\n  \n\}/g, '\n}')
      .trim() + '\n';
    toast('Formatted CSS (unsaved — press Ctrl+S to save)');
  }
  input.value = css;
  input.dispatchEvent(new Event('input'));
}

function formatMotleyXHTML() {
  const tab = getActiveTab();
  if (!tab || !(tab.ext === '.xhtml' || tab.ext === '.html' || tab.ext === '.htm')) {
    toast('Open an XHTML/HTML file to apply Motley Press formatting');
    return;
  }
  const input = $('code-input');
  const next = formatMotleyXHTMLSource(input.value, getIndentUnit());
  if (!next) {
    toast('No <body> element found in active document');
    return;
  }
  input.value = next;
  input.dispatchEvent(new Event('input'));
  toast('Formatted <body> in Motley Press style (0 root, 1 standard, 2+ continuation/nested)');
}

async function formatActiveJSON(minify = false) {
  const tab = getActiveTab();
  if (!tab || !['.json', '.jsonc'].includes((tab.ext || '').toLowerCase())) {
    toast('Open a .json file first');
    return;
  }
  try {
    const formatted = await api.formatJSON(tab.content, minify);
    const input = $('code-input');
    input.value = formatted;
    input.dispatchEvent(new Event('input'));
    toast(minify ? 'Minified JSON (Ctrl+S to save)' : 'Formatted & validated JSON (Ctrl+S to save)');
  } catch (err) {
    toast(`Invalid JSON: ${err}`);
    appendLog(`JSON validation error in ${tab.path}: ${err}`, 'err');
  }
}

async function convertActiveMarkdown() {
  const tab = getActiveTab();
  if (!tab || !isMarkdownTab(tab)) {
    toast('Open a .md Markdown file to convert');
    return;
  }
  if (tab.dirty) await saveActiveTab();
  try {
    const res = await api.convertMarkdownToChapter(tab.path, true);
    appendLog(`Converted Markdown ${tab.path} -> ${res.targetFile} (${res.wordCount} words)`, 'ok');
    const ps = await api.refreshProject();
    state.project.tree = ps.tree;
    state.project.metadata = ps.metadata;
    state.project.stats = ps.stats;
    renderSidebar();
    updateStatusBar();
    await openFile(res.targetFile);
    toast(`Converted to ${res.targetFile} and added to Spine`);
  } catch (err) {
    toast(`Markdown conversion failed: ${err}`);
    appendLog(`Markdown conversion error: ${err}`, 'err');
  }
}

function wrapEditorSelection(before, after, placeholder = '') {
  const tab = getActiveTab();
  if (!tab || tab.isBinary) {
    toast('Open a text/XHTML file to insert markup');
    return;
  }
  editorWrapSelection($('code-input'), before, after, placeholder);
}

function insertEditorSnippet(snippet) {
  const tab = getActiveTab();
  if (!tab || tab.isBinary) {
    toast('Open a text/XHTML file to insert markup');
    return;
  }
  editorInsertSnippet($('code-input'), snippet);
}

function duplicateEditorLine() {
  const tab = getActiveTab();
  if (!tab || tab.isBinary) return;
  duplicateSelectedLines($('code-input'));
}

function deleteEditorLine() {
  const tab = getActiveTab();
  if (!tab || tab.isBinary) return;
  deleteSelectedLines($('code-input'));
}

function indentEditorLines() {
  const tab = getActiveTab();
  if (!tab || tab.isBinary) return;
  indentSelection($('code-input'), getIndentUnit(), true);
}

function outdentEditorLines() {
  const tab = getActiveTab();
  if (!tab || tab.isBinary) return;
  outdentSelection($('code-input'), getIndentUnit(), state.indentSize);
}

function moveEditorLines(dir) {
  const tab = getActiveTab();
  if (!tab || tab.isBinary) return;
  moveSelectedLines($('code-input'), dir);
}

function toggleEditorComment() {
  const tab = getActiveTab();
  if (!tab || tab.isBinary) return;
  toggleLineComment($('code-input'), tab.ext);
}

function runLineOp(fn, emptyMsg) {
  const tab = getActiveTab();
  if (!tab || tab.isBinary) return;
  const res = fn($('code-input'));
  if (!res && emptyMsg) toast(emptyMsg);
}

function getTabBookmarks(tab) {
  if (!tab) return new Set();
  if (!tab.bookmarks) tab.bookmarks = new Set();
  return tab.bookmarks;
}

function jumpToEditorLine(lineNum) {
  const tab = getActiveTab();
  const input = $('code-input');
  if (!tab || tab.isBinary || !input) return;
  const lines = input.value.split('\n');
  const target = Math.max(1, Math.min(lines.length, Number(lineNum) || 1));
  let offset = 0;
  for (let i = 0; i < target - 1; i++) offset += lines[i].length + 1;
  input.focus();
  input.setSelectionRange(offset, offset);
  const cs = getComputedStyle(input);
  const lh = parseFloat(cs.lineHeight) || 21;
  input.scrollTop = Math.max(0, (target - 5) * lh);
  syncEditorScroll();
  updateCursorPosition();
}

function toggleLineBookmark(explicitLine = 0) {
  const tab = getActiveTab();
  if (!tab || tab.isBinary) return;
  const bms = getTabBookmarks(tab);
  const ln = explicitLine > 0 ? explicitLine : (state.activeLine || 1);
  if (bms.has(ln)) {
    bms.delete(ln);
    toast(`Removed bookmark on Ln ${ln}`);
  } else {
    bms.add(ln);
    toast(`Bookmarked Ln ${ln} (F2 to cycle)`);
  }
  updateActiveLineAndGutter();
}

function jumpToBookmark(dir = 1) {
  const tab = getActiveTab();
  if (!tab || tab.isBinary) return;
  const bms = [...getTabBookmarks(tab)].sort((a, b) => a - b);
  if (!bms.length) {
    toast('No bookmarks in this file (press Ctrl+F2 or click a line number)');
    return;
  }
  const cur = state.activeLine || 1;
  let target = bms[0];
  if (dir > 0) {
    target = bms.find((n) => n > cur) ?? bms[0];
  } else {
    target = [...bms].reverse().find((n) => n < cur) ?? bms[bms.length - 1];
  }
  jumpToEditorLine(target);
}

function clearFileBookmarks() {
  const tab = getActiveTab();
  if (!tab || tab.isBinary) return;
  getTabBookmarks(tab).clear();
  updateActiveLineAndGutter();
  toast('Cleared all bookmarks in active file');
}

// --- Chrome-Style Tab Pinning, Drag-and-Drop Reordering & Coloured Tab Groups ---
const TAB_GROUP_COLORS = [
  { id: 'blue',   label: 'Blue',   hex: '#4fa3ff' },
  { id: 'purple', label: 'Purple', hex: '#bd93f9' },
  { id: 'green',  label: 'Green',  hex: '#50fa7b' },
  { id: 'orange', label: 'Orange', hex: '#ffb86c' },
  { id: 'pink',   label: 'Pink',   hex: '#ff79c6' },
  { id: 'red',    label: 'Red',    hex: '#ff6b6b' },
  { id: 'yellow', label: 'Yellow', hex: '#f1fa8c' },
  { id: 'cyan',   label: 'Cyan',   hex: '#8be9fd' },
  { id: 'grey',   label: 'Grey',   hex: '#9aa0a6' },
];
let _draggedTabPath = null;
let _activeGroupCtxMenu = null;

function closeTabGroupMenu() {
  if (_activeGroupCtxMenu) {
    _activeGroupCtxMenu.remove();
    _activeGroupCtxMenu = null;
  }
}

function getTabGroupById(gid) {
  return (state.tabGroups || []).find((g) => g.id === gid) || null;
}

function pruneEmptyTabGroups() {
  const used = new Set(state.openTabs.map((t) => t.groupId).filter(Boolean));
  state.tabGroups = (state.tabGroups || []).filter((g) => used.has(g.id));
}

function normalizeTabOrderPinnedFirst() {
  const pinned = state.openTabs.filter((t) => t.pinned);
  const unpinned = state.openTabs.filter((t) => !t.pinned);
  state.openTabs = [...pinned, ...unpinned];
}

function togglePinTab(tabPath) {
  const tab = state.openTabs.find((t) => t.path === tabPath);
  if (!tab) return;
  tab.pinned = !tab.pinned;
  if (tab.pinned) tab.groupId = null;
  normalizeTabOrderPinnedFirst();
  pruneEmptyTabGroups();
  renderTabs();
  toast(tab.pinned ? `📌 Pinned “${tab.name}”` : `Unpinned “${tab.name}”`);
}

function moveTabBy(tabPath, delta) {
  const idx = state.openTabs.findIndex((t) => t.path === tabPath);
  if (idx === -1) return;
  const next = idx + delta;
  if (next < 0 || next >= state.openTabs.length) return;
  if (Boolean(state.openTabs[idx].pinned) !== Boolean(state.openTabs[next].pinned)) return;
  const [moved] = state.openTabs.splice(idx, 1);
  state.openTabs.splice(next, 0, moved);
  renderTabs();
}

function createGroupForTab(tabPath) {
  const tab = state.openTabs.find((t) => t.path === tabPath);
  if (!tab) return;
  const name = window.prompt('Name for new Tab Group (e.g. Chapters, Styles, Research):', 'Chapters');
  if (name === null) return;
  const cleanName = name.trim() || `Group ${(state.tabGroups.length || 0) + 1}`;
  const palette = TAB_GROUP_COLORS[(state.tabGroups.length || 0) % TAB_GROUP_COLORS.length];
  const grp = {
    id: `grp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: cleanName,
    color: palette.hex,
    collapsed: false,
  };
  state.tabGroups.push(grp);
  tab.pinned = false;
  tab.groupId = grp.id;
  normalizeTabOrderPinnedFirst();
  renderTabs();
  toast(`🎨 Added “${tab.name}” to group “${grp.name}”`);
}

function addTabToGroup(tabPath, groupId) {
  const tab = state.openTabs.find((t) => t.path === tabPath);
  const grp = getTabGroupById(groupId);
  if (!tab || !grp) return;
  tab.pinned = false;
  tab.groupId = grp.id;
  grp.collapsed = false;
  // Move tab adjacent to its group's members so the group stays visually contiguous
  const curIdx = state.openTabs.indexOf(tab);
  if (curIdx >= 0) state.openTabs.splice(curIdx, 1);
  let lastMemberIdx = -1;
  for (let i = 0; i < state.openTabs.length; i++) {
    if (state.openTabs[i].groupId === grp.id) lastMemberIdx = i;
  }
  if (lastMemberIdx >= 0) state.openTabs.splice(lastMemberIdx + 1, 0, tab);
  else state.openTabs.push(tab);
  normalizeTabOrderPinnedFirst();
  pruneEmptyTabGroups();
  renderTabs();
  toast(`Moved “${tab.name}” → group “${grp.name}”`);
}

function removeTabFromGroup(tabPath) {
  const tab = state.openTabs.find((t) => t.path === tabPath);
  if (!tab || !tab.groupId) return;
  const grp = getTabGroupById(tab.groupId);
  tab.groupId = null;
  pruneEmptyTabGroups();
  renderTabs();
  toast(`Removed “${tab.name}” from ${grp ? `“${grp.name}”` : 'group'}`);
}

function openTabGroupContextMenu(e, grp) {
  e.preventDefault();
  e.stopPropagation();
  closeTabGroupMenu();
  const menu = document.createElement('div');
  menu.className = 'editor-ctx-menu tab-ctx-menu';
  menu.innerHTML = `
    <div class="editor-ctx-head">Tab Group · ${escapeHTML(grp.name)}</div>
    <div style="display:flex;gap:5px;padding:6px 10px;flex-wrap:wrap" id="tg-swatches">
      ${TAB_GROUP_COLORS.map((c) => `<button type="button" data-tg-col="${c.hex}" title="${c.label}" style="width:16px;height:16px;border-radius:50%;border:${grp.color === c.hex ? '2px solid #fff' : '1px solid rgba(0,0,0,0.35)'};background:${c.hex};cursor:pointer;padding:0"></button>`).join('')}
    </div>
    <button type="button" class="editor-ctx-item" id="tg-rename">✎ Rename Group…</button>
    <button type="button" class="editor-ctx-item" id="tg-toggle">${grp.collapsed ? '▸ Expand Group' : '▾ Collapse Group'}</button>
    <div class="editor-ctx-sep"></div>
    <button type="button" class="editor-ctx-item" id="tg-ungroup">✕ Ungroup All Tabs</button>
    <button type="button" class="editor-ctx-item" id="tg-close">✕ Close All Tabs in Group</button>
  `;
  document.body.appendChild(menu);
  _activeGroupCtxMenu = menu;
  const r = menu.getBoundingClientRect();
  menu.style.left = `${Math.min(window.innerWidth - r.width - 8, Math.max(8, e.clientX))}px`;
  menu.style.top = `${Math.min(window.innerHeight - r.height - 8, Math.max(8, e.clientY))}px`;

  const onOutside = (ev) => {
    if (_activeGroupCtxMenu && !_activeGroupCtxMenu.contains(ev.target)) {
      closeTabGroupMenu();
      document.removeEventListener('mousedown', onOutside);
    }
  };
  setTimeout(() => document.addEventListener('mousedown', onOutside), 0);

  menu.querySelectorAll('[data-tg-col]').forEach((sw) => {
    sw.addEventListener('mousedown', (ev) => {
      ev.preventDefault();
      grp.color = sw.dataset.tgCol;
      closeTabGroupMenu();
      renderTabs();
    });
  });
  menu.querySelector('#tg-rename')?.addEventListener('mousedown', (ev) => {
    ev.preventDefault();
    closeTabGroupMenu();
    const next = window.prompt('Rename Tab Group:', grp.name);
    if (next && next.trim()) {
      grp.name = next.trim();
      renderTabs();
      toast(`Renamed group → “${grp.name}”`);
    }
  });
  menu.querySelector('#tg-toggle')?.addEventListener('mousedown', (ev) => {
    ev.preventDefault();
    grp.collapsed = !grp.collapsed;
    closeTabGroupMenu();
    renderTabs();
  });
  menu.querySelector('#tg-ungroup')?.addEventListener('mousedown', (ev) => {
    ev.preventDefault();
    state.openTabs.forEach((t) => { if (t.groupId === grp.id) t.groupId = null; });
    pruneEmptyTabGroups();
    closeTabGroupMenu();
    renderTabs();
    toast(`Ungrouped “${grp.name}”`);
  });
  menu.querySelector('#tg-close')?.addEventListener('mousedown', (ev) => {
    ev.preventDefault();
    state.openTabs = state.openTabs.filter((t) => t.groupId !== grp.id);
    if (!state.openTabs.some((t) => t.path === state.activeTabPath)) {
      state.activeTabPath = state.openTabs[0]?.path || null;
    }
    pruneEmptyTabGroups();
    closeTabGroupMenu();
    renderTabs();
    renderActiveEditor();
    updateStatusBar();
    toast(`Closed tab group “${grp.name}”`);
  });
}

// --- Editor Rendering & Sync ---
function renderTabs() {
  const bar = $('tabs-bar');
  if (!bar) return;
  bar.classList.toggle('tabs-truncated', state.truncateTabs !== false);
  bar.style.setProperty('--tab-max-width', `${state.tabMaxWidth || 168}px`);
  bar.innerHTML = '';
  normalizeTabOrderPinnedFirst();
  pruneEmptyTabGroups();

  let lastRenderedGroupId = null;
  for (const tab of state.openTabs) {
    const grp = (!tab.pinned && tab.groupId) ? getTabGroupById(tab.groupId) : null;
    if (grp && grp.id !== lastRenderedGroupId) {
      const members = state.openTabs.filter((t) => t.groupId === grp.id);
      const pill = document.createElement('div');
      pill.className = `tab-group-pill${grp.collapsed ? ' collapsed' : ''}`;
      pill.style.setProperty('--tab-group-color', grp.color);
      pill.title = `${grp.name} (${members.length} tab${members.length === 1 ? '' : 's'}) · Click to ${grp.collapsed ? 'expand' : 'collapse'} · Right-click for options`;
      pill.innerHTML = `<span>${grp.collapsed ? '▸' : '▾'} ${escapeHTML(grp.name)}</span>${grp.collapsed ? `<span class="tab-group-count">${members.length}</span>` : ''}`;
      pill.addEventListener('click', () => {
        grp.collapsed = !grp.collapsed;
        renderTabs();
      });
      pill.addEventListener('contextmenu', (e) => openTabGroupContextMenu(e, grp));
      pill.addEventListener('dragover', (e) => {
        if (!_draggedTabPath) return;
        e.preventDefault();
        pill.classList.add('tab-drag-over');
      });
      pill.addEventListener('dragleave', () => pill.classList.remove('tab-drag-over'));
      pill.addEventListener('drop', (e) => {
        e.preventDefault();
        pill.classList.remove('tab-drag-over');
        if (_draggedTabPath) addTabToGroup(_draggedTabPath, grp.id);
      });
      bar.appendChild(pill);
    }
    lastRenderedGroupId = grp ? grp.id : null;
    if (grp && grp.collapsed && tab.path !== state.activeTabPath) {
      continue;
    }

    const el = document.createElement('div');
    el.draggable = true;
    el.className = `tab-item ${tab.path === state.activeTabPath ? 'active' : ''}${tab.customWidth ? ' tab-custom-width' : ''}${tab.pinned ? ' tab-pinned' : ''}${grp ? ' tab-in-group' : ''}`;
    if (grp) {
      el.style.setProperty('--tab-group-color', grp.color);
    }
    if (tab.customWidth && !tab.pinned) {
      el.style.width = `${tab.customWidth}px`;
      el.style.maxWidth = `${tab.customWidth}px`;
    }
    el.title = `${tab.pinned ? '📌 Pinned · ' : ''}${grp ? `[${grp.name}] ` : ''}${tab.path && !tab.path.includes('::') ? tab.path : tab.name}`;
    el.innerHTML = `
      ${tab.pinned ? '<span class="tab-pin-ico" title="Pinned tab (right-click to unpin)">📌</span>' : ''}
      ${getFileIconHTML(tab.ext, false, false, tab.kind || '')}
      <span class="tab-label">${escapeHTML(tab.name)}</span>
      ${tab.dirty ? '<span class="tab-dirty" title="Unsaved changes"></span>' : ''}
      <button class="tab-close" title="Close">×</button>
      <div class="tab-resize-handle" title="Drag right edge to resize tab width (Shift+Drag resizes all tabs · Double-click to reset)"></div>
    `;

    // Chrome-style HTML5 Drag-and-Drop Tab Reordering
    el.addEventListener('dragstart', (e) => {
      if (e.target && e.target.classList?.contains('tab-resize-handle')) {
        e.preventDefault();
        return;
      }
      _draggedTabPath = tab.path;
      el.classList.add('tab-dragging');
      if (e.dataTransfer) {
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', tab.path);
      }
    });
    el.addEventListener('dragend', () => {
      _draggedTabPath = null;
      el.classList.remove('tab-dragging');
      bar.querySelectorAll('.tab-drag-over-left,.tab-drag-over-right').forEach((n) => n.classList.remove('tab-drag-over-left', 'tab-drag-over-right'));
    });
    el.addEventListener('dragover', (e) => {
      if (!_draggedTabPath || _draggedTabPath === tab.path) return;
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      const isRight = (e.clientX - rect.left) > rect.width / 2;
      el.classList.toggle('tab-drag-over-left', !isRight);
      el.classList.toggle('tab-drag-over-right', isRight);
    });
    el.addEventListener('dragleave', () => {
      el.classList.remove('tab-drag-over-left', 'tab-drag-over-right');
    });
    el.addEventListener('drop', (e) => {
      e.preventDefault();
      const wasRight = el.classList.contains('tab-drag-over-right');
      el.classList.remove('tab-drag-over-left', 'tab-drag-over-right');
      if (!_draggedTabPath || _draggedTabPath === tab.path) return;
      const fromIdx = state.openTabs.findIndex((t) => t.path === _draggedTabPath);
      const toIdx = state.openTabs.findIndex((t) => t.path === tab.path);
      if (fromIdx === -1 || toIdx === -1) return;
      const dragged = state.openTabs[fromIdx];
      // Dropping an unpinned tab onto a grouped tab inherits its group; dropping onto ungrouped leaves group
      if (!dragged.pinned && !tab.pinned) {
        dragged.groupId = tab.groupId || null;
      }
      state.openTabs.splice(fromIdx, 1);
      let insertAt = state.openTabs.findIndex((t) => t.path === tab.path);
      if (wasRight) insertAt++;
      state.openTabs.splice(insertAt, 0, dragged);
      normalizeTabOrderPinnedFirst();
      pruneEmptyTabGroups();
      renderTabs();
    });

    // Interactive right-edge drag resize handle (↔ ew-resize cursor)
    const handle = el.querySelector('.tab-resize-handle');
    handle?.addEventListener('dblclick', (e) => {
      e.stopPropagation();
      delete tab.customWidth;
      renderTabs();
    });
    handle?.addEventListener('mousedown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const startX = e.clientX;
      const startW = el.getBoundingClientRect().width;
      const resizeAll = e.shiftKey;
      el.classList.add('tab-resizing');
      document.body.classList.add('resizing-tab-width');

      const onMove = (ev) => {
        const nextW = Math.max(72, Math.min(420, Math.round(startW + (ev.clientX - startX))));
        if (resizeAll) {
          state.tabMaxWidth = Math.max(96, Math.min(320, nextW));
          bar.style.setProperty('--tab-max-width', `${state.tabMaxWidth}px`);
          const lbl = $('set-tab-max-w-val');
          if (lbl) lbl.textContent = `${state.tabMaxWidth}px`;
          const slider = $('set-tab-max-w');
          if (slider) slider.value = String(state.tabMaxWidth);
        } else {
          tab.customWidth = nextW;
          el.classList.add('tab-custom-width');
          el.style.width = `${nextW}px`;
          el.style.maxWidth = `${nextW}px`;
        }
      };
      const onUp = () => {
        el.classList.remove('tab-resizing');
        document.body.classList.remove('resizing-tab-width');
        window.removeEventListener('mousemove', onMove);
        window.removeEventListener('mouseup', onUp);
        if (resizeAll) {
          applyTabTruncationSettings(state.truncateTabs, state.tabMaxWidth, true);
        }
      };
      window.addEventListener('mousemove', onMove);
      window.addEventListener('mouseup', onUp);
    });

    el.addEventListener('contextmenu', (e) => {
      openTabContextMenu(e, tab, {
        getOpenTabs: () => state.openTabs,
        getTabGroups: () => state.tabGroups,
        getDefaultTabWidth: () => state.tabMaxWidth || 168,
        togglePinTab,
        moveTabBy,
        createGroupForTab,
        addTabToGroup,
        removeTabFromGroup,
        closeTab,
        closeOtherTabs: (keepPath) => {
          state.openTabs = state.openTabs.filter((t) => t.path === keepPath || t.pinned);
          state.activeTabPath = keepPath;
          renderTabs();
          renderActiveEditor();
        },
        closeTabsLeft: (targetPath) => {
          const i = state.openTabs.findIndex((t) => t.path === targetPath);
          if (i <= 0) return;
          state.openTabs = state.openTabs.filter((t, idx) => idx >= i || t.pinned);
          if (!state.openTabs.some((t) => t.path === state.activeTabPath)) {
            state.activeTabPath = targetPath;
          }
          renderTabs();
          renderActiveEditor();
        },
        closeTabsRight: (targetPath) => {
          const i = state.openTabs.findIndex((t) => t.path === targetPath);
          if (i < 0 || i >= state.openTabs.length - 1) return;
          state.openTabs = state.openTabs.filter((t, idx) => idx <= i || t.pinned);
          if (!state.openTabs.some((t) => t.path === state.activeTabPath)) {
            state.activeTabPath = targetPath;
          }
          renderTabs();
          renderActiveEditor();
        },
        closeTabsByFiletype: (ftKey, ftLabel) => {
          const getKey = (t) => {
            if (t.kind && t.kind !== 'file') return `kind:${t.kind}`;
            const ex = String(t.ext || '').toLowerCase();
            if (ex) return `ext:${ex}`;
            const m = String(t.name || '').match(/(\.[a-z0-9]+)$/i);
            return m ? `ext:${m[1].toLowerCase()}` : 'ext:plain';
          };
          const before = state.openTabs.length;
          state.openTabs = state.openTabs.filter((t) => t.pinned || getKey(t) !== ftKey);
          if (!state.openTabs.some((t) => t.path === state.activeTabPath)) {
            state.activeTabPath = state.openTabs[0]?.path || null;
          }
          renderTabs();
          renderActiveEditor();
          toast(`Closed ${before - state.openTabs.length} ${ftLabel} tab(s)`);
        },
        closeSavedTabs: () => {
          const before = state.openTabs.length;
          state.openTabs = state.openTabs.filter((t) => t.dirty || t.pinned);
          if (!state.openTabs.some((t) => t.path === state.activeTabPath)) {
            state.activeTabPath = state.openTabs[0]?.path || null;
          }
          renderTabs();
          renderActiveEditor();
          toast(`Closed ${before - state.openTabs.length} saved tab(s)`);
        },
        cloneTab: (srcTab) => {
          const cloneSeq = (state._cloneSeq || 0) + 1;
          state._cloneSeq = cloneSeq;
          const clonePath = `clone::${cloneSeq}::${srcTab.path}`;
          const cloned = {
            ...srcTab,
            path: clonePath,
            sourcePath: srcTab.sourcePath || srcTab.path,
            name: `${srcTab.name} (Clone #${cloneSeq})`,
            content: srcTab.content || '',
            savedContent: srcTab.savedContent || '',
            dirty: false,
            pinned: false,
            groupId: srcTab.groupId || null,
            _proofReport: null,
          };
          const idx = state.openTabs.findIndex((t) => t.path === srcTab.path);
          state.openTabs.splice(idx >= 0 ? idx + 1 : state.openTabs.length, 0, cloned);
          state.activeTabPath = cloned.path;
          renderTabs();
          renderActiveEditor();
          toast(`Cloned “${srcTab.name}” — right-click either tab to compare side-by-side!`);
        },
        openCompareSplit: (leftTab, rightTab, mode = 'diff') => {
          const cmpPath = `compare::${Date.now()}`;
          const cmpTab = {
            path: cmpPath,
            name: `◫ ${leftTab.name} ⇄ ${rightTab ? rightTab.name : 'Snapshot'}`,
            ext: '.diff',
            kind: 'compare',
            dirty: false,
            compareState: {
              mode,
              leftPath: leftTab.path,
              rightPath: rightTab ? rightTab.path : '__snapshot__',
              leftTitle: leftTab.name,
              rightTitle: rightTab ? rightTab.name : `${leftTab.name} (Snapshot)`,
              leftText: leftTab.content || '',
              rightText: rightTab ? (rightTab.content || '') : (leftTab.savedContent || leftTab.content || ''),
              ignoreWS: false,
              onlyDiffs: false,
              syncScroll: true,
              diffCursor: -1,
            },
          };
          state.openTabs.push(cmpTab);
          state.activeTabPath = cmpTab.path;
          renderTabs();
          renderActiveEditor();
        },
        setTabWidth: (t, px, applyAll) => {
          if (applyAll) {
            state.tabMaxWidth = px;
            state.openTabs.forEach((ot) => { delete ot.customWidth; });
            api.setSetting('tabMaxWidth', String(px)).catch(() => {});
            toast(`Set all tab widths to ${px}px`);
          } else {
            t.customWidth = px;
            toast(`Resized “${t.name}” tab to ${px}px`);
          }
          renderTabs();
        },
        resetTabWidths: (t) => {
          delete t.customWidth;
          state.tabMaxWidth = 168;
          state.openTabs.forEach((ot) => { delete ot.customWidth; });
          api.setSetting('tabMaxWidth', '168').catch(() => {});
          renderTabs();
          toast('Reset all tab widths to default (168px)');
        },
      });
    });

    el.addEventListener('click', (e) => {
      if (e.target.classList.contains('tab-resize-handle')) return;
      if (e.target.classList.contains('tab-close')) {
        closeTab(tab.path);
        return;
      }
      state.activeTabPath = tab.path;
      if (!tab.isBinary && (!tab.kind || tab.kind === 'file')) state.lastCodeTabPath = tab.path;
      renderTabs();
      renderActiveEditor();
      renderSidebar();
      updateStatusBar();
    });
    bar.appendChild(el);
  }
  updateTitlePill();
  refreshCommandBar();
}

function renderActiveEditor(jumpLine = 0, jumpCol = 0, jumpEndCol = 0) {
  const tab = getActiveTab();
  const welcome = $('welcome-view');
  const codeWrap = $('code-editor-wrap');
  const binView = $('binary-view');
  const specialView = $('special-tab-view');
  const breadcrumb = $('breadcrumb-bar');

  if (!tab) {
    welcome.classList.remove('hidden');
    codeWrap.classList.add('hidden');
    binView.classList.add('hidden');
    specialView.classList.add('hidden');
    $('find-widget').classList.add('hidden');
    $('preflight-strip')?.classList.add('hidden');
    $('sticky-scope-bar')?.classList.add('hidden');
    $('editor-lightbulb')?.classList.add('hidden');
    breadcrumb.textContent = state.project ? state.project.name : 'Welcome';
    togglePreviewPane(false);
    renderWelcome();
    return;
  }

  welcome.classList.add('hidden');

  if (tab.kind === 'epub-reader' || tab.kind === 'pdf-reader' || tab.kind === 'cbz-reader' || tab.kind === 'xps-reader' || tab.kind === 'regex-lab' || tab.kind === 'css-ref' || tab.kind === 'md-reader' || tab.kind === 'sqlite' || tab.kind === 'library' || tab.kind === 'font-preview' || tab.kind === 'image-preview' || tab.kind === 'font-studio' || tab.kind === 'charmap' || tab.kind === 'notes' || tab.kind === 'esperanto' || tab.kind === 'pdf-tools' || tab.kind === 'scan-ocr' || tab.kind === 'git' || tab.kind === 'onix' || tab.kind === 'sigil-tools' || tab.kind === 'vellum-studio' || tab.kind === 'power-plugins' || tab.kind === 'business-crm' || tab.kind === 'help' || tab.kind === 'compare') {
    codeWrap.classList.add('hidden');
    binView.classList.add('hidden');
    $('find-widget').classList.add('hidden');
    $('preflight-strip')?.classList.add('hidden');
    $('sticky-scope-bar')?.classList.add('hidden');
    $('editor-lightbulb')?.classList.add('hidden');
    specialView.classList.remove('hidden');
    togglePreviewPane(false);
    const specialBC = {
      'epub-reader': `EPUB Reader › ${tab.epubBook?.filePath || tab.name}`,
      'pdf-reader': `PDF Studio (Native PDFium) › ${tab.pdfDoc?.filePath || tab.name}`,
      'cbz-reader': `CBZ Comic Reader › ${tab.cbzDoc?.filePath || tab.name}`,
      'xps-reader': `XPS / OpenXPS Reader › ${tab.xpsDoc?.filePath || tab.name}`,
      'font-preview': `Font Previewer › ${tab.fontInfo?.filePath || tab.name}`,
      'font-studio': 'Studio › Editor Font Studio (Monospace)',
      'charmap': 'Studio › Unicode Character Map & HTML Entities',
      'notes': 'Studio › Notes (OneNote-Style · SQLite)',
      'image-preview': `Image Previewer › ${tab.imageInfo?.filePath || tab.name}`,
      'library': `Studio › Library › ${tab.libState?.collection === 'pdf' ? 'PDF Collection' : 'EPUB Library'}`,
      'sqlite': `SQLite 3 Explorer (Read-Only) › ${tab.dbInfo?.filePath || tab.name}`,
      'md-reader': `Markdown Reader (Sans-Serif) › ${tab.sourcePath || tab.name}`,
      'css-ref': 'Studio › CSS Reference (W3C EPUB 3.3 & Mozilla MDN)',
      'regex-lab': 'Studio › Go RE2 Regex Lab & Reference',
      'esperanto': 'Studio › Multi-Language Dictionaries & Esperanto 101',
      'pdf-tools': 'Studio › Offline PDF Toolkit (Acrobat / iLovePDF Replacement)',
      'scan-ocr': 'Studio › Scan & OCR (Acquire & Proof + Tesseract)',
      'git': 'Studio › Git & GitHub Source Control',
      'onix': 'Studio › ONIX for Books 3.0 Generator',
      'sigil-tools': 'Studio › Sigil Book Tools (Reports, Saved Searches, Clips, Auto-TOC, Split & Merge)',
      'vellum-studio': 'Studio › Vellum Book Style Studio (Named Styles, Front/Back Matter, Special Blocks & Store Profiles)',
      'power-plugins': 'Studio › Native Power Plugins Hub (TODO Tree, Access-Aide, TagMechanic, XPath, Typogrify, Proofing Queue)',
      'business-crm': 'Studio › Business Management (1-Page Marketing, ITILv5, Cyber Essentials & ISO 9001)',
      'help': 'Studio › Comprehensive Help & Micropublisher Handbook',
    };
    breadcrumb.textContent = specialBC[tab.kind] || tab.name;

    const hooks = {
      toast,
      getSetting: (k) => state.settings?.[k],
      openFile: (p) => openFile(p),
      openFileAtLine: async (p, line) => {
        await openFile(p);
        if (Number(line) > 0) setTimeout(() => jumpToEditorLine(Number(line)), 60);
      },
      openEPUB: (p) => openEPUBInReaderTab(p),
      openPDF: (p) => openPDFInReaderTab(p),
      showDiagnostics: (diags, label) => {
        state.diagnostics = diags || [];
        renderProblems();
        selectPanelTab('problems');
        toast(`Validated ${label}: ${state.diagnostics.length} diagnostic(s)`);
      },
      convertMarkdownPath: async (relPath) => {
        const src = state.openTabs.find((t) => t.path === relPath);
        if (src) {
          state.activeTabPath = src.path;
          await convertActiveMarkdown();
        }
      },
      getMarkdownSource: (relPath) => {
        const src = state.openTabs.find((t) => t.path === relPath && (!t.kind || t.kind === 'file'));
        return src ? src.content : tab.mdContent || '';
      },
      getProjectPath: () => state.project?.path || '',
      getLastCodeTabContent: () => {
        const ct = state.openTabs.find((t) => t.path === state.lastCodeTabPath && !t.isBinary && (!t.kind || t.kind === 'file'));
        return ct ? ct.content : null;
      },
      applyToLastCodeTab: (newText) => {
        const ct = state.openTabs.find((t) => t.path === state.lastCodeTabPath && !t.isBinary && (!t.kind || t.kind === 'file'));
        if (!ct) return false;
        ct.content = newText;
        ct.dirty = ct.content !== ct.savedContent;
        ct.wordCount = countEditorWords(ct.content, ct.ext);
        renderTabs();
        return true;
      },
      getLastXHTMLPath: () => {
        const xt = state.openTabs.find((t) => (!t.kind || t.kind === 'file') && ['.xhtml', '.html', '.htm'].includes((t.ext || '').toLowerCase()));
        return xt ? xt.path : '';
      },
      applyRegexToAllOpenTabs: (opts) => applyRegexToAllOpenTabs(opts),
      insertIntoLastCodeTab: (snippet) => {
        const ct = state.openTabs.find((t) => t.path === state.lastCodeTabPath && !t.isBinary && (!t.kind || t.kind === 'file'));
        if (!ct) return false;
        ct.content = ct.content + snippet;
        ct.dirty = ct.content !== ct.savedContent;
        renderTabs();
        return true;
      },
      runHelpAction: (act) => {
        if (act === 'library') openLibraryTab();
        else if (act === 'rulelist') showPreflightRulelistModal();
        else if (act === 'dict') { openDictionariesTab(); const t = state.openTabs.find((x) => x.kind === 'esperanto'); if (t) { t.dictState = { ...(t.dictState || {}), sub: 'eo-vortaro', lang: 'eo', eoWord: 'pomarbaro', query: 'pomarbaro', loaded: false }; renderActiveEditor(); } }
        else if (act === 'koine') { openDictionariesTab(); const t = state.openTabs.find((x) => x.kind === 'esperanto'); if (t) { t.dictState = { ...(t.dictState || {}), sub: 'koine', loaded: false }; renderActiveEditor(); } }
        else if (act === 'coptic') { openDictionariesTab(); const t = state.openTabs.find((x) => x.kind === 'esperanto'); if (t) { t.dictState = { ...(t.dictState || {}), sub: 'coptic', loaded: false }; renderActiveEditor(); } }
        else if (act === 'web-bible') openScripturePanel('Judges 5:25');
        else if (act === 'marc-relators') openMARCRelatorsModal();
        else if (act === 'onix') openONIXTab();
        else if (act === 'project-dict') { openDictionariesTab(); const t = state.openTabs.find((x) => x.kind === 'esperanto'); if (t) { t.dictState = { ...(t.dictState || {}), sub: 'project', loaded: false }; renderActiveEditor(); } }
        else if (act === 'charmap') openCharMapTab();
        else if (act === 'onix') openONIXTab();
        else if (act === 'scan') openScanOCRTab();
        else if (act === 'cssref') openCSSRefTab();
        else if (act === 'pdftools') openPDFToolkitTab();
      },
      openExternalURL: (url) => api.openExternalURL(url).catch(() => {}),
      openProjectByPath: (dirPath) => switchToProjectPath(dirPath),
      buildActiveProject: () => handleBuildEPUB(),
      openONIXStudio: () => openONIXTab(),
      openGitStudio: () => openGitTab(),
      openSidebarView: (view) => {
        state.activeView = view;
        document.querySelectorAll('.act-btn[data-view]').forEach((b) => b.classList.toggle('active', b.dataset.view === view));
        renderSidebar();
      },
      openSourceDoc: async (relPath) => {
        try {
          const full = await api.resolveBundledDocPath(relPath);
          const low = full.toLowerCase();
          if (low.endsWith('.pdf')) await openPDFInReaderTab(full);
          else if (low.endsWith('.epub')) await openEPUBInReaderTab(full);
          else await openFile(full);
        } catch (err) {
          toast(`Could not open ${relPath}: ${err}`);
        }
      },
      onOpenLiveChapterSource: async (href, findSnippet = '') => {
        if (!state.project || !href) return;
        const cleanHref = String(href).replace(/^\/+/, '');
        const cands = [cleanHref];
        const opf = tab.epubBook?.opfDir || '';
        if (opf && cleanHref.toLowerCase().startsWith(opf.toLowerCase() + '/')) {
          cands.push(cleanHref.slice(opf.length + 1));
        }
        const rootFolder = state.project.metadata?.rootFolder || '';
        if (rootFolder) {
          cands.push(`${rootFolder}/${cleanHref}`);
          if (opf && cleanHref.toLowerCase().startsWith(opf.toLowerCase() + '/')) {
            cands.push(`${rootFolder}/${cleanHref.slice(opf.length + 1)}`);
          }
        }
        // Also search project tree by basename fallback
        const baseName = cleanHref.split('/').pop()?.toLowerCase() || '';
        const findInTree = (nodes) => {
          for (const n of nodes || []) {
            if (!n.isDir && n.name.toLowerCase() === baseName) return n.path;
            if (n.children) { const r = findInTree(n.children); if (r) return r; }
          }
          return '';
        };
        const treeMatch = findInTree(state.project.tree);
        if (treeMatch) cands.push(treeMatch);
        let openedPath = '';
        for (const c of Array.from(new Set(cands))) {
          try {
            await openFile(c);
            openedPath = c;
            break;
          } catch (_) {}
        }
        if (!openedPath) {
          toast(`Could not locate chapter XHTML "${cleanHref}" in project`);
          return;
        }
        if (findSnippet) {
          const active = getActiveTab();
          const probe = findSnippet.slice(0, 32).trim();
          if (active && active.content && probe) {
            const idx = active.content.indexOf(probe);
            if (idx >= 0) {
              const ln = active.content.slice(0, idx).split('\n').length;
              jumpToEditorLine(ln);
            }
          }
        }
        toast(`Opened ${openedPath} in Code Editor`);
      },
      onOpenLiveCSS: async (className = '') => {
        if (!state.project) return;
        const cssFile = (state.cssSymbols?.files && state.cssSymbols.files[0]) || findFirstCSSPath(state.project.tree);
        if (!cssFile) {
          toast('No .css stylesheet found in this project');
          return;
        }
        await openFile(cssFile);
        if (className) {
          const active = getActiveTab();
          const m = active?.content ? active.content.match(new RegExp(`\\.${className.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`)) : null;
          if (m && m.index >= 0) {
            jumpToEditorLine(active.content.slice(0, m.index).split('\n').length);
          }
        }
      },
      onReloadLiveSimulator: async (keepChapterIdx = 0) => {
        try {
          const fresh = await api.openLiveEPUBSimulator();
          if (!fresh) return;
          tab.epubBook = fresh;
          if (tab.readerState) {
            tab.readerState.chapterIdx = Math.min(keepChapterIdx, Math.max(0, fresh.chapters.length - 1));
          }
          renderActiveEditor();
          toast('Reloaded live project chapters & CSS from disk');
        } catch (err) {
          toast(`Reload failed: ${err}`);
        }
      },
    };

    if (tab.kind === 'epub-reader') renderEPUBReaderTab(specialView, tab, hooks);
    else if (tab.kind === 'pdf-reader') renderPDFReaderTab(specialView, tab, hooks);
    else if (tab.kind === 'cbz-reader') renderCBZReaderTab(specialView, tab, hooks);
    else if (tab.kind === 'xps-reader') renderXPSReaderTab(specialView, tab, hooks);
    else if (tab.kind === 'font-preview') renderFontPreviewTab(specialView, tab, hooks);
    else if (tab.kind === 'font-studio') renderFontStudioTab(specialView, tab);
    else if (tab.kind === 'charmap') renderCharMapTab(specialView, tab, hooks);
    else if (tab.kind === 'notes') renderNotesTab(specialView, tab, hooks);
    else if (tab.kind === 'esperanto') renderDictionariesTab(specialView, tab, hooks);
    else if (tab.kind === 'pdf-tools') renderPDFToolkitTab(specialView, tab, hooks);
    else if (tab.kind === 'scan-ocr') renderScanOCRTab(specialView, tab, hooks);
    else if (tab.kind === 'git') renderGitTab(specialView, tab, hooks);
    else if (tab.kind === 'onix') renderONIXTab(specialView, tab, hooks);
    else if (tab.kind === 'sigil-tools') renderSigilToolsTab(specialView, tab, {
      ...hooks,
      openFile: (rel) => openFile(rel),
      refreshProject: () => refreshWorkspaceInBackground(),
      getLastCodeFilePath: () => state.lastCodeTabPath || '',
      reloadOpenFiles: async () => {
        for (const t of state.openTabs) {
          if (!t.isBinary && (!t.kind || t.kind === 'file')) {
            const fresh = await api.readFile(t.path).catch(() => null);
            if (fresh && typeof fresh.content === 'string') {
              t.content = fresh.content;
              t.savedContent = fresh.content;
              t.dirty = false;
            }
          }
        }
        renderTabs();
      },
      applyClipTemplate: (clip) => applyStudioClipToEditor(clip),
      splitActiveChapter: () => handleSplitChapterAtCursor(),
    });
    else if (tab.kind === 'vellum-studio') renderVellumStudioTab(specialView, tab, {
      ...hooks,
      openFile: (rel) => openFile(rel),
      refreshProject: () => refreshWorkspaceInBackground(),
      insertBlockXHTML: (name, xhtml) => applyStudioClipToEditor({ name, template: xhtml }),
    });
    else if (tab.kind === 'power-plugins') renderPowerPluginsTab(specialView, tab, {
      ...hooks,
      openFile: (rel, line = 1, col = 1) => openFile(rel, line, col),
      refreshProject: () => refreshWorkspaceInBackground(),
      getActiveCodePath: () => state.lastCodeTabPath || '',
      getProofingLang: () => state.proofingLang || 'auto',
      formatActiveXML: (lin) => formatActiveXMLInEditor(lin),
    });
    else if (tab.kind === 'business-crm') renderBusinessCRMTab(specialView, tab, hooks);
    else if (tab.kind === 'help') renderHelpCenterTab(specialView, tab, hooks);
    else if (tab.kind === 'image-preview') renderImagePreviewTab(specialView, tab, hooks);
    else if (tab.kind === 'library') renderLibraryTab(specialView, tab, hooks);
    else if (tab.kind === 'sqlite') renderSQLiteViewerTab(specialView, tab, hooks);
    else if (tab.kind === 'md-reader') renderMarkdownReaderTab(specialView, tab, hooks);
    else if (tab.kind === 'css-ref') renderCSSReferenceTab(specialView, tab, hooks);
    else if (tab.kind === 'compare') {
      renderCompareSplitTab(specialView, tab, {
        getOpenTabs: () => state.openTabs,
        onTabMutated: () => { renderTabs(); updateStatusBar(); },
        saveSpecificTab: async (target) => {
          if (!target || target.path.startsWith('clone::')) {
            toast('Cloned tabs are scratch views — copy edits back to the original file to save');
            return;
          }
          try {
            await api.saveFile(target.path, target.content);
            target.savedContent = target.content;
            target.dirty = false;
            renderTabs();
            toast(`Saved ${target.name}`);
          } catch (err) {
            toast(`Save failed: ${err}`);
          }
        },
        toast,
      });
    }
    else renderRegexLabTab(specialView, tab, hooks);
    return;
  }

  specialView.classList.add('hidden');
  breadcrumb.textContent = tab.path.split('/').join(' › ');

  if (tab.isBinary) {
    codeWrap.classList.add('hidden');
    binView.classList.remove('hidden');
    $('preflight-strip')?.classList.add('hidden');
    togglePreviewPane(false);
    const sizeKB = tab.sizeBytes ? formatFileSize(tab.sizeBytes) : '';

    if (tab.mediaKind === 'audio' && tab.mediaUrl) {
      const snippet = `<audio controls="controls" src="${escapeHTML(tab.path.replace(/^OEBPS\//, ''))}">\n  <p>Audio fallback text.</p>\n</audio>`;
      binView.innerHTML = `
        <div class="mini-card" style="width:540px;max-width:92%">
          <div class="mini-card-head">
            <span>EPUB 3 Audio Previewer — ${escapeHTML(tab.name)}</span>
            <span class="mini-card-sub">${escapeHTML(tab.mimeType || tab.ext)} · ${sizeKB}</span>
          </div>
          <audio id="media-player" controls src="${tab.mediaUrl}" style="width:100%;margin:14px 0"></audio>
          <div style="display:flex;align-items:center;gap:8px;margin-bottom:10px">
            <span class="mini-card-sub">Playback speed:</span>
            ${[0.75, 1, 1.25, 1.5, 2].map((r) => `<button class="small-btn" data-rate="${r}">${r}×</button>`).join('')}
          </div>
          <div class="mini-card-sub" style="margin-bottom:4px">EPUB 3 XHTML embed snippet:</div>
          <pre style="margin:0;padding:8px;background:var(--bg-sidebar);border:1px solid var(--border);border-radius:4px;font-size:11.5px;overflow-x:auto">${escapeHTML(snippet)}</pre>
        </div>
      `;
      binView.querySelectorAll('[data-rate]').forEach((b) => {
        b.addEventListener('click', () => {
          const p = $('media-player');
          if (p) p.playbackRate = Number(b.dataset.rate);
        });
      });
    } else if (tab.mediaKind === 'video' && tab.mediaUrl) {
      const snippet = `<video controls="controls" width="480" src="${escapeHTML(tab.path.replace(/^OEBPS\//, ''))}">\n  <p>Video fallback text.</p>\n</video>`;
      binView.innerHTML = `
        <div class="mini-card" style="width:720px;max-width:94%">
          <div class="mini-card-head">
            <span>EPUB 3 Video Previewer — ${escapeHTML(tab.name)}</span>
            <span class="mini-card-sub">${escapeHTML(tab.mimeType || tab.ext)} · ${sizeKB}</span>
          </div>
          <video id="media-player" controls src="${tab.mediaUrl}" style="width:100%;max-height:54vh;background:#000;border-radius:4px;margin:10px 0"></video>
          <div style="display:flex;align-items:center;gap:8px;margin-bottom:10px">
            <span class="mini-card-sub">Playback speed:</span>
            ${[0.5, 0.75, 1, 1.25, 1.5, 2].map((r) => `<button class="small-btn" data-rate="${r}">${r}×</button>`).join('')}
          </div>
          <div class="mini-card-sub" style="margin-bottom:4px">EPUB 3 XHTML embed snippet:</div>
          <pre style="margin:0;padding:8px;background:var(--bg-sidebar);border:1px solid var(--border);border-radius:4px;font-size:11.5px;overflow-x:auto">${escapeHTML(snippet)}</pre>
        </div>
      `;
      binView.querySelectorAll('[data-rate]').forEach((b) => {
        b.addEventListener('click', () => {
          const p = $('media-player');
          if (p) p.playbackRate = Number(b.dataset.rate);
        });
      });
    } else if (tab.dataUrl) {
      binView.innerHTML = `<img src="${tab.dataUrl}" alt="${escapeHTML(tab.name)}" /><div class="mini-card-sub">${escapeHTML(tab.path)} · ${sizeKB}</div>`;
    } else {
      const extLow = String(tab.ext || '').toLowerCase();
      const appHints = {
        '.afdesign': 'Affinity Designer 2 or the new Affinity app',
        '.afphoto': 'Affinity Photo 2 or the new Affinity app',
        '.afpub': 'Affinity Publisher 2 or the new Affinity app',
        '.af': 'the new Affinity app',
        '.psd': 'Adobe Photoshop, Affinity Photo 2, or the new Affinity app',
        '.psb': 'Adobe Photoshop, Affinity Photo 2, or the new Affinity app',
        '.ai': 'Adobe Illustrator, Affinity Designer 2, or the new Affinity app',
        '.indd': 'Adobe InDesign, Affinity Publisher 2, or the new Affinity app',
        '.idml': 'Adobe InDesign, Affinity Publisher 2, or the new Affinity app',
        '.xcf': 'GIMP',
        '.kra': 'Krita',
        '.docx': 'Microsoft Word, LibreOffice Writer, or File → Import Manuscript',
        '.xlsx': 'Microsoft Excel or LibreOffice Calc',
        '.mobi': 'Calibre or Kindle Previewer',
        '.azw3': 'Calibre or Kindle Previewer',
      };
      const suggested = appHints[extLow];
      binView.innerHTML = `
        <div class="mini-card" style="width:480px;max-width:92%;padding:16px">
          <div class="mini-card-head">
            <strong style="font-size:14px">📦 ${escapeHTML(tab.name)}</strong>
            <span class="lib-val-pill muted">${escapeHTML(tab.ext || 'binary')} · ${sizeKB}</span>
          </div>
          <p class="mini-card-sub" style="margin:8px 0 12px;line-height:1.5">
            Binary file — cannot be edited as plain text.${suggested ? `<br/><strong>Suggested application:</strong> Open in <strong>${escapeHTML(suggested)}</strong>.` : ''}
          </p>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button type="button" class="btn btn-primary" id="bin-open-default">Open in Default App ↗</button>
          </div>
        </div>
      `;
      binView.querySelector('#bin-open-default')?.addEventListener('click', async () => {
        try {
          await api.openPathInDefaultApp(tab.path);
          toast(`Launched ${tab.name} in default OS application`);
        } catch (err) {
          toast(`Could not launch external app: ${err}`);
        }
      });
    }
    return;
  }

  binView.classList.add('hidden');
  codeWrap.classList.remove('hidden');
  const input = $('code-input');
  input.value = tab.content;
  // Never leak another tab's Find & Replace match offsets onto this tab!
  if (state.findMatchesTabPath && state.findMatchesTabPath !== tab.path) {
    state.findMatches = [];
    state.findIndex = -1;
    state.findMatchesTabPath = tab.path;
  }
  updateCodeHighlight(tab);
  if (findReplaceCtrl?.isOpen?.()) {
    findReplaceCtrl.refreshIfOpen();
  }
  codeCommentsCtrl?.loadCommentsForTab(tab);
  saveCachedLayoutSnapshot();

  const isPreviewable = isPreviewableTab(tab);
  togglePreviewPane(state.previewVisible && isPreviewable);
  // Re-lock <pre id="code-highlight"> width after preview pane show/hide changes #code-input clientWidth!
  requestAnimationFrame(() => syncEditorScroll());
  if (state.previewVisible && isPreviewable) {
    schedulePreview();
  }
  if (isPreflightableTab(tab)) {
    scheduleLivePreflight(tab, 60);
  }
  if (isProofableTab(tab)) {
    scheduleProofingForTab(tab, 120);
  } else {
    updateProofingStatusPill(tab);
  }
  renderPreflightStrip();
  if (state.mapVisible) refreshMapPanelFromEditor(false);

  if (jumpLine > 0) {
    const lines = tab.content.split('\n');
    const targetIdx = Math.min(Math.max(0, jumpLine - 1), Math.max(0, lines.length - 1));
    let offset = 0;
    for (let i = 0; i < targetIdx; i++) {
      offset += lines[i].length + 1;
    }
    const lineLen = (lines[targetIdx] || '').length;
    const colStart = jumpCol > 0 ? Math.min(lineLen, Math.max(0, jumpCol - 1)) : 0;
    const startOff = offset + colStart;
    let endOff = startOff;
    if (jumpEndCol > jumpCol && jumpCol > 0) {
      endOff = offset + Math.min(lineLen, Math.max(colStart + 1, jumpEndCol - 1));
    }
    input.focus();
    input.setSelectionRange(startOff, endOff);
    const { lineHeight } = getEditorMetrics();
    input.scrollTop = Math.max(0, (jumpLine - 5) * lineHeight);
    syncEditorScroll();
    updateCursorPosition();
  }
}

let _wrapMirrorEl = null;
let _lastWrapLineVisualRows = null; // 1-based visual start row per logical line when wordWrap is ON

function ensureWrapMirror() {
  if (_wrapMirrorEl && document.body.contains(_wrapMirrorEl)) return _wrapMirrorEl;
  const el = document.createElement('div');
  el.id = 'wrap-measure-mirror';
  el.className = 'wrap-measure-mirror';
  el.setAttribute('aria-hidden', 'true');
  document.body.appendChild(el);
  _wrapMirrorEl = el;
  return el;
}

let _wrappedGutterTimer = null;
function scheduleWrappedGutterSync(content, immediate = false) {
  if (!state.wordWrap) {
    renderGutterLineNumbers(content);
    return;
  }
  if (immediate) {
    if (_wrappedGutterTimer) { clearTimeout(_wrappedGutterTimer); _wrappedGutterTimer = null; }
    renderGutterLineNumbers(content);
    return;
  }
  if (_wrappedGutterTimer) clearTimeout(_wrappedGutterTimer);
  _wrappedGutterTimer = setTimeout(() => {
    _wrappedGutterTimer = null;
    const cur = getActiveTab();
    if (!cur || cur.isBinary || (cur.kind && cur.kind !== 'file')) return;
    renderGutterLineNumbers(String(cur.content || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n'));
    updateActiveLineAndGutter();
  }, 120);
}

// Builds VS Code / Notepad++-style gutter line numbers that add blank continuation rows
// under wrapped visual lines when Word Wrap is ON so wrapped overspill NEVER looks like a new line!
function renderGutterLineNumbers(content) {
  const gutterNums = $('gutter-nums');
  if (!gutterNums) return;
  const lines = content.split('\n');
  const lineCount = lines.length;
  const input = $('code-input');

  if (!state.wordWrap || !input || input.clientWidth <= 40 || lineCount > 4000) {
    _lastWrapLineVisualRows = null;
    let nums = '';
    for (let i = 1; i <= lineCount; i++) nums += i + '\n';
    gutterNums.textContent = nums;
    return;
  }

  const { lineHeight } = getEditorMetrics();
  const lh = Math.max(12, lineHeight || 21);
  const mirror = ensureWrapMirror();
  mirror.style.width = `${input.clientWidth}px`;
  const frag = document.createDocumentFragment();
  for (let i = 0; i < lineCount; i++) {
    const d = document.createElement('div');
    d.textContent = lines[i] || '\u200B';
    frag.appendChild(d);
  }
  mirror.textContent = '';
  mirror.appendChild(frag);

  const visualStarts = new Array(lineCount + 1);
  let curVisualRow = 1;
  let nums = '';
  const kids = mirror.children;
  for (let i = 0; i < lineCount; i++) {
    visualStarts[i + 1] = curVisualRow;
    const h = kids[i] ? kids[i].offsetHeight : lh;
    const rows = Math.max(1, Math.round(h / lh));
    nums += (i + 1) + '\n';
    if (rows > 1) {
      nums += '\n'.repeat(rows - 1);
    }
    curVisualRow += rows;
  }
  _lastWrapLineVisualRows = visualStarts;
  gutterNums.textContent = nums;
}

function updateCodeHighlight(tab) {
  const input = $('code-input');
  const hl = $('code-highlight');
  // Pixel-lock <pre id="code-highlight"> width BEFORE painting so pre-wrap breaks identically to <textarea>!
  if (input && hl && input.clientWidth > 0) {
    hl.style.width = `${input.clientWidth}px`;
    hl.style.height = `${input.clientHeight}px`;
  }
  // Normalize CRLF -> LF so overlay offsets & highlights align 1-to-1 with <textarea>.value
  const content = String(tab.content || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  let rendered = highlightCode(content, tab.ext, state.cssSymbols, { inlineStyles: state.editorInlineStyles });
  if ((state.renderWhitespace && state.renderWhitespace !== 'off') || state.showIndentGuides) {
    rendered = decorateWhitespaceHTML(rendered, state.renderWhitespace, state.indentSize, state.showIndentGuides, state.showWhitespaceInTags);
  }
  const fwOpen = !$('find-widget')?.classList.contains('hidden');
  if (state.proofingEnabled && tab._proofReport?.issues?.length) {
    rendered = overlayProofingHTML(rendered, tab._proofReport.issues);
  }
  if (fwOpen && state.findMatches && state.findMatches.length && (!state.findMatchesTabPath || state.findMatchesTabPath === tab.path)) {
    rendered = overlayFindHighlightsHTML(rendered, state.findMatches, state.findIndex);
  }
  if (state.focusMode) {
    const ed = $('code-input');
    rendered = applyFocusModeHTML(rendered, content, ed ? (ed.selectionStart || 0) : 0);
  }
  hl.innerHTML = rendered + '\n';
  scheduleWrappedGutterSync(content, false);
  syncEditorScroll();
  updateActiveLineAndGutter();
  updateStickyScopeBar();
}

function getEditorMetrics() {
  const input = $('code-input');
  if (!input) return { lineHeight: 21, padTop: 12 };
  const cs = getComputedStyle(input);
  const fs = parseFloat(cs.fontSize) || 13.5;
  const rawLH = parseFloat(cs.lineHeight);
  const lineHeight = Number.isFinite(rawLH) ? rawLH : fs * 1.55;
  const padTop = parseFloat(cs.paddingTop) || 12;
  return { lineHeight, padTop };
}

function updateActiveLineAndGutter() {
  const input = $('code-input');
  const activeBar = $('code-active-line');
  const markers = $('gutter-markers');
  const tab = getActiveTab();
  if (!input || !tab || tab.isBinary) {
    if (activeBar) activeBar.style.display = 'none';
    if (markers) markers.innerHTML = '';
    return;
  }
  const { lineHeight, padTop } = getEditorMetrics();
  const topPx = padTop + (Math.max(1, state.activeLine) - 1) * lineHeight - input.scrollTop;

  if (activeBar) {
    if (state.wordWrap) {
      activeBar.style.display = 'none';
    } else {
      activeBar.style.display = 'block';
      activeBar.style.top = `${topPx}px`;
      activeBar.style.height = `${lineHeight}px`;
    }
  }

  if (markers) {
    let html = '';
    if (!state.wordWrap) {
      html += `<div class="gutter-active-bar" style="top:${topPx}px;height:${lineHeight}px"></div>`;
    }
    const lineToVisualRow = (ln) => (_lastWrapLineVisualRows && _lastWrapLineVisualRows[ln]) ? _lastWrapLineVisualRows[ln] : ln;
    const bms = getTabBookmarks(tab);
    for (const ln of bms) {
      const bmTop = padTop + (lineToVisualRow(ln) - 1) * lineHeight - input.scrollTop + Math.max(2, (lineHeight - 8) / 2);
      html += `<div class="gutter-bm-dot" style="top:${bmTop}px"></div>`;
    }
    // Transparent line-level diagnostic dots for the active file
    const byLine = new Map();
    const sevRank = { error: 0, warning: 1, info: 2 };
    for (const d of getTabDiagnostics(tab)) {
      if (!d.line || d.line < 1) continue;
      const cur = byLine.get(d.line);
      if (!cur || (sevRank[d.severity] ?? 2) < (sevRank[cur.severity] ?? 2)) {
        byLine.set(d.line, d);
      }
    }
    for (const [ln, d] of byLine.entries()) {
      const dTop = padTop + (lineToVisualRow(ln) - 1) * lineHeight - input.scrollTop + Math.max(2, (lineHeight - 7) / 2);
      const loc = d.column ? `Ln ${d.line}, Col ${d.column}` : `Ln ${d.line}`;
      const tip = `${loc} [${d.code}${d.epubcheckCode ? ' → ' + d.epubcheckCode : ''}]: ${d.message}`;
      html += `<div class="gutter-diag-dot ${escapeHTML(d.severity || 'info')}" data-dline="${d.line}" data-dcol="${d.column || 1}" data-dendcol="${d.endColumn || 0}" style="top:${dTop}px" title="${escapeHTML(tip)}"></div>`;
    }
    markers.innerHTML = html;
    markers.querySelectorAll('.gutter-diag-dot').forEach((dot) => {
      dot.addEventListener('click', (ev) => {
        ev.stopPropagation();
        openFile(tab.path, Number(dot.dataset.dline) || 1, Number(dot.dataset.dcol) || 1, Number(dot.dataset.dendcol) || 0);
      });
    });
  }
}

let _lastSyncedEditorW = 0;

function syncEditorScroll() {
  const input = $('code-input');
  const hl = $('code-highlight');
  if (!input || !hl) return;
  // Pixel-lock <pre id="code-highlight"> width & height to <textarea id="code-input">'s EXACT inner client box
  // (excluding Windows scrollbars) so word-wrap breaks & find-replace <mark> highlights NEVER drift when scrolling!
  if (input.clientWidth > 0) {
    const widthChanged = input.clientWidth !== _lastSyncedEditorW;
    _lastSyncedEditorW = input.clientWidth;
    hl.style.width = `${input.clientWidth}px`;
    hl.style.height = `${input.clientHeight}px`;
    if (widthChanged && state.wordWrap) {
      const tab = getActiveTab();
      if (tab && !tab.isBinary && (!tab.kind || tab.kind === 'file')) {
        renderGutterLineNumbers(String(tab.content || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n'));
      }
    }
  }
  hl.scrollTop = input.scrollTop;
  hl.scrollLeft = input.scrollLeft;
  $('editor-gutter').scrollTop = input.scrollTop;
  updateActiveLineAndGutter();
  updateStickyScopeBar();
  scheduleLightbulbRefresh();
  codeCommentsCtrl?.renderBubbles();
}

function bindEditorEvents() {
  const input = $('code-input');

  // Keep <pre id="code-highlight"> pixel-locked to <textarea id="code-input"> across ANY window resize,
  // splitter drag, or Preview/Sidebar/Scripture/Map/Sources/Bottom Panel toggle (eliminates line-by-line wrap drift!)
  if (typeof ResizeObserver !== 'undefined' && input) {
    const editorRO = new ResizeObserver(() => syncEditorScroll());
    editorRO.observe(input);
    const wrapEl = $('code-editor-wrap');
    if (wrapEl) editorRO.observe(wrapEl);
  }
  window.addEventListener('resize', () => syncEditorScroll());

  let autoRenameGuard = false;
  input.addEventListener('input', () => {
    const tab = getActiveTab();
    if (!tab) return;
    const prevContent = tab.content;
    // VS Code-style Auto Rename Tag: editing <p> -> <div> automatically renames its matching </p> -> </div>!
    if (state.autoRenameTag && !autoRenameGuard) {
      const ar = computeAutoRenameTagEdit(prevContent, input.value, input.selectionStart || 0, tab.ext);
      if (ar && ar.text !== input.value) {
        autoRenameGuard = true;
        const stScroll = input.scrollTop;
        input.value = ar.text;
        input.setSelectionRange(ar.nextCursor, ar.nextCursor);
        input.scrollTop = stScroll;
        autoRenameGuard = false;
      }
    }
    tab.content = input.value;
    // Synchronously delta-shift remaining proofing underline offsets in 0ms so line-by-line fixes never shift underlines sideways!
    shiftProofingIssuesByTextDiff(tab, prevContent, tab.content);
    hideProofingPopup(true);
    const wasDirty = Boolean(tab.dirty);
    tab.dirty = tab.content !== tab.savedContent;
    tab.wordCount = countEditorWords(tab.content, tab.ext);
    if (!findReplaceCtrl?.isReplacing?.()) {
      updateCodeHighlight(tab);
      if (wasDirty !== tab.dirty) renderTabs();
      updateStatusBar();
      updateCursorPosition();
    }
    if ((tab.ext === '.json' || tab.ext === '.jsonc')) {
      const pos = input.selectionStart || 0;
      if (pos > 0 && input.value[pos - 1] === '"' && input.value.length > prevContent.length) {
        showJSONSuggestPopup(input, tab, false);
      } else if (_activeJSONSuggestPop) {
        showJSONSuggestPopup(input, tab, false);
      }
    }
    if (state.previewVisible && isPreviewableTab(tab)) {
      schedulePreview();
    }
    if (isPreflightableTab(tab)) {
      scheduleLivePreflight(tab, 280);
    }
    if (isProofableTab(tab)) {
      scheduleProofingForTab(tab, 450);
    }
    findReplaceCtrl?.refreshIfOpen();
  });

  input.addEventListener('scroll', () => {
    hideProofingPopup(true);
    syncEditorScroll();
  });
  input.addEventListener('keyup', updateCursorPosition);

  const openProofingCardForHit = (pHit, pinned = false) => {
    const tab = getActiveTab();
    const isMarkup = /\.(?:xhtml|html|htm|xml)$/i.test(tab?.ext || tab?.name || '');
    showProofingPopup({
      issue: pHit.issue,
      issues: pHit.issues,
      anchorRect: pHit.rect,
      isMarkup,
      pinned,
      onReplace: applyProofingReplacement,
      onWrapLang: wrapProofIssueWithLang,
      onSwitchFileLang: switchActiveFileProofLang,
      onAddProjectWord: addProofWordToProjectDict,
      onAddCustomWord: addProofWordToCustomDict,
      onIgnore: ignoreProofWord,
      onOpenBibleRef: (ref) => openScripturePanel(ref),
      onOpenMap: (addr) => openMapPanel(addr),
    });
  };

  const findProofHitAtCaret = (tab, offset, clientX, clientY) => {
    if (!state.proofingEnabled || !tab?._proofReport?.issues?.length) return null;
    const all = tab._proofReport.issues;
    const matchedIndices = [];
    const matched = [];
    for (let i = 0; i < all.length; i++) {
      const it = all[i];
      if (it && offset >= it.start && offset <= it.end) {
        matchedIndices.push(i);
        matched.push(it);
      }
    }
    if (!matched.length) return null;
    const ordered = sortIssuesByPriority(matched);
    // Find the visible <span class="proof-mark"> rect closest to the click, falling back cleanly to click coords
    let bestRect = null;
    let bestDist = Infinity;
    const hl = $('code-highlight');
    const hlBox = hl ? hl.getBoundingClientRect() : null;
    if (hl && hlBox) {
      const marks = hl.querySelectorAll('span.proof-mark[data-proof-idx]');
      for (let i = 0; i < marks.length; i++) {
        const sp = marks[i];
        const rawIdxs = (sp.dataset.proofIdxs || sp.dataset.proofIdx || '').split(',').map(Number);
        if (!rawIdxs.some((idx) => matchedIndices.includes(idx))) continue;
        const rects = sp.getClientRects();
        for (let j = 0; j < rects.length; j++) {
          const r = rects[j];
          if (r.width <= 0 || r.height <= 0) continue;
          if (r.bottom < hlBox.top || r.top > hlBox.bottom) continue;
          const cx = (r.left + r.right) / 2;
          const cy = (r.top + r.bottom) / 2;
          const dist = Math.hypot(cx - clientX, cy - clientY);
          if (dist < bestDist) {
            bestDist = dist;
            bestRect = r;
          }
        }
      }
    }
    const rect = (bestRect && bestDist < 120)
      ? bestRect
      : { left: clientX, right: clientX + 1, top: clientY - 10, bottom: clientY + 12 };
    return { issue: ordered[0], issues: ordered, rect };
  };

  input.addEventListener('click', (e) => {
    resetSmartSelection();
    updateCursorPosition();
    if (proofHoverTimer) { clearTimeout(proofHoverTimer); proofHoverTimer = null; }
    // MS Word-style: clicking any wavy-underlined word opens a pinned Proofing Fix Popup immediately!
    if (e.ctrlKey || e.metaKey || input.selectionEnd > input.selectionStart) {
      hideProofingPopup(true);
      return;
    }
    const tab = getActiveTab();
    // Primary lookup uses the browser's exact caret offset (100% immune to any pixel/wrap/line drift!),
    // with viewport-clipped span hit-testing as a secondary fallback for clicking just below the baseline.
    const pHit = findProofHitAtCaret(tab, input.selectionStart || 0, e.clientX, e.clientY)
      || hitTestProofMark(e.clientX, e.clientY);
    if (pHit) {
      closeReaderPopovers();
      openProofingCardForHit(pHit, true);
    } else {
      hideProofingPopup(true);
    }
  });

  // Capture editor Copy/Cut into JetBrains Clipboard History Ring (Ctrl+Shift+Insert) + subtle action toasts
  input.addEventListener('copy', () => {
    const s = input.selectionStart || 0;
    const e = input.selectionEnd || 0;
    if (e > s) {
      pushClipboardRing(input.value.slice(s, e));
      toast('📋 Copied selection');
    }
  });
  input.addEventListener('cut', () => {
    const s = input.selectionStart || 0;
    const e = input.selectionEnd || 0;
    if (e > s) {
      pushClipboardRing(input.value.slice(s, e));
      toast('✂ Cut selection');
    }
  });

  // VS Code Paste Image: pasting a clipboard screenshot saves directly into images/ & inserts <img> / ![]()!
  input.addEventListener('paste', (e) => {
    const items = e.clipboardData?.items;
    let imgItem = null;
    if (items && items.length) {
      for (let i = 0; i < items.length; i++) {
        if (items[i].type && items[i].type.startsWith('image/')) {
          imgItem = items[i];
          break;
        }
      }
    }
    if (!imgItem) {
      toast('📋 Pasted from clipboard');
      return;
    }
    const tab = getActiveTab();
    if (!tab || tab.isBinary || (tab.kind && tab.kind !== 'file')) return;
    e.preventDefault();
    const blob = imgItem.getAsFile();
    if (!blob) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const defaultExt = (imgItem.type.split('/')[1] || 'png').replace('jpeg', 'jpg');
        const suggested = `figure-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.${defaultExt}`;
        const fname = window.prompt('Save pasted image into project images/ as:', suggested);
        if (fname === null) return;
        const rel = await api.savePastedClipboardImage(fname.trim() || suggested, String(reader.result || ''));
        if (!rel) return;
        const isMd = ['.md', '.markdown'].includes((tab.ext || '').toLowerCase());
        const snippet = isMd ? `![](${rel})` : `<img src="${rel}" alt="" />`;
        const s = input.selectionStart || 0;
        const en = input.selectionEnd || s;
        replaceTextareaRange(input, s, en, snippet, s + snippet.length, s + snippet.length);
        refreshWorkspaceInBackground();
        toast(`Saved clipboard image → ${rel}`);
      } catch (err) {
        toast(`Paste image failed: ${err}`);
      }
    };
    reader.readAsDataURL(blob);
  });

  $('editor-lightbulb')?.addEventListener('mousedown', (e) => {
    e.preventDefault();
    triggerIntentionActions();
  });

  // Click on gutter line number toggles bookmark (Notepad++ / UltraEdit style)
  $('editor-gutter')?.addEventListener('click', (e) => {
    const tab = getActiveTab();
    if (!tab || tab.isBinary) return;
    const rect = $('editor-gutter').getBoundingClientRect();
    const { lineHeight, padTop } = getEditorMetrics();
    const y = e.clientY - rect.top + input.scrollTop - padTop;
    const lineCount = tab.content.split('\n').length;
    const clickedLine = Math.max(1, Math.min(lineCount, Math.floor(y / lineHeight) + 1));
    toggleLineBookmark(clickedLine);
  });

  input.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'm') {
      e.preventDefault();
      getMacroRecorder().toggle();
      return;
    }
    if (e.key === 'Escape') {
      hideProofingPopup(true);
    }
    // Record keystrokes into Notepad++-style Macro Recorder when active
    const mr = getMacroRecorder();
    if (mr.isRecording() && !e.ctrlKey && !e.metaKey && !e.altKey) {
      if (e.key === 'Backspace') mr.recordStep({ type: 'backspace' });
      else if (e.key === 'Enter') mr.recordStep({ type: 'enter' });
      else if (e.key === 'ArrowDown') mr.recordStep({ type: 'down-line' });
      else if (e.key.length === 1) mr.recordStep({ type: 'insert', text: e.key });
    }
    const tab = getActiveTab();
    const handled = handleEditorKeydown(e, input, {
      ext: tab ? tab.ext : '',
      indentStyle: state.indentStyle,
      indentSize: state.indentSize,
    });
    if (handled) {
      updateCursorPosition();
    }
  });

  // VS Code / JetBrains CSS Class & ID Hover Overlay + Ctrl+Click Instant Jump to CSS!
  let cssHoverTimer = null;
  const hitTestCSSToken = (clientX, clientY) => {
    const tab = getActiveTab();
    if (!tab || tab.isBinary || !['.xhtml', '.html', '.htm'].includes((tab.ext || '').toLowerCase())) return null;
    const hl = $('code-highlight');
    if (!hl) return null;
    const spans = hl.querySelectorAll('span[data-css-kind][data-css-name]');
    for (let i = 0; i < spans.length; i++) {
      const sp = spans[i];
      const r = sp.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) continue;
      if (clientX >= r.left - 2 && clientX <= r.right + 2 && clientY >= r.top - 2 && clientY <= r.bottom + 2) {
        return { kind: sp.dataset.cssKind, name: sp.dataset.cssName, rect: r };
      }
    }
    return null;
  };

  const createCSSStubAndJump = async (kind, name) => {
    if (!state.project) { toast('Open a project first'); return; }
    const targetFile = (state.cssSymbols?.files && state.cssSymbols.files[0]) || findFirstCSSPath(state.project.tree);
    if (!targetFile) { toast('No .css stylesheet found in project'); return; }
    await openFile(targetFile);
    const cssTab = getActiveTab();
    if (!cssTab || cssTab.isBinary) return;
    const prefix = kind === 'id' ? '#' : '.';
    const stub = `\n\n${prefix}${name} {\n\t\n}\n`;
    const newLine = cssTab.content.split('\n').length + 2;
    const ed = $('code-input');
    replaceTextareaRange(ed, ed.value.length, ed.value.length, stub);
    ed.dispatchEvent(new Event('input'));
    await saveActiveTab();
    await reloadCSSSymbols();
    jumpToEditorLine(newLine);
    toast(`Created ${prefix}${name} in ${targetFile} (Ln ${newLine})`);
  };

  // Pixel-exact hover hit-testing for MS Word 5-colour wavy Spelling/Grammar/Style/Smart marks
  // Clipped strictly to #code-highlight's visible viewport so off-screen scrolled marks never misfire!
  let proofHoverTimer = null;
  const hitTestProofMark = (clientX, clientY) => {
    const tab = getActiveTab();
    if (!state.proofingEnabled || !tab?._proofReport?.issues?.length) return null;
    const hl = $('code-highlight');
    if (!hl) return null;
    const vp = hl.getBoundingClientRect();
    if (clientX < vp.left || clientX > vp.right || clientY < vp.top || clientY > vp.bottom) return null;
    const marks = hl.querySelectorAll('span.proof-mark[data-proof-idx]');
    for (let i = 0; i < marks.length; i++) {
      const sp = marks[i];
      const rects = sp.getClientRects();
      for (let j = 0; j < rects.length; j++) {
        const r = rects[j];
        if (r.width <= 0 || r.height <= 0) continue;
        if (r.bottom < vp.top || r.top > vp.bottom) continue;
        if (clientX >= r.left - 2 && clientX <= r.right + 2 && clientY >= r.top - 2 && clientY <= r.bottom + 3) {
          const rawIdxs = sp.dataset.proofIdxs || sp.dataset.proofIdx || '';
          const issues = rawIdxs
            .split(',')
            .map((s) => tab._proofReport.issues[Number(s)])
            .filter(Boolean);
          if (issues.length) return { issue: issues[0], issues, rect: r };
        }
      }
    }
    return null;
  };

  // VS Code-style Underlined Hyperlink hit-tester & Ctrl+Click -> Web Browser
  let urlHintEl = null;
  const hideEditorURLHint = () => {
    if (urlHintEl) { urlHintEl.remove(); urlHintEl = null; }
  };
  const showEditorURLHint = (url, rect) => {
    if (!urlHintEl) {
      urlHintEl = document.createElement('div');
      urlHintEl.className = 'editor-url-hint';
      document.body.appendChild(urlHintEl);
    }
    urlHintEl.innerHTML = `<strong>Ctrl+Click</strong> to open in browser ↗ <span style="opacity:0.75">${escapeHTML(url)}</span>`;
    const top = Math.max(8, rect.top - 30);
    const left = Math.min(window.innerWidth - 390, Math.max(8, rect.left));
    urlHintEl.style.top = `${top}px`;
    urlHintEl.style.left = `${left}px`;
  };
  const hitTestEditorURL = (clientX, clientY) => {
    const hl = $('code-highlight');
    if (!hl) return null;
    const urls = hl.querySelectorAll('span.syn-url[data-url]');
    for (let i = 0; i < urls.length; i++) {
      const sp = urls[i];
      const rects = sp.getClientRects();
      for (let j = 0; j < rects.length; j++) {
        const r = rects[j];
        if (r.width <= 0 || r.height <= 0) continue;
        if (clientX >= r.left - 2 && clientX <= r.right + 2 && clientY >= r.top - 2 && clientY <= r.bottom + 2) {
          return { url: sp.dataset.url, rect: r };
        }
      }
    }
    return null;
  };

  const hitTestJSONFileLink = (clientX, clientY) => {
    const tab = getActiveTab();
    if (!tab || !['.json', '.jsonc'].includes((tab.ext || '').toLowerCase())) return null;
    const hl = $('code-highlight');
    if (!hl) return null;
    const links = hl.querySelectorAll('span.syn-json-filelink[data-json-file]');
    for (let i = 0; i < links.length; i++) {
      const sp = links[i];
      const rects = sp.getClientRects();
      for (let j = 0; j < rects.length; j++) {
        const r = rects[j];
        if (r.width <= 0 || r.height <= 0) continue;
        if (clientX >= r.left - 2 && clientX <= r.right + 2 && clientY >= r.top - 2 && clientY <= r.bottom + 2) {
          return { file: sp.dataset.jsonFile, rect: r };
        }
      }
    }
    return null;
  };

  const showJSONFileHint = (fileVal, rect) => {
    if (!urlHintEl) {
      urlHintEl = document.createElement('div');
      urlHintEl.className = 'editor-url-hint';
      document.body.appendChild(urlHintEl);
    }
    urlHintEl.innerHTML = `<strong>Ctrl+Click</strong> to open file 📄 <span style="opacity:0.8">${escapeHTML(fileVal)}</span>`;
    const top = Math.max(8, rect.top - 30);
    const left = Math.min(window.innerWidth - 390, Math.max(8, rect.left));
    urlHintEl.style.top = `${top}px`;
    urlHintEl.style.left = `${left}px`;
  };

  input.addEventListener('mousemove', (e) => {
    if (cssHoverTimer) { clearTimeout(cssHoverTimer); cssHoverTimer = null; }
    if (proofHoverTimer) { clearTimeout(proofHoverTimer); proofHoverTimer = null; }
    const jsonFileHit = hitTestJSONFileLink(e.clientX, e.clientY);
    const urlHit = jsonFileHit ? null : hitTestEditorURL(e.clientX, e.clientY);
    const pHit = hitTestProofMark(e.clientX, e.clientY);
    const hit = (jsonFileHit || urlHit || pHit) ? null : hitTestCSSToken(e.clientX, e.clientY);
    input.classList.toggle('css-ctrl-hover', Boolean((jsonFileHit || urlHit || hit) && (e.ctrlKey || e.metaKey)));

    if (jsonFileHit) {
      showJSONFileHint(jsonFileHit.file, jsonFileHit.rect);
      hideCSSHoverOverlay(true);
      return;
    }

    // Never let bare URL hints aggressively override a spelling/grammar typo under the pointer!
    // Show URL Ctrl+Click hint only when Ctrl/Cmd is held OR when no proofing issue sits at the cursor.
    if (urlHit && (e.ctrlKey || e.metaKey || !pHit)) {
      showEditorURLHint(urlHit.url, urlHit.rect);
      hideCSSHoverOverlay(true);
      if (e.ctrlKey || e.metaKey) hideProofingPopup(true);
      return;
    }
    hideEditorURLHint();
    if (hit) {
      hideProofingPopup(true);
      cssHoverTimer = setTimeout(() => {
        const defs = (hit.kind === 'id' ? state.cssSymbols?.ids?.[hit.name] : state.cssSymbols?.classes?.[hit.name]) || [];
        showCSSHoverOverlay({
          kind: hit.kind,
          name: hit.name,
          defs,
          cssFiles: state.cssSymbols?.files || [],
          anchorRect: hit.rect,
          onJump: (file, line) => openFile(file, line),
          onCreateStub: createCSSStubAndJump,
        });
      }, 180);
      return;
    }
    if (!isPointInsideCSSHoverOverlay(e.clientX, e.clientY)) hideCSSHoverOverlay(false);

    if (!pHit) {
      if (!isProofingPopupPinned() && !isPointInsideProofingPopup(e.clientX, e.clientY)) hideProofingPopup(false);
      return;
    }
    // When user clicked a mistake word (pinned popup), don't let hover timers replace or steal focus from it!
    if (isProofingPopupPinned()) return;
    proofHoverTimer = setTimeout(() => {
      if (isProofingPopupPinned()) return;
      openProofingCardForHit(pHit, false);
    }, 180);
  });

  input.addEventListener('mouseleave', (e) => {
    if (cssHoverTimer) { clearTimeout(cssHoverTimer); cssHoverTimer = null; }
    if (proofHoverTimer) { clearTimeout(proofHoverTimer); proofHoverTimer = null; }
    hideEditorURLHint();
    input.classList.remove('css-ctrl-hover');
    if (!isPointInsideCSSHoverOverlay(e.clientX, e.clientY)) hideCSSHoverOverlay(false);
    if (!isPointInsideProofingPopup(e.clientX, e.clientY)) hideProofingPopup(false);
  });

  input.addEventListener('mousedown', (e) => {
    if (!(e.ctrlKey || e.metaKey) || e.button !== 0) return;
    const jsonFileHit = hitTestJSONFileLink(e.clientX, e.clientY);
    if (jsonFileHit && jsonFileHit.file) {
      e.preventDefault();
      hideEditorURLHint();
      const resolved = resolveJSONProjectFilePath(jsonFileHit.file);
      if (resolved) {
        openFile(resolved);
        toast(`📄 Opened ${resolved}`);
      } else {
        toast(`File not found in project: ${jsonFileHit.file}`);
      }
      return;
    }
    const urlHit = hitTestEditorURL(e.clientX, e.clientY);
    if (urlHit && urlHit.url) {
      e.preventDefault();
      hideEditorURLHint();
      api.openExternalURL(urlHit.url).catch(() => {});
      toast(`Opened in browser: ${urlHit.url}`);
      return;
    }
    const hit = hitTestCSSToken(e.clientX, e.clientY);
    if (!hit) return;
    const defs = (hit.kind === 'id' ? state.cssSymbols?.ids?.[hit.name] : state.cssSymbols?.classes?.[hit.name]) || [];
    if (defs.length > 0) {
      e.preventDefault();
      hideCSSHoverOverlay(true);
      openFile(defs[0].file, defs[0].line);
      toast(`Jumped to ${hit.kind === 'id' ? '#' : '.'}${hit.name} (${defs[0].file}:${defs[0].line})`);
    }
  });
}

// --- JSON Predictive Autocomplete & File Link Resolver ---
let _activeJSONSuggestPop = null;
const _chapterTitleCache = new Map();

function closeJSONSuggestPopup() {
  if (_activeJSONSuggestPop) {
    _activeJSONSuggestPop.remove();
    _activeJSONSuggestPop = null;
  }
}

document.addEventListener('mousedown', (e) => {
  if (_activeJSONSuggestPop && !_activeJSONSuggestPop.contains(e.target)) {
    closeJSONSuggestPopup();
  }
});

function collectAllProjectFilesFlat(nodes, out = []) {
  for (const n of nodes || []) {
    if (n.isDir) {
      if (n.children) collectAllProjectFilesFlat(n.children, out);
    } else if (n.path) {
      out.push(n.path);
    }
  }
  return out;
}

function resolveJSONProjectFilePath(rawVal) {
  const clean = String(rawVal || '').trim().replace(/\\/g, '/').replace(/^\.\//, '');
  if (!clean) return '';
  const allFiles = collectAllProjectFilesFlat(state.project?.tree);
  if (!allFiles.length) return clean;
  const container = (state.project?.metadata?.containerFolder || 'OEBPS').replace(/^\/+|\/+$/g, '');
  const candidates = [
    clean,
    `${container}/${clean}`,
    `OEBPS/${clean}`,
    `${container}/images/${clean}`,
    `OEBPS/images/${clean}`,
  ];
  const lowerMap = new Map(allFiles.map((f) => [f.toLowerCase(), f]));
  for (const c of candidates) {
    const hit = lowerMap.get(c.toLowerCase());
    if (hit) return hit;
  }
  const base = clean.split('/').pop().toLowerCase();
  return allFiles.find((f) => f.split('/').pop().toLowerCase() === base) || '';
}

function titleCaseChapterFromFilename(fn) {
  const base = String(fn || '').split('/').pop().replace(/\.[a-z0-9]+$/i, '');
  return base
    .replace(/[-_]+/g, ' ')
    .replace(/([a-z])(\d)/gi, '$1 $2')
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .trim();
}

function extractTitleFromXHTML(html) {
  const h1 = String(html || '').match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i);
  if (h1) {
    const txt = h1[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
    if (txt) return txt;
  }
  const t = String(html || '').match(/<title\b[^>]*>([\s\S]*?)<\/title>/i);
  if (t) {
    const txt = t[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
    if (txt) return txt;
  }
  return '';
}

function getJSONCursorContext(text, pos) {
  // Find enclosing string bounds if cursor is inside a quoted literal
  let quoteStart = -1;
  let inStr = false;
  let esc = false;
  for (let i = 0; i < pos; i++) {
    const ch = text[i];
    if (inStr) {
      if (esc) { esc = false; continue; }
      if (ch === '\\') { esc = true; continue; }
      if (ch === '"') { inStr = false; quoteStart = -1; }
    } else if (ch === '"') {
      inStr = true;
      quoteStart = i;
    }
  }
  let quoteEnd = pos;
  if (inStr) {
    let e2 = false;
    for (let i = pos; i < text.length; i++) {
      const ch = text[i];
      if (e2) { e2 = false; continue; }
      if (ch === '\\') { e2 = true; continue; }
      if (ch === '"') { quoteEnd = i; break; }
      if (ch === '\n') { quoteEnd = i; break; }
    }
  }
  const prefix = inStr ? text.slice(quoteStart + 1, pos) : '';
  const beforeQuote = inStr ? text.slice(0, quoteStart) : text.slice(0, pos);
  const valMatch = beforeQuote.match(/"([^"]+)"\s*:\s*$/);
  // Check enclosing object/array depth
  const stack = [];
  let s2 = false, esc2 = false, lastKey = '';
  for (let i = 0; i < (inStr ? quoteStart : pos); i++) {
    const ch = text[i];
    if (s2) {
      if (esc2) { esc2 = false; continue; }
      if (ch === '\\') { esc2 = true; continue; }
      if (ch === '"') s2 = false;
      continue;
    }
    if (ch === '"') {
      const start = i;
      s2 = true;
      let j = i + 1, e3 = false;
      while (j < text.length) {
        if (e3) { e3 = false; j++; continue; }
        if (text[j] === '\\') { e3 = true; j++; continue; }
        if (text[j] === '"') break;
        j++;
      }
      const after = text.slice(j + 1).match(/^\s*:/);
      if (after) lastKey = text.slice(start + 1, j);
      continue;
    }
    if (ch === '{') { stack.push({ type: '{', key: lastKey, start: i }); lastKey = ''; }
    else if (ch === '[') { stack.push({ type: '[', key: lastKey, start: i }); lastKey = ''; }
    else if (ch === '}' || ch === ']') { stack.pop(); }
  }
  const top = stack[stack.length - 1] || null;
  const parent = stack[stack.length - 2] || null;
  // Extract current object text snippet so we can inspect sibling keys (e.g. sibling fileName!)
  let curObjText = '';
  if (top && top.type === '{') {
    let depth = 0, s3 = false, e4 = false, endIdx = text.length;
    for (let i = top.start; i < text.length; i++) {
      const ch = text[i];
      if (s3) {
        if (e4) { e4 = false; continue; }
        if (ch === '\\') { e4 = true; continue; }
        if (ch === '"') s3 = false;
        continue;
      }
      if (ch === '"') { s3 = true; continue; }
      if (ch === '{') depth++;
      else if (ch === '}') { depth--; if (depth === 0) { endIdx = i + 1; break; } }
    }
    curObjText = text.slice(top.start, endIdx);
  }
  return {
    inStr,
    quoteStart,
    quoteEnd,
    prefix,
    isValue: Boolean(valMatch),
    valueKey: valMatch ? valMatch[1] : '',
    inArrayObject: Boolean(top?.type === '{' && parent?.type === '['),
    arrayKey: parent?.key || '',
    isRootObject: stack.length === 1 && top?.type === '{',
    curObjText,
  };
}

function showJSONSuggestPopup(input, tab, explicit = false) {
  closeJSONSuggestPopup();
  const text = input.value || '';
  const pos = input.selectionStart || 0;
  const ctx = getJSONCursorContext(text, pos);
  if (!ctx.inStr && !explicit) return;

  const container = (state.project?.metadata?.containerFolder || 'OEBPS').replace(/^\/+|\/+$/g, '');
  const stripContainer = (p) => {
    const low = p.toLowerCase();
    const pref = (container + '/').toLowerCase();
    if (low.startsWith(pref)) return p.slice(pref.length);
    if (low.startsWith('oebps/')) return p.slice(6);
    return p;
  };
  const allFiles = collectAllProjectFilesFlat(state.project?.tree);
  let header = 'JSON Autocomplete';
  let suggestions = [];

  if (ctx.isValue) {
    const vk = ctx.valueKey;
    if (['fileName', 'tocFile', 'startReadingfile', 'frontCoverfile'].includes(vk)) {
      header = `Project Files → "${vk}"`;
      const htmls = allFiles.filter((f) => /\.(xhtml|html|htm)$/i.test(f));
      suggestions = htmls.map((f) => {
        const rel = stripContainer(f);
        return { label: rel, insert: rel, meta: f, isKey: false };
      });
    } else if (['epubCover', 'mobiCover', 'coverImage'].includes(vk)) {
      header = `Project Images → "${vk}"`;
      const imgs = allFiles.filter((f) => /\.(jpe?g|png|webp|gif|svg)$/i.test(f));
      suggestions = imgs.map((f) => {
        const rel = stripContainer(f);
        return { label: rel, insert: rel, meta: f, isKey: false };
      });
    } else if (vk === 'pageName') {
      header = 'Predicted Chapter Name';
      const fnMatch = ctx.curObjText.match(/"fileName"\s*:\s*"([^"]+)"/);
      if (fnMatch) {
        const fn = fnMatch[1];
        const resolved = resolveJSONProjectFilePath(fn);
        const openSibling = state.openTabs.find((t) => normalizeRelPath(t.path) === normalizeRelPath(resolved));
        let heading = openSibling ? extractTitleFromXHTML(openSibling.content) : (_chapterTitleCache.get(resolved) || '');
        if (!heading && resolved && !_chapterTitleCache.has(resolved)) {
          _chapterTitleCache.set(resolved, '');
          api.readFile(resolved).then((fc) => {
            const h = extractTitleFromXHTML(fc?.content || '');
            if (h) {
              _chapterTitleCache.set(resolved, h);
              if (_activeJSONSuggestPop) showJSONSuggestPopup(input, tab, explicit);
            }
          }).catch(() => {});
        }
        if (heading) suggestions.push({ label: heading, insert: heading, meta: `from ${fn} <h1>/<title>`, isKey: false });
        const tc = titleCaseChapterFromFilename(fn);
        if (tc && tc !== heading) suggestions.push({ label: tc, insert: tc, meta: `from filename ${fn}`, isKey: false });
      }
      for (const preset of ['Cover', 'Title Page', 'Copyright', 'Table of Contents', 'Dedication', 'Preface', 'Introduction', 'Prologue', 'Chapter 1', 'Epilogue', 'Appendix', 'Colophon']) {
        if (!suggestions.some((s) => s.label === preset)) {
          suggestions.push({ label: preset, insert: preset, meta: 'Book section', isKey: false });
        }
      }
    } else if (vk === 'type') {
      header = 'EPUB Landmark Type';
      suggestions = ['cover', 'toc', 'bodymatter', 'frontmatter', 'backmatter', 'titlepage', 'copyright-page', 'dedication', 'epigraph', 'foreword', 'preface', 'introduction', 'prologue', 'epilogue', 'appendix', 'glossary', 'bibliography', 'index', 'colophon']
        .map((t) => ({ label: t, insert: t, meta: 'epub:type', isKey: false }));
    } else if (vk === 'epubVersion') {
      header = 'EPUB Version';
      suggestions = ['3.3', '3.2', '3.0.1', '2.0.1'].map((v) => ({ label: v, insert: v, meta: 'W3C Spec', isKey: false }));
    } else if (vk === 'language') {
      header = 'BCP-47 Language';
      suggestions = [['en-GB', 'British English'], ['en-US', 'American English'], ['eo', 'Esperanto'], ['fr', 'French'], ['es', 'Spanish'], ['de', 'German'], ['it', 'Italian'], ['pt-PT', 'European Portuguese'], ['pt-BR', 'Brazilian Portuguese'], ['ar', 'Arabic (RTL)'], ['he', 'Hebrew (RTL)'], ['mi', 'Māori'], ['mt', 'Maltese'], ['el', 'Greek'], ['grc', 'Ancient/Koine Greek'], ['la', 'Latin']]
        .map(([code, desc]) => ({ label: code, insert: code, meta: desc, isKey: false }));
    }
  } else if (ctx.inArrayObject) {
    const arrK = ctx.arrayKey;
    header = arrK ? `Keys inside "${arrK}"[]` : 'Array Object Keys';
    const existingKeys = new Set(Array.from(ctx.curObjText.matchAll(/"([^"]+)"\s*:/g)).map((m) => m[1]));
    const defs = [
      { key: 'pageName', meta: 'Chapter / TOC label', tpl: 'pageName": ""', caretBack: 1 },
      { key: 'fileName', meta: 'XHTML file in container', tpl: 'fileName": ""', caretBack: 1 },
      { key: 'type', meta: 'EPUB landmark (bodymatter, toc…)', tpl: 'type": ""', caretBack: 1 },
      { key: 'subheadings', meta: 'Nested TOC subheadings[]', tpl: 'subheadings": []', caretBack: 1 },
      { key: 'linear', meta: 'Spine linear ("yes" / "no")', tpl: 'linear": "yes"', caretBack: 1 },
      { key: 'properties', meta: 'EPUB item properties (svg, mathml)', tpl: 'properties": ""', caretBack: 1 },
    ];
    suggestions = defs
      .filter((d) => !existingKeys.has(d.key))
      .map((d) => ({ label: d.key, insert: d.tpl, caretBack: d.caretBack, meta: d.meta, isKey: true }));
  } else if (ctx.isRootObject) {
    header = 'metadata.json Keys';
    const existingKeys = new Set(Array.from(ctx.curObjText.matchAll(/"([^"]+)"\s*:/g)).map((m) => m[1]));
    const rootDefs = [
      ['title', 'Book title', '""'],
      ['subtitle', 'Book subtitle', '""'],
      ['author', 'Author name(s)', '""'],
      ['publisher', 'Publisher imprint', '""'],
      ['language', 'BCP-47 language (en-GB)', '"en-GB"'],
      ['identifier', 'ISBN / URN UUID', '""'],
      ['epubVersion', 'EPUB version (3.3 / 2.0.1)', '"3.3"'],
      ['containerFolder', 'Content folder (OEBPS)', '"OEBPS"'],
      ['epubCover', 'Cover image path', '""'],
      ['tocFile', 'Table of contents XHTML', '"toc.xhtml"'],
      ['startReadingfile', 'First reading chapter', '""'],
      ['frontCoverfile', 'Front cover XHTML', '"cover.xhtml"'],
      ['pages', 'Spine & TOC chapter array', '[\n\t\t{\n\t\t\t"pageName": "",\n\t\t\t"fileName": ""\n\t\t}\n\t]'],
      ['description', 'Blurb / synopsis', '""'],
      ['rights', 'Copyright / licence notice', '""'],
      ['subject', 'BISAC / Thema subjects', '""'],
      ['date', 'Publication date (YYYY-MM-DD)', '""'],
    ];
    suggestions = rootDefs
      .filter(([k]) => !existingKeys.has(k))
      .map(([k, m, v]) => ({ label: k, insert: `${k}": ${v}`, caretBack: v === '""' ? 1 : 0, meta: m, isKey: true }));
  }

  const q = ctx.prefix.toLowerCase();
  const filtered = q
    ? suggestions.filter((s) => s.label.toLowerCase().includes(q) || (s.meta || '').toLowerCase().includes(q))
    : suggestions;
  if (!filtered.length) return;

  const pop = document.createElement('div');
  pop.className = 'json-suggest-pop';
  let activeIdx = 0;

  const applyChoice = (item) => {
    closeJSONSuggestPopup();
    const curVal = input.value;
    if (ctx.inStr) {
      const replaceStart = ctx.quoteStart + 1;
      // If inserting a key snippet that includes the closing quote + `: ""`, replace through closing quote if present
      const hasClosingQ = curVal[ctx.quoteEnd] === '"';
      const replaceEnd = item.isKey && hasClosingQ ? ctx.quoteEnd + 1 : ctx.quoteEnd;
      const nextText = curVal.slice(0, replaceStart) + item.insert + curVal.slice(replaceEnd);
      const nextCaret = replaceStart + item.insert.length - (item.caretBack || 0);
      input.value = nextText;
      input.focus();
      input.setSelectionRange(nextCaret, nextCaret);
    } else {
      const snippet = item.isKey ? `"${item.insert}` : `"${item.insert}"`;
      const nextText = curVal.slice(0, pos) + snippet + curVal.slice(pos);
      const nextCaret = pos + snippet.length - (item.caretBack || 0);
      input.value = nextText;
      input.focus();
      input.setSelectionRange(nextCaret, nextCaret);
    }
    input.dispatchEvent(new Event('input'));
  };

  const renderPop = () => {
    pop.innerHTML = `<div class="json-suggest-head">${escapeHTML(header)} · ↑↓ / Enter / Tab</div>` +
      filtered.slice(0, 14).map((item, idx) => `
        <div class="json-suggest-row ${idx === activeIdx ? 'active' : ''}" data-jsug-idx="${idx}">
          <code>${escapeHTML(item.label)}</code>
          <span class="json-suggest-meta">${escapeHTML(item.meta || '')}</span>
        </div>
      `).join('');
    pop.querySelectorAll('[data-jsug-idx]').forEach((row) => {
      row.addEventListener('mousedown', (ev) => {
        ev.preventDefault();
        applyChoice(filtered[Number(row.dataset.jsugIdx)]);
      });
    });
  };
  renderPop();

  const onKey = (ev) => {
    if (!_activeJSONSuggestPop) {
      input.removeEventListener('keydown', onKey, true);
      return;
    }
    if (ev.key === 'ArrowDown') {
      ev.preventDefault();
      ev.stopPropagation();
      activeIdx = (activeIdx + 1) % Math.min(14, filtered.length);
      renderPop();
    } else if (ev.key === 'ArrowUp') {
      ev.preventDefault();
      ev.stopPropagation();
      const maxN = Math.min(14, filtered.length);
      activeIdx = (activeIdx - 1 + maxN) % maxN;
      renderPop();
    } else if (ev.key === 'Enter' || ev.key === 'Tab') {
      ev.preventDefault();
      ev.stopPropagation();
      input.removeEventListener('keydown', onKey, true);
      applyChoice(filtered[activeIdx]);
    } else if (ev.key === 'Escape') {
      ev.preventDefault();
      input.removeEventListener('keydown', onKey, true);
      closeJSONSuggestPopup();
    }
  };
  input.addEventListener('keydown', onKey, true);

  document.body.appendChild(pop);
  _activeJSONSuggestPop = pop;
  const r = input.getBoundingClientRect();
  const { lineHeight, padTop } = getEditorMetrics();
  const beforeLines = text.slice(0, pos).split('\n');
  const approxTop = r.top + padTop + (beforeLines.length * lineHeight) - input.scrollTop + 4;
  const approxLeft = r.left + Math.min(r.width - 260, 24 + Math.min(50, beforeLines[beforeLines.length - 1].length) * 8);
  pop.style.left = `${Math.max(12, Math.min(window.innerWidth - 320, approxLeft))}px`;
  pop.style.top = `${Math.max(40, Math.min(window.innerHeight - 250, approxTop))}px`;
}

function updateCursorPosition() {
  const input = $('code-input');
  const pos = input.selectionStart || 0;
  const before = input.value.slice(0, pos);
  const lines = before.split('\n');
  const ln = lines.length;
  const col = lines[lines.length - 1].length + 1;
  state.activeLine = ln;
  const selLen = Math.abs((input.selectionEnd || pos) - pos);
  $('status-cursor').textContent = selLen > 0 ? `Ln ${ln}, Col ${col} (${selLen} sel)` : `Ln ${ln}, Col ${col}`;
  updateActiveLineAndGutter();
  scheduleLightbulbRefresh();
  const activeForMRU = getActiveTab();
  if (activeForMRU && !activeForMRU.isBinary && (!activeForMRU.kind || activeForMRU.kind === 'file')) {
    recordRecentFile(activeForMRU, ln);
  }

  // VS Code-style live CSS Class/ID, property reference, and matching tag/bracket pair hint in breadcrumb bar
  const tab = getActiveTab();
  if (tab && !tab.isBinary && (!tab.kind || tab.kind === 'file')) {
    const bc = $('breadcrumb-bar');
    if (bc) {
      const baseText = tab.path.split('/').join(' › ');
      if (tab.ext === '.css' || tab.ext === '.xhtml' || tab.ext === '.html' || tab.ext === '.htm') {
        if (tab.ext !== '.css') {
          const symCtx = detectHTMLClassOrIDContext(input.value, pos);
          if (symCtx) {
            const fullToken = input.value.slice(symCtx.start, symCtx.end).trim();
            const map = symCtx.attr === 'id' ? (state.cssSymbols?.ids || {}) : (state.cssSymbols?.classes || {});
            const defs = fullToken ? map[fullToken] : null;
            if (defs && defs.length) {
              const d0 = defs[0];
              bc.innerHTML = `
                <span>${escapeHTML(baseText)}</span>
                <span class="bc-css-hint" style="color:var(--success)">
                  <code>${symCtx.attr === 'id' ? '#' : '.'}${escapeHTML(fullToken)}</code>
                  <span>{ ${escapeHTML(d0.rules.slice(0, 72))}${d0.rules.length > 72 ? '…' : ''} }</span>
                  <button type="button" class="bc-link" id="bc-css-goto">${escapeHTML(d0.file)}:${d0.line}</button>
                </span>
              `;
              bc.querySelector('#bc-css-goto')?.addEventListener('click', () => openFile(d0.file, d0.line));
              return;
            }
            if (fullToken && state.cssSymbols?.files?.length) {
              bc.innerHTML = `
                <span>${escapeHTML(baseText)}</span>
                <span class="bc-css-hint" style="color:var(--error)">
                  ⚠ Undefined CSS ${symCtx.attr}: <code>${symCtx.attr === 'id' ? '#' : '.'}${escapeHTML(fullToken)}</code> (press Ctrl+Space for defined ${symCtx.attr}s)
                </span>
              `;
              return;
            }
          }
        }
        const word = extractCSSWordAtCursor(input.value, pos);
        const entry = lookupCSSProperty(word);
        if (entry) {
          bc.innerHTML = `
            <span>${escapeHTML(baseText)}</span>
            <span class="bc-css-hint">
              <button type="button" class="bc-link" id="bc-css-doc" title="Show CSS Doc Card">${escapeHTML(entry.prop)} (${escapeHTML(entry.epubStatus)})</button>
              <button type="button" class="bc-link" id="bc-css-mdn">MDN ↗</button>
              <button type="button" class="bc-link" id="bc-css-epub">EPUB 3.3 ↗</button>
            </span>
          `;
          bc.querySelector('#bc-css-doc')?.addEventListener('click', (e) => {
            const r = e.target.getBoundingClientRect();
            showCSSDocCard(entry, { left: r.left, top: r.bottom + 6 });
          });
          bc.querySelector('#bc-css-mdn')?.addEventListener('click', () => api.openExternalURL(entry.mdn).catch(() => {}));
          bc.querySelector('#bc-css-epub')?.addEventListener('click', () => api.openExternalURL(entry.epubUrl).catch(() => {}));
          return;
        }
      }

      // Matching HTML tag or bracket partner hint with one-click jump
      const pair = findMatchingPair(input.value, pos, tab.ext);
      if (pair) {
        const atOpen = pos >= pair.openStart && pos <= pair.openEnd;
        const targetOffset = atOpen ? pair.closeStart : pair.openStart;
        const targetLine = atOpen ? pair.closeLine : pair.openLine;
        const label = pair.kind === 'tag'
          ? (atOpen ? `&lt;${escapeHTML(pair.name)}&gt; ↔ &lt;/${escapeHTML(pair.name)}&gt; (Ln ${targetLine})` : `&lt;/${escapeHTML(pair.name)}&gt; ↔ &lt;${escapeHTML(pair.name)}&gt; (Ln ${targetLine})`)
          : `Pair ${escapeHTML(pair.name)} (Ln ${targetLine})`;
        const isTableTag = pair.kind === 'tag' && pair.name.toLowerCase() === 'table';
        const tagRefEntry = pair.kind === 'tag' ? lookupEPUBTag(pair.name) : null;
        bc.innerHTML = `
          <span>${escapeHTML(baseText)}</span>
          <span class="bc-css-hint">
            <button type="button" class="bc-link" id="bc-pair-jump" title="Jump to matching partner">${label}</button>
            ${tagRefEntry ? `<button type="button" class="bc-link" id="bc-tag-ref" title="Show W3C / W3Schools EPUB 2.0.1 &amp; 3+ Reference for &lt;${escapeHTML(pair.name)}&gt; (F1)">🏷 &lt;${escapeHTML(pair.name)}&gt; Ref (F1)</button>` : ''}
            ${isTableTag ? '<button type="button" class="bc-link" id="bc-table-grid" style="color:var(--accent);font-weight:700" title="Open Google Docs-style Visual Table Grid Picker to populate this &lt;table&gt; (Ctrl+Alt+T)">⊞ Pick Table Grid…</button>' : ''}
          </span>
        `;
        bc.querySelector('#bc-pair-jump')?.addEventListener('click', () => {
          input.focus();
          input.setSelectionRange(targetOffset, targetOffset);
          const { lineHeight } = getEditorMetrics();
          input.scrollTop = Math.max(0, (targetLine - 5) * lineHeight);
          syncEditorScroll();
          updateCursorPosition();
        });
        bc.querySelector('#bc-tag-ref')?.addEventListener('click', (ev) => {
          const r = ev.target.getBoundingClientRect();
          showXHTMLTagDocCard(pair.name, tagRefEntry, { left: r.left, top: r.bottom + 6 });
        });
        bc.querySelector('#bc-table-grid')?.addEventListener('click', (ev) => {
          const r = ev.target.getBoundingClientRect();
          triggerTableGridPicker(r.left, r.bottom + 6);
        });
        return;
      }

      bc.textContent = baseText;
    }
  }
}

// --- Live EPUB Previewer ---
function setPreviewFullscreen(enabled) {
  state.previewFullscreen = Boolean(enabled);
  const pane = $('preview-pane');
  const btn = $('btn-preview-fs');
  if (pane) pane.classList.toggle('reader-fullscreen', state.previewFullscreen);
  if (btn) {
    btn.classList.toggle('active-btn', state.previewFullscreen);
    btn.textContent = state.previewFullscreen ? '✕ Exit Full' : '⛶ Full Screen';
  }
}

function togglePreviewPane(show) {
  if (!show && state.previewFullscreen) {
    setPreviewFullscreen(false);
  }
  $('preview-pane').classList.toggle('hidden', !show);
  $('preview-resizer').classList.toggle('hidden', !show);
  $('btn-toggle-preview').classList.toggle('active', show);
}

function schedulePreview() {
  clearTimeout(state.previewTimer);
  state.previewTimer = setTimeout(renderLivePreview, 180);
}

let pendingPreviewAnchor = '';

function resolveRelativeProjectPath(currentFilePath, rawHref) {
  const [relPart, frag = ''] = String(rawHref || '').split('#');
  if (!relPart) return { path: currentFilePath, fragment: frag };
  const parts = String(currentFilePath || '').split('/');
  parts.pop();
  for (const seg of relPart.split('/')) {
    if (!seg || seg === '.') continue;
    if (seg === '..') parts.pop();
    else parts.push(seg);
  }
  return { path: parts.join('/'), fragment: frag };
}

function getPreviewMinHeight() {
  const mode = $('preview-width')?.value || '5x8';
  const preset = DEVICE_PRESETS[mode] || DEVICE_PRESETS['5x8'];
  const stageH = Math.max(360, ($('preview-stage')?.clientHeight || 640) - 32);
  if (!preset.w) return stageH;
  return state.previewLandscape ? preset.w : preset.h;
}

function syncPreviewFrameHeight() {
  const frame = $('preview-frame');
  const shell = $('preview-frame-shell');
  if (!frame || !shell) return;
  const doc = frame.contentDocument;
  const minH = getPreviewMinHeight();
  const scale = (state.previewZoom || 100) / 100;
  let contentH = minH;
  if (doc && doc.body) {
    const bodyRectH = Math.ceil(doc.body.getBoundingClientRect().height || 0);
    const bodyOffH = doc.body.offsetHeight || 0;
    const lastEl = doc.body.lastElementChild;
    const rectBottom = lastEl ? Math.ceil(lastEl.getBoundingClientRect().bottom + 28) : 0;
    contentH = Math.max(minH, bodyRectH + 16, bodyOffH + 16, rectBottom);
  }
  shell.style.height = `${contentH}px`;
  // Compensate vertical space when CSS transform: scale(...) grows or shrinks the visual box
  shell.style.marginBottom = scale !== 1 ? `${Math.round(contentH * (scale - 1))}px` : '0px';
}

function applyPreviewViewportAndZoom() {
  const mode = $('preview-width')?.value || '5x8';
  const preset = DEVICE_PRESETS[mode] || DEVICE_PRESETS['5x8'];
  const shell = $('preview-frame-shell');
  const bar = $('preview-device-bar');
  const zoomBtn = $('btn-zoom-reset');
  const rotateBtn = $('btn-preview-rotate');
  const scale = (state.previewZoom || 100) / 100;

  if (zoomBtn) zoomBtn.textContent = `${state.previewZoom}%`;
  if (rotateBtn) rotateBtn.classList.toggle('active-btn', state.previewLandscape && Boolean(preset.w));

  if (!shell) return;
  if (!preset.w) {
    shell.classList.add('fluid-shell');
    shell.style.width = `${100 / scale}%`;
    shell.style.transform = scale === 1 ? '' : `scale(${scale})`;
    if (bar) bar.textContent = `${preset.label} · 100% width · Zoom ${state.previewZoom}%`;
    syncPreviewFrameHeight();
    return;
  }

  shell.classList.remove('fluid-shell');
  const w = state.previewLandscape ? preset.h : preset.w;
  const h = state.previewLandscape ? preset.w : preset.h;
  shell.style.width = `${w}px`;
  shell.style.transform = scale === 1 ? '' : `scale(${scale})`;
  const orient = state.previewLandscape ? 'Landscape' : 'Portrait';
  if (bar) bar.textContent = `${preset.label} (${orient}) · ${w} × ${h} px · Zoom ${state.previewZoom}%`;
  syncPreviewFrameHeight();
}

async function renderLivePreview() {
  const tab = getActiveTab();
  if (!isPreviewableTab(tab)) return;
  try {
    const titleEl = document.querySelector('.preview-title');
    const frame = $('preview-frame');
    applyPreviewViewportAndZoom();
    const isSVG = isSVGTab(tab);
    $('btn-svg-copy-text')?.classList.toggle('hidden', !isSVG);
    $('btn-svg-ocr')?.classList.toggle('hidden', !isSVG);
    if (isSVG) {
      if (titleEl) titleEl.textContent = 'SVG Preview';
      frame.onload = () => {
        const doc = frame.contentDocument;
        if (!doc) return;
        syncPreviewFrameHeight();
        // Enable optional Dictionary Overlay on SVG <text> selection!
        bindSelectionOverlay(doc, frame, {
          projectPath: state.project?.path || '',
          fileHref: tab.path || '',
          onSaved: null,
          toast,
          dictionaryOnly: true,
        });
      };
      frame.srcdoc = renderSVGToHTML(tab.content);
      return;
    }
    if (isNFOTab(tab)) {
      if (titleEl) titleEl.textContent = 'NFO ASCII Preview';
      frame.onload = () => syncPreviewFrameHeight();
      frame.srcdoc = renderNFOToHTML(tab.content);
      return;
    }

    const fontChoice = $('preview-font').value;
    const paper = $('preview-paper').value;
    const isMD = isMarkdownTab(tab);
    let html = '';

    if (isMD) {
      if (titleEl) titleEl.textContent = 'Markdown Preview';
      const customStack = (fontChoice !== 'book-literata' && fontChoice !== 'book-default' && READER_FONT_STACKS[fontChoice])
        ? READER_FONT_STACKS[fontChoice]
        : '';
      const modeWidth = $('preview-width')?.value || '5x8';
      html = renderMarkdownToHTML(tab.content, {
        font: 'sans',
        fontStack: customStack,
        paper,
        fontSize: state.previewFontSize || 16,
        compact: modeWidth !== 'fluid',
      });
      // Resolve local relative images (e.g. ![cover](images/cover.png)) through Go preview asset inliner
      if (state.project) {
        try {
          html = await api.renderPreview(tab.path, html);
        } catch (_) {}
      }
      const origin = window.location.origin || '';
      const fontCSS = `<style data-studio-preview>${bundledFontFaceCSS(origin)}\nhtml, body { overflow: hidden !important; height: auto !important; min-height: 0 !important; }</style>`;
      if (html.includes('</head>')) html = html.replace('</head>', fontCSS + '</head>');
    } else {
      html = await api.renderPreview(tab.path, tab.content);
      const isHTML = /\.(?:html|htm)$/i.test(tab.ext || tab.name || '');
      if (titleEl) titleEl.textContent = isHTML ? 'HTML Preview' : 'XHTML Preview';

      const paperMap = {
        light: 'background: #FFFFFF !important; color: #1A1A1A !important;',
        paperwhite: 'background: #E8E6DF !important; color: #141414 !important; filter: grayscale(100%) contrast(1.14) !important;',
        sepia: 'background: #EFE3C8 !important; color: #5B4636 !important;',
        dark: 'background: #1B1C1E !important; color: #DCDCDC !important;',
      };
      const paperExtraCSS = paper === 'paperwhite'
        ? `
        html { filter: grayscale(100%) contrast(1.14) !important; background: #E8E6DF !important; }
        body, body p, body li, body div, body span, body blockquote, body dd, body dt, body td, body th, body caption, body figcaption { color: #141414 !important; }
        body h1, body h2, body h3, body h4, body h5, body h6 { color: #0B0B0B !important; }
        body a { color: #141414 !important; text-decoration: underline !important; }
        img, svg, figure { filter: grayscale(100%) contrast(1.1) !important; }
        body blockquote, body pre, body code { background: #DFDDD5 !important; border-color: #B8B5AC !important; }
        `
        : paper === 'sepia'
        ? `
        html, body { background: #EFE3C8 !important; color: #5B4636 !important; }
        body p, body li, body div, body span, body blockquote, body dd, body dt, body td, body th, body caption, body figcaption { color: #5B4636 !important; }
        body h1, body h2, body h3, body h4, body h5, body h6, body strong, body b { color: #463222 !important; }
        body a { color: #8B4513 !important; }
        body blockquote, body .newspaper, body pre, body code { background: #E5D6B6 !important; border-color: #CBB794 !important; }
        body hr, body table, body td, body th { border-color: #CBB794 !important; }
        `
        : paper === 'dark'
          ? `
        body p, body li, body div, body span, body blockquote, body dd, body dt, body td, body th, body caption, body figcaption { color: #DCDCDC !important; }
        body h1, body h2, body h3, body h4, body h5, body h6 { color: #F2F2F2 !important; }
        body a { color: #7CC4FF !important; }
        body blockquote, body .newspaper, body pre, body code { background: #26282C !important; border-color: #3E4148 !important; }
        `
          : '';

      // Keep the outer preview desk neutral dark; style only the inner page itself.
      const stageEl = $('preview-stage');
      if (stageEl) {
        stageEl.classList.remove('preview-paper-sepia', 'preview-paper-dark');
      }

      // In "Book CSS + Literata Serif" mode, keep all embedded @font-face fonts (like YoungSerif-Bold,
      // LeagueGothic-Regular, LatinModernMono-Regular) intact, and map generic `serif` fallbacks
      // (including `"CustomFont", serif` and bare `serif`) to bundled Literata instead of Times New Roman!
      let fontOverrideRule = '';
      if (fontChoice === 'book-literata') {
        html = html.replace(/font-family\s*:\s*([^;}{]+?)(\s*!important)?\s*;/gi, (m, val, imp) => {
          const updated = rewriteSerifFallback(val);
          return updated !== val ? `font-family: ${updated}${imp || ''};` : m;
        });
        fontOverrideRule = 'html, body { font-family: "Literata", Georgia, serif; }';
      } else if (READER_FONT_STACKS[fontChoice]) {
        const chosenFont = READER_FONT_STACKS[fontChoice];
        fontOverrideRule = `body, h1, h2, h3, h4, h5, h6, p, li, blockquote, dd, dt, table, th, td, caption, div, span { font-family: ${chosenFont} !important; }`;
      }

      const prevFS = Math.max(10, Math.min(36, Number(state.previewFontSize) || 16));
      const origin = window.location.origin || '';
      const overrideCSS = `<style data-studio-preview>
        ${bundledFontFaceCSS(origin)}
        html { margin: 0 !important; padding: 0 !important; overflow: hidden !important; height: auto !important; min-height: 0 !important; font-size: ${prevFS}px !important; ${paperMap[paper] || paperMap.light} }
        body { margin: 0 !important; padding: 18px 24px !important; overflow: hidden !important; height: auto !important; min-height: 0 !important; font-size: ${prevFS}px !important; ${paperMap[paper] || paperMap.light} }
        ${paperExtraCSS}
        body p, body li, body blockquote, body dd, body dt { font-size: 1em; }
        ${fontOverrideRule}
        img { max-width: 100%; height: auto; }
        a { cursor: pointer; }
      </style>`;

      if (html.includes('</head>')) {
        html = html.replace('</head>', overrideCSS + '</head>');
      } else {
        html = overrideCSS + html;
      }
    }

    const projectPath = state.project?.path || '';
    const currentFile = tab.path;

    frame.onload = async () => {
      const doc = frame.contentDocument;
      if (!doc) return;

      // Expand iframe to full chapter height so ONLY the right-pane #preview-stage scrolls!
      syncPreviewFrameHeight();
      setTimeout(syncPreviewFrameHeight, 80);
      if (doc.fonts && doc.fonts.ready) {
        doc.fonts.ready.then(() => syncPreviewFrameHeight()).catch(() => {});
      }
      doc.querySelectorAll('img').forEach((im) => {
        if (!im.complete) {
          im.addEventListener('load', syncPreviewFrameHeight, { once: true });
          im.addEventListener('error', syncPreviewFrameHeight, { once: true });
        }
      });

      const scrollStageToTarget = (target) => {
        if (!target) return;
        const stage = $('preview-stage');
        if (!stage) { target.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
        const scale = (state.previewZoom || 100) / 100;
        const y = target.getBoundingClientRect().top * scale;
        stage.scrollTo({ top: Math.max(0, y - 48), behavior: 'smooth' });
      };

      // Bind Ctrl+F / Cmd+F live in-preview Find Bar (XHTML & Markdown Previewers!)
      previewFindCtrl?.bindDocHotkey(doc);

      // Optional Dictionary Lookup Overlay on word selection in both XHTML Previewer & Markdown Previewer!
      bindSelectionOverlay(doc, frame, {
        projectPath,
        fileHref: currentFile,
        dictionaryOnly: true,
        toast,
      });

      // Standard web browser hyperlink behaviour + optional Google Play Books / Kindle Footnote Overlay!
      doc.addEventListener('click', async (e) => {
        const anchor = e.target?.closest ? e.target.closest('a[href]') : null;
        if (!anchor) return;
        const rawHref = (anchor.getAttribute('href') || '').trim();
        if (!rawHref) return;

        e.preventDefault();
        e.stopPropagation();

        if (/^(https?:|mailto:)/i.test(rawHref)) {
          api.openExternalURL(rawHref).catch(() => {});
          return;
        }

        const resolved = resolveRelativeProjectPath(currentFile, rawHref);

        const jumpToTarget = async () => {
          if (resolved.path === currentFile && resolved.fragment) {
            const target = doc.getElementById(resolved.fragment) || doc.querySelector(`[name="${CSS.escape(resolved.fragment)}"]`);
            if (target) {
              scrollStageToTarget(target);
              const prevBg = target.style.backgroundColor;
              target.style.backgroundColor = 'rgba(211, 31, 38, 0.22)';
              setTimeout(() => { target.style.backgroundColor = prevBg; }, 900);
            }
          } else if (resolved.path) {
            pendingPreviewAnchor = resolved.fragment;
            await openFile(resolved.path);
          }
        };

        // Optional Google Play Books / Kindle Footnote Overlay (same-file or cross-chapter endnote!)
        if (isFootnoteOverlayEnabled() && isFootnoteRefAnchor(anchor, resolved.fragment)) {
          const fr = frame.getBoundingClientRect();
          let refContent = null;
          if (resolved.path === currentFile) {
            refContent = extractFootnoteContent(doc, resolved.fragment);
          } else if (resolved.path && state.project) {
            try {
              const targetFile = await api.readFile(resolved.path);
              if (targetFile && !targetFile.isBinary && targetFile.content) {
                const parsed = new DOMParser().parseFromString(targetFile.content, 'text/html');
                refContent = extractFootnoteContent(parsed, resolved.fragment);
              }
            } catch (_) {}
          }
          if (refContent && refContent.text) {
            showFootnotePopup({
              label: anchor.textContent?.trim() || resolved.fragment,
              text: refContent.text,
              clientX: fr.left + e.clientX,
              clientY: fr.top + e.clientY,
              onJump: jumpToTarget,
            });
            return;
          }
        }

        await jumpToTarget();
      }, true);

      if (pendingPreviewAnchor) {
        const frag = pendingPreviewAnchor;
        pendingPreviewAnchor = '';
        const target = doc.getElementById(frag) || doc.querySelector(`[name="${CSS.escape(frag)}"]`);
        if (target) scrollStageToTarget(target);
      }
    };

    frame.srcdoc = html;
  } catch (err) {
    appendLog(`Preview error: ${err}`, 'err');
  }
}

let previewFindCtrl = null;

function bindPreviewControls() {
  previewFindCtrl = attachPreviewFindController({
    hostEl: $('preview-pane'),
    getDoc: () => $('preview-frame')?.contentDocument,
    toggleBtn: $('btn-preview-find'),
  });
  $('preview-font').addEventListener('change', renderLivePreview);
  $('preview-paper').addEventListener('change', renderLivePreview);
  $('btn-preview-dict')?.addEventListener('click', () => {
    const next = !isDictionaryOverlayEnabled();
    setDictionaryOverlayEnabled(next);
    $('btn-preview-dict')?.classList.toggle('active-btn', next);
    toast(next ? 'Dictionary Overlay enabled' : 'Dictionary Overlay disabled');
  });
  $('btn-preview-fn')?.addEventListener('click', () => {
    const next = !isFootnoteOverlayEnabled();
    setFootnoteOverlayEnabled(next);
    $('btn-preview-fn')?.classList.toggle('active-btn', next);
    toast(next ? 'Footnote Overlays enabled (Play Books / Kindle style)' : 'Footnote Overlays disabled (direct jump)');
  });
  $('preview-width').addEventListener('change', () => {
    applyPreviewViewportAndZoom();
  });
  $('btn-preview-rotate')?.addEventListener('click', () => {
    state.previewLandscape = !state.previewLandscape;
    applyPreviewViewportAndZoom();
  });
  $('btn-zoom-out')?.addEventListener('click', () => {
    state.previewZoom = Math.max(50, state.previewZoom - 10);
    applyPreviewViewportAndZoom();
  });
  $('btn-zoom-in')?.addEventListener('click', () => {
    state.previewZoom = Math.min(200, state.previewZoom + 10);
    applyPreviewViewportAndZoom();
  });
  $('btn-zoom-reset100')?.addEventListener('click', () => {
    state.previewZoom = 100;
    applyPreviewViewportAndZoom();
    toast('Preview zoom reset to 100%');
  });
  // SVG Preview: Extract & Copy <text>/<tspan> nodes directly, or Rasterise + Offline OCR!
  $('btn-svg-copy-text')?.addEventListener('click', async () => {
    const tab = getActiveTab();
    if (!tab || !isSVGTab(tab)) return;
    try {
      const parser = new DOMParser();
      const svgDoc = parser.parseFromString(tab.content || '', 'image/svg+xml');
      const nodes = Array.from(svgDoc.querySelectorAll('text, tspan, title, desc'));
      const seen = new Set();
      const lines = [];
      for (const n of nodes) {
        if (n.tagName.toLowerCase() === 'tspan' && n.parentElement?.tagName.toLowerCase() === 'text') continue;
        const txt = (n.textContent || '').replace(/\s+/g, ' ').trim();
        if (txt && !seen.has(txt)) { seen.add(txt); lines.push(txt); }
      }
      const extracted = lines.join('\n').trim();
      if (!extracted) {
        toast('No <text> elements in this SVG — try "🔍 OCR SVG" for outlined text!');
        return;
      }
      await navigator.clipboard.writeText(extracted);
      toast(`Copied ${extracted.length} chars of SVG text to clipboard!`);
    } catch (err) {
      toast(`SVG text copy failed: ${err}`);
    }
  });
  $('btn-svg-ocr')?.addEventListener('click', async () => {
    const tab = getActiveTab();
    if (!tab || !isSVGTab(tab)) return;
    const btn = $('btn-svg-ocr');
    if (btn) { btn.disabled = true; btn.textContent = '⏳ OCR…'; }
    try {
      const svgBlob = new Blob([tab.content || ''], { type: 'image/svg+xml;charset=utf-8' });
      const blobUrl = URL.createObjectURL(svgBlob);
      const pngDataUrl = await new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => {
          const w = Math.min(3200, Math.max(800, (img.naturalWidth || 900) * 2));
          const h = Math.min(3200, Math.max(600, (img.naturalHeight || 600) * 2));
          const c = document.createElement('canvas');
          c.width = w; c.height = h;
          const ctx2d = c.getContext('2d');
          ctx2d.fillStyle = '#FFFFFF';
          ctx2d.fillRect(0, 0, w, h);
          ctx2d.drawImage(img, 0, 0, w, h);
          URL.revokeObjectURL(blobUrl);
          resolve(c.toDataURL('image/png'));
        };
        img.onerror = (err) => { URL.revokeObjectURL(blobUrl); reject(err); };
        img.src = blobUrl;
      });
      const res = await api.runDataURLOCR(pngDataUrl, 'eng');
      const txt = (res?.text || '').trim();
      if (!txt) {
        toast('SVG OCR completed — no readable text detected');
      } else {
        try { await navigator.clipboard.writeText(txt); } catch (_) {}
        toast(`SVG OCR (${res.engine || 'Offline'}): extracted ${txt.length} chars!`);
        let box = document.getElementById('svg-ocr-drawer');
        if (!box) {
          box = document.createElement('div');
          box.id = 'svg-ocr-drawer';
          box.style.cssText = 'padding:8px 10px;border-top:2px solid var(--syn-entity,#BD93F9);background:var(--bg-panel);display:flex;flex-direction:column;gap:6px;max-height:280px;overflow:auto';
          $('preview-pane')?.appendChild(box);
        }
        box.innerHTML = `
          <div style="display:flex;align-items:center;justify-content:space-between;gap:6px">
            <strong style="font-size:11.5px">🔍 SVG OCR (${escapeHTML(res.engine || 'Offline')})</strong>
            <div style="display:flex;gap:4px">
              <button type="button" class="small-btn" id="svg-ocr-copy">Copy</button>
              <button type="button" class="icon-mini" id="svg-ocr-close">✕</button>
            </div>
          </div>
          ${renderOCREditorBarHTML('svgocr')}
          <textarea id="svg-ocr-ta" rows="5">${escapeHTML(txt)}</textarea>
        `;
        const ta = box.querySelector('#svg-ocr-ta');
        wireOCREditorArea(box, 'svgocr', ta, { getLang: () => 'eng', toast });
        box.querySelector('#svg-ocr-copy')?.addEventListener('click', () => {
          navigator.clipboard?.writeText(ta?.value || txt).catch(() => {});
          toast('Copied SVG OCR text');
        });
        box.querySelector('#svg-ocr-close')?.addEventListener('click', () => box.remove());
      }
    } catch (err) {
      toast(`SVG OCR failed: ${err}`);
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = '🔍 OCR SVG'; }
    }
  });
  bindInlineNumericBadge($('btn-zoom-reset'), {
    getValue: () => state.previewZoom || 100,
    min: 40,
    max: 300,
    step: 5,
    suffix: '%',
    defaultValue: 100,
    onApply: (val) => {
      state.previewZoom = val;
      applyPreviewViewportAndZoom();
    },
  });
  const syncPrevFontBadge = () => {
    const b = $('btn-prev-font-reset');
    if (b) b.textContent = `${state.previewFontSize}px`;
  };
  $('btn-prev-font-dec')?.addEventListener('click', () => {
    state.previewFontSize = Math.max(10, (state.previewFontSize || 16) - 1);
    syncPrevFontBadge();
    renderLivePreview();
  });
  bindInlineNumericBadge($('btn-prev-font-reset'), {
    getValue: () => state.previewFontSize || 16,
    min: 9,
    max: 48,
    step: 1,
    suffix: 'px',
    defaultValue: 16,
    onApply: (val) => {
      state.previewFontSize = val;
      syncPrevFontBadge();
      renderLivePreview();
    },
  });
  $('btn-prev-font-inc')?.addEventListener('click', () => {
    state.previewFontSize = Math.min(36, (state.previewFontSize || 16) + 1);
    syncPrevFontBadge();
    renderLivePreview();
  });
  $('btn-refresh-preview').addEventListener('click', renderLivePreview);
  $('btn-preview-fs')?.addEventListener('click', () => {
    setPreviewFullscreen(!state.previewFullscreen);
  });
}

// --- Welcome Screen (with persistent searchable/sortable Projects) ---
async function reloadProjectList() {
  try {
    state.recentProjects = await api.listProjectsFiltered(state.projectSort, state.projectQuery);
  } catch (_) {}
}

function projectSortOptionsHTML() {
  const opts = [
    ['recent', 'Recently Opened'],
    ['alpha_asc', 'A → Z (Title)'],
    ['alpha_desc', 'Z → A (Title)'],
    ['added_desc', 'Date Added (Newest)'],
    ['added_asc', 'Date Added (Oldest)'],
  ];
  return opts.map(([v, lbl]) => `<option value="${v}" ${state.projectSort === v ? 'selected' : ''}>${lbl}</option>`).join('');
}

function renderWelcome() {
  const recentHTML = state.recentProjects.length
    ? state.recentProjects.map((p) => `
      <div class="recent-item" data-open-path="${escapeHTML(p.path)}" data-proj-id="${p.id}" data-exists="${p.existsOnDisk !== false ? '1' : '0'}">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:6px">
          <span class="recent-item-title">${escapeHTML(p.title || p.name)}</span>
          ${p.existsOnDisk === false ? '<span class="lib-val-pill err">⚠ Folder Missing</span>' : '<span class="lib-val-pill clean">Ready</span>'}
        </div>
        <span class="recent-item-meta">${escapeHTML(p.author || 'Unknown Author')} · EPUB ${escapeHTML(p.epubVersion)} · ${(p.wordCount || 0).toLocaleString()} words (~${p.estimatedPages || 0} pp @ ${p.trimWidthIn || 5}×${p.trimHeightIn || 8}")</span>
        <span class="recent-item-meta">${escapeHTML(p.path)}</span>
      </div>
    `).join('')
    : '<div class="mini-card-sub">No matching projects. Open a folder or create a new book to get started.</div>';

  const sampleBtn = state.appInfo?.hasSample
    ? `<button class="welcome-btn" id="welcome-sample"><span>Open Repository Sample Book (e-book/)</span><small>Test EPUB</small></button>`
    : '';

  $('welcome-view').innerHTML = `
    <div class="welcome-hero">
      <div class="welcome-badge">Motley Press · Go + Wails + SQLite</div>
      <h1>Ebookbuild Studio</h1>
      <p class="welcome-subtitle">A focused, plugin-free IDE and micropublisher studio for crafting standards-compliant EPUB 2.0.1 &amp; 3.3 books.</p>
      <div class="welcome-grid">
        <div class="welcome-card">
          <h3>Start</h3>
          <div class="welcome-action-list">
            <button class="welcome-btn" id="welcome-new"><span>New Book Project…</span><small>5×8" Starter</small></button>
            <button class="welcome-btn" id="welcome-open-file"><span>Open Any File…</span><small>Ctrl+Shift+O</small></button>
            <button class="welcome-btn" id="welcome-scratch"><span>📝 New Casual / Scratch File (No Project)</span><small>Ctrl+Alt+N</small></button>
            <button class="welcome-btn" id="welcome-open"><span>Open Project Folder…</span><small>metadata.json</small></button>
            <button class="welcome-btn" id="welcome-import-epub"><span>Import .epub Archive into Project…</span><small>Unpack &amp; Fix</small></button>
            ${sampleBtn}
            <button class="welcome-btn" id="welcome-reader"><span>Open EPUB / PDF in Reader…</span><small>1/2-Page + Full</small></button>
            <button class="welcome-btn" id="welcome-regex"><span>Go RE2 Regex Lab &amp; Reference</span><small>Test &amp; Replace</small></button>
            <button class="welcome-btn" id="welcome-import"><span>Import Manuscript…</span><small>DOCX / MD / PDF</small></button>
          </div>
        </div>
        <div class="welcome-card">
          <h3>Saved Projects (Persistent Folders)</h3>
          <div class="proj-switcher-controls" style="margin-bottom:10px">
            <input type="text" id="wel-proj-search" value="${escapeHTML(state.projectQuery)}" placeholder="Search projects…" />
            <select id="wel-proj-sort" title="Sort Projects">${projectSortOptionsHTML()}</select>
          </div>
          <div class="welcome-action-list" style="max-height:310px;overflow-y:auto">${recentHTML}</div>
        </div>
      </div>
    </div>
  `;

  $('welcome-new')?.addEventListener('click', showNewProjectModal);
  $('welcome-scratch')?.addEventListener('click', () => createAdHocScratchFile('.txt', ''));
  $('welcome-open-file')?.addEventListener('click', handleOpenAnyFileDialog);
  $('welcome-open')?.addEventListener('click', handleOpenProjectDialog);
  $('welcome-import-epub')?.addEventListener('click', handleImportEPUBProject);
  $('welcome-sample')?.addEventListener('click', handleOpenSample);
  $('welcome-reader')?.addEventListener('click', openBookReaderDialog);
  $('welcome-regex')?.addEventListener('click', openRegexLabTab);
  $('welcome-import')?.addEventListener('click', showImportModal);

  $('wel-proj-search')?.addEventListener('input', async (e) => {
    state.projectQuery = e.target.value;
    await reloadProjectList();
    renderWelcome();
    const inp = $('wel-proj-search');
    if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
  });
  $('wel-proj-sort')?.addEventListener('change', async (e) => {
    state.projectSort = e.target.value;
    await api.setSetting('projectSort', state.projectSort).catch(() => {});
    await reloadProjectList();
    renderWelcome();
    if (state.activeView === 'explorer') renderSidebar();
  });

  $('welcome-view').querySelectorAll('[data-open-path]').forEach((el) => {
    el.addEventListener('click', async () => {
      if (el.dataset.exists === '0') {
        const relink = window.confirm('This saved project folder no longer exists at that path. Locate its new folder now?');
        if (relink) {
          const ps = await api.relinkProjectDialog(Number(el.dataset.projId)).catch((err) => { toast(String(err)); return null; });
          if (ps) await applyProjectState(ps);
        }
        return;
      }
      await switchToProjectPath(el.dataset.openPath);
    });
  });
}

// --- Sidebar Views ---
function renderSidebar() {
  const titleMap = {
    explorer: 'EXPLORER',
    spine: 'BOOK SPINE & TOC',
    search: 'SEARCH',
    metadata: 'METADATA & PRINT',
    build: 'BUILD & VALIDATE',
    library: 'LIBRARY',
    notes: 'STUDIO NOTES',
    git: 'GIT & GITHUB SCM',
    scan: 'SCAN & OCR',
    crm: 'MICROPUBLISHER CRM',
    help: 'HELP & HANDBOOK',
    settings: 'STUDIO SETTINGS',
  };
  $('sidebar-title').textContent = titleMap[state.activeView] || 'STUDIO';
  const actions = $('sidebar-actions');
  const body = $('sidebar-body');
  actions.innerHTML = '';
  body.innerHTML = '';

  switch (state.activeView) {
    case 'explorer':
      renderExplorerView(actions, body);
      break;
    case 'spine':
      renderSpineView(actions, body);
      break;
    case 'search':
      renderSearchView(body);
      break;
    case 'metadata':
      renderMetadataView(body);
      break;
    case 'build':
      renderBuildView(body);
      break;
    case 'library':
      renderLibrarySidebarView(body);
      break;
    case 'notes':
      renderNotesSidebarView(body);
      break;
    case 'git':
      body.innerHTML = `
        <div class="side-section">
          <h4>Git &amp; GitHub Source Control</h4>
          <p class="mini-card-sub">Stage, diff, commit, switch branches, and push/pull right inside Ebookbuild Studio.</p>
          <button class="btn btn-primary btn-block" id="sb-open-git">Open Git &amp; Diff Tab</button>
        </div>`;
      $('sb-open-git')?.addEventListener('click', openGitTab);
      break;
    case 'scan':
      body.innerHTML = `
        <div class="side-section">
          <h4>Scan &amp; OCR (Acquire &amp; Proof)</h4>
          <p class="mini-card-sub">ABBYY FineReader / NAPS2-style book scanning (300 DPI JPG/TIFF) + Tesseract OCR straight to EPUB 3 XHTML.</p>
          <button class="btn btn-primary btn-block" id="sb-open-scan">Open Scan &amp; OCR Tab</button>
          <div style="height:6px"></div>
          <button class="btn btn-block" id="sb-open-pdftools">Open PDF Toolkit Tab</button>
        </div>`;
      $('sb-open-scan')?.addEventListener('click', openScanOCRTab);
      $('sb-open-pdftools')?.addEventListener('click', openPDFToolkitTab);
      break;
    case 'crm':
      renderCRMView(body);
      break;
    case 'help':
      body.innerHTML = `
        <div class="side-section">
          <h4>Help &amp; Micropublisher Handbook</h4>
          <p class="mini-card-sub">Offline guide covering EPUB craft, Pre-Flight, writing systems, PDF Studio, copyright &amp; shortcuts.</p>
          <div style="display:flex;flex-direction:column;gap:4px;margin-top:8px">
            ${HELP_SECTIONS.map((s) => `<button type="button" class="btn btn-block" style="text-align:left;font-size:11.5px;padding:5px 8px" data-sb-help="${escapeHTML(s.id)}">${s.icon} ${escapeHTML(s.title)}</button>`).join('')}
          </div>
        </div>
        <div class="side-section">
          <h4>Quick Reference</h4>
          <button type="button" class="btn btn-block" id="sb-help-rules">⚙ Pre-Flight Rulelist</button>
          <div style="height:5px"></div>
          <button type="button" class="btn btn-block" id="sb-help-css">🎨 CSS &amp; EPUB 3.3 Ref</button>
          <div style="height:5px"></div>
          <button type="button" class="btn btn-block" id="sb-help-about">About Ebookbuild Studio</button>
        </div>`;
      body.querySelectorAll('[data-sb-help]').forEach((b) => {
        b.addEventListener('click', () => openHelpCenterTab(b.dataset.sbHelp));
      });
      $('sb-help-rules')?.addEventListener('click', showPreflightRulelistModal);
      $('sb-help-css')?.addEventListener('click', openCSSRefTab);
      $('sb-help-about')?.addEventListener('click', showAboutModal);
      break;
    case 'settings':
      renderSettingsView(body);
      break;
  }
}

function renderProjectSwitcherBox(parent) {
  const box = document.createElement('div');
  box.className = 'proj-switcher-box';
  const validProjects = state.recentProjects.filter((p) => p.existsOnDisk !== false);
  const missingCount = state.recentProjects.length - validProjects.length;
  const curPath = state.project ? state.project.path : '';

  box.innerHTML = `
    <div style="display:flex;align-items:center;justify-content:space-between;gap:4px;margin-bottom:5px">
      <span class="sidebar-title">PROJECT WORKSPACE</span>
      <span style="display:inline-flex;gap:3px">
        <button type="button" class="icon-mini" id="exp-add-folder" title="Open Project Folder…">Open…</button>
        <button type="button" class="icon-mini" id="exp-manage-proj" title="Manage, Search, Relink &amp; Prune Saved Projects">Manage${missingCount ? ` (${missingCount}!)` : ''}</button>
      </span>
    </div>
    <select id="exp-proj-select" style="width:100%;background:var(--bg-input);color:var(--fg-strong);border:1px solid var(--border-strong);border-radius:4px;padding:4px 6px;font-size:12px" title="Switch Active Book Project">
      <option value="">${state.project ? '— Switch Project —' : '— Select a Saved Project —'}</option>
      ${validProjects.map((p) => `<option value="${escapeHTML(p.path)}" ${p.path === curPath ? 'selected' : ''}>${escapeHTML(p.title || p.name)}</option>`).join('')}
    </select>
  `;

  box.querySelector('#exp-add-folder').addEventListener('click', handleOpenProjectDialog);
  box.querySelector('#exp-manage-proj').addEventListener('click', showProjectManagerModal);
  box.querySelector('#exp-proj-select').addEventListener('change', async (e) => {
    const target = e.target.value;
    if (!target) return;
    await switchToProjectPath(target);
  });
  parent.appendChild(box);
}

async function showProjectManagerModal() {
  await reloadProjectList();
  const renderBody = () => {
    const missing = state.recentProjects.filter((p) => p.existsOnDisk === false).length;
    openModal(`
      <h2>Project Folder Manager</h2>
      <p>Switch cleanly between book project folders, relink moved folders, or prune missing entries without cluttering the Explorer.</p>
      <div style="display:flex;gap:6px;margin-bottom:10px;flex-wrap:wrap">
        <input type="text" id="pm-search" value="${escapeHTML(state.projectQuery)}" placeholder="Filter saved projects…" style="flex:1;min-width:160px;background:var(--bg-input);color:var(--fg-strong);border:1px solid var(--border-strong);border-radius:4px;padding:5px 8px;font-size:12px"/>
        <select id="pm-sort" class="reader-select">${projectSortOptionsHTML()}</select>
        <button type="button" class="btn btn-primary" id="pm-open-new">+ Open Folder…</button>
        ${missing > 0 ? `<button type="button" class="btn" id="pm-prune" style="color:var(--warning)">Prune ${missing} Missing</button>` : ''}
      </div>
      <div style="max-height:340px;overflow-y:auto;display:flex;flex-direction:column;gap:6px">
        ${state.recentProjects.map((p) => {
          const isCurrent = state.project && state.project.path === p.path;
          const ok = p.existsOnDisk !== false;
          return `
            <div class="mini-card" style="margin:0;${isCurrent ? 'border-color:var(--accent);background:var(--accent-soft)' : ''}">
              <div class="mini-card-head">
                <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap"><strong>${escapeHTML(p.title || p.name)}</strong> ${isCurrent ? '<span class="lib-val-pill clean">Active</span>' : ''}</span>
                <span style="display:inline-flex;gap:4px;flex-shrink:0">
                  <span class="lib-val-pill ${ok ? 'clean' : 'err'}">${ok ? '✓ On Disk' : '⚠ Missing'}</span>
                  ${ok ? `<button type="button" class="small-btn" data-pm-open="${escapeHTML(p.path)}">Open</button>` : `<button type="button" class="small-btn" data-pm-relink="${p.id}">Relink…</button>`}
                  <button type="button" class="icon-mini" data-pm-forget="${p.id}" title="Remove from catalog (keeps files on disk)">×</button>
                </span>
              </div>
              <div class="mini-card-sub" style="word-break:break-all;margin-top:3px">${escapeHTML(p.path)}</div>
            </div>
          `;
        }).join('') || '<div class="mini-card-sub">No saved project folders yet.</div>'}
      </div>
      <div class="modal-footer">
        <button type="button" class="btn" id="pm-create">New Book Project…</button>
        <button type="button" class="btn btn-primary" id="modal-cancel">Done</button>
      </div>
    `);
    $('modal-card').classList.add('modal-card-wide');
    $('modal-cancel').addEventListener('click', () => { $('modal-card').classList.remove('modal-card-wide'); closeModal(); });
    $('pm-create').addEventListener('click', () => { $('modal-card').classList.remove('modal-card-wide'); showNewProjectModal(); });
    $('pm-open-new').addEventListener('click', async () => {
      $('modal-card').classList.remove('modal-card-wide');
      closeModal();
      await handleOpenProjectDialog();
    });
    $('pm-prune')?.addEventListener('click', async () => {
      const removed = await api.pruneMissingProjects().catch(() => 0);
      await reloadProjectList();
      toast(`Pruned ${removed} missing project entry(s)`);
      renderSidebar();
      renderBody();
    });
    let pmTimer = null;
    $('pm-search').addEventListener('input', (e) => {
      state.projectQuery = e.target.value;
      clearTimeout(pmTimer);
      pmTimer = setTimeout(async () => {
        await reloadProjectList();
        renderBody();
        const inp = $('pm-search');
        if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
      }, 160);
    });
    $('pm-sort').addEventListener('change', async (e) => {
      state.projectSort = e.target.value;
      await api.setSetting('projectSort', state.projectSort).catch(() => {});
      await reloadProjectList();
      renderBody();
    });
    $('modal-card').querySelectorAll('[data-pm-open]').forEach((b) => {
      b.addEventListener('click', async () => {
        $('modal-card').classList.remove('modal-card-wide');
        closeModal();
        await switchToProjectPath(b.dataset.pmOpen);
      });
    });
    $('modal-card').querySelectorAll('[data-pm-relink]').forEach((b) => {
      b.addEventListener('click', async () => {
        const ps = await api.relinkProjectDialog(Number(b.dataset.pmRelink)).catch((err) => { toast(String(err)); return null; });
        if (ps) {
          $('modal-card').classList.remove('modal-card-wide');
          closeModal();
          await applyProjectState(ps);
          toast('Relinked & opened moved project folder');
        }
      });
    });
    $('modal-card').querySelectorAll('[data-pm-forget]').forEach((b) => {
      b.addEventListener('click', async () => {
        await api.deleteProjectRecord(Number(b.dataset.pmForget));
        await reloadProjectList();
        renderSidebar();
        renderBody();
      });
    });
  };
  renderBody();
}

const IS_MAC_OS = typeof navigator !== 'undefined' && /mac/i.test(navigator.platform || navigator.userAgent || '');
const EXP_KEYS = IS_MAC_OS
  ? { cut: '⌘X', copy: '⌘C', paste: '⌘V / ⌥⌘V', move: '⇧⌘M', rename: 'F2 / ↩', dup: '⌘D', del: '⌘⌫', props: '⌘I / ⌥↩' }
  : { cut: 'Ctrl+X', copy: 'Ctrl+C', paste: 'Ctrl+V', move: 'Ctrl+Shift+M', rename: 'F2', dup: 'Ctrl+D', del: 'Del', props: 'Alt+Enter' };

function syncOpenTabsAfterMoveOrRename(oldRel, nextRel, isDir) {
  const oldPrefix = oldRel + '/';
  for (const tab of state.openTabs) {
    if (tab.path === oldRel) {
      tab.path = nextRel;
      tab.name = nextRel.split('/').pop();
      if (state.activeTabPath === oldRel) state.activeTabPath = nextRel;
    } else if (isDir && tab.path && tab.path.startsWith(oldPrefix)) {
      const updated = nextRel + '/' + tab.path.slice(oldPrefix.length);
      if (state.activeTabPath === tab.path) state.activeTabPath = updated;
      tab.path = updated;
    }
  }
  if (state.explorerSelectedPath === oldRel) state.explorerSelectedPath = nextRel;
}

function collectAllProjectDirs(nodes, out = []) {
  for (const n of nodes || []) {
    if (n.isDir) {
      out.push(n.path);
      if (n.children) collectAllProjectDirs(n.children, out);
    }
  }
  return out;
}

function findTreeNodeByPath(nodes, targetPath) {
  for (const n of nodes || []) {
    if (n.path === targetPath) return n;
    if (n.isDir && n.children) {
      const hit = findTreeNodeByPath(n.children, targetPath);
      if (hit) return hit;
    }
  }
  return null;
}

async function explorerDuplicatePath(relPath) {
  if (!relPath) return;
  try {
    const created = await api.copyPath(relPath, '');
    const ps = await api.refreshProject();
    state.project.tree = ps.tree;
    state.project.stats = ps.stats;
    state.explorerSelectedPath = created;
    renderSidebar();
    updateStatusBar();
    toast(`Duplicated → ${created}`);
  } catch (err) {
    toast(`Duplicate failed: ${err}`);
  }
}

async function explorerDeletePath(relPath, isDir) {
  if (!relPath) return;
  const ok = window.confirm(`Delete ${isDir ? 'folder' : 'file'} "${relPath}" from disk?`);
  if (!ok) return;
  try {
    await api.deletePath(relPath);
    const prefix = relPath + '/';
    state.openTabs = state.openTabs.filter((t) => t.path !== relPath && !t.path.startsWith(prefix));
    if (state.activeTabPath === relPath || (state.activeTabPath && state.activeTabPath.startsWith(prefix))) {
      state.activeTabPath = state.openTabs[0]?.path || null;
    }
    if (state.explorerSelectedPath === relPath) state.explorerSelectedPath = '';
    if (state.explorerClipboard?.path === relPath) state.explorerClipboard = null;
    const ps = await api.refreshProject();
    state.project.tree = ps.tree;
    state.project.stats = ps.stats;
    renderTabs();
    renderActiveEditor();
    renderSidebar();
    updateStatusBar();
    toast(`Deleted ${relPath}`);
  } catch (err) {
    toast(`Delete failed: ${err}`);
  }
}

async function explorerMoveIntoDir(srcRel, dstDirRel, isDir) {
  if (!srcRel) return;
  try {
    const moved = await api.movePath(srcRel, dstDirRel);
    if (moved === srcRel) {
      toast('Already in that folder');
      return;
    }
    syncOpenTabsAfterMoveOrRename(srcRel, moved, isDir);
    if (dstDirRel) state.expandedDirs.add(dstDirRel);
    if (state.explorerClipboard?.path === srcRel && state.explorerClipboard.op === 'cut') {
      state.explorerClipboard = null;
    }
    const ps = await api.refreshProject();
    state.project.tree = ps.tree;
    state.project.stats = ps.stats;
    renderTabs();
    renderActiveEditor();
    renderSidebar();
    updateStatusBar();
    toast(`Moved → ${moved}`);
  } catch (err) {
    toast(`Move failed: ${err}`);
  }
}

async function explorerPasteIntoTarget(targetRel = '', targetIsDir = false, forceMove = false) {
  const clip = state.explorerClipboard;
  if (!clip || !clip.path) {
    toast('Explorer clipboard is empty — Cut or Copy a file/folder first');
    return;
  }
  let destDir = '';
  if (targetRel) {
    if (targetIsDir) {
      destDir = targetRel;
    } else {
      const idx = targetRel.lastIndexOf('/');
      destDir = idx > 0 ? targetRel.slice(0, idx) : '';
    }
  }
  if (clip.op === 'cut' || forceMove) {
    await explorerMoveIntoDir(clip.path, destDir, clip.isDir);
  } else {
    try {
      const base = clip.path.split('/').pop();
      const candidate = destDir ? `${destDir}/${base}` : base;
      const exists = Boolean(findTreeNodeByPath(state.project?.tree, candidate));
      const dstRel = exists ? '' : candidate;
      const created = await api.copyPath(clip.path, dstRel);
      if (destDir) state.expandedDirs.add(destDir);
      const ps = await api.refreshProject();
      state.project.tree = ps.tree;
      state.project.stats = ps.stats;
      state.explorerSelectedPath = created;
      renderSidebar();
      updateStatusBar();
      toast(`Pasted copy → ${created}`);
    } catch (err) {
      toast(`Paste failed: ${err}`);
    }
  }
}

function showMovePathModal(srcRel, isDir) {
  if (!state.project || !srcRel) return;
  const dirs = [''].concat(collectAllProjectDirs(state.project.tree, []).filter((d) => d !== srcRel && !d.startsWith(srcRel + '/')));
  const curParent = srcRel.includes('/') ? srcRel.slice(0, srcRel.lastIndexOf('/')) : '';
  openModal(`
    <h3>📦 Move ${isDir ? 'Folder' : 'File'}</h3>
    <p class="mini-card-sub" style="margin-bottom:10px">Move <code>${escapeHTML(srcRel)}</code> into a target folder (open tabs update automatically):</p>
    <form id="move-path-form">
      <div class="field">
        <label>Destination Folder</label>
        <select id="mv-dest-dir">
          ${dirs.map((d) => `<option value="${escapeHTML(d)}" ${d === curParent ? 'selected' : ''}>${d ? `📁 ${escapeHTML(d)}` : '📁 / (Project Root)'}</option>`).join('')}
        </select>
      </div>
      <div class="field">
        <label>Or Type Custom Folder Path</label>
        <input type="text" id="mv-dest-custom" value="${escapeHTML(curParent)}" placeholder="Leave blank for project root, e.g. OEBPS/text"/>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn" id="modal-cancel">Cancel</button>
        <button type="submit" class="btn btn-primary">Move Here</button>
      </div>
    </form>
  `);
  const sel = $('mv-dest-dir');
  const inp = $('mv-dest-custom');
  sel?.addEventListener('change', () => { if (inp) inp.value = sel.value; });
  $('modal-cancel')?.addEventListener('click', closeModal);
  $('move-path-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const dst = String(inp?.value ?? sel?.value ?? '').trim().replace(/^\/+|\/+$/g, '');
    closeModal();
    await explorerMoveIntoDir(srcRel, dst, isDir);
  });
}

// Windows Properties + macOS Get Info hybrid inspector modal
async function showFilePropertiesModal(relPath) {
  if (!state.project || !relPath) return;
  try {
    const info = await api.getFileProperties(relPath);
    if (!info) return;
    const fileLoc = !info.isDir ? (state.fileLocales?.[info.relPath] || '') : '';
    openModal(`
      <div class="fprop-head">
        <div class="fprop-icon">${info.isDir ? '📁' : (info.imageWidth ? '🖼' : (info.isText ? '📄' : '📦'))}</div>
        <div style="min-width:0;flex:1">
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
            <h3 style="margin:0;font-size:15px;overflow:hidden;text-overflow:ellipsis">${escapeHTML(info.name)}</h3>
            <span class="lib-val-pill clean" style="font-size:10px">${escapeHTML(info.kind)}</span>
            ${info.isReadOnly ? '<span class="lib-val-pill warn" style="font-size:10px">Read-Only</span>' : ''}
          </div>
          <div class="mini-card-sub" style="margin-top:2px">${escapeHTML(info.sizeFormatted)}${info.isDir ? ` · ${info.fileCount} file(s), ${info.dirCount} subfolder(s)` : ''}</div>
        </div>
      </div>

      <div class="fprop-section">
        <div class="fprop-sec-title">General (Properties / Get Info)</div>
        <div class="fprop-grid">
          <span class="fprop-lbl">Kind:</span><span>${escapeHTML(info.kind)}${info.mimeType ? ` (<code>${escapeHTML(info.mimeType)}</code>)` : ''}</span>
          <span class="fprop-lbl">Where:</span><span><code>${escapeHTML(info.parentDir)}</code></span>
          <span class="fprop-lbl">Relative Path:</span><span><code>${escapeHTML(info.relPath)}</code></span>
          <span class="fprop-lbl">Full Path:</span><span style="word-break:break-all;font-size:11px"><code>${escapeHTML(info.fullPath)}</code> <button type="button" class="small-btn" data-copy-txt="${escapeHTML(info.fullPath)}" style="padding:0 5px;font-size:10px">Copy</button></span>
          <span class="fprop-lbl">Size:</span><span>${escapeHTML(info.sizeFormatted)}</span>
          <span class="fprop-lbl">Modified:</span><span>${escapeHTML(info.modifiedAt)}</span>
          <span class="fprop-lbl">Permissions:</span><span><code>${escapeHTML(info.permissions)}</code></span>
        </div>
      </div>

      ${info.isText ? `
      <div class="fprop-section">
        <div class="fprop-sec-title">Editorial &amp; Document Info</div>
        <div class="fprop-grid">
          <span class="fprop-lbl">Counts:</span><span><strong>${(info.wordCount || 0).toLocaleString()}</strong> words · ${(info.lineCount || 0).toLocaleString()} lines · ${(info.charCount || 0).toLocaleString()} chars</span>
          <span class="fprop-lbl">Encoding / EOL:</span><span>UTF-8${info.hasBOM ? ' (with BOM ⚠)' : ' (clean, no BOM ✓)'} · ${escapeHTML(info.eol || 'LF')}</span>
          ${info.xmlLang ? `<span class="fprop-lbl">XHTML xml:lang:</span><span><code>${escapeHTML(info.xmlLang)}</code>${fileLoc ? ` · Override: <code>${escapeHTML(fileLoc)}</code>` : ''}</span>` : ''}
          ${info.htmlTitle ? `<span class="fprop-lbl">&lt;title&gt;:</span><span>${escapeHTML(info.htmlTitle)}</span>` : ''}
        </div>
      </div>` : ''}

      ${info.imageWidth ? `
      <div class="fprop-section">
        <div class="fprop-sec-title">Image Dimensions</div>
        <div class="fprop-grid">
          <span class="fprop-lbl">Resolution:</span><span><strong>${info.imageWidth} × ${info.imageHeight} px</strong></span>
        </div>
      </div>` : ''}

      ${(info.md5 || info.sha256) ? `
      <div class="fprop-section">
        <div class="fprop-sec-title">Archival Checksums (ARC)</div>
        <div class="fprop-grid">
          ${info.md5 ? `<span class="fprop-lbl">MD5:</span><span style="font-size:11px;word-break:break-all"><code>${escapeHTML(info.md5)}</code> <button type="button" class="small-btn" data-copy-txt="${escapeHTML(info.md5)}" style="padding:0 5px;font-size:10px">Copy</button></span>` : ''}
          ${info.sha256 ? `<span class="fprop-lbl">SHA-256:</span><span style="font-size:10.5px;word-break:break-all"><code>${escapeHTML(info.sha256)}</code> <button type="button" class="small-btn" data-copy-txt="${escapeHTML(info.sha256)}" style="padding:0 5px;font-size:10px">Copy</button></span>` : ''}
        </div>
      </div>` : ''}

      <div class="modal-footer" style="margin-top:10px;justify-content:space-between;flex-wrap:wrap;gap:6px">
        <div style="display:flex;gap:5px;flex-wrap:wrap">
          <button type="button" class="small-btn" id="fp-rename">✎ Rename (${EXP_KEYS.rename})</button>
          <button type="button" class="small-btn" id="fp-move">📦 Move… (${EXP_KEYS.move})</button>
          <button type="button" class="small-btn" id="fp-dup">⧉ Duplicate (${EXP_KEYS.dup})</button>
          <button type="button" class="small-btn" id="fp-open-os">↗ Open Externally</button>
        </div>
        <button type="button" class="btn btn-primary" id="modal-cancel">Close</button>
      </div>
    `);
    $('modal-body')?.querySelectorAll('[data-copy-txt]').forEach((b) => {
      b.addEventListener('click', () => {
        navigator.clipboard?.writeText(b.dataset.copyTxt || '').catch(() => {});
        toast('Copied to clipboard');
      });
    });
    $('fp-rename')?.addEventListener('click', () => { closeModal(); showRenamePathModal(info.relPath, info.isDir); });
    $('fp-move')?.addEventListener('click', () => { closeModal(); showMovePathModal(info.relPath, info.isDir); });
    $('fp-dup')?.addEventListener('click', () => { closeModal(); explorerDuplicatePath(info.relPath); });
    $('fp-open-os')?.addEventListener('click', () => api.openPathInDefaultApp(info.relPath).catch((err) => toast(`Open failed: ${err}`)));
    $('modal-cancel')?.addEventListener('click', closeModal);
  } catch (err) {
    toast(`Could not read properties: ${err}`);
  }
}

let _expContentSearchTimer = null;

function buildExplorerMatcher(query, caseSens, isRegex) {
  const q = String(query || '').trim();
  if (!q) return { active: false, fn: () => true, highlight: (s) => escapeHTML(s), err: '' };
  if (isRegex) {
    try {
      const re = new RegExp(q, caseSens ? '' : 'i');
      const gRe = new RegExp(q, caseSens ? 'g' : 'gi');
      return {
        active: true,
        fn: (str) => re.test(str),
        highlight: (str) => escapeHTML(str).replace(gRe, (m) => (m ? `<mark class="exp-hit">${m}</mark>` : m)),
        err: '',
      };
    } catch (err) {
      return { active: true, fn: () => false, highlight: (s) => escapeHTML(s), err: String(err?.message || 'Invalid regex') };
    }
  }
  const needle = caseSens ? q : q.toLowerCase();
  const escRe = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), caseSens ? 'g' : 'gi');
  return {
    active: true,
    fn: (str) => (caseSens ? str : str.toLowerCase()).includes(needle),
    highlight: (str) => escapeHTML(str).replace(escRe, '<mark class="exp-hit">$&</mark>'),
    err: '',
  };
}

function renderExplorerView(actions, body) {
  renderProjectSwitcherBox(body);

  if (!state.project) {
    const emptyDiv = document.createElement('div');
    emptyDiv.className = 'side-section';
    emptyDiv.innerHTML = `
      <p class="mini-card-sub">No book folder is currently open.</p>
      <button class="btn btn-primary btn-block" id="exp-open">Open Project Folder</button>
      <div style="height:6px"></div>
      <button class="btn btn-block" id="exp-new">New Book Project</button>
      ${state.appInfo?.hasSample ? '<div style="height:6px"></div><button class="btn btn-block" id="exp-sample">Open Sample Book</button>' : ''}
    `;
    body.appendChild(emptyDiv);
    $('exp-open')?.addEventListener('click', handleOpenProjectDialog);
    $('exp-new')?.addEventListener('click', showNewProjectModal);
    $('exp-sample')?.addEventListener('click', handleOpenSample);
    return;
  }

  actions.innerHTML = `
    <button class="icon-mini" id="act-new-file" title="New File">+File</button>
    <button class="icon-mini" id="act-new-folder" title="New Folder">+Dir</button>
    <button class="icon-mini" id="act-exp-props" title="Selected File Properties / Get Info (${EXP_KEYS.props})">ℹ</button>
    <button class="icon-mini" id="act-refresh" title="Refresh Tree">↻</button>
  `;
  $('act-new-file').addEventListener('click', () => showNewFileModal('xhtml'));
  $('act-new-folder').addEventListener('click', showNewFolderModal);
  $('act-exp-props')?.addEventListener('click', () => {
    const target = state.explorerSelectedPath || state.activeTabPath;
    if (!target) { toast('Select a file or folder first'); return; }
    showFilePropertiesModal(target);
  });
  $('act-refresh').addEventListener('click', async () => {
    const ps = await api.refreshProject();
    state.project.tree = ps.tree;
    state.project.stats = ps.stats;
    renderSidebar();
    updateStatusBar();
  });

  // --- Workspace Explorer Search Bar (Filenames & File Contents + Aa Case + .* Regex) ---
  const searchBox = document.createElement('div');
  searchBox.className = 'exp-search-box';
  searchBox.innerHTML = `
    <div class="exp-search-row">
      <input type="text" id="exp-tree-search" class="exp-search-inp" value="${escapeHTML(state.explorerSearch || '')}" placeholder="Filter files &amp; contents…" spellcheck="false" autocomplete="off" />
      <button type="button" class="fw-toggle ${state.explorerSearchCase ? 'active' : ''}" id="exp-s-case" title="Match Case (Aa)">Aa</button>
      <button type="button" class="fw-toggle ${state.explorerSearchRegex ? 'active' : ''}" id="exp-s-regex" title="Regular Expression (.*)">.*</button>
      <button type="button" class="fw2-mini-btn ${state.explorerSearch ? '' : 'hidden'}" id="exp-s-clear" title="Clear Filter (Esc)">✕</button>
    </div>
    <div class="exp-search-sub">
      <div class="fw-mode-seg" title="Search Scope in Workspace Explorer">
        <button type="button" class="fw-mode-btn ${state.explorerSearchScope === 'names' ? 'active' : ''}" data-exp-scope="names" title="Filter Filenames &amp; Paths Only">Names</button>
        <button type="button" class="fw-mode-btn ${state.explorerSearchScope === 'contents' ? 'active' : ''}" data-exp-scope="contents" title="Search Inside File Contents (Go RE2)">Contents</button>
        <button type="button" class="fw-mode-btn ${state.explorerSearchScope === 'both' ? 'active' : ''}" data-exp-scope="both" title="Search Both Filenames &amp; File Contents">Both</button>
      </div>
      <span class="mini-card-sub" id="exp-s-status" style="margin-left:auto"></span>
    </div>
    ${state.explorerClipboard ? `
      <div class="exp-clip-banner">
        <span>${state.explorerClipboard.op === 'cut' ? '✂ Cut' : '⧉ Copied'}: <code>${escapeHTML(state.explorerClipboard.path.split('/').pop())}</code></span>
        <button type="button" class="small-btn" id="exp-clip-paste" style="padding:0 5px;font-size:10px" title="Paste / Move into selected folder (${EXP_KEYS.paste})">Paste</button>
        <button type="button" class="fw2-mini-btn" id="exp-clip-clear" title="Cancel clipboard">✕</button>
      </div>
    ` : ''}
  `;
  body.appendChild(searchBox);

  const treeHost = document.createElement('div');
  treeHost.id = 'exp-tree-host';
  treeHost.className = 'exp-tree-host';
  treeHost.tabIndex = 0;

  // Root drop zone when dragging items to project root
  treeHost.addEventListener('dragover', (e) => {
    if (e.target === treeHost) {
      e.preventDefault();
      treeHost.classList.add('tree-drop-target');
    }
  });
  treeHost.addEventListener('dragleave', () => treeHost.classList.remove('tree-drop-target'));
  treeHost.addEventListener('drop', async (e) => {
    if (e.target !== treeHost) return;
    e.preventDefault();
    treeHost.classList.remove('tree-drop-target');
    const srcRel = e.dataTransfer?.getData('text/x-ebs-path');
    const srcIsDir = e.dataTransfer?.getData('text/x-ebs-isdir') === '1';
    if (srcRel) await explorerMoveIntoDir(srcRel, '', srcIsDir);
  });

  const translations = state.project.stats?.translations || [];
  const transByPath = new Map(translations.map((t) => [t.folderPath, t]));

  if (translations.length) {
    const transBox = document.createElement('div');
    transBox.className = 'side-section';
    transBox.style.paddingBottom = '6px';
    transBox.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:5px">
        <span style="font-size:10.5px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:var(--fg-dim)">🌐 Translations (${translations.length})</span>
        <span class="mini-card-sub">${state.project.stats.trimWidthIn || 5}×${state.project.stats.trimHeightIn || 8}"</span>
      </div>
      <div style="display:flex;flex-direction:column;gap:4px">
        ${translations.map((tr) => `
          <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;padding:4px 7px;border:1px solid var(--border);border-radius:4px;background:var(--bg-elev);font-size:11.5px">
            <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="${escapeHTML(tr.folderPath)}">
              <strong>${escapeHTML(tr.label)}</strong>${tr.languageCode ? ` <span class="mini-card-sub">(${escapeHTML(tr.languageCode)})</span>` : ''}
            </span>
            <span class="lib-val-pill clean" style="white-space:nowrap" title="${tr.chapterFiles} file(s)">${(tr.totalWords || 0).toLocaleString()}w · ~${tr.estimatedPages || 0}p</span>
          </div>
        `).join('')}
      </div>
    `;
    body.appendChild(transBox);
  }
  body.appendChild(treeHost);

  const guessLangForFolder = (name) => {
    const low = String(name || '').toLowerCase();
    const map = {
      english: 'en', en: 'en', 'en-gb': 'en-GB', 'en-us': 'en-US',
      esperanto: 'eo', eo: 'eo',
      french: 'fr', francais: 'fr', français: 'fr', fr: 'fr',
      spanish: 'es', espanol: 'es', español: 'es', es: 'es', 'es-es': 'es-ES', castilian: 'es-ES', castellano: 'es-ES', spain: 'es-ES', 'es-419': 'es-419', latam: 'es-419', latinoamerica: 'es-419', mexico: 'es-419', argentina: 'es-419',
      german: 'de', deutsch: 'de', de: 'de',
      italian: 'it', italiano: 'it', it: 'it',
      greek: 'el', el: 'el', koine: 'grc', grc: 'grc', coptic: 'cop',
      latin: 'la', la: 'la',
      russian: 'ru', ru: 'ru', bulgarian: 'bg', bg: 'bg', ukrainian: 'uk', uk: 'uk', serbian: 'sr', sr: 'sr',
      japanese: 'ja', ja: 'ja', korean: 'ko', ko: 'ko', chinese: 'zh-Hans', vietnamese: 'vi', vi: 'vi',
      portuguese: 'pt', portugues: 'pt', 'português': 'pt', pt: 'pt', 'pt-pt': 'pt-PT', 'pt-br': 'pt-BR', portugal: 'pt-PT', brasil: 'pt-BR', brazil: 'pt-BR', brasileiro: 'pt-BR', dutch: 'nl', nl: 'nl', polish: 'pl', pl: 'pl',
    };
    return map[low] || low.slice(0, 2);
  };

  const renderTreeIntoHost = () => {
    treeHost.innerHTML = '';
    const statusEl = searchBox.querySelector('#exp-s-status');
    const q = String(state.explorerSearch || '').trim();
    const scope = state.explorerSearchScope || 'both';
    const matcher = buildExplorerMatcher(q, state.explorerSearchCase, state.explorerSearchRegex);

    if (matcher.err) {
      if (statusEl) { statusEl.textContent = `Regex err`; statusEl.style.color = 'var(--error)'; }
      treeHost.innerHTML = `<div class="mini-card-sub" style="padding:10px;color:var(--error)">Invalid regex: ${escapeHTML(matcher.err)}</div>`;
      return;
    }

    // Group content hits by file path when searching contents/both
    const contentHitsByFile = new Map();
    if (q && (scope === 'contents' || scope === 'both')) {
      for (const h of (state.explorerContentHits || [])) {
        const key = String(h.file || '').replace(/\\/g, '/').replace(/^\.\//, '');
        if (!contentHitsByFile.has(key)) contentHitsByFile.set(key, []);
        contentHitsByFile.get(key).push(h);
      }
    }

    let matchedFileCount = 0;
    const filterTree = (nodes) => {
      if (!q) return nodes || [];
      const out = [];
      for (const n of nodes || []) {
        const normP = String(n.path || '').replace(/\\/g, '/').replace(/^\.\//, '');
        if (n.isDir) {
          const kids = filterTree(n.children || []);
          const dirNameHit = (scope === 'names' || scope === 'both') && matcher.fn(n.name);
          if (kids.length || dirNameHit) {
            out.push({ ...n, children: kids, _forceExpand: true });
          }
        } else {
          const nameHit = (scope === 'names' || scope === 'both') && (matcher.fn(n.name) || matcher.fn(normP));
          const cHits = contentHitsByFile.get(normP) || [];
          const contentHit = (scope === 'contents' || scope === 'both') && cHits.length > 0;
          if (nameHit || contentHit) {
            matchedFileCount++;
            out.push({ ...n, _nameHit: nameHit, _cHits: cHits });
          }
        }
      }
      return out;
    };

    const visibleTree = filterTree(state.project.tree);
    if (statusEl) {
      statusEl.style.color = '';
      if (!q) {
        statusEl.textContent = '';
      } else if (state.explorerSearchErr) {
        statusEl.textContent = 'Regex err';
        statusEl.style.color = 'var(--error)';
      } else {
        const totalLineHits = (scope === 'contents' || scope === 'both') ? (state.explorerContentHits?.length || 0) : 0;
        statusEl.textContent = totalLineHits > 0
          ? `${matchedFileCount} file${matchedFileCount === 1 ? '' : 's'} · ${totalLineHits} hit${totalLineHits === 1 ? '' : 's'}`
          : `${matchedFileCount} match${matchedFileCount === 1 ? '' : 'es'}`;
      }
    }

    if (q && !visibleTree.length) {
      treeHost.innerHTML = `<div class="mini-card-sub" style="padding:12px 10px">No files${scope !== 'names' ? ' or contents' : ''} matched “${escapeHTML(q)}”.</div>`;
      return;
    }

    const frag = document.createDocumentFragment();
    function walk(nodes, depth) {
      for (const n of nodes || []) {
        const isSelected = state.explorerSelectedPath === n.path;
        const isCut = state.explorerClipboard?.op === 'cut' && state.explorerClipboard.path === n.path;
        const row = document.createElement('div');
        row.className = `tree-row ${!n.isDir && state.activeTabPath === n.path ? 'active' : ''} ${isSelected ? 'selected' : ''} ${isCut ? 'tree-row-cut' : ''}`;
        row.style.paddingLeft = `${10 + depth * 14}px`;
        row.dataset.treePath = n.path;
        row.dataset.treeIsdir = n.isDir ? '1' : '0';
        row.draggable = true;

        const expanded = n._forceExpand || state.expandedDirs.has(n.path);
        const trInfo = n.isDir ? transByPath.get(n.path) : null;
        const fileLoc = !n.isDir ? (state.fileLocales?.[String(n.path || '').replace(/\\/g, '/').replace(/^\.\//, '')] || '') : '';
        const cHits = n._cHits || [];
        const nameHTML = (q && (scope === 'names' || scope === 'both')) ? matcher.highlight(n.name) : escapeHTML(n.name);

        row.innerHTML = `
          <span class="tree-caret">${n.isDir ? (expanded ? '▾' : '▸') : ''}</span>
          ${getFileIconHTML(n.ext, n.isDir, expanded)}
          <span class="tree-name" title="${escapeHTML(n.path)}">${nameHTML}</span>
          ${cHits.length ? `<span class="lib-val-pill clean" style="font-size:9.5px;padding:0 5px;margin-left:auto" title="${cHits.length} content match(es)">${cHits.length}</span>` : (trInfo ? `<span class="lib-val-pill clean" style="font-size:10px;padding:0 5px;margin-left:auto" title="Marked translation: ${escapeHTML(trInfo.label)} (${trInfo.totalWords.toLocaleString()} words, ~${trInfo.estimatedPages} pages) — Right-click folder to edit or unmark">🌐 ${(trInfo.languageCode || trInfo.label).toUpperCase()} · ${trInfo.totalWords.toLocaleString()}w · ~${trInfo.estimatedPages}p</span>` : `${fileLoc ? `<span class="lib-val-pill muted" style="font-size:9.5px;padding:0 4px;margin-left:auto" title="Per-file localisation: ${escapeHTML(fileLoc)} (right-click to change)">${escapeHTML(fileLoc)}</span>` : ''}${n.wordCount > 0 ? `<span class="tree-meta">${n.wordCount}w</span>` : ''}`)}
          <span class="tree-row-actions">
            <button type="button" class="tree-act-btn" data-tree-props="${escapeHTML(n.path)}" title="Properties / Get Info (${EXP_KEYS.props})">ℹ</button>
            <button type="button" class="tree-act-btn" data-tree-rename="${escapeHTML(n.path)}" title="Rename (${EXP_KEYS.rename})">✎</button>
            <button type="button" class="tree-act-btn" data-tree-copy="${escapeHTML(n.path)}" title="Duplicate (${EXP_KEYS.dup})">⧉</button>
            <button type="button" class="tree-act-btn danger" data-tree-delete="${escapeHTML(n.path)}" title="Delete (${EXP_KEYS.del})">✕</button>
          </span>
        `;

        // Native Drag-and-Drop move onto folders
        row.addEventListener('dragstart', (ev) => {
          ev.dataTransfer?.setData('text/x-ebs-path', n.path);
          ev.dataTransfer?.setData('text/x-ebs-isdir', n.isDir ? '1' : '0');
          if (ev.dataTransfer) ev.dataTransfer.effectAllowed = 'move';
        });
        if (n.isDir) {
          row.addEventListener('dragover', (ev) => {
            ev.preventDefault();
            row.classList.add('tree-drop-target');
          });
          row.addEventListener('dragleave', () => row.classList.remove('tree-drop-target'));
          row.addEventListener('drop', async (ev) => {
            ev.preventDefault();
            ev.stopPropagation();
            row.classList.remove('tree-drop-target');
            const srcRel = ev.dataTransfer?.getData('text/x-ebs-path');
            const srcIsDir = ev.dataTransfer?.getData('text/x-ebs-isdir') === '1';
            if (srcRel && srcRel !== n.path) await explorerMoveIntoDir(srcRel, n.path, srcIsDir);
          });
        }

        row.addEventListener('click', (e) => {
          if (e.target.closest('.tree-row-actions')) return;
          state.explorerSelectedPath = n.path;
          state.explorerSelectedIsDir = Boolean(n.isDir);
          treeHost.focus({ preventScroll: true });
          if (n.isDir) {
            if (state.expandedDirs.has(n.path)) state.expandedDirs.delete(n.path);
            else state.expandedDirs.add(n.path);
            renderTreeIntoHost();
          } else {
            treeHost.querySelectorAll('.tree-row.selected').forEach((r) => r.classList.remove('selected'));
            row.classList.add('selected');
            openFile(n.path);
          }
        });

        // Standardised Cross-Platform Project Tree Right-Click Context Menu
        row.addEventListener('contextmenu', (e) => {
          e.preventDefault();
          e.stopPropagation();
          state.explorerSelectedPath = n.path;
          state.explorerSelectedIsDir = Boolean(n.isDir);
          closeEditorContextMenu();
          document.querySelectorAll('.editor-ctx-menu').forEach((m) => m.remove());
          const menu = document.createElement('div');
          menu.className = 'editor-ctx-menu';
          const menuItems = [];
          if (n.isDir) {
            menuItems.push({ header: `📁 ${n.name}` });
            menuItems.push({
              label: trInfo
                ? `🌐 Unmark Translation (“${trInfo.label}” · ${trInfo.languageCode || '—'})`
                : '🌐 Mark Folder as Translation…',
              bold: true,
              act: async () => {
                if (trInfo) {
                  if (!window.confirm(`Unmark "${n.path}" as translation "${trInfo.label}"?`)) return;
                  try {
                    state.project.stats = await api.unsetTranslationFolder(n.path);
                    renderSidebar();
                    updateStatusBar();
                    toast(`Unmarked translation folder "${n.path}"`);
                  } catch (err) { toast(`Update failed: ${err}`); }
                  return;
                }
                const label = window.prompt(`Translation label for folder "${n.path}" (e.g. English, Esperanto):`, n.name);
                if (!label || !label.trim()) return;
                const langCode = window.prompt(`BCP-47 language code for "${label.trim()}" (e.g. en, eo, fr, es):`, guessLangForFolder(label.trim())) ?? '';
                try {
                  state.project.stats = await api.setTranslationFolder(n.path, langCode.trim(), label.trim());
                  renderSidebar();
                  updateStatusBar();
                  toast(`Marked "${n.path}" as ${label.trim()} translation — word & page counts now tracked separately!`);
                } catch (err) { toast(`Mark translation failed: ${err}`); }
              },
            });
            if (trInfo) {
              menuItems.push({
                label: '✎ Edit Translation Label / Language…',
                act: async () => {
                  const label = window.prompt(`Translation label for "${n.path}":`, trInfo.label);
                  if (!label || !label.trim()) return;
                  const langCode = window.prompt(`BCP-47 language code:`, trInfo.languageCode || guessLangForFolder(label.trim())) ?? '';
                  try {
                    state.project.stats = await api.setTranslationFolder(n.path, langCode.trim(), label.trim());
                    renderSidebar();
                    updateStatusBar();
                    toast(`Updated translation folder "${n.path}" → ${label.trim()}`);
                  } catch (err) { toast(`Update failed: ${err}`); }
                },
              });
            }
            menuItems.push({ sep: true });
            menuItems.push({ label: '📄 New File in Folder…', act: () => showNewFileModal(n.path) });
            menuItems.push({ label: '📁 New Subfolder…', act: () => showNewFolderModal(n.path) });
            menuItems.push({ sep: true });
          } else {
            menuItems.push({ header: `📄 ${n.name}` });
            menuItems.push({ label: 'Open File', bold: true, act: () => openFile(n.path) });
            menuItems.push({
              label: fileLoc ? `🌐 Change File Locale (${fileLoc})…` : '🌐 Set File Locale (en-GB / en-US / eo)…',
              act: () => showFileLocaleModal(n.path),
            });
            menuItems.push({ sep: true });
          }
          menuItems.push({
            label: `✂ Cut (${EXP_KEYS.cut})`,
            act: () => {
              state.explorerClipboard = { op: 'cut', path: n.path, isDir: Boolean(n.isDir) };
              renderSidebar();
              toast(`Cut “${n.name}” — select destination folder and press ${EXP_KEYS.paste} to Move`);
            },
          });
          menuItems.push({
            label: `📋 Copy (${EXP_KEYS.copy})`,
            act: () => {
              state.explorerClipboard = { op: 'copy', path: n.path, isDir: Boolean(n.isDir) };
              renderSidebar();
              toast(`Copied “${n.name}” — press ${EXP_KEYS.paste} to Paste`);
            },
          });
          if (state.explorerClipboard) {
            menuItems.push({
              label: `${state.explorerClipboard.op === 'cut' ? '📦 Move Here' : '📋 Paste Here'} (${EXP_KEYS.paste})`,
              act: () => explorerPasteIntoTarget(n.path, Boolean(n.isDir), false),
            });
          }
          menuItems.push({ label: `📦 Move to Folder… (${EXP_KEYS.move})`, act: () => showMovePathModal(n.path, n.isDir) });
          menuItems.push({ label: `✎ Rename… (${EXP_KEYS.rename})`, act: () => showRenamePathModal(n.path, n.isDir) });
          menuItems.push({ label: `⧉ Duplicate (${EXP_KEYS.dup})`, act: () => explorerDuplicatePath(n.path) });
          menuItems.push({ sep: true });
          menuItems.push({ label: `ℹ Properties / Get Info… (${EXP_KEYS.props})`, bold: true, act: () => showFilePropertiesModal(n.path) });
          menuItems.push({ sep: true });
          menuItems.push({ label: `✕ Delete from Disk… (${EXP_KEYS.del})`, act: () => explorerDeletePath(n.path, n.isDir) });

          menuItems.forEach((it) => {
            if (it.sep) { const hr = document.createElement('div'); hr.className = 'editor-ctx-sep'; menu.appendChild(hr); return; }
            if (it.header) { const hd = document.createElement('div'); hd.className = 'editor-ctx-head'; hd.textContent = it.header; menu.appendChild(hd); return; }
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'editor-ctx-item' + (it.bold ? ' ctx-bold' : '');
            b.textContent = it.label;
            b.addEventListener('mousedown', (ev) => {
              ev.preventDefault();
              menu.remove();
              it.act?.();
            });
            menu.appendChild(b);
          });
          document.body.appendChild(menu);
          const r = menu.getBoundingClientRect();
          menu.style.left = `${Math.min(window.innerWidth - r.width - 8, Math.max(8, e.clientX))}px`;
          menu.style.top = `${Math.min(window.innerHeight - r.height - 8, Math.max(8, e.clientY))}px`;
          const dismiss = (ev) => {
            if (!menu.contains(ev.target)) { menu.remove(); document.removeEventListener('mousedown', dismiss); }
          };
          setTimeout(() => document.addEventListener('mousedown', dismiss), 0);
        });

        row.querySelector('[data-tree-props]')?.addEventListener('click', (e) => { e.stopPropagation(); showFilePropertiesModal(n.path); });
        row.querySelector('[data-tree-rename]')?.addEventListener('click', (e) => { e.stopPropagation(); showRenamePathModal(n.path, n.isDir); });
        row.querySelector('[data-tree-copy]')?.addEventListener('click', (e) => { e.stopPropagation(); explorerDuplicatePath(n.path); });
        row.querySelector('[data-tree-delete]')?.addEventListener('click', (e) => { e.stopPropagation(); explorerDeletePath(n.path, n.isDir); });

        frag.appendChild(row);

        // Render clickable inline content-match snippets directly under matching files!
        if (cHits.length && !n.isDir) {
          const cap = Math.min(cHits.length, 6);
          for (let ci = 0; ci < cap; ci++) {
            const h = cHits[ci];
            const hitRow = document.createElement('div');
            hitRow.className = 'exp-content-hit';
            hitRow.style.paddingLeft = `${26 + depth * 14}px`;
            hitRow.innerHTML = `<span class="exp-hit-ln">:${h.line}</span><span class="exp-hit-txt">${matcher.highlight(String(h.preview || '').trim())}</span>`;
            hitRow.addEventListener('click', () => openFile(n.path, h.line, h.column || 1, h.endColumn || 0));
            frag.appendChild(hitRow);
          }
          if (cHits.length > cap) {
            const more = document.createElement('div');
            more.className = 'exp-content-more';
            more.style.paddingLeft = `${26 + depth * 14}px`;
            more.textContent = `+ ${cHits.length - cap} more match(es) — open in Search panel`;
            more.addEventListener('click', () => {
              state.searchQuery = q;
              state.searchCase = state.explorerSearchCase;
              state.searchMode = state.explorerSearchRegex ? 'regex' : 'normal';
              switchSidebarView('search');
            });
            frag.appendChild(more);
          }
        }

        if (n.isDir && expanded && n.children) {
          walk(n.children, depth + 1);
        }
      }
    }
    walk(visibleTree, 0);
    treeHost.appendChild(frag);
  };

  // Trigger backend Go RE2 content search when scope includes 'contents' or 'both'
  const triggerExplorerSearch = (immediate = false) => {
    const q = String(state.explorerSearch || '').trim();
    const clearBtn = searchBox.querySelector('#exp-s-clear');
    clearBtn?.classList.toggle('hidden', !q);
    clearTimeout(_expContentSearchTimer);

    if (!q) {
      state.explorerContentHits = [];
      state.explorerSearchErr = '';
      renderTreeIntoHost();
      return;
    }

    // Filter filenames immediately (0ms)
    renderTreeIntoHost();

    if (state.explorerSearchScope === 'contents' || state.explorerSearchScope === 'both') {
      const runBackend = async () => {
        try {
          const hits = await api.searchProjectRegex(q, state.explorerSearchRegex, state.explorerSearchCase, false);
          if (String(state.explorerSearch || '').trim() !== q) return;
          state.explorerContentHits = Array.isArray(hits) ? hits : [];
          state.explorerSearchErr = '';
        } catch (err) {
          if (String(state.explorerSearch || '').trim() !== q) return;
          state.explorerContentHits = [];
          state.explorerSearchErr = String(err || 'Search error');
        }
        renderTreeIntoHost();
      };
      if (immediate) runBackend();
      else _expContentSearchTimer = setTimeout(runBackend, 150);
    }
  };

  const expInp = searchBox.querySelector('#exp-tree-search');
  expInp?.addEventListener('input', (e) => {
    state.explorerSearch = e.target.value;
    triggerExplorerSearch(false);
  });
  expInp?.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      state.explorerSearch = '';
      expInp.value = '';
      triggerExplorerSearch(true);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      triggerExplorerSearch(true);
    }
  });
  searchBox.querySelector('#exp-s-case')?.addEventListener('click', (e) => {
    state.explorerSearchCase = !state.explorerSearchCase;
    e.currentTarget.classList.toggle('active', state.explorerSearchCase);
    triggerExplorerSearch(true);
  });
  searchBox.querySelector('#exp-s-regex')?.addEventListener('click', (e) => {
    state.explorerSearchRegex = !state.explorerSearchRegex;
    e.currentTarget.classList.toggle('active', state.explorerSearchRegex);
    triggerExplorerSearch(true);
  });
  searchBox.querySelector('#exp-s-clear')?.addEventListener('click', () => {
    state.explorerSearch = '';
    if (expInp) { expInp.value = ''; expInp.focus(); }
    triggerExplorerSearch(true);
  });
  searchBox.querySelectorAll('[data-exp-scope]').forEach((b) => {
    b.addEventListener('click', () => {
      state.explorerSearchScope = b.dataset.expScope;
      searchBox.querySelectorAll('[data-exp-scope]').forEach((x) => x.classList.toggle('active', x === b));
      triggerExplorerSearch(true);
    });
  });
  searchBox.querySelector('#exp-clip-paste')?.addEventListener('click', () => {
    explorerPasteIntoTarget(state.explorerSelectedPath, state.explorerSelectedIsDir, false);
  });
  searchBox.querySelector('#exp-clip-clear')?.addEventListener('click', () => {
    state.explorerClipboard = null;
    renderSidebar();
  });

  // Standardised Explorer Keyboard Navigation & File Hotkeys (Win/GNU-Linux & macOS!)
  treeHost.addEventListener('keydown', (e) => {
    const selPath = state.explorerSelectedPath;
    const selIsDir = state.explorerSelectedIsDir;
    const mod = e.ctrlKey || e.metaKey;

    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const rows = Array.from(treeHost.querySelectorAll('.tree-row[data-tree-path]'));
      if (!rows.length) return;
      const curIdx = rows.findIndex((r) => r.dataset.treePath === selPath);
      const nextIdx = e.key === 'ArrowDown'
        ? Math.min(rows.length - 1, curIdx + 1)
        : Math.max(0, curIdx <= 0 ? 0 : curIdx - 1);
      const targetRow = rows[nextIdx];
      if (targetRow) {
        state.explorerSelectedPath = targetRow.dataset.treePath;
        state.explorerSelectedIsDir = targetRow.dataset.treeIsdir === '1';
        rows.forEach((r) => r.classList.toggle('selected', r === targetRow));
        targetRow.scrollIntoView({ block: 'nearest' });
      }
      return;
    }
    if (!selPath) return;

    // Properties / Get Info: Alt+Enter (Win/Linux) or Cmd+I (macOS)
    if ((e.altKey && !mod && e.key === 'Enter') || (e.metaKey && !e.ctrlKey && !e.shiftKey && e.key.toLowerCase() === 'i')) {
      e.preventDefault();
      e.stopPropagation();
      showFilePropertiesModal(selPath);
      return;
    }
    // Rename: F2 (Win/Linux/Mac) or Enter on macOS
    if (e.key === 'F2' || (IS_MAC_OS && !mod && !e.altKey && !e.shiftKey && e.key === 'Enter')) {
      e.preventDefault();
      e.stopPropagation();
      showRenamePathModal(selPath, selIsDir);
      return;
    }
    // Open file / toggle dir on Enter (Win/Linux)
    if (!IS_MAC_OS && !mod && !e.altKey && !e.shiftKey && e.key === 'Enter') {
      e.preventDefault();
      if (selIsDir) {
        if (state.expandedDirs.has(selPath)) state.expandedDirs.delete(selPath);
        else state.expandedDirs.add(selPath);
        renderTreeIntoHost();
      } else {
        openFile(selPath);
      }
      return;
    }
    // Cut: Ctrl+X / Cmd+X
    if (mod && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'x') {
      e.preventDefault();
      e.stopPropagation();
      state.explorerClipboard = { op: 'cut', path: selPath, isDir: selIsDir };
      renderSidebar();
      toast(`Cut “${selPath.split('/').pop()}” — press ${EXP_KEYS.paste} on target folder to Move`);
      return;
    }
    // Copy: Ctrl+C / Cmd+C
    if (mod && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'c') {
      e.preventDefault();
      e.stopPropagation();
      state.explorerClipboard = { op: 'copy', path: selPath, isDir: selIsDir };
      renderSidebar();
      toast(`Copied “${selPath.split('/').pop()}” — press ${EXP_KEYS.paste} to Paste`);
      return;
    }
    // Paste / Move: Ctrl+V / Cmd+V (and Cmd+Option+V on macOS for Finder Move!)
    if (mod && !e.shiftKey && e.key.toLowerCase() === 'v') {
      e.preventDefault();
      e.stopPropagation();
      explorerPasteIntoTarget(selPath, selIsDir, Boolean(IS_MAC_OS && e.altKey));
      return;
    }
    // Move to Folder…: Ctrl+Shift+M / Cmd+Shift+M
    if (mod && e.shiftKey && !e.altKey && e.key.toLowerCase() === 'm') {
      e.preventDefault();
      e.stopPropagation();
      showMovePathModal(selPath, selIsDir);
      return;
    }
    // Duplicate: Ctrl+D / Cmd+D
    if (mod && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'd') {
      e.preventDefault();
      e.stopPropagation();
      explorerDuplicatePath(selPath);
      return;
    }
    // Delete: Delete (Win/Linux) or Cmd+Backspace (macOS)
    if (e.key === 'Delete' || (e.metaKey && e.key === 'Backspace')) {
      e.preventDefault();
      e.stopPropagation();
      explorerDeletePath(selPath, selIsDir);
    }
  });

  renderTreeIntoHost();
}

async function handleImportEPUBProject() {
  try {
    const ps = await api.importEPUBProjectDialog();
    if (!ps) return;
    await applyProjectState(ps);
    toast(`Imported .epub project “${ps.metadata?.title || ps.name}” (${ps.metadata?.pages?.length || 0} spine entries)`);
  } catch (err) {
    toast(`EPUB import failed: ${err}`);
  }
}

async function showMetadataReferenceModal() {
  let refJSON = '';
  try {
    refJSON = await api.getStandardMetadataReference();
  } catch (err) {
    toast(`Could not load reference schema: ${err}`);
    return;
  }
  $('modal-card').classList.add('modal-card-wide');
  openModal(`
    <h3>📋 Standard <code>metadata.json</code> Built-In Reference</h3>
    <p class="mini-card-sub" style="margin-bottom:8px">Canonical Ebookbuild Studio / Motley Press manifest format driving <code>content.opf</code>, <code>toc.ncx</code>, <code>nav.xhtml</code>, recursive TOC subheadings, Kindle <code>&lt;guide&gt;</code>, and ONIX 3 exports.</p>
    <pre style="max-height:56vh;overflow:auto;padding:10px;background:var(--bg-workbench);border:1px solid var(--border);border-radius:5px;font-size:11.5px;line-height:1.45;font-family:var(--editor-font-family)">${escapeHTML(refJSON)}</pre>
    <div class="modal-footer">
      <button type="button" class="btn" id="m-ref-copy">Copy Reference JSON</button>
      ${state.project && !state.project.hasMetadata ? '<button type="button" class="btn btn-primary" id="m-ref-init">Auto-Detect &amp; Create metadata.json</button>' : ''}
      <button type="button" class="btn" id="m-ref-close">Close</button>
    </div>
  `);
  $('m-ref-copy')?.addEventListener('click', () => {
    navigator.clipboard?.writeText(refJSON).catch(() => {});
    toast('Copied standard metadata.json reference to clipboard');
  });
  $('m-ref-init')?.addEventListener('click', async () => {
    closeModal();
    $('modal-card').classList.remove('modal-card-wide');
    try {
      const ps = await api.initProjectMetadata();
      await applyProjectState(ps);
      renderSidebar();
      toast('Auto-detected & created metadata.json for this project!');
    } catch (err) {
      toast(`Init metadata.json failed: ${err}`);
    }
  });
  $('m-ref-close')?.addEventListener('click', () => {
    $('modal-card').classList.remove('modal-card-wide');
    closeModal();
  });
}

function sanitizeSpineTitleHTML(raw) {
  // Allow only harmless <i>/<em>/<sup>/<sub> inline formatting inside pageName (e.g. "<i>All for Love</i>")
  const esc = escapeHTML(String(raw || 'Untitled'));
  return esc
    .replace(/&lt;(\/?(?:i|em|b|strong|sup|sub))&gt;/gi, '<$1>');
}

function resolveSpineFilePath(fileName, meta) {
  const base = String(fileName || '').split('#')[0].replace(/\\/g, '/').replace(/^\.\//, '');
  if (!base) return '';
  const files = flattenProjectFiles(state.project?.tree || []);
  const normList = files.map((f) => ({ raw: f.path, norm: String(f.path || '').replace(/\\/g, '/').replace(/^\.\//, '') }));

  const candidates = [];
  const prefix = String(meta?.resolvedContentPrefix || '').replace(/\\/g, '/').replace(/^\/+|\/+$/g, '');
  const rootF = String(meta?.rootFolder || '').replace(/\\/g, '/').replace(/^\/+|\/+$/g, '');
  const contF = String(meta?.containerFolder || 'OEBPS').replace(/\\/g, '/').replace(/^\/+|\/+$/g, '');

  if (prefix) candidates.push(`${prefix}/${base}`);
  if (rootF && contF && contF !== '.') candidates.push(`${rootF}/${contF}/${base}`);
  if (contF && contF !== '.') candidates.push(`${contF}/${base}`);
  if (rootF) candidates.push(`${rootF}/${base}`);
  candidates.push(base);

  for (const c of candidates) {
    const low = c.toLowerCase();
    const hit = normList.find((x) => x.norm.toLowerCase() === low);
    if (hit) return hit.raw;
  }
  // Fallback: match by suffix or basename anywhere in project tree
  const baseLow = base.toLowerCase();
  const suffixHit = normList.find((x) => x.norm.toLowerCase().endsWith('/' + baseLow) || x.norm.toLowerCase() === baseLow);
  if (suffixHit) return suffixHit.raw;
  return candidates[0];
}

async function openSpineHref(fileName, meta) {
  const [basePart, frag] = String(fileName || '').split('#');
  const resolvedPath = resolveSpineFilePath(basePart, meta);
  if (!resolvedPath) {
    toast('No file path specified for this spine entry');
    return;
  }
  await openFile(resolvedPath);
  if (frag) {
    const tab = getActiveTab();
    if (tab && typeof tab.content === 'string') {
      const escFrag = frag.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const re = new RegExp(`\\bid\\s*=\\s*["']${escFrag}["']`, 'i');
      const lines = tab.content.split(/\r?\n/);
      const idx = lines.findIndex((ln) => re.test(ln));
      if (idx >= 0) {
        setTimeout(() => jumpToEditorLine(idx + 1), 40);
      }
    }
  }
}

const spineExpandedSet = new Set();

function renderSpineView(actions, body) {
  actions.innerHTML = '';
  const mkAct = (label, title, onClick) => {
    const b = document.createElement('button');
    b.className = 'icon-mini';
    b.textContent = label;
    b.title = title;
    b.addEventListener('click', onClick);
    actions.appendChild(b);
  };
  mkAct('📋', 'View Built-In Standard metadata.json Reference Schema', showMetadataReferenceModal);

  if (!state.project) {
    body.innerHTML = `
      <div class="side-section">
        <p class="mini-card-sub" style="margin-bottom:10px">Open a book project or unpack an existing <code>.epub</code> archive to inspect and manage its spine &amp; TOC hierarchy.</p>
        <div style="display:flex;flex-direction:column;gap:6px">
          <button class="btn btn-primary btn-block" id="sp-open-proj">Open Project Folder…</button>
          <button class="btn btn-block" id="sp-import-epub">📦 Import .epub Archive into Project…</button>
          <button class="btn btn-block" id="sp-view-ref">📋 View Standard metadata.json Reference</button>
        </div>
      </div>
    `;
    $('sp-open-proj')?.addEventListener('click', handleOpenProjectDialog);
    $('sp-import-epub')?.addEventListener('click', handleImportEPUBProject);
    $('sp-view-ref')?.addEventListener('click', showMetadataReferenceModal);
    return;
  }

  if (!state.project.hasMetadata) {
    body.innerHTML = `
      <div class="side-section">
        <p class="mini-card-sub" style="margin-bottom:10px">No <code>metadata.json</code> was found in <strong>${escapeHTML(state.project.name)}</strong> (checked root and book subfolders).</p>
        <div style="display:flex;flex-direction:column;gap:6px">
          <button class="btn btn-primary btn-block" id="sp-init-meta">✨ Auto-Detect &amp; Create metadata.json</button>
          <button class="btn btn-block" id="sp-view-ref">📋 View Standard metadata.json Reference</button>
        </div>
      </div>
    `;
    $('sp-init-meta')?.addEventListener('click', async () => {
      try {
        const ps = await api.initProjectMetadata();
        await applyProjectState(ps);
        renderSidebar();
        toast('Generated metadata.json from project chapters!');
      } catch (err) {
        toast(`Failed to initialize metadata.json: ${err}`);
      }
    });
    $('sp-view-ref')?.addEventListener('click', showMetadataReferenceModal);
    return;
  }

  const meta = state.project.metadata;
  const pages = meta.pages || [];
  const metaRel = meta.resolvedMetadataPath || 'metadata.json';

  mkAct('+', 'Add Page to Spine', () => {
    const fileName = window.prompt('XHTML filename inside container folder (e.g. chapter-new.xhtml):', 'chapter-new.xhtml');
    if (!fileName || !fileName.trim()) return;
    const pageName = window.prompt('TOC Display Title:', fileName.trim().replace(/\.[^.]+$/, ''));
    if (pageName === null) return;
    meta.pages = [...pages, { pageName: pageName.trim() || fileName.trim(), fileName: fileName.trim() }];
    api.saveMetadata(meta).then((ps) => {
      state.project = ps;
      renderSidebar();
      toast(`Added “${pageName.trim() || fileName.trim()}” to spine`);
    }).catch((err) => toast(`Save failed: ${err}`));
  });
  mkAct('⊞', 'Expand All Subheadings', () => {
    const addAll = (arr, prefix) => {
      (arr || []).forEach((item, i) => {
        const key = `${prefix}/${i}`;
        if (item.subheadings?.length) {
          spineExpandedSet.add(key);
          addAll(item.subheadings, key);
        }
      });
    };
    addAll(pages, 'root');
    renderSpineView(actions, body);
  });
  mkAct('⊟', 'Collapse All Subheadings', () => {
    spineExpandedSet.clear();
    renderSpineView(actions, body);
  });

  const countAllNodes = (arr) => (arr || []).reduce((acc, p) => acc + 1 + countAllNodes(p.subheadings), 0);
  const totalTOCEntries = countAllNodes(pages);

  const list = document.createElement('div');
  list.className = 'side-section';
  list.innerHTML = `
    <div class="spine-meta-bar">
      <span style="font-weight:600;color:var(--fg-strong)">📄 ${escapeHTML(metaRel)}</span>
      <span class="mini-card-sub" style="margin-left:auto">EPUB ${escapeHTML(meta.epubVersion || '3.3')}</span>
      <div style="width:100%;display:flex;gap:4px;margin-top:4px">
        <button class="small-btn" id="sp-open-meta-json" style="flex:1">Edit JSON</button>
        <button class="small-btn" id="sp-ref-schema" style="flex:1">Reference</button>
      </div>
    </div>
    <h4>Reading Order (${pages.length} spine · ${totalTOCEntries} TOC entries)</h4>
  `;

  list.querySelector('#sp-open-meta-json')?.addEventListener('click', () => openFile(metaRel));
  list.querySelector('#sp-ref-schema')?.addEventListener('click', showMetadataReferenceModal);

  const renderSubtree = (subItems, keyPrefix, depth) => {
    const wrap = document.createElement('div');
    wrap.className = 'spine-sub-list';
    (subItems || []).forEach((sub, si) => {
      const subKey = `${keyPrefix}/${si}`;
      const hasKids = Array.isArray(sub.subheadings) && sub.subheadings.length > 0;
      const expanded = spineExpandedSet.has(subKey);
      const frag = String(sub.fileName || '').includes('#') ? '#' + String(sub.fileName).split('#')[1] : '';

      const row = document.createElement('div');
      row.className = 'spine-sub-row';
      row.title = `${sub.fileName || ''} — Click to jump`;
      row.innerHTML = `
        ${hasKids ? `<button class="spine-chevron" type="button" data-toggle="${subKey}">${expanded ? '▾' : '▸'}</button>` : '<span style="width:14px;display:inline-block;text-align:center;opacity:0.45">·</span>'}
        <span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${sanitizeSpineTitleHTML(sub.pageName)}</span>
        ${frag ? `<span class="spine-frag">${escapeHTML(frag)}</span>` : ''}
      `;
      row.querySelector('[data-toggle]')?.addEventListener('click', (e) => {
        e.stopPropagation();
        if (spineExpandedSet.has(subKey)) spineExpandedSet.delete(subKey);
        else spineExpandedSet.add(subKey);
        renderSpineView(actions, body);
      });
      row.addEventListener('click', () => openSpineHref(sub.fileName, meta));
      wrap.appendChild(row);

      if (hasKids && expanded) {
        wrap.appendChild(renderSubtree(sub.subheadings, subKey, depth + 1));
      }
    });
    return wrap;
  };

  pages.forEach((p, idx) => {
    const key = `root/${idx}`;
    const hasKids = Array.isArray(p.subheadings) && p.subheadings.length > 0;
    const expanded = spineExpandedSet.has(key);
    const subCount = countAllNodes(p.subheadings);

    const card = document.createElement('div');
    card.className = 'spine-card';
    card.innerHTML = `
      <div class="spine-row">
        <div class="spine-title-btn" data-jump="${idx}" title="Open ${escapeHTML(p.fileName || '')}">
          ${hasKids ? `<button class="spine-chevron" type="button" data-toggle="${key}">${expanded ? '▾' : '▸'}</button>` : '<span style="width:14px;display:inline-block;text-align:center;opacity:0.45">•</span>'}
          <span style="opacity:0.6;font-size:10.5px">${idx + 1}.</span>
          <span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${sanitizeSpineTitleHTML(p.pageName)}</span>
          ${p.type === 'cover' ? '<span class="spine-cover-pill">Cover</span>' : ''}
        </div>
        <span style="display:flex;gap:2px;flex-shrink:0">
          <button class="icon-mini" data-up="${idx}" title="Move Up">↑</button>
          <button class="icon-mini" data-down="${idx}" title="Move Down">↓</button>
          <button class="icon-mini" data-del="${idx}" title="Remove from Spine">×</button>
        </span>
      </div>
      <div class="mini-card-sub" style="padding-left:19px">${escapeHTML(p.fileName || '')}${subCount > 0 ? ` · ${subCount} subheading${subCount === 1 ? '' : 's'}` : ''}</div>
    `;
    card.querySelector('[data-toggle]')?.addEventListener('click', (e) => {
      e.stopPropagation();
      if (spineExpandedSet.has(key)) spineExpandedSet.delete(key);
      else spineExpandedSet.add(key);
      renderSpineView(actions, body);
    });
    card.querySelector('[data-jump]')?.addEventListener('click', () => openSpineHref(p.fileName, meta));
    card.querySelector('[data-up]')?.addEventListener('click', async () => {
      if (idx === 0) return;
      [meta.pages[idx - 1], meta.pages[idx]] = [meta.pages[idx], meta.pages[idx - 1]];
      state.project = await api.saveMetadata(meta);
      renderSidebar();
      toast('Updated spine order');
    });
    card.querySelector('[data-down]')?.addEventListener('click', async () => {
      if (idx >= meta.pages.length - 1) return;
      [meta.pages[idx + 1], meta.pages[idx]] = [meta.pages[idx], meta.pages[idx + 1]];
      state.project = await api.saveMetadata(meta);
      renderSidebar();
      toast('Updated spine order');
    });
    card.querySelector('[data-del]')?.addEventListener('click', async () => {
      if (!window.confirm(`Remove “${p.pageName}” from metadata.json spine? (The XHTML file on disk is kept.)`)) return;
      meta.pages.splice(idx, 1);
      state.project = await api.saveMetadata(meta);
      renderSidebar();
      toast('Removed entry from spine');
    });

    if (hasKids && expanded) {
      card.appendChild(renderSubtree(p.subheadings, key, 1));
    }
    list.appendChild(card);
  });

  body.appendChild(list);
}

function renderSearchView(body) {
  body.innerHTML = `
    <div class="side-section">
      <div class="field" style="margin-bottom:6px">
        <label style="display:flex;justify-content:space-between;align-items:center">
          <span>Search Across Book (VS Code + Notepad++)</span>
          <span class="mini-card-sub">Ctrl+Shift+F</span>
        </label>
        <input type="text" id="search-input" value="${escapeHTML(state.searchQuery)}" placeholder="Find text, \\n\\t, or Go RE2 regex…" style="font-family:var(--editor-font-family)"/>
      </div>
      <div class="field" style="margin-bottom:6px">
        <input type="text" id="search-replace" value="${escapeHTML(state.searchReplace)}" placeholder="Replace (live diff preview shown below)…" style="font-family:var(--editor-font-family)"/>
      </div>
      <div style="display:flex;gap:5px;flex-wrap:wrap;align-items:center;margin-bottom:7px">
        <div class="fw-mode-seg" title="Search Mode">
          <button type="button" class="fw-mode-btn ${state.searchMode === 'normal' ? 'active' : ''}" data-sr-mode="normal" title="Normal Plain Text">Abc</button>
          <button type="button" class="fw-mode-btn ${state.searchMode === 'extended' ? 'active' : ''}" data-sr-mode="extended" title="Extended (\\n, \\t, \\\\)">\\n</button>
          <button type="button" class="fw-mode-btn ${state.searchMode === 'regex' ? 'active' : ''}" data-sr-mode="regex" title="Go RE2 Regex">.*</button>
        </div>
        <button type="button" class="fw-toggle ${state.searchCase ? 'active' : ''}" id="sr-case" title="Match Case">Aa</button>
        <button type="button" class="fw-toggle ${state.searchWord ? 'active' : ''}" id="sr-word" title="Match Whole Word">\\b</button>
        <button type="button" class="fw-toggle ${state.searchPreserveCase ? 'active' : ''}" id="sr-preserve" title="Preserve Case (AB)">AB</button>
      </div>
      <div style="display:flex;gap:4px;flex-wrap:wrap;margin-bottom:6px">
        <button type="button" class="small-btn ${state.searchScope === 'project' && !state.searchInclude ? 'active-btn' : ''}" data-sr-scope="all">All Files</button>
        <button type="button" class="small-btn ${state.searchInclude === '*.xhtml, *.html' ? 'active-btn' : ''}" data-sr-scope="xhtml">XHTML</button>
        <button type="button" class="small-btn ${state.searchInclude === '*.css' ? 'active-btn' : ''}" data-sr-scope="css">CSS</button>
        <button type="button" class="small-btn ${state.searchScope === 'open-tabs' ? 'active-btn' : ''}" data-sr-scope="open-tabs">Open Tabs</button>
      </div>
      <div class="field-row" style="margin-bottom:7px">
        <div class="field" style="margin:0"><label>Files to Include</label><input type="text" id="sr-include" value="${escapeHTML(state.searchInclude)}" placeholder="*.xhtml, *.md"/></div>
        <div class="field" style="margin:0"><label>Files to Exclude</label><input type="text" id="sr-exclude" value="${escapeHTML(state.searchExclude)}" placeholder="nav.xhtml, *.bak"/></div>
      </div>
      <div class="field-row">
        <button class="btn btn-primary" id="btn-run-search">Search</button>
        <button class="btn" id="btn-run-replace">Replace All</button>
      </div>
      <div style="height:5px"></div>
      <div class="field-row">
        <button class="small-btn" id="btn-replace-open-tabs">Replace Open Tabs</button>
        <button class="small-btn" id="btn-open-regex-lab">Regex Lab ↗</button>
      </div>
    </div>
    <div class="side-section" id="search-results"></div>
  `;

  const syncOpts = () => {
    state.searchQuery = $('search-input').value;
    state.searchReplace = $('search-replace').value;
    state.searchRegex = state.searchMode === 'regex';
    state.searchInclude = $('sr-include').value.trim();
    state.searchExclude = $('sr-exclude').value.trim();
  };

  const runSearch = async () => {
    syncOpts();
    state.searchDismissed = new Set();
    if (!state.searchQuery) {
      state.searchResults = [];
      renderSearchResults();
      return;
    }
    pushFindHistory('find', state.searchQuery);
    const prep = prepareFindArgs(state.searchQuery, state.searchReplace, state.searchMode);

    try {
      let hits = [];
      if (state.searchScope === 'open-tabs') {
        for (const t of state.openTabs) {
          if (t.isBinary || (t.kind && t.kind !== 'file')) continue;
          if (!matchesFileGlobs(t.path, state.searchInclude, state.searchExclude)) continue;
          const res = await api.regexEvaluate(t.content, prep.pattern, '', state.searchCase, true, false, state.searchWord, prep.literal);
          if (res.valid && res.matches) {
            const lines = t.content.split('\n');
            for (const m of res.matches) {
              const ln = lines[m.line - 1] || '';
              hits.push({ file: t.path, line: m.line, column: m.column, endColumn: m.endColumn, preview: ln.trim().slice(0, 160), match: m.text });
            }
          }
        }
      } else {
        if (!state.project) { toast('Open a project first'); return; }
        const rawHits = await api.searchProjectRegex(prep.pattern, !prep.literal, state.searchCase, state.searchWord);
        hits = (rawHits || []).filter((h) => matchesFileGlobs(h.file, state.searchInclude, state.searchExclude));
      }
      state.searchResults = hits;
      renderSearchResults();
    } catch (err) {
      toast(`Search error: ${err}`);
    }
  };

  body.querySelectorAll('[data-sr-mode]').forEach((b) => {
    b.addEventListener('click', () => {
      state.searchMode = b.dataset.srMode;
      state.searchRegex = state.searchMode === 'regex';
      renderSearchView(body);
    });
  });
  $('sr-case')?.addEventListener('click', () => { state.searchCase = !state.searchCase; renderSearchView(body); });
  $('sr-word')?.addEventListener('click', () => { state.searchWord = !state.searchWord; renderSearchView(body); });
  $('sr-preserve')?.addEventListener('click', () => { state.searchPreserveCase = !state.searchPreserveCase; renderSearchResults(); $('sr-preserve').classList.toggle('active', state.searchPreserveCase); });
  body.querySelectorAll('[data-sr-scope]').forEach((b) => {
    b.addEventListener('click', () => {
      const sc = b.dataset.srScope;
      if (sc === 'open-tabs') { state.searchScope = 'open-tabs'; state.searchInclude = ''; }
      else if (sc === 'xhtml') { state.searchScope = 'project'; state.searchInclude = '*.xhtml, *.html'; }
      else if (sc === 'css') { state.searchScope = 'project'; state.searchInclude = '*.css'; }
      else { state.searchScope = 'project'; state.searchInclude = ''; }
      renderSearchView(body);
      if (state.searchQuery) runSearch();
    });
  });
  $('search-replace')?.addEventListener('input', () => {
    state.searchReplace = $('search-replace').value;
    renderSearchResults();
  });

  // Up/Down arrow history navigation for Project Search & Replace inputs
  let srFindHistIdx = -1;
  let srReplHistIdx = -1;
  $('search-input')?.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      const hist = loadFindHistory('find');
      if (!hist.length) return;
      e.preventDefault();
      if (e.key === 'ArrowUp') {
        srFindHistIdx = Math.min(hist.length - 1, srFindHistIdx + 1);
        $('search-input').value = hist[srFindHistIdx];
      } else {
        srFindHistIdx = Math.max(-1, srFindHistIdx - 1);
        $('search-input').value = srFindHistIdx >= 0 ? hist[srFindHistIdx] : '';
      }
      state.searchQuery = $('search-input').value;
      $('search-input').setSelectionRange($('search-input').value.length, $('search-input').value.length);
    } else if (e.key === 'Enter') {
      srFindHistIdx = -1;
      runSearch();
    }
  });
  $('search-replace')?.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      const hist = loadFindHistory('replace');
      if (!hist.length) return;
      e.preventDefault();
      if (e.key === 'ArrowUp') {
        srReplHistIdx = Math.min(hist.length - 1, srReplHistIdx + 1);
        $('search-replace').value = hist[srReplHistIdx];
      } else {
        srReplHistIdx = Math.max(-1, srReplHistIdx - 1);
        $('search-replace').value = srReplHistIdx >= 0 ? hist[srReplHistIdx] : '';
      }
      state.searchReplace = $('search-replace').value;
      $('search-replace').setSelectionRange($('search-replace').value.length, $('search-replace').value.length);
      renderSearchResults();
    }
  });

  $('btn-run-search').addEventListener('click', runSearch);
  $('btn-open-regex-lab').addEventListener('click', openRegexLabTab);
  $('btn-replace-open-tabs')?.addEventListener('click', async () => {
    syncOpts();
    if (!state.searchQuery) { toast('Enter a search pattern first'); return; }
    const prep = prepareFindArgs(state.searchQuery, state.searchReplace, state.searchMode);
    const ok = window.confirm(`Replace all matches of "${state.searchQuery}" with "${state.searchReplace}" across ALL open text tabs?`);
    if (!ok) return;
    pushFindHistory('replace', state.searchReplace);
    await applyRegexToAllOpenTabs({
      pattern: prep.pattern,
      replacement: prep.replacement,
      caseSensitive: state.searchCase,
      multiline: true,
      dotAll: false,
      wholeWord: state.searchWord,
      literal: prep.literal,
    });
  });
  $('btn-run-replace').addEventListener('click', async () => {
    syncOpts();
    if (!state.searchQuery) { toast('Enter a search pattern first'); return; }
    const prep = prepareFindArgs(state.searchQuery, state.searchReplace, state.searchMode);
    if (state.searchScope === 'open-tabs') {
      $('btn-replace-open-tabs').click();
      return;
    }
    if (!state.project) { toast('Open a project first'); return; }
    // If file globs or Preserve Case are active, perform exact per-file filtered replace safely!
    const activeFiles = [...new Set(state.searchResults.filter((_, idx) => !state.searchDismissed.has(idx)).map((h) => h.file))];
    if (!activeFiles.length && (state.searchInclude || state.searchExclude)) {
      await runSearch();
    }
    const targetFiles = [...new Set(state.searchResults.filter((_, idx) => !state.searchDismissed.has(idx)).map((h) => h.file))];
    if (!window.confirm(`Replace matches of "${state.searchQuery}" → "${state.searchReplace}" across ${targetFiles.length || 'all matching'} file(s)?`)) return;
    pushFindHistory('replace', state.searchReplace);
    try {
      if (state.searchInclude || state.searchExclude || state.searchPreserveCase || state.searchDismissed.size > 0) {
        let totalRepl = 0;
        let filesChanged = 0;
        for (const f of targetFiles) {
          const n = await replaceMatchesInSingleProjectFile(f, prep, state.searchCase, state.searchWord, state.searchPreserveCase);
          if (n > 0) { totalRepl += n; filesChanged++; }
        }
        toast(`Replaced ${totalRepl} match(es) in ${filesChanged} file(s)`);
      } else {
        const res = await api.replaceInProjectRegex(prep.pattern, prep.replacement, !prep.literal, state.searchCase, state.searchWord);
        appendLog(`Go RE2 project replace: ${res.replacements} replacement(s) across ${res.filesChanged} file(s).`, 'ok');
        toast(`Replaced ${res.replacements} match(es) in ${res.filesChanged} file(s)`);
      }
      for (const tab of state.openTabs) {
        if (!tab.dirty && (!tab.kind || tab.kind === 'file') && !tab.isBinary) {
          const fc = await api.readFile(tab.path).catch(() => null);
          if (fc) {
            tab.eol = detectLineEnding(fc.content);
            const norm = normalizeLF(fc.content);
            tab.content = norm;
            tab.savedContent = norm;
          }
        }
      }
      renderActiveEditor();
      await runSearch();
    } catch (err) {
      toast(`Replace failed: ${err}`);
    }
  });

  $('search-input').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') runSearch();
  });
  renderSearchResults();
}

async function replaceMatchesInSingleProjectFile(relFile, prep, caseSens, wholeWord, preserveCase) {
  const openTab = state.openTabs.find((t) => t.path === relFile && !t.isBinary && (!t.kind || t.kind === 'file'));
  const rawDisk = openTab ? null : ((await api.readFile(relFile))?.content ?? '');
  const eol = openTab ? (openTab.eol || 'LF') : detectLineEnding(rawDisk || '');
  const content = openTab ? normalizeLF(openTab.content) : normalizeLF(rawDisk || '');
  if (!content) return 0;

  let updated = content;
  let matchCount = 0;
  if (prep.literal) {
    const matches = findMatchesLocally(content, prep.pattern, { caseSens, wholeWord });
    matchCount = matches.length;
    if (!matchCount) return 0;
    updated = applyMatchesReplacement(content, matches, prep.replacement, { preserveCase }).text;
  } else {
    const res = await api.regexEvaluate(content, prep.pattern, prep.replacement, caseSens, true, false, wholeWord, false);
    if (!res.valid || !res.matchCount) return 0;
    matchCount = res.matchCount;
    if (preserveCase && res.matches && res.matches.length) {
      updated = applyMatchesReplacement(content, res.matches, prep.replacement, { preserveCase: true, useMatchReplaced: true }).text;
    } else {
      updated = res.replaced;
    }
  }
  if (updated === content) return 0;
  const toDisk = eol === 'CRLF' ? updated.replace(/\n/g, '\r\n') : updated;
  await api.saveFile(relFile, toDisk);
  if (openTab) {
    openTab.eol = eol;
    openTab.content = updated;
    openTab.savedContent = updated;
    openTab.dirty = false;
  }
  return matchCount;
}

function renderSearchResults() {
  const container = $('search-results');
  if (!container) return;
  if (!state.searchQuery) {
    container.innerHTML = '<div class="mini-card-sub">Enter text, <code>\\n\\t</code>, or Go RE2 regex to search the open book.</div>';
    return;
  }
  const active = state.searchResults
    .map((m, idx) => ({ ...m, _idx: idx }))
    .filter((m) => !state.searchDismissed.has(m._idx));
  if (!active.length) {
    container.innerHTML = `<div class="mini-card-sub">No matches for "${escapeHTML(state.searchQuery)}".</div>`;
    return;
  }

  // Group by file (VS Code style!)
  const groups = new Map();
  for (const m of active) {
    if (!groups.has(m.file)) groups.set(m.file, []);
    groups.get(m.file).push(m);
  }
  const showDiff = state.searchReplace !== '';
  const prep = prepareFindArgs(state.searchQuery, state.searchReplace, state.searchMode);

  const renderPreviewWithDiff = (m) => {
    const prev = m.preview || '';
    const matchStr = m.match || '';
    if (!matchStr) return escapeHTML(prev);
    const at = prev.toLowerCase().indexOf(matchStr.toLowerCase());
    if (at === -1) return escapeHTML(prev);
    const before = escapeHTML(prev.slice(0, at));
    const found = prev.slice(at, at + matchStr.length);
    const after = escapeHTML(prev.slice(at + matchStr.length));
    if (showDiff) {
      const replText = state.searchPreserveCase ? applyPreserveCase(found, prep.replacement) : prep.replacement;
      return `${before}<span class="sr-diff-del">${escapeHTML(found)}</span><span class="sr-diff-add">${escapeHTML(replText)}</span>${after}`;
    }
    return `${before}<span class="sr-hit-hl">${escapeHTML(found)}</span>${after}`;
  };

  container.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
      <strong style="font-size:11.5px">${active.length} result${active.length === 1 ? '' : 's'} in ${groups.size} file${groups.size === 1 ? '' : 's'}</strong>
      <span style="display:flex;gap:3px">
        <button type="button" class="icon-mini" id="sr-expand-all" title="Expand all files">⊞</button>
        <button type="button" class="icon-mini" id="sr-collapse-all" title="Collapse all files">⊟</button>
      </span>
    </div>
  `;

  container.querySelector('#sr-expand-all')?.addEventListener('click', () => { state.searchCollapsedFiles.clear(); renderSearchResults(); });
  container.querySelector('#sr-collapse-all')?.addEventListener('click', () => { groups.forEach((_, f) => state.searchCollapsedFiles.add(f)); renderSearchResults(); });

  for (const [file, hits] of groups.entries()) {
    const collapsed = state.searchCollapsedFiles.has(file);
    const grpEl = document.createElement('div');
    grpEl.className = 'sr-file-group';
    grpEl.innerHTML = `
      <div class="sr-file-head">
        <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1" title="${escapeHTML(file)}">
          ${collapsed ? '▸' : '▾'} <strong>${escapeHTML(file.split('/').pop())}</strong> <span class="mini-card-sub">${escapeHTML(file.includes('/') ? file.slice(0, file.lastIndexOf('/')) : '')}</span>
        </span>
        <span style="display:flex;align-items:center;gap:4px">
          <span class="lib-val-pill muted">${hits.length}</span>
          ${showDiff ? `<button type="button" class="icon-mini" data-sr-repl-file="${escapeHTML(file)}" title="Replace all matches in ${escapeHTML(file)}">↻</button>` : ''}
        </span>
      </div>
      ${collapsed ? '' : hits.map((h) => `
        <div class="sr-hit-row" data-sr-jump="${h._idx}">
          <span class="mini-card-sub" style="min-width:34px;flex-shrink:0">:${h.line}</span>
          <span style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${renderPreviewWithDiff(h)}</span>
          <button type="button" class="icon-mini" data-sr-dismiss="${h._idx}" title="Dismiss this match">×</button>
        </div>
      `).join('')}
    `;
    grpEl.querySelector('.sr-file-head').addEventListener('click', (e) => {
      if (e.target.closest('[data-sr-repl-file]')) return;
      if (state.searchCollapsedFiles.has(file)) state.searchCollapsedFiles.delete(file);
      else state.searchCollapsedFiles.add(file);
      renderSearchResults();
    });
    grpEl.querySelector('[data-sr-repl-file]')?.addEventListener('click', async (e) => {
      e.stopPropagation();
      const n = await replaceMatchesInSingleProjectFile(file, prep, state.searchCase, state.searchWord, state.searchPreserveCase);
      toast(`Replaced ${n} match(es) in ${file}`);
      renderActiveEditor();
      state.searchResults = state.searchResults.filter((x) => x.file !== file);
      renderSearchResults();
    });
    grpEl.querySelectorAll('[data-sr-dismiss]').forEach((b) => {
      b.addEventListener('click', (ev) => {
        ev.stopPropagation();
        state.searchDismissed.add(Number(b.dataset.srDismiss));
        renderSearchResults();
      });
    });
    grpEl.querySelectorAll('[data-sr-jump]').forEach((row) => {
      row.addEventListener('click', () => {
        const hit = state.searchResults[Number(row.dataset.srJump)];
        if (hit) openFile(hit.file, hit.line, hit.column || 1, hit.endColumn || 0);
      });
    });
    container.appendChild(grpEl);
  }
}

async function openMARCRelatorsModal(onSelect = null, initialQuery = '') {
  let all = [];
  try {
    all = (await api.searchMARCRelators('')) || [];
  } catch (_) {}
  openModal(`
    <h3>🏷 Library of Congress MARC Code List for Relators (${all.length || 302} Codes)</h3>
    <p class="mini-card-sub" style="margin-bottom:8px">Normative EPUB controlled vocabulary for <code>opf:role</code> (EPUB 2.0.1) &amp; <code>scheme="marc:relators"</code> (EPUB 3.0–3.3). Book-publishing roles are starred at the top.</p>
    <div style="display:flex;gap:6px;margin-bottom:8px">
      <input type="text" id="marc-modal-q" value="${escapeHTML(initialQuery)}" placeholder="Search by code (aut, trl, bkd), term (editor, typesetter), or definition…" style="flex:1;background:var(--bg-input);color:var(--fg);border:1px solid var(--border);border-radius:4px;padding:6px 9px;font-size:12.5px"/>
      <button type="button" class="small-btn" id="marc-modal-common">★ Book Roles Only</button>
    </div>
    <div id="marc-modal-list" style="max-height:54vh;overflow:auto;display:flex;flex-direction:column;gap:5px"></div>
    <div class="modal-actions" style="margin-top:10px">
      <button type="button" class="btn" id="m-cancel">Close</button>
    </div>
  `);
  $('modal-card')?.classList.add('modal-card-wide');
  let onlyCommon = false;
  const renderList = async () => {
    const q = $('marc-modal-q')?.value.trim() || '';
    let rows = q ? ((await api.searchMARCRelators(q).catch(() => [])) || []) : all;
    if (onlyCommon) rows = rows.filter((r) => r.bookCommon);
    const list = $('marc-modal-list');
    if (!list) return;
    list.innerHTML = rows.slice(0, 120).map((r) => `
      <div style="padding:7px 9px;border:1px solid var(--border);border-radius:5px;background:var(--bg-elev);display:flex;align-items:flex-start;justify-content:space-between;gap:10px">
        <div style="flex:1;min-width:0">
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
            <code style="font-weight:700;color:var(--accent);font-size:12.5px">${escapeHTML(r.code)}</code>
            <strong>${escapeHTML(r.term)}</strong>
            ${r.bookCommon ? '<span class="lib-val-pill clean">★ Book / EPUB</span>' : ''}
            ${r.usedFor ? `<span class="mini-card-sub">UF: ${escapeHTML(r.usedFor)}</span>` : ''}
          </div>
          <div class="mini-card-sub" style="margin-top:3px;line-height:1.45">${escapeHTML(r.definition)}</div>
        </div>
        <div style="display:flex;gap:4px;flex-shrink:0">
          ${onSelect
            ? `<button type="button" class="small-btn" data-marc-pick="${escapeHTML(r.code)}">Use ${escapeHTML(r.code)}</button>`
            : `<button type="button" class="small-btn" data-marc-copy="${escapeHTML(r.code)}">Copy</button>`}
        </div>
      </div>
    `).join('') || '<div class="mini-card-sub">No matching MARC Relator codes found.</div>';

    list.querySelectorAll('[data-marc-pick]').forEach((b) => {
      b.addEventListener('click', () => {
        const code = b.dataset.marcPick;
        $('modal-card')?.classList.remove('modal-card-wide');
        closeModal();
        onSelect?.(code);
      });
    });
    list.querySelectorAll('[data-marc-copy]').forEach((b) => {
      b.addEventListener('click', () => {
        navigator.clipboard?.writeText(b.dataset.marcCopy || '').catch(() => {});
        toast(`Copied MARC code "${b.dataset.marcCopy}"`);
      });
    });
  };
  $('marc-modal-q')?.addEventListener('input', renderList);
  $('marc-modal-common')?.addEventListener('click', () => {
    onlyCommon = !onlyCommon;
    $('marc-modal-common')?.classList.toggle('active-btn', onlyCommon);
    renderList();
  });
  $('m-cancel')?.addEventListener('click', () => {
    $('modal-card')?.classList.remove('modal-card-wide');
    closeModal();
  });
  renderList();
  $('marc-modal-q')?.focus();
}

function renderMetadataView(body) {
  if (!state.project) {
    body.innerHTML = '<div class="side-section"><p class="mini-card-sub">Open a project folder to edit native <code>metadata.json</code> and print specifications.</p></div>';
    return;
  }
  if (!state.project.hasMetadata) {
    body.innerHTML = `
      <div class="side-section">
        <h4>Native metadata.json Not Found</h4>
        <p class="mini-card-sub" style="margin-bottom:10px">Initialize a native <code>metadata.json</code> inside <strong>${escapeHTML(state.project.name || 'this project')}</strong> — Studio will automatically discover your container folder (<code>OEBPS/</code>), cover image, and XHTML chapters.</p>
        <button type="button" class="btn btn-primary btn-block" id="btn-init-metadata">✨ Initialize Native metadata.json</button>
      </div>
    `;
    $('btn-init-metadata')?.addEventListener('click', async () => {
      try {
        state.project = await api.initProjectMetadata();
        renderSidebar();
        updateStatusBar();
        toast('Initialized native metadata.json from project folder!');
        appendLog('Created native metadata.json.', 'ok');
      } catch (err) {
        toast(`Could not initialize metadata.json: ${err}`);
      }
    });
    return;
  }
  const m = state.project.metadata;
  const pr = m.print || { formFactor: 'paperback', trimWidthIn: 5, trimHeightIn: 8 };
  const stats = state.project.stats;

  body.innerHTML = `
    <div class="side-section">
      <div class="quote-box">
        <strong>Quoting &amp; Manuscript Summary</strong><br/>
        Words: <strong>${stats.totalWords.toLocaleString()}</strong> · Est. Pages: <strong>~${stats.estimatedPages} pp</strong><br/>
        Form Factor: <strong>${escapeHTML(pr.formFactor)} (${pr.trimWidthIn}×${pr.trimHeightIn} in)</strong>
      </div>
      <div style="display:flex;gap:6px;margin-top:6px">
        <button type="button" class="small-btn" style="flex:1" id="btn-open-raw-meta">Open Raw JSON</button>
        <button type="button" class="small-btn" style="flex:1" id="btn-open-onix-meta">Open ONIX 3.0</button>
        <button type="button" class="small-btn" id="btn-browse-marc" title="Browse all 302 official Library of Congress MARC Relators">🏷 MARC</button>
      </div>
    </div>
    <datalist id="marc-role-datalist">
      <option value="aut">author</option>
      <option value="edt">editor</option>
      <option value="trl">translator</option>
      <option value="ill">illustrator</option>
      <option value="bkd">book designer / e-book designer</option>
      <option value="cov">cover designer</option>
      <option value="bkp">book producer</option>
      <option value="pfr">proofreader</option>
      <option value="cmt">compositor / typesetter</option>
      <option value="mrk">markup editor</option>
      <option value="cwt">commentator for written text</option>
      <option value="ann">annotator</option>
      <option value="wfw">writer of foreword</option>
      <option value="win">writer of introduction</option>
      <option value="wpr">writer of preface</option>
      <option value="wac">writer of added commentary</option>
      <option value="blw">blurb writer</option>
      <option value="com">compiler</option>
      <option value="edc">editor of compilation</option>
      <option value="ctb">contributor</option>
      <option value="cph">copyright holder</option>
      <option value="pbl">publisher</option>
      <option value="tyd">type designer</option>
      <option value="nrt">narrator</option>
      <option value="adp">adapter</option>
      <option value="abr">abridger</option>
    </datalist>
    <form id="meta-form" class="side-section">
      <h4>Dublin Core &amp; Identifiers</h4>
      <div class="field"><label>Title</label><input type="text" name="title" value="${escapeHTML(m.title || '')}"/></div>
      <div class="field"><label>Short Title</label><input type="text" name="titleShort" value="${escapeHTML(m.titleShort || '')}"/></div>
      <div class="field-row">
        <div class="field"><label>Primary Author</label><input type="text" name="author" value="${escapeHTML(m.creator1 || m.creator || '')}"/></div>
        <div class="field"><label>MARC Role <button type="button" class="icon-mini" data-pick-marc="creator1Role" title="Pick from all 302 MARC Relators">🏷</button></label><input type="text" name="creator1Role" list="marc-role-datalist" value="${escapeHTML(m.creator1Role || 'aut')}" placeholder="aut"/></div>
      </div>
      <div class="field-row">
        <div class="field"><label>Second Creator (Optional)</label><input type="text" name="creator2" value="${escapeHTML(m.creator2 || '')}"/></div>
        <div class="field"><label>MARC Role <button type="button" class="icon-mini" data-pick-marc="creator2Role" title="Pick from all 302 MARC Relators">🏷</button></label><input type="text" name="creator2Role" list="marc-role-datalist" value="${escapeHTML(m.creator2Role || '')}" placeholder="trl / edt"/></div>
      </div>
      <div class="field-row">
        <div class="field"><label>Contributor (Editor / Translator)</label><input type="text" name="contributor1" value="${escapeHTML(m.contributor1 || '')}"/></div>
        <div class="field"><label>MARC Role <button type="button" class="icon-mini" data-pick-marc="contributor1Role" title="Pick from all 302 MARC Relators">🏷</button></label><input type="text" name="contributor1Role" list="marc-role-datalist" value="${escapeHTML(m.contributor1Role || '')}" placeholder="edt / trl / cwt"/></div>
      </div>
      <div class="field-row">
        <div class="field"><label>Publisher</label><input type="text" name="publisher" value="${escapeHTML(m.publisher || '')}"/></div>
        <div class="field"><label>Publication Date</label><input type="text" name="date" value="${escapeHTML(m.date || '')}" placeholder="YYYY-MM-DD"/></div>
      </div>
      <div class="field-row">
        <div class="field"><label>ISBN</label><input type="text" name="ISBN" value="${escapeHTML(m.ISBN || '')}"/></div>
        <div class="field"><label>ASIN</label><input type="text" name="ASIN" value="${escapeHTML(m.ASIN || '')}"/></div>
      </div>
      <div class="field-row">
        <div class="field"><label>Source Print ISBN</label><input type="text" name="sourceISBN" value="${escapeHTML(m.sourceISBN || '')}"/></div>
        <div class="field"><label>Dewey Decimal (DDC)</label><input type="text" name="deweyDecimal" value="${escapeHTML(m.deweyDecimal || '')}" placeholder="e.g. 823.914"/></div>
      </div>
      <div class="field-row">
        <div class="field"><label>Subject / Category</label><input type="text" name="subject" value="${escapeHTML(m.subject || '')}" placeholder="e.g. Fiction, Esperanto"/></div>
        <div class="field">
          <label style="display:flex;align-items:center;justify-content:space-between;gap:4px">
            <span>Language (BCP-47)</span>
            <button type="button" class="small-btn" id="btn-meta-sync-all-lang" title="Immediately set &lt;html xml:lang=&quot;…&quot; lang=&quot;…&quot;&gt; across ALL XHTML files in this project" style="padding:1px 6px;font-size:10px">🌐 Apply to All XHTML</button>
          </label>
          <input type="text" name="language" id="meta-lang-input" list="bcp47-lang-list" value="${escapeHTML(m.language || 'en')}" placeholder="e.g. en-GB, pt-PT, pt-BR, eo"/>
          <datalist id="bcp47-lang-list">
            <option value="en-GB">English (UK)</option>
            <option value="en-US">English (US)</option>
            <option value="pt-PT">Portuguese (European · pt-PT)</option>
            <option value="pt-BR">Portuguese (Brazilian · pt-BR)</option>
            <option value="pt">Portuguese (pt)</option>
            <option value="eo">Esperanto (eo)</option>
            <option value="fr">French (fr)</option>
            <option value="es-ES">Spanish — Castilian (es-ES)</option>
            <option value="es-419">Spanish — Latin America (es-419)</option>
            <option value="es">Spanish (es)</option>
            <option value="it">Italian (it)</option>
            <option value="de">German (de)</option>
            <option value="nb">Norwegian Bokmål (nb)</option>
            <option value="nn">Norwegian Nynorsk (nn)</option>
            <option value="mt">Maltese (mt)</option>
            <option value="cy">Welsh (cy)</option>
            <option value="ga">Irish (ga)</option>
            <option value="gd">Scottish Gaelic (gd)</option>
            <option value="el">Greek — Monotonic (el / ell)</option>
            <option value="grc">Koine / Polytonic Greek (grc)</option>
            <option value="la">Latin (la / lat)</option>
          </datalist>
        </div>
      </div>
      <label class="check-row" style="margin:-2px 0 8px"><input type="checkbox" name="syncAllXHTMLLang" checked/> Automatically sync <code>&lt;html xml:lang="…" lang="…"&gt;</code> on all XHTML files when saving</label>
      <div class="field"><label>Book Description / Blurb</label><textarea name="description" rows="4" placeholder="Catalog &amp; ONIX blurb…">${escapeHTML(m.description || '')}</textarea></div>
      <div class="field"><label>Rights / Licence</label><input type="text" name="rights" value="${escapeHTML(m.rights || '')}"/></div>
      <div class="field"><label>Copyright / PD Territory Notes</label><textarea name="copyrightNotes" rows="2" placeholder="e.g. UK Crown copyright for KJV/BCP, Mexico life+100...">${escapeHTML(m.copyrightNotes || '')}</textarea></div>

      <h4 style="margin-top:12px">Folders, Covers &amp; Landmarks (&lt;guide&gt;)</h4>
      <div class="field-row">
        <div class="field"><label>Output Filename</label><input type="text" name="fileName" value="${escapeHTML(m.fileName || '')}"/></div>
        <div class="field"><label>Container Folder</label><input type="text" name="containerFolder" value="${escapeHTML(m.containerFolder || 'OEBPS')}"/></div>
      </div>
      <div class="field-row">
        <div class="field"><label>CSS Folder</label><input type="text" name="cssFolder" value="${escapeHTML(m.cssFolder || 'styles')}"/></div>
        <div class="field"><label>Images Folder</label><input type="text" name="imagesFolder" value="${escapeHTML(m.imagesFolder || 'images')}"/></div>
      </div>
      <div class="field-row">
        <div class="field"><label>Fonts Folder</label><input type="text" name="fontsFolder" value="${escapeHTML(m.fontsFolder || 'fonts')}"/></div>
        <div class="field"><label>EPUB Cover Image</label><input type="text" name="epubCover" value="${escapeHTML(m.epubCover || '')}" placeholder="cover.png"/></div>
      </div>
      <label class="check-row"><input type="checkbox" name="enableGuide" ${m.enableGuide ? 'checked' : ''}/> Include Kindle &lt;guide&gt; &amp; EPUB 3 Landmarks</label>
      <div class="field-row">
        <div class="field"><label>Start Reading File</label><input type="text" name="startReadingfile" value="${escapeHTML(m.startReadingfile || '')}" placeholder="ch1.xhtml"/></div>
        <div class="field"><label>TOC File</label><input type="text" name="tocFile" value="${escapeHTML(m.tocFile || '')}" placeholder="toc.xhtml"/></div>
      </div>
      <div class="field-row">
        <div class="field"><label>Front Cover XHTML</label><input type="text" name="frontCoverfile" value="${escapeHTML(m.frontCoverfile || '')}" placeholder="frontcover.xhtml"/></div>
        <div class="field"><label>Text Presentation</label>
          <select name="textPresentation">
            <option value="Reflowable" ${(m.textPresentation || 'Reflowable') !== 'Fixed' ? 'selected' : ''}>Reflowable</option>
            <option value="Fixed" ${m.textPresentation === 'Fixed' ? 'selected' : ''}>Fixed Layout</option>
          </select>
        </div>
      </div>

      <h4 style="margin-top:12px">Print Form Factor (Default 5×8")</h4>
      <div class="field">
        <label>Binding / Format</label>
        <select name="formFactor">
          ${['paperback', 'hardback', 'spiralbound', 'chapbook'].map((ff) =>
            `<option value="${ff}" ${pr.formFactor === ff ? 'selected' : ''}>${ff[0].toUpperCase() + ff.slice(1)}</option>`
          ).join('')}
        </select>
      </div>
      <div class="field-row">
        <div class="field"><label>Trim Width (in)</label><input type="number" step="0.1" name="trimWidthIn" value="${pr.trimWidthIn || 5}"/></div>
        <div class="field"><label>Trim Height (in)</label><input type="number" step="0.1" name="trimHeightIn" value="${pr.trimHeightIn || 8}"/></div>
      </div>

      <h4 style="margin-top:12px">EPUB Build Options</h4>
      <div class="field">
        <label>EPUB Standard Target</label>
        <select name="epubVersion">
          <option value="3.3" ${String(m.epubVersion) !== '2.0.1' ? 'selected' : ''}>EPUB 3.3 (W3C Current)</option>
          <option value="2.0.1" ${String(m.epubVersion) === '2.0.1' ? 'selected' : ''}>EPUB 2.0.1 (Legacy)</option>
        </select>
      </div>
      <label class="check-row"><input type="checkbox" name="enableNcx" ${m.enableNcx ? 'checked' : ''}/> Include toc.ncx (EPUB 2 compatibility)</label>
      <label class="check-row"><input type="checkbox" name="enableChecksums" ${m.enableChecksums ? 'checked' : ''}/> Generate ARC Checksums (MD5 / SHA-256 / SHA-512)</label>
      <label class="check-row"><input type="checkbox" name="stripUnusedCSSClasses" ${m.stripUnusedCSSClasses ? 'checked' : ''}/> Purge unused CSS classes</label>
      <label class="check-row"><input type="checkbox" name="minifyCSSWhitespace" ${m.minifyCSSWhitespace ? 'checked' : ''}/> Minify CSS whitespace</label>
      <label class="check-row"><input type="checkbox" name="removeXHTMLComments" ${m.removeXHTMLComments ? 'checked' : ''}/> Strip XHTML comments</label>

      <div style="margin-top:12px">
        <button type="submit" class="btn btn-primary btn-block">Save metadata.json</button>
      </div>
    </form>
  `;

  $('btn-open-raw-meta')?.addEventListener('click', () => openFile('metadata.json'));
  $('btn-open-onix-meta')?.addEventListener('click', () => openONIXTab());
  $('btn-browse-marc')?.addEventListener('click', () => openMARCRelatorsModal());
  $('btn-meta-sync-all-lang')?.addEventListener('click', async () => {
    const langVal = ($('meta-lang-input')?.value || '').trim();
    if (!langVal) { toast('Enter a BCP-47 language code first (e.g. en-GB, en-US, eo, el)'); return; }
    try { await applyProjectXMLLang(langVal, true); } catch (err) { toast(`Failed to set project xml:lang: ${err}`); }
  });
  body.querySelectorAll('[data-pick-marc]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const fieldName = btn.dataset.pickMarc;
      const inp = body.querySelector(`input[name="${fieldName}"]`);
      openMARCRelatorsModal((code) => {
        if (inp) {
          inp.value = code;
          inp.focus();
        }
      }, inp?.value || '');
    });
  });

  $('meta-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const updated = structuredClone(m);
    const authorVal = fd.get('author') || '';
    updated.title = fd.get('title');
    updated.titleShort = fd.get('titleShort') || updated.title;
    updated.creator1 = authorVal;
    updated.creator = authorVal;
    updated.creator1Role = fd.get('creator1Role') || 'aut';
    updated.creator2 = fd.get('creator2') || '';
    updated.creator2Role = fd.get('creator2Role') || '';
    updated.contributor1 = fd.get('contributor1') || '';
    updated.contributor1Role = fd.get('contributor1Role') || '';
    updated.publisher = fd.get('publisher');
    updated.date = fd.get('date') || '';
    updated.ISBN = fd.get('ISBN');
    updated.ASIN = fd.get('ASIN');
    updated.sourceISBN = fd.get('sourceISBN') || '';
    updated.subject = fd.get('subject');
    updated.deweyDecimal = fd.get('deweyDecimal');
    updated.language = fd.get('language');
    updated.description = fd.get('description') || '';
    updated.fileName = fd.get('fileName');
    updated.containerFolder = fd.get('containerFolder') || 'OEBPS';
    updated.cssFolder = fd.get('cssFolder') || 'styles';
    updated.imagesFolder = fd.get('imagesFolder') || 'images';
    updated.fontsFolder = fd.get('fontsFolder') || 'fonts';
    updated.epubCover = fd.get('epubCover') || '';
    updated.mobiCover = updated.epubCover || updated.mobiCover || '';
    updated.enableGuide = fd.get('enableGuide') === 'on';
    updated.startReadingfile = fd.get('startReadingfile') || '';
    updated.tocFile = fd.get('tocFile') || '';
    updated.frontCoverfile = fd.get('frontCoverfile') || '';
    updated.textPresentation = fd.get('textPresentation') || 'Reflowable';
    updated.rights = fd.get('rights');
    updated.copyrightNotes = fd.get('copyrightNotes');
    updated.epubVersion = fd.get('epubVersion');
    updated.enableNcx = fd.get('enableNcx') === 'on';
    updated.enableChecksums = fd.get('enableChecksums') === 'on';
    updated.stripUnusedCSSClasses = fd.get('stripUnusedCSSClasses') === 'on';
    updated.minifyCSSWhitespace = fd.get('minifyCSSWhitespace') === 'on';
    updated.removeXHTMLComments = fd.get('removeXHTMLComments') === 'on';
    updated.print = {
      formFactor: fd.get('formFactor'),
      trimWidthIn: parseFloat(fd.get('trimWidthIn')) || 5.0,
      trimHeightIn: parseFloat(fd.get('trimHeightIn')) || 8.0,
    };
    try {
      state.project = await api.saveMetadata(updated);
      const shouldSyncLang = fd.get('syncAllXHTMLLang') === 'on';
      const newLang = String(updated.language || '').trim();
      if (shouldSyncLang && newLang) {
        try {
          await applyProjectXMLLang(newLang, false);
        } catch (_) {}
      } else {
        renderSidebar();
      }
      updateStatusBar();
      toast(shouldSyncLang && newLang
        ? `Saved metadata.json & synced xml:lang="${newLang}" to all XHTML files`
        : 'Saved metadata.json and updated SQLite catalog');
      appendLog('Updated metadata.json & print specs.', 'ok');
    } catch (err) {
      toast(`Failed to save metadata: ${err}`);
    }
  });
}

function renderBuildView(body) {
  const histHTML = state.buildHistory.length
    ? state.buildHistory.map((b) => `
      <div class="mini-card">
        <div class="mini-card-head">
          <span>${escapeHTML(b.outputFile)}</span>
          <span class="mini-card-sub">EPUB ${escapeHTML(b.epubVersion)}</span>
        </div>
        <div class="mini-card-sub">${formatFileSize(b.sizeBytes)} · ${b.errorsCount} err / ${b.warningsCount} warn</div>
        ${b.sha256 ? `<div class="mini-card-sub" style="font-family:monospace">SHA256: ${escapeHTML(b.sha256.slice(0, 20))}…</div>` : ''}
      </div>
    `).join('')
    : '<div class="mini-card-sub">No builds recorded for this project yet.</div>';

  const buildCostGuestimateHTML = (label, words) => {
    const w = Math.max(0, Number(words) || 0);
    if (w === 0) return `<div class="mini-card-sub">No words counted for ${escapeHTML(label)} yet.</div>`;
    // Calibrated against 5×8" (12 pt) benchmark: 5,086 words ≈ 18–20 pp, 32–34 min (~9,300 w/PFH), $150–$500 narration PFH, $50–$150 post PFH
    const pagesLo = Math.max(1, Math.round(w / 282));
    const pagesHi = Math.max(pagesLo + 1, Math.round(w / 254));
    const hrs = w / 9300;
    const minLo = Math.max(1, Math.round(hrs * 60 * 0.97));
    const minHi = Math.max(minLo + 1, Math.round(hrs * 60 * 1.03));
    const fmtDur = (m) => m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m} min`;
    const narrLo = Math.round(hrs * 150);
    const narrHi = Math.round(hrs * 500);
    const postLo = Math.round(hrs * 50);
    const postHi = Math.round(hrs * 150);
    const editLo = Math.round((w / 1000) * 15);
    const editHi = Math.round((w / 1000) * 40);
    return `
      <div class="mini-card" style="margin-bottom:6px">
        <div class="mini-card-head"><strong>${escapeHTML(label)}</strong><span class="lib-val-pill muted">${w.toLocaleString()} words</span></div>
        <div class="mini-card-sub" style="margin-top:4px;line-height:1.55">
          • <strong>5×8&quot; Book Pages (12 pt):</strong> ~${pagesLo}–${pagesHi} pages<br/>
          • <strong>Audiobook Duration:</strong> ~${fmtDur(minLo)}–${fmtDur(minHi)}<br/>
          • <strong>Narration Cost ($150–$500 PFH):</strong> ~$${narrLo.toLocaleString()}–$${narrHi.toLocaleString()}<br/>
          • <strong>Post-Production ($50–$150 PFH):</strong> ~$${postLo.toLocaleString()}–$${postHi.toLocaleString()}<br/>
          • <strong>Copy-Edit / Proofread:</strong> ~$${editLo.toLocaleString()}–$${editHi.toLocaleString()}
        </div>
      </div>
    `;
  };
  const projWords = state.project?.stats?.totalWords || 0;
  const activeTab = getActiveTab();
  const activeChapterWords = (activeTab && !activeTab.isBinary && (!activeTab.kind || activeTab.kind === 'file'))
    ? (String(activeTab.content || '').replace(/<[^>]+>/g, ' ').trim().split(/\s+/).filter(Boolean).length)
    : 0;

  body.innerHTML = `
    <div class="side-section">
      <h4>Go Native EPUB Pipeline</h4>
      <button class="btn btn-primary btn-block" id="side-build-btn">Build EPUB &amp; Validate</button>
      <div style="height:6px"></div>
      <button class="btn btn-block" id="side-sim-epub-btn" title="Test your open project live like an EPUB without compiling a .epub archive (Ctrl+Alt+S)">⚡ EPUB Simulator (No Compile)</button>
      ${state.lastBuild?.outputPath ? '<div style="height:6px"></div><button class="btn btn-block" id="side-read-epub-btn">Read Built EPUB (1/2-Page Tab)</button>' : ''}
      <div style="height:6px"></div>
      <button class="btn btn-block" id="side-val-btn">⚡ Early Pre-Flight (Errors / Warn / Info)</button>
      <div style="height:6px"></div>
      <button class="btn btn-block" id="side-rulelist-btn">⚙ Pre-Flight Rulelist…</button>
      <div style="height:6px"></div>
      <button class="btn btn-block" id="side-epubcheck-btn">✓ Run W3C EPUBCheck</button>
      <div style="height:6px"></div>
      <button class="btn btn-block" id="side-open-reader-btn">Open Any EPUB / PDF to Read…</button>
    </div>
    <div class="side-section">
      <h4>Publishing &amp; Audiobook Cost Guestimates</h4>
      ${buildCostGuestimateHTML(state.project ? `Full Book (${state.project.name})` : 'Full Book', projWords)}
      ${activeChapterWords > 0 ? buildCostGuestimateHTML(`Active File (${activeTab.name})`, activeChapterWords) : ''}
    </div>
    <div class="side-section">
      <h4>Build History (SQLite)</h4>
      ${histHTML}
    </div>
  `;
  $('side-build-btn').addEventListener('click', handleBuildEPUB);
  $('side-sim-epub-btn')?.addEventListener('click', openLiveEPUBSimulatorTab);
  $('side-read-epub-btn')?.addEventListener('click', () => openEPUBInReaderTab(state.lastBuild.outputPath));
  $('side-val-btn').addEventListener('click', handleValidate);
  $('side-rulelist-btn').addEventListener('click', showPreflightRulelistModal);
  $('side-epubcheck-btn').addEventListener('click', handleRunEPUBCheck);
  $('side-open-reader-btn').addEventListener('click', openBookReaderDialog);
}

async function renderLibrarySidebarView(body) {
  const scanMode = state._libScanMode || 'both'; // 'both' | 'epub' | 'pdf'
  const scanShelf = state._libScanShelf || 'Reference';
  body.innerHTML = `<div class="side-section"><div class="mini-card-sub">Loading library &amp; scanning folders…</div></div>`;

  let summary = { epubCount: 0, pdfCount: 0, epubFolders: [], pdfFolders: [] };
  let detected = [];
  try {
    [summary, detected] = await Promise.all([
      api.getLibrarySummary().catch(() => summary),
      api.detectBookDirectories().catch(() => []),
    ]);
  } catch (_) {}

  // Abort render if user switched sidebar views while awaiting
  if (state.activeView !== 'library') return;

  const shortDir = (p) => {
    const parts = String(p || '').replace(/\\/g, '/').split('/').filter(Boolean);
    return parts.length <= 2 ? p : `…/${parts.slice(-2).join('/')}`;
  };
  const iconForKind = (k) => (k === 'calibre' ? '📚' : k === 'ade' ? '📖' : k === 'kindle' ? '📱' : k === 'applebooks' ? '' : k === 'downloads' ? '⬇' : '📁');
  const indexedFolders = Array.from(new Set([...(summary.epubFolders || []), ...(summary.pdfFolders || [])])).slice(0, 12);

  body.innerHTML = `
    <div class="side-section">
      <h4>Library Collections</h4>
      <div style="display:flex;gap:6px">
        <button class="btn btn-primary" style="flex:1" id="sb-open-epub-lib">📚 EPUB (${summary.epubCount || 0})</button>
        <button class="btn" style="flex:1" id="sb-open-pdf-lib">📄 PDF (${summary.pdfCount || 0})</button>
      </div>
    </div>

    <div class="side-section">
      <h4>Unified Folder Scanner</h4>
      <div class="field-row" style="margin-bottom:6px">
        <div class="field" style="margin:0">
          <label>Scan Formats</label>
          <select id="sb-scan-mode">
            <option value="both" ${scanMode === 'both' ? 'selected' : ''}>EPUB + PDF</option>
            <option value="epub" ${scanMode === 'epub' ? 'selected' : ''}>EPUB Only</option>
            <option value="pdf" ${scanMode === 'pdf' ? 'selected' : ''}>PDF Only</option>
          </select>
        </div>
        <div class="field" style="margin:0">
          <label>Target Shelf</label>
          <select id="sb-scan-shelf">
            ${['Reference', 'Proofs / ARCs', 'Studio Builds', 'Published', 'Print Proofs', 'Manuscripts'].map((sh) => `<option value="${sh}" ${scanShelf === sh ? 'selected' : ''}>${sh}</option>`).join('')}
          </select>
        </div>
      </div>
      <div style="display:flex;gap:6px;margin-bottom:6px">
        <button class="btn btn-primary" style="flex:1" id="sb-scan-any">Scan Any Folder…</button>
        <button class="btn" id="sb-reload-all" title="Re-index all existing books from disk">↻ Reload All</button>
      </div>
      <div style="display:flex;gap:6px">
        <button class="btn" style="flex:1" id="sb-lib-add">+ Add EPUBs</button>
        <button class="btn" style="flex:1" id="sb-pdf-add">+ Add PDFs</button>
      </div>
    </div>

    <div class="side-section">
      <h4>Detected Book Folders</h4>
      ${detected.length ? detected.map((d, idx) => `
        <div class="mini-card" style="padding:7px 8px;margin-bottom:6px">
          <div class="mini-card-head" style="margin-bottom:2px">
            <span style="font-size:12px">${iconForKind(d.kind)} ${escapeHTML(d.label)}</span>
            <button type="button" class="small-btn" data-sb-detect-scan="${idx}" title="Scan ${escapeHTML(d.path)}">Scan</button>
          </div>
          <div class="mini-card-sub" style="word-break:break-all;font-size:10.5px">${escapeHTML(d.path)}</div>
          <div class="mini-card-sub" style="margin-top:2px;font-size:10.5px">${d.epubCount} EPUB · ${d.pdfCount} PDF${d.platformHint ? ` · ${escapeHTML(d.platformHint)}` : ''}</div>
        </div>
      `).join('') : '<div class="mini-card-sub">No default Calibre or Adobe Digital Editions folders detected on this drive.</div>'}

      <details style="margin-top:6px">
        <summary class="mini-card-sub" style="cursor:pointer;color:var(--fg)">Common Platform Paths &amp; Custom Path</summary>
        <div class="mini-card" style="margin-top:6px;padding:8px;font-size:11px;line-height:1.5">
          <strong>Adobe Digital Editions</strong><br/>
          Win: <code>%USERPROFILE%\\Documents\\My Digital Editions</code><br/>
          macOS: <code>~/Documents/Digital Editions</code><br/>
          Linux (Wine): <code>~/.wine/drive_c/users/$USER/Documents/My Digital Editions</code><br/><br/>
          <strong>Calibre Library</strong><br/>
          Win/macOS/Linux: <code>~/Calibre Library</code><br/><br/>
          <strong>Kindle / Apple Books</strong><br/>
          Win Kindle: <code>~/Documents/My Kindle Content</code><br/>
          macOS Books: <code>~/Library/Mobile Documents/iCloud~com~apple~iBooks/Documents</code>
          <div style="display:flex;gap:4px;margin-top:8px">
            <input type="text" id="sb-custom-scan-path" placeholder="Paste folder path to scan…" style="flex:1;min-width:0;background:var(--bg-input);color:var(--fg-strong);border:1px solid var(--border-strong);border-radius:3px;padding:3px 6px;font-size:11px"/>
            <button type="button" class="small-btn" id="sb-custom-scan-go">Scan</button>
          </div>
        </div>
      </details>
    </div>

    ${indexedFolders.length ? `
      <div class="side-section">
        <h4>Indexed Folders (${indexedFolders.length})</h4>
        <div class="welcome-action-list">
          ${indexedFolders.map((dir, i) => `
            <div style="display:flex;gap:4px;align-items:center">
              <button class="welcome-btn" style="flex:1;min-width:0" data-sb-open-folder="${i}" title="${escapeHTML(dir)}"><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escapeHTML(shortDir(dir))}</span></button>
              <button type="button" class="small-btn" data-sb-rescan-folder="${i}" title="Re-scan ${escapeHTML(dir)}">↻</button>
            </div>
          `).join('')}
        </div>
      </div>
    ` : ''}

    <div class="side-section">
      <h4>EPUB Shelves</h4>
      <div class="welcome-action-list">
        ${['All Books', 'Studio Builds', 'Proofs / ARCs', 'Published', 'Reference'].map((sh) => `
          <button class="welcome-btn" data-sb-epub-shelf="${escapeHTML(sh)}"><span>${escapeHTML(sh)}</span><small>EPUB</small></button>
        `).join('')}
      </div>
    </div>
    <div class="side-section">
      <h4>PDF Shelves</h4>
      <div class="welcome-action-list">
        ${['All PDFs', 'Print Proofs', 'Reference', 'Manuscripts', 'Guides'].map((sh) => `
          <button class="welcome-btn" data-sb-pdf-shelf="${escapeHTML(sh)}"><span>${escapeHTML(sh)}</span><small>PDF</small></button>
        `).join('')}
      </div>
    </div>
  `;

  const runUnifiedFolderScan = async (dir, label = '') => {
    const mode = state._libScanMode || 'both';
    const shelf = state._libScanShelf || 'Reference';
    try {
      const n = await api.scanSpecificFolderToLibrary(dir, mode, shelf);
      toast(n > 0 ? `Imported/updated ${n} book(s) from ${label || shortDir(dir)}` : `No matching books found in ${label || shortDir(dir)}`);
      openLibraryTab(mode === 'pdf' ? 'pdf' : 'epub', null, dir);
      renderLibrarySidebarView(body);
    } catch (err) {
      toast(`Scan failed: ${err}`);
    }
  };

  $('sb-open-epub-lib').addEventListener('click', () => openLibraryTab('epub', 'All Books', 'All Folders'));
  $('sb-open-pdf-lib').addEventListener('click', () => openLibraryTab('pdf', 'All PDFs', 'All Folders'));
  $('sb-scan-mode')?.addEventListener('change', (e) => { state._libScanMode = e.target.value; });
  $('sb-scan-shelf')?.addEventListener('change', (e) => { state._libScanShelf = e.target.value; });

  $('sb-scan-any')?.addEventListener('click', async () => {
    const dir = await api.chooseDirectoryDialog('Select Folder to Scan for Books').catch(() => '');
    if (dir) await runUnifiedFolderScan(dir);
  });
  $('sb-reload-all')?.addEventListener('click', async () => {
    const mode = state._libScanMode || 'both';
    let total = 0;
    if (mode === 'both' || mode === 'epub') total += await api.reloadAllLibraryBooks('epub').catch(() => 0);
    if (mode === 'both' || mode === 'pdf') total += await api.reloadAllLibraryBooks('pdf').catch(() => 0);
    toast(`Reloaded ${total} book(s) from disk`);
    openLibraryTab(mode === 'pdf' ? 'pdf' : 'epub');
    renderLibrarySidebarView(body);
  });
  $('sb-lib-add').addEventListener('click', async () => {
    const added = await api.addEPUBFilesDialog(state._libScanShelf || 'Proofs / ARCs').catch(() => []);
    if (added && added.length) {
      toast(`Added ${added.length} EPUB(s) to EPUB Library`);
      openLibraryTab('epub');
      renderLibrarySidebarView(body);
    }
  });
  $('sb-pdf-add').addEventListener('click', async () => {
    const added = await api.addPDFFilesDialog(state._libScanShelf || 'Reference').catch(() => []);
    if (added && added.length) {
      toast(`Added ${added.length} PDF(s) to PDF Collection`);
      openLibraryTab('pdf');
      renderLibrarySidebarView(body);
    }
  });
  body.querySelectorAll('[data-sb-detect-scan]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const d = detected[Number(btn.dataset.sbDetectScan)];
      if (!d) return;
      btn.disabled = true;
      btn.textContent = 'Scanning…';
      await runUnifiedFolderScan(d.path, d.label);
    });
  });
  $('sb-custom-scan-go')?.addEventListener('click', async () => {
    const p = ($('sb-custom-scan-path')?.value || '').trim();
    if (!p) { toast('Paste a folder path first'); return; }
    await runUnifiedFolderScan(p);
  });
  body.querySelectorAll('[data-sb-open-folder]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const dir = indexedFolders[Number(btn.dataset.sbOpenFolder)];
      if (!dir) return;
      const col = (summary.epubFolders || []).includes(dir) ? 'epub' : 'pdf';
      openLibraryTab(col, col === 'pdf' ? 'All PDFs' : 'All Books', dir);
    });
  });
  body.querySelectorAll('[data-sb-rescan-folder]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const dir = indexedFolders[Number(btn.dataset.sbRescanFolder)];
      if (!dir) return;
      btn.disabled = true;
      await runUnifiedFolderScan(dir);
    });
  });
  body.querySelectorAll('[data-sb-epub-shelf]').forEach((b) => {
    b.addEventListener('click', () => openLibraryTab('epub', b.dataset.sbEpubShelf, 'All Folders'));
  });
  body.querySelectorAll('[data-sb-pdf-shelf]').forEach((b) => {
    b.addEventListener('click', () => openLibraryTab('pdf', b.dataset.sbPdfShelf, 'All Folders'));
  });
}

function renderNotesSidebarView(body) {
  body.innerHTML = `
    <div class="side-section">
      <h4>Universal Notes (OneNote-Style)</h4>
      <p class="mini-card-sub">Keep research, house-style notes, plot outlines, and publishing checklists in SQLite across all projects.</p>
      <button class="btn btn-primary btn-block" id="sb-open-notes">Open Studio Notes Tab</button>
    </div>
    <div class="side-section">
      <h4>Authoring Tools</h4>
      <button class="btn btn-block" id="sb-open-charmap">Ω Unicode Character Map</button>
      <div style="height:6px"></div>
      <button class="btn btn-block" id="sb-lint-typo">Lint Smart Quotes &amp; Ellipses</button>
      <div style="height:6px"></div>
      <button class="btn btn-block" id="sb-fix-typo">Auto-Fix Smart Quotes &amp; Ellipses</button>
    </div>
  `;
  $('sb-open-notes')?.addEventListener('click', openNotesTab);
  $('sb-open-charmap')?.addEventListener('click', openCharMapTab);
  $('sb-lint-typo')?.addEventListener('click', runTypographyLint);
  $('sb-fix-typo')?.addEventListener('click', runTypographyFix);
}

function renderCRMView(body) {
  body.innerHTML = `
    <div class="pill-tabs">
      <button class="pill-tab ${state.crmSubtab === 'catalog' ? 'active' : ''}" data-crm="catalog">Catalog</button>
      <button class="pill-tab ${state.crmSubtab === 'fonts' ? 'active' : ''}" data-crm="fonts">Fonts</button>
      <button class="pill-tab ${state.crmSubtab === 'rights' ? 'active' : ''}" data-crm="rights">Copyright</button>
      <button class="pill-tab ${state.crmSubtab === 'tasks' ? 'active' : ''}" data-crm="tasks">Tasks</button>
    </div>
    <div style="padding:4px 10px 6px;display:flex;gap:5px;flex-wrap:wrap">
      <button type="button" class="small-btn" id="crm-open-biz">Business / ITILv5</button>
      <button type="button" class="small-btn" id="crm-open-onix">ONIX 3.0</button>
      <button type="button" class="small-btn" id="crm-open-dict">Dictionaries</button>
    </div>
    <div id="crm-content"></div>
  `;
  $('crm-open-biz')?.addEventListener('click', openBusinessCRMTab);
  $('crm-open-onix')?.addEventListener('click', openONIXTab);
  $('crm-open-dict')?.addEventListener('click', openDictionariesTab);
  body.querySelectorAll('[data-crm]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.crmSubtab = btn.dataset.crm;
      renderCRMView(body);
    });
  });

  const host = $('crm-content');
  if (state.crmSubtab === 'catalog') {
    const cards = state.recentProjects.map((p) => `
      <div class="mini-card" style="cursor:pointer" data-crm-open="${escapeHTML(p.path)}">
        <div class="mini-card-head">
          <span>${escapeHTML(p.title || p.name)}</span>
          <span class="mini-card-sub">${escapeHTML(p.status)}</span>
        </div>
        <div class="mini-card-sub">${escapeHTML(p.author || '—')} · ${escapeHTML(p.formFactor)} ${p.trimWidthIn}×${p.trimHeightIn}"</div>
        <div class="mini-card-sub">${(p.wordCount || 0).toLocaleString()} words · ~${p.estimatedPages || 0} pp · ISBN: ${escapeHTML(p.isbn || '—')}</div>
      </div>
    `).join('') || '<div class="mini-card-sub">No projects in catalog yet.</div>';
    host.innerHTML = `<div class="side-section"><h4>Micropublisher Book Catalog</h4>${cards}</div>`;
    host.querySelectorAll('[data-crm-open]').forEach((el) => {
      el.addEventListener('click', async () => {
        const ps = await api.openProject(el.dataset.crmOpen);
        await applyProjectState(ps);
      });
    });
  } else if (state.crmSubtab === 'fonts') {
    const rows = state.fonts.map((f) => `
      <div class="mini-card">
        <div class="mini-card-head">
          <span>${escapeHTML(f.family)}</span>
          <button class="icon-mini" data-del-font="${f.id}">×</button>
        </div>
        <div class="mini-card-sub">${escapeHTML(f.licenseType)} · ${escapeHTML(f.weights)}</div>
        <div class="mini-card-sub">
          ${f.ebookAllowed ? '✓ Ebook' : '✕ Ebook'} ·
          ${f.printAllowed ? '✓ Print' : '✕ Print'} ·
          ${f.webAllowed ? '✓ Web' : '✕ Web'}
          ${f.licensedUsers > 0 ? ` · ${f.licensedUsers} seats` : ' · Unlimited'}
        </div>
      </div>
    `).join('');
    host.innerHTML = `
      <div class="side-section">
        <h4>Font Licensing Manager</h4>
        ${rows}
      </div>
      <form id="add-font-form" class="side-section">
        <h4>Add Font Licence</h4>
        <div class="field"><label>Family Name</label><input type="text" name="family" required placeholder="e.g. Adobe Caslon Pro"/></div>
        <div class="field-row">
          <div class="field"><label>Weights</label><input type="text" name="weights" value="400, 700"/></div>
          <div class="field"><label>Licence Type</label><input type="text" name="licenseType" value="Commercial"/></div>
        </div>
        <div class="field"><label>Users Licenced (0 = unlimited)</label><input type="number" name="licensedUsers" value="1"/></div>
        <label class="check-row"><input type="checkbox" name="ebookAllowed" checked/> E-Book Embedding</label>
        <label class="check-row"><input type="checkbox" name="printAllowed" checked/> Print / Desktop</label>
        <label class="check-row"><input type="checkbox" name="webAllowed"/> Webfont</label>
        <button type="submit" class="btn btn-primary btn-block" style="margin-top:8px">Save Licence</button>
      </form>
    `;
    host.querySelectorAll('[data-del-font]').forEach((b) => {
      b.addEventListener('click', async () => {
        await api.deleteFontLicense(Number(b.dataset.delFont));
        state.fonts = await api.listFontLicenses();
        renderCRMView(body);
      });
    });
    $('add-font-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      await api.addFontLicense({
        family: fd.get('family'),
        weights: fd.get('weights'),
        styles: 'Regular, Italic',
        licenseType: fd.get('licenseType'),
        ebookAllowed: fd.get('ebookAllowed') === 'on',
        printAllowed: fd.get('printAllowed') === 'on',
        webAllowed: fd.get('webAllowed') === 'on',
        licensedUsers: parseInt(fd.get('licensedUsers'), 10) || 0,
      });
      state.fonts = await api.listFontLicenses();
      renderCRMView(body);
      toast('Font licence saved to SQLite');
    });
  } else if (state.crmSubtab === 'rights') {
    host.innerHTML = `
      <div class="side-section">
        <h4>Public Domain &amp; Territory Quick Reference</h4>
        <div class="mini-card">
          <div class="mini-card-head"><span>United Kingdom (Crown Copyright)</span></div>
          <div class="mini-card-sub">Standard: Life + 70 yrs. <strong>Note:</strong> The King James Version (KJV) Bible and Book of Common Prayer (BCP) remain under indefinite Crown copyright in England, Scotland, Wales, and Northern Ireland.</div>
        </div>
        <div class="mini-card">
          <div class="mini-card-head"><span>United States</span></div>
          <div class="mini-card-sub">Pre-1931 published works in PD (rolling Jan 1 each year); post-1977 works: Life + 70 yrs.</div>
        </div>
        <div class="mini-card">
          <div class="mini-card-head"><span>Mexico</span></div>
          <div class="mini-card-sub">Life + 100 years (longest general copyright term globally — verify before claiming worldwide PD).</div>
        </div>
        <div class="mini-card">
          <div class="mini-card-head"><span>Canada / EU</span></div>
          <div class="mini-card-sub">Life + 70 years (Canada extended from Life + 50 on Dec 30, 2022, non-retroactive for already-PD works).</div>
        </div>
      </div>
    `;
  } else if (state.crmSubtab === 'tasks') {
    const taskCards = state.tasks.map((t) => `
      <div class="mini-card">
        <div class="mini-card-head">
          <span style="${t.status === 'done' ? 'text-decoration:line-through;opacity:0.6' : ''}">${escapeHTML(t.title)}</span>
          <span>
            <button class="icon-mini" data-toggle-task="${t.id}" data-status="${t.status}">${t.status === 'done' ? '↺' : '✓'}</button>
            <button class="icon-mini" data-del-task="${t.id}">×</button>
          </span>
        </div>
        <div class="mini-card-sub">${escapeHTML(t.category)} · ${escapeHTML(t.status)}</div>
      </div>
    `).join('') || '<div class="mini-card-sub">No tasks yet.</div>';

    host.innerHTML = `
      <div class="side-section">
        <h4>Production Tasks</h4>
        ${taskCards}
      </div>
      <form id="add-task-form" class="side-section">
        <h4>New Task</h4>
        <div class="field"><label>Task Title</label><input type="text" name="title" required placeholder="e.g. Typeset Chapter 4"/></div>
        <div class="field">
          <label>Service Category</label>
          <select name="category">
            <option value="production">E-book Production</option>
            <option value="typesetting">Typesetting</option>
            <option value="cover">Cover Design</option>
            <option value="proofing">Proofreading</option>
            <option value="distribution">Distribution / ONIX</option>
          </select>
        </div>
        <button type="submit" class="btn btn-primary btn-block">Add Task</button>
      </form>
    `;
    host.querySelectorAll('[data-toggle-task]').forEach((b) => {
      b.addEventListener('click', async () => {
        const next = b.dataset.status === 'done' ? 'todo' : 'done';
        await api.updateTaskStatus(Number(b.dataset.toggleTask), next);
        state.tasks = await api.listTasks(state.project?.project?.id || 0);
        renderCRMView(body);
      });
    });
    host.querySelectorAll('[data-del-task]').forEach((b) => {
      b.addEventListener('click', async () => {
        await api.deleteTask(Number(b.dataset.delTask));
        state.tasks = await api.listTasks(state.project?.project?.id || 0);
        renderCRMView(body);
      });
    });
    $('add-task-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      await api.addTask({
        projectId: state.project?.project?.id || 0,
        title: fd.get('title'),
        category: fd.get('category'),
        status: 'todo',
      });
      state.tasks = await api.listTasks(state.project?.project?.id || 0);
      renderCRMView(body);
    });
  }
}

function renderSettingsView(body) {
  const theme = document.documentElement.getAttribute('data-theme') || 'motley-dark';
  const aiMode = state.settings.aiMode || 'off';
  body.innerHTML = `
    <div class="side-section">
      <h4>Appearance</h4>
      <div class="field">
        <label>Studio Theme</label>
        <select id="set-theme">
          <optgroup label="Dark Themes (A–Z)">
            <option value="catppuccin-mocha" ${theme === 'catppuccin-mocha' ? 'selected' : ''}>Catppuccin Mocha</option>
            <option value="dracula" ${theme === 'dracula' ? 'selected' : ''}>Dracula Classic (Free)</option>
            <option value="dracula-soft" ${theme === 'dracula-soft' ? 'selected' : ''}>Dracula Soft (Free)</option>
            <option value="everforest-dark" ${theme === 'everforest-dark' ? 'selected' : ''}>Everforest Dark</option>
            <option value="gruvbox-dark" ${theme === 'gruvbox-dark' ? 'selected' : ''}>Gruvbox Dark</option>
            <option value="kanagawa" ${theme === 'kanagawa' ? 'selected' : ''}>Kanagawa Wave</option>
            <option value="monokai" ${theme === 'monokai' ? 'selected' : ''}>Monokai Classic</option>
            <option value="motley-dark" ${theme === 'motley-dark' ? 'selected' : ''}>Motley Press Dark (#D31F26 Default)</option>
            <option value="nord" ${theme === 'nord' ? 'selected' : ''}>Nord</option>
            <option value="one-dark" ${theme === 'one-dark' ? 'selected' : ''}>One Dark Pro</option>
            <option value="rose-pine" ${theme === 'rose-pine' ? 'selected' : ''}>Rosé Pine</option>
            <option value="solarized-dark" ${theme === 'solarized-dark' ? 'selected' : ''}>Solarized Dark</option>
            <option value="tokyo-night" ${theme === 'tokyo-night' ? 'selected' : ''}>Tokyo Night</option>
          </optgroup>
          <optgroup label="Light Themes (A–Z)">
            <option value="alucard" ${theme === 'alucard' ? 'selected' : ''}>Alucard Classic (Free)</option>
            <option value="catppuccin-latte" ${theme === 'catppuccin-latte' ? 'selected' : ''}>Catppuccin Latte</option>
            <option value="motley-light" ${theme === 'motley-light' ? 'selected' : ''}>Motley Press Light</option>
            <option value="solarized-light" ${theme === 'solarized-light' ? 'selected' : ''}>Solarized Light</option>
          </optgroup>
          ${(() => {
            const ct = loadCustomThemesFromSettings(state.settings);
            const opts = ct.map((t) => `<option value="custom:${escapeHTML(t.id)}" ${theme === `custom:${t.id}` ? 'selected' : ''}>${escapeHTML(t.name)} (${t.mode === 'light' ? 'Light' : 'Dark'})</option>`).join('');
            return `<optgroup label="Custom Themes (Local SQLite)">${opts}<option value="__manage_custom__">🎨 Manage / Import Custom Themes (JSON)…</option></optgroup>`;
          })()}
        </select>
      </div>
      <div class="field">
        <label>Command Bar Style (underneath Menu Bar)</label>
        <select id="set-toolbar-mode">
          <option value="toolbar" ${state.toolbarMode === 'toolbar' ? 'selected' : ''}>Compact Toolbar (Default)</option>
          <option value="ribbon" ${state.toolbarMode === 'ribbon' ? 'selected' : ''}>Tabbed Ribbon UI</option>
          <option value="none" ${state.toolbarMode === 'none' ? 'selected' : ''}>Hidden (Menu Bar Only)</option>
        </select>
      </div>
      <div class="brightness-card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
          <strong style="font-size:11.5px;color:var(--fg-strong)">☀ Window, Editor &amp; Previewer Brightness</strong>
          <button type="button" class="small-btn" id="set-bright-reset" title="Reset all brightness sliders back to 100%">Reset 100%</button>
        </div>
        <div class="brightness-row">
          <div class="brightness-label-row">
            <span>Universal App Window</span>
            <span class="brightness-val" id="set-bright-u-val">${state.brightnessUniversal ?? 100}%</span>
          </div>
          <input type="range" id="set-bright-u" min="50" max="125" step="5" value="${state.brightnessUniversal ?? 100}" style="width:100%"/>
        </div>
        <div class="brightness-row">
          <div class="brightness-label-row">
            <span>Code Editor Pane</span>
            <span class="brightness-val" id="set-bright-e-val">${state.brightnessEditor ?? 100}%</span>
          </div>
          <input type="range" id="set-bright-e" min="50" max="130" step="5" value="${state.brightnessEditor ?? 100}" style="width:100%"/>
        </div>
        <div class="brightness-row">
          <div class="brightness-label-row">
            <span>Previewers &amp; Readers (EPUB / PDF / MD)</span>
            <span class="brightness-val" id="set-bright-p-val">${state.brightnessPreview ?? 100}%</span>
          </div>
          <input type="range" id="set-bright-p" min="50" max="130" step="5" value="${state.brightnessPreview ?? 100}" style="width:100%"/>
        </div>
        <div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:4px">
          <button type="button" class="small-btn" data-bright-preset="80,95,85">🌙 Night Dim</button>
          <button type="button" class="small-btn" data-bright-preset="90,100,90">🕯 Soft Reading</button>
          <button type="button" class="small-btn" data-bright-preset="100,100,100">☀ 100% Standard</button>
          <button type="button" class="small-btn" data-bright-preset="105,110,105">✨ Crisp Boost</button>
        </div>
      </div>
    </div>
    <div class="side-section">
      <h4>Editor Font, Indentation &amp; Whitespace</h4>
      <div class="mini-card">
        <div class="mini-card-head"><span>${escapeHTML(state.settings.editorFontFamily || 'Cascadia Mono')}</span></div>
        <div class="mini-card-sub">Size: ${escapeHTML(state.settings.editorFontSize || '13.5')}px · Weight: ${escapeHTML(state.settings.editorFontWeight || '400')} · Line Height: ${escapeHTML(state.settings.editorLineHeight || '1.55')} · Wrap: ${state.wordWrap ? 'On' : 'Off'}</div>
      </div>
      <div class="field-row">
        <div class="field">
          <label>Indentation Style</label>
          <select id="set-indent-style">
            <option value="tabs" ${state.indentStyle === 'tabs' ? 'selected' : ''}>Tabs (→)</option>
            <option value="spaces" ${state.indentStyle === 'spaces' ? 'selected' : ''}>Spaces (·)</option>
          </select>
        </div>
        <div class="field">
          <label>Indent Size</label>
          <select id="set-indent-size">
            <option value="4" ${state.indentSize === 4 ? 'selected' : ''}>4 columns</option>
            <option value="2" ${state.indentSize === 2 ? 'selected' : ''}>2 columns</option>
          </select>
        </div>
      </div>
      <div class="field">
        <label>Wrapped Line / Tab Indent Mode</label>
        <select id="set-wrap-indent">
          <option value="standard" ${state.wrapIndent !== 'hanging' ? 'selected' : ''}>Standard Indent (Flush-Left Wrapped Lines)</option>
          <option value="hanging" ${state.wrapIndent === 'hanging' ? 'selected' : ''}>Hanging Indent (Indented Continuation Lines)</option>
        </select>
      </div>
      <div class="field">
        <label>Render Whitespace</label>
        <select id="set-render-ws">
          <option value="all" ${state.renderWhitespace === 'all' ? 'selected' : ''}>All (grey arrows → &amp; dots ·)</option>
          <option value="boundary" ${state.renderWhitespace === 'boundary' ? 'selected' : ''}>Indentation &amp; Trailing (→ &amp; ·)</option>
          <option value="off" ${state.renderWhitespace === 'off' ? 'selected' : ''}>Off</option>
        </select>
      </div>
      <label class="check-row"><input type="checkbox" id="set-indent-guides" ${state.showIndentGuides ? 'checked' : ''}/> Show Vertical Indent Guides</label>
      <label class="check-row"><input type="checkbox" id="set-ws-in-tags" ${state.showWhitespaceInTags ? 'checked' : ''}/> Show Whitespace Dots/Arrows Inside HTML/XML Tags</label>
      <label class="check-row"><input type="checkbox" id="set-inline-styles" ${state.editorInlineStyles ? 'checked' : ''}/> Render &lt;b&gt;/&lt;strong&gt;/&lt;i&gt;/&lt;em&gt; as Bold &amp; Italic in Editor</label>
      <label class="check-row"><input type="checkbox" id="set-editor-dict" ${state.editorDictOverlay ? 'checked' : ''}/> Show Dictionary Overlay on Word Selection in Editor (Webster 1913 / EO / Koine)</label>
      <label class="check-row"><input type="checkbox" id="set-sticky-scroll" ${state.stickyScroll ? 'checked' : ''}/> Show Sticky Scroll Scope Header (XHTML / CSS / MD)</label>
      <label class="check-row"><input type="checkbox" id="set-truncate-tabs" ${state.truncateTabs ? 'checked' : ''}/> Resize &amp; Truncate Long Tab Filenames (Ellipsis)</label>
      <div class="field" style="margin-top:4px">
        <label>Max Tab Width: <span id="set-tab-max-w-val">${state.tabMaxWidth || 168}px</span></label>
        <input type="range" id="set-tab-max-w" min="96" max="320" step="8" value="${state.tabMaxWidth || 168}" ${state.truncateTabs ? '' : 'disabled'} style="width:100%"/>
      </div>
      <div style="height:6px"></div>
      <button class="btn btn-primary btn-block" id="btn-open-font-studio">Open Editor Font Studio Tab…</button>
      <div style="height:6px"></div>
      <button class="btn btn-block" id="btn-register-openwith" title="Registers Ebookbuild Studio in Windows 'Open with' for .txt, .xhtml, .epub, .md, .json &amp; .css (no Admin required)">📄 Register Windows “Open With” (.txt / .epub / .xhtml)</button>
    </div>
    <div class="side-section">
      <h4>Spelling &amp; Grammar Proofing (MS Word Wavy)</h4>
      <label class="check-row"><input type="checkbox" id="set-proof-en" ${state.proofingEnabled ? 'checked' : ''}/> Live Wavy Underlines (EN, PT, FR, ES, IT, DE, EO, Koine)</label>
      <div class="field" style="margin-top:6px">
        <label>Proofing Language</label>
        <select id="set-proof-lang">
          <option value="auto" ${state.proofingLang === 'auto' ? 'selected' : ''}>Auto-Detect (xml:lang + Prose)</option>
          <option value="en-GB" ${state.proofingLang === 'en-GB' ? 'selected' : ''}>English (UK · en-GB)</option>
          <option value="en-US" ${state.proofingLang === 'en-US' ? 'selected' : ''}>English (US · en-US)</option>
          <option value="pt-PT" ${state.proofingLang === 'pt-PT' ? 'selected' : ''}>Portuguese (European · pt-PT)</option>
          <option value="pt-BR" ${state.proofingLang === 'pt-BR' ? 'selected' : ''}>Portuguese (Brazilian · pt-BR)</option>
          <option value="pt" ${state.proofingLang === 'pt' ? 'selected' : ''}>Portuguese (Português · pt)</option>
          <option value="fr" ${state.proofingLang === 'fr' ? 'selected' : ''}>French (Français)</option>
          <option value="es-ES" ${state.proofingLang === 'es-ES' ? 'selected' : ''}>Spanish — Castilian / Spain (es-ES)</option>
          <option value="es-419" ${state.proofingLang === 'es-419' ? 'selected' : ''}>Spanish — Latin America (es-419)</option>
          <option value="es" ${state.proofingLang === 'es' ? 'selected' : ''}>Spanish (Español · General)</option>
          <option value="it" ${state.proofingLang === 'it' ? 'selected' : ''}>Italian (Italiano)</option>
          <option value="de" ${state.proofingLang === 'de' ? 'selected' : ''}>German (Deutsch)</option>
          <option value="eo" ${state.proofingLang === 'eo' ? 'selected' : ''}>Esperanto (eo / epo · Full Vortaro)</option>
          <option value="el" ${state.proofingLang === 'el' ? 'selected' : ''}>Greek — Monotonic (el / ell)</option>
          <option value="grc" ${state.proofingLang === 'grc' ? 'selected' : ''}>Koine / Polytonic Greek (grc)</option>
          <option value="la" ${state.proofingLang === 'la' ? 'selected' : ''}>Latin — Lingua Latina (la / lat)</option>
          <option value="pl" ${state.proofingLang === 'pl' ? 'selected' : ''}>Polish — Polski (pl / pol)</option>
          <option value="cs" ${state.proofingLang === 'cs' ? 'selected' : ''}>Czech — Čeština (cs / ces)</option>
          <option value="sk" ${state.proofingLang === 'sk' ? 'selected' : ''}>Slovak — Slovenčina (sk / slk)</option>
          <option value="isv" ${state.proofingLang === 'isv' ? 'selected' : ''}>Interslavic — Medžuslovjansky (isv)</option>
        </select>
      </div>
      <label class="check-row"><input type="checkbox" id="set-proof-red" ${state.proofRed ? 'checked' : ''}/> 🔴 Red Wavy — Spelling</label>
      <label class="check-row"><input type="checkbox" id="set-proof-green" ${state.proofGreen ? 'checked' : ''}/> 🟢 Green Wavy — Grammar &amp; Agreement</label>
      <label class="check-row"><input type="checkbox" id="set-proof-blue" ${state.proofBlue ? 'checked' : ''}/> 🔵 Blue Wavy — Style &amp; UK/US Consistency</label>
      <label class="check-row"><input type="checkbox" id="set-proof-purple" ${state.proofPurple ? 'checked' : ''}/> 🟣 Purple Wavy — Smart &amp; Publishing Hints</label>
      <label class="check-row"><input type="checkbox" id="set-proof-yellow" ${state.proofYellow ? 'checked' : ''}/> 🟡 Yellow Wavy — Scripture Verse Cross-Ref (WEB Bible)</label>
      <button class="btn btn-block" style="margin-top:6px" id="set-proof-review">✓ Open F7 Spelling &amp; Grammar Review…</button>
    </div>
    <div class="side-section">
      <h4>Style Guide Typography Rules</h4>
      <div class="field">
        <label>Quotation Mark Enforcement</label>
        <select id="set-quote-mode">
          <option value="curly" ${(state.settings.styleQuoteMode || 'curly') === 'curly' ? 'selected' : ''}>Curly Typographic (“ ” ‘ ’ ′ ″)</option>
          <option value="straight" ${state.settings.styleQuoteMode === 'straight' ? 'selected' : ''}>Straight ASCII (" ')</option>
        </select>
      </div>
      <div class="field">
        <label>Dash Convention (Clauses vs Quote Attribution)</label>
        <select id="set-dash-mode">
          <option value="auto" ${(state.settings.styleDashMode || 'auto') === 'auto' ? 'selected' : ''}>Auto (en-GB: spaced – clauses + — attributions; en-US: closed —)</option>
          <option value="uk-en-em-attribution" ${state.settings.styleDashMode === 'uk-en-em-attribution' ? 'selected' : ''}>UK / Motley (spaced – clauses · — quote attributions)</option>
          <option value="us-em-closed" ${state.settings.styleDashMode === 'us-em-closed' ? 'selected' : ''}>US Closed Em Dash (word—word)</option>
          <option value="off" ${state.settings.styleDashMode === 'off' ? 'selected' : ''}>Off (Allow Any Dash)</option>
        </select>
      </div>
      <div class="field">
        <label>Honourific Abbreviation Dots (Mr. / Dr. / St.)</label>
        <select id="set-honorific-dots">
          <option value="us" ${(state.settings.styleHonorificDots || 'us') === 'us' ? 'selected' : ''}>US / Motley — With Period (Mr., Mrs., Dr., St.)</option>
          <option value="uk" ${state.settings.styleHonorificDots === 'uk' ? 'selected' : ''}>Strict UK — Omit Period (Mr, Mrs, Dr, St)</option>
          <option value="either" ${state.settings.styleHonorificDots === 'either' ? 'selected' : ''}>Allow Both</option>
        </select>
      </div>
      <div class="field">
        <label>Clock Time Separator (6:30 pm vs 6.30pm)</label>
        <select id="set-time-fmt">
          <option value="us-colon" ${(state.settings.styleTimeFormat || 'us-colon') === 'us-colon' ? 'selected' : ''}>US / Motley — Colon (6:30 pm)</option>
          <option value="uk-dot" ${state.settings.styleTimeFormat === 'uk-dot' ? 'selected' : ''}>Strict UK — Dot (6.30pm)</option>
          <option value="either" ${state.settings.styleTimeFormat === 'either' ? 'selected' : ''}>Allow Both</option>
        </select>
      </div>
      <div class="field">
        <label>Latin Abbreviations (i.e. / e.g.) Comma</label>
        <select id="set-ieeg-comma">
          <option value="either" ${(state.settings.styleIeEgComma || 'either') === 'either' ? 'selected' : ''}>Allow Both (e.g. an apple / e.g., an apple)</option>
          <option value="uk" ${state.settings.styleIeEgComma === 'uk' ? 'selected' : ''}>UK — No Comma (e.g. an apple)</option>
          <option value="us" ${state.settings.styleIeEgComma === 'us' ? 'selected' : ''}>US — Trailing Comma (e.g., an apple)</option>
        </select>
      </div>
      <div class="field">
        <label>Default Language Wrap Tag (<code>Ctrl+Alt+L</code>)</label>
        <select id="set-default-wrap-lang">
          ${[
            ['eo', 'Esperanto (eo)'], ['it', 'Italian (it)'], ['fr', 'French (fr)'], ['de', 'German (de)'],
            ['pt-PT', 'Portuguese EU (pt-PT)'], ['pt-BR', 'Portuguese BR (pt-BR)'],
            ['es-ES', 'Spanish Castilian (es-ES)'], ['es-419', 'Spanish LatAm (es-419)'],
            ['el', 'Monotonic Greek (el / ell)'], ['grc', 'Koine Greek (grc)'], ['la', 'Latin (la / lat)'], ['en-GB', 'English UK (en-GB)'], ['en-US', 'English US (en-US)'],
          ].map(([v, lbl]) => `<option value="${v}" ${(state.settings.defaultWrapLang || 'eo') === v ? 'selected' : ''}>${lbl}</option>`).join('')}
        </select>
      </div>
      <label class="check-row"><input type="checkbox" id="set-auto-wrap-lang" ${(state.settings.autoDetectWrapLang || 'on') !== 'off' ? 'checked' : ''}/> Auto-detect language on <code>Ctrl+Alt+L</code> wrap</label>
      <label class="check-row"><input type="checkbox" id="set-ellipsis-space" ${state.settings.styleSpaceBeforeEllipsis === 'on' ? 'checked' : ''}/> Require space before ellipsis ( …)</label>
      <div style="display:flex;gap:6px;margin-top:6px">
        <button class="btn" style="flex:1" id="set-run-lint">Lint Active</button>
        <button class="btn btn-primary" style="flex:1" id="set-run-fix">Auto-Fix</button>
      </div>
    </div>
    <div class="side-section">
      <h4>Workflow Mode</h4>
      <div class="field">
        <label>AI Assistance Mode</label>
        <select id="set-ai-mode">
          <option value="off" ${aiMode === 'off' ? 'selected' : ''}>AI-Less / Offline Mode (Default)</option>
          <option value="agentic" ${aiMode === 'agentic' ? 'selected' : ''}>Agentic-Friendly Hooks Enabled</option>
        </select>
      </div>
      <p class="mini-card-sub">Ebookbuild Studio is designed to run 100% offline with zero AI required, while keeping clean JSON/SQLite structures for future agentic workflows.</p>
    </div>
    <div class="side-section">
      <h4>SQLite Database &amp; Portable Backup</h4>
      <div class="mini-card-sub" style="margin-bottom:4px">Mode: <strong>${state.appInfo?.portableMode ? 'Portable (Beside .exe)' : 'Standard User Profile'}</strong></div>
      <div class="mini-card-sub" style="word-break:break-all;margin-bottom:8px">${escapeHTML(state.appInfo?.dbPath || 'Not connected')}</div>
      <div style="display:flex;flex-direction:column;gap:6px">
        <button class="btn btn-primary btn-block" id="set-db-explore">🔍 Explore Studio SQLite DB (Read-Only)</button>
        <button class="btn btn-block" id="set-db-backup">💾 Backup Studio DB (Clean Snapshot)…</button>
        <button class="btn btn-block" id="set-db-merge">🔀 Smart Merge Portable Backup…</button>
        <button class="btn btn-block" id="set-db-restore">♻ Restore Full Backup (Replace)…</button>
        <button class="btn btn-block" id="set-db-portable">🧳 Enable Portable Mode (Beside .exe)</button>
        <button class="btn btn-block" id="set-db-reveal">📂 Reveal studio.db in Explorer</button>
      </div>
    </div>
  `;
  $('set-db-explore')?.addEventListener('click', openStudioDB);
  $('set-db-backup')?.addEventListener('click', async () => {
    try {
      const sum = await api.backupStudioDBDialog();
      if (sum) toast(`${sum.message} · SHA256 ${sum.sha256.slice(0, 12)}…`);
    } catch (err) { toast(`Backup failed: ${err}`); }
  });
  $('set-db-merge')?.addEventListener('click', async () => {
    try {
      const sum = await api.restoreStudioDBDialog(true);
      if (sum) toast(sum.message);
    } catch (err) { toast(`Smart merge failed: ${err}`); }
  });
  $('set-db-restore')?.addEventListener('click', async () => {
    if (!window.confirm('Replace your active studio.db with the selected backup? (A timestamped safety backup of your current DB will be saved automatically first.)')) return;
    try {
      const sum = await api.restoreStudioDBDialog(false);
      if (sum) toast(sum.message);
    } catch (err) { toast(`Restore failed: ${err}`); }
  });
  $('set-db-portable')?.addEventListener('click', async () => {
    try {
      const sum = await api.enablePortableMode();
      if (sum) toast(sum.message);
    } catch (err) { toast(`Portable mode failed: ${err}`); }
  });
  $('set-db-reveal')?.addEventListener('click', () => api.revealStudioDB().catch((e) => toast(String(e))));
  $('set-theme').addEventListener('change', async (e) => {
    await setTheme(e.target.value);
  });
  $('set-toolbar-mode').addEventListener('change', async (e) => {
    await setToolbarMode(e.target.value);
  });
  const syncBrightnessUI = (u, e, p, persist = true) => {
    applyBrightnessSettings(u, e, p, persist);
    if ($('set-bright-u')) $('set-bright-u').value = String(state.brightnessUniversal);
    if ($('set-bright-e')) $('set-bright-e').value = String(state.brightnessEditor);
    if ($('set-bright-p')) $('set-bright-p').value = String(state.brightnessPreview);
    if ($('set-bright-u-val')) $('set-bright-u-val').textContent = `${state.brightnessUniversal}%`;
    if ($('set-bright-e-val')) $('set-bright-e-val').textContent = `${state.brightnessEditor}%`;
    if ($('set-bright-p-val')) $('set-bright-p-val').textContent = `${state.brightnessPreview}%`;
  };
  $('set-bright-u')?.addEventListener('input', (ev) => {
    syncBrightnessUI(Number(ev.target.value), state.brightnessEditor ?? 100, state.brightnessPreview ?? 100, true);
  });
  $('set-bright-e')?.addEventListener('input', (ev) => {
    syncBrightnessUI(state.brightnessUniversal ?? 100, Number(ev.target.value), state.brightnessPreview ?? 100, true);
  });
  $('set-bright-p')?.addEventListener('input', (ev) => {
    syncBrightnessUI(state.brightnessUniversal ?? 100, state.brightnessEditor ?? 100, Number(ev.target.value), true);
  });
  $('set-bright-reset')?.addEventListener('click', () => {
    syncBrightnessUI(100, 100, 100, true);
    toast('Brightness reset to 100% across Window, Editor & Previewers');
  });
  body.querySelectorAll('[data-bright-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const [u, e, p] = (btn.dataset.brightPreset || '100,100,100').split(',').map(Number);
      syncBrightnessUI(u, e, p, true);
    });
  });
  $('btn-open-font-studio')?.addEventListener('click', openFontStudioTab);
  $('btn-register-openwith')?.addEventListener('click', async () => {
    try {
      const msg = await api.registerWindowsOpenWith();
      toast(msg || 'Registered Ebookbuild Studio for .txt / .epub / .xhtml!');
    } catch (err) {
      toast(`Open-With registration failed: ${err}`);
    }
  });
  $('set-indent-style')?.addEventListener('change', (e) => applyIndentSettings(e.target.value, state.indentSize, state.renderWhitespace, true));
  $('set-indent-size')?.addEventListener('change', (e) => applyIndentSettings(state.indentStyle, Number(e.target.value), state.renderWhitespace, true));
  $('set-wrap-indent')?.addEventListener('change', (e) => {
    applyWrapIndentMode(e.target.value, true);
    toast(`Editor wrap indent set to ${e.target.value === 'hanging' ? 'Hanging Indent' : 'Standard Indent'}`);
  });
  $('set-render-ws')?.addEventListener('change', (e) => applyIndentSettings(state.indentStyle, state.indentSize, e.target.value, true));
  $('set-indent-guides')?.addEventListener('change', (e) => applyIndentSettings(state.indentStyle, state.indentSize, state.renderWhitespace, true, e.target.checked, state.showWhitespaceInTags));
  $('set-ws-in-tags')?.addEventListener('change', (e) => applyIndentSettings(state.indentStyle, state.indentSize, state.renderWhitespace, true, state.showIndentGuides, e.target.checked));
  $('set-inline-styles')?.addEventListener('change', (e) => applyInlineStyleSetting(e.target.checked, true));
  $('set-editor-dict')?.addEventListener('change', (e) => applyEditorDictOverlaySetting(e.target.checked, true));
  $('set-sticky-scroll')?.addEventListener('change', (e) => applyStickyScrollSetting(e.target.checked, true));
  $('set-truncate-tabs')?.addEventListener('change', (e) => {
    const slider = $('set-tab-max-w');
    if (slider) slider.disabled = !e.target.checked;
    applyTabTruncationSettings(e.target.checked, state.tabMaxWidth, true);
  });
  $('set-tab-max-w')?.addEventListener('input', (e) => {
    const px = Number(e.target.value) || 168;
    const lbl = $('set-tab-max-w-val');
    if (lbl) lbl.textContent = `${px}px`;
    applyTabTruncationSettings(state.truncateTabs, px, true);
  });
  $('set-proof-en')?.addEventListener('change', (e) => applyProofingSettings({ enabled: e.target.checked }, true));
  $('set-proof-lang')?.addEventListener('change', (e) => applyProofingSettings({ lang: e.target.value }, true));
  $('set-proof-red')?.addEventListener('change', (e) => applyProofingSettings({ red: e.target.checked }, true));
  $('set-proof-green')?.addEventListener('change', (e) => applyProofingSettings({ green: e.target.checked }, true));
  $('set-proof-blue')?.addEventListener('change', (e) => applyProofingSettings({ blue: e.target.checked }, true));
  $('set-proof-purple')?.addEventListener('change', (e) => applyProofingSettings({ purple: e.target.checked }, true));
  $('set-proof-yellow')?.addEventListener('change', (e) => applyProofingSettings({ yellow: e.target.checked }, true));
  $('set-proof-review')?.addEventListener('click', triggerProofingReviewModal);
  $('set-quote-mode')?.addEventListener('change', async (e) => {
    state.settings.styleQuoteMode = e.target.value;
    await api.setSetting('styleQuoteMode', e.target.value).catch(() => {});
  });
  const bindModularStyle = (id, key) => {
    $(id)?.addEventListener('change', async (e) => {
      state.settings[key] = e.target.value;
      await api.setSetting(key, e.target.value).catch(() => {});
      const t = getActiveTab();
      if (t && isProofableTab(t)) runProofingForTab(t);
    });
  };
  bindModularStyle('set-dash-mode', 'styleDashMode');
  bindModularStyle('set-honorific-dots', 'styleHonorificDots');
  bindModularStyle('set-time-fmt', 'styleTimeFormat');
  bindModularStyle('set-ieeg-comma', 'styleIeEgComma');
  $('set-default-wrap-lang')?.addEventListener('change', async (e) => {
    state.settings.defaultWrapLang = e.target.value;
    await api.setSetting('defaultWrapLang', e.target.value).catch(() => {});
    toast(`Default Ctrl+Alt+L wrap language set to ${e.target.value}`);
  });
  $('set-auto-wrap-lang')?.addEventListener('change', async (e) => {
    state.settings.autoDetectWrapLang = e.target.checked ? 'on' : 'off';
    await api.setSetting('autoDetectWrapLang', state.settings.autoDetectWrapLang).catch(() => {});
  });
  $('set-ellipsis-space')?.addEventListener('change', async (e) => {
    state.settings.styleSpaceBeforeEllipsis = e.target.checked ? 'on' : 'off';
    await api.setSetting('styleSpaceBeforeEllipsis', state.settings.styleSpaceBeforeEllipsis).catch(() => {});
  });
  $('set-run-lint')?.addEventListener('click', runTypographyLint);
  $('set-run-fix')?.addEventListener('click', runTypographyFix);
  $('set-ai-mode').addEventListener('change', async (e) => {
    const val = e.target.value;
    state.settings.aiMode = val;
    await api.setSetting('aiMode', val);
    updateStatusBar();
  });
}

// --- Early Pre-Flight (Separate Rulelist) & Transparent Line/Col Diagnostics ---
function isPreflightableTab(tab) {
  if (!tab || tab.isBinary || (tab.kind && tab.kind !== 'file')) return false;
  const ext = (tab.ext || '').toLowerCase();
  const base = (tab.name || '').toLowerCase();
  return ['.xhtml', '.html', '.htm', '.xml', '.opf', '.ncx', '.svg', '.css', '.json', '.jsonc'].includes(ext) || base === 'metadata.json';
}

function normalizeRelPath(p) {
  return String(p || '').replace(/\\/g, '/').replace(/^\.\//, '');
}

function getTabDiagnostics(tab) {
  if (!tab || !tab.path) return [];
  const norm = normalizeRelPath(tab.path);
  return (state.diagnostics || []).filter((d) => normalizeRelPath(d.file) === norm);
}

function scheduleLivePreflight(tab, delay = 380) {
  if (state.preflightTimer) clearTimeout(state.preflightTimer);
  const pathSnap = tab.path;
  state.preflightTimer = setTimeout(() => {
    const cur = getActiveTab();
    if (!cur || cur.path !== pathSnap || !isPreflightableTab(cur)) return;
    runLivePreflightForTab(cur);
  }, delay);
}

async function runLivePreflightForTab(tab) {
  if (!tab || !isPreflightableTab(tab)) return;
  try {
    const ext = (tab.ext || '').toLowerCase();
    const norm = normalizeRelPath(tab.path);
    const jsonDiags = [];
    if (ext === '.json' || ext === '.jsonc') {
      const lines = String(tab.content || '').replace(/\r\n/g, '\n').split('\n');
      const errs = lintJSONWithLines(tab.content || '', ext === '.jsonc');
      for (const e of errs) {
        jsonDiags.push({
          file: tab.path,
          line: e.line,
          column: e.col,
          endColumn: e.col + 1,
          severity: 'error',
          code: 'JSON-SYNTAX',
          message: e.message,
          snippet: lines[Math.max(0, e.line - 1)] || '',
          hint: 'Check for a missing comma between key/value pairs or between "}" and "{" in arrays.',
          source: 'preflight',
        });
      }
    }
    const backendFresh = (ext === '.json' && (tab.name || '').toLowerCase() !== 'metadata.json') || ext === '.jsonc'
      ? []
      : (await api.preflightBuffer(tab.path, tab.content || '').catch(() => [])) || [];
    // Deduplicate when both client structural JSON linter and Go metadata parser report the same line
    const fresh = [...jsonDiags];
    for (const d of backendFresh) {
      if (jsonDiags.length && d.code === 'META-001') continue;
      fresh.push(d);
    }
    const others = (state.diagnostics || []).filter((d) => !(normalizeRelPath(d.file) === norm && (d.source === 'preflight' || !d.source)));
    state.diagnostics = [...fresh, ...others];
    renderProblems();
    renderPreflightStrip();
    if (state.mapVisible) refreshMapPanelFromEditor(false);
    updateActiveLineAndGutter();
  } catch (_) {}
}

function formatSnippetWithColumn(d) {
  const raw = String(d.snippet || '');
  if (!raw) return '';
  const col = Math.max(1, Number(d.column) || 1);
  const endCol = Number(d.endColumn) > col ? Number(d.endColumn) : col + 1;
  const startIdx = Math.min(raw.length, col - 1);
  const endIdx = Math.min(raw.length, Math.max(startIdx + 1, endCol - 1));
  const before = raw.slice(0, startIdx);
  const hit = raw.slice(startIdx, endIdx) || ' ';
  const after = raw.slice(endIdx);
  return `${escapeHTML(before)}<span class="diag-snippet-mark ${escapeHTML(d.severity || 'error')}">${escapeHTML(hit)}</span>${escapeHTML(after)}`;
}

function renderPreflightStrip() {
  const strip = $('preflight-strip');
  if (!strip) return;
  const tab = getActiveTab();
  if (!tab || !isPreflightableTab(tab)) {
    strip.classList.add('hidden');
    return;
  }
  const list = getTabDiagnostics(tab);
  if (!list.length) {
    strip.classList.add('hidden');
    return;
  }
  let errs = 0, warns = 0, infos = 0;
  for (const d of list) {
    if (d.severity === 'error') errs++;
    else if (d.severity === 'warning') warns++;
    else infos++;
  }
  if (state.activeDiagIdx >= list.length || state.activeDiagIdx < 0) state.activeDiagIdx = 0;
  const cur = list[state.activeDiagIdx] || list[0];
  const worst = errs > 0 ? 'sev-error' : (warns > 0 ? 'sev-warning' : 'sev-info');
  strip.className = `preflight-strip ${worst}`;
  const loc = cur.line ? `Ln ${cur.line}${cur.column ? ', Col ' + cur.column : ''}` : 'File';
  const ecTag = cur.epubcheckCode ? ` → ${cur.epubcheckCode}` : '';
  strip.innerHTML = `
    <span class="preflight-strip-counts">
      ${errs ? `<span style="color:var(--error)">● ${errs} Err</span>` : ''}
      ${warns ? `<span style="color:var(--warning)">▲ ${warns} Warn</span>` : ''}
      ${infos ? `<span style="color:#4fa3ff">ℹ ${infos} Info</span>` : ''}
    </span>
    <span class="preflight-strip-msg" id="pf-strip-jump" title="${escapeHTML((cur.hint ? cur.message + ' — Hint: ' + cur.hint : cur.message))}">
      <strong>${escapeHTML(loc)}</strong> · <code>${escapeHTML(cur.code)}${escapeHTML(ecTag)}</code> — ${escapeHTML(cur.message)}
    </span>
    <span class="preflight-strip-actions">
      <button class="small-btn" id="pf-prev" title="Previous Problem (Shift+F8)">↑</button>
      <button class="small-btn" id="pf-next" title="Next Problem (F8)">↓</button>
      <button class="small-btn" id="pf-show-panel" title="Open Problems Panel">Problems</button>
      <button class="small-btn" id="pf-open-rules" title="Configure Separate Pre-Flight Rulelist">⚙ Rules</button>
    </span>
  `;
  $('pf-strip-jump')?.addEventListener('click', () => {
    openFile(tab.path, cur.line || 1, cur.column || 1, cur.endColumn || 0);
  });
  $('pf-prev')?.addEventListener('click', () => jumpDiagnostic(-1));
  $('pf-next')?.addEventListener('click', () => jumpDiagnostic(1));
  $('pf-show-panel')?.addEventListener('click', () => selectPanelTab('problems'));
  $('pf-open-rules')?.addEventListener('click', () => showPreflightRulelistModal());
}

function jumpDiagnostic(dir = 1) {
  const tab = getActiveTab();
  let list = tab && isPreflightableTab(tab) ? getTabDiagnostics(tab) : [];
  if (!list.length) list = state.diagnostics || [];
  if (!list.length) {
    toast('No Pre-Flight or validation problems to jump to');
    return;
  }
  state.activeDiagIdx = (state.activeDiagIdx + dir + list.length) % list.length;
  const d = list[state.activeDiagIdx];
  if (d.file) {
    openFile(d.file, d.line || 1, d.column || 1, d.endColumn || 0);
  }
  renderPreflightStrip();
  if (state.mapVisible) refreshMapPanelFromEditor(false);
  const loc = d.line ? `Ln ${d.line}${d.column ? ', Col ' + d.column : ''}` : d.file;
  toast(`[${(d.severity || 'info').toUpperCase()}] ${loc} (${d.code}): ${d.message}`);
}

async function showPreflightRulelistModal() {
  let rules = [];
  try {
    rules = await api.getPreflightRules();
  } catch (err) {
    toast(`Cannot load Pre-Flight Rulelist: ${err}`);
    return;
  }
  const categories = ['All', ...Array.from(new Set(rules.map((r) => r.category)))];
  let filterCat = 'All';
  let filterSev = 'all';
  let searchQ = '';

  const renderModal = () => {
    const enabledCount = rules.filter((r) => r.enabled).length;
    const filtered = rules.filter((r) => {
      if (filterCat !== 'All' && r.category !== filterCat) return false;
      if (filterSev !== 'all' && r.severity !== filterSev) return false;
      if (searchQ) {
        const hay = `${r.id} ${r.epubcheckEquiv} ${r.category} ${r.title} ${r.description}`.toLowerCase();
        if (!hay.includes(searchQ.toLowerCase())) return false;
      }
      return true;
    });

    openModal(`
      <div style="width:min(780px, 92vw)">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:8px">
          <div>
            <h3 style="margin:0">⚙ Separate Pre-Flight Rulelist (${enabledCount}/${rules.length} Active)</h3>
            <div class="mini-card-sub">Runs live while editing, on save, and before EPUBCheck — separate from the built-in OCF/OPF validator.</div>
          </div>
          <button class="btn" id="rl-close">Close</button>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px">
          <input type="text" id="rl-search" value="${escapeHTML(searchQ)}" placeholder="Filter rules by ID, EPUBCheck code (RSC-005), or keyword…" style="flex:1;min-width:180px" />
          <select id="rl-cat">${categories.map((c) => `<option value="${escapeHTML(c)}" ${c === filterCat ? 'selected' : ''}>${escapeHTML(c)}</option>`).join('')}</select>
          <select id="rl-sev">
            <option value="all" ${filterSev === 'all' ? 'selected' : ''}>All Severities</option>
            <option value="error" ${filterSev === 'error' ? 'selected' : ''}>Errors</option>
            <option value="warning" ${filterSev === 'warning' ? 'selected' : ''}>Warnings</option>
            <option value="info" ${filterSev === 'info' ? 'selected' : ''}>Info</option>
          </select>
        </div>
        <div style="max-height:52vh;overflow-y:auto;border:1px solid var(--border);border-radius:4px">
          ${filtered.map((r) => `
            <div class="rulelist-row ${r.enabled ? '' : 'disabled'}">
              <input type="checkbox" data-rl-toggle="${escapeHTML(r.id)}" ${r.enabled ? 'checked' : ''} title="Enable / disable rule" />
              <div>
                <div style="font-family:monospace;font-weight:700">${escapeHTML(r.id)}</div>
                <div class="diag-ec-tag" style="display:inline-block;margin-top:2px" title="Prevents EPUBCheck code ${escapeHTML(r.epubcheckEquiv)}">→ ${escapeHTML(r.epubcheckEquiv)}</div>
              </div>
              <div>
                <div style="font-weight:600">${escapeHTML(r.title)} <span class="mini-card-sub">· ${escapeHTML(r.category)}</span></div>
                <div class="mini-card-sub" style="margin-top:2px">${escapeHTML(r.description)}</div>
              </div>
              <select data-rl-sev="${escapeHTML(r.id)}" title="Effective severity">
                <option value="error" ${r.severity === 'error' ? 'selected' : ''}>Error</option>
                <option value="warning" ${r.severity === 'warning' ? 'selected' : ''}>Warning</option>
                <option value="info" ${r.severity === 'info' ? 'selected' : ''}>Info</option>
              </select>
            </div>
          `).join('') || '<div class="empty-state" style="padding:20px">No matching rules.</div>'}
        </div>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:10px;flex-wrap:wrap">
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <button class="btn" id="rl-reset" title="Restore all 26 rules to default severities">Reset Defaults</button>
            ${state.project ? '<button class="btn" id="rl-export" title="Write preflight-rules.json into this book project folder">Export preflight-rules.json</button>' : ''}
          </div>
          <div style="display:flex;gap:6px">
            <button class="btn btn-primary" id="rl-save">Save &amp; Re-Run Pre-Flight</button>
          </div>
        </div>
      </div>
    `);

    $('rl-close')?.addEventListener('click', closeModal);
    $('rl-search')?.addEventListener('input', (e) => { searchQ = e.target.value; renderModal(); $('rl-search')?.focus(); });
    $('rl-cat')?.addEventListener('change', (e) => { filterCat = e.target.value; renderModal(); });
    $('rl-sev')?.addEventListener('change', (e) => { filterSev = e.target.value; renderModal(); });
    document.querySelectorAll('[data-rl-toggle]').forEach((cb) => {
      cb.addEventListener('change', () => {
        const rule = rules.find((x) => x.id === cb.dataset.rlToggle);
        if (rule) rule.enabled = cb.checked;
        cb.closest('.rulelist-row')?.classList.toggle('disabled', !cb.checked);
      });
    });
    document.querySelectorAll('[data-rl-sev]').forEach((sel) => {
      sel.addEventListener('change', () => {
        const rule = rules.find((x) => x.id === sel.dataset.rlSev);
        if (rule) rule.severity = sel.value;
      });
    });
    $('rl-reset')?.addEventListener('click', async () => {
      rules = await api.resetPreflightRuleConfig();
      toast('Pre-Flight Rulelist restored to defaults');
      renderModal();
    });
    $('rl-export')?.addEventListener('click', async () => {
      try {
        const cfg = {
          disabledRules: rules.filter((r) => !r.enabled).map((r) => r.id),
          severityOverrides: Object.fromEntries(rules.filter((r) => r.severity !== r.defaultSeverity).map((r) => [r.id, r.severity])),
        };
        await api.savePreflightRuleConfig(cfg);
        const fn = await api.exportProjectRulelist();
        toast(`Saved per-project rulelist to ${fn}`);
        appendLog(`Exported separate Pre-Flight rulelist to ${fn}`, 'ok');
      } catch (err) {
        toast(`Export failed: ${err}`);
      }
    });
    $('rl-save')?.addEventListener('click', async () => {
      const cfg = {
        disabledRules: rules.filter((r) => !r.enabled).map((r) => r.id),
        severityOverrides: Object.fromEntries(rules.filter((r) => r.severity !== r.defaultSeverity).map((r) => [r.id, r.severity])),
      };
      try {
        await api.savePreflightRuleConfig(cfg);
        closeModal();
        if (state.project) {
          await handleValidate();
        } else {
          const t = getActiveTab();
          if (t && isPreflightableTab(t)) await runLivePreflightForTab(t);
        }
        toast('Saved Pre-Flight Rulelist & re-checked project');
      } catch (err) {
        toast(`Save failed: ${err}`);
      }
    });
  };
  renderModal();
}

async function handleRunEPUBCheck() {
  let targetPath = state.lastBuild?.outputPath || '';
  if (!targetPath) {
    if (!state.project) {
      toast('Open a book project and build an EPUB first');
      return;
    }
    toast('Building EPUB before running EPUBCheck…');
    await handleBuildEPUB();
    targetPath = state.lastBuild?.outputPath || '';
    if (!targetPath) return;
  }
  try {
    appendLog(`Running EPUBCheck on ${targetPath}…`);
    const res = await api.runEPUBCheck(targetPath);
    state.diagnostics = res.diagnostics || [];
    renderProblems();
    renderPreflightStrip();
  if (state.mapVisible) refreshMapPanelFromEditor(false);
    updateActiveLineAndGutter();
    selectPanelTab('problems');
    if (res.available) {
      appendLog(`W3C EPUBCheck (${res.command}) finished: ${state.diagnostics.length} item(s).`, 'ok');
      toast(`EPUBCheck complete: ${state.diagnostics.length} item(s)`);
    } else {
      appendLog('W3C EPUBCheck CLI/JAR not found — ran native Go EPUB validator.', 'dim');
      toast('Ran native Go EPUB validator (EPUBCheck CLI not installed)');
    }
  } catch (err) {
    toast(`EPUBCheck failed: ${err}`);
  }
}

// --- Bottom Panel (Problems & ARC Checksums) ---
function renderProblems() {
  const el = $('panel-problems');
  const diags = state.diagnostics || [];
  $('problems-badge').textContent = diags.length;

  let errs = 0, warns = 0, infos = 0;
  for (const d of diags) {
    if (d.severity === 'error') errs++;
    else if (d.severity === 'warning') warns++;
    else infos++;
  }
  $('status-problems').textContent = `${errs} Errors · ${warns} Warnings · ${infos} Info`;

  const f = state.diagFilter || 'all';
  const visible = f === 'all' ? diags : diags.filter((d) => (d.severity || 'info') === f);

  el.innerHTML = `
    <div class="diag-toolbar">
      <button class="diag-filter-btn ${f === 'all' ? 'active' : ''}" data-df="all">All (${diags.length})</button>
      <button class="diag-filter-btn f-err ${f === 'error' ? 'active' : ''}" data-df="error">Errors (${errs})</button>
      <button class="diag-filter-btn f-warn ${f === 'warning' ? 'active' : ''}" data-df="warning">Warnings (${warns})</button>
      <button class="diag-filter-btn f-info ${f === 'info' ? 'active' : ''}" data-df="info">Info (${infos})</button>
      <div style="margin-left:auto;display:flex;gap:5px;flex-wrap:wrap">
        <button class="small-btn" id="diag-run-preflight" title="Run full project Early Pre-Flight (Separate Rulelist)">⚡ Pre-Flight</button>
        <button class="small-btn" id="diag-open-rulelist" title="Manage Separate Pre-Flight Rulelist (Enable/Disable &amp; Severity)">⚙ Rulelist</button>
        <button class="small-btn" id="diag-run-epubcheck" title="Run W3C EPUBCheck (or native Go EPUB validator)">✓ Run EPUBCheck</button>
      </div>
    </div>
    <div id="diag-list-body"></div>
  `;

  el.querySelectorAll('[data-df]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.diagFilter = btn.dataset.df;
      renderProblems();
    });
  });
  $('diag-run-preflight')?.addEventListener('click', () => handleValidate());
  $('diag-open-rulelist')?.addEventListener('click', () => showPreflightRulelistModal());
  $('diag-run-epubcheck')?.addEventListener('click', () => handleRunEPUBCheck());

  const listEl = $('diag-list-body');
  if (!visible.length) {
    listEl.innerHTML = diags.length
      ? `<div class="log-line log-dim" style="padding:10px">No ${escapeHTML(f)} items — switch filter to view all ${diags.length} diagnostic(s).</div>`
      : '<div class="log-line log-ok" style="padding:10px">✓ Pre-Flight clean: 0 Errors, 0 Warnings, 0 Info.</div>';
    return;
  }

  for (const d of visible) {
    const row = document.createElement('div');
    row.className = 'diag-row';
    const locParts = [];
    if (d.file) locParts.push(d.file);
    if (d.line) locParts.push(`Ln ${d.line}${d.column ? ', Col ' + d.column : ''}`);
    const locLabel = locParts.join(' · ') || 'Project';
    const ecTag = d.epubcheckCode && d.epubcheckCode !== d.code
      ? `<span class="diag-ec-tag" title="Prevents EPUBCheck ${escapeHTML(d.epubcheckCode)}">→ ${escapeHTML(d.epubcheckCode)}</span>`
      : '';
    const srcTag = d.source === 'epubcheck'
      ? '<span class="diag-ec-tag">EPUBCheck</span>'
      : (d.source === 'preflight' ? '<span class="diag-ec-tag">Pre-Flight</span>' : '');
    const snippetHTML = d.snippet ? `<div class="diag-snippet">${formatSnippetWithColumn(d)}</div>` : '';
    const hintHTML = d.hint ? `<div class="diag-hint">Tip: ${escapeHTML(d.hint)}</div>` : '';
    row.innerHTML = `
      <div class="diag-row-top">
        <span class="diag-sev ${escapeHTML(d.severity || 'info')}">${escapeHTML(d.severity || 'info')}</span>
        <strong>${escapeHTML(d.code)}</strong>
        ${ecTag}${srcTag}
        <span>${escapeHTML(d.message)}</span>
        <span class="diag-loc-pill" title="Click to jump directly to exact line and column">${escapeHTML(locLabel)}</span>
      </div>
      ${(snippetHTML || hintHTML) ? `<div class="diag-row-sub">${snippetHTML}${hintHTML}</div>` : ''}
    `;
    row.addEventListener('click', () => {
      if (d.file) openFile(d.file, d.line || 1, d.column || 1, d.endColumn || 0);
    });
    listEl.appendChild(row);
  }
}

function renderChecksums() {
  const el = $('panel-checksums');
  const b = state.lastBuild;
  if (!b) {
    el.innerHTML = '<div class="log-line log-dim">Build an EPUB to generate MD5, SHA-256, and SHA-512 ARC checksums.</div>';
    return;
  }
  el.innerHTML = `
    <div class="log-line log-ok">Output: ${escapeHTML(b.fileName)} (${formatFileSize(b.sizeBytes)}, EPUB ${escapeHTML(b.epubVersion)})</div>
    <div class="log-line">MD5:     ${escapeHTML(b.md5 || 'disabled')}</div>
    <div class="log-line">SHA-256: ${escapeHTML(b.sha256 || 'disabled')}</div>
    <div class="log-line">SHA-512: ${escapeHTML(b.sha512 || 'disabled')}</div>
  `;
}

function selectPanelTab(tabName) {
  state.activePanelTab = tabName;
  state.panelVisible = true;
  $('bottom-panel').classList.remove('hidden');
  $('panel-resizer').classList.remove('hidden');
  document.querySelectorAll('.panel-tab').forEach((b) => b.classList.toggle('active', b.dataset.panel === tabName));
  $('panel-output').classList.toggle('hidden', tabName !== 'output');
  $('panel-problems').classList.toggle('hidden', tabName !== 'problems');
  $('panel-checksums').classList.toggle('hidden', tabName !== 'checksums');
  const shellEl = $('panel-shell');
  if (shellEl) {
    shellEl.classList.toggle('hidden', tabName !== 'shell');
    if (tabName === 'shell') {
      if (!studioShellController) {
        studioShellController = createStudioShell(shellEl, {
          runCommand: (cwd, cmdLine) => api.runShellCommand(cwd, cmdLine),
          getDefaultCwd: () => state.project?.path || '',
        });
        studioShellController.render();
      } else if (state.project?.path) {
        studioShellController.setCwd(state.project.path);
      }
      setTimeout(() => studioShellController?.focus(), 30);
    }
  }
}

function updateStatusBar() {
  const tab = getActiveTab();
  $('status-project').textContent = state.project ? (state.project.project?.title || state.project.name) : 'Ebookbuild Studio';
  $('status-epub-ver').textContent = state.project?.metadata ? `EPUB ${state.project.metadata.epubVersion || '3.3'}` : 'EPUB 3.3';
  $('status-file-words').textContent = tab ? `${(tab.wordCount || 0).toLocaleString()} words` : '—';
  const langEl = $('status-language');
  if (langEl) {
    langEl.textContent = tab ? detectLanguageLabel(tab.ext) : 'Plain Text';
  }
  const eolEl = $('status-eol');
  if (eolEl) {
    eolEl.textContent = (tab && !tab.isBinary && (!tab.kind || tab.kind === 'file')) ? (tab.eol || detectLineEnding(tab.content)) : 'LF';
  }
  if (state.project?.stats) {
    const s = state.project.stats;
    const trs = s.translations || [];
    const activeRel = tab && (!tab.kind || tab.kind === 'file') ? String(tab.path || '') : '';
    const activeTr = activeRel ? trs.find((t) => activeRel === t.folderPath || activeRel.startsWith(t.folderPath + '/')) : null;
    if (activeTr) {
      $('status-book-stats').textContent = `🌐 ${activeTr.label}: ${(activeTr.totalWords || 0).toLocaleString()} words (~${activeTr.estimatedPages || 0} pp @ ${s.trimWidthIn}×${s.trimHeightIn}")`;
    } else if (trs.length) {
      $('status-book-stats').textContent = trs.map((t) => `${(t.languageCode || t.label).toUpperCase()}: ${(t.totalWords || 0).toLocaleString()}w (~${t.estimatedPages || 0}p)`).join(' · ');
    } else {
      $('status-book-stats').textContent = `Book: ${s.totalWords.toLocaleString()} words (~${s.estimatedPages} pp @ ${s.trimWidthIn}×${s.trimHeightIn}")`;
    }
  } else {
    $('status-book-stats').textContent = 'No project open';
  }
  $('status-ai-mode').textContent = state.settings?.aiMode === 'agentic' ? 'AI: Agentic' : 'AI: Off';
  updateFileLocalePill(tab);
}

// --- Command Handlers ---
async function handleOpenAnyFileDialog() {
  try {
    const filePath = await api.openAnyFileDialog();
    if (!filePath) return;
    await openFile(filePath);
  } catch (err) {
    toast(`Open file failed: ${err}`);
  }
}

async function handleOpenProjectDialog() {
  try {
    const ps = await api.openProjectDialog();
    if (ps) await applyProjectState(ps);
  } catch (err) {
    toast(`Open failed: ${err}`);
  }
}

async function handleOpenSample() {
  try {
    const ps = await api.openSampleProject();
    if (ps) await applyProjectState(ps);
  } catch (err) {
    toast(`Open sample failed: ${err}`);
  }
}

async function handleBuildEPUB() {
  if (!state.project) {
    toast('Open a book project first');
    return;
  }
  // Save any dirty open tab before building
  const active = getActiveTab();
  if (active && active.dirty) await saveActiveTab();

  selectPanelTab('output');
  appendLog('Starting Go EPUB build…');
  try {
    const res = await api.buildEPUB();
    state.lastBuild = res;
    state.diagnostics = res.diagnostics || [];
    for (const line of res.logs || []) appendLog(line);
    state.buildHistory = await api.listBuildHistory();
    renderProblems();
    renderChecksums();
    if (state.activeView === 'build') renderSidebar();
    toast(res.success ? `Built ${res.fileName} cleanly!` : `Built ${res.fileName} with validation issues`);
    if (!res.success) selectPanelTab('problems');
  } catch (err) {
    appendLog(`BUILD FAILED: ${err}`, 'err');
    toast(`Build failed: ${err}`);
  }
}

async function handleValidate() {
  if (!state.project) {
    const tab = getActiveTab();
    if (tab && isPreflightableTab(tab)) {
      await runLivePreflightForTab(tab);
      selectPanelTab('problems');
      return;
    }
    toast('Open a book project or XHTML/CSS file first');
    return;
  }
  try {
    state.diagnostics = await api.runProjectPreflight();
    renderProblems();
    renderPreflightStrip();
  if (state.mapVisible) refreshMapPanelFromEditor(false);
    updateActiveLineAndGutter();
    selectPanelTab('problems');
    const errs = state.diagnostics.filter((d) => d.severity === 'error').length;
    const warns = state.diagnostics.filter((d) => d.severity === 'warning').length;
    const infos = state.diagnostics.length - errs - warns;
    toast(`Pre-Flight complete: ${errs} Error(s) · ${warns} Warning(s) · ${infos} Info`);
  } catch (err) {
    toast(`Pre-Flight error: ${err}`);
  }
}

// --- Modals (New Book, New File, Legacy-Inspired Import Wizard, Legacy-Inspired About) ---
function openModal(html) {
  $('modal-card').innerHTML = html;
  $('modal-backdrop').classList.remove('hidden');
}

function closeModal() {
  $('modal-backdrop').classList.add('hidden');
}

function showNewProjectModal() {
  openModal(`
    <h2>New Book Project</h2>
    <p>Create a standards-compliant EPUB 3.3 starter book with Motley Press CSS and a 5×8" print profile.</p>
    <form id="new-proj-form">
      <div class="field"><label>Book Title</label><input type="text" name="title" required placeholder="The Mark of St. Crispin"/></div>
      <div class="field-row">
        <div class="field"><label>Author</label><input type="text" name="author" required placeholder="Author Name"/></div>
        <div class="field"><label>Publisher</label><input type="text" name="publisher" value="Motley Press"/></div>
      </div>
      <div class="field-row">
        <div class="field">
          <label>Book Language (BCP-47)</label>
          <select name="language">
            <option value="en-GB">English (UK · en-GB)</option>
            <option value="en-US">English (US · en-US)</option>
            <option value="pt-PT">Portuguese — European (pt-PT)</option>
            <option value="pt-BR">Portuguese — Brazilian (pt-BR)</option>
            <option value="pt">Portuguese (pt)</option>
            <option value="eo">Esperanto (eo)</option>
            <option value="fr">French — Français (fr)</option>
            <option value="es-ES">Spanish — Castilian / Spain (es-ES)</option>
            <option value="es-419">Spanish — Latin America (es-419)</option>
            <option value="es">Spanish — Español (es)</option>
            <option value="it">Italian — Italiano (it)</option>
            <option value="de">German — Deutsch (de)</option>
            <option value="nb">Norwegian Bokmål (nb)</option>
            <option value="nn">Norwegian Nynorsk (nn)</option>
            <option value="mt">Maltese (mt)</option>
            <option value="cy">Welsh — Cymraeg (cy)</option>
            <option value="ga">Irish — Gaeilge (ga)</option>
            <option value="gd">Scottish Gaelic (gd / gla)</option>
            <option value="el">Greek — Monotonic (el / ell)</option>
            <option value="grc">Koine / Polytonic Greek (grc)</option>
            <option value="la">Latin — Lingua Latina (la / lat)</option>
          </select>
        </div>
        <div class="field"><label>Folder Name</label><input type="text" name="folderName" required placeholder="my-new-book"/></div>
      </div>
      <div class="field-row">
        <div class="field">
          <label>Print Form Factor</label>
          <select name="formFactor">
            <option value="paperback">Paperback</option>
            <option value="hardback">Hardback</option>
            <option value="spiralbound">Spiralbound</option>
            <option value="chapbook">Stapled Chapbook</option>
          </select>
        </div>
        <div class="field"><label>Trim Width × Height (in)</label>
          <div style="display:flex;gap:6px">
            <input type="number" step="0.1" name="trimW" value="5.0" style="width:50%"/>
            <input type="number" step="0.1" name="trimH" value="8.0" style="width:50%"/>
          </div>
        </div>
      </div>
      <div class="field">
        <label>Parent Folder</label>
        <div style="display:flex;gap:6px">
          <input type="text" id="np-parent" name="parentDir" required placeholder="Choose destination folder…"/>
          <button type="button" class="btn" id="np-browse">Browse…</button>
        </div>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn" id="modal-cancel">Cancel</button>
        <button type="submit" class="btn btn-primary">Create Book</button>
      </div>
    </form>
  `);
  $('modal-cancel').addEventListener('click', closeModal);
  $('np-browse').addEventListener('click', async () => {
    const dir = await api.chooseDirectoryDialog('Choose Parent Folder for New Book');
    if (dir) $('np-parent').value = dir;
  });
  $('new-proj-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    try {
      const ps = await api.createNewProject(
        fd.get('parentDir'), fd.get('folderName'), fd.get('title'),
        fd.get('author'), fd.get('publisher'), fd.get('formFactor'),
        fd.get('trimW'), fd.get('trimH'), fd.get('language') || 'en-GB'
      );
      closeModal();
      await applyProjectState(ps);
      toast('Created new book project!');
    } catch (err) {
      toast(`Create failed: ${err}`);
    }
  });
}

function showNewFileModal(kind = 'xhtml') {
  const container = state.project?.metadata?.containerFolder || 'OEBPS';
  const defaults = {
    xhtml: { path: `${container}/chapter-new.xhtml`, title: 'New XHTML Chapter' },
    md: { path: 'drafts/chapter-new.md', title: 'New Markdown Draft (.md)' },
    svg: { path: `${container}/images/ornament.svg`, title: 'New SVG Graphic (.svg)' },
    script: { path: 'scripts/helper.py', title: 'New Automation Script (Go / JS / Python / Perl / VBA / Batch)' },
  };
  const cfg = defaults[kind] || defaults.xhtml;
  openModal(`
    <h2>${cfg.title}</h2>
    <p>Create a new file inside the open project. Starter templates are applied automatically (with Title-Cased <code>&lt;title&gt;</code> &amp; boilerplate <code>&lt;head&gt;</code> for <code>.xhtml</code> EPUB 3+ and <code>.html</code> EPUB 2.0.1).</p>
    <form id="new-file-form">
      <div class="field"><label>Relative Path</label><input type="text" id="nf-path" name="relPath" required value="${escapeHTML(cfg.path)}"/></div>
      ${kind === 'xhtml' ? `
      <div style="display:flex;flex-wrap:wrap;gap:5px;margin-bottom:10px">
        <button type="button" class="small-btn" data-preset-path="${escapeHTML(`${container}/chapter-new.xhtml`)}">EPUB 3+ (.xhtml)</button>
        <button type="button" class="small-btn" data-preset-path="${escapeHTML(`${container}/chapter-new.html`)}">EPUB 2.0.1 (.html)</button>
      </div>` : ''}
      ${kind === 'script' ? `
      <div style="display:flex;flex-wrap:wrap;gap:5px;margin-bottom:10px">
        ${[
          ['Go (.go)', 'scripts/tool.go'],
          ['V (.v)', 'scripts/ebookbuild.v'],
          ['JS (.js)', 'scripts/helper.js'],
          ['JSON (.json)', 'scripts/config.json'],
          ['Python (.py)', 'scripts/ebook_tool.py'],
          ['Perl (.pl)', 'scripts/clean.pl'],
          ['VBA (.vba)', 'scripts/WordMacro.vba'],
          ['Batch (.cmd)', 'scripts/build.cmd'],
        ].map(([lbl, p]) => `<button type="button" class="small-btn" data-preset-path="${p}">${lbl}</button>`).join('')}
      </div>` : ''}
      <div class="modal-footer">
        <button type="button" class="btn" id="modal-cancel">Cancel</button>
        <button type="submit" class="btn btn-primary">Create File</button>
      </div>
    </form>
  `);
  $('modal-cancel').addEventListener('click', closeModal);
  $('modal-card').querySelectorAll('[data-preset-path]').forEach((b) => {
    b.addEventListener('click', () => { $('nf-path').value = b.dataset.presetPath; });
  });
  $('new-file-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const rel = new FormData(e.target).get('relPath');
    try {
      await api.createFile(rel, '');
      closeModal();
      const ps = await api.refreshProject();
      state.project.tree = ps.tree;
      renderSidebar();
      await openFile(rel);
      toast(`Created ${rel}`);
    } catch (err) {
      toast(`Failed to create file: ${err}`);
    }
  });
}

function showNewFolderModal() {
  const container = state.project?.metadata?.containerFolder || 'OEBPS';
  openModal(`
    <h2>New Folder</h2>
    <p>Create a new directory inside the open project.</p>
    <form id="new-folder-form">
      <div class="field"><label>Relative Folder Path</label><input type="text" id="nd-path" name="relPath" required value="${escapeHTML(container)}/new-folder"/></div>
      <div class="modal-footer">
        <button type="button" class="btn" id="modal-cancel">Cancel</button>
        <button type="submit" class="btn btn-primary">Create Folder</button>
      </div>
    </form>
  `);
  $('modal-cancel').addEventListener('click', closeModal);
  $('nd-path').focus();
  $('nd-path').select();
  $('new-folder-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const rel = new FormData(e.target).get('relPath');
    try {
      await api.createFolder(rel);
      state.expandedDirs.add(rel);
      closeModal();
      const ps = await api.refreshProject();
      state.project.tree = ps.tree;
      renderSidebar();
      toast(`Created folder ${rel}`);
    } catch (err) {
      toast(`Create folder failed: ${err}`);
    }
  });
}

function patchTreePathInPlace(nodes, oldRel, nextRel, isDir) {
  if (!Array.isArray(nodes)) return false;
  const oldPrefix = oldRel + '/';
  const nextName = nextRel.split('/').pop();
  const nextExt = isDir ? '' : ((nextName.match(/(\.[a-z0-9]+)$/i) || ['', ''])[1].toLowerCase());
  const updateDescendantPaths = (children) => {
    for (const c of children || []) {
      if (c.path && c.path.startsWith(oldPrefix)) {
        c.path = nextRel + '/' + c.path.slice(oldPrefix.length);
      }
      if (c.children) updateDescendantPaths(c.children);
    }
  };
  for (const n of nodes) {
    if (n.path === oldRel) {
      n.path = nextRel;
      n.name = nextName;
      if (!isDir) n.ext = nextExt;
      if (isDir && n.children) updateDescendantPaths(n.children);
      return true;
    }
    if (n.children && patchTreePathInPlace(n.children, oldRel, nextRel, isDir)) {
      return true;
    }
  }
  return false;
}

function showRenamePathModal(oldRel, isDir) {
  openModal(`
    <h2>Rename ${isDir ? 'Folder' : 'File'}</h2>
    <p>Enter a new relative path for <code>${escapeHTML(oldRel)}</code>.</p>
    <form id="rename-path-form">
      <div class="field"><label>New Path</label><input type="text" id="rn-path" name="newPath" required value="${escapeHTML(oldRel)}"/></div>
      <div class="modal-footer">
        <button type="button" class="btn" id="modal-cancel">Cancel</button>
        <button type="submit" class="btn btn-primary">Rename</button>
      </div>
    </form>
  `);
  $('modal-cancel').addEventListener('click', closeModal);
  const rnInput = $('rn-path');
  rnInput.focus();
  // Place cursor right AFTER the filename stem (just before .ext) for fast editing!
  const slashIdx = oldRel.lastIndexOf('/');
  const dotIdx = isDir ? -1 : oldRel.lastIndexOf('.');
  const caretPos = dotIdx > slashIdx ? dotIdx : oldRel.length;
  rnInput.setSelectionRange(caretPos, caretPos);

  // Auto-slugify pasted text between folder prefix and file extension:
  // lowercase, spaces removed, and filesystem-illegal characters (: ? / \ * " < > |) stripped!
  rnInput.addEventListener('paste', (ev) => {
    const raw = ev.clipboardData?.getData('text/plain') || '';
    if (!raw) return;
    const val = rnInput.value || '';
    const selStart = rnInput.selectionStart ?? val.length;
    const selEnd = rnInput.selectionEnd ?? val.length;
    const curSlash = val.lastIndexOf('/');
    const curDot = isDir ? -1 : val.lastIndexOf('.');
    const extBoundary = curDot > curSlash ? curDot : val.length;
    // Apply smart slugify when pasting inside the filename stem (between folder/ and .ext)
    if (selStart > curSlash && selEnd <= extBoundary) {
      ev.preventDefault();
      const cleaned = raw
        .toLowerCase()
        .replace(/[\s]+/g, '')
        .replace(/[:?\/\\*"<>|',;!`~@#$%^&()+=[\]{}]/g, '');
      const nextVal = val.slice(0, selStart) + cleaned + val.slice(selEnd);
      rnInput.value = nextVal;
      const nextPos = selStart + cleaned.length;
      rnInput.setSelectionRange(nextPos, nextPos);
    }
  });
  $('rename-path-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const nextRel = String(new FormData(e.target).get('newPath') || '').trim();
    if (!nextRel || nextRel === oldRel) {
      closeModal();
      return;
    }
    try {
      await api.renamePath(oldRel, nextRel);
      closeModal();
      // Immediately patch open tabs, selected path & Explorer tree in 0ms so rename reflects instantly without clicking off!
      const oldPrefix = oldRel + '/';
      for (const tab of state.openTabs) {
        if (tab.path === oldRel) {
          tab.path = nextRel;
          tab.name = nextRel.split('/').pop();
          const m = tab.name.match(/(\.[a-z0-9]+)$/i);
          if (m) tab.ext = m[1].toLowerCase();
          if (state.activeTabPath === oldRel) state.activeTabPath = nextRel;
        } else if (isDir && tab.path.startsWith(oldPrefix)) {
          const updated = nextRel + '/' + tab.path.slice(oldPrefix.length);
          if (state.activeTabPath === tab.path) state.activeTabPath = updated;
          tab.path = updated;
        }
      }
      if (state.explorerSelectedPath === oldRel) state.explorerSelectedPath = nextRel;
      if (state.project?.tree) patchTreePathInPlace(state.project.tree, oldRel, nextRel, isDir);
      renderTabs();
      renderActiveEditor();
      renderSidebar();
      updateStatusBar();
      toast(`✎ Renamed → ${nextRel}`);
      // Sync authoritative tree & word stats in background
      api.refreshProject().then((ps) => {
        if (!state.project || !ps) return;
        state.project.tree = ps.tree;
        state.project.stats = ps.stats;
        renderSidebar();
        updateStatusBar();
      }).catch(() => {});
    } catch (err) {
      toast(`Rename failed: ${err}`);
    }
  });
}

function buildFontStack(family) {
  const cleaned = String(family || '').trim().replace(/^["']+|["']+$/g, '');
  if (!cleaned) return '"Cascadia Mono", Consolas, "Courier New", monospace';
  if (cleaned.includes(',')) return cleaned;
  const generic = ['monospace', 'ui-monospace', 'system-ui'];
  if (generic.includes(cleaned.toLowerCase())) return cleaned;
  return `"${cleaned.replace(/"/g, '')}", "Cascadia Mono", Consolas, "Courier New", monospace`;
}

function applyEditorTypography(family, size, weight, lineHeight, ligatures) {
  const root = document.documentElement.style;
  const stack = buildFontStack(family);
  const fsPx = Number(size) || 13.5;
  const lhNum = Number(lineHeight) || 1.55;
  // Use an exact integer pixel line-height so <textarea>, <pre id="code-highlight">, and <pre id="gutter-nums">
  // never suffer cumulative fractional-pixel vertical drift down long documents!
  const lhPx = Math.max(14, Math.round(fsPx * lhNum));
  root.setProperty('--editor-font-family', stack);
  root.setProperty('--editor-font-size', `${fsPx}px`);
  root.setProperty('--editor-font-weight', String(Number(weight) || 400));
  root.setProperty('--editor-line-height', `${lhPx}px`);
  root.setProperty('--editor-ligatures', ligatures === 'off' ? 'none' : 'normal');
  requestAnimationFrame(() => syncEditorScroll());
}

function applyEditorTypographyFromSettings() {
  applyEditorTypography(
    state.settings.editorFontFamily || 'Cascadia Mono',
    state.settings.editorFontSize || '13.5',
    state.settings.editorFontWeight || '400',
    state.settings.editorLineHeight || '1.55',
    state.settings.editorLigatures || 'on',
  );
}

function isSystemFontAvailable(fontName) {
  if (!fontName) return false;
  try {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const testStr = "Josh's height was 5'7''. mmmmmmmmmmlli 0O1lI";
    ctx.font = '72px monospace';
    const baseMono = ctx.measureText(testStr).width;
    ctx.font = '72px sans-serif';
    const baseSans = ctx.measureText(testStr).width;
    ctx.font = `72px "${fontName}", monospace`;
    const wMono = ctx.measureText(testStr).width;
    ctx.font = `72px "${fontName}", sans-serif`;
    const wSans = ctx.measureText(testStr).width;
    return wMono !== baseMono || wSans !== baseSans;
  } catch (_) {
    return true;
  }
}

function openFontStudioTab() {
  const tabKey = 'studio::font-studio';
  let existing = state.openTabs.find((t) => t.path === tabKey);
  if (!existing) {
    existing = {
      kind: 'font-studio',
      badge: 'FONT',
      path: tabKey,
      name: 'Editor Font Studio',
      ext: '.fontstudio',
      dirty: false,
    };
    state.openTabs.push(existing);
  }
  state.activeTabPath = tabKey;
  renderTabs();
  renderActiveEditor();
  updateStatusBar();
}

function renderFontStudioTab(container, tab) {
  if (!tab.fsState) {
    tab.fsState = {
      family: state.settings.editorFontFamily || 'Cascadia Mono',
      size: parseFloat(state.settings.editorFontSize || '13.5'),
      weight: parseInt(state.settings.editorFontWeight || '400', 10),
      lineHeight: parseFloat(state.settings.editorLineHeight || '1.55'),
      ligatures: (state.settings.editorLigatures || 'on') !== 'off',
    };
  }
  const st = tab.fsState;

  const fontStatusOf = (name) => {
    const clean = String(name || '').replace(/^["']+|["']+$/g, '');
    if (BUNDLED_FONT_NAMES.has(clean.toLowerCase())) {
      return { text: 'Bundled (SIL OFL)', cls: 'clean' };
    }
    if (isSystemFontAvailable(clean)) {
      return { text: 'Installed', cls: 'clean' };
    }
    return { text: 'Fallback', cls: 'muted' };
  };

  container.className = 'special-tab-view reader-shell';
  container.innerHTML = `
    <div class="reader-toolbar">
      <div class="reader-tb-group">
        <span class="reader-book-title">Editor Font Studio (Monospace Only)</span>
        <span class="reader-book-sub">Live code editor typography, prime/quote legibility &amp; custom monospace families</span>
      </div>
      <div class="reader-tb-group">
        <button type="button" class="small-btn" id="fst-reset">Reset to Cascadia Mono</button>
        <button type="button" class="btn btn-primary" style="padding:3px 10px" id="fst-save">Save to SQLite</button>
      </div>
    </div>

    <div class="font-studio-layout">
      <aside class="font-studio-list">
        <div class="field" style="margin-bottom:6px">
          <label>Custom Monospace Font Name</label>
          <input type="text" id="fst-custom" value="${escapeHTML(st.family)}" placeholder="Type any installed monospace font…"/>
        </div>
        <div class="reader-toc-head" style="margin:4px -12px 4px;padding:6px 12px">Curated Monospace Fonts (${EDITOR_FONT_PRESETS.length})</div>
        ${EDITOR_FONT_PRESETS.map((p) => {
          const badge = fontStatusOf(p.name);
          const active = st.family.toLowerCase() === p.name.toLowerCase();
          return `
            <button type="button" class="font-studio-card ${active ? 'active' : ''}" data-fst-font="${escapeHTML(p.name)}">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:6px">
                <strong style="font-family:${escapeHTML(buildFontStack(p.name))};font-size:13px">${escapeHTML(p.name)}</strong>
                <span class="lib-val-pill ${badge.cls}">${badge.text}</span>
              </div>
              <span class="mini-card-sub">${escapeHTML(p.note)}</span>
            </button>
          `;
        }).join('')}
      </aside>

      <div class="font-studio-main">
        <div class="field-row" style="margin-bottom:10px">
          <div class="field">
            <div class="range-header"><label>Font Size</label><span class="range-value" id="fst-size-val">${st.size} px</span></div>
            <input type="range" id="fst-size" min="10" max="28" step="0.5" value="${st.size}"/>
          </div>
          <div class="field">
            <div class="range-header"><label>Font Weight</label><span class="range-value" id="fst-weight-val">${WEIGHT_LABELS[st.weight] || st.weight}</span></div>
            <input type="range" id="fst-weight" min="100" max="900" step="50" value="${st.weight}"/>
          </div>
        </div>

        <div class="field-row" style="margin-bottom:14px">
          <div class="field">
            <div class="range-header"><label>Line Height</label><span class="range-value" id="fst-lh-val">${st.lineHeight.toFixed(2)}</span></div>
            <input type="range" id="fst-lh" min="1.2" max="2.2" step="0.05" value="${st.lineHeight}"/>
          </div>
          <div class="field" style="justify-content:center">
            <label class="check-row" style="margin-top:12px">
              <input type="checkbox" id="fst-lig" ${st.ligatures ? 'checked' : ''}/> Enable Programming Ligatures (=&gt;, !=, &lt;=, ===)
            </label>
          </div>
        </div>

        <div class="mini-card" style="margin-bottom:12px;display:flex;align-items:center;justify-content:space-between;gap:8px">
          <span>Active Stack: <code id="fst-stack-preview">${escapeHTML(buildFontStack(st.family))}</code></span>
          <span class="lib-val-pill ${fontStatusOf(st.family).cls}" id="fst-status-pill">${fontStatusOf(st.family).text}</span>
        </div>

        <div class="font-specimen" id="fst-specimen">
          <div class="font-specimen-label">Prime, Apostrophe &amp; Quotation Mark Clarity</div>
          <div class="font-specimen-line"><strong>Straight quotes &amp; primes:</strong> "Josh's height was 5'7''."</div>
          <div class="font-specimen-line"><strong>Typographic quotes &amp; primes:</strong> “Josh’s height was 5′7″.”</div>
          <div class="font-specimen-line" style="margin-top:10px">The quick brown fox jumps over the lazy dog. 0123456789</div>
          <div class="font-specimen-line">Sphinx of black quartz, judge my vow. — ABCDEFGHIJKLMNOPQRSTUVWXYZ</div>
          <div class="font-specimen-line">0O 1lI | {} [] () =&gt; !== &gt;= &lt;= :: -&gt; /* comment */</div>
        </div>

        <div class="font-specimen" id="fst-code-specimen">
          <div class="font-specimen-label">Live EPUB XHTML &amp; CSS Sample</div>
          <pre style="margin:0;white-space:pre-wrap;font-family:inherit;font-size:inherit;font-weight:inherit;line-height:inherit;font-variant-ligatures:inherit">&lt;h1 class="heading"&gt;Chapter I — “The Mark of St. Crispin”&lt;/h1&gt;
&lt;p class="noindent"&gt;&lt;span class="initial"&gt;J&lt;/span&gt;osh's height was 5'7'' — or 5′7″ in proper primes.&lt;/p&gt;
&lt;p&gt;He murmured &lt;em xml:lang="fr"&gt;au revoir&lt;/em&gt; and stepped into the fog.&lt;/p&gt;

/* Motley Press 5×8" Paperback Stylesheet */
@page { size: 5in 8in; margin: 0.75in 0.65in; }
body { font-family: "Literata", Georgia, serif; line-height: 1.55; }</pre>
        </div>
      </div>
    </div>
  `;

  const syncLive = () => {
    const stack = buildFontStack(st.family);
    const lig = st.ligatures ? 'on' : 'off';
    const szEl = container.querySelector('#fst-size-val');
    const wtEl = container.querySelector('#fst-weight-val');
    const lhEl = container.querySelector('#fst-lh-val');
    const stackEl = container.querySelector('#fst-stack-preview');
    const statusEl = container.querySelector('#fst-status-pill');

    if (szEl) szEl.textContent = `${st.size} px`;
    if (wtEl) wtEl.textContent = WEIGHT_LABELS[st.weight] || String(st.weight);
    if (lhEl) lhEl.textContent = st.lineHeight.toFixed(2);
    if (stackEl) stackEl.textContent = stack;
    if (statusEl) {
      const b = fontStatusOf(st.family);
      statusEl.textContent = b.text;
      statusEl.className = `lib-val-pill ${b.cls}`;
    }

    container.querySelectorAll('#fst-specimen, #fst-code-specimen').forEach((spec) => {
      spec.style.fontFamily = stack;
      spec.style.fontSize = `${st.size}px`;
      spec.style.fontWeight = String(st.weight);
      spec.style.lineHeight = String(st.lineHeight);
      spec.style.fontVariantLigatures = lig === 'off' ? 'none' : 'normal';
    });

    container.querySelectorAll('[data-fst-font]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.fstFont.toLowerCase() === st.family.toLowerCase());
    });

    applyEditorTypography(st.family, st.size, st.weight, st.lineHeight, lig);
  };

  container.querySelectorAll('[data-fst-font]').forEach((btn) => {
    btn.addEventListener('click', () => {
      st.family = btn.dataset.fstFont;
      const inp = container.querySelector('#fst-custom');
      if (inp) inp.value = st.family;
      syncLive();
    });
  });
  container.querySelector('#fst-custom').addEventListener('input', (e) => {
    st.family = e.target.value.trim() || 'Cascadia Mono';
    syncLive();
  });
  container.querySelector('#fst-size').addEventListener('input', (e) => {
    st.size = parseFloat(e.target.value);
    syncLive();
  });
  container.querySelector('#fst-weight').addEventListener('input', (e) => {
    st.weight = parseInt(e.target.value, 10);
    syncLive();
  });
  container.querySelector('#fst-lh').addEventListener('input', (e) => {
    st.lineHeight = parseFloat(e.target.value);
    syncLive();
  });
  container.querySelector('#fst-lig').addEventListener('change', (e) => {
    st.ligatures = Boolean(e.target.checked);
    syncLive();
  });
  container.querySelector('#fst-reset').addEventListener('click', () => {
    st.family = 'Cascadia Mono';
    st.size = 13.5;
    st.weight = 400;
    st.lineHeight = 1.55;
    st.ligatures = true;
    renderFontStudioTab(container, tab);
  });
  container.querySelector('#fst-save').addEventListener('click', async () => {
    const fam = st.family || 'Cascadia Mono';
    const sz = String(st.size);
    const wt = String(st.weight);
    const lh = String(st.lineHeight);
    const lig = st.ligatures ? 'on' : 'off';
    state.settings.editorFontFamily = fam;
    state.settings.editorFontSize = sz;
    state.settings.editorFontWeight = wt;
    state.settings.editorLineHeight = lh;
    state.settings.editorLigatures = lig;
    applyEditorTypographyFromSettings();
    try {
      await api.setSetting('editorFontFamily', fam);
      await api.setSetting('editorFontSize', sz);
      await api.setSetting('editorFontWeight', wt);
      await api.setSetting('editorLineHeight', lh);
      await api.setSetting('editorLigatures', lig);
    } catch (_) {}
    if (state.activeView === 'settings') renderSidebar();
    toast(`Saved editor font: ${fam} ${sz}px (${wt})`);
  });

  syncLive();
}

function showDraculaProModal() {
  showCustomThemesModal();
}

function showImportModal() {
  openModal(`
    <h2>Import Manuscript (100% Pure Go)</h2>
    <p>Convert manuscripts directly into clean Motley Press EPUB 3 XHTML inside your active project — zero external tools required.</p>
    <label class="check-row" style="margin-bottom:12px">
      <input type="checkbox" id="imp-spine" checked /> Automatically append imported chapter to Spine / TOC (<code>metadata.json</code>)
    </label>
    <div class="welcome-action-list">
      <button class="welcome-btn" id="imp-doc">
        <span>Word, Apple Pages, LibreOffice &amp; RTF (.docx, .pages, .odt, .rtf)</span>
        <small>Pure Go</small>
      </button>
      <button class="welcome-btn" id="imp-bibis">
        <span>bibisco &amp; Bibis-Go Novel Projects (.bibisco2, .bibis, .json, .db)</span>
        <small>Pure Go</small>
      </button>
      <button class="welcome-btn" id="imp-tex">
        <span>LaTeX / TeX, Markdown, HTML &amp; Plain Text (.tex, .latex, .md, .html, .txt)</span>
        <small>Pure Go</small>
      </button>
      <button class="welcome-btn" id="imp-pdf">
        <span>PDF Document (Smart Paragraph Reflow &amp; Hyphenation Healing)</span>
        <small>Pure Go / pdftotext</small>
      </button>
      <button class="welcome-btn" id="imp-ocr">
        <span>Scan &amp; OCR (Webcam / Scanner → Windows WinRT / Tesseract OCR)</span>
        <small>Open OCR Tab</small>
      </button>
    </div>
    <div class="modal-footer">
      <button type="button" class="btn" id="modal-cancel">Close</button>
    </div>
  `);
  $('modal-cancel').addEventListener('click', closeModal);
  const runImport = async () => {
    if (!state.project) {
      toast('Open or create a book project first');
      return;
    }
    const addToSpine = $('imp-spine').checked;
    try {
      const res = await api.importFileDialog(addToSpine);
      if (!res) return;
      closeModal();
      appendLog(`Imported ${res.sourcePath} -> ${res.targetFile} (${res.wordCount} words). ${res.note}`, 'ok');
      const ps = await api.refreshProject();
      state.project.tree = ps.tree;
      state.project.metadata = ps.metadata;
      state.project.stats = ps.stats;
      renderSidebar();
      updateStatusBar();
      await openFile(res.targetFile);
      toast(`Imported ${res.targetFile}`);
    } catch (err) {
      toast(`Import failed: ${err}`);
      appendLog(`Import error: ${err}`, 'err');
    }
  };
  $('imp-doc').addEventListener('click', runImport);
  $('imp-bibis').addEventListener('click', runImport);
  $('imp-tex').addEventListener('click', runImport);
  $('imp-pdf').addEventListener('click', runImport);
  $('imp-ocr').addEventListener('click', () => { closeModal(); openScanOCRTab(); });
}

function showAboutModal() {
  const info = state.appInfo || {};
  openModal(`
    <h2>About Ebookbuild Studio</h2>
    <p><strong>Version:</strong> ${escapeHTML(info.version || '0.1.0-alpha')}<br/>
    <strong>Publisher:</strong> ${escapeHTML(info.publisher || 'Motley Press')}<br/>
    <strong>Licence:</strong> ${escapeHTML(info.license || 'GNU GPLv3')}</p>
    <p>The stripped-down, plugin-free IDE and micropublisher studio for crafting standards-compliant EPUB 2.0.1 and EPUB 3.3 e-books.</p>
    <div class="mini-card">
      <div class="mini-card-head"><span>Core Stack &amp; Trademarks</span></div>
      <div class="mini-card-sub" style="line-height:1.55">
        Go (${escapeHTML(info.goVersion || '')}) · Wails v2 · Pure-Go SQLite (modernc.org/sqlite) · Offline Mozilla PDF.js (Apache-2.0)<br/>
        Platform: ${escapeHTML(info.os || '')}/${escapeHTML(info.arch || '')}<br/>
        <em>EPUB® is a registered trademark of the W3C / IDPF. PDF® is a registered trademark of Adobe Inc. (ISO 32000). All other trademarks belong to their respective owners.</em>
      </div>
    </div>
    <div class="modal-footer">
      <button type="button" class="btn btn-primary" id="modal-cancel">OK</button>
    </div>
  `);
  $('modal-cancel').addEventListener('click', closeModal);
}

let findReplaceCtrl = null;
let codeCommentsCtrl = null;

// --- Fast Startup: Cached Last Layout Snapshot (Instant Frame-0 Restore) ---
const LAYOUT_CACHE_KEY = 'ebs.lastLayout.v1';

function saveCachedLayoutSnapshot() {
  try {
    const sb = $('sidebar');
    const prev = $('preview-pane');
    const panel = $('bottom-panel');
    const snap = {
      sidebarHidden: sb ? sb.classList.contains('hidden') : false,
      sidebarWidth: sb && sb.style.width ? sb.style.width : '',
      activeView: state.activeView || 'explorer',
      previewVisible: Boolean(state.previewVisible),
      previewWidth: prev && prev.style.width ? prev.style.width : '',
      panelHidden: panel ? panel.classList.contains('hidden') : true,
      panelHeight: panel && panel.style.height ? panel.style.height : '',
      toolbarMode: state.toolbarMode || 'toolbar',
      statusBarVisible: state.statusBarVisible !== false,
      activeTabPath: (state.activeTabPath && !state.activeTabPath.includes('::')) ? state.activeTabPath : '',
    };
    localStorage.setItem(LAYOUT_CACHE_KEY, JSON.stringify(snap));
  } catch (_) {}
}

function restoreCachedLayoutFrame0() {
  try {
    const raw = localStorage.getItem(LAYOUT_CACHE_KEY);
    if (!raw) return null;
    const snap = JSON.parse(raw);
    if (!snap || typeof snap !== 'object') return null;
    if (snap.toolbarMode && ['toolbar', 'ribbon', 'none'].includes(snap.toolbarMode)) {
      state.toolbarMode = snap.toolbarMode;
    }
    if (snap.activeView) state.activeView = snap.activeView;
    const sb = $('sidebar');
    const sbr = $('sidebar-resizer');
    if (sb) {
      sb.classList.toggle('hidden', Boolean(snap.sidebarHidden));
      if (snap.sidebarWidth) sb.style.width = snap.sidebarWidth;
    }
    if (sbr) sbr.classList.toggle('hidden', Boolean(snap.sidebarHidden));
    const panel = $('bottom-panel');
    const pr = $('panel-resizer');
    if (panel) {
      panel.classList.toggle('hidden', snap.panelHidden !== false);
      if (snap.panelHeight) panel.style.height = snap.panelHeight;
    }
    if (pr) pr.classList.toggle('hidden', snap.panelHidden !== false);
    if (snap.previewWidth && $('preview-pane')) $('preview-pane').style.width = snap.previewWidth;
    if (typeof snap.previewVisible === 'boolean') state.previewVisible = snap.previewVisible;
    if (snap.statusBarVisible === false) $('statusbar')?.classList.add('hidden');
    return snap;
  } catch (_) {
    return null;
  }
}

function closeFindWidget() {
  findReplaceCtrl?.close();
}

function openFindWidget(showReplace = false, prefillText = null) {
  const tab = getActiveTab();
  if (tab && tab.kind === 'md-reader' && tab._openFind) {
    tab._openFind();
    return;
  }
  if (!tab || tab.isBinary || (tab.kind && tab.kind !== 'file')) {
    openRegexLabTab();
    return;
  }
  findReplaceCtrl?.open(showReplace, prefillText);
}

function bindFindWidget() {
  findReplaceCtrl = createFindReplaceController({
    widgetEl: $('find-widget'),
    stageEl: $('editor-stage'),
    getEditor: () => $('code-input'),
    getHighlightEl: () => $('code-highlight'),
    getActiveTab,
    state,
    updateCodeHighlight,
    syncEditorScroll,
    updateActiveLineAndGutter,
    openRegexLabTab,
    applyToAllOpenTabs: applyRegexToAllOpenTabs,
    toast,
  });
}

function showShortcutsModal() {
  openModal(`
    <h2>Keyboard Shortcuts</h2>
    <div class="mini-card">
      <div class="mini-card-sub" style="line-height:1.85">
        <strong>Shift+Shift</strong> — Search Everywhere (Files, Headings, CSS, Actions, Help)<br/>
        <strong>Alt+Enter</strong> — Intention Actions &amp; Quick Fixes (💡 Lightbulb)<br/>
        <strong>Ctrl+F12</strong> — File Structure / Chapter Outline Popup<br/>
        <strong>Ctrl+E</strong> — Recent Files Switcher (MRU)<br/>
        <strong>Alt+Shift+Right / Left</strong> — Smart Structural Selection Expand / Shrink<br/>
        <strong>Ctrl+Shift+Insert</strong> — Clipboard History Ring (Last 20 Copies)<br/>
        <strong>Alt+Shift+H</strong> — Local History Timeline &amp; Line Diffs (SQLite)<br/>
        <strong>Ctrl+Shift+P</strong> — Command Palette<br/>
        <strong>Ctrl+P</strong> — Quick Open Project File (or <code>:line</code>)<br/>
        <strong>Ctrl+G</strong> — Go to Line<br/>
        <strong>Ctrl+N</strong> — New Book Project<br/>
        <strong>Ctrl+Shift+O</strong> — Open Any File<br/>
        <strong>Ctrl+O</strong> — Open Project Folder<br/>
        <strong>Ctrl+S</strong> — Save Active File<br/>
        <strong>Ctrl+Shift+S</strong> — Save All Modified Files<br/>
        <strong>Ctrl+W</strong> — Close Active Tab<br/>
        <strong>Alt+Z</strong> — Toggle Word Wrap<br/>
        <strong>Ctrl+Shift+B</strong> — Build EPUB &amp; Run Go Validator<br/>
        <strong>Ctrl+Shift+F</strong> — Search in Book<br/>
        <strong>Ctrl+B</strong> — Toggle Primary Side Bar<br/>
        <strong>Ctrl+Shift+V</strong> — Toggle Live XHTML / Markdown Preview<br/>
        <strong>Ctrl+J</strong> — Toggle Bottom Panel<br/>
        <strong>Ctrl+/</strong> — Toggle Line Comment<br/>
        <strong>Tab / Shift+Tab</strong> — Indent / Outdent Line(s) (Multi-line safe)<br/>
        <strong>Ctrl+] / Ctrl+[</strong> — Indent / Outdent Line(s)<br/>
        <strong>Ctrl+Shift+K</strong> — Delete Entire Line(s)<br/>
        <strong>Ctrl+Shift+J</strong> — Join Selected / Next Lines<br/>
        <strong>Alt+Up / Alt+Down</strong> — Move Line(s) Up / Down<br/>
        <strong>Ctrl+D</strong> — Duplicate Current Line(s)<br/>
        <strong>Ctrl+F2 / F2 / Shift+F2</strong> — Toggle / Next / Previous Bookmark<br/>
        <strong>F11</strong> — Toggle Full Screen
      </div>
    </div>
    <div class="modal-footer">
      <button type="button" class="btn btn-primary" id="modal-cancel">Close</button>
    </div>
  `);
  $('modal-cancel').addEventListener('click', closeModal);
}

// --- Chrome Helpers (Toolbar / Ribbon / Theme / Window Controls) ---
function refreshCommandBar() {
  renderCommandBar($('commandbar'), state.toolbarMode, state.ribbonTab, buildChromeContext());
  const btn = $('btn-cycle-toolbar');
  if (btn) {
    btn.classList.toggle('active', state.toolbarMode !== 'none');
    const labels = { toolbar: 'Compact Toolbar', ribbon: 'Ribbon UI', none: 'Hidden' };
    btn.title = `Command Bar: ${labels[state.toolbarMode]} (Click to switch)`;
  }
}

async function setToolbarMode(mode) {
  state.toolbarMode = mode;
  state.settings.toolbarMode = mode;
  refreshCommandBar();
  if (state.activeView === 'settings') renderSidebar();
  try { await api.setSetting('toolbarMode', mode); } catch (_) {}
}

function showCustomThemesModal() {
  openCustomThemesModal({
    openModal,
    closeModal,
    settings: state.settings,
    activeThemeId: document.documentElement.getAttribute('data-theme') || 'motley-dark',
    onSaveList: async (list) => {
      const json = JSON.stringify(list);
      state.settings.customThemesJson = json;
      try { await api.setSetting('customThemesJson', json); } catch (_) {}
      if (state.activeView === 'settings') renderSidebar();
    },
    onActivateTheme: (tid) => setTheme(tid),
    openExternal: (url) => api.openExternalURL(url),
    toast,
  });
}

async function setTheme(val) {
  if (val === '__manage_custom__') {
    showCustomThemesModal();
    if (state.activeView === 'settings') renderSidebar();
    return;
  }
  if (val === 'alucard-pro-prompt' || (val === 'dracula-pro-custom' && !state.settings.draculaProLicenseKey)) {
    showCustomThemesModal();
    if (state.activeView === 'settings') renderSidebar();
    return;
  }
  document.documentElement.setAttribute('data-theme', val);
  let isDark = DARK_THEMES.has(val);
  if (val.startsWith('custom:')) {
    const cList = loadCustomThemesFromSettings(state.settings);
    const found = cList.find((t) => `custom:${t.id}` === val);
    if (found) {
      isDark = applyCustomThemeObject(found);
    } else {
      clearCustomThemeVars();
    }
  } else if (val === 'dracula-pro-custom' && state.settings.customThemeVars) {
    applyCustomProPalette(state.settings.customThemeVars);
  } else {
    clearCustomThemeVars();
    applyCustomProPalette('');
  }
  try { localStorage.setItem('ebs.theme', val); } catch (_) {}
  state.settings.theme = val;
  api.setNativeWindowTheme(isDark).catch(() => {});
  if (state.activeView === 'settings') renderSidebar();
  try { await api.setSetting('theme', val); } catch (_) {}
}

function switchSidebarView(view) {
  $('sidebar').classList.remove('hidden');
  $('sidebar-resizer').classList.remove('hidden');
  state.activeView = view;
  document.querySelectorAll('.activity-btn[data-view]').forEach((b) => b.classList.toggle('active', b.dataset.view === view));
  renderSidebar();
}

function buildChromeContext() {
  return {
    getProject: () => state.project,
    getLastBuild: () => state.lastBuild,
    getAppInfo: () => state.appInfo,
    getActiveTab: () => getActiveTab(),
    hasDirtyTabs: () => state.openTabs.some((t) => t.dirty),
    dirtyCount: () => state.openTabs.filter((t) => t.dirty).length,
    isMarkdownActive: () => isMarkdownTab(),
    isCSSActive: () => getActiveTab()?.ext === '.css',
    isJSONActive: () => ['.json', '.jsonc'].includes((getActiveTab()?.ext || '').toLowerCase()),
    isXHTMLActive: () => ['.xhtml', '.html', '.htm'].includes((getActiveTab()?.ext || '').toLowerCase()),
    isSidebarVisible: () => !$('sidebar').classList.contains('hidden'),
    isPreviewVisible: () => state.previewVisible,
    isScriptureVisible: () => state.scriptureVisible,
    toggleScripture: () => toggleScripturePane(!state.scriptureVisible),
    isMapVisible: () => state.mapVisible,
    toggleMap: () => toggleMapPane(!state.mapVisible),
    isStatusBarVisible: () => state.statusBarVisible,
    toggleStatusBar: () => {
      applyStatusBarSetting(!state.statusBarVisible, true);
      toast(`Status Bar ${state.statusBarVisible ? 'shown' : 'hidden'}`);
    },
    isEditorDictOverlayEnabled: () => state.editorDictOverlay,
    toggleEditorDictOverlay: () => {
      applyEditorDictOverlaySetting(!state.editorDictOverlay, true);
      toast(`Editor Dictionary Overlay ${state.editorDictOverlay ? 'enabled' : 'disabled'}`);
    },
    pickActiveFileLocale: () => {
      const t = getActiveTab();
      showFileLocaleModal(t && (!t.kind || t.kind === 'file') ? t.path : '');
    },
    isPanelVisible: () => state.panelVisible,
    isWordWrapEnabled: () => state.wordWrap,
    isInlineStylesEnabled: () => state.editorInlineStyles,
    toggleInlineStyles: () => {
      applyInlineStyleSetting(!state.editorInlineStyles, true);
      toast(`Editor <b>/<strong>/<i>/<em> styling ${state.editorInlineStyles ? 'enabled' : 'disabled'}`);
    },
    isAutoRenameTagEnabled: () => state.autoRenameTag,
    toggleAutoRenameTag: () => {
      state.autoRenameTag = !state.autoRenameTag;
      toast(`Auto Rename Tag ${state.autoRenameTag ? 'enabled' : 'disabled'}`);
    },
    openWrapLines: () => openWrapLinesModal($('code-input'), { toast }),
    removeBlankLines: () => {
      const n = removeBlankLinesInEditor($('code-input'));
      toast(n ? `Removed ${n} blank line(s)` : 'No blank lines to remove');
    },
    sortLinesNumeric: () => {
      const ok = sortLinesNumericallyInEditor($('code-input'), false);
      toast(ok ? 'Sorted lines numerically (Ctrl+Z to undo)' : 'Lines already sorted numerically');
    },
    formatXMLPretty: () => formatActiveXMLInEditor(false),
    formatXMLLinear: () => formatActiveXMLInEditor(true),
    isMacroRecording: () => getMacroRecorder().isRecording(),
    toggleMacroRecording: () => getMacroRecorder().toggle(),
    replayMacro: (n = 1) => getMacroRecorder().replay($('code-input'), n),
    replayMacroMulti: () => {
      const raw = window.prompt('Replay last recorded macro how many times? (1–200):', '5');
      if (raw) getMacroRecorder().replay($('code-input'), Number(raw) || 1);
    },
    openPowerPluginsTab: (sub) => openPowerPluginsTab(sub || 'todos'),
    isStickyScrollEnabled: () => state.stickyScroll,
    toggleStickyScroll: () => {
      applyStickyScrollSetting(!state.stickyScroll, true);
      toast(`Sticky Scroll Scope Header ${state.stickyScroll ? 'enabled' : 'hidden'}`);
    },
    isFocusModeEnabled: () => state.focusMode,
    toggleFocusMode: () => {
      state.focusMode = !state.focusMode;
      const t = getActiveTab();
      if (t && !t.isBinary && (!t.kind || t.kind === 'file')) updateCodeHighlight(t);
      toast(`Focus Mode ${state.focusMode ? 'enabled (active paragraph highlighted)' : 'disabled'}`);
    },
    isTypewriterModeEnabled: () => state.typewriterMode,
    toggleTypewriterMode: () => {
      state.typewriterMode = !state.typewriterMode;
      if (state.typewriterMode) applyTypewriterScroll($('code-input'), getEditorMetrics().lineHeight);
      toast(`Typewriter Scrolling ${state.typewriterMode ? 'enabled' : 'disabled'}`);
    },
    openSharedTemplates: () => showSharedTemplatesModal(),
    saveActiveAsTemplate: () => saveActiveFileAsTemplate(),
    insertNextCitation: () => insertNextCitationAtCursor(),
    renumberReferences: () => renumberActiveFileReferences(),
    wrapSelectionLang: () => wrapSelectionWithLanguageHotkey(),
    autoWrapForeignInFile: () => autoWrapForeignPhrasesInActiveFile(),
    applyDropCapLeadIn: () => applyDropCapSmallCapsLeadIn(),
    openTablePicker: (ev) => {
      const r = ev?.currentTarget?.getBoundingClientRect?.() || ev?.target?.getBoundingClientRect?.();
      triggerTableGridPicker(r ? r.left : 320, r ? r.bottom + 6 : 110);
    },
    isProofingEnabled: () => state.proofingEnabled,
    toggleProofing: () => {
      applyProofingSettings({ enabled: !state.proofingEnabled }, true);
      toast(`Live Spelling & Grammar Wavy Lines ${state.proofingEnabled ? 'enabled' : 'disabled'}`);
    },
    openProofingReview: () => triggerProofingReviewModal(),
    openProjectXMLLangModal: () => openProjectXMLLangModal(),
    openSearchEverywhere: () => triggerSearchEverywhere(),
    openRecentFiles: () => triggerRecentFiles(),
    openFileStructure: () => triggerFileStructure(),
    openClipboardHistory: () => triggerClipboardHistory(),
    openLocalHistory: () => triggerOpenLocalHistory(),
    putLocalHistoryLabel: () => handlePutLocalHistoryLabel(),
    triggerIntentions: () => triggerIntentionActions(),
    expandSmartSelection: () => {
      const tab = getActiveTab();
      const desc = expandSmartSelection($('code-input'), tab?.ext || '');
      if (desc) { updateCursorPosition(); toast(`Selected: ${desc}`); }
    },
    shrinkSmartSelection: () => {
      const desc = shrinkSmartSelection($('code-input'));
      if (desc) { updateCursorPosition(); toast(`Shrunk to: ${desc}`); }
    },
    isIndentGuidesEnabled: () => state.showIndentGuides,
    toggleIndentGuides: () => {
      applyIndentSettings(state.indentStyle, state.indentSize, state.renderWhitespace, true, !state.showIndentGuides, state.showWhitespaceInTags);
      toast(`Vertical Indent Guides ${state.showIndentGuides ? 'enabled' : 'hidden'}`);
    },
    isWhitespaceInTagsEnabled: () => state.showWhitespaceInTags,
    toggleWhitespaceInTags: () => {
      applyIndentSettings(state.indentStyle, state.indentSize, state.renderWhitespace, true, state.showIndentGuides, !state.showWhitespaceInTags);
      toast(`Whitespace inside HTML/XML tags ${state.showWhitespaceInTags ? 'shown' : 'hidden'}`);
    },
    isRenderWhitespace: () => state.renderWhitespace !== 'off',
    openCommandPalette: (prefix) => openCommandPalette(prefix || ''),
    getWhitespaceMode: () => state.renderWhitespace,
    setWhitespaceMode: (mode) => {
      applyIndentSettings(state.indentStyle, state.indentSize, mode, true);
      const labels = { all: 'All (→ & ·)', boundary: 'Indentation & Trailing (→ & ·)', off: 'Off' };
      toast(`Visible Whitespace: ${labels[state.renderWhitespace] || state.renderWhitespace}`);
    },
    getToolbarMode: () => state.toolbarMode,
    getTheme: () => document.documentElement.getAttribute('data-theme') || 'motley-dark',

    newScratchFile: (ext) => createAdHocScratchFile(ext || '.txt', ''),
    newProject: () => showNewProjectModal(),
    newFile: (kind) => showNewFileModal(kind || 'xhtml'),
    openAnyFileDialog: () => handleOpenAnyFileDialog(),
    openProjectDialog: () => handleOpenProjectDialog(),
    openBookReaderDialog: () => openBookReaderDialog(),
    openPrintDialog: () => openUniversalPrintDialog({ tab: getActiveTab(), openModal, closeModal, toast }),
    openCBZFileDialog: () => openCBZFileDialog(),
    openXPSFileDialog: () => openXPSFileDialog(),
    backupStudioDB: async () => {
      try { const s = await api.backupStudioDBDialog(); if (s) toast(s.message); } catch (e) { toast(`Backup failed: ${e}`); }
    },
    restoreStudioDB: async (merge) => {
      if (!merge && !window.confirm('Replace active studio.db with backup? (A safety backup is saved first.)')) return;
      try { const s = await api.restoreStudioDBDialog(merge); if (s) toast(s.message); } catch (e) { toast(`Restore failed: ${e}`); }
    },
    enablePortableMode: async () => {
      try { const s = await api.enablePortableMode(); if (s) toast(s.message); } catch (e) { toast(`Portable mode failed: ${e}`); }
    },
    openFontFileDialog: () => openFontFileDialog(),
    openImageFileDialog: () => openImageFileDialog(),
    openLibraryTab: (col) => openLibraryTab(col || null),
    openSQLiteDialog: () => openSQLiteDialog(),
    openStudioDB: () => openStudioDB(),
    readLastBuiltEPUB: () => state.lastBuild?.outputPath && openEPUBInReaderTab(state.lastBuild.outputPath),
    openRegexLabTab: () => openRegexLabTab(),
    openCharMapTab: () => openCharMapTab(),
    openNotesTab: () => openNotesTab(),
    openDictionariesTab: () => openDictionariesTab(),
    openPDFToolkitTab: () => openPDFToolkitTab(),
    openScanOCRTab: () => openScanOCRTab(),
    openGitTab: () => openGitTab(),
    openONIXTab: () => openONIXTab(),
    openSigilToolsTab: (sub) => openSigilToolsTab(sub || 'reports'),
    openVellumStudioTab: (sub) => openVellumStudioTab(sub || 'styles'),
    openQuickClips: () => openQuickClipsPalette(),
    splitChapterAtCursor: () => handleSplitChapterAtCursor(),
    openBusinessCRMTab: () => openBusinessCRMTab(),
    runTypographyLint: () => runTypographyLint(),
    runTypographyFix: () => runTypographyFix(),
    openMarkdownReaderTab: () => openMarkdownReaderTab(),
    openCSSRefTab: () => openCSSRefTab(),
    triggerCSSSuggest: () => triggerCSSSuggestOrDoc(),
    openFindWidget: (repl) => openFindWidget(repl),
    formatActiveJSON: (min) => formatActiveJSON(min),
    openSample: () => handleOpenSample(),
    openFile: (rel) => openFile(rel),
    saveActive: () => saveActiveTab(),
    saveActiveAs: () => saveActiveTabAs(),
    saveAll: () => saveAllTabs(),
    openSyntaxModePicker: () => openStatusLanguageModePicker(),
    closeActiveTab: () => { if (state.activeTabPath) closeTab(state.activeTabPath); },
    openImport: () => showImportModal(),
    importEPUBProject: () => handleImportEPUBProject(),
    buildEPUB: () => handleBuildEPUB(),
    openLiveEPUBSimulator: () => openLiveEPUBSimulatorTab(),
    validate: () => handleValidate(),
    showPreflightRulelist: () => showPreflightRulelistModal(),
    runEPUBCheck: () => handleRunEPUBCheck(),
    jumpDiagnostic: (dir) => jumpDiagnostic(dir),
    convertActiveMarkdown: () => convertActiveMarkdown(),
    openProjectCSS: () => openProjectCSS(),
    insertCSSSnippet: (k) => insertCSSSnippet(k),
    transformCSS: (m) => transformActiveCSS(m),
    formatMotleyXHTML: () => formatMotleyXHTML(),
    showDraculaProModal: () => showCustomThemesModal(),
    showCustomThemesModal: () => showCustomThemesModal(),
    openOrnamentsGallery: () => openOrnamentsGallery(),
    showFontPicker: () => openFontStudioTab(),
    toggleWordWrap: () => {
      applyWordWrap(!state.wordWrap, true);
      toast(`Word Wrap ${state.wordWrap ? 'enabled' : 'disabled'}`);
    },
    toggleRenderWhitespace: () => {
      const next = state.renderWhitespace === 'off' ? 'all' : 'off';
      applyIndentSettings(state.indentStyle, state.indentSize, next, true);
      toast(`Visible Whitespace ${next !== 'off' ? 'shown (→ / ·)' : 'hidden'}`);
    },
    windowClose: () => api.windowClose(),
    toggleFullscreen: () => api.windowToggleFullscreen(),

    editorCmd: (cmd) => {
      const input = $('code-input');
      input?.focus();
      try { document.execCommand(cmd); } catch (_) {}
    },
    selectAll: () => {
      const input = $('code-input');
      if (input && !input.closest('.hidden')) {
        input.focus();
        input.select();
      }
    },
    duplicateLine: () => duplicateEditorLine(),
    deleteLine: () => deleteEditorLine(),
    indentLines: () => indentEditorLines(),
    outdentLines: () => outdentEditorLines(),
    moveLineUp: () => moveEditorLines(-1),
    moveLineDown: () => moveEditorLines(1),
    joinLines: () => runLineOp((inp) => joinSelectedLines(inp), 'Nothing to join'),
    sortLines: (desc) => runLineOp((inp) => {
      const n = sortSelectedLines(inp, desc);
      if (n) toast(`Sorted ${n} line(s) ${desc ? 'Z → A' : 'A → Z'}`);
      return n;
    }, 'Lines already sorted'),
    dedupeLines: () => runLineOp((inp) => {
      const n = removeDuplicateLines(inp);
      if (n) toast(`Removed ${n} duplicate line(s)`);
      return n;
    }, 'No duplicate lines found'),
    trimTrailingWS: () => runLineOp((inp) => {
      const n = trimTrailingWhitespace(inp);
      if (n) toast(`Trimmed trailing whitespace on ${n} line(s)`);
      return n;
    }, 'No trailing whitespace found'),
    convertIndent: (style) => runLineOp((inp) => {
      const n = convertIndentInDocument(inp, style, state.indentSize);
      applyIndentSettings(style, state.indentSize, state.renderWhitespace, true);
      toast(n ? `Converted indentation to ${style} on ${n} line(s)` : `Indentation set to ${style} (already clean)`);
      return true;
    }),
    transformCase: (mode) => runLineOp((inp) => transformCase(inp, mode), 'Select text or place cursor on a word'),
    toggleBookmark: () => toggleLineBookmark(0),
    jumpBookmark: (dir) => jumpToBookmark(dir),
    clearBookmarks: () => clearFileBookmarks(),
    toggleComment: () => toggleEditorComment(),
    wrapSelection: (b, a, ph) => wrapEditorSelection(b, a, ph),
    insertSnippet: (s) => insertEditorSnippet(s),
    formatSmart: (kind) => formatSmart(kind),

    toggleSidebar: () => $('btn-toggle-sidebar').click(),
    togglePreview: () => $('btn-toggle-preview').click(),
    togglePanel: () => $('btn-toggle-panel').click(),
    toggleTheme: () => setTheme((document.documentElement.getAttribute('data-theme') === 'motley-dark') ? 'motley-light' : 'motley-dark'),
    setTheme: (t) => setTheme(t),
    setToolbarMode: (m) => setToolbarMode(m),
    setRibbonTab: (tabId) => {
      state.ribbonTab = tabId;
      refreshCommandBar();
    },
    switchView: (v) => switchSidebarView(v),
    focusSearch: () => {
      switchSidebarView('search');
      setTimeout(() => $('search-input')?.focus(), 0);
    },
    openCRMTab: (sub) => {
      state.crmSubtab = sub;
      switchSidebarView('crm');
    },
    selectPanelTab: (tab) => selectPanelTab(tab),
    setPreviewFont: (val) => {
      $('preview-font').value = val;
      if (!state.previewVisible) $('btn-toggle-preview').click();
      renderLivePreview();
    },
    setPreviewPaper: (val) => {
      $('preview-paper').value = val;
      if (!state.previewVisible) $('btn-toggle-preview').click();
      renderLivePreview();
    },
    showWelcome: () => {
      state.activeTabPath = null;
      renderTabs();
      renderActiveEditor();
    },
    openHelpCenterTab: (sec) => openHelpCenterTab(sec || 'overview'),
    addCodeReviewComment: () => codeCommentsCtrl?.promptAddCommentAtSelection(),
    showShortcuts: () => openHelpCenterTab('shortcuts'),
    showAbout: () => showAboutModal(),
  };
}

// --- Bindings: Top Bar, Activity Bar, Bottom Panel, Resizers, Shortcuts ---
function bindTopBar() {
  $('btn-cycle-toolbar')?.addEventListener('click', () => {
    const order = ['toolbar', 'ribbon', 'none'];
    const next = order[(order.indexOf(state.toolbarMode) + 1) % order.length];
    setToolbarMode(next);
  });

  $('btn-toggle-sidebar').addEventListener('click', () => {
    $('sidebar').classList.toggle('hidden');
    $('sidebar-resizer').classList.toggle('hidden');
  });

  $('btn-toggle-preview').addEventListener('click', () => {
    state.previewVisible = !state.previewVisible;
    const isPrev = isPreviewableTab();
    togglePreviewPane(state.previewVisible && isPrev);
    if (state.previewVisible && isPrev) renderLivePreview();
  });

  $('btn-toggle-scripture')?.addEventListener('click', () => {
    toggleScripturePane(!state.scriptureVisible);
  });

  $('btn-toggle-map')?.addEventListener('click', () => {
    toggleMapPane(!state.mapVisible);
  });

  $('btn-toggle-sources')?.addEventListener('click', () => {
    toggleSourcesPane(!state.sourcesVisible);
  });

  $('status-editor-dict')?.addEventListener('click', () => {
    applyEditorDictOverlaySetting(!state.editorDictOverlay, true);
    toast(`Editor Dictionary Overlay ${state.editorDictOverlay ? 'enabled' : 'disabled'}`);
  });

  $('status-comments')?.addEventListener('click', () => {
    codeCommentsCtrl?.openCommentsOverviewPopup();
  });

  window.addEventListener('beforeunload', () => saveCachedLayoutSnapshot());

  $('status-file-locale')?.addEventListener('click', () => {
    const t = getActiveTab();
    showFileLocaleModal(t && (!t.kind || t.kind === 'file') ? t.path : '');
  });

  const replaceEditorRange = (start, end, replacement) => {
    const ed = $('code-input');
    const tab = getActiveTab();
    if (!ed || !tab || tab.isBinary || (tab.kind && tab.kind !== 'file')) return;
    ed.focus();
    ed.setSelectionRange(start, end);
    if (!document.execCommand || !document.execCommand('insertText', false, replacement)) {
      ed.setRangeText(replacement, start, end, 'end');
    }
    ed.dispatchEvent(new Event('input', { bubbles: true }));
  };

  initEditorContextAndDictOverlay($('code-input'), {
    getActiveTab,
    getFileLocale: () => getEffectiveLocaleForTab(getActiveTab()),
    isEditorDictOverlayEnabled: () => state.editorDictOverlay,
    onProofReplace: applyProofingReplacement,
    onProofWrapLang: wrapProofIssueWithLang,
    onAddProjectWord: addProofWordToProjectDict,
    onAddCustomWord: addProofWordToCustomDict,
    onIgnoreWord: ignoreProofWord,
    onOpenScripture: (q) => openScripturePanel(q),
    onOpenMap: (q) => openMapPanel(q),
    onIntentionActions: () => triggerIntentionActions(),
    onWrap: (before, after, ph) => editorWrapSelection($('code-input'), before, after, ph),
    onInsertText: (txt) => editorInsertSnippet($('code-input'), txt),
    onReplaceRange: replaceEditorRange,
    onInsertCitation: () => insertNextCitationAtCursor(),
    onRenumberReferences: () => renumberActiveFileReferences(),
    onApplyDropCapLeadIn: () => applyDropCapSmallCapsLeadIn(),
    onOpenTablePicker: (cx, cy) => triggerTableGridPicker(cx, cy),
    onPreviewHighlightedImage: (imgRef, cx, cy) => showEditorImagePreviewPopup(imgRef, cx, cy),
    onSaveAsTemplate: () => saveActiveFileAsTemplate(),
    onFindText: (txt) => {
      openFindWidget(false, txt);
    },
    onAddReviewComment: () => codeCommentsCtrl?.promptAddCommentAtSelection(),
    toast,
  });

  initMarkdownPowerFeatures($('code-input'), {
    getActiveTab,
    getLineHeight: () => getEditorMetrics().lineHeight,
    onWrap: (before, after, ph) => editorWrapSelection($('code-input'), before, after, ph),
    onReplaceRange: replaceEditorRange,
    onInsertCitation: () => insertNextCitationAtCursor(),
    onOpenEntitiesTable: () => {
      openCharMapTab();
      const cmTab = state.openTabs.find((t) => t.kind === 'charmap');
      if (cmTab) {
        cmTab.cmState = { ...(cmTab.cmState || {}), mode: 'entities' };
        renderActiveEditor();
      }
    },
    toast,
  });

  // Allow Scripture Cards in XHTML/HTML Previewer & EPUB Reader to open the right-panel Scripture Viewer
  window.addEventListener('studio:open-scripture', (ev) => {
    const ref = ev?.detail?.ref || '';
    if (ref) openScripturePanel(ref);
  });

  // Allow Placename Cards across Editor, Previewers & Readers to open the built-in Map Viewer directly
  window.addEventListener('studio:open-map', (ev) => {
    const lat = ev?.detail?.lat || '';
    const lon = ev?.detail?.lon || '';
    const query = ev?.detail?.query || '';
    const target = (lat && lon) ? `${lat}, ${lon}` : query;
    if (target) openMapPanel(target);
  });

  // Update Focus Mode & Typewriter Scroll on cursor movement
  const syncFocusAndTypewriter = () => {
    if (state.focusMode) {
      const t = getActiveTab();
      if (t && !t.isBinary && (!t.kind || t.kind === 'file')) updateCodeHighlight(t);
    }
    if (state.typewriterMode) {
      applyTypewriterScroll($('code-input'), getEditorMetrics().lineHeight);
    }
  };
  $('code-input')?.addEventListener('keyup', syncFocusAndTypewriter);
  $('code-input')?.addEventListener('click', syncFocusAndTypewriter);

  $('btn-toggle-panel').addEventListener('click', () => {
    state.panelVisible = !state.panelVisible;
    $('bottom-panel').classList.toggle('hidden', !state.panelVisible);
    $('panel-resizer').classList.toggle('hidden', !state.panelVisible);
  });

  $('status-indent')?.addEventListener('click', () => {
    const next = state.indentStyle === 'tabs' ? 'spaces' : 'tabs';
    applyIndentSettings(next, state.indentSize, state.renderWhitespace, true);
    toast(`Indentation switched to ${next === 'tabs' ? 'Tabs (→)' : `Spaces (${state.indentSize} ·)`}`);
  });

  $('status-eol')?.addEventListener('click', () => {
    const tab = getActiveTab();
    if (!tab || tab.isBinary || (tab.kind && tab.kind !== 'file')) return;
    const cur = tab.eol || detectLineEnding(tab.content);
    const next = cur === 'CRLF' ? 'LF' : 'CRLF';
    tab.eol = next;
    tab.dirty = true;
    renderTabs();
    updateStatusBar();
    toast(`Line endings set to ${next} (Ctrl+S to save)`);
  });

  $('status-wrap')?.addEventListener('click', () => {
    applyWordWrap(!state.wordWrap, true);
    toast(`Word Wrap ${state.wordWrap ? 'enabled' : 'disabled'}`);
  });

  $('status-language')?.addEventListener('click', openStatusLanguageModePicker);
  $('status-inline-bi')?.addEventListener('click', () => {
    applyInlineStyleSetting(!state.editorInlineStyles, true);
    toast(`Editor <b>/<strong>/<i>/<em> styling ${state.editorInlineStyles ? 'enabled' : 'disabled'}`);
  });
  $('status-proofing')?.addEventListener('click', triggerProofingReviewModal);

  $('modal-backdrop').addEventListener('click', (e) => {
    if (e.target === $('modal-backdrop')) {
      $('modal-card').classList.remove('modal-card-wide');
      closeModal();
    }
  });
}

function bindActivityBar() {
  document.querySelectorAll('.activity-btn[data-view]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const view = btn.dataset.view;
      if (state.activeView === view && !$('sidebar').classList.contains('hidden')) {
        $('sidebar').classList.add('hidden');
        $('sidebar-resizer').classList.add('hidden');
        return;
      }
      $('sidebar').classList.remove('hidden');
      $('sidebar-resizer').classList.remove('hidden');
      state.activeView = view;
      document.querySelectorAll('.activity-btn[data-view]').forEach((b) => b.classList.toggle('active', b.dataset.view === view));
      renderSidebar();
      if (view === 'library') {
        openLibraryTab();
      } else if (view === 'notes') {
        openNotesTab();
      } else if (view === 'git') {
        openGitTab();
      } else if (view === 'scan') {
        openScanOCRTab();
      } else if (view === 'help') {
        openHelpCenterTab();
      }
    });
  });
}

function bindBottomPanel() {
  document.querySelectorAll('.panel-tab').forEach((btn) => {
    btn.addEventListener('click', () => selectPanelTab(btn.dataset.panel));
  });
  $('status-problems').addEventListener('click', () => selectPanelTab('problems'));
  $('btn-clear-output').addEventListener('click', () => {
    state.outputLogs = [];
    $('panel-output').innerHTML = '';
  });
  $('btn-close-panel').addEventListener('click', () => {
    state.panelVisible = false;
    $('bottom-panel').classList.add('hidden');
    $('panel-resizer').classList.add('hidden');
  });
}

function bindResizers() {
  const dragH = (resizer, target, prop, minV, maxV, invert = false) => {
    resizer.addEventListener('mousedown', (e) => {
      e.preventDefault();
      const startPos = prop === 'width' ? e.clientX : e.clientY;
      const startSize = target.getBoundingClientRect()[prop];
      const onMove = (ev) => {
        const cur = prop === 'width' ? ev.clientX : ev.clientY;
        const delta = invert ? startPos - cur : cur - startPos;
        const next = Math.min(maxV, Math.max(minV, startSize + delta));
        target.style[prop] = `${next}px`;
      };
      const onUp = () => {
        window.removeEventListener('mousemove', onMove);
        window.removeEventListener('mouseup', onUp);
      };
      window.addEventListener('mousemove', onMove);
      window.addEventListener('mouseup', onUp);
    });
  };
  dragH($('sidebar-resizer'), $('sidebar'), 'width', 190, 520, false);
  dragH($('preview-resizer'), $('preview-pane'), 'width', 260, 820, true);
  dragH($('scripture-resizer'), $('scripture-pane'), 'width', 280, 680, true);
  dragH($('map-resizer'), $('map-pane'), 'width', 300, 760, true);
  dragH($('sources-resizer'), $('sources-pane'), 'width', 300, 760, true);
  dragH($('panel-resizer'), $('bottom-panel'), 'height', 90, 520, true);
}

// --- Command Palette & Fuzzy Quick Open (Ctrl+P / Ctrl+Shift+P / Ctrl+G) ---
let paletteItems = [];
let paletteIndex = 0;

function flattenProjectFiles(nodes, out = []) {
  for (const n of nodes || []) {
    if (n.isDir) flattenProjectFiles(n.children, out);
    else out.push({ path: n.path, name: n.name, ext: n.ext || '' });
  }
  return out;
}

function fuzzyScore(needle, haystack) {
  if (!needle) return 1;
  const n = needle.toLowerCase();
  const h = haystack.toLowerCase();
  const idx = h.indexOf(n);
  if (idx !== -1) return 1000 - idx * 2 - (h.length - n.length);
  let qi = 0, score = 0, streak = 0;
  for (let i = 0; i < h.length && qi < n.length; i++) {
    if (h[i] === n[qi]) {
      qi++;
      streak++;
      score += 10 + streak * 4;
    } else {
      streak = 0;
    }
  }
  return qi === n.length ? score : 0;
}

function buildCommandPaletteCommands() {
  const ctx = buildChromeContext();
  return [
    { label: 'Navigate: Search Everywhere (Shift+Shift)', kbd: 'Shift+Shift', run: () => ctx.openSearchEverywhere() },
    { label: 'Navigate: Recent Files Switcher', kbd: 'Ctrl+E', run: () => ctx.openRecentFiles() },
    { label: 'Navigate: File Structure / Outline', kbd: 'Ctrl+F12', run: () => ctx.openFileStructure() },
    { label: 'Edit: Intention Actions / Quick Fixes (Lightbulb)', kbd: 'Alt+Enter', run: () => ctx.triggerIntentions() },
    { label: 'Edit: Paste from Clipboard History Ring', kbd: 'Ctrl+Shift+Insert', run: () => ctx.openClipboardHistory() },
    { label: 'Selection: Expand Smart Structural Selection', kbd: 'Alt+Shift+Right', run: () => ctx.expandSmartSelection() },
    { label: 'Selection: Shrink Smart Structural Selection', kbd: 'Alt+Shift+Left', run: () => ctx.shrinkSmartSelection() },
    { label: 'File: Local History Timeline & Diffs (SQLite)', kbd: 'Alt+Shift+H', run: () => ctx.openLocalHistory() },
    { label: 'File: Local History — Put Named Label…', kbd: '', run: () => ctx.putLocalHistoryLabel() },
    { label: 'Edit: Spelling & Grammar Review (MS Word Wavy · F7)', kbd: 'F7', run: () => ctx.openProofingReview() },
    { label: 'View: Toggle Live Spelling & Grammar Wavy Underlines', kbd: '', run: () => ctx.toggleProofing() },
    { label: 'View: Toggle Editor Inline Bold/Italic (<b>/<strong>/<i>/<em>)', kbd: '', run: () => ctx.toggleInlineStyles() },
    { label: 'View: Toggle Sticky Scroll Scope Header', kbd: '', run: () => ctx.toggleStickyScroll() },
    { label: 'File: Save Active File', kbd: 'Ctrl+S', run: () => ctx.saveActive() },
    { label: 'File: Save All Modified Files', kbd: 'Ctrl+Shift+S', run: () => ctx.saveAll() },
    { label: 'File: Open Any File…', kbd: 'Ctrl+Shift+O', run: () => ctx.openAnyFileDialog() },
    { label: 'File: Open Project Folder…', kbd: 'Ctrl+O', run: () => ctx.openProjectDialog() },
    { label: 'Help: Comprehensive Help & Micropublisher Handbook', kbd: '', run: () => ctx.openHelpCenterTab('overview') },
    { label: 'Book: Build EPUB & Validate', kbd: 'Ctrl+Shift+B', run: () => ctx.buildEPUB() },
    { label: 'Book: Run Early Pre-Flight (Separate Rulelist)', kbd: '', run: () => ctx.validate() },
    { label: 'Book: Pre-Flight Rulelist Manager…', kbd: '', run: () => ctx.showPreflightRulelist() },
    { label: 'Book: Run W3C EPUBCheck on Built EPUB', kbd: '', run: () => ctx.runEPUBCheck() },
    { label: 'Problems: Jump to Next Error / Warning (Line & Col)', kbd: 'F8', run: () => ctx.jumpDiagnostic(1) },
    { label: 'Problems: Jump to Previous Error / Warning (Line & Col)', kbd: 'Shift+F8', run: () => ctx.jumpDiagnostic(-1) },
    { label: 'Book: Convert Active Markdown → EPUB 3 XHTML', kbd: '', run: () => ctx.convertActiveMarkdown() },
    { label: 'View: Toggle Live Preview (XHTML / Markdown)', kbd: 'Ctrl+Shift+V', run: () => ctx.togglePreview() },
    { label: 'View: Open Standalone Markdown Reader Tab', kbd: '', run: () => ctx.openMarkdownReaderTab() },
    { label: 'View: Toggle Word Wrap', kbd: 'Alt+Z', run: () => ctx.toggleWordWrap() },
    { label: 'View: Toggle Vertical Indent Guides', kbd: '', run: () => ctx.toggleIndentGuides() },
    { label: 'View: Whitespace — All (→ & ·)', kbd: '', run: () => ctx.setWhitespaceMode('all') },
    { label: 'View: Whitespace — Indentation & Trailing', kbd: '', run: () => ctx.setWhitespaceMode('boundary') },
    { label: 'View: Whitespace — Off', kbd: '', run: () => ctx.setWhitespaceMode('off') },
    { label: 'Edit: Delete Line(s)', kbd: 'Ctrl+Shift+K', run: () => ctx.deleteLine() },
    { label: 'Edit: Duplicate Line(s)', kbd: 'Ctrl+D', run: () => ctx.duplicateLine() },
    { label: 'Edit: Join Lines', kbd: 'Ctrl+Shift+J', run: () => ctx.joinLines() },
    { label: 'Edit: Indent Line(s)', kbd: 'Tab', run: () => ctx.indentLines() },
    { label: 'Edit: Outdent Line(s)', kbd: 'Shift+Tab', run: () => ctx.outdentLines() },
    { label: 'Edit: Move Line Up', kbd: 'Alt+Up', run: () => ctx.moveLineUp() },
    { label: 'Edit: Move Line Down', kbd: 'Alt+Down', run: () => ctx.moveLineDown() },
    { label: 'Edit: Toggle Line Comment', kbd: 'Ctrl+/', run: () => ctx.toggleComment() },
    { label: 'Line Ops: Sort Lines (A → Z)', kbd: '', run: () => ctx.sortLines(false) },
    { label: 'Line Ops: Sort Lines (Z → A)', kbd: '', run: () => ctx.sortLines(true) },
    { label: 'Line Ops: Remove Duplicate Lines', kbd: '', run: () => ctx.dedupeLines() },
    { label: 'Line Ops: Trim Trailing Whitespace', kbd: '', run: () => ctx.trimTrailingWS() },
    { label: 'Indent: Convert Tabs → Spaces', kbd: '', run: () => ctx.convertIndent('spaces') },
    { label: 'Indent: Convert Spaces → Tabs', kbd: '', run: () => ctx.convertIndent('tabs') },
    { label: 'Case: Transform to UPPERCASE', kbd: '', run: () => ctx.transformCase('upper') },
    { label: 'Case: Transform to lowercase', kbd: '', run: () => ctx.transformCase('lower') },
    { label: 'Case: Transform to Title Case (Editorial)', kbd: '', run: () => ctx.transformCase('title') },
    { label: 'Bookmark: Toggle Bookmark on Current Line', kbd: 'Ctrl+F2', run: () => ctx.toggleBookmark() },
    { label: 'Bookmark: Jump to Next Bookmark', kbd: 'F2', run: () => ctx.jumpBookmark(1) },
    { label: 'Bookmark: Jump to Previous Bookmark', kbd: 'Shift+F2', run: () => ctx.jumpBookmark(-1) },
    { label: 'Bookmark: Clear All Bookmarks in File', kbd: '', run: () => ctx.clearBookmarks() },
    { label: 'XHTML: Format (Motley Press Tab Style)', kbd: '', run: () => ctx.formatMotleyXHTML() },
    { label: 'Style Guide: Lint Smart Quotes & Ellipses', kbd: '', run: () => ctx.runTypographyLint() },
    { label: 'Style Guide: Auto-Fix Smart Quotes & Ellipses', kbd: '', run: () => ctx.runTypographyFix() },
    { label: 'Tools: Unicode Character Map (Hyperglot)', kbd: '', run: () => ctx.openCharMapTab() },
    { label: 'Tools: Go RE2 Regex Lab & Saved Catalogue', kbd: '', run: () => ctx.openRegexLabTab() },
    { label: 'Tools: Editor Font Studio (Monospace)', kbd: '', run: () => ctx.showFontPicker() },
    { label: 'Tools: Library (EPUB & PDF)', kbd: '', run: () => ctx.openLibraryTab() },
    { label: 'Tools: Studio Notes (OneNote-Style)', kbd: '', run: () => ctx.openNotesTab() },
    { label: 'File: New Casual / Ad-Hoc Scratch File (No Project Needed)', kbd: 'Ctrl+Alt+N', run: () => ctx.newScratchFile('.txt') },
    { label: 'File: Save Active File As…', kbd: 'Ctrl+Shift+Alt+S', run: () => ctx.saveActiveAs() },
    { label: 'Editor: Change File Type / Syntax Highlighting Mode…', kbd: '', run: () => ctx.openSyntaxModePicker() },
    { label: 'Tools: ONIX for Books 3.0 Feed Generator', kbd: '', run: () => ctx.openONIXTab() },
    { label: 'Sigil: Book Reports Dashboard (Words, CSS, Images, Chars, Links)', kbd: '', run: () => ctx.openSigilToolsTab('reports') },
    { label: 'Sigil: Saved Regex Searches & Chained Cleanup Pipelines', kbd: '', run: () => ctx.openSigilToolsTab('searches') },
    { label: 'Sigil: Quick Clips Palette (Wrap Selection $1)', kbd: 'Ctrl+Alt+C', run: () => ctx.openQuickClips() },
    { label: 'Sigil: Auto-Rebuild TOC (nav.xhtml + toc.ncx) & Semantics', kbd: '', run: () => ctx.openSigilToolsTab('toc') },
    { label: 'Sigil: Split Chapter at Cursor', kbd: 'Ctrl+Enter', run: () => ctx.splitChapterAtCursor() },
    { label: 'Sigil: Merge Selected Chapters', kbd: '', run: () => ctx.openSigilToolsTab('split-merge') },
    { label: 'Vellum & Atticus: Book Style Gallery & WYSIWYG Clean CSS Designer', kbd: '', run: () => ctx.openVellumStudioTab('styles') },
    { label: 'Atticus: Print Interior @page & Two-Page Spread Designer', kbd: '', run: () => ctx.openVellumStudioTab('print') },
    { label: 'Atticus: Writing Goals, Streaks & Chapter Pacing Chart', kbd: '', run: () => ctx.openVellumStudioTab('goals') },
    { label: 'Atticus: Footnote → Backmatter Endnotes Converter', kbd: '', run: () => ctx.openVellumStudioTab('endnotes') },
    { label: 'Vellum: Front & Back Matter Element Wizards', kbd: '', run: () => ctx.openVellumStudioTab('elements') },
    { label: 'Vellum: Special Content Blocks (SMS, Letters, Newspapers, Callouts)', kbd: '', run: () => ctx.openVellumStudioTab('blocks') },
    { label: 'Vellum: Store-Specific EPUB Build Profiles (KDP / Apple / Kobo / Direct)', kbd: '', run: () => ctx.openVellumStudioTab('stores') },
    { label: 'Tools: PDF Toolkit', kbd: '', run: () => ctx.openPDFToolkitTab() },
    { label: 'Tools: Scan & OCR', kbd: '', run: () => ctx.openScanOCRTab() },
    { label: 'Tools: Multi-Language Dictionaries', kbd: '', run: () => ctx.openDictionariesTab() },
    { label: 'Tools: Git & GitHub Source Control', kbd: '', run: () => ctx.openGitTab() },
    { label: 'Tools: Ebookbuild Studio Shell (Git, Fossil, cd/ls/dir/mkdir)', kbd: 'Ctrl+`', run: () => ctx.selectPanelTab('shell') },
    { label: 'Insert: Vellum-Style Drop Caps & Fleuron Gallery', kbd: 'Ctrl+Alt+O', run: () => ctx.openOrnamentsGallery() },
    { label: 'Tools: Focus Music & Recommended Reading Guide', kbd: '', run: () => ctx.openHelpCenterTab('music-reading') },
    { label: 'Theme (Dark): Catppuccin Mocha', kbd: '', run: () => ctx.setTheme('catppuccin-mocha') },
    { label: 'Theme (Dark): Dracula Classic (Free)', kbd: '', run: () => ctx.setTheme('dracula') },
    { label: 'Theme (Dark): Dracula Soft (Free)', kbd: '', run: () => ctx.setTheme('dracula-soft') },
    { label: 'Theme (Dark): Everforest Dark', kbd: '', run: () => ctx.setTheme('everforest-dark') },
    { label: 'Theme (Dark): Gruvbox Dark', kbd: '', run: () => ctx.setTheme('gruvbox-dark') },
    { label: 'Theme (Dark): Kanagawa Wave', kbd: '', run: () => ctx.setTheme('kanagawa') },
    { label: 'Theme (Dark): Monokai Classic', kbd: '', run: () => ctx.setTheme('monokai') },
    { label: 'Theme (Dark): Motley Press Dark (Default)', kbd: '', run: () => ctx.setTheme('motley-dark') },
    { label: 'Theme (Dark): Nord', kbd: '', run: () => ctx.setTheme('nord') },
    { label: 'Theme (Dark): One Dark Pro', kbd: '', run: () => ctx.setTheme('one-dark') },
    { label: 'Theme (Dark): Rosé Pine', kbd: '', run: () => ctx.setTheme('rose-pine') },
    { label: 'Theme (Dark): Solarized Dark', kbd: '', run: () => ctx.setTheme('solarized-dark') },
    { label: 'Theme (Dark): Tokyo Night', kbd: '', run: () => ctx.setTheme('tokyo-night') },
    { label: 'Theme (Light): Alucard Classic (Free)', kbd: '', run: () => ctx.setTheme('alucard') },
    { label: 'Theme (Custom): Custom Themes Studio (Create / Import JSON)…', kbd: '', run: () => ctx.showCustomThemesModal() },
    { label: 'Theme (Light): Catppuccin Latte', kbd: '', run: () => ctx.setTheme('catppuccin-latte') },
    { label: 'Theme (Light): Motley Press Light', kbd: '', run: () => ctx.setTheme('motley-light') },
    { label: 'Theme (Light): Solarized Light', kbd: '', run: () => ctx.setTheme('solarized-light') },
  ];
}

function closeCommandPalette() {
  $('cmd-palette-backdrop')?.classList.add('hidden');
}

function renderCommandPaletteList() {
  const input = $('cmd-palette-input');
  const modeEl = $('cmd-palette-mode');
  const listEl = $('cmd-palette-list');
  if (!input || !listEl) return;

  const raw = input.value;
  if (raw.startsWith(':')) {
    if (modeEl) modeEl.textContent = 'Go to Line';
    const num = parseInt(raw.slice(1).trim(), 10);
    const tab = getActiveTab();
    const total = tab && !tab.isBinary ? tab.content.split('\n').length : 0;
    paletteItems = Number.isFinite(num) && num > 0
      ? [{ label: `Jump to Line ${Math.min(num, Math.max(1, total))}`, sub: total ? `of ${total} lines in ${tab.name}` : '', kbd: 'Enter', run: () => jumpToEditorLine(num) }]
      : [{ label: `Type a line number (1–${Math.max(1, total)})`, sub: tab ? tab.name : 'No active file', kbd: '', run: () => {} }];
  } else if (raw.startsWith('>')) {
    if (modeEl) modeEl.textContent = 'Command';
    const q = raw.slice(1).trim();
    const cmds = buildCommandPaletteCommands();
    paletteItems = cmds
      .map((c) => ({ ...c, _score: fuzzyScore(q, c.label) }))
      .filter((c) => c._score > 0)
      .sort((a, b) => b._score - a._score)
      .slice(0, 40);
  } else {
    if (modeEl) modeEl.textContent = 'Quick Open';
    const q = raw.trim();
    const seen = new Set();
    const files = [];
    for (const t of state.openTabs) {
      if (!t.kind || t.kind === 'file') {
        seen.add(t.path);
        files.push({ path: t.path, name: t.name, ext: t.ext || '', open: true });
      }
    }
    if (state.project?.tree) {
      for (const f of flattenProjectFiles(state.project.tree)) {
        if (!seen.has(f.path)) {
          seen.add(f.path);
          files.push(f);
        }
      }
    }
    paletteItems = files
      .map((f) => ({
        icon: getFileIconHTML(f.name, false),
        label: f.name,
        sub: f.path !== f.name ? f.path : (f.open ? 'Open tab' : ''),
        kbd: f.open ? 'Open' : '',
        run: () => openFile(f.path),
        _score: fuzzyScore(q, `${f.name} ${f.path}`) + (f.open ? 50 : 0),
      }))
      .filter((f) => f._score > 0)
      .sort((a, b) => b._score - a._score)
      .slice(0, 50);
  }

  paletteIndex = Math.min(paletteIndex, Math.max(0, paletteItems.length - 1));
  if (!paletteItems.length) {
    listEl.innerHTML = '<div class="cmd-palette-empty">No matching files or commands.</div>';
    return;
  }

  listEl.innerHTML = paletteItems.map((it, idx) => `
    <div class="cmd-palette-item ${idx === paletteIndex ? 'active' : ''}" data-pal-idx="${idx}">
      ${it.icon || ''}
      <span class="cmd-palette-item-main">${escapeHTML(it.label)}${it.sub ? `<span class="cmd-palette-item-sub">${escapeHTML(it.sub)}</span>` : ''}</span>
      ${it.kbd ? `<span class="cmd-palette-item-kbd">${escapeHTML(it.kbd)}</span>` : ''}
    </div>
  `).join('');

  listEl.querySelectorAll('.cmd-palette-item').forEach((row) => {
    row.addEventListener('click', () => {
      const item = paletteItems[Number(row.dataset.palIdx)];
      closeCommandPalette();
      if (item && item.run) item.run();
    });
  });
}

function openCommandPalette(prefix = '') {
  const bd = $('cmd-palette-backdrop');
  const inp = $('cmd-palette-input');
  if (!bd || !inp) return;
  bd.classList.remove('hidden');
  inp.value = prefix;
  paletteIndex = 0;
  renderCommandPaletteList();
  inp.focus();
  inp.setSelectionRange(inp.value.length, inp.value.length);
}

function bindCommandPalette() {
  const bd = $('cmd-palette-backdrop');
  const inp = $('cmd-palette-input');
  if (!bd || !inp) return;
  bd.addEventListener('click', (e) => {
    if (e.target === bd) closeCommandPalette();
  });
  inp.addEventListener('input', () => {
    paletteIndex = 0;
    renderCommandPaletteList();
  });
  inp.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      closeCommandPalette();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (paletteItems.length) {
        paletteIndex = (paletteIndex + 1) % paletteItems.length;
        renderCommandPaletteList();
        $('cmd-palette-list')?.querySelector('.active')?.scrollIntoView({ block: 'nearest' });
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (paletteItems.length) {
        paletteIndex = (paletteIndex - 1 + paletteItems.length) % paletteItems.length;
        renderCommandPaletteList();
        $('cmd-palette-list')?.querySelector('.active')?.scrollIntoView({ block: 'nearest' });
      }
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const item = paletteItems[paletteIndex];
      closeCommandPalette();
      if (item && item.run) item.run();
    }
  });
}

function bindKeyboardShortcuts() {
  // JetBrains Shift+Shift (double-tap Shift within 360ms, ignoring Shift+Key combos)
  let lastShiftTap = 0;
  let shiftClean = false;
  window.addEventListener('keyup', (e) => {
    if (e.key === 'Shift' && shiftClean) {
      const now = Date.now();
      if (now - lastShiftTap < 360) {
        lastShiftTap = 0;
        triggerSearchEverywhere();
      } else {
        lastShiftTap = now;
      }
      shiftClean = false;
    }
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Shift') {
      if (!e.repeat && !e.ctrlKey && !e.altKey && !e.metaKey) shiftClean = true;
    } else {
      shiftClean = false;
    }

    if (e.key === 'Escape' && document.getElementById('ide-popup-backdrop')) {
      e.preventDefault();
      dismissIDEPopups();
      return;
    }
    if (e.key === 'Escape' && !$('cmd-palette-backdrop')?.classList.contains('hidden')) {
      e.preventDefault();
      closeCommandPalette();
      return;
    }
    if (e.key === 'Escape' && state.previewFullscreen) {
      e.preventDefault();
      setPreviewFullscreen(false);
      return;
    }
    // JetBrains Alt+Enter Intention Actions / Quick Fix
    if (e.altKey && !e.ctrlKey && !e.metaKey && e.key === 'Enter') {
      e.preventDefault();
      triggerIntentionActions();
      return;
    }
    // Sigil Split Chapter at Cursor (Ctrl+Enter in XHTML/HTML editor)
    if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key === 'Enter') {
      const tab = getActiveTab();
      const inp = $('code-input');
      if (tab && (!tab.kind || tab.kind === 'file') && (tab.ext === '.xhtml' || tab.ext === '.html') && document.activeElement === inp) {
        e.preventDefault();
        handleSplitChapterAtCursor();
        return;
      }
    }
    // Sigil Quick Clips Palette (Ctrl+Alt+C)
    if ((e.ctrlKey || e.metaKey) && e.altKey && !e.shiftKey && e.key.toLowerCase() === 'c') {
      e.preventDefault();
      openQuickClipsPalette();
      return;
    }
    // Casual / Ad-Hoc Scratch File (Ctrl+Alt+N)
    if ((e.ctrlKey || e.metaKey) && e.altKey && !e.shiftKey && e.key.toLowerCase() === 'n') {
      e.preventDefault();
      createAdHocScratchFile('.txt', '');
      return;
    }
    // Save As... (Ctrl+Shift+Alt+S)
    if ((e.ctrlKey || e.metaKey) && e.altKey && e.shiftKey && e.key.toLowerCase() === 's') {
      e.preventDefault();
      saveActiveTabAs();
      return;
    }
    // JetBrains Smart Selection Expand / Shrink (Alt+Shift+Right / Left)
    if (e.altKey && e.shiftKey && !e.ctrlKey && !e.metaKey && e.key === 'ArrowRight') {
      e.preventDefault();
      const tab = getActiveTab();
      const desc = expandSmartSelection($('code-input'), tab?.ext || '');
      if (desc) { updateCursorPosition(); toast(`Selected: ${desc}`); }
      return;
    }
    if (e.altKey && e.shiftKey && !e.ctrlKey && !e.metaKey && e.key === 'ArrowLeft') {
      e.preventDefault();
      const desc = shrinkSmartSelection($('code-input'));
      if (desc) { updateCursorPosition(); toast(`Shrunk to: ${desc}`); }
      return;
    }
    // JetBrains Local History Timeline (Alt+Shift+H)
    if (e.altKey && e.shiftKey && !e.ctrlKey && !e.metaKey && e.key.toLowerCase() === 'h') {
      e.preventDefault();
      triggerOpenLocalHistory();
      return;
    }
    // JetBrains File Structure Popup (Ctrl+F12)
    if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key === 'F12') {
      e.preventDefault();
      triggerFileStructure();
      return;
    }
    // JetBrains Clipboard History Ring (Ctrl+Shift+Insert)
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'Insert') {
      e.preventDefault();
      triggerClipboardHistory();
      return;
    }
    // Universal Reset Zoom (Ctrl+0 / Cmd+0) and Zoom In/Out (Ctrl+= / Ctrl+- and Cmd+= / Cmd+-)
    if ((e.ctrlKey || e.metaKey) && !e.altKey && (e.key === '0' || e.key === '=' || e.key === '+' || e.key === '-')) {
      const tab = getActiveTab();
      const isReset = e.key === '0';
      const dir = (e.key === '=' || e.key === '+') ? 1 : -1;
      if (tab && typeof tab._resetZoom === 'function') {
        e.preventDefault();
        if (isReset) { tab._resetZoom(); toast('Zoom reset to 100%'); }
        else tab._stepZoom?.(dir);
        return;
      }
      if (state.previewVisible) {
        e.preventDefault();
        state.previewZoom = isReset ? 100 : Math.min(200, Math.max(50, (state.previewZoom || 100) + dir * 10));
        applyPreviewViewportAndZoom();
        if (isReset) toast('Preview zoom reset to 100%');
        return;
      }
      if (isReset) {
        e.preventDefault();
        document.documentElement.style.setProperty('--editor-font-size', '13.5px');
        toast('Editor zoom reset to 100%');
        return;
      }
    }
    // macOS Cmd+, opens Settings (also Ctrl+, on Windows/Linux)
    if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key === ',') {
      e.preventDefault();
      switchSidebarView('settings');
      return;
    }
    if (e.key === 'F3') {
      e.preventDefault();
      if (findReplaceCtrl?.isOpen()) {
        findReplaceCtrl.step(e.shiftKey ? -1 : 1);
      } else {
        openFindWidget(false);
      }
      return;
    }
    if (e.key === 'F7') {
      e.preventDefault();
      triggerProofingReviewModal();
      return;
    }
    if (e.key === 'F8') {
      e.preventDefault();
      jumpDiagnostic(e.shiftKey ? -1 : 1);
      return;
    }
    if (e.key === 'F2') {
      e.preventDefault();
      if (e.ctrlKey || e.metaKey) {
        toggleLineBookmark(0);
      } else {
        jumpToBookmark(e.shiftKey ? -1 : 1);
      }
      return;
    }
    const active = getActiveTab();
    if (active && (active.kind === 'epub-reader' || active.kind === 'pdf-reader' || active.kind === 'md-reader' || active.kind === 'image-preview' || active.kind === 'cbz-reader' || active.kind === 'xps-reader') && active._onKey) {
      if (['ArrowLeft', 'ArrowRight', 'PageUp', 'PageDown', 'Escape'].includes(e.key)) {
        active._onKey(e);
        return;
      }
    }
    if (e.key === 'F1') {
      e.preventDefault();
      const input = $('code-input');
      const tabNow = getActiveTab();
      const isXHTMLTab = tabNow && /\.(?:xhtml|html|htm|xml)$/i.test(tabNow.ext || tabNow.name || '');
      if (isXHTMLTab && input) {
        const tagName = extractTagNameAtCursor(input.value || '', input.selectionStart || 0);
        const tagEntry = lookupEPUBTag(tagName);
        if (tagEntry) {
          const r = input.getBoundingClientRect();
          showXHTMLTagDocCard(tagName, tagEntry, { left: r.left + 40, top: r.top + 40 });
          return;
        }
      }
      const word = extractCSSWordAtCursor(input?.value || '', input?.selectionStart || 0);
      const entry = lookupCSSProperty(word);
      if (entry && input) {
        const r = input.getBoundingClientRect();
        showCSSDocCard(entry, { left: r.left + 40, top: r.top + 40 });
      } else if (isXHTMLTab) {
        openHelpCenterTab('epub-tags');
      } else {
        openCSSRefTab();
      }
      return;
    }
    if (e.key === 'F11') {
      e.preventDefault();
      api.windowToggleFullscreen().catch(() => {});
      return;
    }
    if (e.altKey && !e.ctrlKey && !e.metaKey && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      applyWordWrap(!state.wordWrap, true);
      toast(`Word Wrap ${state.wordWrap ? 'enabled' : 'disabled'}`);
      return;
    }
    const mod = e.ctrlKey || e.metaKey;
    if (!mod) return;
    if (e.code === 'Space') {
      e.preventDefault();
      triggerCSSSuggestOrDoc();
      return;
    }
    const k = e.key.toLowerCase();
    if (k === 'p' && e.altKey && !e.shiftKey) {
      e.preventDefault();
      openUniversalPrintDialog({ tab: getActiveTab(), openModal, closeModal, toast });
    } else if (k === 'p' && e.shiftKey) {
      e.preventDefault();
      openCommandPalette('>');
    } else if (k === 'p' && !e.shiftKey) {
      e.preventDefault();
      const activeT = getActiveTab();
      // In reader/preview/media/help tabs, Ctrl+P opens the Universal Print Dialogue directly (just like Acrobat/Chrome)!
      if (activeT && activeT.kind && activeT.kind !== 'file') {
        openUniversalPrintDialog({ tab: activeT, openModal, closeModal, toast });
      } else {
        openCommandPalette('');
      }
    } else if (k === 'g' && !e.shiftKey) {
      e.preventDefault();
      openCommandPalette(':');
    } else if (k === 'f' && !e.shiftKey) {
      e.preventDefault();
      if (state.previewFullscreen || (document.activeElement && $('preview-pane')?.contains(document.activeElement))) {
        previewFindCtrl?.open('');
      } else {
        openFindWidget(false);
      }
    } else if (k === 'h' && !e.shiftKey) {
      e.preventDefault();
      openFindWidget(true);
    } else if (k === 's' && !e.shiftKey) {
      e.preventDefault();
      saveActiveTab();
    } else if (k === 's' && e.shiftKey) {
      e.preventDefault();
      saveAllTabs();
    } else if (k === 'n' && !e.shiftKey) {
      e.preventDefault();
      showNewProjectModal();
    } else if (k === 'o' && e.shiftKey) {
      e.preventDefault();
      handleOpenAnyFileDialog();
    } else if (k === 'o' && !e.shiftKey) {
      e.preventDefault();
      handleOpenProjectDialog();
    } else if (k === 'w' && !e.shiftKey) {
      e.preventDefault();
      if (state.activeTabPath) closeTab(state.activeTabPath);
    } else if (k === 'b' && e.altKey && !e.shiftKey) {
      e.preventDefault();
      $('btn-toggle-scripture')?.click();
    } else if (k === 'm' && e.altKey && !e.shiftKey) {
      e.preventDefault();
      $('btn-toggle-map')?.click();
    } else if (k === 'c' && e.altKey && !e.shiftKey) {
      e.preventDefault();
      $('btn-toggle-sources')?.click();
    } else if (k === 'r' && e.altKey && !e.shiftKey) {
      e.preventDefault();
      insertNextCitationAtCursor();
    } else if (k === 'l' && e.altKey && !e.shiftKey) {
      e.preventDefault();
      wrapSelectionWithLanguageHotkey();
    } else if (k === 's' && e.altKey && !e.shiftKey) {
      e.preventDefault();
      openLiveEPUBSimulatorTab();
    } else if (k === 'd' && e.altKey && !e.shiftKey) {
      e.preventDefault();
      applyDropCapSmallCapsLeadIn();
    } else if (k === 't' && e.altKey && !e.shiftKey) {
      e.preventDefault();
      triggerTableGridPicker(340, 140);
    } else if (k === 'b' && !e.shiftKey) {
      e.preventDefault();
      $('btn-toggle-sidebar').click();
    } else if (k === 'b' && e.shiftKey) {
      e.preventDefault();
      handleBuildEPUB();
    } else if (k === 'v' && e.shiftKey) {
      e.preventDefault();
      $('btn-toggle-preview').click();
    } else if (k === 'j') {
      e.preventDefault();
      $('btn-toggle-panel').click();
    } else if (k === 'e' && e.shiftKey) {
      e.preventDefault();
      switchSidebarView('explorer');
    } else if (k === 'e' && !e.shiftKey) {
      e.preventDefault();
      triggerRecentFiles();
    } else if (k === 'f' && e.shiftKey) {
      e.preventDefault();
      switchSidebarView('search');
      setTimeout(() => $('search-input')?.focus(), 0);
    } else if (e.altKey && k === 'm') {
      e.preventDefault();
      codeCommentsCtrl?.promptAddCommentAtSelection();
    } else if (e.altKey && k === 'o') {
      e.preventDefault();
      openOrnamentsGallery();
    } else if (e.key === '`' || e.code === 'Backquote') {
      e.preventDefault();
      selectPanelTab('shell');
    } else if (k === 'd' && !e.shiftKey) {
      e.preventDefault();
      duplicateEditorLine();
    } else if (e.key === '/') {
      e.preventDefault();
      toggleEditorComment();
    }
  });
}

// --- Shared Cross-Project Page Templates (About the Author, Imprint, Publisher, Indicia) ---

async function showSharedTemplatesModal() {
  let templates = [];
  try {
    templates = (await api.listPageTemplates()) || [];
  } catch (err) {
    toast(`Failed to load shared templates: ${err}`);
    return;
  }
  const hasProj = Boolean(state.project);
  $('modal-card').classList.add('modal-card-wide');
  openModal(`
    <h3>📄 Shared Cross-Project Page Templates (SQLite)</h3>
    <p class="mini-card-sub" style="margin-bottom:10px">Reuse standard pages — such as <code>abouttheauthor.xhtml</code>, imprint catalogues, publisher colophons, and indicia — across every book project. Placeholders <code>{{TITLE}}</code>, <code>{{AUTHOR}}</code>, <code>{{PUBLISHER}}</code>, <code>{{ISBN}}</code>, <code>{{YEAR}}</code>, <code>{{LANG}}</code>, and <code>{{CSS_HREF}}</code> auto-fill from the active project’s <code>metadata.json</code>.</p>
    <div style="display:flex;gap:6px;margin-bottom:10px;flex-wrap:wrap">
      ${getActiveTab() && !getActiveTab().isBinary ? '<button type="button" class="btn btn-primary" id="tpl-save-current">+ Save Active Page as Shared Template</button>' : ''}
      <button type="button" class="btn" id="tpl-new-blank">+ New Custom Template</button>
    </div>
    <div style="max-height:52vh;overflow-y:auto;display:flex;flex-direction:column;gap:8px" id="tpl-list-host">
      ${templates.map((t) => `
        <div class="mini-card" data-tpl-id="${t.id}">
          <div class="mini-card-head">
            <span><strong>${escapeHTML(t.name)}</strong> <span class="lib-val-pill muted">${escapeHTML(t.category)}</span></span>
            <span class="mini-card-sub"><code>${escapeHTML(t.defaultFilename)}</code></span>
          </div>
          ${t.description ? `<div class="mini-card-sub" style="margin:4px 0 6px">${escapeHTML(t.description)}</div>` : ''}
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            ${hasProj ? `<button type="button" class="btn btn-sm btn-primary" data-tpl-apply="${t.id}">+ Insert into Current Book</button>` : '<span class="mini-card-sub">Open a book project to insert</span>'}
            <button type="button" class="btn btn-sm" data-tpl-edit="${t.id}">Edit</button>
            <button type="button" class="btn btn-sm" data-tpl-del="${t.id}">Delete</button>
          </div>
        </div>
      `).join('') || '<div class="mini-card-sub">No shared templates saved yet.</div>'}
    </div>
    <div class="modal-footer">
      <button type="button" class="btn" id="tpl-close">Close</button>
    </div>
  `);

  $('tpl-close')?.addEventListener('click', () => {
    $('modal-card').classList.remove('modal-card-wide');
    closeModal();
  });
  $('tpl-save-current')?.addEventListener('click', () => {
    $('modal-card').classList.remove('modal-card-wide');
    closeModal();
    saveActiveFileAsTemplate();
  });
  $('tpl-new-blank')?.addEventListener('click', () => {
    openTemplateEditorModal({ name: '', category: 'Imprint', defaultFilename: 'imprint.xhtml', language: 'en-GB', description: '', content: '' });
  });

  $('tpl-list-host')?.querySelectorAll('[data-tpl-apply]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const tpl = templates.find((x) => x.id === Number(btn.dataset.tplApply));
      if (!tpl) return;
      const fn = window.prompt(`Filename to create inside active project:`, tpl.defaultFilename);
      if (!fn || !fn.trim()) return;
      const addSpine = window.confirm(`Also append “${tpl.name}” (${fn.trim()}) to metadata.json spine?`);
      try {
        const relPath = await api.applyPageTemplateToProject(tpl.id, fn.trim(), addSpine);
        $('modal-card').classList.remove('modal-card-wide');
        closeModal();
        const ps = await api.openProject(state.project.path);
        await applyProjectState(ps);
        await openFile(relPath);
        toast(`Inserted shared template “${tpl.name}” → ${relPath}`);
      } catch (err) {
        toast(`Apply template failed: ${err}`);
      }
    });
  });

  $('tpl-list-host')?.querySelectorAll('[data-tpl-edit]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tpl = templates.find((x) => x.id === Number(btn.dataset.tplEdit));
      if (tpl) openTemplateEditorModal(tpl);
    });
  });

  $('tpl-list-host')?.querySelectorAll('[data-tpl-del]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const tpl = templates.find((x) => x.id === Number(btn.dataset.tplDel));
      if (!tpl || !window.confirm(`Delete shared template “${tpl.name}”?`)) return;
      await api.deletePageTemplate(tpl.id).catch(() => {});
      showSharedTemplatesModal();
    });
  });
}

function openTemplateEditorModal(tpl) {
  $('modal-card').classList.add('modal-card-wide');
  openModal(`
    <h3>${tpl.id ? 'Edit Shared Page Template' : 'Save Shared Cross-Project Page Template'}</h3>
    <form id="tpl-edit-form">
      <div class="field-row">
        <div class="field"><label>Template Name</label><input type="text" name="name" required value="${escapeHTML(tpl.name || '')}" placeholder="e.g. About Virginia Moriconi"/></div>
        <div class="field"><label>Category</label>
          <select name="category">
            ${['Author Bio', 'Imprint', 'Publisher', 'Indicia / Colophon', 'Back Matter', 'Front Matter', 'Custom'].map((c) => `<option value="${c}" ${tpl.category === c ? 'selected' : ''}>${c}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="field-row">
        <div class="field"><label>Default Filename</label><input type="text" name="defaultFilename" required value="${escapeHTML(tpl.defaultFilename || 'page.xhtml')}" placeholder="abouttheauthor.xhtml"/></div>
        <div class="field"><label>Language (BCP-47)</label><input type="text" name="language" value="${escapeHTML(tpl.language || 'en-GB')}"/></div>
      </div>
      <div class="field"><label>Short Description</label><input type="text" name="description" value="${escapeHTML(tpl.description || '')}" placeholder="When &amp; where to reuse this page…"/></div>
      <div class="field"><label>XHTML / Markdown Content</label><textarea name="content" rows="12" style="font-family:var(--editor-font-family);font-size:11.5px">${escapeHTML(tpl.content || '')}</textarea></div>
      <div class="modal-footer">
        <button type="button" class="btn" id="tpl-ed-cancel">Back</button>
        <button type="submit" class="btn btn-primary">Save Shared Template</button>
      </div>
    </form>
  `);
  $('tpl-ed-cancel')?.addEventListener('click', showSharedTemplatesModal);
  $('tpl-edit-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    try {
      await api.savePageTemplate({
        id: tpl.id || 0,
        name: fd.get('name'),
        slug: tpl.slug || '',
        category: fd.get('category'),
        defaultFilename: fd.get('defaultFilename'),
        language: fd.get('language'),
        description: fd.get('description'),
        content: fd.get('content'),
      });
      toast(`Saved shared template “${fd.get('name')}”`);
      showSharedTemplatesModal();
    } catch (err) {
      toast(`Save template failed: ${err}`);
    }
  });
}

function saveActiveFileAsTemplate() {
  const tab = getActiveTab();
  if (!tab || tab.isBinary || (tab.kind && tab.kind !== 'file')) {
    toast('Open an XHTML or Markdown page first to save it as a shared template');
    return;
  }
  const baseName = (tab.name || 'page.xhtml');
  const guessTitle = baseName.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').replace(/\b\w/g, (m) => m.toUpperCase());
  openTemplateEditorModal({
    id: 0,
    name: guessTitle,
    category: /author/i.test(baseName) ? 'Author Bio' : /imprint/i.test(baseName) ? 'Imprint' : /indicia|copyright/i.test(baseName) ? 'Indicia / Colophon' : 'Publisher',
    defaultFilename: baseName,
    language: getEffectiveLocaleForTab(tab) || 'en-GB',
    description: `Saved from ${tab.path}`,
    content: tab.content || '',
  });
}

// --- Auto-Numbered Citations & References (XHTML cit-N/ref-N & Markdown [^N]) ---

function insertNextCitationAtCursor() {
  const ed = $('code-input');
  const tab = getActiveTab();
  if (!ed || !tab || tab.isBinary || (tab.kind && tab.kind !== 'file')) {
    toast('Open an XHTML or Markdown chapter first');
    return;
  }
  const text = ed.value || '';
  const caret = ed.selectionStart || 0;
  const isMD = /\.(?:md|markdown)$/i.test(tab.ext || tab.name || '');

  if (isMD) {
    let maxN = 0;
    for (const m of text.matchAll(/\[\^(\d+)\]/g)) {
      const n = parseInt(m[1], 10);
      if (n > maxN) maxN = n;
    }
    const nextN = maxN + 1;
    const callout = `[^${nextN}]`;
    const defLine = `\n\n[^${nextN}]: Reference ${nextN} — Author, *Title* (Year), p. .`;
    const updated = text.slice(0, caret) + callout + text.slice(ed.selectionEnd || caret) + defLine;
    ed.focus();
    ed.setSelectionRange(0, text.length);
    if (!document.execCommand || !document.execCommand('insertText', false, updated)) {
      ed.value = updated;
    }
    ed.setSelectionRange(caret + callout.length, caret + callout.length);
    ed.dispatchEvent(new Event('input', { bubbles: true }));
    toast(`Inserted Markdown footnote [^${nextN}] and bottom definition (Ctrl+Z to undo)`);
    return;
  }

  // XHTML bidirectional citation callout + bottom reference paragraph
  let maxN = 0;
  for (const m of text.matchAll(/\b(?:cit|ref)-(\d+)\b/gi)) {
    const n = parseInt(m[1], 10);
    if (n > maxN) maxN = n;
  }
  const nextN = maxN + 1;
  const callout = `<a id="cit-${nextN}" href="#ref-${nextN}"><sup>${nextN}</sup></a>`;
  const refBlock = `\n\t<p class="noindent ref top"><a id="ref-${nextN}" href="#cit-${nextN}">${nextN}.</a> Reference note…</p>\n`;

  let next = text.slice(0, caret) + callout + text.slice(ed.selectionEnd || caret);
  const bodyCloseIdx = next.search(/<\/body\s*>/i);
  if (bodyCloseIdx >= 0) {
    const hasHR = /<hr\b[^>]*\/?>/i.test(next.slice(Math.max(0, bodyCloseIdx - 4000), bodyCloseIdx));
    const prefix = hasHR ? '' : '\n\t<hr />\n';
    next = next.slice(0, bodyCloseIdx) + prefix + refBlock + next.slice(bodyCloseIdx);
  } else {
    next += refBlock;
  }
  ed.focus();
  ed.setSelectionRange(0, text.length);
  if (!document.execCommand || !document.execCommand('insertText', false, next)) {
    ed.value = next;
  }
  ed.setSelectionRange(caret + callout.length, caret + callout.length);
  ed.dispatchEvent(new Event('input', { bubbles: true }));
  toast(`Inserted citation #${nextN} (cit-${nextN} ↔ ref-${nextN}) — Ctrl+Z to undo`);
}

async function renumberActiveFileReferences() {
  const ed = $('code-input');
  const tab = getActiveTab();
  if (!ed || !tab || tab.isBinary || (tab.kind && tab.kind !== 'file')) {
    toast('Open an XHTML or Markdown chapter first');
    return;
  }
  try {
    const res = await api.renumberDocumentReferences(ed.value || '', tab.ext || '.xhtml');
    if (res && typeof res.content === 'string' && res.content !== ed.value) {
      const oldScroll = ed.scrollTop;
      ed.focus();
      ed.setSelectionRange(0, ed.value.length);
      if (!document.execCommand || !document.execCommand('insertText', false, res.content)) {
        ed.value = res.content;
      }
      ed.scrollTop = oldScroll;
      ed.dispatchEvent(new Event('input', { bubbles: true }));
    }
    toast(res?.summary || 'Checked references');
  } catch (err) {
    toast(`Renumber references failed: ${err}`);
  }
}

function wrapProofIssueWithLang(issue, langCode) {
  if (!issue || !langCode) return;
  const code = String(langCode).trim();
  if (!code) return;
  const replacement = `<span xml:lang="${code}">${issue.text}</span>`;
  applyProofingReplacement(issue, replacement);
  toast(`Tagged “${issue.text}” as ${code} (<span xml:lang="${code}">)`);
}

async function switchActiveFileProofLang(langCode, langName) {
  const tab = getActiveTab();
  if (!tab || !langCode) return;
  const norm = String(tab.path || '').replace(/\\/g, '/').replace(/^\.\//, '');
  if (state.project && norm) {
    state.fileLocales = { ...(state.fileLocales || {}), [norm]: langCode };
    try { await api.setFileLocale(norm, langCode); } catch (_) {}
  } else {
    state.proofingLang = langCode;
  }
  updateStatusFileLocalePill();
  if (isProofableTab(tab)) runProofingForTab(tab);
  toast(`Switched proofing locale for ${tab.name} → ${langName || langCode} (${langCode})`);
}

async function wrapSelectionWithLanguageHotkey() {
  closeReaderPopovers();
  const ed = $('code-input');
  const tab = getActiveTab();
  if (!ed || !tab || tab.isBinary || (tab.kind && tab.kind !== 'file')) {
    toast('Open an XHTML/HTML file and select text to wrap in xml:lang');
    return;
  }
  const s = ed.selectionStart || 0;
  const en = ed.selectionEnd || 0;
  const fullText = ed.value || '';
  const rawSel = en > s ? fullText.slice(s, en).trim() : '';
  let lang = state.settings?.defaultWrapLang || 'eo';
  // Pass RAW selection (keeping guillemets « » and German „ “ as language clues) to detector!
  if (rawSel && (state.settings?.autoDetectWrapLang || 'on') !== 'off') {
    try {
      const det = await api.detectSnippetLanguage(rawSel);
      if (det && det.code && det.confidence !== 'low') {
        lang = det.code;
      }
    } catch (_) {}
  }
  // Ignore outer quote marks & surrounding symbols when applying <span xml:lang="...">!
  if (en > s) {
    const trimmed = trimSelectionRangeForLangTag(fullText, s, en);
    if (trimmed.end > trimmed.start && trimmed.inner) {
      replaceTextareaRange(ed, trimmed.start, trimmed.end, `<span xml:lang="${lang}">${trimmed.inner}</span>`);
      ed.dispatchEvent(new Event('input', { bubbles: true }));
      toast(`Wrapped “${trimmed.inner.slice(0, 28)}” with <span xml:lang="${lang}"> (Ctrl+Z to undo)`);
      return;
    }
  }
  editorWrapSelection(ed, `<span xml:lang="${lang}">`, '</span>', 'text');
  toast(`Wrapped with <span xml:lang="${lang}"> (Ctrl+Z to undo)`);
}

async function autoWrapForeignPhrasesInActiveFile() {
  const ed = $('code-input');
  const tab = getActiveTab();
  if (!ed || !tab || tab.isBinary || (tab.kind && tab.kind !== 'file')) {
    toast('Open an XHTML/HTML chapter first');
    return;
  }
  await runProofingForTab(tab);
  const issues = (tab._proofReport?.issues || []).filter((it) => it.code === 'SM-LANG-INLINE' && it.suggestions?.length);
  if (!issues.length) {
    toast('No untagged foreign phrases detected in this file');
    return;
  }
  // Apply from bottom to top so offsets stay exact
  let content = ed.value || '';
  const sorted = [...issues].sort((a, b) => b.start - a.start);
  let applied = 0;
  for (const it of sorted) {
    if (content.slice(it.start, it.end) === it.text) {
      content = content.slice(0, it.start) + it.suggestions[0] + content.slice(it.end);
      applied++;
    }
  }
  if (applied > 0) {
    ed.focus();
    ed.setSelectionRange(0, ed.value.length);
    if (!document.execCommand || !document.execCommand('insertText', false, content)) {
      ed.value = content;
    }
    ed.dispatchEvent(new Event('input', { bubbles: true }));
    toast(`Auto-wrapped ${applied} foreign phrase(s) with xml:lang (Ctrl+Z to undo)`);
  }
}

async function openLiveEPUBSimulatorTab() {
  if (!state.project) {
    toast('Open a book project first to launch the Live EPUB Simulator');
    return;
  }
  try {
    const book = await api.openLiveEPUBSimulator();
    if (!book) return;
    const tabKey = `epub-sim::${state.project.path}`;
    const existing = state.openTabs.find((t) => t.path === tabKey);
    if (existing) {
      existing.epubBook = book;
      existing.name = `⚡ ${book.title}`;
      state.activeTabPath = tabKey;
    } else {
      state.openTabs.push({
        path: tabKey,
        name: `⚡ ${book.title}`,
        ext: '.epub',
        kind: 'epub-reader',
        epubBook: book,
      });
      state.activeTabPath = tabKey;
    }
    renderTabs();
    renderActiveEditor();
    try { document.activeElement?.blur?.(); } catch (_) {}
    toast(`Opened Live EPUB Simulator (${book.chapters.length} chapters — zero compile!)`);
  } catch (err) {
    toast(`EPUB Simulator failed: ${err}`);
  }
}

// --- Floating Image Thumbnail Preview when Highlighting an Image Filename in the Editor ---
let _editorImgPop = null;
function closeEditorImagePreviewPopup() {
  if (_editorImgPop) {
    _editorImgPop.remove();
    _editorImgPop = null;
  }
}
document.addEventListener('mousedown', (e) => {
  if (_editorImgPop && !_editorImgPop.contains(e.target)) closeEditorImagePreviewPopup();
});
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && _editorImgPop) closeEditorImagePreviewPopup();
});

async function showEditorImagePreviewPopup(imgRef, clientX, clientY) {
  closeEditorImagePreviewPopup();
  const clean = String(imgRef || '').trim();
  if (!clean) return;
  const resolved = resolveJSONProjectFilePath(clean);
  if (!resolved) return;

  let imgUrl = '';
  let metaLine = resolved;
  try {
    if (/\.svg$/i.test(resolved)) {
      const fc = await api.readFile(resolved);
      if (fc?.content) {
        imgUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(fc.content)}`;
        metaLine = `SVG · ${formatFileSize(fc.sizeBytes || fc.content.length)}`;
      }
    } else {
      const ii = await api.inspectImageFile(resolved);
      if (ii?.url) {
        imgUrl = ii.url;
        metaLine = `${ii.format || 'IMG'} · ${ii.width || '?'}×${ii.height || '?'} px · ${formatFileSize(ii.sizeBytes || 0)}`;
      }
    }
  } catch (_) {
    return;
  }
  if (!imgUrl) return;

  const pop = document.createElement('div');
  pop.className = 'editor-img-preview-pop';
  pop.innerHTML = `
    <div style="display:flex;align-items:center;justify-content:space-between;gap:6px">
      <strong style="font-size:12px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="${escapeHTML(resolved)}">🖼 ${escapeHTML(resolved.split('/').pop())}</strong>
      <button type="button" class="icon-mini" id="eip-close" title="Close (Esc)">×</button>
    </div>
    <div class="editor-img-preview-stage">
      <img src="${imgUrl}" alt="${escapeHTML(resolved)}" />
    </div>
    <div style="display:flex;align-items:center;justify-content:space-between;gap:6px">
      <span class="mini-card-sub" style="font-size:10.5px">${escapeHTML(metaLine)}</span>
      <button type="button" class="small-btn" id="eip-open">Open Studio ↗</button>
    </div>
  `;
  document.body.appendChild(pop);
  _editorImgPop = pop;
  const r = pop.getBoundingClientRect();
  const pad = 10;
  pop.style.left = `${Math.max(pad, Math.min(window.innerWidth - r.width - pad, clientX + 12))}px`;
  pop.style.top = `${Math.max(pad, Math.min(window.innerHeight - r.height - pad, clientY + 16))}px`;

  pop.querySelector('#eip-close')?.addEventListener('click', closeEditorImagePreviewPopup);
  pop.querySelector('#eip-open')?.addEventListener('click', () => {
    closeEditorImagePreviewPopup();
    openFile(resolved);
  });
  // Make image preview card draggable by its header (mouse + touch)
  const imgHdr = pop.firstElementChild;
  if (imgHdr) {
    imgHdr.style.cursor = 'grab';
    imgHdr.style.touchAction = 'none';
    let dragging = false, pid = null, sx = 0, sy = 0, ol = 0, ot = 0;
    imgHdr.addEventListener('pointerdown', (ev) => {
      if (ev.pointerType === 'mouse' && ev.button !== 0) return;
      if (ev.target && ev.target.closest?.('button')) return;
      dragging = true; pid = ev.pointerId;
      const box = pop.getBoundingClientRect();
      sx = ev.clientX; sy = ev.clientY; ol = box.left; ot = box.top;
      imgHdr.style.cursor = 'grabbing';
      try { imgHdr.setPointerCapture(pid); } catch (_) {}
      ev.preventDefault();
    });
    imgHdr.addEventListener('pointermove', (ev) => {
      if (!dragging || ev.pointerId !== pid) return;
      const box = pop.getBoundingClientRect();
      pop.style.left = `${Math.max(6, Math.min(window.innerWidth - box.width - 6, ol + (ev.clientX - sx)))}px`;
      pop.style.top = `${Math.max(6, Math.min(window.innerHeight - box.height - 6, ot + (ev.clientY - sy)))}px`;
    });
    const endIDrag = (ev) => {
      if (!dragging || (pid !== null && ev.pointerId !== pid)) return;
      dragging = false; imgHdr.style.cursor = 'grab';
      try { imgHdr.releasePointerCapture(pid); } catch (_) {}
      pid = null;
    };
    imgHdr.addEventListener('pointerup', endIDrag);
    imgHdr.addEventListener('pointercancel', endIDrag);
  }
}

// Apply Motley Press / Fine-Book Drop Cap (<span class="initial">) + 4-Word Small-Caps (<span class="sc">) Lead-In!
// - First letter, number, or symbol -> <span class="initial">X</span>
// - Next words small-capped in <span class="sc">...</span>:
//     * 4 words INCLUDING the initial word (e.g. "It begins here on a day" -> <span class="initial">I</span><span class="sc">t begins here on</span> a day)
//     * UNLESS the initial word is a single character like "A" or "I" (e.g. "A long time ago in a..." -> <span class="initial">A</span> <span class="sc">long time ago in</span> a...)
function formatDropCapSmallCapsText(raw) {
  const mLead = raw.match(/^(\s*)([\s\S]*)$/);
  const leadWS = mLead ? mLead[1] : '';
  const body = mLead ? mLead[2] : raw;
  if (!body || /^<span\b[^>]*class\s*=\s*["'][^"']*\binitial\b/i.test(body)) {
    return raw;
  }
  const chars = Array.from(body);
  const firstChar = chars[0];
  const rest = chars.slice(1).join('');

  // Find word boundaries in `rest` (ignoring inline tags if any)
  const isSingleCharWord = rest.length === 0 || /^\s/.test(rest);
  const isLeadingSymbolAttached = !isSingleCharWord && !/[\p{L}\p{N}]/u.test(firstChar);

  // Count how many space-delimited tokens in `rest` belong in <span class="sc">:
  //  - If firstChar is a single-letter word (e.g. "A " or "I ") -> 4 words AFTER the space
  //  - If firstChar is an attached opening symbol (e.g. “The...) -> 4 full words in rest
  //  - Otherwise (firstChar starts a multi-char word like "It" or "1893") -> remainder of word 1 + next 3 words = 4 words total!
  const targetTokens = 4;
  const trimmedRestLead = rest.match(/^(\s*)/)?.[1] || '';
  const afterGap = rest.slice(trimmedRestLead.length);
  if (!afterGap) {
    return `${leadWS}<span class="initial">${firstChar}</span>${rest}`;
  }

  // Match up to `targetTokens` whitespace-separated words (preserving original spacing)
  const tokenRe = /\S+/g;
  let count = 0;
  let endIdx = 0;
  let tm;
  while ((tm = tokenRe.exec(afterGap)) !== null) {
    count++;
    endIdx = tm.index + tm[0].length;
    if (count >= targetTokens) break;
  }

  const scPart = afterGap.slice(0, endIdx);
  const tail = afterGap.slice(endIdx);
  const sep = isSingleCharWord ? trimmedRestLead : (isLeadingSymbolAttached ? '' : '');
  return `${leadWS}<span class="initial">${firstChar}</span>${sep}<span class="sc">${scPart}</span>${tail}`;
}

function triggerTableGridPicker(clientX = 320, clientY = 130) {
  const ed = $('code-input');
  const tab = getActiveTab();
  if (!ed || !tab || tab.isBinary || (tab.kind && tab.kind !== 'file')) {
    toast('Open an XHTML, HTML, or Markdown file first to insert a table');
    return;
  }
  const isMarkdown = /\.(?:md|markdown|txt)$/i.test(tab.ext || tab.name || '');
  const text = ed.value || '';
  const pos = ed.selectionStart || 0;
  const existing = !isMarkdown ? detectEmptyOrEnclosingTable(text, pos) : null;
  const lineStart = text.lastIndexOf('\n', Math.max(0, (existing ? existing.start : pos) - 1)) + 1;
  const leadIndent = (text.slice(lineStart, existing ? existing.start : pos).match(/^[\t ]*/) || [''])[0];

  openTableGridPicker({
    clientX,
    clientY,
    isMarkdown,
    replacingExisting: Boolean(existing),
    onInsert: (opts) => {
      const code = buildVisualTableCode({
        ...opts,
        openTag: existing?.openTag || '<table>',
        indent: existing ? leadIndent : '',
      });
      ed.focus();
      if (existing) {
        const repStart = existing.start - (leadIndent && text.slice(lineStart, existing.start) === leadIndent ? leadIndent.length : 0);
        replaceTextareaRange(ed, repStart, existing.end, code, repStart + code.length, repStart + code.length);
        toast(`Populated ${opts.cols}×${opts.rows} table inside <table>…</table> (Ctrl+Z to undo)`);
      } else {
        const s = ed.selectionStart || 0;
        const e = ed.selectionEnd || s;
        replaceTextareaRange(ed, s, e, code, s + code.length, s + code.length);
        toast(`Inserted ${opts.cols}×${opts.rows} ${isMarkdown ? 'Markdown' : 'XHTML'} table (Ctrl+Z to undo)`);
      }
      ed.dispatchEvent(new Event('input', { bubbles: true }));
    },
  });
}

function openOrnamentsGallery() {
  const ed = $('code-input');
  const tab = getActiveTab();
  const isMarkdown = tab ? /\.(?:md|markdown|txt)$/i.test(tab.ext || tab.name || '') : false;
  showOrnamentsGalleryModal({
    openModal,
    closeModal,
    isMarkdown,
    insertAtCursor: (snippet) => {
      if (!ed || !tab || tab.isBinary || (tab.kind && tab.kind !== 'file')) {
        navigator.clipboard?.writeText(snippet).catch(() => {});
        toast('Copied ornament snippet to clipboard (open an XHTML/Markdown file to insert directly)');
        return;
      }
      ed.focus();
      const s = ed.selectionStart || 0;
      const e = ed.selectionEnd || s;
      replaceTextareaRange(ed, s, e, snippet, s + snippet.length, s + snippet.length);
      ed.dispatchEvent(new Event('input', { bubbles: true }));
    },
    copyText: (txt) => navigator.clipboard?.writeText(txt).catch(() => {}),
    openExternal: (url) => api.openExternalURL(url),
    toast,
  });
}

function applyStudioClipToEditor(clip) {
  if (!clip || !clip.template) return;
  let tab = getActiveTab();
  if (!tab || tab.isBinary || (tab.kind && tab.kind !== 'file')) {
    if (state.lastCodeTabPath) {
      activateTab(state.lastCodeTabPath);
      tab = getActiveTab();
    }
  }
  const ed = $('code-input');
  if (!tab || !ed || tab.isBinary || (tab.kind && tab.kind !== 'file')) {
    toast('Open an XHTML or CSS file first to apply a clip');
    return;
  }
  const s = ed.selectionStart || 0;
  const e = ed.selectionEnd || 0;
  const selected = ed.value.slice(s, e);
  const replaced = clip.template.includes('$1')
    ? clip.template.replace(/\$1/g, selected)
    : clip.template + selected;
  ed.focus();
  replaceTextareaRange(ed, s, e, replaced, s + replaced.length, s + replaced.length);
  ed.dispatchEvent(new Event('input', { bubbles: true }));
  toast(`Applied clip: ${clip.name}`);
}

function openQuickClipsPalette() {
  showQuickClipsModal({
    openModal,
    closeModal,
    applyClipTemplate: (clip) => applyStudioClipToEditor(clip),
    openSigilClipsTab: () => openSigilToolsTab('clips'),
    toast,
  });
}

async function handleSplitChapterAtCursor() {
  let tab = getActiveTab();
  if (!tab || (tab.kind && tab.kind !== 'file') || (tab.ext !== '.xhtml' && tab.ext !== '.html')) {
    if (state.lastCodeTabPath) {
      activateTab(state.lastCodeTabPath);
      tab = getActiveTab();
    }
  }
  const ed = $('code-input');
  if (!tab || !ed || (tab.ext !== '.xhtml' && tab.ext !== '.html')) {
    toast('Open an XHTML/HTML chapter and place your cursor inside <body> to split');
    return;
  }
  const offset = ed.selectionStart || 0;
  if (tab.dirty) {
    await saveActiveTab();
  }
  const customName = window.prompt(`Split "${tab.name}" at cursor?\nOptional filename for the new chapter (leave blank for automatic):`, '');
  if (customName === null) return;
  try {
    const res = await api.splitChapterAtCursor(tab.path, offset, customName.trim());
    toast(`Split into "${res.newRelPath}"${res.updatedMetadata ? ' (spine updated)' : ''}`);
    const fresh = await api.readFile(res.originalRelPath).catch(() => null);
    if (fresh && typeof fresh.content === 'string') {
      tab.content = fresh.content;
      tab.savedContent = fresh.content;
      tab.dirty = false;
    }
    await refreshWorkspaceInBackground();
    await openFile(res.newRelPath);
  } catch (err) {
    toast(`Split failed: ${err}`);
  }
}

function applyDropCapSmallCapsLeadIn() {
  const ed = $('code-input');
  const tab = getActiveTab();
  if (!ed || !tab || tab.isBinary || (tab.kind && tab.kind !== 'file')) {
    toast('Open an XHTML/HTML chapter first');
    return;
  }
  const text = ed.value || '';
  const s = ed.selectionStart || 0;
  const en = ed.selectionEnd || 0;

  // Case 1: User selected text directly -> format that selection
  if (en > s) {
    const sel = text.slice(s, en);
    const formatted = formatDropCapSmallCapsText(sel);
    if (formatted === sel) {
      toast('Selection already has <span class="initial">');
      return;
    }
    ed.focus();
    ed.setSelectionRange(s, en);
    if (!document.execCommand || !document.execCommand('insertText', false, formatted)) {
      ed.setRangeText(formatted, s, en, 'end');
    }
    ed.dispatchEvent(new Event('input', { bubbles: true }));
    toast('Applied Drop Cap <span class="initial"> + 4-word <span class="sc"> (Ctrl+Z to undo)');
    return;
  }

  // Case 2: No selection -> automatically locate the current <p ...>...</p> paragraph at cursor!
  const before = text.slice(0, s);
  const openIdx = before.lastIndexOf('<p');
  const closeBeforeIdx = before.lastIndexOf('</p>');
  if (openIdx < 0 || closeBeforeIdx > openIdx) {
    toast('Place cursor inside a <p> paragraph or select text first');
    return;
  }
  const openTagEnd = text.indexOf('>', openIdx);
  const closeIdx = text.indexOf('</p>', openTagEnd);
  if (openTagEnd < 0 || closeIdx < 0) {
    toast('Could not find closing </p> tag for current paragraph');
    return;
  }
  let openTag = text.slice(openIdx, openTagEnd + 1);
  const inner = text.slice(openTagEnd + 1, closeIdx);
  const formattedInner = formatDropCapSmallCapsText(inner);
  if (formattedInner === inner) {
    toast('Paragraph already starts with <span class="initial">');
    return;
  }
  // Ensure opening paragraph has class="noindent" if it's a plain <p>
  if (/^<p\s*>$/i.test(openTag)) {
    openTag = '<p class="noindent">';
  }
  const replacement = `${openTag}${formattedInner}</p>`;
  ed.focus();
  ed.setSelectionRange(openIdx, closeIdx + 4);
  if (!document.execCommand || !document.execCommand('insertText', false, replacement)) {
    ed.setRangeText(replacement, openIdx, closeIdx + 4, 'end');
  }
  ed.dispatchEvent(new Event('input', { bubbles: true }));
  toast('Applied Drop Cap <span class="initial"> + 4-word <span class="sc"> to paragraph (Ctrl+Z to undo)');
}

init();
