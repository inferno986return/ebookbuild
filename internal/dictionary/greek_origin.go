package dictionary

import (
	"fmt"
	"strings"
)

// greekOriginCurated maps English words of Greek derivation to their Ancient Greek script,
// transliteration, and concise literal gloss.
var greekOriginCurated = map[string]string{
	// Cryptozoology & Mythical Creatures
	"cryptozoology":  "κρυπτός (kryptós, hidden) + ζῷον (zōon, animal) + -λογία (-logía, study of)",
	"cryptozoologist": "κρυπτός (kryptós, hidden) + ζῷον (zōon, animal) + -λόγος (-lógos, scholar)",
	"cryptid":        "κρυπτός (kryptós, hidden/secret)",
	"phoenix":        "φοῖνιξ (phoînix, crimson/purple mythical firebird)",
	"dragon":         "δράκων (drákōn, giant serpent / sharp-sighted watcher)",
	"griffin":        "γρύψ (grýps, curved-beak mythical guardian)",
	"gryphon":        "γρύψ (grýps, curved-beak mythical guardian)",
	"pegasus":        "Πήγασος (Pḗgasos, from πηγή pēgḗ, spring/well)",
	"centaur":        "Κένταυρος (Kéntauros, legendary Thessalian horse-man)",
	"minotaur":       "Μινώταυρος (Minṓtauros, Μίνως Minos + ταῦρος taûros, bull)",
	"sphinx":         "Σφίγξ (Sphínx, from σφίγγω sphíngō, to bind/squeeze)",
	"chimera":        "Χίμαιρα (Chímaira, she-goat / composite fire-breathing monster)",
	"hydra":          "Ὕδρα (Hýdra, water serpent — from ὕδωρ hýdōr, water)",
	"cerberus":       "Κέρβερος (Kérberos, spotted hound of Hades)",
	"basilisk":       "βασιλίσκος (basilískos, 'little king' — from βασιλεύς basileús, king)",
	"gorgon":         "Γοργώ (Gorgṓ, from γοργός gorgós, grim/dreadful)",
	"medusa":         "Μέδουσα (Médousa, 'guardian/protectress' — from μέδω médō)",
	"siren":          "Σειρήν (Seirḗn, enchanting bird-woman of Greek myth)",
	"harpy":          "Ἅρπυια (Hárpyia, 'snatcher' — from ἁρπάζω harpázō, to snatch)",
	"cyclops":        "Κύκλωψ (Kýklōps, κύκλος kýklos, circle + ὤψ ṓps, eye = 'round-eyed')",
	"satyr":          "Σάτυρος (Sátyros, woodland companion of Dionysus)",
	"hippogriff":     "ἵππος (híppos, horse) + γρύψ (grýps, griffin)",
	"hippocampus":    "ἱππόκαμπος (hippókampoѕ, ἵππος horse + κάμπος sea monster)",
	"lycanthrope":    "λυκάνθρωπος (lykánthrōpos, λύκος lýkos, wolf + ἄνθρωπος ánthrōpos, human)",
	"dryad":          "Δρυάς (Dryás, from δρῦς drŷs, oak tree)",
	"naiad":          "Ναϊάς (Naïás, from νάω náō, to flow)",
	"nymph":          "νύμφη (nýmphē, bride / maiden nature spirit)",
	"echidna":        "Ἔχιδνα (Échidna, she-viper)",
	"typhon":         "Τυφῶν (Typhôn, whirlwind / smoking storm giant)",
	"myth":           "μῦθος (mŷthos, speech, story, legend)",
	"mythology":      "μυθολογία (mythología, μῦθος story + -λογία telling/study)",

	// Publishing, Literature & Editorial Classics
	"colophon":     "κολοφών (kolophṓn, summit / finishing touch)",
	"typography":   "τύπος (týpos, impression/type) + γράφω (gráphō, to write)",
	"bibliography": "βιβλίον (biblíon, book) + γράφω (gráphō, to write)",
	"epigraph":     "ἐπιγραφή (epigraphḗ, ἐπί upon + γράφω write = inscription)",
	"prologue":     "πρόλογος (prólogos, πρό before + λόγος speech)",
	"epilogue":     "ἐπίλογος (epílogos, ἐπί upon/after + λόγος speech)",
	"anthology":    "ἀνθολογία (anthología, ἄνθος flower + λέγω gather = 'garland of flowers')",
	"lexicon":      "λεξικόν (lexikón, from λέξις léxis, word/speech)",
	"pseudonym":    "ψευδώνυμος (pseudṓnymos, ψευδής false + ὄνομα name)",
	"orthography":  "ὀρθογραφία (orthographía, ὀρθός correct + γράφω write)",
	"etymology":    "ἐτυμολογία (etymología, ἔτυμος true sense + -λογία study)",
	"tragedy":      "τραγῳδία (tragōidía, τράγος goat + ᾠδή song)",
	"comedy":       "κωμῳδία (kōmōidía, κῶμος revel + ᾠδή song)",
	"catharsis":    "κάθαρσις (kátharsis, cleansing / purification)",
	"hubris":       "ὕβρις (hýbris, overweening pride / insolence)",
	"nemesis":      "Νέμεσις (Némesis, righteous retribution — from νέμω némō, distribute)",
	"pathos":       "πάθος (páthos, suffering, experience, deep emotion)",
	"ethos":        "ἦθος (êthos, character, custom, moral disposition)",
	"logos":        "λόγος (lógos, word, reason, account, divine principle)",
	"metaphor":     "μεταφορά (metaphorá, μετά across + φέρω carry = 'carrying over')",
	"allegory":     "ἀλληγορία (allēgoría, ἄλλος other + ἀγορεύω speak publicly)",
	"irony":        "εἰρωνεία (eirōneía, feigned ignorance / understatement)",
	"rhetoric":     "ῥητορική (rhētorikḗ, art of the orator ῥήτωρ)",
	"hyperbole":    "ὑπερβολή (hyperbolḗ, ὑπέρ beyond + βάλλω throw = overshooting)",
	"paradox":      "παράδοξος (parádoxos, παρά contrary to + δόξα expectation/opinion)",
	"anachronism":  "ἀναχρονισμός (anachronismós, ἀνά back/against + χρόνος time)",
	"chronicle":    "χρονικά (chroniká, from χρόνος chrónos, time)",
	"nostalgia":    "νόστος (nóstos, homecoming) + ἄλγος (álgos, pain/ache)",
	"melancholy":   "μελαγχολία (melancholía, μέλας black + χολή bile)",
	"apocalypse":   "ἀποκάλυψις (apokálypsis, ἀπό off + καλύπτω cover = unveiling/revelation)",
	"synagogue":    "συναγωγή (synagōgḗ, σύν together + ἄγω bring = assembly)",
	"bible":        "βιβλία (biblía, 'the books', plural of βιβλίον biblíon)",
	"gospel":       "(Old English gōdspell, calque of Greek εὐαγγέλιον euangélion, 'good news')",
	"catastrophe":  "καταστροφή (katastrophḗ, κατά down + στρέφω turn = sudden overturn)",
	"protagonist":  "πρωταγωνιστής (prōtagōnistḗs, πρῶτος first + ἀγωνιστής actor/competitor)",
	"antagonist":   "ἀνταγωνιστής (antagōnistḗs, ἀντί against + ἀγωνιστής competitor)",
	"monologue":    "μονόλογος (monólogos, μόνος alone + λόγος speech)",
	"dialogue":     "διάλογος (diálogos, διά through/between + λόγος speech)",
	"paragraph":    "παράγραφος (parágraphos, παρά beside + γράφω write — marginal stroke)",
	"apostrophe":   "ἀποστροφή (apostrophḗ, ἀπό away + στρέφω turn)",
	"ellipsis":     "ἔλλειψις (élleipsis, omission / falling short)",
	"asterisk":     "ἀστερίσκος (asterískos, 'little star' — from ἀστήρ astḗr)",
	"hyphen":       "ὑφέν (hyphén, ὑπό under + ἕν one = 'together into one')",
	"patronymic":   "πατρωνυμικός (patrōnymikós, πατήρ father + ὄνομα name)",
	"antipodean":   "ἀντίποδες (antípodes, ἀντί opposite + πούς foot = 'feet opposite ours')",

	// Science, Philosophy & Everyday Greek Loans
	"astronomy":   "ἀστρονομία (astronomía, ἄστρον star + νόμος law/arrangement)",
	"cosmos":      "κόσμος (kósmos, order, harmonious universe)",
	"chaos":       "χάος (cháos, primordial yawning chasm/void)",
	"democracy":   "δημοκρατία (dēmokratía, δῆμος people + κράτος power/rule)",
	"philosophy":  "φιλοσοφία (philosophía, φίλος loving + σοφία wisdom)",
	"psychology":  "ψυχολογία (psychología, ψυχή soul/mind + -λογία study)",
	"geography":   "γεωγραφία (geōgraphía, γῆ earth + γράφω write/draw)",
	"biography":   "βιογραφία (biographía, βίος life + γράφω write)",
	"exothermic":  "ἔξω (éxō, outside/outward) + θερμός (thermós, heat)",
	"endothermic": "ἔνδον (éndon, within/inward) + θερμός (thermós, heat)",
	"atom":        "ἄτομος (átomos, ἀ- not + τέμνω cut = indivisible)",
	"isotope":     "ἴσος (ísos, equal/same) + τόπος (tópos, place on periodic table)",
	"catalyst":    "κατάλυσις (katálysis, κατά down + λύω loosen)",
	"phobia":      "φόβος (phóbos, fear, dread)",
	"sympathy":    "συμπάθεια (sympátheia, σύν together + πάθος feeling)",
	"empathy":     "ἐμπάθεια (empátheia, ἐν in + πάθος feeling)",
	"telepathy":   "τῆλε (têle, far off) + πάθος (páthos, feeling)",
	"dinosaur":    "δεινός (deinós, terrible/mighty) + σαῦρος (saûros, lizard)",
	"pterosaur":   "πτερόν (pterón, wing) + σαῦρος (saûros, lizard)",
	"music":       "μουσική (mousikḗ, art of the Muses Μοῦσαι)",
	"theatre":     "θέατρον (théatron, 'place for viewing' — from θεάομαι theáomai)",
	"theater":     "θέατρον (théatron, 'place for viewing' — from θεάομαι theáomai)",
	"cinema":      "κίνημα (kínēma, movement — from κινέω kinéō, to move)",
	"photograph":  "φῶς/φωτ- (phōs, light) + γράφω (gráphō, draw/write)",
	"telescope":   "τῆλε (têle, far) + σκοπέω (skopéō, look/watch)",
	"microscope":  "μικρός (mikrós, small) + σκοπέω (skopéō, look/watch)",
	"chronology":  "χρόνος (chrónos, time) + -λογία (-logía, study/reckoning)",
}

