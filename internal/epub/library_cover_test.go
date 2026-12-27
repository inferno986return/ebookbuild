package epub

import (
	"archive/zip"
	"bytes"
	"image"
	"image/color"
	"image/jpeg"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func buildSyntheticEPUB(t *testing.T, files map[string][]byte) string {
	t.Helper()
	p := filepath.Join(t.TempDir(), "ade_book.epub")
	f, err := os.Create(p)
	if err != nil {
		t.Fatalf("create epub: %v", err)
	}
	zw := zip.NewWriter(f)
	// Always write mimetype first, uncompressed
	if mt, ok := files["mimetype"]; ok {
		hdr := &zip.FileHeader{Name: "mimetype", Method: zip.Store}
		w, _ := zw.CreateHeader(hdr)
		_, _ = w.Write(mt)
	}
	for name, content := range files {
		if name == "mimetype" {
			continue
		}
		w, _ := zw.Create(name)
		_, _ = w.Write(content)
	}
	_ = zw.Close()
	_ = f.Close()
	return p
}

func makeSampleJPEG(t *testing.T, cmyk bool) []byte {
	t.Helper()
	var buf bytes.Buffer
	if cmyk {
		img := image.NewCMYK(image.Rect(0, 0, 80, 120))
		for y := 0; y < 120; y++ {
			for x := 0; x < 80; x++ {
				img.SetCMYK(x, y, color.CMYK{C: 20, M: 180, Y: 160, K: 10})
			}
		}
		if err := jpeg.Encode(&buf, img, &jpeg.Options{Quality: 85}); err != nil {
			t.Fatalf("encode cmyk jpeg: %v", err)
		}
		return buf.Bytes()
	}
	img := image.NewRGBA(image.Rect(0, 0, 80, 120))
	for y := 0; y < 120; y++ {
		for x := 0; x < 80; x++ {
			img.SetRGBA(x, y, color.RGBA{R: 180, G: 30, B: 40, A: 255})
		}
	}
	if err := jpeg.Encode(&buf, img, &jpeg.Options{Quality: 85}); err != nil {
		t.Fatalf("encode rgb jpeg: %v", err)
	}
	return buf.Bytes()
}

func TestADEDeDRMedCoverSVGWrapperURLDecodeAndCMYK(t *testing.T) {
	cmykCover := makeSampleJPEG(t, true)
	epubPath := buildSyntheticEPUB(t, map[string][]byte{
		"mimetype": []byte("application/epub+zip"),
		"META-INF/container.xml": []byte(`<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles>
</container>`),
		"OEBPS/content.opf": []byte(`<?xml version="1.0" encoding="ISO-8859-1"?>
<package xmlns="http://www.idpf.org/2007/opf" version="2.0" unique-identifier="uid">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:title>ADE Publisher Edition</dc:title>
    <dc:language>en</dc:language>
    <dc:identifier id="uid">urn:isbn:9780123456789</dc:identifier>
    <meta name="cover" content="cover-page"/>
  </metadata>
  <manifest>
    <item id="cover-page" href="Text/cover.xhtml" media-type="application/xhtml+xml"/>
    <item id="img-isbn" href="Images/9780123456789%20Final.jpg" media-type="image/jpg"/>
  </manifest>
  <spine>
    <itemref idref="cover-page"/>
  </spine>
  <guide>
    <reference type="cover" title="Cover" href="Text/cover.xhtml"/>
  </guide>
</package>`),
		"OEBPS/Text/cover.xhtml": []byte(`<?xml version="1.0" encoding="ISO-8859-1"?>
<html xmlns="http://www.w3.org/1999/xhtml">
<head><title>Cover</title></head>
<body>
  <svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 80 120">
    <image width="80" height="120" xlink:href="../images/9780123456789%20final.JPG"/>
  </svg>
</body>
</html>`),
		// Intentionally different casing on disk vs SVG href + unescaped space in ZIP!
		"OEBPS/Images/9780123456789 Final.jpg": cmykCover,
	})

	book, err := ExtractLibraryBook(epubPath, "Published")
	if err != nil {
		t.Fatalf("ExtractLibraryBook failed: %v", err)
	}
	if !strings.HasPrefix(book.CoverDataURL, "data:image/jpeg;base64,") {
		t.Fatalf("expected valid normalized JPEG cover from SVG-wrapped ISBN cover, got %q", book.CoverDataURL[:minInt(len(book.CoverDataURL), 60)])
	}
	if book.ErrorsCount != 0 {
		t.Fatalf("expected 0 validation errors on URL-encoded ISO-8859-1 ADE EPUB, got %d: %s", book.ErrorsCount, book.DiagnosticsJSON)
	}
}

func TestStillEncryptedADEPTEPUBSkipsGarbageCoverAndFlagsDRM(t *testing.T) {
	epubPath := buildSyntheticEPUB(t, map[string][]byte{
		"mimetype": []byte("application/epub+zip"),
		"META-INF/container.xml": []byte(`<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles>
</container>`),
		"META-INF/encryption.xml": []byte(`<?xml version="1.0"?>
<encryption xmlns="urn:oasis:names:tc:opendocument:xmlns:container" xmlns:enc="http://www.w3.org/2001/04/xmlenc#">
  <enc:EncryptedData>
    <enc:EncryptionMethod Algorithm="http://www.w3.org/2001/04/xmlenc#aes128-cbc"/>
    <enc:CipherData><enc:CipherReference URI="OEBPS/cover.jpg"/></enc:CipherData>
  </enc:EncryptedData>
</encryption>`),
		"OEBPS/content.opf": []byte(`<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="2.0" unique-identifier="uid">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:title>Still Encrypted ADE Book</dc:title>
    <dc:language>en</dc:language>
    <dc:identifier id="uid">urn:isbn:9780000000001</dc:identifier>
    <meta name="cover" content="cov"/>
  </metadata>
  <manifest>
    <item id="cov" href="cover.jpg" media-type="image/jpeg"/>
    <item id="ch1" href="ch1.xhtml" media-type="application/xhtml+xml"/>
  </manifest>
  <spine><itemref idref="ch1"/></spine>
</package>`),
		"OEBPS/cover.jpg":  []byte{0x13, 0x77, 0x9A, 0x42, 0xDE, 0xAD, 0xBE, 0xEF, 0x01, 0x02, 0x03, 0x04}, // AES ciphertext, NOT JPEG!
		"OEBPS/ch1.xhtml": []byte(`<html xmlns="http://www.w3.org/1999/xhtml"><head><title>1</title></head><body><p>Hi</p></body></html>`),
	})

	book, err := ExtractLibraryBook(epubPath, "Published")
	if err != nil {
		t.Fatalf("ExtractLibraryBook failed: %v", err)
	}
	if book.CoverDataURL != "" {
		t.Fatalf("expected encrypted garbage cover NOT to be saved, got %q", book.CoverDataURL)
	}
	if !strings.Contains(book.DiagnosticsJSON, "DRM-001") {
		t.Fatalf("expected DRM-001 warning for lingering ADEPT encryption.xml, got %s", book.DiagnosticsJSON)
	}
}
