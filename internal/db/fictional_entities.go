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

//go:embed fictional_entities.tsv.gz
var fictionalEntitiesGzip []byte

// FictionalEntity represents an entry in Studio's dedicated fictional_entities SQLite table,
// covering fictional companies, agencies, organisations, brands, places, and characters across
// video games (Control, Assassin's Creed, GTA, Half-Life, Cyberpunk, Fallout, etc.), film/TV,
// comics, and classic literature, tagged with IP status (trademarked | copyrighted | public_domain).
type FictionalEntity struct {
	ID              int64  `json:"id"`
	Key             string `json:"key"`
	Display         string `json:"display"`
	EntityType      string `json:"entityType"`      // company | organization | government_agency | brand | institution | place | character
	Franchise       string `json:"franchise"`       // e.g. Control (2019), Assassin's Creed, Grand Theft Auto (GTA)
	RightsHolder    string `json:"rightsHolder"`    // e.g. Remedy Entertainment, Ubisoft, Rockstar Games / Take-Two, Public Domain
	IPStatus        string `json:"ipStatus"`        // trademarked | copyrighted | public_domain
	Medium          string `json:"medium"`          // Video Game | Literature | Film & TV | Comics
	EditorialAdvice string `json:"editorialAdvice"` // Publishing clearance / nominative use / PD territory note
	Definition      string `json:"definition"`
}

const fictionalEntitiesSchemaVersion = "fictional-v3"

var (
	fictionalSeedMu   sync.Mutex
	fictionalReadyDBs sync.Map // *Store -> bool
)

func (s *Store) ensureFictionalEntitiesSeeded() error {
	if s == nil || s.db == nil {
		return fmt.Errorf("database not open")
	}
	if _, ok := fictionalReadyDBs.Load(s); ok {
		return nil
	}
	fictionalSeedMu.Lock()
	defer fictionalSeedMu.Unlock()
	if _, ok := fictionalReadyDBs.Load(s); ok {
		return nil
	}

	var ver string
	_ = s.db.QueryRow(`SELECT value FROM settings WHERE key = 'fictional_entities_version'`).Scan(&ver)
	if ver == fictionalEntitiesSchemaVersion {
		var cnt int
		if err := s.db.QueryRow(`SELECT COUNT(*) FROM fictional_entities`).Scan(&cnt); err == nil && cnt >= 100 {
			fictionalReadyDBs.Store(s, true)
			return nil
		}
	}

	const recreate = `
DROP TABLE IF EXISTS fictional_entities;
CREATE TABLE fictional_entities (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	key TEXT NOT NULL UNIQUE,
	display TEXT NOT NULL,
	entity_type TEXT NOT NULL DEFAULT 'company',
	franchise TEXT NOT NULL DEFAULT '',
	rights_holder TEXT NOT NULL DEFAULT '',
	ip_status TEXT NOT NULL DEFAULT 'copyrighted',
	medium TEXT NOT NULL DEFAULT '',
	editorial_advice TEXT NOT NULL DEFAULT '',
	definition TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_fictional_franchise ON fictional_entities(franchise);
CREATE INDEX IF NOT EXISTS idx_fictional_ip_status ON fictional_entities(ip_status);
`
	if _, err := s.db.Exec(recreate); err != nil {
		return err
	}

	gz, err := gzip.NewReader(bytes.NewReader(fictionalEntitiesGzip))
	if err != nil {
		return fmt.Errorf("open embedded fictional_entities gzip: %w", err)
	}
	defer gz.Close()

	tx, err := s.db.Begin()
	if err != nil {
		return err
	}
	defer func() { _ = tx.Rollback() }()

	stmt, err := tx.Prepare(`INSERT OR IGNORE INTO fictional_entities (key, display, entity_type, franchise, rights_holder, ip_status, medium, editorial_advice, definition) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`)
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
	_, _ = tx.Exec(`INSERT INTO settings (key, value) VALUES ('fictional_entities_version', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value`, fictionalEntitiesSchemaVersion)
	if err := tx.Commit(); err != nil {
		return err
	}
	fictionalReadyDBs.Store(s, true)
	return nil
}

