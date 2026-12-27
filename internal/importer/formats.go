package importer

import (
	"archive/zip"
	"bytes"
	"database/sql"
	"encoding/json"
	"encoding/xml"
	"fmt"
	"html"
	"io"
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	"strconv"
	"strings"
	"unicode"
	"unicode/utf8"

	"github.com/inferno986return/ebookbuild/internal/pdftools"
	"github.com/inferno986return/ebookbuild/internal/procutil"
	_ "modernc.org/sqlite"
)

// =============================================================================
// 1. LIBREOFFICE / OPENDOCUMENT TEXT (.odt) — 100% Pure Go
// =============================================================================

func extractODTBody(odtPath string) (string, error) {
	zr, err := zip.OpenReader(odtPath)
	if err != nil {
		return "", fmt.Errorf("open odt archive: %w", err)
	}
	defer zr.Close()

	var contentXML []byte
	for _, f := range zr.File {
		if f.Name == "content.xml" {
			rc, err := f.Open()
			if err != nil {
				return "", err
			}
			contentXML, err = io.ReadAll(rc)
			rc.Close()
			if err != nil {
				return "", err
			}
			break
		}
	}
	if len(contentXML) == 0 {
		return "", fmt.Errorf("content.xml not found in .odt archive")
	}

	// Pass 1: Discover automatic span styles (bold / italic)
	type spanStyle struct{ bold, italic bool }
	styles := make(map[string]spanStyle)
	{
		dec := xml.NewDecoder(bytes.NewReader(contentXML))
		var curStyle string
		for {
			tok, err := dec.Token()
			if err != nil {
				break
			}
			switch t := tok.(type) {
			case xml.StartElement:
				if t.Name.Local == "style" {
					curStyle = ""
					for _, a := range t.Attr {
						if a.Name.Local == "name" {
							curStyle = a.Value
						}
					}
				} else if t.Name.Local == "text-properties" && curStyle != "" {
					st := styles[curStyle]
					for _, a := range t.Attr {
						switch a.Name.Local {
						case "font-weight":
							if strings.EqualFold(a.Value, "bold") || a.Value == "700" || a.Value == "600" {
								st.bold = true
							}
						case "font-style":
							if strings.EqualFold(a.Value, "italic") || strings.EqualFold(a.Value, "oblique") {
								st.italic = true
							}
						}
					}
					styles[curStyle] = st
				}
			case xml.EndElement:
				if t.Name.Local == "style" {
					curStyle = ""
				}
			}
		}
	}

	// Pass 2: Convert <office:text> blocks to semantic XHTML
	dec := xml.NewDecoder(bytes.NewReader(contentXML))
	var out strings.Builder
	var cur strings.Builder
	inTextBody := false
	inBlock := false
	blockTag := "p"
	inNote := false
	inList := false
	var spanStack []spanStyle
	var linkHref string
	var footnotes []string
	var curNote strings.Builder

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
			case "text":
				if t.Name.Space == "" || strings.Contains(t.Name.Space, "office") {
					inTextBody = true
				}
			case "h":
				if !inTextBody || inNote {
					continue
				}
				inBlock = true
				lvl := 2
				for _, a := range t.Attr {
					if a.Name.Local == "outline-level" {
						if n, err := strconv.Atoi(a.Value); err == nil && n >= 1 && n <= 6 {
							lvl = n
						}
					}
				}
				blockTag = fmt.Sprintf("h%d", lvl)
				cur.Reset()
			case "p":
				if !inTextBody {
					continue
				}
				if inNote {
					continue
				}
				inBlock = true
				blockTag = "p"
				for _, a := range t.Attr {
					if a.Name.Local == "style-name" {
						sv := strings.ToLower(a.Value)
						if strings.Contains(sv, "title") && !strings.Contains(sv, "subtitle") {
							blockTag = "h1"
						} else if strings.Contains(sv, "quote") || strings.Contains(sv, "citation") {
							blockTag = "blockquote"
						}
					}
				}
				cur.Reset()
			case "list":
				if inTextBody && !inNote && !inList {
					inList = true
					out.WriteString("<ul>\n")
				}
			case "span":
				if inBlock && !inNote {
					var st spanStyle
					for _, a := range t.Attr {
						if a.Name.Local == "style-name" {
							st = styles[a.Value]
						}
					}
					spanStack = append(spanStack, st)
					if st.bold {
						cur.WriteString("<strong>")
					}
					if st.italic {
						cur.WriteString("<em>")
					}
				}
			case "a":
				if inBlock && !inNote {
					linkHref = ""
					for _, a := range t.Attr {
						if a.Name.Local == "href" {
							linkHref = a.Value
						}
					}
					if linkHref != "" {
						cur.WriteString(`<a href="` + html.EscapeString(linkHref) + `">`)
					}
				}
			case "s":
				if inBlock && !inNote {
					cnt := 1
					for _, a := range t.Attr {
						if a.Name.Local == "c" {
							if n, err := strconv.Atoi(a.Value); err == nil && n > 0 {
								cnt = n
							}
						}
					}
					cur.WriteString(strings.Repeat(" ", cnt))
				}
			case "tab":
				if inBlock && !inNote {
					cur.WriteString(" ")
				}
			case "line-break":
				if inBlock && !inNote {
					cur.WriteString("<br/>")
				}
			case "note":
				if inBlock {
					inNote = true
					curNote.Reset()
				}
			}
		case xml.CharData:
			if inNote {
				curNote.WriteString(string(t))
			} else if inBlock {
				cur.WriteString(html.EscapeString(string(t)))
			}
		case xml.EndElement:
			switch t.Name.Local {
			case "span":
				if len(spanStack) > 0 && !inNote {
					st := spanStack[len(spanStack)-1]
					spanStack = spanStack[:len(spanStack)-1]
					if st.italic {
						cur.WriteString("</em>")
					}
					if st.bold {
						cur.WriteString("</strong>")
					}
				}
			case "a":
				if linkHref != "" && !inNote {
					cur.WriteString("</a>")
					linkHref = ""
				}
			case "note":
				if inNote {
					nt := strings.TrimSpace(curNote.String())
					if nt != "" {
						footnotes = append(footnotes, nt)
						idx := len(footnotes)
						cur.WriteString(fmt.Sprintf(`<sup><a href="#fn-%d" id="fnref-%d">%d</a></sup>`, idx, idx, idx))
					}
					inNote = false
				}
			case "list":
				if inList {
					out.WriteString("</ul>\n")
					inList = false
				}
			case "h", "p":
				if inNote {
					continue
				}
				if inBlock {
					txt := strings.TrimSpace(cur.String())
					if txt != "" {
						if inList && blockTag == "p" {
							out.WriteString("  <li>" + txt + "</li>\n")
						} else if blockTag == "blockquote" {
							out.WriteString("<blockquote><p>" + txt + "</p></blockquote>\n")
						} else {
							out.WriteString("<" + blockTag + ">" + txt + "</" + blockTag + ">\n")
						}
					}
					inBlock = false
					spanStack = nil
				}
			}
		}
	}

	if len(footnotes) > 0 {
		out.WriteString("\n<hr/>\n<section epub:type=\"footnotes\">\n<h2>Notes</h2>\n<ol>\n")
		for i, fn := range footnotes {
			out.WriteString(fmt.Sprintf("  <li id=\"fn-%d\"><p>%s <a href=\"#fnref-%d\">↩</a></p></li>\n", i+1, html.EscapeString(fn), i+1))
		}
		out.WriteString("</ol>\n</section>\n")
	}

	return strings.TrimSpace(out.String()), nil
}

