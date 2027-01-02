package epub

import (
	"encoding/json"
	"fmt"
	"os"
	"path/filepath"
	"strconv"
	"strings"
)

// FlexBool unmarshals JSON booleans as well as "true"/"false"/"yes"/"no"/"1"/"0" strings
// used across legacy ebookbuild metadata.json files.
type FlexBool bool

func (b *FlexBool) UnmarshalJSON(data []byte) error {
	s := strings.TrimSpace(string(data))
	if s == "" || s == "null" {
		*b = false
		return nil
	}
	if s == "true" {
		*b = true
		return nil
	}
	if s == "false" {
		*b = false
		return nil
	}
	var str string
	if err := json.Unmarshal(data, &str); err == nil {
		switch strings.ToLower(strings.TrimSpace(str)) {
		case "true", "1", "yes", "on":
			*b = true
		default:
			*b = false
		}
		return nil
	}
	var num float64
	if err := json.Unmarshal(data, &num); err == nil {
		*b = num != 0
		return nil
	}
	return fmt.Errorf("invalid FlexBool: %s", s)
}

func (b FlexBool) MarshalJSON() ([]byte, error) {
	if b {
		return []byte("true"), nil
	}
	return []byte("false"), nil
}

// FlexString unmarshals either JSON string or number (e.g. epubVersion: 3.3 or "2.0.1").
type FlexString string

func (fs *FlexString) UnmarshalJSON(data []byte) error {
	s := strings.TrimSpace(string(data))
	if s == "" || s == "null" {
		*fs = ""
		return nil
	}
	var str string
	if err := json.Unmarshal(data, &str); err == nil {
		*fs = FlexString(str)
		return nil
	}
	*fs = FlexString(s)
	return nil
}

func (fs FlexString) MarshalJSON() ([]byte, error) {
	return json.Marshal(string(fs))
}

// Layout represents the EPUB layout block (Reflowable or Fixed with optional width/height).
type Layout struct {
	Type   string `json:"type,omitempty"`
	Width  int    `json:"width,omitempty"`
	Height int    `json:"height,omitempty"`
}

// Collection represents EPUB 3 belongs-to-collection metadata.
type Collection struct {
	EnableCollection  FlexBool   `json:"enableCollection"`
	Name              string     `json:"name,omitempty"`
	AlternativeScript string     `json:"alternativeScript,omitempty"`
	FileAs            string     `json:"fileAs,omitempty"`
	Type              string     `json:"type,omitempty"`
	Position          FlexString `json:"position,omitempty"`
}

// Page represents a chapter/section entry in the spine & TOC hierarchy.
type Page struct {
	PageName    string `json:"pageName"`
	FileName    string `json:"fileName"`
	Type        string `json:"type,omitempty"`
	Subheadings []Page `json:"subheadings,omitempty"`
}

// PrintSpec stores physical print dimensions & form factor (from WISHLIST.md).
type PrintSpec struct {
	FormFactor   string  `json:"formFactor,omitempty"`   // hardback, paperback, spiralbound, chapbook
	TrimWidthIn  float64 `json:"trimWidthIn,omitempty"`  // default 5.0
	TrimHeightIn float64 `json:"trimHeightIn,omitempty"` // default 8.0
}

