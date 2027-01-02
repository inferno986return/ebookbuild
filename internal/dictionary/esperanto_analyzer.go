package dictionary

import (
	"fmt"
	"math"
	"strings"
)

// EsperantoMorpheme represents a single prefix, root, linking vowel, suffix, or grammatical ending.
type EsperantoMorpheme struct {
	Form  string `json:"form"`
	Kind  string `json:"kind"` // prefix | root | link | suffix | ending | correlative | particle | unknown
	Gloss string `json:"gloss"`
	Tag   string `json:"tag,omitempty"`
}

// EsperantoAnalysis holds the full predictive morphological breakdown and synthesized English meaning.
type EsperantoAnalysis struct {
	Input             string              `json:"input"`
	Normalized        string              `json:"normalized"`
	Recognized        bool                `json:"recognized"`
	Partial           bool                `json:"partial"`
	UnuaLibro         bool                `json:"unuaLibro"`
	UniversalaVortaro bool                `json:"universalaVortaro"`
	Category          string              `json:"category,omitempty"`
	Confidence        float64             `json:"confidence"`
	Mode              string              `json:"mode"` // exact | phrase | correlative | agglutinated | affixed | partial | unknown
	PartOfSpeech      string              `json:"partOfSpeech"`
	GrammarNote       string              `json:"grammarNote"`
	Predicted         string              `json:"predicted"`
	Breakdown         string              `json:"breakdown"`
	Morphemes         []EsperantoMorpheme `json:"morphemes"`
}

type eoEndingSpec struct {
	Form  string
	POS   string
	Gloss string
	Note  string
}

var eoEndings = []eoEndingSpec{
	// Longest endings first
	{Form: "ojn", POS: "noun", Gloss: "plural accusative noun", Note: "plural (-j) accusative (-n) noun (-o)"},
	{Form: "ajn", POS: "adjective", Gloss: "plural accusative adjective", Note: "plural (-j) accusative (-n) adjective (-a)"},
	{Form: "oj", POS: "noun", Gloss: "plural noun", Note: "plural (-j) noun (-o)"},
	{Form: "on", POS: "noun", Gloss: "accusative noun", Note: "accusative (-n) noun (-o)"},
	{Form: "aj", POS: "adjective", Gloss: "plural adjective", Note: "plural (-j) adjective (-a)"},
	{Form: "an", POS: "adjective", Gloss: "accusative adjective", Note: "accusative (-n) adjective (-a)"},
	{Form: "en", POS: "adverb", Gloss: "directional adverb", Note: "adverb (-e) showing motion toward (-n)"},
	{Form: "as", POS: "verb", Gloss: "present tense verb", Note: "present tense (-as)"},
	{Form: "is", POS: "verb", Gloss: "past tense verb", Note: "past tense (-is)"},
	{Form: "os", POS: "verb", Gloss: "future tense verb", Note: "future tense (-os)"},
	{Form: "us", POS: "verb", Gloss: "conditional verb", Note: "conditional mood (-us, 'would ...')"},
	{Form: "o", POS: "noun", Gloss: "noun", Note: "singular nominative noun (-o)"},
	{Form: "a", POS: "adjective", Gloss: "adjective", Note: "singular nominative adjective (-a)"},
	{Form: "e", POS: "adverb", Gloss: "adverb", Note: "derived adverb (-e)"},
	{Form: "i", POS: "verb", Gloss: "infinitive verb", Note: "infinitive verb (-i, 'to ...')"},
	{Form: "u", POS: "verb", Gloss: "imperative / volitive verb", Note: "imperative / volitive (-u)"},
}

// NormalizeEsperanto converts Esperanto X-system digraphs (cx, gx, hx, jx, sx, ux)
// to standard Unicode Esperanto letters (ĉ, ĝ, ĥ, ĵ, ŝ, ŭ) and lowercases the input.
func NormalizeEsperanto(raw string) string {
	s := strings.ToLower(strings.TrimSpace(raw))
	s = strings.Trim(s, ".,;:!?\"'()[]{}«»“”‘’")
	// Convert X-system (safe because 'x' does not exist in the Esperanto alphabet)
	replacer := strings.NewReplacer(
		"cx", "ĉ",
		"gx", "ĝ",
		"hx", "ĥ",
		"jx", "ĵ",
		"sx", "ŝ",
		"ux", "ŭ",
	)
	return replacer.Replace(s)
}

// NormalizeEsperantoHSystem converts Zamenhof's Fundamento H-system digraphs
// (ch, gh, hh, jh, sh, plus au/eu -> aŭ/eŭ) into canonical Unicode Esperanto.
func NormalizeEsperantoHSystem(norm string) string {
	hRep := strings.NewReplacer(
		"ch", "ĉ",
		"gh", "ĝ",
		"hh", "ĥ",
		"jh", "ĵ",
		"sh", "ŝ",
		"au", "aŭ",
		"eu", "eŭ",
	)
	return hRep.Replace(norm)
}

// AnalyzeEsperantoWord performs full predictive morphological analysis across
// exact roots, correlatives, stacked prefixes, stacked suffixes, and arbitrary agglutination.
// Supports Unicode, X-system (cx/gx/hx/jx/sx/ux), and Fundamento H-system (ch/gh/hh/jh/sh).
func tagUnuaLibro(an *EsperantoAnalysis) {
	if an == nil || !an.Recognized {
		return
	}
	if IsUnuaLibroWord(an.Normalized) {
		an.UnuaLibro = true
	}
	if IsUniversalaVortaroWord(an.Normalized) {
		an.UniversalaVortaro = true
	}
	hasLexical := false
	allUnua := true
	allUV := true
	for _, m := range an.Morphemes {
		if m.Kind == "root" || m.Kind == "particle" || m.Kind == "correlative" {
			hasLexical = true
			cleanForm := strings.Trim(strings.ToLower(m.Form), "-’'")
			if !eoUnuaLibroSet[cleanForm] {
				allUnua = false
			}
			if !eoUV1905Set[cleanForm] {
				allUV = false
			}
		}
	}
	if hasLexical && allUnua {
		an.UnuaLibro = true
	}
	if hasLexical && allUV {
		an.UniversalaVortaro = true
	}
}

