package db

import (
	"path/filepath"
	"strings"
	"testing"
)

func TestKoineAndCopticLexicons(t *testing.T) {
	dir := t.TempDir()
	store, err := Open(filepath.Join(dir, "studio.db"))
	if err != nil {
		t.Fatalf("open db: %v", err)
	}
	defer store.Close()

	// 1. Koine lookup by transliteration, polytonic Greek, plain Greek, and Strong's number
	for _, probe := range []string{"pneuma", "πνεῦμα", "πνευμα", "G4151"} {
		e, ok := store.LookupKoineWord(probe)
		if !ok {
			t.Fatalf("expected Koine lookup hit for %q", probe)
		}
		if !strings.Contains(strings.ToLower(e.Definition), "spirit") {
			t.Fatalf("expected 'spirit' in definition for %q, got %q", probe, e.Definition)
		}
		if !strings.Contains(e.BibleVerses, "John 3") {
			t.Fatalf("expected Bible verse cross-ref (John 3) for %q, got %q", probe, e.BibleVerses)
		}
	}

	// 2. Koine search by Bible verse cross-reference
	johnHits, err := store.SearchKoineLexicon("John 1:1")
	if err != nil {
		t.Fatalf("search koine by verse: %v", err)
	}
	if len(johnHits) == 0 {
		t.Fatalf("expected Koine matches for verse 'John 1:1'")
	}
	foundLogos := false
	for _, h := range johnHits {
		if strings.EqualFold(h.Transliteration, "logos") {
			foundLogos = true
		}
	}
	if !foundLogos {
		t.Fatalf("expected 'logos' in John 1:1 search results")
	}

	// 3. Coptic lookup by transliteration and true Coptic Unicode
	for _, probe := range []string{"noute", "ⲛⲟⲩⲧⲉ"} {
		ce, ok := store.LookupCopticWord(probe)
		if !ok {
			t.Fatalf("expected Coptic lookup hit for %q", probe)
		}
		if !strings.Contains(strings.ToLower(ce.Definition), "god") {
			t.Fatalf("expected 'God' in Coptic definition for %q, got %q", probe, ce.Definition)
		}
	}

	// 4. Custom Koine entry save + delete
	if _, err := store.SaveKoineEntry(KoineEntry{
		Greek:           "φιλοξενία",
		Transliteration: "philoxenia",
		PartOfSpeech:    "noun (f)",
		Strongs:         "G5381",
		Definition:      "hospitality, love of strangers",
		BibleVerses:     "Rom 12:13; Heb 13:2",
		NTOccurrences:   2,
	}); err != nil {
		t.Fatalf("save koine entry: %v", err)
	}
	got, ok := store.LookupKoineWord("philoxenia")
	if !ok || got.Strongs != "G5381" {
		t.Fatalf("expected saved philoxenia entry, got ok=%v %+v", ok, got)
	}
	if err := store.DeleteKoineEntry(got.ID); err != nil {
		t.Fatalf("delete koine entry: %v", err)
	}

	// 5. Project-scoped dictionary CRUD & isolation
	projA := filepath.Join(dir, "bookA")
	projB := filepath.Join(dir, "bookB")
	n, err := store.SaveProjectWordsBatch(projA, []ProjectDictEntry{
		{Word: "Aethelgard", PartOfSpeech: "proper-noun", Definition: "Capital city in Book A", Occurrences: 14},
		{Word: "Thalassocracy", PartOfSpeech: "term", Definition: "Maritime empire", Occurrences: 4},
	})
	if err != nil || n != 2 {
		t.Fatalf("batch save project words: n=%d err=%v", n, err)
	}
	if _, ok := store.LookupProjectWord(projA, "aethelgard"); !ok {
		t.Fatalf("expected aethelgard in projA")
	}
	if _, ok := store.LookupProjectWord(projB, "aethelgard"); ok {
		t.Fatalf("projA word leaked into projB!")
	}

	// 6. Backup includes koine_lexicon, coptic_lexicon, and project_dictionary
	bakPath := filepath.Join(dir, "backup.db")
	sum, err := store.BackupToFile(bakPath)
	if err != nil {
		t.Fatalf("backup failed: %v", err)
	}
	for _, tbl := range []string{"koine_lexicon", "coptic_lexicon", "project_dictionary"} {
		if sum.TableCounts[tbl] == 0 {
			t.Fatalf("expected non-zero backup count for table %s, got %+v", tbl, sum.TableCounts)
		}
	}
}
