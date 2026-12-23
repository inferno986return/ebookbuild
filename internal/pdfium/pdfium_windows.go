//go:build windows

package pdfium

import (
	"bytes"
	"compress/gzip"
	"crypto/sha256"
	_ "embed"
	"encoding/hex"
	"fmt"
	"image"
	"image/jpeg"
	"image/png"
	"io"
	"os"
	"path/filepath"
	"strings"
	"sync"
	"syscall"
	"unicode/utf16"
	"unsafe"

	"golang.org/x/sys/windows"
)

//go:embed assets/pdfium.dll.gz
var embeddedPDFiumGZ []byte

const (
	fpdfRenderAnnotations = 0x01
	fpdfRenderLCDText     = 0x02
)

var (
	initOnce   sync.Once
	initErr    error
	pdfiumMu   sync.Mutex
	pdfiumDLL  *windows.LazyDLL
	pdfiumPath string

	pInitLibrary        *windows.LazyProc
	pLoadMemDocument    *windows.LazyProc
	pCloseDocument      *windows.LazyProc
	pGetPageCount       *windows.LazyProc
	pGetPageSizeByIndex *windows.LazyProc
	pLoadPage           *windows.LazyProc
	pClosePage          *windows.LazyProc
	pBitmapCreate       *windows.LazyProc
	pBitmapFillRect     *windows.LazyProc
	pRenderPageBitmap   *windows.LazyProc
	pBitmapGetBuffer    *windows.LazyProc
	pBitmapGetStride    *windows.LazyProc
	pBitmapDestroy      *windows.LazyProc
	pTextLoadPage       *windows.LazyProc
	pTextClosePage      *windows.LazyProc
	pTextCountChars     *windows.LazyProc
	pTextGetUnicode     *windows.LazyProc
	pTextGetCharBox     *windows.LazyProc
	pBookmarkFirstChild *windows.LazyProc
	pBookmarkNextSib    *windows.LazyProc
	pBookmarkGetTitle   *windows.LazyProc
	pBookmarkGetDest    *windows.LazyProc
	pDestGetPageIndex   *windows.LazyProc
	pGetMetaText        *windows.LazyProc
)

// Session holds an in-memory PDFium document (zero file locking on Windows, SumatraPDF-style).
type Session struct {
	mu   sync.Mutex
	doc  uintptr
	raw  []byte // must stay alive & pinned while doc is open!
	info DocInfo
}

func resolveDLLPath() (string, error) {
	// 1. Check right next to ebookbuild-studio.exe first (portable override)
	if exe, err := os.Executable(); err == nil {
		cand := filepath.Join(filepath.Dir(exe), "pdfium.dll")
		if _, err := os.Stat(cand); err == nil {
			return cand, nil
		}
	}
	// 2. Unpack embedded gzipped pdfium.dll to cache directory (verified by hash)
	if len(embeddedPDFiumGZ) == 0 {
		return "", fmt.Errorf("embedded pdfium.dll.gz is empty")
	}
	h := sha256.Sum256(embeddedPDFiumGZ)
	tag := hex.EncodeToString(h[:8])
	cacheBase := os.Getenv("LOCALAPPDATA")
	if cacheBase == "" {
		cacheBase = os.TempDir()
	}
	dir := filepath.Join(cacheBase, "EbookbuildStudio", "pdfium-"+tag)
	dllPath := filepath.Join(dir, "pdfium.dll")
	if st, err := os.Stat(dllPath); err == nil && st.Size() > 1024*1024 {
		return dllPath, nil
	}
	if err := os.MkdirAll(dir, 0o755); err != nil {
		return "", err
	}
	gr, err := gzip.NewReader(bytes.NewReader(embeddedPDFiumGZ))
	if err != nil {
		return "", err
	}
	defer gr.Close()
	tmpPath := dllPath + ".tmp"
	f, err := os.Create(tmpPath)
	if err != nil {
		return "", err
	}
	if _, err := io.Copy(f, gr); err != nil {
		f.Close()
		_ = os.Remove(tmpPath)
		return "", err
	}
	if err := f.Close(); err != nil {
		_ = os.Remove(tmpPath)
		return "", err
	}
	if err := os.Rename(tmpPath, dllPath); err != nil {
		_ = os.Remove(tmpPath)
		return "", err
	}
	return dllPath, nil
}

