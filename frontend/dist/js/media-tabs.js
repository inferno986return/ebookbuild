// Dedicated asset inspection tabs:
//   1. Font Previewer  (.ttf .otf .woff .woff2) — live specimen, waterfall, glyph map, metadata, @font-face CSS
//   2. Image Previewer (.png .apng .jpg .gif .webp .avif .bmp .ico) — transparency, animation, zoom, metadata & EXIF

import { api } from './api.js';
import { escapeHTML, bindInlineNumericBadge } from './editor.js';
import { renderOCRLangOptionsHTML, renderOCREditorBarHTML, wireOCREditorArea } from './ocr-editor-bar.js';

// =============================================================================
// 1. FONT PREVIEWER (Instant Persistent FontFace Cache + Book Page + Hyperglot)
// =============================================================================
const FONT_DEFAULT_SAMPLE =
  'The quick brown fox jumps over the lazy dog. Pack my box with five dozen liquor jugs.\n' +
  '\u201CJosh\u2019s height was 5\u20327\u2033.\u201D \u2014 "Josh\'s height was 5\'7\'\'." Sphinx of black quartz, judge my vow! 0123456789';

const GLYPH_GROUPS = [
  ['Uppercase', 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'],
  ['Lowercase', 'abcdefghijklmnopqrstuvwxyz'],
  ['Figures', '0123456789'],
  ['Punctuation', '!"#$%&\'()*+,-./:;<=>?@[\\]^_`{|}~'],
  ['Quotes, Dashes & Primes', '\u2018\u2019\u201C\u201D\u2032\u2033\u2013\u2014\u2026\u00AB\u00BB\u2039\u203A\u00B7\u2022'],
  ['Latin-1 Accents', '\u00C0\u00C1\u00C2\u00C3\u00C4\u00C5\u00C6\u00C7\u00C8\u00C9\u00CA\u00CB\u00CC\u00CD\u00CE\u00CF\u00D1\u00D2\u00D3\u00D4\u00D5\u00D6\u00D8\u00D9\u00DA\u00DB\u00DC\u00DD\u00DF\u00E0\u00E1\u00E2\u00E3\u00E4\u00E5\u00E6\u00E7\u00E8\u00E9\u00EA\u00EB\u00EC\u00ED\u00EE\u00EF\u00F1\u00F2\u00F3\u00F4\u00F5\u00F6\u00F8\u00F9\u00FA\u00FB\u00FC\u00FD\u00FF'],
  ['Esperanto, Maltese & Extended Latin', '\u0108\u0109\u011C\u011D\u0124\u0125\u0134\u0135\u015C\u015D\u016C\u016D\u010A\u010B\u0120\u0121\u0126\u0127\u017B\u017C\u0141\u0142\u0152\u0153\u0160\u0161\u017D\u017E'],
  ['Symbols & Currency', '\u00A9\u00AE\u2122\u00A7\u00B6\u2020\u2021\u00B0\u00B1\u00D7\u00F7\u20AC\u00A3\u00A5\u00A2\u2116\u2190\u2192\u2191\u2193'],
  ['Ligatures', '\uFB00\uFB01\uFB02\uFB03\uFB04'],
];

const OT_FEATURE_META = {
  liga: { name: 'Standard Ligatures', sample: 'fi fl ffi ffl \u2014 Difficult waffle flight' },
  dlig: { name: 'Discretionary Ligatures', sample: 'ct st sp \u2014 Act first, inspect history' },
  smcp: { name: 'Small Caps', sample: 'The Quick Brown Fox \u2014 Motley Press' },
  c2sc: { name: 'Caps to Small Caps', sample: 'ISBN 978-1-917951 \u2014 EPUB 3.3' },
  onum: { name: 'Oldstyle Figures', sample: '1871\u20131947 \u00B7 0123456789 \u00B7 \u00A32 6s. 8d.' },
  lnum: { name: 'Lining Figures', sample: '1871\u20131947 \u00B7 0123456789 \u00B7 \u00A32 6s. 8d.' },
  tnum: { name: 'Tabular Figures', sample: '111.11 / 888.88 / 0123456789' },
  pnum: { name: 'Proportional Figures', sample: '111.11 / 888.88 / 0123456789' },
  frac: { name: 'Fractions', sample: '1/2  1/4  3/4  2/3  5/8  7/8' },
  sups: { name: 'Superscript', sample: '14th  16th  x2 + y3  Footnote 123' },
  subs: { name: 'Subscript', sample: 'H2O  CO2  Index 0123' },
  zero: { name: 'Slashed Zero', sample: '0O 0123456789 \u2014 0x00FF' },
  kern: { name: 'Kerning', sample: 'AV AW Ta Te To Tr Ty Va Vo Wa We Yo' },
  case: { name: 'Case-Sensitive Forms', sample: '(BOOK) [EPUB] \u00ABTITLE\u00BB \u2014 A\u2013Z' },
  calt: { name: 'Contextual Alternates', sample: '-> => != === Calligraphic & Script' },
  salt: { name: 'Stylistic Alternates', sample: 'Aa Gg Qq Rr & 1234567890' },
  swsh: { name: 'Swashes', sample: 'Q R K A M \u2014 Romance & History' },
  ordn: { name: 'Ordinals', sample: '1a 2o No. 1st 2nd 3rd' },
  titl: { name: 'Titling Alternates', sample: 'CHAPTER ONE \u2014 THE ART OF PRINTING' },
  ss01: { name: 'Stylistic Set 01', sample: 'Aa Bb Gg Ii Jj Qq Rr 0123456789' },
  ss02: { name: 'Stylistic Set 02', sample: 'Aa Bb Gg Ii Jj Qq Rr 0123456789' },
  ss03: { name: 'Stylistic Set 03', sample: 'Aa Bb Gg Ii Jj Qq Rr 0123456789' },
  ss04: { name: 'Stylistic Set 04', sample: 'Aa Bb Gg Ii Jj Qq Rr 0123456789' },
};
const TOGGLEABLE_FEATURES = ['liga', 'dlig', 'smcp', 'c2sc', 'onum', 'lnum', 'tnum', 'pnum', 'frac', 'sups', 'subs', 'swsh', 'salt', 'zero', 'case', 'calt', 'kern'];

const FONT_BOOK_PRESETS = [
  { id: 'warde-goblet', label: '★ The Crystal Goblet (Beatrice Warde, 1930)', text: 'Printing should be invisible! Type well used is invisible as type, just as the perfect talking voice is the unnoticed vehicle for the transmission of words, ideas.\nImagine that you have before you a flagon of wine. You may choose your own favourite vintage for this imaginary demonstration, so that it be a deep shimmering crimson in colour. You have two goblets before you. One is of solid gold, wrought in the most exquisite patterns. The other is of crystal-clear glass, thin as a bubble, and as transparent. Pour and drink; and according to your choice of goblet, I shall know whether or not you are a connoisseur of wine.' },
  { id: 'pangram', label: 'English Pangram & Primes (5\u20327\u2033)', text: FONT_DEFAULT_SAMPLE },
  { id: 'eo-zamenhof', label: '\u2605 Esperanto Pangram (Zamenhof spicoj / man\u011Da\u0135o)', text: 'La\u016D Ludoviko Zamenhof bongustas fre\u015Da \u0109e\u0125a man\u011Da\u0135o kun spicoj.\nE\u0125o\u015Dan\u011Do \u0109iu\u0135a\u016Dde! \u201C\u0108iurilate bela libro. Stilo vere internacia.\u201D' },
  { id: 'gill-essay', label: 'An Essay on Typography (Eric Gill, 1931)', text: '\u201CLetters are things, not pictures of things.\u201D\n\u201CLegibility, in practice, amounts simply to what one is accustomed to.\u201D \u2014 Eric Gill, An Essay on Typography (1931)' },
  { id: 'nb-pangram', label: 'Norwegian Bokm\u00E5l Pangram', text: 'V\u00E5r s\u00E6re Zulu fra bade\u00F8ya spilte jo whist og quickstep i min taxi.' },
  { id: 'mt-pangram', label: 'Maltese Pangram (\u010B \u0121 \u0127 \u017C)', text: 'Kien hemm g\u0127asfur \u017Cg\u0127ir \u0121o \u010Birku \u0127dejn il-ba\u0127ar \u2014 x\u2019\u0127olma sabi\u0127a!' },
  { id: 'cy-pangram', label: 'Welsh Pangram (Cymraeg)', text: 'Parciais fy jac codi baw hud llawn d\u0175r ger t\u0177 Mabon.' },
  { id: 'fr-pangram', label: 'French Pangram (Fran\u00E7ais)', text: 'Voix ambigu\u00EB d\u2019un c\u0153ur qui, au z\u00E9phyr, pr\u00E9f\u00E8re les jattes de kiwis.' },
  { id: 'de-pangram', label: 'German Pangram (Deutsch)', text: 'Victor jagt zw\u00F6lf Boxk\u00E4mpfer quer \u00FCber den gro\u00DFen Sylter Deich.' },
  { id: 'el-pangram', label: 'Monotonic Greek Pangram (\u0395\u03BB\u03BB\u03B7\u03BD\u03B9\u03BA\u03AC)', text: '\u039E\u03B5\u03C3\u03BA\u03B5\u03C0\u03AC\u03B6\u03C9 \u03C4\u03B7\u03BD \u03C8\u03C5\u03C7\u03BF\u03C6\u03B8\u03CC\u03C1\u03B1 \u03B2\u03B4\u03B5\u03BB\u03C5\u03B3\u03BC\u03AF\u03B1 \u2014 \u039A\u03B1\u03C3\u03C3\u03B9\u03CC\u03C0\u03B5\u03B9\u03B1, \u039A\u03B7\u03C6\u03B5\u03CD\u03C2, \u03A0\u03C1\u03BF\u03BC\u03B7\u03B8\u03B5\u03CD\u03C2.' },
  { id: 'la-pangram', label: 'Latin Specimen (Cicero / Vulgate)', text: 'Gallia est omnis divisa in partes tres. Ars longa, vita brevis; veritas vos liberabit.' },
  { id: 'web-gen1', label: '\uD83D\uDCDC Genesis 1:1\u20135 (Offline WEB Bible)', webRef: 'Genesis 1:1-5' },
  { id: 'web-ps23', label: '\uD83D\uDCDC Psalm 23 (Offline WEB Bible)', webRef: 'Psalms 23:1-6' },
  { id: 'web-eccl3', label: '\uD83D\uDCDC Ecclesiastes 3:1\u20138 (Offline WEB Bible)', webRef: 'Ecclesiastes 3:1-8' },
  { id: 'web-john1', label: '\uD83D\uDCDC John 1:1\u20135 (Offline WEB Bible)', webRef: 'John 1:1-5' },
  { id: 'koine', label: '\u2627 Koine Greek (John 1:1 Polytonic)', text: '\u1F18\u03BD \u1F00\u03C1\u03C7\u1FC7 \u1F26\u03BD \u1F41 \u039B\u03CC\u03B3\u03BF\u03C2, \u03BA\u03B1\u1F76 \u1F41 \u039B\u03CC\u03B3\u03BF\u03C2 \u1F26\u03BD \u03C0\u03C1\u1F78\u03C2 \u03C4\u1F78\u03BD \u0398\u03B5\u03CC\u03BD, \u03BA\u03B1\u1F76 \u0398\u03B5\u1F78\u03C2 \u1F26\u03BD \u1F41 \u039B\u03CC\u03B3\u03BF\u03C2.' },
];

// Persistent per-filePath FontFace registry so loaded fonts render INSTANTLY (0ms) across tab switches!
const FONT_FACE_REGISTRY = new Map();

function hashFontKey(str) {
  let h = 2166136261 >>> 0;
  const s = String(str || '');
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return `StudioFont_${h.toString(36)}`;
}

function fontFormatHint(fi) {
  const m = (fi.mimeType || '').toLowerCase();
  const ext = String(fi.fileName || fi.filePath || '').toLowerCase();
  if (m.includes('woff2') || ext.endsWith('.woff2')) return 'woff2';
  if (m.includes('woff') || ext.endsWith('.woff')) return 'woff';
  if (m.includes('otf') || m.includes('opentype') || ext.endsWith('.otf')) return 'opentype';
  return 'truetype';
}

function fontFamilyToken(fi) {
  return hashFontKey(fi.filePath || fi.url || fi.fileName);
}

function resolveFontAssetURL(rawUrl) {
  if (!rawUrl) return '';
  if (/^(?:https?:|data:|blob:)/i.test(rawUrl)) return rawUrl;
  const origin = (typeof window !== 'undefined' && window.location?.origin) ? window.location.origin : '';
  return origin ? `${origin}${rawUrl.startsWith('/') ? '' : '/'}${rawUrl}` : rawUrl;
}

function decodeBase64ToBytes(dataUrl) {
  const idx = String(dataUrl || '').indexOf('base64,');
  if (idx < 0) return null;
  const bin = atob(dataUrl.slice(idx + 7));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function ensurePersistentHeadFontStyle(fam, srcUrl, fmtHint = '') {
  if (typeof document === 'undefined' || !srcUrl) return;
  const id = `studio-font-css-${fam}`;
  if (document.getElementById(id)) return;
  const st = document.createElement('style');
  st.id = id;
  const fmt = fmtHint ? ` format('${fmtHint}')` : '';
  st.textContent = `@font-face {\n  font-family: '${fam}';\n  src: url('${srcUrl}')${fmt};\n  font-weight: 100 900;\n  font-style: normal;\n  font-display: block;\n}`;
  document.head.appendChild(st);
}

function ensureFontLoaded(fi, onReady) {
  const key = fi.filePath || fi.url || fi.fileName;
  const fam = fontFamilyToken(fi);
  let entry = FONT_FACE_REGISTRY.get(key);
  if (entry) {
    if (entry.status === 'loaded' || entry.status === 'error') {
      return entry;
    }
    entry.listeners.push(onReady);
    return entry;
  }

  entry = { fam, status: 'loading', error: '', blobUrl: '', listeners: [onReady] };
  FONT_FACE_REGISTRY.set(key, entry);

  const notify = () => {
    const cbs = entry.listeners.splice(0, entry.listeners.length);
    cbs.forEach((fn) => { try { fn(entry); } catch (_) {} });
  };

  const rawBytes = fi.dataUrl ? decodeBase64ToBytes(fi.dataUrl) : null;
  if (rawBytes && typeof URL !== 'undefined' && URL.createObjectURL) {
    try {
      entry.blobUrl = URL.createObjectURL(new Blob([rawBytes], { type: fi.mimeType || 'font/ttf' }));
    } catch (_) {}
  }

  if (typeof FontFace === 'undefined') {
    ensurePersistentHeadFontStyle(fam, entry.blobUrl || fi.dataUrl || resolveFontAssetURL(fi.url));
    entry.status = 'loaded';
    notify();
    return entry;
  }

  // Register across weight range 100..900 so headings, bold, and body text ALL render in the exact inspected font file
  // (never silently falling back to Arial/Georgia when <h1> or <b> asks for weight 700 on a Regular .ttf/.otf!).
  const descriptors = { weight: '100 900', style: 'normal' };
  const fmtHint = fontFormatHint(fi);
  // Always inject persistent @font-face in <head> using Blob URL or /studio-asset/ URL as well
  ensurePersistentHeadFontStyle(fam, entry.blobUrl || resolveFontAssetURL(fi.url) || fi.dataUrl, fmtHint);
  const tryLoadChain = async () => {
    const attempts = [];
    if (rawBytes) attempts.push(() => new FontFace(fam, rawBytes.buffer.slice(0), descriptors).load());
    if (entry.blobUrl) attempts.push(() => new FontFace(fam, `url('${entry.blobUrl}')`, descriptors).load());
    if (fi.url) attempts.push(() => new FontFace(fam, `url('${resolveFontAssetURL(fi.url)}')`, descriptors).load());

    let lastErr = null;
    for (const attempt of attempts) {
      try {
        const loaded = await attempt();
        document.fonts.add(loaded);
        entry.status = 'loaded';
        entry.error = '';
        notify();
        return;
      } catch (err) {
        lastErr = err;
      }
    }
    entry.status = 'error';
    entry.error = String(lastErr?.message || lastErr || 'Font rejected by browser OpenType Sanitizer');
    notify();
  };

  tryLoadChain();
  return entry;
}

function buildFontFaceCSS(fi, forExport = false) {
  const wAxis = (fi.axes || []).find((a) => a.tag === 'wght');
  const family = forExport ? (fi.family || fi.fileName) : fontFamilyToken(fi);
  const weight = wAxis ? `${Math.round(wAxis.min)} ${Math.round(wAxis.max)}` : String(fi.weightClass || 400);
  return `@font-face {\n  font-family: "${family}";\n  src: url("../fonts/${fi.fileName}") format("${fontFormatHint(fi)}");\n  font-weight: ${weight};\n  font-style: ${fi.isItalic ? 'italic' : 'normal'};\n  font-display: swap;\n}`;
}

export function renderFontPreviewTab(container, tab, hooks) {
  const fi = tab.fontInfo;
  if (!fi) {
    container.innerHTML = '<div class="empty-state">No font loaded.</div>';
    return;
  }
  if (!tab.fontState) {
    const wAxis = (fi.axes || []).find((a) => a.tag === 'wght');
    const axisVals = {};
    (fi.axes || []).forEach((a) => { axisVals[a.tag] = a.default; });
    tab.fontState = {
      sub: 'book',          // book | opentype | languages | blocks | repertoire
      theme: 'light',       // macOS Font Book Paper default (light | sepia | dark)
      preset: 'pangram',
      size: 17,             // Book body size (px)
      specimenSize: 34,     // Custom specimen size (px)
      weight: wAxis ? Math.round(wAxis.default) : (fi.weightClass || 400),
      lineHeight: 1.55,
      tracking: 0,
      text: FONT_DEFAULT_SAMPLE,
      otCustomText: '',
      langStatusFilter: 'all', // all | supported | partial | unsupported
      langScriptFilter: 'all',
      langQuery: '',
      blockFilter: 'supported', // supported | complete | substantial | partial | none | all
      blockCat: 'all',
      blockQuery: '',
      features: { liga: true, kern: true },
      axisVals,
      glyph: 'A',
    };
  }
  const fs = tab.fontState;
  const fam = fontFamilyToken(fi);
  const wAxis = (fi.axes || []).find((a) => a.tag === 'wght');
  const featureTags = (fi.features || []).filter((t) => TOGGLEABLE_FEATURES.includes(t));

  // Instant cache check + single async load if first time seeing this font file
  const fontEntry = ensureFontLoaded(fi, (doneEntry) => {
    const pill = container.querySelector('#fp-load-pill');
    if (pill) {
      if (doneEntry.status === 'loaded') {
        pill.textContent = '\u2713 Loaded';
        pill.title = `${fi.format} (${fi.mimeType}) \u2014 cached across tabs`;
        pill.className = 'lib-val-pill clean';
      } else {
        pill.textContent = `\u26A0 ${doneEntry.error.slice(0, 40)}`;
        pill.title = doneEntry.error;
        pill.className = 'lib-val-pill err';
      }
    }
    // Nudge repaint on live specimen blocks so WebView2 immediately swaps from fallback on frame 1
    container.querySelectorAll('[data-fp-live]').forEach((el) => {
      el.style.fontFamily = `'${fam}', Georgia, serif`;
      void el.offsetHeight;
    });
  });

  // CRITICAL: ALWAYS use single quotes inside style="..." attributes so HTML never truncates font-family/font-feature-settings!
  const previewStyle = (extraFeats = null) => {
    const activeFeats = extraFeats !== null
      ? extraFeats.map((f) => String(f).replace(/"/g, "'"))
      : Object.entries(fs.features).filter(([, on]) => on).map(([t]) => `'${t}' 1`);
    const vars = (fi.axes || []).map((a) => `'${a.tag}' ${fs.axisVals[a.tag] ?? a.default}`);
    return [
      `font-family:'${fam}', Georgia, serif`,
      wAxis ? `font-weight:${fs.weight}` : 'font-weight:400',
      'font-style:normal',
      `letter-spacing:${fs.tracking}em`,
      activeFeats.length ? `font-feature-settings:${activeFeats.join(', ')}` : '',
      vars.length ? `font-variation-settings:${vars.join(', ')}` : '',
    ].filter(Boolean).join(';');
  };

  const bookAndSpecimenHTML = () => `
    <div class="font-controls">
      <label>Body <input type="range" id="fp-size" min="11" max="32" value="${fs.size}"/> <span id="fp-size-v">${fs.size}px</span></label>
      <label>Leading <input type="range" id="fp-lh" min="1.1" max="2.2" step="0.05" value="${fs.lineHeight}"/> <span id="fp-lh-v">${fs.lineHeight}</span></label>
      <label>Tracking <input type="range" id="fp-track" min="-0.06" max="0.2" step="0.01" value="${fs.tracking}"/> <span id="fp-track-v">${fs.tracking}em</span></label>
      ${wAxis
        ? `<label>Weight <input type="range" id="fp-weight" min="${Math.round(wAxis.min)}" max="${Math.round(wAxis.max)}" value="${fs.weight}"/> <span id="fp-weight-v">${fs.weight}</span></label>`
        : `<span class="mini-card-sub">Weight ${fi.weightClass || 400}${fi.isItalic ? ' \u00B7 Italic' : ''}</span>`}
      ${featureTags.length ? `<span style="opacity:0.3">|</span>${featureTags.slice(0, 10).map((t) => `<button type="button" class="small-btn ${fs.features[t] ? 'active-btn' : ''}" data-feature="${t}" title="${escapeHTML(OT_FEATURE_META[t]?.name || t)}">${t}</button>`).join('')}` : ''}
    </div>

    ${(fi.axes || []).filter((a) => a.tag !== 'wght').length ? `
      <div class="font-controls">
        ${(fi.axes || []).filter((a) => a.tag !== 'wght').map((a) => `
          <label>${escapeHTML(a.tag)} <input type="range" data-axis="${escapeHTML(a.tag)}" min="${a.min}" max="${a.max}" step="${(a.max - a.min) / 100 || 1}" value="${fs.axisVals[a.tag] ?? a.default}"/></label>
        `).join('')}
      </div>` : ''}

    <article class="fp-book-page" id="fp-book-page" data-fp-live="1" style="${previewStyle()};font-size:${fs.size}px;line-height:${fs.lineHeight}">
      <div class="fp-book-running">
        <span>${escapeHTML(fi.family || fi.fileName)}</span>
        <span>Chapter IV \u00B7 Book Specimen</span>
      </div>
      <div class="fp-book-chapnum">Chapter IV</div>
      <h1 class="fp-book-heading">The Craft of Quiet Typography</h1>
      <div class="fp-book-subhead">On Proportions, Ligatures, and the Rhythm of a Printed Page</div>
      <p class="fp-book-p fp-book-first"><span class="fp-dropcap">A</span><span class="fp-sc">well-made book typeface</span> never shouts across the room; it invites the reader to stay for an evening. Notice how the counters breathe at ${fs.size}px, how ascenders and descenders clear one another across lines, and how fi, fl, ffi, and em-dashes\u2014set without awkward gaps\u2014hold an even grey colour across the measure.</p>
      <p class="fp-book-p">As Eric Gill observed in <i>An Essay on Typography</i> (1931), \u201CLetters are things, not pictures of things.\u201D Even spacing, honest proportions, and unforced serifs matter far more in sustained reading than novelty. Whether setting dialogue (\u201CJosh\u2019s height was 5\u20327\u2033,\u201D she noted), dates such as 14th June 1931, or fractions like 7 1/2 points, a dependable book face serves the text quietly.</p>
      <blockquote class="fp-book-quote">\u201CPrinting should be invisible! Type well used is invisible as type, just as the perfect talking voice is the unnoticed vehicle for the transmission of words, ideas. Imagine a flagon of deep shimmering crimson wine and two goblets: one of solid gold, the other of crystal-clear glass, thin as a bubble, and as transparent.\u201D</blockquote>
      <div class="fp-book-attrib">\u2014 Beatrice Warde, <i>The Crystal Goblet, or Printing Should Be Invisible</i> (1930)</div>
      <blockquote class="fp-book-quote">\u201CLegibility, in practice, amounts simply to what one is accustomed to. Even spacing is of more importance typographically than equal length of lines.\u201D</blockquote>
      <div class="fp-book-attrib">\u2014 Eric Gill, <i>An Essay on Typography</i> (1931)</div>
      <p class="fp-book-p">Compare numerals 0123456789, currency \u00A314.99 / \u20AC18.50 / $19.95, and Esperanto\u2019s classic pangram: \u201CLa\u016D Ludoviko Zamenhof bongustas fre\u015Da \u0109e\u0125a man\u011Da\u0135o kun spicoj.\u201D Switch to <b>OpenType</b>, <b>Languages</b>, or <b>Repertoire &amp; Info</b> above for full Hyperglot inspection.</p>
      <div class="fp-book-fn">1. Specimen rendered directly from <code>${escapeHTML(fi.fileName)}</code> (${escapeHTML(fi.format)}${fi.glyphCount ? `, ${fi.glyphCount.toLocaleString()} glyphs` : ''}, ${fi.unitsPerEm || 1000} UPM).</div>
    </article>

    <div class="font-controls" style="margin-top:6px">
      <label>Live Sample
        <select id="fp-preset" class="reader-select">
          ${FONT_BOOK_PRESETS.map((p) => `<option value="${p.id}" ${fs.preset === p.id ? 'selected' : ''}>${escapeHTML(p.label)}</option>`).join('')}
        </select>
      </label>
      <button type="button" class="small-btn" id="fp-web-custom" title="Load any offline World English Bible passage">\uD83D\uDCDC Custom WEB Verse\u2026</button>
      <label>Specimen Size <input type="range" id="fp-spec-size" min="14" max="96" value="${fs.specimenSize}"/> <span id="fp-spec-size-v">${fs.specimenSize}px</span></label>
    </div>
    <textarea id="fp-text" class="font-sample-input" rows="2" spellcheck="false">${escapeHTML(fs.text)}</textarea>
    <div class="font-specimen" id="fp-main" data-fp-live="1" style="${previewStyle()};font-size:${fs.specimenSize}px;line-height:1.35">${escapeHTML(fs.text).replace(/\n/g, '<br>')}</div>
    <div class="reader-toc-head">Type Waterfall</div>
    <div class="font-waterfall">
      ${[12, 14, 16, 18, 22, 28, 36, 48, 64].map((px) => `
        <div class="font-wf-row"><span class="font-wf-size">${px}px</span><span class="font-wf-line" data-fp-live="1" style="${previewStyle()};font-size:${px}px;line-height:1.3">${escapeHTML(fs.text.split('\n')[0].slice(0, 72))}</span></div>
      `).join('')}
    </div>
  `;

  const opentypeHTML = () => {
    const detected = fi.features || [];
    const featuredTags = Array.from(new Set([
      ...detected.filter((t) => OT_FEATURE_META[t]),
      ...['liga', 'dlig', 'smcp', 'c2sc', 'onum', 'lnum', 'tnum', 'pnum', 'frac', 'sups', 'subs', 'zero', 'kern', 'case'],
    ]));
    const otherTags = detected.filter((t) => !OT_FEATURE_META[t]);

    return `
      <div class="font-controls">
        <strong style="font-size:12.5px">Hyperglot-Style OpenType Feature Showcase</strong>
        <span class="lib-val-pill clean">${detected.length} GSUB/GPOS table tag(s) detected</span>
        <input type="text" id="fp-ot-custom" value="${escapeHTML(fs.otCustomText)}" placeholder="Optional custom test text across all features\u2026" style="flex:1;min-width:220px;background:var(--bg-input);color:var(--fg-strong);border:1px solid var(--border-strong);border-radius:4px;padding:4px 8px;font-size:12px"/>
      </div>
      <div class="fp-ot-grid">
        ${featuredTags.map((tag) => {
          const meta = OT_FEATURE_META[tag] || { name: tag, sample: 'Aa Bb Cc fi fl 0123456789' };
          const present = detected.includes(tag);
          const sample = fs.otCustomText.trim() || meta.sample;
          return `
            <div class="fp-ot-card" style="${present ? '' : 'opacity:0.65'}">
              <div class="fp-ot-head">
                <span><span class="fp-ot-tag">${escapeHTML(tag)}</span> <strong>${escapeHTML(meta.name)}</strong></span>
                <span class="lib-val-pill ${present ? 'clean' : 'muted'}" style="font-size:10px">${present ? 'In Font' : 'Not Declared'}</span>
              </div>
              <div class="fp-ot-compare">
                <div class="fp-ot-col">
                  <div class="fp-ot-lbl">Off (&quot;${escapeHTML(tag)}&quot; 0)</div>
                  <div class="fp-ot-sample" data-fp-live="1" style="${previewStyle([`"${tag}" 0`])}">${escapeHTML(sample)}</div>
                </div>
                <div class="fp-ot-col fp-ot-col-on">
                  <div class="fp-ot-lbl">On (&quot;${escapeHTML(tag)}&quot; 1)</div>
                  <div class="fp-ot-sample" data-fp-live="1" style="${previewStyle([`"${tag}" 1`])}">${escapeHTML(sample)}</div>
                </div>
              </div>
            </div>
          `;
        }).join('')}
      </div>
      ${otherTags.length ? `
        <div class="reader-toc-head" style="margin-top:16px">Additional Declared OpenType Tags (${otherTags.length})</div>
        <div class="font-feature-list" style="margin-top:6px">${otherTags.map((t) => `<span class="lib-val-pill muted">${escapeHTML(t)}</span>`).join(' ')}</div>
      ` : ''}
    `;
  };

  const languagesHTML = () => {
    const cov = fi.coverage;
    if (!cov || !cov.languages) {
      return `
        <div class="mini-card" style="max-width:560px;margin:20px auto;padding:18px">
          <strong>Language Coverage Analysis Unavailable</strong>
          <p class="mini-card-sub" style="margin-top:6px">SFNT <code>cmap</code> coverage inspection supports <code>.ttf</code>, <code>.otf</code>, and <code>.woff</code> fonts (WOFF2 uses Brotli-compressed glyph tables). Open the source <code>.ttf</code> or <code>.otf</code> for full Hyperglot language analysis.</p>
        </div>
      `;
    }
    const scripts = Array.from(new Set(cov.languages.map((l) => l.script)));
    const q = (fs.langQuery || '').trim().toLowerCase();
    const filtered = cov.languages.filter((l) => {
      if (fs.langStatusFilter !== 'all' && l.status !== fs.langStatusFilter) return false;
      if (fs.langScriptFilter !== 'all' && l.script !== fs.langScriptFilter) return false;
      if (q && !`${l.name} ${l.nativeName} ${l.code} ${l.script}`.toLowerCase().includes(q)) return false;
      return true;
    });
    const unsupportedCount = cov.totalLanguages - cov.supportedCount - cov.partialCount;

    return `
      <div class="fp-lang-summary">
        <span class="lib-val-pill clean">\u2713 ${cov.supportedCount} Supported</span>
        <span class="lib-val-pill warn">\u25D0 ${cov.partialCount} Partial</span>
        <span class="lib-val-pill muted">${unsupportedCount} Unsupported</span>
        <span class="mini-card-sub">${cov.totalMapped.toLocaleString()} mapped Unicode codepoints \u00B7 ${cov.totalGlyphs.toLocaleString()} glyphs</span>
      </div>
      <div class="font-controls">
        <div class="seg-group">
          ${[['all', 'All'], ['supported', 'Supported'], ['partial', 'Partial'], ['unsupported', 'Unsupported']].map(([k, lbl]) => `
            <button type="button" class="seg-btn ${fs.langStatusFilter === k ? 'active' : ''}" data-lang-status="${k}">${lbl}</button>
          `).join('')}
        </div>
        <select id="fp-lang-script" class="reader-select">
          <option value="all" ${fs.langScriptFilter === 'all' ? 'selected' : ''}>All Scripts</option>
          ${scripts.map((s) => `<option value="${escapeHTML(s)}" ${fs.langScriptFilter === s ? 'selected' : ''}>${escapeHTML(s)}</option>`).join('')}
        </select>
        <input type="text" id="fp-lang-search" value="${escapeHTML(fs.langQuery)}" placeholder="Filter language (Welsh, Maltese, Norwegian, Koine\u2026)" style="flex:1;min-width:200px;background:var(--bg-input);color:var(--fg-strong);border:1px solid var(--border-strong);border-radius:4px;padding:4px 8px;font-size:12px"/>
      </div>
      <div class="fp-lang-grid">
        ${filtered.map((l) => {
          const cls = l.status === 'supported' ? 'is-supported' : l.status === 'partial' ? 'is-partial' : 'is-missing';
          const pillCls = l.status === 'supported' ? 'clean' : l.status === 'partial' ? 'warn' : 'muted';
          const pangram = l.pangram || l.sample || '';
          return `
            <div class="fp-lang-card ${cls}">
              <div class="fp-ot-head">
                <span><strong>${escapeHTML(l.name)}</strong> <span class="mini-card-sub">(${escapeHTML(l.nativeName)} \u00B7 ${escapeHTML(l.code)})</span></span>
                <span class="lib-val-pill ${pillCls}" style="font-size:10px">${l.coveragePct}%</span>
              </div>
              <div class="fp-lang-bar"><i style="width:${l.coveragePct}%"></i></div>
              <div class="fp-lang-sample" data-fp-live="1" style="${previewStyle()}">${escapeHTML(pangram)}</div>
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
                <span class="mini-card-sub">${escapeHTML(l.script)} \u00B7 ${l.coveredCount}/${l.totalBase} base chars</span>
                <button type="button" class="small-btn" data-use-pangram="${escapeHTML(pangram)}" style="font-size:10px;padding:1px 6px" title="Send this language pangram to Specimen &amp; Waterfall">Test in Specimen</button>
              </div>
              ${l.missingChars ? `<div class="fp-lang-missing">Missing: ${escapeHTML(l.missingChars)}</div>` : ''}
            </div>
          `;
        }).join('') || '<div class="mini-card-sub" style="padding:12px">No languages match the current filter.</div>'}
      </div>
    `;
  };

  const unicodeBlocksHTML = () => {
    const cov = fi.coverage;
    if (!cov || !cov.blocks || !cov.blocks.length) {
      return `
        <div class="mini-card" style="max-width:560px;margin:20px auto;padding:18px">
          <strong>Unicode Block Coverage Unavailable</strong>
          <p class="mini-card-sub" style="margin-top:6px">SFNT <code>cmap</code> block inspection supports <code>.ttf</code>, <code>.otf</code>, and <code>.woff</code> fonts (WOFF2 uses Brotli-compressed glyph tables). Open the source <code>.ttf</code> or <code>.otf</code> for full Unicode 15.1 block coverage.</p>
        </div>
      `;
    }
    const allBlocks = cov.blocks;
    const cats = Array.from(new Set(allBlocks.map((b) => b.category)));
    const bf = fs.blockFilter || 'supported';
    const bcat = fs.blockCat || 'all';
    const bq = (fs.blockQuery || '').trim().toLowerCase();

    const completeCnt = allBlocks.filter((b) => b.status === 'complete').length;
    const substantialCnt = allBlocks.filter((b) => b.status === 'substantial').length;
    const partialCnt = allBlocks.filter((b) => b.status === 'partial').length;
    const supportedCnt = allBlocks.filter((b) => b.covered > 0).length;
    const noneCnt = allBlocks.length - supportedCnt;

    const filtered = allBlocks.filter((b) => {
      if (bf === 'supported' && b.covered <= 0) return false;
      if (bf === 'complete' && b.status !== 'complete') return false;
      if (bf === 'substantial' && b.status !== 'substantial') return false;
      if (bf === 'partial' && b.status !== 'partial') return false;
      if (bf === 'none' && b.status !== 'none') return false;
      if (bcat !== 'all' && b.category !== bcat) return false;
      if (bq && !`${b.name} ${b.category} ${b.startHex} ${b.endHex}`.toLowerCase().includes(bq)) return false;
      return true;
    });

    return `
      <div class="fp-lang-summary">
        <span class="lib-val-pill clean">\u2713 ${supportedCnt}/${allBlocks.length} Blocks Supported</span>
        <span class="lib-val-pill clean">\u2605 ${completeCnt} Complete (100%)</span>
        <span class="lib-val-pill warn">\u25D0 ${substantialCnt} Substantial (70\u201399%)</span>
        <span class="lib-val-pill muted">${partialCnt} Partial \u00B7 ${noneCnt} Empty</span>
        <span class="mini-card-sub">${cov.totalMapped.toLocaleString()} mapped codepoints \u00B7 Unicode 15.1</span>
      </div>
      <div class="font-controls">
        <div class="seg-group">
          ${[
            ['supported', `Supported (${supportedCnt})`],
            ['complete', `100% (${completeCnt})`],
            ['substantial', `70\u201399% (${substantialCnt})`],
            ['partial', `1\u201369% (${partialCnt})`],
            ['all', `All (${allBlocks.length})`],
          ].map(([k, lbl]) => `
            <button type="button" class="seg-btn ${bf === k ? 'active' : ''}" data-block-filter="${k}">${lbl}</button>
          `).join('')}
        </div>
        <select id="fp-block-cat" class="reader-select">
          <option value="all" ${bcat === 'all' ? 'selected' : ''}>All Categories</option>
          ${cats.map((c) => `<option value="${escapeHTML(c)}" ${bcat === c ? 'selected' : ''}>${escapeHTML(c)}</option>`).join('')}
        </select>
        <input type="text" id="fp-block-search" value="${escapeHTML(fs.blockQuery || '')}" placeholder="Filter block or hex range (Greek, Cyrillic, Math, U+0100, Dingbats\u2026)" style="flex:1;min-width:210px;background:var(--bg-input);color:var(--fg-strong);border:1px solid var(--border-strong);border-radius:4px;padding:4px 8px;font-size:12px"/>
      </div>
      <div class="fp-blocks-grid">
        ${filtered.map((b) => {
          const stCls = b.status === 'complete' ? 'is-complete'
            : b.status === 'substantial' ? 'is-substantial'
            : b.status === 'partial' ? 'is-partial' : 'is-none';
          const pillCls = b.status === 'complete' ? 'clean'
            : b.status === 'substantial' ? 'clean'
            : b.status === 'partial' ? 'warn' : 'muted';
          const stLabel = b.status === 'complete' ? 'Complete \u00B7 100%'
            : b.status === 'substantial' ? `Substantial \u00B7 ${b.pct}%`
            : b.status === 'partial' ? `Partial \u00B7 ${b.pct}%` : '0%';
          const sampleChars = b.sample ? Array.from(b.sample) : [];
          return `
            <div class="fp-block-card ${stCls}">
              <div class="fp-ot-head">
                <span class="fp-block-title"><strong>${escapeHTML(b.name)}</strong></span>
                <span class="lib-val-pill ${pillCls}" style="font-size:10px;white-space:nowrap">${stLabel}</span>
              </div>
              <div class="fp-block-meta">
                <code class="fp-block-range">${escapeHTML(b.startHex)}\u2013${escapeHTML(b.endHex)}</code>
                <span class="mini-card-sub">${escapeHTML(b.category)}</span>
                <span class="fp-block-count">${b.covered.toLocaleString()} / ${b.total.toLocaleString()}</span>
              </div>
              <div class="fp-lang-bar fp-block-bar"><i style="width:${b.pct}%"></i></div>
              ${sampleChars.length ? `
                <div class="fp-block-sample" data-fp-live="1" style="${previewStyle()}" title="Click any glyph to copy to clipboard">
                  ${sampleChars.map((ch) => `<button type="button" class="fp-block-glyph" data-copy-glyph="${escapeHTML(ch)}" title="Copy ${escapeHTML(ch)} (U+${(ch.codePointAt(0) || 0).toString(16).toUpperCase().padStart(4, '0')})">${escapeHTML(ch)}</button>`).join('')}
                </div>
              ` : '<div class="mini-card-sub" style="opacity:0.6;font-size:11px">No mapped glyphs in this block</div>'}
            </div>
          `;
        }).join('') || '<div class="mini-card-sub" style="padding:12px">No Unicode blocks match the current filter.</div>'}
      </div>
    `;
  };

  const metaRows = [
    ['Family', fi.family], ['Style', fi.subfamily], ['Full Name', fi.fullName], ['PostScript Name', fi.postScriptName],
    ['Format', fi.format], ['MIME Type', fi.mimeType], ['Version', fi.version], ['Designer', fi.designer],
    ['Manufacturer', fi.manufacturer], ['Copyright', fi.copyright], ['License', fi.license], ['License URL', fi.licenseUrl],
    ['Glyph Count', fi.glyphCount ? fi.glyphCount.toLocaleString() : ''], ['Units per Em', fi.unitsPerEm],
    ['Weight Class', fi.weightClass], ['Italic', fi.isItalic ? 'Yes' : 'No'], ['Monospaced', fi.isMonospace ? 'Yes' : 'No'],
    ['Variable Font', fi.isVariable ? `Yes (${fi.axes.length} axes)` : 'No'], ['SFNT Tables', fi.tableCount || ''],
    ['File Size', fmtBytes(fi.sizeBytes)], ['File Path', fi.filePath],
  ].filter(([, v]) => v !== '' && v !== undefined && v !== null);

  const repertoireAndInfoHTML = () => `
    <div class="font-glyph-detail">
      <div class="font-glyph-big" data-fp-live="1" style="${previewStyle()}">${escapeHTML(fs.glyph)}</div>
      <div>
        <div style="font-size:14px;font-weight:600">U+${(fs.glyph.codePointAt(0) || 0).toString(16).toUpperCase().padStart(4, '0')} \u00B7 ${escapeHTML(fs.glyph)}</div>
        <div class="mini-card-sub">Click any glyph below to inspect and copy it to your clipboard</div>
      </div>
    </div>
    ${GLYPH_GROUPS.map(([label, chars]) => `
      <div class="reader-toc-head">${escapeHTML(label)}</div>
      <div class="font-glyph-grid">
        ${Array.from(chars).map((ch) => `<button type="button" class="font-glyph-cell ${ch === fs.glyph ? 'active' : ''}" data-glyph="${escapeHTML(ch)}" data-fp-live="1" style="${previewStyle()}">${escapeHTML(ch)}</button>`).join('')}
      </div>
    `).join('')}
    <div class="reader-toc-head" style="margin-top:18px">Font Metadata &amp; Tables</div>
    <table class="lib-meta-table font-meta-table">
      ${metaRows.map(([k, v]) => `<tr><td>${escapeHTML(k)}</td><td>${escapeHTML(String(v))}</td></tr>`).join('')}
    </table>
    ${(fi.axes || []).length ? `
      <div class="reader-toc-head">Variable Axes</div>
      <table class="lib-meta-table">
        ${fi.axes.map((a) => `<tr><td>${escapeHTML(a.tag)}</td><td>${a.min} \u2013 ${a.max} (default ${a.default})</td></tr>`).join('')}
      </table>` : ''}
    <div class="reader-toc-head">Exportable @font-face CSS</div>
    <pre class="font-css-block" id="fp-css">${escapeHTML(buildFontFaceCSS(fi, true))}</pre>
  `;

  const covPill = fi.coverage ? `<span class="lib-val-pill muted" title="Hyperglot language coverage">${fi.coverage.supportedCount}/${fi.coverage.totalLanguages} langs</span>` : '';
  const loadPillClass = fontEntry.status === 'loaded' ? 'clean' : fontEntry.status === 'error' ? 'err' : 'muted';
  const loadPillText = fontEntry.status === 'loaded' ? '\u2713 Loaded' : fontEntry.status === 'error' ? `\u26A0 ${fontEntry.error.slice(0, 36)}` : 'Loading\u2026';

  container.className = 'special-tab-view reader-shell';
  container.innerHTML = `
    <div class="reader-toolbar">
      <div class="reader-tb-group">
        <span class="reader-book-title" title="${escapeHTML(fi.filePath)}">${escapeHTML(fi.family || fi.fileName)}</span>
        <span class="reader-book-sub">${escapeHTML(fi.subfamily || '')} \u00B7 ${escapeHTML(fi.format)}${fi.glyphCount ? ` \u00B7 ${fi.glyphCount.toLocaleString()} glyphs` : ''}${fi.isVariable ? ' \u00B7 Variable' : ''}</span>
        <span id="fp-load-pill" class="lib-val-pill ${loadPillClass}" title="${escapeHTML(fontEntry.error || `${fi.format} (${fi.mimeType})`)}">${escapeHTML(loadPillText)}</span>
        ${covPill}
      </div>
      <div class="reader-tb-group">
        <div class="seg-group" title="Font Previewer Modes">
          <button class="seg-btn ${fs.sub === 'book' ? 'active' : ''}" data-fsub="book">Book &amp; Specimen</button>
          <button class="seg-btn ${fs.sub === 'opentype' ? 'active' : ''}" data-fsub="opentype">OpenType (${(fi.features || []).length})</button>
          <button class="seg-btn ${fs.sub === 'languages' ? 'active' : ''}" data-fsub="languages">Languages${fi.coverage ? ` (${fi.coverage.supportedCount})` : ''}</button>
          <button class="seg-btn ${fs.sub === 'blocks' ? 'active' : ''}" data-fsub="blocks">Unicode Blocks${fi.coverage?.supportedBlocks ? ` (${fi.coverage.supportedBlocks}/${fi.coverage.totalBlocks})` : ''}</button>
          <button class="seg-btn ${fs.sub === 'repertoire' ? 'active' : ''}" data-fsub="repertoire">Repertoire &amp; Info</button>
        </div>
        <select id="fp-theme" class="reader-select" title="Specimen Background">
          <option value="light" ${fs.theme === 'light' ? 'selected' : ''}>Paper</option>
          <option value="sepia" ${fs.theme === 'sepia' ? 'selected' : ''}>Sepia</option>
          <option value="dark" ${fs.theme === 'dark' ? 'selected' : ''}>Dark</option>
        </select>
        <button class="small-btn" id="fp-copy-css" title="Copy @font-face CSS">Copy @font-face</button>
        <button class="small-btn" id="fp-add-license" title="Add to the Font Licensing Manager">+ Licence</button>
      </div>
    </div>
    <div class="font-stage font-theme-${fs.theme}">
      ${fs.sub === 'book' ? bookAndSpecimenHTML()
        : fs.sub === 'opentype' ? opentypeHTML()
        : fs.sub === 'languages' ? languagesHTML()
        : fs.sub === 'blocks' ? unicodeBlocksHTML()
        : repertoireAndInfoHTML()}
    </div>
  `;

  const rerender = () => renderFontPreviewTab(container, tab, hooks);
  container.querySelectorAll('[data-fsub]').forEach((b) => b.addEventListener('click', () => { fs.sub = b.dataset.fsub; rerender(); }));
  container.querySelector('#fp-theme').addEventListener('change', (e) => { fs.theme = e.target.value; rerender(); });
  container.querySelector('#fp-copy-css').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(buildFontFaceCSS(fi, true)); hooks.toast('Copied @font-face CSS'); } catch (_) {}
  });
  container.querySelector('#fp-add-license').addEventListener('click', async () => {
    try {
      const wAx = (fi.axes || []).find((a) => a.tag === 'wght');
      await api.addFontLicense({
        family: fi.family || fi.fileName,
        weights: wAx ? `${Math.round(wAx.min)}\u2013${Math.round(wAx.max)}` : String(fi.weightClass || 400),
        styles: fi.isItalic ? 'Italic' : 'Regular',
        licenseType: (fi.license || '').slice(0, 60) || 'Unknown \u2014 verify before embedding',
        ebookAllowed: true,
        printAllowed: true,
        webAllowed: true,
        licensedUsers: 1,
        notes: [fi.copyright, fi.licenseUrl].filter(Boolean).join(' \u00B7 '),
      });
      hooks.toast(`Added "${fi.family}" to the Font Licensing Manager`);
    } catch (err) {
      hooks.toast(`Could not add font licence: ${err}`);
    }
  });

  if (fs.sub === 'book') {
    const live = () => {
      const bp = container.querySelector('#fp-book-page');
      if (bp) bp.setAttribute('style', `${previewStyle()};font-size:${fs.size}px;line-height:${fs.lineHeight}`);
      const main = container.querySelector('#fp-main');
      if (main) main.setAttribute('style', `${previewStyle()};font-size:${fs.specimenSize}px;line-height:1.35`);
      container.querySelectorAll('.font-wf-line').forEach((el) => {
        const px = el.parentElement.querySelector('.font-wf-size').textContent;
        el.setAttribute('style', `${previewStyle()};font-size:${parseInt(px, 10)}px;line-height:1.3`);
      });
    };
    const bind = (id, apply, label) => {
      const el = container.querySelector(id);
      if (!el) return;
      el.addEventListener('input', () => {
        apply(el.value);
        const out = container.querySelector(`${id}-v`);
        if (out) out.textContent = label(el.value);
        live();
      });
    };
    const loadWEBPassageSample = async (ref) => {
      try {
        const res = await api.lookupWEBPassage(ref);
        if (res && res.verses && res.verses.length) {
          fs.text = `${res.reference} (World English Bible)\n` + res.verses.map((v) => `${v.verse} ${v.text}`).join(' ');
          rerender();
        } else {
          hooks.toast?.(`No offline WEB passage found for "${ref}"`);
        }
      } catch (err) {
        hooks.toast?.(`WEB Bible sample failed: ${err}`);
      }
    };
    container.querySelector('#fp-preset')?.addEventListener('change', async (e) => {
      fs.preset = e.target.value;
      const chosen = FONT_BOOK_PRESETS.find((p) => p.id === fs.preset);
      if (!chosen) return;
      if (chosen.webRef) await loadWEBPassageSample(chosen.webRef);
      else if (chosen.text) { fs.text = chosen.text; rerender(); }
    });
    container.querySelector('#fp-web-custom')?.addEventListener('click', async () => {
      const ref = window.prompt('Enter any World English Bible reference (e.g. Isaiah 40:28-31, Romans 8:31-39, Judges 5:25):', 'Psalms 23:1-6');
      if (ref && ref.trim()) await loadWEBPassageSample(ref.trim());
    });
    bind('#fp-size', (v) => { fs.size = Number(v); }, (v) => `${v}px`);
    bind('#fp-spec-size', (v) => { fs.specimenSize = Number(v); }, (v) => `${v}px`);
    bind('#fp-weight', (v) => { fs.weight = Number(v); }, (v) => v);
    bind('#fp-lh', (v) => { fs.lineHeight = Number(v); }, (v) => v);
    bind('#fp-track', (v) => { fs.tracking = Number(v); }, (v) => `${v}em`);
    container.querySelectorAll('[data-axis]').forEach((el) => {
      el.addEventListener('input', () => { fs.axisVals[el.dataset.axis] = Number(el.value); live(); });
    });
    container.querySelectorAll('[data-feature]').forEach((b) => {
      b.addEventListener('click', () => {
        fs.features[b.dataset.feature] = !fs.features[b.dataset.feature];
        b.classList.toggle('active-btn', fs.features[b.dataset.feature]);
        live();
      });
    });
    container.querySelector('#fp-text')?.addEventListener('input', (e) => {
      fs.text = e.target.value;
      const main = container.querySelector('#fp-main');
      if (main) main.innerHTML = escapeHTML(fs.text).replace(/\n/g, '<br>');
      const first = fs.text.split('\n')[0].slice(0, 72);
      container.querySelectorAll('.font-wf-line').forEach((el) => { el.textContent = first; });
    });
  } else if (fs.sub === 'opentype') {
    container.querySelector('#fp-ot-custom')?.addEventListener('input', (e) => {
      fs.otCustomText = e.target.value;
      const val = fs.otCustomText.trim();
      container.querySelectorAll('.fp-ot-card').forEach((card) => {
        const tag = card.querySelector('.fp-ot-tag')?.textContent || '';
        const fallback = OT_FEATURE_META[tag]?.sample || 'Aa Bb Cc fi fl 0123456789';
        card.querySelectorAll('.fp-ot-sample').forEach((s) => { s.textContent = val || fallback; });
      });
    });
  } else if (fs.sub === 'languages') {
    container.querySelectorAll('[data-lang-status]').forEach((b) => {
      b.addEventListener('click', () => { fs.langStatusFilter = b.dataset.langStatus; rerender(); });
    });
    container.querySelector('#fp-lang-script')?.addEventListener('change', (e) => {
      fs.langScriptFilter = e.target.value;
      rerender();
    });
    container.querySelector('#fp-lang-search')?.addEventListener('input', (e) => {
      fs.langQuery = e.target.value;
      const pos = e.target.selectionStart || 0;
      rerender();
      const inp = container.querySelector('#fp-lang-search');
      if (inp) { inp.focus(); inp.setSelectionRange(pos, pos); }
    });
    container.querySelectorAll('[data-use-pangram]').forEach((b) => {
      b.addEventListener('click', () => {
        fs.text = b.dataset.usePangram || fs.text;
        fs.sub = 'book';
        rerender();
      });
    });
  } else if (fs.sub === 'blocks') {
    container.querySelectorAll('[data-block-filter]').forEach((b) => {
      b.addEventListener('click', () => { fs.blockFilter = b.dataset.blockFilter; rerender(); });
    });
    container.querySelector('#fp-block-cat')?.addEventListener('change', (e) => {
      fs.blockCat = e.target.value;
      rerender();
    });
    container.querySelector('#fp-block-search')?.addEventListener('input', (e) => {
      fs.blockQuery = e.target.value;
      const pos = e.target.selectionStart || 0;
      rerender();
      const inp = container.querySelector('#fp-block-search');
      if (inp) { inp.focus(); inp.setSelectionRange(pos, pos); }
    });
    container.querySelectorAll('[data-copy-glyph]').forEach((b) => {
      b.addEventListener('click', async () => {
        const ch = b.dataset.copyGlyph || '';
        if (!ch) return;
        const cp = (ch.codePointAt(0) || 0).toString(16).toUpperCase().padStart(4, '0');
        try { await navigator.clipboard.writeText(ch); } catch (_) {}
        hooks.toast?.(`Copied “${ch}” (U+${cp})`);
      });
    });
  } else if (fs.sub === 'repertoire') {
    container.querySelectorAll('[data-glyph]').forEach((b) => {
      b.addEventListener('click', async () => {
        fs.glyph = b.dataset.glyph;
        try { await navigator.clipboard.writeText(fs.glyph); } catch (_) {}
        hooks.toast?.(`Copied glyph "${fs.glyph}"`);
        rerender();
      });
    });
  }
}

// =============================================================================
// 2. IMAGE PREVIEWER
// =============================================================================
function fmtBytes(n) {
  if (!n) return '0 B';
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  if (n < 1024 * 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(2)} MB`;
  return `${(n / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

export function renderImagePreviewTab(container, tab, hooks) {
  const ii = tab.imageInfo;
  if (!ii) {
    container.innerHTML = '<div class="empty-state">No image loaded.</div>';
    return;
  }
  if (!tab.imageState) {
    tab.imageState = {
      // Only show checkerboard by default for images with transparency (PNG/WebP/GIF with alpha); opaque JPGs use clean Dark backdrop!
      backdrop: ii.hasAlpha ? 'checker' : 'dark',
      zoom: 'fit',
      crisp: false,
      paused: false,
      editOpen: false,
      siblings: null,
      siblingIdx: -1,
      cropX: 0,
      cropY: 0,
      cropW: ii.width || 0,
      cropH: ii.height || 0,
      cropRatio: 'free', // 'free' | '1:1' | '5:8' | '6:9' | '2:3' | '16:9'
      resizeW: ii.width || 0,
      resizeH: ii.height || 0,
      lockAspect: true,
      outFmt: '',
      quality: 88,
      tempResult: null,
      testXHTMLPath: '',
      testXHTMLHtml: '',
    };
  }
  const st = tab.imageState;
  const canRasterEdit = ['PNG', 'JPEG', 'JPG', 'GIF'].includes((ii.format || '').toUpperCase());
  const srcForTag = String(tab.srcPath || ii.fileName).replace(/^OEBPS\//, '');

  const pills = [
    ii.format + (ii.codecInfo ? ` \u00B7 ${ii.codecInfo}` : ''),
    ii.width && ii.height ? `${ii.width} \u00D7 ${ii.height} px` : '',
    ii.hasAlpha ? 'Alpha / Transparency' : '',
    ii.isAnimated ? `Animated \u00B7 ${ii.frameCount} frames` : '',
  ].filter(Boolean);

  const propRows = [
    ['Format', ii.format], ['Codec', ii.codecInfo], ['MIME Type', ii.mimeType],
    ['Dimensions', ii.width ? `${ii.width} \u00D7 ${ii.height} px` : ''], ['Aspect Ratio', ii.aspectRatio],
    ['Megapixels', ii.megapixels], ['File Size', fmtBytes(ii.sizeBytes)], ['Resolution', ii.dpi],
    ['Colour', ii.colorInfo], ['Transparency', ii.hasAlpha ? 'Yes (alpha channel / transparent index)' : 'No'],
    ['Animation', ii.isAnimated ? `Yes \u2014 ${ii.frameCount} frames` : (ii.frameCount > 1 ? `${ii.frameCount} sizes` : 'No')],
    ['File', ii.filePath],
  ].filter(([, v]) => v);

  container.className = 'special-tab-view reader-shell';
  container.innerHTML = `
    <div class="reader-toolbar">
      <div class="reader-tb-group">
        <div class="seg-group" title="Navigate Folder Images (← / → Arrow Keys like Windows 11 Photos)">
          <button class="seg-btn" id="ip-prev-img" title="Previous Image (←)">◀</button>
          <span class="seg-btn" id="ip-img-pos" style="cursor:default;opacity:0.85">${st.siblings && st.siblingIdx >= 0 ? `${st.siblingIdx + 1} / ${st.siblings.length}` : '1 / 1'}</span>
          <button class="seg-btn" id="ip-next-img" title="Next Image (→)">▶</button>
        </div>
        <span class="reader-book-title" title="${escapeHTML(ii.filePath)}">${escapeHTML(ii.fileName)}</span>
        ${pills.map((p) => `<span class="lib-val-pill muted">${escapeHTML(p)}</span>`).join('')}
      </div>
      <div class="reader-tb-group">
        <select id="ip-backdrop" class="reader-select" title="Backdrop (shows PNG / WebP / GIF transparency)">
          <option value="checker" ${st.backdrop === 'checker' ? 'selected' : ''}>Checkerboard</option>
          <option value="dark" ${st.backdrop === 'dark' ? 'selected' : ''}>Dark</option>
          <option value="light" ${st.backdrop === 'light' ? 'selected' : ''}>Light</option>
          <option value="white" ${st.backdrop === 'white' ? 'selected' : ''}>White</option>
        </select>
        <div class="seg-group" title="Zoom (click value to type exact % · Ctrl+0 / Cmd+0 resets)">
          <button class="seg-btn" id="ip-zoom-out">\u2212</button>
          <button class="seg-btn ${st.zoom === 'fit' ? 'active' : ''}" id="ip-zoom-fit" title="Click to type exact zoom %"><span id="ip-zoom-label">${st.zoom === 'fit' ? 'Fit' : `${st.zoom}%`}</span></button>
          <button class="seg-btn" id="ip-zoom-in">+</button>
          <button class="seg-btn" id="ip-zoom-reset100" title="Reset Zoom to 100% (Ctrl+0 / Cmd+0)">↺</button>
        </div>
        <button class="small-btn ${st.crisp ? 'active-btn' : ''}" id="ip-crisp" title="Nearest-neighbour scaling for pixel art">Pixel Crisp</button>
        ${canRasterEdit ? `<button class="small-btn ${st.editOpen ? 'active-btn' : ''}" id="ip-edit-toggle" title="Quick Resize, Crop &amp; Test in XHTML before saving">✂ Resize / Crop</button>` : ''}
        <select id="ip-ocr-lang" class="reader-select" title="OCR Language" style="max-width:128px">${renderOCRLangOptionsHTML(st.ocrLang || 'eng')}</select>
        <button class="small-btn" id="ip-ocr-btn" title="Run Offline OCR (Windows Built-in WinRT / Tesseract) on this image">🔍 OCR</button>
        ${ii.isAnimated ? `<button class="small-btn" id="ip-pause">${st.paused ? '\u25B6 Play' : '\u23F8 Pause'}</button>` : ''}
        <button class="small-btn" id="ip-copy-tag" title="Copy an EPUB-ready <img> tag">Copy &lt;img&gt;</button>
      </div>
    </div>
    <div class="reader-body">
      <div class="image-stage backdrop-${st.backdrop}" id="ip-stage">
        <div class="image-canvas-host" id="ip-host"></div>
      </div>
      ${st.testXHTMLHtml ? `
        <div class="image-xhtml-test-pane">
          <div class="reader-toc-head" style="display:flex;align-items:center;justify-content:space-between">
            <span>Temp XHTML Preview (${escapeHTML(st.testXHTMLPath)})</span>
            <button type="button" class="icon-mini" id="ip-close-xhtml-test">×</button>
          </div>
          <iframe id="ip-xhtml-test-frame" sandbox="allow-same-origin" style="flex:1;width:100%;border:none;background:#fff"></iframe>
        </div>
      ` : ''}
      <aside class="lib-inspector image-inspector">
        ${st.editOpen && canRasterEdit ? `
          <div class="mini-card" style="margin-bottom:10px;border-left:3px solid var(--accent)">
            <div class="mini-card-head">
              <span>✂ Interactive Crop &amp; Resize</span>
              ${st.tempResult ? `<span class="lib-val-pill clean">${st.tempResult.width}×${st.tempResult.height} · ${fmtBytes(st.tempResult.sizeBytes)}</span>` : `<span class="lib-val-pill muted">Drag corner squares</span>`}
            </div>
            <div style="display:flex;gap:4px;flex-wrap:wrap;margin-bottom:7px" title="Crop Box Aspect Ratio Lock">
              ${[
                ['free', 'Free'],
                ['1:1', '1:1'],
                ['5:8', '5:8 Cover'],
                ['6:9', '6:9'],
                ['2:3', '2:3'],
                ['16:9', '16:9'],
              ].map(([id, lbl]) => `<button type="button" class="small-btn ${(st.cropRatio || 'free') === id ? 'active-btn' : ''}" data-crop-ratio="${id}">${lbl}</button>`).join('')}
            </div>
            <div class="field-row">
              <div class="field"><label>Crop X</label><input type="number" id="ipe-cx" min="0" value="${st.cropX}"/></div>
              <div class="field"><label>Crop Y</label><input type="number" id="ipe-cy" min="0" value="${st.cropY}"/></div>
            </div>
            <div class="field-row">
              <div class="field"><label>Crop W</label><input type="number" id="ipe-cw" min="1" value="${st.cropW}"/></div>
              <div class="field"><label>Crop H</label><input type="number" id="ipe-ch" min="1" value="${st.cropH}"/></div>
            </div>
            <div class="field-row">
              <div class="field"><label>Resize W</label><input type="number" id="ipe-rw" min="1" value="${st.resizeW}"/></div>
              <div class="field"><label>Resize H</label><input type="number" id="ipe-rh" min="1" value="${st.resizeH}"/></div>
            </div>
            <label class="check-row"><input type="checkbox" id="ipe-lock" ${st.lockAspect ? 'checked' : ''}/> Lock aspect ratio</label>
            <div class="field-row" style="margin-top:6px">
              <div class="field"><label>Format</label>
                <select id="ipe-fmt">
                  <option value="" ${st.outFmt === '' ? 'selected' : ''}>Keep (${escapeHTML(ii.format)})</option>
                  <option value="png" ${st.outFmt === 'png' ? 'selected' : ''}>PNG</option>
                  <option value="jpeg" ${st.outFmt === 'jpeg' ? 'selected' : ''}>JPEG</option>
                  <option value="gif" ${st.outFmt === 'gif' ? 'selected' : ''}>GIF</option>
                </select>
              </div>
              <div class="field"><label>JPEG Quality</label><input type="number" id="ipe-q" min="10" max="100" value="${st.quality}"/></div>
            </div>
            <div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:8px">
              <button type="button" class="btn btn-primary" style="flex:1" id="ipe-preview">Preview Temp</button>
              <button type="button" class="btn" id="ipe-reset">Reset</button>
            </div>
            ${st.tempResult ? `
              <div class="mini-card-sub" style="margin-top:6px">
                Size: ${fmtBytes(st.tempResult.origSizeBytes)} → <strong>${fmtBytes(st.tempResult.sizeBytes)}</strong>
              </div>
              <div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:6px">
                <button type="button" class="small-btn" id="ipe-test-xhtml" title="Preview this temp edited image inside a project XHTML file before saving">Test in XHTML…</button>
                <button type="button" class="small-btn" id="ipe-save-copy">Save As Copy</button>
                <button type="button" class="small-btn" style="color:var(--error)" id="ipe-overwrite">Overwrite Original</button>
              </div>
            ` : ''}
          </div>
        ` : ''}
        <div class="reader-toc-head" style="margin:-14px -14px 8px">Image Properties</div>
        <table class="lib-meta-table">
          ${propRows.map(([k, v]) => `<tr><td>${escapeHTML(k)}</td><td style="word-break:break-word">${escapeHTML(String(v))}</td></tr>`).join('')}
        </table>
        <div class="reader-toc-head" style="margin:10px -14px 8px">EXIF Metadata</div>
        ${ii.exif && ii.exif.length
          ? `<table class="lib-meta-table">${ii.exif.map((e) => `<tr><td>${escapeHTML(e.tag)}</td><td style="word-break:break-word">${escapeHTML(e.value)}</td></tr>`).join('')}</table>`
          : '<div class="lib-val-pill clean" style="margin-top:4px">\u2713 No EXIF metadata \u2014 privacy-clean for EPUB</div>'}
      </aside>
    </div>
  `;

  const stage = container.querySelector('#ip-stage');
  const host = container.querySelector('#ip-host');
  const img = document.createElement('img');
  img.alt = ii.fileName;
  img.draggable = false;
  img.className = 'image-preview-img';
  img.style.imageRendering = st.crisp ? 'pixelated' : 'auto';
  host.appendChild(img);

  let frozenCanvas = null;
  const target = () => frozenCanvas || img;

  // Interactive 8-Handle Corner-Square Crop Overlay (shown when Crop/Resize panel is open on original image)
  let cropOverlayEl = null;
  let cropBoxEl = null;
  let cropBadgeEl = null;
  const getCropRatioNum = () => {
    const r = st.cropRatio || 'free';
    if (r === '1:1') return 1;
    if (r === '5:8') return 5 / 8;
    if (r === '6:9') return 6 / 9;
    if (r === '2:3') return 2 / 3;
    if (r === '16:9') return 16 / 9;
    return 0;
  };
  const syncCropOverlayPosition = () => {
    if (!cropOverlayEl || !cropBoxEl) return;
    const natW = ii.width || img.naturalWidth || 1;
    const natH = ii.height || img.naturalHeight || 1;
    const dispW = parseFloat(target().style.width) || img.clientWidth || natW;
    const dispH = parseFloat(target().style.height) || img.clientHeight || natH;
    cropOverlayEl.style.width = `${dispW}px`;
    cropOverlayEl.style.height = `${dispH}px`;
    const sx = dispW / natW;
    const sy = dispH / natH;
    const cx = Math.max(0, Math.min(natW - 1, st.cropX || 0));
    const cy = Math.max(0, Math.min(natH - 1, st.cropY || 0));
    const cw = Math.max(1, Math.min(natW - cx, st.cropW || natW));
    const ch = Math.max(1, Math.min(natH - cy, st.cropH || natH));
    cropBoxEl.style.left = `${(cx * sx).toFixed(1)}px`;
    cropBoxEl.style.top = `${(cy * sy).toFixed(1)}px`;
    cropBoxEl.style.width = `${Math.max(12, cw * sx).toFixed(1)}px`;
    cropBoxEl.style.height = `${Math.max(12, ch * sy).toFixed(1)}px`;
    if (cropBadgeEl) cropBadgeEl.textContent = `${Math.round(cw)} × ${Math.round(ch)} px`;
  };

  if (st.editOpen && canRasterEdit && !st.tempResult) {
    host.style.position = 'relative';
    cropOverlayEl = document.createElement('div');
    cropOverlayEl.className = 'ip-crop-overlay';
    cropOverlayEl.innerHTML = `
      <div class="ip-crop-box" id="ip-crop-box">
        <div class="ip-crop-grid"></div>
        <div class="ip-crop-badge" id="ip-crop-badge"></div>
        <div class="ip-crop-handle ip-h-nw" data-ch="nw" title="Drag top-left corner"></div>
        <div class="ip-crop-handle ip-h-ne" data-ch="ne" title="Drag top-right corner"></div>
        <div class="ip-crop-handle ip-h-sw" data-ch="sw" title="Drag bottom-left corner"></div>
        <div class="ip-crop-handle ip-h-se" data-ch="se" title="Drag bottom-right corner"></div>
        <div class="ip-crop-handle ip-h-n"  data-ch="n"  title="Drag top edge"></div>
        <div class="ip-crop-handle ip-h-s"  data-ch="s"  title="Drag bottom edge"></div>
        <div class="ip-crop-handle ip-h-w"  data-ch="w"  title="Drag left edge"></div>
        <div class="ip-crop-handle ip-h-e"  data-ch="e"  title="Drag right edge"></div>
      </div>
    `;
    host.appendChild(cropOverlayEl);
    cropBoxEl = cropOverlayEl.querySelector('#ip-crop-box');
    cropBadgeEl = cropOverlayEl.querySelector('#ip-crop-badge');

    const updateCropInputs = () => {
      const setV = (id, v) => { const el = container.querySelector(id); if (el) el.value = String(Math.round(v)); };
      setV('#ipe-cx', st.cropX);
      setV('#ipe-cy', st.cropY);
      setV('#ipe-cw', st.cropW);
      setV('#ipe-ch', st.cropH);
      st.resizeW = Math.round(st.cropW);
      st.resizeH = Math.round(st.cropH);
      setV('#ipe-rw', st.resizeW);
      setV('#ipe-rh', st.resizeH);
      syncCropOverlayPosition();
    };

    const startCropDrag = (e, mode) => {
      e.preventDefault();
      e.stopPropagation();
      const natW = ii.width || img.naturalWidth || 1;
      const natH = ii.height || img.naturalHeight || 1;
      const dispW = parseFloat(target().style.width) || img.clientWidth || natW;
      const dispH = parseFloat(target().style.height) || img.clientHeight || natH;
      const pxPerDispX = natW / Math.max(1, dispW);
      const pxPerDispY = natH / Math.max(1, dispH);
      const startX = e.clientX;
      const startY = e.clientY;
      const orig = { x: st.cropX, y: st.cropY, w: st.cropW, h: st.cropH };
      const ratio = getCropRatioNum();
      const minSize = 16;

      const onMove = (ev) => {
        const dx = (ev.clientX - startX) * pxPerDispX;
        const dy = (ev.clientY - startY) * pxPerDispY;
        let x = orig.x, y = orig.y, w = orig.w, h = orig.h;
        if (mode === 'move') {
          x = Math.max(0, Math.min(natW - orig.w, orig.x + dx));
          y = Math.max(0, Math.min(natH - orig.h, orig.y + dy));
        } else {
          if (mode.includes('w')) {
            const maxX = orig.x + orig.w - minSize;
            x = Math.max(0, Math.min(maxX, orig.x + dx));
            w = orig.x + orig.w - x;
          } else if (mode.includes('e')) {
            w = Math.max(minSize, Math.min(natW - orig.x, orig.w + dx));
          }
          if (mode.includes('n')) {
            const maxY = orig.y + orig.h - minSize;
            y = Math.max(0, Math.min(maxY, orig.y + dy));
            h = orig.y + orig.h - y;
          } else if (mode.includes('s')) {
            h = Math.max(minSize, Math.min(natH - orig.y, orig.h + dy));
          }
          if (ratio > 0) {
            if (mode === 'n' || mode === 's') {
              w = Math.max(minSize, Math.min(natW - x, h * ratio));
              h = w / ratio;
            } else {
              h = Math.max(minSize, w / ratio);
              if (mode.includes('n')) {
                y = orig.y + orig.h - h;
                if (y < 0) { y = 0; h = orig.y + orig.h; w = h * ratio; }
              } else if (y + h > natH) {
                h = natH - y;
                w = h * ratio;
              }
              if (mode.includes('w')) {
                x = orig.x + orig.w - w;
                if (x < 0) { x = 0; w = orig.x + orig.w; h = w / ratio; }
              } else if (x + w > natW) {
                w = natW - x;
                h = w / ratio;
              }
            }
          }
        }
        st.cropX = Math.max(0, Math.round(x));
        st.cropY = Math.max(0, Math.round(y));
        st.cropW = Math.max(minSize, Math.min(natW - st.cropX, Math.round(w)));
        st.cropH = Math.max(minSize, Math.min(natH - st.cropY, Math.round(h)));
        updateCropInputs();
      };
      const onUp = () => {
        window.removeEventListener('mousemove', onMove);
        window.removeEventListener('mouseup', onUp);
      };
      window.addEventListener('mousemove', onMove);
      window.addEventListener('mouseup', onUp);
    };

    cropBoxEl.addEventListener('mousedown', (e) => {
      const h = e.target.closest?.('[data-ch]');
      startCropDrag(e, h ? h.dataset.ch : 'move');
    });
  }

  function applyZoom() {
    const w = ii.width || img.naturalWidth || 1;
    const h = ii.height || img.naturalHeight || 1;
    let scale = 1;
    if (st.zoom === 'fit') {
      scale = Math.min(1, (stage.clientWidth - 40) / w, (stage.clientHeight - 40) / h);
      scale = Math.max(0.02, scale);
    } else {
      scale = Number(st.zoom) / 100;
    }
    const el = target();
    el.style.width = `${Math.max(1, Math.round(w * scale))}px`;
    el.style.height = `${Math.max(1, Math.round(h * scale))}px`;
    const label = container.querySelector('#ip-zoom-label');
    if (label) label.textContent = st.zoom === 'fit' ? `Fit ${Math.round(scale * 100)}%` : `${st.zoom}%`;
    syncCropOverlayPosition();
  }

  img.onload = () => applyZoom();
  img.onerror = () => { host.innerHTML = '<div class="mini-card-sub">This image format could not be decoded by the embedded WebView.</div>'; };
  img.src = (st.tempResult && st.tempResult.dataUrl) ? st.tempResult.dataUrl : ii.url;

  if (st.testXHTMLHtml) {
    const tf = container.querySelector('#ip-xhtml-test-frame');
    if (tf) tf.srcdoc = st.testXHTMLHtml;
    container.querySelector('#ip-close-xhtml-test')?.addEventListener('click', () => {
      st.testXHTMLHtml = '';
      renderImagePreviewTab(container, tab, hooks);
    });
  }

  container.querySelector('#ip-edit-toggle')?.addEventListener('click', () => {
    st.editOpen = !st.editOpen;
    renderImagePreviewTab(container, tab, hooks);
  });

  if (st.editOpen && canRasterEdit) {
    const syncEditFields = () => {
      st.cropX = Math.max(0, parseInt(container.querySelector('#ipe-cx')?.value, 10) || 0);
      st.cropY = Math.max(0, parseInt(container.querySelector('#ipe-cy')?.value, 10) || 0);
      st.cropW = Math.max(1, parseInt(container.querySelector('#ipe-cw')?.value, 10) || ii.width || 1);
      st.cropH = Math.max(1, parseInt(container.querySelector('#ipe-ch')?.value, 10) || ii.height || 1);
      st.resizeW = Math.max(1, parseInt(container.querySelector('#ipe-rw')?.value, 10) || st.cropW);
      st.resizeH = Math.max(1, parseInt(container.querySelector('#ipe-rh')?.value, 10) || st.cropH);
      st.lockAspect = Boolean(container.querySelector('#ipe-lock')?.checked);
      st.outFmt = container.querySelector('#ipe-fmt')?.value || '';
      st.quality = Math.min(100, Math.max(10, parseInt(container.querySelector('#ipe-q')?.value, 10) || 88));
    };
    const rwInp = container.querySelector('#ipe-rw');
    const rhInp = container.querySelector('#ipe-rh');
    for (const cid of ['#ipe-cx', '#ipe-cy', '#ipe-cw', '#ipe-ch']) {
      container.querySelector(cid)?.addEventListener('input', () => {
        syncEditFields();
        syncCropOverlayPosition();
      });
    }
    container.querySelectorAll('[data-crop-ratio]').forEach((btn) => {
      btn.addEventListener('click', () => {
        st.cropRatio = btn.dataset.cropRatio || 'free';
        const natW = ii.width || img.naturalWidth || 1;
        const natH = ii.height || img.naturalHeight || 1;
        const ratio = getCropRatioNum();
        if (ratio > 0) {
          let nw = st.cropW || natW;
          let nh = Math.round(nw / ratio);
          if (nh > natH) { nh = natH; nw = Math.round(nh * ratio); }
          if (nw > natW) { nw = natW; nh = Math.round(nw / ratio); }
          st.cropW = Math.max(16, nw);
          st.cropH = Math.max(16, nh);
          st.cropX = Math.max(0, Math.min(natW - st.cropW, Math.round((natW - st.cropW) / 2)));
          st.cropY = Math.max(0, Math.min(natH - st.cropH, Math.round((natH - st.cropH) / 2)));
          st.resizeW = st.cropW;
          st.resizeH = st.cropH;
        }
        renderImagePreviewTab(container, tab, hooks);
      });
    });
    rwInp?.addEventListener('input', () => {
      syncEditFields();
      if (st.lockAspect && st.cropW > 0 && st.cropH > 0) {
        st.resizeH = Math.max(1, Math.round(st.resizeW * (st.cropH / st.cropW)));
        if (rhInp) rhInp.value = String(st.resizeH);
      }
    });
    rhInp?.addEventListener('input', () => {
      syncEditFields();
      if (st.lockAspect && st.cropW > 0 && st.cropH > 0) {
        st.resizeW = Math.max(1, Math.round(st.resizeH * (st.cropW / st.cropH)));
        if (rwInp) rwInp.value = String(st.resizeW);
      }
    });
    const buildReq = () => {
      syncEditFields();
      return {
        sourcePath: ii.filePath,
        cropX: st.cropX,
        cropY: st.cropY,
        cropW: st.cropW,
        cropH: st.cropH,
        resizeW: st.resizeW,
        resizeH: st.resizeH,
        outputFormat: st.outFmt,
        quality: st.quality,
      };
    };
    container.querySelector('#ipe-preview')?.addEventListener('click', async () => {
      try {
        st.tempResult = await api.previewImageEdit(buildReq());
        hooks.toast(`Temp preview ready: ${st.tempResult.width}×${st.tempResult.height} (${fmtBytes(st.tempResult.sizeBytes)})`);
        renderImagePreviewTab(container, tab, hooks);
      } catch (err) {
        hooks.toast(`Preview failed: ${err}`);
      }
    });
    container.querySelector('#ipe-reset')?.addEventListener('click', () => {
      st.cropX = 0; st.cropY = 0;
      st.cropW = ii.width || 0; st.cropH = ii.height || 0;
      st.resizeW = ii.width || 0; st.resizeH = ii.height || 0;
      st.outFmt = ''; st.tempResult = null; st.testXHTMLHtml = '';
      renderImagePreviewTab(container, tab, hooks);
    });
    container.querySelector('#ipe-test-xhtml')?.addEventListener('click', async () => {
      if (!st.tempResult?.dataUrl) return;
      const defaultXHTML = st.testXHTMLPath || (hooks.getLastXHTMLPath ? hooks.getLastXHTMLPath() : '') || 'OEBPS/title.xhtml';
      const rel = window.prompt('Enter project XHTML relative path to preview this edited image in:', defaultXHTML);
      if (!rel || !rel.trim()) return;
      try {
        st.testXHTMLPath = rel.trim();
        st.testXHTMLHtml = await api.renderXHTMLWithTempImage(st.testXHTMLPath, ii.fileName, st.tempResult.dataUrl);
        renderImagePreviewTab(container, tab, hooks);
      } catch (err) {
        hooks.toast(`XHTML test failed: ${err}`);
      }
    });
    container.querySelector('#ipe-save-copy')?.addEventListener('click', async () => {
      const req = buildReq();
      const ext = req.outputFormat ? (req.outputFormat === 'jpeg' ? '.jpg' : '.' + req.outputFormat) : (ii.fileName.includes('.') ? '.' + ii.fileName.split('.').pop() : '.png');
      const stem = ii.filePath.replace(/\.[^.\\/]+$/, '');
      const suggested = `${stem}_edited${ext}`;
      const dest = window.prompt('Save edited image as:', suggested);
      if (!dest || !dest.trim()) return;
      try {
        const res = await api.commitImageEdit(req, dest.trim());
        hooks.toast(`Saved edited image (${res.width}×${res.height}, ${fmtBytes(res.sizeBytes)})`);
      } catch (err) {
        hooks.toast(`Save failed: ${err}`);
      }
    });
    container.querySelector('#ipe-overwrite')?.addEventListener('click', async () => {
      if (!window.confirm(`Overwrite original image "${ii.fileName}" on disk?`)) return;
      try {
        const res = await api.commitImageEdit(buildReq(), ii.filePath);
        const refreshed = await api.inspectImageFile(ii.filePath);
        tab.imageInfo = refreshed;
        st.tempResult = null;
        st.cropX = 0; st.cropY = 0;
        st.cropW = refreshed.width; st.cropH = refreshed.height;
        st.resizeW = refreshed.width; st.resizeH = refreshed.height;
        hooks.toast(`Overwrote ${ii.fileName} (${res.width}×${res.height}, ${fmtBytes(res.sizeBytes)})`);
        renderImagePreviewTab(container, tab, hooks);
      } catch (err) {
        hooks.toast(`Overwrite failed: ${err}`);
      }
    });
  }

  const setZoom = (z) => {
    st.zoom = z;
    const fitBtn = container.querySelector('#ip-zoom-fit');
    if (fitBtn) {
      fitBtn.classList.toggle('active', z === 'fit');
      if (!fitBtn.querySelector('#ip-zoom-label')) fitBtn.innerHTML = `<span id="ip-zoom-label">${z === 'fit' ? 'Fit' : `${z}%`}</span>`;
    }
    applyZoom();
  };
  const curPct = () => (st.zoom === 'fit' ? Math.round(parseFloat(target().style.width) / (ii.width || 1) * 100) || 100 : Number(st.zoom));
  container.querySelector('#ip-zoom-in').addEventListener('click', () => setZoom(Math.min(1600, Math.round(curPct() * 1.25))));
  container.querySelector('#ip-zoom-out').addEventListener('click', () => setZoom(Math.max(5, Math.round(curPct() / 1.25))));
  container.querySelector('#ip-zoom-reset100')?.addEventListener('click', () => setZoom(100));
  tab._resetZoom = () => setZoom(100);
  tab._stepZoom = (dir) => setZoom(dir > 0 ? Math.min(1600, Math.round(curPct() * 1.25)) : Math.max(5, Math.round(curPct() / 1.25)));
  bindInlineNumericBadge(container.querySelector('#ip-zoom-fit'), {
    getValue: () => curPct(),
    min: 5,
    max: 1600,
    step: 5,
    suffix: '%',
    defaultValue: 100,
    onApply: (val) => setZoom(val),
  });
  stage.addEventListener('wheel', (e) => {
    if (!e.ctrlKey) return;
    e.preventDefault();
    setZoom(Math.min(1600, Math.max(5, Math.round(curPct() * (e.deltaY < 0 ? 1.12 : 1 / 1.12)))));
  }, { passive: false });

  // Drag-to-pan when zoomed in beyond the stage (never hijack drags on the interactive crop box!)
  let drag = null;
  stage.addEventListener('mousedown', (e) => {
    if (e.target && e.target.closest?.('.ip-crop-box')) return;
    drag = { x: e.clientX, y: e.clientY, sl: stage.scrollLeft, st: stage.scrollTop };
    stage.classList.add('panning');
  });
  window.addEventListener('mouseup', () => { drag = null; stage.classList.remove('panning'); });
  stage.addEventListener('mousemove', (e) => {
    if (!drag) return;
    stage.scrollLeft = drag.sl - (e.clientX - drag.x);
    stage.scrollTop = drag.st - (e.clientY - drag.y);
  });

  container.querySelector('#ip-backdrop').addEventListener('change', (e) => {
    st.backdrop = e.target.value;
    stage.className = `image-stage backdrop-${st.backdrop}`;
  });
  container.querySelector('#ip-crisp').addEventListener('click', (e) => {
    st.crisp = !st.crisp;
    e.currentTarget.classList.toggle('active-btn', st.crisp);
    img.style.imageRendering = st.crisp ? 'pixelated' : 'auto';
    if (frozenCanvas) frozenCanvas.style.imageRendering = st.crisp ? 'pixelated' : 'auto';
  });
  container.querySelector('#ip-copy-tag').addEventListener('click', async () => {
    const tag = `<img src="${srcForTag}" alt="" width="${ii.width}" height="${ii.height}" />`;
    try { await navigator.clipboard.writeText(tag); hooks.toast('Copied <img> tag'); } catch (_) {}
  });

  container.querySelector('#ip-ocr-lang')?.addEventListener('change', (e) => {
    st.ocrLang = e.target.value;
  });

  // One-click OCR directly from the Image Previewer (with Language, Dictionary, Proofing, Line Ops & SQLite OCR Messup Index!)
  container.querySelector('#ip-ocr-btn')?.addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    const ocrLang = st.ocrLang || container.querySelector('#ip-ocr-lang')?.value || 'eng';
    btn.disabled = true;
    btn.textContent = '⏳ OCR…';
    try {
      const res = await api.runImageOCR(ii.filePath, ocrLang);
      const txt = (res?.text || '').trim();
      if (!txt) {
        hooks.toast?.(`OCR (${ocrLang}) completed — no readable text detected in this image.`);
      } else {
        try { await navigator.clipboard.writeText(txt); } catch (_) {}
        hooks.toast?.(`OCR (${res.engine || 'Offline'} · ${ocrLang}): copied ${txt.length} chars!`);
        let ocrBox = container.querySelector('#ip-ocr-result-box');
        if (!ocrBox) {
          ocrBox = document.createElement('div');
          ocrBox.id = 'ip-ocr-result-box';
          ocrBox.style.cssText = 'padding:8px 12px;border-top:2px solid var(--syn-entity,#BD93F9);background:var(--bg-panel);display:flex;flex-direction:column;gap:6px;max-height:310px;overflow:auto';
          container.appendChild(ocrBox);
        }
        ocrBox.innerHTML = `
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
            <strong style="font-size:11.5px">🔍 OCR Result · <span class="lib-val-pill clean">${escapeHTML(res.engine || 'Offline')}</span> <span class="lib-val-pill muted">${escapeHTML(ocrLang)}</span> · ${txt.length} chars</strong>
            <div style="display:flex;gap:4px">
              <button type="button" class="small-btn" id="ip-ocr-copy">Copy</button>
              <button type="button" class="small-btn btn-primary" id="ip-ocr-save">+ Save as Chapter</button>
              <button type="button" class="icon-mini" id="ip-ocr-close">✕</button>
            </div>
          </div>
          ${renderOCREditorBarHTML('ipocr')}
          <textarea id="ip-ocr-ta" rows="6" style="width:100%;font-family:var(--editor-font-family);font-size:12px;line-height:1.55;background:var(--bg-input);color:var(--fg-strong);border:1px solid var(--border);border-radius:4px;padding:7px">${escapeHTML(txt)}</textarea>
        `;
        const ta = ocrBox.querySelector('#ip-ocr-ta');
        wireOCREditorArea(ocrBox, 'ipocr', ta, {
          getLang: () => st.ocrLang || ocrLang,
          toast: hooks.toast,
        });
        ocrBox.querySelector('#ip-ocr-copy')?.addEventListener('click', () => {
          navigator.clipboard?.writeText(ta?.value || txt).catch(() => {});
          hooks.toast?.('Copied OCR text to clipboard');
        });
        ocrBox.querySelector('#ip-ocr-save')?.addEventListener('click', async () => {
          const bodyText = ta?.value || txt;
          const title = ii.fileName.replace(/\.[^.]+$/, '');
          try {
            const rel = await api.saveOCRAsChapter(title, bodyText, '', false);
            hooks.toast?.(`Saved OCR text → ${rel}`);
            if (rel && hooks.openFile) hooks.openFile(rel);
          } catch (err) {
            hooks.toast?.(`Save chapter failed: ${err}`);
          }
        });
        ocrBox.querySelector('#ip-ocr-close')?.addEventListener('click', () => ocrBox.remove());
      }
    } catch (err) {
      hooks.toast?.(`OCR failed: ${err}`);
    } finally {
      btn.disabled = false;
      btn.textContent = '🔍 OCR';
    }
  });

  // Windows 11 Photos-Style Sibling Image Navigation (◀ / ▶ buttons + Left / Right Arrow keys!)
  const updateSiblingPosUI = () => {
    const posEl = container.querySelector('#ip-img-pos');
    if (posEl && st.siblings && st.siblings.length) {
      posEl.textContent = `${Math.max(0, st.siblingIdx) + 1} / ${st.siblings.length}`;
    }
  };
  const navigateSiblingImage = async (delta) => {
    if (!st.siblings || st.siblings.length <= 1) return;
    const nextIdx = (st.siblingIdx + delta + st.siblings.length) % st.siblings.length;
    const targetPath = st.siblings[nextIdx];
    if (!targetPath) return;
    try {
      const nextInfo = await api.inspectImageFile(targetPath);
      if (!nextInfo) return;
      tab.imageInfo = nextInfo;
      tab.name = nextInfo.fileName;
      tab.srcPath = targetPath;
      st.siblingIdx = nextIdx;
      st.backdrop = nextInfo.hasAlpha ? 'checker' : 'dark';
      st.cropX = 0; st.cropY = 0;
      st.cropW = nextInfo.width || 0; st.cropH = nextInfo.height || 0;
      st.resizeW = nextInfo.width || 0; st.resizeH = nextInfo.height || 0;
      renderImagePreviewTab(container, tab, hooks);
    } catch (err) {
      hooks.toast?.(`Cannot load image: ${err}`);
    }
  };
  container.querySelector('#ip-prev-img')?.addEventListener('click', () => navigateSiblingImage(-1));
  container.querySelector('#ip-next-img')?.addEventListener('click', () => navigateSiblingImage(1));

  if (!st.siblings) {
    api.listSiblingImages(ii.filePath).then((list) => {
      if (!Array.isArray(list) || !list.length) return;
      st.siblings = list;
      const curLow = String(ii.filePath || '').replace(/\\/g, '/').toLowerCase();
      st.siblingIdx = list.findIndex((p) => String(p).replace(/\\/g, '/').toLowerCase() === curLow);
      if (st.siblingIdx < 0) st.siblingIdx = 0;
      updateSiblingPosUI();
    }).catch(() => {});
  } else {
    updateSiblingPosUI();
  }

  // Register keyboard handler strictly on the tab object (dispatched ONLY when this tab is active in app.js!)
  // Prevents leaked window listeners from hijacking ArrowRight in EPUB Reader / Live Simulator!
  if (tab._ipKeyHandler) {
    window.removeEventListener('keydown', tab._ipKeyHandler);
    delete tab._ipKeyHandler;
  }
  tab._onKey = (ev) => {
    const tag = (ev.target?.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select' || ev.ctrlKey || ev.altKey || ev.metaKey) return;
    if (ev.key === 'ArrowLeft') {
      ev.preventDefault();
      navigateSiblingImage(-1);
    } else if (ev.key === 'ArrowRight') {
      ev.preventDefault();
      navigateSiblingImage(1);
    }
  };

  // Pause/Play for animated GIF / APNG / WebP: freeze the current frame onto a canvas.
  container.querySelector('#ip-pause')?.addEventListener('click', (e) => {
    st.paused = !st.paused;
    if (st.paused) {
      try {
        const c = document.createElement('canvas');
        c.width = img.naturalWidth;
        c.height = img.naturalHeight;
        c.getContext('2d').drawImage(img, 0, 0);
        c.className = 'image-preview-img';
        c.style.imageRendering = st.crisp ? 'pixelated' : 'auto';
        frozenCanvas = c;
        img.style.display = 'none';
        host.appendChild(c);
      } catch (_) {
        st.paused = false;
      }
    } else {
      if (frozenCanvas) { frozenCanvas.remove(); frozenCanvas = null; }
      img.style.display = '';
      img.src = ii.url; // restart the animation
    }
    e.currentTarget.textContent = st.paused ? '\u25B6 Play' : '\u23F8 Pause';
    applyZoom();
  });

  if (typeof ResizeObserver !== 'undefined') {
    if (tab._ipResizeObserver) { try { tab._ipResizeObserver.disconnect(); } catch (_) {} }
    const ro = new ResizeObserver(() => { if (st.zoom === 'fit') applyZoom(); });
    ro.observe(stage);
    tab._ipResizeObserver = ro;
  }
}
