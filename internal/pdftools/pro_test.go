package pdftools

import (
	"bytes"
	"encoding/base64"
	"image"
	"image/color"
	"image/png"
	"os"
	"path/filepath"
	"testing"
)

func TestPureGoProPDFSuite(t *testing.T) {
	tmp := t.TempDir()
	p1 := filepath.Join(tmp, "doc1.pdf")
	p2 := filepath.Join(tmp, "doc2.pdf")
	if _, err := GeneratePureGoSignedPDF("Page One", "Tester", "Unit Test", "Hello world page 1.", p1); err != nil {
		t.Fatalf("gen p1: %v", err)
	}
	if _, err := GeneratePureGoSignedPDF("Page Two", "Tester", "Unit Test", "Hello world page 2.", p2); err != nil {
		t.Fatalf("gen p2: %v", err)
	}

	// 1. Merge 2 PDFs (pure Go pdfcpu!)
	merged := filepath.Join(tmp, "merged.pdf")
	mres, err := MergePDFsPureGo([]string{p1, p2}, merged)
	if err != nil || mres.NewSizeBytes == 0 {
		t.Fatalf("MergePDFsPureGo: %v", err)
	}

	// 2. iLovePDF Split by Ranges
	splitDir := filepath.Join(tmp, "splits")
	sres, err := SplitPDFByRanges(merged, splitDir, []string{"1", "2"}, false)
	if err != nil || len(sres.OutputFiles) != 2 {
		t.Fatalf("SplitPDFByRanges: err=%v files=%v", err, sres)
	}

	// 3. Organize Pages (reverse order + rotate page 1 by 90 deg)
	orgPath := filepath.Join(tmp, "organized.pdf")
	if _, err := OrganizePDFPages(merged, orgPath, []int{2, 1}, map[int]int{1: 90}); err != nil {
		t.Fatalf("OrganizePDFPages: %v", err)
	}

	// 4. Bates Numbering
	batesDir := filepath.Join(tmp, "bates")
	bres, err := ApplyBatesNumbering([]string{merged}, batesDir, BatesOptions{
		Prefix: "MP-", StartNumber: 100, Digits: 6, Position: "br", FontSize: 10, ColorHex: "#D31F26",
	})
	if err != nil || bres.PageCount != 2 {
		t.Fatalf("ApplyBatesNumbering: err=%v res=%+v", err, bres)
	}

	// 5. Watermark / Stamp
	wmPath := filepath.Join(tmp, "watermarked.pdf")
	if _, err := ApplyWatermarkOrStamp(merged, wmPath, StampOptions{
		Text: "ARC PROOF", Position: "c", FontSize: 36, Rotation: 45, Opacity: 0.3, ColorHex: "#D31F26", OnTop: true,
	}); err != nil {
		t.Fatalf("ApplyWatermarkOrStamp: %v", err)
	}

	// 6. Visual E-Signature PNG Stamp
	img := image.NewRGBA(image.Rect(0, 0, 80, 30))
	for x := 5; x < 75; x++ {
		img.SetRGBA(x, 15, color.RGBA{R: 10, G: 30, B: 140, A: 255})
	}
	var pbuf bytes.Buffer
	_ = png.Encode(&pbuf, img)
	dataURL := "data:image/png;base64," + base64.StdEncoding.EncodeToString(pbuf.Bytes())
	sigPath := filepath.Join(tmp, "signed.pdf")
	if _, err := ApplyVisualSignature(merged, sigPath, VisualSignOptions{
		Page: 1, DataURL: dataURL, XPct: 0.15, YPct: 0.72, WidthPct: 0.25, SignerName: "Motley Press", IncludeDate: true,
	}); err != nil {
		t.Fatalf("ApplyVisualSignature: %v", err)
	}

	// 7. Permanent Redaction Box
	redPath := filepath.Join(tmp, "redacted.pdf")
	if _, err := ApplyRedactionBoxes(merged, redPath, []RedactionBox{{Page: 1, XPct: 0.1, YPct: 0.2, WPct: 0.3, HPct: 0.05}}); err != nil {
		t.Fatalf("ApplyRedactionBoxes: %v", err)
	}

	// 8. Preflight
	pf, err := PreflightPDF(merged)
	if err != nil || pf.PageCount != 2 {
		t.Fatalf("PreflightPDF: err=%v pf=%+v", err, pf)
	}

	// 9. Encrypt + Decrypt AES-256
	encPath := filepath.Join(tmp, "enc.pdf")
	decPath := filepath.Join(tmp, "dec.pdf")
	if _, err := EncryptPDFPureGo(merged, encPath, "secret", "owner"); err != nil {
		t.Fatalf("EncryptPDFPureGo: %v", err)
	}
	if _, err := DecryptPDFPureGo(encPath, decPath, "secret"); err != nil {
		t.Fatalf("DecryptPDFPureGo: %v", err)
	}
	if st, err := os.Stat(decPath); err != nil || st.Size() == 0 {
		t.Fatalf("decrypted PDF missing: %v", err)
	}
}
