package onix

import (
	"encoding/xml"
	"fmt"
	"os"
	"regexp"
	"strconv"
	"strings"
	"time"

	"github.com/inferno986return/ebookbuild/internal/epub"
)

// Contributor represents an ONIX 3.0 <Contributor> (A01 Author, B01 Editor, A12 Illustrator, B06 Translator, etc.).
type Contributor struct {
	Role       string `json:"role"` // A01, B01, A12, B06, A23
	PersonName string `json:"personName"`
	Bio        string `json:"bio,omitempty"`
}

// PriceEntry represents one market price inside <ProductSupply>.
type PriceEntry struct {
	PriceType string  `json:"priceType"` // 01 (RRP excl tax), 02 (RRP incl tax)
	Amount    float64 `json:"amount"`
	Currency  string  `json:"currency"`  // GBP, USD, EUR, CAD, AUD
	Territory string  `json:"territory"` // WORLD, GB, US, EU, etc.
}

// ONIXProduct is a full ONIXEdit-grade book trade record for ONIX for Books 3.0.
type ONIXProduct struct {
	RecordReference     string        `json:"recordReference"`
	ISBN13              string        `json:"isbn13"`
	EAN                 string        `json:"ean,omitempty"`
	DOI                 string        `json:"doi,omitempty"`
	Title               string        `json:"title"`
	Subtitle            string        `json:"subtitle,omitempty"`
	SeriesTitle         string        `json:"seriesTitle,omitempty"`
	SeriesNumber        string        `json:"seriesNumber,omitempty"`
	ProductForm         string        `json:"productForm"`    // EA (EPUB), ED (Digital), BC (Paperback), BB (Hardback), AJ (Audio)
	EpubProtection      string        `json:"epubProtection"` // 00 (DRM-Free), 02 (Watermark), 03 (DRM)
	TrimWidthIn         float64       `json:"trimWidthIn"`
	TrimHeightIn        float64       `json:"trimHeightIn"`
	PageCount           int           `json:"pageCount"`
	Language            string        `json:"language"` // ISO 639-2/B (eng, epo, fre, ger, spa, ita)
	Contributors        []Contributor `json:"contributors"`
	BISACCode           string        `json:"bisacCode"`
	THEMACode           string        `json:"themaCode"`
	Keywords            string        `json:"keywords"`
	Blurb               string        `json:"blurb"`
	Imprint             string        `json:"imprint"`
	Publisher           string        `json:"publisher"`
	PublishingStatus    string        `json:"publishingStatus"` // 02 (Forthcoming), 04 (Active), 07 (Out of Print)
	PubDate             string        `json:"pubDate"`          // YYYYMMDD
	CopyrightYear       string        `json:"copyrightYear"`
	SalesRightsIncluded string        `json:"salesRightsIncluded"` // WORLD
	SalesRightsExcluded string        `json:"salesRightsExcluded"` // optional excluded territories
	Prices              []PriceEntry  `json:"prices"`
	SenderName          string        `json:"senderName"`
	SenderEmail         string        `json:"senderEmail"`
}

// ONIXOptions is preserved for quick single-product generation from metadata.json.
type ONIXOptions struct {
	SenderName     string  `json:"senderName"`
	SenderEmail    string  `json:"senderEmail"`
	ProductForm    string  `json:"productForm"`
	BISACCode      string  `json:"bisacCode"`
	THEMACode      string  `json:"themaCode"`
	PriceAmount    float64 `json:"priceAmount"`
	CurrencyCode   string  `json:"currencyCode"`
	Territories    string  `json:"territories"`
	PubDate        string  `json:"pubDate"`
	Blurb          string  `json:"blurb"`
	EpubProtection string  `json:"epubProtection"`
}

// ONIXResult contains the generated ONIX 3.0 XML and trade validation diagnostics.
type ONIXResult struct {
	XML      string   `json:"xml"`
	Warnings []string `json:"warnings"`
	Errors   []string `json:"errors"`
}

// ONIXImportResult is returned when loading an existing ONIX 2.1 or 3.0 XML file.
type ONIXImportResult struct {
	FilePath string        `json:"filePath"`
	Release  string        `json:"release"`
	Products []ONIXProduct `json:"products"`
	Warnings []string      `json:"warnings"`
}

