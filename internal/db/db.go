package db

import (
	"database/sql"
	"fmt"
	"os"
	"path/filepath"
	"sort"
	"strings"
	"time"

	_ "modernc.org/sqlite"
)

// Store wraps the SQLite database for Ebookbuild Studio.
type Store struct {
	db   *sql.DB
	path string
}

// Project represents a tracked e-book / publishing project in SQLite.
type Project struct {
	ID             int64  `json:"id"`
	Name           string `json:"name"`
	Path           string `json:"path"`
	Title          string `json:"title"`
	Author         string `json:"author"`
	Publisher      string `json:"publisher"`
	ISBN           string `json:"isbn"`
	EpubVersion    string `json:"epubVersion"`
	FormFactor     string `json:"formFactor"`     // hardback, paperback, spiralbound, chapbook
	TrimWidthIn    float64 `json:"trimWidthIn"`   // default 5.0
	TrimHeightIn   float64 `json:"trimHeightIn"`  // default 8.0
	WordCount      int    `json:"wordCount"`
	EstimatedPages int    `json:"estimatedPages"`
	CopyrightNotes string `json:"copyrightNotes"`
	Status         string `json:"status"` // draft, editing, proofing, published
	LastOpenedAt   string `json:"lastOpenedAt"`
	CreatedAt      string `json:"createdAt"`
}

// FontLicense represents an entry in the Font Licensing Manager.
type FontLicense struct {
	ID            int64  `json:"id"`
	Family        string `json:"family"`
	Weights       string `json:"weights"`
	Styles        string `json:"styles"`
	LicenseType   string `json:"licenseType"` // OFL, Commercial, Desktop, Ebook, Web, App
	EbookAllowed  bool   `json:"ebookAllowed"`
	PrintAllowed  bool   `json:"printAllowed"`
	WebAllowed    bool   `json:"webAllowed"`
	LicensedUsers int    `json:"licensedUsers"`
	Notes         string `json:"notes"`
	CreatedAt     string `json:"createdAt"`
}

// Task represents a lightweight publishing task tied to a project.
type Task struct {
	ID          int64  `json:"id"`
	ProjectID   int64  `json:"projectId"`
	Title       string `json:"title"`
	Category    string `json:"category"` // production, typesetting, cover, proofing, distribution
	Status      string `json:"status"`   // todo, in_progress, done
	Assignee    string `json:"assignee"`
	DueDate     string `json:"dueDate"`
	Notes       string `json:"notes"`
	CreatedAt   string `json:"createdAt"`
}

// BuildRecord tracks historical EPUB builds and their ARC checksums.
type BuildRecord struct {
	ID            int64  `json:"id"`
	ProjectPath   string `json:"projectPath"`
	OutputFile    string `json:"outputFile"`
	EpubVersion   string `json:"epubVersion"`
	SizeBytes     int64  `json:"sizeBytes"`
	MD5           string `json:"md5"`
	SHA256        string `json:"sha256"`
	SHA512        string `json:"sha512"`
	ErrorsCount   int    `json:"errorsCount"`
	WarningsCount int    `json:"warningsCount"`
	CreatedAt     string `json:"createdAt"`
}

// Annotation represents a coloured highlight & revision note saved per project in SQLite.
type Annotation struct {
	ID           int64  `json:"id"`
	ProjectPath  string `json:"projectPath"`
	FileHref     string `json:"fileHref"`
	SelectedText string `json:"selectedText"`
	Note         string `json:"note"`
	Color        string `json:"color"` // red, yellow, blue, green
	Resolved     bool   `json:"resolved"`
	CreatedAt    string `json:"createdAt"`
}

// DictionaryEntry represents a user-defined or studio glossary word definition.
type DictionaryEntry struct {
	Word         string `json:"word"`
	PartOfSpeech string `json:"partOfSpeech"`
	Definition   string `json:"definition"`
	Source       string `json:"source"` // built-in or custom
}

// LibraryBook represents an EPUB or PDF cataloged in Ebookbuild Studio's built-in Library.
type LibraryBook struct {
	ID              int64    `json:"id"`
	MediaType       string   `json:"mediaType"` // "epub" or "pdf"
	FilePath        string   `json:"filePath"`
	FileName        string   `json:"fileName"`
	ParentFolder    string   `json:"parentFolder"`
	Title           string   `json:"title"`
	Author          string   `json:"author"`
	Publisher       string   `json:"publisher"`
	ISBN            string   `json:"isbn"`
	Language        string   `json:"language"`
	Subject         string   `json:"subject"`
	EpubVersion     string   `json:"epubVersion"`
	Description     string   `json:"description"`
	Shelf           string   `json:"shelf"` // Studio Builds, Proofs / ARCs, Published, Reference
	CoverDataURL    string   `json:"coverDataUrl,omitempty"`
	HasCover        bool     `json:"hasCover"`
	CoverURL        string   `json:"coverUrl,omitempty"`
	FileSize        int64    `json:"fileSize"`
	ChapterCount    int      `json:"chapterCount"`
	PageCount       int      `json:"pageCount"`
	CompiledAt      string   `json:"compiledAt"`
	MD5             string   `json:"md5"`
	SHA256          string   `json:"sha256"`
	SHA512          string   `json:"sha512"`
	ErrorsCount     int      `json:"errorsCount"`
	WarningsCount   int      `json:"warningsCount"`
	DiagnosticsJSON string   `json:"diagnosticsJson"`
	ValidatedAt     string   `json:"validatedAt"`
	AddedAt         string   `json:"addedAt"`
	LastReadAt      string   `json:"lastReadAt"`
	DuplicateCount  int      `json:"duplicateCount"`
	DuplicatePaths  []string `json:"duplicatePaths,omitempty"`
}

// LibrarySummary provides fast aggregate counts and distinct parent folders without loading rows or covers.
type LibrarySummary struct {
	EPUBCount   int      `json:"epubCount"`
	PDFCount    int      `json:"pdfCount"`
	EPUBFolders []string `json:"epubFolders"`
	PDFFolders  []string `json:"pdfFolders"`
}

