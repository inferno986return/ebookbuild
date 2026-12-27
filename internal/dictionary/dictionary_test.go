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
