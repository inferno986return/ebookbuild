package epub

import (
	"fmt"
	"os"
	"path"
	"path/filepath"
	"regexp"
	"strings"
)

// ChapterPaceItem holds Atticus-style chapter pacing metrics for one spine chapter.
type ChapterPaceItem struct {
	RelPath     string `json:"relPath"`
	FileName    string `json:"fileName"`
	Title       string `json:"title"`
	Words       int    `json:"words"`
	EstPages    int    `json:"estPages"`
	ReadingMins int    `json:"readingMins"`
	PaceStatus  string `json:"paceStatus"` // thin | balanced | long
}

type PacingReport struct {
	Chapters        []ChapterPaceItem `json:"chapters"`
	TotalWords      int               `json:"totalWords"`
	TotalPages      int               `json:"totalPages"`
	TotalReadingMin int               `json:"totalReadingMin"`
	AvgWords        int               `json:"avgWords"`
	MaxWords        int               `json:"maxWords"`
}

// GetChapterPacingStats computes ordered chapter word counts and pacing status across the active book.
func GetChapterPacingStats(projectDir string) (*PacingReport, error) {
	if strings.TrimSpace(projectDir) == "" {
		return nil, fmt.Errorf("no project open")
	}
	files, _, meta := resolveContentFilesInSpineOrder(projectDir)
	metaTitles := map[string]string{}
	if meta != nil {
		for _, pg := range meta.Pages {
			metaTitles[strings.ToLower(path.Base(pg.FileName))] = pg.PageName
		}
	}

	rep := &PacingReport{Chapters: make([]ChapterPaceItem, 0, len(files))}
	for _, rel := range files {
		raw, err := os.ReadFile(filepath.Join(projectDir, filepath.FromSlash(rel)))
		if err != nil {
			continue
		}
		src := string(raw)
		body := src
		if m := reSigilBody.FindStringSubmatch(src); len(m) > 1 {
			body = m[1]
		}
		plain := stripTagsText(reXMLComments.ReplaceAllString(body, ""))
		words := len(reSigilWords.FindAllString(plain, -1))
		pages := (words + 249) / 250
		if words > 0 && pages == 0 {
			pages = 1
		}
		mins := (words + 249) / 250
		if words > 0 && mins == 0 {
			mins = 1
		}
		title := metaTitles[strings.ToLower(path.Base(rel))]
		if title == "" {
			if m := reSigilTitle.FindStringSubmatch(src); len(m) > 1 {
				title = strings.TrimSpace(stripTagsText(m[1]))
			}
		}
		if title == "" {
			title = path.Base(rel)
		}
		rep.Chapters = append(rep.Chapters, ChapterPaceItem{
			RelPath:     rel,
			FileName:    path.Base(rel),
			Title:       title,
			Words:       words,
			EstPages:    pages,
			ReadingMins: mins,
			PaceStatus:  "balanced",
		})
		rep.TotalWords += words
		if words > rep.MaxWords {
			rep.MaxWords = words
		}
	}
	if len(rep.Chapters) > 0 {
		rep.AvgWords = rep.TotalWords / len(rep.Chapters)
		for i := range rep.Chapters {
			w := rep.Chapters[i].Words
			if rep.AvgWords >= 200 {
				if float64(w) < float64(rep.AvgWords)*0.40 {
					rep.Chapters[i].PaceStatus = "thin"
				} else if float64(w) > float64(rep.AvgWords)*1.75 {
					rep.Chapters[i].PaceStatus = "long"
				}
			}
		}
	}
	rep.TotalPages = (rep.TotalWords + 249) / 250
	rep.TotalReadingMin = (rep.TotalWords + 249) / 250
	return rep, nil
}

// WriteCleanPrintCSS writes a clean, handcrafted print interior stylesheet (styles/print.css)
// with @page trim, mirror gutter margins, bleed, and verso/recto running headers.
func WriteCleanPrintCSS(projectDir, cssBody string) (string, error) {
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
	rel := path.Join(cssFolder, "print.css")
	if prefix != "" {
		rel = path.Join(prefix, rel)
	}
	abs := filepath.Join(projectDir, filepath.FromSlash(rel))
	if err := os.MkdirAll(filepath.Dir(abs), 0o755); err != nil {
		return "", err
	}
	clean := strings.TrimSpace(cssBody) + "\n"
	if err := os.WriteFile(abs, []byte(clean), 0o644); err != nil {
		return "", err
	}
	return rel, nil
}

// EndnoteConvertResult summarizes a clean inline-footnote -> backmatter endnotes.xhtml conversion.
type EndnoteConvertResult struct {
	EndnotesRelPath string `json:"endnotesRelPath"`
	NotesMoved      int    `json:"notesMoved"`
	FilesUpdated    int    `json:"filesUpdated"`
	UpdatedMetadata bool   `json:"updatedMetadata"`
}

var reInlineFootnoteAside = regexp.MustCompile(`(?is)<aside\b([^>]*\bepub:type\s*=\s*["']footnote["'][^>]*)>(.*?)</aside>\s*`)

