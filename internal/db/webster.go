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

//go:embed webster1913.tsv.gz
var webster1913Gzip []byte

// WebsterEntry represents an entry from Studio's debulked Modern English Dictionary & Thesaurus
// (Open English WordNet 2026 multi-POS + UK/US IPA + Synonyms/Antonyms + concise Webster 1913 fallback).
type WebsterEntry struct {
	Word       string `json:"word"`
	Display    string `json:"display"`
	Pos        string `json:"pos"`
	Source     string `json:"source"`
	Definition string `json:"definition"`
	Synonyms   string `json:"synonyms,omitempty"`
	Antonyms   string `json:"antonyms,omitempty"`
}

const modernDictSchemaVersion = "oewn2026-v23"

var (
	websterSeedMu    sync.Mutex
	websterReadyDBs  sync.Map // *Store -> bool (lock-free fast path for <0.2ms lookups!)
)

func (s *Store) ensureWebsterSeeded() error {
	if s == nil || s.db == nil {
		return fmt.Errorf("database not open")
	}
	if _, ok := websterReadyDBs.Load(s); ok {
		return nil
	}
	websterSeedMu.Lock()
	defer websterSeedMu.Unlock()
	if _, ok := websterReadyDBs.Load(s); ok {
		return nil
	}

	// Ensure custom_dictionary also carries synonyms & antonyms columns on existing DBs
	_, _ = s.db.Exec(`ALTER TABLE custom_dictionary ADD COLUMN synonyms TEXT NOT NULL DEFAULT ''`)
	_, _ = s.db.Exec(`ALTER TABLE custom_dictionary ADD COLUMN antonyms TEXT NOT NULL DEFAULT ''`)

	var ver string
	_ = s.db.QueryRow(`SELECT value FROM settings WHERE key = 'modern_en_dict_version'`).Scan(&ver)
	if ver == modernDictSchemaVersion {
		var cnt int
		if err := s.db.QueryRow(`SELECT COUNT(*) FROM webster_dict`).Scan(&cnt); err == nil && cnt >= 100000 {
			websterReadyDBs.Store(s, true)
			return nil
		}
	}

	const recreate = `
DROP TABLE IF EXISTS webster_dict;
CREATE TABLE webster_dict (
	word TEXT PRIMARY KEY,
	display TEXT NOT NULL,
	pos TEXT NOT NULL DEFAULT '',
	source TEXT NOT NULL DEFAULT 'OEWN 2026',
	definition TEXT NOT NULL,
	synonyms TEXT NOT NULL DEFAULT '',
	antonyms TEXT NOT NULL DEFAULT ''
);
`
	if _, err := s.db.Exec(recreate); err != nil {
		return err
	}

	gz, err := gzip.NewReader(bytes.NewReader(webster1913Gzip))
	if err != nil {
		return fmt.Errorf("open embedded modern English dict gzip: %w", err)
	}
	defer gz.Close()

	tx, err := s.db.Begin()
	if err != nil {
		return err
	}
	defer func() { _ = tx.Rollback() }()

	stmt, err := tx.Prepare(`INSERT OR IGNORE INTO webster_dict (word, display, pos, source, definition, synonyms, antonyms) VALUES (?, ?, ?, ?, ?, ?, ?)`)
	if err != nil {
		return err
	}
	defer stmt.Close()

	sc := bufio.NewScanner(gz)
	sc.Buffer(make([]byte, 64*1024), 4*1024*1024)
	for sc.Scan() {
		parts := strings.SplitN(sc.Text(), "\t", 7)
		if len(parts) < 5 {
			continue
		}
		if parts[0] == "" || parts[4] == "" {
			continue
		}
		syn, ant := "", ""
		if len(parts) >= 6 {
			syn = parts[5]
		}
		if len(parts) >= 7 {
			ant = parts[6]
		}
		_, _ = stmt.Exec(parts[0], parts[1], parts[2], parts[3], parts[4], syn, ant)
	}
	if err := sc.Err(); err != nil {
		return err
	}
	_, _ = tx.Exec(`INSERT INTO settings (key, value) VALUES ('modern_en_dict_version', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value`, modernDictSchemaVersion)
	if err := tx.Commit(); err != nil {
		return err
	}
	websterReadyDBs.Store(s, true)
	return nil
}

// WarmModernDictionary pre-seeds the modern English dictionary + thesaurus in the background
// at startup so interactive hover/selection lookups in the editor respond in <0.2ms.
func (s *Store) WarmModernDictionary() {
	_ = s.ensureWebsterSeeded()
	_ = s.ensureBrandsSeeded()
}

// LookupWebsterWord looks up an exact word (case-insensitive) in Studio's offline Modern English Dictionary
// & Thesaurus (OEWN 2026 + concise Webster 1913 fallback).
func (s *Store) LookupWebsterWord(word string) (WebsterEntry, bool) {
	if s == nil || s.db == nil {
		return WebsterEntry{}, false
	}
	w := strings.ToLower(strings.TrimSpace(word))
	if w == "" {
		return WebsterEntry{}, false
	}
	if err := s.ensureWebsterSeeded(); err != nil {
		return WebsterEntry{}, false
	}
	var e WebsterEntry
	err := s.db.QueryRow(`SELECT word, display, pos, source, definition, synonyms, antonyms FROM webster_dict WHERE word = ?`, w).
		Scan(&e.Word, &e.Display, &e.Pos, &e.Source, &e.Definition, &e.Synonyms, &e.Antonyms)
	if err != nil {
		return WebsterEntry{}, false
	}
	return e, true
}

