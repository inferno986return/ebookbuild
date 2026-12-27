package dictionary

import (
	"fmt"
	"html"
	"io/fs"
	"os"
	"path/filepath"
	"regexp"
	"sort"
	"strings"
	"unicode"

	"github.com/inferno986return/ebookbuild/internal/db"
)

func fmtKoineLookupDef(ke db.KoineEntry) string {
	var parts []string
	parts = append(parts, ke.Definition)
	if ke.Strongs != "" {
		parts = append(parts, "["+ke.Strongs+"]")
	}
	if ke.BibleVerses != "" {
		parts = append(parts, "Bible refs: "+ke.BibleVerses)
	}
	return strings.Join(parts, " · ")
}

func fmtCopticLookupDef(ce db.CopticEntry) string {
	var parts []string
	parts = append(parts, ce.Definition)
	meta := strings.TrimSpace(ce.Dialect + " · " + ce.Origin)
	if meta != "·" && meta != "" {
		parts = append(parts, "["+meta+"]")
	}
	if ce.BibleVerses != "" {
		parts = append(parts, "Refs: "+ce.BibleVerses)
	}
	return strings.Join(parts, " · ")
}

// ProjectWordCandidate describes an unknown word discovered inside an EPUB project,
// classified by the Typo-Guard engine so typos are flagged & unchecked by default.
type ProjectWordCandidate struct {
	Word         string `json:"word"`
	Lower        string `json:"lower"`
	Count        int    `json:"count"`
	IsProperNoun bool   `json:"isProperNoun"`
	Status       string `json:"status"`     // "safe" (auto-checked) or "typo-suspect" (unchecked for review)
	Reason       string `json:"reason"`     // Human-readable explanation of why it was classified this way
	Suggestion   string `json:"suggestion"` // Closest known word if likely typo (Damerau-Levenshtein <= 1..2)
	FirstFile    string `json:"firstFile"`
	FirstLine    int    `json:"firstLine"`
	Context      string `json:"context"`
}

// ProjectHarvestReport summarizes a typo-guarded scan of an EPUB project's XHTML/HTML chapters.
type ProjectHarvestReport struct {
	ProjectPath  string                 `json:"projectPath"`
	FilesScanned int                    `json:"filesScanned"`
	TotalTokens  int                    `json:"totalTokens"`
	UniqueWords  int                    `json:"uniqueWords"`
	AlreadyKnown int                    `json:"alreadyKnown"`
	SafeCount    int                    `json:"safeCount"`
	SuspectCount int                    `json:"suspectCount"`
	Candidates   []ProjectWordCandidate `json:"candidates"`
}

var (
	reProjStripHead   = regexp.MustCompile(`(?is)<(head|style|script)[^>]*>[\s\S]*?</(head|style|script)>`)
	reProjStripTags   = regexp.MustCompile(`<[^>]+>`)
	reProjWordToken     = regexp.MustCompile(`\p{L}[\p{L}'’\-]{1,40}`)
	reProjSpaceCollapse = regexp.MustCompile(`\s+`)
)

func hasTripleLetter(s string) bool {
	var prev rune
	run := 0
	for _, r := range s {
		if unicode.IsLetter(r) && r == prev {
			run++
			if run >= 3 {
				return true
			}
		} else {
			prev = r
			run = 1
		}
	}
	return false
}

// Core everyday English word list so project harvesting focuses on genuine domain words,
// character/place names, foreign terms, and typos rather than flagging common English prose.
var commonEnglishWords map[string]struct{}

