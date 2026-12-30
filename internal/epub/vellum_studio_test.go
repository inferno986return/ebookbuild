package epub

import (
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestVellumStyleScaffoldAndStoreProfileBuild(t *testing.T) {
	dir := t.TempDir()
	oebps := filepath.Join(dir, "OEBPS")
	if err := os.MkdirAll(filepath.Join(oebps, "styles"), 0o755); err != nil {
		t.Fatal(err)
	}
	meta := &Metadata{
		ContainerFolder: "OEBPS",
		CSSFolder:       "styles",
		Title:           "Vellum Test Edition",
		Creator1:        "Hal Motley",
		Publisher:       "Motley Press",
		ISBN:            "978-1-234567-89-0",
		Language:        "en",
		FileName:        "vellum-test",
		Pages: []Page{
			{PageName: "Chapter One", FileName: "ch1.xhtml"},
		},
	}
	if err := SaveMetadata(dir, meta); err != nil {
		t.Fatal(err)
	}
	ch1 := `<?xml version="1.0" encoding="UTF-8"?>
<html xmlns="http://www.w3.org/1999/xhtml"><head><title>Chapter One</title><link href="styles/stylesheet.css" rel="stylesheet"/></head>
<body><h1>Chapter One</h1><p>Buy on <a href="{{STORE_REVIEW_URL}}">{{STORE_NAME}}</a>.</p></body></html>`
	if err := os.WriteFile(filepath.Join(oebps, "ch1.xhtml"), []byte(ch1), 0o644); err != nil {
		t.Fatal(err)
	}

	// 1. ApplyBookStyleCSS twice — verify idempotent delimited replacement
	relCSS, err := ApplyBookStyleCSS(dir, "h1 { text-align: center; }")
	if err != nil {
		t.Fatalf("ApplyBookStyleCSS 1: %v", err)
	}
	if _, err := ApplyBookStyleCSS(dir, "h1 { text-align: left; }"); err != nil {
		t.Fatalf("ApplyBookStyleCSS 2: %v", err)
	}
	cssBytes, _ := os.ReadFile(filepath.Join(dir, filepath.FromSlash(relCSS)))
	cssStr := string(cssBytes)
	if strings.Contains(cssStr, "text-align: center") || !strings.Contains(cssStr, "text-align: left") {
		t.Fatalf("delimited CSS replacement failed: %s", cssStr)
	}

	// 2. Scaffold copyright & also-by pages
	cp, err := ScaffoldBookElement(dir, "copyright", "", true)
	if err != nil || !cp.UpdatedMetadata || cp.SemanticType != "copyright-page" {
		t.Fatalf("ScaffoldBookElement copyright failed: %+v err=%v", cp, err)
	}
	ab, err := ScaffoldBookElement(dir, "also-by", "", true)
	if err != nil || !ab.UpdatedMetadata {
		t.Fatalf("ScaffoldBookElement also-by failed: %+v err=%v", ab, err)
	}

	// 3. Build Store-Specific EPUB (Kobo) without mutating source ch1.xhtml
	sRes, err := BuildStoreProfileEPUB(dir, StoreExportProfile{
		ID:        "kobo",
		Name:      "Rakuten Kobo",
		ReviewURL: "https://www.kobo.com/review/test",
		SeriesURL: "https://www.kobo.com/series/test",
		AuthorURL: "https://motleypress.co.uk",
	})
	if err != nil {
		t.Fatalf("BuildStoreProfileEPUB failed: %v", err)
	}
	if sRes.LinksSwapped < 1 || sRes.SizeBytes == 0 {
		t.Fatalf("unexpected store build result: %+v", sRes)
	}
	// Ensure source ch1.xhtml STILL has the token untouched!
	origCh1, _ := os.ReadFile(filepath.Join(oebps, "ch1.xhtml"))
	if !strings.Contains(string(origCh1), "{{STORE_REVIEW_URL}}") {
		t.Fatalf("source chapter was mutated during store build!")
	}
}
