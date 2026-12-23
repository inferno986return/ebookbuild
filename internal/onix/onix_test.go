package onix

import (
	"encoding/xml"
	"strings"
	"testing"

	"github.com/inferno986return/ebookbuild/internal/epub"
)

func TestGenerateONIX30ValidXML(t *testing.T) {
	meta := &epub.Metadata{
		Title:     "The Mark of St. Crispin",
		Creator1:  "Hal Motley",
		Publisher: "Motley Press",
		ISBN:      "978-0-306-40615-7",
		Language:  "en-GB",
		Print:     &epub.PrintSpec{FormFactor: "paperback", TrimWidthIn: 5.0, TrimHeightIn: 8.0},
	}
	res := Generate30(meta, ONIXOptions{
		ProductForm:  "BC",
		BISACCode:    "FIC009000",
		THEMACode:    "FM",
		PriceAmount:  12.99,
		CurrencyCode: "GBP",
		Territories:  "WORLD",
		Blurb:        "A handcrafted paperback from Motley Press.",
	})
	if len(res.Warnings) != 0 || len(res.Errors) != 0 {
		t.Fatalf("expected 0 ONIX warnings/errors, got warns=%v errs=%v", res.Warnings, res.Errors)
	}
	if !strings.Contains(res.XML, "<IDValue>9780306406157</IDValue>") || !strings.Contains(res.XML, "<ProductForm>BC</ProductForm>") {
		t.Fatalf("missing expected ONIX fields in XML:\n%s", res.XML)
	}
	var parsed any
	if err := xml.Unmarshal([]byte(res.XML), &parsed); err != nil {
		t.Fatalf("ONIX XML failed well-formedness check: %v", err)
	}

	// Verify round-trip ParseBytes (ONIXEdit import)
	imp, err := ParseBytes([]byte(res.XML))
	if err != nil {
		t.Fatalf("ParseBytes failed: %v", err)
	}
	if len(imp.Products) != 1 || imp.Products[0].ISBN13 != "9780306406157" || imp.Products[0].Title != "The Mark of St. Crispin" {
		t.Fatalf("unexpected imported ONIX product: %+v", imp.Products)
	}
	if !IsValidISBN13("978-0-306-40615-7") || IsValidISBN13("978-0-306-40615-0") {
		t.Fatalf("ISBN-13 check digit validation failed")
	}
}
