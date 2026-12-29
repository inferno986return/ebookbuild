package mediaview

import (
	"bytes"
	"compress/zlib"
	"encoding/base64"
	"encoding/binary"
	"fmt"
	"io"
	"os"
	"path/filepath"
	"sort"
	"strings"
	"unicode/utf16"
)

// FontAxis describes one variable font design axis from the OpenType `fvar` table.
type FontAxis struct {
	Tag     string  `json:"tag"`
	Min     float64 `json:"min"`
	Default float64 `json:"default"`
	Max     float64 `json:"max"`
}

// FontInfo holds parsed metadata for .ttf, .otf, .woff, and .woff2 font files.
type FontInfo struct {
	FilePath       string     `json:"filePath"`
	FileName       string     `json:"fileName"`
	Format         string     `json:"format"` // TrueType, OpenType (CFF), WOFF 1.0, WOFF 2.0
	MimeType       string     `json:"mimeType"`
	SizeBytes      int64      `json:"sizeBytes"`
	URL            string     `json:"url"`
	DataURL        string     `json:"dataUrl,omitempty"`
	Family         string     `json:"family"`
	Subfamily      string     `json:"subfamily"`
	FullName       string     `json:"fullName"`
	PostScriptName string     `json:"postScriptName"`
	Version        string     `json:"version"`
	Designer       string     `json:"designer"`
	Manufacturer   string     `json:"manufacturer"`
	Copyright      string     `json:"copyright"`
	License        string     `json:"license"`
	LicenseURL     string     `json:"licenseUrl"`
	SampleText     string     `json:"sampleText"`
	GlyphCount     int        `json:"glyphCount"`
	UnitsPerEm     int        `json:"unitsPerEm"`
	WeightClass    int        `json:"weightClass"`
	IsItalic       bool       `json:"isItalic"`
	IsMonospace    bool       `json:"isMonospace"`
	IsVariable     bool       `json:"isVariable"`
	TableCount     int                 `json:"tableCount"`
	Axes           []FontAxis          `json:"axes"`
	Features       []string            `json:"features"`
	Coverage       *FontCoverageReport `json:"coverage,omitempty"`
}

