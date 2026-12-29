package proofing

import (
	"testing"
)

func TestSIUnitsAndPrefixesProofing(t *testing.T) {
	sample := `<p>A 13 amp plug at 230 v runs at 50 hz and 2.4 ghz across 10 Km (500 Ml) — Gerald Duckworth &amp; Co.</p>`
	rep := CheckDocument(sample, Options{
		Language:     "en-GB",
		Ext:          ".xhtml",
		EnableGreen:  true,
		EnableRed:    false,
		EnableBlue:   false,
		EnablePurple: false,
		EnableYellow: false,
		MaxIssues:    100,
	}, nil)

	wantFound := map[string]string{
		"amp": "Amp",
		"v":   "V",
		"hz":  "Hz",
		"ghz": "GHz",
		"Km":  "km",
		"Ml":  "mL",
	}
	got := map[string][]string{}
	for _, iss := range rep.Issues {
		if iss.Code == "GR-SI-UNIT" {
			got[iss.Text] = iss.Suggestions
		}
	}
	for unit, wantSugg := range wantFound {
		suggs, ok := got[unit]
		if !ok {
			t.Errorf("expected SI unit issue for %q, got %v", unit, got)
			continue
		}
		if len(suggs) == 0 || suggs[0] != wantSugg {
			t.Errorf("for %q expected top suggestion %q, got %v", unit, wantSugg, suggs)
		}
	}
	// Ensure &amp; was NOT flagged as a second "amp" issue!
	ampCount := 0
	for _, iss := range rep.Issues {
		if iss.Code == "GR-SI-UNIT" && iss.Text == "amp" {
			ampCount++
		}
	}
	if ampCount != 1 {
		t.Errorf("expected exactly 1 amp issue (ignoring &amp; entity), got %d", ampCount)
	}
}
