package epub

import (
	"archive/zip"
	"bytes"
	"compress/flate"
	"crypto/md5"
	"crypto/sha256"
	"crypto/sha512"
	"encoding/hex"
	"encoding/xml"
	"fmt"
	"io"
	"io/fs"
	"os"
	"path"
	"path/filepath"
	"regexp"
	"sort"
	"strings"
	"time"
)

// SupportedAssets maps lowercase file extensions to EPUB MIME media types.
var SupportedAssets = map[string]string{
	".xhtml": "application/xhtml+xml",
	".html":  "application/xhtml+xml",
	".css":   "text/css",
	".js":    "application/javascript",
	".jpg":   "image/jpeg",
	".jpeg":  "image/jpeg",
	".png":   "image/png",
	".gif":   "image/gif",
	".svg":   "image/svg+xml",
	".webp":  "image/webp",
	".ttf":   "font/truetype",
	".otf":   "font/opentype",
	".woff":  "font/woff",
	".woff2": "font/woff2",
	".mp3":   "audio/mpeg",
	".mp4":   "video/mp4",
	".m4a":   "audio/mp4",
	".m4v":   "video/mp4",
	".opus":  "audio/opus",
	".pls":   "application/pls+xml",
	".smil":  "application/smil+xml",
}

// BuildResult summarizes the outcome of a Go-native EPUB build.
type BuildResult struct {
	Success     bool         `json:"success"`
	OutputPath  string       `json:"outputPath"`
	FileName    string       `json:"fileName"`
	EpubVersion string       `json:"epubVersion"`
	SizeBytes   int64        `json:"sizeBytes"`
	FileCount   int          `json:"fileCount"`
	MD5         string       `json:"md5"`
	SHA256      string       `json:"sha256"`
	SHA512      string       `json:"sha512"`
	Logs        []string     `json:"logs"`
	Diagnostics []Diagnostic `json:"diagnostics"`
	DurationMs  int64        `json:"durationMs"`
}

// ManifestItem represents an item in content.opf <manifest>.
type ManifestItem struct {
	ID         string
	Href       string
	MediaType  string
	Properties string
}

var (
	reClassAttr    = regexp.MustCompile(`class\s*=\s*"([^"]+)"|class\s*=\s*'([^']+)'`)
	reCSSComments  = regexp.MustCompile(`/\*[\s\S]*?\*/`)
	reCSSClass     = regexp.MustCompile(`\.([a-zA-Z_][a-zA-Z0-9_-]*)`)
	reWhitespace   = regexp.MustCompile(`\s+`)
	reCSSDelims    = regexp.MustCompile(`\s*([\{\};:,>~+])\s*`)
	reXMLComments  = regexp.MustCompile(`<!--[\s\S]*?-->`)
	reJSLineComm   = regexp.MustCompile(`(?m)(^|[^:])//.*$`)
	reXMLDecl      = regexp.MustCompile(`(?s)^\s*<\?xml[^>]*\?>\s*`)
	reDoctype      = regexp.MustCompile(`(?is)^\s*<!DOCTYPE[^>]*>\s*`)
)

