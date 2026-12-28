package epub

import (
	"archive/zip"
	"crypto/md5"
	"crypto/sha256"
	"crypto/sha512"
	"encoding/hex"
	"encoding/json"
	"encoding/xml"
	"fmt"
	"html"
	"io"
	"io/fs"
	"os"
	"path"
	"path/filepath"
	"strings"
	"time"

	"github.com/inferno986return/ebookbuild/internal/db"
)

type opfRawField struct {
	InnerXML string `xml:",innerxml"`
}

type opfLibraryDoc struct {
	Version  string `xml:"version,attr"`
	Metadata struct {
		Title       []string      `xml:"title"`
		Creator     []string      `xml:"creator"`
		Publisher   []string      `xml:"publisher"`
		Identifier  []string      `xml:"identifier"`
		Language    []string      `xml:"language"`
		Subject     []string      `xml:"subject"`
		Description []opfRawField `xml:"description"`
		Date        []string      `xml:"date"`
		Metas       []struct {
			Name     string `xml:"name,attr"`
			Content  string `xml:"content,attr"`
			Property string `xml:"property,attr"`
			Value    string `xml:",chardata"`
		} `xml:"meta"`
	} `xml:"metadata"`
	Manifest struct {
		Items []struct {
			ID         string `xml:"id,attr"`
			Href       string `xml:"href,attr"`
			MediaType  string `xml:"media-type,attr"`
			Properties string `xml:"properties,attr"`
		} `xml:"item"`
	} `xml:"manifest"`
	Spine struct {
		Items []struct {
			IDRef string `xml:"idref,attr"`
		} `xml:"itemref"`
	} `xml:"spine"`
	Guide struct {
		References []struct {
			Type  string `xml:"type,attr"`
			Title string `xml:"title,attr"`
			Href  string `xml:"href,attr"`
		} `xml:"reference"`
	} `xml:"guide"`
}