// =============================================================================
// 2. RICH TEXT FORMAT (.rtf) — 100% Pure Go RTF 1.x Parser
// =============================================================================

// Windows-1252 high bytes 0x80..0x9F mapped to Unicode runes (smart quotes, dashes, etc.)
var win1252Extra = map[byte]rune{
	0x80: '€', 0x82: '‚', 0x83: 'ƒ', 0x84: '„', 0x85: '…', 0x86: '†', 0x87: '‡',
	0x88: 'ˆ', 0x89: '‰', 0x8A: 'Š', 0x8B: '‹', 0x8C: 'Œ', 0x8E: 'Ž',
	0x91: '‘', 0x92: '’', 0x93: '“', 0x94: '”', 0x95: '•', 0x96: '–', 0x97: '—',
	0x98: '˜', 0x99: '™', 0x9A: 'š', 0x9B: '›', 0x9C: 'œ', 0x9E: 'ž', 0x9F: 'Ÿ',
}

var rtfSkipDestinations = map[string]bool{
	"fonttbl": true, "colortbl": true, "stylesheet": true, "info": true,
	"pict": true, "object": true, "header": true, "footer": true,
	"headerl": true, "headerr": true, "headerf": true, "footerl": true,
	"footerr": true, "footerf": true, "listtable": true, "listoverridetable": true,
	"revtbl": true, "rsidtbl": true, "generator": true, "xmlnstbl": true,
	"datastore": true, "themedata": true, "colorschememapping": true,
	"latentstyles": true, "mmathPr": true, "fldinst": true, "bkmkstart": true, "bkmkend": true,
}

func extractRTFBody(rtfPath string) (string, error) {
	raw, err := os.ReadFile(rtfPath)
	if err != nil {
		return "", err
	}
	return rtfToXHTMLBody(string(raw)), nil
}

