package epub_test

import (
	"os"
	"path/filepath"
	"strings"
	"testing"

	"github.com/inferno986return/ebookbuild/internal/epub"
	"github.com/inferno986return/ebookbuild/internal/workspace"
)

func TestPortugueseStarterProjectAndEPUBImportRoundTrip(t *testing.T) {
	// 1. Create a Portuguese (pt-PT) book project
	srcDir := filepath.Join(t.TempDir(), "livro-pt")
	if err := workspace.CreateStarterProjectWithLanguage(srcDir, "Crónicas de Lisboa", "Fernando Pessoa", "Motley Press", "paperback", "pt-PT", 5.0, 8.0); err != nil {
		t.Fatalf("CreateStarterProjectWithLanguage: %v", err)
	}
	meta, err := epub.LoadMetadata(srcDir)
	if err != nil {
		t.Fatalf("LoadMetadata: %v", err)
	}
	if meta.Language != "pt-PT" {
		t.Fatalf("expected pt-PT language, got %q", meta.Language)
	}
	if meta.TocTitle != "Índice" {
		t.Fatalf("expected localized Portuguese TocTitle 'Índice', got %q", meta.TocTitle)
	}
	// Add nested subheadings to chapter1 to verify recursive TOC survival across build + import
	meta.Pages[1].Subheadings = []epub.Page{
		{PageName: "Secção I — O Tejo", FileName: "chapter1.xhtml#tejo"},
		{PageName: "Secção II — Saudade", FileName: "chapter1.xhtml#saudade"},
	}
	if err := epub.SaveMetadata(srcDir, meta); err != nil {
		t.Fatalf("SaveMetadata: %v", err)
	}

	// 2. Build it into a real .epub file
	buildRes, err := epub.Build(srcDir)
	if err != nil {
		t.Fatalf("epub.Build: %v", err)
	}

	// 3. Unpack & import that .epub into a brand-new Studio project folder
	importDir := filepath.Join(t.TempDir(), "reimported-pt")
	impRes, err := epub.ImportEPUBToProject(buildRes.OutputPath, importDir)
	if err != nil {
		t.Fatalf("ImportEPUBToProject: %v", err)
	}
	if impRes.FilesExtracted < 4 {
		t.Fatalf("expected >=4 extracted files, got %d", impRes.FilesExtracted)
	}
	reMeta, err := epub.LoadMetadata(importDir)
	if err != nil {
		t.Fatalf("LoadMetadata(importDir): %v", err)
	}
	if reMeta.Title != "Crónicas de Lisboa" {
		t.Errorf("imported title = %q, want Crónicas de Lisboa", reMeta.Title)
	}
	if reMeta.Language != "pt-PT" {
		t.Errorf("imported language = %q, want pt-PT", reMeta.Language)
	}
	if len(reMeta.Pages) < 2 {
		t.Fatalf("expected >=2 imported spine pages, got %+v", reMeta.Pages)
	}
	if len(reMeta.Pages[1].Subheadings) != 2 {
		t.Errorf("expected 2 preserved nested subheadings on chapter1, got %+v", reMeta.Pages[1].Subheadings)
	}

	// 4. Re-build the imported project cleanly!
	if _, err := epub.Build(importDir); err != nil {
		t.Fatalf("rebuild of imported EPUB project failed: %v", err)
	}
}

func TestAutoDetectSubfolderMetadataAndRootFolder(t *testing.T) {
	repoDir := t.TempDir()
	oebps := filepath.Join(repoDir, "e-book", "OEBPS")
	if err := os.MkdirAll(oebps, 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(oebps, "themarkofstcrispin.xhtml"), []byte(`<html xmlns="http://www.w3.org/1999/xhtml"><head><title>Story</title></head><body><p>Hi</p></body></html>`), 0o644); err != nil {
		t.Fatal(err)
	}
	// Place real-world Motley Press style Metadata.json (capital M, rootFolder: "e-book", string bools, legacy keys, nested subheadings)
	raw := `{
		"rootFolder": "e-book",
		"containerFolder": "OEBPS",
		"epubVersion": 3.3,
		"enableNcx": "true",
		"copyrightNotice:": "Copyright (C) 2025 Motley Press.",
		"minifyXHTMLwhitespace": "true",
		"title": "The Mark of St. Crispin",
		"language": "en",
		"pages": [
			{
				"pageName": "Editor’s Notes",
				"fileName": "editorsnotes.xhtml",
				"subheadings": [
					{
						"pageName": "<i>All for Love</i>",
						"fileName": "editorsnotes.xhtml#world-well-lost",
						"subheadings": [
							{ "pageName": "Classical unities", "fileName": "editorsnotes.xhtml#classical-unities" }
						]
					}
				]
			}
		]
	}`
	if err := os.WriteFile(filepath.Join(repoDir, "e-book", "Metadata.json"), []byte(raw), 0o644); err != nil {
		t.Fatal(err)
	}

	m, err := epub.LoadMetadata(repoDir)
	if err != nil {
		t.Fatalf("LoadMetadata subfolder auto-detect failed: %v", err)
	}
	if !strings.HasSuffix(m.ResolvedMetadataPath, "e-book/Metadata.json") {
		t.Errorf("expected ResolvedMetadataPath e-book/Metadata.json, got %q", m.ResolvedMetadataPath)
	}
	if m.ResolvedContentPrefix != "e-book/OEBPS" {
		t.Errorf("expected ResolvedContentPrefix e-book/OEBPS, got %q", m.ResolvedContentPrefix)
	}
	if !bool(m.EnableNcx) || !bool(m.MinifyXHTMLWhitespace) || m.CopyrightNotice != "Copyright (C) 2025 Motley Press." {
		t.Errorf("legacy field mapping failed: ncx=%v minWS=%v notice=%q", m.EnableNcx, m.MinifyXHTMLWhitespace, m.CopyrightNotice)
	}
	if len(m.Pages) != 1 || len(m.Pages[0].Subheadings) != 1 || len(m.Pages[0].Subheadings[0].Subheadings) != 1 {
		t.Errorf("nested subheadings not preserved: %+v", m.Pages)
	}

	// Verify natural numerical sorting (1, 2, 3, 10, 100 — not 1, 10, 100, 2)
	if !workspace.NaturalLess("ch2.xhtml", "ch10.xhtml") || !workspace.NaturalLess("ch10.xhtml", "ch100.xhtml") || !workspace.NaturalLess("1.png", "2.png") {
		t.Errorf("workspace.NaturalLess failed numerical sort expectations")
	}

	// Verify Live EPUB Simulator opens project directly from disk without compiling .epub
	sim, err := epub.OpenProjectAsLiveBook(repoDir)
	if err != nil {
		t.Fatalf("OpenProjectAsLiveBook: %v", err)
	}
	if len(sim.Chapters) == 0 || len(sim.TOC) == 0 {
		t.Errorf("expected live simulator chapters & nested TOC, got %+v", sim)
	}
}