func AnalyzeEsperantoWord(rawWord string) EsperantoAnalysis {
	norm := NormalizeEsperanto(rawWord)
	// Direct lookup for curated multi-word Esperanto idioms & conversational phrases
	if strings.Contains(norm, " ") {
		if phr, ok := eoPhraseByNorm[norm]; ok {
			return EsperantoAnalysis{
				Input:        strings.TrimSpace(rawWord),
				Normalized:   phr.Headword,
				Recognized:   true,
				Category:     phr.Category,
				Confidence:   1.0,
				Mode:         "exact",
				PartOfSpeech: phr.POS,
				GrammarNote:  "Modern Esperanto / Esperantujo phrase",
				Predicted:    phr.Gloss,
				Breakdown:    phr.Headword,
				Morphemes:    []EsperantoMorpheme{{Form: phr.Headword, Kind: "particle", Gloss: phr.Gloss}},
			}
		}
	}
	res := analyzeNormalizedEsperanto(rawWord, norm)
	if res.Recognized {
		tagUnuaLibro(&res)
		return res
	}
	// Single-word modern Esperanto idioms / cultural terms fallback (when not already agglutinated)
	if phr, ok := eoPhraseByNorm[norm]; ok {
		return EsperantoAnalysis{
			Input:        strings.TrimSpace(rawWord),
			Normalized:   phr.Headword,
			Recognized:   true,
			Category:     phr.Category,
			Confidence:   1.0,
			Mode:         "exact",
			PartOfSpeech: phr.POS,
			GrammarNote:  "Modern Esperanto / Esperantujo term",
			Predicted:    phr.Gloss,
			Breakdown:    phr.Headword,
			Morphemes:    []EsperantoMorpheme{{Form: phr.Headword, Kind: "root", Gloss: phr.Gloss}},
		}
	}
	// Safe H-system fallback (only tried if direct Unicode/X-system parse did not fully match,
	// so genuine compounds like flug+haveno are never mangled into fluĝaveno!).
	hNorm := NormalizeEsperantoHSystem(norm)
	if hNorm != norm {
		hRes := analyzeNormalizedEsperanto(rawWord, hNorm)
		if hRes.Recognized || (!res.Partial && hRes.Partial) {
			tagUnuaLibro(&hRes)
			return hRes
		}
	}
	tagUnuaLibro(&res)
	return res
}

func analyzeNormalizedEsperanto(rawWord, norm string) EsperantoAnalysis {
	res := EsperantoAnalysis{
		Input:      strings.TrimSpace(rawWord),
		Normalized: norm,
	}
	if norm == "" {
		res.Mode = "unknown"
		return res
	}

	// Handle poetic elision (e.g., l' or esper')
	elidedNoun := false
	if strings.HasSuffix(norm, "'") || strings.HasSuffix(norm, "’") {
		trimmed := strings.TrimRight(norm, "'’")
		if trimmed == "l" {
			return EsperantoAnalysis{
				Input:        rawWord,
				Normalized:   "l’",
				Recognized:   true,
				Confidence:   1.0,
				Mode:         "exact",
				PartOfSpeech: "article",
				GrammarNote:  "poetic elision of definite article 'la' (Rule 16)",
				Predicted:    "the (elided)",
				Breakdown:    "l’ (la)",
				Morphemes:    []EsperantoMorpheme{{Form: "l’", Kind: "particle", Gloss: "the (elided 'la')"}},
			}
		}
		if len([]rune(trimmed)) >= 2 {
			norm = trimmed + "o"
			elidedNoun = true
		}
	}

	// 1. Exact standalone word / particle / pronoun / preposition / correlative (plus -j/-n inflections)
	if a, ok := matchStandaloneOrCorrelative(rawWord, norm); ok {
		return a
	}

	// 2. Strip grammatical ending
	var ending *eoEndingSpec
	stem := norm
	runes := []rune(norm)
	for i := range eoEndings {
		e := eoEndings[i]
		eRunes := []rune(e.Form)
		if len(runes) > len(eRunes) && strings.HasSuffix(norm, e.Form) {
			candStem := string(runes[:len(runes)-len(eRunes)])
			if len([]rune(candStem)) >= 2 {
				ending = &e
				stem = candStem
				break
			}
		}
	}

	// 3. Exact single root + grammatical ending?
	if ending != nil {
		if r, ok := eoRoots[stem]; ok {
			morphs := []EsperantoMorpheme{
				{Form: r.Root, Kind: "root", Gloss: r.Gloss, Tag: r.Tag},
				{Form: "-" + ending.Form, Kind: "ending", Gloss: ending.Gloss},
			}
			pred := inflectSingleRootGloss(r, *ending)
			note := ending.Note
			if elidedNoun {
				note = "poetic elision of -o (Rule 16)"
			}
			return EsperantoAnalysis{
				Input:        rawWord,
				Normalized:   norm,
				Recognized:   true,
				Confidence:   1.0,
				Mode:         "exact",
				PartOfSpeech: ending.POS,
				GrammarNote:  note,
				Predicted:    pred,
				Breakdown:    formatMorphemeBreakdown(morphs),
				Morphemes:    morphs,
			}
		}
	}

	// 4. Full Dynamic-Programming Agglutinative & Affix Segmentation
	if ending != nil {
		if morphs, ok := segmentEsperantoStemDP(stem); ok {
			fullMorphs := append(morphs, EsperantoMorpheme{
				Form:  "-" + ending.Form,
				Kind:  "ending",
				Gloss: ending.Gloss,
			})
			rootCount := 0
			for _, m := range morphs {
				if m.Kind == "root" {
					rootCount++
				}
			}
			mode := "affixed"
			if rootCount >= 2 {
				mode = "agglutinated"
			}
			pred := synthesizeEnglishGloss(morphs, *ending)
			note := ending.Note
			if elidedNoun {
				note = "poetic elision of -o (Rule 16)"
			}
			return EsperantoAnalysis{
				Input:        rawWord,
				Normalized:   norm,
				Recognized:   true,
				Confidence:   0.92,
				Mode:         mode,
				PartOfSpeech: ending.POS,
				GrammarNote:  note,
				Predicted:    pred,
				Breakdown:    formatMorphemeBreakdown(fullMorphs),
				Morphemes:    fullMorphs,
			}
		}
	}

	// 5. Partial / Unrecognised-Root Predictive Fallback:
	// Even when the core root is an unfamiliar neologism or proper noun, peel valid
	// leading prefixes, trailing suffixes, and the grammatical ending transparently!
	if ending != nil {
		if morphs, ok := peelAffixesPartial(stem); ok {
			fullMorphs := append(morphs, EsperantoMorpheme{
				Form:  "-" + ending.Form,
				Kind:  "ending",
				Gloss: ending.Gloss,
			})
			pred := synthesizeEnglishGloss(morphs, *ending) + " (predicted from affixes)"
			return EsperantoAnalysis{
				Input:        rawWord,
				Normalized:   norm,
				Recognized:   false,
				Partial:      true,
				Confidence:   0.55,
				Mode:         "partial",
				PartOfSpeech: ending.POS,
				GrammarNote:  ending.Note,
				Predicted:    pred,
				Breakdown:    formatMorphemeBreakdown(fullMorphs),
				Morphemes:    fullMorphs,
			}
		}
	}

	res.Mode = "unknown"
	return res
}

