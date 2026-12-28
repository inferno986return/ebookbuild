package onix

import (
	"archive/zip"
	"bytes"
	"strings"
	"testing"
)

func TestONIXMultiFormatSpreadsheetExports(t *testing.T) {
	prods := []ONIXProduct{
		{
			RecordReference:  "motley.ea.9780306406157",
			ISBN13:           "9780306406157",
			Title:            "Lilio — Bilingual Edition",
			ProductForm:      "EA",
			EpubProtection:   "00",
			Language:         "epo",
			Contributors:     []Contributor{{Role: "A01", PersonName: "Edith Alleyne Sinnotte"}, {Role: "B06", PersonName: "Hal Motley"}},
			Publisher:        "Motley Press",
			PublishingStatus: "04",
			PubDate:          "20261228",
			Prices:           []PriceEntry{{PriceType: "01", Amount: 9.99, Currency: "GBP", Territory: "GB"}},
		},
	}

	// 1. XLSX (valid ZIP with 3 sheets)
	xlsxBytes, err := ExportXLSX(prods)
	if err != nil {
		t.Fatalf("ExportXLSX: %v", err)
	}
	zr, err := zip.NewReader(bytes.NewReader(xlsxBytes), int64(len(xlsxBytes)))
	if err != nil {
		t.Fatalf("open xlsx zip: %v", err)
	}
	foundSheet1 := false
	for _, f := range zr.File {
		if f.Name == "xl/worksheets/sheet1.xml" {
			foundSheet1 = true
		}
	}
	if !foundSheet1 {
		t.Fatalf("expected xl/worksheets/sheet1.xml inside XLSX")
	}

	// 2. XLS (SpreadsheetML)
	xlsBytes, err := ExportXLS(prods)
	if err != nil || !strings.Contains(string(xlsBytes), "Edith Alleyne Sinnotte") {
		t.Fatalf("ExportXLS failed: %v", err)
	}

	// 3. ODS (valid ZIP with uncompressed mimetype first)
	odsBytes, err := ExportODS(prods)
	if err != nil {
		t.Fatalf("ExportODS: %v", err)
	}
	ozr, err := zip.NewReader(bytes.NewReader(odsBytes), int64(len(odsBytes)))
	if err != nil || len(ozr.File) < 3 || ozr.File[0].Name != "mimetype" || ozr.File[0].Method != zip.Store {
		t.Fatalf("invalid ODS structure: err=%v files=%d", err, len(ozr.File))
	}

	// 4. CSV & TSV
	csvBytes, err := ExportCSV(prods)
	if err != nil || !strings.Contains(string(csvBytes), "9780306406157") {
		t.Fatalf("ExportCSV failed: %v", err)
	}
	tsvBytes, err := ExportTSV(prods)
	if err != nil || !strings.Contains(string(tsvBytes), "Lilio") {
		t.Fatalf("ExportTSV failed: %v", err)
	}
}
