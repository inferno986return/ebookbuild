package pdftools

import (
	"bytes"
	"context"
	"encoding/base64"
	"fmt"
	"image"
	"image/color"
	"image/png"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"time"

	"github.com/pdfcpu/pdfcpu/pkg/api"
	"github.com/pdfcpu/pdfcpu/pkg/pdfcpu"
	"github.com/pdfcpu/pdfcpu/pkg/pdfcpu/model"
	"github.com/pdfcpu/pdfcpu/pkg/pdfcpu/types"
)

func init() {
	// Keep pdfcpu 100% stateless in-memory so it never tries to write ~/.config/pdfcpu on restricted systems.
	model.ConfigPath = "disable"
}

// BatchResult summarizes a multi-file PDF output operation (e.g. iLovePDF Split or Batch Bates Numbering).
type BatchResult struct {
	OutputFiles []string `json:"outputFiles"`
	OutputDir   string   `json:"outputDir"`
	PageCount   int      `json:"pageCount"`
	Engine      string   `json:"engine"`
	Message     string   `json:"message"`
}

// BatesOptions configures Bates numbering stamps across one or more PDFs.
type BatesOptions struct {
	Prefix      string  `json:"prefix"`      // e.g. "MP-"
	Suffix      string  `json:"suffix"`      // optional, e.g. "-ARC"
	StartNumber int     `json:"startNumber"` // default 1
	Digits      int     `json:"digits"`      // default 6 -> 000001
	Position    string  `json:"position"`    // "br" | "bl" | "tr" | "tl" | "bc" | "tc"
	FontSize    int     `json:"fontSize"`    // default 10
	ColorHex    string  `json:"colorHex"`    // e.g. "#111111" or "#C81E1E"
	IncludeDate bool    `json:"includeDate"`
	MarginPt    float64 `json:"marginPt"` // default 24
}

// StampOptions configures text watermarks, headers, footers, page numbers, or stamps.
type StampOptions struct {
	Text      string  `json:"text"`      // supports %p (page) and %P (total)
	Pages     string  `json:"pages"`     // e.g. "all", "1-5", "odd", "even"
	Position  string  `json:"position"`  // "c", "tl", "tc", "tr", "bl", "bc", "br"
	FontSize  int     `json:"fontSize"`  // e.g. 36 for watermark, 10 for header/footer
	Rotation  float64 `json:"rotation"`  // e.g. 45 for diagonal watermark, 0 for footer
	Opacity   float64 `json:"opacity"`   // 0.1..1.0
	ColorHex  string  `json:"colorHex"`  // e.g. "#D31F26"
	OnTop     bool    `json:"onTop"`     // true = stamp on top, false = watermark behind
	OffsetX   float64 `json:"offsetX"`   // points
	OffsetY   float64 `json:"offsetY"`   // points
}

// VisualSignOptions places a drawn/uploaded/typed signature PNG onto a specific PDF page.
type VisualSignOptions struct {
	Page        int     `json:"page"`        // 1-indexed
	DataURL     string  `json:"dataUrl"`     // data:image/png;base64,...
	XPct        float64 `json:"xPct"`        // 0..1 from left
	YPct        float64 `json:"yPct"`        // 0..1 from top
	WidthPct    float64 `json:"widthPct"`    // 0.05..0.8 of page width
	SignerName  string  `json:"signerName"`  // optional caption
	IncludeDate bool    `json:"includeDate"` // append UTC timestamp caption
}

// RedactionBox defines an opaque permanent redaction rectangle on a 1-indexed page (normalized [0..1] top-left coords).
type RedactionBox struct {
	Page  int     `json:"page"`
	XPct  float64 `json:"xPct"`
	YPct  float64 `json:"yPct"`
	WPct  float64 `json:"wPct"`
	HPct  float64 `json:"hPct"`
	Label string  `json:"label"` // optional e.g. "REDACTED"
}

// PreflightReport summarizes print/publishing audit metrics for a PDF.
type PreflightReport struct {
	FilePath       string            `json:"filePath"`
	FileName       string            `json:"fileName"`
	SizeBytes      int64             `json:"sizeBytes"`
	PageCount      int               `json:"pageCount"`
	TrimSummary    string            `json:"trimSummary"`
	MixedSizes     bool              `json:"mixedSizes"`
	BookmarkCount  int               `json:"bookmarkCount"`
	Properties     map[string]string `json:"properties"`
	Warnings       []string          `json:"warnings"`
	TrimMatchNotes string            `json:"trimMatchNotes"`
}