type greekMorpheme struct {
	part  string
	greek string
}

var greekPrefixes = []greekMorpheme{
	{"anthropo", "ἄνθρωπος (ánthrōpos, human)"},
	{"archaeo", "ἀρχαῖος (archaîos, ancient)"},
	{"archeo", "ἀρχαῖος (archaîos, ancient)"},
	{"biblio", "βιβλίον (biblíon, book)"},
	{"chrono", "χρόνος (chrónos, time)"},
	{"crypto", "κρυπτός (kryptós, hidden)"},
	{"pseudo", "ψευδής (pseudḗs, false)"},
	{"thermo", "θερμός (thermós, heat)"},
	{"psycho", "ψυχή (psychḗ, mind/soul)"},
	{"astro", "ἄστρον (ástron, star)"},
	{"cosmo", "κόσμος (kósmos, universe)"},
	{"hydro", "ὕδωρ (hýdōr, water)"},
	{"micro", "μικρός (mikrós, small)"},
	{"macro", "μακρός (makrós, large)"},
	{"photo", "φῶς (phōs, light)"},
	{"philo", "φίλος (phílos, loving)"},
	{"helio", "ἥλιος (hḗlios, sun)"},
	{"paleo", "παλαιός (palaiós, old/ancient)"},
	{"mytho", "μῦθος (mŷthos, myth/story)"},
	{"ortho", "ὀρθός (orthós, straight/correct)"},
	{"hypno", "ὕπνος (hýpnos, sleep)"},
	{"necro", "νεκρός (nekrós, dead)"},
	{"pyro", "πῦρ (pŷr, fire)"},
	{"auto", "αὐτός (autós, self)"},
	{"poly", "πολύς (polýs, many)"},
	{"mono", "μόνος (mónos, single/one)"},
	{"tele", "τῆλε (têle, distant/far)"},
	{"typo", "τύπος (týpos, impression/type)"},
	{"demo", "δῆμος (dêmos, people)"},
	{"theo", "θεός (theós, god)"},
	{"bio", "βίος (bíos, life)"},
	{"geo", "γῆ (gê, earth)"},
	{"zoo", "ζῷον (zōon, animal)"},
	{"exo", "ἔξω (éxō, outside)"},
	{"endo", "ἔνδον (éndon, inside)"},
	{"neo", "νέος (néos, new)"},
}

