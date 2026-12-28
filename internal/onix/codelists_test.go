package onix

import "testing"

func TestONIX3CodeListsAndCrosswalks(t *testing.T) {
	lists := AllCodeLists()
	if len(lists) < 14 {
		t.Fatalf("expected >= 14 official ONIX 3.0/3.1 code lists, got %d", len(lists))
	}
	// Verify List 144 (LCP DRM = 06), List 150 (EPUB = EA), List 175 (E101), List 196 (EAA WCAG 2.1 AA = 85)
	if e, ok := LookupCode(144, "06"); !ok || e.Label == "" {
		t.Fatalf("expected List 144 code 06 (Readium LCP DRM)")
	}
	if e, ok := LookupCode(175, "E101"); !ok || e.Label != "EPUB" {
		t.Fatalf("expected List 175 code E101 = EPUB, got %+v", e)
	}
	if _, ok := LookupCode(196, "85"); !ok {
		t.Fatalf("expected List 196 code 85 (WCAG Level AA)")
	}
	for _, curr := range []string{"USD", "EUR", "JPY", "GBP", "KRW", "CNY", "AUD", "CAD", "CHF", "HKD", "SGD", "SEK", "NOK", "NZD", "INR", "MXN", "TWD", "ZAR", "BRL", "DKK", "PLN", "TRY", "ILS", "AED"} {
		if _, ok := LookupCode(96, curr); !ok {
			t.Fatalf("expected ISO 4217 currency %q in ONIX List 96", curr)
		}
	}
	// Crosswalk MARC Relators -> ONIX List 17 & BCP-47 -> ONIX List 74
	if got := MARCToONIXRole("trl"); got != "B06" {
		t.Fatalf("expected MARC trl -> ONIX B06, got %q", got)
	}
	if got := BCP47ToONIXLanguage("eo"); got != "epo" {
		t.Fatalf("expected BCP-47 eo -> ONIX epo, got %q", got)
	}
	if got := BCP47ToONIXLanguage("nn"); got != "nno" {
		t.Fatalf("expected BCP-47 nn -> ONIX nno, got %q", got)
	}
	if got := BCP47ToONIXLanguage("mt"); got != "mlt" {
		t.Fatalf("expected BCP-47 mt -> ONIX mlt, got %q", got)
	}
	// Validation catches bogus codes
	warns := ValidateProductCodes(ONIXProduct{
		ProductForm:    "ZZ",
		EpubProtection: "99",
		Prices:         []PriceEntry{{PriceType: "99", Currency: "ZZZ"}},
	})
	if len(warns) < 4 {
		t.Fatalf("expected 4 validation warnings for invalid ONIX codes, got %v", warns)
	}
}
