package dictionary

import (
	"strings"
	"unicode"

	"github.com/inferno986return/ebookbuild/internal/db"
)

type entry struct {
	pos string
	def string
}

// Built-in offline English & publishing/literary dictionary (extensible via SQLite custom_dictionary).
var builtIn = map[string]entry{
	"abstract":      {"noun", "A concise summary of the main points of a book, paper, or chapter."},
	"acknowledgement": {"noun", "A front- or back-matter section thanking contributors, editors, and supporters."},
	"allusion":      {"noun", "An indirect or passing reference to another work, event, or cultural figure."},
	"ampersand":     {"noun", "The logogram '&' representing the conjunction 'and'."},
	"ancient":       {"adjective", "Belonging to the very distant past and no longer in existence."},
	"annotation":    {"noun", "A note of explanation, critique, or revision attached to a passage of text."},
	"anthology":     {"noun", "A published collection of poems, stories, or essays by one or more authors."},
	"appendix":      {"noun", "Supplementary material placed at the end of a book."},
	"apprenticeship": {"noun", "A period of practical training under a skilled practitioner of a craft or trade."},
	"arc":           {"noun", "Advance Reader Copy — a pre-publication edition distributed for early review and proofreading."},
	"bespoke":       {"adjective", "Custom-made or tailored specifically for a particular user or purpose."},
	"bibliography":  {"noun", "A structured list of books and sources referenced or consulted in a work."},
	"blurb":         {"noun", "A short promotional description of a book used on covers, catalogs, and ONIX feeds."},
	"book":          {"noun", "A written or printed work consisting of pages bound together or packaged digitally (e.g. EPUB)."},
	"chapbook":      {"noun", "A small, typically saddle-stitched or stapled booklet of poetry, essays, or short fiction."},
	"chapter":       {"noun", "A primary numbered or titled division of a book."},
	"checksum":      {"noun", "A cryptographic digest (such as SHA-256 or MD5) used to verify file integrity or trace ARC copies."},
	"citation":      {"noun", "A reference to a source, quotation, or authority supporting a statement in the text."},
	"colophon":      {"noun", "A publisher's note—usually at the end of a book—describing typography, paper, fonts, and production details."},
	"copyright":     {"noun", "The exclusive legal right granted to a creator or publisher to reproduce, publish, and distribute a work."},
	"css":           {"noun", "Cascading Style Sheets — the styling language controlling typography, spacing, and layout in EPUBs."},
	"dedication":    {"noun", "A short front-matter inscription honouring a person or group to whom the book is offered."},
	"draft":         {"noun", "A preliminary version of a manuscript or chapter subject to editing and revision."},
	"drm":           {"noun", "Digital Rights Management — technical access controls (such as Readium LCP) applied to digital editions."},
	"dropcap":       {"noun", "A large decorative initial capital letter set at the start of a chapter or section (Motley Press span.initial)."},
	"ebook":         {"noun", "An electronic publication formatted for reading systems, most commonly as reflowable EPUB 3."},
	"edition":       {"noun", "A particular version or print/digital release of a published title."},
	"em":            {"noun", "A relative typographic unit equal to the current font size; preferred in reflowable EPUB CSS."},
	"endnote":       {"noun", "A reference note gathered at the end of a chapter or book rather than the foot of the page."},
	"epigraph":      {"noun", "A short quotation or motto placed at the beginning of a book or chapter to suggest its theme."},
	"epilogue":      {"noun", "A concluding section at the end of a literary work that comments on or wraps up the story."},
	"epub":          {"noun", "Electronic Publication — the open W3C standard ZIP-based XHTML/CSS format for e-books."},
	"errata":        {"noun", "A list of errors discovered after publication together with their corrections."},
	"folio":         {"noun", "A page number in typeset print layout, or a large sheet folded once to form two leaves."},
	"font":          {"noun", "A specific weight, width, and style of a typeface (e.g. Literata Regular, Garamontio Italic)."},
	"footnote":      {"noun", "An explanatory or citation note placed at the bottom of a page or shown as a popup in EPUB 3."},
	"foreword":      {"noun", "An introductory essay written by someone other than the book's primary author."},
	"galley":        {"noun", "An early proof of a book used for editorial review and correction before final release."},
	"glyph":         {"noun", "A specific visual representation of a character or ligature within a font."},
	"gutter":        {"noun", "The inner margin space between two facing pages along a book's spine."},
	"hardback":      {"noun", "A book bound with rigid protective boards covered in cloth, buckram, or paper."},
	"imprint":       {"noun", "A trade name or brand under which a publishing house issues a line of books."},
	"indicia":       {"noun", "The copyright, publisher, ISBN, and printing details page in a book or periodical."},
	"index":         {"noun", "An alphabetical list of subjects, names, and terms at the back of a book with page or anchor references."},
	"isbn":          {"noun", "International Standard Book Number — a unique 13-digit commercial book identifier."},
	"italic":        {"adjective", "Slanted cursive type style used for emphasis, book titles, and foreign loanwords."},
	"kerning":       {"noun", "The adjustment of horizontal spacing between individual pairs of characters."},
	"landmark":      {"noun", "A structural jump point in an EPUB (such as Cover, Table of Contents, or Start Reading / Bodymatter)."},
	"leading":       {"noun", "The vertical distance between baselines of successive lines of type (CSS line-height)."},
	"ligature":      {"noun", "Two or more letters joined into a single glyph (such as fi, fl, or æ) for visual harmony."},
	"loanword":      {"noun", "A word adopted from a foreign language; often italicised and tagged with xml:lang in book production."},
	"manifest":      {"noun", "The complete inventory of every file inside an EPUB package declared in content.opf."},
	"manuscript":    {"noun", "The author's submitted text prior to typesetting and publication."},
	"metadata":      {"noun", "Structured bibliographic data (title, author, ISBN, rights, ONIX) describing a publication."},
	"micropublisher": {"noun", "A small, independent publishing house focused on curated, high-craft editions."},
	"millenia":      {"noun", "Common spelling variant of 'millennia' — periods of one thousand years (note: standard spelling uses double 'n')."},
	"millennia":     {"noun", "Plural of millennium — periods of one thousand years."},
	"ncx":           {"noun", "Navigation Control file for XML (toc.ncx) — the EPUB 2 table of contents kept for backward compatibility."},
	"noindent":      {"noun", "A paragraph style with zero first-line indentation, used after headings, rules, or vertical margins."},
	"onix":          {"noun", "ONline Information eXchange — the international XML standard for distributing book trade metadata."},
	"opf":           {"noun", "Open Packaging Format (content.opf) — the core XML file defining EPUB metadata, manifest, and spine."},
	"orphan":        {"noun", "A single line of a paragraph left alone at the bottom of a page in typeset layout."},
	"paperback":     {"noun", "A book bound with a flexible paper or cardstock cover (default Motley Press trim: 5×8 in)."},
	"preface":       {"noun", "An introductory statement written by the author explaining the book's scope, origin, or intent."},
	"prologue":      {"noun", "An opening narrative section that sets the stage before Chapter 1."},
	"proof":         {"noun", "A test edition of a book inspected for typographical, layout, and content accuracy."},
	"proofread":     {"verb", "To carefully read typeset proofs or EPUB builds to catch spelling, punctuation, and formatting errors."},
	"proprietary":   {"adjective", "Owned exclusively by a company or individual and restricted from open inspection or reuse."},
	"publisher":     {"noun", "An organisation or person that prepares, produces, and issues books for public distribution."},
	"recto":         {"noun", "The right-hand (odd-numbered) page of an open two-page book spread."},
	"reflowable":    {"adjective", "An e-book layout whose text dynamically wraps to fit the reader's screen size and chosen font."},
	"regex":         {"noun", "Regular expression — a pattern-matching syntax (Go RE2 in Ebookbuild Studio) for bulk text find & replace."},
	"revision":      {"noun", "A corrected or updated version of text resulting from editorial review."},
	"serif":         {"noun", "A small projecting stroke finishing the ends of a letterform, as in Literata, Garamontio, and Source Serif 4."},
	"spine":         {"noun", "The ordered reading sequence of content documents in an EPUB, or the bound back edge of a print book."},
	"style":         {"noun", "The visual presentation rules (CSS) or editorial house conventions governing a publication."},
	"subheading":    {"noun", "A subordinate title dividing a chapter into smaller sections and indented in the TOC."},
	"surreal":       {"adjective", "Having the disorienting, dreamlike quality of surrealism; strange or bizarre."},
	"toc":           {"noun", "Table of Contents — the navigable hierarchy of chapters and subheadings in a book."},
	"trim":          {"noun", "The final cut physical dimensions of a printed book page (e.g. 5×8 inches)."},
	"typeset":       {"verb", "To arrange text, margins, headings, and typography into clean, readable book pages."},
	"typography":    {"noun", "The art and technique of arranging type to make written language legible, readable, and appealing."},
	"unsettling":    {"adjective", "Causing anxiety, unease, or quiet disturbance."},
	"verso":         {"noun", "The left-hand (even-numbered) page of an open two-page book spread."},
	"widow":         {"noun", "The last line of a paragraph stranded alone at the top of a new page."},
	"xhtml":         {"noun", "Extensible HyperText Markup Language — strict XML-compliant HTML required inside EPUB files."},
	// Core Editorial Abbreviations, Initialisms & Acronyms
	"i.e.":          {"abbrev", "Latin 'id est' ('that is' / 'in other words') — abbreviation introducing a clarification or restatement; never capitalised mid-sentence (UK: 'i.e.'; US: 'i.e.,')."},
	"e.g.":          {"abbrev", "Latin 'exempli gratia' ('for example') — abbreviation introducing illustrative examples; never forces capitalisation on the following word (e.g. an apple)."},
	"m.d.":          {"initialism", "Doctor of Medicine (Latin Medicinae Doctor) — pronounced letter-by-letter ('em-dee'); US/traditional style uses dots (M.D.), UK style often omits them (MD)."},
	"ph.d.":         {"initialism", "Doctor of Philosophy (Latin Philosophiae Doctor) — pronounced letter-by-letter; US style uses dots (Ph.D.), UK style commonly omits them (PhD)."},
	"f.b.e.a.":      {"initialism", "Fellow of the British Esperanto Association (Diploma of Fellowship awarded by the BEA; e.g. E. Alleyne Sinnotte, F.B.E.A.)."},
	"cf.":           {"abbrev", "Latin 'confer' ('compare' / 'consult') — scholarly abbreviation directing the reader to a contrasting or corroborating passage."},
	"et al.":        {"abbrev", "Latin 'et alii' ('and others') — scholarly abbreviation used when citing works with multiple authors; note 'et' is a complete word so it takes no full stop."},
	"ibid.":         {"abbrev", "Latin 'ibidem' ('in the same place') — footnote abbreviation referring to the immediately preceding cited source."},
	"op. cit.":      {"abbrev", "Latin 'opere citato' ('in the work cited') — scholarly footnote abbreviation pointing back to a work already cited earlier."},
	"viz.":          {"abbrev", "Latin 'videlicet' ('namely' / 'that is to say') — formal abbreviation introducing an exhaustive list."},
	"vide":          {"verb (Latin)", "Latin imperative 'see' — scholarly cross-reference directing the reader to another page or source (e.g. 'vide p. 76')."},
	"sic":           {"adv (Latin)", "Latin 'thus / so' — inserted in brackets [sic] to confirm that an unusual spelling or error appeared verbatim in the quoted original."},
	"etc.":          {"abbrev", "Latin 'et cetera' ('and the rest' / 'and so forth') — standard modern abbreviation (archaic/18th–19th c. form: '&c.', written '&amp;c.' in XHTML/EPUB)."},
	"&c.":           {"abbrev", "Archaic / traditional form of 'etc.' (Latin 'et cetera', literally 'and the rest'), where the ampersand '&' represents the Latin ligature 'et'; common in 18th- and 19th-century literature (write '&amp;c.' in XHTML/EPUB)."},
	"&amp;c.":       {"abbrev", "XHTML-escaped archaic form of 'etc.' ('&c.' = Latin 'et cetera', 'and the rest'), where '&' stands for Latin 'et'."},
	"pp.":           {"abbrev", "Pages (plural abbreviation of 'p.' for page; e.g. '194 pp.' or 'pp. 12–18')."},
}