// DefaultDBPath returns the standard user-config location for Ebookbuild Studio's SQLite DB.
func DefaultDBPath() (string, error) {
	cfgDir, err := os.UserConfigDir()
	if err != nil {
		home, herr := os.UserHomeDir()
		if herr != nil {
			return "", fmt.Errorf("cannot locate user config dir: %w", err)
		}
		cfgDir = filepath.Join(home, ".config")
	}
	dir := filepath.Join(cfgDir, "ebookbuild-studio")
	if err := os.MkdirAll(dir, 0o755); err != nil {
		return "", fmt.Errorf("create config dir: %w", err)
	}
	return filepath.Join(dir, "studio.db"), nil
}

// Open opens (or creates) the SQLite database at path and runs schema migrations.
func Open(path string) (*Store, error) {
	if path != ":memory:" {
		if err := os.MkdirAll(filepath.Dir(path), 0o755); err != nil {
			return nil, fmt.Errorf("create db parent dir: %w", err)
		}
	}

	dsn := path
	if path != ":memory:" {
		dsn = path + "?_pragma=journal_mode(WAL)&_pragma=busy_timeout(5000)&_pragma=foreign_keys(ON)"
	}

	sqlDB, err := sql.Open("sqlite", dsn)
	if err != nil {
		return nil, fmt.Errorf("open sqlite: %w", err)
	}
	sqlDB.SetMaxOpenConns(1)

	if err := sqlDB.Ping(); err != nil {
		_ = sqlDB.Close()
		return nil, fmt.Errorf("ping sqlite: %w", err)
	}

	s := &Store{db: sqlDB, path: path}
	if err := s.migrate(); err != nil {
		_ = sqlDB.Close()
		return nil, fmt.Errorf("migrate sqlite: %w", err)
	}
	return s, nil
}

// Close closes the underlying SQLite connection.
func (s *Store) Close() error {
	if s == nil || s.db == nil {
		return nil
	}
	return s.db.Close()
}

// Path returns the filesystem path of the SQLite database.
func (s *Store) Path() string {
	return s.path
}