func cleanISBN13(raw string) string {
	var b strings.Builder
	for _, r := range raw {
		if (r >= '0' && r <= '9') || r == 'X' || r == 'x' {
			b.WriteRune(r)
		}
	}
	return strings.ToUpper(b.String())
}

// IsValidISBN13 verifies the standard GS1 / ISBN-13 check digit.
func IsValidISBN13(raw string) bool {
	s := cleanISBN13(raw)
	if len(s) != 13 {
		return false
	}
	sum := 0
	for i := 0; i < 12; i++ {
		if s[i] < '0' || s[i] > '9' {
			return false
		}
		d := int(s[i] - '0')
		if i%2 == 1 {
			sum += d * 3
		} else {
			sum += d
		}
	}
	if s[12] < '0' || s[12] > '9' {
		return false
	}
	check := (10 - (sum % 10)) % 10
	return check == int(s[12]-'0')
}

func xmlEsc(s string) string {
	var b strings.Builder
	_ = xml.EscapeText(&b, []byte(s))
	return b.String()
}

// ProductFromMetadata converts a project's metadata.json into an editable ONIXProduct.
func ProductFromMetadata(meta *epub.Metadata, estPages int) ONIXProduct {
	p := ONIXProduct{
		Title:               "Untitled Book",
		ProductForm:         "EA",
		EpubProtection:      "00",
		TrimWidthIn:         5.0,
		TrimHeightIn:        8.0,
		PageCount:           estPages,
		Language:            "eng",
		Contributors:        []Contributor{{Role: "A01", PersonName: "Unknown Author"}},
		BISACCode:           "FIC000000",
		THEMACode:           "FBA",
		Publisher:           "Motley Press",
		Imprint:             "Motley Press",
		PublishingStatus:    "04",
		PubDate:             time.Now().UTC().Format("20060102"),
		CopyrightYear:       time.Now().UTC().Format("2006"),
		SalesRightsIncluded: "WORLD",
		Prices: []PriceEntry{
			{PriceType: "01", Amount: 9.99, Currency: "GBP", Territory: "GB"},
			{PriceType: "01", Amount: 12.99, Currency: "USD", Territory: "US"},
		},
		SenderName:  "Motley Press",
		SenderEmail: "metadata@motleypress.example",
	}
	if meta == nil {
		return p
	}
	if meta.Title != "" {
		p.Title = meta.Title
	}
	if a := meta.PrimaryAuthor(); a != "" {
		role1 := MARCToONIXRole(meta.Creator1Role)
		p.Contributors = []Contributor{{Role: role1, PersonName: a}}
	}
	if strings.TrimSpace(meta.Creator2) != "" {
		p.Contributors = append(p.Contributors, Contributor{Role: MARCToONIXRole(meta.Creator2Role), PersonName: strings.TrimSpace(meta.Creator2)})
	}
	if strings.TrimSpace(meta.Contributor1) != "" {
		p.Contributors = append(p.Contributors, Contributor{Role: MARCToONIXRole(meta.Contributor1Role), PersonName: strings.TrimSpace(meta.Contributor1)})
	}
	if meta.Publisher != "" {
		p.Publisher = meta.Publisher
		p.Imprint = meta.Publisher
		p.SenderName = meta.Publisher
	}
	if meta.ISBN != "" {
		p.ISBN13 = cleanISBN13(meta.ISBN)
	}
	if meta.Language != "" {
		p.Language = BCP47ToONIXLanguage(meta.Language)
	}
	if meta.Print != nil {
		if meta.Print.TrimWidthIn > 0 {
			p.TrimWidthIn = meta.Print.TrimWidthIn
		}
		if meta.Print.TrimHeightIn > 0 {
			p.TrimHeightIn = meta.Print.TrimHeightIn
		}
	}
	p.RecordReference = fmt.Sprintf("motley.%s.%s", strings.ToLower(p.ProductForm), nonEmpty(p.ISBN13, "draft"))
	return p
}

func nonEmpty(a, b string) string {
	if strings.TrimSpace(a) != "" {
		return strings.TrimSpace(a)
	}
	return b
}