func init() {
	raw := `
a about above across act active actual actually add added adding addition address admit adopt adult advance after again against age agency agent ago agree agreed ahead air all allow allowed almost alone along already also although always am among amount an ancient and anger angle animal another answer any anyone anything anyway apart appear appeared apple apply approach april area argue arm army around arrange arrive art article artist as ask asked asking asleep aspect assume at attack attempt attend attention attitude audience august author authority auto autumn available average avoid awake award aware away
back bad badly bag balance ball band bank bar bare barely base based basic basis basket bath battle be bear beat beautiful became because become becomes becoming bed bedroom bee beef been before began begin beginning begun behind being belief believe bell belong below belt bench bend beneath benefit beside besides best bet better between beyond bible big bill billion bind bird birth bit bite black blade blame blank blind block blood blow blue board boat body boil bone book boot border bore born borrow boss both bother bottle bottom bought bound bow bowl box boy brain branch brand brave bread break breakfast breath breathe bridge brief bright bring broad broke broken brother brought brown brush budget build building built bulk bullet bunch burden burn burst bury bus bush business busy but butter button buy by
cabin cabinet cable cafe cage cake calculate call called calling calm came camera camp campaign can canal cancel cancer candidate candle candy cap capable capacity capital captain capture car carbon card care career careful carefully carry case cash cast castle cat catch category cause ceiling celebrate cell center centre century certain certainly chain chair chairman challenge chamber champion chance change changed channel chapter character charge charity charm chart chase cheap check cheek cheer cheese chemical chest chicken chief child childhood children chill china chip chocolate choice choose chose chosen church cigarette circle citizen city civil claim class classic classroom clay clean clear clearly clerk click client cliff climate climb clinic clock close closed closely closer cloth clothes cloud club clue cluster coach coal coast coat code coffee coin cold collapse collar collect collection college color colour column combine come comedy comfort comfortable command comment commercial commission commit committee common communicate community company compare comparison compete competition complain complete completely complex component compose computer concentrate concept concern concerned concert conclude conclusion concrete condition conduct conference confidence confident confirm conflict confuse confusion connect connection conscious consequence consider considerable consist consistent constant construct consult consume consumer contact contain contemporary content contest context continue continuous contract contrast contribute control convention conversation convert convince cook cookie cool cope copy core corn corner corporate correct cost cottage cotton couch could council count counter country county couple courage course court cousin cover covered cow crack craft crash crazy cream create creation creative creature credit crew crime criminal crisis critic critical criticism crop cross crowd crown crucial cruel crush cry crystal cultural culture cup cupboard cure curious current currently curtain curve custom customer cut cycle
dad daily damage dance danger dangerous dare dark darkness data date daughter dawn day dead deal dealer dear death debate debt decade december decide decision deck declare decline decorate decrease deep deeply deer defeat defend defense define definite definitely definition degree delay delete delicate delight deliver delivery demand democracy democratic demonstrate deny department depend dependent deposit depress depression depth derive describe description desert deserve design designer desire desk desperate despite destroy destruction detail detect determine develop development device devil devote dialogue diamond diary did die diet differ difference different difficult difficulty dig digital dimension dinner direct direction directly director dirt dirty disappear disaster discipline discover discovery discuss discussion disease dish disk dismiss display distance distant distinct distribute distribution district disturb divide division divorce do doctor document dog dollar domain domestic dominate donate done door double doubt down dozen draft drag drama dramatic draw drawer drawing dream dress dried drift drill drink drive driver drop drove drug drum dry duck due dull dumb during dust duty
each eager ear early earn earth ease easily east eastern easy eat economic economics economy edge edit edition editor educate education effect effective effectively efficiency efficient effort egg eight eighteen eighth eighty either elbow elder elect election electric electricity electronic element elephant elevate elevator eleven else elsewhere email embrace emerge emergency emotion emotional emphasis emphasize empire employ employee employer employment empty enable encounter encourage end enemy energy enforce engage engine engineer engineering english enhance enjoy enormous enough ensure enter enterprise entertain enthusiasm entire entirely entrance entry envelope environment environmental episode equal equally equip equipment era error escape especially essay essential establish estate estimate etc eternal ethics ethnic europe european evaluate even evening event eventually ever every everybody everyday everyone everything everywhere evidence evil evolution evolve exact exactly exam examine example exceed excellent except exception exchange excite excited excitement exclude excuse execute executive exercise exhaust exhibit exist existence exit expand expect expectation expense expensive experience experiment expert explain explanation explode explore explosion export expose express expression extend extension extensive extent external extra extraordinary extreme extremely eye
fabric face facility fact factor factory fade fail failure faint fair fairly faith fall false familiar family famous fan fancy far farm farmer fashion fast fat fatal fate father fault favor favour favorite favourite fear feature february federal fee feed feel feeling feet fell fellow female fence festival fetch fever few fiber fibre fiction field fifteen fifth fifty fight figure file fill film filter final finally finance financial find finding fine finger finish fire firm first fish fist fit five fix fixed flag flame flash flat flavor flavour flaw flee flesh flight float flood floor flour flow flower fluid fly focus fog fold folk follow following fond food fool foot football for forbid force forecast foreign forest forever forget forgive fork form formal format formation former formula forth fortune forty forward found foundation founder fountain four fourteen fourth frame framework frank free freedom freeze french frequent frequently fresh friday friend friendly friendship frighten from front frost fruit frustrate fry fuel full fully fun function fund fundamental funeral funny fur furniture furthermore future
gain galaxy gallery game gang gap garage garbage garden garlic gas gate gather gave gay gaze gear gender gene general generally generate generation generous genius gentle gentleman gently genuine geography get ghost giant gift girl girlfriend give given glad glance glass globe glory glove glow glue go goal goat god gold golden golf gone good goodbye goods goose gospel govern government governor grace grade gradual gradually grain grammar grand grandfather grandmother grant grape graph grasp grass grateful grave gravity gray great greatly green greet grey grief grill grin grind grip grocery gross ground group grow growth guarantee guard guess guest guide guideline guilt guilty guitar gun guy
habit had hair half hall hammer hand handful handle hang happen happily happy harbor harbour hard hardly harm harmony hat hate have he head headline headquarters heal health healthy hear heard hearing heart heat heaven heavily heavy heel height held hell hello helmet help helpful hence her herb here heritage hero hesitate hey hi hidden hide high highlight highly highway hill him himself hint hip hire his historian historic historical history hit hold hole holiday hollow holy home honest honey honor honour hook hope horizon horn horror horse hospital host hot hotel hour house household housing how however huge human humble humor humour hundred hung hunger hungry hunt hurry hurt husband
ice idea ideal identify identity if ignore ill illegal illness illustrate image imagination imagine immediate immediately immense impact implement imply import importance important impose impossible impress impression impressive improve improvement in inch incident include including income increase increased increasing indeed independence independent index indicate individual indoor industrial industry infant infect infection inflation influence inform information ingredient inhabit initial initially initiative injure injury ink inner innocent input inquiry insect insert inside insist inspect inspire install instance instant instead instinct institute institution instruct instruction instrument insult insurance insure intact integrate intellectual intelligence intelligent intend intense intention interact interest interested interesting internal international internet interpret interrupt interval interview into introduce introduction invade invasion invent invention invest investigate investigation investment investor invisible invite involve involved iron island isolate issue it item its itself
jacket jail jam january jar jaw jazz jealous jeans jet jewel job join joint joke journal journalist journey joy judge judgment juice july jump june jungle junior jury just justice justify
keen keep kept kettle key keyboard kick kid kill killer kilometer kilometre kind king kingdom kiss kit kitchen knee kneel knew knife knight knock knot know knowledge known
label labor labour lace lack ladder lady lake lamb lamp land landscape lane language lap large largely laser last late lately later latest latin latter laugh launch laundry law lawn lawsuit lawyer lay layer lazy lead leader leadership leading leaf league lean leap learn learned learning least leather leave lecture led left leg legacy legal legend legislation legitimate lemon lend length lens less lesson let letter level liberal liberty library license licence lid lie life lift light like likely limb limit limited line link lion lip liquid list listen literally literary literature little live lively liver living load loan lobby local locate location lock lodge log logic logical lonely long look loop loose lord lose loss lost lot loud love lovely lover low lower loyal luck lucky luggage lump lunch lung luxury
machine mad magazine magic magnet magnificent maid mail main mainly maintain maintenance major majority make maker male mall mama man manage management manager manner mansion manual manufacture manufacturer many map march margin marine mark market marketing marriage married marry mask mass massive master match mate material math mathematics matter mature maximum may maybe mayor me meal mean meaning means meanwhile measure measurement meat mechanism media medical medicine medium meet meeting melt member membership memory mental mention menu merchant mercy mere merely merge merit mess message metal meter metre method metric middle midnight might mild mile military milk mill million mind mine mineral minimal minimum minister minor minority minute miracle mirror miss missile mission mistake mix mixed mixture mobile mode model moderate modern modest modify module mom moment monday money monitor monkey monster month monthly mood moon moral more moreover morning mortal mortgage most mostly mother motion motivate motive motor mount mountain mouse mouth move movement movie much mud multiple multiply murder muscle museum music musical musician must mutual my myself mystery myth
nail naked name narrative narrow nation national native natural naturally nature near nearby nearly neat necessarily necessary neck need needle negative neglect neighbor neighbour neighborhood neighbourhood neither nerve nervous nest net network neutral never nevertheless new newly news newspaper next nice nick night nine nineteen ninety ninth no noble nobody nod noise noisy none nonetheless noon nor norm normal normally north northern nose not note notebook nothing notice notion noun novel november now nowhere nuclear number numerous nurse nut
oak obey object objective obligation observe obtain obvious obviously occasion occasional occasionally occupation occupy occur ocean october odd odds of off offense offensive offer office officer official often oh oil okay old olympic on once one ongoing onion online only onto open opening operate operation operator opinion opponent opportunity oppose opposite opposition opt option or oral orange orbit order ordinary organ organic organization organize origin original originally other otherwise ought our ours ourselves out outcome outdoor outer outfit outlet outline output outside outstanding oven over overall overcome overlook overnight owe own owner ownership oxygen
pace pack package pad page paid pain painful paint painter painting pair palace pale palm pan panel panic pants paper parade paragraph parallel parent park parking parliament part partial partially participate particular particularly partly partner partnership party pass passage passenger passion passive past pat patch patent path patience patient pattern pause pay payment peace peaceful peak peanut pear peasant peculiar peer pen penalty pencil people pepper per perceive percent percentage perception perfect perfectly perform performance perhaps period permanent permission permit person personal personality personally personnel perspective persuade pet phase phenomenon philosophy phone photo photograph photographer phrase physical physically physician piano pick picture pie piece pig pile pill pillow pilot pin pine pink pint pioneer pipe pit pitch pity pizza place plain plan plane planet planning plant plastic plate platform play player pleasant please pleasure plenty plot plug plunge plus pocket poem poet poetry point poison pole police policy polish polite political politician politics poll pollution pond pool poor pop popular population porch pork port portion portrait pose position positive possess possession possibility possible possibly post pot potato potential potentially pound pour poverty powder power powerful practical practice praise pray prayer preach precise precisely predict prefer preference pregnant prejudice preliminary premise premium prepare presence present preserve president press pressure presume pretend pretty prevent previous previously price pride priest primary prime primitive prince princess principal principle print printer prior priority prison prisoner privacy private privilege prize probable probably problem procedure proceed process produce producer product production profession professional professor profile profit program programme progress project promise promote prompt proof proper properly property proportion proposal propose prospect protect protection protein protest proud prove provide province provision psychological psychology pub public publication publicly publish publisher pull pulse pump punch punish punishment pupil purchase pure purely purple purpose pursue push put puzzle
qualify quality quantity quarter queen quest question quick quickly quiet quietly quit quite quote
rabbit race racial rack radar radio rage raid rail railroad railway rain raise rake rally ran range rank rapid rapidly rare rarely rat rate rather ratio rational raw reach react reaction read reader readily reading ready real realistic reality realize really realm rear reason reasonable recall receipt receive recent recently reception recipe recognize recommend record recover recovery recruit red reduce reduction refer reference reflect reflection reform refrigerator refuse regard regardless regime region regional register regret regular regularly regulate regulation reinforce reject relate relation relationship relative relatively relax release relevant reliable relief relieve religion religious rely remain remaining remark remarkable remedy remember remind remote removal remove render rent repair repeat replace reply report reporter represent representation representative republic reputation request require requirement rescue research researcher resemble reservation reserve resident resign resist resistance resolve resort resource respect respond response responsibility responsible rest restaurant restore restrict restriction result resume retail retain retire retirement retreat return reveal revenue reverse review revise revision revive revolution revolutionary reward rhythm rib ribbon rice rich rid ride rider ridge ridiculous rifle right rigid ring riot rip rise risk ritual rival river road roar roast rob rock rocket rod role roll roman romantic roof room root rope rose rot rough roughly round route routine row royal rub rubber rubbish rude rug ruin rule ruler rumor rumour run rural rush russian
sack sacred sad saddle safe safely safety said sail saint sake salad salary sale salmon salt same sample sanction sand sandwich sat satellite satisfaction satisfy saturday sauce save saving saw say scale scan scandal scare scared scatter scenario scene schedule scheme scholar scholarship school science scientific scientist scissors scope score scorn scout scramble scratch scream screen screw script sculpture sea seal search season seat second secondary secret secretary section sector secure security see seed seek seem seen seize seldom select selection self sell senate senator send senior sense sensitive sentence separate sequence series serious seriously servant serve service session set setting settle settlement seven seventeen seventh seventy several severe sew sex sexual shade shadow shake shall shallow shame shape share sharp shave she shed sheep sheer sheet shelf shell shelter shift shine ship shirt shock shoe shoot shop shopping shore short shortly shot should shoulder shout shove show shower shrink shrug shut shy sick side sigh sight sign signal signature significance significant significantly silence silent silk silly silver similar similarly simple simply sin since sing singer single sink sir sister sit site situation six sixteen sixth sixty size sketch ski skill skilled skin skip skirt sky slam slap slave sleep sleeve slice slide slight slightly slim slip slope slot slow slowly small smart smash smell smile smoke smooth snap snatch sneak snow so soak soap soccer social society sock sodium soft software soil solar sold soldier sole solid solution solve some somebody somehow someone something sometimes somewhat somewhere son song soon sore sorrow sorry sort soul sound soup source south southern soviet space spare spark speak speaker special specialist species specific specifically specify specimen spectacle speech speed spell spend spent sphere spice spider spill spin spine spirit spiritual spite split spoil spoke spoken sponsor spoon sport spot spouse spray spread spring spy squad square squeeze stable stack stadium staff stage stain stair stake stale stall stamp stand standard standing star stare start starve state statement station statistics statue status stay steady steak steal steam steel steep steer stem step stereo stick stiff still stimulate sting stir stock stomach stone stood stool stop storage store storm story stove straight strain strand strange stranger strap strategy straw stream street strength strengthen stress stretch strict strictly strike string strip stripe stroke strong strongly structure struggle stuck student studio study stuff stumble stupid style subject submit subsequent substance substantial substitute subtle suburb succeed success successful successfully such suck sudden suddenly suffer sufficient sugar suggest suggestion suicide suit suitable suite sum summary summer summit sun sunday sunlight sunny super superior supermarket supply support supporter suppose supposed supreme sure surely surface surgeon surgery surprise surprised surprising surround survey survival survive survivor suspect suspend sustain swallow swamp swap swear sweat sweater sweep sweet swell swept swim swing switch sword symbol sympathetic sympathy symptom system
table tablet tackle tail tailor take tale talent talk tall tank tap tape target task taste tax taxi tea teach teacher team tear technical technique technology teen teenager teeth telephone telescope television tell temper temperature temple temporary tempt ten tendency tender tennis tent tenth term terminal terms terrible terribly territory terror terrorism terrorist test testify testimony text than thank thanks that the theater theatre their theirs them theme themselves then theory therapy there therefore these they thick thief thin thing think third thirst thirteen thirty this thorough thoroughly those though thought thousand thread threat threaten three threshold threw throat throne through throughout throw thrust thumb thunder thursday thus ticket tide tidy tie tiger tight tightly tile till timber time tin tiny tip tire tired tissue title to tobacco today toe together toilet token told tolerate toll tomato tomorrow ton tone tongue tonight too took tool tooth top topic torch tore torn total totally touch tough tour tourism tourist tournament toward towards towel tower town toy trace track trade tradition traditional traffic tragedy tragic trail train trainer training trait transaction transfer transform transition translate translation transmit transport trap trash travel tray treasure treat treatment treaty tree tremble tremendous trend trial tribe trick tried trigger trim trip triumph troop tropical trouble trousers truck true truly trumpet trunk trust truth try tube tuesday tuck tug tumble tune tunnel turkey turn twelve twenty twice twin twist two type typical typically
ugly ultimate ultimately umbrella unable uncle under undergo understand understanding undertake undo uneasy unexpected unfair unfold unfortunate unfortunately unhappy uniform union unique unit unite united unity universal universe university unknown unless unlike unlikely unlimited unload unlock unusual up update upgrade upon upper upset upstairs urban urge urgent us usage use used useful user usual usually utility utilize utter
vacant vacation vacuum vague valid valley valuable value van vanish variety various vary vast vegetable vehicle veil vein velvet vendor venture venue verb verbal verdict version versus vertical very vessel veteran via viable vibrant victim victory video view viewer village villain violate violation violence violent violet violin virtual virtue virus visible vision visit visitor visual vital vitamin vivid vocal voice void volcano volume voluntary volunteer vote voter vow vowel voyage
wage wagon waist wait wake walk wall wallet wander want war ward warm warmth warn warning warrant warrior wash waste watch water wave wax way we weak weakness wealth wealthy weapon wear weather weave web wedding wednesday weed week weekend weekly weep weigh weight weird welcome welfare well went were west western wet whale what whatever wheat wheel when whenever where whereas wherever whether which while whip whisper whistle white who whoever whole whom whose why wicked wide widely widen widespread widow width wife wild wildlife will willing win wind window wine wing winner winter wipe wire wisdom wise wish wit witch with withdraw within without witness wolf woman women won wonder wonderful wood wooden wool word work worker working workshop world worm worn worry worse worship worst worth worthy would wound wrap wrath wreck wrist write writer writing written wrong wrote
yard yarn yawn yeah year yell yellow yes yesterday yet yield you young your yours yourself youth zone
`
	fields := strings.Fields(raw)
	commonEnglishWords = make(map[string]struct{}, len(fields))
	for _, w := range fields {
		commonEnglishWords[w] = struct{}{}
	}
}

