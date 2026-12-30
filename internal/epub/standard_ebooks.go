package epub

import (
	"archive/zip"
	"fmt"
	"os"
	"path/filepath"
	"regexp"
	"sort"
	"strings"
	"time"
)

// =============================================================================
// STANDARD EBOOKS NATIVE WORKFLOW ENGINE
// (se create-draft · se lint · se semanticate · se build-images · se build)
// =============================================================================

type SEDraftRequest struct {
	Title        string `json:"title"`
	Author       string `json:"author"`
	Subtitle     string `json:"subtitle"`
	Producer     string `json:"producer"`
	ProducerURL  string `json:"producerUrl"`
	SourceURL    string `json:"sourceUrl"`
	Subject      string `json:"subject"`
	Description  string `json:"description"`
	Language     string `json:"language"`
}

type SELintIssue struct {
	File     string `json:"file"`
	Line     int    `json:"line"`
	Severity string `json:"severity"` // "error" | "warning"
	Code     string `json:"code"`     // SE-001 .. SE-012
	Message  string `json:"message"`
	Snippet  string `json:"snippet"`
}

type SELintReport struct {
	FilesScanned int           `json:"filesScanned"`
	Errors       int           `json:"errors"`
	Warnings     int           `json:"warnings"`
	Issues       []SELintIssue `json:"issues"`
}

type SESemanticateHit struct {
	File    string `json:"file"`
	Changes int    `json:"changes"`
	Before  string `json:"before"`
	After   string `json:"after"`
}

type SESemanticateResult struct {
	DryRun       bool               `json:"dryRun"`
	FilesChanged int                `json:"filesChanged"`
	TotalChanges int                `json:"totalChanges"`
	Hits         []SESemanticateHit `json:"hits"`
}

type SECoverResult struct {
	CoverSVG     string `json:"coverSvg"`
	TitlepageSVG string `json:"titlepageSvg"`
	SavedCover   string `json:"savedCover,omitempty"`
	SavedTitle   string `json:"savedTitle,omitempty"`
}

type SEMultiBuildResult struct {
	OutputDir      string   `json:"outputDir"`
	CompatibleEPUB string   `json:"compatibleEpub"`
	AdvancedEPUB   string   `json:"advancedEpub"`
	KoboKepub      string   `json:"koboKepub"`
	FilesPacked    int      `json:"filesPacked"`
	Notes          []string `json:"notes"`
}

func slugifySE(s string) string {
	s = strings.ToLower(strings.TrimSpace(s))
	s = regexp.MustCompile(`[^a-z0-9]+`).ReplaceAllString(s, "-")
	s = strings.Trim(s, "-")
	if s == "" {
		return "untitled"
	}
	return s
}

func escXMLText(s string) string {
	s = strings.ReplaceAll(s, "&", "&amp;")
	s = strings.ReplaceAll(s, "<", "&lt;")
	s = strings.ReplaceAll(s, ">", "&gt;")
	return s
}

