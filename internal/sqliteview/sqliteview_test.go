package sqliteview

import (
	"os"
	"path/filepath"
	"strings"
	"testing"

	"github.com/inferno986return/ebookbuild/internal/db"
)

func TestVerifyRejectsFakeDBAndInspectsRealSQLite(t *testing.T) {
	dir := t.TempDir()

	// 1. Fake .db file (GNOME Recipes-style plain text .db) MUST be rejected cleanly
	fakeText := filepath.Join(dir, "recipes.db")
	if err := os.WriteFile(fakeText, []byte("[Recipe1]\nName=Pancakes\n"), 0o644); err != nil {
		t.Fatalf("write fake db: %v", err)
	}
	ok, reason, err := VerifySQLiteFile(fakeText)
	if err != nil {
		t.Fatalf("verify fake db error: %v", err)
	}
	if ok || !strings.Contains(strings.ToLower(reason), "not sqlite") {
		t.Fatalf("expected plain text .db to be rejected, got ok=%v reason=%q", ok, reason)
	}

	// 2. Fake Windows Thumbs.db OLE header MUST be rejected cleanly
	thumbs := filepath.Join(dir, "Thumbs.db")
	ole := append([]byte{0xD0, 0xCF, 0x11, 0xE0, 0xA1, 0xB1, 0x1A, 0xE1}, make([]byte, 32)...)
	if err := os.WriteFile(thumbs, ole, 0o644); err != nil {
		t.Fatalf("write thumbs.db: %v", err)
	}
	ok, reason, err = VerifySQLiteFile(thumbs)
	if err != nil || ok || !strings.Contains(reason, "Thumbs.db") {
		t.Fatalf("expected Thumbs.db to be rejected, got ok=%v reason=%q err=%v", ok, reason, err)
	}

	// 3. Genuine SQLite 3 database MUST pass magic check and inspect tables/columns/rows
	realDBPath := filepath.Join(dir, "studio.db")
	store, err := db.Open(realDBPath)
	if err != nil {
		t.Fatalf("create real sqlite db: %v", err)
	}
	_ = store.Close()

	info, err := Inspect(realDBPath)
	if err != nil {
		t.Fatalf("inspect real sqlite db: %v", err)
	}
	if len(info.Tables) < 5 {
		t.Fatalf("expected studio.db tables, got %d", len(info.Tables))
	}

	qr, err := QueryTable(realDBPath, "font_licenses", 50, 0)
	if err != nil {
		t.Fatalf("query font_licenses: %v", err)
	}
	if qr.TotalRows < 3 || len(qr.Columns) == 0 {
		t.Fatalf("unexpected query result: %+v", qr)
	}

	// 4. Write query MUST be blocked by query_only(ON)
	if _, err := RunReadOnlySQL(realDBPath, "DELETE FROM settings"); err == nil {
		t.Fatalf("expected write SQL to fail in read-only mode")
	}
}
