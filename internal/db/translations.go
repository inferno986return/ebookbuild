package db

import (
	"fmt"
	"path"
	"path/filepath"
	"strings"
	"time"
)

// ProjectTranslation marks a folder inside a book project repository as a separate
// language translation (e.g. "English" and "Esperanto" inside Lilio) so word counts
// and estimated print page counts are tracked independently per edition.
type ProjectTranslation struct {
	ID           int64  `json:"id"`
	ProjectPath  string `json:"projectPath"`
	FolderPath   string `json:"folderPath"`   // relative POSIX folder path e.g. "Esperanto"
	LanguageCode string `json:"languageCode"` // e.g. "eo", "en"
	Label        string `json:"label"`        // display label e.g. "Esperanto", "English"
	UpdatedAt    string `json:"updatedAt"`
}

func normalizeRelFolder(p string) string {
	s := strings.TrimSpace(filepath.ToSlash(p))
	s = strings.Trim(s, "/")
	if s == "" || s == "." {
		return ""
	}
	return path.Clean(s)
}

func (s *Store) migrateProjectTranslations() error {
	schema := `
CREATE TABLE IF NOT EXISTS project_translations (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	project_path TEXT NOT NULL,
	folder_path TEXT NOT NULL,
	language_code TEXT NOT NULL DEFAULT '',
	label TEXT NOT NULL DEFAULT '',
	updated_at TEXT NOT NULL,
	UNIQUE(project_path, folder_path)
);
CREATE INDEX IF NOT EXISTS idx_proj_trans_path ON project_translations(project_path);
`
	_, err := s.db.Exec(schema)
	return err
}

func (s *Store) ListProjectTranslations(projectPath string) ([]ProjectTranslation, error) {
	if s == nil || s.db == nil {
		return []ProjectTranslation{}, nil
	}
	pk := normalizeProjectKey(projectPath)
	if pk == "" {
		return []ProjectTranslation{}, nil
	}
	rows, err := s.db.Query(`
		SELECT id, project_path, folder_path, language_code, label, updated_at
		FROM project_translations
		WHERE project_path = ?
		ORDER BY LOWER(label) ASC, LOWER(folder_path) ASC`, pk)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := []ProjectTranslation{}
	for rows.Next() {
		var t ProjectTranslation
		if rows.Scan(&t.ID, &t.ProjectPath, &t.FolderPath, &t.LanguageCode, &t.Label, &t.UpdatedAt) == nil {
			out = append(out, t)
		}
	}
	return out, nil
}

func (s *Store) SaveProjectTranslation(projectPath, folderPath, langCode, label string) error {
	pk := normalizeProjectKey(projectPath)
	fp := normalizeRelFolder(folderPath)
	if pk == "" || fp == "" {
		return fmt.Errorf("project path and folder path are required")
	}
	lbl := strings.TrimSpace(label)
	if lbl == "" {
		lbl = path.Base(fp)
	}
	lc := strings.ToLower(strings.TrimSpace(langCode))
	now := time.Now().UTC().Format(time.RFC3339)
	_, err := s.db.Exec(`
		INSERT INTO project_translations (project_path, folder_path, language_code, label, updated_at)
		VALUES (?, ?, ?, ?, ?)
		ON CONFLICT(project_path, folder_path) DO UPDATE SET
			language_code = excluded.language_code,
			label = excluded.label,
			updated_at = excluded.updated_at`,
		pk, fp, lc, lbl, now)
	return err
}

func (s *Store) DeleteProjectTranslation(projectPath, folderPath string) error {
	pk := normalizeProjectKey(projectPath)
	fp := normalizeRelFolder(folderPath)
	if pk == "" || fp == "" {
		return nil
	}
	_, err := s.db.Exec(`DELETE FROM project_translations WHERE project_path = ? AND folder_path = ?`, pk, fp)
	return err
}
