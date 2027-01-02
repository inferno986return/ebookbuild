package proofing

import (
	"bufio"
	"bytes"
	"compress/gzip"
	"embed"
	"fmt"
	"regexp"
	"sort"
	"strconv"
	"strings"
	"sync"
	"unicode"
	"unicode/utf8"

	"github.com/inferno986return/ebookbuild/internal/db"
	"github.com/inferno986return/ebookbuild/internal/dictionary"
)

//go:embed dicts/*.txt.gz
var dictFS embed.FS

// Category constants matching Microsoft Word's 4 wavy underline colours + Gold/Yellow Scripture Cross-Ref.
const (
	CatSpelling  = "spelling"  // Red wavy underline
	CatGrammar   = "grammar"   // Green wavy underline
	CatStyle     = "style"     // Blue wavy underline
	CatSmart     = "smart"     // Purple wavy underline
	CatScripture = "scripture" // Yellow/Gold wavy underline — Live World English Bible (WEB) citation
)

// LangSuggestion suggests an alternative language when a spelling error matches another language's lexicon.
type LangSuggestion struct {
	Code string `json:"code"`
	Name string `json:"name"`
}

// Issue represents a single spelling, grammar, style, or smart-hint diagnostic with exact JS UTF-16 offsets.
type Issue struct {
	Category       string           `json:"category"`                 // spelling | grammar | style | smart
	Code           string           `json:"code"`                     // e.g. SP-001, GR-ART, ST-UKUS, SM-TYPO
	Language       string           `json:"language"`                 // en-GB, en-US, fr, es, it, de, eo, el, grc
	Start          int              `json:"start"`                    // UTF-16 start offset in full document
	End            int              `json:"end"`                      // UTF-16 end offset in full document
	Line           int              `json:"line"`                     // 1-based line number
	Column         int              `json:"column"`                   // 1-based UTF-16 column
	Text           string           `json:"text"`                     // offending text
	Message        string           `json:"message"`                  // human explanation
	Suggestions    []string         `json:"suggestions"`              // ranked quick-fix replacements
	SuggestedLangs []LangSuggestion `json:"suggestedLangs,omitempty"` // alternative language matches for spelling cards
}

// Report summarizes all proofing findings for a document.
type Report struct {
	DetectedLanguage string  `json:"detectedLanguage"`
	Issues           []Issue `json:"issues"`
	SpellingCount    int     `json:"spellingCount"`
	GrammarCount     int     `json:"grammarCount"`
	StyleCount       int     `json:"styleCount"`
	SmartCount       int     `json:"smartCount"`
	ScriptureCount   int     `json:"scriptureCount"`
}

// Options configures a proofing run.
type Options struct {
	Language      string   // "auto", "en-GB", "en-US", "es-ES", "es-419", "pt-PT", "pt-BR", "fr", "it", "de", "eo", "grc"
	Ext           string   // ".xhtml", ".html", ".md", ".txt", etc.
	ProjectPath   string   // active project path for project_dictionary lookup
	IgnoredWords  []string // session-ignored words (lowercase)
	EnableRed     bool     // Spelling
	EnableGreen   bool     // Grammar
	EnableBlue    bool     // Style & UK/US Consistency
	EnablePurple  bool     // Smart / Typography / Publishing Hints
	EnableYellow  bool     // Scripture Verse Detection & World English Bible (WEB) Verification
	MaxIssues     int      // cap (default 250)
	// Modular house-style punctuation conventions (allowing mixed UK prose + US dots/colons!)
	DashStyle     string   // "auto" (en-GB: spaced en-dash clauses + em-dash quote attributions; en-US: closed em-dash) | "uk-en-em-attribution" | "us-em-closed" | "off"
	HonorificDots string   // "us" (Mr., Mrs., Dr., St. with dot) | "uk" (Mr, Mrs, Dr, St without dot) | "either"
	TimeFormat    string   // "us-colon" (6:30 pm) | "uk-dot" (6.30pm) | "either"
	IeEgComma     string   // "either" | "uk" (i.e. / e.g.) | "us" (i.e., / e.g.,)
}

type langDict struct {
	words  map[string]int // word -> 1-based frequency rank (smaller = more common)
	byLen  map[int][]string
	loaded bool
}

var (
	dictMu    sync.Mutex
	dictCache = map[string]*langDict{}
)

func loadDict(baseLang string) *langDict {
	dictMu.Lock()
	defer dictMu.Unlock()
	if d, ok := dictCache[baseLang]; ok {
		return d
	}
	d := &langDict{
		words: make(map[string]int, 80000),
		byLen: make(map[int][]string, 24),
	}
	data, err := dictFS.ReadFile("dicts/" + baseLang + ".txt.gz")
	if err == nil {
		if gz, gerr := gzip.NewReader(bytes.NewReader(data)); gerr == nil {
			sc := bufio.NewScanner(gz)
			rank := 0
			for sc.Scan() {
				w := strings.TrimSpace(sc.Text())
				if w == "" {
					continue
				}
				rank++
				if _, exists := d.words[w]; !exists {
					d.words[w] = rank
					// Keep top 22,000 words indexed by length for instant edit-distance-2 fallback
					if rank <= 22000 {
						rl := len([]rune(w))
						d.byLen[rl] = append(d.byLen[rl], w)
					}
				}
			}
			_ = gz.Close()
			d.loaded = true
		}
	}
	// Merge all 4,000 World English Bible (WEB) proper nouns & biblical terms into English dictionary!
	if baseLang == "en" {
		if bData, berr := dictFS.ReadFile("dicts/en_bible.txt.gz"); berr == nil {
			if bgz, bge := gzip.NewReader(bytes.NewReader(bData)); bge == nil {
				bsc := bufio.NewScanner(bgz)
				rank := len(d.words) + 1
				for bsc.Scan() {
					w := strings.TrimSpace(bsc.Text())
					if w == "" {
						continue
					}
					if _, exists := d.words[w]; !exists {
						d.words[w] = rank
						rank++
					}
				}
				_ = bgz.Close()
			}
		}
	}
	dictCache[baseLang] = d
	return d
}

// DictStats reports loaded/available dictionary word counts per language.
func DictStats() map[string]int {
	out := map[string]int{}
	for _, l := range []string{"en", "fr", "es", "it", "de", "pt", "la", "pl", "cs", "sk", "isv"} {
		out[l] = len(loadDict(l).words)
	}
	out["eo"] = dictionary.GetEsperantoAffixCatalog().RootCount
	return out
}

// --- Prose Span Extraction (skips XHTML tags, <head>/<style>/<script>, Markdown code fences, URLs) ---

type proseSpan struct {
	byteStart int
	byteEnd   int
	text      string
	lang      string // optional inline xml:lang / lang override
	inAnchor  bool   // true when text is already inside an <a href="...">...</a> element
}

var (
	reXMLLangAttr = regexp.MustCompile(`(?i)\b(?:xml:lang|lang)\s*=\s*["']([a-zA-Z]{2,3}(?:-[a-zA-Z0-9]{2,8})*)["']`)
	reTagToken    = regexp.MustCompile(`(?s)<!--.*?-->|<\?.*?\?>|<!DOCTYPE[^>]*>|<[^>]+>`)
	reHTMLEntity  = regexp.MustCompile(`&(?:#[0-9]+|#x[0-9a-fA-F]+|[a-zA-Z][a-zA-Z0-9]*);`)
	reCodeFence   = regexp.MustCompile("(?ms)^```.*?^```\\s*$|^~~~.*?^~~~\\s*$")
	reInlineCode  = regexp.MustCompile("`[^`\n]+`")
	reURL         = regexp.MustCompile(`https?://[^\s<>"'()\[\]]+`)
	reWordToken   = regexp.MustCompile(`[\p{L}]+(?:['’\-][\p{L}]+)*`)
	htmlVoidTags  = map[string]bool{
		"area": true, "base": true, "br": true, "col": true, "embed": true,
		"hr": true, "img": true, "input": true, "link": true, "meta": true,
		"param": true, "source": true, "track": true, "wbr": true,
	}
)

func isMarkupExt(ext string) bool {
	switch strings.ToLower(ext) {
	case ".xhtml", ".html", ".htm", ".xml", ".docbook":
		return true
	}
	return false
}

func isMarkdownExt(ext string) bool {
	switch strings.ToLower(ext) {
	case ".md", ".markdown":
		return true
	}
	return false
}

func normalizeLangCode(code string) string {
	c := strings.ToLower(strings.TrimSpace(code))
	switch {
	case c == "" || c == "auto":
		return "auto"
	case strings.HasPrefix(c, "en-gb") || strings.HasPrefix(c, "en_gb"):
		return "en-GB"
	case strings.HasPrefix(c, "en-us") || strings.HasPrefix(c, "en_us"):
		return "en-US"
	case strings.HasPrefix(c, "en"):
		return "en-GB"
	case strings.HasPrefix(c, "fr"):
		return "fr"
	case strings.HasPrefix(c, "es-es") || strings.HasPrefix(c, "es_es"):
		return "es-ES"
	case strings.HasPrefix(c, "es-419") || strings.HasPrefix(c, "es_419") ||
		strings.HasPrefix(c, "es-mx") || strings.HasPrefix(c, "es-ar") ||
		strings.HasPrefix(c, "es-co") || strings.HasPrefix(c, "es-cl") ||
		strings.HasPrefix(c, "es-pe") || strings.HasPrefix(c, "es-ve") ||
		strings.HasPrefix(c, "es-us"):
		return "es-419"
	case strings.HasPrefix(c, "es"):
		return "es"
	case strings.HasPrefix(c, "it"):
		return "it"
	case strings.HasPrefix(c, "pt-br") || strings.HasPrefix(c, "pt_br"):
		return "pt-BR"
	case strings.HasPrefix(c, "pt-pt") || strings.HasPrefix(c, "pt_pt"):
		return "pt-PT"
	case strings.HasPrefix(c, "pt"):
		return "pt"
	case strings.HasPrefix(c, "de"):
		return "de"
	case strings.HasPrefix(c, "eo"):
		return "eo"
	case strings.HasPrefix(c, "el"):
		return "el"
	case strings.HasPrefix(c, "grc"):
		return "grc"
	case strings.HasPrefix(c, "la"):
		return "la"
	case strings.HasPrefix(c, "pl"):
		return "pl"
	case strings.HasPrefix(c, "cs"):
		return "cs"
	case strings.HasPrefix(c, "sk"):
		return "sk"
	case strings.HasPrefix(c, "isv"):
		return "isv"
	case strings.HasPrefix(c, "cop"):
		return "cop"
	default:
		return c
	}
}

func baseLangOf(lang string) string {
	l := strings.ToLower(lang)
	if strings.HasPrefix(l, "en") {
		return "en"
	}
	if strings.HasPrefix(l, "pt") {
		return "pt"
	}
	return l
}

var reProseAttr = regexp.MustCompile(`(?i)\b(?:alt|title|aria-label|aria-description|placeholder|summary)\s*=\s*(?:"([^"]*)"|'([^']*)')`)

func extractProseSpans(content, ext, defaultLang string) ([]proseSpan, string) {
	docLang := defaultLang
	if isMarkupExt(ext) {
		var spans []proseSpan
		matches := reTagToken.FindAllStringIndex(content, -1)
		skipTag := ""
		type langFrame struct {
			tag  string
			lang string
		}
		// Full element stack so nested same-name tags (e.g. <span xml:lang="eo">...<span>x</span>...</span>)
		// inherit parent language and never pop the outer xml:lang prematurely!
		openStack := []langFrame{}
		curLang := func() string {
			for i := len(openStack) - 1; i >= 0; i-- {
				if openStack[i].lang != "" {
					return openStack[i].lang
				}
			}
			return docLang
		}

		inAnchor := func() bool {
			for i := len(openStack) - 1; i >= 0; i-- {
				if openStack[i].tag == "a" {
					return true
				}
			}
			return false
		}

		emit := func(s, e int) {
			if skipTag != "" || e <= s {
				return
			}
			seg := content[s:e]
			if strings.TrimSpace(seg) == "" {
				return
			}
			spans = append(spans, proseSpan{byteStart: s, byteEnd: e, text: seg, lang: curLang(), inAnchor: inAnchor()})
		}

		pos := 0
		for _, loc := range matches {
			emit(pos, loc[0])
			tok := content[loc[0]:loc[1]]
			pos = loc[1]

			if strings.HasPrefix(tok, "<!--") || strings.HasPrefix(tok, "<?") || strings.HasPrefix(tok, "<!") {
				continue
			}
			isClose := strings.HasPrefix(tok, "</")
			isSelf := strings.HasSuffix(tok, "/>")
			namePart := strings.TrimLeft(tok, "</")
			tagEnd := strings.IndexAny(namePart, " \t\r\n/>")
			tagName := namePart
			if tagEnd >= 0 {
				tagName = namePart[:tagEnd]
			}
			tagName = strings.ToLower(tagName)

			if isClose {
				if skipTag == tagName {
					skipTag = ""
				}
				for i := len(openStack) - 1; i >= 0; i-- {
					if openStack[i].tag == tagName {
						openStack = openStack[:i]
						break
					}
				}
				continue
			}

			if !isSelf && (tagName == "head" || tagName == "style" || tagName == "script" || tagName == "code" || tagName == "pre") {
				if skipTag == "" {
					skipTag = tagName
				}
			}

			tagLang := ""
			if lm := reXMLLangAttr.FindStringSubmatch(tok); len(lm) == 2 {
				norm := normalizeLangCode(lm[1])
				if tagName == "html" {
					if defaultLang == "auto" {
						docLang = norm
					}
				} else {
					tagLang = norm
				}
			}
			if !isSelf && !htmlVoidTags[tagName] && tagName != "html" {
				openStack = append(openStack, langFrame{tag: tagName, lang: tagLang})
			}

			// Also proofread human-readable attributes — especially img alt="...", title="...", aria-label="..."!
			if skipTag == "" && strings.ContainsAny(tok, "\"'") {
				attrLang := tagLang
				if attrLang == "" {
					attrLang = curLang()
				}
				for _, am := range reProseAttr.FindAllStringSubmatchIndex(tok, -1) {
					vs, ve := am[2], am[3]
					if vs < 0 || ve < 0 {
						vs, ve = am[4], am[5]
					}
					if vs >= 0 && ve > vs {
						val := tok[vs:ve]
						if strings.TrimSpace(val) != "" {
							spans = append(spans, proseSpan{
								byteStart: loc[0] + vs,
								byteEnd:   loc[0] + ve,
								text:      val,
								lang:      attrLang,
								inAnchor:  inAnchor(),
							})
						}
					}
				}
			}
		}
		emit(pos, len(content))
		return spans, docLang
	}

	if isMarkdownExt(ext) {
		// Mask code fences and inline code with spaces of identical byte length so byte offsets stay exact
		masked := []byte(content)
		blank := func(locs [][]int) {
			for _, loc := range locs {
				for i := loc[0]; i < loc[1]; i++ {
					if masked[i] != '\n' {
						masked[i] = ' '
					}
				}
			}
		}
		blank(reCodeFence.FindAllStringIndex(content, -1))
		blank(reInlineCode.FindAllStringIndex(string(masked), -1))
		// Mask markdown link targets ](...)
		reMdLinkURL := regexp.MustCompile(`\]\([^)\n]+\)`)
		blank(reMdLinkURL.FindAllStringIndex(string(masked), -1))
		return []proseSpan{{byteStart: 0, byteEnd: len(content), text: string(masked), lang: docLang}}, docLang
	}

	return []proseSpan{{byteStart: 0, byteEnd: len(content), text: content, lang: docLang}}, docLang
}

func detectDocumentLanguage(spans []proseSpan) string {
	scores := map[string]int{"en-GB": 0, "fr": 0, "es": 0, "it": 0, "de": 0, "pt": 0, "eo": 0, "el": 0, "grc": 0}
	stop := map[string]string{
		"the": "en-GB", "and": "en-GB", "that": "en-GB", "with": "en-GB", "have": "en-GB", "this": "en-GB", "from": "en-GB", "which": "en-GB",
		"les": "fr", "des": "fr", "dans": "fr", "pour": "fr", "avec": "fr", "une": "fr", "mais": "fr", "sont": "fr", "cette": "fr", "être": "fr",
		"los": "es", "las": "es", "una": "es", "para": "es", "pero": "es", "como": "es", "este": "es", "esta": "es", "también": "es", "entre": "es",
		"degli": "it", "della": "it", "delle": "it", "nella": "it", "sono": "it", "anche": "it", "questo": "it", "questa": "it", "perché": "it", "essere": "it",
		"der": "de", "die": "de", "das": "de", "und": "de", "nicht": "de", "ein": "de", "eine": "de", "ist": "de", "auch": "de", "mit": "de", "sich": "de",
		"não": "pt", "uma": "pt", "são": "pt", "também": "pt", "pelo": "pt", "pela": "pt", "isso": "pt", "está": "pt", "você": "pt", "muito": "pt", "fazer": "pt",
		"kaj": "eo", "estas": "eo", "estis": "eo", "tiu": "eo", "kiu": "eo", "ĉi": "eo", "ankaŭ": "eo", "sed": "eo", "ili": "eo", "ĝi": "eo", "ŝi": "eo", "ĉar": "eo",
	}
	usHints := 0
	gbHints := 0
	for _, sp := range spans {
		for _, w := range reWordToken.FindAllString(sp.text, -1) {
			if containsGreekScript(w) {
				if containsPolytonicGreek(w) {
					scores["grc"] += 2
				} else {
					scores["el"]++
				}
				continue
			}
			lw := strings.ToLower(w)
			if l, ok := stop[lw]; ok {
				scores[l]++
			}
			if _, ok := usToGB[lw]; ok {
				usHints++
			}
			if _, ok := gbToUS[lw]; ok {
				gbHints++
			}
		}
	}
	bestLang := "en-GB"
	bestScore := 0
	for l, sc := range scores {
		if sc > bestScore {
			bestScore = sc
			bestLang = l
		}
	}
	if bestLang == "en-GB" && usHints > gbHints {
		return "en-US"
	}
	return bestLang
}

