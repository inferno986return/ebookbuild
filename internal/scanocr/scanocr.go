package scanocr

import (
	"encoding/base64"
	"fmt"
	"html"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"strings"
	"time"

	"github.com/inferno986return/ebookbuild/internal/procutil"
)

// ScanEnvironment summarizes locally installed scanner drivers (WIA/TWAIN/NAPS2/SANE),
// Tesseract OCR, and zero-install Windows Built-in WinRT OCR.
type ScanEnvironment struct {
	OS              string   `json:"os"`
	HasTesseract    bool     `json:"hasTesseract"`
	TesseractVer    string   `json:"tesseractVer"`
	TesseractPath   string   `json:"tesseractPath"`
	HasWindowsOCR   bool     `json:"hasWindowsOcr"`
	WindowsOCRLangs []string `json:"windowsOcrLangs"`
	OCRLanguages    []string `json:"ocrLanguages"`
	HasNAPS2        bool     `json:"hasNaps2"`
	HasSANE         bool     `json:"hasSane"`
	HasWIA          bool     `json:"hasWia"`
	Scanners        []string `json:"scanners"`
	Recommended     string   `json:"recommended"`
}

// OCRResult holds recognized text from Tesseract OCR on a scanned page image.
type OCRResult struct {
	ImagePath  string `json:"imagePath"`
	Language   string `json:"language"`
	Text       string `json:"text"`
	WordCount  int    `json:"wordCount"`
	DurationMs int64  `json:"durationMs"`
	Engine     string `json:"engine"`
}

func findBin(names ...string) string {
	for _, n := range names {
		if p, err := exec.LookPath(n); err == nil {
			return p
		}
	}
	if runtime.GOOS == "windows" {
		localAppData := os.Getenv("LOCALAPPDATA")
		userProfile := os.Getenv("USERPROFILE")
		winPaths := map[string][]string{
			"tesseract": {
				`C:\Program Files\Tesseract-OCR\tesseract.exe`,
				`C:\Program Files (x86)\Tesseract-OCR\tesseract.exe`,
				filepath.Join(localAppData, `Programs`, `Tesseract-OCR`, `tesseract.exe`),
				filepath.Join(localAppData, `Tesseract-OCR`, `tesseract.exe`),
				filepath.Join(userProfile, `scoop`, `apps`, `tesseract`, `current`, `tesseract.exe`),
				`C:\msys64\ucrt64\bin\tesseract.exe`,
				`C:\msys64\mingw64\bin\tesseract.exe`,
			},
			"naps2.console": {
				`C:\Program Files\NAPS2\NAPS2.Console.exe`,
				`C:\Program Files (x86)\NAPS2\NAPS2.Console.exe`,
				filepath.Join(localAppData, `Programs`, `NAPS2`, `NAPS2.Console.exe`),
			},
		}
		for _, n := range names {
			key := strings.TrimSuffix(strings.ToLower(n), ".exe")
			for _, cand := range winPaths[key] {
				if cand != "" {
					if _, err := os.Stat(cand); err == nil {
						return cand
					}
				}
			}
		}
	}
	return ""
}

