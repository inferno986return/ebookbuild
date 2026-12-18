package importer

import (
	"archive/zip"
	"bytes"
	"encoding/xml"
	"fmt"
	"html"
	"io"
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	"strings"
)

// ImportResult describes the XHTML generated from an imported manuscript.
type ImportResult struct {
	SourcePath string `json:"sourcePath"`
	TargetFile string `json:"targetFile"`
	Title      string `json:"title"`
	WordCount  int    `json:"wordCount"`
	XHTML      string `json:"xhtml"`
	Format     string `json:"format"`
	Note       string `json:"note"`
}

var (
	reBold       = regexp.MustCompile(`\*\*(.+?)\*\*`)
	reItalic     = regexp.MustCompile(`\*(.+?)\*`)
	reCode       = regexp.MustCompile("`([^`]+)`")
	reLink       = regexp.MustCompile(`\[([^\]]+)\]\(([^)]+)\)`)
	reOrderedLst = regexp.MustCompile(`^\d+\.\s+(.*)$`)
)

// ImportDocument converts .md, .txt, .html, .xhtml, .docx (pure Go) — or .pdf via pdftotext if available —
// into clean EPUB 3 XHTML ready for OEBPS/. Inspired by legacy/chooseimport.py and legacy/importfile.py.
func ImportDocument(sourcePath string) (*ImportResult, error) {
	ext := strings.ToLower(filepath.Ext(sourcePath))
	base := strings.TrimSuffix(filepath.Base(sourcePath), filepath.Ext(sourcePath))
	title := strings.ReplaceAll(strings.ReplaceAll(base, "_", " "), "-", " ")
	targetFile := sanitizeFilename(base) + ".xhtml"

	var bodyHTML string
	var note string

	switch ext {
	case ".md", ".markdown":
		raw, err := os.ReadFile(sourcePath)
		if err != nil {
			return nil, err
		}
		bodyHTML = markdownToXHTMLBody(string(raw))
		note = "Converted Markdown to clean EPUB 3 XHTML."

	case ".txt":
		raw, err := os.ReadFile(sourcePath)
		if err != nil {
			return nil, err
		}
		bodyHTML = plainTextToXHTMLBody(string(raw))
		note = "Converted plain text paragraphs to clean EPUB 3 XHTML."

	case ".docx":
		text, err := extractDocxBody(sourcePath)
		if err != nil {
			return nil, err
		}
		bodyHTML = text
		note = "Converted Word (.docx) paragraphs using built-in Go OOXML parser."

	case ".html", ".xhtml", ".htm":
		raw, err := os.ReadFile(sourcePath)
		if err != nil {
			return nil, err
		}
		content := string(raw)
		if idx := strings.Index(strings.ToLower(content), "<body"); idx != -1 {
			if endTag := strings.Index(content[idx:], ">"); endTag != -1 {
				inner := content[idx+endTag+1:]
				if closeIdx := strings.LastIndex(strings.ToLower(inner), "</body>"); closeIdx != -1 {
					inner = inner[:closeIdx]
				}
				bodyHTML = strings.TrimSpace(inner)
			}
		} else {
			bodyHTML = strings.TrimSpace(content)
		}
		note = "Imported HTML/XHTML body into EPUB 3 document template."

	case ".pdf":
		pdftotext, err := exec.LookPath("pdftotext")
		if err != nil {
			return nil, fmt.Errorf("PDF import requires 'pdftotext' (poppler-utils) on PATH; install poppler-utils or export to .docx/.md first")
		}
		out, err := exec.Command(pdftotext, sourcePath, "-").Output()
		if err != nil {
			return nil, fmt.Errorf("pdftotext failed: %w", err)
		}
		bodyHTML = plainTextToXHTMLBody(string(out))
		note = "Extracted PDF text via pdftotext into clean EPUB 3 XHTML."

	case ".odt", ".tex", ".docbook", ".rtf":
		pandoc, err := exec.LookPath("pandoc")
		if err != nil {
			return nil, fmt.Errorf("%s import uses pandoc (as in legacy/importfile.py), which is not currently on PATH", ext)
		}
		out, err := exec.Command(pandoc, sourcePath, "-t", "html5").Output()
		if err != nil {
			return nil, fmt.Errorf("pandoc conversion failed: %w", err)
		}
		bodyHTML = strings.TrimSpace(string(out))
		note = fmt.Sprintf("Converted %s via pandoc.", ext)

	default:
		return nil, fmt.Errorf("unsupported import format %q (supported: .md, .txt, .docx, .html, .xhtml, .pdf, .odt, .tex)", ext)
	}

	xhtml := wrapEPUB3XHTML(title, bodyHTML)
	words := len(strings.Fields(stripTags(bodyHTML)))

	return &ImportResult{
		SourcePath: sourcePath,
		TargetFile: targetFile,
		Title:      title,
		WordCount:  words,
		XHTML:      xhtml,
		Format:     strings.TrimPrefix(ext, "."),
		Note:       note,
	}, nil
}

