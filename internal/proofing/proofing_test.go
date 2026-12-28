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

func TestPortugueseProofingAndAutoLangTags(t *testing.T) {
	store, err := db.Open(":memory:")
	if err != nil {
		t.Fatalf("open db: %v", err)
	}
	defer store.Close()

	// 1. Portuguese proofing (pt-PT / pt-BR)
	ptDoc := `<?xml version="1.0" encoding="utf-8"?>
<html xmlns="http://www.w3.org/1999/xhtml" xml:lang="pt-PT" lang="pt-PT">
<body>
<p>Este livro tem um capítulo sobre a língua portuguesa, a tipografia, a biblioteca e a saudade de Lisboa.</p>
<p>Palavra inventada: xyzqqqzz.</p>
</body>
</html>`
	ptRep := CheckDocument(ptDoc, Options{
		Language:  "auto",
		Ext:       ".xhtml",
		EnableRed: true,
	}, store)
	if ptRep.DetectedLanguage != "pt-PT" {
		t.Fatalf("expected detected language pt-PT, got %q", ptRep.DetectedLanguage)
	}
	foundUnknown := false
	for _, it := range ptRep.Issues {
		if strings.EqualFold(it.Text, "xyzqqqzz") {
			foundUnknown = true
		}
		if strings.EqualFold(it.Text, "saudade") || strings.EqualFold(it.Text, "capítulo") || strings.EqualFold(it.Text, "tipografia") {
			t.Fatalf("valid Portuguese word %q should not be flagged as misspelled: %+v", it.Text, it)
		}
	}
	if !foundUnknown {
		t.Fatalf("expected bogus Portuguese word xyzqqqzz to be flagged, got %+v", ptRep.Issues)
	}

	// 2. Auto xml:lang detection on <html> root + untagged foreign <i>/<em> phrase
	autoDoc := `<?xml version="1.0" encoding="utf-8"?>
<html xmlns="http://www.w3.org/1999/xhtml">
<body>
<p>This English manuscript quotes Italian: <i>Un giorno passai vicino ad un cartello stradale nella strada del silenzio</i>.</p>
</body>
</html>`
	autoRep := CheckDocument(autoDoc, Options{
		Language:     "en-GB",
		Ext:          ".xhtml",
		EnablePurple: true,
	}, store)
	foundRoot := false
	foundInline := false
	for _, it := range autoRep.Issues {
		if it.Code == "SM-LANG-ROOT" && len(it.Suggestions) > 0 && strings.Contains(it.Suggestions[0], `xml:lang="en-GB"`) {
			foundRoot = true
		}
		if it.Code == "SM-LANG-INLINE" && len(it.Suggestions) > 0 && strings.Contains(it.Suggestions[0], `xml:lang="it"`) {
			foundInline = true
		}
	}
	if !foundRoot {
		t.Errorf("expected SM-LANG-ROOT quick-fix for <html> missing xml:lang, got %+v", autoRep.Issues)
	}
	if !foundInline {
		t.Errorf("expected SM-LANG-INLINE quick-fix for untagged Italian <i> span, got %+v", autoRep.Issues)
	}
}