// --- UTF-8 Byte Offset -> JS UTF-16 Code Unit Offset & Line/Col Mapping ---

type offsetIndex struct {
	b2u        []int
	lineStarts []int // byte starts of each 1-based line
}

func buildOffsetIndex(s string) offsetIndex {
	b2u := make([]int, len(s)+1)
	lineStarts := []int{0}
	u := 0
	for i := 0; i < len(s); {
		if s[i] == '\n' {
			lineStarts = append(lineStarts, i+1)
		}
		r, sz := utf8.DecodeRuneInString(s[i:])
		for k := 0; k < sz; k++ {
			b2u[i+k] = u
		}
		if r > 0xFFFF {
			u += 2
		} else {
			u++
		}
		i += sz
	}
	b2u[len(s)] = u
	return offsetIndex{b2u: b2u, lineStarts: lineStarts}
}

func (idx offsetIndex) locate(byteStart, byteEnd int) (startU16, endU16, line, col int) {
	if byteStart < 0 {
		byteStart = 0
	}
	if byteEnd > len(idx.b2u)-1 {
		byteEnd = len(idx.b2u) - 1
	}
	startU16 = idx.b2u[byteStart]
	endU16 = idx.b2u[byteEnd]
	// Binary search line
	lo, hi := 0, len(idx.lineStarts)-1
	for lo <= hi {
		mid := (lo + hi) / 2
		if idx.lineStarts[mid] <= byteStart {
			lo = mid + 1
		} else {
			hi = mid - 1
		}
	}
	lineIdx := hi
	if lineIdx < 0 {
		lineIdx = 0
	}
	line = lineIdx + 1
	col = startU16 - idx.b2u[idx.lineStarts[lineIdx]] + 1
	return
}

// --- CheckDocument: Full MS Word-Style 4-Colour Spelling, Grammar, Style & Smart Proofing ---

func CheckDocument(content string, opts Options, store *db.Store) Report {
	if opts.MaxIssues <= 0 {
		opts.MaxIssues = 400
	}
	if !opts.EnableRed && !opts.EnableGreen && !opts.EnableBlue && !opts.EnablePurple && !opts.EnableYellow {
		opts.EnableRed = true
		opts.EnableGreen = true
		opts.EnableBlue = true
		opts.EnablePurple = true
		opts.EnableYellow = true
	}

	reqLang := normalizeLangCode(opts.Language)
	spans, detected := extractProseSpans(content, opts.Ext, reqLang)
	if detected == "auto" {
		detected = detectDocumentLanguage(spans)
	}
	for i := range spans {
		if spans[i].lang == "" || spans[i].lang == "auto" {
			spans[i].lang = detected
		}
	}

	// Build fast lookup sets for ignored, custom, and project dictionaries
	ignored := make(map[string]bool, len(opts.IgnoredWords)+64)
	for _, w := range opts.IgnoredWords {
		ignored[strings.ToLower(strings.TrimSpace(w))] = true
	}
	if store != nil {
		if custom, err := store.ListCustomWordKeys(); err == nil {
			for _, cw := range custom {
				ignored[cw] = true
			}
		}
		if opts.ProjectPath != "" {
			if projWords, err := store.ListProjectWords(opts.ProjectPath, ""); err == nil {
				for _, pw := range projWords {
					ignored[strings.ToLower(pw.Word)] = true
				}
			}
		}
	}

	idx := buildOffsetIndex(content)
	issues := make([]Issue, 0, 32)
	type spanKey struct {
		cat  string
		code string
		sU   int
		eU   int
	}
	seenSpan := make(map[spanKey]bool)

	addIssue := func(cat, code, lang string, bStart, bEnd int, text, msg string, sugg []string) {
		if len(issues) >= opts.MaxIssues || bEnd <= bStart {
			return
		}
		sU, eU, ln, col := idx.locate(bStart, bEnd)
		key := spanKey{cat: cat, code: code, sU: sU, eU: eU}
		if seenSpan[key] {
			return
		}
		seenSpan[key] = true
		issues = append(issues, Issue{
			Category:    cat,
			Code:        code,
			Language:    lang,
			Start:       sU,
			End:         eU,
			Line:        ln,
			Column:      col,
			Text:        text,
			Message:     msg,
			Suggestions: sugg,
		})
	}

	// 0c. GREEN: Editorial Title Case checking inside English <i>…</i> / <em>…</em> titles!
	if opts.EnableGreen && isMarkupExt(opts.Ext) && baseLangOf(detected) == "en" {
		runItalicTitleCaseRule(content, detected, addIssue)
	}

	for _, sp := range spans {
		if len(issues) >= opts.MaxIssues {
			break
		}
		lang := sp.lang
		if !isSupportedProofLang(lang) {
			continue
		}

		// Mask XML entities and URLs inside this prose span so they don't trigger false spelling hits
		entityRanges := reHTMLEntity.FindAllStringIndex(sp.text, -1)
		urlRanges := reURL.FindAllStringIndex(sp.text, -1)

		overlapsMasked := func(s, e int) bool {
			for _, r := range entityRanges {
				if s < r[1] && e > r[0] {
					return true
				}
			}
			for _, r := range urlRanges {
				if s < r[1] && e > r[0] {
					return true
				}
			}
			return false
		}

		// 1. RED (Comprehensive Multi-Language Spelling) — runs FIRST so typos are NEVER silenced by smart hints!
		if opts.EnableRed {
			runSpellingRules(sp, lang, ignored, store, overlapsMasked, addIssue)
		}

		// 2. GREEN (Grammar & Agreement Rules + SI Metric Units & Prefixes)
		if opts.EnableGreen {
			runGrammarRules(sp, lang, opts, overlapsMasked, addIssue)
			runSIUnitRules(sp, lang, overlapsMasked, addIssue)
		}

		// 3. BLUE (Style, Clarity & UK/US/Regional Consistency)
		if opts.EnableBlue {
			runStyleRules(sp, lang, opts, overlapsMasked, addIssue)
		}

		// 4. YELLOW (Scripture Verse Detection + Date Ranges & UK/US Date Ambiguity Check)
		if opts.EnableYellow {
			if store != nil {
				runScriptureRules(sp, store, overlapsMasked, addIssue)
			}
			runDateRangeAndAmbiguityRules(sp, overlapsMasked, addIssue)
		}

		// 5. PURPLE (Smart / Publishing / Typography Hints)
		if opts.EnablePurple {
			runSmartRules(content, sp, lang, opts, overlapsMasked, urlRanges, addIssue)
		}
	}

	// 6. PURPLE: Auto-detect missing xml:lang on <html> root & untagged foreign inline <i>/<em> quotes
	// (runs after spelling/grammar so smart hints never displace real typos).
	if opts.EnablePurple && isMarkupExt(opts.Ext) {
		runAutoLangTagRules(content, detected, addIssue)
	}

	// Enrich RED spelling issues with cross-language suggestions ("Different language?" in proofing card)
	enrichSpellingLangSuggestions(issues, store)

	sort.Slice(issues, func(i, j int) bool {
		if issues[i].Start != issues[j].Start {
			return issues[i].Start < issues[j].Start
		}
		return issues[i].End < issues[j].End
	})

	rep := Report{
		DetectedLanguage: detected,
		Issues:           issues,
	}
	for _, it := range issues {
		switch it.Category {
		case CatSpelling:
			rep.SpellingCount++
		case CatGrammar:
			rep.GrammarCount++
		case CatStyle:
			rep.StyleCount++
		case CatSmart:
			rep.SmartCount++
		case CatScripture:
			rep.ScriptureCount++
		}
	}
	return rep
}

// --- YELLOW WAVY: Scripture Verse Detection & Offline World English Bible (WEB) Verification ---

var reScriptureRef = regexp.MustCompile(`\b((?:(?:1|2|3|I{1,3})\s+)?(?:Genesis|Gen\.?|Exodus|Exod?\.?|Leviticus|Lev\.?|Numbers|Num\.?|Deuteronomy|Deut\.?|Joshua|Josh\.?|Judges|Judg\.?|Jdg\.?|Ruth|Samuel|Sam\.?|Kings|Kgs\.?|Chronicles|Chron?\.?|Ezra|Nehemiah|Neh\.?|Esther|Esth?\.?|Job|Psalms?|Ps\.?|Psa\.?|Proverbs|Prov\.?|Ecclesiastes|Eccl(?:es)?\.?|Song\s+of\s+(?:Solomon|Songs)|Isaiah|Isa\.?|Jeremiah|Jer\.?|Lamentations|Lam\.?|Ezekiel|Ezek\.?|Daniel|Dan\.?|Hosea|Hos\.?|Joel|Amos|Obadiah|Obad\.?|Jonah|Micah|Mic\.?|Nahum|Nah\.?|Habakkuk|Hab\.?|Zephaniah|Zeph\.?|Haggai|Hag\.?|Zechariah|Zech\.?|Malachi|Mal\.?|Matthew|Matt?\.?|Mt\.?|Mark|Mk\.?|Luke|Lk\.?|John|Jn\.?|Acts|Romans|Rom\.?|Corinthians|Cor\.?|Galatians|Gal\.?|Ephesians|Eph\.?|Philippians|Phil\.?|Colossians|Col\.?|Thessalonians|Thess\.?|Timothy|Tim\.?|Titus|Philemon|Phlm\.?|Hebrews|Heb\.?|James|Jas\.?|Peter|Pet\.?|Jude|Revelation|Rev\.?|Tobit|Judith|Wisdom(?:\s+of\s+Solomon)?|Sirach|Baruch|Maccabees|Macc\.?)\s+\d{1,3}:\d{1,3}(?:\s*[-–—]\s*\d{1,3})?)\b`)

func runScriptureRules(
	sp proseSpan,
	store *db.Store,
	overlapsMasked func(int, int) bool,
	addIssue func(cat, code, lang string, bStart, bEnd int, text, msg string, sugg []string),
) {
	for _, m := range reScriptureRef.FindAllStringSubmatchIndex(sp.text, -1) {
		if len(m) < 4 || m[2] < 0 {
			continue
		}
		s0, e0 := m[2], m[3]
		if overlapsMasked(s0, e0) {
			continue
		}
		rawRef := sp.text[s0:e0]
		p, err := store.LookupWEBPassage(rawRef)
		if err != nil || p == nil {
			continue
		}
		if !p.Valid {
			addIssue(CatGrammar, "SC-INVALID", "WEB", sp.byteStart+s0, sp.byteStart+e0, rawRef,
				"Invalid Scripture citation: "+p.ErrorMsg,
				nil)
			continue
		}
		preview := p.Combined
		if len([]rune(preview)) > 260 {
			preview = string([]rune(preview)[:257]) + "…"
		}
		quoteInsert := rawRef + " (“" + p.Combined + "”)"
		if len([]rune(quoteInsert)) > 400 {
			quoteInsert = rawRef + " (“" + string([]rune(p.Combined)[:340]) + "…”)"
		}
		addIssue(CatScripture, "SC-WEB", "WEB", sp.byteStart+s0, sp.byteStart+e0, rawRef,
			"📜 "+p.Canonical+" (WEB): “"+preview+"”",
			[]string{quoteInsert})
	}
}

// --- YELLOW WAVY: Date Ranges (Hyphen vs En Dash + Year Span + Era Context) & UK/US Date Ambiguity ---

var (
	reYearRange   = regexp.MustCompile(`\b((?:1[0-9]{3}|20[0-9]{2}))\s*([-–—])\s*(\d{1,4})\b`)
	reNumericDate = regexp.MustCompile(`\b(\d{1,2})([/.-])(\d{1,2})([/.-])((?:1[0-9]{3}|20[0-9]{2}))\b`)
	monthNamesEN  = []string{"", "January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"}
)

func historicalEraLabel(yr int) string {
	switch {
	case yr < 1485:
		return "Medieval"
	case yr <= 1603:
		return "Tudor / Renaissance"
	case yr <= 1714:
		return "Stuart / Early Modern"
	case yr <= 1837:
		return "Georgian / Regency"
	case yr <= 1901:
		return "Victorian Era"
	case yr <= 1913:
		return "Edwardian Era"
	case yr <= 1918:
		return "World War I"
	case yr <= 1938:
		return "Interwar Period"
	case yr <= 1945:
		return "World War II"
	case yr <= 1991:
		return "Cold War / Post-WWII"
	case yr <= 2000:
		return "Late 20th Century"
	default:
		return "21st Century"
	}
}

func formatDateEraContext(startYr, endYr int) string {
	e1 := historicalEraLabel(startYr)
	e2 := historicalEraLabel(endYr)
	if e1 == e2 {
		return e1
	}
	return e1 + " → " + e2
}

func runDateRangeAndAmbiguityRules(
	sp proseSpan,
	overlapsMasked func(int, int) bool,
	addIssue func(cat, code, lang string, bStart, bEnd int, text, msg string, sugg []string),
) {
	// Track numeric date spans so YYYY in DD-MM-YYYY doesn't also trigger year-range rules
	dateSpans := make([][2]int, 0, 4)

	// 1. Numeric Dates (DD/MM/YYYY vs MM/DD/YYYY ambiguity detector)
	for _, m := range reNumericDate.FindAllStringSubmatchIndex(sp.text, -1) {
		s0, e0 := m[0], m[1]
		if overlapsMasked(sp.byteStart+s0, sp.byteStart+e0) {
			continue
		}
		sep1 := sp.text[m[4]:m[5]]
		sep2 := sp.text[m[8]:m[9]]
		if sep1 != sep2 {
			continue
		}
		a, errA := strconv.Atoi(sp.text[m[2]:m[3]])
		b, errB := strconv.Atoi(sp.text[m[6]:m[7]])
		yr, errY := strconv.Atoi(sp.text[m[10]:m[11]])
		if errA != nil || errB != nil || errY != nil || a < 1 || b < 1 || a > 31 || b > 31 {
			continue
		}
		raw := sp.text[s0:e0]
		dateSpans = append(dateSpans, [2]int{s0, e0})

		if a <= 12 && b <= 12 && a != b {
			ukStr := fmt.Sprintf("%d %s %d", a, monthNamesEN[b], yr)
			usStr := fmt.Sprintf("%s %d, %d", monthNamesEN[a], b, yr)
			isoUK := fmt.Sprintf("%04d-%02d-%02d", yr, b, a)
			isoUS := fmt.Sprintf("%04d-%02d-%02d", yr, a, b)
			addIssue(CatScripture, "DT-AMBIGUOUS", "date", sp.byteStart+s0, sp.byteStart+e0, raw,
				fmt.Sprintf("📅 Ambiguous UK/US numeric date (%s): could mean %s (UK DD/MM) OR %s (US MM/DD)! Spell out the month or use ISO 8601 (YYYY-MM-DD).", historicalEraLabel(yr), ukStr, usStr),
				[]string{ukStr, usStr, isoUK, isoUS})
		} else if a > 12 && a <= 31 && b <= 12 {
			ukStr := fmt.Sprintf("%d %s %d", a, monthNamesEN[b], yr)
			usStr := fmt.Sprintf("%s %d, %d", monthNamesEN[b], a, yr)
			iso := fmt.Sprintf("%04d-%02d-%02d", yr, b, a)
			addIssue(CatScripture, "DT-NUMERIC", "date", sp.byteStart+s0, sp.byteStart+e0, raw,
				fmt.Sprintf("📅 %s (UK DD/MM/YYYY · %s) — unambiguous, though spelling out the month reads cleaner in published prose.", ukStr, historicalEraLabel(yr)),
				[]string{ukStr, usStr, iso})
		} else if b > 12 && b <= 31 && a <= 12 {
			ukStr := fmt.Sprintf("%d %s %d", b, monthNamesEN[a], yr)
			usStr := fmt.Sprintf("%s %d, %d", monthNamesEN[a], b, yr)
			iso := fmt.Sprintf("%04d-%02d-%02d", yr, a, b)
			addIssue(CatScripture, "DT-NUMERIC", "date", sp.byteStart+s0, sp.byteStart+e0, raw,
				fmt.Sprintf("📅 %s (US MM/DD/YYYY · %s) — unambiguous, though spelling out the month reads cleaner in published prose.", usStr, historicalEraLabel(yr)),
				[]string{ukStr, usStr, iso})
		}
	}

	// 2. Year Ranges (e.g. 1871-1947, 1871–1947, 1939-45, 1894-5)
	for _, m := range reYearRange.FindAllStringSubmatchIndex(sp.text, -1) {
		s0, e0 := m[0], m[1]
		if overlapsMasked(sp.byteStart+s0, sp.byteStart+e0) {
			continue
		}
		// Skip if inside an ISO date (YYYY-MM-DD), ISBN, or already matched numeric date
		if s0 > 0 && (sp.text[s0-1] == '-' || sp.text[s0-1] == '/' || strings.HasSuffix(sp.text[:s0], "–")) {
			continue
		}
		if e0 < len(sp.text) && (sp.text[e0] == '-' || sp.text[e0] == '/' || strings.HasPrefix(sp.text[e0:], "–")) {
			continue
		}
		insideDate := false
		for _, ds := range dateSpans {
			if s0 < ds[1] && e0 > ds[0] {
				insideDate = true
				break
			}
		}
		if insideDate {
			continue
		}

		startStr := sp.text[m[2]:m[3]]
		dashStr := sp.text[m[4]:m[5]]
		endStr := sp.text[m[6]:m[7]]
		startYr, err1 := strconv.Atoi(startStr)
		endRaw, err2 := strconv.Atoi(endStr)
		if err1 != nil || err2 != nil {
			continue
		}

		// Expand elided end year (e.g. 1939-45 -> 1945, 1894-5 -> 1895)
		endYr := endRaw
		if len(endStr) == 1 {
			endYr = (startYr/10)*10 + endRaw
		} else if len(endStr) == 2 {
			endYr = (startYr/100)*100 + endRaw
			if endYr < startYr {
				endYr += 100
			}
		} else if len(endStr) == 3 {
			continue // Not a valid year range (e.g. 1920-108)
		}

		span := endYr - startYr
		if span <= 0 || span > 500 || endYr > 2150 {
			continue
		}

		raw := sp.text[s0:e0]
		eraCtx := formatDateEraContext(startYr, endYr)
		unit := "years"
		if span == 1 {
			unit = "year"
		}
		enDashShort := fmt.Sprintf("%s–%s", startStr, endStr)
		enDashFull := fmt.Sprintf("%d–%d", startYr, endYr)

		if dashStr != "–" {
			suggs := []string{enDashShort}
			if enDashFull != enDashShort {
				suggs = append(suggs, enDashFull)
			}
			addIssue(CatScripture, "DT-RANGE-HYPHEN", "date", sp.byteStart+s0, sp.byteStart+e0, raw,
				fmt.Sprintf("📅 %d–%d (%d %s · %s) — Use a proper typographic en dash (–) rather than a %s for date ranges.", startYr, endYr, span, unit, eraCtx, map[string]string{"-": "hyphen", "—": "em dash"}[dashStr]),
				suggs)
		} else {
			var suggs []string
			if enDashFull != raw {
				suggs = []string{enDashFull}
			}
			addIssue(CatScripture, "DT-RANGE-INFO", "date", sp.byteStart+s0, sp.byteStart+e0, raw,
				fmt.Sprintf("📅 %d–%d · Span: %d %s (%s) · Proper en dash (–) verified.", startYr, endYr, span, unit, eraCtx),
				suggs)
		}
	}
}

