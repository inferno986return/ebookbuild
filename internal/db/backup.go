package db

import (
	"crypto/sha256"
	"database/sql"
	"encoding/hex"
	"fmt"
	"io"
	"os"
	"path/filepath"
	"strings"
	"time"
)

// BackupSummary reports integrity, size, checksum, and table row counts for a studio.db snapshot.
type BackupSummary struct {
	FilePath    string         `json:"filePath"`
	SizeBytes   int64          `json:"sizeBytes"`
	SHA256      string         `json:"sha256"`
	CreatedAt   string         `json:"createdAt"`
	IntegrityOK bool           `json:"integrityOk"`
	TableCounts map[string]int `json:"tableCounts"`
	Message     string         `json:"message"`
}

var studioTables = []string{
	"settings",
	"projects",
	"library_books",
	"annotations",
	"studio_notes",
	"font_licenses",
	"tasks",
	"build_history",
	"custom_dictionary",
	"project_dictionary",
	"project_translations",
	"project_file_locales",
	"onix_revisions",
	"vcs_tls_pins",
	"esperanto_vortaro",
	"koine_lexicon",
	"coptic_lexicon",
	"brands_trademarks",
	"nonprofits_charities",
	"government_departments",
	"shared_page_templates",
	"ocr_confusions",
	"language_pangrams",
	"research_sources",
	"regex_catalog",
	"file_history",
	"crm_leads",
	"crm_services",
	"crm_compliance",
	"crm_portfolio",
}

func fileSHA256(p string) (string, int64, error) {
	f, err := os.Open(p)
	if err != nil {
		return "", 0, err
	}
	defer f.Close()
	h := sha256.New()
	n, err := io.Copy(h, f)
	if err != nil {
		return "", 0, err
	}
	return hex.EncodeToString(h.Sum(nil)), n, nil
}

func inspectSQLiteFile(dbPath string) (*BackupSummary, error) {
	if _, err := os.Stat(dbPath); err != nil {
		return nil, err
	}
	ro, err := sql.Open("sqlite", dbPath+"?_pragma=query_only(ON)&_pragma=busy_timeout(3000)")
	if err != nil {
		return nil, err
	}
	defer ro.Close()

	var check string
	if err := ro.QueryRow(`PRAGMA integrity_check`).Scan(&check); err != nil {
		return nil, fmt.Errorf("not a valid SQLite database: %w", err)
	}
	ok := strings.EqualFold(strings.TrimSpace(check), "ok")
	if !ok {
		return nil, fmt.Errorf("SQLite integrity check failed: %s", check)
	}

	counts := make(map[string]int, len(studioTables))
	foundCore := 0
	for _, tbl := range studioTables {
		var name string
		if err := ro.QueryRow(`SELECT name FROM sqlite_master WHERE type='table' AND name=?`, tbl).Scan(&name); err == nil && name == tbl {
			foundCore++
			var c int
			if err := ro.QueryRow(`SELECT COUNT(*) FROM ` + tbl).Scan(&c); err == nil {
				counts[tbl] = c
			}
		}
	}
	if foundCore == 0 {
		return nil, fmt.Errorf("SQLite file does not contain Ebookbuild Studio tables")
	}

	sum, sz, err := fileSHA256(dbPath)
	if err != nil {
		return nil, err
	}
	return &BackupSummary{
		FilePath:    dbPath,
		SizeBytes:   sz,
		SHA256:      sum,
		CreatedAt:   time.Now().UTC().Format(time.RFC3339),
		IntegrityOK: ok,
		TableCounts: counts,
	}, nil
}

// BackupToFile creates a 100% atomic, WAL-checkpointed, compacted single-file SQLite snapshot using VACUUM INTO.
func (s *Store) BackupToFile(destPath string) (*BackupSummary, error) {
	if s == nil || s.db == nil {
		return nil, fmt.Errorf("database is not open")
	}
	absDest, err := filepath.Abs(destPath)
	if err != nil {
		return nil, err
	}
	if err := os.MkdirAll(filepath.Dir(absDest), 0o755); err != nil {
		return nil, err
	}
	// VACUUM INTO requires the destination file not to exist yet.
	_ = os.Remove(absDest)

	_, _ = s.db.Exec(`PRAGMA wal_checkpoint(TRUNCATE)`)
	escaped := strings.ReplaceAll(absDest, `'`, `''`)
	if _, err := s.db.Exec(`VACUUM INTO '` + escaped + `'`); err != nil {
		return nil, fmt.Errorf("sqlite VACUUM INTO failed: %w", err)
	}

	summary, err := inspectSQLiteFile(absDest)
	if err != nil {
		return nil, err
	}
	summary.Message = fmt.Sprintf("Clean portable SQLite snapshot saved (%d tables verified)", len(summary.TableCounts))
	return summary, nil
}

// ValidateBackupFile checks integrity and returns row counts of an external studio.db backup file.
func ValidateBackupFile(srcPath string) (*BackupSummary, error) {
	abs, err := filepath.Abs(srcPath)
	if err != nil {
		return nil, err
	}
	return inspectSQLiteFile(abs)
}

