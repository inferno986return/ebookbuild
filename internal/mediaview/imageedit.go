package mediaview

import (
	"bytes"
	"encoding/base64"
	"fmt"
	"image"
	"image/color"
	"image/gif"
	"image/jpeg"
	"image/png"
	"math"
	"os"
	"path/filepath"
	"strings"
)

// ImageEditRequest specifies crop and/or resize parameters for quick non-destructive image editing.
type ImageEditRequest struct {
	SourcePath   string `json:"sourcePath"`
	CropX        int    `json:"cropX"`
	CropY        int    `json:"cropY"`
	CropW        int    `json:"cropW"`
	CropH        int    `json:"cropH"`
	ResizeW      int    `json:"resizeW"`
	ResizeH      int    `json:"resizeH"`
	OutputFormat string `json:"outputFormat"` // "png", "jpeg", "gif", or "" (keep original)
	Quality      int    `json:"quality"`      // JPEG quality 1..100 (default 88)
}

// ImageEditResult returns the encoded preview/output metadata after crop/resize.
type ImageEditResult struct {
	DataURL       string `json:"dataUrl"`
	MimeType      string `json:"mimeType"`
	Format        string `json:"format"`
	Width         int    `json:"width"`
	Height        int    `json:"height"`
	SizeBytes     int64  `json:"sizeBytes"`
	OrigSizeBytes int64  `json:"origSizeBytes"`
	SavedPath     string `json:"savedPath,omitempty"`
}

func decodeRasterImage(absPath string) (image.Image, string, int64, error) {
	stat, err := os.Stat(absPath)
	if err != nil {
		return nil, "", 0, err
	}
	f, err := os.Open(absPath)
	if err != nil {
		return nil, "", 0, err
	}
	defer f.Close()
	img, format, err := image.Decode(f)
	if err != nil {
		return nil, "", 0, fmt.Errorf("cannot decode %s for editing (PNG, JPEG, GIF supported): %w", filepath.Base(absPath), err)
	}
	return img, format, stat.Size(), nil
}

func cropImage(src image.Image, x, y, w, h int) *image.NRGBA {
	b := src.Bounds()
	srcW := b.Dx()
	srcH := b.Dy()
	if x < 0 {
		x = 0
	}
	if y < 0 {
		y = 0
	}
	if w <= 0 || x+w > srcW {
		w = srcW - x
	}
	if h <= 0 || y+h > srcH {
		h = srcH - y
	}
	if w < 1 {
		w = 1
	}
	if h < 1 {
		h = 1
	}
	dst := image.NewNRGBA(image.Rect(0, 0, w, h))
	for dy := 0; dy < h; dy++ {
		for dx := 0; dx < w; dx++ {
			dst.Set(dx, dy, src.At(b.Min.X+x+dx, b.Min.Y+y+dy))
		}
	}
	return dst
}

// resizeBilinear performs smooth pure-Go bilinear resampling (zero external deps, CGO_ENABLED=0 safe).
func resizeBilinear(src *image.NRGBA, newW, newH int) *image.NRGBA {
	sb := src.Bounds()
	sw, sh := sb.Dx(), sb.Dy()
	if newW <= 0 && newH <= 0 {
		return src
	}
	if newW <= 0 {
		newW = maxInt(1, int(math.Round(float64(sw)*float64(newH)/float64(sh))))
	}
	if newH <= 0 {
		newH = maxInt(1, int(math.Round(float64(sh)*float64(newW)/float64(sw))))
	}
	if newW == sw && newH == sh {
		return src
	}

	dst := image.NewNRGBA(image.Rect(0, 0, newW, newH))
	xRatio := float64(sw-1) / float64(maxInt(1, newW-1))
	yRatio := float64(sh-1) / float64(maxInt(1, newH-1))

	for y := 0; y < newH; y++ {
		sy := float64(y) * yRatio
		y0 := int(math.Floor(sy))
		y1 := minInt(y0+1, sh-1)
		fy := sy - float64(y0)

		for x := 0; x < newW; x++ {
			sx := float64(x) * xRatio
			x0 := int(math.Floor(sx))
			x1 := minInt(x0+1, sw-1)
			fx := sx - float64(x0)

			c00 := src.NRGBAAt(x0, y0)
			c10 := src.NRGBAAt(x1, y0)
			c01 := src.NRGBAAt(x0, y1)
			c11 := src.NRGBAAt(x1, y1)

			lerp := func(v00, v10, v01, v11 uint8) uint8 {
				top := float64(v00)*(1-fx) + float64(v10)*fx
				bot := float64(v01)*(1-fx) + float64(v11)*fx
				v := math.Round(top*(1-fy) + bot*fy)
				if v < 0 {
					return 0
				}
				if v > 255 {
					return 255
				}
				return uint8(v)
			}

			dst.SetNRGBA(x, y, color.NRGBA{
				R: lerp(c00.R, c10.R, c01.R, c11.R),
				G: lerp(c00.G, c10.G, c01.G, c11.G),
				B: lerp(c00.B, c10.B, c01.B, c11.B),
				A: lerp(c00.A, c10.A, c01.A, c11.A),
			})
		}
	}
	return dst
}

