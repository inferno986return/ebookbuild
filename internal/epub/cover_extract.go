package epub

import (
	"archive/zip"
	"bytes"
	"encoding/base64"
	"encoding/xml"
	"fmt"
	"image"
	"image/color"
	"image/draw"
	_ "image/gif"
	"image/jpeg"
	_ "image/png"
	"io"
	"os"
	"path"
	"path/filepath"
	"regexp"
	"strings"
)

var (
	reCoverImgSrc     = regexp.MustCompile(`(?is)<img\b[^>]*\bsrc\s*=\s*(?:"([^"]+)"|'([^']+)')`)
	reCoverSVGHref    = regexp.MustCompile(`(?is)<image\b[^>]*\b(?:xlink:)?href\s*=\s*(?:"([^"]+)"|'([^']+)')`)
	reEncDataOpenTag  = regexp.MustCompile(`(?i)<(?:[a-z0-9_-]+:)?encrypteddata\b`)
)

// latin1Reader converts ISO-8859-1 / Windows-1252 single-byte XML streams into UTF-8
// so older ADE / EPUB 2 files declaring encoding="ISO-8859-1" parse without error.
type latin1Reader struct {
	r   io.Reader
	buf []byte
}

func (l *latin1Reader) Read(p []byte) (int, error) {
	if len(l.buf) == 0 {
		raw := make([]byte, 4096)
		n, err := l.r.Read(raw)
		if n > 0 {
			var out bytes.Buffer
			out.Grow(n * 2)
			for _, b := range raw[:n] {
				out.WriteRune(rune(b))
			}
			l.buf = out.Bytes()
		}
		if len(l.buf) == 0 {
			return 0, err
		}
	}
	copied := copy(p, l.buf)
	l.buf = l.buf[copied:]
	return copied, nil
}

func permissiveXMLCharsetReader(charset string, input io.Reader) (io.Reader, error) {
	c := strings.ToLower(strings.TrimSpace(charset))
	switch c {
	case "utf-8", "utf8", "us-ascii", "ascii":
		return input, nil
	case "iso-8859-1", "latin1", "latin-1", "windows-1252", "cp1252", "iso_8859-1":
		return &latin1Reader{r: input}, nil
	default:
		return input, nil
	}
}

func unmarshalXMLPermissive(data []byte, v any) error {
	// Strip UTF-8 BOM if present
	data = bytes.TrimPrefix(data, []byte{0xEF, 0xBB, 0xBF})
	dec := xml.NewDecoder(bytes.NewReader(data))
	dec.CharsetReader = permissiveXMLCharsetReader
	dec.Entity = xml.HTMLEntity
	return dec.Decode(v)
}

func lookupZipEntryCI(files map[string]*zip.File, target string) (*zip.File, bool) {
	clean := path.Clean(strings.TrimPrefix(filepath.ToSlash(target), "/"))
	if f, ok := files[clean]; ok {
		return f, true
	}
	low := strings.ToLower(clean)
	for k, f := range files {
		if strings.ToLower(path.Clean(strings.TrimPrefix(filepath.ToSlash(k), "/"))) == low {
			return f, true
		}
	}
	return nil, false
}

// hasNonFontEncryption checks META-INF/encryption.xml for encrypted non-font assets
// (e.g. Adobe ADEPT / DRM-encrypted XHTML or cover images). Standard EPUB font obfuscation
// (idpf.org/2008/embedding or adobe.com/pdf/enc#RC on .otf/.ttf/.woff) is ignored.
func hasNonFontEncryption(data []byte) bool {
	s := strings.ToLower(string(data))
	if !strings.Contains(s, "encrypteddata") {
		return false
	}
	// Parse each EncryptedData block (including namespaced <enc:EncryptedData> used by Adobe ADEPT)
	blocks := reEncDataOpenTag.Split(s, -1)
	for _, blk := range blocks[1:] {
		if strings.Contains(blk, "idpf.org/2008/embedding") || strings.Contains(blk, "ns.adobe.com/pdf/enc#rc") {
			continue
		}
		if strings.Contains(blk, ".otf\"") || strings.Contains(blk, ".ttf\"") || strings.Contains(blk, ".woff\"") || strings.Contains(blk, ".woff2\"") {
			continue
		}
		if strings.Contains(blk, "cipherreference") {
			return true
		}
	}
	return false
}