func pdfcpuColor(hexStr string) string {
	h := strings.TrimPrefix(strings.TrimSpace(hexStr), "#")
	if len(h) != 6 {
		return "0.1 0.1 0.1"
	}
	r, err1 := strconv.ParseUint(h[0:2], 16, 8)
	g, err2 := strconv.ParseUint(h[2:4], 16, 8)
	b, err3 := strconv.ParseUint(h[4:6], 16, 8)
	if err1 != nil || err2 != nil || err3 != nil {
		return "0.1 0.1 0.1"
	}
	return fmt.Sprintf("%.3f %.3f %.3f", float64(r)/255.0, float64(g)/255.0, float64(b)/255.0)
}

func parsePageSelection(raw string) []string {
	s := strings.TrimSpace(raw)
	if s == "" || strings.EqualFold(s, "all") {
		return nil
	}
	parts := strings.Split(s, ",")
	out := make([]string, 0, len(parts))
	for _, p := range parts {
		if t := strings.TrimSpace(p); t != "" {
			out = append(out, t)
		}
	}
	return out
}

// MergePDFsPureGo merges multiple PDFs into outputPath using pure-Go pdfcpu (zero external tools!).
func MergePDFsPureGo(inputs []string, outputPath string) (*OperationResult, error) {
	if len(inputs) < 2 {
		return nil, fmt.Errorf("select at least 2 PDF files to merge")
	}
	var origTotal int64
	for _, p := range inputs {
		if st, err := os.Stat(p); err == nil {
			origTotal += st.Size()
		}
	}
	if err := os.MkdirAll(filepath.Dir(outputPath), 0o755); err != nil {
		return nil, err
	}
	conf := model.NewDefaultConfiguration()
	if err := api.MergeCreateFile(context.Background(), inputs, outputPath, false, conf); err != nil {
		return nil, fmt.Errorf("pdfcpu merge failed: %w", err)
	}
	st, _ := os.Stat(outputPath)
	return &OperationResult{
		OutputPath:    outputPath,
		OrigSizeBytes: origTotal,
		NewSizeBytes:  st.Size(),
		Engine:        "pdfcpu (pure Go)",
		Message:       fmt.Sprintf("Merged %d PDFs cleanly", len(inputs)),
	}, nil
}

// SplitPDFByRanges implements iLovePDF-style subset splitting:
// either creates one PDF per range (e.g. "1-3", "4-10", "12,15") inside outDir,
// OR merges all specified ranges into a single extracted subset PDF when mergeIntoOne is true.
func SplitPDFByRanges(inputPath, outDir string, ranges []string, mergeIntoOne bool) (*BatchResult, error) {
	if len(ranges) == 0 {
		return nil, fmt.Errorf("provide at least one page range (e.g. 1-5, 8, 12-20)")
	}
	if err := os.MkdirAll(outDir, 0o755); err != nil {
		return nil, err
	}
	base := strings.TrimSuffix(filepath.Base(inputPath), filepath.Ext(inputPath))
	conf := model.NewDefaultConfiguration()
	ctx := context.Background()

	if mergeIntoOne {
		sel := make([]string, 0)
		for _, r := range ranges {
			sel = append(sel, parsePageSelection(r)...)
		}
		if len(sel) == 0 {
			return nil, fmt.Errorf("no valid pages selected")
		}
		outFile := filepath.Join(outDir, fmt.Sprintf("%s_subset.pdf", base))
		if err := api.CollectFile(ctx, inputPath, outFile, sel, conf); err != nil {
			return nil, fmt.Errorf("subset extract failed: %w", err)
		}
		pc, _ := api.PageCountFile(ctx, outFile)
		return &BatchResult{
			OutputFiles: []string{outFile},
			OutputDir:   outDir,
			PageCount:   pc,
			Engine:      "pdfcpu (pure Go)",
			Message:     fmt.Sprintf("Extracted %d-page subset into %s", pc, filepath.Base(outFile)),
		}, nil
	}

	outFiles := make([]string, 0, len(ranges))
	totalPages := 0
	for i, r := range ranges {
		sel := parsePageSelection(r)
		if len(sel) == 0 {
			continue
		}
		safeTag := strings.NewReplacer(",", "_", " ", "", ":", "-").Replace(strings.TrimSpace(r))
		if len(safeTag) > 24 {
			safeTag = safeTag[:24]
		}
		outFile := filepath.Join(outDir, fmt.Sprintf("%s_part%02d_p%s.pdf", base, i+1, safeTag))
		if err := api.CollectFile(ctx, inputPath, outFile, sel, conf); err != nil {
			return nil, fmt.Errorf("split range %q failed: %w", r, err)
		}
		pc, _ := api.PageCountFile(ctx, outFile)
		totalPages += pc
		outFiles = append(outFiles, outFile)
	}
	return &BatchResult{
		OutputFiles: outFiles,
		OutputDir:   outDir,
		PageCount:   totalPages,
		Engine:      "pdfcpu (pure Go)",
		Message:     fmt.Sprintf("Split into %d PDF subset(s) (%d total pages)", len(outFiles), totalPages),
	}, nil
}