func matchStandaloneOrCorrelative(rawWord, norm string) (EsperantoAnalysis, bool) {
	if s, ok := eoStandalone[norm]; ok {
		mode := "exact"
		kind := "particle"
		if strings.Contains(s.Gloss, "[correlative:") {
			mode = "correlative"
			kind = "correlative"
		}
		m := []EsperantoMorpheme{{Form: norm, Kind: kind, Gloss: s.Gloss}}
		return EsperantoAnalysis{
			Input:        rawWord,
			Normalized:   norm,
			Recognized:   true,
			Confidence:   1.0,
			Mode:         mode,
			PartOfSpeech: eoPOSLabel(s.POS),
			GrammarNote:  "invariable / standalone word",
			Predicted:    s.Gloss,
			Breakdown:    norm,
			Morphemes:    m,
		}, true
	}

	// Inflected pronouns (min, vin, lin, ŝin, ĝin, sin, nin, ilin, mia/miaj/mian/miajn)
	// and inflected correlatives (kion, kiuj, kiujn, tiaj, tien, ĉion, nenion, etc.)
	for _, suf := range []struct {
		form string
		note string
	}{
		{"jn", "plural accusative (-jn)"},
		{"j", "plural (-j)"},
		{"n", "accusative / directional (-n)"},
	} {
		if strings.HasSuffix(norm, suf.form) && len(norm) > len(suf.form)+1 {
			base := strings.TrimSuffix(norm, suf.form)
			if s, ok := eoStandalone[base]; ok {
				// Only pronouns & correlatives ending in -u/-o/-a/-e/-i take -j/-n
				if s.POS == "pron" || strings.Contains(s.Gloss, "[correlative:") {
					m := []EsperantoMorpheme{
						{Form: base, Kind: "correlative", Gloss: s.Gloss},
						{Form: "-" + suf.form, Kind: "ending", Gloss: suf.note},
					}
					return EsperantoAnalysis{
						Input:        rawWord,
						Normalized:   norm,
						Recognized:   true,
						Confidence:   0.98,
						Mode:         "correlative",
						PartOfSpeech: eoPOSLabel(s.POS),
						GrammarNote:  suf.note,
						Predicted:    s.Gloss + " [" + suf.note + "]",
						Breakdown:    formatMorphemeBreakdown(m),
						Morphemes:    m,
					}, true
				}
			}
		}
	}

	// Possessive pronouns: mia, via, lia, ŝia, ĝia, sia, nia, ilia (+ j/n)
	possMap := map[string]string{
		"mi": "my", "vi": "your", "li": "his", "ŝi": "her",
		"ĝi": "its", "si": "one's own", "ni": "our", "ili": "their",
	}
	for _, suf := range []struct{ f, note string }{
		{"ajn", "plural accusative possessive"},
		{"aj", "plural possessive"},
		{"an", "accusative possessive"},
		{"a", "possessive adjective"},
	} {
		if strings.HasSuffix(norm, suf.f) {
			base := strings.TrimSuffix(norm, suf.f)
			if gloss, ok := possMap[base]; ok {
				m := []EsperantoMorpheme{
					{Form: base, Kind: "particle", Gloss: eoStandalone[base].Gloss},
					{Form: "-" + suf.f, Kind: "ending", Gloss: suf.note},
				}
				return EsperantoAnalysis{
					Input:        rawWord,
					Normalized:   norm,
					Recognized:   true,
					Confidence:   1.0,
					Mode:         "exact",
					PartOfSpeech: "adjective",
					GrammarNote:  suf.note,
					Predicted:    gloss,
					Breakdown:    formatMorphemeBreakdown(m),
					Morphemes:    m,
				}, true
			}
		}
	}

	return EsperantoAnalysis{}, false
}

// segmentEsperantoStemDP uses dynamic programming over rune indices to find the
// lowest-cost valid segmentation of an Esperanto stem into prefixes, roots,
// linking vowels, and suffixes.
func segmentEsperantoStemDP(stem string) ([]EsperantoMorpheme, bool) {
	runes := []rune(stem)
	n := len(runes)
	if n < 2 {
		return nil, false
	}

	type stateKey struct {
		pos      int
		hasRoot  bool
		lastKind string // "", "prefix", "root", "suffix", "link"
	}
	type dpNode struct {
		cost   float64
		morphs []EsperantoMorpheme
	}

	// Memoized table per position
	layers := make([]map[stateKey]dpNode, n+1)
	for i := range layers {
		layers[i] = make(map[stateKey]dpNode)
	}
	layers[0][stateKey{pos: 0, hasRoot: false, lastKind: ""}] = dpNode{cost: 0}

	relax := func(nextPos int, key stateKey, cost float64, morphs []EsperantoMorpheme) {
		if existing, ok := layers[nextPos][key]; !ok || cost < existing.cost {
			cp := make([]EsperantoMorpheme, len(morphs))
			copy(cp, morphs)
			layers[nextPos][key] = dpNode{cost: cost, morphs: cp}
		}
	}

	for pos := 0; pos < n; pos++ {
		if len(layers[pos]) == 0 {
			continue
		}
		for st, node := range layers[pos] {
			// Limit absurdly long fragment chains
			if len(node.morphs) >= 9 {
				continue
			}

			// 1. Linking vowel (o, a, e, i) ONLY between a root/suffix and a following root/prefix (never trailing)
			if st.hasRoot && (st.lastKind == "root" || st.lastKind == "suffix") && pos+3 <= n {
				ch := string(runes[pos])
				if ch == "o" || ch == "a" || ch == "e" || ch == "i" {
					nextMorphs := append(append([]EsperantoMorpheme{}, node.morphs...), EsperantoMorpheme{
						Form:  ch,
						Kind:  "link",
						Gloss: "linking vowel",
					})
					relax(pos+1, stateKey{pos: pos + 1, hasRoot: true, lastKind: "link"}, node.cost+0.65, nextMorphs)
				}
			}

			// 2. Try matching prefixes, roots, and suffixes starting at pos
			maxLen := n - pos
			if maxLen > 14 {
				maxLen = 14
			}
			for l := 2; l <= maxLen; l++ {
				sub := string(runes[pos : pos+l])

				// A. Root match (allowed anywhere, but prefer trailing suffixes over root-after-suffix)
				if r, ok := eoRoots[sub]; ok {
					// Slight penalty on very short 2-rune roots so real longer roots/affixes win
					rcost := 1.0 - 0.06*float64(l)
					if l == 2 {
						rcost += 0.6
					}
					if st.lastKind == "suffix" {
						rcost += 0.85
					}
					nextMorphs := append(append([]EsperantoMorpheme{}, node.morphs...), EsperantoMorpheme{
						Form:  r.Root,
						Kind:  "root",
						Gloss: r.Gloss,
						Tag:   r.Tag,
					})
					relax(pos+l, stateKey{pos: pos + l, hasRoot: true, lastKind: "root"}, node.cost+rcost, nextMorphs)
				}

				// B. Prefix match (must leave at least 2 runes after prefix; not right after a linking vowel unless compound)
				if pos+l+2 <= n {
					if p, ok := eoPrefixMap[sub]; ok {
						// Avoid stacking the exact same prefix twice in a row (e.g. mal-mal)
						if len(node.morphs) > 0 && node.morphs[len(node.morphs)-1].Kind == "prefix" && node.morphs[len(node.morphs)-1].Form == p.Form+"-" {
							continue
						}
						pcost := 1.35
						if !p.Official {
							pcost = 1.95
							if l == 2 {
								pcost = 2.45
							}
						}
						nextMorphs := append(append([]EsperantoMorpheme{}, node.morphs...), EsperantoMorpheme{
							Form:  p.Form + "-",
							Kind:  "prefix",
							Gloss: p.Meaning,
						})
						relax(pos+l, stateKey{pos: pos + l, hasRoot: st.hasRoot, lastKind: "prefix"}, node.cost+pcost, nextMorphs)
					}
				}

				// C. Suffix match (only after at least one root, never right after a prefix or linking vowel)
				if st.hasRoot && (st.lastKind == "root" || st.lastKind == "suffix") {
					if s, ok := eoSuffixMap[sub]; ok {
						// Avoid duplicate consecutive identical suffixes
						if len(node.morphs) > 0 && node.morphs[len(node.morphs)-1].Kind == "suffix" && node.morphs[len(node.morphs)-1].Form == "-"+s.Form+"-" {
							continue
						}
						scost := 1.15
						if l == 2 {
							scost = 1.25
						}
						nextMorphs := append(append([]EsperantoMorpheme{}, node.morphs...), EsperantoMorpheme{
							Form:  "-" + s.Form + "-",
							Kind:  "suffix",
							Gloss: s.Meaning,
						})
						relax(pos+l, stateKey{pos: pos + l, hasRoot: true, lastKind: "suffix"}, node.cost+scost, nextMorphs)
					}
				}
			}
		}
	}

	bestCost := math.MaxFloat64
	var best []EsperantoMorpheme
	for st, node := range layers[n] {
		if !st.hasRoot || st.lastKind == "prefix" || st.lastKind == "link" {
			continue
		}
		if node.cost < bestCost {
			bestCost = node.cost
			best = node.morphs
		}
	}
	if best == nil {
		return nil, false
	}
	return best, true
}

