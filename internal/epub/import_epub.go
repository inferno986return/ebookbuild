package epub

import (
	"archive/zip"
	"encoding/xml"
	"fmt"
	"io"
	"net/url"
	"os"
	"path"
	"path/filepath"
	"regexp"
	"strings"
)

// ImportEPUBResult summarizes an unpacked & normalized EPUB project import.
type ImportEPUBResult struct {
	DestDir         string   `json:"destDir"`
	SourceEPUB      string   `json:"sourceEpub"`
	FilesExtracted  int      `json:"filesExtracted"`
	ContainerFolder string   `json:"containerFolder"`
	EpubVersion     string   `json:"epubVersion"`
	Title           string   `json:"title"`
	PagesImported   int      `json:"pagesImported"`
	DRMWarnings     []string `json:"drmWarnings,omitempty"`
	Warnings        []string `json:"warnings,omitempty"`
}

// ImportEPUBToProject unzips an .epub archive into destDir, normalizes its structure
// (ensuring mimetype and META-INF/container.xml), parses OPF metadata + spine + nav.xhtml/toc.ncx
// hierarchy (including nested subheadings), and writes a compliant Ebookbuild Studio metadata.json.
func ImportEPUBToProject(epubPath, destDir string) (*ImportEPUBResult, error) {
	if strings.TrimSpace(epubPath) == "" {
		return nil, fmt.Errorf("source EPUB path is empty")
	}
	if strings.TrimSpace(destDir) == "" {
		return nil, fmt.Errorf("destination project folder is empty")
	}
	zr, err := zip.OpenReader(epubPath)
	if err != nil {
		return nil, fmt.Errorf("open epub zip: %w", err)
	}
	defer zr.Close()

	absDest, err := filepath.Abs(destDir)
	if err != nil {
		return nil, err
	}
	if err := os.MkdirAll(absDest, 0o755); err != nil {
		return nil, fmt.Errorf("create destination folder: %w", err)
	}

	res := &ImportEPUBResult{
		DestDir:    absDest,
		SourceEPUB: epubPath,
	}

	// Extract every entry safely (Zip Slip guard)
	fileMap := make(map[string][]byte, len(zr.File))
	for _, f := range zr.File {
		cleanSlash := path.Clean("/" + strings.ReplaceAll(f.Name, "\\", "/"))
		cleanRel := strings.TrimPrefix(cleanSlash, "/")
		if cleanRel == "" || cleanRel == "." || strings.HasPrefix(cleanRel, "..") {
			continue
		}
		target := filepath.Join(absDest, filepath.FromSlash(cleanRel))
		if !strings.HasPrefix(filepath.Clean(target)+string(os.PathSeparator), filepath.Clean(absDest)+string(os.PathSeparator)) && filepath.Clean(target) != filepath.Clean(absDest) {
			res.Warnings = append(res.Warnings, fmt.Sprintf("Skipped unsafe archive entry: %s", f.Name))
			continue
		}
		if f.FileInfo().IsDir() || strings.HasSuffix(f.Name, "/") {
			_ = os.MkdirAll(target, 0o755)
			continue
		}
		if err := os.MkdirAll(filepath.Dir(target), 0o755); err != nil {
			return nil, fmt.Errorf("mkdir for %s: %w", cleanRel, err)
		}
		rc, err := f.Open()
		if err != nil {
			res.Warnings = append(res.Warnings, fmt.Sprintf("Failed to open %s: %v", cleanRel, err))
			continue
		}
		data, rerr := io.ReadAll(rc)
		_ = rc.Close()
		if rerr != nil {
			res.Warnings = append(res.Warnings, fmt.Sprintf("Failed to read %s: %v", cleanRel, rerr))
			continue
		}
		if err := os.WriteFile(target, data, 0o644); err != nil {
			return nil, fmt.Errorf("write %s: %w", cleanRel, err)
		}
		fileMap[cleanRel] = data
		res.FilesExtracted++
	}

	// Detect DRM / encryption from extracted META-INF metadata
	drmInfo := DetectDRMFromBytes(fileMap)
	if drmInfo.HasDRM {
		res.DRMWarnings = append(res.DRMWarnings, fmt.Sprintf("%s detected (%s) — %d encrypted resource(s) may appear unreadable until decrypted.", drmInfo.Scheme, drmInfo.Message, drmInfo.EncryptedCount))
	}

	// Guarantee compliant uncompressed mimetype file
	_ = os.WriteFile(filepath.Join(absDest, "mimetype"), []byte("application/epub+zip"), 0o644)

	// Locate OPF via META-INF/container.xml (or fallback scan)
	opfRel := ""
	if cXML, ok := fileMap["META-INF/container.xml"]; ok {
		opfRel = parseContainerRootfile(cXML)
	}
	if opfRel == "" {
		for k := range fileMap {
			if strings.HasSuffix(strings.ToLower(k), ".opf") {
				opfRel = k
				break
			}
		}
	}

	containerFolder := "OEBPS"
	opfName := "content.opf"
	if opfRel != "" {
		dir := path.Dir(opfRel)
		opfName = path.Base(opfRel)
		if dir == "." || dir == "" {
			containerFolder = "."
		} else {
			containerFolder = dir
		}
	} else {
		res.Warnings = append(res.Warnings, "No OPF package found; initialized metadata.json by scanning extracted files.")
		meta, err := InitMetadataFromProject(absDest)
		if err != nil {
			return nil, err
		}
		res.ContainerFolder = meta.ContainerFolder
		res.EpubVersion = string(meta.EpubVersion)
		res.Title = meta.Title
		res.PagesImported = len(meta.Pages)
		return res, nil
	}

	// Ensure META-INF/container.xml exists and points cleanly to the OPF
	containerXMLPath := filepath.Join(absDest, "META-INF", "container.xml")
	if _, err := os.Stat(containerXMLPath); err != nil {
		_ = os.MkdirAll(filepath.Dir(containerXMLPath), 0o755)
		cxml := fmt.Sprintf(`<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles>
    <rootfile full-path="%s" media-type="application/oebps-package+xml"/>
  </rootfiles>
</container>
`, opfRel)
		_ = os.WriteFile(containerXMLPath, []byte(cxml), 0o644)
	}

	opfData := fileMap[opfRel]
	meta := buildMetadataFromOPF(epubPath, containerFolder, opfName, opfData, fileMap)

	// Guarantee standard asset subfolders exist if referenced
	contentDir := absDest
	if containerFolder != "." {
		contentDir = filepath.Join(absDest, filepath.FromSlash(containerFolder))
	}
	for _, sub := range []string{meta.CSSFolder, meta.ImagesFolder, meta.FontsFolder} {
		if sub != "" && sub != "." {
			_ = os.MkdirAll(filepath.Join(contentDir, filepath.FromSlash(sub)), 0o755)
		}
	}

	if err := SaveMetadata(absDest, meta); err != nil {
		return nil, fmt.Errorf("save metadata.json: %w", err)
	}

	res.ContainerFolder = meta.ContainerFolder
	res.EpubVersion = string(meta.EpubVersion)
	res.Title = meta.Title
	res.PagesImported = len(meta.Pages)
	return res, nil
}

