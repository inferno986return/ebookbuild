package pdftools

import (
	"bytes"
	"compress/zlib"
	"context"
	"fmt"
	"io"
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	"runtime"
	"strings"
	"time"

	"github.com/inferno986return/ebookbuild/internal/procutil"
	"github.com/pdfcpu/pdfcpu/pkg/api"
	"github.com/pdfcpu/pdfcpu/pkg/pdfcpu/model"
)

// ToolStatus reports which optional system PDF engines are available alongside Studio's pure-Go engine.
type ToolStatus struct {
	HasQPDF        bool   `json:"hasQpdf"`
	HasGhostscript bool   `json:"hasGhostscript"`
	HasPDFToText   bool   `json:"hasPdfToText"`
	HasBrowserPDF  bool   `json:"hasBrowserPdf"`
	BrowserPath    string `json:"browserPath"`
}

// OperationResult summarizes a PDF Toolkit operation.
type OperationResult struct {
	OutputPath    string `json:"outputPath"`
	OrigSizeBytes int64  `json:"origSizeBytes"`
	NewSizeBytes  int64  `json:"newSizeBytes"`
	Engine        string `json:"engine"`
	Message       string `json:"message"`
}

func findExecutable(names ...string) string {
	for _, n := range names {
		if p, err := exec.LookPath(n); err == nil {
			return p
		}
	}
	return ""
}

func findHeadlessBrowser() string {
	if p := findExecutable("msedge", "msedge.exe", "google-chrome", "chrome", "chrome.exe", "chromium", "chromium-browser"); p != "" {
		return p
	}
	if runtime.GOOS == "windows" {
		candidates := []string{
			`C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe`,
			`C:\Program Files\Microsoft\Edge\Application\msedge.exe`,
			`C:\Program Files\Google\Chrome\Application\chrome.exe`,
			`C:\Program Files (x86)\Google\Chrome\Application\chrome.exe`,
		}
		for _, c := range candidates {
			if _, err := os.Stat(c); err == nil {
				return c
			}
		}
	}
	return ""
}

// DetectTools checks available system PDF utilities.
func DetectTools() ToolStatus {
	br := findHeadlessBrowser()
	return ToolStatus{
		HasQPDF:        findExecutable("qpdf", "qpdf.exe") != "",
		HasGhostscript: findExecutable("gs", "gswin64c", "gswin64c.exe", "gswin32c.exe") != "",
		HasPDFToText:   findExecutable("pdftotext", "pdftotext.exe") != "",
		HasBrowserPDF:  br != "",
		BrowserPath:    br,
	}
}

var (
	rePDFStream  = regexp.MustCompile(`(?s)stream\r?\n(.*?)\r?\nendstream`)
	rePDFLiteral = regexp.MustCompile(`\(([^()\\]*(?:\\.[^()\\]*)*)\)`)
)

// ExtractText extracts readable text from a PDF using pdftotext if installed, or a pure-Go stream parser.
func ExtractText(pdfPath string) (string, string, error) {
	absPath, err := filepath.Abs(pdfPath)
	if err != nil {
		return "", "", err
	}
	if p := findExecutable("pdftotext", "pdftotext.exe"); p != "" {
		cmd := procutil.Command(p, "-enc", "UTF-8", absPath, "-")
		out, err := cmd.Output()
		if err == nil && len(bytes.TrimSpace(out)) > 0 {
			return string(out), "pdftotext", nil
		}
	}

	raw, err := os.ReadFile(absPath)
	if err != nil {
		return "", "", err
	}
	if !bytes.HasPrefix(raw, []byte("%PDF-")) {
		return "", "", fmt.Errorf("not a valid PDF file")
	}

	var b strings.Builder
	extractLiterals := func(chunk []byte) {
		for _, m := range rePDFLiteral.FindAllSubmatch(chunk, -1) {
			s := unescapePDFString(string(m[1]))
			if strings.TrimSpace(s) != "" {
				b.WriteString(s)
				b.WriteByte(' ')
			}
		}
	}

	for _, sm := range rePDFStream.FindAllSubmatch(raw, -1) {
		body := sm[1]
		if zr, zerr := zlib.NewReader(bytes.NewReader(body)); zerr == nil {
			dec, _ := io.ReadAll(io.LimitReader(zr, 4*1024*1024))
			_ = zr.Close()
			if bytes.Contains(dec, []byte("BT")) || bytes.Contains(dec, []byte("Tj")) || bytes.Contains(dec, []byte("TJ")) {
				extractLiterals(dec)
				b.WriteByte('\n')
			}
		} else if bytes.Contains(body, []byte("BT")) && bytes.Contains(body, []byte("Tj")) {
			extractLiterals(body)
			b.WriteByte('\n')
		}
	}
	text := strings.TrimSpace(b.String())
	if text == "" {
		return "", "pure-go", fmt.Errorf("no uncompressed/Flate text layer found (PDF may be scanned imagery — use Scan & OCR or install pdftotext)")
	}
	return text, "pure-go", nil
}

