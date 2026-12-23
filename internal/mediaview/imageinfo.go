package mediaview

import (
	"bytes"
	"encoding/binary"
	"fmt"
	"math"
	"os"
	"path/filepath"
	"regexp"
	"strconv"
	"strings"
)

// EXIFEntry represents one human-readable EXIF metadata key/value pair.
type EXIFEntry struct {
	Tag   string `json:"tag"`
	Value string `json:"value"`
}

// ImageInfo holds parsed metadata, dimensions, transparency/animation flags, and EXIF for an image file.
type ImageInfo struct {
	FilePath    string      `json:"filePath"`
	FileName    string      `json:"fileName"`
	Format      string      `json:"format"`
	CodecInfo   string      `json:"codecInfo"`
	MimeType    string      `json:"mimeType"`
	SizeBytes   int64       `json:"sizeBytes"`
	Width       int         `json:"width"`
	Height      int         `json:"height"`
	AspectRatio string      `json:"aspectRatio"`
	Megapixels  string      `json:"megapixels"`
	DPI         string      `json:"dpi"`
	ColorInfo   string      `json:"colorInfo"`
	HasAlpha    bool        `json:"hasAlpha"`
	IsAnimated  bool        `json:"isAnimated"`
	FrameCount  int         `json:"frameCount"`
	URL         string      `json:"url"`
	EXIF        []EXIFEntry `json:"exif"`
}

// InspectImage inspects PNG/APNG, JPEG, GIF, WebP, AVIF, BMP, or ICO headers and EXIF metadata in pure Go.
func InspectImage(imgPath string) (*ImageInfo, error) {
	absPath, err := filepath.Abs(imgPath)
	if err != nil {
		return nil, err
	}
	stat, err := os.Stat(absPath)
	if err != nil {
		return nil, err
	}
	raw, err := os.ReadFile(absPath)
	if err != nil {
		return nil, err
	}
	if len(raw) < 8 {
		return nil, fmt.Errorf("file too small to be a valid image")
	}

	ext := strings.ToLower(filepath.Ext(absPath))
	info := &ImageInfo{
		FilePath:   absPath,
		FileName:   filepath.Base(absPath),
		MimeType:   imageMimeForExt(ext),
		SizeBytes:  stat.Size(),
		FrameCount: 1,
		EXIF:       []EXIFEntry{},
	}

	switch {
	case len(raw) >= 8 && bytes.Equal(raw[:8], []byte{0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A}):
		parsePNG(raw, info)
	case len(raw) >= 3 && raw[0] == 0xFF && raw[1] == 0xD8 && raw[2] == 0xFF:
		parseJPEG(raw, info)
	case len(raw) >= 6 && (string(raw[:6]) == "GIF87a" || string(raw[:6]) == "GIF89a"):
		parseGIF(raw, info)
	case len(raw) >= 12 && string(raw[:4]) == "RIFF" && string(raw[8:12]) == "WEBP":
		parseWebP(raw, info)
	case len(raw) >= 12 && string(raw[4:8]) == "ftyp" && (bytes.Contains(raw[8:minLen(len(raw), 32)], []byte("avif")) || bytes.Contains(raw[8:minLen(len(raw), 32)], []byte("avis"))):
		parseAVIF(raw, info)
	case len(raw) >= 26 && raw[0] == 'B' && raw[1] == 'M':
		parseBMP(raw, info)
	case len(raw) >= 22 && binary.LittleEndian.Uint16(raw[0:2]) == 0 && binary.LittleEndian.Uint16(raw[2:4]) == 1:
		parseICO(raw, info)
	case ext == ".svg" || bytes.Contains(raw[:minLen(len(raw), 512)], []byte("<svg")):
		parseSVG(raw, info)
	default:
		info.Format = strings.ToUpper(strings.TrimPrefix(ext, "."))
		if info.Format == "" {
			info.Format = "Image"
		}
	}

	if info.Width > 0 && info.Height > 0 {
		g := gcdInt(info.Width, info.Height)
		info.AspectRatio = fmt.Sprintf("%d:%d (%.2f)", info.Width/g, info.Height/g, float64(info.Width)/float64(info.Height))
		mp := float64(info.Width*info.Height) / 1_000_000.0
		if mp >= 0.1 {
			info.Megapixels = fmt.Sprintf("%.2f MP", mp)
		} else {
			info.Megapixels = fmt.Sprintf("%d px", info.Width*info.Height)
		}
	}

	return info, nil
}

