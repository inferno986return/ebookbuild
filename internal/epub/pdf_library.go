package epub

import (
	"bytes"
	"crypto/md5"
	"crypto/sha256"
	"crypto/sha512"
	"encoding/hex"
	"encoding/xml"
	"fmt"
	"io/fs"
	"os"
	"path/filepath"
	"regexp"
	"strconv"
	"strings"
	"time"
	"unicode/utf16"

	"github.com/inferno986return/ebookbuild/internal/db"
)

var (
	rePDFHeader    = regexp.MustCompile(`%PDF-(\d+\.\d+)`)
	rePDFPagesRoot = regexp.MustCompile(`/Type\s*/Pages\b[^>]*?/Count\s+(\d+)`)
	rePDFPageObj   = regexp.MustCompile(`/Type\s*/Page\b[^s]`)
)

// ExtractLibraryPDF inspects a .pdf file on disk in pure Go and returns a populated LibraryBook
// (MediaType="pdf") with PDF version, page count, Info/XMP metadata, modified date, and ARC checksums.
func ExtractLibraryPDF(pdfPath, shelf string) (db.LibraryBook, error) {
	absPath, err := filepath.Abs(pdfPath)
	if err != nil {
		return db.LibraryBook{}, err
	}
	stat, err := os.Stat(absPath)
	if err != nil {
		return db.LibraryBook{}, err
	}
	rawBytes, err := os.ReadFile(absPath)
	if err != nil {
		return db.LibraryBook{}, err
	}
	if len(rawBytes) < 5 || !bytes.Contains(rawBytes[:minInt(len(rawBytes), 1024)], []byte("%PDF-")) {
		return db.LibraryBook{}, fmt.Errorf("file is not a valid PDF document")
	}

	md5Sum := md5.Sum(rawBytes)
	sha256Sum := sha256.Sum256(rawBytes)
	sha512Sum := sha512.Sum512(rawBytes)

	if shelf == "" || shelf == "All Books" {
		shelf = "Reference"
	}

	pdfVer := "PDF"
	if m := rePDFHeader.FindSubmatch(rawBytes[:minInt(len(rawBytes), 1024)]); len(m) >= 2 {
		pdfVer = "PDF " + string(m[1])
	}

	book := db.LibraryBook{
		MediaType:   "pdf",
		FilePath:    absPath,
		FileName:    filepath.Base(absPath),
		Title:       strings.TrimSuffix(filepath.Base(absPath), filepath.Ext(absPath)),
		Shelf:       shelf,
		FileSize:    stat.Size(),
		EpubVersion: pdfVer,
		CompiledAt:  stat.ModTime().UTC().Format(time.RFC3339),
		MD5:         hex.EncodeToString(md5Sum[:]),
		SHA256:      hex.EncodeToString(sha256Sum[:]),
		SHA512:      hex.EncodeToString(sha512Sum[:]),
	}

	// Estimate page count from root /Pages /Count or individual /Type /Page objects
	maxCount := 0
	for _, m := range rePDFPagesRoot.FindAllSubmatch(rawBytes, -1) {
		if n, err := strconv.Atoi(string(m[1])); err == nil && n > maxCount {
			maxCount = n
		}
	}
	if maxCount > 0 {
		book.PageCount = maxCount
	} else {
		book.PageCount = len(rePDFPageObj.FindAllIndex(rawBytes, -1))
	}

	// Parse PDF /Info dictionary entries
	if title := extractPDFInfoField(rawBytes, "Title"); title != "" {
		book.Title = title
	}
	if author := extractPDFInfoField(rawBytes, "Author"); author != "" {
		book.Author = author
	}
	if subj := extractPDFInfoField(rawBytes, "Subject"); subj != "" {
		book.Subject = subj
	}
	if kw := extractPDFInfoField(rawBytes, "Keywords"); kw != "" {
		if book.Subject == "" {
			book.Subject = kw
		} else if !strings.Contains(strings.ToLower(book.Subject), strings.ToLower(kw)) {
			book.Subject = book.Subject + ", " + kw
		}
	}
	if prod := extractPDFInfoField(rawBytes, "Producer"); prod != "" {
		book.Publisher = prod
	} else if creator := extractPDFInfoField(rawBytes, "Creator"); creator != "" {
		book.Publisher = creator
	}
	if modDate := extractPDFInfoField(rawBytes, "ModDate"); modDate != "" {
		if parsed := parsePDFDate(modDate); parsed != "" {
			book.CompiledAt = parsed
		}
	} else if createDate := extractPDFInfoField(rawBytes, "CreationDate"); createDate != "" {
		if parsed := parsePDFDate(createDate); parsed != "" {
			book.CompiledAt = parsed
		}
	}

	// Enrich from embedded XMP packet if present (frequently carries language, description, publisher, subject)
	applyPDFXMPMetadata(rawBytes, &book)

	return book, nil
}

