package epub

import (
	"fmt"
	"io"
	"io/fs"
	"os"
	"path"
	"path/filepath"
	"regexp"
	"strings"
	"time"
)

const (
	vellumBlockStart = "/* === EBOOKBUILD VELLUM STYLE START === */"
	vellumBlockEnd   = "/* === EBOOKBUILD VELLUM STYLE END === */"
)

var reVellumBlock = regexp.MustCompile(`(?s)/\* === EBOOKBUILD VELLUM STYLE START === \*/.*?/\* === EBOOKBUILD VELLUM STYLE END === \*/`)

// ApplyBookStyleCSS writes or updates a delimited Vellum-style CSS block inside the project's
// primary stylesheet without overwriting the author's hand-crafted rules.
func ApplyBookStyleCSS(projectDir, cssBody string) (string, error) {
	if strings.TrimSpace(projectDir) == "" {
		return "", fmt.Errorf("no project open")
	}
	meta, _ := LoadMetadata(projectDir)
	prefix := ""
	cssFolder := "styles"
	if meta != nil {
		prefix = strings.Trim(filepath.ToSlash(meta.ResolvedContentPrefix), "/")
		if prefix == "" && meta.ContainerFolder != "" {
			if _, err := os.Stat(filepath.Join(projectDir, meta.ContainerFolder)); err == nil {
				prefix = filepath.ToSlash(meta.ContainerFolder)
			}
		}
		if meta.CSSFolder != "" {
			cssFolder = strings.Trim(filepath.ToSlash(meta.CSSFolder), "/")
		}
	}

	// Find an existing stylesheet or create stylesheet.css
	targetRel := ""
	searchDir := projectDir
	if prefix != "" {
		searchDir = filepath.Join(projectDir, filepath.FromSlash(prefix))
	}
	_ = filepath.WalkDir(searchDir, func(p string, d fs.DirEntry, err error) error {
		if err != nil || d.IsDir() || targetRel != "" {
			return nil
		}
		if strings.EqualFold(filepath.Ext(d.Name()), ".css") {
			if rel, rerr := filepath.Rel(projectDir, p); rerr == nil {
				targetRel = filepath.ToSlash(rel)
			}
		}
		return nil
	})
	if targetRel == "" {
		if prefix != "" {
			targetRel = path.Join(prefix, cssFolder, "stylesheet.css")
		} else {
			targetRel = path.Join(cssFolder, "stylesheet.css")
		}
	}

	abs := filepath.Join(projectDir, filepath.FromSlash(targetRel))
	if err := os.MkdirAll(filepath.Dir(abs), 0o755); err != nil {
		return "", err
	}

	wrapped := vellumBlockStart + "\n" + strings.TrimSpace(cssBody) + "\n" + vellumBlockEnd + "\n"
	existingBytes, err := os.ReadFile(abs)
	var out string
	if err == nil {
		existing := string(existingBytes)
		if reVellumBlock.MatchString(existing) {
			out = reVellumBlock.ReplaceAllString(existing, wrapped)
		} else {
			out = strings.TrimRight(existing, "\r\n") + "\n\n" + wrapped
		}
	} else {
		out = wrapped
	}

	if err := os.WriteFile(abs, []byte(out), 0o644); err != nil {
		return "", err
	}
	return targetRel, nil
}

// ElementScaffoldResult describes a newly generated front-matter or back-matter XHTML file.
type ElementScaffoldResult struct {
	RelPath         string `json:"relPath"`
	Title           string `json:"title"`
	SemanticType    string `json:"semanticType"`
	UpdatedMetadata bool   `json:"updatedMetadata"`
}

