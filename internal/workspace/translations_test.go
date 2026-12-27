package workspace

import (
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestComputeStatsWithSeparateTranslationFolders(t *testing.T) {
	root := t.TempDir()
	enDir := filepath.Join(root, "English")
	eoDir := filepath.Join(root, "Esperanto")
	_ = os.MkdirAll(enDir, 0o755)
	_ = os.MkdirAll(eoDir, 0o755)

	// 500 words in English (~2 pages @ 5x8"), 250 words in Esperanto (~1 page @ 5x8")
	enBody := strings.Repeat("word ", 500)
	eoBody := strings.Repeat("vorto ", 250)
	_ = os.WriteFile(filepath.Join(enDir, "ch01.xhtml"), []byte("<html><body><p>"+enBody+"</p></body></html>"), 0o644)
	_ = os.WriteFile(filepath.Join(eoDir, "ĉ01.md"), []byte("# Lilio\n\n"+eoBody), 0o644)

	stats := ComputeStatsWithTranslations(root, 5.0, 8.0, "paperback", []TranslationFolderSpec{
		{FolderPath: "English", LanguageCode: "en", Label: "English"},
		{FolderPath: "Esperanto", LanguageCode: "eo", Label: "Esperanto"},
	})

	if len(stats.Translations) != 2 {
		t.Fatalf("expected 2 translation entries, got %d", len(stats.Translations))
	}
	byFolder := map[string]TranslationFolderStats{}
	for _, tr := range stats.Translations {
		byFolder[tr.FolderPath] = tr
	}
	if en := byFolder["English"]; en.TotalWords != 500 || en.EstimatedPages != 2 {
		t.Fatalf("unexpected English translation stats: %+v", en)
	}
	if eo := byFolder["Esperanto"]; eo.TotalWords < 250 || eo.EstimatedPages != 2 {
		t.Fatalf("unexpected Esperanto translation stats: %+v", eo)
	}
}
