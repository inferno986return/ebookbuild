package regexlab

import (
	"fmt"
	"io/fs"
	"os"
	"path/filepath"
	"regexp"
	"strings"
	"unicode/utf16"
	"unicode/utf8"
)

// MatchSpan describes a single Go RE2 regex match inside text.
// Start and End are UTF-16 code-unit offsets (exact 1:1 match for JavaScript strings & textarea.setSelectionRange,
// even when prose contains curly quotes “ ” ’, em-dashes —, Esperanto ĉ/ĝ/ŝ, or Greek/CJK!).
type MatchSpan struct {
	Start    int      `json:"start"`
	End      int      `json:"end"`
	Line     int      `json:"line"`
	Column   int      `json:"column"`
	EndCol   int      `json:"endColumn"`
	Text     string   `json:"text"`
	Replaced string   `json:"replaced,omitempty"`
	Groups   []string `json:"groups"`
}

// EvalResult holds the result of evaluating a Go RE2 pattern (and optional replacement) on text.
type EvalResult struct {
	Valid      bool        `json:"valid"`
	Error      string      `json:"error,omitempty"`
	MatchCount int         `json:"matchCount"`
	Matches    []MatchSpan `json:"matches"`
	Replaced   string      `json:"replaced"`
}

// ProjectMatch represents one Go RE2 match across a project file.
type ProjectMatch struct {
	File      string `json:"file"`
	Line      int    `json:"line"`
	Column    int    `json:"column"`
	EndColumn int    `json:"endColumn"`
	Preview   string `json:"preview"`
	Match     string `json:"match"`
}

// ProjectReplaceResult reports the outcome of a project-wide Go RE2 find & replace.
type ProjectReplaceResult struct {
	FilesChanged int `json:"filesChanged"`
	Replacements int `json:"replacements"`
}

// Compile compiles a Go RE2 regex with optional case-insensitive, multiline, dotall, and whole-word modifiers.
func Compile(pattern string, caseSensitive, multiline, dotAll, wholeWord, literal bool) (*regexp.Regexp, error) {
	if pattern == "" {
		return nil, fmt.Errorf("pattern is empty")
	}
	expr := pattern
	if literal {
		expr = regexp.QuoteMeta(expr)
	}
	if wholeWord {
		expr = `\b(?:` + expr + `)\b`
	}
	var flags strings.Builder
	if !caseSensitive {
		flags.WriteByte('i')
	}
	if multiline {
		flags.WriteByte('m')
	}
	if dotAll {
		flags.WriteByte('s')
	}
	if flags.Len() > 0 {
		expr = "(?" + flags.String() + ")" + expr
	}
	return regexp.Compile(expr)
}

// utf8ByteToUTF16Table builds an O(n) lookup slice mapping every UTF-8 byte offset [0..len(s)]
// to its exact JavaScript UTF-16 code-unit offset.
func utf8ByteToUTF16Table(s string) []int {
	tbl := make([]int, len(s)+1)
	u16 := 0
	for i := 0; i < len(s); {
		r, size := utf8.DecodeRuneInString(s[i:])
		for b := 0; b < size && i+b < len(s); b++ {
			tbl[i+b] = u16
		}
		if r > 0xFFFF {
			u16 += 2
		} else {
			u16++
		}
		i += size
	}
	tbl[len(s)] = u16
	return tbl
}

// lineIndex precomputes newline byte offsets once in O(N) so thousands of match lookups are O(log L).
type lineIndex struct {
	starts []int
	u16    []int
}

func buildLineIndex(s string, u16Table []int) lineIndex {
	starts := make([]int, 1, 128)
	starts[0] = 0
	for i := 0; i < len(s); i++ {
		if s[i] == '\n' {
			starts = append(starts, i+1)
		}
	}
	return lineIndex{starts: starts, u16: u16Table}
}

func (li lineIndex) locate(byteOff int) (int, int) {
	if byteOff < 0 {
		byteOff = 0
	}
	if byteOff >= len(li.u16) {
		byteOff = len(li.u16) - 1
	}
	lo, hi := 0, len(li.starts)-1
	for lo <= hi {
		mid := (lo + hi) >> 1
		if li.starts[mid] <= byteOff {
			lo = mid + 1
		} else {
			hi = mid - 1
		}
	}
	lineIdx := hi
	if lineIdx < 0 {
		lineIdx = 0
	}
	col := li.u16[byteOff] - li.u16[li.starts[lineIdx]] + 1
	return lineIdx + 1, col
}

