//go:build windows

package main

import (
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
)

// RegisterWindowsOpenWith registers Ebookbuild Studio in HKCU\Software\Classes (no Admin/UAC needed)
// so Windows Explorer "Open with" supports .txt, .xhtml, .html, .epub, .md, and .json directly.
func (a *App) RegisterWindowsOpenWith() (string, error) {
	exePath, err := os.Executable()
	if err != nil {
		return "", fmt.Errorf("locate executable: %w", err)
	}
	exePath, _ = filepath.Abs(exePath)
	exeName := filepath.Base(exePath)
	cmdVal := fmt.Sprintf(`"%s" "%%1"`, exePath)

	cmds := [][]string{
		{"add", `HKCU\Software\Classes\Applications\` + exeName + `\shell\open\command`, "/ve", "/t", "REG_SZ", "/d", cmdVal, "/f"},
		{"add", `HKCU\Software\Classes\Applications\` + exeName, "/v", "FriendlyAppName", "/t", "REG_SZ", "/d", "Ebookbuild Studio", "/f"},
	}
	exts := []string{".txt", ".xhtml", ".html", ".htm", ".epub", ".md", ".json", ".css"}
	for _, ext := range exts {
		cmds = append(cmds,
			[]string{"add", `HKCU\Software\Classes\` + ext + `\OpenWithProgids`, "/v", "EbookbuildStudio.Document", "/t", "REG_NONE", "/f"},
			[]string{"add", `HKCU\Software\Classes\Applications\` + exeName + `\SupportedTypes`, "/v", ext, "/t", "REG_SZ", "/d", "", "/f"},
		)
	}
	cmds = append(cmds,
		[]string{"add", `HKCU\Software\Classes\EbookbuildStudio.Document`, "/ve", "/t", "REG_SZ", "/d", "Ebookbuild Studio Document", "/f"},
		[]string{"add", `HKCU\Software\Classes\EbookbuildStudio.Document\DefaultIcon`, "/ve", "/t", "REG_SZ", "/d", exePath + ",0", "/f"},
		[]string{"add", `HKCU\Software\Classes\EbookbuildStudio.Document\shell\open\command`, "/ve", "/t", "REG_SZ", "/d", cmdVal, "/f"},
	)

	for _, args := range cmds {
		if out, rerr := exec.Command("reg.exe", args...).CombinedOutput(); rerr != nil {
			return "", fmt.Errorf("reg.exe failed: %v (%s)", rerr, strings.TrimSpace(string(out)))
		}
	}
	return fmt.Sprintf("Registered Ebookbuild Studio in Windows 'Open with' for %s", strings.Join(exts, ", ")), nil
}
