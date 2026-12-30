package epub

import (
	"bytes"
	"encoding/xml"
	"fmt"
	"image"
	_ "image/gif"
	_ "image/jpeg"
	_ "image/png"
	"io/fs"
	"net/url"
	"os"
	"path"
	"path/filepath"
	"regexp"
	"sort"
	"strings"
	"unicode"
	"unicode/utf8"
)

// --- 1. Sigil-Style Book Reports Dashboard ---

type FileReport struct {
	RelPath       string `json:"relPath"`
	Name          string `json:"name"`
	Title         string `json:"title"`
	Words         int    `json:"words"`
	ReadingMins   int    `json:"readingMins"`
	Bytes         int64  `json:"bytes"`
	HeadingsCount int    `json:"headingsCount"`
}

type ClassReport struct {
	ClassName    string   `json:"className"`
	Count        int      `json:"count"`
	DefinedInCSS bool     `json:"definedInCss"`
	Files        []string `json:"files"`
}

type ImageReport struct {
	RelPath      string   `json:"relPath"`
	Name         string   `json:"name"`
	Format       string   `json:"format"`
	Width        int      `json:"width"`
	Height       int      `json:"height"`
	Bytes        int64    `json:"bytes"`
	UsedCount    int      `json:"usedCount"`
	UsedIn       []string `json:"usedIn"`
	Unused       bool     `json:"unused"`
	LargeWarning bool     `json:"largeWarning"`
}

type CharReport struct {
	Char       string `json:"char"`
	Codepoint  string `json:"codepoint"`
	Count      int    `json:"count"`
	Category   string `json:"category"`
	Suspicious bool   `json:"suspicious"`
	Note       string `json:"note"`
}

type LinkReport struct {
	SourceFile string `json:"sourceFile"`
	Href       string `json:"href"`
	Kind       string `json:"kind"` // internal, anchor, external, mailto
	Broken     bool   `json:"broken"`
	Reason     string `json:"reason"`
}

type BookReport struct {
	Files                 []FileReport  `json:"files"`
	Classes               []ClassReport `json:"classes"`
	UnusedCSS             []string      `json:"unusedCss"`
	Images                []ImageReport `json:"images"`
	Characters            []CharReport  `json:"characters"`
	Links                 []LinkReport  `json:"links"`
	TotalFiles            int           `json:"totalFiles"`
	TotalWords            int           `json:"totalWords"`
	TotalReadingMins      int           `json:"totalReadingMins"`
	TotalImages           int           `json:"totalImages"`
	UnusedImagesCount     int           `json:"unusedImagesCount"`
	BrokenLinksCount      int           `json:"brokenLinksCount"`
	UndefinedClassesCount int           `json:"undefinedClassesCount"`
	SuspiciousCharsCount  int           `json:"suspiciousCharsCount"`
}

var (
	reSigilTags     = regexp.MustCompile(`(?s)<[^>]+>`)
	reSigilTitle    = regexp.MustCompile(`(?is)<title[^>]*>(.*?)</title>`)
	reSigilBody     = regexp.MustCompile(`(?is)<body[^>]*>(.*?)</body>`)
	reSigilHeading  = regexp.MustCompile(`(?is)<h([1-3])([^>]*)>(.*?)</h[1-3]>`)
	reSigilIDAttr   = regexp.MustCompile(`(?i)\bid\s*=\s*["']([^"']+)["']`)
	reSigilHrefAttr = regexp.MustCompile(`(?i)\bhref\s*=\s*["']([^"']+)["']`)
	reSigilSrcAttr  = regexp.MustCompile(`(?i)\b(?:src|xlink:href)\s*=\s*["']([^"']+)["']`)
	reSigilCSSURL   = regexp.MustCompile(`(?i)url\(\s*['"]?([^)'"\s]+)['"]?\s*\)`)
	reSigilWords    = regexp.MustCompile(`[\p{L}\p{N}]+(?:['’\-][\p{L}\p{N}]+)*`)
	reSigilEntity   = regexp.MustCompile(`&(?:#\d+|#x[0-9a-fA-F]+|[a-zA-Z]+);`)
)

func isIgnoredReportDir(name string) bool {
	switch strings.ToLower(name) {
	case ".git", ".fossil-settings", "node_modules", "build", "dist", ".ebookbuild", "__macosx":
		return true
	}
	return false
}

