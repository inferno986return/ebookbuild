package onix

import (
	"fmt"
	"sort"
	"strings"
)

// CodeEntry represents a single official EDItEUR ONIX for Books 3.0 / 3.1 Code List entry.
type CodeEntry struct {
	Code        string `json:"code"`
	Label       string `json:"label"`
	Description string `json:"description,omitempty"`
}

// CodeList represents a named EDItEUR ONIX 3.0 / 3.1 Code List (e.g. List 150 Product Form).
type CodeList struct {
	ListNumber  int         `json:"listNumber"`
	Name        string      `json:"name"`
	XMLTag      string      `json:"xmlTag"`
	Description string      `json:"description"`
	Entries     []CodeEntry `json:"entries"`
}

// Official EDItEUR ONIX for Books 3.0 / 3.1 Core Code Lists (Issue 67+ / EAA 2025 ready).
var officialCodeLists = []CodeList{
	{
		ListNumber: 1, Name: "Notification or Update Type", XMLTag: "<NotificationType>",
		Description: "Indicates the lifecycle stage of a product record in an ONIX 3.0 / 3.1 feed.",
		Entries: []CodeEntry{
			{"01", "Early notification", "Early pre-publication metadata record; details still provisional."},
			{"02", "Advance notification (confirmed)", "Confirmed pre-publication announcement for trade catalogues."},
			{"03", "Notification confirmed on publication", "Full confirmed record issued on or after publication."},
			{"04", "Update (partial)", "Partial update containing only changed ONIX blocks."},
			{"05", "Delete", "Delete product record (use only for records sent in error)."},
			{"08", "Notice of sale", "Notice of sale of title/rights to another publisher."},
			{"09", "Notice of acquisition", "Notice of acquisition of title/rights from another publisher."},
		},
	},
	{
		ListNumber: 5, Name: "Product Identifier Type", XMLTag: "<ProductIDType>",
		Description: "Standard identifier scheme for a book or digital edition.",
		Entries: []CodeEntry{
			{"01", "Proprietary", "Publisher or distributor internal SKU."},
			{"02", "ISBN-10", "Legacy 10-digit International Standard Book Number."},
			{"03", "GTIN-13", "GS1 Global Trade Item Number (EAN-13)."},
			{"06", "DOI", "Digital Object Identifier (academic & scholarly editions)."},
			{"15", "ISBN-13", "Standard 13-digit International Standard Book Number (required for trade)."},
			{"22", "URN", "Uniform Resource Name."},
			{"24", "JP e-code", "Japanese electronic publication identifier."},
		},
	},
	{
		ListNumber: 15, Name: "Title Type", XMLTag: "<TitleType>",
		Description: "Distinguishes primary book titles from translated, original, or abbreviated titles.",
		Entries: []CodeEntry{
			{"01", "Distinctive title (book)", "Full primary title as it appears on the title page / cover."},
			{"02", "ISSN key title of serial", "Key title of a serial publication."},
			{"03", "Title in original language", "Original-language title of a translated work (e.g. Lilio)."},
			{"04", "Title acronym or initialism", "Acronym by which a work is commonly known."},
			{"05", "Abbreviated title", "Shortened title for spine, header, or compact listings."},
			{"06", "Title in other language", "Translated or parallel-language title."},
			{"08", "Former title", "Title of an earlier edition before renaming."},
			{"10", "Distributor's title", "Shortened catalogue title used by a distributor."},
		},
	},
	{
		ListNumber: 17, Name: "Contributor Role", XMLTag: "<ContributorRole>",
		Description: "Maps authors, editors, translators, illustrators, and e-book designers (crosswalks cleanly with MARC Relators!).",
		Entries: []CodeEntry{
			{"A01", "By (author)", "Primary textual author (MARC: aut)."},
			{"A02", "With", "Co-author or 'with' credit."},
			{"A03", "Screenplay by", "Author of screenplay or script."},
			{"A06", "By (composer)", "Musical composer (MARC: cmp)."},
			{"A08", "By (photographer)", "Primary photographer (MARC: pht)."},
			{"A12", "Illustrated by", "Book illustrator (MARC: ill)."},
			{"A13", "Photographs by", "Contributing photographer."},
			{"A15", "Preface by", "Writer of preface (MARC: wpr)."},
			{"A16", "Prologue by", "Writer of prologue."},
			{"A19", "Afterword by", "Writer of afterword or postscript (MARC: aft)."},
			{"A23", "Foreword by", "Writer of foreword (MARC: wfw)."},
			{"A24", "Introduction by", "Writer of introduction (MARC: win)."},
			{"A32", "Contributions by", "General contributor to anthology or volume (MARC: ctb)."},
			{"A36", "Cover design by", "Cover or bookjacket designer (MARC: cov / bjd)."},
			{"A38", "Original author", "Original author of an adapted or abridged edition."},
			{"B01", "Edited by", "Editor / critical editor (MARC: edt)."},
			{"B02", "Revised by", "Reviser of a new edition."},
			{"B06", "Translated by", "Translator into target language (MARC: trl)."},
			{"B08", "Translated with commentary by", "Translator also providing scholarly commentary."},
			{"B09", "Series edited by", "General series editor."},
			{"B14", "Text editor", "Editorial preparation of text."},
			{"B20", "Advisory editor", "Scholarly or editorial advisor."},
			{"B21", "General editor", "Chief / general editor of multi-volume work."},
			{"C01", "Compiled by", "Compiler of anthology, bibliography, or dictionary (MARC: com)."},
			{"D02", "Directed by", "Director of audio/media edition."},
			{"E07", "Read by", "Narrator of audiobook or EPUB Media Overlay (MARC: nrt)."},
			{"Z01", "Assisted by", "Editorial or research assistant."},
			{"Z99", "Other", "Other role explained in contributor statement."},
		},
	},
	{
		ListNumber: 27, Name: "Subject Scheme Identifier", XMLTag: "<SubjectSchemeIdentifier>",
		Description: "Classification system used for book subjects (Thema 93 is the modern global standard!).",
		Entries: []CodeEntry{
			{"01", "Dewey Decimal Classification (DDC)", "Standard Dewey Decimal number (e.g. 823.914)."},
			{"02", "Abridged Dewey", "Abridged DDC for smaller libraries."},
			{"04", "Library of Congress Subject Headings (LCSH)", "US Library of Congress subject headings."},
			{"10", "BISAC Subject Heading", "US/North American retail subject code (e.g. FIC004000)."},
			{"12", "BIC Subject Category", "Legacy UK subject code (superseded by Thema 93)."},
			{"20", "Keywords", "Semicolon-separated free-text discovery keywords."},
			{"93", "Thema Subject Category", "Global international book-trade subject standard (recommended!)."},
			{"94", "Thema Place Qualifier", "Geographic qualifier for Thema (e.g. 1DDU-GB-OX Oxford)."},
			{"95", "Thema Language Qualifier", "Language qualifier for Thema (e.g. 2Z-EO Esperanto)."},
			{"96", "Thema Time Period Qualifier", "Historical period qualifier for Thema."},
			{"97", "Thema Educational Purpose Qualifier", "Educational level / curriculum qualifier."},
			{"98", "Thema Interest Age / Special Interest Qualifier", "Reader age or special-interest qualifier."},
			{"99", "Thema Style Qualifier", "Artistic/literary style qualifier."},
		},
	},
	{
		ListNumber: 45, Name: "Publishing Role", XMLTag: "<PublishingRole>",
		Description: "Role of the organisation listed in <Publisher>.",
		Entries: []CodeEntry{
			{"01", "Publisher", "Primary publishing house / imprint owner."},
			{"02", "Co-publisher", "Joint co-publishing partner."},
			{"03", "Sponsor", "Sponsoring organisation or trust."},
			{"04", "Publisher of original-language version", "Original publisher of a translated work."},
			{"05", "Host/distributor of electronic content", "Digital platform hosting or distributing e-books."},
			{"06", "Published for/on behalf of", "Contract or society publisher."},
		},
	},
	{
		ListNumber: 58, Name: "Price Type", XMLTag: "<PriceType>",
		Description: "Whether the listed price includes or excludes VAT / sales tax.",
		Entries: []CodeEntry{
			{"01", "RRP excluding tax", "Recommended retail price excluding VAT/sales tax (US/UK trade standard)."},
			{"02", "RRP including tax", "Recommended retail price including VAT/GST (EU/AU standard)."},
			{"03", "Fixed retail price excluding tax", "Legally fixed price (e.g. Norway Bokloven / Germany / France) excl. tax."},
			{"04", "Fixed retail price including tax", "Legally fixed retail price including tax."},
			{"05", "Supplier's net price excluding tax", "Wholesale/trade net price excluding tax."},
			{"41", "Publishers retail price excluding tax", "Agency-model e-book price excluding tax."},
			{"42", "Publishers retail price including tax", "Agency-model e-book price including tax."},
		},
	},
	{
		ListNumber: 64, Name: "Publishing Status", XMLTag: "<PublishingStatus>",
		Description: "Current commercial availability of the edition.",
		Entries: []CodeEntry{
			{"00", "Unspecified", "Status not specified."},
			{"01", "Cancelled", "Planned publication cancelled prior to release."},
			{"02", "Forthcoming", "Announced for future publication / pre-order."},
			{"03", "Postponed indefinitely", "Publication delayed without new date."},
			{"04", "Active", "Currently published and available for sale (normal live state)."},
			{"05", "No longer our product", "Rights reverted or sold to another publisher."},
			{"06", "Out of stock indefinitely", "No reprint currently scheduled."},
			{"07", "Out of print", "Permanently out of print."},
			{"08", "Inactive", "No longer actively promoted or available."},
			{"10", "Remaindered", "Remaining print stock sold off as remainders."},
			{"11", "Withdrawn from sale", "Withdrawn by publisher (e.g. superseded by new edition)."},
			{"16", "Temporarily withdrawn from sale", "Temporarily suspended (e.g. errata correction)."},
			{"17", "Permanently withdrawn from sale", "Permanently withdrawn from distribution."},
		},
	},
	{
		ListNumber: 74, Name: "Language Code (ISO 639-2/B)", XMLTag: "<LanguageCode>",
		Description: "3-letter ISO 639-2/B language codes mandated by ONIX 3.0 (unlike EPUB's 2-letter BCP-47!).",
		Entries: []CodeEntry{
			{"eng", "English", "English (combine with CountryCode GB/US for regional variant)."},
			{"epo", "Esperanto", "Esperanto (EPUB xml:lang='eo')."},
			{"nob", "Norwegian Bokmål", "Norwegian Bokmål (EPUB xml:lang='nb')."},
			{"nno", "Norwegian Nynorsk", "Norwegian Nynorsk (EPUB xml:lang='nn')."},
			{"nor", "Norwegian (macrolanguage)", "Generic Norwegian."},
			{"mlt", "Maltese", "Maltese (EPUB xml:lang='mt')."},
			{"fre", "French", "French (ISO 639-2/B bibliographic code 'fre', not 'fra'!)."},
			{"spa", "Spanish", "Spanish / Castilian."},
			{"ita", "Italian", "Italian."},
			{"ger", "German", "German (ISO 639-2/B bibliographic code 'ger', not 'deu'!)."},
			{"gre", "Greek, Modern (1453–)", "Modern Monotonic/Polytonic Greek."},
			{"grc", "Greek, Ancient (to 1453)", "Ancient & Koine Greek."},
			{"cop", "Coptic", "Coptic Greek / Egyptian."},
			{"heb", "Hebrew", "Biblical & Modern Hebrew."},
			{"yid", "Yiddish", "Yiddish."},
			{"ara", "Arabic", "Classical & Modern Standard Arabic."},
			{"lat", "Latin", "Classical & Ecclesiastical Latin."},
			{"rus", "Russian", "Russian."},
			{"bul", "Bulgarian", "Bulgarian."},
			{"ukr", "Ukrainian", "Ukrainian."},
			{"srp", "Serbian", "Serbian."},
			{"jpn", "Japanese", "Japanese."},
			{"kor", "Korean", "Korean."},
			{"chi", "Chinese", "Chinese (ISO 639-2/B)."},
			{"vie", "Vietnamese", "Vietnamese."},
			{"wel", "Welsh", "Welsh (Cymraeg)."},
			{"gle", "Irish", "Irish Gaelic."},
			{"gla", "Scottish Gaelic", "Scottish Gaelic."},
			{"dut", "Dutch / Flemish", "Dutch (ISO 639-2/B)."},
			{"pol", "Polish", "Polish."},
			{"por", "Portuguese", "Portuguese."},
			{"swe", "Swedish", "Swedish."},
			{"dan", "Danish", "Danish."},
			{"fin", "Finnish", "Finnish."},
			{"ice", "Icelandic", "Icelandic."},
		},
	},
	{
		ListNumber: 81, Name: "Product Content Type", XMLTag: "<PrimaryContentType>",
		Description: "Primary intellectual medium of the publication.",
		Entries: []CodeEntry{
			{"10", "Text (eye-readable)", "Standard written prose / book text."},
			{"01", "Audiobook", "Complete spoken-word recording of a book."},
			{"07", "Still images / graphics", "Photography, art, or comic book."},
			{"14", "Sheet music", "Musical notation."},
			{"19", "Figures, diagrams, charts", "Technical or reference diagrams."},
			{"20", "Maps", "Cartographic atlas or guide."},
		},
	},
	{
		ListNumber: 96, Name: "Currency Code (ISO 4217)", XMLTag: "<CurrencyCode>",
		Description: "3-letter ISO 4217 currency codes for global retail & wholesale book pricing (top 33 worldwide currencies).",
		Entries: []CodeEntry{
			{"USD", "US Dollar ($)", "United States & global USD retail pricing."},
			{"EUR", "Euro (€)", "Eurozone (incl. Malta, Ireland, France, Germany, Spain, Italy, Netherlands)."},
			{"JPY", "Japanese Yen (¥)", "Japan (zero-decimal currency; Amazon.co.jp, Rakuten Kobo JP)."},
			{"GBP", "Pound Sterling (£)", "United Kingdom & Gibraltar."},
			{"CNY", "Chinese Yuan Renminbi (¥ / CN¥)", "Mainland China (ISO 4217 CNY)."},
			{"AUD", "Australian Dollar (A$)", "Australia."},
			{"CAD", "Canadian Dollar (C$)", "Canada."},
			{"CHF", "Swiss Franc (CHF)", "Switzerland & Liechtenstein."},
			{"HKD", "Hong Kong Dollar (HK$)", "Hong Kong SAR."},
			{"SGD", "Singapore Dollar (S$)", "Singapore."},
			{"SEK", "Swedish Krona (kr)", "Sweden."},
			{"KRW", "South Korean Won (₩)", "South Korea (zero-decimal currency; Kyobo, Aladin, Ridibooks, Google Play KR)."},
			{"NOK", "Norwegian Krone (kr)", "Norway (Bokbasen, EBOK.NO, Ark, Norli)."},
			{"NZD", "New Zealand Dollar (NZ$)", "New Zealand."},
			{"INR", "Indian Rupee (₹)", "India (huge English & regional e-book market)."},
			{"MXN", "Mexican Peso (MX$)", "Mexico (Amazon.com.mx, Gandhi, Porrúa)."},
			{"TWD", "New Taiwan Dollar (NT$)", "Taiwan (Traditional Chinese publishing hub: Readmoo, Kobo TW)."},
			{"ZAR", "South African Rand (R)", "South Africa."},
			{"BRL", "Brazilian Real (R$)", "Brazil (largest Latin American book market)."},
			{"DKK", "Danish Krone (kr)", "Denmark."},
			{"PLN", "Polish Zloty (zł)", "Poland (Empik, Legimi, Woblink)."},
			{"THB", "Thai Baht (฿)", "Thailand."},
			{"ILS", "Israeli New Shekel (₪)", "Israel (Steimatzky, Evrit)."},
			{"TRY", "Turkish Lira (₺)", "Turkey."},
			{"AED", "UAE Dirham (د.إ)", "United Arab Emirates & Gulf retail."},
			{"SAR", "Saudi Riyal (﷼)", "Saudi Arabia."},
			{"CZK", "Czech Koruna (Kč)", "Czechia."},
			{"HUF", "Hungarian Forint (Ft)", "Hungary."},
			{"RON", "Romanian Leu (lei)", "Romania."},
			{"ISK", "Icelandic Króna (kr)", "Iceland."},
			{"MYR", "Malaysian Ringgit (RM)", "Malaysia."},
			{"IDR", "Indonesian Rupiah (Rp)", "Indonesia."},
			{"PHP", "Philippine Peso (₱)", "Philippines."},
		},
	},
	{
		ListNumber: 144, Name: "E-Publication Technical Protection (DRM)", XMLTag: "<EpubTechnicalProtection>",
		Description: "Declares whether an e-book is DRM-free, social-watermarked, or locked with Adobe/LCP/FairPlay DRM.",
		Entries: []CodeEntry{
			{"00", "None (DRM-Free)", "No technical protection — recommended for reader ownership & direct bundles!"},
			{"01", "DRM", "Generic digital rights management (unspecified vendor)."},
			{"02", "Digital watermarking", "Social DRM / non-intrusive buyer watermark."},
			{"03", "Adobe DRM (ADEPT)", "Adobe Content Server / Digital Editions encryption."},
			{"04", "Apple DRM (FairPlay)", "Apple Books FairPlay encryption."},
			{"05", "OMA DRM", "Open Mobile Alliance DRM."},
			{"06", "Readium LCP DRM", "Open-standard passphrase-based Readium Licensed Content Protection."},
			{"07", "Sony DRM", "Legacy Sony DRM."},
		},
	},
	{
		ListNumber: 150, Name: "Product Form", XMLTag: "<ProductForm>",
		Description: "Physical binding or digital delivery format of the edition.",
		Entries: []CodeEntry{
			{"EA", "Digital (delivered electronically)", "Standard e-book delivered electronically (EPUB/PDF)."},
			{"EB", "Digital download and online", "Available both as download and web reader."},
			{"EC", "Digital online", "Browser/cloud streaming access only."},
			{"ED", "Digital download", "Downloadable digital file (EPUB/PDF)."},
			{"BC", "Paperback / softback", "Standard trade or mass-market paperback (e.g. 5×8 in)."},
			{"BB", "Hardback", "Rigid cloth/paper-over-boards hardcover."},
			{"BA", "Book (unspecified binding)", "General book when binding not specified."},
			{"BE", "Spiral bound", "Wire-O or spiral-bound manual/workbook."},
			{"BF", "Pamphlet / chapbook", "Saddle-stitched booklet or chapbook."},
			{"AJ", "Downloadable audio file", "Digital audiobook (MP3/M4B)."},
			{"AC", "Audio CD", "Physical compact disc audiobook."},
		},
	},
	{
		ListNumber: 175, Name: "Product Form Detail", XMLTag: "<ProductFormDetail>",
		Description: "Refines ProductForm with exact digital format (EPUB/PDF, Reflowable/Fixed) or print binding details.",
		Entries: []CodeEntry{
			{"E101", "EPUB", "Open W3C EPUB file format (2.0.1 or 3.3)."},
			{"E107", "PDF", "Adobe Portable Document Format."},
			{"E116", "Amazon Kindle", "Kindle format (KFX/AZW3)."},
			{"E127", "Mobipocket", "Legacy MOBI format."},
			{"E200", "Reflowable", "Reflowable prose layout adapting to any screen size (recommended!)."},
			{"E201", "Fixed format", "Fixed-layout e-book (comics, picture books, art books)."},
			{"B102", "Trade paperback (US/UK)", "Standard trade paperback format."},
			{"B101", "Mass market (rack) paperback", "Small mass-market paperback."},
			{"B304", "Sewn (Smyth-sewn)", "Durable thread-sewn signatures (archival quality!)."},
			{"B305", "Unsewn / adhesive bound", "Standard perfect-bound POD paperback."},
			{"B401", "Cloth over boards", "Traditional clothbound hardcover."},
			{"B501", "With dust jacket", "Hardcover supplied with printed dust jacket."},
		},
	},
	{
		ListNumber: 196, Name: "E-Publication Accessibility Details (EAA 2025 / WCAG)", XMLTag: "<ProductFormFeatureValue> (Type 09)",
		Description: "Mandatory across EU storefronts under the European Accessibility Act (June 2025+) for EPUB accessibility metadata!",
		Entries: []CodeEntry{
			{"00", "Accessibility summary", "Human-readable accessibility summary statement."},
			{"02", "EPUB Accessibility Specification 1.0 A", "Meets EPUB Accessibility 1.0 Level A."},
			{"03", "EPUB Accessibility Specification 1.0 AA", "Meets EPUB Accessibility 1.0 Level AA."},
			{"04", "EPUB Accessibility Specification 1.1", "Meets W3C EPUB Accessibility 1.1 (current standard!)."},
			{"10", "No reading system accessibility options actively disabled", "Allows TTS, font resize, colour inversion, and copy."},
			{"11", "Table of contents navigation", "Complete clickable TOC linking all sections."},
			{"12", "Index navigation", "Hyperlinked back-of-book index."},
			{"13", "Reading order", "Logical linear spine & DOM reading order."},
			{"14", "Short alternative descriptions", "Meaningful alt text on all informative images."},
			{"15", "Full alternative descriptions", "Extended descriptions for complex diagrams/charts."},
			{"19", "Print-equivalent page numbering", "Includes EPUB page-list matching print edition."},
			{"22", "Language tagging provided", "Accurate xml:lang declared on root & foreign phrases."},
			{"29", "Next / Previous structural navigation", "Proper heading hierarchy (h1–h6) & ARIA landmarks."},
			{"30", "ARIA role provided", "Semantic DPUB-ARIA roles alongside epub:type."},
			{"36", "All textual content can be modified", "Reflowable text lets readers customise font, spacing & margins."},
			{"37", "Use of high contrast between text and background", "Verified WCAG contrast (incl. Kindle Paperwhite greyscale)."},
			{"80", "WCAG v2.0", "Conforms to W3C WCAG 2.0."},
			{"81", "WCAG v2.1", "Conforms to W3C WCAG 2.1 (EAA baseline)."},
			{"82", "WCAG v2.2", "Conforms to W3C WCAG 2.2."},
			{"84", "WCAG Level A", "Conformance Level A."},
			{"85", "WCAG Level AA", "Conformance Level AA (EAA required target!)."},
			{"93", "Compliance certification by publisher", "Self-certified by the publisher."},
		},
	},
}

