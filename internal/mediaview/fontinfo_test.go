package mediaview

import (
	"path/filepath"
	"strings"
	"testing"
)

func TestInspectBundledTrueTypeFontDataURL(t *testing.T) {
	fontPath := filepath.Join("..", "..", "frontend", "dist", "fonts", "Charis-Regular.ttf")
	fi, err := InspectFont(fontPath)
	if err != nil {
		t.Fatalf("InspectFont(%s): %v", fontPath, err)
	}
	if fi.Format != "TrueType" {
		t.Errorf("expected TrueType, got %q", fi.Format)
	}
	if fi.MimeType != "font/ttf" {
		t.Errorf("expected font/ttf, got %q", fi.MimeType)
	}
	if !strings.HasPrefix(fi.DataURL, "data:font/ttf;base64,") {
		t.Errorf("expected data:font/ttf;base64,... DataURL, got prefix %q", fi.DataURL[:min(32, len(fi.DataURL))])
	}
	if fi.GlyphCount <= 0 {
		t.Errorf("expected positive glyph count, got %d", fi.GlyphCount)
	}
	if fi.Coverage == nil {
		t.Fatalf("expected Hyperglot coverage to be attached automatically to FontInfo")
	}
	if fi.Coverage.TotalLanguages < 35 || fi.Coverage.SupportedCount < 15 {
		t.Errorf("unexpected Hyperglot coverage stats: supported=%d total=%d", fi.Coverage.SupportedCount, fi.Coverage.TotalLanguages)
	}
}