func rtfToXHTMLBody(src string) string {
	type rtfState struct {
		bold   bool
		italic bool
		uc     int
		skip   bool
	}
	stack := []rtfState{{uc: 1}}
	cur := func() *rtfState { return &stack[len(stack)-1] }

	var out strings.Builder
	var para strings.Builder
	emOpen, strongOpen := false, false

	syncInline := func(wantBold, wantItalic bool) {
		if emOpen && !wantItalic {
			para.WriteString("</em>")
			emOpen = false
		}
		if strongOpen && !wantBold {
			para.WriteString("</strong>")
			strongOpen = false
		}
		if wantBold && !strongOpen {
			para.WriteString("<strong>")
			strongOpen = true
		}
		if wantItalic && !emOpen {
			para.WriteString("<em>")
			emOpen = true
		}
	}

	writeText := func(s string) {
		if cur().skip || s == "" {
			return
		}
		syncInline(cur().bold, cur().italic)
		para.WriteString(html.EscapeString(s))
	}

	flushPara := func() {
		syncInline(false, false)
		txt := strings.TrimSpace(para.String())
		if txt != "" {
			out.WriteString("<p>" + txt + "</p>\n")
		}
		para.Reset()
	}

	n := len(src)
	i := 0
	for i < n {
		ch := src[i]
		switch ch {
		case '{':
			top := *cur()
			stack = append(stack, top)
			i++
		case '}':
			if len(stack) > 1 {
				stack = stack[:len(stack)-1]
			}
			i++
		case '\r', '\n':
			i++
		case '\\':
			i++
			if i >= n {
				break
			}
			next := src[i]
			// Escaped literal characters & special symbols
			if next == '\\' || next == '{' || next == '}' {
				writeText(string(next))
				i++
				continue
			}
			if next == '*' {
				cur().skip = true
				i++
				continue
			}
			if next == '~' {
				writeText("\u00A0")
				i++
				continue
			}
			if next == '-' || next == '_' {
				if next == '_' {
					writeText("\u2011")
				}
				i++
				continue
			}
			if next == '\r' || next == '\n' {
				flushPara()
				i++
				continue
			}
			// Hex escape \'hh
			if next == '\'' && i+2 < n {
				hexStr := src[i+1 : i+3]
				if v, err := strconv.ParseUint(hexStr, 16, 8); err == nil {
					b := byte(v)
					if r, ok := win1252Extra[b]; ok {
						writeText(string(r))
					} else {
						writeText(string(rune(b)))
					}
				}
				i += 3
				continue
			}
			// Control word \word[num][space]
			if (next >= 'a' && next <= 'z') || (next >= 'A' && next <= 'Z') {
				start := i
				for i < n && ((src[i] >= 'a' && src[i] <= 'z') || (src[i] >= 'A' && src[i] <= 'Z')) {
					i++
				}
				word := src[start:i]
				hasNum := false
				num := 0
				if i < n && (src[i] == '-' || (src[i] >= '0' && src[i] <= '9')) {
					nStart := i
					if src[i] == '-' {
						i++
					}
					for i < n && src[i] >= '0' && src[i] <= '9' {
						i++
					}
					if v, err := strconv.Atoi(src[nStart:i]); err == nil {
						hasNum = true
						num = v
					}
				}
				if i < n && src[i] == ' ' {
					i++
				}

				if rtfSkipDestinations[word] {
					cur().skip = true
					continue
				}
				if cur().skip {
					continue
				}

				switch word {
				case "par":
					flushPara()
				case "line":
					para.WriteString("<br/>")
				case "tab":
					writeText(" ")
				case "b":
					cur().bold = !hasNum || num != 0
				case "i":
					cur().italic = !hasNum || num != 0
				case "plain":
					cur().bold = false
					cur().italic = false
				case "uc":
					if hasNum && num >= 0 {
						cur().uc = num
					}
				case "u":
					if hasNum {
						code := num
						if code < 0 {
							code += 65536
						}
						if code > 0 && utf8.ValidRune(rune(code)) {
							writeText(string(rune(code)))
						}
						// Skip uc fallback bytes/escapes
						for skip := 0; skip < cur().uc && i < n; skip++ {
							if src[i] == '\\' && i+3 < n && src[i+1] == '\'' {
								i += 4
							} else if src[i] == '{' || src[i] == '}' {
								break
							} else {
								i++
							}
						}
					}
				case "emdash":
					writeText("—")
				case "endash":
					writeText("–")
				case "lquote":
					writeText("‘")
				case "rquote":
					writeText("’")
				case "ldblquote":
					writeText("“")
				case "rdblquote":
					writeText("”")
				case "bullet":
					writeText("• ")
				}
			} else {
				i++
			}
		default:
			start := i
			for i < n && src[i] != '\\' && src[i] != '{' && src[i] != '}' && src[i] != '\r' && src[i] != '\n' {
				i++
			}
			writeText(src[start:i])
		}
	}
	flushPara()
	return strings.TrimSpace(out.String())
}

// =============================================================================
// 3. LATEX / TEX (.tex, .latex, .ltx) — 100% Pure Go Parser
// =============================================================================

var (
	reTexComment   = regexp.MustCompile(`(?m)(^|[^\\])%.*$`)
	reTexTitle     = regexp.MustCompile(`\\title\{([^}]*)\}`)
	reTexHeading   = regexp.MustCompile(`^\\(part|chapter|section|subsection|subsubsection)\*?\{(.+)\}\s*$`)
	reTexEmph      = regexp.MustCompile(`\\(?:emph|textit|textsl)\{([^{}]+)\}`)
	reTexBold      = regexp.MustCompile(`\\textbf\{([^{}]+)\}`)
	reTexCode      = regexp.MustCompile(`\\(?:texttt|verb\|)([^{}|]+)[}|]`)
	reTexURL       = regexp.MustCompile(`\\href\{([^}]+)\}\{([^}]+)\}`)
	reTexPlainURL  = regexp.MustCompile(`\\url\{([^}]+)\}`)
	reTexFootnote  = regexp.MustCompile(`\\footnote\{([^{}]+)\}`)
	reTexStripCmd  = regexp.MustCompile(`\\[a-zA-Z]+\*?(?:\[[^\]]*\])?(?:\{([^{}]*)\})?`)
)

func extractLaTeXBody(texPath string) (string, string, error) {
	raw, err := os.ReadFile(texPath)
	if err != nil {
		return "", "", err
	}
	body, title := latexToXHTMLBody(string(raw))
	return body, title, nil
}