func parseContainerRootfile(data []byte) string {
	type rootfile struct {
		FullPath string `xml:"full-path,attr"`
	}
	type container struct {
		Rootfiles []rootfile `xml:"rootfiles>rootfile"`
	}
	var c container
	if err := xml.Unmarshal(data, &c); err == nil {
		for _, rf := range c.Rootfiles {
			if p := strings.TrimSpace(rf.FullPath); p != "" {
				return strings.TrimPrefix(path.Clean("/"+p), "/")
			}
		}
	}
	return ""
}

type opfPackageXML struct {
	Version  string `xml:"version,attr"`
	Metadata struct {
		Titles       []opfTextElem `xml:"title"`
		Creators     []opfTextElem `xml:"creator"`
		Contributors []opfTextElem `xml:"contributor"`
		Subjects     []opfTextElem `xml:"subject"`
		Publishers   []opfTextElem `xml:"publisher"`
		Identifiers  []opfTextElem `xml:"identifier"`
		Languages    []opfTextElem `xml:"language"`
		Rights       []opfTextElem `xml:"rights"`
		Dates        []opfTextElem `xml:"date"`
		Descriptions []opfTextElem `xml:"description"`
		Metas        []opfMetaElem `xml:"meta"`
	} `xml:"metadata"`
	Manifest struct {
		Items []opfManifestItem `xml:"item"`
	} `xml:"manifest"`
	Spine struct {
		TOC      string            `xml:"toc,attr"`
		Itemrefs []opfSpineItemref `xml:"itemref"`
	} `xml:"spine"`
	Guide struct {
		References []opfGuideRef `xml:"reference"`
	} `xml:"guide"`
}