// peelAffixesPartial peels leading official/productive prefixes and trailing official suffixes
// around an unrecognised root so coined/rare Esperanto words still yield a helpful prediction.
func peelAffixesPartial(stem string) ([]EsperantoMorpheme, bool) {
	rem := stem
	var prefixes []EsperantoMorpheme
	var suffixes []EsperantoMorpheme

	// Peel up to 2 prefixes (longest first, requiring >= 3 runes remaining)
	for round := 0; round < 2; round++ {
		matched := false
		remRunes := []rune(rem)
		for l := 6; l >= 2; l-- {
			if len(remRunes)-l < 3 {
				continue
			}
			cand := string(remRunes[:l])
			if p, ok := eoPrefixMap[cand]; ok && (p.Official || l >= 3) {
				prefixes = append(prefixes, EsperantoMorpheme{Form: p.Form + "-", Kind: "prefix", Gloss: p.Meaning})
				rem = string(remRunes[l:])
				matched = true
				break
			}
		}
		if !matched {
			break
		}
	}

	// Peel up to 3 trailing suffixes (longest first, requiring >= 2 runes remaining)
	for round := 0; round < 3; round++ {
		matched := false
		remRunes := []rune(rem)
		for l := 4; l >= 2; l-- {
			if len(remRunes)-l < 2 {
				continue
			}
			cand := string(remRunes[len(remRunes)-l:])
			if s, ok := eoSuffixMap[cand]; ok && s.Official {
				suffixes = append([]EsperantoMorpheme{{Form: "-" + s.Form + "-", Kind: "suffix", Gloss: s.Meaning}}, suffixes...)
				rem = string(remRunes[:len(remRunes)-l])
				matched = true
				break
			}
		}
		if !matched {
			break
		}
	}

	if len(prefixes) == 0 && len(suffixes) == 0 {
		return nil, false
	}
	// Check if remaining core actually became a known root!
	coreKind := "unknown"
	coreGloss := fmt.Sprintf("unrecognised root '%s'", rem)
	coreTag := ""
	if r, ok := eoRoots[rem]; ok {
		coreKind = "root"
		coreGloss = r.Gloss
		coreTag = r.Tag
	}
	out := make([]EsperantoMorpheme, 0, len(prefixes)+1+len(suffixes))
	out = append(out, prefixes...)
	out = append(out, EsperantoMorpheme{Form: rem, Kind: coreKind, Gloss: coreGloss, Tag: coreTag})
	out = append(out, suffixes...)
	return out, true
}

func primaryGloss(g string) string {
	if idx := strings.IndexByte(g, ','); idx > 0 {
		return strings.TrimSpace(g[:idx])
	}
	return strings.TrimSpace(g)
}

func inflectSingleRootGloss(r eoRootInfo, end eoEndingSpec) string {
	base := primaryGloss(r.Gloss)
	switch end.Form {
	case "oj", "ojn":
		return pluralizeEnglish(base) + " (" + end.Gloss + ")"
	case "i":
		if r.POS == "v" {
			return "to " + base
		}
		return "to " + base + " (verb from '" + base + "')"
	case "as":
		return base + "s / is " + gerundEnglish(base) + " (present)"
	case "is":
		return base + "ed (past tense)"
	case "os":
		return "will " + base + " (future)"
	case "us":
		return "would " + base + " (conditional)"
	case "u":
		return base + "! (imperative)"
	case "e", "en":
		if r.POS == "a" {
			return base + "ly (adverb)"
		}
		return r.Gloss + " (" + end.Gloss + ")"
	default:
		if r.Gloss != base {
			return r.Gloss
		}
		return base
	}
}