// BuildStandardEbooksCoverSVG generates an authentic 1400x2100 Standard Ebooks-style cover SVG
// (museum-art backdrop + translucent charcoal lower title banner + League Spartan all-caps typography)
// plus a matching 1400x600 titlepage.svg.
func BuildStandardEbooksCoverSVG(projectDir, title, author, subtitle, artDataURL string, saveToProject bool) (*SECoverResult, error) {
	if strings.TrimSpace(title) == "" {
		title = "UNTITLED WORK"
	}
	if strings.TrimSpace(author) == "" {
		author = "ANONYMOUS"
	}
	upTitle := strings.ToUpper(strings.TrimSpace(title))
	upAuthor := strings.ToUpper(strings.TrimSpace(author))
	upSub := strings.ToUpper(strings.TrimSpace(subtitle))

	// Wrap long titles cleanly onto up to 2 lines
	titleLines := []string{upTitle}
	if len(upTitle) > 22 {
		words := strings.Fields(upTitle)
		mid := len(words) / 2
		if mid > 0 && mid < len(words) {
			titleLines = []string{strings.Join(words[:mid], " "), strings.Join(words[mid:], " ")}
		}
	}
	titleSize := 74
	if len(titleLines[0]) > 20 || (len(titleLines) > 1 && len(titleLines[1]) > 20) {
		titleSize = 58
	}

	artLayer := `<defs>
    <linearGradient id="se-bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#2c3539"/>
      <stop offset="50%" stop-color="#4a3f35"/>
      <stop offset="100%" stop-color="#1e2428"/>
    </linearGradient>
    <radialGradient id="se-glow" cx="50%" cy="34%" r="55%">
      <stop offset="0%" stop-color="#d4a359" stop-opacity="0.34"/>
      <stop offset="100%" stop-color="#1e2428" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1400" height="2100" fill="url(#se-bg)"/>
  <rect width="1400" height="2100" fill="url(#se-glow)"/>
  <rect x="64" y="64" width="1272" height="1420" fill="none" stroke="#e8dcc4" stroke-opacity="0.22" stroke-width="3"/>
  <text x="700" y="760" text-anchor="middle" fill="#e8dcc4" fill-opacity="0.18" font-family="Georgia, 'Sorts Mill Goudy', serif" font-size="34" letter-spacing="6">PUBLIC DOMAIN FINE-ART CANVAS (1400 × 2100)</text>`

	if strings.HasPrefix(strings.TrimSpace(artDataURL), "data:image/") {
		artLayer = fmt.Sprintf(`<image href="%s" x="0" y="0" width="1400" height="2100" preserveAspectRatio="xMidYMid slice"/>`, escapeXMLAttr(strings.TrimSpace(artDataURL)))
	}

	var titleSVG strings.Builder
	baseY := 1730
	if len(titleLines) == 2 {
		baseY = 1695
	}
	for i, ln := range titleLines {
		titleSVG.WriteString(fmt.Sprintf(`  <text x="700" y="%d" text-anchor="middle" fill="#ffffff" font-family="'League Spartan', 'Montserrat', 'Trebuchet MS', sans-serif" font-weight="700" font-size="%d" letter-spacing="5">%s</text>`+"\n",
			baseY+i*(titleSize+16), titleSize, escXMLText(ln)))
	}
	subSVG := ""
	if upSub != "" {
		subSVG = fmt.Sprintf(`  <text x="700" y="1855" text-anchor="middle" fill="#e2d9c8" font-family="'Sorts Mill Goudy', Georgia, serif" font-size="30" letter-spacing="4">%s</text>`+"\n", escXMLText(upSub))
	}

	coverSVG := fmt.Sprintf(`<?xml version="1.0" encoding="utf-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1400 2100" width="1400" height="2100">
  %s
  <rect x="0" y="1560" width="1400" height="540" fill="#181818" fill-opacity="0.82"/>
  <line x1="560" y1="1605" x2="840" y2="1605" stroke="#d4af37" stroke-width="3" stroke-opacity="0.85"/>
%s%s  <text x="700" y="1955" text-anchor="middle" fill="#f3f3f3" font-family="'League Spartan', 'Montserrat', 'Trebuchet MS', sans-serif" font-weight="600" font-size="44" letter-spacing="7">%s</text>
  <text x="700" y="2035" text-anchor="middle" fill="#b8b8b8" font-family="'Sorts Mill Goudy', Georgia, serif" font-size="22" letter-spacing="5">STANDARD EBOOKS STYLE EDITION</text>
</svg>
`, artLayer, titleSVG.String(), subSVG, escXMLText(upAuthor))

	titlepageSVG := fmt.Sprintf(`<?xml version="1.0" encoding="utf-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1400 540" width="1400" height="540">
  <style>
    .title { font-family: "League Spartan", "Trebuchet MS", sans-serif; font-weight: 700; letter-spacing: 5px; }
    .author { font-family: "League Spartan", "Trebuchet MS", sans-serif; font-weight: 600; letter-spacing: 6px; }
  </style>
  <text class="title" x="700" y="190" text-anchor="middle" font-size="68">%s</text>
  <line x1="540" y1="255" x2="860" y2="255" stroke="currentColor" stroke-width="3"/>
  <text class="author" x="700" y="345" text-anchor="middle" font-size="42">%s</text>
</svg>
`, escXMLText(upTitle), escXMLText(upAuthor))

	res := &SECoverResult{CoverSVG: coverSVG, TitlepageSVG: titlepageSVG}
	if saveToProject && strings.TrimSpace(projectDir) != "" {
		imgDir := filepath.Join(projectDir, "src", "epub", "images")
		if _, err := os.Stat(filepath.Join(projectDir, "src", "epub")); err != nil {
			imgDir = filepath.Join(projectDir, "images")
		}
		if err := os.MkdirAll(imgDir, 0o755); err == nil {
			cPath := filepath.Join(imgDir, "cover.svg")
			tPath := filepath.Join(imgDir, "titlepage.svg")
			if err := os.WriteFile(cPath, []byte(coverSVG), 0o644); err == nil {
				rel, _ := filepath.Rel(projectDir, cPath)
				res.SavedCover = filepath.ToSlash(rel)
			}
			if err := os.WriteFile(tPath, []byte(titlepageSVG), 0o644); err == nil {
				rel, _ := filepath.Rel(projectDir, tPath)
				res.SavedTitle = filepath.ToSlash(rel)
			}
		}
	}
	return res, nil
}

