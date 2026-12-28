package workspace

import (
	"fmt"
	"io/fs"
	"math"
	"os"
	"path/filepath"
	"regexp"
	"sort"
	"strings"

	"github.com/inferno986return/ebookbuild/internal/epub"
)

// FileNode represents a file or folder in the Explorer tree.
type FileNode struct {
	Name      string     `json:"name"`
	Path      string     `json:"path"` // relative POSIX path inside project
	IsDir     bool       `json:"isDir"`
	Ext       string     `json:"ext"`
	Size      int64      `json:"size"`
	WordCount int        `json:"wordCount"`
	Children  []FileNode `json:"children,omitempty"`
}

// SearchMatch represents one hit from project-wide search.
type SearchMatch struct {
	File    string `json:"file"`
	Line    int    `json:"line"`
	Column  int    `json:"column"`
	Preview string `json:"preview"`
}

// TranslationFolderSpec defines one folder marked as an independent translation edition.
type TranslationFolderSpec struct {
	FolderPath   string `json:"folderPath"`
	LanguageCode string `json:"languageCode"`
	Label        string `json:"label"`
}

// TranslationFolderStats tracks independent word & estimated page counts for a marked translation folder.
type TranslationFolderStats struct {
	FolderPath     string `json:"folderPath"`
	LanguageCode   string `json:"languageCode"`
	Label          string `json:"label"`
	TotalWords     int    `json:"totalWords"`
	EstimatedPages int    `json:"estimatedPages"`
	ChapterFiles   int    `json:"chapterFiles"`
}

// ProjectStats holds word count and estimated print page count for quoting,
// plus per-translation breakdown when folders are marked as separate translations.
type ProjectStats struct {
	TotalWords     int                      `json:"totalWords"`
	EstimatedPages int                      `json:"estimatedPages"`
	ChapterFiles   int                      `json:"chapterFiles"`
	AssetFiles     int                      `json:"assetFiles"`
	TrimWidthIn    float64                  `json:"trimWidthIn"`
	TrimHeightIn   float64                  `json:"trimHeightIn"`
	FormFactor     string                   `json:"formFactor"`
	Translations   []TranslationFolderStats `json:"translations,omitempty"`
}

var (
	reStripScriptStyle = regexp.MustCompile(`(?is)<(script|style)[^>]*>.*?</(script|style)>`)
	reStripHTMLTags    = regexp.MustCompile(`<[^>]+>`)
)

// SafeJoin resolves relPath inside rootDir and rejects path traversal.
func SafeJoin(rootDir, relPath string) (string, error) {
	absRoot, err := filepath.Abs(rootDir)
	if err != nil {
		return "", err
	}
	cleaned := filepath.Clean(filepath.FromSlash(relPath))
	target := filepath.Join(absRoot, cleaned)
	rel, err := filepath.Rel(absRoot, target)
	if err != nil || strings.HasPrefix(rel, "..") {
		return "", fmt.Errorf("path %q escapes workspace root", relPath)
	}
	return target, nil
}

// BuildTree scans projectDir and returns a sorted tree of files and directories.
func BuildTree(projectDir string) ([]FileNode, error) {
	return walkDir(projectDir, projectDir)
}

func walkDir(rootDir, curDir string) ([]FileNode, error) {
	entries, err := os.ReadDir(curDir)
	if err != nil {
		return nil, err
	}
	nodes := make([]FileNode, 0, len(entries))
	for _, entry := range entries {
		name := entry.Name()
		if strings.HasPrefix(name, ".") || name == "__pycache__" || name == "node_modules" {
			continue
		}
		full := filepath.Join(curDir, name)
		rel, err := filepath.Rel(rootDir, full)
		if err != nil {
			continue
		}
		info, err := entry.Info()
		if err != nil {
			continue
		}
		node := FileNode{
			Name:  name,
			Path:  filepath.ToSlash(rel),
			IsDir: entry.IsDir(),
			Size:  info.Size(),
		}
		if entry.IsDir() {
			children, err := walkDir(rootDir, full)
			if err == nil {
				node.Children = children
			}
		} else {
			node.Ext = strings.ToLower(filepath.Ext(name))
			if node.Ext == ".xhtml" || node.Ext == ".html" || node.Ext == ".md" || node.Ext == ".txt" {
				if raw, err := os.ReadFile(full); err == nil {
					node.WordCount = CountWords(string(raw), node.Ext)
				}
			}
		}
		nodes = append(nodes, node)
	}

	sort.Slice(nodes, func(i, j int) bool {
		if nodes[i].IsDir != nodes[j].IsDir {
			return nodes[i].IsDir
		}
		return NaturalLess(nodes[i].Name, nodes[j].Name)
	})
	return nodes, nil
}

