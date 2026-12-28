package db

import (
	"path/filepath"
	"testing"
)

func TestONIXRevisionVersionControl(t *testing.T) {
	tmp := t.TempDir()
	store, err := Open(filepath.Join(tmp, "studio.db"))
	if err != nil {
		t.Fatalf("Open: %v", err)
	}
	defer store.Close()

	r1, err := store.SaveONIXRevision(ONIXRevision{
		ProjectPath:   "/books/lilio",
		FeedName:      "lilio-catalog",
		VersionTag:    "",
		CommitMessage: "Initial EPUB 3.3 Esperanto & English feed",
		ProductCount:  2,
		ProductsJSON:  `[{"title":"Lilio"}]`,
		XMLContent:    `<ONIXMessage release="3.0"><Product><Title>Lilio</Title></Product></ONIXMessage>`,
		WarningsCount: 1,
	})
	if err != nil {
		t.Fatalf("SaveONIXRevision r1: %v", err)
	}
	if r1.VersionTag != "v1.0" || len(r1.SHA256) != 64 {
		t.Fatalf("unexpected r1 tag/hash: %+v", r1)
	}

	r2, err := store.SaveONIXRevision(ONIXRevision{
		ProjectPath:   "/books/lilio",
		FeedName:      "lilio-catalog",
		VersionTag:    "v1.1-ingram",
		CommitMessage: "Added 5x8 paperback ISBN & GBP/EUR pricing",
		ProductCount:  3,
		ProductsJSON:  `[{"title":"Lilio"},{"title":"Lilio Paperback"}]`,
		XMLContent:    `<ONIXMessage release="3.0"><Product><Title>Lilio</Title></Product><Product><Title>Lilio Paperback</Title></Product></ONIXMessage>`,
	})
	if err != nil {
		t.Fatalf("SaveONIXRevision r2: %v", err)
	}
	if r2.SHA256 == r1.SHA256 {
		t.Fatalf("expected distinct SHA-256 hashes for different XML snapshots")
	}

	list, err := store.ListONIXRevisions("/books/lilio", 20)
	if err != nil || len(list) != 2 || list[0].VersionTag != "v1.1-ingram" {
		t.Fatalf("unexpected ListONIXRevisions: err=%v list=%+v", err, list)
	}
	full, err := store.GetONIXRevision(r1.ID)
	if err != nil || full.ProductsJSON == "" || full.XMLContent == "" {
		t.Fatalf("GetONIXRevision failed: err=%v full=%+v", err, full)
	}
	if err := store.DeleteONIXRevision(r1.ID); err != nil {
		t.Fatalf("DeleteONIXRevision: %v", err)
	}
	list2, _ := store.ListONIXRevisions("/books/lilio", 20)
	if len(list2) != 1 {
		t.Fatalf("expected 1 revision after delete, got %d", len(list2))
	}
}