// ScaffoldStandardEbooksProject creates an authentic Standard Ebooks repository tree (se create-draft equivalent).
func ScaffoldStandardEbooksProject(projectDir string, req SEDraftRequest) (string, error) {
	if strings.TrimSpace(projectDir) == "" {
		return "", fmt.Errorf("open a project folder first to scaffold Standard Ebooks structure")
	}
	if strings.TrimSpace(req.Title) == "" {
		req.Title = "Untitled Classic"
	}
	if strings.TrimSpace(req.Author) == "" {
		req.Author = "Jane Author"
	}
	if strings.TrimSpace(req.Producer) == "" {
		req.Producer = "Independent Producer"
	}
	if strings.TrimSpace(req.Language) == "" {
		req.Language = "en-US"
	}
	if strings.TrimSpace(req.SourceURL) == "" {
		req.SourceURL = "https://www.gutenberg.org/ebooks/0"
	}
	if strings.TrimSpace(req.Subject) == "" {
		req.Subject = "Fiction"
	}
	if strings.TrimSpace(req.Description) == "" {
		req.Description = fmt.Sprintf("A carefully formatted, semantically tagged public-domain edition of %s by %s.", req.Title, req.Author)
	}

	epubRoot := filepath.Join(projectDir, "src", "epub")
	for _, sub := range []string{"text", "css", "images", "fonts"} {
		if err := os.MkdirAll(filepath.Join(epubRoot, sub), 0o755); err != nil {
			return "", err
		}
	}

	slug := slugifySE(req.Author) + "_" + slugifySE(req.Title)
	nowISO := time.Now().UTC().Format("2006-01-02T15:04:05Z")
	year := time.Now().UTC().Year()

	files := map[string]string{
		"css/core.css": `@charset "utf-8";
@namespace epub "http://www.idpf.org/2007/ops";

body{
	font-variant-numeric: oldstyle-nums;
	hyphens: auto;
	-epub-hyphens: auto;
}

p{
	margin: 0;
	text-indent: 1em;
}

h1,
h2,
h3,
h4,
h5,
h6,
p:first-child,
hr + p{
	text-indent: 0;
}

h1,
h2,
h3{
	break-after: avoid;
	font-variant: small-caps;
	margin: 3em 0;
	text-align: center;
}

abbr[epub|type~="z3998:initialism"],
abbr[epub|type~="z3998:roman"]{
	font-variant: all-small-caps;
	text-decoration: none;
}

hr{
	border: none;
	border-top: 1px solid;
	height: 0;
	margin: 1.5em auto;
	width: 25%;
}
`,
		"css/se.css": `@charset "utf-8";
@namespace epub "http://www.idpf.org/2007/ops";

section[epub|type~="titlepage"]{
	text-align: center;
}

section[epub|type~="imprint"] p,
section[epub|type~="colophon"] p,
section[epub|type~="copyright-page"] p{
	font-size: 0.9em;
	margin: 1em auto;
	text-indent: 0;
}
`,
		"css/local.css": `@charset "utf-8";
@namespace epub "http://www.idpf.org/2007/ops";

/* Book-specific CSS rules only (no px/pt font sizes — use em/rem!) */
`,
		"text/titlepage.xhtml": fmt.Sprintf(`<?xml version="1.0" encoding="utf-8"?>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" epub:prefix="z3998: http://www.daisy.org/z3998/2012/vocab/structure/, se: https://standardebooks.org/vocab/1.0" xml:lang="%s">
	<head>
		<title>Titlepage</title>
		<link href="../css/core.css" rel="stylesheet" type="text/css"/>
		<link href="../css/se.css" rel="stylesheet" type="text/css"/>
		<link href="../css/local.css" rel="stylesheet" type="text/css"/>
	</head>
	<body epub:type="frontmatter">
		<section id="titlepage" epub:type="titlepage">
			<h1 epub:type="title">%s</h1>
			<p epub:type="z3998:author">%s</p>
		</section>
	</body>
</html>
`, escapeXMLAttr(req.Language), escXMLText(req.Title), escXMLText(req.Author)),
		"text/imprint.xhtml": fmt.Sprintf(`<?xml version="1.0" encoding="utf-8"?>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" epub:prefix="z3998: http://www.daisy.org/z3998/2012/vocab/structure/, se: https://standardebooks.org/vocab/1.0" xml:lang="%s">
	<head>
		<title>Imprint</title>
		<link href="../css/core.css" rel="stylesheet" type="text/css"/>
		<link href="../css/se.css" rel="stylesheet" type="text/css"/>
	</head>
	<body epub:type="frontmatter">
		<section id="imprint" epub:type="imprint">
			<p>This ebook is the product of many hours of hard work by volunteers and craft publishers, and builds on the hard work of other literature lovers made possible by the public domain.</p>
			<p>Source transcription: <a href="%s">%s</a>.</p>
			<p>Produced by %s in %d using Ebookbuild Studio.</p>
		</section>
	</body>
</html>
`, escapeXMLAttr(req.Language), escapeXMLAttr(req.SourceURL), escXMLText(req.SourceURL), escXMLText(req.Producer), year),
		"text/chapter-1.xhtml": fmt.Sprintf(`<?xml version="1.0" encoding="utf-8"?>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" epub:prefix="z3998: http://www.daisy.org/z3998/2012/vocab/structure/, se: https://standardebooks.org/vocab/1.0" xml:lang="%s">
	<head>
		<title>I</title>
		<link href="../css/core.css" rel="stylesheet" type="text/css"/>
		<link href="../css/local.css" rel="stylesheet" type="text/css"/>
	</head>
	<body epub:type="bodymatter z3998:fiction">
		<section id="chapter-1" epub:type="chapter">
			<h2 epub:type="ordinal z3998:roman">I</h2>
			<p>Begin the first chapter of <i epub:type="se:name.publication.book">%s</i> here.</p>
		</section>
	</body>
</html>
`, escapeXMLAttr(req.Language), escXMLText(req.Title)),
		"text/colophon.xhtml": fmt.Sprintf(`<?xml version="1.0" encoding="utf-8"?>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" epub:prefix="z3998: http://www.daisy.org/z3998/2012/vocab/structure/, se: https://standardebooks.org/vocab/1.0" xml:lang="%s">
	<head>
		<title>Colophon</title>
		<link href="../css/core.css" rel="stylesheet" type="text/css"/>
		<link href="../css/se.css" rel="stylesheet" type="text/css"/>
	</head>
	<body epub:type="backmatter">
		<section id="colophon" epub:type="colophon">
			<h2 epub:type="title">Colophon</h2>
			<p><i epub:type="se:name.publication.book">%s</i> by %s was produced in %d by %s.</p>
			<p>The cover and title pages feature the <b>League Spartan</b> and <b>Sorts Mill Goudy</b> typefaces created in 2014 and 2009 by The League of Moveable Type; historical blackletter accents use <b>Standard Blackletter</b> (CC0, David Grigg / Standard Ebooks).</p>
		</section>
	</body>
</html>
`, escapeXMLAttr(req.Language), escXMLText(req.Title), escXMLText(req.Author), year, escXMLText(req.Producer)),
		"text/uncopyright.xhtml": fmt.Sprintf(`<?xml version="1.0" encoding="utf-8"?>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" epub:prefix="z3998: http://www.daisy.org/z3998/2012/vocab/structure/, se: https://standardebooks.org/vocab/1.0" xml:lang="%s">
	<head>
		<title>Uncopyright</title>
		<link href="../css/core.css" rel="stylesheet" type="text/css"/>
		<link href="../css/se.css" rel="stylesheet" type="text/css"/>
	</head>
	<body epub:type="backmatter">
		<section id="uncopyright" epub:type="copyright-page">
			<h2 epub:type="title">Uncopyright</h2>
			<p>May you do good and not evil. May you find forgiveness for yourself and forgive others. May you share freely, never taking more than you give.</p>
			<p>The original work and all digital enhancements in this edition are dedicated to the worldwide public domain (CC0 1.0 Universal).</p>
		</section>
	</body>
</html>
`, escapeXMLAttr(req.Language)),
		"toc.xhtml": fmt.Sprintf(`<?xml version="1.0" encoding="utf-8"?>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" epub:prefix="z3998: http://www.daisy.org/z3998/2012/vocab/structure/, se: https://standardebooks.org/vocab/1.0" xml:lang="%s">
	<head>
		<title>Table of Contents</title>
	</head>
	<body epub:type="frontmatter">
		<nav id="toc" epub:type="toc">
			<h2 epub:type="title">Table of Contents</h2>
			<ol>
				<li><a href="text/titlepage.xhtml">Titlepage</a></li>
				<li><a href="text/imprint.xhtml">Imprint</a></li>
				<li><a href="text/chapter-1.xhtml" epub:type="z3998:roman">I</a></li>
				<li><a href="text/colophon.xhtml">Colophon</a></li>
				<li><a href="text/uncopyright.xhtml">Uncopyright</a></li>
			</ol>
		</nav>
		<nav id="landmarks" epub:type="landmarks">
			<h2 epub:type="title">Landmarks</h2>
			<ol>
				<li><a href="text/chapter-1.xhtml" epub:type="bodymatter">%s</a></li>
			</ol>
		</nav>
	</body>
</html>
`, escapeXMLAttr(req.Language), escXMLText(req.Title)),
		"content.opf": fmt.Sprintf(`<?xml version="1.0" encoding="utf-8"?>
<package xmlns="http://www.idpf.org/2007/opf" dir="ltr" prefix="se: https://standardebooks.org/vocab/1.0" unique-identifier="uid" version="3.0" xml:lang="%s">
	<metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
		<dc:identifier id="uid">url:https://standardebooks.org/ebooks/%s</dc:identifier>
		<dc:date>%s</dc:date>
		<meta property="dcterms:modified">%s</meta>
		<dc:rights>The source text and artwork in this ebook are believed to be in the United States public domain.</dc:rights>
		<dc:publisher id="publisher">Standard Ebooks</dc:publisher>
		<meta property="se:url.homepage" refines="#publisher">https://standardebooks.org/</meta>
		<dc:title id="title">%s</dc:title>
		<meta property="file-as" refines="#title">%s</meta>
		<dc:subject id="subject-1">%s</dc:subject>
		<meta property="se:subject">%s</meta>
		<dc:description id="description">%s</dc:description>
		<meta id="long-description" property="se:long-description" refines="#description">%s</meta>
		<dc:language>%s</dc:language>
		<dc:source>%s</dc:source>
		<dc:creator id="author">%s</dc:creator>
		<meta property="role" refines="#author" scheme="marc:relators">aut</meta>
		<dc:contributor id="producer-1">%s</dc:contributor>
		<meta property="role" refines="#producer-1" scheme="marc:relators">bkp</meta>
		<meta property="role" refines="#producer-1" scheme="marc:relators">mrk</meta>
		<meta property="role" refines="#producer-1" scheme="marc:relators">pfr</meta>
		<meta property="role" refines="#producer-1" scheme="marc:relators">tyg</meta>
		<meta property="schema:accessMode">textual</meta>
		<meta property="schema:accessModeSufficient">textual</meta>
		<meta property="schema:accessibilityFeature">structuralNavigation</meta>
		<meta property="schema:accessibilityFeature">tableOfContents</meta>
		<meta property="schema:accessibilityHazard">none</meta>
	</metadata>
	<manifest>
		<item href="css/core.css" id="core.css" media-type="text/css"/>
		<item href="css/local.css" id="local.css" media-type="text/css"/>
		<item href="css/se.css" id="se.css" media-type="text/css"/>
		<item href="images/cover.svg" id="cover.svg" media-type="image/svg+xml" properties="cover-image"/>
		<item href="images/titlepage.svg" id="titlepage.svg" media-type="image/svg+xml"/>
		<item href="text/chapter-1.xhtml" id="chapter-1.xhtml" media-type="application/xhtml+xml"/>
		<item href="text/colophon.xhtml" id="colophon.xhtml" media-type="application/xhtml+xml"/>
		<item href="text/imprint.xhtml" id="imprint.xhtml" media-type="application/xhtml+xml"/>
		<item href="text/titlepage.xhtml" id="titlepage.xhtml" media-type="application/xhtml+xml"/>
		<item href="text/uncopyright.xhtml" id="uncopyright.xhtml" media-type="application/xhtml+xml"/>
		<item href="toc.xhtml" id="toc.xhtml" media-type="application/xhtml+xml" properties="nav"/>
	</manifest>
	<spine>
		<itemref idref="titlepage.xhtml"/>
		<itemref idref="imprint.xhtml"/>
		<itemref idref="chapter-1.xhtml"/>
		<itemref idref="colophon.xhtml"/>
		<itemref idref="uncopyright.xhtml"/>
	</spine>
</package>
`, escapeXMLAttr(req.Language), slug, nowISO, nowISO, escXMLText(req.Title), escXMLText(req.Title), escXMLText(req.Subject), escXMLText(req.Subject), escXMLText(req.Description), escXMLText(req.Description), escXMLText(req.Language), escXMLText(req.SourceURL), escXMLText(req.Author), escXMLText(req.Producer)),
	}

	for rel, content := range files {
		dest := filepath.Join(epubRoot, filepath.FromSlash(rel))
		if err := os.WriteFile(dest, []byte(content), 0o644); err != nil {
			return "", err
		}
	}
	_, _ = BuildStandardEbooksCoverSVG(projectDir, req.Title, req.Author, req.Subtitle, "", true)
	return "src/epub/text/chapter-1.xhtml", nil
}

