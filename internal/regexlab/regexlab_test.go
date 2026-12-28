package regexlab

import (
	"os"
	"path/filepath"
	"strings"
	"testing"
	"unicode/utf16"
)

func TestEvaluateGoRE2CaptureAndMotleyTabs(t *testing.T) {
	input := "<p>First line</p>\n<p>Second <b>bold</b> line</p>"
	// Add two tabs before <p> using Go RE2 multiline + \t escape
	res := Evaluate(input, `^<p>`, `\t\t<p>`, true, true, false, false, false)
	if !res.Valid || res.MatchCount != 2 {
		t.Fatalf("expected 2 matches, got %+v", res)
	}
	if !strings.HasPrefix(res.Replaced, "\t\t<p>First") {
		t.Fatalf("expected two-tab prefix, got %q", res.Replaced)
	}

	// Modernize <b>...</b> to <strong>...</strong> using capture register $1
	res2 := Evaluate(input, `<b>(.*?)</b>`, `<strong>$1</strong>`, false, true, false, false, false)
	if !res2.Valid || !strings.Contains(res2.Replaced, "<strong>bold</strong>") {
		t.Fatalf("expected capture replacement, got %+v", res2)
	}
}

func TestUnicodeUTF16OffsetsAndMultiHitParagraphSearch(t *testing.T) {
	// Reproduces Lilio's real-world typography: curly quotes, em-dashes, and Esperanto diacritics before "therefore"!
	input := "<p>“Ĉiuj ŝatis Lilio’n — kaj ĝi estis bela,” she whispered; therefore, he stayed, and therefore she smiled.</p>"
	res := Evaluate(input, "therefore", "", false, true, false, true, true)
	if !res.Valid || res.MatchCount != 2 {
		t.Fatalf("expected 2 matches for 'therefore', got %+v", res)
	}

	// Verify UTF-16 Start/End slice EXACTLY to "therefore" in UTF-16 (matching JS textarea.setSelectionRange!)
	u16 := utf16.Encode([]rune(input))
	for i, m := range res.Matches {
		got := string(utf16.Decode(u16[m.Start:m.End]))
		if got != "therefore" {
			t.Fatalf("match %d UTF-16 slice mismatch: got %q (start=%d end=%d)", i, got, m.Start, m.End)
		}
	}

	// Verify SearchProject finds ALL occurrences on a long 600-char paragraph and centers preview on the match!
	dir := t.TempDir()
	longPara := "<p>" + strings.Repeat("“Ĉu vi scias?” — ", 25) + "therefore, the first hit appears deep past column 400, and therefore a second hit follows.</p>"
	if err := os.WriteFile(filepath.Join(dir, "ch01.xhtml"), []byte(longPara), 0o644); err != nil {
		t.Fatalf("write ch01: %v", err)
	}
	hits, err := SearchProject(dir, "therefore", false, false, true, 100)
	if err != nil {
		t.Fatalf("SearchProject error: %v", err)
	}
	if len(hits) != 2 {
		t.Fatalf("expected 2 project matches on the same long paragraph, got %d: %+v", len(hits), hits)
	}
	for i, h := range hits {
		if !strings.Contains(strings.ToLower(h.Preview), "therefore") {
			t.Fatalf("hit %d preview hid the match! preview=%q", i, h.Preview)
		}
		if h.EndColumn <= h.Column {
			t.Fatalf("hit %d missing EndColumn: %+v", i, h)
		}
	}
}

func TestHighVolumeEvaluateAndPerMatchReplacedExpansion(t *testing.T) {
	var sb strings.Builder
	for i := 1; i <= 250; i++ {
		sb.WriteString("<p>Line “")
		sb.WriteString(strings.Repeat("x", i%7+1))
		sb.WriteString("” with <i>word")
		sb.WriteString(string(rune('A' + (i % 26))))
		sb.WriteString("</i> end.</p>\n")
	}
	res := Evaluate(sb.String(), `<i>(word[A-Z])</i>`, `<em>$1</em>`, true, true, false, false, false)
	if !res.Valid || res.MatchCount != 250 {
		t.Fatalf("expected 250 matches, got valid=%v count=%d", res.Valid, res.MatchCount)
	}
	if res.Matches[0].Line != 1 || res.Matches[249].Line != 250 {
		t.Fatalf("line index mismatch: first=%d last=%d", res.Matches[0].Line, res.Matches[249].Line)
	}
	if res.Matches[0].Replaced != "<em>wordB</em>" {
		t.Fatalf("expected precomputed capture replacement '<em>wordB</em>', got %q", res.Matches[0].Replaced)
	}
}