func imageMimeForExt(ext string) string {
	switch ext {
	case ".png":
		return "image/png"
	case ".apng":
		return "image/apng"
	case ".jpg", ".jpeg":
		return "image/jpeg"
	case ".gif":
		return "image/gif"
	case ".webp":
		return "image/webp"
	case ".avif":
		return "image/avif"
	case ".bmp":
		return "image/bmp"
	case ".ico":
		return "image/x-icon"
	case ".svg":
		return "image/svg+xml"
	default:
		return "application/octet-stream"
	}
}

func parsePNG(raw []byte, info *ImageInfo) {
	info.Format = "PNG"
	info.MimeType = "image/png"
	pos := 8
	for pos+12 <= len(raw) {
		chunkLen := int(binary.BigEndian.Uint32(raw[pos : pos+4]))
		chunkType := string(raw[pos+4 : pos+8])
		dataStart := pos + 8
		dataEnd := dataStart + chunkLen
		if chunkLen < 0 || dataEnd+4 > len(raw) {
			break
		}
		data := raw[dataStart:dataEnd]
		switch chunkType {
		case "IHDR":
			if len(data) >= 13 {
				info.Width = int(binary.BigEndian.Uint32(data[0:4]))
				info.Height = int(binary.BigEndian.Uint32(data[4:8]))
				bitDepth := data[8]
				colorType := data[9]
				switch colorType {
				case 0:
					info.ColorInfo = fmt.Sprintf("%d-bit Grayscale", bitDepth)
				case 2:
					info.ColorInfo = fmt.Sprintf("%d-bit RGB", bitDepth)
				case 3:
					info.ColorInfo = fmt.Sprintf("%d-bit Indexed Palette", bitDepth)
				case 4:
					info.ColorInfo = fmt.Sprintf("%d-bit Grayscale + Alpha", bitDepth)
					info.HasAlpha = true
				case 6:
					info.ColorInfo = fmt.Sprintf("%d-bit RGBA", bitDepth)
					info.HasAlpha = true
				}
			}
		case "tRNS":
			info.HasAlpha = true
		case "acTL":
			if len(data) >= 8 {
				frames := int(binary.BigEndian.Uint32(data[0:4]))
				if frames > 1 {
					info.Format = "APNG"
					info.CodecInfo = "Animated PNG (acTL)"
					info.IsAnimated = true
					info.FrameCount = frames
				}
			}
		case "pHYs":
			if len(data) >= 9 && data[8] == 1 {
				ppuX := binary.BigEndian.Uint32(data[0:4])
				ppuY := binary.BigEndian.Uint32(data[4:8])
				if ppuX > 0 && ppuY > 0 {
					dpiX := int(math.Round(float64(ppuX) * 0.0254))
					dpiY := int(math.Round(float64(ppuY) * 0.0254))
					if dpiX == dpiY {
						info.DPI = fmt.Sprintf("%d DPI", dpiX)
					} else {
						info.DPI = fmt.Sprintf("%d × %d DPI", dpiX, dpiY)
					}
				}
			}
		case "eXIf":
			parseEXIFPayload(data, info)
		case "IEND":
			return
		}
		pos = dataEnd + 4
	}
}