func wrapEPUB3XHTML(title, body string) string {
	return fmt.Sprintf(`<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="en" lang="en">
<head>
	<meta charset="utf-8"/>
	<title>%s</title>
	<link rel="stylesheet" type="text/css" href="styles/stylesheet.css"/>
</head>

<body>
%s
</body>
</html>
`, html.EscapeString(title), formatMotleyBody(body))
}

// formatMotleyBody applies Motley Press house style:
// - Content inside <body> starts indented with 1 tab (\t).
// - Continuation <p> paragraphs are indented with 2 tabs (\t\t).
// - Non-<p> blocks are spaced out with blank lines, and indentation resets to 1 tab
//   whenever there is a block/margin above (first paragraph after heading/rule/break).
func formatMotleyBody(body string) string {
	lines := strings.Split(strings.ReplaceAll(body, "\r\n", "\n"), "\n")
	var out []string
	resetIndent := true

	for _, raw := range lines {
		line := strings.TrimSpace(raw)
		if line == "" {
			resetIndent = true
			if len(out) > 0 && out[len(out)-1] != "" {
				out = append(out, "")
			}
			continue
		}
		lower := strings.ToLower(line)
		isPara := strings.HasPrefix(lower, "<p>") || strings.HasPrefix(lower, "<p ")
		hasTopMargin := strings.Contains(lower, "noindent") || strings.Contains(lower, "class=\"top") || strings.Contains(lower, " top")

		if isPara {
			if resetIndent || hasTopMargin {
				if strings.HasPrefix(lower, "<p>") && resetIndent {
					line = `<p class="noindent">` + line[3:]
				}
				out = append(out, "\t"+line)
				resetIndent = false
			} else {
				out = append(out, "\t\t"+line)
			}
		} else {
			if len(out) > 0 && out[len(out)-1] != "" {
				out = append(out, "")
			}
			out = append(out, "\t"+line)
			out = append(out, "")
			resetIndent = true
		}
	}

	for len(out) > 0 && out[len(out)-1] == "" {
		out = out[:len(out)-1]
	}
	return strings.Join(out, "\n")
}

func plainTextToXHTMLBody(text string) string {
	text = strings.ReplaceAll(text, "\r\n", "\n")
	blocks := strings.Split(text, "\n\n")
	var out strings.Builder
	for _, b := range blocks {
		p := strings.TrimSpace(strings.ReplaceAll(b, "\n", " "))
		if p == "" {
			continue
		}
		out.WriteString("<p>")
		out.WriteString(html.EscapeString(p))
		out.WriteString("</p>\n")
	}
	return strings.TrimSpace(out.String())
}

func markdownToXHTMLBody(md string) string {
	md = strings.ReplaceAll(md, "\r\n", "\n")
	lines := strings.Split(md, "\n")
	var out strings.Builder
	var para []string
	var listType string // "ul" or "ol"
	inCode := false
	var codeLines []string

	flushPara := func() {
		if len(para) == 0 {
			return
		}
		text := inlineMarkdown(strings.Join(para, " "))
		out.WriteString("<p>" + text + "</p>\n")
		para = nil
	}
	closeList := func() {
		if listType != "" {
			out.WriteString("</" + listType + ">\n")
			listType = ""
		}
	}

	for _, raw := range lines {
		trimmed := strings.TrimSpace(raw)

		if strings.HasPrefix(trimmed, "```") {
			flushPara()
			closeList()
			if !inCode {
				inCode = true
				codeLines = nil
			} else {
				out.WriteString("<pre><code>" + html.EscapeString(strings.Join(codeLines, "\n")) + "</code></pre>\n")
				inCode = false
			}
			continue
		}
		if inCode {
			codeLines = append(codeLines, raw)
			continue
		}

		if trimmed == "" {
			flushPara()
			closeList()
			continue
		}

		switch {
		case strings.HasPrefix(trimmed, "#### "):
			flushPara()
			closeList()
			out.WriteString("<h4>" + inlineMarkdown(strings.TrimPrefix(trimmed, "#### ")) + "</h4>\n")
		case strings.HasPrefix(trimmed, "### "):
			flushPara()
			closeList()
			out.WriteString("<h3>" + inlineMarkdown(strings.TrimPrefix(trimmed, "### ")) + "</h3>\n")
		case strings.HasPrefix(trimmed, "## "):
			flushPara()
			closeList()
			out.WriteString("<h2>" + inlineMarkdown(strings.TrimPrefix(trimmed, "## ")) + "</h2>\n")
		case strings.HasPrefix(trimmed, "# "):
			flushPara()
			closeList()
			out.WriteString("<h1>" + inlineMarkdown(strings.TrimPrefix(trimmed, "# ")) + "</h1>\n")
		case strings.HasPrefix(trimmed, "> "):
			flushPara()
			closeList()
			out.WriteString("<blockquote><p>" + inlineMarkdown(strings.TrimPrefix(trimmed, "> ")) + "</p></blockquote>\n")
		case strings.HasPrefix(trimmed, "- ") || strings.HasPrefix(trimmed, "* "):
			flushPara()
			if listType != "ul" {
				closeList()
				listType = "ul"
				out.WriteString("<ul>\n")
			}
			out.WriteString("  <li>" + inlineMarkdown(trimmed[2:]) + "</li>\n")
		case reOrderedLst.MatchString(trimmed):
			flushPara()
			if listType != "ol" {
				closeList()
				listType = "ol"
				out.WriteString("<ol>\n")
			}
			m := reOrderedLst.FindStringSubmatch(trimmed)
			out.WriteString("  <li>" + inlineMarkdown(m[1]) + "</li>\n")
		case trimmed == "---" || trimmed == "***":
			flushPara()
			closeList()
			out.WriteString("<hr/>\n")
		default:
			closeList()
			para = append(para, trimmed)
		}
	}
	if inCode {
		out.WriteString("<pre><code>" + html.EscapeString(strings.Join(codeLines, "\n")) + "</code></pre>\n")
	}
	flushPara()
	closeList()
	return strings.TrimSpace(out.String())
}

