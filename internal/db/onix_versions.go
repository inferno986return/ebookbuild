package db

import (
	"crypto/sha256"
	"encoding/hex"
	"fmt"
	"strings"
)

// ONIXRevision stores a versioned snapshot of an ONIX 3.0 / 3.1 feed (products JSON + XML + SHA-256).
type ONIXRevision struct {
	ID            int64  `json:"id"`
	ProjectPath   string `json:"projectPath"`
	FeedName      string `json:"feedName"`
	VersionTag    string `json:"versionTag"`
	CommitMessage string `json:"commitMessage"`
	ONIXRelease   string `json:"onixRelease"`
	ProductCount  int    `json:"productCount"`
	ProductsJSON  string `json:"productsJson,omitempty"`
	XMLContent    string `json:"xmlContent,omitempty"`
	SHA256        string `json:"sha256"`
	ErrorsCount   int    `json:"errorsCount"`
	WarningsCount int    `json:"warningsCount"`
	CreatedAt     string `json:"createdAt"`
}

func (s *Store) ensureONIXRevisionsSchema() error {
	if s == nil || s.db == nil {
		return fmt.Errorf("database not open")
	}
	_, err := s.db.Exec(`
CREATE TABLE IF NOT EXISTS onix_revisions (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	project_path TEXT NOT NULL DEFAULT '',
	feed_name TEXT NOT NULL DEFAULT 'catalog',
	version_tag TEXT NOT NULL,
	commit_message TEXT NOT NULL DEFAULT '',
	onix_release TEXT NOT NULL DEFAULT '3.0',
	product_count INTEGER NOT NULL DEFAULT 0,
	products_json TEXT NOT NULL,
	xml_content TEXT NOT NULL,
	sha256 TEXT NOT NULL,
	errors_count INTEGER NOT NULL DEFAULT 0,
	warnings_count INTEGER NOT NULL DEFAULT 0,
	created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_onix_rev_proj ON onix_revisions(project_path, created_at DESC);
`)
	return err
}

// SaveONIXRevision commits a new versioned ONIX snapshot into SQLite with SHA-256 fingerprint.
func (s *Store) SaveONIXRevision(rev ONIXRevision) (ONIXRevision, error) {
	if err := s.ensureONIXRevisionsSchema(); err != nil {
		return ONIXRevision{}, err
	}
	pp := strings.TrimSpace(rev.ProjectPath)
	feed := strings.TrimSpace(rev.FeedName)
	if feed == "" {
		feed = "catalog"
	}
	tag := strings.TrimSpace(rev.VersionTag)
	if tag == "" {
		var prevCnt int
		_ = s.db.QueryRow(`SELECT COUNT(*) FROM onix_revisions WHERE project_path = ?`, pp).Scan(&prevCnt)
		tag = fmt.Sprintf("v%d.0", prevCnt+1)
	}
	rel := strings.TrimSpace(rev.ONIXRelease)
	if rel == "" {
		rel = "3.0"
	}
	sum := sha256.Sum256([]byte(rev.XMLContent))
	hashHex := hex.EncodeToString(sum[:])

	res, err := s.db.Exec(`
INSERT INTO onix_revisions (
	project_path, feed_name, version_tag, commit_message, onix_release,
	product_count, products_json, xml_content, sha256, errors_count, warnings_count
) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`, pp, feed, tag, strings.TrimSpace(rev.CommitMessage), rel,
		rev.ProductCount, rev.ProductsJSON, rev.XMLContent, hashHex, rev.ErrorsCount, rev.WarningsCount)
	if err != nil {
		return ONIXRevision{}, err
	}
	id, _ := res.LastInsertId()
	return s.GetONIXRevision(id)
}

// ListONIXRevisions returns the revision history for a project (newest first, metadata + hash).
func (s *Store) ListONIXRevisions(projectPath string, limit int) ([]ONIXRevision, error) {
	if err := s.ensureONIXRevisionsSchema(); err != nil {
		return nil, err
	}
	if limit <= 0 || limit > 200 {
		limit = 60
	}
	pp := strings.TrimSpace(projectPath)
	rows, err := s.db.Query(`
SELECT id, project_path, feed_name, version_tag, commit_message, onix_release,
       product_count, sha256, errors_count, warnings_count, created_at
FROM onix_revisions
WHERE project_path = ? OR ? = ''
ORDER BY id DESC
LIMIT ?
`, pp, pp, limit)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := make([]ONIXRevision, 0, 16)
	for rows.Next() {
		var r ONIXRevision
		if err := rows.Scan(&r.ID, &r.ProjectPath, &r.FeedName, &r.VersionTag, &r.CommitMessage,
			&r.ONIXRelease, &r.ProductCount, &r.SHA256, &r.ErrorsCount, &r.WarningsCount, &r.CreatedAt); err == nil {
			out = append(out, r)
		}
	}
	return out, nil
}

// GetONIXRevision returns a full ONIX revision including products_json and xml_content.
func (s *Store) GetONIXRevision(id int64) (ONIXRevision, error) {
	if err := s.ensureONIXRevisionsSchema(); err != nil {
		return ONIXRevision{}, err
	}
	var r ONIXRevision
	err := s.db.QueryRow(`
SELECT id, project_path, feed_name, version_tag, commit_message, onix_release,
       product_count, products_json, xml_content, sha256, errors_count, warnings_count, created_at
FROM onix_revisions WHERE id = ?
`, id).Scan(&r.ID, &r.ProjectPath, &r.FeedName, &r.VersionTag, &r.CommitMessage,
		&r.ONIXRelease, &r.ProductCount, &r.ProductsJSON, &r.XMLContent, &r.SHA256, &r.ErrorsCount, &r.WarningsCount, &r.CreatedAt)
	return r, err
}

// DeleteONIXRevision removes a saved ONIX revision by ID.
func (s *Store) DeleteONIXRevision(id int64) error {
	if err := s.ensureONIXRevisionsSchema(); err != nil {
		return err
	}
	_, err := s.db.Exec(`DELETE FROM onix_revisions WHERE id = ?`, id)
	return err
}
