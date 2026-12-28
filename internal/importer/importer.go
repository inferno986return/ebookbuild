package importer

import (
	"archive/zip"
	"bytes"
	"encoding/xml"
	"fmt"
	"html"
	"io"
	"os"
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

// ImportDocument converts Word (.docx), Apple Pages (.pages), LibreOffice (.odt),
// LaTeX/TeX (.tex/.latex), RTF (.rtf), bibisco (.bibisco2), Bibis-Go (.bibis/.json/.db),
// PDF (.pdf), Markdown (.md), HTML/XHTML, and plain text into clean EPUB 3 XHTML — 100% pure Go.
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
		note = "Converted Word (.docx) with headings, bold/italic, lists, quotes & links using pure-Go OOXML parser."

	case ".odt":
		text, err := extractODTBody(sourcePath)
		if err != nil {
			return nil, err
		}
		bodyHTML = text
		note = "Converted LibreOffice Writer (.odt) with headings, styles, lists & footnotes using pure-Go ODF parser."

	case ".rtf":
		text, err := extractRTFBody(sourcePath)
		if err != nil {
			return nil, err
		}
		bodyHTML = text
		note = "Converted Rich Text Format (.rtf) with bold/italic, Unicode & smart quotes using pure-Go RTF parser."

	case ".tex", ".latex", ".ltx":
		text, texTitle, err := extractLaTeXBody(sourcePath)
		if err != nil {
			return nil, err
		}
		if texTitle != "" {
			title = texTitle
		}
		bodyHTML = text
		note = "Converted LaTeX/TeX with chapters/sections, quotes, lists, accents & footnotes using pure-Go parser."

	case ".pages":
		text, pNote, err := extractApplePagesBody(sourcePath)
		if err != nil {
			return nil, err
		}
		bodyHTML = text
		note = pNote

	case ".bibisco2", ".bibis", ".json", ".db", ".sqlite", ".sqlite3":
		text, bTitle, bNote, err := extractBibiscoOrBibisGo(sourcePath)
		if err != nil {
			return nil, err
		}
		if bTitle != "" {
			title = bTitle
		}
		bodyHTML = text
		note = bNote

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
				bodyHTML = sanitizeImportedHTML(inner)
			}
		} else {
			bodyHTML = sanitizeImportedHTML(content)
		}
		note = "Imported HTML/XHTML body into EPUB 3 document template."

	case ".pdf":
		text, pNote, err := extractPDFBodySmart(sourcePath)
		if err != nil {
			return nil, err
		}
		bodyHTML = text
		note = pNote

	case ".docbook":
		out, err := runPandocFallback(sourcePath)
		if err != nil {
			return nil, fmt.Errorf(".docbook import requires pandoc on PATH: %w", err)
		}
		bodyHTML = out
		note = "Converted DocBook via pandoc."

	default:
		return nil, fmt.Errorf("unsupported import format %q (supported: .docx, .odt, .pages, .rtf, .tex, .latex, .bibisco2, .bibis, .pdf, .md, .txt, .html, .xhtml)", ext)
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
	// Protect inline `code` first so asterisks inside code stay literal
	var codeTokens []string
	s = reCode.ReplaceAllStringFunc(s, func(tok string) string {
		inner := strings.TrimPrefix(strings.TrimSuffix(tok, "`"), "`")
		idx := len(codeTokens)
		codeTokens = append(codeTokens, "<code>"+inner+"</code>")
		return fmt.Sprintf("\x00MDC%d\x00", idx)
	})
	s = reLink.ReplaceAllString(s, `<a href="$2">$1</a>`)
	s = parseMarkdownEmphasisGo(s)
	for i, ct := range codeTokens {
		s = strings.ReplaceAll(s, fmt.Sprintf("\x00MDC%d\x00", i), ct)
	}
	return s
}

