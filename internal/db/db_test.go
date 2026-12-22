package db

import (
	"path/filepath"
	"testing"
)

func TestLibrarySummaryDedupeCoversAndCategorySearch(t *testing.T) {
	store, err := Open(":memory:")
	if err != nil {
		t.Fatalf("open memory sqlite: %v", err)
	}
	defer store.Close()

	// Seed 2 duplicate EPUBs in different folders + 1 distinct EPUB + 2 PDFs
	e1, err := store.UpsertLibraryBook(LibraryBook{
		MediaType:    "epub",
		FilePath:     filepath.Join("C:", "Books", "Classics", "book.epub"),
		FileName:     "book.epub",
		Title:        "The Dark Pillar",
		Author:       "Jane Doe",
		Publisher:    "Motley Press",
		Subject:      "Gothic Fiction",
		Language:     "en",
		Shelf:        "Published",
		CoverDataURL: "data:image/jpeg;base64,/9j/4AAQ",
		FileSize:     102400,
		SHA256:       "aaaa1111bbbb2222",
	})
	if err != nil {
		t.Fatalf("upsert e1: %v", err)
	}
	if !e1.HasCover || e1.CoverURL == "" {
		t.Fatalf("expected e1 to expose HasCover and CoverURL, got hasCover=%v url=%q", e1.HasCover, e1.CoverURL)
	}

	// Duplicate copy of e1 in backup folder (same SHA-256)
	_, err = store.UpsertLibraryBook(LibraryBook{
		MediaType: "epub",
		FilePath:  filepath.Join("C:", "Books", "Backup", "book-copy.epub"),
		FileName:  "book-copy.epub",
		Title:     "The Dark Pillar",
		Author:    "Jane Doe",
		Publisher: "Motley Press",
		Subject:   "Gothic Fiction",
		Language:  "en",
		Shelf:     "Published",
		FileSize:  102400,
		SHA256:    "aaaa1111bbbb2222",
	})
	if err != nil {
		t.Fatalf("upsert duplicate e1: %v", err)
	}

	_, err = store.UpsertLibraryBook(LibraryBook{
		MediaType: "epub",
		FilePath:  filepath.Join("C:", "Books", "Classics", "other.epub"),
		FileName:  "other.epub",
		Title:     "Typography Guide",
		Author:    "John Smith",
		Publisher: "Alpha House",
		Subject:   "Design",
		Language:  "fr",
		Shelf:     "Reference",
		FileSize:  204800,
		SHA256:    "cccc3333dddd4444",
	})
	if err != nil {
		t.Fatalf("upsert e2: %v", err)
	}

	p1, err := store.UpsertLibraryBook(LibraryBook{
		MediaType: "pdf",
		FilePath:  filepath.Join("C:", "PDFs", "Proofs", "proof.pdf"),
		FileName:  "proof.pdf",
		Title:     "Print Proof 5x8",
		Author:    "Jane Doe",
		Shelf:     "Print Proofs",
		PageCount: 240,
		FileSize:  5 * 1024 * 1024,
		SHA256:    "eeee5555ffff6666",
	})
	if err != nil {
		t.Fatalf("upsert p1: %v", err)
	}
	if p1.HasCover {
		t.Fatalf("expected p1 initially without cover")
	}

	// Persist generated PDF first-page cover and verify retrieval
	if err := store.UpdateLibraryBookCover(p1.ID, "data:image/jpeg;base64,AAAA"); err != nil {
		t.Fatalf("UpdateLibraryBookCover: %v", err)
	}
	gotCover, err := store.GetLibraryBookCover(p1.ID)
	if err != nil || gotCover != "data:image/jpeg;base64,AAAA" {
		t.Fatalf("GetLibraryBookCover mismatch: err=%v got=%q", err, gotCover)
	}

	// Verify GetLibrarySummary counts and distinct parent folders
	sum, err := store.GetLibrarySummary()
	if err != nil {
		t.Fatalf("GetLibrarySummary: %v", err)
	}
	if sum.EPUBCount != 3 || sum.PDFCount != 1 {
		t.Fatalf("unexpected summary counts: epub=%d pdf=%d", sum.EPUBCount, sum.PDFCount)
	}
	if len(sum.EPUBFolders) != 2 || len(sum.PDFFolders) != 1 {
		t.Fatalf("unexpected folder counts: epub=%v pdf=%v", sum.EPUBFolders, sum.PDFFolders)
	}

	// Verify ListLibraryBooks omits giant CoverDataURL payload and deduplicates
	deduped, err := store.ListLibraryBooks("epub", "title_asc", "All Books", "", "all", "", true)
	if err != nil {
		t.Fatalf("ListLibraryBooks dedupe=true: %v", err)
	}
	if len(deduped) != 2 {
		t.Fatalf("expected 2 deduplicated epubs, got %d", len(deduped))
	}
	if deduped[0].CoverDataURL != "" {
		t.Fatalf("expected CoverDataURL to be omitted from list payload")
	}
	if deduped[0].DuplicateCount != 2 || len(deduped[0].DuplicatePaths) != 1 {
		t.Fatalf("expected Dark Pillar DuplicateCount=2 with 1 extra path, got count=%d paths=%v", deduped[0].DuplicateCount, deduped[0].DuplicatePaths)
	}
	if !deduped[0].HasCover || deduped[0].CoverURL == "" {
		t.Fatalf("expected deduplicated Dark Pillar to preserve HasCover/CoverURL")
	}

	// Verify dedupe=false returns all 3 rows
	allRaw, err := store.ListLibraryBooks("epub", "folder_asc", "All Books", "", "all", "", false)
	if err != nil {
		t.Fatalf("ListLibraryBooks dedupe=false: %v", err)
	}
	if len(allRaw) != 3 {
		t.Fatalf("expected 3 non-deduplicated epubs, got %d", len(allRaw))
	}

	// Verify parent folder filtering
	classicsDir := filepath.Join("C:", "Books", "Classics")
	inClassics, err := store.ListLibraryBooks("epub", "title_asc", "All Books", classicsDir, "all", "", false)
	if err != nil {
		t.Fatalf("ListLibraryBooks folder filter: %v", err)
	}
	if len(inClassics) != 2 {
		t.Fatalf("expected 2 books in Classics folder, got %d", len(inClassics))
	}

	// Verify category search (language = fr should match only Typography Guide)
	frOnly, err := store.ListLibraryBooks("epub", "title_asc", "All Books", "", "language", "fr", true)
	if err != nil {
		t.Fatalf("ListLibraryBooks language filter: %v", err)
	}
	if len(frOnly) != 1 || frOnly[0].Title != "Typography Guide" {
		t.Fatalf("expected only Typography Guide for language=fr, got %+v", frOnly)
	}

	// Verify checksum search
	byHash, err := store.ListLibraryBooks("pdf", "added_desc", "All PDFs", "", "checksum", "eeee5555", true)
	if err != nil {
		t.Fatalf("ListLibraryBooks checksum filter: %v", err)
	}
	if len(byHash) != 1 || !byHash[0].HasCover {
		t.Fatalf("expected 1 pdf with cover for checksum query, got %+v", byHash)
	}
}