func inlineMarkdown(s string) string {
	s = html.EscapeString(s)
	s = reLink.ReplaceAllString(s, `<a href="$2">$1</a>`)
	s = reBold.ReplaceAllString(s, "<strong>$1</strong>")
	s = reItalic.ReplaceAllString(s, "<em>$1</em>")
	s = reCode.ReplaceAllString(s, "<code>$1</code>")
	return s
}

func extractDocxBody(docxPath string) (string, error) {
	zr, err := zip.OpenReader(docxPath)
	if err != nil {
		return "", fmt.Errorf("open docx: %w", err)
	}
	defer zr.Close()

	var docXML []byte
	for _, f := range zr.File {
		if f.Name == "word/document.xml" {
			rc, err := f.Open()
			if err != nil {
				return "", err
			}
			docXML, err = io.ReadAll(rc)
			rc.Close()
			if err != nil {
				return "", err
			}
			break
		}
	}
	if len(docXML) == 0 {
		return "", fmt.Errorf("word/document.xml not found in docx")
	}

	dec := xml.NewDecoder(bytes.NewReader(docXML))
	var out strings.Builder
	var curPara strings.Builder
	inPara := false
	inText := false
	isHeading := false

	for {
		tok, err := dec.Token()
		if err == io.EOF {
			break
		}
		if err != nil {
			return "", err
		}
		switch t := tok.(type) {
		case xml.StartElement:
			switch t.Name.Local {
			case "p":
				inPara = true
				isHeading = false
				curPara.Reset()
			case "pStyle":
				for _, a := range t.Attr {
					if a.Name.Local == "val" && strings.HasPrefix(strings.ToLower(a.Value), "heading") {
						isHeading = true
					}
				}
			case "t":
				inText = true
			}
		case xml.CharData:
			if inPara && inText {
				curPara.Write(t)
			}
		case xml.EndElement:
			switch t.Name.Local {
			case "t":
				inText = false
			case "p":
				text := strings.TrimSpace(curPara.String())
				if text != "" {
					if isHeading {
						out.WriteString("<h2>" + html.EscapeString(text) + "</h2>\n")
					} else {
						out.WriteString("<p>" + html.EscapeString(text) + "</p>\n")
					}
				}
				inPara = false
			}
		}
	}
	return strings.TrimSpace(out.String()), nil
}

func indentBlock(s, prefix string) string {
	lines := strings.Split(s, "\n")
	for i, l := range lines {
		if strings.TrimSpace(l) != "" {
			lines[i] = prefix + l
		}
	}
	return strings.Join(lines, "\n")
}

func sanitizeFilename(name string) string {
	name = strings.ToLower(strings.TrimSpace(name))
	var b strings.Builder
	for _, r := range name {
		if (r >= 'a' && r <= 'z') || (r >= '0' && r <= '9') || r == '-' || r == '_' {
			b.WriteRune(r)
		} else if r == ' ' {
			b.WriteByte('-')
		}
	}
	out := strings.Trim(b.String(), "-")
	if out == "" {
		return "imported-chapter"
	}
	return out
}

var reTags = regexp.MustCompile(`<[^>]+>`)

func stripTags(s string) string {
	return reTags.ReplaceAllString(s, " ")
}