// Build compiles a project directory containing metadata.json into an EPUB file.
func Build(projectDir string) (*BuildResult, error) {
	start := time.Now()
	res := &BuildResult{
		Logs:        make([]string, 0, 32),
		Diagnostics: make([]Diagnostic, 0),
	}
	logf := func(format string, args ...any) {
		res.Logs = append(res.Logs, fmt.Sprintf(format, args...))
	}

	metaPath := ResolveMetadataPath(projectDir)
	meta, err := LoadMetadata(projectDir)
	if err != nil {
		return nil, err
	}
	res.EpubVersion = string(meta.EpubVersion)
	logf("[1/7] Ebookbuild Go Engine — Building %q by %s (EPUB %s, lang=%s)",
		meta.Title, meta.PrimaryAuthor(), meta.EpubVersion, meta.Language)
	logf("      Metadata: %s (%d spine page(s), cover=%q)", metaPath, len(meta.Pages), meta.EpubCover)

	oebpsDir := meta.ResolveContainerDir(projectDir)
	if info, err := os.Stat(oebpsDir); err != nil || !info.IsDir() {
		return nil, fmt.Errorf("container folder %q does not exist in %s", meta.ContainerFolder, projectDir)
	}
	// Place build output (EPUB, mimetype, META-INF, checksums.txt) alongside the e-book source folder
	// (e.g. <project>/e-book/ when source files & content.opf live under e-book/, or <project>/ when OEBPS is at root).
	buildRoot := filepath.Dir(oebpsDir)
	if info, err := os.Stat(filepath.Join(projectDir, "e-book")); err == nil && info.IsDir() && buildRoot == projectDir {
		// Prefer e-book/ for the compiled EPUB output when an e-book/ folder is present
		logf("[2/7] Source container: %s (output directory: %s)", oebpsDir, filepath.Join(projectDir, "e-book"))
	} else {
		logf("[2/7] Source container: %s (build root: %s)", oebpsDir, buildRoot)
	}

	// 1. Ensure mimetype and META-INF/container.xml in buildRoot
	if err := ensurePackagingFiles(buildRoot, meta, logf); err != nil {
		return nil, err
	}

	// 2. Generate Nav (EPUB 3) and NCX (if enabled or EPUB 2)
	logf("[3/7] Generating navigation documents (EPUB %s)...", meta.EpubVersion)
	if !meta.IsEPUB2() {
		if err := generateNav(oebpsDir, meta, logf); err != nil {
			return nil, err
		}
	}
	if bool(meta.EnableNcx) || meta.IsEPUB2() {
		if err := generateNCX(oebpsDir, meta, logf); err != nil {
			return nil, err
		}
	}

	// 3. Generate OPF
	logf("[4/7] Building OPF manifest & spine (%s)...", filepath.Join(oebpsDir, meta.OpfName))
	manifestItems, missingSpine, err := generateOPF(oebpsDir, meta, logf)
	if err != nil {
		return nil, err
	}
	for _, miss := range missingSpine {
		logf("      WARN: Spine item %q listed in metadata.json was not found in %s/", miss, meta.ContainerFolder)
		res.Diagnostics = append(res.Diagnostics, Diagnostic{
			Severity: "warning",
			Code:     "EBS-SPINE-001",
			File:     filepath.ToSlash(filepath.Join(meta.ContainerFolder, miss)),
			Message:  fmt.Sprintf("Spine item %q listed in metadata.json was not found in %s/", miss, meta.ContainerFolder),
		})
	}
	xhtmlN, cssN, imgN, fontN, otherN := 0, 0, 0, 0, 0
	for _, it := range manifestItems {
		switch {
		case strings.Contains(it.MediaType, "xhtml"):
			xhtmlN++
		case strings.Contains(it.MediaType, "css"):
			cssN++
		case strings.HasPrefix(it.MediaType, "image/"):
			imgN++
		case strings.HasPrefix(it.MediaType, "font/"):
			fontN++
		default:
			otherN++
		}
	}
	logf("      Manifest indexed %d items: %d XHTML, %d CSS, %d image(s), %d font(s), %d other.",
		len(manifestItems), xhtmlN, cssN, imgN, fontN, otherN)

	// 4. Optional unused CSS class indexing
	var usedClasses map[string]bool
	if bool(meta.StripUnusedCSSClasses) {
		usedClasses = collectUsedCSSClasses(oebpsDir)
		logf("      Indexed %d active CSS classes for unused-CSS purging.", len(usedClasses))
	}

	// 5. Package EPUB zip archive (under e-book/ by default if present, else buildRoot)
	epubFileName := meta.FileName
	if !strings.HasSuffix(strings.ToLower(epubFileName), ".epub") {
		epubFileName += ".epub"
	}
	outputDir := buildRoot
	if info, err := os.Stat(filepath.Join(projectDir, "e-book")); err == nil && info.IsDir() {
		outputDir = filepath.Join(projectDir, "e-book")
	}
	outputPath := filepath.Join(outputDir, epubFileName)
	logf("[5/7] Packaging EPUB ZIP archive -> %s (compression level %d)", outputPath, meta.CompressionLevel)
	fileCount, rawBytes, err := packageEPUB(buildRoot, oebpsDir, outputPath, meta, usedClasses, logf)
	if err != nil {
		return nil, err
	}

	stat, err := os.Stat(outputPath)
	if err != nil {
		return nil, err
	}
	res.OutputPath = outputPath
	res.FileName = epubFileName
	res.SizeBytes = stat.Size()
	res.FileCount = fileCount
	ratioPct := 0.0
	if rawBytes > 0 {
		ratioPct = (1.0 - float64(res.SizeBytes)/float64(rawBytes)) * 100.0
	}
	logf("      Packaged %d archive entries (%s uncompressed -> %s compressed, %.1f%% saved).",
		fileCount, humanBytes(rawBytes), humanBytes(res.SizeBytes), ratioPct)

	// 6. ARC Checksums
	if bool(meta.EnableChecksums) {
		logf("[6/7] Computing ARC cryptographic checksums (MD5 / SHA-256 / SHA-512)...")
		if err := generateChecksums(outputDir, outputPath, epubFileName, meta, res, logf); err != nil {
			return nil, err
		}
	} else {
		logf("[6/7] ARC checksums disabled in metadata.json.")
	}

	// 7. Run built-in Go structural validator on output EPUB
	logf("[7/7] Running Go structural EPUB OCF/OPF/Nav validator on %s...", epubFileName)
	valDiags := ValidateEPUB(outputPath)
	res.Diagnostics = append(res.Diagnostics, valDiags...)

	errCount, warnCount := 0, 0
	for _, d := range res.Diagnostics {
		switch d.Severity {
		case "error":
			errCount++
			logf("      ERROR [%s] %s: %s", d.Code, d.File, d.Message)
		case "warning":
			warnCount++
			logf("      WARN  [%s] %s: %s", d.Code, d.File, d.Message)
		}
	}
	res.DurationMs = time.Since(start).Milliseconds()
	res.Success = errCount == 0
	statusWord := "SUCCESS"
	if !res.Success {
		statusWord = "COMPLETED WITH ERRORS"
	}
	logf("BUILD %s in %dms -> %s (%s, %d files, %d error(s), %d warning(s)).",
		statusWord, res.DurationMs, outputPath, humanBytes(res.SizeBytes), res.FileCount, errCount, warnCount)
	return res, nil
}