// isKnownEverywhere checks whether a word (and its common English/Esperanto inflections)
// is already known in the active project dictionary, custom dictionary, Koine/Coptic SQLite,
// built-in English/multi-language lexicons, common English core, or predictive Esperanto Vortaro.
func isKnownEverywhere(store *db.Store, projectPath, rawWord, lower string) bool {
	if _, ok := commonEnglishWords[lower]; ok {
		return true
	}
	if _, ok := builtIn[lower]; ok {
		return true
	}
	if _, ok := multiLangByWord[lower]; ok {
		return true
	}
	// Try English stems against common English core & builtIn
	for _, stem := range stemCandidates(lower) {
		if _, ok := commonEnglishWords[stem]; ok {
			return true
		}
		if _, ok := builtIn[stem]; ok {
			return true
		}
		if _, ok := multiLangByWord[stem]; ok {
			return true
		}
	}
	// Check possessive or contraction stripping (e.g. "author's", "don't")
	if idx := strings.IndexAny(lower, "'’"); idx > 0 {
		base := lower[:idx]
		tail := lower[idx+1:]
		if tail == "s" || tail == "t" || tail == "re" || tail == "ve" || tail == "ll" || tail == "d" || tail == "m" {
			if _, ok := commonEnglishWords[base]; ok {
				return true
			}
			if _, ok := builtIn[base]; ok {
				return true
			}
		}
	}
	// Check hyphenated compounds where both halves are known (e.g. "well-known", "re-read")
	if strings.Contains(lower, "-") {
		parts := strings.Split(lower, "-")
		allOK := true
		for _, p := range parts {
			if p == "" {
				continue
			}
			if _, ok := commonEnglishWords[p]; !ok {
				if _, ok2 := builtIn[p]; !ok2 {
					allOK = false
					break
				}
			}
		}
		if allOK {
			return true
		}
	}
	// Check SQLite (project_dictionary, custom_dictionary, koine_lexicon, coptic_lexicon) + Esperanto Vortaro
	if store != nil {
		if projectPath != "" {
			if _, ok := store.LookupProjectWord(projectPath, lower); ok {
				return true
			}
		}
		if _, ok := store.LookupCustomWord(lower); ok {
			return true
		}
		if _, ok := store.LookupKoineWord(rawWord); ok {
			return true
		}
		if _, ok := store.LookupKoineWord(lower); ok {
			return true
		}
		if _, ok := store.LookupCopticWord(rawWord); ok {
			return true
		}
		if _, ok := store.LookupCopticWord(lower); ok {
			return true
		}
	}
	// Esperanto Vortaro exact / high-confidence recognition (e.g. pomarbaro)
	if eo := AnalyzeEsperantoWord(rawWord); eo.Recognized && eo.Confidence >= 0.85 {
		return true
	}
	return false
}

