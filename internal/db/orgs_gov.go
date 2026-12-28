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

//go:embed nonprofits_charities.tsv.gz
var nonprofitsGzip []byte

//go:embed government_departments.tsv.gz
var govDeptsGzip []byte

// NonprofitEntry represents a charity, foundation, arts/literary body, or NGO in Studio's nonprofits_charities SQLite table.
type NonprofitEntry struct {
	ID          int64  `json:"id"`
	Key         string `json:"key"`
	Display     string `json:"display"`
	Acronym     string `json:"acronym"`
	Category    string `json:"category"`
	Country     string `json:"country"`
	Founded     string `json:"founded"`
	Description string `json:"description"`
}

// GovDeptEntry represents a government ministry, agency, regulator, or national institution in government_departments.
type GovDeptEntry struct {
	ID           int64  `json:"id"`
	Key          string `json:"key"`
	Display      string `json:"display"`
	Acronym      string `json:"acronym"`
	Jurisdiction string `json:"jurisdiction"`
	ParentBody   string `json:"parentBody"`
	Description  string `json:"description"`
}

const orgsGovSchemaVersion = "orgs-gov-v1"

var (
	orgsGovMu       sync.Mutex
	orgsGovReadyDBs sync.Map // *Store -> bool
)

func (s *Store) ensureOrgsGovSeeded() error {
	if s == nil || s.db == nil {
		return fmt.Errorf("database not open")
	}
	if _, ok := orgsGovReadyDBs.Load(s); ok {
		return nil
	}
	orgsGovMu.Lock()
	defer orgsGovMu.Unlock()
	if _, ok := orgsGovReadyDBs.Load(s); ok {
		return nil
	}

	var ver string
	_ = s.db.QueryRow(`SELECT value FROM settings WHERE key = 'orgs_gov_table_version'`).Scan(&ver)
	if ver == orgsGovSchemaVersion {
		var c1, c2 int
		err1 := s.db.QueryRow(`SELECT COUNT(*) FROM nonprofits_charities`).Scan(&c1)
		err2 := s.db.QueryRow(`SELECT COUNT(*) FROM government_departments`).Scan(&c2)
		if err1 == nil && err2 == nil && c1 >= 50 && c2 >= 50 {
			orgsGovReadyDBs.Store(s, true)
			return nil
		}
	}

	const ddl = `
DROP TABLE IF EXISTS nonprofits_charities;
CREATE TABLE nonprofits_charities (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	key TEXT NOT NULL UNIQUE,
	display TEXT NOT NULL,
	acronym TEXT NOT NULL DEFAULT '',
	category TEXT NOT NULL DEFAULT '',
	country TEXT NOT NULL DEFAULT '',
	founded TEXT NOT NULL DEFAULT '',
	description TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_nonprofits_acronym ON nonprofits_charities(lower(acronym));
CREATE INDEX IF NOT EXISTS idx_nonprofits_category ON nonprofits_charities(category);

DROP TABLE IF EXISTS government_departments;
CREATE TABLE government_departments (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	key TEXT NOT NULL UNIQUE,
	display TEXT NOT NULL,
	acronym TEXT NOT NULL DEFAULT '',
	jurisdiction TEXT NOT NULL DEFAULT '',
	parent_body TEXT NOT NULL DEFAULT '',
	description TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_gov_acronym ON government_departments(lower(acronym));
CREATE INDEX IF NOT EXISTS idx_gov_jurisdiction ON government_departments(jurisdiction);
`
	if _, err := s.db.Exec(ddl); err != nil {
		return err
	}

	tx, err := s.db.Begin()
	if err != nil {
		return err
	}
	defer func() { _ = tx.Rollback() }()

	loadGZ := func(blob []byte, q string, cols int) error {
		gz, err := gzip.NewReader(bytes.NewReader(blob))
		if err != nil {
			return err
		}
		defer gz.Close()
		stmt, err := tx.Prepare(q)
		if err != nil {
			return err
		}
		defer stmt.Close()
		sc := bufio.NewScanner(gz)
		sc.Buffer(make([]byte, 64*1024), 2*1024*1024)
		for sc.Scan() {
			parts := strings.SplitN(sc.Text(), "\t", cols)
			if len(parts) < cols || parts[0] == "" {
				continue
			}
			args := make([]any, cols)
			for i := 0; i < cols; i++ {
				args[i] = parts[i]
			}
			_, _ = stmt.Exec(args...)
		}
		return sc.Err()
	}

	if err := loadGZ(nonprofitsGzip, `INSERT OR IGNORE INTO nonprofits_charities (key, display, acronym, category, country, founded, description) VALUES (?, ?, ?, ?, ?, ?, ?)`, 7); err != nil {
		return err
	}
	if err := loadGZ(govDeptsGzip, `INSERT OR IGNORE INTO government_departments (key, display, acronym, jurisdiction, parent_body, description) VALUES (?, ?, ?, ?, ?, ?)`, 6); err != nil {
		return err
	}
	_, _ = tx.Exec(`INSERT INTO settings (key, value) VALUES ('orgs_gov_table_version', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value`, orgsGovSchemaVersion)
	if err := tx.Commit(); err != nil {
		return err
	}
	orgsGovReadyDBs.Store(s, true)
	return nil
}

func (n NonprofitEntry) FormatDictionaryDefinition() string {
	var sb strings.Builder
	sb.WriteString(n.Description)
	var meta []string
	if n.Category != "" {
		meta = append(meta, n.Category)
	}
	if n.Country != "" {
		meta = append(meta, n.Country)
	}
	if n.Founded != "" {
		meta = append(meta, "Founded "+n.Founded)
	}
	if len(meta) > 0 {
		sb.WriteString("\n• ")
		sb.WriteString(strings.Join(meta, " · "))
	}
	return sb.String()
}