// GenerateBookReports performs a comprehensive Sigil-style whole-book audit across XHTML, CSS, Images, Characters, and Links.
func GenerateBookReports(projectDir string) (*BookReport, error) {
	if strings.TrimSpace(projectDir) == "" {
		return nil, fmt.Errorf("no project open")
	}
	rep := &BookReport{
		Files:      make([]FileReport, 0),
		Classes:    make([]ClassReport, 0),
		UnusedCSS:  make([]string, 0),
		Images:     make([]ImageReport, 0),
		Characters: make([]CharReport, 0),
		Links:      make([]LinkReport, 0),
	}

	var xhtmlFiles []string
	var cssFiles []string
	var imgFiles []string
	allRelFiles := map[string]bool{}

	err := filepath.WalkDir(projectDir, func(p string, d fs.DirEntry, err error) error {
		if err != nil {
			return nil
		}
		if d.IsDir() {
			if p != projectDir && isIgnoredReportDir(d.Name()) {
				return filepath.SkipDir
			}
			return nil
		}
		rel, rerr := filepath.Rel(projectDir, p)
		if rerr != nil {
			return nil
		}
		rel = filepath.ToSlash(rel)
		allRelFiles[strings.ToLower(rel)] = true
		ext := strings.ToLower(filepath.Ext(rel))
		switch ext {
		case ".xhtml", ".html", ".htm":
			xhtmlFiles = append(xhtmlFiles, rel)
		case ".css":
			cssFiles = append(cssFiles, rel)
		case ".jpg", ".jpeg", ".png", ".gif", ".svg", ".webp":
			imgFiles = append(imgFiles, rel)
		}
		return nil
	})
	if err != nil {
		return nil, err
	}
	sort.Strings(xhtmlFiles)
	sort.Strings(cssFiles)
	sort.Strings(imgFiles)

	// 1. Parse CSS definitions & CSS url() image refs
	cssDefined := map[string]bool{}
	imgRefCount := map[string]int{}
	imgRefFiles := map[string]map[string]bool{}

	addImgRef := func(sourceRel, rawRef string) {
		rawRef = strings.TrimSpace(rawRef)
		if rawRef == "" || strings.HasPrefix(rawRef, "data:") || strings.HasPrefix(rawRef, "http://") || strings.HasPrefix(rawRef, "https://") {
			return
		}
		if idx := strings.IndexAny(rawRef, "#?"); idx >= 0 {
			rawRef = rawRef[:idx]
		}
		if dec, err := url.PathUnescape(rawRef); err == nil {
			rawRef = dec
		}
		resolved := strings.ToLower(path.Clean(path.Join(path.Dir(sourceRel), rawRef)))
		imgRefCount[resolved]++
		if imgRefFiles[resolved] == nil {
			imgRefFiles[resolved] = map[string]bool{}
		}
		imgRefFiles[resolved][sourceRel] = true
		// Also track by basename fallback for metadata cover references
		base := strings.ToLower(path.Base(rawRef))
		if imgRefFiles["base:"+base] == nil {
			imgRefFiles["base:"+base] = map[string]bool{}
		}
		imgRefFiles["base:"+base][sourceRel] = true
	}

	// Mark metadata.json covers as used
	if meta, merr := LoadMetadata(projectDir); merr == nil && meta != nil {
		for _, cov := range []string{meta.EpubCover, meta.MobiCover} {
			if strings.TrimSpace(cov) != "" {
				addImgRef("metadata.json", cov)
			}
		}
	}

	for _, rel := range cssFiles {
		raw, err := os.ReadFile(filepath.Join(projectDir, filepath.FromSlash(rel)))
		if err != nil {
			continue
		}
		clean := reCSSComments.ReplaceAllString(string(raw), "")
		for _, m := range reCSSClass.FindAllStringSubmatch(clean, -1) {
			if len(m) > 1 {
				cssDefined[m[1]] = true
			}
		}
		for _, m := range reSigilCSSURL.FindAllStringSubmatch(clean, -1) {
			if len(m) > 1 {
				addImgRef(rel, m[1])
			}
		}
	}

	// 2. First pass over XHTML files: gather all IDs per file, word counts, classes, chars, img refs
	fileIDs := map[string]map[string]bool{}
	classCounts := map[string]int{}
	classFiles := map[string]map[string]bool{}
	charCounts := map[rune]int{}
	rawContents := make(map[string]string, len(xhtmlFiles))

	for _, rel := range xhtmlFiles {
		abs := filepath.Join(projectDir, filepath.FromSlash(rel))
		info, _ := os.Stat(abs)
		data, err := os.ReadFile(abs)
		if err != nil {
			continue
		}
		src := string(data)
		rawContents[rel] = src

		// Gather IDs
		ids := map[string]bool{}
		for _, m := range reSigilIDAttr.FindAllStringSubmatch(src, -1) {
			if len(m) > 1 {
				ids[m[1]] = true
			}
		}
		fileIDs[strings.ToLower(rel)] = ids

		// Title
		title := ""
		if m := reSigilTitle.FindStringSubmatch(src); len(m) > 1 {
			title = strings.TrimSpace(stripTagsText(m[1]))
		}
		// Body prose for words & character audit
		body := src
		if m := reSigilBody.FindStringSubmatch(src); len(m) > 1 {
			body = m[1]
		}
		bodyNoComments := reXMLComments.ReplaceAllString(body, "")
		headings := len(reSigilHeading.FindAllString(bodyNoComments, -1))
		plain := stripTagsText(bodyNoComments)
		words := len(reSigilWords.FindAllString(plain, -1))
		mins := (words + 249) / 250
		if words > 0 && mins == 0 {
			mins = 1
		}
		var sz int64
		if info != nil {
			sz = info.Size()
		}
		rep.Files = append(rep.Files, FileReport{
			RelPath:       rel,
			Name:          path.Base(rel),
			Title:         title,
			Words:         words,
			ReadingMins:   mins,
			Bytes:         sz,
			HeadingsCount: headings,
		})
		rep.TotalWords += words

		// Classes
		for _, m := range reClassAttr.FindAllStringSubmatch(bodyNoComments, -1) {
			val := m[1]
			if val == "" {
				val = m[2]
			}
			for _, cls := range strings.Fields(val) {
				classCounts[cls]++
				if classFiles[cls] == nil {
					classFiles[cls] = map[string]bool{}
				}
				classFiles[cls][rel] = true
			}
		}

		// Image refs
		for _, m := range reSigilSrcAttr.FindAllStringSubmatch(bodyNoComments, -1) {
			if len(m) > 1 {
				addImgRef(rel, m[1])
			}
		}

		// Character audit (non-ASCII + notable punctuation/whitespace/controls)
		for _, r := range plain {
			if r == '\n' || r == '\r' || r == '\t' || r == ' ' {
				continue
			}
			if (r >= 'a' && r <= 'z') || (r >= 'A' && r <= 'Z') || (r >= '0' && r <= '9') {
				continue
			}
			charCounts[r]++
		}
	}

	// 3. Second pass over XHTML: verify internal links & anchors + external URLs
	for _, rel := range xhtmlFiles {
		src := rawContents[rel]
		body := src
		if m := reSigilBody.FindStringSubmatch(src); len(m) > 1 {
			body = m[1]
		}
		bodyNoComments := reXMLComments.ReplaceAllString(body, "")
		for _, m := range reSigilHrefAttr.FindAllStringSubmatch(bodyNoComments, -1) {
			if len(m) < 2 {
				continue
			}
			href := strings.TrimSpace(m[1])
			if href == "" {
				continue
			}
			lower := strings.ToLower(href)
			switch {
			case strings.HasPrefix(lower, "http://") || strings.HasPrefix(lower, "https://"):
				rep.Links = append(rep.Links, LinkReport{SourceFile: rel, Href: href, Kind: "external"})
			case strings.HasPrefix(lower, "mailto:") || strings.HasPrefix(lower, "tel:"):
				rep.Links = append(rep.Links, LinkReport{SourceFile: rel, Href: href, Kind: "mailto"})
			case strings.HasPrefix(href, "#"):
				frag := href[1:]
				broken := !fileIDs[strings.ToLower(rel)][frag]
				reason := ""
				if broken {
					reason = fmt.Sprintf("Anchor #%s not found in %s", frag, path.Base(rel))
					rep.BrokenLinksCount++
				}
				rep.Links = append(rep.Links, LinkReport{SourceFile: rel, Href: href, Kind: "anchor", Broken: broken, Reason: reason})
			default:
				target := href
				frag := ""
				if idx := strings.IndexByte(href, '#'); idx >= 0 {
					target = href[:idx]
					frag = href[idx+1:]
				}
				if dec, err := url.PathUnescape(target); err == nil {
					target = dec
				}
				resolved := strings.ToLower(path.Clean(path.Join(path.Dir(rel), target)))
				broken := false
				reason := ""
				if !allRelFiles[resolved] {
					broken = true
					reason = fmt.Sprintf("Target file missing: %s", resolved)
				} else if frag != "" && fileIDs[resolved] != nil && !fileIDs[resolved][frag] {
					broken = true
					reason = fmt.Sprintf("Target anchor #%s missing in %s", frag, path.Base(resolved))
				}
				if broken {
					rep.BrokenLinksCount++
				}
				rep.Links = append(rep.Links, LinkReport{SourceFile: rel, Href: href, Kind: "internal", Broken: broken, Reason: reason})
			}
		}
	}

	// 4. Assemble Class Reports + Unused CSS
	for cls, cnt := range classCounts {
		files := make([]string, 0, len(classFiles[cls]))
		for f := range classFiles[cls] {
			files = append(files, f)
		}
		sort.Strings(files)
		def := cssDefined[cls]
		if !def {
			rep.UndefinedClassesCount++
		}
		rep.Classes = append(rep.Classes, ClassReport{
			ClassName:    cls,
			Count:        cnt,
			DefinedInCSS: def,
			Files:        files,
		})
	}
	sort.Slice(rep.Classes, func(i, j int) bool {
		if rep.Classes[i].DefinedInCSS != rep.Classes[j].DefinedInCSS {
			return !rep.Classes[i].DefinedInCSS // surface undefined/typo classes first!
		}
		if rep.Classes[i].Count != rep.Classes[j].Count {
			return rep.Classes[i].Count > rep.Classes[j].Count
		}
		return rep.Classes[i].ClassName < rep.Classes[j].ClassName
	})

	for cls := range cssDefined {
		if classCounts[cls] == 0 {
			rep.UnusedCSS = append(rep.UnusedCSS, cls)
		}
	}
	sort.Strings(rep.UnusedCSS)

	// 5. Assemble Image Audit (dimensions + unused + KDP > 2MB warning)
	for _, rel := range imgFiles {
		abs := filepath.Join(projectDir, filepath.FromSlash(rel))
		info, _ := os.Stat(abs)
		var sz int64
		if info != nil {
			sz = info.Size()
		}
		w, h, fmtName := probeImageDims(abs, filepath.Ext(rel))
		low := strings.ToLower(rel)
		usedSet := map[string]bool{}
		for f := range imgRefFiles[low] {
			usedSet[f] = true
		}
		if len(usedSet) == 0 {
			for f := range imgRefFiles["base:"+strings.ToLower(path.Base(rel))] {
				usedSet[f] = true
			}
		}
		usedIn := make([]string, 0, len(usedSet))
		for f := range usedSet {
			usedIn = append(usedIn, f)
		}
		sort.Strings(usedIn)
		cnt := imgRefCount[low]
		if cnt == 0 && len(usedIn) > 0 {
			cnt = len(usedIn)
		}
		unused := len(usedIn) == 0
		if unused {
			rep.UnusedImagesCount++
		}
		rep.Images = append(rep.Images, ImageReport{
			RelPath:      rel,
			Name:         path.Base(rel),
			Format:       fmtName,
			Width:        w,
			Height:       h,
			Bytes:        sz,
			UsedCount:    cnt,
			UsedIn:       usedIn,
			Unused:       unused,
			LargeWarning: sz > 1_500_000, // >1.5MB flags KDP delivery fee / slow e-ink warning
		})
	}

	// 6. Assemble Character Audit
	for r, cnt := range charCounts {
		cat, susp, note := classifyAuditRune(r)
		if susp {
			rep.SuspiciousCharsCount++
		}
		disp := string(r)
		if r == 0x00A0 {
			disp = "NBSP"
		} else if r == 0x200B {
			disp = "ZWSP"
		} else if r == 0x00AD {
			disp = "SHY"
		} else if r == 0xFEFF {
			disp = "BOM"
		} else if unicode.IsControl(r) {
			disp = "CTRL"
		}
		rep.Characters = append(rep.Characters, CharReport{
			Char:       disp,
			Codepoint:  fmt.Sprintf("U+%04X", r),
			Count:      cnt,
			Category:   cat,
			Suspicious: susp,
			Note:       note,
		})
	}
	sort.Slice(rep.Characters, func(i, j int) bool {
		if rep.Characters[i].Suspicious != rep.Characters[j].Suspicious {
			return rep.Characters[i].Suspicious
		}
		if rep.Characters[i].Count != rep.Characters[j].Count {
			return rep.Characters[i].Count > rep.Characters[j].Count
		}
		return rep.Characters[i].Codepoint < rep.Characters[j].Codepoint
	})

	rep.TotalFiles = len(rep.Files)
	rep.TotalImages = len(rep.Images)
	rep.TotalReadingMins = (rep.TotalWords + 249) / 250
	return rep, nil
}

