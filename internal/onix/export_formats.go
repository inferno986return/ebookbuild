package onix

import (
	"archive/zip"
	"bytes"
	"encoding/csv"
	"fmt"
	"strconv"
	"strings"
)

// SheetTable represents a single logical sheet for multi-sheet ONIX spreadsheet exports.
type SheetTable struct {
	Name    string
	Headers []string
	Rows    [][]string
}

// BuildSpreadsheetTables converts ONIX products into 3 clean, relational distributor sheets:
// 1. Products (core bibliographic, ISBN/EAN/DOI, List 150/144/64/74, BISAC/THEMA, Print trim, Blurb)
// 2. Contributors (relational ISBN -> Sequence -> List 17 Role -> Name -> Bio)
// 3. Prices & Markets (relational ISBN -> List 58 PriceType -> Amount -> List 96 Currency -> Territory)
func BuildSpreadsheetTables(products []ONIXProduct) []SheetTable {
	prodHeaders := []string{
		"RecordReference", "ISBN-13", "EAN", "DOI", "Title", "Subtitle",
		"SeriesTitle", "SeriesNumber", "ProductForm (List 150)", "EPUBProtection (List 144)",
		"Language (List 74)", "PrimaryAuthor", "Publisher", "Imprint",
		"PublishingStatus (List 64)", "PubDate (YYYYMMDD)", "CopyrightYear",
		"BISAC", "THEMA", "Keywords", "TrimWidthIn", "TrimHeightIn", "PageCount",
		"SalesRightsIncluded", "SalesRightsExcluded", "PrimaryPrice", "PrimaryCurrency", "Blurb",
	}
	prodRows := make([][]string, 0, len(products))

	contribHeaders := []string{"RecordReference", "ISBN-13", "Title", "Sequence", "Role (List 17)", "RoleLabel", "PersonName", "Bio"}
	contribRows := make([][]string, 0, len(products)*2)

	priceHeaders := []string{"RecordReference", "ISBN-13", "Title", "PriceType (List 58)", "Amount", "Currency (List 96)", "Territory"}
	priceRows := make([][]string, 0, len(products)*2)

	for _, p := range products {
		primaryAuthor := ""
		if len(p.Contributors) > 0 {
			primaryAuthor = p.Contributors[0].PersonName
		}
		primaryPrice, primaryCurr := "", ""
		if len(p.Prices) > 0 {
			primaryPrice = fmt.Sprintf("%.2f", p.Prices[0].Amount)
			primaryCurr = p.Prices[0].Currency
		}
		prodRows = append(prodRows, []string{
			p.RecordReference, p.ISBN13, p.EAN, p.DOI, p.Title, p.Subtitle,
			p.SeriesTitle, p.SeriesNumber, p.ProductForm, p.EpubProtection,
			p.Language, primaryAuthor, p.Publisher, p.Imprint,
			p.PublishingStatus, p.PubDate, p.CopyrightYear,
			p.BISACCode, p.THEMACode, p.Keywords,
			fmt.Sprintf("%.2f", p.TrimWidthIn), fmt.Sprintf("%.2f", p.TrimHeightIn), strconv.Itoa(p.PageCount),
			p.SalesRightsIncluded, p.SalesRightsExcluded, primaryPrice, primaryCurr, p.Blurb,
		})
		for ci, c := range p.Contributors {
			roleLbl := ""
			if entry, ok := LookupCode(17, c.Role); ok {
				roleLbl = entry.Label
			}
			contribRows = append(contribRows, []string{
				p.RecordReference, p.ISBN13, p.Title, strconv.Itoa(ci + 1),
				c.Role, roleLbl, c.PersonName, c.Bio,
			})
		}
		for _, pr := range p.Prices {
			priceRows = append(priceRows, []string{
				p.RecordReference, p.ISBN13, p.Title, pr.PriceType,
				fmt.Sprintf("%.2f", pr.Amount), pr.Currency, pr.Territory,
			})
		}
	}

	return []SheetTable{
		{Name: "Products", Headers: prodHeaders, Rows: prodRows},
		{Name: "Contributors", Headers: contribHeaders, Rows: contribRows},
		{Name: "Prices", Headers: priceHeaders, Rows: priceRows},
	}
}

// ExportCSV renders ONIX products to UTF-8 CSV with BOM (opens cleanly in Excel, Apple Numbers, LibreOffice & Google Sheets).
func ExportCSV(products []ONIXProduct) ([]byte, error) {
	tables := BuildSpreadsheetTables(products)
	var buf bytes.Buffer
	// UTF-8 BOM so Microsoft Excel & Apple Numbers preserve Unicode diacritics (Esperanto, Norwegian, Maltese, Greek)
	buf.Write([]byte{0xEF, 0xBB, 0xBF})
	w := csv.NewWriter(&buf)
	if err := w.Write(tables[0].Headers); err != nil {
		return nil, err
	}
	for _, row := range tables[0].Rows {
		if err := w.Write(row); err != nil {
			return nil, err
		}
	}
	w.Flush()
	return buf.Bytes(), w.Error()
}

