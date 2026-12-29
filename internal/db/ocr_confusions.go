package db

import (
	"fmt"
	"regexp"
	"strings"
	"sync"
)

// OCRConfusionEntry represents a common OCR misrecognition pattern across Windows WinRT OCR & Tesseract
// stored in Studio's dedicated ocr_confusions SQLite table.
type OCRConfusionEntry struct {
	ID          int64  `json:"id"`
	Pattern     string `json:"pattern"`     // literal token or pattern (e.g. "rn", "tlie", "frorn", "ﬁ")
	Replacement string `json:"replacement"` // clean correction (e.g. "m", "the", "from", "fi")
	Engine      string `json:"engine"`      // WinRT & Tesseract | WinRT | Tesseract
	Category    string `json:"category"`    // Glyph Split | Word Confusion | Digit/Letter Swap | Ligature | Punctuation & Line Break | Diacritic
	AutoSafe    bool   `json:"autoSafe"`    // true when safe for 1-click automatic whole-word/symbol replacement
	Notes       string `json:"notes"`
}

// OCRMessupHit represents a detected OCR confusion inside scanned text.
type OCRMessupHit struct {
	Pattern     string `json:"pattern"`
	Replacement string `json:"replacement"`
	Count       int    `json:"count"`
	Engine      string `json:"engine"`
	Category    string `json:"category"`
	AutoSafe    bool   `json:"autoSafe"`
	Notes       string `json:"notes"`
}

// OCRAutoFixResult reports automatic OCR cleanup results.
type OCRAutoFixResult struct {
	Text      string         `json:"text"`
	FixCount  int            `json:"fixCount"`
	Remaining []OCRMessupHit `json:"remaining"`
	Summary   string         `json:"summary"`
}

const ocrConfusionsVersion = "ocr-conf-v2"

var (
	ocrConfMu       sync.Mutex
	ocrConfReadyDBs sync.Map
)

