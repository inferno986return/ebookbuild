//go:build !windows

package pdfium

import (
	"context"
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"sync"

	"github.com/pdfcpu/pdfcpu/pkg/api"
	"github.com/pdfcpu/pdfcpu/pkg/pdfcpu"
	"github.com/pdfcpu/pdfcpu/pkg/pdfcpu/model"
)

func init() {
	model.ConfigPath = "disable"
}

// Session represents an opened PDF document on non-Windows hosts (uses pdfcpu + pdftoppm/mutool if installed).
type Session struct {
	mu   sync.Mutex
	path string
	info DocInfo
}

func Available() bool {
	if _, err := exec.LookPath("pdftoppm"); err == nil {
		return true
	}
	if _, err := exec.LookPath("mutool"); err == nil {
		return true
	}
	return false
}

func EngineName() string {
	if _, err := exec.LookPath("pdftoppm"); err == nil {
		return "Poppler (pdftoppm) + pdfcpu"
	}
	if _, err := exec.LookPath("mutool"); err == nil {
		return "MuPDF (mutool) + pdfcpu"
	}
	return "pdfcpu Metadata Engine"
}

func convertBookmarks(bms []pdfcpu.Bookmark) []OutlineItem {
	out := make([]OutlineItem, 0, len(bms))
	for _, b := range bms {
		out = append(out, OutlineItem{
			Title:    b.Title,
			Page:     b.PageFrom,
			Children: convertBookmarks(b.Kids),
		})
	}
	return out
}

func Open(filePath, password string) (*Session, error) {
	absPath, err := filepath.Abs(filePath)
	if err != nil {
		return nil, err
	}
	st, err := os.Stat(absPath)
	if err != nil {
		return nil, err
	}
	conf := model.NewDefaultConfiguration()
	if password != "" {
		conf.UserPW = password
		conf.OwnerPW = password
	}
	f, err := os.Open(absPath)
	if err != nil {
		return nil, err
	}
	defer f.Close()

	dims, err := api.PageDims(context.Background(), f, conf)
	if err != nil {
		return nil, err
	}
	pages := make([]PageDim, len(dims))
	for i, d := range dims {
		pages[i] = PageDim{Page: i + 1, WidthPt: d.Width, HeightPt: d.Height}
	}
	_, _ = f.Seek(0, 0)
	bms, _ := api.Bookmarks(context.Background(), f, conf)
	_, _ = f.Seek(0, 0)
	props, _ := api.Properties(context.Background(), f, conf)

	return &Session{
		path: absPath,
		info: DocInfo{
			FilePath:  absPath,
			FileName:  filepath.Base(absPath),
			SizeBytes: st.Size(),
			PageCount: len(pages),
			Engine:    EngineName(),
			Title:     props["Title"],
			Author:    props["Author"],
			Subject:   props["Subject"],
			Creator:   props["Creator"],
			Producer:  props["Producer"],
			Pages:     pages,
			Outline:   convertBookmarks(bms),
		},
	}, nil
}

func (s *Session) Info() DocInfo {
	s.mu.Lock()
	defer s.mu.Unlock()
	return s.info
}

func (s *Session) Close() {}

func (s *Session) RenderPage(pageNum int, targetWidth int, asJPEG bool) ([]byte, string, error) {
	if pageNum < 1 || pageNum > s.info.PageCount {
		return nil, "", fmt.Errorf("page %d out of range", pageNum)
	}
	if p, err := exec.LookPath("pdftoppm"); err == nil {
		flag := "-png"
		mime := "image/png"
		if asJPEG {
			flag = "-jpeg"
			mime = "image/jpeg"
		}
		cmd := exec.Command(p, flag, "-singlefile", "-f", fmt.Sprint(pageNum), "-l", fmt.Sprint(pageNum), "-scale-to-x", fmt.Sprint(targetWidth), "-scale-to-y", "-1", s.path)
		out, err := cmd.Output()
		if err == nil && len(out) > 0 {
			return out, mime, nil
		}
	}
	return nil, "", fmt.Errorf("native PDF page renderer requires Windows PDFium or pdftoppm")
}

func (s *Session) ExtractPageText(pageNum int) (*PageText, error) {
	if p, err := exec.LookPath("pdftotext"); err == nil {
		cmd := exec.Command(p, "-f", fmt.Sprint(pageNum), "-l", fmt.Sprint(pageNum), "-enc", "UTF-8", s.path, "-")
		if out, err := cmd.Output(); err == nil {
			return &PageText{Page: pageNum, Text: strings.TrimSpace(string(out)), Spans: []TextSpan{}}, nil
		}
	}
	return &PageText{Page: pageNum, Spans: []TextSpan{}}, nil
}

func (s *Session) Search(query string, maxHits int) ([]SearchHit, error) {
	return []SearchHit{}, nil
}
