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

//go:embed brands_trademarks.tsv.gz
var brandsTrademarksGzip []byte

// BrandEntry represents an entry in Studio's dedicated brands_trademarks SQLite table.
// Covers IT/Cloud/Dev, Publishing & In-App Brands, Finance & FIRE, Pharma & Health,
// Food/UK High Street/US Main Street, FTSE 100 / Fortune 500, and Genericised Trademarks.
type BrandEntry struct {
	ID              int64  `json:"id"`
	Key             string `json:"key"`
	Display         string `json:"display"`
	Owner           string `json:"owner"`
	MarkType        string `json:"markType"`        // registered_trademark | service_mark | standard_mark | genericised | open_source
	Sector          string `json:"sector"`          // IT & Cloud | Publishing & E-Books | Finance & FIRE | Pharma & Health | Food & Retail | ...
	Indices         string `json:"indices"`         // FTSE 100, Fortune 500, UK High Street, US Main Street, In-App, etc.
	EditorialAdvice string `json:"editorialAdvice"` // Publishing copy-edit warning / capitalisation advice
	GenericTerm     string `json:"genericTerm"`     // Safe generic alternative (e.g. "e-reader", "vacuum cleaner")
	Definition      string `json:"definition"`
}

const brandsSchemaVersion = "brands-v10"

var (
	brandsSeedMu   sync.Mutex
	brandsReadyDBs sync.Map // *Store -> bool
)

func (s *Store) ensureBrandsSeeded() error {
	if s == nil || s.db == nil {
		return fmt.Errorf("database not open")
	}
	if _, ok := brandsReadyDBs.Load(s); ok {
		return nil
	}
	brandsSeedMu.Lock()
	defer brandsSeedMu.Unlock()
	if _, ok := brandsReadyDBs.Load(s); ok {
		return nil
	}

	var ver string
	_ = s.db.QueryRow(`SELECT value FROM settings WHERE key = 'brands_table_version'`).Scan(&ver)
	if ver == brandsSchemaVersion {
		var cnt int
		if err := s.db.QueryRow(`SELECT COUNT(*) FROM brands_trademarks`).Scan(&cnt); err == nil && cnt >= 150 {
			brandsReadyDBs.Store(s, true)
			return nil
		}
	}

	const recreate = `
DROP TABLE IF EXISTS brands_trademarks;
CREATE TABLE brands_trademarks (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	key TEXT NOT NULL UNIQUE,
	display TEXT NOT NULL,
	owner TEXT NOT NULL DEFAULT '',
	mark_type TEXT NOT NULL DEFAULT 'registered_trademark',
	sector TEXT NOT NULL DEFAULT '',
	indices TEXT NOT NULL DEFAULT '',
	editorial_advice TEXT NOT NULL DEFAULT '',
	generic_term TEXT NOT NULL DEFAULT '',
	definition TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_brands_sector ON brands_trademarks(sector);
CREATE INDEX IF NOT EXISTS idx_brands_mark_type ON brands_trademarks(mark_type);
`
	if _, err := s.db.Exec(recreate); err != nil {
		return err
	}

	gz, err := gzip.NewReader(bytes.NewReader(brandsTrademarksGzip))
	if err != nil {
		return fmt.Errorf("open embedded brands_trademarks gzip: %w", err)
	}
	defer gz.Close()

	tx, err := s.db.Begin()
	if err != nil {
		return err
	}
	defer func() { _ = tx.Rollback() }()

	stmt, err := tx.Prepare(`INSERT OR IGNORE INTO brands_trademarks (key, display, owner, mark_type, sector, indices, editorial_advice, generic_term, definition) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`)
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
	_, _ = tx.Exec(`INSERT INTO settings (key, value) VALUES ('brands_table_version', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value`, brandsSchemaVersion)
	if err := tx.Commit(); err != nil {
		return err
	}
	brandsReadyDBs.Store(s, true)
	return nil
}

// BrandSourceBadge returns the standardized source label recognised by Dictionary Overlays.
func (b BrandEntry) SourceBadge() string {
	switch b.MarkType {
	case "service_mark":
		return "Service Mark ℠"
	case "standard_mark":
		return "Standard Mark ™"
	case "genericised":
		return "Genericised ™"
	case "open_source":
		return "Open-Source ™"
	default:
		return "Trademark ®"
	}
}