func latexToXHTMLBody(src string) (string, string) {
	src = strings.ReplaceAll(src, "\r\n", "\n")
	// Strip comments (keep escaped \%)
	src = reTexComment.ReplaceAllString(src, "$1")

	detectedTitle := ""
	if m := reTexTitle.FindStringSubmatch(src); len(m) == 2 {
		detectedTitle = strings.TrimSpace(decodeLaTeXAccents(m[1]))
	}

	// Narrow to \begin{document}...\end{document} if present
	if idx := strings.Index(src, `\begin{document}`); idx != -1 {
		src = src[idx+len(`\begin{document}`):]
	}
	if idx := strings.Index(src, `\end{document}`); idx != -1 {
		src = src[:idx]
	}

	var footnotes []string
	processInline := func(s string) string {
		s = decodeLaTeXAccents(s)
		// TeX punctuation & quotes
		s = strings.ReplaceAll(s, "``", "“")
		s = strings.ReplaceAll(s, "''", "”")
		s = strings.ReplaceAll(s, "---", "—")
		s = strings.ReplaceAll(s, "--", "–")
		s = strings.ReplaceAll(s, `\ldots`, "…")
		s = strings.ReplaceAll(s, `\dots`, "…")
		s = strings.ReplaceAll(s, `\&`, "&")
		s = strings.ReplaceAll(s, `\%`, "%")
		s = strings.ReplaceAll(s, `\$`, "$")
		s = strings.ReplaceAll(s, `\_`, "_")
		s = strings.ReplaceAll(s, `\#`, "#")
		s = strings.ReplaceAll(s, `~`, "\u00A0")

		// Extract footnotes before HTML-escaping
		s = reTexFootnote.ReplaceAllStringFunc(s, func(m string) string {
			sub := reTexFootnote.FindStringSubmatch(m)
			if len(sub) < 2 {
				return ""
			}
			footnotes = append(footnotes, strings.TrimSpace(sub[1]))
			return fmt.Sprintf("@@FN%d@@", len(footnotes))
		})

		s = html.EscapeString(s)
		s = reTexURL.ReplaceAllString(s, `<a href="$1">$2</a>`)
		s = reTexPlainURL.ReplaceAllString(s, `<a href="$1">$1</a>`)
		for i := 0; i < 3; i++ {
			s = reTexBold.ReplaceAllString(s, "<strong>$1</strong>")
			s = reTexEmph.ReplaceAllString(s, "<em>$1</em>")
			s = reTexCode.ReplaceAllString(s, "<code>$1</code>")
		}
		// Strip remaining unknown TeX commands while keeping brace contents
		s = reTexStripCmd.ReplaceAllString(s, "$1")
		s = strings.ReplaceAll(s, `\\`, "<br/>")
		for idx := 1; idx <= len(footnotes); idx++ {
			tok := fmt.Sprintf("@@FN%d@@", idx)
			s = strings.ReplaceAll(s, tok, fmt.Sprintf(`<sup><a href="#fn-%d" id="fnref-%d">%d</a></sup>`, idx, idx, idx))
		}
		return strings.TrimSpace(s)
	}

	lines := strings.Split(src, "\n")
	var out strings.Builder
	var para []string
	inQuote := false
	listKind := "" // "ul" or "ol"

	flushPara := func() {
		if len(para) == 0 {
			return
		}
		txt := processInline(strings.Join(para, " "))
		para = nil
		if txt == "" {
			return
		}
		if inQuote {
			out.WriteString("<blockquote><p>" + txt + "</p></blockquote>\n")
		} else {
			out.WriteString("<p>" + txt + "</p>\n")
		}
	}

	for _, raw := range lines {
		line := strings.TrimSpace(raw)
		if line == "" {
			flushPara()
			continue
		}
		if line == `\maketitle` || line == `\tableofcontents` || strings.HasPrefix(line, `\usepackage`) || strings.HasPrefix(line, `\documentclass`) {
			continue
		}
		if strings.HasPrefix(line, `\begin{quote}`) || strings.HasPrefix(line, `\begin{quotation}`) || strings.HasPrefix(line, `\begin{verse}`) {
			flushPara()
			inQuote = true
			continue
		}
		if strings.HasPrefix(line, `\end{quote}`) || strings.HasPrefix(line, `\end{quotation}`) || strings.HasPrefix(line, `\end{verse}`) {
			flushPara()
			inQuote = false
			continue
		}
		if strings.HasPrefix(line, `\begin{itemize}`) {
			flushPara()
			listKind = "ul"
			out.WriteString("<ul>\n")
			continue
		}
		if strings.HasPrefix(line, `\begin{enumerate}`) {
			flushPara()
			listKind = "ol"
			out.WriteString("<ol>\n")
			continue
		}
		if strings.HasPrefix(line, `\end{itemize}`) || strings.HasPrefix(line, `\end{enumerate}`) {
			flushPara()
			if listKind != "" {
				out.WriteString("</" + listKind + ">\n")
				listKind = ""
			}
			continue
		}
		if listKind != "" && strings.HasPrefix(line, `\item`) {
			flushPara()
			itemTxt := strings.TrimSpace(strings.TrimPrefix(line, `\item`))
			if strings.HasPrefix(itemTxt, "[") {
				if closeB := strings.IndexByte(itemTxt, ']'); closeB > 0 {
					itemTxt = strings.TrimSpace(itemTxt[closeB+1:])
				}
			}
			out.WriteString("  <li>" + processInline(itemTxt) + "</li>\n")
			continue
		}
		if m := reTexHeading.FindStringSubmatch(line); len(m) == 3 {
			flushPara()
			tag := "h2"
			switch m[1] {
			case "part", "chapter":
				tag = "h1"
			case "section":
				tag = "h2"
			case "subsection":
				tag = "h3"
			case "subsubsection":
				tag = "h4"
			}
			out.WriteString("<" + tag + ">" + processInline(m[2]) + "</" + tag + ">\n")
			continue
		}
		para = append(para, line)
	}
	flushPara()
	if listKind != "" {
		out.WriteString("</" + listKind + ">\n")
	}

	if len(footnotes) > 0 {
		out.WriteString("\n<hr/>\n<section epub:type=\"footnotes\">\n<h2>Notes</h2>\n<ol>\n")
		for i, fn := range footnotes {
			out.WriteString(fmt.Sprintf("  <li id=\"fn-%d\"><p>%s <a href=\"#fnref-%d\">↩</a></p></li>\n", i+1, html.EscapeString(decodeLaTeXAccents(fn)), i+1))
		}
		out.WriteString("</ol>\n</section>\n")
	}

	return strings.TrimSpace(out.String()), detectedTitle
}