// detectValidImageMIME inspects magic bytes so encrypted/corrupted ADE payloads are NEVER stored as broken covers.
func detectValidImageMIME(b []byte) (string, bool) {
	if len(b) < 4 {
		return "", false
	}
	if b[0] == 0xFF && b[1] == 0xD8 && b[2] == 0xFF {
		return "image/jpeg", true
	}
	if len(b) >= 8 && b[0] == 0x89 && b[1] == 'P' && b[2] == 'N' && b[3] == 'G' && b[4] == 0x0D && b[5] == 0x0A && b[6] == 0x1A && b[7] == 0x0A {
		return "image/png", true
	}
	if len(b) >= 6 && (string(b[:6]) == "GIF87a" || string(b[:6]) == "GIF89a") {
		return "image/gif", true
	}
	if len(b) >= 12 && string(b[:4]) == "RIFF" && string(b[8:12]) == "WEBP" {
		return "image/webp", true
	}
	head := strings.ToLower(strings.TrimSpace(string(b[:minInt(len(b), 512)])))
	if strings.Contains(head, "<svg") {
		return "image/svg+xml", true
	}
	return "", false
}

// normalizeCoverImage validates magic bytes, follows SVG <image> wrappers, converts CMYK JPEGs
// to browser-safe sRGB JPEGs, and downscales huge (>512KB / >640px) print-res covers to crisp thumbnails.
func normalizeCoverImage(filesByPath map[string]*zip.File, archivePath string, imgBytes []byte) (string, bool) {
	const maxRawCoverBytes = 32 * 1024 * 1024 // support commercial print-res covers up to 32 MB
	if len(imgBytes) == 0 || len(imgBytes) > maxRawCoverBytes {
		return "", false
	}
	mimeType, ok := detectValidImageMIME(imgBytes)
	if !ok {
		return "", false
	}

	// If the cover is an SVG wrapper referencing a relative raster image (<image xlink:href="cover.jpg"/>),
	// resolve and extract that raster image directly because standalone /library-cover/<id> cannot load relative ZIP links!
	if mimeType == "image/svg+xml" {
		if ref := firstImageHrefInMarkup(string(imgBytes)); ref != "" && !strings.HasPrefix(strings.ToLower(ref), "data:") {
			resolved := joinArchivePath(path.Dir(archivePath), ref)
			if rf, exists := lookupZipEntryCI(filesByPath, resolved); exists {
				if rb, err := readZipEntry(rf); err == nil {
					if dataURL, ok2 := normalizeCoverImage(filesByPath, resolved, rb); ok2 {
						return dataURL, true
					}
				}
			}
		}
		if len(imgBytes) <= 1024*1024 {
			return fmt.Sprintf("data:image/svg+xml;base64,%s", base64.StdEncoding.EncodeToString(imgBytes)), true
		}
		return "", false
	}

	// For JPEG/PNG/GIF: decode to catch CMYK JPEGs (common in Adobe InDesign / ADE commercial EPUBs!)
	// or oversized print-res covers (> 512 KB), and re-encode cleanly to sRGB JPEG thumbnail (max 600px wide).
	if mimeType == "image/jpeg" || mimeType == "image/png" || mimeType == "image/gif" {
		img, _, decErr := image.Decode(bytes.NewReader(imgBytes))
		if decErr == nil {
			_, isCMYK := img.(*image.CMYK)
			bounds := img.Bounds()
			w, h := bounds.Dx(), bounds.Dy()
			if isCMYK || w > 640 || len(imgBytes) > 512*1024 {
				targetW, targetH := w, h
				if targetW > 560 && targetW > 0 {
					targetH = int(float64(h) * (560.0 / float64(w)))
					targetW = 560
				}
				if targetH > 900 && targetH > 0 {
					targetW = int(float64(targetW) * (900.0 / float64(targetH)))
					targetH = 900
				}
				if targetW < 1 {
					targetW = 1
				}
				if targetH < 1 {
					targetH = 1
				}
				dst := resizeToSRGB(img, targetW, targetH)
				var out bytes.Buffer
				if err := jpeg.Encode(&out, dst, &jpeg.Options{Quality: 86}); err == nil && out.Len() > 0 {
					return "data:image/jpeg;base64," + base64.StdEncoding.EncodeToString(out.Bytes()), true
				}
			}
		}
	}

	// Fallback: return verified raw bytes if reasonably sized (<= 4 MB)
	if len(imgBytes) <= 4*1024*1024 {
		return fmt.Sprintf("data:%s;base64,%s", mimeType, base64.StdEncoding.EncodeToString(imgBytes)), true
	}
	return "", false
}

