//go:build !windows

package main

// RegisterWindowsOpenWith is a no-op on non-Windows hosts; CLI file arguments work natively.
func (a *App) RegisterWindowsOpenWith() (string, error) {
	return "CLI file arguments (.txt, .xhtml, .epub, .md, .json) are enabled natively on this OS.", nil
}