func parseJPEG(raw []byte, info *ImageInfo) {
	info.Format = "JPEG"
	info.MimeType = "image/jpeg"
	pos := 2
	for pos+4 <= len(raw) {
		if raw[pos] != 0xFF {
			pos++
			continue
		}
		for pos < len(raw) && raw[pos] == 0xFF {
			pos++
		}
		if pos >= len(raw) {
			break
		}
		marker := raw[pos]
		pos++
		if marker == 0xD9 || marker == 0xDA { // EOI or SOS
			break
		}
		if marker == 0x01 || (marker >= 0xD0 && marker <= 0xD8) {
			continue
		}
		if pos+2 > len(raw) {
			break
		}
		segLen := int(binary.BigEndian.Uint16(raw[pos : pos+2]))
		if segLen < 2 || pos+segLen > len(raw) {
			break
		}
		seg := raw[pos+2 : pos+segLen]
		switch {
		case marker == 0xE0 && len(seg) >= 14 && bytes.HasPrefix(seg, []byte("JFIF\x00")):
			units := seg[7]
			xDen := binary.BigEndian.Uint16(seg[8:10])
			yDen := binary.BigEndian.Uint16(seg[10:12])
			if units == 1 && xDen > 0 && info.DPI == "" {
				info.DPI = fmt.Sprintf("%d DPI", xDen)
				if yDen != xDen && yDen > 0 {
					info.DPI = fmt.Sprintf("%d × %d DPI", xDen, yDen)
				}
			} else if units == 2 && xDen > 0 && info.DPI == "" {
				info.DPI = fmt.Sprintf("%d DPI", int(math.Round(float64(xDen)*2.54)))
			}
		case marker == 0xE1 && len(seg) > 6 && bytes.HasPrefix(seg, []byte("Exif\x00\x00")):
			parseEXIFPayload(seg[6:], info)
		case (marker >= 0xC0 && marker <= 0xC3) || (marker >= 0xC5 && marker <= 0xC7) || (marker >= 0xC9 && marker <= 0xCB) || (marker >= 0xCD && marker <= 0xCF):
			if len(seg) >= 6 && info.Width == 0 {
				prec := seg[0]
				info.Height = int(binary.BigEndian.Uint16(seg[1:3]))
				info.Width = int(binary.BigEndian.Uint16(seg[3:5]))
				comps := seg[5]
				mode := "Baseline"
				if marker == 0xC2 || marker == 0xCA {
					mode = "Progressive"
				}
				info.CodecInfo = mode + " DCT"
				switch comps {
				case 1:
					info.ColorInfo = fmt.Sprintf("%d-bit Grayscale", prec)
				case 3:
					info.ColorInfo = fmt.Sprintf("%d-bit YCbCr", prec)
				case 4:
					info.ColorInfo = fmt.Sprintf("%d-bit CMYK", prec)
				}
			}
		}
		pos += segLen
	}
}

func parseGIF(raw []byte, info *ImageInfo) {
	info.Format = "GIF"
	info.MimeType = "image/gif"
	info.CodecInfo = string(raw[:6])
	if len(raw) < 13 {
		return
	}
	info.Width = int(binary.LittleEndian.Uint16(raw[6:8]))
	info.Height = int(binary.LittleEndian.Uint16(raw[8:10]))
	packed := raw[10]
	colorBits := int(packed&0x07) + 1
	info.ColorInfo = fmt.Sprintf("Indexed (%d colours)", 1<<colorBits)

	pos := 13
	if packed&0x80 != 0 {
		pos += 3 * (1 << colorBits)
	}
	frames := 0
	for pos < len(raw) {
		b := raw[pos]
		pos++
		switch b {
		case 0x3B: // Trailer
			pos = len(raw)
		case 0x21: // Extension
			if pos >= len(raw) {
				break
			}
			label := raw[pos]
			pos++
			if label == 0xF9 && pos+2 < len(raw) { // Graphic Control Extension
				blockSize := int(raw[pos])
				if blockSize >= 4 && pos+1 < len(raw) && raw[pos+1]&0x01 != 0 {
					info.HasAlpha = true
				}
			}
			for pos < len(raw) {
				sz := int(raw[pos])
				pos++
				if sz == 0 {
					break
				}
				pos += sz
			}
		case 0x2C: // Image Descriptor
			frames++
			if pos+9 > len(raw) {
				pos = len(raw)
				break
			}
			imgPacked := raw[pos+8]
			pos += 9
			if imgPacked&0x80 != 0 {
				lct := int(imgPacked&0x07) + 1
				pos += 3 * (1 << lct)
			}
			if pos < len(raw) {
				pos++ // LZW minimum code size
			}
			for pos < len(raw) {
				sz := int(raw[pos])
				pos++
				if sz == 0 {
					break
				}
				pos += sz
			}
		default:
			pos = len(raw)
		}
	}
	if frames > 0 {
		info.FrameCount = frames
		if frames > 1 {
			info.IsAnimated = true
		}
	}
}