// DetectEnvironment inspects Tesseract OCR, Windows Built-in WinRT OCR, NAPS2, SANE, and Windows WIA scanners.
func DetectEnvironment() ScanEnvironment {
	env := ScanEnvironment{
		OS:              runtime.GOOS,
		OCRLanguages:    []string{"eng"},
		WindowsOCRLangs: []string{},
		Scanners:        []string{},
		HasWIA:          runtime.GOOS == "windows",
	}

	if tess := findBin("tesseract", "tesseract.exe"); tess != "" {
		env.HasTesseract = true
		env.TesseractPath = tess
		if out, err := procutil.Command(tess, "--version").CombinedOutput(); err == nil {
			lines := strings.Split(strings.TrimSpace(string(out)), "\n")
			if len(lines) > 0 {
				env.TesseractVer = strings.TrimSpace(lines[0])
			}
		}
		if out, err := procutil.Command(tess, "--list-langs").CombinedOutput(); err == nil {
			langs := make([]string, 0)
			for i, l := range strings.Split(strings.TrimSpace(string(out)), "\n") {
				t := strings.TrimSpace(l)
				if i == 0 && strings.Contains(strings.ToLower(t), "list of") {
					continue
				}
				if t != "" {
					langs = append(langs, t)
				}
			}
			if len(langs) > 0 {
				env.OCRLanguages = langs
			}
		}
	}

	if runtime.GOOS == "windows" {
		psLangs := `[Windows.Media.Ocr.OcrEngine,Windows.Media.Ocr,ContentType=WindowsRuntime] | Out-Null; [Windows.Media.Ocr.OcrEngine]::AvailableRecognizerLanguages | ForEach-Object { $_.LanguageTag }`
		if out, err := procutil.Command("powershell", "-NoProfile", "-Command", psLangs).Output(); err == nil {
			for _, line := range strings.Split(strings.TrimSpace(string(out)), "\n") {
				if t := strings.TrimSpace(line); t != "" {
					env.WindowsOCRLangs = append(env.WindowsOCRLangs, t)
				}
			}
			if len(env.WindowsOCRLangs) > 0 {
				env.HasWindowsOCR = true
			}
		}
	}

	if naps2 := findBin("naps2.console", "NAPS2.Console.exe"); naps2 != "" {
		env.HasNAPS2 = true
		env.Scanners = append(env.Scanners, "NAPS2 CLI (WIA / TWAIN / eSCL / Netumscan / Plustek OpticBook)")
	}
	if scanimage := findBin("scanimage"); scanimage != "" {
		env.HasSANE = true
		env.Scanners = append(env.Scanners, "SANE (scanimage)")
	}
	if runtime.GOOS == "windows" {
		if out, err := procutil.Command("powershell", "-NoProfile", "-Command",
			`(New-Object -ComObject WIA.DeviceManager).DeviceInfos | ForEach-Object { $_.Properties("Name").Value }`).Output(); err == nil {
			for _, line := range strings.Split(strings.TrimSpace(string(out)), "\n") {
				if t := strings.TrimSpace(line); t != "" {
					env.Scanners = append(env.Scanners, "WIA: "+t)
				}
			}
		}
	}

	env.Recommended = "300 DPI · JPG default (TIFF supported) · Tesseract OCR"
	return env
}

