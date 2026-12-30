// Vellum-Style Drop Caps & Fleuron / Ornamental Break Gallery
// Uses bundled SIL OFL fonts (Garamontio, Libertinus Serif, Libertinus Serif Initials,
// Libertinus Serif Display, Sorts Mill Goudy, Charis SIL) + public-domain typographic
// fleurons & dark-mode-safe inline SVG printers' ornaments inspired by Wikimedia Commons.

import { escapeHTML } from './editor.js';

export const DROP_CAP_PRESETS = [
  {
    id: 'libertinus-engraved',
    name: 'Libertinus Engraved Initial',
    badge: 'SIL OFL · Woodcut',
    font: '"Libertinus Serif Initials", "Libertinus Serif", Georgia, serif',
    desc: 'Authentic engraved woodcut initial using bundled Libertinus Serif Initials + small-caps lead-in.',
    previewCSS: 'float:left;font-family:"Libertinus Serif Initials",serif;font-size:3.6em;line-height:0.84;padding:2px 8px 0 0;color:var(--accent);',
    xhtml: (ch, lead, rest) =>
      `<p class="first-para"><span class="dropcap-engraved">${escapeHTML(ch)}</span><span class="sc-lead">${escapeHTML(lead)}</span>${escapeHTML(rest)}</p>`,
    css: `/* Libertinus Engraved Initial (EPUB 3 / Kindle) */
p.first-para { text-indent: 0; margin-top: 1em; }
.dropcap-engraved {
  float: left;
  font-family: "Libertinus Serif Initials", "Libertinus Serif", Georgia, serif;
  font-size: 3.6em;
  line-height: 0.85;
  padding: 0.04em 0.14em 0 0;
  font-weight: normal;
}
.sc-lead { font-variant: small-caps; letter-spacing: 0.04em; }`,
  },
  {
    id: 'garamontio-sunken',
    name: 'Garamontio 3-Line Sunken',
    badge: 'Renaissance Classic',
    font: '"Garamontio", "EB Garamond", Georgia, serif',
    desc: 'Classic three-line sunken drop cap set in bundled Garamontio with crisp Renaissance proportions.',
    previewCSS: 'float:left;font-family:"Garamontio",Georgia,serif;font-size:3.5em;line-height:0.82;padding:2px 7px 0 0;font-weight:400;',
    xhtml: (ch, lead, rest) =>
      `<p class="first-para"><span class="dropcap-garamontio">${escapeHTML(ch)}</span><span class="sc-lead">${escapeHTML(lead)}</span>${escapeHTML(rest)}</p>`,
    css: `/* Garamontio Classic 3-Line Drop Cap */
p.first-para { text-indent: 0; margin-top: 1em; }
.dropcap-garamontio {
  float: left;
  font-family: "Garamontio", "EB Garamond", Georgia, serif;
  font-size: 3.4em;
  line-height: 0.82;
  padding: 0.05em 0.12em 0 0;
  font-weight: 400;
}
.sc-lead { font-variant: small-caps; letter-spacing: 0.04em; }`,
  },
  {
    id: 'vellum-raised',
    name: 'Vellum Raised Initial (Kindle-Safe)',
    badge: '100% EPUB 2 & KFX Safe',
    font: '"Libertinus Serif Display", "Garamontio", Georgia, serif',
    desc: 'Non-floating raised initial — immune to e-reader float quirks on older Kindle / ADE devices.',
    previewCSS: 'font-family:"Libertinus Serif Display",Georgia,serif;font-size:2.4em;line-height:0.8;vertical-align:baseline;padding-right:2px;color:var(--accent);',
    xhtml: (ch, lead, rest) =>
      `<p class="first-para"><span class="raised-cap">${escapeHTML(ch)}</span><span class="sc-lead">${escapeHTML(lead)}</span>${escapeHTML(rest)}</p>`,
    css: `/* Vellum Raised Initial (Zero-Float · EPUB 2.0.1 & EPUB 3 Safe) */
p.first-para { text-indent: 0; margin-top: 1.2em; }
.raised-cap {
  font-family: "Libertinus Serif Display", "Garamontio", Georgia, serif;
  font-size: 2.35em;
  line-height: 0.8;
  padding-right: 0.04em;
}
.sc-lead { font-variant: small-caps; letter-spacing: 0.04em; }`,
  },
  {
    id: 'motley-boxed',
    name: 'Motley Press Crimson Boxed',
    badge: 'House Signature',
    font: '"Garamontio", Georgia, serif',
    desc: 'Framed editorial drop cap with Motley Press crimson accent border & subtle tint.',
    previewCSS: 'float:left;font-family:"Garamontio",Georgia,serif;font-size:2.7em;line-height:1;padding:3px 9px;margin:2px 9px 2px 0;border:1.5px solid #D31F26;color:#D31F26;background:rgba(211,31,38,0.08);',
    xhtml: (ch, lead, rest) =>
      `<p class="first-para"><span class="dropcap-boxed">${escapeHTML(ch)}</span><span class="sc-lead">${escapeHTML(lead)}</span>${escapeHTML(rest)}</p>`,
    css: `/* Motley Press Crimson Boxed Initial */
p.first-para { text-indent: 0; margin-top: 1em; }
.dropcap-boxed {
  float: left;
  font-family: "Garamontio", Georgia, serif;
  font-size: 2.7em;
  line-height: 1;
  padding: 0.1em 0.28em;
  margin: 0.06em 0.28em 0.05em 0;
  border: 1.5px solid #D31F26;
  color: #D31F26;
}
.sc-lead { font-variant: small-caps; letter-spacing: 0.05em; }`,
  },
  {
    id: 'kelmscott-double',
    name: 'Kelmscott Double-Rule Initial',
    badge: 'Arts & Crafts',
    font: '"Sorts Mill Goudy", Georgia, serif',
    desc: 'Double-ruled fine-press woodblock frame inspired by William Morris & Golden Cockerel.',
    previewCSS: 'float:left;font-family:"Sorts Mill Goudy",Georgia,serif;font-size:2.8em;line-height:0.95;padding:4px 9px;margin:2px 10px 2px 0;border:3px double currentColor;',
    xhtml: (ch, lead, rest) =>
      `<p class="first-para"><span class="dropcap-kelmscott">${escapeHTML(ch)}</span><span class="sc-lead">${escapeHTML(lead)}</span>${escapeHTML(rest)}</p>`,
    css: `/* Kelmscott Double-Rule Drop Cap */
p.first-para { text-indent: 0; margin-top: 1em; }
.dropcap-kelmscott {
  float: left;
  font-family: "Sorts Mill Goudy", Georgia, serif;
  font-size: 2.8em;
  line-height: 0.95;
  padding: 0.12em 0.28em;
  margin: 0.06em 0.3em 0.06em 0;
  border: 3px double currentColor;
}
.sc-lead { font-variant: small-caps; letter-spacing: 0.04em; }`,
  },
  {
    id: 'penguin-smallcaps',
    name: 'Tschichold Small-Caps Lead-In',
    badge: 'Classic Trade',
    font: '"Charis SIL", Georgia, serif',
    desc: 'No giant drop cap — flush-left opening with disciplined small-caps phrase per Penguin Composition Rules.',
    previewCSS: 'font-variant:small-caps;letter-spacing:0.06em;font-weight:600;',
    isSmallCapsOnly: true,
    xhtml: (ch, lead, rest) =>
      `<p class="first-para"><span class="sc-lead">${escapeHTML(ch + lead)}</span>${escapeHTML(rest)}</p>`,
    css: `/* Tschichold / Penguin Small-Caps Opening */
p.first-para { text-indent: 0; margin-top: 1em; }
.sc-lead { font-variant: small-caps; letter-spacing: 0.06em; }`,
  },
];