func stripTagsText(s string) string {
	s = reSigilTags.ReplaceAllString(s, " ")
	s = strings.ReplaceAll(s, "&amp;", "&")
	s = strings.ReplaceAll(s, "&lt;", "<")
	s = strings.ReplaceAll(s, "&gt;", ">")
	s = strings.ReplaceAll(s, "&quot;", "\"")
	s = strings.ReplaceAll(s, "&#160;", "\u00A0")
	s = strings.ReplaceAll(s, "&nbsp;", "\u00A0")
	s = reSigilEntity.ReplaceAllString(s, " ")
	return s
}

func probeImageDims(absPath, ext string) (int, int, string) {
	ext = strings.TrimPrefix(strings.ToLower(ext), ".")
	if ext == "svg" {
		return 0, 0, "svg"
	}
	f, err := os.Open(absPath)
	if err != nil {
		return 0, 0, ext
	}
	defer f.Close()
	cfg, format, err := image.DecodeConfig(f)
	if err != nil {
		return 0, 0, ext
	}
	if format == "" {
		format = ext
	}
	return cfg.Width, cfg.Height, format
}

func classifyAuditRune(r rune) (string, bool, string) {
	switch {
	case r == 0xFFFD:
		return "Replacement", true, "Unicode replacement char () — broken encoding / mojibake!"
	case r == 0x200B || r == 0x200C || r == 0x200D || r == 0xFEFF:
		return "Invisible", true, "Zero-width / BOM invisible character — often left over from copy/paste"
	case r == 0x00AD:
		return "Invisible", true, "Soft hyphen (SHY) — can cause odd line breaks on Kindle/Kobo"
	case r >= 0x0080 && r <= 0x009F:
		return "Control / Mojibake", true, "C1 control character — likely Windows-1252 decoded as Latin-1"
	case r == 0x00A0:
		return "Whitespace", false, "Non-breaking space (&#160;)"
	case r == '"' || r == '\'':
		return "Straight Quote", true, "Straight ASCII quote in body prose (consider curly “ ” / ’)"
	case r > 0x007F && unicode.IsLetter(r):
		return "Non-ASCII Letter", false, "Accented or non-Latin letter — check embedded font coverage"
	case unicode.IsPunct(r):
		return "Punctuation", false, ""
	case unicode.IsSymbol(r):
		return "Symbol", false, ""
	default:
		return "Other", false, ""
	}
}

