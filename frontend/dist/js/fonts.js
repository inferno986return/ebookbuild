// Shared bundled SIL OFL font declarations and reader/preview font presets
// for XHTML Preview, EPUB Reader, and Editor Font Studio.

export const BUNDLED_FONT_NAMES = new Set([
  'literata',
  'charis sil',
  'charis',
  'charter',
  'gentium plus',
  'gentium',
  'andika',
  'mulish',
  'inter',
  'sorts mill goudy',
  'goudy',
  'vollkorn',
  'merriweather',
  'cascadia mono',
  'roboto',
  'garamontio',
  'libertinus serif',
  'libertinus serif display',
  'libertinus serif initials',
  'libertinus sans',
  'libertinus mono',
  'libertinus math',
  'libertinus keyboard',
  'ubuntu mono',
]);

export function bundledFontFaceCSS(origin = '') {
  const base = origin || (typeof window !== 'undefined' && window.location ? window.location.origin : '');
  return `
@font-face {
  font-family: "Charis SIL";
  src: url("${base}/fonts/Charis-Regular.ttf") format("truetype");
  font-weight: 400;
  font-style: normal;
  font-display: swap;
}
@font-face {
  font-family: "Charis SIL";
  src: url("${base}/fonts/Charis-Italic.ttf") format("truetype");
  font-weight: 400;
  font-style: italic;
  font-display: swap;
}
@font-face {
  font-family: "Charis SIL";
  src: url("${base}/fonts/Charis-Bold.ttf") format("truetype");
  font-weight: 700;
  font-style: normal;
  font-display: swap;
}
@font-face {
  font-family: "Charis SIL";
  src: url("${base}/fonts/Charis-BoldItalic.ttf") format("truetype");
  font-weight: 700;
  font-style: italic;
  font-display: swap;
}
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
@font-face {
  font-family: "Garamontio";
  src: url("${base}/fonts/Garamontio-Regular.ttf") format("truetype");
  font-weight: 400;
  font-style: normal;
  font-display: swap;
}
@font-face {
  font-family: "Garamontio";
  src: url("${base}/fonts/Garamontio-Italic.ttf") format("truetype");
  font-weight: 400;
  font-style: italic;
  font-display: swap;
}
@font-face {
  font-family: "Garamontio";
  src: url("${base}/fonts/Garamontio-Bold.ttf") format("truetype");
  font-weight: 700;
  font-style: normal;
  font-display: swap;
}
@font-face {
  font-family: "Garamontio";
  src: url("${base}/fonts/Garamontio-BoldItalic.ttf") format("truetype");
  font-weight: 700;
  font-style: italic;
  font-display: swap;
}
@font-face {
  font-family: "Libertinus Serif";
  src: url("${base}/fonts/LibertinusSerif-Regular.otf") format("opentype");
  font-weight: 400;
  font-style: normal;
  font-display: swap;
}
@font-face {
  font-family: "Libertinus Serif";
  src: url("${base}/fonts/LibertinusSerif-Italic.otf") format("opentype");
  font-weight: 400;
  font-style: italic;
  font-display: swap;
}
@font-face {
  font-family: "Libertinus Serif";
  src: url("${base}/fonts/LibertinusSerif-Bold.otf") format("opentype");
  font-weight: 700;
  font-style: normal;
  font-display: swap;
}
@font-face {
  font-family: "Libertinus Serif";
  src: url("${base}/fonts/LibertinusSerif-BoldItalic.otf") format("opentype");
  font-weight: 700;
  font-style: italic;
  font-display: swap;
}
@font-face {
  font-family: "Libertinus Serif Display";
  src: url("${base}/fonts/LibertinusSerifDisplay-Regular.otf") format("opentype");
  font-weight: 400;
  font-style: normal;
  font-display: swap;
}
@font-face {
  font-family: "Libertinus Serif Initials";
  src: url("${base}/fonts/LibertinusSerifInitials-Regular.otf") format("opentype");
  font-weight: 400;
  font-style: normal;
  font-display: swap;
}
@font-face {
  font-family: "Libertinus Sans";
  src: url("${base}/fonts/LibertinusSans-Regular.otf") format("opentype");
  font-weight: 400;
  font-style: normal;
  font-display: swap;
}
@font-face {
  font-family: "Libertinus Sans";
  src: url("${base}/fonts/LibertinusSans-Italic.otf") format("opentype");
  font-weight: 400;
  font-style: italic;
  font-display: swap;
}
@font-face {
  font-family: "Libertinus Sans";
  src: url("${base}/fonts/LibertinusSans-Bold.otf") format("opentype");
  font-weight: 700;
  font-style: normal;
  font-display: swap;
}
@font-face {
  font-family: "Libertinus Mono";
  src: url("${base}/fonts/LibertinusMono-Regular.otf") format("opentype");
  font-weight: 400;
  font-style: normal;
  font-display: swap;
}
@font-face {
  font-family: "Libertinus Math";
  src: url("${base}/fonts/LibertinusMath-Regular.otf") format("opentype");
  font-weight: 400;
  font-style: normal;
  font-display: swap;
}
@font-face {
  font-family: "Libertinus Keyboard";
  src: url("${base}/fonts/LibertinusKeyboard-Regular.otf") format("opentype");
  font-weight: 400;
  font-style: normal;
  font-display: swap;
}
@font-face {
  font-family: "Ubuntu Mono";
  src: url("${base}/fonts/UbuntuMono-Roman.ttf") format("truetype");
  font-weight: 400 700;
  font-style: normal;
  font-display: swap;
}
@font-face {
  font-family: "Ubuntu Mono";
  src: url("${base}/fonts/UbuntuMono-Italic.ttf") format("truetype");
  font-weight: 400 700;
  font-style: italic;
  font-display: swap;
}
@font-face {
  font-family: "Gentium Plus";
  src: url("${base}/fonts/GentiumPlus-Regular.ttf") format("truetype");
  font-weight: 400;
  font-style: normal;
  font-display: swap;
}
@font-face {
  font-family: "Gentium Plus";
  src: url("${base}/fonts/GentiumPlus-Italic.ttf") format("truetype");
  font-weight: 400;
  font-style: italic;
  font-display: swap;
}
@font-face {
  font-family: "Gentium Plus";
  src: url("${base}/fonts/GentiumPlus-Bold.ttf") format("truetype");
  font-weight: 700;
  font-style: normal;
  font-display: swap;
}
@font-face {
  font-family: "Andika";
  src: url("${base}/fonts/Andika-Regular.ttf") format("truetype");
  font-weight: 400;
  font-style: normal;
  font-display: swap;
}
@font-face {
  font-family: "Andika";
  src: url("${base}/fonts/Andika-Italic.ttf") format("truetype");
  font-weight: 400;
  font-style: italic;
  font-display: swap;
}
@font-face {
  font-family: "Andika";
  src: url("${base}/fonts/Andika-Bold.ttf") format("truetype");
  font-weight: 700;
  font-style: normal;
  font-display: swap;
}
@font-face {
  font-family: "Mulish";
  src: url("${base}/fonts/Mulish-Roman.ttf") format("truetype");
  font-weight: 200 1000;
  font-style: normal;
  font-display: swap;
}
@font-face {
  font-family: "Mulish";
  src: url("${base}/fonts/Mulish-Italic.ttf") format("truetype");
  font-weight: 200 1000;
  font-style: italic;
  font-display: swap;
}
@font-face {
  font-family: "Inter";
  src: url("${base}/fonts/Inter-Roman.ttf") format("truetype");
  font-weight: 100 900;
  font-style: normal;
  font-display: swap;
}
@font-face {
  font-family: "Inter";
  src: url("${base}/fonts/Inter-Italic.ttf") format("truetype");
  font-weight: 100 900;
  font-style: italic;
  font-display: swap;
}
`;
}

