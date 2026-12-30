package dictionary

import (
	"path/filepath"
	"strings"
	"testing"

	"github.com/inferno986return/ebookbuild/internal/db"
)

func TestEraDisambiguationCryptidsMaoriAndGreekOrigin(t *testing.T) {
	store, err := db.Open(filepath.Join(t.TempDir(), "test.db"))
	if err != nil {
		t.Fatalf("db.Open: %v", err)
	}
	defer store.Close()

	// 1. AD -> Anno Domini (NOT Active Directory!) with cross-link; Active Directory separate
	ad, ok := LookupForProjectInLang(store, "", "AD", "")
	if !ok || !strings.Contains(ad.Definition, "Anno Domini") || !strings.Contains(ad.Definition, "Active Directory") {
		t.Fatalf("AD lookup mismatch: ok=%v entry=%+v", ok, ad)
	}
	adIT, ok := LookupForProjectInLang(store, "", "Active Directory", "")
	if !ok || !strings.Contains(adIT.Definition, "Kerberos") {
		t.Fatalf("Active Directory lookup mismatch: ok=%v entry=%+v", ok, adIT)
	}

	// 2. aka, a.k.a., BC, CE, BCE
	for _, tok := range []string{"aka", "a.k.a.", "AKA", "BC", "CE", "BCE"} {
		e, ok := LookupForProjectInLang(store, "", tok, "")
		if !ok || strings.TrimSpace(e.Definition) == "" {
			t.Fatalf("expected valid lookup for %q, got ok=%v entry=%+v", tok, ok, e)
		}
		if tok == "CE" && !strings.Contains(e.Definition, "Common Era") {
			t.Fatalf("CE should resolve to Common Era, got: %+v", e)
		}
	}

	// 3. Cryptozoology & Mythical Animals + Greek origin badge
	cz, ok := LookupForProjectInLang(store, "", "cryptozoology", "")
	if !ok || !strings.Contains(cz.Definition, "🏛 Greek origin:") || !strings.Contains(cz.Definition, "κρυπτός") {
		t.Fatalf("cryptozoology missing Greek origin: ok=%v entry=%+v", ok, cz)
	}
	ph, ok := LookupForProjectInLang(store, "", "phoenix", "")
	if !ok || !strings.Contains(ph.Definition, "firebird") || !strings.Contains(ph.Definition, "φοῖνιξ") {
		t.Fatalf("phoenix missing firebird/Greek origin: ok=%v entry=%+v", ok, ph)
	}
	bf, ok := LookupForProjectInLang(store, "", "Bigfoot", "")
	if !ok || !strings.Contains(bf.Definition, "Sasquatch") {
		t.Fatalf("Bigfoot lookup failed: ok=%v entry=%+v", ok, bf)
	}

	// 4. Te Reo Māori vocabulary (macron & ASCII)
	for _, mw := range []string{"whānau", "whanau", "Aotearoa", "taniwha", "pounamu"} {
		e, ok := LookupForProjectInLang(store, "", mw, "")
		if !ok || strings.TrimSpace(e.Definition) == "" {
			t.Fatalf("expected Māori lookup for %q, got ok=%v entry=%+v", mw, ok, e)
		}
	}
}
