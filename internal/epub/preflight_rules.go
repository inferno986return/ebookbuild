package epub

import (
	"encoding/json"
	"os"
	"path/filepath"
	"strings"
)

// PreflightRule defines a single entry in the separate Pre-Flight Rulelist
// evaluated early (live while editing, on save, and before running EPUBCheck).
type PreflightRule struct {
	ID              string `json:"id"`
	EpubcheckEquiv  string `json:"epubcheckEquiv"`
	Category        string `json:"category"`
	DefaultSeverity string `json:"defaultSeverity"` // error, warning, info
	Severity        string `json:"severity"`        // effective severity (default or overridden)
	Enabled         bool   `json:"enabled"`
	Title           string `json:"title"`
	Description     string `json:"description"`
	Hint            string `json:"hint"`
}

// PreflightRuleConfig stores user customizations (disabled rule IDs and optional
// severity overrides) persisted separately from the built-in EPUBCheck validator.
type PreflightRuleConfig struct {
	DisabledRules     []string          `json:"disabledRules"`
	SeverityOverrides map[string]string `json:"severityOverrides,omitempty"`
}

// ProjectRulelistFilename is an optional per-project JSON override file users can
// place in a book folder to customize rules for that specific title.
const ProjectRulelistFilename = "preflight-rules.json"

