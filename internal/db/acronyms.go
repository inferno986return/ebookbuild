package db

import (
	"bufio"
	"bytes"
	"compress/gzip"
	_ "embed"
	"fmt"
	"strings"
	"sync"
)

//go:embed acronyms.tsv.gz
var acronymsGzip []byte

// AcronymEntry represents an entry in Studio's dedicated acronyms_initialisms SQLite table,
// covering IT/Sysadmin/Cloud/Security/Hardware/DevOps career terminology and Legal/IP/Privacy/Corporate
// acronyms and initialisms, with clear distinction between Acronym (word-pronounced) vs Initialism
// (letter-by-letter) and editorial article/expansion guidance.
type AcronymEntry struct {
	ID            int64  `json:"id"`
	Key           string `json:"key"`
	Display       string `json:"display"`
	Form          string `json:"form"`          // acronym | initialism | hybrid | abbreviation
	Expansion     string `json:"expansion"`     // Full expanded phrase
	Domain        string `json:"domain"`        // IT & Networking | Windows & Enterprise IT | Cloud & DevOps | Security & GRC | Hardware & Storage | Software & Web | Publishing & IP Law | Privacy & Data Law | Contracts & Commercial | Corporate & Tax Law | Courts & Litigation
	Pronunciation string `json:"pronunciation"` // e.g. "dee-en-ess", "ram", "jay-son"
	EditorialNote string `json:"editorialNote"` // "a" vs "an" article rule, capitalisation, UK/US usage, first-use expansion
	Definition    string `json:"definition"`
}

const acronymsSchemaVersion = "acronyms-v2"

var (
	acronymsSeedMu   sync.Mutex
	acronymsReadyDBs sync.Map // *Store -> bool
)