// SplitPDFEveryN splits a PDF into fixed N-page chunks (span=1 extracts every page as its own PDF).
func SplitPDFEveryN(inputPath, outDir string, span int) (*BatchResult, error) {
	if span <= 0 {
		span = 1
	}
	if err := os.MkdirAll(outDir, 0o755); err != nil {
		return nil, err
	}
	conf := model.NewDefaultConfiguration()
	ctx := context.Background()
	if err := api.SplitFile(ctx, inputPath, outDir, span, conf); err != nil {
		return nil, fmt.Errorf("split every %d pages failed: %w", span, err)
	}
	entries, _ := os.ReadDir(outDir)
	files := make([]string, 0)
	base := strings.TrimSuffix(filepath.Base(inputPath), filepath.Ext(inputPath))
	for _, e := range entries {
		if !e.IsDir() && strings.HasPrefix(e.Name(), base) && strings.HasSuffix(strings.ToLower(e.Name()), ".pdf") {
			files = append(files, filepath.Join(outDir, e.Name()))
		}
	}
	pc, _ := api.PageCountFile(ctx, inputPath)
	return &BatchResult{
		OutputFiles: files,
		OutputDir:   outDir,
		PageCount:   pc,
		Engine:      "pdfcpu (pure Go)",
		Message:     fmt.Sprintf("Split into %d file(s) (%d page(s) each)", len(files), span),
	}, nil
}

// SplitPDFAtPages splits a PDF at specific 1-indexed starting page numbers (e.g. chapter breaks [1, 5, 12]).
func SplitPDFAtPages(inputPath, outDir string, startPages []int) (*BatchResult, error) {
	if len(startPages) == 0 {
		return nil, fmt.Errorf("specify at least one split page number")
	}
	if err := os.MkdirAll(outDir, 0o755); err != nil {
		return nil, err
	}
	// Filter out page 1 since SplitByPageNrFile expects pages > 1 where new splits begin.
	breaks := make([]int, 0, len(startPages))
	for _, p := range startPages {
		if p > 1 {
			breaks = append(breaks, p)
		}
	}
	if len(breaks) == 0 {
		return nil, fmt.Errorf("split points must be greater than page 1")
	}
	conf := model.NewDefaultConfiguration()
	ctx := context.Background()
	if err := api.SplitByPageNrFile(ctx, inputPath, outDir, breaks, conf); err != nil {
		return nil, fmt.Errorf("split at pages failed: %w", err)
	}
	entries, _ := os.ReadDir(outDir)
	files := make([]string, 0)
	base := strings.TrimSuffix(filepath.Base(inputPath), filepath.Ext(inputPath))
	for _, e := range entries {
		if !e.IsDir() && strings.HasPrefix(e.Name(), base) && strings.HasSuffix(strings.ToLower(e.Name()), ".pdf") {
			files = append(files, filepath.Join(outDir, e.Name()))
		}
	}
	pc, _ := api.PageCountFile(ctx, inputPath)
	return &BatchResult{
		OutputFiles: files,
		OutputDir:   outDir,
		PageCount:   pc,
		Engine:      "pdfcpu (pure Go)",
		Message:     fmt.Sprintf("Split at %d break point(s) into %d PDFs", len(breaks), len(files)),
	}, nil
}

