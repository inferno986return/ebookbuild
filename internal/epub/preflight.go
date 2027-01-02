package epub

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io/fs"
	"net/url"
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	"runtime"
	"sort"
	"strconv"
	"strings"

	"github.com/inferno986return/ebookbuild/internal/procutil"
)

var (
	reXMLCommentStrip = regexp.MustCompile(`<!--[\s\S]*?-->`)
	reNamedEntity     = regexp.MustCompile(`&([a-zA-Z][a-zA-Z0-9]*);`)
	reBareAmpersand   = regexp.MustCompile(`&(?:[^#a-zA-Z]|#[xX]?[^0-9a-fA-F;]|[a-zA-Z][a-zA-Z0-9]*[^;a-zA-Z0-9]|$)`)
	reHTMLOpenTag     = regexp.MustCompile(`(?is)<html\b([^>]*)>`)
	reIDAttr          = regexp.MustCompile(`\bid\s*=\s*(?:"([^"]*)"|'([^']*)')`)
	reObsoleteTag     = regexp.MustCompile(`(?i)<\s*(font|center|big|strike|tt|marquee|blink|frame|frameset|basefont)\b`)
	reTitleTag        = regexp.MustCompile(`(?is)<title\b[^>]*>([\s\S]*?)</title>`)
	rePresentAttr     = regexp.MustCompile(`(?i)\b(align|valign|bgcolor|border|cellpadding|cellspacing)\s*=`)
	reHrefSrcAttr     = regexp.MustCompile(`(?i)\b(href|src|xlink:href)\s*=\s*(?:"([^"]*)"|'([^']*)')`)
	reImgTag          = regexp.MustCompile(`(?is)<img\b([^>]*)>`)
	reAltAttr         = regexp.MustCompile(`(?i)\balt\s*=`)
	reHeadingTag      = regexp.MustCompile(`(?is)<h([1-6])\b[^>]*>([\s\S]*?)</h[1-6]>`)
	reStripInnerTags  = regexp.MustCompile(`<[^>]+>`)
	reEmptyPara       = regexp.MustCompile(`(?i)<p\b[^>]*>(?:\s|&#160;|&#x0*a0;|&nbsp;|<br\s*/?>)*</p>`)
	reInlineStyleAttr = regexp.MustCompile(`(?i)\bstyle\s*=\s*(?:"[^"]*"|'[^']*')`)
	reCSSUrlRef       = regexp.MustCompile(`(?i)url\(\s*(?:"([^"]+)"|'([^']+)'|([^)'"\s]+))\s*\)`)
	reCSSFixedPos     = regexp.MustCompile(`(?i)\bposition\s*:\s*fixed\b`)
	reCSSDirection    = regexp.MustCompile(`(?i)\b(direction|unicode-bidi)\s*:`)
	reCSSRemoteImport = regexp.MustCompile(`(?i)@import\s+(?:url\(\s*)?['"]?https?://`)
	reBCP47           = regexp.MustCompile(`^[a-zA-Z]{2,3}(?:-[a-zA-Z0-9]{2,8})*$`)
	reEpubTypeOrRole  = regexp.MustCompile(`(?i)\b(epub:type|role)\s*=`)
	reValidXMLID      = regexp.MustCompile(`^[A-Za-z_][A-Za-z0-9_.:-]*$`)
	reEpubCheckLine   = regexp.MustCompile(`(?i)^(FATAL|ERROR|WARNING|INFO|USAGE)\s*\(([A-Z]+-\d+[a-z]?)\):\s*(.+?)(?:\((\d+)(?:,(\d+))?\))?:\s*(.+)$`)
)

// Approved archival / permanent-citation hosts exempt from link-rot flagging.
var approvedArchiveHosts = map[string]bool{
	"archive.org":      true,
	"web.archive.org":  true,
	"archive.today":    true,
	"archive.is":       true,
	"archive.ph":       true,
	"archive.fo":       true,
	"archive.li":       true,
	"archive.md":       true,
	"archive.vn":       true,
	"perma.cc":         true,
	"ghostarchive.org": true,
	"webcitation.org":  true,
	"doi.org":          true,
	"dx.doi.org":       true,
}

// Technical XML/namespace/standard hosts that are never web citations subject to link rot.
var ignoredTechnicalHosts = map[string]bool{
	"www.w3.org":        true,
	"w3.org":            true,
	"www.idpf.org":      true,
	"idpf.org":          true,
	"purl.org":          true,
	"ns.adobe.com":      true,
	"creativecommons.org": true,
	"www.gnu.org":       true,
	"spdx.org":          true,
}

func isApprovedArchiveURL(rawURL string) bool {
	u, err := url.Parse(strings.TrimSpace(rawURL))
	if err != nil {
		return false
	}
	host := strings.ToLower(u.Hostname())
	if approvedArchiveHosts[host] {
		return true
	}
	for ah := range approvedArchiveHosts {
		if strings.HasSuffix(host, "."+ah) {
			return true
		}
	}
	return false
}

func isIgnoredTechnicalURL(rawURL string) bool {
	u, err := url.Parse(strings.TrimSpace(rawURL))
	if err != nil {
		return false
	}
	host := strings.ToLower(u.Hostname())
	return ignoredTechnicalHosts[host]
}

func hasNearbyArchiveLink(src string, matchStart, matchEnd int) bool {
	// Look in a ±420-byte window around the link (same footnote/paragraph/list item)
	lo := matchStart - 420
	if lo < 0 {
		lo = 0
	}
	hi := matchEnd + 420
	if hi > len(src) {
		hi = len(src)
	}
	window := strings.ToLower(src[lo:hi])
	for _, token := range []string{
		"web.archive.org", "archive.org/web/",
		"archive.today/", "archive.is/", "archive.ph/", "archive.fo/", "archive.li/", "archive.md/", "archive.vn/",
		"perma.cc/", "ghostarchive.org/",
	} {
		if strings.Contains(window, token) {
			return true
		}
	}
	return false
}

// xmlStandardEntities are the ONLY 5 named entities legal in XML / EPUB 3 XHTML without a DTD.
var xmlStandardEntities = map[string]bool{
	"amp":  true,
	"lt":   true,
	"gt":   true,
	"quot": true,
	"apos": true,
}

func sourceLineSnippet(src string, line int) string {
	if src == "" || line < 1 {
		return ""
	}
	lines := strings.Split(src, "\n")
	if line > len(lines) {
		return ""
	}
	s := strings.TrimSuffix(lines[line-1], "\r")
	if len(s) > 160 {
		s = s[:160] + "…"
	}
	return s
}

