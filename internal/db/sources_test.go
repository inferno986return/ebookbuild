package db

import (
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestResearchSourcesAndAutoBibliographyMD(t *testing.T) {
	st, err := Open(filepath.Join(t.TempDir(), "test.db"))
	if err != nil {
		t.Fatalf("open db: %v", err)
	}
	defer st.Close()

	projDir := t.TempDir()
	saved, err := st.SaveResearchSource(ResearchSource{
		ProjectPath:    projDir,
		ItemType:       "newspaper-article",
		Title:          "Original Novel in Esperanto",
		Author:         "Georges Stroele",
		ContainerTitle: "The Herald",
		Year:           "1918",
		URL:            "https://trove.nla.gov.au/example",
		ArchiveURL:     "https://web.archive.org/web/2026/https://trove.nla.gov.au/example",
		CitedIn:        "abouttheauthor.xhtml",
	})
	if err != nil {
		t.Fatalf("SaveResearchSource: %v", err)
	}
	if saved.ID <= 0 || saved.CiteKey == "" {
		t.Fatalf("expected valid ID and auto citeKey, got %+v", saved)
	}

	res, err := st.GenerateProjectBibliographyMD(projDir, "Lilio", "chicago")
	if err != nil {
		t.Fatalf("GenerateProjectBibliographyMD: %v", err)
	}
	if res.SourceCount != 1 {
		t.Fatalf("expected 1 source, got %d", res.SourceCount)
	}
	raw, err := os.ReadFile(filepath.Join(projDir, "bibliography.md"))
	if err != nil {
		t.Fatalf("read bibliography.md: %v", err)
	}
	md := string(raw)
	for _, want := range []string{"AUTO-GENERATED FILE — DO NOT EDIT MANUALLY", "Georges Stroele", "Original Novel in Esperanto", "web.archive.org", "abouttheauthor.xhtml"} {
		if !strings.Contains(md, want) {
			t.Errorf("bibliography.md missing %q", want)
		}
	}

	bib := ExportSourcesBibTeX([]ResearchSource{*saved})
	if !strings.Contains(bib, "@article{") || !strings.Contains(bib, "Georges Stroele") {
		t.Errorf("unexpected BibTeX export: %s", bib)
	}
}
