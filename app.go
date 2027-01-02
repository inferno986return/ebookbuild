package main

import (
	"bytes"
	"context"
	"crypto/md5"
	"crypto/sha256"
	"encoding/base64"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"hash/fnv"
	"image"
	_ "image/gif"
	_ "image/jpeg"
	_ "image/png"
	"io"
	"io/fs"
	"mime"
	"net/http"
	"net/url"
	"os"
	"os/exec"
	"path"
	"path/filepath"
	"regexp"
	"runtime"
	"sort"
	"strconv"
	"strings"
	"sync"
	"sync/atomic"
	"time"

	wailsRuntime "github.com/wailsapp/wails/v2/pkg/runtime"

	"github.com/inferno986return/ebookbuild/internal/db"
	"github.com/inferno986return/ebookbuild/internal/dictionary"
	"github.com/inferno986return/ebookbuild/internal/docreaders"
	"github.com/inferno986return/ebookbuild/internal/epub"
	"github.com/inferno986return/ebookbuild/internal/gitclient"
	"github.com/inferno986return/ebookbuild/internal/importer"
	"github.com/inferno986return/ebookbuild/internal/mediaview"
	"github.com/inferno986return/ebookbuild/internal/onix"
	"github.com/inferno986return/ebookbuild/internal/pdfium"
	"github.com/inferno986return/ebookbuild/internal/proofing"
	"github.com/inferno986return/ebookbuild/internal/pdftools"
	"github.com/inferno986return/ebookbuild/internal/regexlab"
	"github.com/inferno986return/ebookbuild/internal/scanocr"
	"github.com/inferno986return/ebookbuild/internal/shell"
	"github.com/inferno986return/ebookbuild/internal/sqliteview"
	"github.com/inferno986return/ebookbuild/internal/workspace"
)

// App holds the Wails desktop application state and exposes bound methods to the frontend.
type App struct {
	ctx           context.Context
	store         *db.Store
	projectDir    string
	initialTheme  string
	mu            sync.RWMutex
	sessionSeq    atomic.Uint64
	epubSessions   map[string]*epub.ReaderBook
	pdfSessions    map[string]string
	pdfiumSessions map[string]*pdfium.Session
	cbzSessions    map[string]*docreaders.CBZSession
	assetSessions  map[string]string
	portableMode   bool
	startupFiles   []string
	fileHashCache  map[string][2]string
	watchCancel   context.CancelFunc
	watchSig      atomic.Uint64
}

// PDFDocumentInfo describes an opened PDF file powered by native in-process PDFium (zero PDF.js).
type PDFDocumentInfo struct {
	SessionID    string               `json:"sessionId"`
	FilePath     string               `json:"filePath"`
	FileName     string               `json:"fileName"`
	SizeBytes    int64                `json:"sizeBytes"`
	PageCount    int                  `json:"pageCount"`
	URL          string               `json:"url"`
	Engine       string               `json:"engine"`
	NativePDFium bool                 `json:"nativePdfium"`
	Title        string               `json:"title"`
	Author       string               `json:"author"`
	Subject      string               `json:"subject"`
	Pages        []pdfium.PageDim     `json:"pages"`
	Outline      []pdfium.OutlineItem `json:"outline"`
}

// CBZDocumentInfo describes an opened CBZ comic archive for the dedicated CBZ Reader tab.
type CBZDocumentInfo struct {
	SessionID string               `json:"sessionId"`
	FilePath  string               `json:"filePath"`
	FileName  string               `json:"fileName"`
	SizeBytes int64                `json:"sizeBytes"`
	PageCount int                  `json:"pageCount"`
	Meta      docreaders.ComicInfo `json:"meta"`
	Pages     []docreaders.CBZPage `json:"pages"`
}

// ReaderOpenResult is returned when picking an EPUB or PDF to read in a Studio tab.
type ReaderOpenResult struct {
	Kind string           `json:"kind"` // epub or pdf
	EPUB *epub.ReaderBook `json:"epub,omitempty"`
	PDF  *PDFDocumentInfo `json:"pdf,omitempty"`
}

// AppInfo exposes version, stack, and license details (inspired by legacy/about.py).
type AppInfo struct {
	Name        string `json:"name"`
	Version     string `json:"version"`
	GoVersion   string `json:"goVersion"`
	OS          string `json:"os"`
	Arch        string `json:"arch"`
	License     string `json:"license"`
	Publisher   string `json:"publisher"`
	DBPath       string `json:"dbPath"`
	PortableMode bool   `json:"portableMode"`
	SamplePath   string `json:"samplePath"`
	HasSample    bool   `json:"hasSample"`
}

// ProjectState is returned whenever a project is opened or refreshed.
type ProjectState struct {
	Path        string                 `json:"path"`
	Name        string                 `json:"name"`
	Project     db.Project             `json:"project"`
	Metadata    *epub.Metadata         `json:"metadata"`
	HasMetadata bool                   `json:"hasMetadata"`
	Tree        []workspace.FileNode   `json:"tree"`
	Stats       workspace.ProjectStats `json:"stats"`
	Diagnostics []epub.Diagnostic      `json:"diagnostics"`
}

// FileContent represents an open file read from disk.
type FileContent struct {
	Path      string `json:"path"`
	Name      string `json:"name"`
	Ext       string `json:"ext"`
	Content   string `json:"content"`
	WordCount int    `json:"wordCount"`
	SizeBytes int64  `json:"sizeBytes"`
	IsBinary  bool   `json:"isBinary"`
	MediaKind string `json:"mediaKind,omitempty"` // image, audio, video
	MediaURL  string `json:"mediaUrl,omitempty"`
	MimeType  string `json:"mimeType,omitempty"`
	DataURL   string `json:"dataUrl,omitempty"`
}

// NewApp constructs an App backed by SQLite.
func NewApp(store *db.Store) *App {
	return &App{
		store:          store,
		epubSessions:   make(map[string]*epub.ReaderBook),
		pdfSessions:    make(map[string]string),
		pdfiumSessions: make(map[string]*pdfium.Session),
		cbzSessions:    make(map[string]*docreaders.CBZSession),
		assetSessions:  make(map[string]string),
		fileHashCache:  make(map[string][2]string),
	}
}

func (a *App) startup(ctx context.Context) {
	a.ctx = ctx
	if a.store != nil {
		// Delay background dictionary warm-up briefly so initial GetSettings()/GetAppInfo() never wait on SQLite!
		go func() {
			time.Sleep(1200 * time.Millisecond)
			a.store.WarmModernDictionary()
		}()
	}
}

func (a *App) domReady(ctx context.Context) {
	fitWindowToWorkArea(1240, 780)
}

func (a *App) shutdown(ctx context.Context) {
	a.stopWorkspaceWatcher()
	a.mu.Lock()
	pSess := a.pdfiumSessions
	a.pdfiumSessions = make(map[string]*pdfium.Session)
	a.mu.Unlock()
	for _, s := range pSess {
		s.Close()
	}
	if a.store != nil {
		_ = a.store.Close()
	}
}

func (a *App) stopWorkspaceWatcher() {
	a.mu.Lock()
	cancel := a.watchCancel
	a.watchCancel = nil
	a.mu.Unlock()
	if cancel != nil {
		cancel()
	}
}

func computeWorkspaceSignature(rootDir string) uint64 {
	h := fnv.New64a()
	_ = filepath.WalkDir(rootDir, func(p string, d fs.DirEntry, err error) error {
		if err != nil {
			return nil
		}
		name := d.Name()
		if p != rootDir && (strings.HasPrefix(name, ".") || name == "node_modules" || name == "__pycache__") {
			if d.IsDir() {
				return filepath.SkipDir
			}
			return nil
		}
		rel, rerr := filepath.Rel(rootDir, p)
		if rerr != nil {
			return nil
		}
		_, _ = io.WriteString(h, filepath.ToSlash(rel))
		if info, ierr := d.Info(); ierr == nil {
			_, _ = fmt.Fprintf(h, "|%t|%d|%d\n", d.IsDir(), info.Size(), info.ModTime().UnixNano())
		}
		return nil
	})
	return h.Sum64()
}

func (a *App) startWorkspaceWatcher(dir string) {
	a.stopWorkspaceWatcher()
	if dir == "" {
		return
	}
	wctx, cancel := context.WithCancel(context.Background())
	a.mu.Lock()
	a.watchCancel = cancel
	a.mu.Unlock()

	sig := computeWorkspaceSignature(dir)
	a.watchSig.Store(sig)

	go func() {
		ticker := time.NewTicker(2 * time.Second)
		defer ticker.Stop()
		for {
			select {
			case <-wctx.Done():
				return
			case <-ticker.C:
				nextSig := computeWorkspaceSignature(dir)
				prevSig := a.watchSig.Swap(nextSig)
				if nextSig != prevSig && a.ctx != nil {
					wailsRuntime.EventsEmit(a.ctx, "workspace:changed", dir)
				}
			}
		}
	}()
}

func (a *App) refreshWatcherSignature() {
	if a.projectDir != "" {
		a.watchSig.Store(computeWorkspaceSignature(a.projectDir))
	}
}

// --- Native OS Window Theme & Controls ---

func (a *App) SetWindowTitle(title string) {
	if title == "" {
		title = "Ebookbuild Studio"
	}
	wailsRuntime.WindowSetTitle(a.ctx, title)
}

func (a *App) SetNativeWindowTheme(isDark bool) {
	if isDark {
		wailsRuntime.WindowSetDarkTheme(a.ctx)
	} else {
		wailsRuntime.WindowSetLightTheme(a.ctx)
	}
}

func (a *App) WindowMinimise() {
	wailsRuntime.WindowMinimise(a.ctx)
}

func (a *App) WindowToggleMaximise() bool {
	wailsRuntime.WindowToggleMaximise(a.ctx)
	return wailsRuntime.WindowIsMaximised(a.ctx)
}

func (a *App) WindowIsMaximised() bool {
	return wailsRuntime.WindowIsMaximised(a.ctx)
}

func (a *App) WindowToggleFullscreen() bool {
	if wailsRuntime.WindowIsFullscreen(a.ctx) {
		wailsRuntime.WindowUnfullscreen(a.ctx)
		return false
	}
	wailsRuntime.WindowFullscreen(a.ctx)
	return true
}

func (a *App) WindowClose() {
	wailsRuntime.Quit(a.ctx)
}

// OpenExternalURL opens http/https links cleanly in the user's default web browser.
func (a *App) OpenExternalURL(rawURL string) {
	if strings.HasPrefix(rawURL, "http://") || strings.HasPrefix(rawURL, "https://") || strings.HasPrefix(rawURL, "mailto:") {
		wailsRuntime.BrowserOpenURL(a.ctx, rawURL)
	}
}

// GetAppInfo returns version, environment, database path, and sample book discovery.
func (a *App) GetAppInfo() AppInfo {
	sample := a.findSampleProject()
	dbPath := ""
	if a.store != nil {
		dbPath = a.store.Path()
	}
	return AppInfo{
		Name:       "Ebookbuild Studio",
		Version:    "0.1.0-alpha",
		GoVersion:  runtime.Version(),
		OS:         runtime.GOOS,
		Arch:       runtime.GOARCH,
		License:    "GNU General Public License v3.0 (GPLv3)",
		Publisher:  "Motley Press",
		DBPath:       dbPath,
		PortableMode: a.portableMode,
		SamplePath:   sample,
		HasSample:    sample != "",
	}
}

func (a *App) findSampleProject() string {
	candidates := []string{}
	if wd, err := os.Getwd(); err == nil {
		candidates = append(candidates,
			filepath.Join(wd, "e-book"),
			filepath.Join(wd, "..", "e-book"),
			filepath.Join(wd, "..", "..", "e-book"),
		)
	}
	if exe, err := os.Executable(); err == nil {
		exeDir := filepath.Dir(exe)
		candidates = append(candidates,
			filepath.Join(exeDir, "e-book"),
			filepath.Join(exeDir, "..", "..", "e-book"),
		)
	}
	for _, c := range candidates {
		if info, err := os.Stat(filepath.Join(c, "metadata.json")); err == nil && !info.IsDir() {
			if abs, err := filepath.Abs(c); err == nil {
				return abs
			}
		}
	}
	return ""
}

// --- Settings ---

func (a *App) GetSettings() (map[string]string, error) {
	return a.store.GetSettings()
}

func (a *App) SetSetting(key, value string) error {
	if key == "theme" && value != "" {
		a.mu.Lock()
		a.initialTheme = value
		a.mu.Unlock()
	}
	return a.store.SetSetting(key, value)
}

// --- Project Management ---

func (a *App) ChooseDirectoryDialog(title string) (string, error) {
	if title == "" {
		title = "Select Folder"
	}
	return wailsRuntime.OpenDirectoryDialog(a.ctx, wailsRuntime.OpenDialogOptions{
		Title: title,
	})
}

func (a *App) OpenProjectDialog() (*ProjectState, error) {
	opts := wailsRuntime.OpenDialogOptions{
		Title: "Open E-Book Project Folder",
	}
	// Start in the parent directory of the current project so sibling book folders are immediately selectable!
	if a.projectDir != "" {
		parent := filepath.Dir(a.projectDir)
		if info, err := os.Stat(parent); err == nil && info.IsDir() {
			opts.DefaultDirectory = parent
		}
	}
	dir, err := wailsRuntime.OpenDirectoryDialog(a.ctx, opts)
	if err != nil {
		return nil, err
	}
	if dir == "" {
		return nil, nil
	}
	return a.OpenProject(dir)
}

func (a *App) OpenSampleProject() (*ProjectState, error) {
	sample := a.findSampleProject()
	if sample == "" {
		return nil, fmt.Errorf("sample e-book folder not found")
	}
	return a.OpenProject(sample)
}

func (a *App) CreateNewProject(parentDir, folderName, title, author, publisher, formFactor string, trimW, trimH float64, language string) (*ProjectState, error) {
	if strings.TrimSpace(parentDir) == "" {
		return nil, fmt.Errorf("please choose a parent folder")
	}
	if strings.TrimSpace(folderName) == "" {
		folderName = "new-ebook"
	}
	targetDir := filepath.Join(parentDir, folderName)
	if err := workspace.CreateStarterProjectWithLanguage(targetDir, title, author, publisher, formFactor, language, trimW, trimH); err != nil {
		return nil, err
	}
	return a.OpenProject(targetDir)
}

func (a *App) OpenProject(dirPath string) (*ProjectState, error) {
	absDir, err := filepath.Abs(dirPath)
	if err != nil {
		return nil, err
	}
	info, err := os.Stat(absDir)
	if err != nil || !info.IsDir() {
		return nil, fmt.Errorf("folder does not exist: %s", absDir)
	}
	a.stopWorkspaceWatcher()
	a.projectDir = filepath.Clean(absDir)
	a.startWorkspaceWatcher(a.projectDir)

	tree, err := workspace.BuildTree(absDir)
	if err != nil {
		return nil, err
	}

	meta, metaErr := epub.LoadMetadata(absDir)
	hasMeta := metaErr == nil

	trimW, trimH, formFactor := 5.0, 8.0, "paperback"
	if hasMeta && meta.Print != nil {
		trimW = meta.Print.TrimWidthIn
		trimH = meta.Print.TrimHeightIn
		formFactor = meta.Print.FormFactor
	}
	stats := a.computeStatsForDir(absDir, trimW, trimH, formFactor)

	proj := db.Project{
		Name:           filepath.Base(absDir),
		Path:           absDir,
		Title:          filepath.Base(absDir),
		FormFactor:     formFactor,
		TrimWidthIn:    trimW,
		TrimHeightIn:   trimH,
		WordCount:      stats.TotalWords,
		EstimatedPages: stats.EstimatedPages,
	}
	if hasMeta {
		if meta.Title != "" {
			proj.Title = meta.Title
		}
		proj.Author = meta.PrimaryAuthor()
		proj.Publisher = meta.Publisher
		proj.ISBN = meta.ISBN
		proj.EpubVersion = string(meta.EpubVersion)
		proj.CopyrightNotes = meta.CopyrightNotes
	}

	savedProj, err := a.store.UpsertProject(proj)
	if err == nil {
		proj = savedProj
	}
	_ = a.store.SetSetting("lastOpenedProject", absDir)

	diags := []epub.Diagnostic{}
	if hasMeta {
		diags = epub.RunProjectPreflight(absDir, a.loadPreflightRuleConfig())
	}

	return &ProjectState{
		Path:        absDir,
		Name:        filepath.Base(absDir),
		Project:     proj,
		Metadata:    meta,
		HasMetadata: hasMeta,
		Tree:        tree,
		Stats:       stats,
		Diagnostics: diags,
	}, nil
}

func (a *App) RefreshProject() (*ProjectState, error) {
	if a.projectDir == "" {
		return nil, fmt.Errorf("no project currently open")
	}
	return a.OpenProject(a.projectDir)
}

func (a *App) ListRecentProjects() ([]db.Project, error) {
	return a.store.ListProjects()
}

func (a *App) ListProjectsFiltered(sortBy, query string) ([]db.Project, error) {
	return a.store.ListProjectsFiltered(sortBy, query)
}

func (a *App) DeleteProjectRecord(id int64) error {
	return a.store.DeleteProject(id)
}

func (a *App) PruneMissingProjects() (int, error) {
	return a.store.PruneMissingProjects()
}

func (a *App) RelinkProjectDialog(id int64) (*ProjectState, error) {
	dir, err := wailsRuntime.OpenDirectoryDialog(a.ctx, wailsRuntime.OpenDialogOptions{
		Title: "Locate Moved Book Project Folder",
	})
	if err != nil || dir == "" {
		return nil, err
	}
	if err := a.store.RelinkProjectPath(id, dir); err != nil {
		return nil, err
	}
	return a.OpenProject(dir)
}

// projectMediaHandler serves project media, built-in EPUB reader chapters/assets,
// and external PDF files with full HTTP Range seeking support.
// Kept unexported so Wails binding reflection never attempts to bind http.Handler.
func (a *App) projectMediaHandler() http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		switch {
		case r.URL.Path == "/studio-boot.js":
			a.mu.RLock()
			th := a.initialTheme
			a.mu.RUnlock()
			if th == "" {
				th = "motley-dark"
			}
			var settingsJSON []byte
			if a.store != nil {
				if sm, serr := a.store.GetSettings(); serr == nil {
					settingsJSON, _ = json.Marshal(sm)
				}
			}
			if len(settingsJSON) == 0 {
				settingsJSON = []byte("{}")
			}
			w.Header().Set("Content-Type", "application/javascript; charset=utf-8")
			w.Header().Set("Cache-Control", "no-store")
			_, _ = fmt.Fprintf(w, "document.documentElement.setAttribute('data-theme',%q);window.__STUDIO_BOOT__={theme:%q,settings:%s};try{localStorage.setItem('ebs.theme',%q);}catch(_){}\n", th, th, string(settingsJSON), th)
			return

		case strings.HasPrefix(r.URL.Path, "/epub-reader/"):
			rest := strings.TrimPrefix(r.URL.Path, "/epub-reader/")
			slash := strings.IndexByte(rest, '/')
			if slash <= 0 {
				http.NotFound(w, r)
				return
			}
			sessID := rest[:slash]
			hrefRaw := rest[slash+1:]
			hrefDecoded, err := url.PathUnescape(hrefRaw)
			if err != nil {
				http.Error(w, "invalid epub asset path", http.StatusBadRequest)
				return
			}
			hrefClean := path.Clean(hrefDecoded)
			a.mu.RLock()
			book := a.epubSessions[sessID]
			a.mu.RUnlock()
			if book == nil {
				http.NotFound(w, r)
				return
			}
			data, canonicalPath, ok := book.LookupFile(hrefClean)
			if !ok {
				http.NotFound(w, r)
				return
			}
			w.Header().Set("Content-Type", epub.MimeForArchivePath(canonicalPath))
			w.Header().Set("Access-Control-Allow-Origin", "*")
			w.Header().Set("Cache-Control", "no-store")
			_, _ = w.Write(data)
			return

		case strings.HasPrefix(r.URL.Path, "/external-pdf/"):
			sessID := strings.TrimPrefix(r.URL.Path, "/external-pdf/")
			a.mu.RLock()
			full := a.pdfSessions[sessID]
			a.mu.RUnlock()
			if full == "" {
				http.NotFound(w, r)
				return
			}
			w.Header().Set("Content-Type", "application/pdf")
			w.Header().Set("Access-Control-Allow-Origin", "*")
			http.ServeFile(w, r, full)
			return

		case strings.HasPrefix(r.URL.Path, "/pdfium-page/"):
			rest := strings.TrimPrefix(r.URL.Path, "/pdfium-page/")
			parts := strings.SplitN(rest, "/", 2)
			if len(parts) != 2 {
				http.NotFound(w, r)
				return
			}
			sessID := parts[0]
			pageNum, err := strconv.Atoi(parts[1])
			if err != nil || pageNum < 1 {
				http.Error(w, "invalid page", http.StatusBadRequest)
				return
			}
			a.mu.RLock()
			sess := a.pdfiumSessions[sessID]
			a.mu.RUnlock()
			if sess == nil {
				http.NotFound(w, r)
				return
			}
			wPx, _ := strconv.Atoi(r.URL.Query().Get("w"))
			if wPx <= 0 {
				wPx = 1100
			}
			asJPEG := strings.EqualFold(r.URL.Query().Get("fmt"), "jpg") || strings.EqualFold(r.URL.Query().Get("fmt"), "jpeg")
			data, ct, err := sess.RenderPage(pageNum, wPx, asJPEG)
			if err != nil {
				http.Error(w, err.Error(), http.StatusInternalServerError)
				return
			}
			w.Header().Set("Content-Type", ct)
			w.Header().Set("Access-Control-Allow-Origin", "*")
			w.Header().Set("Cache-Control", "public, max-age=120")
			_, _ = w.Write(data)
			return

		case strings.HasPrefix(r.URL.Path, "/library-pdf-cover/"):
			idStr := strings.TrimPrefix(r.URL.Path, "/library-pdf-cover/")
			id, err := strconv.ParseInt(idStr, 10, 64)
			if err != nil || id <= 0 || a.store == nil {
				http.NotFound(w, r)
				return
			}
			book, err := a.store.GetLibraryBookByID(id)
			if err != nil || book.FilePath == "" {
				http.NotFound(w, r)
				return
			}
			sess, err := pdfium.Open(book.FilePath, "")
			if err != nil {
				http.NotFound(w, r)
				return
			}
			data, ct, rerr := sess.RenderPage(1, 240, true)
			sess.Close()
			if rerr != nil || len(data) == 0 {
				http.NotFound(w, r)
				return
			}
			dataURL := "data:" + ct + ";base64," + base64.StdEncoding.EncodeToString(data)
			_ = a.store.UpdateLibraryBookCover(id, dataURL)
			w.Header().Set("Content-Type", ct)
			w.Header().Set("Access-Control-Allow-Origin", "*")
			w.Header().Set("Cache-Control", "public, max-age=3600")
			_, _ = w.Write(data)
			return

		case strings.HasPrefix(r.URL.Path, "/cbz-page/"):
			rest := strings.TrimPrefix(r.URL.Path, "/cbz-page/")
			parts := strings.SplitN(rest, "/", 2)
			if len(parts) != 2 {
				http.NotFound(w, r)
				return
			}
			pageNum, err := strconv.Atoi(parts[1])
			if err != nil || pageNum < 1 {
				http.NotFound(w, r)
				return
			}
			a.mu.RLock()
			sess := a.cbzSessions[parts[0]]
			a.mu.RUnlock()
			data, ct, ok := sess.PageData(pageNum)
			if !ok {
				http.NotFound(w, r)
				return
			}
			w.Header().Set("Content-Type", ct)
			w.Header().Set("Access-Control-Allow-Origin", "*")
			w.Header().Set("Cache-Control", "public, max-age=3600")
			_, _ = w.Write(data)
			return

		case strings.HasPrefix(r.URL.Path, "/library-cover/"):
			idStr := strings.TrimPrefix(r.URL.Path, "/library-cover/")
			id, err := strconv.ParseInt(idStr, 10, 64)
			if err != nil || id <= 0 || a.store == nil {
				http.NotFound(w, r)
				return
			}
			dataURL, err := a.store.GetLibraryBookCover(id)
			if err != nil || dataURL == "" {
				http.NotFound(w, r)
				return
			}
			if !strings.HasPrefix(dataURL, "data:") {
				http.NotFound(w, r)
				return
			}
			comma := strings.IndexByte(dataURL, ',')
			if comma <= 5 {
				http.NotFound(w, r)
				return
			}
			header := dataURL[5:comma]
			payload := dataURL[comma+1:]
			mimeType := "image/jpeg"
			if semi := strings.IndexByte(header, ';'); semi > 0 {
				mimeType = header[:semi]
			} else if header != "" {
				mimeType = header
			}
			raw, err := base64.StdEncoding.DecodeString(payload)
			if err != nil {
				http.NotFound(w, r)
				return
			}
			w.Header().Set("Content-Type", mimeType)
			w.Header().Set("Cache-Control", "public, max-age=3600")
			w.Header().Set("Access-Control-Allow-Origin", "*")
			_, _ = w.Write(raw)
			return

		case strings.HasPrefix(r.URL.Path, "/library-pdf/"):
			idStr := strings.TrimPrefix(r.URL.Path, "/library-pdf/")
			id, err := strconv.ParseInt(idStr, 10, 64)
			if err != nil || id <= 0 || a.store == nil {
				http.NotFound(w, r)
				return
			}
			book, err := a.store.GetLibraryBookByID(id)
			if err != nil || book.MediaType != "pdf" || book.FilePath == "" {
				http.NotFound(w, r)
				return
			}
			w.Header().Set("Content-Type", "application/pdf")
			w.Header().Set("Access-Control-Allow-Origin", "*")
			http.ServeFile(w, r, book.FilePath)
			return

		case strings.HasPrefix(r.URL.Path, "/studio-asset/"):
			sessID := strings.TrimPrefix(r.URL.Path, "/studio-asset/")
			a.mu.RLock()
			full := a.assetSessions[sessID]
			a.mu.RUnlock()
			if full == "" {
				http.NotFound(w, r)
				return
			}
			raw, rerr := os.ReadFile(full)
			if rerr != nil {
				http.NotFound(w, r)
				return
			}
			if mt := epubMediaMime(strings.ToLower(filepath.Ext(full))); mt != "" {
				w.Header().Set("Content-Type", mt)
			}
			w.Header().Set("Access-Control-Allow-Origin", "*")
			w.Header().Set("Cache-Control", "no-store")
			_, _ = w.Write(raw)
			return

		case strings.HasPrefix(r.URL.Path, "/project-media/"):
			if a.projectDir == "" {
				http.NotFound(w, r)
				return
			}
			relRaw := strings.TrimPrefix(r.URL.Path, "/project-media/")
			relDecoded, err := url.PathUnescape(relRaw)
			if err != nil {
				http.Error(w, "invalid media path", http.StatusBadRequest)
				return
			}
			full, err := workspace.SafeJoin(a.projectDir, relDecoded)
			if err != nil {
				http.Error(w, "forbidden", http.StatusForbidden)
				return
			}
			if mt := epubMediaMime(strings.ToLower(filepath.Ext(full))); mt != "" {
				w.Header().Set("Content-Type", mt)
			}
			w.Header().Set("Access-Control-Allow-Origin", "*")
			http.ServeFile(w, r, full)
			return

		case strings.HasPrefix(r.URL.Path, "/map-tile/"):
			a.serveMapTileProxy(w, r)
			return

		case r.URL.Path == "/map-geocode":
			a.serveMapGeocodeProxy(w, r)
			return

		default:
			http.NotFound(w, r)
		}
	})
}

