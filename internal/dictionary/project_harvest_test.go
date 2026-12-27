package dictionary

import (
	"os"
	"path/filepath"
	"strings"
	"testing"

	"github.com/inferno986return/ebookbuild/internal/db"
)

func TestHarvestProjectWordsTypoGuard(t *testing.T) {
	dir := t.TempDir()
	store, err := db.Open(filepath.Join(dir, "studio.db"))
	if err != nil {
		t.Fatalf("open db: %v", err)
	}
	defer store.Close()

	proj := filepath.Join(dir, "novel")
	textDir := filepath.Join(proj, "OEBPS", "Text")
	if err := os.MkdirAll(textDir, 0o755); err != nil {
		t.Fatalf("mkdir: %v", err)
	}

	ch1 := `<?xml version="1.0" encoding="utf-8"?>
<html xmlns="http://www.w3.org/1999/xhtml">
<head><title>Chapter One</title><style>.ignoredcssword { color: red; }</style></head>
<body>
<p>In Aethelgard, every scholar studied chronomancy and ancient pneuma in the pomarbaro.</p>
<p>The gates of Aethelgard opened before dawn; chronomancy required calm focus.</p>
<p>Another chronomancy treatise arrived in Aethelgard, though she would recieve THis blargle letter.</p>
</body>
</html>`
	if err := os.WriteFile(filepath.Join(textDir, "ch01.xhtml"), []byte(ch1), 0o644); err != nil {
		t.Fatalf("write ch01: %v", err)
	}

	rep, err := HarvestProjectWords(store, proj)
	if err != nil {
		t.Fatalf("harvest failed: %v", err)
	}
	if rep.FilesScanned != 1 {
		t.Fatalf("expected 1 file scanned, got %d", rep.FilesScanned)
	}

	byLower := map[string]ProjectWordCandidate{}
	for _, c := range rep.Candidates {
		byLower[c.Lower] = c
	}

	// Known Koine (pneuma), Esperanto (pomarbaro), and CSS-inside-head (ignoredcssword) must NOT appear
	for _, skipped := range []string{"pneuma", "pomarbaro", "ignoredcssword", "scholar", "ancient"} {
		if _, found := byLower[skipped]; found {
			t.Fatalf("expected %q to be known/ignored, but appeared in candidates", skipped)
		}
	}

	// Proper noun Aethelgard (3x) and recurring term chronomancy (3x) -> SAFE
	if c, ok := byLower["aethelgard"]; !ok || c.Status != "safe" || !c.IsProperNoun {
		t.Fatalf("expected Aethelgard safe proper noun, got %+v", c)
	}
	if c, ok := byLower["chronomancy"]; !ok || c.Status != "safe" {
		t.Fatalf("expected chronomancy safe recurring term, got %+v", c)
	}

	// Typo "recieve" -> TYPO-SUSPECT with suggestion "receive"!
	if c, ok := byLower["recieve"]; !ok || c.Status != "typo-suspect" || c.Suggestion != "receive" {
		t.Fatalf("expected recieve flagged as typo-suspect suggesting receive, got %+v", c)
	}

	// Single-occurrence hapax "blargle" -> TYPO-SUSPECT!
	if c, ok := byLower["blargle"]; !ok || c.Status != "typo-suspect" {
		t.Fatalf("expected hapax blargle flagged as typo-suspect, got %+v", c)
	}

	// Weird casing "THis" caught even though "this" is a common word!
	if c, ok := byLower["this"]; !ok || c.Status != "typo-suspect" {
		t.Fatalf("expected weird-case THis flagged as typo-suspect, got %+v", c)
	}

	// Verify Koine & Coptic LookupForProject too!
	if e, ok := LookupForProject(store, proj, "pneuma"); !ok || !strings.Contains(e.Definition, "John 3") {
		t.Fatalf("expected Koine lookup with Bible refs for pneuma, got ok=%v %+v", ok, e)
	}
	if e, ok := LookupForProject(store, proj, "noute"); !ok || !strings.Contains(strings.ToLower(e.Definition), "god") {
		t.Fatalf("expected Coptic lookup for noute, got ok=%v %+v", ok, e)
	}
}

func TestUnuaLibro1887VortaroFlagAndSQLite(t *testing.T) {
	dir := t.TempDir()
	store, err := db.Open(filepath.Join(dir, "studio.db"))
	if err != nil {
		t.Fatalf("open db: %v", err)
	}
	defer store.Close()

	// 1. SQLite esperanto_vortaro has unua_libro = 1 populated with ~920+ original 1887 roots
	rows, err := store.SearchEsperantoVortaro("", true)
	if err != nil {
		t.Fatalf("search sqlite esperanto_vortaro: %v", err)
	}
	if len(rows) < 880 {
		t.Fatalf("expected >=880 Unua Libro entries in SQLite, got %d", len(rows))
	}

	// 2. Dictionary Lookup (overlay) flags classic 1887 words & 1887-root compounds with UnuaLibro = true
	for _, w := range []string{"libro", "libroj", "pomarbaro", "abato", "komposti", "zorgi", "ĉiam"} {
		e, ok := Lookup(store, w)
		if !ok {
			t.Fatalf("expected Lookup hit for 1887 word %q", w)
		}
		if !e.UnuaLibro {
			t.Fatalf("expected UnuaLibro=true for %q, got %+v", w, e)
		}
	}

	// 3. Non-Esperanto English word must have UnuaLibro = false
	if e, ok := Lookup(store, "epub"); !ok || e.UnuaLibro {
		t.Fatalf("expected English word 'epub' to have UnuaLibro=false, got ok=%v %+v", ok, e)
	}

	// 4. Dedicated "eo-1887" search filter returns only UnuaLibro = true entries
	unua := SearchLexicon("eo-1887", "kompost")
	if len(unua) == 0 || !unua[0].UnuaLibro {
		t.Fatalf("expected Unua Libro 1887 hit for 'kompost', got %+v", unua)
	}
}