// ConvertFootnotesToEndnotes extracts inline <aside epub:type="footnote" id="..."> elements from chapters
// into a clean, handcrafted backmatter endnotes.xhtml grouped by chapter, rewriting noteref & return links cleanly.
func ConvertFootnotesToEndnotes(projectDir, endnotesFile string) (*EndnoteConvertResult, error) {
	if strings.TrimSpace(projectDir) == "" {
		return nil, fmt.Errorf("no project open")
	}
	files, prefix, meta := resolveContentFilesInSpineOrder(projectDir)
	if strings.TrimSpace(endnotesFile) == "" {
		endnotesFile = "endnotes.xhtml"
	}
	endBase := path.Base(filepath.ToSlash(endnotesFile))
	endRel := endBase
	if prefix != "" {
		endRel = path.Join(prefix, endBase)
	}

	type movedNote struct {
		ID      string
		Chapter string
		SrcBase string
		Inner   string
	}
	var allMoved []movedNote
	filesUpdated := 0

	for _, rel := range files {
		base := path.Base(rel)
		if strings.EqualFold(base, endBase) {
			continue
		}
		abs := filepath.Join(projectDir, filepath.FromSlash(rel))
		raw, err := os.ReadFile(abs)
		if err != nil {
			continue
		}
		src := string(raw)
		matches := reInlineFootnoteAside.FindAllStringSubmatch(src, -1)
		if len(matches) == 0 {
			continue
		}
		chapTitle := base
		if m := reSigilTitle.FindStringSubmatch(src); len(m) > 1 {
			if t := strings.TrimSpace(stripTagsText(m[1])); t != "" {
				chapTitle = t
			}
		}

		updated := src
		movedHere := 0
		for _, m := range matches {
			attrs := m[1]
			inner := strings.TrimSpace(m[2])
			id := ""
			if im := reSigilIDAttr.FindStringSubmatch(attrs); len(im) > 1 {
				id = im[1]
			}
			if id == "" {
				id = fmt.Sprintf("en-%d", len(allMoved)+1)
			}
			// Rewrite intra-file return link href="#..." inside the note to href="<chapter>#..."
			innerRewritten := regexp.MustCompile(`(?i)href\s*=\s*"#([^"]+)"`).ReplaceAllString(inner, `href="`+base+`#$1"`)
			allMoved = append(allMoved, movedNote{
				ID:      id,
				Chapter: chapTitle,
				SrcBase: base,
				Inner:   innerRewritten,
			})
			// Rewrite chapter's link href="#<id>" -> href="endnotes.xhtml#<id>"
			updated = strings.ReplaceAll(updated, `href="#`+id+`"`, `href="`+endBase+`#`+id+`"`)
			updated = strings.ReplaceAll(updated, `href='#`+id+`'`, `href='`+endBase+`#`+id+`'`)
			movedHere++
		}
		updated = reInlineFootnoteAside.ReplaceAllString(updated, "")
		if movedHere > 0 && updated != src {
			if err := os.WriteFile(abs, []byte(updated), 0o644); err != nil {
				return nil, err
			}
			filesUpdated++
		}
	}

	if len(allMoved) == 0 {
		return nil, fmt.Errorf("no inline <aside epub:type=\"footnote\"> elements found across chapters")
	}

	lang := "en"
	cssHref := "styles/stylesheet.css"
	if meta != nil && meta.Language != "" {
		lang = meta.Language
	}
	var body strings.Builder
	body.WriteString("\t<section epub:type=\"endnotes\">\n")
	body.WriteString("\t\t<h1 class=\"heading\">Notes</h1>\n")
	lastChap := ""
	for _, n := range allMoved {
		if n.Chapter != lastChap {
			body.WriteString("\t\t<h2 class=\"subheading\">" + xmlEscapeText(n.Chapter) + "</h2>\n")
			lastChap = n.Chapter
		}
		body.WriteString(fmt.Sprintf("\t\t<aside epub:type=\"endnote\" id=\"%s\" class=\"endnote\">\n\t\t\t%s\n\t\t</aside>\n", xmlEscapeText(n.ID), n.Inner))
	}
	body.WriteString("\t</section>")

	doc := fmt.Sprintf(`<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="%s" lang="%s">
<head>
	<meta charset="UTF-8"/>
	<link href="%s" rel="stylesheet" type="text/css"/>
	<title>Notes</title>
</head>
<body>
%s
</body>
</html>
`, xmlEscapeText(lang), xmlEscapeText(lang), xmlEscapeText(cssHref), body.String())

	endAbs := filepath.Join(projectDir, filepath.FromSlash(endRel))
	if err := os.WriteFile(endAbs, []byte(doc), 0o644); err != nil {
		return nil, err
	}

	updatedMeta := false
	if meta != nil {
		exists := false
		for i := range meta.Pages {
			if strings.EqualFold(path.Base(meta.Pages[i].FileName), endBase) {
				meta.Pages[i].Type = "endnotes"
				exists = true
				break
			}
		}
		if !exists {
			meta.Pages = append(meta.Pages, Page{PageName: "Notes", FileName: endBase, Type: "endnotes"})
		}
		if SaveMetadata(projectDir, meta) == nil {
			updatedMeta = true
		}
	}

	return &EndnoteConvertResult{
		EndnotesRelPath: endRel,
		NotesMoved:      len(allMoved),
		FilesUpdated:    filesUpdated,
		UpdatedMetadata: updatedMeta,
	}, nil
}