func isSupportedProofLang(lang string) bool {
	b := baseLangOf(lang)
	return b == "en" || b == "fr" || b == "es" || b == "it" || b == "de" || b == "pt" || b == "eo" || b == "grc" || b == "el" || b == "la" || b == "pl" || b == "cs" || b == "sk" || b == "isv" || b == "cop"
}

func isGreekRune(r rune) bool {
	return (r >= 0x0370 && r <= 0x03FF) || (r >= 0x1F00 && r <= 0x1FFF)
}

func containsGreekScript(s string) bool {
	for _, r := range s {
		if isGreekRune(r) {
			return true
		}
	}
	return false
}

// containsPolytonicGreek reports whether s uses Polytonic / Koine Greek Extended
// characters (U+1F00..U+1FFF) or combining breathing/perispomeni marks, distinguishing
// Polytonic/Koine Greek (grc) from Modern Monotonic Greek (el).
func containsPolytonicGreek(s string) bool {
	for _, r := range s {
		if r >= 0x1F00 && r <= 0x1FFF {
			return true
		}
		if r == 0x0313 || r == 0x0314 || r == 0x0342 || r == 0x0345 {
			return true
		}
	}
	return false
}

func isCopticRune(r rune) bool {
	return (r >= 0x2C80 && r <= 0x2CFF) || (r >= 0x03E2 && r <= 0x03EF)
}

func containsCopticScript(s string) bool {
	for _, r := range s {
		if isCopticRune(r) {
			return true
		}
	}
	return false
}

// High-frequency Koine NT / LXX Greek vocabulary (stored stripped of diacritics for fast lookup alongside koine_lexicon)
var koineCorePlain = func() map[string]bool {
	words := []string{
		"και", "ο", "η", "το", "του", "της", "τω", "τον", "την", "οι", "αι", "τα", "των", "τοις", "ταις", "τους", "τας",
		"εν", "εις", "εκ", "εξ", "απο", "δια", "περι", "προς", "κατα", "μετα", "υπο", "παρα", "επι", "συν", "υπερ", "αντι", "προ", "εως",
		"ου", "ουκ", "ουχ", "μη", "δε", "γαρ", "αλλα", "αλλ", "οτι", "ινα", "ει", "ως", "μεν", "ουν", "τε", "η", "εαν", "οτε", "οταν",
		"αυτος", "αυτου", "αυτω", "αυτον", "αυτη", "αυτης", "αυτην", "αυτο", "αυτοι", "αυτων", "αυτοις", "αυτους", "αυτας", "αυτα",
		"εγω", "μου", "μοι", "με", "εμου", "εμοι", "εμε", "συ", "σου", "σοι", "σε", "ημεις", "ημων", "ημιν", "ημας", "υμεις", "υμων", "υμιν", "υμας",
		"ουτος", "αυτη", "τουτο", "τουτου", "τουτω", "τουτον", "ταυτα", "τουτων", "εκεινος", "εκεινη", "εκεινο", "ος", "ης", "ω", "ον", "ην", "ων", "οις", "ους", "ας", "α",
		"τις", "τι", "τινος", "τινι", "τινα", "πας", "πασα", "παν", "παντες", "παντων", "πασιν", "παντας", "παντα", "πολυς", "πολλη", "πολυ", "μεγας", "μεγαλη", "μεγα",
		"θεος", "θεου", "θεω", "θεον", "θεε", "κυριος", "κυριου", "κυριω", "κυριον", "κυριε", "ιησους", "ιησου", "ιησουν", "χριστος", "χριστου", "χριστω", "χριστον",
		"πνευμα", "πνευματος", "πνευματι", "λογος", "λογου", "λογω", "λογον", "λογοι", "λογων", "λογους", "αγαπη", "αγαπης", "αγαπην", "πιστις", "πιστεως", "πιστιν",
		"χαρις", "χαριτος", "χαριν", "ειρηνη", "ειρηνης", "ειρηνην", "ζωη", "ζωης", "ζωην", "αληθεια", "αληθειας", "αληθειαν", "δοξα", "δοξης", "δοξαν",
		"βασιλεια", "βασιλειας", "βασιλειαν", "εκκλησια", "εκκλησιας", "εκκλησιαν", "ευαγγελιον", "ευαγγελιου", "ανθρωπος", "ανθρωπου", "ανθρωπω", "ανθρωπον", "ανθρωποι", "ανθρωπων", "ανθρωπους",
		"υιος", "υιου", "υιω", "υιον", "πατηρ", "πατρος", "πατρι", "πατερα", "μητηρ", "αδελφος", "αδελφοι", "αδελφων", "κοσμος", "κοσμου", "κοσμω", "κοσμον",
		"ουρανος", "ουρανου", "ουρανω", "ουρανον", "ουρανοις", "ουρανων", "γη", "γης", "γην", "ημερα", "ημερας", "ημεραν", "νυξ", "εργον", "εργα", "εργων",
		"νομος", "νομου", "νομον", "αμαρτια", "αμαρτιας", "αμαρτιων", "σωτηρια", "σωτηριας", "καρδια", "καρδιας", "καρδιαν", "ψυχη", "ψυχης", "ψυχην", "σωμα", "σωματος", "σαρξ", "σαρκος",
		"φως", "φωτος", "σκοτια", "αρχη", "τελος", "οδος", "οδον", "πολις", "πολιν", "οικος", "οικια", "ναος", "ιερον", "σταυρος", "αιμα", "αιματος", "υδωρ", "αρτος", "οινος",
		"ειμι", "εστιν", "εστι", "εισιν", "εισι", "ην", "ησαν", "εσται", "ειναι", "ων", "οντες", "λεγω", "λεγει", "λεγουσιν", "ειπεν", "ειπε", "ειπον", "ελεγεν",
		"ποιεω", "ποιει", "εποιησεν", "εχω", "εχει", "εχουσιν", "γινομαι", "εγενετο", "ερχομαι", "ερχεται", "ηλθεν", "οιδα", "οιδαμεν", "διδωμι", "εδωκεν",
		"ακουω", "ακουει", "ηκουσεν", "βλεπω", "ειδεν", "πιστευω", "πιστευων", "αγαπαω", "ηγαπησεν", "γραφω", "γεγραπται", "λαλεω", "γινωσκω", "θελω", "δυναμαι", "αμην",
		"αγιος", "αγιου", "αγιω", "αγιον", "αγαθος", "κακος", "καλος", "δικαιος", "πιστος", "μονος", "πρωτος", "εσχατος", "νεος", "καινος", "αιωνιος", "αιωνιον", "μεγιστος",
	}
	m := make(map[string]bool, len(words))
	for _, w := range words {
		m[w] = true
	}
	return m
}()

// High-frequency Monotonic Modern Greek vocabulary & classical/astronomical proper nouns (stored diacritic-stripped)
var monotonicGreekCorePlain = func() map[string]bool {
	words := []string{
		// Mythological, Astronomical & Literary proper nouns (incl. constellations & classics)
		"κασσιοπεια", "κασσιοπειας", "κηφευς", "κηφεας", "κηφεα", "προμηθευς", "προμηθεας", "προμηθεα",
		"ανδρομεδα", "ανδρομεδας", "περσευς", "περσεας", "ωριων", "ωριωνας", "ηρακλης", "απολλων", "απολλωνας",
		"αρτεμις", "αθηνα", "αθηνας", "ζευς", "διας", "ποσειδων", "ποσειδωνας", "αφροδιτη", "ερμης", "αρης",
		"ηφαιστος", "δημητρα", "διονυσος", "αδης", "οδυσσεας", "οδυσσεια", "ιλιαδα", "ομηρος", "σοφοκλης",
		"ευριπιδης", "αισχυλος", "αριστοφανης", "πλατων", "πλατωνας", "αριστοτελης", "σωκρατης", "ηροδοτος",
		"θουκυδιδης", "πτολεμαιος", "αρχιμηδης", "ευκλειδης", "πυθαγορας", "ιπποκρατης", "αισωπος",
		"μεγαλη", "μικρη", "αρκτος", "δρακων", "δρακοντας", "κυκνος", "λυρα", "αετος", "ταυρος", "διδυμοι",
		"καρκινος", "λεων", "παρθενος", "ζυγος", "σκορπιος", "τοξοτης", "αιγοκερως", "υδροχοος", "ιχθυες",
		"κενταυρος", "πηγασος", "υδρα", "φοινικας", "κριος",
		// Everyday & publishing Monotonic Greek (el)
		"ελλαδα", "ελλαδας", "ελληνικα", "ελληνικος", "ελληνικη", "ελληνικο", "θεσσαλονικη", "κρητη", "κυπρος",
		"βιβλιο", "βιβλια", "βιβλιου", "βιβλιοθηκη", "εκδοση", "εκδοσεις", "εκδοτης", "συγγραφεας", "ποιηση",
		"ποιημα", "ποιητης", "μυθιστορημα", "διηγημα", "δοκιμιο", "κειμενο", "σελιδα", "κεφαλαιο", "τιτλος",
		"γλωσσα", "λεξη", "λεξεις", "λεξικο", "γραμματικη", "ορθογραφια", "τυπογραφια", "μεταφραση", "μεταφραστης",
		"ιστορια", "φιλοσοφια", "επιστημη", "αστρονομια", "αστρο", "αστερι", "αστερια", "αστερισμος", "αστερισμοι",
		"γαλαξιας", "ηλιος", "σεληνη", "φεγγαρι", "πλανητης", "κομητης", "μετεωριτης", "τηλεσκοπιο",
		"μυθος", "μυθολογια", "τραγωδια", "κωμωδια", "θεατρο", "μουσικη", "τεχνη", "ζωγραφικη", "γλυπτικη", "αρχιτεκτονικη",
		"καλημερα", "καλησπερα", "καληνυχτα", "γεια", "χαιρετε", "ευχαριστω", "παρακαλω", "συγγνωμη", "ναι", "οχι",
		"ανθρωπος", "ανδρας", "αντρας", "γυναικα", "παιδι", "παιδια", "οικογενεια", "πατερας", "μητερα", "μανα",
		"αδελφος", "αδερφος", "αδελφη", "αδερφη", "φιλος", "φιλη", "σπιτι", "πολη", "χωριο", "νησι", "θαλασσα",
		"βουνο", "ποταμι", "λιμνη", "δασος", "δεντρο", "λουλουδι", "νερο", "ψωμι", "κρασι", "λαδι", "τυρι", "καφες",
		"αγαπη", "ζωη", "θανατος", "χρονος", "χρονια", "μερα", "ημερα", "νυχτα", "πρωι", "μεσημερι", "απογευμα", "βραδυ",
		"φως", "σκοταδι", "καρδια", "ψυχη", "νους", "μυαλο", "ματι", "ματια", "χερι", "χερια", "ποδι", "κεφαλι",
		"αρχαιος", "νεος", "παλιος", "μεγαλος", "μικρος", "καλος", "κακος", "ωραιος", "ομορφος", "αληθινος",
		"πρωτος", "δευτερος", "τριτος", "τελευταιος", "μονος", "ολος", "ολοι", "πολυς", "πολυ", "λιγο",
		"ειμαι", "εισαι", "ειναι", "ειμαστε", "ειστε", "εχω", "εχεις", "εχει", "εχουμε", "εχετε", "εχουν",
		"κανω", "κανει", "λεω", "λεει", "βλεπω", "βλεπει", "ακουω", "ξερω", "γνωριζω", "θελω", "μπορω", "πρεπει",
		"παω", "πηγαινω", "ερχομαι", "γραφω", "διαβαζω", "μιλαω", "μιλω", "αγαπω", "ζω", "μενουμε", "μενω",
		"δεν", "μην", "αλλα", "ομως", "γιατι", "επειδη", "οταν", "εαν", "αν", "πως", "που", "ποιος", "ποια", "ποιο",
		"με", "σε", "απο", "για", "προς", "κατα", "μετα", "πριν", "χωρις", "μεσα", "εξω", "πανω", "κατω",
		"εδω", "εκει", "τωρα", "σημερα", "χθες", "χτες", "αυριο", "παντα", "ποτε", "μαζι", "μονο", "επισης",
		"ενας", "μια", "ενα", "αυτος", "αυτη", "αυτο", "αυτοι", "αυτες", "αυτα", "εκεινος", "εκεινη", "εκεινο",
		"εγω", "εσυ", "εμεις", "εσεις", "μου", "σου", "του", "της", "μας", "σας", "τους",
	}
	m := make(map[string]bool, len(words))
	for _, w := range words {
		m[w] = true
	}
	return m
}()

// --- RED WAVY: Multi-Language Spelling Engine + Frequency-Ranked Damerau-Levenshtein Suggestions ---

func runSpellingRules(
	sp proseSpan,
	lang string,
	ignored map[string]bool,
	store *db.Store,
	overlapsMasked func(int, int) bool,
	addIssue func(cat, code, lang string, bStart, bEnd int, text, msg string, sugg []string),
) {
	base := baseLangOf(lang)
	var d *langDict
	if base != "eo" {
		d = loadDict(base)
	}

	locs := reWordToken.FindAllStringIndex(sp.text, -1)
	for _, loc := range locs {
		if overlapsMasked(loc[0], loc[1]) {
			continue
		}
		raw := sp.text[loc[0]:loc[1]]
		runes := []rune(raw)
		if len(runes) < 2 {
			continue
		}
		// Skip ALL-CAPS acronyms (EPUB, ISBN, HTML, PDF, WCAG, UK, US, NATO, LGPL, MIT, BSD)
		if isAllUpper(runes) && len(runes) <= 6 {
			continue
		}
		// Handle versioned acronyms / alphanumeric identifiers like GPLv3, AGPLv3, LGPLv3, LGPLv2, ITILv5, HTML5, IPv6, SMBv3
		if loc[1] < len(sp.text) && sp.text[loc[1]] >= '0' && sp.text[loc[1]] <= '9' {
			endNum := loc[1]
			for endNum < len(sp.text) && ((sp.text[endNum] >= '0' && sp.text[endNum] <= '9') || sp.text[endNum] == '.') {
				endNum++
			}
			fullTok := sp.text[loc[0]:endNum]
			fullLower := strings.ToLower(fullTok)
			if ignored[fullLower] || isWordValid(fullLower, base, d, store) || dictionary.IsKnownInLanguage(store, fullTok, lang) {
				continue
			}
			// Versioned acronym pattern: e.g. GPLv3, AGPLv3, LGPLv2.1, ITILv5, IPv6, TLSv1.3, HTML5, CSS3, EPUB3, MP3
			isVersionedAcronym := false
			if len(runes) >= 2 && len(runes) <= 8 {
				upperPrefix := raw
				if strings.HasSuffix(raw, "v") && len(raw) >= 3 {
					upperPrefix = raw[:len(raw)-1]
				}
				if isAllUpper([]rune(upperPrefix)) {
					isVersionedAcronym = true
				}
			}
			if isVersionedAcronym {
				continue
			}
		}
		// Skip Roman numerals (I, II, III, IV, VIII, XII, XIV, MCM)
		if isRomanNumeral(raw) {
			continue
		}
		lw := strings.ToLower(raw)
		if ignored[lw] {
			continue
		}

		// Auto-route inline Greek-script or Coptic-script tokens to their lexicons even inside Latin prose!
		wordBase := base
		wordLang := lang
		if containsCopticScript(raw) {
			wordBase = "cop"
			wordLang = "cop"
		} else if containsGreekScript(raw) {
			if containsPolytonicGreek(raw) || base == "grc" {
				wordBase = "grc"
				wordLang = "grc"
			} else {
				wordBase = "el"
				wordLang = "el"
			}
		}

		// Handle hyphenated words: valid if whole word OR every component is valid
		if strings.Contains(lw, "-") {
			if isWordValid(lw, wordBase, d, store) {
				continue
			}
			parts := strings.Split(lw, "-")
			allOK := true
			for _, p := range parts {
				if len([]rune(p)) >= 2 && !ignored[p] && !isWordValid(p, wordBase, d, store) {
					allOK = false
					break
				}
			}
			if allOK {
				continue
			}
		} else if isWordValid(lw, wordBase, d, store) {
			continue
		}

		// Skip words that appear in Studio's built-in / SQLite dictionary for THIS span's language
		// (strict language check so e.g. English words inside <span xml:lang="eo"> are not falsely excused)
		if dictionary.IsKnownInLanguage(store, raw, wordLang) {
			continue
		}

		sugg := suggestWords(raw, wordBase, d)
		addIssue(
			CatSpelling,
			"SP-001",
			wordLang,
			sp.byteStart+loc[0],
			sp.byteStart+loc[1],
			raw,
			"Possible spelling error ("+wordLang+")",
			sugg,
		)
	}
}