func maxInt(a, b int) int {
	if a > b {
		return a
	}
	return b
}

func minInt(a, b int) int {
	if a < b {
		return a
	}
	return b
}

func processImageEdit(req ImageEditRequest) ([]byte, *ImageEditResult, error) {
	absPath, err := filepath.Abs(req.SourcePath)
	if err != nil {
		return nil, nil, err
	}
	src, srcFmt, origSize, err := decodeRasterImage(absPath)
	if err != nil {
		return nil, nil, err
	}

	b := src.Bounds()
	cw, ch := req.CropW, req.CropH
	if cw <= 0 {
		cw = b.Dx() - req.CropX
	}
	if ch <= 0 {
		ch = b.Dy() - req.CropY
	}
	cropped := cropImage(src, req.CropX, req.CropY, cw, ch)
	finalImg := resizeBilinear(cropped, req.ResizeW, req.ResizeH)

	outFmt := strings.ToLower(strings.TrimSpace(req.OutputFormat))
	if outFmt == "" {
		outFmt = srcFmt
	}
	if outFmt == "jpg" {
		outFmt = "jpeg"
	}

	var buf bytes.Buffer
	mimeType := "image/png"
	switch outFmt {
	case "jpeg":
		q := req.Quality
		if q <= 0 || q > 100 {
			q = 88
		}
		// Composite onto white background so transparent PNG -> JPEG doesn't turn black
		opaque := image.NewRGBA(finalImg.Bounds())
		for y := 0; y < finalImg.Bounds().Dy(); y++ {
			for x := 0; x < finalImg.Bounds().Dx(); x++ {
				c := finalImg.NRGBAAt(x, y)
				alpha := float64(c.A) / 255.0
				opaque.SetRGBA(x, y, color.RGBA{
					R: uint8(math.Round(float64(c.R)*alpha + 255*(1-alpha))),
					G: uint8(math.Round(float64(c.G)*alpha + 255*(1-alpha))),
					B: uint8(math.Round(float64(c.B)*alpha + 255*(1-alpha))),
					A: 255,
				})
			}
		}
		if err := jpeg.Encode(&buf, opaque, &jpeg.Options{Quality: q}); err != nil {
			return nil, nil, err
		}
		mimeType = "image/jpeg"
	case "gif":
		if err := gif.Encode(&buf, finalImg, nil); err != nil {
			return nil, nil, err
		}
		mimeType = "image/gif"
	default:
		outFmt = "png"
		if err := png.Encode(&buf, finalImg); err != nil {
			return nil, nil, err
		}
		mimeType = "image/png"
	}

	raw := buf.Bytes()
	res := &ImageEditResult{
		DataURL:       fmt.Sprintf("data:%s;base64,%s", mimeType, base64.StdEncoding.EncodeToString(raw)),
		MimeType:      mimeType,
		Format:        strings.ToUpper(outFmt),
		Width:         finalImg.Bounds().Dx(),
		Height:        finalImg.Bounds().Dy(),
		SizeBytes:     int64(len(raw)),
		OrigSizeBytes: origSize,
	}
	return raw, res, nil
}

// PreviewEditImage performs an in-memory crop/resize without touching disk and returns a data URL + size delta.
func PreviewEditImage(req ImageEditRequest) (*ImageEditResult, error) {
	_, res, err := processImageEdit(req)
	return res, err
}

// CommitEditImage crops/resizes req.SourcePath and writes the resulting image to destPath (or overwrites SourcePath if empty).
func CommitEditImage(req ImageEditRequest, destPath string) (*ImageEditResult, error) {
	raw, res, err := processImageEdit(req)
	if err != nil {
		return nil, err
	}
	target := strings.TrimSpace(destPath)
	if target == "" {
		target = req.SourcePath
	}
	absTarget, err := filepath.Abs(target)
	if err != nil {
		return nil, err
	}
	if err := os.MkdirAll(filepath.Dir(absTarget), 0o755); err != nil {
		return nil, err
	}
	if err := os.WriteFile(absTarget, raw, 0o644); err != nil {
		return nil, err
	}
	res.SavedPath = absTarget
	return res, nil
}
