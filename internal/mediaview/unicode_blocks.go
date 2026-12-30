package mediaview

import (
	"fmt"
	"sort"
	"strings"
	"unicode"
)

// UnicodeBlockCoverage reports a font's exact glyph coverage for one official Unicode block.
type UnicodeBlockCoverage struct {
	Name     string `json:"name"`
	Category string `json:"category"` // Latin, European & Historic, Middle Eastern, South & SE Asian, East Asian, Punctuation & Symbols, Technical & Math, Emoji & Misc
	StartHex string `json:"startHex"`
	EndHex   string `json:"endHex"`
	Start    uint32 `json:"start"`
	End      uint32 `json:"end"`
	Covered  int    `json:"covered"`
	Total    int    `json:"total"`
	Pct      int    `json:"pct"`
	Status   string `json:"status"` // "complete" (100%), "substantial" (70-99%), "partial" (1-69%), "none" (0%)
	Sample   string `json:"sample,omitempty"`
}

type unicodeBlockSpec struct {
	name     string
	category string
	start    uint32
	end      uint32
	assigned int // official Unicode 15.1 assigned printable/usable codepoints in this block
}

// Curated official Unicode 15.1 block table covering book typography, European/ancient scripts,
// Middle Eastern, South/SE Asian, East Asian (CJKV + Hangul), punctuation, math, symbols, and emoji.
var unicodeBlockCatalog = []unicodeBlockSpec{
	// Latin & Modifiers
	{"Basic Latin", "Latin", 0x0020, 0x007E, 95},
	{"Latin-1 Supplement", "Latin", 0x00A0, 0x00FF, 96},
	{"Latin Extended-A", "Latin", 0x0100, 0x017F, 128},
	{"Latin Extended-B", "Latin", 0x0180, 0x024F, 208},
	{"IPA Extensions", "Latin", 0x0250, 0x02AF, 96},
	{"Spacing Modifier Letters", "Latin", 0x02B0, 0x02FF, 80},
	{"Combining Diacritical Marks", "Latin", 0x0300, 0x036F, 112},
	{"Phonetic Extensions", "Latin", 0x1D00, 0x1D7F, 128},
	{"Phonetic Extensions Supplement", "Latin", 0x1D80, 0x1DBF, 64},
	{"Latin Extended Additional", "Latin", 0x1E00, 0x1EFF, 256},
	{"Latin Extended-C", "Latin", 0x2C60, 0x2C7F, 32},
	{"Latin Extended-D", "Latin", 0xA720, 0xA7FF, 193},
	{"Latin Extended-E", "Latin", 0xAB30, 0xAB6F, 60},
	{"Alphabetic Presentation Forms", "Latin", 0xFB00, 0xFB4F, 58},

	// Greek, Cyrillic & European Scripts
	{"Greek and Coptic", "European & Historic", 0x0370, 0x03FF, 135},
	{"Greek Extended (Polytonic)", "European & Historic", 0x1F00, 0x1FFF, 233},
	{"Cyrillic", "European & Historic", 0x0400, 0x04FF, 256},
	{"Cyrillic Supplement", "European & Historic", 0x0500, 0x052F, 48},
	{"Cyrillic Extended-A", "European & Historic", 0x2DE0, 0x2DFF, 32},
	{"Cyrillic Extended-B", "European & Historic", 0xA640, 0xA69F, 96},
	{"Armenian", "European & Historic", 0x0530, 0x058F, 91},
	{"Georgian", "European & Historic", 0x10A0, 0x10FF, 88},
	{"Georgian Extended", "European & Historic", 0x1C90, 0x1CBF, 46},
	{"Coptic", "European & Historic", 0x2C80, 0x2CFF, 123},
	{"Glagolitic", "European & Historic", 0x2C00, 0x2C5F, 96},
	{"Runic", "European & Historic", 0x16A0, 0x16FF, 89},
	{"Ogham", "European & Historic", 0x1680, 0x169F, 29},
	{"Cherokee", "European & Historic", 0x13A0, 0x13FF, 92},
	{"Gothic", "European & Historic", 0x10330, 0x1034F, 27},

	// Middle Eastern & African Scripts
	{"Hebrew", "Middle Eastern", 0x0590, 0x05FF, 88},
	{"Arabic", "Middle Eastern", 0x0600, 0x06FF, 256},
	{"Arabic Supplement", "Middle Eastern", 0x0750, 0x077F, 48},
	{"Arabic Extended-A", "Middle Eastern", 0x08A0, 0x08FF, 96},
	{"Arabic Presentation Forms-A", "Middle Eastern", 0xFB50, 0xFDFF, 631},
	{"Arabic Presentation Forms-B", "Middle Eastern", 0xFE70, 0xFEFF, 141},
	{"Syriac", "Middle Eastern", 0x0700, 0x074F, 77},
	{"Thaana", "Middle Eastern", 0x0780, 0x07BF, 50},
	{"Ethiopic", "Middle Eastern", 0x1200, 0x137F, 358},

	// South & Southeast Asian Scripts
	{"Devanagari", "South & SE Asian", 0x0900, 0x097F, 128},
	{"Bengali", "South & SE Asian", 0x0980, 0x09FF, 96},
	{"Gurmukhi", "South & SE Asian", 0x0A00, 0x0A7F, 80},
	{"Gujarati", "South & SE Asian", 0x0A80, 0x0AFF, 91},
	{"Tamil", "South & SE Asian", 0x0B80, 0x0BFF, 72},
	{"Telugu", "South & SE Asian", 0x0C00, 0x0C7F, 100},
	{"Kannada", "South & SE Asian", 0x0C80, 0x0CFF, 91},
	{"Malayalam", "South & SE Asian", 0x0D00, 0x0D7F, 118},
	{"Sinhala", "South & SE Asian", 0x0D80, 0x0DFF, 91},
	{"Thai", "South & SE Asian", 0x0E00, 0x0E7F, 87},
	{"Lao", "South & SE Asian", 0x0E80, 0x0EFF, 83},
	{"Tibetan", "South & SE Asian", 0x0F00, 0x0FFF, 211},
	{"Myanmar", "South & SE Asian", 0x1000, 0x109F, 160},
	{"Khmer", "South & SE Asian", 0x1780, 0x17FF, 114},
	{"Mongolian", "South & SE Asian", 0x1800, 0x18AF, 158},

	// East Asian (CJKV & Hangul)
	{"Hangul Jamo", "East Asian", 0x1100, 0x11FF, 256},
	{"CJK Symbols and Punctuation", "East Asian", 0x3000, 0x303F, 64},
	{"Hiragana", "East Asian", 0x3040, 0x309F, 93},
	{"Katakana", "East Asian", 0x30A0, 0x30FF, 96},
	{"Bopomofo", "East Asian", 0x3100, 0x312F, 43},
	{"Hangul Compatibility Jamo", "East Asian", 0x3130, 0x318F, 94},
	{"Enclosed CJK Letters and Months", "East Asian", 0x3200, 0x32FF, 255},
	{"CJK Unified Ideographs Extension A", "East Asian", 0x3400, 0x4DBF, 6592},
	{"CJK Unified Ideographs", "East Asian", 0x4E00, 0x9FFF, 20992},
	{"Hangul Syllables", "East Asian", 0xAC00, 0xD7AF, 11172},
	{"CJK Compatibility Ideographs", "East Asian", 0xF900, 0xFAFF, 472},
	{"Halfwidth and Fullwidth Forms", "East Asian", 0xFF00, 0xFFEF, 225},

	// Punctuation, Typography & Symbols
	{"General Punctuation", "Punctuation & Symbols", 0x2000, 0x206F, 111},
	{"Superscripts and Subscripts", "Punctuation & Symbols", 0x2070, 0x209F, 42},
	{"Currency Symbols", "Punctuation & Symbols", 0x20A0, 0x20CF, 33},
	{"Letterlike Symbols", "Punctuation & Symbols", 0x2100, 0x214F, 80},
	{"Number Forms", "Punctuation & Symbols", 0x2150, 0x218F, 60},
	{"Arrows", "Punctuation & Symbols", 0x2190, 0x21FF, 112},
	{"Supplemental Punctuation", "Punctuation & Symbols", 0x2E00, 0x2E7F, 94},
	{"Enclosed Alphanumerics", "Punctuation & Symbols", 0x2460, 0x24FF, 160},

	// Technical, Box Drawing & Math
	{"Mathematical Operators", "Technical & Math", 0x2200, 0x22FF, 256},
	{"Miscellaneous Technical", "Technical & Math", 0x2300, 0x23FF, 256},
	{"Box Drawing", "Technical & Math", 0x2500, 0x257F, 128},
	{"Block Elements", "Technical & Math", 0x2580, 0x259F, 32},
	{"Geometric Shapes", "Technical & Math", 0x25A0, 0x25FF, 96},
	{"Miscellaneous Mathematical Symbols-A", "Technical & Math", 0x27C0, 0x27EF, 48},
	{"Supplemental Arrows-B", "Technical & Math", 0x2900, 0x297F, 128},
	{"Supplemental Mathematical Operators", "Technical & Math", 0x2A00, 0x2AFF, 256},
	{"Mathematical Alphanumeric Symbols", "Technical & Math", 0x1D400, 0x1D7FF, 996},

	// Symbols, Dingbats, Braille, PUA & Emoji
	{"Miscellaneous Symbols", "Emoji & Misc", 0x2600, 0x26FF, 256},
	{"Dingbats", "Emoji & Misc", 0x2700, 0x27BF, 192},
	{"Braille Patterns", "Emoji & Misc", 0x2800, 0x28FF, 256},
	{"Private Use Area", "Emoji & Misc", 0xE000, 0xF8FF, 6400},
	{"Musical Symbols", "Emoji & Misc", 0x1D100, 0x1D1FF, 233},
	{"Miscellaneous Symbols and Pictographs", "Emoji & Misc", 0x1F300, 0x1F5FF, 768},
	{"Emoticons (Emoji)", "Emoji & Misc", 0x1F600, 0x1F64F, 80},
	{"Transport and Map Symbols", "Emoji & Misc", 0x1F680, 0x1F6FF, 118},
	{"Supplemental Symbols and Pictographs", "Emoji & Misc", 0x1F900, 0x1F9FF, 256},
}