func isWordValid(lw, base string, d *langDict, store *db.Store) bool {
	if base == "cop" {
		if store != nil {
			if _, ok := store.LookupCopticWord(lw); ok {
				return true
			}
		}
		return false
	}
	if base == "grc" || base == "el" {
		plain := db.StripGreekDiacritics(lw)
		plainNorm := strings.ReplaceAll(plain, "ς", "σ")
		if koineCorePlain[plain] || koineCorePlain[plainNorm] || monotonicGreekCorePlain[plain] || monotonicGreekCorePlain[plainNorm] {
			return true
		}
		if store != nil {
			if _, ok := store.LookupKoineWord(lw); ok {
				return true
			}
			if _, ok := store.LookupKoineWord(plain); ok {
				return true
			}
		}
		return false
	}
	if base == "eo" {
		an := dictionary.AnalyzeEsperantoWord(lw)
		if an.Recognized && an.Confidence >= 0.7 {
			return true
		}
		if store != nil {
			if _, ok := store.LookupEsperantoVortaro(dictionary.NormalizeEsperanto(lw)); ok {
				return true
			}
		}
		return false
	}
	if d == nil || !d.loaded {
		return true
	}
	if _, ok := d.words[lw]; ok {
		return true
	}
	// Strip curly/straight apostrophe possessives or elisions per language
	normApos := strings.ReplaceAll(lw, "’", "'")
	if _, ok := d.words[normApos]; ok {
		return true
	}
	switch base {
	case "en":
		// Possessive 's / s'
		if strings.HasSuffix(normApos, "'s") {
			if _, ok := d.words[strings.TrimSuffix(normApos, "'s")]; ok {
				return true
			}
		}
		// Productive English inflections for Hunspell lemmas not in frequency list
		for _, stem := range englishInflectionStems(normApos) {
			if _, ok := d.words[stem]; ok {
				return true
			}
		}
	case "fr":
		// French elisions: l', d', qu', j', n', s', c', m', t', jusqu', lorsqu', puisqu', quelqu'
		if i := strings.IndexByte(normApos, '\''); i > 0 && i < len(normApos)-1 {
			pref := normApos[:i]
			rest := normApos[i+1:]
			if frElisions[pref] {
				if _, ok := d.words[rest]; ok {
					return true
				}
			}
		}
		for _, stem := range romanceInflectionStems(normApos) {
			if _, ok := d.words[stem]; ok {
				return true
			}
		}
	case "it":
		// Italian elisions: l', un', dell', all', nell', sull', dall', quell', quest', c', d', s'
		if i := strings.IndexByte(normApos, '\''); i > 0 && i < len(normApos)-1 {
			pref := normApos[:i]
			rest := normApos[i+1:]
			if itElisions[pref] {
				if _, ok := d.words[rest]; ok {
					return true
				}
			}
		}
	case "es":
		for _, stem := range romanceInflectionStems(normApos) {
			if _, ok := d.words[stem]; ok {
				return true
			}
		}
	case "de":
		// German regular inflections (-e, -en, -er, -es, -em, -s, -n) & 2-part compounds!
		for _, suf := range []string{"en", "er", "es", "em", "e", "s", "n"} {
			if strings.HasSuffix(normApos, suf) && len([]rune(normApos)) > len(suf)+3 {
				if _, ok := d.words[strings.TrimSuffix(normApos, suf)]; ok {
					return true
				}
			}
		}
		// Productive German compound noun split (e.g. Bücherregal = bücher + regal, Buchhandlung = buch + handlung)
		rs := []rune(normApos)
		if len(rs) >= 8 {
			for split := 3; split <= len(rs)-3; split++ {
				left := string(rs[:split])
				right := string(rs[split:])
				if _, okL := d.words[left]; okL {
					if _, okR := d.words[right]; okR {
						return true
					}
					// Fugen-s / Fugen-n / Fugen-es linking element
					if strings.HasPrefix(right, "s") && len(right) >= 4 {
						if _, okR := d.words[right[1:]]; okR {
							return true
						}
					}
					if strings.HasPrefix(right, "n") && len(right) >= 4 {
						if _, okR := d.words[right[1:]]; okR {
							return true
						}
					}
				}
			}
		}
	}
	return false
}

var (
	frElisions = map[string]bool{"l": true, "d": true, "qu": true, "j": true, "n": true, "s": true, "c": true, "m": true, "t": true, "jusqu": true, "lorsqu": true, "puisqu": true, "quelqu": true, "presqu": true, "aujourd": true}
	itElisions = map[string]bool{"l": true, "un": true, "dell": true, "all": true, "nell": true, "sull": true, "dall": true, "quell": true, "quest": true, "c": true, "d": true, "s": true, "m": true, "t": true, "n": true, "v": true, "gl": true, "sant": true, "bell": true, "buon": true}
)

func englishInflectionStems(w string) []string {
	var out []string
	n := len(w)
	if n > 4 && strings.HasSuffix(w, "ies") {
		out = append(out, w[:n-3]+"y")
	}
	if n > 4 && strings.HasSuffix(w, "ied") {
		out = append(out, w[:n-3]+"y")
	}
	if n > 4 && strings.HasSuffix(w, "es") {
		out = append(out, w[:n-2], w[:n-1])
	}
	if n > 3 && strings.HasSuffix(w, "s") {
		out = append(out, w[:n-1])
	}
	if n > 4 && strings.HasSuffix(w, "ed") {
		out = append(out, w[:n-2], w[:n-1])
		if n > 5 && w[n-3] == w[n-4] {
			out = append(out, w[:n-3])
		}
	}
	if n > 5 && strings.HasSuffix(w, "ing") {
		out = append(out, w[:n-3], w[:n-3]+"e")
		if n > 6 && w[n-4] == w[n-5] {
			out = append(out, w[:n-4])
		}
	}
	if n > 5 && strings.HasSuffix(w, "ly") {
		out = append(out, w[:n-2])
		if strings.HasSuffix(w, "ily") {
			out = append(out, w[:n-3]+"y")
		}
	}
	if n > 6 && strings.HasSuffix(w, "ness") {
		out = append(out, w[:n-4])
	}
	if n > 5 && strings.HasSuffix(w, "er") {
		out = append(out, w[:n-2], w[:n-1])
	}
	if n > 6 && strings.HasSuffix(w, "est") {
		out = append(out, w[:n-3], w[:n-2])
	}
	return out
}

func romanceInflectionStems(w string) []string {
	var out []string
	n := len(w)
	if n > 3 && strings.HasSuffix(w, "s") {
		out = append(out, w[:n-1])
	}
	if n > 4 && strings.HasSuffix(w, "es") {
		out = append(out, w[:n-2])
	}
	return out
}

var langAlphabets = map[string][]rune{
	"en": []rune("abcdefghijklmnopqrstuvwxyz"),
	"fr": []rune("abcdefghijklmnopqrstuvwxyzéèêëàâçîïôùûüœæ"),
	"es": []rune("abcdefghijklmnopqrstuvwxyzáéíóúüñ"),
	"it": []rune("abcdefghijklmnopqrstuvwxyzàèéìòóù"),
	"de": []rune("abcdefghijklmnopqrstuvwxyzäöüß"),
	"eo": []rune("abcdefghijklmnoprstuvzĉĝĥĵŝŭ"),
}

func suggestWords(raw, base string, d *langDict) []string {
	lw := strings.ToLower(strings.ReplaceAll(raw, "’", "'"))
	matchCase := func(cand string) string {
		rs := []rune(raw)
		if len(rs) > 0 && unicode.IsUpper(rs[0]) {
			cr := []rune(cand)
			if len(cr) > 0 {
				cr[0] = unicode.ToUpper(cr[0])
				return string(cr)
			}
		}
		return cand
	}

	if base == "eo" {
		// Check X-system / H-system normalized match first, then Esperanto vortaro search
		norm := dictionary.NormalizeEsperanto(lw)
		hNorm := dictionary.NormalizeEsperantoHSystem(norm)
		out := []string{}
		if hNorm != lw && dictionary.AnalyzeEsperantoWord(hNorm).Recognized {
			out = append(out, matchCase(hNorm))
		}
		rs := []rune(norm)
		alpha := langAlphabets["eo"]
		seen := map[string]bool{}
		for _, cand := range edits1(rs, alpha) {
			if seen[cand] {
				continue
			}
			seen[cand] = true
			if dictionary.AnalyzeEsperantoWord(cand).Recognized {
				out = append(out, matchCase(cand))
				if len(out) >= 5 {
					break
				}
			}
		}
		return out
	}

	if d == nil || !d.loaded {
		return nil
	}

	type scored struct {
		w    string
		dist int
		rank int
	}
	hits := map[string]scored{}
	rs := []rune(lw)
	alpha := langAlphabets[base]
	if len(alpha) == 0 {
		alpha = langAlphabets["en"]
	}

	// Distance-1 edits (instant)
	for _, cand := range edits1(rs, alpha) {
		if r, ok := d.words[cand]; ok {
			if ex, has := hits[cand]; !has || r < ex.rank {
				hits[cand] = scored{w: cand, dist: 1, rank: r}
			}
		}
	}

	// Distance-2 fallback via length-bucketed scan if fewer than 3 strong suggestions
	if len(hits) < 3 && len(rs) >= 3 && len(rs) <= 18 {
		for dl := -1; dl <= 1; dl++ {
			bucket := d.byLen[len(rs)+dl]
			for _, cand := range bucket {
				if _, has := hits[cand]; has {
					continue
				}
				if damerauLevenshteinBounded(rs, []rune(cand), 2) <= 2 {
					hits[cand] = scored{w: cand, dist: 2, rank: d.words[cand]}
					if len(hits) >= 12 {
						break
					}
				}
			}
		}
	}

	list := make([]scored, 0, len(hits))
	for _, h := range hits {
		list = append(list, h)
	}
	sort.Slice(list, func(i, j int) bool {
		if list[i].dist != list[j].dist {
			return list[i].dist < list[j].dist
		}
		return list[i].rank < list[j].rank
	})
	maxOut := 5
	if len(list) < maxOut {
		maxOut = len(list)
	}
	out := make([]string, 0, maxOut)
	for i := 0; i < maxOut; i++ {
		out = append(out, matchCase(list[i].w))
	}
	return out
}

func edits1(rs []rune, alpha []rune) []string {
	n := len(rs)
	out := make([]string, 0, n*2+len(alpha)*2)
	// Deletions
	for i := 0; i < n; i++ {
		buf := make([]rune, 0, n-1)
		buf = append(buf, rs[:i]...)
		buf = append(buf, rs[i+1:]...)
		out = append(out, string(buf))
	}
	// Adjacent transpositions (Damerau!)
	for i := 0; i < n-1; i++ {
		if rs[i] == rs[i+1] {
			continue
		}
		buf := make([]rune, n)
		copy(buf, rs)
		buf[i], buf[i+1] = buf[i+1], buf[i]
		out = append(out, string(buf))
	}
	// Replacements
	for i := 0; i < n; i++ {
		buf := make([]rune, n)
		copy(buf, rs)
		for _, ch := range alpha {
			if ch == rs[i] {
				continue
			}
			buf[i] = ch
			out = append(out, string(buf))
		}
	}
	// Insertions
	for i := 0; i <= n; i++ {
		buf := make([]rune, n+1)
		copy(buf[:i], rs[:i])
		copy(buf[i+1:], rs[i:])
		for _, ch := range alpha {
			buf[i] = ch
			out = append(out, string(buf))
		}
	}
	return out
}

func damerauLevenshteinBounded(a, b []rune, limit int) int {
	la, lb := len(a), len(b)
	diff := la - lb
	if diff < 0 {
		diff = -diff
	}
	if diff > limit {
		return limit + 1
	}
	prev2 := make([]int, lb+1)
	prev := make([]int, lb+1)
	curr := make([]int, lb+1)
	for j := 0; j <= lb; j++ {
		prev[j] = j
	}
	for i := 1; i <= la; i++ {
		curr[0] = i
		rowMin := i
		for j := 1; j <= lb; j++ {
			cost := 1
			if a[i-1] == b[j-1] {
				cost = 0
			}
			m := prev[j] + 1
			if curr[j-1]+1 < m {
				m = curr[j-1] + 1
			}
			if prev[j-1]+cost < m {
				m = prev[j-1] + cost
			}
			if i > 1 && j > 1 && a[i-1] == b[j-2] && a[i-2] == b[j-1] && prev2[j-2]+1 < m {
				m = prev2[j-2] + 1
			}
			curr[j] = m
			if m < rowMin {
				rowMin = m
			}
		}
		if rowMin > limit {
			return limit + 1
		}
		prev2, prev, curr = prev, curr, prev2
	}
	return prev[lb]
}

// --- GREEN WAVY: Multilingual Grammar & Agreement Engine ---

type patternRule struct {
	code string
	re   *regexp.Regexp
	msg  string
	sugg func(m []string) []string
}

var (
	reSpaceBeforePunct = regexp.MustCompile(`\s+([,;:.!?])`)
	reSentenceLower    = regexp.MustCompile(`([.!?]\s+)([a-zà-öø-ÿĉĝĥĵŝŭ])`)

	enGrammarRules = []patternRule{
		{
			code: "GR-EN-OF",
			re:   regexp.MustCompile(`(?i)\b(could|would|should|must|might)\s+of\b`),
			msg:  "Grammar: use 'have' rather than 'of' after modal verbs",
			sugg: func(m []string) []string { return []string{m[1] + " have"} },
		},
		{
			code: "GR-EN-ALOT",
			re:   regexp.MustCompile(`(?i)\balot\b`),
			msg:  "Grammar: 'a lot' is written as two words",
			sugg: func(m []string) []string { return []string{preserveInitCap(m[0], "a lot")} },
		},
		{
			code: "GR-EN-IRREG",
			re:   regexp.MustCompile(`(?i)\birregardless\b`),
			msg:  "Non-standard double negative — use 'regardless'",
			sugg: func(m []string) []string { return []string{preserveInitCap(m[0], "regardless")} },
		},
		{
			code: "GR-EN-SUPPOSE",
			re:   regexp.MustCompile(`(?i)\b(is|are|was|were|am)\s+suppose\s+to\b`),
			msg:  "Grammar: use past participle 'supposed to'",
			sugg: func(m []string) []string { return []string{m[1] + " supposed to"} },
		},
		{
			code: "GR-EN-INTENSIVE",
			re:   regexp.MustCompile(`(?i)\bfor all intensive purposes\b`),
			msg:  "Eggcorn: the standard phrase is 'for all intents and purposes'",
			sugg: func(m []string) []string { return []string{preserveInitCap(m[0], "for all intents and purposes")} },
		},
		{
			code: "GR-EN-REGARDS",
			re:   regexp.MustCompile(`(?i)\bin regards to\b`),
			msg:  "Grammar: use 'with regard to' or 'regarding'",
			sugg: func(m []string) []string { return []string{preserveInitCap(m[0], "with regard to"), preserveInitCap(m[0], "regarding")} },
		},
		{
			code: "GR-EN-WAS",
			re:   regexp.MustCompile(`(?i)\b(we|they|you)\s+was\b`),
			msg:  "Subject-verb agreement: plural/second-person takes 'were'",
			sugg: func(m []string) []string { return []string{m[1] + " were"} },
		},
		{
			code: "GR-EN-PRON-I",
			re:   regexp.MustCompile(`(^|\s)i(\s|['’](?:m|ve|d|ll)\b)`),
			msg:  "Capitalize the first-person pronoun 'I'",
			sugg: func(m []string) []string { return []string{m[1] + "I" + m[2]} },
		},
	}

	frGrammarRules = []patternRule{
		{
			code: "GR-FR-AU",
			re:   regexp.MustCompile(`(?i)(?:^|[^\p{L}])(à\s+le)\b`),
			msg:  "Grammaire française : contractez « à le » en « au »",
			sugg: func(m []string) []string { return []string{preserveInitCap(m[1], "au")} },
		},
		{
			code: "GR-FR-AUX",
			re:   regexp.MustCompile(`(?i)(?:^|[^\p{L}])(à\s+les)\b`),
			msg:  "Grammaire française : contractez « à les » en « aux »",
			sugg: func(m []string) []string { return []string{preserveInitCap(m[1], "aux")} },
		},
		{
			code: "GR-FR-DU",
			re:   regexp.MustCompile(`(?i)\bde\s+le\b`),
			msg:  "Grammaire française : contractez « de le » en « du »",
			sugg: func(m []string) []string { return []string{preserveInitCap(m[0], "du")} },
		},
		{
			code: "GR-FR-DES",
			re:   regexp.MustCompile(`(?i)\bde\s+les\b`),
			msg:  "Grammaire française : contractez « de les » en « des »",
			sugg: func(m []string) []string { return []string{preserveInitCap(m[0], "des")} },
		},
		{
			code: "GR-FR-ELIS",
			re:   regexp.MustCompile(`(?i)\b(le|la|je|que|de)\s+([aeiouéèêàîôœ]\p{L}+)`),
			msg:  "Élision obligatoire devant voyelle en français",
			sugg: func(m []string) []string {
				p := strings.ToLower(m[1])
				if p == "que" {
					return []string{preserveInitCap(m[1], "qu’") + m[2]}
				}
				return []string{preserveInitCap(m[1], p[:1]+"’") + m[2]}
			},
		},
	}

	esGrammarRules = []patternRule{
		{
			code: "GR-ES-AL",
			re:   regexp.MustCompile(`(?i)\ba\s+el\b`),
			msg:  "Gramática española: la contracción obligatoria de «a el» es «al»",
			sugg: func(m []string) []string { return []string{preserveInitCap(m[0], "al")} },
		},
		{
			code: "GR-ES-DEL",
			re:   regexp.MustCompile(`(?i)\bde\s+el\b`),
			msg:  "Gramática española: la contracción obligatoria de «de el» es «del»",
			sugg: func(m []string) []string { return []string{preserveInitCap(m[0], "del")} },
		},
		{
			code: "GR-ES-E",
			re:   regexp.MustCompile(`(?i)\by\s+(h?i[a-záéíóúñ]\p{L}*)`),
			msg:  "Gramática española: ante sonido /i/ (i-, hi-) use «e» en lugar de «y»",
			sugg: func(m []string) []string { return []string{preserveInitCap(m[0], "e ") + m[1]} },
		},
		{
			code: "GR-ES-U",
			re:   regexp.MustCompile(`(?i)\bo\s+(h?o\p{L}*)`),
			msg:  "Gramática española: ante sonido /o/ (o-, ho-) use «u» en lugar de «o»",
			sugg: func(m []string) []string { return []string{preserveInitCap(m[0], "u ") + m[1]} },
		},
	}

	itGrammarRules = []patternRule{
		{
			code: "GR-IT-PREP",
			re:   regexp.MustCompile(`(?i)\b(a|di|da|in|su)\s+il\b`),
			msg:  "Grammatica italiana: usare la preposizione articolata",
			sugg: func(m []string) []string {
				tbl := map[string]string{"a": "al", "di": "del", "da": "dal", "in": "nel", "su": "sul"}
				return []string{preserveInitCap(m[0], tbl[strings.ToLower(m[1])])}
			},
		},
		{
			code: "GR-IT-ELIS",
			re:   regexp.MustCompile(`(?i)\b(una|lo|la)\s+([aeiouàèéìòù]\p{L}+)`),
			msg:  "Elisione consigliata davanti a vocale in italiano",
			sugg: func(m []string) []string {
				p := strings.ToLower(m[1])
				if p == "una" {
					return []string{preserveInitCap(m[1], "un’") + m[2]}
				}
				return []string{preserveInitCap(m[1], "l’") + m[2]}
			},
		},
	}

	deGrammarRules = []patternRule{
		{
			code: "GR-DE-SEID",
			re:   regexp.MustCompile(`(?i)\bseit\s+ihr\b`),
			msg:  "Deutsche Grammatik: Verbform von 'sein' schreibt man 'seid ihr' (mit d)",
			sugg: func(m []string) []string { return []string{preserveInitCap(m[0], "seid ihr")} },
		},
		{
			code: "GR-DE-DASS",
			re:   regexp.MustCompile(`(?i)\b(glaube|denke|hoffe|weiß|weiss|meine|sage|sagte),\s+das\s+(ich|du|er|sie|es|wir|ihr)\b`),
			msg:  "Deutsche Grammatik: Konjunktion nach Komma schreibt man 'dass'",
			sugg: func(m []string) []string { return []string{m[1] + ", dass " + m[2]} },
		},
	}

	eoGrammarRules = []patternRule{
		{
			code: "GR-EO-LA",
			re:   regexp.MustCompile(`(?i)\b(laj|lan)\b`),
			msg:  "Fundamento Rule 1: the definite article 'la' is invariable (never inflected)",
			sugg: func(m []string) []string { return []string{preserveInitCap(m[0], "la")} },
		},
		{
			code: "GR-EO-DNEG",
			re:   regexp.MustCompile(`(?i)\bne\s+(\p{L}+\s+)?(neniu|nenio|neniam|nenie|neniel|nenial|neniom|nenia|nenies)(?:j?n?)?\b`),
			msg:  "Fundamento Rule 12: avoid double negation in Esperanto (drop 'ne' when using a neni- word)",
			sugg: func(m []string) []string {
				rest := strings.TrimSpace(strings.TrimPrefix(strings.TrimPrefix(m[0], "ne"), "Ne"))
				return []string{preserveInitCap(m[0], rest)}
			},
		},
	}

	reEnArticle = regexp.MustCompile(`\b([Aa]n?)\s+([A-Za-z][A-Za-z'-]*)`)
)