var greekSuffixes = []greekMorpheme{
	{"graphy", "γράφω (gráphō, writing/recording)"},
	{"grapher", "γράφω (gráphō, writer/recorder)"},
	{"phobia", "φόβος (phóbos, fear)"},
	{"phobic", "φόβος (phóbos, fearing)"},
	{"phile", "φίλος (phílos, lover of)"},
	{"philia", "φιλία (philía, fondness for)"},
	{"cracy", "κράτος (krátos, rule/power)"},
	{"crat", "κράτος (krátos, ruler/advocate)"},
	{"metry", "μέτρον (métron, measurement)"},
	{"meter", "μέτρον (métron, measure)"},
	{"scope", "σκοπέω (skopéō, viewing instrument)"},
	{"scopy", "σκοπέω (skopéō, examination)"},
	{"morph", "μορφή (morphḗ, form/shape)"},
	{"pathy", "πάθος (páthos, feeling/suffering)"},
	{"mancy", "μαντεία (manteía, divination)"},
	{"saurus", "σαῦρος (saûros, lizard)"},
	{"saur", "σαῦρος (saûros, lizard)"},
	{"sphere", "σφαῖρα (sphaîra, globe/sphere)"},
	{"polis", "πόλις (pólis, city)"},
	{"phone", "φωνή (phōnḗ, sound/voice)"},
	{"logy", "-λογία (-logía, study/account of)"},
	{"logist", "-λόγος (-lógos, specialist in)"},
	{"nym", "ὄνομα (ónoma, name)"},
	{"lith", "λίθος (líthos, stone)"},
	{"gram", "γράμμα (grámma, written mark)"},
	{"arch", "ἀρχή (archḗ, rule/chief)"},
}