// FormatDictionaryDefinition formats a clean, informative publishing definition with owner,
// sector, index/market, editorial advice, and safe generic alternative.
func (b BrandEntry) FormatDictionaryDefinition() string {
	var sb strings.Builder
	sb.WriteString(b.Definition)
	var meta []string
	if b.Owner != "" {
		meta = append(meta, "Owner: "+b.Owner)
	}
	if b.Sector != "" {
		meta = append(meta, "Sector: "+b.Sector)
	}
	if b.Indices != "" {
		meta = append(meta, b.Indices)
	}
	if len(meta) > 0 {
		sb.WriteString("\n• ")
		sb.WriteString(strings.Join(meta, " · "))
	}
	if b.EditorialAdvice != "" {
		sb.WriteString("\n• Editorial Advice: ")
		sb.WriteString(b.EditorialAdvice)
	}
	if b.GenericTerm != "" {
		sb.WriteString(" (Generic alternative: ")
		sb.WriteString(b.GenericTerm)
		sb.WriteString(")")
	}
	return sb.String()
}

// LookupBrand looks up a brand / trademark / service mark in the dedicated brands_trademarks SQLite table.
func (s *Store) LookupBrand(rawWord string) (BrandEntry, bool) {
	if s == nil || s.db == nil {
		return BrandEntry{}, false
	}
	if err := s.ensureBrandsSeeded(); err != nil {
		return BrandEntry{}, false
	}
	k := strings.ToLower(strings.TrimSpace(rawWord))
	k = strings.TrimSuffix(k, "'s")
	k = strings.TrimSuffix(k, "’s")
	if k == "" {
		return BrandEntry{}, false
	}
	var b BrandEntry
	err := s.db.QueryRow(`
		SELECT id, key, display, owner, mark_type, sector, indices, editorial_advice, generic_term, definition
		FROM brands_trademarks
		WHERE key = ?
		LIMIT 1
	`, k).Scan(&b.ID, &b.Key, &b.Display, &b.Owner, &b.MarkType, &b.Sector, &b.Indices, &b.EditorialAdvice, &b.GenericTerm, &b.Definition)
	if err != nil {
		return BrandEntry{}, false
	}
	return b, true
}

// SearchBrands searches the dedicated brands_trademarks table by name, owner, sector, or index.
func (s *Store) SearchBrands(query, sector string, limit int) ([]BrandEntry, error) {
	if err := s.ensureBrandsSeeded(); err != nil {
		return nil, err
	}
	if limit <= 0 || limit > 300 {
		limit = 80
	}
	q := "%" + strings.ToLower(strings.TrimSpace(query)) + "%"
	sec := strings.TrimSpace(sector)
	var (
		rows interface {
			Next() bool
			Scan(dest ...any) error
			Close() error
			Err() error
		}
		err error
	)
	if sec != "" && sec != "all" {
		rows, err = s.db.Query(`
			SELECT id, key, display, owner, mark_type, sector, indices, editorial_advice, generic_term, definition
			FROM brands_trademarks
			WHERE lower(sector) = lower(?) AND (lower(key) LIKE ? OR lower(display) LIKE ? OR lower(owner) LIKE ? OR lower(indices) LIKE ? OR lower(definition) LIKE ?)
			ORDER BY display ASC LIMIT ?
		`, sec, q, q, q, q, q, limit)
	} else {
		rows, err = s.db.Query(`
			SELECT id, key, display, owner, mark_type, sector, indices, editorial_advice, generic_term, definition
			FROM brands_trademarks
			WHERE lower(key) LIKE ? OR lower(display) LIKE ? OR lower(owner) LIKE ? OR lower(sector) LIKE ? OR lower(indices) LIKE ? OR lower(definition) LIKE ?
			ORDER BY display ASC LIMIT ?
		`, q, q, q, q, q, q, limit)
	}
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := make([]BrandEntry, 0, limit)
	for rows.Next() {
		var b BrandEntry
		if err := rows.Scan(&b.ID, &b.Key, &b.Display, &b.Owner, &b.MarkType, &b.Sector, &b.Indices, &b.EditorialAdvice, &b.GenericTerm, &b.Definition); err != nil {
			return nil, err
		}
		out = append(out, b)
	}
	return out, rows.Err()
}

// BrandCount reports total entries in the dedicated brands_trademarks table.
func (s *Store) BrandCount() int {
	if s == nil || s.db == nil {
		return 0
	}
	_ = s.ensureBrandsSeeded()
	var n int
	_ = s.db.QueryRow(`SELECT COUNT(*) FROM brands_trademarks`).Scan(&n)
	return n
}
