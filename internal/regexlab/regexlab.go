package regexlab

import (
	"fmt"
	"io/fs"
	"os"
	"path/filepath"
	"regexp"
	"strings"
)

// MatchSpan describes a single Go RE2 regex match inside text.
type MatchSpan struct {
	Start   int      `json:"start"`
	End     int      `json:"end"`
	Line    int      `json:"line"`
	Column  int      `json:"column"`
	Text    string   `json:"text"`
	Groups  []string `json:"groups"`
}

// EvalResult holds the result of evaluating a Go RE2 pattern (and optional replacement) on text.
type EvalResult struct {
	Valid       bool        `json:"valid"`
	Error       string      `json:"error,omitempty"`
	MatchCount  int         `json:"matchCount"`
	Matches     []MatchSpan `json:"matches"`
	Replaced    string      `json:"replaced"`
}

// ProjectMatch represents one Go RE2 match across a project file.
type ProjectMatch struct {
	File    string `json:"file"`
	Line    int    `json:"line"`
	Column  int    `json:"column"`
	Preview string `json:"preview"`
	Match   string `json:"match"`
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

// Evaluate runs Go RE2 matching and optional capture-group replacement ($1, ${name}, \t, \n) on input text.
func Evaluate(text, pattern, replacement string, caseSensitive, multiline, dotAll, wholeWord, literal bool) EvalResult {
	re, err := Compile(pattern, caseSensitive, multiline, dotAll, wholeWord, literal)
	if err != nil {
		return EvalResult{Valid: false, Error: err.Error(), Matches: []MatchSpan{}}
	}

	rawLocs := re.FindAllStringSubmatchIndex(text, 500)
	matches := make([]MatchSpan, 0, len(rawLocs))
	for _, loc := range rawLocs {
		start, end := loc[0], loc[1]
		line, col := byteOffsetToLineCol(text, start)
		groups := make([]string, 0)
		for g := 2; g+1 < len(loc); g += 2 {
			if loc[g] >= 0 && loc[g+1] >= 0 {
				groups = append(groups, text[loc[g]:loc[g+1]])
			} else {
				groups = append(groups, "")
			}
		}
		matches = append(matches, MatchSpan{
			Start:  start,
			End:    end,
			Line:   line,
			Column: col,
			Text:   text[start:end],
			Groups: groups,
		})
	}

	expandedRepl := unescapeReplacement(replacement)
	replaced := re.ReplaceAllString(text, expandedRepl)

	return EvalResult{
		Valid:      true,
		MatchCount: len(matches),
		Matches:    matches,
		Replaced:   replaced,
	}
}

// SearchProject runs a Go RE2 search across text/source files in projectDir.
func SearchProject(projectDir, pattern string, isRegex, caseSensitive, wholeWord bool, maxResults int) ([]ProjectMatch, error) {
	if strings.TrimSpace(pattern) == "" {
		return []ProjectMatch{}, nil
	}
	if maxResults <= 0 {
		maxResults = 300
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
			loc := re.FindStringIndex(line)
			if loc != nil {
				preview := strings.TrimSpace(line)
				if len(preview) > 150 {
					preview = preview[:150] + "…"
				}
				matches = append(matches, ProjectMatch{
					File:    relSlash,
					Line:    idx + 1,
					Column:  loc[0] + 1,
					Preview: preview,
					Match:   line[loc[0]:loc[1]],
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
	expandedRepl := unescapeReplacement(replacement)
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
		updated := re.ReplaceAllString(orig, expandedRepl)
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

// unescapeReplacement allows users to type \t and \n in replacement boxes (super handy for Motley Press tab indenting!).
func unescapeReplacement(s string) string {
	s = strings.ReplaceAll(s, `\t`, "\t")
	s = strings.ReplaceAll(s, `\n`, "\n")
	return s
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
	col := offset - lastNL
	return line, col
}

func isSearchableExt(ext string) bool {
	switch ext {
	case ".xhtml", ".html", ".htm", ".css", ".json", ".jsonc", ".xml", ".opf", ".ncx", ".svg",
		".md", ".markdown", ".txt", ".js", ".mjs", ".cjs", ".go", ".v", ".vsh", ".vv",
		".py", ".pyw", ".pl", ".pm", ".t", ".vba", ".bas", ".cls", ".frm", ".vbs", ".cmd", ".bat", ".sh":
		return true
	default:
		return false
	}
}
