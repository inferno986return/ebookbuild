package db

import (
	"bufio"
	"bytes"
	"compress/gzip"
	_ "embed"
	"fmt"
	"regexp"
	"strconv"
	"strings"
	"sync"
)

//go:embed web_bible.tsv.gz
var webBibleGzip []byte

// WEBVerse represents a single verse from the Public Domain World English Bible (WEB).
type WEBVerse struct {
	BookNum   int    `json:"bookNum"`
	Book      string `json:"book"`
	Testament string `json:"testament"` // OT | NT | DC
	Chapter   int    `json:"chapter"`
	Verse     int    `json:"verse"`
	Text      string `json:"text"`
	Ref       string `json:"ref"`
}

// WEBBookInfo describes a book in the embedded World English Bible.
type WEBBookInfo struct {
	BookNum      int    `json:"bookNum"`
	Book         string `json:"book"`
	Testament    string `json:"testament"`
	ChapterCount int    `json:"chapterCount"`
	VerseCount   int    `json:"verseCount"`
}

// WEBPassage holds the resolved result of a Scripture citation lookup (e.g. "Judges 5:25" or "John 3:5–8").
type WEBPassage struct {
	Query       string     `json:"query"`
	Canonical   string     `json:"canonical"`
	Book        string     `json:"book"`
	Testament   string     `json:"testament"`
	Chapter     int        `json:"chapter"`
	StartVerse  int        `json:"startVerse"`
	EndVerse    int        `json:"endVerse"`
	Valid       bool       `json:"valid"`
	MaxChapter  int        `json:"maxChapter"`
	MaxVerse    int        `json:"maxVerse"`
	ErrorMsg    string     `json:"errorMsg,omitempty"`
	Combined    string     `json:"combined"`
	Verses      []WEBVerse `json:"verses"`
}

var webSeedMu sync.Mutex

func (s *Store) ensureWEBBibleSeeded() error {
	if s == nil || s.db == nil {
		return fmt.Errorf("database not open")
	}
	webSeedMu.Lock()
	defer webSeedMu.Unlock()

	const schema = `
CREATE TABLE IF NOT EXISTS web_bible (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	book_num INTEGER NOT NULL,
	book TEXT NOT NULL,
	testament TEXT NOT NULL DEFAULT 'OT',
	chapter INTEGER NOT NULL,
	verse INTEGER NOT NULL,
	text TEXT NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_web_bcv ON web_bible(book_num, chapter, verse);
CREATE INDEX IF NOT EXISTS idx_web_book_ch ON web_bible(LOWER(book), chapter);
`
	if _, err := s.db.Exec(schema); err != nil {
		return err
	}

	var cnt int
	if err := s.db.QueryRow(`SELECT COUNT(*) FROM web_bible`).Scan(&cnt); err == nil && cnt >= 30000 {
		return nil
	}

	gz, err := gzip.NewReader(bytes.NewReader(webBibleGzip))
	if err != nil {
		return fmt.Errorf("open embedded WEB bible gzip: %w", err)
	}
	defer gz.Close()

	tx, err := s.db.Begin()
	if err != nil {
		return err
	}
	defer func() { _ = tx.Rollback() }()

	stmt, err := tx.Prepare(`INSERT OR IGNORE INTO web_bible (book_num, book, testament, chapter, verse, text) VALUES (?, ?, ?, ?, ?, ?)`)
	if err != nil {
		return err
	}
	defer stmt.Close()

	sc := bufio.NewScanner(gz)
	sc.Buffer(make([]byte, 64*1024), 1024*1024)
	for sc.Scan() {
		parts := strings.Split(sc.Text(), "\t")
		if len(parts) < 6 {
			continue
		}
		bnum, _ := strconv.Atoi(parts[0])
		ch, _ := strconv.Atoi(parts[3])
		vs, _ := strconv.Atoi(parts[4])
		if bnum <= 0 || ch <= 0 || vs <= 0 {
			continue
		}
		_, _ = stmt.Exec(bnum, parts[1], parts[2], ch, vs, parts[5])
	}
	if err := sc.Err(); err != nil {
		return err
	}
	return tx.Commit()
}