// ExportTSV renders ONIX products to UTF-8 Tab-Separated Values.
func ExportTSV(products []ONIXProduct) ([]byte, error) {
	tables := BuildSpreadsheetTables(products)
	var buf bytes.Buffer
	w := csv.NewWriter(&buf)
	w.Comma = '\t'
	if err := w.Write(tables[0].Headers); err != nil {
		return nil, err
	}
	for _, row := range tables[0].Rows {
		if err := w.Write(row); err != nil {
			return nil, err
		}
	}
	w.Flush()
	return buf.Bytes(), w.Error()
}

func colLetter(idx int) string {
	res := ""
	idx++
	for idx > 0 {
		idx--
		res = string(rune('A'+(idx%26))) + res
		idx /= 26
	}
	return res
}

// ExportXLSX builds a 100% pure-Go, standards-compliant OpenXML .xlsx workbook
// with 3 formatted sheets (Products, Contributors, Prices). Opens natively in Excel, Apple Numbers, LibreOffice & Google Sheets!
func ExportXLSX(products []ONIXProduct) ([]byte, error) {
	tables := BuildSpreadsheetTables(products)
	var buf bytes.Buffer
	zw := zip.NewWriter(&buf)

	addFile := func(name, content string) error {
		w, err := zw.Create(name)
		if err != nil {
			return err
		}
		_, err = w.Write([]byte(content))
		return err
	}

	var overrides strings.Builder
	var wbSheets strings.Builder
	var wbRels strings.Builder
	for i, tbl := range tables {
		n := i + 1
		fmt.Fprintf(&overrides, `  <Override PartName="/xl/worksheets/sheet%d.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`+"\n", n)
		fmt.Fprintf(&wbSheets, `    <sheet name="%s" sheetId="%d" r:id="rId%d"/>`+"\n", xmlEsc(tbl.Name), n, n)
		fmt.Fprintf(&wbRels, `  <Relationship Id="rId%d" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet%d.xml"/>`+"\n", n, n)
	}

	contentTypes := `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
` + overrides.String() + `</Types>`
	if err := addFile("[Content_Types].xml", contentTypes); err != nil {
		return nil, err
	}

	rootRels := `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`
	if err := addFile("_rels/.rels", rootRels); err != nil {
		return nil, err
	}

	workbook := `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>
` + wbSheets.String() + `  </sheets>
</workbook>`
	if err := addFile("xl/workbook.xml", workbook); err != nil {
		return nil, err
	}

	wbRelsXML := `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
` + wbRels.String() + fmt.Sprintf(`  <Relationship Id="rId%d" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>`, len(tables)+1) + `
</Relationships>`
	if err := addFile("xl/_rels/workbook.xml.rels", wbRelsXML); err != nil {
		return nil, err
	}

	stylesXML := `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <fonts count="2">
    <font><sz val="11"/><name val="Calibri"/></font>
    <font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>
  </fonts>
  <fills count="3">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF1F2937"/><bgColor indexed="64"/></patternFill></fill>
  </fills>
  <borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>
  <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
  <cellXfs count="2">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/>
  </cellXfs>
</styleSheet>`
	if err := addFile("xl/styles.xml", stylesXML); err != nil {
		return nil, err
	}

	for i, tbl := range tables {
		var sb strings.Builder
		sb.WriteString(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` + "\n")
		sb.WriteString(`<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>` + "\n")
		// Header row (style 1: bold white on dark slate)
		sb.WriteString(`<row r="1">`)
		for ci, h := range tbl.Headers {
			fmt.Fprintf(&sb, `<c r="%s1" t="inlineStr" s="1"><is><t>%s</t></is></c>`, colLetter(ci), xmlEsc(h))
		}
		sb.WriteString("</row>\n")
		// Data rows
		for ri, row := range tbl.Rows {
			rnum := ri + 2
			fmt.Fprintf(&sb, `<row r="%d">`, rnum)
			for ci, val := range row {
				fmt.Fprintf(&sb, `<c r="%s%d" t="inlineStr"><is><t>%s</t></is></c>`, colLetter(ci), rnum, xmlEsc(val))
			}
			sb.WriteString("</row>\n")
		}
		sb.WriteString(`</sheetData></worksheet>`)
		if err := addFile(fmt.Sprintf("xl/worksheets/sheet%d.xml", i+1), sb.String()); err != nil {
			return nil, err
		}
	}

	if err := zw.Close(); err != nil {
		return nil, err
	}
	return buf.Bytes(), nil
}

// ExportXLS builds a legacy Microsoft Excel SpreadsheetML (.xls) multi-sheet workbook
// compatible with Excel 2003+ and LibreOffice Calc.
func ExportXLS(products []ONIXProduct) ([]byte, error) {
	tables := BuildSpreadsheetTables(products)
	var sb strings.Builder
	sb.WriteString(`<?xml version="1.0" encoding="UTF-8"?>` + "\n")
	sb.WriteString(`<?mso-application progid="Excel.Sheet"?>` + "\n")
	sb.WriteString(`<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">` + "\n")
	sb.WriteString(`  <Styles><Style ss:ID="Header"><Font ss:Bold="1" ss:Color="#FFFFFF"/><Interior ss:Color="#1F2937" ss:Pattern="Solid"/></Style></Styles>` + "\n")
	for _, tbl := range tables {
		fmt.Fprintf(&sb, `  <Worksheet ss:Name="%s"><Table>`+"\n", xmlEsc(tbl.Name))
		sb.WriteString("    <Row>")
		for _, h := range tbl.Headers {
			fmt.Fprintf(&sb, `<Cell ss:StyleID="Header"><Data ss:Type="String">%s</Data></Cell>`, xmlEsc(h))
		}
		sb.WriteString("</Row>\n")
		for _, row := range tbl.Rows {
			sb.WriteString("    <Row>")
			for _, val := range row {
				fmt.Fprintf(&sb, `<Cell><Data ss:Type="String">%s</Data></Cell>`, xmlEsc(val))
			}
			sb.WriteString("</Row>\n")
		}
		sb.WriteString("  </Table></Worksheet>\n")
	}
	sb.WriteString("</Workbook>\n")
	return []byte(sb.String()), nil
}

// ExportODS builds a 100% pure-Go OASIS OpenDocument Spreadsheet (.ods) ZIP package
// with 3 sheets (Products, Contributors, Prices). Opens natively in LibreOffice Calc, OpenOffice, Excel & Apple Numbers!
func ExportODS(products []ONIXProduct) ([]byte, error) {
	tables := BuildSpreadsheetTables(products)
	var buf bytes.Buffer
	zw := zip.NewWriter(&buf)

	// 1. mimetype MUST be the first entry and stored uncompressed (Store method) per OASIS ODF spec!
	mh := &zip.FileHeader{Name: "mimetype", Method: zip.Store}
	mw, err := zw.CreateHeader(mh)
	if err != nil {
		return nil, err
	}
	if _, err := mw.Write([]byte("application/vnd.oasis.opendocument.spreadsheet")); err != nil {
		return nil, err
	}

	addFile := func(name, content string) error {
		w, err := zw.Create(name)
		if err != nil {
			return err
		}
		_, err = w.Write([]byte(content))
		return err
	}

	manifest := `<?xml version="1.0" encoding="UTF-8"?>
<manifest:manifest xmlns:manifest="urn:oasis:names:tc:opendocument:xmlns:manifest:1.0" manifest:version="1.2">
  <manifest:file-entry manifest:full-path="/" manifest:media-type="application/vnd.oasis.opendocument.spreadsheet"/>
  <manifest:file-entry manifest:full-path="content.xml" manifest:media-type="text/xml"/>
  <manifest:file-entry manifest:full-path="styles.xml" manifest:media-type="text/xml"/>
</manifest:manifest>`
	if err := addFile("META-INF/manifest.xml", manifest); err != nil {
		return nil, err
	}

	styles := `<?xml version="1.0" encoding="UTF-8"?>
<office:document-styles xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" office:version="1.2"/>`
	if err := addFile("styles.xml", styles); err != nil {
		return nil, err
	}

	var sb strings.Builder
	sb.WriteString(`<?xml version="1.0" encoding="UTF-8"?>` + "\n")
	sb.WriteString(`<office:document-content xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:table="urn:oasis:names:tc:opendocument:xmlns:table:1.0" xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0" office:version="1.2">` + "\n")
	sb.WriteString("  <office:body><office:spreadsheet>\n")
	for _, tbl := range tables {
		fmt.Fprintf(&sb, `    <table:table table:name="%s">`+"\n", xmlEsc(tbl.Name))
		sb.WriteString("      <table:table-row>")
		for _, h := range tbl.Headers {
			fmt.Fprintf(&sb, `<table:table-cell office:value-type="string"><text:p>%s</text:p></table:table-cell>`, xmlEsc(h))
		}
		sb.WriteString("</table:table-row>\n")
		for _, row := range tbl.Rows {
			sb.WriteString("      <table:table-row>")
			for _, val := range row {
				fmt.Fprintf(&sb, `<table:table-cell office:value-type="string"><text:p>%s</text:p></table:table-cell>`, xmlEsc(val))
			}
			sb.WriteString("</table:table-row>\n")
		}
		sb.WriteString("    </table:table>\n")
	}
	sb.WriteString("  </office:spreadsheet></office:body>\n</office:document-content>\n")
	if err := addFile("content.xml", sb.String()); err != nil {
		return nil, err
	}

	if err := zw.Close(); err != nil {
		return nil, err
	}
	return buf.Bytes(), nil
}
