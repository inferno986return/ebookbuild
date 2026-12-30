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

	// Verify Unicode Block coverage table
	if rep.TotalBlocks < 70 || len(rep.Blocks) != rep.TotalBlocks {
		t.Fatalf("expected >= 70 Unicode blocks analyzed, got total=%d len=%d", rep.TotalBlocks, len(rep.Blocks))
	}
	if rep.SupportedBlocks < 15 || rep.CompleteBlocks < 3 {
		t.Fatalf("expected Literata to cover >= 15 Unicode blocks (>= 3 complete), got supported=%d complete=%d", rep.SupportedBlocks, rep.CompleteBlocks)
	}
	byBlock := map[string]UnicodeBlockCoverage{}
	for _, b := range rep.Blocks {
		byBlock[b.Name] = b
	}
	if bl := byBlock["Basic Latin"]; bl.Status != "complete" || bl.Pct != 100 || bl.Sample == "" {
		t.Fatalf("expected Basic Latin complete with sample, got %+v", bl)
	}
	if la := byBlock["Latin Extended-A"]; la.Covered < 120 || la.Pct < 95 {
		t.Fatalf("expected Latin Extended-A >=95%% in Literata, got %+v", la)
	}
	if gr := byBlock["Greek and Coptic"]; gr.Covered < 50 || gr.Sample == "" {
		t.Fatalf("expected Greek and Coptic richly covered in Literata, got %+v", gr)
	}
}