// resizeToSRGB converts any Go image (including *image.CMYK!) into a clean sRGB *image.RGBA scaled to dstW x dstH.
func resizeToSRGB(src image.Image, dstW, dstH int) *image.RGBA {
	sb := src.Bounds()
	sw, sh := sb.Dx(), sb.Dy()
	dst := image.NewRGBA(image.Rect(0, 0, dstW, dstH))
	// White background for transparent PNG covers
	draw.Draw(dst, dst.Bounds(), &image.Uniform{color.White}, image.Point{}, draw.Src)
	if sw == dstW && sh == dstH {
		draw.Draw(dst, dst.Bounds(), src, sb.Min, draw.Over)
		return dst
	}
	for y := 0; y < dstH; y++ {
		sy := sb.Min.Y + (y*sh)/dstH
		for x := 0; x < dstW; x++ {
			sx := sb.Min.X + (x*sw)/dstW
			c := color.RGBAModel.Convert(src.At(sx, sy)).(color.RGBA)
			if c.A < 255 {
				// Alpha-blend over white
				a := uint32(c.A)
				inv := 255 - a
				c.R = uint8((uint32(c.R)*a + 255*inv) / 255)
				c.G = uint8((uint32(c.G)*a + 255*inv) / 255)
				c.B = uint8((uint32(c.B)*a + 255*inv) / 255)
				c.A = 255
			}
			dst.SetRGBA(x, y, c)
		}
	}
	return dst
}

func firstImageHrefInMarkup(markup string) string {
	if m := reCoverImgSrc.FindStringSubmatch(markup); m != nil {
		if m[1] != "" {
			return strings.TrimSpace(m[1])
		}
		return strings.TrimSpace(m[2])
	}
	if m := reCoverSVGHref.FindStringSubmatch(markup); m != nil {
		if m[1] != "" {
			return strings.TrimSpace(m[1])
		}
		return strings.TrimSpace(m[2])
	}
	return ""
}

func extractCoverFromXHTML(filesByPath map[string]*zip.File, xhtmlArchivePath string) string {
	xf, ok := lookupZipEntryCI(filesByPath, xhtmlArchivePath)
	if !ok {
		return ""
	}
	raw, err := readZipEntry(xf)
	if err != nil || len(raw) == 0 {
		return ""
	}
	ref := firstImageHrefInMarkup(string(raw))
	if ref == "" {
		return ""
	}
	if strings.HasPrefix(strings.ToLower(ref), "data:image/") {
		return ref
	}
	refNoFrag, _ := splitHrefFragment(ref)
	imgPath := joinArchivePath(path.Dir(xhtmlArchivePath), refNoFrag)
	if imgFile, exists := lookupZipEntryCI(filesByPath, imgPath); exists {
		if imgBytes, err := readZipEntry(imgFile); err == nil {
			if dataURL, ok2 := normalizeCoverImage(filesByPath, imgPath, imgBytes); ok2 {
				return dataURL
			}
		}
	}
	return ""
}