// ScanFolderForPDFs recursively finds all .pdf files under dir.
func ScanFolderForPDFs(dir string) ([]string, error) {
	out := make([]string, 0)
	err := filepath.WalkDir(dir, func(p string, d fs.DirEntry, err error) error {
		if err != nil {
			return nil
		}
		if d.IsDir() {
			name := d.Name()
			if strings.HasPrefix(name, ".") || name == "node_modules" {
				return filepath.SkipDir
			}
			return nil
		}
		if strings.EqualFold(filepath.Ext(p), ".pdf") {
			out = append(out, p)
		}
		return nil
	})
	return out, err
}

func minInt(a, b int) int {
	if a < b {
		return a
	}
	return b
}

func extractPDFInfoField(raw []byte, key string) string {
	needle := []byte("/" + key)
	idx := 0
	for {
		pos := bytes.Index(raw[idx:], needle)
		if pos < 0 {
			return ""
		}
		pos += idx
		after := pos + len(needle)
		idx = after
		if after >= len(raw) {
			return ""
		}
		// Ensure exact key boundary (next byte must be whitespace, '(' or '<')
		c := raw[after]
		if c != ' ' && c != '\t' && c != '\r' && c != '\n' && c != '(' && c != '<' {
			continue
		}
		for after < len(raw) && (raw[after] == ' ' || raw[after] == '\t' || raw[after] == '\r' || raw[after] == '\n') {
			after++
		}
		if after >= len(raw) {
			return ""
		}
		if raw[after] == '(' {
			if val, ok := readPDFLiteralString(raw[after:]); ok && val != "" {
				return val
			}
		} else if raw[after] == '<' && (after+1 >= len(raw) || raw[after+1] != '<') {
			if val, ok := readPDFHexString(raw[after:]); ok && val != "" {
				return val
			}
		}
	}
}

func readPDFLiteralString(b []byte) (string, bool) {
	if len(b) == 0 || b[0] != '(' {
		return "", false
	}
	var out []byte
	depth := 0
	limit := minInt(len(b), 4096)
	for i := 0; i < limit; i++ {
		c := b[i]
		if i == 0 {
			depth = 1
			continue
		}
		if c == '\\' && i+1 < limit {
			i++
			switch b[i] {
			case 'n':
				out = append(out, '\n')
			case 'r':
				out = append(out, '\r')
			case 't':
				out = append(out, '\t')
			case '(', ')', '\\':
				out = append(out, b[i])
			default:
				if b[i] >= '0' && b[i] <= '7' {
					oct := int(b[i] - '0')
					for k := 0; k < 2 && i+1 < limit && b[i+1] >= '0' && b[i+1] <= '7'; k++ {
						i++
						oct = oct*8 + int(b[i]-'0')
					}
					out = append(out, byte(oct))
				} else {
					out = append(out, b[i])
				}
			}
			continue
		}
		if c == '(' {
			depth++
			out = append(out, c)
		} else if c == ')' {
			depth--
			if depth == 0 {
				return strings.TrimSpace(decodePDFBytes(out)), true
			}
			out = append(out, c)
		} else {
			out = append(out, c)
		}
	}
	return "", false
}