// synthesizeEnglishGloss composes natural human English meanings from the parsed
// prefixes, roots, and suffixes (handling agglutination such as pom+arb+-ar-+o -> "apple orchard").
// Curated rich definitions + closest standard Esperanto variants for constructed/affixed words
// (e.g. sablaĵo -> plaĝo / sablejo / duno; malgranda -> eta; flugmaŝino -> aviadilo).
var eoConstructedHints = map[string]string{
	"sablaĵo":      "sandy thing, stretch of sand, or sandbank (constructed from sabl- “sand” + -aĵ- “concrete thing/substance”) — closest standard Esperanto words: plaĝo (beach), sablejo (sandpit/sandbank), duno (sand dune)",
	"sablejo":      "sandpit, sandbank, or sandy place (sabl- “sand” + -ej- “place”) — compare plaĝo (beach), sablaĵo (sandy thing)",
	"sablujo":      "sandbox / sand container (sabl- “sand” + -uj- “container”) — compare sablejo (sandpit)",
	"akvejo":       "body of water, basin, or watering place (akv- “water” + -ej- “place”) — closest standard words: lago (lake), lageto (pond), baseno (pool/basin)",
	"arbejo":       "tree nursery or wooded spot (arb- “tree” + -ej- “place”) — closest standard word: arbaro (forest/woods), arbokulturejo (tree nursery)",
	"malgranda":    "small, little (literal opposite of granda “big”) — closest concise standard synonym: eta (tiny/small)",
	"malnova":      "old, not new (literal opposite of nova “new”) — compare antikva (ancient/antique), aĝa (aged/old in years)",
	"malbona":      "bad, poor (literal opposite of bona “good”) — compare fia (vile/shameful), aĉa (awful/wretched)",
	"malrapida":    "slow (literal opposite of rapida “fast”) — closest standard single-root synonym: lanta (slow, literary)",
	"malvarma":     "cold (literal opposite of varma “warm”) — closest standard single-root synonym: frida (chilly/cold)",
	"mallonga":     "short (literal opposite of longa “long”) — closest standard single-root synonym: kurta (short, concise)",
	"malriĉa":      "poor, impoverished (literal opposite of riĉa “rich”) — closest standard synonym: povra (poor/pitiful)",
	"malfacila":    "difficult, hard (literal opposite of facila “easy”) — compare komplika (complicated), pena (arduous)",
	"malgrasa":     "thin, lean, low-fat (literal opposite of grasa “fat”) — compare magra (lean/gaunt), svelta (slender)",
	"maldika":      "thin, slender (literal opposite of dika “thick”) — compare svelta (slim), fajna (fine)",
	"malmulta":     "little, few (literal opposite of multa “much/many”) — closest standard literary synonym: poka (few/scant)",
	"malsanulejo":  "hospital (place for sick persons: mal- + san + -ul- + -ej-) — standard everyday Esperanto word (international synonym: hospitalo)",
	"flugmaŝino":   "flying machine / aircraft (flug- + maŝin-) — closest standard modern Esperanto word: aviadilo (aeroplane)",
	"flugaŭto":     "flying car (flug- + aŭt-) — compare aviadilo (aircraft), aŭtomobilo (car)",
	"skribmaŝino":  "typewriter (skrib- “write” + maŝin- “machine”) — closest standard synonym: tajpilo (typewriter)",
	"vortlibro":    "word-book (vort- “word” + libr- “book”) — closest standard Esperanto word: vortaro (dictionary)",
	"dormoĉambro":  "bedroom (dorm- “sleep” + ĉambr- “room”) — compare dormejo (dormitory / sleeping quarters)",
	"manĝoĉambro":  "dining room (manĝ- “eat” + ĉambr- “room”) — compare manĝejo (dining hall / cafeteria)",
	"lumaĵo":       "luminous thing / light fixture (lum- “light” + -aĵ- “thing”) — closest standard word: lampo (lamp), lumilo (lighting device)",
	"manĝaĵo":      "food, dish, something to eat (manĝ- “eat” + -aĵ- “concrete thing”) — standard Esperanto (compare nutraĵo “nourishment”, plado “dish”)",
	"trinkaĵo":     "drink, beverage (trink- “drink” + -aĵ- “thing”) — standard Esperanto (compare drinkaĵo “alcoholic liquor”)",
	"konstruaĵo":   "building, structure, edifice (konstru- “build” + -aĵ- “thing”) — standard Esperanto (compare domo “house”, edifico “edifice”)",
	"skribaĵo":     "piece of writing, document, inscription (skrib- “write” + -aĵ- “thing”) — compare teksto (text), dokumento (document)",
	"novaĵo":       "news item, novelty (nov- “new” + -aĵ- “thing”) — standard Esperanto (plural novaĵoj “news”)",
	"belaĵo":       "something beautiful, a work of beauty (bel- “beautiful” + -aĵ- “thing”) — compare artaĵo (artwork)",
	"dolĉaĵo":      "sweet, confectionery, dessert (dolĉ- “sweet” + -aĵ- “thing”) — standard Esperanto (compare bombono “candy”, deserto “dessert”)",
	"ĉefestro":     "chief leader, supreme boss, head executive (ĉef- “chief” + estr- “leader”) — compare direktoro, prezidanto",
	"estraro":      "board of directors, executive committee, leadership (estr- “leader” + -ar- “group”) — standard Esperanto",
	"arbaro":       "forest, woods (arb- “tree” + -ar- “collection”) — standard Esperanto (compare arbareto “grove/copse”, praarbaro “jungle/primeval forest”)",
	"libraro":      "collection of books, library (libr- “book” + -ar- “collection”) — compare biblioteko (public/institutional library)",
	"librejo":      "bookshop / book room (libr- “book” + -ej- “place”) — compare librovendejo (bookshop), biblioteko (library)",
	"parolmaŝino":  "speaking machine (parol- + maŝin-) — closest standard word: telefono (telephone) or gramofono (phonograph)",
}

