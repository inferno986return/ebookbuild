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

//go:embed places.tsv.gz
var placesGzip []byte

// PlaceEntry represents a real-world geographical placename with verified coordinates
// in Studio's dedicated places_geo SQLite table (rendering the Placename & Map Card).
type PlaceEntry struct {
	ID          int64  `json:"id"`
	Key         string `json:"key"`
	Display     string `json:"display"`
	Country     string `json:"country"`
	Region      string `json:"region"`
	Lat         string `json:"lat"`
	Lon         string `json:"lon"`
	Kind        string `json:"kind"` // Capital City | City | Historic Town | Town | Island | Fortress | Landmark | Oasis | Region
	Definition  string `json:"definition"`
}

const placesSchemaVersion = "places-v1"

var (
	placesSeedMu   sync.Mutex
	placesReadyDBs sync.Map // *Store -> bool
)

func (s *Store) ensurePlacesSeeded() error {
	if s == nil || s.db == nil {
		return fmt.Errorf("database not open")
	}
	if _, ok := placesReadyDBs.Load(s); ok {
		return nil
	}
	placesSeedMu.Lock()
	defer placesSeedMu.Unlock()
	if _, ok := placesReadyDBs.Load(s); ok {
		return nil
	}

	var ver string
	_ = s.db.QueryRow(`SELECT value FROM settings WHERE key = 'places_geo_version'`).Scan(&ver)
	if ver == placesSchemaVersion {
		var cnt int
		if err := s.db.QueryRow(`SELECT COUNT(*) FROM places_geo`).Scan(&cnt); err == nil && cnt >= 100 {
			placesReadyDBs.Store(s, true)
			return nil
		}
	}

	const recreate = `
DROP TABLE IF EXISTS places_geo;
CREATE TABLE places_geo (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	key TEXT NOT NULL UNIQUE,
	display TEXT NOT NULL,
	country TEXT NOT NULL DEFAULT '',
	region TEXT NOT NULL DEFAULT '',
	lat TEXT NOT NULL DEFAULT '',
	lon TEXT NOT NULL DEFAULT '',
	kind TEXT NOT NULL DEFAULT 'City',
	definition TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_places_country ON places_geo(country);
CREATE INDEX IF NOT EXISTS idx_places_kind ON places_geo(kind);
`
	if _, err := s.db.Exec(recreate); err != nil {
		return err
	}

	gz, err := gzip.NewReader(bytes.NewReader(placesGzip))
	if err != nil {
		return fmt.Errorf("open embedded places gzip: %w", err)
	}
	defer gz.Close()

	tx, err := s.db.Begin()
	if err != nil {
		return err
	}
	defer func() { _ = tx.Rollback() }()

	stmt, err := tx.Prepare(`INSERT OR IGNORE INTO places_geo (key, display, country, region, lat, lon, kind, definition) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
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
	_, _ = tx.Exec(`INSERT INTO settings (key, value) VALUES ('places_geo_version', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value`, placesSchemaVersion)
	if err := tx.Commit(); err != nil {
		return err
	}
	placesReadyDBs.Store(s, true)
	return nil
}

// SourceBadge returns the standardized badge for Placename & Geography Cards.
func (p PlaceEntry) SourceBadge() string {
	return "Geography · " + p.Country
}

// FormatDictionaryDefinition formats the structured [PLACE|...] marker recognized by reader-overlays.js.
func (p PlaceEntry) FormatDictionaryDefinition() string {
	return fmt.Sprintf("[PLACE|%s|%s|%s|%s|%s] %s",
		p.Country,
		p.Region,
		p.Lat,
		p.Lon,
		p.Kind,
		p.Definition,
	)
}

// LookupPlace resolves a real-world placename with verified geo-coordinates in SQLite.
func (s *Store) LookupPlace(rawWord string) (PlaceEntry, bool) {
	if s == nil || s.db == nil {
		return PlaceEntry{}, false
	}
	if err := s.ensurePlacesSeeded(); err != nil {
		return PlaceEntry{}, false
	}
	w := strings.ToLower(strings.TrimSpace(rawWord))
	w = strings.Trim(w, "()[]\"'“”‘’,;:!?")
	if w == "" {
		return PlaceEntry{}, false
	}
	candidates := []string{w}
	if strings.HasSuffix(w, "'s") || strings.HasSuffix(w, "’s") {
		candidates = append(candidates, strings.TrimSuffix(strings.TrimSuffix(w, "'s"), "’s"))
	}

	var p PlaceEntry
	for _, c := range candidates {
		err := s.db.QueryRow(`SELECT id, key, display, country, region, lat, lon, kind, definition FROM places_geo WHERE key = ?`, c).
			Scan(&p.ID, &p.Key, &p.Display, &p.Country, &p.Region, &p.Lat, &p.Lon, &p.Kind, &p.Definition)
		if err == nil {
			return p, true
		}
	}
	return PlaceEntry{}, false
}

// SearchPlaces searches places_geo by name, country, region, or kind.
func (s *Store) SearchPlaces(query, country string, limit int) ([]PlaceEntry, error) {
	if err := s.ensurePlacesSeeded(); err != nil {
		return nil, err
	}
	if limit <= 0 || limit > 300 {
		limit = 100
	}
	q := strings.ToLower(strings.TrimSpace(query))
	ct := strings.ToLower(strings.TrimSpace(country))
	var (
		clauses []string
		args    []any
	)
	if ct != "" && ct != "all" {
		clauses = append(clauses, `LOWER(country) LIKE ?`)
		args = append(args, "%"+ct+"%")
	}
	if q != "" {
		like := "%" + q + "%"
		clauses = append(clauses, `(key LIKE ? OR LOWER(display) LIKE ? OR LOWER(country) LIKE ? OR LOWER(region) LIKE ? OR LOWER(definition) LIKE ?)`)
		args = append(args, like, like, like, like, like)
	}
	sqlStr := `SELECT id, key, display, country, region, lat, lon, kind, definition FROM places_geo`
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
	out := make([]PlaceEntry, 0, 32)
	for rows.Next() {
		var p PlaceEntry
		if err := rows.Scan(&p.ID, &p.Key, &p.Display, &p.Country, &p.Region, &p.Lat, &p.Lon, &p.Kind, &p.Definition); err == nil {
			out = append(out, p)
		}
	}
	return out, nil
}