func readPDFHexString(b []byte) (string, bool) {
	if len(b) < 2 || b[0] != '<' {
		return "", false
	}
	end := bytes.IndexByte(b[1:minInt(len(b), 8192)], '>')
	if end < 0 {
		return "", false
	}
	hexClean := make([]byte, 0, end)
	for _, ch := range b[1 : 1+end] {
		if (ch >= '0' && ch <= '9') || (ch >= 'a' && ch <= 'f') || (ch >= 'A' && ch <= 'F') {
			hexClean = append(hexClean, ch)
		}
	}
	if len(hexClean)%2 == 1 {
		hexClean = append(hexClean, '0')
	}
	decoded, err := hex.DecodeString(string(hexClean))
	if err != nil {
		return "", false
	}
	return strings.TrimSpace(decodePDFBytes(decoded)), true
}

func decodePDFBytes(b []byte) string {
	// UTF-16BE BOM
	if len(b) >= 2 && b[0] == 0xFE && b[1] == 0xFF {
		u16 := make([]uint16, 0, (len(b)-2)/2)
		for i := 2; i+1 < len(b); i += 2 {
			u16 = append(u16, uint16(b[i])<<8|uint16(b[i+1]))
		}
		return string(utf16.Decode(u16))
	}
	// UTF-16LE BOM
	if len(b) >= 2 && b[0] == 0xFF && b[1] == 0xFE {
		u16 := make([]uint16, 0, (len(b)-2)/2)
		for i := 2; i+1 < len(b); i += 2 {
			u16 = append(u16, uint16(b[i])|uint16(b[i+1])<<8)
		}
		return string(utf16.Decode(u16))
	}
	return string(b)
}

func parsePDFDate(raw string) string {
	s := strings.TrimSpace(raw)
	s = strings.TrimPrefix(s, "D:")
	if len(s) < 8 {
		return ""
	}
	digits := make([]byte, 0, 14)
	for i := 0; i < len(s) && len(digits) < 14; i++ {
		if s[i] >= '0' && s[i] <= '9' {
			digits = append(digits, s[i])
		} else {
			break
		}
	}
	for len(digits) < 14 {
		digits = append(digits, '0')
	}
	t, err := time.Parse("20060102150405", string(digits))
	if err != nil {
		return ""
	}
	return t.UTC().Format(time.RFC3339)
}

func applyPDFXMPMetadata(raw []byte, book *db.LibraryBook) {
	start := bytes.Index(raw, []byte("<x:xmpmeta"))
	if start < 0 {
		start = bytes.Index(raw, []byte("<rdf:RDF"))
	}
	if start < 0 {
		return
	}
	end := bytes.Index(raw[start:], []byte("</x:xmpmeta>"))
	if end >= 0 {
		end += start + len("</x:xmpmeta>")
	} else {
		end = bytes.Index(raw[start:], []byte("</rdf:RDF>"))
		if end < 0 {
			return
		}
		end += start + len("</rdf:RDF>")
	}
	xmp := raw[start:end]

	dec := xml.NewDecoder(bytes.NewReader(xmp))
	dec.Strict = false
	var stack []string
	var subjects []string
	for {
		tok, err := dec.Token()
		if err != nil {
			break
		}
		switch t := tok.(type) {
		case xml.StartElement:
			stack = append(stack, strings.ToLower(t.Name.Local))
		case xml.EndElement:
			if len(stack) > 0 {
				stack = stack[:len(stack)-1]
			}
		case xml.CharData:
			val := strings.TrimSpace(string(t))
			if val == "" || len(stack) == 0 {
				continue
			}
			// Check nearest semantic dc:* ancestor
			for i := len(stack) - 1; i >= 0; i-- {
				switch stack[i] {
				case "title":
					if book.Title == "" || book.Title == strings.TrimSuffix(book.FileName, filepath.Ext(book.FileName)) {
						book.Title = val
					}
					goto nextTok
				case "creator":
					if book.Author == "" {
						book.Author = val
					}
					goto nextTok
				case "publisher":
					if book.Publisher == "" {
						book.Publisher = val
					}
					goto nextTok
				case "description":
					if book.Description == "" {
						book.Description = decodeOPFDescription(val)
					}
					goto nextTok
				case "language":
					if book.Language == "" {
						book.Language = val
					}
					goto nextTok
				case "subject":
					subjects = append(subjects, val)
					goto nextTok
				}
			}
		}
	nextTok:
	}
	if len(subjects) > 0 {
		joined := joinUniqueSubjects(subjects)
		if book.Subject == "" {
			book.Subject = joined
		}
	}
}