type opfTextElem struct {
	ID     string `xml:"id,attr"`
	Role   string `xml:"role,attr"`
	Scheme string `xml:"scheme,attr"`
	Value  string `xml:",chardata"`
}

type opfMetaElem struct {
	Name     string `xml:"name,attr"`
	Content  string `xml:"content,attr"`
	Property string `xml:"property,attr"`
	Refines  string `xml:"refines,attr"`
	Value    string `xml:",chardata"`
}

type opfManifestItem struct {
	ID         string `xml:"id,attr"`
	Href       string `xml:"href,attr"`
	MediaType  string `xml:"media-type,attr"`
	Properties string `xml:"properties,attr"`
}

type opfSpineItemref struct {
	IDRef  string `xml:"idref,attr"`
	Linear string `xml:"linear,attr"`
}

type opfGuideRef struct {
	Type  string `xml:"type,attr"`
	Title string `xml:"title,attr"`
	Href  string `xml:"href,attr"`
}

func decodeHref(h string) string {
	h = strings.TrimSpace(h)
	if u, err := url.PathUnescape(h); err == nil {
		return u
	}
	return h
}

func buildMetadataFromOPF(epubPath, containerFolder, opfName string, opfData []byte, fileMap map[string][]byte) *Metadata {
	baseSlug := strings.TrimSuffix(filepath.Base(epubPath), filepath.Ext(epubPath))
	if baseSlug == "" {
		baseSlug = "ImportedBook"
	}

	meta := &Metadata{
		ContainerFolder:  containerFolder,
		CSSFolder:        "styles",
		ImagesFolder:     "images",
		FontsFolder:      "fonts",
		PlaybackFolder:   "media",
		FileName:         baseSlug,
		EpubVersion:      "3.3",
		TextPresentation: "Reflowable",
		Layout:           &Layout{Type: "Reflowable"},
		EnableNcx:        true,
		NavDocFile:       "nav.xhtml",
		TocTitle:         "Contents",
		LastModified:     true,
		OpfName:          opfName,
		CompressionLevel: 9,
		EnableChecksums:  true,
		MD5:              true,
		SHA256:           true,
		SHA512:           true,
		Title:            baseSlug,
		Language:         "en",
		Rights:           "All rights reserved",
		EnableGuide:      true,
		Print: &PrintSpec{
			FormFactor:   "paperback",
			TrimWidthIn:  5.0,
			TrimHeightIn: 8.0,
		},
	}

	var pkg opfPackageXML
	if err := xml.Unmarshal(opfData, &pkg); err != nil {
		meta.ApplyDefaults()
		return meta
	}

	if v := strings.TrimSpace(pkg.Version); v != "" {
		if strings.HasPrefix(v, "2") {
			meta.EpubVersion = "2.0.1"
		} else if v == "3.0" || v == "3.2" || v == "3.3" {
			meta.EpubVersion = FlexString(v)
		} else {
			meta.EpubVersion = FlexString(v)
		}
	}

	// Build EPUB 3 refines lookup (e.g. #creator1 -> role=aut)
	refinesRole := map[string]string{}
	coverID := ""
	for _, m := range pkg.Metadata.Metas {
		if strings.EqualFold(m.Name, "cover") && m.Content != "" {
			coverID = strings.TrimSpace(m.Content)
		}
		if m.Property == "role" && strings.HasPrefix(m.Refines, "#") {
			refinesRole[strings.TrimPrefix(m.Refines, "#")] = strings.TrimSpace(m.Value)
		}
		if m.Property == "rendition:layout" && strings.Contains(strings.ToLower(m.Value), "pre-paginated") {
			meta.TextPresentation = "Fixed"
			meta.Layout = &Layout{Type: "Fixed"}
		}
		if m.Property == "belongs-to-collection" && strings.TrimSpace(m.Value) != "" {
			if meta.Collection == nil {
				meta.Collection = &Collection{EnableCollection: true}
			}
			meta.Collection.Name = strings.TrimSpace(m.Value)
		}
		if m.Property == "group-position" && meta.Collection != nil {
			meta.Collection.Position = FlexString(strings.TrimSpace(m.Value))
		}
		if m.Property == "collection-type" && meta.Collection != nil {
			meta.Collection.Type = strings.TrimSpace(m.Value)
		}
	}

	if len(pkg.Metadata.Titles) > 0 && strings.TrimSpace(pkg.Metadata.Titles[0].Value) != "" {
		meta.Title = strings.TrimSpace(pkg.Metadata.Titles[0].Value)
		meta.TitleShort = meta.Title
	}
	if len(pkg.Metadata.Creators) > 0 {
		c1 := pkg.Metadata.Creators[0]
		meta.Creator1 = strings.TrimSpace(c1.Value)
		meta.Creator1Role = firstNonEmpty(c1.Role, refinesRole[c1.ID], "aut")
	}
	if len(pkg.Metadata.Creators) > 1 {
		c2 := pkg.Metadata.Creators[1]
		meta.Creator2 = strings.TrimSpace(c2.Value)
		meta.Creator2Role = firstNonEmpty(c2.Role, refinesRole[c2.ID], "aut")
	}
	if len(pkg.Metadata.Contributors) > 0 {
		ct := pkg.Metadata.Contributors[0]
		meta.Contributor1 = strings.TrimSpace(ct.Value)
		meta.Contributor1Role = firstNonEmpty(ct.Role, refinesRole[ct.ID], "edt")
	}
	if len(pkg.Metadata.Subjects) > 0 {
		var subs []string
		for _, s := range pkg.Metadata.Subjects {
			if v := strings.TrimSpace(s.Value); v != "" {
				subs = append(subs, v)
			}
		}
		meta.Subject = strings.Join(subs, ", ")
	}
	if len(pkg.Metadata.Publishers) > 0 {
		meta.Publisher = strings.TrimSpace(pkg.Metadata.Publishers[0].Value)
	}
	if len(pkg.Metadata.Languages) > 0 && strings.TrimSpace(pkg.Metadata.Languages[0].Value) != "" {
		meta.Language = strings.TrimSpace(pkg.Metadata.Languages[0].Value)
	}
	if len(pkg.Metadata.Rights) > 0 && strings.TrimSpace(pkg.Metadata.Rights[0].Value) != "" {
		meta.Rights = strings.TrimSpace(pkg.Metadata.Rights[0].Value)
	}
	if len(pkg.Metadata.Dates) > 0 {
		meta.Date = strings.TrimSpace(pkg.Metadata.Dates[0].Value)
	}
	if len(pkg.Metadata.Descriptions) > 0 {
		meta.Description = strings.TrimSpace(pkg.Metadata.Descriptions[0].Value)
	}
	for _, id := range pkg.Metadata.Identifiers {
		val := strings.TrimSpace(id.Value)
		low := strings.ToLower(val)
		if strings.Contains(low, "isbn") || strings.EqualFold(id.Scheme, "ISBN") || reISBNLike.MatchString(val) {
			meta.ISBN = strings.TrimPrefix(strings.TrimPrefix(val, "urn:isbn:"), "URN:ISBN:")
			break
		}
	}

	// Manifest indexing + detect real asset folders (styles, images, fonts, media), cover, nav, ncx
	byID := make(map[string]opfManifestItem, len(pkg.Manifest.Items))
	var navHref, ncxHref string
	cssFolderSet, imgFolderSet, fontFolderSet, mediaFolderSet := false, false, false, false

	for _, it := range pkg.Manifest.Items {
		it.Href = decodeHref(it.Href)
		byID[it.ID] = it
		props := " " + strings.ToLower(it.Properties) + " "
		mt := strings.ToLower(it.MediaType)
		dir := path.Dir(it.Href)
		if dir == "." {
			dir = ""
		}

		if strings.Contains(props, " nav ") {
			navHref = it.Href
			meta.NavDocFile = it.Href
		}
		if mt == "application/x-dtbncx+xml" || (pkg.Spine.TOC != "" && it.ID == pkg.Spine.TOC) {
			ncxHref = it.Href
		}
		if strings.Contains(props, " cover-image ") || (coverID != "" && it.ID == coverID) {
			meta.EpubCover = path.Base(it.Href)
			if dir != "" && !imgFolderSet {
				meta.ImagesFolder = dir
				imgFolderSet = true
			}
		}
		if mt == "text/css" && dir != "" && !cssFolderSet {
			meta.CSSFolder = dir
			cssFolderSet = true
		}
		if strings.HasPrefix(mt, "image/") && dir != "" && !imgFolderSet {
			meta.ImagesFolder = dir
			imgFolderSet = true
		}
		if (strings.Contains(mt, "font") || strings.HasSuffix(strings.ToLower(it.Href), ".ttf") || strings.HasSuffix(strings.ToLower(it.Href), ".otf") || strings.HasSuffix(strings.ToLower(it.Href), ".woff2")) && dir != "" && !fontFolderSet {
			meta.FontsFolder = dir
			fontFolderSet = true
		}
		if (strings.HasPrefix(mt, "audio/") || strings.HasPrefix(mt, "video/")) && dir != "" && !mediaFolderSet {
			meta.PlaybackFolder = dir
			mediaFolderSet = true
		}
	}
	meta.EnableNcx = FlexBool(ncxHref != "" || meta.IsEPUB2())

	// Guide / landmarks
	for _, ref := range pkg.Guide.References {
		href := decodeHref(ref.Href)
		switch strings.ToLower(strings.TrimSpace(ref.Type)) {
		case "cover":
			meta.FrontCoverFile = href
			meta.FrontCoverPage = firstNonEmpty(ref.Title, "Front Cover")
		case "toc":
			meta.TocFile = href
			meta.TocPage = firstNonEmpty(ref.Title, "Contents")
		case "text", "bodymatter", "start":
			meta.StartReadingFile = href
			meta.StartReadingPage = firstNonEmpty(ref.Title, "Start Reading")
		}
	}

	// Parse TOC hierarchy from nav.xhtml (EPUB 3) or toc.ncx (EPUB 2)
	resolveInArchive := func(rel string) []byte {
		if rel == "" {
			return nil
		}
		full := rel
		if containerFolder != "." && containerFolder != "" {
			full = path.Clean(path.Join(containerFolder, rel))
		}
		return fileMap[full]
	}

	var tocPages []Page
	if navHref != "" {
		if navBytes := resolveInArchive(navHref); len(navBytes) > 0 {
			tocPages = parseNavXHTMLPages(navBytes, path.Dir(navHref))
		}
	}
	if len(tocPages) == 0 && ncxHref != "" {
		if ncxBytes := resolveInArchive(ncxHref); len(ncxBytes) > 0 {
			tocPages = parseNCXPages(ncxBytes, path.Dir(ncxHref))
		}
	}

	// Index TOC entries by base filename so we merge Spine order + nested TOC subheadings without losing any chapter!
	tocByFile := make(map[string]Page)
	for _, tp := range tocPages {
		base := strings.SplitN(tp.FileName, "#", 2)[0]
		if existing, ok := tocByFile[base]; ok {
			// Same file has multiple top-level fragment entries — fold additional ones as subheadings
			if strings.Contains(tp.FileName, "#") {
				existing.Subheadings = append(existing.Subheadings, tp)
				tocByFile[base] = existing
			}
		} else {
			tocByFile[base] = tp
		}
	}

	usedFiles := make(map[string]bool)
	for _, ref := range pkg.Spine.Itemrefs {
		it, ok := byID[ref.IDRef]
		if !ok || it.Href == "" {
			continue
		}
		if navHref != "" && it.Href == navHref && strings.EqualFold(ref.Linear, "no") {
			continue
		}
		usedFiles[it.Href] = true
		if tp, found := tocByFile[it.Href]; found {
			if strings.Contains(strings.ToLower(it.Href), "cover") || it.Href == meta.FrontCoverFile {
				tp.Type = "cover"
			}
			meta.Pages = append(meta.Pages, tp)
		} else {
			label := strings.TrimSuffix(path.Base(it.Href), path.Ext(it.Href))
			pg := Page{PageName: label, FileName: it.Href}
			if strings.Contains(strings.ToLower(it.Href), "cover") || it.Href == meta.FrontCoverFile {
				pg.Type = "cover"
			}
			meta.Pages = append(meta.Pages, pg)
		}
	}
	// If spine was empty, fall back directly to TOC pages
	if len(meta.Pages) == 0 && len(tocPages) > 0 {
		meta.Pages = tocPages
	}

	meta.ApplyDefaults()
	return meta
}