func runGrammarRules(
	sp proseSpan,
	lang string,
	opts Options,
	overlapsMasked func(int, int) bool,
	addIssue func(cat, code, lang string, bStart, bEnd int, text, msg string, sugg []string),
) {
	base := baseLangOf(lang)

	// 1. Universal: duplicate consecutive words (e.g. "the the", "kaj kaj", "de de")
	wLocs := reWordToken.FindAllStringIndex(sp.text, -1)
	for i := 1; i < len(wLocs); i++ {
		pLoc, cLoc := wLocs[i-1], wLocs[i]
		between := sp.text[pLoc[1]:cLoc[0]]
		if strings.Trim(between, " \t") != "" || between == "" {
			continue
		}
		prevW := sp.text[pLoc[0]:pLoc[1]]
		curW := sp.text[cLoc[0]:cLoc[1]]
		if strings.EqualFold(prevW, curW) && !overlapsMasked(pLoc[0], cLoc[1]) {
			lw := strings.ToLower(prevW)
			// Allow legitimate intentional repeats like "had had", "that that" only rarely, flag all others
			if lw != "had" {
				addIssue(CatGrammar, "GR-DUP", lang, sp.byteStart+pLoc[0], sp.byteStart+cLoc[1],
					sp.text[pLoc[0]:cLoc[1]],
					"Repeated word: '"+prevW+"'",
					[]string{prevW})
			}
		}
	}

	// 2. Universal: stray space before punctuation (except French high punctuation : ; ? ! which legitimately uses a space)
	for _, m := range reSpaceBeforePunct.FindAllStringSubmatchIndex(sp.text, -1) {
		if overlapsMasked(m[0], m[1]) {
			continue
		}
		punct := sp.text[m[2]:m[3]]
		if base == "fr" && (punct == ":" || punct == ";" || punct == "?" || punct == "!") {
			continue
		}
		addIssue(CatGrammar, "GR-PUNCT-SP", lang, sp.byteStart+m[0], sp.byteStart+m[1],
			sp.text[m[0]:m[1]],
			"Unexpected space before '"+punct+"'",
			[]string{punct})
	}

	// 3. Universal: lowercase start of sentence after . ! ? (context-aware for i.e., e.g., M.D., Ph.D., Mr., Dr., St., cf., et al., initials)
	for _, m := range reSentenceLower.FindAllStringSubmatchIndex(sp.text, -1) {
		if overlapsMasked(m[0], m[1]) {
			continue
		}
		if sp.text[m[0]] == '.' {
			prevAbbrev := trailingAbbrevBefore(sp.text, m[0])
			if isCommonAbbrev(prevAbbrev) || isDottedInitialism(prevAbbrev) {
				continue
			}
			// Single-letter middle initial or abbreviation like "p. 76" or "E. Alleyne"
			if len([]rune(prevAbbrev)) == 1 {
				continue
			}
		}
		ch := sp.text[m[4]:m[5]]
		up := strings.ToUpper(ch)
		addIssue(CatGrammar, "GR-CAP", lang, sp.byteStart+m[4], sp.byteStart+m[5],
			ch,
			"Sentence appears to begin with a lowercase letter",
			[]string{up})
	}

	// 3b. English i.e. & e.g. context awareness (catch malformed ie./eg./E.g. mid-sentence, optional UK/US comma)
	if base == "en" {
		reMalformedIeEg := regexp.MustCompile(`\b(i\.e|e\.g|ie\.|eg\.)([^.\p{L}]|$)`)
		for _, m := range reMalformedIeEg.FindAllStringSubmatchIndex(sp.text, -1) {
			if overlapsMasked(m[2], m[3]) {
				continue
			}
			tok := sp.text[m[2]:m[3]]
			low := strings.ToLower(tok)
			if low == "i.e" || low == "ie." {
				addIssue(CatGrammar, "GR-IE-EG", lang, sp.byteStart+m[2], sp.byteStart+m[3], tok,
					"Latin abbreviation 'i.e.' (id est, 'that is') requires both periods",
					[]string{"i.e."})
			} else if low == "e.g" || low == "eg." {
				addIssue(CatGrammar, "GR-IE-EG", lang, sp.byteStart+m[2], sp.byteStart+m[3], tok,
					"Latin abbreviation 'e.g.' (exempli gratia, 'for example') requires both periods",
					[]string{"e.g."})
			}
		}
		reMidCapIeEg := regexp.MustCompile(`([,;:(–—]\s+)(I\.e\.|E\.g\.)`)
		for _, m := range reMidCapIeEg.FindAllStringSubmatchIndex(sp.text, -1) {
			if overlapsMasked(m[4], m[5]) {
				continue
			}
			tok := sp.text[m[4]:m[5]]
			addIssue(CatGrammar, "GR-IE-EG-CASE", lang, sp.byteStart+m[4], sp.byteStart+m[5], tok,
				"Keep Latin abbreviation '"+strings.ToLower(tok)+"' lowercase mid-sentence or inside parentheses",
				[]string{strings.ToLower(tok)})
		}
		ieCommaMode := strings.ToLower(strings.TrimSpace(opts.IeEgComma))
		if ieCommaMode == "us" {
			reNoComma := regexp.MustCompile(`\b(i\.e\.|e\.g\.)(\s+)`)
			for _, m := range reNoComma.FindAllStringSubmatchIndex(sp.text, -1) {
				if overlapsMasked(m[2], m[3]) {
					continue
				}
				tok := sp.text[m[2]:m[3]]
				addIssue(CatStyle, "ST-IE-COMMA", lang, sp.byteStart+m[2], sp.byteStart+m[3], tok,
					"US style: place a comma after '"+tok+"' ('"+tok+",')",
					[]string{tok + ","})
			}
		} else if ieCommaMode == "uk" {
			reWithComma := regexp.MustCompile(`\b(i\.e\.|e\.g\.),`)
			for _, m := range reWithComma.FindAllStringSubmatchIndex(sp.text, -1) {
				if overlapsMasked(m[0], m[1]) {
					continue
				}
				tok := sp.text[m[2]:m[3]]
				addIssue(CatStyle, "ST-IE-COMMA", lang, sp.byteStart+m[0], sp.byteStart+m[1], sp.text[m[0]:m[1]],
					"UK style: omit trailing comma after '"+tok+"'",
					[]string{tok})
			}
		}
	}

	// 4. English a / an indefinite article check
	if base == "en" {
		for _, m := range reEnArticle.FindAllStringSubmatchIndex(sp.text, -1) {
			if overlapsMasked(m[0], m[1]) {
				continue
			}
			art := sp.text[m[2]:m[3]]
			nextW := sp.text[m[4]:m[5]]
			if isAllUpper([]rune(nextW)) {
				continue
			}
			wantAn := needsEnglishAn(nextW)
			if strings.EqualFold(art, "a") && wantAn {
				fix := preserveInitCap(art, "an") + " " + nextW
				addIssue(CatGrammar, "GR-EN-ART", lang, sp.byteStart+m[0], sp.byteStart+m[1],
					sp.text[m[0]:m[1]],
					"Use 'an' before a vowel sound ('"+nextW+"')",
					[]string{fix})
			} else if strings.EqualFold(art, "an") && !wantAn {
				fix := preserveInitCap(art, "a") + " " + nextW
				addIssue(CatGrammar, "GR-EN-ART", lang, sp.byteStart+m[0], sp.byteStart+m[1],
					sp.text[m[0]:m[1]],
					"Use 'a' before a consonant sound ('"+nextW+"')",
					[]string{fix})
			}
		}
	}

	// 5. Language-specific grammar rules
	var rules []patternRule
	switch base {
	case "en":
		rules = enGrammarRules
	case "fr":
		rules = frGrammarRules
	case "es":
		rules = esGrammarRules
	case "it":
		rules = itGrammarRules
	case "de":
		rules = deGrammarRules
	case "eo":
		rules = eoGrammarRules
	}
	for _, r := range rules {
		for _, m := range r.re.FindAllStringSubmatchIndex(sp.text, -1) {
			s0, e0 := m[0], m[1]
			// Trim leading non-letter boundary when pattern used (?:^|[^\p{L}])(...)
			if (r.code == "GR-FR-AU" || r.code == "GR-FR-AUX") && len(m) >= 4 && m[2] >= 0 {
				s0, e0 = m[2], m[3]
			}
			if overlapsMasked(s0, e0) {
				continue
			}
			subs := make([]string, len(m)/2)
			for k := 0; k < len(m); k += 2 {
				if m[k] >= 0 && m[k+1] >= 0 {
					subs[k/2] = sp.text[m[k]:m[k+1]]
				}
			}
			addIssue(CatGrammar, r.code, lang, sp.byteStart+s0, sp.byteStart+e0, sp.text[s0:e0], r.msg, r.sugg(subs))
		}
	}

	// 6. Monotonic (el) & Koine / Polytonic (grc) Greek Grammar (runs both in Greek mode AND on inline Greek words!)
	if base == "grc" || base == "el" || containsGreekScript(sp.text) {
		for _, loc := range wLocs {
			if overlapsMasked(loc[0], loc[1]) {
				continue
			}
			w := sp.text[loc[0]:loc[1]]
			if !containsGreekScript(w) {
				continue
			}
			gLang := "el"
			gLabel := "Monotonic Greek"
			if containsPolytonicGreek(w) || base == "grc" {
				gLang = "grc"
				gLabel = "Koine Greek"
			}
			rs := []rune(w)
			if len(rs) >= 2 && rs[len(rs)-1] == 'σ' {
				fixed := string(rs[:len(rs)-1]) + "ς"
				addIssue(CatGrammar, "GR-GRC-SIGMA", gLang, sp.byteStart+loc[0], sp.byteStart+loc[1], w,
					gLabel+" orthography: use final sigma (ς) at the end of a word",
					[]string{fixed})
			} else if len(rs) >= 3 && strings.ContainsRune(string(rs[:len(rs)-1]), 'ς') {
				fixed := strings.ReplaceAll(string(rs[:len(rs)-1]), "ς", "σ") + string(rs[len(rs)-1])
				addIssue(CatGrammar, "GR-GRC-SIGMA", gLang, sp.byteStart+loc[0], sp.byteStart+loc[1], w,
					gLabel+" orthography: use medial sigma (σ) inside a word (ς only at word end)",
					[]string{fixed})
			}
		}
		reKoineOu := regexp.MustCompile(`(?:^|[^\p{Greek}])((οὐ|οὐκ|οὐχ)\s+([\p{Greek}]+))`)
		for _, m := range reKoineOu.FindAllStringSubmatchIndex(sp.text, -1) {
			if len(m) < 8 || m[2] < 0 {
				continue
			}
			s0, e0 := m[2], m[3]
			if overlapsMasked(s0, e0) {
				continue
			}
			neg := sp.text[m[4]:m[5]]
			next := sp.text[m[6]:m[7]]
			nextRunes := []rune(next)
			if len(nextRunes) == 0 {
				continue
			}
			first := nextRunes[0]
			isRough := strings.ContainsRune("ἁἑἡἱὁὑὡἅἕἥἵὅὕὥἃἓἣἳὃὓὣἇἧἷὗὧἉἙἩἹὉὙὩ", first)
			isSmooth := strings.ContainsRune("ἀἐἠἰὀὐὠἄἔἤἴὄὔὤἂἒἢἲὂὒὢἆἦἶὖὦἈἘἨἸὈὐὨ", first)
			if neg == "οὐ" && isSmooth {
				addIssue(CatGrammar, "GR-GRC-OU", "grc", sp.byteStart+s0, sp.byteStart+e0, sp.text[s0:e0],
					"Koine Greek elision: 'οὐ' becomes 'οὐκ' before a smooth-breathing vowel",
					[]string{"οὐκ " + next})
			} else if (neg == "οὐ" || neg == "οὐκ") && isRough {
				addIssue(CatGrammar, "GR-GRC-OU", "grc", sp.byteStart+s0, sp.byteStart+e0, sp.text[s0:e0],
					"Koine Greek elision: use 'οὐχ' before a rough-breathing vowel",
					[]string{"οὐχ " + next})
			}
		}
	}
}

func needsEnglishAn(word string) bool {
	lw := strings.ToLower(word)
	if lw == "" {
		return false
	}
	// Silent-h words taking "an"
	for _, h := range []string{"hour", "honest", "honor", "honour", "heir", "herb"} {
		if strings.HasPrefix(lw, h) {
			return true
		}
	}
	// Vowel-spelled words with consonant /j/ or /w/ onset taking "a"
	for _, cons := range []string{"uni", "use", "usu", "eur", "one", "once", "ubi", "ufo", "ukulele", "uranium", "utopi"} {
		if strings.HasPrefix(lw, cons) {
			if lw == "unimportant" || lw == "unintended" || lw == "uninteresting" || lw == "uninvited" || strings.HasPrefix(lw, "unim") || strings.HasPrefix(lw, "unin") || strings.HasPrefix(lw, "unid") {
				return true
			}
			return false
		}
	}
	switch lw[0] {
	case 'a', 'e', 'i', 'o', 'u':
		return true
	}
	return false
}

// --- BLUE WAVY: Style, Clarity, Conciseness & UK/US Spelling Consistency ---