// --- 2. Saved Search Chained Pipeline Execution ---

type PipelineRule struct {
	Name          string `json:"name"`
	Pattern       string `json:"pattern"`
	Replacement   string `json:"replacement"`
	IsRegex       bool   `json:"isRegex"`
	CaseSensitive bool   `json:"caseSensitive"`
	DotAll        bool   `json:"dotAll"`
}

type PipelineFileDiff struct {
	RelPath      string   `json:"relPath"`
	Replacements int      `json:"replacements"`
	Samples      []string `json:"samples"`
}

type PipelineResult struct {
	DryRun            bool               `json:"dryRun"`
	RulesRun          int                `json:"rulesRun"`
	FilesScanned      int                `json:"filesScanned"`
	FilesChanged      int                `json:"filesChanged"`
	TotalReplacements int                `json:"totalReplacements"`
	Diffs             []PipelineFileDiff `json:"diffs"`
}

func RunSavedSearchPipeline(projectDir string, rules []PipelineRule, scope string, activeRel string, dryRun bool) (*PipelineResult, error) {
	if strings.TrimSpace(projectDir) == "" {
		return nil, fmt.Errorf("no project open")
	}
	if len(rules) == 0 {
		return nil, fmt.Errorf("no search rules selected")
	}

	type compiledRule struct {
		rule PipelineRule
		re   *regexp.Regexp
	}
	compiled := make([]compiledRule, 0, len(rules))
	for _, r := range rules {
		if r.Pattern == "" {
			continue
		}
		pat := r.Pattern
		if !r.IsRegex {
			pat = regexp.QuoteMeta(pat)
		}
		flags := ""
		if r.IsRegex {
			flags += "m" // Sigil/Notepad++ line-by-line ^ and $ anchors by default
		}
		if !r.CaseSensitive {
			flags += "i"
		}
		if r.DotAll {
			flags += "s"
		}
		if flags != "" {
			pat = "(?" + flags + ")" + pat
		}
		re, err := regexp.Compile(pat)
		if err != nil {
			return nil, fmt.Errorf("rule %q invalid pattern: %w", r.Name, err)
		}
		if r.IsRegex {
			r.Replacement = strings.NewReplacer(`\t`, "\t", `\n`, "\n", `\r`, "\r").Replace(r.Replacement)
		}
		compiled = append(compiled, compiledRule{rule: r, re: re})
	}

	var targets []string
	if scope == "active" && strings.TrimSpace(activeRel) != "" {
		targets = []string{filepath.ToSlash(activeRel)}
	} else {
		_ = filepath.WalkDir(projectDir, func(p string, d fs.DirEntry, err error) error {
			if err != nil {
				return nil
			}
			if d.IsDir() {
				if p != projectDir && isIgnoredReportDir(d.Name()) {
					return filepath.SkipDir
				}
				return nil
			}
			rel, rerr := filepath.Rel(projectDir, p)
			if rerr != nil {
				return nil
			}
			ext := strings.ToLower(filepath.Ext(rel))
			if ext == ".xhtml" || ext == ".html" || ext == ".htm" {
				targets = append(targets, filepath.ToSlash(rel))
			}
			return nil
		})
		sort.Strings(targets)
	}

	res := &PipelineResult{
		DryRun:       dryRun,
		RulesRun:     len(compiled),
		FilesScanned: len(targets),
		Diffs:        make([]PipelineFileDiff, 0),
	}

	for _, rel := range targets {
		abs := filepath.Join(projectDir, filepath.FromSlash(rel))
		raw, err := os.ReadFile(abs)
		if err != nil {
			continue
		}
		orig := string(raw)
		cur := orig
		fileHits := 0
		samples := make([]string, 0, 4)

		for _, cr := range compiled {
			matches := cr.re.FindAllStringIndex(cur, -1)
			if len(matches) == 0 {
				continue
			}
			fileHits += len(matches)
			if len(samples) < 4 {
				before := cur[matches[0][0]:matches[0][1]]
				after := cr.re.ReplaceAllString(before, cr.rule.Replacement)
				if len(before) > 60 {
					before = before[:60] + "…"
				}
				if len(after) > 60 {
					after = after[:60] + "…"
				}
				samples = append(samples, fmt.Sprintf("[%s] %q → %q", cr.rule.Name, before, after))
			}
			if cr.rule.IsRegex {
				cur = cr.re.ReplaceAllString(cur, cr.rule.Replacement)
			} else {
				cur = cr.re.ReplaceAllLiteralString(cur, cr.rule.Replacement)
			}
		}

		if cur != orig && fileHits > 0 {
			res.FilesChanged++
			res.TotalReplacements += fileHits
			res.Diffs = append(res.Diffs, PipelineFileDiff{
				RelPath:      rel,
				Replacements: fileHits,
				Samples:      samples,
			})
			if !dryRun {
				if err := os.WriteFile(abs, []byte(cur), 0o644); err != nil {
					return nil, err
				}
			}
		}
	}

	return res, nil
}

