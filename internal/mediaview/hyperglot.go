package mediaview

import (
	"encoding/binary"
	"fmt"
	"os"
	"path/filepath"
	"sort"
	"strings"
)

// LanguageOrthography defines a Hyperglot-style language character set & script profile.
type LanguageOrthography struct {
	Code       string `json:"code"`
	Name       string `json:"name"`
	NativeName string `json:"nativeName"`
	Script     string `json:"script"` // Latin, Greek, Cyrillic, Hebrew, Arabic, CJK
	BaseChars  string `json:"baseChars"`
	AuxChars   string `json:"auxChars"`
	Sample     string `json:"sample"`
	Pangram    string `json:"pangram"`
}

// LanguageSupportResult reports exact Hyperglot-style coverage of one language for a font.
type LanguageSupportResult struct {
	Code         string `json:"code"`
	Name         string `json:"name"`
	NativeName   string `json:"nativeName"`
	Script       string `json:"script"`
	Status       string `json:"status"` // "supported", "partial", "unsupported"
	CoveredCount int    `json:"coveredCount"`
	TotalBase    int    `json:"totalBase"`
	CoveragePct  int    `json:"coveragePct"`
	MissingChars string `json:"missingChars"`
	BaseChars    string `json:"baseChars"`
	AuxChars     string `json:"auxChars"`
	Sample       string `json:"sample"`
	Pangram      string `json:"pangram"`
}

// FontCoverageReport holds exact SFNT cmap codepoint ranges, Unicode block coverage, + Hyperglot language support results.
type FontCoverageReport struct {
	FontName        string                  `json:"fontName"`
	FilePath        string                  `json:"filePath,omitempty"`
	FontURL         string                  `json:"fontUrl,omitempty"`
	TotalGlyphs     int                     `json:"totalGlyphs"`
	TotalMapped     int                     `json:"totalMapped"`
	SupportedCount  int                     `json:"supportedCount"`
	PartialCount    int                     `json:"partialCount"`
	TotalLanguages  int                     `json:"totalLanguages"`
	SupportedBlocks int                     `json:"supportedBlocks"`
	CompleteBlocks  int                     `json:"completeBlocks"`
	TotalBlocks     int                     `json:"totalBlocks"`
	Ranges          [][2]uint32             `json:"ranges"`
	Languages       []LanguageSupportResult `json:"languages"`
	Blocks          []UnicodeBlockCoverage  `json:"blocks,omitempty"`
}

const latinBasic = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz"

