package dictionary

import (
	"testing"

	"github.com/inferno986return/ebookbuild/internal/db"
)

func TestUniversalaVortaro1905AndModernPhrases(t *testing.T) {
	store, err := db.Open(":memory:")
	if err != nil {
		t.Fatalf("open memory db: %v", err)
	}
	defer store.Close()

	// 1. Verify SQLite seeding of complete 1905 Universala Vortaro + modern phrases
	uvEntries := db.UniversalaVortaroEntries()
	if len(uvEntries) < 2700 {
		t.Fatalf("expected >=2700 embedded UV1905 + modern entries, got %d", len(uvEntries))
	}
	ev, ok := store.LookupEsperantoVortaro("zingibro")
	if !ok || !ev.UniversalaVortaro {
		t.Fatalf("expected zingibro in SQLite esperanto_vortaro with UniversalaVortaro=true, got %+v ok=%v", ev, ok)
	}

	// 2. Verify predictive agglutination works with newly loaded 1905 UV roots & modern roots!
	for _, word := range []string{"zingibro", "abrikotarbaro", "bitlibro", "krokodili", "Kiel vi fartas?", "Pasporta Servo"} {
		an := AnalyzeEsperantoWord(word)
		if !an.Recognized {
			t.Errorf("expected %q to be recognized, got %+v", word, an)
		}
	}

	// 3. Verify dedicated filters (eo-1887, eo-1905, eo-modern)
	if res := SearchLexicon("eo-1905", "zingibr"); len(res) == 0 || !res[0].UniversalaVortaro {
		t.Fatalf("expected eo-1905 search for zingibr to match UV1905, got %+v", res)
	}
	if res := SearchLexicon("eo-modern", "krokodil"); len(res) == 0 {
		t.Fatalf("expected eo-modern search for krokodil to match modern idiom, got %+v", res)
	}
	if res := SearchLexicon("eo-modern", "fartas"); len(res) == 0 {
		t.Fatalf("expected eo-modern search for 'fartas' to match conversational phrase, got %+v", res)
	}
}