// Metadata models ebookbuild's metadata.json (compatible with v1.0, v1.5.0, legacy Motley Press repos, and Studio extensions).
type Metadata struct {
	// Folders
	RootFolder      string `json:"rootFolder,omitempty"`
	ContainerFolder string `json:"containerFolder"`
	CSSFolder       string `json:"cssFolder,omitempty"`
	ImagesFolder    string `json:"imagesFolder,omitempty"`
	FontsFolder     string `json:"fontsFolder,omitempty"`
	PlaybackFolder  string `json:"playbackFolder,omitempty"`

	// Runtime-resolved relative paths (computed on LoadMetadata for Studio UI; stripped before SaveMetadata)
	ResolvedMetadataPath  string `json:"resolvedMetadataPath,omitempty"`
	ResolvedContentPrefix string `json:"resolvedContentPrefix,omitempty"`

	// Technical
	EpubCover        string     `json:"epubCover,omitempty"`
	MobiCover        string     `json:"mobiCover,omitempty"`
	FileName         string     `json:"fileName"`
	EpubVersion      FlexString `json:"epubVersion,omitempty"`
	TextPresentation string     `json:"textPresentation,omitempty"`
	Layout           *Layout    `json:"layout,omitempty"`
	EnableNcx        FlexBool   `json:"enableNcx"`
	NavDocFile       string     `json:"navDocFile,omitempty"`
	TocTitle         string     `json:"tocTitle,omitempty"`
	LastModified     FlexBool   `json:"lastModified"`
	OpfName          string     `json:"opfName,omitempty"`
	CompressionLevel int        `json:"compressionLevel,omitempty"`

	// Minification & Optimization
	CopyrightNotice       string   `json:"copyrightNotice,omitempty"`
	InsertXHTMLCopyright  FlexBool `json:"insertXHTMLCopyright"`
	MinifyXHTMLWhitespace FlexBool `json:"minifyXHTMLWhitespace"`
	RemoveXHTMLComments   FlexBool `json:"removeXHTMLComments"`
	InjectCSSCopyright    FlexBool `json:"injectCSSCopyright"`
	MinifyCSSWhitespace   FlexBool `json:"minifyCSSWhitespace"`
	RemoveCSSComments     FlexBool `json:"removeCSSComments"`
	StripUnusedCSSClasses FlexBool `json:"stripUnusedCSSClasses"`
	InsertJSCopyright     FlexBool `json:"insertJSCopyright"`
	MinifyJSWhitespace    FlexBool `json:"minifyJSWhitespace"`
	RemoveJSComments      FlexBool `json:"removeJSComments"`

	// Fingerprinting / ARC Checksums
	EnableChecksums FlexBool `json:"enableChecksums"`
	MD5             FlexBool `json:"md5"`
	SHA256          FlexBool `json:"sha256"`
	SHA512          FlexBool `json:"sha512"`

	// Dublin Core / Book Metadata
	Title            string      `json:"title"`
	TitleShort       string      `json:"titleShort,omitempty"`
	Creator          string      `json:"creator,omitempty"`
	Creator1         string      `json:"creator1,omitempty"`
	Creator1Role     string      `json:"creator1Role,omitempty"`
	Creator2         string      `json:"creator2,omitempty"`
	Creator2Role     string      `json:"creator2Role,omitempty"`
	Contributor1     string      `json:"contributor1,omitempty"`
	Contributor1Role string      `json:"contributor1Role,omitempty"`
	Subject          string      `json:"subject,omitempty"`
	DeweyDecimal     string      `json:"deweyDecimal,omitempty"`
	Publisher        string      `json:"publisher,omitempty"`
	ISBN             string      `json:"ISBN,omitempty"`
	ASIN             string      `json:"ASIN,omitempty"`
	Language         string      `json:"language,omitempty"`
	Rights           string      `json:"rights,omitempty"`
	Date             string      `json:"date,omitempty"`
	Collection       *Collection `json:"collection,omitempty"`
	SourceUrn        string      `json:"sourceUrn,omitempty"`
	SourceISBN       string      `json:"sourceISBN,omitempty"`
	Description      string      `json:"description,omitempty"`

	// Print & Rights (Studio extensions)
	Print          *PrintSpec `json:"print,omitempty"`
	CopyrightNotes string     `json:"copyrightNotes,omitempty"`

	// Guide / Landmarks
	EnableGuide      FlexBool `json:"enableGuide"`
	StartReadingFile string   `json:"startReadingfile,omitempty"`
	StartReadingPage string   `json:"startReadingpage,omitempty"`
	TocFile          string   `json:"tocFile,omitempty"`
	TocPage          string   `json:"tocPage,omitempty"`
	FrontCoverFile   string   `json:"frontCoverfile,omitempty"`
	FrontCoverPage   string   `json:"frontCoverpage,omitempty"`

	// Spine / TOC pages
	Pages []Page `json:"pages"`
}