func synthesizeEnglishGloss(morphs []EsperantoMorpheme, end eoEndingSpec) string {
	// Check curated rich constructed-word dictionary + closest standard Esperanto variant first!
	var rebuilt strings.Builder
	for _, m := range morphs {
		rebuilt.WriteString(strings.Trim(m.Form, "-"))
	}
	baseNoun := rebuilt.String() + "o"
	baseAdj := rebuilt.String() + "a"
	if hint, ok := eoConstructedHints[baseNoun]; ok {
		return withEndingNote(hint, end)
	}
	if hint, ok := eoConstructedHints[baseAdj]; ok {
		return withEndingNote(hint, end)
	}

	// Collect clean sequence ignoring linking vowels
	var seq []EsperantoMorpheme
	for _, m := range morphs {
		if m.Kind != "link" {
			seq = append(seq, m)
		}
	}
	if len(seq) == 0 {
		return ""
	}

	// Build semantic meaning progressively, respecting head-last compounding & affix scoping
	type phrase struct {
		text string
		tag  string
		root string
	}

	// Check high-value multi-morpheme idiomatic patterns first
	// Pattern A: <fruit> + arb + -ar- -> "<fruit> orchard (collection of <fruit> trees)"
	if len(seq) == 3 && seq[0].Kind == "root" && seq[0].Tag == "fruit" && seq[1].Form == "arb" && seq[2].Form == "-ar-" {
		fruit := primaryGloss(seq[0].Gloss)
		if fruit == "olive" {
			return withEndingNote("olive grove (collection of olive trees)", end)
		}
		return withEndingNote(fmt.Sprintf("%s orchard (collection of %s trees)", fruit, fruit), end)
	}
	// Pattern B: <fruit> + arb -> "<fruit> tree"
	if len(seq) == 2 && seq[0].Kind == "root" && seq[0].Tag == "fruit" && seq[1].Form == "arb" {
		fruit := primaryGloss(seq[0].Gloss)
		return withEndingNote(fmt.Sprintf("%s tree", fruit), end)
	}
	// Pattern C: mal- + san + -ul- + -ej- -> "hospital (place for sick persons)"
	if len(seq) == 4 && seq[0].Form == "mal-" && seq[1].Form == "san" && seq[2].Form == "-ul-" && seq[3].Form == "-ej-" {
		return withEndingNote("hospital (place for sick persons)", end)
	}
	// Pattern D: libr + vend + -ej- -> "bookshop (place for selling books)"
	if len(seq) == 3 && seq[0].Form == "libr" && seq[1].Form == "vend" && seq[2].Form == "-ej-" {
		return withEndingNote("bookshop / bookstore (place for selling books)", end)
	}
	// Pattern E: lern + -ej- + -estr- -> "headmaster / school principal"
	if len(seq) == 3 && seq[0].Form == "lern" && seq[1].Form == "-ej-" && seq[2].Form == "-estr-" {
		return withEndingNote("headmaster / school principal (leader of a school)", end)
	}
	// Pattern F: sam + ide + -an- -> "fellow thinker / fellow Esperantist"
	if len(seq) == 3 && (seq[0].Form == "sam" || seq[0].Form == "sam-") && seq[1].Form == "ide" && seq[2].Form == "-an-" {
		return withEndingNote("fellow thinker / fellow Esperantist (adherent of the same idea)", end)
	}
	// Pattern G: pan + bak + -ej- -> "bakery (place for baking bread)"
	if len(seq) == 3 && seq[0].Form == "pan" && seq[1].Form == "bak" && seq[2].Form == "-ej-" {
		return withEndingNote("bakery (place for baking bread)", end)
	}

	// General compositional fold:
	// First apply prefixes to the immediately following root (e.g. mal- + san -> sick, ek- + mal- + ferm -> suddenly open)
	var units []phrase
	var pendingPrefixes []EsperantoMorpheme

	flushPrefixesOnto := func(p phrase) phrase {
		for i := len(pendingPrefixes) - 1; i >= 0; i-- {
			pre := strings.TrimSuffix(pendingPrefixes[i].Form, "-")
			switch pre {
			case "mal":
				if ant, ok := eoMalAntonyms[p.root]; ok {
					p.text = primaryGloss(ant)
				} else {
					p.text = "opposite of " + p.text
				}
			case "ne":
				p.text = "non-" + p.text + " / un-" + p.text
			case "re":
				p.text = "re-" + p.text + " / " + p.text + " again"
			case "ek":
				p.text = "suddenly " + p.text + " / begin to " + p.text
			case "eks":
				p.text = "former / ex-" + p.text
			case "ge":
				p.text = p.text + "s (both genders)"
			case "bo":
				p.text = p.text + "-in-law"
			case "pra":
				p.text = "ancient / great-" + p.text
			case "dis":
				p.text = p.text + " apart / scatter"
			case "mis":
				p.text = "mis-" + p.text + " (wrongly)"
			case "fi":
				p.text = "shameful / nasty " + p.text
			case "sen":
				p.text = p.text + "-less (without " + p.text + ")"
			case "ĉef":
				p.text = "chief / head " + p.text
			case "vic":
				p.text = "vice- / deputy " + p.text
			case "duon":
				p.text = "half-" + p.text
			case "mem":
				p.text = "self-" + p.text
			case "sam":
				p.text = "same / fellow " + p.text
			case "tut":
				p.text = "all-" + p.text + " / whole " + p.text
			case "kun":
				p.text = "co-" + p.text + " / " + p.text + " together"
			case "el":
				p.text = p.text + " out"
			case "en":
				p.text = p.text + " into"
			case "al":
				p.text = p.text + " toward"
			case "for":
				p.text = p.text + " away"
			case "sub":
				p.text = "sub-" + p.text + " / under-" + p.text
			case "super":
				p.text = "super-" + p.text + " / over-" + p.text
			case "trans":
				p.text = "trans-" + p.text + " / across " + p.text
			case "antaŭ":
				p.text = "pre-" + p.text + " / fore-" + p.text
			case "post":
				p.text = "post-" + p.text + " / after-" + p.text
			case "inter":
				p.text = "inter-" + p.text
			case "kontraŭ":
				p.text = "anti-" + p.text + " / counter-" + p.text
			case "tro":
				p.text = "over-" + p.text + " (too much)"
			case "vir":
				p.text = "male " + p.text
			default:
				p.text = primaryGloss(pendingPrefixes[i].Gloss) + " " + p.text
			}
			p.root = ""
		}
		pendingPrefixes = nil
		return p
	}

	applySuffix := func(p phrase, sufForm string) phrase {
		s := strings.Trim(sufForm, "-")
		// Idiomatic single-root + suffix shortcuts
		if p.root != "" {
			switch p.root + "+" + s {
			case "arb+ar":
				return phrase{text: "forest / grove of trees", tag: "place"}
			case "vort+ar":
				return phrase{text: "dictionary / vocabulary", tag: "book"}
			case "hom+ar":
				return phrase{text: "humanity / mankind", tag: "person"}
			case "libr+ar":
				return phrase{text: "library / book collection", tag: "book"}
			case "stel+ar":
				return phrase{text: "constellation / star cluster", tag: "nature"}
			case "mont+ar":
				return phrase{text: "mountain range", tag: "nature"}
			case "insul+ar":
				return phrase{text: "archipelago (group of islands)", tag: "nature"}
			case "lern+ej":
				return phrase{text: "school (place for learning)", tag: "place"}
			case "kuir+ej":
				return phrase{text: "kitchen (place for cooking)", tag: "place"}
			case "vend+ej":
				return phrase{text: "shop / store (place for selling)", tag: "place"}
			case "preĝ+ej":
				return phrase{text: "church / house of prayer", tag: "place"}
			case "ban+ej":
				return phrase{text: "bathroom / bathhouse", tag: "place"}
			case "dorm+ej":
				return phrase{text: "bedroom / dormitory", tag: "place"}
			case "manĝ+ej":
				return phrase{text: "dining room / eatery", tag: "place"}
			case "trink+ej":
				return phrase{text: "pub / tavern / bar", tag: "place"}
			case "labor+ej":
				return phrase{text: "workplace / workshop", tag: "place"}
			case "skrib+il":
				return phrase{text: "pen / writing instrument", tag: "object"}
			case "tranĉ+il":
				return phrase{text: "knife (cutting tool)", tag: "object"}
			case "ŝlos+il":
				return phrase{text: "key (locking tool)", tag: "object"}
			case "vetur+il":
				return phrase{text: "vehicle", tag: "object"}
			case "flug+il":
				return phrase{text: "wing", tag: "object"}
			case "manĝ+aĵ":
				return phrase{text: "food", tag: "food"}
			case "trink+aĵ":
				return phrase{text: "drink / beverage", tag: "food"}
			case "nov+aĵ":
				return phrase{text: "news / novelty", tag: "book"}
			case "verk+ist":
				return phrase{text: "writer / author", tag: "person"}
			case "redakt+ist":
				return phrase{text: "editor", tag: "person"}
			case "traduk+ist":
				return phrase{text: "translator", tag: "person"}
			case "pres+ist":
				return phrase{text: "printer", tag: "person"}
			case "kurac+ist":
				return phrase{text: "doctor / physician", tag: "person"}
			case "instru+ist":
				return phrase{text: "teacher", tag: "person"}
			}
		}

		switch s {
		case "ar":
			if p.tag == "tree" || strings.HasSuffix(p.text, " tree") {
				return phrase{text: strings.TrimSuffix(p.text, " tree") + " orchard / grove of " + pluralizeEnglish(p.text), tag: "place"}
			}
			return phrase{text: "collection / group of " + pluralizeEnglish(p.text), tag: "group"}
		case "ej":
			return phrase{text: "place for " + p.text, tag: "place"}
		case "ul":
			return phrase{text: p.text + " person", tag: "person"}
		case "ist":
			return phrase{text: p.text + " specialist / -ist", tag: "person"}
		case "an":
			return phrase{text: "member / follower of " + p.text, tag: "person"}
		case "in":
			return phrase{text: "female " + p.text, tag: "person"}
		case "iĉ":
			return phrase{text: "male " + p.text, tag: "person"}
		case "id":
			return phrase{text: "young / offspring of " + p.text, tag: p.tag}
		case "estr":
			return phrase{text: "leader / head of " + p.text, tag: "person"}
		case "ec":
			return phrase{text: "quality / state of being " + p.text + " (-ness)", tag: "concept"}
		case "aĵ":
			return phrase{text: "thing / product of " + p.text, tag: "object"}
		case "il":
			return phrase{text: "tool / instrument for " + p.text, tag: "object"}
		case "et":
			return phrase{text: "small / little " + p.text, tag: p.tag}
		case "eg":
			return phrase{text: "huge / intense " + p.text, tag: p.tag}
		case "aĉ":
			return phrase{text: "wretched / poor-quality " + p.text, tag: p.tag}
		case "er":
			return phrase{text: "single unit / piece of " + p.text, tag: "object"}
		case "uj":
			if p.tag == "fruit" {
				return phrase{text: p.text + " tree / " + p.text + " container", tag: "tree"}
			}
			return phrase{text: p.text + " container / country", tag: "object"}
		case "ing":
			return phrase{text: p.text + " holder / socket", tag: "object"}
		case "ebl":
			return phrase{text: "possible to " + p.text + " (-able)", tag: "adj"}
		case "ind":
			return phrase{text: "worthy of " + p.text, tag: "adj"}
		case "end":
			return phrase{text: "must be " + p.text + " (mandatory)", tag: "adj"}
		case "em":
			return phrase{text: "inclined to " + p.text, tag: "adj"}
		case "ig":
			return phrase{text: "make / cause to be " + p.text, tag: "verb"}
		case "iĝ":
			return phrase{text: "become " + p.text, tag: "verb"}
		case "ad":
			return phrase{text: "ongoing / repeated " + p.text, tag: "concept"}
		case "ism":
			return phrase{text: p.text + "-ism (doctrine/movement)", tag: "concept"}
		case "ant":
			return phrase{text: "one who " + p.text + "s / " + gerundEnglish(p.text), tag: "person"}
		case "int":
			return phrase{text: "one who " + p.text + "ed (past active)", tag: "person"}
		case "ont":
			return phrase{text: "about to " + p.text + " (future active)", tag: "adj"}
		case "at":
			return phrase{text: "being " + p.text + "ed (present passive)", tag: "adj"}
		case "it":
			return phrase{text: p.text + "ed (past passive)", tag: "adj"}
		case "ot":
			return phrase{text: "to be " + p.text + "ed (future passive)", tag: "adj"}
		case "obl":
			return phrase{text: p.text + "-fold (multiple)", tag: "num"}
		case "on":
			return phrase{text: "one " + p.text + "th (fraction)", tag: "num"}
		case "op":
			return phrase{text: "in groups of " + p.text, tag: "num"}
		case "ĉj":
			return phrase{text: "affectionate " + p.text + " (masc.)", tag: "person"}
		case "nj":
			return phrase{text: "affectionate " + p.text + " (fem.)", tag: "person"}
		case "um":
			return phrase{text: "related to " + p.text + " (-um-)", tag: p.tag}
		default:
			return phrase{text: p.text + " (" + s + ")"}
		}
	}

	for _, m := range seq {
		switch m.Kind {
		case "prefix":
			pendingPrefixes = append(pendingPrefixes, m)
		case "root", "unknown":
			txt := primaryGloss(m.Gloss)
			if m.Kind == "unknown" {
				txt = "'" + m.Form + "'"
			}
			p := phrase{text: txt, tag: m.Tag, root: m.Form}
			if len(pendingPrefixes) > 0 {
				p = flushPrefixesOnto(p)
			}
			units = append(units, p)
		case "suffix":
			if len(units) > 0 {
				// If a compound like pom + arb receives -ar-, merge the head pair first when fruit+tree!
				if len(units) >= 2 && m.Form == "-ar-" && units[len(units)-2].tag == "fruit" && units[len(units)-1].root == "arb" {
					fruit := units[len(units)-2].text
					units = units[:len(units)-2]
					units = append(units, phrase{
						text: fmt.Sprintf("%s orchard (collection of %s trees)", fruit, fruit),
						tag:  "place",
					})
					continue
				}
				units[len(units)-1] = applySuffix(units[len(units)-1], m.Form)
			}
		}
	}

	if len(units) == 0 {
		return ""
	}
	// Combine agglutinated units left-to-right (Esperanto Rule 11: modifier before head)
	parts := make([]string, len(units))
	for i, u := range units {
		parts[i] = u.text
	}
	combined := strings.Join(parts, " ")
	return withEndingNote(combined, end)
}

