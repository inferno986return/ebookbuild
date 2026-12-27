package gitclient

import (
	"crypto/ecdsa"
	"crypto/ed25519"
	"crypto/rsa"
	"crypto/sha256"
	"crypto/tls"
	"crypto/x509"
	"encoding/base64"
	"encoding/hex"
	"fmt"
	"net"
	"net/url"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"time"

	"github.com/inferno986return/ebookbuild/internal/db"
)

// VCSKind identifies the version control system (designed for Git today, with first-class SVN & Fossil slots).
type VCSKind string

const (
	VCSGit    VCSKind = "git"
	VCSSVN    VCSKind = "svn"
	VCSFossil VCSKind = "fossil"
	VCSNone   VCSKind = "none"
)

// VCSEnvironment summarizes installed VCS engines and the detected repository type in the active folder.
type VCSEnvironment struct {
	Detected  VCSKind `json:"detected"`
	HasGit    bool    `json:"hasGit"`
	HasSVN    bool    `json:"hasSvn"`
	HasFossil bool    `json:"hasFossil"`
	RemoteURL string  `json:"remoteUrl"`
	Provider  string  `json:"provider"`
}

// CertChainItem describes one certificate in the remote TLS peer chain (leaf -> intermediate -> root).
type CertChainItem struct {
	SubjectCN    string   `json:"subjectCn"`
	IssuerCN     string   `json:"issuerCn"`
	IssuerOrg    string   `json:"issuerOrg"`
	NotBefore    string   `json:"notBefore"`
	NotAfter     string   `json:"notAfter"`
	DaysLeft     int      `json:"daysLeft"`
	SigAlgorithm string   `json:"sigAlgorithm"`
	KeyInfo      string   `json:"keyInfo"`
	LeafSHA256   string   `json:"leafSha256"`
	SPKISHA256   string   `json:"spkiSha256"`
	IsSelfSigned bool     `json:"isSelfSigned"`
	SANs         []string `json:"sans"`
}

// TLSGuardFinding is one concrete security verdict emitted during certificate scrutiny.
type TLSGuardFinding struct {
	Severity string `json:"severity"` // "critical", "warning", "info", "ok"
	Code     string `json:"code"`
	Title    string `json:"title"`
	Detail   string `json:"detail"`
}

// TLSGuardReport is the universal anti-MITM / anti-on-path-exfiltration certificate scrutiny report
// inspired by GitHub Desktop's HTTPS verification — working across GitHub, GitLab, Codeberg,
// Forgejo/Gitea, self-hosted Git servers, and future SVN/Fossil HTTPS remotes.
type TLSGuardReport struct {
	RemoteURL      string            `json:"remoteUrl"`
	Host           string            `json:"host"`
	VCSKind        VCSKind           `json:"vcsKind"`
	Provider       string            `json:"provider"`
	Scheme         string            `json:"scheme"`
	Status         string            `json:"status"` // "trusted", "warning", "blocked", "ssh-bypass", "error"
	AllowTransfer  bool              `json:"allowTransfer"`
	TLSVersion     string            `json:"tlsVersion"`
	CipherSuite    string            `json:"cipherSuite"`
	SystemTrusted  bool              `json:"systemTrusted"`
	SystemError    string            `json:"systemError"`
	PinState       string            `json:"pinState"` // "matched", "issuer-rotated", "pin-mismatch", "unpinned", "self-signed-pinned"
	PinnedLeaf     string            `json:"pinnedLeaf"`
	PinnedSPKI     string            `json:"pinnedSpki"`
	MITMSuspected  bool              `json:"mitmSuspected"`
	GitSSLVerify   string            `json:"gitSslVerify"`
	Summary        string            `json:"summary"`
	Chain          []CertChainItem   `json:"chain"`
	Findings       []TLSGuardFinding `json:"findings"`
	CheckedAt      string            `json:"checkedAt"`
}