// Defaults fills sensible defaults for omitted fields.
func (m *Metadata) ApplyDefaults() {
	if m.ContainerFolder == "" {
		m.ContainerFolder = "OEBPS"
	}
	if m.CSSFolder == "" {
		m.CSSFolder = "styles"
	}
	if m.ImagesFolder == "" {
		m.ImagesFolder = "images"
	}
	if m.FontsFolder == "" {
		m.FontsFolder = "fonts"
	}
	if m.OpfName == "" {
		m.OpfName = "content.opf"
	}
	if m.NavDocFile == "" {
		m.NavDocFile = "nav.xhtml"
	}
	if m.TocTitle == "" {
		m.TocTitle = "Table of Contents"
	}
	if m.EpubVersion == "" {
		m.EpubVersion = "3.3"
	}
	if m.CompressionLevel <= 0 || m.CompressionLevel > 9 {
		m.CompressionLevel = 9
	}
	if m.Language == "" {
		m.Language = "en"
	}
	if m.TitleShort == "" {
		m.TitleShort = m.Title
	}
	if m.FileName == "" {
		m.FileName = "book"
	}
	if m.Print == nil {
		m.Print = &PrintSpec{
			FormFactor:   "paperback",
			TrimWidthIn:  5.0,
			TrimHeightIn: 8.0,
		}
	}
	if m.Print.FormFactor == "" {
		m.Print.FormFactor = "paperback"
	}
	if m.Print.TrimWidthIn <= 0 {
		m.Print.TrimWidthIn = 5.0
	}
	if m.Print.TrimHeightIn <= 0 {
		m.Print.TrimHeightIn = 8.0
	}
}

// IsEPUB2 returns true when epubVersion parses as < 3.0.
func (m *Metadata) IsEPUB2() bool {
	s := strings.TrimSpace(string(m.EpubVersion))
	if s == "" {
		return false
	}
	if strings.HasPrefix(s, "2") {
		return true
	}
	if f, err := strconv.ParseFloat(s, 64); err == nil {
		return f < 3.0
	}
	return false
}

// PrimaryAuthor returns creator1 or creator.
func (m *Metadata) PrimaryAuthor() string {
	if strings.TrimSpace(m.Creator1) != "" {
		return strings.TrimSpace(m.Creator1)
	}
	return strings.TrimSpace(m.Creator)
}

// ResolveMetadataPath returns the existing metadata.json / Metadata.json path inside projectDir.
// Checks root first, then auto-detects inside common subdirectories (e.g. e-book/, ebook/, book/)
// or any immediate child folder (skipping .git/node_modules/build), defaulting to root metadata.json.
func ResolveMetadataPath(projectDir string) string {
	names := []string{"metadata.json", "Metadata.json", "METADATA.JSON"}
	for _, name := range names {
		p := filepath.Join(projectDir, name)
		if info, err := os.Stat(p); err == nil && !info.IsDir() {
			return p
		}
	}
	// Check well-known book subfolders only (never grab an unrelated sibling book's metadata.json!)
	for _, sub := range []string{"e-book", "ebook", "book", "epub", "src", "OEBPS"} {
		for _, name := range names {
			p := filepath.Join(projectDir, sub, name)
			if info, err := os.Stat(p); err == nil && !info.IsDir() {
				return p
			}
		}
	}
	return filepath.Join(projectDir, "metadata.json")
}

// ResolveContainerDir returns the actual on-disk container directory (e.g. OEBPS or e-book/OEBPS)
// taking both metadata.json's directory and RootFolder into account.
func (m *Metadata) ResolveContainerDir(projectDir string) string {
	metaPath := ResolveMetadataPath(projectDir)
	metaDir := filepath.Dir(metaPath)
	cf := strings.TrimSpace(m.ContainerFolder)
	if cf == "" {
		cf = "OEBPS"
	}
	rf := strings.TrimSpace(m.RootFolder)

	candidates := []string{}
	if rf != "" && rf != "." {
		candidates = append(candidates,
			filepath.Join(metaDir, rf, cf),
			filepath.Join(projectDir, rf, cf),
		)
	}
	candidates = append(candidates,
		filepath.Join(metaDir, cf),
		filepath.Join(projectDir, cf),
	)
	if rf != "" && rf != "." {
		candidates = append(candidates, filepath.Join(metaDir, rf), filepath.Join(projectDir, rf))
	}
	for _, c := range candidates {
		if st, err := os.Stat(c); err == nil && st.IsDir() {
			return c
		}
	}
	// Default fallback
	if rf != "" && rf != "." && filepath.Base(metaDir) != rf {
		return filepath.Join(metaDir, rf, cf)
	}
	return filepath.Join(metaDir, cf)
}

