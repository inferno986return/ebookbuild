package mediaview

import (
	"path/filepath"
	"testing"
)

func TestHyperglotLiterataAndRobotoCoverage(t *testing.T) {
	litPath := filepath.Join("..", "..", "frontend", "dist", "fonts", "Literata-Roman.ttf")
	rep, err := AnalyzeFontCoverageFile(litPath)
	if err != nil {
		t.Fatalf("AnalyzeFontCoverageFile(Literata): %v", err)
	}
	if rep.TotalMapped < 500 || len(rep.Ranges) == 0 {
		t.Fatalf("expected rich cmap coverage for Literata, got mapped=%d ranges=%d", rep.TotalMapped, len(rep.Ranges))
	}
	if rep.SupportedCount < 10 {
		t.Fatalf("expected Literata to support at least 10 languages, got %d/%d", rep.SupportedCount, rep.TotalLanguages)
	}

	// Verify Esperanto & Greek support in Literata
	byCode := map[string]LanguageSupportResult{}
	for _, l := range rep.Languages {
		byCode[l.Code] = l
	}
	if byCode["en"].Status != "supported" {
		t.Fatalf("expected English supported in Literata, got %+v", byCode["en"])
	}
	if byCode["eo"].Status != "supported" {
		t.Fatalf("expected Esperanto supported in Literata, got %+v", byCode["eo"])
	}
	if byCode["el"].Status != "supported" {
		t.Fatalf("expected Modern Greek supported in Literata, got %+v", byCode["el"])
	}
	if byCode["ru"].Status != "supported" {
		t.Fatalf("expected Russian supported in Literata, got %+v", byCode["ru"])
	}
}
