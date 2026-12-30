package epub

import (
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestAtticusPacingPrintCSSAndEndnotes(t *testing.T) {
	dir := t.TempDir()
	oebps := filepath.Join(dir, "OEBPS")
	if err := os.MkdirAll(filepath.Join(oebps, "styles"), 0o755); err != nil {
		t.Fatal(err)
	}
	meta := &Metadata{
		ContainerFolder: "OEBPS",
		CSSFolder:       "styles",
		Title:           "Atticus Test Book",
		Language:        "en",
		Pages: []Page{
			{PageName: "Chapter One", FileName: "ch1.xhtml"},
		},
	}
	if err := SaveMetadata(dir, meta); err != nil {
		t.Fatal(err)
	}
	ch1 := `<?xml version="1.0" encoding="UTF-8"?>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops">
<head><title>Chapter One</title></head>
<body>
<h1>Chapter One</h1>
<p>First sentence with a note<sup><a epub:type="noteref" id="fnref1" href="#fn1">1</a></sup>.</p>
<aside epub:type="footnote" id="fn1"><p class="footnote"><a href="#fnref1">1.</a> Clean archival note.</p></aside>
</body>
</html>`
	if err := os.WriteFile(filepath.Join(oebps, "ch1.xhtml"), []byte(ch1), 0o644); err != nil {
		t.Fatal(err)
	}

	// 1. Pacing stats
	pace, err := GetChapterPacingStats(dir)
	if err != nil || len(pace.Chapters) != 1 || pace.TotalWords < 8 {
		t.Fatalf("GetChapterPacingStats failed: %+v err=%v", pace, err)
	}

	// 2. WriteCleanPrintCSS
	pRel, err := WriteCleanPrintCSS(dir, "@page { size: 5in 8in; }")
	if err != nil || !strings.HasSuffix(pRel, "print.css") {
		t.Fatalf("WriteCleanPrintCSS failed: %q err=%v", pRel, err)
	}

	// 3. ConvertFootnotesToEndnotes
	enRes, err := ConvertFootnotesToEndnotes(dir, "endnotes.xhtml")
	if err != nil || enRes.NotesMoved != 1 || enRes.FilesUpdated != 1 || !enRes.UpdatedMetadata {
		t.Fatalf("ConvertFootnotesToEndnotes failed: %+v err=%v", enRes, err)
	}
	ch1After, _ := os.ReadFile(filepath.Join(oebps, "ch1.xhtml"))
	if !strings.Contains(string(ch1After), `href="endnotes.xhtml#fn1"`) || strings.Contains(string(ch1After), `<aside`) {
		t.Fatalf("chapter links not cleanly rewritten: %s", string(ch1After))
	}
	enDoc, _ := os.ReadFile(filepath.Join(oebps, "endnotes.xhtml"))
	if !strings.Contains(string(enDoc), `href="ch1.xhtml#fnref1"`) || !strings.Contains(string(enDoc), `Clean archival note.`) {
		t.Fatalf("endnotes.xhtml missing backlink or text: %s", string(enDoc))
	}
}