// NaturalLess sorts strings with embedded numbers numerically (e.g. ch1, ch2, ch3, ch10, ch100).
func NaturalLess(a, b string) bool {
	al, bl := strings.ToLower(a), strings.ToLower(b)
	ia, ib := 0, 0
	for ia < len(al) && ib < len(bl) {
		ca, cb := al[ia], bl[ib]
		da := ca >= '0' && ca <= '9'
		db := cb >= '0' && cb <= '9'
		if da && db {
			// Compare numeric runs by value (ignoring leading zeros), then length
			sa, sb := ia, ib
			for ia < len(al) && al[ia] >= '0' && al[ia] <= '9' {
				ia++
			}
			for ib < len(bl) && bl[ib] >= '0' && bl[ib] <= '9' {
				ib++
			}
			na := strings.TrimLeft(al[sa:ia], "0")
			nb := strings.TrimLeft(bl[sb:ib], "0")
			if len(na) != len(nb) {
				return len(na) < len(nb)
			}
			if na != nb {
				return na < nb
			}
			if (ia - sa) != (ib - sb) {
				return (ia - sa) < (ib - sb)
			}
			continue
		}
		if ca != cb {
			return ca < cb
		}
		ia++
		ib++
	}
	return len(al) < len(bl)
}

// CountWords counts readable words in XHTML/HTML/Markdown/plain text.
func CountWords(content, ext string) int {
	text := content
	if ext == ".xhtml" || ext == ".html" || ext == ".htm" || ext == ".xml" {
		if idx := strings.Index(strings.ToLower(text), "<body"); idx != -1 {
			text = text[idx:]
		}
		text = reStripScriptStyle.ReplaceAllString(text, " ")
		text = reStripHTMLTags.ReplaceAllString(text, " ")
	}
	return len(strings.Fields(text))
}

// ComputeStats calculates total manuscript words and estimated print page count.
// Default 5x8 in paperback uses ~250 words/page scaled proportionally by trim area.
func ComputeStats(projectDir string, trimW, trimH float64, formFactor string) ProjectStats {
	return ComputeStatsWithTranslations(projectDir, trimW, trimH, formFactor, nil)
}

// ComputeStatsWithTranslations computes manuscript stats and tracks each marked translation
// folder's word count & estimated page count independently (e.g. English vs. Esperanto inside Lilio).
func ComputeStatsWithTranslations(projectDir string, trimW, trimH float64, formFactor string, translations []TranslationFolderSpec) ProjectStats {
	if trimW <= 0 {
		trimW = 5.0
	}
	if trimH <= 0 {
		trimH = 8.0
	}
	if formFactor == "" {
		formFactor = "paperback"
	}
	stats := ProjectStats{
		TrimWidthIn:  trimW,
		TrimHeightIn: trimH,
		FormFactor:   formFactor,
	}

	areaRatio := (trimW * trimH) / 40.0
	wordsPerPage := math.Max(120, 250.0*areaRatio)

	// Compute independent stats for each marked translation folder (scanning XHTML, HTML, Markdown & TXT)
	if len(translations) > 0 {
		tStats := make([]TranslationFolderStats, 0, len(translations))
		for _, spec := range translations {
			rel := strings.Trim(filepath.ToSlash(strings.TrimSpace(spec.FolderPath)), "/")
			if rel == "" {
				continue
			}
			fullDir, err := SafeJoin(projectDir, rel)
			if err != nil {
				continue
			}
			info, err := os.Stat(fullDir)
			if err != nil || !info.IsDir() {
				continue
			}
			lbl := strings.TrimSpace(spec.Label)
			if lbl == "" {
				lbl = filepath.Base(fullDir)
			}
			ts := TranslationFolderStats{
				FolderPath:   rel,
				LanguageCode: strings.ToLower(strings.TrimSpace(spec.LanguageCode)),
				Label:        lbl,
			}
			_ = filepath.WalkDir(fullDir, func(p string, d fs.DirEntry, werr error) error {
				if werr != nil || d.IsDir() {
					if d != nil && d.IsDir() && strings.HasPrefix(d.Name(), ".") {
						return filepath.SkipDir
					}
					return nil
				}
				if strings.HasPrefix(d.Name(), ".") || strings.EqualFold(d.Name(), "nav.xhtml") {
					return nil
				}
				ext := strings.ToLower(filepath.Ext(p))
				switch ext {
				case ".xhtml", ".html", ".htm", ".md", ".markdown", ".txt":
					ts.ChapterFiles++
					if raw, rerr := os.ReadFile(p); rerr == nil {
						ts.TotalWords += CountWords(string(raw), ext)
					}
				}
				return nil
			})
			if ts.TotalWords > 0 {
				ts.EstimatedPages = int(math.Ceil(float64(ts.TotalWords) / wordsPerPage))
			}
			tStats = append(tStats, ts)
		}
		stats.Translations = tStats
	}

	contentRoot := projectDir
	if meta, err := epub.LoadMetadata(projectDir); err == nil {
		cand := meta.ResolveContainerDir(projectDir)
		if info, err := os.Stat(cand); err == nil && info.IsDir() {
			contentRoot = cand
		}
	}

	_ = filepath.WalkDir(contentRoot, func(p string, d fs.DirEntry, err error) error {
		if err != nil || d.IsDir() || strings.HasPrefix(d.Name(), ".") {
			return nil
		}
		ext := strings.ToLower(filepath.Ext(p))
		switch ext {
		case ".xhtml", ".html":
			if strings.EqualFold(d.Name(), "nav.xhtml") {
				return nil
			}
			stats.ChapterFiles++
			if raw, rerr := os.ReadFile(p); rerr == nil {
				stats.TotalWords += CountWords(string(raw), ext)
			}
		case ".css", ".jpg", ".jpeg", ".png", ".gif", ".svg", ".webp", ".otf", ".ttf", ".woff", ".woff2":
			stats.AssetFiles++
		}
		return nil
	})

	if stats.TotalWords > 0 {
		stats.EstimatedPages = int(math.Ceil(float64(stats.TotalWords) / wordsPerPage))
	}
	return stats
}