// InspectFont parses binary TrueType, OpenType, WOFF 1.0, or WOFF 2.0 metadata in pure Go.
func InspectFont(fontPath string) (*FontInfo, error) {
	absPath, err := filepath.Abs(fontPath)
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
	if len(raw) < 12 {
		return nil, fmt.Errorf("file too small to be a valid font")
	}

	ext := strings.ToLower(filepath.Ext(absPath))
	sig := string(raw[:4])
	mime := fontMimeForExt(ext)
	switch {
	case sig == "OTTO":
		mime = "font/otf"
	case sig == "wOFF":
		mime = "font/woff"
	case sig == "wOF2":
		mime = "font/woff2"
	case (raw[0] == 0x00 && raw[1] == 0x01 && raw[2] == 0x00 && raw[3] == 0x00) || sig == "true" || sig == "ttcf":
		mime = "font/ttf"
	}
	dataURL := ""
	if len(raw) <= 12*1024*1024 {
		dataURL = "data:" + mime + ";base64," + base64.StdEncoding.EncodeToString(raw)
	}
	info := &FontInfo{
		FilePath:    absPath,
		FileName:    filepath.Base(absPath),
		MimeType:    mime,
		DataURL:     dataURL,
		SizeBytes:   stat.Size(),
		Family:      strings.TrimSuffix(filepath.Base(absPath), filepath.Ext(absPath)),
		WeightClass: 400,
		Axes:        []FontAxis{},
		Features:    []string{},
	}

	var tables map[string][]byte

	switch {
	case sig == "wOFF":
		info.Format = "WOFF 1.0"
		tables, err = parseWOFF1Tables(raw, info)
		if err != nil {
			return nil, err
		}
	case sig == "wOF2":
		info.Format = "WOFF 2.0"
		parseWOFF2Header(raw, info)
		return info, nil
	case sig == "OTTO":
		info.Format = "OpenType (CFF)"
		tables, err = parseSFNTTables(raw, info)
		if err != nil {
			return nil, err
		}
	case (raw[0] == 0x00 && raw[1] == 0x01 && raw[2] == 0x00 && raw[3] == 0x00) || sig == "true":
		info.Format = "TrueType"
		tables, err = parseSFNTTables(raw, info)
		if err != nil {
			return nil, err
		}
	case sig == "ttcf":
		info.Format = "TrueType Collection"
		if len(raw) >= 16 {
			firstOff := int(binary.BigEndian.Uint32(raw[12:16]))
			if firstOff > 0 && firstOff+12 <= len(raw) {
				tables, err = parseSFNTTablesAt(raw, firstOff, info)
				if err != nil {
					return nil, err
				}
			}
		}
	default:
		return nil, fmt.Errorf("unrecognized font header %q", sig)
	}

	if nameData, ok := tables["name"]; ok {
		parseNameTable(nameData, info)
	}
	if headData, ok := tables["head"]; ok && len(headData) >= 20 {
		info.UnitsPerEm = int(binary.BigEndian.Uint16(headData[18:20]))
	}
	if maxpData, ok := tables["maxp"]; ok && len(maxpData) >= 6 {
		info.GlyphCount = int(binary.BigEndian.Uint16(maxpData[4:6]))
	}
	if os2Data, ok := tables["OS/2"]; ok && len(os2Data) >= 64 {
		info.WeightClass = int(binary.BigEndian.Uint16(os2Data[4:6]))
		fsSelection := binary.BigEndian.Uint16(os2Data[62:64])
		if fsSelection&0x01 != 0 {
			info.IsItalic = true
		}
	}
	if postData, ok := tables["post"]; ok && len(postData) >= 16 {
		if binary.BigEndian.Uint32(postData[12:16]) != 0 {
			info.IsMonospace = true
		}
	}
	if fvarData, ok := tables["fvar"]; ok {
		parseFvarTable(fvarData, info)
	}

	featureSet := make(map[string]bool)
	if gsubData, ok := tables["GSUB"]; ok {
		extractOpenTypeFeatures(gsubData, featureSet)
	}
	if gposData, ok := tables["GPOS"]; ok {
		extractOpenTypeFeatures(gposData, featureSet)
	}
	if len(featureSet) > 0 {
		feats := make([]string, 0, len(featureSet))
		for tag := range featureSet {
			feats = append(feats, tag)
		}
		sort.Strings(feats)
		info.Features = feats
	}

	if info.FullName == "" {
		if info.Subfamily != "" && !strings.EqualFold(info.Subfamily, "Regular") {
			info.FullName = info.Family + " " + info.Subfamily
		} else {
			info.FullName = info.Family
		}
	}

	// Attach Hyperglot-style language & Unicode cmap coverage automatically (fast pure-Go pass)
	if cov, cerr := AnalyzeFontCoverageBytes(info.Family, raw); cerr == nil && cov != nil {
		cov.FilePath = absPath
		info.Coverage = cov
	}

	return info, nil
}

func fontMimeForExt(ext string) string {
	switch ext {
	case ".ttf":
		return "font/ttf"
	case ".otf":
		return "font/otf"
	case ".woff":
		return "font/woff"
	case ".woff2":
		return "font/woff2"
	default:
		return "application/octet-stream"
	}
}

func parseSFNTTables(raw []byte, info *FontInfo) (map[string][]byte, error) {
	return parseSFNTTablesAt(raw, 0, info)
}

func parseSFNTTablesAt(raw []byte, base int, info *FontInfo) (map[string][]byte, error) {
	if base < 0 || len(raw) < base+12 {
		return nil, fmt.Errorf("truncated SFNT header")
	}
	numTables := int(binary.BigEndian.Uint16(raw[base+4 : base+6]))
	info.TableCount = numTables
	if len(raw) < base+12+numTables*16 {
		return nil, fmt.Errorf("truncated SFNT table directory")
	}
	tables := make(map[string][]byte, numTables)
	for i := 0; i < numTables; i++ {
		off := base + 12 + i*16
		tag := string(raw[off : off+4])
		tblOff := int(binary.BigEndian.Uint32(raw[off+8 : off+12]))
		tblLen := int(binary.BigEndian.Uint32(raw[off+12 : off+16]))
		if tblOff >= 0 && tblLen >= 0 && tblOff+tblLen <= len(raw) {
			tables[tag] = raw[tblOff : tblOff+tblLen]
		}
	}
	return tables, nil
}