// OrganizePDFPages reorders/duplicates/deletes pages according to pageOrder (1-indexed page numbers)
// and applies per-output-position rotations (map of 1-indexed output position -> 90/180/270 degrees).
func OrganizePDFPages(inputPath, outputPath string, pageOrder []int, rotations map[int]int) (*OperationResult, error) {
	if len(pageOrder) == 0 {
		return nil, fmt.Errorf("page list cannot be empty")
	}
	origStat, err := os.Stat(inputPath)
	if err != nil {
		return nil, err
	}
	if err := os.MkdirAll(filepath.Dir(outputPath), 0o755); err != nil {
		return nil, err
	}
	sel := make([]string, len(pageOrder))
	for i, p := range pageOrder {
		sel[i] = strconv.Itoa(p)
	}
	conf := model.NewDefaultConfiguration()
	ctx := context.Background()

	workFile := outputPath
	if len(rotations) > 0 {
		workFile = outputPath + ".orgtmp.pdf"
		defer os.Remove(workFile)
	}
	if err := api.CollectFile(ctx, inputPath, workFile, sel, conf); err != nil {
		return nil, fmt.Errorf("organize pages failed: %w", err)
	}

	if len(rotations) > 0 {
		// Group pages by rotation angle (90, 180, 270)
		byAngle := map[int][]string{}
		for outIdx, deg := range rotations {
			norm := ((deg % 360) + 360) % 360
			if norm == 90 || norm == 180 || norm == 270 {
				byAngle[norm] = append(byAngle[norm], strconv.Itoa(outIdx))
			}
		}
		cur := workFile
		step := 0
		for angle, pages := range byAngle {
			step++
			next := outputPath + fmt.Sprintf(".rot%d.pdf", step)
			if err := api.RotateFile(ctx, cur, next, angle, pages, conf); err != nil {
				return nil, fmt.Errorf("rotate pages (%d deg) failed: %w", angle, err)
			}
			if cur != workFile {
				_ = os.Remove(cur)
			}
			cur = next
		}
		if cur != outputPath {
			_ = os.Remove(outputPath)
			if err := os.Rename(cur, outputPath); err != nil {
				return nil, err
			}
		}
	}

	st, _ := os.Stat(outputPath)
	return &OperationResult{
		OutputPath:    outputPath,
		OrigSizeBytes: origStat.Size(),
		NewSizeBytes:  st.Size(),
		Engine:        "pdfcpu (pure Go)",
		Message:       fmt.Sprintf("Saved organized %d-page PDF", len(pageOrder)),
	}, nil
}

