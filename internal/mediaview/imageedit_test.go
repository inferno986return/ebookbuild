package mediaview

import (
	"image"
	"image/color"
	"image/png"
	"os"
	"path/filepath"
	"testing"
)

func TestPreviewAndCommitImageCropResize(t *testing.T) {
	dir := t.TempDir()
	srcPath := filepath.Join(dir, "sample.png")
	img := image.NewNRGBA(image.Rect(0, 0, 100, 80))
	for y := 0; y < 80; y++ {
		for x := 0; x < 100; x++ {
			img.SetNRGBA(x, y, color.NRGBA{R: uint8(x * 2), G: uint8(y * 3), B: 180, A: 200})
		}
	}
	f, err := os.Create(srcPath)
	if err != nil {
		t.Fatalf("create sample png: %v", err)
	}
	if err := png.Encode(f, img); err != nil {
		t.Fatalf("encode png: %v", err)
	}
	_ = f.Close()

	req := ImageEditRequest{
		SourcePath:   srcPath,
		CropX:        10,
		CropY:        10,
		CropW:        60,
		CropH:        40,
		ResizeW:      30,
		ResizeH:      20,
		OutputFormat: "jpeg",
		Quality:      85,
	}
	prev, err := PreviewEditImage(req)
	if err != nil {
		t.Fatalf("PreviewEditImage: %v", err)
	}
	if prev.Width != 30 || prev.Height != 20 || prev.Format != "JPEG" || prev.SizeBytes == 0 {
		t.Fatalf("unexpected preview result: %+v", prev)
	}

	outPath := filepath.Join(dir, "edited.jpg")
	committed, err := CommitEditImage(req, outPath)
	if err != nil {
		t.Fatalf("CommitEditImage: %v", err)
	}
	if committed.SavedPath != outPath {
		t.Fatalf("unexpected savedPath: %q", committed.SavedPath)
	}
	info, err := InspectImage(outPath)
	if err != nil {
		t.Fatalf("InspectImage edited: %v", err)
	}
	if info.Width != 30 || info.Height != 20 || info.Format != "JPEG" {
		t.Fatalf("unexpected inspected edited image: %+v", info)
	}
}