func parseWOFF1Tables(raw []byte, info *FontInfo) (map[string][]byte, error) {
	if len(raw) < 44 {
		return nil, fmt.Errorf("truncated WOFF 1.0 header")
	}
	flavor := string(raw[4:8])
	if flavor == "OTTO" {
		info.Format = "WOFF 1.0 (OpenType CFF)"
	} else {
		info.Format = "WOFF 1.0 (TrueType)"
	}
	numTables := int(binary.BigEndian.Uint16(raw[12:14]))
	info.TableCount = numTables
	if len(raw) < 44+numTables*20 {
		return nil, fmt.Errorf("truncated WOFF 1.0 directory")
	}
	want := map[string]bool{
		"name": true, "head": true, "maxp": true, "OS/2": true,
		"post": true, "fvar": true, "GSUB": true, "GPOS": true, "cmap": true,
	}
	tables := make(map[string][]byte, len(want))
	for i := 0; i < numTables; i++ {
		off := 44 + i*20
		tag := string(raw[off : off+4])
		if !want[tag] {
			continue
		}
		tblOff := int(binary.BigEndian.Uint32(raw[off+4 : off+8]))
		compLen := int(binary.BigEndian.Uint32(raw[off+8 : off+12]))
		origLen := int(binary.BigEndian.Uint32(raw[off+12 : off+16]))
		if tblOff < 0 || compLen < 0 || tblOff+compLen > len(raw) {
			continue
		}
		chunk := raw[tblOff : tblOff+compLen]
		if compLen < origLen {
			zr, err := zlib.NewReader(bytes.NewReader(chunk))
			if err != nil {
				continue
			}
			decompressed, rerr := io.ReadAll(io.LimitReader(zr, 4*1024*1024))
			_ = zr.Close()
			if rerr == nil {
				tables[tag] = decompressed
			}
		} else {
			tables[tag] = chunk
		}
	}
	return tables, nil
}

func parseWOFF2Header(raw []byte, info *FontInfo) {
	if len(raw) < 48 {
		return
	}
	flavor := string(raw[4:8])
	if flavor == "OTTO" {
		info.Format = "WOFF 2.0 (OpenType CFF)"
	} else {
		info.Format = "WOFF 2.0 (TrueType)"
	}
	info.TableCount = int(binary.BigEndian.Uint16(raw[12:14]))
	maj := binary.BigEndian.Uint16(raw[24:26])
	min := binary.BigEndian.Uint16(raw[26:28])
	if maj > 0 || min > 0 {
		info.Version = fmt.Sprintf("%d.%d", maj, min)
	}
	info.FullName = info.Family
}