func ensurePackagingFiles(projectDir string, meta *Metadata, logf func(string, ...any)) error {
	const mimeContent = "application/epub+zip"
	mimePath := filepath.Join(projectDir, "mimetype")
	existing, err := os.ReadFile(mimePath)
	if err != nil || string(existing) != mimeContent {
		if err := os.WriteFile(mimePath, []byte(mimeContent), 0o644); err != nil {
			return fmt.Errorf("write mimetype: %w", err)
		}
		logf("Created/updated mimetype file.")
	}

	metaInfDir := filepath.Join(projectDir, "META-INF")
	if err := os.MkdirAll(metaInfDir, 0o755); err != nil {
		return fmt.Errorf("create META-INF: %w", err)
	}

	opfRel := path.Join(meta.ContainerFolder, meta.OpfName)
	containerXML := fmt.Sprintf(`<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles>
    <rootfile full-path=%q media-type="application/oebps-package+xml"/>
  </rootfiles>
</container>
`, opfRel)

	containerPath := filepath.Join(metaInfDir, "container.xml")
	if err := os.WriteFile(containerPath, []byte(containerXML), 0o644); err != nil {
		return fmt.Errorf("write container.xml: %w", err)
	}
	logf("Verified META-INF/container.xml -> %s", opfRel)
	return nil
}