func decodeLaTeXAccents(s string) string {
	rep := strings.NewReplacer(
		`\'a`, "á", `\'e`, "é", `\'i`, "í", `\'o`, "ó", `\'u`, "ú", `\'A`, "Á", `\'E`, "É",
		`\`+"`a", "à", `\`+"`e", "è", `\`+"`i", "ì", `\`+"`o", "ò", `\`+"`u", "ù",
		`\^a`, "â", `\^e`, "ê", `\^i`, "î", `\^o`, "ô", `\^u`, "û", `\^c`, "ĉ", `\^g`, "ĝ", `\^h`, "ĥ", `\^j`, "ĵ", `\^s`, "ŝ",
		`\"a`, "ä", `\"e`, "ë", `\"i`, "ï", `\"o`, "ö", `\"u`, "ü", `\"A`, "Ä", `\"O`, "Ö", `\"U`, "Ü",
		`\~n`, "ñ", `\~a`, "ã", `\~o`, "õ",
		`\c{c}`, "ç", `\c{C}`, "Ç", `\u{u}`, "ŭ", `\u{U}`, "Ŭ",
		`\ss{}`, "ß", `\ae{}`, "æ", `\oe{}`, "œ",
	)
	return rep.Replace(s)
}

// =============================================================================
// 4. APPLE PAGES (.pages) — 100% Pure Go (Pages '09 XML, Preview.pdf, or iWork IWA)
// =============================================================================

func extractApplePagesBody(pagesPath string) (string, string, error) {
	info, err := os.Stat(pagesPath)
	if err != nil {
		return "", "", err
	}

	// Strategy A: macOS package directory (.pages folder on disk)
	if info.IsDir() {
		if xmlBytes, err := os.ReadFile(filepath.Join(pagesPath, "index.xml")); err == nil && len(xmlBytes) > 0 {
			return extractPagesXML(xmlBytes), "Imported Apple Pages ('09 index.xml package).", nil
		}
		for _, pdfRel := range []string{filepath.Join("QuickLook", "Preview.pdf"), "preview.pdf"} {
			pdfAbs := filepath.Join(pagesPath, pdfRel)
			if st, err := os.Stat(pdfAbs); err == nil && !st.IsDir() {
				txt, _, perr := pdftools.ExtractText(pdfAbs)
				if perr == nil && strings.TrimSpace(txt) != "" {
					return reflowPDFTextToXHTML(txt), "Imported Apple Pages via embedded QuickLook Preview.pdf.", nil
				}
			}
		}
		if iwa, err := os.ReadFile(filepath.Join(pagesPath, "Index", "Document.iwa")); err == nil && len(iwa) > 0 {
			txt := extractPrintableStringsFromIWA(iwa)
			if txt != "" {
				return plainTextToXHTMLBody(txt), "Imported Apple Pages via pure-Go IWA text stream extractor.", nil
			}
		}
		return "", "", fmt.Errorf("could not extract readable text from Apple Pages package directory")
	}

	// Strategy B: Standard zipped .pages archive (modern iWork / iCloud Pages)
	zr, err := zip.OpenReader(pagesPath)
	if err != nil {
		return "", "", fmt.Errorf("open .pages archive: %w", err)
	}
	defer zr.Close()

	var indexXML []byte
	var previewPDF []byte
	var iwaBlobs [][]byte

	for _, f := range zr.File {
		lower := strings.ToLower(f.Name)
		switch {
		case lower == "index.xml":
			if rc, err := f.Open(); err == nil {
				indexXML, _ = io.ReadAll(rc)
				rc.Close()
			}
		case lower == "quicklook/preview.pdf" || lower == "preview.pdf":
			if rc, err := f.Open(); err == nil {
				previewPDF, _ = io.ReadAll(rc)
				rc.Close()
			}
		case strings.HasPrefix(lower, "index/") && strings.HasSuffix(lower, ".iwa"):
			if rc, err := f.Open(); err == nil {
				if b, err := io.ReadAll(rc); err == nil {
					iwaBlobs = append(iwaBlobs, b)
				}
				rc.Close()
			}
		}
	}

	if len(indexXML) > 0 {
		body := extractPagesXML(indexXML)
		if body != "" {
			return body, "Imported Apple Pages (.pages index.xml) using pure-Go parser.", nil
		}
	}
	if len(previewPDF) > 0 {
		tmpPDF := filepath.Join(os.TempDir(), "ebookbuild-pages-preview.pdf")
		if os.WriteFile(tmpPDF, previewPDF, 0o600) == nil {
			defer os.Remove(tmpPDF)
			if txt, _, perr := pdftools.ExtractText(tmpPDF); perr == nil && strings.TrimSpace(txt) != "" {
				return reflowPDFTextToXHTML(txt), "Imported Apple Pages (.pages) via embedded QuickLook Preview.pdf.", nil
			}
		}
	}
	if len(iwaBlobs) > 0 {
		var combined strings.Builder
		for _, b := range iwaBlobs {
			if s := extractPrintableStringsFromIWA(b); s != "" {
				combined.WriteString(s)
				combined.WriteString("\n\n")
			}
		}
		if strings.TrimSpace(combined.String()) != "" {
			return plainTextToXHTMLBody(combined.String()), "Imported Apple Pages (.pages) via pure-Go IWA text extractor.", nil
		}
	}
	return "", "", fmt.Errorf("no readable Pages text found; in Apple Pages, export to .docx or .epub (or save with Preview) for best fidelity")
}

