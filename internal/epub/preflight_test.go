package epub

import (
	"os"
	"path/filepath"
	"testing"
)

func TestPreflightBufferCatchesErrorsWarningsAndInfo(t *testing.T) {
	dir := t.TempDir()
	oebps := filepath.Join(dir, "OEBPS")
	if err := os.MkdirAll(filepath.Join(oebps, "images"), 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(oebps, "images", "pic.png"), []byte("png"), 0o644); err != nil {
		t.Fatal(err)
	}

	xhtml := `<html>
<head></head>
<body>
  <h1 id="sec1">Title &amp; Sub &nbsp; &mdash;</h1>
  <h3 id="sec1">Skipped Heading</h3>
  <p id="1bad" align="center"><font>Old</font></p>
  <p></p>
  <img src="images/missing.jpg"/>
  <a href="#does-not-exist">Broken</a>
  <a href="http://example.com">Insecure</a>
  <p style="a:1" /><p style="a:2" /><p style="a:3" /><p style="a:4" /><p style="a:5" />
</body>
</html>`

	diags := PreflightBuffer(dir, "OEBPS/ch1.xhtml", xhtml, PreflightRuleConfig{})
	hasCode := func(code, sev string) bool {
		for _, d := range diags {
			if d.Code == code && d.Severity == sev {
				return true
			}
		}
		return false
	}

	// Errors
	for _, code := range []string{"PRE-XML-002", "PRE-XML-003", "PRE-XHTML-001", "PRE-XHTML-002", "PRE-XHTML-003", "PRE-LINK-001", "PRE-LINK-002"} {
		if !hasCode(code, "error") {
			t.Errorf("expected error diagnostic %s, got: %+v", code, diags)
		}
	}
	// Warnings
	for _, code := range []string{"PRE-XHTML-004", "PRE-XHTML-005", "PRE-XHTML-006", "PRE-A11Y-001", "PRE-A11Y-002", "PRE-LINK-003"} {
		if !hasCode(code, "warning") {
			t.Errorf("expected warning diagnostic %s, got: %+v", code, diags)
		}
	}
	// Info
	for _, code := range []string{"PRE-INFO-001", "PRE-INFO-002", "PRE-INFO-003", "PRE-INFO-006", "PRE-LINK-004"} {
		if !hasCode(code, "info") {
			t.Errorf("expected info diagnostic %s, got: %+v", code, diags)
		}
	}

	// Verify archive.org & all archive.today approved mirrors suppress PRE-LINK-004
	archivedXHTML := `<?xml version="1.0" encoding="utf-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xml:lang="en">
<head><title>Citations</title></head>
<body>
  <p><a href="https://web.archive.org/web/20240101000000/https://example.org/a">Wayback</a></p>
  <p><a href="https://archive.today/abcde">Today</a> <a href="https://archive.ph/abcde">PH</a> <a href="https://archive.fo/RqF33">FO</a> <a href="https://archive.is/abcde">IS</a> <a href="https://archive.md/abcde">MD</a> <a href="https://archive.li/abcde">LI</a> <a href="https://archive.vn/abcde">VN</a></p>
  <p><a href="https://www.bbc.co.uk/news/technology-47810367">BBC</a> (<a href="https://archive.fo/RqF33">archived</a>)</p>
</body>
</html>`
	archDiags := PreflightBuffer(dir, "OEBPS/refs.xhtml", archivedXHTML, PreflightRuleConfig{})
	for _, d := range archDiags {
		if d.Code == "PRE-LINK-004" {
			t.Fatalf("archived or companion-archived URL should not trigger PRE-LINK-004: %+v", d)
		}
	}

	// Verify exact line AND column reporting on XHTML diagnostics
	var foundNbsp *Diagnostic
	for i := range diags {
		if diags[i].Code == "PRE-XML-002" {
			foundNbsp = &diags[i]
			break
		}
	}
	if foundNbsp == nil || foundNbsp.Line != 4 || foundNbsp.Column < 20 || foundNbsp.EndColumn <= foundNbsp.Column || foundNbsp.Snippet == "" {
		t.Fatalf("expected exact line=4, column>=20, endColumn>col, and snippet for &nbsp;, got: %+v", foundNbsp)
	}

	// Verify separate rulelist disable + severity override
	cfg := PreflightRuleConfig{
		DisabledRules:     []string{"PRE-INFO-001", "PRE-XML-002"},
		SeverityOverrides: map[string]string{"PRE-A11Y-001": "error"},
	}
	diags2 := PreflightBuffer(dir, "OEBPS/ch1.xhtml", xhtml, cfg)
	for _, d := range diags2 {
		if d.Code == "PRE-INFO-001" || d.Code == "PRE-XML-002" {
			t.Fatalf("disabled rule %s should not be emitted", d.Code)
		}
		if d.Code == "PRE-A11Y-001" && d.Severity != "error" {
			t.Fatalf("expected PRE-A11Y-001 severity override to 'error', got %q", d.Severity)
		}
	}
}

func TestPreflightCSSAndProjectRules(t *testing.T) {
	dir := t.TempDir()
	oebps := filepath.Join(dir, "OEBPS")
	if err := os.MkdirAll(oebps, 0o755); err != nil {
		t.Fatal(err)
	}
	metaJSON := `{"title":"Test Book","language":"en","containerFolder":"OEBPS","epubCover":"missing-cover.jpg"}`
	if err := os.WriteFile(filepath.Join(dir, "metadata.json"), []byte(metaJSON), 0o644); err != nil {
		t.Fatal(err)
	}
	css := `body { position: fixed; direction: rtl; background: url("nope.png");`
	if err := os.WriteFile(filepath.Join(oebps, "style.css"), []byte(css), 0o644); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(oebps, "bad file.bmp"), []byte("BM"), 0o644); err != nil {
		t.Fatal(err)
	}

	diags := RunProjectPreflight(dir, PreflightRuleConfig{})
	found := make(map[string]string)
	for _, d := range diags {
		found[d.Code] = d.Severity
	}
	for code, wantSev := range map[string]string{
		"PRE-CSS-001":  "error",
		"PRE-CSS-002":  "warning",
		"PRE-EPUB-001": "error",
		"PRE-EPUB-002": "warning",
		"PRE-IMG-001":  "warning",
		"PRE-INFO-004": "info",
		"PRE-INFO-005": "info",
	} {
		if got, ok := found[code]; !ok || got != wantSev {
			t.Errorf("rule %s: expected severity %q, got %q (present=%v)", code, wantSev, got, ok)
		}
	}
}

func TestParseEPUBCheckOutput(t *testing.T) {
	sample := `ERROR(RSC-005): OEBPS/ch1.xhtml(14,22): Error while parsing file: entity "nbsp" was referenced.
WARNING(HTM-009): OEBPS/ch1.xhtml(3,1): Missing title element.
INFO(ACC-001): OEBPS/ch1.xhtml(8,5): Accessibility notice.`
	diags := parseEPUBCheckOutput(sample)
	if len(diags) != 3 {
		t.Fatalf("expected 3 parsed diagnostics, got %d: %+v", len(diags), diags)
	}
	if diags[0].Severity != "error" || diags[0].Code != "RSC-005" || diags[0].Line != 14 || diags[0].Column != 22 {
		t.Fatalf("unexpected first diagnostic: %+v", diags[0])
	}
	if diags[1].Severity != "warning" || diags[1].Code != "HTM-009" {
		t.Fatalf("unexpected second diagnostic: %+v", diags[1])
	}
	if diags[2].Severity != "info" || diags[2].Code != "ACC-001" {
		t.Fatalf("unexpected third diagnostic: %+v", diags[2])
	}
}