func (a *App) resolveProjectOrAbs(target string) (string, error) {
	if filepath.IsAbs(target) {
		return target, nil
	}
	if a.projectDir == "" {
		return "", fmt.Errorf("no project open")
	}
	return workspace.SafeJoin(a.projectDir, target)
}

// OpenEPUBReader parses an .epub file and registers an in-memory reading session.
func (a *App) OpenEPUBReader(relOrAbsPath string) (*epub.ReaderBook, error) {
	full, err := a.resolveProjectOrAbs(relOrAbsPath)
	if err != nil {
		return nil, err
	}
	sessID := fmt.Sprintf("epub-%d", a.sessionSeq.Add(1))
	book, err := epub.OpenEPUBForReading(sessID, full)
	if err != nil {
		return nil, err
	}
	a.mu.Lock()
	a.epubSessions[sessID] = book
	a.mu.Unlock()
	_ = a.store.TouchLibraryBookRead(full)
	return book, nil
}

// OpenLiveEPUBSimulator launches the built-in EPUB Reader directly against the currently open
// book project on disk — testing pagination, spreads, TOC, landmarks, CSS, and fonts without compiling a .epub!
func (a *App) OpenLiveEPUBSimulator() (*epub.ReaderBook, error) {
	if a.projectDir == "" {
		return nil, fmt.Errorf("open a book project first to run the EPUB Simulator")
	}
	book, err := epub.OpenProjectAsLiveBook(a.projectDir)
	if err != nil {
		return nil, err
	}
	sessID := fmt.Sprintf("sim-%d", a.sessionSeq.Add(1))
	book.SessionID = sessID
	a.mu.Lock()
	a.epubSessions[sessID] = book
	a.mu.Unlock()
	return book, nil
}

// ListSiblingImages returns naturally-sorted paths of all images in the same folder as relOrAbsPath
// so the Image Previewer supports Windows 11 Photos-style Left/Right arrow navigation.
func (a *App) ListSiblingImages(relOrAbsPath string) ([]string, error) {
	full, err := a.resolveProjectOrAbs(relOrAbsPath)
	if err != nil {
		return nil, err
	}
	dir := filepath.Dir(full)
	entries, err := os.ReadDir(dir)
	if err != nil {
		return nil, err
	}
	imgExts := map[string]bool{
		".png": true, ".apng": true, ".jpg": true, ".jpeg": true,
		".gif": true, ".webp": true, ".avif": true, ".bmp": true, ".ico": true, ".svg": true,
	}
	var out []string
	for _, e := range entries {
		if e.IsDir() {
			continue
		}
		if imgExts[strings.ToLower(filepath.Ext(e.Name()))] {
			out = append(out, filepath.Join(dir, e.Name()))
		}
	}
	sort.Slice(out, func(i, j int) bool {
		return workspace.NaturalLess(filepath.Base(out[i]), filepath.Base(out[j]))
	})
	return out, nil
}

// OpenPDFReader loads a .pdf into native in-process PDFium (zero file locking, zero PDF.js).
func (a *App) OpenPDFReader(relOrAbsPath string) (*PDFDocumentInfo, error) {
	full, err := a.resolveProjectOrAbs(relOrAbsPath)
	if err != nil {
		return nil, err
	}
	info, err := os.Stat(full)
	if err != nil {
		return nil, err
	}
	sessID := fmt.Sprintf("pdf-%d", a.sessionSeq.Add(1))
	a.mu.Lock()
	a.pdfSessions[sessID] = full
	a.mu.Unlock()
	_ = a.store.TouchLibraryBookRead(full)

	res := &PDFDocumentInfo{
		SessionID: sessID,
		FilePath:  full,
		FileName:  filepath.Base(full),
		SizeBytes: info.Size(),
		URL:       "/external-pdf/" + sessID,
		Engine:    pdfium.EngineName(),
	}

	if pSess, perr := pdfium.Open(full, ""); perr == nil {
		a.mu.Lock()
		a.pdfiumSessions[sessID] = pSess
		a.mu.Unlock()
		di := pSess.Info()
		res.PageCount = di.PageCount
		res.Engine = di.Engine
		res.NativePDFium = pdfium.Available()
		res.Title = di.Title
		res.Author = di.Author
		res.Subject = di.Subject
		res.Pages = di.Pages
		res.Outline = di.Outline
	} else if meta, merr := epub.ExtractLibraryPDF(full, "Reference"); merr == nil {
		res.PageCount = meta.PageCount
	}
	return res, nil
}

func (a *App) ReloadPDFSession(sessionID string) (*PDFDocumentInfo, error) {
	a.mu.Lock()
	filePath := a.pdfSessions[sessionID]
	old := a.pdfiumSessions[sessionID]
	delete(a.pdfiumSessions, sessionID)
	a.mu.Unlock()
	if old != nil {
		old.Close()
	}
	if filePath == "" {
		return nil, fmt.Errorf("PDF session not found")
	}
	return a.OpenPDFReader(filePath)
}

func (a *App) PDFGetPageText(sessionID string, page int) (*pdfium.PageText, error) {
	a.mu.RLock()
	sess := a.pdfiumSessions[sessionID]
	a.mu.RUnlock()
	if sess == nil {
		return &pdfium.PageText{Page: page, Spans: []pdfium.TextSpan{}}, nil
	}
	return sess.ExtractPageText(page)
}

func (a *App) PDFSearchText(sessionID, query string) ([]pdfium.SearchHit, error) {
	a.mu.RLock()
	sess := a.pdfiumSessions[sessionID]
	a.mu.RUnlock()
	if sess == nil {
		return []pdfium.SearchHit{}, nil
	}
	return sess.Search(query, 200)
}

// --- Dedicated Native CBZ Comic Reader & XPS Reader ---

func (a *App) OpenCBZReader(relOrAbsPath string) (*CBZDocumentInfo, error) {
	full, err := a.resolveProjectOrAbs(relOrAbsPath)
	if err != nil {
		return nil, err
	}
	sess, err := docreaders.OpenCBZ(full)
	if err != nil {
		return nil, err
	}
	sessID := fmt.Sprintf("cbz-%d", a.sessionSeq.Add(1))
	a.mu.Lock()
	a.cbzSessions[sessID] = sess
	a.mu.Unlock()
	pages := make([]docreaders.CBZPage, len(sess.Pages))
	for i := range sess.Pages {
		pages[i] = docreaders.CBZPage{
			Index: i + 1,
			Name:  fmt.Sprintf("Page %d", i+1),
			URL:   fmt.Sprintf("/cbz-page/%s/%d", sessID, i+1),
		}
	}
	return &CBZDocumentInfo{
		SessionID: sessID,
		FilePath:  sess.FilePath,
		FileName:  sess.FileName,
		SizeBytes: sess.SizeBytes,
		PageCount: len(sess.Pages),
		Meta:      sess.Meta,
		Pages:     pages,
	}, nil
}

func (a *App) OpenCBZFileDialog() (*CBZDocumentInfo, error) {
	src, err := wailsRuntime.OpenFileDialog(a.ctx, wailsRuntime.OpenDialogOptions{
		Title: "Open Comic Archive (.cbz)",
		Filters: []wailsRuntime.FileFilter{
			{DisplayName: "CBZ Comic Archive (*.cbz)", Pattern: "*.cbz"},
			{DisplayName: "All Files (*.*)", Pattern: "*.*"},
		},
	})
	if err != nil || src == "" {
		return nil, err
	}
	return a.OpenCBZReader(src)
}

func (a *App) OpenXPSReader(relOrAbsPath string) (*docreaders.XPSSession, error) {
	full, err := a.resolveProjectOrAbs(relOrAbsPath)
	if err != nil {
		return nil, err
	}
	return docreaders.OpenXPS(full)
}

func (a *App) OpenXPSFileDialog() (*docreaders.XPSSession, error) {
	src, err := wailsRuntime.OpenFileDialog(a.ctx, wailsRuntime.OpenDialogOptions{
		Title: "Open XPS / OpenXPS Document (.xps, .oxps)",
		Filters: []wailsRuntime.FileFilter{
			{DisplayName: "XPS Documents (*.xps, *.oxps)", Pattern: "*.xps;*.oxps"},
			{DisplayName: "All Files (*.*)", Pattern: "*.*"},
		},
	})
	if err != nil || src == "" {
		return nil, err
	}
	return a.OpenXPSReader(src)
}

// --- Portable SQLite Backup / Restore / Merge & Portable Mode ---

func (a *App) BackupStudioDBDialog() (*db.BackupSummary, error) {
	dest, err := wailsRuntime.SaveFileDialog(a.ctx, wailsRuntime.SaveDialogOptions{
		Title:           "Export Clean Portable Studio Backup (studio.db)",
		DefaultFilename: fmt.Sprintf("ebookbuild-studio-backup-%s.db", time.Now().Format("20060102")),
		Filters:         []wailsRuntime.FileFilter{{DisplayName: "SQLite Database (*.db)", Pattern: "*.db"}},
	})
	if err != nil || dest == "" {
		return nil, err
	}
	return a.store.BackupToFile(dest)
}

func (a *App) RestoreStudioDBDialog(merge bool) (*db.BackupSummary, error) {
	title := "Restore Full Studio Backup (Replaces studio.db)"
	if merge {
		title = "Smart Merge Portable Studio Backup (Keeps Local Paths)"
	}
	src, err := wailsRuntime.OpenFileDialog(a.ctx, wailsRuntime.OpenDialogOptions{
		Title:   title,
		Filters: []wailsRuntime.FileFilter{{DisplayName: "SQLite Backup (*.db, *.sqlite)", Pattern: "*.db;*.sqlite"}},
	})
	if err != nil || src == "" {
		return nil, err
	}
	return a.store.RestoreFromFile(src, merge)
}

func (a *App) EnablePortableMode() (*db.BackupSummary, error) {
	exe, err := os.Executable()
	if err != nil {
		return nil, err
	}
	exeDir := filepath.Dir(exe)
	portDB := filepath.Join(exeDir, "studio.db")
	sum, err := a.store.BackupToFile(portDB)
	if err != nil {
		return nil, err
	}
	_ = os.WriteFile(filepath.Join(exeDir, "portable.txt"), []byte("Ebookbuild Studio Portable Mode enabled — studio.db lives beside ebookbuild-studio.exe\n"), 0o644)
	sum.Message = fmt.Sprintf("Portable Mode enabled! Restart Studio to use %s (copy entire folder to USB/OneDrive/any PC).", portDB)
	return sum, nil
}

func (a *App) RevealStudioDB() error {
	if a.store == nil || a.store.Path() == "" {
		return fmt.Errorf("database path unavailable")
	}
	return a.RevealInFileExplorer(a.store.Path())
}

func (a *App) registerAssetSession(fullPath string) string {
	sessID := fmt.Sprintf("asset-%d", a.sessionSeq.Add(1))
	a.mu.Lock()
	a.assetSessions[sessID] = fullPath
	a.mu.Unlock()
	return "/studio-asset/" + sessID
}

// --- Font & Image Previewer Inspection (Pure-Go SFNT/WOFF & Image/EXIF) ---

func (a *App) InspectFontFile(relOrAbsPath string) (*mediaview.FontInfo, error) {
	full, err := a.resolveProjectOrAbs(relOrAbsPath)
	if err != nil {
		return nil, err
	}
	fi, err := mediaview.InspectFont(full)
	if err != nil {
		return nil, err
	}
	fi.URL = a.registerAssetSession(full)
	return fi, nil
}

func (a *App) OpenFontFileDialog() (*mediaview.FontInfo, error) {
	src, err := wailsRuntime.OpenFileDialog(a.ctx, wailsRuntime.OpenDialogOptions{
		Title: "Open Font in Font Previewer",
		Filters: []wailsRuntime.FileFilter{
			{DisplayName: "Font Files (*.ttf, *.otf, *.woff, *.woff2)", Pattern: "*.ttf;*.otf;*.woff;*.woff2"},
			{DisplayName: "All Files (*.*)", Pattern: "*.*"},
		},
	})
	if err != nil || src == "" {
		return nil, err
	}
	return a.InspectFontFile(src)
}

// GetLanguageOrthographies returns the built-in Hyperglot-style language orthographies for Character Map sorting.
func (a *App) GetLanguageOrthographies() []mediaview.LanguageOrthography {
	return mediaview.LanguageOrthographies()
}

// InspectBundledFontCoverage analyzes a bundled Studio font's real SFNT cmap for Unicode block & Hyperglot language support.
func (a *App) InspectBundledFontCoverage(fontID string) (*mediaview.FontCoverageReport, error) {
	bundled := map[string][2]string{
		"literata":     {"Literata", "frontend/dist/fonts/Literata-Roman.ttf"},
		"charis":       {"Charis SIL", "frontend/dist/fonts/Charis-Regular.ttf"},
		"roboto":       {"Roboto", "frontend/dist/fonts/Roboto-Roman.ttf"},
		"vollkorn":     {"Vollkorn", "frontend/dist/fonts/Vollkorn-Roman.ttf"},
		"merriweather": {"Merriweather", "frontend/dist/fonts/Merriweather-Roman.ttf"},
		"goudy":        {"Sorts Mill Goudy", "frontend/dist/fonts/SortsMillGoudy-Regular.ttf"},
		"cascadia":     {"Cascadia Mono", "frontend/dist/fonts/CascadiaMono-Roman.ttf"},
	}
	entry, ok := bundled[strings.ToLower(strings.TrimSpace(fontID))]
	if !ok {
		entry = bundled["literata"]
	}
	raw, err := assets.ReadFile(entry[1])
	if err != nil {
		return nil, fmt.Errorf("read bundled font %s: %w", entry[0], err)
	}
	return mediaview.AnalyzeFontCoverageBytes(entry[0], raw)
}

// InspectCustomFontCoverageDialog lets the user pick any local .ttf/.otf/.woff font and run Hyperglot language & cmap analysis.
func (a *App) InspectCustomFontCoverageDialog() (*mediaview.FontCoverageReport, error) {
	src, err := wailsRuntime.OpenFileDialog(a.ctx, wailsRuntime.OpenDialogOptions{
		Title: "Analyze Font Language & Unicode Support (Hyperglot)",
		Filters: []wailsRuntime.FileFilter{
			{DisplayName: "SFNT / WOFF Fonts (*.ttf, *.otf, *.woff)", Pattern: "*.ttf;*.otf;*.woff"},
			{DisplayName: "All Files (*.*)", Pattern: "*.*"},
		},
	})
	if err != nil || src == "" {
		return nil, err
	}
	rep, err := mediaview.AnalyzeFontCoverageFile(src)
	if err != nil {
		return nil, err
	}
	rep.FontURL = a.registerAssetSession(src)
	return rep, nil
}

func (a *App) InspectImageFile(relOrAbsPath string) (*mediaview.ImageInfo, error) {
	full, err := a.resolveProjectOrAbs(relOrAbsPath)
	if err != nil {
		return nil, err
	}
	ii, err := mediaview.InspectImage(full)
	if err != nil {
		return nil, err
	}
	ii.URL = a.registerAssetSession(full)
	return ii, nil
}

func (a *App) OpenImageFileDialog() (*mediaview.ImageInfo, error) {
	src, err := wailsRuntime.OpenFileDialog(a.ctx, wailsRuntime.OpenDialogOptions{
		Title: "Open Image in Image Previewer",
		Filters: []wailsRuntime.FileFilter{
			{DisplayName: "Images (*.png, *.jpg, *.jpeg, *.gif, *.apng, *.webp, *.avif, *.svg, *.bmp, *.ico)", Pattern: "*.png;*.jpg;*.jpeg;*.gif;*.apng;*.webp;*.avif;*.svg;*.bmp;*.ico"},
			{DisplayName: "All Files (*.*)", Pattern: "*.*"},
		},
	})
	if err != nil || src == "" {
		return nil, err
	}
	return a.InspectImageFile(src)
}

func (a *App) PreviewImageEdit(req mediaview.ImageEditRequest) (*mediaview.ImageEditResult, error) {
	full, err := a.resolveProjectOrAbs(req.SourcePath)
	if err != nil {
		return nil, err
	}
	req.SourcePath = full
	return mediaview.PreviewEditImage(req)
}

func (a *App) CommitImageEdit(req mediaview.ImageEditRequest, destPath string) (*mediaview.ImageEditResult, error) {
	full, err := a.resolveProjectOrAbs(req.SourcePath)
	if err != nil {
		return nil, err
	}
	req.SourcePath = full
	target := ""
	if strings.TrimSpace(destPath) != "" {
		target, err = a.resolveProjectOrAbs(destPath)
		if err != nil {
			return nil, err
		}
	}
	res, err := mediaview.CommitEditImage(req, target)
	if err == nil {
		a.refreshWatcherSignature()
	}
	return res, err
}

// RenderXHTMLWithTempImage renders a project XHTML file with occurrences of targetImgFile swapped to tempDataURL
// so authors can test resized/cropped images inside a real chapter before overwriting the file on disk.
func (a *App) RenderXHTMLWithTempImage(relXHTMLPath, targetImgFile, tempDataURL string) (string, error) {
	if a.projectDir == "" {
		return "", fmt.Errorf("open a project first to test in XHTML")
	}
	full, err := workspace.SafeJoin(a.projectDir, relXHTMLPath)
	if err != nil {
		return "", err
	}
	raw, err := os.ReadFile(full)
	if err != nil {
		return "", err
	}
	src := string(raw)
	baseTarget := strings.ToLower(filepath.Base(targetImgFile))
	if baseTarget != "" && tempDataURL != "" {
		src = reImgSrc.ReplaceAllStringFunc(src, func(match string) string {
			m := reImgSrc.FindStringSubmatch(match)
			if len(m) < 4 {
				return match
			}
			if strings.ToLower(path.Base(filepath.ToSlash(m[2]))) == baseTarget {
				return m[1] + tempDataURL + m[3]
			}
			return match
		})
	}
	return a.RenderPreview(relXHTMLPath, src)
}

// ExtractProjectCSSSymbols indexes all .class and #id selectors across the open project's .css files.
func (a *App) ExtractProjectCSSSymbols() workspace.CSSSymbolIndex {
	return workspace.ExtractCSSSymbols(a.projectDir)
}

// GetStartupFiles returns any file paths passed on the command line (e.g. "Open with Ebookbuild Studio" for .txt/.xhtml/.epub).
func (a *App) GetStartupFiles() []string {
	out := make([]string, len(a.startupFiles))
	copy(out, a.startupFiles)
	a.startupFiles = nil
	return out
}