// --- 3. Split Chapter at Cursor & Merge Chapters ---

type SplitResult struct {
	OriginalRelPath string `json:"originalRelPath"`
	NewRelPath      string `json:"newRelPath"`
	NewTitle        string `json:"newTitle"`
	UpdatedMetadata bool   `json:"updatedMetadata"`
}

// runeOffsetToByte converts a JS UTF-16 code-unit offset (textarea.selectionStart) into a valid UTF-8 byte offset.
func utf16OffsetToByte(s string, utf16Off int) int {
	if utf16Off <= 0 {
		return 0
	}
	u16 := 0
	for i, r := range s {
		if u16 >= utf16Off {
			return i
		}
		if r > 0xFFFF {
			u16 += 2
		} else {
			u16++
		}
	}
	return len(s)
}

var (
	reOpenBody  = regexp.MustCompile(`(?is)<body[^>]*>`)
	reCloseBody = regexp.MustCompile(`(?is)</body>`)
)

// SplitChapterAtCursor splits an XHTML file at the editor's cursor offset into two well-formed XHTML chapters
// and inserts the new chapter immediately after the original in metadata.json (if present).
func SplitChapterAtCursor(projectDir, relPath string, utf16Offset int, newFileName string) (*SplitResult, error) {
	if strings.TrimSpace(projectDir) == "" || strings.TrimSpace(relPath) == "" {
		return nil, fmt.Errorf("project and file path are required")
	}
	relPath = filepath.ToSlash(relPath)
	abs := filepath.Join(projectDir, filepath.FromSlash(relPath))
	raw, err := os.ReadFile(abs)
	if err != nil {
		return nil, err
	}
	src := string(raw)
	splitByte := utf16OffsetToByte(src, utf16Offset)

	openLoc := reOpenBody.FindStringIndex(src)
	closeLoc := reCloseBody.FindStringIndex(src)
	if openLoc == nil || closeLoc == nil {
		return nil, fmt.Errorf("cannot split: file does not contain <body>...</body> tags")
	}
	if splitByte <= openLoc[1] || splitByte >= closeLoc[0] {
		return nil, fmt.Errorf("place cursor inside <body> content before splitting")
	}

	header := src[:openLoc[1]]
	bodyPart1 := strings.TrimRight(src[openLoc[1]:splitByte], " \t\r\n")
	bodyPart2 := strings.TrimLeft(src[splitByte:closeLoc[0]], " \t\r\n")
	footer := src[closeLoc[0]:]

	// Detect title from first heading in part 2 if present
	newTitle := "New Section"
	if hm := reSigilHeading.FindStringSubmatch(bodyPart2); len(hm) > 3 {
		t := strings.TrimSpace(stripTagsText(hm[3]))
		if t != "" {
			newTitle = t
		}
	}

	// Determine destination filename in same folder
	dir := path.Dir(relPath)
	base := path.Base(relPath)
	ext := path.Ext(base)
	if ext == "" {
		ext = ".xhtml"
	}
	stem := strings.TrimSuffix(base, ext)
	newFileName = strings.TrimSpace(newFileName)
	if newFileName == "" {
		for n := 2; n < 999; n++ {
			cand := fmt.Sprintf("%s_part%d%s", stem, n, ext)
			candRel := path.Join(dir, cand)
			if dir == "." {
				candRel = cand
			}
			if _, err := os.Stat(filepath.Join(projectDir, filepath.FromSlash(candRel))); os.IsNotExist(err) {
				newFileName = cand
				break
			}
		}
	} else if !strings.Contains(newFileName, ".") {
		newFileName += ext
	}
	newRel := path.Join(dir, path.Base(newFileName))
	if dir == "." {
		newRel = path.Base(newFileName)
	}
	newAbs := filepath.Join(projectDir, filepath.FromSlash(newRel))
	if _, err := os.Stat(newAbs); err == nil {
		return nil, fmt.Errorf("target file already exists: %s", newRel)
	}

	// Update <title> in part 2 header cleanly
	header2 := reSigilTitle.ReplaceAllString(header, "<title>"+xmlEscapeText(newTitle)+"</title>")
	part1Doc := header + "\n" + bodyPart1 + "\n" + footer
	part2Doc := header2 + "\n" + bodyPart2 + "\n" + footer

	if err := os.WriteFile(abs, []byte(part1Doc), 0o644); err != nil {
		return nil, err
	}
	if err := os.WriteFile(newAbs, []byte(part2Doc), 0o644); err != nil {
		return nil, err
	}

	updatedMeta := false
	if meta, merr := LoadMetadata(projectDir); merr == nil && meta != nil {
		origName := path.Base(relPath)
		newBase := path.Base(newRel)
		inserted := false
		pages := make([]Page, 0, len(meta.Pages)+1)
		for _, pg := range meta.Pages {
			pages = append(pages, pg)
			if strings.EqualFold(path.Base(pg.FileName), origName) && !inserted {
				pages = append(pages, Page{PageName: newTitle, FileName: newBase})
				inserted = true
			}
		}
		if !inserted {
			pages = append(pages, Page{PageName: newTitle, FileName: newBase})
		}
		meta.Pages = pages
		if SaveMetadata(projectDir, meta) == nil {
			updatedMeta = true
		}
	}

	return &SplitResult{
		OriginalRelPath: relPath,
		NewRelPath:      newRel,
		NewTitle:        newTitle,
		UpdatedMetadata: updatedMeta,
	}, nil
}

type MergeResult struct {
	TargetRelPath   string   `json:"targetRelPath"`
	MergedRelPaths  []string `json:"mergedRelPaths"`
	UpdatedMetadata bool     `json:"updatedMetadata"`
}