func withEndingNote(text string, end eoEndingSpec) string {
	switch end.Form {
	case "oj", "ojn":
		return text + " [plural" + func() string {
			if end.Form == "ojn" {
				return ", accusative"
			}
			return ""
		}() + "]"
	case "on":
		return text + " [accusative]"
	case "aj", "ajn":
		return text + " [plural adj.]"
	case "e", "en":
		return text + " [adverb]"
	case "i":
		if strings.HasPrefix(text, "to ") || strings.HasPrefix(text, "become ") || strings.HasPrefix(text, "make ") {
			return text
		}
		return "to " + text
	case "as":
		return text + " [present tense]"
	case "is":
		return text + " [past tense]"
	case "os":
		return "will " + text + " [future tense]"
	case "us":
		return "would " + text + " [conditional]"
	case "u":
		return text + "! [imperative]"
	default:
		return text
	}
}

func pluralizeEnglish(w string) string {
	w = strings.TrimSpace(w)
	if w == "" {
		return ""
	}
	if strings.HasSuffix(w, "s") || strings.HasSuffix(w, "sh") || strings.HasSuffix(w, "ch") || strings.HasSuffix(w, "x") {
		return w + "es"
	}
	if strings.HasSuffix(w, "y") && len(w) > 2 {
		prev := w[len(w)-2]
		if !strings.ContainsRune("aeiou", rune(prev)) {
			return w[:len(w)-1] + "ies"
		}
	}
	return w + "s"
}