// SearchWebsterDict searches Studio's offline Modern English Dictionary & Thesaurus by prefix/substring.
func (s *Store) SearchWebsterDict(query string, limit int) ([]WebsterEntry, error) {
	if s == nil || s.db == nil {
		return nil, fmt.Errorf("database not open")
	}
	if err := s.ensureWebsterSeeded(); err != nil {
		return nil, err
	}
	if limit <= 0 || limit > 200 {
		limit = 60
	}
	q := strings.ToLower(strings.TrimSpace(query))
	var rowsQuery string
	var args []any
	if q == "" {
		rowsQuery = `SELECT word, display, pos, source, definition, synonyms, antonyms FROM webster_dict WHERE word GLOB '[a-z]*' ORDER BY word ASC LIMIT ?`
		args = []any{limit}
	} else if strings.HasPrefix(q, "alpha:") {
		letter := strings.TrimSpace(strings.TrimPrefix(q, "alpha:"))
		if len(letter) > 0 {
			rowsQuery = `SELECT word, display, pos, source, definition, synonyms, antonyms FROM webster_dict WHERE word LIKE ? ORDER BY word ASC LIMIT ?`
			args = []any{letter + "%", limit}
		} else {
			rowsQuery = `SELECT word, display, pos, source, definition, synonyms, antonyms FROM webster_dict WHERE word GLOB '[a-z]*' ORDER BY word ASC LIMIT ?`
			args = []any{limit}
		}
	} else if strings.HasPrefix(q, "cat:") {
		rest := strings.TrimPrefix(q, "cat:")
		cat := rest
		sub := ""
		if idx := strings.Index(rest, "|"); idx >= 0 {
			cat = rest[:idx]
			sub = strings.TrimSpace(rest[idx+1:])
		}
		cond := "1=1"
		switch cat {
		case "chem":
			cond = `(definition LIKE '[CHEM|%' OR LOWER(source) LIKE '%chem%' OR LOWER(source) LIKE '%iupac%')`
		case "elements":
			cond = `definition LIKE '[ELEM|%'`
		case "pharma":
			cond = `(LOWER(source) LIKE '%who eml%' OR LOWER(source) LIKE '%pharma%' OR LOWER(pos) LIKE '%drug%' OR LOWER(pos) LIKE '%medicine%')`
		case "pokedex":
			cond = `definition LIKE '[POKEDEX|%'`
		case "tes":
			cond = `definition LIKE '[TES|%'`
		case "fallout":
			cond = `definition LIKE '[FALLOUT|%'`
		case "astro":
			cond = `definition LIKE '[ASTRO|%'`
		case "acronyms":
			cond = `definition LIKE '[ACRONYM|%'`
		case "firearms":
			cond = `definition LIKE '[FIREARM|%'`
		case "gaming":
			cond = `(definition LIKE '[TES|%' OR definition LIKE '[FALLOUT|%' OR definition LIKE '[FICTION|%' OR LOWER(source) LIKE '%elder scrolls%' OR LOWER(source) LIKE '%fallout%' OR LOWER(source) LIKE '%fictional%')`
		case "lit":
			cond = `(LOWER(pos) LIKE '%play%' OR LOWER(pos) LIKE '%author%' OR LOWER(pos) LIKE '%artist%' OR LOWER(source) LIKE '%sauce%' OR LOWER(source) LIKE '%culinary%' OR LOWER(source) LIKE '%loanword%' OR LOWER(source) LIKE '%literature%' OR LOWER(source) LIKE '%japanese%' OR LOWER(source) LIKE '%korean%')`
		}
		if sub != "" {
			if strings.HasPrefix(sub, "alpha:") {
				l := strings.TrimPrefix(sub, "alpha:")
				rowsQuery = `SELECT word, display, pos, source, definition, synonyms, antonyms FROM webster_dict WHERE ` + cond + ` AND word LIKE ? ORDER BY word ASC LIMIT ?`
				args = []any{l + "%", limit}
			} else {
				rowsQuery = `SELECT word, display, pos, source, definition, synonyms, antonyms FROM webster_dict WHERE ` + cond + ` AND (word LIKE ? OR LOWER(display) LIKE ?) ORDER BY word ASC LIMIT ?`
				args = []any{"%" + sub + "%", "%" + sub + "%", limit}
			}
		} else {
			rowsQuery = `SELECT word, display, pos, source, definition, synonyms, antonyms FROM webster_dict WHERE ` + cond + ` ORDER BY word ASC LIMIT ?`
			args = []any{limit}
		}
	} else {
		rowsQuery = `
SELECT word, display, pos, source, definition, synonyms, antonyms
FROM webster_dict
WHERE word LIKE ?
ORDER BY CASE WHEN word = ? THEN 0 WHEN word LIKE ? THEN 1 ELSE 2 END, CASE WHEN source = 'OEWN 2026' THEN 0 ELSE 1 END, LENGTH(word), word
LIMIT ?`
		args = []any{"%" + q + "%", q, q + "%", limit}
	}
	rows, err := s.db.Query(rowsQuery, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := make([]WebsterEntry, 0, limit)
	for rows.Next() {
		var e WebsterEntry
		if err := rows.Scan(&e.Word, &e.Display, &e.Pos, &e.Source, &e.Definition, &e.Synonyms, &e.Antonyms); err == nil {
			out = append(out, e)
		}
	}
	return out, nil
}

// WebsterWordCount returns the total number of Modern English Dictionary entries in SQLite.
func (s *Store) WebsterWordCount() int {
	if s == nil || s.db == nil {
		return 0
	}
	if err := s.ensureWebsterSeeded(); err != nil {
		return 0
	}
	var cnt int
	_ = s.db.QueryRow(`SELECT COUNT(*) FROM webster_dict`).Scan(&cnt)
	return cnt
}