// OpenAnyFileDialog lets the user open any file on disk (EPUB, PDF, Font, Image, SQLite, XHTML, Markdown, Code, Text).
func (a *App) OpenAnyFileDialog() (string, error) {
	return wailsRuntime.OpenFileDialog(a.ctx, wailsRuntime.OpenDialogOptions{
		Title: "Open File in Ebookbuild Studio",
		Filters: []wailsRuntime.FileFilter{
			{DisplayName: "All Supported Files", Pattern: "*.xhtml;*.html;*.htm;*.css;*.md;*.markdown;*.txt;*.json;*.xml;*.opf;*.ncx;*.svg;*.epub;*.pdf;*.ttf;*.otf;*.woff;*.woff2;*.png;*.apng;*.jpg;*.jpeg;*.gif;*.webp;*.avif;*.bmp;*.ico;*.db;*.sqlite;*.sqlite3;*.go;*.js;*.py;*.pl;*.v;*.vba;*.bat;*.cmd;*.sh"},
			{DisplayName: "E-Books & PDFs (*.epub, *.pdf)", Pattern: "*.epub;*.pdf"},
			{DisplayName: "Manuscripts & Code (*.xhtml, *.css, *.md, *.json, *.txt)", Pattern: "*.xhtml;*.html;*.css;*.md;*.markdown;*.json;*.xml;*.txt;*.svg;*.go;*.js;*.py"},
			{DisplayName: "Fonts & Images", Pattern: "*.ttf;*.otf;*.woff;*.woff2;*.png;*.apng;*.jpg;*.jpeg;*.gif;*.webp;*.avif;*.bmp;*.ico"},
			{DisplayName: "SQLite Databases (*.db, *.sqlite, *.sqlite3)", Pattern: "*.db;*.sqlite;*.sqlite3;*.db3"},
			{DisplayName: "All Files (*.*)", Pattern: "*.*"},
		},
	})
}

// OpenBookFileDialog lets the user open any EPUB or PDF file directly inside Studio's Reader tab.
func (a *App) OpenBookFileDialog() (*ReaderOpenResult, error) {
	src, err := wailsRuntime.OpenFileDialog(a.ctx, wailsRuntime.OpenDialogOptions{
		Title: "Open EPUB or PDF in Ebookbuild Studio Reader",
		Filters: []wailsRuntime.FileFilter{
			{DisplayName: "E-Books & Proofs (*.epub, *.pdf)", Pattern: "*.epub;*.pdf"},
			{DisplayName: "EPUB Files (*.epub)", Pattern: "*.epub"},
			{DisplayName: "PDF Documents (*.pdf)", Pattern: "*.pdf"},
		},
	})
	if err != nil || src == "" {
		return nil, err
	}
	ext := strings.ToLower(filepath.Ext(src))
	if ext == ".epub" {
		book, err := a.OpenEPUBReader(src)
		if err != nil {
			return nil, err
		}
		return &ReaderOpenResult{Kind: "epub", EPUB: book}, nil
	}
	if ext == ".pdf" {
		pdf, err := a.OpenPDFReader(src)
		if err != nil {
			return nil, err
		}
		return &ReaderOpenResult{Kind: "pdf", PDF: pdf}, nil
	}
	return nil, fmt.Errorf("unsupported reader format: %s", ext)
}

// --- Read-Only SQLite Inspector (Magic-Header Verified) ---

func (a *App) OpenSQLiteDB(relOrAbsPath string) (*sqliteview.DatabaseInfo, error) {
	full, err := a.resolveProjectOrAbs(relOrAbsPath)
	if err != nil {
		return nil, err
	}
	return sqliteview.Inspect(full)
}

func (a *App) OpenStudioSQLiteDB() (*sqliteview.DatabaseInfo, error) {
	if a.store == nil || a.store.Path() == "" || a.store.Path() == ":memory:" {
		return nil, fmt.Errorf("studio SQLite database path is unavailable")
	}
	// Ensure lazy-seeded reference tables are populated so the read-only explorer shows all tables immediately.
	_ = a.store.BrandCount()
	_, _ = a.store.OrgsGovCounts()
	_ = a.store.WebsterWordCount()
	_, _ = a.store.ListWEBBooks()
	_, _ = a.store.ListOCRConfusions()
	_, _ = a.store.ListLanguagePangrams()
	_, _ = a.store.ListResearchSources(a.projectDir, "")
	return sqliteview.Inspect(a.store.Path())
}

func (a *App) OpenSQLiteFileDialog() (*sqliteview.DatabaseInfo, error) {
	src, err := wailsRuntime.OpenFileDialog(a.ctx, wailsRuntime.OpenDialogOptions{
		Title: "Open SQLite 3 Database",
		Filters: []wailsRuntime.FileFilter{
			{DisplayName: "SQLite Databases (*.db, *.sqlite, *.sqlite3, *.db3)", Pattern: "*.db;*.sqlite;*.sqlite3;*.db3"},
			{DisplayName: "All Files (*.*)", Pattern: "*.*"},
		},
	})
	if err != nil || src == "" {
		return nil, err
	}
	return sqliteview.Inspect(src)
}

func (a *App) QuerySQLiteTable(dbPath, tableName string, limit, offset int, sortCol, sortDir, filter string) (*sqliteview.QueryResult, error) {
	full, err := a.resolveProjectOrAbs(dbPath)
	if err != nil {
		return nil, err
	}
	return sqliteview.QueryTableFiltered(full, tableName, limit, offset, sortCol, sortDir, filter)
}

func (a *App) RunSQLiteQuery(dbPath, query string) (*sqliteview.QueryResult, error) {
	full, err := a.resolveProjectOrAbs(dbPath)
	if err != nil {
		return nil, err
	}
	return sqliteview.RunReadOnlySQL(full, query)
}

// --- Go RE2 Regex & JSON Utilities ---

func (a *App) RegexEvaluate(text, pattern, replacement string, caseSensitive, multiline, dotAll, wholeWord, literal bool) regexlab.EvalResult {
	return regexlab.Evaluate(text, pattern, replacement, caseSensitive, multiline, dotAll, wholeWord, literal)
}

func (a *App) SearchProjectRegex(pattern string, isRegex, caseSensitive, wholeWord bool) ([]regexlab.ProjectMatch, error) {
	if a.projectDir == "" {
		return []regexlab.ProjectMatch{}, nil
	}
	return regexlab.SearchProject(a.projectDir, pattern, isRegex, caseSensitive, wholeWord, 300)
}

func (a *App) ReplaceInProjectRegex(pattern, replacement string, isRegex, caseSensitive, wholeWord bool) (regexlab.ProjectReplaceResult, error) {
	if a.projectDir == "" {
		return regexlab.ProjectReplaceResult{}, fmt.Errorf("no project open")
	}
	return regexlab.ReplaceInProject(a.projectDir, pattern, replacement, isRegex, caseSensitive, wholeWord)
}

func (a *App) FormatJSON(raw string, minify bool) (string, error) {
	var parsed any
	if err := json.Unmarshal([]byte(raw), &parsed); err != nil {
		return "", err
	}
	var buf bytes.Buffer
	if minify {
		if err := json.Compact(&buf, []byte(raw)); err != nil {
			return "", err
		}
		return buf.String(), nil
	}
	enc := json.NewEncoder(&buf)
	enc.SetEscapeHTML(false)
	enc.SetIndent("", "    ")
	if err := enc.Encode(parsed); err != nil {
		return "", err
	}
	return buf.String(), nil
}

func epubMediaMime(ext string) string {
	switch ext {
	case ".mp3":
		return "audio/mpeg"
	case ".m4a":
		return "audio/mp4"
	case ".opus":
		return "audio/opus"
	case ".ogg", ".oga":
		return "audio/ogg"
	case ".wav":
		return "audio/wav"
	case ".mp4", ".m4v":
		return "video/mp4"
	case ".webm":
		return "video/webm"
	case ".ogv":
		return "video/ogg"
	case ".png":
		return "image/png"
	case ".apng":
		return "image/apng"
	case ".jpg", ".jpeg":
		return "image/jpeg"
	case ".gif":
		return "image/gif"
	case ".webp":
		return "image/webp"
	case ".avif":
		return "image/avif"
	case ".bmp":
		return "image/bmp"
	case ".ico":
		return "image/x-icon"
	case ".svg":
		return "image/svg+xml"
	case ".ttf":
		return "font/ttf"
	case ".otf":
		return "font/otf"
	case ".woff":
		return "font/woff"
	case ".woff2":
		return "font/woff2"
	case ".pdf":
		return "application/pdf"
	default:
		return mime.TypeByExtension(ext)
	}
}

func encodeMediaURL(relPath string) string {
	parts := strings.Split(filepath.ToSlash(relPath), "/")
	for i, p := range parts {
		parts[i] = url.PathEscape(p)
	}
	return "/project-media/" + strings.Join(parts, "/")
}

// --- File Operations ---

func (a *App) ReadFile(relOrAbsPath string) (*FileContent, error) {
	var full string
	var displayPath string
	isExternal := filepath.IsAbs(relOrAbsPath)
	if isExternal {
		full = filepath.Clean(relOrAbsPath)
		displayPath = full
	} else {
		if a.projectDir == "" {
			return nil, fmt.Errorf("no project open")
		}
		var err error
		full, err = workspace.SafeJoin(a.projectDir, relOrAbsPath)
		if err != nil {
			return nil, err
		}
		displayPath = filepath.ToSlash(relOrAbsPath)
	}
	info, err := os.Stat(full)
	if err != nil {
		return nil, err
	}
	ext := strings.ToLower(filepath.Ext(full))
	fc := &FileContent{
		Path:      displayPath,
		Name:      filepath.Base(full),
		Ext:       ext,
		SizeBytes: info.Size(),
		MimeType:  epubMediaMime(ext),
	}

	mediaURLFor := func() string {
		if isExternal {
			return a.registerAssetSession(full)
		}
		return encodeMediaURL(displayPath)
	}

	switch ext {
	case ".png", ".apng", ".jpg", ".jpeg", ".gif", ".webp", ".avif", ".bmp", ".ico":
		raw, rerr := os.ReadFile(full)
		if rerr != nil {
			return nil, rerr
		}
		fc.IsBinary = true
		fc.MediaKind = "image"
		mt := fc.MimeType
		if mt == "" {
			mt = "application/octet-stream"
		}
		fc.DataURL = fmt.Sprintf("data:%s;base64,%s", mt, base64.StdEncoding.EncodeToString(raw))
		return fc, nil

	case ".mp3", ".m4a", ".opus", ".ogg", ".oga", ".wav":
		fc.IsBinary = true
		fc.MediaKind = "audio"
		fc.MediaURL = mediaURLFor()
		return fc, nil

	case ".mp4", ".m4v", ".webm", ".ogv":
		fc.IsBinary = true
		fc.MediaKind = "video"
		fc.MediaURL = mediaURLFor()
		return fc, nil

	case ".pdf":
		fc.IsBinary = true
		fc.MediaKind = "pdf"
		fc.MediaURL = mediaURLFor()
		return fc, nil

	case ".epub":
		fc.IsBinary = true
		fc.MediaKind = "epub"
		return fc, nil

	case ".jar", ".zip", ".7z", ".rar", ".tar", ".gz", ".bz2", ".xz",
		".ttf", ".otf", ".woff", ".woff2",
		".afdesign", ".afphoto", ".afpub", ".af",
		".psd", ".psb", ".ai", ".indd", ".idml", ".qxp", ".xcf", ".kra", ".clip", ".cdr", ".sketch", ".fig", ".blend",
		".doc", ".docx", ".xls", ".xlsx", ".ppt", ".pptx", ".odt", ".ods", ".odp", ".numbers", ".pages", ".key",
		".mobi", ".azw", ".azw3", ".kfx", ".djvu", ".cbz", ".cbr", ".xps", ".oxps",
		".db", ".sqlite", ".sqlite3", ".db3",
		".flac", ".m4b", ".mov", ".avi", ".mkv", ".wmv",
		".exe", ".dll", ".so", ".dylib", ".msi", ".dmg", ".bin", ".dat":
		fc.IsBinary = true
		return fc, nil
	}

	// Guard against accidentally opening huge (>8 MB) or unrecognized binary files into the text editor
	if info.Size() > 8*1024*1024 {
		fc.IsBinary = true
		return fc, nil
	}
	if f, ferr := os.Open(full); ferr == nil {
		probe := make([]byte, 8192)
		n, _ := f.Read(probe)
		_ = f.Close()
		for i := 0; i < n; i++ {
			if probe[i] == 0 {
				fc.IsBinary = true
				return fc, nil
			}
		}
	}

	raw, err := os.ReadFile(full)
	if err != nil {
		return nil, err
	}
	fc.Content = string(raw)
	fc.WordCount = workspace.CountWords(fc.Content, ext)
	return fc, nil
}

// OpenPathInDefaultApp launches a binary/external project file (e.g. .afdesign in Affinity Designer 2 / Affinity)
// using the operating system's default registered application.
func (a *App) OpenPathInDefaultApp(relOrAbsPath string) error {
	full, err := a.resolveProjectOrAbs(relOrAbsPath)
	if err != nil {
		return err
	}
	if _, err := os.Stat(full); err != nil {
		return err
	}
	switch runtime.GOOS {
	case "windows":
		cmd := exec.Command("rundll32.exe", "url.dll,FileProtocolHandler", full)
		return cmd.Start()
	case "darwin":
		return exec.Command("open", full).Start()
	default:
		return exec.Command("xdg-open", full).Start()
	}
}

func (a *App) SaveFile(relOrAbsPath, content string) (workspace.ProjectStats, error) {
	isExternal := filepath.IsAbs(relOrAbsPath)
	var full string
	if isExternal {
		full = filepath.Clean(relOrAbsPath)
	} else {
		if a.projectDir == "" {
			return workspace.ProjectStats{}, fmt.Errorf("no project open")
		}
		var err error
		full, err = workspace.SafeJoin(a.projectDir, relOrAbsPath)
		if err != nil {
			return workspace.ProjectStats{}, err
		}
	}
	// JetBrains-style Local History: snapshot previous on-disk version (once, deduplicated) and the new saved version.
	if a.store != nil {
		if prevBytes, err := os.ReadFile(full); err == nil {
			_, _ = a.store.SaveFileHistorySnapshot(full, "Before Edit", string(prevBytes))
		}
	}
	if err := os.WriteFile(full, []byte(content), 0o644); err != nil {
		return workspace.ProjectStats{}, err
	}
	if a.store != nil {
		_, _ = a.store.SaveFileHistorySnapshot(full, "Saved", content)
	}
	a.refreshWatcherSignature()

	if a.projectDir == "" {
		return workspace.ProjectStats{}, nil
	}

	trimW, trimH, ff := 5.0, 8.0, "paperback"
	if meta, err := epub.LoadMetadata(a.projectDir); err == nil && meta.Print != nil {
		trimW, trimH, ff = meta.Print.TrimWidthIn, meta.Print.TrimHeightIn, meta.Print.FormFactor
	}
	stats := a.computeStatsForDir(a.projectDir, trimW, trimH, ff)
	if proj, err := a.store.GetProjectByPath(a.projectDir); err == nil {
		proj.WordCount = stats.TotalWords
		proj.EstimatedPages = stats.EstimatedPages
		_, _ = a.store.UpsertProject(proj)
	}
	return stats, nil
}

func (a *App) computeStatsForDir(dir string, trimW, trimH float64, formFactor string) workspace.ProjectStats {
	var specs []workspace.TranslationFolderSpec
	if a.store != nil && dir != "" {
		if rows, err := a.store.ListProjectTranslations(dir); err == nil {
			for _, r := range rows {
				specs = append(specs, workspace.TranslationFolderSpec{
					FolderPath:   r.FolderPath,
					LanguageCode: r.LanguageCode,
					Label:        r.Label,
				})
			}
		}
	}
	return workspace.ComputeStatsWithTranslations(dir, trimW, trimH, formFactor, specs)
}

func (a *App) currentProjectStats() workspace.ProjectStats {
	if a.projectDir == "" {
		return workspace.ProjectStats{}
	}
	trimW, trimH, ff := 5.0, 8.0, "paperback"
	if meta, err := epub.LoadMetadata(a.projectDir); err == nil && meta.Print != nil {
		trimW, trimH, ff = meta.Print.TrimWidthIn, meta.Print.TrimHeightIn, meta.Print.FormFactor
	}
	return a.computeStatsForDir(a.projectDir, trimW, trimH, ff)
}

// SetTranslationFolder marks a folder inside the active project (e.g. "English" or "Esperanto")
// as an independent translation edition so its word and estimated print page counts are tracked separately.
func (a *App) SetTranslationFolder(folderPath, languageCode, label string) (workspace.ProjectStats, error) {
	if a.projectDir == "" {
		return workspace.ProjectStats{}, fmt.Errorf("no project folder open")
	}
	if err := a.store.SaveProjectTranslation(a.projectDir, folderPath, languageCode, label); err != nil {
		return workspace.ProjectStats{}, err
	}
	return a.currentProjectStats(), nil
}

// UnsetTranslationFolder removes the translation marker from a folder in the active project.
func (a *App) UnsetTranslationFolder(folderPath string) (workspace.ProjectStats, error) {
	if a.projectDir == "" {
		return workspace.ProjectStats{}, fmt.Errorf("no project folder open")
	}
	if err := a.store.DeleteProjectTranslation(a.projectDir, folderPath); err != nil {
		return workspace.ProjectStats{}, err
	}
	return a.currentProjectStats(), nil
}

// filenameToTitleCase converts a file stem like "chapter-01_the_beginning" or "chapter1"
// into crisp English Title Case ("Chapter 01 the Beginning", "Chapter 1") for <title> & <h1>.
func filenameToTitleCase(stem string) string {
	s := strings.TrimSpace(stem)
	if s == "" {
		return "Untitled"
	}
	// Insert a space at letter->digit boundaries (e.g. "chapter12" -> "chapter 12")
	var spaced strings.Builder
	var prev rune
	for i, r := range s {
		if r == '-' || r == '_' || r == '.' {
			spaced.WriteRune(' ')
			prev = ' '
			continue
		}
		if i > 0 && ((prev >= 'a' && prev <= 'z') || (prev >= 'A' && prev <= 'Z')) && (r >= '0' && r <= '9') {
			spaced.WriteRune(' ')
		}
		spaced.WriteRune(r)
		prev = r
	}
	minor := map[string]bool{
		"a": true, "an": true, "and": true, "as": true, "at": true, "but": true,
		"by": true, "for": true, "in": true, "nor": true, "of": true, "on": true,
		"or": true, "per": true, "the": true, "to": true, "vs": true, "via": true,
	}
	words := strings.Fields(spaced.String())
	for i, w := range words {
		low := strings.ToLower(w)
		if i > 0 && i < len(words)-1 && minor[low] {
			words[i] = low
			continue
		}
		runes := []rune(low)
		if len(runes) > 0 {
			if runes[0] >= 'a' && runes[0] <= 'z' {
				runes[0] = runes[0] - 'a' + 'A'
			}
			words[i] = string(runes)
		}
	}
	if len(words) == 0 {
		return "Untitled"
	}
	return strings.Join(words, " ")
}

func (a *App) detectDefaultStylesheetHref(relPath string) string {
	dir := path.Dir(filepath.ToSlash(relPath))
	if dir == "." {
		dir = ""
	}
	// Check common project stylesheet locations
	candidates := []string{
		"OEBPS/styles/stylesheet.css",
		"OEBPS/styles/zstylesheet.css",
		"OEBPS/Styles/stylesheet.css",
		"OEBPS/stylesheet.css",
		"EPUB/styles/stylesheet.css",
		"styles/stylesheet.css",
	}
	for _, c := range candidates {
		if full, err := workspace.SafeJoin(a.projectDir, c); err == nil {
			if _, serr := os.Stat(full); serr == nil {
				if rel, rerr := filepath.Rel(filepath.FromSlash(dir), filepath.FromSlash(c)); rerr == nil {
					return filepath.ToSlash(rel)
				}
			}
		}
	}
	return "styles/stylesheet.css"
}