func addPreflightDiagSpan(diags *[]Diagnostic, cfg PreflightRuleConfig, ruleID, file, src string, startOff, endOff int, msg string) {
	rule, active := EffectiveRule(ruleID, cfg)
	if !active {
		return
	}
	ln, col := lineColAtByteOffset(src, startOff)
	endCol := col
	if endOff > startOff && endOff <= len(src) {
		endLn, ec := lineColAtByteOffset(src, endOff)
		if endLn == ln && ec > col {
			endCol = ec
		} else {
			endCol = col + 1
		}
	}
	*diags = append(*diags, Diagnostic{
		Severity:      rule.Severity,
		Code:          rule.ID,
		EpubcheckCode: rule.EpubcheckEquiv,
		Source:        "preflight",
		Category:      rule.Category,
		File:          filepath.ToSlash(file),
		Line:          ln,
		Column:        col,
		EndColumn:     endCol,
		Snippet:       sourceLineSnippet(src, ln),
		Message:       msg,
		Hint:          rule.Hint,
	})
}

func addPreflightDiagPos(diags *[]Diagnostic, cfg PreflightRuleConfig, ruleID, file, src string, line, col int, msg string) {
	rule, active := EffectiveRule(ruleID, cfg)
	if !active {
		return
	}
	*diags = append(*diags, Diagnostic{
		Severity:      rule.Severity,
		Code:          rule.ID,
		EpubcheckCode: rule.EpubcheckEquiv,
		Source:        "preflight",
		Category:      rule.Category,
		File:          filepath.ToSlash(file),
		Line:          line,
		Column:        col,
		Snippet:       sourceLineSnippet(src, line),
		Message:       msg,
		Hint:          rule.Hint,
	})
}

// stripXMLCommentsPreserveLines replaces XML comments with same-line-count spaces
// so every regex match keeps its exact original 1-based line AND column.
func stripXMLCommentsPreserveLines(src string) string {
	return reXMLCommentStrip.ReplaceAllStringFunc(src, func(m string) string {
		var b strings.Builder
		b.Grow(len(m))
		for i := 0; i < len(m); i++ {
			if m[i] == '\n' {
				b.WriteByte('\n')
			} else {
				b.WriteByte(' ')
			}
		}
		return b.String()
	})
}

func stripCSSCommentsPreserveLines(src string) string {
	return reCSSComments.ReplaceAllStringFunc(src, func(m string) string {
		var b strings.Builder
		b.Grow(len(m))
		for i := 0; i < len(m); i++ {
			if m[i] == '\n' {
				b.WriteByte('\n')
			} else {
				b.WriteByte(' ')
			}
		}
		return b.String()
	})
}

// PreflightBuffer runs the separate Pre-Flight Rulelist on a single in-memory file buffer.
// Designed to run live while editing or on save in < 2ms, before building or running EPUBCheck.
func PreflightBuffer(projectDir, relPath, content string, cfg PreflightRuleConfig) []Diagnostic {
	cfg = MergeProjectRuleConfig(projectDir, cfg)
	diags := make([]Diagnostic, 0)
	relSlash := filepath.ToSlash(strings.TrimSpace(relPath))
	base := strings.ToLower(filepath.Base(relSlash))
	ext := strings.ToLower(filepath.Ext(relSlash))

	isEPUB2 := false
	if projectDir != "" {
		if m, err := LoadMetadata(projectDir); err == nil && m.IsEPUB2() {
			isEPUB2 = true
		}
	}

	switch {
	case base == "metadata.json":
		preflightMetadataBuffer(projectDir, relSlash, content, cfg, &diags)
	case ext == ".css":
		preflightCSSBuffer(projectDir, relSlash, content, cfg, &diags, nil)
	case ext == ".xhtml" || ext == ".html" || ext == ".htm":
		preflightXHTMLBuffer(projectDir, relSlash, content, cfg, &diags, nil, nil, isEPUB2)
	case ext == ".xml" || ext == ".opf" || ext == ".ncx" || ext == ".svg":
		if ln, col, xerr := checkXMLWellFormedDetailed([]byte(content)); xerr != nil {
			addPreflightDiagPos(&diags, cfg, "PRE-XML-001", relSlash, content, ln, col, fmt.Sprintf("XML syntax error: %v", xerr))
		}
	}

	sortDiagnostics(diags)
	return diags
}

func preflightMetadataBuffer(projectDir, relPath, content string, cfg PreflightRuleConfig, diags *[]Diagnostic) {
	var meta Metadata
	if err := json.Unmarshal([]byte(content), &meta); err != nil {
		ln, col := 1, 1
		if se, ok := err.(*json.SyntaxError); ok {
			ln, col = lineColAtByteOffset(content, int(se.Offset))
		}
		formatted := formatJSONParseError(filepath.Base(relPath), []byte(content), err)
		addPreflightDiagPos(diags, cfg, "PRE-META-001", relPath, content, ln, col, formatted.Error())
		return
	}
	preflightMetadataStruct(relPath, &meta, cfg, diags)
	preflightMetadataPageTitles(projectDir, relPath, content, &meta, cfg, diags)
}

var reXHTMLTitleTag = regexp.MustCompile(`(?is)<title\b[^>]*>([\s\S]*?)</title>`)
var reStripInlineTags = regexp.MustCompile(`<[^>]+>`)