var (
	reDoubleSpace = regexp.MustCompile(`[^\S\r\n]{2,}`)

	enStyleRules = []patternRule{
		{code: "ST-WORDY", re: regexp.MustCompile(`(?i)\bin order to\b`), msg: "Conciseness: 'in order to' can usually be tightened to 'to'", sugg: func(m []string) []string { return []string{preserveInitCap(m[0], "to")} }},
		{code: "ST-WORDY", re: regexp.MustCompile(`(?i)\bat this point in time\b`), msg: "Conciseness: replace wordy phrase with 'now' or 'currently'", sugg: func(m []string) []string { return []string{preserveInitCap(m[0], "now"), preserveInitCap(m[0], "currently")} }},
		{code: "ST-WORDY", re: regexp.MustCompile(`(?i)\bdue to the fact that\b`), msg: "Conciseness: replace with 'because'", sugg: func(m []string) []string { return []string{preserveInitCap(m[0], "because")} }},
		{code: "ST-WORDY", re: regexp.MustCompile(`(?i)\bin the event that\b`), msg: "Conciseness: replace with 'if'", sugg: func(m []string) []string { return []string{preserveInitCap(m[0], "if")} }},
		{code: "ST-PLEON", re: regexp.MustCompile(`(?i)\bvery unique\b`), msg: "Style: 'unique' is absolute — drop 'very'", sugg: func(m []string) []string { return []string{preserveInitCap(m[0], "unique")} }},
		{code: "ST-PLEON", re: regexp.MustCompile(`(?i)\beach and every\b`), msg: "Redundancy: tighten to 'each' or 'every'", sugg: func(m []string) []string { return []string{preserveInitCap(m[0], "each"), preserveInitCap(m[0], "every")} }},
		{code: "ST-PLEON", re: regexp.MustCompile(`(?i)\bfirst and foremost\b`), msg: "Cliché / redundancy: tighten to 'first'", sugg: func(m []string) []string { return []string{preserveInitCap(m[0], "first")} }},
		{code: "ST-PLEON", re: regexp.MustCompile(`(?i)\bend result\b`), msg: "Redundancy: 'result' already implies the end", sugg: func(m []string) []string { return []string{preserveInitCap(m[0], "result")} }},
		{code: "ST-PLEON", re: regexp.MustCompile(`(?i)\bpast history\b`), msg: "Redundancy: tighten to 'history'", sugg: func(m []string) []string { return []string{preserveInitCap(m[0], "history")} }},
		{code: "ST-PLEON", re: regexp.MustCompile(`(?i)\bbasic fundamentals\b`), msg: "Redundancy: tighten to 'fundamentals'", sugg: func(m []string) []string { return []string{preserveInitCap(m[0], "fundamentals")} }},
	}

	usToGB = map[string]string{
		"color": "colour", "colors": "colours", "colored": "coloured", "colorful": "colourful",
		"honor": "honour", "honors": "honours", "honored": "honoured",
		"favor": "favour", "favors": "favours", "favorite": "favourite",
		"flavor": "flavour", "humor": "humour", "labor": "labour", "neighbor": "neighbour", "neighbors": "neighbours",
		"center": "centre", "centers": "centres", "theater": "theatre", "theaters": "theatres",
		"meter": "metre", "liter": "litre", "fiber": "fibre",
		"catalog": "catalogue", "dialog": "dialogue", "prolog": "prologue",
		"gray": "grey", "defense": "defence", "offense": "offence",
		"traveling": "travelling", "traveled": "travelled", "traveler": "traveller",
		"canceled": "cancelled", "canceling": "cancelling", "labeled": "labelled", "modeled": "modelled",
		"realize": "realise", "realized": "realised", "organize": "organise", "organized": "organised",
		"recognize": "recognise", "apologize": "apologise", "analyze": "analyse", "analyzed": "analysed",
		"italicize": "italicise", "jewelry": "jewellery", "plow": "plough", "skeptic": "sceptic",
	}
	gbToUS = map[string]string{}
)

func init() {
	for us, gb := range usToGB {
		gbToUS[gb] = us
	}
}

func runStyleRules(
	sp proseSpan,
	lang string,
	opts Options,
	overlapsMasked func(int, int) bool,
	addIssue func(cat, code, lang string, bStart, bEnd int, text, msg string, sugg []string),
) {
	// 1. Double spaces inside prose (ignoring leading line indentation)
	for _, loc := range reDoubleSpace.FindAllStringIndex(sp.text, -1) {
		if overlapsMasked(loc[0], loc[1]) {
			continue
		}
		// Skip leading indentation right after a newline or start of span
		if loc[0] == 0 || sp.text[loc[0]-1] == '\n' || sp.text[loc[0]-1] == '\r' {
			continue
		}
		if loc[1] >= len(sp.text) || sp.text[loc[1]] == '\n' || sp.text[loc[1]] == '\r' {
			continue
		}
		addIssue(CatStyle, "ST-SPACE", lang, sp.byteStart+loc[0], sp.byteStart+loc[1],
			sp.text[loc[0]:loc[1]],
			"Multiple consecutive spaces in prose",
			[]string{" "})
	}

	// 2. English style & UK/US spelling consistency
	if baseLangOf(lang) == "en" {
		for _, r := range enStyleRules {
			for _, m := range r.re.FindAllStringSubmatchIndex(sp.text, -1) {
				if overlapsMasked(m[0], m[1]) {
					continue
				}
				subs := make([]string, len(m)/2)
				for k := 0; k < len(m); k += 2 {
					if m[k] >= 0 && m[k+1] >= 0 {
						subs[k/2] = sp.text[m[k]:m[k+1]]
					}
				}
				addIssue(CatStyle, r.code, lang, sp.byteStart+m[0], sp.byteStart+m[1], subs[0], r.msg, r.sugg(subs))
			}
		}

		if lang == "en-GB" || lang == "en-US" {
			for _, loc := range reWordToken.FindAllStringIndex(sp.text, -1) {
				if overlapsMasked(loc[0], loc[1]) {
					continue
				}
				raw := sp.text[loc[0]:loc[1]]
				lw := strings.ToLower(raw)
				if lang == "en-GB" {
					if gb, ok := usToGB[lw]; ok {
						addIssue(CatStyle, "ST-UKUS", lang, sp.byteStart+loc[0], sp.byteStart+loc[1], raw,
							"UK/US consistency (en-GB): prefer British spelling '"+gb+"'",
							[]string{preserveInitCap(raw, gb)})
					}
				} else if lang == "en-US" {
					if us, ok := gbToUS[lw]; ok {
						addIssue(CatStyle, "ST-UKUS", lang, sp.byteStart+loc[0], sp.byteStart+loc[1], raw,
							"UK/US consistency (en-US): prefer American spelling '"+us+"'",
							[]string{preserveInitCap(raw, us)})
					}
				}
			}
		}

		// Modular Honourific Abbreviation Dots (Mr. / Mrs. / Ms. / Dr. / St. / Prof. / Rev.)
		hMode := strings.ToLower(strings.TrimSpace(opts.HonorificDots))
		if hMode == "us" {
			reNoDotTitle := regexp.MustCompile(`\b(Mr|Mrs|Ms|Dr|St|Prof|Rev)(\s+[A-Z])`)
			for _, m := range reNoDotTitle.FindAllStringSubmatchIndex(sp.text, -1) {
				if overlapsMasked(m[2], m[3]) {
					continue
				}
				tWord := sp.text[m[2]:m[3]]
				addIssue(CatStyle, "ST-TITLE-DOT", lang, sp.byteStart+m[2], sp.byteStart+m[3], tWord,
					"Modular Style (US honourific dots enabled): add abbreviation period '"+tWord+".'",
					[]string{tWord + "."})
			}
		} else if hMode == "uk" {
			reDotTitle := regexp.MustCompile(`\b(Mr|Mrs|Ms|Dr|St)\.(\s+[A-Z])`)
			for _, m := range reDotTitle.FindAllStringSubmatchIndex(sp.text, -1) {
				if overlapsMasked(m[2], m[3]+1) {
					continue
				}
				tWord := sp.text[m[2]:m[3]]
				addIssue(CatStyle, "ST-TITLE-DOT", lang, sp.byteStart+m[2], sp.byteStart+m[3]+1, tWord+".",
					"Strict UK Style (contractions omit period): prefer '"+tWord+"' without dot",
					[]string{tWord})
			}
		}

		// Modular Clock Time Separator (6:30 pm vs 6.30pm)
		tMode := strings.ToLower(strings.TrimSpace(opts.TimeFormat))
		if tMode == "us-colon" {
			reUKTime := regexp.MustCompile(`\b([01]?\d|2[0-3])\.([0-5]\d)(\s?(?:a\.m\.|p\.m\.|am|pm|AM|PM))\b`)
			for _, m := range reUKTime.FindAllStringSubmatchIndex(sp.text, -1) {
				if overlapsMasked(m[0], m[1]) {
					continue
				}
				h, min, suf := sp.text[m[2]:m[3]], sp.text[m[4]:m[5]], sp.text[m[6]:m[7]]
				addIssue(CatStyle, "ST-TIME-FMT", lang, sp.byteStart+m[0], sp.byteStart+m[1], sp.text[m[0]:m[1]],
					"Modular Style (US colon time enabled): prefer colon separator '"+h+":"+min+suf+"'",
					[]string{h + ":" + min + suf})
			}
		} else if tMode == "uk-dot" {
			reUSTime := regexp.MustCompile(`\b([01]?\d|2[0-3]):([0-5]\d)(\s?(?:a\.m\.|p\.m\.|am|pm|AM|PM))\b`)
			for _, m := range reUSTime.FindAllStringSubmatchIndex(sp.text, -1) {
				if overlapsMasked(m[0], m[1]) {
					continue
				}
				h, min, suf := sp.text[m[2]:m[3]], sp.text[m[4]:m[5]], sp.text[m[6]:m[7]]
				addIssue(CatStyle, "ST-TIME-FMT", lang, sp.byteStart+m[0], sp.byteStart+m[1], sp.text[m[0]:m[1]],
					"Strict UK Style (dot time separator): prefer '"+h+"."+min+suf+"'",
					[]string{h + "." + min + suf})
			}
		}
	}

	// 3. Spanish Castilian (es-ES) vs Latin American (es-419) Lexical Consistency
	if lang == "es-ES" || lang == "es-419" {
		esESToLatAm := map[string]string{
			"ordenador": "computadora", "ordenadores": "computadoras",
			"coche": "carro", "coches": "carros",
			"móvil": "celular", "móviles": "celulares",
			"zumo": "jugo", "zumos": "jugos",
			"bolígrafo": "pluma", "vosotros": "ustedes",
		}
		esLatAmToES := map[string]string{
			"computadora": "ordenador", "computadoras": "ordenadores",
			"carro": "coche", "carros": "coches",
			"celular": "móvil", "celulares": "móviles",
			"jugo": "zumo", "jugos": "zumos",
		}
		for _, loc := range reWordToken.FindAllStringIndex(sp.text, -1) {
			if overlapsMasked(loc[0], loc[1]) {
				continue
			}
			raw := sp.text[loc[0]:loc[1]]
			lw := strings.ToLower(raw)
			if lang == "es-419" {
				if alt, ok := esESToLatAm[lw]; ok {
					addIssue(CatStyle, "ST-ES-VAR", lang, sp.byteStart+loc[0], sp.byteStart+loc[1], raw,
						"Spanish regional consistency (es-419 Latin America): prefer '"+alt+"' over Castilian '"+raw+"'",
						[]string{preserveInitCap(raw, alt)})
				}
			} else if lang == "es-ES" {
				if alt, ok := esLatAmToES[lw]; ok {
					addIssue(CatStyle, "ST-ES-VAR", lang, sp.byteStart+loc[0], sp.byteStart+loc[1], raw,
						"Spanish regional consistency (es-ES Castilian): prefer '"+alt+"' over Latin American '"+raw+"'",
						[]string{preserveInitCap(raw, alt)})
				}
			}
		}
	}
}

// --- PURPLE WAVY: Smart / Publishing / Typographic Hints ---

var (
	reDoubleDash   = regexp.MustCompile(`(^|[^-])--([^-]|$)`)
	reTripleDot    = regexp.MustCompile(`(^|[^.])\.\.\.([^.]|$)`)
	reStraightQuot = regexp.MustCompile(`"([^"\n]{1,120})"`)
	reFrNoSpace    = regexp.MustCompile(`([\p{L}])([;?!])`)
	reEOXSystem    = regexp.MustCompile(`\b[\p{L}]*(?:cx|gx|hx|jx|sx|ux)[\p{L}]*\b`)
	reLoanwords    = regexp.MustCompile(`(?i)\b(zeitgeist|schadenfreude|savoir-faire|raison d['’]être|magnum opus|ipso facto|de facto|status quo|vice versa|alter ego|coup d['’]état|faux pas)\b`)
)

func isArchiveURL(u string) bool {
	ul := strings.ToLower(u)
	for _, host := range []string{
		"archive.org", "archive.today", "archive.is", "archive.ph",
		"archive.fo", "archive.li", "archive.md", "archive.vn",
		"perma.cc", "ghostarchive.org", "webcitation.org",
	} {
		if strings.Contains(ul, host) {
			return true
		}
	}
	return false
}

// hasNearbyArchiveMirror checks the same paragraph/list-item/line block in fullContent
// right after a URL for a paired archive.org / archive.today / archive.ph / perma.cc snapshot.
func hasNearbyArchiveMirror(fullContent string, absEnd int) bool {
	if absEnd < 0 || absEnd >= len(fullContent) {
		return false
	}
	limit := absEnd + 420
	if limit > len(fullContent) {
		limit = len(fullContent)
	}
	window := fullContent[absEnd:limit]
	// Stop at the end of the current block element or blank line so a different citation doesn't mask this one
	for _, boundary := range []string{"</p>", "</li>", "</div>", "</td>", "\n\n", "\r\n\r\n"} {
		if idx := strings.Index(strings.ToLower(window), boundary); idx >= 0 {
			window = window[:idx]
		}
	}
	for _, u := range reURL.FindAllString(window, -1) {
		if isArchiveURL(u) {
			return true
		}
	}
	return false
}

