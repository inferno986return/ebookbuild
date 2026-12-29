package db

import (
	"path/filepath"
	"strings"
	"testing"
)

func TestOCRConfusionsIndexAndAutoFix(t *testing.T) {
	st, err := Open(filepath.Join(t.TempDir(), "test.db"))
	if err != nil {
		t.Fatalf("open db: %v", err)
	}
	defer st.Close()

	rows, err := st.ListOCRConfusions()
	if err != nil {
		t.Fatalf("ListOCRConfusions: %v", err)
	}
	if len(rows) < 50 {
		t.Fatalf("expected >= 50 OCR confusion patterns, got %d", len(rows))
	}

	sample := "tlie book frorn vvith ﬁle aud 1n 0f"
	hits, err := st.ScanOCRMessups(sample)
	if err != nil {
		t.Fatalf("ScanOCRMessups: %v", err)
	}
	if len(hits) < 5 {
		t.Fatalf("expected >= 5 OCR messup hits, got %d", len(hits))
	}

	res, err := st.AutoFixOCRMessups(sample)
	if err != nil {
		t.Fatalf("AutoFixOCRMessups: %v", err)
	}
	for _, want := range []string{"the", "from", "with", "file", "and", "in", "of"} {
		if !strings.Contains(res.Text, want) {
			t.Errorf("expected fixed text %q to contain %q", res.Text, want)
		}
	}
	if res.FixCount < 5 {
		t.Errorf("expected >= 5 fixes, got %d", res.FixCount)
	}
}