// RunStandardEbooksLint runs strict Standard Ebooks Manual of Style checks (se lint equivalent).
func RunStandardEbooksLint(projectDir string) (*SELintReport, error) {
	if strings.TrimSpace(projectDir) == "" {
		return nil, fmt.Errorf("no project open")
	}
	rep := &SELintReport{Issues: []SELintIssue{}}
	add := func(file string, line int, sev, code, msg, snip string) {
		if len(rep.Issues) >= 500 {
			return
		}
		if sev == "error" {
			rep.Errors++
		} else {
			rep.Warnings++
		}
		rep.Issues = append(rep.Issues, SELintIssue{
			File: file, Line: line, Severity: sev, Code: code, Message: msg, Snippet: trimSample(snip, 110),
		})
	}

	reBareBold := regexp.MustCompile(`<b\b[^>]*>`)
	reBareItalic := regexp.MustCompile(`<i\s*>`)
	reInlineStyle := regexp.MustCompile(`(?i)\sstyle\s*=\s*["']`)
	reEmptyP := regexp.MustCompile(`<p\b[^>]*>\s*(?:&nbsp;|&#160;|\x{00a0})?\s*</p>`)
	reSpacedEm := regexp.MustCompile(`\s—\s`)
	reBareRoman := regexp.MustCompile(`\b(?:Chapter|Part|Book|Volume|Act|Scene|Henry|Edward|George|Louis|Charles)\s+(II|III|IV|V|VI|VII|VIII|IX|X|XI|XII|XIII|XIV|XV|XVI)\b`)
	reDottedInit := regexp.MustCompile(`\b(U\.S\.(?:A\.)?|U\.K\.|A\.M\.|P\.M\.|B\.C\.|A\.D\.)`)
	reSectionNoType := regexp.MustCompile(`<section\b([^>]*)>`)
	reCSSPxPt := regexp.MustCompile(`font-size\s*:\s*\d+(?:\.\d+)?(?:px|pt)\b`)

	_ = filepath.WalkDir(projectDir, func(path string, d os.DirEntry, err error) error {
		if err != nil {
			return nil
		}
		if d.IsDir() {
			n := d.Name()
			if strings.HasPrefix(n, ".") || n == "dist" || n == "dist-stores" || n == "dist-se" || n == "node_modules" {
				return filepath.SkipDir
			}
			return nil
		}
		ext := strings.ToLower(filepath.Ext(d.Name()))
		rel, _ := filepath.Rel(projectDir, path)
		rel = filepath.ToSlash(rel)

		if ext == ".css" {
			rep.FilesScanned++
			raw, _ := os.ReadFile(path)
			txt := string(raw)
			for _, loc := range reCSSPxPt.FindAllStringIndex(txt, -1) {
				add(rel, lineOfByteOffset(txt, loc[0]), "warning", "SE-009", "SE Manual of Style forbids absolute px/pt font-size in CSS — use em or rem.", txt[loc[0]:loc[1]])
			}
			return nil
		}

		if ext == ".opf" {
			rep.FilesScanned++
			raw, _ := os.ReadFile(path)
			txt := string(raw)
			if !strings.Contains(txt, "se:long-description") {
				add(rel, 1, "warning", "SE-011", "Missing se:long-description RDFa metadata in content.opf.", "<metadata>")
			}
			if !strings.Contains(txt, "se:subject") {
				add(rel, 1, "warning", "SE-011", "Missing se:subject vocabulary metadata in content.opf.", "<metadata>")
			}
			return nil
		}

		if ext != ".xhtml" && ext != ".html" && ext != ".htm" {
			return nil
		}
		rep.FilesScanned++
		raw, rerr := os.ReadFile(path)
		if rerr != nil {
			return nil
		}
		txt := string(raw)

		if !strings.Contains(txt, "xml:lang=") {
			add(rel, 1, "error", "SE-007", "Missing xml:lang attribute on <html> root element.", "<html>")
		}
		for _, loc := range reBareBold.FindAllStringIndex(txt, -1) {
			if !strings.Contains(rel, "colophon") {
				add(rel, lineOfByteOffset(txt, loc[0]), "warning", "SE-001", "Non-semantic <b> tag — SE prefers <strong> or semantic epub:type styling.", txt[loc[0]:seMinInt(len(txt), loc[1]+35)])
			}
		}
		for _, loc := range reBareItalic.FindAllStringIndex(txt, -1) {
			add(rel, lineOfByteOffset(txt, loc[0]), "warning", "SE-001", "Bare <i> without xml:lang or epub:type — use <em> for emphasis or add xml:lang/epub:type.", txt[loc[0]:seMinInt(len(txt), loc[1]+35)])
		}
		for _, loc := range reInlineStyle.FindAllStringIndex(txt, -1) {
			add(rel, lineOfByteOffset(txt, loc[0]), "error", "SE-005", "Inline style=\"...\" attribute is prohibited by Standard Ebooks — move to local.css.", txt[seMaxInt(0, loc[0]-20):seMinInt(len(txt), loc[1]+35)])
		}
		for _, loc := range reEmptyP.FindAllStringIndex(txt, -1) {
			add(rel, lineOfByteOffset(txt, loc[0]), "error", "SE-012", "Empty spacer <p> paragraph — use CSS margin or <hr/> scene breaks.", txt[loc[0]:loc[1]])
		}
		for _, sm := range reSectionNoType.FindAllStringSubmatchIndex(txt, -1) {
			if !strings.Contains(txt[sm[2]:sm[3]], "epub:type=") {
				add(rel, lineOfByteOffset(txt, sm[0]), "warning", "SE-006", "<section> missing semantic epub:type attribute (e.g. epub:type=\"chapter\").", txt[sm[0]:sm[1]])
			}
		}

		// Prose-only checks (outside XML tags)
		parts := reXMLSplit.Split(txt, -1)
		tags := reXMLSplit.FindAllString(txt, -1)
		pos := 0
		inAbbr := false
		for i, seg := range parts {
			if !inAbbr && strings.TrimSpace(seg) != "" {
				if loc := reSpacedEm.FindStringIndex(seg); loc != nil {
					add(rel, lineOfByteOffset(txt, pos+loc[0]), "warning", "SE-004", "Spaced em-dash found — SE Manual of Style uses closed em-dashes (word—word).", seg[seMaxInt(0, loc[0]-15):seMinInt(len(seg), loc[1]+15)])
				}
				if strings.Contains(seg, "--") || strings.Contains(seg, "...") {
					add(rel, lineOfByteOffset(txt, pos), "error", "SE-003", "Unconverted ASCII -- or ... in prose — run Typogrify Polish.", seg)
				}
				if loc := reBareRoman.FindStringIndex(seg); loc != nil {
					add(rel, lineOfByteOffset(txt, pos+loc[0]), "warning", "SE-002", "Bare Roman numeral — SE wraps these in <abbr epub:type=\"z3998:roman\">.", seg[loc[0]:loc[1]])
				}
				if loc := reDottedInit.FindStringIndex(seg); loc != nil {
					add(rel, lineOfByteOffset(txt, pos+loc[0]), "warning", "SE-008", "Dotted initialism — SE wraps these in <abbr epub:type=\"z3998:initialism\">.", seg[loc[0]:loc[1]])
				}
			}
			pos += len(seg)
			if i < len(tags) {
				lt := strings.ToLower(tags[i])
				if strings.HasPrefix(lt, "<abbr") {
					inAbbr = true
				} else if strings.HasPrefix(lt, "</abbr") {
					inAbbr = false
				}
				pos += len(tags[i])
			}
		}
		return nil
	})
	return rep, nil
}