// Book alias normalization table supporting standard academic, KJV, SBL, and Victorian abbreviations.
var webBookAliases = map[string]string{
	"gen": "Genesis", "ge": "Genesis", "gn": "Genesis", "genesis": "Genesis",
	"ex": "Exodus", "exo": "Exodus", "exod": "Exodus", "exodus": "Exodus",
	"lev": "Leviticus", "le": "Leviticus", "lv": "Leviticus", "leviticus": "Leviticus",
	"num": "Numbers", "nu": "Numbers", "nm": "Numbers", "nb": "Numbers", "numbers": "Numbers",
	"deut": "Deuteronomy", "deu": "Deuteronomy", "dt": "Deuteronomy", "deuteronomy": "Deuteronomy",
	"josh": "Joshua", "jos": "Joshua", "jsh": "Joshua", "joshua": "Joshua",
	"judg": "Judges", "jdg": "Judges", "jg": "Judges", "judges": "Judges",
	"ruth": "Ruth", "ru": "Ruth", "rut": "Ruth",
	"1 sam": "1 Samuel", "1sam": "1 Samuel", "1 sa": "1 Samuel", "1sa": "1 Samuel", "1 samuel": "1 Samuel", "i sam": "1 Samuel", "i samuel": "1 Samuel",
	"2 sam": "2 Samuel", "2sam": "2 Samuel", "2 sa": "2 Samuel", "2sa": "2 Samuel", "2 samuel": "2 Samuel", "ii sam": "2 Samuel", "ii samuel": "2 Samuel",
	"1 kings": "1 Kings", "1kings": "1 Kings", "1 kgs": "1 Kings", "1kgs": "1 Kings", "1 ki": "1 Kings", "1ki": "1 Kings", "i kings": "1 Kings", "i kgs": "1 Kings",
	"2 kings": "2 Kings", "2kings": "2 Kings", "2 kgs": "2 Kings", "2kgs": "2 Kings", "2 ki": "2 Kings", "2ki": "2 Kings", "ii kings": "2 Kings", "ii kgs": "2 Kings",
	"1 chr": "1 Chronicles", "1chr": "1 Chronicles", "1 chron": "1 Chronicles", "1 chronicles": "1 Chronicles", "i chronicles": "1 Chronicles",
	"2 chr": "2 Chronicles", "2chr": "2 Chronicles", "2 chron": "2 Chronicles", "2 chronicles": "2 Chronicles", "ii chronicles": "2 Chronicles",
	"ezra": "Ezra", "ezr": "Ezra",
	"neh": "Nehemiah", "ne": "Nehemiah", "nehemiah": "Nehemiah",
	"esth": "Esther", "est": "Esther", "esther": "Esther",
	"job": "Job", "jb": "Job",
	"ps": "Psalms", "psa": "Psalms", "psalm": "Psalms", "psalms": "Psalms", "pss": "Psalms",
	"prov": "Proverbs", "pro": "Proverbs", "pr": "Proverbs", "proverbs": "Proverbs",
	"eccl": "Ecclesiastes", "ecc": "Ecclesiastes", "eccles": "Ecclesiastes", "qoh": "Ecclesiastes", "ecclesiastes": "Ecclesiastes",
	"song": "Song of Solomon", "song of solomon": "Song of Solomon", "song of songs": "Song of Solomon", "sos": "Song of Solomon", "sng": "Song of Solomon", "cant": "Song of Solomon",
	"isa": "Isaiah", "is": "Isaiah", "isaiah": "Isaiah",
	"jer": "Jeremiah", "je": "Jeremiah", "jr": "Jeremiah", "jeremiah": "Jeremiah",
	"lam": "Lamentations", "la": "Lamentations", "lamentations": "Lamentations",
	"ezek": "Ezekiel", "eze": "Ezekiel", "ezk": "Ezekiel", "ezekiel": "Ezekiel",
	"dan": "Daniel", "da": "Daniel", "dn": "Daniel", "daniel": "Daniel",
	"hos": "Hosea", "ho": "Hosea", "hosea": "Hosea",
	"joel": "Joel", "joe": "Joel", "jl": "Joel",
	"amos": "Amos", "am": "Amos", "amo": "Amos",
	"obad": "Obadiah", "ob": "Obadiah", "oba": "Obadiah", "obadiah": "Obadiah",
	"jonah": "Jonah", "jon": "Jonah", "jnh": "Jonah",
	"mic": "Micah", "mi": "Micah", "micah": "Micah",
	"nah": "Nahum", "na": "Nahum", "nam": "Nahum", "nahum": "Nahum",
	"hab": "Habakkuk", "hb": "Habakkuk", "habakkuk": "Habakkuk",
	"zeph": "Zephaniah", "zep": "Zephaniah", "zp": "Zephaniah", "zephaniah": "Zephaniah",
	"hag": "Haggai", "hg": "Haggai", "haggai": "Haggai",
	"zech": "Zechariah", "zec": "Zechariah", "zc": "Zechariah", "zechariah": "Zechariah",
	"mal": "Malachi", "ml": "Malachi", "malachi": "Malachi",
	"matt": "Matthew", "mat": "Matthew", "mt": "Matthew", "matthew": "Matthew",
	"mark": "Mark", "mar": "Mark", "mk": "Mark", "mrk": "Mark",
	"luke": "Luke", "luk": "Luke", "lk": "Luke",
	"john": "John", "joh": "John", "jn": "John", "jhn": "John",
	"acts": "Acts", "act": "Acts", "ac": "Acts",
	"rom": "Romans", "ro": "Romans", "rm": "Romans", "romans": "Romans",
	"1 cor": "1 Corinthians", "1cor": "1 Corinthians", "1 co": "1 Corinthians", "1 corinthians": "1 Corinthians", "i cor": "1 Corinthians", "i corinthians": "1 Corinthians",
	"2 cor": "2 Corinthians", "2cor": "2 Corinthians", "2 co": "2 Corinthians", "2 corinthians": "2 Corinthians", "ii cor": "2 Corinthians", "ii corinthians": "2 Corinthians",
	"gal": "Galatians", "ga": "Galatians", "galatians": "Galatians",
	"eph": "Ephesians", "ephes": "Ephesians", "ephesians": "Ephesians",
	"phil": "Philippians", "php": "Philippians", "phi": "Philippians", "philippians": "Philippians",
	"col": "Colossians", "colossians": "Colossians",
	"1 thess": "1 Thessalonians", "1thess": "1 Thessalonians", "1 th": "1 Thessalonians", "1 thessalonians": "1 Thessalonians", "i thess": "1 Thessalonians",
	"2 thess": "2 Thessalonians", "2thess": "2 Thessalonians", "2 th": "2 Thessalonians", "2 thessalonians": "2 Thessalonians", "ii thess": "2 Thessalonians",
	"1 tim": "1 Timothy", "1tim": "1 Timothy", "1 ti": "1 Timothy", "1 timothy": "1 Timothy", "i tim": "1 Timothy",
	"2 tim": "2 Timothy", "2tim": "2 Timothy", "2 ti": "2 Timothy", "2 timothy": "2 Timothy", "ii tim": "2 Timothy",
	"titus": "Titus", "tit": "Titus",
	"phlm": "Philemon", "phm": "Philemon", "philem": "Philemon", "philemon": "Philemon",
	"heb": "Hebrews", "hebrews": "Hebrews",
	"jas": "James", "jam": "James", "jm": "James", "james": "James",
	"1 pet": "1 Peter", "1pet": "1 Peter", "1 pe": "1 Peter", "1 peter": "1 Peter", "i pet": "1 Peter",
	"2 pet": "2 Peter", "2pet": "2 Peter", "2 pe": "2 Peter", "2 peter": "2 Peter", "ii pet": "2 Peter",
	"1 john": "1 John", "1john": "1 John", "1 jn": "1 John", "1jn": "1 John", "1 jo": "1 John", "i john": "1 John",
	"2 john": "2 John", "2john": "2 John", "2 jn": "2 John", "2jn": "2 John", "2 jo": "2 John", "ii john": "2 John",
	"3 john": "3 John", "3john": "3 John", "3 jn": "3 John", "3jn": "3 John", "3 jo": "3 John", "iii john": "3 John",
	"jude": "Jude", "jud": "Jude",
	"rev": "Revelation", "re": "Revelation", "apoc": "Revelation", "revelation": "Revelation", "revelations": "Revelation",
	// Deuterocanon / Apocrypha
	"tobit": "Tobit", "tob": "Tobit",
	"judith": "Judith", "jdt": "Judith",
	"wisdom": "Wisdom of Solomon", "wis": "Wisdom of Solomon", "wisdom of solomon": "Wisdom of Solomon",
	"sirach": "Sirach", "sir": "Sirach", "ecclesiasticus": "Sirach",
	"baruch": "Baruch", "bar": "Baruch",
	"1 macc": "1 Maccabees", "1macc": "1 Maccabees", "1 maccabees": "1 Maccabees",
	"2 macc": "2 Maccabees", "2macc": "2 Maccabees", "2 maccabees": "2 Maccabees",
}