func extractPagesXML(data []byte) string {
	dec := xml.NewDecoder(bytes.NewReader(data))
	var out strings.Builder
	var cur strings.Builder
	inPara := false
	for {
		tok, err := dec.Token()
		if err != nil {
			break
		}
		switch t := tok.(type) {
		case xml.StartElement:
			if t.Name.Local == "p" {
				inPara = true
				cur.Reset()
			} else if t.Name.Local == "br" && inPara {
				cur.WriteString("<br/>")
			}
		case xml.CharData:
			if inPara {
				cur.WriteString(html.EscapeString(string(t)))
			}
		case xml.EndElement:
			if t.Name.Local == "p" && inPara {
				txt := strings.TrimSpace(cur.String())
				if txt != "" {
					out.WriteString("<p>" + txt + "</p>\n")
				}
				inPara = false
			}
		}
	}
	return strings.TrimSpace(out.String())
}

// extractPrintableStringsFromIWA extracts readable UTF-8 prose runs from an iWork IWA stream
// (decompressed or uncompressed protobuf strings) while filtering internal iWork identifiers.
func extractPrintableStringsFromIWA(data []byte) string {
	var runs []string
	var cur []rune
	flush := func() {
		s := strings.TrimSpace(string(cur))
		cur = cur[:0]
		if len([]rune(s)) < 18 || !strings.ContainsRune(s, ' ') {
			return
		}
		// Skip internal Apple / iWork metadata strings
		for _, bad := range []string{"TSWP", "TSD", "TSS", "KN", "SFWP", "com.apple", "Helvetica", "TimesNewRoman", "http://schemas"} {
			if strings.Contains(s, bad) {
				return
			}
		}
		runs = append(runs, s)
	}

	for len(data) > 0 {
		r, size := utf8.DecodeRune(data)
		if r == utf8.RuneError && size == 1 {
			flush()
			data = data[1:]
			continue
		}
		data = data[size:]
		if r == '\n' || r == '\r' || unicode.IsPrint(r) {
			cur = append(cur, r)
		} else {
			flush()
		}
	}
	flush()
	return strings.Join(runs, "\n\n")
}

// =============================================================================
// 5. PDF (.pdf) — Pure Go with Smart Paragraph Reflow & Hyphenation Healing
// =============================================================================

func extractPDFBodySmart(pdfPath string) (string, string, error) {
	txt, engine, err := pdftools.ExtractText(pdfPath)
	if err != nil {
		return "", "", err
	}
	if strings.TrimSpace(txt) == "" {
		return "", "", fmt.Errorf("PDF contains no selectable text layer (it may be a scanned image PDF — use Studio's Scan & OCR tab!)")
	}
	return reflowPDFTextToXHTML(txt), fmt.Sprintf("Extracted PDF text (%s) with smart paragraph reflow & hyphenation healing.", engine), nil
}

func reflowPDFTextToXHTML(raw string) string {
	raw = strings.ReplaceAll(raw, "\r\n", "\n")
	raw = strings.ReplaceAll(raw, "\f", "\n\n")
	lines := strings.Split(raw, "\n")
	var out strings.Builder
	var buf strings.Builder

	flush := func() {
		p := strings.TrimSpace(buf.String())
		buf.Reset()
		if p == "" {
			return
		}
		// Detect probable chapter headings (short ALL-CAPS or "Chapter X" lines)
		lower := strings.ToLower(p)
		if len(p) <= 72 && (strings.HasPrefix(lower, "chapter ") || strings.HasPrefix(lower, "part ") || strings.HasPrefix(lower, "prologue") || strings.HasPrefix(lower, "epilogue")) {
			out.WriteString("<h2>" + html.EscapeString(p) + "</h2>\n")
			return
		}
		out.WriteString("<p>" + html.EscapeString(p) + "</p>\n")
	}

	for _, ln := range lines {
		t := strings.TrimSpace(ln)
		if t == "" {
			flush()
			continue
		}
		// Skip lone page numbers
		if _, err := strconv.Atoi(t); err == nil && len(t) <= 4 {
			continue
		}
		if buf.Len() > 0 {
			prev := buf.String()
			// Heal end-of-line hyphenation ("pub-\nlishing" -> "publishing")
			if strings.HasSuffix(prev, "-") && !strings.HasSuffix(prev, " -") && len(t) > 0 && unicode.IsLower(rune(t[0])) {
				s := prev[:len(prev)-1]
				buf.Reset()
				buf.WriteString(s)
				buf.WriteString(t)
				continue
			}
			buf.WriteByte(' ')
		}
		buf.WriteString(t)
	}
	flush()
	return strings.TrimSpace(out.String())
}