func runSmartRules(
	fullContent string,
	sp proseSpan,
	lang string,
	opts Options,
	overlapsMasked func(int, int) bool,
	urlRanges [][]int,
	addIssue func(cat, code, lang string, bStart, bEnd int, text, msg string, sugg []string),
) {
	ext := opts.Ext
	base := baseLangOf(lang)

	// 1. Modular Hyphen / En Dash (–) / Em Dash (—) Awareness
	// Default for en-GB: spaced en dashes ( – ) for stringing clauses; em dash (—) preserved for quote attributions (e.g. "—Charles Lamb") & datelines ("SMITHETT.—").
	dashMode := strings.ToLower(strings.TrimSpace(opts.DashStyle))
	if dashMode == "" || dashMode == "auto" {
		if lang == "en-GB" {
			dashMode = "uk-en-em-attribution"
		} else {
			dashMode = "us-em-closed"
		}
	}
	if dashMode != "off" {
		// Double hyphen (--)
		for _, m := range reDoubleDash.FindAllStringSubmatchIndex(sp.text, -1) {
			ds := m[0] + (m[3] - m[2])
			de := ds + 2
			if overlapsMasked(ds, de) {
				continue
			}
			if dashMode == "uk-en-em-attribution" {
				// Check if at start of line/block (attribution) -> em dash; mid-clause -> spaced en dash
				lineStart := strings.TrimSpace(sp.text[:ds]) == "" || (ds > 0 && sp.text[ds-1] == '\n')
				if lineStart {
					addIssue(CatSmart, "SM-DASH", lang, sp.byteStart+ds, sp.byteStart+de, "--",
						"Typography (quote attribution): replace double hyphen with em dash (—)",
						[]string{"—"})
				} else {
					addIssue(CatSmart, "SM-DASH", lang, sp.byteStart+ds, sp.byteStart+de, "--",
						"UK Typography (en-GB): use spaced en dash ( – ) for parenthetical clauses, or em dash (—) for attributions",
						[]string{" – ", "—"})
				}
			} else {
				addIssue(CatSmart, "SM-DASH", lang, sp.byteStart+ds, sp.byteStart+de, "--",
					"Typography: replace double hyphen with typographic em dash (—)",
					[]string{"—"})
			}
		}

		// Spaced single hyphen (" - ") used as a clause dash in prose — offer BOTH en dash ( – ) & em dash (—)!
		reSpacedHyphen := regexp.MustCompile(`(\S)( - )(\S)`)
		for _, m := range reSpacedHyphen.FindAllStringSubmatchIndex(sp.text, -1) {
			if overlapsMasked(m[4], m[5]) {
				continue
			}
			if dashMode == "uk-en-em-attribution" {
				addIssue(CatSmart, "SM-DASH-HYPHEN", lang, sp.byteStart+m[4], sp.byteStart+m[5], " - ",
					"Typography: replace spaced hyphen with spaced en dash ( – ) or em dash (—)",
					[]string{" – ", "—"})
			} else {
				addIssue(CatSmart, "SM-DASH-HYPHEN", lang, sp.byteStart+m[4], sp.byteStart+m[5], " - ",
					"Typography: replace spaced hyphen with em dash (—) or spaced en dash ( – )",
					[]string{"—", " – "})
			}
		}

		// In en-GB uk-en-em-attribution mode: gently hint when mid-clause em dash is used between words,
		// while explicitly ALLOWING em dash at line/paragraph start ("—Charles Lamb", "— G. S.") and dateline breaks ("SMITHETT.—")!
		if dashMode == "uk-en-em-attribution" {
			reMidEmDash := regexp.MustCompile(`([\p{L}])(\s?—\s?)([\p{L}])`)
			for _, m := range reMidEmDash.FindAllStringSubmatchIndex(sp.text, -1) {
				if overlapsMasked(m[4], m[5]) {
					continue
				}
				// Skip if immediately preceded by a period (newspaper dateline like "SMITHETT.—In")
				if m[4] > 0 && sp.text[m[4]-1] == '.' {
					continue
				}
				addIssue(CatSmart, "SM-DASH-ENGB", lang, sp.byteStart+m[4], sp.byteStart+m[5], sp.text[m[4]:m[5]],
					"UK House Style (en-GB): spaced en dash ( – ) is preferred for stringing clauses (reserve em dash — for quote attributions)",
					[]string{" – "})
			}
		}
	}
	for _, m := range reTripleDot.FindAllStringSubmatchIndex(sp.text, -1) {
		es := m[0] + (m[3] - m[2])
		ee := es + 3
		if overlapsMasked(es, ee) {
			continue
		}
		addIssue(CatSmart, "SM-ELLIPSIS", lang, sp.byteStart+es, sp.byteStart+ee, "...",
			"Typography: replace three periods with single ellipsis glyph (…)",
			[]string{"…"})
	}
	for _, m := range reStraightQuot.FindAllStringSubmatchIndex(sp.text, -1) {
		if overlapsMasked(m[0], m[1]) {
			continue
		}
		inner := sp.text[m[2]:m[3]]
		sugg := "“" + inner + "”"
		if base == "fr" {
			sugg = "«\u00A0" + inner + "\u00A0»"
		} else if base == "de" {
			sugg = "„" + inner + "“"
		}
		addIssue(CatSmart, "SM-QUOTES", lang, sp.byteStart+m[0], sp.byteStart+m[1], sp.text[m[0]:m[1]],
			"Typography: convert straight quotes to curly book quotation marks",
			[]string{sugg})
	}

	// Straight apostrophes (don't, it's, book's, '90s, 'Tis) & straight single quotes in prose -> curly ’ / ‘…’
	// Skip foot/inch measurements like 5'7" which are already handled by prime/measurement checks.
	reStraightSinglePair := regexp.MustCompile(`(^|[\s(\[—–])'([^'\n]{1,120})'([\s.,;:!?)\]}—–]|$)`)
	usedSingleRanges := make([][2]int, 0, 4)
	for _, m := range reStraightSinglePair.FindAllStringSubmatchIndex(sp.text, -1) {
		qStart := m[2] - 1
		if m[2] == m[3] {
			qStart = m[0]
		} else {
			qStart = m[3]
		}
		qEnd := m[5] + 1
		if qStart < 0 || qEnd > len(sp.text) || overlapsMasked(qStart, qEnd) {
			continue
		}
		inner := sp.text[m[4]:m[5]]
		usedSingleRanges = append(usedSingleRanges, [2]int{qStart, qEnd})
		addIssue(CatSmart, "SM-APOSTROPHE", lang, sp.byteStart+qStart, sp.byteStart+qEnd, sp.text[qStart:qEnd],
			"Typography: convert straight single quotes to curly single quotation marks (‘…’)",
			[]string{"‘" + inner + "’"})
	}
	for i := 0; i < len(sp.text); i++ {
		if sp.text[i] != '\'' {
			continue
		}
		if overlapsMasked(i, i+1) {
			continue
		}
		inPair := false
		for _, r := range usedSingleRanges {
			if i >= r[0] && i < r[1] {
				inPair = true
				break
			}
		}
		if inPair {
			continue
		}
		// Skip foot prime like 5'7" or 6'
		if i > 0 && sp.text[i-1] >= '0' && sp.text[i-1] <= '9' {
			continue
		}
		prevIsSpace := i == 0 || sp.text[i-1] == ' ' || sp.text[i-1] == '\t' || sp.text[i-1] == '\n' || sp.text[i-1] == '(' || sp.text[i-1] == '[' || sp.text[i-1] == '"'
		nextIsLetterOrDigit := i+1 < len(sp.text) && ((sp.text[i+1] >= 'A' && sp.text[i+1] <= 'Z') || (sp.text[i+1] >= 'a' && sp.text[i+1] <= 'z') || (sp.text[i+1] >= '0' && sp.text[i+1] <= '9'))
		suggs := []string{"’"}
		msg := "Typography: replace straight apostrophe (') with curly typographic apostrophe (’)"
		if prevIsSpace && nextIsLetterOrDigit {
			suggs = []string{"’", "‘"}
			msg = "Typography: replace straight apostrophe/quote (') with curly apostrophe (’) or opening single quote (‘)"
		}
		addIssue(CatSmart, "SM-APOSTROPHE", lang, sp.byteStart+i, sp.byteStart+i+1, "'", msg, suggs)
	}

	// 2. French typographic non-breaking space before ; ? !
	if base == "fr" {
		for _, m := range reFrNoSpace.FindAllStringSubmatchIndex(sp.text, -1) {
			if overlapsMasked(m[0], m[1]) {
				continue
			}
			ch := sp.text[m[2]:m[3]]
			pu := sp.text[m[4]:m[5]]
			addIssue(CatSmart, "SM-FR-SPACE", lang, sp.byteStart+m[0], sp.byteStart+m[1], sp.text[m[0]:m[1]],
				"Typographie française : espace insécable recommandée avant « "+pu+" »",
				[]string{ch + "\u00A0" + pu, ch + "&#160;" + pu})
		}
	}

	// 3. Esperanto X-system ASCII digraphs -> true Unicode ĉapelo/hoko
	if base == "eo" {
		for _, loc := range reEOXSystem.FindAllStringIndex(sp.text, -1) {
			if overlapsMasked(loc[0], loc[1]) {
				continue
			}
			raw := sp.text[loc[0]:loc[1]]
			uni := dictionary.NormalizeEsperanto(raw)
			if uni != strings.ToLower(raw) {
				addIssue(CatSmart, "SM-EO-UNI", lang, sp.byteStart+loc[0], sp.byteStart+loc[1], raw,
					"Esperanto Unicode: convert X-system ASCII to true ĉapelo/hoko letters",
					[]string{preserveInitCap(raw, uni)})
			}
		}
	}

	// 4. Foreign loanwords in English XHTML -> suggest semantic <em> wrap
	if base == "en" && isMarkupExt(ext) {
		for _, loc := range reLoanwords.FindAllStringIndex(sp.text, -1) {
			if overlapsMasked(loc[0], loc[1]) {
				continue
			}
			raw := sp.text[loc[0]:loc[1]]
			addIssue(CatSmart, "SM-LOAN", lang, sp.byteStart+loc[0], sp.byteStart+loc[1], raw,
				"Editorial hint: foreign/Latin loanword — consider italicizing with <em>",
				[]string{"<em>" + raw + "</em>"})
		}
	}

	// 5. External URLs: check BOTH whether wrapped in <a href> AND whether paired with an archive mirror in the same block!
	for _, loc := range urlRanges {
		u := sp.text[loc[0]:loc[1]]
		if isArchiveURL(u) {
			continue
		}
		if !isMarkupExt(ext) {
			continue
		}
		absStart := sp.byteStart + loc[0]
		absEnd := sp.byteStart + loc[1]
		hasArchive := hasNearbyArchiveMirror(fullContent, absEnd)
		if sp.inAnchor {
			// Already inside <a href="...">: completely clean if paired with an archive mirror!
			if hasArchive {
				continue
			}
			addIssue(CatSmart, "SM-URL-ARCHIVE", lang, absStart, absEnd, u,
				"Link-rot hint: external link has no paired archive.org / archive.today / archive.ph snapshot",
				nil)
		} else {
			if hasArchive {
				addIssue(CatSmart, "SM-URL", lang, absStart, absEnd, u,
					"Publishing hint: bare URL in prose — wrap in <a href=\"...\">",
					[]string{`<a href="` + u + `">` + u + `</a>`})
			} else {
				addIssue(CatSmart, "SM-URL", lang, absStart, absEnd, u,
					"Publishing hint: bare URL in prose — wrap in <a> & pair with archive.org / archive.ph snapshot",
					[]string{`<a href="` + u + `">` + u + `</a>`})
			}
		}
	}

	// 6. Koine / Polytonic Greek Smart Hint: NFD decomposed combining marks (can scatter on older Kindle/ADE!)
	if containsGreekScript(sp.text) {
		for _, loc := range reWordToken.FindAllStringIndex(sp.text, -1) {
			if overlapsMasked(loc[0], loc[1]) {
				continue
			}
			w := sp.text[loc[0]:loc[1]]
			if !containsGreekScript(w) {
				continue
			}
			for _, r := range w {
				if r >= 0x0300 && r <= 0x036F {
					addIssue(CatSmart, "SM-GRC-NFC", "grc", sp.byteStart+loc[0], sp.byteStart+loc[1], w,
						"Polytonic Greek Unicode hint: decomposed combining diacritic detected — prefer precomposed NFC (U+1F00–U+1FFF) for Kindle/ADE compatibility",
						nil)
					break
				}
			}
		}
	}

	// 7. MS Word-style Purple Smart Tag for Street Addresses (opens directly in Right-Panel Map Viewer!)
	reStreetAddr := regexp.MustCompile(`\b(?:\d{1,5}[A-Za-z]?,?\s+[A-Z][\p{L}'’.-]+(?:\s+[A-Z][\p{L}'’.-]+){0,3}\s+(?:Street|St\.|Road|Rd\.|Avenue|Ave\.|Close|Lane|Ln\.|Drive|Dr\.|Crescent|Place|Pl\.|Square|Sq\.|Boulevard|Blvd\.|Terrace|Way|Court|Ct\.|Gardens|Grove|Walk|Row|Hill|Park|Parade|Mews|Rise|Circus|Highway|Hwy\.|street|road|avenue|close|lane|crescent)|(?:Via|Viale|Piazza|Corso|Rue|Avenue|Boulevard|Calle|Rua|Avenida|Straße|Strasse|Platz)\s+[A-Z][\p{L}'’.-]+(?:\s+[A-Z][\p{L}'’.-]+){0,2}(?:\s+\d{1,5})?)\b(?:,\s*[A-Z][\p{L}'’.-]+(?:\s+[A-Z][\p{L}'’.-]+){0,2}){0,2}`)
	for _, loc := range reStreetAddr.FindAllStringIndex(sp.text, -1) {
		if overlapsMasked(loc[0], loc[1]) {
			continue
		}
		addr := strings.TrimSpace(sp.text[loc[0]:loc[1]])
		if len(addr) < 6 {
			continue
		}
		addIssue(CatSmart, "SM-ADDRESS", lang, sp.byteStart+loc[0], sp.byteStart+loc[1], addr,
			"Address detected (MS Word Smart Tag) — right-click to locate in Map Viewer",
			nil)
	}
}

// --- Auto-Detection of Missing xml:lang on <html> Root & Foreign Inline <i>/<em> Phrases ---

var (
	reOpenHTMLTag   = regexp.MustCompile(`(?i)<html\b[^>]*>`)
	reInlineEmTag   = regexp.MustCompile(`(?is)<(i|em)(\s[^>]*)?>([^<]{5,360})</(?:i|em)>`)
	foreignHintStop = map[string]string{
		// Italian
		"giorno": "it", "passai": "it", "vicino": "it", "stradale": "it", "subito": "it", "strada": "it",
		"ritrovai": "it", "silenzio": "it", "fuori": "it", "fiorito": "it", "cuore": "it", "finalmente": "it",
		"ricerca": "it", "finita": "it", "mamma": "it", "disertore": "it", "rimedio": "it", "notte": "it",
		"della": "it", "delle": "it", "degli": "it", "nella": "it", "anche": "it", "questo": "it", "questa": "it", "sono": "it",
		// French
		"bonjour": "fr", "avec": "fr", "dans": "fr", "pour": "fr", "cette": "fr", "sont": "fr", "être": "fr",
		"toujours": "fr", "mais": "fr", "nous": "fr", "vous": "fr", "très": "fr", "cœur": "fr", "cheval": "fr",
		// German
		"satzspiegel": "de", "spiegelverkehrt": "de", "spiegelstrich": "de", "spiegelbild": "de", "spiegelschrift": "de",
		"spiegelwände": "de", "nicht": "de", "und": "de", "eine": "de", "auch": "de", "sich": "de", "über": "de", "oder": "de",
		// Spanish
		"también": "es", "corazón": "es", "pero": "es", "entre": "es", "sobre": "es", "porque": "es", "nosotros": "es",
		// Portuguese
		"não": "pt", "coração": "pt", "também": "pt", "você": "pt", "muito": "pt", "saudade": "pt", "pelo": "pt", "pela": "pt", "são": "pt",
		// Esperanto
		"kaj": "eo", "estas": "eo", "estis": "eo", "esperantisto": "eo", "alegorioj": "eo", "kastelo": "eo",
		"heredaĵo": "eo", "verkistino": "eo", "malaperinta": "eo", "ĉiurilate": "eo", "internacia": "eo", "stilo": "eo",
	}
	enCommonSet = map[string]bool{
		"the": true, "and": true, "of": true, "to": true, "in": true, "is": true, "was": true, "for": true,
		"that": true, "with": true, "from": true, "this": true, "were": true, "have": true, "their": true,
	}
)

func runAutoLangTagRules(
	content string,
	detectedDocLang string,
	addIssue func(cat, code, lang string, bStart, bEnd int, text, msg string, sugg []string),
) {
	// 1. Flag <html> root missing xml:lang / lang with a one-click auto-detected suggestion!
	if loc := reOpenHTMLTag.FindStringIndex(content); loc != nil {
		htmlTag := content[loc[0]:loc[1]]
		if !reXMLLangAttr.MatchString(htmlTag) {
			langCode := detectedDocLang
			if langCode == "" || langCode == "auto" {
				langCode = "en-GB"
			}
			fixedTag := strings.TrimSuffix(htmlTag, ">") + ` xml:lang="` + langCode + `" lang="` + langCode + `">`
			addIssue(CatSmart, "SM-LANG-ROOT", langCode, loc[0], loc[1], htmlTag,
				"EPUB 3 Accessibility: <html> is missing xml:lang/lang — auto-detected "+langCode,
				[]string{fixedTag})
		}
	}

	// 2. Auto-detect untagged foreign inline <i>...</i> / <em>...</em> phrases and offer 1-click xml:lang="..."!
	docBase := baseLangOf(detectedDocLang)
	for _, m := range reInlineEmTag.FindAllStringSubmatchIndex(content, -1) {
		if len(m) < 8 {
			continue
		}
		fullTag := content[m[0]:m[1]]
		tagName := content[m[2]:m[3]]
		attrStr := ""
		if m[4] >= 0 && m[5] >= 0 {
			attrStr = content[m[4]:m[5]]
		}
		if reXMLLangAttr.MatchString(attrStr) {
			continue
		}
		// Skip if an immediate parent <span xml:lang="..."> already wraps this <i>/<em>
		preStart := m[0] - 80
		if preStart < 0 {
			preStart = 0
		}
		preWin := content[preStart:m[0]]
		if strings.Contains(strings.ToLower(preWin), "<span") && reXMLLangAttr.MatchString(preWin) && !strings.Contains(preWin, "</span>") {
			continue
		}
		inner := content[m[6]:m[7]]
		words := reWordToken.FindAllString(inner, -1)
		if len(words) == 0 {
			continue
		}
		scores := map[string]int{}
		enHits := 0
		for _, w := range words {
			lw := strings.ToLower(w)
			if enCommonSet[lw] {
				enHits++
			}
			if fl, ok := foreignHintStop[lw]; ok && fl != docBase {
				scores[fl]++
			}
		}
		bestLang := ""
		bestScore := 0
		for fl, sc := range scores {
			if sc > bestScore {
				bestScore = sc
				bestLang = fl
			}
		}
		// Require strong signal: >=2 foreign hits (or 1 unambiguous compound like "Satzspiegel"/"spiegelverkehrt" in a 1-2 word span) and more foreign than English
		minNeeded := 2
		if len(words) <= 2 && bestLang == "de" && strings.Contains(strings.ToLower(inner), "spiegel") {
			minNeeded = 1
		}
		if bestLang != "" && bestScore >= minNeeded && bestScore > enHits {
			langNames := map[string]string{"it": "Italian", "fr": "French", "de": "German", "es": "Spanish", "pt": "Portuguese", "eo": "Esperanto"}
			openPrefix := "<" + tagName + attrStr
			fixed := openPrefix + ` xml:lang="` + bestLang + `">` + inner + "</" + tagName + ">"
			addIssue(CatSmart, "SM-LANG-INLINE", bestLang, m[0], m[1], fullTag,
				"Auto-detected "+langNames[bestLang]+" phrase — add xml:lang=\""+bestLang+"\" for dictionary, proofing & screen-reader inheritance",
				[]string{fixed})
		}
	}
}

var titleCaseMinorWords = map[string]bool{
	"a": true, "an": true, "the": true, "and": true, "but": true, "for": true,
	"nor": true, "or": true, "so": true, "yet": true, "of": true, "in": true,
	"on": true, "at": true, "to": true, "by": true, "from": true, "as": true,
	"into": true, "per": true, "via": true, "with": true, "over": true,
}

// runItalicTitleCaseRule checks English italicized book/play/newspaper titles (<i>...</i> / <em>...</em>)
// for editorial Title Case consistency (minor words lowercase mid-title; major words capitalised).
func runItalicTitleCaseRule(
	content string,
	lang string,
	addIssue func(cat, code, lang string, bStart, bEnd int, text, msg string, sugg []string),
) {
	for _, m := range reInlineEmTag.FindAllStringSubmatchIndex(content, -1) {
		if len(m) < 8 {
			continue
		}
		attrStr := ""
		if m[4] >= 0 && m[5] >= 0 {
			attrStr = content[m[4]:m[5]]
		}
		// Skip foreign-tagged italic spans
		if reXMLLangAttr.MatchString(attrStr) {
			continue
		}
		preStart := m[0] - 80
		if preStart < 0 {
			preStart = 0
		}
		preWin := content[preStart:m[0]]
		if strings.Contains(strings.ToLower(preWin), "<span") && reXMLLangAttr.MatchString(preWin) && !strings.Contains(preWin, "</span>") {
			continue
		}

		inner := content[m[6]:m[7]]
		trimmed := strings.TrimSpace(inner)
		// Skip full sentences or quotes ending in sentence punctuation
		if trimmed == "" || strings.HasSuffix(trimmed, ".") || strings.HasSuffix(trimmed, "!") {
			continue
		}
		wordLocs := reWordToken.FindAllStringIndex(inner, -1)
		// Only inspect title-length italic spans (2..14 words)
		if len(wordLocs) < 2 || len(wordLocs) > 14 {
			continue
		}

		// Must look like an English title: first word capitalised, >=2 capitalised words (or 2-word title starting with A/An/The), and not foreign
		firstW := inner[wordLocs[0][0]:wordLocs[0][1]]
		firstRunes := []rune(firstW)
		if len(firstRunes) == 0 || !unicode.IsUpper(firstRunes[0]) {
			continue
		}
		capCount := 0
		foreignCount := 0
		for _, loc := range wordLocs {
			w := inner[loc[0]:loc[1]]
			rs := []rune(w)
			if len(rs) > 0 && unicode.IsUpper(rs[0]) {
				capCount++
			}
			if fl, ok := foreignHintStop[strings.ToLower(w)]; ok && fl != "en" {
				foreignCount++
			}
		}
		if foreignCount >= 1 {
			continue
		}
		firstLow := strings.ToLower(firstW)
		looksLikeTitle := capCount >= 2 || (len(wordLocs) >= 2 && (firstLow == "the" || firstLow == "a" || firstLow == "an"))
		if !looksLikeTitle {
			continue
		}

		// Build expected Title Case version
		var sb strings.Builder
		last := 0
		changed := false
		for i, loc := range wordLocs {
			sb.WriteString(inner[last:loc[0]])
			w := inner[loc[0]:loc[1]]
			lw := strings.ToLower(w)
			rs := []rune(w)

			// Check if word immediately follows a colon or semicolon (subtitle start)
			between := strings.TrimSpace(inner[last:loc[0]])
			afterSubtitlePunct := strings.HasSuffix(between, ":") || strings.HasSuffix(between, ";") || strings.HasSuffix(between, "—") || strings.HasSuffix(between, "–")
			isFirstOrLast := i == 0 || i == len(wordLocs)-1

			// Preserve acronyms / Roman numerals / contractions like "St" or "M.D."
			if isAllUpper(rs) || isRomanNumeral(w) {
				sb.WriteString(w)
			} else if isFirstOrLast || afterSubtitlePunct {
				if !unicode.IsUpper(rs[0]) {
					rs[0] = unicode.ToUpper(rs[0])
					sb.WriteString(string(rs))
					changed = true
				} else {
					sb.WriteString(w)
				}
			} else if titleCaseMinorWords[lw] {
				// Minor word mid-title should be lowercase (e.g. "of", "the", "and", "for")
				if unicode.IsUpper(rs[0]) {
					sb.WriteString(lw)
					changed = true
				} else {
					sb.WriteString(w)
				}
			} else {
				// Major word mid-title should be capitalised
				if !unicode.IsUpper(rs[0]) {
					rs[0] = unicode.ToUpper(rs[0])
					sb.WriteString(string(rs))
					changed = true
				} else {
					sb.WriteString(w)
				}
			}
			last = loc[1]
		}
		sb.WriteString(inner[last:])

		if changed {
			suggested := sb.String()
			addIssue(CatGrammar, "GR-TITLE-CASE", lang, m[6], m[7], inner,
				"Editorial Title Case (italics): prefer “"+suggested+"”",
				[]string{suggested})
		}
	}
}

