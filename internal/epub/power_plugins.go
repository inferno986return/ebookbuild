package epub

import (
	"encoding/base64"
	"fmt"
	"os"
	"path/filepath"
	"regexp"
	"sort"
	"strings"
	"time"

	"github.com/inferno986return/ebookbuild/internal/db"
	"github.com/inferno986return/ebookbuild/internal/proofing"
)

// =============================================================================
// 1. EDITORIAL TODO / FIXME / NOTE TREE SCANNER (VS Code Todo Tree inspired)
// =============================================================================

type ProjectTodoItem struct {
	File    string `json:"file"`
	Line    int    `json:"line"`
	Tag     string `json:"tag"` // TODO, FIXME, NOTE, CHECK, HACK, EDITORIAL, XXX
	Text    string `json:"text"`
	Snippet string `json:"snippet"`
}

var reTodoMarker = regexp.MustCompile(`(?i)\b(TODO|FIXME|NOTE|CHECK|HACK|EDITORIAL|XXX)\b\s*[:\-–—]?\s*(.*)`)

func ScanProjectTodos(projectDir string) ([]ProjectTodoItem, error) {
	if strings.TrimSpace(projectDir) == "" {
		return nil, fmt.Errorf("no project open")
	}
	items := make([]ProjectTodoItem, 0, 32)
	allowedExts := map[string]bool{
		".xhtml": true, ".html": true, ".htm": true, ".xml": true,
		".md": true, ".markdown": true, ".txt": true, ".css": true,
		".opf": true, ".ncx": true, ".js": true, ".json": true,
	}
	err := filepath.WalkDir(projectDir, func(path string, d os.DirEntry, werr error) error {
		if werr != nil {
			return nil
		}
		if d.IsDir() {
			name := d.Name()
			if strings.HasPrefix(name, ".") || name == "dist" || name == "dist-stores" || name == "node_modules" {
				return filepath.SkipDir
			}
			return nil
		}
		ext := strings.ToLower(filepath.Ext(d.Name()))
		if !allowedExts[ext] {
			return nil
		}
		raw, rerr := os.ReadFile(path)
		if rerr != nil || len(raw) > 2*1024*1024 {
			return nil
		}
		rel, _ := filepath.Rel(projectDir, path)
		rel = filepath.ToSlash(rel)
		lines := strings.Split(strings.ReplaceAll(string(raw), "\r\n", "\n"), "\n")
		for idx, ln := range lines {
			// Match inside XML/CSS/JS comments or Markdown/text lines
			inComment := strings.Contains(ln, "<!--") || strings.Contains(ln, "/*") || strings.Contains(ln, "//") || ext == ".md" || ext == ".txt"
			if !inComment && !strings.Contains(strings.ToUpper(ln), "TODO") && !strings.Contains(strings.ToUpper(ln), "FIXME") {
				continue
			}
			m := reTodoMarker.FindStringSubmatch(ln)
			if len(m) < 3 {
				continue
			}
			tag := strings.ToUpper(m[1])
			// Avoid false positive prose "note" outside comments
			if tag == "NOTE" && !strings.Contains(ln, "<!--") && !strings.Contains(ln, "/*") && !strings.Contains(ln, "//") && !strings.Contains(ln, "NOTE:") {
				continue
			}
			if tag == "CHECK" && !strings.Contains(ln, "<!--") && !strings.Contains(ln, "CHECK:") {
				continue
			}
			txt := strings.TrimSpace(strings.TrimSuffix(strings.TrimSuffix(strings.TrimSpace(m[2]), "-->"), "*/"))
			if len(txt) > 140 {
				txt = txt[:140] + "…"
			}
			snip := strings.TrimSpace(ln)
			if len(snip) > 140 {
				snip = snip[:140] + "…"
			}
			items = append(items, ProjectTodoItem{
				File:    rel,
				Line:    idx + 1,
				Tag:     tag,
				Text:    txt,
				Snippet: snip,
			})
			if len(items) >= 500 {
				return filepath.SkipAll
			}
		}
		return nil
	})
	if err != nil {
		return nil, err
	}
	return items, nil
}

// =============================================================================
// 2. TAGMECHANIC (Sigil TagMechanic — Balanced Tag Unwrap / Rename / Class / Delete)
// =============================================================================

type TagMechanicRequest struct {
	Scope       string `json:"scope"`       // "all" | "active"
	ActiveFile  string `json:"activeFile"`  // relative path if scope == "active"
	TagName     string `json:"tagName"`     // e.g. "span", "div", "i", "b", "font"
	ClassFilter string `json:"classFilter"` // optional exact class name (e.g. "calibre4")
	Action      string `json:"action"`      // "unwrap" | "rename" | "set-class" | "strip-class" | "delete"
	NewTag      string `json:"newTag"`      // target tag when action == "rename"
	NewClass    string `json:"newClass"`    // target class when action == "set-class"
	DryRun      bool   `json:"dryRun"`
}

type TagMechanicFileHit struct {
	File    string `json:"file"`
	Matches int    `json:"matches"`
	Before  string `json:"before"`
	After   string `json:"after"`
}

type TagMechanicResult struct {
	DryRun       bool                 `json:"dryRun"`
	FilesChanged int                  `json:"filesChanged"`
	TotalMatches int                  `json:"totalMatches"`
	Hits         []TagMechanicFileHit `json:"hits"`
}

var reClassAttrVal = regexp.MustCompile(`(?i)\bclass\s*=\s*(?:"([^"]*)"|'([^']*)')`)

func tagHasClass(openTag, cls string) bool {
	cls = strings.TrimSpace(cls)
	if cls == "" {
		return true
	}
	m := reClassAttrVal.FindStringSubmatch(openTag)
	if len(m) < 3 {
		return false
	}
	val := m[1]
	if val == "" {
		val = m[2]
	}
	for _, tok := range strings.Fields(val) {
		if tok == cls {
			return true
		}
	}
	return false
}