func TestEditorialConventionsAndRenumberReferences(t *testing.T) {
	store, err := db.Open(":memory:")
	if err != nil {
		t.Fatalf("open db: %v", err)
	}
	defer store.Close()

	// 1. i.e. / e.g. context awareness + en-GB dashes + modular US honourific dots & colon time
	doc := `<?xml version="1.0" encoding="utf-8"?>
<html xmlns="http://www.w3.org/1999/xhtml" xml:lang="en-GB" lang="en-GB">
<body>
<p>Bring fruit (e.g. an apple) and a typescript (i.e. a typewritten manuscript) for Dr. Godfrey Garrick M.D. at 6:30 pm.</p>
<p>This clause – set with spaced en dashes – is British house style.</p>
<p class="quote right">—Charles Lamb</p>
<p>Flagged UK dot time 6.30pm and undotted Mr Smith and spaced hyphen - clause.</p>
</body>
</html>`
	rep := CheckDocument(doc, Options{
		Language:      "en-GB",
		Ext:           ".xhtml",
		EnableGreen:   true,
		EnableBlue:    true,
		EnablePurple:  true,
		DashStyle:     "uk-en-em-attribution",
		HonorificDots: "us",
		TimeFormat:    "us-colon",
	}, store)

	foundTime, foundTitle, foundHyphen := false, false, false
	for _, it := range rep.Issues {
		if it.Code == "GR-CAP" {
			t.Fatalf("false sentence-cap error after e.g./i.e./M.D./Dr.: %+v", it)
		}
		if it.Code == "SM-DASH-ENGB" && strings.Contains(it.Text, "—") {
			t.Fatalf("quote attribution em dash —Charles Lamb should NOT be flagged: %+v", it)
		}
		if it.Code == "ST-TIME-FMT" && strings.Contains(it.Text, "6.30pm") {
			foundTime = true
		}
		if it.Code == "ST-TITLE-DOT" && it.Text == "Mr" {
			foundTitle = true
		}
		if it.Code == "SM-DASH-HYPHEN" {
			foundHyphen = true
		}
	}
	if !foundTime || !foundTitle || !foundHyphen {
		t.Errorf("expected modular time/title/hyphen flags, got time=%v title=%v hyphen=%v issues=%+v", foundTime, foundTitle, foundHyphen, rep.Issues)
	}

	// 2. Snippet language detection (Spanish LatAm vs Castilian, Portuguese, Italian, German, Esperanto)
	if r := DetectSnippetLanguage("Ustedes usan la computadora y el celular."); r.Code != "es-419" {
		t.Errorf("expected es-419, got %+v", r)
	}
	if r := DetectSnippetLanguage("Vosotros usáis el ordenador y el coche."); r.Code != "es-ES" {
		t.Errorf("expected es-ES, got %+v", r)
	}
	if r := DetectSnippetLanguage("A saudade do coração não acaba."); r.Code != "pt" {
		t.Errorf("expected pt, got %+v", r)
	}

	// 3. Auto-renumbering XHTML citations & Markdown footnotes
	xhtmlIn := `<p>First.<a id="cit-5" href="#ref-5"><sup>5</sup></a> Second.<a id="cit-9" href="#ref-9"><sup>9</sup></a></p>
<p><a id="ref-5" href="#cit-5">5.</a> Note A</p>
<p><a id="ref-9" href="#cit-9">9.</a> Note B</p>`
	rX := RenumberReferences(xhtmlIn, ".xhtml")
	if !strings.Contains(rX.Content, `id="cit-1" href="#ref-1"><sup>1</sup>`) || !strings.Contains(rX.Content, `id="ref-2" href="#cit-2">2.</a>`) {
		t.Errorf("XHTML renumbering failed: %s", rX.Content)
	}

	mdIn := "Alpha[^alpha] and Beta[^9].\n\n[^alpha]: First\n[^9]: Second\n"
	rM := RenumberReferences(mdIn, ".md")
	if !strings.Contains(rM.Content, "Alpha[^1] and Beta[^2].") || !strings.Contains(rM.Content, "[^2]: Second") {
		t.Errorf("Markdown footnote renumbering failed: %s", rM.Content)
	}

	// 4. Purple street address Smart Tag (SM-ADDRESS) & Italic Title Case (GR-TITLE-CASE)
	addrTitleDoc := `<?xml version="1.0" encoding="utf-8"?>
<html xmlns="http://www.w3.org/1999/xhtml" xml:lang="en-GB">
<body>
<p>She lived at 21 Wolseley Street and wrote <i>The Mark Of St. crispin</i> and visited Via Giulia 116, Roma.</p>
</body>
</html>`
	atRep := CheckDocument(addrTitleDoc, Options{
		Language:     "en-GB",
		Ext:          ".xhtml",
		EnableGreen:  true,
		EnablePurple: true,
	}, store)
	foundAddr, foundTitleCase := false, false
	for _, it := range atRep.Issues {
		if it.Code == "SM-ADDRESS" && strings.Contains(it.Text, "21 Wolseley Street") {
			foundAddr = true
		}
		if it.Code == "GR-TITLE-CASE" && len(it.Suggestions) > 0 && it.Suggestions[0] == "The Mark of St. Crispin" {
			foundTitleCase = true
		}
	}
	if !foundAddr {
		t.Errorf("expected SM-ADDRESS purple tag for 21 Wolseley Street, got %+v", atRep.Issues)
	}
	if !foundTitleCase {
		t.Errorf("expected GR-TITLE-CASE suggestion 'The Mark of St. Crispin', got %+v", atRep.Issues)
	}
}