func preflightMetadataPageTitles(projectDir, relPath, rawJSON string, meta *Metadata, cfg PreflightRuleConfig, diags *[]Diagnostic) {
	if projectDir == "" || meta == nil || len(meta.Pages) == 0 {
		return
	}
	containerDir := meta.ResolveContainerDir(projectDir)
	lines := strings.Split(rawJSON, "\n")

	findPageNameLine := func(pageName, fileName string) int {
		needleName := `"` + pageName + `"`
		needleFile := `"` + fileName + `"`
		for i, ln := range lines {
			if strings.Contains(ln, `"pageName"`) && strings.Contains(ln, needleName) {
				// Confirm sibling fileName nearby if possible
				for j := max(0, i-3); j < min(len(lines), i+5); j++ {
					if fileName == "" || strings.Contains(lines[j], needleFile) {
						return i + 1
					}
				}
			}
		}
		for i, ln := range lines {
			if strings.Contains(ln, `"pageName"`) && strings.Contains(ln, needleName) {
				return i + 1
			}
		}
		return 1
	}

	var checkPages func(pages []Page)
	checkPages = func(pages []Page) {
		for _, p := range pages {
			pn := strings.TrimSpace(p.PageName)
			fn := strings.TrimSpace(p.FileName)
			if pn != "" && fn != "" {
				baseHref := fn
				if hashIdx := strings.IndexByte(baseHref, '#'); hashIdx >= 0 {
					baseHref = baseHref[:hashIdx]
				}
				if baseHref != "" {
					target := filepath.Join(containerDir, filepath.FromSlash(baseHref))
					if raw, err := os.ReadFile(target); err == nil {
						if m := reXHTMLTitleTag.FindSubmatch(raw); len(m) == 2 {
							docTitle := strings.TrimSpace(reStripInlineTags.ReplaceAllString(string(m[1]), ""))
							docTitle = strings.ReplaceAll(docTitle, "&amp;", "&")
							docTitle = strings.ReplaceAll(docTitle, "&lt;", "<")
							docTitle = strings.ReplaceAll(docTitle, "&gt;", ">")
							docTitle = strings.ReplaceAll(docTitle, "&quot;", `"`)
							docTitle = strings.ReplaceAll(docTitle, "&#39;", "'")
							docTitle = strings.Join(strings.Fields(docTitle), " ")
							normPN := strings.Join(strings.Fields(pn), " ")
							if docTitle != "" && !strings.EqualFold(normPN, docTitle) {
								ln := findPageNameLine(p.PageName, p.FileName)
								addPreflightDiagPos(diags, cfg, "PRE-META-002", relPath, rawJSON, ln, 1,
									fmt.Sprintf("metadata.json pageName %q does not match <title>%s</title> in %s", normPN, docTitle, filepath.ToSlash(baseHref)))
							}
						}
					}
				}
			}
			if len(p.Subheadings) > 0 {
				checkPages(p.Subheadings)
			}
		}
	}
	checkPages(meta.Pages)
}

func preflightMetadataStruct(relPath string, meta *Metadata, cfg PreflightRuleConfig, diags *[]Diagnostic) {
	if strings.TrimSpace(meta.Title) == "" {
		addPreflightDiagPos(diags, cfg, "PRE-META-001", relPath, "", 1, 1, "Book title is empty in metadata.json.")
	}
	lang := strings.TrimSpace(meta.Language)
	if lang == "" {
		addPreflightDiagPos(diags, cfg, "PRE-META-001", relPath, "", 1, 1, "Language code (e.g. 'en', 'en-GB', 'eo') is missing in metadata.json.")
	} else if !reBCP47.MatchString(lang) {
		addPreflightDiagPos(diags, cfg, "PRE-META-001", relPath, "", 1, 1, fmt.Sprintf("Language code %q is not a valid BCP-47 tag (expected e.g. 'en', 'en-GB', 'fr').", lang))
	}
	if strings.TrimSpace(meta.ContainerFolder) == "" {
		addPreflightDiagPos(diags, cfg, "PRE-META-001", relPath, "", 1, 1, "containerFolder (typically 'OEBPS') is empty in metadata.json.")
	}

	// Recommended publication metadata (warnings)
	author := strings.TrimSpace(meta.Creator)
	if author == "" {
		author = strings.TrimSpace(meta.Creator1)
	}
	if author == "" {
		addPreflightDiagPos(diags, cfg, "PRE-META-002", relPath, "", 1, 1, "Author / creator is empty in metadata.json.")
	}
	if strings.TrimSpace(meta.Publisher) == "" {
		addPreflightDiagPos(diags, cfg, "PRE-META-002", relPath, "", 1, 1, "Publisher is empty in metadata.json.")
	}
	if strings.TrimSpace(meta.Description) == "" {
		addPreflightDiagPos(diags, cfg, "PRE-META-002", relPath, "", 1, 1, "Book description / blurb is empty in metadata.json.")
	}
	if strings.TrimSpace(meta.EpubCover) == "" {
		addPreflightDiagPos(diags, cfg, "PRE-META-002", relPath, "", 1, 1, "No epubCover declared in metadata.json.")
	}

	// Validate MARC Relator codes (EPUB 2.0.1 opf:role & EPUB 3+ scheme="marc:relators")
	for _, rf := range []struct {
		field string
		val   string
	}{
		{"creator1Role", meta.Creator1Role},
		{"creator2Role", meta.Creator2Role},
		{"contributor1Role", meta.Contributor1Role},
	} {
		v := strings.TrimSpace(rf.val)
		if v == "" {
			continue
		}
		if !IsValidMARCRelator(v) {
			if norm, ok := NormalizeMARCRelator(v); ok {
				addPreflightDiagPos(diags, cfg, "PRE-META-003", relPath, "", 1, 1,
					fmt.Sprintf("%s=%q should use the canonical 3-letter MARC Relator code %q (EPUB OPF-052).", rf.field, v, norm))
			} else {
				addPreflightDiagPos(diags, cfg, "PRE-META-003", relPath, "", 1, 1,
					fmt.Sprintf("%s=%q is not a recognised Library of Congress MARC Relator code (e.g. aut, edt, trl, ill, bkd, cov, cwt).", rf.field, v))
			}
		}
	}

	// Optional cataloguing metadata (info)
	var missingOpt []string
	if strings.TrimSpace(meta.ISBN) == "" {
		missingOpt = append(missingOpt, "ISBN")
	}
	if strings.TrimSpace(meta.DeweyDecimal) == "" {
		missingOpt = append(missingOpt, "Dewey Decimal (DDC)")
	}
	if strings.TrimSpace(meta.Subject) == "" {
		missingOpt = append(missingOpt, "Subjects")
	}
	if len(missingOpt) > 0 {
		addPreflightDiagPos(diags, cfg, "PRE-INFO-005", relPath, "", 1, 1, fmt.Sprintf("Optional cataloguing fields not set: %s.", strings.Join(missingOpt, ", ")))
	}
}