func formatCodepointHex(cp uint32) string {
	if cp <= 0xFFFF {
		return fmt.Sprintf("U+%04X", cp)
	}
	return fmt.Sprintf("U+%05X", cp)
}

// ComputeUnicodeBlockCoverage computes exact glyph coverage across all curated Unicode blocks
// from the font's extracted SFNT cmap codepoint set.
func ComputeUnicodeBlockCoverage(cps map[uint32]struct{}) ([]UnicodeBlockCoverage, int, int) {
	sorted := make([]uint32, 0, len(cps))
	for cp := range cps {
		sorted = append(sorted, cp)
	}
	sort.Slice(sorted, func(i, j int) bool { return sorted[i] < sorted[j] })

	results := make([]UnicodeBlockCoverage, 0, len(unicodeBlockCatalog))
	supportedBlocks := 0
	completeBlocks := 0

	for _, blk := range unicodeBlockCatalog {
		lo := sort.Search(len(sorted), func(i int) bool { return sorted[i] >= blk.start })
		hi := sort.Search(len(sorted), func(i int) bool { return sorted[i] > blk.end })
		matched := sorted[lo:hi]
		covered := len(matched)

		pct := 0
		if covered > 0 && blk.assigned > 0 {
			pct = (covered * 100) / blk.assigned
			if pct > 100 {
				pct = 100
			}
			if pct == 0 {
				pct = 1 // at least 1% when >= 1 glyph is present in a giant block (e.g. CJK)
			}
		}

		status := "none"
		if covered > 0 {
			supportedBlocks++
			if covered >= blk.assigned {
				status = "complete"
				pct = 100
				completeBlocks++
			} else if pct >= 70 {
				status = "substantial"
			} else {
				status = "partial"
			}
		}

		// Collect up to 18 representative printable glyphs from the font for live rendering
		var sample strings.Builder
		if covered > 0 {
			picked := 0
			step := 1
			if covered > 48 {
				step = covered / 24
				if step < 1 {
					step = 1
				}
			}
			for i := 0; i < covered && picked < 18; i += step {
				r := rune(matched[i])
				if r <= 0x20 || unicode.IsControl(r) || unicode.Is(unicode.Cf, r) || unicode.IsSpace(r) {
					continue
				}
				// Prefix combining marks with dotted circle so they display legibly
				if unicode.Is(unicode.Mn, r) || unicode.Is(unicode.Me, r) {
					sample.WriteRune('\u25CC')
				}
				sample.WriteRune(r)
				picked++
			}
			// Fallback pass with step=1 if strided pass skipped whitespace/controls
			if picked == 0 {
				for i := 0; i < covered && picked < 12; i++ {
					r := rune(matched[i])
					if r <= 0x20 || unicode.IsControl(r) {
						continue
					}
					sample.WriteRune(r)
					picked++
				}
			}
		}

		results = append(results, UnicodeBlockCoverage{
			Name:     blk.name,
			Category: blk.category,
			StartHex: formatCodepointHex(blk.start),
			EndHex:   formatCodepointHex(blk.end),
			Start:    blk.start,
			End:      blk.end,
			Covered:  covered,
			Total:    blk.assigned,
			Pct:      pct,
			Status:   status,
			Sample:   sample.String(),
		})
	}

	return results, supportedBlocks, completeBlocks
}