// MergeChapters appends the <body> content of relPaths[1:] into relPaths[0], removes merged files, and updates metadata.json.
func MergeChapters(projectDir string, relPaths []string) (*MergeResult, error) {
	if len(relPaths) < 2 {
		return nil, fmt.Errorf("select at least 2 chapters to merge")
	}
	targetRel := filepath.ToSlash(relPaths[0])
	targetAbs := filepath.Join(projectDir, filepath.FromSlash(targetRel))
	raw, err := os.ReadFile(targetAbs)
	if err != nil {
		return nil, err
	}
	targetSrc := string(raw)
	closeLoc := reCloseBody.FindStringIndex(targetSrc)
	if closeLoc == nil {
		return nil, fmt.Errorf("target file %s has no </body> tag", targetRel)
	}

	var appended strings.Builder
	merged := make([]string, 0, len(relPaths)-1)
	mergedBases := map[string]bool{}
	for _, r := range relPaths[1:] {
		r = filepath.ToSlash(r)
		if r == targetRel {
			continue
		}
		abs := filepath.Join(projectDir, filepath.FromSlash(r))
		data, err := os.ReadFile(abs)
		if err != nil {
			return nil, fmt.Errorf("failed reading %s: %w", r, err)
		}
		m := reSigilBody.FindStringSubmatch(string(data))
		if len(m) < 2 {
			return nil, fmt.Errorf("file %s has no <body>...</body> content", r)
		}
		appended.WriteString("\n\n<!-- Merged from " + path.Base(r) + " -->\n")
		appended.WriteString(strings.TrimSpace(m[1]))
		merged = append(merged, r)
		mergedBases[strings.ToLower(path.Base(r))] = true
	}

	out := targetSrc[:closeLoc[0]] + appended.String() + "\n" + targetSrc[closeLoc[0]:]
	if err := os.WriteFile(targetAbs, []byte(out), 0o644); err != nil {
		return nil, err
	}
	for _, r := range merged {
		_ = os.Remove(filepath.Join(projectDir, filepath.FromSlash(r)))
	}

	updatedMeta := false
	if meta, merr := LoadMetadata(projectDir); merr == nil && meta != nil {
		kept := make([]Page, 0, len(meta.Pages))
		for _, pg := range meta.Pages {
			if mergedBases[strings.ToLower(path.Base(pg.FileName))] {
				continue
			}
			kept = append(kept, pg)
		}
		meta.Pages = kept
		if SaveMetadata(projectDir, meta) == nil {
			updatedMeta = true
		}
	}

	return &MergeResult{
		TargetRelPath:   targetRel,
		MergedRelPaths:  merged,
		UpdatedMetadata: updatedMeta,
	}, nil
}

// --- 4. Auto-Generate / Rebuild TOC (nav.xhtml + toc.ncx) & Semantics ---

type TOCHeadingItem struct {
	RelPath  string `json:"relPath"`
	FileName string `json:"fileName"`
	Level    int    `json:"level"` // 1, 2, or 3
	ID       string `json:"id"`
	HasID    bool   `json:"hasId"`
	Text     string `json:"text"`
	Include  bool   `json:"include"`
}

type TOCRebuildResult struct {
	NavPath         string `json:"navPath"`
	NcxPath         string `json:"ncxPath"`
	EntriesCount    int    `json:"entriesCount"`
	IDsInjected     int    `json:"idsInjected"`
	UpdatedMetadata bool   `json:"updatedMetadata"`
}

func slugifyHeading(text string) string {
	var b strings.Builder
	prevDash := false
	for _, r := range strings.ToLower(strings.TrimSpace(text)) {
		if (r >= 'a' && r <= 'z') || (r >= '0' && r <= '9') {
			b.WriteRune(r)
			prevDash = false
		} else if !prevDash && b.Len() > 0 {
			b.WriteByte('-')
			prevDash = true
		}
	}
	out := strings.Trim(b.String(), "-")
	if out == "" {
		return "sec"
	}
	if out[0] >= '0' && out[0] <= '9' {
		out = "h-" + out
	}
	return out
}

func xmlEscapeText(s string) string {
	var b bytes.Buffer
	_ = xml.EscapeText(&b, []byte(s))
	return b.String()
}

func resolveContentFilesInSpineOrder(projectDir string) ([]string, string, *Metadata) {
	meta, _ := LoadMetadata(projectDir)
	prefix := ""
	if meta != nil {
		prefix = strings.Trim(filepath.ToSlash(meta.ResolvedContentPrefix), "/")
		if prefix == "" && meta.ContainerFolder != "" {
			if _, err := os.Stat(filepath.Join(projectDir, meta.ContainerFolder)); err == nil {
				prefix = filepath.ToSlash(meta.ContainerFolder)
			}
		}
	}
	var ordered []string
	seen := map[string]bool{}
	if meta != nil && len(meta.Pages) > 0 {
		for _, pg := range meta.Pages {
			rel := pg.FileName
			if prefix != "" && !strings.HasPrefix(rel, prefix+"/") {
				rel = path.Join(prefix, rel)
			}
			rel = filepath.ToSlash(rel)
			if _, err := os.Stat(filepath.Join(projectDir, filepath.FromSlash(rel))); err == nil {
				ordered = append(ordered, rel)
				seen[strings.ToLower(rel)] = true
			}
		}
	}
	// Append any remaining XHTML files (excluding nav.xhtml)
	_ = filepath.WalkDir(projectDir, func(p string, d fs.DirEntry, err error) error {
		if err != nil {
			return nil
		}
		if d.IsDir() {
			if p != projectDir && isIgnoredReportDir(d.Name()) {
				return filepath.SkipDir
			}
			return nil
		}
		rel, _ := filepath.Rel(projectDir, p)
		rel = filepath.ToSlash(rel)
		ext := strings.ToLower(filepath.Ext(rel))
		if (ext == ".xhtml" || ext == ".html") && !strings.EqualFold(path.Base(rel), "nav.xhtml") && !seen[strings.ToLower(rel)] {
			ordered = append(ordered, rel)
			seen[strings.ToLower(rel)] = true
		}
		return nil
	})
	return ordered, prefix, meta
}