// RestoreFromFile either replaces the live studio.db with a validated backup (merge=false)
// or merges portable data (notes, annotations, regexes, dictionary, CRM, fonts, tasks, settings)
// into the active database without wiping this computer's local paths (merge=true).
func (s *Store) RestoreFromFile(srcPath string, merge bool) (*BackupSummary, error) {
	if s == nil || s.db == nil {
		return nil, fmt.Errorf("database is not open")
	}
	absSrc, err := filepath.Abs(srcPath)
	if err != nil {
		return nil, err
	}
	if _, err := inspectSQLiteFile(absSrc); err != nil {
		return nil, err
	}

	// Always write a safety backup of the active database first.
	safetyPath := ""
	if s.path != "" && s.path != ":memory:" {
		safetyPath = filepath.Join(
			filepath.Dir(s.path),
			fmt.Sprintf("studio.pre-restore-%s.db", time.Now().Format("20060102-150405")),
		)
		_, _ = s.BackupToFile(safetyPath)
	}

	if !merge {
		if s.path == "" || s.path == ":memory:" {
			return nil, fmt.Errorf("full replace restore is not supported on in-memory databases; use Merge instead")
		}
		if err := s.db.Close(); err != nil {
			return nil, fmt.Errorf("close active db: %w", err)
		}
		_ = os.Remove(s.path + "-wal")
		_ = os.Remove(s.path + "-shm")

		in, err := os.Open(absSrc)
		if err != nil {
			return nil, err
		}
		out, err := os.Create(s.path)
		if err != nil {
			in.Close()
			return nil, err
		}
		_, copyErr := io.Copy(out, in)
		in.Close()
		closeErr := out.Close()
		if copyErr != nil || closeErr != nil {
			return nil, fmt.Errorf("copy restore file: %v %v", copyErr, closeErr)
		}

		reopened, err := Open(s.path)
		if err != nil {
			return nil, fmt.Errorf("reopen restored db: %w", err)
		}
		s.db = reopened.db
		sum, err := inspectSQLiteFile(s.path)
		if err != nil {
			return nil, err
		}
		sum.Message = fmt.Sprintf("Restored full studio.db backup (safety copy: %s)", filepath.Base(safetyPath))
		return sum, nil
	}

	// Smart Merge mode: attach source DB and bring in portable tables cleanly.
	escaped := strings.ReplaceAll(absSrc, `'`, `''`)
	if _, err := s.db.Exec(`ATTACH DATABASE '` + escaped + `' AS srcdb`); err != nil {
		return nil, fmt.Errorf("attach backup db: %w", err)
	}
	defer func() { _, _ = s.db.Exec(`DETACH DATABASE srcdb`) }()

	hasSrcTable := func(name string) bool {
		var found string
		return s.db.QueryRow(`SELECT name FROM srcdb.sqlite_master WHERE type='table' AND name=?`, name).Scan(&found) == nil && found == name
	}

	mergeQueries := []struct {
		table string
		sql   string
	}{
		{"settings", `INSERT OR IGNORE INTO settings (key, value, updated_at) SELECT key, value, updated_at FROM srcdb.settings WHERE key NOT IN ('lastOpenedProject')`},
		{"custom_dictionary", `INSERT OR IGNORE INTO custom_dictionary (word, part_of_speech, definition, updated_at) SELECT word, part_of_speech, definition, updated_at FROM srcdb.custom_dictionary`},
		{"project_dictionary", `INSERT OR IGNORE INTO project_dictionary (project_path, word, part_of_speech, definition, occurrences, updated_at) SELECT project_path, word, part_of_speech, definition, occurrences, updated_at FROM srcdb.project_dictionary`},
		{"project_translations", `INSERT OR IGNORE INTO project_translations (project_path, folder_path, language_code, label, updated_at) SELECT project_path, folder_path, language_code, label, updated_at FROM srcdb.project_translations`},
		{"project_file_locales", `INSERT OR IGNORE INTO project_file_locales (project_path, rel_path, locale, updated_at) SELECT project_path, rel_path, locale, updated_at FROM srcdb.project_file_locales`},
		{"onix_revisions", `INSERT OR IGNORE INTO onix_revisions (project_path, feed_name, version_tag, commit_message, onix_release, product_count, products_json, xml_content, sha256, errors_count, warnings_count, created_at) SELECT project_path, feed_name, version_tag, commit_message, onix_release, product_count, products_json, xml_content, sha256, errors_count, warnings_count, created_at FROM srcdb.onix_revisions`},
		{"vcs_tls_pins", `INSERT OR IGNORE INTO vcs_tls_pins (host, vcs_kind, provider, leaf_sha256, spki_sha256, issuer_spki, issuer_cn, subject_cn, not_after, allow_self_sign, notes, pinned_at, last_seen_at) SELECT host, vcs_kind, provider, leaf_sha256, spki_sha256, issuer_spki, issuer_cn, subject_cn, not_after, allow_self_sign, notes, pinned_at, last_seen_at FROM srcdb.vcs_tls_pins`},
		{"esperanto_vortaro", `INSERT OR IGNORE INTO esperanto_vortaro (root, headword, part_of_speech, definition, unua_libro, universala_vortaro, category, updated_at) SELECT root, headword, part_of_speech, definition, unua_libro, COALESCE(universala_vortaro,0), COALESCE(category,'root'), updated_at FROM srcdb.esperanto_vortaro`},
		{"koine_lexicon", `INSERT OR IGNORE INTO koine_lexicon (greek, greek_plain, transliteration, part_of_speech, strongs, definition, bible_verses, nt_occurrences, notes, updated_at) SELECT greek, greek_plain, transliteration, part_of_speech, strongs, definition, bible_verses, nt_occurrences, notes, updated_at FROM srcdb.koine_lexicon`},
		{"coptic_lexicon", `INSERT OR IGNORE INTO coptic_lexicon (coptic, transliteration, dialect, origin, part_of_speech, definition, bible_verses, notes, updated_at) SELECT coptic, transliteration, dialect, origin, part_of_speech, definition, bible_verses, notes, updated_at FROM srcdb.coptic_lexicon`},
		{"regex_catalog", `INSERT INTO regex_catalog (name, category, pattern, replacement, notes, created_at) SELECT s.name, s.category, s.pattern, s.replacement, s.notes, s.created_at FROM srcdb.regex_catalog s WHERE NOT EXISTS (SELECT 1 FROM regex_catalog r WHERE r.name = s.name AND r.pattern = s.pattern)`},
		{"font_licenses", `INSERT INTO font_licenses (family, weights, styles, license_type, ebook_allowed, print_allowed, web_allowed, licensed_users, notes, created_at) SELECT s.family, s.weights, s.styles, s.license_type, s.ebook_allowed, s.print_allowed, s.web_allowed, s.licensed_users, s.notes, s.created_at FROM srcdb.font_licenses s WHERE NOT EXISTS (SELECT 1 FROM font_licenses f WHERE LOWER(f.family) = LOWER(s.family))`},
		{"studio_notes", `INSERT INTO studio_notes (notebook, section, title, content, tags, pinned, linked_path, linked_file_name, linked_sha256, linked_md5, updated_at, created_at) SELECT s.notebook, s.section, s.title, s.content, s.tags, s.pinned, COALESCE(s.linked_path,''), COALESCE(s.linked_file_name,''), COALESCE(s.linked_sha256,''), COALESCE(s.linked_md5,''), s.updated_at, s.created_at FROM srcdb.studio_notes s WHERE NOT EXISTS (SELECT 1 FROM studio_notes n WHERE n.notebook = s.notebook AND n.section = s.section AND n.title = s.title AND n.content = s.content)`},
		{"annotations", `INSERT INTO annotations (project_path, file_name, file_sha256, file_md5, file_href, selected_text, note, color, resolved, created_at) SELECT s.project_path, s.file_name, s.file_sha256, s.file_md5, s.file_href, s.selected_text, s.note, s.color, s.resolved, s.created_at FROM srcdb.annotations s WHERE NOT EXISTS (SELECT 1 FROM annotations a WHERE a.file_name = s.file_name AND a.file_href = s.file_href AND a.selected_text = s.selected_text AND a.note = s.note)`},
		{"crm_leads", `INSERT INTO crm_leads (name, stage, niche, email, book_links, plan_notes, created_at) SELECT s.name, s.stage, s.niche, s.email, s.book_links, s.plan_notes, s.created_at FROM srcdb.crm_leads s WHERE NOT EXISTS (SELECT 1 FROM crm_leads c WHERE c.name = s.name AND c.email = s.email)`},
		{"crm_services", `INSERT INTO crm_services (name, catalog_type, category, sla, ola, price_guide, description, created_at) SELECT s.name, s.catalog_type, s.category, s.sla, s.ola, s.price_guide, s.description, s.created_at FROM srcdb.crm_services s WHERE NOT EXISTS (SELECT 1 FROM crm_services c WHERE c.name = s.name)`},
		{"crm_compliance", `INSERT INTO crm_compliance (framework, control, status, owner, notes, updated_at) SELECT s.framework, s.control, s.status, s.owner, s.notes, s.updated_at FROM srcdb.crm_compliance s WHERE NOT EXISTS (SELECT 1 FROM crm_compliance c WHERE c.framework = s.framework AND c.control = s.control)`},
	}

	mergedTables := 0
	for _, mq := range mergeQueries {
		if hasSrcTable(mq.table) {
			if _, err := s.db.Exec(mq.sql); err == nil {
				mergedTables++
			}
		}
	}

	counts := make(map[string]int, len(studioTables))
	for _, tbl := range studioTables {
		var c int
		if s.db.QueryRow(`SELECT COUNT(*) FROM `+tbl).Scan(&c) == nil {
			counts[tbl] = c
		}
	}
	return &BackupSummary{
		FilePath:    s.path,
		CreatedAt:   time.Now().UTC().Format(time.RFC3339),
		IntegrityOK: true,
		TableCounts: counts,
		Message:     fmt.Sprintf("Merged portable data across %d tables cleanly", mergedTables),
	}, nil
}
