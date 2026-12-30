package epub

import (
	"image"
	"image/color"
	"image/png"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func writeTinyPNG(t *testing.T, p string, w, h int) {
	t.Helper()
	img := image.NewRGBA(image.Rect(0, 0, w, h))
	img.Set(0, 0, color.RGBA{255, 0, 0, 255})
	f, err := os.Create(p)
	if err != nil {
		t.Fatalf("create png: %v", err)
	}
	defer f.Close()
	if err := png.Encode(f, img); err != nil {
		t.Fatalf("encode png: %v", err)
	}
}

func TestSigilReportsSplitMergeTOCAndPipeline(t *testing.T) {
	dir := t.TempDir()
	oebps := filepath.Join(dir, "OEBPS")
	styles := filepath.Join(oebps, "styles")
	imgs := filepath.Join(oebps, "images")
	for _, d := range []string{oebps, styles, imgs} {
		if err := os.MkdirAll(d, 0o755); err != nil {
			t.Fatal(err)
		}
	}

	meta := &Metadata{
		ContainerFolder: "OEBPS",
		CSSFolder:       "styles",
		ImagesFolder:    "images",
		Title:           "Sigil Test Book",
		Language:        "en",
		Pages: []Page{
			{PageName: "Chapter One", FileName: "ch1.xhtml"},
		},
	}
	if err := SaveMetadata(dir, meta); err != nil {
		t.Fatalf("SaveMetadata: %v", err)
	}

	if err := os.WriteFile(filepath.Join(styles, "book.css"), []byte(".noindent { text-indent: 0; }\n.unused-rule { color: red; }\n"), 0o644); err != nil {
		t.Fatal(err)
	}
	writeTinyPNG(t, filepath.Join(imgs, "used.png"), 12, 8)
	writeTinyPNG(t, filepath.Join(imgs, "orphan.png"), 16, 16)

	ch1 := `<?xml version="1.0" encoding="UTF-8"?>
<html xmlns="http://www.w3.org/1999/xhtml">
<head><title>Chapter One</title><link href="styles/book.css" rel="stylesheet"/></head>
<body>
<h1 class="noindent">Chapter One — “Hello”</h1>
<p class="typo-class">Hello -- world! <img src="images/used.png" alt=""/> <a href="#missing-id">Broken</a></p>
<h2>Part Two Heading</h2>
<p>Second half prose with ĉefestro.</p>
</body>
</html>`
	if err := os.WriteFile(filepath.Join(oebps, "ch1.xhtml"), []byte(ch1), 0o644); err != nil {
		t.Fatal(err)
	}

	// 1. Book Reports
	rep, err := GenerateBookReports(dir)
	if err != nil {
		t.Fatalf("GenerateBookReports: %v", err)
	}
	if rep.TotalFiles != 1 || rep.TotalImages != 2 || rep.UnusedImagesCount != 1 {
		t.Fatalf("unexpected report counts: %+v", rep)
	}
	if rep.BrokenLinksCount != 1 {
		t.Fatalf("expected 1 broken anchor link, got %d", rep.BrokenLinksCount)
	}
	if rep.UndefinedClassesCount != 1 {
		t.Fatalf("expected 1 undefined class (typo-class), got %d", rep.UndefinedClassesCount)
	}
	if len(rep.UnusedCSS) != 1 || rep.UnusedCSS[0] != "unused-rule" {
		t.Fatalf("expected unused-rule in UnusedCSS, got %v", rep.UnusedCSS)
	}

	// 2. Saved Search Pipeline (dry run then apply)
	rules := []PipelineRule{{Name: "En Dash", Pattern: `\s*--\s*`, Replacement: ` – `, IsRegex: true}}
	dry, err := RunSavedSearchPipeline(dir, rules, "all", "", true)
	if err != nil || dry.TotalReplacements != 1 {
		t.Fatalf("dry run pipeline failed: %+v err=%v", dry, err)
	}
	applied, err := RunSavedSearchPipeline(dir, rules, "all", "", false)
	if err != nil || applied.FilesChanged != 1 {
		t.Fatalf("apply pipeline failed: %+v err=%v", applied, err)
	}
	afterPipe, _ := os.ReadFile(filepath.Join(oebps, "ch1.xhtml"))
	if !strings.Contains(string(afterPipe), "Hello – world!") {
		t.Fatalf("expected en dash replacement, got: %s", string(afterPipe))
	}

	// 3. Split Chapter at Cursor (before <h2>Part Two Heading</h2>)
	idx := strings.Index(string(afterPipe), "<h2>")
	// Convert byte index to UTF-16 offset
	utf16Off := 0
	for _, r := range string(afterPipe)[:idx] {
		if r > 0xFFFF {
			utf16Off += 2
		} else {
			utf16Off++
		}
	}
	sp, err := SplitChapterAtCursor(dir, "OEBPS/ch1.xhtml", utf16Off, "ch2.xhtml")
	if err != nil {
		t.Fatalf("SplitChapterAtCursor: %v", err)
	}
	if sp.NewRelPath != "OEBPS/ch2.xhtml" || sp.NewTitle != "Part Two Heading" || !sp.UpdatedMetadata {
		t.Fatalf("unexpected split result: %+v", sp)
	}

	// 4. Scan Headings & Rebuild TOC (nav.xhtml + toc.ncx)
	headings, err := ScanBookHeadings(dir)
	if err != nil || len(headings) != 2 {
		t.Fatalf("expected 2 headings, got %d err=%v", len(headings), err)
	}
	tocRes, err := RebuildBookTOC(dir, headings, 2, true)
	if err != nil || tocRes.EntriesCount != 2 || tocRes.IDsInjected != 2 {
		t.Fatalf("RebuildBookTOC failed: %+v err=%v", tocRes, err)
	}
	if _, err := os.Stat(filepath.Join(dir, filepath.FromSlash(tocRes.NavPath))); err != nil {
		t.Fatalf("nav.xhtml missing: %v", err)
	}
	if _, err := os.Stat(filepath.Join(dir, filepath.FromSlash(tocRes.NcxPath))); err != nil {
		t.Fatalf("toc.ncx missing: %v", err)
	}

	// 5. Chapter Semantics
	if err := SetChapterSemantic(dir, "ch1.xhtml", "bodymatter"); err != nil {
		t.Fatalf("SetChapterSemantic: %v", err)
	}
	sems, err := ListChapterSemantics(dir)
	if err != nil || len(sems) < 2 || sems[0].Type != "bodymatter" {
		t.Fatalf("ListChapterSemantics mismatch: %+v err=%v", sems, err)
	}

	// 6. Merge Chapters back together
	mr, err := MergeChapters(dir, []string{"OEBPS/ch1.xhtml", "OEBPS/ch2.xhtml"})
	if err != nil || len(mr.MergedRelPaths) != 1 {
		t.Fatalf("MergeChapters failed: %+v err=%v", mr, err)
	}
	mergedRaw, _ := os.ReadFile(filepath.Join(oebps, "ch1.xhtml"))
	if !strings.Contains(string(mergedRaw), "ĉefestro") {
		t.Fatalf("merged content missing part 2 prose")
	}
}
