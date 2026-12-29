package db

import (
	"path/filepath"
	"strings"
	"testing"
)

func TestFictionalEntitiesTHPSFirearmsAcronymsPlaces(t *testing.T) {
	store, err := Open(filepath.Join(t.TempDir(), "studio_cards_test.db"))
	if err != nil {
		t.Fatalf("open db: %v", err)
	}
	defer store.Close()

	// 1. Fictional Entities: Control, Assassin's Creed, GTA, Ratchet & Clank, Fallout, Public Domain
	fictCases := []struct {
		query      string
		wantStatus string
	}{
		{"Department of Control", "copyrighted"},
		{"Federal Bureau of Control", "copyrighted"},
		{"Abstergo", "trademarked"},
		{"Binco", "copyrighted"},
		{"Ammu-Nation", "trademarked"},
		{"Cluckin' Bell", "trademarked"},
		{"Lifeinvader", "copyrighted"},
		{"Sprunk", "trademarked"},
		{"Maze Bank", "copyrighted"},
		{"Aperture Science", "trademarked"},
		{"Weyland-Yutani", "trademarked"},
		{"221B Baker Street", "public_domain"},
		{"Miskatonic University", "public_domain"},
		{"Ministry of Truth", "public_domain"},
		{"Circumlocution Office", "public_domain"},
		// Ratchet & Clank
		{"Gadgetron", "copyrighted"},
		{"Megacorp", "copyrighted"},
		{"Bogon Galaxy", "copyrighted"},
		{"Planet Notak", "copyrighted"},
		{"Planet Siberius", "copyrighted"},
		{"Planet Syberius", "copyrighted"},
		{"Personal Hygienator", "copyrighted"},
		{"OmniWrench", "copyrighted"},
		{"Lombax", "trademarked"},
		// Fallout
		{"Pip-Boy", "trademarked"},
		{"V.A.T.S.", "copyrighted"},
		{"S.P.E.C.I.A.L.", "copyrighted"},
		{"G.E.C.K.", "copyrighted"},
		{"Brotherhood of Steel", "trademarked"},
		{"Deathclaw", "copyrighted"},
		{"Stimpak", "copyrighted"},
		{"Sunset Sarsaparilla", "copyrighted"},
		{"New Vegas", "trademarked"},
		{"Vault Boy", "trademarked"},
		// AC fictional settlements
		{"Villa Auditore", "copyrighted"},
		{"Ravensthorpe", "copyrighted"},
		// The Elder Scrolls (Skyrim & Oblivion Library)
		{"Tamriel", "trademarked"},
		{"Cyrodiil", "copyrighted"},
		{"Skyrim", "trademarked"},
		{"Kvatch", "copyrighted"},
		{"Whiterun", "copyrighted"},
		{"Akatosh", "copyrighted"},
		{"Sheogorath", "copyrighted"},
		{"Mehrunes Dagon", "copyrighted"},
		{"Dragonborn", "trademarked"},
		{"Thu'um", "copyrighted"},
		{"Magicka", "copyrighted"},
		{"Skooma", "copyrighted"},
		{"Nirnroot", "copyrighted"},
		{"Wabbajack", "copyrighted"},
	}
	for _, tc := range fictCases {
		fe, ok := store.LookupFictionalEntity(tc.query)
		if !ok {
			t.Errorf("expected fictional_entities match for %q", tc.query)
			continue
		}
		if fe.IPStatus != tc.wantStatus {
			t.Errorf("fictional %q ip_status = %q, want %q", tc.query, fe.IPStatus, tc.wantStatus)
		}
		if !strings.HasPrefix(fe.FormatDictionaryDefinition(), "[FICT|") {
			t.Errorf("fictional %q formatted def missing [FICT| prefix", tc.query)
		}
	}

	// 2. THPS / THUG / THAW Sponsors, Butterfinger, Game Studios & Czech/Slovak Brands in brands_trademarks (brands-v8)
	for _, b := range []string{"Butterfinger", "Vans", "etnies", "Emerica", "DC Shoes", "Adio", "Birdhouse", "Element", "Zero Skateboards", "Toy Machine", "Volcom", "Quiksilver", "Thrasher", "Neversoft", "Activision", "Insomniac Games", "Remedy Entertainment", "Rockstar Games", "Ubisoft", "Kofola", "Vinea", "Becherovka", "Pilsner Urquell", "Budweiser Budvar"} {
		if _, ok := store.LookupBrand(b); !ok {
			t.Errorf("expected brand %q in brands_trademarks", b)
		}
	}
	for _, food := range []string{"cesnecka", "česnečka", "trdelnik", "trdelník", "svickova", "svíčková", "kulajda", "utopenec", "strudel", "štrúdl"} {
		if _, ok := store.LookupWebsterWord(food); !ok {
			t.Errorf("expected Czech food entry %q in webster_dict", food)
		}
	}

	// 3. Firearms & Calibres Reference Table
	for _, q := range []string{"Colt", "Smith & Wesson", "Glock", "Beretta", "Heckler & Koch", "Webley & Scott", "Lee-Enfield", "Walther PPK", "M1 Garand", ".22 LR", ".32 ACP", ".357 Magnum", "9mm", "9×19mm", ".45 ACP", ".455 Webley", ".303 British", ".50 BMG", "12-gauge", ".410 bore", "calibre", "clip", "magazine"} {
		fa, ok := store.LookupFirearm(q)
		if !ok {
			t.Errorf("expected firearms_reference match for %q", q)
			continue
		}
		if !strings.HasPrefix(fa.FormatDictionaryDefinition(), "[FIREARM|") {
			t.Errorf("firearm %q missing [FIREARM| prefix", q)
		}
	}

	// 4. IT Career & Legal Acronyms / Initialisms Table
	acroCases := []struct {
		query    string
		wantForm string
	}{
		{"DNS", "initialism"},
		{"TCP", "initialism"},
		{"NAT", "acronym"},
		{"VLAN", "acronym"},
		{"BIOS", "acronym"},
		{"UEFI", "initialism"},
		{"RAID", "acronym"},
		{"NVMe", "initialism"},
		{"SAML", "acronym"},
		{"OAuth", "acronym"},
		{"GDPR", "initialism"},
		{"DMCA", "initialism"},
		{"CDPA", "initialism"},
		{"NDA", "initialism"},
		{"DSAR", "acronym"},
		{"EULA", "acronym"},
		{"IR35", "initialism"},
		{"EBITDA", "acronym"},
		{"SCOTUS", "acronym"},
		{"SQL", "hybrid"},
	}
	for _, tc := range acroCases {
		ae, ok := store.LookupAcronym(tc.query)
		if !ok {
			t.Errorf("expected acronyms_initialisms match for %q", tc.query)
			continue
		}
		if ae.Form != tc.wantForm {
			t.Errorf("acronym %q form = %q, want %q", tc.query, ae.Form, tc.wantForm)
		}
		if !strings.HasPrefix(ae.FormatDictionaryDefinition(), "[ACRO|") {
			t.Errorf("acronym %q missing [ACRO| prefix", tc.query)
		}
	}

	// 5. Geo-coded Placenames (Assassin's Creed & Worldwide Cities)
	for _, pl := range []string{"Monteriggioni", "Masyaf", "San Gimignano", "Forlì", "Florence", "Venice", "Rome", "Alamut", "Siwa", "Kephallonia", "Jorvik", "Wincestre", "Great Inagua", "Tulum", "Sakai", "London", "Oxford", "Liverpool", "New York", "Melbourne", "Mont Albert", "Oslo", "Valletta", "Gibraltar", "Tokyo"} {
		pe, ok := store.LookupPlace(pl)
		if !ok {
			t.Errorf("expected places_geo match for %q", pl)
			continue
		}
		if pe.Lat == "" || pe.Lon == "" || pe.Country == "" {
			t.Errorf("place %q missing lat/lon/country: %+v", pl, pe)
		}
		if !strings.HasPrefix(pe.FormatDictionaryDefinition(), "[PLACE|") {
			t.Errorf("place %q missing [PLACE| prefix", pl)
		}
	}

	// 6. Job Roles across Film/TV, IT, FIRE, Oil & Gas, Logistics/Maritime, Gambling & Publishing
	for _, jr := range []string{"Showrunner", "Gaffer", "Best Boy", "Key Grip", "Foley Artist", "Sysadmin", "Site Reliability Engineer", "Actuary", "Underwriter", "MLRO", "Roughneck", "Toolpusher", "Mud Engineer", "Offshore Installation Manager", "Stevedore", "Freight Forwarder", "Boatswain", "Croupier", "Pit Boss", "Bookmaker", "Odds Compiler", "Tic-Tac Man", "Commissioning Editor"} {
		re, ok := store.LookupJobRole(jr)
		if !ok {
			t.Errorf("expected job_roles match for %q", jr)
			continue
		}
		if !strings.HasPrefix(re.FormatDictionaryDefinition(), "[ROLE|") {
			t.Errorf("job role %q missing [ROLE| prefix", jr)
		}
	}

	// 7. International & Regional Literary Prizes
	for _, pr := range []string{"Nobel Prize in Literature", "Booker Prize", "International Booker Prize", "Bagutta Prize", "Prix Goncourt", "Pulitzer Prize", "Republic of Consciousness Prize", "Nordic Council Literature Prize", "Brage Prize", "National Book Prize of Malta", "Belartaj Konkursoj", "Magnesia Litera", "Hugo Award", "CWA Gold Dagger"} {
		lp, ok := store.LookupLiteraryPrize(pr)
		if !ok {
			t.Errorf("expected literary_prizes match for %q", pr)
			continue
		}
		if !strings.HasPrefix(lp.FormatDictionaryDefinition(), "[PRIZE|") {
			t.Errorf("literary prize %q missing [PRIZE| prefix", pr)
		}
	}

	// 8. Korean Loanwords (Hangeul + Hanja/CJKV + Latin), Cities/Islands (incl. Geoje-do / Gojo / Jeju / Gozo) & Brands
	for _, kw := range []string{"kimchi", "김치", "gochujang", "고추장", "chaebol", "chaebul", "go-stop", "고스톱", "hangul", "hangeul", "한글", "hanja", "한자", "bibimbap", "soju", "jikji"} {
		if _, ok := store.LookupWebsterWord(kw); !ok {
			t.Errorf("expected Korean loanword %q in webster_dict", kw)
		}
	}
	for _, kp := range []string{"서울", "Busan", "부산", "Incheon", "Daegu", "Daejeon", "Gwangju", "Ulsan", "Suwon", "Jeonju", "Gyeongju", "Paju", "Geoje", "Geoje-do", "거제도", "Gojo", "Gozo", "Jeju", "제주도", "Ulleungdo", "Pyongyang", "Kaesong"} {
		if _, ok := store.LookupPlace(kp); !ok {
			t.Errorf("expected Korean/island place %q in places_geo", kp)
		}
	}
	for _, kb := range []string{"Naver", "Kakao", "Coupang", "Lotte", "POSCO", "Nongshim", "HiteJinro", "HYBE"} {
		if _, ok := store.LookupBrand(kb); !ok {
			t.Errorf("expected Korean brand %q in brands_trademarks", kb)
		}
	}

	// 9. Japanese Loanwords (Kanji + Kana + Hepburn), Time Periods & All 47 Prefectures/Cities
	for _, jw := range []string{"yakuza", "katana", "sai", "bokken", "wakizashi", "ramen", "sushi", "katsu", "gyoza", "koi-koi", "hachi-hachi", "shogi", "arigato", "konnichiwa", "konichiwa", "shogun", "torii", "tsundoku", "heian", "sengoku", "edo", "meiji", "reiwa"} {
		we, ok := store.LookupWebsterWord(jw)
		if !ok {
			t.Errorf("expected Japanese loanword/era %q in webster_dict", jw)
			continue
		}
		if !strings.Contains(we.Definition, "Hepburn:") {
			t.Errorf("Japanese entry %q missing Hepburn/Kanji/Kana metadata: %s", jw, we.Definition)
		}
	}
	for _, jp := range []string{"東京", "京都", "Hokkaido", "Sapporo", "Yokohama", "Nagoya", "Kobe", "Nara", "Hiroshima", "Nagasaki", "Fukuoka", "Okinawa", "Naha", "Sendai", "Kanazawa", "Himeji", "Tsushima", "Mount Fuji", "Jimbocho"} {
		if _, ok := store.LookupPlace(jp); !ok {
			t.Errorf("expected Japanese prefecture/city %q in places_geo", jp)
		}
	}

	// 10. Japanese Anime/Otaku/Society, Korean K-Pop/Society & Japanese Brands
	for _, term := range []string{"otaku", "weeb", "hikikomori", "karoshi", "chunibyo", "isekai", "tsundere", "yandere", "doujinshi", "seiyu", "honne", "tatemae", "k-pop", "maknae", "sasaeng", "aegyo", "daebak", "mukbang", "selca", "lightstick", "fanchant", "gapjil", "suneung"} {
		if _, ok := store.LookupWebsterWord(term); !ok {
			t.Errorf("expected anime/K-Pop/society term %q in webster_dict", term)
		}
	}
	for _, jb := range []string{"Sony", "Mitsubishi", "Kyocera", "Kyrocera", "Yamaha", "Kewpie", "Pocky", "Pokki", "Hello Kitty", "Sanrio", "Pokémon", "Pokemon", "Studio Ghibli", "Capcom", "Square Enix", "SEGA", "FromSoftware", "Shueisha", "Kodansha", "Kinokuniya", "Uniqlo", "MUJI", "Rakuten", "Wacom", "Kikkoman", "Nissin", "Suntory", "Shinkansen"} {
		if _, ok := store.LookupBrand(jb); !ok {
			t.Errorf("expected Japanese brand %q in brands_trademarks", jb)
		}
	}

	// 11. Detailed London: City of London, Boroughs, Rail Termini, Streets & Districts
	for _, lon := range []string{"City of London", "Westminster", "Camden", "Islington", "Tower Hamlets", "Greenwich", "Southwark", "Kensington and Chelsea", "Richmond upon Thames", "Waltham Forest", "King's Cross", "St Pancras", "Paddington", "Waterloo", "Liverpool Street", "Charing Cross", "Clapham Junction", "Fleet Street", "Paternoster Row", "Charing Cross Road", "Cecil Court", "Bloomsbury", "Baker Street", "Savile Row", "Downing Street", "Brick Lane", "Hampstead", "Highgate", "Kew"} {
		if _, ok := store.LookupPlace(lon); !ok {
			t.Errorf("expected London place %q in places_geo", lon)
		}
	}

	// 12. Piccadilly Circus Waterstones note + UK Literary Towns & Classic UK/Irish Authors/Playwrights
	if pc, ok := store.LookupPlace("Piccadilly Circus"); !ok || !strings.Contains(pc.Definition, "Waterstones Piccadilly") {
		t.Errorf("expected Piccadilly Circus to mention Waterstones Piccadilly, got ok=%v def=%q", ok, pc.Definition)
	}
	if wp, ok := store.LookupPlace("Waterstones Piccadilly"); !ok || !strings.Contains(wp.Definition, "largest bookshop in Europe") {
		t.Errorf("expected Waterstones Piccadilly geo-entry, got ok=%v def=%q", ok, wp.Definition)
	}
	for _, town := range []string{"Stratford-upon-Avon", "Cheltenham", "Hay-on-Wye", "Wigtown", "Sedbergh", "Haworth", "Bath", "Chawton", "Norwich", "Nottingham", "Exeter", "Grasmere", "Keswick", "Dorchester", "Rochester", "Canterbury", "St Ives", "Laugharne", "Alnwick", "Lichfield", "Olney", "Knutsford", "Torquay", "Alloway"} {
		if _, ok := store.LookupPlace(town); !ok {
			t.Errorf("expected UK literary town %q in places_geo", town)
		}
	}
	for _, author := range []string{"William Shakespeare", "Christopher Marlowe", "Geoffrey Chaucer", "Jane Austen", "Charles Dickens", "Charlotte Brontë", "Emily Brontë", "Thomas Hardy", "Oscar Wilde", "Virginia Woolf", "George Orwell", "Agatha Christie", "J. R. R. Tolkien", "Samuel Taylor Coleridge", "Charles Lamb", "Dylan Thomas", "Robert Burns", "James Joyce", "Samuel Beckett", "Harold Pinter", "Tom Stoppard", "Terry Pratchett", "Hilary Mantel"} {
		if _, ok := store.LookupWebsterWord(author); !ok {
			t.Errorf("expected UK/Irish literary author %q in webster_dict", author)
		}
	}
}
