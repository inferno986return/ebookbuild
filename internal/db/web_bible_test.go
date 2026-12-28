package db

import (
	"strings"
	"testing"
)

func TestWEBBibleSQLiteAndVictorianScriptureCake(t *testing.T) {
	store, err := Open(":memory:")
	if err != nil {
		t.Fatalf("open memory db: %v", err)
	}
	defer store.Close()

	// Verify all classic Victorian Scripture Cake verses resolve cleanly in the offline WEB SQLite table!
	cakeRefs := []struct {
		ref      string
		contains string
	}{
		{"1 Kings 4:22", "flour"},
		{"Judges 5:25", "butter"},
		{"Jeremiah 6:20", "sweet cane"},
		{"1 Samuel 30:12", "raisins"},
		{"Nahum 3:12", "fig"},
		{"Numbers 17:8", "almonds"},
		{"1 Samuel 14:25", "honey"},
		{"Leviticus 2:13", "salt"},
		{"Judges 4:19", "milk"},
		{"Proverbs 23:14", "rod"},
		{"John 3:5–8", "Spirit"},
	}
	for _, tc := range cakeRefs {
		p, err := store.LookupWEBPassage(tc.ref)
		if err != nil || p == nil || !p.Valid {
			t.Fatalf("expected valid WEB passage for %q, got p=%+v err=%v", tc.ref, p, err)
		}
		if !strings.Contains(strings.ToLower(p.Combined), strings.ToLower(tc.contains)) {
			t.Errorf("WEB %s (%q) expected to contain %q", tc.ref, p.Combined, tc.contains)
		}
	}

	// Out-of-range verse should return Valid=false with exact max verse count!
	bad, err := store.LookupWEBPassage("Judges 5:99")
	if err != nil || bad.Valid || bad.MaxVerse != 31 {
		t.Fatalf("expected invalid Judges 5:99 with MaxVerse=31, got %+v err=%v", bad, err)
	}

	// Full-text idiom search
	hits, err := store.SearchWEBBible("salt of the earth", "NT", 10)
	if err != nil || len(hits) == 0 || hits[0].Book != "Matthew" {
		t.Fatalf("expected Matthew 5:13 for 'salt of the earth', got %+v err=%v", hits, err)
	}
}