func (s *Store) migrate() error {
	const schema = `
CREATE TABLE IF NOT EXISTS settings (
	key TEXT PRIMARY KEY,
	value TEXT NOT NULL,
	updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS projects (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	name TEXT NOT NULL,
	path TEXT NOT NULL UNIQUE,
	title TEXT NOT NULL DEFAULT '',
	author TEXT NOT NULL DEFAULT '',
	publisher TEXT NOT NULL DEFAULT 'Motley Press',
	isbn TEXT NOT NULL DEFAULT '',
	epub_version TEXT NOT NULL DEFAULT '3.3',
	form_factor TEXT NOT NULL DEFAULT 'paperback',
	trim_width_in REAL NOT NULL DEFAULT 5.0,
	trim_height_in REAL NOT NULL DEFAULT 8.0,
	word_count INTEGER NOT NULL DEFAULT 0,
	estimated_pages INTEGER NOT NULL DEFAULT 0,
	copyright_notes TEXT NOT NULL DEFAULT '',
	status TEXT NOT NULL DEFAULT 'editing',
	last_opened_at TEXT NOT NULL,
	created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS font_licenses (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	family TEXT NOT NULL,
	weights TEXT NOT NULL DEFAULT '400, 700',
	styles TEXT NOT NULL DEFAULT 'Regular, Italic',
	license_type TEXT NOT NULL DEFAULT 'SIL OFL 1.1',
	ebook_allowed INTEGER NOT NULL DEFAULT 1,
	print_allowed INTEGER NOT NULL DEFAULT 1,
	web_allowed INTEGER NOT NULL DEFAULT 1,
	licensed_users INTEGER NOT NULL DEFAULT 1,
	notes TEXT NOT NULL DEFAULT '',
	created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS tasks (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	project_id INTEGER NOT NULL DEFAULT 0,
	title TEXT NOT NULL,
	category TEXT NOT NULL DEFAULT 'production',
	status TEXT NOT NULL DEFAULT 'todo',
	assignee TEXT NOT NULL DEFAULT '',
	due_date TEXT NOT NULL DEFAULT '',
	notes TEXT NOT NULL DEFAULT '',
	created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS build_history (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	project_path TEXT NOT NULL,
	output_file TEXT NOT NULL,
	epub_version TEXT NOT NULL,
	size_bytes INTEGER NOT NULL DEFAULT 0,
	md5 TEXT NOT NULL DEFAULT '',
	sha256 TEXT NOT NULL DEFAULT '',
	sha512 TEXT NOT NULL DEFAULT '',
	errors_count INTEGER NOT NULL DEFAULT 0,
	warnings_count INTEGER NOT NULL DEFAULT 0,
	created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS annotations (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	project_path TEXT NOT NULL,
	file_href TEXT NOT NULL,
	selected_text TEXT NOT NULL,
	note TEXT NOT NULL DEFAULT '',
	color TEXT NOT NULL DEFAULT 'yellow',
	resolved INTEGER NOT NULL DEFAULT 0,
	created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS custom_dictionary (
	word TEXT PRIMARY KEY,
	part_of_speech TEXT NOT NULL DEFAULT 'noun',
	definition TEXT NOT NULL,
	updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS library_books (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	media_type TEXT NOT NULL DEFAULT 'epub',
	file_path TEXT NOT NULL UNIQUE,
	file_name TEXT NOT NULL,
	title TEXT NOT NULL,
	author TEXT NOT NULL DEFAULT '',
	publisher TEXT NOT NULL DEFAULT '',
	isbn TEXT NOT NULL DEFAULT '',
	language TEXT NOT NULL DEFAULT 'en',
	subject TEXT NOT NULL DEFAULT '',
	epub_version TEXT NOT NULL DEFAULT '3.0',
	description TEXT NOT NULL DEFAULT '',
	shelf TEXT NOT NULL DEFAULT 'Studio Builds',
	cover_data_url TEXT NOT NULL DEFAULT '',
	file_size INTEGER NOT NULL DEFAULT 0,
	chapter_count INTEGER NOT NULL DEFAULT 0,
	page_count INTEGER NOT NULL DEFAULT 0,
	compiled_at TEXT NOT NULL DEFAULT '',
	md5 TEXT NOT NULL DEFAULT '',
	sha256 TEXT NOT NULL DEFAULT '',
	sha512 TEXT NOT NULL DEFAULT '',
	errors_count INTEGER NOT NULL DEFAULT 0,
	warnings_count INTEGER NOT NULL DEFAULT 0,
	diagnostics_json TEXT NOT NULL DEFAULT '[]',
	validated_at TEXT NOT NULL DEFAULT '',
	added_at TEXT NOT NULL,
	last_read_at TEXT NOT NULL DEFAULT ''
);
`
	if _, err := s.db.Exec(schema); err != nil {
		return err
	}

	// Idempotent column upgrades for existing library_books tables
	for _, alter := range []string{
		`ALTER TABLE library_books ADD COLUMN media_type TEXT NOT NULL DEFAULT 'epub'`,
		`ALTER TABLE library_books ADD COLUMN subject TEXT NOT NULL DEFAULT ''`,
		`ALTER TABLE library_books ADD COLUMN page_count INTEGER NOT NULL DEFAULT 0`,
		`ALTER TABLE library_books ADD COLUMN errors_count INTEGER NOT NULL DEFAULT 0`,
		`ALTER TABLE library_books ADD COLUMN warnings_count INTEGER NOT NULL DEFAULT 0`,
		`ALTER TABLE library_books ADD COLUMN diagnostics_json TEXT NOT NULL DEFAULT '[]'`,
		`ALTER TABLE library_books ADD COLUMN validated_at TEXT NOT NULL DEFAULT ''`,
	} {
		_, _ = s.db.Exec(alter)
	}

	// Indexes for fast filtering, sorting, and deduplication across large libraries
	for _, idx := range []string{
		`CREATE INDEX IF NOT EXISTS idx_lib_media_shelf ON library_books(media_type, shelf)`,
		`CREATE INDEX IF NOT EXISTS idx_lib_sha256 ON library_books(sha256)`,
		`CREATE INDEX IF NOT EXISTS idx_lib_title ON library_books(title)`,
	} {
		_, _ = s.db.Exec(idx)
	}

	// Seed default settings and serif fonts mentioned in WISHLIST.md if fresh DB.
	now := time.Now().UTC().Format(time.RFC3339)
	defaults := map[string]string{
		"theme":             "motley-dark",
		"accentColor":       "#D31F26",
		"toolbarMode":       "toolbar",
		"projectSort":       "recent",
		"lastOpenedProject": "",
		"editorFontFamily":  "Cascadia Mono",
		"editorFontSize":    "13.5",
		"editorFontWeight":  "400",
		"editorLineHeight":  "1.55",
		"editorLigatures":   "on",
		"editorWordWrap":    "off",
		"previewFontFamily": "serif",
		"previewSerifFont":  "Source Serif 4",
		"defaultFormFactor": "paperback",
		"defaultTrimWidth":  "5.0",
		"defaultTrimHeight": "8.0",
		"aiMode":            "off",
	}
	for k, v := range defaults {
		if _, err := s.db.Exec(
			`INSERT OR IGNORE INTO settings (key, value, updated_at) VALUES (?, ?, ?)`,
			k, v, now,
		); err != nil {
			return err
		}
	}

	var fontCount int
	if err := s.db.QueryRow(`SELECT COUNT(*) FROM font_licenses`).Scan(&fontCount); err == nil && fontCount == 0 {
		seedFonts := []FontLicense{
			{Family: "Garamontio", Weights: "400, 700", Styles: "Regular, Italic, Bold, Bold Italic", LicenseType: "SIL OFL 1.1", EbookAllowed: true, PrintAllowed: true, WebAllowed: true, LicensedUsers: 0, Notes: "Default book serif preview preset"},
			{Family: "Literata", Weights: "200–900 (Variable)", Styles: "Roman, Italic", LicenseType: "SIL OFL 1.1", EbookAllowed: true, PrintAllowed: true, WebAllowed: true, LicensedUsers: 0, Notes: "Designed for long-form digital reading"},
			{Family: "Source Serif 4", Weights: "200–900", Styles: "Roman, Italic", LicenseType: "SIL OFL 1.1", EbookAllowed: true, PrintAllowed: true, WebAllowed: true, LicensedUsers: 0, Notes: "Adobe open-source book serif"},
		}
		for _, f := range seedFonts {
			_, _ = s.AddFontLicense(f)
		}
	}

	return nil
}

