package docreaders

import (
	"archive/zip"
	"bytes"
	"image"
	"image/color"
	"image/png"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestOpenCBZAndOpenXPS(t *testing.T) {
	tmp := t.TempDir()

	// Build a 2-page CBZ with ComicInfo.xml
	cbzPath := filepath.Join(tmp, "issue1.cbz")
	var buf bytes.Buffer
	zw := zip.NewWriter(&buf)
	w, _ := zw.Create("ComicInfo.xml")
	_, _ = w.Write([]byte(`<ComicInfo><Title>Starlight</Title><Series>Motley Comics</Series><Number>1</Number></ComicInfo>`))
	var imgBuf bytes.Buffer
	img := image.NewRGBA(image.Rect(0, 0, 16, 16))
	img.SetRGBA(0, 0, color.RGBA{R: 200, G: 30, B: 30, A: 255})
	_ = png.Encode(&imgBuf, img)
	for _, name := range []string{"page10.png", "page2.png", "page1.png"} {
		pw, _ := zw.Create(name)
		_, _ = pw.Write(imgBuf.Bytes())
	}
	_ = zw.Close()
	_ = os.WriteFile(cbzPath, buf.Bytes(), 0o644)

	cbz, err := OpenCBZ(cbzPath)
	if err != nil {
		t.Fatalf("OpenCBZ: %v", err)
	}
	if len(cbz.Pages) != 3 || cbz.Pages[0].name != "page1.png" || cbz.Pages[2].name != "page10.png" || cbz.Meta.Title != "Starlight" {
		t.Fatalf("unexpected CBZ sort/meta: %+v", cbz.Meta)
	}

	// Build a minimal 1-page XPS
	xpsPath := filepath.Join(tmp, "proof.xps")
	var xbuf bytes.Buffer
	xzw := zip.NewWriter(&xbuf)
	fw, _ := xzw.Create("Documents/1/Pages/1.fpage")
	_, _ = fw.Write([]byte(`<FixedPage Width="612" Height="792"><Glyphs OriginX="72" OriginY="100" FontRenderingEmSize="16" Fill="#FF000000" UnicodeString="Hello OpenXPS"/></FixedPage>`))
	_ = xzw.Close()
	_ = os.WriteFile(xpsPath, xbuf.Bytes(), 0o644)

	xps, err := OpenXPS(xpsPath)
	if err != nil {
		t.Fatalf("OpenXPS: %v", err)
	}
	if xps.PageCount != 1 || !strings.Contains(xps.Pages[0].Text, "Hello OpenXPS") || !strings.Contains(xps.Pages[0].SVG, "<svg") {
		t.Fatalf("unexpected XPS parse: %+v", xps)
	}
}
