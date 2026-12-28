package dictionary

import (
	"archive/zip"
	"fmt"
	"io"
	"io/fs"
	"os"
	"path/filepath"
	"regexp"
	"sort"
	"strings"
	"unicode"

	"github.com/inferno986return/ebookbuild/internal/db"
)

// MultiLangEntry represents a built-in dictionary entry tagged with its language & optional US/UK variant.
type MultiLangEntry struct {
	Word              string `json:"word"`
	Language          string `json:"language"` // en-GB, en-US, eo, fr, de, es, it, el, grc
	PartOfSpeech      string `json:"partOfSpeech"`
	Definition        string `json:"definition"`
	Variant           string `json:"variant,omitempty"`
	UnuaLibro         bool   `json:"unuaLibro,omitempty"`
	UniversalaVortaro bool   `json:"universalaVortaro,omitempty"`
	Category          string `json:"category,omitempty"`
}

var multiLangLexicon = []MultiLangEntry{
	// --- US vs UK English Split ---
	{Word: "colour", Language: "en-GB", PartOfSpeech: "noun", Definition: "UK spelling of 'color' — visual property produced by light reflection or ink.", Variant: "US: color"},
	{Word: "color", Language: "en-US", PartOfSpeech: "noun", Definition: "US spelling of 'colour' — visual property produced by light reflection or ink.", Variant: "UK: colour"},
	{Word: "centre", Language: "en-GB", PartOfSpeech: "noun", Definition: "UK spelling of 'center' — middle point of a page, layout, or region.", Variant: "US: center"},
	{Word: "center", Language: "en-US", PartOfSpeech: "noun", Definition: "US spelling of 'centre' — middle point of a page, layout, or region.", Variant: "UK: centre"},
	{Word: "catalogue", Language: "en-GB", PartOfSpeech: "noun", Definition: "UK spelling of 'catalog' — systematic list of books, ISBNs, or publisher titles.", Variant: "US: catalog"},
	{Word: "catalog", Language: "en-US", PartOfSpeech: "noun", Definition: "US spelling of 'catalogue' — systematic list of books, ISBNs, or publisher titles.", Variant: "UK: catalogue"},
	{Word: "licence", Language: "en-GB", PartOfSpeech: "noun", Definition: "UK noun spelling (verb: 'license') — formal permission to embed a font or publish a work.", Variant: "US: license"},
	{Word: "license", Language: "en-US", PartOfSpeech: "noun/verb", Definition: "US spelling for both noun and verb — permission to embed a font or publish a work.", Variant: "UK noun: licence"},
	{Word: "honour", Language: "en-GB", PartOfSpeech: "noun", Definition: "UK spelling of 'honor' — high respect, integrity, or distinction.", Variant: "US: honor"},
	{Word: "honor", Language: "en-US", PartOfSpeech: "noun", Definition: "US spelling of 'honour' — high respect, integrity, or distinction.", Variant: "UK: honour"},
	{Word: "realise", Language: "en-GB", PartOfSpeech: "verb", Definition: "UK (-ise) spelling of 'realize' (Oxford spelling uses '-ize').", Variant: "US/Oxford: realize"},
	{Word: "realize", Language: "en-US", PartOfSpeech: "verb", Definition: "US and Oxford spelling of 'realise' — to become fully aware of or bring into existence.", Variant: "UK: realise"},
	{Word: "italicise", Language: "en-GB", PartOfSpeech: "verb", Definition: "UK spelling of 'italicize' — to set text in italic type (e.g. foreign loanwords).", Variant: "US/Oxford: italicize"},
	{Word: "italicize", Language: "en-US", PartOfSpeech: "verb", Definition: "US/Oxford spelling of 'italicise' — to set text in italic type.", Variant: "UK: italicise"},
	{Word: "programme", Language: "en-GB", PartOfSpeech: "noun", Definition: "UK spelling for a schedule, broadcast, or printed booklet (software uses 'program').", Variant: "US: program"},
	{Word: "grey", Language: "en-GB", PartOfSpeech: "adj/noun", Definition: "UK/Commonwealth spelling of 'gray'.", Variant: "US: gray"},
	{Word: "gray", Language: "en-US", PartOfSpeech: "adj/noun", Definition: "US spelling of 'grey'.", Variant: "UK: grey"},
	{Word: "theatre", Language: "en-GB", PartOfSpeech: "noun", Definition: "UK spelling of 'theater'.", Variant: "US: theater"},
	{Word: "judgement", Language: "en-GB", PartOfSpeech: "noun", Definition: "UK general spelling of 'judgment' (UK legal writing also uses 'judgment').", Variant: "US: judgment"},
	{Word: "defence", Language: "en-GB", PartOfSpeech: "noun", Definition: "UK spelling of 'defense'.", Variant: "US: defense"},
	{Word: "travelling", Language: "en-GB", PartOfSpeech: "verb", Definition: "UK doubled-L participle of 'travel'.", Variant: "US: traveling"},
	{Word: "storey", Language: "en-GB", PartOfSpeech: "noun", Definition: "UK spelling for a floor/level of a building (distinguished from 'story' = narrative).", Variant: "US: story"},
	{Word: "enquiry", Language: "en-GB", PartOfSpeech: "noun", Definition: "UK spelling for a general question or request for information.", Variant: "US: inquiry"},
	{Word: "prologue", Language: "en-GB", PartOfSpeech: "noun", Definition: "Standard UK/US spelling of an introductory chapter (US variant: prolog).", Variant: "US alt: prolog"},

	// --- Esperanto (Vortaro) ---
	{Word: "saluton", Language: "eo", PartOfSpeech: "interj", Definition: "Hello! Greetings! (accusative of 'saluto', elliptical for 'mi deziras al vi saluton')."},
	{Word: "libro", Language: "eo", PartOfSpeech: "noun", Definition: "Book (pl. libroj; acc. libron). Root libr-."},
	{Word: "libreto", Language: "eo", PartOfSpeech: "noun", Definition: "Booklet, chapbook, or libretto (libr- + diminutive suffix -et- + -o)."},
	{Word: "eldonejo", Language: "eo", PartOfSpeech: "noun", Definition: "Publishing house / publisher (eldon- 'publish' + -ej- 'place' + -o)."},
	{Word: "eldono", Language: "eo", PartOfSpeech: "noun", Definition: "Edition, publication, issue."},
	{Word: "verkisto", Language: "eo", PartOfSpeech: "noun", Definition: "Author, writer (verk- 'create/write a work' + -ist- 'professional' + -o)."},
	{Word: "leganto", Language: "eo", PartOfSpeech: "noun", Definition: "Reader (leg- 'read' + active present participle -ant- + -o)."},
	{Word: "vortaro", Language: "eo", PartOfSpeech: "noun", Definition: "Dictionary, lexicon (vort- 'word' + collective suffix -ar- + -o)."},
	{Word: "lingvo", Language: "eo", PartOfSpeech: "noun", Definition: "Language, tongue (pl. lingvoj)."},
	{Word: "espero", Language: "eo", PartOfSpeech: "noun", Definition: "Hope — root of 'Esperanto' ('one who hopes')."},
	{Word: "esperanto", Language: "eo", PartOfSpeech: "noun", Definition: "The international auxiliary language created by L. L. Zamenhof (1887); literally 'one who hopes'."},
	{Word: "ĉapitro", Language: "eo", PartOfSpeech: "noun", Definition: "Chapter of a book."},
	{Word: "paĝo", Language: "eo", PartOfSpeech: "noun", Definition: "Page of a book or document."},
	{Word: "tipografio", Language: "eo", PartOfSpeech: "noun", Definition: "Typography, typesetting craft."},
	{Word: "mondo", Language: "eo", PartOfSpeech: "noun", Definition: "World, globe."},
	{Word: "paco", Language: "eo", PartOfSpeech: "noun", Definition: "Peace."},
	{Word: "amiko", Language: "eo", PartOfSpeech: "noun", Definition: "Friend (mal-amiko = enemy)."},
	{Word: "domo", Language: "eo", PartOfSpeech: "noun", Definition: "House, home."},
	{Word: "tempo", Language: "eo", PartOfSpeech: "noun", Definition: "Time."},
	{Word: "tago", Language: "eo", PartOfSpeech: "noun", Definition: "Day ('bonan tagon' = good day)."},
	{Word: "nokto", Language: "eo", PartOfSpeech: "noun", Definition: "Night ('bonan nokton' = good night)."},
	{Word: "akvo", Language: "eo", PartOfSpeech: "noun", Definition: "Water."},
	{Word: "tero", Language: "eo", PartOfSpeech: "noun", Definition: "Earth, ground, land."},
	{Word: "ĉielo", Language: "eo", PartOfSpeech: "noun", Definition: "Sky, heaven."},
	{Word: "stelo", Language: "eo", PartOfSpeech: "noun", Definition: "Star ('la verda stelo' = the green star symbol of Esperanto)."},
	{Word: "verda", Language: "eo", PartOfSpeech: "adj", Definition: "Green."},
	{Word: "koro", Language: "eo", PartOfSpeech: "noun", Definition: "Heart."},
	{Word: "paroli", Language: "eo", PartOfSpeech: "verb", Definition: "To speak, talk (present: parolas, past: parolis, future: parolos)."},
	{Word: "skribi", Language: "eo", PartOfSpeech: "verb", Definition: "To write."},
	{Word: "legi", Language: "eo", PartOfSpeech: "verb", Definition: "To read."},
	{Word: "lerni", Language: "eo", PartOfSpeech: "verb", Definition: "To learn (lernejo = school)."},
	{Word: "ami", Language: "eo", PartOfSpeech: "verb", Definition: "To love (amo = love)."},
	{Word: "labori", Language: "eo", PartOfSpeech: "verb", Definition: "To work (laborejo = workplace)."},
	{Word: "esti", Language: "eo", PartOfSpeech: "verb", Definition: "To be (estas / estis / estos / estus / estu)."},
	{Word: "havi", Language: "eo", PartOfSpeech: "verb", Definition: "To have."},
	{Word: "dankon", Language: "eo", PartOfSpeech: "interj", Definition: "Thank you!"},
	{Word: "bonvolu", Language: "eo", PartOfSpeech: "verb", Definition: "Please (imperative of 'bonvoli', to be so kind)."},
	{Word: "ĉar", Language: "eo", PartOfSpeech: "conj", Definition: "Because, for."},
	{Word: "tamen", Language: "eo", PartOfSpeech: "conj", Definition: "However, nevertheless, yet."},

	// --- French ---
	{Word: "bonjour", Language: "fr", PartOfSpeech: "interj", Definition: "Hello, good day (French)."},
	{Word: "livre", Language: "fr", PartOfSpeech: "noun (m)", Definition: "Book (French; fem. 'la livre' = pound)."},
	{Word: "chapitre", Language: "fr", PartOfSpeech: "noun (m)", Definition: "Chapter (French)."},
	{Word: "éditeur", Language: "fr", PartOfSpeech: "noun (m)", Definition: "Publisher or editor (French)."},
	{Word: "auteur", Language: "fr", PartOfSpeech: "noun (m)", Definition: "Author (French; also 'autrice')."},
	{Word: "roman", Language: "fr", PartOfSpeech: "noun (m)", Definition: "Novel (French)."},
	{Word: "oeuvre", Language: "fr", PartOfSpeech: "noun (f)", Definition: "Complete body of work of an author, artist, or composer (œuvre)."},
	{Word: "milieu", Language: "fr", PartOfSpeech: "noun (m)", Definition: "Social environment, setting, or middle."},
	{Word: "ennui", Language: "fr", PartOfSpeech: "noun (m)", Definition: "Listlessness and dissatisfaction arising from boredom or lack of occupation."},
	{Word: "façade", Language: "fr", PartOfSpeech: "noun (f)", Definition: "The front face of a building, or an outward deceptive appearance."},
	{Word: "voilà", Language: "fr", PartOfSpeech: "interj", Definition: "There it is! Behold! (French)."},
	{Word: "merci", Language: "fr", PartOfSpeech: "interj", Definition: "Thank you (French)."},
	{Word: "bibliothèque", Language: "fr", PartOfSpeech: "noun (f)", Definition: "Library or bookcase (French)."},

	// --- German ---
	{Word: "buch", Language: "de", PartOfSpeech: "noun (n)", Definition: "Book (German; pl. Bücher)."},
	{Word: "verlag", Language: "de", PartOfSpeech: "noun (m)", Definition: "Publishing house (German)."},
	{Word: "kapitel", Language: "de", PartOfSpeech: "noun (n)", Definition: "Chapter (German)."},
	{Word: "sprache", Language: "de", PartOfSpeech: "noun (f)", Definition: "Language, speech (German)."},
	{Word: "zeitgeist", Language: "de", PartOfSpeech: "noun (m)", Definition: "The defining spirit or intellectual mood of an historical era (Zeit + Geist)."},
	{Word: "weltanschauung", Language: "de", PartOfSpeech: "noun (f)", Definition: "A comprehensive worldview or philosophy of life (Welt + Anschauung)."},
	{Word: "bildungsroman", Language: "de", PartOfSpeech: "noun (m)", Definition: "A coming-of-age literary novel tracing a protagonist's moral and psychological growth."},
	{Word: "wanderlust", Language: "de", PartOfSpeech: "noun (f)", Definition: "A strong longing to travel and explore the world."},
	{Word: "schadenfreude", Language: "de", PartOfSpeech: "noun (f)", Definition: "Pleasure derived from another person's misfortune."},
	{Word: "gestalt", Language: "de", PartOfSpeech: "noun (f)", Definition: "An organised whole perceived as more than the sum of its parts."},
	{Word: "doppelgänger", Language: "de", PartOfSpeech: "noun (m)", Definition: "A spectral or uncanny double of a living person."},
	{Word: "leitmotif", Language: "de", PartOfSpeech: "noun (n)", Definition: "A recurrent thematic motif in music or literature (Leitmotiv)."},

	// --- Spanish ---
	{Word: "editorial", Language: "es", PartOfSpeech: "noun (f)", Definition: "Publishing house (Spanish 'la editorial')."},
	{Word: "capítulo", Language: "es", PartOfSpeech: "noun (m)", Definition: "Chapter (Spanish)."},
	{Word: "palabra", Language: "es", PartOfSpeech: "noun (f)", Definition: "Word (Spanish)."},
	{Word: "biblioteca", Language: "es", PartOfSpeech: "noun (f)", Definition: "Library (Spanish & Italian)."},
	{Word: "imprenta", Language: "es", PartOfSpeech: "noun (f)", Definition: "Printing press / print shop (Spanish)."},
	{Word: "novela", Language: "es", PartOfSpeech: "noun (f)", Definition: "Novel (Spanish)."},
	{Word: "corazón", Language: "es", PartOfSpeech: "noun (m)", Definition: "Heart (Spanish)."},
	{Word: "mañana", Language: "es", PartOfSpeech: "noun/adv", Definition: "Morning or tomorrow (Spanish)."},
	{Word: "gracias", Language: "es", PartOfSpeech: "interj", Definition: "Thank you (Spanish)."},
	{Word: "aficionado", Language: "es", PartOfSpeech: "noun (m)", Definition: "An ardent devotee, enthusiast, or connoisseur."},

	// --- Italian ---
	{Word: "editore", Language: "it", PartOfSpeech: "noun (m)", Definition: "Publisher (Italian)."},
	{Word: "capitolo", Language: "it", PartOfSpeech: "noun (m)", Definition: "Chapter (Italian)."},
	{Word: "romanzo", Language: "it", PartOfSpeech: "noun (m)", Definition: "Novel (Italian)."},
	{Word: "tipografia", Language: "it", PartOfSpeech: "noun (f)", Definition: "Typography or printing house (Italian)."},
	{Word: "chiaroscuro", Language: "it", PartOfSpeech: "noun (m)", Definition: "Strong dramatic contrast between light and shadow in art or prose."},
	{Word: "incunabula", Language: "it", PartOfSpeech: "noun (pl)", Definition: "Books printed in Europe before 1501, during the cradle era of movable type."},
	{Word: "quarto", Language: "it", PartOfSpeech: "noun (m)", Definition: "Book format where each full sheet is folded twice to form four leaves (eight pages)."},
	{Word: "octavo", Language: "it", PartOfSpeech: "noun (m)", Definition: "Book format where each sheet is folded three times into eight leaves (sixteen pages)."},
	{Word: "crescendo", Language: "it", PartOfSpeech: "noun (m)", Definition: "A gradual increase in loudness or narrative intensity."},
	{Word: "grazie", Language: "it", PartOfSpeech: "interj", Definition: "Thank you (Italian)."},

	// --- Greek (Koine / Polytonic & Monotonic) ---
	{Word: "λόγος", Language: "grc", PartOfSpeech: "noun (m)", Definition: "Koine/Classical Greek 'logos': word, reason, account, discourse, or Divine Word."},
	{Word: "logos", Language: "grc", PartOfSpeech: "noun (m)", Definition: "Transliteration of λόγος — word, reason, principle, or discourse."},
	{Word: "ἀγάπη", Language: "grc", PartOfSpeech: "noun (f)", Definition: "Koine Greek 'agape': selfless, unconditional, sacrificial love."},
	{Word: "agape", Language: "grc", PartOfSpeech: "noun (f)", Definition: "Transliteration of ἀγάπη — selfless, unconditional love."},
	{Word: "βίβλος", Language: "grc", PartOfSpeech: "noun (f)", Definition: "Koine/Classical Greek 'biblos': papyrus roll, book, scripture (origin of 'Bible')."},
	{Word: "βιβλίον", Language: "grc", PartOfSpeech: "noun (n)", Definition: "Koine Greek 'biblion': little book, scroll, document."},
	{Word: "γραφή", Language: "grc", PartOfSpeech: "noun (f)", Definition: "Koine Greek 'graphe': writing, scripture, inscription."},
	{Word: "εὐαγγέλιον", Language: "grc", PartOfSpeech: "noun (n)", Definition: "Koine Greek 'euangelion': good news, gospel."},
	{Word: "σοφία", Language: "grc", PartOfSpeech: "noun (f)", Definition: "Greek 'sophia': wisdom, philosophical insight."},
	{Word: "πνεῦμα", Language: "grc", PartOfSpeech: "noun (n)", Definition: "Koine Greek 'pneuma': breath, wind, spirit."},
	{Word: "ψυχή", Language: "grc", PartOfSpeech: "noun (f)", Definition: "Greek 'psyche': soul, life, mind."},
	{Word: "κόσμος", Language: "grc", PartOfSpeech: "noun (m)", Definition: "Greek 'kosmos': ordered universe, world, adornment."},
	{Word: "χρόνος", Language: "grc", PartOfSpeech: "noun (m)", Definition: "Greek 'chronos': sequential, measurable clock time."},
	{Word: "καιρός", Language: "grc", PartOfSpeech: "noun (m)", Definition: "Greek 'kairos': the opportune, decisive, or appointed moment in time."},
	{Word: "ἀλήθεια", Language: "grc", PartOfSpeech: "noun (f)", Definition: "Koine Greek 'aletheia': truth, unconcealed reality."},
	{Word: "χάρις", Language: "grc", PartOfSpeech: "noun (f)", Definition: "Koine Greek 'charis': grace, favour, gratitude, beauty."},
	{Word: "βιβλίο", Language: "el", PartOfSpeech: "noun (n)", Definition: "Modern (Monotonic) Greek 'vivlio': book."},
	{Word: "λέξη", Language: "el", PartOfSpeech: "noun (f)", Definition: "Modern Greek 'lexi': word."},
	{Word: "καλημέρα", Language: "el", PartOfSpeech: "interj", Definition: "Modern Greek 'kalimera': good morning!"},
	{Word: "ευχαριστώ", Language: "el", PartOfSpeech: "verb", Definition: "Modern Greek 'efcharisto': thank you."},
}