func transformTagMechanicContent(src string, req TagMechanicRequest) (string, int, string, string) {
	tag := strings.ToLower(strings.TrimSpace(req.TagName))
	if tag == "" {
		return src, 0, "", ""
	}
	reTag := regexp.MustCompile(`(?i)<(/?)` + regexp.QuoteMeta(tag) + `(?:\s+[^<>]*?)?(/?)>`)
	locs := reTag.FindAllStringSubmatchIndex(src, -1)
	if len(locs) == 0 {
		return src, 0, "", ""
	}

	type tagPair struct {
		openStart, openEnd   int
		closeStart, closeEnd int
		selfClosing          bool
		openText             string
	}
	var stack []tagPair
	var pairs []tagPair

	for _, loc := range locs {
		fullStart, fullEnd := loc[0], loc[1]
		isClose := loc[2] != loc[3]
		isSelf := loc[4] != loc[5]
		tok := src[fullStart:fullEnd]

		if isSelf {
			if tagHasClass(tok, req.ClassFilter) {
				pairs = append(pairs, tagPair{openStart: fullStart, openEnd: fullEnd, closeStart: fullEnd, closeEnd: fullEnd, selfClosing: true, openText: tok})
			}
			continue
		}
		if !isClose {
			stack = append(stack, tagPair{openStart: fullStart, openEnd: fullEnd, openText: tok})
		} else if len(stack) > 0 {
			top := stack[len(stack)-1]
			stack = stack[:len(stack)-1]
			if tagHasClass(top.openText, req.ClassFilter) {
				top.closeStart = fullStart
				top.closeEnd = fullEnd
				pairs = append(pairs, top)
			}
		}
	}
	if len(pairs) == 0 {
		return src, 0, "", ""
	}

	// Build point edits sorted descending so earlier byte offsets stay valid (and handle nested pairs cleanly!)
	type editOp struct {
		start int
		end   int
		repl  string
	}
	var ops []editOp
	sampleBefore, sampleAfter := "", ""

	newTag := strings.TrimSpace(req.NewTag)
	if newTag == "" {
		newTag = tag
	}
	newClass := strings.TrimSpace(req.NewClass)

	// For delete action, keep only outermost non-overlapping pairs
	if req.Action == "delete" {
		sort.Slice(pairs, func(i, j int) bool { return pairs[i].openStart < pairs[j].openStart })
		var outer []tagPair
		lastEnd := -1
		for _, p := range pairs {
			if p.openStart >= lastEnd {
				outer = append(outer, p)
				lastEnd = p.closeEnd
			}
		}
		pairs = outer
	}

	for _, p := range pairs {
		inner := ""
		if !p.selfClosing && p.closeStart >= p.openEnd {
			inner = src[p.openEnd:p.closeStart]
		}
		switch req.Action {
		case "unwrap":
			if p.selfClosing {
				ops = append(ops, editOp{p.openStart, p.openEnd, ""})
			} else {
				ops = append(ops, editOp{p.openStart, p.openEnd, ""}, editOp{p.closeStart, p.closeEnd, ""})
			}
			if sampleBefore == "" {
				sampleBefore = trimSample(src[p.openStart:p.closeEnd], 110)
				sampleAfter = trimSample(inner, 110)
			}
		case "delete":
			ops = append(ops, editOp{p.openStart, p.closeEnd, ""})
			if sampleBefore == "" {
				sampleBefore = trimSample(src[p.openStart:p.closeEnd], 110)
				sampleAfter = "(deleted)"
			}
		case "rename":
			reOpenHead := regexp.MustCompile(`(?i)^<` + regexp.QuoteMeta(tag))
			newOpen := reOpenHead.ReplaceAllString(p.openText, "<"+newTag)
			if p.selfClosing {
				ops = append(ops, editOp{p.openStart, p.openEnd, newOpen})
			} else {
				ops = append(ops, editOp{p.openStart, p.openEnd, newOpen}, editOp{p.closeStart, p.closeEnd, "</" + newTag + ">"})
			}
			if sampleBefore == "" {
				sampleBefore = trimSample(p.openText, 90)
				sampleAfter = trimSample(newOpen, 90)
			}
		case "strip-class":
			newOpen := reClassAttrVal.ReplaceAllString(p.openText, "")
			newOpen = regexp.MustCompile(`\s{2,}`).ReplaceAllString(newOpen, " ")
			newOpen = strings.ReplaceAll(newOpen, " >", ">")
			ops = append(ops, editOp{p.openStart, p.openEnd, newOpen})
			if sampleBefore == "" {
				sampleBefore = trimSample(p.openText, 90)
				sampleAfter = trimSample(newOpen, 90)
			}
		case "set-class":
			var newOpen string
			if reClassAttrVal.MatchString(p.openText) {
				newOpen = reClassAttrVal.ReplaceAllString(p.openText, fmt.Sprintf(`class="%s"`, newClass))
			} else {
				insertAt := strings.TrimSuffix(strings.TrimSuffix(p.openText, "/>"), ">")
				suffix := ">"
				if p.selfClosing {
					suffix = " />"
				}
				newOpen = insertAt + fmt.Sprintf(` class="%s"`, newClass) + suffix
			}
			ops = append(ops, editOp{p.openStart, p.openEnd, newOpen})
			if sampleBefore == "" {
				sampleBefore = trimSample(p.openText, 90)
				sampleAfter = trimSample(newOpen, 90)
			}
		}
	}

	sort.Slice(ops, func(i, j int) bool {
		if ops[i].start != ops[j].start {
			return ops[i].start > ops[j].start
		}
		return ops[i].end > ops[j].end
	})
	out := src
	for _, op := range ops {
		if op.start >= 0 && op.end <= len(out) && op.start <= op.end {
			out = out[:op.start] + op.repl + out[op.end:]
		}
	}
	return out, len(pairs), sampleBefore, sampleAfter
}

func trimSample(s string, max int) string {
	s = strings.Join(strings.Fields(s), " ")
	if len(s) > max {
		return s[:max] + "…"
	}
	return s
}

func collectProjectXHTMLFiles(projectDir, scope, activeRel string) ([]string, error) {
	if strings.TrimSpace(projectDir) == "" {
		return nil, fmt.Errorf("no project open")
	}
	if scope == "active" && strings.TrimSpace(activeRel) != "" {
		return []string{filepath.ToSlash(activeRel)}, nil
	}
	var files []string
	_ = filepath.WalkDir(projectDir, func(path string, d os.DirEntry, err error) error {
		if err != nil {
			return nil
		}
		if d.IsDir() {
			n := d.Name()
			if strings.HasPrefix(n, ".") || n == "dist" || n == "dist-stores" || n == "node_modules" {
				return filepath.SkipDir
			}
			return nil
		}
		ext := strings.ToLower(filepath.Ext(d.Name()))
		if ext == ".xhtml" || ext == ".html" || ext == ".htm" {
			rel, _ := filepath.Rel(projectDir, path)
			files = append(files, filepath.ToSlash(rel))
		}
		return nil
	})
	sort.Strings(files)
	return files, nil
}