func parseWebP(raw []byte, info *ImageInfo) {
	info.Format = "WebP"
	info.MimeType = "image/webp"
	pos := 12
	anmfCount := 0
	for pos+8 <= len(raw) {
		chunkID := string(raw[pos : pos+4])
		chunkSize := int(binary.LittleEndian.Uint32(raw[pos+4 : pos+8]))
		dataStart := pos + 8
		dataEnd := dataStart + chunkSize
		if chunkSize < 0 || dataEnd > len(raw) {
			break
		}
		data := raw[dataStart:dataEnd]
		switch chunkID {
		case "VP8 ":
			info.CodecInfo = "VP8 (Lossy)"
			info.ColorInfo = "YCbCr 4:2:0"
			if len(data) >= 10 && data[3] == 0x9D && data[4] == 0x01 && data[5] == 0x2A {
				info.Width = int(binary.LittleEndian.Uint16(data[6:8]) & 0x3FFF)
				info.Height = int(binary.LittleEndian.Uint16(data[8:10]) & 0x3FFF)
			}
		case "VP8L":
			info.CodecInfo = "VP8L (Lossless)"
			if len(data) >= 5 && data[0] == 0x2F {
				bits := binary.LittleEndian.Uint32(data[1:5])
				info.Width = int(bits&0x3FFF) + 1
				info.Height = int((bits>>14)&0x3FFF) + 1
				if (bits>>28)&1 == 1 {
					info.HasAlpha = true
					info.ColorInfo = "RGBA (Lossless)"
				} else {
					info.ColorInfo = "RGB (Lossless)"
				}
			}
		case "VP8X":
			if len(data) >= 10 {
				flags := data[0]
				info.HasAlpha = flags&0x10 != 0
				info.IsAnimated = flags&0x02 != 0
				info.Width = int(data[4]) | int(data[5])<<8 | int(data[6])<<16 + 1
				info.Height = int(data[7]) | int(data[8])<<8 | int(data[9])<<16 + 1
				parts := []string{"VP8X Extended"}
				if info.HasAlpha {
					parts = append(parts, "Alpha")
				}
				if info.IsAnimated {
					parts = append(parts, "Animated")
				}
				info.CodecInfo = strings.Join(parts, " · ")
				if info.HasAlpha {
					info.ColorInfo = "RGBA"
				} else {
					info.ColorInfo = "RGB"
				}
			}
		case "ALPH":
			info.HasAlpha = true
		case "ANMF":
			anmfCount++
		case "EXIF":
			payload := data
			if bytes.HasPrefix(payload, []byte("Exif\x00\x00")) {
				payload = payload[6:]
			}
			parseEXIFPayload(payload, info)
		}
		pos = dataEnd
		if chunkSize%2 == 1 {
			pos++
		}
	}
	if anmfCount > 0 {
		info.FrameCount = anmfCount
		if anmfCount > 1 {
			info.IsAnimated = true
		}
	}
}

func parseAVIF(raw []byte, info *ImageInfo) {
	info.Format = "AVIF"
	info.MimeType = "image/avif"
	info.CodecInfo = "AV1 Image File Format"
	info.HasAlpha = bytes.Contains(raw[:minLen(len(raw), 4096)], []byte("alpha"))
	if bytes.Contains(raw[8:minLen(len(raw), 32)], []byte("avis")) {
		info.IsAnimated = true
	}
	// Locate `ispe` (Image Spatial Extents) fullbox: 4-byte version/flags + 4-byte width + 4-byte height
	idx := bytes.Index(raw[:minLen(len(raw), 65536)], []byte("ispe"))
	if idx >= 0 && idx+16 <= len(raw) {
		info.Width = int(binary.BigEndian.Uint32(raw[idx+8 : idx+12]))
		info.Height = int(binary.BigEndian.Uint32(raw[idx+12 : idx+16]))
	}
}