// damerauLevenshtein computes optimal string alignment edit distance (counts adjacent
// character transpositions like "teh" -> "the" or "recieve" -> "receive" as distance 1).
func damerauLevenshtein(a, b string) int {
	ra := []rune(a)
	rb := []rune(b)
	la, lb := len(ra), len(rb)
	if la == 0 {
		return lb
	}
	if lb == 0 {
		return la
	}
	if la-lb > 2 || lb-la > 2 {
		return 3
	}
	d := make([][]int, la+1)
	for i := range d {
		d[i] = make([]int, lb+1)
		d[i][0] = i
	}
	for j := 0; j <= lb; j++ {
		d[0][j] = j
	}
	for i := 1; i <= la; i++ {
		for j := 1; j <= lb; j++ {
			cost := 1
			if ra[i-1] == rb[j-1] {
				cost = 0
			}
			del := d[i-1][j] + 1
			ins := d[i][j-1] + 1
			sub := d[i-1][j-1] + cost
			m := del
			if ins < m {
				m = ins
			}
			if sub < m {
				m = sub
			}
			d[i][j] = m
			if i > 1 && j > 1 && ra[i-1] == rb[j-2] && ra[i-2] == rb[j-1] {
				if trans := d[i-2][j-2] + 1; trans < d[i][j] {
					d[i][j] = trans
				}
			}
		}
	}
	return d[la][lb]
}