// ExtractLibraryBook inspects an .epub file on disk and returns a populated LibraryBook
// including Dublin Core metadata, cover image data URL, compile date, and MD5/SHA-256/SHA-512 checksums.
func ExtractLibraryBook(epubPath, shelf string) (db.LibraryBook, error) {
	absPath, err := filepath.Abs(epubPath)
	if err != nil {
		return db.LibraryBook{}, err
	}
	stat, err := os.Stat(absPath)
	if err != nil {
		return db.LibraryBook{}, err
	}

	rawBytes, err := os.ReadFile(absPath)
	if err != nil {
		return db.LibraryBook{}, err
	}

	md5Sum := md5.Sum(rawBytes)
	sha256Sum := sha256.Sum256(rawBytes)
	sha512Sum := sha512.Sum512(rawBytes)

	book := db.LibraryBook{
		MediaType:   "epub",
		FilePath:    absPath,
		FileName:    filepath.Base(absPath),
		Title:       strings.TrimSuffix(filepath.Base(absPath), filepath.Ext(absPath)),
		Shelf:       shelf,
		FileSize:    stat.Size(),
		CompiledAt:  stat.ModTime().UTC().Format(time.RFC3339),
		MD5:         hex.EncodeToString(md5Sum[:]),
		SHA256:      hex.EncodeToString(sha256Sum[:]),
		SHA512:      hex.EncodeToString(sha512Sum[:]),
		EpubVersion: "3.0",
		Language:    "en",
	}

	zr, err := zip.OpenReader(absPath)
	if err != nil {
		return book, fmt.Errorf("open epub zip: %w", err)
	}
	defer zr.Close()

	filesByPath := make(map[string]*zip.File, len(zr.File))
	for _, f := range zr.File {
		filesByPath[path.Clean(filepath.ToSlash(f.Name))] = f
	}

	cf, ok := filesByPath["META-INF/container.xml"]
	if !ok {
		return book, fmt.Errorf("missing META-INF/container.xml")
	}
	cData, err := readZipEntry(cf)
	if err != nil {
		return book, err
	}
	var cdoc containerDoc
	if err := xml.Unmarshal(cData, &cdoc); err != nil || len(cdoc.Rootfiles) == 0 {
		return book, fmt.Errorf("invalid container.xml")
	}

	opfPath := path.Clean(cdoc.Rootfiles[0].FullPath)
	opfFile, ok := filesByPath[opfPath]
	if !ok {
		return book, fmt.Errorf("OPF %q not found", opfPath)
	}
	opfData, err := readZipEntry(opfFile)
	if err != nil {
		return book, err
	}

	var opf opfLibraryDoc
	if err := unmarshalXMLPermissive(opfData, &opf); err != nil {
		return book, err
	}

	if v := strings.TrimSpace(opf.Version); v != "" {
		book.EpubVersion = v
	}
	if t := firstOr(opf.Metadata.Title, ""); t != "" {
		book.Title = t
	}
	book.Author = firstOr(opf.Metadata.Creator, "")
	book.Publisher = firstOr(opf.Metadata.Publisher, "")
	book.ISBN = firstOr(opf.Metadata.Identifier, "")
	book.Language = firstOr(opf.Metadata.Language, "en")
	book.Subject = joinUniqueSubjects(opf.Metadata.Subject)
	book.DeweyDecimal = extractDeweyFromOPF(opf)
	for _, desc := range opf.Metadata.Description {
		if d := decodeOPFDescription(desc.InnerXML); d != "" {
			book.Description = d
			break
		}
	}
	book.ChapterCount = len(opf.Spine.Items)

	var coverMetaID string
	for _, m := range opf.Metadata.Metas {
		if strings.EqualFold(m.Property, "dcterms:modified") && strings.TrimSpace(m.Value) != "" {
			book.CompiledAt = strings.TrimSpace(m.Value)
		}
		if strings.EqualFold(m.Name, "cover") && strings.TrimSpace(m.Content) != "" {
			coverMetaID = strings.TrimSpace(m.Content)
		}
	}

	// Resolve cover image robustly across EPUB 3, EPUB 2, ADE / InDesign / Calibre de-DRMed quirks:
	// 1. EPUB 3 properties="cover-image"
	// 2. EPUB 2 <meta name="cover" content="..."> (matching by ID OR href, image OR cover XHTML wrapper)
	// 3. EPUB 2 <guide><reference type="cover" href="..."/></guide>
	// 4. First spine XHTML item (extracts <img> / <svg><image xlink:href="..."/> even for ISBN-named covers)
	// 5. Filename heuristic (*cover* among manifest images)
	opfDir := path.Dir(opfPath)
	if opfDir == "." {
		opfDir = ""
	}
	book.CoverDataURL = extractBestEPUBCoverDataURL(filesByPath, opfDir, opf, coverMetaID)
	if book.CoverDataURL == "" {
		// Graceful fallback for DRM-protected ADE books (reads plain PNG thumbnail ADE stores in Thumbnails/<file>.png)
		// or single-book Calibre folders containing a sibling cover.jpg alongside metadata.opf.
		book.CoverDataURL = extractSiblingCoverFallback(absPath)
	}

	// Run native Go EPUB validation so warnings/errors (or clean pass) show immediately in the Library metadata column.
	diags := ValidateEPUB(absPath)
	book.ErrorsCount, book.WarningsCount, book.DiagnosticsJSON = SummarizeDiagnostics(diags)
	book.ValidatedAt = time.Now().UTC().Format(time.RFC3339)

	return book, nil
}

// SummarizeDiagnostics counts errors and warnings and serializes the diagnostics slice to JSON.
func SummarizeDiagnostics(diags []Diagnostic) (errorsCount int, warningsCount int, diagnosticsJSON string) {
	if diags == nil {
		diags = []Diagnostic{}
	}
	for _, d := range diags {
		switch d.Severity {
		case "error":
			errorsCount++
		case "warning":
			warningsCount++
		}
	}
	b, err := json.Marshal(diags)
	if err != nil {
		return errorsCount, warningsCount, "[]"
	}
	return errorsCount, warningsCount, string(b)
}

// ScanFolderForEPUBs recursively finds all .epub files under dir.
func ScanFolderForEPUBs(dir string) ([]string, error) {
	out := make([]string, 0)
	err := filepath.WalkDir(dir, func(p string, d fs.DirEntry, err error) error {
		if err != nil {
			return nil
		}
		if d.IsDir() {
			name := d.Name()
			if strings.HasPrefix(name, ".") || name == "node_modules" {
				return filepath.SkipDir
			}
			return nil
		}
		if strings.EqualFold(filepath.Ext(p), ".epub") {
			out = append(out, p)
		}
		return nil
	})
	return out, err
}

func readZipEntry(f *zip.File) ([]byte, error) {
	rc, err := f.Open()
	if err != nil {
		return nil, err
	}
	defer rc.Close()
	return io.ReadAll(rc)
}

