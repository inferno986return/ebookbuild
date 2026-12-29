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

//go:embed firearms_reference.tsv.gz
var firearmsReferenceGzip []byte

// FirearmEntry represents an encyclopedic historical & editorial reference entry
// for firearms manufacturers, iconic models, standard calibres/gauges, and terminology
// (designed for crime, thriller, historical, and military-history publishing accuracy).
type FirearmEntry struct {
	ID            int64  `json:"id"`
	Key           string `json:"key"`
	Display       string `json:"display"`
	Kind          string `json:"kind"`          // manufacturer | calibre | historic_model | terminology
	Origin        string `json:"origin"`        // Country / region of origin
	Era           string `json:"era"`           // Year introduced or active period
	CalibreOrRole string `json:"calibreOrRole"` // Primary calibre, cartridge role, or manufacturer specialty
	Specs         string `json:"specs"`         // Key dimensions/specs or trademark status
	EditorialNote string `json:"editorialNote"` // Copy-editing, historical-era & UK/US terminology accuracy note
	Definition    string `json:"definition"`
}

const firearmsSchemaVersion = "firearms-v1"

var (
	firearmsSeedMu   sync.Mutex
	firearmsReadyDBs sync.Map // *Store -> bool
)

func (s *Store) ensureFirearmsSeeded() error {
	if s == nil || s.db == nil {
		return fmt.Errorf("database not open")
	}
	if _, ok := firearmsReadyDBs.Load(s); ok {
		return nil
	}
	firearmsSeedMu.Lock()
	defer firearmsSeedMu.Unlock()
	if _, ok := firearmsReadyDBs.Load(s); ok {
		return nil
	}

	var ver string
	_ = s.db.QueryRow(`SELECT value FROM settings WHERE key = 'firearms_reference_version'`).Scan(&ver)
	if ver == firearmsSchemaVersion {
		var cnt int
		if err := s.db.QueryRow(`SELECT COUNT(*) FROM firearms_reference`).Scan(&cnt); err == nil && cnt >= 70 {
			firearmsReadyDBs.Store(s, true)
			return nil
		}
	}

	const recreate = `
DROP TABLE IF EXISTS firearms_reference;
CREATE TABLE firearms_reference (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	key TEXT NOT NULL UNIQUE,
	display TEXT NOT NULL,
	kind TEXT NOT NULL DEFAULT 'calibre',
	origin TEXT NOT NULL DEFAULT '',
	era TEXT NOT NULL DEFAULT '',
	calibre_or_role TEXT NOT NULL DEFAULT '',
	specs TEXT NOT NULL DEFAULT '',
	editorial_note TEXT NOT NULL DEFAULT '',
	definition TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_firearms_kind ON firearms_reference(kind);
CREATE INDEX IF NOT EXISTS idx_firearms_origin ON firearms_reference(origin);
`
	if _, err := s.db.Exec(recreate); err != nil {
		return err
	}

	gz, err := gzip.NewReader(bytes.NewReader(firearmsReferenceGzip))
	if err != nil {
		return fmt.Errorf("open embedded firearms_reference gzip: %w", err)
	}
	defer gz.Close()

	tx, err := s.db.Begin()
	if err != nil {
		return err
	}
	defer func() { _ = tx.Rollback() }()

	stmt, err := tx.Prepare(`INSERT OR IGNORE INTO firearms_reference (key, display, kind, origin, era, calibre_or_role, specs, editorial_note, definition) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`)
	if err != nil {
		return err
	}
	defer stmt.Close()

	sc := bufio.NewScanner(gz)
	sc.Buffer(make([]byte, 64*1024), 2*1024*1024)
	for sc.Scan() {
		parts := strings.SplitN(sc.Text(), "\t", 9)
		if len(parts) < 9 || parts[0] == "" {
			continue
		}
		_, _ = stmt.Exec(parts[0], parts[1], parts[2], parts[3], parts[4], parts[5], parts[6], parts[7], parts[8])
	}
	if err := sc.Err(); err != nil {
		return err
	}
	_, _ = tx.Exec(`INSERT INTO settings (key, value) VALUES ('firearms_reference_version', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value`, firearmsSchemaVersion)
	if err := tx.Commit(); err != nil {
		return err
	}
	firearmsReadyDBs.Store(s, true)
	return nil
}

