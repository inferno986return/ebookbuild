package db

import (
	"fmt"
	"strings"
	"time"
	"unicode"
)

// KoineEntry represents a term in the dedicated SQLite koine_lexicon table,
// storing polytonic Koine Greek, accent-stripped plain Greek, Latin transliteration
// (for spellchecking & lookup), Strong's number, definition, and Bible verse cross-references.
type KoineEntry struct {
	ID              int64  `json:"id"`
	Greek           string `json:"greek"`
	GreekPlain      string `json:"greekPlain"`
	Transliteration string `json:"transliteration"`
	PartOfSpeech    string `json:"partOfSpeech"`
	Strongs         string `json:"strongs"`
	Definition      string `json:"definition"`
	BibleVerses     string `json:"bibleVerses"`
	NTOccurrences   int    `json:"ntOccurrences"`
	Notes           string `json:"notes"`
}

// CopticEntry represents a term in the dedicated SQLite coptic_lexicon table,
// storing true Unicode Coptic (U+2C80-U+2CFF + Demotic letters), transliteration,
// dialect (Sahidic/Bohairic), origin (Egyptian vs Greek loanword), definition, and verse cross-refs.
type CopticEntry struct {
	ID              int64  `json:"id"`
	Coptic          string `json:"coptic"`
	Transliteration string `json:"transliteration"`
	Dialect         string `json:"dialect"`
	Origin          string `json:"origin"`
	PartOfSpeech    string `json:"partOfSpeech"`
	Definition      string `json:"definition"`
	BibleVerses     string `json:"bibleVerses"`
	Notes           string `json:"notes"`
}

// baseGreekRune maps any monotonic or polytonic Greek accented/breathing rune
// (U+0386..U+03CE and U+1F00..U+1FFF) to its unaccented lowercase base Greek letter.
func baseGreekRune(r rune) rune {
	switch r {
	// Final sigma -> medial sigma for uniform matching
	case 'ς':
		return 'σ'
	// Monotonic Greek (U+0386-U+03CE)
	case 'ά', 'Ά':
		return 'α'
	case 'έ', 'Έ':
		return 'ε'
	case 'ή', 'Ή':
		return 'η'
	case 'ί', 'Ί', 'ϊ', 'Ϊ', 'ΐ':
		return 'ι'
	case 'ό', 'Ό':
		return 'ο'
	case 'ύ', 'Ύ', 'ϋ', 'Ϋ', 'ΰ':
		return 'υ'
	case 'ώ', 'Ώ':
		return 'ω'
	}
	// Polytonic Greek Extended (U+1F00-U+1FFF)
	switch {
	case (r >= 0x1F00 && r <= 0x1F0F) || (r >= 0x1F70 && r <= 0x1F71) || (r >= 0x1F80 && r <= 0x1F8F) || (r >= 0x1FB0 && r <= 0x1FBC):
		return 'α'
	case (r >= 0x1F10 && r <= 0x1F1D) || (r >= 0x1F72 && r <= 0x1F73) || (r >= 0x1FC8 && r <= 0x1FC9):
		return 'ε'
	case (r >= 0x1F20 && r <= 0x1F2F) || (r >= 0x1F74 && r <= 0x1F75) || (r >= 0x1F90 && r <= 0x1F9F) || (r >= 0x1FC2 && r <= 0x1FC7) || (r >= 0x1FCA && r <= 0x1FCC):
		return 'η'
	case (r >= 0x1F30 && r <= 0x1F3F) || (r >= 0x1F76 && r <= 0x1F77) || (r >= 0x1FD0 && r <= 0x1FDB):
		return 'ι'
	case (r >= 0x1F40 && r <= 0x1F4D) || (r >= 0x1F78 && r <= 0x1F79) || (r >= 0x1FF8 && r <= 0x1FF9):
		return 'ο'
	case (r >= 0x1F50 && r <= 0x1F5F) || (r >= 0x1F7A && r <= 0x1F7B) || (r >= 0x1FE0 && r <= 0x1FE3) || (r >= 0x1FE6 && r <= 0x1FEB):
		return 'υ'
	case (r >= 0x1F60 && r <= 0x1F6F) || (r >= 0x1F7C && r <= 0x1F7D) || (r >= 0x1FA0 && r <= 0x1FAF) || (r >= 0x1FF2 && r <= 0x1FF7) || (r >= 0x1FFA && r <= 0x1FFC):
		return 'ω'
	case r == 0x1FE4 || r == 0x1FE5 || r == 0x1FEC:
		return 'ρ'
	}
	return r
}

// StripGreekDiacritics normalises polytonic or monotonic Greek to lowercase base letters
// (and final sigma ς -> σ) so searches and spellchecks match regardless of accents/breathings.
func StripGreekDiacritics(s string) string {
	low := strings.ToLower(strings.TrimSpace(s))
	var b strings.Builder
	b.Grow(len(low))
	for _, r := range low {
		if unicode.Is(unicode.Mn, r) {
			continue
		}
		b.WriteRune(baseGreekRune(r))
	}
	return b.String()
}

func (s *Store) migrateKoineAndCoptic() error {
	schema := `
CREATE TABLE IF NOT EXISTS koine_lexicon (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	greek TEXT NOT NULL UNIQUE,
	greek_plain TEXT NOT NULL DEFAULT '',
	transliteration TEXT NOT NULL,
	part_of_speech TEXT NOT NULL DEFAULT 'noun',
	strongs TEXT NOT NULL DEFAULT '',
	definition TEXT NOT NULL,
	bible_verses TEXT NOT NULL DEFAULT '',
	nt_occurrences INTEGER NOT NULL DEFAULT 0,
	notes TEXT NOT NULL DEFAULT '',
	updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS coptic_lexicon (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	coptic TEXT NOT NULL UNIQUE,
	transliteration TEXT NOT NULL,
	dialect TEXT NOT NULL DEFAULT 'Sahidic',
	origin TEXT NOT NULL DEFAULT 'Egyptian',
	part_of_speech TEXT NOT NULL DEFAULT 'noun',
	definition TEXT NOT NULL,
	bible_verses TEXT NOT NULL DEFAULT '',
	notes TEXT NOT NULL DEFAULT '',
	updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_koine_translit ON koine_lexicon(LOWER(transliteration));
CREATE INDEX IF NOT EXISTS idx_koine_plain ON koine_lexicon(greek_plain);
CREATE INDEX IF NOT EXISTS idx_koine_strongs ON koine_lexicon(strongs);
CREATE INDEX IF NOT EXISTS idx_coptic_translit ON coptic_lexicon(LOWER(transliteration));
`
	if _, err := s.db.Exec(schema); err != nil {
		return err
	}
	return s.seedKoineAndCoptic()
}

