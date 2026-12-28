package epub

import (
	"archive/zip"
	"encoding/xml"
	"fmt"
	"io"
	"io/fs"
	"os"
	"path"
	"path/filepath"
	"strings"
)

// Diagnostic represents a validation error, warning, or info notice across Pre-Flight, native validator, and EPUBCheck.
type Diagnostic struct {
	Severity      string `json:"severity"` // error, warning, info
	Code          string `json:"code"`
	EpubcheckCode string `json:"epubcheckCode,omitempty"`
	Source        string `json:"source,omitempty"` // preflight, validator, epubcheck
	Category      string `json:"category,omitempty"`
	File          string `json:"file"`
	Line          int    `json:"line"`
	Column        int    `json:"column,omitempty"`
	EndColumn     int    `json:"endColumn,omitempty"`
	Snippet       string `json:"snippet,omitempty"`
	Message       string `json:"message"`
	Hint          string `json:"hint,omitempty"`
}

type containerDoc struct {
	Rootfiles []struct {
		FullPath  string `xml:"full-path,attr"`
		MediaType string `xml:"media-type,attr"`
	} `xml:"rootfiles>rootfile"`
}

type opfDoc struct {
	Version  string `xml:"version,attr"`
	Metadata struct {
		Title      []string `xml:"title"`
		Language   []string `xml:"language"`
		Identifier []string `xml:"identifier"`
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
}

// ValidateEPUB runs native Go structural, OCF, OPF, and XML well-formedness checks on an .epub file.
func ValidateEPUB(epubPath string) []Diagnostic {
	diags := make([]Diagnostic, 0)
	add := func(sev, code, file string, line int, msg string) {
		diags = append(diags, Diagnostic{
			Severity: sev,
			Code:     code,
			File:     file,
			Line:     line,
			Message:  msg,
		})
	}

	zr, err := zip.OpenReader(epubPath)
	if err != nil {
		add("error", "PKG-001", filepath.Base(epubPath), 0, fmt.Sprintf("Cannot open EPUB archive: %v", err))
		return diags
	}
	defer zr.Close()

	if len(zr.File) == 0 {
		add("error", "PKG-002", filepath.Base(epubPath), 0, "EPUB archive is empty.")
		return diags
	}

	// Check 1: mimetype must be first entry, stored uncompressed, exact content.
	first := zr.File[0]
	if first.Name != "mimetype" {
		add("error", "PKG-006", first.Name, 0, "First entry in EPUB archive must be 'mimetype'.")
	} else {
		if first.Method != zip.Store {
			add("error", "PKG-007", "mimetype", 0, "mimetype file must not be compressed (must use Store).")
		}
		if data, err := readZipFile(first); err != nil || string(data) != "application/epub+zip" {
			add("error", "PKG-007", "mimetype", 1, "mimetype file must contain exact ASCII string 'application/epub+zip' with no trailing newline.")
		}
	}

	filesByName := make(map[string]*zip.File, len(zr.File))
	for _, f := range zr.File {
		filesByName[f.Name] = f
	}

	// Check 2: META-INF/container.xml
	cf, ok := filesByName["META-INF/container.xml"]
	if !ok {
		add("error", "RSC-002", "META-INF/container.xml", 0, "Required file META-INF/container.xml is missing.")
		return diags
	}
	cData, err := readZipFile(cf)
	if err != nil {
		add("error", "RSC-002", "META-INF/container.xml", 0, fmt.Sprintf("Cannot read container.xml: %v", err))
		return diags
	}
	var cdoc containerDoc
	if err := xml.Unmarshal(cData, &cdoc); err != nil {
		add("error", "RSC-005", "META-INF/container.xml", xmlErrLine(err), fmt.Sprintf("Invalid XML in container.xml: %v", err))
		return diags
	}
	if len(cdoc.Rootfiles) == 0 || cdoc.Rootfiles[0].FullPath == "" {
		add("error", "RSC-003", "META-INF/container.xml", 0, "container.xml does not declare a rootfile full-path.")
		return diags
	}

	// Check 3: Package OPF
	opfPath := path.Clean(strings.TrimPrefix(filepath.ToSlash(cdoc.Rootfiles[0].FullPath), "/"))
	opfFile, ok := filesByName[opfPath]
	if !ok {
		opfFile, ok = lookupZipEntryCI(filesByName, opfPath)
	}
	if !ok {
		add("error", "OPF-002", opfPath, 0, fmt.Sprintf("OPF package file %q referenced by container.xml not found.", opfPath))
		return diags
	}
	opfData, err := readZipFile(opfFile)
	if err != nil {
		add("error", "OPF-002", opfPath, 0, fmt.Sprintf("Cannot read OPF: %v", err))
		return diags
	}
	var opf opfDoc
	if err := unmarshalXMLPermissive(opfData, &opf); err != nil {
		add("error", "RSC-005", opfPath, xmlErrLine(err), fmt.Sprintf("Invalid XML in OPF: %v", err))
		return diags
	}

	// Check 3b: Detect DRM (Adobe ADEPT, Readium LCP, Apple FairPlay, Kobo, B&N) and collect encrypted URIs
	// so we emit one clear DRM notice instead of spamming dozens of false RSC-005 ciphertext XML errors.
	drmInfo := DetectDRMFromZip(filesByName)
	if drmInfo.HasDRM {
		diags = append(diags, Diagnostic{
			Severity:      "warning",
			Code:          "DRM-001",
			EpubcheckCode: drmInfo.Code,
			Source:        "validator",
			Category:      "drm",
			File:          "META-INF/encryption.xml",
			Line:          1,
			Message:       drmInfo.Message,
			Hint:          drmInfo.Recommendation,
		})
	}

	if len(opf.Metadata.Title) == 0 || strings.TrimSpace(opf.Metadata.Title[0]) == "" {
		add("error", "OPF-074", opfPath, 0, "Missing required dc:title in package metadata.")
	}
	if len(opf.Metadata.Language) == 0 || strings.TrimSpace(opf.Metadata.Language[0]) == "" {
		add("error", "OPF-074", opfPath, 0, "Missing required dc:language in package metadata.")
	}
	if len(opf.Metadata.Identifier) == 0 || strings.TrimSpace(opf.Metadata.Identifier[0]) == "" {
		add("error", "OPF-074", opfPath, 0, "Missing required dc:identifier in package metadata.")
	}

	opfDir := path.Dir(opfPath)
	manifestIDs := make(map[string]string)
	hasNav := false
	for _, it := range opf.Manifest.Items {
		if _, dup := manifestIDs[it.ID]; dup {
			add("error", "OPF-074", opfPath, 0, fmt.Sprintf("Duplicate manifest item id %q.", it.ID))
		}
		manifestIDs[it.ID] = it.Href
		if strings.Contains(it.Properties, "nav") {
			hasNav = true
		}
		fullHref := joinArchivePath(opfDir, it.Href)
		zf, exists := filesByName[fullHref]
		if !exists {
			if ciFile, ciOK := lookupZipEntryCI(filesByName, fullHref); ciOK {
				zf = ciFile
				exists = true
				add("warning", "RSC-001", fullHref, 0, fmt.Sprintf("Manifest item %q (id=%s) matches archive entry %q only case-insensitively.", fullHref, it.ID, ciFile.Name))
			}
		}
		if !exists {
			add("error", "RSC-001", fullHref, 0, fmt.Sprintf("Manifest item %q (id=%s) is missing from EPUB archive.", fullHref, it.ID))
			continue
		}
		if it.MediaType == "application/xhtml+xml" || strings.HasSuffix(it.MediaType, "+xml") {
			if drmInfo.IsEncrypted(fullHref) {
				continue // Skip XML parsing on AES-encrypted DRM resources (already reported cleanly via DRM-001)
			}
			if raw, err := readZipFile(zf); err == nil {
				if err := checkXMLWellFormed(raw); err != nil {
					add("error", "RSC-005", fullHref, xmlErrLine(err), fmt.Sprintf("Malformed XML/XHTML: %v", err))
				}
			}
		}
	}

	if strings.HasPrefix(opf.Version, "3") && !hasNav {
		add("error", "OPF-003", opfPath, 0, "EPUB 3 package must declare a navigation document (properties=\"nav\").")
	}

	if len(opf.Spine.Items) == 0 {
		add("error", "OPF-033", opfPath, 0, "Package spine contains no itemref elements.")
	}
	for _, ref := range opf.Spine.Items {
		if _, ok := manifestIDs[ref.IDRef]; !ok {
			add("error", "OPF-049", opfPath, 0, fmt.Sprintf("Spine itemref %q does not match any manifest item id.", ref.IDRef))
		}
	}

	return diags
}

// ValidateProject checks source files in an open project folder before building.
func ValidateProject(projectDir string) []Diagnostic {
	diags := make([]Diagnostic, 0)
	meta, err := LoadMetadata(projectDir)
	if err != nil {
		diags = append(diags, Diagnostic{
			Severity: "error",
			Code:     "EBS-META-001",
			File:     "metadata.json",
			Message:  fmt.Sprintf("metadata.json error: %v", err),
		})
		return diags
	}
	if strings.TrimSpace(meta.Title) == "" {
		diags = append(diags, Diagnostic{Severity: "error", Code: "OPF-074", File: "metadata.json", Message: "Book title is empty."})
	}
	if strings.TrimSpace(meta.Language) == "" {
		diags = append(diags, Diagnostic{Severity: "warning", Code: "OPF-074", File: "metadata.json", Message: "Language code (e.g. en) is empty."})
	}

	oebpsDir := filepath.Join(projectDir, meta.ContainerFolder)
	_ = filepath.WalkDir(oebpsDir, func(p string, d fs.DirEntry, err error) error {
		if err != nil || d.IsDir() {
			return nil
		}
		ext := strings.ToLower(filepath.Ext(p))
		if ext == ".xhtml" || ext == ".xml" || ext == ".opf" || ext == ".ncx" {
			raw, rerr := os.ReadFile(p)
			if rerr == nil {
				if xerr := checkXMLWellFormed(raw); xerr != nil {
					rel, _ := filepath.Rel(projectDir, p)
					diags = append(diags, Diagnostic{
						Severity: "error",
						Code:     "RSC-005",
						File:     filepath.ToSlash(rel),
						Line:     xmlErrLine(xerr),
						Message:  fmt.Sprintf("XML syntax error: %v", xerr),
					})
				}
			}
		}
		return nil
	})
	return diags
}

func readZipFile(f *zip.File) ([]byte, error) {
	rc, err := f.Open()
	if err != nil {
		return nil, err
	}
	defer rc.Close()
	return io.ReadAll(rc)
}

func checkXMLWellFormed(data []byte) error {
	_, _, err := checkXMLWellFormedDetailed(data)
	return err
}

// checkXMLWellFormedDetailed returns the exact 1-based line and column where XML parsing failed.
func checkXMLWellFormedDetailed(data []byte) (int, int, error) {
	src := string(data)
	dec := xml.NewDecoder(strings.NewReader(src))
	dec.Strict = true
	dec.Entity = xml.HTMLEntity
	dec.CharsetReader = permissiveXMLCharsetReader
	for {
		prevOff := dec.InputOffset()
		_, err := dec.Token()
		if err == io.EOF {
			return 0, 0, nil
		}
		if err != nil {
			errOff := int(dec.InputOffset())
			if errOff <= 0 && prevOff > 0 {
				errOff = int(prevOff)
			}
			ln, col := lineColAtByteOffset(src, errOff)
			if se, ok := err.(*xml.SyntaxError); ok && se.Line > 0 {
				if se.Line != ln {
					// Align column with SyntaxError's reported line
					ln = se.Line
					col = firstNonSpaceColOnLine(src, ln)
				}
			}
			return ln, col, err
		}
	}
}

func lineColAtByteOffset(src string, offset int) (int, int) {
	if offset < 0 {
		offset = 0
	}
	if offset > len(src) {
		offset = len(src)
	}
	prefix := src[:offset]
	lastNL := strings.LastIndexByte(prefix, '\n')
	line := strings.Count(prefix, "\n") + 1
	var colText string
	if lastNL < 0 {
		colText = prefix
	} else {
		colText = prefix[lastNL+1:]
	}
	col := len([]rune(strings.TrimSuffix(colText, "\r"))) + 1
	return line, col
}

func firstNonSpaceColOnLine(src string, targetLine int) int {
	lines := strings.Split(src, "\n")
	if targetLine < 1 || targetLine > len(lines) {
		return 1
	}
	ln := strings.TrimSuffix(lines[targetLine-1], "\r")
	col := 1
	for _, r := range ln {
		if r != ' ' && r != '\t' {
			return col
		}
		col++
	}
	return 1
}

func xmlErrLine(err error) int {
	if se, ok := err.(*xml.SyntaxError); ok {
		return se.Line
	}
	return 0
}