func RunTagMechanic(projectDir string, req TagMechanicRequest) (*TagMechanicResult, error) {
	files, err := collectProjectXHTMLFiles(projectDir, req.Scope, req.ActiveFile)
	if err != nil {
		return nil, err
	}
	res := &TagMechanicResult{DryRun: req.DryRun, Hits: []TagMechanicFileHit{}}
	for _, rel := range files {
		full := filepath.Join(projectDir, filepath.FromSlash(rel))
		raw, rerr := os.ReadFile(full)
		if rerr != nil {
			continue
		}
		updated, count, before, after := transformTagMechanicContent(string(raw), req)
		if count > 0 && updated != string(raw) {
			res.FilesChanged++
			res.TotalMatches += count
			res.Hits = append(res.Hits, TagMechanicFileHit{
				File:    rel,
				Matches: count,
				Before:  before,
				After:   after,
			})
			if !req.DryRun {
				_ = os.WriteFile(full, []byte(updated), 0o644)
			}
		}
	}
	return res, nil
}

// =============================================================================
// 3. EPUB ACCESSIBILITY 1.1 AUDITOR & ALT-TEXT GALLERY (Sigil Access-Aide)
// =============================================================================

type AccessibilityIssue struct {
	File     string `json:"file"`
	Line     int    `json:"line"`
	Severity string `json:"severity"` // "error" | "warning" | "info"
	Rule     string `json:"rule"`
	Message  string `json:"message"`
}

type AccessibilityImageItem struct {
	File         string `json:"file"`
	Index        int    `json:"index"` // 0-based img index in file
	Line         int    `json:"line"`
	Src          string `json:"src"`
	ResolvedPath string `json:"resolvedPath"` // relative path from project root for preview
	Alt          string `json:"alt"`
	MissingAlt   bool   `json:"missingAlt"`
	EmptyAlt     bool   `json:"emptyAlt"`
}

type AccessibilityAuditReport struct {
	FilesScanned     int                      `json:"filesScanned"`
	TotalImages      int                      `json:"totalImages"`
	MissingAltCount  int                      `json:"missingAltCount"`
	HeadingSkips     int                      `json:"headingSkips"`
	MissingLangFiles int                      `json:"missingLangFiles"`
	Score            int                      `json:"score"` // 0-100
	Issues           []AccessibilityIssue     `json:"issues"`
	Images           []AccessibilityImageItem `json:"images"`
}

type ImageAltUpdate struct {
	File  string `json:"file"`
	Index int    `json:"index"`
	Alt   string `json:"alt"`
}

var (
	reHTMLOpenA11y = regexp.MustCompile(`(?is)<html\b([^>]*)>`)
	reTitleA11y    = regexp.MustCompile(`(?is)<title\b[^>]*>(.*?)</title>`)
	reHeadingA11y  = regexp.MustCompile(`(?is)<h([1-6])\b[^>]*>(.*?)</h[1-6]>`)
	reImgTagA11y   = regexp.MustCompile(`(?is)<img\b([^>]*?)/?>`)
	reAttrSrcA11y  = regexp.MustCompile(`(?i)\bsrc\s*=\s*(?:"([^"]*)"|'([^']*)')`)
	reAttrAltA11y  = regexp.MustCompile(`(?i)\balt\s*=\s*(?:"([^"]*)"|'([^']*)')`)
	reStripTags    = regexp.MustCompile(`<[^>]+>`)
)

func lineOfByteOffset(s string, off int) int {
	if off < 0 {
		return 1
	}
	if off > len(s) {
		off = len(s)
	}
	return strings.Count(s[:off], "\n") + 1
}