// LanguageOrthographies returns the curated Hyperglot-style orthography database across
// Latin, Esperanto, European, Polytonic/Monotonic Greek, Cyrillic (modern & pre-1918), Hebrew, Arabic, and CJKV.
func LanguageOrthographies() []LanguageOrthography {
	return []LanguageOrthography{
		{Code: "en", Name: "English", NativeName: "English", Script: "Latin", BaseChars: latinBasic, AuxChars: "“”‘’—–…′″éèêëïöüçæœ", Sample: "The quick brown fox jumps over the lazy dog; Sphinx of black quartz, judge my vow! “5′7″”", Pangram: "The quick brown fox jumps over the lazy dog; Sphinx of black quartz, judge my vow!"},
		{Code: "eo", Name: "Esperanto", NativeName: "Esperanto", Script: "Latin", BaseChars: "ABCĈDEFGĜHĤIJĴKLMNOPRSŜTUŬVZabcĉdefgĝhĥijĵklmnoprsŝtuŭvz", AuxChars: "«»“”—–…", Sample: "Laŭ Ludoviko Zamenhof bongustas freŝa ĉeĥa manĝaĵo kun spicoj.", Pangram: "Laŭ Ludoviko Zamenhof bongustas freŝa ĉeĥa manĝaĵo kun spicoj."},
		{Code: "fr", Name: "French", NativeName: "Français", Script: "Latin", BaseChars: latinBasic + "ÀÂÆÇÉÈÊËÎÏÔŒÙÛÜŸàâæçéèêëîïôœùûüÿ", AuxChars: "«»‹›\u202F—–…", Sample: "Voix ambiguë d’un cœur qui, au zéphyr, préfère les jattes de kiwis."},
		{Code: "de", Name: "German", NativeName: "Deutsch", Script: "Latin", BaseChars: latinBasic + "ÄÖÜäöüß", AuxChars: "„“‚‘»«—–…ẞ", Sample: "Zwölf Boxkämpfer jagen Viktor quer über den großen Sylter Deich."},
		{Code: "es", Name: "Spanish", NativeName: "Español", Script: "Latin", BaseChars: latinBasic + "ÁÉÍÑÓÚÜáéíñóúü¡¿", AuxChars: "«»“”—–…", Sample: "Benjamín pidió una bebida de kiwi y fresa; Noé, sin vergüenza, la más exquisita champaña."},
		{Code: "it", Name: "Italian", NativeName: "Italiano", Script: "Latin", BaseChars: latinBasic + "ÀÈÉÌÍÎÒÓÙÚàèéìíîòóùú", AuxChars: "«»“”—–…", Sample: "Pranzo d’acqua fa volti sghembi — qualche vago ione tipo zolfo."},
		{Code: "pt", Name: "Portuguese", NativeName: "Português", Script: "Latin", BaseChars: latinBasic + "ÁÂÃÀÇÉÊÍÓÔÕÚáâãàçéêíóôõú", AuxChars: "«»“”—–…ªº", Sample: "Luís argüia à Júlia que «brações, fé, chá, óxido, pôr, zângão» eram palavras do português."},
		{Code: "pl", Name: "Polish", NativeName: "Polski", Script: "Latin", BaseChars: "AĄBCĆDEĘFGHIJKLŁMNŃOÓPRSŚTUWYZŹŻaąbcćdeęfghijklłmnńoóprsśtuwyzźż", AuxChars: "„”«»—–…", Sample: "Pchnąć w tę łódź jeża lub ośm skrzyń fig."},
		{Code: "cs", Name: "Czech", NativeName: "Čeština", Script: "Latin", BaseChars: "AÁBCČDĎEÉĚFGHIÍJKLMNŇOÓPQRŘSŠTŤUÚŮVWXYÝZŽaábcčdďeéěfghiíjklmnňoópqrřsštťuúůvwxyýzž", AuxChars: "„“‚‘—–…", Sample: "Příliš žluťoučký kůň úpěl ďábelské ódy."},
		{Code: "hu", Name: "Hungarian", NativeName: "Magyar", Script: "Latin", BaseChars: latinBasic + "ÁÉÍÓÖŐÚÜŰáéíóöőúüű", AuxChars: "„”»«—–…", Sample: "Árvíztűrő tükörfúrógép."},
		{Code: "ro", Name: "Romanian", NativeName: "Română", Script: "Latin", BaseChars: latinBasic + "ĂÂÎȘȚăâîșț", AuxChars: "„”«»—–…", Sample: "Muzicologă în bej vând whisky și tequila, preț fix."},
		{Code: "tr", Name: "Turkish", NativeName: "Türkçe", Script: "Latin", BaseChars: "ABCÇDEFGĞHIİJKLMNOÖPRSŞTUÜVYZabcçdefgğhıijklmnoöprsştuüvyz", AuxChars: "“”‘’—–…ÂÎÛâîû", Sample: "Pijamalı hasta yağız şoföre çabucak güvendi."},
		{Code: "sv", Name: "Swedish", NativeName: "Svenska", Script: "Latin", BaseChars: latinBasic + "ÅÄÖåäö", AuxChars: "”»—–…Éé", Sample: "Flygande bäckasiner söka hwila på mjuka tuvor."},
		{Code: "nb", Name: "Norwegian (Bokmål)", NativeName: "Norsk bokmål", Script: "Latin", BaseChars: latinBasic + "ÆØÅæøå", AuxChars: "«»„“—–…ÉéÈèÊêÓóÒòÔô", Sample: "Vår sære Zulu fra badeøya spilte jo whist og quickstep i min taxi."},
		{Code: "nn", Name: "Norwegian (Nynorsk)", NativeName: "Norsk nynorsk", Script: "Latin", BaseChars: latinBasic + "ÆØÅæøå", AuxChars: "«»—–…ÉéÈèÊêÓóÒòÔô", Sample: "Høyr kor våren vaknar over fjord og fjell i Noreg."},
		{Code: "da", Name: "Danish", NativeName: "Dansk", Script: "Latin", BaseChars: latinBasic + "ÆØÅæøå", AuxChars: "«»„“—–…Éé", Sample: "Quizdeltagerne spiste jordbær med fløde, mens cirkusklovnen Walther spillede på xylofon."},
		{Code: "fi", Name: "Finnish", NativeName: "Suomi", Script: "Latin", BaseChars: latinBasic + "ÄÖäö", AuxChars: "”»—–…ÅåŠšŽž", Sample: "Törkylempijävongahdus — Wieniä ja Öljyä."},
		{Code: "nl", Name: "Dutch", NativeName: "Nederlands", Script: "Latin", BaseChars: latinBasic + "ÁÉÍÓÚÄËÏÖÜÈÊÎÔÛáéíóúäëïöüèêîôû", AuxChars: "„”‘’—–…Ĳĳ", Sample: "Pa’s wijze lynx bezag vroom het fikse aquaduct."},
		{Code: "ca", Name: "Catalan", NativeName: "Català", Script: "Latin", BaseChars: latinBasic + "ÀÇÈÉÍÏÒÓÚÜàçèéíïòóúü·", AuxChars: "«»“”—–…Ŀŀ", Sample: "Jove xef, porti whisky amb quinze glaçons d’hidrogen, coi!"},
		{Code: "mt", Name: "Maltese", NativeName: "Malti", Script: "Latin", BaseChars: "ABĊDEFĠGĦHIJKLMNOOPQRSTUVWXŻZabċdefġgħhijklmnoopqrstuvwxżzÀÈÌÒÙàèìòù", AuxChars: "“”‘’—–…", Sample: "X’ħolma sabiħa f’ħajjet il-ktieb Malti — ġabra ta’ għerf u ċarezza."},
		{Code: "is", Name: "Icelandic", NativeName: "Íslenska", Script: "Latin", BaseChars: "AÁBDÐEÉFGHIÍJKLMNOÓPRSTUÚVXYÝÞÆÖaábdðeéfghiíjklmnoóprstuúvxyýþæö", AuxChars: "„“‚‘—–…", Sample: "Kæmi ný öxi hér ykist þjófum nú bæði víl og ádrepa."},
		{Code: "cy", Name: "Welsh", NativeName: "Cymraeg", Script: "Latin", BaseChars: latinBasic + "ÂÊÎÔÛŴŶâêîôûŵŷ", AuxChars: "ÁÀÄÉÈËÍÌÏÓÒÖÚÙÜẂẀẄÝỲŸáàäéèëíìïóòöúùüẃẁẅýỳÿ", Sample: "Parciais fy jac codi baw hud llawn dŵr ger tŷ Mabon."},
		{Code: "br", Name: "Breton", NativeName: "Brezhoneg", Script: "Latin", BaseChars: latinBasic + "ÂÊÎÔÛÙÜÑâêîôûùüñ", AuxChars: "«»“”—–…’", Sample: "Yec’hed mat! Breizh a zo ur vro gozh ha kaer."},
		{Code: "kw", Name: "Cornish", NativeName: "Kernewek", Script: "Latin", BaseChars: latinBasic, AuxChars: "“”‘’—–…", Sample: "Dydh da! Kernow bys vykken — lyvrow yn Kernewek."},
		{Code: "ga", Name: "Irish", NativeName: "Gaeilge", Script: "Latin", BaseChars: "AÁBCDEÉFGHIÍLMNOÓPRSTUÚaábcdeéfghiílmnoóprstuú", AuxChars: "“”‘’—–…ḂĊḊḞĠṀṖṠṪḃċḋḟġṁṗṡṫ", Sample: "D’fhuascail Íosa Úrmhac na hÓighe Beannaithe pór Éava agus Ádhaimh."},
		{Code: "gd", Name: "Scottish Gaelic", NativeName: "Gàidhlig", Script: "Latin", BaseChars: "AÀBCDEÈFGHIÌLMNOÒPRSTUÙaàbcdeèfghiìlmnoòprstuù", AuxChars: "“”‘’—–…", Sample: "Fàilte gu saoghal nan leabhraichean Gàidhlig."},
		{Code: "gv", Name: "Manx", NativeName: "Gaelg", Script: "Latin", BaseChars: latinBasic + "Çç", AuxChars: "“”‘’—–…", Sample: "Moghrey mie! Ellan Vannin — lioaryn ayns Gaelg."},
		{Code: "sk", Name: "Slovak", NativeName: "Slovenčina", Script: "Latin", BaseChars: latinBasic + "ÁÄČĎÉÍĹĽŇÓÔŔŠŤÚÝŽáäčďéíĺľňóôŕšťúýž", AuxChars: "„“‚‘—–…", Sample: "Kŕdeľ ďatľov učí koňa žrať kôru."},
		{Code: "hr", Name: "Croatian & Slovenian", NativeName: "Hrvatski / Slovenščina", Script: "Latin", BaseChars: latinBasic + "ČĆĐŠŽčćđšž", AuxChars: "„”«»—–…", Sample: "Gojazni đačić s biciklom drži hmelj i finu vatu u džepu nošnje."},
		{Code: "lt", Name: "Lithuanian", NativeName: "Lietuvių", Script: "Latin", BaseChars: "AĄBCČDEĘĖFGHIĮYJKLMNOPRSŠTUŲŪVZŽaąbcčdeęėfghiįyjklmnoprsštuųūvzž", AuxChars: "„“—–…", Sample: "Įlinkdama fechtuotojo špaga sublykčiojusi pragręžė apvalų arbūzą."},
		{Code: "lv", Name: "Latvian", NativeName: "Latviešu", Script: "Latin", BaseChars: "AĀBCČDEĒFGĢHIĪJKĶLĻMNŅOPRSŠTUŪVZŽaābcčdeēfgģhiījkķlļmnņoprsštuūvzž", AuxChars: "„“—–…", Sample: "Muļķa hipiji mēģina brīvi nogaršot celofāna žņaudzējčūsku."},
		{Code: "et", Name: "Estonian", NativeName: "Eesti", Script: "Latin", BaseChars: latinBasic + "ÄÕÖÜŠŽäõöüšž", AuxChars: "„“—–…", Sample: "Põdur Zagrebi tšellomängija-följetonist Ciqo külmetas kehvas garaažis."},
		{Code: "vi", Name: "Vietnamese", NativeName: "Tiếng Việt", Script: "Latin", BaseChars: "AĂÂBCDĐEÊGHIKLMNOÔƠPQRSTUƯVXYaăâbcdđeêghiklmnoôơpqrstuưvxyÀÁẢÃẠẮẰẲẴẶẤẦẨẪẬÈÉẺẼẸẾỀỂỄỆÌÍỈĨỊÒÓỎÕỌỐỒỔỖỘỚỜỞỠỢÙÚỦŨỤỨỪỬỮỰỲÝỶỸỴàáảãạắằẳẵặấầẩẫậèéẻẽẹếềểễệìíỉĩịòóỏõọốồổỗộớờởỡợùúủũụứừửữựỳýỷỹỵ", AuxChars: "“”‘’—–…", Sample: "Tiếng Việt giàu thanh điệu và chữ Quốc ngữ."},
		{Code: "el", Name: "Greek (Monotonic)", NativeName: "Ελληνικά", Script: "Greek", BaseChars: "ΑΒΓΔΕΖΗΘΙΚΛΜΝΞΟΠΡΣΤΥΦΧΨΩαβγδεζηθικλμνξοπρσςτυφχψωΆΈΉΊΌΎΏάέήίόύώϊϋΐΰ", AuxChars: "«»—–…·;", Sample: "Ξεσκεπάζω την ψυχοφθόρα βδελυγμία."},
		{Code: "grc", Name: "Greek (Polytonic / Koine)", NativeName: "Ἑλληνική (Κοινή)", Script: "Greek", BaseChars: "ΑΒΓΔΕΖΗΘΙΚΛΜΝΞΟΠΡΣΤΥΦΧΨΩαβγδεζηθικλμνξοπρσςτυφχψωἀἁἂἃἄἅἆἇἐἑἒἓἔἕἠἡἢἣἤἥἦἧἰἱἲἳἴἵἶἷὀὁὂὃὄὅὐὑὒὓὔὕὖὗὠὡὢὣὤwrapper"[:0] + "ΑΒΓΔΕΖΗΘΙΚΛΜΝΞΟΠΡΣΤΥΦΧΨΩαβγδεζηθικλμνξοπρσςτυφχψωἀἁἄἅἐἑἔἕἠἡἤἥῆἰἱἴἵῖὀὁὄὅὐὑὔὕῦὠὡὤὥῶὰὲὴὶὸὺὼάέήίόύώᾳῃῳ", AuxChars: "·—–…«»", Sample: "Ἐν ἀρχῇ ἦν ὁ λόγος, καὶ ὁ λόγος ἦν πρὸς τὸν θεόν."},
		{Code: "ru", Name: "Russian", NativeName: "Русский", Script: "Cyrillic", BaseChars: "АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯабвгдеёжзийклмнопрстуфхцчшщъыьэюя", AuxChars: "«»„“—–…", Sample: "Съешь же ещё этих мягких французских булок, да выпей чаю."},
		{Code: "cu", Name: "Cyrillic (Pre-1918 / Liturgical)", NativeName: "Дореформенная / ЦСЛ", Script: "Cyrillic", BaseChars: "АБВГДЕЖЗИІКЛМНОПРСТУФХЦЧШЩЪЫЬѢЭЮЯѲѴабвгдежзиіклмнопрстуфхцчшщъыьѣэюяѳѵ", AuxChars: "«»—–…", Sample: "Вѣра, надежда, любовь и мудрость — дореволюціонная орѳографія."},
		{Code: "uk", Name: "Ukrainian", NativeName: "Українська", Script: "Cyrillic", BaseChars: "АБВГҐДЕЄЖЗИІЇЙКЛМНОПРСТУФХЦЧШЩЬЮЯабвгґдеєжзиіїйклмнопрстуфхцчшщьюя", AuxChars: "«»„“—–…’", Sample: "Чуєш їх, доцю, га? Кумедна ж ти, прощайся без ґольфів!"},
		{Code: "sr", Name: "Serbian (Cyrillic)", NativeName: "Српски", Script: "Cyrillic", BaseChars: "АБВГДЂЕЖЗИЈКЛЉМНЊОПРСТЋУФХЦЧЏШабвгдђежзијклљмнњопрстћуфхцчџш", AuxChars: "„“—–…", Sample: "Љубазни фењерџија чађавог лица хоће да ми покаже штос."},
		{Code: "he", Name: "Hebrew", NativeName: "עברית", Script: "Hebrew", BaseChars: "אבגדהוזחטיךכלםמןנסעףפץצקרשת", AuxChars: "״׳־׃ְֱֲֳִֵֶַָֹֻּ", Sample: "דג סקרן שט בים מאוכזב ולפתע מצא חברה — יהוה."},
		{Code: "ar", Name: "Arabic", NativeName: "العربية", Script: "Arabic", BaseChars: "ابتثجحخدذرزسشصضطظعغفقكلمنهويءآأؤإئابةى", AuxChars: "ـ،؛؟٠١٢٣٤٥٦٧٨٩َُِّْ", Sample: "أبجد هوز حطي كلمن سعفص قرشت ثخذ ضظغ."},
		{Code: "ja", Name: "Japanese (Kana)", NativeName: "日本語 (かな)", Script: "CJK", BaseChars: "あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをんアイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲン", AuxChars: "。、「」『』・ー", Sample: "いろはにほへと ちりぬるを わかよたれそ つねならむ。"},
		{Code: "ko", Name: "Korean (Hangul)", NativeName: "한국어 (한글)", Script: "CJK", BaseChars: "가나다라마바사아자차카타파하거너더러머버서어저처커터퍼허고노도로모보소오조초코토포호", AuxChars: "「」『』·…", Sample: "다람쥐 헌 쳇바퀴에 타고파."},
		{Code: "zh", Name: "Chinese (Common Hanzi)", NativeName: "中文 (漢字)", Script: "CJK", BaseChars: "的一是在不了有和人这中大为上个国我以要他时来用们生到作地于出就分对成会可主发年动同工也能下过子说产种面而方后多定行学法所民得经十三之进着等部度家电力里如水化高自二理起小物现实加量都两体制机当使点从业本去把性好应开它合还因由其些然前外天政四日那社义事平形相全表间样与关各重新线内数正心反你明看原又么利比或但质气第向道命此变条只没结解问意建月公无系军很情者最立代想已通并提直题党程展五果料象员革位入常文总次品式活设及管特件长求老头基资边流路级少图山统接知较将组见计别她手角期根论运农指几九区强放决西被干做必战先回则任取据处队南给色光门即保治北造百规热领七海口东导器压志世金增争济阶油思术极交受联什认六共权收证改清己美再采转更单风切打白教速花带安场身车例真务具万每目至达走积示议声报斗完类八离华名确才科张信马节话米整空元况今集温传土许步群广石记需段研界拉林律叫且究观越织装影算低持音众书布复容儿须际商非验连断深难近矿千周委素技备半办青省列习响约支般史感劳便团往酸历市克何除消构府称太准精值号率族维划选标写存候毛亲快效斯院查江型眼王按格养易置派层片始却专状育厂京识适属圆包火住调满县局照参红细引听该铁价严", AuxChars: "。，、；：？！「」『』《》—…", Sample: "天地玄黃，宇宙洪荒。日月盈昃，辰宿列張。"},
	}
}