// Lookup searches SQLite custom dictionary, Koine/Coptic SQLite lexicons, built-in offline dictionaries,
// inflection stems, and the predictive Esperanto Vortaro.
func Lookup(store *db.Store, rawWord string) (db.DictionaryEntry, bool) {
	return LookupForProjectInLang(store, "", rawWord, "")
}

// LookupForProject behaves like Lookup but also checks the active EPUB project's scoped
// project_dictionary SQLite table first so book-specific proper nouns and terms resolve cleanly.
func LookupForProject(store *db.Store, projectPath, rawWord string) (db.DictionaryEntry, bool) {
	return LookupForProjectInLang(store, projectPath, rawWord, "")
}

// normalizeDictLang normalizes a BCP-47 / xml:lang attribute (e.g. "eo", "en-GB", "grc-Grek", "cop")
// into the canonical dictionary routing key.
func normalizeDictLang(lang string) string {
	c := strings.ToLower(strings.TrimSpace(lang))
	c = strings.ReplaceAll(c, "_", "-")
	switch {
	case c == "" || c == "auto":
		return ""
	case strings.HasPrefix(c, "en-gb"):
		return "en-gb"
	case strings.HasPrefix(c, "en-us"):
		return "en-us"
	case strings.HasPrefix(c, "en"):
		return "en"
	case strings.HasPrefix(c, "eo"):
		return "eo"
	case strings.HasPrefix(c, "grc"):
		return "grc"
	case strings.HasPrefix(c, "el"):
		return "el"
	case strings.HasPrefix(c, "cop"):
		return "cop"
	case strings.HasPrefix(c, "fr"):
		return "fr"
	case strings.HasPrefix(c, "de"):
		return "de"
	case strings.HasPrefix(c, "es"):
		return "es"
	case strings.HasPrefix(c, "it"):
		return "it"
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
	case strings.HasPrefix(c, "pt"):
		return "pt"
	default:
		if idx := strings.IndexByte(c, '-'); idx > 0 {
			return c[:idx]
		}
		return c
	}
}