func (g GovDeptEntry) FormatDictionaryDefinition() string {
	var sb strings.Builder
	sb.WriteString(g.Description)
	var meta []string
	if g.Jurisdiction != "" {
		meta = append(meta, g.Jurisdiction)
	}
	if g.ParentBody != "" {
		meta = append(meta, g.ParentBody)
	}
	if len(meta) > 0 {
		sb.WriteString("\n• ")
		sb.WriteString(strings.Join(meta, " · "))
	}
	return sb.String()
}

func normalizeOrgKey(raw string) string {
	k := strings.ToLower(strings.TrimSpace(raw))
	k = strings.TrimSuffix(k, "'s")
	k = strings.TrimSuffix(k, "’s")
	k = strings.Join(strings.Fields(k), " ")
	return k
}

// LookupNonprofit finds a non-profit, charity, NGO, or learned society by exact name or acronym.
func (s *Store) LookupNonprofit(raw string) (NonprofitEntry, bool) {
	if s == nil || s.db == nil {
		return NonprofitEntry{}, false
	}
	if err := s.ensureOrgsGovSeeded(); err != nil {
		return NonprofitEntry{}, false
	}
	k := normalizeOrgKey(raw)
	if k == "" {
		return NonprofitEntry{}, false
	}
	var e NonprofitEntry
	err := s.db.QueryRow(`
		SELECT id, key, display, acronym, category, country, founded, description
		FROM nonprofits_charities
		WHERE key = ? OR lower(acronym) = ?
		LIMIT 1
	`, k, k).Scan(&e.ID, &e.Key, &e.Display, &e.Acronym, &e.Category, &e.Country, &e.Founded, &e.Description)
	if err != nil {
		return NonprofitEntry{}, false
	}
	return e, true
}

// LookupGovDept finds a government department, agency, or national institution by name or acronym.
func (s *Store) LookupGovDept(raw string) (GovDeptEntry, bool) {
	if s == nil || s.db == nil {
		return GovDeptEntry{}, false
	}
	if err := s.ensureOrgsGovSeeded(); err != nil {
		return GovDeptEntry{}, false
	}
	k := normalizeOrgKey(raw)
	if k == "" {
		return GovDeptEntry{}, false
	}
	var e GovDeptEntry
	err := s.db.QueryRow(`
		SELECT id, key, display, acronym, jurisdiction, parent_body, description
		FROM government_departments
		WHERE key = ? OR lower(acronym) = ?
		LIMIT 1
	`, k, k).Scan(&e.ID, &e.Key, &e.Display, &e.Acronym, &e.Jurisdiction, &e.ParentBody, &e.Description)
	if err != nil {
		return GovDeptEntry{}, false
	}
	return e, true
}

// SearchNonprofits searches nonprofits_charities by name, acronym, category, or description.
func (s *Store) SearchNonprofits(query string, limit int) ([]NonprofitEntry, error) {
	if err := s.ensureOrgsGovSeeded(); err != nil {
		return nil, err
	}
	if limit <= 0 || limit > 300 {
		limit = 80
	}
	q := "%" + strings.ToLower(strings.TrimSpace(query)) + "%"
	rows, err := s.db.Query(`
		SELECT id, key, display, acronym, category, country, founded, description
		FROM nonprofits_charities
		WHERE lower(key) LIKE ? OR lower(display) LIKE ? OR lower(acronym) LIKE ? OR lower(category) LIKE ? OR lower(description) LIKE ?
		ORDER BY display ASC LIMIT ?
	`, q, q, q, q, q, limit)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := make([]NonprofitEntry, 0, limit)
	for rows.Next() {
		var e NonprofitEntry
		if err := rows.Scan(&e.ID, &e.Key, &e.Display, &e.Acronym, &e.Category, &e.Country, &e.Founded, &e.Description); err != nil {
			return nil, err
		}
		out = append(out, e)
	}
	return out, rows.Err()
}

// SearchGovDepts searches government_departments by name, acronym, jurisdiction, or description.
func (s *Store) SearchGovDepts(query string, limit int) ([]GovDeptEntry, error) {
	if err := s.ensureOrgsGovSeeded(); err != nil {
		return nil, err
	}
	if limit <= 0 || limit > 300 {
		limit = 80
	}
	q := "%" + strings.ToLower(strings.TrimSpace(query)) + "%"
	rows, err := s.db.Query(`
		SELECT id, key, display, acronym, jurisdiction, parent_body, description
		FROM government_departments
		WHERE lower(key) LIKE ? OR lower(display) LIKE ? OR lower(acronym) LIKE ? OR lower(jurisdiction) LIKE ? OR lower(description) LIKE ?
		ORDER BY display ASC LIMIT ?
	`, q, q, q, q, q, limit)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := make([]GovDeptEntry, 0, limit)
	for rows.Next() {
		var e GovDeptEntry
		if err := rows.Scan(&e.ID, &e.Key, &e.Display, &e.Acronym, &e.Jurisdiction, &e.ParentBody, &e.Description); err != nil {
			return nil, err
		}
		out = append(out, e)
	}
	return out, rows.Err()
}

func (s *Store) OrgsGovCounts() (int, int) {
	if s == nil || s.db == nil {
		return 0, 0
	}
	_ = s.ensureOrgsGovSeeded()
	var n1, n2 int
	_ = s.db.QueryRow(`SELECT COUNT(*) FROM nonprofits_charities`).Scan(&n1)
	_ = s.db.QueryRow(`SELECT COUNT(*) FROM government_departments`).Scan(&n2)
	return n1, n2
}
