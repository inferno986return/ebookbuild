//go:build !windows

package procutil

import "os/exec"

// Command returns a standard *exec.Cmd on non-Windows platforms.
func Command(name string, args ...string) *exec.Cmd {
	return exec.Command(name, args...)
}
