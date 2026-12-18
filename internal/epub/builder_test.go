package epub_test

import (
	"archive/zip"
	"os"
	"path/filepath"
	"strings"
	"testing"

	"github.com/inferno986return/ebookbuild/internal/db"
	"github.com/inferno986return/ebookbuild/internal/epub"
	"github.com/inferno986return/ebookbuild/internal/importer"
	"github.com/inferno986return/ebookbuild/internal/workspace"
)

func TestBuildAndValidateStarterEPUB(t *testing.T) {
	dir := t.TempDir()
	if err := workspace.CreateStarterProject(dir, "Motley Test Book", "Hal Motley", "Motley Press", "paperback", 5.0, 8.0); err != nil {
		t.Fatalf("create starter project: %v", err)
	}

	// Build EPUB 3.3
	res, err := epub.Build(dir)
	if err != nil {
		t.Fatalf("build epub 3.3: %v", err)
	}
	if !res.Success {
		t.Fatalf("expected clean validation, got diagnostics: %+v", res.Diagnostics)
	}
	if res.SHA256 == "" || res.MD5 == "" || res.SHA512 == "" {
		t.Fatalf("expected ARC checksums to be populated")
	}

	// Verify mimetype is entry 0 and uncompressed
	zr, err := zip.OpenReader(res.OutputPath)
	if err != nil {
		t.Fatalf("open output zip: %v", err)
	}
	defer zr.Close()
	if len(zr.File) == 0 || zr.File[0].Name != "mimetype" || zr.File[0].Method != zip.Store {
		t.Fatalf("first zip entry must be uncompressed mimetype, got: %+v", zr.File[0].FileHeader)
	}

	// Verify built-in EPUB Reader loads the compiled EPUB cleanly with TOC & Landmarks
	readerBook, err := epub.OpenEPUBForReading("test-sess", res.OutputPath)
	if err != nil {
		t.Fatalf("open built epub in reader: %v", err)
	}
	if readerBook.Title != "Motley Test Book" || len(readerBook.Chapters) < 2 {
		t.Fatalf("unexpected reader book: title=%q chapters=%d", readerBook.Title, len(readerBook.Chapters))
	}
	if len(readerBook.TOC) < 2 || len(readerBook.Landmarks) < 1 {
		t.Fatalf("expected TOC and Landmarks populated, got toc=%d landmarks=%d", len(readerBook.TOC), len(readerBook.Landmarks))
	}

	// Verify EPUB Library extraction + SQLite catalog + validation summary
	libBook, err := epub.ExtractLibraryBook(res.OutputPath, "Studio Builds")
	if err != nil {
		t.Fatalf("extract library book: %v", err)
	}
	if libBook.Title != "Motley Test Book" || libBook.ChapterCount < 2 || libBook.SHA256 == "" || libBook.MD5 == "" || libBook.SHA512 == "" {
		t.Fatalf("unexpected library book metadata: %+v", libBook)
	}
	if libBook.ErrorsCount != 0 || libBook.WarningsCount != 0 || libBook.ValidatedAt == "" {
		t.Fatalf("expected clean validation in library book, got errs=%d warns=%d validatedAt=%q diags=%s",
			libBook.ErrorsCount, libBook.WarningsCount, libBook.ValidatedAt, libBook.DiagnosticsJSON)
	}
	store, err := db.Open(":memory:")
	if err != nil {
		t.Fatalf("open memory db: %v", err)
	}
	defer store.Close()
	savedBook, err := store.UpsertLibraryBook(libBook)
	if err != nil || savedBook.ID == 0 {
		t.Fatalf("upsert library book: %v", err)
	}
	found, err := store.ListLibraryBooks("title_asc", "Studio Builds", "Motley")
	if err != nil || len(found) != 1 || found[0].SHA256 != res.SHA256 {
		t.Fatalf("list library books: err=%v found=%+v", err, found)
	}
	if err := store.UpdateLibraryBookValidation(savedBook.FilePath, 0, 1, `[{"severity":"warning","code":"TEST","message":"sample"}]`); err != nil {
		t.Fatalf("update validation: %v", err)
	}
	updated, err := store.GetLibraryBookByPath(savedBook.FilePath)
	if err != nil || updated.WarningsCount != 1 || !strings.Contains(updated.DiagnosticsJSON, "sample") {
		t.Fatalf("expected updated validation counts, got %+v (err=%v)", updated, err)
	}

	// Switch to EPUB 2.0.1 + CSS minification & unused class purging and rebuild
	meta, err := epub.LoadMetadata(dir)
	if err != nil {
		t.Fatalf("load metadata: %v", err)
	}
	meta.EpubVersion = "2.0.1"
	meta.MinifyCSSWhitespace = true
	meta.StripUnusedCSSClasses = true
	if err := epub.SaveMetadata(dir, meta); err != nil {
		t.Fatalf("save metadata: %v", err)
	}

	res2, err := epub.Build(dir)
	if err != nil {
		t.Fatalf("build epub 2.0.1: %v", err)
	}
	if !res2.Success {
		t.Fatalf("expected clean epub 2.0.1 validation, got: %+v", res2.Diagnostics)
	}
}

func TestWorkspaceStatsAndMarkdownImport(t *testing.T) {
	dir := t.TempDir()
	if err := workspace.CreateStarterProject(dir, "Stats Test", "Author", "Motley Press", "hardback", 5.0, 8.0); err != nil {
		t.Fatalf("create starter: %v", err)
	}

	stats := workspace.ComputeStats(dir, 5.0, 8.0, "hardback")
	if stats.ChapterFiles < 2 || stats.TotalWords < 20 || stats.EstimatedPages < 1 {
		t.Fatalf("unexpected stats: %+v", stats)
	}

	mdPath := filepath.Join(dir, "notes.md")
	if err := os.WriteFile(mdPath, []byte("# Prologue\n\nA **bold** beginning with *italics*.\n"), 0o644); err != nil {
		t.Fatalf("write md: %v", err)
	}
	imp, err := importer.ImportDocument(mdPath)
	if err != nil {
		t.Fatalf("import md: %v", err)
	}
	if !strings.Contains(imp.XHTML, "<strong>bold</strong>") || !strings.Contains(imp.XHTML, "<em>italics</em>") {
		t.Fatalf("unexpected imported XHTML:\n%s", imp.XHTML)
	}
}
