package shell

import (
	"path/filepath"
	"strings"
	"testing"
)

func TestStudioShellBuiltinsAndVCS(t *testing.T) {
	tmp := t.TempDir()

	// pwd
	r := Run(tmp, "pwd")
	if r.ExitCode != 0 || strings.TrimSpace(r.Output) != tmp {
		t.Fatalf("pwd failed: %+v", r)
	}

	// md / mkdir
	r = Run(tmp, `md "chapter notes" sub/nested`)
	if r.ExitCode != 0 {
		t.Fatalf("md failed: %+v", r)
	}

	// cd into quoted dir
	r = Run(tmp, `cd "chapter notes"`)
	wantDir := filepath.Join(tmp, "chapter notes")
	if r.ExitCode != 0 || r.Cwd != wantDir {
		t.Fatalf("cd failed: got %+v, want %q", r, wantDir)
	}

	// touch + ls / dir
	r = Run(wantDir, "touch draft.md")
	if r.ExitCode != 0 {
		t.Fatalf("touch failed: %+v", r)
	}
	r = Run(wantDir, "dir")
	if r.ExitCode != 0 || !strings.Contains(r.Output, "draft.md") {
		t.Fatalf("dir failed: %+v", r)
	}

	// help
	r = Run(wantDir, "help")
	if !strings.Contains(r.Output, "fossil") || !strings.Contains(r.Output, "git") {
		t.Fatalf("help missing git/fossil: %+v", r)
	}

	// clear / cls
	r = Run(wantDir, "cls")
	if !r.Clear {
		t.Fatalf("cls did not set Clear=true")
	}

	// git --version (available in dev environment)
	r = Run(wantDir, "git --version")
	if r.ExitCode != 0 && !strings.Contains(r.Error, "not found") {
		t.Fatalf("unexpected git error: %+v", r)
	}
}
