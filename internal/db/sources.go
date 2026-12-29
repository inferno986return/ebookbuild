package db

import (
	"context"
	"encoding/json"
	"fmt"
	"html"
	"io"
	"net/http"
	"net/url"
	"os"
	"path/filepath"
	"regexp"
	"sort"
	"strings"
	"time"
)

// ResearchSource represents a structured Zotero/Readeck-style bibliographic source + optional offline web snapshot.
type ResearchSource struct {
	ID             int64  `json:"id"`
	ProjectPath    string `json:"projectPath"`
	CiteKey        string `json:"citeKey"`
	ItemType       string `json:"itemType"` // webpage | book | newspaper-article | journal-article | encyclopedia | archival-record | manuscript | letter | interview
	Title          string `json:"title"`
	Author         string `json:"author"`
	ContainerTitle string `json:"containerTitle"` // Newspaper, Journal, Website, or Book title
	Publisher      string `json:"publisher"`
	Year           string `json:"year"`
	DatePublished  string `json:"datePublished"`
	Pages          string `json:"pages"`
	Volume         string `json:"volume"`
	Issue          string `json:"issue"`
	URL            string `json:"url"`
	ArchiveURL     string `json:"archiveUrl"`
	AccessedDate   string `json:"accessedDate"`
	ISBN           string `json:"isbn"`
	DOI            string `json:"doi"`
	Tags           string `json:"tags"`
	Notes          string `json:"notes"`
	SnapshotText   string `json:"snapshotText"`
	CitedIn        string `json:"citedIn"` // comma-separated chapter filenames
	CreatedAt      string `json:"createdAt"`
	UpdatedAt      string `json:"updatedAt"`
}

// BibliographySyncResult describes the outcome of generating/updating root bibliography.md.
type BibliographySyncResult struct {
	FilePath    string `json:"filePath"`
	SourceCount int    `json:"sourceCount"`
	Style       string `json:"style"`
}

func (s *Store) ensureResearchSourcesTable() error {
	_, err := s.db.Exec(`
		CREATE TABLE IF NOT EXISTS research_sources (
			id              INTEGER PRIMARY KEY AUTOINCREMENT,
			project_path    TEXT NOT NULL DEFAULT '',
			cite_key        TEXT NOT NULL DEFAULT '',
			item_type       TEXT NOT NULL DEFAULT 'webpage',
			title           TEXT NOT NULL DEFAULT '',
			author          TEXT NOT NULL DEFAULT '',
			container_title TEXT NOT NULL DEFAULT '',
			publisher       TEXT NOT NULL DEFAULT '',
			year            TEXT NOT NULL DEFAULT '',
			date_published  TEXT NOT NULL DEFAULT '',
			pages           TEXT NOT NULL DEFAULT '',
			volume          TEXT NOT NULL DEFAULT '',
			issue           TEXT NOT NULL DEFAULT '',
			url             TEXT NOT NULL DEFAULT '',
			archive_url     TEXT NOT NULL DEFAULT '',
			accessed_date   TEXT NOT NULL DEFAULT '',
			isbn            TEXT NOT NULL DEFAULT '',
			doi             TEXT NOT NULL DEFAULT '',
			tags            TEXT NOT NULL DEFAULT '',
			notes           TEXT NOT NULL DEFAULT '',
			snapshot_text   TEXT NOT NULL DEFAULT '',
			cited_in        TEXT NOT NULL DEFAULT '',
			created_at      TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
			updated_at      TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
		);
		CREATE INDEX IF NOT EXISTS idx_research_sources_proj ON research_sources(project_path);
		CREATE INDEX IF NOT EXISTS idx_research_sources_key ON research_sources(cite_key);
	`)
	return err
}

func normalizeSourceProjectPath(p string) string {
	p = strings.TrimSpace(p)
	if p == "" {
		return ""
	}
	return filepath.Clean(p)
}

