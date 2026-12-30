package dictionary

import (
	"path/filepath"
	"strings"
	"testing"

	"github.com/inferno986return/ebookbuild/internal/db"
)

func TestChemSymbolsPokedexStatesCulinaryAndArts(t *testing.T) {
	store, err := db.Open(filepath.Join(t.TempDir(), "test.db"))
	if err != nil {
		t.Fatalf("open db: %v", err)
	}
	defer store.Close()

	// 1. Chemical formulas (ASCII & Unicode subscripts) and unambiguous symbols
	for _, probe := range []struct {
		query string
		want  string
	}{
		{"BaSO4", "Barium"},
		{"BaSO₄", "Barium"},
		{"CuSO4", "Copper"},
		{"KCN", "Cyanide"},
		{"C22H20O13", "Carminic"},
		{"Ba", "Barium"},
		{"Au", "Gold"},
	} {
		e, ok := Lookup(store, probe.query)
		if !ok || !strings.Contains(strings.ToLower(e.Word+" "+e.Definition), strings.ToLower(probe.want)) {
			t.Errorf("chemical lookup %q: got ok=%v word=%q def=%q", probe.query, ok, e.Word, e.Definition)
		}
	}

	// 2. Single-letter / English-colliding symbols MUST NOT hijack normal English,
	//    but MUST resolve to Periodic Element when langHint == "chem"!
	if e, ok := LookupForProjectInLang(store, "", "In", "en-GB"); !ok || strings.Contains(e.Definition, "[ELEM|49|In") {
		t.Errorf("expected 'In' in en-GB to stay English preposition (not Indium), got ok=%v word=%q", ok, e.Word)
	}
	if e, ok := LookupForProjectInLang(store, "", "C", "chem"); !ok || !strings.Contains(strings.ToLower(e.Word), "carbon") {
		t.Errorf("expected 'C' with lang=chem to resolve to Carbon, got ok=%v word=%q", ok, e.Word)
	}

	// 3. Pokédex cards
	for _, pk := range []string{"Pikachu", "Bulbasaur", "Charizard", "Eevee", "Mewtwo", "Pokédex", "Poké Ball", "MissingNo.", "Nuzlocke", "Kanto"} {
		e, ok := Lookup(store, pk)
		if !ok || !strings.HasPrefix(e.Definition, "[POKEDEX|") {
			t.Errorf("expected [POKEDEX| card for %q, got ok=%v def=%q", pk, ok, e.Definition)
		}
	}

	// 4. US States, UK Counties, Ireland Counties, Mother Sauces, Gingerbread Men, Vexillology, Plays & Artists
	for _, term := range []string{
		"Connecticut", "Alaska", "Minnesota", "Gloucestershire", "Warwickshire", "Cornwall",
		"County Galway", "County Cork", "County Sligo", "Tewkesbury", "Boscastle", "L'Aigue Brun",
		"Auguste Escoffier", "Béchamel", "Velouté", "Espagnole", "Sauce Tomate", "Hollandaise",
		"gingerbread men", "vexillology", "vexillography", "tasseography",
		"pièce de résistance", "mise en scène", "chiaroscuro", "sonnetto",
		"Waiting for Godot", "The Merchant of Venice", "Hans Memling", "Winslow Homer", "Salvator Rosa", "Franz Kafka", "Anton Chekhov",
	} {
		if _, ok := Lookup(store, term); !ok {
			t.Errorf("expected dictionary/place lookup match for %q", term)
		}
	}
}