// Known TLS-intercepting corporate proxies / on-path MITM inspection appliances.
var knownMITMProxyIssuers = []string{
	"zscaler", "netskope", "blue coat", "bluecoat", "forcepoint", "fortinet", "fortigate",
	"palo alto", "sophos", "kaspersky", "avast", "avg ", "eset", "bitdefender",
	"charles proxy", "fiddler", "mitmproxy", "portswigger", "burp", "squid",
	"proxysg", "mcafee web gateway", "cisco umbrella", "barracuda", "watchguard",
	"checkpoint", "check point", "iboss", "lightspeed", "securly", "goguardian",
}

// Known public CA issuer families expected for major public code forges (anti-stealth-MITM check).
var expectedForgeCAs = map[string][]string{
	"github.com":   {"digicert", "sectigo", "globalsign", "lets encrypt", "let's encrypt", "google trust", "amazon"},
	"gitlab.com":   {"google trust", "lets encrypt", "let's encrypt", "digicert", "sectigo", "cloudflare", "globalsign"},
	"codeberg.org": {"lets encrypt", "let's encrypt", "isrg", "zerossl", "sectigo", "digicert", "google trust"},
}

// DetectVCSEnvironment detects whether dir is a Git, Subversion (SVN), or Fossil repository
// and reports installed VCS binaries and the detected forge/server provider.
func DetectVCSEnvironment(dir string) VCSEnvironment {
	env := VCSEnvironment{
		Detected: VCSNone,
		HasGit:   gitBin() != "",
	}
	if _, err := exec.LookPath("svn"); err == nil {
		env.HasSVN = true
	}
	if _, err := exec.LookPath("fossil"); err == nil {
		env.HasFossil = true
	}
	if dir == "" {
		return env
	}
	if _, err := os.Stat(filepath.Join(dir, ".git")); err == nil {
		env.Detected = VCSGit
		if rem, rerr := runGit(dir, "remote", "get-url", "origin"); rerr == nil {
			env.RemoteURL = strings.TrimSpace(rem)
		}
	} else if _, err := os.Stat(filepath.Join(dir, ".svn")); err == nil {
		env.Detected = VCSSVN
	} else if _, err := os.Stat(filepath.Join(dir, ".fslckout")); err == nil {
		env.Detected = VCSFossil
	} else if _, err := os.Stat(filepath.Join(dir, "_FOSSIL_")); err == nil {
		env.Detected = VCSFossil
	} else if env.HasGit {
		if out, err := runGit(dir, "rev-parse", "--is-inside-work-tree"); err == nil && strings.TrimSpace(out) == "true" {
			env.Detected = VCSGit
			if rem, rerr := runGit(dir, "remote", "get-url", "origin"); rerr == nil {
				env.RemoteURL = strings.TrimSpace(rem)
			}
		}
	}
	env.Provider = ClassifyVCSProvider(env.RemoteURL, env.Detected)
	return env
}

// ClassifyVCSProvider identifies GitHub, GitLab, Codeberg, Forgejo/Gitea, or Self-Hosted Git/SVN/Fossil.
func ClassifyVCSProvider(remoteURL string, kind VCSKind) string {
	low := strings.ToLower(strings.TrimSpace(remoteURL))
	switch {
	case strings.Contains(low, "github.com"):
		return "GitHub"
	case strings.Contains(low, "gitlab.com") || strings.Contains(low, "gitlab."):
		return "GitLab"
	case strings.Contains(low, "codeberg.org"):
		return "Codeberg"
	case strings.Contains(low, "forgejo") || strings.Contains(low, "gitea"):
		return "Forgejo / Gitea"
	case strings.Contains(low, "sr.ht") || strings.Contains(low, "sourcehut"):
		return "SourceHut"
	case strings.Contains(low, "bitbucket.org"):
		return "Bitbucket"
	case kind == VCSSVN || strings.HasPrefix(low, "svn://") || strings.HasPrefix(low, "svn+ssh://"):
		return "Subversion (SVN)"
	case kind == VCSFossil || strings.Contains(low, "fossil"):
		return "Fossil SCM"
	case low == "":
		return "Local Repository"
	default:
		return "Self-Hosted Git Server"
	}
}