func ensureInit() error {
	initOnce.Do(func() {
		path, err := resolveDLLPath()
		if err != nil {
			initErr = err
			return
		}
		pdfiumPath = path
		dll := windows.NewLazyDLL(path)
		if err := dll.Load(); err != nil {
			initErr = fmt.Errorf("load pdfium.dll (%s): %w", path, err)
			return
		}
		pdfiumDLL = dll
		pInitLibrary = dll.NewProc("FPDF_InitLibrary")
		pLoadMemDocument = dll.NewProc("FPDF_LoadMemDocument")
		pCloseDocument = dll.NewProc("FPDF_CloseDocument")
		pGetPageCount = dll.NewProc("FPDF_GetPageCount")
		pGetPageSizeByIndex = dll.NewProc("FPDF_GetPageSizeByIndex")
		pLoadPage = dll.NewProc("FPDF_LoadPage")
		pClosePage = dll.NewProc("FPDF_ClosePage")
		pBitmapCreate = dll.NewProc("FPDFBitmap_Create")
		pBitmapFillRect = dll.NewProc("FPDFBitmap_FillRect")
		pRenderPageBitmap = dll.NewProc("FPDF_RenderPageBitmap")
		pBitmapGetBuffer = dll.NewProc("FPDFBitmap_GetBuffer")
		pBitmapGetStride = dll.NewProc("FPDFBitmap_GetStride")
		pBitmapDestroy = dll.NewProc("FPDFBitmap_Destroy")
		pTextLoadPage = dll.NewProc("FPDFText_LoadPage")
		pTextClosePage = dll.NewProc("FPDFText_ClosePage")
		pTextCountChars = dll.NewProc("FPDFText_CountChars")
		pTextGetUnicode = dll.NewProc("FPDFText_GetUnicode")
		pTextGetCharBox = dll.NewProc("FPDFText_GetCharBox")
		pBookmarkFirstChild = dll.NewProc("FPDFBookmark_GetFirstChild")
		pBookmarkNextSib = dll.NewProc("FPDFBookmark_GetNextSibling")
		pBookmarkGetTitle = dll.NewProc("FPDFBookmark_GetTitle")
		pBookmarkGetDest = dll.NewProc("FPDFBookmark_GetDest")
		pDestGetPageIndex = dll.NewProc("FPDFDest_GetDestPageIndex")
		pGetMetaText = dll.NewProc("FPDF_GetMetaText")

		_, _, _ = pInitLibrary.Call()
	})
	return initErr
}

// Available reports whether native in-process PDFium is ready.
func Available() bool {
	return ensureInit() == nil
}

// EngineName returns the active native PDF engine description.
func EngineName() string {
	if Available() {
		return "PDFium Native (In-Process C++)"
	}
	return "PDFium Unavailable"
}

func readMetaString(doc uintptr, tag string) string {
	cTag, err := syscall.BytePtrFromString(tag)
	if err != nil {
		return ""
	}
	nBytes, _, _ := pGetMetaText.Call(doc, uintptr(unsafe.Pointer(cTag)), 0, 0)
	if nBytes <= 2 || nBytes > 65536 {
		return ""
	}
	buf := make([]uint16, nBytes/2)
	_, _, _ = pGetMetaText.Call(doc, uintptr(unsafe.Pointer(cTag)), uintptr(unsafe.Pointer(&buf[0])), nBytes)
	return strings.TrimRight(string(utf16.Decode(buf)), "\x00 ")
}