// SourceBadge returns the standardized label for Firearms & Calibres Reference Cards.
func (f FirearmEntry) SourceBadge() string {
	switch f.Kind {
	case "manufacturer":
		return "Firearms · Manufacturer ®"
	case "calibre":
		return "Firearms · Calibre & Cartridge"
	case "historic_model":
		return "Firearms · Historic Model"
	default:
		return "Firearms · Editorial Term"
	}
}

// FormatDictionaryDefinition formats the structured [FIREARM|...] prefix recognized by reader-overlays.js.
func (f FirearmEntry) FormatDictionaryDefinition() string {
	return fmt.Sprintf("[FIREARM|%s|%s|%s|%s|%s|%s] %s",
		f.Kind,
		f.Origin,
		f.Era,
		f.CalibreOrRole,
		f.Specs,
		f.EditorialNote,
		f.Definition,
	)
}

// LookupFirearm resolves a firearms manufacturer, calibre/gauge, iconic model, or editorial term.
func (s *Store) LookupFirearm(rawWord string) (FirearmEntry, bool) {
	if s == nil || s.db == nil {
		return FirearmEntry{}, false
	}
	if err := s.ensureFirearmsSeeded(); err != nil {
		return FirearmEntry{}, false
	}
	w := strings.ToLower(strings.TrimSpace(rawWord))
	w = strings.Trim(w, "()[]\"'“”‘’,;:!?")
	if w == "" {
		return FirearmEntry{}, false
	}
	candidates := []string{w}
	if strings.HasSuffix(w, "'s") || strings.HasSuffix(w, "’s") {
		candidates = append(candidates, strings.TrimSuffix(strings.TrimSuffix(w, "'s"), "’s"))
	}
	// Normalize multiplication sign & hyphen spacing (e.g. "9x19mm" <-> "9×19mm", "12 gauge" <-> "12-gauge")
	if strings.Contains(w, "×") {
		candidates = append(candidates, strings.ReplaceAll(w, "×", "x"))
	}
	if strings.Contains(w, " ") {
		candidates = append(candidates, strings.ReplaceAll(w, " ", "-"))
	}
	if strings.Contains(w, "-") {
		candidates = append(candidates, strings.ReplaceAll(w, "-", " "))
	}

	var fe FirearmEntry
	for _, c := range candidates {
		err := s.db.QueryRow(`SELECT id, key, display, kind, origin, era, calibre_or_role, specs, editorial_note, definition FROM firearms_reference WHERE key = ?`, c).
			Scan(&fe.ID, &fe.Key, &fe.Display, &fe.Kind, &fe.Origin, &fe.Era, &fe.CalibreOrRole, &fe.Specs, &fe.EditorialNote, &fe.Definition)
		if err == nil {
			return fe, true
		}
	}
	return FirearmEntry{}, false
}

// SearchFirearms searches firearms_reference by name, kind, origin, or calibre.
func (s *Store) SearchFirearms(query, kind string, limit int) ([]FirearmEntry, error) {
	if err := s.ensureFirearmsSeeded(); err != nil {
		return nil, err
	}
	if limit <= 0 || limit > 300 {
		limit = 100
	}
	q := strings.ToLower(strings.TrimSpace(query))
	kd := strings.ToLower(strings.TrimSpace(kind))
	var (
		clauses []string
		args    []any
	)
	if kd != "" && kd != "all" {
		clauses = append(clauses, `kind = ?`)
		args = append(args, kd)
	}
	if q != "" {
		like := "%" + q + "%"
		clauses = append(clauses, `(key LIKE ? OR LOWER(display) LIKE ? OR LOWER(origin) LIKE ? OR LOWER(calibre_or_role) LIKE ? OR LOWER(definition) LIKE ?)`)
		args = append(args, like, like, like, like, like)
	}
	sqlStr := `SELECT id, key, display, kind, origin, era, calibre_or_role, specs, editorial_note, definition FROM firearms_reference`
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
	out := make([]FirearmEntry, 0, 32)
	for rows.Next() {
		var fe FirearmEntry
		if err := rows.Scan(&fe.ID, &fe.Key, &fe.Display, &fe.Kind, &fe.Origin, &fe.Era, &fe.CalibreOrRole, &fe.Specs, &fe.EditorialNote, &fe.Definition); err == nil {
			out = append(out, fe)
		}
	}
	return out, nil
}
