package dictionary

import (
	"strings"

	"github.com/inferno986return/ebookbuild/internal/db"
)

// eoRootInfo represents a lexical root in the built-in Esperanto Vortaro.
type eoRootInfo struct {
	Root              string // canonical lowercase Unicode root (e.g. "pom", "arb", "libr")
	Gloss             string // primary English meaning(s)
	POS               string // inherent base POS: "n", "v", "a", "adv", "prep", "pron", "num", "conj", "intj"
	Tag               string // semantic hint for predictive composition: "fruit", "tree", "food", "animal", "body", "place", "book", "person", "color", ""
	UnuaLibro         bool   // true if present in L. L. Zamenhof's original 1887 Unua Libro Vortaro
	UniversalaVortaro bool   // true if present in L. L. Zamenhof's 1905 Fundamento Universala Vortaro
	Category          string // "uv1905" | "modern" | "phrase" | ""
}

var eoUnuaLibroSet = map[string]bool{}
var eoUV1905Set = map[string]bool{}
var eoModernPhrases = []db.UniversalaVortaroSeed{}
var eoPhraseByNorm = map[string]db.UniversalaVortaroSeed{}

// eoAffixInfo defines an official or productive compounding Esperanto prefix or suffix.
type eoAffixInfo struct {
	Form     string
	Official bool
	Meaning  string
	Example  string
}

var eoOfficialPrefixes = []eoAffixInfo{
	{Form: "bo", Official: true, Meaning: "in-law (relation by marriage)", Example: "bopatro = father-in-law, bofrato = brother-in-law, bopatrino = mother-in-law"},
	{Form: "dis", Official: true, Meaning: "apart, dispersal, separation", Example: "disdoni = distribute, disiri = part ways, dissendi = broadcast"},
	{Form: "ek", Official: true, Meaning: "sudden start, brief action", Example: "ekvidi = catch sight of, ekridi = burst out laughing, ekpluvi = start raining"},
	{Form: "eks", Official: true, Meaning: "former, ex-", Example: "eksprezidento = ex-president, eksĉefo = former chief, eksedzo = ex-husband"},
	{Form: "fi", Official: true, Meaning: "shameful, morally bad, nasty", Example: "fiulo = scoundrel, fiago = vile deed, fifama = infamous"},
	{Form: "ge", Official: true, Meaning: "both sexes / genders together", Example: "gepatroj = parents, gefratoj = siblings, geamikoj = mixed-gender friends"},
	{Form: "mal", Official: true, Meaning: "direct opposite (antonym)", Example: "malbona = bad, malgranda = small, malnova = old, malsanulejo = hospital"},
	{Form: "mis", Official: true, Meaning: "wrongly, mis-", Example: "miskompreni = misunderstand, mispreso = misprint / typo, misuzi = misuse"},
	{Form: "pra", Official: true, Meaning: "primordial, ancient, great- (kinship)", Example: "praavo = great-grandfather, pralingvo = proto-language, praarbaro = primeval forest"},
	{Form: "re", Official: true, Meaning: "again, back, re-", Example: "reeldoni = republish, relegi = reread, reveni = come back / return"},
}

var eoCompoundPrefixes = []eoAffixInfo{
	{Form: "ĉef", Official: false, Meaning: "chief, head, main", Example: "ĉefestro = chief leader / head boss, ĉefurbo = capital city, ĉefredaktisto = editor-in-chief"},
	{Form: "duon", Official: false, Meaning: "half-, semi-", Example: "duonhoro = half an hour, duonfrato = half-brother, duoninsulo = peninsula"},
	{Form: "mem", Official: false, Meaning: "self-, auto-", Example: "memlernanto = self-learner, memeldoni = self-publish, memstara = independent"},
	{Form: "pseŭdo", Official: false, Meaning: "pseudo-, false", Example: "pseŭdonimo = pseudonym, pseŭdoscienco = pseudoscience"},
	{Form: "sam", Official: false, Meaning: "same, co-, fellow", Example: "samideano = fellow Esperantist, samlandano = compatriot, samtempe = simultaneously"},
	{Form: "sen", Official: false, Meaning: "without, -less", Example: "senespera = hopeless, senerara = error-free, senpaga = free of charge"},
	{Form: "sin", Official: false, Meaning: "oneself (reflexive)", Example: "sindefendo = self-defence, sinfido = self-confidence"},
	{Form: "tut", Official: false, Meaning: "all-, whole, pan-", Example: "tutmonde = worldwide, tutjare = year-round, tutsimple = quite simply"},
	{Form: "vic", Official: false, Meaning: "vice-, deputy, step-", Example: "vicprezidento = vice-president, vicpatro = stepfather, vicestro = deputy chief"},
	{Form: "vir", Official: false, Meaning: "male (animals)", Example: "virbovo = bull, virkato = tomcat, virĉevalo = stallion"},
	{Form: "ne", Official: false, Meaning: "non-, un- (neutral negation)", Example: "neebla = impossible, nelibera = unfree, nekonata = unknown"},
	{Form: "ekster", Official: false, Meaning: "outside, extra-, outer-", Example: "eksterlando = foreign country, ekstertera = extraterrestrial"},
	{Form: "al", Official: false, Meaning: "to, toward", Example: "alveni = arrive, aldoni = add, alparoli = address"},
	{Form: "antaŭ", Official: false, Meaning: "before, pre-, fore-", Example: "antaŭparolo = preface, antaŭvidi = foresee, antaŭurbo = suburb"},
	{Form: "ĉirkaŭ", Official: false, Meaning: "around, circum-", Example: "ĉirkaŭiri = go around, ĉirkaŭaĵo = surroundings"},
	{Form: "de", Official: false, Meaning: "from, off, away", Example: "deveni = originate from, depreni = take off"},
	{Form: "el", Official: false, Meaning: "out of, thoroughly", Example: "eldoni = publish, eliri = go out, eltrovi = discover / invent"},
	{Form: "en", Official: false, Meaning: "in, into", Example: "eniri = enter, enhavo = contents, enkonduko = introduction"},
	{Form: "for", Official: false, Meaning: "away, off", Example: "foriri = depart, forĵeti = throw away, forgesi = forget"},
	{Form: "inter", Official: false, Meaning: "between, inter-", Example: "internacia = international, interparolo = conversation, interreto = internet"},
	{Form: "kontraŭ", Official: false, Meaning: "against, anti-, counter-", Example: "kontraŭdiri = contradict, kontraŭulo = opponent"},
	{Form: "kun", Official: false, Meaning: "with, together, co-", Example: "kunlabori = collaborate, kunveno = meeting, kunulo = companion"},
	{Form: "laŭ", Official: false, Meaning: "along, according to", Example: "laŭlegi = read aloud, laŭleĝa = lawful / legal"},
	{Form: "per", Official: false, Meaning: "by means of", Example: "peri = mediate, peranto = agent / intermediary"},
	{Form: "post", Official: false, Meaning: "after, post-", Example: "postparolo = epilogue / afterword, posttagmezo = afternoon"},
	{Form: "preter", Official: false, Meaning: "past, beyond", Example: "preterpasi = pass by, pretervidi = overlook"},
	{Form: "pri", Official: false, Meaning: "about, concerning", Example: "priskribi = describe, pripensi = think over / ponder"},
	{Form: "pro", Official: false, Meaning: "because of, for", Example: "propeti = intercede, proparolanto = spokesperson"},
	{Form: "sub", Official: false, Meaning: "under, sub-", Example: "subtitolo = subtitle, subskribi = sign, subĉefo = under-boss"},
	{Form: "super", Official: false, Meaning: "over, super-, above", Example: "superrigardo = overview, superhomo = superhuman"},
	{Form: "sur", Official: false, Meaning: "on, onto", Example: "surmeti = put on, surskribo = inscription"},
	{Form: "tra", Official: false, Meaning: "through", Example: "tralegi = read through, travivi = live through / experience"},
	{Form: "trans", Official: false, Meaning: "across, trans-", Example: "transskribi = transcribe, transdoni = hand over"},
	{Form: "tro", Official: false, Meaning: "too much, over-", Example: "trouzi = overuse, troigi = exaggerate"},
}