func preflightXHTMLBuffer(
	projectDir, relPath, content string,
	cfg PreflightRuleConfig,
	diags *[]Diagnostic,
	targetIDsCache map[string]map[string]bool,
	referencedAssets map[string]bool,
	isEPUB2 bool,
) {
	if !isEPUB2 && strings.Contains(strings.ToUpper(content), "DTD XHTML 1.1") {
		isEPUB2 = true
	}
	// 1. PRE-XML-001: Strict XML well-formedness (with exact line & column!)
	if ln, col, xerr := checkXMLWellFormedDetailed([]byte(content)); xerr != nil {
		addPreflightDiagPos(diags, cfg, "PRE-XML-001", relPath, content, ln, col, fmt.Sprintf("Malformed XML/XHTML: %v", xerr))
	}

	clean := stripXMLCommentsPreserveLines(content)

	// 2. PRE-XML-002: Forbidden HTML named entities & bare ampersands (exact line, col & endCol)
	entHits := 0
	for _, loc := range reNamedEntity.FindAllStringSubmatchIndex(clean, -1) {
		name := clean[loc[2]:loc[3]]
		if !xmlStandardEntities[name] {
			entHits++
			if entHits <= 15 {
				addPreflightDiagSpan(diags, cfg, "PRE-XML-002", relPath, content, loc[0], loc[1],
					fmt.Sprintf("Forbidden HTML named entity '&%s;' in EPUB XHTML (not allowed in XML without DTD).", name))
			}
		}
	}
	if entHits > 15 {
		addPreflightDiagPos(diags, cfg, "PRE-XML-002", relPath, content, 1, 1,
			fmt.Sprintf("…and %d more forbidden HTML named entities in this file.", entHits-15))
	}
	ampHits := 0
	for _, loc := range reBareAmpersand.FindAllStringIndex(clean, -1) {
		ampHits++
		if ampHits <= 10 {
			addPreflightDiagSpan(diags, cfg, "PRE-XML-002", relPath, content, loc[0], loc[0]+1,
				"Unescaped '&' character in XHTML (must be '&amp;' in XML).")
		}
	}

	// 3. PRE-XML-003 & PRE-XHTML-005: <html> namespaces and xml:lang/lang
	if m := reHTMLOpenTag.FindStringSubmatchIndex(clean); m != nil {
		attrs := clean[m[2]:m[3]]
		if !strings.Contains(attrs, "http://www.w3.org/1999/xhtml") {
			addPreflightDiagSpan(diags, cfg, "PRE-XML-003", relPath, content, m[0], m[1],
				"<html> element is missing xmlns=\"http://www.w3.org/1999/xhtml\".")
		}
		if strings.Contains(clean, "epub:type") && !strings.Contains(attrs, "http://www.idpf.org/2007/ops") {
			addPreflightDiagSpan(diags, cfg, "PRE-XML-003", relPath, content, m[0], m[1],
				"Document uses epub:type without declaring xmlns:epub=\"http://www.idpf.org/2007/ops\" on <html>.")
		}
		lowerAttrs := strings.ToLower(attrs)
		if !strings.Contains(lowerAttrs, "xml:lang") && !strings.Contains(lowerAttrs, "lang=") {
			addPreflightDiagSpan(diags, cfg, "PRE-XHTML-005", relPath, content, m[0], m[1],
				"<html> element is missing xml:lang / lang attribute.")
		}
	}

	// 4. PRE-XHTML-001 & PRE-XHTML-002: Duplicate & invalid IDs
	localIDs := make(map[string]int)
	for _, m := range reIDAttr.FindAllStringSubmatchIndex(clean, -1) {
		val := ""
		if m[2] >= 0 {
			val = clean[m[2]:m[3]]
		} else if m[4] >= 0 {
			val = clean[m[4]:m[5]]
		}
		ln, _ := lineColAtByteOffset(content, m[0])
		if strings.TrimSpace(val) == "" || !reValidXMLID.MatchString(val) {
			addPreflightDiagSpan(diags, cfg, "PRE-XHTML-002", relPath, content, m[0], m[1],
				fmt.Sprintf("Invalid XML id %q (must start with letter/underscore and contain no spaces).", val))
			continue
		}
		if firstLn, dup := localIDs[val]; dup {
			addPreflightDiagSpan(diags, cfg, "PRE-XHTML-001", relPath, content, m[0], m[1],
				fmt.Sprintf("Duplicate id %q (first declared on line %d).", val, firstLn))
		} else {
			localIDs[val] = ln
		}
	}

	// 5. PRE-XHTML-003: Obsolete HTML4 tags
	obsCount := 0
	for _, m := range reObsoleteTag.FindAllStringSubmatchIndex(clean, -1) {
		obsCount++
		if obsCount <= 10 {
			tag := strings.ToLower(clean[m[2]:m[3]])
			addPreflightDiagSpan(diags, cfg, "PRE-XHTML-003", relPath, content, m[0], m[1],
				fmt.Sprintf("Obsolete HTML4 element <%s> is forbidden in EPUB 3 XHTML.", tag))
		}
	}

	// 6. PRE-XHTML-004: Missing or empty <title>
	tm := reTitleTag.FindStringSubmatchIndex(clean)
	if tm == nil {
		addPreflightDiagPos(diags, cfg, "PRE-XHTML-004", relPath, content, 1, 1, "Missing <title> element inside <head>.")
	} else if strings.TrimSpace(clean[tm[2]:tm[3]]) == "" {
		addPreflightDiagSpan(diags, cfg, "PRE-XHTML-004", relPath, content, tm[0], tm[1], "<title> element is empty.")
	}

	// 7. PRE-XHTML-006: Obsolete presentational attributes
	presCount := 0
	for _, m := range rePresentAttr.FindAllStringSubmatchIndex(clean, -1) {
		presCount++
		if presCount <= 8 {
			attr := strings.ToLower(clean[m[2]:m[3]])
			addPreflightDiagSpan(diags, cfg, "PRE-XHTML-006", relPath, content, m[0], m[1],
				fmt.Sprintf("Obsolete presentational attribute '%s=' detected; prefer CSS.", attr))
		}
	}

	// 8. PRE-A11Y-001: <img> without alt
	for _, m := range reImgTag.FindAllStringSubmatchIndex(clean, -1) {
		attrs := clean[m[2]:m[3]]
		if !reAltAttr.MatchString(attrs) {
			addPreflightDiagSpan(diags, cfg, "PRE-A11Y-001", relPath, content, m[0], m[1],
				"<img> tag is missing required 'alt' attribute for accessibility.")
		}
	}

	// 9. PRE-A11Y-002: Heading hierarchy skips & empty headings
	lastLevel := 0
	for _, m := range reHeadingTag.FindAllStringSubmatchIndex(clean, -1) {
		lvl, _ := strconv.Atoi(clean[m[2]:m[3]])
		body := strings.TrimSpace(reStripInnerTags.ReplaceAllString(clean[m[4]:m[5]], ""))
		if body == "" {
			addPreflightDiagSpan(diags, cfg, "PRE-A11Y-002", relPath, content, m[0], m[1], fmt.Sprintf("Empty heading <h%d></h%d>.", lvl, lvl))
		}
		if lastLevel > 0 && lvl > lastLevel+1 {
			addPreflightDiagSpan(diags, cfg, "PRE-A11Y-002", relPath, content, m[0], m[1],
				fmt.Sprintf("Heading level skipped from <h%d> directly to <h%d>.", lastLevel, lvl))
		}
		lastLevel = lvl
	}

	// 10. PRE-LINK-001, PRE-LINK-002, PRE-LINK-003: href / src / fragment / remote checks
	fileDir := ""
	if projectDir != "" {
		fileDir = filepath.Dir(filepath.Join(projectDir, filepath.FromSlash(relPath)))
	}
	for _, m := range reHrefSrcAttr.FindAllStringSubmatchIndex(clean, -1) {
		attrName := strings.ToLower(clean[m[2]:m[3]])
		rawRef := ""
		if m[4] >= 0 {
			rawRef = strings.TrimSpace(clean[m[4]:m[5]])
		} else if m[6] >= 0 {
			rawRef = strings.TrimSpace(clean[m[6]:m[7]])
		}
		if rawRef == "" || strings.HasPrefix(rawRef, "data:") || strings.HasPrefix(rawRef, "mailto:") || strings.HasPrefix(rawRef, "tel:") || strings.HasPrefix(rawRef, "javascript:") {
			continue
		}
		lowerRef := strings.ToLower(rawRef)

		// Remote URL checks (RSC-006 + PRE-LINK-004 Link Rot & Web Archival)
		if strings.HasPrefix(lowerRef, "http://") || strings.HasPrefix(lowerRef, "https://") {
			if attrName == "src" || attrName == "xlink:href" {
				addPreflightDiagSpan(diags, cfg, "PRE-LINK-003", relPath, content, m[0], m[1],
					fmt.Sprintf("Remote resource %q in %s= (EPUBCheck forbids undeclared remote media).", rawRef, attrName))
			} else {
				if strings.HasPrefix(lowerRef, "http://") {
					addPreflightDiagSpan(diags, cfg, "PRE-LINK-003", relPath, content, m[0], m[1],
						fmt.Sprintf("External link %q uses insecure http://; prefer https://.", rawRef))
				}
				if !isApprovedArchiveURL(rawRef) && !isIgnoredTechnicalURL(rawRef) && !hasNearbyArchiveLink(clean, m[0], m[1]) {
					addPreflightDiagSpan(diags, cfg, "PRE-LINK-004", relPath, content, m[0], m[1],
						fmt.Sprintf("External URL %q has no companion archive.org / archive.today (.is/.ph/.fo/.li/.md/.vn) backup — link rot risk.", rawRef))
				}
			}
			continue
		}

		// Same-file fragment anchor
		if strings.HasPrefix(rawRef, "#") {
			frag := strings.TrimPrefix(rawRef, "#")
			if dec, err := url.PathUnescape(frag); err == nil {
				frag = dec
			}
			if frag != "" {
				if _, exists := localIDs[frag]; !exists {
					addPreflightDiagSpan(diags, cfg, "PRE-LINK-002", relPath, content, m[0], m[1],
						fmt.Sprintf("Broken internal anchor '#%s': no element with id=%q in this document.", frag, frag))
				}
			}
			continue
		}

		// Local file reference (optionally with #fragment)
		if projectDir == "" || fileDir == "" {
			continue
		}
		refPath, frag, hasFrag := strings.Cut(rawRef, "#")
		if qIdx := strings.IndexByte(refPath, '?'); qIdx >= 0 {
			refPath = refPath[:qIdx]
		}
		if dec, err := url.PathUnescape(refPath); err == nil {
			refPath = dec
		}
		if refPath == "" {
			continue
		}
		targetAbs := filepath.Clean(filepath.Join(fileDir, filepath.FromSlash(refPath)))
		okExact, caseHint := fileExistsExactCase(targetAbs)
		if !okExact {
			if caseHint != "" {
				addPreflightDiagSpan(diags, cfg, "PRE-LINK-001", relPath, content, m[0], m[1],
					fmt.Sprintf("Case-sensitivity mismatch for %q (on disk it is %q — will fail EPUBCheck inside ZIP!).", rawRef, caseHint))
			} else {
				addPreflightDiagSpan(diags, cfg, "PRE-LINK-001", relPath, content, m[0], m[1],
					fmt.Sprintf("Broken local reference %q: target file does not exist.", rawRef))
			}
			continue
		}
		if referencedAssets != nil {
			if relTgt, err := filepath.Rel(projectDir, targetAbs); err == nil {
				referencedAssets[filepath.ToSlash(relTgt)] = true
			}
		}

		// Cross-file fragment anchor validation
		if hasFrag && frag != "" {
			if dec, err := url.PathUnescape(frag); err == nil {
				frag = dec
			}
			tExt := strings.ToLower(filepath.Ext(targetAbs))
			if tExt == ".xhtml" || tExt == ".html" || tExt == ".htm" {
				tIDs := lookupFileIDs(targetAbs, targetIDsCache)
				if !tIDs[frag] {
					addPreflightDiagSpan(diags, cfg, "PRE-LINK-002", relPath, content, m[0], m[1],
						fmt.Sprintf("Broken cross-file anchor %q: id %q not found in %s.", rawRef, frag, refPath))
				}
			}
		}
	}

	// 11. Info / Best-practice notices
	emptyParas := reEmptyPara.FindAllStringIndex(clean, -1)
	if len(emptyParas) > 0 {
		firstLn, _ := lineColAtByteOffset(content, emptyParas[0][0])
		msg := "Empty spacer paragraph <p></p> detected; prefer CSS margins."
		if len(emptyParas) > 1 {
			msg = fmt.Sprintf("%d empty spacer paragraphs (<p></p>) detected (first on line %d); prefer CSS margins.", len(emptyParas), firstLn)
		}
		addPreflightDiagSpan(diags, cfg, "PRE-INFO-001", relPath, content, emptyParas[0][0], emptyParas[0][1], msg)
	}

	inlineStyles := reInlineStyleAttr.FindAllStringIndex(clean, -1)
	if len(inlineStyles) >= 5 {
		addPreflightDiagSpan(diags, cfg, "PRE-INFO-002", relPath, content, inlineStyles[0][0], inlineStyles[0][1],
			fmt.Sprintf("%d inline style=\"...\" attributes found in this chapter; consider moving rules to CSS.", len(inlineStyles)))
	}

	if !isEPUB2 && !reEpubTypeOrRole.MatchString(clean) {
		addPreflightDiagPos(diags, cfg, "PRE-INFO-003", relPath, content, 1, 1,
			"No epub:type or ARIA role landmarks found in this chapter.")
	}

	trimmed := strings.TrimSpace(content)
	if !strings.HasPrefix(trimmed, "<?xml") && !strings.HasPrefix(strings.ToLower(trimmed), "<!doctype html") {
		addPreflightDiagPos(diags, cfg, "PRE-INFO-006", relPath, content, 1, 1,
			"Document is missing <?xml version=\"1.0\" encoding=\"utf-8\"?> and <!DOCTYPE html> prolog.")
	}
}