func unescapePDFString(s string) string {
	r := strings.NewReplacer(
		`\n`, "\n",
		`\r`, "\r",
		`\t`, "\t",
		`\(`, "(",
		`\)`, ")",
		`\\`, `\`,
	)
	return r.Replace(s)
}

// MergePDFs combines multiple PDF files into outputPath (pure-Go pdfcpu first, then qpdf/Ghostscript).
func MergePDFs(inputs []string, outputPath string) (*OperationResult, error) {
	if res, err := MergePDFsPureGo(inputs, outputPath); err == nil {
		return res, nil
	}
	if len(inputs) < 2 {
		return nil, fmt.Errorf("select at least 2 PDF files to merge")
	}
	var origTotal int64
	for _, p := range inputs {
		if st, err := os.Stat(p); err == nil {
			origTotal += st.Size()
		}
	}
	if qpdf := findExecutable("qpdf", "qpdf.exe"); qpdf != "" {
		args := []string{"--empty", "--pages"}
		args = append(args, inputs...)
		args = append(args, "--", outputPath)
		if out, err := procutil.Command(qpdf, args...).CombinedOutput(); err != nil {
			return nil, fmt.Errorf("qpdf merge failed: %v (%s)", err, strings.TrimSpace(string(out)))
		}
		st, _ := os.Stat(outputPath)
		return &OperationResult{OutputPath: outputPath, OrigSizeBytes: origTotal, NewSizeBytes: st.Size(), Engine: "qpdf", Message: fmt.Sprintf("Merged %d PDFs cleanly", len(inputs))}, nil
	}
	if gs := findExecutable("gs", "gswin64c", "gswin64c.exe"); gs != "" {
		args := []string{"-dBATCH", "-dNOPAUSE", "-q", "-sDEVICE=pdfwrite", "-sOutputFile=" + outputPath}
		args = append(args, inputs...)
		if out, err := procutil.Command(gs, args...).CombinedOutput(); err != nil {
			return nil, fmt.Errorf("Ghostscript merge failed: %v (%s)", err, strings.TrimSpace(string(out)))
		}
		st, _ := os.Stat(outputPath)
		return &OperationResult{OutputPath: outputPath, OrigSizeBytes: origTotal, NewSizeBytes: st.Size(), Engine: "ghostscript", Message: fmt.Sprintf("Merged %d PDFs cleanly", len(inputs))}, nil
	}
	return nil, fmt.Errorf("PDF merge requires qpdf or Ghostscript on PATH (install free qpdf or Ghostscript and restart)")
}

// SplitPDF extracts a page range (e.g. "1-5" or "1,3,7-10") from inputPath into outputPath (pure-Go pdfcpu first).
func SplitPDF(inputPath, pageRange, outputPath string) (*OperationResult, error) {
	pageRange = strings.TrimSpace(pageRange)
	if pageRange == "" {
		pageRange = "1"
	}
	origStat, err := os.Stat(inputPath)
	if err != nil {
		return nil, err
	}
	if sel := parsePageSelection(pageRange); len(sel) > 0 {
		if err := os.MkdirAll(filepath.Dir(outputPath), 0o755); err == nil {
			if err := api.CollectFile(context.Background(), inputPath, outputPath, sel, model.NewDefaultConfiguration()); err == nil {
				st, _ := os.Stat(outputPath)
				return &OperationResult{OutputPath: outputPath, OrigSizeBytes: origStat.Size(), NewSizeBytes: st.Size(), Engine: "pdfcpu (pure Go)", Message: fmt.Sprintf("Extracted pages %s", pageRange)}, nil
			}
		}
	}
	if qpdf := findExecutable("qpdf", "qpdf.exe"); qpdf != "" {
		args := []string{"--empty", "--pages", inputPath, pageRange, "--", outputPath}
		if out, err := procutil.Command(qpdf, args...).CombinedOutput(); err != nil {
			return nil, fmt.Errorf("qpdf split failed: %v (%s)", err, strings.TrimSpace(string(out)))
		}
		st, _ := os.Stat(outputPath)
		return &OperationResult{OutputPath: outputPath, OrigSizeBytes: origStat.Size(), NewSizeBytes: st.Size(), Engine: "qpdf", Message: fmt.Sprintf("Extracted pages %s", pageRange)}, nil
	}
	return nil, fmt.Errorf("PDF split requires qpdf on PATH")
}

// CompressPDF optimizes/compresses a PDF using Ghostscript (preset: ebook, screen, printer) or qpdf.
func CompressPDF(inputPath, outputPath, preset string) (*OperationResult, error) {
	origStat, err := os.Stat(inputPath)
	if err != nil {
		return nil, err
	}
	if preset == "" {
		preset = "ebook"
	}
	if gs := findExecutable("gs", "gswin64c", "gswin64c.exe"); gs != "" {
		args := []string{
			"-sDEVICE=pdfwrite", "-dCompatibilityLevel=1.5",
			"-dPDFSETTINGS=/" + preset, "-dNOPAUSE", "-dQUIET", "-dBATCH",
			"-sOutputFile=" + outputPath, inputPath,
		}
		if out, err := procutil.Command(gs, args...).CombinedOutput(); err != nil {
			return nil, fmt.Errorf("Ghostscript compress failed: %v (%s)", err, strings.TrimSpace(string(out)))
		}
		st, _ := os.Stat(outputPath)
		return &OperationResult{OutputPath: outputPath, OrigSizeBytes: origStat.Size(), NewSizeBytes: st.Size(), Engine: "ghostscript", Message: fmt.Sprintf("Compressed using /%s profile", preset)}, nil
	}
	if qpdf := findExecutable("qpdf", "qpdf.exe"); qpdf != "" {
		args := []string{"--stream-data=compress", "--object-streams=generate", inputPath, outputPath}
		if out, err := procutil.Command(qpdf, args...).CombinedOutput(); err != nil {
			return nil, fmt.Errorf("qpdf compress failed: %v (%s)", err, strings.TrimSpace(string(out)))
		}
		st, _ := os.Stat(outputPath)
		return &OperationResult{OutputPath: outputPath, OrigSizeBytes: origStat.Size(), NewSizeBytes: st.Size(), Engine: "qpdf", Message: "Recompressed PDF streams & object tables"}, nil
	}
	return OptimizePDFPureGo(inputPath, outputPath)
}

// EncryptPDF protects a PDF with AES-256 user/owner passwords (pure-Go pdfcpu first, qpdf fallback).
func EncryptPDF(inputPath, outputPath, userPass, ownerPass string) (*OperationResult, error) {
	if res, err := EncryptPDFPureGo(inputPath, outputPath, userPass, ownerPass); err == nil {
		return res, nil
	}
	origStat, err := os.Stat(inputPath)
	if err != nil {
		return nil, err
	}
	if ownerPass == "" {
		ownerPass = userPass
	}
	if qpdf := findExecutable("qpdf", "qpdf.exe"); qpdf != "" {
		args := []string{"--encrypt", userPass, ownerPass, "256", "--", inputPath, outputPath}
		if out, err := procutil.Command(qpdf, args...).CombinedOutput(); err != nil {
			return nil, fmt.Errorf("qpdf encrypt failed: %v (%s)", err, strings.TrimSpace(string(out)))
		}
		st, _ := os.Stat(outputPath)
		return &OperationResult{OutputPath: outputPath, OrigSizeBytes: origStat.Size(), NewSizeBytes: st.Size(), Engine: "qpdf", Message: "Encrypted with AES-256"}, nil
	}
	return nil, fmt.Errorf("PDF AES-256 encryption requires qpdf on PATH")
}

// HTMLToPDF renders a self-contained HTML document (e.g. Markdown or XHTML) to PDF via headless Edge/Chrome.
func HTMLToPDF(htmlContent, outputPath string) (*OperationResult, error) {
	br := findHeadlessBrowser()
	if br == "" {
		return nil, fmt.Errorf("no Chromium/Edge headless browser found for HTML-to-PDF rendering")
	}
	tmpHTML := filepath.Join(os.TempDir(), fmt.Sprintf("ebookbuild-print-%d.html", time.Now().UnixNano()))
	if err := os.WriteFile(tmpHTML, []byte(htmlContent), 0o644); err != nil {
		return nil, err
	}
	defer os.Remove(tmpHTML)

	fileURL := "file:///" + strings.TrimPrefix(filepath.ToSlash(tmpHTML), "/")
	cmd := procutil.Command(br, "--headless=new", "--disable-gpu", "--no-pdf-header-footer", "--print-to-pdf="+outputPath, fileURL)
	if out, err := cmd.CombinedOutput(); err != nil {
		// Retry with legacy --headless flag for older Chromium builds
		cmd2 := procutil.Command(br, "--headless", "--disable-gpu", "--print-to-pdf="+outputPath, fileURL)
		if out2, err2 := cmd2.CombinedOutput(); err2 != nil {
			return nil, fmt.Errorf("headless PDF print failed: %v (%s / %s)", err2, strings.TrimSpace(string(out)), strings.TrimSpace(string(out2)))
		}
	}
	st, err := os.Stat(outputPath)
	if err != nil {
		return nil, err
	}
	return &OperationResult{
		OutputPath:   outputPath,
		NewSizeBytes: st.Size(),
		Engine:       filepath.Base(br),
		Message:      "Rendered print-ready PDF from HTML/Markdown",
	}, nil
}

// GeneratePureGoSignedPDF writes a valid, self-contained single-page PDF 1.4 e-signature proof/certificate
// in 100% pure Go with zero external dependencies.
func GeneratePureGoSignedPDF(title, signerName, reason, bodyText, outputPath string) (*OperationResult, error) {
	if title == "" {
		title = "Ebookbuild Studio Signed Proof"
	}
	ts := time.Now().UTC().Format("2006-01-02 15:04:05 UTC")
	lines := []string{
		title,
		"------------------------------------------------------------",
		fmt.Sprintf("Digitally Signed By: %s", signerName),
		fmt.Sprintf("Reason / Approval:   %s", reason),
		fmt.Sprintf("Timestamp:           %s", ts),
		"------------------------------------------------------------",
		"",
	}
	for _, rawLine := range strings.Split(strings.ReplaceAll(bodyText, "\r\n", "\n"), "\n") {
		for len(rawLine) > 82 {
			lines = append(lines, rawLine[:82])
			rawLine = rawLine[82:]
		}
		lines = append(lines, rawLine)
		if len(lines) >= 46 {
			break
		}
	}

	var stream bytes.Buffer
	stream.WriteString("BT\n/F1 11 Tf\n54 748 Td\n14 TL\n")
	for i, l := range lines {
		esc := strings.NewReplacer(`\`, `\\`, `(`, `\(`, `)`, `\)`).Replace(asciiSafe(l))
		if i == 0 {
			stream.WriteString(fmt.Sprintf("(%s) Tj\n", esc))
		} else {
			stream.WriteString(fmt.Sprintf("T* (%s) Tj\n", esc))
		}
	}
	stream.WriteString("ET\n")

	var pdf bytes.Buffer
	pdf.WriteString("%PDF-1.4\n")
	offsets := make([]int, 6)

	writeObj := func(num int, body string) {
		offsets[num] = pdf.Len()
		fmt.Fprintf(&pdf, "%d 0 obj\n%s\nendobj\n", num, body)
	}
	writeObj(1, "<< /Type /Catalog /Pages 2 0 R >>")
	writeObj(2, "<< /Type /Pages /Kids [3 0 R] /Count 1 >>")
	writeObj(3, "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>")
	writeObj(4, "<< /Type /Font /Subtype /Type1 /BaseFont /Courier >>")
	writeObj(5, fmt.Sprintf("<< /Length %d >>\nstream\n%sendstream", stream.Len(), stream.String()))

	xrefPos := pdf.Len()
	pdf.WriteString("xref\n0 6\n0000000000 65535 f \n")
	for i := 1; i <= 5; i++ {
		fmt.Fprintf(&pdf, "%010d 00000 n \n", offsets[i])
	}
	fmt.Fprintf(&pdf, "trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n%d\n%%%%EOF\n", xrefPos)

	if err := os.MkdirAll(filepath.Dir(outputPath), 0o755); err != nil {
		return nil, err
	}
	if err := os.WriteFile(outputPath, pdf.Bytes(), 0o644); err != nil {
		return nil, err
	}
	return &OperationResult{
		OutputPath:   outputPath,
		NewSizeBytes: int64(pdf.Len()),
		Engine:       "pure-go PDF 1.4",
		Message:      fmt.Sprintf("Generated signed proof PDF (%s)", signerName),
	}, nil
}

func asciiSafe(s string) string {
	var b strings.Builder
	for _, r := range s {
		if r >= 32 && r <= 126 {
			b.WriteRune(r)
		} else {
			b.WriteByte(' ')
		}
	}
	return b.String()
}