// =============================================================================
// 6. BIBISCO (.bibisco2) & BIBIS-GO (.bibis / .json / .sqlite / .db) — Pure Go
// =============================================================================

type bibiscoChapter struct {
	Title  string
	Scenes []string // HTML or plain/markdown text per scene
}

func extractBibiscoOrBibisGo(path string) (string, string, string, error) {
	ext := strings.ToLower(filepath.Ext(path))
	switch ext {
	case ".bibisco2":
		return extractBibisco2Zip(path)
	case ".bibis", ".json":
		raw, err := os.ReadFile(path)
		if err != nil {
			return "", "", "", err
		}
		// Might be a ZIP archive disguised as .bibis (like .bibisco2)
		if len(raw) > 4 && raw[0] == 'P' && raw[1] == 'K' {
			return extractBibisco2Zip(path)
		}
		return parseBibisJSON(raw)
	case ".db", ".sqlite", ".sqlite3":
		return extractBibisGoSQLite(path)
	default:
		return "", "", "", fmt.Errorf("unsupported bibisco/Bibis-Go format %q", ext)
	}
}

func extractBibisco2Zip(zipPath string) (string, string, string, error) {
	zr, err := zip.OpenReader(zipPath)
	if err != nil {
		return "", "", "", fmt.Errorf("open bibisco archive: %w", err)
	}
	defer zr.Close()

	for _, f := range zr.File {
		if strings.HasSuffix(strings.ToLower(f.Name), ".json") {
			rc, err := f.Open()
			if err != nil {
				continue
			}
			raw, rerr := io.ReadAll(rc)
			rc.Close()
			if rerr == nil && len(raw) > 20 {
				if body, title, note, perr := parseBibisJSON(raw); perr == nil && body != "" {
					return body, title, note, nil
				}
			}
		}
		if strings.HasSuffix(strings.ToLower(f.Name), ".db") || strings.HasSuffix(strings.ToLower(f.Name), ".sqlite") {
			rc, err := f.Open()
			if err != nil {
				continue
			}
			raw, rerr := io.ReadAll(rc)
			rc.Close()
			if rerr == nil && len(raw) > 16 {
				tmp := filepath.Join(os.TempDir(), "ebookbuild-bibis-import.db")
				if os.WriteFile(tmp, raw, 0o600) == nil {
					defer os.Remove(tmp)
					if body, title, note, serr := extractBibisGoSQLite(tmp); serr == nil && body != "" {
						return body, title, note, nil
					}
				}
			}
		}
	}
	return "", "", "", fmt.Errorf("no chapters/scenes JSON or SQLite database found inside %s", filepath.Base(zipPath))
}

func parseBibisJSON(raw []byte) (string, string, string, error) {
	var root map[string]any
	if err := json.Unmarshal(raw, &root); err != nil {
		return "", "", "", fmt.Errorf("invalid bibisco/Bibis-Go JSON: %w", err)
	}

	bookTitle := stringField(root, "title", "name", "projectName")
	var chapters []bibiscoChapter

	// Shape A: LokiJS bibisco 2 format ({ collections: [ { name: "chapters", data: [...] }, { name: "scenes", data: [...] } ] })
	if cols, ok := root["collections"].([]any); ok {
		chByID := make(map[string]*bibiscoChapter)
		var chOrder []string
		for _, c := range cols {
			cm, _ := c.(map[string]any)
			cname := strings.ToLower(stringField(cm, "name"))
			data, _ := cm["data"].([]any)
			switch cname {
			case "project":
				if len(data) > 0 {
					if pm, ok := data[0].(map[string]any); ok && bookTitle == "" {
						bookTitle = stringField(pm, "name", "title")
					}
				}
			case "chapters":
				for _, item := range data {
					m, _ := item.(map[string]any)
					id := stringField(m, "id", "$loki")
					if id == "" {
						id = fmt.Sprintf("ch-%d", len(chOrder)+1)
					}
					ch := &bibiscoChapter{Title: stringField(m, "title", "name")}
					if ch.Title == "" {
						ch.Title = fmt.Sprintf("Chapter %d", len(chOrder)+1)
					}
					chByID[id] = ch
					chOrder = append(chOrder, id)
				}
			}
		}
		for _, c := range cols {
			cm, _ := c.(map[string]any)
			if strings.ToLower(stringField(cm, "name")) != "scenes" {
				continue
			}
			data, _ := cm["data"].([]any)
			for _, item := range data {
				m, _ := item.(map[string]any)
				chID := stringField(m, "chapterid", "chapterId", "chapter_id")
				txt := extractSceneTextFromMap(m)
				if txt == "" {
					continue
				}
				if ch, ok := chByID[chID]; ok {
					ch.Scenes = append(ch.Scenes, txt)
				} else if len(chOrder) > 0 {
					chByID[chOrder[len(chOrder)-1]].Scenes = append(chByID[chOrder[len(chOrder)-1]].Scenes, txt)
				}
			}
		}
		for _, id := range chOrder {
			chapters = append(chapters, *chByID[id])
		}
	}

	// Shape B: Direct Bibis-Go JSON export ({ title, chapters: [ { title, scenes: [ { text/content/html/markdown } ] } ] })
	if len(chapters) == 0 {
		if chArr, ok := root["chapters"].([]any); ok {
			for idx, item := range chArr {
				m, _ := item.(map[string]any)
				ch := bibiscoChapter{Title: stringField(m, "title", "name")}
				if ch.Title == "" {
					ch.Title = fmt.Sprintf("Chapter %d", idx+1)
				}
				if direct := extractSceneTextFromMap(m); direct != "" {
					ch.Scenes = append(ch.Scenes, direct)
				}
				if scArr, ok := m["scenes"].([]any); ok {
					for _, sc := range scArr {
						if sm, ok := sc.(map[string]any); ok {
							if txt := extractSceneTextFromMap(sm); txt != "" {
								ch.Scenes = append(ch.Scenes, txt)
							}
						}
					}
				}
				chapters = append(chapters, ch)
			}
		}
	}

	if len(chapters) == 0 {
		return "", "", "", fmt.Errorf("no chapters found in bibisco/Bibis-Go JSON")
	}

	body := renderBibisChaptersToXHTML(chapters)
	return body, bookTitle, fmt.Sprintf("Imported %d chapter(s) from bibisco / Bibis-Go project.", len(chapters)), nil
}

