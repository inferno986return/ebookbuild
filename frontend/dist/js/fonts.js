// Shared bundled SIL OFL font declarations and reader/preview font presets
// for XHTML Preview, EPUB Reader, and Editor Font Studio.

export const BUNDLED_FONT_NAMES = new Set([
  'literata',
  'sorts mill goudy',
  'goudy',
  'vollkorn',
  'merriweather',
  'cascadia mono',
  'roboto',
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
@font-face {
  font-family: "Roboto";
  src: url("${base}/fonts/Roboto-Roman.ttf") format("truetype");
  font-weight: 100 900;
  font-style: normal;
  font-display: swap;
}
@font-face {
  font-family: "Roboto";
  src: url("${base}/fonts/Roboto-Italic.ttf") format("truetype");
  font-weight: 100 900;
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
  'sans': '"Roboto", -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, sans-serif',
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
        ['sans', 'Sans-Serif (Roboto)'],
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

export const DEVICE_PRESETS = {
  fluid:       { label: 'Fluid Viewport', w: null, h: null, compact: false },
  min:         { label: 'Minimum E-Ink', w: 320, h: 480, compact: true },
  phone:       { label: 'Smartphone', w: 390, h: 844, compact: true },
  ereader:     { label: '6" E-Reader / Kindle', w: 480, h: 640, compact: true },
  '5x8':       { label: '5×8" Print Page', w: 480, h: 768, compact: false },
  'ipad-mini': { label: 'iPad Mini', w: 744, h: 1133, compact: false },
  ipad:        { label: 'iPad', w: 820, h: 1180, compact: false },
  'ipad-pro':  { label: 'iPad Pro', w: 1024, h: 1366, compact: false },
};

export function renderDeviceOptionsHTML(selectedKey = 'fluid') {
  const entries = [
    ['fluid', 'Fluid (100%)'],
    ['min', 'Minimum (320×480)'],
    ['phone', 'Smartphone (390×844)'],
    ['ereader', '6" E-Reader / Kindle (480×640)'],
    ['5x8', '5×8" Print Page (480×768)'],
    ['ipad-mini', 'iPad Mini (744×1133)'],
    ['ipad', 'iPad (820×1180)'],
    ['ipad-pro', 'iPad Pro (1024×1366)'],
  ];
  return entries
    .map(([k, lbl]) => `<option value="${k}" ${selectedKey === k ? 'selected' : ''}>${lbl}</option>`)
    .join('');
}

// Rewrites generic `serif` (both bare `font-family: serif` and fallback chains like
// `"TitleFont", serif`) so unresolved/generic serif falls back to bundled Literata instead
// of Windows' default Times New Roman, while preserving loaded embedded @font-face fonts.
export function rewriteSerifFallback(fontFamilyStr, fallback = '"Literata", Georgia') {
  if (!fontFamilyStr) return fontFamilyStr;
  const raw = String(fontFamilyStr).trim();
  if (!raw) return raw;
  const parts = [];
  let cur = '';
  let quote = '';
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    if (quote) {
      cur += ch;
      if (ch === quote && raw[i - 1] !== '\\') quote = '';
    } else if (ch === '"' || ch === "'") {
      quote = ch;
      cur += ch;
    } else if (ch === ',') {
      if (cur.trim()) parts.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  if (cur.trim()) parts.push(cur.trim());

  let changed = false;
  const hasLiterata = parts.some((p) => p.replace(/^['"]|['"]$/g, '').toLowerCase() === 'literata');
  const out = [];
  for (const p of parts) {
    const unquoted = p.replace(/^['"]|['"]$/g, '').trim().toLowerCase();
    if (unquoted === 'serif' && !hasLiterata) {
      out.push(`${fallback}, serif`);
      changed = true;
    } else {
      out.push(p);
    }
  }
  return changed ? out.join(', ') : raw;
}
