// Shared bundled SIL OFL font declarations and reader/preview font presets
// for XHTML Preview, EPUB Reader, and Editor Font Studio.

export const BUNDLED_FONT_NAMES = new Set([
  'literata',
  'sorts mill goudy',
  'goudy',
  'vollkorn',
  'merriweather',
  'cascadia mono',
]);

export function bundledFontFaceCSS(origin = '') {
  const base = origin || (typeof window !== 'undefined' && window.location ? window.location.origin : '');
  return `
@font-face {
  font-family: "Literata";
  src: url("${base}/fonts/Literata-Roman.ttf") format("truetype");
  font-weight: 200 900;
  font-style: normal;
  font-display: swap;
}
@font-face {
  font-family: "Literata";
  src: url("${base}/fonts/Literata-Italic.ttf") format("truetype");
  font-weight: 200 900;
  font-style: italic;
  font-display: swap;
}
@font-face {
  font-family: "Sorts Mill Goudy";
  src: url("${base}/fonts/SortsMillGoudy-Regular.ttf") format("truetype");
  font-weight: 400;
  font-style: normal;
  font-display: swap;
}
@font-face {
  font-family: "Sorts Mill Goudy";
  src: url("${base}/fonts/SortsMillGoudy-Italic.ttf") format("truetype");
  font-weight: 400;
  font-style: italic;
  font-display: swap;
}
@font-face {
  font-family: "Vollkorn";
  src: url("${base}/fonts/Vollkorn-Roman.ttf") format("truetype");
  font-weight: 400 900;
  font-style: normal;
  font-display: swap;
}
@font-face {
  font-family: "Vollkorn";
  src: url("${base}/fonts/Vollkorn-Italic.ttf") format("truetype");
  font-weight: 400 900;
  font-style: italic;
  font-display: swap;
}
@font-face {
  font-family: "Merriweather";
  src: url("${base}/fonts/Merriweather-Roman.ttf") format("truetype");
  font-weight: 300 900;
  font-style: normal;
  font-display: swap;
}
@font-face {
  font-family: "Merriweather";
  src: url("${base}/fonts/Merriweather-Italic.ttf") format("truetype");
  font-weight: 300 900;
  font-style: italic;
  font-display: swap;
}
@font-face {
  font-family: "Cascadia Mono";
  src: url("${base}/fonts/CascadiaMono-Roman.ttf") format("truetype");
  font-weight: 200 700;
  font-style: normal;
  font-display: swap;
}
@font-face {
  font-family: "Cascadia Mono";
  src: url("${base}/fonts/CascadiaMono-Italic.ttf") format("truetype");
  font-weight: 200 700;
  font-style: italic;
  font-display: swap;
}
`;
}

export const READER_FONT_STACKS = {
  'book-literata': '',
  'book-default': '',
  'serif-literata': '"Literata", Georgia, serif',
  'serif-goudy': '"Sorts Mill Goudy", "Goudy Old Style", Georgia, serif',
  'serif-vollkorn': '"Vollkorn", Georgia, serif',
  'serif-merriweather': '"Merriweather", Georgia, serif',
  'serif-times': '"Times New Roman", Times, serif',
  'serif-georgia': 'Georgia, "Times New Roman", serif',
  'serif-iowan': '"Iowan Old Style", "Palatino Linotype", Palatino, Georgia, serif',
  'serif-source': '"Source Serif 4", "Literata", Georgia, serif',
  'serif-garamontio': '"Garamontio", Garamond, "Literata", Georgia, serif',
  'mono-cascadia': '"Cascadia Mono", "Cascadia Code", Consolas, monospace',
  'mono-courier': '"Courier New", Courier, monospace',
  'mono-monaco': 'Monaco, "Cascadia Mono", Consolas, monospace',
  'sans': '-apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif',
  'math': '"Cambria Math", "STIX Two Math", Georgia, serif',
};

export function renderReaderFontOptionsHTML(selectedKey = 'book-literata') {
  const groups = [
    {
      label: 'Publisher Stylesheet',
      items: [
        ['book-literata', 'Book CSS + Literata Serif'],
        ['book-default', 'Book CSS (System Serif)'],
      ],
    },
    {
      label: 'Bundled Free Fonts (Play Books / Studio)',
      items: [
        ['serif-literata', 'Literata (Bundled)'],
        ['serif-goudy', 'Goudy — Sorts Mill Goudy (Bundled)'],
        ['serif-vollkorn', 'Vollkorn (Bundled)'],
        ['serif-merriweather', 'Merriweather (Bundled)'],
        ['mono-cascadia', 'Cascadia Mono (Bundled)'],
      ],
    },
    {
      label: 'Windows & macOS System Fonts',
      items: [
        ['serif-times', 'Times New Roman (Win / macOS)'],
        ['serif-georgia', 'Georgia (Win / macOS)'],
        ['serif-iowan', 'Iowan Old Style (macOS)'],
        ['mono-courier', 'Courier New (Win / macOS)'],
        ['mono-monaco', 'Monaco (macOS)'],
      ],
    },
    {
      label: 'Additional Presets',
      items: [
        ['serif-source', 'Source Serif 4'],
        ['serif-garamontio', 'Garamontio'],
        ['sans', 'Sans-Serif'],
        ['math', 'Math / Cambria'],
      ],
    },
  ];
  return groups.map((g) => `
    <optgroup label="${g.label}">
      ${g.items.map(([k, lbl]) => `<option value="${k}" ${selectedKey === k ? 'selected' : ''}>${lbl}</option>`).join('')}
    </optgroup>
  `).join('');
}
