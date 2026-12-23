package docreaders

import (
	"archive/zip"
	"encoding/base64"
	"encoding/xml"
	"fmt"
	"html"
	"io"
	"path"
	"path/filepath"
	"sort"
	"strconv"
	"strings"
)

// XPSPage holds one parsed OpenXPS/XPS page rendered into crisp SVG + extracted plain text.
type XPSPage struct {
	Index    int     `json:"index"` // 1-indexed
	Width    float64 `json:"width"`
	Height   float64 `json:"height"`
	SVG      string  `json:"svg"`
	Text     string  `json:"text"`
}

// XPSSession holds a parsed XPS / OpenXPS document in pure Go.
type XPSSession struct {
	FilePath  string    `json:"filePath"`
	FileName  string    `json:"fileName"`
	SizeBytes int64     `json:"sizeBytes"`
	PageCount int       `json:"pageCount"`
	Pages     []XPSPage `json:"pages"`
}

func xpsColorToCSS(raw string) string {
	s := strings.TrimSpace(raw)
	if s == "" {
		return "#111111"
	}
	if strings.HasPrefix(s, "#") && len(s) == 9 {
		// XPS uses #AARRGGBB -> convert to #RRGGBB
		return "#" + s[3:9]
	}
	return s
}

func renderFPageToSVG(rawXML []byte, filesByLower map[string][]byte, pageDir string) (float64, float64, string, string) {
	dec := xml.NewDecoder(strings.NewReader(string(rawXML)))
	width, height := 816.0, 1056.0
	var svgBody strings.Builder
	var plainText strings.Builder

	for {
		tok, err := dec.Token()
		if err != nil {
			break
		}
		se, ok := tok.(xml.StartElement)
		if !ok {
			continue
		}
		attrs := make(map[string]string, len(se.Attr))
		for _, a := range se.Attr {
			attrs[a.Name.Local] = a.Value
		}

		switch se.Name.Local {
		case "FixedPage":
			if w, err := strconv.ParseFloat(attrs["Width"], 64); err == nil && w > 0 {
				width = w
			}
			if h, err := strconv.ParseFloat(attrs["Height"], 64); err == nil && h > 0 {
				height = h
			}
		case "Path":
			d := strings.TrimSpace(attrs["Data"])
			if d == "" {
				continue
			}
			fill := "none"
			if f := attrs["Fill"]; f != "" {
				fill = xpsColorToCSS(f)
			}
			stroke := "none"
			if s := attrs["Stroke"]; s != "" {
				stroke = xpsColorToCSS(s)
			}
			sw := attrs["StrokeThickness"]
			if sw == "" {
				sw = "1"
			}
			fmt.Fprintf(&svgBody, `<path d="%s" fill="%s" stroke="%s" stroke-width="%s"/>`,
				html.EscapeString(d), html.EscapeString(fill), html.EscapeString(stroke), html.EscapeString(sw))
		case "ImageBrush":
			src := strings.TrimPrefix(strings.ReplaceAll(attrs["ImageSource"], "\\", "/"), "/")
			if src == "" {
				continue
			}
			resolved := strings.ToLower(path.Clean(src))
			rawImg, ok := filesByLower[resolved]
			if !ok && pageDir != "" {
				rawImg, ok = filesByLower[strings.ToLower(path.Clean(path.Join(pageDir, src)))]
			}
			if !ok || len(rawImg) == 0 {
				continue
			}
			mt := imageMime(path.Ext(src))
			if mt == "" {
				mt = "image/png"
			}
			x, y, w, h := 0.0, 0.0, width, height
			if vp := strings.Split(attrs["Viewport"], ","); len(vp) == 4 {
				if v, e := strconv.ParseFloat(strings.TrimSpace(vp[0]), 64); e == nil { x = v }
				if v, e := strconv.ParseFloat(strings.TrimSpace(vp[1]), 64); e == nil { y = v }
				if v, e := strconv.ParseFloat(strings.TrimSpace(vp[2]), 64); e == nil && v > 0 { w = v }
				if v, e := strconv.ParseFloat(strings.TrimSpace(vp[3]), 64); e == nil && v > 0 { h = v }
			}
			dataURL := "data:" + mt + ";base64," + base64.StdEncoding.EncodeToString(rawImg)
			fmt.Fprintf(&svgBody, `<image href="%s" x="%.1f" y="%.1f" width="%.1f" height="%.1f" preserveAspectRatio="xMidYMid meet"/>`,
				dataURL, x, y, w, h)
		case "Glyphs":
			txt := attrs["UnicodeString"]
			if txt == "" {
				continue
			}
			plainText.WriteString(txt)
			plainText.WriteByte(' ')
			ox, _ := strconv.ParseFloat(attrs["OriginX"], 64)
			oy, _ := strconv.ParseFloat(attrs["OriginY"], 64)
			fs, _ := strconv.ParseFloat(attrs["FontRenderingEmSize"], 64)
			if fs <= 0 {
				fs = 12
			}
			fill := xpsColorToCSS(attrs["Fill"])
			style := ""
			if strings.Contains(strings.ToLower(attrs["StyleSimulations"]), "bold") {
				style += "font-weight:700;"
			}
			if strings.Contains(strings.ToLower(attrs["StyleSimulations"]), "italic") {
				style += "font-style:italic;"
			}
			fmt.Fprintf(&svgBody, `<text x="%.2f" y="%.2f" font-size="%.2f" fill="%s" font-family="Literata, Georgia, serif" style="%s">%s</text>`,
				ox, oy, fs, html.EscapeString(fill), style, html.EscapeString(txt))
		}
	}

	svg := fmt.Sprintf(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 %.1f %.1f" width="100%%" style="background:#ffffff;display:block">%s</svg>`,
		width, height, svgBody.String())
	return width, height, svg, strings.TrimSpace(plainText.String())
}

