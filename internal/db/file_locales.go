package db

import (
	"fmt"
	"strings"
)

// FileLocale stores a per-file spelling/localisation override (e.g., en-US for stories, en-GB for commentaries).
type FileLocale struct {
	ProjectPath string `json:"projectPath"`
	RelPath     string `json:"relPath"`
	Locale      string `json:"locale"` // en-GB | en-US | fr | es | it | de | eo | grc | auto
}

func (s *Store) ensureFileLocalesSchema() error {
	if s == nil || s.db == nil {
		return fmt.Errorf("database not open")
	}
	_, err := s.db.Exec(`
CREATE TABLE IF NOT EXISTS project_file_locales (
	project_path TEXT NOT NULL,
	rel_path TEXT NOT NULL,
	locale TEXT NOT NULL,
	updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
	PRIMARY KEY (project_path, rel_path)
);
`)
	return err
}

func normRelFilePath(p string) string {
	return strings.TrimPrefix(strings.ReplaceAll(strings.TrimSpace(p), "\\", "/"), "./")
}

// SetFileLocale persists a per-file locale override (pass "" or "auto" to clear the override).
func (s *Store) SetFileLocale(projectPath, relPath, locale string) error {
	if err := s.ensureFileLocalesSchema(); err != nil {
		return err
	}
	pp := strings.TrimSpace(projectPath)
	rp := normRelFilePath(relPath)
	loc := strings.TrimSpace(locale)
	if pp == "" || rp == "" {
		return fmt.Errorf("project and file path required")
	}
	if loc == "" || strings.EqualFold(loc, "auto") {
		_, err := s.db.Exec(`DELETE FROM project_file_locales WHERE project_path = ? AND rel_path = ?`, pp, rp)
		return err
	}
	_, err := s.db.Exec(`
INSERT INTO project_file_locales (project_path, rel_path, locale, updated_at)
VALUES (?, ?, ?, CURRENT_TIMESTAMP)
ON CONFLICT(project_path, rel_path) DO UPDATE SET locale = excluded.locale, updated_at = CURRENT_TIMESTAMP
`, pp, rp, loc)
	return err
}

// ListProjectFileLocales returns a map of relPath -> locale for the given project.
func (s *Store) ListProjectFileLocales(projectPath string) (map[string]string, error) {
	out := map[string]string{}
	if err := s.ensureFileLocalesSchema(); err != nil {
		return out, err
	}
	rows, err := s.db.Query(`SELECT rel_path, locale FROM project_file_locales WHERE project_path = ?`, strings.TrimSpace(projectPath))
	if err != nil {
		return out, err
	}
	defer rows.Close()
	for rows.Next() {
		var rp, loc string
		if err := rows.Scan(&rp, &loc); err == nil {
			out[rp] = loc
		}
	}
	return out, nil
}