func extractBibisGoSQLite(dbPath string) (string, string, string, error) {
	conn, err := sql.Open("sqlite", dbPath)
	if err != nil {
		return "", "", "", fmt.Errorf("open Bibis-Go SQLite DB: %w", err)
	}
	defer conn.Close()

	// Discover chapter & scene tables flexibly
	var chapters []bibiscoChapter
	rows, err := conn.Query(`SELECT id, title FROM chapters ORDER BY position, id`)
	if err != nil {
		rows, err = conn.Query(`SELECT id, title FROM chapters ORDER BY id`)
	}
	if err != nil {
		return "", "", "", fmt.Errorf("SQLite file does not contain a Bibis-Go 'chapters' table: %w", err)
	}
	type chRow struct {
		id    string
		title string
	}
	var chList []chRow
	for rows.Next() {
		var id, title string
		if rows.Scan(&id, &title) == nil {
			chList = append(chList, chRow{id: id, title: title})
		}
	}
	rows.Close()

	for _, c := range chList {
		ch := bibiscoChapter{Title: c.title}
		sRows, sErr := conn.Query(`SELECT content FROM scenes WHERE chapter_id = ? ORDER BY position, id`, c.id)
		if sErr != nil {
			sRows, sErr = conn.Query(`SELECT text FROM scenes WHERE chapter_id = ? ORDER BY id`, c.id)
		}
		if sErr == nil {
			for sRows.Next() {
				var txt string
				if sRows.Scan(&txt) == nil && strings.TrimSpace(txt) != "" {
					ch.Scenes = append(ch.Scenes, txt)
				}
			}
			sRows.Close()
		}
		chapters = append(chapters, ch)
	}

	if len(chapters) == 0 {
		return "", "", "", fmt.Errorf("no chapters found in Bibis-Go SQLite database")
	}
	return renderBibisChaptersToXHTML(chapters), "", fmt.Sprintf("Imported %d chapter(s) from Bibis-Go SQLite project.", len(chapters)), nil
}

func renderBibisChaptersToXHTML(chapters []bibiscoChapter) string {
	var out strings.Builder
	for i, ch := range chapters {
		if i > 0 {
			out.WriteString("\n<hr class=\"chapter-break\"/>\n")
		}
		out.WriteString("<h1>" + html.EscapeString(ch.Title) + "</h1>\n")
		for si, sc := range ch.Scenes {
			if si > 0 {
				out.WriteString("<hr class=\"scene\"/>\n")
			}
			trimmed := strings.TrimSpace(sc)
			if strings.Contains(trimmed, "<p") || strings.Contains(trimmed, "<div") {
				out.WriteString(sanitizeImportedHTML(trimmed) + "\n")
			} else {
				out.WriteString(markdownToXHTMLBody(trimmed) + "\n")
			}
		}
	}
	return strings.TrimSpace(out.String())
}

func extractSceneTextFromMap(m map[string]any) string {
	// bibisco 2 stores scene text inside revisions[last].text
	if revs, ok := m["revisions"].([]any); ok && len(revs) > 0 {
		if last, ok := revs[len(revs)-1].(map[string]any); ok {
			if t := stringField(last, "text", "content", "html", "markdown"); t != "" {
				return t
			}
		}
	}
	return stringField(m, "text", "content", "html", "markdown", "body")
}

func stringField(m map[string]any, keys ...string) string {
	for _, k := range keys {
		if v, ok := m[k]; ok && v != nil {
			switch s := v.(type) {
			case string:
				if strings.TrimSpace(s) != "" {
					return strings.TrimSpace(s)
				}
			case float64:
				return strconv.FormatInt(int64(s), 10)
			}
		}
	}
	return ""
}

// sanitizeImportedHTML cleans common WYSIWYG HTML from bibisco/Quill into valid EPUB 3 XHTML.
func sanitizeImportedHTML(s string) string {
	s = strings.ReplaceAll(s, "<br>", "<br/>")
	s = strings.ReplaceAll(s, "<hr>", "<hr/>")
	s = strings.ReplaceAll(s, "&nbsp;", "&#160;")
	return strings.TrimSpace(s)
}

// runPandocFallback is only invoked when the user explicitly imports an exotic format
// not covered by Studio's built-in pure-Go parsers.
func runPandocFallback(sourcePath string) (string, error) {
	pandoc, err := exec.LookPath("pandoc")
	if err != nil {
		return "", err
	}
	out, err := procutil.Command(pandoc, sourcePath, "-t", "html5").Output()
	if err != nil {
		return "", err
	}
	return sanitizeImportedHTML(string(out)), nil
}