func parseBMP(raw []byte, info *ImageInfo) {
	info.Format = "BMP"
	info.MimeType = "image/bmp"
	if len(raw) >= 30 {
		info.Width = int(int32(binary.LittleEndian.Uint32(raw[18:22])))
		h := int(int32(binary.LittleEndian.Uint32(raw[22:26])))
		if h < 0 {
			h = -h
		}
		info.Height = h
		bpp := binary.LittleEndian.Uint16(raw[28:30])
		info.ColorInfo = fmt.Sprintf("%d-bit BMP", bpp)
		if bpp == 32 {
			info.HasAlpha = true
		}
	}
}

func parseICO(raw []byte, info *ImageInfo) {
	info.Format = "ICO"
	info.MimeType = "image/x-icon"
	info.HasAlpha = true
	count := int(binary.LittleEndian.Uint16(raw[4:6]))
	info.FrameCount = count
	maxW, maxH := 0, 0
	for i := 0; i < count && 6+(i+1)*16 <= len(raw); i++ {
		off := 6 + i*16
		w := int(raw[off])
		if w == 0 {
			w = 256
		}
		h := int(raw[off+1])
		if h == 0 {
			h = 256
		}
		if w*h > maxW*maxH {
			maxW, maxH = w, h
		}
	}
	info.Width = maxW
	info.Height = maxH
	info.ColorInfo = fmt.Sprintf("Icon (%d size(s))", count)
}

// --- Pure-Go EXIF (TIFF IFD0 + ExifIFD + GPS IFD) Parser ---