// ScanBookHeadings scans all spine chapters for <h1>-<h3> headings to preview before rebuilding TOC.
func ScanBookHeadings(projectDir string) ([]TOCHeadingItem, error) {
	if strings.TrimSpace(projectDir) == "" {
		return nil, fmt.Errorf("no project open")
	}
	files, _, _ := resolveContentFilesInSpineOrder(projectDir)
	items := make([]TOCHeadingItem, 0, 32)
	for _, rel := range files {
		raw, err := os.ReadFile(filepath.Join(projectDir, filepath.FromSlash(rel)))
		if err != nil {
			continue
		}
		src := string(raw)
		usedIDs := map[string]bool{}
		for _, m := range reSigilHeading.FindAllStringSubmatch(src, -1) {
			if len(m) < 4 {
				continue
			}
			lvl := int(m[1][0] - '0')
			attrs := m[2]
			txt := strings.TrimSpace(reWhitespace.ReplaceAllString(stripTagsText(m[3]), " "))
			if txt == "" {
				continue
			}
			id := ""
			hasID := false
			if im := reSigilIDAttr.FindStringSubmatch(attrs); len(im) > 1 {
				id = im[1]
				hasID = true
			} else {
				base := slugifyHeading(txt)
				id = base
				for n := 2; usedIDs[id]; n++ {
					id = fmt.Sprintf("%s-%d", base, n)
				}
			}
			usedIDs[id] = true
			items = append(items, TOCHeadingItem{
				RelPath:  rel,
				FileName: path.Base(rel),
				Level:    lvl,
				ID:       id,
				HasID:    hasID,
				Text:     txt,
				Include:  lvl <= 2,
			})
		}
	}
	return items, nil
}

// RebuildBookTOC injects any missing heading IDs, writes valid EPUB 3 nav.xhtml + EPUB 2 toc.ncx,
// and optionally synchronises subheadings into metadata.json.
func RebuildBookTOC(projectDir string, items []TOCHeadingItem, maxDepth int, updateMetadata bool) (*TOCRebuildResult, error) {
	if strings.TrimSpace(projectDir) == "" {
		return nil, fmt.Errorf("no project open")
	}
	if maxDepth < 1 || maxDepth > 3 {
		maxDepth = 2
	}
	_, prefix, meta := resolveContentFilesInSpineOrder(projectDir)

	selected := make([]TOCHeadingItem, 0, len(items))
	for _, it := range items {
		if it.Include && it.Level <= maxDepth && strings.TrimSpace(it.Text) != "" {
			selected = append(selected, it)
		}
	}
	if len(selected) == 0 {
		return nil, fmt.Errorf("no headings selected for Table of Contents")
	}

	// 1. Inject missing id="..." onto headings in their source XHTML files
	idsInjected := 0
	byFile := map[string][]TOCHeadingItem{}
	for _, it := range selected {
		if !it.HasID && it.ID != "" {
			byFile[it.RelPath] = append(byFile[it.RelPath], it)
		}
	}
	for rel, need := range byFile {
		abs := filepath.Join(projectDir, filepath.FromSlash(rel))
		raw, err := os.ReadFile(abs)
		if err != nil {
			continue
		}
		src := string(raw)
		idx := 0
		modified := false
		updated := reSigilHeading.ReplaceAllStringFunc(src, func(match string) string {
			if idx >= len(need) {
				return match
			}
			sub := reSigilHeading.FindStringSubmatch(match)
			if len(sub) < 4 {
				return match
			}
			txt := strings.TrimSpace(reWhitespace.ReplaceAllString(stripTagsText(sub[3]), " "))
			if txt == need[idx].Text && !reSigilIDAttr.MatchString(sub[2]) {
				id := need[idx].ID
				idx++
				idsInjected++
				modified = true
				return fmt.Sprintf("<h%s id=\"%s\"%s>%s</h%s>", sub[1], xmlEscapeText(id), sub[2], sub[3], sub[1])
			}
			return match
		})
		if modified {
			_ = os.WriteFile(abs, []byte(updated), 0o644)
		}
	}

	// 2. Write EPUB 3 nav.xhtml
	bookTitle := "Table of Contents"
	tocTitle := "Table of Contents"
	bookUID := "urn:uuid:ebookbuild-studio"
	lang := "en"
	if meta != nil {
		if meta.Title != "" {
			bookTitle = meta.Title
		}
		if meta.TocTitle != "" {
			tocTitle = meta.TocTitle
		}
		if meta.ISBN != "" {
			bookUID = "urn:isbn:" + meta.ISBN
		}
		if meta.Language != "" {
			lang = meta.Language
		}
	}

	navRel := "nav.xhtml"
	ncxRel := "toc.ncx"
	if prefix != "" {
		navRel = path.Join(prefix, navRel)
		ncxRel = path.Join(prefix, ncxRel)
	}

	var navBuf strings.Builder
	navBuf.WriteString("<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n")
	navBuf.WriteString("<!DOCTYPE html>\n")
	navBuf.WriteString(fmt.Sprintf("<html xmlns=\"http://www.w3.org/1999/xhtml\" xmlns:epub=\"http://www.idpf.org/2007/ops\" xml:lang=\"%s\" lang=\"%s\">\n", xmlEscapeText(lang), xmlEscapeText(lang)))
	navBuf.WriteString("<head>\n\t<meta charset=\"UTF-8\"/>\n\t<title>" + xmlEscapeText(tocTitle) + "</title>\n</head>\n<body>\n")
	navBuf.WriteString("\t<nav epub:type=\"toc\" id=\"toc\">\n\t\t<h1>" + xmlEscapeText(tocTitle) + "</h1>\n\t\t<ol>\n")
	for _, it := range selected {
		href := it.FileName
		if it.ID != "" {
			href += "#" + it.ID
		}
		indent := "\t\t\t"
		if it.Level == 2 {
			indent = "\t\t\t\t"
		} else if it.Level >= 3 {
			indent = "\t\t\t\t\t"
		}
		navBuf.WriteString(fmt.Sprintf("%s<li><a href=\"%s\">%s</a></li>\n", indent, xmlEscapeText(href), xmlEscapeText(it.Text)))
	}
	navBuf.WriteString("\t\t</ol>\n\t</nav>\n")
	// Include landmarks if metadata defines any
	if meta != nil {
		navBuf.WriteString("\t<nav epub:type=\"landmarks\" hidden=\"hidden\">\n\t\t<h2>Landmarks</h2>\n\t\t<ol>\n")
		navBuf.WriteString(fmt.Sprintf("\t\t\t<li><a epub:type=\"toc\" href=\"%s\">%s</a></li>\n", path.Base(navRel), xmlEscapeText(tocTitle)))
		for _, pg := range meta.Pages {
			if pg.Type != "" {
				navBuf.WriteString(fmt.Sprintf("\t\t\t<li><a epub:type=\"%s\" href=\"%s\">%s</a></li>\n", xmlEscapeText(pg.Type), xmlEscapeText(path.Base(pg.FileName)), xmlEscapeText(pg.PageName)))
			}
		}
		navBuf.WriteString("\t\t</ol>\n\t</nav>\n")
	}
	navBuf.WriteString("</body>\n</html>\n")

	if err := os.WriteFile(filepath.Join(projectDir, filepath.FromSlash(navRel)), []byte(navBuf.String()), 0o644); err != nil {
		return nil, err
	}

	// 3. Write EPUB 2 toc.ncx
	var ncxBuf strings.Builder
	ncxBuf.WriteString("<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n")
	ncxBuf.WriteString("<ncx xmlns=\"http://www.daisy.org/z3986/2005/ncx/\" version=\"2005-1\">\n")
	ncxBuf.WriteString("\t<head>\n")
	ncxBuf.WriteString(fmt.Sprintf("\t\t<meta name=\"dtb:uid\" content=\"%s\"/>\n", xmlEscapeText(bookUID)))
	ncxBuf.WriteString(fmt.Sprintf("\t\t<meta name=\"dtb:depth\" content=\"%d\"/>\n", maxDepth))
	ncxBuf.WriteString("\t\t<meta name=\"dtb:totalPageCount\" content=\"0\"/>\n")
	ncxBuf.WriteString("\t\t<meta name=\"dtb:maxPageNumber\" content=\"0\"/>\n")
	ncxBuf.WriteString("\t</head>\n")
	ncxBuf.WriteString("\t<docTitle><text>" + xmlEscapeText(bookTitle) + "</text></docTitle>\n")
	ncxBuf.WriteString("\t<navMap>\n")
	for i, it := range selected {
		href := it.FileName
		if it.ID != "" {
			href += "#" + it.ID
		}
		ncxBuf.WriteString(fmt.Sprintf("\t\t<navPoint id=\"navPoint-%d\" playOrder=\"%d\">\n", i+1, i+1))
		ncxBuf.WriteString(fmt.Sprintf("\t\t\t<navLabel><text>%s</text></navLabel>\n", xmlEscapeText(it.Text)))
		ncxBuf.WriteString(fmt.Sprintf("\t\t\t<content src=\"%s\"/>\n", xmlEscapeText(href)))
		ncxBuf.WriteString("\t\t</navPoint>\n")
	}
	ncxBuf.WriteString("\t</navMap>\n</ncx>\n")

	if err := os.WriteFile(filepath.Join(projectDir, filepath.FromSlash(ncxRel)), []byte(ncxBuf.String()), 0o644); err != nil {
		return nil, err
	}

	// 4. Optionally update metadata.json subheadings
	updatedMeta := false
	if updateMetadata && meta != nil && len(meta.Pages) > 0 {
		subMap := map[string][]Page{}
		for _, it := range selected {
			if it.Level >= 2 && it.ID != "" {
				key := strings.ToLower(path.Base(it.FileName))
				subMap[key] = append(subMap[key], Page{
					PageName: it.Text,
					FileName: it.FileName + "#" + it.ID,
				})
			}
		}
		for i := range meta.Pages {
			key := strings.ToLower(path.Base(meta.Pages[i].FileName))
			if subs, ok := subMap[key]; ok {
				meta.Pages[i].Subheadings = subs
			}
		}
		if SaveMetadata(projectDir, meta) == nil {
			updatedMeta = true
		}
	}

	return &TOCRebuildResult{
		NavPath:         navRel,
		NcxPath:         ncxRel,
		EntriesCount:    len(selected),
		IDsInjected:     idsInjected,
		UpdatedMetadata: updatedMeta,
	}, nil
}

