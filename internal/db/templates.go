package db

import (
	"fmt"
	"strings"
	"time"
)

// SharedPageTemplate represents a reusable XHTML/Markdown page (e.g. About the Author,
// Imprint Page, Publisher Page, Indicia, Also By) stored in SQLite and shared across all book projects.
type SharedPageTemplate struct {
	ID              int64  `json:"id"`
	Name            string `json:"name"`
	Slug            string `json:"slug"`
	Category        string `json:"category"`        // Author Bio | Imprint | Publisher | Indicia / Colophon | Back Matter | Front Matter | Custom
	DefaultFilename string `json:"defaultFilename"` // e.g. abouttheauthor.xhtml
	Language        string `json:"language"`        // e.g. en-GB
	Description     string `json:"description"`
	Content         string `json:"content"`
	UpdatedAt       string `json:"updatedAt"`
}

func (s *Store) migratePageTemplates() error {
	const ddl = `
CREATE TABLE IF NOT EXISTS shared_page_templates (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	name TEXT NOT NULL,
	slug TEXT NOT NULL UNIQUE,
	category TEXT NOT NULL DEFAULT 'Custom',
	default_filename TEXT NOT NULL DEFAULT 'page.xhtml',
	language TEXT NOT NULL DEFAULT 'en-GB',
	description TEXT NOT NULL DEFAULT '',
	content TEXT NOT NULL,
	updated_at TEXT NOT NULL
);`
	if _, err := s.db.Exec(ddl); err != nil {
		return err
	}

	var cnt int
	if err := s.db.QueryRow(`SELECT COUNT(*) FROM shared_page_templates`).Scan(&cnt); err == nil && cnt == 0 {
		now := time.Now().UTC().Format(time.RFC3339)
		seeds := []SharedPageTemplate{
			{
				Name:            "About the Author",
				Slug:            "about-the-author",
				Category:        "Author Bio",
				DefaultFilename: "abouttheauthor.xhtml",
				Language:        "en-GB",
				Description:     "Reusable author biography template with portrait placeholder, subheadings (Early life, Writing career, Later years), and citation block.",
				Content: `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="{{LANG}}" lang="{{LANG}}">
<head>
	<meta charset="UTF-8" />
	<link href="{{CSS_HREF}}" rel="stylesheet" type="text/css" />
	<title>About the Author</title>
</head>

<body>
	<h1 class="heading">About the Author</h1>

	<p class="center top"><img src="images/author-portrait.jpg" alt="Portrait of {{AUTHOR}}" /></p>
	<p class="caption">Portrait of {{AUTHOR}}.</p>

	<h2 id="early-life" class="subheading">Early life</h2>
	<p class="noindent top">{{AUTHOR}} was born in …</p>
		<p>Continuation paragraph indented with two tabs.</p>

	<h2 id="writing-career" class="subheading">Writing career</h2>
	<p class="noindent top">Notable works and editions…</p>

	<hr />
	<p class="noindent ref top"><a id="ref-1" href="#cit-1">1.</a> Archival reference note.</p>
</body>
</html>
`,
			},
			{
				Name:            "Imprint Page (Catalogue & Series)",
				Slug:            "imprint-page",
				Category:        "Imprint",
				DefaultFilename: "imprint.xhtml",
				Language:        "en-GB",
				Description:     "Shared imprint catalogue page listing every edition in an imprint or author collection.",
				Content: `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="{{LANG}}" lang="{{LANG}}">
<head>
	<meta charset="UTF-8" />
	<link href="{{CSS_HREF}}" rel="stylesheet" type="text/css" />
	<title>About the Imprint</title>
</head>

<body>
	<h1 class="heading">About the Imprint</h1>

	<p class="noindent top">Published under the {{PUBLISHER}} imprint to preserve overlooked literary classics and carefully edited modern editions.</p>

	<h2 id="editions" class="subheading">Published Editions</h2>
	<ul class="author">
		<li><i>{{TITLE}}</i> — {{AUTHOR}}</li>
	</ul>
</body>
</html>
`,
			},
			{
				Name:            "Publisher Page (Motley Press)",
				Slug:            "publisher-motley-press",
				Category:        "Publisher",
				DefaultFilename: "motleypress.xhtml",
				Language:        "en-GB",
				Description:     "Standard micropublisher colophon & house page shared across every book in your catalogue.",
				Content: `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="{{LANG}}" lang="{{LANG}}">
<head>
	<meta charset="UTF-8" />
	<link href="{{CSS_HREF}}" rel="stylesheet" type="text/css" />
	<title>{{PUBLISHER}}</title>
</head>

<body>
	<h1 class="heading">{{PUBLISHER}}</h1>

	<p class="noindent top">{{PUBLISHER}} is an independent micropublisher dedicated to durable digital and print editions crafted with scholarly care, semantic XHTML, and fine typography.</p>
		<p>Built with Ebookbuild Studio.</p>
</body>
</html>
`,
			},
			{
				Name:            "Indicia & Copyright Page",
				Slug:            "indicia-copyright",
				Category:        "Indicia / Colophon",
				DefaultFilename: "indicia.xhtml",
				Language:        "en-GB",
				Description:     "Standard front-matter copyright, ISBN, CIP/Dewey, edition history, and colophon page.",
				Content: `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="{{LANG}}" lang="{{LANG}}">
<head>
	<meta charset="UTF-8" />
	<link href="{{CSS_HREF}}" rel="stylesheet" type="text/css" />
	<title>Indicia</title>
</head>

<body>
	<h1 class="heading">{{TITLE}}</h1>

	<p class="noindent top">Published by {{PUBLISHER}}</p>
	<p class="noindent">Copyright © {{YEAR}} {{AUTHOR}}. All rights reserved.</p>
	<p class="noindent top">ISBN: {{ISBN}}</p>
	<p class="noindent">First digital edition.</p>
</body>
</html>
`,
			},
			{
				Name:            "Also by the Author",
				Slug:            "also-by-the-author",
				Category:        "Back Matter",
				DefaultFilename: "alsobytheauthor.xhtml",
				Language:        "en-GB",
				Description:     "Clean cross-promotion back-matter page listing other books by the same author.",
				Content: `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="{{LANG}}" lang="{{LANG}}">
<head>
	<meta charset="UTF-8" />
	<link href="{{CSS_HREF}}" rel="stylesheet" type="text/css" />
	<title>Also by {{AUTHOR}}</title>
</head>

<body>
	<h1 class="heading">Also by {{AUTHOR}}</h1>

	<ul class="author">
		<li><i>{{TITLE}}</i></li>
	</ul>
</body>
</html>
`,
			},
		}
		for _, t := range seeds {
			_, _ = s.db.Exec(`
				INSERT OR IGNORE INTO shared_page_templates (name, slug, category, default_filename, language, description, content, updated_at)
				VALUES (?, ?, ?, ?, ?, ?, ?, ?)
			`, t.Name, t.Slug, t.Category, t.DefaultFilename, t.Language, t.Description, t.Content, now)
		}
	}
	return nil
}