func parseEXIFPayload(tiff []byte, info *ImageInfo) {
	if len(tiff) < 8 {
		return
	}
	var bo binary.ByteOrder
	switch string(tiff[:2]) {
	case "II":
		bo = binary.LittleEndian
	case "MM":
		bo = binary.BigEndian
	default:
		return
	}
	if bo.Uint16(tiff[2:4]) != 42 {
		return
	}
	ifd0Off := int(bo.Uint32(tiff[4:8]))
	seen := make(map[string]bool)
	addEntry := func(tag, val string) {
		val = strings.TrimSpace(strings.TrimRight(val, "\x00"))
		if val == "" || seen[tag] {
			return
		}
		seen[tag] = true
		info.EXIF = append(info.EXIF, EXIFEntry{Tag: tag, Value: val})
	}

	var exifIFDOff, gpsIFDOff int
	var xRes, yRes float64
	readIFD(tiff, bo, ifd0Off, func(tagID, fieldType uint16, count uint32, valBytes []byte) {
		switch tagID {
		case 0x010F:
			addEntry("Camera Make", exifString(valBytes))
		case 0x0110:
			addEntry("Camera Model", exifString(valBytes))
		case 0x0112:
			if v, ok := exifUint(bo, fieldType, valBytes); ok {
				addEntry("Orientation", formatOrientation(int(v)))
			}
		case 0x011A:
			if num, den, ok := exifRational(bo, valBytes); ok && den != 0 {
				xRes = float64(num) / float64(den)
			}
		case 0x011B:
			if num, den, ok := exifRational(bo, valBytes); ok && den != 0 {
				yRes = float64(num) / float64(den)
			}
		case 0x0131:
			addEntry("Software", exifString(valBytes))
		case 0x0132:
			addEntry("Modified Date", exifString(valBytes))
		case 0x013B:
			addEntry("Artist", exifString(valBytes))
		case 0x8298:
			addEntry("Copyright", exifString(valBytes))
		case 0x8769:
			if v, ok := exifUint(bo, fieldType, valBytes); ok {
				exifIFDOff = int(v)
			}
		case 0x8825:
			if v, ok := exifUint(bo, fieldType, valBytes); ok {
				gpsIFDOff = int(v)
			}
		}
	})

	if xRes > 0 && info.DPI == "" {
		if yRes > 0 && math.Round(xRes) != math.Round(yRes) {
			info.DPI = fmt.Sprintf("%.0f × %.0f DPI", xRes, yRes)
		} else {
			info.DPI = fmt.Sprintf("%.0f DPI", xRes)
		}
	}

	if exifIFDOff > 0 {
		readIFD(tiff, bo, exifIFDOff, func(tagID, fieldType uint16, count uint32, valBytes []byte) {
			switch tagID {
			case 0x9003:
				addEntry("Date Taken", exifString(valBytes))
			case 0x829A:
				if num, den, ok := exifRational(bo, valBytes); ok && den != 0 {
					if num < den && num > 0 {
						addEntry("Shutter Speed", fmt.Sprintf("1/%.0f s", float64(den)/float64(num)))
					} else {
						addEntry("Shutter Speed", fmt.Sprintf("%.2f s", float64(num)/float64(den)))
					}
				}
			case 0x829D:
				if num, den, ok := exifRational(bo, valBytes); ok && den != 0 {
					addEntry("Aperture", fmt.Sprintf("f/%.1f", float64(num)/float64(den)))
				}
			case 0x8827:
				if v, ok := exifUint(bo, fieldType, valBytes); ok {
					addEntry("ISO", fmt.Sprintf("%d", v))
				}
			case 0x920A:
				if num, den, ok := exifRational(bo, valBytes); ok && den != 0 {
					addEntry("Focal Length", fmt.Sprintf("%.1f mm", float64(num)/float64(den)))
				}
			case 0xA001:
				if v, ok := exifUint(bo, fieldType, valBytes); ok {
					if v == 1 {
						addEntry("Color Space", "sRGB")
					} else if v == 65535 {
						addEntry("Color Space", "Uncalibrated")
					}
				}
			case 0xA434:
				addEntry("Lens Model", exifString(valBytes))
			}
		})
	}

	if gpsIFDOff > 0 {
		var latRef, lonRef string
		var lat, lon float64
		hasLat, hasLon := false, false
		readIFD(tiff, bo, gpsIFDOff, func(tagID, fieldType uint16, count uint32, valBytes []byte) {
			switch tagID {
			case 0x0001:
				latRef = exifString(valBytes)
			case 0x0002:
				if d, ok := exifGPSCoord(bo, valBytes); ok {
					lat = d
					hasLat = true
				}
			case 0x0003:
				lonRef = exifString(valBytes)
			case 0x0004:
				if d, ok := exifGPSCoord(bo, valBytes); ok {
					lon = d
					hasLon = true
				}
			}
		})
		if hasLat && hasLon {
			if strings.EqualFold(latRef, "S") {
				lat = -lat
			}
			if strings.EqualFold(lonRef, "W") {
				lon = -lon
			}
			addEntry("GPS Coordinates", fmt.Sprintf("%.5f, %.5f", lat, lon))
		}
	}
}

func readIFD(tiff []byte, bo binary.ByteOrder, offset int, fn func(tagID, fieldType uint16, count uint32, valBytes []byte)) {
	if offset < 0 || offset+2 > len(tiff) {
		return
	}
	entries := int(bo.Uint16(tiff[offset : offset+2]))
	if entries > 256 {
		entries = 256
	}
	for i := 0; i < entries; i++ {
		off := offset + 2 + i*12
		if off+12 > len(tiff) {
			break
		}
		tagID := bo.Uint16(tiff[off : off+2])
		fieldType := bo.Uint16(tiff[off+2 : off+4])
		count := bo.Uint32(tiff[off+4 : off+8])
		unitSize := exifTypeSize(fieldType)
		if unitSize == 0 || count == 0 || count > 65536 {
			continue
		}
		totalSize := int(count) * unitSize
		var valBytes []byte
		if totalSize <= 4 {
			valBytes = tiff[off+8 : off+8+totalSize]
		} else {
			valOff := int(bo.Uint32(tiff[off+8 : off+12]))
			if valOff < 0 || valOff+totalSize > len(tiff) {
				continue
			}
			valBytes = tiff[valOff : valOff+totalSize]
		}
		fn(tagID, fieldType, count, valBytes)
	}
}

