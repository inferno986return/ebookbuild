package shell

import (
	"bytes"
	"context"
	"fmt"
	"io"
	"os"
	"os/exec"
	"path/filepath"
	"sort"
	"strings"
	"time"
)

// Result represents the outcome of executing a command in the Ebookbuild Studio Shell.
type Result struct {
	Output   string `json:"output"`
	Error    string `json:"error"`
	Cwd      string `json:"cwd"`
	ExitCode int    `json:"exitCode"`
	Clear    bool   `json:"clear,omitempty"`
	VCS      string `json:"vcs,omitempty"`
}

// DetectVCS inspects dir (and parent dirs) for Git, Fossil, and network-share hints.
func DetectVCS(dir string) string {
	var tags []string
	if strings.HasPrefix(dir, `\\`) || strings.HasPrefix(dir, `//`) {
		tags = append(tags, "SMB/UNC")
	}
	hasGit := false
	hasFossil := false
	cur := dir
	for i := 0; i < 8 && cur != ""; i++ {
		if !hasGit {
			if _, err := os.Stat(filepath.Join(cur, ".git")); err == nil {
				hasGit = true
			}
		}
		if !hasFossil {
			for _, fn := range []string{".fslckout", "_FOSSIL_"} {
				if _, err := os.Stat(filepath.Join(cur, fn)); err == nil {
					hasFossil = true
					break
				}
			}
		}
		parent := filepath.Dir(cur)
		if parent == cur {
			break
		}
		cur = parent
	}
	if hasGit {
		tags = append(tags, "Git")
	}
	if hasFossil {
		tags = append(tags, "Fossil")
	}
	return strings.Join(tags, " · ")
}

// SplitArgs splits a command line into arguments, respecting single and double quotes.
func SplitArgs(line string) []string {
	var args []string
	var cur strings.Builder
	inQuote := byte(0)
	escaped := false
	for i := 0; i < len(line); i++ {
		ch := line[i]
		if escaped {
			cur.WriteByte(ch)
			escaped = false
			continue
		}
		if ch == '\\' && inQuote == '"' && i+1 < len(line) && (line[i+1] == '"' || line[i+1] == '\\') {
			escaped = true
			continue
		}
		if inQuote != 0 {
			if ch == inQuote {
				inQuote = 0
			} else {
				cur.WriteByte(ch)
			}
			continue
		}
		if ch == '"' || ch == '\'' {
			inQuote = ch
			continue
		}
		if ch == ' ' || ch == '\t' {
			if cur.Len() > 0 {
				args = append(args, cur.String())
				cur.Reset()
			}
			continue
		}
		cur.WriteByte(ch)
	}
	if cur.Len() > 0 {
		args = append(args, cur.String())
	}
	return args
}

func resolvePath(cwd, target string) string {
	if target == "" || target == "." {
		return cwd
	}
	if target == "~" || strings.HasPrefix(target, "~/") || strings.HasPrefix(target, `~\`) {
		if home, err := os.UserHomeDir(); err == nil {
			if target == "~" {
				return home
			}
			return filepath.Join(home, target[2:])
		}
	}
	if filepath.IsAbs(target) || strings.HasPrefix(target, `\\`) || strings.HasPrefix(target, `//`) {
		return filepath.Clean(target)
	}
	return filepath.Clean(filepath.Join(cwd, target))
}

