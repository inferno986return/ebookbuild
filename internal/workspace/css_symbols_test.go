package workspace

import (
	"os"
	"path/filepath"
	"testing"
)

func TestExtractCSSSymbols(t *testing.T) {
	dir := t.TempDir()
	cssDir := filepath.Join(dir, "OEBPS", "styles")
	if err := os.MkdirAll(cssDir, 0o755); err != nil {
		t.Fatalf("mkdir: %v", err)
	}
	css := `/* Motley Press */
h1.heading {
	font-size: 1.7em;
	color: #D31F26;
}
p.noindent, #chapter-1 {
	text-indent: 0;
}
`
	if err := os.WriteFile(filepath.Join(cssDir, "stylesheet.css"), []byte(css), 0o644); err != nil {
		t.Fatalf("write css: %v", err)
	}

	idx := ExtractCSSSymbols(dir)
	if len(idx.Files) != 1 {
		t.Fatalf("expected 1 css file, got %v", idx.Files)
	}
	if len(idx.Classes["heading"]) != 1 || idx.Classes["heading"][0].Line != 2 {
		t.Fatalf("expected .heading at line 2, got %+v", idx.Classes["heading"])
	}
	if len(idx.Classes["noindent"]) != 1 {
		t.Fatalf("expected .noindent, got %+v", idx.Classes["noindent"])
	}
	if len(idx.IDs["chapter-1"]) != 1 || idx.IDs["chapter-1"][0].Line != 6 {
		t.Fatalf("expected #chapter-1 at line 6, got %+v", idx.IDs["chapter-1"])
	}
}