func joinUniqueSubjects(subjects []string) string {
	seen := make(map[string]bool, len(subjects))
	out := make([]string, 0, len(subjects))
	for _, raw := range subjects {
		for _, part := range strings.Split(raw, ";") {
			s := strings.Join(strings.Fields(part), " ")
			if s == "" {
				continue
			}
			key := strings.ToLower(s)
			if !seen[key] {
				seen[key] = true
				out = append(out, s)
			}
		}
	}
	return strings.Join(out, ", ")
}

func extractDeweyFromOPF(opf opfLibraryDoc) string {
	for _, m := range opf.Metadata.Metas {
		n := strings.ToLower(strings.TrimSpace(m.Name))
		p := strings.ToLower(strings.TrimSpace(m.Property))
		if n == "ddc" || n == "dewey" || n == "calibre:ddc" {
			if v := strings.TrimSpace(m.Content); v != "" {
				return v
			}
			if v := strings.TrimSpace(m.Value); v != "" {
				return v
			}
		}
		if p == "term" || p == "dcterms:subject" {
			v := strings.TrimSpace(m.Value)
			if isDeweyNumber(v) {
				return v
			}
		}
	}
	for _, raw := range opf.Metadata.Subject {
		for _, part := range strings.Split(raw, ";") {
			s := strings.TrimSpace(part)
			low := strings.ToLower(s)
			if strings.HasPrefix(low, "ddc:") {
				return strings.TrimSpace(s[4:])
			}
			if strings.HasPrefix(low, "dewey:") {
				return strings.TrimSpace(s[6:])
			}
			if isDeweyNumber(s) {
				return s
			}
		}
	}
	return ""
}

func isDeweyNumber(s string) bool {
	if len(s) < 3 || len(s) > 12 {
		return false
	}
	for i := 0; i < 3; i++ {
		if s[i] < '0' || s[i] > '9' {
			return false
		}
	}
	if len(s) == 3 {
		return true
	}
	if s[3] != '.' {
		return false
	}
	if len(s) == 4 {
		return false
	}
	for i := 4; i < len(s); i++ {
		if s[i] < '0' || s[i] > '9' {
			return false
		}
	}
	return true
}

func decodeOPFDescription(raw string) string {
	s := strings.TrimSpace(raw)
	if s == "" {
		return ""
	}
	if !strings.Contains(s, "<") {
		return strings.TrimSpace(html.UnescapeString(s))
	}
	return s
}

// SuggestedBookDir represents an auto-detected or common platform e-book directory (Calibre, Adobe Digital Editions, Kindle, Apple Books, etc.).
type SuggestedBookDir struct {
	Label        string `json:"label"`
	Kind         string `json:"kind"` // "calibre" | "ade" | "kindle" | "applebooks" | "books" | "downloads"
	Path         string `json:"path"`
	PlatformHint string `json:"platformHint"`
	Exists       bool   `json:"exists"`
	EPUBCount    int    `json:"epubCount"`
	PDFCount     int    `json:"pdfCount"`
}

func countBooksQuick(dir string, maxFiles int) (epubs, pdfs int) {
	visited := 0
	_ = filepath.WalkDir(dir, func(p string, d fs.DirEntry, err error) error {
		if err != nil {
			return nil
		}
		if d.IsDir() {
			name := d.Name()
			if strings.HasPrefix(name, ".") || name == "node_modules" {
				return filepath.SkipDir
			}
			return nil
		}
		visited++
		if visited > maxFiles {
			return filepath.SkipAll
		}
		ext := strings.ToLower(filepath.Ext(p))
		if ext == ".epub" {
			epubs++
		} else if ext == ".pdf" {
			pdfs++
		}
		return nil
	})
	return epubs, pdfs
}

func readCalibreConfiguredDirs() []string {
	dirs := make([]string, 0)
	seen := make(map[string]bool)
	add := func(p string) {
		p = strings.TrimSpace(p)
		if p == "" {
			return
		}
		clean := filepath.Clean(p)
		key := strings.ToLower(clean)
		if !seen[key] {
			seen[key] = true
			dirs = append(dirs, clean)
		}
	}

	home, _ := os.UserHomeDir()
	appData := os.Getenv("APPDATA")
	cfgDirs := []string{}
	if appData != "" {
		cfgDirs = append(cfgDirs, filepath.Join(appData, "calibre"))
	}
	if home != "" {
		cfgDirs = append(cfgDirs,
			filepath.Join(home, ".config", "calibre"),
			filepath.Join(home, "Library", "Preferences", "calibre"),
		)
	}

	for _, cdir := range cfgDirs {
		// global.py.json often has {"library_path": "..."}
		if raw, err := os.ReadFile(filepath.Join(cdir, "global.py.json")); err == nil {
			var obj map[string]any
			if json.Unmarshal(raw, &obj) == nil {
				if lp, ok := obj["library_path"].(string); ok {
					add(lp)
				}
			}
		}
		// gui.json often has {"library_usage_stats": {"C:/.../Calibre Library": 42}}
		if raw, err := os.ReadFile(filepath.Join(cdir, "gui.json")); err == nil {
			var obj map[string]any
			if json.Unmarshal(raw, &obj) == nil {
				if stats, ok := obj["library_usage_stats"].(map[string]any); ok {
					for k := range stats {
						add(k)
					}
				}
			}
		}
	}
	return dirs
}