// Run executes a single Studio Shell command in cwd and returns its output & updated cwd.
func Run(cwd, cmdLine string) Result {
	if strings.TrimSpace(cwd) == "" {
		if wd, err := os.Getwd(); err == nil {
			cwd = wd
		}
	}
	line := strings.TrimSpace(cmdLine)
	if line == "" {
		return Result{Cwd: cwd, VCS: DetectVCS(cwd)}
	}
	args := SplitArgs(line)
	if len(args) == 0 {
		return Result{Cwd: cwd, VCS: DetectVCS(cwd)}
	}
	cmd := strings.ToLower(args[0])
	rest := args[1:]

	switch cmd {
	case "clear", "cls":
		return Result{Cwd: cwd, Clear: true, VCS: DetectVCS(cwd)}

	case "pwd":
		return Result{Output: cwd + "\n", Cwd: cwd, VCS: DetectVCS(cwd)}

	case "help", "?":
		return Result{
			Output: strings.Join([]string{
				"Ebookbuild Studio Shell — Built-in & VCS Commands:",
				"  cd / chdir <path>      Change working directory (supports ~, .., SMB \\\\server\\share, NFS mounts)",
				"  pwd                    Print current working directory",
				"  ls / ll / dir [path]   List directory contents (ls -a shows hidden dotfiles)",
				"  mkdir / md [-p] <dir>  Create one or more directories",
				"  touch <file>           Create empty file or update timestamp",
				"  cat / type <file>      Display UTF-8 text file (up to 256 KB)",
				"  cp / copy <src> <dst>  Copy a file",
				"  mv / ren <src> <dst>   Move or rename a file/directory",
				"  rm / del <path>        Remove a file or empty directory",
				"  echo <text>            Print text",
				"  which / where <bin>    Locate an executable on PATH (e.g. git, fossil)",
				"  clear / cls            Clear shell output",
				"  git <args...>          Run native Git (status, diff, log, add, commit, branch, push, pull...)",
				"  fossil <args...>       Run native Fossil SCM (init, open, status, changes, timeline, commit, sync, ui...)",
				"",
			}, "\n"),
			Cwd: cwd,
			VCS: DetectVCS(cwd),
		}

	case "echo":
		return Result{Output: strings.Join(rest, " ") + "\n", Cwd: cwd, VCS: DetectVCS(cwd)}

	case "cd", "chdir":
		target := "~"
		if len(rest) > 0 {
			target = strings.Join(rest, " ")
		}
		next := resolvePath(cwd, target)
		info, err := os.Stat(next)
		if err != nil {
			return Result{Error: fmt.Sprintf("cd: %v", err), Cwd: cwd, ExitCode: 1, VCS: DetectVCS(cwd)}
		}
		if !info.IsDir() {
			return Result{Error: fmt.Sprintf("cd: not a directory: %s", next), Cwd: cwd, ExitCode: 1, VCS: DetectVCS(cwd)}
		}
		return Result{Output: next + "\n", Cwd: next, VCS: DetectVCS(next)}

	case "ls", "ll", "dir":
		showAll := cmd == "ll" || cmd == "dir"
		target := cwd
		for _, a := range rest {
			if strings.HasPrefix(a, "-") {
				if strings.Contains(a, "a") || strings.Contains(a, "A") {
					showAll = true
				}
			} else {
				target = resolvePath(cwd, a)
			}
		}
		entries, err := os.ReadDir(target)
		if err != nil {
			return Result{Error: fmt.Sprintf("%s: %v", cmd, err), Cwd: cwd, ExitCode: 1, VCS: DetectVCS(cwd)}
		}
		sort.Slice(entries, func(i, j int) bool {
			di, dj := entries[i].IsDir(), entries[j].IsDir()
			if di != dj {
				return di
			}
			return strings.ToLower(entries[i].Name()) < strings.ToLower(entries[j].Name())
		})
		var b strings.Builder
		b.WriteString(fmt.Sprintf("Directory: %s\n", target))
		count := 0
		for _, e := range entries {
			name := e.Name()
			if !showAll && strings.HasPrefix(name, ".") {
				continue
			}
			info, _ := e.Info()
			mod := "                "
			sizeStr := "     <DIR>"
			if info != nil {
				mod = info.ModTime().Format("2006-01-02 15:04")
				if !e.IsDir() {
					sizeStr = formatBytes(info.Size())
				}
			}
			suffix := ""
			if e.IsDir() {
				suffix = "/"
			}
			b.WriteString(fmt.Sprintf("  %s  %10s  %s%s\n", mod, sizeStr, name, suffix))
			count++
		}
		b.WriteString(fmt.Sprintf("(%d items)\n", count))
		return Result{Output: b.String(), Cwd: cwd, VCS: DetectVCS(cwd)}

	case "mkdir", "md":
		var dirs []string
		for _, a := range rest {
			if a == "-p" || a == "--parents" {
				continue
			}
			dirs = append(dirs, a)
		}
		if len(dirs) == 0 {
			return Result{Error: "mkdir: missing directory name", Cwd: cwd, ExitCode: 1, VCS: DetectVCS(cwd)}
		}
		var out strings.Builder
		for _, d := range dirs {
			full := resolvePath(cwd, d)
			if err := os.MkdirAll(full, 0o755); err != nil {
				return Result{Error: fmt.Sprintf("mkdir: %v", err), Cwd: cwd, ExitCode: 1, VCS: DetectVCS(cwd)}
			}
			out.WriteString(fmt.Sprintf("Created %s\n", full))
		}
		return Result{Output: out.String(), Cwd: cwd, VCS: DetectVCS(cwd)}

	case "touch":
		if len(rest) == 0 {
			return Result{Error: "touch: missing file name", Cwd: cwd, ExitCode: 1, VCS: DetectVCS(cwd)}
		}
		var out strings.Builder
		now := time.Now()
		for _, f := range rest {
			full := resolvePath(cwd, f)
			if _, err := os.Stat(full); os.IsNotExist(err) {
				if err := os.WriteFile(full, nil, 0o644); err != nil {
					return Result{Error: fmt.Sprintf("touch: %v", err), Cwd: cwd, ExitCode: 1, VCS: DetectVCS(cwd)}
				}
				out.WriteString(fmt.Sprintf("Created %s\n", full))
			} else {
				_ = os.Chtimes(full, now, now)
				out.WriteString(fmt.Sprintf("Updated %s\n", full))
			}
		}
		return Result{Output: out.String(), Cwd: cwd, VCS: DetectVCS(cwd)}

	case "cat", "type":
		if len(rest) == 0 {
			return Result{Error: cmd + ": missing file path", Cwd: cwd, ExitCode: 1, VCS: DetectVCS(cwd)}
		}
		full := resolvePath(cwd, rest[0])
		f, err := os.Open(full)
		if err != nil {
			return Result{Error: fmt.Sprintf("%s: %v", cmd, err), Cwd: cwd, ExitCode: 1, VCS: DetectVCS(cwd)}
		}
		defer f.Close()
		const maxRead = 256 * 1024
		buf, err := io.ReadAll(io.LimitReader(f, maxRead+1))
		if err != nil {
			return Result{Error: fmt.Sprintf("%s: %v", cmd, err), Cwd: cwd, ExitCode: 1, VCS: DetectVCS(cwd)}
		}
		text := string(buf)
		if len(buf) > maxRead {
			text = string(buf[:maxRead]) + "\n… [truncated at 256 KB]\n"
		} else if !strings.HasSuffix(text, "\n") {
			text += "\n"
		}
		return Result{Output: text, Cwd: cwd, VCS: DetectVCS(cwd)}

	case "cp", "copy":
		if len(rest) < 2 {
			return Result{Error: cmd + ": usage: cp <src> <dst>", Cwd: cwd, ExitCode: 1, VCS: DetectVCS(cwd)}
		}
		src := resolvePath(cwd, rest[0])
		dst := resolvePath(cwd, rest[1])
		data, err := os.ReadFile(src)
		if err != nil {
			return Result{Error: fmt.Sprintf("%s: %v", cmd, err), Cwd: cwd, ExitCode: 1, VCS: DetectVCS(cwd)}
		}
		if err := os.WriteFile(dst, data, 0o644); err != nil {
			return Result{Error: fmt.Sprintf("%s: %v", cmd, err), Cwd: cwd, ExitCode: 1, VCS: DetectVCS(cwd)}
		}
		return Result{Output: fmt.Sprintf("Copied %s -> %s\n", src, dst), Cwd: cwd, VCS: DetectVCS(cwd)}

	case "mv", "ren", "rename":
		if len(rest) < 2 {
			return Result{Error: cmd + ": usage: mv <src> <dst>", Cwd: cwd, ExitCode: 1, VCS: DetectVCS(cwd)}
		}
		src := resolvePath(cwd, rest[0])
		dst := resolvePath(cwd, rest[1])
		if err := os.Rename(src, dst); err != nil {
			return Result{Error: fmt.Sprintf("%s: %v", cmd, err), Cwd: cwd, ExitCode: 1, VCS: DetectVCS(cwd)}
		}
		return Result{Output: fmt.Sprintf("Moved %s -> %s\n", src, dst), Cwd: cwd, VCS: DetectVCS(cwd)}

	case "rm", "del", "rmdir":
		if len(rest) == 0 {
			return Result{Error: cmd + ": missing target path", Cwd: cwd, ExitCode: 1, VCS: DetectVCS(cwd)}
		}
		full := resolvePath(cwd, rest[len(rest)-1])
		if err := os.Remove(full); err != nil {
			return Result{Error: fmt.Sprintf("%s: %v", cmd, err), Cwd: cwd, ExitCode: 1, VCS: DetectVCS(cwd)}
		}
		return Result{Output: fmt.Sprintf("Removed %s\n", full), Cwd: cwd, VCS: DetectVCS(cwd)}

	case "which", "where":
		if len(rest) == 0 {
			return Result{Error: cmd + ": missing binary name", Cwd: cwd, ExitCode: 1, VCS: DetectVCS(cwd)}
		}
		p, err := exec.LookPath(rest[0])
		if err != nil {
			return Result{Error: fmt.Sprintf("%s: %s not found on PATH", cmd, rest[0]), Cwd: cwd, ExitCode: 1, VCS: DetectVCS(cwd)}
		}
		return Result{Output: p + "\n", Cwd: cwd, VCS: DetectVCS(cwd)}

	case "git", "fossil":
		return runVCS(cwd, cmd, rest)

	default:
		return Result{
			Error:    fmt.Sprintf("Unknown Studio Shell command %q. Type 'help' for built-ins (cd, ls, dir, mkdir, md, cat, git, fossil).", args[0]),
			Cwd:      cwd,
			ExitCode: 127,
			VCS:      DetectVCS(cwd),
		}
	}
}

