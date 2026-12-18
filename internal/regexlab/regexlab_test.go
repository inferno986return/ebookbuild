package regexlab

import (
	"strings"
	"testing"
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
