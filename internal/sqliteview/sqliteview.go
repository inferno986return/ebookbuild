package sqliteview

import (
	"bytes"
	"database/sql"
	"fmt"
	"os"
	"path/filepath"
	"strings"
	"time"

	_ "modernc.org/sqlite"
)

// SQLite3Magic is the mandatory 16-byte header of every valid SQLite 3 database file.
var SQLite3Magic = []byte("SQLite format 3\x00")

// ColumnInfo describes one column from PRAGMA table_info.
type ColumnInfo struct {
	CID       int    `json:"cid"`
	Name      string `json:"name"`
	Type      string `json:"type"`
	NotNull   bool   `json:"notNull"`
	Default   string `json:"defaultValue"`
	PrimaryPK int    `json:"pk"`
}

// SchemaObject represents a table, view, index, or trigger from sqlite_master.
type SchemaObject struct {
	Type     string       `json:"type"` // table, view, index, trigger
	Name     string       `json:"name"`
	TblName  string       `json:"tblName"`
	SQL      string       `json:"sql"`
	RowCount int64        `json:"rowCount"`
	Columns  []ColumnInfo `json:"columns,omitempty"`
}

// DatabaseInfo holds the complete verified tree & metadata for an SQLite 3 database.
type DatabaseInfo struct {
	FilePath      string         `json:"filePath"`
	FileName      string         `json:"fileName"`
	SizeBytes     int64          `json:"sizeBytes"`
	SQLiteVersion string         `json:"sqliteVersion"`
	PageSize      int64          `json:"pageSize"`
	PageCount     int64          `json:"pageCount"`
	JournalMode   string         `json:"journalMode"`
	Tables        []SchemaObject `json:"tables"`
	Views         []SchemaObject `json:"views"`
	Indexes       []SchemaObject `json:"indexes"`
	Triggers      []SchemaObject `json:"triggers"`
}

// QueryResult holds tabular rows returned from browsing a table or running a read-only SQL query.
type QueryResult struct {
	Columns    []string `json:"columns"`
	Rows       [][]any  `json:"rows"`
	TotalRows  int64    `json:"totalRows"`
	Limit      int      `json:"limit"`
	Offset     int      `json:"offset"`
	DurationMs int64    `json:"durationMs"`
}

// VerifySQLiteFile inspects the file's actual magic bytes rather than trusting a .db extension.
// Returns (true, "", nil) only if the file begins with the exact 16-byte "SQLite format 3\x00" header.
func VerifySQLiteFile(filePath string) (bool, string, error) {
	f, err := os.Open(filePath)
	if err != nil {
		return false, "", err
	}
	defer f.Close()

	info, err := f.Stat()
	if err != nil {
		return false, "", err
	}
	if info.IsDir() {
		return false, "path is a directory, not an SQLite file", nil
	}
	if info.Size() == 0 {
		return false, "file is empty (0 bytes) — not an initialized SQLite 3 database", nil
	}

	hdr := make([]byte, 16)
	n, err := f.Read(hdr)
	if err != nil || n < 16 {
		return false, fmt.Sprintf("file is too small (%d bytes) to be an SQLite 3 database", info.Size()), nil
	}

	if bytes.Equal(hdr, SQLite3Magic) {
		return true, "", nil
	}

	// Identify common non-SQLite .db formats (like Windows Thumbs.db, Berkeley DB, JSON/INI text)
	switch {
	case bytes.HasPrefix(hdr, []byte{0xD0, 0xCF, 0x11, 0xE0, 0xA1, 0xB1, 0x1A, 0xE1}):
		return false, "not SQLite: file is a Windows OLE Compound Document (e.g. Thumbs.db)", nil
	case bytes.HasPrefix(hdr, []byte{0x00, 0x06, 0x15, 0x61}) || bytes.HasPrefix(hdr, []byte{0x61, 0x15, 0x06, 0x00}) ||
		bytes.HasPrefix(hdr[12:16], []byte{0x00, 0x05, 0x31, 0x62}) || bytes.HasPrefix(hdr[12:16], []byte{0x62, 0x31, 0x05, 0x00}):
		return false, "not SQLite: file appears to be a Berkeley DB hash/btree file", nil
	case bytes.HasPrefix(hdr, []byte("PK\x03\x04")):
		return false, "not SQLite: file is a ZIP archive", nil
	case bytes.HasPrefix(hdr, []byte("%PDF-")):
		return false, "not SQLite: file is a PDF document", nil
	case isMostlyPrintableASCII(hdr):
		return false, "not SQLite: file appears to be plain text / key-value data (similar to GNOME Recipes .db files)", nil
	default:
		return false, fmt.Sprintf("not an SQLite 3 database (unexpected 16-byte header: %x)", hdr[:8]), nil
	}
}