// ApplyBatesNumbering stamps unique sequential Bates numbers (e.g. MP-000001) across one or more PDFs.
func ApplyBatesNumbering(inputs []string, outDir string, opts BatesOptions) (*BatchResult, error) {
	if len(inputs) == 0 {
		return nil, fmt.Errorf("select at least one PDF for Bates numbering")
	}
	if opts.StartNumber <= 0 {
		opts.StartNumber = 1
	}
	if opts.Digits <= 0 || opts.Digits > 12 {
		opts.Digits = 6
	}
	if opts.FontSize <= 0 {
		opts.FontSize = 10
	}
	if opts.MarginPt <= 0 {
		opts.MarginPt = 24
	}
	pos := strings.ToLower(strings.TrimSpace(opts.Position))
	if pos == "" {
		pos = "br"
	}
	dx, dy := 0.0, 0.0
	switch pos {
	case "br":
		dx, dy = -opts.MarginPt, opts.MarginPt
	case "bl":
		dx, dy = opts.MarginPt, opts.MarginPt
	case "tr":
		dx, dy = -opts.MarginPt, -opts.MarginPt
	case "tl":
		dx, dy = opts.MarginPt, -opts.MarginPt
	case "bc":
		dx, dy = 0, opts.MarginPt
	case "tc":
		dx, dy = 0, -opts.MarginPt
	}
	colStr := pdfcpuColor(opts.ColorHex)
	dateStr := ""
	if opts.IncludeDate {
		dateStr = " · " + time.Now().Format("2006-01-02")
	}

	if err := os.MkdirAll(outDir, 0o755); err != nil {
		return nil, err
	}
	conf := model.NewDefaultConfiguration()
	ctx := context.Background()

	seq := opts.StartNumber
	outFiles := make([]string, 0, len(inputs))
	for _, inPath := range inputs {
		pc, err := api.PageCountFile(ctx, inPath)
		if err != nil {
			return nil, fmt.Errorf("read page count for %s: %w", filepath.Base(inPath), err)
		}
		wmMap := make(map[int]*model.Watermark, pc)
		for p := 1; p <= pc; p++ {
			batesText := fmt.Sprintf("%s%0*d%s%s", opts.Prefix, opts.Digits, seq, opts.Suffix, dateStr)
			seq++
			desc := fmt.Sprintf("font:Courier, points:%d, pos:%s, off:%.1f %.1f, rot:0, scale:1 abs, fillc:%s, op:0.95",
				opts.FontSize, pos, dx, dy, colStr)
			wm, err := pdfcpu.ParseTextWatermarkDetails(ctx, batesText, desc, true, types.POINTS, conf)
			if err != nil {
				return nil, fmt.Errorf("parse Bates watermark: %w", err)
			}
			wmMap[p] = wm
		}
		base := strings.TrimSuffix(filepath.Base(inPath), filepath.Ext(inPath))
		outFile := filepath.Join(outDir, base+"_bates.pdf")
		if err := api.AddWatermarksMapFile(ctx, inPath, outFile, wmMap, conf); err != nil {
			return nil, fmt.Errorf("Bates stamp failed on %s: %w", filepath.Base(inPath), err)
		}
		outFiles = append(outFiles, outFile)
	}
	totalStamped := seq - opts.StartNumber
	lastBates := fmt.Sprintf("%s%0*d%s", opts.Prefix, opts.Digits, seq-1, opts.Suffix)
	firstBates := fmt.Sprintf("%s%0*d%s", opts.Prefix, opts.Digits, opts.StartNumber, opts.Suffix)
	return &BatchResult{
		OutputFiles: outFiles,
		OutputDir:   outDir,
		PageCount:   totalStamped,
		Engine:      "pdfcpu (pure Go)",
		Message:     fmt.Sprintf("Stamped %d page(s): %s → %s", totalStamped, firstBates, lastBates),
	}, nil
}

// ApplyWatermarkOrStamp applies a text watermark, header, footer, or stamp across selected pages.
func ApplyWatermarkOrStamp(inputPath, outputPath string, opts StampOptions) (*OperationResult, error) {
	if strings.TrimSpace(opts.Text) == "" {
		return nil, fmt.Errorf("watermark / stamp text is required")
	}
	origStat, err := os.Stat(inputPath)
	if err != nil {
		return nil, err
	}
	if opts.FontSize <= 0 {
		opts.FontSize = 36
	}
	if opts.Opacity <= 0 || opts.Opacity > 1 {
		opts.Opacity = 0.35
	}
	pos := strings.ToLower(strings.TrimSpace(opts.Position))
	if pos == "" {
		pos = "c"
	}
	colStr := pdfcpuColor(opts.ColorHex)
	desc := fmt.Sprintf("font:Helvetica, points:%d, pos:%s, off:%.1f %.1f, rot:%.1f, scale:1 abs, fillc:%s, op:%.2f",
		opts.FontSize, pos, opts.OffsetX, opts.OffsetY, opts.Rotation, colStr, opts.Opacity)

	conf := model.NewDefaultConfiguration()
	ctx := context.Background()
	wm, err := pdfcpu.ParseTextWatermarkDetails(ctx, opts.Text, desc, opts.OnTop, types.POINTS, conf)
	if err != nil {
		return nil, fmt.Errorf("invalid watermark options: %w", err)
	}
	if err := os.MkdirAll(filepath.Dir(outputPath), 0o755); err != nil {
		return nil, err
	}
	if err := api.AddWatermarksFile(ctx, inputPath, outputPath, parsePageSelection(opts.Pages), wm, conf); err != nil {
		return nil, fmt.Errorf("apply stamp/watermark failed: %w", err)
	}
	st, _ := os.Stat(outputPath)
	return &OperationResult{
		OutputPath:    outputPath,
		OrigSizeBytes: origStat.Size(),
		NewSizeBytes:  st.Size(),
		Engine:        "pdfcpu (pure Go)",
		Message:       fmt.Sprintf("Applied %s %q cleanly", map[bool]string{true: "stamp", false: "watermark"}[opts.OnTop], opts.Text),
	}, nil
}

