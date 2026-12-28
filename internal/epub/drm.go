package epub

import (
	"archive/zip"
	"encoding/json"
	"fmt"
	"html"
	"net/url"
	"path"
	"path/filepath"
	"regexp"
	"strings"
)

// DRMInfo summarizes DRM / content-encryption status detected from an EPUB's META-INF metadata.
// Standard EPUB font obfuscation (IDPF / Adobe font mangling) is explicitly excluded.
type DRMInfo struct {
	HasDRM         bool            `json:"hasDrm"`
	Scheme         string          `json:"scheme"`         // "Adobe ADEPT DRM", "Readium LCP DRM", "Apple FairPlay DRM", "Barnes & Noble DRM", "Kobo DRM", "Encrypted EPUB DRM"
	Code           string          `json:"code"`           // "DRM-ADOBE", "DRM-LCP", "DRM-FAIRPLAY", "DRM-BN", "DRM-KOBO", "DRM-001"
	Provider       string          `json:"provider"`       // optional LCP provider / rights issuer
	ExpiresAt      string          `json:"expiresAt"`      // optional LCP loan expiry
	EncryptedCount int             `json:"encryptedCount"` // count of encrypted non-font content entries
	EncryptedURIs  map[string]bool `json:"-"`              // lowercased normalized archive paths of encrypted content entries
	Message        string          `json:"message"`
	Recommendation string          `json:"recommendation"`
}

var reCipherRefURI = regexp.MustCompile(`(?i)\bURI\s*=\s*(?:"([^"]+)"|'([^']+)')`)

type lcpLicenseDoc struct {
	Provider string `json:"provider"`
	Rights   struct {
		End string `json:"end"`
	} `json:"rights"`
}

// DetectDRMFromZip inspects META-INF/encryption.xml, META-INF/rights.xml, META-INF/license.lcpl,
// and META-INF/sinf.xml inside a zip archive without attempting to decrypt any content.
func DetectDRMFromZip(files map[string]*zip.File) DRMInfo {
	metaBytes := make(map[string][]byte, 4)
	for _, rel := range []string{
		"META-INF/encryption.xml",
		"META-INF/rights.xml",
		"META-INF/license.lcpl",
		"META-INF/sinf.xml",
	} {
		if zf, ok := lookupZipEntryCI(files, rel); ok {
			if raw, err := readZipEntry(zf); err == nil {
				metaBytes[strings.ToLower(rel)] = raw
			}
		}
	}
	return analyzeDRMMetaBytes(metaBytes)
}

// DetectDRMFromBytes inspects in-memory EPUB archive files (used by ReaderBook).
func DetectDRMFromBytes(files map[string][]byte) DRMInfo {
	metaBytes := make(map[string][]byte, 4)
	for k, v := range files {
		low := strings.ToLower(path.Clean(strings.TrimPrefix(filepath.ToSlash(k), "/")))
		if low == "meta-inf/encryption.xml" || low == "meta-inf/rights.xml" || low == "meta-inf/license.lcpl" || low == "meta-inf/sinf.xml" {
			metaBytes[low] = v
		}
	}
	return analyzeDRMMetaBytes(metaBytes)
}