func isMostlyPrintableASCII(b []byte) bool {
	printable := 0
	for _, c := range b {
		if (c >= 32 && c <= 126) || c == '\n' || c == '\r' || c == '\t' {
			printable++
		}
	}
	return printable >= 14
}

func openReadOnly(dbPath string) (*sql.DB, error) {
	ok, reason, err := VerifySQLiteFile(dbPath)
	if err != nil {
		return nil, err
	}
	if !ok {
		return nil, fmt.Errorf("%s", reason)
	}

	abs, err := filepath.Abs(dbPath)
	if err != nil {
		return nil, err
	}
	dsn := "file:" + filepath.ToSlash(abs) + "?mode=ro&_pragma=query_only(ON)&_pragma=busy_timeout(3000)"
	db, err := sql.Open("sqlite", dsn)
	if err != nil {
		return nil, fmt.Errorf("open sqlite read-only: %w", err)
	}
	db.SetMaxOpenConns(1)
	if err := db.Ping(); err != nil {
		_ = db.Close()
		return nil, fmt.Errorf("verify sqlite readable: %w", err)
	}
	return db, nil
}

// Inspect validates the SQLite 3 magic header and loads the full schema tree (tables, columns, views, indexes, triggers).
func Inspect(dbPath string) (*DatabaseInfo, error) {
	db, err := openReadOnly(dbPath)
	if err != nil {
		return nil, err
	}
	defer db.Close()

	stat, err := os.Stat(dbPath)
	if err != nil {
		return nil, err
	}

	info := &DatabaseInfo{
		FilePath: dbPath,
		FileName: filepath.Base(dbPath),
		SizeBytes: stat.Size(),
		Tables:   make([]SchemaObject, 0),
		Views:    make([]SchemaObject, 0),
		Indexes:  make([]SchemaObject, 0),
		Triggers: make([]SchemaObject, 0),
	}

	_ = db.QueryRow(`SELECT sqlite_version()`).Scan(&info.SQLiteVersion)
	_ = db.QueryRow(`PRAGMA page_size`).Scan(&info.PageSize)
	_ = db.QueryRow(`PRAGMA page_count`).Scan(&info.PageCount)
	_ = db.QueryRow(`PRAGMA journal_mode`).Scan(&info.JournalMode)

	rows, err := db.Query(`
		SELECT type, name, tbl_name, COALESCE(sql, '')
		FROM sqlite_master
		WHERE name NOT LIKE 'sqlite_%'
		ORDER BY type, LOWER(name)
	`)
	if err != nil {
		return nil, fmt.Errorf("read sqlite_master: %w", err)
	}
	defer rows.Close()

	var rawObjects []SchemaObject
	for rows.Next() {
		var obj SchemaObject
		if err := rows.Scan(&obj.Type, &obj.Name, &obj.TblName, &obj.SQL); err != nil {
			return nil, err
		}
		rawObjects = append(rawObjects, obj)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}

	for _, obj := range rawObjects {
		switch obj.Type {
		case "table":
			obj.Columns = readColumns(db, obj.Name)
			_ = db.QueryRow(`SELECT COUNT(*) FROM ` + quoteIdent(obj.Name)).Scan(&obj.RowCount)
			info.Tables = append(info.Tables, obj)
		case "view":
			obj.Columns = readColumns(db, obj.Name)
			info.Views = append(info.Views, obj)
		case "index":
			info.Indexes = append(info.Indexes, obj)
		case "trigger":
			info.Triggers = append(info.Triggers, obj)
		}
	}

	return info, nil
}

func readColumns(db *sql.DB, tableName string) []ColumnInfo {
	rows, err := db.Query(`PRAGMA table_info(` + quoteIdent(tableName) + `)`)
	if err != nil {
		return nil
	}
	defer rows.Close()

	cols := make([]ColumnInfo, 0)
	for rows.Next() {
		var c ColumnInfo
		var nn int
		var dflt sql.NullString
		if err := rows.Scan(&c.CID, &c.Name, &c.Type, &nn, &dflt, &c.PrimaryPK); err != nil {
			continue
		}
		c.NotNull = nn != 0
		if dflt.Valid {
			c.Default = dflt.String
		}
		cols = append(cols, c)
	}
	return cols
}