func seMinInt(a, b int) int {
	if a < b {
		return a
	}
	return b
}
func seMaxInt(a, b int) int {
	if a > b {
		return a
	}
	return b
}

// RunStandardEbooksSemanticate automatically applies SE semantic markup (z3998:roman, z3998:initialism, <b>-><strong>).
func RunStandardEbooksSemanticate(projectDir string, dryRun bool) (*SESemanticateResult, error) {
	files, err := collectProjectXHTMLFiles(projectDir, "all", "")
	if err != nil {
		return nil, err
	}
	reRoman := regexp.MustCompile(`\b(Chapter|Part|Book|Volume|Act|Scene|Henry|Edward|George|Louis|Charles)(\s+)(II|III|IV|V|VI|VII|VIII|IX|X|XI|XII|XIII|XIV|XV|XVI)\b`)
	reInit := regexp.MustCompile(`\b(U\.S\.(?:A\.)?|U\.K\.|A\.M\.|P\.M\.|B\.C\.|A\.D\.)`)

	res := &SESemanticateResult{DryRun: dryRun, Hits: []SESemanticateHit{}}
	for _, rel := range files {
		if strings.Contains(strings.ToLower(rel), "colophon") || strings.Contains(strings.ToLower(rel), "toc") {
			continue
		}
		full := filepath.Join(projectDir, filepath.FromSlash(rel))
		raw, rerr := os.ReadFile(full)
		if rerr != nil {
			continue
		}
		src := string(raw)
		parts := reXMLSplit.Split(src, -1)
		tags := reXMLSplit.FindAllString(src, -1)
		var sb strings.Builder
		skipDepth := 0
		inAbbr := false
		changes := 0
		sBefore, sAfter := "", ""

		for i, seg := range parts {
			if skipDepth == 0 && !inAbbr && strings.TrimSpace(seg) != "" {
				next := reRoman.ReplaceAllString(seg, `${1}${2}<abbr epub:type="z3998:roman">${3}</abbr>`)
				next = reInit.ReplaceAllString(next, `<abbr epub:type="z3998:initialism">${1}</abbr>`)
				if next != seg {
					changes++
					if sBefore == "" {
						sBefore = trimSample(seg, 95)
						sAfter = trimSample(next, 110)
					}
					sb.WriteString(next)
				} else {
					sb.WriteString(seg)
				}
			} else {
				sb.WriteString(seg)
			}
			if i < len(tags) {
				t := tags[i]
				lt := strings.ToLower(t)
				if strings.HasPrefix(lt, "<head") || strings.HasPrefix(lt, "<style") || strings.HasPrefix(lt, "<script") {
					if !strings.HasSuffix(lt, "/>") {
						skipDepth++
					}
				} else if strings.HasPrefix(lt, "</head") || strings.HasPrefix(lt, "</style") || strings.HasPrefix(lt, "</script") {
					if skipDepth > 0 {
						skipDepth--
					}
				} else if strings.HasPrefix(lt, "<abbr") {
					inAbbr = true
				} else if strings.HasPrefix(lt, "</abbr") {
					inAbbr = false
				}
				// Convert bare <b> / </b> to <strong> / </strong>
				if lt == "<b>" {
					t = "<strong>"
					changes++
				} else if lt == "</b>" {
					t = "</strong>"
				}
				sb.WriteString(t)
			}
		}

		updated := sb.String()
		if changes > 0 && updated != src {
			res.FilesChanged++
			res.TotalChanges += changes
			res.Hits = append(res.Hits, SESemanticateHit{File: rel, Changes: changes, Before: sBefore, After: sAfter})
			if !dryRun {
				_ = os.WriteFile(full, []byte(updated), 0o644)
			}
		}
	}
	return res, nil
}

