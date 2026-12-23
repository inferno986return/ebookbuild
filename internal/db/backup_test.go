package db

import (
	"path/filepath"
	"testing"
)

func TestBackupValidateAndSmartMergeRestore(t *testing.T) {
	tmp := t.TempDir()
	dbA := filepath.Join(tmp, "pcA.db")
	dbB := filepath.Join(tmp, "pcB.db")
	snap := filepath.Join(tmp, "backup.db")

	storeA, err := Open(dbA)
	if err != nil {
		t.Fatalf("open A: %v", err)
	}
	defer storeA.Close()

	_ = storeA.SetSetting("theme", "dracula")
	_, _ = storeA.SaveNote(StudioNote{Notebook: "Book 1", Section: "Research", Title: "Note A", Content: "Important note"})
	_, _ = storeA.AddAnnotation(Annotation{ProjectPath: `C:\Users\A\book.epub`, FileName: "book.epub", FileHref: "ch1.xhtml", SelectedText: "Hello", Note: "Fix comma", Color: "yellow"})

	sum, err := storeA.BackupToFile(snap)
	if err != nil {
		t.Fatalf("BackupToFile: %v", err)
	}
	if !sum.IntegrityOK || sum.SHA256 == "" || sum.TableCounts["studio_notes"] < 2 || sum.TableCounts["annotations"] != 1 {
		t.Fatalf("unexpected backup summary: %+v", sum)
	}

	valSum, err := ValidateBackupFile(snap)
	if err != nil || !valSum.IntegrityOK {
		t.Fatalf("ValidateBackupFile failed: %v", err)
	}

	storeB, err := Open(dbB)
	if err != nil {
		t.Fatalf("open B: %v", err)
	}
	defer storeB.Close()
	_, _ = storeB.SaveNote(StudioNote{Notebook: "Book 2", Section: "Local", Title: "Note B", Content: "Local note on PC B"})

	merged, err := storeB.RestoreFromFile(snap, true)
	if err != nil {
		t.Fatalf("RestoreFromFile merge: %v", err)
	}
	if merged.TableCounts["studio_notes"] < 3 {
		t.Fatalf("expected 2 merged studio notes, got %d", merged.TableCounts["studio_notes"])
	}
	if merged.TableCounts["annotations"] != 1 {
		t.Fatalf("expected 1 merged annotation, got %d", merged.TableCounts["annotations"])
	}
}