var eoOfficialSuffixes = []eoAffixInfo{
	{Form: "aĉ", Official: true, Meaning: "wretched, poor quality, pejorative", Example: "domaĉo = shack / hovel, libraĉo = trashy book, skribaĉi = scribble"},
	{Form: "ad", Official: true, Meaning: "ongoing / repeated action", Example: "parolado = speech / discourse, legado = reading, kreado = creation"},
	{Form: "aĵ", Official: true, Meaning: "concrete thing, product, substance", Example: "manĝaĵo = food, trinkaĵo = drink, skribaĵo = piece of writing"},
	{Form: "an", Official: true, Meaning: "member, inhabitant, follower", Example: "samideano = fellow thinker, urbano = townsperson, estrarano = board member"},
	{Form: "ar", Official: true, Meaning: "collection, group, set of", Example: "arbaro = forest, estraro = board / leadership, vortaro = dictionary, homaro = humanity, pomarbaro = apple orchard"},
	{Form: "ĉj", Official: true, Meaning: "masculine affectionate diminutive", Example: "paĉjo = dad, Joĉjo = Johnny, fraĉjo = bro"},
	{Form: "ebl", Official: true, Meaning: "possible to be, -able / -ible", Example: "legebla = legible / readable, komprenebla = understandable, videbla = visible"},
	{Form: "ec", Official: true, Meaning: "abstract quality, state (-ness / -ity)", Example: "boneco = goodness, libereco = freedom, amikeco = friendship"},
	{Form: "eg", Official: true, Meaning: "augmentative (very large / intense)", Example: "domego = mansion, pluvego = downpour, arbarego = vast forest"},
	{Form: "ej", Official: true, Meaning: "place dedicated to", Example: "lernejo = school, librovendejo = bookshop, eldonejo = publishing house, bakejo = bakery"},
	{Form: "em", Official: true, Meaning: "inclined to, fond of, tendency", Example: "laborema = hardworking, legema = bookish, babilema = chatty"},
	{Form: "end", Official: true, Meaning: "that must be done, mandatory", Example: "pagenda = payable / due, legenda = required reading"},
	{Form: "er", Official: true, Meaning: "single unit, particle, grain", Example: "neĝero = snowflake, sablero = grain of sand, monero = coin"},
	{Form: "estr", Official: true, Meaning: "leader, chief, head of", Example: "ĉefestro = chief leader / head boss, estraro = board of directors, lernejestro = headmaster, urbestro = mayor, ŝipestro = ship's captain"},
	{Form: "et", Official: true, Meaning: "diminutive (small / slight)", Example: "dometo = cottage, libreto = booklet, arbareto = copse / grove, rideti = smile"},
	{Form: "iĉ", Official: false, Meaning: "explicitly male (modern counterpart to -in-)", Example: "patriĉo / amiĉo"},
	{Form: "id", Official: true, Meaning: "offspring, descendant, young of", Example: "katido = kitten, hundido = puppy"},
	{Form: "ig", Official: true, Meaning: "to make, cause to be (transitive)", Example: "purigi = to clean, beligi = beautify"},
	{Form: "iĝ", Official: true, Meaning: "to become, get (intransitive)", Example: "malfermiĝi = to open (itself)"},
	{Form: "il", Official: true, Meaning: "tool, instrument, means for", Example: "skribilo = pen, tranĉilo = knife"},
	{Form: "in", Official: true, Meaning: "female", Example: "patrino = mother, aŭtorino = female author"},
	{Form: "ind", Official: true, Meaning: "worthy of, deserving", Example: "leginda = worth reading"},
	{Form: "ing", Official: true, Meaning: "holder, socket, sheath (holds one)", Example: "kandelingo = candlestick"},
	{Form: "ism", Official: true, Meaning: "doctrine, system, movement (-ism)", Example: "esperantismo = Esperantism"},
	{Form: "ist", Official: true, Meaning: "profession, habitual doer, adherent (-ist)", Example: "verkisto = author, presisto = printer"},
	{Form: "nj", Official: true, Meaning: "feminine affectionate diminutive", Example: "panjo = mum / mom"},
	{Form: "obl", Official: true, Meaning: "multiple (-fold)", Example: "duobla = double / twofold"},
	{Form: "on", Official: true, Meaning: "fraction (1/n)", Example: "duono = half, triono = one third"},
	{Form: "op", Official: true, Meaning: "collective numeral (in groups of)", Example: "duope = in pairs"},
	{Form: "uj", Official: true, Meaning: "container, tree bearing fruit, country", Example: "pomujo = apple tree / apple basket"},
	{Form: "ul", Official: true, Meaning: "person characterized by", Example: "junulo = youth, malsanulo = patient"},
	{Form: "um", Official: true, Meaning: "indefinite relation suffix", Example: "kolo -> kolumo = collar, akvo -> akvumi = to water"},
	// Participle suffixes (active & passive)
	{Form: "ant", Official: true, Meaning: "present active participle (-ing / one who does)", Example: "leganto = reader"},
	{Form: "int", Official: true, Meaning: "past active participle (having done)", Example: "skribinto = one who wrote"},
	{Form: "ont", Official: true, Meaning: "future active participle (about to do)", Example: "venonta = upcoming / next"},
	{Form: "at", Official: true, Meaning: "present passive participle (being done)", Example: "amata = beloved"},
	{Form: "it", Official: true, Meaning: "past passive participle (having been done)", Example: "eldonita = published"},
	{Form: "ot", Official: true, Meaning: "future passive participle (to be done)", Example: "farota = yet to be done"},
}

var (
	eoPrefixMap = map[string]eoAffixInfo{}
	eoSuffixMap = map[string]eoAffixInfo{}
	eoRoots     = map[string]eoRootInfo{}
	eoStandalone = map[string]eoRootInfo{}
)

// eoMalAntonyms provides crisp natural English antonyms for common mal- opposites.
var eoMalAntonyms = map[string]string{
	"alt":     "low / short",
	"am":      "hate / dislike",
	"amik":    "enemy / foe",
	"antaŭ":   "behind",
	"aper":    "disappear",
	"bel":     "ugly",
	"bon":     "bad / evil",
	"dekstr":  "left",
	"dolĉ":    "bitter / sour",
	"eben":    "uneven / rough",
	"facil":   "difficult / hard",
	"ferm":    "open",
	"fidel":   "unfaithful",
	"fort":    "weak",
	"fru":     "late",
	"gaj":     "sad / gloomy",
	"grand":   "small / little",
	"gras":    "thin / lean",
	"ĝoj":     "sad / sorrow",
	"hel":     "dark / dim",
	"help":    "hinder / obstruct",
	"jun":     "old (in age)",
	"kar":     "cheap / inexpensive",
	"klar":    "unclear / vague",
	"kuraĝ":   "cowardly",
	"larĝ":    "narrow",
	"laŭt":    "quiet / soft",
	"leĝer":   "heavy",
	"liber":   "unfree / captive",
	"long":    "short",
	"lum":     "darkness",
	"mol":     "hard / firm",
	"mult":    "few / little",
	"nov":     "old (not new)",
	"oft":     "rare / seldom",
	"ord":     "disorder / chaos",
	"pac":     "war / unrest",
	"permes":  "forbid / prohibit",
	"pez":     "light (in weight)",
	"plaĉ":    "displease",
	"plen":    "empty",
	"pli":     "less",
	"proksim": "far / distant",
	"pur":     "dirty / impure",
	"rapid":   "slow",
	"rekt":    "crooked / indirect",
	"riĉ":     "poor",
	"sag":     "foolish",
	"saĝ":     "foolish / unwise",
	"san":     "sick / ill",
	"sek":     "wet / damp",
	"serioz":  "frivolous",
	"simil":   "different / unlike",
	"simpl":   "complex / complicated",
	"sobr":    "drunk",
	"sukces":  "fail",
	"supren":  "downward",
	"supr":    "bottom / below",
	"ŝalt":    "switch off",
	"ŝlos":    "unlock",
	"util":    "useless",
	"varm":    "cold",
	"ver":     "false / untrue",
	"vigl":    "sluggish",
	"viv":     "dead",
}

