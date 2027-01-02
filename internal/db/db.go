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
	ExistsOnDisk   bool   `json:"existsOnDisk"`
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

// Annotation represents a coloured highlight & revision note saved per book/project in SQLite.
// Annotations are preserved across file moves, renames, and duplicate copies via file path,
// filename, and SHA-256 / MD5 content checksums.
type Annotation struct {
	ID           int64  `json:"id"`
	ProjectPath  string `json:"projectPath"`
	FileName     string `json:"fileName"`
	FileSHA256   string `json:"fileSha256"`
	FileMD5      string `json:"fileMd5"`
	FileHref     string `json:"fileHref"`
	SelectedText string `json:"selectedText"`
	Note         string `json:"note"`
	Color        string `json:"color"` // red, yellow, blue, green
	Resolved     bool   `json:"resolved"`
	CreatedAt    string `json:"createdAt"`
}

// DictionaryEntry represents a user-defined or studio glossary word definition.
type DictionaryEntry struct {
	Word              string `json:"word"`
	PartOfSpeech      string `json:"partOfSpeech"`
	Definition        string `json:"definition"`
	Synonyms          string `json:"synonyms,omitempty"`
	Antonyms          string `json:"antonyms,omitempty"`
	Source            string `json:"source"` // built-in or custom
	UnuaLibro         bool   `json:"unuaLibro"`
	UniversalaVortaro bool   `json:"universalaVortaro"`
	Category          string `json:"category,omitempty"`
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
	DeweyDecimal    string   `json:"deweyDecimal"`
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

// RegexCatalogItem is a saved Go RE2 regex pattern stored in SQLite for reuse across books.
type RegexCatalogItem struct {
	ID          int64  `json:"id"`
	Name        string `json:"name"`
	Category    string `json:"category"` // Typography, XHTML Cleanup, Motley Style, Custom
	Pattern     string `json:"pattern"`
	Replacement string `json:"replacement"`
	FlagsJSON   string `json:"flagsJson"`
	Notes       string `json:"notes"`
	CreatedAt   string `json:"createdAt"`
}

// StudioNote is a universal OneNote-style note stored in SQLite (Notebook -> Section -> Page),
// with optional file identity links preserved across filepaths, filenames, and SHA-256 / MD5 checksums.
type StudioNote struct {
	ID             int64  `json:"id"`
	Notebook       string `json:"notebook"`
	Section        string `json:"section"`
	Title          string `json:"title"`
	Content        string `json:"content"`
	Tags           string `json:"tags"`
	Pinned         bool   `json:"pinned"`
	LinkedPath     string `json:"linkedPath"`
	LinkedFileName string `json:"linkedFileName"`
	LinkedSHA256   string `json:"linkedSha256"`
	LinkedMD5      string `json:"linkedMd5"`
	UpdatedAt      string `json:"updatedAt"`
	CreatedAt      string `json:"createdAt"`
}

// CRMLead tracks 1-Page Marketing Plan leads, prospects, customers, niche & store links.
type CRMLead struct {
	ID         int64  `json:"id"`
	Name       string `json:"name"`
	Stage      string `json:"stage"` // lead, prospect, customer, partner
	Niche      string `json:"niche"`
	Email      string `json:"email"`
	BookLinks  string `json:"bookLinks"` // Amazon, Audible, Apple Books URLs
	PlanNotes  string `json:"planNotes"` // 1-Page Marketing Plan / 90-Day Business Builder notes
	CreatedAt  string `json:"createdAt"`
}

// CRMService represents an ITILv5 Service & Request Catalog offering with SLA/OLA targets.
type CRMService struct {
	ID          int64  `json:"id"`
	Name        string `json:"name"`
	CatalogType string `json:"catalogType"` // Service Catalog, Request Catalog
	Category    string `json:"category"`    // E-Book Production, Typesetting, Cover Design, Distribution, Proofing
	SLA         string `json:"sla"`
	OLA         string `json:"ola"`
	PriceGuide  string `json:"priceGuide"`
	Description string `json:"description"`
	CreatedAt   string `json:"createdAt"`
}

// CRMComplianceItem tracks Cyber Essentials, ISO 9001, Hospitality Mindset & Operational Excellence readiness.
type CRMComplianceItem struct {
	ID        int64  `json:"id"`
	Framework string `json:"framework"` // Cyber Essentials, ISO 9001, ITILv5, Hospitality Mindset, Operational Excellence
	Control   string `json:"control"`
	Status    string `json:"status"` // planned, in_progress, compliant
	Owner     string `json:"owner"`
	Notes     string `json:"notes"`
	UpdatedAt string `json:"updatedAt"`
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
	synonyms TEXT NOT NULL DEFAULT '',
	antonyms TEXT NOT NULL DEFAULT '',
	updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS user_custom_dictionary (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	word TEXT NOT NULL UNIQUE,
	display_word TEXT NOT NULL DEFAULT '',
	part_of_speech TEXT NOT NULL DEFAULT 'n.',
	language TEXT NOT NULL DEFAULT 'en',
	definition TEXT NOT NULL DEFAULT '',
	synonyms TEXT NOT NULL DEFAULT '',
	antonyms TEXT NOT NULL DEFAULT '',
	notes TEXT NOT NULL DEFAULT '',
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

CREATE TABLE IF NOT EXISTS regex_catalog (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	name TEXT NOT NULL,
	category TEXT NOT NULL DEFAULT 'Custom',
	pattern TEXT NOT NULL,
	replacement TEXT NOT NULL DEFAULT '',
	flags_json TEXT NOT NULL DEFAULT '{}',
	notes TEXT NOT NULL DEFAULT '',
	created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS studio_notes (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	notebook TEXT NOT NULL DEFAULT 'General',
	section TEXT NOT NULL DEFAULT 'Quick Notes',
	title TEXT NOT NULL DEFAULT 'Untitled Note',
	content TEXT NOT NULL DEFAULT '',
	tags TEXT NOT NULL DEFAULT '',
	pinned INTEGER NOT NULL DEFAULT 0,
	updated_at TEXT NOT NULL,
	created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS crm_leads (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	name TEXT NOT NULL,
	stage TEXT NOT NULL DEFAULT 'lead',
	niche TEXT NOT NULL DEFAULT '',
	email TEXT NOT NULL DEFAULT '',
	book_links TEXT NOT NULL DEFAULT '',
	plan_notes TEXT NOT NULL DEFAULT '',
	created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS crm_services (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	name TEXT NOT NULL,
	catalog_type TEXT NOT NULL DEFAULT 'Service Catalog',
	category TEXT NOT NULL DEFAULT 'E-Book Production',
	sla TEXT NOT NULL DEFAULT '5 business days',
	ola TEXT NOT NULL DEFAULT '2 business days',
	price_guide TEXT NOT NULL DEFAULT '',
	description TEXT NOT NULL DEFAULT '',
	created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS crm_compliance (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	framework TEXT NOT NULL,
	control TEXT NOT NULL,
	status TEXT NOT NULL DEFAULT 'planned',
	owner TEXT NOT NULL DEFAULT '',
	notes TEXT NOT NULL DEFAULT '',
	updated_at TEXT NOT NULL
);
`
	if _, err := s.db.Exec(schema); err != nil {
		return err
	}

	// Idempotent column upgrades for existing library_books and annotations tables
	for _, alter := range []string{
		`ALTER TABLE library_books ADD COLUMN media_type TEXT NOT NULL DEFAULT 'epub'`,
		`ALTER TABLE library_books ADD COLUMN subject TEXT NOT NULL DEFAULT ''`,
		`ALTER TABLE library_books ADD COLUMN dewey_decimal TEXT NOT NULL DEFAULT ''`,
		`ALTER TABLE library_books ADD COLUMN page_count INTEGER NOT NULL DEFAULT 0`,
		`ALTER TABLE library_books ADD COLUMN errors_count INTEGER NOT NULL DEFAULT 0`,
		`ALTER TABLE library_books ADD COLUMN warnings_count INTEGER NOT NULL DEFAULT 0`,
		`ALTER TABLE library_books ADD COLUMN diagnostics_json TEXT NOT NULL DEFAULT '[]'`,
		`ALTER TABLE library_books ADD COLUMN validated_at TEXT NOT NULL DEFAULT ''`,
		`ALTER TABLE annotations ADD COLUMN file_name TEXT NOT NULL DEFAULT ''`,
		`ALTER TABLE annotations ADD COLUMN file_sha256 TEXT NOT NULL DEFAULT ''`,
		`ALTER TABLE annotations ADD COLUMN file_md5 TEXT NOT NULL DEFAULT ''`,
		`ALTER TABLE studio_notes ADD COLUMN linked_path TEXT NOT NULL DEFAULT ''`,
		`ALTER TABLE studio_notes ADD COLUMN linked_file_name TEXT NOT NULL DEFAULT ''`,
		`ALTER TABLE studio_notes ADD COLUMN linked_sha256 TEXT NOT NULL DEFAULT ''`,
		`ALTER TABLE studio_notes ADD COLUMN linked_md5 TEXT NOT NULL DEFAULT ''`,
	} {
		_, _ = s.db.Exec(alter)
	}

	// Backfill file_name on any legacy annotations rows so notes survive folder moves immediately
	if legacyRows, err := s.db.Query(`SELECT id, project_path FROM annotations WHERE file_name = '' AND project_path != ''`); err == nil {
		type pair struct {
			id   int64
			name string
		}
		var updates []pair
		for legacyRows.Next() {
			var id int64
			var pp string
			if legacyRows.Scan(&id, &pp) == nil && pp != "" {
				updates = append(updates, pair{id: id, name: filepath.Base(pp)})
			}
		}
		_ = legacyRows.Close()
		for _, u := range updates {
			_, _ = s.db.Exec(`UPDATE annotations SET file_name = ? WHERE id = ?`, u.name, u.id)
		}
	}

	// Indexes for fast filtering, sorting, deduplication, and cross-path note preservation
	for _, idx := range []string{
		`CREATE INDEX IF NOT EXISTS idx_lib_media_shelf ON library_books(media_type, shelf)`,
		`CREATE INDEX IF NOT EXISTS idx_lib_sha256 ON library_books(sha256)`,
		`CREATE INDEX IF NOT EXISTS idx_lib_title ON library_books(title)`,
		`CREATE INDEX IF NOT EXISTS idx_ann_path ON annotations(project_path)`,
		`CREATE INDEX IF NOT EXISTS idx_ann_filename ON annotations(file_name)`,
		`CREATE INDEX IF NOT EXISTS idx_ann_sha256 ON annotations(file_sha256)`,
		`CREATE INDEX IF NOT EXISTS idx_ann_md5 ON annotations(file_md5)`,
		`CREATE INDEX IF NOT EXISTS idx_notes_sha256 ON studio_notes(linked_sha256)`,
		`CREATE INDEX IF NOT EXISTS idx_notes_filename ON studio_notes(linked_file_name)`,
	} {
		_, _ = s.db.Exec(idx)
	}

	// Dedicated SQLite lexicons for Koine Greek (NT/LXX + Bible verse cross-refs), Coptic Greek, and Project-Scoped Dictionaries.
	if err := s.migrateKoineAndCoptic(); err != nil {
		return err
	}
	if err := s.migrateFileHistory(); err != nil {
		return err
	}
	if err := s.migrateProjectDictionary(); err != nil {
		return err
	}
	if err := s.migrateVCSTLSPins(); err != nil {
		return err
	}
	if err := s.migrateEsperantoVortaro(); err != nil {
		return err
	}
	if err := s.migrateProjectTranslations(); err != nil {
		return err
	}
	if err := s.migratePageTemplates(); err != nil {
		return err
	}
	if err := s.migrateSigilStore(); err != nil {
		return err
	}
	if err := s.migrateWritingGoals(); err != nil {
		return err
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
		"editorLineHeight":       "1.55",
		"editorLigatures":        "on",
		"editorWordWrap":         "off",
		"editorIndentStyle":      "tabs",
		"editorIndentSize":       "4",
		"editorRenderWhitespace": "on",
		"previewFontFamily": "serif",
		"previewSerifFont":  "Source Serif 4",
		"defaultFormFactor": "paperback",
		"defaultTrimWidth":  "5.0",
		"defaultTrimHeight": "8.0",
		"dictionaryOverlay": "on",
		"footnoteOverlays":  "on",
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
			{Family: "Literata", Weights: "200–900 (Variable)", Styles: "Roman, Italic", LicenseType: "SIL OFL 1.1", EbookAllowed: true, PrintAllowed: true, WebAllowed: true, LicensedUsers: 0, Notes: "Designed for long-form digital reading (Google Play Books)"},
			{Family: "Charis SIL", Weights: "400, 700", Styles: "Regular, Italic, Bold, Bold Italic", LicenseType: "SIL OFL 1.1", EbookAllowed: true, PrintAllowed: true, WebAllowed: true, LicensedUsers: 0, Notes: "SIL International's Unicode expansion of Matthew Carter's Bitstream Charter — bundled in Studio (v7.0)"},
			{Family: "Source Serif 4", Weights: "200–900", Styles: "Roman, Italic", LicenseType: "SIL OFL 1.1", EbookAllowed: true, PrintAllowed: true, WebAllowed: true, LicensedUsers: 0, Notes: "Adobe open-source book serif"},
		}
		for _, f := range seedFonts {
			_, _ = s.AddFontLicense(f)
		}
	}

	seedRegex := []RegexCatalogItem{
		{Name: "Motley 2-Tab Paragraph Indent", Category: "Motley Style", Pattern: `^<p>`, Replacement: `\t\t<p>`, FlagsJSON: `{"caseSensitive":true,"multiline":true}`, Notes: "Indents continuation <p> tags with two tabs."},
		{Name: "Wrap Bare Capitalised Lines in Indented <p>", Category: "Motley Style", Pattern: `^([A-Z])(.+?)$`, Replacement: `\t\t<p>$1$2</p>`, FlagsJSON: `{"caseSensitive":true,"multiline":true}`, Notes: "Wraps bare capitalised prose lines in double-tab <p>...</p> tags."},
		{Name: "Join Hyphenated Line Breaks", Category: "OCR Line-Break Joining", Pattern: `(\w+)-\r?\n([a-z])`, Replacement: `$1$2`, FlagsJSON: `{"caseSensitive":true,"multiline":true}`, Notes: "Rejoins hyphenated words wrapped onto a lowercase continuation line."},
		{Name: "Join Capitalised Hyphen-End Line", Category: "OCR Line-Break Joining", Pattern: `^([A-Z])(.+?)(\w+)-\r?\n`, Replacement: `$1$2$3`, FlagsJSON: `{"caseSensitive":true,"multiline":true}`, Notes: "Joins a capitalised line ending in a hyphen directly onto the next line."},
		{Name: "Join Broken Line Into Lowercase Continuation", Category: "OCR Line-Break Joining", Pattern: `^(\w+)(.+?)\r?\n^([a-z])(.+?)`, Replacement: `$1$2 $3$4`, FlagsJSON: `{"caseSensitive":true,"multiline":true}`, Notes: "Rejoins sentences split across a newline into a lowercase continuation."},
		{Name: "Join Line Broken After Comma", Category: "OCR Line-Break Joining", Pattern: `^(\w+)(.+?)([a-z]),\r?\n^([a-z])`, Replacement: `$1$2$3, $4`, FlagsJSON: `{"caseSensitive":true,"multiline":true}`, Notes: "Rejoins clauses broken across a line right after a comma."},
		{Name: "Join Wrapped Words Across Newline", Category: "OCR Line-Break Joining", Pattern: `(\w+[a-z])\r?\n([a-z]\w+)`, Replacement: `$1 $2`, FlagsJSON: `{"caseSensitive":true,"multiline":true}`, Notes: "Joins two wrapped words separated by a hard line break."},
		{Name: "Join Wrapped Words After Comma", Category: "OCR Line-Break Joining", Pattern: `(\w+[a-z]),\r?\n([a-z]\w+)`, Replacement: `$1, $2`, FlagsJSON: `{"caseSensitive":true,"multiline":true}`, Notes: "Joins comma-separated words across a hard line break."},
		{Name: "Join Hyphenated Compound Wrap With Space", Category: "OCR Line-Break Joining", Pattern: `(\w+[a-z])-\r?\n([a-z]\w+)`, Replacement: `$1 $2`, FlagsJSON: `{"caseSensitive":true,"multiline":true}`, Notes: "Replaces a line-wrapped hyphen between words with a space."},
		{Name: "Join Tab-Indented Continuation (Word)", Category: "OCR Line-Break Joining", Pattern: `(\w+)\r?\n\t\t([a-z])`, Replacement: `$1 $2`, FlagsJSON: `{"caseSensitive":true,"multiline":true}`, Notes: "Merges a double-tab-indented lowercase continuation line onto the previous word."},
		{Name: "Join Tab-Indented Continuation (Letter)", Category: "OCR Line-Break Joining", Pattern: `([a-z])\r?\n\t\t([a-z])`, Replacement: `$1 $2`, FlagsJSON: `{"caseSensitive":true,"multiline":true}`, Notes: "Merges a double-tab-indented lowercase continuation line onto the previous letter."},
		{Name: "Fix Missing Space After Comma (Indented)", Category: "OCR Line-Break Joining", Pattern: `\t\t([A-Z])(.+?),([a-z])(.+?)$`, Replacement: `\t\t$1$2, $3$4`, FlagsJSON: `{"caseSensitive":true,"multiline":true}`, Notes: "Inserts missing space after comma in double-tab-indented lines."},
		{Name: "Opening Quote After Period (. \")", Category: "Dialogue & Quotes", Pattern: `\. "`, Replacement: `. “`, FlagsJSON: `{"caseSensitive":true,"multiline":true}`, Notes: "Curls opening dialogue quote after a full stop."},
		{Name: "Opening Quote After Comma (, \")", Category: "Dialogue & Quotes", Pattern: `, "`, Replacement: `, “`, FlagsJSON: `{"caseSensitive":true,"multiline":true}`, Notes: "Curls opening dialogue quote after a comma."},
		{Name: "Opening Quote Inside <p>", Category: "Dialogue & Quotes", Pattern: `<p>"`, Replacement: `<p>“`, FlagsJSON: `{"caseSensitive":true,"multiline":true}`, Notes: "Curls opening dialogue quote immediately after <p>."},
		{Name: "Closing Quote Before </p>", Category: "Dialogue & Quotes", Pattern: `"</p>`, Replacement: `”</p>`, FlagsJSON: `{"caseSensitive":true,"multiline":true}`, Notes: "Curls closing dialogue quote immediately before </p>."},
		{Name: "Closing Quote Before Attribution Pronoun", Category: "Dialogue & Quotes", Pattern: `" (I|he|she|it|they)\b`, Replacement: `” $1`, FlagsJSON: `{"caseSensitive":true,"multiline":true}`, Notes: "Curls closing quote before dialogue attribution pronouns (I/he/she/it/they)."},
		{Name: "Sync Backmatter Reference IDs (ref-N ↔ cit-N)", Category: "Cross-Reference Sync", Pattern: `<a id="ref-\d+" href="#cit-\d+">(\d+)\.</a>`, Replacement: `<a id="ref-$1" href="#cit-$1">$1.</a>`, FlagsJSON: `{"caseSensitive":true,"multiline":true}`, Notes: "Re-syncs ref-N and #cit-N attributes from the visible reference number."},
		{Name: "Sync Superscript Citation IDs (cit-N ↔ ref-N)", Category: "Cross-Reference Sync", Pattern: `<a id="cit-\d+" href="#ref-\d+"><sup>(\d+)</sup></a>`, Replacement: `<a id="cit-$1" href="#ref-$1"><sup>$1</sup></a>`, FlagsJSON: `{"caseSensitive":true,"multiline":true}`, Notes: "Re-syncs cit-N and #ref-N attributes from the visible superscript number."},
		{Name: "Sync Figure Caption & List of Illustrations IDs", Category: "Cross-Reference Sync", Pattern: `<p class="caption"><a id="fig-\d+" href="listofillustrations\.xhtml#fig-\d+">Figure (\d+):</a>`, Replacement: `<p class="caption"><a id="fig-$1" href="listofillustrations.xhtml#fig-$1">Figure $1:</a>`, FlagsJSON: `{"caseSensitive":true,"multiline":true}`, Notes: "Re-syncs fig-N anchor IDs and listofillustrations.xhtml links from Figure N:."},
		{Name: "Convert <b> to <strong>", Category: "XHTML Cleanup", Pattern: `<b>(.*?)</b>`, Replacement: `<strong>$1</strong>`, FlagsJSON: `{"caseSensitive":false,"dotAll":true}`, Notes: "Upgrades legacy bold tags to EPUB 3 semantic <strong>."},
		{Name: "Convert <i> to <em>", Category: "XHTML Cleanup", Pattern: `<i>(.*?)</i>`, Replacement: `<em>$1</em>`, FlagsJSON: `{"caseSensitive":false,"dotAll":true}`, Notes: "Upgrades legacy italic tags to EPUB 3 semantic <em>."},
		{Name: "Three Dots to Ellipsis", Category: "Typography", Pattern: `\.\.\.`, Replacement: `…`, FlagsJSON: `{"caseSensitive":true,"multiline":true}`, Notes: "Replaces ASCII triple-dots with proper Unicode horizontal ellipsis."},
		{Name: "Double Hyphen to Em Dash", Category: "Typography", Pattern: `\s*--\s*`, Replacement: `—`, FlagsJSON: `{"caseSensitive":true,"multiline":true}`, Notes: "Converts ASCII double hyphens to tight em dashes."},
		{Name: "Strip Empty Paragraphs", Category: "XHTML Cleanup", Pattern: `^\s*<p[^>]*>\s*(?:&nbsp;|\x{00A0})?\s*</p>\s*\n?`, Replacement: ``, FlagsJSON: `{"caseSensitive":false,"multiline":true}`, Notes: "Removes blank spacer paragraphs exported from Word."},
	}
	for _, r := range seedRegex {
		var exists int
		if err := s.db.QueryRow(`SELECT COUNT(*) FROM regex_catalog WHERE name = ?`, r.Name).Scan(&exists); err == nil && exists == 0 {
			_, _ = s.SaveRegexCatalogItem(r)
		}
	}

	var noteCount int
	if err := s.db.QueryRow(`SELECT COUNT(*) FROM studio_notes`).Scan(&noteCount); err == nil && noteCount == 0 {
		_, _ = s.SaveNote(StudioNote{
			Notebook: "Publishing Studio",
			Section:  "Style Guide",
			Title:    "Motley Press House Style Notes",
			Content:  "# House Style Checklist\n\n- Use proper curly quotation marks (`“ ”`, `‘ ’`) and typographic primes (`5′7″`).\n- Replace triple dots (`...`) with the Unicode ellipsis (`…`).\n- Italicise foreign loanwords with `<em xml:lang=\"fr\">…</em>`.\n- Default print trim size: **5×8 inches** paperback (~250 words/page).\n",
			Tags:     "style, epub, typography",
			Pinned:   true,
		})
	}

	var svcCount int
	if err := s.db.QueryRow(`SELECT COUNT(*) FROM crm_services`).Scan(&svcCount); err == nil && svcCount == 0 {
		seedServices := []CRMService{
			{Name: "EPUB 3.3 Handcrafted Production", CatalogType: "Service Catalog", Category: "E-Book Production", SLA: "5 business days", OLA: "2 business days (XHTML/CSS QA)", PriceGuide: "From £249 / 50k words", Description: "Standards-compliant reflowable EPUB 3.3 with embedded SIL OFL fonts, accessibility semantics, and ARC checksums."},
			{Name: "5×8\" Trade Paperback Typesetting", CatalogType: "Service Catalog", Category: "Typesetting", SLA: "7 business days", OLA: "3 business days (proof galley)", PriceGuide: "From £299", Description: "Print-ready interior PDF/X with custom drop caps, widows/orphans control, and KDP/IngramSpark trim validation."},
			{Name: "ONIX 3.0 Metadata & ISBN Filing", CatalogType: "Request Catalog", Category: "Distribution", SLA: "2 business days", OLA: "24 hours", PriceGuide: "£49 per title", Description: "ONIX for Books 3.0 XML generation, BISAC/THEMA classification, and territory rights setup."},
			{Name: "OCR & Heritage Book Restoration", CatalogType: "Request Catalog", Category: "Proofing", SLA: "10 business days", OLA: "4 business days (scan & proof)", PriceGuide: "£1.50 / page", Description: "300 DPI flatbed/OpticBook acquisition, Tesseract OCR, and human proofreading into clean EPUB 3."},
		}
		for _, sv := range seedServices {
			_, _ = s.SaveCRMService(sv)
		}
	}

	var compCount int
	if err := s.db.QueryRow(`SELECT COUNT(*) FROM crm_compliance`).Scan(&compCount); err == nil && compCount == 0 {
		seedComp := []CRMComplianceItem{
			{Framework: "Cyber Essentials", Control: "Firewalls, secure configuration & offline-first SQLite storage", Status: "compliant", Owner: "Studio Ops", Notes: "Zero mandatory cloud dependencies; ARC checksums track pre-release files."},
			{Framework: "Cyber Essentials", Control: "Access control, MFA & regular OS/Wails WebView2 patching", Status: "in_progress", Owner: "Studio Ops", Notes: "Review quarterly."},
			{Framework: "ISO 9001", Control: "Documented EPUB QA validation gate before release", Status: "compliant", Owner: "Production", Notes: "Built-in Go EPUB 3.3 validator + build_history audit log."},
			{Framework: "Hospitality Mindset", Control: "Proactive author onboarding & transparent proofing timelines", Status: "in_progress", Owner: "Client Care", Notes: "Send 5×8\" quote + clear SLA on day 1."},
			{Framework: "Operational Excellence", Control: "Standardized Motley Press XHTML/CSS templates & Regex Catalogue", Status: "compliant", Owner: "Production", Notes: "Reduces per-title typesetting turnaround."},
		}
		for _, cp := range seedComp {
			_, _ = s.SaveCRMCompliance(cp)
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
		if info, serr := os.Stat(p.Path); serr == nil && info.IsDir() {
			p.ExistsOnDisk = true
		}
		out = append(out, p)
	}
	return out, rows.Err()
}

// RelinkProjectPath updates a tracked project's folder path after it was moved on disk.
func (s *Store) RelinkProjectPath(id int64, newPath string) error {
	cleaned := filepath.Clean(newPath)
	_, err := s.db.Exec(`UPDATE projects SET path = ?, name = ? WHERE id = ?`, cleaned, filepath.Base(cleaned), id)
	return err
}

// PruneMissingProjects deletes saved catalog entries whose folders no longer exist on disk.
func (s *Store) PruneMissingProjects() (int, error) {
	all, err := s.ListProjectsFiltered("recent", "")
	if err != nil {
		return 0, err
	}
	removed := 0
	for _, p := range all {
		if !p.ExistsOnDisk {
			if derr := s.DeleteProject(p.ID); derr == nil {
				removed++
			}
		}
	}
	return removed, nil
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

// --- Per-Project & Per-Book Annotations (Preserved Across Filepath, Filename & Checksums) ---

func (s *Store) ListAnnotations(projectPath string) ([]Annotation, error) {
	fn := ""
	if projectPath != "" {
		fn = filepath.Base(projectPath)
	}
	return s.ListAnnotationsMatching(projectPath, fn, "", "")
}

// ListAnnotationsMatching returns all annotations tied to a document by exact filepath,
// SHA-256 checksum, MD5 checksum, or filename so notes survive file moves, renames, and copies.
func (s *Store) ListAnnotationsMatching(projectPath, fileName, sha256Hex, md5Hex string) ([]Annotation, error) {
	clauses := make([]string, 0, 4)
	args := make([]any, 0, 4)
	if strings.TrimSpace(projectPath) != "" {
		clauses = append(clauses, "project_path = ?")
		args = append(args, projectPath)
	}
	if strings.TrimSpace(sha256Hex) != "" {
		clauses = append(clauses, "(file_sha256 != '' AND LOWER(file_sha256) = LOWER(?))")
		args = append(args, strings.TrimSpace(sha256Hex))
	}
	if strings.TrimSpace(md5Hex) != "" {
		clauses = append(clauses, "(file_md5 != '' AND LOWER(file_md5) = LOWER(?))")
		args = append(args, strings.TrimSpace(md5Hex))
	}
	if strings.TrimSpace(fileName) != "" && fileName != "." && fileName != string(filepath.Separator) {
		clauses = append(clauses, "(file_name != '' AND LOWER(file_name) = LOWER(?))")
		args = append(args, strings.TrimSpace(fileName))
	}
	if len(clauses) == 0 {
		return []Annotation{}, nil
	}

	query := `
		SELECT id, project_path, file_name, file_sha256, file_md5, file_href, selected_text, note, color, resolved, created_at
		FROM annotations
		WHERE ` + strings.Join(clauses, " OR ") + `
		ORDER BY id DESC
	`
	rows, err := s.db.Query(query, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	out := make([]Annotation, 0)
	for rows.Next() {
		var a Annotation
		var res int
		if err := rows.Scan(
			&a.ID, &a.ProjectPath, &a.FileName, &a.FileSHA256, &a.FileMD5,
			&a.FileHref, &a.SelectedText, &a.Note, &a.Color, &res, &a.CreatedAt,
		); err != nil {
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
	if a.FileName == "" && a.ProjectPath != "" {
		a.FileName = filepath.Base(a.ProjectPath)
	}
	res, err := s.db.Exec(`
		INSERT INTO annotations (project_path, file_name, file_sha256, file_md5, file_href, selected_text, note, color, resolved, created_at)
		VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
	`, a.ProjectPath, a.FileName, strings.ToLower(strings.TrimSpace(a.FileSHA256)), strings.ToLower(strings.TrimSpace(a.FileMD5)),
		a.FileHref, a.SelectedText, a.Note, a.Color, boolToInt(a.Resolved), now)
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

// --- Custom Dictionary Entries (Global + Dedicated user_custom_dictionary SQLite Table) ---

type UserCustomDictEntry struct {
	ID           int64  `json:"id"`
	Word         string `json:"word"`
	DisplayWord  string `json:"displayWord"`
	PartOfSpeech string `json:"partOfSpeech"`
	Language     string `json:"language"`
	Definition   string `json:"definition"`
	Synonyms     string `json:"synonyms"`
	Antonyms     string `json:"antonyms"`
	Notes        string `json:"notes"`
	UpdatedAt    string `json:"updatedAt"`
}

func (s *Store) LookupUserCustomWord(word string) (DictionaryEntry, bool) {
	if s == nil || s.db == nil {
		return DictionaryEntry{}, false
	}
	var e DictionaryEntry
	var display, notes, syns, ants string
	err := s.db.QueryRow(`SELECT word, display_word, part_of_speech, definition, synonyms, antonyms, notes FROM user_custom_dictionary WHERE LOWER(word) = LOWER(?)`, word).
		Scan(&e.Word, &display, &e.PartOfSpeech, &e.Definition, &syns, &ants, &notes)
	if err != nil {
		return e, false
	}
	if strings.TrimSpace(display) != "" {
		e.Word = display
	}
	if strings.TrimSpace(notes) != "" {
		e.Definition = strings.TrimSpace(e.Definition + " [" + notes + "]")
	}
	e.Synonyms = strings.TrimSpace(syns)
	e.Antonyms = strings.TrimSpace(ants)
	e.Source = "user-custom"
	return e, true
}

func (s *Store) ListUserCustomDict(query string) ([]UserCustomDictEntry, error) {
	if s == nil || s.db == nil {
		return []UserCustomDictEntry{}, nil
	}
	q := strings.TrimSpace(query)
	var rows *sql.Rows
	var err error
	if q == "" {
		rows, err = s.db.Query(`SELECT id, word, display_word, part_of_speech, language, definition, synonyms, antonyms, notes, updated_at FROM user_custom_dictionary ORDER BY LOWER(word) ASC LIMIT 500`)
	} else {
		like := "%" + strings.ToLower(q) + "%"
		rows, err = s.db.Query(`SELECT id, word, display_word, part_of_speech, language, definition, synonyms, antonyms, notes, updated_at FROM user_custom_dictionary WHERE LOWER(word) LIKE ? OR LOWER(display_word) LIKE ? OR LOWER(definition) LIKE ? OR LOWER(synonyms) LIKE ? ORDER BY LOWER(word) ASC LIMIT 500`, like, like, like, like)
	}
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := []UserCustomDictEntry{}
	for rows.Next() {
		var it UserCustomDictEntry
		if rows.Scan(&it.ID, &it.Word, &it.DisplayWord, &it.PartOfSpeech, &it.Language, &it.Definition, &it.Synonyms, &it.Antonyms, &it.Notes, &it.UpdatedAt) == nil {
			out = append(out, it)
		}
	}
	return out, rows.Err()
}

func (s *Store) SaveUserCustomDictEntry(it UserCustomDictEntry) (UserCustomDictEntry, error) {
	now := time.Now().UTC().Format(time.RFC3339)
	w := strings.TrimSpace(it.Word)
	if w == "" {
		return it, fmt.Errorf("word is required")
	}
	if strings.TrimSpace(it.DisplayWord) == "" {
		it.DisplayWord = w
	}
	if strings.TrimSpace(it.PartOfSpeech) == "" {
		it.PartOfSpeech = "n."
	}
	if strings.TrimSpace(it.Language) == "" {
		it.Language = "en"
	}
	it.Word = strings.ToLower(w)
	it.UpdatedAt = now
	_, err := s.db.Exec(`
		INSERT INTO user_custom_dictionary (word, display_word, part_of_speech, language, definition, synonyms, antonyms, notes, updated_at)
		VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
		ON CONFLICT(word) DO UPDATE SET
			display_word = excluded.display_word,
			part_of_speech = excluded.part_of_speech,
			language = excluded.language,
			definition = excluded.definition,
			synonyms = excluded.synonyms,
			antonyms = excluded.antonyms,
			notes = excluded.notes,
			updated_at = excluded.updated_at
	`, it.Word, it.DisplayWord, it.PartOfSpeech, it.Language, it.Definition, it.Synonyms, it.Antonyms, it.Notes, now)
	if err != nil {
		return it, err
	}
	_ = s.db.QueryRow(`SELECT id FROM user_custom_dictionary WHERE word = ?`, it.Word).Scan(&it.ID)
	return it, nil
}

func (s *Store) DeleteUserCustomDictEntry(id int64) error {
	_, err := s.db.Exec(`DELETE FROM user_custom_dictionary WHERE id = ?`, id)
	return err
}

func (s *Store) LookupCustomWord(word string) (DictionaryEntry, bool) {
	if e, ok := s.LookupUserCustomWord(word); ok {
		return e, true
	}
	var e DictionaryEntry
	err := s.db.QueryRow(`SELECT word, part_of_speech, definition FROM custom_dictionary WHERE LOWER(word) = LOWER(?)`, word).
		Scan(&e.Word, &e.PartOfSpeech, &e.Definition)
	if err != nil {
		return e, false
	}
	e.Source = "custom"
	return e, true
}

// ListCustomWordKeys returns all custom dictionary headwords (lowercased) for fast spellcheck lookup.
func (s *Store) ListCustomWordKeys() ([]string, error) {
	if s == nil || s.db == nil {
		return nil, nil
	}
	rows, err := s.db.Query(`SELECT LOWER(word) FROM custom_dictionary UNION SELECT LOWER(word) FROM user_custom_dictionary`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var out []string
	for rows.Next() {
		var w string
		if rows.Scan(&w) == nil && w != "" {
			out = append(out, w)
		}
	}
	return out, rows.Err()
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
			media_type, file_path, file_name, title, author, publisher, isbn, language, subject, dewey_decimal, epub_version,
			description, shelf, cover_data_url, file_size, chapter_count, page_count, compiled_at,
			md5, sha256, sha512, errors_count, warnings_count, diagnostics_json, validated_at, added_at, last_read_at
		) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
		ON CONFLICT(file_path) DO UPDATE SET
			media_type = excluded.media_type,
			file_name = excluded.file_name,
			title = excluded.title,
			author = excluded.author,
			publisher = excluded.publisher,
			isbn = excluded.isbn,
			language = excluded.language,
			subject = excluded.subject,
			dewey_decimal = CASE WHEN excluded.dewey_decimal != '' THEN excluded.dewey_decimal ELSE library_books.dewey_decimal END,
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
	`, b.MediaType, b.FilePath, b.FileName, b.Title, b.Author, b.Publisher, b.ISBN, b.Language, b.Subject, b.DeweyDecimal, b.EpubVersion,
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
		SELECT id, media_type, file_path, file_name, title, author, publisher, isbn, language, subject, dewey_decimal, epub_version,
		       description, shelf, CASE WHEN cover_data_url != '' THEN 1 ELSE 0 END, file_size, chapter_count, page_count, compiled_at,
		       md5, sha256, sha512, errors_count, warnings_count, diagnostics_json, validated_at, added_at, last_read_at
		FROM library_books WHERE file_path = ?
	`, filePath).Scan(
		&b.ID, &b.MediaType, &b.FilePath, &b.FileName, &b.Title, &b.Author, &b.Publisher, &b.ISBN, &b.Language, &b.Subject, &b.DeweyDecimal, &b.EpubVersion,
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
		SELECT id, media_type, file_path, file_name, title, author, publisher, isbn, language, subject, dewey_decimal, epub_version,
		       description, shelf, CASE WHEN cover_data_url != '' THEN 1 ELSE 0 END, file_size, chapter_count, page_count, compiled_at,
		       md5, sha256, sha512, errors_count, warnings_count, diagnostics_json, validated_at, added_at, last_read_at
		FROM library_books WHERE id = ?
	`, id).Scan(
		&b.ID, &b.MediaType, &b.FilePath, &b.FileName, &b.Title, &b.Author, &b.Publisher, &b.ISBN, &b.Language, &b.Subject, &b.DeweyDecimal, &b.EpubVersion,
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
	case "dewey_asc":
		orderClause = "CASE WHEN dewey_decimal = '' THEN 1 ELSE 0 END, dewey_decimal ASC, LOWER(title) ASC"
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
		case "dewey":
			whereParts = append(whereParts, `LOWER(dewey_decimal) LIKE LOWER(?)`)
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
			whereParts = append(whereParts, `(LOWER(title) LIKE LOWER(?) OR LOWER(author) LIKE LOWER(?) OR LOWER(publisher) LIKE LOWER(?) OR LOWER(subject) LIKE LOWER(?) OR LOWER(dewey_decimal) LIKE LOWER(?) OR LOWER(language) LIKE LOWER(?) OR LOWER(isbn) LIKE LOWER(?) OR LOWER(file_name) LIKE LOWER(?) OR LOWER(file_path) LIKE LOWER(?) OR LOWER(md5) LIKE LOWER(?) OR LOWER(sha256) LIKE LOWER(?))`)
			args = append(args, q, q, q, q, q, q, q, q, q, q, q)
		}
	}
	whereSQL := ""
	if len(whereParts) > 0 {
		whereSQL = " WHERE " + strings.Join(whereParts, " AND ")
	}

	rows, err := s.db.Query(`
		SELECT id, media_type, file_path, file_name, title, author, publisher, isbn, language, subject, dewey_decimal, epub_version,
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
			&b.ID, &b.MediaType, &b.FilePath, &b.FileName, &b.Title, &b.Author, &b.Publisher, &b.ISBN, &b.Language, &b.Subject, &b.DeweyDecimal, &b.EpubVersion,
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

func (s *Store) UpdateLibraryBookDewey(id int64, dewey string) error {
	_, err := s.db.Exec(`UPDATE library_books SET dewey_decimal = ? WHERE id = ?`, strings.TrimSpace(dewey), id)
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

// --- Saved Regex Catalogue (Go RE2 Expressions) ---

func (s *Store) ListRegexCatalog() ([]RegexCatalogItem, error) {
	rows, err := s.db.Query(`
		SELECT id, name, category, pattern, replacement, flags_json, notes, created_at
		FROM regex_catalog ORDER BY category ASC, LOWER(name) ASC
	`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := make([]RegexCatalogItem, 0)
	for rows.Next() {
		var it RegexCatalogItem
		if err := rows.Scan(&it.ID, &it.Name, &it.Category, &it.Pattern, &it.Replacement, &it.FlagsJSON, &it.Notes, &it.CreatedAt); err != nil {
			return nil, err
		}
		out = append(out, it)
	}
	return out, rows.Err()
}

func (s *Store) SaveRegexCatalogItem(it RegexCatalogItem) (RegexCatalogItem, error) {
	now := time.Now().UTC().Format(time.RFC3339)
	if strings.TrimSpace(it.Category) == "" {
		it.Category = "Custom"
	}
	if strings.TrimSpace(it.FlagsJSON) == "" {
		it.FlagsJSON = "{}"
	}
	if it.ID > 0 {
		_, err := s.db.Exec(`
			UPDATE regex_catalog SET name = ?, category = ?, pattern = ?, replacement = ?, flags_json = ?, notes = ?
			WHERE id = ?
		`, it.Name, it.Category, it.Pattern, it.Replacement, it.FlagsJSON, it.Notes, it.ID)
		return it, err
	}
	res, err := s.db.Exec(`
		INSERT INTO regex_catalog (name, category, pattern, replacement, flags_json, notes, created_at)
		VALUES (?, ?, ?, ?, ?, ?, ?)
	`, it.Name, it.Category, it.Pattern, it.Replacement, it.FlagsJSON, it.Notes, now)
	if err != nil {
		return it, err
	}
	it.ID, _ = res.LastInsertId()
	it.CreatedAt = now
	return it, nil
}

func (s *Store) DeleteRegexCatalogItem(id int64) error {
	_, err := s.db.Exec(`DELETE FROM regex_catalog WHERE id = ?`, id)
	return err
}

// --- Universal OneNote-Style Notes (Notebooks -> Sections -> Pages) ---

func (s *Store) ListNotes(query string) ([]StudioNote, error) {
	var rows *sql.Rows
	var err error
	q := strings.TrimSpace(query)
	if q != "" {
		like := "%" + q + "%"
		rows, err = s.db.Query(`
			SELECT id, notebook, section, title, content, tags, pinned, linked_path, linked_file_name, linked_sha256, linked_md5, updated_at, created_at
			FROM studio_notes
			WHERE LOWER(title) LIKE LOWER(?) OR LOWER(content) LIKE LOWER(?) OR LOWER(tags) LIKE LOWER(?) OR LOWER(notebook) LIKE LOWER(?) OR LOWER(section) LIKE LOWER(?) OR LOWER(linked_file_name) LIKE LOWER(?) OR LOWER(linked_sha256) LIKE LOWER(?)
			ORDER BY pinned DESC, updated_at DESC, id DESC
		`, like, like, like, like, like, like, like)
	} else {
		rows, err = s.db.Query(`
			SELECT id, notebook, section, title, content, tags, pinned, linked_path, linked_file_name, linked_sha256, linked_md5, updated_at, created_at
			FROM studio_notes ORDER BY pinned DESC, updated_at DESC, id DESC
		`)
	}
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := make([]StudioNote, 0)
	for rows.Next() {
		var n StudioNote
		var pin int
		if err := rows.Scan(&n.ID, &n.Notebook, &n.Section, &n.Title, &n.Content, &n.Tags, &pin, &n.LinkedPath, &n.LinkedFileName, &n.LinkedSHA256, &n.LinkedMD5, &n.UpdatedAt, &n.CreatedAt); err != nil {
			return nil, err
		}
		n.Pinned = pin != 0
		out = append(out, n)
	}
	return out, rows.Err()
}

// ListNotesMatchingFile finds universal notes linked to a book/file across path moves, renames, or checksum matches.
func (s *Store) ListNotesMatchingFile(filePath, fileName, sha256Hex, md5Hex string) ([]StudioNote, error) {
	clauses := make([]string, 0, 4)
	args := make([]any, 0, 4)
	if strings.TrimSpace(filePath) != "" {
		clauses = append(clauses, "linked_path = ?")
		args = append(args, filePath)
	}
	if strings.TrimSpace(sha256Hex) != "" {
		clauses = append(clauses, "(linked_sha256 != '' AND LOWER(linked_sha256) = LOWER(?))")
		args = append(args, strings.TrimSpace(sha256Hex))
	}
	if strings.TrimSpace(md5Hex) != "" {
		clauses = append(clauses, "(linked_md5 != '' AND LOWER(linked_md5) = LOWER(?))")
		args = append(args, strings.TrimSpace(md5Hex))
	}
	if strings.TrimSpace(fileName) != "" && fileName != "." && fileName != string(filepath.Separator) {
		clauses = append(clauses, "(linked_file_name != '' AND LOWER(linked_file_name) = LOWER(?))")
		args = append(args, strings.TrimSpace(fileName))
	}
	if len(clauses) == 0 {
		return []StudioNote{}, nil
	}
	rows, err := s.db.Query(`
		SELECT id, notebook, section, title, content, tags, pinned, linked_path, linked_file_name, linked_sha256, linked_md5, updated_at, created_at
		FROM studio_notes WHERE `+strings.Join(clauses, " OR ")+` ORDER BY pinned DESC, updated_at DESC, id DESC
	`, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := make([]StudioNote, 0)
	for rows.Next() {
		var n StudioNote
		var pin int
		if err := rows.Scan(&n.ID, &n.Notebook, &n.Section, &n.Title, &n.Content, &n.Tags, &pin, &n.LinkedPath, &n.LinkedFileName, &n.LinkedSHA256, &n.LinkedMD5, &n.UpdatedAt, &n.CreatedAt); err != nil {
			return nil, err
		}
		n.Pinned = pin != 0
		out = append(out, n)
	}
	return out, rows.Err()
}

func (s *Store) SaveNote(n StudioNote) (StudioNote, error) {
	now := time.Now().UTC().Format(time.RFC3339)
	if strings.TrimSpace(n.Notebook) == "" {
		n.Notebook = "General"
	}
	if strings.TrimSpace(n.Section) == "" {
		n.Section = "Quick Notes"
	}
	if strings.TrimSpace(n.Title) == "" {
		n.Title = "Untitled Note"
	}
	if n.LinkedFileName == "" && n.LinkedPath != "" {
		n.LinkedFileName = filepath.Base(n.LinkedPath)
	}
	n.UpdatedAt = now
	if n.ID > 0 {
		_, err := s.db.Exec(`
			UPDATE studio_notes SET notebook = ?, section = ?, title = ?, content = ?, tags = ?, pinned = ?, linked_path = ?, linked_file_name = ?, linked_sha256 = ?, linked_md5 = ?, updated_at = ?
			WHERE id = ?
		`, n.Notebook, n.Section, n.Title, n.Content, n.Tags, boolToInt(n.Pinned), n.LinkedPath, n.LinkedFileName, strings.ToLower(strings.TrimSpace(n.LinkedSHA256)), strings.ToLower(strings.TrimSpace(n.LinkedMD5)), now, n.ID)
		return n, err
	}
	n.CreatedAt = now
	res, err := s.db.Exec(`
		INSERT INTO studio_notes (notebook, section, title, content, tags, pinned, linked_path, linked_file_name, linked_sha256, linked_md5, updated_at, created_at)
		VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
	`, n.Notebook, n.Section, n.Title, n.Content, n.Tags, boolToInt(n.Pinned), n.LinkedPath, n.LinkedFileName, strings.ToLower(strings.TrimSpace(n.LinkedSHA256)), strings.ToLower(strings.TrimSpace(n.LinkedMD5)), now, now)
	if err != nil {
		return n, err
	}
	n.ID, _ = res.LastInsertId()
	return n, nil
}

func (s *Store) DeleteNote(id int64) error {
	_, err := s.db.Exec(`DELETE FROM studio_notes WHERE id = ?`, id)
	return err
}

// --- Business Management CRM (1-Page Marketing Plan, ITILv5 Catalogs, Cyber Essentials / ISO 9001) ---

func (s *Store) ListCRMLeads() ([]CRMLead, error) {
	rows, err := s.db.Query(`SELECT id, name, stage, niche, email, book_links, plan_notes, created_at FROM crm_leads ORDER BY id DESC`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := make([]CRMLead, 0)
	for rows.Next() {
		var l CRMLead
		if err := rows.Scan(&l.ID, &l.Name, &l.Stage, &l.Niche, &l.Email, &l.BookLinks, &l.PlanNotes, &l.CreatedAt); err != nil {
			return nil, err
		}
		out = append(out, l)
	}
	return out, rows.Err()
}

func (s *Store) SaveCRMLead(l CRMLead) (CRMLead, error) {
	now := time.Now().UTC().Format(time.RFC3339)
	if l.Stage == "" {
		l.Stage = "lead"
	}
	if l.ID > 0 {
		_, err := s.db.Exec(`UPDATE crm_leads SET name=?, stage=?, niche=?, email=?, book_links=?, plan_notes=? WHERE id=?`,
			l.Name, l.Stage, l.Niche, l.Email, l.BookLinks, l.PlanNotes, l.ID)
		return l, err
	}
	res, err := s.db.Exec(`INSERT INTO crm_leads (name, stage, niche, email, book_links, plan_notes, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)`,
		l.Name, l.Stage, l.Niche, l.Email, l.BookLinks, l.PlanNotes, now)
	if err != nil {
		return l, err
	}
	l.ID, _ = res.LastInsertId()
	l.CreatedAt = now
	return l, nil
}

func (s *Store) DeleteCRMLead(id int64) error {
	_, err := s.db.Exec(`DELETE FROM crm_leads WHERE id = ?`, id)
	return err
}

func (s *Store) ListCRMServices() ([]CRMService, error) {
	rows, err := s.db.Query(`SELECT id, name, catalog_type, category, sla, ola, price_guide, description, created_at FROM crm_services ORDER BY catalog_type ASC, name ASC`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := make([]CRMService, 0)
	for rows.Next() {
		var sv CRMService
		if err := rows.Scan(&sv.ID, &sv.Name, &sv.CatalogType, &sv.Category, &sv.SLA, &sv.OLA, &sv.PriceGuide, &sv.Description, &sv.CreatedAt); err != nil {
			return nil, err
		}
		out = append(out, sv)
	}
	return out, rows.Err()
}

func (s *Store) SaveCRMService(sv CRMService) (CRMService, error) {
	now := time.Now().UTC().Format(time.RFC3339)
	if sv.CatalogType == "" {
		sv.CatalogType = "Service Catalog"
	}
	if sv.ID > 0 {
		_, err := s.db.Exec(`UPDATE crm_services SET name=?, catalog_type=?, category=?, sla=?, ola=?, price_guide=?, description=? WHERE id=?`,
			sv.Name, sv.CatalogType, sv.Category, sv.SLA, sv.OLA, sv.PriceGuide, sv.Description, sv.ID)
		return sv, err
	}
	res, err := s.db.Exec(`INSERT INTO crm_services (name, catalog_type, category, sla, ola, price_guide, description, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
		sv.Name, sv.CatalogType, sv.Category, sv.SLA, sv.OLA, sv.PriceGuide, sv.Description, now)
	if err != nil {
		return sv, err
	}
	sv.ID, _ = res.LastInsertId()
	sv.CreatedAt = now
	return sv, nil
}

func (s *Store) DeleteCRMService(id int64) error {
	_, err := s.db.Exec(`DELETE FROM crm_services WHERE id = ?`, id)
	return err
}

func (s *Store) ListCRMCompliance() ([]CRMComplianceItem, error) {
	rows, err := s.db.Query(`SELECT id, framework, control, status, owner, notes, updated_at FROM crm_compliance ORDER BY framework ASC, id ASC`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := make([]CRMComplianceItem, 0)
	for rows.Next() {
		var c CRMComplianceItem
		if err := rows.Scan(&c.ID, &c.Framework, &c.Control, &c.Status, &c.Owner, &c.Notes, &c.UpdatedAt); err != nil {
			return nil, err
		}
		out = append(out, c)
	}
	return out, rows.Err()
}

func (s *Store) SaveCRMCompliance(c CRMComplianceItem) (CRMComplianceItem, error) {
	now := time.Now().UTC().Format(time.RFC3339)
	if c.Status == "" {
		c.Status = "planned"
	}
	c.UpdatedAt = now
	if c.ID > 0 {
		_, err := s.db.Exec(`UPDATE crm_compliance SET framework=?, control=?, status=?, owner=?, notes=?, updated_at=? WHERE id=?`,
			c.Framework, c.Control, c.Status, c.Owner, c.Notes, now, c.ID)
		return c, err
	}
	res, err := s.db.Exec(`INSERT INTO crm_compliance (framework, control, status, owner, notes, updated_at) VALUES (?, ?, ?, ?, ?, ?)`,
		c.Framework, c.Control, c.Status, c.Owner, c.Notes, now)
	if err != nil {
		return c, err
	}
	c.ID, _ = res.LastInsertId()
	return c, nil
}

func (s *Store) DeleteCRMCompliance(id int64) error {
	_, err := s.db.Exec(`DELETE FROM crm_compliance WHERE id = ?`, id)
	return err
}