// NormalizeBibleBook maps full or abbreviated Bible book names to their canonical WEB title.
func NormalizeBibleBook(raw string) (string, bool) {
	cleaned := strings.ToLower(strings.TrimSpace(raw))
	cleaned = strings.ReplaceAll(cleaned, ".", "")
	cleaned = strings.Join(strings.Fields(cleaned), " ")
	b, ok := webBookAliases[cleaned]
	return b, ok
}

var reParseScripture = regexp.MustCompile(`^\s*([1-3I]{1,3}\s+)?([A-Za-z][A-Za-z.\s]{1,22}?)\.?\s+(\d{1,3})\s*[:.]\s*(\d{1,3})(?:\s*[-–—]\s*(\d{1,3}))?\s*$`)

// ParseScriptureRef parses a reference like "Judges 5:25", "1 Kings 4:22", or "John 3:5–8".
func ParseScriptureRef(raw string) (book string, chapter, startVerse, endVerse int, ok bool) {
	m := reParseScripture.FindStringSubmatch(strings.TrimSpace(raw))
	if len(m) < 5 {
		return "", 0, 0, 0, false
	}
	bookRaw := strings.TrimSpace(m[1] + m[2])
	book, found := NormalizeBibleBook(bookRaw)
	if !found {
		return "", 0, 0, 0, false
	}
	ch, _ := strconv.Atoi(m[3])
	sv, _ := strconv.Atoi(m[4])
	ev := sv
	if m[5] != "" {
		if n, err := strconv.Atoi(m[5]); err == nil && n >= sv {
			ev = n
		}
	}
	if ch <= 0 || sv <= 0 {
		return "", 0, 0, 0, false
	}
	return book, ch, sv, ev, true
}