// AllCodeLists returns all embedded official EDItEUR ONIX 3.0 / 3.1 Code Lists.
func AllCodeLists() []CodeList {
	out := make([]CodeList, len(officialCodeLists))
	copy(out, officialCodeLists)
	return out
}

// GetCodeList returns a specific ONIX Code List by its EDItEUR list number (e.g. 17, 144, 150, 175, 196).
func GetCodeList(listNum int) (CodeList, bool) {
	for _, cl := range officialCodeLists {
		if cl.ListNumber == listNum {
			return cl, true
		}
	}
	return CodeList{}, false
}

// LookupCode validates and resolves a code within a given EDItEUR ONIX Code List.
func LookupCode(listNum int, code string) (CodeEntry, bool) {
	cl, ok := GetCodeList(listNum)
	if !ok {
		return CodeEntry{}, false
	}
	c := strings.ToUpper(strings.TrimSpace(code))
	for _, e := range cl.Entries {
		if strings.ToUpper(e.Code) == c {
			return e, true
		}
	}
	return CodeEntry{}, false
}

// SearchCodeLists searches across all ONIX 3.0/3.1 code lists (or a single listNum when > 0).
func SearchCodeLists(listNum int, query string) []CodeList {
	q := strings.ToLower(strings.TrimSpace(query))
	var out []CodeList
	for _, cl := range officialCodeLists {
		if listNum > 0 && cl.ListNumber != listNum {
			continue
		}
		if q == "" {
			out = append(out, cl)
			continue
		}
		listMatch := strings.Contains(strings.ToLower(cl.Name), q) ||
			strings.Contains(strings.ToLower(cl.XMLTag), q) ||
			fmt.Sprintf("list %d", cl.ListNumber) == q ||
			fmt.Sprintf("%d", cl.ListNumber) == q
		if listMatch {
			out = append(out, cl)
			continue
		}
		var hits []CodeEntry
		for _, e := range cl.Entries {
			if strings.Contains(strings.ToLower(e.Code), q) ||
				strings.Contains(strings.ToLower(e.Label), q) ||
				strings.Contains(strings.ToLower(e.Description), q) {
				hits = append(hits, e)
			}
		}
		if len(hits) > 0 {
			cp := cl
			cp.Entries = hits
			out = append(out, cp)
		}
	}
	sort.Slice(out, func(i, j int) bool { return out[i].ListNumber < out[j].ListNumber })
	return out
}