// --- 5. Chapter EPUB Semantics Picker ---

type ChapterSemantic struct {
	RelPath  string `json:"relPath"`
	FileName string `json:"fileName"`
	PageName string `json:"pageName"`
	Type     string `json:"type"` // cover, titlepage, toc, bodymatter, frontmatter, backmatter, etc.
}

func ListChapterSemantics(projectDir string) ([]ChapterSemantic, error) {
	if strings.TrimSpace(projectDir) == "" {
		return nil, fmt.Errorf("no project open")
	}
	files, _, meta := resolveContentFilesInSpineOrder(projectDir)
	metaByFile := map[string]Page{}
	if meta != nil {
		for _, pg := range meta.Pages {
			metaByFile[strings.ToLower(path.Base(pg.FileName))] = pg
		}
	}
	out := make([]ChapterSemantic, 0, len(files))
	for _, rel := range files {
		base := path.Base(rel)
		pg, ok := metaByFile[strings.ToLower(base)]
		name := base
		sem := ""
		if ok {
			if pg.PageName != "" {
				name = pg.PageName
			}
			sem = pg.Type
		}
		out = append(out, ChapterSemantic{
			RelPath:  rel,
			FileName: base,
			PageName: name,
			Type:     sem,
		})
	}
	return out, nil
}

func SetChapterSemantic(projectDir, fileName, semType string) error {
	if strings.TrimSpace(projectDir) == "" {
		return fmt.Errorf("no project open")
	}
	meta, err := LoadMetadata(projectDir)
	if err != nil {
		return fmt.Errorf("metadata.json required to persist chapter semantics: %w", err)
	}
	base := path.Base(filepath.ToSlash(fileName))
	semType = strings.TrimSpace(semType)
	found := false
	for i := range meta.Pages {
		if strings.EqualFold(path.Base(meta.Pages[i].FileName), base) {
			meta.Pages[i].Type = semType
			found = true
			break
		}
	}
	if !found {
		meta.Pages = append(meta.Pages, Page{PageName: strings.TrimSuffix(base, path.Ext(base)), FileName: base, Type: semType})
	}
	switch semType {
	case "cover":
		meta.FrontCoverFile = base
	case "toc":
		meta.TocFile = base
	case "bodymatter":
		meta.StartReadingFile = base
	}
	return SaveMetadata(projectDir, meta)
}

// Sanity helper ensuring utf8 is imported even if extended later.
var _ = utf8.RuneCountInString