func preflightCSSBuffer(
	projectDir, relPath, content string,
	cfg PreflightRuleConfig,
	diags *[]Diagnostic,
	referencedAssets map[string]bool,
) {
	clean := stripCSSCommentsPreserveLines(content)

	// 1. PRE-CSS-001: Unbalanced braces (exact line & column!)
	depth := 0
	inStr := byte(0)
	escaped := false
	line := 1
	col := 1
	for i := 0; i < len(clean); i++ {
		ch := clean[i]
		if ch == '\n' {
			line++
			col = 1
			escaped = false
			continue
		}
		if escaped {
			escaped = false
			col++
			continue
		}
		if ch == '\\' {
			escaped = true
			col++
			continue
		}
		if inStr != 0 {
			if ch == inStr {
				inStr = 0
			}
			col++
			continue
		}
		if ch == '"' || ch == '\'' {
			inStr = ch
			col++
			continue
		}
		if ch == '{' {
			depth++
		} else if ch == '}' {
			depth--
			if depth < 0 {
				addPreflightDiagPos(diags, cfg, "PRE-CSS-001", relPath, content, line, col, "Unexpected closing '}' in CSS (no matching '{').")
				depth = 0
			}
		}
		col++
	}
	if depth > 0 {
		addPreflightDiagPos(diags, cfg, "PRE-CSS-001", relPath, content, line, col, fmt.Sprintf("Unclosed CSS block: %d missing '}'.", depth))
	}

	// Local url(...) references
	if projectDir != "" {
		cssDir := filepath.Dir(filepath.Join(projectDir, filepath.FromSlash(relPath)))
		for _, m := range reCSSUrlRef.FindAllStringSubmatchIndex(clean, -1) {
			ref := ""
			for g := 2; g <= 6; g += 2 {
				if m[g] >= 0 {
					ref = strings.TrimSpace(clean[m[g]:m[g+1]])
					break
				}
			}
			if ref == "" || strings.HasPrefix(ref, "data:") || strings.HasPrefix(ref, "http://") || strings.HasPrefix(ref, "https://") || strings.HasPrefix(ref, "#") {
				continue
			}
			cleanRef := ref
			if idx := strings.IndexAny(cleanRef, "?#"); idx >= 0 {
				cleanRef = cleanRef[:idx]
			}
			if dec, err := url.PathUnescape(cleanRef); err == nil {
				cleanRef = dec
			}
			targetAbs := filepath.Clean(filepath.Join(cssDir, filepath.FromSlash(cleanRef)))
			okExact, caseHint := fileExistsExactCase(targetAbs)
			if !okExact && caseHint == "" && projectDir != "" {
				// Also check common EPUB font/asset roots (e.g. project root fonts/ or sibling OEBPS/fonts/) before flagging missing @font-face
				altCandidates := []string{
					filepath.Clean(filepath.Join(projectDir, filepath.FromSlash(cleanRef))),
					filepath.Clean(filepath.Join(projectDir, "fonts", filepath.Base(cleanRef))),
					filepath.Clean(filepath.Join(filepath.Dir(cssDir), "fonts", filepath.Base(cleanRef))),
				}
				for _, alt := range altCandidates {
					if ok2, _ := fileExistsExactCase(alt); ok2 {
						okExact = true
						targetAbs = alt
						break
					}
				}
			}
			if !okExact {
				if caseHint != "" {
					addPreflightDiagSpan(diags, cfg, "PRE-CSS-001", relPath, content, m[0], m[1],
						fmt.Sprintf("CSS url(%q) case mismatch (actual file on disk: %q).", ref, caseHint))
				} else {
					addPreflightDiagSpan(diags, cfg, "PRE-CSS-001", relPath, content, m[0], m[1],
						fmt.Sprintf("CSS url(%q) points to a missing asset.", ref))
				}
			} else if referencedAssets != nil {
				if relTgt, err := filepath.Rel(projectDir, targetAbs); err == nil {
					referencedAssets[filepath.ToSlash(relTgt)] = true
				}
			}
		}
	}

	// 2. PRE-CSS-002: EPUB-unsafe CSS rules
	for _, m := range reCSSFixedPos.FindAllStringIndex(clean, -1) {
		addPreflightDiagSpan(diags, cfg, "PRE-CSS-002", relPath, content, m[0], m[1],
			"CSS 'position: fixed' is not supported in reflowable EPUB and triggers EPUBCheck warnings.")
	}
	for _, m := range reCSSDirection.FindAllStringSubmatchIndex(clean, -1) {
		prop := strings.ToLower(clean[m[2]:m[3]])
		addPreflightDiagSpan(diags, cfg, "PRE-CSS-002", relPath, content, m[0], m[1],
			fmt.Sprintf("CSS '%s' triggers EPUBCheck CSS-001; use HTML dir=\"rtl\"/\"ltr\" instead.", prop))
	}
	for _, m := range reCSSRemoteImport.FindAllStringIndex(clean, -1) {
		addPreflightDiagSpan(diags, cfg, "PRE-CSS-002", relPath, content, m[0], m[1],
			"External @import URL in CSS breaks offline EPUB reading and fails EPUBCheck.")
	}
}