// LookupWEBPassage resolves a Scripture reference against the offline SQLite World English Bible (WEB).
func (s *Store) LookupWEBPassage(ref string) (*WEBPassage, error) {
	if err := s.ensureWEBBibleSeeded(); err != nil {
		return nil, err
	}
	book, ch, sv, ev, ok := ParseScriptureRef(ref)
	if !ok {
		return &WEBPassage{Query: ref, Valid: false, ErrorMsg: "Unrecognized Scripture citation format"}, nil
	}
	if ev-sv > 30 {
		ev = sv + 30
	}

	p := &WEBPassage{
		Query:      ref,
		Book:       book,
		Chapter:    ch,
		StartVerse: sv,
		EndVerse:   ev,
		Canonical:  fmt.Sprintf("%s %d:%d", book, ch, sv),
	}
	if ev > sv {
		p.Canonical = fmt.Sprintf("%s %d:%d–%d", book, ch, sv, ev)
	}

	_ = s.db.QueryRow(`SELECT COALESCE(MAX(chapter), 0), COALESCE(MIN(testament), 'OT') FROM web_bible WHERE book = ?`, book).Scan(&p.MaxChapter, &p.Testament)
	_ = s.db.QueryRow(`SELECT COALESCE(MAX(verse), 0) FROM web_bible WHERE book = ? AND chapter = ?`, book, ch).Scan(&p.MaxVerse)

	if p.MaxChapter == 0 || ch > p.MaxChapter {
		p.Valid = false
		p.ErrorMsg = fmt.Sprintf("%s only has %d chapter(s)", book, p.MaxChapter)
		return p, nil
	}
	if p.MaxVerse == 0 || sv > p.MaxVerse || ev > p.MaxVerse {
		p.Valid = false
		p.ErrorMsg = fmt.Sprintf("%s %d only has %d verse(s)", book, ch, p.MaxVerse)
		return p, nil
	}

	rows, err := s.db.Query(`
		SELECT book_num, book, testament, chapter, verse, text
		FROM web_bible
		WHERE book = ? AND chapter = ? AND verse >= ? AND verse <= ?
		ORDER BY verse ASC`, book, ch, sv, ev)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var parts []string
	for rows.Next() {
		var v WEBVerse
		if rows.Scan(&v.BookNum, &v.Book, &v.Testament, &v.Chapter, &v.Verse, &v.Text) == nil {
			v.Ref = fmt.Sprintf("%s %d:%d", v.Book, v.Chapter, v.Verse)
			p.Verses = append(p.Verses, v)
			if ev > sv {
				parts = append(parts, fmt.Sprintf("[%d] %s", v.Verse, v.Text))
			} else {
				parts = append(parts, v.Text)
			}
		}
	}
	p.Combined = strings.Join(parts, " ")
	p.Valid = len(p.Verses) > 0
	return p, nil
}

