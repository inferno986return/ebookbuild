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

// Layout represents the EPUB layout block.
type Layout struct {
	Type string `json:"type,omitempty"`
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

// Metadata models ebookbuild's metadata.json (compatible with v1.0, v1.5.0, and Studio extensions).
type Metadata struct {
	// Folders
	ContainerFolder string `json:"containerFolder"`
	CSSFolder       string `json:"cssFolder,omitempty"`
	ImagesFolder    string `json:"imagesFolder,omitempty"`
	FontsFolder     string `json:"fontsFolder,omitempty"`
	PlaybackFolder  string `json:"playbackFolder,omitempty"`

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

// LoadMetadata reads and parses metadata.json inside projectDir.
func LoadMetadata(projectDir string) (*Metadata, error) {
	raw, err := os.ReadFile(filepath.Join(projectDir, "metadata.json"))
	if err != nil {
		return nil, fmt.Errorf("read metadata.json: %w", err)
	}
	var m Metadata
	// Default LastModified and checksums true unless specified false
	m.LastModified = true
	m.MD5 = true
	m.SHA256 = true
	m.SHA512 = true
	if err := json.Unmarshal(raw, &m); err != nil {
		return nil, fmt.Errorf("parse metadata.json: %w", err)
	}
	m.ApplyDefaults()
	return &m, nil
}

// SaveMetadata writes metadata.json formatted nicely to projectDir.
func SaveMetadata(projectDir string, m *Metadata) error {
	m.ApplyDefaults()
	raw, err := json.MarshalIndent(m, "", "    ")
	if err != nil {
		return fmt.Errorf("marshal metadata.json: %w", err)
	}
	raw = append(raw, '\n')
	return os.WriteFile(filepath.Join(projectDir, "metadata.json"), raw, 0o644)
}
