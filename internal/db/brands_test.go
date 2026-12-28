package db

import (
	"path/filepath"
	"strings"
	"testing"
)

func TestBrandsTrademarksSQLiteTable(t *testing.T) {
	tmp := t.TempDir()
	store, err := Open(filepath.Join(tmp, "studio.db"))
	if err != nil {
		t.Fatalf("Open: %v", err)
	}
	defer store.Close()

	cnt := store.BrandCount()
	if cnt < 200 {
		t.Fatalf("expected >= 200 brands in dedicated brands_trademarks table, got %d", cnt)
	}

	// IT & Cloud, Finance/FIRE, Pharma, Food/High Street, In-App, Genericised
	cases := []struct {
		key      string
		wantMark string
	}{
		{"cloudflare", "service_mark"},
		{"jetbrains", "registered_trademark"},
		{"vanguard", "service_mark"},
		{"ozempic", "registered_trademark"},
		{"tesco", "registered_trademark"},
		{"walmart", "registered_trademark"},
		{"barclays", "service_mark"},
		{"ebookbuild", "open_source"},
		{"bibis-go", "open_source"},
		{"what3words", "registered_trademark"},
		{"aspirin", "genericised"},
		{"escalator", "genericised"},
	}
	for _, tc := range cases {
		b, ok := store.LookupBrand(tc.key)
		if !ok {
			t.Fatalf("expected brand %q in brands_trademarks table", tc.key)
		}
		if b.MarkType != tc.wantMark {
			t.Fatalf("brand %q: expected mark_type=%q, got %q", tc.key, tc.wantMark, b.MarkType)
		}
		if b.Definition == "" || b.Sector == "" {
			t.Fatalf("brand %q missing metadata: %+v", tc.key, b)
		}
	}

	// Sector search
	fire, err := store.SearchBrands("", "Finance & FIRE", 50)
	if err != nil || len(fire) < 15 {
		t.Fatalf("expected >= 15 Finance & FIRE brands, got %d err=%v", len(fire), err)
	}
	pharma, err := store.SearchBrands("", "Pharma & Health", 50)
	if err != nil || len(pharma) < 15 {
		t.Fatalf("expected >= 15 Pharma & Health brands, got %d err=%v", len(pharma), err)
	}

	// Verify Edith Alleyne Sinnotte & Virginia Moriconi manuscript proper nouns & editorial words in webster_dict
	for _, w := range []string{"sinnotte", "alleyne", "merseyside", "balwyn", "camberwell", "wolseley", "kireep", "ibhar", "massilia", "homœopathy", "availeth", "esperantujo", "birmingham", "manchester", "glasgow", "gothenburg", "moriconi", "monfumo", "asolo", "portovenere", "bagutta", "spiegelbild", "spiegelschrift", "satzspiegel", "lazio", "veneto", "liguria", "envoi", "epistolary"} {
		e, ok := store.LookupWebsterWord(w)
		if !ok || len(strings.TrimSpace(e.Definition)) < 8 {
			t.Fatalf("expected seeded proper noun / term %q in webster_dict, got ok=%v e=%+v", w, ok, e)
		}
	}

	// Verify BookBub marketing brand + Non-Profits/Charities + Government Departments + Shared Page Templates
	if bb, ok := store.LookupBrand("BookBub"); !ok || !strings.Contains(bb.Definition, "book discovery") {
		t.Fatalf("expected BookBub in brands_trademarks with description, got ok=%v %+v", ok, bb)
	}
	if np, ok := store.LookupNonprofit("American Theater Wing"); !ok || !strings.Contains(np.Description, "Tony Awards") {
		t.Fatalf("expected American Theater Wing in nonprofits_charities, got ok=%v %+v", ok, np)
	}
	if gd, ok := store.LookupGovDept("HM Treasury"); !ok || !strings.Contains(gd.Description, "finance ministry") {
		t.Fatalf("expected HM Treasury in government_departments, got ok=%v %+v", ok, gd)
	}
	if gd2, ok := store.LookupGovDept("Library of Congress"); !ok || !strings.Contains(gd2.Description, "MARC") {
		t.Fatalf("expected Library of Congress in government_departments, got ok=%v %+v", ok, gd2)
	}
	tpls, err := store.ListPageTemplates()
	if err != nil || len(tpls) < 5 {
		t.Fatalf("expected >= 5 seeded shared_page_templates, got %d err=%v", len(tpls), err)
	}
}
