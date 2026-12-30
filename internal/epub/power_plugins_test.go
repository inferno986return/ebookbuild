package epub

import (
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestPowerPluginsSuite(t *testing.T) {
	dir := t.TempDir()
	ch1 := `<?xml version="1.0" encoding="utf-8"?>
<html xmlns="http://www.w3.org/1999/xhtml">
<head><title></title></head>
<body>
<!-- TODO: verify quote attribution -->
<h1>Chapter One</h1>
<h3>Skipped Heading</h3>
<p>J. R. R. Tolkien walked 12 km -- "great"...</p>
<p><span class="calibre4">Hello <span>nested</span> world</span></p>
<p><img src="images/pic.png" /></p>
</body>
</html>`
	if err := os.WriteFile(filepath.Join(dir, "ch1.xhtml"), []byte(ch1), 0o644); err != nil {
		t.Fatal(err)
	}

	// 1. Todo Tree
	todos, err := ScanProjectTodos(dir)
	if err != nil || len(todos) != 1 || todos[0].Tag != "TODO" {
		t.Fatalf("expected 1 TODO item, got err=%v items=%+v", err, todos)
	}

	// 2. Accessibility Audit + Save Alt Texts
	a11y, err := AuditEPUBAccessibility(dir)
	if err != nil {
		t.Fatal(err)
	}
	if a11y.MissingAltCount != 1 || a11y.HeadingSkips != 1 || a11y.MissingLangFiles != 1 {
		t.Fatalf("unexpected a11y counts: %+v", a11y)
	}
	saved, err := SaveImageAltTexts(dir, []ImageAltUpdate{{File: "ch1.xhtml", Index: 0, Alt: "Map of Middle-earth"}})
	if err != nil || saved != 1 {
		t.Fatalf("SaveImageAltTexts failed: saved=%d err=%v", saved, err)
	}
	a11y2, _ := AuditEPUBAccessibility(dir)
	if a11y2.MissingAltCount != 0 || a11y2.Images[0].Alt != "Map of Middle-earth" {
		t.Fatalf("expected alt saved, got %+v", a11y2.Images)
	}

	// 3. XPath Query
	hits, err := RunProjectXPathQuery(dir, `//span[@class='calibre4']`)
	if err != nil || len(hits) != 1 {
		t.Fatalf("expected 1 XPath hit, got err=%v hits=%+v", err, hits)
	}

	// 4. TagMechanic Unwrap (preserving inner nested <span>!)
	tmRes, err := RunTagMechanic(dir, TagMechanicRequest{
		Scope:       "all",
		TagName:     "span",
		ClassFilter: "calibre4",
		Action:      "unwrap",
		DryRun:      false,
	})
	if err != nil || tmRes.TotalMatches != 1 {
		t.Fatalf("TagMechanic unwrap failed: err=%v res=%+v", err, tmRes)
	}
	afterTM, _ := os.ReadFile(filepath.Join(dir, "ch1.xhtml"))
	if strings.Contains(string(afterTM), "calibre4") || !strings.Contains(string(afterTM), "Hello <span>nested</span> world") {
		t.Fatalf("TagMechanic corrupted nested span: %s", string(afterTM))
	}

	// 5. Typogrify Polish
	typRes, err := RunTypogrifyPolish(dir, TypogrifyRequest{
		Scope:          "all",
		InitialsNBSP:   true,
		SIUnitsNBSP:    true,
		SmartQuotes:    true,
		DashesEllipsis: true,
		CollapseSpaces: true,
		DryRun:         false,
	})
	if err != nil || typRes.TotalChanges == 0 {
		t.Fatalf("Typogrify failed: err=%v res=%+v", err, typRes)
	}
	afterTyp, _ := os.ReadFile(filepath.Join(dir, "ch1.xhtml"))
	s := string(afterTyp)
	if !strings.Contains(s, "J.\u00a0R.\u00a0R. Tolkien") || !strings.Contains(s, "12\u00a0km") || !strings.Contains(s, "“great”…") {
		t.Fatalf("Typogrify output unexpected: %s", s)
	}

	// 6. XML Linearize & Pretty-Print
	lin := FormatXMLPrettyOrLinear("<p>\n\tHello\n</p>\n<p>World</p>", true)
	if strings.Contains(lin, "\n") {
		t.Fatalf("expected linearized XML without newlines, got %q", lin)
	}
	pretty := FormatXMLPrettyOrLinear("<body><p>One</p><p>Two</p></body>", false)
	if !strings.Contains(pretty, "\t<p>One</p>") {
		t.Fatalf("expected indented pretty XML, got %q", pretty)
	}

	// 7. Project-Wide Set xml:lang across all XHTML files + OPF & metadata.json
	if err := os.WriteFile(filepath.Join(dir, "ch2.xhtml"), []byte(`<?xml version="1.0" encoding="utf-8"?><html xmlns="http://www.w3.org/1999/xhtml"><head><title>2</title></head><body><p>Hi</p></body></html>`), 0o644); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(dir, "content.opf"), []byte(`<package><metadata><dc:language>en</dc:language></metadata></package>`), 0o644); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(dir, "metadata.json"), []byte(`{"title":"Test","language":"en"}`), 0o644); err != nil {
		t.Fatal(err)
	}
	langRes, err := SetProjectXHTMLLang(dir, "en-GB", true)
	if err != nil {
		t.Fatalf("SetProjectXHTMLLang failed: %v", err)
	}
	if langRes.FilesModified < 2 || !langRes.OPFUpdated || !langRes.MetaUpdated {
		t.Fatalf("unexpected SetProjectXHTMLLang result: %+v", langRes)
	}
	ch2After, _ := os.ReadFile(filepath.Join(dir, "ch2.xhtml"))
	if !strings.Contains(string(ch2After), `xml:lang="en-GB"`) || !strings.Contains(string(ch2After), `lang="en-GB"`) {
		t.Fatalf("ch2.xhtml missing xml:lang/lang: %s", string(ch2After))
	}
	opfAfter, _ := os.ReadFile(filepath.Join(dir, "content.opf"))
	if !strings.Contains(string(opfAfter), `<dc:language>en-GB</dc:language>`) {
		t.Fatalf("content.opf not updated: %s", string(opfAfter))
	}
	metaAfter, _ := os.ReadFile(filepath.Join(dir, "metadata.json"))
	if !strings.Contains(string(metaAfter), `"language":"en-GB"`) {
		t.Fatalf("metadata.json not updated: %s", string(metaAfter))
	}
}
