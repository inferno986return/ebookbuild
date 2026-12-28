package db

import (
	"crypto/sha256"
	"encoding/hex"
	"fmt"
	"path/filepath"
	"strings"
	"time"
)

// FileHistoryEntry represents a JetBrains-style Local History snapshot stored in SQLite.
type FileHistoryEntry struct {
	ID        int64  `json:"id"`
	FilePath  string `json:"filePath"`
	FileName  string `json:"fileName"`
	Label     string `json:"label"`
	SHA256    string `json:"sha256"`
	LineCount int    `json:"lineCount"`
	ByteSize  int    `json:"byteSize"`
	Content   string `json:"content,omitempty"`
	CreatedAt string `json:"createdAt"`
}

const maxHistorySnapshotsPerFile = 30

func (s *Store) migrateFileHistory() error {
	const schema = `
CREATE TABLE IF NOT EXISTS file_history (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	file_path TEXT NOT NULL,
	file_name TEXT NOT NULL,
	label TEXT NOT NULL DEFAULT 'Saved',
	sha256 TEXT NOT NULL,
	line_count INTEGER NOT NULL DEFAULT 0,
	byte_size INTEGER NOT NULL DEFAULT 0,
	content TEXT NOT NULL,
	created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_file_history_path ON file_history(file_path, id DESC);
`
	_, err := s.db.Exec(schema)
	return err
}

func normalizeHistoryPath(p string) string {
	clean := filepath.Clean(strings.TrimSpace(p))
	return filepath.ToSlash(clean)
}

// SaveFileHistorySnapshot records a Local History snapshot for filePath if its content differs
// from the latest stored snapshot (unless label is explicitly non-default, e.g. a user Label).
func (s *Store) SaveFileHistorySnapshot(filePath, label, content string) (int64, error) {
	if s == nil || s.db == nil {
		return 0, fmt.Errorf("database not open")
	}
	normPath := normalizeHistoryPath(filePath)
	if normPath == "" || normPath == "." {
		return 0, fmt.Errorf("file path is required")
	}
	if len(content) > 2*1024*1024 {
		// Skip oversized files (>2 MB) to keep studio.db lean and fast.
		return 0, nil
	}
	lbl := strings.TrimSpace(label)
	if lbl == "" {
		lbl = "Saved"
	}

	sum := sha256.Sum256([]byte(content))
	hexSum := hex.EncodeToString(sum[:])

	// Deduplicate identical consecutive saves unless the user created a custom label.
	isAutoLabel := lbl == "Saved" || lbl == "Before Edit"
	if isAutoLabel {
		var latestID int64
		var latestHash string
		err := s.db.QueryRow(
			`SELECT id, sha256 FROM file_history WHERE file_path = ? ORDER BY id DESC LIMIT 1`,
			normPath,
		).Scan(&latestID, &latestHash)
		if err == nil && latestHash == hexSum {
			return latestID, nil
		}
	}

	lines := 1
	if content == "" {
		lines = 0
	} else {
		lines = strings.Count(content, "\n") + 1
	}

	now := time.Now().UTC().Format(time.RFC3339)
	res, err := s.db.Exec(
		`INSERT INTO file_history (file_path, file_name, label, sha256, line_count, byte_size, content, created_at)
		 VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
		normPath, filepath.Base(normPath), lbl, hexSum, lines, len(content), content, now,
	)
	if err != nil {
		return 0, err
	}
	id, _ := res.LastInsertId()

	// Prune older snapshots beyond the retention window for this file.
	_, _ = s.db.Exec(
		`DELETE FROM file_history WHERE file_path = ? AND id NOT IN (
			SELECT id FROM file_history WHERE file_path = ? ORDER BY id DESC LIMIT ?
		)`,
		normPath, normPath, maxHistorySnapshotsPerFile,
	)
	return id, nil
}

// ListFileHistory returns Local History metadata (newest first, without content blobs) for filePath.
func (s *Store) ListFileHistory(filePath string, limit int) ([]FileHistoryEntry, error) {
	if s == nil || s.db == nil {
		return nil, fmt.Errorf("database not open")
	}
	normPath := normalizeHistoryPath(filePath)
	if limit <= 0 || limit > 100 {
		limit = maxHistorySnapshotsPerFile
	}
	rows, err := s.db.Query(
		`SELECT id, file_path, file_name, label, sha256, line_count, byte_size, created_at
		 FROM file_history WHERE file_path = ? ORDER BY id DESC LIMIT ?`,
		normPath, limit,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	out := make([]FileHistoryEntry, 0, 16)
	for rows.Next() {
		var e FileHistoryEntry
		if err := rows.Scan(&e.ID, &e.FilePath, &e.FileName, &e.Label, &e.SHA256, &e.LineCount, &e.ByteSize, &e.CreatedAt); err != nil {
			return nil, err
		}
		out = append(out, e)
	}
	return out, rows.Err()
}

// GetFileHistorySnapshot fetches a single Local History snapshot including its full text content.
func (s *Store) GetFileHistorySnapshot(id int64) (*FileHistoryEntry, error) {
	if s == nil || s.db == nil {
		return nil, fmt.Errorf("database not open")
	}
	var e FileHistoryEntry
	err := s.db.QueryRow(
		`SELECT id, file_path, file_name, label, sha256, line_count, byte_size, content, created_at
		 FROM file_history WHERE id = ?`,
		id,
	).Scan(&e.ID, &e.FilePath, &e.FileName, &e.Label, &e.SHA256, &e.LineCount, &e.ByteSize, &e.Content, &e.CreatedAt)
	if err != nil {
		return nil, err
	}
	return &e, nil
}

// DeleteFileHistorySnapshot deletes a single Local History snapshot by ID.
func (s *Store) DeleteFileHistorySnapshot(id int64) error {
	if s == nil || s.db == nil {
		return fmt.Errorf("database not open")
	}
	_, err := s.db.Exec(`DELETE FROM file_history WHERE id = ?`, id)
	return err
}