// Evaluate runs Go RE2 matching and optional capture-group replacement ($1, ${name}, \t, \n) on input text.
func Evaluate(text, pattern, replacement string, caseSensitive, multiline, dotAll, wholeWord, literal bool) EvalResult {
	re, err := Compile(pattern, caseSensitive, multiline, dotAll, wholeWord, literal)
	if err != nil {
		return EvalResult{Valid: false, Error: err.Error(), Matches: []MatchSpan{}}
	}

	rawLocs := re.FindAllStringSubmatchIndex(text, 25000)
	u16Table := utf8ByteToUTF16Table(text)
	lIdx := buildLineIndex(text, u16Table)
	expandedRepl := replacement
	if !literal {
		expandedRepl = unescapeReplacement(replacement)
	}

	matches := make([]MatchSpan, 0, len(rawLocs))
	var replBuf []byte
	for _, loc := range rawLocs {
		bStart, bEnd := loc[0], loc[1]
		line, col := lIdx.locate(bStart)
		_, endCol := lIdx.locate(bEnd)
		groups := make([]string, 0, max(0, (len(loc)-2)/2))
		for g := 2; g+1 < len(loc); g += 2 {
			if loc[g] >= 0 && loc[g+1] >= 0 {
				groups = append(groups, text[loc[g]:loc[g+1]])
			} else {
				groups = append(groups, "")
			}
		}
		matchRepl := replacement
		if !literal {
			replBuf = re.ExpandString(replBuf[:0], expandedRepl, text, loc)
			matchRepl = string(replBuf)
		}
		matches = append(matches, MatchSpan{
			Start:    u16Table[bStart],
			End:      u16Table[bEnd],
			Line:     line,
			Column:   col,
			EndCol:   endCol,
			Text:     text[bStart:bEnd],
			Replaced: matchRepl,
			Groups:   groups,
		})
	}

	replaced := text
	if len(matches) > 0 {
		if literal {
			replaced = re.ReplaceAllLiteralString(text, replacement)
		} else {
			replaced = re.ReplaceAllString(text, expandedRepl)
		}
	}

	return EvalResult{
		Valid:      true,
		MatchCount: len(matches),
		Matches:    matches,
		Replaced:   replaced,
	}
}

// buildCenteredPreview returns a rune-safe snippet centered around byte range [bStart:bEnd] inside line
// so matches deep inside long EPUB <p> paragraphs (e.g. col 500) are always clearly visible!
func buildCenteredPreview(line string, bStart, bEnd int) string {
	const beforeRunes = 48
	const afterRunes = 72
	// Convert byte offsets to rune index
	rStart := utf8.RuneCountInString(line[:bStart])
	rEnd := utf8.RuneCountInString(line[:bEnd])
	runes := []rune(line)
	winStart := rStart - beforeRunes
	prefix := ""
	if winStart < 0 {
		winStart = 0
	} else if winStart > 0 {
		prefix = "…"
	}
	winEnd := rEnd + afterRunes
	suffix := ""
	if winEnd > len(runes) {
		winEnd = len(runes)
	} else if winEnd < len(runes) {
		suffix = "…"
	}
	return strings.TrimSpace(prefix + strings.TrimSpace(string(runes[winStart:winEnd])) + suffix)
}

