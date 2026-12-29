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

//go:embed job_roles.tsv.gz
var jobRolesGzip []byte

// JobRoleEntry represents an entry in Studio's dedicated job_roles SQLite table,
// covering real-world professions and specialist titles across Film & TV Production,
// IT & Cybersecurity, FIRE (Finance/Insurance/Real Estate), Oil & Gas, Logistics & Maritime,
// Gambling/Casino/Betting, and Publishing — with UK/US title equivalents and industry notes.
type JobRoleEntry struct {
	ID         int64  `json:"id"`
	Key        string `json:"key"`
	Display    string `json:"display"`
	Industry   string `json:"industry"`   // Film & TV | IT & Engineering | FIRE (Finance, Insurance & Real Estate) | Oil & Gas | Logistics & Maritime | Gambling & Betting | Publishing & Editorial
	Department string `json:"department"` // e.g. Camera & Lighting, Offshore Drilling, Trading & Risk, Casino Floor
	Aliases    string `json:"aliases"`    // UK/US variants, slang, or abbreviations (e.g. "DP / DoP", "Bookie / Turf Accountant")
	Definition string `json:"definition"`
}

const jobRolesSchemaVersion = "jobroles-v1"

var (
	jobRolesSeedMu   sync.Mutex
	jobRolesReadyDBs sync.Map // *Store -> bool
)

func (s *Store) ensureJobRolesSeeded() error {
	if s == nil || s.db == nil {
		return fmt.Errorf("database not open")
	}
	if _, ok := jobRolesReadyDBs.Load(s); ok {
		return nil
	}
	jobRolesSeedMu.Lock()
	defer jobRolesSeedMu.Unlock()
	if _, ok := jobRolesReadyDBs.Load(s); ok {
		return nil
	}

	var ver string
	_ = s.db.QueryRow(`SELECT value FROM settings WHERE key = 'job_roles_version'`).Scan(&ver)
	if ver == jobRolesSchemaVersion {
		var cnt int
		if err := s.db.QueryRow(`SELECT COUNT(*) FROM job_roles`).Scan(&cnt); err == nil && cnt >= 90 {
			jobRolesReadyDBs.Store(s, true)
			return nil
		}
	}

	const recreate = `
DROP TABLE IF EXISTS job_roles;
CREATE TABLE job_roles (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	key TEXT NOT NULL UNIQUE,
	display TEXT NOT NULL,
	industry TEXT NOT NULL DEFAULT '',
	department TEXT NOT NULL DEFAULT '',
	aliases TEXT NOT NULL DEFAULT '',
	definition TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_job_roles_industry ON job_roles(industry);
`
	if _, err := s.db.Exec(recreate); err != nil {
		return err
	}

	gz, err := gzip.NewReader(bytes.NewReader(jobRolesGzip))
	if err != nil {
		return fmt.Errorf("open embedded job_roles gzip: %w", err)
	}
	defer gz.Close()

	tx, err := s.db.Begin()
	if err != nil {
		return err
	}
	defer func() { _ = tx.Rollback() }()

	stmt, err := tx.Prepare(`INSERT OR IGNORE INTO job_roles (key, display, industry, department, aliases, definition) VALUES (?, ?, ?, ?, ?, ?)`)
	if err != nil {
		return err
	}
	defer stmt.Close()

	sc := bufio.NewScanner(gz)
	sc.Buffer(make([]byte, 64*1024), 2*1024*1024)
	for sc.Scan() {
		parts := strings.SplitN(sc.Text(), "\t", 6)
		if len(parts) < 6 || parts[0] == "" {
			continue
		}
		_, _ = stmt.Exec(parts[0], parts[1], parts[2], parts[3], parts[4], parts[5])
	}
	if err := sc.Err(); err != nil {
		return err
	}
	_, _ = tx.Exec(`INSERT INTO settings (key, value) VALUES ('job_roles_version', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value`, jobRolesSchemaVersion)
	if err := tx.Commit(); err != nil {
		return err
	}
	jobRolesReadyDBs.Store(s, true)
	return nil
}

// SourceBadge returns the standardized badge for Job Role cards.
func (j JobRoleEntry) SourceBadge() string {
	return "Job Role · " + j.Industry
}

// FormatDictionaryDefinition formats the structured [ROLE|...] marker recognized by reader-overlays.js.
func (j JobRoleEntry) FormatDictionaryDefinition() string {
	return fmt.Sprintf("[ROLE|%s|%s|%s] %s",
		j.Industry,
		j.Department,
		j.Aliases,
		j.Definition,
	)
}

// LookupJobRole resolves a human profession/job title in SQLite.
func (s *Store) LookupJobRole(rawWord string) (JobRoleEntry, bool) {
	if s == nil || s.db == nil {
		return JobRoleEntry{}, false
	}
	if err := s.ensureJobRolesSeeded(); err != nil {
		return JobRoleEntry{}, false
	}
	w := strings.ToLower(strings.TrimSpace(rawWord))
	w = strings.Trim(w, "()[]\"'“”‘’,;:!?")
	if w == "" {
		return JobRoleEntry{}, false
	}
	candidates := []string{w}
	if strings.HasSuffix(w, "s") && len(w) > 4 {
		candidates = append(candidates, strings.TrimSuffix(w, "s"))
	}
	if strings.Contains(w, "-") {
		candidates = append(candidates, strings.ReplaceAll(w, "-", " "))
	}

	var jr JobRoleEntry
	for _, c := range candidates {
		err := s.db.QueryRow(`SELECT id, key, display, industry, department, aliases, definition FROM job_roles WHERE key = ?`, c).
			Scan(&jr.ID, &jr.Key, &jr.Display, &jr.Industry, &jr.Department, &jr.Aliases, &jr.Definition)
		if err == nil {
			return jr, true
		}
	}
	return JobRoleEntry{}, false
}