// Compact pipe-delimited core Esperanto Vortaro (~1,050+ Fundamento & modern literary/everyday roots).
// Format per line: root|pos|gloss[|semanticTag]
const eoCoreRootsData = `
# --- Fruits, Trees, Plants & Nature ---
pom|n|apple|fruit
pir|n|pear|fruit
ĉeriz|n|cherry|fruit
prun|n|plum|fruit
persik|n|peach|fruit
abrikot|n|apricot|fruit
citron|n|lemon|fruit
oranĝ|n|orange|fruit
oliv|n|olive|fruit
fig|n|fig|fruit
ber|n|berry|fruit
frag|n|strawberry|fruit
framb|n|raspberry|fruit
banan|n|banana|fruit
melon|n|melon|fruit
ananas|n|pineapple|fruit
nuks|n|nut|fruit
migdal|n|almond|fruit
kaŝtan|n|chestnut|fruit
vin|n|wine|food
vinber|n|grape|fruit
frukt|n|fruit|fruit
arb|n|tree|tree
arbust|n|bush, shrub|tree
kverk|n|oak|tree
pin|n|pine|tree
betul|n|birch|tree
salik|n|willow|tree
fag|n|beech|tree
tili|n|linden, lime tree|tree
cedr|n|cedar|tree
palm|n|palm tree|tree
popl|n|poplar|tree
acern|n|maple|tree
ulmo|n|elm|tree
flor|n|flower, blossom|plant
roz|n|rose|plant
lili|n|lily|plant
tulip|n|tulip|plant
viol|n|violet|plant
foli|n|leaf, sheet|plant
branĉ|n|branch, bough|plant
radik|n|root|plant
trunk|n|trunk (of tree)|plant
ŝel|n|bark, peel, shell|plant
sem|n|seed|plant
herb|n|grass, herb|plant
kamp|n|field, countryside|place
ĝarden|n|garden|place
park|n|park|place
forst|n|managed forest|place
gren|n|grain, cereal|food
tritik|n|wheat|food
aven|n|oats|food
horde|n|barley|food
riz|n|rice|food
maiz|n|corn, maize|food
terpom|n|potato|food
karot|n|carrot|food
cep|n|onion|food
ajl|n|garlic|food
brasik|n|cabbage|food
tomat|n|tomato|food
kukum|n|cucumber|food
piz|n|pea|food
fab|n|bean|food
fung|n|mushroom, fungus|food
musk|n|moss|plant
filik|n|fern|plant
dorn|n|thorn|plant
kakt|n|cactus|plant
akv|n|water|nature
mar|n|sea|nature
ocean|n|ocean|nature
river|n|river|nature
rojet|n|brook, stream|nature
roj|n|stream, creek|nature
lag|n|lake|nature
marĉ|n|marsh, swamp|nature
font|n|spring, source, fountain|nature
insul|n|island|nature
bord|n|shore, bank, edge|nature
ond|n|wave|nature
mont|n|mountain|nature
val|n|valley|nature
ebenaĵ|n|plain|nature
dezert|n|desert|nature
kavern|n|cave, cavern|nature
rok|n|rock, cliff|nature
ŝton|n|stone|nature
sabl|n|sand|nature
ter|n|earth, land, ground|nature
grund|n|soil, ground|nature
kot|n|mud|nature
polv|n|dust|nature
fajr|n|fire|nature
flam|n|flame|nature
fum|n|smoke|nature
cindr|n|ash, cinder|nature
karb|n|coal, carbon|nature
aer|n|air|nature
vent|n|wind|nature
ŝtorm|n|storm|nature
pluv|n|rain|nature
neĝ|n|snow|nature
glaci|n|ice|nature
hajl|n|hail|nature
ros|n|dew|nature
nebul|n|fog, mist|nature
nub|n|cloud|nature
ĉiel|n|sky, heaven|nature
sun|n|sun|nature
lun|n|moon|nature
stel|n|star|nature
mond|n|world|nature
natur|n|nature|nature
fulm|n|lightning|nature
tondr|n|thunder|nature
lum|n|light|nature
ombr|n|shadow, shade|nature
vapor|n|steam, vapour|nature
sezon|n|season|time
printemp|n|spring (season)|time
somer|n|summer|time
aŭtun|n|autumn, fall|time
vintr|n|winter|time

# --- Food & Drink ---
pan|n|bread|food
buter|n|butter|food
fromaĝ|n|cheese|food
lakt|n|milk|food
krem|n|cream|food
ov|n|egg|food
viand|n|meat|food
fiŝ|n|fish|food
sup|n|soup|food
salat|n|salad|food
kuk|n|cake|food
tort|n|pie, tart|food
suker|n|sugar|food
miel|n|honey|food
sal|n|salt|food
pipr|n|pepper|food
ole|n|oil|food
vinagr|n|vinegar|food
farun|n|flour|food
past|n|dough, paste|food
ĉokolad|n|chocolate|food
bombon|n|candy, sweet|food
kafo|n|coffee|food
kaf|n|coffee|food
te|n|tea|food
bir|n|beer|food
suk|n|juice|food
cidro|n|cider|food
cid|n|cider|food
manĝ|v|eat|verb
trink|v|drink|verb
kuir|v|cook|verb
bak|v|bake|verb
rost|v|roast, fry|verb
bol|v|boil|verb
gust|n|taste, flavour|food
odor|n|smell, scent|food
malsat|v|be hungry|verb
sat|a|full, satiated|adj
soif|v|be thirsty|verb
matenmanĝ|n|breakfast|food
tagmanĝ|n|lunch|food
vespermanĝ|n|dinner, supper|food

# --- Animals ---
best|n|animal, beast|animal
hund|n|dog|animal
kat|n|cat|animal
ĉeval|n|horse|animal
bov|n|ox, cow, cattle|animal
ŝaf|n|sheep|animal
pork|n|pig|animal
kapr|n|goat|animal
azen|n|donkey|animal
kunikl|n|rabbit|animal
mus|n|mouse|animal
rat|n|rat|animal
lup|n|wolf|animal
vulp|n|fox|animal
urs|n|bear|animal
leon|n|lion|animal
tigr|n|tiger|animal
elefant|n|elephant|animal
cerv|n|deer|animal
simi|n|monkey, ape|animal
bird|n|bird|animal
agl|n|eagle|animal
kolomb|n|pigeon, dove|animal
korv|n|crow, raven|animal
strig|n|owl|animal
anas|n|duck|animal
anser|n|goose|animal
kok|n|chicken, rooster|animal
cign|n|swan|animal
abel|n|bee|animal
formik|n|ant|animal
papili|n|butterfly|animal
muŝ|n|fly (insect)|animal
arane|n|spider|animal
verm|n|worm|animal
serpent|n|snake|animal
ran|n|frog|animal
testud|n|turtle, tortoise|animal
balen|n|whale|animal
delfen|n|dolphin|animal
ŝark|n|shark|animal
drak|n|dragon|animal
flugil|n|wing|body
vost|n|tail|body
plumo|n|feather, pen|body
plum|n|feather, quill|body
fel|n|fur, hide|body
korn|n|horn|body

# --- People, Family & Society ---
hom|n|human, person|person
vir|n|man, male|person
infan|n|child|person
knab|n|boy|person
beb|n|baby|person
patr|n|father|person
fil|n|son|person
frat|n|brother|person
av|n|grandfather|person
nep|n|grandson|person
onkl|n|uncle|person
kuz|n|cousin|person
nev|n|nephew|person
edz|n|husband|person
fianĉ|n|fiance|person
amik|n|friend|person
najbar|n|neighbour|person
gast|n|guest|person
mastro|n|master, host|person
mastr|n|master, manager|person
sinjor|n|Mr., sir, lord|person
reĝ|n|king|person
princ|n|prince|person
imperi|n|empire|place
popol|n|people, nation|person
naci|n|nation|person
civit|n|citizen|person
famili|n|family|person
gent|n|tribe, clan|person
soci|n|society|person
grup|n|group|person
team|n|team|person
klub|n|club|person
asoci|n|association|person
komunum|n|community|person
kunul|n|companion|person
koleg|n|colleague|person
partner|n|partner|person
klient|n|client, customer|person
estrar|n|board, leadership|person
prezident|n|president|person
ministr|n|minister|person
juĝ|v|judge|verb
polic|n|police|person
soldat|n|soldier|person
kurac|v|heal, treat medically|verb
instru|v|teach|verb
lern|v|learn|verb
stud|v|study|verb
labor|v|work|verb
meti|n|craft, trade|person
serv|v|serve|verb
help|v|help|verb
gvid|v|guide, lead|verb
reg|v|rule, govern|verb
komand|v|command|verb
obe|v|obey|verb
ŝtat|n|state (country)|place
land|n|country, land|place
urb|n|city, town|place
vilaĝ|n|village|place
region|n|region|place
provinc|n|province|place
lim|n|border, limit|place
leĝ|n|law|concept
rajt|n|right, entitlement|concept
dev|v|must, ought to|verb
kulp|n|guilt, fault|concept
krim|n|crime|concept
pun|v|punish|verb
pardon|v|forgive, pardon|verb
pac|n|peace|concept
milit|n|war|concept
batal|v|fight, battle|verb
venk|v|win, conquer|verb
perd|v|lose|verb
ŝtel|v|steal|verb
pag|v|pay|verb
aĉet|v|buy|verb
vend|v|sell|verb
komerc|v|trade, commerce|verb
mon|n|money|concept
prez|n|price|concept
kost|v|cost|verb
valor|n|value, worth|concept
bank|n|bank|place
merkat|n|market|place
butik|n|shop, boutique|place
fabrik|n|factory|place
ofic|n|office, post|place
entrepren|n|enterprise, business|concept
firm|n|firm, company|concept
kontrakt|n|contract|concept
impost|n|tax|concept
ŝuld|n|debt|concept
donac|v|donate, gift|verb
hered|v|inherit|verb

# --- Books, Publishing, Language & Typography ---
libr|n|book|book
paĝ|n|page|book
foli|n|sheet, leaf|book
ĉapitr|n|chapter|book
titol|n|title|book
vort|n|word|book
liter|n|letter (character)|book
alfabet|n|alphabet|book
silab|n|syllable|book
fraz|n|sentence, phrase|book
linio|n|line|book
lini|n|line|book
paragraf|n|paragraph|book
aline|n|indented paragraph|book
tekst|n|text|book
manuskript|n|manuscript|book
dokument|n|document|book
dosier|n|file, dossier|book
eldon|v|publish, edit|book
pres|v|print, press|book
tip|n|type, kind|book
tipografi|n|typography|book
tipar|n|typeface, font|book
ink|n|ink|book
paper|n|paper|book
kovril|n|cover, lid|book
bind|v|bind (a book)|book
not|n|note, annotation|book
piednot|n|footnote|book
indeks|n|index|book
enhav|n|content, contents|book
tabel|n|table, chart|book
list|n|list|book
katalog|n|catalogue|book
bibliotek|n|library|place
arkiv|n|archive|place
gazet|n|magazine, newspaper|book
ĵurnal|n|journal, newspaper|book
artikol|n|article|book
ese|n|essay|book
rakont|v|tell, narrate, story|book
novel|n|short story, novella|book
roman|n|novel|book
poez|n|poetry|book
poem|n|poem|book
vers|n|verse|book
rim|n|rhyme|book
dram|n|drama, play|book
fabel|n|fairy tale, fable|book
mit|n|myth|book
histori|n|history, story|book
biografi|n|biography|book
leter|n|letter (epistle)|book
poŝt|n|mail, post|book
kart|n|card, map|book
map|n|map|book
bild|n|picture, image|book
ilustr|v|illustrate|book
desegn|v|draw, design|book
pentr|v|paint|book
fot|n|photograph|book
skrib|v|write|verb
leg|v|read|verb
verk|v|author, compose, work|verb
redakt|v|edit|verb
traduk|v|translate|verb
korekt|v|correct, proofread|verb
kopi|v|copy|verb
cit|v|quote, cite|verb
klarig|v|explain|verb
priskrib|v|describe|verb
lingv|n|language, tongue|book
gramatik|n|grammar|book
stil|n|style|book
sign|n|sign, symbol|book
signif|v|mean, signify|verb
senc|n|sense, meaning|book
nom|n|name|book
tem|n|theme, topic|book
ide|n|idea|concept
pens|v|think|verb
sci|v|know|verb
kon|v|be acquainted with|verb
kompren|v|understand|verb
memor|v|remember|verb
forges|v|forget|verb
kred|v|believe|verb
dub|v|doubt|verb
esper|v|hope|verb
rev|v|dream, daydream|verb
sonĝ|v|dream (in sleep)|verb
imag|v|imagine|verb
decid|v|decide|verb
elekt|v|choose, elect|verb
plan|n|plan|concept
cel|n|goal, aim|concept
problem|n|problem|concept
solv|v|solve|verb
demand|v|ask, question|verb
respond|v|answer, reply|verb
dir|v|say, tell|verb
parol|v|speak, talk|verb
babil|v|chat|verb
flustr|v|whisper|verb
kri|v|shout, cry out|verb
vok|v|call|verb
kant|v|sing|verb
rid|v|laugh|verb
ridet|v|smile|verb
plor|v|cry, weep|verb
silent|v|be silent|verb
aŭd|v|hear|verb
aŭskult|v|listen|verb
vid|v|see|verb
rigard|v|look at, watch|verb
observ|v|observe|verb
rimark|v|notice|verb
sent|v|feel|verb
tuŝ|v|touch|verb
flar|v|smell (sniff)|verb
gustum|v|taste (sample)|verb

# --- Home, Buildings, Furniture & Everyday Objects ---
dom|n|house, building|place
hejm|n|home|place
loĝ|v|dwell, live, reside|verb
ĉambr|n|room|place
hal|n|hall|place
salon|n|living room, parlour|place
kel|n|cellar, basement|place
subtegment|n|attic|place
tegment|n|roof|place
mur|n|wall|place
plank|n|floor|place
plafon|n|ceiling|place
pord|n|door, gate|place
fenestr|n|window|place
ŝtup|n|step, stair|place
koridor|n|corridor, hallway|place
kort|n|courtyard, yard|place
turo|n|tower|place
tur|n|tower|place
kastel|n|castle|place
palac|n|palace|place
templ|n|temple|place
preĝ|v|pray|verb
hotel|n|hotel|place
restoraci|n|restaurant|place
kafej|n|cafe|place
teatr|n|theatre|place
kinej|n|cinema|place
muze|n|museum|place
staci|n|station|place
haven|n|harbour, port|place
pont|n|bridge|place
strat|n|street|place
voj|n|road, way, path|place
plac|n|town square, plaza|place
tabl|n|table, desk|object
seĝ|n|chair|object
benk|n|bench|object
lit|n|bed|object
ŝrank|n|cupboard, wardrobe|object
bret|n|shelf|object
tirkest|n|drawer|object
kest|n|box, chest|object
spegul|n|mirror|object
tapiŝ|n|carpet, rug|object
kurten|n|curtain|object
lamp|n|lamp|object
kandel|n|candle|object
forn|n|oven, furnace, stove|object
ban|v|bathe|verb
lav|v|wash|verb
sap|n|soap|object
teler|n|plate, dish|object
tas|n|cup|object
glas|n|drinking glass|object
botel|n|bottle|object
pot|n|pot|object
pat|n|frying pan|object
kuler|n|spoon|object
fork|n|fork|object
tranĉ|v|cut|verb
ŝlos|v|lock|verb
ferm|v|close, shut|verb
malferm|v|open|verb
martel|n|hammer|object
najl|n|nail|object
ŝraŭb|n|screw|object
seg|v|saw|verb
bor|v|drill, bore|verb
kudr|v|sew|verb
kudril|n|needle|object
faden|n|thread|object
ŝnur|n|rope, cord|object
ĉen|n|chain|object
sak|n|bag, sack|object
valiz|n|suitcase|object
korb|n|basket|object
ring|n|ring|object
horloĝ|n|clock, watch|object
okulvitr|n|glasses, spectacles|object
ombrel|n|umbrella|object
monuj|n|wallet, purse|object
telefon|n|telephone|object
komput|v|compute|verb
komputil|n|computer|object
ekran|n|screen|object
klavar|n|keyboard|object
ret|n|net, web, network|object
maŝin|n|machine|object
motor|n|engine, motor|object
rad|n|wheel|object
vetur|v|travel by vehicle, drive|verb
aŭt|n|car, automobile|object
bus|n|bus|object
trajn|n|train|object
ŝip|n|ship|object
boat|n|boat|object
aviad|v|fly by aircraft|verb
bicikl|n|bicycle|object
fer|n|iron|material
or|n|gold|material
arĝent|n|silver|material
kupr|n|copper|material
ŝtal|n|steel|material
metal|n|metal|material
lign|n|wood|material
vitr|n|glass (material)|material
plastik|n|plastic|material
led|n|leather|material
ŝtof|n|fabric, cloth|material
lan|n|wool|material
koton|n|cotton|material
silk|n|silk|material
vest|v|clothe, dress|verb
ĉemiz|n|shirt|object
pantalon|n|trousers, pants|object
jak|n|jacket|object
mantel|n|coat, cloak|object
rob|n|dress, robe|object
jup|n|skirt|object
ŝu|n|shoe|object
bot|n|boot|object
ŝtrump|n|sock, stocking|object
ĉapel|n|hat|object
gant|n|glove|object
zon|n|belt, zone|object
poŝ|n|pocket|object
buton|n|button|object

# --- Body & Health ---
korp|n|body|body
kap|n|head|body
har|n|hair|body
vizaĝ|n|face|body
frunt|n|forehead|body
okul|n|eye|body
orel|n|ear|body
naz|n|nose|body
buŝ|n|mouth|body
lip|n|lip|body
dent|n|tooth|body
lang|n|tongue|body
menton|n|chin|body
vang|n|cheek|body
barb|n|beard|body
kol|n|neck|body
ŝultr|n|shoulder|body
brak|n|arm|body
man|n|hand|body
fingr|n|finger|body
ung|n|nail (finger/toe), claw|body
brust|n|chest, breast|body
dors|n|back|body
ventr|n|belly, stomach|body
krur|n|leg|body
genu|n|knee|body
pied|n|foot|body
kor|n|heart|body
pulm|n|lung|body
cerb|n|brain|body
sang|n|blood|body
ost|n|bone|body
haŭt|n|skin|body
muskol|n|muscle|body
nerv|n|nerve|body
voĉ|n|voice|body
spir|v|breathe|verb
viv|v|live|verb
mort|v|die|verb
nask|v|give birth, bear|verb
kresk|v|grow|verb
san|a|healthy|adj
dolor|n|pain, ache|concept
febr|n|fever|concept
tus|v|cough|verb
vund|n|wound, injury|concept
medikament|n|medicine, drug|object
dorm|v|sleep|verb
vek|v|wake up|verb
lac|a|tired|adj
ripoz|v|rest|verb

# --- Emotions, Qualities, Colors & Adjectives ---
bon|a|good|adj
bel|a|beautiful|adj
grand|a|big, large, great|adj
nov|a|new|adj
jun|a|young|adj
long|a|long|adj
alt|a|high, tall|adj
larĝ|a|wide, broad|adj
profund|a|deep|adj
dik|a|thick, fat|adj
gras|a|fat, greasy|adj
fort|a|strong|adj
rapid|a|fast, quick|adj
varm|a|warm|adj
hel|a|bright, light-coloured|adj
pur|a|clean, pure|adj
klar|a|clear, plain|adj
facil|a|easy|adj
simpl|a|simple|adj
ĝust|a|correct, right|adj
ver|a|true|adj
cert|a|certain, sure|adj
ebla|a|possible|adj
grav|a|important, serious|adj
neces|a|necessary|adj
util|a|useful|adj
plen|a|full|adj
riĉ|a|rich, wealthy|adj
kar|a|dear, expensive|adj
liber|a|free|adj
sekur|a|safe, secure|adj
feliĉ|a|happy, fortunate|adj
ĝoj|a|glad, joyful|adj
gaj|a|merry, cheerful|adj
trist|a|sad|adj
koler|a|angry|adj
tim|v|fear, be afraid|verb
kuraĝ|a|brave, courageous|adj
fier|a|proud|adj
hont|v|be ashamed|verb
mir|v|wonder, marvel|verb
surpriz|v|surprise|verb
am|v|love|verb
ŝat|v|like, appreciate|verb
plaĉ|v|please|verb
prefer|v|prefer|verb
dezir|v|wish, desire|verb
vol|v|want, will|verb
bezoni|v|need|verb
bezon|v|need|verb
saĝ|a|wise|adj
inteligent|a|intelligent|adj
sprit|a|witty|adj
stult|a|stupid|adj
frenez|a|mad, crazy|adj
strang|a|strange, odd|adj
kurioz|a|curious|adj
interes|a|interesting|adj
enu|v|be bored|verb
dolĉ|a|sweet|adj
acid|a|sour, acidic|adj
amar|a|bitter|adj
akr|a|sharp|adj
mol|a|soft|adj
glat|a|smooth|adj
eben|a|flat, level|adj
rekt|a|straight, direct|adj
rond|a|round|adj
kvadrat|n|square|object
sek|a|dry|adj
humid|a|humid, damp|adj
pez|a|heavy|adj
leĝer|a|light (weight)|adj
laŭt|a|loud|adj
bru|n|noise|concept
trankvil|a|calm, peaceful|adj
serioz|a|serious|adj
ŝerc|v|joke|verb
ĝentil|a|polite, courteous|adj
afabl|a|kind, affable|adj
fidel|a|faithful, loyal|adj
honest|a|honest|adj
just|a|just, fair|adj
egal|a|equal|adj
sam|a|same|adj
simil|a|similar|adj
divers|a|diverse, various|adj
ali|a|other, another|adj
propra|a|own|adj
propr|a|own|adj
komun|a|common, shared|adj
publik|a|public|adj
privat|a|private|adj
sekret|a|secret|adj
special|a|special|adj
normal|a|normal|adj
ordinar|a|ordinary|adj
oft|a|frequent, often|adj
kutim|n|habit, custom|concept
fru|a|early|adj
proksim|a|near, close|adj
dekstr|a|right (side)|adj
meza|a|middle|adj
mez|n|middle, centre|concept
centr|n|centre|concept
ĉef|a|chief, main|adj
tut|a|whole, entire|adj
sol|a|alone, only|adj
unika|a|unique|adj
unik|a|unique|adj
pret|a|ready|adj
kapabl|a|capable|adj
dign|a|worthy, dignified|adj
blank|a|white|color
nigr|a|black|color
ruĝ|a|red|color
blu|a|blue|color
verd|a|green|color
flav|a|yellow|color
brun|a|brown|color
griz|a|grey|color
rozkolor|a|pink|color
purpur|a|purple|color
kolor|n|colour|color

# --- Core Verbs & Actions ---
est|v|be, exist|verb
hav|v|have|verb
far|v|do, make|verb
ig|v|cause, make|verb
iĝ|v|become|verb
pov|v|can, be able|verb
ir|v|go|verb
ven|v|come|verb
reven|v|return|verb
alven|v|arrive|verb
forir|v|leave, depart|verb
marŝ|v|walk, march|verb
promen|v|stroll, take a walk|verb
kur|v|run|verb
salt|v|jump, leap|verb
grimp|v|climb|verb
naĝ|v|swim|verb
flug|v|fly|verb
fal|v|fall|verb
star|v|stand|verb
sid|v|sit|verb
kuŝ|v|lie down|verb
rest|v|stay, remain|verb
halt|v|stop, halt|verb
atend|v|wait, expect|verb
komenc|v|begin, start|verb
fin|v|finish, end|verb
daŭr|v|continue, last|verb
ĉes|v|cease, stop|verb
don|v|give|verb
pren|v|take|verb
ricev|v|receive, get|verb
ten|v|hold, keep|verb
port|v|carry, wear|verb
met|v|put, place|verb
lok|n|place, location|place
tir|v|pull, draw|verb
puŝ|v|push|verb
ĵet|v|throw|verb
kapt|v|catch, capture|verb
send|v|send|verb
alport|v|bring|verb
montr|v|show|verb
kaŝ|v|hide|verb
serĉ|v|search, look for|verb
trov|v|find|verb
malkovr|v|discover|verb
kovr|v|cover|verb
uz|v|use|verb
prov|v|try, test|verb
pen|v|strive, try hard|verb
sukces|v|succeed|verb
erar|v|err, make a mistake|verb
ŝanĝ|v|change|verb
turn|v|turn|verb
mov|v|move|verb
lev|v|lift, raise|verb
mallev|v|lower|verb
romp|v|break|verb
ripar|v|repair, fix|verb
konstru|v|build, construct|verb
kre|v|create|verb
produkt|v|produce|verb
form|n|form, shape|concept
detru|v|destroy|verb
bat|v|beat, strike|verb
frap|v|hit, knock|verb
mortig|v|kill|verb
sav|v|save, rescue|verb
protekt|v|protect|verb
defend|v|defend|verb
atak|v|attack|verb
sekv|v|follow|verb
konduk|v|lead, conduct|verb
pel|v|drive, chase|verb
pas|v|pass|verb
transir|v|cross|verb
renkont|v|meet|verb
vizit|v|visit|verb
invit|v|invite|verb
salut|v|greet|verb
dank|v|thank|verb
pet|v|ask, request|verb
ofert|v|offer|verb
promes|v|promise|verb
konsent|v|agree, consent|verb
rifuz|v|refuse|verb
permes|v|allow, permit|verb
malpermes|v|forbid|verb
rekomend|v|recommend|verb
konsil|v|advise|verb
avert|v|warn|verb
klar|a|clear|adj
pruvi|v|prove|verb
pruv|v|prove|verb
indik|v|indicate|verb
asert|v|assert, claim|verb
rakont|v|narrate|verb
raport|v|report|verb
inform|v|inform|verb
sciig|v|notify|verb
anonc|v|announce|verb
diskut|v|discuss|verb
disput|v|argue, dispute|verb
kverel|v|quarrel|verb
lud|v|play|verb
danc|v|dance|verb
fest|v|celebrate|verb
vojaĝ|v|travel, journey|verb
ekzist|v|exist|verb
okaz|v|happen, occur|verb
ŝajn|v|seem, appear|verb
aper|v|appear|verb
malaper|v|disappear|verb
depend|v|depend|verb
aparten|v|belong|verb
enhav|v|contain|verb
inkluziv|v|include|verb
mank|v|lack, be missing|verb
sufiĉ|v|suffice, be enough|verb
kresk|v|grow|verb
pliig|v|increase|verb
malpliig|v|decrease|verb
kompar|v|compare|verb
mezur|v|measure|verb
kalkul|v|calculate, count|verb
nombr|n|number|concept
pes|v|weigh|verb
divid|v|divide, share|verb
kunig|v|unite, join|verb
lig|v|tie, link, connect|verb
solv|v|dissolve, solve|verb
kolekt|v|collect, gather|verb
ordig|v|arrange, organize|verb
elekt|v|select, choose|verb
gard|v|guard, keep|verb
zorg|v|care for, look after|verb
atent|v|pay attention|verb
respekt|v|respect|verb
admir|v|admire|verb
laŭd|v|praise|verb
kritik|v|criticize|verb
blam|v|blame|verb
bedaŭr|v|regret|verb
fidi|v|trust|verb
fid|v|trust|verb
tromp|v|deceive, cheat|verb
mensog|v|lie (tell falsehood)|verb
ŝpar|v|save (money/resources)|verb
elspez|v|spend|verb
gajn|v|earn, gain, win|verb

# --- Time, Numbers, Science, Arts, Philosophy & Misc ---
temp|n|time|time
jar|n|year|time
jarcent|n|century|time
monat|n|month|time
semajn|n|week|time
tag|n|day|time
nokt|n|night|time
maten|n|morning|time
vesper|n|evening|time
hor|n|hour, o'clock|time
minut|n|minute|time
sekund|n|second|time
moment|n|moment|time
epok|n|era, epoch|time
pasint|a|past|time
estont|a|future|time
dat|n|date|time
kalendar|n|calendar|time
lund|n|Monday|time
mard|n|Tuesday|time
merkred|n|Wednesday|time
ĵaŭd|n|Thursday|time
vendred|n|Friday|time
sabat|n|Saturday|time
dimanĉ|n|Sunday|time
januar|n|January|time
februar|n|February|time
mart|n|March|time
april|n|April|time
maj|n|May|time
juni|n|June|time
juli|n|July|time
aŭgust|n|August|time
septembr|n|September|time
oktobr|n|October|time
novembr|n|November|time
decembr|n|December|time
nul|num|zero|num
unu|num|one|num
du|num|two|num
tri|num|three|num
kvar|num|four|num
kvin|num|five|num
ses|num|six|num
sep|num|seven|num
ok|num|eight|num
naŭ|num|nine|num
dek|num|ten|num
cent|num|hundred|num
mil|num|thousand|num
milion|num|million|num
miliard|num|billion|num
par|n|pair, couple|concept
pec|n|piece|concept
part|n|part|concept
duon|n|half|concept
kvant|n|quantity, amount|concept
kvalit|n|quality|concept
grad|n|degree, grade|concept
nivel|n|level|concept
metr|n|metre|concept
gram|n|gram|concept
litr|n|litre|concept
scienco|n|science|concept
scienc|n|science|concept
matematik|n|mathematics|concept
fizik|n|physics|concept
kemi|n|chemistry|concept
biologi|n|biology|concept
medicin|n|medicine|concept
filozofi|n|philosophy|concept
psikologi|n|psychology|concept
religi|n|religion|concept
di|n|god|concept
anim|n|soul|concept
spirit|n|spirit|concept
anĝel|n|angel|concept
diabl|n|devil|concept
ĉiel|n|heaven, sky|nature
art|n|art|concept
muzik|n|music|concept
melodi|n|melody|concept
ritm|n|rhythm|concept
kanto|n|song|concept
instrument|n|instrument|object
pian|n|piano|object
gitar|n|guitar|object
violon|n|violin|object
flut|n|flute|object
tambur|n|drum|object
skulpt|v|sculpt|verb
arkitektur|n|architecture|concept
kultur|n|culture|concept
tradici|n|tradition|concept
lingv|n|language|book
esperant|n|Esperanto|book
fundament|n|foundation, Fundamento|concept
princip|n|principle|concept
regul|n|rule|concept
sistem|n|system|concept
metod|n|method|concept
teori|n|theory|concept
praktik|n|practice|concept
ekzempl|n|example|concept
model|n|model|concept
projekt|n|project|concept
rezult|n|result|concept
kaŭz|n|cause|concept
efik|n|effect|concept
ŝanc|n|chance, luck|concept
sort|n|fate, destiny|concept
risk|n|risk|concept
danĝer|n|danger|concept
sekur|a|safe|adj
povo|n|power|concept
fort|n|strength, force|concept
energi|n|energy|concept
elektr|n|electricity|concept
magnet|n|magnet|object
atom|n|atom|concept
molekul|n|molecule|concept
ĉel|n|cell|concept
planed|n|planet|nature
galaksi|n|galaxy|nature
univers|n|universe|nature
spac|n|space|concept
direkt|n|direction|concept
nord|n|north|concept
sud|n|south|concept
orient|n|east|concept
okcident|n|west|concept
flank|n|side|concept
angul|n|corner, angle|concept
rand|n|edge, rim, margin|concept
fin|n|end|concept
komenc|n|beginning|concept
supr|n|top, upper part|concept
fund|n|bottom, depth|concept
intern|a|internal, inside|adj
ekstern|a|external, outside|adj
ekster|prep|outside|prep
afer|n|matter, affair, thing|concept
objekt|n|object, thing|concept
aĵ|n|thing, concrete item|concept
situaci|n|situation|concept
kondiĉ|n|condition|concept
stat|n|state, condition|concept
manier|n|manner, way|concept
form|n|shape, form|concept
bild|n|image, picture|book
son|n|sound|concept
vort|n|word|book
fakto|n|fact|concept
fakt|n|fact|concept
ver|n|truth|concept
logik|n|logic|concept
raci|n|reason, rationality|concept
sent|n|feeling, sense|concept
emoci|n|emotion|concept
humur|n|humour, mood|concept
karakter|n|character|concept
person|n|person|person
identec|n|identity|concept
honor|n|honour|concept
glor|n|glory|concept
fam|n|fame|concept
sukces|n|success|concept
progres|n|progress|concept
evolu|v|develop, evolve|verb
eduk|v|educate|verb
ekzamen|n|exam, examination|concept
diplom|n|diploma|object
universitat|n|university|place
akademi|n|academy|place
ŝak|n|chess|concept
sport|n|sport|concept
pilk|n|ball|object
flago|n|flag|object
flag|n|flag|object
kron|n|crown|object
glav|n|sword|object
ŝild|n|shield|object
sago|n|arrow|object
sag|n|arrow|object
paf|v|shoot|verb
ĉas|v|hunt|verb
fiŝkapt|v|fish (catch fish)|verb
plant|v|plant|verb
rikolt|v|harvest|verb
plug|v|plough|verb
ŝpin|v|spin (yarn)|verb
teks|v|weave|verb
forĝ|v|forge (metal)|verb
pentraĵ|n|painting|object
statu|n|statue|object
monument|n|monument|place
tombe|n|tomb|place
tomb|n|grave, tomb|place
`