// SearchProject runs a Go RE2 search across text/source files in projectDir.
// Finds EVERY occurrence on each line (including long XHTML paragraphs), computes exact rune columns,
// and centers preview snippets around the match.
func SearchProject(projectDir, pattern string, isRegex, caseSensitive, wholeWord bool, maxResults int) ([]ProjectMatch, error) {
	if pattern == "" {
		return []ProjectMatch{}, nil
	}
	if maxResults <= 0 {
		maxResults = 2000
	}
	re, err := Compile(pattern, caseSensitive, true, false, wholeWord, !isRegex)
	if err != nil {
		return nil, err
	}

	matches := make([]ProjectMatch, 0)
	err = filepath.WalkDir(projectDir, func(p string, d fs.DirEntry, err error) error {
		if err != nil {
			return nil
		}
		if d.IsDir() {
			name := d.Name()
			if strings.HasPrefix(name, ".") || name == "__pycache__" || name == "node_modules" {
				return filepath.SkipDir
			}
			return nil
		}
		if len(matches) >= maxResults {
			return filepath.SkipAll
		}
		if !isSearchableExt(strings.ToLower(filepath.Ext(p))) {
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
			cleanLine := strings.TrimSuffix(line, "\r")
			locs := re.FindAllStringIndex(cleanLine, -1)
			for _, loc := range locs {
				col := utf16Len(cleanLine[:loc[0]]) + 1
				endCol := utf16Len(cleanLine[:loc[1]]) + 1
				matches = append(matches, ProjectMatch{
					File:      relSlash,
					Line:      idx + 1,
					Column:    col,
					EndColumn: endCol,
					Preview:   buildCenteredPreview(cleanLine, loc[0], loc[1]),
					Match:     cleanLine[loc[0]:loc[1]],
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

// ReplaceInProject runs a Go RE2 find & replace across searchable text files in projectDir.
func ReplaceInProject(projectDir, pattern, replacement string, isRegex, caseSensitive, wholeWord bool) (ProjectReplaceResult, error) {
	re, err := Compile(pattern, caseSensitive, true, false, wholeWord, !isRegex)
	if err != nil {
		return ProjectReplaceResult{}, err
	}
	expandedRepl := replacement
	if isRegex {
		expandedRepl = unescapeReplacement(replacement)
	}
	var out ProjectReplaceResult

	err = filepath.WalkDir(projectDir, func(p string, d fs.DirEntry, err error) error {
		if err != nil {
			return nil
		}
		if d.IsDir() {
			name := d.Name()
			if strings.HasPrefix(name, ".") || name == "__pycache__" || name == "node_modules" {
				return filepath.SkipDir
			}
			return nil
		}
		if !isSearchableExt(strings.ToLower(filepath.Ext(p))) {
			return nil
		}
		raw, rerr := os.ReadFile(p)
		if rerr != nil {
			return nil
		}
		orig := string(raw)
		count := len(re.FindAllStringIndex(orig, -1))
		if count == 0 {
			return nil
		}
		var updated string
		if !isRegex {
			updated = re.ReplaceAllLiteralString(orig, replacement)
		} else {
			updated = re.ReplaceAllString(orig, expandedRepl)
		}
		if updated != orig {
			if werr := os.WriteFile(p, []byte(updated), 0o644); werr != nil {
				return werr
			}
			out.FilesChanged++
			out.Replacements += count
		}
		return nil
	})
	return out, err
}

// unescapeReplacement allows users to type \t and \n in regex replacement boxes.
func unescapeReplacement(s string) string {
	s = strings.ReplaceAll(s, `\t`, "\t")
	s = strings.ReplaceAll(s, `\n`, "\n")
	return s
}

func utf16Len(s string) int {
	n := 0
	for _, r := range s {
		n += len(utf16.Encode([]rune{r}))
	}
	return n
}

func byteOffsetToLineCol(text string, offset int) (int, int) {
	if offset < 0 {
		offset = 0
	}
	if offset > len(text) {
		offset = len(text)
	}
	prefix := text[:offset]
	line := strings.Count(prefix, "\n") + 1
	lastNL := strings.LastIndexByte(prefix, '\n')
	var linePrefix string
	if lastNL < 0 {
		linePrefix = prefix
	} else {
		linePrefix = prefix[lastNL+1:]
	}
	col := utf16Len(linePrefix) + 1
	return line, col
}

func isSearchableExt(ext string) bool {
	switch ext {
	case ".xhtml", ".html", ".htm", ".css", ".json", ".jsonc", ".bibis", ".xml", ".opf", ".ncx", ".svg",
		".docbook", ".smil", ".pls", ".ttml", ".vtt", ".rtf", ".tex", ".latex", ".ltx", ".lyx", ".sty", ".bib",
		".md", ".markdown", ".txt", ".nfo", ".diz", ".ly", ".ily", ".php", ".phtml",
		".yaml", ".yml", ".toml", ".ini", ".csv",
		".js", ".mjs", ".cjs", ".go", ".v", ".vsh", ".vv",
		".py", ".pyw", ".pl", ".pm", ".t", ".vba", ".bas", ".cls", ".frm", ".vbs", ".cmd", ".bat", ".sh":
		return true
	default:
		return false
	}
}
