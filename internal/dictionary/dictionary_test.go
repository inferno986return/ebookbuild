package dictionary

import (
	"archive/zip"
	"os"
	"path/filepath"
	"testing"

	"github.com/inferno986return/ebookbuild/internal/db"
)

func TestMultiLanguageLookupAndEPUBCorpusImport(t *testing.T) {
	store, err := db.Open(":memory:")
	if err != nil {
		t.Fatalf("open sqlite: %v", err)
	}
	defer store.Close()

	// US/UK split
	if e, ok := Lookup(store, "colour"); !ok || e.Source != "built-in (en-GB)" {
		t.Fatalf("expected UK colour entry, got ok=%v e=%+v", ok, e)
	}
	// Esperanto plural/verb inflection stemming
	if e, ok := Lookup(store, "libroj"); !ok || e.Word != "libro" {
		t.Fatalf("expected Esperanto libroj -> libro, got ok=%v e=%+v", ok, e)
	}
	if e, ok := Lookup(store, "parolas"); !ok || e.Word != "paroli" {
		t.Fatalf("expected Esperanto parolas -> paroli, got ok=%v e=%+v", ok, e)
	}
	// Koine Greek (now served from dedicated SQLite koine_lexicon with Strong's & Bible verse cross-refs)
	if e, ok := Lookup(store, "λόγος"); !ok || e.Source != "koine (sqlite)" {
		t.Fatalf("expected Koine Greek logos from SQLite koine_lexicon, got ok=%v e=%+v", ok, e)
	}

	// Synthetic EPUB vocabulary corpus scan
	dir := t.TempDir()
	epPath := filepath.Join(dir, "moriconi_sample.epub")
	f, err := os.Create(epPath)
	if err != nil {
		t.Fatalf("create epub: %v", err)
	}
	zw := zip.NewWriter(f)
	w, _ := zw.Create("OEBPS/ch1.xhtml")
	_, _ = w.Write([]byte(`<html><body><p>A perspicacious chronometer shimmered in twilight.</p></body></html>`))
	_ = zw.Close()
	_ = f.Close()

	books, added, err := ImportEPUBVocabulary(store, dir, 100)
	if err != nil || books != 1 || added < 2 {
		t.Fatalf("ImportEPUBVocabulary unexpected: books=%d added=%d err=%v", books, added, err)
	}
	if e, ok := Lookup(store, "perspicacious"); !ok || e.Source != "custom" {
		t.Fatalf("expected indexed corpus word 'perspicacious', got ok=%v e=%+v", ok, e)
	}
}

func TestLookupForProjectInLangInheritance(t *testing.T) {
	store, err := db.Open(":memory:")
	if err != nil {
		t.Fatalf("open sqlite: %v", err)
	}
	defer store.Close()

	// Homograph "fine": Esperanto ("finally") when langHint="eo" vs English when langHint="en-GB"
	if e, ok := LookupForProjectInLang(store, "", "fine", "eo"); !ok || e.Source != "built-in (eo)" && e.Source != "esperanto_vortaro (sqlite)" && e.Source != "built-in (eo predictive)" {
		t.Fatalf("expected Esperanto vortaro for 'fine' under xml:lang=\"eo\", got ok=%v e=%+v", ok, e)
	}
	if e, ok := LookupForProjectInLang(store, "", "fine", "en-GB"); !ok || e.Source == "built-in (eo)" || e.Source == "esperanto_vortaro (sqlite)" {
		t.Fatalf("expected English dictionary for 'fine' under xml:lang=\"en-GB\", got ok=%v e=%+v", ok, e)
	}

	// Homograph "do": Esperanto ("therefore/so") vs English
	if e, ok := LookupForProjectInLang(store, "", "do", "eo"); !ok || (e.Source != "built-in (eo)" && e.Source != "esperanto_vortaro (sqlite)") {
		t.Fatalf("expected Esperanto vortaro for 'do' under xml:lang=\"eo\", got ok=%v e=%+v", ok, e)
	}
	if e, ok := LookupForProjectInLang(store, "", "do", "en-US"); !ok || e.Source == "built-in (eo)" || e.Source == "esperanto_vortaro (sqlite)" {
		t.Fatalf("expected English dictionary for 'do' under xml:lang=\"en-US\", got ok=%v e=%+v", ok, e)
	}

	// Agglutinative Esperanto "pomarbaro" under xml:lang="eo"
	if e, ok := LookupForProjectInLang(store, "", "pomarbaro", "eo"); !ok || e.Source != "built-in (eo predictive)" {
		t.Fatalf("expected predictive Esperanto for 'pomarbaro' under eo, got ok=%v e=%+v", ok, e)
	}

	// Koine Greek transliteration "pneuma" under xml:lang="grc"
	if e, ok := LookupForProjectInLang(store, "", "pneuma", "grc"); !ok || e.Source != "koine (sqlite)" {
		t.Fatalf("expected Koine SQLite lexicon for 'pneuma' under grc, got ok=%v e=%+v", ok, e)
	}

	// Coptic transliteration "noute" under lang="cop"
	if e, ok := LookupForProjectInLang(store, "", "noute", "cop"); !ok || e.Source != "coptic (sqlite)" {
		t.Fatalf("expected Coptic SQLite lexicon for 'noute' under cop, got ok=%v e=%+v", ok, e)
	}

	// French under lang="fr"
	if e, ok := LookupForProjectInLang(store, "", "livre", "fr"); !ok || e.Source != "built-in (fr)" {
		t.Fatalf("expected French lexicon for 'livre' under fr, got ok=%v e=%+v", ok, e)
	}
}
