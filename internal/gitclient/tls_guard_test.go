package gitclient

import (
	"crypto/ecdsa"
	"crypto/elliptic"
	"crypto/rand"
	"crypto/tls"
	"crypto/x509"
	"crypto/x509/pkix"
	"math/big"
	"net"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"testing"
	"time"

	"github.com/inferno986return/ebookbuild/internal/db"
)

func makeTestCert(t *testing.T, cn, org string) (tls.Certificate, *x509.Certificate) {
	t.Helper()
	priv, err := ecdsa.GenerateKey(elliptic.P256(), rand.Reader)
	if err != nil {
		t.Fatalf("gen key: %v", err)
	}
	tmpl := &x509.Certificate{
		SerialNumber: big.NewInt(1),
		Subject:      pkix.Name{CommonName: cn, Organization: []string{org}},
		NotBefore:    time.Now().Add(-time.Hour),
		NotAfter:     time.Now().Add(365 * 24 * time.Hour),
		KeyUsage:     x509.KeyUsageDigitalSignature | x509.KeyUsageCertSign,
		ExtKeyUsage:  []x509.ExtKeyUsage{x509.ExtKeyUsageServerAuth},
		DNSNames:     []string{"localhost"},
		IPAddresses:  []net.IP{net.ParseIP("127.0.0.1")},
		IsCA:         true,
		BasicConstraintsValid: true,
	}
	der, err := x509.CreateCertificate(rand.Reader, tmpl, tmpl, &priv.PublicKey, priv)
	if err != nil {
		t.Fatalf("create cert: %v", err)
	}
	parsed, err := x509.ParseCertificate(der)
	if err != nil {
		t.Fatalf("parse cert: %v", err)
	}
	return tls.Certificate{Certificate: [][]byte{der}, PrivateKey: priv}, parsed
}