// SourceBadge returns the standardized source label recognised by Dictionary Overlays.
func (f FictionalEntity) SourceBadge() string {
	switch f.IPStatus {
	case "trademarked":
		return "Fictional · Trademarked ®"
	case "public_domain":
		return "Fictional · Public Domain"
	default:
		return "Fictional · Copyrighted ©"
	}
}

// FormatDictionaryDefinition formats a structured marker + clean summary for the Fictional Entity Card.
func (f FictionalEntity) FormatDictionaryDefinition() string {
	return fmt.Sprintf("[FICT|%s|%s|%s|%s|%s|%s] %s",
		f.EntityType,
		f.Franchise,
		f.RightsHolder,
		f.IPStatus,
		f.Medium,
		f.EditorialAdvice,
		f.Definition,
	)
}

// LookupFictionalEntity resolves a fictional company, agency, brand, place, or name in SQLite.
func (s *Store) LookupFictionalEntity(rawWord string) (FictionalEntity, bool) {
	if s == nil || s.db == nil {
		return FictionalEntity{}, false
	}
	if err := s.ensureFictionalEntitiesSeeded(); err != nil {
		return FictionalEntity{}, false
	}
	w := strings.ToLower(strings.TrimSpace(rawWord))
	if w == "" {
		return FictionalEntity{}, false
	}
	candidates := []string{w}
	if strings.HasSuffix(w, "'s") || strings.HasSuffix(w, "’s") {
		candidates = append(candidates, strings.TrimSuffix(strings.TrimSuffix(w, "'s"), "’s"))
	}
	norm := strings.ReplaceAll(w, "’", "'")
	if norm != w {
		candidates = append(candidates, norm)
	}

	var e FictionalEntity
	for _, c := range candidates {
		err := s.db.QueryRow(`SELECT id, key, display, entity_type, franchise, rights_holder, ip_status, medium, editorial_advice, definition FROM fictional_entities WHERE key = ?`, c).
			Scan(&e.ID, &e.Key, &e.Display, &e.EntityType, &e.Franchise, &e.RightsHolder, &e.IPStatus, &e.Medium, &e.EditorialAdvice, &e.Definition)
		if err == nil {
			return e, true
		}
	}
	return FictionalEntity{}, false
}

// SearchFictionalEntities searches fictional_entities by name, franchise, rights holder, or IP status.
func (s *Store) SearchFictionalEntities(query, ipStatus string, limit int) ([]FictionalEntity, error) {
	if err := s.ensureFictionalEntitiesSeeded(); err != nil {
		return nil, err
	}
	if limit <= 0 || limit > 300 {
		limit = 100
	}
	q := strings.ToLower(strings.TrimSpace(query))
	st := strings.ToLower(strings.TrimSpace(ipStatus))
	var (
		clauses []string
		args    []any
	)
	if st != "" && st != "all" {
		clauses = append(clauses, `ip_status = ?`)
		args = append(args, st)
	}
	if q != "" {
		like := "%" + q + "%"
		clauses = append(clauses, `(key LIKE ? OR LOWER(display) LIKE ? OR LOWER(franchise) LIKE ? OR LOWER(rights_holder) LIKE ? OR LOWER(definition) LIKE ?)`)
		args = append(args, like, like, like, like, like)
	}
	sqlStr := `SELECT id, key, display, entity_type, franchise, rights_holder, ip_status, medium, editorial_advice, definition FROM fictional_entities`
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
	out := make([]FictionalEntity, 0, 32)
	for rows.Next() {
		var e FictionalEntity
		if err := rows.Scan(&e.ID, &e.Key, &e.Display, &e.EntityType, &e.Franchise, &e.RightsHolder, &e.IPStatus, &e.Medium, &e.EditorialAdvice, &e.Definition); err == nil {
			out = append(out, e)
		}
	}
	return out, nil
}