// formatJSONParseError turns a Go *json.SyntaxError into an actionable Line/Col error message
// with missing-comma hints (e.g. between key/value pairs or between '}' and '{' in arrays).
func formatJSONParseError(fileName string, raw []byte, err error) error {
	if err == nil {
		return nil
	}
	if se, ok := err.(*json.SyntaxError); ok {
		off := int(se.Offset)
		if off < 0 {
			off = 0
		}
		if off > len(raw) {
			off = len(raw)
		}
		line, col := 1, 1
		for i := 0; i < off; i++ {
			if raw[i] == '\n' {
				line++
				col = 1
			} else {
				col++
			}
		}
		hint := ""
		msg := se.Error()
		switch {
		case strings.Contains(msg, "after object key:value pair"):
			hint = " — missing comma ',' at end of previous line?"
		case strings.Contains(msg, "after array element"):
			hint = " — missing comma ',' between '}' and '{' or array elements?"
		case strings.Contains(msg, "looking for beginning of object key string"):
			hint = " — trailing comma ',' before '}'?"
		case strings.Contains(msg, "looking for beginning of value"):
			hint = " — trailing comma ',' before ']' or missing value?"
		}
		return fmt.Errorf("parse %s (Line %d, Col %d): %s%s", fileName, line, col, msg, hint)
	}
	return fmt.Errorf("parse %s: %w", fileName, err)
}

// LoadMetadata reads and parses metadata.json (or Metadata.json) inside projectDir,
// supporting both canonical Studio keys and legacy Motley Press / ebookbuild keys.
func LoadMetadata(projectDir string) (*Metadata, error) {
	p := ResolveMetadataPath(projectDir)
	raw, err := os.ReadFile(p)
	if err != nil {
		return nil, fmt.Errorf("read %s: %w", filepath.Base(p), err)
	}
	var m Metadata
	// Default LastModified and checksums true unless specified false
	m.LastModified = true
	m.MD5 = true
	m.SHA256 = true
	m.SHA512 = true
	if err := json.Unmarshal(raw, &m); err != nil {
		return nil, formatJSONParseError(filepath.Base(p), raw, err)
	}
	// Map legacy/alternate keys from real-world Motley Press metadata.json files
	var rawMap map[string]json.RawMessage
	if json.Unmarshal(raw, &rawMap) == nil {
		unmarshalFlexBool := func(keys ...string) (bool, bool) {
			for _, k := range keys {
				if v, ok := rawMap[k]; ok {
					var fb FlexBool
					if json.Unmarshal(v, &fb) == nil {
						return bool(fb), true
					}
				}
			}
			return false, false
		}
		if m.CopyrightNotice == "" {
			if v, ok := rawMap["copyrightNotice:"]; ok {
				var s string
				if json.Unmarshal(v, &s) == nil && s != "" {
					m.CopyrightNotice = s
				}
			}
		}
		if v, ok := unmarshalFlexBool("minifyXHTMLcopyright"); ok && !bool(m.InsertXHTMLCopyright) {
			m.InsertXHTMLCopyright = FlexBool(v)
		}
		if v, ok := unmarshalFlexBool("minifyXHTMLwhitespace"); ok && !bool(m.MinifyXHTMLWhitespace) {
			m.MinifyXHTMLWhitespace = FlexBool(v)
		}
		if v, ok := unmarshalFlexBool("minifyXHTMLcomments"); ok && !bool(m.RemoveXHTMLComments) {
			m.RemoveXHTMLComments = FlexBool(v)
		}
		if v, ok := unmarshalFlexBool("minifyCSScopyright"); ok && !bool(m.InjectCSSCopyright) {
			m.InjectCSSCopyright = FlexBool(v)
		}
		if v, ok := unmarshalFlexBool("minifyCSSwhitespace"); ok && !bool(m.MinifyCSSWhitespace) {
			m.MinifyCSSWhitespace = FlexBool(v)
		}
		if v, ok := unmarshalFlexBool("minifyCSSclasses"); ok && !bool(m.StripUnusedCSSClasses) {
			m.StripUnusedCSSClasses = FlexBool(v)
		}
		if v, ok := unmarshalFlexBool("minifyCSScomments"); ok && !bool(m.RemoveCSSComments) {
			m.RemoveCSSComments = FlexBool(v)
		}
	}
	m.ApplyDefaults()
	if relMeta, rerr := filepath.Rel(projectDir, p); rerr == nil {
		m.ResolvedMetadataPath = filepath.ToSlash(relMeta)
	}
	cDir := m.ResolveContainerDir(projectDir)
	if relCont, rerr := filepath.Rel(projectDir, cDir); rerr == nil {
		relCont = filepath.ToSlash(relCont)
		if relCont == "." {
			relCont = ""
		}
		m.ResolvedContentPrefix = relCont
	}
	return &m, nil
}

