package epub

import (
	"bufio"
	"bytes"
	_ "embed"
	"strings"
	"sync"
)

//go:embed marc_relators.tsv
var marcRelatorsTSV []byte

// MARCRelator represents an official Library of Congress MARC Code List for Relators entry
// (normative controlled vocabulary for EPUB 2.0.1 opf:role and EPUB 3+ scheme="marc:relators").
type MARCRelator struct {
	Code       string `json:"code"`
	Term       string `json:"term"`
	Definition string `json:"definition"`
	UsedFor    string `json:"usedFor,omitempty"`
	BookCommon bool   `json:"bookCommon"`
}

var (
	marcOnce   sync.Once
	marcAll    []MARCRelator
	marcByCode map[string]MARCRelator
	marcByTerm map[string]string // lower term or UF alias -> 3-letter code
)

var bookCommonMARC = map[string]bool{
	"aut": true, // author
	"edt": true, // editor
	"trl": true, // translator
	"ill": true, // illustrator
	"bkd": true, // book designer (UF designer of e-book)
	"cov": true, // cover designer
	"bjd": true, // bookjacket designer
	"bkp": true, // book producer
	"pfr": true, // proofreader
	"cmt": true, // compositor (UF typesetter)
	"mrk": true, // markup editor (UF encoder)
	"cwt": true, // commentator for written text
	"ann": true, // annotator
	"aft": true, // author of afterword / colophon (legacy/modern wac)
	"wam": true, // writer of accompanying material
	"wfw": true, // writer of foreword
	"win": true, // writer of introduction
	"wpr": true, // writer of preface
	"wac": true, // writer of added commentary
	"blw": true, // blurb writer
	"com": true, // compiler
	"ctb": true, // contributor
	"cph": true, // copyright holder
	"pbl": true, // publisher
	"tyd": true, // type designer
	"nrt": true, // narrator
	"adp": true, // adapter
	"abr": true, // abridger
	"edc": true, // editor of compilation
	"cre": true, // creator
}

func loadMARCRelators() {
	marcOnce.Do(func() {
		marcByCode = make(map[string]MARCRelator, 320)
		marcByTerm = make(map[string]string, 500)
		sc := bufio.NewScanner(bytes.NewReader(marcRelatorsTSV))
		sc.Buffer(make([]byte, 32*1024), 512*1024)
		for sc.Scan() {
			parts := strings.Split(sc.Text(), "\t")
			if len(parts) < 3 {
				continue
			}
			code := strings.ToLower(strings.TrimSpace(parts[0]))
			term := strings.TrimSpace(parts[1])
			defn := strings.TrimSpace(parts[2])
			uf := ""
			if len(parts) >= 4 {
				uf = strings.TrimSpace(parts[3])
			}
			if len(code) != 3 || term == "" {
				continue
			}
			r := MARCRelator{
				Code:       code,
				Term:       term,
				Definition: defn,
				UsedFor:    uf,
				BookCommon: bookCommonMARC[code],
			}
			marcAll = append(marcAll, r)
			marcByCode[code] = r
			marcByTerm[strings.ToLower(term)] = code
			if uf != "" {
				for _, alias := range strings.Split(uf, ";") {
					al := strings.ToLower(strings.TrimSpace(alias))
					if al != "" {
						marcByTerm[al] = code
					}
				}
			}
		}
	})
}

// AllMARCRelators returns all 302 official Library of Congress MARC Relator entries.
func AllMARCRelators() []MARCRelator {
	loadMARCRelators()
	out := make([]MARCRelator, len(marcAll))
	copy(out, marcAll)
	return out
}

// LookupMARCRelator looks up an official MARC relator by 3-letter code or term/alias.
func LookupMARCRelator(codeOrTerm string) (MARCRelator, bool) {
	loadMARCRelators()
	q := strings.ToLower(strings.TrimSpace(codeOrTerm))
	if q == "" {
		return MARCRelator{}, false
	}
	if r, ok := marcByCode[q]; ok {
		return r, true
	}
	if c, ok := marcByTerm[q]; ok {
		return marcByCode[c], true
	}
	return MARCRelator{}, false
}

// IsValidMARCRelator returns true if code is an official 3-letter Library of Congress MARC relator code.
func IsValidMARCRelator(code string) bool {
	loadMARCRelators()
	_, ok := marcByCode[strings.ToLower(strings.TrimSpace(code))]
	return ok
}

// NormalizeMARCRelator converts a valid 3-letter code or human term/UF alias (e.g. "translator", "designer of e-book")
// into its canonical lowercase 3-letter MARC relator code. Returns (code, true) if recognized.
func NormalizeMARCRelator(input string) (string, bool) {
	if r, ok := LookupMARCRelator(input); ok {
		return r.Code, true
	}
	return strings.TrimSpace(input), false
}

// SearchMARCRelators filters all 302 official MARC relators by code, term, UF alias, or definition.
// Book-publishing roles are prioritised at the top when query is empty or ties occur.
func SearchMARCRelators(query string) []MARCRelator {
	loadMARCRelators()
	q := strings.ToLower(strings.TrimSpace(query))
	if q == "" {
		// Return book-publishing common roles first, followed by the full alphabetical list
		common := make([]MARCRelator, 0, 32)
		rest := make([]MARCRelator, 0, len(marcAll))
		for _, r := range marcAll {
			if r.BookCommon {
				common = append(common, r)
			} else {
				rest = append(rest, r)
			}
		}
		return append(common, rest...)
	}
	var exact, prefix, substr []MARCRelator
	for _, r := range marcAll {
		tl := strings.ToLower(r.Term)
		ul := strings.ToLower(r.UsedFor)
		dl := strings.ToLower(r.Definition)
		if r.Code == q || tl == q {
			exact = append(exact, r)
		} else if strings.HasPrefix(r.Code, q) || strings.HasPrefix(tl, q) {
			prefix = append(prefix, r)
		} else if strings.Contains(tl, q) || strings.Contains(ul, q) || strings.Contains(dl, q) {
			substr = append(substr, r)
		}
	}
	out := make([]MARCRelator, 0, len(exact)+len(prefix)+len(substr))
	out = append(out, exact...)
	out = append(out, prefix...)
	out = append(out, substr...)
	return out
}
