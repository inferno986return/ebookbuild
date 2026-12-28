package epub

import "testing"

func TestMARCRelatorsVocabulary(t *testing.T) {
	all := AllMARCRelators()
	if len(all) < 280 {
		t.Fatalf("expected >= 280 official MARC relators, got %d", len(all))
	}
	for _, code := range []string{"aut", "edt", "trl", "ill", "bkd", "cov", "pfr", "cmt", "mrk", "cwt", "pbl", "tyd", "wfw", "win", "wpr", "nrt"} {
		r, ok := LookupMARCRelator(code)
		if !ok {
			t.Fatalf("expected MARC code %q to exist", code)
		}
		if r.Term == "" || r.Definition == "" {
			t.Fatalf("incomplete MARC entry for %q: %+v", code, r)
		}
	}
	// Verify UF alias normalization ("designer of e-book" -> bkd, "typesetter" -> cmt, "translator" -> trl)
	if c, ok := NormalizeMARCRelator("designer of e-book"); !ok || c != "bkd" {
		t.Fatalf("expected 'designer of e-book' -> bkd, got %q (%v)", c, ok)
	}
	if c, ok := NormalizeMARCRelator("typesetter"); !ok || c != "cmt" {
		t.Fatalf("expected 'typesetter' -> cmt, got %q (%v)", c, ok)
	}
	if IsValidMARCRelator("xyz") {
		t.Fatalf("expected xyz to be invalid MARC relator")
	}
	hits := SearchMARCRelators("e-book")
	if len(hits) == 0 || hits[0].Code != "bkd" {
		t.Fatalf("expected SearchMARCRelators('e-book') to find bkd, got %+v", hits)
	}
}
