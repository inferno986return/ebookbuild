package db

import (
	"strings"
	"time"
)

// SavedSearch represents a Sigil-style reusable regex/text search & replace rule
// that can be run standalone or chained by GroupName into a 1-click Cleanup Pipeline.
type SavedSearch struct {
	ID            int64  `json:"id"`
	Name          string `json:"name"`
	GroupName     string `json:"groupName"`
	Pattern       string `json:"pattern"`
	Replacement   string `json:"replacement"`
	IsRegex       bool   `json:"isRegex"`
	CaseSensitive bool   `json:"caseSensitive"`
	DotAll        bool   `json:"dotAll"`
	SortOrder     int    `json:"sortOrder"`
	Notes         string `json:"notes"`
	CreatedAt     string `json:"createdAt"`
}

// StudioClip represents a Sigil-style reusable XHTML/CSS snippet clip
// where "$1" is replaced with the editor's current selected text.
type StudioClip struct {
	ID        int64  `json:"id"`
	Name      string `json:"name"`
	GroupName string `json:"groupName"`
	Template  string `json:"template"`
	Shortcut  string `json:"shortcut"`
	SortOrder int    `json:"sortOrder"`
	CreatedAt string `json:"createdAt"`
}

func (s *Store) migrateSigilStore() error {
	schema := `
CREATE TABLE IF NOT EXISTS saved_searches (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	name TEXT NOT NULL,
	group_name TEXT NOT NULL DEFAULT 'General',
	pattern TEXT NOT NULL,
	replacement TEXT NOT NULL DEFAULT '',
	is_regex INTEGER NOT NULL DEFAULT 1,
	case_sensitive INTEGER NOT NULL DEFAULT 0,
	dot_all INTEGER NOT NULL DEFAULT 0,
	sort_order INTEGER NOT NULL DEFAULT 0,
	notes TEXT NOT NULL DEFAULT '',
	created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS studio_clips (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	name TEXT NOT NULL,
	group_name TEXT NOT NULL DEFAULT 'XHTML',
	template TEXT NOT NULL,
	shortcut TEXT NOT NULL DEFAULT '',
	sort_order INTEGER NOT NULL DEFAULT 0,
	created_at TEXT NOT NULL
);
`
	if _, err := s.db.Exec(schema); err != nil {
		return err
	}

	now := time.Now().UTC().Format(time.RFC3339)

	seeds := []SavedSearch{
		// OCR & Line-Break Joining (Built-In Motley Press Library)
		{Name: "Join Hyphenated OCR Line Breaks", GroupName: "OCR Line-Break Joining", Pattern: `(\w+)-\r?\n([a-z])`, Replacement: `$1$2`, IsRegex: true, CaseSensitive: true, SortOrder: 10, Notes: "Rejoins hyphenated words wrapped onto a lowercase continuation line: (\\w+)-\\n([a-z]) → $1$2."},
		{Name: "Join Capitalised Line Ending in Hyphen", GroupName: "OCR Line-Break Joining", Pattern: `^([A-Z])(.+?)(\w+)-\r?\n`, Replacement: `$1$2$3`, IsRegex: true, CaseSensitive: true, SortOrder: 15, Notes: "Joins a capitalised line ending in a soft OCR hyphen directly onto the following line."},
		{Name: "Join Broken Line Into Lowercase Continuation", GroupName: "OCR Line-Break Joining", Pattern: `^(\w+)(.+?)\r?\n^([a-z])(.+?)`, Replacement: `$1$2 $3$4`, IsRegex: true, CaseSensitive: true, SortOrder: 20, Notes: "Rejoins wrapped prose sentences where the next line begins with a lowercase letter."},
		{Name: "Join Line Broken After Comma", GroupName: "OCR Line-Break Joining", Pattern: `^(\w+)(.+?)([a-z]),\r?\n^([a-z])`, Replacement: `$1$2$3, $4`, IsRegex: true, CaseSensitive: true, SortOrder: 25, Notes: "Rejoins clauses split across a newline immediately after a comma."},
		{Name: "Join Wrapped Words Across Newline", GroupName: "OCR Line-Break Joining", Pattern: `(\w+[a-z])\r?\n([a-z]\w+)`, Replacement: `$1 $2`, IsRegex: true, CaseSensitive: true, SortOrder: 30, Notes: "Joins two wrapped words split across a hard line break with a single space."},
		{Name: "Join Wrapped Words After Comma", GroupName: "OCR Line-Break Joining", Pattern: `(\w+[a-z]),\r?\n([a-z]\w+)`, Replacement: `$1, $2`, IsRegex: true, CaseSensitive: true, SortOrder: 35, Notes: "Joins comma-separated words split across a hard line break."},
		{Name: "Join Hyphenated Compound Wrap With Space", GroupName: "OCR Line-Break Joining", Pattern: `(\w+[a-z])-\r?\n([a-z]\w+)`, Replacement: `$1 $2`, IsRegex: true, CaseSensitive: true, SortOrder: 40, Notes: "Turns a wrapped hyphen break into a space-separated pair when rejoining split words."},
		{Name: "Join Tab-Indented Continuation Line (Word)", GroupName: "OCR Line-Break Joining", Pattern: `(\w+)\r?\n\t\t([a-z])`, Replacement: `$1 $2`, IsRegex: true, CaseSensitive: true, SortOrder: 45, Notes: "Merges a double-tab-indented lowercase continuation line back onto the preceding word."},
		{Name: "Join Tab-Indented Continuation Line (Letter)", GroupName: "OCR Line-Break Joining", Pattern: `([a-z])\r?\n\t\t([a-z])`, Replacement: `$1 $2`, IsRegex: true, CaseSensitive: true, SortOrder: 48, Notes: "Merges a double-tab-indented lowercase continuation line back onto the preceding lowercase letter."},
		{Name: "Fix Missing Space After Comma in Indented Line", GroupName: "OCR Line-Break Joining", Pattern: `\t\t([A-Z])(.+?),([a-z])(.+?)$`, Replacement: `\t\t$1$2, $3$4`, IsRegex: true, CaseSensitive: true, SortOrder: 50, Notes: "Restores missing space after a comma inside a double-tab-indented paragraph."},
		{Name: "Collapse Multiple Spaces", GroupName: "OCR Line-Break Joining", Pattern: `[ ]{2,}`, Replacement: ` `, IsRegex: true, SortOrder: 55, Notes: "Turns repeated spaces into a single space while preserving tabs/indentation."},
		{Name: "Remove Space Before Punctuation", GroupName: "OCR Line-Break Joining", Pattern: ` +([,;:\.\?\!])`, Replacement: `$1`, IsRegex: true, SortOrder: 60, Notes: "Fixes stray OCR spaces before commas, colons, periods, and exclamation marks."},
		{Name: "Normalise Triple Dots to Ellipsis (…)", GroupName: "OCR Line-Break Joining", Pattern: `\.{3}`, Replacement: `…`, IsRegex: true, SortOrder: 65, Notes: "Replaces three ASCII periods with a proper Unicode horizontal ellipsis."},

		// Dialogue & Curly Quotes (Motley Press House Style)
		{Name: "Opening Quote After Period (. \")", GroupName: "Typography & Quotes", Pattern: `. "`, Replacement: `. “`, IsRegex: false, CaseSensitive: true, SortOrder: 70, Notes: "Curls opening dialogue double quotes immediately after a full stop and space."},
		{Name: "Opening Quote After Comma (, \")", GroupName: "Typography & Quotes", Pattern: `, "`, Replacement: `, “`, IsRegex: false, CaseSensitive: true, SortOrder: 72, Notes: "Curls opening dialogue double quotes immediately after a comma and space."},
		{Name: "Opening Quote at Start of Paragraph (<p>\")", GroupName: "Typography & Quotes", Pattern: `<p>"`, Replacement: `<p>“`, IsRegex: false, CaseSensitive: true, SortOrder: 74, Notes: "Curls opening dialogue double quote immediately inside a <p> tag."},
		{Name: "Closing Quote at End of Paragraph (\"</p>)", GroupName: "Typography & Quotes", Pattern: `"</p>`, Replacement: `”</p>`, IsRegex: false, CaseSensitive: true, SortOrder: 76, Notes: "Curls closing dialogue double quote immediately before </p>."},
		{Name: "Closing Quote Before Dialogue Pronoun", GroupName: "Typography & Quotes", Pattern: `" (I|he|she|it|they)\b`, Replacement: `” $1`, IsRegex: true, CaseSensitive: true, SortOrder: 78, Notes: "Curls closing double quote before attribution pronouns: \" (I|he|she|it|they) → ” $1."},
		{Name: "Convert Double Hyphen (--) to Spaced En Dash", GroupName: "Typography & Quotes", Pattern: `\s*--\s*`, Replacement: ` – `, IsRegex: true, SortOrder: 80, Notes: "Motley Press / UK house style spaced en dash for parenthetical clauses."},
		{Name: "Opening Straight Double Quotes to Curly (“)", GroupName: "Typography & Quotes", Pattern: `(^|[\s(\[>])"([^\s"<])`, Replacement: `$1“$2`, IsRegex: true, SortOrder: 82, Notes: "Converts general opening straight quotes in prose (skips HTML attributes with =)."},
		{Name: "Closing Straight Double Quotes to Curly (”)", GroupName: "Typography & Quotes", Pattern: `([^\s"=])"($|[\s\.,;:!\?\)\]<])`, Replacement: `$1”$2`, IsRegex: true, SortOrder: 84, Notes: "Converts general closing straight quotes in prose while leaving attribute quotes intact."},
		{Name: "Apostrophes Between Letters to Curly (’)", GroupName: "Typography & Quotes", Pattern: `([A-Za-z])'([A-Za-z])`, Replacement: `$1’$2`, IsRegex: true, SortOrder: 86, Notes: "Turns don't / Willard's into typographic curly apostrophes."},

		// Motley XHTML Wrapping & Cross-Reference Sync
		{Name: "Wrap Bare Capitalised Lines in Indented <p>", GroupName: "XHTML & Cross-Ref Sync", Pattern: `^([A-Z])(.+?)$`, Replacement: `\t\t<p>$1$2</p>`, IsRegex: true, CaseSensitive: true, SortOrder: 90, Notes: "Wraps untagged capitalised prose lines in Motley Press double-tab <p>...</p> tags."},
		{Name: "Sync Backmatter Reference Anchors (ref-N ↔ cit-N)", GroupName: "XHTML & Cross-Ref Sync", Pattern: `<a id="ref-\d+" href="#cit-\d+">(\d+)\.</a>`, Replacement: `<a id="ref-$1" href="#cit-$1">$1.</a>`, IsRegex: true, CaseSensitive: true, SortOrder: 95, Notes: "Resynchronises ref-N / cit-N IDs from the visible reference number after renumbering."},
		{Name: "Sync In-Text Superscript Citations (cit-N ↔ ref-N)", GroupName: "XHTML & Cross-Ref Sync", Pattern: `<a id="cit-\d+" href="#ref-\d+"><sup>(\d+)</sup></a>`, Replacement: `<a id="cit-$1" href="#ref-$1"><sup>$1</sup></a>`, IsRegex: true, CaseSensitive: true, SortOrder: 100, Notes: "Resynchronises in-text superscript citation anchor IDs from the visible number."},
		{Name: "Sync Figure Caption & List of Illustrations Anchors", GroupName: "XHTML & Cross-Ref Sync", Pattern: `<p class="caption"><a id="fig-\d+" href="listofillustrations\.xhtml#fig-\d+">Figure (\d+):</a>`, Replacement: `<p class="caption"><a id="fig-$1" href="listofillustrations.xhtml#fig-$1">Figure $1:</a>`, IsRegex: true, CaseSensitive: true, SortOrder: 105, Notes: "Resynchronises fig-N anchor IDs and listofillustrations.xhtml links from Figure N:."},
		{Name: "Strip MS Word mso-* Inline Styles", GroupName: "XHTML & Cross-Ref Sync", Pattern: `\s*style="[^"]*mso-[^"]*"`, Replacement: ``, IsRegex: true, SortOrder: 110, Notes: "Removes Microsoft Word HTML export bloat attributes."},
		{Name: "Remove Empty Paragraphs (<p></p>)", GroupName: "XHTML & Cross-Ref Sync", Pattern: `<p[^>]*>\s*(?:&nbsp;|&#160;)?\s*</p>\r?\n?`, Replacement: ``, IsRegex: true, SortOrder: 115, Notes: "Deletes blank spacer paragraphs left by Word/OCR imports."},
		{Name: "Self-Close <br> and <hr> for XHTML", GroupName: "XHTML & Cross-Ref Sync", Pattern: `<(br|hr)(\s[^/>]*)?>`, Replacement: `<$1$2/>`, IsRegex: true, SortOrder: 120, Notes: "Ensures EPUB 3 XML strict well-formedness on void tags."},
		{Name: "Convert &nbsp; Entities to Numeric &#160;", GroupName: "XHTML & Cross-Ref Sync", Pattern: `&nbsp;`, Replacement: `&#160;`, IsRegex: false, SortOrder: 125, Notes: "EPUB 3 XHTML forbids named HTML entities like &nbsp; unless declared."},
	}
	for _, r := range seeds {
		var exists int
		if err := s.db.QueryRow(`SELECT COUNT(*) FROM saved_searches WHERE name = ?`, r.Name).Scan(&exists); err == nil && exists == 0 {
			_, _ = s.db.Exec(
				`INSERT INTO saved_searches (name, group_name, pattern, replacement, is_regex, case_sensitive, dot_all, sort_order, notes, created_at)
				 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
				r.Name, r.GroupName, r.Pattern, r.Replacement, boolToInt(r.IsRegex), boolToInt(r.CaseSensitive), boolToInt(r.DotAll), r.SortOrder, r.Notes, now,
			)
		}
	}

	var clipCount int
	if err := s.db.QueryRow(`SELECT COUNT(*) FROM studio_clips`).Scan(&clipCount); err == nil && clipCount == 0 {
		clips := []StudioClip{
			{Name: "Small Caps", GroupName: "Inline Typography", Template: `<span class="sc">$1</span>`, SortOrder: 10},
			{Name: "Italic (<i>)", GroupName: "Inline Typography", Template: `<i>$1</i>`, SortOrder: 20},
			{Name: "Bold (<b>)", GroupName: "Inline Typography", Template: `<b>$1</b>`, SortOrder: 30},
			{Name: "Monospace Span", GroupName: "Inline Typography", Template: `<span class="mono">$1</span>`, SortOrder: 40},
			{Name: "French Loanword", GroupName: "Languages", Template: `<span xml:lang="fr"><i>$1</i></span>`, SortOrder: 50},
			{Name: "Italian Loanword", GroupName: "Languages", Template: `<span xml:lang="it"><i>$1</i></span>`, SortOrder: 60},
			{Name: "Latin Phrase", GroupName: "Languages", Template: `<span xml:lang="la"><i>$1</i></span>`, SortOrder: 70},
			{Name: "Esperanto Phrase", GroupName: "Languages", Template: `<span xml:lang="eo"><i>$1</i></span>`, SortOrder: 80},
			{Name: "Opening Paragraph (No Indent)", GroupName: "Blocks & Editorial", Template: `<p class="noindent top">$1</p>`, SortOrder: 90},
			{Name: "Block Quote", GroupName: "Blocks & Editorial", Template: `<p class="noindent-quote top">$1</p>`, SortOrder: 100},
			{Name: "Poetry / Verse Line", GroupName: "Blocks & Editorial", Template: `<p class="poem">$1</p>`, SortOrder: 110},
			{Name: "Newspaper Clipping Box", GroupName: "Blocks & Editorial", Template: "<div class=\"newspaper\">\n\t<p class=\"noindent-newspaper\">$1</p>\n</div>", SortOrder: 120},
			{Name: "Centered Figure + Caption", GroupName: "Blocks & Editorial", Template: "<div class=\"image-center\"><img class=\"image\" src=\"images/$1\" alt=\"\"/></div>\n<p class=\"caption\">Figure ?: </p>", SortOrder: 130},
			{Name: "Scene Break Fleuron (❦)", GroupName: "Blocks & Editorial", Template: `<p class="center top">❦</p>`, SortOrder: 140},
			{Name: "Footnote Ref (EPUB 3)", GroupName: "Notes & Archival", Template: `<sup><a epub:type="noteref" id="fnref1" href="#fn1">$1</a></sup>`, SortOrder: 150},
			{Name: "Footnote Aside (EPUB 3)", GroupName: "Notes & Archival", Template: `<aside epub:type="footnote" id="fn1"><p class="footnote"><a href="#fnref1">1.</a> $1</p></aside>`, SortOrder: 160},
			{Name: "Terminal / CLI Block", GroupName: "Notes & Archival", Template: "<div class=\"terminal\">\n\t<p class=\"terminal\">$1</p>\n</div>", SortOrder: 170},
		}
		for _, c := range clips {
			_, _ = s.db.Exec(
				`INSERT INTO studio_clips (name, group_name, template, shortcut, sort_order, created_at)
				 VALUES (?, ?, ?, ?, ?, ?)`,
				c.Name, c.GroupName, c.Template, c.Shortcut, c.SortOrder, now,
			)
		}
	}

	return nil
}

func (s *Store) ListSavedSearches() ([]SavedSearch, error) {
	rows, err := s.db.Query(`SELECT id, name, group_name, pattern, replacement, is_regex, case_sensitive, dot_all, sort_order, notes, created_at
		FROM saved_searches ORDER BY group_name ASC, sort_order ASC, id ASC`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := make([]SavedSearch, 0, 16)
	for rows.Next() {
		var r SavedSearch
		var isRe, cs, da int
		if err := rows.Scan(&r.ID, &r.Name, &r.GroupName, &r.Pattern, &r.Replacement, &isRe, &cs, &da, &r.SortOrder, &r.Notes, &r.CreatedAt); err != nil {
			continue
		}
		r.IsRegex = isRe != 0
		r.CaseSensitive = cs != 0
		r.DotAll = da != 0
		out = append(out, r)
	}
	return out, nil
}

func (s *Store) SaveSavedSearch(r SavedSearch) (SavedSearch, error) {
	r.Name = strings.TrimSpace(r.Name)
	if r.Name == "" {
		r.Name = "Untitled Search"
	}
	r.GroupName = strings.TrimSpace(r.GroupName)
	if r.GroupName == "" {
		r.GroupName = "General"
	}
	now := time.Now().UTC().Format(time.RFC3339)
	if r.ID > 0 {
		_, err := s.db.Exec(
			`UPDATE saved_searches SET name=?, group_name=?, pattern=?, replacement=?, is_regex=?, case_sensitive=?, dot_all=?, sort_order=?, notes=? WHERE id=?`,
			r.Name, r.GroupName, r.Pattern, r.Replacement, boolToInt(r.IsRegex), boolToInt(r.CaseSensitive), boolToInt(r.DotAll), r.SortOrder, r.Notes, r.ID,
		)
		return r, err
	}
	r.CreatedAt = now
	res, err := s.db.Exec(
		`INSERT INTO saved_searches (name, group_name, pattern, replacement, is_regex, case_sensitive, dot_all, sort_order, notes, created_at)
		 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
		r.Name, r.GroupName, r.Pattern, r.Replacement, boolToInt(r.IsRegex), boolToInt(r.CaseSensitive), boolToInt(r.DotAll), r.SortOrder, r.Notes, now,
	)
	if err != nil {
		return r, err
	}
	r.ID, _ = res.LastInsertId()
	return r, nil
}

func (s *Store) DeleteSavedSearch(id int64) error {
	_, err := s.db.Exec(`DELETE FROM saved_searches WHERE id=?`, id)
	return err
}

func (s *Store) ListStudioClips() ([]StudioClip, error) {
	rows, err := s.db.Query(`SELECT id, name, group_name, template, shortcut, sort_order, created_at
		FROM studio_clips ORDER BY group_name ASC, sort_order ASC, id ASC`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := make([]StudioClip, 0, 20)
	for rows.Next() {
		var c StudioClip
		if err := rows.Scan(&c.ID, &c.Name, &c.GroupName, &c.Template, &c.Shortcut, &c.SortOrder, &c.CreatedAt); err != nil {
			continue
		}
		out = append(out, c)
	}
	return out, nil
}

func (s *Store) SaveStudioClip(c StudioClip) (StudioClip, error) {
	c.Name = strings.TrimSpace(c.Name)
	if c.Name == "" {
		c.Name = "Untitled Clip"
	}
	c.GroupName = strings.TrimSpace(c.GroupName)
	if c.GroupName == "" {
		c.GroupName = "XHTML"
	}
	now := time.Now().UTC().Format(time.RFC3339)
	if c.ID > 0 {
		_, err := s.db.Exec(
			`UPDATE studio_clips SET name=?, group_name=?, template=?, shortcut=?, sort_order=? WHERE id=?`,
			c.Name, c.GroupName, c.Template, c.Shortcut, c.SortOrder, c.ID,
		)
		return c, err
	}
	c.CreatedAt = now
	res, err := s.db.Exec(
		`INSERT INTO studio_clips (name, group_name, template, shortcut, sort_order, created_at)
		 VALUES (?, ?, ?, ?, ?, ?)`,
		c.Name, c.GroupName, c.Template, c.Shortcut, c.SortOrder, now,
	)
	if err != nil {
		return c, err
	}
	c.ID, _ = res.LastInsertId()
	return c, nil
}

func (s *Store) DeleteStudioClip(id int64) error {
	_, err := s.db.Exec(`DELETE FROM studio_clips WHERE id=?`, id)
	return err
}