// MARCToONIXRole crosswalks an official 3-letter Library of Congress MARC Relator code
// into its corresponding EDItEUR ONIX List 17 ContributorRole code.
func MARCToONIXRole(marcCode string) string {
	m := map[string]string{
		"aut": "A01",
		"cre": "A01",
		"cmp": "A06",
		"pht": "A08",
		"ill": "A12",
		"wpr": "A15",
		"aft": "A19",
		"wfw": "A23",
		"win": "A24",
		"ctb": "A32",
		"cov": "A36",
		"bjd": "A36",
		"bkd": "A36",
		"edt": "B01",
		"edc": "B01",
		"trl": "B06",
		"cwt": "B08",
		"ann": "B08",
		"com": "C01",
		"nrt": "E07",
	}
	if v, ok := m[strings.ToLower(strings.TrimSpace(marcCode))]; ok {
		return v
	}
	return "A01"
}

// BCP47ToONIXLanguage converts an EPUB BCP-47 tag (en, eo, nb, nn, mt, fr, etc.) to ONIX List 74 ISO 639-2/B.
func BCP47ToONIXLanguage(bcp47 string) string {
	base := strings.ToLower(strings.TrimSpace(bcp47))
	if idx := strings.IndexAny(base, "-_"); idx > 0 {
		base = base[:idx]
	}
	m := map[string]string{
		"en": "eng", "eo": "epo", "nb": "nob", "nn": "nno", "no": "nor", "mt": "mlt",
		"fr": "fre", "es": "spa", "it": "ita", "de": "ger", "el": "gre", "grc": "grc",
		"cop": "cop", "he": "heb", "yi": "yid", "ar": "ara", "la": "lat", "ru": "rus",
		"bg": "bul", "uk": "ukr", "sr": "srp", "ja": "jpn", "ko": "kor", "zh": "chi",
		"vi": "vie", "cy": "wel", "ga": "gle", "gd": "gla", "nl": "dut", "pl": "pol",
		"pt": "por", "sv": "swe", "da": "dan", "fi": "fin", "is": "ice",
	}
	if v, ok := m[base]; ok {
		return v
	}
	if len(base) == 3 {
		return base
	}
	return "eng"
}