// RunProjectPreflight runs the full separate Pre-Flight Rulelist across an open book project
// before building or invoking EPUBCheck.
func RunProjectPreflight(projectDir string, cfg PreflightRuleConfig) []Diagnostic {
	cfg = MergeProjectRuleConfig(projectDir, cfg)
	diags := make([]Diagnostic, 0)

	meta, err := LoadMetadata(projectDir)
	if err != nil {
		addPreflightDiagPos(&diags, cfg, "PRE-META-001", "metadata.json", "", 1, 1, fmt.Sprintf("Cannot read metadata.json: %v", err))
		return diags
	}
	preflightMetadataStruct("metadata.json", meta, cfg, &diags)
	if metaRaw, merr := os.ReadFile(ResolveMetadataPath(projectDir)); merr == nil {
		metaRel, _ := filepath.Rel(projectDir, ResolveMetadataPath(projectDir))
		if metaRel == "" {
			metaRel = "metadata.json"
		}
		preflightMetadataPageTitles(projectDir, filepath.ToSlash(metaRel), string(metaRaw), meta, cfg, &diags)
	}

	oebpsDir := meta.ResolveContainerDir(projectDir)
	if info, serr := os.Stat(oebpsDir); serr != nil || !info.IsDir() {
		addPreflightDiagPos(&diags, cfg, "PRE-EPUB-001", "metadata.json", "", 1, 1,
			fmt.Sprintf("Container folder %q does not exist.", meta.ContainerFolder))
		sortDiagnostics(diags)
		return diags
	}

	// Check cover image presence (supports either OEBPS/<epubCover> or OEBPS/<imagesFolder>/<epubCover>)
	referencedAssets := make(map[string]bool)
	if cov := strings.TrimSpace(meta.EpubCover); cov != "" {
		candidates := []string{filepath.Join(oebpsDir, filepath.FromSlash(cov))}
		if meta.ImagesFolder != "" && !strings.Contains(filepath.ToSlash(cov), "/") {
			candidates = append(candidates, filepath.Join(oebpsDir, meta.ImagesFolder, filepath.FromSlash(cov)))
		}
		foundCover := false
		caseMismatch := ""
		for _, c := range candidates {
			okExact, hint := fileExistsExactCase(c)
			if okExact {
				foundCover = true
				if relCov, err := filepath.Rel(projectDir, c); err == nil {
					referencedAssets[filepath.ToSlash(relCov)] = true
				}
				break
			}
			if hint != "" && caseMismatch == "" {
				caseMismatch = hint
			}
		}
		if !foundCover {
			if caseMismatch != "" {
				addPreflightDiagPos(&diags, cfg, "PRE-EPUB-001", "metadata.json", "", 1, 1,
					fmt.Sprintf("Cover image %q has a case mismatch on disk (%q).", cov, caseMismatch))
			} else {
				addPreflightDiagPos(&diags, cfg, "PRE-EPUB-001", "metadata.json", "", 1, 1,
					fmt.Sprintf("Cover image %q declared in metadata.json does not exist in %s/.", cov, meta.ContainerFolder))
			}
		}
	}

	targetIDsCache := make(map[string]map[string]bool)
	xhtmlCount := 0
	var allAssets []string

	_ = filepath.WalkDir(oebpsDir, func(p string, d fs.DirEntry, walkErr error) error {
		if walkErr != nil || d.IsDir() {
			return nil
		}
		name := d.Name()
		if strings.HasPrefix(name, ".") || strings.EqualFold(name, "thumbs.db") || strings.EqualFold(name, "desktop.ini") {
			return nil
		}
		rel, _ := filepath.Rel(projectDir, p)
		relSlash := filepath.ToSlash(rel)
		ext := strings.ToLower(filepath.Ext(name))

		// PRE-EPUB-002: Filename hygiene
		if hasProblematicFilename(name) {
			addPreflightDiagPos(&diags, cfg, "PRE-EPUB-002", relSlash, "", 0, 0,
				fmt.Sprintf("Filename %q contains spaces, '#'/'?', or non-ASCII characters (triggers PKG-009).", name))
		}

		switch ext {
		case ".xhtml", ".html", ".htm":
			xhtmlCount++
			if raw, rerr := os.ReadFile(p); rerr == nil {
				preflightXHTMLBuffer(projectDir, relSlash, string(raw), cfg, &diags, targetIDsCache, referencedAssets, meta.IsEPUB2())
			}
		case ".css":
			allAssets = append(allAssets, relSlash)
			if raw, rerr := os.ReadFile(p); rerr == nil {
				preflightCSSBuffer(projectDir, relSlash, string(raw), cfg, &diags, referencedAssets)
			}
		case ".xml", ".opf", ".ncx", ".svg":
			if ext == ".svg" {
				allAssets = append(allAssets, relSlash)
			}
			if raw, rerr := os.ReadFile(p); rerr == nil {
				if ln, col, xerr := checkXMLWellFormedDetailed(raw); xerr != nil {
					addPreflightDiagPos(&diags, cfg, "PRE-XML-001", relSlash, string(raw), ln, col, fmt.Sprintf("XML syntax error: %v", xerr))
				}
			}
		case ".jpg", ".jpeg", ".png", ".gif", ".webp", ".bmp", ".tif", ".tiff", ".ico":
			allAssets = append(allAssets, relSlash)
			// PRE-IMG-001: Non-core image types & oversized images
			if ext == ".bmp" || ext == ".tif" || ext == ".tiff" || ext == ".ico" {
				addPreflightDiagPos(&diags, cfg, "PRE-IMG-001", relSlash, "", 0, 0,
					fmt.Sprintf("Image %q uses non-core EPUB format (%s); convert to PNG, JPEG, GIF, or SVG.", name, ext))
			} else if ext == ".webp" && meta.IsEPUB2() {
				addPreflightDiagPos(&diags, cfg, "PRE-IMG-001", relSlash, "", 0, 0,
					fmt.Sprintf("WebP image %q is not supported in EPUB 2.0.1.", name))
			}
			if info, err := d.Info(); err == nil && info.Size() > 4*1024*1024 {
				addPreflightDiagPos(&diags, cfg, "PRE-IMG-001", relSlash, "", 0, 0,
					fmt.Sprintf("Image %q is %.1f MB (> 4 MB retailer limit); compress or resize it.", name, float64(info.Size())/(1024*1024)))
			}
		case ".ttf", ".otf", ".woff", ".woff2":
			allAssets = append(allAssets, relSlash)
		}
		return nil
	})

	if xhtmlCount == 0 {
		addPreflightDiagPos(&diags, cfg, "PRE-EPUB-001", meta.ContainerFolder, "", 0, 0,
			fmt.Sprintf("No .xhtml chapters found inside %s/.", meta.ContainerFolder))
	}

	// PRE-INFO-004: Unreferenced assets
	for _, asset := range allAssets {
		if !referencedAssets[asset] {
			addPreflightDiagPos(&diags, cfg, "PRE-INFO-004", asset, "", 0, 0,
				fmt.Sprintf("Asset %q is not referenced by any XHTML chapter, CSS file, or metadata cover.", filepath.Base(asset)))
		}
	}

	sortDiagnostics(diags)
	return diags
}