// ExtractFontCodepoints parses the SFNT/WOFF1 `cmap` table and returns all mapped Unicode codepoints.
func ExtractFontCodepoints(raw []byte) (map[uint32]struct{}, int, error) {
	if len(raw) < 12 {
		return nil, 0, fmt.Errorf("font data too small")
	}
	sig := string(raw[:4])
	info := &FontInfo{}
	var tables map[string][]byte
	var err error

	switch {
	case sig == "wOFF":
		tables, err = parseWOFF1Tables(raw, info)
	case sig == "wOF2":
		return nil, 0, fmt.Errorf("WOFF2 cmap decoding requires TTF/OTF/WOFF1 source")
	case sig == "OTTO" || sig == "true" || (raw[0] == 0x00 && raw[1] == 0x01 && raw[2] == 0x00 && raw[3] == 0x00):
		tables, err = parseSFNTTables(raw, info)
	case sig == "ttcf":
		if len(raw) >= 16 {
			firstOff := int(binary.BigEndian.Uint32(raw[12:16]))
			tables, err = parseSFNTTablesAt(raw, firstOff, info)
		} else {
			return nil, 0, fmt.Errorf("truncated ttcf header")
		}
	default:
		return nil, 0, fmt.Errorf("unsupported font signature %q", sig)
	}
	if err != nil {
		return nil, 0, err
	}

	glyphCount := 0
	if maxp, ok := tables["maxp"]; ok && len(maxp) >= 6 {
		glyphCount = int(binary.BigEndian.Uint16(maxp[4:6]))
	}

	cmap, ok := tables["cmap"]
	if !ok || len(cmap) < 4 {
		return nil, glyphCount, fmt.Errorf("font has no cmap table")
	}

	numTables := int(binary.BigEndian.Uint16(cmap[2:4]))
	codepoints := make(map[uint32]struct{}, 1024)

	for i := 0; i < numTables; i++ {
		recOff := 4 + i*8
		if recOff+8 > len(cmap) {
			break
		}
		platformID := binary.BigEndian.Uint16(cmap[recOff : recOff+2])
		encodingID := binary.BigEndian.Uint16(cmap[recOff+2 : recOff+4])
		subOff := int(binary.BigEndian.Uint32(cmap[recOff+4 : recOff+8]))
		if subOff+2 > len(cmap) {
			continue
		}
		// Only read Unicode-encoded subtables (Platform 0 Unicode, or Platform 3 Windows Unicode BMP/UCS-4)
		if platformID != 0 && !(platformID == 3 && (encodingID == 1 || encodingID == 10)) {
			continue
		}
		format := binary.BigEndian.Uint16(cmap[subOff : subOff+2])
		switch format {
		case 4:
			parseCmapFormat4(cmap[subOff:], codepoints)
		case 12:
			parseCmapFormat12(cmap[subOff:], codepoints)
		}
	}

	return codepoints, glyphCount, nil
}