func readBookmarks(doc, parent uintptr, depth int) []OutlineItem {
	if depth > 10 {
		return nil
	}
	var out []OutlineItem
	bm, _, _ := pBookmarkFirstChild.Call(doc, parent)
	seen := 0
	for bm != 0 && seen < 1000 {
		seen++
		var title string
		nBytes, _, _ := pBookmarkGetTitle.Call(bm, 0, 0)
		if nBytes > 2 && nBytes <= 16384 {
			buf := make([]uint16, nBytes/2)
			_, _, _ = pBookmarkGetTitle.Call(bm, uintptr(unsafe.Pointer(&buf[0])), nBytes)
			title = strings.TrimRight(string(utf16.Decode(buf)), "\x00 ")
		}
		pageNum := 0
		if dest, _, _ := pBookmarkGetDest.Call(doc, bm); dest != 0 {
			idx, _, _ := pDestGetPageIndex.Call(doc, dest)
			signed := int(int32(idx))
			if signed >= 0 {
				pageNum = signed + 1
			}
		}
		children := readBookmarks(doc, bm, depth+1)
		if title != "" || len(children) > 0 {
			if title == "" {
				title = "(Untitled)"
			}
			out = append(out, OutlineItem{Title: title, Page: pageNum, Children: children})
		}
		bm, _, _ = pBookmarkNextSib.Call(doc, bm)
	}
	return out
}

// Open loads a PDF into memory via PDFium (never locks the file on disk!).
func Open(filePath, password string) (*Session, error) {
	if err := ensureInit(); err != nil {
		return nil, err
	}
	absPath, err := filepath.Abs(filePath)
	if err != nil {
		return nil, err
	}
	raw, err := os.ReadFile(absPath)
	if err != nil {
		return nil, err
	}
	if len(raw) == 0 {
		return nil, fmt.Errorf("empty PDF file")
	}

	pdfiumMu.Lock()
	defer pdfiumMu.Unlock()

	var pwPtr uintptr
	var pwBytes []byte
	if password != "" {
		pwBytes = append([]byte(password), 0)
		pwPtr = uintptr(unsafe.Pointer(&pwBytes[0]))
	}
	doc, _, _ := pLoadMemDocument.Call(uintptr(unsafe.Pointer(&raw[0])), uintptr(len(raw)), pwPtr)
	if doc == 0 {
		return nil, fmt.Errorf("PDFium could not open %s (file may be corrupted or password-protected)", filepath.Base(absPath))
	}

	cntRaw, _, _ := pGetPageCount.Call(doc)
	pageCount := int(int32(cntRaw))
	pages := make([]PageDim, 0, pageCount)
	for i := 0; i < pageCount; i++ {
		var w, h float64
		ok, _, _ := pGetPageSizeByIndex.Call(doc, uintptr(i), uintptr(unsafe.Pointer(&w)), uintptr(unsafe.Pointer(&h)))
		if ok == 0 || w <= 0 || h <= 0 {
			w, h = 612, 792
		}
		pages = append(pages, PageDim{Page: i + 1, WidthPt: w, HeightPt: h})
	}

	info := DocInfo{
		FilePath:  absPath,
		FileName:  filepath.Base(absPath),
		SizeBytes: int64(len(raw)),
		PageCount: pageCount,
		Engine:    EngineName(),
		Title:     readMetaString(doc, "Title"),
		Author:    readMetaString(doc, "Author"),
		Subject:   readMetaString(doc, "Subject"),
		Creator:   readMetaString(doc, "Creator"),
		Producer:  readMetaString(doc, "Producer"),
		Pages:     pages,
		Outline:   readBookmarks(doc, 0, 0),
	}

	return &Session{doc: doc, raw: raw, info: info}, nil
}

// Info returns metadata, page dimensions, and bookmarks for this session.
func (s *Session) Info() DocInfo {
	s.mu.Lock()
	defer s.mu.Unlock()
	return s.info
}

// Close frees the native PDFium document handle.
func (s *Session) Close() {
	if s == nil {
		return
	}
	s.mu.Lock()
	defer s.mu.Unlock()
	if s.doc != 0 {
		pdfiumMu.Lock()
		_, _, _ = pCloseDocument.Call(s.doc)
		pdfiumMu.Unlock()
		s.doc = 0
		s.raw = nil
	}
}

