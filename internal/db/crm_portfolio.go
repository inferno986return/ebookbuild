package db

import (
	"database/sql"
	"strings"
	"time"
)

// CRMPortfolioItem represents a book title / edition in the micropublisher's CRM Portfolio,
// optionally linked directly to a local Ebookbuild Studio IDE project folder.
type CRMPortfolioItem struct {
	ID          int64  `json:"id"`
	Title       string `json:"title"`
	Subtitle    string `json:"subtitle"`
	Author      string `json:"author"`
	Imprint     string `json:"imprint"`
	Series      string `json:"series"`
	Language    string `json:"language"`
	Stage       string `json:"stage"` // concept | drafting | editing | typesetting | preflight | published | backlist
	Formats     string `json:"formats"`
	ISBNEpub    string `json:"isbnEpub"`
	ISBNPrint   string `json:"isbnPrint"`
	TrimSize    string `json:"trimSize"`
	RetailPrice string `json:"retailPrice"`
	UnitCost    string `json:"unitCost"`
	ReleaseDate string `json:"releaseDate"`
	Channels    string `json:"channels"`
	ProjectPath string `json:"projectPath"`
	Notes       string `json:"notes"`
	UpdatedAt   string `json:"updatedAt"`
	CreatedAt   string `json:"createdAt"`
}

// ProjectDevMetrics holds live IDE / build / task / ONIX telemetry from Studio's SQLite DB for a linked project.
type ProjectDevMetrics struct {
	ProjectID        int64  `json:"projectId"`
	WordCount        int    `json:"wordCount"`
	OpenTasks        int    `json:"openTasks"`
	DoneTasks        int    `json:"doneTasks"`
	TotalBuilds      int    `json:"totalBuilds"`
	LastBuildAt      string `json:"lastBuildAt"`
	LastBuildStatus  string `json:"lastBuildStatus"`
	LastBuildFile    string `json:"lastBuildFile"`
	ONIXRevisions    int    `json:"onixRevisions"`
	Translations     int    `json:"translations"`
	ProjectDictWords int    `json:"projectDictWords"`
}

func (s *Store) ensureCRMPortfolioTable() error {
	const ddl = `
CREATE TABLE IF NOT EXISTS crm_portfolio (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	title TEXT NOT NULL,
	subtitle TEXT NOT NULL DEFAULT '',
	author TEXT NOT NULL DEFAULT '',
	imprint TEXT NOT NULL DEFAULT '',
	series TEXT NOT NULL DEFAULT '',
	language TEXT NOT NULL DEFAULT 'en-GB',
	stage TEXT NOT NULL DEFAULT 'drafting',
	formats TEXT NOT NULL DEFAULT 'EPUB 3, 5x8 Paperback',
	isbn_epub TEXT NOT NULL DEFAULT '',
	isbn_print TEXT NOT NULL DEFAULT '',
	trim_size TEXT NOT NULL DEFAULT '5x8 in',
	retail_price TEXT NOT NULL DEFAULT '',
	unit_cost TEXT NOT NULL DEFAULT '',
	release_date TEXT NOT NULL DEFAULT '',
	channels TEXT NOT NULL DEFAULT 'Direct (DRM-Free), Google Play, Kobo, KDP, Apple Books',
	project_path TEXT NOT NULL DEFAULT '',
	notes TEXT NOT NULL DEFAULT '',
	updated_at TEXT NOT NULL DEFAULT '',
	created_at TEXT NOT NULL DEFAULT ''
);
`
	_, err := s.db.Exec(ddl)
	return err
}