func makeCiteKey(author, year, title string) string {
	first := ""
	if a := strings.TrimSpace(author); a != "" {
		parts := strings.Fields(strings.Split(a, ",")[0])
		if len(parts) > 0 {
			first = parts[len(parts)-1]
		}
	}
	if first == "" {
		words := strings.Fields(title)
		if len(words) > 0 {
			first = words[0]
		} else {
			first = "source"
		}
	}
	reNonAlnum := regexp.MustCompile(`[^a-z0-9]+`)
	slugA := reNonAlnum.ReplaceAllString(strings.ToLower(first), "")
	if slugA == "" {
		slugA = "ref"
	}
	yr := regexp.MustCompile(`\d{4}`).FindString(year)
	if yr == "" {
		yr = time.Now().Format("2006")
	}
	titleSlug := ""
	for _, w := range strings.Fields(strings.ToLower(title)) {
		c := reNonAlnum.ReplaceAllString(w, "")
		if len(c) >= 4 && c != "the" && c != "from" && c != "with" && c != "about" {
			titleSlug = c
			break
		}
	}
	if titleSlug != "" && titleSlug != slugA {
		return fmt.Sprintf("%s-%s-%s", slugA, yr, titleSlug)
	}
	return fmt.Sprintf("%s-%s", slugA, yr)
}

