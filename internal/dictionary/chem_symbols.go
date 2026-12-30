package dictionary

import (
	"strings"

	"github.com/inferno986return/ebookbuild/internal/db"
)

// allElementSymbols maps all 118 IUPAC chemical element symbols (exact case) to their lowercase dictionary headword.
var allElementSymbols = map[string]string{
	"H": "hydrogen", "He": "helium", "Li": "lithium", "Be": "beryllium", "B": "boron",
	"C": "carbon", "N": "nitrogen", "O": "oxygen", "F": "fluorine", "Ne": "neon",
	"Na": "sodium", "Mg": "magnesium", "Al": "aluminium", "Si": "silicon", "P": "phosphorus",
	"S": "sulfur", "Cl": "chlorine", "Ar": "argon", "K": "potassium", "Ca": "calcium",
	"Sc": "scandium", "Ti": "titanium", "V": "vanadium", "Cr": "chromium", "Mn": "manganese",
	"Fe": "iron", "Co": "cobalt", "Ni": "nickel", "Cu": "copper", "Zn": "zinc",
	"Ga": "gallium", "Ge": "germanium", "As": "arsenic", "Se": "selenium", "Br": "bromine",
	"Kr": "krypton", "Rb": "rubidium", "Sr": "strontium", "Y": "yttrium", "Zr": "zirconium",
	"Nb": "niobium", "Mo": "molybdenum", "Tc": "technetium", "Ru": "ruthenium", "Rh": "rhodium",
	"Pd": "palladium", "Ag": "silver", "Cd": "cadmium", "In": "indium", "Sn": "tin",
	"Sb": "antimony", "Te": "tellurium", "I": "iodine", "Xe": "xenon", "Cs": "caesium",
	"Ba": "barium", "La": "lanthanum", "Ce": "cerium", "Pr": "praseodymium", "Nd": "neodymium",
	"Pm": "promethium", "Sm": "samarium", "Eu": "europium", "Gd": "gadolinium", "Tb": "terbium",
	"Dy": "dysprosium", "Ho": "holmium", "Er": "erbium", "Tm": "thulium", "Yb": "ytterbium",
	"Lu": "lutetium", "Hf": "hafnium", "Ta": "tantalum", "W": "tungsten", "Re": "rhenium",
	"Os": "osmium", "Ir": "iridium", "Pt": "platinum", "Au": "gold", "Hg": "mercury",
	"Tl": "thallium", "Pb": "lead", "Bi": "bismuth", "Po": "polonium", "At": "astatine",
	"Rn": "radon", "Fr": "francium", "Ra": "radium", "Ac": "actinium", "Th": "thorium",
	"Pa": "protactinium", "U": "uranium", "Np": "neptunium", "Pu": "plutonium", "Am": "americium",
	"Cm": "curium", "Bk": "berkelium", "Cf": "californium", "Es": "einsteinium", "Fm": "fermium",
	"Md": "mendelevium", "No": "nobelium", "Lr": "lawrencium", "Rf": "rutherfordium", "Db": "dubnium",
	"Sg": "seaborgium", "Bh": "bohrium", "Hs": "hassium", "Mt": "meitnerium", "Ds": "darmstadtium",
	"Rg": "roentgenium", "Cn": "copernicium", "Nh": "nihonium", "Fl": "flerovium", "Mc": "moscovium",
	"Lv": "livermorium", "Ts": "tennessine", "Og": "oganesson",
}

// ambiguousElementSymbols are single-letter symbols or two-letter symbols that collide with
// everyday English words/abbreviations — they do NOT hijack normal English lookups; instead
// the UI shows a clickable disambiguation link to jump to the Element Card!
var ambiguousElementSymbols = map[string]bool{
	// Single-letter element symbols
	"H": true, "B": true, "C": true, "N": true, "O": true, "F": true, "P": true,
	"S": true, "K": true, "V": true, "Y": true, "I": true, "W": true, "U": true,
	// Two-letter English word / common abbreviation collisions
	"He": true, "Be": true, "In": true, "As": true, "At": true, "No": true, "Am": true,
	"La": true, "Re": true, "Al": true, "Os": true, "Pa": true, "Bi": true, "Ho": true,
	"Er": true, "Se": true, "Si": true, "Po": true, "Pr": true, "Ra": true, "Ac": true,
	"Pm": true, "Md": true, "Es": true, "Fm": true, "Eu": true, "Co": true, "Ar": true,
	"Ne": true, "Li": true, "Ca": true, "Ga": true, "Ge": true, "Sc": true, "Ti": true,
	"Ni": true, "Br": true, "Cd": true, "Cs": true, "Mo": true, "Mt": true, "Db": true,
	"Ts": true, "Lv": true, "Mc": true,
}

