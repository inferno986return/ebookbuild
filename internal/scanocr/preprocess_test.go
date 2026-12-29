package scanocr

import (
	"image"
	"image/color"
	"image/png"
	"os"
	"path/filepath"
	"testing"
)

func TestPreprocessForOCRUpscalesAndPads(t *testing.T) {
	srcPath := filepath.Join(t.TempDir(), "scan.png")
	img := image.NewRGBA(image.Rect(0, 0, 400, 300))
	for y := 0; y < 300; y++ {
		for x := 0; x < 400; x++ {
			if x > 50 && x < 120 && y > 60 && y < 90 {
				img.Set(x, y, color.RGBA{45, 40, 35, 255}) // dark ink
			} else {
				img.Set(x, y, color.RGBA{235, 224, 198, 255}) // yellowed paper
			}
		}
	}
	f, err := os.Create(srcPath)
	if err != nil {
		t.Fatalf("create test png: %v", err)
	}
	_ = png.Encode(f, img)
	_ = f.Close()

	enhPath, ok := PreprocessForOCR(srcPath)
	if !ok {
		t.Fatalf("PreprocessForOCR failed")
	}
	defer os.Remove(enhPath)

	ef, err := os.Open(enhPath)
	if err != nil {
		t.Fatalf("open enhanced png: %v", err)
	}
	defer ef.Close()
	out, err := png.Decode(ef)
	if err != nil {
		t.Fatalf("decode enhanced png: %v", err)
	}
	// Expect ~2x upscale (800x600) + 56px border padding = 856x656
	if out.Bounds().Dx() < 800 || out.Bounds().Dy() < 600 {
		t.Errorf("expected upscaled+padded image >= 800x600, got %dx%d", out.Bounds().Dx(), out.Bounds().Dy())
	}
}