var defaultPreflightRules = []PreflightRule{
	// --- XML & Syntax ---
	{
		ID:              "PRE-XML-001",
		EpubcheckEquiv:  "RSC-005",
		Category:        "XML & Syntax",
		DefaultSeverity: "error",
		Title:           "Well-formed XML / XHTML syntax",
		Description:     "Flags unclosed tags, mismatched closing tags, duplicate attributes, and malformed XML before packaging.",
		Hint:            "Fix the XML syntax error at the reported line (check self-closing tags like <br/>, <hr/>, <img/>).",
	},
	{
		ID:              "PRE-XML-002",
		EpubcheckEquiv:  "RSC-005",
		Category:        "XML & Syntax",
		DefaultSeverity: "error",
		Title:           "Forbidden HTML named entities or bare '&' in XHTML",
		Description:     "EPUB 3 XHTML forbids HTML4 named entities (&nbsp;, &mdash;, &copy;, &ldquo;, etc.) and unescaped '&'. Only &amp;, &lt;, &gt;, &quot;, &apos;, numeric entities, or UTF-8 characters are valid.",
		Hint:            "Replace named entities with UTF-8 characters (e.g. —, “, ”) or numeric entities (e.g. &#160;), and escape bare '&' as '&amp;'.",
	},
	{
		ID:              "PRE-XML-003",
		EpubcheckEquiv:  "HTM-004",
		Category:        "XML & Syntax",
		DefaultSeverity: "error",
		Title:           "Required XHTML / EPUB XML namespaces",
		Description:     "Verifies <html> declares xmlns=\"http://www.w3.org/1999/xhtml\" and declares xmlns:epub=\"http://www.idpf.org/2007/ops\" whenever epub:type is used.",
		Hint:            "Add xmlns=\"http://www.w3.org/1999/xhtml\" (and xmlns:epub=\"http://www.idpf.org/2007/ops\" if using epub:type) on <html>.",
	},

	// --- XHTML & HTML5 ---
	{
		ID:              "PRE-XHTML-001",
		EpubcheckEquiv:  "RSC-005",
		Category:        "XHTML & HTML5",
		DefaultSeverity: "error",
		Title:           "Duplicate element IDs in document",
		Description:     "Every id=\"...\" attribute in an XHTML document must be unique; duplicates fail EPUBCheck and break internal links.",
		Hint:            "Rename the duplicate id attribute so each id is unique within the file.",
	},
	{
		ID:              "PRE-XHTML-002",
		EpubcheckEquiv:  "RSC-005",
		Category:        "XHTML & HTML5",
		DefaultSeverity: "error",
		Title:           "Invalid XML ID syntax",
		Description:     "IDs must not be empty, contain whitespace, or begin with a digit (XML NCName compatibility).",
		Hint:            "Start IDs with a letter or underscore (e.g. ch01 instead of 01) and avoid spaces.",
	},
	{
		ID:              "PRE-XHTML-003",
		EpubcheckEquiv:  "RSC-005",
		Category:        "XHTML & HTML5",
		DefaultSeverity: "error",
		Title:           "Obsolete HTML4 elements in EPUB 3",
		Description:     "Flags deprecated elements (<font>, <center>, <big>, <strike>, <tt>, <marquee>, <blink>, <frame>, <frameset>) rejected by EPUBCheck.",
		Hint:            "Replace obsolete tags with semantic XHTML (<span class=\"...\">, <del>, <code>) styled via CSS.",
	},
	{
		ID:              "PRE-XHTML-004",
		EpubcheckEquiv:  "HTM-009",
		Category:        "XHTML & HTML5",
		DefaultSeverity: "warning",
		Title:           "Missing or empty <title> element",
		Description:     "Every XHTML content document should contain a non-empty <title> inside <head> for EPUB 3 & WCAG compliance.",
		Hint:            "Add a descriptive <title>Chapter Title</title> inside <head>.",
	},
	{
		ID:              "PRE-XHTML-005",
		EpubcheckEquiv:  "OPF-073",
		Category:        "XHTML & HTML5",
		DefaultSeverity: "warning",
		Title:           "Missing xml:lang / lang on <html>",
		Description:     "Screen readers (NVDA/JAWS) and hyphenation engines need xml:lang and lang attributes on the root <html> element.",
		Hint:            "Add xml:lang=\"en\" lang=\"en\" (matching your book language) to <html>.",
	},
	{
		ID:              "PRE-XHTML-006",
		EpubcheckEquiv:  "HTM-014a",
		Category:        "XHTML & HTML5",
		DefaultSeverity: "warning",
		Title:           "Obsolete presentational HTML attributes",
		Description:     "Flags align=, valign=, bgcolor=, border=, cellpadding=, and cellspacing= attributes deprecated in XHTML5.",
		Hint:            "Move layout/alignment attributes into your external CSS stylesheet.",
	},

	// --- Links & Assets ---
	{
		ID:              "PRE-LINK-001",
		EpubcheckEquiv:  "RSC-007",
		Category:        "Links & Assets",
		DefaultSeverity: "error",
		Title:           "Broken local href / src / stylesheet reference (with case check)",
		Description:     "Checks that every local image, stylesheet, and chapter link resolves to an existing file with exact case-sensitive spelling.",
		Hint:            "Fix the relative path or match exact filename capitalisation (ZIP/EPUB paths are case-sensitive even on Windows).",
	},
	{
		ID:              "PRE-LINK-002",
		EpubcheckEquiv:  "RSC-012",
		Category:        "Links & Assets",
		DefaultSeverity: "error",
		Title:           "Broken internal #fragment anchor link",
		Description:     "Verifies that #id references in the same file or another chapter point to a real id attribute.",
		Hint:            "Add the missing id=\"...\" target or update the #fragment identifier.",
	},
	{
		ID:              "PRE-LINK-003",
		EpubcheckEquiv:  "RSC-006",
		Category:        "Links & Assets",
		DefaultSeverity: "warning",
		Title:           "Remote image/CSS resource or insecure http:// link",
		Description:     "Remote images/stylesheets violate self-contained EPUB packaging (RSC-006); external links should prefer https://.",
		Hint:            "Bundle images and stylesheets inside OEBPS/ and upgrade external links to https://.",
	},
	{
		ID:              "PRE-LINK-004",
		EpubcheckEquiv:  "ARCH-001",
		Category:        "Links & Assets",
		DefaultSeverity: "info",
		Title:           "Link rot risk: external URL lacks archive.org / archive.today backup",
		Description:     "Flags external http(s):// citations that are not archived via web.archive.org, archive.today (or its approved mirrors archive.is, archive.ph, archive.fo, archive.li, archive.md, archive.vn), perma.cc, or doi.org, and have no companion archive link nearby.",
		Hint:            "Preserve citations against link rot at https://web.archive.org/save/ or https://archive.today/ and include the archival URL beside or in place of the live link.",
	},

	// --- CSS & Fonts ---
	{
		ID:              "PRE-CSS-001",
		EpubcheckEquiv:  "CSS-008",
		Category:        "CSS & Fonts",
		DefaultSeverity: "error",
		Title:           "CSS brace balance & missing local url(...) assets",
		Description:     "Checks for unbalanced '{' / '}' braces and broken local url(...) font or image paths inside stylesheets.",
		Hint:            "Balance CSS blocks and verify @font-face / background url(...) relative paths and exact capitalisation.",
	},
	{
		ID:              "PRE-CSS-002",
		EpubcheckEquiv:  "CSS-001",
		Category:        "CSS & Fonts",
		DefaultSeverity: "warning",
		Title:           "EPUB-unsafe CSS properties (position: fixed, direction, remote @import)",
		Description:     "Flags CSS rules that trigger EPUBCheck warnings or break reflowable e-readers (position: fixed, direction/unicode-bidi, external @import).",
		Hint:            "Avoid position: fixed in reflowable EPUBs, use HTML dir= instead of CSS direction, and keep stylesheets local.",
	},

	// --- Metadata & OPF ---
	{
		ID:              "PRE-META-001",
		EpubcheckEquiv:  "OPF-074",
		Category:        "Metadata & OPF",
		DefaultSeverity: "error",
		Title:           "Required metadata.json fields & BCP-47 language tag",
		Description:     "Ensures Title, valid BCP-47 Language code (e.g. en, en-GB, eo), and Container Folder are present before building.",
		Hint:            "Open the Metadata sidebar or metadata.json and fill in Title and a valid BCP-47 language code.",
	},
	{
		ID:              "PRE-META-002",
		EpubcheckEquiv:  "OPF-053",
		Category:        "Metadata & OPF",
		DefaultSeverity: "warning",
		Title:           "Recommended publication metadata (Author, Publisher, Description, Cover)",
		Description:     "Warns when Author, Publisher, Description, or Cover Image is left empty in metadata.json.",
		Hint:            "Fill in Author, Publisher, Description, and Cover Image in the Metadata sidebar for store readiness.",
	},
	{
		ID:              "PRE-META-003",
		EpubcheckEquiv:  "OPF-052",
		Category:        "Metadata & OPF",
		DefaultSeverity: "error",
		Title:           "Valid Library of Congress MARC Relator code (opf:role / marc:relators)",
		Description:     "Validates creator1Role, creator2Role, and contributor1Role against the official 302-code Library of Congress MARC Code List for Relators mandated by EPUB 2.0.1 and EPUB 3+.",
		Hint:            "Use an official 3-letter MARC Relator code such as aut (author), edt (editor), trl (translator), ill (illustrator), bkd (book designer), cov (cover designer), or cwt (commentator).",
	},

	// --- Accessibility (A11y) ---
	{
		ID:              "PRE-A11Y-001",
		EpubcheckEquiv:  "ACC-001",
		Category:        "Accessibility",
		DefaultSeverity: "warning",
		Title:           "Images missing alt attribute",
		Description:     "Every <img> must include an alt attribute (descriptive text, or alt=\"\" for purely decorative images) for WCAG / EAA / NVDA.",
		Hint:            "Add alt=\"Description of image\" (or alt=\"\" if purely decorative) on every <img> tag.",
	},
	{
		ID:              "PRE-A11Y-002",
		EpubcheckEquiv:  "ACC-002",
		Category:        "Accessibility",
		DefaultSeverity: "warning",
		Title:           "Skipped heading levels or empty headings",
		Description:     "Flags empty heading tags (<h2></h2>) and skipped heading hierarchy (e.g. <h1> directly to <h3>) that confuse screen readers.",
		Hint:            "Keep heading levels sequential (h1 → h2 → h3) and remove empty heading tags.",
	},

	// --- Packaging & Filenames ---
	{
		ID:              "PRE-EPUB-001",
		EpubcheckEquiv:  "RSC-001",
		Category:        "Packaging & Filenames",
		DefaultSeverity: "error",
		Title:           "Missing declared cover image or zero XHTML chapters",
		Description:     "Ensures the cover image set in metadata.json exists on disk and that the book contains at least one XHTML chapter.",
		Hint:            "Check the Cover Image path in metadata.json and ensure at least one .xhtml file exists in OEBPS/.",
	},
	{
		ID:              "PRE-EPUB-002",
		EpubcheckEquiv:  "PKG-009",
		Category:        "Packaging & Filenames",
		DefaultSeverity: "warning",
		Title:           "Non-ASCII or space characters in EPUB filenames",
		Description:     "Filenames containing spaces, '#', '?', or non-ASCII characters trigger PKG-009 warnings and fail on older e-readers.",
		Hint:            "Rename files to lowercase ASCII letters, digits, hyphens, or underscores (e.g. chapter-01.xhtml).",
	},
	{
		ID:              "PRE-IMG-001",
		EpubcheckEquiv:  "MED-001",
		Category:        "Packaging & Filenames",
		DefaultSeverity: "warning",
		Title:           "Non-core image format or oversized image (> 4 MB)",
		Description:     "Flags non-core image types (.bmp, .tif, .tiff, .ico, or .webp in EPUB 2) and huge images (> 4 MB) that retailers reject.",
		Hint:            "Convert images to PNG, JPEG, GIF, or SVG and optimize images above 4 MB using the Image Previewer Quick Edit.",
	},

	// --- Info / Best-Practice Notices ---
	{
		ID:              "PRE-INFO-001",
		EpubcheckEquiv:  "HTM-052",
		Category:        "Publishing Polish",
		DefaultSeverity: "info",
		Title:           "Empty spacer paragraphs (<p></p> / <p>&#160;</p>)",
		Description:     "Highlights blank spacer paragraphs used for vertical spacing instead of CSS margins.",
		Hint:            "Use a CSS class (e.g. margin-top: 1.5em) rather than empty <p> tags for consistent pagination.",
	},
	{
		ID:              "PRE-INFO-002",
		EpubcheckEquiv:  "CSS-017",
		Category:        "Publishing Polish",
		DefaultSeverity: "info",
		Title:           "Heavy inline style=\"...\" usage",
		Description:     "Notices XHTML chapters with 5+ inline style attributes that are harder to maintain across themes and night mode.",
		Hint:            "Move repeated inline styles into named CSS classes in your book stylesheet.",
	},
	{
		ID:              "PRE-INFO-003",
		EpubcheckEquiv:  "ACC-003",
		Category:        "Accessibility",
		DefaultSeverity: "info",
		Title:           "Missing epub:type or ARIA landmark semantics",
		Description:     "Suggests adding epub:type=\"chapter\" (or frontmatter/bodymatter) and ARIA role landmarks for richer EPUB 3 navigation.",
		Hint:            "Add epub:type=\"bodymatter chapter\" role=\"doc-chapter\" to <section> or <body>.",
	},
	{
		ID:              "PRE-INFO-004",
		EpubcheckEquiv:  "PKG-010",
		Category:        "Packaging & Filenames",
		DefaultSeverity: "info",
		Title:           "Unreferenced asset files in OEBPS",
		Description:     "Lists images, fonts, or stylesheets present in OEBPS/ that are not referenced by any XHTML or CSS file.",
		Hint:            "Remove unused assets to shrink your EPUB size or link them where intended.",
	},
	{
		ID:              "PRE-INFO-005",
		EpubcheckEquiv:  "OPF-085",
		Category:        "Metadata & OPF",
		DefaultSeverity: "info",
		Title:           "Optional cataloguing metadata (ISBN / Dewey Decimal / Subjects)",
		Description:     "Friendly reminder when ISBN, Dewey Decimal (DDC), or Subject tags have not yet been assigned.",
		Hint:            "Add ISBN, Dewey Decimal (e.g. 823.92), and Subjects in the Metadata sidebar before distribution.",
	},
	{
		ID:              "PRE-INFO-006",
		EpubcheckEquiv:  "HTM-045",
		Category:        "XHTML & HTML5",
		DefaultSeverity: "info",
		Title:           "Missing XML declaration or <!DOCTYPE html>",
		Description:     "Suggests starting EPUB 3 XHTML documents with <?xml version=\"1.0\" encoding=\"utf-8\"?> and <!DOCTYPE html>.",
		Hint:            "Include <?xml version=\"1.0\" encoding=\"utf-8\"?> and <!DOCTYPE html> at the top of each chapter.",
	},
}