func gerundEnglish(w string) string {
	w = strings.TrimSpace(w)
	if strings.HasSuffix(w, "e") && !strings.HasSuffix(w, "ee") && len(w) > 2 {
		return w[:len(w)-1] + "ing"
	}
	return w + "ing"
}

func formatMorphemeBreakdown(morphs []EsperantoMorpheme) string {
	parts := make([]string, 0, len(morphs))
	for _, m := range morphs {
		parts = append(parts, m.Form)
	}
	return strings.Join(parts, " · ")
}

// SearchEsperantoVortaro searches the full built-in Esperanto Vortaro (roots, standalone words,
// SearchEsperantoVortaro searches the complete Esperanto Vortaro (1887 Unua Libro,
// 1905 Universala Vortaro, modern words & phrases, correlatives, prefixes, suffixes).
func SearchEsperantoVortaro(query string, limit int) []MultiLangEntry {
	return searchEsperantoVortaroFiltered(query, limit, "all")
}

// SearchUnuaLibroVortaro searches exclusively L. L. Zamenhof's original 1887 Unua Libro Vortaro.
func SearchUnuaLibroVortaro(query string, limit int) []MultiLangEntry {
	return searchEsperantoVortaroFiltered(query, limit, "unua")
}

// SearchUniversalaVortaro1905 searches exclusively Zamenhof's complete 1905 Fundamento Universala Vortaro.
func SearchUniversalaVortaro1905(query string, limit int) []MultiLangEntry {
	return searchEsperantoVortaroFiltered(query, limit, "uv1905")
}

// SearchModernEsperantoPhrases searches curated modern Esperanto vocabulary & everyday/Esperantujo phrases.
func SearchModernEsperantoPhrases(query string, limit int) []MultiLangEntry {
	return searchEsperantoVortaroFiltered(query, limit, "modern")
}

func searchEsperantoVortaroFiltered(query string, limit int, filterMode string) []MultiLangEntry {
	if limit <= 0 {
		limit = 200
	}
	qRaw := strings.ToLower(strings.TrimSpace(query))
	qEO := NormalizeEsperanto(query)
	out := make([]MultiLangEntry, 0, 64)
	seen := make(map[string]bool)

	addEntry := func(word, pos, def, variant string, unuaLibro, uv1905 bool, cat string) {
		if filterMode == "unua" && !unuaLibro {
			return
		}
		if filterMode == "uv1905" && !uv1905 {
			return
		}
		if filterMode == "modern" && cat != "modern" && cat != "phrase" {
			return
		}
		k := strings.ToLower(word)
		if seen[k] {
			return
		}
		seen[k] = true
		out = append(out, MultiLangEntry{
			Word:              word,
			Language:          "eo",
			PartOfSpeech:      pos,
			Definition:        def,
			Variant:           variant,
			UnuaLibro:         unuaLibro,
			UniversalaVortaro: uv1905,
			Category:          cat,
		})
	}

	// 1. Modern Esperanto phrases & idioms (highest priority for modern/phrase queries!)
	for _, mp := range eoModernPhrases {
		if qEO == "" || strings.Contains(strings.ToLower(mp.Headword), qEO) || strings.Contains(mp.Root, qEO) || strings.Contains(strings.ToLower(mp.Gloss), qRaw) {
			tag := "Modern Esperanto"
			if mp.Category == "phrase" {
				tag = "Esperanto phrase / idiom"
			}
			addEntry(mp.Headword, mp.POS, mp.Gloss, tag, false, false, mp.Category)
		}
	}
	if filterMode == "modern" {
		if len(out) > limit {
			return out[:limit]
		}
		return out
	}

	// 2. If the user typed a specific word, run the Predictive Morphological Analyzer first!
	if qEO != "" && !strings.ContainsAny(qEO, " \t") && len([]rune(qEO)) >= 2 {
		an := AnalyzeEsperantoWord(query)
		if an.Recognized || an.Partial {
			tag := "Predictive (" + an.Mode + "): " + an.Breakdown
			if an.Mode == "exact" {
				tag = "Vortaro: " + an.Breakdown
			}
			addEntry(an.Normalized, an.PartOfSpeech, an.Predicted, tag, an.UnuaLibro, an.UniversalaVortaro, an.Category)
		}
	}

	// 3. Search core Vortaro roots (1887 Unua Libro + complete 1905 Universala Vortaro + modern roots)
	for _, r := range eoRoots {
		head := eoCitationWord(r)
		if qEO == "" || strings.Contains(head, qEO) || strings.Contains(r.Root, qEO) || strings.Contains(strings.ToLower(r.Gloss), qRaw) {
			variant := "root: " + r.Root + "-"
			if r.Tag != "" {
				variant += " · " + r.Tag
			}
			addEntry(head, eoPOSLabel(r.POS), r.Gloss, variant, r.UnuaLibro, r.UniversalaVortaro, r.Category)
		}
	}

	// 4. Search standalone words & correlatives
	for _, s := range eoStandalone {
		if qEO == "" || strings.Contains(s.Root, qEO) || strings.Contains(strings.ToLower(s.Gloss), qRaw) {
			addEntry(s.Root, eoPOSLabel(s.POS), s.Gloss, "Fundamento / particle", s.UnuaLibro, s.UniversalaVortaro, s.Category)
		}
	}

	// 5. Search prefixes & suffixes when query matches affix forms or English meaning
	if qEO != "" {
		for _, p := range eoOfficialPrefixes {
			if strings.Contains(p.Form, qEO) || strings.Contains(strings.ToLower(p.Meaning), qRaw) {
				addEntry(p.Form+"-", "prefix", p.Meaning+" ("+p.Example+")", "Official Esperanto prefix", eoUnuaLibroSet[p.Form], eoUV1905Set[p.Form], "affix")
			}
		}
		for _, s := range eoOfficialSuffixes {
			if strings.Contains(s.Form, qEO) || strings.Contains(strings.ToLower(s.Meaning), qRaw) {
				addEntry("-"+s.Form+"-", "suffix", s.Meaning+" ("+s.Example+")", "Official Esperanto suffix", eoUnuaLibroSet[s.Form], eoUV1905Set[s.Form], "affix")
			}
		}
	}

	if len(out) > limit {
		return out[:limit]
	}
	return out
}