// Compact pipe-delimited Koine Greek lexicon with Bible verse cross-references.
// Format: greek|transliteration|pos|strongs|ntCount|definition|bible_verses|notes
const seedKoineData = `
πνεῦμα|pneuma|noun (n.)|G4151|379|Spirit, wind, breath — the Holy Spirit, human spirit, or invisible breath of life.|John 3:5–8; John 4:24; Rom 8:9–16; 1 Cor 2:10–14; Gal 5:22–25; Gen 1:2 (LXX)|Translates Hebrew ruach in the LXX; root of English 'pneumatic'.
λόγος|logos|noun (m.)|G3056|330|Word, speech, reason, account, divine ordering principle (the incarnate Word).|John 1:1–14; Heb 4:12; 1 John 1:1; Rev 19:13; Ps 33:6 (LXX)|Echoes both Hebrew dabar ('word/event') and Greek philosophical logos.
ἀγάπη|agape|noun (f.)|G26|116|Self-giving, steadfast, covenantal love; divine charity.|1 Cor 13:1–13; 1 John 4:7–16; John 13:34–35; Rom 5:8; Rom 8:35–39|Distinguished from philia (friendship), storge (family), and eros.
χάρις|charis|noun (f.)|G5485|155|Grace, unmerited favour, gift, graciousness, gratitude.|Eph 2:8–9; John 1:14–17; Rom 3:24; 2 Cor 12:9; Titus 2:11|Related to chara ('joy') and eucharistia ('thanksgiving').
πίστις|pistis|noun (f.)|G4102|243|Faith, trust, faithfulness, allegiance, reliability.|Heb 11:1–6; Rom 1:17; Gal 2:20; Eph 2:8; Hab 2:4 (LXX)|Carries both inward trust and loyal faithfulness (Hebrew emunah).
εὐαγγέλιον|euangelion|noun (n.)|G2098|76|Good news, gospel, royal proclamation of victory or deliverance.|Mark 1:1; Mark 1:14–15; Rom 1:16; 1 Cor 15:1–4; Isa 52:7 (LXX)|eu- ('good') + angelia ('message'); used in Roman inscriptions for imperial announcements.
ἐκκλησία|ekklesia|noun (f.)|G1577|114|Assembly, congregation, called-out civic gathering, church.|Matt 16:18; Acts 2:47; 1 Cor 1:2; Eph 1:22–23; Deut 9:10 (LXX)|Translates Hebrew qahal ('assembly of Israel') in the LXX.
μετάνοια|metanoia|noun (f.)|G3341|22|Repentance, radical change of mind, turning of heart and direction.|Matt 3:8; Luke 15:7; Acts 2:38; 2 Cor 7:10; 2 Pet 3:9|meta- ('after/change') + nous ('mind'); reflects Hebrew shuv ('turn back').
βασιλεία|basileia|noun (f.)|G932|162|Kingdom, reign, royal rule, sovereignty (especially the Kingdom of God/Heaven).|Matt 6:10; Matt 6:33; Mark 1:15; Luke 17:20–21; Rev 11:15|Denotes active royal reign rather than merely a static territory.
σωτηρία|soteria|noun (f.)|G4991|46|Salvation, deliverance, rescue, healing, wholeness.|Luke 1:69; Acts 4:12; Rom 1:16; Phil 2:12; Heb 2:3; Exod 15:2 (LXX)|From sozo ('save/heal'); corresponds to Hebrew yeshuah.
δικαιοσύνη|dikaiosyne|noun (f.)|G1343|92|Righteousness, justice, covenant uprightness, right standing.|Matt 5:6; Matt 6:33; Rom 1:17; Rom 3:21–26; 2 Cor 5:21; Gen 15:6 (LXX)|Translates Hebrew tsedeq / tsedaqah.
ἀλήθεια|aletheia|noun (f.)|G225|109|Truth, reality, trustworthiness, unconcealedness.|John 8:32; John 14:6; John 17:17; Eph 4:15; Ps 119:160 (LXX)|Literally 'not-hidden' (a- + lethe); renders Hebrew emet.
ζωή|zoe|noun (f.)|G2222|135|Life, vitality, eternal life (distinct from bios, biological livelihood).|John 1:4; John 10:10; John 11:25; John 14:6; 1 John 5:11–12|Paired frequently with aionios ('eternal life').
φῶς|phos|noun (n.)|G5457|73|Light, radiance, illumination, moral and spiritual clarity.|John 1:4–9; John 8:12; Matt 5:14–16; 1 John 1:5–7; Gen 1:3 (LXX)|Root of 'photograph', 'phosphorus'.
δόξα|doxa|noun (f.)|G1391|166|Glory, splendour, radiant presence, honour, renown.|Luke 2:14; John 1:14; Rom 3:23; 2 Cor 3:18; Exod 40:34 (LXX)|In classical Greek 'opinion'; in the LXX & NT translates Hebrew kabod ('weighty glory').
εἰρήνη|eirene|noun (f.)|G1515|92|Peace, wholeness, harmony, reconciliation, well-being.|John 14:27; Rom 5:1; Phil 4:7; Eph 2:14–17; Num 6:26 (LXX)|Translates Hebrew shalom.
χαρά|chara|noun (f.)|G5479|59|Joy, gladness, deep delight.|Luke 2:10; John 15:11; Gal 5:22; Phil 4:4; Heb 12:2|Cognate with charis ('grace') and chairo ('rejoice').
ἐλπίς|elpis|noun (f.)|G1680|53|Hope, confident expectation, sure trust in what is promised.|Rom 5:2–5; Rom 8:24–25; 1 Cor 13:13; Heb 6:19; 1 Pet 1:3|Stronger than modern English 'wishful thinking'.
κύριος|kyrios|noun (m.)|G2962|717|Lord, master, owner, sovereign — standard LXX rendering of the Tetragrammaton YHWH.|Matt 7:21; John 20:28; Rom 10:9; Phil 2:11; Deut 6:4 (LXX)|Also transliterated 'kurios'; central title in early Christian confession.
χριστός|christos|noun / adj.|G5547|529|Anointed One, Messiah (literally 'anointed with oil').|Matt 16:16; John 1:41; Acts 2:36; Rom 8:1; Ps 2:2 (LXX)|Direct Greek translation of Hebrew Mashiach ('Messiah').
θεός|theos|noun (m.)|G2316|1317|God, deity, the One Creator.|Gen 1:1 (LXX); John 1:1; John 3:16; Rom 8:31; 1 John 4:8|Root of 'theology', 'monotheism'.
ψυχή|psyche|noun (f.)|G5590|103|Soul, living being, self, inner life, breath-life.|Matt 10:28; Matt 16:26; Mark 12:30; 1 Thess 5:23; Gen 2:7 (LXX)|Translates Hebrew nephesh; root of 'psychology'.
σάρξ|sarx|noun (f.)|G4561|147|Flesh, physical body, mortal human nature, or fallen self-reliance (in Paul).|John 1:14; Rom 8:3–13; Gal 5:16–19; 1 John 4:2|Translates Hebrew basar.
σῶμα|soma|noun (n.)|G4983|142|Body, physical organism, corporate body (e.g. Body of Christ).|Matt 26:26; Rom 12:1–5; 1 Cor 12:12–27; 1 Cor 15:44|Root of 'somatic', 'psychosomatic'.
αἷμα|haima|noun (n.)|G129|97|Blood, life-blood, sacrificial covenant ratification.|Matt 26:28; Rom 3:25; Eph 1:7; Heb 9:22; Exod 24:8 (LXX)|Root of 'haematology'.
σταυρός|stauros|noun (m.)|G4716|27|Cross, execution stake; emblem of sacrificial discipleship.|Matt 16:24; 1 Cor 1:17–18; Gal 6:14; Phil 2:8; Col 1:20|Literally an upright wooden stake / Roman crossbeam.
ἀνάστασις|anastasis|noun (f.)|G386|42|Resurrection, rising up again from the dead.|John 11:25; Acts 4:2; Rom 6:5; 1 Cor 15:12–42; Phil 3:10|ana- ('up/again') + histemi ('stand').
διαθήκη|diatheke|noun (f.)|G1242|33|Covenant, testament, binding sovereign disposition or will.|Matt 26:28; Luke 22:20; 2 Cor 3:6; Heb 8:6–13; Jer 31:31 (LXX)|Translates Hebrew berit ('covenant'); source of 'Old/New Testament'.
νόμος|nomos|noun (m.)|G3551|194|Law, Torah, principle, custom, Mosaic instruction.|Matt 5:17–18; John 1:17; Rom 3:20–31; Gal 3:24; Ps 1:2 (LXX)|Standard LXX rendering of Hebrew Torah ('instruction/law').
ἁμαρτία|hamartia|noun (f.)|G266|173|Sin, missing the mark, moral failure, alienation from God.|John 1:29; Rom 3:23; Rom 6:23; 1 John 1:7–9; Ps 51:2 (LXX)|Originally an archery/target metaphor ('missing the mark').
ἄφεσις|aphesis|noun (f.)|G859|17|Forgiveness, release, pardon, liberation from debt or captivity.|Matt 26:28; Luke 4:18; Acts 2:38; Eph 1:7; Lev 25:10 (LXX)|Also used for the Year of Jubilee debt-release in the LXX!
βάπτισμα|baptisma|noun (n.)|G908|19|Baptism, immersion, ceremonial washing of initiation.|Matt 3:7; Matt 28:19; Rom 6:4; Eph 4:5; 1 Pet 3:21|From baptizo ('dip/immerse').
κοινωνία|koinonia|noun (f.)|G2842|19|Fellowship, communion, partnership, shared participation, generous sharing.|Acts 2:42; 1 Cor 1:9; 2 Cor 13:14; Phil 1:5; 1 John 1:3–7|From koinos ('common/shared' — same root as Koine Greek!).
διακονία|diakonia|noun (f.)|G1248|34|Service, ministry, practical table-service, relief aid.|Acts 6:1–4; Rom 12:7; 2 Cor 5:18; Eph 4:12|Root of English 'deacon'.
ἀπόστολος|apostolos|noun (m.)|G652|80|Apostle, commissioned envoy, authorised messenger sent on a mission.|Luke 6:13; Rom 1:1; 1 Cor 15:9; Eph 2:20; Heb 3:1|apo- ('from') + stello ('send').
μαθητής|mathetes|noun (m.)|G3101|261|Disciple, learner, apprentice following a master’s way of life.|Matt 28:19; Luke 14:26–27; John 8:31; Acts 11:26|From manthano ('learn'); cognate with 'mathematics'.
προφήτης|prophetes|noun (m.)|G4396|144|Prophet, spokesperson speaking forth God’s word (not merely predicting the future).|Matt 11:9; Luke 24:25–27; Eph 2:20; Heb 1:1; Deut 18:15 (LXX)|pro- ('forth/before') + phemi ('speak'); renders Hebrew nabi.
ἄγγελος|angelos|noun (m.)|G32|175|Messenger, envoy, heavenly angel.|Matt 1:20; Luke 2:9–13; Heb 1:14; Rev 1:1; Ps 91:11 (LXX)|Translates Hebrew malak ('messenger').
παράκλητος|parakletos|noun (m.)|G3875|5|Advocate, Comforter, Helper, Counsellor called alongside.|John 14:16; John 14:26; John 15:26; John 16:7; 1 John 2:1|para- ('alongside') + kaleo ('call'); exclusively Johannine in the NT.
σοφία|sophia|noun (f.)|G4678|51|Wisdom, practical and spiritual insight, skill in living.|1 Cor 1:18–30; Jas 1:5; Jas 3:17; Col 2:3; Prov 1:2 (LXX)|Translates Hebrew chokmah; root of 'philosophy'.
γνῶσις|gnosis|noun (f.)|G1108|29|Knowledge, experiential understanding, insight.|Luke 1:77; Rom 11:33; 1 Cor 8:1; 2 Cor 4:6; 2 Pet 3:18|Later adopted by Gnostic movements; root of 'agnostic', 'diagnosis'.
μυστήριον|mysterion|noun (n.)|G3466|28|Mystery, divine secret once hidden and now revealed.|Mark 4:11; Rom 16:25; 1 Cor 15:51; Eph 1:9; Col 1:26–27|In the NT means 'revealed secret', not 'unsolvable riddle'.
ἀποκάλυψις|apokalypsis|noun (f.)|G602|18|Revelation, unveiling, uncovering of divine reality.|Rev 1:1; Rom 8:19; Gal 1:12; 1 Pet 1:7; 1 Pet 1:13|apo- ('away') + kalypto ('veil/cover'); source of 'Apocalypse'.
παρουσία|parousia|noun (f.)|G3952|24|Presence, arrival, royal coming (especially Christ’s return).|Matt 24:3; Matt 24:27; 1 Cor 15:23; 1 Thess 4:15; 2 Pet 3:4|Used in Koine papyri for the formal state visit of a king or emperor.
αἰών|aion|noun (m.)|G165|122|Age, era, epoch, eternity, the present age or age to come.|Matt 13:39; Matt 28:20; Rom 12:2; Gal 1:4; Heb 1:2|Root of English 'aeon / eon'; renders Hebrew olam.
αἰώνιος|aionios|adjective|G166|71|Eternal, everlasting, belonging to the age to come.|John 3:16; John 17:3; Rom 6:23; 2 Cor 4:18; Heb 9:12|Qualitative ('life of the coming age') as well as enduring.
κόσμος|kosmos|noun (m.)|G2889|186|World, ordered universe, humanity, or worldly system.|John 1:10; John 3:16; 1 John 2:15–17; Rom 1:20|Literally 'order / adornment'; root of 'cosmos' and 'cosmetic'.
οὐρανός|ouranos|noun (m.)|G3772|273|Heaven, sky, realm of God’s dwelling.|Matt 5:3; Matt 6:9; Acts 1:11; Rev 21:1; Gen 1:1 (LXX)|Plural ouranoi mirrors Hebrew shamayim.
γῆ|ge|noun (f.)|G1093|250|Earth, land, ground, soil, region.|Matt 5:5; Matt 6:10; Rev 21:1; Gen 1:1 (LXX)|Root of 'geography', 'geology'.
καρδία|kardia|noun (f.)|G2588|156|Heart — seat of thought, will, conscience, and affection.|Matt 5:8; Matt 6:21; Rom 10:9–10; Phil 4:7; Prov 4:23 (LXX)|Translates Hebrew lev; root of 'cardiac'.
νοῦς|nous|noun (m.)|G3563|24|Mind, intellect, moral understanding, perception.|Rom 12:2; 1 Cor 2:16; Phil 4:7; Eph 4:23|Transformed in metanoia ('change of mind').
δύναμις|dynamis|noun (f.)|G1411|119|Power, strength, mighty work, miracle, capability.|Acts 1:8; Rom 1:16; 1 Cor 1:18; 2 Cor 12:9; Eph 3:20|Root of 'dynamic' and 'dynamite'.
ἐξουσία|exousia|noun (f.)|G1849|102|Authority, right, delegated jurisdiction, power to act.|Matt 28:18; Mark 1:22; John 1:12; Rom 13:1|Distinct from dynamis (raw power): exousia is lawful authority.
σημεῖον|semeion|noun (n.)|G4592|77|Sign, attesting miracle, marker pointing to deeper meaning.|John 2:11; John 20:30–31; Matt 12:38–39; Acts 2:22|John’s preferred word for Jesus’ miracles ('signs').
μαρτυρία|martyria|noun (f.)|G3141|37|Witness, testimony, faithful attestation.|John 1:7; John 21:24; 1 John 5:9–11; Rev 1:2; Rev 12:11|Cognate with martys ('witness' → English 'martyr').
προσευχή|proseuche|noun (f.)|G4335|36|Prayer, devout address to God, place of prayer.|Matt 21:13; Acts 2:42; Phil 4:6; Jas 5:17|Standard NT noun for prayer.
εὐχαριστία|eucharistia|noun (f.)|G2169|15|Thanksgiving, gratitude, the Eucharist.|1 Cor 14:16; 2 Cor 4:15; Phil 4:6; 1 Tim 4:3–4; Rev 7:12|eu- ('well') + charis ('grace/favour').
λατρεία|latreia|noun (f.)|G2999|5|Worship, sacred service, liturgical devotion.|Rom 9:4; Rom 12:1; John 16:2; Heb 9:1; Heb 9:6|From latreuo ('serve/worship').
θυσία|thysia|noun (f.)|G2378|28|Sacrifice, offering.|Rom 12:1; Eph 5:2; Heb 10:12; 1 Pet 2:5; Ps 51:17 (LXX)|Used both of temple offerings and spiritual self-offering.
ἱερεύς|hiereus|noun (m.)|G2409|31|Priest, temple officiant.|Heb 7:1–28; 1 Pet 2:9; Rev 1:6; Exod 19:6 (LXX)|Translates Hebrew kohen.
ναός|naos|noun (m.)|G3485|45|Inner sanctuary, shrine, temple (distinct from hieron, the whole temple complex).|John 2:19–21; 1 Cor 3:16–17; 1 Cor 6:19; Rev 21:22|Used by Paul for the community and believer as God’s dwelling.
ἔθνος|ethnos|noun (n.)|G1484|162|Nation, people group; in plural (ta ethne), the Gentiles / all nations.|Matt 28:19; Luke 2:32; Rom 1:5; Gal 3:8; Rev 7:9|Translates Hebrew goyim; root of 'ethnic'.
λαός|laos|noun (m.)|G2992|142|People, covenant community (distinct from ochlos, crowd).|Matt 1:21; Luke 2:10; 1 Pet 2:9–10; Rev 21:3; Exod 19:5 (LXX)|Root of 'laity'.
ἀδελφός|adelphos|noun (m.)|G80|343|Brother, sibling, fellow believer (plural adelphoi often 'brothers and sisters').|Matt 23:8; Rom 8:29; 1 John 3:14; Heb 2:11|a- ('same') + delphys ('womb'); root of 'Philadelphia'.
πατήρ|pater|noun (m.)|G3962|413|Father, ancestor, Heavenly Father.|Matt 6:9; John 14:6–9; Rom 8:15; Eph 4:6|Paired with Aramaic Abba in Mark 14:36 and Rom 8:15.
υἱός|huios|noun (m.)|G5207|377|Son, descendant, heir.|Matt 3:17; John 3:16; Rom 8:14; Gal 4:4–7; Heb 1:2|Also in 'Son of Man' (ho huios tou anthropou, Dan 7:13).
ἀμνός|amnos|noun (m.)|G286|4|Lamb (especially the sacrificial Lamb of God).|John 1:29; John 1:36; Acts 8:32; 1 Pet 1:19; Isa 53:7 (LXX)|Distinct from arnion (used 29 times in Revelation).
ποιμήν|poimen|noun (m.)|G4166|18|Shepherd, pastor, caretaker of a flock.|John 10:11–16; Luke 2:8; Eph 4:11; Heb 13:20; 1 Pet 2:25; Ps 23:1 (LXX)|Source of pastoral imagery across Scripture.
ἄρτος|artos|noun (m.)|G740|97|Bread, loaf, daily sustenance.|Matt 4:4; Matt 6:11; Matt 26:26; John 6:35; 1 Cor 10:16–17|Central to the Lord’s Prayer and Last Supper.
ὕδωρ|hydor|noun (n.)|G5204|76|Water, living water.|John 4:10–14; John 7:38; Rev 22:1; Rev 22:17; Isa 55:1 (LXX)|Rough breathing gives English 'hydro-'.
ὁδός|hodos|noun (f.)|G3598|101|Way, road, path, journey — early name for the Christian movement ('The Way').|John 14:6; Acts 9:2; Acts 19:9; Acts 24:14; Isa 40:3 (LXX)|Rough breathing gives 'exodus', 'method'.
ἄμπελος|ampelos|noun (f.)|G288|9|Vine, grapevine.|John 15:1–5; Matt 26:29; Jas 3:12; Ps 80:8 (LXX)|Israel / Christ metaphor in John 15.
καρπός|karpos|noun (m.)|G2590|66|Fruit, harvest, visible outcome of character.|Matt 7:16–20; John 15:2–8; Gal 5:22; Eph 5:9; Ps 1:3 (LXX)|Singular 'fruit of the Spirit' in Gal 5:22.
θάνατος|thanatos|noun (m.)|G2288|120|Death, mortality, spiritual separation.|Rom 6:23; 1 Cor 15:26; 1 Cor 15:54–55; Rev 21:4|Root of 'euthanasia'.
κρίσις|krisis|noun (f.)|G2920|47|Judgement, discernment, decisive verdict.|John 5:22–24; Heb 9:27; Matt 12:20; Jas 2:13|Root of English 'crisis' and 'critic'.
ἅγιος|hagios|adjective|G40|233|Holy, consecrated, set apart; in plural (hoi hagioi), 'the saints'.|1 Pet 1:15–16; Rom 1:7; Eph 1:1; Rev 4:8; Isa 6:3 (LXX)|Translates Hebrew qadosh.
ἀμήν|amen|particle|G281|129|Amen, truly, surely, so be it.|Matt 5:18; John 3:3; 2 Cor 1:20; Rev 22:20–21; Num 5:22 (LXX)|Greek transliteration of Hebrew amen ('firm/faithful').
ὡσαννά|hosanna|interjection|G5614|6|Hosanna! Literally 'Save now, we pray!' (acclamation of praise).|Matt 21:9; Mark 11:9–10; John 12:13; Ps 118:25 (LXX)|From Hebrew hoshi'a-na.
μαραναθά|maranatha|interjection|G3134|1|Aramaic liturgical cry in Koine script: 'Our Lord, come!' (or 'Our Lord has come').|1 Cor 16:22; cf. Rev 22:20|Preserved untranslated in Paul’s Greek letter to Corinth.
ἀββά|abba|noun (m.)|G5|3|Aramaic affectionate term 'Father / Papa', paired with Greek ho pater.|Mark 14:36; Rom 8:15; Gal 4:6|Shows bilingual Aramaic–Koine world of the first century.
κένωσις|kenosis|noun (f.)|G2758|5|Self-emptying, voluntary humility (from verb kenoo, 'empty oneself').|Phil 2:7; Rom 4:14; 1 Cor 1:17|Key Christological term in Philippians 2:5–11.
θεόπνευστος|theopneustos|adjective|G2315|1|God-breathed, inspired by God (hapax legomenon in the NT).|2 Tim 3:16|theos ('God') + pneo ('breathe') — coined compound!
ἐπιούσιος|epiousios|adjective|G1967|2|Daily / sufficient for today / for the coming day (Lord’s Prayer hapax).|Matt 6:11; Luke 11:3|Famous rare word found almost exclusively in the Lord’s Prayer.
ὑπόστασις|hypostasis|noun (f.)|G5287|5|Substance, assurance, underlying reality, exact imprint/person.|Heb 1:3; Heb 11:1; Heb 3:14; 2 Cor 9:4|Later central term in Nicene/Cappadocian theology.
μεταμόρφωσις|metamorphosis|noun (f.)|G3339|4|Transfiguration, inward transformation (from verb metamorphoo).|Matt 17:2; Mark 9:2; Rom 12:2; 2 Cor 3:18|meta- ('change') + morphe ('form').
σκάνδαλον|skandalon|noun (n.)|G4625|15|Stumbling block, trap-stick, cause of offence or downfall.|Matt 16:23; Rom 9:33; 1 Cor 1:23; 1 Pet 2:8|Root of English 'scandal'.
ὑπομονή|hypomone|noun (f.)|G5281|32|Steadfast endurance, patient perseverance under pressure.|Rom 5:3–4; Heb 12:1; Jas 1:3–4; Rev 1:9|hypo- ('under') + meno ('remain/abide').
παρρησία|parrhesia|noun (f.)|G3954|31|Boldness, frankness, confident open speech.|Acts 4:13; Acts 4:29; Eph 3:12; Heb 4:16; 1 John 4:17|pan ('all') + rhesis ('speech').
μακάριος|makarios|adjective|G3107|50|Blessed, deeply fortunate, flourishing (opening word of the Beatitudes).|Matt 5:3–11; Luke 6:20–22; Rev 1:3; Ps 1:1 (LXX)|Translates Hebrew ashrei.
σπλαγχνίζομαι|splagchnizomai|verb|G4697|12|To be moved with deep gut-level compassion and mercy.|Matt 9:36; Matt 14:14; Mark 1:41; Luke 10:33; Luke 15:20|From splagchna ('inward parts/viscera'); used of Jesus & the Good Samaritan.
`