func exifTypeSize(t uint16) int {
	switch t {
	case 1, 2, 6, 7:
		return 1
	case 3, 8:
		return 2
	case 4, 9, 11:
		return 4
	case 5, 10, 12:
		return 8
	default:
		return 0
	}
}

func exifString(b []byte) string {
	if idx := bytes.IndexByte(b, 0); idx >= 0 {
		b = b[:idx]
	}
	return strings.TrimSpace(string(b))
}

func exifUint(bo binary.ByteOrder, fieldType uint16, b []byte) (uint32, bool) {
	if fieldType == 3 && len(b) >= 2 {
		return uint32(bo.Uint16(b[:2])), true
	}
	if fieldType == 4 && len(b) >= 4 {
		return bo.Uint32(b[:4]), true
	}
	return 0, false
}

func exifRational(bo binary.ByteOrder, b []byte) (uint32, uint32, bool) {
	if len(b) < 8 {
		return 0, 0, false
	}
	return bo.Uint32(b[0:4]), bo.Uint32(b[4:8]), true
}

func exifGPSCoord(bo binary.ByteOrder, b []byte) (float64, bool) {
	if len(b) < 24 {
		return 0, false
	}
	dNum, dDen, _ := exifRational(bo, b[0:8])
	mNum, mDen, _ := exifRational(bo, b[8:16])
	sNum, sDen, _ := exifRational(bo, b[16:24])
	if dDen == 0 || mDen == 0 || sDen == 0 {
		return 0, false
	}
	return float64(dNum)/float64(dDen) + float64(mNum)/float64(mDen)/60.0 + float64(sNum)/float64(sDen)/3600.0, true
}

func formatOrientation(o int) string {
	switch o {
	case 1:
		return "Normal (1)"
	case 3:
		return "Rotated 180° (3)"
	case 6:
		return "Rotated 90° CW (6)"
	case 8:
		return "Rotated 270° CW (8)"
	default:
		return fmt.Sprintf("Orientation %d", o)
	}
}

func gcdInt(a, b int) int {
	for b != 0 {
		a, b = b, a%b
	}
	if a == 0 {
		return 1
	}
	return a
}

func minLen(a, b int) int {
	if a < b {
		return a
	}
	return b
}

var (
	reSVGViewBox = regexp.MustCompile(`(?i)\bviewBox\s*=\s*["']\s*[-0-9.]+\s+[-0-9.]+\s+([0-9.]+)\s+([0-9.]+)\s*["']`)
	reSVGWidth   = regexp.MustCompile(`(?i)<svg[^>]*\bwidth\s*=\s*["']\s*([0-9.]+)`)
	reSVGHeight  = regexp.MustCompile(`(?i)<svg[^>]*\bheight\s*=\s*["']\s*([0-9.]+)`)
)

func parseSVG(raw []byte, info *ImageInfo) {
	info.Format = "SVG"
	info.CodecInfo = "Scalable Vector Graphics (XML)"
	info.MimeType = "image/svg+xml"
	info.ColorInfo = "Vector (Resolution-Independent)"
	info.HasAlpha = true
	head := string(raw[:minLen(len(raw), 4096)])
	if m := reSVGWidth.FindStringSubmatch(head); len(m) == 2 {
		if f, err := strconv.ParseFloat(m[1], 64); err == nil {
			info.Width = int(math.Round(f))
		}
	}
	if m := reSVGHeight.FindStringSubmatch(head); len(m) == 2 {
		if f, err := strconv.ParseFloat(m[1], 64); err == nil {
			info.Height = int(math.Round(f))
		}
	}
	if (info.Width == 0 || info.Height == 0) {
		if m := reSVGViewBox.FindStringSubmatch(head); len(m) == 3 {
			if fw, err := strconv.ParseFloat(m[1], 64); err == nil && info.Width == 0 {
				info.Width = int(math.Round(fw))
			}
			if fh, err := strconv.ParseFloat(m[2], 64); err == nil && info.Height == 0 {
				info.Height = int(math.Round(fh))
			}
		}
	}
	if info.Width == 0 {
		info.Width = 512
	}
	if info.Height == 0 {
		info.Height = 512
	}
}