func generateOPF(oebpsDir string, meta *Metadata, logf func(string, ...any)) ([]ManifestItem, []string, error) {
	logf("Generating %s...", meta.OpfName)

	isEPUB2 := meta.IsEPUB2()
	pkgVersion := "3.0"
	if isEPUB2 {
		pkgVersion = "2.0"
	}

	// Discover all files inside OEBPS
	manifestByHref := make(map[string]ManifestItem)
	order := make([]string, 0)
	addManifest := func(item ManifestItem) {
		if _, exists := manifestByHref[item.Href]; exists {
			return
		}
		manifestByHref[item.Href] = item
		order = append(order, item.Href)
	}

	if !isEPUB2 && meta.NavDocFile != "" {
		addManifest(ManifestItem{
			ID:         "nav",
			Href:       meta.NavDocFile,
			MediaType:  "application/xhtml+xml",
			Properties: "nav",
		})
	}
	if bool(meta.EnableNcx) || isEPUB2 {
		addManifest(ManifestItem{
			ID:        "ncx",
			Href:      "toc.ncx",
			MediaType: "application/x-dtbncx+xml",
		})
	}

	var discovered []string
	err := filepath.WalkDir(oebpsDir, func(p string, d fs.DirEntry, err error) error {
		if err != nil {
			return err
		}
		if d.IsDir() {
			return nil
		}
		rel, err := filepath.Rel(oebpsDir, p)
		if err != nil {
			return err
		}
		rel = filepath.ToSlash(rel)
		if rel == meta.OpfName {
			return nil
		}
		discovered = append(discovered, rel)
		return nil
	})
	if err != nil {
		return nil, nil, fmt.Errorf("walk container dir: %w", err)
	}
	sort.Strings(discovered)

	counters := make(map[string]int)
	for _, rel := range discovered {
		ext := strings.ToLower(path.Ext(rel))
		mediaType, ok := SupportedAssets[ext]
		if !ok {
			continue
		}
		if _, exists := manifestByHref[rel]; exists {
			continue
		}
		var id, props string
		if meta.EpubCover != "" && path.Base(rel) == meta.EpubCover {
			id = "cover-image"
			if !isEPUB2 {
				props = "cover-image"
			}
		} else {
			prefix := strings.TrimPrefix(ext, ".")
			idx := counters[prefix]
			counters[prefix] = idx + 1
			id = fmt.Sprintf("%s%d", prefix, idx)
		}
		addManifest(ManifestItem{
			ID:         id,
			Href:       rel,
			MediaType:  mediaType,
			Properties: props,
		})
	}

	var buf bytes.Buffer
	buf.WriteString(`<?xml version="1.0" encoding="UTF-8"?>` + "\n")
	if isEPUB2 {
		buf.WriteString(fmt.Sprintf(`<package xmlns="http://www.idpf.org/2007/opf" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:opf="http://www.idpf.org/2007/opf" unique-identifier="bookid" version="%s">`+"\n", pkgVersion))
	} else {
		buf.WriteString(fmt.Sprintf(`<package xmlns="http://www.idpf.org/2007/opf" xmlns:dc="http://purl.org/dc/elements/1.1/" unique-identifier="bookid" version="%s">`+"\n", pkgVersion))
	}

	// Metadata section
	buf.WriteString("  <metadata>\n")
	uid := strings.TrimSpace(meta.ISBN)
	if uid == "" || uid == "-" {
		uid = "urn:uuid:" + slugID(meta.Title)
	}
	if isEPUB2 {
		buf.WriteString(fmt.Sprintf("    <dc:identifier id=\"bookid\" opf:scheme=\"ISBN\">%s</dc:identifier>\n", xmlEscape(uid)))
	} else {
		buf.WriteString(fmt.Sprintf("    <dc:identifier id=\"bookid\">%s</dc:identifier>\n", xmlEscape(uid)))
		buf.WriteString("    <meta refines=\"#bookid\" property=\"identifier-type\" scheme=\"xsd:string\">ISBN</meta>\n")
	}
	buf.WriteString(fmt.Sprintf("    <dc:title>%s</dc:title>\n", xmlEscape(meta.Title)))

	// Creators & contributors (MARC Relators controlled vocabulary for EPUB 2.0.1 & EPUB 3.3)
	writeCreator := func(id, tag, name, role string) {
		if strings.TrimSpace(name) == "" {
			return
		}
		if norm, ok := NormalizeMARCRelator(role); ok {
			role = norm
		} else {
			role = strings.ToLower(strings.TrimSpace(role))
		}
		if isEPUB2 {
			if role != "" {
				buf.WriteString(fmt.Sprintf("    <dc:%s opf:role=%q>%s</dc:%s>\n", tag, role, xmlEscape(name), tag))
			} else {
				buf.WriteString(fmt.Sprintf("    <dc:%s>%s</dc:%s>\n", tag, xmlEscape(name), tag))
			}
			return
		}
		buf.WriteString(fmt.Sprintf("    <dc:%s id=%q>%s</dc:%s>\n", tag, id, xmlEscape(name), tag))
		if role != "" {
			buf.WriteString(fmt.Sprintf("    <meta refines=\"#%s\" property=\"role\" scheme=\"marc:relators\">%s</meta>\n", id, xmlEscape(role)))
		}
	}
	if meta.Creator1 != "" {
		writeCreator("creator1", "creator", meta.Creator1, meta.Creator1Role)
	} else if meta.Creator != "" {
		writeCreator("creator1", "creator", meta.Creator, "aut")
	}
	if meta.Creator2 != "" {
		writeCreator("creator2", "creator", meta.Creator2, meta.Creator2Role)
	}
	if meta.Contributor1 != "" {
		writeCreator("contributor1", "contributor", meta.Contributor1, meta.Contributor1Role)
	}

	writeDC := func(tag, val string) {
		if strings.TrimSpace(val) != "" {
			buf.WriteString(fmt.Sprintf("    <dc:%s>%s</dc:%s>\n", tag, xmlEscape(val), tag))
		}
	}
	writeDC("subject", meta.Subject)
	if ddc := strings.TrimSpace(meta.DeweyDecimal); ddc != "" {
		fmt.Fprintf(&buf, "    <dc:subject id=\"ddc-subject\">DDC: %s</dc:subject>\n", xmlEscape(ddc))
		if !isEPUB2 {
			fmt.Fprintf(&buf, "    <meta refines=\"#ddc-subject\" property=\"authority\">DDC</meta>\n")
			fmt.Fprintf(&buf, "    <meta refines=\"#ddc-subject\" property=\"term\">%s</meta>\n", xmlEscape(ddc))
		}
	}
	writeDC("publisher", meta.Publisher)
	writeDC("language", meta.Language)
	writeDC("rights", meta.Rights)
	writeDC("date", meta.Date)
	writeDC("description", meta.Description)

	if meta.SourceUrn != "" && meta.SourceISBN != "" {
		writeDC("source", fmt.Sprintf("urn:%s:%s", strings.ToLower(meta.SourceUrn), meta.SourceISBN))
	}
	if !isEPUB2 && bool(meta.LastModified) {
		utc := time.Now().UTC().Format("2006-01-02T15:04:05Z")
		buf.WriteString(fmt.Sprintf("    <meta property=\"dcterms:modified\">%s</meta>\n", utc))
	}
	if !isEPUB2 && meta.Collection != nil && bool(meta.Collection.EnableCollection) && meta.Collection.Name != "" {
		buf.WriteString(fmt.Sprintf("    <meta property=\"belongs-to-collection\" id=\"collection\">%s</meta>\n", xmlEscape(meta.Collection.Name)))
		if meta.Collection.Type != "" {
			buf.WriteString(fmt.Sprintf("    <meta refines=\"#collection\" property=\"collection-type\">%s</meta>\n", xmlEscape(meta.Collection.Type)))
		}
		if meta.Collection.Position != "" {
			buf.WriteString(fmt.Sprintf("    <meta refines=\"#collection\" property=\"group-position\">%s</meta>\n", xmlEscape(string(meta.Collection.Position))))
		}
		if meta.Collection.FileAs != "" {
			buf.WriteString(fmt.Sprintf("    <meta refines=\"#collection\" property=\"file-as\">%s</meta>\n", xmlEscape(meta.Collection.FileAs)))
		}
		if meta.Collection.AlternativeScript != "" {
			buf.WriteString(fmt.Sprintf("    <meta refines=\"#collection\" property=\"alternate-script\">%s</meta>\n", xmlEscape(meta.Collection.AlternativeScript)))
		}
	}
	if meta.EpubCover != "" {
		buf.WriteString("    <meta name=\"cover\" content=\"cover-image\"/>\n")
	}
	buf.WriteString("  </metadata>\n")

	// Manifest
	buf.WriteString("  <manifest>\n")
	items := make([]ManifestItem, 0, len(order))
	for _, href := range order {
		it := manifestByHref[href]
		items = append(items, it)
		if it.Properties != "" {
			buf.WriteString(fmt.Sprintf("    <item id=%q href=%q media-type=%q properties=%q/>\n", it.ID, it.Href, it.MediaType, it.Properties))
		} else {
			buf.WriteString(fmt.Sprintf("    <item id=%q href=%q media-type=%q/>\n", it.ID, it.Href, it.MediaType))
		}
	}
	buf.WriteString("  </manifest>\n")

	// Spine
	if bool(meta.EnableNcx) || isEPUB2 {
		buf.WriteString("  <spine toc=\"ncx\">\n")
	} else {
		buf.WriteString("  <spine>\n")
	}
	seenSpine := make(map[string]bool)
	missingSpine := make([]string, 0)
	var walkSpine func(pages []Page)
	walkSpine = func(pages []Page) {
		for _, p := range pages {
			base := strings.SplitN(p.FileName, "#", 2)[0]
			if base != "" && !seenSpine[base] {
				seenSpine[base] = true
				if item, ok := manifestByHref[base]; ok {
					if p.Type == "cover" {
						buf.WriteString(fmt.Sprintf("    <itemref idref=%q linear=\"no\"/>\n", item.ID))
					} else {
						buf.WriteString(fmt.Sprintf("    <itemref idref=%q/>\n", item.ID))
					}
				} else {
					missingSpine = append(missingSpine, base)
					logf("  -> WARNING: Spine item %q missing from %s/", base, meta.ContainerFolder)
				}
			}
			if len(p.Subheadings) > 0 {
				walkSpine(p.Subheadings)
			}
		}
	}
	walkSpine(meta.Pages)
	// If metadata.pages didn't match any files, include discovered XHTML files so the EPUB remains readable.
	if len(seenSpine) == 0 || len(missingSpine) == len(seenSpine) {
		for _, href := range order {
			it := manifestByHref[href]
			if it.MediaType == "application/xhtml+xml" && it.ID != "nav" && !seenSpine[href] {
				buf.WriteString(fmt.Sprintf("    <itemref idref=%q/>\n", it.ID))
			}
		}
	}
	buf.WriteString("  </spine>\n")

	// Guide (EPUB 2 / Kindle compatibility)
	if bool(meta.EnableGuide) && (meta.FrontCoverFile != "" || meta.TocFile != "" || meta.StartReadingFile != "") {
		buf.WriteString("  <guide>\n")
		if meta.FrontCoverFile != "" {
			buf.WriteString(fmt.Sprintf("    <reference type=\"cover\" title=%q href=%q/>\n", meta.FrontCoverPage, meta.FrontCoverFile))
		}
		if meta.TocFile != "" {
			buf.WriteString(fmt.Sprintf("    <reference type=\"toc\" title=%q href=%q/>\n", meta.TocPage, meta.TocFile))
		}
		if meta.StartReadingFile != "" {
			buf.WriteString(fmt.Sprintf("    <reference type=\"text\" title=%q href=%q/>\n", meta.StartReadingPage, meta.StartReadingFile))
		}
		buf.WriteString("  </guide>\n")
	}

	buf.WriteString("</package>\n")
	if err := os.WriteFile(filepath.Join(oebpsDir, meta.OpfName), buf.Bytes(), 0o644); err != nil {
		return nil, nil, fmt.Errorf("write %s: %w", meta.OpfName, err)
	}
	return items, missingSpine, nil
}