var (
	multiLangByWord     map[string]MultiLangEntry
	multiLangByLangWord map[string]map[string]MultiLangEntry
)

func init() {
	multiLangByWord = make(map[string]MultiLangEntry, len(multiLangLexicon))
	multiLangByLangWord = make(map[string]map[string]MultiLangEntry, 12)
	addLangEntry := func(langKey, wordKey string, e MultiLangEntry) {
		if multiLangByLangWord[langKey] == nil {
			multiLangByLangWord[langKey] = make(map[string]MultiLangEntry)
		}
		if _, exists := multiLangByLangWord[langKey][wordKey]; !exists {
			multiLangByLangWord[langKey][wordKey] = e
		}
	}
	for _, e := range multiLangLexicon {
		key := strings.ToLower(e.Word)
		if _, exists := multiLangByWord[key]; !exists {
			multiLangByWord[key] = e
		}
		lk := strings.ToLower(e.Language)
		addLangEntry(lk, key, e)
		if strings.HasPrefix(lk, "en-") {
			addLangEntry("en", key, e)
		}
	}
}

// SearchLexicon filters the built-in multi-language & English publishing dictionaries by language and query.
func SearchLexicon(lang, query string) []MultiLangEntry {
	q := strings.ToLower(strings.TrimSpace(query))
	l := strings.ToLower(strings.TrimSpace(lang))
	out := make([]MultiLangEntry, 0, 64)

	if l == "" || l == "all" || l == "en" || l == "en-gb" || l == "en-us" {
		if l == "" || l == "all" || l == "en" {
			for w, e := range builtIn {
				if q == "" || strings.Contains(w, q) || strings.Contains(strings.ToLower(e.def), q) {
					out = append(out, MultiLangEntry{
						Word:         w,
						Language:     "en",
						PartOfSpeech: e.pos,
						Definition:   e.def,
					})
				}
			}
		}
	}

	if l == "eo" {
		eoItems := SearchEsperantoVortaro(query, 250)
		seenEO := make(map[string]bool, len(eoItems))
		for _, it := range eoItems {
			seenEO[strings.ToLower(it.Word)] = true
		}
		for _, e := range multiLangLexicon {
			if strings.ToLower(e.Language) != "eo" {
				continue
			}
			if seenEO[strings.ToLower(e.Word)] {
				continue
			}
			if q == "" || strings.Contains(strings.ToLower(e.Word), q) || strings.Contains(strings.ToLower(e.Definition), q) || strings.Contains(strings.ToLower(e.Variant), q) {
				if IsUnuaLibroWord(e.Word) || AnalyzeEsperantoWord(e.Word).UnuaLibro {
					e.UnuaLibro = true
				}
				eoItems = append(eoItems, e)
			}
		}
		if len(eoItems) > 250 {
			return eoItems[:250]
		}
		return eoItems
	}

	// Dedicated Original Zamenhof Unua Libro (1887) Vortaro filter
	if l == "eo-1887" {
		items := SearchUnuaLibroVortaro(query, 1000)
		sort.SliceStable(items, func(i, j int) bool {
			return strings.ToLower(items[i].Word) < strings.ToLower(items[j].Word)
		})
		return items
	}

	// Dedicated Complete 1905 Fundamento Universala Vortaro filter
	if l == "eo-1905" {
		items := SearchUniversalaVortaro1905(query, 600)
		sort.SliceStable(items, func(i, j int) bool {
			return strings.ToLower(items[i].Word) < strings.ToLower(items[j].Word)
		})
		return items
	}

	// Dedicated Modern Esperanto Vocabulary & Phrases filter
	if l == "eo-modern" {
		items := SearchModernEsperantoPhrases(query, 400)
		sort.SliceStable(items, func(i, j int) bool {
			return strings.ToLower(items[i].Word) < strings.ToLower(items[j].Word)
		})
		return items
	}

	// Include full Esperanto Vortaro + predictive hits when searching "all"
	if l == "" || l == "all" {
		eoLimit := 60
		if q != "" {
			eoLimit = 120
		}
		eoItems := SearchEsperantoVortaro(query, eoLimit)
		out = append(out, eoItems...)
	}

	for _, e := range multiLangLexicon {
		if l != "" && l != "all" && strings.ToLower(e.Language) != l {
			if !(l == "el" && e.Language == "grc") && !(l == "en" && (e.Language == "en-GB" || e.Language == "en-US")) {
				continue
			}
		}
		if e.Language == "eo" && !e.UnuaLibro {
			if IsUnuaLibroWord(e.Word) || AnalyzeEsperantoWord(e.Word).UnuaLibro {
				e.UnuaLibro = true
			}
		}
		if q == "" || strings.Contains(strings.ToLower(e.Word), q) || strings.Contains(strings.ToLower(e.Definition), q) || strings.Contains(strings.ToLower(e.Variant), q) {
			out = append(out, e)
		}
	}

	// Keep predictive Esperanto match pinned at the very top when searching All with a query
	sort.SliceStable(out, func(i, j int) bool {
		pi := strings.HasPrefix(out[i].Variant, "Predictive")
		pj := strings.HasPrefix(out[j].Variant, "Predictive")
		if pi != pj {
			return pi
		}
		if out[i].Language != out[j].Language {
			return out[i].Language < out[j].Language
		}
		return strings.ToLower(out[i].Word) < strings.ToLower(out[j].Word)
	})
	if len(out) > 250 {
		return out[:250]
	}
	return out
}

