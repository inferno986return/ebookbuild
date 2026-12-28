package proofing

import (
	"strings"
	"testing"

	"github.com/inferno986return/ebookbuild/internal/db"
)

func TestSixLanguageSpellingGrammarStyleAndSmart(t *testing.T) {
	store, err := db.Open(":memory:")
	if err != nil {
		t.Fatalf("open db: %v", err)
	}
	defer store.Close()

	// 1. English (en-GB): red spelling, green grammar (a apple, repeated word, could of), blue style (color, in order to), purple smart (--)
	enDoc := `<?xml version="1.0" encoding="utf-8"?>
<html xmlns="http://www.w3.org/1999/xhtml" xml:lang="en-GB">
<head><title>IgnoredHeadTypo xqzpt</title></head>
<body>
<p>She ate a apple and teh color was lovely -- in order to could of won the the prize.</p>
<p>Inline French: <em xml:lang="fr">Bonjour à le monde!</em></p>
</body>
</html>`

	rep := CheckDocument(enDoc, Options{
		Language:     "auto",
		Ext:          ".xhtml",
		EnableRed:    true,
		EnableGreen:  true,
		EnableBlue:   true,
		EnablePurple: true,
	}, store)

	if rep.DetectedLanguage != "en-GB" {
		t.Fatalf("expected en-GB, got %s", rep.DetectedLanguage)
	}
	if rep.SpellingCount == 0 || rep.GrammarCount == 0 || rep.StyleCount == 0 || rep.SmartCount == 0 {
		t.Fatalf("expected all 4 MS Word wavy categories (red/green/blue/purple), got sp=%d gr=%d st=%d sm=%d issues=%+v",
			rep.SpellingCount, rep.GrammarCount, rep.StyleCount, rep.SmartCount, rep.Issues)
	}
	// Verify <head> was skipped!
	for _, it := range rep.Issues {
		if strings.Contains(it.Text, "xqzpt") {
			t.Fatalf("should have skipped <head> content, got %+v", it)
		}
	}
	// Verify inline xml:lang="fr" triggered French contraction "à le" -> "au"!
	foundFrAu := false
	foundTeh := false
	for _, it := range rep.Issues {
		if it.Code == "GR-FR-AU" && len(it.Suggestions) > 0 && it.Suggestions[0] == "au" {
			foundFrAu = true
		}
		if it.Text == "teh" && it.Category == CatSpelling && len(it.Suggestions) > 0 {
			foundTeh = true
		}
	}
	if !foundFrAu {
		t.Errorf("expected inline xml:lang=\"fr\" grammar rule GR-FR-AU ('à le' -> 'au'), got %+v", rep.Issues)
	}
	if !foundTeh {
		t.Errorf("expected spelling error with suggestions for 'teh', got %+v", rep.Issues)
	}

	// 2. Spanish, Italian, German, Esperanto, and Koine Greek grammar & spelling
	cases := []struct {
		lang     string
		doc      string
		wantCode string
	}{
		{"es", "<p>Fuimos a el mercado y vimos un gato.</p>", "GR-ES-AL"},
		{"it", "<p>Siamo andati a il mare ieri.</p>", "GR-IT-PREP"},
		{"de", "<p>Ich glaube, das ich ein Bücherregal kaufe.</p>", "GR-DE-DASS"},
		{"eo", "<p>Mi ne vidis nenion en la pomarbaro cxar laj libroj estas bonaj.</p>", "GR-EO-DNEG"},
		{"grc", "<p>Ἐν ἀρχῇ ἦν ὁ λόγοσ καὶ οὐ ἁμαρτία.</p>", "GR-GRC-SIGMA"},
		{"grc", "<p>καὶ οὐ ἁμαρτία ἐν τῷ κόσμῳ.</p>", "GR-GRC-OU"},
	}
	for _, tc := range cases {
		r := CheckDocument(tc.doc, Options{Language: tc.lang, Ext: ".xhtml", EnableRed: true, EnableGreen: true, EnableBlue: true, EnablePurple: true}, store)
		found := false
		for _, it := range r.Issues {
			if it.Code == tc.wantCode {
				found = true
				break
			}
		}
		if !found {
			t.Errorf("lang=%s: expected code %s, got %+v", tc.lang, tc.wantCode, r.Issues)
		}
	}
}

