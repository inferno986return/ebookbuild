package pdftools

import (
	"path/filepath"
	"strings"
	"testing"
)

func TestPureGoSignedPDFAndExtractText(t *testing.T) {
	dir := t.TempDir()
	out := filepath.Join(dir, "proof-signed.pdf")
	res, err := GeneratePureGoSignedPDF("Motley Proof", "Hal Motley", "Approved for EPUB 3.3 Release", "Chapter 1 verified cleanly.", out)
	if err != nil {
		t.Fatalf("GeneratePureGoSignedPDF: %v", err)
	}
	if res.NewSizeBytes < 200 {
		t.Fatalf("unexpected small PDF size: %d", res.NewSizeBytes)
	}
	txt, _, err := ExtractText(out)
	if err != nil {
		t.Fatalf("ExtractText: %v", err)
	}
	if !strings.Contains(txt, "Hal Motley") || !strings.Contains(txt, "Chapter 1 verified cleanly") {
		t.Fatalf("expected signed text in extracted output, got: %q", txt)
	}
}