func formatMultiLangEntry(e MultiLangEntry) db.DictionaryEntry {
	def := e.Definition
	if e.Variant != "" {
		def += " [" + e.Variant + "]"
	}
	ul := e.UnuaLibro
	if !ul && e.Language == "eo" {
		ul = IsUnuaLibroWord(e.Word) || AnalyzeEsperantoWord(e.Word).UnuaLibro
	}
	return db.DictionaryEntry{
		Word:         e.Word,
		PartOfSpeech: e.PartOfSpeech,
		Definition:   def,
		Source:       "built-in (" + e.Language + ")",
		UnuaLibro:    ul,
	}
}

func lookupEsperanto(store *db.Store, rawWord, cleaned string, minConf float64) (db.DictionaryEntry, bool) {
	if m := multiLangByLangWord["eo"]; m != nil {
		if e, ok := m[cleaned]; ok {
			return formatMultiLangEntry(e), true
		}
	}
	if eo := AnalyzeEsperantoWord(rawWord); eo.Recognized && eo.Confidence >= minConf {
		def := eo.Predicted
		if eo.Breakdown != "" && eo.Breakdown != eo.Normalized {
			def += " [" + eo.Breakdown + "]"
		}
		src := "built-in (eo)"
		if eo.Mode == "agglutinated" || eo.Mode == "affixed" {
			src = "built-in (eo predictive)"
		} else if eo.Category == "phrase" || eo.Category == "modern" {
			src = "built-in (eo modern)"
		}
		return db.DictionaryEntry{
			Word:              eo.Normalized,
			PartOfSpeech:      eo.PartOfSpeech,
			Definition:        def,
			Source:            src,
			UnuaLibro:         eo.UnuaLibro,
			UniversalaVortaro: eo.UniversalaVortaro,
			Category:          eo.Category,
		}, true
	}
	if store != nil {
		if ev, ok := store.LookupEsperantoVortaro(NormalizeEsperanto(rawWord)); ok {
			return db.DictionaryEntry{
				Word:              ev.Headword,
				PartOfSpeech:      ev.PartOfSpeech,
				Definition:        ev.Definition,
				Source:            "esperanto_vortaro (sqlite)",
				UnuaLibro:         ev.UnuaLibro,
				UniversalaVortaro: ev.UniversalaVortaro,
				Category:          ev.Category,
			}, true
		}
	}
	for _, c := range esperantoStemCandidates(cleaned) {
		if m := multiLangByLangWord["eo"]; m != nil {
			if e, ok := m[c]; ok {
				return formatMultiLangEntry(e), true
			}
		}
		if store != nil {
			if ev, ok := store.LookupEsperantoVortaro(NormalizeEsperanto(c)); ok {
				return db.DictionaryEntry{
					Word:              ev.Headword,
					PartOfSpeech:      ev.PartOfSpeech,
					Definition:        ev.Definition,
					Source:            "esperanto_vortaro (sqlite)",
					UnuaLibro:         ev.UnuaLibro,
					UniversalaVortaro: ev.UniversalaVortaro,
					Category:          ev.Category,
				}, true
			}
		}
	}
	return db.DictionaryEntry{}, false
}