// wrapKoboSpans wraps paragraph prose in Kobo Kepub <span class="koboSpan" id="kobo.X.Y"> tokens.
func wrapKoboSpans(xhtml string) string {
	reP := regexp.MustCompile(`(?is)(<p\b[^>]*>)(.*?)(</p>)`)
	pIdx := 0
	return reP.ReplaceAllStringFunc(xhtml, func(match string) string {
		m := reP.FindStringSubmatch(match)
		if len(m) < 4 || strings.Contains(m[2], "koboSpan") {
			return match
		}
		pIdx++
		if strings.TrimSpace(m[2]) == "" {
			return match
		}
		return fmt.Sprintf(`%s<span class="koboSpan" id="kobo.%d.1">%s</span>%s`, m[1], pIdx, m[2], m[3])
	})
}

func writeZipEPUBFromDir(contentRoot, outZipPath string, koboWrap bool) (int, error) {
	if err := os.MkdirAll(filepath.Dir(outZipPath), 0o755); err != nil {
		return 0, err
	}
	f, err := os.Create(outZipPath)
	if err != nil {
		return 0, err
	}
	defer f.Close()

	zw := zip.NewWriter(f)
	defer zw.Close()

	// 1. Uncompressed mimetype first (EPUB OCF spec mandatory!)
	mh := &zip.FileHeader{Name: "mimetype", Method: zip.Store}
	mw, err := zw.CreateHeader(mh)
	if err != nil {
		return 0, err
	}
	_, _ = mw.Write([]byte("application/epub+zip"))

	// 2. Locate content.opf relative path
	opfRel := "epub/content.opf"
	if _, err := os.Stat(filepath.Join(contentRoot, "content.opf")); err == nil {
		opfRel = "epub/content.opf"
	} else {
		_ = filepath.WalkDir(contentRoot, func(p string, d os.DirEntry, err error) error {
			if err == nil && !d.IsDir() && strings.HasSuffix(strings.ToLower(d.Name()), ".opf") {
				r, _ := filepath.Rel(contentRoot, p)
				opfRel = "epub/" + filepath.ToSlash(r)
				return filepath.SkipAll
			}
			return nil
		})
	}

	cw, err := zw.Create("META-INF/container.xml")
	if err != nil {
		return 0, err
	}
	_, _ = cw.Write([]byte(fmt.Sprintf(`<?xml version="1.0" encoding="utf-8"?>
<container xmlns="urn:oasis:names:tc:opendocument:xmlns:container" version="1.0">
	<rootfiles>
		<rootfile full-path="%s" media-type="application/oebps-package+xml"/>
	</rootfiles>
</container>
`, opfRel)))

	count := 2
	var rels []string
	_ = filepath.WalkDir(contentRoot, func(p string, d os.DirEntry, err error) error {
		if err != nil {
			return nil
		}
		if d.IsDir() {
			n := d.Name()
			if strings.HasPrefix(n, ".") || n == "dist" || n == "dist-se" || n == "dist-stores" || n == "META-INF" {
				return filepath.SkipDir
			}
			return nil
		}
		if d.Name() == "mimetype" || strings.HasSuffix(strings.ToLower(d.Name()), ".epub") {
			return nil
		}
		r, _ := filepath.Rel(contentRoot, p)
		rels = append(rels, filepath.ToSlash(r))
		return nil
	})
	sort.Strings(rels)

	for _, rel := range rels {
		raw, rerr := os.ReadFile(filepath.Join(contentRoot, filepath.FromSlash(rel)))
		if rerr != nil {
			continue
		}
		if koboWrap && strings.HasSuffix(strings.ToLower(rel), ".xhtml") && !strings.HasSuffix(strings.ToLower(rel), "toc.xhtml") {
			raw = []byte(wrapKoboSpans(string(raw)))
		}
		w, cerr := zw.Create("epub/" + rel)
		if cerr != nil {
			continue
		}
		_, _ = w.Write(raw)
		count++
	}
	return count, nil
}

