package mediaview

import (
	"bytes"
	"encoding/binary"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestInspectBundledFonts(t *testing.T) {
	fontsDir := filepath.Join("..", "..", "frontend", "dist", "fonts")
	literata := filepath.Join(fontsDir, "Literata-Roman.ttf")
	if _, err := os.Stat(literata); err != nil {
		t.Skipf("bundled font not found: %v", err)
	}

	fi, err := InspectFont(literata)
	if err != nil {
		t.Fatalf("inspect Literata: %v", err)
	}
	if !strings.Contains(strings.ToLower(fi.Family), "literata") {
		t.Fatalf("expected Literata family, got %q", fi.Family)
	}
	if fi.GlyphCount < 100 || fi.UnitsPerEm < 256 || !fi.IsVariable || len(fi.Axes) == 0 {
		t.Fatalf("expected valid variable font metadata, got %+v", fi)
	}

	goudy := filepath.Join(fontsDir, "SortsMillGoudy-Regular.ttf")
	gi, err := InspectFont(goudy)
	if err != nil {
		t.Fatalf("inspect Goudy: %v", err)
	}
	if !strings.Contains(strings.ToLower(gi.Family), "goudy") || gi.GlyphCount < 100 {
		t.Fatalf("unexpected Goudy metadata: %+v", gi)
	}

	cascadia := filepath.Join(fontsDir, "CascadiaMono-Roman.ttf")
	ci, err := InspectFont(cascadia)
	if err != nil {
		t.Fatalf("inspect Cascadia Mono: %v", err)
	}
	if !ci.IsMonospace {
		t.Fatalf("expected Cascadia Mono to report IsMonospace=true, got %+v", ci)
	}
}

func TestInspectWOFF2Header(t *testing.T) {
	dir := t.TempDir()
	buf := make([]byte, 48)
	copy(buf[0:4], "wOF2")
	copy(buf[4:8], "OTTO")
	binary.BigEndian.PutUint16(buf[12:14], 11)
	binary.BigEndian.PutUint16(buf[24:26], 2)
	binary.BigEndian.PutUint16(buf[26:28], 1)
	p := filepath.Join(dir, "sample.woff2")
	if err := os.WriteFile(p, buf, 0o644); err != nil {
		t.Fatalf("write woff2: %v", err)
	}
	fi, err := InspectFont(p)
	if err != nil {
		t.Fatalf("inspect woff2: %v", err)
	}
	if !strings.Contains(fi.Format, "WOFF 2.0") || fi.TableCount != 11 || fi.Version != "2.1" {
		t.Fatalf("unexpected woff2 metadata: %+v", fi)
	}
}

func TestInspectPNGAPNGWebPGIFAndJPEGEXIF(t *testing.T) {
	dir := t.TempDir()

	// 1. APNG with RGBA + acTL (4 frames) + pHYs (300 DPI)
	var pngBuf bytes.Buffer
	pngBuf.Write([]byte{0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A})
	writePNGChunk := func(typ string, payload []byte) {
		_ = binary.Write(&pngBuf, binary.BigEndian, uint32(len(payload)))
		pngBuf.WriteString(typ)
		pngBuf.Write(payload)
		pngBuf.Write([]byte{0, 0, 0, 0}) // dummy CRC
	}
	ihdr := make([]byte, 13)
	binary.BigEndian.PutUint32(ihdr[0:4], 640)
	binary.BigEndian.PutUint32(ihdr[4:8], 480)
	ihdr[8] = 8 // 8-bit
	ihdr[9] = 6 // RGBA
	writePNGChunk("IHDR", ihdr)
	actl := make([]byte, 8)
	binary.BigEndian.PutUint32(actl[0:4], 4)
	writePNGChunk("acTL", actl)
	phys := make([]byte, 9)
	binary.BigEndian.PutUint32(phys[0:4], 11811) // 300 DPI in pixels/meter
	binary.BigEndian.PutUint32(phys[4:8], 11811)
	phys[8] = 1
	writePNGChunk("pHYs", phys)
	writePNGChunk("IEND", nil)

	apngPath := filepath.Join(dir, "anim.png")
	_ = os.WriteFile(apngPath, pngBuf.Bytes(), 0o644)
	apngInfo, err := InspectImage(apngPath)
	if err != nil {
		t.Fatalf("inspect apng: %v", err)
	}
	if apngInfo.Format != "APNG" || !apngInfo.HasAlpha || !apngInfo.IsAnimated || apngInfo.FrameCount != 4 || apngInfo.Width != 640 || apngInfo.Height != 480 || apngInfo.DPI != "300 DPI" {
		t.Fatalf("unexpected APNG info: %+v", apngInfo)
	}

	// 2. WebP VP8X (Alpha + Animated + 2 ANMF frames + EXIF)
	exifTIFF := buildSyntheticEXIF()
	var webpBody bytes.Buffer
	writeRIFFChunk := func(id string, data []byte) {
		webpBody.WriteString(id)
		_ = binary.Write(&webpBody, binary.LittleEndian, uint32(len(data)))
		webpBody.Write(data)
		if len(data)%2 == 1 {
			webpBody.WriteByte(0)
		}
	}
	vp8x := make([]byte, 10)
	vp8x[0] = 0x10 | 0x02 // alpha + animation
	// width = 320 (319 encoded in 24-bit LE), height = 240 (239)
	vp8x[4], vp8x[5], vp8x[6] = byte(319&0xFF), byte(319>>8), 0
	vp8x[7], vp8x[8], vp8x[9] = byte(239&0xFF), byte(239>>8), 0
	writeRIFFChunk("VP8X", vp8x)
	writeRIFFChunk("ANMF", make([]byte, 16))
	writeRIFFChunk("ANMF", make([]byte, 16))
	writeRIFFChunk("EXIF", exifTIFF)

	var webpFull bytes.Buffer
	webpFull.WriteString("RIFF")
	_ = binary.Write(&webpFull, binary.LittleEndian, uint32(4+webpBody.Len()))
	webpFull.WriteString("WEBP")
	webpFull.Write(webpBody.Bytes())

	webpPath := filepath.Join(dir, "sample.webp")
	_ = os.WriteFile(webpPath, webpFull.Bytes(), 0o644)
	webpInfo, err := InspectImage(webpPath)
	if err != nil {
		t.Fatalf("inspect webp: %v", err)
	}
	if webpInfo.Format != "WebP" || !webpInfo.HasAlpha || !webpInfo.IsAnimated || webpInfo.FrameCount != 2 || webpInfo.Width != 320 || webpInfo.Height != 240 {
		t.Fatalf("unexpected WebP info: %+v", webpInfo)
	}
	if len(webpInfo.EXIF) < 2 {
		t.Fatalf("expected WebP EXIF tags parsed, got %+v", webpInfo.EXIF)
	}

	// 3. JPEG with SOF0 + APP1 Exif
	var jpg bytes.Buffer
	jpg.Write([]byte{0xFF, 0xD8})
	app1Payload := append([]byte("Exif\x00\x00"), exifTIFF...)
	jpg.Write([]byte{0xFF, 0xE1})
	_ = binary.Write(&jpg, binary.BigEndian, uint16(len(app1Payload)+2))
	jpg.Write(app1Payload)
	sof0 := []byte{8, 0x04, 0x00, 0x03, 0x00, 3} // 1024 height x 768 width, 3 comps
	jpg.Write([]byte{0xFF, 0xC0})
	_ = binary.Write(&jpg, binary.BigEndian, uint16(len(sof0)+2))
	jpg.Write(sof0)
	jpg.Write([]byte{0xFF, 0xD9})

	jpgPath := filepath.Join(dir, "photo.jpg")
	_ = os.WriteFile(jpgPath, jpg.Bytes(), 0o644)
	jpgInfo, err := InspectImage(jpgPath)
	if err != nil {
		t.Fatalf("inspect jpeg: %v", err)
	}
	if jpgInfo.Format != "JPEG" || jpgInfo.Width != 768 || jpgInfo.Height != 1024 {
		t.Fatalf("unexpected JPEG info: %+v", jpgInfo)
	}
	foundCamera := false
	for _, e := range jpgInfo.EXIF {
		if e.Tag == "Camera Make" && e.Value == "MotleyCam" {
			foundCamera = true
		}
	}
	if !foundCamera {
		t.Fatalf("expected Camera Make EXIF entry, got %+v", jpgInfo.EXIF)
	}
}

func buildSyntheticEXIF() []byte {
	var buf bytes.Buffer
	buf.WriteString("II")
	_ = binary.Write(&buf, binary.LittleEndian, uint16(42))
	_ = binary.Write(&buf, binary.LittleEndian, uint32(8)) // IFD0 at offset 8

	// IFD0: 2 entries (Make + Orientation) => 2 + 24 + 4 = 30 bytes -> string data at offset 38
	_ = binary.Write(&buf, binary.LittleEndian, uint16(2))
	makeStr := "MotleyCam\x00"
	// Entry 1: Tag 0x010F (Make), ASCII (2), count len(makeStr), offset 38
	_ = binary.Write(&buf, binary.LittleEndian, uint16(0x010F))
	_ = binary.Write(&buf, binary.LittleEndian, uint16(2))
	_ = binary.Write(&buf, binary.LittleEndian, uint32(len(makeStr)))
	_ = binary.Write(&buf, binary.LittleEndian, uint32(38))
	// Entry 2: Tag 0x0112 (Orientation), SHORT (3), count 1, inline value 1
	_ = binary.Write(&buf, binary.LittleEndian, uint16(0x0112))
	_ = binary.Write(&buf, binary.LittleEndian, uint16(3))
	_ = binary.Write(&buf, binary.LittleEndian, uint32(1))
	_ = binary.Write(&buf, binary.LittleEndian, uint32(1))
	// Next IFD offset = 0
	_ = binary.Write(&buf, binary.LittleEndian, uint32(0))
	buf.WriteString(makeStr)
	return buf.Bytes()
}
