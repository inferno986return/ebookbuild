package proofing

import (
	"path/filepath"
	"testing"

	"github.com/inferno986return/ebookbuild/internal/db"
)

func TestMonotonicGreekLatinAndSpellingLangSuggestions(t *testing.T) {
	store, err := db.Open(filepath.Join(t.TempDir(), "proof_v9.db"))
	if err != nil {
		t.Fatalf("open db: %v", err)
	}
	defer store.Close()

	// 1. Monotonic Greek detection vs Polytonic Greek detection
	mono := DetectSnippetLanguage("Κασσιόπεια, Κηφεύς, Προμηθεύς")
	if mono.Code != "el" {
		t.Errorf("expected Monotonic Greek 'el', got %+v", mono)
	}
	poly := DetectSnippetLanguage("Ἐν ἀρχῇ ἦν ὁ Λόγος")
	if poly.Code != "grc" {
		t.Errorf("expected Polytonic Greek 'grc', got %+v", poly)
	}

	// 2. Typographic quote clues (guillemets -> French, German low-high quotes -> German)
	frQ := DetectSnippetLanguage("« bonjour »")
	if frQ.Code != "fr" {
		t.Errorf("expected French 'fr' for guillemet snippet, got %+v", frQ)
	}
	deQ := DetectSnippetLanguage("„Verwandlung“")
	if deQ.Code != "de" {
		t.Errorf("expected German 'de' for German-quoted snippet, got %+v", deQ)
	}

	// 3. Valid English astronomy, Berean, Monotonic Greek inline & Latin terms should NOT trigger SP-001
	xhtml := `<?xml version="1.0" encoding="UTF-8"?>
<html xmlns="http://www.w3.org/1999/xhtml" xml:lang="en-GB">
<body>
  <p>An astrophotograph of Cassiopeia (Κασσιόπεια) and Cepheus (Κηφεύς) near New York was studied by the Berean and the Bereans.</p>
  <p><span xml:lang="la">Veritas vos liberabit; dramatis personae et cetera.</span></p>
  <p>Here is a real typo: astromomy and an untagged German word Verwandlung.</p>
</body>
</html>`
	rep := CheckDocument(xhtml, Options{
		Language:     "en-GB",
		Ext:          ".xhtml",
		EnableRed:    true,
		EnableGreen:  true,
		EnableBlue:   true,
		EnablePurple: true,
	}, store)

	foundAstromomy := false
	foundVerwandlungWithDE := false
	for _, it := range rep.Issues {
		if it.Category == CatSpelling {
			switch it.Text {
			case "astrophotograph", "Cassiopeia", "Κασσιόπεια", "Cepheus", "Κηφεύς", "Berean", "Bereans", "Veritas", "liberabit", "dramatis", "personae":
				t.Errorf("unexpected spelling error on valid word %q (%s)", it.Text, it.Language)
			case "astromomy":
				foundAstromomy = true
			case "Verwandlung":
				for _, ls := range it.SuggestedLangs {
					if ls.Code == "de" {
						foundVerwandlungWithDE = true
					}
				}
			}
		}
	}
	if !foundAstromomy {
		t.Errorf("expected real draft typo 'astromomy' to be flagged by spelling proofing")
	}
	if !foundVerwandlungWithDE {
		t.Errorf("expected untagged German word 'Verwandlung' in English prose to suggest language 'de' in spelling card")
	}

	// 4. Slavic language detection & proofing (Polish, Czech, Slovak, Interslavic)
	if pl := DetectSnippetLanguage("książka wydawnictwo dziękuję"); pl.Code != "pl" {
		t.Errorf("expected Polish 'pl', got %+v", pl)
	}
	if cs := DetectSnippetLanguage("překlad řada kniha"); cs.Code != "cs" {
		t.Errorf("expected Czech 'cs', got %+v", cs)
	}
	if sk := DetectSnippetLanguage("ďakujem ľuďom kniha"); sk.Code != "sk" {
		t.Errorf("expected Slovak 'sk', got %+v", sk)
	}
	if isv := DetectSnippetLanguage("medžuslovjansky slovnik kniga"); isv.Code != "isv" {
		t.Errorf("expected Interslavic 'isv', got %+v", isv)
	}
}