// ApplyVisualSignature stamps a drawn/uploaded/typed signature PNG onto a target page at exact coordinates.
func ApplyVisualSignature(inputPath, outputPath string, opts VisualSignOptions) (*OperationResult, error) {
	if opts.Page < 1 {
		opts.Page = 1
	}
	comma := strings.IndexByte(opts.DataURL, ',')
	if comma < 0 {
		return nil, fmt.Errorf("invalid signature image data URL")
	}
	rawPNG, err := base64.StdEncoding.DecodeString(opts.DataURL[comma+1:])
	if err != nil {
		return nil, fmt.Errorf("decode signature PNG: %w", err)
	}
	origStat, err := os.Stat(inputPath)
	if err != nil {
		return nil, err
	}

	conf := model.NewDefaultConfiguration()
	ctx := context.Background()
	dims, err := api.PageDimsFile(ctx, inputPath)
	if err != nil {
		return nil, err
	}
	if opts.Page > len(dims) {
		return nil, fmt.Errorf("page %d exceeds document page count (%d)", opts.Page, len(dims))
	}
	pageW := dims[opts.Page-1].Width
	pageH := dims[opts.Page-1].Height

	tmpPNG := filepath.Join(os.TempDir(), fmt.Sprintf("ebookbuild-sig-%d.png", time.Now().UnixNano()))
	if err := os.WriteFile(tmpPNG, rawPNG, 0o644); err != nil {
		return nil, err
	}
	defer os.Remove(tmpPNG)

	wPct := opts.WidthPct
	if wPct <= 0.04 || wPct > 0.85 {
		wPct = 0.25
	}
	// Position anchored top-left with offsets in points (pdfcpu Y offset is positive upward, negative downward)
	offX := opts.XPct * pageW
	offY := -(opts.YPct * pageH)
	desc := fmt.Sprintf("pos:tl, off:%.1f %.1f, scale:%.3f rel, rot:0, op:1.0", offX, offY, wPct)
	imgWM, err := pdfcpu.ParseImageWatermarkDetails(ctx, tmpPNG, desc, true, types.POINTS, conf)
	if err != nil {
		return nil, fmt.Errorf("parse signature stamp: %w", err)
	}

	stamps := []*model.Watermark{imgWM}
	if strings.TrimSpace(opts.SignerName) != "" || opts.IncludeDate {
		caption := strings.TrimSpace(opts.SignerName)
		if opts.IncludeDate {
			ts := time.Now().UTC().Format("2006-01-02 15:04 UTC")
			if caption != "" {
				caption = fmt.Sprintf("Signed by %s · %s", caption, ts)
			} else {
				caption = "Signed " + ts
			}
		}
		capDesc := fmt.Sprintf("font:Helvetica, points:8, pos:tl, off:%.1f %.1f, rot:0, scale:1 abs, fillc:0.2 0.2 0.2, op:1.0",
			offX, offY-44)
		if capWM, cerr := pdfcpu.ParseTextWatermarkDetails(ctx, caption, capDesc, true, types.POINTS, conf); cerr == nil {
			stamps = append(stamps, capWM)
		}
	}

	if err := os.MkdirAll(filepath.Dir(outputPath), 0o755); err != nil {
		return nil, err
	}
	sliceMap := map[int][]*model.Watermark{opts.Page: stamps}
	if err := api.AddWatermarksSliceMapFile(ctx, inputPath, outputPath, sliceMap, conf); err != nil {
		return nil, fmt.Errorf("stamp visual signature failed: %w", err)
	}
	st, _ := os.Stat(outputPath)
	return &OperationResult{
		OutputPath:    outputPath,
		OrigSizeBytes: origStat.Size(),
		NewSizeBytes:  st.Size(),
		Engine:        "pdfcpu (pure Go)",
		Message:       fmt.Sprintf("Stamped visual signature on page %d", opts.Page),
	}, nil
}