func analyzeDRMMetaBytes(meta map[string][]byte) DRMInfo {
	info := DRMInfo{
		EncryptedURIs: make(map[string]bool),
	}

	encRaw := meta["meta-inf/encryption.xml"]
	rightsRaw := meta["meta-inf/rights.xml"]
	lcplRaw := meta["meta-inf/license.lcpl"]
	sinfRaw := meta["meta-inf/sinf.xml"]

	encStr := string(encRaw)
	encLow := strings.ToLower(encStr)
	rightsLow := strings.ToLower(string(rightsRaw))

	// Parse every <EncryptedData> block (including namespaced <enc:EncryptedData>)
	if encStr != "" {
		blocks := reEncDataOpenTag.Split(encStr, -1)
		for _, blk := range blocks[1:] {
			blkLow := strings.ToLower(blk)
			// Skip standard EPUB font obfuscation (NOT content DRM!)
			if strings.Contains(blkLow, "idpf.org/2008/embedding") || strings.Contains(blkLow, "ns.adobe.com/pdf/enc#rc") {
				continue
			}
			m := reCipherRefURI.FindStringSubmatch(blk)
			if m == nil {
				continue
			}
			uri := m[1]
			if uri == "" {
				uri = m[2]
			}
			uri = strings.TrimSpace(uri)
			if decoded, err := url.PathUnescape(uri); err == nil && decoded != "" {
				uri = decoded
			}
			cleanURI := strings.ToLower(path.Clean(strings.TrimPrefix(filepath.ToSlash(uri), "/")))
			ext := path.Ext(cleanURI)
			// Also skip font-only entries even if algorithm URI is non-standard
			if ext == ".otf" || ext == ".ttf" || ext == ".woff" || ext == ".woff2" {
				continue
			}
			if cleanURI != "" && cleanURI != "." {
				if !info.EncryptedURIs[cleanURI] {
					info.EncryptedURIs[cleanURI] = true
					info.EncryptedCount++
				}
			}
		}
	}

	// Identify DRM Scheme
	switch {
	case len(lcplRaw) > 0 || strings.Contains(encLow, "readium.org/2014/01/lcp") || strings.Contains(encLow, "license.lcpl"):
		info.HasDRM = true
		info.Scheme = "Readium LCP DRM"
		info.Code = "DRM-LCP"
		if len(lcplRaw) > 0 {
			var doc lcpLicenseDoc
			if json.Unmarshal(lcplRaw, &doc) == nil {
				info.Provider = strings.TrimSpace(doc.Provider)
				info.ExpiresAt = strings.TrimSpace(doc.Rights.End)
			}
		}
		info.Recommendation = "Open this title in a Readium LCP-capable reader (such as Thorium Reader) or import a DRM-free edition."

	case len(sinfRaw) > 0 || strings.Contains(encLow, "fairplay"):
		info.HasDRM = true
		info.Scheme = "Apple FairPlay DRM"
		info.Code = "DRM-FAIRPLAY"
		info.Recommendation = "Open this title in Apple Books or import a DRM-free edition."

	case strings.Contains(rightsLow, "ns.adobe.com/adept") || strings.Contains(encLow, "ns.adobe.com/adept") || (len(rightsRaw) > 0 && info.EncryptedCount > 0):
		info.HasDRM = true
		switch {
		case strings.Contains(rightsLow, "kobo"):
			info.Scheme = "Kobo DRM"
			info.Code = "DRM-KOBO"
			info.Recommendation = "Open this title in Kobo Desktop / Kobo e-reader or import a DRM-free edition."
		case strings.Contains(rightsLow, "barnesandnoble") || strings.Contains(rightsLow, "nook"):
			info.Scheme = "Barnes & Noble DRM"
			info.Code = "DRM-BN"
			info.Recommendation = "Open this title in the Nook reader or import a DRM-free edition."
		default:
			info.Scheme = "Adobe ADEPT DRM"
			info.Code = "DRM-ADOBE"
			info.Recommendation = "Open this title in Adobe Digital Editions, or scan your DRM-free Calibre Library folder instead of My Digital Editions."
		}

	case info.EncryptedCount > 0:
		info.HasDRM = true
		info.Scheme = "Encrypted EPUB DRM"
		info.Code = "DRM-001"
		info.Recommendation = "This archive contains encrypted content resources; open it in its licensed reading app or import a DRM-free copy."
	}

	if info.HasDRM {
		extra := ""
		if info.Provider != "" {
			extra += " · Provider: " + info.Provider
		}
		if info.ExpiresAt != "" {
			extra += " · Expires: " + info.ExpiresAt
		}
		if info.EncryptedCount > 0 {
			info.Message = fmt.Sprintf("Protected with %s (%d encrypted content file(s)%s). %s", info.Scheme, info.EncryptedCount, extra, info.Recommendation)
		} else {
			info.Message = fmt.Sprintf("Protected with %s%s. %s", info.Scheme, extra, info.Recommendation)
		}
	}

	return info
}

