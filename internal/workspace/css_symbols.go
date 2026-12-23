package workspace

import (
	"io/fs"
	"os"
	"path/filepath"
	"regexp"
	"sort"
	"strings"
)

// CSSSymbol describes a CSS class or ID selector defined in a project stylesheet.
type CSSSymbol struct {
	Name     string `json:"name"`
	Kind     string `json:"kind"` // "class" or "id"
	Selector string `json:"selector"`
	Rules    string `json:"rules"`
	File     string `json:"file"`
	Line     int    `json:"line"`
}

// CSSSymbolIndex maps every class and ID defined across a project's .css files.
type CSSSymbolIndex struct {
	Classes map[string][]CSSSymbol `json:"classes"`
	IDs     map[string][]CSSSymbol `json:"ids"`
	Files   []string               `json:"files"`
}

var (
	reCSSBlockComment = regexp.MustCompile(`(?s)/\*.*?\*/`)
	reCSSRuleBlock    = regexp.MustCompile(`(?s)([^{}@][^{}]*?)\{([^{}]*)\}`)
	reCSSClassToken   = regexp.MustCompile(`\.([A-Za-z_-][A-Za-z0-9_-]*)`)
	reCSSIDToken      = regexp.MustCompile(`#([A-Za-z_-][A-Za-z0-9_-]*)`)
)

// ExtractCSSSymbols walks projectDir and indexes every .class and #id selector defined in .css files.
func ExtractCSSSymbols(projectDir string) CSSSymbolIndex {
	idx := CSSSymbolIndex{
		Classes: make(map[string][]CSSSymbol),
		IDs:     make(map[string][]CSSSymbol),
		Files:   []string{},
	}
	if projectDir == "" {
		return idx
	}

	_ = filepath.WalkDir(projectDir, func(p string, d fs.DirEntry, err error) error {
		if err != nil {
			return nil
		}
		if d.IsDir() {
			name := d.Name()
			if p != projectDir && (strings.HasPrefix(name, ".") || name == "node_modules" || name == "__pycache__") {
				return filepath.SkipDir
			}
			return nil
		}
		if !strings.EqualFold(filepath.Ext(p), ".css") {
			return nil
		}
		raw, rerr := os.ReadFile(p)
		if rerr != nil {
			return nil
		}
		rel, _ := filepath.Rel(projectDir, p)
		relSlash := filepath.ToSlash(rel)
		idx.Files = append(idx.Files, relSlash)
		parseCSSFileIntoIndex(string(raw), relSlash, &idx)
		return nil
	})

	sort.Strings(idx.Files)
	return idx
}

func parseCSSFileIntoIndex(src, relPath string, idx *CSSSymbolIndex) {
	// Replace comments with equal newline count so line numbers stay accurate
	clean := reCSSBlockComment.ReplaceAllStringFunc(src, func(m string) string {
		return strings.Repeat("\n", strings.Count(m, "\n"))
	})

	locs := reCSSRuleBlock.FindAllStringSubmatchIndex(clean, -1)
	for _, loc := range locs {
		if len(loc) < 6 {
			continue
		}
		selSlice := clean[loc[2]:loc[3]]
		trimStart := len(selSlice) - len(strings.TrimLeft(selSlice, " \t\r\n"))
		selRaw := strings.TrimSpace(selSlice)
		rulesRaw := strings.TrimSpace(clean[loc[4]:loc[5]])
		if selRaw == "" || strings.HasPrefix(selRaw, "@") {
			continue
		}
		line := 1 + strings.Count(clean[:loc[2]+trimStart], "\n")
		compactRules := compactCSSRules(rulesRaw)

		for _, subSel := range strings.Split(selRaw, ",") {
			subSel = strings.TrimSpace(subSel)
			if subSel == "" {
				continue
			}
			seenClass := map[string]bool{}
			for _, m := range reCSSClassToken.FindAllStringSubmatch(subSel, -1) {
				name := m[1]
				if seenClass[name] {
					continue
				}
				seenClass[name] = true
				idx.Classes[name] = append(idx.Classes[name], CSSSymbol{
					Name:     name,
					Kind:     "class",
					Selector: subSel,
					Rules:    compactRules,
					File:     relPath,
					Line:     line,
				})
			}
			seenID := map[string]bool{}
			for _, m := range reCSSIDToken.FindAllStringSubmatch(subSel, -1) {
				name := m[1]
				if seenID[name] {
					continue
				}
				seenID[name] = true
				idx.IDs[name] = append(idx.IDs[name], CSSSymbol{
					Name:     name,
					Kind:     "id",
					Selector: subSel,
					Rules:    compactRules,
					File:     relPath,
					Line:     line,
				})
			}
		}
	}
}

func compactCSSRules(raw string) string {
	lines := strings.Split(raw, "\n")
	parts := make([]string, 0, len(lines))
	for _, l := range lines {
		t := strings.TrimSpace(l)
		if t != "" {
			parts = append(parts, t)
		}
	}
	joined := strings.Join(parts, " ")
	if len(joined) > 220 {
		return joined[:220] + "…"
	}
	return joined
}