// ScaffoldBookElement creates a clean EPUB 3 XHTML front-matter or back-matter element
// (half-title, titlepage, copyright, dedication, epigraph, dramatis, also-by, acknowledgements, about-author, colophon),
// pre-filled from metadata.json, and wires it into metadata.json spine in the right position.
func ScaffoldBookElement(projectDir, kind, customFileName string, addToSpine bool) (*ElementScaffoldResult, error) {
	if strings.TrimSpace(projectDir) == "" {
		return nil, fmt.Errorf("no project open")
	}
	meta, _ := LoadMetadata(projectDir)
	prefix := ""
	cssHref := "styles/stylesheet.css"
	title := "Untitled Book"
	author := "Author Name"
	publisher := "Motley Press"
	isbn := "978-0-000000-00-0"
	year := fmt.Sprintf("%d", time.Now().Year())
	lang := "en"

	if meta != nil {
		prefix = strings.Trim(filepath.ToSlash(meta.ResolvedContentPrefix), "/")
		if prefix == "" && meta.ContainerFolder != "" {
			if _, err := os.Stat(filepath.Join(projectDir, meta.ContainerFolder)); err == nil {
				prefix = filepath.ToSlash(meta.ContainerFolder)
			}
		}
		if meta.Title != "" {
			title = meta.Title
		}
		if meta.Creator1 != "" {
			author = meta.Creator1
		} else if meta.Creator != "" {
			author = meta.Creator
		}
		if meta.Publisher != "" {
			publisher = meta.Publisher
		}
		if meta.ISBN != "" {
			isbn = meta.ISBN
		}
		if len(meta.Date) >= 4 {
			year = meta.Date[:4]
		}
		if meta.Language != "" {
			lang = meta.Language
		}
		// Find actual css file relative to content dir
		searchDir := projectDir
		if prefix != "" {
			searchDir = filepath.Join(projectDir, filepath.FromSlash(prefix))
		}
		_ = filepath.WalkDir(searchDir, func(p string, d fs.DirEntry, err error) error {
			if err != nil || d.IsDir() {
				return nil
			}
			if strings.EqualFold(filepath.Ext(d.Name()), ".css") {
				if rel, rerr := filepath.Rel(searchDir, p); rerr == nil {
					cssHref = filepath.ToSlash(rel)
					return filepath.SkipAll
				}
			}
			return nil
		})
	}

	type elemSpec struct {
		defaultFile string
		pageTitle   string
		semType     string
		isFront     bool
		body        string
	}
	tEsc := xmlEscapeText(title)
	aEsc := xmlEscapeText(author)
	pEsc := xmlEscapeText(publisher)
	iEsc := xmlEscapeText(isbn)
	yEsc := xmlEscapeText(year)

	specs := map[string]elemSpec{
		"half-title": {
			defaultFile: "halftitle.xhtml",
			pageTitle:   "Half Title",
			semType:     "halftitlepage",
			isFront:     true,
			body:        fmt.Sprintf("\t<section epub:type=\"halftitlepage\" class=\"half-title\">\n\t\t<h1 class=\"half-title-heading\">%s</h1>\n\t</section>", tEsc),
		},
		"titlepage": {
			defaultFile: "titlepage.xhtml",
			pageTitle:   "Title Page",
			semType:     "titlepage",
			isFront:     true,
			body: fmt.Sprintf("\t<section epub:type=\"titlepage\" class=\"title-page\">\n\t\t<h1 class=\"book-title\">%s</h1>\n\t\t<p class=\"book-subtitle\">A Novel / Edition</p>\n\t\t<p class=\"book-author\">%s</p>\n\t\t<p class=\"book-imprint\">%s</p>\n\t</section>", tEsc, aEsc, pEsc),
		},
		"copyright": {
			defaultFile: "copyright.xhtml",
			pageTitle:   "Copyright",
			semType:     "copyright-page",
			isFront:     true,
			body: fmt.Sprintf("\t<section epub:type=\"copyright-page\" class=\"copyright-page\">\n\t\t<p class=\"noindent\"><strong>%s</strong></p>\n\t\t<p class=\"noindent\">Copyright &#169; %s %s. All rights reserved.</p>\n\t\t<p class=\"noindent top\">Published by %s.</p>\n\t\t<p class=\"noindent\">ISBN-13 (EPUB): %s</p>\n\t\t<p class=\"noindent top\">This edition is published <strong>DRM-Free</strong>. Thank you for supporting independent publishing.</p>\n\t\t<p class=\"noindent top\">Typeset and crafted with Ebookbuild Studio.</p>\n\t</section>", tEsc, yEsc, aEsc, pEsc, iEsc),
		},
		"dedication": {
			defaultFile: "dedication.xhtml",
			pageTitle:   "Dedication",
			semType:     "dedication",
			isFront:     true,
			body:        "\t<section epub:type=\"dedication\" class=\"dedication-page\">\n\t\t<p class=\"center\"><i>For those who still love well-made books.</i></p>\n\t</section>",
		},
		"epigraph": {
			defaultFile: "epigraph.xhtml",
			pageTitle:   "Epigraph",
			semType:     "epigraph",
			isFront:     true,
			body:        "\t<section epub:type=\"epigraph\" class=\"epigraph-page\">\n\t\t<blockquote class=\"epigraph\">\n\t\t\t<p class=\"noindent-quote\">“A room without books is like a body without a soul.”</p>\n\t\t\t<p class=\"quote right\">—Marcus Tullius Cicero</p>\n\t\t</blockquote>\n\t</section>",
		},
		"dramatis": {
			defaultFile: "dramatis-personae.xhtml",
			pageTitle:   "Dramatis Personae",
			semType:     "frontmatter",
			isFront:     true,
			body:        "\t<section epub:type=\"frontmatter\" class=\"dramatis\">\n\t\t<h1 class=\"heading\">Dramatis Personae</h1>\n\t\t<h2 class=\"subheading\">Principal Characters</h2>\n\t\t<ul>\n\t\t\t<li><strong>Character Name</strong> — Brief editorial description.</li>\n\t\t\t<li><strong>Second Character</strong> — Role and relationship.</li>\n\t\t</ul>\n\t</section>",
		},
		"also-by": {
			defaultFile: "also-by.xhtml",
			pageTitle:   "Also By " + author,
			semType:     "backmatter",
			isFront:     false,
			body: fmt.Sprintf("\t<section epub:type=\"backmatter\" class=\"also-by\">\n\t\t<h1 class=\"heading\">Also by %s</h1>\n\t\t<p class=\"center top\"><a href=\"{{STORE_SERIES_URL}}\">Browse the full catalogue on {{STORE_NAME}}</a></p>\n\t\t<ul class=\"top\">\n\t\t\t<li><i>First Companion Title</i></li>\n\t\t\t<li><i>Second Companion Title</i></li>\n\t\t</ul>\n\t\t<p class=\"center top\">Enjoyed <i>%s</i>? <a href=\"{{STORE_REVIEW_URL}}\">Leave a short review on {{STORE_NAME}}</a> — every honest review helps independent publishers thrive!</p>\n\t</section>", aEsc, tEsc),
		},
		"acknowledgements": {
			defaultFile: "acknowledgements.xhtml",
			pageTitle:   "Acknowledgements",
			semType:     "acknowledgements",
			isFront:     false,
			body:        "\t<section epub:type=\"acknowledgements\">\n\t\t<h1 class=\"heading\">Acknowledgements</h1>\n\t\t<p class=\"noindent top\">My warm thanks to the editors, proofreaders, archivists, and early readers who helped bring this edition into print.</p>\n\t</section>",
		},
		"about-author": {
			defaultFile: "about-the-author.xhtml",
			pageTitle:   "About the Author",
			semType:     "backmatter",
			isFront:     false,
			body: fmt.Sprintf("\t<section epub:type=\"backmatter\" class=\"about-author\">\n\t\t<h1 class=\"heading\">About the Author</h1>\n\t\t<p class=\"noindent top\"><strong>%s</strong> is an author and independent publisher. Find news, archival notes, and upcoming releases at <a href=\"{{STORE_AUTHOR_URL}}\">{{STORE_AUTHOR_URL}}</a>.</p>\n\t</section>", aEsc),
		},
		"colophon": {
			defaultFile: "colophon.xhtml",
			pageTitle:   "Colophon",
			semType:     "colophon",
			isFront:     false,
			body: fmt.Sprintf("\t<section epub:type=\"colophon\" class=\"colophon\">\n\t\t<h1 class=\"heading\">Colophon</h1>\n\t\t<p class=\"noindent top\"><i>%s</i> was prepared as a handcrafted, DRM-free EPUB 3.3 edition by <strong>%s</strong> using <strong>Ebookbuild Studio</strong>.</p>\n\t\t<p class=\"noindent top\">Set in open-licensed book serif typography (SIL OFL) with semantic XHTML5 markup and verified against W3C EPUBCheck.</p>\n\t\t<p class=\"center top\">❦</p>\n\t</section>", tEsc, pEsc),
		},
	}

	spec, ok := specs[strings.ToLower(strings.TrimSpace(kind))]
	if !ok {
		return nil, fmt.Errorf("unknown book element type: %s", kind)
	}
	fn := strings.TrimSpace(customFileName)
	if fn == "" {
		fn = spec.defaultFile
	}
	if !strings.Contains(fn, ".") {
		fn += ".xhtml"
	}
	fn = path.Base(filepath.ToSlash(fn))
	rel := fn
	if prefix != "" {
		rel = path.Join(prefix, fn)
	}
	abs := filepath.Join(projectDir, filepath.FromSlash(rel))
	if err := os.MkdirAll(filepath.Dir(abs), 0o755); err != nil {
		return nil, err
	}

	doc := fmt.Sprintf(`<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="%s" lang="%s">
<head>
	<meta charset="UTF-8"/>
	<link href="%s" rel="stylesheet" type="text/css"/>
	<title>%s</title>
</head>
<body>
%s
</body>
</html>
`, xmlEscapeText(lang), xmlEscapeText(lang), xmlEscapeText(cssHref), xmlEscapeText(spec.pageTitle), spec.body)

	if err := os.WriteFile(abs, []byte(doc), 0o644); err != nil {
		return nil, err
	}

	updatedMeta := false
	if addToSpine && meta != nil {
		exists := false
		for i := range meta.Pages {
			if strings.EqualFold(path.Base(meta.Pages[i].FileName), fn) {
				meta.Pages[i].Type = spec.semType
				exists = true
				break
			}
		}
		if !exists {
			pg := Page{PageName: spec.pageTitle, FileName: fn, Type: spec.semType}
			if spec.isFront {
				meta.Pages = append([]Page{pg}, meta.Pages...)
			} else {
				meta.Pages = append(meta.Pages, pg)
			}
		}
		if SaveMetadata(projectDir, meta) == nil {
			updatedMeta = true
		}
	}

	return &ElementScaffoldResult{
		RelPath:         rel,
		Title:           spec.pageTitle,
		SemanticType:    spec.semType,
		UpdatedMetadata: updatedMeta,
	}, nil
}

