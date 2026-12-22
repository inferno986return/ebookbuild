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
	found, err := store.ListLibraryBooks("epub", "title_asc", "Studio Builds", "", "all", "Motley", true)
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

func TestNestedTOCSpanLabelsHTMLDescAndPDFCollection(t *testing.T) {
	dir := t.TempDir()

	// 1. Build a synthetic EPUB 3 archive with nested <ol>, <a><span>1.</span> Title</a>, dc:subject, HTML dc:description, and mixed-case font path
	epubPath := filepath.Join(dir, "dark_pillar.epub")
	f, err := os.Create(epubPath)
	if err != nil {
		t.Fatalf("create epub: %v", err)
	}
	zw := zip.NewWriter(f)
	addEntry := func(name, content string) {
		w, werr := zw.Create(name)
		if werr != nil {
			t.Fatalf("zip create %s: %v", name, werr)
		}
		_, _ = w.Write([]byte(content))
	}
	addEntry("mimetype", "application/epub+zip")
	addEntry("META-INF/container.xml", `<?xml version="1.0"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles>
</container>`)
	addEntry("OEBPS/content.opf", `<?xml version="1.0" encoding="utf-8"?>
<package version="3.0" xmlns="http://www.idpf.org/2007/opf" xmlns:dc="http://purl.org/dc/elements/1.1/">
  <metadata>
    <dc:title>Dark Pillar</dc:title>
    <dc:creator>Hal Motley</dc:creator>
    <dc:publisher>Motley Press</dc:publisher>
    <dc:language>en-GB</dc:language>
    <dc:subject>Fiction</dc:subject>
    <dc:subject>Speculative</dc:subject>
    <dc:description>&lt;p&gt;A &lt;em&gt;dark&lt;/em&gt; tale &amp;amp; mystery.&lt;/p&gt;</dc:description>
  </metadata>
  <manifest>
    <item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>
    <item id="ch1" href="Chapter 1.xhtml" media-type="application/xhtml+xml"/>
    <item id="font1" href="Fonts/TitleFont.TTF" media-type="font/ttf"/>
  </manifest>
  <spine><itemref idref="ch1"/></spine>
</package>`)
	addEntry("OEBPS/nav.xhtml", `<?xml version="1.0" encoding="utf-8"?>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops">
<body>
  <nav epub:type="toc">
    <ol>
      <li>
        <span>Part I: Foundations</span>
        <ol>
          <li><a href="Chapter%201.xhtml"><span class="num">1.</span> The Dark Pillar</a>
            <ol>
              <li><a href="Chapter%201.xhtml#sec1"><em>Section</em> Alpha</a></li>
            </ol>
          </li>
        </ol>
      </li>
    </ol>
  </nav>
</body>
</html>`)
	addEntry("OEBPS/Chapter 1.xhtml", `<?xml version="1.0" encoding="utf-8"?><html xmlns="http://www.w3.org/1999/xhtml"><body><h1 id="sec1">The Dark Pillar</h1></body></html>`)
	addEntry("OEBPS/Fonts/TitleFont.TTF", "FAKEFONT")
	_ = zw.Close()
	_ = f.Close()

	// Verify nested TOC parsing preserves full label text across nested <span>/<em> and resolves URL-encoded href
	rb, err := epub.OpenEPUBForReading("sess-nested", epubPath)
	if err != nil {
		t.Fatalf("open nested epub: %v", err)
	}
	if len(rb.TOC) != 1 || rb.TOC[0].Title != "Part I: Foundations" || len(rb.TOC[0].Children) != 1 {
		t.Fatalf("unexpected root TOC: %+v", rb.TOC)
	}
	chNode := rb.TOC[0].Children[0]
	if chNode.Title != "1. The Dark Pillar" || chNode.Depth != 1 || chNode.ChapterIndex != 0 {
		t.Fatalf("unexpected chapter TOC node: %+v", chNode)
	}
	if len(chNode.Children) != 1 || chNode.Children[0].Title != "Section Alpha" || chNode.Children[0].Depth != 2 || chNode.Children[0].Fragment != "sec1" {
		t.Fatalf("unexpected sub-section TOC node: %+v", chNode.Children)
	}
	if _, canonical, ok := rb.LookupFile("oebps/fonts/titlefont.ttf"); !ok || canonical != "OEBPS/Fonts/TitleFont.TTF" {
		t.Fatalf("expected case-insensitive LookupFile to find font, got ok=%v canonical=%q", ok, canonical)
	}

	// Verify EPUB subject & HTML description extraction
	epubLib, err := epub.ExtractLibraryBook(epubPath, "Published")
	if err != nil {
		t.Fatalf("extract epub lib: %v", err)
	}
	if epubLib.MediaType != "epub" || epubLib.Subject != "Fiction, Speculative" {
		t.Fatalf("unexpected epub mediaType/subject: %+v", epubLib)
	}
	if epubLib.Description != "<p>A <em>dark</em> tale &amp; mystery.</p>" && epubLib.Description != "<p>A <em>dark</em> tale & mystery.</p>" {
		t.Fatalf("unexpected decoded HTML description: %q", epubLib.Description)
	}

	// 2. Build a synthetic minimal PDF and verify ExtractLibraryPDF
	pdfPath := filepath.Join(dir, "proof_manual.pdf")
	pdfContent := "%PDF-1.7\n1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n2 0 obj\n<< /Type /Pages /Count 12 /Kids [3 0 R] >>\nendobj\n3 0 obj\n<< /Type /Page /Parent 2 0 R >>\nendobj\n4 0 obj\n<< /Title (Typesetting Manual) /Author (Hal Motley) /Subject (Typography) /Producer (Motley Press) /ModDate (D:20261218193000Z) >>\nendobj\n%%EOF\n"
	if err := os.WriteFile(pdfPath, []byte(pdfContent), 0o644); err != nil {
		t.Fatalf("write pdf: %v", err)
	}
	pdfLib, err := epub.ExtractLibraryPDF(pdfPath, "Reference")
	if err != nil {
		t.Fatalf("extract pdf lib: %v", err)
	}
	if pdfLib.MediaType != "pdf" || pdfLib.Title != "Typesetting Manual" || pdfLib.Author != "Hal Motley" ||
		pdfLib.Subject != "Typography" || pdfLib.Publisher != "Motley Press" || pdfLib.PageCount != 12 || pdfLib.EpubVersion != "PDF 1.7" {
		t.Fatalf("unexpected pdf metadata: %+v", pdfLib)
	}

	// 3. Verify separated EPUB vs PDF collections and Language / Publisher / Subject sorting in SQLite
	store, err := db.Open(":memory:")
	if err != nil {
		t.Fatalf("open db: %v", err)
	}
	defer store.Close()

	if _, err := store.UpsertLibraryBook(epubLib); err != nil {
		t.Fatalf("upsert epub: %v", err)
	}
	if _, err := store.UpsertLibraryBook(pdfLib); err != nil {
		t.Fatalf("upsert pdf: %v", err)
	}
	epubLib2 := epubLib
	epubLib2.FilePath = filepath.Join(dir, "alpha_fr.epub")
	epubLib2.Title = "Alpha French"
	epubLib2.Language = "fr"
	epubLib2.Publisher = "Atelier Press"
	epubLib2.Subject = "Art History"
	epubLib2.SHA256 = "distinct-sha256-alpha-fr"
	if _, err := store.UpsertLibraryBook(epubLib2); err != nil {
		t.Fatalf("upsert epub2: %v", err)
	}

	epubs, err := store.ListLibraryBooks("epub", "subject_asc", "All Books", "", "all", "", true)
	if err != nil || len(epubs) != 2 || epubs[0].Subject != "Art History" {
		t.Fatalf("expected 2 epubs sorted by subject, got err=%v items=%+v", err, epubs)
	}
	epubsByPub, err := store.ListLibraryBooks("epub", "publisher_asc", "All Books", "", "all", "", true)
	if err != nil || len(epubsByPub) != 2 || epubsByPub[0].Publisher != "Atelier Press" {
		t.Fatalf("expected publisher sort, got err=%v items=%+v", err, epubsByPub)
	}
	epubsByLang, err := store.ListLibraryBooks("epub", "language_asc", "All Books", "", "all", "", true)
	if err != nil || len(epubsByLang) != 2 || epubsByLang[0].Language != "en-GB" {
		t.Fatalf("expected language sort, got err=%v items=%+v", err, epubsByLang)
	}
	pdfs, err := store.ListLibraryBooks("pdf", "title_asc", "All PDFs", "", "all", "", true)
	if err != nil || len(pdfs) != 1 || pdfs[0].Title != "Typesetting Manual" {
		t.Fatalf("expected 1 pdf in PDF Collection, got err=%v items=%+v", err, pdfs)
	}
}
