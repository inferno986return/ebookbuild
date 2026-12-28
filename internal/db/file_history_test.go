package db

import (
	"fmt"
	"testing"
)

func TestFileHistoryLifecycleAndDedup(t *testing.T) {
	store, err := Open(":memory:")
	if err != nil {
		t.Fatalf("open memory db: %v", err)
	}
	defer store.Close()

	id1, err := store.SaveFileHistorySnapshot("OEBPS/ch1.xhtml", "Before Edit", "<p>Hello world</p>")
	if err != nil || id1 == 0 {
		t.Fatalf("save snap 1: id=%d err=%v", id1, err)
	}
	// Identical consecutive auto-save should deduplicate and return the same ID.
	idDup, err := store.SaveFileHistorySnapshot("OEBPS/ch1.xhtml", "Saved", "<p>Hello world</p>")
	if err != nil || idDup != id1 {
		t.Fatalf("expected dedup id=%d, got id=%d err=%v", id1, idDup, err)
	}
	// Explicit manual label should always be saved even when content matches.
	idLbl, err := store.SaveFileHistorySnapshot("OEBPS/ch1.xhtml", "Draft 1 Complete", "<p>Hello world</p>")
	if err != nil || idLbl == id1 {
		t.Fatalf("expected new labeled snapshot, got id=%d err=%v", idLbl, err)
	}
	// New edited version should be saved.
	id2, err := store.SaveFileHistorySnapshot("OEBPS/ch1.xhtml", "Saved", "<p>Hello <em>brave</em> world</p>\n<p>Line 2</p>")
	if err != nil || id2 <= idLbl {
		t.Fatalf("save snap 2: id=%d err=%v", id2, err)
	}

	list, err := store.ListFileHistory("OEBPS/ch1.xhtml", 20)
	if err != nil {
		t.Fatalf("list history: %v", err)
	}
	if len(list) != 3 {
		t.Fatalf("expected 3 snapshots, got %d", len(list))
	}
	if list[0].ID != id2 || list[0].LineCount != 2 {
		t.Fatalf("unexpected newest snapshot: %+v", list[0])
	}
	snap, err := store.GetFileHistorySnapshot(id2)
	if err != nil || snap.Content != "<p>Hello <em>brave</em> world</p>\n<p>Line 2</p>" {
		t.Fatalf("get snapshot failed: %+v err=%v", snap, err)
	}

	// Retention pruning beyond 30 snapshots.
	for i := 0; i < 35; i++ {
		if _, err := store.SaveFileHistorySnapshot("OEBPS/ch2.xhtml", "Saved", fmt.Sprintf("version %d", i)); err != nil {
			t.Fatalf("save prune snap %d: %v", i, err)
		}
	}
	pruned, err := store.ListFileHistory("OEBPS/ch2.xhtml", 50)
	if err != nil {
		t.Fatalf("list pruned: %v", err)
	}
	if len(pruned) != maxHistorySnapshotsPerFile {
		t.Fatalf("expected %d retained snapshots, got %d", maxHistorySnapshotsPerFile, len(pruned))
	}
}