func (s *Store) ListCRMPortfolio() ([]CRMPortfolioItem, error) {
	if err := s.ensureCRMPortfolioTable(); err != nil {
		return nil, err
	}
	rows, err := s.db.Query(`
		SELECT id, title, subtitle, author, imprint, series, language, stage, formats,
		       isbn_epub, isbn_print, trim_size, retail_price, unit_cost, release_date,
		       channels, project_path, notes, updated_at, created_at
		FROM crm_portfolio
		ORDER BY updated_at DESC, id DESC
	`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := make([]CRMPortfolioItem, 0)
	for rows.Next() {
		var p CRMPortfolioItem
		if err := rows.Scan(
			&p.ID, &p.Title, &p.Subtitle, &p.Author, &p.Imprint, &p.Series, &p.Language, &p.Stage, &p.Formats,
			&p.ISBNEpub, &p.ISBNPrint, &p.TrimSize, &p.RetailPrice, &p.UnitCost, &p.ReleaseDate,
			&p.Channels, &p.ProjectPath, &p.Notes, &p.UpdatedAt, &p.CreatedAt,
		); err != nil {
			return nil, err
		}
		out = append(out, p)
	}
	return out, rows.Err()
}

func (s *Store) FindCRMPortfolioByProjectPath(projectPath string) (*CRMPortfolioItem, error) {
	if err := s.ensureCRMPortfolioTable(); err != nil {
		return nil, err
	}
	norm := strings.TrimSpace(projectPath)
	if norm == "" {
		return nil, nil
	}
	var p CRMPortfolioItem
	err := s.db.QueryRow(`
		SELECT id, title, subtitle, author, imprint, series, language, stage, formats,
		       isbn_epub, isbn_print, trim_size, retail_price, unit_cost, release_date,
		       channels, project_path, notes, updated_at, created_at
		FROM crm_portfolio
		WHERE lower(project_path) = lower(?)
		LIMIT 1
	`, norm).Scan(
		&p.ID, &p.Title, &p.Subtitle, &p.Author, &p.Imprint, &p.Series, &p.Language, &p.Stage, &p.Formats,
		&p.ISBNEpub, &p.ISBNPrint, &p.TrimSize, &p.RetailPrice, &p.UnitCost, &p.ReleaseDate,
		&p.Channels, &p.ProjectPath, &p.Notes, &p.UpdatedAt, &p.CreatedAt,
	)
	if err == sql.ErrNoRows {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	return &p, nil
}

func (s *Store) SaveCRMPortfolioItem(p CRMPortfolioItem) (CRMPortfolioItem, error) {
	if err := s.ensureCRMPortfolioTable(); err != nil {
		return p, err
	}
	now := time.Now().UTC().Format(time.RFC3339)
	p.Title = strings.TrimSpace(p.Title)
	if p.Title == "" {
		p.Title = "Untitled Edition"
	}
	if strings.TrimSpace(p.Stage) == "" {
		p.Stage = "drafting"
	}
	if strings.TrimSpace(p.Language) == "" {
		p.Language = "en-GB"
	}
	p.UpdatedAt = now
	if p.ID > 0 {
		_, err := s.db.Exec(`
			UPDATE crm_portfolio
			SET title=?, subtitle=?, author=?, imprint=?, series=?, language=?, stage=?, formats=?,
			    isbn_epub=?, isbn_print=?, trim_size=?, retail_price=?, unit_cost=?, release_date=?,
			    channels=?, project_path=?, notes=?, updated_at=?
			WHERE id=?
		`, p.Title, p.Subtitle, p.Author, p.Imprint, p.Series, p.Language, p.Stage, p.Formats,
			p.ISBNEpub, p.ISBNPrint, p.TrimSize, p.RetailPrice, p.UnitCost, p.ReleaseDate,
			p.Channels, strings.TrimSpace(p.ProjectPath), p.Notes, p.UpdatedAt, p.ID)
		return p, err
	}
	p.CreatedAt = now
	res, err := s.db.Exec(`
		INSERT INTO crm_portfolio (
			title, subtitle, author, imprint, series, language, stage, formats,
			isbn_epub, isbn_print, trim_size, retail_price, unit_cost, release_date,
			channels, project_path, notes, updated_at, created_at
		) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
	`, p.Title, p.Subtitle, p.Author, p.Imprint, p.Series, p.Language, p.Stage, p.Formats,
		p.ISBNEpub, p.ISBNPrint, p.TrimSize, p.RetailPrice, p.UnitCost, p.ReleaseDate,
		p.Channels, strings.TrimSpace(p.ProjectPath), p.Notes, p.UpdatedAt, p.CreatedAt)
	if err != nil {
		return p, err
	}
	p.ID, _ = res.LastInsertId()
	return p, nil
}

func (s *Store) DeleteCRMPortfolioItem(id int64) error {
	if err := s.ensureCRMPortfolioTable(); err != nil {
		return err
	}
	_, err := s.db.Exec(`DELETE FROM crm_portfolio WHERE id = ?`, id)
	return err
}

// GetProjectDevMetrics collects live IDE telemetry (word count, Kanban tasks, build history,
// ONIX revisions, translations, and project dictionary count) for a linked project folder.
func (s *Store) GetProjectDevMetrics(projectPath string) ProjectDevMetrics {
	var m ProjectDevMetrics
	norm := strings.TrimSpace(projectPath)
	if s == nil || s.db == nil || norm == "" {
		return m
	}

	_ = s.db.QueryRow(`SELECT id, word_count FROM projects WHERE lower(path) = lower(?) LIMIT 1`, norm).Scan(&m.ProjectID, &m.WordCount)

	if m.ProjectID > 0 {
		_ = s.db.QueryRow(`SELECT COUNT(*) FROM tasks WHERE project_id = ? AND status != 'done'`, m.ProjectID).Scan(&m.OpenTasks)
		_ = s.db.QueryRow(`SELECT COUNT(*) FROM tasks WHERE project_id = ? AND status = 'done'`, m.ProjectID).Scan(&m.DoneTasks)
	}
	_ = s.db.QueryRow(`SELECT COUNT(*) FROM build_history WHERE lower(project_path) = lower(?)`, norm).Scan(&m.TotalBuilds)
	var errCount int
	if err := s.db.QueryRow(`SELECT created_at, output_file, errors_count FROM build_history WHERE lower(project_path) = lower(?) ORDER BY id DESC LIMIT 1`, norm).
		Scan(&m.LastBuildAt, &m.LastBuildFile, &errCount); err == nil {
		if errCount == 0 {
			m.LastBuildStatus = "ok"
		} else {
			m.LastBuildStatus = "errors"
		}
	}
	_ = s.db.QueryRow(`SELECT COUNT(*) FROM onix_revisions WHERE lower(project_path) = lower(?)`, norm).Scan(&m.ONIXRevisions)
	_ = s.db.QueryRow(`SELECT COUNT(*) FROM project_translations WHERE lower(project_path) = lower(?)`, norm).Scan(&m.Translations)
	_ = s.db.QueryRow(`SELECT COUNT(*) FROM project_dictionary WHERE lower(project_path) = lower(?)`, norm).Scan(&m.ProjectDictWords)
	return m
}