func (a *App) CreateFile(relPath, content string) error {
	if a.projectDir == "" {
		return fmt.Errorf("no project open")
	}
	full, err := workspace.SafeJoin(a.projectDir, relPath)
	if err != nil {
		return err
	}
	if err := os.MkdirAll(filepath.Dir(full), 0o755); err != nil {
		return err
	}
	if content == "" {
		lower := strings.ToLower(relPath)
		stem := strings.TrimSuffix(filepath.Base(relPath), filepath.Ext(relPath))
		title := filenameToTitleCase(stem)
		lang := "en"
		if meta, merr := a.GetMetadata(); merr == nil && strings.TrimSpace(meta.Language) != "" {
			lang = strings.TrimSpace(meta.Language)
		}
		cssHref := a.detectDefaultStylesheetHref(relPath)
		switch {
		case strings.HasSuffix(lower, ".md") || strings.HasSuffix(lower, ".markdown"):
			content = fmt.Sprintf("# %s\n\nBegin drafting in **Markdown**. Convert this draft directly into an EPUB 3 XHTML chapter from the *Book* menu or toolbar.\n", title)
		case strings.HasSuffix(lower, ".svg"):
			content = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 120" width="240" height="120">
  <rect x="8" y="8" width="224" height="104" rx="8" fill="#1E1E1E" stroke="#D31F26" stroke-width="3"/>
  <text x="120" y="68" text-anchor="middle" font-family="Georgia, serif" font-size="22" fill="#F8F8F2">Motley Press</text>
</svg>
`
		case strings.HasSuffix(lower, ".go"):
			content = "package main\n\nimport \"fmt\"\n\nfunc main() {\n\tfmt.Println(\"Hello from Ebookbuild Studio\")\n}\n"
		case strings.HasSuffix(lower, ".v") || strings.HasSuffix(lower, ".vsh"):
			content = "/* Ebookbuild Studio V Language Script */\nimport os\n\nfn main() {\n\tprintln('Hello from V in Ebookbuild Studio')\n\t_ = os.getwd()\n}\n"
		case strings.HasSuffix(lower, ".vba") || strings.HasSuffix(lower, ".bas"):
			content = "' Ebookbuild Studio VBA Macro\nOption Explicit\n\nPublic Sub CleanManuscript()\n    Dim doc As Document\n    Set doc = ActiveDocument\n    MsgBox \"Ready: \" & doc.Name\nEnd Sub\n"
		case strings.HasSuffix(lower, ".pl"):
			content = "#!/usr/bin/env perl\nuse strict;\nuse warnings;\n\nprint \"Ebookbuild Perl helper ready\\n\";\n"
		case strings.HasSuffix(lower, ".py"):
			content = "#!/usr/bin/env python3\n\ndef main():\n    print(\"Ebookbuild Python helper ready\")\n\nif __name__ == \"__main__\":\n    main()\n"
		case strings.HasSuffix(lower, ".cmd") || strings.HasSuffix(lower, ".bat"):
			content = "@echo off\nREM Ebookbuild Studio Batch Script\nsetlocal\necho Building e-book assets...\nendlocal\n"
		case strings.HasSuffix(lower, ".xhtml"):
			// EPUB 3+ Semantic XHTML5 Boilerplate (with Title-Cased filename in <title> & <header><h1>)
			content = fmt.Sprintf(`<?xml version="1.0" encoding="utf-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="%s" lang="%s">
<head>
	<meta charset="utf-8" />
	<title>%s</title>
	<link rel="stylesheet" type="text/css" href="%s" />
</head>

<body>
	<header>
		<h1 class="heading">%s</h1>
	</header>

	<p class="noindent">Begin writing here…</p>
		<p>Continuation paragraphs are indented with two tabs.</p>
</body>
</html>
`, lang, lang, title, cssHref, title)
		case strings.HasSuffix(lower, ".html") || strings.HasSuffix(lower, ".htm"):
			// EPUB 2.0.1 Strict XHTML 1.1 Boilerplate (with Title-Cased filename in <title> & <h1>)
			content = fmt.Sprintf(`<?xml version="1.0" encoding="utf-8"?>
<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.1//EN" "http://www.w3.org/TR/xhtml11/DTD/xhtml11.dtd">
<html xmlns="http://www.w3.org/1999/xhtml" xml:lang="%s">
<head>
	<meta http-equiv="Content-Type" content="application/xhtml+xml; charset=utf-8" />
	<title>%s</title>
	<link rel="stylesheet" type="text/css" href="%s" />
</head>

<body>
	<div class="header">
		<h1 class="heading">%s</h1>
	</div>

	<p class="noindent">Begin writing here…</p>
		<p>Continuation paragraphs are indented with two tabs.</p>
</body>
</html>
`, lang, title, cssHref, title)
		}
	}
	if err := os.WriteFile(full, []byte(content), 0o644); err != nil {
		return err
	}
	a.refreshWatcherSignature()
	return nil
}

func (a *App) CreateFolder(relPath string) error {
	if a.projectDir == "" {
		return fmt.Errorf("no project open")
	}
	full, err := workspace.SafeJoin(a.projectDir, relPath)
	if err != nil {
		return err
	}
	if err := os.MkdirAll(full, 0o755); err != nil {
		return err
	}
	a.refreshWatcherSignature()
	return nil
}

func (a *App) RenamePath(oldRel, newRel string) error {
	if a.projectDir == "" {
		return fmt.Errorf("no project open")
	}
	oldFull, err := workspace.SafeJoin(a.projectDir, oldRel)
	if err != nil {
		return err
	}
	newFull, err := workspace.SafeJoin(a.projectDir, newRel)
	if err != nil {
		return err
	}
	if oldFull == newFull {
		return nil
	}
	if _, err := os.Stat(newFull); err == nil {
		return fmt.Errorf("destination %q already exists", newRel)
	}
	if err := os.MkdirAll(filepath.Dir(newFull), 0o755); err != nil {
		return err
	}
	if err := os.Rename(oldFull, newFull); err != nil {
		return err
	}
	a.refreshWatcherSignature()
	return nil
}

func copyRecursive(src, dst string) error {
	info, err := os.Stat(src)
	if err != nil {
		return err
	}
	if info.IsDir() {
		if err := os.MkdirAll(dst, 0o755); err != nil {
			return err
		}
		entries, err := os.ReadDir(src)
		if err != nil {
			return err
		}
		for _, e := range entries {
			if err := copyRecursive(filepath.Join(src, e.Name()), filepath.Join(dst, e.Name())); err != nil {
				return err
			}
		}
		return nil
	}
	if err := os.MkdirAll(filepath.Dir(dst), 0o755); err != nil {
		return err
	}
	in, err := os.Open(src)
	if err != nil {
		return err
	}
	defer in.Close()
	out, err := os.Create(dst)
	if err != nil {
		return err
	}
	defer out.Close()
	_, err = io.Copy(out, in)
	return err
}

func (a *App) CopyPath(srcRel, dstRel string) (string, error) {
	if a.projectDir == "" {
		return "", fmt.Errorf("no project open")
	}
	srcFull, err := workspace.SafeJoin(a.projectDir, srcRel)
	if err != nil {
		return "", err
	}
	if strings.TrimSpace(dstRel) == "" {
		dir := path.Dir(filepath.ToSlash(srcRel))
		base := path.Base(filepath.ToSlash(srcRel))
		ext := path.Ext(base)
		stem := strings.TrimSuffix(base, ext)
		for i := 1; i < 1000; i++ {
			suffix := " copy"
			if i > 1 {
				suffix = fmt.Sprintf(" copy %d", i)
			}
			cand := stem + suffix + ext
			if dir != "." && dir != "" {
				cand = dir + "/" + cand
			}
			candFull, jerr := workspace.SafeJoin(a.projectDir, cand)
			if jerr != nil {
				return "", jerr
			}
			if _, serr := os.Stat(candFull); os.IsNotExist(serr) {
				dstRel = cand
				break
			}
		}
	}
	dstFull, err := workspace.SafeJoin(a.projectDir, dstRel)
	if err != nil {
		return "", err
	}
	if err := copyRecursive(srcFull, dstFull); err != nil {
		return "", err
	}
	a.refreshWatcherSignature()
	return filepath.ToSlash(dstRel), nil
}

func (a *App) DeletePath(relPath string) error {
	if a.projectDir == "" {
		return fmt.Errorf("no project open")
	}
	full, err := workspace.SafeJoin(a.projectDir, relPath)
	if err != nil {
		return err
	}
	if err := os.RemoveAll(full); err != nil {
		return err
	}
	a.refreshWatcherSignature()
	return nil
}

// MovePath moves a file or folder into dstDirRel ("" means project root) and returns its new relative path.
func (a *App) MovePath(srcRel, dstDirRel string) (string, error) {
	if a.projectDir == "" {
		return "", fmt.Errorf("no project open")
	}
	srcNorm := filepath.ToSlash(strings.TrimPrefix(strings.TrimSpace(srcRel), "./"))
	dstDirNorm := filepath.ToSlash(strings.Trim(strings.TrimPrefix(strings.TrimSpace(dstDirRel), "./"), "/"))
	if dstDirNorm == "." {
		dstDirNorm = ""
	}
	base := path.Base(srcNorm)
	if base == "" || base == "." || base == "/" {
		return "", fmt.Errorf("invalid source path %q", srcRel)
	}
	var targetRel string
	if dstDirNorm == "" {
		targetRel = base
	} else {
		targetRel = dstDirNorm + "/" + base
	}
	if targetRel == srcNorm {
		return srcNorm, nil
	}
	// Prevent moving a folder into itself or one of its descendants
	if strings.HasPrefix(targetRel, srcNorm+"/") {
		return "", fmt.Errorf("cannot move folder %q into itself", srcNorm)
	}
	if err := a.RenamePath(srcNorm, targetRel); err != nil {
		return "", err
	}
	return targetRel, nil
}

// FilePropertiesInfo provides Windows Properties / macOS Get Info metadata for a workspace file or folder.
type FilePropertiesInfo struct {
	Name          string `json:"name"`
	RelPath       string `json:"relPath"`
	FullPath      string `json:"fullPath"`
	ParentDir     string `json:"parentDir"`
	Ext           string `json:"ext"`
	Kind          string `json:"kind"`
	MimeType      string `json:"mimeType"`
	IsDir         bool   `json:"isDir"`
	SizeBytes     int64  `json:"sizeBytes"`
	SizeFormatted string `json:"sizeFormatted"`
	FileCount     int    `json:"fileCount,omitempty"`
	DirCount      int    `json:"dirCount,omitempty"`
	ModifiedAt    string `json:"modifiedAt"`
	ModifiedISO   string `json:"modifiedISO"`
	Permissions   string `json:"permissions"`
	IsReadOnly    bool   `json:"isReadOnly"`
	MD5           string `json:"md5,omitempty"`
	SHA256        string `json:"sha256,omitempty"`
	IsText        bool   `json:"isText"`
	LineCount     int    `json:"lineCount,omitempty"`
	WordCount     int    `json:"wordCount,omitempty"`
	CharCount     int    `json:"charCount,omitempty"`
	EOL           string `json:"eol,omitempty"`
	HasBOM        bool   `json:"hasBOM,omitempty"`
	XMLLang       string `json:"xmlLang,omitempty"`
	HTMLTitle     string `json:"htmlTitle,omitempty"`
	ImageWidth    int    `json:"imageWidth,omitempty"`
	ImageHeight   int    `json:"imageHeight,omitempty"`
}

func formatHumanBytes(b int64) string {
	switch {
	case b >= 1<<30:
		return fmt.Sprintf("%.2f GB (%d bytes)", float64(b)/(1<<30), b)
	case b >= 1<<20:
		return fmt.Sprintf("%.2f MB (%d bytes)", float64(b)/(1<<20), b)
	case b >= 1<<10:
		return fmt.Sprintf("%.1f KB (%d bytes)", float64(b)/(1<<10), b)
	default:
		return fmt.Sprintf("%d bytes", b)
	}
}

func describeFileKind(ext string, isDir bool) string {
	if isDir {
		return "Project Folder"
	}
	switch strings.ToLower(ext) {
	case ".xhtml":
		return "EPUB 3 XHTML Document"
	case ".html", ".htm":
		return "HTML Document"
	case ".css":
		return "Cascading Style Sheet (CSS)"
	case ".opf":
		return "EPUB Package Document (OPF)"
	case ".ncx":
		return "EPUB 2 Navigation Control (NCX)"
	case ".xml":
		return "XML Document"
	case ".md", ".markdown":
		return "Markdown Document"
	case ".json", ".jsonc":
		return "JSON Metadata / Data"
	case ".svg":
		return "Scalable Vector Graphics (SVG)"
	case ".png":
		return "PNG Image"
	case ".jpg", ".jpeg":
		return "JPEG Image"
	case ".webp":
		return "WebP Image"
	case ".gif":
		return "GIF Image"
	case ".ttf":
		return "TrueType Font (TTF)"
	case ".otf":
		return "OpenType Font (OTF)"
	case ".woff", ".woff2":
		return "Web Open Font (WOFF)"
	case ".epub":
		return "EPUB E-Book Archive"
	case ".pdf":
		return "PDF Document"
	case ".js", ".mjs":
		return "JavaScript File"
	case ".go":
		return "Go Source File"
	case ".py":
		return "Python Script"
	case ".pl":
		return "Perl Script"
	case ".txt":
		return "Plain Text Document"
	default:
		if ext == "" {
			return "File"
		}
		return strings.ToUpper(strings.TrimPrefix(ext, ".")) + " File"
	}
}

var (
	rePropXMLLang = regexp.MustCompile(`(?i)<html\b[^>]*\b(?:xml:lang|lang)\s*=\s*["']([^"']+)["']`)
	rePropTitle   = regexp.MustCompile(`(?is)<title\b[^>]*>(.*?)</title>`)
	rePropTags    = regexp.MustCompile(`<[^>]+>`)
)

// GetFileProperties inspects a workspace file or directory (Windows Properties / macOS Get Info).
func (a *App) GetFileProperties(relPath string) (*FilePropertiesInfo, error) {
	if a.projectDir == "" {
		return nil, fmt.Errorf("no project open")
	}
	full, err := workspace.SafeJoin(a.projectDir, relPath)
	if err != nil {
		return nil, err
	}
	st, err := os.Stat(full)
	if err != nil {
		return nil, err
	}
	relNorm := filepath.ToSlash(strings.TrimPrefix(strings.TrimSpace(relPath), "./"))
	parent := path.Dir(relNorm)
	if parent == "." {
		parent = "/"
	}
	ext := strings.ToLower(filepath.Ext(st.Name()))
	mt := ""
	if !st.IsDir() {
		mt = mime.TypeByExtension(ext)
		if mt == "" {
			switch ext {
			case ".xhtml":
				mt = "application/xhtml+xml"
			case ".opf":
				mt = "application/oebps-package+xml"
			case ".ncx":
				mt = "application/x-dtbncx+xml"
			case ".md", ".markdown":
				mt = "text/markdown"
			case ".epub":
				mt = "application/epub+zip"
			case ".woff2":
				mt = "font/woff2"
			}
		}
	}

	info := &FilePropertiesInfo{
		Name:        st.Name(),
		RelPath:     relNorm,
		FullPath:    full,
		ParentDir:   parent,
		Ext:         ext,
		Kind:        describeFileKind(ext, st.IsDir()),
		MimeType:    mt,
		IsDir:       st.IsDir(),
		SizeBytes:   st.Size(),
		ModifiedAt:  st.ModTime().Format("02 Jan 2006 15:04:05"),
		ModifiedISO: st.ModTime().UTC().Format(time.RFC3339),
		Permissions: st.Mode().Perm().String(),
		IsReadOnly:  st.Mode().Perm()&0o200 == 0,
	}

	if st.IsDir() {
		var totalSize int64
		files, dirs := 0, 0
		_ = filepath.WalkDir(full, func(p string, d fs.DirEntry, werr error) error {
			if werr != nil || p == full {
				return nil
			}
			if d.IsDir() {
				dirs++
			} else {
				files++
				if fi, serr := d.Info(); serr == nil {
					totalSize += fi.Size()
				}
			}
			return nil
		})
		info.SizeBytes = totalSize
		info.SizeFormatted = formatHumanBytes(totalSize)
		info.FileCount = files
		info.DirCount = dirs
		return info, nil
	}

	info.SizeFormatted = formatHumanBytes(st.Size())

	// Checksums for files up to 50 MB
	if st.Size() <= 50*1024*1024 {
		if raw, rerr := os.ReadFile(full); rerr == nil {
			m5 := md5.Sum(raw)
			s2 := sha256.Sum256(raw)
			info.MD5 = hex.EncodeToString(m5[:])
			info.SHA256 = hex.EncodeToString(s2[:])

			// Image dimensions
			if ext == ".png" || ext == ".jpg" || ext == ".jpeg" || ext == ".gif" {
				if cfg, _, derr := image.DecodeConfig(bytes.NewReader(raw)); derr == nil {
					info.ImageWidth = cfg.Width
					info.ImageHeight = cfg.Height
				}
			}

			// Text metrics (up to 4 MB)
			if st.Size() <= 4*1024*1024 && !bytes.ContainsRune(raw[:min(len(raw), 4096)], 0) {
				info.IsText = true
				if bytes.HasPrefix(raw, []byte{0xEF, 0xBB, 0xBF}) {
					info.HasBOM = true
					raw = raw[3:]
				}
				txt := string(raw)
				switch {
				case strings.Contains(txt, "\r\n"):
					info.EOL = "CRLF (Windows)"
				case strings.Contains(txt, "\r"):
					info.EOL = "CR (Classic Mac)"
				default:
					info.EOL = "LF (Unix / EPUB)"
				}
				norm := strings.ReplaceAll(strings.ReplaceAll(txt, "\r\n", "\n"), "\r", "\n")
				info.LineCount = strings.Count(norm, "\n") + 1
				info.CharCount = len([]rune(norm))
				plain := norm
				if ext == ".xhtml" || ext == ".html" || ext == ".htm" || ext == ".xml" {
					if m := rePropXMLLang.FindStringSubmatch(norm); len(m) >= 2 {
						info.XMLLang = strings.TrimSpace(m[1])
					}
					if m := rePropTitle.FindStringSubmatch(norm); len(m) >= 2 {
						info.HTMLTitle = strings.TrimSpace(rePropTags.ReplaceAllString(m[1], ""))
					}
					plain = rePropTags.ReplaceAllString(norm, " ")
				}
				info.WordCount = len(strings.Fields(plain))
			}
		}
	}
	return info, nil
}

func (a *App) SearchProject(query string) ([]workspace.SearchMatch, error) {
	if a.projectDir == "" {
		return []workspace.SearchMatch{}, nil
	}
	return workspace.Search(a.projectDir, query, 200)
}

var (
	reLinkCSS  = regexp.MustCompile(`(?is)<link\b[^>]*href\s*=\s*["']([^"']+\.css)["'][^>]*\/?>`)
	reCSSURL   = regexp.MustCompile(`(?i)url\(\s*(?:"([^"]+)"|'([^']+)'|([^'")]+))\s*\)`)
	reImgSrc   = regexp.MustCompile(`(?is)(<(?:img|image)\b[^>]*\b(?:src|xlink:href|href)\s*=\s*["'])([^"']+)(["'])`)
	reMediaSrc = regexp.MustCompile(`(?is)(<(?:audio|video|source)\b[^>]*\b(?:src|poster)\s*=\s*["'])([^"']+)(["'])`)
)

// inlineCSSAssetURLs rewrites relative url(...) references inside a CSS file (such as
// @font-face src: url(../fonts/YoungSerif-Bold.ttf)) into self-contained data URLs so
// embedded book fonts and images always render inside XHTML Preview iframe srcdoc.
func (a *App) inlineCSSAssetURLs(cssText, cssRelPath string) string {
	cssDir := path.Dir(filepath.ToSlash(cssRelPath))
	if cssDir == "." {
		cssDir = ""
	}
	return reCSSURL.ReplaceAllStringFunc(cssText, func(match string) string {
		m := reCSSURL.FindStringSubmatch(match)
		if len(m) < 4 {
			return match
		}
		rawRef := strings.TrimSpace(m[1])
		if rawRef == "" {
			rawRef = strings.TrimSpace(m[2])
		}
		if rawRef == "" {
			rawRef = strings.TrimSpace(m[3])
		}
		if rawRef == "" || strings.HasPrefix(rawRef, "data:") || strings.HasPrefix(rawRef, "http://") || strings.HasPrefix(rawRef, "https://") || strings.HasPrefix(rawRef, "#") {
			return match
		}
		cleanRef := strings.SplitN(strings.SplitN(rawRef, "#", 2)[0], "?", 2)[0]
		if dec, derr := url.PathUnescape(cleanRef); derr == nil {
			cleanRef = dec
		}
		targetRel := path.Clean(path.Join(cssDir, cleanRef))
		tryPaths := []string{targetRel, path.Clean(cleanRef), path.Join("fonts", path.Base(cleanRef)), path.Join("OEBPS", "fonts", path.Base(cleanRef)), path.Join("e-book", "fonts", path.Base(cleanRef))}
		var full string
		var assetBytes []byte
		for _, cand := range tryPaths {
			if f, ferr := workspace.SafeJoin(a.projectDir, cand); ferr == nil {
				if b, rerr := os.ReadFile(f); rerr == nil {
					full = f
					assetBytes = b
					break
				}
			}
		}
		if len(assetBytes) == 0 {
			return match
		}
		mt := epubMediaMime(strings.ToLower(filepath.Ext(full)))
		if mt == "" {
			mt = "application/octet-stream"
		}
		return fmt.Sprintf(`url("data:%s;base64,%s")`, mt, base64.StdEncoding.EncodeToString(assetBytes))
	})
}

// RenderPreview resolves linked stylesheets (including @font-face url() assets) and local images
// into a self-contained HTML string for the split live XHTML Preview iframe.
func (a *App) RenderPreview(relPath, xhtmlContent string) (string, error) {
	if a.projectDir == "" {
		return xhtmlContent, nil
	}
	baseDir := path.Dir(filepath.ToSlash(relPath))
	if baseDir == "." {
		baseDir = ""
	}

	// Inline linked CSS files and resolve their relative @font-face / background url(...) paths
	out := reLinkCSS.ReplaceAllStringFunc(xhtmlContent, func(tag string) string {
		m := reLinkCSS.FindStringSubmatch(tag)
		if len(m) < 2 {
			return tag
		}
		href := m[1]
		if strings.HasPrefix(href, "http://") || strings.HasPrefix(href, "https://") {
			return tag
		}
		targetRel := path.Clean(path.Join(baseDir, href))
		full, err := workspace.SafeJoin(a.projectDir, targetRel)
		if err != nil {
			return tag
		}
		cssBytes, err := os.ReadFile(full)
		if err != nil {
			return tag
		}
		resolvedCSS := a.inlineCSSAssetURLs(string(cssBytes), targetRel)
		return "<style>\n" + resolvedCSS + "\n</style>"
	})

	// Inline local image references as data URLs
	out = reImgSrc.ReplaceAllStringFunc(out, func(match string) string {
		m := reImgSrc.FindStringSubmatch(match)
		if len(m) < 4 {
			return match
		}
		prefix, src, suffix := m[1], m[2], m[3]
		if strings.HasPrefix(src, "data:") || strings.HasPrefix(src, "http://") || strings.HasPrefix(src, "https://") {
			return match
		}
		targetRel := path.Clean(path.Join(baseDir, src))
		full, err := workspace.SafeJoin(a.projectDir, targetRel)
		if err != nil {
			return match
		}
		imgBytes, err := os.ReadFile(full)
		if err != nil {
			return match
		}
		mt := mime.TypeByExtension(strings.ToLower(filepath.Ext(full)))
		if mt == "" {
			mt = "image/png"
		}
		dataURL := fmt.Sprintf("data:%s;base64,%s", mt, base64.StdEncoding.EncodeToString(imgBytes))
		return prefix + dataURL + suffix
	})

	// Rewrite local EPUB 3 audio/video/source URLs to the streaming ProjectMediaHandler
	out = reMediaSrc.ReplaceAllStringFunc(out, func(match string) string {
		m := reMediaSrc.FindStringSubmatch(match)
		if len(m) < 4 {
			return match
		}
		prefix, src, suffix := m[1], m[2], m[3]
		if strings.HasPrefix(src, "data:") || strings.HasPrefix(src, "http://") || strings.HasPrefix(src, "https://") || strings.HasPrefix(src, "/project-media/") {
			return match
		}
		targetRel := path.Clean(path.Join(baseDir, src))
		if _, err := workspace.SafeJoin(a.projectDir, targetRel); err != nil {
			return match
		}
		return prefix + encodeMediaURL(targetRel) + suffix
	})

	return out, nil
}

// --- Metadata & Spine ---

func (a *App) GetMetadata() (*epub.Metadata, error) {
	if a.projectDir == "" {
		return nil, fmt.Errorf("no project open")
	}
	return epub.LoadMetadata(a.projectDir)
}

func (a *App) SaveMetadata(meta epub.Metadata) (*ProjectState, error) {
	if a.projectDir == "" {
		return nil, fmt.Errorf("no project open")
	}
	if err := epub.SaveMetadata(a.projectDir, &meta); err != nil {
		return nil, err
	}
	return a.OpenProject(a.projectDir)
}

func (a *App) GetStandardMetadataReference() string {
	return epub.StandardReferenceMetadataJSON()
}

// ImportEPUBToProject unpacks an .epub archive into destDir, generates a compliant
// metadata.json (with spine, nested TOC subheadings, cover, and DC metadata), and opens it.
func (a *App) ImportEPUBToProject(epubPath, destDir string) (*ProjectState, error) {
	if strings.TrimSpace(epubPath) == "" {
		return nil, fmt.Errorf("please select an .epub file")
	}
	if strings.TrimSpace(destDir) == "" {
		return nil, fmt.Errorf("please choose a destination project folder")
	}
	if _, err := epub.ImportEPUBToProject(epubPath, destDir); err != nil {
		return nil, err
	}
	return a.OpenProject(destDir)
}

// ImportEPUBProjectDialog prompts for a source .epub file and a destination parent folder,
// unpacks & normalizes it into a compliant Ebookbuild Studio project, and opens it immediately.
func (a *App) ImportEPUBProjectDialog() (*ProjectState, error) {
	epubFile, err := wailsRuntime.OpenFileDialog(a.ctx, wailsRuntime.OpenDialogOptions{
		Title: "Select EPUB (.epub) to Unpack & Import as Project",
		Filters: []wailsRuntime.FileFilter{
			{DisplayName: "EPUB e-Books (*.epub)", Pattern: "*.epub"},
			{DisplayName: "All Files (*.*)", Pattern: "*.*"},
		},
	})
	if err != nil || strings.TrimSpace(epubFile) == "" {
		return nil, err
	}
	parentDir, err := wailsRuntime.OpenDirectoryDialog(a.ctx, wailsRuntime.OpenDialogOptions{
		Title: "Choose Destination Parent Folder for Imported EPUB Project",
	})
	if err != nil || strings.TrimSpace(parentDir) == "" {
		return nil, err
	}
	slug := strings.TrimSuffix(filepath.Base(epubFile), filepath.Ext(epubFile))
	slug = strings.TrimSpace(slug)
	if slug == "" {
		slug = "imported-epub"
	}
	destDir := filepath.Join(parentDir, slug)
	// Avoid clobbering a non-empty folder unintentionally if the user picks the folder itself
	if entries, rerr := os.ReadDir(destDir); rerr == nil && len(entries) > 0 {
		destDir = filepath.Join(parentDir, slug+"-studio")
	}
	return a.ImportEPUBToProject(epubFile, destDir)
}

// --- Build & Validate ---

func (a *App) BuildEPUB() (*epub.BuildResult, error) {
	if a.projectDir == "" {
		return nil, fmt.Errorf("no project open")
	}
	res, err := epub.Build(a.projectDir)
	if err != nil {
		return nil, err
	}
	errCount, warnCount := 0, 0
	for _, d := range res.Diagnostics {
		if d.Severity == "error" {
			errCount++
		} else if d.Severity == "warning" {
			warnCount++
		}
	}
	_, _ = a.store.RecordBuild(db.BuildRecord{
		ProjectPath:   a.projectDir,
		OutputFile:    res.FileName,
		EpubVersion:   res.EpubVersion,
		SizeBytes:     res.SizeBytes,
		MD5:           res.MD5,
		SHA256:        res.SHA256,
		SHA512:        res.SHA512,
		ErrorsCount:   errCount,
		WarningsCount: warnCount,
	})
	// Auto-catalog freshly compiled EPUB into Ebookbuild Studio's EPUB Library!
	if libBook, lerr := epub.ExtractLibraryBook(res.OutputPath, "Studio Builds"); lerr == nil {
		_, _ = a.store.UpsertLibraryBook(libBook)
	}
	return res, nil
}

// --- Library (EPUB Library & PDF Collection) ---

func (a *App) GetLibrarySummary() (db.LibrarySummary, error) {
	return a.store.GetLibrarySummary()
}

func (a *App) ListLibraryBooks(mediaType, sortBy, shelf, folder, searchField, query string, dedupe bool) ([]db.LibraryBook, error) {
	return a.store.ListLibraryBooks(mediaType, sortBy, shelf, folder, searchField, query, dedupe)
}

func (a *App) SaveLibraryBookCover(id int64, coverDataURL string) error {
	return a.store.UpdateLibraryBookCover(id, coverDataURL)
}

func (a *App) AddEPUBToLibrary(epubPath, shelf string) (db.LibraryBook, error) {
	full, err := a.resolveProjectOrAbs(epubPath)
	if err != nil {
		return db.LibraryBook{}, err
	}
	book, err := epub.ExtractLibraryBook(full, shelf)
	if err != nil {
		return db.LibraryBook{}, err
	}
	return a.store.UpsertLibraryBook(book)
}

func (a *App) AddEPUBFilesDialog(shelf string) ([]db.LibraryBook, error) {
	paths, err := wailsRuntime.OpenMultipleFilesDialog(a.ctx, wailsRuntime.OpenDialogOptions{
		Title: "Add EPUB File(s) to EPUB Library",
		Filters: []wailsRuntime.FileFilter{
			{DisplayName: "EPUB E-Books (*.epub)", Pattern: "*.epub"},
		},
	})
	if err != nil || len(paths) == 0 {
		return []db.LibraryBook{}, err
	}
	if shelf == "" || shelf == "All Books" {
		shelf = "Proofs / ARCs"
	}
	added := make([]db.LibraryBook, 0, len(paths))
	for _, p := range paths {
		if b, berr := epub.ExtractLibraryBook(p, shelf); berr == nil {
			if saved, serr := a.store.UpsertLibraryBook(b); serr == nil {
				added = append(added, saved)
			}
		}
	}
	return added, nil
}

func (a *App) ScanFolderToLibraryDialog(shelf string) (int, error) {
	dir, err := wailsRuntime.OpenDirectoryDialog(a.ctx, wailsRuntime.OpenDialogOptions{
		Title: "Scan Folder for EPUB Files",
	})
	if err != nil || dir == "" {
		return 0, err
	}
	if shelf == "" || shelf == "All Books" {
		shelf = "Reference"
	}
	files, err := epub.ScanFolderForEPUBs(dir)
	if err != nil {
		return 0, err
	}
	count := 0
	for _, f := range files {
		if b, berr := epub.ExtractLibraryBook(f, shelf); berr == nil {
			if _, serr := a.store.UpsertLibraryBook(b); serr == nil {
				count++
			}
		}
	}
	return count, nil
}

func (a *App) AddPDFToLibrary(pdfPath, shelf string) (db.LibraryBook, error) {
	full, err := a.resolveProjectOrAbs(pdfPath)
	if err != nil {
		return db.LibraryBook{}, err
	}
	book, err := epub.ExtractLibraryPDF(full, shelf)
	if err != nil {
		return db.LibraryBook{}, err
	}
	return a.store.UpsertLibraryBook(book)
}

func (a *App) AddPDFFilesDialog(shelf string) ([]db.LibraryBook, error) {
	paths, err := wailsRuntime.OpenMultipleFilesDialog(a.ctx, wailsRuntime.OpenDialogOptions{
		Title: "Add PDF File(s) to PDF Collection",
		Filters: []wailsRuntime.FileFilter{
			{DisplayName: "PDF Documents (*.pdf)", Pattern: "*.pdf"},
		},
	})
	if err != nil || len(paths) == 0 {
		return []db.LibraryBook{}, err
	}
	if shelf == "" || shelf == "All Books" || shelf == "All PDFs" {
		shelf = "Reference"
	}
	added := make([]db.LibraryBook, 0, len(paths))
	for _, p := range paths {
		if b, berr := epub.ExtractLibraryPDF(p, shelf); berr == nil {
			if saved, serr := a.store.UpsertLibraryBook(b); serr == nil {
				added = append(added, saved)
			}
		}
	}
	return added, nil
}

func (a *App) ScanFolderToPDFLibraryDialog(shelf string) (int, error) {
	dir, err := wailsRuntime.OpenDirectoryDialog(a.ctx, wailsRuntime.OpenDialogOptions{
		Title: "Scan Folder for PDF Files",
	})
	if err != nil || dir == "" {
		return 0, err
	}
	if shelf == "" || shelf == "All Books" || shelf == "All PDFs" {
		shelf = "Reference"
	}
	files, err := epub.ScanFolderForPDFs(dir)
	if err != nil {
		return 0, err
	}
	count := 0
	for _, f := range files {
		if b, berr := epub.ExtractLibraryPDF(f, shelf); berr == nil {
			if _, serr := a.store.UpsertLibraryBook(b); serr == nil {
				count++
			}
		}
	}
	return count, nil
}

func (a *App) UpdateLibraryBookShelf(id int64, shelf string) error {
	return a.store.UpdateLibraryBookShelf(id, shelf)
}

func (a *App) UpdateLibraryBookDewey(id int64, dewey string) error {
	return a.store.UpdateLibraryBookDewey(id, dewey)
}

// ScanLibraryEPUBsIntoDictionary extracts unique vocabulary across EVERY EPUB in the EPUB Library into custom_dictionary.
func (a *App) ScanLibraryEPUBsIntoDictionary() (map[string]int, error) {
	books, err := a.store.ListLibraryBooks("epub", "added_desc", "All Books", "All Folders", "all", "", true)
	if err != nil {
		return nil, err
	}
	totalBooks := 0
	totalWords := 0
	for _, b := range books {
		if _, err := os.Stat(b.FilePath); err != nil {
			continue
		}
		_, added, ierr := dictionary.ImportEPUBVocabulary(a.store, b.FilePath, 2000)
		if ierr == nil {
			totalBooks++
			totalWords += added
		}
	}
	return map[string]int{"books": totalBooks, "words": totalWords}, nil
}

func (a *App) RemoveLibraryBook(id int64) error {
	return a.store.DeleteLibraryBook(id)
}

// ReloadLibraryBook re-reads an EPUB or PDF directly from disk to refresh metadata, cover, validation, size & checksums.
func (a *App) ReloadLibraryBook(id int64) (*db.LibraryBook, error) {
	existing, err := a.store.GetLibraryBookByID(id)
	if err != nil {
		return nil, fmt.Errorf("book not found in library: %w", err)
	}
	if _, err := os.Stat(existing.FilePath); err != nil {
		return nil, fmt.Errorf("file no longer exists on disk: %s", existing.FilePath)
	}
	var refreshed db.LibraryBook
	if existing.MediaType == "pdf" || strings.EqualFold(filepath.Ext(existing.FilePath), ".pdf") {
		refreshed, err = epub.ExtractLibraryPDF(existing.FilePath, existing.Shelf)
	} else {
		refreshed, err = epub.ExtractLibraryBook(existing.FilePath, existing.Shelf)
	}
	if err != nil {
		return nil, fmt.Errorf("reload failed for %s: %w", existing.FileName, err)
	}
	saved, err := a.store.UpsertLibraryBook(refreshed)
	if err != nil {
		return nil, err
	}
	return &saved, nil
}

// ReloadAllLibraryBooks re-indexes every book in the given collection ("epub" or "pdf") whose file still exists on disk.
func (a *App) ReloadAllLibraryBooks(mediaType string) (int, error) {
	books, err := a.store.ListLibraryBooks(mediaType, "added_desc", "All Books", "All Folders", "all", "", false)
	if err != nil {
		return 0, err
	}
	reloaded := 0
	for _, b := range books {
		if _, err := os.Stat(b.FilePath); err != nil {
			continue
		}
		var refreshed db.LibraryBook
		var rerr error
		if b.MediaType == "pdf" || strings.EqualFold(filepath.Ext(b.FilePath), ".pdf") {
			refreshed, rerr = epub.ExtractLibraryPDF(b.FilePath, b.Shelf)
		} else {
			refreshed, rerr = epub.ExtractLibraryBook(b.FilePath, b.Shelf)
		}
		if rerr != nil {
			continue
		}
		if _, uerr := a.store.UpsertLibraryBook(refreshed); uerr == nil {
			reloaded++
		}
	}
	return reloaded, nil
}

// DetectBookDirectories auto-detects Calibre Library, Adobe Digital Editions, and local Books directories on disk.
func (a *App) DetectBookDirectories() []epub.SuggestedBookDir {
	return epub.DetectBookDirectories()
}

// ScanSpecificFolderToLibrary scans a known folder (e.g. Calibre Library or Adobe Digital Editions) directly into the library.
// mediaType may be "epub", "pdf", or "both".
func (a *App) ScanSpecificFolderToLibrary(dir, mediaType, shelf string) (int, error) {
	if strings.TrimSpace(dir) == "" {
		return 0, fmt.Errorf("folder path is required")
	}
	if shelf == "" || shelf == "All Books" || shelf == "All PDFs" {
		shelf = "Reference"
	}
	mode := strings.ToLower(strings.TrimSpace(mediaType))
	count := 0
	if mode == "epub" || mode == "both" || mode == "" {
		files, err := epub.ScanFolderForEPUBs(dir)
		if err != nil && mode == "epub" {
			return 0, err
		}
		for _, f := range files {
			if b, berr := epub.ExtractLibraryBook(f, shelf); berr == nil {
				if _, serr := a.store.UpsertLibraryBook(b); serr == nil {
					count++
				}
			}
		}
	}
	if mode == "pdf" || mode == "both" {
		files, err := epub.ScanFolderForPDFs(dir)
		if err != nil && mode == "pdf" {
			return 0, err
		}
		for _, f := range files {
			if b, berr := epub.ExtractLibraryPDF(f, shelf); berr == nil {
				if _, serr := a.store.UpsertLibraryBook(b); serr == nil {
					count++
				}
			}
		}
	}
	return count, nil
}

// RevealInFileExplorer highlights targetPath in Windows Explorer, macOS Finder, or Linux file manager.
func (a *App) RevealInFileExplorer(targetPath string) error {
	clean := filepath.Clean(strings.TrimSpace(targetPath))
	if clean == "" {
		return fmt.Errorf("empty path")
	}
	switch runtime.GOOS {
	case "windows":
		return exec.Command("explorer.exe", "/select,"+clean).Start()
	case "darwin":
		return exec.Command("open", "-R", clean).Start()
	default:
		dir := clean
		if st, err := os.Stat(clean); err == nil && !st.IsDir() {
			dir = filepath.Dir(clean)
		}
		return exec.Command("xdg-open", dir).Start()
	}
}

func (a *App) ValidateEPUBFile(filePath string) []epub.Diagnostic {
	diags := epub.ValidateEPUB(filePath)
	if abs, err := filepath.Abs(filePath); err == nil {
		errs, warns, diagJSON := epub.SummarizeDiagnostics(diags)
		_ = a.store.UpdateLibraryBookValidation(abs, errs, warns, diagJSON)
	}
	return diags
}

func (a *App) loadPreflightRuleConfig() epub.PreflightRuleConfig {
	var cfg epub.PreflightRuleConfig
	if a.store == nil {
		return cfg
	}
	settings, err := a.store.GetSettings()
	if err != nil {
		return cfg
	}
	raw := strings.TrimSpace(settings["preflightRuleConfig"])
	if raw == "" {
		return cfg
	}
	_ = json.Unmarshal([]byte(raw), &cfg)
	return cfg
}

// GetPreflightRules returns the separate Pre-Flight Rulelist with current enabled & severity state.
func (a *App) GetPreflightRules() []epub.PreflightRule {
	cfg := epub.MergeProjectRuleConfig(a.projectDir, a.loadPreflightRuleConfig())
	return epub.DefaultPreflightRules(cfg)
}

// SavePreflightRuleConfig persists user customizations for the separate Pre-Flight Rulelist.
func (a *App) SavePreflightRuleConfig(cfg epub.PreflightRuleConfig) ([]epub.PreflightRule, error) {
	if a.store != nil {
		b, err := json.Marshal(cfg)
		if err != nil {
			return nil, err
		}
		if err := a.store.SetSetting("preflightRuleConfig", string(b)); err != nil {
			return nil, err
		}
	}
	return a.GetPreflightRules(), nil
}

// ResetPreflightRuleConfig restores all separate Pre-Flight rules to defaults.
func (a *App) ResetPreflightRuleConfig() ([]epub.PreflightRule, error) {
	if a.store != nil {
		if err := a.store.SetSetting("preflightRuleConfig", ""); err != nil {
			return nil, err
		}
	}
	return a.GetPreflightRules(), nil
}

// ExportProjectRulelist writes the current separate rulelist config to preflight-rules.json in the open project.
func (a *App) ExportProjectRulelist() (string, error) {
	if a.projectDir == "" {
		return "", fmt.Errorf("open a project first")
	}
	cfg := epub.MergeProjectRuleConfig(a.projectDir, a.loadPreflightRuleConfig())
	b, err := json.MarshalIndent(cfg, "", "  ")
	if err != nil {
		return "", err
	}
	outPath := filepath.Join(a.projectDir, epub.ProjectRulelistFilename)
	if err := os.WriteFile(outPath, append(b, '\n'), 0o644); err != nil {
		return "", err
	}
	return epub.ProjectRulelistFilename, nil
}

// PreflightBuffer runs the separate Pre-Flight Rulelist on a single open buffer (exact line & column).
func (a *App) PreflightBuffer(relPath, content string) []epub.Diagnostic {
	return epub.PreflightBuffer(a.projectDir, relPath, content, a.loadPreflightRuleConfig())
}

// RunProjectPreflight evaluates the full separate Pre-Flight Rulelist across the open project.
func (a *App) RunProjectPreflight() ([]epub.Diagnostic, error) {
	if a.projectDir == "" {
		return []epub.Diagnostic{}, nil
	}
	return epub.RunProjectPreflight(a.projectDir, a.loadPreflightRuleConfig()), nil
}

// RunEPUBCheck invokes external W3C EPUBCheck (if installed) or native Go OCF/OPF validation.
func (a *App) RunEPUBCheck(epubPath string) (epub.EPUBCheckRunResult, error) {
	p := strings.TrimSpace(epubPath)
	if p == "" {
		return epub.EPUBCheckRunResult{}, fmt.Errorf("build an EPUB first or specify an .epub file path")
	}
	return epub.RunExternalEPUBCheck(p), nil
}

func (a *App) ValidateProject() ([]epub.Diagnostic, error) {
	if a.projectDir == "" {
		return []epub.Diagnostic{}, nil
	}
	return epub.RunProjectPreflight(a.projectDir, a.loadPreflightRuleConfig()), nil
}

func (a *App) ListBuildHistory() ([]db.BuildRecord, error) {
	return a.store.ListBuilds(a.projectDir)
}

// --- Import (from /legacy scripts) ---

func (a *App) ImportFileDialog(addToSpine bool) (*importer.ImportResult, error) {
	if a.projectDir == "" {
		return nil, fmt.Errorf("open a project before importing a document")
	}
	src, err := wailsRuntime.OpenFileDialog(a.ctx, wailsRuntime.OpenDialogOptions{
		Title: "Import Manuscript into Project",
		Filters: []wailsRuntime.FileFilter{
			{DisplayName: "All Supported Manuscripts (*.docx, *.pages, *.odt, *.rtf, *.tex, *.bibisco2, *.bibis, *.pdf, *.md, *.txt, *.html)", Pattern: "*.docx;*.pages;*.odt;*.rtf;*.tex;*.latex;*.ltx;*.bibisco2;*.bibis;*.json;*.db;*.sqlite;*.pdf;*.md;*.markdown;*.txt;*.html;*.xhtml;*.htm"},
			{DisplayName: "Word / Pages / LibreOffice / RTF (*.docx, *.pages, *.odt, *.rtf)", Pattern: "*.docx;*.pages;*.odt;*.rtf"},
			{DisplayName: "bibisco / Bibis-Go Novel Projects (*.bibisco2, *.bibis, *.json, *.db, *.sqlite)", Pattern: "*.bibisco2;*.bibis;*.json;*.db;*.sqlite"},
			{DisplayName: "LaTeX / TeX & PDF (*.tex, *.latex, *.ltx, *.pdf)", Pattern: "*.tex;*.latex;*.ltx;*.pdf"},
			{DisplayName: "All Files (*.*)", Pattern: "*.*"},
		},
	})
	if err != nil {
		return nil, err
	}
	if src == "" {
		return nil, nil
	}
	return a.ImportDocumentIntoProject(src, addToSpine)
}

func (a *App) ImportDocumentIntoProject(sourcePath string, addToSpine bool) (*importer.ImportResult, error) {
	if a.projectDir == "" {
		return nil, fmt.Errorf("no project open")
	}
	res, err := importer.ImportDocument(sourcePath)
	if err != nil {
		return nil, err
	}

	container := "OEBPS"
	meta, metaErr := epub.LoadMetadata(a.projectDir)
	if metaErr == nil && meta.ContainerFolder != "" {
		container = meta.ContainerFolder
	}
	targetRel := path.Join(container, res.TargetFile)
	full, err := workspace.SafeJoin(a.projectDir, targetRel)
	if err != nil {
		return nil, err
	}
	if err := os.MkdirAll(filepath.Dir(full), 0o755); err != nil {
		return nil, err
	}
	if err := os.WriteFile(full, []byte(res.XHTML), 0o644); err != nil {
		return nil, err
	}
	res.TargetFile = targetRel

	if addToSpine && metaErr == nil {
		meta.Pages = append(meta.Pages, epub.Page{
			PageName: res.Title,
			FileName: path.Base(targetRel),
		})
		_ = epub.SaveMetadata(a.projectDir, meta)
	}
	return res, nil
}

// ConvertMarkdownToChapter converts a Markdown file inside the open project into a clean EPUB 3 XHTML chapter.
func (a *App) ConvertMarkdownToChapter(relPath string, addToSpine bool) (*importer.ImportResult, error) {
	if a.projectDir == "" {
		return nil, fmt.Errorf("no project open")
	}
	full, err := workspace.SafeJoin(a.projectDir, relPath)
	if err != nil {
		return nil, err
	}
	return a.ImportDocumentIntoProject(full, addToSpine)
}

// --- Per-Project Annotations & Built-In Dictionary ---

type DictionaryLookupResult struct {
	Found bool               `json:"found"`
	Entry db.DictionaryEntry `json:"entry"`
}

func (a *App) LookupWord(word string) DictionaryLookupResult {
	return a.LookupWordInLang(word, "")
}

// LookupWordInLang resolves word while prioritizing the dictionary/vortaro matching lang
// (inherited from an enclosing xml:lang / lang tag or per-file locale).
func (a *App) LookupWordInLang(word, lang string) DictionaryLookupResult {
	a.mu.RLock()
	proj := a.projectDir
	a.mu.RUnlock()
	e, ok := dictionary.LookupForProjectInLang(a.store, proj, word, lang)
	return DictionaryLookupResult{Found: ok, Entry: e}
}

func (a *App) SaveDictionaryWord(word, partOfSpeech, definition string) error {
	return a.store.SaveCustomWord(word, partOfSpeech, definition)
}

func (a *App) resolveFileIdentity(targetPath string) (fileName, sha256Hex, md5Hex string) {
	if targetPath == "" {
		return "", "", ""
	}
	fileName = filepath.Base(targetPath)
	// Fast path: check SQLite library_books first (O(1) indexed lookup, zero disk re-read)
	if a.store != nil {
		if lb, err := a.store.GetLibraryBookByPath(targetPath); err == nil && (lb.SHA256 != "" || lb.MD5 != "") {
			return fileName, lb.SHA256, lb.MD5
		}
	}
	info, err := os.Stat(targetPath)
	if err != nil || info.IsDir() || info.Size() > 256*1024*1024 {
		return fileName, "", ""
	}
	cacheKey := fmt.Sprintf("%s|%d|%d", targetPath, info.Size(), info.ModTime().UnixNano())
	a.mu.RLock()
	cached, ok := a.fileHashCache[cacheKey]
	a.mu.RUnlock()
	if ok {
		return fileName, cached[0], cached[1]
	}
	f, err := os.Open(targetPath)
	if err != nil {
		return fileName, "", ""
	}
	defer f.Close()
	h256 := sha256.New()
	hmd5 := md5.New()
	if _, err := io.Copy(io.MultiWriter(h256, hmd5), f); err != nil {
		return fileName, "", ""
	}
	shaHex := hex.EncodeToString(h256.Sum(nil))
	mHex := hex.EncodeToString(hmd5.Sum(nil))
	a.mu.Lock()
	if a.fileHashCache == nil {
		a.fileHashCache = make(map[string][2]string)
	}
	a.fileHashCache[cacheKey] = [2]string{shaHex, mHex}
	a.mu.Unlock()
	return fileName, shaHex, mHex
}

func (a *App) ListAnnotations(projectPath string) ([]db.Annotation, error) {
	key := projectPath
	if key == "" {
		key = a.projectDir
	}
	if key == "" {
		return []db.Annotation{}, nil
	}
	fn, shaHex, md5Hex := a.resolveFileIdentity(key)
	return a.store.ListAnnotationsMatching(key, fn, shaHex, md5Hex)
}

func (a *App) AddAnnotation(ann db.Annotation) (db.Annotation, error) {
	if ann.ProjectPath == "" {
		ann.ProjectPath = a.projectDir
	}
	fn, shaHex, md5Hex := a.resolveFileIdentity(ann.ProjectPath)
	if ann.FileName == "" {
		ann.FileName = fn
	}
	if ann.FileSHA256 == "" {
		ann.FileSHA256 = shaHex
	}
	if ann.FileMD5 == "" {
		ann.FileMD5 = md5Hex
	}
	return a.store.AddAnnotation(ann)
}

func (a *App) UpdateAnnotation(id int64, note, color string, resolved bool) error {
	return a.store.UpdateAnnotation(id, note, color, resolved)
}

func (a *App) DeleteAnnotation(id int64) error {
	return a.store.DeleteAnnotation(id)
}

// --- Publishing CRM (SQLite) ---

func (a *App) ListFontLicenses() ([]db.FontLicense, error) {
	return a.store.ListFontLicenses()
}

func (a *App) AddFontLicense(f db.FontLicense) (db.FontLicense, error) {
	return a.store.AddFontLicense(f)
}

func (a *App) DeleteFontLicense(id int64) error {
	return a.store.DeleteFontLicense(id)
}

func (a *App) ListTasks(projectID int64) ([]db.Task, error) {
	return a.store.ListTasks(projectID)
}

func (a *App) AddTask(t db.Task) (db.Task, error) {
	return a.store.AddTask(t)
}

func (a *App) UpdateTaskStatus(id int64, status string) error {
	return a.store.UpdateTaskStatus(id, status)
}

func (a *App) DeleteTask(id int64) error {
	return a.store.DeleteTask(id)
}

// --- Saved Regex Catalogue & Universal OneNote-Style Notes (SQLite) ---

func (a *App) ListRegexCatalog() ([]db.RegexCatalogItem, error) {
	return a.store.ListRegexCatalog()
}

func (a *App) SaveRegexCatalogItem(it db.RegexCatalogItem) (db.RegexCatalogItem, error) {
	return a.store.SaveRegexCatalogItem(it)
}

func (a *App) DeleteRegexCatalogItem(id int64) error {
	return a.store.DeleteRegexCatalogItem(id)
}

func (a *App) ListNotes(query string) ([]db.StudioNote, error) {
	return a.store.ListNotes(query)
}

func (a *App) SaveNote(n db.StudioNote) (db.StudioNote, error) {
	if n.LinkedPath != "" {
		fn, shaHex, md5Hex := a.resolveFileIdentity(n.LinkedPath)
		if n.LinkedFileName == "" {
			n.LinkedFileName = fn
		}
		if n.LinkedSHA256 == "" {
			n.LinkedSHA256 = shaHex
		}
		if n.LinkedMD5 == "" {
			n.LinkedMD5 = md5Hex
		}
	}
	return a.store.SaveNote(n)
}

func (a *App) ListNotesForFile(targetPath string) ([]db.StudioNote, error) {
	if targetPath == "" {
		return []db.StudioNote{}, nil
	}
	fn, shaHex, md5Hex := a.resolveFileIdentity(targetPath)
	return a.store.ListNotesMatchingFile(targetPath, fn, shaHex, md5Hex)
}

func (a *App) DeleteNote(id int64) error {
	return a.store.DeleteNote(id)
}

// --- Wave C: Multi-Language Dictionary & EPUB Vocabulary Corpus Importer ---

func (a *App) SearchDictionary(lang, query string) []dictionary.MultiLangEntry {
	base := dictionary.SearchLexicon(lang, query)
	if a.store == nil {
		return base
	}
	l := strings.ToLower(strings.TrimSpace(lang))
	if l == "grc" || (l == "all" && strings.TrimSpace(query) != "") {
		if rows, err := a.store.SearchKoineLexicon(query); err == nil {
			for _, k := range rows {
				def := k.Definition
				if k.BibleVerses != "" {
					def += " · Verses: " + k.BibleVerses
				}
				variant := k.Transliteration
				if k.Strongs != "" {
					variant += " · " + k.Strongs
				}
				base = append(base, dictionary.MultiLangEntry{
					Word:         k.Greek,
					Language:     "grc",
					PartOfSpeech: k.PartOfSpeech,
					Definition:   def,
					Variant:      variant,
				})
			}
		}
	}
	if l == "cop" || (l == "all" && strings.TrimSpace(query) != "") {
		if rows, err := a.store.SearchCopticLexicon(query); err == nil {
			for _, c := range rows {
				def := c.Definition
				if c.BibleVerses != "" {
					def += " · Refs: " + c.BibleVerses
				}
				base = append(base, dictionary.MultiLangEntry{
					Word:         c.Coptic,
					Language:     "cop",
					PartOfSpeech: c.PartOfSpeech,
					Definition:   def,
					Variant:      c.Transliteration + " · " + c.Dialect + " (" + c.Origin + ")",
				})
			}
		}
	}
	return base
}

// --- Koine Greek (NT/LXX + Bible Cross-Refs) & Coptic Greek SQLite Lexicons ---

func (a *App) SearchKoineLexicon(query string) ([]db.KoineEntry, error) {
	return a.store.SearchKoineLexicon(query)
}

func (a *App) SaveKoineEntry(entry db.KoineEntry) (db.KoineEntry, error) {
	return a.store.SaveKoineEntry(entry)
}

func (a *App) DeleteKoineEntry(id int64) error {
	return a.store.DeleteKoineEntry(id)
}

func (a *App) SearchCopticLexicon(query string) ([]db.CopticEntry, error) {
	return a.store.SearchCopticLexicon(query)
}

func (a *App) SaveCopticEntry(entry db.CopticEntry) (db.CopticEntry, error) {
	return a.store.SaveCopticEntry(entry)
}

func (a *App) DeleteCopticEntry(id int64) error {
	return a.store.DeleteCopticEntry(id)
}

// --- Project-Level Scoped Dictionary & Typo-Guarded Harvester ---

func (a *App) HarvestProjectWords() (*dictionary.ProjectHarvestReport, error) {
	a.mu.RLock()
	proj := a.projectDir
	a.mu.RUnlock()
	if proj == "" {
		return nil, fmt.Errorf("open an EPUB project folder first")
	}
	return dictionary.HarvestProjectWords(a.store, proj)
}

func (a *App) ListProjectDictionary(query string) ([]db.ProjectDictEntry, error) {
	a.mu.RLock()
	proj := a.projectDir
	a.mu.RUnlock()
	if proj == "" {
		return []db.ProjectDictEntry{}, nil
	}
	return a.store.ListProjectWords(proj, query)
}

func (a *App) SaveProjectDictionaryWords(entries []db.ProjectDictEntry) (int, error) {
	a.mu.RLock()
	proj := a.projectDir
	a.mu.RUnlock()
	if proj == "" {
		return 0, fmt.Errorf("open an EPUB project folder first")
	}
	return a.store.SaveProjectWordsBatch(proj, entries)
}

func (a *App) SaveGlobalDictionaryWords(entries []db.ProjectDictEntry) (int, error) {
	saved := 0
	for _, e := range entries {
		w := strings.TrimSpace(e.Word)
		if w == "" {
			continue
		}
		pos := strings.TrimSpace(e.PartOfSpeech)
		if pos == "" {
			pos = "term"
		}
		def := strings.TrimSpace(e.Definition)
		if def == "" {
			def = "Added from project vocabulary review."
		}
		if err := a.store.SaveCustomWord(w, pos, def); err == nil {
			saved++
		}
	}
	return saved, nil
}

func (a *App) DeleteProjectDictionaryWord(id int64) error {
	return a.store.DeleteProjectWord(id)
}

// --- Dedicated User Custom Dictionary SQLite Table (user_custom_dictionary) ---

func (a *App) ListUserCustomDict(query string) ([]db.UserCustomDictEntry, error) {
	if a.store == nil {
		return []db.UserCustomDictEntry{}, nil
	}
	return a.store.ListUserCustomDict(query)
}

func (a *App) SaveUserCustomDictEntry(entry db.UserCustomDictEntry) (db.UserCustomDictEntry, error) {
	if a.store == nil {
		return entry, fmt.Errorf("database unavailable")
	}
	return a.store.SaveUserCustomDictEntry(entry)
}

func (a *App) DeleteUserCustomDictEntry(id int64) error {
	if a.store == nil {
		return fmt.Errorf("database unavailable")
	}
	return a.store.DeleteUserCustomDictEntry(id)
}

func (a *App) ClearProjectDictionary() error {
	a.mu.RLock()
	proj := a.projectDir
	a.mu.RUnlock()
	return a.store.ClearProjectDictionary(proj)
}

func (a *App) AnalyzeEsperantoWord(word string) dictionary.EsperantoAnalysis {
	return dictionary.AnalyzeEsperantoWord(word)
}

func (a *App) GetEsperantoAffixCatalog() dictionary.EsperantoAffixCatalog {
	return dictionary.GetEsperantoAffixCatalog()
}

type VocabImportResult struct {
	BooksScanned int `json:"booksScanned"`
	WordsAdded   int `json:"wordsAdded"`
}

func (a *App) ImportEPUBVocabDialog() (*VocabImportResult, error) {
	dir, err := wailsRuntime.OpenDirectoryDialog(a.ctx, wailsRuntime.OpenDialogOptions{
		Title: "Select EPUB Collection Folder to Index into Studio Dictionary",
	})
	if err != nil || dir == "" {
		return nil, err
	}
	books, added, err := dictionary.ImportEPUBVocabulary(a.store, dir, 2000)
	if err != nil {
		return nil, err
	}
	return &VocabImportResult{BooksScanned: books, WordsAdded: added}, nil
}

// --- Wave C: PDF Toolkit (Extract Text, Merge, Split, Compress, Encrypt, HTML->PDF, Signed Proof) ---

func (a *App) PDFToolsStatus() pdftools.ToolStatus {
	return pdftools.DetectTools()
}

type PDFTextResult struct {
	Text   string `json:"text"`
	Engine string `json:"engine"`
}

func (a *App) PDFExtractText(pdfPath string) (*PDFTextResult, error) {
	full, err := a.resolveProjectOrAbs(pdfPath)
	if err != nil {
		return nil, err
	}
	txt, eng, err := pdftools.ExtractText(full)
	if err != nil {
		return nil, err
	}
	return &PDFTextResult{Text: txt, Engine: eng}, nil
}

func (a *App) PickPDFsDialog() ([]string, error) {
	return wailsRuntime.OpenMultipleFilesDialog(a.ctx, wailsRuntime.OpenDialogOptions{
		Title:   "Select PDF File(s)",
		Filters: []wailsRuntime.FileFilter{{DisplayName: "PDF Documents (*.pdf)", Pattern: "*.pdf"}},
	})
}

func (a *App) SavePDFDialog(defaultName string) (string, error) {
	if defaultName == "" {
		defaultName = "output.pdf"
	}
	return wailsRuntime.SaveFileDialog(a.ctx, wailsRuntime.SaveDialogOptions{
		Title:           "Save Output PDF",
		DefaultFilename: defaultName,
		Filters:         []wailsRuntime.FileFilter{{DisplayName: "PDF Document (*.pdf)", Pattern: "*.pdf"}},
	})
}

func (a *App) PDFMerge(inputs []string, outputPath string) (*pdftools.OperationResult, error) {
	return pdftools.MergePDFs(inputs, outputPath)
}

func (a *App) PDFSplit(inputPath, pageRange, outputPath string) (*pdftools.OperationResult, error) {
	return pdftools.SplitPDF(inputPath, pageRange, outputPath)
}

func (a *App) PDFCompress(inputPath, outputPath, preset string) (*pdftools.OperationResult, error) {
	return pdftools.CompressPDF(inputPath, outputPath, preset)
}

func (a *App) PDFEncrypt(inputPath, outputPath, userPass, ownerPass string) (*pdftools.OperationResult, error) {
	return pdftools.EncryptPDF(inputPath, outputPath, userPass, ownerPass)
}

func (a *App) PDFRenderFromHTML(htmlContent, outputPath string) (*pdftools.OperationResult, error) {
	return pdftools.HTMLToPDF(htmlContent, outputPath)
}

func (a *App) PDFCreateSignedProof(title, signerName, reason, bodyText, outputPath string) (*pdftools.OperationResult, error) {
	return pdftools.GeneratePureGoSignedPDF(title, signerName, reason, bodyText, outputPath)
}

// --- Pro PDF Studio Bindings (iLovePDF Split, Page Organizer, Bates, Stamps, Visual E-Sign, Redact, Preflight) ---

func (a *App) PickMultiplePDFsDialog() ([]string, error) {
	return wailsRuntime.OpenMultipleFilesDialog(a.ctx, wailsRuntime.OpenDialogOptions{
		Title:   "Select PDF Files",
		Filters: []wailsRuntime.FileFilter{{DisplayName: "PDF Documents (*.pdf)", Pattern: "*.pdf"}},
	})
}

func (a *App) PDFSplitByRangesDialog(inputPath string, ranges []string, mergeIntoOne bool) (*pdftools.BatchResult, error) {
	outDir, err := wailsRuntime.OpenDirectoryDialog(a.ctx, wailsRuntime.OpenDialogOptions{
		Title: "Choose Output Folder for Split PDF Subset(s)",
	})
	if err != nil || outDir == "" {
		return nil, err
	}
	return pdftools.SplitPDFByRanges(inputPath, outDir, ranges, mergeIntoOne)
}

func (a *App) PDFSplitEveryNDialog(inputPath string, span int) (*pdftools.BatchResult, error) {
	outDir, err := wailsRuntime.OpenDirectoryDialog(a.ctx, wailsRuntime.OpenDialogOptions{
		Title: "Choose Output Folder for Fixed-Span Split PDFs",
	})
	if err != nil || outDir == "" {
		return nil, err
	}
	return pdftools.SplitPDFEveryN(inputPath, outDir, span)
}

func (a *App) PDFSplitAtPagesDialog(inputPath string, pages []int) (*pdftools.BatchResult, error) {
	outDir, err := wailsRuntime.OpenDirectoryDialog(a.ctx, wailsRuntime.OpenDialogOptions{
		Title: "Choose Output Folder for Chapter/Break Split PDFs",
	})
	if err != nil || outDir == "" {
		return nil, err
	}
	return pdftools.SplitPDFAtPages(inputPath, outDir, pages)
}

func (a *App) PDFOrganizePagesDialog(inputPath string, pageOrder []int, rotations map[int]int) (*pdftools.OperationResult, error) {
	base := strings.TrimSuffix(filepath.Base(inputPath), filepath.Ext(inputPath))
	dest, err := wailsRuntime.SaveFileDialog(a.ctx, wailsRuntime.SaveDialogOptions{
		Title:           "Save Organized PDF",
		DefaultFilename: base + "_organized.pdf",
		Filters:         []wailsRuntime.FileFilter{{DisplayName: "PDF (*.pdf)", Pattern: "*.pdf"}},
	})
	if err != nil || dest == "" {
		return nil, err
	}
	return pdftools.OrganizePDFPages(inputPath, dest, pageOrder, rotations)
}

func (a *App) PDFApplyBatesDialog(inputs []string, opts pdftools.BatesOptions) (*pdftools.BatchResult, error) {
	outDir, err := wailsRuntime.OpenDirectoryDialog(a.ctx, wailsRuntime.OpenDialogOptions{
		Title: "Choose Output Folder for Bates-Numbered PDF(s)",
	})
	if err != nil || outDir == "" {
		return nil, err
	}
	return pdftools.ApplyBatesNumbering(inputs, outDir, opts)
}

func (a *App) PDFApplyStampDialog(inputPath string, opts pdftools.StampOptions) (*pdftools.OperationResult, error) {
	base := strings.TrimSuffix(filepath.Base(inputPath), filepath.Ext(inputPath))
	dest, err := wailsRuntime.SaveFileDialog(a.ctx, wailsRuntime.SaveDialogOptions{
		Title:           "Save Stamped / Watermarked PDF",
		DefaultFilename: base + "_stamped.pdf",
		Filters:         []wailsRuntime.FileFilter{{DisplayName: "PDF (*.pdf)", Pattern: "*.pdf"}},
	})
	if err != nil || dest == "" {
		return nil, err
	}
	return pdftools.ApplyWatermarkOrStamp(inputPath, dest, opts)
}

func (a *App) PDFApplyVisualSignatureDialog(inputPath string, opts pdftools.VisualSignOptions) (*pdftools.OperationResult, error) {
	base := strings.TrimSuffix(filepath.Base(inputPath), filepath.Ext(inputPath))
	dest, err := wailsRuntime.SaveFileDialog(a.ctx, wailsRuntime.SaveDialogOptions{
		Title:           "Save Visually E-Signed PDF",
		DefaultFilename: base + "_signed.pdf",
		Filters:         []wailsRuntime.FileFilter{{DisplayName: "PDF (*.pdf)", Pattern: "*.pdf"}},
	})
	if err != nil || dest == "" {
		return nil, err
	}
	return pdftools.ApplyVisualSignature(inputPath, dest, opts)
}

func (a *App) PDFApplyRedactionsDialog(inputPath string, boxes []pdftools.RedactionBox) (*pdftools.OperationResult, error) {
	base := strings.TrimSuffix(filepath.Base(inputPath), filepath.Ext(inputPath))
	dest, err := wailsRuntime.SaveFileDialog(a.ctx, wailsRuntime.SaveDialogOptions{
		Title:           "Save Permanently Redacted PDF",
		DefaultFilename: base + "_redacted.pdf",
		Filters:         []wailsRuntime.FileFilter{{DisplayName: "PDF (*.pdf)", Pattern: "*.pdf"}},
	})
	if err != nil || dest == "" {
		return nil, err
	}
	return pdftools.ApplyRedactionBoxes(inputPath, dest, boxes)
}

func (a *App) PDFPreflight(inputPath string) (*pdftools.PreflightReport, error) {
	return pdftools.PreflightPDF(inputPath)
}

func (a *App) PDFDecryptDialog(inputPath, password string) (*pdftools.OperationResult, error) {
	base := strings.TrimSuffix(filepath.Base(inputPath), filepath.Ext(inputPath))
	dest, err := wailsRuntime.SaveFileDialog(a.ctx, wailsRuntime.SaveDialogOptions{
		Title:           "Save Decrypted PDF",
		DefaultFilename: base + "_decrypted.pdf",
		Filters:         []wailsRuntime.FileFilter{{DisplayName: "PDF (*.pdf)", Pattern: "*.pdf"}},
	})
	if err != nil || dest == "" {
		return nil, err
	}
	return pdftools.DecryptPDFPureGo(inputPath, dest, password)
}

// --- Wave C: Scan & OCR (ABBYY FineReader / NAPS2 Acquire & Proof + Tesseract OCR) ---

func (a *App) DetectScanEnvironment() scanocr.ScanEnvironment {
	return scanocr.DetectEnvironment()
}

type ScannedPageInfo struct {
	FilePath string `json:"filePath"`
	FileName string `json:"fileName"`
	URL      string `json:"url"`
}

func (a *App) ScanAcquirePage(dpi int, format, driver string) (*ScannedPageInfo, error) {
	outDir := ""
	if a.projectDir != "" {
		outDir = filepath.Join(a.projectDir, "scans")
	}
	p, err := scanocr.AcquirePage(outDir, dpi, format, driver)
	if err != nil {
		return nil, err
	}
	a.refreshWatcherSignature()
	return &ScannedPageInfo{
		FilePath: p,
		FileName: filepath.Base(p),
		URL:      a.registerAssetSession(p),
	}, nil
}

func (a *App) PickScanImageDialog() (*ScannedPageInfo, error) {
	src, err := wailsRuntime.OpenFileDialog(a.ctx, wailsRuntime.OpenDialogOptions{
		Title: "Load Scanned Page Image for OCR Proofing",
		Filters: []wailsRuntime.FileFilter{
			{DisplayName: "Scanned Images (*.jpg, *.jpeg, *.tif, *.tiff, *.png, *.bmp)", Pattern: "*.jpg;*.jpeg;*.tif;*.tiff;*.png;*.bmp"},
			{DisplayName: "All Files (*.*)", Pattern: "*.*"},
		},
	})
	if err != nil || src == "" {
		return nil, err
	}
	return &ScannedPageInfo{
		FilePath: src,
		FileName: filepath.Base(src),
		URL:      a.registerAssetSession(src),
	}, nil
}

func (a *App) SaveScanCameraCapture(dataURL, format string) (*ScannedPageInfo, error) {
	outDir := ""
	if a.projectDir != "" {
		outDir = filepath.Join(a.projectDir, "scans")
	}
	p, err := scanocr.SaveCapturedDataURL(outDir, dataURL, format)
	if err != nil {
		return nil, err
	}
	a.refreshWatcherSignature()
	return &ScannedPageInfo{
		FilePath: p,
		FileName: filepath.Base(p),
		URL:      a.registerAssetSession(p),
	}, nil
}

func (a *App) RunImageOCR(imagePath, lang string) (*scanocr.OCRResult, error) {
	return scanocr.RunOCR(imagePath, lang)
}

func (a *App) RunImageOCRWithEngine(imagePath, lang, engine string) (*scanocr.OCRResult, error) {
	return scanocr.RunOCRWithEngine(imagePath, lang, engine)
}

func (a *App) ListOCRConfusions() ([]db.OCRConfusionEntry, error) {
	return a.store.ListOCRConfusions()
}

func (a *App) ScanOCRMessups(text string) ([]db.OCRMessupHit, error) {
	return a.store.ScanOCRMessups(text)
}

func (a *App) AutoFixOCRMessups(text string) (db.OCRAutoFixResult, error) {
	return a.store.AutoFixOCRMessups(text)
}

func (a *App) SaveOCRAsChapter(title, proofedText, targetRelPath string, addToSpine bool) (string, error) {
	if a.projectDir == "" {
		return "", fmt.Errorf("open a book project first to save OCR chapter")
	}
	if strings.TrimSpace(targetRelPath) == "" {
		container := "OEBPS"
		if meta, err := epub.LoadMetadata(a.projectDir); err == nil && meta.ContainerFolder != "" {
			container = meta.ContainerFolder
		}
		targetRelPath = path.Join(container, fmt.Sprintf("ocr-%d.xhtml", time.Now().Unix()))
	}
	xhtml := scanocr.TextToEPUBXHTML(title, proofedText)
	if err := a.CreateFile(targetRelPath, xhtml); err != nil {
		return "", err
	}
	if addToSpine {
		if meta, err := epub.LoadMetadata(a.projectDir); err == nil {
			meta.Pages = append(meta.Pages, epub.Page{
				PageName: title,
				FileName: path.Base(targetRelPath),
			})
			_ = epub.SaveMetadata(a.projectDir, meta)
		}
	}
	return targetRelPath, nil
}

// --- Wave C: Git & GitHub / SCM Integration (Replacing GitHub Desktop) ---

func (a *App) GitStatus() gitclient.RepoStatus {
	return gitclient.Inspect(a.projectDir)
}

func (a *App) GitInit() (string, error) {
	if a.projectDir == "" {
		return "", fmt.Errorf("no project folder open")
	}
	return gitclient.InitRepo(a.projectDir)
}

func (a *App) GitStage(relPath string) (string, error) {
	return gitclient.StageFile(a.projectDir, relPath)
}

func (a *App) GitUnstage(relPath string) (string, error) {
	return gitclient.UnstageFile(a.projectDir, relPath)
}

func (a *App) GitDiff(relPath string, staged bool) (string, error) {
	return gitclient.DiffFile(a.projectDir, relPath, staged)
}

func (a *App) GitCommit(message string) (string, error) {
	return gitclient.Commit(a.projectDir, message)
}

func (a *App) GitSwitchBranch(branch string, create bool) (string, error) {
	return gitclient.SwitchBranch(a.projectDir, branch, create)
}

func (a *App) GitPull() (string, error) {
	if _, err := gitclient.CheckBeforeTransfer(a.store, a.projectDir); err != nil {
		return "", err
	}
	return gitclient.Pull(a.projectDir)
}

func (a *App) GitPush() (string, error) {
	if _, err := gitclient.CheckBeforeTransfer(a.store, a.projectDir); err != nil {
		return "", err
	}
	return gitclient.Push(a.projectDir)
}

// --- Universal VCS TLS Certificate Scrutiny & Pinning (GitHub, GitLab, Codeberg, Forgejo/Gitea, Self-Hosted, SVN/Fossil) ---

func (a *App) VCSEnvironment() gitclient.VCSEnvironment {
	return gitclient.DetectVCSEnvironment(a.projectDir)
}

func (a *App) InspectRemoteTLS(remoteURL, vcsKind string) *gitclient.TLSGuardReport {
	target := strings.TrimSpace(remoteURL)
	if target == "" && a.projectDir != "" {
		st := gitclient.Inspect(a.projectDir)
		target = st.Remote
	}
	return gitclient.InspectRemoteTLS(a.store, a.projectDir, target, gitclient.VCSKind(strings.ToLower(strings.TrimSpace(vcsKind))))
}

func (a *App) PinRemoteTLS(remoteURL, vcsKind string, allowSelfSign bool, notes string) (db.VCSTLSPin, error) {
	rep := a.InspectRemoteTLS(remoteURL, vcsKind)
	if rep == nil || len(rep.Chain) == 0 {
		return db.VCSTLSPin{}, fmt.Errorf("could not retrieve TLS certificate chain for %s", remoteURL)
	}
	return gitclient.PinRemoteTLS(a.store, rep, allowSelfSign, notes)
}

func (a *App) ListVCSTLSPins() ([]db.VCSTLSPin, error) {
	return a.store.ListVCSTLSPins()
}

func (a *App) DeleteVCSTLSPin(host string) error {
	return a.store.DeleteVCSTLSPin(host)
}

// --- Wave C: ONIXEdit Replacement (Full ONIX for Books 3.0 Import, Edit, Validate & Export) ---

func (a *App) LoadONIXFromProject() onix.ONIXProduct {
	var meta *epub.Metadata
	estPages := 0
	if a.projectDir != "" {
		if m, err := epub.LoadMetadata(a.projectDir); err == nil {
			meta = m
			tw, th, ff := 5.0, 8.0, "paperback"
			if m.Print != nil {
				tw, th, ff = m.Print.TrimWidthIn, m.Print.TrimHeightIn, m.Print.FormFactor
			}
			estPages = workspace.ComputeStats(a.projectDir, tw, th, ff).EstimatedPages
		}
	}
	return onix.ProductFromMetadata(meta, estPages)
}

func (a *App) OpenONIXFileDialog() (*onix.ONIXImportResult, error) {
	src, err := wailsRuntime.OpenFileDialog(a.ctx, wailsRuntime.OpenDialogOptions{
		Title:   "Open Existing ONIX 2.1 / 3.0 XML Feed",
		Filters: []wailsRuntime.FileFilter{{DisplayName: "ONIX XML (*.xml, *.onx)", Pattern: "*.xml;*.onx"}},
	})
	if err != nil || src == "" {
		return nil, err
	}
	return onix.ParseFile(src)
}

func (a *App) GenerateONIXProducts(products []onix.ONIXProduct) onix.ONIXResult {
	return onix.GenerateFromProducts(products)
}

func (a *App) ExportONIXProducts(products []onix.ONIXProduct) (string, error) {
	res := onix.GenerateFromProducts(products)
	dest, err := wailsRuntime.SaveFileDialog(a.ctx, wailsRuntime.SaveDialogOptions{
		Title:           "Export ONIX for Books 3.0 XML",
		DefaultFilename: "onix-3.0-feed.xml",
		Filters:         []wailsRuntime.FileFilter{{DisplayName: "ONIX XML (*.xml)", Pattern: "*.xml"}},
	})
	if err != nil || dest == "" {
		return "", err
	}
	if err := os.WriteFile(dest, []byte(res.XML), 0o644); err != nil {
		return "", err
	}
	return dest, nil
}

func (a *App) GenerateONIX30(opts onix.ONIXOptions) onix.ONIXResult {
	var meta *epub.Metadata
	if a.projectDir != "" {
		if m, err := epub.LoadMetadata(a.projectDir); err == nil {
			meta = m
		}
	}
	return onix.Generate30(meta, opts)
}

func (a *App) ExportONIX30(opts onix.ONIXOptions) (string, error) {
	res := a.GenerateONIX30(opts)
	dest, err := wailsRuntime.SaveFileDialog(a.ctx, wailsRuntime.SaveDialogOptions{
		Title:           "Export ONIX for Books 3.0 XML",
		DefaultFilename: "onix-3.0-feed.xml",
		Filters:         []wailsRuntime.FileFilter{{DisplayName: "ONIX XML (*.xml)", Pattern: "*.xml"}},
	})
	if err != nil || dest == "" {
		return "", err
	}
	if err := os.WriteFile(dest, []byte(res.XML), 0o644); err != nil {
		return "", err
	}
	return dest, nil
}

// --- Wave C: Business CRM (1-Page Marketing Plan, ITILv5 Catalogs, Cyber Essentials / ISO 9001) ---

func (a *App) ListCRMLeads() ([]db.CRMLead, error)                  { return a.store.ListCRMLeads() }
func (a *App) SaveCRMLead(l db.CRMLead) (db.CRMLead, error)         { return a.store.SaveCRMLead(l) }
func (a *App) DeleteCRMLead(id int64) error                         { return a.store.DeleteCRMLead(id) }
func (a *App) ListCRMServices() ([]db.CRMService, error)            { return a.store.ListCRMServices() }
func (a *App) SaveCRMService(s db.CRMService) (db.CRMService, error){ return a.store.SaveCRMService(s) }
func (a *App) DeleteCRMService(id int64) error                      { return a.store.DeleteCRMService(id) }
func (a *App) ListCRMCompliance() ([]db.CRMComplianceItem, error)   { return a.store.ListCRMCompliance() }
func (a *App) SaveCRMCompliance(c db.CRMComplianceItem) (db.CRMComplianceItem, error) {
	return a.store.SaveCRMCompliance(c)
}
func (a *App) DeleteCRMCompliance(id int64) error { return a.store.DeleteCRMCompliance(id) }

// PortfolioLiveItem combines a persisted CRM Portfolio title with live IDE/Git/Build/ONIX telemetry.
type PortfolioLiveItem struct {
	db.CRMPortfolioItem
	ProjectExists    bool   `json:"projectExists"`
	IsActiveInIDE    bool   `json:"isActiveInIde"`
	WordCount        int    `json:"wordCount"`
	EstPages         int    `json:"estPages"`
	OpenTasks        int    `json:"openTasks"`
	DoneTasks        int    `json:"doneTasks"`
	TotalBuilds      int    `json:"totalBuilds"`
	LastBuildAt      string `json:"lastBuildAt"`
	LastBuildStatus  string `json:"lastBuildStatus"`
	LastBuildFile    string `json:"lastBuildFile"`
	ONIXRevisions    int    `json:"onixRevisions"`
	Translations     int    `json:"translations"`
	ProjectDictWords int    `json:"projectDictWords"`
	HasMetadataJSON  bool   `json:"hasMetadataJson"`
	GitBranch        string `json:"gitBranch"`
}

func readGitBranchFast(dir string) string {
	raw, err := os.ReadFile(filepath.Join(dir, ".git", "HEAD"))
	if err != nil {
		return ""
	}
	line := strings.TrimSpace(string(raw))
	const pref = "ref: refs/heads/"
	if strings.HasPrefix(line, pref) {
		return strings.TrimPrefix(line, pref)
	}
	if len(line) >= 7 {
		return line[:7]
	}
	return ""
}

func (a *App) ListCRMPortfolioLive() ([]PortfolioLiveItem, error) {
	items, err := a.store.ListCRMPortfolio()
	if err != nil {
		return nil, err
	}
	a.mu.RLock()
	activeDir := a.projectDir
	a.mu.RUnlock()

	out := make([]PortfolioLiveItem, 0, len(items))
	for _, it := range items {
		live := PortfolioLiveItem{CRMPortfolioItem: it}
		pp := strings.TrimSpace(it.ProjectPath)
		if pp != "" {
			if st, serr := os.Stat(pp); serr == nil && st.IsDir() {
				live.ProjectExists = true
				live.GitBranch = readGitBranchFast(pp)
				if mp := epub.ResolveMetadataPath(pp); mp != "" {
					if _, merr := os.Stat(mp); merr == nil {
						live.HasMetadataJSON = true
					}
				}
			}
			live.IsActiveInIDE = activeDir != "" && strings.EqualFold(filepath.Clean(activeDir), filepath.Clean(pp))
			m := a.store.GetProjectDevMetrics(pp)
			live.WordCount = m.WordCount
			if m.WordCount > 0 {
				live.EstPages = (m.WordCount + 249) / 250
			}
			live.OpenTasks = m.OpenTasks
			live.DoneTasks = m.DoneTasks
			live.TotalBuilds = m.TotalBuilds
			live.LastBuildAt = m.LastBuildAt
			live.LastBuildStatus = m.LastBuildStatus
			live.LastBuildFile = filepath.Base(m.LastBuildFile)
			if live.LastBuildFile == "." {
				live.LastBuildFile = ""
			}
			live.ONIXRevisions = m.ONIXRevisions
			live.Translations = m.Translations
			live.ProjectDictWords = m.ProjectDictWords
		}
		out = append(out, live)
	}
	return out, nil
}

func (a *App) SaveCRMPortfolioItem(item db.CRMPortfolioItem) (db.CRMPortfolioItem, error) {
	return a.store.SaveCRMPortfolioItem(item)
}

func (a *App) DeleteCRMPortfolioItem(id int64) error {
	return a.store.DeleteCRMPortfolioItem(id)
}

// ImportActiveProjectToPortfolio syncs the currently open IDE book project (title, author, imprint,
// language, ISBN, trim size, and folder link) into the CRM Portfolio in one click.
func (a *App) ImportActiveProjectToPortfolio() (db.CRMPortfolioItem, error) {
	a.mu.RLock()
	dir := a.projectDir
	a.mu.RUnlock()
	if dir == "" {
		return db.CRMPortfolioItem{}, fmt.Errorf("no book project is currently open in the IDE")
	}
	meta, err := a.GetMetadata()
	if err != nil || meta == nil {
		meta = &epub.Metadata{Title: filepath.Base(dir), Language: "en-GB"}
	}
	author := strings.TrimSpace(meta.Creator)
	if author == "" {
		author = strings.TrimSpace(meta.Creator1)
	}
	series := ""
	if meta.Collection != nil {
		series = strings.TrimSpace(meta.Collection.Name)
	}
	trimSize := "5x8 in"
	if meta.Print != nil && meta.Print.TrimWidthIn > 0 && meta.Print.TrimHeightIn > 0 {
		trimSize = fmt.Sprintf("%gx%g in", meta.Print.TrimWidthIn, meta.Print.TrimHeightIn)
	}
	existing, _ := a.store.FindCRMPortfolioByProjectPath(dir)
	item := db.CRMPortfolioItem{
		Title:       meta.Title,
		Subtitle:    meta.TitleShort,
		Author:      author,
		Imprint:     meta.Publisher,
		Series:      series,
		Language:    meta.Language,
		Stage:       "typesetting",
		Formats:     "EPUB 3, 5x8 Paperback",
		ISBNEpub:    meta.ISBN,
		TrimSize:    trimSize,
		ReleaseDate: meta.Date,
		Channels:    "Direct (DRM-Free), Google Play, Kobo, KDP, Apple Books",
		ProjectPath: dir,
	}
	if existing != nil {
		item.ID = existing.ID
		item.Stage = existing.Stage
		item.Series = existing.Series
		item.Formats = existing.Formats
		item.ISBNPrint = existing.ISBNPrint
		item.TrimSize = existing.TrimSize
		item.RetailPrice = existing.RetailPrice
		item.UnitCost = existing.UnitCost
		item.ReleaseDate = existing.ReleaseDate
		item.Channels = existing.Channels
		item.Notes = existing.Notes
		if item.Title == "" {
			item.Title = existing.Title
		}
		if item.Author == "" {
			item.Author = existing.Author
		}
		if item.Imprint == "" {
			item.Imprint = existing.Imprint
		}
		if item.ISBNEpub == "" {
			item.ISBNEpub = existing.ISBNEpub
		}
	}
	return a.store.SaveCRMPortfolioItem(item)
}

// --- JetBrains-Style Local History (SQLite per-file revisions & manual labels) ---

func (a *App) resolveHistoryPath(relOrAbsPath string) (string, error) {
	if filepath.IsAbs(relOrAbsPath) {
		return filepath.Clean(relOrAbsPath), nil
	}
	if a.projectDir == "" {
		return "", fmt.Errorf("no project open")
	}
	return workspace.SafeJoin(a.projectDir, relOrAbsPath)
}

func (a *App) ListFileHistory(relOrAbsPath string) ([]db.FileHistoryEntry, error) {
	if a.store == nil {
		return nil, fmt.Errorf("database not open")
	}
	full, err := a.resolveHistoryPath(relOrAbsPath)
	if err != nil {
		return nil, err
	}
	return a.store.ListFileHistory(full, 30)
}

func (a *App) GetFileHistorySnapshot(id int64) (*db.FileHistoryEntry, error) {
	if a.store == nil {
		return nil, fmt.Errorf("database not open")
	}
	return a.store.GetFileHistorySnapshot(id)
}

func (a *App) CreateManualFileSnapshot(relOrAbsPath, label, content string) (int64, error) {
	if a.store == nil {
		return 0, fmt.Errorf("database not open")
	}
	full, err := a.resolveHistoryPath(relOrAbsPath)
	if err != nil {
		return 0, err
	}
	lbl := strings.TrimSpace(label)
	if lbl == "" {
		lbl = "Label"
	}
	return a.store.SaveFileHistorySnapshot(full, lbl, content)
}

func (a *App) DeleteFileHistorySnapshot(id int64) error {
	if a.store == nil {
		return fmt.Errorf("database not open")
	}
	return a.store.DeleteFileHistorySnapshot(id)
}

// ResolveBundledDocPath locates a repository source book or doc (e.g. "source/ebooks.pdf" or "docs/...")
// relative to the active project, current working directory, or executable ancestors so the Handbook can
// open bundled PDFs and Markdown manuals directly inside Ebookbuild Studio.
func (a *App) ResolveBundledDocPath(relPath string) (string, error) {
	clean := filepath.Clean(strings.TrimSpace(relPath))
	if clean == "" || clean == "." || strings.HasPrefix(clean, "..") || filepath.IsAbs(clean) {
		return "", fmt.Errorf("invalid source doc path")
	}
	slashClean := strings.ToLower(filepath.ToSlash(clean))
	// Never open gitignored private reference books that other contributors/users will not have.
	if strings.HasPrefix(slashClean, "source/gitignore/") ||
		strings.Contains(slashClean, "paul salvette") ||
		strings.Contains(slashClean, "rick wood") ||
		strings.Contains(slashClean, "randy ingermanson") ||
		strings.Contains(slashClean, "elmore leonard") ||
		strings.Contains(slashClean, "thisbusinessofpublishing") ||
		strings.Contains(slashClean, "14-habits-of-highly-productive") {
		return "", fmt.Errorf("file is excluded in .gitignore and not distributed with the repository")
	}
	bases := make([]string, 0, 8)
	if cwd, err := os.Getwd(); err == nil && cwd != "" {
		bases = append(bases, cwd)
	}
	if a.projectDir != "" {
		bases = append(bases, a.projectDir, filepath.Dir(a.projectDir))
	}
	if exe, err := os.Executable(); err == nil && exe != "" {
		d := filepath.Dir(exe)
		bases = append(bases, d, filepath.Dir(d), filepath.Dir(filepath.Dir(d)))
	}
	seen := map[string]bool{}
	for _, b := range bases {
		if b == "" || seen[b] {
			continue
		}
		seen[b] = true
		cand := filepath.Join(b, clean)
		if st, err := os.Stat(cand); err == nil && !st.IsDir() {
			return cand, nil
		}
	}
	return "", fmt.Errorf("bundled source document not found: %s", relPath)
}

// --- MS Word-Style 4-Colour Wavy Spelling, Grammar, Style & Smart Proofing (EN, FR, ES, IT, DE, EO, Koine Greek) ---

func (a *App) ProofDocument(content, language, ext string, enableRed, enableGreen, enableBlue, enablePurple, enableYellow bool, ignoredWords []string) proofing.Report {
	dashStyle := "auto"
	honorificDots := "us" // Modular default: UK prose + US honourific dots (Mr., Mrs., Dr., St.)
	timeFormat := "us-colon"
	ieEgComma := "either"
	if a.store != nil {
		if settings, err := a.store.GetSettings(); err == nil {
			if v := strings.TrimSpace(settings["styleDashMode"]); v != "" {
				dashStyle = v
			}
			if v := strings.TrimSpace(settings["styleHonorificDots"]); v != "" {
				honorificDots = v
			}
			if v := strings.TrimSpace(settings["styleTimeFormat"]); v != "" {
				timeFormat = v
			}
			if v := strings.TrimSpace(settings["styleIeEgComma"]); v != "" {
				ieEgComma = v
			}
		}
	}
	return proofing.CheckDocument(content, proofing.Options{
		Language:      language,
		Ext:           ext,
		ProjectPath:   a.projectDir,
		IgnoredWords:  ignoredWords,
		EnableRed:     enableRed,
		EnableGreen:   enableGreen,
		EnableBlue:    enableBlue,
		EnablePurple:  enablePurple,
		EnableYellow:  enableYellow,
		MaxIssues:     250,
		DashStyle:     dashStyle,
		HonorificDots: honorificDots,
		TimeFormat:    timeFormat,
		IeEgComma:     ieEgComma,
	}, a.store)
}

func (a *App) DetectSnippetLanguage(snippet string) proofing.SnippetLangResult {
	return proofing.DetectSnippetLanguage(snippet)
}

func (a *App) RenumberDocumentReferences(content, ext string) proofing.RenumberResult {
	return proofing.RenumberReferences(content, ext)
}

// --- Shared Cross-Project Page Templates (About the Author, Imprint, Publisher, Indicia) ---

func (a *App) ListPageTemplates() ([]db.SharedPageTemplate, error) {
	return a.store.ListPageTemplates()
}

func (a *App) SavePageTemplate(t db.SharedPageTemplate) (db.SharedPageTemplate, error) {
	return a.store.UpsertPageTemplate(t)
}

func (a *App) DeletePageTemplate(id int64) error {
	return a.store.DeletePageTemplate(id)
}

// ApplyPageTemplateToProject renders a shared SQLite template with the active book project's
// metadata placeholders ({{TITLE}}, {{AUTHOR}}, {{PUBLISHER}}, {{ISBN}}, {{YEAR}}, {{LANG}}, {{CSS_HREF}}),
// writes it into the project container folder, and optionally appends it to metadata.json pages.
func (a *App) ApplyPageTemplateToProject(templateID int64, fileName string, addToSpine bool) (string, error) {
	if a.projectDir == "" {
		return "", fmt.Errorf("no project open")
	}
	tpl, err := a.store.GetPageTemplate(templateID)
	if err != nil {
		return "", fmt.Errorf("load template: %w", err)
	}
	targetName := strings.TrimSpace(fileName)
	if targetName == "" {
		targetName = tpl.DefaultFilename
	}
	if targetName == "" {
		targetName = "template-page.xhtml"
	}

	meta, metaErr := epub.LoadMetadata(a.projectDir)
	title, author, publisher, isbn, lang := "Untitled Book", "Author Name", "Motley Press", "-", tpl.Language
	contentPrefix := "OEBPS"
	if metaErr == nil && meta != nil {
		if meta.Title != "" {
			title = meta.Title
		}
		if p := meta.PrimaryAuthor(); p != "" {
			author = p
		}
		if meta.Publisher != "" {
			publisher = meta.Publisher
		}
		if meta.ISBN != "" {
			isbn = meta.ISBN
		}
		if meta.Language != "" {
			lang = meta.Language
		}
		if meta.ResolvedContentPrefix != "" {
			contentPrefix = meta.ResolvedContentPrefix
		} else if meta.ContainerFolder != "" && meta.ContainerFolder != "." {
			contentPrefix = meta.ContainerFolder
		} else {
			contentPrefix = ""
		}
	}
	if lang == "" {
		lang = "en-GB"
	}
	relPath := targetName
	if contentPrefix != "" && !strings.HasPrefix(strings.ToLower(targetName), strings.ToLower(contentPrefix)+"/") {
		relPath = contentPrefix + "/" + targetName
	}
	cssHref := a.detectDefaultStylesheetHref(relPath)

	replacer := strings.NewReplacer(
		"{{TITLE}}", title,
		"{{AUTHOR}}", author,
		"{{PUBLISHER}}", publisher,
		"{{ISBN}}", isbn,
		"{{YEAR}}", strconv.Itoa(time.Now().Year()),
		"{{LANG}}", lang,
		"{{CSS_HREF}}", cssHref,
	)
	rendered := replacer.Replace(tpl.Content)
	if err := a.CreateFile(relPath, rendered); err != nil {
		return "", err
	}

	if addToSpine && metaErr == nil && meta != nil {
		baseName := filepath.Base(targetName)
		exists := false
		for _, p := range meta.Pages {
			if strings.EqualFold(strings.SplitN(p.FileName, "#", 2)[0], baseName) {
				exists = true
				break
			}
		}
		if !exists {
			meta.Pages = append(meta.Pages, epub.Page{
				PageName: tpl.Name,
				FileName: baseName,
			})
			_ = epub.SaveMetadata(a.projectDir, meta)
		}
	}
	return relPath, nil
}

// --- Non-Profits / Charities & Government Departments Directory Search ---

func (a *App) SearchNonprofits(query string, limit int) ([]db.NonprofitEntry, error) {
	return a.store.SearchNonprofits(query, limit)
}

func (a *App) SearchGovDepts(query string, limit int) ([]db.GovDeptEntry, error) {
	return a.store.SearchGovDepts(query, limit)
}

func (a *App) GetProofingDictStats() map[string]int {
	return proofing.DictStats()
}

// --- Offline World English Bible (WEB — Public Domain, SQLite) ---

func (a *App) LookupWEBPassage(ref string) (*db.WEBPassage, error) {
	return a.store.LookupWEBPassage(ref)
}

func (a *App) SearchWEBBible(query, testament string, limit int) ([]db.WEBVerse, error) {
	return a.store.SearchWEBBible(query, testament, limit)
}

func (a *App) ListWEBBooks() ([]db.WEBBookInfo, error) {
	return a.store.ListWEBBooks()
}

func (a *App) GetWEBChapter(book string, chapter int) ([]db.WEBVerse, error) {
	return a.store.GetWEBChapter(book, chapter)
}

// --- Offline Public Domain Webster's Unabridged Dictionary (1913 · 102k entries in SQLite) ---

func (a *App) SearchWebsterDict(query string, limit int) ([]db.WebsterEntry, error) {
	return a.store.SearchWebsterDict(query, limit)
}

func (a *App) SearchBrands(query, sector string, limit int) ([]db.BrandEntry, error) {
	return a.store.SearchBrands(query, sector, limit)
}

func (a *App) WebsterWordCount() int {
	return a.store.WebsterWordCount()
}

// InitProjectMetadata creates a native metadata.json for the currently open project folder
// by discovering its container folder, cover image, and XHTML chapters.
func (a *App) InitProjectMetadata() (*ProjectState, error) {
	a.mu.RLock()
	dir := a.projectDir
	a.mu.RUnlock()
	if dir == "" {
		return nil, fmt.Errorf("no project folder open")
	}
	if _, err := epub.InitMetadataFromProject(dir); err != nil {
		return nil, err
	}
	return a.OpenProject(dir)
}

// --- Per-File Localisation (e.g. en-US for stories, en-GB for commentaries) ---

func (a *App) SetFileLocale(relPath, locale string) (map[string]string, error) {
	a.mu.RLock()
	dir := a.projectDir
	a.mu.RUnlock()
	if dir == "" {
		return nil, fmt.Errorf("no project folder open")
	}
	if err := a.store.SetFileLocale(dir, relPath, locale); err != nil {
		return nil, err
	}
	return a.store.ListProjectFileLocales(dir)
}

func (a *App) ListProjectFileLocales() (map[string]string, error) {
	a.mu.RLock()
	dir := a.projectDir
	a.mu.RUnlock()
	if dir == "" {
		return map[string]string{}, nil
	}
	return a.store.ListProjectFileLocales(dir)
}

// --- Library of Congress MARC Code List for Relators (EPUB 2.0.1 opf:role & EPUB 3+ marc:relators) ---

func (a *App) SearchMARCRelators(query string) []epub.MARCRelator {
	return epub.SearchMARCRelators(query)
}

func (a *App) LookupMARCRelator(codeOrTerm string) map[string]any {
	r, ok := epub.LookupMARCRelator(codeOrTerm)
	return map[string]any{"found": ok, "relator": r}
}

// --- EDItEUR ONIX for Books 3.0 / 3.1 Official Code Lists ---

func (a *App) SearchONIXCodeLists(listNum int, query string) []onix.CodeList {
	return onix.SearchCodeLists(listNum, query)
}

// --- ONIX Feed Version Control (SQLite) & Multi-Format Export (.xml, .xlsx, .xls, .ods, .csv, .tsv) ---

func (a *App) CommitONIXRevision(products []onix.ONIXProduct, versionTag, commitMessage, feedName string) (*db.ONIXRevision, error) {
	if a.store == nil {
		return nil, fmt.Errorf("database not open")
	}
	res := onix.GenerateFromProducts(products)
	rawJSON, err := json.Marshal(products)
	if err != nil {
		return nil, err
	}
	a.mu.RLock()
	dir := a.projectDir
	a.mu.RUnlock()
	rev, err := a.store.SaveONIXRevision(db.ONIXRevision{
		ProjectPath:   dir,
		FeedName:      feedName,
		VersionTag:    versionTag,
		CommitMessage: commitMessage,
		ONIXRelease:   "3.0",
		ProductCount:  len(products),
		ProductsJSON:  string(rawJSON),
		XMLContent:    res.XML,
		ErrorsCount:   len(res.Errors),
		WarningsCount: len(res.Warnings),
	})
	if err != nil {
		return nil, err
	}
	return &rev, nil
}

func (a *App) ListONIXRevisions() ([]db.ONIXRevision, error) {
	if a.store == nil {
		return nil, fmt.Errorf("database not open")
	}
	a.mu.RLock()
	dir := a.projectDir
	a.mu.RUnlock()
	return a.store.ListONIXRevisions(dir, 80)
}

func (a *App) GetONIXRevision(id int64) (*db.ONIXRevision, error) {
	if a.store == nil {
		return nil, fmt.Errorf("database not open")
	}
	rev, err := a.store.GetONIXRevision(id)
	if err != nil {
		return nil, err
	}
	return &rev, nil
}

func (a *App) DeleteONIXRevision(id int64) error {
	if a.store == nil {
		return fmt.Errorf("database not open")
	}
	return a.store.DeleteONIXRevision(id)
}

func (a *App) ExportONIXFormatDialog(products []onix.ONIXProduct, format string) (string, error) {
	fmtLow := strings.ToLower(strings.TrimSpace(format))
	var (
		title      string
		defName    string
		filterName string
		filterPat  string
		payload    []byte
		err        error
	)
	switch fmtLow {
	case "xlsx", "numbers":
		if fmtLow == "numbers" {
			title = "Export ONIX 3.0 Workbook for Apple Numbers (.xlsx)"
			defName = "onix-catalog-apple-numbers.xlsx"
			filterName = "Apple Numbers / Excel Workbook (*.xlsx)"
		} else {
			title = "Export ONIX 3.0 Excel Workbook (.xlsx)"
			defName = "onix-catalog.xlsx"
			filterName = "Excel Workbook (*.xlsx)"
		}
		filterPat = "*.xlsx"
		payload, err = onix.ExportXLSX(products)
	case "xls":
		title = "Export ONIX 3.0 Legacy Excel (.xls)"
		defName = "onix-catalog.xls"
		filterName = "Excel 2003 SpreadsheetML (*.xls)"
		filterPat = "*.xls"
		payload, err = onix.ExportXLS(products)
	case "ods":
		title = "Export ONIX 3.0 OpenDocument Spreadsheet (.ods)"
		defName = "onix-catalog.ods"
		filterName = "OpenDocument Spreadsheet (*.ods)"
		filterPat = "*.ods"
		payload, err = onix.ExportODS(products)
	case "csv":
		title = "Export ONIX 3.0 CSV Spreadsheet (.csv)"
		defName = "onix-catalog.csv"
		filterName = "CSV UTF-8 Spreadsheet (*.csv)"
		filterPat = "*.csv"
		payload, err = onix.ExportCSV(products)
	case "tsv":
		title = "Export ONIX 3.0 Tab-Separated Table (.tsv)"
		defName = "onix-catalog.tsv"
		filterName = "TSV Spreadsheet (*.tsv)"
		filterPat = "*.tsv"
		payload, err = onix.ExportTSV(products)
	default:
		title = "Export ONIX for Books 3.0 XML (.xml)"
		defName = "onix-3.0-catalog.xml"
		filterName = "ONIX 3.0 XML (*.xml)"
		filterPat = "*.xml"
		res := onix.GenerateFromProducts(products)
		payload = []byte(res.XML)
	}
	if err != nil {
		return "", err
	}
	dst, err := wailsRuntime.SaveFileDialog(a.ctx, wailsRuntime.SaveDialogOptions{
		Title:           title,
		DefaultFilename: defName,
		Filters:         []wailsRuntime.FileFilter{{DisplayName: filterName, Pattern: filterPat}},
	})
	if err != nil || dst == "" {
		return "", err
	}
	if err := os.WriteFile(dst, payload, 0o644); err != nil {
		return "", err
	}
	return dst, nil
}

// --- Dynamic Sourcing, Readeck-Style Web Clipper & Auto-Generated Project bibliography.md ---

func (a *App) ListProjectSources(query string) ([]db.ResearchSource, error) {
	if a.store == nil {
		return []db.ResearchSource{}, nil
	}
	return a.store.ListResearchSources(a.projectDir, query)
}

func (a *App) SaveProjectSource(src db.ResearchSource, style string) (*db.ResearchSource, error) {
	if a.store == nil {
		return nil, fmt.Errorf("studio database unavailable")
	}
	if strings.TrimSpace(src.ProjectPath) == "" && a.projectDir != "" {
		src.ProjectPath = a.projectDir
	}
	saved, err := a.store.SaveResearchSource(src)
	if err != nil {
		return nil, err
	}
	if a.projectDir != "" {
		_, _ = a.store.GenerateProjectBibliographyMD(a.projectDir, filepath.Base(a.projectDir), style)
	}
	return saved, nil
}

func (a *App) DeleteProjectSource(id int64, style string) error {
	if a.store == nil {
		return nil
	}
	if err := a.store.DeleteResearchSource(id); err != nil {
		return err
	}
	if a.projectDir != "" {
		_, _ = a.store.GenerateProjectBibliographyMD(a.projectDir, filepath.Base(a.projectDir), style)
	}
	return nil
}

func (a *App) ClipWebSource(rawURL string) (*db.ResearchSource, error) {
	src, err := db.ClipWebURLSource(rawURL)
	if err != nil {
		return nil, err
	}
	src.ProjectPath = a.projectDir
	return src, nil
}

func (a *App) LookupISBNSource(isbn string) (*db.ResearchSource, error) {
	src, err := db.LookupISBNSource(isbn)
	if err != nil {
		return nil, err
	}
	src.ProjectPath = a.projectDir
	return src, nil
}

func (a *App) SyncProjectBibliography(style string) (*db.BibliographySyncResult, error) {
	if a.store == nil {
		return nil, fmt.Errorf("studio database unavailable")
	}
	if a.projectDir == "" {
		return nil, fmt.Errorf("open a book project first to generate bibliography.md")
	}
	return a.store.GenerateProjectBibliographyMD(a.projectDir, filepath.Base(a.projectDir), style)
}

func (a *App) ExportProjectBibTeX() (string, error) {
	if a.store == nil {
		return "", nil
	}
	list, err := a.store.ListResearchSources(a.projectDir, "")
	if err != nil {
		return "", err
	}
	return db.ExportSourcesBibTeX(list), nil
}

// RunDataURLOCR runs Studio's offline OCR engine (WinRT / Tesseract) on an in-memory PNG/JPEG data URL
// (e.g., an SVG rendered to a high-DPI offscreen canvas so outlined SVG artwork can be OCR'd in 1 click).
func (a *App) RunDataURLOCR(dataURL, lang string) (*scanocr.OCRResult, error) {
	idx := strings.Index(dataURL, "base64,")
	if idx < 0 {
		return nil, fmt.Errorf("invalid image data URL")
	}
	raw, err := base64.StdEncoding.DecodeString(dataURL[idx+7:])
	if err != nil {
		return nil, fmt.Errorf("decode image payload: %w", err)
	}
	tmp, err := os.CreateTemp("", "ebs-svg-ocr-*.png")
	if err != nil {
		return nil, err
	}
	tmpPath := tmp.Name()
	defer os.Remove(tmpPath)
	if _, err := tmp.Write(raw); err != nil {
		_ = tmp.Close()
		return nil, err
	}
	_ = tmp.Close()
	if strings.TrimSpace(lang) == "" {
		lang = "eng"
	}
	return scanocr.RunOCR(tmpPath, lang)
}

// RunShellCommand executes a command in the Ebookbuild Studio Shell (cd, ls, dir, mkdir/md, git, fossil, etc.).
func (a *App) RunShellCommand(cwd, cmdLine string) shell.Result {
	if strings.TrimSpace(cwd) == "" {
		cwd = a.projectDir
	}
	return shell.Run(cwd, cmdLine)
}

// --- Sigil-Inspired Power Tools (Saved Searches, Book Reports, Split/Merge, Clips, Auto-TOC, Semantics) ---

func (a *App) ListSavedSearches() ([]db.SavedSearch, error) {
	if a.store == nil {
		return nil, fmt.Errorf("database unavailable")
	}
	return a.store.ListSavedSearches()
}

func (a *App) SaveSavedSearch(s db.SavedSearch) (db.SavedSearch, error) {
	if a.store == nil {
		return s, fmt.Errorf("database unavailable")
	}
	return a.store.SaveSavedSearch(s)
}

func (a *App) DeleteSavedSearch(id int64) error {
	if a.store == nil {
		return fmt.Errorf("database unavailable")
	}
	return a.store.DeleteSavedSearch(id)
}

func (a *App) RunSavedSearchPipeline(rules []epub.PipelineRule, scope, activeRel string, dryRun bool) (*epub.PipelineResult, error) {
	return epub.RunSavedSearchPipeline(a.projectDir, rules, scope, activeRel, dryRun)
}

func (a *App) ListStudioClips() ([]db.StudioClip, error) {
	if a.store == nil {
		return nil, fmt.Errorf("database unavailable")
	}
	return a.store.ListStudioClips()
}

func (a *App) SaveStudioClip(c db.StudioClip) (db.StudioClip, error) {
	if a.store == nil {
		return c, fmt.Errorf("database unavailable")
	}
	return a.store.SaveStudioClip(c)
}

func (a *App) DeleteStudioClip(id int64) error {
	if a.store == nil {
		return fmt.Errorf("database unavailable")
	}
	return a.store.DeleteStudioClip(id)
}

func (a *App) GenerateBookReports() (*epub.BookReport, error) {
	return epub.GenerateBookReports(a.projectDir)
}

func (a *App) SplitChapterAtCursor(relPath string, utf16Offset int, newFileName string) (*epub.SplitResult, error) {
	return epub.SplitChapterAtCursor(a.projectDir, relPath, utf16Offset, newFileName)
}

func (a *App) MergeChapters(relPaths []string) (*epub.MergeResult, error) {
	return epub.MergeChapters(a.projectDir, relPaths)
}

func (a *App) ScanBookHeadings() ([]epub.TOCHeadingItem, error) {
	return epub.ScanBookHeadings(a.projectDir)
}

func (a *App) RebuildBookTOC(items []epub.TOCHeadingItem, maxDepth int, updateMetadata bool) (*epub.TOCRebuildResult, error) {
	return epub.RebuildBookTOC(a.projectDir, items, maxDepth, updateMetadata)
}

func (a *App) ListChapterSemantics() ([]epub.ChapterSemantic, error) {
	return epub.ListChapterSemantics(a.projectDir)
}

func (a *App) SetChapterSemantic(fileName, semType string) error {
	return epub.SetChapterSemantic(a.projectDir, fileName, semType)
}

// --- Vellum-Inspired Book Design Studio (Named Book Styles, Front/Back Matter Wizards & Store Profiles) ---

func (a *App) ApplyBookStyleCSS(cssBody string) (string, error) {
	return epub.ApplyBookStyleCSS(a.projectDir, cssBody)
}

func (a *App) ScaffoldBookElement(kind, customFileName string, addToSpine bool) (*epub.ElementScaffoldResult, error) {
	return epub.ScaffoldBookElement(a.projectDir, kind, customFileName, addToSpine)
}

func (a *App) BuildStoreProfileEPUB(prof epub.StoreExportProfile) (*epub.StoreBuildResult, error) {
	return epub.BuildStoreProfileEPUB(a.projectDir, prof)
}

// --- Atticus-Inspired Suite (Writing Goals, Chapter Pacing, Clean Print @page CSS & Footnote->Endnote Converter) ---

func (a *App) GetWritingGoal() (db.WritingGoal, error) {
	if a.store == nil {
		return db.WritingGoal{}, fmt.Errorf("database unavailable")
	}
	return a.store.GetWritingGoal(a.projectDir)
}

func (a *App) SaveWritingGoal(g db.WritingGoal) (db.WritingGoal, error) {
	if a.store == nil {
		return g, fmt.Errorf("database unavailable")
	}
	if strings.TrimSpace(g.ProjectPath) == "" {
		g.ProjectPath = a.projectDir
	}
	return a.store.SaveWritingGoal(g)
}

func (a *App) LogWritingSession(totalWords, wordsWritten int) (db.WritingSession, error) {
	if a.store == nil {
		return db.WritingSession{}, fmt.Errorf("database unavailable")
	}
	return a.store.LogWritingSession(a.projectDir, totalWords, wordsWritten)
}

func (a *App) ListWritingSessions(limit int) ([]db.WritingSession, error) {
	if a.store == nil {
		return nil, fmt.Errorf("database unavailable")
	}
	return a.store.ListWritingSessions(a.projectDir, limit)
}

func (a *App) GetChapterPacingStats() (*epub.PacingReport, error) {
	return epub.GetChapterPacingStats(a.projectDir)
}

func (a *App) WriteCleanPrintCSS(cssBody string) (string, error) {
	return epub.WriteCleanPrintCSS(a.projectDir, cssBody)
}

func (a *App) ConvertFootnotesToEndnotes(endnotesFile string) (*epub.EndnoteConvertResult, error) {
	return epub.ConvertFootnotesToEndnotes(a.projectDir, endnotesFile)
}

// SaveFileAsDialog opens a native OS Save File dialog so ad-hoc / casual scratch files
// (or any open text tab) can be saved anywhere on disk without needing an open project.
func (a *App) SaveFileAsDialog(defaultName, content string) (string, error) {
	if strings.TrimSpace(defaultName) == "" {
		defaultName = "Untitled.txt"
	}
	dest, err := wailsRuntime.SaveFileDialog(a.ctx, wailsRuntime.SaveDialogOptions{
		Title:           "Save File As",
		DefaultFilename: filepath.Base(defaultName),
		Filters: []wailsRuntime.FileFilter{
			{DisplayName: "All Supported Files", Pattern: "*.xhtml;*.html;*.md;*.txt;*.css;*.js;*.json;*.xml;*.svg;*.py;*.go;*.pl;*.sql;*.yaml;*.tex"},
			{DisplayName: "XHTML / HTML (*.xhtml;*.html)", Pattern: "*.xhtml;*.html;*.htm"},
			{DisplayName: "Markdown (*.md)", Pattern: "*.md;*.markdown"},
			{DisplayName: "Plain Text (*.txt)", Pattern: "*.txt"},
			{DisplayName: "Stylesheet / Script (*.css;*.js;*.json)", Pattern: "*.css;*.js;*.json"},
			{DisplayName: "All Files (*.*)", Pattern: "*.*"},
		},
	})
	if err != nil {
		return "", err
	}
	if strings.TrimSpace(dest) == "" {
		return "", nil
	}
	if err := os.WriteFile(dest, []byte(content), 0o644); err != nil {
		return "", err
	}
	if a.store != nil {
		_, _ = a.store.SaveFileHistorySnapshot(dest, "Saved As", content)
	}
	return dest, nil
}

// =============================================================================
// Native IDE & E-Book Power Plugins (Todo Tree, TagMechanic, Access-Aide,
// XPath Query, Typogrify Polish, Project Proofing Queue, XML Tools, Paste Image)
// =============================================================================

func (a *App) ScanProjectTodos() ([]epub.ProjectTodoItem, error) {
	return epub.ScanProjectTodos(a.projectDir)
}

func (a *App) RunTagMechanic(req epub.TagMechanicRequest) (*epub.TagMechanicResult, error) {
	return epub.RunTagMechanic(a.projectDir, req)
}

// SetProjectXHTMLLang sets xml:lang and lang on <html> across all XHTML/HTML files in the project.
func (a *App) SetProjectXHTMLLang(langCode string, updateMetadata bool) (*epub.SetProjectLangResult, error) {
	return epub.SetProjectXHTMLLang(a.projectDir, langCode, updateMetadata)
}

func (a *App) AuditEPUBAccessibility() (*epub.AccessibilityAuditReport, error) {
	return epub.AuditEPUBAccessibility(a.projectDir)
}

func (a *App) SaveImageAltTexts(updates []epub.ImageAltUpdate) (int, error) {
	return epub.SaveImageAltTexts(a.projectDir, updates)
}

func (a *App) RunProjectXPathQuery(query string) ([]epub.XPathHit, error) {
	return epub.RunProjectXPathQuery(a.projectDir, query)
}

func (a *App) RunTypogrifyPolish(req epub.TypogrifyRequest) (*epub.TypogrifyResult, error) {
	return epub.RunTypogrifyPolish(a.projectDir, req)
}

func (a *App) ScanProjectProofingQueue(lang string) (*epub.ProjectProofQueueReport, error) {
	return epub.ScanProjectProofingQueue(a.projectDir, lang, a.store)
}

func (a *App) FormatXMLPrettyOrLinear(content string, linearize bool) string {
	return epub.FormatXMLPrettyOrLinear(content, linearize)
}

func (a *App) SavePastedClipboardImage(preferredName, dataURL string) (string, error) {
	return epub.SavePastedClipboardImage(a.projectDir, preferredName, dataURL)
}

// Standard Ebooks Native Workflow Suite (se create-draft, se lint, se semanticate, se build-images, se build)
func (a *App) ScaffoldStandardEbooksProject(req epub.SEDraftRequest) (string, error) {
	return epub.ScaffoldStandardEbooksProject(a.projectDir, req)
}

func (a *App) RunStandardEbooksLint() (*epub.SELintReport, error) {
	return epub.RunStandardEbooksLint(a.projectDir)
}

func (a *App) RunStandardEbooksSemanticate(dryRun bool) (*epub.SESemanticateResult, error) {
	return epub.RunStandardEbooksSemanticate(a.projectDir, dryRun)
}

func (a *App) BuildStandardEbooksCoverSVG(title, author, subtitle, artDataURL string, saveToProject bool) (*epub.SECoverResult, error) {
	return epub.BuildStandardEbooksCoverSVG(a.projectDir, title, author, subtitle, artDataURL, saveToProject)
}

func (a *App) BuildStandardEbooksMultiFormat() (*epub.SEMultiBuildResult, error) {
	return epub.BuildStandardEbooksMultiFormat(a.projectDir)
}