// SaveMetadata writes metadata.json (preserving Metadata.json casing and subfolder location if present).
func SaveMetadata(projectDir string, m *Metadata) error {
	m.ApplyDefaults()
	copyM := *m
	copyM.ResolvedMetadataPath = ""
	copyM.ResolvedContentPrefix = ""
	raw, err := json.MarshalIndent(&copyM, "", "    ")
	if err != nil {
		return fmt.Errorf("marshal metadata.json: %w", err)
	}
	raw = append(raw, '\n')
	return os.WriteFile(ResolveMetadataPath(projectDir), raw, 0o644)
}

// StandardReferenceMetadataJSON returns the canonical annotated metadata.json reference template
// modeled on Motley Press / ebookbuild's production standard.
func StandardReferenceMetadataJSON() string {
	return `{
    "comment0": "metadata.json — Standard Ebookbuild Studio manifest for content.opf, toc.ncx, nav.xhtml, and ONIX 3 exports.",

    "comment1": "Folder metadata — Technical folders inside your book project.",
    "rootFolder": "e-book",
    "containerFolder": "OEBPS",
    "cssFolder": "styles",
    "imagesFolder": "images",
    "fontsFolder": "fonts",
    "playbackFolder": "media",

    "comment2": "Technical metadata — EPUB 3.3 recommended over legacy 2.0.1. Reflowable or Fixed (add width/height for Fixed). Enable NCX for EPUB 2 backward compatibility.",
    "epubCover": "cover.png",
    "fileName": "MyBookTitle",
    "epubVersion": 3.3,
    "layout": { "type": "Reflowable" },
    "enableNcx": true,
    "navDocFile": "nav.xhtml",
    "tocTitle": "Contents",
    "lastModified": true,
    "opfName": "content.opf",
    "compressionLevel": 9,

    "comment3": "Minification — Optional whitespace/comment stripping & copyright injection (off by default).",
    "copyrightNotice": "Copyright (C) 2026 Motley Press. All Rights Reserved.",
    "insertXHTMLCopyright": false,
    "minifyXHTMLWhitespace": false,
    "removeXHTMLComments": false,
    "injectCSSCopyright": false,
    "minifyCSSWhitespace": false,
    "stripUnusedCSSClasses": false,
    "removeCSSComments": false,

    "comment4": "Fingerprinting — Generates MD5, SHA-256 and SHA-512 checksums in checksums.txt.",
    "enableChecksums": true,

    "comment5": "Book metadata — BCP-47/ISO 639-1 language (en-GB, pt-PT, pt-BR, eo), MARC relators (aut, edt, trl, ill), ISO 8601 date.",
    "title": "Book Title",
    "titleShort": "Short Title",
    "creator1": "Author Name",
    "creator1Role": "aut",
    "contributor1": "Editor Name",
    "contributor1Role": "edt",
    "subject": "fiction",
    "publisher": "Motley Press",
    "ISBN": "-",
    "ASIN": "-",
    "language": "en-GB",
    "rights": "All rights reserved",
    "date": "2026-01-01T00:00:00Z",
    "collection": {
        "enableCollection": false,
        "name": "",
        "alternativeScript": "",
        "fileAs": "",
        "type": "set",
        "position": "1"
    },
    "sourceUrn": "ISBN",
    "sourceISBN": "",
    "description": "Catalog blurb supporting basic HTML such as <i>italics</i> and <br/><br/>.",

    "comment6": "Kindle <guide> & EPUB 3 Landmarks — Start reading location, TOC, and front cover.",
    "enableGuide": true,
    "startReadingfile": "chapter1.xhtml",
    "startReadingpage": "Chapter 1",
    "tocFile": "toc.xhtml",
    "tocPage": "Contents",
    "frontCoverfile": "frontcover.xhtml",
    "frontCoverpage": "Front Cover",

    "comment7": "Page order & recursive TOC hierarchy — Drives <spine>, toc.ncx, and nav.xhtml (supports nested subheadings & #fragment anchors).",
    "pages": [
        { "type": "cover", "pageName": "Front Cover", "fileName": "frontcover.xhtml" },
        { "pageName": "Title", "fileName": "title.xhtml" },
        { "pageName": "Contents", "fileName": "toc.xhtml" },
        {
            "pageName": "Chapter 1",
            "fileName": "chapter1.xhtml",
            "subheadings": [
                { "pageName": "Section I", "fileName": "chapter1.xhtml#section-one", "subheadings": [] }
            ]
        }
    ]
}
`
}