// DetectBookDirectories inspects standard Calibre Library, Adobe Digital Editions, Kindle, Apple Books,
// and local Books/Downloads directories on disk across Windows, macOS, and Linux.
func DetectBookDirectories() []SuggestedBookDir {
	home, _ := os.UserHomeDir()
	type cand struct {
		label      string
		kind       string
		path       string
		hint       string
		alwaysShow bool
	}
	cands := make([]cand, 0, 16)

	// 1. Calibre configured libraries from global.py.json / gui.json first
	for i, cd := range readCalibreConfiguredDirs() {
		lbl := "Calibre Library"
		if i > 0 {
			lbl = "Calibre: " + filepath.Base(cd)
		}
		cands = append(cands, cand{label: lbl, kind: "calibre", path: cd, hint: "Detected from Calibre config", alwaysShow: true})
	}
	if home != "" {
		cands = append(cands,
			cand{label: "Adobe Digital Editions", kind: "ade", path: filepath.Join(home, "Documents", "My Digital Editions"), hint: "Windows default", alwaysShow: true},
			cand{label: "Adobe Digital Editions (OneDrive)", kind: "ade", path: filepath.Join(home, "OneDrive", "Documents", "My Digital Editions"), hint: "Windows OneDrive", alwaysShow: true},
			cand{label: "Adobe Digital Editions (OneDrive Pictures)", kind: "ade", path: filepath.Join(home, "OneDrive", "Pictures", "Documents", "My Digital Editions"), hint: "Windows OneDrive", alwaysShow: true},
			cand{label: "Adobe Digital Editions (macOS)", kind: "ade", path: filepath.Join(home, "Documents", "Digital Editions"), hint: "macOS default", alwaysShow: true},
			cand{label: "Calibre Library", kind: "calibre", path: filepath.Join(home, "Calibre Library"), hint: "Win / macOS / Linux default", alwaysShow: true},
			cand{label: "Calibre Library (Documents)", kind: "calibre", path: filepath.Join(home, "Documents", "Calibre Library"), hint: "Documents folder", alwaysShow: true},
			cand{label: "Calibre Library (OneDrive)", kind: "calibre", path: filepath.Join(home, "OneDrive", "Calibre Library"), hint: "OneDrive folder", alwaysShow: true},
			cand{label: "Kindle for PC / Mac", kind: "kindle", path: filepath.Join(home, "Documents", "My Kindle Content"), hint: "Windows default", alwaysShow: false},
			cand{label: "Apple Books (iCloud)", kind: "applebooks", path: filepath.Join(home, "Library", "Mobile Documents", "iCloud~com~apple~iBooks", "Documents"), hint: "macOS default", alwaysShow: false},
			cand{label: "Books Folder", kind: "books", path: filepath.Join(home, "Books"), hint: "User Books", alwaysShow: false},
			cand{label: "Documents / Books", kind: "books", path: filepath.Join(home, "Documents", "Books"), hint: "Documents/Books", alwaysShow: false},
			cand{label: "Downloads", kind: "downloads", path: filepath.Join(home, "Downloads"), hint: "Recent downloads", alwaysShow: false},
		)
	}

	seen := make(map[string]bool)
	out := make([]SuggestedBookDir, 0)
	for _, c := range cands {
		if c.path == "" {
			continue
		}
		clean := filepath.Clean(c.path)
		key := strings.ToLower(clean)
		if seen[key] {
			continue
		}
		info, err := os.Stat(clean)
		if err != nil || !info.IsDir() {
			continue
		}
		seen[key] = true
		epubs, pdfs := countBooksQuick(clean, 6000)
		if !c.alwaysShow && epubs == 0 && pdfs == 0 {
			continue
		}
		out = append(out, SuggestedBookDir{
			Label:        c.label,
			Kind:         c.kind,
			Path:         clean,
			PlatformHint: c.hint,
			Exists:       true,
			EPUBCount:    epubs,
			PDFCount:     pdfs,
		})
	}
	return out
}