var seedOCRConfusions = []OCRConfusionEntry{
	// Safe Whole-Word Confusions (WinRT & Tesseract)
	{Pattern: "tlie", Replacement: "the", Engine: "Tesseract", Category: "Word Confusion", AutoSafe: true, Notes: "'h' split into 'li' on serif print"},
	{Pattern: "tliat", Replacement: "that", Engine: "Tesseract", Category: "Word Confusion", AutoSafe: true, Notes: "'h' split into 'li'"},
	{Pattern: "tliis", Replacement: "this", Engine: "Tesseract", Category: "Word Confusion", AutoSafe: true, Notes: "'h' split into 'li'"},
	{Pattern: "tliem", Replacement: "them", Engine: "Tesseract", Category: "Word Confusion", AutoSafe: true, Notes: "'h' split into 'li'"},
	{Pattern: "tliere", Replacement: "there", Engine: "Tesseract", Category: "Word Confusion", AutoSafe: true, Notes: "'h' split into 'li'"},
	{Pattern: "tlieir", Replacement: "their", Engine: "Tesseract", Category: "Word Confusion", AutoSafe: true, Notes: "'h' split into 'li'"},
	{Pattern: "tliey", Replacement: "they", Engine: "Tesseract", Category: "Word Confusion", AutoSafe: true, Notes: "'h' split into 'li'"},
	{Pattern: "wliich", Replacement: "which", Engine: "Tesseract", Category: "Word Confusion", AutoSafe: true, Notes: "'h' split into 'li'"},
	{Pattern: "wlien", Replacement: "when", Engine: "Tesseract", Category: "Word Confusion", AutoSafe: true, Notes: "'h' split into 'li'"},
	{Pattern: "wliere", Replacement: "where", Engine: "Tesseract", Category: "Word Confusion", AutoSafe: true, Notes: "'h' split into 'li'"},
	{Pattern: "witli", Replacement: "with", Engine: "Tesseract", Category: "Word Confusion", AutoSafe: true, Notes: "Trailing 'h' split into 'li'"},
	{Pattern: "liave", Replacement: "have", Engine: "Tesseract", Category: "Word Confusion", AutoSafe: true, Notes: "Leading 'h' split into 'li'"},
	{Pattern: "liis", Replacement: "his", Engine: "Tesseract", Category: "Word Confusion", AutoSafe: true, Notes: "Leading 'h' split into 'li'"},
	{Pattern: "lier", Replacement: "her", Engine: "Tesseract", Category: "Word Confusion", AutoSafe: true, Notes: "Leading 'h' split into 'li'"},
	{Pattern: "liim", Replacement: "him", Engine: "Tesseract", Category: "Word Confusion", AutoSafe: true, Notes: "Leading 'h' split into 'li'"},
	{Pattern: "tbe", Replacement: "the", Engine: "WinRT & Tesseract", Category: "Word Confusion", AutoSafe: true, Notes: "Ink-filled 'h' misread as 'b'"},
	{Pattern: "aud", Replacement: "and", Engine: "WinRT & Tesseract", Category: "Word Confusion", AutoSafe: true, Notes: "Inverted 'n' misread as 'u'"},
	{Pattern: "frorn", Replacement: "from", Engine: "WinRT & Tesseract", Category: "Word Confusion", AutoSafe: true, Notes: "'m' split into 'rn'"},
	{Pattern: "tirne", Replacement: "time", Engine: "WinRT & Tesseract", Category: "Word Confusion", AutoSafe: true, Notes: "'m' split into 'rn'"},
	{Pattern: "narne", Replacement: "name", Engine: "WinRT & Tesseract", Category: "Word Confusion", AutoSafe: true, Notes: "'m' split into 'rn'"},
	{Pattern: "sarne", Replacement: "same", Engine: "WinRT & Tesseract", Category: "Word Confusion", AutoSafe: true, Notes: "'m' split into 'rn'"},
	{Pattern: "corne", Replacement: "come", Engine: "WinRT & Tesseract", Category: "Word Confusion", AutoSafe: true, Notes: "'m' split into 'rn'"},
	{Pattern: "sorne", Replacement: "some", Engine: "WinRT & Tesseract", Category: "Word Confusion", AutoSafe: true, Notes: "'m' split into 'rn'"},
	{Pattern: "horne", Replacement: "home", Engine: "WinRT & Tesseract", Category: "Word Confusion", AutoSafe: true, Notes: "'m' split into 'rn'"},
	{Pattern: "rnade", Replacement: "made", Engine: "WinRT & Tesseract", Category: "Word Confusion", AutoSafe: true, Notes: "'m' split into 'rn'"},
	{Pattern: "rnake", Replacement: "make", Engine: "WinRT & Tesseract", Category: "Word Confusion", AutoSafe: true, Notes: "'m' split into 'rn'"},
	{Pattern: "rnore", Replacement: "more", Engine: "WinRT & Tesseract", Category: "Word Confusion", AutoSafe: true, Notes: "'m' split into 'rn'"},
	{Pattern: "rnost", Replacement: "most", Engine: "WinRT & Tesseract", Category: "Word Confusion", AutoSafe: true, Notes: "'m' split into 'rn'"},
	{Pattern: "rnuch", Replacement: "much", Engine: "WinRT & Tesseract", Category: "Word Confusion", AutoSafe: true, Notes: "'m' split into 'rn'"},
	{Pattern: "rnust", Replacement: "must", Engine: "WinRT & Tesseract", Category: "Word Confusion", AutoSafe: true, Notes: "'m' split into 'rn'"},
	{Pattern: "rnay", Replacement: "may", Engine: "WinRT & Tesseract", Category: "Word Confusion", AutoSafe: true, Notes: "'m' split into 'rn'"},
	{Pattern: "rnan", Replacement: "man", Engine: "WinRT & Tesseract", Category: "Word Confusion", AutoSafe: true, Notes: "'m' split into 'rn'"},
	{Pattern: "rny", Replacement: "my", Engine: "WinRT & Tesseract", Category: "Word Confusion", AutoSafe: true, Notes: "'m' split into 'rn'"},
	{Pattern: "rnind", Replacement: "mind", Engine: "WinRT & Tesseract", Category: "Word Confusion", AutoSafe: true, Notes: "'m' split into 'rn'"},
	{Pattern: "rnorning", Replacement: "morning", Engine: "WinRT & Tesseract", Category: "Word Confusion", AutoSafe: true, Notes: "'m' split into 'rn'"},
	{Pattern: "rnother", Replacement: "mother", Engine: "WinRT & Tesseract", Category: "Word Confusion", AutoSafe: true, Notes: "'m' split into 'rn'"},
	{Pattern: "cornpany", Replacement: "company", Engine: "WinRT & Tesseract", Category: "Word Confusion", AutoSafe: true, Notes: "'m' split into 'rn'"},
	{Pattern: "inforrnation", Replacement: "information", Engine: "WinRT & Tesseract", Category: "Word Confusion", AutoSafe: true, Notes: "'m' split into 'rn'"},
	{Pattern: "governrnent", Replacement: "government", Engine: "WinRT & Tesseract", Category: "Word Confusion", AutoSafe: true, Notes: "'m' split into 'rn'"},
	{Pattern: "docurnent", Replacement: "document", Engine: "WinRT & Tesseract", Category: "Word Confusion", AutoSafe: true, Notes: "'m' split into 'rn'"},
	{Pattern: "nurnber", Replacement: "number", Engine: "WinRT & Tesseract", Category: "Word Confusion", AutoSafe: true, Notes: "'m' split into 'rn'"},
	{Pattern: "systern", Replacement: "system", Engine: "WinRT & Tesseract", Category: "Word Confusion", AutoSafe: true, Notes: "'m' split into 'rn'"},
	{Pattern: "problern", Replacement: "problem", Engine: "WinRT & Tesseract", Category: "Word Confusion", AutoSafe: true, Notes: "'m' split into 'rn'"},
	{Pattern: "exarnple", Replacement: "example", Engine: "WinRT & Tesseract", Category: "Word Confusion", AutoSafe: true, Notes: "'m' split into 'rn'"},
	{Pattern: "irnportant", Replacement: "important", Engine: "WinRT & Tesseract", Category: "Word Confusion", AutoSafe: true, Notes: "'m' split into 'rn'"},
	{Pattern: "sornetimes", Replacement: "sometimes", Engine: "WinRT & Tesseract", Category: "Word Confusion", AutoSafe: true, Notes: "'m' split into 'rn'"},
	{Pattern: "recornmend", Replacement: "recommend", Engine: "WinRT & Tesseract", Category: "Word Confusion", AutoSafe: true, Notes: "'m' split into 'rn'"},
	{Pattern: "hurnan", Replacement: "human", Engine: "WinRT & Tesseract", Category: "Word Confusion", AutoSafe: true, Notes: "'m' split into 'rn'"},
	{Pattern: "wern't", Replacement: "weren't", Engine: "WinRT & Tesseract", Category: "Word Confusion", AutoSafe: true, Notes: "Dropped 'e' in scanned contraction"},
	{Pattern: "don't", Replacement: "don't", Engine: "WinRT & Tesseract", Category: "Word Confusion", AutoSafe: false, Notes: "Check apostrophe spacing"},
	{Pattern: "l'm", Replacement: "I'm", Engine: "WinRT & Tesseract", Category: "Digit/Letter Swap", AutoSafe: true, Notes: "Lowercase 'l' misread for pronoun 'I'"},
	{Pattern: "l’m", Replacement: "I’m", Engine: "WinRT & Tesseract", Category: "Digit/Letter Swap", AutoSafe: true, Notes: "Lowercase 'l' misread for pronoun 'I'"},
	{Pattern: "l've", Replacement: "I've", Engine: "WinRT & Tesseract", Category: "Digit/Letter Swap", AutoSafe: true, Notes: "Lowercase 'l' misread for pronoun 'I'"},
	{Pattern: "l’ve", Replacement: "I’ve", Engine: "WinRT & Tesseract", Category: "Digit/Letter Swap", AutoSafe: true, Notes: "Lowercase 'l' misread for pronoun 'I'"},
	{Pattern: "l'll", Replacement: "I'll", Engine: "WinRT & Tesseract", Category: "Digit/Letter Swap", AutoSafe: true, Notes: "Lowercase 'l' misread for pronoun 'I'"},
	{Pattern: "l’ll", Replacement: "I’ll", Engine: "WinRT & Tesseract", Category: "Digit/Letter Swap", AutoSafe: true, Notes: "Lowercase 'l' misread for pronoun 'I'"},
	{Pattern: "l'd", Replacement: "I'd", Engine: "WinRT & Tesseract", Category: "Digit/Letter Swap", AutoSafe: true, Notes: "Lowercase 'l' misread for pronoun 'I'"},
	{Pattern: "|n", Replacement: "In", Engine: "WinRT & Tesseract", Category: "Punctuation & Line Break", AutoSafe: true, Notes: "Leading capital 'I' misread as pipe '|'"},
	{Pattern: "|t", Replacement: "It", Engine: "WinRT & Tesseract", Category: "Punctuation & Line Break", AutoSafe: true, Notes: "Leading capital 'I' misread as pipe '|'"},
	{Pattern: "|f", Replacement: "If", Engine: "WinRT & Tesseract", Category: "Punctuation & Line Break", AutoSafe: true, Notes: "Leading capital 'I' misread as pipe '|'"},
	{Pattern: "|s", Replacement: "Is", Engine: "WinRT & Tesseract", Category: "Punctuation & Line Break", AutoSafe: true, Notes: "Leading capital 'I' misread as pipe '|'"},
	{Pattern: "vvith", Replacement: "with", Engine: "WinRT & Tesseract", Category: "Word Confusion", AutoSafe: true, Notes: "'w' split into 'vv'"},
	{Pattern: "vvas", Replacement: "was", Engine: "WinRT & Tesseract", Category: "Word Confusion", AutoSafe: true, Notes: "'w' split into 'vv'"},
	{Pattern: "vvere", Replacement: "were", Engine: "WinRT & Tesseract", Category: "Word Confusion", AutoSafe: true, Notes: "'w' split into 'vv'"},
	{Pattern: "vvhen", Replacement: "when", Engine: "WinRT & Tesseract", Category: "Word Confusion", AutoSafe: true, Notes: "'w' split into 'vv'"},
	{Pattern: "vvhere", Replacement: "where", Engine: "WinRT & Tesseract", Category: "Word Confusion", AutoSafe: true, Notes: "'w' split into 'vv'"},
	{Pattern: "vvho", Replacement: "who", Engine: "WinRT & Tesseract", Category: "Word Confusion", AutoSafe: true, Notes: "'w' split into 'vv'"},
	{Pattern: "vvould", Replacement: "would", Engine: "WinRT & Tesseract", Category: "Word Confusion", AutoSafe: true, Notes: "'w' split into 'vv'"},
	{Pattern: "vvhich", Replacement: "which", Engine: "WinRT & Tesseract", Category: "Word Confusion", AutoSafe: true, Notes: "'w' split into 'vv'"},
	{Pattern: "oftbe", Replacement: "of the", Engine: "WinRT", Category: "Word Confusion", AutoSafe: true, Notes: "Missing space + 'h'->'b' in WinRT"},
	{Pattern: "intbe", Replacement: "in the", Engine: "WinRT", Category: "Word Confusion", AutoSafe: true, Notes: "Missing space + 'h'->'b' in WinRT"},
	// Digit / Letter Swaps
	{Pattern: "1n", Replacement: "in", Engine: "WinRT & Tesseract", Category: "Digit/Letter Swap", AutoSafe: true, Notes: "Digit '1' misread for lowercase 'i'"},
	{Pattern: "1t", Replacement: "it", Engine: "WinRT & Tesseract", Category: "Digit/Letter Swap", AutoSafe: true, Notes: "Digit '1' misread for lowercase 'i'"},
	{Pattern: "1s", Replacement: "is", Engine: "WinRT & Tesseract", Category: "Digit/Letter Swap", AutoSafe: true, Notes: "Digit '1' misread for lowercase 'i'"},
	{Pattern: "0f", Replacement: "of", Engine: "WinRT & Tesseract", Category: "Digit/Letter Swap", AutoSafe: true, Notes: "Zero '0' misread for letter 'o'"},
	{Pattern: "c0uld", Replacement: "could", Engine: "WinRT & Tesseract", Category: "Digit/Letter Swap", AutoSafe: true, Notes: "Zero '0' inside word"},
	{Pattern: "w0uld", Replacement: "would", Engine: "WinRT & Tesseract", Category: "Digit/Letter Swap", AutoSafe: true, Notes: "Zero '0' inside word"},
	{Pattern: "sh0uld", Replacement: "should", Engine: "WinRT & Tesseract", Category: "Digit/Letter Swap", AutoSafe: true, Notes: "Zero '0' inside word"},
	// Broken Unicode Ligatures (Auto-Safe!)
	{Pattern: "ﬁ", Replacement: "fi", Engine: "WinRT & Tesseract", Category: "Ligature", AutoSafe: true, Notes: "Precomposed U+FB01 fi ligature breaks search/TTS — decompose to 'fi'"},
	{Pattern: "ﬂ", Replacement: "fl", Engine: "WinRT & Tesseract", Category: "Ligature", AutoSafe: true, Notes: "Precomposed U+FB02 fl ligature — decompose to 'fl'"},
	{Pattern: "ﬀ", Replacement: "ff", Engine: "WinRT & Tesseract", Category: "Ligature", AutoSafe: true, Notes: "Precomposed U+FB00 ff ligature — decompose to 'ff'"},
	{Pattern: "ﬃ", Replacement: "ffi", Engine: "WinRT & Tesseract", Category: "Ligature", AutoSafe: true, Notes: "Precomposed U+FB03 ffi ligature — decompose to 'ffi'"},
	{Pattern: "ﬄ", Replacement: "ffl", Engine: "WinRT & Tesseract", Category: "Ligature", AutoSafe: true, Notes: "Precomposed U+FB04 ffl ligature — decompose to 'ffl'"},
	{Pattern: "ﬅ", Replacement: "ft", Engine: "Tesseract", Category: "Ligature", AutoSafe: true, Notes: "Legacy long-s/ft ligature U+FB05"},
	{Pattern: "ﬆ", Replacement: "st", Engine: "Tesseract", Category: "Ligature", AutoSafe: true, Notes: "Legacy st ligature U+FB06"},
	// Advisory / Manual Review Patterns (AutoSafe: false because valid words contain them!)
	{Pattern: "rn", Replacement: "m", Engine: "WinRT & Tesseract", Category: "Glyph Split", AutoSafe: false, Notes: "Classic serif OCR split: check suspicious 'rn' words (e.g. 'modem' vs 'modern', 'bum' vs 'burn')"},
	{Pattern: "cl", Replacement: "d", Engine: "WinRT & Tesseract", Category: "Glyph Split", AutoSafe: false, Notes: "Tight serif kerning: check 'cl' vs 'd' (e.g. 'clear' vs 'dear', 'clay' vs 'day', 'clown' vs 'down')"},
	{Pattern: "|", Replacement: "I / l", Engine: "WinRT & Tesseract", Category: "Punctuation & Line Break", AutoSafe: false, Notes: "Stray pipe '|' from page margin rules or misread capital 'I' / lowercase 'l'"},
	{Pattern: "ſ", Replacement: "s", Engine: "Tesseract", Category: "Diacritic", AutoSafe: true, Notes: "Historical long-s (pre-1800 books) — modernise to 's' unless diplomatic edition"},
}