func isSameLetterSet(a, b string) bool {
	if len(a) != len(b) {
		return false
	}
	var ca, cb [26]int
	for i := 0; i < len(a); i++ {
		if a[i] >= 'a' && a[i] <= 'z' {
			ca[a[i]-'a']++
		}
		if b[i] >= 'a' && b[i] <= 'z' {
			cb[b[i]-'a']++
		}
	}
	return ca == cb
}

// findClosestKnownWord finds the nearest known word within Damerau-Levenshtein distance 1
// (or distance 2 for longer words >= 8 chars) to warn about probable typos before indexing.
// Deterministically prefers adjacent transpositions (same letter set, e.g. recieve -> receive) over substitutions.
func findClosestKnownWord(lower string, store *db.Store) (string, int) {
	if len([]rune(lower)) < 3 {
		return "", 99
	}
	bestWord := ""
	bestDist := 99
	bestTrans := false
	maxDist := 1
	if len([]rune(lower)) >= 8 {
		maxDist = 2
	}
	check := func(w string) {
		if w == lower {
			return
		}
		d := damerauLevenshtein(lower, w)
		if d > maxDist {
			return
		}
		trans := d == 1 && isSameLetterSet(lower, w)
		if d < bestDist ||
			(d == bestDist && trans && !bestTrans) ||
			(d == bestDist && trans == bestTrans && (bestWord == "" || w < bestWord)) {
			bestDist = d
			bestWord = w
			bestTrans = trans
		}
	}
	for w := range commonEnglishWords {
		check(w)
	}
	for w := range builtIn {
		check(w)
	}
	for w := range multiLangByWord {
		check(w)
	}
	if store != nil && bestDist > 1 {
		if koine, err := store.SearchKoineLexicon(""); err == nil {
			for _, k := range koine {
				check(strings.ToLower(k.Transliteration))
			}
		}
	}
	if bestDist <= maxDist {
		return bestWord, bestDist
	}
	return "", 99
}

