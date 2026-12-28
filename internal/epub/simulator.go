package epub

import (
	"fmt"
	"io/fs"
	"os"
	"path"
	"path/filepath"
	"strings"
)

// OpenProjectAsLiveBook loads an open Ebookbuild Studio project directly from disk as a
// live ReaderBook (EPUB Simulator) WITHOUT compiling a .epub ZIP archive!
// Chapters, nested subheadings TOC, Landmarks, CSS, images, and embedded fonts are served
// straight from the project's container directory so edits can be tested instantly.
func OpenProjectAsLiveBook(projectDir string) (*ReaderBook, error) {
	if strings.TrimSpace(projectDir) == "" {
		return nil, fmt.Errorf("no project folder open")
	}
	meta, err := LoadMetadata(projectDir)
	if err != nil {
		// Fall back to scanning container folder even if metadata.json hasn't been created yet
		meta = &Metadata{
			Title:           filepath.Base(projectDir),
			ContainerFolder: "OEBPS",
			Language:        "en",
			EpubVersion:     "3.3",
		}
		meta.ApplyDefaults()
	}

	contentDir := meta.ResolveContainerDir(projectDir)
	if st, serr := os.Stat(contentDir); serr != nil || !st.IsDir() {
		contentDir = projectDir
	}
	opfDir := strings.Trim(filepath.ToSlash(meta.ContainerFolder), "/")
	if opfDir == "." {
		opfDir = ""
	}

	book := &ReaderBook{
		FilePath: projectDir,
		FileName: "[Live Simulator] " + meta.Title,
		Title:    meta.Title + " (Live Simulator)",
		Author:   meta.PrimaryAuthor(),
		Language: meta.Language,
		Version:  string(meta.EpubVersion),
		OPFDir:   opfDir,
		Files:    make(map[string][]byte),
		LiveDir:  contentDir,
	}

	// Snapshot readable files from contentDir into Files map (also backed by LiveDir on disk!)
	_ = filepath.WalkDir(contentDir, func(p string, d fs.DirEntry, werr error) error {
		if werr != nil || d.IsDir() {
			return nil
		}
		rel, rerr := filepath.Rel(contentDir, p)
		if rerr != nil {
			return nil
		}
		relSlash := filepath.ToSlash(rel)
		archPath := relSlash
		if opfDir != "" {
			archPath = path.Join(opfDir, relSlash)
		}
		if info, ierr := d.Info(); ierr == nil && info.Size() <= 25*1024*1024 {
			if raw, oerr := os.ReadFile(p); oerr == nil {
				book.Files[archPath] = raw
			}
		}
		return nil
	})

	toArchHref := func(fn string) (string, string) {
		parts := strings.SplitN(strings.TrimSpace(fn), "#", 2)
		base := strings.TrimPrefix(path.Clean("/"+filepath.ToSlash(parts[0])), "/")
		frag := ""
		if len(parts) == 2 {
			frag = parts[1]
		}
		if opfDir != "" && !strings.HasPrefix(strings.ToLower(base), strings.ToLower(opfDir)+"/") {
			base = path.Join(opfDir, base)
		}
		return base, frag
	}

	spineIdxByHref := map[string]int{}
	stripInlineTags := func(s string) string {
		s = strings.ReplaceAll(s, "<i>", "")
		s = strings.ReplaceAll(s, "</i>", "")
		s = strings.ReplaceAll(s, "<em>", "")
		s = strings.ReplaceAll(s, "</em>", "")
		return strings.TrimSpace(s)
	}

	// Build Chapters from metadata.json pages (or discovered .xhtml/.html files if empty)
	for _, pg := range meta.Pages {
		href, _ := toArchHref(pg.FileName)
		if href == "" {
			continue
		}
		low := strings.ToLower(href)
		if _, exists := spineIdxByHref[low]; exists {
			continue
		}
		idx := len(book.Chapters)
		spineIdxByHref[low] = idx
		book.Chapters = append(book.Chapters, ReaderChapter{
			Index: idx,
			ID:    fmt.Sprintf("sim-ch-%d", idx+1),
			Href:  href,
			Title: stripInlineTags(pg.PageName),
		})
	}
	if len(book.Chapters) == 0 {
		for archPath := range book.Files {
			low := strings.ToLower(archPath)
			if strings.HasSuffix(low, ".xhtml") || strings.HasSuffix(low, ".html") || strings.HasSuffix(low, ".htm") {
				if strings.HasSuffix(low, "nav.xhtml") {
					continue
				}
				idx := len(book.Chapters)
				spineIdxByHref[low] = idx
				book.Chapters = append(book.Chapters, ReaderChapter{
					Index: idx,
					ID:    fmt.Sprintf("sim-ch-%d", idx+1),
					Href:  archPath,
					Title: strings.TrimSuffix(path.Base(archPath), path.Ext(archPath)),
				})
			}
		}
	}
	if len(book.Chapters) == 0 {
		return nil, fmt.Errorf("no XHTML/HTML chapters found in %s", contentDir)
	}

	// Build recursive TOC preserving all nested subheadings & #fragment anchors
	var buildTOC func(pages []Page, depth int) []ReaderTOCItem
	buildTOC = func(pages []Page, depth int) []ReaderTOCItem {
		out := make([]ReaderTOCItem, 0, len(pages))
		for _, pg := range pages {
			href, frag := toArchHref(pg.FileName)
			chIdx := -1
			if idx, ok := spineIdxByHref[strings.ToLower(href)]; ok {
				chIdx = idx
			}
			item := ReaderTOCItem{
				Title:        stripInlineTags(pg.PageName),
				Href:         href,
				Fragment:     frag,
				ChapterIndex: chIdx,
				Depth:        depth,
			}
			if len(pg.Subheadings) > 0 {
				item.Children = buildTOC(pg.Subheadings, depth+1)
			}
			out = append(out, item)
		}
		return out
	}
	book.TOC = buildTOC(meta.Pages, 0)

	// Build Landmarks from metadata.json <guide> fields
	addLM := func(lType, title, fn string) {
		if strings.TrimSpace(fn) == "" {
			return
		}
		href, frag := toArchHref(fn)
		chIdx := -1
		if idx, ok := spineIdxByHref[strings.ToLower(href)]; ok {
			chIdx = idx
		}
		book.Landmarks = append(book.Landmarks, ReaderLandmark{
			Type:         lType,
			Title:        title,
			Href:         href,
			Fragment:     frag,
			ChapterIndex: chIdx,
		})
	}
	addLM("cover", firstNonEmpty(meta.FrontCoverPage, "Front Cover"), meta.FrontCoverFile)
	addLM("toc", firstNonEmpty(meta.TocPage, "Contents"), meta.TocFile)
	addLM("bodymatter", firstNonEmpty(meta.StartReadingPage, "Start Reading"), meta.StartReadingFile)

	return book, nil
}
