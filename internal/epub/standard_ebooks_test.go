package epub

import (
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestStandardEbooksWorkflowSuite(t *testing.T) {
	dir := t.TempDir()

	// 1. Scaffold SE repository (se create-draft)
	firstFile, err := ScaffoldStandardEbooksProject(dir, SEDraftRequest{
		Title:    "The Picture of Dorian Gray",
		Author:   "Oscar Wilde",
		Producer: "Motley Press",
		Subject:  "Fiction",
	})
	if err != nil || firstFile != "src/epub/text/chapter-1.xhtml" {
		t.Fatalf("ScaffoldStandardEbooksProject failed: file=%q err=%v", firstFile, err)
	}
	if _, err := os.Stat(filepath.Join(dir, "src", "epub", "images", "cover.svg")); err != nil {
		t.Fatalf("expected cover.svg generated: %v", err)
	}

	// Inject deliberate SE lint & semanticate test cases
	chPath := filepath.Join(dir, "src", "epub", "text", "chapter-1.xhtml")
	chRaw, _ := os.ReadFile(chPath)
	mutated := strings.Replace(string(chRaw), "Begin the first chapter", `<b>Chapter IV</b> in the U.S. had a spaced — dash and <p style="color:red">inline</p>`, 1)
	_ = os.WriteFile(chPath, []byte(mutated), 0o644)

	// 2. Run se lint
	lintRep, err := RunStandardEbooksLint(dir)
	if err != nil || len(lintRep.Issues) < 3 {
		t.Fatalf("expected >= 3 SE lint issues, got err=%v rep=%+v", err, lintRep)
	}

	// 3. Run se semanticate
	semRes, err := RunStandardEbooksSemanticate(dir, false)
	if err != nil || semRes.TotalChanges == 0 {
		t.Fatalf("expected semanticate changes, got err=%v res=%+v", err, semRes)
	}
	afterSem, _ := os.ReadFile(chPath)
	if !strings.Contains(string(afterSem), `z3998:roman`) || !strings.Contains(string(afterSem), `z3998:initialism`) || !strings.Contains(string(afterSem), `<strong>`) {
		t.Fatalf("unexpected semanticate output: %s", string(afterSem))
	}

	// 4. Multi-format se build (Compatible + Advanced + Kobo Kepub)
	bRes, err := BuildStandardEbooksMultiFormat(dir)
	if err != nil || bRes.FilesPacked < 5 {
		t.Fatalf("BuildStandardEbooksMultiFormat failed: err=%v res=%+v", err, bRes)
	}
	for _, rel := range []string{bRes.CompatibleEPUB, bRes.AdvancedEPUB, bRes.KoboKepub} {
		if _, err := os.Stat(filepath.Join(dir, filepath.FromSlash(rel))); err != nil {
			t.Fatalf("missing built artefact %s: %v", rel, err)
		}
	}
}