func tlsVersionName(v uint16) string {
	switch v {
	case tls.VersionTLS13:
		return "TLS 1.3"
	case tls.VersionTLS12:
		return "TLS 1.2"
	case tls.VersionTLS11:
		return "TLS 1.1 (Deprecated)"
	case tls.VersionTLS10:
		return "TLS 1.0 (Insecure)"
	default:
		return fmt.Sprintf("0x%04x", v)
	}
}

func formatPubKey(pub any) (string, bool) {
	switch k := pub.(type) {
	case *rsa.PublicKey:
		bits := k.N.BitLen()
		return fmt.Sprintf("RSA %d-bit", bits), bits < 2048
	case *ecdsa.PublicKey:
		bits := k.Curve.Params().BitSize
		return fmt.Sprintf("ECDSA P-%d", bits), bits < 256
	case ed25519.PublicKey:
		return "Ed25519 (256-bit)", false
	default:
		return fmt.Sprintf("%T", pub), false
	}
}

func certSPKISHA256(cert *x509.Certificate) string {
	sum := sha256.Sum256(cert.RawSubjectPublicKeyInfo)
	return "sha256/" + base64.StdEncoding.EncodeToString(sum[:])
}

func certDERHexSHA256(cert *x509.Certificate) string {
	sum := sha256.Sum256(cert.Raw)
	return strings.ToUpper(hex.EncodeToString(sum[:]))
}

func parseRemoteHostPort(remoteURL string) (scheme, host, port string, isSSH bool, err error) {
	raw := strings.TrimSpace(remoteURL)
	if raw == "" {
		return "", "", "", false, fmt.Errorf("remote URL is empty")
	}
	// Handle SCP-style SSH URL: git@github.com:user/repo.git
	if !strings.Contains(raw, "://") && strings.Contains(raw, ":") && strings.Contains(raw, "@") {
		at := strings.Index(raw, "@")
		colon := strings.Index(raw[at+1:], ":")
		if colon > 0 {
			return "ssh", strings.ToLower(raw[at+1 : at+1+colon]), "22", true, nil
		}
	}
	u, perr := url.Parse(raw)
	if perr != nil || u.Scheme == "" {
		return "", "", "", false, fmt.Errorf("unrecognized remote URL: %s", remoteURL)
	}
	scheme = strings.ToLower(u.Scheme)
	if scheme == "ssh" || scheme == "svn+ssh" {
		return scheme, strings.ToLower(u.Hostname()), u.Port(), true, nil
	}
	host = strings.ToLower(u.Hostname())
	port = u.Port()
	if port == "" {
		switch scheme {
		case "https":
			port = "443"
		case "http":
			port = "80"
		case "git":
			port = "9418"
		case "svn":
			port = "3690"
		}
	}
	if host == "" {
		return scheme, "", "", false, fmt.Errorf("missing host in remote URL: %s", remoteURL)
	}
	return scheme, host, port, false, nil
}