// AcquirePage captures a single scanned page via NAPS2 CLI (WIA/TWAIN/eSCL), SANE, or Windows WIA dialog.
func AcquirePage(outputDir string, dpi int, format, driver string) (string, error) {
	if dpi <= 0 {
		dpi = 300
	}
	format = strings.ToLower(strings.TrimSpace(format))
	if format != "tiff" && format != "tif" && format != "png" {
		format = "jpg"
	}
	if outputDir == "" {
		outputDir = filepath.Join(os.TempDir(), "ebookbuild-scans")
	}
	if err := os.MkdirAll(outputDir, 0o755); err != nil {
		return "", err
	}
	outFile := filepath.Join(outputDir, fmt.Sprintf("scan-%s.%s", time.Now().Format("20060102-150405"), format))

	if naps2 := findBin("naps2.console", "NAPS2.Console.exe"); naps2 != "" {
		drv := driver
		if drv == "" {
			if runtime.GOOS == "windows" {
				drv = "wia"
			} else if runtime.GOOS == "darwin" {
				drv = "apple"
			} else {
				drv = "sane"
			}
		}
		args := []string{"-o", outFile, "--driver", drv, "--dpi", fmt.Sprintf("%d", dpi)}
		if out, err := procutil.Command(naps2, args...).CombinedOutput(); err != nil {
			return "", fmt.Errorf("NAPS2 scan failed: %v (%s)", err, strings.TrimSpace(string(out)))
		}
		return outFile, nil
	}

	if runtime.GOOS == "windows" {
		psScript := fmt.Sprintf(`
$dlg = New-Object -ComObject WIA.CommonDialog
$img = $dlg.ShowAcquireImage()
if ($null -eq $img) { exit 2 }
$img.SaveFile('%s')
`, strings.ReplaceAll(outFile, `'`, `''`))
		if out, err := procutil.Command("powershell", "-NoProfile", "-STA", "-Command", psScript).CombinedOutput(); err != nil {
			return "", fmt.Errorf("Windows WIA acquisition cancelled or failed: %v (%s)", err, strings.TrimSpace(string(out)))
		}
		return outFile, nil
	}

	if scanimage := findBin("scanimage"); scanimage != "" {
		fmtArg := "jpeg"
		if format == "tiff" || format == "tif" {
			fmtArg = "tiff"
		} else if format == "png" {
			fmtArg = "png"
		}
		cmd := procutil.Command(scanimage, "--resolution", fmt.Sprintf("%d", dpi), "--format="+fmtArg)
		data, err := cmd.Output()
		if err != nil {
			return "", fmt.Errorf("SANE scanimage failed: %w", err)
		}
		if err := os.WriteFile(outFile, data, 0o644); err != nil {
			return "", err
		}
		return outFile, nil
	}

	return "", fmt.Errorf("no scanner CLI detected (install NAPS2 for WIA/TWAIN/Plustek/Netumscan, or load existing scanned JPG/TIFF/PNG pages)")
}

// SaveCapturedDataURL decodes a webcam / Phone Link canvas snapshot data URL and saves it as a scan image.
func SaveCapturedDataURL(outputDir, dataURL, format string) (string, error) {
	comma := strings.IndexByte(dataURL, ',')
	if comma < 0 {
		return "", fmt.Errorf("invalid image data URL")
	}
	raw, err := base64.StdEncoding.DecodeString(dataURL[comma+1:])
	if err != nil {
		return "", fmt.Errorf("decode camera snapshot: %w", err)
	}
	if len(raw) == 0 {
		return "", fmt.Errorf("empty camera snapshot")
	}
	ext := strings.ToLower(strings.TrimSpace(format))
	if ext != "png" {
		ext = "jpg"
	}
	if outputDir == "" {
		outputDir = filepath.Join(os.TempDir(), "ebookbuild-scans")
	}
	if err := os.MkdirAll(outputDir, 0o755); err != nil {
		return "", err
	}
	outFile := filepath.Join(outputDir, fmt.Sprintf("camera-%s.%s", time.Now().Format("20060102-150405"), ext))
	if err := os.WriteFile(outFile, raw, 0o644); err != nil {
		return "", err
	}
	return outFile, nil
}

// RunOCR executes OCR using the best available local engine (Tesseract → Windows Built-in OCR fallback).
func RunOCR(imagePath, lang string) (*OCRResult, error) {
	return RunOCRWithEngine(imagePath, lang, "auto")
}