// Standalone function words, pronouns, prepositions, conjunctions, adverbs, and correlatives.
const eoStandaloneData = `
la|article|the (invariable definite article)
kaj|conj|and
sed|conj|but
aŭ|conj|or
ĉar|conj|because, for
ke|conj|that (subordinating conjunction)
se|conj|if
do|conj|so, therefore, consequently
nek|conj|neither, nor
kvankam|conj|although, though
dum|conj|while, during
ĝis|prep|until, up to, as far as
ol|conj|than (in comparisons)
ja|adv|indeed, certainly (emphasis)
jen|intj|behold, here is
jes|intj|yes
ne|adv|no, not
nur|adv|only, merely
ankaŭ|adv|also, too
eĉ|adv|even
jam|adv|already
ankoraŭ|adv|still, yet
baldaŭ|adv|soon
hieraŭ|adv|yesterday
hodiaŭ|adv|today
morgaŭ|adv|tomorrow
nun|adv|now
tuj|adv|immediately, right away
tre|adv|very
tro|adv|too (excessively)
pli|adv|more
plej|adv|most
preskaŭ|adv|almost, nearly
apenaŭ|adv|hardly, barely
almenaŭ|adv|at least
kvazaŭ|adv|as if, as though
ĉi|adv|proximity particle (ĉi tiu = this, ĉi tie = here)
for|adv|away
plu|adv|further, longer
ĉirkaŭ|prep|around, approximately
mi|pron|I, me
vi|pron|you
li|pron|he, him
ŝi|pron|she, her
ĝi|pron|it
si|pron|oneself (3rd-person reflexive)
ni|pron|we, us
ili|pron|they, them
oni|pron|one, people in general
al|prep|to, toward
antaŭ|prep|before, in front of
apud|prep|beside, next to
ĉe|prep|at, by, with
da|prep|of (quantity/measure: glaso da akvo)
de|prep|of, from, by
ekster|prep|outside
el|prep|out of, from
en|prep|in, into
inter|prep|between, among
je|prep|universal indefinite preposition (time, measure)
kontraŭ|prep|against, opposite
krom|prep|besides, except
kun|prep|with (accompaniment)
laŭ|prep|according to, along
malgraŭ|prep|despite, in spite of
per|prep|by means of, with (instrument)
po|prep|at the rate of, each
por|prep|for, in order to
post|prep|after, behind
preter|prep|past, beyond
pri|prep|about, concerning
pro|prep|because of, due to
sen|prep|without
sub|prep|under, beneath
super|prep|above, over
sur|prep|on, upon
tra|prep|through
trans|prep|across, on the other side of
ĉu|conj|whether (yes/no question particle)
ho|intj|oh!
nu|intj|well! now then!
ve|intj|alas! woe!
adiau|intj|farewell, goodbye
adiaŭ|intj|farewell, goodbye
bonvolu|intj|please (lit. 'will well')
dankon|intj|thank you
saluton|intj|hello, greetings
`

