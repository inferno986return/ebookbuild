package db

import (
	"fmt"
	"sync"
)

// LanguagePangram stores an authentic per-language typographic pangram in SQLite (`language_pangrams`).
type LanguagePangram struct {
	Code       string `json:"code"`
	Name       string `json:"name"`
	NativeName string `json:"nativeName"`
	Script     string `json:"script"`
	Pangram    string `json:"pangram"`
	Notes      string `json:"notes"`
}

const langPangramsVersion = "pangrams-v1"

var (
	pangramMu       sync.Mutex
	pangramReadyDBs sync.Map
)

var seedLanguagePangrams = []LanguagePangram{
	{Code: "en", Name: "English", NativeName: "English", Script: "Latin", Pangram: "The quick brown fox jumps over the lazy dog; Sphinx of black quartz, judge my vow! “5′7″”", Notes: "Standard 26-letter English pangrams + primes"},
	{Code: "eo", Name: "Esperanto", NativeName: "Esperanto", Script: "Latin", Pangram: "Laŭ Ludoviko Zamenhof bongustas freŝa ĉeĥa manĝaĵo kun spicoj.", Notes: "Classic Esperanto pangram testing all 28 letters including ĉ, ĝ, ĥ, ĵ, ŝ, ŭ"},
	{Code: "fr", Name: "French", NativeName: "Français", Script: "Latin", Pangram: "Voix ambiguë d’un cœur qui, au zéphyr, préfère les jattes de kiwis.", Notes: "Tests French ligatures œ/æ, cedilla, diaeresis, and all accents"},
	{Code: "de", Name: "German", NativeName: "Deutsch", Script: "Latin", Pangram: "Victor jagt zwölf Boxkämpfer quer über den großen Sylter Deich.", Notes: "Classic German pangram with ä, ö, ü, ß"},
	{Code: "es", Name: "Spanish", NativeName: "Español", Script: "Latin", Pangram: "Benjamín pidió una bebida de kiwi y fresa; Noé, sin vergüenza, la más exquisita champaña del menú.", Notes: "Tests Spanish ñ, ü, acute vowels, and punctuation"},
	{Code: "it", Name: "Italian", NativeName: "Italiano", Script: "Latin", Pangram: "Pranzo d’acqua fa volti sghembi — qualche vago ione tipo zolfo, più caffè e tè.", Notes: "Tests Italian grave/acute accents and full alphabet"},
	{Code: "pt", Name: "Portuguese", NativeName: "Português", Script: "Latin", Pangram: "Luís argüia à Júlia que «brações, fé, chá, óxido, pôr, zângão» eram palavras do português.", Notes: "Tests ã, õ, ç, â, ê, ô, à, á, é, í, ó, ú"},
	{Code: "pl", Name: "Polish", NativeName: "Polski", Script: "Latin", Pangram: "Pchnąć w tę łódź jeża lub ośm skrzyń fig.", Notes: "Famous Polish 32-letter pangram with ą, ć, ę, ł, ń, ó, ś, ź, ż"},
	{Code: "cs", Name: "Czech", NativeName: "Čeština", Script: "Latin", Pangram: "Příliš žluťoučký kůň úpěl ďábelské ódy.", Notes: "Standard Czech diacritic pangram"},
	{Code: "sk", Name: "Slovak", NativeName: "Slovenčina", Script: "Latin", Pangram: "Kŕdeľ šťastných ďatľov učí pri ústí Váhu mĺkveho koňa obhrýzať kôru a žrať čerstvé mäso.", Notes: "Classic Slovak pangram covering ĺ, ŕ, ľ, ô, ä, ď, ť"},
	{Code: "hu", Name: "Hungarian", NativeName: "Magyar", Script: "Latin", Pangram: "Árvíztűrő tükörfúrógép — Egy hűtlen vejét fülöncsípő, dühös mexikói úr Wesselényinél mázol Quitóban.", Notes: "Standard Hungarian double-acute ő/ű pangram"},
	{Code: "ro", Name: "Romanian", NativeName: "Română", Script: "Latin", Pangram: "Muzicologă în bej vând whisky și tequila, preț fix — ă, â, î, ș, ț.", Notes: "Tests Romanian comma-below ș/ț and breve ă"},
	{Code: "tr", Name: "Turkish", NativeName: "Türkçe", Script: "Latin", Pangram: "Pijamalı hasta yağız şoföre çabucak güvendi.", Notes: "Classic Turkish pangram with dotless ı, dotted İ, ğ, ş, ç, ö, ü"},
	{Code: "sv", Name: "Swedish", NativeName: "Svenska", Script: "Latin", Pangram: "Flygande bäckasiner söka hwila på mjuka tuvor — yxskaftbud, ge vår wc-zonmö iq-hjälp.", Notes: "Classic Swedish pangrams with å, ä, ö"},
	{Code: "nb", Name: "Norwegian (Bokmål)", NativeName: "Norsk bokmål", Script: "Latin", Pangram: "Vår sære Zulu fra badeøya spilte jo whist og quickstep i min taxi.", Notes: "Standard Norwegian Bokmål 29-letter pangram (æ, ø, å)"},
	{Code: "nn", Name: "Norwegian (Nynorsk)", NativeName: "Norsk nynorsk", Script: "Latin", Pangram: "Høyr kor våren vaknar — vår sære Zulu frå badeøya spelte jo whist og quickstep i min taxi.", Notes: "Norwegian Nynorsk pangram (æ, ø, å)"},
	{Code: "da", Name: "Danish", NativeName: "Dansk", Script: "Latin", Pangram: "Quizdeltagerne spiste jordbær med fløde, mens cirkusklovnen Walther spillede på xylofon.", Notes: "Standard Danish pangram (æ, ø, å)"},
	{Code: "fi", Name: "Finnish", NativeName: "Suomi", Script: "Latin", Pangram: "Törkylempijävongahdus — Albert osti fagotin ja töräytti puhkuvan melodian.", Notes: "Finnish pangram testing ä, ö"},
	{Code: "nl", Name: "Dutch", NativeName: "Nederlands", Script: "Latin", Pangram: "Pa’s wijze lynx bezag vroom het fikse aquaduct — één geïnteresseerde café-eigenaar.", Notes: "Standard Dutch pangram"},
	{Code: "ca", Name: "Catalan", NativeName: "Català", Script: "Latin", Pangram: "Jove xef, porti whisky amb quinze glaçons d’hidrogen, coi! Col·legi i força.", Notes: "Catalan pangram with punt volat l·l and ç"},
	{Code: "mt", Name: "Maltese", NativeName: "Malti", Script: "Latin", Pangram: "Kien hemm għasfur żgħir ġo ċirku ħdejn il-baħar — x’ħolma sabiħa f’ħajjet il-ktieb Malti!", Notes: "Maltese pangram testing ċ, ġ, ħ, ż and grave vowels"},
	{Code: "is", Name: "Icelandic", NativeName: "Íslenska", Script: "Latin", Pangram: "Kæmi ný öxi hér ykist þjófum nú bæði víl og ádrepa.", Notes: "Classic Icelandic pangram (ð, þ, æ, ö, acute vowels)"},
	{Code: "cy", Name: "Welsh", NativeName: "Cymraeg", Script: "Latin", Pangram: "Parciais fy jac codi baw hud llawn dŵr ger tŷ Mabon.", Notes: "Standard Welsh pangram testing ŵ, ŷ and circumflex vowels"},
	{Code: "br", Name: "Breton", NativeName: "Brezhoneg", Script: "Latin", Pangram: "Yec’hed mat! Pegen brav eo gwelet Breizh, ur vro gozh gant he c’hoadoù hag he morioù.", Notes: "Breton pangram testing c’h, ñ, ù, ê"},
	{Code: "kw", Name: "Cornish", NativeName: "Kernewek", Script: "Latin", Pangram: "Dydh da! Kernow bys vykken — an lowarn gell uskys a lam dres an ki diek.", Notes: "Cornish specimen pangram"},
	{Code: "ga", Name: "Irish", NativeName: "Gaeilge", Script: "Latin", Pangram: "D’fhuascail Íosa Úrmhac na hÓighe Beannaithe pór Éava agus Ádhaimh.", Notes: "Classic Irish fada pangram (á, é, í, ó, ú)"},
	{Code: "gd", Name: "Scottish Gaelic", NativeName: "Gàidhlig", Script: "Latin", Pangram: "Mus d’fhàg Cèitidh an t-eilean bòidheach, rinn i òran ùr mu shràidean Ghlaschu.", Notes: "Scottish Gaelic grave-accent pangram (à, è, ì, ò, ù)"},
	{Code: "gv", Name: "Manx", NativeName: "Gaelg", Script: "Latin", Pangram: "Moghrey mie! Va’n shynnagh lheeah-jiarg tappee lheim harrish y voddey litcheragh ayns Mannin.", Notes: "Manx Gaelic specimen"},
	{Code: "hr", Name: "Croatian & Slovenian", NativeName: "Hrvatski / Slovenščina", Script: "Latin", Pangram: "Gojazni đačić s biciklom drži hmelj i finu vatu u džepu nošnje.", Notes: "Tests č, ć, đ, š, ž"},
	{Code: "lt", Name: "Lithuanian", NativeName: "Lietuvių", Script: "Latin", Pangram: "Įlinkdama fechtuotojo špaga sublykčiojusi pragręžė apvalų arbūzą.", Notes: "Standard Lithuanian pangram"},
	{Code: "lv", Name: "Latvian", NativeName: "Latviešu", Script: "Latin", Pangram: "Muļķa hipiji mēģina brīvi nogaršot celofāna žņaudzējčūsku.", Notes: "Standard Latvian pangram"},
	{Code: "et", Name: "Estonian", NativeName: "Eesti", Script: "Latin", Pangram: "Põdur Zagrebi tšellomängija-följetonist Ciqo külmetas kehvas garaažis.", Notes: "Standard Estonian pangram (õ, ä, ö, ü, š, ž)"},
	{Code: "vi", Name: "Vietnamese", NativeName: "Tiếng Việt", Script: "Latin", Pangram: "Do bạch kim rất quý nên sẽ dùng để lắp vô xương — Tiếng Việt giàu thanh điệu.", Notes: "Vietnamese tone & stacked diacritic test"},
	{Code: "el", Name: "Greek (Monotonic)", NativeName: "Ελληνικά", Script: "Greek", Pangram: "Ξεσκεπάζω την ψυχοφθόρα βδελυγμία — Ταχίστη αλώπηξ βαφής ψημένη γη, δρασκελίζει υπέρ νωθρού κυνός.", Notes: "Standard modern Greek pangram"},
	{Code: "grc", Name: "Greek (Polytonic / Koine)", NativeName: "Ἑλληνική (Κοινή)", Script: "Greek", Pangram: "Ἐν ἀρχῇ ἦν ὁ λόγος, καὶ ὁ λόγος ἦν πρὸς τὸν θεόν — Ἄλφα καὶ Ὦ, ψυχή, ὕδωρ, φῶς.", Notes: "Polytonic Koine Greek breathings, circumflex, iota subscript"},
	{Code: "ru", Name: "Russian", NativeName: "Русский", Script: "Cyrillic", Pangram: "Съешь же ещё этих мягких французских булок, да выпей чаю.", Notes: "Standard Russian 33-letter pangram"},
	{Code: "cu", Name: "Cyrillic (Pre-1918)", NativeName: "Дореформенная / ЦСЛ", Script: "Cyrillic", Pangram: "Вѣра, надежда, любовь и мудрость — дореволюціонная орѳографія съ ѣ, і, ѳ и ѵ.", Notes: "Pre-1918 Russian yat ѣ, decimal i і, fita ѳ, izhitsa ѵ"},
	{Code: "uk", Name: "Ukrainian", NativeName: "Українська", Script: "Cyrillic", Pangram: "Чуєш їх, доцю, га? Кумедна ж ти, прощайся без ґольфів!", Notes: "Standard Ukrainian pangram (ґ, є, і, ї)"},
	{Code: "sr", Name: "Serbian (Cyrillic)", NativeName: "Српски", Script: "Cyrillic", Pangram: "Љубазни фењерџија чађавог лица хоће да ми покаже штос.", Notes: "Standard Serbian Cyrillic pangram"},
	{Code: "he", Name: "Hebrew", NativeName: "עברית", Script: "Hebrew", Pangram: "דג סקרן שט בים מאוכזב ולפתע מצא חברה — שָׁלוֹם עֲלֵיכֶם.", Notes: "Standard Hebrew pangram with final forms & niqqud"},
	{Code: "ar", Name: "Arabic", NativeName: "العربية", Script: "Arabic", Pangram: "نص حكيم له سر قاطع وذو شأن عظيم مكتوب على ثوب أخضر ومغلف بجلد أزرق.", Notes: "Standard Arabic pangram"},
	{Code: "ja", Name: "Japanese (Kana)", NativeName: "日本語 (かな)", Script: "CJK", Pangram: "いろはにほへと ちりぬるを わかよたれそ つねならむ うゐのおくやま けふこえて。", Notes: "Classic Iroha-uta Japanese kana pangram"},
	{Code: "ko", Name: "Korean (Hangul)", NativeName: "한국어 (한글)", Script: "CJK", Pangram: "키스의 고유조건은 입술끼리 만나야 하고 특별한 기술은 필요치 않다.", Notes: "Standard Korean Hangul pangram"},
	{Code: "zh", Name: "Chinese (Hanzi)", NativeName: "中文 (漢字)", Script: "CJK", Pangram: "天地玄黃，宇宙洪荒。日月盈昃，辰宿列張。", Notes: "Thousand Character Classic (Qianziwen)"},
}

