// Bridge to Wails Go backend methods (window.go.main.App).

function backend() {
  if (window.go && window.go.main && window.go.main.App) {
    return window.go.main.App;
  }
  throw new Error('Wails backend is unavailable in browser-only preview mode.');
}

export const api = {
  getAppInfo: () => backend().GetAppInfo(),
  getSettings: () => backend().GetSettings(),
  setSetting: (k, v) => backend().SetSetting(k, v),

  setWindowTitle: (title) => backend().SetWindowTitle(title),
  setNativeWindowTheme: (isDark) => backend().SetNativeWindowTheme(Boolean(isDark)),
  windowMinimise: () => backend().WindowMinimise(),
  windowToggleMaximise: () => backend().WindowToggleMaximise(),
  windowIsMaximised: () => backend().WindowIsMaximised(),
  windowToggleFullscreen: () => backend().WindowToggleFullscreen(),
  windowClose: () => backend().WindowClose(),
  openExternalURL: (url) => backend().OpenExternalURL(url),

  chooseDirectoryDialog: (title) => backend().ChooseDirectoryDialog(title),
  openProjectDialog: () => backend().OpenProjectDialog(),
  openSampleProject: () => backend().OpenSampleProject(),
  openProject: (dirPath) => backend().OpenProject(dirPath),
  refreshProject: () => backend().RefreshProject(),
  setTranslationFolder: (folderPath, languageCode = '', label = '') => backend().SetTranslationFolder(folderPath || '', languageCode || '', label || ''),
  unsetTranslationFolder: (folderPath) => backend().UnsetTranslationFolder(folderPath || ''),
  createNewProject: (parentDir, folderName, title, author, publisher, formFactor, trimW, trimH, language = 'en') =>
    backend().CreateNewProject(parentDir, folderName, title, author, publisher, formFactor, Number(trimW), Number(trimH), language || 'en'),
  listRecentProjects: () => backend().ListRecentProjects(),
  listProjectsFiltered: (sortBy, query) => backend().ListProjectsFiltered(sortBy || 'recent', query || ''),
  deleteProjectRecord: (id) => backend().DeleteProjectRecord(id),
  pruneMissingProjects: () => backend().PruneMissingProjects(),
  relinkProjectDialog: (id) => backend().RelinkProjectDialog(Number(id)),

  readFile: (relPath) => backend().ReadFile(relPath),
  openPathInDefaultApp: (relOrAbsPath) => backend().OpenPathInDefaultApp(relOrAbsPath || ''),
  saveFile: (relPath, content) => backend().SaveFile(relPath, content),
  createFile: (relPath, content) => backend().CreateFile(relPath, content),
  createFolder: (relPath) => backend().CreateFolder(relPath),
  renamePath: (oldRel, newRel) => backend().RenamePath(oldRel, newRel),
  movePath: (srcRel, dstDirRel) => backend().MovePath(srcRel, dstDirRel),
  copyPath: (srcRel, dstRel = '') => backend().CopyPath(srcRel, dstRel),
  deletePath: (relPath) => backend().DeletePath(relPath),
  getFileProperties: (relPath) => backend().GetFileProperties(relPath),
  openAnyFileDialog: () => backend().OpenAnyFileDialog(),
  getStartupFiles: () => (backend().GetStartupFiles ? backend().GetStartupFiles() : Promise.resolve([])),
  registerWindowsOpenWith: () => (backend().RegisterWindowsOpenWith ? backend().RegisterWindowsOpenWith() : Promise.resolve('')),
  searchProject: (query) => backend().SearchProject(query),
  searchProjectRegex: (pattern, isRegex, caseSensitive, wholeWord) =>
    backend().SearchProjectRegex(pattern, Boolean(isRegex), Boolean(caseSensitive), Boolean(wholeWord)),
  replaceInProjectRegex: (pattern, replacement, isRegex, caseSensitive, wholeWord) =>
    backend().ReplaceInProjectRegex(pattern, replacement, Boolean(isRegex), Boolean(caseSensitive), Boolean(wholeWord)),
  regexEvaluate: (text, pattern, replacement, caseSensitive, multiline, dotAll, wholeWord, literal) =>
    backend().RegexEvaluate(text, pattern, replacement, Boolean(caseSensitive), Boolean(multiline), Boolean(dotAll), Boolean(wholeWord), Boolean(literal)),
  formatJSON: (raw, minify) => backend().FormatJSON(raw, Boolean(minify)),

  openEPUBReader: (relOrAbsPath) => backend().OpenEPUBReader(relOrAbsPath),
  openLiveEPUBSimulator: () => backend().OpenLiveEPUBSimulator(),
  listSiblingImages: (relOrAbsPath) => backend().ListSiblingImages(relOrAbsPath || ''),
  openPDFReader: (relOrAbsPath) => backend().OpenPDFReader(relOrAbsPath),
  reloadPDFSession: (sessionId) => backend().ReloadPDFSession(sessionId),
  pdfGetPageText: (sessionId, page) => backend().PDFGetPageText(sessionId, Number(page)),
  pdfSearchText: (sessionId, query) => backend().PDFSearchText(sessionId, query || ''),
  openCBZReader: (relOrAbsPath) => backend().OpenCBZReader(relOrAbsPath),
  openCBZFileDialog: () => backend().OpenCBZFileDialog(),
  openXPSReader: (relOrAbsPath) => backend().OpenXPSReader(relOrAbsPath),
  openXPSFileDialog: () => backend().OpenXPSFileDialog(),
  openBookFileDialog: () => backend().OpenBookFileDialog(),
  backupStudioDBDialog: () => backend().BackupStudioDBDialog(),
  restoreStudioDBDialog: (merge = false) => backend().RestoreStudioDBDialog(Boolean(merge)),
  enablePortableMode: () => backend().EnablePortableMode(),
  revealStudioDB: () => backend().RevealStudioDB(),

  inspectFontFile: (relOrAbsPath) => backend().InspectFontFile(relOrAbsPath),
  openFontFileDialog: () => backend().OpenFontFileDialog(),
  getLanguageOrthographies: () => backend().GetLanguageOrthographies(),
  inspectBundledFontCoverage: (fontId = 'literata') => backend().InspectBundledFontCoverage(fontId || 'literata'),
  inspectCustomFontCoverageDialog: () => backend().InspectCustomFontCoverageDialog(),
  inspectImageFile: (relOrAbsPath) => backend().InspectImageFile(relOrAbsPath),
  openImageFileDialog: () => backend().OpenImageFileDialog(),
  previewImageEdit: (req) => backend().PreviewImageEdit(req),
  commitImageEdit: (req, destPath = '') => backend().CommitImageEdit(req, destPath || ''),
  renderXHTMLWithTempImage: (relXHTMLPath, targetImgFile, tempDataURL) =>
    backend().RenderXHTMLWithTempImage(relXHTMLPath, targetImgFile, tempDataURL),
  extractProjectCSSSymbols: () => backend().ExtractProjectCSSSymbols(),

  openSQLiteDB: (relOrAbsPath) => backend().OpenSQLiteDB(relOrAbsPath),
  openStudioSQLiteDB: () => backend().OpenStudioSQLiteDB(),
  openSQLiteFileDialog: () => backend().OpenSQLiteFileDialog(),
  querySQLiteTable: (dbPath, tableName, limit, offset, sortCol = '', sortDir = '', filter = '') =>
    backend().QuerySQLiteTable(dbPath, tableName, limit, offset, sortCol, sortDir, filter),
  runSQLiteQuery: (dbPath, query) => backend().RunSQLiteQuery(dbPath, query),

  getLibrarySummary: () => backend().GetLibrarySummary(),
  listLibraryBooks: (mediaType, sortBy, shelf, folder = '', searchField = 'all', query = '', dedupe = true) =>
    backend().ListLibraryBooks(mediaType || 'epub', sortBy || 'added_desc', shelf || 'All Books', folder || '', searchField || 'all', query || '', Boolean(dedupe)),
  saveLibraryBookCover: (id, coverDataUrl) => backend().SaveLibraryBookCover(Number(id), coverDataUrl || ''),
  addEPUBToLibrary: (epubPath, shelf) => backend().AddEPUBToLibrary(epubPath, shelf || 'Proofs / ARCs'),
  addEPUBFilesDialog: (shelf) => backend().AddEPUBFilesDialog(shelf || 'Proofs / ARCs'),
  scanFolderToLibraryDialog: (shelf) => backend().ScanFolderToLibraryDialog(shelf || 'Reference'),
  addPDFToLibrary: (pdfPath, shelf) => backend().AddPDFToLibrary(pdfPath, shelf || 'Reference'),
  addPDFFilesDialog: (shelf) => backend().AddPDFFilesDialog(shelf || 'Reference'),
  scanFolderToPDFLibraryDialog: (shelf) => backend().ScanFolderToPDFLibraryDialog(shelf || 'Reference'),
  updateLibraryBookShelf: (id, shelf) => backend().UpdateLibraryBookShelf(id, shelf),
  updateLibraryBookDewey: (id, dewey) => backend().UpdateLibraryBookDewey(Number(id), dewey || ''),
  scanLibraryEPUBsIntoDictionary: () => backend().ScanLibraryEPUBsIntoDictionary(),
  removeLibraryBook: (id) => backend().RemoveLibraryBook(id),
  reloadLibraryBook: (id) => backend().ReloadLibraryBook(Number(id)),
  reloadAllLibraryBooks: (mediaType) => backend().ReloadAllLibraryBooks(mediaType || 'epub'),
  detectBookDirectories: () => backend().DetectBookDirectories(),
  scanSpecificFolderToLibrary: (dir, mediaType, shelf) => backend().ScanSpecificFolderToLibrary(dir, mediaType || 'epub', shelf || 'Reference'),
  revealInFileExplorer: (targetPath) => backend().RevealInFileExplorer(targetPath),
  validateEPUBFile: (filePath) => backend().ValidateEPUBFile(filePath),

  renderPreview: (relPath, xhtml) => backend().RenderPreview(relPath, xhtml),

  getMetadata: () => backend().GetMetadata(),
  saveMetadata: (meta) => backend().SaveMetadata(meta),
  initProjectMetadata: () => backend().InitProjectMetadata(),
  getStandardMetadataReference: () => backend().GetStandardMetadataReference(),
  importEPUBToProject: (epubPath, destDir) => backend().ImportEPUBToProject(epubPath || '', destDir || ''),
  importEPUBProjectDialog: () => backend().ImportEPUBProjectDialog(),

  buildEPUB: () => backend().BuildEPUB(),
  validateProject: () => backend().ValidateProject(),
  getPreflightRules: () => backend().GetPreflightRules(),
  savePreflightRuleConfig: (cfg) => backend().SavePreflightRuleConfig(cfg),
  resetPreflightRuleConfig: () => backend().ResetPreflightRuleConfig(),
  exportProjectRulelist: () => backend().ExportProjectRulelist(),
  preflightBuffer: (relPath, content) => backend().PreflightBuffer(relPath || '', content || ''),
  runProjectPreflight: () => backend().RunProjectPreflight(),
  runEPUBCheck: (epubPath) => backend().RunEPUBCheck(epubPath || ''),
  listBuildHistory: () => backend().ListBuildHistory(),

  importFileDialog: (addToSpine) => backend().ImportFileDialog(Boolean(addToSpine)),
  convertMarkdownToChapter: (relPath, addToSpine) => backend().ConvertMarkdownToChapter(relPath, Boolean(addToSpine)),

  lookupWord: (word) => backend().LookupWord(word),
  lookupWordInLang: (word, lang = '') => backend().LookupWordInLang(word || '', lang || ''),
  saveDictionaryWord: (word, pos, def) => backend().SaveDictionaryWord(word, pos, def),
  listAnnotations: (projectPath) => backend().ListAnnotations(projectPath || ''),
  addAnnotation: (ann) => backend().AddAnnotation(ann),
  updateAnnotation: (id, note, color, resolved) => backend().UpdateAnnotation(id, note, color, Boolean(resolved)),
  deleteAnnotation: (id) => backend().DeleteAnnotation(id),

  listFontLicenses: () => backend().ListFontLicenses(),
  addFontLicense: (font) => backend().AddFontLicense(font),
  deleteFontLicense: (id) => backend().DeleteFontLicense(id),

  listTasks: (projectId) => backend().ListTasks(projectId),
  addTask: (task) => backend().AddTask(task),
  updateTaskStatus: (id, status) => backend().UpdateTaskStatus(id, status),
  deleteTask: (id) => backend().DeleteTask(id),

  listRegexCatalog: () => backend().ListRegexCatalog(),
  saveRegexCatalogItem: (item) => backend().SaveRegexCatalogItem(item),
  deleteRegexCatalogItem: (id) => backend().DeleteRegexCatalogItem(id),

  listNotes: (query = '') => backend().ListNotes(query || ''),
  listNotesForFile: (targetPath) => backend().ListNotesForFile(targetPath || ''),
  saveNote: (note) => backend().SaveNote(note),
  deleteNote: (id) => backend().DeleteNote(id),

  // Wave C: Multi-Language Dictionary & EPUB Corpus Importer (+ Esperanto Predictive Vortaro, Koine/Coptic SQLite & Project Dictionary)
  searchDictionary: (lang = 'all', query = '') => backend().SearchDictionary(lang || 'all', query || ''),
  analyzeEsperantoWord: (word) => backend().AnalyzeEsperantoWord(word || ''),
  getEsperantoAffixCatalog: () => backend().GetEsperantoAffixCatalog(),
  importEPUBVocabDialog: () => backend().ImportEPUBVocabDialog(),
  searchKoineLexicon: (query = '') => backend().SearchKoineLexicon(query || ''),
  saveKoineEntry: (entry) => backend().SaveKoineEntry(entry),
  deleteKoineEntry: (id) => backend().DeleteKoineEntry(id),
  searchCopticLexicon: (query = '') => backend().SearchCopticLexicon(query || ''),
  saveCopticEntry: (entry) => backend().SaveCopticEntry(entry),
  deleteCopticEntry: (id) => backend().DeleteCopticEntry(id),
  harvestProjectWords: () => backend().HarvestProjectWords(),
  listProjectDictionary: (query = '') => backend().ListProjectDictionary(query || ''),
  saveProjectDictionaryWords: (entries) => backend().SaveProjectDictionaryWords(entries || []),
  saveGlobalDictionaryWords: (entries) => backend().SaveGlobalDictionaryWords(entries || []),
  deleteProjectDictionaryWord: (id) => backend().DeleteProjectDictionaryWord(id),
  clearProjectDictionary: () => backend().ClearProjectDictionary(),
  listUserCustomDict: (query = '') => backend().ListUserCustomDict(query || ''),
  saveUserCustomDictEntry: (entry) => backend().SaveUserCustomDictEntry(entry),
  deleteUserCustomDictEntry: (id) => backend().DeleteUserCustomDictEntry(id),

  // Wave C: PDF Toolkit
  pdfToolsStatus: () => backend().PDFToolsStatus(),
  pdfExtractText: (pdfPath) => backend().PDFExtractText(pdfPath),
  pickPDFsDialog: () => backend().PickPDFsDialog(),
  savePDFDialog: (defaultName) => backend().SavePDFDialog(defaultName || 'output.pdf'),
  pdfMerge: (inputs, outputPath) => backend().PDFMerge(inputs, outputPath),
  pdfSplit: (inputPath, pageRange, outputPath) => backend().PDFSplit(inputPath, pageRange, outputPath),
  pdfCompress: (inputPath, outputPath, preset) => backend().PDFCompress(inputPath, outputPath, preset || 'ebook'),
  pdfEncrypt: (inputPath, outputPath, userPass, ownerPass) => backend().PDFEncrypt(inputPath, outputPath, userPass, ownerPass || ''),
  pdfRenderFromHTML: (htmlContent, outputPath) => backend().PDFRenderFromHTML(htmlContent, outputPath),
  pdfCreateSignedProof: (title, signer, reason, body, outputPath) => backend().PDFCreateSignedProof(title, signer, reason, body, outputPath),
  pickMultiplePDFsDialog: () => backend().PickMultiplePDFsDialog(),
  pdfSplitByRangesDialog: (inputPath, ranges, mergeIntoOne) => backend().PDFSplitByRangesDialog(inputPath, ranges || [], Boolean(mergeIntoOne)),
  pdfSplitEveryNDialog: (inputPath, span) => backend().PDFSplitEveryNDialog(inputPath, Number(span) || 1),
  pdfSplitAtPagesDialog: (inputPath, pages) => backend().PDFSplitAtPagesDialog(inputPath, pages || []),
  pdfOrganizePagesDialog: (inputPath, pageOrder, rotations) => backend().PDFOrganizePagesDialog(inputPath, pageOrder || [], rotations || {}),
  pdfApplyBatesDialog: (inputs, opts) => backend().PDFApplyBatesDialog(inputs || [], opts || {}),
  pdfApplyStampDialog: (inputPath, opts) => backend().PDFApplyStampDialog(inputPath, opts || {}),
  pdfApplyVisualSignatureDialog: (inputPath, opts) => backend().PDFApplyVisualSignatureDialog(inputPath, opts || {}),
  pdfApplyRedactionsDialog: (inputPath, boxes) => backend().PDFApplyRedactionsDialog(inputPath, boxes || []),
  pdfPreflight: (inputPath) => backend().PDFPreflight(inputPath),
  pdfDecryptDialog: (inputPath, password) => backend().PDFDecryptDialog(inputPath, password || ''),

  // Wave C: Scan & OCR
  detectScanEnvironment: () => backend().DetectScanEnvironment(),
  scanAcquirePage: (dpi, format, driver) => backend().ScanAcquirePage(Number(dpi) || 300, format || 'jpg', driver || ''),
  saveScanCameraCapture: (dataURL, format) => backend().SaveScanCameraCapture(dataURL, format || 'jpg'),
  pickScanImageDialog: () => backend().PickScanImageDialog(),
  runImageOCR: (imagePath, lang) => backend().RunImageOCR(imagePath, lang || 'eng'),
  runImageOCRWithEngine: (imagePath, lang, engine) => backend().RunImageOCRWithEngine(imagePath, lang || 'eng', engine || 'auto'),
  listOCRConfusions: () => backend().ListOCRConfusions(),
  scanOCRMessups: (text) => backend().ScanOCRMessups(text || ''),
  autoFixOCRMessups: (text) => backend().AutoFixOCRMessups(text || ''),
  saveOCRAsChapter: (title, text, targetRel, addToSpine) => backend().SaveOCRAsChapter(title, text, targetRel || '', Boolean(addToSpine)),

  // Wave C: Git & Universal VCS SCM (+ Anti-MITM TLS Certificate Scrutiny & Pinning for Git/SVN/Fossil)
  gitStatus: () => backend().GitStatus(),
  gitInit: () => backend().GitInit(),
  gitStage: (relPath) => backend().GitStage(relPath || ''),
  gitUnstage: (relPath) => backend().GitUnstage(relPath || ''),
  gitDiff: (relPath, staged) => backend().GitDiff(relPath || '', Boolean(staged)),
  gitCommit: (message) => backend().GitCommit(message),
  gitSwitchBranch: (branch, create) => backend().GitSwitchBranch(branch, Boolean(create)),
  gitPull: () => backend().GitPull(),
  gitPush: () => backend().GitPush(),
  vcsEnvironment: () => backend().VCSEnvironment(),
  inspectRemoteTLS: (remoteURL = '', vcsKind = 'git') => backend().InspectRemoteTLS(remoteURL || '', vcsKind || 'git'),
  pinRemoteTLS: (remoteURL = '', vcsKind = 'git', allowSelfSign = false, notes = '') => backend().PinRemoteTLS(remoteURL || '', vcsKind || 'git', Boolean(allowSelfSign), notes || ''),
  listVCSTLSPins: () => backend().ListVCSTLSPins(),
  deleteVCSTLSPin: (host) => backend().DeleteVCSTLSPin(host || ''),

  // Wave C: ONIXEdit Replacement (ONIX for Books 3.0 Import, Edit, Validate & Export)
  loadONIXFromProject: () => backend().LoadONIXFromProject(),
  openONIXFileDialog: () => backend().OpenONIXFileDialog(),
  generateONIXProducts: (products) => backend().GenerateONIXProducts(products),
  exportONIXProducts: (products) => backend().ExportONIXProducts(products),
  generateONIX30: (opts) => backend().GenerateONIX30(opts),
  exportONIX30: (opts) => backend().ExportONIX30(opts),

  // Wave C: Business CRM (1-Page Marketing Plan, ITILv5, Cyber Essentials / ISO 9001)
  listCRMLeads: () => backend().ListCRMLeads(),
  saveCRMLead: (lead) => backend().SaveCRMLead(lead),
  deleteCRMLead: (id) => backend().DeleteCRMLead(id),
  listCRMServices: () => backend().ListCRMServices(),
  saveCRMService: (svc) => backend().SaveCRMService(svc),
  deleteCRMService: (id) => backend().DeleteCRMService(id),
  listCRMCompliance: () => backend().ListCRMCompliance(),
  saveCRMCompliance: (c) => backend().SaveCRMCompliance(c),
  deleteCRMCompliance: (id) => backend().DeleteCRMCompliance(id),
  listCRMPortfolioLive: () => backend().ListCRMPortfolioLive(),
  saveCRMPortfolioItem: (item) => backend().SaveCRMPortfolioItem(item),
  deleteCRMPortfolioItem: (id) => backend().DeleteCRMPortfolioItem(Number(id) || 0),
  importActiveProjectToPortfolio: () => backend().ImportActiveProjectToPortfolio(),

  // JetBrains-style Local History (SQLite automatic & labeled per-file revisions)
  listFileHistory: (relOrAbsPath) => backend().ListFileHistory(relOrAbsPath || ''),
  getFileHistorySnapshot: (id) => backend().GetFileHistorySnapshot(Number(id) || 0),
  createManualFileSnapshot: (relOrAbsPath, label, content) => backend().CreateManualFileSnapshot(relOrAbsPath || '', label || 'Snapshot', content || ''),
  deleteFileHistorySnapshot: (id) => backend().DeleteFileHistorySnapshot(Number(id) || 0),
  resolveBundledDocPath: (relPath) => backend().ResolveBundledDocPath(relPath || ''),
  proofDocument: (content, language, ext, red = true, green = true, blue = true, purple = true, yellow = true, ignored = []) =>
    backend().ProofDocument(content || '', language || 'auto', ext || '', Boolean(red), Boolean(green), Boolean(blue), Boolean(purple), Boolean(yellow), ignored || []),
  getProofingDictStats: () => backend().GetProofingDictStats(),
  detectSnippetLanguage: (snippet) => backend().DetectSnippetLanguage(snippet || ''),
  renumberDocumentReferences: (content, ext) => backend().RenumberDocumentReferences(content || '', ext || '.xhtml'),

  // Shared Cross-Project Page Templates (About the Author, Imprint, Publisher, Indicia)
  listPageTemplates: () => backend().ListPageTemplates(),
  savePageTemplate: (tpl) => backend().SavePageTemplate(tpl),
  deletePageTemplate: (id) => backend().DeletePageTemplate(Number(id) || 0),
  applyPageTemplateToProject: (templateId, fileName, addToSpine = true) =>
    backend().ApplyPageTemplateToProject(Number(templateId) || 0, fileName || '', Boolean(addToSpine)),

  // Non-Profits / Charities & Government Departments Directory
  searchNonprofits: (query = '', limit = 80) => backend().SearchNonprofits(query || '', Number(limit) || 80),
  searchGovDepts: (query = '', limit = 80) => backend().SearchGovDepts(query || '', Number(limit) || 80),

  // Offline World English Bible (WEB — Public Domain, 66+7 books in SQLite)
  lookupWEBPassage: (ref) => backend().LookupWEBPassage(ref || ''),
  searchWEBBible: (query, testament = '', limit = 80) => backend().SearchWEBBible(query || '', testament || '', Number(limit) || 80),
  listWEBBooks: () => backend().ListWEBBooks(),
  getWEBChapter: (book, chapter) => backend().GetWEBChapter(book || 'Genesis', Number(chapter) || 1),

  // Offline Modern English Dictionary (OEWN 2026 + Concise Webster 1913 in SQLite)
  searchWebsterDict: (query, limit = 60) => backend().SearchWebsterDict(query || '', Number(limit) || 60),
  searchBrands: (query = '', sector = 'all', limit = 80) => backend().SearchBrands(query || '', sector || 'all', Number(limit) || 80),
  websterWordCount: () => backend().WebsterWordCount(),
  initProjectMetadata: () => backend().InitProjectMetadata(),
  setFileLocale: (relPath, locale) => backend().SetFileLocale(relPath || '', locale || 'auto'),
  listProjectFileLocales: () => backend().ListProjectFileLocales(),
  searchMARCRelators: (query = '') => backend().SearchMARCRelators(query || ''),
  lookupMARCRelator: (codeOrTerm = '') => backend().LookupMARCRelator(codeOrTerm || ''),
  searchONIXCodeLists: (listNum = 0, query = '') => backend().SearchONIXCodeLists(Number(listNum) || 0, query || ''),
  commitONIXRevision: (products, versionTag = '', commitMessage = '', feedName = 'catalog') =>
    backend().CommitONIXRevision(products || [], versionTag || '', commitMessage || '', feedName || 'catalog'),
  listONIXRevisions: () => backend().ListONIXRevisions(),
  getONIXRevision: (id) => backend().GetONIXRevision(Number(id) || 0),
  deleteONIXRevision: (id) => backend().DeleteONIXRevision(Number(id) || 0),
  exportONIXFormatDialog: (products, format = 'xlsx') => backend().ExportONIXFormatDialog(products || [], format || 'xlsx'),
  geocodeMapPlace: (query = '') => backend().GeocodeMapPlace(query || ''),

  // Dynamic Sourcing & Auto-Generated Project bibliography.md (Readeck + Zotero)
  listProjectSources: (query = '') => backend().ListProjectSources(query || ''),
  saveProjectSource: (src, style = 'chicago') => backend().SaveProjectSource(src, style || 'chicago'),
  deleteProjectSource: (id, style = 'chicago') => backend().DeleteProjectSource(Number(id) || 0, style || 'chicago'),
  clipWebSource: (rawURL) => backend().ClipWebSource(rawURL || ''),
  lookupISBNSource: (isbn) => backend().LookupISBNSource(isbn || ''),
  syncProjectBibliography: (style = 'chicago') => backend().SyncProjectBibliography(style || 'chicago'),
  exportProjectBibTeX: () => backend().ExportProjectBibTeX(),
  runDataURLOCR: (dataURL, lang = 'eng') => backend().RunDataURLOCR(dataURL || '', lang || 'eng'),
  runShellCommand: (cwd, cmdLine) => backend().RunShellCommand(cwd || '', cmdLine || ''),

  // Sigil Power Tools (Saved Searches, Book Reports, Split/Merge, Clips, Auto-TOC & Semantics)
  listSavedSearches: () => backend().ListSavedSearches(),
  saveSavedSearch: (s) => backend().SaveSavedSearch(s),
  deleteSavedSearch: (id) => backend().DeleteSavedSearch(Number(id) || 0),
  runSavedSearchPipeline: (rules, scope = 'all', activeRel = '', dryRun = true) =>
    backend().RunSavedSearchPipeline(rules || [], scope || 'all', activeRel || '', Boolean(dryRun)),
  listStudioClips: () => backend().ListStudioClips(),
  saveStudioClip: (c) => backend().SaveStudioClip(c),
  deleteStudioClip: (id) => backend().DeleteStudioClip(Number(id) || 0),
  generateBookReports: () => backend().GenerateBookReports(),
  splitChapterAtCursor: (relPath, utf16Offset, newFileName = '') =>
    backend().SplitChapterAtCursor(relPath || '', Number(utf16Offset) || 0, newFileName || ''),
  mergeChapters: (relPaths) => backend().MergeChapters(relPaths || []),
  scanBookHeadings: () => backend().ScanBookHeadings(),
  rebuildBookTOC: (items, maxDepth = 2, updateMetadata = true) =>
    backend().RebuildBookTOC(items || [], Number(maxDepth) || 2, Boolean(updateMetadata)),
  listChapterSemantics: () => backend().ListChapterSemantics(),
  setChapterSemantic: (fileName, semType) => backend().SetChapterSemantic(fileName || '', semType || ''),

  // Vellum Book Style Studio (Named Book Styles, Front/Back Matter Wizards, Store Export Profiles)
  applyBookStyleCSS: (cssBody) => backend().ApplyBookStyleCSS(cssBody || ''),
  scaffoldBookElement: (kind, customFileName = '', addToSpine = true) =>
    backend().ScaffoldBookElement(kind || '', customFileName || '', Boolean(addToSpine)),
  buildStoreProfileEPUB: (prof) => backend().BuildStoreProfileEPUB(prof),

  // Atticus Suite (Writing Goals, Chapter Pacing, Clean Print @page CSS & Footnote->Endnote Converter)
  getWritingGoal: () => backend().GetWritingGoal(),
  saveWritingGoal: (g) => backend().SaveWritingGoal(g),
  logWritingSession: (totalWords, wordsWritten = 0) => backend().LogWritingSession(Number(totalWords) || 0, Number(wordsWritten) || 0),
  listWritingSessions: (limit = 30) => backend().ListWritingSessions(Number(limit) || 30),
  getChapterPacingStats: () => backend().GetChapterPacingStats(),
  writeCleanPrintCSS: (cssBody) => backend().WriteCleanPrintCSS(cssBody || ''),
  convertFootnotesToEndnotes: (endnotesFile = 'endnotes.xhtml') => backend().ConvertFootnotesToEndnotes(endnotesFile || 'endnotes.xhtml'),
  saveFileAsDialog: (defaultName, content) => backend().SaveFileAsDialog(defaultName || 'Untitled.txt', content || ''),

  // Native IDE & E-Book Power Plugins
  scanProjectTodos: () => backend().ScanProjectTodos(),
  runTagMechanic: (req) => backend().RunTagMechanic(req),
  setProjectXHTMLLang: (langCode, updateMetadata) => backend().SetProjectXHTMLLang(langCode, Boolean(updateMetadata)),
  auditEPUBAccessibility: () => backend().AuditEPUBAccessibility(),
  saveImageAltTexts: (updates) => backend().SaveImageAltTexts(updates || []),
  runProjectXPathQuery: (query) => backend().RunProjectXPathQuery(query || ''),
  runTypogrifyPolish: (req) => backend().RunTypogrifyPolish(req),
  scanProjectProofingQueue: (lang = 'auto') => backend().ScanProjectProofingQueue(lang || 'auto'),
  formatXMLPrettyOrLinear: (content, linearize = false) => backend().FormatXMLPrettyOrLinear(content || '', Boolean(linearize)),
  savePastedClipboardImage: (preferredName, dataURL) => backend().SavePastedClipboardImage(preferredName || '', dataURL || ''),

  // Standard Ebooks Native Workflow Suite
  scaffoldStandardEbooksProject: (req) => backend().ScaffoldStandardEbooksProject(req),
  runStandardEbooksLint: () => backend().RunStandardEbooksLint(),
  runStandardEbooksSemanticate: (dryRun = true) => backend().RunStandardEbooksSemanticate(Boolean(dryRun)),
  buildStandardEbooksCoverSVG: (title, author, subtitle = '', artDataURL = '', saveToProject = false) =>
    backend().BuildStandardEbooksCoverSVG(title || '', author || '', subtitle || '', artDataURL || '', Boolean(saveToProject)),
  buildStandardEbooksMultiFormat: () => backend().BuildStandardEbooksMultiFormat(),
};