func generateNav(oebpsDir string, meta *Metadata, logf func(string, ...any)) error {
	logf("Generating %s...", meta.NavDocFile)
	var buf bytes.Buffer
	buf.WriteString("<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n")
	buf.WriteString("<!DOCTYPE html>\n")
	buf.WriteString("<html xmlns=\"http://www.w3.org/1999/xhtml\" xmlns:epub=\"http://www.idpf.org/2007/ops\">\n")
	buf.WriteString("  <head>\n")
	buf.WriteString("    <meta charset=\"utf-8\"/>\n")
	buf.WriteString(fmt.Sprintf("    <title>%s</title>\n", xmlEscape(meta.TocTitle)))
	buf.WriteString("  </head>\n")
	buf.WriteString("  <body>\n")
	buf.WriteString("    <nav epub:type=\"toc\" id=\"toc\">\n")
	buf.WriteString(fmt.Sprintf("      <h1>%s</h1>\n", xmlEscape(meta.TocTitle)))

	var writeOL func(pages []Page, indent string)
	writeOL = func(pages []Page, indent string) {
		buf.WriteString(indent + "<ol>\n")
		for _, p := range pages {
			buf.WriteString(indent + "  <li>\n")
			buf.WriteString(fmt.Sprintf("%s    <a href=%q>%s</a>\n", indent, p.FileName, xmlEscape(p.PageName)))
			if len(p.Subheadings) > 0 {
				writeOL(p.Subheadings, indent+"    ")
			}
			buf.WriteString(indent + "  </li>\n")
		}
		buf.WriteString(indent + "</ol>\n")
	}
	if len(meta.Pages) > 0 {
		writeOL(meta.Pages, "      ")
	} else {
		buf.WriteString("      <ol><li><a href=\"#toc\">Contents</a></li></ol>\n")
	}
	buf.WriteString("    </nav>\n")

	if bool(meta.EnableGuide) && (meta.FrontCoverFile != "" || meta.TocFile != "" || meta.StartReadingFile != "") {
		buf.WriteString("    <nav epub:type=\"landmarks\" id=\"landmarks\">\n")
		buf.WriteString("      <h1>Landmarks</h1>\n")
		buf.WriteString("      <ol>\n")
		if meta.FrontCoverFile != "" {
			buf.WriteString(fmt.Sprintf("        <li><a epub:type=\"cover\" href=%q>%s</a></li>\n", meta.FrontCoverFile, xmlEscape(meta.FrontCoverPage)))
		}
		if meta.TocFile != "" {
			buf.WriteString(fmt.Sprintf("        <li><a epub:type=\"toc\" href=%q>%s</a></li>\n", meta.TocFile, xmlEscape(meta.TocPage)))
		}
		if meta.StartReadingFile != "" {
			buf.WriteString(fmt.Sprintf("        <li><a epub:type=\"bodymatter\" href=%q>%s</a></li>\n", meta.StartReadingFile, xmlEscape(meta.StartReadingPage)))
		}
		buf.WriteString("      </ol>\n")
		buf.WriteString("    </nav>\n")
	}

	buf.WriteString("  </body>\n</html>\n")
	return os.WriteFile(filepath.Join(oebpsDir, meta.NavDocFile), buf.Bytes(), 0o644)
}

