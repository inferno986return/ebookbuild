package db

import (
	"fmt"
	"path/filepath"
	"strings"
	"time"
)

// ProjectDictEntry represents a word scoped exclusively to a single EPUB project
// (character names, invented places, dialect, technical terminology) so book-specific
// vocabulary never pollutes the global studio dictionary or other projects.
type ProjectDictEntry struct {
	ID           int64  `json:"id"`
	ProjectPath  string `json:"projectPath"`
	Word         string `json:"word"`
	PartOfSpeech string `json:"partOfSpeech"`
	Definition   string `json:"definition"`
	Occurrences  int    `json:"occurrences"`
	UpdatedAt    string `json:"updatedAt"`
}

func normalizeProjectKey(p string) string {
	p = strings.TrimSpace(p)
	if p == "" {
		return ""
	}
	return filepath.Clean(p)
}

func (s *Store) migrateProjectDictionary() error {
	schema := `
CREATE TABLE IF NOT EXISTS project_dictionary (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	project_path TEXT NOT NULL,
	word TEXT NOT NULL,
	part_of_speech TEXT NOT NULL DEFAULT 'term',
	definition TEXT NOT NULL DEFAULT '',
	occurrences INTEGER NOT NULL DEFAULT 1,
	updated_at TEXT NOT NULL,
	UNIQUE(project_path, word)
);
CREATE INDEX IF NOT EXISTS idx_proj_dict_path ON project_dictionary(project_path);
CREATE INDEX IF NOT EXISTS idx_proj_dict_word ON project_dictionary(LOWER(word));
`
	_, err := s.db.Exec(schema)
	return err
}

func (s *Store) ListProjectWords(projectPath, query string) ([]ProjectDictEntry, error) {
	pk := normalizeProjectKey(projectPath)
	if pk == "" {
		return []ProjectDictEntry{}, nil
	}
	q := strings.TrimSpace(query)
	var (
		rows interface {
			Next() bool
			Scan(...any) error
			Close() error
		}
		err error
	)
	if q == "" {
		rows, err = s.db.Query(
			`SELECT id, project_path, word, part_of_speech, definition, occurrences, updated_at
			 FROM project_dictionary WHERE project_path = ? ORDER BY LOWER(word) ASC LIMIT 1000`, pk)
	} else {
		like := "%" + strings.ToLower(q) + "%"
		rows, err = s.db.Query(
			`SELECT id, project_path, word, part_of_speech, definition, occurrences, updated_at
			 FROM project_dictionary
			 WHERE project_path = ? AND (LOWER(word) LIKE ? OR LOWER(definition) LIKE ? OR LOWER(part_of_speech) LIKE ?)
			 ORDER BY occurrences DESC, LOWER(word) ASC LIMIT 500`, pk, like, like, like)
	}
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := []ProjectDictEntry{}
	for rows.Next() {
		var e ProjectDictEntry
		if err := rows.Scan(&e.ID, &e.ProjectPath, &e.Word, &e.PartOfSpeech, &e.Definition, &e.Occurrences, &e.UpdatedAt); err == nil {
			out = append(out, e)
		}
	}
	return out, nil
}

func (s *Store) LookupProjectWord(projectPath, word string) (DictionaryEntry, bool) {
	pk := normalizeProjectKey(projectPath)
	w := strings.ToLower(strings.TrimSpace(word))
	if pk == "" || w == "" {
		return DictionaryEntry{}, false
	}
	var e DictionaryEntry
	err := s.db.QueryRow(
		`SELECT word, part_of_speech, definition FROM project_dictionary WHERE project_path = ? AND LOWER(word) = ? LIMIT 1`,
		pk, w,
	).Scan(&e.Word, &e.PartOfSpeech, &e.Definition)
	if err != nil {
		return DictionaryEntry{}, false
	}
	e.Source = "project"
	return e, true
}

func (s *Store) SaveProjectWord(projectPath, word, pos, def string, occurrences int) error {
	pk := normalizeProjectKey(projectPath)
	w := strings.TrimSpace(word)
	if pk == "" {
		return fmt.Errorf("project path is required")
	}
	if w == "" {
		return fmt.Errorf("word is required")
	}
	if strings.TrimSpace(pos) == "" {
		pos = "project-term"
	}
	if occurrences <= 0 {
		occurrences = 1
	}
	now := time.Now().UTC().Format(time.RFC3339)
	_, err := s.db.Exec(
		`INSERT INTO project_dictionary (project_path, word, part_of_speech, definition, occurrences, updated_at)
		 VALUES (?, ?, ?, ?, ?, ?)
		 ON CONFLICT(project_path, word) DO UPDATE SET
		   part_of_speech = excluded.part_of_speech,
		   definition = CASE WHEN excluded.definition != '' THEN excluded.definition ELSE project_dictionary.definition END,
		   occurrences = MAX(project_dictionary.occurrences, excluded.occurrences),
		   updated_at = excluded.updated_at`,
		pk, strings.ToLower(w), strings.TrimSpace(pos), strings.TrimSpace(def), occurrences, now,
	)
	return err
}

func (s *Store) SaveProjectWordsBatch(projectPath string, entries []ProjectDictEntry) (int, error) {
	pk := normalizeProjectKey(projectPath)
	if pk == "" {
		return 0, fmt.Errorf("project path is required")
	}
	tx, err := s.db.Begin()
	if err != nil {
		return 0, err
	}
	defer func() { _ = tx.Rollback() }()
	stmt, err := tx.Prepare(
		`INSERT INTO project_dictionary (project_path, word, part_of_speech, definition, occurrences, updated_at)
		 VALUES (?, ?, ?, ?, ?, ?)
		 ON CONFLICT(project_path, word) DO UPDATE SET
		   part_of_speech = excluded.part_of_speech,
		   definition = CASE WHEN excluded.definition != '' THEN excluded.definition ELSE project_dictionary.definition END,
		   occurrences = MAX(project_dictionary.occurrences, excluded.occurrences),
		   updated_at = excluded.updated_at`,
	)
	if err != nil {
		return 0, err
	}
	defer stmt.Close()
	now := time.Now().UTC().Format(time.RFC3339)
	saved := 0
	for _, e := range entries {
		w := strings.ToLower(strings.TrimSpace(e.Word))
		if w == "" {
			continue
		}
		pos := strings.TrimSpace(e.PartOfSpeech)
		if pos == "" {
			pos = "project-term"
		}
		occ := e.Occurrences
		if occ <= 0 {
			occ = 1
		}
		if _, err := stmt.Exec(pk, w, pos, strings.TrimSpace(e.Definition), occ, now); err == nil {
			saved++
		}
	}
	if err := tx.Commit(); err != nil {
		return 0, err
	}
	return saved, nil
}

func (s *Store) DeleteProjectWord(id int64) error {
	_, err := s.db.Exec(`DELETE FROM project_dictionary WHERE id = ?`, id)
	return err
}

func (s *Store) ClearProjectDictionary(projectPath string) error {
	pk := normalizeProjectKey(projectPath)
	if pk == "" {
		return nil
	}
	_, err := s.db.Exec(`DELETE FROM project_dictionary WHERE project_path = ?`, pk)
	return err
}