func hasProblematicFilename(name string) bool {
	for _, r := range name {
		if r == ' ' || r == '#' || r == '?' || r == '%' || r == '&' || r > 127 {
			return true
		}
	}
	return false
}

func fileExistsExactCase(absPath string) (bool, string) {
	info, err := os.Stat(absPath)
	if err != nil || info.IsDir() {
		return false, ""
	}
	dir := filepath.Dir(absPath)
	want := filepath.Base(absPath)
	entries, err := os.ReadDir(dir)
	if err != nil {
		return true, ""
	}
	for _, e := range entries {
		if e.Name() == want {
			return true, ""
		}
	}
	for _, e := range entries {
		if strings.EqualFold(e.Name(), want) {
			return false, e.Name()
		}
	}
	return true, ""
}

func lookupFileIDs(absPath string, cache map[string]map[string]bool) map[string]bool {
	if cache != nil {
		if ids, ok := cache[absPath]; ok {
			return ids
		}
	}
	ids := make(map[string]bool)
	if raw, err := os.ReadFile(absPath); err == nil {
		clean := stripXMLCommentsPreserveLines(string(raw))
		for _, m := range reIDAttr.FindAllStringSubmatch(clean, -1) {
			v := m[1]
			if v == "" {
				v = m[2]
			}
			if v != "" {
				ids[v] = true
			}
		}
	}
	if cache != nil {
		cache[absPath] = ids
	}
	return ids
}