// chemFormulaAliases maps normalized chemical formulas (ASCII digits, case-sensitive or lower)
// to their primary compound headword in webster_dict.
var chemFormulaAliases = map[string]string{
	"BaSO4":       "barium sulphate",
	"Ba(HSO4)2":   "barium bisulphate",
	"CuSO4":       "copper sulphate",
	"H2SO4":       "sulphuric acid",
	"KCN":         "potassium cyanide",
	"C22H20O13":   "carminic acid",
	"H2O":         "water",
	"NaCl":        "sodium chloride",
	"CO2":         "carbon dioxide",
	"CO":          "carbon monoxide",
	"NH3":         "ammonia",
	"CH4":         "methane",
	"HCl":         "hydrochloric acid",
	"NaOH":        "sodium hydroxide",
	"CaCO3":       "calcium carbonate",
	"H2O2":        "hydrogen peroxide",
	"HNO3":        "nitric acid",
	"NaHCO3":      "sodium bicarbonate",
	"C8H10N4O2":   "caffeine",
	"C18H27NO3":   "capsaicin",
	"C6H12O6":     "glucose",
	"C2H5OH":      "ethanol",
	"C9H8O4":      "aspirin",
	"C8H9NO2":     "paracetamol",
	"C13H18O2":    "ibuprofen",
	"C17H19NO3":   "morphine",
	"C21H23NO5":   "heroin",
	"C17H21NO4":   "cocaine",
	"N2O":         "nitrous oxide",
	"O3":          "ozone",
	"SiO2":        "silicon dioxide",
	"Fe2O3":       "iron oxide",
	"AgNO3":       "silver nitrate",
	"KMnO4":       "potassium permanganate",
	"C12H22O11":   "sucrose",
	"CH3COOH":     "acetic acid",
	"H3PO4":       "phosphoric acid",
	"Na2CO3":      "sodium carbonate",
	"CaO":         "calcium oxide",
	"MgSO4":       "magnesium sulphate",
	"NaClO":       "sodium hypochlorite",
	"As2O3":       "arsenic trioxide",
}

func normalizeChemFormula(raw string) string {
	s := strings.TrimSpace(raw)
	s = strings.Trim(s, "()[]\"'“”‘’,.;:!?")
	// Re-balance parentheses if trimming stripped trailing ')' of e.g. Ba(HSO4)2
	// Actually only trim outer parens if both sides had them:
	orig := strings.TrimSpace(raw)
	orig = strings.Trim(orig, "\"'“”‘’,.;:!?")
	if strings.HasPrefix(orig, "(") && strings.HasSuffix(orig, ")") {
		orig = strings.TrimPrefix(strings.TrimSuffix(orig, ")"), "(")
	}
	s = strings.ReplaceAll(orig, " ", "")
	// Replace Unicode subscript digits with ASCII digits
	r := strings.NewReplacer(
		"₀", "0", "₁", "1", "₂", "2", "₃", "3", "₄", "4",
		"₅", "5", "₆", "6", "₇", "7", "₈", "8", "₉", "9",
	)
	return r.Replace(s)
}

// lookupChemicalFormulaOrSymbol resolves exact chemical formulas (BaSO4, H2SO4, CuSO4, KCN, C22H20O13, etc.)
// and unambiguous exact-case IUPAC element symbols (e.g. Ba, Au, Cu, Fe, Pb, Ag, Hg, Na, Cl, Zn, Pt).
// Single-letter or English-colliding symbols (C, H, O, I, In, As, He, No, At, etc.) are intentionally
// NOT hijacked here unless langHint == "chem" — instead the UI offers a 1-click Element disambiguation link!
func lookupChemicalFormulaOrSymbol(store *db.Store, rawTrim, langHint string) (db.DictionaryEntry, bool) {
	if store == nil || rawTrim == "" {
		return db.DictionaryEntry{}, false
	}
	norm := normalizeChemFormula(rawTrim)
	if norm == "" {
		return db.DictionaryEntry{}, false
	}

	// 1. Exact chemical formula (e.g. BaSO4, BaSO₄, H2SO4, CuSO4, KCN, Ba(HSO4)2, C22H20O13)
	if headword, ok := chemFormulaAliases[norm]; ok {
		if we, ok2 := store.LookupWebsterWord(headword); ok2 {
			return db.DictionaryEntry{
				Word:         we.Display,
				PartOfSpeech: we.Pos,
				Definition:   we.Definition,
				Synonyms:     we.Synonyms,
				Antonyms:     we.Antonyms,
				Source:       we.Source,
			}, true
		}
	}

	// 2. Exact-case IUPAC element symbol (e.g. "Ba", "Au", "Cu", "Fe", "Pb", "Ag", "Hg", "Na", "Cl")
	// Or ANY symbol (including single-letter C, H, O, N, S, K, I, etc.) when explicitly requested via langHint == "chem"
	if elName, ok := allElementSymbols[norm]; ok {
		if langHint == "chem" || !ambiguousElementSymbols[norm] {
			if we, ok2 := store.LookupWebsterWord(elName); ok2 {
				return db.DictionaryEntry{
					Word:         we.Display,
					PartOfSpeech: we.Pos,
					Definition:   we.Definition,
					Synonyms:     we.Synonyms,
					Antonyms:     we.Antonyms,
					Source:       we.Source,
				}, true
			}
			// Fallback to US spelling if aluminium/caesium/sulfur differs in table
			alt := map[string]string{"aluminium": "aluminum", "caesium": "cesium", "sulfur": "sulphur"}[elName]
			if alt != "" {
				if we, ok2 := store.LookupWebsterWord(alt); ok2 {
					return db.DictionaryEntry{
						Word:         we.Display,
						PartOfSpeech: we.Pos,
						Definition:   we.Definition,
						Synonyms:     we.Synonyms,
						Antonyms:     we.Antonyms,
						Source:       we.Source,
					}, true
				}
			}
		}
	}

	return db.DictionaryEntry{}, false
}