func runVCS(cwd, bin string, args []string) Result {
	exe, err := exec.LookPath(bin)
	if err != nil {
		hint := "Install Git from https://git-scm.com/ and ensure it is on your PATH."
		if bin == "fossil" {
			hint = "Install Fossil SCM (single binary) from https://fossil-scm.org/ (or `winget install fossil-scm.fossil` / `apt install fossil`) and ensure it is on your PATH."
		}
		return Result{
			Error:    fmt.Sprintf("%s not found on PATH. %s", bin, hint),
			Cwd:      cwd,
			ExitCode: 127,
			VCS:      DetectVCS(cwd),
		}
	}
	// Special non-blocking launch for `fossil ui` / `fossil server` so it doesn't freeze the shell!
	if bin == "fossil" && len(args) > 0 && (args[0] == "ui" || args[0] == "server") {
		c := exec.Command(exe, args...)
		c.Dir = cwd
		hideWindow(c)
		if err := c.Start(); err != nil {
			return Result{Error: fmt.Sprintf("fossil %s failed: %v", args[0], err), Cwd: cwd, ExitCode: 1, VCS: DetectVCS(cwd)}
		}
		return Result{
			Output: fmt.Sprintf("Started `fossil %s` in background (PID %d) in %s\n", strings.Join(args, " "), c.Process.Pid, cwd),
			Cwd:    cwd,
			VCS:    DetectVCS(cwd),
		}
	}

	ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
	defer cancel()
	c := exec.CommandContext(ctx, exe, args...)
	c.Dir = cwd
	hideWindow(c)
	var stdout, stderr bytes.Buffer
	c.Stdout = &stdout
	c.Stderr = &stderr
	runErr := c.Run()
	exitCode := 0
	if runErr != nil {
		if ee, ok := runErr.(*exec.ExitError); ok {
			exitCode = ee.ExitCode()
		} else {
			exitCode = 1
		}
	}
	outStr := stdout.String()
	errStr := stderr.String()
	if ctx.Err() == context.DeadlineExceeded {
		errStr += "\nCommand timed out after 30s."
		exitCode = 124
	}
	return Result{
		Output:   outStr,
		Error:    errStr,
		Cwd:      cwd,
		ExitCode: exitCode,
		VCS:      DetectVCS(cwd),
	}
}

func formatBytes(n int64) string {
	if n < 1024 {
		return fmt.Sprintf("%d B", n)
	}
	if n < 1024*1024 {
		return fmt.Sprintf("%.1f KB", float64(n)/1024.0)
	}
	return fmt.Sprintf("%.1f MB", float64(n)/(1024.0*1024.0))
}