func parseCmapFormat4(sub []byte, out map[uint32]struct{}) {
	if len(sub) < 14 {
		return
	}
	segCountX2 := int(binary.BigEndian.Uint16(sub[6:8]))
	segCount := segCountX2 / 2
	endCodesOff := 14
	startCodesOff := endCodesOff + segCountX2 + 2
	idDeltaOff := startCodesOff + segCountX2
	idRangeOff := idDeltaOff + segCountX2
	if idRangeOff+segCountX2 > len(sub) {
		return
	}

	for i := 0; i < segCount; i++ {
		endCode := uint32(binary.BigEndian.Uint16(sub[endCodesOff+i*2 : endCodesOff+i*2+2]))
		startCode := uint32(binary.BigEndian.Uint16(sub[startCodesOff+i*2 : startCodesOff+i*2+2]))
		idDelta := int16(binary.BigEndian.Uint16(sub[idDeltaOff+i*2 : idDeltaOff+i*2+2]))
		rangeOffsetPos := idRangeOff + i*2
		rangeOffset := uint16(binary.BigEndian.Uint16(sub[rangeOffsetPos : rangeOffsetPos+2]))
		if startCode == 0xFFFF && endCode == 0xFFFF {
			break
		}
		for cp := startCode; cp <= endCode; cp++ {
			var gid uint16
			if rangeOffset == 0 {
				gid = uint16(int32(cp) + int32(idDelta))
			} else {
				idxPos := rangeOffsetPos + int(rangeOffset) + int(cp-startCode)*2
				if idxPos+2 <= len(sub) {
					val := binary.BigEndian.Uint16(sub[idxPos : idxPos+2])
					if val != 0 {
						gid = uint16(int32(val) + int32(idDelta))
					}
				}
			}
			if gid != 0 {
				out[cp] = struct{}{}
			}
		}
	}
}

