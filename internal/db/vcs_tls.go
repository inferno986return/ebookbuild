package db

import (
	"fmt"
	"strings"
	"time"
)

// VCSTLSPin stores a Trust-On-First-Use (TOFU) or user-verified HTTPS certificate & SPKI pin
// for any Git, SVN, or Fossil remote host (GitHub, GitLab, Codeberg, Forgejo/Gitea, or self-hosted).
type VCSTLSPin struct {
	ID            int64  `json:"id"`
	Host          string `json:"host"`          // host:port normalized lowercase, e.g. "github.com:443"
	VCSKind       string `json:"vcsKind"`       // "git", "svn", "fossil"
	Provider      string `json:"provider"`      // "GitHub", "GitLab", "Codeberg", "Forgejo / Gitea", "Self-Hosted"
	LeafSHA256    string `json:"leafSha256"`    // Hex SHA-256 of leaf DER cert
	SPKISHA256    string `json:"spkiSha256"`    // Base64 SHA-256 of leaf SubjectPublicKeyInfo
	IssuerSPKI    string `json:"issuerSpki"`    // Base64 SHA-256 of issuer SPKI (survives leaf rotation)
	IssuerCN      string `json:"issuerCn"`
	SubjectCN     string `json:"subjectCn"`
	NotAfter      string `json:"notAfter"`
	AllowSelfSign bool   `json:"allowSelfSign"` // Explicit user approval for self-hosted / homelab cert
	Notes         string `json:"notes"`
	PinnedAt      string `json:"pinnedAt"`
	LastSeenAt    string `json:"lastSeenAt"`
}

func (s *Store) migrateVCSTLSPins() error {
	schema := `
CREATE TABLE IF NOT EXISTS vcs_tls_pins (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	host TEXT NOT NULL UNIQUE,
	vcs_kind TEXT NOT NULL DEFAULT 'git',
	provider TEXT NOT NULL DEFAULT 'Self-Hosted',
	leaf_sha256 TEXT NOT NULL,
	spki_sha256 TEXT NOT NULL,
	issuer_spki TEXT NOT NULL DEFAULT '',
	issuer_cn TEXT NOT NULL DEFAULT '',
	subject_cn TEXT NOT NULL DEFAULT '',
	not_after TEXT NOT NULL DEFAULT '',
	allow_self_sign INTEGER NOT NULL DEFAULT 0,
	notes TEXT NOT NULL DEFAULT '',
	pinned_at TEXT NOT NULL,
	last_seen_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_vcs_tls_host ON vcs_tls_pins(LOWER(host));
`
	_, err := s.db.Exec(schema)
	return err
}

func (s *Store) GetVCSTLSPin(host string) (VCSTLSPin, bool) {
	if s == nil || s.db == nil {
		return VCSTLSPin{}, false
	}
	h := strings.ToLower(strings.TrimSpace(host))
	if h == "" {
		return VCSTLSPin{}, false
	}
	var p VCSTLSPin
	var allowInt int
	err := s.db.QueryRow(`
		SELECT id, host, vcs_kind, provider, leaf_sha256, spki_sha256, issuer_spki,
		       issuer_cn, subject_cn, not_after, allow_self_sign, notes, pinned_at, last_seen_at
		FROM vcs_tls_pins WHERE LOWER(host) = ? LIMIT 1`, h).
		Scan(&p.ID, &p.Host, &p.VCSKind, &p.Provider, &p.LeafSHA256, &p.SPKISHA256, &p.IssuerSPKI,
			&p.IssuerCN, &p.SubjectCN, &p.NotAfter, &allowInt, &p.Notes, &p.PinnedAt, &p.LastSeenAt)
	if err != nil {
		return VCSTLSPin{}, false
	}
	p.AllowSelfSign = allowInt != 0
	return p, true
}

func (s *Store) ListVCSTLSPins() ([]VCSTLSPin, error) {
	if s == nil || s.db == nil {
		return []VCSTLSPin{}, nil
	}
	rows, err := s.db.Query(`
		SELECT id, host, vcs_kind, provider, leaf_sha256, spki_sha256, issuer_spki,
		       issuer_cn, subject_cn, not_after, allow_self_sign, notes, pinned_at, last_seen_at
		FROM vcs_tls_pins ORDER BY LOWER(host) ASC`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := []VCSTLSPin{}
	for rows.Next() {
		var p VCSTLSPin
		var allowInt int
		if rows.Scan(&p.ID, &p.Host, &p.VCSKind, &p.Provider, &p.LeafSHA256, &p.SPKISHA256, &p.IssuerSPKI,
			&p.IssuerCN, &p.SubjectCN, &p.NotAfter, &allowInt, &p.Notes, &p.PinnedAt, &p.LastSeenAt) == nil {
			p.AllowSelfSign = allowInt != 0
			out = append(out, p)
		}
	}
	return out, nil
}

func (s *Store) SaveVCSTLSPin(p VCSTLSPin) (VCSTLSPin, error) {
	p.Host = strings.ToLower(strings.TrimSpace(p.Host))
	if p.Host == "" {
		return p, fmt.Errorf("host is required")
	}
	if p.VCSKind == "" {
		p.VCSKind = "git"
	}
	if p.Provider == "" {
		p.Provider = "Self-Hosted"
	}
	now := time.Now().UTC().Format(time.RFC3339)
	if p.PinnedAt == "" {
		p.PinnedAt = now
	}
	p.LastSeenAt = now
	allowInt := 0
	if p.AllowSelfSign {
		allowInt = 1
	}
	res, err := s.db.Exec(`
		INSERT INTO vcs_tls_pins (host, vcs_kind, provider, leaf_sha256, spki_sha256, issuer_spki, issuer_cn, subject_cn, not_after, allow_self_sign, notes, pinned_at, last_seen_at)
		VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
		ON CONFLICT(host) DO UPDATE SET
			vcs_kind = excluded.vcs_kind,
			provider = excluded.provider,
			leaf_sha256 = excluded.leaf_sha256,
			spki_sha256 = excluded.spki_sha256,
			issuer_spki = excluded.issuer_spki,
			issuer_cn = excluded.issuer_cn,
			subject_cn = excluded.subject_cn,
			not_after = excluded.not_after,
			allow_self_sign = excluded.allow_self_sign,
			notes = CASE WHEN excluded.notes != '' THEN excluded.notes ELSE vcs_tls_pins.notes END,
			last_seen_at = excluded.last_seen_at`,
		p.Host, p.VCSKind, p.Provider, p.LeafSHA256, p.SPKISHA256, p.IssuerSPKI,
		p.IssuerCN, p.SubjectCN, p.NotAfter, allowInt, p.Notes, p.PinnedAt, p.LastSeenAt)
	if err == nil {
		if id, ierr := res.LastInsertId(); ierr == nil && id > 0 {
			p.ID = id
		}
	}
	return p, err
}

func (s *Store) DeleteVCSTLSPin(host string) error {
	_, err := s.db.Exec(`DELETE FROM vcs_tls_pins WHERE LOWER(host) = LOWER(?)`, strings.TrimSpace(host))
	return err
}