func AuditEPUBAccessibility(projectDir string) (*AccessibilityAuditReport, error) {
	files, err := collectProjectXHTMLFiles(projectDir, "all", "")
	if err != nil {
		return nil, err
	}
	rep := &AccessibilityAuditReport{
		FilesScanned: len(files),
		Issues:       []AccessibilityIssue{},
		Images:       []AccessibilityImageItem{},
	}
	for _, rel := range files {
		full := filepath.Join(projectDir, filepath.FromSlash(rel))
		raw, rerr := os.ReadFile(full)
		if rerr != nil {
			continue
		}
		txt := string(raw)

		// 1. Check <html xml:lang="..." lang="...">
		if hm := reHTMLOpenA11y.FindStringSubmatchIndex(txt); len(hm) >= 4 {
			attrs := strings.ToLower(txt[hm[2]:hm[3]])
			if !strings.Contains(attrs, "xml:lang=") && !strings.Contains(attrs, "lang=") {
				rep.MissingLangFiles++
				rep.Issues = append(rep.Issues, AccessibilityIssue{
					File:     rel,
					Line:     lineOfByteOffset(txt, hm[0]),
					Severity: "error",
					Rule:     "A11Y-LANG",
					Message:  `Missing xml:lang / lang attribute on <html> (required by WCAG 2.1 SC 3.1.1 & EPUB Accessibility 1.1).`,
				})
			}
		}

		// 2. Check non-empty <title>
		tm := reTitleA11y.FindStringSubmatch(txt)
		if len(tm) < 2 || strings.TrimSpace(reStripTags.ReplaceAllString(tm[1], "")) == "" {
			rep.Issues = append(rep.Issues, AccessibilityIssue{
				File:     rel,
				Line:     1,
				Severity: "warning",
				Rule:     "A11Y-TITLE",
				Message:  `Missing or empty <title> element in <head> (screen readers announce this on chapter open).`,
			})
		}

		// 3. Check heading hierarchy skips (e.g. h1 -> h3) & empty headings
		hMatches := reHeadingA11y.FindAllStringSubmatchIndex(txt, -1)
		prevLevel := 0
		for _, hm := range hMatches {
			lvl := int(txt[hm[2]] - '0')
			inner := strings.TrimSpace(reStripTags.ReplaceAllString(txt[hm[4]:hm[5]], ""))
			ln := lineOfByteOffset(txt, hm[0])
			if inner == "" && !strings.Contains(strings.ToLower(txt[hm[4]:hm[5]]), "<img") {
				rep.Issues = append(rep.Issues, AccessibilityIssue{
					File:     rel,
					Line:     ln,
					Severity: "warning",
					Rule:     "A11Y-EMPTY-HEADING",
					Message:  fmt.Sprintf("Empty <h%d> heading element.", lvl),
				})
			}
			if prevLevel > 0 && lvl > prevLevel+1 {
				rep.HeadingSkips++
				rep.Issues = append(rep.Issues, AccessibilityIssue{
					File:     rel,
					Line:     ln,
					Severity: "warning",
					Rule:     "A11Y-HEADING-SKIP",
					Message:  fmt.Sprintf("Heading hierarchy jumps from <h%d> directly to <h%d>.", prevLevel, lvl),
				})
			}
			prevLevel = lvl
		}

		// 4. Collect every <img> for Alt-Text Gallery & flag missing alt
		imgMatches := reImgTagA11y.FindAllStringSubmatchIndex(txt, -1)
		dirOfFile := filepath.Dir(filepath.FromSlash(rel))
		for idx, im := range imgMatches {
			rep.TotalImages++
			attrs := txt[im[2]:im[3]]
			src := ""
			if sm := reAttrSrcA11y.FindStringSubmatch(attrs); len(sm) >= 3 {
				src = sm[1]
				if src == "" {
					src = sm[2]
				}
			}
			hasAlt := false
			altVal := ""
			if am := reAttrAltA11y.FindStringSubmatch(attrs); len(am) >= 3 {
				hasAlt = true
				altVal = am[1]
				if altVal == "" {
					altVal = am[2]
				}
			}
			ln := lineOfByteOffset(txt, im[0])
			resolved := filepath.ToSlash(filepath.Clean(filepath.Join(dirOfFile, filepath.FromSlash(src))))
			if strings.HasPrefix(resolved, "./") {
				resolved = strings.TrimPrefix(resolved, "./")
			}
			missing := !hasAlt
			empty := hasAlt && strings.TrimSpace(altVal) == ""
			if missing {
				rep.MissingAltCount++
				rep.Issues = append(rep.Issues, AccessibilityIssue{
					File:     rel,
					Line:     ln,
					Severity: "error",
					Rule:     "A11Y-IMG-ALT",
					Message:  fmt.Sprintf(`Image "%s" is missing an alt attribute (use descriptive text or alt="" if decorative).`, src),
				})
			}
			rep.Images = append(rep.Images, AccessibilityImageItem{
				File:         rel,
				Index:        idx,
				Line:         ln,
				Src:          src,
				ResolvedPath: resolved,
				Alt:          altVal,
				MissingAlt:   missing,
				EmptyAlt:     empty,
			})
		}
	}

	// Calculate accessibility health score (0-100)
	score := 100
	score -= rep.MissingAltCount * 8
	score -= rep.MissingLangFiles * 10
	score -= rep.HeadingSkips * 4
	if score < 0 {
		score = 0
	}
	rep.Score = score
	return rep, nil
}

func escapeXMLAttr(s string) string {
	s = strings.ReplaceAll(s, "&", "&amp;")
	s = strings.ReplaceAll(s, `"`, "&quot;")
	s = strings.ReplaceAll(s, "<", "&lt;")
	s = strings.ReplaceAll(s, ">", "&gt;")
	return s
}

func SaveImageAltTexts(projectDir string, updates []ImageAltUpdate) (int, error) {
	if strings.TrimSpace(projectDir) == "" {
		return 0, fmt.Errorf("no project open")
	}
	byFile := map[string]map[int]string{}
	for _, u := range updates {
		rel := filepath.ToSlash(strings.TrimSpace(u.File))
		if rel == "" {
			continue
		}
		if byFile[rel] == nil {
			byFile[rel] = map[int]string{}
		}
		byFile[rel][u.Index] = u.Alt
	}
	changedCount := 0
	for rel, idxMap := range byFile {
		full := filepath.Join(projectDir, filepath.FromSlash(rel))
		raw, err := os.ReadFile(full)
		if err != nil {
			continue
		}
		txt := string(raw)
		locs := reImgTagA11y.FindAllStringSubmatchIndex(txt, -1)
		if len(locs) == 0 {
			continue
		}
		// Apply from last to first so byte offsets stay valid
		out := txt
		fileModified := false
		for i := len(locs) - 1; i >= 0; i-- {
			newAlt, ok := idxMap[i]
			if !ok {
				continue
			}
			fullS, fullE := locs[i][0], locs[i][1]
			tagStr := out[fullS:fullE]
			escAlt := escapeXMLAttr(newAlt)
			var nextTag string
			if reAttrAltA11y.MatchString(tagStr) {
				nextTag = reAttrAltA11y.ReplaceAllString(tagStr, fmt.Sprintf(`alt="%s"`, escAlt))
			} else if strings.HasSuffix(tagStr, "/>") {
				nextTag = strings.TrimSpace(strings.TrimSuffix(tagStr, "/>")) + fmt.Sprintf(` alt="%s" />`, escAlt)
			} else {
				nextTag = strings.TrimSpace(strings.TrimSuffix(tagStr, ">")) + fmt.Sprintf(` alt="%s">`, escAlt)
			}
			if nextTag != tagStr {
				out = out[:fullS] + nextTag + out[fullE:]
				fileModified = true
				changedCount++
			}
		}
		if fileModified {
			if err := os.WriteFile(full, []byte(out), 0o644); err != nil {
				return changedCount, err
			}
		}
	}
	return changedCount, nil
}

// =============================================================================
// 4. PROJECT-WIDE XPATH / TAG QUERY EVALUATOR (Notepad++ XML Tools / Red Hat XML)
// =============================================================================

type XPathHit struct {
	File    string `json:"file"`
	Line    int    `json:"line"`
	Tag     string `json:"tag"`
	Snippet string `json:"snippet"`
}