// GenerateFromProducts builds a complete multi-product ONIX for Books 3.0 XML message with full trade validation.
func GenerateFromProducts(products []ONIXProduct) ONIXResult {
	var warns []string
	var errs []string
	if len(products) == 0 {
		products = []ONIXProduct{ProductFromMetadata(nil, 0)}
	}

	senderName := nonEmpty(products[0].SenderName, nonEmpty(products[0].Publisher, "Motley Press"))
	senderEmail := products[0].SenderEmail
	defLang := nonEmpty(products[0].Language, "eng")
	defCurr := "GBP"
	if len(products[0].Prices) > 0 && products[0].Prices[0].Currency != "" {
		defCurr = products[0].Prices[0].Currency
	}
	sentTS := time.Now().UTC().Format("20060102T1504Z")

	var prodXML strings.Builder
	for idx, p := range products {
		prefix := fmt.Sprintf("Product #%d (%s)", idx+1, nonEmpty(p.Title, "Untitled"))
		isbn := cleanISBN13(p.ISBN13)
		if isbn == "" {
			warns = append(warns, prefix+": Missing ISBN-13 (required by Ingram, Nielsen, Bowker).")
			isbn = "9780000000000"
		} else if len(isbn) != 13 {
			errs = append(errs, fmt.Sprintf("%s: ISBN %q must be 13 digits.", prefix, isbn))
		} else if !IsValidISBN13(isbn) {
			warns = append(warns, fmt.Sprintf("%s: ISBN-13 %q failed check-digit verification.", prefix, isbn))
		}
		if strings.TrimSpace(p.Title) == "" {
			errs = append(errs, prefix+": Title is required.")
		}
		if len(p.Contributors) == 0 || strings.TrimSpace(p.Contributors[0].PersonName) == "" {
			warns = append(warns, prefix+": At least one contributor (Author A01) is recommended.")
		}
		if strings.TrimSpace(p.BISACCode) == "" || p.BISACCode == "FIC000000" {
			warns = append(warns, prefix+": Set a specific BISAC subject code (currently generic FIC000000).")
		}
		if strings.TrimSpace(p.Blurb) == "" {
			warns = append(warns, prefix+": Marketing blurb is empty.")
		}
		if len(p.PubDate) != 8 {
			warns = append(warns, fmt.Sprintf("%s: Publication date %q should be YYYYMMDD.", prefix, p.PubDate))
		}
		if len(p.Prices) == 0 {
			warns = append(warns, prefix+": No market prices defined.")
		}
		for _, cw := range ValidateProductCodes(p) {
			warns = append(warns, prefix+": "+cw)
		}

		form := nonEmpty(p.ProductForm, "EA")
		recRef := nonEmpty(p.RecordReference, fmt.Sprintf("motley.%s.%s.%d", strings.ToLower(form), isbn, idx+1))
		lang := nonEmpty(p.Language, "eng")
		pub := nonEmpty(p.Publisher, "Motley Press")
		imp := nonEmpty(p.Imprint, pub)
		status := nonEmpty(p.PublishingStatus, "04")
		pubDate := nonEmpty(p.PubDate, time.Now().UTC().Format("20060102"))
		copyYr := nonEmpty(p.CopyrightYear, time.Now().UTC().Format("2006"))
		salesInc := nonEmpty(p.SalesRightsIncluded, "WORLD")

		var extraIDs strings.Builder
		if strings.TrimSpace(p.EAN) != "" {
			fmt.Fprintf(&extraIDs, "    <ProductIdentifier>\n      <ProductIDType>03</ProductIDType>\n      <IDValue>%s</IDValue>\n    </ProductIdentifier>\n", xmlEsc(cleanISBN13(p.EAN)))
		}
		if strings.TrimSpace(p.DOI) != "" {
			fmt.Fprintf(&extraIDs, "    <ProductIdentifier>\n      <ProductIDType>06</ProductIDType>\n      <IDValue>%s</IDValue>\n    </ProductIdentifier>\n", xmlEsc(strings.TrimSpace(p.DOI)))
		}

		var epubBlock strings.Builder
		if form == "EA" || form == "ED" {
			fmt.Fprintf(&epubBlock, "      <ProductFormDetail>E101</ProductFormDetail>\n      <EpubTechnicalProtection>%s</EpubTechnicalProtection>\n", xmlEsc(nonEmpty(p.EpubProtection, "00")))
		}

		var measureBlock strings.Builder
		if (form == "BC" || form == "BB") && p.TrimWidthIn > 0 && p.TrimHeightIn > 0 {
			fmt.Fprintf(&measureBlock, "      <Measure>\n        <MeasureType>01</MeasureType>\n        <Measurement>%d</Measurement>\n        <MeasureUnitCode>mm</MeasureUnitCode>\n      </Measure>\n      <Measure>\n        <MeasureType>02</MeasureType>\n        <Measurement>%d</Measurement>\n        <MeasureUnitCode>mm</MeasureUnitCode>\n      </Measure>\n", int(p.TrimHeightIn*25.4), int(p.TrimWidthIn*25.4))
		}

		var seriesBlock strings.Builder
		if strings.TrimSpace(p.SeriesTitle) != "" {
			fmt.Fprintf(&seriesBlock, "      <Collection>\n        <CollectionType>10</CollectionType>\n        <TitleDetail>\n          <TitleType>01</TitleType>\n          <TitleElement>\n            <TitleElementLevel>02</TitleElementLevel>\n            <TitleText>%s</TitleText>\n", xmlEsc(p.SeriesTitle))
			if strings.TrimSpace(p.SeriesNumber) != "" {
				fmt.Fprintf(&seriesBlock, "            <PartNumber>%s</PartNumber>\n", xmlEsc(p.SeriesNumber))
			}
			seriesBlock.WriteString("          </TitleElement>\n        </TitleDetail>\n      </Collection>\n")
		}

		var subtitleXML string
		if strings.TrimSpace(p.Subtitle) != "" {
			subtitleXML = fmt.Sprintf("\n          <Subtitle>%s</Subtitle>", xmlEsc(p.Subtitle))
		}

		var contribXML strings.Builder
		for ci, c := range p.Contributors {
			if strings.TrimSpace(c.PersonName) == "" {
				continue
			}
			fmt.Fprintf(&contribXML, "      <Contributor>\n        <SequenceNumber>%d</SequenceNumber>\n        <ContributorRole>%s</ContributorRole>\n        <PersonName>%s</PersonName>\n", ci+1, xmlEsc(nonEmpty(c.Role, "A01")), xmlEsc(c.PersonName))
			if strings.TrimSpace(c.Bio) != "" {
				fmt.Fprintf(&contribXML, "        <BiographicalNote>%s</BiographicalNote>\n", xmlEsc(c.Bio))
			}
			contribXML.WriteString("      </Contributor>\n")
		}

		var extentBlock string
		if p.PageCount > 0 {
			extentBlock = fmt.Sprintf("      <Extent>\n        <ExtentType>00</ExtentType>\n        <ExtentValue>%d</ExtentValue>\n        <ExtentUnit>03</ExtentUnit>\n      </Extent>\n", p.PageCount)
		}

		var subjectsXML strings.Builder
		if strings.TrimSpace(p.BISACCode) != "" {
			fmt.Fprintf(&subjectsXML, "      <Subject>\n        <MainSubject/>\n        <SubjectSchemeIdentifier>10</SubjectSchemeIdentifier>\n        <SubjectCode>%s</SubjectCode>\n      </Subject>\n", xmlEsc(strings.TrimSpace(p.BISACCode)))
		}
		if strings.TrimSpace(p.THEMACode) != "" {
			fmt.Fprintf(&subjectsXML, "      <Subject>\n        <SubjectSchemeIdentifier>93</SubjectSchemeIdentifier>\n        <SubjectCode>%s</SubjectCode>\n      </Subject>\n", xmlEsc(strings.TrimSpace(p.THEMACode)))
		}
		if strings.TrimSpace(p.Keywords) != "" {
			fmt.Fprintf(&subjectsXML, "      <Subject>\n        <SubjectSchemeIdentifier>20</SubjectSchemeIdentifier>\n        <SubjectHeadingText>%s</SubjectHeadingText>\n      </Subject>\n", xmlEsc(strings.TrimSpace(p.Keywords)))
		}

		var exclTerritory string
		if strings.TrimSpace(p.SalesRightsExcluded) != "" {
			exclTerritory = fmt.Sprintf("\n          <CountriesExcluded>%s</CountriesExcluded>", xmlEsc(strings.TrimSpace(p.SalesRightsExcluded)))
		}

		var pricesXML strings.Builder
		for _, pr := range p.Prices {
			fmt.Fprintf(&pricesXML, "        <Price>\n          <PriceType>%s</PriceType>\n          <PriceAmount>%.2f</PriceAmount>\n          <CurrencyCode>%s</CurrencyCode>\n          <Territory>\n            <RegionsIncluded>%s</RegionsIncluded>\n          </Territory>\n        </Price>\n",
				xmlEsc(nonEmpty(pr.PriceType, "01")), pr.Amount, xmlEsc(nonEmpty(pr.Currency, "GBP")), xmlEsc(nonEmpty(pr.Territory, "WORLD")))
		}

		blurb := nonEmpty(p.Blurb, fmt.Sprintf("%s, published by %s.", nonEmpty(p.Title, "Untitled Book"), pub))

		fmt.Fprintf(&prodXML, `  <Product>
    <RecordReference>%s</RecordReference>
    <NotificationType>03</NotificationType>
    <ProductIdentifier>
      <ProductIDType>15</ProductIDType>
      <IDValue>%s</IDValue>
    </ProductIdentifier>
%s    <DescriptiveDetail>
      <ProductComposition>00</ProductComposition>
      <ProductForm>%s</ProductForm>
%s%s%s      <TitleDetail>
        <TitleType>01</TitleType>
        <TitleElement>
          <TitleElementLevel>01</TitleElementLevel>
          <TitleText>%s</TitleText>%s
        </TitleElement>
      </TitleDetail>
%s      <Language>
        <LanguageRole>01</LanguageRole>
        <LanguageCode>%s</LanguageCode>
      </Language>
%s%s    </DescriptiveDetail>
    <CollateralDetail>
      <TextContent>
        <TextType>03</TextType>
        <ContentAudience>00</ContentAudience>
        <Text>%s</Text>
      </TextContent>
    </CollateralDetail>
    <PublishingDetail>
      <Imprint>
        <ImprintName>%s</ImprintName>
      </Imprint>
      <Publisher>
        <PublishingRole>01</PublishingRole>
        <PublisherName>%s</PublisherName>
      </Publisher>
      <PublishingStatus>%s</PublishingStatus>
      <PublishingDate>
        <PublishingDateRole>01</PublishingDateRole>
        <Date dateformat="00">%s</Date>
      </PublishingDate>
      <SalesRights>
        <SalesRightsType>01</SalesRightsType>
        <Territory>
          <RegionsIncluded>%s</RegionsIncluded>%s
        </Territory>
      </SalesRights>
      <CopyrightStatement>
        <CopyrightYear>%s</CopyrightYear>
      </CopyrightStatement>
    </PublishingDetail>
    <ProductSupply>
      <SupplyDetail>
        <Supplier>
          <SupplierRole>01</SupplierRole>
          <SupplierName>%s</SupplierName>
        </Supplier>
        <ProductAvailability>20</ProductAvailability>
%s      </SupplyDetail>
    </ProductSupply>
  </Product>
`,
			xmlEsc(recRef),
			xmlEsc(isbn),
			extraIDs.String(),
			xmlEsc(form),
			epubBlock.String(),
			measureBlock.String(),
			seriesBlock.String(),
			xmlEsc(nonEmpty(p.Title, "Untitled Book")),
			subtitleXML,
			contribXML.String(),
			xmlEsc(lang),
			extentBlock,
			subjectsXML.String(),
			xmlEsc(blurb),
			xmlEsc(imp),
			xmlEsc(pub),
			xmlEsc(status),
			xmlEsc(pubDate),
			xmlEsc(salesInc),
			exclTerritory,
			xmlEsc(copyYr),
			xmlEsc(pub),
			pricesXML.String(),
		)
	}

	fullXML := fmt.Sprintf(`<?xml version="1.0" encoding="UTF-8"?>
<ONIXMessage release="3.0" xmlns="http://ns.editeur.org/onix/3.0/reference">
  <Header>
    <Sender>
      <SenderName>%s</SenderName>
      <EmailAddress>%s</EmailAddress>
    </Sender>
    <SentDateTime>%s</SentDateTime>
    <DefaultLanguageOfText>%s</DefaultLanguageOfText>
    <DefaultCurrencyCode>%s</DefaultCurrencyCode>
  </Header>
%s</ONIXMessage>
`, xmlEsc(senderName), xmlEsc(senderEmail), sentTS, xmlEsc(defLang), xmlEsc(defCurr), prodXML.String())

	return ONIXResult{XML: fullXML, Warnings: warns, Errors: errs}
}