func slugifyTemplateName(s string) string {
	s = strings.ToLower(strings.TrimSpace(s))
	var b strings.Builder
	prevDash := false
	for _, r := range s {
		if (r >= 'a' && r <= 'z') || (r >= '0' && r <= '9') {
			b.WriteRune(r)
			prevDash = false
		} else if !prevDash && b.Len() > 0 {
			b.WriteRune('-')
			prevDash = true
		}
	}
	out := strings.Trim(b.String(), "-")
	if out == "" {
		out = fmt.Sprintf("template-%d", time.Now().Unix())
	}
	return out
}

func (s *Store) ListPageTemplates() ([]SharedPageTemplate, error) {
	rows, err := s.db.Query(`
		SELECT id, name, slug, category, default_filename, language, description, content, updated_at
		FROM shared_page_templates
		ORDER BY category ASC, name ASC
	`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := make([]SharedPageTemplate, 0, 16)
	for rows.Next() {
		var t SharedPageTemplate
		if err := rows.Scan(&t.ID, &t.Name, &t.Slug, &t.Category, &t.DefaultFilename, &t.Language, &t.Description, &t.Content, &t.UpdatedAt); err != nil {
			return nil, err
		}
		out = append(out, t)
	}
	return out, rows.Err()
}

func (s *Store) GetPageTemplate(id int64) (SharedPageTemplate, error) {
	var t SharedPageTemplate
	err := s.db.QueryRow(`
		SELECT id, name, slug, category, default_filename, language, description, content, updated_at
		FROM shared_page_templates WHERE id = ?
	`, id).Scan(&t.ID, &t.Name, &t.Slug, &t.Category, &t.DefaultFilename, &t.Language, &t.Description, &t.Content, &t.UpdatedAt)
	return t, err
}

func (s *Store) UpsertPageTemplate(t SharedPageTemplate) (SharedPageTemplate, error) {
	t.Name = strings.TrimSpace(t.Name)
	if t.Name == "" {
		return t, fmt.Errorf("template name is required")
	}
	if strings.TrimSpace(t.Slug) == "" {
		t.Slug = slugifyTemplateName(t.Name)
	}
	if strings.TrimSpace(t.Category) == "" {
		t.Category = "Custom"
	}
	if strings.TrimSpace(t.DefaultFilename) == "" {
		t.DefaultFilename = t.Slug + ".xhtml"
	}
	if strings.TrimSpace(t.Language) == "" {
		t.Language = "en-GB"
	}
	t.UpdatedAt = time.Now().UTC().Format(time.RFC3339)

	if t.ID > 0 {
		_, err := s.db.Exec(`
			UPDATE shared_page_templates
			SET name=?, slug=?, category=?, default_filename=?, language=?, description=?, content=?, updated_at=?
			WHERE id=?
		`, t.Name, t.Slug, t.Category, t.DefaultFilename, t.Language, t.Description, t.Content, t.UpdatedAt, t.ID)
		return t, err
	}

	res, err := s.db.Exec(`
		INSERT INTO shared_page_templates (name, slug, category, default_filename, language, description, content, updated_at)
		VALUES (?, ?, ?, ?, ?, ?, ?, ?)
		ON CONFLICT(slug) DO UPDATE SET
			name=excluded.name, category=excluded.category, default_filename=excluded.default_filename,
			language=excluded.language, description=excluded.description, content=excluded.content, updated_at=excluded.updated_at
	`, t.Name, t.Slug, t.Category, t.DefaultFilename, t.Language, t.Description, t.Content, t.UpdatedAt)
	if err != nil {
		return t, err
	}
	if id, err := res.LastInsertId(); err == nil && id > 0 {
		t.ID = id
	} else {
		_ = s.db.QueryRow(`SELECT id FROM shared_page_templates WHERE slug = ?`, t.Slug).Scan(&t.ID)
	}
	return t, nil
}

func (s *Store) DeletePageTemplate(id int64) error {
	_, err := s.db.Exec(`DELETE FROM shared_page_templates WHERE id = ?`, id)
	return err
}