// InitMetadataFromProject inspects an existing project directory and generates a clean,
// native metadata.json discovering its container folder, assets, cover image, and XHTML chapters.
func InitMetadataFromProject(projectDir string) (*Metadata, error) {
	if existing, err := LoadMetadata(projectDir); err == nil {
		return existing, nil
	}
	baseName := filepath.Base(projectDir)
	if baseName == "" || baseName == "." || baseName == string(filepath.Separator) {
		baseName = "Untitled Book"
	}
	container := "OEBPS"
	for _, cand := range []string{"OEBPS", "EPUB", "OPS", "Text", "content"} {
		if st, err := os.Stat(filepath.Join(projectDir, cand)); err == nil && st.IsDir() {
			container = cand
			break
		}
	}
	if _, err := os.Stat(filepath.Join(projectDir, container)); err != nil {
		container = "."
	}

	m := &Metadata{
		ContainerFolder:  container,
		CSSFolder:        "styles",
		ImagesFolder:     "images",
		FontsFolder:      "fonts",
		FileName:         strings.ReplaceAll(baseName, " ", ""),
		EpubVersion:      "3.3",
		TextPresentation: "Reflowable",
		EnableNcx:        true,
		LastModified:     true,
		EnableChecksums:  true,
		MD5:              true,
		SHA256:           true,
		SHA512:           true,
		EnableGuide:      true,
		Title:            baseName,
		TitleShort:       baseName,
		Language:         "en",
		Rights:           "All rights reserved",
		Print: &PrintSpec{
			FormFactor:   "paperback",
			TrimWidthIn:  5.0,
			TrimHeightIn: 8.0,
		},
	}

	// Discover cover & chapters inside container
	scanRoot := projectDir
	if container != "." {
		scanRoot = filepath.Join(projectDir, container)
	}
	for _, imgDir := range []string{filepath.Join(scanRoot, "images"), filepath.Join(scanRoot, "Images"), scanRoot} {
		entries, err := os.ReadDir(imgDir)
		if err != nil {
			continue
		}
		for _, e := range entries {
			if e.IsDir() {
				continue
			}
			low := strings.ToLower(e.Name())
			if strings.Contains(low, "cover") && (strings.HasSuffix(low, ".png") || strings.HasSuffix(low, ".jpg") || strings.HasSuffix(low, ".jpeg") || strings.HasSuffix(low, ".webp")) {
				m.EpubCover = e.Name()
				m.MobiCover = e.Name()
				break
			}
		}
		if m.EpubCover != "" {
			break
		}
	}

	if entries, err := os.ReadDir(scanRoot); err == nil {
		for _, e := range entries {
			if e.IsDir() {
				continue
			}
			low := strings.ToLower(e.Name())
			if strings.HasSuffix(low, ".xhtml") || strings.HasSuffix(low, ".html") {
				if low == "nav.xhtml" {
					continue
				}
				label := strings.TrimSuffix(e.Name(), filepath.Ext(e.Name()))
				m.Pages = append(m.Pages, Page{PageName: label, FileName: e.Name()})
				if m.FrontCoverFile == "" && strings.Contains(low, "cover") {
					m.FrontCoverFile = e.Name()
					m.FrontCoverPage = "Front Cover"
				} else if m.TocFile == "" && strings.Contains(low, "toc") {
					m.TocFile = e.Name()
					m.TocPage = "Contents"
				} else if m.StartReadingFile == "" && !strings.Contains(low, "title") && !strings.Contains(low, "indicia") && !strings.Contains(low, "copyright") {
					m.StartReadingFile = e.Name()
					m.StartReadingPage = label
				}
			}
		}
	}
	m.ApplyDefaults()
	if err := SaveMetadata(projectDir, m); err != nil {
		return nil, err
	}
	return m, nil
}
