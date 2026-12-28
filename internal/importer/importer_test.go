package importer

import (
	"archive/zip"
	"database/sql"
	"os"
	"path/filepath"
	"strings"
	"testing"

	_ "modernc.org/sqlite"
)

func writeZipFixture(t *testing.T, outPath string, files map[string]string) {
	t.Helper()
	f, err := os.Create(outPath)
	if err != nil {
		t.Fatal(err)
	}
	defer f.Close()
	zw := zip.NewWriter(f)
	for name, body := range files {
		w, err := zw.Create(name)
		if err != nil {
			t.Fatal(err)
		}
		if _, err := w.Write([]byte(body)); err != nil {
			t.Fatal(err)
		}
	}
	if err := zw.Close(); err != nil {
		t.Fatal(err)
	}
}

func TestPureGoDocxODTPagesRTFLaTeXAndBibiscoImports(t *testing.T) {
	dir := t.TempDir()

	// 1. Word .docx with headings, bold, italic, list
	docxPath := filepath.Join(dir, "novel.docx")
	writeZipFixture(t, docxPath, map[string]string{
		"word/document.xml": `<?xml version="1.0" encoding="UTF-8"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    <w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr><w:r><w:t>Chapter One</w:t></w:r></w:p>
    <w:p><w:r><w:t>Hello </w:t></w:r><w:r><w:rPr><w:b/></w:rPr><w:t>bold</w:t></w:r><w:r><w:t> and </w:t></w:r><w:r><w:rPr><w:i/></w:rPr><w:t>italic</w:t></w:r></w:p>
    <w:p><w:pPr><w:numPr/></w:pPr><w:r><w:t>Bullet Item</w:t></w:r></w:p>
  </w:body>
</w:document>`,
	})
	res, err := ImportDocument(docxPath)
	if err != nil {
		t.Fatalf("docx import failed: %v", err)
	}
	for _, want := range []string{"<h1>Chapter One</h1>", "<strong>bold</strong>", "<em>italic</em>", "<li>Bullet Item</li>"} {
		if !strings.Contains(res.XHTML, want) {
			t.Errorf("docx missing %q in:\n%s", want, res.XHTML)
		}
	}

	// 2. LibreOffice .odt with heading, italic span, footnote
	odtPath := filepath.Join(dir, "book.odt")
	writeZipFixture(t, odtPath, map[string]string{
		"content.xml": `<?xml version="1.0" encoding="UTF-8"?>
<office:document-content xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0"
  xmlns:style="urn:oasis:names:tc:opendocument:xmlns:style:1.0"
  xmlns:fo="urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0"
  xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0">
  <office:automatic-styles>
    <style:style style:name="T1" style:family="text"><style:text-properties fo:font-style="italic"/></style:style>
  </office:automatic-styles>
  <office:body><office:text>
    <text:h text:outline-level="1">LibreOffice Chapter</text:h>
    <text:p>This is <text:span text:style-name="T1">italics</text:span> in ODT.<text:note><text:note-body><text:p>Footnote text.</text:p></text:note-body></text:note></text:p>
  </office:text></office:body>
</office:document-content>`,
	})
	odtRes, err := ImportDocument(odtPath)
	if err != nil {
		t.Fatalf("odt import failed: %v", err)
	}
	for _, want := range []string{"<h1>LibreOffice Chapter</h1>", "<em>italics</em>", "Footnote text."} {
		if !strings.Contains(odtRes.XHTML, want) {
			t.Errorf("odt missing %q in:\n%s", want, odtRes.XHTML)
		}
	}

	// 3. RTF with bold, italic, Unicode (\u265?) and Win-1252 smart quotes
	rtfPath := filepath.Join(dir, "essay.rtf")
	rtfSrc := `{\rtf1\ansi\uc1{\fonttbl{\f0 Times New Roman;}}Hello {\b bold} and {\i italic} \'93quoted\'94 \emdash \u265?erizo!\par Second paragraph.}`
	if err := os.WriteFile(rtfPath, []byte(rtfSrc), 0o644); err != nil {
		t.Fatal(err)
	}
	rtfRes, err := ImportDocument(rtfPath)
	if err != nil {
		t.Fatalf("rtf import failed: %v", err)
	}
	for _, want := range []string{"<strong>bold</strong>", "<em>italic</em>", "“quoted”", "—", "ĉerizo!", "Second paragraph."} {
		if !strings.Contains(rtfRes.XHTML, want) {
			t.Errorf("rtf missing %q in:\n%s", want, rtfRes.XHTML)
		}
	}

	// 4. LaTeX / TeX with \title, \chapter, \emph, \textbf, \footnote, accents
	texPath := filepath.Join(dir, "paper.tex")
	texSrc := "\\documentclass{book}\n\\title{Gibraltar Notes}\n\\begin{document}\n\\chapter{The Rock}\nA ``great'' view --- with \\emph{emphasis}, \\textbf{strength}, caf\\'e, and \\^cerizo.\\footnote{See archive.today!}\n\\begin{itemize}\n\\item First point\n\\end{itemize}\n\\end{document}"
	if err := os.WriteFile(texPath, []byte(texSrc), 0o644); err != nil {
		t.Fatal(err)
	}
	texRes, err := ImportDocument(texPath)
	if err != nil {
		t.Fatalf("tex import failed: %v", err)
	}
	if texRes.Title != "Gibraltar Notes" {
		t.Errorf("expected tex title 'Gibraltar Notes', got %q", texRes.Title)
	}
	for _, want := range []string{"<h1>The Rock</h1>", "“great”", "—", "<em>emphasis</em>", "<strong>strength</strong>", "café", "ĉerizo", "<li>First point</li>", "See archive.today!"} {
		if !strings.Contains(texRes.XHTML, want) {
			t.Errorf("tex missing %q in:\n%s", want, texRes.XHTML)
		}
	}

	// 5. Apple Pages (.pages ZIP with index.xml)
	pagesPath := filepath.Join(dir, "draft.pages")
	writeZipFixture(t, pagesPath, map[string]string{
		"index.xml": `<?xml version="1.0"?><sl:document xmlns:sl="http://developer.apple.com/namespaces/sl" xmlns:sf="http://developer.apple.com/namespaces/sf"><sf:text-body><sf:p>Apple Pages prose paragraph.</sf:p></sf:text-body></sl:document>`,
	})
	pagesRes, err := ImportDocument(pagesPath)
	if err != nil || !strings.Contains(pagesRes.XHTML, "Apple Pages prose paragraph.") {
		t.Fatalf("pages import failed: err=%v xhtml=%s", err, pagesRes.XHTML)
	}

	// 6. bibisco 2 (.bibisco2 ZIP LokiJS)
	bib2Path := filepath.Join(dir, "novel.bibisco2")
	writeZipFixture(t, bib2Path, map[string]string{
		"bibisco.json": `{"collections":[
			{"name":"project","data":[{"name":"Dark Pillar"}]},
			{"name":"chapters","data":[{"id":"c1","title":"Prologue"}]},
			{"name":"scenes","data":[{"chapterid":"c1","revisions":[{"text":"<p>Storm over the bay.</p>"}]}]}
		]}`,
	})
	bib2Res, err := ImportDocument(bib2Path)
	if err != nil || bib2Res.Title != "Dark Pillar" || !strings.Contains(bib2Res.XHTML, "<h1>Prologue</h1>") || !strings.Contains(bib2Res.XHTML, "Storm over the bay.") {
		t.Fatalf("bibisco2 import failed: err=%v res=%+v", err, bib2Res)
	}

	// 7. Bibis-Go SQLite project (.db)
	bgPath := filepath.Join(dir, "story.db")
	conn, err := sql.Open("sqlite", bgPath)
	if err != nil {
		t.Fatal(err)
	}
	_, _ = conn.Exec(`CREATE TABLE chapters (id INTEGER PRIMARY KEY, position INTEGER, title TEXT);
		CREATE TABLE scenes (id INTEGER PRIMARY KEY, chapter_id INTEGER, position INTEGER, content TEXT);
		INSERT INTO chapters VALUES (1, 1, 'Arrival in Gibraltar');
		INSERT INTO scenes VALUES (1, 1, 1, 'The **sun** rose over the strait.');`)
	conn.Close()
	bgRes, err := ImportDocument(bgPath)
	if err != nil || !strings.Contains(bgRes.XHTML, "<h1>Arrival in Gibraltar</h1>") || !strings.Contains(bgRes.XHTML, "<strong>sun</strong>") {
		t.Fatalf("Bibis-Go SQLite import failed: err=%v res=%+v", err, bgRes)
	}
}

func TestNestedMarkdownEmphasis(t *testing.T) {
	cases := []struct {
		in   string
		want string
	}{
		{"***bold italic***", "<em><strong>bold italic</strong></em>"},
		{"**bold *italic* bold**", "<strong>bold <em>italic</em> bold</strong>"},
		{"*italic **bold** italic*", "<em>italic <strong>bold</strong> italic</em>"},
		{"***italic* bold**", "<strong><em>italic</em> bold</strong>"},
		{"**bold *italic***", "<strong>bold <em>italic</em></strong>"},
		{"Keep `a*b*c` literal and **bold *nested* text**.", "Keep <code>a*b*c</code> literal and <strong>bold <em>nested</em> text</strong>."},
	}
	for _, tc := range cases {
		got := inlineMarkdown(tc.in)
		if got != tc.want {
			t.Errorf("inlineMarkdown(%q) =\n  %q\nwant:\n  %q", tc.in, got, tc.want)
		}
	}
}