var reISBNLike = regexp.MustCompile(`(?i)^(?:97[89][- ]?)?\d{1,5}[- ]?\d{1,7}[- ]?\d{1,7}[- ]?[\dX]$`)

func firstNonEmpty(vals ...string) string {
	for _, v := range vals {
		if t := strings.TrimSpace(v); t != "" {
			return t
		}
	}
	return ""
}

func resolveRelToContainer(baseDir, href string) string {
	href = decodeHref(href)
	if href == "" {
		return ""
	}
	parts := strings.SplitN(href, "#", 2)
	filePart := parts[0]
	if baseDir != "" && baseDir != "." {
		filePart = path.Clean(path.Join(baseDir, filePart))
	} else {
		filePart = path.Clean(filePart)
	}
	if len(parts) == 2 && parts[1] != "" {
		return filePart + "#" + parts[1]
	}
	return filePart
}

// parseNCXPages extracts recursive Page/Subheadings from EPUB 2 toc.ncx.
func parseNCXPages(data []byte, ncxDir string) []Page {
	type ncxPoint struct {
		Text      string     `xml:"navLabel>text"`
		Content   struct {
			Src string `xml:"src,attr"`
		} `xml:"content"`
		NavPoints []ncxPoint `xml:"navPoint"`
	}
	type ncxDoc struct {
		NavPoints []ncxPoint `xml:"navMap>navPoint"`
	}
	var doc ncxDoc
	if err := xml.Unmarshal(data, &doc); err != nil {
		return nil
	}
	var conv func(pts []ncxPoint) []Page
	conv = func(pts []ncxPoint) []Page {
		out := make([]Page, 0, len(pts))
		for _, pt := range pts {
			href := resolveRelToContainer(ncxDir, pt.Content.Src)
			label := strings.TrimSpace(pt.Text)
			if href == "" && label == "" {
				continue
			}
			p := Page{
				PageName: label,
				FileName: href,
			}
			if len(pt.NavPoints) > 0 {
				p.Subheadings = conv(pt.NavPoints)
			}
			out = append(out, p)
		}
		return out
	}
	return conv(doc.NavPoints)
}