func generateNCX(oebpsDir string, meta *Metadata, logf func(string, ...any)) error {
	logf("Generating toc.ncx...")
	playOrder := 1
	maxDepth := 1

	var navBuf bytes.Buffer
	var addPoint func(pages []Page, depth int, indent string)
	addPoint = func(pages []Page, depth int, indent string) {
		if depth > maxDepth {
			maxDepth = depth
		}
		for _, p := range pages {
			id := fmt.Sprintf("navpoint-%d", playOrder)
			navBuf.WriteString(fmt.Sprintf("%s<navPoint id=%q playOrder=\"%d\">\n", indent, id, playOrder))
			playOrder++
			navBuf.WriteString(fmt.Sprintf("%s  <navLabel><text>%s</text></navLabel>\n", indent, xmlEscape(p.PageName)))
			navBuf.WriteString(fmt.Sprintf("%s  <content src=%q/>\n", indent, p.FileName))
			if len(p.Subheadings) > 0 {
				addPoint(p.Subheadings, depth+1, indent+"  ")
			}
			navBuf.WriteString(fmt.Sprintf("%s</navPoint>\n", indent))
		}
	}
	addPoint(meta.Pages, 1, "    ")

	uid := strings.TrimSpace(meta.ISBN)
	if uid == "" || uid == "-" {
		uid = "urn:uuid:" + slugID(meta.Title)
	}

	var buf bytes.Buffer
	buf.WriteString("<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n")
	buf.WriteString("<ncx xmlns=\"http://www.daisy.org/z3986/2005/ncx/\" version=\"2005-1\">\n")
	buf.WriteString("  <head>\n")
	buf.WriteString(fmt.Sprintf("    <meta name=\"dtb:uid\" content=%q/>\n", uid))
	buf.WriteString(fmt.Sprintf("    <meta name=\"dtb:depth\" content=\"%d\"/>\n", maxDepth))
	buf.WriteString("    <meta name=\"dtb:totalPageCount\" content=\"0\"/>\n")
	buf.WriteString("    <meta name=\"dtb:maxPageNumber\" content=\"0\"/>\n")
	buf.WriteString("  </head>\n")
	buf.WriteString(fmt.Sprintf("  <docTitle><text>%s</text></docTitle>\n", xmlEscape(meta.TitleShort)))
	buf.WriteString("  <navMap>\n")
	buf.WriteString(navBuf.String())
	buf.WriteString("  </navMap>\n")
	buf.WriteString("</ncx>\n")
	return os.WriteFile(filepath.Join(oebpsDir, "toc.ncx"), buf.Bytes(), 0o644)
}

func collectUsedCSSClasses(oebpsDir string) map[string]bool {
	used := make(map[string]bool)
	_ = filepath.WalkDir(oebpsDir, func(p string, d fs.DirEntry, err error) error {
		if err != nil || d.IsDir() {
			return nil
		}
		ext := strings.ToLower(filepath.Ext(p))
		if ext != ".xhtml" && ext != ".html" && ext != ".svg" {
			return nil
		}
		raw, err := os.ReadFile(p)
		if err != nil {
			return nil
		}
		matches := reClassAttr.FindAllStringSubmatch(string(raw), -1)
		for _, m := range matches {
			val := m[1]
			if val == "" {
				val = m[2]
			}
			for _, cls := range strings.Fields(val) {
				used[cls] = true
			}
		}
		return nil
	})
	return used
}