// Search scans text files in projectDir for query (case-insensitive).
func Search(projectDir, query string, maxResults int) ([]SearchMatch, error) {
	query = strings.TrimSpace(query)
	if query == "" {
		return []SearchMatch{}, nil
	}
	if maxResults <= 0 {
		maxResults = 200
	}
	qLower := strings.ToLower(query)
	matches := make([]SearchMatch, 0)

	searchable := map[string]bool{
		".xhtml": true, ".html": true, ".htm": true, ".css": true, ".json": true,
		".xml": true, ".opf": true, ".ncx": true, ".js": true, ".mjs": true, ".cjs": true,
		".md": true, ".markdown": true, ".txt": true, ".svg": true,
		".go": true, ".py": true, ".pyw": true,
		".pl": true, ".pm": true, ".t": true, ".pod": true,
		".vba": true, ".bas": true, ".cls": true, ".frm": true, ".vbs": true,
		".bat": true, ".cmd": true, ".sh": true, ".bash": true, ".v": true,
	}

	err := filepath.WalkDir(projectDir, func(p string, d fs.DirEntry, err error) error {
		if err != nil || d.IsDir() {
			if d != nil && d.IsDir() && (strings.HasPrefix(d.Name(), ".") || d.Name() == "__pycache__") {
				return filepath.SkipDir
			}
			return nil
		}
		if len(matches) >= maxResults {
			return filepath.SkipAll
		}
		ext := strings.ToLower(filepath.Ext(p))
		if !searchable[ext] {
			return nil
		}
		raw, rerr := os.ReadFile(p)
		if rerr != nil {
			return nil
		}
		rel, _ := filepath.Rel(projectDir, p)
		relSlash := filepath.ToSlash(rel)
		lines := strings.Split(string(raw), "\n")
		for idx, line := range lines {
			col := strings.Index(strings.ToLower(line), qLower)
			if col != -1 {
				preview := strings.TrimSpace(line)
				if len(preview) > 140 {
					preview = preview[:140] + "…"
				}
				matches = append(matches, SearchMatch{
					File:    relSlash,
					Line:    idx + 1,
					Column:  col + 1,
					Preview: preview,
				})
				if len(matches) >= maxResults {
					return filepath.SkipAll
				}
			}
		}
		return nil
	})
	return matches, err
}

// CreateStarterProject initializes a clean EPUB 3.3 book project with Motley Press styling (English default).
func CreateStarterProject(targetDir, title, author, publisher, formFactor string, trimW, trimH float64) error {
	return CreateStarterProjectWithLanguage(targetDir, title, author, publisher, formFactor, "en", trimW, trimH)
}

