package epub

import (
	"archive/zip"
	"bytes"
	"encoding/xml"
	"fmt"
	"io"
	"mime"
	"net/url"
	"os"
	"path"
	"path/filepath"
	"strings"
)

// ReaderChapter represents one spine document in an opened EPUB archive.
type ReaderChapter struct {
	Index int    `json:"index"`
	ID    string `json:"id"`
	Href  string `json:"href"`  // full archive path e.g. OEBPS/chapter1.xhtml
	Title string `json:"title"` // best title from Nav/NCX or filename
}

// ReaderTOCItem represents a hierarchical, arbitrarily nested Table of Contents entry.
type ReaderTOCItem struct {
	Title        string          `json:"title"`
	Href         string          `json:"href"`         // archive path without fragment
	Fragment     string          `json:"fragment"`     // optional anchor id without '#'
	ChapterIndex int             `json:"chapterIndex"` // resolved spine index (-1 if not in spine)
	Depth        int             `json:"depth"`        // 0-based nesting depth for indentation
	Children     []ReaderTOCItem `json:"children,omitempty"`
}

// ReaderLandmark represents an EPUB 3 landmark or EPUB 2 OPF <guide> jump point.
type ReaderLandmark struct {
	Type         string `json:"type"`         // cover, toc, bodymatter, text, titlepage, etc.
	Title        string `json:"title"`
	Href         string `json:"href"`
	Fragment     string `json:"fragment"`
	ChapterIndex int    `json:"chapterIndex"`
}

// ReaderBook holds parsed metadata, spine, nested TOC, and landmarks for the built-in EPUB Reader.
type ReaderBook struct {
	SessionID string            `json:"sessionId"`
	FilePath  string            `json:"filePath"`
	FileName  string            `json:"fileName"`
	Title     string            `json:"title"`
	Author    string            `json:"author"`
	Language  string            `json:"language"`
	Version   string            `json:"version"`
	OPFDir    string            `json:"opfDir"`
	Chapters  []ReaderChapter   `json:"chapters"`
	TOC       []ReaderTOCItem   `json:"toc"`
	Landmarks []ReaderLandmark  `json:"landmarks"`
	Files     map[string][]byte `json:"-"`
	LiveDir   string            `json:"-"` // Optional live project container dir for zero-compile EPUB Simulator
}

// LookupFile returns an archive entry (reading live from disk first when LiveDir is set in EPUB Simulator mode),
// with case-insensitive fallback so embedded fonts & CSS always resolve cleanly.
func (b *ReaderBook) LookupFile(href string) ([]byte, string, bool) {
	if b == nil {
		return nil, "", false
	}
	clean := path.Clean(strings.TrimPrefix(filepath.ToSlash(href), "/"))
	if b.LiveDir != "" {
		rel := clean
		if b.OPFDir != "" && strings.HasPrefix(strings.ToLower(rel), strings.ToLower(b.OPFDir)+"/") {
			rel = rel[len(b.OPFDir)+1:]
		}
		candidates := []string{
			filepath.Join(b.LiveDir, filepath.FromSlash(rel)),
			filepath.Join(b.LiveDir, filepath.FromSlash(clean)),
		}
		if b.FilePath != "" {
			candidates = append(candidates,
				filepath.Join(b.FilePath, filepath.FromSlash(rel)),
				filepath.Join(b.FilePath, filepath.FromSlash(clean)),
				filepath.Join(b.FilePath, "fonts", filepath.Base(clean)),
				filepath.Join(b.LiveDir, "fonts", filepath.Base(clean)),
			)
		}
		for _, diskPath := range candidates {
			cleaned := filepath.Clean(diskPath)
			if raw, err := os.ReadFile(cleaned); err == nil {
				return raw, clean, true
			}
		}
	}
	if data, ok := b.Files[clean]; ok {
		return data, clean, true
	}
	lower := strings.ToLower(clean)
	for k, data := range b.Files {
		if strings.ToLower(k) == lower {
			return data, k, true
		}
	}
	// Fallback: match by basename for @font-face / stylesheet relative path variations (e.g. ../fonts/Font.ttf vs fonts/Font.ttf)
	baseLower := strings.ToLower(path.Base(clean))
	if baseLower != "" && baseLower != "." {
		for k, data := range b.Files {
			if strings.ToLower(path.Base(k)) == baseLower {
				return data, k, true
			}
		}
	}
	return nil, "", false
}