// InspectRemoteTLS performs full GitHub-Desktop-style HTTPS certificate scrutiny,
// on-path MITM proxy detection, git http.sslVerify tampering checks, and universal
// SQLite SPKI/cert pinning for ANY Git, SVN, or Fossil HTTPS remote.
func InspectRemoteTLS(store *db.Store, repoDir, remoteURL string, kind VCSKind) *TLSGuardReport {
	if kind == "" || kind == VCSNone {
		kind = VCSGit
	}
	rep := &TLSGuardReport{
		RemoteURL: strings.TrimSpace(remoteURL),
		VCSKind:   kind,
		Provider:  ClassifyVCSProvider(remoteURL, kind),
		Chain:     []CertChainItem{},
		Findings:  []TLSGuardFinding{},
		CheckedAt: time.Now().UTC().Format(time.RFC3339),
	}

	// 1. Check if git config has silently disabled TLS verification!
	if kind == VCSGit && repoDir != "" && gitBin() != "" {
		if sv, err := runGit(repoDir, "config", "--get", "http.sslVerify"); err == nil {
			rep.GitSSLVerify = strings.TrimSpace(sv)
			if strings.EqualFold(rep.GitSSLVerify, "false") || rep.GitSSLVerify == "0" {
				rep.Findings = append(rep.Findings, TLSGuardFinding{
					Severity: "critical",
					Code:     "TLS-CFG-001",
					Title:    "Git http.sslVerify is DISABLED!",
					Detail:   "Your Git configuration has http.sslVerify=false, which completely disables TLS validation and exposes pushes/tokens to on-path exfiltration. Run `git config --unset http.sslVerify` and use Studio's explicit host pin instead.",
				})
			}
		} else {
			rep.GitSSLVerify = "true (default)"
		}
	}

	scheme, host, port, isSSH, err := parseRemoteHostPort(remoteURL)
	if err != nil {
		rep.Status = "error"
		rep.Summary = err.Error()
		rep.Findings = append(rep.Findings, TLSGuardFinding{
			Severity: "warning",
			Code:     "TLS-URL-001",
			Title:    "Cannot parse remote URL",
			Detail:   err.Error(),
		})
		return rep
	}
	rep.Scheme = scheme
	rep.Host = net.JoinHostPort(host, port)

	// 2. SSH remotes use SSH host keys instead of HTTPS TLS
	if isSSH {
		rep.Status = "ssh-bypass"
		rep.AllowTransfer = true
		rep.Summary = fmt.Sprintf("Remote uses SSH (%s) — protected by SSH host-key verification (~/.ssh/known_hosts), not HTTPS TLS.", host)
		rep.Findings = append(rep.Findings, TLSGuardFinding{
			Severity: "ok",
			Code:     "TLS-SSH-001",
			Title:    "SSH Transport Active",
			Detail:   "SSH transport encrypts traffic and verifies server host keys independently of HTTPS CAs.",
		})
		return rep
	}

	// 3. Plaintext protocols (http://, git://, svn://) -> HARD BLOCK for on-path exfiltration risk!
	if scheme != "https" {
		rep.Status = "blocked"
		rep.AllowTransfer = false
		rep.Summary = fmt.Sprintf("BLOCKED: Unencrypted %s:// transport exposes credentials & manuscript contents to on-path interception!", scheme)
		rep.Findings = append(rep.Findings, TLSGuardFinding{
			Severity: "critical",
			Code:     "TLS-PLAIN-001",
			Title:    fmt.Sprintf("Unencrypted %s:// Remote Detected", strings.ToUpper(scheme)),
			Detail:   "On-path attackers (Wi-Fi, ISP, rogue routers) can read or modify every push/pull in plaintext. Switch this remote to https:// or ssh://.",
		})
		return rep
	}

	// 4. Perform live TLS handshake (InsecureSkipVerify=true ONLY so we can inspect EVERY cert even if broken/self-signed,
	// then run our own strict x509.Verify against system roots + SPKI pinning!)
	dialer := &net.Dialer{Timeout: 8 * time.Second}
	conn, derr := tls.DialWithDialer(dialer, "tcp", rep.Host, &tls.Config{
		ServerName:         host,
		MinVersion:         tls.VersionTLS10, // detect weak TLS 1.0/1.1 servers explicitly
		InsecureSkipVerify: true,             // verified explicitly below with full diagnostics
	})
	if derr != nil {
		rep.Status = "error"
		rep.AllowTransfer = false
		rep.Summary = fmt.Sprintf("TLS handshake failed to %s: %v", rep.Host, derr)
		rep.Findings = append(rep.Findings, TLSGuardFinding{
			Severity: "critical",
			Code:     "TLS-CONN-001",
			Title:    "TLS Handshake Failed",
			Detail:   derr.Error(),
		})
		return rep
	}
	defer conn.Close()

	cs := conn.ConnectionState()
	rep.TLSVersion = tlsVersionName(cs.Version)
	rep.CipherSuite = tls.CipherSuiteName(cs.CipherSuite)
	return EvaluateTLSConnectionState(store, rep, host, cs, nil)
}