func parseCmapFormat12(sub []byte, out map[uint32]struct{}) {
	if len(sub) < 16 {
		return
	}
	numGroups := int(binary.BigEndian.Uint32(sub[12:16]))
	for i := 0; i < numGroups; i++ {
		off := 16 + i*12
		if off+12 > len(sub) {
			break
		}
		startChar := binary.BigEndian.Uint32(sub[off : off+4])
		endChar := binary.BigEndian.Uint32(sub[off+4 : off+8])
		startGID := binary.BigEndian.Uint32(sub[off+8 : off+12])
		if endChar < startChar || endChar > 0x10FFFF {
			continue
		}
		// Guard against malformed huge ranges
		if endChar-startChar > 65536 {
			continue
		}
		for cp := startChar; cp <= endChar; cp++ {
			if startGID+(cp-startChar) != 0 {
				out[cp] = struct{}{}
			}
		}
	}
}

func compressRanges(cps map[uint32]struct{}) [][2]uint32 {
	if len(cps) == 0 {
		return [][2]uint32{}
	}
	list := make([]uint32, 0, len(cps))
	for cp := range cps {
		list = append(list, cp)
	}
	sort.Slice(list, func(i, j int) bool { return list[i] < list[j] })

	ranges := make([][2]uint32, 0, 128)
	start, prev := list[0], list[0]
	for i := 1; i < len(list); i++ {
		if list[i] == prev+1 {
			prev = list[i]
		} else {
			ranges = append(ranges, [2]uint32{start, prev})
			start, prev = list[i], list[i]
		}
	}
	ranges = append(ranges, [2]uint32{start, prev})
	return ranges
}