// Generate30 preserves single-product compatibility from metadata.json + ONIXOptions.
func Generate30(meta *epub.Metadata, opts ONIXOptions) ONIXResult {
	p := ProductFromMetadata(meta, 0)
	if opts.SenderName != "" {
		p.SenderName = opts.SenderName
	}
	if opts.SenderEmail != "" {
		p.SenderEmail = opts.SenderEmail
	}
	if opts.ProductForm != "" {
		p.ProductForm = opts.ProductForm
	}
	if opts.BISACCode != "" {
		p.BISACCode = opts.BISACCode
	}
	if opts.THEMACode != "" {
		p.THEMACode = opts.THEMACode
	}
	if opts.PubDate != "" {
		p.PubDate = opts.PubDate
	}
	if opts.Blurb != "" {
		p.Blurb = opts.Blurb
	}
	if opts.EpubProtection != "" {
		p.EpubProtection = opts.EpubProtection
	}
	if opts.Territories != "" {
		p.SalesRightsIncluded = opts.Territories
	}
	if opts.PriceAmount > 0 || opts.CurrencyCode != "" {
		amt := opts.PriceAmount
		if amt <= 0 {
			amt = 9.99
		}
		curr := nonEmpty(opts.CurrencyCode, "GBP")
		p.Prices = []PriceEntry{{PriceType: "01", Amount: amt, Currency: curr, Territory: nonEmpty(opts.Territories, "WORLD")}}
	}
	return GenerateFromProducts([]ONIXProduct{p})
}