// --- Small Helpers ---

func preserveInitCap(orig, repl string) string {
	or := []rune(orig)
	rr := []rune(repl)
	if len(or) > 0 && len(rr) > 0 && unicode.IsUpper(or[0]) {
		rr[0] = unicode.ToUpper(rr[0])
		return string(rr)
	}
	return repl
}

func isAllUpper(rs []rune) bool {
	hasLetter := false
	for _, r := range rs {
		if unicode.IsLetter(r) {
			hasLetter = true
			if !unicode.IsUpper(r) {
				return false
			}
		}
	}
	return hasLetter
}

func isRomanNumeral(s string) bool {
	if len(s) == 0 || len(s) > 7 {
		return false
	}
	for _, r := range s {
		switch r {
		case 'I', 'V', 'X', 'L', 'C', 'D', 'M':
		default:
			return false
		}
	}
	return true
}

// SnippetLangResult reports auto-detected language for a selected snippet or tagged element.
type SnippetLangResult struct {
	Code       string `json:"code"`
	Name       string `json:"name"`
	Confidence string `json:"confidence"` // high | medium | low
}

var reStripHTMLTag = regexp.MustCompile(`<[^>]+>`)

// DetectSnippetLanguage identifies the most likely BCP-47 language of a short prose snippet
// (used by the right-click context menu to wrap text or replace an existing xml:lang/lang code).
func DetectSnippetLanguage(snippet string) SnippetLangResult {
	txt := strings.TrimSpace(reStripHTMLTag.ReplaceAllString(snippet, " "))
	if txt == "" {
		return SnippetLangResult{Code: "en-GB", Name: "English (UK)", Confidence: "low"}
	}
	// 1. Distinctive non-Latin scripts first
	hasGreek := false
	hasPolytonic := false
	for _, r := range txt {
		if r >= 0x1F00 && r <= 0x1FFF || r == 0x0313 || r == 0x0314 || r == 0x0342 || r == 0x0345 {
			hasGreek = true
			hasPolytonic = true
		} else if r >= 0x0370 && r <= 0x03FF {
			hasGreek = true
		}
		if r >= 0x2C80 && r <= 0x2CFF {
			return SnippetLangResult{Code: "cop", Name: "Coptic", Confidence: "high"}
		}
		if strings.ContainsRune("ĉĝĥĵŝŭĈĜĤĴŜŬ", r) {
			return SnippetLangResult{Code: "eo", Name: "Esperanto", Confidence: "high"}
		}
		if strings.ContainsRune("ċġħżĊĠĦŻ", r) {
			return SnippetLangResult{Code: "mt", Name: "Maltese", Confidence: "high"}
		}
		if strings.ContainsRune("ãõÃÕ", r) {
			return SnippetLangResult{Code: "pt", Name: "Portuguese", Confidence: "high"}
		}
		if strings.ContainsRune("ßẞ", r) {
			return SnippetLangResult{Code: "de", Name: "German", Confidence: "high"}
		}
		if strings.ContainsRune("ñÑ¿¡", r) {
			return SnippetLangResult{Code: "es-ES", Name: "Spanish (Castilian / es-ES)", Confidence: "high"}
		}
		if strings.ContainsRune("łŁąĄęĘśŚćĆńŃźŹżŻ", r) {
			return SnippetLangResult{Code: "pl", Name: "Polish (pl / pol)", Confidence: "high"}
		}
		if strings.ContainsRune("řŘůŮ", r) {
			return SnippetLangResult{Code: "cs", Name: "Czech (cs / ces)", Confidence: "high"}
		}
		if strings.ContainsRune("ľĽĺĹŕŔôÔ", r) {
			return SnippetLangResult{Code: "sk", Name: "Slovak (sk / slk)", Confidence: "high"}
		}
		if strings.ContainsRune("ěĚ", r) {
			// ě is shared by Czech and Interslavic; score both below rather than returning immediately
			continue
		}
	}
	if hasGreek {
		if hasPolytonic {
			return SnippetLangResult{Code: "grc", Name: "Koine / Polytonic Greek", Confidence: "high"}
		}
		return SnippetLangResult{Code: "el", Name: "Monotonic Greek", Confidence: "high"}
	}

	words := reWordToken.FindAllString(txt, -1)
	scores := map[string]int{}
	add := func(l string, n int) { scores[l] += n }

	// Typographic quote clues (helpful tie-breakers when users highlight quoted text):
	// Guillemets « » / ‹ › hint French; low-high quotes „ “ / ‚ ‘ hint German.
	if strings.ContainsAny(txt, "«»‹›") {
		add("fr", 2)
	}
	if strings.ContainsAny(txt, "„‚") {
		add("de", 2)
	}

	latinHints := map[string]bool{
		"et": true, "est": true, "non": true, "sed": true, "cum": true, "pro": true, "ad": true,
		"per": true, "ex": true, "ab": true, "sine": true, "quid": true, "quod": true, "vide": true,
		"deus": true, "terra": true, "vita": true, "veritas": true, "pax": true, "amor": true, "sic": true,
	}
	ptHints := map[string]bool{
		"não": true, "são": true, "também": true, "você": true, "muito": true, "uma": true, "pelo": true,
		"pela": true, "com": true, "para": true, "livro": true, "capítulo": true, "saudade": true, "coração": true,
		"obrigado": true, "obrigada": true, "português": true, "história": true, "língua": true, "editora": true,
	}
	esESH := map[string]bool{"vosotros": true, "ordenador": true, "coche": true, "móvil": true, "zumo": true, "bolígrafo": true}
	esLatH := map[string]bool{"ustedes": true, "computadora": true, "carro": true, "celular": true, "jugo": true}
	esGen := map[string]bool{"los": true, "las": true, "pero": true, "también": true, "entre": true, "sobre": true, "porque": true, "muy": true, "donde": true, "cuando": true, "corazón": true}
	frH := map[string]bool{"les": true, "des": true, "dans": true, "pour": true, "avec": true, "une": true, "mais": true, "sont": true, "cette": true, "être": true, "nous": true, "vous": true, "très": true, "bonjour": true, "merci": true}
	itH := map[string]bool{"della": true, "delle": true, "degli": true, "nella": true, "sono": true, "anche": true, "questo": true, "questa": true, "perché": true, "giorno": true, "strada": true, "silenzio": true, "cuore": true, "rimedio": true, "notte": true, "disertore": true}
	deH := map[string]bool{"der": true, "die": true, "das": true, "und": true, "nicht": true, "ein": true, "eine": true, "ist": true, "auch": true, "mit": true, "sich": true, "über": true, "spiegel": true, "satzspiegel": true, "spiegelbild": true, "spiegelschrift": true, "spiegelverkehrt": true, "spiegelstrich": true}
	eoH := map[string]bool{"kaj": true, "estas": true, "estis": true, "estos": true, "tiu": true, "kiu": true, "sed": true, "ili": true, "esperanto": true, "vortaro": true, "libro": true, "alegorioj": true, "naturo": true, "kastelo": true, "lilio": true, "espero": true, "belga": true, "esperantisto": true, "preskribi": true}
	enH := map[string]bool{"the": true, "and": true, "that": true, "with": true, "have": true, "this": true, "from": true, "which": true, "was": true, "were": true, "about": true, "there": true, "their": true}

	for _, w := range words {
		lw := strings.ToLower(w)
		if enH[lw] {
			add("en-GB", 2)
		}
		if _, ok := usToGB[lw]; ok {
			add("en-US", 3)
		}
		if ptHints[lw] {
			add("pt", 3)
		}
		if esESH[lw] {
			add("es-ES", 4)
		}
		if esLatH[lw] {
			add("es-419", 4)
		}
		if esGen[lw] {
			add("es-ES", 2)
		}
		if frH[lw] {
			add("fr", 3)
		}
		if itH[lw] {
			add("it", 3)
		}
		if deH[lw] || strings.Contains(lw, "spiegel") {
			add("de", 3)
		}
		if eoH[lw] || strings.HasSuffix(lw, "oj") || strings.HasSuffix(lw, "ajn") {
			add("eo", 3)
		}
		if latinHints[lw] {
			add("la", 2)
		}
		if fl, ok := foreignHintStop[lw]; ok {
			add(fl, 2)
		}
		// Check embedded language dictionaries so single highlighted foreign words (e.g. "Verwandlung", "correr", "brûlée") detect cleanly!
		if len([]rune(lw)) >= 3 {
			if d := loadDict("fr"); d != nil && d.words[lw] > 0 {
				add("fr", 2)
			}
			if d := loadDict("es"); d != nil && d.words[lw] > 0 {
				add("es-ES", 2)
			}
			if d := loadDict("it"); d != nil && d.words[lw] > 0 {
				add("it", 2)
			}
			if d := loadDict("de"); d != nil && d.words[lw] > 0 {
				add("de", 2)
			}
			if d := loadDict("pt"); d != nil && d.words[lw] > 0 {
				add("pt", 2)
			}
			if d := loadDict("la"); d != nil && d.words[lw] > 0 {
				add("la", 2)
			}
			if d := loadDict("pl"); d != nil && d.words[lw] > 0 {
				add("pl", 2)
			}
			if d := loadDict("cs"); d != nil && d.words[lw] > 0 {
				add("cs", 2)
			}
			if d := loadDict("sk"); d != nil && d.words[lw] > 0 {
				add("sk", 2)
			}
			if d := loadDict("isv"); d != nil && d.words[lw] > 0 {
				add("isv", 2)
			}
			if d := loadDict("en"); d != nil && d.words[lw] > 0 {
				add("en-GB", 1)
			}
			if strings.ContainsAny(lw, "éèêëàâùûîïçœ") {
				add("fr", 1)
			}
			if strings.ContainsAny(lw, "äöü") {
				add("de", 1)
			}
		}
	}

	bestCode := "en-GB"
	bestScore := 0
	for c, sc := range scores {
		if sc > bestScore {
			bestScore = sc
			bestCode = c
		}
	}
	names := map[string]string{
		"en-GB": "English (UK)", "en-US": "English (US)",
		"pt": "Portuguese", "pt-PT": "Portuguese (EU)", "pt-BR": "Portuguese (BR)",
		"es-ES": "Spanish (Castilian)", "es-419": "Spanish (Latin America)", "es": "Spanish",
		"fr": "French", "it": "Italian", "de": "German",
		"eo": "Esperanto", "el": "Monotonic Greek", "grc": "Koine Greek", "cop": "Coptic",
		"la": "Latin", "pl": "Polish", "cs": "Czech", "sk": "Slovak", "isv": "Interslavic",
		"mt": "Maltese", "nb": "Norwegian Bokmål", "nn": "Norwegian Nynorsk",
		"cy": "Welsh", "ga": "Irish", "gd": "Scottish Gaelic",
	}
	conf := "low"
	if bestScore >= 4 {
		conf = "high"
	} else if bestScore >= 2 {
		conf = "medium"
	}
	return SnippetLangResult{Code: bestCode, Name: names[bestCode], Confidence: conf}
}

// enrichSpellingLangSuggestions checks each RED spelling issue against Studio's other language
// lexicons & script detectors so the Spelling Proofing Card can suggest switching/tagging the word
// in another language (e.g. French, Spanish, German, Italian, Portuguese, Esperanto, Monotonic/Koine Greek).
func enrichSpellingLangSuggestions(issues []Issue, store *db.Store) {
	type candLang struct {
		base string
		code string
		name string
	}
	candidates := []candLang{
		{"fr", "fr", "French"},
		{"es", "es-ES", "Spanish"},
		{"it", "it", "Italian"},
		{"de", "de", "German"},
		{"pt", "pt", "Portuguese"},
		{"eo", "eo", "Esperanto"},
		{"el", "el", "Monotonic Greek"},
		{"grc", "grc", "Koine Greek"},
		{"la", "la", "Latin"},
		{"pl", "pl", "Polish"},
		{"cs", "cs", "Czech"},
		{"sk", "sk", "Slovak"},
		{"isv", "isv", "Interslavic"},
		{"cop", "cop", "Coptic"},
		{"en", "en-GB", "English"},
	}

	for i := range issues {
		if issues[i].Category != CatSpelling {
			continue
		}
		raw := strings.TrimSpace(issues[i].Text)
		if raw == "" {
			continue
		}
		lw := strings.ToLower(raw)
		curBase := baseLangOf(issues[i].Language)

		// Helper to check a single candidate language
		var matches []LangSuggestion
		seen := map[string]bool{}
		addMatch := func(code, name string) {
			if seen[code] || len(matches) >= 3 {
				return
			}
			seen[code] = true
			matches = append(matches, LangSuggestion{Code: code, Name: name})
		}

		// 1. Distinctive diacritic/script clues first (high precision)
		if strings.ContainsAny(raw, "ĉĝĥĵŝŭĈĜĤĴŜŬ") && curBase != "eo" {
			addMatch("eo", "Esperanto")
		}
		if strings.ContainsAny(raw, "ßẞ") && curBase != "de" {
			addMatch("de", "German")
		}
		if strings.ContainsAny(raw, "ñÑ") && curBase != "es" {
			addMatch("es-ES", "Spanish")
		}
		if strings.ContainsAny(raw, "ãõÃÕ") && curBase != "pt" {
			addMatch("pt", "Portuguese")
		}
		if strings.ContainsAny(raw, "ċġħżĊĠĦŻ") {
			addMatch("mt", "Maltese")
		}
		if containsGreekScript(raw) {
			if containsPolytonicGreek(raw) && curBase != "grc" {
				addMatch("grc", "Koine Greek")
			} else if !containsPolytonicGreek(raw) && curBase != "el" {
				addMatch("el", "Monotonic Greek")
			}
		}

		// 2. Check embedded wordlists & multi-language dictionaries
		// Also handle French/Italian elision prefixes like d'eau, l'étamine, j'ai, s'il, n'étant
		elidedTail := ""
		if idxAp := strings.IndexAny(lw, "'’"); idxAp > 0 && idxAp <= 2 && idxAp+2 < len(lw) {
			elidedTail = lw[idxAp+1:]
		}
		for _, c := range candidates {
			if c.base == curBase {
				continue
			}
			// Skip Latin-script words for Greek/Coptic and vice versa
			if (c.base == "el" || c.base == "grc") && !containsGreekScript(raw) {
				continue
			}
			if c.base == "cop" && !containsCopticScript(raw) {
				continue
			}
			if (c.base != "el" && c.base != "grc" && c.base != "cop") && (containsGreekScript(raw) || containsCopticScript(raw)) {
				continue
			}
			var d *langDict
			if c.base != "eo" && c.base != "el" && c.base != "grc" && c.base != "cop" {
				d = loadDict(c.base)
			}
			matched := isWordValid(lw, c.base, d, store) || dictionary.IsKnownInLanguage(store, raw, c.code)
			if !matched && elidedTail != "" && (c.base == "fr" || c.base == "it") {
				matched = isWordValid(elidedTail, c.base, d, store)
			}
			if matched {
				addMatch(c.code, c.name)
			}
		}

		if len(matches) > 0 {
			issues[i].SuggestedLangs = matches
		}
	}
}

func trailingAbbrevBefore(s string, pos int) string {
	i := pos
	for i > 0 {
		r, sz := utf8.DecodeLastRuneInString(s[:i])
		if !unicode.IsLetter(r) && r != '.' {
			break
		}
		i -= sz
	}
	return strings.Trim(strings.ToLower(s[i:pos]), ".")
}

func isDottedInitialism(w string) bool {
	// Matches dotted abbreviations/initialisms like "i.e", "e.g", "m.d", "ph.d", "f.b.e.a", "u.s.a", "a.m", "p.m", "w.c"
	if !strings.Contains(w, ".") {
		return false
	}
	parts := strings.Split(w, ".")
	if len(parts) < 2 {
		return false
	}
	for _, p := range parts {
		if len(p) == 0 || len(p) > 3 {
			return false
		}
	}
	return true
}

func isCommonAbbrev(w string) bool {
	switch w {
	case "mr", "mrs", "ms", "dr", "prof", "st", "sr", "jr", "vs", "etc", "eg", "ie", "e.g", "i.e", "al", "cf", "ed", "eds", "ch", "vol", "vols", "no", "nos", "p", "pp", "fig", "figs", "inc", "ltd", "co", "rev", "gen", "capt", "col", "sgt", "hon", "esq", "viz", "ibid", "op", "cit", "loc", "repr", "trans", "approx", "est", "dept", "govt", "univ", "jan", "feb", "mar", "apr", "aug", "sept", "sep", "oct", "nov", "dec", "m.d", "ph.d", "f.b.e.a", "b.a", "m.a", "b.sc", "m.sc", "u.k", "u.s", "u.s.a", "a.m", "p.m", "b.c", "a.d", "w.c":
		return true
	}
	return false
}