func RunProjectXPathQuery(projectDir, query string) ([]XPathHit, error) {
	if strings.TrimSpace(projectDir) == "" {
		return nil, fmt.Errorf("no project open")
	}
	q := strings.TrimSpace(query)
	if q == "" {
		return nil, fmt.Errorf("enter an XPath query such as //img[not(@alt)] or //span[@xml:lang]")
	}
	// Support union queries split by |
	branches := strings.Split(q, "|")
	type parsedClause struct {
		tagName   string // "*" or specific tag
		predRaw   string
		missingAt string
		hasAttr   string
		attrEqKey string
		attrEqVal string
		emptyOrNo string
	}
	reClause := regexp.MustCompile(`^/{0,2}([a-zA-Z0-9:*_-]+)(?:\[(.+)\])?$`)
	reNotAttr := regexp.MustCompile(`^not\(@([a-zA-Z0-9:_-]+)\)$`)
	reNotOrEmpty := regexp.MustCompile(`^not\(@([a-zA-Z0-9:_-]+)\)\s+or\s+@([a-zA-Z0-9:_-]+)\s*=\s*['"]['"]$`)
	reAttrEq := regexp.MustCompile(`^@([a-zA-Z0-9:_-]+)\s*=\s*['"]([^'"]*)['"]$`)
	reAttrHas := regexp.MustCompile(`^@([a-zA-Z0-9:_-]+)$`)

	var clauses []parsedClause
	for _, br := range branches {
		br = strings.TrimSpace(br)
		if br == "" {
			continue
		}
		m := reClause.FindStringSubmatch(br)
		if len(m) < 2 {
			return nil, fmt.Errorf("unsupported XPath expression %q — try //img[not(@alt) or @alt=''], //span[@xml:lang], //h1|//h2, //a[@href]", br)
		}
		c := parsedClause{tagName: strings.ToLower(m[1]), predRaw: strings.TrimSpace(m[2])}
		if c.predRaw != "" {
			if sm := reNotOrEmpty.FindStringSubmatch(c.predRaw); len(sm) >= 2 {
				c.emptyOrNo = strings.ToLower(sm[1])
			} else if sm := reNotAttr.FindStringSubmatch(c.predRaw); len(sm) >= 2 {
				c.missingAt = strings.ToLower(sm[1])
			} else if sm := reAttrEq.FindStringSubmatch(c.predRaw); len(sm) >= 3 {
				c.attrEqKey = strings.ToLower(sm[1])
				c.attrEqVal = sm[2]
			} else if sm := reAttrHas.FindStringSubmatch(c.predRaw); len(sm) >= 2 {
				c.hasAttr = strings.ToLower(sm[1])
			}
		}
		clauses = append(clauses, c)
	}

	var files []string
	_ = filepath.WalkDir(projectDir, func(path string, d os.DirEntry, err error) error {
		if err != nil {
			return nil
		}
		if d.IsDir() {
			n := d.Name()
			if strings.HasPrefix(n, ".") || n == "dist" || n == "dist-stores" || n == "node_modules" {
				return filepath.SkipDir
			}
			return nil
		}
		ext := strings.ToLower(filepath.Ext(d.Name()))
		if ext == ".xhtml" || ext == ".html" || ext == ".htm" || ext == ".xml" || ext == ".opf" || ext == ".ncx" {
			rel, _ := filepath.Rel(projectDir, path)
			files = append(files, filepath.ToSlash(rel))
		}
		return nil
	})
	sort.Strings(files)

	reAnyOpenTag := regexp.MustCompile(`<([a-zA-Z][a-zA-Z0-9:_-]*)(\s+[^<>]*?)?/?>`)
	reAttrPair := regexp.MustCompile(`([a-zA-Z0-9:_-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')`)

	hits := make([]XPathHit, 0, 64)
	for _, rel := range files {
		raw, err := os.ReadFile(filepath.Join(projectDir, filepath.FromSlash(rel)))
		if err != nil {
			continue
		}
		txt := string(raw)
		locs := reAnyOpenTag.FindAllStringSubmatchIndex(txt, -1)
		for _, loc := range locs {
			tName := strings.ToLower(txt[loc[2]:loc[3]])
			attrStr := ""
			if loc[4] != -1 && loc[5] != -1 {
				attrStr = txt[loc[4]:loc[5]]
			}
			matched := false
			for _, c := range clauses {
				if c.tagName != "*" && c.tagName != tName {
					continue
				}
				if c.predRaw == "" {
					matched = true
					break
				}
				attrs := map[string]string{}
				for _, am := range reAttrPair.FindAllStringSubmatch(attrStr, -1) {
					v := am[2]
					if v == "" {
						v = am[3]
					}
					attrs[strings.ToLower(am[1])] = v
				}
				if c.emptyOrNo != "" {
					v, ok := attrs[c.emptyOrNo]
					if !ok || strings.TrimSpace(v) == "" {
						matched = true
						break
					}
				} else if c.missingAt != "" {
					if _, ok := attrs[c.missingAt]; !ok {
						matched = true
						break
					}
				} else if c.hasAttr != "" {
					if _, ok := attrs[c.hasAttr]; ok {
						matched = true
						break
					}
				} else if c.attrEqKey != "" {
					if v, ok := attrs[c.attrEqKey]; ok && v == c.attrEqVal {
						matched = true
						break
					}
				}
			}
			if matched {
				endSnip := loc[1] + 60
				if endSnip > len(txt) {
					endSnip = len(txt)
				}
				snip := trimSample(txt[loc[0]:endSnip], 130)
				hits = append(hits, XPathHit{
					File:    rel,
					Line:    lineOfByteOffset(txt, loc[0]),
					Tag:     tName,
					Snippet: snip,
				})
				if len(hits) >= 400 {
					return hits, nil
				}
			}
		}
	}
	return hits, nil
}

// =============================================================================
// 5. STANDARD EBOOKS TYPOGRIFY POLISH (Prose-Only Safe Typographic Pass)
// =============================================================================

type TypogrifyRequest struct {
	Scope          string `json:"scope"` // "all" | "active"
	ActiveFile     string `json:"activeFile"`
	InitialsNBSP   bool   `json:"initialsNbsp"`   // J. R. R. Tolkien -> J.&#160;R.&#160;R. Tolkien
	SIUnitsNBSP    bool   `json:"siUnitsNbsp"`    // 12 km -> 12&#160;km
	SmartQuotes    bool   `json:"smartQuotes"`    // "..." -> “...”, don't -> don’t
	DashesEllipsis bool   `json:"dashesEllipsis"` // -- -> —, ... -> …
	CollapseSpaces bool   `json:"collapseSpaces"` // double spaces -> single space
	DryRun         bool   `json:"dryRun"`
}

type TypogrifyFileHit struct {
	File    string `json:"file"`
	Changes int    `json:"changes"`
	Before  string `json:"before"`
	After   string `json:"after"`
}

type TypogrifyResult struct {
	DryRun       bool               `json:"dryRun"`
	FilesChanged int                `json:"filesChanged"`
	TotalChanges int                `json:"totalChanges"`
	Hits         []TypogrifyFileHit `json:"hits"`
}

