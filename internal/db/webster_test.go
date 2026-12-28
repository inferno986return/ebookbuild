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
	for _, w := range []string{"solace", "pathos", "patronymic", "pseudonym", "edify", "antipodean", "incarnation", "colophon"} {
		e, ok := store.LookupWebsterWord(w)
		if !ok {
			t.Fatalf("expected Webster 1913 to define %q", w)
		}
		if len(strings.TrimSpace(e.Definition)) < 10 {
			t.Fatalf("expected rich definition for %q, got %q", w, e.Definition)
		}
	}
	hits, err := store.SearchWebsterDict("antipod", 10)
	if err != nil || len(hits) == 0 {
		t.Fatalf("SearchWebsterDict(antipod) failed: err=%v hits=%d", err, len(hits))
	}
}