// DefaultPreflightRules returns a copy of the separate Pre-Flight Rulelist with
// user configuration (disabled rules and severity overrides) applied.
func DefaultPreflightRules(cfg PreflightRuleConfig) []PreflightRule {
	disabled := make(map[string]bool, len(cfg.DisabledRules))
	for _, id := range cfg.DisabledRules {
		disabled[strings.TrimSpace(id)] = true
	}
	out := make([]PreflightRule, len(defaultPreflightRules))
	for i, r := range defaultPreflightRules {
		r.Enabled = !disabled[r.ID]
		r.Severity = r.DefaultSeverity
		if ov, ok := cfg.SeverityOverrides[r.ID]; ok {
			switch strings.ToLower(strings.TrimSpace(ov)) {
			case "error", "warning", "info":
				r.Severity = strings.ToLower(strings.TrimSpace(ov))
			}
		}
		out[i] = r
	}
	return out
}

// RuleByID looks up a rule in the separate Pre-Flight Rulelist.
func RuleByID(id string) (PreflightRule, bool) {
	for _, r := range defaultPreflightRules {
		if r.ID == id {
			r.Enabled = true
			r.Severity = r.DefaultSeverity
			return r, true
		}
	}
	return PreflightRule{}, false
}

// EffectiveRule resolves whether a rule is active and its effective severity under cfg.
func EffectiveRule(id string, cfg PreflightRuleConfig) (PreflightRule, bool) {
	r, ok := RuleByID(id)
	if !ok {
		return PreflightRule{}, false
	}
	for _, d := range cfg.DisabledRules {
		if strings.TrimSpace(d) == id {
			r.Enabled = false
			return r, false
		}
	}
	if ov, ok := cfg.SeverityOverrides[id]; ok {
		switch strings.ToLower(strings.TrimSpace(ov)) {
		case "error", "warning", "info":
			r.Severity = strings.ToLower(strings.TrimSpace(ov))
		}
	}
	return r, true
}