// CreateStarterProjectWithLanguage initializes a clean EPUB 3.3 book project in the chosen BCP-47 language
// (e.g. en-GB, en-US, pt-PT, pt-BR, pt, eo, fr, es, it, de, nb, nn, mt, cy, ga, gd, grc).
func CreateStarterProjectWithLanguage(targetDir, title, author, publisher, formFactor, language string, trimW, trimH float64) error {
	if title == "" {
		title = "Untitled Book"
	}
	if author == "" {
		author = "Author Name"
	}
	if publisher == "" {
		publisher = "Motley Press"
	}
	if formFactor == "" {
		formFactor = "paperback"
	}
	lang := strings.TrimSpace(language)
	if lang == "" {
		lang = "en"
	}
	if trimW <= 0 {
		trimW = 5.0
	}
	if trimH <= 0 {
		trimH = 8.0
	}

	tocTitle, ch1Label, ch1Sub, titlePageLabel := "Contents", "Chapter 1", "Beginning", "Title Page"
	lowLang := strings.ToLower(lang)
	switch {
	case lowLang == "pt" || strings.HasPrefix(lowLang, "pt-"):
		tocTitle, ch1Label, ch1Sub, titlePageLabel = "Índice", "Capítulo 1", "Início", "Folha de Rosto"
	case lowLang == "eo":
		tocTitle, ch1Label, ch1Sub, titlePageLabel = "Enhavo", "Ĉapitro 1", "Komenco", "Titolpaĝo"
	case lowLang == "fr" || strings.HasPrefix(lowLang, "fr-"):
		tocTitle, ch1Label, ch1Sub, titlePageLabel = "Sommaire", "Chapitre 1", "Début", "Page de titre"
	case lowLang == "es" || strings.HasPrefix(lowLang, "es-"):
		tocTitle, ch1Label, ch1Sub, titlePageLabel = "Índice", "Capítulo 1", "Comienzo", "Portada"
	case lowLang == "it" || strings.HasPrefix(lowLang, "it-"):
		tocTitle, ch1Label, ch1Sub, titlePageLabel = "Indice", "Capitolo 1", "Inizio", "Frontespizio"
	case lowLang == "de" || strings.HasPrefix(lowLang, "de-"):
		tocTitle, ch1Label, ch1Sub, titlePageLabel = "Inhalt", "Kapitel 1", "Anfang", "Titelseite"
	case lowLang == "nb" || lowLang == "nn" || lowLang == "no":
		tocTitle, ch1Label, ch1Sub, titlePageLabel = "Innhold", "Kapittel 1", "Begynnelse", "Tittelside"
	case lowLang == "mt":
		tocTitle, ch1Label, ch1Sub, titlePageLabel = "Werrej", "Kapitlu 1", "Bidu", "Paġna tat-Titlu"
	}

	dirs := []string{
		filepath.Join(targetDir, "META-INF"),
		filepath.Join(targetDir, "OEBPS", "styles"),
		filepath.Join(targetDir, "OEBPS", "images"),
		filepath.Join(targetDir, "OEBPS", "fonts"),
	}
	for _, d := range dirs {
		if err := os.MkdirAll(d, 0o755); err != nil {
			return err
		}
	}

	if err := os.WriteFile(filepath.Join(targetDir, "mimetype"), []byte("application/epub+zip"), 0o644); err != nil {
		return err
	}

	containerXML := `<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles>
    <rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/>
  </rootfiles>
</container>
`
	if err := os.WriteFile(filepath.Join(targetDir, "META-INF", "container.xml"), []byte(containerXML), 0o644); err != nil {
		return err
	}

	css := `/* Ebookbuild Studio — Motley Press Default Stylesheet */
body {
	font-family: "Source Serif 4", "Literata", Georgia, serif;
	line-height: 1.55;
	margin: 1.2em;
	color: #1a1a1a;
}

h1.heading {
	font-size: 1.7em;
	font-weight: bold;
	text-align: center;
	color: #000000;
	margin-top: 0.2em;
	margin-bottom: 1em;
}

h2.heading {
	font-size: 1.5em;
	font-weight: normal;
	text-align: center;
	color: #D31F26;
	font-variant: small-caps;
	margin-top: 0.5em;
	margin-bottom: 0.4em;
}

p {
	text-indent: 1.5em;
	margin-top: 0;
	margin-bottom: 0.35em;
	text-align: justify;
}

/* Indentation resets when there is a margin or block element above */
p.noindent,
p.first,
p.top,
p.top2,
p.top3,
h1 + p,
h2 + p,
h3 + p,
hr + p,
blockquote + p,
figure + p {
	text-indent: 0;
}

.top  { margin-top: 1em; }
.top2 { margin-top: 2em; }
.top3 { margin-top: 3em; }

span.initial {
	float: left;
	font-weight: bold;
	font-size: 3.6em;
	line-height: 0.8em;
	margin-bottom: 0.08em;
	margin-right: 0.1em;
	vertical-align: baseline;
	color: #D31F26;
}

span.sc {
	font-variant: small-caps;
	letter-spacing: 0.04em;
}
`
	if err := os.WriteFile(filepath.Join(targetDir, "OEBPS", "styles", "stylesheet.css"), []byte(css), 0o644); err != nil {
		return err
	}

	titlePage := fmt.Sprintf(`<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="%s" lang="%s">
<head>
	<meta charset="utf-8"/>
	<title>%s</title>
	<link rel="stylesheet" type="text/css" href="styles/stylesheet.css"/>
</head>

<body>
	<h1 class="heading">%s</h1>

	<h2 class="heading">%s</h2>

	<p class="noindent top3" style="text-align:center;">%s</p>
</body>
</html>
`, lang, lang, title, title, author, publisher)
	if err := os.WriteFile(filepath.Join(targetDir, "OEBPS", "title.xhtml"), []byte(titlePage), 0o644); err != nil {
		return err
	}

	ch1 := fmt.Sprintf(`<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="%s" lang="%s">
<head>
	<meta charset="utf-8"/>
	<title>%s</title>
	<link rel="stylesheet" type="text/css" href="styles/stylesheet.css"/>
</head>

<body>
	<h1 class="heading">%s</h1>

	<h2 class="heading">%s</h2>

	<p class="noindent"><span class="initial">I</span><span class="sc">t begins here on</span> this page. Edit this XHTML chapter in Ebookbuild Studio and watch the live EPUB preview update as you craft your edition for %s.</p>
		<p>Continuation paragraphs are indented with two tabs in the XHTML source and carry a standard first-line indent in print and e-readers.</p>
		<p>Use the Metadata &amp; Print panel to configure ISBNs, form factor (default 5×8 in), and EPUB 2.0.1 or 3.3 build targets.</p>

	<p class="noindent top">When a margin sits above a paragraph, both the source indentation and the CSS first-line indent reset cleanly.</p>
		<p>Subsequent paragraphs after the break resume their two-tab source indentation automatically.</p>
</body>
</html>
`, lang, lang, ch1Label, ch1Label, ch1Sub, publisher)
	if err := os.WriteFile(filepath.Join(targetDir, "OEBPS", "chapter1.xhtml"), []byte(ch1), 0o644); err != nil {
		return err
	}

	slug := strings.Map(func(r rune) rune {
		if (r >= 'a' && r <= 'z') || (r >= 'A' && r <= 'Z') || (r >= '0' && r <= '9') {
			return r
		}
		return -1
	}, title)
	if slug == "" {
		slug = "Book"
	}

	meta := &epub.Metadata{
		ContainerFolder:  "OEBPS",
		CSSFolder:        "styles",
		ImagesFolder:     "images",
		FontsFolder:      "fonts",
		FileName:         slug,
		EpubVersion:      "3.3",
		TextPresentation: "Reflowable",
		Layout:           &epub.Layout{Type: "Reflowable"},
		EnableNcx:        true,
		NavDocFile:       "nav.xhtml",
		TocTitle:         tocTitle,
		LastModified:     true,
		OpfName:          "content.opf",
		CompressionLevel: 9,
		EnableChecksums:  true,
		MD5:              true,
		SHA256:           true,
		SHA512:           true,
		Title:            title,
		TitleShort:       title,
		Creator1:         author,
		Creator1Role:     "aut",
		Publisher:        publisher,
		ISBN:             "-",
		Language:         lang,
		Rights:           "All rights reserved",
		EnableGuide:      true,
		StartReadingFile: "chapter1.xhtml",
		StartReadingPage: ch1Label,
		Print: &epub.PrintSpec{
			FormFactor:   formFactor,
			TrimWidthIn:  trimW,
			TrimHeightIn: trimH,
		},
		Pages: []epub.Page{
			{PageName: titlePageLabel, FileName: "title.xhtml"},
			{PageName: ch1Label, FileName: "chapter1.xhtml"},
		},
	}
	return epub.SaveMetadata(targetDir, meta)
}