// lookupGreekOrigin returns a concise Ancient Greek etymology string if the English word
// is Greek-derived (either curated or composed of recognized Greek combining forms).
func lookupGreekOrigin(rawWord string) string {
	w := strings.ToLower(strings.TrimSpace(rawWord))
	if w == "" || strings.Contains(w, " ") {
		return ""
	}
	if g, ok := greekOriginCurated[w]; ok {
		return g
	}
	if strings.HasSuffix(w, "s") && len(w) > 4 {
		if g, ok := greekOriginCurated[strings.TrimSuffix(w, "s")]; ok {
			return g
		}
	}
	if len(w) < 6 {
		return ""
	}
	var pre, suf string
	for _, p := range greekPrefixes {
		if strings.HasPrefix(w, p.part) && len(w) > len(p.part)+2 {
			pre = p.greek
			break
		}
	}
	for _, s := range greekSuffixes {
		if strings.HasSuffix(w, s.part) && len(w) > len(s.part)+2 {
			suf = s.greek
			break
		}
	}
	if pre != "" && suf != "" {
		return fmt.Sprintf("%s + %s", pre, suf)
	}
	if suf != "" && (strings.HasSuffix(w, "logy") || strings.HasSuffix(w, "logist") || strings.HasSuffix(w, "graphy") || strings.HasSuffix(w, "phobia") || strings.HasSuffix(w, "phile") || strings.HasSuffix(w, "cracy") || strings.HasSuffix(w, "scope") || strings.HasSuffix(w, "mancy") || strings.HasSuffix(w, "saurus") || strings.HasSuffix(w, "saur")) {
		return suf
	}
	if pre != "" && len(w) >= 8 {
		return pre
	}
	return ""
}

// appendGreekOriginIfPresent appends a subtle "🏛 Greek origin: ..." line to plain English definitions
// when a Greek etymology is detected and not already mentioned.
func appendGreekOriginIfPresent(word, def string) string {
	if def == "" || strings.HasPrefix(def, "[") || strings.Contains(def, "Greek origin:") {
		return def
	}
	origin := lookupGreekOrigin(word)
	if origin == "" {
		return def
	}
	return def + "\n🏛 Greek origin: " + origin
}