// RunOCRWithEngine executes OCR on imagePath with engine "auto", "tesseract", or "windows".
func RunOCRWithEngine(imagePath, lang, engine string) (*OCRResult, error) {
	absPath, err := filepath.Abs(imagePath)
	if err != nil {
		return nil, err
	}
	if _, err := os.Stat(absPath); err != nil {
		return nil, err
	}
	eng := strings.ToLower(strings.TrimSpace(engine))
	if eng == "" {
		eng = "auto"
	}
	if strings.TrimSpace(lang) == "" {
		lang = "eng"
	}

	// FineReader-style pure-Go pre-OCR enhancement (300-DPI upscale, contrast stretch, sharpening, quiet-zone margin)
	ocrInputPath := absPath
	if enhPath, ok := PreprocessForOCR(absPath); ok && enhPath != absPath {
		ocrInputPath = enhPath
		defer os.Remove(enhPath)
	}

	if eng == "windows" {
		res, werr := runWindowsOCR(ocrInputPath, lang)
		if res != nil {
			res.ImagePath = absPath
		}
		return res, werr
	}

	tess := findBin("tesseract", "tesseract.exe")
	if tess != "" {
		start := time.Now()
		cmd := procutil.Command(tess, ocrInputPath, "stdout", "-l", lang, "--psm", "3", "-c", "preserve_interword_spaces=1")
		out, err := cmd.Output()
		if err != nil {
			if eng == "auto" && runtime.GOOS == "windows" {
				if winRes, werr := runWindowsOCR(ocrInputPath, lang); werr == nil {
					winRes.ImagePath = absPath
					return winRes, nil
				}
			}
			return nil, fmt.Errorf("tesseract OCR failed: %w", err)
		}
		text := cleanOCRText(string(out))
		return &OCRResult{
			ImagePath:  absPath,
			Language:   lang,
			Text:       text,
			WordCount:  len(strings.Fields(text)),
			DurationMs: time.Since(start).Milliseconds(),
			Engine:     "Tesseract OCR (Enhanced)",
		}, nil
	}

	if eng == "auto" && runtime.GOOS == "windows" {
		res, werr := runWindowsOCR(ocrInputPath, lang)
		if res != nil {
			res.ImagePath = absPath
		}
		return res, werr
	}
	return nil, fmt.Errorf("Tesseract OCR not found (install via 'winget install UB-Mannheim.TesseractOCR' or select Windows Built-in OCR on Windows)")
}

func mapLangToBCP47(lang string) string {
	l := strings.ToLower(strings.TrimSpace(lang))
	if idx := strings.IndexByte(l, '+'); idx > 0 {
		l = l[:idx]
	}
	table := map[string]string{
		"eng": "en", "en": "en",
		"fra": "fr", "fre": "fr", "fr": "fr",
		"deu": "de", "ger": "de", "de": "de",
		"spa": "es", "es": "es",
		"ita": "it", "it": "it",
		"por": "pt", "pt": "pt",
		"nld": "nl", "nl": "nl",
		"pol": "pl", "pl": "pl",
		"nor": "nb", "nob": "nb", "nno": "nn", "nb": "nb", "nn": "nn",
		"mlt": "mt", "mt": "mt",
		"cym": "cy", "cy": "cy",
		"gle": "ga", "ga": "ga",
		"epo": "eo", "eo": "eo",
		"rus": "ru", "ru": "ru",
		"ell": "el", "grc": "el", "el": "el",
		"jpn": "ja", "ja": "ja",
		"zho": "zh-Hans", "chi_sim": "zh-Hans", "chi_tra": "zh-Hant",
	}
	if mapped, ok := table[l]; ok {
		return mapped
	}
	return l
}