func (s *Store) ensureAcronymsSeeded() error {
	if s == nil || s.db == nil {
		return fmt.Errorf("database not open")
	}
	if _, ok := acronymsReadyDBs.Load(s); ok {
		return nil
	}
	acronymsSeedMu.Lock()
	defer acronymsSeedMu.Unlock()
	if _, ok := acronymsReadyDBs.Load(s); ok {
		return nil
	}

	var ver string
	_ = s.db.QueryRow(`SELECT value FROM settings WHERE key = 'acronyms_table_version'`).Scan(&ver)
	if ver == acronymsSchemaVersion {
		var cnt int
		if err := s.db.QueryRow(`SELECT COUNT(*) FROM acronyms_initialisms`).Scan(&cnt); err == nil && cnt >= 200 {
			acronymsReadyDBs.Store(s, true)
			return nil
		}
	}

	const recreate = `
DROP TABLE IF EXISTS acronyms_initialisms;
CREATE TABLE acronyms_initialisms (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	key TEXT NOT NULL UNIQUE,
	display TEXT NOT NULL,
	form TEXT NOT NULL DEFAULT 'initialism',
	expansion TEXT NOT NULL,
	domain TEXT NOT NULL DEFAULT '',
	pronunciation TEXT NOT NULL DEFAULT '',
	editorial_note TEXT NOT NULL DEFAULT '',
	definition TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_acronyms_domain ON acronyms_initialisms(domain);
CREATE INDEX IF NOT EXISTS idx_acronyms_form ON acronyms_initialisms(form);
`
	if _, err := s.db.Exec(recreate); err != nil {
		return err
	}

	gz, err := gzip.NewReader(bytes.NewReader(acronymsGzip))
	if err != nil {
		return fmt.Errorf("open embedded acronyms gzip: %w", err)
	}
	defer gz.Close()

	tx, err := s.db.Begin()
	if err != nil {
		return err
	}
	defer func() { _ = tx.Rollback() }()

	stmt, err := tx.Prepare(`INSERT OR IGNORE INTO acronyms_initialisms (key, display, form, expansion, domain, pronunciation, editorial_note, definition) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
	if err != nil {
		return err
	}
	defer stmt.Close()

	sc := bufio.NewScanner(gz)
	sc.Buffer(make([]byte, 64*1024), 2*1024*1024)
	for sc.Scan() {
		parts := strings.SplitN(sc.Text(), "\t", 8)
		if len(parts) < 8 || parts[0] == "" {
			continue
		}
		_, _ = stmt.Exec(parts[0], parts[1], parts[2], parts[3], parts[4], parts[5], parts[6], parts[7])
	}
	if err := sc.Err(); err != nil {
		return err
	}
	_, _ = tx.Exec(`INSERT INTO settings (key, value) VALUES ('acronyms_table_version', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value`, acronymsSchemaVersion)
	if err := tx.Commit(); err != nil {
		return err
	}
	acronymsReadyDBs.Store(s, true)
	return nil
}

// SourceBadge returns the standardized badge for Acronyms & Initialisms cards.
func (a AcronymEntry) SourceBadge() string {
	switch a.Form {
	case "acronym":
		return "Acronym · " + a.Domain
	case "hybrid":
		return "Acronym / Initialism · " + a.Domain
	case "abbreviation":
		return "Abbreviation · " + a.Domain
	default:
		return "Initialism · " + a.Domain
	}
}

// FormatDictionaryDefinition formats the structured [ACRO|...] marker recognized by reader-overlays.js.
func (a AcronymEntry) FormatDictionaryDefinition() string {
	return fmt.Sprintf("[ACRO|%s|%s|%s|%s|%s] %s",
		a.Form,
		a.Expansion,
		a.Domain,
		a.Pronunciation,
		a.EditorialNote,
		a.Definition,
	)
}

// LookupAcronym looks up an IT or Legal acronym/initialism in SQLite.
func (s *Store) LookupAcronym(rawWord string) (AcronymEntry, bool) {
	if s == nil || s.db == nil {
		return AcronymEntry{}, false
	}
	if err := s.ensureAcronymsSeeded(); err != nil {
		return AcronymEntry{}, false
	}
	w := strings.ToLower(strings.TrimSpace(rawWord))
	w = strings.Trim(w, "()[]\"'“”‘’,;:!?")
	if w == "" {
		return AcronymEntry{}, false
	}
	candidates := []string{w}
	if strings.Contains(w, ".") {
		candidates = append(candidates, strings.ReplaceAll(w, ".", ""))
	}
	if strings.HasSuffix(w, "s") && len(w) >= 3 {
		candidates = append(candidates, strings.TrimSuffix(w, "s"))
	}

	var ae AcronymEntry
	for _, c := range candidates {
		err := s.db.QueryRow(`SELECT id, key, display, form, expansion, domain, pronunciation, editorial_note, definition FROM acronyms_initialisms WHERE key = ?`, c).
			Scan(&ae.ID, &ae.Key, &ae.Display, &ae.Form, &ae.Expansion, &ae.Domain, &ae.Pronunciation, &ae.EditorialNote, &ae.Definition)
		if err == nil {
			return ae, true
		}
	}
	return AcronymEntry{}, false
}

// SearchAcronyms searches acronyms_initialisms by code, expansion, domain, or form.
func (s *Store) SearchAcronyms(query, domain string, limit int) ([]AcronymEntry, error) {
	if err := s.ensureAcronymsSeeded(); err != nil {
		return nil, err
	}
	if limit <= 0 || limit > 300 {
		limit = 100
	}
	q := strings.ToLower(strings.TrimSpace(query))
	dom := strings.ToLower(strings.TrimSpace(domain))
	var (
		clauses []string
		args    []any
	)
	if dom != "" && dom != "all" {
		clauses = append(clauses, `LOWER(domain) LIKE ?`)
		args = append(args, "%"+dom+"%")
	}
	if q != "" {
		like := "%" + q + "%"
		clauses = append(clauses, `(key LIKE ? OR LOWER(display) LIKE ? OR LOWER(expansion) LIKE ? OR LOWER(definition) LIKE ?)`)
		args = append(args, like, like, like, like)
	}
	sqlStr := `SELECT id, key, display, form, expansion, domain, pronunciation, editorial_note, definition FROM acronyms_initialisms`
	if len(clauses) > 0 {
		sqlStr += ` WHERE ` + strings.Join(clauses, ` AND `)
	}
	sqlStr += ` ORDER BY display ASC LIMIT ?`
	args = append(args, limit)

	rows, err := s.db.Query(sqlStr, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := make([]AcronymEntry, 0, 32)
	for rows.Next() {
		var ae AcronymEntry
		if err := rows.Scan(&ae.ID, &ae.Key, &ae.Display, &ae.Form, &ae.Expansion, &ae.Domain, &ae.Pronunciation, &ae.EditorialNote, &ae.Definition); err == nil {
			out = append(out, ae)
		}
	}
	return out, nil
}