// parseNavXHTMLPages extracts recursive Page/Subheadings from EPUB 3 <nav epub:type="toc"> lists.
func parseNavXHTMLPages(data []byte, navDir string) []Page {
	dec := xml.NewDecoder(strings.NewReader(string(data)))
	dec.Strict = false
	dec.AutoClose = xml.HTMLAutoClose
	dec.Entity = xml.HTMLEntity

	inTocNav := false
	navDepth := 0
	var stack []*Page
	var roots []Page
	var curAnchorHref string
	var curAnchorText strings.Builder
	inAnchor := false

	for {
		tok, err := dec.Token()
		if err != nil {
			break
		}
		switch t := tok.(type) {
		case xml.StartElement:
			local := strings.ToLower(t.Name.Local)
			if local == "nav" {
				if inTocNav {
					navDepth++
				} else {
					for _, a := range t.Attr {
						if strings.ToLower(a.Name.Local) == "type" && strings.Contains(strings.ToLower(a.Value), "toc") {
							inTocNav = true
							navDepth = 1
							break
						}
					}
				}
			} else if inTocNav {
				switch local {
				case "li":
					stack = append(stack, &Page{})
				case "a":
					inAnchor = true
					curAnchorText.Reset()
					curAnchorHref = ""
					for _, a := range t.Attr {
						if strings.ToLower(a.Name.Local) == "href" {
							curAnchorHref = a.Value
							break
						}
					}
				}
			}
		case xml.CharData:
			if inTocNav && inAnchor {
				curAnchorText.Write(t)
			}
		case xml.EndElement:
			local := strings.ToLower(t.Name.Local)
			if inTocNav {
				switch local {
				case "nav":
					navDepth--
					if navDepth <= 0 {
						inTocNav = false
					}
				case "a":
					if inAnchor && len(stack) > 0 {
						top := stack[len(stack)-1]
						if top.FileName == "" {
							top.FileName = resolveRelToContainer(navDir, curAnchorHref)
							top.PageName = strings.TrimSpace(strings.Join(strings.Fields(curAnchorText.String()), " "))
						}
					}
					inAnchor = false
				case "li":
					if len(stack) > 0 {
						done := stack[len(stack)-1]
						stack = stack[:len(stack)-1]
						if done.FileName != "" || done.PageName != "" || len(done.Subheadings) > 0 {
							if len(stack) > 0 {
								parent := stack[len(stack)-1]
								parent.Subheadings = append(parent.Subheadings, *done)
							} else {
								roots = append(roots, *done)
							}
						}
					}
				}
			}
		}
	}
	return roots
}