// runWindowsOCR invokes Windows 10/11's built-in offline WinRT OcrEngine via PowerShell (zero external install!).
func runWindowsOCR(absPath, lang string) (*OCRResult, error) {
	if runtime.GOOS != "windows" {
		return nil, fmt.Errorf("Windows Built-in OCR is only available on Windows 10/11")
	}
	bcp := mapLangToBCP47(lang)
	safePath := strings.ReplaceAll(absPath, `'`, `''`)
	safeLang := strings.ReplaceAll(bcp, `'`, `''`)

	psScript := fmt.Sprintf(`
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$asTaskGeneric = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`+"`"+`1' })[0]
Function Await($WinRtTask, $ResultType) {
  $asTask = $asTaskGeneric.MakeGenericMethod($ResultType)
  $netTask = $asTask.Invoke($null, @($WinRtTask))
  $netTask.Wait(-1) | Out-Null
  $netTask.Result
}
[Windows.Storage.StorageFile,Windows.Storage,ContentType=WindowsRuntime] | Out-Null
[Windows.Graphics.Imaging.BitmapDecoder,Windows.Graphics.Imaging,ContentType=WindowsRuntime] | Out-Null
[Windows.Media.Ocr.OcrEngine,Windows.Media.Ocr,ContentType=WindowsRuntime] | Out-Null
[Windows.Globalization.Language,Windows.Globalization,ContentType=WindowsRuntime] | Out-Null

$file = Await ([Windows.Storage.StorageFile]::GetFileFromPathAsync('%s')) ([Windows.Storage.StorageFile])
$stream = Await ($file.OpenAsync([Windows.Storage.FileAccessMode]::Read)) ([Windows.Storage.Streams.IRandomAccessStream])
$decoder = Await ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($stream)) ([Windows.Graphics.Imaging.BitmapDecoder])
$bitmap = Await ($decoder.GetSoftwareBitmapAsync()) ([Windows.Graphics.Imaging.SoftwareBitmap])

$engine = $null
$req = '%s'
if ($req) {
  $avail = [Windows.Media.Ocr.OcrEngine]::AvailableRecognizerLanguages | Where-Object { $_.LanguageTag -like "$req*" } | Select-Object -First 1
  if ($null -ne $avail) {
    $engine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromLanguage($avail)
  }
}
if ($null -eq $engine) {
  $engine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromUserProfileLanguages()
}
if ($null -eq $engine) {
  $first = [Windows.Media.Ocr.OcrEngine]::AvailableRecognizerLanguages | Select-Object -First 1
  if ($null -ne $first) { $engine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromLanguage($first) }
}
if ($null -eq $engine) {
  throw "No Windows OCR language pack installed (Settings -> Time & language -> Language -> add English)"
}
$result = Await ($engine.RecognizeAsync($bitmap)) ([Windows.Media.Ocr.OcrResult])
($result.Lines | ForEach-Object { $_.Text }) -join "`+"`n"+`"
`, safePath, safeLang)

	start := time.Now()
	out, err := procutil.Command("powershell", "-NoProfile", "-Command", psScript).CombinedOutput()
	if err != nil {
		return nil, fmt.Errorf("Windows Built-in OCR failed: %v (%s)", err, strings.TrimSpace(string(out)))
	}
	text := cleanOCRText(string(out))
	return &OCRResult{
		ImagePath:  absPath,
		Language:   bcp,
		Text:       text,
		WordCount:  len(strings.Fields(text)),
		DurationMs: time.Since(start).Milliseconds(),
		Engine:     "Windows Built-in OCR (WinRT)",
	}, nil
}

// cleanOCRText joins end-of-line hyphenation splits and normalizes OCR paragraph breaks.
func cleanOCRText(raw string) string {
	s := strings.ReplaceAll(raw, "\r\n", "\n")
	s = strings.ReplaceAll(s, "-\n", "")
	return strings.TrimSpace(s)
}

// TextToEPUBXHTML wraps proofed OCR text into a clean Motley Press EPUB 3 XHTML chapter.
func TextToEPUBXHTML(title, proofedText string) string {
	if strings.TrimSpace(title) == "" {
		title = "Scanned Chapter"
	}
	rawParas := strings.Split(strings.ReplaceAll(proofedText, "\r\n", "\n"), "\n\n")
	var body strings.Builder
	first := true
	for _, p := range rawParas {
		t := strings.Join(strings.Fields(p), " ")
		if t == "" {
			continue
		}
		if first {
			fmt.Fprintf(&body, "\t<p class=\"noindent\">%s</p>\n", html.EscapeString(t))
			first = false
		} else {
			fmt.Fprintf(&body, "\t\t<p>%s</p>\n", html.EscapeString(t))
		}
	}
	return fmt.Sprintf(`<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="en" lang="en">
<head>
	<meta charset="utf-8"/>
	<title>%s</title>
	<link rel="stylesheet" type="text/css" href="styles/stylesheet.css"/>
</head>

<body>
	<h1 class="heading">%s</h1>

%s</body>
</html>
`, html.EscapeString(title), html.EscapeString(title), body.String())
}
