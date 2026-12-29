package db

import (
	"path/filepath"
	"strings"
	"testing"
)

func TestV9ConstellationsChemCitiesAndBig5(t *testing.T) {
	store, err := Open(filepath.Join(t.TempDir(), "test_v9.db"))
	if err != nil {
		t.Fatalf("open db: %v", err)
	}
	defer store.Close()

	// 1. Constellations, Planets, Moon, Named Stars & Astrophotograph
	astroChecks := []struct {
		key    string
		expect string
	}{
		{"ursa major", "[ASTRO|constellation|Ursa Major|"},
		{"cassiopeia", "[ASTRO|constellation|Cassiopeia|"},
		{"cepheus", "[ASTRO|constellation|Cepheus|"},
		{"bootes", "[ASTRO|constellation|Boötes|"},
		{"vulpecula", "[ASTRO|constellation|Vulpecula|"},
		{"polaris", "[ASTRO|star|Polaris|Ursa Minor|"},
		{"alkaid", "[ASTRO|star|Alkaid|Ursa Major|"},
		{"benetnasch", "[ASTRO|star|Benetnasch|Ursa Major|"},
		{"moon", "[ASTRO|body|Moon|Natural Satellite"},
		{"jupiter", "[ASTRO|body|Jupiter|Planet (Gas Giant)"},
		{"astrophotograph", "photograph of astronomical objects"},
		{"astrophotographs", "Plural of astrophotograph"},
	}
	for _, tc := range astroChecks {
		e, ok := store.LookupWebsterWord(tc.key)
		if !ok {
			t.Errorf("expected webster entry for %q", tc.key)
			continue
		}
		if !strings.Contains(e.Definition, tc.expect) {
			t.Errorf("entry %q definition %q missing %q", tc.key, e.Definition, tc.expect)
		}
	}

	// 2. Drugs & Chemicals with formula, empirical name & elements
	chemChecks := []struct {
		key    string
		expect string
	}{
		{"barium sulphate", "[CHEM|BaSO4|barium sulfate|Ba,S,O|"},
		{"baso4", "[CHEM|BaSO4|barium sulfate|Ba,S,O|"},
		{"caffeine", "[CHEM|C8H10N4O2|1,3,7-trimethylpurine-2,6-dione|C,H,N,O|"},
		{"capsaicin", "[CHEM|C18H27NO3|"},
		{"aspirin", "[CHEM|C9H8O4|2-acetoxybenzoic acid"},
		{"paracetamol", "[CHEM|C8H9NO2|N-(4-hydroxyphenyl)acetamide|C,H,N,O|"},
	}
	for _, tc := range chemChecks {
		e, ok := store.LookupWebsterWord(tc.key)
		if !ok {
			t.Errorf("expected chem/drug entry for %q", tc.key)
			continue
		}
		if !strings.Contains(e.Definition, tc.expect) {
			t.Errorf("chem entry %q definition %q missing %q", tc.key, e.Definition, tc.expect)
		}
	}

	// 3. Biblical Berean (singular + plural), archaic &c., and Cities incl. New York
	for _, k := range []string{"berean", "bereans", "&c.", "new york", "new york city", "london", "tewkesbury", "abbottsville", "asolo", "tokyo"} {
		if _, ok := store.LookupWebsterWord(k); !ok {
			t.Errorf("expected dictionary entry for %q", k)
		}
	}

	// 4. Deloitte & Big 4 / Historic Big 5 + Chapter Brands
	for _, b := range []string{"Deloitte", "PwC", "PricewaterhouseCoopers", "EY", "Ernst & Young", "KPMG", "Arthur Andersen", "Leica", "Wetherspoons", "CeX", "AbeBooks", "Stellarium"} {
		if _, ok := store.LookupBrand(b); !ok {
			t.Errorf("expected brand entry for %q", b)
		}
	}
}