func parseNameTable(data []byte, info *FontInfo) {
	if len(data) < 6 {
		return
	}
	count := int(binary.BigEndian.Uint16(data[2:4]))
	stringOffset := int(binary.BigEndian.Uint16(data[4:6]))
	if stringOffset >= len(data) || len(data) < 6+count*12 {
		return
	}

	// Score preference: Windows Unicode English (3,1,0x0409) > Windows Unicode > Unicode (0) > Mac English (1,0,0)
	bestVal := make(map[uint16]string)
	bestScore := make(map[uint16]int)

	for i := 0; i < count; i++ {
		rec := 6 + i*12
		platformID := binary.BigEndian.Uint16(data[rec : rec+2])
		encodingID := binary.BigEndian.Uint16(data[rec+2 : rec+4])
		langID := binary.BigEndian.Uint16(data[rec+4 : rec+6])
		nameID := binary.BigEndian.Uint16(data[rec+6 : rec+8])
		length := int(binary.BigEndian.Uint16(data[rec+8 : rec+10]))
		offset := int(binary.BigEndian.Uint16(data[rec+10 : rec+12]))

		start := stringOffset + offset
		if start < 0 || length <= 0 || start+length > len(data) {
			continue
		}
		rawStr := data[start : start+length]
		var decoded string
		score := 0

		switch platformID {
		case 3: // Windows (UTF-16BE)
			decoded = decodeUTF16BE(rawStr)
			score = 30
			if langID == 0x0409 {
				score = 50
			} else if langID&0xFF == 0x09 {
				score = 40
			}
			if encodingID == 10 {
				score += 2
			}
		case 0: // Unicode (UTF-16BE)
			decoded = decodeUTF16BE(rawStr)
			score = 25
		case 1: // Macintosh (MacRoman / ASCII)
			if encodingID == 0 {
				decoded = string(rawStr)
				score = 15
				if langID == 0 {
					score = 20
				}
			}
		default:
			continue
		}

		decoded = strings.TrimSpace(strings.ReplaceAll(decoded, "\x00", ""))
		if decoded == "" {
			continue
		}
		if score > bestScore[nameID] {
			bestScore[nameID] = score
			bestVal[nameID] = decoded
		}
	}

	// Prefer Typographic Family (16) & Subfamily (17) when present, falling back to 1 & 2
	if v := bestVal[16]; v != "" {
		info.Family = v
	} else if v := bestVal[1]; v != "" {
		info.Family = v
	}
	if v := bestVal[17]; v != "" {
		info.Subfamily = v
	} else if v := bestVal[2]; v != "" {
		info.Subfamily = v
	}
	if strings.Contains(strings.ToLower(info.Subfamily), "italic") || strings.Contains(strings.ToLower(info.Subfamily), "oblique") {
		info.IsItalic = true
	}
	info.Copyright = bestVal[0]
	info.FullName = bestVal[4]
	info.Version = bestVal[5]
	info.PostScriptName = bestVal[6]
	info.Manufacturer = bestVal[8]
	info.Designer = bestVal[9]
	info.License = bestVal[13]
	info.LicenseURL = bestVal[14]
	info.SampleText = bestVal[19]
}

func decodeUTF16BE(b []byte) string {
	n := len(b) / 2
	u16 := make([]uint16, n)
	for i := 0; i < n; i++ {
		u16[i] = binary.BigEndian.Uint16(b[i*2 : i*2+2])
	}
	return string(utf16.Decode(u16))
}

func parseFvarTable(data []byte, info *FontInfo) {
	if len(data) < 16 {
		return
	}
	axesOffset := int(binary.BigEndian.Uint16(data[4:6]))
	axisCount := int(binary.BigEndian.Uint16(data[8:10]))
	axisSize := int(binary.BigEndian.Uint16(data[10:12]))
	if axisSize < 20 || axisCount <= 0 || axesOffset+axisCount*axisSize > len(data) {
		return
	}
	axes := make([]FontAxis, 0, axisCount)
	for i := 0; i < axisCount; i++ {
		off := axesOffset + i*axisSize
		tag := string(data[off : off+4])
		minVal := float64(int32(binary.BigEndian.Uint32(data[off+4:off+8]))) / 65536.0
		defVal := float64(int32(binary.BigEndian.Uint32(data[off+8:off+12]))) / 65536.0
		maxVal := float64(int32(binary.BigEndian.Uint32(data[off+12:off+16]))) / 65536.0
		axes = append(axes, FontAxis{
			Tag:     tag,
			Min:     minVal,
			Default: defVal,
			Max:     maxVal,
		})
	}
	if len(axes) > 0 {
		info.IsVariable = true
		info.Axes = axes
	}
}

func extractOpenTypeFeatures(data []byte, out map[string]bool) {
	if len(data) < 10 {
		return
	}
	featListOff := int(binary.BigEndian.Uint16(data[6:8]))
	if featListOff <= 0 || featListOff+2 > len(data) {
		return
	}
	featCount := int(binary.BigEndian.Uint16(data[featListOff : featListOff+2]))
	if featCount > 512 {
		featCount = 512
	}
	if featListOff+2+featCount*6 > len(data) {
		return
	}
	for i := 0; i < featCount; i++ {
		off := featListOff + 2 + i*6
		tag := string(data[off : off+4])
		if isPrintableTag(tag) {
			out[tag] = true
		}
	}
}

func isPrintableTag(s string) bool {
	if len(s) != 4 {
		return false
	}
	for i := 0; i < 4; i++ {
		if s[i] < 0x20 || s[i] > 0x7E {
			return false
		}
	}
	return true
}