var (
	reONIXRelease = regexp.MustCompile(`(?i)release\s*=\s*["']([^"']+)["']`)
	reONIXProdBlk = regexp.MustCompile(`(?is)<Product\b[^>]*>(.*?)</Product>`)
	reONIXTag     = func(tag string) *regexp.Regexp {
		return regexp.MustCompile(fmt.Sprintf(`(?is)<%s\b[^>]*>(.*?)</%s>`, tag, tag))
	}
)

func firstTag(block, tag string) string {
	m := reONIXTag(tag).FindStringSubmatch(block)
	if len(m) < 2 {
		return ""
	}
	return strings.TrimSpace(htmlUnescSimple(m[1]))
}

func htmlUnescSimple(s string) string {
	return strings.NewReplacer("&amp;", "&", "&lt;", "<", "&gt;", ">", "&quot;", `"`, "&apos;", "'").Replace(s)
}

// ParseFile parses an existing ONIX 3.0 or 2.1 XML file into editable ONIXProduct records (ONIXEdit replacement).
func ParseFile(xmlPath string) (*ONIXImportResult, error) {
	raw, err := os.ReadFile(xmlPath)
	if err != nil {
		return nil, err
	}
	res, err := ParseBytes(raw)
	if err != nil {
		return nil, err
	}
	res.FilePath = xmlPath
	return res, nil
}