// IsEncrypted reports whether archivePath is listed as encrypted content in META-INF/encryption.xml.
func (d DRMInfo) IsEncrypted(archivePath string) bool {
	if len(d.EncryptedURIs) == 0 {
		return false
	}
	clean := strings.ToLower(path.Clean(strings.TrimPrefix(filepath.ToSlash(archivePath), "/")))
	return d.EncryptedURIs[clean]
}

// BuildDRMNoticeXHTML renders a dignified, readable fallback chapter inside Studio's EPUB Reader
// when opening a DRM-protected EPUB (Adobe ADEPT, Readium LCP, Apple FairPlay, etc.).
func BuildDRMNoticeXHTML(title, author string, info DRMInfo) []byte {
	t := html.EscapeString(strings.TrimSpace(title))
	if t == "" {
		t = "DRM-Protected EPUB"
	}
	a := html.EscapeString(strings.TrimSpace(author))
	scheme := html.EscapeString(info.Scheme)
	rec := html.EscapeString(info.Recommendation)
	metaLines := ""
	if info.EncryptedCount > 0 {
		metaLines += fmt.Sprintf("<li><strong>Encrypted Resources:</strong> %d file(s) declared in <code>META-INF/encryption.xml</code></li>", info.EncryptedCount)
	}
	if info.Provider != "" {
		metaLines += fmt.Sprintf("<li><strong>License Provider:</strong> %s</li>", html.EscapeString(info.Provider))
	}
	if info.ExpiresAt != "" {
		metaLines += fmt.Sprintf("<li><strong>License Expiry:</strong> %s</li>", html.EscapeString(info.ExpiresAt))
	}
	authorHTML := ""
	if a != "" {
		authorHTML = fmt.Sprintf("<p style=\"margin:0 0 18px;opacity:0.75;font-style:italic\">%s</p>", a)
	}

	doc := fmt.Sprintf(`<?xml version="1.0" encoding="utf-8"?>
<html xmlns="http://www.w3.org/1999/xhtml" xml:lang="en">
<head>
  <meta charset="utf-8"/>
  <title>%s — %s</title>
  <style>
    body { font-family: "Literata", Georgia, serif; max-width: 36em; margin: 2.2em auto; padding: 0 1.4em; line-height: 1.6; }
    .drm-card { border: 1px solid rgba(217,119,6,0.45); border-left: 5px solid #d97706; border-radius: 8px; padding: 1.4em 1.6em; background: rgba(217,119,6,0.06); }
    .drm-badge { display: inline-block; padding: 3px 10px; border-radius: 999px; background: rgba(217,119,6,0.18); color: #b45309; font-family: system-ui, sans-serif; font-size: 0.8em; font-weight: 700; letter-spacing: 0.03em; margin-bottom: 10px; }
    h1 { font-size: 1.55em; margin: 0 0 6px; line-height: 1.25; }
    ul { margin: 12px 0; padding-left: 1.25em; }
    li { margin: 5px 0; }
    code { font-family: Consolas, monospace; font-size: 0.88em; }
  </style>
</head>
<body>
  <div class="drm-card">
    <div class="drm-badge">🔒 %s</div>
    <h1>%s</h1>
    %s
    <p>This EPUB archive is protected by <strong>%s</strong>. Ebookbuild Studio respects content protection and does not bypass DRM, so encrypted chapters cannot be displayed directly here.</p>
    <ul>
      %s
      <li><strong>Metadata &amp; Cataloging:</strong> Title, author, publisher, Dewey Decimal, checksums, and Adobe thumbnail covers remain fully cataloged in your Studio Library.</li>
    </ul>
    <p><strong>How to read this book:</strong> %s</p>
  </div>
</body>
</html>`, t, scheme, scheme, t, authorHTML, scheme, metaLines, rec)
	return []byte(doc)
}