func processAsset(filePath, ext string, meta *Metadata, usedClasses map[string]bool) ([]byte, error) {
	raw, err := os.ReadFile(filePath)
	if err != nil {
		return nil, err
	}
	notice := strings.TrimSpace(meta.CopyrightNotice)

	switch ext {
	case ".xhtml", ".html":
		text := string(raw)
		if bool(meta.RemoveXHTMLComments) {
			text = reXMLComments.ReplaceAllString(text, "")
		}
		text = normalizeXHTMLHeader(text, meta.IsEPUB2())
		if bool(meta.InsertXHTMLCopyright) && notice != "" {
			text = insertAfterXMLDecl(text, fmt.Sprintf("<!-- %s -->\n", notice))
		}
		return []byte(text), nil

	case ".css":
		text := string(raw)
		if bool(meta.StripUnusedCSSClasses) && usedClasses != nil {
			text = purgeUnusedCSS(text, usedClasses)
		}
		if bool(meta.RemoveCSSComments) {
			text = reCSSComments.ReplaceAllString(text, "")
		}
		if bool(meta.MinifyCSSWhitespace) {
			text = reWhitespace.ReplaceAllString(text, " ")
			text = reCSSDelims.ReplaceAllString(text, "$1")
			text = strings.ReplaceAll(text, ";}", "}")
			text = strings.TrimSpace(text)
		}
		if bool(meta.InjectCSSCopyright) && notice != "" {
			text = fmt.Sprintf("/* %s */\n%s", notice, text)
		}
		return []byte(text), nil

	case ".js":
		text := string(raw)
		if bool(meta.RemoveJSComments) {
			text = reCSSComments.ReplaceAllString(text, "")
			text = reJSLineComm.ReplaceAllString(text, "$1")
		}
		if bool(meta.MinifyJSWhitespace) {
			lines := strings.Split(text, "\n")
			var kept []string
			for _, l := range lines {
				if t := strings.TrimSpace(l); t != "" {
					kept = append(kept, t)
				}
			}
			text = strings.Join(kept, "\n")
		}
		if bool(meta.InsertJSCopyright) && notice != "" {
			text = fmt.Sprintf("/* %s */\n%s", notice, text)
		}
		return []byte(text), nil
	}

	return raw, nil
}

func normalizeXHTMLHeader(src string, isEPUB2 bool) string {
	trimmed := reXMLDecl.ReplaceAllString(src, "")
	trimmed = reDoctype.ReplaceAllString(trimmed, "")
	if isEPUB2 {
		return "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"no\" ?>\n" + trimmed
	}
	return "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<!DOCTYPE html>\n" + trimmed
}

func insertAfterXMLDecl(src, comment string) string {
	if idx := strings.Index(src, "?>"); idx != -1 {
		pos := idx + 2
		if pos < len(src) && src[pos] == '\n' {
			pos++
		}
		return src[:pos] + comment + src[pos:]
	}
	return comment + src
}

// purgeUnusedCSS removes top-level CSS rule blocks whose class selectors never appear in usedClasses.
func purgeUnusedCSS(cssText string, usedClasses map[string]bool) string {
	var out strings.Builder
	n := len(cssText)
	i := 0
	for i < n {
		b := strings.IndexByte(cssText[i:], '{')
		s := strings.IndexByte(cssText[i:], ';')
		if s != -1 && (b == -1 || s < b) {
			stmt := strings.TrimSpace(cssText[i : i+s+1])
			if stmt != "" {
				out.WriteString(stmt)
				out.WriteByte('\n')
			}
			i += s + 1
			continue
		}
		if b == -1 {
			if rem := strings.TrimSpace(cssText[i:]); rem != "" {
				out.WriteString(rem)
				out.WriteByte('\n')
			}
			break
		}
		selector := strings.TrimSpace(cssText[i : i+b])
		depth := 1
		j := i + b + 1
		for j < n && depth > 0 {
			switch cssText[j] {
			case '{':
				depth++
			case '}':
				depth--
			}
			j++
		}
		body := cssText[i+b+1 : j-1]

		if strings.HasPrefix(selector, "@") {
			out.WriteString(selector)
			out.WriteString(" {")
			out.WriteString(body)
			out.WriteString("}\n")
		} else {
			parts := strings.Split(selector, ",")
			var kept []string
			for _, part := range parts {
				p := strings.TrimSpace(part)
				if p == "" {
					continue
				}
				classes := reCSSClass.FindAllStringSubmatch(p, -1)
				allUsed := true
				for _, cm := range classes {
					if !usedClasses[cm[1]] {
						allUsed = false
						break
					}
				}
				if allUsed {
					kept = append(kept, p)
				}
			}
			if len(kept) > 0 {
				out.WriteString(strings.Join(kept, ", "))
				out.WriteString(" {")
				out.WriteString(body)
				out.WriteString("}\n")
			}
		}
		i = j
	}
	return out.String()
}