func sortDiagnostics(diags []Diagnostic) {
	rank := func(sev string) int {
		switch sev {
		case "error":
			return 0
		case "warning":
			return 1
		default:
			return 2
		}
	}
	sort.SliceStable(diags, func(i, j int) bool {
		ri, rj := rank(diags[i].Severity), rank(diags[j].Severity)
		if ri != rj {
			return ri < rj
		}
		if diags[i].File != diags[j].File {
			return diags[i].File < diags[j].File
		}
		if diags[i].Line != diags[j].Line {
			return diags[i].Line < diags[j].Line
		}
		if diags[i].Column != diags[j].Column {
			return diags[i].Column < diags[j].Column
		}
		return diags[i].Code < diags[j].Code
	})
}

// EPUBCheckRunResult holds the result of running external EPUBCheck (or built-in fallback).
type EPUBCheckRunResult struct {
	Engine      string       `json:"engine"`      // "epubcheck" or "native-go"
	Available   bool         `json:"available"`   // whether external epubcheck binary/jar was found
	Command     string       `json:"command"`     // resolved command/path
	Diagnostics []Diagnostic `json:"diagnostics"` // parsed errors, warnings, info
}

// RunExternalEPUBCheck invokes local W3C EPUBCheck (CLI or java -jar epubcheck.jar) if installed,
// or falls back gracefully to the native Go OCF/OPF validator with a helpful info notice.
func RunExternalEPUBCheck(epubPath string) EPUBCheckRunResult {
	cmd, cmdDesc := findEPUBCheckCommand(epubPath)
	if cmd == nil {
		diags := ValidateEPUB(epubPath)
		for i := range diags {
			if diags[i].Source == "" {
				diags[i].Source = "validator"
			}
		}
		diags = append(diags, Diagnostic{
			Severity: "info",
			Code:     "EPUBCHECK-NOT-INSTALLED",
			Source:   "epubcheck",
			Category: "External EPUBCheck",
			File:     filepath.Base(epubPath),
			Message:  "External W3C EPUBCheck CLI/JAR was not found in PATH — ran Studio's native Go EPUB validator instead.",
			Hint:     "Optional: install epubcheck (or place epubcheck.jar in C:\\epubcheck\\ or set EPUBCHECK_JAR) to run Java W3C EPUBCheck from Studio.",
		})
		sortDiagnostics(diags)
		return EPUBCheckRunResult{
			Engine:      "native-go",
			Available:   false,
			Command:     "",
			Diagnostics: diags,
		}
	}

	var outBuf bytes.Buffer
	cmd.Stdout = &outBuf
	cmd.Stderr = &outBuf
	_ = cmd.Run() // EPUBCheck exits non-zero when validation errors exist

	diags := parseEPUBCheckOutput(outBuf.String())
	if len(diags) == 0 {
		diags = append(diags, Diagnostic{
			Severity: "info",
			Code:     "EPUBCHECK-OK",
			Source:   "epubcheck",
			Category: "External EPUBCheck",
			File:     filepath.Base(epubPath),
			Message:  "W3C EPUBCheck passed with 0 errors and 0 warnings.",
		})
	}
	sortDiagnostics(diags)
	return EPUBCheckRunResult{
		Engine:      "epubcheck",
		Available:   true,
		Command:     cmdDesc,
		Diagnostics: diags,
	}
}

func findEPUBCheckCommand(epubPath string) (*exec.Cmd, string) {
	if bin, err := exec.LookPath("epubcheck"); err == nil {
		return procutil.Command(bin, epubPath), bin
	}
	var candidates []string
	if envJar := strings.TrimSpace(os.Getenv("EPUBCHECK_JAR")); envJar != "" {
		candidates = append(candidates, envJar)
	}
	home, _ := os.UserHomeDir()
	if home != "" {
		candidates = append(candidates,
			filepath.Join(home, "epubcheck", "epubcheck.jar"),
			filepath.Join(home, "Tools", "epubcheck", "epubcheck.jar"),
		)
	}
	if runtime.GOOS == "windows" {
		if la := os.Getenv("LOCALAPPDATA"); la != "" {
			candidates = append(candidates, filepath.Join(la, "epubcheck", "epubcheck.jar"))
		}
		candidates = append(candidates,
			`C:\epubcheck\epubcheck.jar`,
			`C:\Program Files\epubcheck\epubcheck.jar`,
		)
	} else {
		candidates = append(candidates,
			"/usr/share/java/epubcheck.jar",
			"/opt/epubcheck/epubcheck.jar",
		)
	}
	if javaBin, err := exec.LookPath("java"); err == nil {
		for _, jar := range candidates {
			if info, err := os.Stat(jar); err == nil && !info.IsDir() {
				return procutil.Command(javaBin, "-jar", jar, epubPath), javaBin + " -jar " + jar
			}
		}
	}
	return nil, ""
}

func parseEPUBCheckOutput(raw string) []Diagnostic {
	diags := make([]Diagnostic, 0)
	for _, line := range strings.Split(raw, "\n") {
		line = strings.TrimSpace(line)
		m := reEpubCheckLine.FindStringSubmatch(line)
		if m == nil {
			continue
		}
		rawSev := strings.ToUpper(m[1])
		sev := "info"
		switch rawSev {
		case "FATAL", "ERROR":
			sev = "error"
		case "WARNING":
			sev = "warning"
		}
		ln, _ := strconv.Atoi(m[4])
		col, _ := strconv.Atoi(m[5])
		diags = append(diags, Diagnostic{
			Severity:      sev,
			Code:          m[2],
			EpubcheckCode: m[2],
			Source:        "epubcheck",
			Category:      "W3C EPUBCheck",
			File:          strings.TrimSpace(m[3]),
			Line:          ln,
			Column:        col,
			Message:       strings.TrimSpace(m[6]),
		})
	}
	return diags
}