// StoreExportProfile defines a Vellum-style storefront target and smart-link substitutions.
type StoreExportProfile struct {
	ID         string `json:"id"`         // kdp | apple | kobo | bn | gplay | direct
	Name       string `json:"name"`       // Amazon Kindle | Apple Books | Rakuten Kobo | ...
	ReviewURL  string `json:"reviewUrl"`  // replaces {{STORE_REVIEW_URL}}
	SeriesURL  string `json:"seriesUrl"`  // replaces {{STORE_SERIES_URL}}
	AuthorURL  string `json:"authorUrl"`  // replaces {{STORE_AUTHOR_URL}}
}

type StoreBuildResult struct {
	StoreID     string `json:"storeId"`
	StoreName   string `json:"storeName"`
	OutputPath  string `json:"outputPath"`
	SizeBytes   int64  `json:"sizeBytes"`
	SHA256      string `json:"sha256"`
	LinksSwapped int   `json:"linksSwapped"`
}

// BuildStoreProfileEPUB builds a store-tailored EPUB in a temporary staging copy of the project
// (replacing {{STORE_REVIEW_URL}}, {{STORE_SERIES_URL}}, {{STORE_AUTHOR_URL}}, {{STORE_NAME}} tokens
// without mutating the author's source files) and copies the compiled EPUB into dist-stores/<book>-<store>.epub.
func BuildStoreProfileEPUB(projectDir string, prof StoreExportProfile) (*StoreBuildResult, error) {
	if strings.TrimSpace(projectDir) == "" {
		return nil, fmt.Errorf("no project open")
	}
	storeID := strings.ToLower(strings.TrimSpace(prof.ID))
	if storeID == "" {
		storeID = "direct"
	}
	storeName := strings.TrimSpace(prof.Name)
	if storeName == "" {
		storeName = strings.ToUpper(storeID)
	}

	tmpDir, err := os.MkdirTemp("", "ebs-store-build-*")
	if err != nil {
		return nil, err
	}
	defer os.RemoveAll(tmpDir)

	replacer := strings.NewReplacer(
		"{{STORE_NAME}}", xmlEscapeText(storeName),
		"{{STORE_REVIEW_URL}}", xmlEscapeText(strings.TrimSpace(prof.ReviewURL)),
		"{{STORE_SERIES_URL}}", xmlEscapeText(strings.TrimSpace(prof.SeriesURL)),
		"{{STORE_AUTHOR_URL}}", xmlEscapeText(strings.TrimSpace(prof.AuthorURL)),
	)

	swapped := 0
	err = filepath.WalkDir(projectDir, func(p string, d fs.DirEntry, err error) error {
		if err != nil {
			return nil
		}
		if d.IsDir() {
			if p != projectDir && (isIgnoredReportDir(d.Name()) || strings.EqualFold(d.Name(), "dist-stores")) {
				return filepath.SkipDir
			}
			return nil
		}
		rel, rerr := filepath.Rel(projectDir, p)
		if rerr != nil {
			return nil
		}
		ext := strings.ToLower(filepath.Ext(rel))
		if ext == ".epub" {
			return nil
		}
		dst := filepath.Join(tmpDir, rel)
		if err := os.MkdirAll(filepath.Dir(dst), 0o755); err != nil {
			return err
		}
		if ext == ".xhtml" || ext == ".html" || ext == ".htm" {
			raw, rerr := os.ReadFile(p)
			if rerr != nil {
				return rerr
			}
			src := string(raw)
			updated := replacer.Replace(src)
			if updated != src {
				swapped++
			}
			return os.WriteFile(dst, []byte(updated), 0o644)
		}
		return copyFileRaw(p, dst)
	})
	if err != nil {
		return nil, err
	}

	buildRes, err := Build(tmpDir)
	if err != nil {
		return nil, err
	}

	outDir := filepath.Join(projectDir, "dist-stores")
	if err := os.MkdirAll(outDir, 0o755); err != nil {
		return nil, err
	}
	baseName := strings.TrimSuffix(filepath.Base(buildRes.OutputPath), ".epub")
	finalPath := filepath.Join(outDir, fmt.Sprintf("%s-%s.epub", baseName, storeID))
	if err := copyFileRaw(buildRes.OutputPath, finalPath); err != nil {
		return nil, err
	}

	return &StoreBuildResult{
		StoreID:      storeID,
		StoreName:    storeName,
		OutputPath:   finalPath,
		SizeBytes:    buildRes.SizeBytes,
		SHA256:       buildRes.SHA256,
		LinksSwapped: swapped,
	}, nil
}

func copyFileRaw(src, dst string) error {
	in, err := os.Open(src)
	if err != nil {
		return err
	}
	defer in.Close()
	out, err := os.Create(dst)
	if err != nil {
		return err
	}
	defer out.Close()
	_, err = io.Copy(out, in)
	return err
}