// ListWEBBooks returns all books in the embedded World English Bible (OT, NT, DC).
func (s *Store) ListWEBBooks() ([]WEBBookInfo, error) {
	if err := s.ensureWEBBibleSeeded(); err != nil {
		return nil, err
	}
	rows, err := s.db.Query(`
		SELECT book_num, book, testament, MAX(chapter), COUNT(*)
		FROM web_bible
		GROUP BY book_num, book, testament
		ORDER BY book_num ASC`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := make([]WEBBookInfo, 0, 73)
	for rows.Next() {
		var b WEBBookInfo
		if rows.Scan(&b.BookNum, &b.Book, &b.Testament, &b.ChapterCount, &b.VerseCount) == nil {
			out = append(out, b)
		}
	}
	return out, rows.Err()
}

// GetWEBChapter returns all verses for a given WEB book and chapter.
func (s *Store) GetWEBChapter(book string, chapter int) ([]WEBVerse, error) {
	if err := s.ensureWEBBibleSeeded(); err != nil {
		return nil, err
	}
	if canon, ok := NormalizeBibleBook(book); ok {
		book = canon
	}
	rows, err := s.db.Query(`
		SELECT book_num, book, testament, chapter, verse, text
		FROM web_bible
		WHERE book = ? AND chapter = ?
		ORDER BY verse ASC`, book, chapter)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := make([]WEBVerse, 0, 40)
	for rows.Next() {
		var v WEBVerse
		if rows.Scan(&v.BookNum, &v.Book, &v.Testament, &v.Chapter, &v.Verse, &v.Text) == nil {
			v.Ref = fmt.Sprintf("%s %d:%d", v.Book, v.Chapter, v.Verse)
			out = append(out, v)
		}
	}
	return out, rows.Err()
}

// SearchWEBBible searches the offline SQLite World English Bible by citation OR full-text phrase/idiom.
func (s *Store) SearchWEBBible(query, testament string, limit int) ([]WEBVerse, error) {
	if err := s.ensureWEBBibleSeeded(); err != nil {
		return nil, err
	}
	q := strings.TrimSpace(query)
	if limit <= 0 || limit > 200 {
		limit = 80
	}
	// If query is itself a citation (e.g. "Judges 5:25" or "John 3:5-8"), return those exact verses!
	if p, err := s.LookupWEBPassage(q); err == nil && p != nil && p.Valid {
		return p.Verses, nil
	}

	where := "1=1"
	args := []any{}
	t := strings.ToUpper(strings.TrimSpace(testament))
	if t == "OT" || t == "NT" || t == "DC" {
		where += " AND testament = ?"
		args = append(args, t)
	}
	if q != "" {
		where += " AND (LOWER(text) LIKE ? OR LOWER(book) LIKE ?)"
		like := "%" + strings.ToLower(q) + "%"
		args = append(args, like, like)
	}
	args = append(args, limit)
	rows, err := s.db.Query(`
		SELECT book_num, book, testament, chapter, verse, text
		FROM web_bible
		WHERE `+where+`
		ORDER BY book_num ASC, chapter ASC, verse ASC
		LIMIT ?`, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := make([]WEBVerse, 0, 32)
	for rows.Next() {
		var v WEBVerse
		if rows.Scan(&v.BookNum, &v.Book, &v.Testament, &v.Chapter, &v.Verse, &v.Text) == nil {
			v.Ref = fmt.Sprintf("%s %d:%d", v.Book, v.Chapter, v.Verse)
			out = append(out, v)
		}
	}
	return out, rows.Err()
}
