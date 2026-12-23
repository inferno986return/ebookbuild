package docreaders

import (
	"archive/zip"
	"encoding/xml"
	"fmt"
	"io"
	"path"
	"path/filepath"
	"sort"
	"strconv"
	"strings"
	"unicode"
)

// ComicInfo holds optional ComicRack ComicInfo.xml metadata from a CBZ archive.
type ComicInfo struct {
	Title     string `xml:"Title" json:"title"`
	Series    string `xml:"Series" json:"series"`
	Number    string `xml:"Number" json:"number"`
	Writer    string `xml:"Writer" json:"writer"`
	Penciller string `xml:"Penciller" json:"penciller"`
	Publisher string `xml:"Publisher" json:"publisher"`
	Year      string `xml:"Year" json:"year"`
	Summary   string `xml:"Summary" json:"summary"`
}

// CBZPage describes one image page inside a CBZ comic archive.
type CBZPage struct {
	Index    int    `json:"index"` // 1-indexed
	Name     string `json:"name"`
	MimeType string `json:"mimeType"`
	URL      string `json:"url"`
}

// CBZSession keeps an opened CBZ archive's image pages in memory/index for fast random access.
type CBZSession struct {
	FilePath  string
	FileName  string
	SizeBytes int64
	Meta      ComicInfo
	Pages     []cbzEntry
}

type cbzEntry struct {
	name     string
	mimeType string
	data     []byte
}

func imageMime(ext string) string {
	switch strings.ToLower(ext) {
	case ".jpg", ".jpeg":
		return "image/jpeg"
	case ".png":
		return "image/png"
	case ".webp":
		return "image/webp"
	case ".gif":
		return "image/gif"
	case ".avif":
		return "image/avif"
	case ".bmp":
		return "image/bmp"
	}
	return ""
}

// naturalLess sorts "page2.jpg" before "page10.jpg" properly.
func naturalLess(a, b string) bool {
	al := strings.ToLower(a)
	bl := strings.ToLower(b)
	ia, ib := 0, 0
	for ia < len(al) && ib < len(bl) {
		ra, rb := rune(al[ia]), rune(bl[ib])
		if unicode.IsDigit(ra) && unicode.IsDigit(rb) {
			sa, sb := ia, ib
			for ia < len(al) && unicode.IsDigit(rune(al[ia])) {
				ia++
			}
			for ib < len(bl) && unicode.IsDigit(rune(bl[ib])) {
				ib++
			}
			na, _ := strconv.Atoi(al[sa:ia])
			nb, _ := strconv.Atoi(bl[sb:ib])
			if na != nb {
				return na < nb
			}
			continue
		}
		if ra != rb {
			return ra < rb
		}
		ia++
		ib++
	}
	return len(al) < len(bl)
}

// OpenCBZ opens a .cbz (ZIP comic archive) in pure Go and extracts ComicInfo.xml + naturally-sorted pages.
func OpenCBZ(filePath string) (*CBZSession, error) {
	absPath, err := filepath.Abs(filePath)
	if err != nil {
		return nil, err
	}
	zr, err := zip.OpenReader(absPath)
	if err != nil {
		return nil, fmt.Errorf("open CBZ archive: %w (for RAR .cbr archives, convert/rename to ZIP .cbz)", err)
	}
	defer zr.Close()

	sess := &CBZSession{
		FilePath: absPath,
		FileName: filepath.Base(absPath),
		Pages:    make([]cbzEntry, 0),
	}
	var totalSize int64
	for _, f := range zr.File {
		if f.FileInfo().IsDir() {
			continue
		}
		clean := path.Clean(filepath.ToSlash(f.Name))
		if strings.HasPrefix(clean, "__MACOSX/") || strings.HasPrefix(path.Base(clean), ".") {
			continue
		}
		if strings.EqualFold(path.Base(clean), "ComicInfo.xml") {
			if rc, rerr := f.Open(); rerr == nil {
				raw, _ := io.ReadAll(io.LimitReader(rc, 256*1024))
				rc.Close()
				_ = xml.Unmarshal(raw, &sess.Meta)
			}
			continue
		}
		mt := imageMime(path.Ext(clean))
		if mt == "" {
			continue
		}
		rc, rerr := f.Open()
		if rerr != nil {
			continue
		}
		raw, _ := io.ReadAll(rc)
		rc.Close()
		totalSize += int64(len(raw))
		sess.Pages = append(sess.Pages, cbzEntry{name: clean, mimeType: mt, data: raw})
	}
	if len(sess.Pages) == 0 {
		return nil, fmt.Errorf("no image pages found inside %s", filepath.Base(absPath))
	}
	sort.Slice(sess.Pages, func(i, j int) bool {
		return naturalLess(sess.Pages[i].name, sess.Pages[j].name)
	})
	sess.SizeBytes = totalSize
	if sess.Meta.Title == "" {
		sess.Meta.Title = strings.TrimSuffix(sess.FileName, filepath.Ext(sess.FileName))
	}
	return sess, nil
}

// PageData returns the image bytes and MIME type for a 1-indexed page.
func (s *CBZSession) PageData(pageNum int) ([]byte, string, bool) {
	if s == nil || pageNum < 1 || pageNum > len(s.Pages) {
		return nil, "", false
	}
	e := s.Pages[pageNum-1]
	return e.data, e.mimeType, true
}