func TestTLSGuardScrutinyPinningAndMITMDetection(t *testing.T) {
	dir := t.TempDir()
	store, err := db.Open(filepath.Join(dir, "studio.db"))
	if err != nil {
		t.Fatalf("open db: %v", err)
	}
	defer store.Close()

	// 1. Provider classification across GitHub, GitLab, Codeberg, Forgejo, Self-Hosted, SVN, Fossil
	if got := ClassifyVCSProvider("https://codeberg.org/user/book.git", VCSGit); got != "Codeberg" {
		t.Fatalf("expected Codeberg, got %s", got)
	}
	if got := ClassifyVCSProvider("https://git.myhomelab.local/novel.git", VCSGit); got != "Self-Hosted Git Server" {
		t.Fatalf("expected Self-Hosted Git Server, got %s", got)
	}
	if got := ClassifyVCSProvider("https://svn.example.org/repos/books", VCSSVN); got != "Subversion (SVN)" {
		t.Fatalf("expected Subversion (SVN), got %s", got)
	}
	if got := ClassifyVCSProvider("https://fossil.example.org/manuscript", VCSFossil); got != "Fossil SCM" {
		t.Fatalf("expected Fossil SCM, got %s", got)
	}

	// 2. Plaintext http:// & git:// must be BLOCKED immediately
	plain := InspectRemoteTLS(store, "", "http://git.example.com/repo.git", VCSGit)
	if plain.Status != "blocked" || plain.AllowTransfer {
		t.Fatalf("expected plaintext http:// blocked, got %+v", plain)
	}
	gitProto := InspectRemoteTLS(store, "", "git://git.example.com/repo.git", VCSGit)
	if gitProto.Status != "blocked" || gitProto.AllowTransfer {
		t.Fatalf("expected plaintext git:// blocked, got %+v", gitProto)
	}

	// 3. SSH remote passes cleanly as ssh-bypass
	sshRep := InspectRemoteTLS(store, "", "git@codeberg.org:motley/book.git", VCSGit)
	if sshRep.Status != "ssh-bypass" || !sshRep.AllowTransfer {
		t.Fatalf("expected ssh-bypass, got %+v", sshRep)
	}

	// 4. Local self-hosted HTTPS server -> initially blocked (untrusted self-signed),
	// then explicitly pinned -> TRUSTED, then cert swapped -> HARD BLOCK pin-mismatch!
	cert1, _ := makeTestCert(t, "localhost", "My Self-Hosted Forgejo")
	srv := httptest.NewUnstartedServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {}))
	srv.TLS = &tls.Config{Certificates: []tls.Certificate{cert1}}
	srv.StartTLS()
	defer srv.Close()

	rep1 := InspectRemoteTLS(store, "", srv.URL+"/motley/book.git", VCSGit)
	if rep1.Status != "blocked" || rep1.SystemTrusted {
		t.Fatalf("expected unpinned self-signed cert blocked, got status=%s trusted=%v", rep1.Status, rep1.SystemTrusted)
	}
	if len(rep1.Chain) == 0 || rep1.Chain[0].SPKISHA256 == "" {
		t.Fatalf("expected SPKI SHA-256 in cert chain")
	}

	// Explicitly approve & pin this self-hosted Git server
	if _, err := PinRemoteTLS(store, rep1, true, "Approved homelab Forgejo"); err != nil {
		t.Fatalf("pin self-hosted: %v", err)
	}
	rep2 := InspectRemoteTLS(store, "", srv.URL+"/motley/book.git", VCSGit)
	if rep2.Status != "trusted" || !rep2.AllowTransfer || rep2.PinState != "self-signed-pinned" {
		t.Fatalf("expected pinned self-hosted cert trusted, got status=%s allow=%v pin=%s", rep2.Status, rep2.AllowTransfer, rep2.PinState)
	}

	// Swap server cert to simulate an on-path MITM / rogue server!
	certMITM, _ := makeTestCert(t, "localhost", "Zscaler Corporate MITM Proxy")
	srv.TLS.Certificates = []tls.Certificate{certMITM}
	// Dial fresh to ensure new cert is served
	conn, err := tls.Dial("tcp", srv.Listener.Addr().String(), &tls.Config{InsecureSkipVerify: true})
	if err != nil {
		t.Fatalf("dial swapped tls: %v", err)
	}
	cs := conn.ConnectionState()
	_ = conn.Close()

	repMITM := &TLSGuardReport{
		RemoteURL: srv.URL,
		Host:      srv.Listener.Addr().String(),
		VCSKind:   VCSGit,
		Provider:  "Self-Hosted Git Server",
		Scheme:    "https",
		TLSVersion: tlsVersionName(cs.Version),
		CipherSuite: tls.CipherSuiteName(cs.CipherSuite),
	}
	repMITM = EvaluateTLSConnectionState(store, repMITM, "127.0.0.1", cs, nil)
	if repMITM.Status != "blocked" || repMITM.AllowTransfer || !repMITM.MITMSuspected || repMITM.PinState != "pin-mismatch" {
		t.Fatalf("expected MITM cert swap blocked with pin-mismatch + MITMSuspected, got status=%s allow=%v mitm=%v pin=%s",
			repMITM.Status, repMITM.AllowTransfer, repMITM.MITMSuspected, repMITM.PinState)
	}

	// 5. DetectVCSEnvironment recognises SVN & Fossil checkout markers for long-term support
	svnDir := filepath.Join(dir, "svnbook")
	_ = os.MkdirAll(filepath.Join(svnDir, ".svn"), 0o755)
	if env := DetectVCSEnvironment(svnDir); env.Detected != VCSSVN {
		t.Fatalf("expected VCSSVN detection, got %+v", env)
	}
	fossilDir := filepath.Join(dir, "fossilbook")
	_ = os.MkdirAll(fossilDir, 0o755)
	_ = os.WriteFile(filepath.Join(fossilDir, "_FOSSIL_"), []byte("sqlite"), 0o644)
	if env := DetectVCSEnvironment(fossilDir); env.Detected != VCSFossil {
		t.Fatalf("expected VCSFossil detection, got %+v", env)
	}
}