// RenderPage renders a 1-indexed page to crisp PNG or JPEG bytes at the requested pixel width.
func (s *Session) RenderPage(pageNum int, targetWidth int, asJPEG bool) ([]byte, string, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	if s.doc == 0 {
		return nil, "", fmt.Errorf("PDF session is closed")
	}
	if pageNum < 1 || pageNum > s.info.PageCount {
		return nil, "", fmt.Errorf("page %d out of range 1..%d", pageNum, s.info.PageCount)
	}
	if targetWidth < 80 {
		targetWidth = 80
	}
	if targetWidth > 3200 {
		targetWidth = 3200
	}
	dim := s.info.Pages[pageNum-1]
	ratio := dim.HeightPt / dim.WidthPt
	if ratio <= 0.05 || ratio > 20 {
		ratio = 792.0 / 612.0
	}
	pxW := targetWidth
	pxH := int(float64(pxW)*ratio + 0.5)
	if pxH < 80 {
		pxH = 80
	}
	if pxH > 4200 {
		pxH = 4200
		pxW = int(float64(pxH)/ratio + 0.5)
	}

	pdfiumMu.Lock()
	page, _, _ := pLoadPage.Call(s.doc, uintptr(pageNum-1))
	if page == 0 {
		pdfiumMu.Unlock()
		return nil, "", fmt.Errorf("PDFium failed to load page %d", pageNum)
	}
	bmp, _, _ := pBitmapCreate.Call(uintptr(pxW), uintptr(pxH), 0)
	if bmp == 0 {
		_, _, _ = pClosePage.Call(page)
		pdfiumMu.Unlock()
		return nil, "", fmt.Errorf("PDFium failed to allocate bitmap %dx%d", pxW, pxH)
	}
	_, _, _ = pBitmapFillRect.Call(bmp, 0, 0, uintptr(pxW), uintptr(pxH), 0xFFFFFFFF)
	_, _, _ = pRenderPageBitmap.Call(bmp, page, 0, 0, uintptr(pxW), uintptr(pxH), 0, fpdfRenderAnnotations|fpdfRenderLCDText)

	bufPtr, _, _ := pBitmapGetBuffer.Call(bmp)
	strideRaw, _, _ := pBitmapGetStride.Call(bmp)
	stride := int(int32(strideRaw))

	img := image.NewNRGBA(image.Rect(0, 0, pxW, pxH))
	if bufPtr != 0 && stride >= pxW*4 {
		rawPtr := *(*unsafe.Pointer)(unsafe.Pointer(&bufPtr))
		src := unsafe.Slice((*byte)(rawPtr), stride*pxH)
		for y := 0; y < pxH; y++ {
			sRow := src[y*stride : y*stride+pxW*4]
			dRow := img.Pix[y*img.Stride : y*img.Stride+pxW*4]
			// PDFium renders BGRx; convert cleanly to RGBA with full alpha
			for x := 0; x < pxW*4; x += 4 {
				dRow[x+0] = sRow[x+2]
				dRow[x+1] = sRow[x+1]
				dRow[x+2] = sRow[x+0]
				dRow[x+3] = 255
			}
		}
	}

	_, _, _ = pBitmapDestroy.Call(bmp)
	_, _, _ = pClosePage.Call(page)
	pdfiumMu.Unlock()

	var out bytes.Buffer
	if asJPEG {
		if err := jpeg.Encode(&out, img, &jpeg.Options{Quality: 88}); err != nil {
			return nil, "", err
		}
		return out.Bytes(), "image/jpeg", nil
	}
	enc := png.Encoder{CompressionLevel: png.BestSpeed}
	if err := enc.Encode(&out, img); err != nil {
		return nil, "", err
	}
	return out.Bytes(), "image/png", nil
}

