package scanocr

import (
	"image"
	"image/color"
	_ "image/gif"
	_ "image/jpeg"
	"image/png"
	"os"
)

// PreprocessForOCR runs an ABBYY FineReader-style deterministic pure-Go image enhancement pipeline
// before OCR runs (grayscale luminance, smart 300-DPI upscaling for small scans, 2%-98% percentile
// contrast stretch, 3x3 unsharp-mask edge sharpening, and a 28px white quiet-zone border).
// Returns the path to a temporary enhanced PNG (caller must os.Remove when done) and whether it succeeded.
func PreprocessForOCR(srcPath string) (string, bool) {
	f, err := os.Open(srcPath)
	if err != nil {
		return srcPath, false
	}
	src, _, err := image.Decode(f)
	_ = f.Close()
	if err != nil || src == nil {
		return srcPath, false
	}

	b := src.Bounds()
	w, h := b.Dx(), b.Dy()
	if w < 16 || h < 16 {
		return srcPath, false
	}

	// 1. Convert to 8-bit grayscale luminance buffer
	gray := make([]uint8, w*h)
	for y := 0; y < h; y++ {
		rowOff := y * w
		for x := 0; x < w; x++ {
			r, g, bl, a := src.At(b.Min.X+x, b.Min.Y+y).RGBA()
			// Composite transparent pixels over crisp white paper (critical for transparent PNGs/SVGs!)
			alpha := float64(a) / 65535.0
			rf := (float64(r)/65535.0)*alpha + (1.0 - alpha)
			gf := (float64(g)/65535.0)*alpha + (1.0 - alpha)
			bf := (float64(bl)/65535.0)*alpha + (1.0 - alpha)
			lum := 0.299*rf + 0.587*gf + 0.114*bf
			v := int(lum*255.0 + 0.5)
			if v < 0 {
				v = 0
			} else if v > 255 {
				v = 255
			}
			gray[rowOff+x] = uint8(v)
		}
	}

	// 2. Smart upscale low-DPI captures (< 1600px wide) up to ~2000px for crisp serif & diacritic recognition
	if w < 1600 && h < 2400 {
		scale := 2.0
		if float64(w)*scale > 2400 {
			scale = 2400.0 / float64(w)
		}
		if float64(h)*scale > 3200 {
			scale = 3200.0 / float64(h)
		}
		if scale > 1.15 {
			nw := int(float64(w) * scale)
			nh := int(float64(h) * scale)
			gray = bilinearScaleGray(gray, w, h, nw, nh)
			w, h = nw, nh
		}
	}

	// 3. Auto-contrast stretch using 2nd..98th luminance percentiles (washes out yellowed paper & camera shadows)
	var hist [256]int
	for _, v := range gray {
		hist[v]++
	}
	total := len(gray)
	loCut := total / 50        // 2%
	hiCut := total - total/50  // 98%
	loVal, hiVal := 0, 255
	acc := 0
	for i := 0; i < 256; i++ {
		acc += hist[i]
		if acc >= loCut {
			loVal = i
			break
		}
	}
	acc = 0
	for i := 0; i < 256; i++ {
		acc += hist[i]
		if acc >= hiCut {
			hiVal = i
			break
		}
	}
	if hiVal-loVal > 18 {
		var lut [256]uint8
		span := float64(hiVal - loVal)
		for i := 0; i < 256; i++ {
			t := (float64(i) - float64(loVal)) / span
			if t < 0 {
				t = 0
			} else if t > 1 {
				t = 1
			}
			// Gentle S-push near white background so yellowed paper becomes clean white (255)
			if t > 0.86 {
				t = 0.86 + (t-0.86)*1.45
				if t > 1 {
					t = 1
				}
			}
			lut[i] = uint8(t*255.0 + 0.5)
		}
		for i, v := range gray {
			gray[i] = lut[v]
		}
	}

	// 4. Mild 3x3 unsharp-mask edge sharpening (crisp serif & punctuation outlines)
	sharp := make([]uint8, len(gray))
	copy(sharp, gray)
	for y := 1; y < h-1; y++ {
		rPrev := (y - 1) * w
		rCur := y * w
		rNext := (y + 1) * w
		for x := 1; x < w-1; x++ {
			blur := (int(gray[rPrev+x-1]) + int(gray[rPrev+x]) + int(gray[rPrev+x+1]) +
				int(gray[rCur+x-1]) + int(gray[rCur+x]) + int(gray[rCur+x+1]) +
				int(gray[rNext+x-1]) + int(gray[rNext+x]) + int(gray[rNext+x+1])) / 9
			orig := int(gray[rCur+x])
			val := orig + ((orig - blur) * 55 / 100)
			if val < 0 {
				val = 0
			} else if val > 255 {
				val = 255
			}
			sharp[rCur+x] = uint8(val)
		}
	}

	// 5. Add 28px clean white quiet-zone border (dramatically improves WinRT & Tesseract edge-line accuracy)
	const pad = 28
	outImg := image.NewGray(image.Rect(0, 0, w+pad*2, h+pad*2))
	white := color.Gray{Y: 255}
	for y := 0; y < h+pad*2; y++ {
		for x := 0; x < w+pad*2; x++ {
			outImg.SetGray(x, y, white)
		}
	}
	for y := 0; y < h; y++ {
		srcRow := sharp[y*w : (y+1)*w]
		dstOff := (y+pad)*outImg.Stride + pad
		copy(outImg.Pix[dstOff:dstOff+w], srcRow)
	}

	tmp, err := os.CreateTemp("", "ebs-ocr-enh-*.png")
	if err != nil {
		return srcPath, false
	}
	tmpPath := tmp.Name()
	if err := png.Encode(tmp, outImg); err != nil {
		_ = tmp.Close()
		_ = os.Remove(tmpPath)
		return srcPath, false
	}
	_ = tmp.Close()
	return tmpPath, true
}

func bilinearScaleGray(src []uint8, sw, sh, dw, dh int) []uint8 {
	dst := make([]uint8, dw*dh)
	xRatio := float64(sw-1) / float64(dw)
	yRatio := float64(sh-1) / float64(dh)
	for y := 0; y < dh; y++ {
		sy := float64(y) * yRatio
		y0 := int(sy)
		y1 := y0 + 1
		if y1 >= sh {
			y1 = sh - 1
		}
		wy := sy - float64(y0)
		dstRow := y * dw
		row0 := y0 * sw
		row1 := y1 * sw
		for x := 0; x < dw; x++ {
			sx := float64(x) * xRatio
			x0 := int(sx)
			x1 := x0 + 1
			if x1 >= sw {
				x1 = sw - 1
			}
			wx := sx - float64(x0)
			top := float64(src[row0+x0])*(1-wx) + float64(src[row0+x1])*wx
			bot := float64(src[row1+x0])*(1-wx) + float64(src[row1+x1])*wx
			v := int(top*(1-wy) + bot*wy + 0.5)
			if v < 0 {
				v = 0
			} else if v > 255 {
				v = 255
			}
			dst[dstRow+x] = uint8(v)
		}
	}
	return dst
}