// OpenXPS parses a Microsoft XPS / OpenXPS (.xps / .oxps) package in pure Go and renders each page to vector SVG.
func OpenXPS(filePath string) (*XPSSession, error) {
	absPath, err := filepath.Abs(filePath)
	if err != nil {
		return nil, err
	}
	zr, err := zip.OpenReader(absPath)
	if err != nil {
		return nil, fmt.Errorf("open XPS archive: %w", err)
	}
	defer zr.Close()

	filesByLower := make(map[string][]byte, len(zr.File))
	fpagePaths := make([]string, 0)
	var totalSize int64

	for _, f := range zr.File {
		if f.FileInfo().IsDir() {
			continue
		}
		clean := strings.TrimPrefix(path.Clean(filepath.ToSlash(f.Name)), "/")
		rc, rerr := f.Open()
		if rerr != nil {
			continue
		}
		raw, _ := io.ReadAll(rc)
		rc.Close()
		totalSize += int64(len(raw))
		filesByLower[strings.ToLower(clean)] = raw
		if strings.HasSuffix(strings.ToLower(clean), ".fpage") {
			fpagePaths = append(fpagePaths, clean)
		}
	}

	if len(fpagePaths) == 0 {
		return nil, fmt.Errorf("no .fpage pages found inside %s", filepath.Base(absPath))
	}
	sort.Slice(fpagePaths, func(i, j int) bool {
		return naturalLess(fpagePaths[i], fpagePaths[j])
	})

	pages := make([]XPSPage, 0, len(fpagePaths))
	for i, fp := range fpagePaths {
		raw := filesByLower[strings.ToLower(fp)]
		w, h, svg, txt := renderFPageToSVG(raw, filesByLower, path.Dir(fp))
		pages = append(pages, XPSPage{
			Index:  i + 1,
			Width:  w,
			Height: h,
			SVG:    svg,
			Text:   txt,
		})
	}

	return &XPSSession{
		FilePath:  absPath,
		FileName:  filepath.Base(absPath),
		SizeBytes: totalSize,
		PageCount: len(pages),
		Pages:     pages,
	}, nil
}