func lookupMonotonicGreek(store *db.Store, rawWord, cleaned string) (db.DictionaryEntry, bool) {
	if m := multiLangByLangWord["el"]; m != nil {
		if e, ok := m[cleaned]; ok {
			return formatMultiLangEntry(e), true
		}
		plain := db.StripGreekDiacritics(cleaned)
		for w, e := range m {
			if db.StripGreekDiacritics(w) == plain {
				return formatMultiLangEntry(e), true
			}
		}
	}
	return lookupKoine(store, rawWord, cleaned)
}

func lookupKoine(store *db.Store, rawWord, cleaned string) (db.DictionaryEntry, bool) {
	if store != nil {
		if ke, ok := store.LookupKoineWord(strings.TrimSpace(rawWord)); ok {
			return db.DictionaryEntry{
				Word:         ke.Greek + " (" + ke.Transliteration + ")",
				PartOfSpeech: ke.PartOfSpeech,
				Definition:   fmtKoineLookupDef(ke),
				Source:       "koine (sqlite)",
			}, true
		}
		if ke, ok := store.LookupKoineWord(cleaned); ok {
			return db.DictionaryEntry{
				Word:         ke.Greek + " (" + ke.Transliteration + ")",
				PartOfSpeech: ke.PartOfSpeech,
				Definition:   fmtKoineLookupDef(ke),
				Source:       "koine (sqlite)",
			}, true
		}
	}
	plain := db.StripGreekDiacritics(cleaned)
	for _, k := range []string{"grc", "el"} {
		if m := multiLangByLangWord[k]; m != nil {
			if e, ok := m[cleaned]; ok {
				return formatMultiLangEntry(e), true
			}
			for w, e := range m {
				if db.StripGreekDiacritics(w) == plain {
					return formatMultiLangEntry(e), true
				}
			}
		}
	}
	return db.DictionaryEntry{}, false
}

func lookupCoptic(store *db.Store, rawWord, cleaned string) (db.DictionaryEntry, bool) {
	if store != nil {
		if ce, ok := store.LookupCopticWord(strings.TrimSpace(rawWord)); ok {
			return db.DictionaryEntry{
				Word:         ce.Coptic + " (" + ce.Transliteration + ")",
				PartOfSpeech: ce.PartOfSpeech,
				Definition:   fmtCopticLookupDef(ce),
				Source:       "coptic (sqlite)",
			}, true
		}
		if ce, ok := store.LookupCopticWord(cleaned); ok {
			return db.DictionaryEntry{
				Word:         ce.Coptic + " (" + ce.Transliteration + ")",
				PartOfSpeech: ce.PartOfSpeech,
				Definition:   fmtCopticLookupDef(ce),
				Source:       "coptic (sqlite)",
			}, true
		}
	}
	return db.DictionaryEntry{}, false
}

func lookupMultiLang(langNorm, cleaned string) (db.DictionaryEntry, bool) {
	m := multiLangByLangWord[langNorm]
	if m == nil {
		return db.DictionaryEntry{}, false
	}
	if e, ok := m[cleaned]; ok {
		return formatMultiLangEntry(e), true
	}
	for _, c := range stemCandidates(cleaned) {
		if e, ok := m[c]; ok {
			return formatMultiLangEntry(e), true
		}
	}
	return db.DictionaryEntry{}, false
}

func enrichEntryWithBrand(store *db.Store, cleaned string, e db.DictionaryEntry) db.DictionaryEntry {
	if store == nil {
		return e
	}
	if b, ok := store.LookupBrand(cleaned); ok {
		badge := b.SourceBadge()
		if !strings.Contains(e.Source, badge) {
			if e.Source != "" {
				e.Source = e.Source + " · " + badge
			} else {
				e.Source = badge
			}
		}
		note := b.FormatDictionaryDefinition()
		if !strings.Contains(e.Definition, b.Owner) || b.Owner == "" {
			e.Definition = e.Definition + "\n\n[" + badge + " · " + b.Display + "] " + note
		}
	}
	return e
}

func lookupBrandDirect(store *db.Store, rawWord, cleaned string) (db.DictionaryEntry, bool) {
	if store == nil {
		return db.DictionaryEntry{}, false
	}
	b, ok := store.LookupBrand(cleaned)
	if !ok {
		b, ok = store.LookupBrand(strings.TrimSpace(rawWord))
	}
	if !ok {
		return db.DictionaryEntry{}, false
	}
	pos := "proper noun (" + b.Sector + ")"
	if b.MarkType == "genericised" {
		pos = "noun (genericised)"
	}
	return db.DictionaryEntry{
		Word:         b.Display,
		PartOfSpeech: pos,
		Definition:   b.FormatDictionaryDefinition(),
		Synonyms:     b.GenericTerm,
		Source:       b.SourceBadge(),
	}, true
}

func lookupOrgOrGovDirect(store *db.Store, rawWord, cleaned string) (db.DictionaryEntry, bool) {
	if store == nil {
		return db.DictionaryEntry{}, false
	}
	for _, probe := range []string{strings.TrimSpace(rawWord), cleaned} {
		if probe == "" {
			continue
		}
		if np, ok := store.LookupNonprofit(probe); ok {
			return db.DictionaryEntry{
				Word:         np.Display,
				PartOfSpeech: "organisation / non-profit",
				Definition:   np.FormatDictionaryDefinition(),
				Source:       "Non-Profit / Charity",
			}, true
		}
		if gd, ok := store.LookupGovDept(probe); ok {
			return db.DictionaryEntry{
				Word:         gd.Display,
				PartOfSpeech: "government dept / agency",
				Definition:   gd.FormatDictionaryDefinition(),
				Source:       "Gov Dept / Agency",
			}, true
		}
	}
	return db.DictionaryEntry{}, false
}