// ExtractPageText extracts full text and word-grouped normalized bounding boxes [0..1] for selectable overlay & highlights.
func (s *Session) ExtractPageText(pageNum int) (*PageText, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	if s.doc == 0 {
		return nil, fmt.Errorf("PDF session is closed")
	}
	if pageNum < 1 || pageNum > s.info.PageCount {
		return nil, fmt.Errorf("page %d out of range", pageNum)
	}
	dim := s.info.Pages[pageNum-1]
	pageW := dim.WidthPt
	pageH := dim.HeightPt
	if pageW <= 0 {
		pageW = 612
	}
	if pageH <= 0 {
		pageH = 792
	}

	pdfiumMu.Lock()
	defer pdfiumMu.Unlock()

	page, _, _ := pLoadPage.Call(s.doc, uintptr(pageNum-1))
	if page == 0 {
		return &PageText{Page: pageNum, Spans: []TextSpan{}}, nil
	}
	defer pClosePage.Call(page)

	tp, _, _ := pTextLoadPage.Call(page)
	if tp == 0 {
		return &PageText{Page: pageNum, Spans: []TextSpan{}}, nil
	}
	defer pTextClosePage.Call(tp)

	nRaw, _, _ := pTextCountChars.Call(tp)
	nChars := int(int32(nRaw))
	if nChars <= 0 {
		return &PageText{Page: pageNum, Spans: []TextSpan{}}, nil
	}

	var full strings.Builder
	spans := make([]TextSpan, 0, nChars/6+8)

	var curText strings.Builder
	var minL, maxR, minB, maxT float64
	hasBox := false
	flushWord := func() {
		t := curText.String()
		if t != "" && hasBox {
			x := minL / pageW
			y := (pageH - maxT) / pageH
			w := (maxR - minL) / pageW
			h := (maxT - minB) / pageH
			if x < 0 { x = 0 }
			if y < 0 { y = 0 }
			if w < 0.002 { w = 0.002 }
			if h < 0.004 { h = 0.004 }
			spans = append(spans, TextSpan{Text: t, X: x, Y: y, W: w, H: h})
		}
		curText.Reset()
		hasBox = false
	}

	for i := 0; i < nChars; i++ {
		uRaw, _, _ := pTextGetUnicode.Call(tp, uintptr(i))
		r := rune(uint32(uRaw))
		if r == 0 {
			continue
		}
		full.WriteRune(r)
		if r == '\r' || r == '\n' || r == '\t' {
			flushWord()
			continue
		}
		var l, ri, b, t float64
		ok, _, _ := pTextGetCharBox.Call(tp, uintptr(i),
			uintptr(unsafe.Pointer(&l)), uintptr(unsafe.Pointer(&ri)),
			uintptr(unsafe.Pointer(&b)), uintptr(unsafe.Pointer(&t)))
		if ok == 0 || (ri <= l && t <= b) {
			if r == ' ' {
				flushWord()
			}
			continue
		}
		// Start a new span on line jump or large horizontal gap (keeps words/lines cleanly selectable!)
		if hasBox {
			lineHeight := maxT - minB
			if lineHeight < 4 {
				lineHeight = 10
			}
			sameLine := (t >= minB-lineHeight*0.45) && (b <= maxT+lineHeight*0.45)
			gap := l - maxR
			if !sameLine || gap > lineHeight*1.1 || gap < -lineHeight*0.5 {
				flushWord()
			}
		}
		if r == ' ' && curText.Len() > 28 {
			curText.WriteRune(' ')
			flushWord()
			continue
		}
		curText.WriteRune(r)
		if !hasBox {
			minL, maxR, minB, maxT = l, ri, b, t
			hasBox = true
		} else {
			if l < minL { minL = l }
			if ri > maxR { maxR = ri }
			if b < minB { minB = b }
			if t > maxT { maxT = t }
		}
	}
	flushWord()

	return &PageText{
		Page:  pageNum,
		Text:  full.String(),
		Spans: spans,
	}, nil
}

// Search performs a fast case-insensitive search across all pages of the opened PDF.
func (s *Session) Search(query string, maxHits int) ([]SearchHit, error) {
	q := strings.ToLower(strings.TrimSpace(query))
	if q == "" {
		return []SearchHit{}, nil
	}
	if maxHits <= 0 {
		maxHits = 200
	}
	hits := make([]SearchHit, 0)
	for p := 1; p <= s.info.PageCount; p++ {
		pt, err := s.ExtractPageText(p)
		if err != nil || pt.Text == "" {
			continue
		}
		low := strings.ToLower(pt.Text)
		idx := strings.Index(low, q)
		if idx < 0 {
			continue
		}
		cnt := strings.Count(low, q)
		start := idx - 45
		if start < 0 {
			start = 0
		}
		end := idx + len(q) + 55
		if end > len(pt.Text) {
			end = len(pt.Text)
		}
		snippet := strings.Join(strings.Fields(pt.Text[start:end]), " ")
		if start > 0 {
			snippet = "…" + snippet
		}
		if end < len(pt.Text) {
			snippet = snippet + "…"
		}
		hits = append(hits, SearchHit{Page: p, Snippet: snippet, Count: cnt})
		if len(hits) >= maxHits {
			break
		}
	}
	return hits, nil
}