func TestInlineLangTagInheritanceAndNesting(t *testing.T) {
	store, err := db.Open(":memory:")
	if err != nil {
		t.Fatalf("open db: %v", err)
	}
	defer store.Close()

	// Nested same-name <span> inside <span xml:lang="eo"> must keep Esperanto active after inner </span>,
	// and an English word inside <span xml:lang="eo"> must NOT be falsely excused by English Webster!
	// Also test <span lang="en-US">color</span> inside en-GB (no ST-UKUS warning) vs outer "color" (ST-UKUS warning).
	doc := `<?xml version="1.0" encoding="utf-8"?>
<html xmlns="http://www.w3.org/1999/xhtml" xml:lang="en-US">
<body>
<p>The colour of the garden: <span xml:lang="eo">Jen <span class="emph">pomarbaro</span> kaj <i>bela</i> libro sed xyzblorg.</span></p>
<p>American quote: <span lang="en-US">color</span>, British prose: color.</p>
</body>
</html>`

	// Explicit per-file locale en-GB must override <html xml:lang="en-US">, while inline tags override en-GB!
	rep := CheckDocument(doc, Options{
		Language:    "en-GB",
		Ext:         ".xhtml",
		EnableRed:   true,
		EnableGreen: false,
		EnableBlue:  true,
	}, store)

	foundEOError := false
	ukusCount := 0
	for _, it := range rep.Issues {
		if it.Text == "pomarbaro" || it.Text == "bela" || it.Text == "libro" || it.Text == "kaj" {
			t.Errorf("valid Esperanto word inside nested <span xml:lang=\"eo\"> should not be flagged: %+v", it)
		}
		if it.Text == "xyzblorg" && it.Language == "eo" && it.Category == CatSpelling {
			foundEOError = true
		}
		if it.Code == "ST-UKUS" && it.Text == "color" {
			ukusCount++
		}
	}
	if !foundEOError {
		t.Errorf("expected Esperanto spelling error for 'xyzblorg' after inner </span> closed, got %+v", rep.Issues)
	}
	if ukusCount != 1 {
		t.Errorf("expected exactly 1 ST-UKUS warning for outer 'color' (not inside <span lang=\"en-US\">), got %d: %+v", ukusCount, rep.Issues)
	}
}

func TestArchivedURLAnchorHasZeroPurpleWarning(t *testing.T) {
	store, err := db.Open(":memory:")
	if err != nil {
		t.Fatalf("open db: %v", err)
	}
	defer store.Close()

	doc := `<?xml version="1.0" encoding="utf-8"?>
<html xmlns="http://www.w3.org/1999/xhtml" xml:lang="en-GB">
<body>
<p>Archived link: <a href="https://www.historyofhomeopathy.au/cook.html">https://www.historyofhomeopathy.au/cook.html</a> (archive: <a href="https://archive.ph/hBifA">https://archive.ph/hBifA</a>)</p>
<p>Unarchived link: <a href="https://eo.wikipedia.org/wiki/Edith_Alleyne_Sinnotte">https://eo.wikipedia.org/wiki/Edith_Alleyne_Sinnotte</a> (archive: )</p>
<p>Bare URL with archive: https://welearnwelsh.com/blog/common-welsh-surnames/ (archive: https://archive.ph/kvXR1)</p>
</body>
</html>`

	rep := CheckDocument(doc, Options{
		Language:     "en-GB",
		Ext:          ".xhtml",
		EnablePurple: true,
	}, store)

	for _, it := range rep.Issues {
		if strings.Contains(it.Text, "historyofhomeopathy.au") {
			t.Fatalf("expected ZERO purple URL warning for <a> paired with archive.ph mirror, got %+v", it)
		}
	}
	foundArchiveHint := false
	foundBareHint := false
	for _, it := range rep.Issues {
		if it.Code == "SM-URL-ARCHIVE" && strings.Contains(it.Text, "eo.wikipedia.org") {
			foundArchiveHint = true
		}
		if it.Code == "SM-URL" && strings.Contains(it.Text, "welearnwelsh.com") {
			foundBareHint = true
		}
	}
	if !foundArchiveHint {
		t.Errorf("expected SM-URL-ARCHIVE for unarchived <a> link, got %+v", rep.Issues)
	}
	if !foundBareHint {
		t.Errorf("expected SM-URL for bare non-<a> URL, got %+v", rep.Issues)
	}
}