// ParseBytes parses ONIX 3.0 / 2.1 XML bytes into editable ONIXProduct records.
func ParseBytes(raw []byte) (*ONIXImportResult, error) {
	src := string(raw)
	if !strings.Contains(strings.ToLower(src), "<onixmessage") {
		return nil, fmt.Errorf("file does not appear to be an ONIXMessage XML document")
	}
	rel := "3.0"
	if m := reONIXRelease.FindStringSubmatch(src); len(m) == 2 {
		rel = m[1]
	}
	senderName := firstTag(src, "SenderName")
	senderEmail := firstTag(src, "EmailAddress")

	prodMatches := reONIXProdBlk.FindAllStringSubmatch(src, -1)
	if len(prodMatches) == 0 {
		return nil, fmt.Errorf("no <Product> records found in ONIX XML")
	}

	products := make([]ONIXProduct, 0, len(prodMatches))
	for _, pm := range prodMatches {
		blk := pm[1]
		p := ONIXProduct{
			RecordReference:     firstTag(blk, "RecordReference"),
			Title:               firstTag(blk, "TitleText"),
			Subtitle:            firstTag(blk, "Subtitle"),
			ProductForm:         nonEmpty(firstTag(blk, "ProductForm"), "EA"),
			EpubProtection:      nonEmpty(firstTag(blk, "EpubTechnicalProtection"), "00"),
			Language:            nonEmpty(firstTag(blk, "LanguageCode"), "eng"),
			Imprint:             firstTag(blk, "ImprintName"),
			Publisher:           firstTag(blk, "PublisherName"),
			PublishingStatus:    nonEmpty(firstTag(blk, "PublishingStatus"), "04"),
			PubDate:             firstTag(blk, "Date"),
			CopyrightYear:       firstTag(blk, "CopyrightYear"),
			SalesRightsIncluded: nonEmpty(firstTag(blk, "RegionsIncluded"), "WORLD"),
			SalesRightsExcluded: firstTag(blk, "CountriesExcluded"),
			Blurb:               firstTag(blk, "Text"),
			SenderName:          senderName,
			SenderEmail:         senderEmail,
			TrimWidthIn:         5.0,
			TrimHeightIn:        8.0,
		}
		if pg, err := strconv.Atoi(firstTag(blk, "ExtentValue")); err == nil && pg > 0 {
			p.PageCount = pg
		}
		for _, idm := range reONIXTag("ProductIdentifier").FindAllStringSubmatch(blk, -1) {
			idType := firstTag(idm[1], "ProductIDType")
			idVal := firstTag(idm[1], "IDValue")
			switch idType {
			case "15":
				p.ISBN13 = idVal
			case "03":
				p.EAN = idVal
			case "06":
				p.DOI = idVal
			}
		}
		for _, cm := range reONIXTag("Contributor").FindAllStringSubmatch(blk, -1) {
			name := firstTag(cm[1], "PersonName")
			if name == "" {
				name = firstTag(cm[1], "PersonNameInverted")
			}
			if name != "" {
				p.Contributors = append(p.Contributors, Contributor{
					Role:       nonEmpty(firstTag(cm[1], "ContributorRole"), "A01"),
					PersonName: name,
					Bio:        firstTag(cm[1], "BiographicalNote"),
				})
			}
		}
		for _, sm := range reONIXTag("Subject").FindAllStringSubmatch(blk, -1) {
			scheme := firstTag(sm[1], "SubjectSchemeIdentifier")
			code := firstTag(sm[1], "SubjectCode")
			heading := firstTag(sm[1], "SubjectHeadingText")
			switch scheme {
			case "10":
				p.BISACCode = code
			case "93":
				p.THEMACode = code
			case "20":
				p.Keywords = heading
			}
		}
		for _, prm := range reONIXTag("Price").FindAllStringSubmatch(blk, -1) {
			amt, _ := strconv.ParseFloat(firstTag(prm[1], "PriceAmount"), 64)
			p.Prices = append(p.Prices, PriceEntry{
				PriceType: nonEmpty(firstTag(prm[1], "PriceType"), "01"),
				Amount:    amt,
				Currency:  nonEmpty(firstTag(prm[1], "CurrencyCode"), "GBP"),
				Territory: nonEmpty(firstTag(prm[1], "RegionsIncluded"), "WORLD"),
			})
		}
		products = append(products, p)
	}

	return &ONIXImportResult{
		Release:  rel,
		Products: products,
		Warnings: []string{},
	}, nil
}

func iso639To2B(code string) string {
	c := strings.ToLower(strings.TrimSpace(code))
	if idx := strings.IndexAny(c, "-_"); idx > 0 {
		c = c[:idx]
	}
	switch c {
	case "en":
		return "eng"
	case "eo":
		return "epo"
	case "fr":
		return "fre"
	case "de":
		return "ger"
	case "es":
		return "spa"
	case "it":
		return "ita"
	case "el":
		return "gre"
	case "ru":
		return "rus"
	default:
		if len(c) == 3 {
			return c
		}
		return "eng"
	}
}
