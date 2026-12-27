//go:build windows

package procutil

import (
	"os/exec"
	"syscall"
)

const createNoWindow = 0x08000000

// Command returns an *exec.Cmd configured with CREATE_NO_WINDOW and HideWindow
// so background CLI helpers (git, tesseract, powershell, epubcheck, qpdf, gs)
// NEVER flash console or invisible ghost windows on Windows GUI builds.
func Command(name string, args ...string) *exec.Cmd {
	cmd := exec.Command(name, args...)
	cmd.SysProcAttr = &syscall.SysProcAttr{
		HideWindow:    true,
		CreationFlags: createNoWindow,
	}
	return cmd
}