func (s *Store) ensureOCRConfusionsSeeded() error {
	if s == nil || s.db == nil {
		return fmt.Errorf("database not open")
	}
	if _, ok := ocrConfReadyDBs.Load(s); ok {
		return nil
	}
	ocrConfMu.Lock()
	defer ocrConfMu.Unlock()
	if _, ok := ocrConfReadyDBs.Load(s); ok {
		return nil
	}

	var ver string
	_ = s.db.QueryRow(`SELECT value FROM settings WHERE key = 'ocr_confusions_version'`).Scan(&ver)
	if ver == ocrConfusionsVersion {
		var cnt int
		if err := s.db.QueryRow(`SELECT COUNT(*) FROM ocr_confusions`).Scan(&cnt); err == nil && cnt >= 30 {
			ocrConfReadyDBs.Store(s, true)
			return nil
		}
	}

	const ddl = `
DROP TABLE IF EXISTS ocr_confusions;
CREATE TABLE ocr_confusions (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	pattern TEXT NOT NULL UNIQUE,
	replacement TEXT NOT NULL,
	engine TEXT NOT NULL DEFAULT 'WinRT & Tesseract',
	category TEXT NOT NULL DEFAULT 'Word Confusion',
	auto_safe INTEGER NOT NULL DEFAULT 1,
	notes TEXT NOT NULL DEFAULT ''
);`
	if _, err := s.db.Exec(ddl); err != nil {
		return err
	}
	tx, err := s.db.Begin()
	if err != nil {
		return err
	}
	defer func() { _ = tx.Rollback() }()
	stmt, err := tx.Prepare(`INSERT OR IGNORE INTO ocr_confusions (pattern, replacement, engine, category, auto_safe, notes) VALUES (?, ?, ?, ?, ?, ?)`)
	if err != nil {
		return err
	}
	defer stmt.Close()
	for _, e := range seedOCRConfusions {
		as := 0
		if e.AutoSafe {
			as = 1
		}
		_, _ = stmt.Exec(e.Pattern, e.Replacement, e.Engine, e.Category, as, e.Notes)
	}
	_, _ = tx.Exec(`INSERT INTO settings (key, value) VALUES ('ocr_confusions_version', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value`, ocrConfusionsVersion)
	if err := tx.Commit(); err != nil {
		return err
	}
	ocrConfReadyDBs.Store(s, true)
	return nil
}

