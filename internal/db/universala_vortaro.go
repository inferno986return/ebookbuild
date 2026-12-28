package db

import (
	_ "embed"
	"strings"
	"sync"
	"time"
)

//go:embed universala_vortaro_data.tsv
var universalaVortaroTSV string

// UniversalaVortaroSeed holds one canonical entry from L. L. Zamenhof's 1905 Fundamento
// "Universala Vortaro" (Akademio de Esperanto, Public Domain) or curated modern Esperanto vocabulary & phrases.
type UniversalaVortaroSeed struct {
	Root     string
	Headword string
	POS      string
	Gloss    string
	Category string // "uv1905" | "affix" | "modern" | "phrase"
	IsUV1905 bool
}

var (
	uvOnce    sync.Once
	uvEntries []UniversalaVortaroSeed
)

// UniversalaVortaroEntries parses and caches all 2,633 official 1905 Universala Vortaro roots
// plus curated modern Esperanto vocabulary and everyday / Esperantujo phrases.
func UniversalaVortaroEntries() []UniversalaVortaroSeed {
	uvOnce.Do(func() {
		lines := strings.Split(universalaVortaroTSV, "\n")
		out := make([]UniversalaVortaroSeed, 0, len(lines))
		for _, raw := range lines {
			line := strings.TrimSpace(raw)
			if line == "" {
				continue
			}
			parts := strings.Split(line, "\t")
			if len(parts) < 5 {
				continue
			}
			cat := strings.TrimSpace(parts[4])
			out = append(out, UniversalaVortaroSeed{
				Root:     strings.TrimSpace(parts[0]),
				Headword: strings.TrimSpace(parts[1]),
				POS:      strings.TrimSpace(parts[2]),
				Gloss:    strings.TrimSpace(parts[3]),
				Category: cat,
				IsUV1905: cat == "uv1905" || cat == "affix",
			})
		}
		uvEntries = out
	})
	return uvEntries
}

func (s *Store) seedUniversalaVortaroAndModern() error {
	// Idempotent schema upgrades on existing studio.db files
	_, _ = s.db.Exec(`ALTER TABLE esperanto_vortaro ADD COLUMN universala_vortaro INTEGER NOT NULL DEFAULT 0`)
	_, _ = s.db.Exec(`ALTER TABLE esperanto_vortaro ADD COLUMN category TEXT NOT NULL DEFAULT 'root'`)
	_, _ = s.db.Exec(`CREATE INDEX IF NOT EXISTS idx_eo_vortaro_uv1905 ON esperanto_vortaro(universala_vortaro)`)
	_, _ = s.db.Exec(`CREATE INDEX IF NOT EXISTS idx_eo_vortaro_cat ON esperanto_vortaro(category)`)

	var uvCount int
	if err := s.db.QueryRow(`SELECT COUNT(*) FROM esperanto_vortaro WHERE universala_vortaro = 1`).Scan(&uvCount); err == nil && uvCount >= 2500 {
		var modCount int
		if err2 := s.db.QueryRow(`SELECT COUNT(*) FROM esperanto_vortaro WHERE category IN ('modern','phrase')`).Scan(&modCount); err2 == nil && modCount >= 100 {
			return nil
		}
	}

	tx, err := s.db.Begin()
	if err != nil {
		return err
	}
	defer func() { _ = tx.Rollback() }()

	stmt, err := tx.Prepare(`
		INSERT INTO esperanto_vortaro (root, headword, part_of_speech, definition, unua_libro, universala_vortaro, category, updated_at)
		VALUES (?, ?, ?, ?, 0, ?, ?, ?)
		ON CONFLICT(root) DO UPDATE SET
			universala_vortaro = CASE WHEN excluded.universala_vortaro = 1 THEN 1 ELSE esperanto_vortaro.universala_vortaro END,
			category = CASE WHEN esperanto_vortaro.category = 'root' OR esperanto_vortaro.category = '' THEN excluded.category ELSE esperanto_vortaro.category END
	`)
	if err != nil {
		return err
	}
	defer stmt.Close()

	now := time.Now().UTC().Format(time.RFC3339)
	for _, u := range UniversalaVortaroEntries() {
		uvFlag := 0
		if u.IsUV1905 {
			uvFlag = 1
		}
		_, _ = stmt.Exec(strings.ToLower(u.Root), u.Headword, u.POS, u.Gloss, uvFlag, u.Category, now)
	}
	return tx.Commit()
}