var (
	reInitialsPair = regexp.MustCompile(`\b([A-Z]\.) ([A-Z]\.)`)
	reSIUnitSpace  = regexp.MustCompile(`\b(\d+(?:[.,]\d+)?) (mm|cm|m|km|mg|g|kg|ml|mL|L|Hz|kHz|MHz|GHz|kB|MB|GB|TB|DPI|px|pt|em|rem|mph|km/h)\b`)
	reMultiSpace   = regexp.MustCompile(`([^\n\t ])  +`)
	reXMLSplit     = regexp.MustCompile(`(<[^>]+>)`)
)

func typogrifyProseSegment(seg string, req TypogrifyRequest) (string, int) {
	out := seg
	changes := 0
	if req.InitialsNBSP {
		// Run twice to catch triple initials like J. R. R.
		for pass := 0; pass < 2; pass++ {
			next := reInitialsPair.ReplaceAllString(out, "${1}\u00a0${2}")
			if next != out {
				changes++
				out = next
			}
		}
	}
	if req.SIUnitsNBSP {
		next := reSIUnitSpace.ReplaceAllString(out, "${1}\u00a0${2}")
		if next != out {
			changes++
			out = next
		}
	}
	if req.DashesEllipsis {
		if strings.Contains(out, "--") {
			out = strings.ReplaceAll(out, "---", "—")
			out = strings.ReplaceAll(out, "--", "—")
			changes++
		}
		if strings.Contains(out, "...") {
			out = strings.ReplaceAll(out, "...", "…")
			changes++
		}
	}
	if req.SmartQuotes {
		// Straight apostrophes inside words (don't, author's, '90s)
		reApos := regexp.MustCompile(`([A-Za-z0-9])'([A-Za-z])`)
		next := reApos.ReplaceAllString(out, "${1}’${2}")
		if next != out {
			changes++
			out = next
		}
		// Balanced straight double quotes in prose segment
		if strings.Count(out, `"`) >= 2 {
			var sb strings.Builder
			open := true
			for _, r := range out {
				if r == '"' {
					if open {
						sb.WriteRune('“')
					} else {
						sb.WriteRune('”')
					}
					open = !open
					changes++
				} else {
					sb.WriteRune(r)
				}
			}
			out = sb.String()
		}
	}
	if req.CollapseSpaces {
		next := reMultiSpace.ReplaceAllString(out, "${1} ")
		if next != out {
			changes++
			out = next
		}
	}
	return out, changes
}

func typogrifyXHTMLContent(src string, req TypogrifyRequest) (string, int, string, string) {
	parts := reXMLSplit.Split(src, -1)
	tags := reXMLSplit.FindAllString(src, -1)
	var sb strings.Builder
	skipDepth := 0
	totalChanges := 0
	sampleBefore, sampleAfter := "", ""

	for i, textPart := range parts {
		if skipDepth == 0 && strings.TrimSpace(textPart) != "" {
			next, ch := typogrifyProseSegment(textPart, req)
			if ch > 0 && next != textPart {
				totalChanges += ch
				if sampleBefore == "" {
					sampleBefore = trimSample(textPart, 100)
					sampleAfter = trimSample(next, 100)
				}
				sb.WriteString(next)
			} else {
				sb.WriteString(textPart)
			}
		} else {
			sb.WriteString(textPart)
		}
		if i < len(tags) {
			t := tags[i]
			lt := strings.ToLower(t)
			if strings.HasPrefix(lt, "<head") || strings.HasPrefix(lt, "<style") || strings.HasPrefix(lt, "<script") || strings.HasPrefix(lt, "<code") || strings.HasPrefix(lt, "<pre") {
				if !strings.HasSuffix(lt, "/>") {
					skipDepth++
				}
			} else if strings.HasPrefix(lt, "</head") || strings.HasPrefix(lt, "</style") || strings.HasPrefix(lt, "</script") || strings.HasPrefix(lt, "</code") || strings.HasPrefix(lt, "</pre") {
				if skipDepth > 0 {
					skipDepth--
				}
			}
			sb.WriteString(t)
		}
	}
	return sb.String(), totalChanges, sampleBefore, sampleAfter
}

func RunTypogrifyPolish(projectDir string, req TypogrifyRequest) (*TypogrifyResult, error) {
	files, err := collectProjectXHTMLFiles(projectDir, req.Scope, req.ActiveFile)
	if err != nil {
		return nil, err
	}
	res := &TypogrifyResult{DryRun: req.DryRun, Hits: []TypogrifyFileHit{}}
	for _, rel := range files {
		full := filepath.Join(projectDir, filepath.FromSlash(rel))
		raw, rerr := os.ReadFile(full)
		if rerr != nil {
			continue
		}
		updated, ch, before, after := typogrifyXHTMLContent(string(raw), req)
		if ch > 0 && updated != string(raw) {
			res.FilesChanged++
			res.TotalChanges += ch
			res.Hits = append(res.Hits, TypogrifyFileHit{
				File:    rel,
				Changes: ch,
				Before:  before,
				After:   after,
			})
			if !req.DryRun {
				_ = os.WriteFile(full, []byte(updated), 0o644)
			}
		}
	}
	return res, nil
}

// =============================================================================
// 6. PROJECT-WIDE PROOFING QUEUE (All Spine Chapters in One Unified Queue)
// =============================================================================

type ProjectProofItem struct {
	File        string   `json:"file"`
	Line        int      `json:"line"`
	Column      int      `json:"column"`
	Category    string   `json:"category"`
	Code        string   `json:"code"`
	Language    string   `json:"language"`
	Text        string   `json:"text"`
	Message     string   `json:"message"`
	Suggestions []string `json:"suggestions"`
}

type ProjectProofQueueReport struct {
	FilesScanned int                `json:"filesScanned"`
	TotalIssues  int                `json:"totalIssues"`
	Items        []ProjectProofItem `json:"items"`
}