// MergeProjectRuleConfig loads an optional per-project preflight-rules.json file
// and merges its disabled rules and severity overrides on top of baseCfg.
func MergeProjectRuleConfig(projectDir string, baseCfg PreflightRuleConfig) PreflightRuleConfig {
	merged := PreflightRuleConfig{
		DisabledRules:     append([]string{}, baseCfg.DisabledRules...),
		SeverityOverrides: make(map[string]string, len(baseCfg.SeverityOverrides)),
	}
	for k, v := range baseCfg.SeverityOverrides {
		merged.SeverityOverrides[k] = v
	}
	if projectDir == "" {
		return merged
	}
	raw, err := os.ReadFile(filepath.Join(projectDir, ProjectRulelistFilename))
	if err != nil {
		return merged
	}
	var proj PreflightRuleConfig
	if err := json.Unmarshal(raw, &proj); err != nil {
		return merged
	}
	seen := make(map[string]bool, len(merged.DisabledRules))
	for _, id := range merged.DisabledRules {
		seen[id] = true
	}
	for _, id := range proj.DisabledRules {
		if !seen[id] {
			merged.DisabledRules = append(merged.DisabledRules, id)
			seen[id] = true
		}
	}
	for k, v := range proj.SeverityOverrides {
		merged.SeverityOverrides[k] = v
	}
	return merged
}