func packageEPUB(buildRoot, oebpsDir, outputPath string, meta *Metadata, usedClasses map[string]bool, logf func(string, ...any)) (int, int64, error) {
	f, err := os.Create(outputPath)
	if err != nil {
		return 0, 0, fmt.Errorf("create epub output: %w", err)
	}
	defer f.Close()

	zw := zip.NewWriter(f)
	level := meta.CompressionLevel
	if level < 1 || level > 9 {
		level = flate.BestCompression
	}
	zw.RegisterCompressor(zip.Deflate, func(out io.Writer) (io.WriteCloser, error) {
		return flate.NewWriter(out, level)
	})

	now := time.Now().UTC()
	count := 0
	var rawTotal int64

	// 1. mimetype MUST be first and MUST be stored uncompressed (EPUB OCF spec)
	mimeHeader := &zip.FileHeader{
		Name:     "mimetype",
		Method:   zip.Store,
		Modified: now,
	}
	mw, err := zw.CreateHeader(mimeHeader)
	if err != nil {
		return 0, 0, err
	}
	if _, err := mw.Write([]byte("application/epub+zip")); err != nil {
		return 0, 0, err
	}
	count++
	rawTotal += int64(len("application/epub+zip"))

	writeDeflated := func(arcName string, data []byte) error {
		h := &zip.FileHeader{
			Name:     arcName,
			Method:   zip.Deflate,
			Modified: now,
		}
		h.SetMode(0o644)
		w, err := zw.CreateHeader(h)
		if err != nil {
			return err
		}
		_, err = w.Write(data)
		if err == nil {
			count++
			rawTotal += int64(len(data))
		}
		return err
	}

	// 2. META-INF/container.xml
	containerData, err := os.ReadFile(filepath.Join(buildRoot, "META-INF", "container.xml"))
	if err != nil {
		return 0, 0, err
	}
	if err := writeDeflated("META-INF/container.xml", containerData); err != nil {
		return 0, 0, err
	}

	// 3. Container folder files in deterministic sorted order
	var files []string
	err = filepath.WalkDir(oebpsDir, func(p string, d fs.DirEntry, err error) error {
		if err != nil {
			return err
		}
		if d.IsDir() {
			return nil
		}
		// Skip hidden OS files like .DS_Store
		if strings.HasPrefix(d.Name(), ".") {
			return nil
		}
		files = append(files, p)
		return nil
	})
	if err != nil {
		return 0, 0, err
	}
	sort.Strings(files)

	for _, fullPath := range files {
		rel, err := filepath.Rel(buildRoot, fullPath)
		if err != nil {
			return 0, 0, err
		}
		arcName := filepath.ToSlash(rel)
		ext := strings.ToLower(filepath.Ext(fullPath))
		data, err := processAsset(fullPath, ext, meta, usedClasses)
		if err != nil {
			return 0, 0, fmt.Errorf("process %s: %w", arcName, err)
		}
		if err := writeDeflated(arcName, data); err != nil {
			return 0, 0, err
		}
	}

	if err := zw.Close(); err != nil {
		return 0, 0, fmt.Errorf("close epub archive: %w", err)
	}
	return count, rawTotal, nil
}

func generateChecksums(projectDir, outputPath, fileName string, meta *Metadata, res *BuildResult, logf func(string, ...any)) error {
	buf, err := os.ReadFile(outputPath)
	if err != nil {
		return err
	}
	utc := time.Now().UTC().Format("2006-01-02 15:04:05")
	var lines []string
	lines = append(lines,
		"-This output is saved to checksums.txt-",
		"",
		"WARNING: MD5 is cryptographically weak. Use SHA-256 or SHA-512 instead.",
		"",
		fmt.Sprintf("Checksum values for %s on %s UTC", fileName, utc),
		strings.Repeat("=", 71),
		"",
	)
	if bool(meta.MD5) {
		sum := md5.Sum(buf)
		res.MD5 = hex.EncodeToString(sum[:])
		lines = append(lines, "MD5: "+res.MD5)
	}
	if bool(meta.SHA256) {
		sum := sha256.Sum256(buf)
		res.SHA256 = hex.EncodeToString(sum[:])
		lines = append(lines, "SHA-256: "+res.SHA256)
	}
	if bool(meta.SHA512) {
		sum := sha512.Sum512(buf)
		res.SHA512 = hex.EncodeToString(sum[:])
		lines = append(lines, "SHA-512: "+res.SHA512)
	}
	content := strings.Join(lines, "\n") + "\n"
	if err := os.WriteFile(filepath.Join(projectDir, "checksums.txt"), []byte(content), 0o644); err != nil {
		return err
	}
	logf("Generated ARC checksums -> checksums.txt (SHA-256: %s...)", res.SHA256[:min(16, len(res.SHA256))])
	return nil
}

func xmlEscape(s string) string {
	var b bytes.Buffer
	_ = xml.EscapeText(&b, []byte(s))
	return b.String()
}

func slugID(s string) string {
	s = strings.ToLower(strings.TrimSpace(s))
	if s == "" {
		return "ebookbuild-studio"
	}
	var b strings.Builder
	for _, r := range s {
		if (r >= 'a' && r <= 'z') || (r >= '0' && r <= '9') {
			b.WriteRune(r)
		} else {
			b.WriteByte('-')
		}
	}
	return strings.Trim(b.String(), "-")
}

func humanBytes(n int64) string {
	if n < 1024 {
		return fmt.Sprintf("%d B", n)
	}
	if n < 1024*1024 {
		return fmt.Sprintf("%.1f KB", float64(n)/1024.0)
	}
	return fmt.Sprintf("%.2f MB", float64(n)/(1024.0*1024.0))
}