// QueryTable returns paginated, optionally filtered & sorted rows from a table or view.
func QueryTable(dbPath, tableName string, limit, offset int) (*QueryResult, error) {
	return QueryTableFiltered(dbPath, tableName, limit, offset, "", "", "")
}

// QueryTableFiltered supports SQLite Viewer PRO-style column sorting and live multi-column filtering.
func QueryTableFiltered(dbPath, tableName string, limit, offset int, sortCol, sortDir, filter string) (*QueryResult, error) {
	if limit <= 0 || limit > 500 {
		limit = 100
	}
	if offset < 0 {
		offset = 0
	}
	db, err := openReadOnly(dbPath)
	if err != nil {
		return nil, err
	}
	defer db.Close()

	start := time.Now()
	cols := readColumns(db, tableName)
	validCol := make(map[string]bool, len(cols))
	for _, c := range cols {
		validCol[c.Name] = true
	}

	whereSQL := ""
	var args []any
	filter = strings.TrimSpace(filter)
	if filter != "" && len(cols) > 0 {
		clauses := make([]string, 0, len(cols))
		like := "%" + filter + "%"
		for _, c := range cols {
			clauses = append(clauses, fmt.Sprintf("LOWER(CAST(%s AS TEXT)) LIKE LOWER(?)", quoteIdent(c.Name)))
			args = append(args, like)
		}
		whereSQL = " WHERE " + strings.Join(clauses, " OR ")
	}

	orderSQL := ""
	if sortCol != "" && validCol[sortCol] {
		dir := "ASC"
		if strings.EqualFold(sortDir, "desc") {
			dir = "DESC"
		}
		orderSQL = fmt.Sprintf(" ORDER BY %s %s", quoteIdent(sortCol), dir)
	}

	var total int64
	_ = db.QueryRow(`SELECT COUNT(*) FROM `+quoteIdent(tableName)+whereSQL, args...).Scan(&total)

	q := fmt.Sprintf(`SELECT * FROM %s%s%s LIMIT %d OFFSET %d`, quoteIdent(tableName), whereSQL, orderSQL, limit, offset)
	res, err := execSelectArgs(db, q, args, limit, offset)
	if err != nil {
		return nil, err
	}
	res.TotalRows = total
	res.DurationMs = time.Since(start).Milliseconds()
	return res, nil
}

// RunReadOnlySQL runs a read-only SELECT / PRAGMA / WITH / EXPLAIN query against a verified SQLite file.
func RunReadOnlySQL(dbPath, query string) (*QueryResult, error) {
	trimmed := strings.TrimSpace(query)
	if trimmed == "" {
		return nil, fmt.Errorf("SQL query is empty")
	}
	db, err := openReadOnly(dbPath)
	if err != nil {
		return nil, err
	}
	defer db.Close()

	start := time.Now()
	res, err := execSelectArgs(db, trimmed, nil, 500, 0)
	if err != nil {
		return nil, err
	}
	res.TotalRows = int64(len(res.Rows))
	res.DurationMs = time.Since(start).Milliseconds()
	return res, nil
}

func execSelectArgs(db *sql.DB, query string, args []any, limit, offset int) (*QueryResult, error) {
	rows, err := db.Query(query, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	cols, err := rows.Columns()
	if err != nil {
		return nil, err
	}

	out := make([][]any, 0)
	maxRows := 500
	for rows.Next() {
		if len(out) >= maxRows {
			break
		}
		vals := make([]any, len(cols))
		ptrs := make([]any, len(cols))
		for i := range vals {
			ptrs[i] = &vals[i]
		}
		if err := rows.Scan(ptrs...); err != nil {
			return nil, err
		}
		row := make([]any, len(cols))
		for i, v := range vals {
			switch tv := v.(type) {
			case []byte:
				if len(tv) > 256 {
					row[i] = fmt.Sprintf("<BLOB %d bytes>", len(tv))
				} else {
					row[i] = string(tv)
				}
			default:
				row[i] = tv
			}
		}
		out = append(out, row)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}

	return &QueryResult{
		Columns: cols,
		Rows:    out,
		Limit:   limit,
		Offset:  offset,
	}, nil
}

func quoteIdent(name string) string {
	return `"` + strings.ReplaceAll(name, `"`, `""`) + `"`
}