func ScanProjectProofingQueue(projectDir, lang string, store *db.Store) (*ProjectProofQueueReport, error) {
	files, err := collectProjectXHTMLFiles(projectDir, "all", "")
	if err != nil {
		return nil, err
	}
	rep := &ProjectProofQueueReport{
		FilesScanned: len(files),
		Items:        []ProjectProofItem{},
	}
	for _, rel := range files {
		full := filepath.Join(projectDir, filepath.FromSlash(rel))
		raw, rerr := os.ReadFile(full)
		if rerr != nil || len(raw) > 1024*1024 {
			continue
		}
		norm := strings.ReplaceAll(strings.ReplaceAll(string(raw), "\r\n", "\n"), "\r", "\n")
		docRep := proofing.CheckDocument(norm, proofing.Options{
			Language:     lang,
			Ext:          filepath.Ext(rel),
			ProjectPath:  projectDir,
			EnableRed:    true,
			EnableGreen:  true,
			EnableBlue:   true,
			EnablePurple: true,
			EnableYellow: true,
			MaxIssues:    80,
		}, store)
		for _, it := range docRep.Issues {
			rep.Items = append(rep.Items, ProjectProofItem{
				File:        rel,
				Line:        it.Line,
				Column:      it.Column,
				Category:    it.Category,
				Code:        it.Code,
				Language:    it.Language,
				Text:        it.Text,
				Message:     it.Message,
				Suggestions: it.Suggestions,
			})
			if len(rep.Items) >= 600 {
				rep.TotalIssues = len(rep.Items)
				return rep, nil
			}
		}
	}
	rep.TotalIssues = len(rep.Items)
	return rep, nil
}

// =============================================================================
// 7. XML PRETTY-PRINT / LINEARIZE & CLIPBOARD PASTE IMAGE SAVER
// =============================================================================

var blockXMLTags = map[string]bool{
	"html": true, "head": true, "body": true, "div": true, "section": true, "article": true,
	"nav": true, "aside": true, "header": true, "footer": true, "main": true, "figure": true,
	"figcaption": true, "blockquote": true, "ul": true, "ol": true, "li": true, "dl": true,
	"dt": true, "dd": true, "table": true, "thead": true, "tbody": true, "tfoot": true,
	"tr": true, "th": true, "td": true, "p": true, "h1": true, "h2": true, "h3": true,
	"h4": true, "h5": true, "h6": true, "hr": true, "meta": true, "link": true, "title": true,
	"package": true, "metadata": true, "manifest": true, "spine": true, "guide": true,
	"item": true, "itemref": true, "ncx": true, "navmap": true, "navpoint": true,
}

func FormatXMLPrettyOrLinear(src string, linearize bool) string {
	norm := strings.ReplaceAll(strings.ReplaceAll(src, "\r\n", "\n"), "\r", "\n")
	if linearize {
		// Collapse newlines and inter-tag whitespace cleanly to a single line
		reInterTag := regexp.MustCompile(`>\s+<`)
		out := reInterTag.ReplaceAllString(strings.TrimSpace(norm), "><")
		out = regexp.MustCompile(`\s*\n\s*`).ReplaceAllString(out, " ")
		return out
	}
	// Clean tab-indented XML/XHTML Pretty-Print (preserves inline tags inside <p>, <li>, etc.!)
	reBetween := regexp.MustCompile(`>\s*<`)
	lines := strings.Split(norm, "\n")
	var tokens []string
	for _, ln := range lines {
		t := strings.TrimSpace(ln)
		if t == "" {
			continue
		}
		// Split adjacent block tags onto their own lines
		t = reBetween.ReplaceAllStringFunc(t, func(m string) string {
			return ">\n<"
		})
		for _, sub := range strings.Split(t, "\n") {
			sub = strings.TrimSpace(sub)
			if sub != "" {
				tokens = append(tokens, sub)
			}
		}
	}
	var out strings.Builder
	depth := 0
	reOpenName := regexp.MustCompile(`^<([a-zA-Z][a-zA-Z0-9:_-]*)\b`)
	reCloseName := regexp.MustCompile(`^</([a-zA-Z][a-zA-Z0-9:_-]*)\s*>`)
	for _, tok := range tokens {
		isCloseOnly := reCloseName.MatchString(tok) && !strings.Contains(tok[1:], "<")
		if isCloseOnly && depth > 0 {
			depth--
		}
		out.WriteString(strings.Repeat("\t", depth))
		out.WriteString(tok)
		out.WriteByte('\n')

		if strings.HasPrefix(tok, "<?") || strings.HasPrefix(tok, "<!") || strings.HasSuffix(tok, "/>") || isCloseOnly {
			continue
		}
		if om := reOpenName.FindStringSubmatch(tok); len(om) >= 2 {
			tn := strings.ToLower(om[1])
			// Only indent if tag did NOT close on the same line
			if blockXMLTags[tn] && !strings.Contains(strings.ToLower(tok), "</"+tn+">") && tn != "meta" && tn != "link" && tn != "hr" {
				depth++
			}
		}
	}
	return out.String()
}

func SavePastedClipboardImage(projectDir, preferredName, dataURL string) (string, error) {
	if strings.TrimSpace(projectDir) == "" {
		return "", fmt.Errorf("open a project folder first to paste images into images/")
	}
	comma := strings.Index(dataURL, ",")
	if comma < 0 {
		return "", fmt.Errorf("invalid image data URL")
	}
	header := strings.ToLower(dataURL[:comma])
	ext := ".png"
	switch {
	case strings.Contains(header, "image/jpeg") || strings.Contains(header, "image/jpg"):
		ext = ".jpg"
	case strings.Contains(header, "image/webp"):
		ext = ".webp"
	case strings.Contains(header, "image/gif"):
		ext = ".gif"
	case strings.Contains(header, "image/svg"):
		ext = ".svg"
	}
	raw, err := base64.StdEncoding.DecodeString(dataURL[comma+1:])
	if err != nil {
		return "", fmt.Errorf("decode clipboard image: %w", err)
	}
	name := strings.TrimSpace(preferredName)
	if name == "" {
		name = "pasted-" + time.Now().Format("20060102-150405") + ext
	}
	name = regexp.MustCompile(`[^a-zA-Z0-9._-]+`).ReplaceAllString(name, "-")
	if filepath.Ext(name) == "" {
		name += ext
	}

	// Prefer existing images/ folder (or OEBPS/images if present)
	imgSub := "images"
	if st, err := os.Stat(filepath.Join(projectDir, "OEBPS", "images")); err == nil && st.IsDir() {
		imgSub = filepath.Join("OEBPS", "images")
	}
	imgDir := filepath.Join(projectDir, imgSub)
	if err := os.MkdirAll(imgDir, 0o755); err != nil {
		return "", err
	}
	dest := filepath.Join(imgDir, name)
	if err := os.WriteFile(dest, raw, 0o644); err != nil {
		return "", err
	}
	rel, _ := filepath.Rel(projectDir, dest)
	return filepath.ToSlash(rel), nil
}