// ListResearchSources returns sources for a project (or all global/project sources when query is filtered).
func (s *Store) ListResearchSources(projectPath, query string) ([]ResearchSource, error) {
	if err := s.ensureResearchSourcesTable(); err != nil {
		return nil, err
	}
	proj := normalizeSourceProjectPath(projectPath)
	q := strings.TrimSpace(query)
	var args []any
	where := []string{}
	if proj != "" {
		where = append(where, "(project_path = ? OR project_path = '')")
		args = append(args, proj)
	}
	if q != "" {
		like := "%" + q + "%"
		where = append(where, "(title LIKE ? OR author LIKE ? OR cite_key LIKE ? OR container_title LIKE ? OR url LIKE ? OR notes LIKE ? OR tags LIKE ? OR snapshot_text LIKE ?)")
		args = append(args, like, like, like, like, like, like, like, like)
	}
	sqlStr := `SELECT id, project_path, cite_key, item_type, title, author, container_title, publisher,
		year, date_published, pages, volume, issue, url, archive_url, accessed_date, isbn, doi,
		tags, notes, snapshot_text, cited_in, created_at, updated_at
		FROM research_sources`
	if len(where) > 0 {
		sqlStr += " WHERE " + strings.Join(where, " AND ")
	}
	sqlStr += " ORDER BY CASE WHEN project_path = ? THEN 0 ELSE 1 END, LOWER(COALESCE(NULLIF(author,''), title)) ASC, id DESC"
	args = append(args, proj)

	rows, err := s.db.Query(sqlStr, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	out := []ResearchSource{}
	for rows.Next() {
		var r ResearchSource
		if err := rows.Scan(
			&r.ID, &r.ProjectPath, &r.CiteKey, &r.ItemType, &r.Title, &r.Author, &r.ContainerTitle,
			&r.Publisher, &r.Year, &r.DatePublished, &r.Pages, &r.Volume, &r.Issue,
			&r.URL, &r.ArchiveURL, &r.AccessedDate, &r.ISBN, &r.DOI,
			&r.Tags, &r.Notes, &r.SnapshotText, &r.CitedIn, &r.CreatedAt, &r.UpdatedAt,
		); err != nil {
			continue
		}
		out = append(out, r)
	}
	return out, nil
}

// SaveResearchSource inserts or updates a ResearchSource in SQLite.
func (s *Store) SaveResearchSource(src ResearchSource) (*ResearchSource, error) {
	if err := s.ensureResearchSourcesTable(); err != nil {
		return nil, err
	}
	src.ProjectPath = normalizeSourceProjectPath(src.ProjectPath)
	if strings.TrimSpace(src.ItemType) == "" {
		src.ItemType = "webpage"
	}
	if strings.TrimSpace(src.CiteKey) == "" {
		src.CiteKey = makeCiteKey(src.Author, src.Year+src.DatePublished, src.Title)
	}
	if strings.TrimSpace(src.AccessedDate) == "" && strings.TrimSpace(src.URL) != "" {
		src.AccessedDate = time.Now().Format("2006-01-02")
	}
	now := time.Now().UTC().Format(time.RFC3339)

	if src.ID > 0 {
		_, err := s.db.Exec(`
			UPDATE research_sources SET
				project_path=?, cite_key=?, item_type=?, title=?, author=?, container_title=?, publisher=?,
				year=?, date_published=?, pages=?, volume=?, issue=?, url=?, archive_url=?, accessed_date=?,
				isbn=?, doi=?, tags=?, notes=?, snapshot_text=?, cited_in=?, updated_at=?
			WHERE id=?`,
			src.ProjectPath, src.CiteKey, src.ItemType, src.Title, src.Author, src.ContainerTitle, src.Publisher,
			src.Year, src.DatePublished, src.Pages, src.Volume, src.Issue, src.URL, src.ArchiveURL, src.AccessedDate,
			src.ISBN, src.DOI, src.Tags, src.Notes, src.SnapshotText, src.CitedIn, now, src.ID,
		)
		if err != nil {
			return nil, err
		}
		src.UpdatedAt = now
		return &src, nil
	}

	res, err := s.db.Exec(`
		INSERT INTO research_sources (
			project_path, cite_key, item_type, title, author, container_title, publisher,
			year, date_published, pages, volume, issue, url, archive_url, accessed_date,
			isbn, doi, tags, notes, snapshot_text, cited_in, created_at, updated_at
		) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
		src.ProjectPath, src.CiteKey, src.ItemType, src.Title, src.Author, src.ContainerTitle, src.Publisher,
		src.Year, src.DatePublished, src.Pages, src.Volume, src.Issue, src.URL, src.ArchiveURL, src.AccessedDate,
		src.ISBN, src.DOI, src.Tags, src.Notes, src.SnapshotText, src.CitedIn, now, now,
	)
	if err != nil {
		return nil, err
	}
	id, _ := res.LastInsertId()
	src.ID = id
	src.CreatedAt = now
	src.UpdatedAt = now
	return &src, nil
}

// DeleteResearchSource deletes a source by ID.
func (s *Store) DeleteResearchSource(id int64) error {
	if err := s.ensureResearchSourcesTable(); err != nil {
		return err
	}
	_, err := s.db.Exec(`DELETE FROM research_sources WHERE id = ?`, id)
	return err
}

// FormatCitation formats a ResearchSource in the chosen editorial style:
// "wikipedia" (Citational), "chicago" (Notes & Bibliography), "harvard" (Author-Date), or "mhra".
func FormatCitation(r ResearchSource, style string) string {
	st := strings.ToLower(strings.TrimSpace(style))
	author := strings.TrimSpace(r.Author)
	title := strings.TrimSpace(r.Title)
	container := strings.TrimSpace(r.ContainerTitle)
	pub := strings.TrimSpace(r.Publisher)
	yr := strings.TrimSpace(r.Year)
	dt := strings.TrimSpace(r.DatePublished)
	if yr == "" && len(dt) >= 4 {
		yr = regexp.MustCompile(`\d{4}`).FindString(dt)
	}
	dateDisp := dt
	if dateDisp == "" {
		dateDisp = yr
	}

	var parts []string
	switch st {
	case "harvard":
		if author != "" {
			if yr != "" {
				parts = append(parts, fmt.Sprintf("%s (%s)", author, yr))
			} else {
				parts = append(parts, author)
			}
		} else if yr != "" {
			parts = append(parts, fmt.Sprintf("(%s)", yr))
		}
		if title != "" {
			if r.ItemType == "book" {
				parts = append(parts, fmt.Sprintf("*%s*", title))
			} else {
				parts = append(parts, fmt.Sprintf("‘%s’", title))
			}
		}
		if container != "" {
			parts = append(parts, fmt.Sprintf("*%s*", container))
		}
		if pub != "" {
			parts = append(parts, pub)
		}
		if r.Pages != "" {
			parts = append(parts, "pp. "+r.Pages)
		}
	case "chicago":
		if author != "" {
			parts = append(parts, author)
		}
		if title != "" {
			if r.ItemType == "book" {
				parts = append(parts, fmt.Sprintf("*%s*", title))
			} else {
				parts = append(parts, fmt.Sprintf("“%s”", title))
			}
		}
		if container != "" {
			parts = append(parts, fmt.Sprintf("*%s*", container))
		}
		if pub != "" && dateDisp != "" {
			parts = append(parts, fmt.Sprintf("(%s, %s)", pub, dateDisp))
		} else if dateDisp != "" {
			parts = append(parts, dateDisp)
		} else if pub != "" {
			parts = append(parts, pub)
		}
		if r.Pages != "" {
			parts = append(parts, r.Pages)
		}
	case "mhra":
		if author != "" {
			parts = append(parts, author)
		}
		if title != "" {
			if r.ItemType == "book" {
				parts = append(parts, fmt.Sprintf("*%s*", title))
			} else {
				parts = append(parts, fmt.Sprintf("‘%s’", title))
			}
		}
		if container != "" {
			parts = append(parts, fmt.Sprintf("*%s*", container))
		}
		if pub != "" || dateDisp != "" {
			parts = append(parts, fmt.Sprintf("(%s)", strings.Trim(strings.Join([]string{pub, dateDisp}, ", "), ", ")))
		}
		if r.Pages != "" {
			parts = append(parts, "p. "+r.Pages)
		}
	default: // wikipedia / citational
		if author != "" {
			parts = append(parts, author)
		}
		if dateDisp != "" {
			parts = append(parts, dateDisp)
		}
		if title != "" {
			if r.ItemType == "book" {
				parts = append(parts, fmt.Sprintf("*%s*", title))
			} else {
				parts = append(parts, fmt.Sprintf("“%s”", title))
			}
		}
		if container != "" {
			parts = append(parts, fmt.Sprintf("*%s*", container))
		}
		if pub != "" {
			parts = append(parts, pub)
		}
		if r.Pages != "" {
			parts = append(parts, "pp. "+r.Pages)
		}
	}

	line := strings.Join(parts, ", ")
	if line != "" && !strings.HasSuffix(line, ".") {
		line += "."
	}
	if r.ISBN != "" {
		line += fmt.Sprintf(" ISBN %s.", r.ISBN)
	}
	if r.DOI != "" {
		line += fmt.Sprintf(" DOI: %s.", r.DOI)
	}
	if r.URL != "" {
		line += fmt.Sprintf(" Available at: <%s>", r.URL)
		if r.AccessedDate != "" {
			line += fmt.Sprintf(" (accessed %s)", r.AccessedDate)
		}
		if r.ArchiveURL != "" {
			line += fmt.Sprintf(" [archived: <%s>]", r.ArchiveURL)
		}
		line += "."
	}
	return strings.TrimSpace(line)
}

// GenerateProjectBibliographyMD writes/overwrites <projectDir>/bibliography.md with an explicit
// auto-generated warning banner, formatted references, archive links, and chapter citation index.
func (s *Store) GenerateProjectBibliographyMD(projectDir, projectName, style string) (*BibliographySyncResult, error) {
	proj := normalizeSourceProjectPath(projectDir)
	if proj == "" {
		return nil, fmt.Errorf("no open project directory")
	}
	if style == "" {
		style = "chicago"
	}
	sources, err := s.ListResearchSources(proj, "")
	if err != nil {
		return nil, err
	}
	// Filter strictly to project-scoped sources (plus any global source explicitly cited in this project)
	projSources := make([]ResearchSource, 0, len(sources))
	for _, r := range sources {
		if r.ProjectPath == proj || strings.TrimSpace(r.CitedIn) != "" {
			projSources = append(projSources, r)
		}
	}
	sort.Slice(projSources, func(i, j int) bool {
		ai := strings.ToLower(strings.TrimSpace(projSources[i].Author))
		if ai == "" {
			ai = strings.ToLower(strings.TrimSpace(projSources[i].Title))
		}
		aj := strings.ToLower(strings.TrimSpace(projSources[j].Author))
		if aj == "" {
			aj = strings.ToLower(strings.TrimSpace(projSources[j].Title))
		}
		if ai != aj {
			return ai < aj
		}
		return projSources[i].ID < projSources[j].ID
	})

	var b strings.Builder
	b.WriteString("<!--\n")
	b.WriteString("  ========================================================================\n")
	b.WriteString("  AUTO-GENERATED FILE — DO NOT EDIT MANUALLY!\n")
	b.WriteString("  This bibliography is automatically maintained by Ebookbuild Studio from\n")
	b.WriteString("  the project's SQLite Dynamic Sources & Citations database.\n")
	b.WriteString("  Any manual edits to this file will be overwritten on the next sync.\n")
	b.WriteString("  To add, edit, archive, or reformat citations, use the Sources panel.\n")
	b.WriteString("  ========================================================================\n")
	b.WriteString("-->\n\n")

	if projectName == "" {
		projectName = filepath.Base(proj)
	}
	b.WriteString(fmt.Sprintf("# Bibliography — %s\n\n", projectName))
	b.WriteString("> **Warning:** This file (`bibliography.md`) is **auto-generated** by Ebookbuild Studio. Do not edit it directly; manage sources via the **Sources & Bibliography** panel (`Ctrl+Alt+C`) so SQLite, chapter footnotes, and this file stay in sync.\n\n")
	b.WriteString(fmt.Sprintf("- **Citation Style:** `%s`\n", style))
	b.WriteString(fmt.Sprintf("- **Tracked Sources:** %d\n", len(projSources)))
	b.WriteString(fmt.Sprintf("- **Last Synced:** %s\n\n", time.Now().Format("2006-01-02 15:04:05")))

	if len(projSources) == 0 {
		b.WriteString("_No project sources recorded yet. Clip a URL, look up an ISBN, or add a source in the Sources & Bibliography panel._\n")
	} else {
		b.WriteString("## Works Cited & Archival Sources\n\n")
		for idx, r := range projSources {
			b.WriteString(fmt.Sprintf("%d. **[`%s`]** (%s) %s\n", idx+1, r.CiteKey, r.ItemType, FormatCitation(r, style)))
			if strings.TrimSpace(r.CitedIn) != "" {
				b.WriteString(fmt.Sprintf("   - *Cited in:* `%s`\n", strings.TrimSpace(r.CitedIn)))
			}
			if strings.TrimSpace(r.Notes) != "" {
				b.WriteString(fmt.Sprintf("   - *Editorial Note:* %s\n", strings.ReplaceAll(strings.TrimSpace(r.Notes), "\n", " ")))
			}
			if strings.TrimSpace(r.SnapshotText) != "" {
				b.WriteString(fmt.Sprintf("   - *Offline Snapshot:* %d characters archived locally in SQLite\n", len(r.SnapshotText)))
			}
		}
	}

	outPath := filepath.Join(proj, "bibliography.md")
	if err := os.WriteFile(outPath, []byte(b.String()), 0o644); err != nil {
		return nil, err
	}
	return &BibliographySyncResult{
		FilePath:    outPath,
		SourceCount: len(projSources),
		Style:       style,
	}, nil
}

// ClipWebURLSource performs a Readeck-style offline web clip + Wayback Machine check, returning a pre-filled ResearchSource.
func ClipWebURLSource(rawURL string) (*ResearchSource, error) {
	uStr := strings.TrimSpace(rawURL)
	if uStr == "" {
		return nil, fmt.Errorf("URL is required")
	}
	if !strings.HasPrefix(uStr, "http://") && !strings.HasPrefix(uStr, "https://") {
		uStr = "https://" + uStr
	}
	parsed, err := url.Parse(uStr)
	if err != nil || parsed.Host == "" {
		return nil, fmt.Errorf("invalid URL: %s", rawURL)
	}

	client := &http.Client{Timeout: 12 * time.Second}
	ctx, cancel := context.WithTimeout(context.Background(), 12*time.Second)
	defer cancel()

	src := &ResearchSource{
		ItemType:       "webpage",
		URL:            uStr,
		ContainerTitle: strings.TrimPrefix(parsed.Host, "www."),
		AccessedDate:   time.Now().Format("2006-01-02"),
	}

	req, err := http.NewRequestWithContext(ctx, http.MethodGet, uStr, nil)
	if err == nil {
		req.Header.Set("User-Agent", "EbookbuildStudio/1.0 (+https://github.com/inferno986return/ebookbuild; research clipper)")
		req.Header.Set("Accept", "text/html,application/xhtml+xml,text/plain;q=0.9,*/*;q=0.8")
		if resp, rerr := client.Do(req); rerr == nil {
			defer resp.Body.Close()
			if body, berr := io.ReadAll(io.LimitReader(resp.Body, 1500*1024)); berr == nil {
				htmlStr := string(body)
				extractWebMetadata(htmlStr, src)
				src.SnapshotText = extractReadableText(htmlStr, 18000)
			}
		}
	}

	// Best-effort Wayback Machine snapshot availability check
	wbURL := "https://archive.org/wayback/available?url=" + url.QueryEscape(uStr)
	if wreq, werr := http.NewRequestWithContext(ctx, http.MethodGet, wbURL, nil); werr == nil {
		wreq.Header.Set("User-Agent", "EbookbuildStudio/1.0")
		if wresp, derr := client.Do(wreq); derr == nil {
			defer wresp.Body.Close()
			var wb struct {
				ArchivedSnapshots struct {
					Closest struct {
						Available bool   `json:"available"`
						URL       string `json:"url"`
					} `json:"closest"`
				} `json:"archived_snapshots"`
			}
			if json.NewDecoder(io.LimitReader(wresp.Body, 64*1024)).Decode(&wb) == nil && wb.ArchivedSnapshots.Closest.Available {
				src.ArchiveURL = wb.ArchivedSnapshots.Closest.URL
			}
		}
	}

	if src.Title == "" {
		src.Title = parsed.Host + parsed.Path
	}
	src.CiteKey = makeCiteKey(src.Author, src.Year+src.DatePublished, src.Title)
	return src, nil
}

// LookupISBNSource performs a Zotero-style Magic Wand lookup via Open Library for an ISBN.
func LookupISBNSource(rawISBN string) (*ResearchSource, error) {
	clean := regexp.MustCompile(`[^0-9Xx]`).ReplaceAllString(strings.TrimSpace(rawISBN), "")
	if len(clean) != 10 && len(clean) != 13 {
		return nil, fmt.Errorf("enter a valid 10- or 13-digit ISBN")
	}
	client := &http.Client{Timeout: 10 * time.Second}
	apiURL := fmt.Sprintf("https://openlibrary.org/api/books?bibkeys=ISBN:%s&format=json&jscmd=data", clean)
	req, _ := http.NewRequest(http.MethodGet, apiURL, nil)
	req.Header.Set("User-Agent", "EbookbuildStudio/1.0")
	resp, err := client.Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()
	var data map[string]struct {
		Title      string `json:"title"`
		Subtitle   string `json:"subtitle"`
		URL        string `json:"url"`
		PublishDt  string `json:"publish_date"`
		Authors    []struct{ Name string `json:"name"` } `json:"authors"`
		Publishers []struct{ Name string `json:"name"` } `json:"publishers"`
	}
	if err := json.NewDecoder(io.LimitReader(resp.Body, 256*1024)).Decode(&data); err != nil {
		return nil, err
	}
	entry, ok := data["ISBN:"+clean]
	if !ok || entry.Title == "" {
		return nil, fmt.Errorf("no Open Library record found for ISBN %s", clean)
	}
	title := entry.Title
	if entry.Subtitle != "" {
		title += ": " + entry.Subtitle
	}
	authors := make([]string, 0, len(entry.Authors))
	for _, a := range entry.Authors {
		if a.Name != "" {
			authors = append(authors, a.Name)
		}
	}
	pub := ""
	if len(entry.Publishers) > 0 {
		pub = entry.Publishers[0].Name
	}
	yr := regexp.MustCompile(`\d{4}`).FindString(entry.PublishDt)
	src := &ResearchSource{
		ItemType:      "book",
		Title:         title,
		Author:        strings.Join(authors, ", "),
		Publisher:     pub,
		Year:          yr,
		DatePublished: entry.PublishDt,
		ISBN:          strings.TrimSpace(rawISBN),
		URL:           entry.URL,
		AccessedDate:  time.Now().Format("2006-01-02"),
	}
	src.CiteKey = makeCiteKey(src.Author, src.Year, src.Title)
	return src, nil
}

// ExportSourcesBibTeX exports sources to standard BibTeX (.bib) format compatible with Zotero & LaTeX.
func ExportSourcesBibTeX(sources []ResearchSource) string {
	var b strings.Builder
	for _, r := range sources {
		bt := "misc"
		switch r.ItemType {
		case "book":
			bt = "book"
		case "journal-article", "newspaper-article":
			bt = "article"
		case "encyclopedia":
			bt = "incollection"
		}
		b.WriteString(fmt.Sprintf("@%s{%s,\n", bt, r.CiteKey))
		if r.Title != "" {
			b.WriteString(fmt.Sprintf("  title = {%s},\n", r.Title))
		}
		if r.Author != "" {
			b.WriteString(fmt.Sprintf("  author = {%s},\n", r.Author))
		}
		if r.ContainerTitle != "" {
			b.WriteString(fmt.Sprintf("  journal = {%s},\n", r.ContainerTitle))
		}
		if r.Publisher != "" {
			b.WriteString(fmt.Sprintf("  publisher = {%s},\n", r.Publisher))
		}
		if r.Year != "" {
			b.WriteString(fmt.Sprintf("  year = {%s},\n", r.Year))
		}
		if r.Pages != "" {
			b.WriteString(fmt.Sprintf("  pages = {%s},\n", r.Pages))
		}
		if r.ISBN != "" {
			b.WriteString(fmt.Sprintf("  isbn = {%s},\n", r.ISBN))
		}
		if r.DOI != "" {
			b.WriteString(fmt.Sprintf("  doi = {%s},\n", r.DOI))
		}
		if r.URL != "" {
			b.WriteString(fmt.Sprintf("  url = {%s},\n", r.URL))
		}
		if r.ArchiveURL != "" {
			b.WriteString(fmt.Sprintf("  note = {Archived at %s},\n", r.ArchiveURL))
		}
		b.WriteString("}\n\n")
	}
	return b.String()
}

var (
	reHTMLTitle   = regexp.MustCompile(`(?is)<title[^>]*>(.*?)</title>`)
	reMetaTag     = regexp.MustCompile(`(?is)<meta\s+[^>]*>`)
	reMetaName    = regexp.MustCompile(`(?i)\b(?:name|property)\s*=\s*["']([^"']+)["']`)
	reMetaContent = regexp.MustCompile(`(?i)\bcontent\s*=\s*["']([^"']+)["']`)
	reStripNoise  = regexp.MustCompile(`(?is)<(?:script|style|noscript|svg|nav|header|footer|aside)[^>]*>.*?</(?:script|style|noscript|svg|nav|header|footer|aside)>`)
	reStripAllTag = regexp.MustCompile(`(?is)<[^>]+>`)
	reMultiSpace  = regexp.MustCompile(`[ \t\f\v]+`)
	reMultiNL     = regexp.MustCompile(`\n{3,}`)
)

func extractWebMetadata(htmlStr string, src *ResearchSource) {
	if m := reHTMLTitle.FindStringSubmatch(htmlStr); len(m) > 1 {
		src.Title = strings.TrimSpace(html.UnescapeString(reStripAllTag.ReplaceAllString(m[1], "")))
	}
	for _, tag := range reMetaTag.FindAllString(htmlStr, 120) {
		nm := reMetaName.FindStringSubmatch(tag)
		cm := reMetaContent.FindStringSubmatch(tag)
		if len(nm) < 2 || len(cm) < 2 {
			continue
		}
		k := strings.ToLower(strings.TrimSpace(nm[1]))
		v := strings.TrimSpace(html.UnescapeString(cm[1]))
		if v == "" {
			continue
		}
		switch k {
		case "og:title", "citation_title":
			src.Title = v
		case "author", "article:author", "citation_author", "dc.creator":
			if src.Author == "" {
				src.Author = v
			}
		case "og:site_name", "citation_journal_title", "publisher", "dc.publisher":
			if k == "publisher" || k == "dc.publisher" {
				src.Publisher = v
			} else {
				src.ContainerTitle = v
			}
		case "article:published_time", "citation_publication_date", "date", "dc.date":
			if src.DatePublished == "" {
				src.DatePublished = v
				if yr := regexp.MustCompile(`\d{4}`).FindString(v); yr != "" {
					src.Year = yr
				}
			}
		case "citation_doi":
			src.DOI = v
		}
	}
}

func extractReadableText(htmlStr string, maxLen int) string {
	cleaned := reStripNoise.ReplaceAllString(htmlStr, "\n")
	cleaned = strings.ReplaceAll(cleaned, "</p>", "\n\n")
	cleaned = strings.ReplaceAll(cleaned, "</div>", "\n")
	cleaned = strings.ReplaceAll(cleaned, "<br", "\n<br")
	cleaned = reStripAllTag.ReplaceAllString(cleaned, " ")
	cleaned = html.UnescapeString(cleaned)
	lines := strings.Split(cleaned, "\n")
	kept := make([]string, 0, len(lines))
	for _, ln := range lines {
		ln = strings.TrimSpace(reMultiSpace.ReplaceAllString(ln, " "))
		if len(ln) >= 2 {
			kept = append(kept, ln)
		}
	}
	out := reMultiNL.ReplaceAllString(strings.Join(kept, "\n"), "\n\n")
	if len(out) > maxLen {
		out = out[:maxLen] + "\n…"
	}
	return out
}
