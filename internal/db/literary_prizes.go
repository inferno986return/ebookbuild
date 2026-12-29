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

//go:embed literary_prizes.tsv.gz
var literaryPrizesGzip []byte

// LiteraryPrize represents an international, regional, national, or genre literary award
// stored in Studio's dedicated literary_prizes SQLite table (rendering the Literary Prize Card).
type LiteraryPrize struct {
	ID          int64  `json:"id"`
	Key         string `json:"key"`
	Display     string `json:"display"`
	Scope       string `json:"scope"`       // International | Regional | National | Genre | Indie / Small Press
	Region      string `json:"region"`      // e.g. Worldwide (Sweden), United Kingdom & Ireland, Italy, Norway, Malta, Esperantujo
	Founded     string `json:"founded"`     // Year founded (e.g. "1901", "1969")
	Eligibility string `json:"eligibility"` // Language, publisher/indie eligibility, or translation rules
	PrizeValue  string `json:"prizeValue"`  // Typical monetary award / prestige note
	Definition  string `json:"definition"`
}

const literaryPrizesSchemaVersion = "prizes-v1"

var (
	prizesSeedMu   sync.Mutex
	prizesReadyDBs sync.Map // *Store -> bool
)

func (s *Store) ensureLiteraryPrizesSeeded() error {
	if s == nil || s.db == nil {
		return fmt.Errorf("database not open")
	}
	if _, ok := prizesReadyDBs.Load(s); ok {
		return nil
	}
	prizesSeedMu.Lock()
	defer prizesSeedMu.Unlock()
	if _, ok := prizesReadyDBs.Load(s); ok {
		return nil
	}

	var ver string
	_ = s.db.QueryRow(`SELECT value FROM settings WHERE key = 'literary_prizes_version'`).Scan(&ver)
	if ver == literaryPrizesSchemaVersion {
		var cnt int
		if err := s.db.QueryRow(`SELECT COUNT(*) FROM literary_prizes`).Scan(&cnt); err == nil && cnt >= 50 {
			prizesReadyDBs.Store(s, true)
			return nil
		}
	}

	const recreate = `
DROP TABLE IF EXISTS literary_prizes;
CREATE TABLE literary_prizes (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	key TEXT NOT NULL UNIQUE,
	display TEXT NOT NULL,
	scope TEXT NOT NULL DEFAULT 'International',
	region TEXT NOT NULL DEFAULT '',
	founded TEXT NOT NULL DEFAULT '',
	eligibility TEXT NOT NULL DEFAULT '',
	prize_value TEXT NOT NULL DEFAULT '',
	definition TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_prizes_scope ON literary_prizes(scope);
CREATE INDEX IF NOT EXISTS idx_prizes_region ON literary_prizes(region);
`
	if _, err := s.db.Exec(recreate); err != nil {
		return err
	}

	gz, err := gzip.NewReader(bytes.NewReader(literaryPrizesGzip))
	if err != nil {
		return fmt.Errorf("open embedded literary_prizes gzip: %w", err)
	}
	defer gz.Close()

	tx, err := s.db.Begin()
	if err != nil {
		return err
	}
	defer func() { _ = tx.Rollback() }()

	stmt, err := tx.Prepare(`INSERT OR IGNORE INTO literary_prizes (key, display, scope, region, founded, eligibility, prize_value, definition) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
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
	_, _ = tx.Exec(`INSERT INTO settings (key, value) VALUES ('literary_prizes_version', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value`, literaryPrizesSchemaVersion)
	if err := tx.Commit(); err != nil {
		return err
	}
	prizesReadyDBs.Store(s, true)
	return nil
}

// SourceBadge returns the standardized badge for Literary Prize Cards.
func (p LiteraryPrize) SourceBadge() string {
	return "Literary Prize · " + p.Scope
}

// FormatDictionaryDefinition formats the structured [PRIZE|...] marker recognized by reader-overlays.js.
func (p LiteraryPrize) FormatDictionaryDefinition() string {
	return fmt.Sprintf("[PRIZE|%s|%s|%s|%s|%s] %s",
		p.Scope,
		p.Region,
		p.Founded,
		p.Eligibility,
		p.PrizeValue,
		p.Definition,
	)
}

// LookupLiteraryPrize resolves an international, regional, national, or genre literary prize in SQLite.
func (s *Store) LookupLiteraryPrize(rawWord string) (LiteraryPrize, bool) {
	if s == nil || s.db == nil {
		return LiteraryPrize{}, false
	}
	if err := s.ensureLiteraryPrizesSeeded(); err != nil {
		return LiteraryPrize{}, false
	}
	w := strings.ToLower(strings.TrimSpace(rawWord))
	w = strings.Trim(w, "()[]\"'“”‘’,;:!?")
	if w == "" {
		return LiteraryPrize{}, false
	}
	candidates := []string{w}
	norm := strings.ReplaceAll(w, "’", "'")
	if norm != w {
		candidates = append(candidates, norm)
	}
	if strings.HasPrefix(w, "the ") {
		candidates = append(candidates, strings.TrimPrefix(w, "the "))
	}

	var lp LiteraryPrize
	for _, c := range candidates {
		err := s.db.QueryRow(`SELECT id, key, display, scope, region, founded, eligibility, prize_value, definition FROM literary_prizes WHERE key = ?`, c).
			Scan(&lp.ID, &lp.Key, &lp.Display, &lp.Scope, &lp.Region, &lp.Founded, &lp.Eligibility, &lp.PrizeValue, &lp.Definition)
		if err == nil {
			return lp, true
		}
	}
	return LiteraryPrize{}, false
}