func (s *Store) ensureLanguagePangramsSeeded() error {
	if s == nil || s.db == nil {
		return fmt.Errorf("database not open")
	}
	if _, ok := pangramReadyDBs.Load(s); ok {
		return nil
	}
	pangramMu.Lock()
	defer pangramMu.Unlock()
	if _, ok := pangramReadyDBs.Load(s); ok {
		return nil
	}
	var ver string
	_ = s.db.QueryRow(`SELECT value FROM settings WHERE key = 'lang_pangrams_version'`).Scan(&ver)
	if ver == langPangramsVersion {
		var cnt int
		if err := s.db.QueryRow(`SELECT COUNT(*) FROM language_pangrams`).Scan(&cnt); err == nil && cnt >= 30 {
			pangramReadyDBs.Store(s, true)
			return nil
		}
	}
	const ddl = `
DROP TABLE IF EXISTS language_pangrams;
CREATE TABLE language_pangrams (
	code TEXT PRIMARY KEY,
	name TEXT NOT NULL,
	native_name TEXT NOT NULL DEFAULT '',
	script TEXT NOT NULL DEFAULT 'Latin',
	pangram TEXT NOT NULL,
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
	stmt, err := tx.Prepare(`INSERT OR REPLACE INTO language_pangrams (code, name, native_name, script, pangram, notes) VALUES (?, ?, ?, ?, ?, ?)`)
	if err != nil {
		return err
	}
	defer stmt.Close()
	for _, p := range seedLanguagePangrams {
		_, _ = stmt.Exec(p.Code, p.Name, p.NativeName, p.Script, p.Pangram, p.Notes)
	}
	_, _ = tx.Exec(`INSERT INTO settings (key, value) VALUES ('lang_pangrams_version', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value`, langPangramsVersion)
	if err := tx.Commit(); err != nil {
		return err
	}
	pangramReadyDBs.Store(s, true)
	return nil
}

// ListLanguagePangrams returns all seeded language pangrams from SQLite.
func (s *Store) ListLanguagePangrams() ([]LanguagePangram, error) {
	if err := s.ensureLanguagePangramsSeeded(); err != nil {
		return nil, err
	}
	rows, err := s.db.Query(`SELECT code, name, native_name, script, pangram, notes FROM language_pangrams ORDER BY script ASC, name ASC`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := make([]LanguagePangram, 0, len(seedLanguagePangrams))
	for rows.Next() {
		var p LanguagePangram
		if err := rows.Scan(&p.Code, &p.Name, &p.NativeName, &p.Script, &p.Pangram, &p.Notes); err != nil {
			continue
		}
		out = append(out, p)
	}
	return out, nil
}