func esperantoStemCandidates(w string) []string {
	var out []string
	// Strip accusative -n and plural -j
	base := strings.TrimSuffix(w, "jn")
	if base != w {
		out = append(out, base)
	}
	base2 := strings.TrimSuffix(w, "n")
	if base2 != w {
		out = append(out, base2)
	}
	base3 := strings.TrimSuffix(w, "j")
	if base3 != w {
		out = append(out, base3)
	}
	// Verb tenses (-as, -is, -os, -us, -u) -> infinitive -i
	for _, suf := range []string{"as", "is", "os", "us", "u"} {
		if strings.HasSuffix(w, suf) && len(w) > len(suf)+2 {
			out = append(out, w[:len(w)-len(suf)]+"i")
		}
	}
	return out
}

var (
	reDictStripStyleScript = regexp.MustCompile(`(?is)<(script|style)[^>]*>.*?</(script|style)>`)
	reDictStripTags        = regexp.MustCompile(`<[^>]+>`)
	reDictWord             = regexp.MustCompile(`[\p{L}][\p{L}'’-]{3,}`)
)

// ImportEPUBVocabulary scans a folder of .epub files (or a single .epub) and indexes
// literary vocabulary words into SQLite's custom_dictionary with source context.
func ImportEPUBVocabulary(store *db.Store, pathOrDir string, maxNewWords int) (int, int, error) {
	if store == nil {
		return 0, 0, fmt.Errorf("database store unavailable")
	}
	if maxNewWords <= 0 {
		maxNewWords = 1500
	}
	info, err := os.Stat(pathOrDir)
	if err != nil {
		return 0, 0, err
	}
	var epubs []string
	if info.IsDir() {
		_ = filepath.WalkDir(pathOrDir, func(p string, d fs.DirEntry, err error) error {
			if err == nil && !d.IsDir() && strings.EqualFold(filepath.Ext(p), ".epub") {
				epubs = append(epubs, p)
			}
			return nil
		})
	} else if strings.EqualFold(filepath.Ext(pathOrDir), ".epub") {
		epubs = append(epubs, pathOrDir)
	}
	if len(epubs) == 0 {
		return 0, 0, fmt.Errorf("no .epub files found at %s", pathOrDir)
	}

	added := 0
	seen := make(map[string]bool)
	for _, ep := range epubs {
		if added >= maxNewWords {
			break
		}
		zr, zerr := zip.OpenReader(ep)
		if zerr != nil {
			continue
		}
		bookLabel := strings.TrimSuffix(filepath.Base(ep), filepath.Ext(ep))
		for _, f := range zr.File {
			if added >= maxNewWords {
				break
			}
			ext := strings.ToLower(filepath.Ext(f.Name))
			if ext != ".xhtml" && ext != ".html" && ext != ".htm" {
				continue
			}
			rc, oerr := f.Open()
			if oerr != nil {
				continue
			}
			raw, _ := io.ReadAll(io.LimitReader(rc, 2*1024*1024))
			_ = rc.Close()

			plain := reDictStripTags.ReplaceAllString(reDictStripStyleScript.ReplaceAllString(string(raw), " "), " ")
			for _, m := range reDictWord.FindAllString(plain, -1) {
				if added >= maxNewWords {
					break
				}
				w := strings.ToLower(strings.TrimFunc(m, func(r rune) bool { return !unicode.IsLetter(r) }))
				if len(w) < 5 || seen[w] {
					continue
				}
				seen[w] = true
				if _, ok := builtIn[w]; ok {
					continue
				}
				if _, ok := multiLangByWord[w]; ok {
					continue
				}
				if _, exists := store.LookupCustomWord(w); exists {
					continue
				}
				if err := store.SaveCustomWord(w, "corpus", fmt.Sprintf("Indexed from EPUB corpus (%s). Edit to add a custom glossary definition.", bookLabel)); err == nil {
					added++
				}
			}
		}
		_ = zr.Close()
	}
	return len(epubs), added, nil
}