// GetSettings returns all key/value studio settings.
func (s *Store) GetSettings() (map[string]string, error) {
	rows, err := s.db.Query(`SELECT key, value FROM settings`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	res := make(map[string]string)
	for rows.Next() {
		var k, v string
		if err := rows.Scan(&k, &v); err != nil {
			return nil, err
		}
		res[k] = v
	}
	return res, rows.Err()
}

// SetSetting upserts a single setting value.
func (s *Store) SetSetting(key, value string) error {
	now := time.Now().UTC().Format(time.RFC3339)
	_, err := s.db.Exec(
		`INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?)
		 ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
		key, value, now,
	)
	return err
}

// UpsertProject inserts or updates a project record keyed by its path.
func (s *Store) UpsertProject(p Project) (Project, error) {
	now := time.Now().UTC().Format(time.RFC3339)
	if p.FormFactor == "" {
		p.FormFactor = "paperback"
	}
	if p.TrimWidthIn <= 0 {
		p.TrimWidthIn = 5.0
	}
	if p.TrimHeightIn <= 0 {
		p.TrimHeightIn = 8.0
	}
	if p.EpubVersion == "" {
		p.EpubVersion = "3.3"
	}
	if p.Publisher == "" {
		p.Publisher = "Motley Press"
	}
	if p.Status == "" {
		p.Status = "editing"
	}
	p.LastOpenedAt = now

	_, err := s.db.Exec(`
		INSERT INTO projects (
			name, path, title, author, publisher, isbn, epub_version,
			form_factor, trim_width_in, trim_height_in, word_count,
			estimated_pages, copyright_notes, status, last_opened_at, created_at
		) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
		ON CONFLICT(path) DO UPDATE SET
			name = excluded.name,
			title = excluded.title,
			author = excluded.author,
			publisher = excluded.publisher,
			isbn = excluded.isbn,
			epub_version = excluded.epub_version,
			form_factor = excluded.form_factor,
			trim_width_in = excluded.trim_width_in,
			trim_height_in = excluded.trim_height_in,
			word_count = excluded.word_count,
			estimated_pages = excluded.estimated_pages,
			copyright_notes = excluded.copyright_notes,
			status = excluded.status,
			last_opened_at = excluded.last_opened_at
	`, p.Name, p.Path, p.Title, p.Author, p.Publisher, p.ISBN, p.EpubVersion,
		p.FormFactor, p.TrimWidthIn, p.TrimHeightIn, p.WordCount,
		p.EstimatedPages, p.CopyrightNotes, p.Status, now, now)
	if err != nil {
		return p, err
	}

	return s.GetProjectByPath(p.Path)
}

// GetProjectByPath fetches a single project by filesystem path.
func (s *Store) GetProjectByPath(path string) (Project, error) {
	var p Project
	err := s.db.QueryRow(`
		SELECT id, name, path, title, author, publisher, isbn, epub_version,
		       form_factor, trim_width_in, trim_height_in, word_count,
		       estimated_pages, copyright_notes, status, last_opened_at, created_at
		FROM projects WHERE path = ?
	`, path).Scan(
		&p.ID, &p.Name, &p.Path, &p.Title, &p.Author, &p.Publisher, &p.ISBN, &p.EpubVersion,
		&p.FormFactor, &p.TrimWidthIn, &p.TrimHeightIn, &p.WordCount,
		&p.EstimatedPages, &p.CopyrightNotes, &p.Status, &p.LastOpenedAt, &p.CreatedAt,
	)
	return p, err
}

// ListProjects returns all known projects ordered by most recently opened.
func (s *Store) ListProjects() ([]Project, error) {
	return s.ListProjectsFiltered("recent", "")
}

// ListProjectsFiltered returns tracked projects sorted by:
// "recent" (last opened), "alpha_asc" (A-Z), "alpha_desc" (Z-A),
// "added_desc" (newest added), or "added_asc" (oldest added), optionally filtered by search text.
func (s *Store) ListProjectsFiltered(sortBy, query string) ([]Project, error) {
	orderClause := "last_opened_at DESC"
	switch sortBy {
	case "alpha_asc":
		orderClause = "LOWER(COALESCE(NULLIF(title, ''), name)) ASC"
	case "alpha_desc":
		orderClause = "LOWER(COALESCE(NULLIF(title, ''), name)) DESC"
	case "added_desc":
		orderClause = "created_at DESC, id DESC"
	case "added_asc":
		orderClause = "created_at ASC, id ASC"
	}

	var rows *sql.Rows
	var err error
	q := "%" + query + "%"
	if query != "" {
		rows, err = s.db.Query(`
			SELECT id, name, path, title, author, publisher, isbn, epub_version,
			       form_factor, trim_width_in, trim_height_in, word_count,
			       estimated_pages, copyright_notes, status, last_opened_at, created_at
			FROM projects
			WHERE LOWER(name) LIKE LOWER(?)
			   OR LOWER(title) LIKE LOWER(?)
			   OR LOWER(author) LIKE LOWER(?)
			   OR LOWER(path) LIKE LOWER(?)
			ORDER BY `+orderClause, q, q, q, q)
	} else {
		rows, err = s.db.Query(`
			SELECT id, name, path, title, author, publisher, isbn, epub_version,
			       form_factor, trim_width_in, trim_height_in, word_count,
			       estimated_pages, copyright_notes, status, last_opened_at, created_at
			FROM projects ORDER BY ` + orderClause)
	}
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	out := make([]Project, 0)
	for rows.Next() {
		var p Project
		if err := rows.Scan(
			&p.ID, &p.Name, &p.Path, &p.Title, &p.Author, &p.Publisher, &p.ISBN, &p.EpubVersion,
			&p.FormFactor, &p.TrimWidthIn, &p.TrimHeightIn, &p.WordCount,
			&p.EstimatedPages, &p.CopyrightNotes, &p.Status, &p.LastOpenedAt, &p.CreatedAt,
		); err != nil {
			return nil, err
		}
		out = append(out, p)
	}
	return out, rows.Err()
}

// DeleteProject removes a project entry from the catalog (does not delete files on disk).
func (s *Store) DeleteProject(id int64) error {
	_, err := s.db.Exec(`DELETE FROM projects WHERE id = ?`, id)
	return err
}

// ListFontLicenses returns all tracked font licenses.
func (s *Store) ListFontLicenses() ([]FontLicense, error) {
	rows, err := s.db.Query(`
		SELECT id, family, weights, styles, license_type, ebook_allowed, print_allowed, web_allowed, licensed_users, notes, created_at
		FROM font_licenses ORDER BY family ASC
	`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	out := make([]FontLicense, 0)
	for rows.Next() {
		var f FontLicense
		var eb, pr, wb int
		if err := rows.Scan(&f.ID, &f.Family, &f.Weights, &f.Styles, &f.LicenseType, &eb, &pr, &wb, &f.LicensedUsers, &f.Notes, &f.CreatedAt); err != nil {
			return nil, err
		}
		f.EbookAllowed = eb != 0
		f.PrintAllowed = pr != 0
		f.WebAllowed = wb != 0
		out = append(out, f)
	}
	return out, rows.Err()
}

// AddFontLicense inserts a font license record.
func (s *Store) AddFontLicense(f FontLicense) (FontLicense, error) {
	now := time.Now().UTC().Format(time.RFC3339)
	res, err := s.db.Exec(`
		INSERT INTO font_licenses (family, weights, styles, license_type, ebook_allowed, print_allowed, web_allowed, licensed_users, notes, created_at)
		VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
	`, f.Family, f.Weights, f.Styles, f.LicenseType, boolToInt(f.EbookAllowed), boolToInt(f.PrintAllowed), boolToInt(f.WebAllowed), f.LicensedUsers, f.Notes, now)
	if err != nil {
		return f, err
	}
	f.ID, _ = res.LastInsertId()
	f.CreatedAt = now
	return f, nil
}

// DeleteFontLicense deletes a font license record by ID.
func (s *Store) DeleteFontLicense(id int64) error {
	_, err := s.db.Exec(`DELETE FROM font_licenses WHERE id = ?`, id)
	return err
}

// ListTasks returns tasks, optionally filtered by projectID (0 returns all).
func (s *Store) ListTasks(projectID int64) ([]Task, error) {
	var rows *sql.Rows
	var err error
	if projectID > 0 {
		rows, err = s.db.Query(`
			SELECT id, project_id, title, category, status, assignee, due_date, notes, created_at
			FROM tasks WHERE project_id = ? ORDER BY id DESC
		`, projectID)
	} else {
		rows, err = s.db.Query(`
			SELECT id, project_id, title, category, status, assignee, due_date, notes, created_at
			FROM tasks ORDER BY id DESC
		`)
	}
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	out := make([]Task, 0)
	for rows.Next() {
		var t Task
		if err := rows.Scan(&t.ID, &t.ProjectID, &t.Title, &t.Category, &t.Status, &t.Assignee, &t.DueDate, &t.Notes, &t.CreatedAt); err != nil {
			return nil, err
		}
		out = append(out, t)
	}
	return out, rows.Err()
}

// AddTask inserts a new publishing task.
func (s *Store) AddTask(t Task) (Task, error) {
	now := time.Now().UTC().Format(time.RFC3339)
	if t.Status == "" {
		t.Status = "todo"
	}
	if t.Category == "" {
		t.Category = "production"
	}
	res, err := s.db.Exec(`
		INSERT INTO tasks (project_id, title, category, status, assignee, due_date, notes, created_at)
		VALUES (?, ?, ?, ?, ?, ?, ?, ?)
	`, t.ProjectID, t.Title, t.Category, t.Status, t.Assignee, t.DueDate, t.Notes, now)
	if err != nil {
		return t, err
	}
	t.ID, _ = res.LastInsertId()
	t.CreatedAt = now
	return t, nil
}

// UpdateTaskStatus changes a task's status (todo, in_progress, done).
func (s *Store) UpdateTaskStatus(id int64, status string) error {
	_, err := s.db.Exec(`UPDATE tasks SET status = ? WHERE id = ?`, status, id)
	return err
}

// DeleteTask deletes a task by ID.
func (s *Store) DeleteTask(id int64) error {
	_, err := s.db.Exec(`DELETE FROM tasks WHERE id = ?`, id)
	return err
}

// RecordBuild stores an EPUB build result and ARC checksums in SQLite.
func (s *Store) RecordBuild(rec BuildRecord) (BuildRecord, error) {
	now := time.Now().UTC().Format(time.RFC3339)
	res, err := s.db.Exec(`
		INSERT INTO build_history (project_path, output_file, epub_version, size_bytes, md5, sha256, sha512, errors_count, warnings_count, created_at)
		VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
	`, rec.ProjectPath, rec.OutputFile, rec.EpubVersion, rec.SizeBytes, rec.MD5, rec.SHA256, rec.SHA512, rec.ErrorsCount, rec.WarningsCount, now)
	if err != nil {
		return rec, err
	}
	rec.ID, _ = res.LastInsertId()
	rec.CreatedAt = now
	return rec, nil
}

// ListBuilds returns recent build records for a project path (or all if empty).
func (s *Store) ListBuilds(projectPath string) ([]BuildRecord, error) {
	var rows *sql.Rows
	var err error
	if projectPath != "" {
		rows, err = s.db.Query(`
			SELECT id, project_path, output_file, epub_version, size_bytes, md5, sha256, sha512, errors_count, warnings_count, created_at
			FROM build_history WHERE project_path = ? ORDER BY id DESC LIMIT 25
		`, projectPath)
	} else {
		rows, err = s.db.Query(`
			SELECT id, project_path, output_file, epub_version, size_bytes, md5, sha256, sha512, errors_count, warnings_count, created_at
			FROM build_history ORDER BY id DESC LIMIT 25
		`)
	}
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	out := make([]BuildRecord, 0)
	for rows.Next() {
		var r BuildRecord
		if err := rows.Scan(&r.ID, &r.ProjectPath, &r.OutputFile, &r.EpubVersion, &r.SizeBytes, &r.MD5, &r.SHA256, &r.SHA512, &r.ErrorsCount, &r.WarningsCount, &r.CreatedAt); err != nil {
			return nil, err
		}
		out = append(out, r)
	}
	return out, rows.Err()
}

func boolToInt(b bool) int {
	if b {
		return 1
	}
	return 0
}

// --- Per-Project Annotations (Red, Yellow, Blue, Green) ---

func (s *Store) ListAnnotations(projectPath string) ([]Annotation, error) {
	rows, err := s.db.Query(`
		SELECT id, project_path, file_href, selected_text, note, color, resolved, created_at
		FROM annotations WHERE project_path = ? ORDER BY id DESC
	`, projectPath)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	out := make([]Annotation, 0)
	for rows.Next() {
		var a Annotation
		var res int
		if err := rows.Scan(&a.ID, &a.ProjectPath, &a.FileHref, &a.SelectedText, &a.Note, &a.Color, &res, &a.CreatedAt); err != nil {
			return nil, err
		}
		a.Resolved = res != 0
		out = append(out, a)
	}
	return out, rows.Err()
}

func (s *Store) AddAnnotation(a Annotation) (Annotation, error) {
	now := time.Now().UTC().Format(time.RFC3339)
	switch a.Color {
	case "red", "yellow", "blue", "green":
	default:
		a.Color = "yellow"
	}
	res, err := s.db.Exec(`
		INSERT INTO annotations (project_path, file_href, selected_text, note, color, resolved, created_at)
		VALUES (?, ?, ?, ?, ?, ?, ?)
	`, a.ProjectPath, a.FileHref, a.SelectedText, a.Note, a.Color, boolToInt(a.Resolved), now)
	if err != nil {
		return a, err
	}
	a.ID, _ = res.LastInsertId()
	a.CreatedAt = now
	return a, nil
}

func (s *Store) UpdateAnnotation(id int64, note, color string, resolved bool) error {
	switch color {
	case "red", "yellow", "blue", "green":
	default:
		color = "yellow"
	}
	_, err := s.db.Exec(`UPDATE annotations SET note = ?, color = ?, resolved = ? WHERE id = ?`, note, color, boolToInt(resolved), id)
	return err
}

func (s *Store) DeleteAnnotation(id int64) error {
	_, err := s.db.Exec(`DELETE FROM annotations WHERE id = ?`, id)
	return err
}

// --- Custom Dictionary Entries ---

func (s *Store) LookupCustomWord(word string) (DictionaryEntry, bool) {
	var e DictionaryEntry
	err := s.db.QueryRow(`SELECT word, part_of_speech, definition FROM custom_dictionary WHERE LOWER(word) = LOWER(?)`, word).
		Scan(&e.Word, &e.PartOfSpeech, &e.Definition)
	if err != nil {
		return e, false
	}
	e.Source = "custom"
	return e, true
}

func (s *Store) SaveCustomWord(word, pos, def string) error {
	now := time.Now().UTC().Format(time.RFC3339)
	if pos == "" {
		pos = "term"
	}
	_, err := s.db.Exec(`
		INSERT INTO custom_dictionary (word, part_of_speech, definition, updated_at)
		VALUES (LOWER(?), ?, ?, ?)
		ON CONFLICT(word) DO UPDATE SET part_of_speech = excluded.part_of_speech, definition = excluded.definition, updated_at = excluded.updated_at
	`, word, pos, def, now)
	return err
}

// --- Library (EPUB Library & PDF Collection) ---

func (s *Store) UpsertLibraryBook(b LibraryBook) (LibraryBook, error) {
	now := time.Now().UTC().Format(time.RFC3339)
	if b.MediaType == "" {
		if strings.EqualFold(filepath.Ext(b.FilePath), ".pdf") {
			b.MediaType = "pdf"
		} else {
			b.MediaType = "epub"
		}
	}
	if b.Shelf == "" {
		if b.MediaType == "pdf" {
			b.Shelf = "Reference"
		} else {
			b.Shelf = "Studio Builds"
		}
	}
	if b.Title == "" {
		b.Title = b.FileName
	}
	if b.AddedAt == "" {
		b.AddedAt = now
	}
	if b.DiagnosticsJSON == "" {
		b.DiagnosticsJSON = "[]"
	}
	_, err := s.db.Exec(`
		INSERT INTO library_books (
			media_type, file_path, file_name, title, author, publisher, isbn, language, subject, epub_version,
			description, shelf, cover_data_url, file_size, chapter_count, page_count, compiled_at,
			md5, sha256, sha512, errors_count, warnings_count, diagnostics_json, validated_at, added_at, last_read_at
		) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
		ON CONFLICT(file_path) DO UPDATE SET
			media_type = excluded.media_type,
			file_name = excluded.file_name,
			title = excluded.title,
			author = excluded.author,
			publisher = excluded.publisher,
			isbn = excluded.isbn,
			language = excluded.language,
			subject = excluded.subject,
			epub_version = excluded.epub_version,
			description = excluded.description,
			cover_data_url = CASE WHEN excluded.cover_data_url != '' THEN excluded.cover_data_url ELSE library_books.cover_data_url END,
			file_size = excluded.file_size,
			chapter_count = excluded.chapter_count,
			page_count = excluded.page_count,
			compiled_at = excluded.compiled_at,
			md5 = excluded.md5,
			sha256 = excluded.sha256,
			sha512 = excluded.sha512,
			errors_count = excluded.errors_count,
			warnings_count = excluded.warnings_count,
			diagnostics_json = excluded.diagnostics_json,
			validated_at = excluded.validated_at
	`, b.MediaType, b.FilePath, b.FileName, b.Title, b.Author, b.Publisher, b.ISBN, b.Language, b.Subject, b.EpubVersion,
		b.Description, b.Shelf, b.CoverDataURL, b.FileSize, b.ChapterCount, b.PageCount, b.CompiledAt,
		b.MD5, b.SHA256, b.SHA512, b.ErrorsCount, b.WarningsCount, b.DiagnosticsJSON, b.ValidatedAt, b.AddedAt, b.LastReadAt)
	if err != nil {
		return b, err
	}
	return s.GetLibraryBookByPath(b.FilePath)
}

func populateLibraryDerived(b *LibraryBook) {
	b.ParentFolder = filepath.Dir(b.FilePath)
	if b.HasCover {
		b.CoverURL = fmt.Sprintf("/library-cover/%d", b.ID)
	}
	if b.DuplicateCount <= 0 {
		b.DuplicateCount = 1
	}
}

func (s *Store) GetLibraryBookByPath(filePath string) (LibraryBook, error) {
	var b LibraryBook
	var hasCoverInt int
	err := s.db.QueryRow(`
		SELECT id, media_type, file_path, file_name, title, author, publisher, isbn, language, subject, epub_version,
		       description, shelf, CASE WHEN cover_data_url != '' THEN 1 ELSE 0 END, file_size, chapter_count, page_count, compiled_at,
		       md5, sha256, sha512, errors_count, warnings_count, diagnostics_json, validated_at, added_at, last_read_at
		FROM library_books WHERE file_path = ?
	`, filePath).Scan(
		&b.ID, &b.MediaType, &b.FilePath, &b.FileName, &b.Title, &b.Author, &b.Publisher, &b.ISBN, &b.Language, &b.Subject, &b.EpubVersion,
		&b.Description, &b.Shelf, &hasCoverInt, &b.FileSize, &b.ChapterCount, &b.PageCount, &b.CompiledAt,
		&b.MD5, &b.SHA256, &b.SHA512, &b.ErrorsCount, &b.WarningsCount, &b.DiagnosticsJSON, &b.ValidatedAt, &b.AddedAt, &b.LastReadAt,
	)
	if err == nil {
		b.HasCover = hasCoverInt != 0
		populateLibraryDerived(&b)
	}
	return b, err
}

func (s *Store) GetLibraryBookByID(id int64) (LibraryBook, error) {
	var b LibraryBook
	var hasCoverInt int
	err := s.db.QueryRow(`
		SELECT id, media_type, file_path, file_name, title, author, publisher, isbn, language, subject, epub_version,
		       description, shelf, CASE WHEN cover_data_url != '' THEN 1 ELSE 0 END, file_size, chapter_count, page_count, compiled_at,
		       md5, sha256, sha512, errors_count, warnings_count, diagnostics_json, validated_at, added_at, last_read_at
		FROM library_books WHERE id = ?
	`, id).Scan(
		&b.ID, &b.MediaType, &b.FilePath, &b.FileName, &b.Title, &b.Author, &b.Publisher, &b.ISBN, &b.Language, &b.Subject, &b.EpubVersion,
		&b.Description, &b.Shelf, &hasCoverInt, &b.FileSize, &b.ChapterCount, &b.PageCount, &b.CompiledAt,
		&b.MD5, &b.SHA256, &b.SHA512, &b.ErrorsCount, &b.WarningsCount, &b.DiagnosticsJSON, &b.ValidatedAt, &b.AddedAt, &b.LastReadAt,
	)
	if err == nil {
		b.HasCover = hasCoverInt != 0
		populateLibraryDerived(&b)
	}
	return b, err
}

// GetLibraryBookCover returns the stored data URL cover image for a single library book.
func (s *Store) GetLibraryBookCover(id int64) (string, error) {
	var dataURL string
	err := s.db.QueryRow(`SELECT cover_data_url FROM library_books WHERE id = ?`, id).Scan(&dataURL)
	return dataURL, err
}

// UpdateLibraryBookCover persists a generated cover thumbnail (e.g. rendered PDF page 1) for a book.
func (s *Store) UpdateLibraryBookCover(id int64, coverDataURL string) error {
	_, err := s.db.Exec(`UPDATE library_books SET cover_data_url = ? WHERE id = ?`, coverDataURL, id)
	return err
}

// GetLibrarySummary returns fast counts and sorted distinct parent folders for EPUBs and PDFs.
func (s *Store) GetLibrarySummary() (LibrarySummary, error) {
	sum := LibrarySummary{
		EPUBFolders: []string{},
		PDFFolders:  []string{},
	}
	rows, err := s.db.Query(`SELECT media_type, file_path FROM library_books`)
	if err != nil {
		return sum, err
	}
	defer rows.Close()

	epubDirs := make(map[string]struct{})
	pdfDirs := make(map[string]struct{})
	for rows.Next() {
		var mt, fp string
		if err := rows.Scan(&mt, &fp); err != nil {
			return sum, err
		}
		dir := filepath.Dir(fp)
		if mt == "pdf" {
			sum.PDFCount++
			if dir != "" && dir != "." {
				pdfDirs[dir] = struct{}{}
			}
		} else {
			sum.EPUBCount++
			if dir != "" && dir != "." {
				epubDirs[dir] = struct{}{}
			}
		}
	}
	if err := rows.Err(); err != nil {
		return sum, err
	}
	for d := range epubDirs {
		sum.EPUBFolders = append(sum.EPUBFolders, d)
	}
	for d := range pdfDirs {
		sum.PDFFolders = append(sum.PDFFolders, d)
	}
	sort.Slice(sum.EPUBFolders, func(i, j int) bool {
		return strings.ToLower(sum.EPUBFolders[i]) < strings.ToLower(sum.EPUBFolders[j])
	})
	sort.Slice(sum.PDFFolders, func(i, j int) bool {
		return strings.ToLower(sum.PDFFolders[i]) < strings.ToLower(sum.PDFFolders[j])
	})
	return sum, nil
}

func (s *Store) ListLibraryBooks(mediaType, sortBy, shelf, folder, searchField, query string, dedupe bool) ([]LibraryBook, error) {
	orderClause := "added_at DESC, id DESC"
	switch sortBy {
	case "title_asc":
		orderClause = "LOWER(title) ASC"
	case "title_desc":
		orderClause = "LOWER(title) DESC"
	case "author_asc":
		orderClause = "CASE WHEN TRIM(author) = '' THEN 1 ELSE 0 END, LOWER(author) ASC, LOWER(title) ASC"
	case "publisher_asc":
		orderClause = "CASE WHEN TRIM(publisher) = '' THEN 1 ELSE 0 END, LOWER(publisher) ASC, LOWER(title) ASC"
	case "language_asc":
		orderClause = "CASE WHEN TRIM(language) = '' THEN 1 ELSE 0 END, LOWER(language) ASC, LOWER(title) ASC"
	case "subject_asc":
		orderClause = "CASE WHEN TRIM(subject) = '' THEN 1 ELSE 0 END, LOWER(subject) ASC, LOWER(title) ASC"
	case "folder_asc":
		orderClause = "LOWER(file_path) ASC, LOWER(title) ASC"
	case "compiled_desc":
		orderClause = "compiled_at DESC, id DESC"
	case "size_desc":
		orderClause = "file_size DESC"
	case "recent_read":
		orderClause = "last_read_at DESC, added_at DESC"
	case "errors_desc":
		orderClause = "errors_count DESC, warnings_count DESC, LOWER(title) ASC"
	}

	whereParts := make([]string, 0, 4)
	args := make([]any, 0, 12)
	if mediaType == "epub" || mediaType == "pdf" {
		whereParts = append(whereParts, "media_type = ?")
		args = append(args, mediaType)
	}
	if shelf != "" && shelf != "All Books" && shelf != "All PDFs" {
		whereParts = append(whereParts, "shelf = ?")
		args = append(args, shelf)
	}
	trimmedQuery := strings.TrimSpace(query)
	if trimmedQuery != "" {
		q := "%" + trimmedQuery + "%"
		switch searchField {
		case "title":
			whereParts = append(whereParts, `LOWER(title) LIKE LOWER(?)`)
			args = append(args, q)
		case "author":
			whereParts = append(whereParts, `LOWER(author) LIKE LOWER(?)`)
			args = append(args, q)
		case "publisher":
			whereParts = append(whereParts, `LOWER(publisher) LIKE LOWER(?)`)
			args = append(args, q)
		case "subject":
			whereParts = append(whereParts, `LOWER(subject) LIKE LOWER(?)`)
			args = append(args, q)
		case "language":
			whereParts = append(whereParts, `LOWER(language) LIKE LOWER(?)`)
			args = append(args, q)
		case "folder":
			whereParts = append(whereParts, `(LOWER(file_path) LIKE LOWER(?) OR LOWER(file_name) LIKE LOWER(?))`)
			args = append(args, q, q)
		case "checksum":
			whereParts = append(whereParts, `(LOWER(md5) LIKE LOWER(?) OR LOWER(sha256) LIKE LOWER(?) OR LOWER(sha512) LIKE LOWER(?))`)
			args = append(args, q, q, q)
		default:
			whereParts = append(whereParts, `(LOWER(title) LIKE LOWER(?) OR LOWER(author) LIKE LOWER(?) OR LOWER(publisher) LIKE LOWER(?) OR LOWER(subject) LIKE LOWER(?) OR LOWER(language) LIKE LOWER(?) OR LOWER(isbn) LIKE LOWER(?) OR LOWER(file_name) LIKE LOWER(?) OR LOWER(file_path) LIKE LOWER(?) OR LOWER(md5) LIKE LOWER(?) OR LOWER(sha256) LIKE LOWER(?))`)
			args = append(args, q, q, q, q, q, q, q, q, q, q)
		}
	}
	whereSQL := ""
	if len(whereParts) > 0 {
		whereSQL = " WHERE " + strings.Join(whereParts, " AND ")
	}

	rows, err := s.db.Query(`
		SELECT id, media_type, file_path, file_name, title, author, publisher, isbn, language, subject, epub_version,
		       description, shelf, CASE WHEN cover_data_url != '' THEN 1 ELSE 0 END, file_size, chapter_count, page_count, compiled_at,
		       md5, sha256, sha512, errors_count, warnings_count, diagnostics_json, validated_at, added_at, last_read_at
		FROM library_books`+whereSQL+` ORDER BY `+orderClause, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	wantFolder := strings.TrimSpace(folder)
	if wantFolder == "All Folders" {
		wantFolder = ""
	}

	out := make([]LibraryBook, 0)
	dedupeIndex := make(map[string]int)

	for rows.Next() {
		var b LibraryBook
		var hasCoverInt int
		if err := rows.Scan(
			&b.ID, &b.MediaType, &b.FilePath, &b.FileName, &b.Title, &b.Author, &b.Publisher, &b.ISBN, &b.Language, &b.Subject, &b.EpubVersion,
			&b.Description, &b.Shelf, &hasCoverInt, &b.FileSize, &b.ChapterCount, &b.PageCount, &b.CompiledAt,
			&b.MD5, &b.SHA256, &b.SHA512, &b.ErrorsCount, &b.WarningsCount, &b.DiagnosticsJSON, &b.ValidatedAt, &b.AddedAt, &b.LastReadAt,
		); err != nil {
			return nil, err
		}
		b.HasCover = hasCoverInt != 0
		populateLibraryDerived(&b)

		if wantFolder != "" && !strings.EqualFold(b.ParentFolder, wantFolder) {
			continue
		}

		if dedupe {
			key := ""
			if b.SHA256 != "" {
				key = "sha256:" + strings.ToLower(b.SHA256)
			} else {
				key = fmt.Sprintf("name:%s|%d", strings.ToLower(b.FileName), b.FileSize)
			}
			if idx, exists := dedupeIndex[key]; exists {
				out[idx].DuplicateCount++
				out[idx].DuplicatePaths = append(out[idx].DuplicatePaths, b.FilePath)
				if !out[idx].HasCover && b.HasCover {
					out[idx].HasCover = true
					out[idx].CoverURL = b.CoverURL
				}
				continue
			}
			dedupeIndex[key] = len(out)
		}

		out = append(out, b)
	}
	return out, rows.Err()
}

func (s *Store) UpdateLibraryBookValidation(filePath string, errorsCount, warningsCount int, diagnosticsJSON string) error {
	now := time.Now().UTC().Format(time.RFC3339)
	if diagnosticsJSON == "" {
		diagnosticsJSON = "[]"
	}
	_, err := s.db.Exec(`
		UPDATE library_books
		SET errors_count = ?, warnings_count = ?, diagnostics_json = ?, validated_at = ?
		WHERE file_path = ?
	`, errorsCount, warningsCount, diagnosticsJSON, now, filePath)
	return err
}

func (s *Store) UpdateLibraryBookShelf(id int64, shelf string) error {
	_, err := s.db.Exec(`UPDATE library_books SET shelf = ? WHERE id = ?`, shelf, id)
	return err
}

func (s *Store) TouchLibraryBookRead(filePath string) error {
	now := time.Now().UTC().Format(time.RFC3339)
	_, err := s.db.Exec(`UPDATE library_books SET last_read_at = ? WHERE file_path = ?`, now, filePath)
	return err
}

func (s *Store) DeleteLibraryBook(id int64) error {
	_, err := s.db.Exec(`DELETE FROM library_books WHERE id = ?`, id)
	return err
}