// parseMarkdownEmphasisGo implements CommonMark-style nested asterisk/underscore emphasis
// so ***bold italic***, **bold *italic* bold**, and *italic **bold** italic* convert cleanly to XHTML.
func parseMarkdownEmphasisGo(src string) string {
	type tok struct {
		kind      int // 0=text, 1=html, 2=delim
		text      string
		ch        byte
		origLen   int
		rem       int
		canOpen   bool
		canClose  bool
		openTags  []string
		closeTags []string
	}
	isSpace := func(b byte) bool { return b == 0 || b == ' ' || b == '\t' || b == '\n' || b == '\r' }
	isPunct := func(b byte) bool {
		if isSpace(b) {
			return false
		}
		return !((b >= 'a' && b <= 'z') || (b >= 'A' && b <= 'Z') || (b >= '0' && b <= '9') || b == '_')
	}

	var toks []tok
	n := len(src)
	for i := 0; i < n; {
		if src[i] == '<' {
			if closeIdx := strings.IndexByte(src[i:], '>'); closeIdx > 0 {
				toks = append(toks, tok{kind: 1, text: src[i : i+closeIdx+1]})
				i += closeIdx + 1
				continue
			}
		}
		if src[i] == '*' || src[i] == '_' {
			ch := src[i]
			j := i
			for j < n && src[j] == ch {
				j++
			}
			var prevB, nextB byte
			if i > 0 {
				prevB = src[i-1]
			}
			if j < n {
				nextB = src[j]
			}
			leftFlank := !isSpace(nextB) && (!isPunct(nextB) || isSpace(prevB) || isPunct(prevB))
			rightFlank := !isSpace(prevB) && (!isPunct(prevB) || isSpace(nextB) || isPunct(nextB))
			canOpen := leftFlank
			canClose := rightFlank
			if ch == '_' {
				canOpen = leftFlank && (!rightFlank || isPunct(prevB))
				canClose = rightFlank && (!leftFlank || isPunct(nextB))
			}
			toks = append(toks, tok{kind: 2, ch: ch, origLen: j - i, rem: j - i, canOpen: canOpen, canClose: canClose})
			i = j
			continue
		}
		j := i + 1
		for j < n && src[j] != '<' && src[j] != '*' && src[j] != '_' {
			j++
		}
		toks = append(toks, tok{kind: 0, text: src[i:j]})
		i = j
	}

	for c := 0; c < len(toks); c++ {
		if toks[c].kind != 2 || !toks[c].canClose || toks[c].rem <= 0 {
			continue
		}
		for toks[c].rem > 0 {
			openerIdx := -1
			for o := c - 1; o >= 0; o-- {
				if toks[o].kind != 2 || toks[o].ch != toks[c].ch || !toks[o].canOpen || toks[o].rem <= 0 {
					continue
				}
				if (toks[c].canOpen || toks[o].canClose) && (toks[c].origLen+toks[o].origLen)%3 == 0 && (toks[c].origLen%3 != 0 || toks[o].origLen%3 != 0) {
					continue
				}
				openerIdx = o
				break
			}
			if openerIdx < 0 {
				break
			}
			use := 1
			if toks[openerIdx].rem >= 2 && toks[c].rem >= 2 {
				use = 2
			}
			toks[openerIdx].rem -= use
			toks[c].rem -= use
			tag := "em"
			if use == 2 {
				tag = "strong"
			}
			toks[openerIdx].openTags = append([]string{"<" + tag + ">"}, toks[openerIdx].openTags...)
			toks[c].closeTags = append(toks[c].closeTags, "</"+tag+">")
		}
	}

	var out strings.Builder
	for _, t := range toks {
		if t.kind != 2 {
			out.WriteString(t.text)
			continue
		}
		for _, ct := range t.closeTags {
			out.WriteString(ct)
		}
		if t.rem > 0 {
			out.WriteString(strings.Repeat(string(t.ch), t.rem))
		}
		for _, ot := range t.openTags {
			out.WriteString(ot)
		}
	}
	return out.String()
}