func lookupFictionalDirect(store *db.Store, rawWord, cleaned string) (db.DictionaryEntry, bool) {
	if store == nil {
		return db.DictionaryEntry{}, false
	}
	for _, probe := range []string{strings.TrimSpace(rawWord), cleaned} {
		if probe == "" {
			continue
		}
		if fe, ok := store.LookupFictionalEntity(probe); ok {
			return db.DictionaryEntry{
				Word:         fe.Display,
				PartOfSpeech: "fictional " + strings.ReplaceAll(fe.EntityType, "_", " "),
				Definition:   fe.FormatDictionaryDefinition(),
				Source:       fe.SourceBadge(),
			}, true
		}
	}
	return db.DictionaryEntry{}, false
}

func lookupFirearmDirect(store *db.Store, rawWord, cleaned string) (db.DictionaryEntry, bool) {
	if store == nil {
		return db.DictionaryEntry{}, false
	}
	for _, probe := range []string{strings.TrimSpace(rawWord), cleaned} {
		if probe == "" {
			continue
		}
		if fa, ok := store.LookupFirearm(probe); ok {
			return db.DictionaryEntry{
				Word:         fa.Display,
				PartOfSpeech: strings.ReplaceAll(fa.Kind, "_", " "),
				Definition:   fa.FormatDictionaryDefinition(),
				Source:       fa.SourceBadge(),
			}, true
		}
	}
	return db.DictionaryEntry{}, false
}

// isLikelyAcronymToken returns true when rawTrim looks explicitly like an acronym/initialism
// (e.g. "DNS", "GDPR", "REST", "RAM", "OAuth", "NVMe", "IPv4", "CI/CD", "M&A", "K8s", "CapEx").
func isLikelyAcronymToken(rawTrim string) bool {
	s := strings.Trim(rawTrim, "()[]\"'“”‘’,;:!?")
	if len(s) < 2 || len(s) > 14 {
		return false
	}
	upperCount := 0
	letterCount := 0
	for _, r := range s {
		if unicode.IsLetter(r) {
			letterCount++
			if unicode.IsUpper(r) {
				upperCount++
			}
		}
	}
	if letterCount == 0 {
		return false
	}
	// All-caps (RAM, DNS, REST, ACID, RAID, IP, AD) or camel/mixed tech tokens (OAuth, NVMe, PCIe, VoIP, DDoS, CapEx, OpEx, ReFS, iSCSI, SQLi, ToS, PoE)
	if upperCount == letterCount {
		return true
	}
	if upperCount >= 2 {
		return true
	}
	if strings.ContainsAny(s, "/&0123456789") && upperCount >= 1 {
		return true
	}
	return false
}

func lookupAcronymDirect(store *db.Store, rawWord, cleaned string) (db.DictionaryEntry, bool) {
	if store == nil {
		return db.DictionaryEntry{}, false
	}
	for _, probe := range []string{strings.TrimSpace(rawWord), cleaned} {
		if probe == "" {
			continue
		}
		if ac, ok := store.LookupAcronym(probe); ok {
			return db.DictionaryEntry{
				Word:         ac.Display,
				PartOfSpeech: ac.Form,
				Definition:   ac.FormatDictionaryDefinition(),
				Source:       ac.SourceBadge(),
			}, true
		}
	}
	return db.DictionaryEntry{}, false
}

func lookupPlaceDirect(store *db.Store, rawWord, cleaned string) (db.DictionaryEntry, bool) {
	if store == nil {
		return db.DictionaryEntry{}, false
	}
	for _, probe := range []string{strings.TrimSpace(rawWord), cleaned} {
		if probe == "" {
			continue
		}
		if pl, ok := store.LookupPlace(probe); ok {
			return db.DictionaryEntry{
				Word:         pl.Display,
				PartOfSpeech: "proper noun (" + strings.ToLower(pl.Kind) + ")",
				Definition:   pl.FormatDictionaryDefinition(),
				Source:       pl.SourceBadge(),
			}, true
		}
	}
	return db.DictionaryEntry{}, false
}

func lookupJobRoleDirect(store *db.Store, rawWord, cleaned string) (db.DictionaryEntry, bool) {
	if store == nil {
		return db.DictionaryEntry{}, false
	}
	for _, probe := range []string{strings.TrimSpace(rawWord), cleaned} {
		if probe == "" {
			continue
		}
		if jr, ok := store.LookupJobRole(probe); ok {
			return db.DictionaryEntry{
				Word:         jr.Display,
				PartOfSpeech: "noun (profession)",
				Definition:   jr.FormatDictionaryDefinition(),
				Source:       jr.SourceBadge(),
			}, true
		}
	}
	return db.DictionaryEntry{}, false
}

func lookupLiteraryPrizeDirect(store *db.Store, rawWord, cleaned string) (db.DictionaryEntry, bool) {
	if store == nil {
		return db.DictionaryEntry{}, false
	}
	for _, probe := range []string{strings.TrimSpace(rawWord), cleaned} {
		if probe == "" {
			continue
		}
		if lp, ok := store.LookupLiteraryPrize(probe); ok {
			return db.DictionaryEntry{
				Word:         lp.Display,
				PartOfSpeech: "proper noun (literary prize)",
				Definition:   lp.FormatDictionaryDefinition(),
				Source:       lp.SourceBadge(),
			}, true
		}
	}
	return db.DictionaryEntry{}, false
}