type opfReaderDoc struct {
	Version  string `xml:"version,attr"`
	Metadata struct {
		Title    []string `xml:"title"`
		Creator  []string `xml:"creator"`
		Language []string `xml:"language"`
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

type ncxReaderDoc struct {
	NavPoints []ncxNavPoint `xml:"navMap>navPoint"`
}

type ncxNavPoint struct {
	Label   string `xml:"navLabel>text"`
	Content struct {
		Src string `xml:"src,attr"`
	} `xml:"content"`
	Children []ncxNavPoint `xml:"navPoint"`
}

// OpenEPUBForReading loads an .epub file into memory for fast 1/2-page reading with nested TOC & landmarks.
func OpenEPUBForReading(sessionID, epubPath string) (*ReaderBook, error) {
	zr, err := zip.OpenReader(epubPath)
	if err != nil {
		return nil, fmt.Errorf("open epub: %w", err)
	}
	defer zr.Close()

	files := make(map[string][]byte, len(zr.File))
	for _, f := range zr.File {
		if f.FileInfo().IsDir() {
			continue
		}
		rc, err := f.Open()
		if err != nil {
			continue
		}
		data, err := io.ReadAll(rc)
		rc.Close()
		if err == nil {
			files[path.Clean(filepath.ToSlash(f.Name))] = data
		}
	}

	cBytes, ok := files["META-INF/container.xml"]
	if !ok {
		return nil, fmt.Errorf("EPUB missing META-INF/container.xml")
	}
	var cdoc containerDoc
	if err := xml.Unmarshal(cBytes, &cdoc); err != nil || len(cdoc.Rootfiles) == 0 {
		return nil, fmt.Errorf("invalid META-INF/container.xml")
	}
	opfPath := path.Clean(cdoc.Rootfiles[0].FullPath)
	opfBytes, ok := files[opfPath]
	if !ok {
		return nil, fmt.Errorf("EPUB OPF %q not found", opfPath)
	}

	var opf opfReaderDoc
	if err := unmarshalXMLPermissive(opfBytes, &opf); err != nil {
		return nil, fmt.Errorf("parse OPF: %w", err)
	}

	opfDir := path.Dir(opfPath)
	if opfDir == "." {
		opfDir = ""
	}

	// Graceful DRM degradation: if this EPUB is encrypted with Adobe ADEPT, Readium LCP,
	// Apple FairPlay, Kobo, or B&N DRM, present a clean, dignified DRM notice chapter instead
	// of garbled AES ciphertext or XML parser crashes.
	drmInfo := DetectDRMFromBytes(files)
	if drmInfo.HasDRM {
		title := firstOr(opf.Metadata.Title, strings.TrimSuffix(filepath.Base(epubPath), filepath.Ext(epubPath)))
		author := firstOr(opf.Metadata.Creator, "")
		noticeHref := "__studio_drm_notice__.xhtml"
		noticeBytes := BuildDRMNoticeXHTML(title, author, drmInfo)
		return &ReaderBook{
			SessionID: sessionID,
			FilePath:  epubPath,
			FileName:  filepath.Base(epubPath),
			Title:     title,
			Author:    author,
			Language:  firstOr(opf.Metadata.Language, "en"),
			Version:   opf.Version,
			OPFDir:    opfDir,
			Chapters: []ReaderChapter{
				{Index: 0, ID: "drm-notice", Href: noticeHref, Title: "🔒 " + drmInfo.Scheme},
			},
			TOC: []ReaderTOCItem{
				{Title: "🔒 " + drmInfo.Scheme, Href: noticeHref, ChapterIndex: 0, Depth: 0},
			},
			Landmarks: []ReaderLandmark{},
			Files:     map[string][]byte{noticeHref: noticeBytes},
		}, nil
	}

	hrefByID := make(map[string]string, len(opf.Manifest.Items))
	ncxHref := ""
	navHref := ""
	for _, it := range opf.Manifest.Items {
		full := joinArchivePath(opfDir, it.Href)
		hrefByID[it.ID] = full
		if it.MediaType == "application/x-dtbncx+xml" || strings.HasSuffix(strings.ToLower(it.Href), ".ncx") {
			ncxHref = full
		}
		for _, prop := range strings.Fields(it.Properties) {
			if prop == "nav" {
				navHref = full
			}
		}
	}

	book := &ReaderBook{
		SessionID: sessionID,
		FilePath:  epubPath,
		FileName:  filepath.Base(epubPath),
		Title:     firstOr(opf.Metadata.Title, strings.TrimSuffix(filepath.Base(epubPath), filepath.Ext(epubPath))),
		Author:    firstOr(opf.Metadata.Creator, ""),
		Language:  firstOr(opf.Metadata.Language, "en"),
		Version:   opf.Version,
		OPFDir:    opfDir,
		Chapters:  make([]ReaderChapter, 0, len(opf.Spine.Items)),
		TOC:       make([]ReaderTOCItem, 0),
		Landmarks: make([]ReaderLandmark, 0),
		Files:     files,
	}

	chapterIdxByHref := make(map[string]int)
	for _, ref := range opf.Spine.Items {
		href, ok := hrefByID[ref.IDRef]
		if !ok {
			continue
		}
		if _, exists := files[href]; !exists {
			continue
		}
		idx := len(book.Chapters)
		chapterIdxByHref[href] = idx
		book.Chapters = append(book.Chapters, ReaderChapter{
			Index: idx,
			ID:    ref.IDRef,
			Href:  href,
			Title: strings.TrimSuffix(path.Base(href), path.Ext(href)),
		})
	}

	resolveIndex := func(href string) int {
		if idx, ok := chapterIdxByHref[href]; ok {
			return idx
		}
		lower := strings.ToLower(href)
		for k, idx := range chapterIdxByHref {
			if strings.ToLower(k) == lower {
				return idx
			}
		}
		// Ensure non-spine nav/cover target is still navigable if present in archive
		if _, canonical, exists := book.LookupFile(href); exists {
			if idx, ok := chapterIdxByHref[canonical]; ok {
				return idx
			}
			idx := len(book.Chapters)
			chapterIdxByHref[canonical] = idx
			book.Chapters = append(book.Chapters, ReaderChapter{
				Index: idx,
				ID:    "extra-" + path.Base(canonical),
				Href:  canonical,
				Title: strings.TrimSuffix(path.Base(canonical), path.Ext(canonical)),
			})
			return idx
		}
		return -1
	}

	// 1. Parse EPUB 3 nav.xhtml (both nested TOC and landmarks)
	if navHref != "" {
		if navBytes, _, ok := book.LookupFile(navHref); ok {
			navDir := path.Dir(navHref)
			if navDir == "." {
				navDir = ""
			}
			tocItems, landmarks := parseNavDocument(navBytes, navDir, resolveIndex)
			if len(tocItems) > 0 {
				book.TOC = tocItems
			}
			if len(landmarks) > 0 {
				book.Landmarks = append(book.Landmarks, landmarks...)
			}
		}
	}

	// 2. Parse EPUB 2 toc.ncx as fallback (or if NCX has a richer nested TOC than nav.xhtml)
	if ncxHref != "" {
		if ncxBytes, _, ok := book.LookupFile(ncxHref); ok {
			ncxDir := path.Dir(ncxHref)
			if ncxDir == "." {
				ncxDir = ""
			}
			var ncx ncxReaderDoc
			if err := xml.Unmarshal(ncxBytes, &ncx); err == nil {
				var convert func(pts []ncxNavPoint, depth int) []ReaderTOCItem
				convert = func(pts []ncxNavPoint, depth int) []ReaderTOCItem {
					out := make([]ReaderTOCItem, 0, len(pts))
					for _, pt := range pts {
						rawHref, frag := splitHrefFragment(pt.Content.Src)
						fullHref := joinArchivePath(ncxDir, rawHref)
						item := ReaderTOCItem{
							Title:        strings.Join(strings.Fields(pt.Label), " "),
							Href:         fullHref,
							Fragment:     frag,
							ChapterIndex: resolveIndex(fullHref),
							Depth:        depth,
						}
						if len(pt.Children) > 0 {
							item.Children = convert(pt.Children, depth+1)
						}
						if item.Title != "" || len(item.Children) > 0 {
							out = append(out, item)
						}
					}
					return out
				}
				ncxTOC := convert(ncx.NavPoints, 0)
				if len(book.TOC) == 0 || (len(book.TOC) <= 1 && countTOCItems(ncxTOC) > countTOCItems(book.TOC)) {
					book.TOC = ncxTOC
				}
			}
		}
	}

	// 3. Parse EPUB 2 OPF <guide> references into landmarks if not already present
	seenLandmark := make(map[string]bool)
	for _, lm := range book.Landmarks {
		seenLandmark[strings.ToLower(lm.Type)+"|"+lm.Href] = true
	}
	for _, ref := range opf.Guide.References {
		rawHref, frag := splitHrefFragment(ref.Href)
		fullHref := joinArchivePath(opfDir, rawHref)
		key := strings.ToLower(ref.Type) + "|" + fullHref
		if seenLandmark[key] {
			continue
		}
		seenLandmark[key] = true
		title := strings.TrimSpace(ref.Title)
		if title == "" {
			title = friendlyLandmarkType(ref.Type)
		}
		book.Landmarks = append(book.Landmarks, ReaderLandmark{
			Type:         ref.Type,
			Title:        title,
			Href:         fullHref,
			Fragment:     frag,
			ChapterIndex: resolveIndex(fullHref),
		})
	}

	// 4. Fallback TOC from spine if neither nav.xhtml nor toc.ncx had entries
	if len(book.TOC) == 0 {
		for _, ch := range book.Chapters {
			book.TOC = append(book.TOC, ReaderTOCItem{
				Title:        ch.Title,
				Href:         ch.Href,
				ChapterIndex: ch.Index,
				Depth:        0,
			})
		}
	}

	// Enrich spine chapter titles from TOC top-level/nested entries
	var applyTitles func([]ReaderTOCItem)
	seenTitle := make(map[int]bool)
	applyTitles = func(items []ReaderTOCItem) {
		for _, it := range items {
			if it.ChapterIndex >= 0 && it.ChapterIndex < len(book.Chapters) && it.Title != "" && !seenTitle[it.ChapterIndex] && it.Fragment == "" {
				book.Chapters[it.ChapterIndex].Title = it.Title
				seenTitle[it.ChapterIndex] = true
			}
			if len(it.Children) > 0 {
				applyTitles(it.Children)
			}
		}
	}
	applyTitles(book.TOC)

	return book, nil
}

// parseNavDocument extracts nested <nav epub:type="toc"> items and <nav epub:type="landmarks"> from nav.xhtml.
func parseNavDocument(raw []byte, baseDir string, resolveIndex func(string) int) ([]ReaderTOCItem, []ReaderLandmark) {
	dec := xml.NewDecoder(bytes.NewReader(raw))
	dec.Strict = false
	dec.Entity = xml.HTMLEntity

	var toc []ReaderTOCItem
	var landmarks []ReaderLandmark

	for {
		tok, err := dec.Token()
		if err != nil {
			break
		}
		se, ok := tok.(xml.StartElement)
		if !ok || !strings.EqualFold(se.Name.Local, "nav") {
			continue
		}
		navType := getEpubTypeOrID(se.Attr)
		switch {
		case strings.Contains(navType, "toc"):
			toc = parseNavOL(dec, baseDir, resolveIndex, 0)
		case strings.Contains(navType, "landmarks"):
			landmarks = parseLandmarksNav(dec, baseDir, resolveIndex)
		}
	}
	return toc, landmarks
}

func parseNavOL(dec *xml.Decoder, baseDir string, resolveIndex func(string) int, depth int) []ReaderTOCItem {
	// Advance until first <ol> or </nav>
	for {
		tok, err := dec.Token()
		if err != nil {
			return nil
		}
		switch t := tok.(type) {
		case xml.StartElement:
			if strings.EqualFold(t.Name.Local, "ol") {
				return parseOLItems(dec, baseDir, resolveIndex, depth)
			}
		case xml.EndElement:
			if strings.EqualFold(t.Name.Local, "nav") {
				return nil
			}
		}
	}
}

func parseOLItems(dec *xml.Decoder, baseDir string, resolveIndex func(string) int, depth int) []ReaderTOCItem {
	items := make([]ReaderTOCItem, 0)
	for {
		tok, err := dec.Token()
		if err != nil {
			return items
		}
		switch t := tok.(type) {
		case xml.StartElement:
			if strings.EqualFold(t.Name.Local, "li") {
				if item, ok := parseLIItem(dec, baseDir, resolveIndex, depth); ok {
					items = append(items, item)
				}
			}
		case xml.EndElement:
			if strings.EqualFold(t.Name.Local, "ol") {
				return items
			}
		}
	}
}

func countTOCItems(items []ReaderTOCItem) int {
	total := 0
	for _, it := range items {
		total++
		if len(it.Children) > 0 {
			total += countTOCItems(it.Children)
		}
	}
	return total
}

func parseLIItem(dec *xml.Decoder, baseDir string, resolveIndex func(string) int, depth int) (ReaderTOCItem, bool) {
	var item ReaderTOCItem
	item.Depth = depth
	item.ChapterIndex = -1
	hasAnchor := false
	anchorDepth := 0
	inLabel := false
	labelDepth := 0
	seenSubList := false
	var labelBuf strings.Builder

	for {
		tok, err := dec.Token()
		if err != nil {
			break
		}
		switch t := tok.(type) {
		case xml.StartElement:
			local := strings.ToLower(t.Name.Local)
			if anchorDepth > 0 {
				anchorDepth++
				continue
			}
			if inLabel && local != "ol" {
				labelDepth++
				continue
			}
			switch local {
			case "a":
				if !hasAnchor {
					hasAnchor = true
					anchorDepth = 1
					labelBuf.Reset()
					for _, a := range t.Attr {
						if strings.EqualFold(a.Name.Local, "href") {
							rawHref, frag := splitHrefFragment(a.Value)
							item.Href = joinArchivePath(baseDir, rawHref)
							item.Fragment = frag
							item.ChapterIndex = resolveIndex(item.Href)
						}
					}
				}
			case "span", "p", "em", "strong", "i", "b":
				if !hasAnchor && !seenSubList && !inLabel {
					inLabel = true
					labelDepth = 1
				}
			case "ol":
				seenSubList = true
				children := parseOLItems(dec, baseDir, resolveIndex, depth+1)
				item.Children = append(item.Children, children...)
			}
		case xml.CharData:
			if anchorDepth > 0 || inLabel || (!hasAnchor && !seenSubList) {
				labelBuf.Write(t)
			}
		case xml.EndElement:
			local := strings.ToLower(t.Name.Local)
			if anchorDepth > 0 {
				anchorDepth--
				if anchorDepth == 0 {
					item.Title = strings.Join(strings.Fields(labelBuf.String()), " ")
				}
				continue
			}
			if inLabel {
				labelDepth--
				if labelDepth == 0 {
					if item.Title == "" {
						item.Title = strings.Join(strings.Fields(labelBuf.String()), " ")
					}
					inLabel = false
				}
				continue
			}
			if local == "li" {
				if item.Title == "" {
					item.Title = strings.Join(strings.Fields(labelBuf.String()), " ")
				}
				return item, item.Title != "" || len(item.Children) > 0
			}
		}
	}
	if item.Title == "" {
		item.Title = strings.Join(strings.Fields(labelBuf.String()), " ")
	}
	return item, item.Title != "" || len(item.Children) > 0
}

func parseLandmarksNav(dec *xml.Decoder, baseDir string, resolveIndex func(string) int) []ReaderLandmark {
	out := make([]ReaderLandmark, 0)
	inA := false
	var cur ReaderLandmark
	var label strings.Builder

	for {
		tok, err := dec.Token()
		if err != nil {
			return out
		}
		switch t := tok.(type) {
		case xml.StartElement:
			if strings.EqualFold(t.Name.Local, "a") {
				inA = true
				label.Reset()
				cur = ReaderLandmark{ChapterIndex: -1}
				for _, a := range t.Attr {
					local := strings.ToLower(a.Name.Local)
					if local == "href" {
						rawHref, frag := splitHrefFragment(a.Value)
						cur.Href = joinArchivePath(baseDir, rawHref)
						cur.Fragment = frag
						cur.ChapterIndex = resolveIndex(cur.Href)
					} else if local == "type" {
						cur.Type = a.Value
					}
				}
			}
		case xml.CharData:
			if inA {
				label.Write(t)
			}
		case xml.EndElement:
			if strings.EqualFold(t.Name.Local, "a") && inA {
				cur.Title = strings.Join(strings.Fields(label.String()), " ")
				if cur.Title == "" {
					cur.Title = friendlyLandmarkType(cur.Type)
				}
				if cur.Href != "" {
					out = append(out, cur)
				}
				inA = false
			} else if strings.EqualFold(t.Name.Local, "nav") {
				return out
			}
		}
	}
}

func getEpubTypeOrID(attrs []xml.Attr) string {
	for _, a := range attrs {
		if strings.EqualFold(a.Name.Local, "type") {
			return strings.ToLower(a.Value)
		}
	}
	for _, a := range attrs {
		if strings.EqualFold(a.Name.Local, "id") {
			return strings.ToLower(a.Value)
		}
	}
	return ""
}

func splitHrefFragment(raw string) (string, string) {
	parts := strings.SplitN(strings.TrimSpace(raw), "#", 2)
	if len(parts) == 2 {
		return parts[0], parts[1]
	}
	return parts[0], ""
}

func joinArchivePath(baseDir, href string) string {
	href = strings.TrimSpace(href)
	if href == "" {
		return ""
	}
	if decoded, err := url.PathUnescape(href); err == nil && decoded != "" {
		href = decoded
	}
	if baseDir == "" || baseDir == "." {
		return path.Clean(strings.TrimPrefix(href, "/"))
	}
	return path.Clean(path.Join(baseDir, href))
}

func friendlyLandmarkType(t string) string {
	switch strings.ToLower(strings.TrimSpace(t)) {
	case "cover":
		return "Cover"
	case "toc":
		return "Table of Contents"
	case "bodymatter", "text":
		return "Start Reading"
	case "titlepage":
		return "Title Page"
	case "frontmatter":
		return "Front Matter"
	case "backmatter":
		return "Back Matter"
	case "index":
		return "Index"
	default:
		if t == "" {
			return "Landmark"
		}
		return strings.ToUpper(t[:1]) + t[1:]
	}
}

// MimeForArchivePath returns a browser-appropriate MIME type for serving EPUB internal assets.
func MimeForArchivePath(p string) string {
	ext := strings.ToLower(path.Ext(p))
	switch ext {
	case ".xhtml", ".html", ".htm":
		return "text/html; charset=utf-8"
	case ".css":
		return "text/css; charset=utf-8"
	case ".js":
		return "application/javascript; charset=utf-8"
	case ".svg":
		return "image/svg+xml"
	case ".png":
		return "image/png"
	case ".jpg", ".jpeg":
		return "image/jpeg"
	case ".gif":
		return "image/gif"
	case ".webp":
		return "image/webp"
	case ".ttf":
		return "font/ttf"
	case ".otf":
		return "font/otf"
	case ".woff":
		return "font/woff"
	case ".woff2":
		return "font/woff2"
	case ".mp3":
		return "audio/mpeg"
	case ".m4a":
		return "audio/mp4"
	case ".mp4", ".m4v":
		return "video/mp4"
	case ".webm":
		return "video/webm"
	default:
		if mt := mime.TypeByExtension(ext); mt != "" {
			return mt
		}
		return "application/octet-stream"
	}
}

func firstOr(slice []string, fallback string) string {
	for _, s := range slice {
		if t := strings.TrimSpace(s); t != "" {
			return t
		}
	}
	return fallback
}