func init() {
	for _, p := range eoOfficialPrefixes {
		eoPrefixMap[p.Form] = p
	}
	for _, p := range eoCompoundPrefixes {
		eoPrefixMap[p.Form] = p
	}
	for _, s := range eoOfficialSuffixes {
		eoSuffixMap[s.Form] = s
	}

	// Parse core roots table
	for _, raw := range strings.Split(eoCoreRootsData, "\n") {
		line := strings.TrimSpace(raw)
		if line == "" || strings.HasPrefix(line, "#") {
			continue
		}
		parts := strings.Split(line, "|")
		if len(parts) < 3 {
			continue
		}
		root := strings.TrimSpace(parts[0])
		pos := strings.TrimSpace(parts[1])
		gloss := strings.TrimSpace(parts[2])
		tag := ""
		if len(parts) >= 4 {
			tag = strings.TrimSpace(parts[3])
		}
		if root != "" {
			eoRoots[root] = eoRootInfo{Root: root, POS: pos, Gloss: gloss, Tag: tag}
		}
	}

	// Parse standalone function words
	for _, raw := range strings.Split(eoStandaloneData, "\n") {
		line := strings.TrimSpace(raw)
		if line == "" || strings.HasPrefix(line, "#") {
			continue
		}
		parts := strings.Split(line, "|")
		if len(parts) < 3 {
			continue
		}
		w := strings.TrimSpace(parts[0])
		eoStandalone[w] = eoRootInfo{Root: w, POS: strings.TrimSpace(parts[1]), Gloss: strings.TrimSpace(parts[2])}
	}

	// Generate all 45 Correlatives (Tabelvortoj) automatically
	corrPre := []struct{ form, meaning string }{
		{"ki", "what / which"},
		{"ti", "that"},
		{"i", "some / any"},
		{"ĉi", "every / all"},
		{"neni", "no / none"},
	}
	corrSuf := []struct{ form, pos, desc string }{
		{"o", "pronoun", "thing"},
		{"u", "pronoun", "person / individual"},
		{"a", "adjective", "kind / sort"},
		{"e", "adverb", "place"},
		{"am", "adverb", "time"},
		{"el", "adverb", "manner / way"},
		{"al", "adverb", "reason / cause"},
		{"om", "adverb", "amount / quantity"},
		{"es", "pronoun", "possession (whose / someone's)"},
	}
	corrGloss := map[string]string{
		"kio": "what (thing)", "kiu": "who, which", "kia": "what kind of", "kie": "where", "kiam": "when", "kiel": "how", "kial": "why", "kiom": "how much / how many", "kies": "whose",
		"tio": "that (thing)", "tiu": "that (one/person)", "tia": "such, that kind of", "tie": "there", "tiam": "then", "tiel": "thus, so, in that way", "tial": "therefore, for that reason", "tiom": "so much / so many", "ties": "that one's",
		"io": "something", "iu": "someone, some", "ia": "some kind of", "ie": "somewhere", "iam": "sometime, ever", "iel": "somehow", "ial": "for some reason", "iom": "some, somewhat", "ies": "someone's",
		"ĉio": "everything", "ĉiu": "everyone, each, every", "ĉia": "every kind of", "ĉie": "everywhere", "ĉiam": "always", "ĉiel": "in every way", "ĉial": "for every reason", "ĉiom": "all of it, the whole amount", "ĉies": "everyone's",
		"nenio": "nothing", "neniu": "nobody, no one, none", "nenia": "no kind of", "nenie": "nowhere", "neniam": "never", "neniel": "in no way", "nenial": "for no reason", "neniom": "none at all", "nenies": "nobody's",
	}
	for _, p := range corrPre {
		for _, s := range corrSuf {
			w := p.form + s.form
			g := corrGloss[w]
			if g == "" {
				g = p.meaning + " (" + s.desc + ")"
			}
			eoStandalone[w] = eoRootInfo{Root: w, POS: s.pos, Gloss: g + " [correlative: " + p.form + "- + -" + s.form + "]", UnuaLibro: true}
			eoUnuaLibroSet[w] = true
		}
	}

	// Merge ALL original 1887 Zamenhof Unua Libro Vortaro entries (~920 roots/words)
	// and flag every single one with UnuaLibro = true.
	for _, u := range db.UnuaLibroEntries {
		root := strings.ToLower(strings.TrimSpace(u.Root))
		head := strings.ToLower(strings.TrimSpace(u.Headword))
		if root == "" {
			continue
		}
		eoUnuaLibroSet[root] = true
		if head != "" {
			eoUnuaLibroSet[strings.TrimRight(head, "!")] = true
		}
		if u.POS == "ending" || u.POS == "prefix" || u.POS == "suffix" {
			continue
		}
		isStandalone := u.POS == "prep" || u.POS == "conj" || u.POS == "pron" || u.POS == "num" || u.POS == "particle" || u.POS == "article" || u.POS == "interj" || (u.POS == "adv" && !strings.HasSuffix(head, "e"))
		if isStandalone {
			if ex, ok := eoStandalone[root]; ok {
				ex.UnuaLibro = true
				eoStandalone[root] = ex
			} else {
				eoStandalone[root] = eoRootInfo{Root: root, POS: u.POS, Gloss: u.Gloss, UnuaLibro: true}
			}
			continue
		}
		shortPOS := u.POS
		switch u.POS {
		case "noun":
			shortPOS = "n"
		case "verb":
			shortPOS = "v"
		case "adj":
			shortPOS = "a"
		}
		if ex, ok := eoRoots[root]; ok {
			ex.UnuaLibro = true
			eoRoots[root] = ex
		} else {
			eoRoots[root] = eoRootInfo{Root: root, POS: shortPOS, Gloss: u.Gloss, UnuaLibro: true}
		}
	}

	// Merge ALL 2,633 official 1905 Fundamento Universala Vortaro roots + curated modern vocabulary & phrases!
	for _, u := range db.UniversalaVortaroEntries() {
		root := strings.ToLower(strings.TrimSpace(u.Root))
		head := strings.ToLower(strings.TrimSpace(u.Headword))
		if root == "" {
			continue
		}
		if u.Category == "modern" || u.Category == "phrase" {
			eoModernPhrases = append(eoModernPhrases, u)
			eoPhraseByNorm[NormalizeEsperanto(u.Root)] = u
			eoPhraseByNorm[NormalizeEsperanto(u.Headword)] = u
		}
		if u.IsUV1905 {
			eoUV1905Set[root] = true
			if head != "" {
				eoUV1905Set[strings.TrimRight(head, "!")] = true
			}
		}
		if u.POS == "ending" || u.POS == "affix" || u.POS == "prefix" || u.POS == "suffix" || u.Category == "phrase" || strings.Contains(root, " ") {
			continue
		}
		isStandalone := u.POS == "preposition" || u.POS == "conjunction" || u.POS == "pronoun" || u.POS == "numeral" || u.POS == "particle" || u.POS == "interjection" || (u.POS == "adverb" && !strings.HasSuffix(head, "e"))
		if isStandalone {
			if ex, ok := eoStandalone[root]; ok {
				if u.IsUV1905 {
					ex.UniversalaVortaro = true
				}
				eoStandalone[root] = ex
			} else {
				eoStandalone[root] = eoRootInfo{Root: root, POS: u.POS, Gloss: u.Gloss, UnuaLibro: eoUnuaLibroSet[root], UniversalaVortaro: u.IsUV1905, Category: u.Category}
			}
			continue
		}
		// Never overwrite or shadow official prefixes/suffixes (e.g. ej, ist, estr, ar, ul, in, ad, mal, re)
		// in eoRoots so the predictive morphological analyzer always parses them as true affixes!
		if _, isPref := eoPrefixMap[root]; isPref {
			continue
		}
		if _, isSuf := eoSuffixMap[root]; isSuf {
			continue
		}
		// Keep compound modern words (like samideano, flughaveno, kafejo, libroservo) in eoModernPhrases
		// without turning them into opaque atomic roots that would bypass agglutination.
		if u.Category == "modern" {
			if stem := strings.TrimRight(root, "oiae"); stem == "samidean" || stem == "flughaven" || stem == "kafej" || stem == "libroserv" || stem == "memeldonad" || stem == "senpag" || stem == "boneg" || stem == "sendub" || stem == "alivort" || stem == "entut" || stem == "dosieruj" || stem == "komputil" || stem == "retpaĝ" || stem == "retej" || stem == "retpoŝt" || stem == "retmesaĝ" || stem == "retbutik" || stem == "programar" || stem == "programist" || stem == "malfermkod" || stem == "datumbaz" || stem == "klimatŝanĝ" || stem == "daŭripov" || stem == "denaskul" || stem == "esperantuj" {
				continue
			}
		}
		// Strip grammatical ending on modern single-word citation forms so predictive agglutination recognizes them as roots too.
		stemRoot := root
		if u.Category == "modern" && len([]rune(root)) >= 5 {
			for _, end := range []string{"o", "i", "a", "e"} {
				if strings.HasSuffix(root, end) {
					stemRoot = strings.TrimSuffix(root, end)
					break
				}
			}
		}
		if _, isPref := eoPrefixMap[stemRoot]; isPref {
			continue
		}
		if _, isSuf := eoSuffixMap[stemRoot]; isSuf {
			continue
		}
		shortPOS := u.POS
		switch u.POS {
		case "noun":
			shortPOS = "n"
		case "verb":
			shortPOS = "v"
		case "adj":
			shortPOS = "a"
		}
		if ex, ok := eoRoots[stemRoot]; ok {
			if u.IsUV1905 {
				ex.UniversalaVortaro = true
			}
			eoRoots[stemRoot] = ex
		} else {
			eoRoots[stemRoot] = eoRootInfo{
				Root:              stemRoot,
				POS:               shortPOS,
				Gloss:             u.Gloss,
				UnuaLibro:         eoUnuaLibroSet[stemRoot],
				UniversalaVortaro: u.IsUV1905,
				Category:          u.Category,
			}
		}
	}
}