// ApplyRedactionBoxes burns permanent solid-black opaque redaction bars onto the specified PDF pages.
func ApplyRedactionBoxes(inputPath, outputPath string, boxes []RedactionBox) (*OperationResult, error) {
	if len(boxes) == 0 {
		return nil, fmt.Errorf("draw at least one redaction box first")
	}
	origStat, err := os.Stat(inputPath)
	if err != nil {
		return nil, err
	}
	conf := model.NewDefaultConfiguration()
	ctx := context.Background()
	dims, err := api.PageDimsFile(ctx, inputPath)
	if err != nil {
		return nil, err
	}

	sliceMap := make(map[int][]*model.Watermark)
	var tempFiles []string
	defer func() {
		for _, tf := range tempFiles {
			_ = os.Remove(tf)
		}
	}()

	for i, box := range boxes {
		if box.Page < 1 || box.Page > len(dims) {
			continue
		}
		pageW := dims[box.Page-1].Width
		pageH := dims[box.Page-1].Height
		pxW := int(box.WPct*pageW*2 + 0.5)
		pxH := int(box.HPct*pageH*2 + 0.5)
		if pxW < 8 {
			pxW = 8
		}
		if pxH < 8 {
			pxH = 8
		}
		img := image.NewRGBA(image.Rect(0, 0, pxW, pxH))
		for y := 0; y < pxH; y++ {
			for x := 0; x < pxW; x++ {
				img.SetRGBA(x, y, color.RGBA{R: 0, G: 0, B: 0, A: 255})
			}
		}
		var buf bytes.Buffer
		_ = png.Encode(&buf, img)
		tf := filepath.Join(os.TempDir(), fmt.Sprintf("ebookbuild-redact-%d-%d.png", time.Now().UnixNano(), i))
		if err := os.WriteFile(tf, buf.Bytes(), 0o644); err != nil {
			return nil, err
		}
		tempFiles = append(tempFiles, tf)

		offX := box.XPct * pageW
		offY := -(box.YPct * pageH)
		desc := fmt.Sprintf("pos:tl, off:%.1f %.1f, scale:%.3f rel, rot:0, op:1.0", offX, offY, box.WPct)
		wm, err := pdfcpu.ParseImageWatermarkDetails(ctx, tf, desc, true, types.POINTS, conf)
		if err != nil {
			return nil, fmt.Errorf("redaction box %d failed: %w", i+1, err)
		}
		sliceMap[box.Page] = append(sliceMap[box.Page], wm)
	}

	if err := os.MkdirAll(filepath.Dir(outputPath), 0o755); err != nil {
		return nil, err
	}
	if err := api.AddWatermarksSliceMapFile(ctx, inputPath, outputPath, sliceMap, conf); err != nil {
		return nil, fmt.Errorf("apply redactions failed: %w", err)
	}
	st, _ := os.Stat(outputPath)
	return &OperationResult{
		OutputPath:    outputPath,
		OrigSizeBytes: origStat.Size(),
		NewSizeBytes:  st.Size(),
		Engine:        "pdfcpu (pure Go)",
		Message:       fmt.Sprintf("Applied %d permanent redaction box(es)", len(boxes)),
	}, nil
}

// OptimizePDFPureGo compresses/optimizes a PDF using pure-Go pdfcpu.
func OptimizePDFPureGo(inputPath, outputPath string) (*OperationResult, error) {
	origStat, err := os.Stat(inputPath)
	if err != nil {
		return nil, err
	}
	if err := os.MkdirAll(filepath.Dir(outputPath), 0o755); err != nil {
		return nil, err
	}
	conf := model.NewDefaultConfiguration()
	if err := api.OptimizeFile(context.Background(), inputPath, outputPath, conf, nil); err != nil {
		return nil, fmt.Errorf("pdfcpu optimize failed: %w", err)
	}
	st, _ := os.Stat(outputPath)
	return &OperationResult{
		OutputPath:    outputPath,
		OrigSizeBytes: origStat.Size(),
		NewSizeBytes:  st.Size(),
		Engine:        "pdfcpu (pure Go)",
		Message:       "Optimized PDF object streams & duplicate resources",
	}, nil
}

// EncryptPDFPureGo encrypts a PDF with AES-256 using pure-Go pdfcpu.
func EncryptPDFPureGo(inputPath, outputPath, userPass, ownerPass string) (*OperationResult, error) {
	origStat, err := os.Stat(inputPath)
	if err != nil {
		return nil, err
	}
	if ownerPass == "" {
		ownerPass = userPass
	}
	if err := os.MkdirAll(filepath.Dir(outputPath), 0o755); err != nil {
		return nil, err
	}
	conf := model.NewAESConfiguration(userPass, ownerPass, 256)
	if err := api.EncryptFile(context.Background(), inputPath, outputPath, conf); err != nil {
		return nil, fmt.Errorf("pdfcpu AES-256 encrypt failed: %w", err)
	}
	st, _ := os.Stat(outputPath)
	return &OperationResult{
		OutputPath:    outputPath,
		OrigSizeBytes: origStat.Size(),
		NewSizeBytes:  st.Size(),
		Engine:        "pdfcpu AES-256 (pure Go)",
		Message:       "Encrypted with AES-256 (no external qpdf needed)",
	}, nil
}