func (s *Store) ListOCRConfusions() ([]OCRConfusionEntry, error) {
	if err := s.ensureOCRConfusionsSeeded(); err != nil {
		return nil, err
	}
	rows, err := s.db.Query(`SELECT id, pattern, replacement, engine, category, auto_safe, notes FROM ocr_confusions ORDER BY auto_safe DESC, category ASC, pattern ASC`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := make([]OCRConfusionEntry, 0, 72)
	for rows.Next() {
		var e OCRConfusionEntry
		var as int
		if err := rows.Scan(&e.ID, &e.Pattern, &e.Replacement, &e.Engine, &e.Category, &as, &e.Notes); err != nil {
			return nil, err
		}
		e.AutoSafe = as != 0
		out = append(out, e)
	}
	return out, rows.Err()
}

var (
	reOCRHyphenBreak  = regexp.MustCompile(`([A-Za-zÀ-ÖØ-öø-ÿĉĝĥĵŝŭ]{2,})-\r?\n([a-zà-öø-ÿĉĝĥĵŝŭ]{2,})`)
	reOCRSpacedPunct  = regexp.MustCompile(`([A-Za-z0-9À-ÖØ-öø-ÿĉĝĥĵŝŭ\)])\s+([,.;:!?])`)
	reOCROpenParenSp  = regexp.MustCompile(`([\(\[“‘])\s+`)
	reOCRCloseParenSp = regexp.MustCompile(`\s+([\)\]”’])`)
	reOCRMultiSpace   = regexp.MustCompile(`[ \t]{2,}`)
	reOCRPipeCapI     = regexp.MustCompile(`(^|[\s(\[“"'])\|(n|t|f|s|m|ll|ve)\b`)
	reOCRMultiBlank   = regexp.MustCompile(`\r?\n{3,}`)
)

// ScanOCRMessups scans OCR text against the SQLite ocr_confusions index and reports matches.
func (s *Store) ScanOCRMessups(text string) ([]OCRMessupHit, error) {
	entries, err := s.ListOCRConfusions()
	if err != nil {
		return nil, err
	}
	hits := make([]OCRMessupHit, 0, 12)
	if hb := reOCRHyphenBreak.FindAllStringIndex(text, -1); len(hb) > 0 {
		hits = append(hits, OCRMessupHit{
			Pattern:     "word-\\nnext",
			Replacement: "wordnext",
			Count:       len(hb),
			Engine:      "WinRT & Tesseract",
			Category:    "Punctuation & Line Break",
			AutoSafe:    true,
			Notes:       "Hyphenated end-of-line word break from scanned column",
		})
	}
	for _, e := range entries {
		var cnt int
		if e.Category == "Ligature" || e.Pattern == "|" || e.Pattern == "ſ" {
			cnt = strings.Count(text, e.Pattern)
		} else if e.AutoSafe {
			re := regexp.MustCompile(`(?i)\b` + regexp.QuoteMeta(e.Pattern) + `\b`)
			cnt = len(re.FindAllStringIndex(text, -1))
		} else {
			// Advisory patterns like "rn" / "cl": only report if present
			continue
		}
		if cnt > 0 {
			hits = append(hits, OCRMessupHit{
				Pattern:     e.Pattern,
				Replacement: e.Replacement,
				Count:       cnt,
				Engine:      e.Engine,
				Category:    e.Category,
				AutoSafe:    e.AutoSafe,
				Notes:       e.Notes,
			})
		}
	}
	return hits, nil
}

// AutoFixOCRMessups applies all auto-safe rules from ocr_confusions plus hyphenated line-break rejoining.
func (s *Store) AutoFixOCRMessups(text string) (OCRAutoFixResult, error) {
	entries, err := s.ListOCRConfusions()
	if err != nil {
		return OCRAutoFixResult{Text: text}, err
	}
	out := text
	fixes := 0

	// 1. Rejoin hyphenated end-of-line breaks
	if hb := reOCRHyphenBreak.FindAllStringIndex(out, -1); len(hb) > 0 {
		fixes += len(hb)
		out = reOCRHyphenBreak.ReplaceAllString(out, "$1$2")
	}

	// 1b. Fix pipe '|' misread for leading capital 'I' (|n -> In, |t -> It, |f -> If, |s -> Is)
	if pm := reOCRPipeCapI.FindAllStringIndex(out, -1); len(pm) > 0 {
		fixes += len(pm)
		out = reOCRPipeCapI.ReplaceAllString(out, "${1}I${2}")
	}

	// 1c. Deterministic formatting cleanup (zero AI): remove OCR spaces before punctuation & inside brackets, collapse extra spaces
	if sp := reOCRSpacedPunct.FindAllStringIndex(out, -1); len(sp) > 0 {
		fixes += len(sp)
		out = reOCRSpacedPunct.ReplaceAllString(out, "$1$2")
	}
	if op := reOCROpenParenSp.FindAllStringIndex(out, -1); len(op) > 0 {
		fixes += len(op)
		out = reOCROpenParenSp.ReplaceAllString(out, "$1")
	}
	if cp := reOCRCloseParenSp.FindAllStringIndex(out, -1); len(cp) > 0 {
		fixes += len(cp)
		out = reOCRCloseParenSp.ReplaceAllString(out, "$1")
	}
	if ms := reOCRMultiSpace.FindAllStringIndex(out, -1); len(ms) > 0 {
		fixes += len(ms)
		out = reOCRMultiSpace.ReplaceAllString(out, " ")
	}
	if mb := reOCRMultiBlank.FindAllStringIndex(out, -1); len(mb) > 0 {
		fixes += len(mb)
		out = reOCRMultiBlank.ReplaceAllString(out, "\n\n")
	}

	// 2. Apply all auto-safe SQLite ocr_confusions rules (preserving initial capitalization)
	for _, e := range entries {
		if !e.AutoSafe {
			continue
		}
		if e.Category == "Ligature" || e.Pattern == "ſ" {
			if c := strings.Count(out, e.Pattern); c > 0 {
				fixes += c
				out = strings.ReplaceAll(out, e.Pattern, e.Replacement)
			}
			continue
		}
		re := regexp.MustCompile(`(?i)\b` + regexp.QuoteMeta(e.Pattern) + `\b`)
		out = re.ReplaceAllStringFunc(out, func(m string) string {
			fixes++
			if len(m) > 0 && m[0] >= 'A' && m[0] <= 'Z' && len(e.Replacement) > 0 {
				return strings.ToUpper(e.Replacement[:1]) + e.Replacement[1:]
			}
			return e.Replacement
		})
	}

	rem, _ := s.ScanOCRMessups(out)
	summary := fmt.Sprintf("Applied %d common WinRT/Tesseract OCR fix(es).", fixes)
	if fixes == 0 {
		summary = "No auto-fixable common OCR messups found."
	}
	return OCRAutoFixResult{
		Text:      out,
		FixCount:  fixes,
		Remaining: rem,
		Summary:   summary,
	}, nil
}