// Curated public-domain typographic fleurons + dark-mode-safe inline SVG printers' ornaments
// (using fill="currentColor" / stroke="currentColor" so Night Mode & Paperwhite invert cleanly).
export const FLEURON_PRESETS = [
  {
    id: 'aldus-leaf',
    cat: 'Unicode Fleurons',
    name: 'Aldus Leaf (Floral Heart)',
    glyph: '❦',
    previewHTML: '<span style="font-size:24px;font-family:\'Libertinus Serif\',serif">❦</span>',
    xhtml: `<p class="ornament-break" role="separator" aria-label="Scene break">&#x2766;</p>`,
    md: `\n<p class="ornament-break" align="center">❦</p>\n`,
  },
  {
    id: 'aldus-trio',
    cat: 'Unicode Fleurons',
    name: 'Venetian Leaf Trio',
    glyph: '❧  ❦  ☙',
    previewHTML: '<span style="font-size:20px;font-family:\'Libertinus Serif\',serif;letter-spacing:0.25em">❧ ❦ ☙</span>',
    xhtml: `<p class="ornament-break" role="separator" aria-label="Scene break">&#x2767;&#160;&#160;&#x2766;&#160;&#160;&#x2619;</p>`,
    md: `\n<p class="ornament-break" align="center">❧ &nbsp; ❦ &nbsp; ☙</p>\n`,
  },
  {
    id: 'asterism',
    cat: 'Unicode Fleurons',
    name: 'Classic Asterism (Dinkus)',
    glyph: '⁂',
    previewHTML: '<span style="font-size:22px;font-family:\'Libertinus Serif\',serif">⁂</span>',
    xhtml: `<p class="ornament-break" role="separator" aria-label="Scene break">&#x2042;</p>`,
    md: `\n<p class="ornament-break" align="center">⁂</p>\n`,
  },
  {
    id: 'triple-star',
    cat: 'Unicode Fleurons',
    name: 'Four-Point Star Trio',
    glyph: '✦   ✦   ✦',
    previewHTML: '<span style="font-size:17px;letter-spacing:0.35em">✦ ✦ ✦</span>',
    xhtml: `<p class="ornament-break" role="separator" aria-label="Scene break">&#x2726;&#160;&#160;&#160;&#x2726;&#160;&#160;&#160;&#x2726;</p>`,
    md: `\n<p class="ornament-break" align="center">✦ &nbsp; ✦ &nbsp; ✦</p>\n`,
  },
  {
    id: 'diamond-rule',
    cat: 'Unicode Fleurons',
    name: 'Printers’ Diamond Rule',
    glyph: '──  ❖  ──',
    previewHTML: '<span style="font-size:16px;letter-spacing:0.15em">── ❖ ──</span>',
    xhtml: `<p class="ornament-break" role="separator" aria-label="Scene break">&#x2500;&#x2500;&#160;&#160;&#x2756;&#160;&#160;&#x2500;&#x2500;</p>`,
    md: `\n<p class="ornament-break" align="center">── ❖ ──</p>\n`,
  },
  {
    id: 'fleur-de-lis',
    cat: 'Unicode Fleurons',
    name: 'Heraldic Fleur-de-Lis',
    glyph: '⚜',
    previewHTML: '<span style="font-size:22px">⚜</span>',
    xhtml: `<p class="ornament-break" role="separator" aria-label="Scene break">&#x269C;</p>`,
    md: `\n<p class="ornament-break" align="center">⚜</p>\n`,
  },
  {
    id: 'rosette-trio',
    cat: 'Unicode Fleurons',
    name: 'Florette Rosette',
    glyph: '✧  ✽  ✧',
    previewHTML: '<span style="font-size:18px;letter-spacing:0.25em">✧ ✽ ✧</span>',
    xhtml: `<p class="ornament-break" role="separator" aria-label="Scene break">&#x2727;&#160;&#160;&#x273D;&#160;&#160;&#x2727;</p>`,
    md: `\n<p class="ornament-break" align="center">✧ &nbsp; ✽ &nbsp; ✧</p>\n`,
  },
  {
    id: 'svg-bodoni-rule',
    cat: 'Vector SVG Ornaments (PD)',
    name: 'Bodoni Tapered Swell Rule',
    previewHTML: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 18" width="140" height="14" fill="currentColor" aria-hidden="true"><path d="M8 9 Q62 5 104 9 Q62 13 8 9 Z M212 9 Q158 5 116 9 Q158 13 212 9 Z"/><polygon points="110,3 116,9 110,15 104,9"/></svg>`,
    xhtml: `<div class="ornament-svg" role="separator" aria-label="Scene break">\n\t<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 18" width="160" height="14" fill="currentColor" aria-hidden="true"><path d="M8 9 Q62 5 104 9 Q62 13 8 9 Z M212 9 Q158 5 116 9 Q158 13 212 9 Z"/><polygon points="110,3 116,9 110,15 104,9"/></svg>\n</div>`,
    md: `\n<div class="ornament-svg" align="center"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 18" width="160" height="14" fill="currentColor"><path d="M8 9 Q62 5 104 9 Q62 13 8 9 Z M212 9 Q158 5 116 9 Q158 13 212 9 Z"/><polygon points="110,3 116,9 110,15 104,9"/></svg></div>\n`,
  },
  {
    id: 'svg-fournier-scroll',
    cat: 'Vector SVG Ornaments (PD)',
    name: 'Fournier Scroll Vignette',
    previewHTML: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 28" width="150" height="18" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M16 14 C36 4, 52 24, 76 14 C92 7, 102 14, 110 14"/><path d="M224 14 C204 4, 188 24, 164 14 C148 7, 138 14, 130 14"/><circle cx="120" cy="14" r="4.5" fill="currentColor"/><circle cx="105" cy="14" r="2" fill="currentColor"/><circle cx="135" cy="14" r="2" fill="currentColor"/></svg>`,
    xhtml: `<div class="ornament-svg" role="separator" aria-label="Scene break">\n\t<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 28" width="180" height="21" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M16 14 C36 4, 52 24, 76 14 C92 7, 102 14, 110 14"/><path d="M224 14 C204 4, 188 24, 164 14 C148 7, 138 14, 130 14"/><circle cx="120" cy="14" r="4.5" fill="currentColor"/><circle cx="105" cy="14" r="2" fill="currentColor"/><circle cx="135" cy="14" r="2" fill="currentColor"/></svg>\n</div>`,
    md: `\n<div class="ornament-svg" align="center"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 28" width="180" height="21" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M16 14 C36 4, 52 24, 76 14 C92 7, 102 14, 110 14"/><path d="M224 14 C204 4, 188 24, 164 14 C148 7, 138 14, 130 14"/><circle cx="120" cy="14" r="4.5" fill="currentColor"/><circle cx="105" cy="14" r="2" fill="currentColor"/><circle cx="135" cy="14" r="2" fill="currentColor"/></svg></div>\n`,
  },
  {
    id: 'svg-aldine-fleuron',
    cat: 'Vector SVG Ornaments (PD)',
    name: 'Aldine Venetian Cul-de-Lampe',
    previewHTML: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 34" width="130" height="24" fill="currentColor" aria-hidden="true"><path d="M90 3 C98 11, 106 13, 120 12 C108 18, 98 20, 90 31 C82 20, 72 18, 60 12 C74 13, 82 11, 90 3 Z"/><path d="M18 14 Q40 11 55 14 Q40 17 18 14 Z M162 14 Q140 11 125 14 Q140 17 162 14 Z"/></svg>`,
    xhtml: `<div class="ornament-svg" role="separator" aria-label="Chapter ornament">\n\t<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 34" width="150" height="28" fill="currentColor" aria-hidden="true"><path d="M90 3 C98 11, 106 13, 120 12 C108 18, 98 20, 90 31 C82 20, 72 18, 60 12 C74 13, 82 11, 90 3 Z"/><path d="M18 14 Q40 11 55 14 Q40 17 18 14 Z M162 14 Q140 11 125 14 Q140 17 162 14 Z"/></svg>\n</div>`,
    md: `\n<div class="ornament-svg" align="center"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 34" width="150" height="28" fill="currentColor"><path d="M90 3 C98 11, 106 13, 120 12 C108 18, 98 20, 90 31 C82 20, 72 18, 60 12 C74 13, 82 11, 90 3 Z"/><path d="M18 14 Q40 11 55 14 Q40 17 18 14 Z M162 14 Q140 11 125 14 Q140 17 162 14 Z"/></svg></div>\n`,
  },
  {
    id: 'svg-astronomy-star',
    cat: 'Vector SVG Ornaments (PD)',
    name: 'Celestial Starburst Divider',
    previewHTML: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 26" width="140" height="18" fill="currentColor" aria-hidden="true"><rect x="18" y="12.4" width="72" height="1.2" opacity="0.65"/><rect x="130" y="12.4" width="72" height="1.2" opacity="0.65"/><polygon points="110,2 112.6,10.2 121,13 112.6,15.8 110,24 107.4,15.8 99,13 107.4,10.2"/><circle cx="94" cy="13" r="1.7"/><circle cx="126" cy="13" r="1.7"/></svg>`,
    xhtml: `<div class="ornament-svg" role="separator" aria-label="Scene break">\n\t<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 26" width="170" height="20" fill="currentColor" aria-hidden="true"><rect x="18" y="12.4" width="72" height="1.2" opacity="0.65"/><rect x="130" y="12.4" width="72" height="1.2" opacity="0.65"/><polygon points="110,2 112.6,10.2 121,13 112.6,15.8 110,24 107.4,15.8 99,13 107.4,10.2"/><circle cx="94" cy="13" r="1.7"/><circle cx="126" cy="13" r="1.7"/></svg>\n</div>`,
    md: `\n<div class="ornament-svg" align="center"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 26" width="170" height="20" fill="currentColor"><rect x="18" y="12.4" width="72" height="1.2" opacity="0.65"/><rect x="130" y="12.4" width="72" height="1.2" opacity="0.65"/><polygon points="110,2 112.6,10.2 121,13 112.6,15.8 110,24 107.4,15.8 99,13 107.4,10.2"/><circle cx="94" cy="13" r="1.7"/><circle cx="126" cy="13" r="1.7"/></svg></div>\n`,
  },
  {
    id: 'svg-celtic-braid',
    cat: 'Vector SVG Ornaments (PD)',
    name: 'Arts & Crafts Interlace Rule',
    previewHTML: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 22" width="140" height="16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M14 11 Q34 3 54 11 T94 11 T134 11 T174 11 T206 11"/><path d="M14 11 Q34 19 54 11 T94 11 T134 11 T174 11 T206 11" opacity="0.72"/></svg>`,
    xhtml: `<div class="ornament-svg" role="separator" aria-label="Scene break">\n\t<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 22" width="170" height="18" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M14 11 Q34 3 54 11 T94 11 T134 11 T174 11 T206 11"/><path d="M14 11 Q34 19 54 11 T94 11 T134 11 T174 11 T206 11" opacity="0.72"/></svg>\n</div>`,
    md: `\n<div class="ornament-svg" align="center"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 22" width="170" height="18" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M14 11 Q34 3 54 11 T94 11 T134 11 T174 11 T206 11"/><path d="M14 11 Q34 19 54 11 T94 11 T134 11 T174 11 T206 11" opacity="0.72"/></svg></div>\n`,
  },
  {
    id: 'svg-caslon-acorn',
    cat: 'Wikimedia Commons Style (PD)',
    name: 'Caslon Floral Garland Tailpiece',
    previewHTML: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 32" width="145" height="22" fill="currentColor" aria-hidden="true"><path d="M110 4 C116 10 124 12 132 10 C124 16 116 20 110 29 C104 20 96 16 88 10 C96 12 104 10 110 4 Z"/><path d="M78 13 C64 8 48 18 32 14 C46 12 62 4 78 13 Z M142 13 C156 8 172 18 188 14 C174 12 158 4 142 13 Z"/><circle cx="22" cy="14" r="2.2"/><circle cx="198" cy="14" r="2.2"/></svg>`,
    xhtml: `<div class="ornament-svg" role="separator" aria-label="Chapter tailpiece">\n\t<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 32" width="175" height="26" fill="currentColor" aria-hidden="true"><path d="M110 4 C116 10 124 12 132 10 C124 16 116 20 110 29 C104 20 96 16 88 10 C96 12 104 10 110 4 Z"/><path d="M78 13 C64 8 48 18 32 14 C46 12 62 4 78 13 Z M142 13 C156 8 172 18 188 14 C174 12 158 4 142 13 Z"/><circle cx="22" cy="14" r="2.2"/><circle cx="198" cy="14" r="2.2"/></svg>\n</div>`,
    md: `\n<div class="ornament-svg" align="center"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 32" width="175" height="26" fill="currentColor"><path d="M110 4 C116 10 124 12 132 10 C124 16 116 20 110 29 C104 20 96 16 88 10 C96 12 104 10 110 4 Z"/><path d="M78 13 C64 8 48 18 32 14 C46 12 62 4 78 13 Z M142 13 C156 8 172 18 188 14 C174 12 158 4 142 13 Z"/><circle cx="22" cy="14" r="2.2"/><circle cx="198" cy="14" r="2.2"/></svg></div>\n`,
  },
  {
    id: 'svg-french-rule',
    cat: 'Wikimedia Commons Style (PD)',
    name: 'Classic French Rule (Filet)',
    previewHTML: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 16" width="145" height="12" fill="currentColor" aria-hidden="true"><path d="M10 8 L98 6.5 L98 9.5 Z M210 8 L122 6.5 L122 9.5 Z"/><circle cx="110" cy="8" r="3.2"/><circle cx="101" cy="8" r="1.4"/><circle cx="119" cy="8" r="1.4"/></svg>`,
    xhtml: `<div class="ornament-svg" role="separator" aria-label="Scene break">\n\t<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 16" width="170" height="13" fill="currentColor" aria-hidden="true"><path d="M10 8 L98 6.5 L98 9.5 Z M210 8 L122 6.5 L122 9.5 Z"/><circle cx="110" cy="8" r="3.2"/><circle cx="101" cy="8" r="1.4"/><circle cx="119" cy="8" r="1.4"/></svg>\n</div>`,
    md: `\n<div class="ornament-svg" align="center"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 16" width="170" height="13" fill="currentColor"><path d="M10 8 L98 6.5 L98 9.5 Z M210 8 L122 6.5 L122 9.5 Z"/><circle cx="110" cy="8" r="3.2"/><circle cx="101" cy="8" r="1.4"/><circle cx="119" cy="8" r="1.4"/></svg></div>\n`,
  },
  {
    id: 'svg-roman-laurel',
    cat: 'Wikimedia Commons Style (PD)',
    name: 'Classical Laurel Wreath Break',
    previewHTML: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 28" width="145" height="20" fill="currentColor" aria-hidden="true"><path d="M110 22 C90 20 78 12 76 4 C86 10 96 14 110 17 C124 14 134 10 144 4 C142 12 130 20 110 22 Z"/><ellipse cx="64" cy="14" rx="7" ry="2.5" transform="rotate(-15 64 14)"/><ellipse cx="156" cy="14" rx="7" ry="2.5" transform="rotate(15 156 14)"/><circle cx="110" cy="10" r="3"/></svg>`,
    xhtml: `<div class="ornament-svg" role="separator" aria-label="Chapter ornament">\n\t<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 28" width="170" height="22" fill="currentColor" aria-hidden="true"><path d="M110 22 C90 20 78 12 76 4 C86 10 96 14 110 17 C124 14 134 10 144 4 C142 12 130 20 110 22 Z"/><ellipse cx="64" cy="14" rx="7" ry="2.5" transform="rotate(-15 64 14)"/><ellipse cx="156" cy="14" rx="7" ry="2.5" transform="rotate(15 156 14)"/><circle cx="110" cy="10" r="3"/></svg>\n</div>`,
    md: `\n<div class="ornament-svg" align="center"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 28" width="170" height="22" fill="currentColor"><path d="M110 22 C90 20 78 12 76 4 C86 10 96 14 110 17 C124 14 134 10 144 4 C142 12 130 20 110 22 Z"/><ellipse cx="64" cy="14" rx="7" ry="2.5" transform="rotate(-15 64 14)"/><ellipse cx="156" cy="14" rx="7" ry="2.5" transform="rotate(15 156 14)"/><circle cx="110" cy="10" r="3"/></svg></div>\n`,
  },
  {
    id: 'svg-bookplate-colophon',
    cat: 'Wikimedia Commons Style (PD)',
    name: 'Open Book Colophon Tailpiece',
    previewHTML: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 32" width="130" height="22" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M90 25 C78 20 62 20 50 24 L50 8 C62 4 78 5 90 11 C102 5 118 4 130 8 L130 24 C118 20 102 20 90 25 Z"/><line x1="90" y1="11" x2="90" y2="25"/><line x1="16" y1="16" x2="40" y2="16" opacity="0.6"/><line x1="140" y1="16" x2="164" y2="16" opacity="0.6"/></svg>`,
    xhtml: `<div class="ornament-svg" role="separator" aria-label="End of chapter">\n\t<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 32" width="150" height="26" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M90 25 C78 20 62 20 50 24 L50 8 C62 4 78 5 90 11 C102 5 118 4 130 8 L130 24 C118 20 102 20 90 25 Z"/><line x1="90" y1="11" x2="90" y2="25"/><line x1="16" y1="16" x2="40" y2="16" opacity="0.6"/><line x1="140" y1="16" x2="164" y2="16" opacity="0.6"/></svg>\n</div>`,
    md: `\n<div class="ornament-svg" align="center"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 32" width="150" height="26" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M90 25 C78 20 62 20 50 24 L50 8 C62 4 78 5 90 11 C102 5 118 4 130 8 L130 24 C118 20 102 20 90 25 Z"/><line x1="90" y1="11" x2="90" y2="25"/><line x1="16" y1="16" x2="40" y2="16" opacity="0.6"/><line x1="140" y1="16" x2="164" y2="16" opacity="0.6"/></svg></div>\n`,
  },
  {
    id: 'svg-fleuron-corner',
    cat: 'Wikimedia Commons Style (PD)',
    name: 'Title-Page Double Diamond Frame',
    previewHTML: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 20" width="145" height="14" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true"><line x1="14" y1="8" x2="88" y2="8"/><line x1="14" y1="12" x2="88" y2="12"/><line x1="132" y1="8" x2="206" y2="8"/><line x1="132" y1="12" x2="206" y2="12"/><polygon points="110,2 124,10 110,18 96,10"/><polygon points="110,6 116,10 110,14 104,10" fill="currentColor"/></svg>`,
    xhtml: `<div class="ornament-svg" role="separator" aria-label="Decorative divider">\n\t<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 20" width="180" height="16" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true"><line x1="14" y1="8" x2="88" y2="8"/><line x1="14" y1="12" x2="88" y2="12"/><line x1="132" y1="8" x2="206" y2="8"/><line x1="132" y1="12" x2="206" y2="12"/><polygon points="110,2 124,10 110,18 96,10"/><polygon points="110,6 116,10 110,14 104,10" fill="currentColor"/></svg>\n</div>`,
    md: `\n<div class="ornament-svg" align="center"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 20" width="180" height="16" fill="none" stroke="currentColor" stroke-width="1.3"><line x1="14" y1="8" x2="88" y2="8"/><line x1="14" y1="12" x2="88" y2="12"/><line x1="132" y1="8" x2="206" y2="8"/><line x1="132" y1="12" x2="206" y2="12"/><polygon points="110,2 124,10 110,18 96,10"/><polygon points="110,6 116,10 110,14 104,10" fill="currentColor"/></svg></div>\n`,
  },
  {
    id: 'unicode-manicule',
    cat: 'Unicode Fleurons',
    name: 'Printers’ Manicule Pair',
    glyph: '☞  ❦  ☜',
    previewHTML: '<span style="font-size:19px;letter-spacing:0.2em">☞ ❦ ☜</span>',
    xhtml: `<p class="ornament-break" role="separator" aria-label="Scene break">&#x261E;&#160;&#160;&#x2766;&#160;&#160;&#x261C;</p>`,
    md: `\n<p class="ornament-break" align="center">☞ &nbsp; ❦ &nbsp; ☜</p>\n`,
  },
  {
    id: 'unicode-pilcrow-trio',
    cat: 'Unicode Fleurons',
    name: 'Editorial Pilcrow & Section',
    glyph: '§  ¶  §',
    previewHTML: '<span style="font-size:18px;font-family:\'Garamontio\',serif;letter-spacing:0.25em">§ ¶ §</span>',
    xhtml: `<p class="ornament-break" role="separator" aria-label="Section break">&#x00A7;&#160;&#160;&#x00B6;&#160;&#160;&#x00A7;</p>`,
    md: `\n<p class="ornament-break" align="center">§ &nbsp; ¶ &nbsp; §</p>\n`,
  },
];

