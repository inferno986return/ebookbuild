package gitclient

import (
	"fmt"
	"os"
	"os/exec"
	"strings"
	"sync"

	"github.com/inferno986return/ebookbuild/internal/procutil"
)

// FileStatus represents one changed file in `git status --porcelain`.
type FileStatus struct {
	Path     string `json:"path"`
	Index    string `json:"index"`    // staged status char (M, A, D, R, ?)
	WorkTree string `json:"workTree"` // unstaged status char
	Staged   bool   `json:"staged"`
}

// CommitInfo represents one entry in `git log`.
type CommitInfo struct {
	Hash    string `json:"hash"`
	Short   string `json:"short"`
	Author  string `json:"author"`
	Date    string `json:"date"`
	Subject string `json:"subject"`
}

// RepoStatus summarizes the Git repository state for a workspace folder.
type RepoStatus struct {
	HasGit   bool         `json:"hasGit"`
	IsRepo   bool         `json:"isRepo"`
	Branch   string       `json:"branch"`
	Ahead    int          `json:"ahead"`
	Behind   int          `json:"behind"`
	Remote   string       `json:"remote"`
	Files    []FileStatus `json:"files"`
	Branches []string     `json:"branches"`
	Commits  []CommitInfo `json:"commits"`
}

func gitBin() string {
	p, err := exec.LookPath("git")
	if err != nil {
		return ""
	}
	return p
}

func runGit(dir string, args ...string) (string, error) {
	bin := gitBin()
	if bin == "" {
		return "", fmt.Errorf("git is not installed on PATH")
	}
	cmd := procutil.Command(bin, args...)
	cmd.Dir = dir
	// Prevent git from ever spawning hidden credential/terminal prompts.
	cmd.Env = append(os.Environ(), "GIT_TERMINAL_PROMPT=0")
	out, err := cmd.CombinedOutput()
	txt := strings.TrimRight(string(out), "\r\n")
	if err != nil {
		return txt, fmt.Errorf("%v: %s", err, txt)
	}
	return txt, nil
}

// Inspect returns full Git status, branches, remote URL, and recent commit log for dir.
// Runs read-only git queries concurrently with CREATE_NO_WINDOW so loading is instant and silent.
func Inspect(dir string) RepoStatus {
	st := RepoStatus{
		HasGit:   gitBin() != "",
		Files:    []FileStatus{},
		Branches: []string{},
		Commits:  []CommitInfo{},
	}
	if !st.HasGit || dir == "" {
		return st
	}
	if out, err := runGit(dir, "rev-parse", "--is-inside-work-tree"); err != nil || strings.TrimSpace(out) != "true" {
		return st
	}
	st.IsRepo = true

	var (
		wg         sync.WaitGroup
		branchOut  string
		remoteOut  string
		statusOut  string
		branchList string
		logOut     string
	)
	wg.Add(5)
	go func() {
		defer wg.Done()
		if br, err := runGit(dir, "rev-parse", "--abbrev-ref", "HEAD"); err == nil {
			branchOut = strings.TrimSpace(br)
		}
	}()
	go func() {
		defer wg.Done()
		if rem, err := runGit(dir, "remote", "get-url", "origin"); err == nil {
			remoteOut = strings.TrimSpace(rem)
		}
	}()
	go func() {
		defer wg.Done()
		if por, err := runGit(dir, "status", "--porcelain=v1"); err == nil {
			statusOut = por
		}
	}()
	go func() {
		defer wg.Done()
		if brs, err := runGit(dir, "branch", "--format=%(refname:short)"); err == nil {
			branchList = brs
		}
	}()
	go func() {
		defer wg.Done()
		if lo, err := runGit(dir, "log", "-n", "25", "--pretty=format:%H|%h|%an|%ad|%s", "--date=short"); err == nil {
			logOut = lo
		}
	}()
	wg.Wait()

	st.Branch = branchOut
	st.Remote = remoteOut

	if statusOut != "" {
		for _, line := range strings.Split(statusOut, "\n") {
			if len(line) < 4 {
				continue
			}
			idx := string(line[0])
			wt := string(line[1])
			p := strings.TrimSpace(line[3:])
			if arrow := strings.Index(p, " -> "); arrow >= 0 {
				p = p[arrow+4:]
			}
			st.Files = append(st.Files, FileStatus{
				Path:     p,
				Index:    idx,
				WorkTree: wt,
				Staged:   idx != " " && idx != "?",
			})
		}
	}
	if branchList != "" {
		for _, line := range strings.Split(branchList, "\n") {
			if t := strings.TrimSpace(line); t != "" {
				st.Branches = append(st.Branches, t)
			}
		}
	}
	if logOut != "" {
		for _, line := range strings.Split(logOut, "\n") {
			parts := strings.SplitN(line, "|", 5)
			if len(parts) == 5 {
				st.Commits = append(st.Commits, CommitInfo{
					Hash:    parts[0],
					Short:   parts[1],
					Author:  parts[2],
					Date:    parts[3],
					Subject: parts[4],
				})
			}
		}
	}
	return st
}

func InitRepo(dir string) (string, error) {
	return runGit(dir, "init")
}

func StageFile(dir, relPath string) (string, error) {
	if relPath == "" || relPath == "." {
		return runGit(dir, "add", "-A")
	}
	return runGit(dir, "add", "--", relPath)
}

func UnstageFile(dir, relPath string) (string, error) {
	if relPath == "" {
		return runGit(dir, "reset", "HEAD")
	}
	return runGit(dir, "reset", "HEAD", "--", relPath)
}

func DiffFile(dir, relPath string, staged bool) (string, error) {
	args := []string{"diff"}
	if staged {
		args = append(args, "--cached")
	}
	if relPath != "" {
		args = append(args, "--", relPath)
	}
	return runGit(dir, args...)
}

func Commit(dir, message string) (string, error) {
	msg := strings.TrimSpace(message)
	if msg == "" {
		return "", fmt.Errorf("commit message cannot be empty")
	}
	return runGit(dir, "commit", "-m", msg)
}

func SwitchBranch(dir, branch string, create bool) (string, error) {
	b := strings.TrimSpace(branch)
	if b == "" {
		return "", fmt.Errorf("branch name cannot be empty")
	}
	if create {
		return runGit(dir, "checkout", "-b", b)
	}
	return runGit(dir, "checkout", b)
}

func Pull(dir string) (string, error) {
	return runGit(dir, "pull")
}

func Push(dir string) (string, error) {
	return runGit(dir, "push")
}