// AnalyzeFontCoverageBytes computes full Unicode cmap intervals and Hyperglot language support from raw font bytes.
func AnalyzeFontCoverageBytes(fontName string, raw []byte) (*FontCoverageReport, error) {
	cps, glyphCount, err := ExtractFontCodepoints(raw)
	if err != nil {
		return nil, err
	}

	orthos := LanguageOrthographies()
	results := make([]LanguageSupportResult, 0, len(orthos))
	supportedCnt := 0
	partialCnt := 0

	for _, lang := range orthos {
		seen := make(map[rune]bool)
		total := 0
		covered := 0
		var missing strings.Builder

		for _, r := range lang.BaseChars {
			if seen[r] {
				continue
			}
			seen[r] = true
			total++
			if _, ok := cps[uint32(r)]; ok {
				covered++
			} else {
				missing.WriteRune(r)
			}
		}

		pct := 0
		if total > 0 {
			pct = (covered * 100) / total
		}
		status := "unsupported"
		if total > 0 && covered == total {
			status = "supported"
			supportedCnt++
		} else if covered > 0 && pct >= 35 {
			status = "partial"
			partialCnt++
		}

		missStr := missing.String()
		if len([]rune(missStr)) > 36 {
			missStr = string([]rune(missStr)[:36]) + "…"
		}

		results = append(results, LanguageSupportResult{
			Code:         lang.Code,
			Name:         lang.Name,
			NativeName:   lang.NativeName,
			Script:       lang.Script,
			Status:       status,
			CoveredCount: covered,
			TotalBase:    total,
			CoveragePct:  pct,
			MissingChars: missStr,
			BaseChars:    lang.BaseChars,
			AuxChars:     lang.AuxChars,
			Sample:       lang.Sample,
			Pangram:      firstNonEmptyStr(lang.Pangram, lang.Sample),
		})
	}

	blocks, supportedBlocks, completeBlocks := ComputeUnicodeBlockCoverage(cps)

	return &FontCoverageReport{
		FontName:        fontName,
		TotalGlyphs:     glyphCount,
		TotalMapped:     len(cps),
		SupportedCount:  supportedCnt,
		PartialCount:    partialCnt,
		TotalLanguages:  len(orthos),
		SupportedBlocks: supportedBlocks,
		CompleteBlocks:  completeBlocks,
		TotalBlocks:     len(blocks),
		Ranges:          compressRanges(cps),
		Languages:       results,
		Blocks:          blocks,
	}, nil
}

// AnalyzeFontCoverageFile reads a font file from disk and runs Hyperglot-style language support analysis.
func AnalyzeFontCoverageFile(fontPath string) (*FontCoverageReport, error) {
	absPath, err := filepath.Abs(fontPath)
	if err != nil {
		return nil, err
	}
	raw, err := os.ReadFile(absPath)
	if err != nil {
		return nil, err
	}
	name := strings.TrimSuffix(filepath.Base(absPath), filepath.Ext(absPath))
	if fi, ferr := InspectFont(absPath); ferr == nil && fi.Family != "" {
		name = fi.Family
	}
	rep, err := AnalyzeFontCoverageBytes(name, raw)
	if err != nil {
		return nil, err
	}
	rep.FilePath = absPath
	return rep, nil
}

func firstNonEmptyStr(a, b string) string {
	if strings.TrimSpace(a) != "" {
		return a
	}
	return b
}