// EvaluateTLSConnectionState performs all certificate chain, MITM heuristic, cipher, and SQLite pin checks
// (separated out so unit tests can also supply custom root pools cleanly).
func EvaluateTLSConnectionState(store *db.Store, rep *TLSGuardReport, host string, cs tls.ConnectionState, customRoots *x509.CertPool) *TLSGuardReport {
	if len(cs.PeerCertificates) == 0 {
		rep.Status = "blocked"
		rep.AllowTransfer = false
		rep.Summary = "Server presented zero TLS certificates."
		return rep
	}

	now := time.Now()
	// Check TLS version
	if cs.Version < tls.VersionTLS12 {
		rep.Findings = append(rep.Findings, TLSGuardFinding{
			Severity: "critical",
			Code:     "TLS-VER-001",
			Title:    "Deprecated TLS Protocol (" + rep.TLSVersion + ")",
			Detail:   "Server negotiated TLS < 1.2, vulnerable to downgrade and padding attacks.",
		})
	} else {
		rep.Findings = append(rep.Findings, TLSGuardFinding{
			Severity: "ok",
			Code:     "TLS-VER-OK",
			Title:    fmt.Sprintf("Negotiated %s · %s", rep.TLSVersion, rep.CipherSuite),
			Detail:   "Modern authenticated encryption active.",
		})
	}

	// Build chain details + check key strength / sig algorithms / MITM issuer heuristics
	intermediates := x509.NewCertPool()
	for i, c := range cs.PeerCertificates {
		if i > 0 {
			intermediates.AddCert(c)
		}
		keyInfo, weakKey := formatPubKey(c.PublicKey)
		issuerOrg := strings.Join(c.Issuer.Organization, ", ")
		daysLeft := int(time.Until(c.NotAfter).Hours() / 24)
		isSelf := c.CheckSignatureFrom(c) == nil
		item := CertChainItem{
			SubjectCN:    c.Subject.CommonName,
			IssuerCN:     c.Issuer.CommonName,
			IssuerOrg:    issuerOrg,
			NotBefore:    c.NotBefore.UTC().Format("2006-01-02"),
			NotAfter:     c.NotAfter.UTC().Format("2006-01-02"),
			DaysLeft:     daysLeft,
			SigAlgorithm: c.SignatureAlgorithm.String(),
			KeyInfo:      keyInfo,
			LeafSHA256:   certDERHexSHA256(c),
			SPKISHA256:   certSPKISHA256(c),
			IsSelfSigned: isSelf,
			SANs:         append([]string{}, c.DNSNames...),
		}
		rep.Chain = append(rep.Chain, item)

		if weakKey {
			rep.Findings = append(rep.Findings, TLSGuardFinding{
				Severity: "critical",
				Code:     "TLS-KEY-001",
				Title:    "Weak Cryptographic Key (" + keyInfo + ")",
				Detail:   fmt.Sprintf("Certificate %q uses an undersized key.", c.Subject.CommonName),
			})
		}
		sigLow := strings.ToLower(c.SignatureAlgorithm.String())
		if strings.Contains(sigLow, "sha1") || strings.Contains(sigLow, "md5") {
			rep.Findings = append(rep.Findings, TLSGuardFinding{
				Severity: "critical",
				Code:     "TLS-SIG-001",
				Title:    "Weak Signature Hash (" + c.SignatureAlgorithm.String() + ")",
				Detail:   "SHA-1 / MD5 certificate signatures are cryptographically broken.",
			})
		}

		// On-path MITM proxy / SSL-inspection appliance heuristic
		issuerBlob := strings.ToLower(c.Issuer.CommonName + " " + issuerOrg + " " + c.Subject.CommonName)
		for _, sig := range knownMITMProxyIssuers {
			if strings.Contains(issuerBlob, sig) {
				rep.MITMSuspected = true
				rep.Findings = append(rep.Findings, TLSGuardFinding{
					Severity: "critical",
					Code:     "TLS-MITM-001",
					Title:    "On-Path TLS Inspection / MITM Proxy Detected!",
					Detail:   fmt.Sprintf("Certificate issuer %q (%s) matches known TLS-intercepting proxy/appliance signature %q. Someone on the network path may be decrypting your Git credentials and manuscript pushes!", c.Issuer.CommonName, issuerOrg, sig),
				})
				break
			}
		}
	}

	leaf := cs.PeerCertificates[0]
	leafHex := rep.Chain[0].LeafSHA256
	leafSPKI := rep.Chain[0].SPKISHA256
	issuerSPKI := ""
	if len(rep.Chain) > 1 {
		issuerSPKI = rep.Chain[1].SPKISHA256
	}

	// Expiry check
	if now.Before(leaf.NotBefore) || now.After(leaf.NotAfter) {
		rep.Findings = append(rep.Findings, TLSGuardFinding{
			Severity: "critical",
			Code:     "TLS-EXP-001",
			Title:    "Certificate Expired or Not Yet Valid",
			Detail:   fmt.Sprintf("Valid %s to %s.", leaf.NotBefore.UTC().Format("2006-01-02"), leaf.NotAfter.UTC().Format("2006-01-02")),
		})
	} else if rep.Chain[0].DaysLeft <= 14 {
		rep.Findings = append(rep.Findings, TLSGuardFinding{
			Severity: "warning",
			Code:     "TLS-EXP-002",
			Title:    fmt.Sprintf("Certificate Expires Soon (%d days left)", rep.Chain[0].DaysLeft),
			Detail:   "Plan for renewal or verify unexpected short-lived replacement.",
		})
	}

	// Hostname SAN + System Root CA verification
	verifyOpts := x509.VerifyOptions{
		DNSName:       host,
		Intermediates: intermediates,
		CurrentTime:   now,
		Roots:         customRoots, // nil -> OS system root store!
	}
	if _, verr := leaf.Verify(verifyOpts); verr != nil {
		rep.SystemTrusted = false
		rep.SystemError = verr.Error()
		rep.Findings = append(rep.Findings, TLSGuardFinding{
			Severity: "critical",
			Code:     "TLS-TRUST-001",
			Title:    "Certificate NOT Trusted by OS Root Store",
			Detail:   verr.Error(),
		})
	} else {
		rep.SystemTrusted = true
		rep.Findings = append(rep.Findings, TLSGuardFinding{
			Severity: "ok",
			Code:     "TLS-TRUST-OK",
			Title:    "Verified Against OS Root Certificate Store & Hostname SAN",
			Detail:   fmt.Sprintf("Issued by %s (%s).", rep.Chain[0].IssuerCN, rep.Chain[0].IssuerOrg),
		})
	}

	// Known Public Forge Expected-CA Sanity Check (catches stealthy corporate/rogue root CAs installed in OS trust store!)
	if expected, ok := expectedForgeCAs[strings.ToLower(host)]; ok && !rep.MITMSuspected {
		allIssuers := strings.ToLower(rep.Chain[0].IssuerCN + " " + rep.Chain[0].IssuerOrg)
		if len(rep.Chain) > 1 {
			allIssuers += " " + strings.ToLower(rep.Chain[len(rep.Chain)-1].IssuerCN+" "+rep.Chain[len(rep.Chain)-1].IssuerOrg)
		}
		matchedCA := false
		for _, fam := range expected {
			if strings.Contains(allIssuers, fam) {
				matchedCA = true
				break
			}
		}
		if !matchedCA {
			rep.MITMSuspected = true
			rep.Findings = append(rep.Findings, TLSGuardFinding{
				Severity: "critical",
				Code:     "TLS-MITM-002",
				Title:    fmt.Sprintf("Unexpected CA Issuing for %s (Possible Local Root MITM!)", host),
				Detail:   fmt.Sprintf("Public forge %s was issued by %q (%s), which is not among its usual public CAs. Even if installed in your OS trust store, a corporate or rogue local root CA may be intercepting traffic!", host, rep.Chain[0].IssuerCN, rep.Chain[0].IssuerOrg),
			})
		}
	}

	// Universal SQLite TOFU / SPKI Certificate Pinning Check!
	if store != nil {
		if pin, ok := store.GetVCSTLSPin(rep.Host); ok {
			rep.PinnedLeaf = pin.LeafSHA256
			rep.PinnedSPKI = pin.SPKISHA256
			switch {
			case pin.SPKISHA256 == leafSPKI || pin.LeafSHA256 == leafHex:
				if !rep.SystemTrusted && pin.AllowSelfSign {
					rep.PinState = "self-signed-pinned"
					rep.Findings = append(rep.Findings, TLSGuardFinding{
						Severity: "ok",
						Code:     "TLS-PIN-SELF",
						Title:    "Pinned Self-Hosted Certificate Matched ✓",
						Detail:   "Matches your explicitly approved self-signed/private-CA SHA-256 fingerprint.",
					})
				} else {
					rep.PinState = "matched"
					rep.Findings = append(rep.Findings, TLSGuardFinding{
						Severity: "ok",
						Code:     "TLS-PIN-OK",
						Title:    "SQLite SPKI Pin Matched ✓",
						Detail:   "Server public key fingerprint matches previously pinned identity for " + rep.Host,
					})
				}
			case pin.IssuerSPKI != "" && issuerSPKI != "" && pin.IssuerSPKI == issuerSPKI && rep.SystemTrusted && !rep.MITMSuspected:
				rep.PinState = "issuer-rotated"
				rep.Findings = append(rep.Findings, TLSGuardFinding{
					Severity: "warning",
					Code:     "TLS-PIN-ROT",
					Title:    "Leaf Certificate Rotated Under Same Issuer CA",
					Detail:   "The server renewed its leaf certificate under the same trusted CA. Click 'Update Pin' to record the new SPKI.",
				})
			default:
				rep.PinState = "pin-mismatch"
				rep.MITMSuspected = true
				rep.Findings = append(rep.Findings, TLSGuardFinding{
					Severity: "critical",
					Code:     "TLS-PIN-MISMATCH",
					Title:    "CERTIFICATE PIN MISMATCH — POSSIBLE ON-PATH ATTACK!",
					Detail:   fmt.Sprintf("Host %s previously presented SPKI %s (issued by %s), but NOW presents %s (issued by %s). Transfer BLOCKED until you verify out-of-band and re-pin!", rep.Host, pin.SPKISHA256, pin.IssuerCN, leafSPKI, rep.Chain[0].IssuerCN),
				})
			}
		} else {
			rep.PinState = "unpinned"
			rep.Findings = append(rep.Findings, TLSGuardFinding{
				Severity: "info",
				Code:     "TLS-PIN-NEW",
				Title:    "Host Not Yet Pinned (TOFU Available)",
				Detail:   "Pin this host's SPKI fingerprint in Studio SQLite so any future unexpected certificate swap is blocked automatically.",
			})
		}
	}

	// Compute final verdict
	hasCritical := false
	hasWarning := false
	for _, f := range rep.Findings {
		// If user explicitly pinned a self-signed cert for a self-hosted server and the pin matched, don't let TLS-TRUST-001 block it!
		if f.Code == "TLS-TRUST-001" && rep.PinState == "self-signed-pinned" {
			continue
		}
		if f.Severity == "critical" {
			hasCritical = true
		} else if f.Severity == "warning" {
			hasWarning = true
		}
	}

	switch {
	case hasCritical || rep.MITMSuspected || rep.PinState == "pin-mismatch":
		rep.Status = "blocked"
		rep.AllowTransfer = false
		if rep.PinState == "pin-mismatch" {
			rep.Summary = fmt.Sprintf("BLOCKED: Certificate pin mismatch on %s — possible on-path MITM!", rep.Host)
		} else if rep.MITMSuspected {
			rep.Summary = fmt.Sprintf("BLOCKED: Suspected on-path TLS interception / MITM on %s!", rep.Host)
		} else {
			rep.Summary = fmt.Sprintf("BLOCKED: TLS certificate scrutiny failed for %s — review findings before pushing/pulling.", rep.Host)
		}
	case hasWarning:
		rep.Status = "warning"
		rep.AllowTransfer = true
		rep.Summary = fmt.Sprintf("Verified with advisory warning on %s (%s · %s).", rep.Host, rep.TLSVersion, rep.Provider)
	default:
		rep.Status = "trusted"
		rep.AllowTransfer = true
		rep.Summary = fmt.Sprintf("TLS Guard Verified ✓ (%s · %s · %s)", rep.Provider, rep.TLSVersion, rep.PinState)
	}
	return rep
}