// =============================================================================
// 8. PROJECT-WIDE SET xml:lang / lang ON ALL XHTML FILES (+ OPF & metadata.json)
// =============================================================================

type SetProjectLangResult struct {
	Language      string   `json:"language"`
	FilesScanned  int      `json:"filesScanned"`
	FilesModified int      `json:"filesModified"`
	UpdatedFiles  []string `json:"updatedFiles"`
	OPFUpdated    bool     `json:"opfUpdated"`
	MetaUpdated   bool     `json:"metaUpdated"`
	Summary       string   `json:"summary"`
}

var (
	reProjectHTMLOpenTag = regexp.MustCompile(`(?i)<html\b([^>]*)>`)
	reAttrXMLLang        = regexp.MustCompile(`(?i)\bxml:lang\s*=\s*(?:"[^"]*"|'[^']*')`)
	reAttrLang           = regexp.MustCompile(`(?i)(^|\s)lang\s*=\s*(?:"[^"]*"|'[^']*')`)
	reDCLangTag          = regexp.MustCompile(`(?i)(<dc:language\b[^>]*>)([^<]*)(</dc:language>)`)
	reMetaJSONLang       = regexp.MustCompile(`("language"\s*:\s*)"([^"]*)"`)
	reValidLangCode      = regexp.MustCompile(`^[a-zA-Z]{2,3}(?:-[a-zA-Z0-9]{2,8})*$`)
)

// SetProjectXHTMLLang sets xml:lang="..." and lang="..." on the <html> element across every
// .xhtml / .html / .htm file in the project, and optionally updates content.opf & metadata.json.
func SetProjectXHTMLLang(projectDir, langCode string, updateMetadata bool) (*SetProjectLangResult, error) {
	if strings.TrimSpace(projectDir) == "" {
		return nil, fmt.Errorf("no project open")
	}
	lang := strings.TrimSpace(langCode)
	if !reValidLangCode.MatchString(lang) {
		return nil, fmt.Errorf("invalid BCP 47 / ISO 639 language tag %q (examples: en, en-GB, en-US, fr, eo, el, grc, ja, ar)", lang)
	}
	res := &SetProjectLangResult{
		Language:     lang,
		UpdatedFiles: make([]string, 0, 32),
	}

	err := filepath.WalkDir(projectDir, func(path string, d os.DirEntry, werr error) error {
		if werr != nil {
			return nil
		}
		if d.IsDir() {
			name := d.Name()
			if strings.HasPrefix(name, ".") || name == "dist" || name == "dist-stores" || name == "node_modules" {
				return filepath.SkipDir
			}
			return nil
		}
		ext := strings.ToLower(filepath.Ext(d.Name()))
		if ext != ".xhtml" && ext != ".html" && ext != ".htm" {
			return nil
		}
		raw, rerr := os.ReadFile(path)
		if rerr != nil {
			return nil
		}
		res.FilesScanned++
		src := string(raw)
		changed := false
		updated := reProjectHTMLOpenTag.ReplaceAllStringFunc(src, func(tag string) string {
			m := reProjectHTMLOpenTag.FindStringSubmatch(tag)
			if len(m) < 2 {
				return tag
			}
			attrs := m[1]
			if reAttrXMLLang.MatchString(attrs) {
				attrs = reAttrXMLLang.ReplaceAllString(attrs, `xml:lang="`+lang+`"`)
			} else {
				attrs += ` xml:lang="` + lang + `"`
			}
			if reAttrLang.MatchString(attrs) {
				attrs = reAttrLang.ReplaceAllString(attrs, `${1}lang="`+lang+`"`)
			} else {
				attrs += ` lang="` + lang + `"`
			}
			next := "<html" + attrs + ">"
			if next != tag {
				changed = true
			}
			return next
		})
		if changed && updated != src {
			if werr := os.WriteFile(path, []byte(updated), 0o644); werr != nil {
				return werr
			}
			res.FilesModified++
			rel, _ := filepath.Rel(projectDir, path)
			res.UpdatedFiles = append(res.UpdatedFiles, filepath.ToSlash(rel))
		}
		return nil
	})
	if err != nil {
		return nil, err
	}

	if updateMetadata {
		// Update content.opf (root or OEBPS/ or EPUB/ or src/epub/)
		opfCandidates := []string{
			filepath.Join(projectDir, "content.opf"),
			filepath.Join(projectDir, "OEBPS", "content.opf"),
			filepath.Join(projectDir, "EPUB", "content.opf"),
			filepath.Join(projectDir, "src", "epub", "content.opf"),
		}
		for _, opfPath := range opfCandidates {
			raw, rerr := os.ReadFile(opfPath)
			if rerr != nil {
				continue
			}
			src := string(raw)
			if reDCLangTag.MatchString(src) {
				next := reDCLangTag.ReplaceAllString(src, `${1}`+lang+`${3}`)
				if next != src {
					if os.WriteFile(opfPath, []byte(next), 0o644) == nil {
						res.OPFUpdated = true
						rel, _ := filepath.Rel(projectDir, opfPath)
						res.UpdatedFiles = append(res.UpdatedFiles, filepath.ToSlash(rel))
					}
				}
			}
		}
		// Update metadata.json if present
		metaPath := filepath.Join(projectDir, "metadata.json")
		if raw, rerr := os.ReadFile(metaPath); rerr == nil {
			src := string(raw)
			if reMetaJSONLang.MatchString(src) {
				next := reMetaJSONLang.ReplaceAllString(src, `${1}"`+lang+`"`)
				if next != src {
					if os.WriteFile(metaPath, []byte(next), 0o644) == nil {
						res.MetaUpdated = true
						res.UpdatedFiles = append(res.UpdatedFiles, "metadata.json")
					}
				}
			}
		}
	}

	sort.Strings(res.UpdatedFiles)
	extras := []string{}
	if res.OPFUpdated {
		extras = append(extras, "content.opf")
	}
	if res.MetaUpdated {
		extras = append(extras, "metadata.json")
	}
	extraTxt := ""
	if len(extras) > 0 {
		extraTxt = " + " + strings.Join(extras, " & ")
	}
	res.Summary = fmt.Sprintf("Set xml:lang=%q & lang=%q across %d/%d XHTML/HTML file(s)%s", lang, lang, res.FilesModified, res.FilesScanned, extraTxt)
	return res, nil
}