func lookupEnglish(store *db.Store, langNorm, cleaned string) (db.DictionaryEntry, bool) {
	if langNorm == "en-gb" || langNorm == "en-us" {
		if m := multiLangByLangWord[langNorm]; m != nil {
			if e, ok := m[cleaned]; ok {
				return enrichEntryWithBrand(store, cleaned, formatMultiLangEntry(e)), true
			}
		}
	}
	if e, ok := builtIn[cleaned]; ok {
		return enrichEntryWithBrand(store, cleaned, db.DictionaryEntry{
			Word:         cleaned,
			PartOfSpeech: e.pos,
			Definition:   e.def,
			Source:       "built-in (en)",
		}), true
	}
	if m := multiLangByLangWord["en"]; m != nil {
		if e, ok := m[cleaned]; ok {
			return enrichEntryWithBrand(store, cleaned, formatMultiLangEntry(e)), true
		}
	}
	if pl, ok := lookupPlaceDirect(store, cleaned, cleaned); ok {
		return pl, true
	}
	if store != nil {
		if we, ok := store.LookupWebsterWord(cleaned); ok {
			pos := we.Pos
			if pos == "" {
				pos = "en"
			}
			src := we.Source
			if src == "" {
				src = "OEWN 2026"
			}
			return enrichEntryWithBrand(store, cleaned, db.DictionaryEntry{
				Word:         we.Display,
				PartOfSpeech: pos,
				Definition:   appendGreekOriginIfPresent(we.Display, we.Definition),
				Synonyms:     we.Synonyms,
				Antonyms:     we.Antonyms,
				Source:       src,
			}), true
		}
	}
	if be, ok := lookupBrandDirect(store, cleaned, cleaned); ok {
		return be, true
	}
	if oe, ok := lookupOrgOrGovDirect(store, cleaned, cleaned); ok {
		return oe, true
	}
	if fe, ok := lookupFictionalDirect(store, cleaned, cleaned); ok {
		return fe, true
	}
	if fa, ok := lookupFirearmDirect(store, cleaned, cleaned); ok {
		return fa, true
	}
	if jr, ok := lookupJobRoleDirect(store, cleaned, cleaned); ok {
		return jr, true
	}
	if ac, ok := lookupAcronymDirect(store, cleaned, cleaned); ok {
		return ac, true
	}
	for _, c := range stemCandidates(cleaned) {
		if e, ok := builtIn[c]; ok {
			return db.DictionaryEntry{
				Word:         c,
				PartOfSpeech: e.pos,
				Definition:   e.def,
				Source:       "built-in (en)",
			}, true
		}
		if m := multiLangByLangWord["en"]; m != nil {
			if e, ok := m[c]; ok {
				return formatMultiLangEntry(e), true
			}
		}
		if store != nil {
			if we, ok := store.LookupWebsterWord(c); ok {
				pos := we.Pos
				if pos == "" {
					pos = "en"
				}
				src := we.Source
				if src == "" {
					src = "OEWN 2026"
				}
				return db.DictionaryEntry{
					Word:         we.Display,
					PartOfSpeech: pos,
					Definition:   we.Definition,
					Synonyms:     we.Synonyms,
					Antonyms:     we.Antonyms,
					Source:       src,
				}, true
			}
		}
	}
	return db.DictionaryEntry{}, false
}

// IsKnownInLanguage strictly checks whether rawWord exists in the specified language's
// built-in/SQLite dictionary without cross-language English fallback (used by Proofing so
// e.g. English words inside <span xml:lang="eo"> are not silently excused).
func IsKnownInLanguage(store *db.Store, rawWord, langHint string) bool {
	cleaned := cleanWord(rawWord)
	if cleaned == "" {
		return false
	}
	switch normalizeDictLang(langHint) {
	case "eo":
		_, ok := lookupEsperanto(store, rawWord, cleaned, 0.7)
		return ok
	case "el":
		_, ok := lookupMonotonicGreek(store, rawWord, cleaned)
		return ok
	case "grc":
		_, ok := lookupKoine(store, rawWord, cleaned)
		return ok
	case "cop":
		_, ok := lookupCoptic(store, rawWord, cleaned)
		return ok
	case "fr", "de", "es", "it", "pt", "la", "pl", "cs", "sk", "isv":
		_, ok := lookupMultiLang(normalizeDictLang(langHint), cleaned)
		return ok
	case "en", "en-gb", "en-us":
		_, ok := lookupEnglish(store, normalizeDictLang(langHint), cleaned)
		return ok
	default:
		return false
	}
}

