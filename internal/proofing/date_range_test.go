package proofing

import (
	"strings"
	"testing"
)

func TestDateRangeAndAmbiguityProofing(t *testing.T) {
	sample := `<p>He lived 1871-1947 and fought in 1939–45. The letter was dated 04/05/2026 and the deed 14/06/1928 (ISO 2026-05-04).</p>`
	rep := CheckDocument(sample, Options{
		Language:     "en-GB",
		Ext:          ".xhtml",
		EnableRed:    false,
		EnableGreen:  false,
		EnableBlue:   false,
		EnablePurple: false,
		EnableYellow: true,
		MaxIssues:    100,
	}, nil)

	byCodeText := map[string]Issue{}
	for _, iss := range rep.Issues {
		if iss.Category != CatScripture {
			continue
		}
		byCodeText[iss.Code+":"+iss.Text] = iss
	}

	// 1. Hyphenated year range 1871-1947 -> recommends en dash 1871–1947 and reports 76 years
	if iss, ok := byCodeText["DT-RANGE-HYPHEN:1871-1947"]; !ok {
		t.Errorf("expected DT-RANGE-HYPHEN for 1871-1947, got %v", rep.Issues)
	} else {
		if !strings.Contains(iss.Message, "76 years") {
			t.Errorf("expected 76 years span in message, got %q", iss.Message)
		}
		if len(iss.Suggestions) == 0 || iss.Suggestions[0] != "1871–1947" {
			t.Errorf("expected en-dash suggestion 1871–1947, got %v", iss.Suggestions)
		}
	}

	// 2. Proper en-dash elided range 1939–45 -> DT-RANGE-INFO with 6 years + full 1939–1945 suggestion
	if iss, ok := byCodeText["DT-RANGE-INFO:1939–45"]; !ok {
		t.Errorf("expected DT-RANGE-INFO for 1939–45, got %v", rep.Issues)
	} else {
		if !strings.Contains(iss.Message, "6 years") {
			t.Errorf("expected 6 years span in message, got %q", iss.Message)
		}
		if len(iss.Suggestions) == 0 || iss.Suggestions[0] != "1939–1945" {
			t.Errorf("expected expanded suggestion 1939–1945, got %v", iss.Suggestions)
		}
	}

	// 3. Ambiguous UK/US numeric date 04/05/2026 -> DT-AMBIGUOUS offering 4 May 2026 & April 5, 2026
	if iss, ok := byCodeText["DT-AMBIGUOUS:04/05/2026"]; !ok {
		t.Errorf("expected DT-AMBIGUOUS for 04/05/2026, got %v", rep.Issues)
	} else {
		if !strings.Contains(iss.Message, "4 May 2026") || !strings.Contains(iss.Message, "April 5, 2026") {
			t.Errorf("expected both UK & US interpretations in message, got %q", iss.Message)
		}
	}

	// 4. Unambiguous UK numeric date 14/06/1928 -> DT-NUMERIC
	if iss, ok := byCodeText["DT-NUMERIC:14/06/1928"]; !ok {
		t.Errorf("expected DT-NUMERIC for 14/06/1928, got %v", rep.Issues)
	} else if !strings.Contains(iss.Message, "14 June 1928") {
		t.Errorf("expected 14 June 1928 in message, got %q", iss.Message)
	}

	// 5. ISO 8601 date 2026-05-04 should NOT be mis-flagged as a year range!
	for _, iss := range rep.Issues {
		if strings.Contains(iss.Text, "2026-05") {
			t.Errorf("ISO 8601 date should not be flagged as a year range: %+v", iss)
		}
	}
}