// BuildStandardEbooksMultiFormat builds Compatible EPUB, Advanced EPUB 3, and Kobo Kepub (.kepub.epub) into dist-se/.
func BuildStandardEbooksMultiFormat(projectDir string) (*SEMultiBuildResult, error) {
	if strings.TrimSpace(projectDir) == "" {
		return nil, fmt.Errorf("no project open")
	}
	contentRoot := filepath.Join(projectDir, "src", "epub")
	if _, err := os.Stat(contentRoot); err != nil {
		if st, oerr := os.Stat(filepath.Join(projectDir, "OEBPS")); oerr == nil && st.IsDir() {
			contentRoot = filepath.Join(projectDir, "OEBPS")
		} else {
			contentRoot = projectDir
		}
	}
	baseName := slugifySE(filepath.Base(projectDir))
	outDir := filepath.Join(projectDir, "dist-se")
	compat := filepath.Join(outDir, baseName+"-compatible.epub")
	adv := filepath.Join(outDir, baseName+"-advanced.epub")
	kepub := filepath.Join(outDir, baseName+".kepub.epub")

	c1, err := writeZipEPUBFromDir(contentRoot, compat, false)
	if err != nil {
		return nil, err
	}
	if _, err := writeZipEPUBFromDir(contentRoot, adv, false); err != nil {
		return nil, err
	}
	if _, err := writeZipEPUBFromDir(contentRoot, kepub, true); err != nil {
		return nil, err
	}
	return &SEMultiBuildResult{
		OutputDir:      "dist-se",
		CompatibleEPUB: "dist-se/" + filepath.Base(compat),
		AdvancedEPUB:   "dist-se/" + filepath.Base(adv),
		KoboKepub:      "dist-se/" + filepath.Base(kepub),
		FilesPacked:    c1,
		Notes: []string{
			"Compatible & Advanced EPUB 3 packages built cleanly with uncompressed OCF mimetype first.",
			"Kobo Kepub (.kepub.epub) includes native <span class=\"koboSpan\"> paragraph wrapping for Kobo e-readers.",
		},
	}, nil
}