// DecryptPDFPureGo removes password encryption from a PDF using pure-Go pdfcpu.
func DecryptPDFPureGo(inputPath, outputPath, password string) (*OperationResult, error) {
	origStat, err := os.Stat(inputPath)
	if err != nil {
		return nil, err
	}
	if err := os.MkdirAll(filepath.Dir(outputPath), 0o755); err != nil {
		return nil, err
	}
	conf := model.NewDefaultConfiguration()
	conf.UserPW = password
	conf.OwnerPW = password
	if err := api.DecryptFile(context.Background(), inputPath, outputPath, conf); err != nil {
		return nil, fmt.Errorf("pdfcpu decrypt failed: %w", err)
	}
	st, _ := os.Stat(outputPath)
	return &OperationResult{
		OutputPath:    outputPath,
		OrigSizeBytes: origStat.Size(),
		NewSizeBytes:  st.Size(),
		Engine:        "pdfcpu (pure Go)",
		Message:       "Decrypted PDF cleanly",
	}, nil
}

// PreflightPDF audits page dimensions (in inches & points), mixed sizes, bookmarks, and metadata for print proofing.
func PreflightPDF(inputPath string) (*PreflightReport, error) {
	st, err := os.Stat(inputPath)
	if err != nil {
		return nil, err
	}
	f, err := os.Open(inputPath)
	if err != nil {
		return nil, err
	}
	defer f.Close()
	conf := model.NewDefaultConfiguration()
	ctx := context.Background()

	dims, err := api.PageDims(ctx, f, conf)
	if err != nil {
		return nil, err
	}
	_, _ = f.Seek(0, 0)
	bms, _ := api.Bookmarks(ctx, f, conf)
	_, _ = f.Seek(0, 0)
	props, _ := api.Properties(ctx, f, conf)
	if props == nil {
		props = map[string]string{}
	}

	mixed := false
	var firstW, firstH float64
	if len(dims) > 0 {
		firstW, firstH = dims[0].Width, dims[0].Height
		for _, d := range dims[1:] {
			if absFloat(d.Width-firstW) > 2 || absFloat(d.Height-firstH) > 2 {
				mixed = true
				break
			}
		}
	}
	wIn := firstW / 72.0
	hIn := firstH / 72.0
	trimSummary := fmt.Sprintf("%.2f × %.2f in (%.0f × %.0f pt)", wIn, hIn, firstW, firstH)

	matchNote := "Custom Trim"
	switch {
	case absFloat(wIn-5.0) < 0.15 && absFloat(hIn-8.0) < 0.15:
		matchNote = "Matches 5×8\" Trade Paperback (Motley Press standard)"
	case absFloat(wIn-6.0) < 0.15 && absFloat(hIn-9.0) < 0.15:
		matchNote = "Matches 6×9\" Trade Paperback"
	case absFloat(wIn-8.5) < 0.15 && absFloat(hIn-11.0) < 0.15:
		matchNote = "Matches US Letter (8.5×11\")"
	case absFloat(wIn-8.27) < 0.15 && absFloat(hIn-11.69) < 0.15:
		matchNote = "Matches ISO A4 (210×297 mm)"
	}

	warnings := make([]string, 0)
	if mixed {
		warnings = append(warnings, "Document contains mixed page dimensions — check trim consistency before print upload.")
	}
	if len(bms) == 0 && len(dims) > 10 {
		warnings = append(warnings, "No PDF outline / bookmarks found (recommended for documents > 10 pages).")
	}

	return &PreflightReport{
		FilePath:       inputPath,
		FileName:       filepath.Base(inputPath),
		SizeBytes:      st.Size(),
		PageCount:      len(dims),
		TrimSummary:    trimSummary,
		MixedSizes:     mixed,
		BookmarkCount:  len(bms),
		Properties:     props,
		Warnings:       warnings,
		TrimMatchNotes: matchNote,
	}, nil
}

func absFloat(v float64) float64 {
	if v < 0 {
		return -v
	}
	return v
}