// Compact pipe-delimited Coptic Greek lexicon (Sahidic & Bohairic).
// Format: coptic|transliteration|dialect|origin|pos|definition|bible_verses|notes
const seedCopticData = `
ⲛⲟⲩⲧⲉ|noute|Sahidic / Bohairic|Egyptian (Demotic)|noun (m.)|God, deity (from Ancient Egyptian ntr; Bohairic ⲫⲛⲟⲩϯ / phnouti).|John 1:1 (Sahidic); Matt 6:9; Gen 1:1|One of the core native Egyptian words retained alongside Greek loanwords.
ⲡⲛⲉⲩⲙⲁ|pneuma|Sahidic / Bohairic|Greek Loanword|noun (m.)|Spirit, Holy Spirit, wind (borrowed directly from Koine πνεῦμα).|John 3:5–8; John 4:24; Rom 8:9|Frequently abbreviated with a supralinear nomen sacrum bar (ⲡ̄ⲛ̄ⲁ̄).
ⲗⲟⲅⲟⲥ|logos|Sahidic / Bohairic|Greek Loanword|noun (m.)|Word, speech, reason (borrowed from Koine λόγος; native synonym ϣⲁϫⲉ).|John 1:1–14; Heb 4:12|John 1:1 Sahidic: ϩⲛ̄ ⲧⲉϩⲟⲩⲉⲓⲧⲉ ⲛⲉϥϣⲟⲟⲡ ⲛ̄ϭⲓ ⲡϣⲁϫⲉ (using native ϣⲁϫⲉ!).
ⲁⲅⲁⲡⲏ|agape|Sahidic / Bohairic|Greek Loanword|noun (f.)|Love, divine charity (borrowed from Koine ἀγάπη).|1 Cor 13:1–13; 1 John 4:8|Paired with native Egyptian verb ⲙⲉ ('to love').
ⲭⲁⲣⲓⲥ|charis|Sahidic / Bohairic|Greek Loanword|noun (f.)|Grace, favour, gift (Greek loanword; native Sahidic synonym ϩⲙⲟⲧ).|Eph 2:8; John 1:14|Coptic translators freely alternated Greek ⲭⲁⲣⲓⲥ and Egyptian ϩⲙⲟⲧ.
ϩⲙⲟⲧ|hmot|Sahidic / Bohairic|Egyptian (Demotic)|noun (m.)|Grace, favour, gratitude, gift.|John 1:14–17; Rom 3:24; 2 Cor 12:9|Uses Demotic-derived letter ϩ (hori, /h/).
ⲡⲓⲥⲧⲓⲥ|pistis|Sahidic / Bohairic|Greek Loanword|noun (f.)|Faith, trust, faithfulness (from Koine πίστις).|Heb 11:1; Rom 1:17; Gal 2:20|Ubiquitous across both Sahidic and Bohairic NT manuscripts.
ⲉⲕⲕⲗⲏⲥⲓⲁ|ekklesia|Sahidic / Bohairic|Greek Loanword|noun (f.)|Church, assembly, congregation (from Koine ἐκκλησία).|Matt 16:18; Acts 2:47; 1 Cor 1:2|Retained directly in Coptic Orthodox liturgy today.
ⲭⲣⲓⲥⲧⲟⲥ|christos|Sahidic / Bohairic|Greek Loanword|noun (m.)|Christ, Anointed One (from Koine χριστός; nomen sacrum ⲭ̄ⲥ̄).|Matt 16:16; Mark 1:1; Rom 8:1|Written with supralinear bar in ancient manuscripts.
ϫⲟⲉⲓⲥ|joeis|Sahidic|Egyptian (Demotic)|noun (m.)|Lord, master (Bohairic: ϭⲟⲓⲥ / chois; nomen sacrum ⲡ̄ϫ̄ⲥ̄ / ⲡ̄ϭ̄ⲥ̄).|John 20:28; Rom 10:9; Phil 2:11|Uses Demotic letter ϫ (janja) in Sahidic and ϭ (chima) in Bohairic.
ϭⲟⲓⲥ|chois|Bohairic|Egyptian (Demotic)|noun (m.)|Lord, master (Bohairic Coptic Orthodox liturgical form of Sahidic ϫⲟⲉⲓⲥ).|Matt 7:21; Luke 2:11; Phil 2:11|Heard constantly in Bohairic liturgy ('Pchois').
ⲣⲱⲙⲉ|rome|Sahidic|Egyptian (Demotic)|noun (m.)|Human being, person, man (Bohairic: ⲣⲱⲙⲓ / romi; Egyptian rmṯ).|Gen 1:26; Matt 4:4; John 1:4|Direct descendant of Ancient Egyptian hieroglyphic rmṯ.
ⲱⲛϩ|onh|Sahidic|Egyptian (Demotic)|noun / verb|Life, to live (Bohairic: ⲱⲛϧ / onkh — direct descendant of Egyptian ꜥnḫ 'ankh'!).|John 1:4; John 10:10; John 14:6|Literally the living Coptic continuation of the Egyptian 'ankh' (☥)!
ⲟⲩⲟⲉⲓⲛ|ouoein|Sahidic|Egyptian (Demotic)|noun (m.)|Light, radiance (Bohairic: ⲟⲩⲱⲓⲛⲓ / ouoini).|John 1:4–9; John 8:12; Matt 5:14|Direct descendant of Ancient Egyptian wbn ('shine/rise').
ⲙⲉ|me|Sahidic|Egyptian (Demotic)|noun (f.) / verb|Truth (Bohairic: ⲙⲉⲑⲙⲏⲓ) / to love (from Egyptian mꜣꜥt 'Ma'at'!).|John 8:32; John 14:6; 1 John 4:8|Noun 'truth' descends directly from Ancient Egyptian Ma'at!
ϩⲏⲧ|het|Sahidic / Bohairic|Egyptian (Demotic)|noun (m.)|Heart, mind, understanding (Egyptian ḥꜣty).|Matt 5:8; Rom 10:9; Phil 4:7|Uses Demotic letter ϩ (hori).
ⲯⲩⲭⲏ|psyche|Sahidic / Bohairic|Greek Loanword|noun (f.)|Soul, living self (from Koine ψυχή).|Matt 10:28; Matt 16:26; Mark 12:30|Standard across Biblical and Nag Hammadi Coptic texts.
ⲥⲁⲣⲝ|sarx|Sahidic / Bohairic|Greek Loanword|noun (f.)|Flesh, mortal nature (from Koine σάρξ).|John 1:14; Rom 8:3; Gal 5:16|Borrowed directly from Koine Greek.
ⲥⲱⲙⲁ|soma|Sahidic / Bohairic|Greek Loanword|noun (m.)|Body, corporate body (from Koine σῶμα).|Matt 26:26; Rom 12:1; 1 Cor 12:12|Borrowed directly from Koine Greek.
ⲥⲛⲟϥ|snof|Sahidic / Bohairic|Egyptian (Demotic)|noun (m.)|Blood (Egyptian snf; uses Demotic letter ϥ fai).|Matt 26:28; Eph 1:7; Heb 9:22|Demonstrates Demotic ϥ (/f/) in everyday Coptic vocabulary.
ⲥⲧⲁⲩⲣⲟⲥ|stauros|Sahidic / Bohairic|Greek Loanword|noun (m.)|Cross (from Koine σταυρός).|Matt 16:24; 1 Cor 1:18; Phil 2:8|Often written with staurogram ligature in early Egyptian papyri.
ⲁⲛⲁⲥⲧⲁⲥⲓⲥ|anastasis|Sahidic / Bohairic|Greek Loanword|noun (f.)|Resurrection (from Koine ἀνάστασις).|John 11:25; 1 Cor 15:12|Central Paschal liturgical term.
ⲉⲩⲁⲅⲅⲉⲗⲓⲟⲛ|euangelion|Sahidic / Bohairic|Greek Loanword|noun (m.)|Gospel, good news (from Koine εὐαγγέλιον).|Mark 1:1; Rom 1:16|Used in Coptic Gospel titles (e.g. Gospel of Thomas / John).
ⲁⲡⲟⲥⲧⲟⲗⲟⲥ|apostolos|Sahidic / Bohairic|Greek Loanword|noun (m.)|Apostle, envoy (from Koine ἀπόστολος).|Luke 6:13; Rom 1:1|Standard Greek loanword in Coptic.
ⲁⲅⲅⲉⲗⲟⲥ|angelos|Sahidic / Bohairic|Greek Loanword|noun (m.)|Angel, messenger (from Koine ἄγγελος).|Matt 1:20; Luke 2:9|Double gamma ⲅⲅ pronounced /ng/ just as in Greek.
ⲡⲉ|pe|Sahidic|Egyptian (Demotic)|noun (f.)|Heaven, sky (Bohairic: ⲫⲉ / phe; Egyptian pt).|Matt 6:9; Gen 1:1|Also used in plural ⲙ̄ⲡⲏⲩⲉ ('the heavens').
ⲕⲁϩ|kah|Sahidic|Egyptian (Demotic)|noun (m.)|Earth, land, soil (Bohairic: ⲕⲁϩⲓ / kahi).|Gen 1:1; Matt 5:5; Matt 6:10|Contrast with Greek loanword ⲕⲟⲥⲙⲟⲥ ('world').
ⲙⲟⲟⲩ|moou|Sahidic|Egyptian (Demotic)|noun (m.)|Water (Bohairic: ⲙⲱⲟⲩ / moou; Egyptian mw).|John 4:10–14; Rev 22:1|Direct descendant of Ancient Egyptian water-ripple hieroglyph mw.
ⲟⲉⲓⲕ|oeik|Sahidic|Egyptian (Demotic)|noun (m.)|Bread, loaf (Bohairic: ⲱⲓⲕ / oik).|Matt 6:11; Matt 26:26; John 6:35|Native Egyptian word used in the Coptic Lord’s Prayer.
ⲣⲁⲛ|ran|Sahidic / Bohairic|Egyptian (Demotic)|noun (m.)|Name (Egyptian rn).|Matt 6:9; John 1:12; Phil 2:9|Descends directly from Ancient Egyptian rn ('name').
ϣⲁϫⲉ|shaje|Sahidic|Egyptian (Demotic)|noun (m.) / verb|Word, speech, to speak (Bohairic: ⲥⲁϫⲓ / saji).|John 1:1 (Sahidic); Matt 4:4|Famous in Sahidic John 1:1 ('In the beginning was the Shaje') and Nag Hammadi openings!
ⲥϩⲁⲓ|shai|Sahidic / Bohairic|Egyptian (Demotic)|verb / noun|To write, scribe, scripture, writing (Egyptian sš).|John 20:31; 2 Tim 3:16|Related to Demotic ϩ (hori).
ϫⲱⲱⲙⲉ|joome|Sahidic|Egyptian (Demotic)|noun (m.)|Book, scroll, codex (Bohairic: ϫⲱⲙ / jom; Egyptian dmꜥ 'papyrus roll').|Luke 4:17; Rev 5:1; Rev 20:12|Coptic scribes pioneered the bound codex (modern book format)!
ⲙⲛⲧⲉⲣⲟ|mntero|Sahidic|Egyptian (Demotic)|noun (f.)|Kingdom, reign (Bohairic: ⲙⲉⲧⲟⲩⲣⲟ / metouro).|Matt 6:10; Matt 6:33; Mark 1:15|Prefix mnt- ('-ness/-dom') + erro ('king', from Egyptian pr-ꜥꜣ 'Pharaoh'!).
ⲉⲓⲣⲏⲛⲏ|eirene|Sahidic / Bohairic|Greek Loanword|noun (f.)|Peace (also spelled ϩⲓⲣⲏⲛⲏ / hirene; from Koine εἰρήνη).|John 14:27; Rom 5:1|Liturgical greeting 'Irene pasi' ('Peace to all').
ⲣⲁϣⲉ|rashe|Sahidic|Egyptian (Demotic)|noun (m.) / verb|Joy, to rejoice (Bohairic: ⲣⲁϣⲓ / rashi).|Luke 2:10; Phil 4:4|Uses Demotic letter ϣ (shai, /ʃ/).
ϩⲉⲗⲡⲓⲥ|helpis|Sahidic / Bohairic|Greek Loanword|noun (f.)|Hope (from Koine ἐλπίς, showing Coptic initial ϩ aspiration).|Rom 5:2; 1 Cor 13:13|Illustrates how Coptic explicitly writes Greek rough-breathing /h/ with ϩ!
ⲛⲟⲃⲉ|nobe|Sahidic|Egyptian (Demotic)|noun (m.)|Sin, fault (Bohairic: ⲛⲟⲃⲓ / nobi).|John 1:29; Rom 3:23|Native Egyptian equivalent of Koine ἁμαρτία.
ⲟⲩϫⲁⲓ|oujai|Sahidic / Bohairic|Egyptian (Demotic)|noun (m.) / verb|Salvation, wholeness, health, to be saved (Egyptian wḏꜣ).|Luke 1:69; Acts 4:12; Rom 1:16|Same ancient root as the Eye of Horus (Wedjat, 'whole/sound')!
ϣⲗⲏⲗ|shlel|Sahidic / Bohairic|Egyptian (Demotic)|verb / noun|To pray, prayer (uses Demotic letter ϣ shai).|Matt 6:5–9; Acts 2:42|Core word of Coptic monastic spirituality.
ⲉⲩⲭⲁⲣⲓⲥⲧⲓⲁ|eucharistia|Sahidic / Bohairic|Greek Loanword|noun (f.)|Thanksgiving, Eucharist (from Koine εὐχαριστία).|1 Cor 14:16; Phil 4:6|Preserved in Coptic liturgy.
ⲁⲙⲏⲛ|amen|Sahidic / Bohairic|Hebrew via Greek|particle|Amen, truly, so be it.|Matt 6:13; Rev 22:20|Shared across Hebrew, Koine Greek, and Coptic.
ⲭⲉⲣⲉ|chere|Sahidic / Bohairic|Greek Loanword|interjection|Hail! Rejoice! Greetings! (from Koine χαῖρε, showing Koine αι -> ε pronunciation!).|Luke 1:28|Proves Koine Greek diphthong αι was already pronounced /e/!
ⲥⲟⲫⲓⲁ|sophia|Sahidic / Bohairic|Greek Loanword|noun (f.)|Wisdom (from Koine σοφία).|1 Cor 1:24; Jas 1:5; Nag Hammadi|Prominent in both Biblical and Egyptian Christian literature.
ⲅⲛⲱⲥⲓⲥ|gnosis|Sahidic / Bohairic|Greek Loanword|noun (f.)|Knowledge, insight (from Koine γνῶσις).|2 Cor 4:6; 2 Pet 3:18; Nag Hammadi|Central to the 1945 Nag Hammadi Sahidic Coptic codices.
ⲕⲟⲥⲙⲟⲥ|kosmos|Sahidic / Bohairic|Greek Loanword|noun (m.)|World, cosmos (from Koine κόσμος).|John 1:10; John 3:16|Borrowed directly from Koine Greek.
ⲁⲓⲱⲛ|aion|Sahidic / Bohairic|Greek Loanword|noun (m.)|Age, eternity, aeon (from Koine αἰών).|Matt 28:20; Rom 12:2|Borrowed directly from Koine Greek.
ⲛⲟⲙⲟⲥ|nomos|Sahidic / Bohairic|Greek Loanword|noun (m.)|Law, Torah (from Koine νόμος).|Matt 5:17; Rom 3:21|Borrowed directly from Koine Greek.
`