// PinRemoteTLS saves the currently inspected host's leaf & SPKI SHA-256 into SQLite vcs_tls_pins.
func PinRemoteTLS(store *db.Store, rep *TLSGuardReport, allowSelfSign bool, notes string) (db.VCSTLSPin, error) {
	if store == nil {
		return db.VCSTLSPin{}, fmt.Errorf("database store is nil")
	}
	if rep == nil || len(rep.Chain) == 0 {
		return db.VCSTLSPin{}, fmt.Errorf("no certificate chain available to pin")
	}
	issuerSPKI := ""
	if len(rep.Chain) > 1 {
		issuerSPKI = rep.Chain[1].SPKISHA256
	}
	return store.SaveVCSTLSPin(db.VCSTLSPin{
		Host:          rep.Host,
		VCSKind:       string(rep.VCSKind),
		Provider:      rep.Provider,
		LeafSHA256:    rep.Chain[0].LeafSHA256,
		SPKISHA256:    rep.Chain[0].SPKISHA256,
		IssuerSPKI:    issuerSPKI,
		IssuerCN:      rep.Chain[0].IssuerCN,
		SubjectCN:     rep.Chain[0].SubjectCN,
		NotAfter:      rep.Chain[0].NotAfter,
		AllowSelfSign: allowSelfSign,
		Notes:         strings.TrimSpace(notes),
	})
}

// CheckBeforeTransfer runs TLS Guard against a repo's remote URL before allowing Pull/Push.
// On a clean first-time trusted connection, it automatically records a TOFU pin so future swaps are caught!
func CheckBeforeTransfer(store *db.Store, repoDir string) (*TLSGuardReport, error) {
	rem, err := runGit(repoDir, "remote", "get-url", "origin")
	if err != nil || strings.TrimSpace(rem) == "" {
		return nil, nil // no remote configured yet
	}
	rep := InspectRemoteTLS(store, repoDir, strings.TrimSpace(rem), VCSGit)
	if !rep.AllowTransfer {
		return rep, fmt.Errorf("TLS Guard blocked transfer to %s: %s", rep.Host, rep.Summary)
	}
	// Auto-TOFU pin on first clean, OS-trusted, non-MITM HTTPS connection!
	if store != nil && rep.Scheme == "https" && rep.PinState == "unpinned" && rep.SystemTrusted && !rep.MITMSuspected && len(rep.Chain) > 0 {
		_, _ = PinRemoteTLS(store, rep, false, "Auto-pinned (TOFU) on clean verified connection")
	}
	return rep, nil
}
