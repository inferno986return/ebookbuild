package db

import (
	"path/filepath"
	"strings"
	"testing"
)

func TestWebster1913Dictionary(t *testing.T) {
	tmp := t.TempDir()
	store, err := Open(filepath.Join(tmp, "studio.db"))
	if err != nil {
		t.Fatalf("Open: %v", err)
	}
	defer store.Close()

	cnt := store.WebsterWordCount()
	if cnt < 100000 {
		t.Fatalf("expected >= 100,000 Webster 1913 entries, got %d", cnt)
	}
	for _, w := range []string{"solace", "pathos", "patronymic", "pseudonym", "edify", "antipodean", "incarnation", "colophon", "software", "synagogue"} {
		e, ok := store.LookupWebsterWord(w)
		if !ok {
			t.Fatalf("expected Modern English dict to define %q", w)
		}
		if len(strings.TrimSpace(e.Definition)) < 8 {
			t.Fatalf("expected clean definition for %q, got %q", w, e.Definition)
		}
		if e.Source == "" {
			t.Fatalf("expected non-empty source for %q", w)
		}
	}
	if e, ok := store.LookupWebsterWord("solace"); !ok || e.Source != "OEWN 2026" || !strings.Contains(e.Pos, "/") || e.Synonyms == "" {
		t.Fatalf("expected OEWN 2026 entry with IPA & synonyms for solace, got %+v", e)
	}
	if e, ok := store.LookupWebsterWord("cross"); !ok || !strings.Contains(strings.ToLower(e.Definition), "annoyed") || !strings.Contains(e.Pos, "adj") {
		t.Fatalf("expected cross to include adj 'annoyed/angry' definition, got %+v", e)
	}
	if e, ok := store.LookupWebsterWord("brave"); !ok || e.Synonyms == "" || e.Antonyms == "" {
		t.Fatalf("expected brave to include both synonyms and antonyms, got %+v", e)
	}
	// Verify seeded world loanwords & multi-tradition religious vocabulary (Christianity, Judaism, Islam, Buddhism, Taoism, Hinduism)
	for _, w := range []string{
		"ikigai", "wabi-sabi", "hygge", "schadenfreude", "kintsugi", "tsundoku", "sprezzatura", "saudade", "chutzpah", "samizdat",
		"theotokos", "hesychasm", "soteriology", "halakha", "shekhinah", "teshuvah",
		"tawhid", "naskh", "fiqh", "barakah", "bodhisattva", "sunyata", "vipassana", "metta",
		"wuwei", "ziran", "neidan", "qigong", "moksha", "advaita", "ahimsa", "sadhana", "darshan",
	} {
		e, ok := store.LookupWebsterWord(w)
		if !ok || len(strings.TrimSpace(e.Definition)) < 12 {
			t.Fatalf("expected enriched loanword/religious term %q in Modern English dict, got ok=%v e=%+v", w, ok, e)
		}
	}
	hits, err := store.SearchWebsterDict("antipod", 10)
	if err != nil || len(hits) == 0 {
		t.Fatalf("SearchWebsterDict(antipod) failed: err=%v hits=%d", err, len(hits))
	}

	// Verify Per-File Localisation (e.g. en-US stories + en-GB commentaries)
	if err := store.SetFileLocale("/books/crispin", "OEBPS/themarkofstcrispin.xhtml", "en-US"); err != nil {
		t.Fatalf("SetFileLocale US: %v", err)
	}
	if err := store.SetFileLocale("/books/crispin", "OEBPS/editorsnotes.xhtml", "en-GB"); err != nil {
		t.Fatalf("SetFileLocale GB: %v", err)
	}
	locs, err := store.ListProjectFileLocales("/books/crispin")
	if err != nil {
		t.Fatalf("ListProjectFileLocales: %v", err)
	}
	if locs["OEBPS/themarkofstcrispin.xhtml"] != "en-US" || locs["OEBPS/editorsnotes.xhtml"] != "en-GB" {
		t.Fatalf("unexpected file locales: %+v", locs)
	}
	if err := store.SetFileLocale("/books/crispin", "OEBPS/editorsnotes.xhtml", "auto"); err != nil {
		t.Fatalf("clear SetFileLocale: %v", err)
	}
	locs2, _ := store.ListProjectFileLocales("/books/crispin")
	if _, exists := locs2["OEBPS/editorsnotes.xhtml"]; exists {
		t.Fatalf("expected cleared locale to be deleted, got %+v", locs2)
	}
}