func extractBestEPUBCoverDataURL(filesByPath map[string]*zip.File, opfDir string, opf opfLibraryDoc, coverMetaID string) string {
	tryImagePath := func(href string) string {
		if href == "" {
			return ""
		}
		cleanHref, _ := splitHrefFragment(href)
		full := joinArchivePath(opfDir, cleanHref)
		zf, ok := lookupZipEntryCI(filesByPath, full)
		if !ok {
			return ""
		}
		raw, err := readZipEntry(zf)
		if err != nil {
			return ""
		}
		if dataURL, ok2 := normalizeCoverImage(filesByPath, full, raw); ok2 {
			return dataURL
		}
		return ""
	}

	byID := make(map[string]struct{ href, mediaType, props string }, len(opf.Manifest.Items))
	for _, it := range opf.Manifest.Items {
		byID[it.ID] = struct{ href, mediaType, props string }{it.Href, it.MediaType, it.Properties}
	}

	// 1. EPUB 3 properties="cover-image"
	for _, it := range opf.Manifest.Items {
		for _, p := range strings.Fields(it.Properties) {
			if p == "cover-image" {
				if u := tryImagePath(it.Href); u != "" {
					return u
				}
			}
		}
	}

	// 2. EPUB 2 <meta name="cover" content="..."/> (handles ID -> image, ID -> cover XHTML, OR direct href/filename!)
	if coverMetaID != "" {
		if item, ok := byID[coverMetaID]; ok {
			if strings.HasPrefix(strings.ToLower(item.mediaType), "image/") {
				if u := tryImagePath(item.href); u != "" {
					return u
				}
			} else if strings.Contains(strings.ToLower(item.mediaType), "html") || strings.HasSuffix(strings.ToLower(item.href), ".xhtml") || strings.HasSuffix(strings.ToLower(item.href), ".html") {
				if u := extractCoverFromXHTML(filesByPath, joinArchivePath(opfDir, item.href)); u != "" {
					return u
				}
			}
		}
		// Some ADE/Calibre EPUBs put the relative href or filename directly into <meta name="cover" content="images/cover.jpg"/>
		if u := tryImagePath(coverMetaID); u != "" {
			return u
		}
		lowMeta := strings.ToLower(coverMetaID)
		for _, it := range opf.Manifest.Items {
			if strings.EqualFold(it.Href, coverMetaID) || strings.EqualFold(path.Base(it.Href), lowMeta) {
				if strings.HasPrefix(strings.ToLower(it.MediaType), "image/") {
					if u := tryImagePath(it.Href); u != "" {
						return u
					}
				} else if u := extractCoverFromXHTML(filesByPath, joinArchivePath(opfDir, it.Href)); u != "" {
					return u
				}
			}
		}
	}

	// 3. EPUB 2 <guide><reference type="cover" href="..."/></guide>
	for _, ref := range opf.Guide.References {
		if strings.EqualFold(strings.TrimSpace(ref.Type), "cover") && strings.TrimSpace(ref.Href) != "" {
			hrefNoFrag, _ := splitHrefFragment(ref.Href)
			full := joinArchivePath(opfDir, hrefNoFrag)
			if u := tryImagePath(hrefNoFrag); u != "" {
				return u
			}
			if u := extractCoverFromXHTML(filesByPath, full); u != "" {
				return u
			}
		}
	}

	// 4. First spine XHTML item (very common in ADE / InDesign EPUBs where cover.xhtml embeds an ISBN-named JPEG!)
	if len(opf.Spine.Items) > 0 {
		if first, ok := byID[opf.Spine.Items[0].IDRef]; ok {
			if u := extractCoverFromXHTML(filesByPath, joinArchivePath(opfDir, first.href)); u != "" {
				return u
			}
		}
	}

	// 5. Filename heuristic (*cover* among manifest images, then any archive image named *cover*)
	for _, it := range opf.Manifest.Items {
		if strings.HasPrefix(strings.ToLower(it.MediaType), "image/") && strings.Contains(strings.ToLower(path.Base(it.Href)), "cover") {
			if u := tryImagePath(it.Href); u != "" {
				return u
			}
		}
	}
	for name, zf := range filesByPath {
		low := strings.ToLower(path.Base(name))
		if strings.Contains(low, "cover") && (strings.HasSuffix(low, ".jpg") || strings.HasSuffix(low, ".jpeg") || strings.HasSuffix(low, ".png") || strings.HasSuffix(low, ".webp")) {
			if raw, err := readZipEntry(zf); err == nil {
				if u, ok := normalizeCoverImage(filesByPath, name, raw); ok {
					return u
				}
			}
		}
	}
	return ""
}

// extractSiblingCoverFallback provides graceful cover art for cataloged DRM-protected ADE books
// by reading Adobe Digital Editions' own plain PNG thumbnail (Thumbnails/<BookFileName>.png)
// or a sibling cover.jpg/cover.png inside a single-book Calibre directory (alongside metadata.opf).
func extractSiblingCoverFallback(epubAbsPath string) string {
	dir := filepath.Dir(epubAbsPath)
	base := filepath.Base(epubAbsPath)

	// 1. Adobe Digital Editions plain PNG thumbnail: <dir>/Thumbnails/<BookFileName>.png
	adeThumb := filepath.Join(dir, "Thumbnails", base+".png")
	if raw, err := os.ReadFile(adeThumb); err == nil && len(raw) > 0 {
		if u, ok := normalizeCoverImage(nil, adeThumb, raw); ok {
			return u
		}
	}

	// 2. Single-book Calibre directory cover.jpg / cover.png (only when metadata.opf exists beside the EPUB)
	if _, err := os.Stat(filepath.Join(dir, "metadata.opf")); err == nil {
		for _, cand := range []string{"cover.jpg", "cover.jpeg", "cover.png", "cover.webp"} {
			p := filepath.Join(dir, cand)
			if raw, rerr := os.ReadFile(p); rerr == nil && len(raw) > 0 {
				if u, ok := normalizeCoverImage(nil, p, raw); ok {
					return u
				}
			}
		}
	}
	return ""
}
