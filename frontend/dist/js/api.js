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
  createNewProject: (parentDir, folderName, title, author, publisher, formFactor, trimW, trimH) =>
    backend().CreateNewProject(parentDir, folderName, title, author, publisher, formFactor, Number(trimW), Number(trimH)),
  listRecentProjects: () => backend().ListRecentProjects(),
  listProjectsFiltered: (sortBy, query) => backend().ListProjectsFiltered(sortBy || 'recent', query || ''),
  deleteProjectRecord: (id) => backend().DeleteProjectRecord(id),

  readFile: (relPath) => backend().ReadFile(relPath),
  saveFile: (relPath, content) => backend().SaveFile(relPath, content),
  createFile: (relPath, content) => backend().CreateFile(relPath, content),
  createFolder: (relPath) => backend().CreateFolder(relPath),
  renamePath: (oldRel, newRel) => backend().RenamePath(oldRel, newRel),
  copyPath: (srcRel, dstRel = '') => backend().CopyPath(srcRel, dstRel),
  deletePath: (relPath) => backend().DeletePath(relPath),
  openAnyFileDialog: () => backend().OpenAnyFileDialog(),
  searchProject: (query) => backend().SearchProject(query),
  searchProjectRegex: (pattern, isRegex, caseSensitive, wholeWord) =>
    backend().SearchProjectRegex(pattern, Boolean(isRegex), Boolean(caseSensitive), Boolean(wholeWord)),
  replaceInProjectRegex: (pattern, replacement, isRegex, caseSensitive, wholeWord) =>
    backend().ReplaceInProjectRegex(pattern, replacement, Boolean(isRegex), Boolean(caseSensitive), Boolean(wholeWord)),
  regexEvaluate: (text, pattern, replacement, caseSensitive, multiline, dotAll, wholeWord, literal) =>
    backend().RegexEvaluate(text, pattern, replacement, Boolean(caseSensitive), Boolean(multiline), Boolean(dotAll), Boolean(wholeWord), Boolean(literal)),
  formatJSON: (raw, minify) => backend().FormatJSON(raw, Boolean(minify)),

  openEPUBReader: (relOrAbsPath) => backend().OpenEPUBReader(relOrAbsPath),
  openPDFReader: (relOrAbsPath) => backend().OpenPDFReader(relOrAbsPath),
  openBookFileDialog: () => backend().OpenBookFileDialog(),

  inspectFontFile: (relOrAbsPath) => backend().InspectFontFile(relOrAbsPath),
  openFontFileDialog: () => backend().OpenFontFileDialog(),
  inspectImageFile: (relOrAbsPath) => backend().InspectImageFile(relOrAbsPath),
  openImageFileDialog: () => backend().OpenImageFileDialog(),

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
  removeLibraryBook: (id) => backend().RemoveLibraryBook(id),
  validateEPUBFile: (filePath) => backend().ValidateEPUBFile(filePath),

  renderPreview: (relPath, xhtml) => backend().RenderPreview(relPath, xhtml),

  getMetadata: () => backend().GetMetadata(),
  saveMetadata: (meta) => backend().SaveMetadata(meta),

  buildEPUB: () => backend().BuildEPUB(),
  validateProject: () => backend().ValidateProject(),
  listBuildHistory: () => backend().ListBuildHistory(),

  importFileDialog: (addToSpine) => backend().ImportFileDialog(Boolean(addToSpine)),
  convertMarkdownToChapter: (relPath, addToSpine) => backend().ConvertMarkdownToChapter(relPath, Boolean(addToSpine)),

  lookupWord: (word) => backend().LookupWord(word),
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
};