// ValidateProductCodes checks an ONIXProduct's codes against the official EDItEUR ONIX 3.0 / 3.1 Code Lists.
func ValidateProductCodes(p ONIXProduct) []string {
	var warns []string
	if p.ProductForm != "" {
		if _, ok := LookupCode(150, p.ProductForm); !ok {
			warns = append(warns, fmt.Sprintf("ProductForm %q is not in ONIX List 150 (e.g. EA, ED, BC, BB).", p.ProductForm))
		}
	}
	if p.EpubProtection != "" {
		if _, ok := LookupCode(144, p.EpubProtection); !ok {
			warns = append(warns, fmt.Sprintf("EpubTechnicalProtection %q is not in ONIX List 144 (00=DRM-Free, 02=Watermark, 03=Adobe, 06=LCP).", p.EpubProtection))
		}
	}
	if p.PublishingStatus != "" {
		if _, ok := LookupCode(64, p.PublishingStatus); !ok {
			warns = append(warns, fmt.Sprintf("PublishingStatus %q is not in ONIX List 64 (02=Forthcoming, 04=Active, 07=Out of print).", p.PublishingStatus))
		}
	}
	for _, pr := range p.Prices {
		if pr.PriceType != "" {
			if _, ok := LookupCode(58, pr.PriceType); !ok {
				warns = append(warns, fmt.Sprintf("PriceType %q is not in ONIX List 58 (01=RRP excl. tax, 02=RRP incl. tax, 03=Fixed excl. tax).", pr.PriceType))
			}
		}
		if pr.Currency != "" {
			if _, ok := LookupCode(96, pr.Currency); !ok {
				warns = append(warns, fmt.Sprintf("Currency %q is not a standard ONIX List 96 ISO 4217 currency (GBP, USD, EUR, NOK...).", pr.Currency))
			}
		}
	}
	for _, c := range p.Contributors {
		if c.Role != "" {
			if _, ok := LookupCode(17, c.Role); !ok {
				warns = append(warns, fmt.Sprintf("ContributorRole %q for %q is not in ONIX List 17 (e.g. A01, B01, B06, A12).", c.Role, c.PersonName))
			}
		}
	}
	return warns
}