func (s *Store) seedKoineAndCoptic() error {
	now := time.Now().UTC().Format(time.RFC3339)

	var kCount int
	if err := s.db.QueryRow(`SELECT COUNT(*) FROM koine_lexicon`).Scan(&kCount); err == nil && kCount == 0 {
		tx, err := s.db.Begin()
		if err == nil {
			stmt, perr := tx.Prepare(`INSERT OR IGNORE INTO koine_lexicon (greek, greek_plain, transliteration, part_of_speech, strongs, definition, bible_verses, nt_occurrences, notes, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
			if perr == nil {
				for _, raw := range strings.Split(seedKoineData, "\n") {
					line := strings.TrimSpace(raw)
					if line == "" || strings.HasPrefix(line, "#") {
						continue
					}
					parts := strings.Split(line, "|")
					if len(parts) < 7 {
						continue
					}
					gr := strings.TrimSpace(parts[0])
					tr := strings.TrimSpace(parts[1])
					pos := strings.TrimSpace(parts[2])
					strg := strings.TrimSpace(parts[3])
					ntCnt := 0
					_, _ = fmt.Sscanf(strings.TrimSpace(parts[4]), "%d", &ntCnt)
					def := strings.TrimSpace(parts[5])
					verses := strings.TrimSpace(parts[6])
					notes := ""
					if len(parts) >= 8 {
						notes = strings.TrimSpace(parts[7])
					}
					_, _ = stmt.Exec(gr, StripGreekDiacritics(gr), tr, pos, strg, def, verses, ntCnt, notes, now)
				}
				_ = stmt.Close()
			}
			_ = tx.Commit()
		}
	}

	var cCount int
	if err := s.db.QueryRow(`SELECT COUNT(*) FROM coptic_lexicon`).Scan(&cCount); err == nil && cCount == 0 {
		tx, err := s.db.Begin()
		if err == nil {
			stmt, perr := tx.Prepare(`INSERT OR IGNORE INTO coptic_lexicon (coptic, transliteration, dialect, origin, part_of_speech, definition, bible_verses, notes, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`)
			if perr == nil {
				for _, raw := range strings.Split(seedCopticData, "\n") {
					line := strings.TrimSpace(raw)
					if line == "" || strings.HasPrefix(line, "#") {
						continue
					}
					parts := strings.Split(line, "|")
					if len(parts) < 7 {
						continue
					}
					cop := strings.TrimSpace(parts[0])
					tr := strings.TrimSpace(parts[1])
					dia := strings.TrimSpace(parts[2])
					orig := strings.TrimSpace(parts[3])
					pos := strings.TrimSpace(parts[4])
					def := strings.TrimSpace(parts[5])
					verses := strings.TrimSpace(parts[6])
					notes := ""
					if len(parts) >= 8 {
						notes = strings.TrimSpace(parts[7])
					}
					_, _ = stmt.Exec(cop, tr, dia, orig, pos, def, verses, notes, now)
				}
				_ = stmt.Close()
			}
			_ = tx.Commit()
		}
	}
	return nil
}

// LookupKoineWord finds an exact Koine term by Greek (polytonic/monotonic/plain), Latin transliteration (e.g. "pneuma"), or Strong's number.
func (s *Store) LookupKoineWord(word string) (KoineEntry, bool) {
	if s == nil || s.db == nil {
		return KoineEntry{}, false
	}
	q := strings.TrimSpace(word)
	if q == "" {
		return KoineEntry{}, false
	}
	plain := StripGreekDiacritics(q)
	var e KoineEntry
	err := s.db.QueryRow(`
		SELECT id, greek, greek_plain, transliteration, part_of_speech, strongs, definition, bible_verses, nt_occurrences, notes
		FROM koine_lexicon
		WHERE LOWER(transliteration) = LOWER(?) OR greek = ? OR greek_plain = ? OR UPPER(strongs) = UPPER(?)
		LIMIT 1`, q, q, plain, q).
		Scan(&e.ID, &e.Greek, &e.GreekPlain, &e.Transliteration, &e.PartOfSpeech, &e.Strongs, &e.Definition, &e.BibleVerses, &e.NTOccurrences, &e.Notes)
	if err != nil {
		return KoineEntry{}, false
	}
	return e, true
}

// SearchKoineLexicon searches Koine Greek terms across Greek script, transliteration, Strong's, definition, and Bible verse cross-references.
func (s *Store) SearchKoineLexicon(query string) ([]KoineEntry, error) {
	if s == nil || s.db == nil {
		return []KoineEntry{}, nil
	}
	q := strings.TrimSpace(query)
	var rows interface {
		Next() bool
		Scan(...any) error
		Close() error
	}
	var err error
	if q == "" {
		rows, err = s.db.Query(`
			SELECT id, greek, greek_plain, transliteration, part_of_speech, strongs, definition, bible_verses, nt_occurrences, notes
			FROM koine_lexicon
			ORDER BY nt_occurrences DESC, transliteration ASC
			LIMIT 300`)
	} else {
		like := "%" + strings.ToLower(q) + "%"
		plainLike := "%" + StripGreekDiacritics(q) + "%"
		rows, err = s.db.Query(`
			SELECT id, greek, greek_plain, transliteration, part_of_speech, strongs, definition, bible_verses, nt_occurrences, notes
			FROM koine_lexicon
			WHERE LOWER(transliteration) LIKE ?
			   OR greek LIKE ?
			   OR greek_plain LIKE ?
			   OR LOWER(strongs) LIKE ?
			   OR LOWER(definition) LIKE ?
			   OR LOWER(bible_verses) LIKE ?
			   OR LOWER(notes) LIKE ?
			ORDER BY (LOWER(transliteration) = LOWER(?)) DESC, nt_occurrences DESC, transliteration ASC
			LIMIT 300`, like, "%"+q+"%", plainLike, like, like, like, like, q)
	}
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := make([]KoineEntry, 0, 64)
	for rows.Next() {
		var e KoineEntry
		if rows.Scan(&e.ID, &e.Greek, &e.GreekPlain, &e.Transliteration, &e.PartOfSpeech, &e.Strongs, &e.Definition, &e.BibleVerses, &e.NTOccurrences, &e.Notes) == nil {
			out = append(out, e)
		}
	}
	return out, nil
}

// SaveKoineEntry inserts or updates an entry in koine_lexicon.
func (s *Store) SaveKoineEntry(e KoineEntry) (KoineEntry, error) {
	now := time.Now().UTC().Format(time.RFC3339)
	e.Greek = strings.TrimSpace(e.Greek)
	e.Transliteration = strings.TrimSpace(e.Transliteration)
	if e.Greek == "" && e.Transliteration == "" {
		return e, fmt.Errorf("greek term or transliteration is required")
	}
	if e.Greek == "" {
		e.Greek = e.Transliteration
	}
	e.GreekPlain = StripGreekDiacritics(e.Greek)
	if e.PartOfSpeech == "" {
		e.PartOfSpeech = "noun"
	}
	if e.ID > 0 {
		_, err := s.db.Exec(`
			UPDATE koine_lexicon
			SET greek=?, greek_plain=?, transliteration=?, part_of_speech=?, strongs=?, definition=?, bible_verses=?, nt_occurrences=?, notes=?, updated_at=?
			WHERE id=?`,
			e.Greek, e.GreekPlain, e.Transliteration, e.PartOfSpeech, e.Strongs, e.Definition, e.BibleVerses, e.NTOccurrences, e.Notes, now, e.ID)
		return e, err
	}
	res, err := s.db.Exec(`
		INSERT INTO koine_lexicon (greek, greek_plain, transliteration, part_of_speech, strongs, definition, bible_verses, nt_occurrences, notes, updated_at)
		VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
		ON CONFLICT(greek) DO UPDATE SET
			greek_plain=excluded.greek_plain,
			transliteration=excluded.transliteration,
			part_of_speech=excluded.part_of_speech,
			strongs=excluded.strongs,
			definition=excluded.definition,
			bible_verses=excluded.bible_verses,
			nt_occurrences=excluded.nt_occurrences,
			notes=excluded.notes,
			updated_at=excluded.updated_at`,
		e.Greek, e.GreekPlain, e.Transliteration, e.PartOfSpeech, e.Strongs, e.Definition, e.BibleVerses, e.NTOccurrences, e.Notes, now)
	if err == nil {
		if id, ierr := res.LastInsertId(); ierr == nil && id > 0 {
			e.ID = id
		}
	}
	return e, err
}

func (s *Store) DeleteKoineEntry(id int64) error {
	_, err := s.db.Exec(`DELETE FROM koine_lexicon WHERE id = ?`, id)
	return err
}

// LookupCopticWord finds an exact Coptic term by Coptic script or Latin transliteration (e.g. "noute", "shaje").
func (s *Store) LookupCopticWord(word string) (CopticEntry, bool) {
	if s == nil || s.db == nil {
		return CopticEntry{}, false
	}
	q := strings.TrimSpace(word)
	if q == "" {
		return CopticEntry{}, false
	}
	var e CopticEntry
	err := s.db.QueryRow(`
		SELECT id, coptic, transliteration, dialect, origin, part_of_speech, definition, bible_verses, notes
		FROM coptic_lexicon
		WHERE LOWER(transliteration) = LOWER(?) OR coptic = ?
		LIMIT 1`, q, q).
		Scan(&e.ID, &e.Coptic, &e.Transliteration, &e.Dialect, &e.Origin, &e.PartOfSpeech, &e.Definition, &e.BibleVerses, &e.Notes)
	if err != nil {
		return CopticEntry{}, false
	}
	return e, true
}

// SearchCopticLexicon searches Coptic terms across Coptic Unicode, transliteration, dialect, origin, definition, and verses.
func (s *Store) SearchCopticLexicon(query string) ([]CopticEntry, error) {
	if s == nil || s.db == nil {
		return []CopticEntry{}, nil
	}
	q := strings.TrimSpace(query)
	var rows interface {
		Next() bool
		Scan(...any) error
		Close() error
	}
	var err error
	if q == "" {
		rows, err = s.db.Query(`
			SELECT id, coptic, transliteration, dialect, origin, part_of_speech, definition, bible_verses, notes
			FROM coptic_lexicon
			ORDER BY transliteration ASC
			LIMIT 300`)
	} else {
		like := "%" + strings.ToLower(q) + "%"
		rows, err = s.db.Query(`
			SELECT id, coptic, transliteration, dialect, origin, part_of_speech, definition, bible_verses, notes
			FROM coptic_lexicon
			WHERE LOWER(transliteration) LIKE ?
			   OR coptic LIKE ?
			   OR LOWER(dialect) LIKE ?
			   OR LOWER(origin) LIKE ?
			   OR LOWER(definition) LIKE ?
			   OR LOWER(bible_verses) LIKE ?
			   OR LOWER(notes) LIKE ?
			ORDER BY (LOWER(transliteration) = LOWER(?)) DESC, transliteration ASC
			LIMIT 300`, like, "%"+q+"%", like, like, like, like, like, q)
	}
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := make([]CopticEntry, 0, 64)
	for rows.Next() {
		var e CopticEntry
		if rows.Scan(&e.ID, &e.Coptic, &e.Transliteration, &e.Dialect, &e.Origin, &e.PartOfSpeech, &e.Definition, &e.BibleVerses, &e.Notes) == nil {
			out = append(out, e)
		}
	}
	return out, nil
}

// SaveCopticEntry inserts or updates an entry in coptic_lexicon.
func (s *Store) SaveCopticEntry(e CopticEntry) (CopticEntry, error) {
	now := time.Now().UTC().Format(time.RFC3339)
	e.Coptic = strings.TrimSpace(e.Coptic)
	e.Transliteration = strings.TrimSpace(e.Transliteration)
	if e.Coptic == "" && e.Transliteration == "" {
		return e, fmt.Errorf("coptic term or transliteration is required")
	}
	if e.Coptic == "" {
		e.Coptic = e.Transliteration
	}
	if e.Dialect == "" {
		e.Dialect = "Sahidic"
	}
	if e.Origin == "" {
		e.Origin = "Egyptian"
	}
	if e.PartOfSpeech == "" {
		e.PartOfSpeech = "noun"
	}
	if e.ID > 0 {
		_, err := s.db.Exec(`
			UPDATE coptic_lexicon
			SET coptic=?, transliteration=?, dialect=?, origin=?, part_of_speech=?, definition=?, bible_verses=?, notes=?, updated_at=?
			WHERE id=?`,
			e.Coptic, e.Transliteration, e.Dialect, e.Origin, e.PartOfSpeech, e.Definition, e.BibleVerses, e.Notes, now, e.ID)
		return e, err
	}
	res, err := s.db.Exec(`
		INSERT INTO coptic_lexicon (coptic, transliteration, dialect, origin, part_of_speech, definition, bible_verses, notes, updated_at)
		VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
		ON CONFLICT(coptic) DO UPDATE SET
			transliteration=excluded.transliteration,
			dialect=excluded.dialect,
			origin=excluded.origin,
			part_of_speech=excluded.part_of_speech,
			definition=excluded.definition,
			bible_verses=excluded.bible_verses,
			notes=excluded.notes,
			updated_at=excluded.updated_at`,
		e.Coptic, e.Transliteration, e.Dialect, e.Origin, e.PartOfSpeech, e.Definition, e.BibleVerses, e.Notes, now)
	if err == nil {
		if id, ierr := res.LastInsertId(); ierr == nil && id > 0 {
			e.ID = id
		}
	}
	return e, err
}

func (s *Store) DeleteCopticEntry(id int64) error {
	_, err := s.db.Exec(`DELETE FROM coptic_lexicon WHERE id = ?`, id)
	return err
}