// IsUniversalaVortaroWord reports whether a word or root appears in Zamenhof's 1905 Fundamento Universala Vortaro.
func IsUniversalaVortaroWord(word string) bool {
	w := NormalizeEsperanto(word)
	if w == "" {
		return false
	}
	if eoUV1905Set[w] {
		return true
	}
	if r, ok := eoRoots[w]; ok && r.UniversalaVortaro {
		return true
	}
	if s, ok := eoStandalone[w]; ok && s.UniversalaVortaro {
		return true
	}
	return false
}

// IsUnuaLibroWord reports whether an Esperanto word or root originates in Zamenhof's 1887 Unua Libro.
func IsUnuaLibroWord(word string) bool {
	w := NormalizeEsperanto(word)
	if w == "" {
		return false
	}
	if eoUnuaLibroSet[w] {
		return true
	}
	if r, ok := eoRoots[w]; ok && r.UnuaLibro {
		return true
	}
	if s, ok := eoStandalone[w]; ok && s.UnuaLibro {
		return true
	}
	return false
}

// EsperantoAffixCatalog returns the full reference lists of official prefixes,
// productive compounding prefixes, and official suffixes for the Esperanto 101 UI.
type EsperantoAffixCatalog struct {
	OfficialPrefixes       []eoAffixInfo `json:"officialPrefixes"`
	CompoundPrefixes       []eoAffixInfo `json:"compoundPrefixes"`
	OfficialSuffixes       []eoAffixInfo `json:"officialSuffixes"`
	RootCount              int           `json:"rootCount"`
	UnuaLibroCount         int           `json:"unuaLibroCount"`
	UniversalaVortaroCount int           `json:"universalaVortaroCount"`
	ModernPhrasesCount     int           `json:"modernPhrasesCount"`
}

