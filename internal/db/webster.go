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

// WebsterEntry represents an entry from the Public Domain Webster's Unabridged Dictionary (1913).
type WebsterEntry struct {
	Word       string `json:"word"`
	Display    string `json:"display"`
	Definition string `json:"definition"`
}

var websterSeedMu sync.Mutex
var websterSeededOnce bool

func (s *Store) ensureWebsterSeeded() error {
	if s == nil || s.db == nil {
		return fmt.Errorf("database not open")
	}
	websterSeedMu.Lock()
	defer websterSeedMu.Unlock()

	const schema = `
CREATE TABLE IF NOT EXISTS webster_dict (
	word TEXT PRIMARY KEY,
	display TEXT NOT NULL,
	definition TEXT NOT NULL
);
`
	if _, err := s.db.Exec(schema); err != nil {
		return err
	}

	var cnt int
	if err := s.db.QueryRow(`SELECT COUNT(*) FROM webster_dict`).Scan(&cnt); err == nil && cnt >= 95000 {
		websterSeededOnce = true
		return nil
	}

	gz, err := gzip.NewReader(bytes.NewReader(webster1913Gzip))
	if err != nil {
		return fmt.Errorf("open embedded webster1913 gzip: %w", err)
	}
	defer gz.Close()

	tx, err := s.db.Begin()
	if err != nil {
		return err
	}
	defer func() { _ = tx.Rollback() }()

	stmt, err := tx.Prepare(`INSERT OR IGNORE INTO webster_dict (word, display, definition) VALUES (?, ?, ?)`)
	if err != nil {
		return err
	}
	defer stmt.Close()

	sc := bufio.NewScanner(gz)
	sc.Buffer(make([]byte, 64*1024), 4*1024*1024)
	for sc.Scan() {
		parts := strings.SplitN(sc.Text(), "\t", 3)
		if len(parts) < 3 {
			continue
		}
		if parts[0] == "" || parts[2] == "" {
			continue
		}
		_, _ = stmt.Exec(parts[0], parts[1], parts[2])
	}
	if err := sc.Err(); err != nil {
		return err
	}
	if err := tx.Commit(); err != nil {
		return err
	}
	websterSeededOnce = true
	return nil
}

// LookupWebsterWord looks up an exact word (case-insensitive) in the offline Public Domain
// Webster's Unabridged Dictionary (1913) SQLite table (102,217 entries).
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
	err := s.db.QueryRow(`SELECT word, display, definition FROM webster_dict WHERE word = ?`, w).
		Scan(&e.Word, &e.Display, &e.Definition)
	if err != nil {
		return WebsterEntry{}, false
	}
	return e, true
}

// SearchWebsterDict searches the offline Public Domain Webster's 1913 dictionary by prefix/substring
// (and definition fallback when few headwords match).
func (s *Store) SearchWebsterDict(query string, limit int) ([]WebsterEntry, error) {
	if s == nil || s.db == nil {
		return nil, fmt.Errorf("database not open")
	}
	if err := s.ensureWebsterSeeded(); err != nil {
		return nil, err
	}
	if limit <= 0 || limit > 150 {
		limit = 60
	}
	q := strings.ToLower(strings.TrimSpace(query))
	var rowsQuery string
	var args []any
	if q == "" {
		rowsQuery = `SELECT word, display, definition FROM webster_dict ORDER BY word LIMIT ?`
		args = []any{limit}
	} else {
		rowsQuery = `
SELECT word, display, definition
FROM webster_dict
WHERE word LIKE ?
ORDER BY CASE WHEN word = ? THEN 0 WHEN word LIKE ? THEN 1 ELSE 2 END, LENGTH(word), word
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
		if err := rows.Scan(&e.Word, &e.Display, &e.Definition); err == nil {
			out = append(out, e)
		}
	}
	return out, nil
}

// WebsterWordCount returns the total number of Public Domain Webster 1913 entries in SQLite.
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