export const READER_FONT_STACKS = {
  'book-literata': '',
  'book-default': '',
  // Bundled SIL OFL (Google Play Books / Studio)
  'serif-literata': '"Literata", Georgia, serif',
  'serif-garamontio': '"Garamontio", "EB Garamond", Garamond, "Literata", Georgia, serif',
  'serif-libertinus': '"Libertinus Serif", "Linux Libertine", "Literata", Georgia, serif',
  'serif-libertinus-display': '"Libertinus Serif Display", "Libertinus Serif", Georgia, serif',
  'sans-libertinus': '"Libertinus Sans", "Roboto", -apple-system, sans-serif',
  'mono-libertinus': '"Libertinus Mono", "Cascadia Mono", Consolas, monospace',
  'math-libertinus': '"Libertinus Math", "Cambria Math", "STIX Two Math", Georgia, serif',
  'serif-charis': '"Charis SIL", "Charis", "Charter", "Bitstream Charter", Georgia, serif',
  'serif-gentium': '"Gentium Plus", "Gentium Book Plus", "Literata", Georgia, serif',
  'sans-andika': '"Andika", "Mulish", "Roboto", sans-serif',
  'sans-mulish': '"Mulish", "Inter", "Roboto", sans-serif',
  'sans-inter': '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  'child-sassoon': '"Sassoon Primary", "Sassoon Sans", "Sassoon Infant", "Andika", sans-serif',
  'child-garamond-infant': '"Garamond Infant", "EB Garamond Infant", "Garamontio", "Andika", serif',
  'child-century-infant': '"Century Infant", "Century Schoolbook Infant", "Century Schoolbook", "Andika", serif',
  'serif-goudy': '"Sorts Mill Goudy", "Goudy Old Style", Georgia, serif',
  'serif-vollkorn': '"Vollkorn", Georgia, serif',
  'serif-merriweather': '"Merriweather", Georgia, serif',
  'sans': '"Roboto", -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, sans-serif',
  'mono-cascadia': '"Cascadia Mono", "Cascadia Code", Consolas, monospace',
  // Amazon Kindle Fonts (work automatically when installed locally)
  'kindle-bookerly': '"Bookerly", "Literata", Georgia, serif',
  'kindle-caecilia': '"PMN Caecilia", "Caecilia LT Std", "Caecilia", "Literata", Georgia, serif',
  'kindle-ember': '"Amazon Ember", "Amazon Ember Regular", "Roboto", -apple-system, sans-serif',
  'kindle-ember-cd': '"Amazon Ember Cd RC", "Amazon Ember Condensed", "Amazon Ember", "Roboto", sans-serif',
  'kindle-baskerville': '"Baskerville", "Libre Baskerville", Georgia, serif',
  'kindle-palatino': '"Palatino", "Palatino Linotype", "Book Antiqua", Georgia, serif',
  'kindle-futura': '"Futura", "Century Gothic", "Roboto", sans-serif',
  'kindle-opendyslexic': '"OpenDyslexic", "OpenDyslexic3", "Roboto", sans-serif',
  // Apple Books Fonts (work automatically when installed locally)
  'apple-newyork': '"New York", "New York Medium", "New York Large", ui-serif, "Literata", Georgia, serif',
  'apple-sfpro': '"SF Pro Text", "SF Pro", "-apple-system", "San Francisco", "Roboto", sans-serif',
  'serif-iowan': '"Iowan Old Style", "Palatino Linotype", Palatino, Georgia, serif',
  'apple-athelas': '"Athelas", "Literata", Georgia, serif',
  'apple-charter': '"Charis SIL", "Charis", "Charter", "Bitstream Charter", Georgia, serif',
  'apple-seravek': '"Seravek", "Segoe UI", "Roboto", sans-serif',
  'apple-hoefler': '"Hoefler Text", "Literata", Georgia, serif',
  'serif-georgia': 'Georgia, "Times New Roman", serif',
  // Rakuten Kobo Fonts (work automatically when installed locally)
  'kobo-rakuten-serif': '"Rakuten Serif", "Literata", Georgia, serif',
  'kobo-rakuten-sans': '"Rakuten Sans", "Roboto", -apple-system, sans-serif',
  'kobo-nickel': '"Kobo Nickel", "Avenir Next", "Roboto", sans-serif',
  'kobo-malabar': '"Malabar", "Malabar LT", "Charis SIL", Georgia, serif',
  'kobo-amasis': '"Amasis", "Amasis MT", "PMN Caecilia", Georgia, serif',
  'kobo-gillsans': '"Gill Sans", "Gill Sans MT", "Roboto", sans-serif',
  // Craft, Scholarly & System Presets
  'serif-gentium': '"Gentium Plus", "Gentium Book Plus", "Literata", Georgia, serif',
  'serif-source': '"Source Serif 4", "Source Serif Pro", "Literata", Georgia, serif',
  'serif-times': '"Times New Roman", Times, serif',
  'mono-courier': '"Courier New", Courier, monospace',
  'mono-monaco': 'Monaco, "Cascadia Mono", Consolas, monospace',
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
      label: 'Google Play Books Fonts (Bundled)',
      items: [
        ['serif-literata', 'Literata — Play Books Default Serif (Bundled · Polytonic Greek ✓)'],
        ['serif-merriweather', 'Merriweather — Play Books Serif (Bundled)'],
        ['serif-vollkorn', 'Vollkorn — Play Books Serif (Bundled · Polytonic Greek ✓)'],
        ['serif-goudy', 'Sorts Mill Goudy — Play Books Classic Serif (Bundled)'],
        ['sans', 'Roboto — Play Books Sans-Serif (Bundled)'],
      ],
    },
    {
      label: 'Bundled Free & Fine-Press Fonts (SIL OFL / Studio)',
      items: [
        ['serif-gentium', 'Gentium Plus (Bundled · SIL OFL · Polytonic Greek/IPA/Diacritics ✓)'],
        ['sans-andika', 'Andika (Bundled · SIL OFL · Literacy & Children’s Single-Storey a/g ✓)'],
        ['sans-mulish', 'Mulish (Bundled · SIL OFL · Clean Humanist Sans ✓)'],
        ['sans-inter', 'Inter (Bundled · SIL OFL · Crisp Screen & Technical Sans ✓)'],
        ['serif-garamontio', 'Garamontio (Bundled · SIL OFL · Classic Garamond ✓)'],
        ['serif-libertinus', 'Libertinus Serif (Bundled · SIL OFL · Polytonic Greek/Cyrillic/Drop Caps ✓)'],
        ['serif-libertinus-display', 'Libertinus Serif Display (Bundled · Headings/Titles ✓)'],
        ['sans-libertinus', 'Libertinus Sans (Bundled · SIL OFL · Humanist Sans ✓)'],
        ['mono-libertinus', 'Libertinus Mono (Bundled · SIL OFL · Editorial Monospace ✓)'],
        ['math-libertinus', 'Libertinus Math (Bundled · SIL OFL · MathML / Equations ✓)'],
        ['serif-charis', 'Charis SIL — Proper Charter (Bundled · SIL OFL · Latin/Cyrillic/IPA ✓)'],
        ['mono-cascadia', 'Cascadia Mono (Bundled)'],
      ],
    },
    {
      label: 'Children’s Book & Early-Reader Fonts',
      items: [
        ['sans-andika', 'Andika — SIL Early Reader (Bundled · Single-Storey a/g ✓)'],
        ['child-sassoon', 'Sassoon Sans / Primary (Rosemary Sassoon · If Installed)'],
        ['child-garamond-infant', 'Garamond Infant — Single-Storey Serif (If Installed)'],
        ['child-century-infant', 'Century Infant / Schoolbook Infant (If Installed)'],
      ],
    },
    {
      label: 'Amazon Kindle Fonts (If Installed)',
      items: [
        ['kindle-bookerly', 'Bookerly — Kindle Default (Polytonic Greek ✓)'],
        ['kindle-caecilia', 'PMN Caecilia — Kindle Classic'],
        ['kindle-ember', 'Amazon Ember — Kindle Sans'],
        ['kindle-ember-cd', 'Amazon Ember Condensed'],
        ['kindle-baskerville', 'Baskerville (Kindle / Apple)'],
        ['kindle-palatino', 'Palatino (Kindle / Apple)'],
        ['kindle-futura', 'Futura (Kindle Sans)'],
        ['kindle-opendyslexic', 'OpenDyslexic (Kindle / Kobo Accessibility)'],
      ],
    },
    {
      label: 'Apple Books Fonts (If Installed)',
      items: [
        ['apple-newyork', 'New York — Apple Books Default Serif'],
        ['apple-sfpro', 'San Francisco / SF Pro — Apple Books Sans'],
        ['serif-iowan', 'Iowan Old Style (Apple Books)'],
        ['apple-athelas', 'Athelas (Apple Books)'],
        ['apple-seravek', 'Seravek (Apple Books Sans)'],
        ['apple-hoefler', 'Hoefler Text (Apple Books)'],
        ['serif-georgia', 'Georgia (Apple Books / Kobo / Windows)'],
      ],
    },
    {
      label: 'Rakuten Kobo Fonts (If Installed)',
      items: [
        ['kobo-rakuten-serif', 'Rakuten Serif — Kobo Default (Proprietary · Dalton Maag)'],
        ['kobo-rakuten-sans', 'Rakuten Sans — Kobo Sans (Proprietary · Dalton Maag)'],
        ['kobo-nickel', 'Kobo Nickel — Kobo Proprietary Non-Public House Sans'],
        ['kobo-malabar', 'Malabar — Kobo Classic / Nook Serif (Legacy)'],
        ['kobo-amasis', 'Amasis — Kobo / Nook Slab Serif (Legacy)'],
        ['kobo-gillsans', 'Gill Sans — Kobo / Nook Humanist Sans'],
      ],
    },
    {
      label: 'Craft, Scholarly & System Fonts',
      items: [
        ['serif-gentium', 'Gentium Plus (SIL · Full Polytonic Greek ✓)'],
        ['serif-source', 'Source Serif 4 (Adobe)'],
        ['serif-times', 'Times New Roman (Win / macOS)'],
        ['mono-courier', 'Courier New (Win / macOS)'],
        ['mono-monaco', 'Monaco (macOS)'],
        ['math', 'Math / Cambria Math'],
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