export const ORNAMENT_BASE_CSS = `/* Ebookbuild Studio — Vellum-Style Ornamental Scene Breaks */
p.ornament-break {
  text-align: center;
  text-indent: 0;
  margin: 1.4em 0;
  font-size: 1.15em;
  letter-spacing: 0.2em;
  page-break-inside: avoid;
  break-inside: avoid;
}
div.ornament-svg {
  text-align: center;
  margin: 1.4em 0;
  page-break-inside: avoid;
  break-inside: avoid;
}
div.ornament-svg svg {
  max-width: 65%;
  height: auto;
  display: inline-block;
}`;

export function showOrnamentsGalleryModal({ openModal, closeModal, insertAtCursor, copyText, openExternal, isMarkdown, toast }) {
  let activeTab = 'designer';
  let sampleLetter = 'T';
  let sampleLead = 'he morning light';
  let sampleRest = ' fell cleanly across the freshly set galley proof, revealing every crisp serif of Garamontio and Libertinus.';

  // Affinity Publisher 2-inspired live Drop Cap Designer state
  const dcState = {
    heightLines: 3,
    chars: 1,
    distanceEm: 0.16,
    smallCapsWords: 3,
    font: '"Libertinus Serif Initials", "Libertinus Serif", Georgia, serif',
    borderStyle: 'none',
    color: 'inherit',
    descenders: true,
    alignLeft: true,
    sampleText: 'The morning light fell cleanly across the freshly set galley proof, revealing every crisp serif of Garamontio and Libertinus as the press prepared its finest archival edition.',
  };

  function buildAffinityDropCapArtifacts() {
    const raw = (dcState.sampleText || 'The quick brown fox jumps over the lazy dog.').trim();
    const charCount = Math.max(1, Math.min(3, Number(dcState.chars) || 1));
    const initChars = raw.slice(0, charCount);
    const remainder = raw.slice(charCount);
    let leadText = '';
    let bodyText = remainder;
    if (dcState.smallCapsWords > 0) {
      const m = remainder.match(new RegExp(`^([^\\s]*(?:\\s+[^\\s]+){0,${dcState.smallCapsWords - 1}})`));
      if (m) {
        leadText = m[1];
        bodyText = remainder.slice(leadText.length);
      }
    }
    const fontSizeEm = (dcState.heightLines * 1.18).toFixed(2);
    const lineHeight = dcState.descenders ? '0.90' : '0.78';
    const padRight = `${Number(dcState.distanceEm).toFixed(2)}em`;
    const leftPull = dcState.alignLeft ? 'margin-left: -0.04em;' : '';
    const colorRule = dcState.color && dcState.color !== 'inherit' ? `color: ${dcState.color};` : '';
    let frameRule = '';
    if (dcState.borderStyle === 'single') frameRule = `border: 1.5px solid ${dcState.color === 'inherit' ? 'currentColor' : dcState.color}; padding: 0.08em 0.24em; margin-right: ${padRight};`;
    else if (dcState.borderStyle === 'double') frameRule = `border: 3px double ${dcState.color === 'inherit' ? 'currentColor' : dcState.color}; padding: 0.1em 0.26em; margin-right: ${padRight};`;
    else frameRule = `padding: 0.04em ${padRight} 0 0;`;

    const inlineStyle = `float:left;font-family:${dcState.font};font-size:${fontSizeEm}em;line-height:${lineHeight};${frameRule}${leftPull}${colorRule}font-weight:400;`;
    const xhtml = leadText
      ? `<p class="first-para"><span class="dropcap-custom">${escapeHTML(initChars)}</span><span class="sc-lead">${escapeHTML(leadText)}</span>${escapeHTML(bodyText)}</p>`
      : `<p class="first-para"><span class="dropcap-custom">${escapeHTML(initChars)}</span>${escapeHTML(bodyText)}</p>`;
    const css = `/* Custom Affinity-Style Drop Cap (${dcState.heightLines} lines · ${charCount} char · ${padRight} distance) */
p.first-para { text-indent: 0; margin-top: 1em; }
.dropcap-custom {
  float: left;
  font-family: ${dcState.font};
  font-size: ${fontSizeEm}em;
  line-height: ${lineHeight};
  ${frameRule}
  ${leftPull}
  ${colorRule}
  font-weight: 400;
}
.sc-lead { font-variant: small-caps; letter-spacing: 0.04em; }`;
    return { initChars, leadText, bodyText, inlineStyle, xhtml, css };
  }

  const render = () => {
    let bodyHTML = '';
    if (activeTab === 'designer') {
      const a = buildAffinityDropCapArtifacts();
      bodyHTML = `
        <div style="display:grid;grid-template-columns:minmax(240px,1fr) minmax(260px,1.25fr);gap:12px;align-items:start">
          <div class="orn-card" style="display:flex;flex-direction:column;gap:8px">
            <div class="orn-card-head" style="margin-bottom:2px">
              <strong>🎛 Drop Caps Inspector</strong>
              <span class="lib-val-pill clean">Affinity Publisher 2 Style</span>
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
              <label style="font-size:11px;color:var(--fg-muted)">Height in lines
                <select id="ap-lines" style="width:100%;margin-top:3px;background:var(--bg-input);color:var(--fg-strong);border:1px solid var(--border-strong);border-radius:4px;padding:3px">
                  ${[2, 3, 4, 5].map((n) => `<option value="${n}" ${dcState.heightLines === n ? 'selected' : ''}>${n} lines</option>`).join('')}
                </select>
              </label>
              <label style="font-size:11px;color:var(--fg-muted)">Characters
                <select id="ap-chars" style="width:100%;margin-top:3px;background:var(--bg-input);color:var(--fg-strong);border:1px solid var(--border-strong);border-radius:4px;padding:3px">
                  ${[1, 2, 3].map((n) => `<option value="${n}" ${dcState.chars === n ? 'selected' : ''}>${n} char${n > 1 ? 's' : ''}</option>`).join('')}
                </select>
              </label>
            </div>
            <label style="font-size:11px;color:var(--fg-muted)">Distance from text: <strong id="ap-dist-val">${dcState.distanceEm.toFixed(2)}em</strong>
              <input type="range" id="ap-dist" min="0.04" max="0.45" step="0.02" value="${dcState.distanceEm}" style="width:100%;margin-top:2px"/>
            </label>
            <label style="font-size:11px;color:var(--fg-muted)">Small-Caps Lead-In Words: <strong id="ap-sc-val">${dcState.smallCapsWords}</strong>
              <input type="range" id="ap-sc" min="0" max="6" step="1" value="${dcState.smallCapsWords}" style="width:100%;margin-top:2px"/>
            </label>
            <label style="font-size:11px;color:var(--fg-muted)">Initial Typeface (Bundled SIL OFL)
              <select id="ap-font" style="width:100%;margin-top:3px;background:var(--bg-input);color:var(--fg-strong);border:1px solid var(--border-strong);border-radius:4px;padding:3px">
                <option value='"Libertinus Serif Initials", "Libertinus Serif", Georgia, serif' ${dcState.font.includes('Initials') ? 'selected' : ''}>Libertinus Serif Initials (Engraved)</option>
                <option value='"Garamontio", "EB Garamond", Georgia, serif' ${dcState.font.includes('Garamontio') ? 'selected' : ''}>Garamontio (Classic Garamond)</option>
                <option value='"Libertinus Serif Display", "Libertinus Serif", Georgia, serif' ${dcState.font.includes('Display') ? 'selected' : ''}>Libertinus Serif Display</option>
                <option value='"Sorts Mill Goudy", Georgia, serif' ${dcState.font.includes('Goudy') ? 'selected' : ''}>Sorts Mill Goudy</option>
                <option value='"Charis SIL", Georgia, serif' ${dcState.font.includes('Charis') ? 'selected' : ''}>Charis SIL (Charter)</option>
                <option value='"Literata", Georgia, serif' ${dcState.font.includes('Literata') ? 'selected' : ''}>Literata (Play Books)</option>
                <option value='"Libertinus Sans", sans-serif' ${dcState.font.includes('Libertinus Sans') ? 'selected' : ''}>Libertinus Sans (Modern)</option>
              </select>
            </label>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
              <label style="font-size:11px;color:var(--fg-muted)">Box / Frame
                <select id="ap-border" style="width:100%;margin-top:3px;background:var(--bg-input);color:var(--fg-strong);border:1px solid var(--border-strong);border-radius:4px;padding:3px">
                  <option value="none" ${dcState.borderStyle === 'none' ? 'selected' : ''}>None (Open)</option>
                  <option value="single" ${dcState.borderStyle === 'single' ? 'selected' : ''}>Single Rule Box</option>
                  <option value="double" ${dcState.borderStyle === 'double' ? 'selected' : ''}>Kelmscott Double Rule</option>
                </select>
              </label>
              <label style="font-size:11px;color:var(--fg-muted)">Initial Accent
                <select id="ap-color" style="width:100%;margin-top:3px;background:var(--bg-input);color:var(--fg-strong);border:1px solid var(--border-strong);border-radius:4px;padding:3px">
                  <option value="inherit" ${dcState.color === 'inherit' ? 'selected' : ''}>Inherit Ink (Dark-Mode Safe)</option>
                  <option value="#D31F26" ${dcState.color === '#D31F26' ? 'selected' : ''}>Motley Crimson (#D31F26)</option>
                  <option value="#B58900" ${dcState.color === '#B58900' ? 'selected' : ''}>Illuminated Gold (#B58900)</option>
                  <option value="#268BD2" ${dcState.color === '#268BD2' ? 'selected' : ''}>Venetian Blue (#268BD2)</option>
                </select>
              </label>
            </div>
            <div style="display:flex;gap:12px;flex-wrap:wrap;font-size:11px;color:var(--fg-muted)">
              <label><input type="checkbox" id="ap-desc" ${dcState.descenders ? 'checked' : ''}/> Scale for descenders</label>
              <label><input type="checkbox" id="ap-align" ${dcState.alignLeft ? 'checked' : ''}/> Align left edge</label>
            </div>
          </div>

          <div class="orn-card" style="display:flex;flex-direction:column;gap:8px">
            <div class="orn-card-head" style="margin-bottom:0">
              <strong>Live Galley Preview</strong>
              <span class="mini-card-sub">${dcState.heightLines} lines · ${dcState.chars} char · ${dcState.distanceEm.toFixed(2)}em</span>
            </div>
            <div class="orn-preview-box" id="ap-live-preview" style="font-family:'Garamontio','Libertinus Serif',Georgia,serif;font-size:15px;line-height:1.55;min-height:132px">
              <span style="${a.inlineStyle}">${escapeHTML(a.initChars)}</span><span style="font-variant:small-caps;letter-spacing:0.04em">${escapeHTML(a.leadText)}</span>${escapeHTML(a.bodyText)}
            </div>
            <label style="font-size:11px;color:var(--fg-muted)">Opening Paragraph Text:
              <textarea id="ap-sample" rows="2" style="width:100%;margin-top:3px;background:var(--bg-input);color:var(--fg-strong);border:1px solid var(--border-strong);border-radius:4px;padding:5px;font-size:11.5px">${escapeHTML(dcState.sampleText)}</textarea>
            </label>
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              <button type="button" class="small-btn btn-primary" id="ap-insert-xhtml">Insert XHTML into Editor</button>
              <button type="button" class="small-btn" id="ap-copy-css">📋 Copy Custom CSS</button>
            </div>
          </div>
        </div>
      `;
    } else if (activeTab === 'dropcaps') {
      bodyHTML = `
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;align-items:center">
          <label style="font-size:11.5px;color:var(--fg-muted)">Initial:
            <input type="text" id="orn-dc-letter" maxlength="2" value="${escapeHTML(sampleLetter)}" style="width:42px;text-align:center;margin-left:4px;background:var(--bg-input);color:var(--fg-strong);border:1px solid var(--border-strong);border-radius:4px;padding:3px"/>
          </label>
          <label style="font-size:11.5px;color:var(--fg-muted);flex:1;min-width:160px">Lead-In Phrase:
            <input type="text" id="orn-dc-lead" value="${escapeHTML(sampleLead)}" style="width:68%;margin-left:4px;background:var(--bg-input);color:var(--fg-strong);border:1px solid var(--border-strong);border-radius:4px;padding:3px 6px"/>
          </label>
        </div>
        <div class="orn-grid">
          ${DROP_CAP_PRESETS.map((p) => `
            <div class="orn-card">
              <div class="orn-card-head">
                <strong>${escapeHTML(p.name)}</strong>
                <span class="lib-val-pill clean">${escapeHTML(p.badge)}</span>
              </div>
              <div class="orn-preview-box" style="font-family:${p.font}">
                ${p.isSmallCapsOnly
                  ? `<span style="${p.previewCSS}">${escapeHTML(sampleLetter + sampleLead)}</span>${escapeHTML(sampleRest)}`
                  : `<span style="${p.previewCSS}">${escapeHTML(sampleLetter)}</span><span style="font-variant:small-caps;letter-spacing:0.04em">${escapeHTML(sampleLead)}</span>${escapeHTML(sampleRest)}`
                }
              </div>
              <div class="mini-card-sub" style="margin:6px 0">${escapeHTML(p.desc)}</div>
              <div style="display:flex;gap:6px;flex-wrap:wrap">
                <button type="button" class="small-btn btn-primary" data-insert-dc="${p.id}">Insert XHTML</button>
                <button type="button" class="small-btn" data-copy-dc-css="${p.id}">Copy CSS</button>
              </div>
            </div>
          `).join('')}
        </div>
      `;
    } else {
      bodyHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px">
          <span class="mini-card-sub">100% offline, EPUB 3 / Kindle Night-Mode safe (<code>currentColor</code>). Tip: to trace scanned PD ornaments to SVG for free offline, use <strong>Inkscape → Trace Bitmap</strong> (Potrace) or <strong>VTracer</strong>!</span>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <button type="button" class="small-btn" id="orn-copy-base-css">📋 Copy Scene-Break CSS</button>
            <button type="button" class="small-btn" id="orn-open-fleurons">❦ Commons Fleurons in SVG ↗</button>
            <button type="button" class="small-btn" id="orn-open-commons">🌐 Commons Printers’ Ornaments ↗</button>
          </div>
        </div>
        <div class="orn-grid orn-grid-fleurons">
          ${FLEURON_PRESETS.map((f) => `
            <div class="orn-card orn-fleuron-card">
              <div class="orn-card-head">
                <strong>${escapeHTML(f.name)}</strong>
                <span class="lib-val-pill muted">${escapeHTML(f.cat)}</span>
              </div>
              <div class="orn-fleuron-stage">${f.previewHTML}</div>
              <div style="display:flex;gap:6px;justify-content:center;margin-top:6px">
                <button type="button" class="small-btn btn-primary" data-insert-fl="${f.id}">Insert ${isMarkdown ? 'Markdown' : 'XHTML'}</button>
                <button type="button" class="small-btn" data-copy-fl="${f.id}">Copy</button>
              </div>
            </div>
          `).join('')}
        </div>
      `;
    }

    openModal(`
      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:8px">
        <h2 style="margin:0">❦ Drop Caps Studio &amp; Fleuron Library</h2>
        <span class="lib-val-pill clean">Affinity 2 + Vellum · Garamontio &amp; Libertinus ✓</span>
      </div>
      <div style="display:flex;gap:6px;margin-bottom:12px;border-bottom:1px solid var(--border);padding-bottom:8px;flex-wrap:wrap">
        <button type="button" class="small-btn ${activeTab === 'designer' ? 'btn-primary' : ''}" id="orn-tab-designer">🎛 Affinity-Style Drop Cap Studio</button>
        <button type="button" class="small-btn ${activeTab === 'dropcaps' ? 'btn-primary' : ''}" id="orn-tab-dc">🅰 Vellum Presets (${DROP_CAP_PRESETS.length})</button>
        <button type="button" class="small-btn ${activeTab === 'fleurons' ? 'btn-primary' : ''}" id="orn-tab-fl">❦ Fleurons &amp; SVG Library (${FLEURON_PRESETS.length})</button>
      </div>
      <div style="max-height:62vh;overflow-y:auto;padding-right:4px">${bodyHTML}</div>
      <div class="modal-footer" style="margin-top:12px">
        <button type="button" class="btn btn-primary" id="modal-cancel">Close</button>
      </div>
    `);

    const host = document.getElementById('modal-card');
    if (!host) return;
    host.style.maxWidth = '820px';
    host.style.width = '94vw';

    host.querySelector('#modal-cancel')?.addEventListener('click', () => {
      host.style.maxWidth = '';
      host.style.width = '';
      closeModal();
    });
    host.querySelector('#orn-tab-designer')?.addEventListener('click', () => { activeTab = 'designer'; render(); });
    host.querySelector('#orn-tab-dc')?.addEventListener('click', () => { activeTab = 'dropcaps'; render(); });
    host.querySelector('#orn-tab-fl')?.addEventListener('click', () => { activeTab = 'fleurons'; render(); });

    // Wire Affinity Publisher 2-style live controls
    const syncDesigner = () => {
      const a = buildAffinityDropCapArtifacts();
      const pv = host.querySelector('#ap-live-preview');
      if (pv) pv.innerHTML = `<span style="${a.inlineStyle}">${escapeHTML(a.initChars)}</span><span style="font-variant:small-caps;letter-spacing:0.04em">${escapeHTML(a.leadText)}</span>${escapeHTML(a.bodyText)}`;
      const dv = host.querySelector('#ap-dist-val');
      if (dv) dv.textContent = `${dcState.distanceEm.toFixed(2)}em`;
      const sv = host.querySelector('#ap-sc-val');
      if (sv) sv.textContent = String(dcState.smallCapsWords);
    };
    host.querySelector('#ap-lines')?.addEventListener('change', (e) => { dcState.heightLines = Number(e.target.value) || 3; syncDesigner(); });
    host.querySelector('#ap-chars')?.addEventListener('change', (e) => { dcState.chars = Number(e.target.value) || 1; syncDesigner(); });
    host.querySelector('#ap-dist')?.addEventListener('input', (e) => { dcState.distanceEm = Number(e.target.value) || 0.16; syncDesigner(); });
    host.querySelector('#ap-sc')?.addEventListener('input', (e) => { dcState.smallCapsWords = Number(e.target.value) || 0; syncDesigner(); });
    host.querySelector('#ap-font')?.addEventListener('change', (e) => { dcState.font = e.target.value; syncDesigner(); });
    host.querySelector('#ap-border')?.addEventListener('change', (e) => { dcState.borderStyle = e.target.value; syncDesigner(); });
    host.querySelector('#ap-color')?.addEventListener('change', (e) => { dcState.color = e.target.value; syncDesigner(); });
    host.querySelector('#ap-desc')?.addEventListener('change', (e) => { dcState.descenders = e.target.checked; syncDesigner(); });
    host.querySelector('#ap-align')?.addEventListener('change', (e) => { dcState.alignLeft = e.target.checked; syncDesigner(); });
    host.querySelector('#ap-sample')?.addEventListener('input', (e) => { dcState.sampleText = e.target.value; syncDesigner(); });
    host.querySelector('#ap-insert-xhtml')?.addEventListener('click', () => {
      const a = buildAffinityDropCapArtifacts();
      insertAtCursor(a.xhtml);
      host.style.maxWidth = '';
      host.style.width = '';
      closeModal();
      toast?.(`Inserted custom ${dcState.heightLines}-line Drop Cap XHTML`);
    });
    host.querySelector('#ap-copy-css')?.addEventListener('click', () => {
      const a = buildAffinityDropCapArtifacts();
      copyText(a.css);
      toast?.('Copied custom Affinity-style Drop Cap CSS');
    });

    host.querySelector('#orn-dc-letter')?.addEventListener('input', (e) => {
      sampleLetter = (e.target.value || 'T').slice(0, 2);
      render();
      const inp = host.querySelector('#orn-dc-letter');
      if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
    });
    host.querySelector('#orn-dc-lead')?.addEventListener('input', (e) => {
      sampleLead = e.target.value;
    });

    host.querySelectorAll('[data-insert-dc]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const p = DROP_CAP_PRESETS.find((x) => x.id === btn.dataset.insertDc);
        if (!p) return;
        const snippet = p.xhtml(sampleLetter || 'T', sampleLead, sampleRest);
        insertAtCursor(snippet);
        host.style.maxWidth = '';
        host.style.width = '';
        closeModal();
        toast?.(`Inserted ${p.name} drop cap`);
      });
    });
    host.querySelectorAll('[data-copy-dc-css]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const p = DROP_CAP_PRESETS.find((x) => x.id === btn.dataset.copyDcCss);
        if (p) { copyText(p.css); toast?.(`Copied ${p.name} CSS`); }
      });
    });
    host.querySelectorAll('[data-insert-fl]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const f = FLEURON_PRESETS.find((x) => x.id === btn.dataset.insertFl);
        if (!f) return;
        insertAtCursor(isMarkdown ? f.md : f.xhtml);
        host.style.maxWidth = '';
        host.style.width = '';
        closeModal();
        toast?.(`Inserted ${f.name}`);
      });
    });
    host.querySelectorAll('[data-copy-fl]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const f = FLEURON_PRESETS.find((x) => x.id === btn.dataset.copyFl);
        if (f) { copyText(isMarkdown ? f.md : f.xhtml); toast?.(`Copied ${f.name}`); }
      });
    });
    host.querySelector('#orn-copy-base-css')?.addEventListener('click', () => {
      copyText(ORNAMENT_BASE_CSS);
      toast?.('Copied ornamental scene-break CSS');
    });
    host.querySelector('#orn-open-fleurons')?.addEventListener('click', () => {
      openExternal?.('https://commons.wikimedia.org/wiki/Category:Fleurons_in_SVG');
    });
    host.querySelector('#orn-open-commons')?.addEventListener('click', () => {
      openExternal?.('https://commons.wikimedia.org/wiki/Category:Printers%27_ornaments');
    });
  };

  render();
}