func hasWeirdInternalCasing(w string) bool {
	rs := []rune(w)
	if len(rs) < 3 {
		return false
	}
	// All-caps acronyms (EPUB, ISBN, HTML, NASA) are valid, not weird casing
	allUpper := true
	for _, r := range rs {
		if unicode.IsLetter(r) && !unicode.IsUpper(r) {
			allUpper = false
			break
		}
	}
	if allUpper {
		return false
	}
	// Two leading uppercase followed by lowercase: "THis", "BOok"
	if unicode.IsUpper(rs[0]) && unicode.IsUpper(rs[1]) && unicode.IsLower(rs[2]) {
		return true
	}
	return false
}

// HarvestProjectWords scans every XHTML/HTML file inside an EPUB project directory and returns
// a typo-guarded candidate list ready for review before saving to the project-scoped dictionary.
// Typos are NEVER auto-saved; likely typos (1x hapax, Damerau-Levenshtein near-misses, weird casing,
// triple letters) are automatically flagged as "typo-suspect" so the user reviews or fixes them!
func HarvestProjectWords(store *db.Store, projectDir string) (*ProjectHarvestReport, error) {
	if strings.TrimSpace(projectDir) == "" {
		return nil, fmt.Errorf("no active project directory")
	}
	info, err := os.Stat(projectDir)
	if err != nil || !info.IsDir() {
		return nil, fmt.Errorf("project directory not found: %s", projectDir)
	}

	type wordStat struct {
		display    string
		lower      string
		count      int
		capCount   int
		weirdCase  bool
		firstFile  string
		firstLine  int
		context    string
	}

	stats := map[string]*wordStat{}
	report := &ProjectHarvestReport{
		ProjectPath: filepath.Clean(projectDir),
		Candidates:  []ProjectWordCandidate{},
	}

	_ = filepath.WalkDir(projectDir, func(path string, d fs.DirEntry, werr error) error {
		if werr != nil {
			return nil
		}
		if d.IsDir() {
			name := strings.ToLower(d.Name())
			if name == ".git" || name == "node_modules" || name == "dist" || name == "build" || name == ".ebookbuild" {
				return filepath.SkipDir
			}
			return nil
		}
		ext := strings.ToLower(filepath.Ext(path))
		if ext != ".xhtml" && ext != ".html" && ext != ".htm" {
			return nil
		}
		rawBytes, rerr := os.ReadFile(path)
		if rerr != nil {
			return nil
		}
		report.FilesScanned++
		rel, _ := filepath.Rel(projectDir, path)
		rel = filepath.ToSlash(rel)

		// Mask head/style/script while preserving line breaks so line numbers stay accurate
		masked := reProjStripHead.ReplaceAllStringFunc(string(rawBytes), func(m string) string {
			return strings.Repeat("\n", strings.Count(m, "\n"))
		})
		lines := strings.Split(masked, "\n")
		for idx, line := range lines {
			lineNum := idx + 1
			plain := html.UnescapeString(reProjStripTags.ReplaceAllString(line, " "))
			plain = strings.TrimSpace(reProjSpaceCollapse.ReplaceAllString(plain, " "))
			if plain == "" {
				continue
			}
			matches := reProjWordToken.FindAllStringIndex(plain, -1)
			for _, loc := range matches {
				tok := strings.Trim(plain[loc[0]:loc[1]], "-'’")
				if len([]rune(tok)) < 3 {
					continue
				}
				report.TotalTokens++
				low := strings.ToLower(tok)
				st, exists := stats[low]
				if !exists {
					// Capture crisp surrounding snippet (~70 chars)
					start := loc[0] - 28
					if start < 0 {
						start = 0
					}
					end := loc[1] + 32
					if end > len(plain) {
						end = len(plain)
					}
					snip := strings.TrimSpace(plain[start:end])
					if start > 0 {
						snip = "…" + snip
					}
					if end < len(plain) {
						snip += "…"
					}
					st = &wordStat{
						display:   tok,
						lower:     low,
						firstFile: rel,
						firstLine: lineNum,
						context:   snip,
					}
					stats[low] = st
				}
				st.count++
				firstRune := []rune(tok)[0]
				if unicode.IsUpper(firstRune) {
					st.capCount++
					// Prefer capitalised display if consistently capitalised
					if st.capCount >= st.count {
						st.display = tok
					}
				}
				if hasWeirdInternalCasing(tok) {
					st.weirdCase = true
					st.display = tok
				}
			}
		}
		return nil
	})

	report.UniqueWords = len(stats)

	for _, st := range stats {
		if !st.weirdCase && isKnownEverywhere(store, projectDir, st.display, st.lower) {
			report.AlreadyKnown++
			continue
		}

		isProper := st.capCount > 0 && st.capCount*2 >= st.count && !st.weirdCase
		cand := ProjectWordCandidate{
			Word:         st.display,
			Lower:        st.lower,
			Count:        st.count,
			IsProperNoun: isProper,
			FirstFile:    st.firstFile,
			FirstLine:    st.firstLine,
			Context:      st.context,
		}

		// Typo-Guard Classification Rules:
		// 1. Weird internal casing ("THis") or triple repeated letters ("bookkk") -> always suspect
		if st.weirdCase {
			cand.Status = "typo-suspect"
			cand.Reason = "Unusual internal casing (likely Shift-key slip)"
			if sug, d := findClosestKnownWord(st.lower, store); d <= 2 {
				cand.Suggestion = sug
			}
		} else if hasTripleLetter(st.lower) {
			cand.Status = "typo-suspect"
			cand.Reason = "Repeated triple letter (verify spelling)"
			if sug, d := findClosestKnownWord(st.lower, store); d <= 2 {
				cand.Suggestion = sug
			}
		} else if sug, d := findClosestKnownWord(st.lower, store); d == 1 && st.count < 4 {
			// 2. Edit distance 1 from a known word (transposition, missing/extra/wrong letter) and rare (<4x) -> probable typo!
			cand.Status = "typo-suspect"
			cand.Suggestion = sug
			cand.Reason = fmt.Sprintf("Possible typo of %q (edit distance 1, appears ×%d)", sug, st.count)
		} else if st.count == 1 {
			// 3. Hapax legomenon (appears only once across the entire book!) -> unchecked for manual review
			cand.Status = "typo-suspect"
			if sug, d := findClosestKnownWord(st.lower, store); d <= 2 {
				cand.Suggestion = sug
				cand.Reason = fmt.Sprintf("Appears only once (1× hapax) · near %q", sug)
			} else if isProper {
				cand.Reason = "Proper noun appearing only once (1× hapax — check spelling)"
			} else {
				cand.Reason = "Appears only once (1× hapax — verify not a typo)"
			}
		} else if isProper && st.count >= 2 {
			// 4. Consistently capitalised proper noun appearing 2+ times -> safe candidate!
			cand.Status = "safe"
			cand.Reason = fmt.Sprintf("Consistent proper noun (×%d)", st.count)
		} else if st.count >= 3 {
			// 5. Recurring deliberate term appearing 3+ times -> safe candidate!
			cand.Status = "safe"
			cand.Reason = fmt.Sprintf("Recurring manuscript term (×%d)", st.count)
		} else {
			// Appears 2x lowercase -> flag gently unless clearly intentional
			cand.Status = "typo-suspect"
			if sug, d := findClosestKnownWord(st.lower, store); d <= 2 {
				cand.Suggestion = sug
				cand.Reason = fmt.Sprintf("Appears ×2 · near %q (verify spelling)", sug)
			} else {
				cand.Reason = "Appears ×2 lowercase (review before adding)"
			}
		}

		if cand.Status == "safe" {
			report.SafeCount++
		} else {
			report.SuspectCount++
		}
		report.Candidates = append(report.Candidates, cand)
	}

	// Sort: safe candidates first (highest count first), then typo-suspects (near-misses first, then count)
	sort.Slice(report.Candidates, func(i, j int) bool {
		a, b := report.Candidates[i], report.Candidates[j]
		if a.Status != b.Status {
			return a.Status == "safe"
		}
		if a.Status == "typo-suspect" && (a.Suggestion != "") != (b.Suggestion != "") {
			return a.Suggestion != ""
		}
		if a.Count != b.Count {
			return a.Count > b.Count
		}
		return a.Lower < b.Lower
	})

	return report, nil
}
