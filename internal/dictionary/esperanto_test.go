package dictionary

import (
	"strings"
	"testing"
)

func TestEsperantoPredictiveAgglutinationAndAffixes(t *testing.T) {
	cases := []struct {
		word         string
		wantContains string
		wantMode     string
		wantPOS      string
	}{
		{"pomarbaro", "apple orchard", "agglutinated", "noun"},
		{"pomarbo", "apple tree", "agglutinated", "noun"},
		{"pirarbaro", "pear orchard", "agglutinated", "noun"},
		{"ĉerizarbaro", "cherry orchard", "agglutinated", "noun"},
		{"cxerizarbaro", "cherry orchard", "agglutinated", "noun"}, // X-system input!
		{"cherizarbaro", "cherry orchard", "agglutinated", "noun"}, // Fundamento H-system input!
		{"manghochambro", "room", "agglutinated", "noun"},          // Fundamento H-system compound!
		{"flughaveno", "harbour", "agglutinated", "noun"},          // True g+h boundary preserved!
		{"olivarbaro", "olive grove", "agglutinated", "noun"},
		{"librovendejo", "bookshop", "agglutinated", "noun"},
		{"malsanulejo", "hospital", "affixed", "noun"},
		{"lernejestro", "headmaster", "affixed", "noun"},
		{"ekmalfermiĝis", "open", "affixed", "verb"},
		{"ĉefredaktistino", "editor", "agglutinated", "noun"},
		{"samideanoj", "fellow esperantist", "agglutinated", "noun"},
		{"panbakejo", "bakery", "agglutinated", "noun"},
		{"pomarbarojn", "apple orchard", "agglutinated", "noun"},
		{"senespereco", "hope", "affixed", "noun"},
		{"mangxocxambro", "room", "agglutinated", "noun"},
		{"skribtablo", "table", "agglutinated", "noun"},
		{"sunfloro", "sun flower", "agglutinated", "noun"},
		{"akvofalo", "water fall", "agglutinated", "noun"},
		{"kiujn", "who", "correlative", "pronoun"},
	}

	for _, tc := range cases {
		an := AnalyzeEsperantoWord(tc.word)
		if !an.Recognized {
			t.Errorf("%q: expected Recognized=true, got %+v", tc.word, an)
			continue
		}
		if an.Mode != tc.wantMode {
			t.Errorf("%q: expected mode %q, got %q (breakdown=%q, predicted=%q)", tc.word, tc.wantMode, an.Mode, an.Breakdown, an.Predicted)
		}
		if an.PartOfSpeech != tc.wantPOS {
			t.Errorf("%q: expected POS %q, got %q", tc.word, tc.wantPOS, an.PartOfSpeech)
		}
		if !strings.Contains(strings.ToLower(an.Predicted), strings.ToLower(tc.wantContains)) {
			t.Errorf("%q: expected predicted %q to contain %q (breakdown=%q)", tc.word, an.Predicted, tc.wantContains, an.Breakdown)
		}
	}

	// Partial / unrecognised root fallback: should still peel prefixes & suffixes cleanly
	partial := AnalyzeEsperantoWord("malblorgulo")
	if partial.Recognized || !partial.Partial {
		t.Fatalf("expected partial analysis for coined word 'malblorgulo', got %+v", partial)
	}
	if !strings.Contains(partial.Breakdown, "mal-") || !strings.Contains(partial.Breakdown, "-ul-") {
		t.Fatalf("expected mal- and -ul- in partial breakdown, got %q", partial.Breakdown)
	}

	// Integration with global Lookup(): pomarbaro must be found as "apple orchard"!
	entry, ok := Lookup(nil, "pomarbaro")
	if !ok {
		t.Fatalf("expected Lookup(nil, 'pomarbaro') to succeed")
	}
	if !strings.Contains(strings.ToLower(entry.Definition), "apple orchard") {
		t.Fatalf("expected Lookup('pomarbaro') definition to contain 'apple orchard', got %+v", entry)
	}

	// Verify Vortaro search returns predictive hit + rich catalog
	hits := SearchLexicon("eo", "pomarbaro")
	if len(hits) == 0 || !strings.Contains(strings.ToLower(hits[0].Definition), "apple orchard") {
		t.Fatalf("expected SearchLexicon('eo', 'pomarbaro') top hit to be apple orchard, got %+v", hits)
	}
	cat := GetEsperantoAffixCatalog()
	if cat.RootCount < 400 || len(cat.OfficialPrefixes) != 10 || len(cat.OfficialSuffixes) < 32 {
		t.Fatalf("unexpected affix catalog sizes: roots=%d prefixes=%d suffixes=%d", cat.RootCount, len(cat.OfficialPrefixes), len(cat.OfficialSuffixes))
	}
}