func GetEsperantoAffixCatalog() EsperantoAffixCatalog {
	return EsperantoAffixCatalog{
		OfficialPrefixes:       eoOfficialPrefixes,
		CompoundPrefixes:       eoCompoundPrefixes,
		OfficialSuffixes:       eoOfficialSuffixes,
		RootCount:              len(eoRoots) + len(eoStandalone),
		UnuaLibroCount:         len(db.UnuaLibroEntries),
		UniversalaVortaroCount: len(eoUV1905Set),
		ModernPhrasesCount:     len(eoModernPhrases),
	}
}

// eoCitationWord formats a root as its natural Esperanto citation headword.
func eoCitationWord(r eoRootInfo) string {
	switch r.POS {
	case "v":
		return r.Root + "i"
	case "a":
		return r.Root + "a"
	case "adv":
		return r.Root + "e"
	case "num", "prep", "pron", "conj", "intj", "article":
		return r.Root
	default:
		return r.Root + "o"
	}
}

func eoPOSLabel(pos string) string {
	switch pos {
	case "n":
		return "noun"
	case "v":
		return "verb"
	case "a":
		return "adjective"
	case "adv":
		return "adverb"
	case "num":
		return "numeral"
	case "prep":
		return "preposition"
	case "pron":
		return "pronoun"
	case "conj":
		return "conjunction"
	case "intj":
		return "interjection"
	default:
		return pos
	}
}