// LookupForProjectInLang resolves rawWord while prioritizing the dictionary/vortaro matching
// langHint (inherited from an enclosing xml:lang / lang tag or per-file locale).
// Homographs like Esperanto "fine" (finally), "do" (therefore), or "sin" (oneself) resolve
// to Esperanto when inside <span xml:lang="eo"> and to English when inside English prose.
func LookupForProjectInLang(store *db.Store, projectPath, rawWord, langHint string) (db.DictionaryEntry, bool) {
	rawTrim := strings.TrimSpace(rawWord)
	rawLow := strings.ToLower(strings.Trim(rawTrim, "()[]\"'“”‘’,;:!?"))

	// Check exact dotted editorial abbreviations/initialisms first (e.g. "i.e.", "e.g.", "M.D.", "Ph.D.", "F.B.E.A.", "et al.")
	if e, ok := builtIn[rawLow]; ok {
		return db.DictionaryEntry{
			Word:         rawTrim,
			PartOfSpeech: e.pos,
			Definition:   e.def,
			Source:       "built-in (en)",
		}, true
	}
	if !strings.HasSuffix(rawLow, ".") {
		if e, ok := builtIn[rawLow+"."]; ok {
			return db.DictionaryEntry{
				Word:         rawTrim,
				PartOfSpeech: e.pos,
				Definition:   e.def,
				Source:       "built-in (en)",
			}, true
		}
	}

	// Leading-dot calibres (e.g. ".45 ACP", ".303 British", ".455 Webley", ".22 LR", ".410 bore") & dotted Fallout tokens ("V.A.T.S.", "G.E.C.K.", "S.P.E.C.I.A.L.")
	if store != nil && rawTrim != "" {
		if strings.HasPrefix(rawLow, ".") || strings.Contains(rawLow, "mm") || strings.Contains(rawLow, "gauge") || strings.Contains(rawLow, "bore") {
			if fa, ok := lookupFirearmDirect(store, rawTrim, rawLow); ok {
				return fa, true
			}
		}
		if strings.Contains(rawLow, ".") {
			if fe, ok := lookupFictionalDirect(store, rawTrim, rawLow); ok {
				return fe, true
			}
		}
	}

	// Chemical formulas (BaSO4, H2SO4, CuSO4, KCN, Ba(HSO4)2, C22H20O13) & unambiguous exact-case IUPAC element symbols (Ba, Au, Cu, Fe, Pb, Ag, Hg, Na, Cl...)
	if store != nil && rawTrim != "" {
		if ce, ok := lookupChemicalFormulaOrSymbol(store, rawTrim, normalizeDictLang(langHint)); ok {
			return ce, true
		}
	}

	// Explicit uppercase/mixed-case IT, Legal & Era Acronyms/Initialisms (e.g. "AD", "BC", "CE", "BCE", "AKA", "DNS", "GDPR", "REST", "RAM")
	if store != nil && (isLikelyAcronymToken(rawTrim) || rawLow == "aka" || rawLow == "a.k.a." || rawLow == "a.k.a" || rawLow == "a.d." || rawLow == "a.d" || rawLow == "b.c." || rawLow == "b.c" || rawLow == "b.c.e." || rawLow == "c.e.") {
		if ac, ok := lookupAcronymDirect(store, rawTrim, rawLow); ok {
			return ac, true
		}
	}

	// Multi-word or exact entity lookup across Non-Profits/Charities, Government Departments, Places, Brands, Fictional Entities, Firearms & Historical Places
	if store != nil && rawTrim != "" {
		if strings.Contains(rawTrim, " ") {
			if oe, ok := lookupOrgOrGovDirect(store, rawTrim, rawLow); ok {
				return oe, true
			}
			if fa, ok := lookupFirearmDirect(store, rawTrim, rawLow); ok {
				return fa, true
			}
			if jr, ok := lookupJobRoleDirect(store, rawTrim, rawLow); ok {
				return jr, true
			}
			if lp, ok := lookupLiteraryPrizeDirect(store, rawTrim, rawLow); ok {
				return lp, true
			}
			if pl, ok := lookupPlaceDirect(store, rawTrim, rawLow); ok {
				return pl, true
			}
			if be, ok := lookupBrandDirect(store, rawTrim, rawLow); ok {
				return be, true
			}
			if fe, ok := lookupFictionalDirect(store, rawTrim, rawLow); ok {
				return fe, true
			}
			if we, ok := store.LookupWebsterWord(rawLow); ok {
				return db.DictionaryEntry{
					Word:         we.Display,
					PartOfSpeech: we.Pos,
					Definition:   appendGreekOriginIfPresent(we.Display, we.Definition),
					Synonyms:     we.Synonyms,
					Antonyms:     we.Antonyms,
					Source:       we.Source,
				}, true
			}
		}
	}

	cleaned := cleanWord(rawWord)
	if cleaned == "" {
		return db.DictionaryEntry{}, false
	}

	// Exact non-profit / charity / government dept acronym or single-word name (e.g. "USO", "HMRC", "NASA", "RNLI", "Oxfam")
	if oe, ok := lookupOrgOrGovDirect(store, rawTrim, cleaned); ok {
		return oe, true
	}

	// Single-word real-world geo-coded Placenames (e.g. "Monteriggioni", "Masyaf", "London", "Oxford", "Rome", "Tokyo")
	if pl, ok := lookupPlaceDirect(store, rawTrim, cleaned); ok {
		return pl, true
	}

	// 0. Project-scoped dictionary in SQLite (book-specific character names, places, dialect)
	if store != nil && projectPath != "" {
		if e, ok := store.LookupProjectWord(projectPath, cleaned); ok {
			return e, true
		}
	}

	// 1. Custom user/studio glossary in SQLite
	if store != nil {
		if e, ok := store.LookupCustomWord(cleaned); ok {
			return e, true
		}
	}

	// 1a. Language-prioritized lookup when an inline xml:lang / lang tag or file locale is active
	langNorm := normalizeDictLang(langHint)
	switch langNorm {
	case "eo":
		if e, ok := lookupEsperanto(store, rawWord, cleaned, 0.65); ok {
			return e, true
		}
	case "el":
		if e, ok := lookupMonotonicGreek(store, rawWord, cleaned); ok {
			return e, true
		}
	case "grc":
		if e, ok := lookupKoine(store, rawWord, cleaned); ok {
			return e, true
		}
	case "cop":
		if e, ok := lookupCoptic(store, rawWord, cleaned); ok {
			return e, true
		}
	case "fr", "de", "es", "it", "pt", "la", "pl", "cs", "sk", "isv", "ru":
		if e, ok := lookupMultiLang(langNorm, cleaned); ok {
			return e, true
		}
	case "en", "en-gb", "en-us":
		if e, ok := lookupEnglish(store, langNorm, cleaned); ok {
			return e, true
		}
	}

	// 1b. Dedicated Koine Greek & Coptic SQLite lexicons (fallback or auto mode)
	if e, ok := lookupKoine(store, rawWord, cleaned); ok {
		return e, true
	}
	if e, ok := lookupCoptic(store, rawWord, cleaned); ok {
		return e, true
	}

	// 2. Built-in English publishing exact match
	if e, ok := builtIn[cleaned]; ok {
		return db.DictionaryEntry{
			Word:         cleaned,
			PartOfSpeech: e.pos,
			Definition:   e.def,
			Source:       "built-in (en)",
		}, true
	}

	// 2b. Built-in multi-language exact match (US/UK, Esperanto, FR, DE, ES, IT, Greek/Koine)
	if e, ok := multiLangByWord[cleaned]; ok {
		return formatMultiLangEntry(e), true
	}

	// 2c. Modern English Dictionary (Open English WordNet 2026 + Concise Webster 1913) in SQLite
	if pl, ok := lookupPlaceDirect(store, cleaned, cleaned); ok {
		return pl, true
	}
	if store != nil {
		if we, ok := store.LookupWebsterWord(cleaned); ok {
			pos := we.Pos
			if pos == "" {
				pos = "en"
			}
			src := we.Source
			if src == "" {
				src = "OEWN 2026"
			}
			return enrichEntryWithBrand(store, cleaned, db.DictionaryEntry{
				Word:         we.Display,
				PartOfSpeech: pos,
				Definition:   appendGreekOriginIfPresent(we.Display, we.Definition),
				Synonyms:     we.Synonyms,
				Antonyms:     we.Antonyms,
				Source:       src,
			}), true
		}
	}

	// 2d. Dedicated Brands, Trademarks & Service Marks SQLite table (IT, FIRE/Finance, Pharma, Food, FTSE/Fortune 500, In-App)
	if be, ok := lookupBrandDirect(store, rawWord, cleaned); ok {
		return be, true
	}

	// 2e. Dedicated Fictional Entities SQLite table (Fictional Companies, Agencies, Organisations, Places & Names with IP Status)
	if fe, ok := lookupFictionalDirect(store, rawWord, cleaned); ok {
		return fe, true
	}

	// 2f. Dedicated Firearms & Calibres Reference SQLite table (Manufacturers, Calibres/Gauges, Historic Models & Editorial Accuracy)
	if fa, ok := lookupFirearmDirect(store, rawWord, cleaned); ok {
		return fa, true
	}

	// 2g. Dedicated Job Roles & Professions SQLite table (Film/TV, IT, FIRE, Oil & Gas, Logistics, Gambling, Publishing)
	if jr, ok := lookupJobRoleDirect(store, rawWord, cleaned); ok {
		return jr, true
	}

	// 2g2. Dedicated International & Regional Literary Prizes SQLite table
	if lp, ok := lookupLiteraryPrizeDirect(store, rawWord, cleaned); ok {
		return lp, true
	}

	// 2h. Dedicated IT & Legal Acronyms/Initialisms SQLite table (lowercase fallback for unambiguous acronyms like "gdpr", "vlan", "uefi", "sccm")
	if ac, ok := lookupAcronymDirect(store, rawWord, cleaned); ok {
		return ac, true
	}

	// 3. Inflection fallback (English plurals/-ed/-ing + Esperanto -j/-n/-as/-is/-os/-us/-u)
	candidates := append(stemCandidates(cleaned), esperantoStemCandidates(cleaned)...)
	for _, c := range candidates {
		if store != nil {
			if e, ok := store.LookupCustomWord(c); ok {
				return e, true
			}
		}
		if e, ok := builtIn[c]; ok {
			return db.DictionaryEntry{
				Word:         c,
				PartOfSpeech: e.pos,
				Definition:   e.def,
				Source:       "built-in (en)",
			}, true
		}
		if e, ok := multiLangByWord[c]; ok {
			return formatMultiLangEntry(e), true
		}
		if store != nil {
			if we, ok := store.LookupWebsterWord(c); ok {
				pos := we.Pos
				if pos == "" {
					pos = "en"
				}
				src := we.Source
				if src == "" {
					src = "OEWN 2026"
				}
				return db.DictionaryEntry{
					Word:         we.Display,
					PartOfSpeech: pos,
					Definition:   we.Definition,
					Synonyms:     we.Synonyms,
					Antonyms:     we.Antonyms,
					Source:       src,
				}, true
			}
		}
	}

	// 4. Predictive Esperanto Vortaro & Agglutinative/Affix Morphological Analyzer (1887 Unua Libro + 1905 Universala Vortaro + Modern Phrases)
	if e, ok := lookupEsperanto(store, rawWord, cleaned, 0.7); ok {
		return e, true
	}

	return db.DictionaryEntry{Word: cleaned}, false
}

func cleanWord(s string) string {
	s = strings.TrimSpace(s)
	s = strings.TrimFunc(s, func(r rune) bool {
		return !unicode.IsLetter(r) && !unicode.IsDigit(r) && r != '-'
	})
	return strings.ToLower(s)
}

func stemCandidates(w string) []string {
	var out []string
	if strings.HasSuffix(w, "ies") && len(w) > 4 {
		out = append(out, w[:len(w)-3]+"y")
	}
	if strings.HasSuffix(w, "es") && len(w) > 3 {
		out = append(out, w[:len(w)-2])
	}
	if strings.HasSuffix(w, "s") && len(w) > 3 {
		out = append(out, w[:len(w)-1])
	}
	if strings.HasSuffix(w, "ed") && len(w) > 4 {
		out = append(out, w[:len(w)-2], w[:len(w)-1])
	}
	if strings.HasSuffix(w, "ing") && len(w) > 5 {
		out = append(out, w[:len(w)-3], w[:len(w)-3]+"e")
	}
	if strings.HasSuffix(w, "ly") && len(w) > 4 {
		out = append(out, w[:len(w)-2])
	}
	return out
}