func extractDocxBody(docxPath string) (string, error) {
	zr, err := zip.OpenReader(docxPath)
	if err != nil {
		return "", fmt.Errorf("open docx: %w", err)
	}
	defer zr.Close()

	var docXML []byte
	rels := make(map[string]string)

	for _, f := range zr.File {
		switch f.Name {
		case "word/document.xml":
			if rc, err := f.Open(); err == nil {
				docXML, _ = io.ReadAll(rc)
				rc.Close()
			}
		case "word/_rels/document.xml.rels":
			if rc, err := f.Open(); err == nil {
				if relBytes, err := io.ReadAll(rc); err == nil {
					rdec := xml.NewDecoder(bytes.NewReader(relBytes))
					for {
						tok, err := rdec.Token()
						if err != nil {
							break
						}
						if se, ok := tok.(xml.StartElement); ok && se.Name.Local == "Relationship" {
							var id, target string
							for _, a := range se.Attr {
								if a.Name.Local == "Id" {
									id = a.Value
								} else if a.Name.Local == "Target" {
									target = a.Value
								}
							}
							if id != "" && target != "" {
								rels[id] = target
							}
						}
					}
				}
				rc.Close()
			}
		}
	}
	if len(docXML) == 0 {
		return "", fmt.Errorf("word/document.xml not found in docx")
	}

	dec := xml.NewDecoder(bytes.NewReader(docXML))
	var out strings.Builder
	var curPara strings.Builder
	var curRun strings.Builder

	inPara := false
	inRun := false
	inRunProps := false
	inText := false
	inList := false
	blockTag := "p"
	isListItem := false
	runBold, runItalic, runSup, runSub := false, false, false, false
	linkHref := ""

	closeList := func() {
		if inList {
			out.WriteString("</ul>\n")
			inList = false
		}
	}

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
				blockTag = "p"
				isListItem = false
				curPara.Reset()
			case "pStyle":
				if inPara {
					for _, a := range t.Attr {
						if a.Name.Local == "val" {
							v := strings.ToLower(a.Value)
							switch {
							case v == "title":
								blockTag = "h1"
							case v == "subtitle":
								blockTag = "h2"
							case strings.HasPrefix(v, "heading"):
								lvl := strings.TrimPrefix(v, "heading")
								lvl = strings.TrimSpace(lvl)
								if len(lvl) == 1 && lvl[0] >= '1' && lvl[0] <= '6' {
									blockTag = "h" + lvl
								} else {
									blockTag = "h2"
								}
							case strings.Contains(v, "quote") || strings.Contains(v, "intensequote"):
								blockTag = "blockquote"
							case strings.Contains(v, "list"):
								isListItem = true
							}
						}
					}
				}
			case "numPr":
				if inPara {
					isListItem = true
				}
			case "hyperlink":
				if inPara {
					linkHref = ""
					for _, a := range t.Attr {
						if a.Name.Local == "id" {
							if target, ok := rels[a.Value]; ok {
								linkHref = target
							}
						}
					}
					if linkHref != "" {
						curPara.WriteString(`<a href="` + html.EscapeString(linkHref) + `">`)
					}
				}
			case "r":
				if inPara {
					inRun = true
					runBold, runItalic, runSup, runSub = false, false, false, false
					curRun.Reset()
				}
			case "rPr":
				if inRun {
					inRunProps = true
				}
			case "b":
				if inRunProps {
					runBold = !isOOXMLFalse(t.Attr)
				}
			case "i":
				if inRunProps {
					runItalic = !isOOXMLFalse(t.Attr)
				}
			case "vertAlign":
				if inRunProps {
					for _, a := range t.Attr {
						if a.Name.Local == "val" {
							if a.Value == "superscript" {
								runSup = true
							} else if a.Value == "subscript" {
								runSub = true
							}
						}
					}
				}
			case "t":
				if inRun {
					inText = true
				}
			case "br":
				if inRun {
					curRun.WriteString("<br/>")
				}
			case "tab":
				if inRun {
					curRun.WriteString(" ")
				}
			}
		case xml.CharData:
			if inPara && inRun && inText {
				curRun.WriteString(html.EscapeString(string(t)))
			}
		case xml.EndElement:
			switch t.Name.Local {
			case "t":
				inText = false
			case "rPr":
				inRunProps = false
			case "r":
				if inRun {
					seg := curRun.String()
					if seg != "" {
						if runSup {
							seg = "<sup>" + seg + "</sup>"
						}
						if runSub {
							seg = "<sub>" + seg + "</sub>"
						}
						if runItalic {
							seg = "<em>" + seg + "</em>"
						}
						if runBold {
							seg = "<strong>" + seg + "</strong>"
						}
						curPara.WriteString(seg)
					}
					inRun = false
				}
			case "hyperlink":
				if linkHref != "" {
					curPara.WriteString("</a>")
					linkHref = ""
				}
			case "p":
				txt := strings.TrimSpace(curPara.String())
				if txt != "" {
					if isListItem && blockTag == "p" {
						if !inList {
							out.WriteString("<ul>\n")
							inList = true
						}
						out.WriteString("  <li>" + txt + "</li>\n")
					} else {
						closeList()
						if blockTag == "blockquote" {
							out.WriteString("<blockquote><p>" + txt + "</p></blockquote>\n")
						} else {
							out.WriteString("<" + blockTag + ">" + txt + "</" + blockTag + ">\n")
						}
					}
				}
				inPara = false
			}
		}
	}
	closeList()
	return strings.TrimSpace(out.String()), nil
}

func isOOXMLFalse(attrs []xml.Attr) bool {
	for _, a := range attrs {
		if a.Name.Local == "val" {
			v := strings.ToLower(a.Value)
			return v == "0" || v == "false" || v == "off"
		}
	}
	return false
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
