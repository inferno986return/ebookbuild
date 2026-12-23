package pdfium

// PageDim stores dimensions in PDF points (1/72 inch) for a 1-indexed page.
type PageDim struct {
	Page     int     `json:"page"`
	WidthPt  float64 `json:"widthPt"`
	HeightPt float64 `json:"heightPt"`
}

// OutlineItem represents a bookmark / TOC entry in a PDF document.
type OutlineItem struct {
	Title    string        `json:"title"`
	Page     int           `json:"page"` // 1-indexed (0 if no page destination)
	Children []OutlineItem `json:"children,omitempty"`
}

// TextSpan represents a positioned word/line segment on a PDF page using normalized [0..1] top-left coordinates.
type TextSpan struct {
	Text string  `json:"text"`
	X    float64 `json:"x"` // 0..1 from left
	Y    float64 `json:"y"` // 0..1 from top
	W    float64 `json:"w"` // 0..1 width
	H    float64 `json:"h"` // 0..1 height
}

// PageText holds plain text and normalized selectable text spans for a single page.
type PageText struct {
	Page  int        `json:"page"`
	Text  string     `json:"text"`
	Spans []TextSpan `json:"spans"`
}

// SearchHit holds a full-text search match inside a PDF.
type SearchHit struct {
	Page    int    `json:"page"`
	Snippet string `json:"snippet"`
	Count   int    `json:"count"`
}

// DocInfo describes an opened PDF session.
type DocInfo struct {
	FilePath  string        `json:"filePath"`
	FileName  string        `json:"fileName"`
	SizeBytes int64         `json:"sizeBytes"`
	PageCount int           `json:"pageCount"`
	Engine    string        `json:"engine"`
	Title     string        `json:"title"`
	Author    string        `json:"author"`
	Subject   string        `json:"subject"`
	Creator   string        `json:"creator"`
	Producer  string        `json:"producer"`
	Pages     []PageDim     `json:"pages"`
	Outline   []OutlineItem `json:"outline"`
}
