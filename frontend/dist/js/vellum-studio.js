// Vellum-Inspired Book Design Studio for Ebookbuild Studio:
// 1. Named Book Style Gallery (8 Press-Ready Styles) + Live Page Preview + Clean CSS Generator
// 2. Front Matter & Back Matter Element Wizards (10 1-Click EPUB 3 XHTML Scaffolds)
// 3. Special Editorial Blocks (Text Messages, Letters, Newspaper Clippings, Emails, Terminal, Callouts)
// 4. Store-Specific Build Profiles & Smart Link Swapper (KDP, Apple, Kobo, B&N, Google Play, Direct)

import { api } from './api.js';
import { escapeHTML } from './editor.js';
import { renderPrintInteriorView, renderWritingGoalsView, renderEndnotesView, wireAtticusHandlers } from './atticus-studio.js';

const BOOK_STYLES = [
  {
    id: 'motley-archival',
    name: 'Motley Archival Classic',
    tagline: 'Fine-press British literary elegance · Centred small-caps headings · Fleuron breaks',
    font: '"Literata", "Garamontio", Georgia, serif',
    headFont: '"Literata", "Garamontio", Georgia, serif',
    align: 'center',
    numStyle: 'Chapter One',
    divider: '❦',
    leadIn: 'dropcap-sc',
    sceneBreak: '❦',
    bodyIndent: '1.4em',
    lineHeight: '1.52',
    accent: '#8B262B',
  },
  {
    id: 'meridian',
    name: 'Meridian Literary',
    tagline: 'Vellum-style airy modern fiction · Italic chapter numerals · Flush-left elegance',
    font: '"Literata", Georgia, serif',
    headFont: '"Literata", Georgia, serif',
    align: 'left',
    numStyle: 'CHAPTER 1',
    divider: 'rule',
    leadIn: 'sc-line',
    sceneBreak: '* * *',
    bodyIndent: '1.5em',
    lineHeight: '1.55',
    accent: '#2B4C7E',
  },
  {
    id: 'artisan',
    name: 'Artisan Ornamental',
    tagline: 'Classic trade novel with ornamental borders, generous drop caps & ✦ fleurons',
    font: '"Garamontio", "Libertinus Serif", Georgia, serif',
    headFont: '"Libertinus Display", "Garamontio", Georgia, serif',
    align: 'center',
    numStyle: 'I.',
    divider: '— ✦ —',
    leadIn: 'dropcap-sc',
    sceneBreak: '— ✦ —',
    bodyIndent: '1.5em',
    lineHeight: '1.5',
    accent: '#6B4226',
  },
  {
    id: 'trace-nonfiction',
    name: 'Trace Modern Non-Fiction',
    tagline: 'Crisp sans-serif headings · Left-accent callouts · Unindented paragraph rhythm',
    font: '"Charis SIL", Georgia, serif',
    headFont: '"Libertinus Sans", "Roboto", sans-serif',
    align: 'left',
    numStyle: '1',
    divider: 'rule',
    leadIn: 'noindent',
    sceneBreak: '✦',
    bodyIndent: '0',
    lineHeight: '1.58',
    accent: '#D31F26',
  },
  {
    id: 'gothic',
    name: 'Gothic Penny Dreadful',
    tagline: 'Dramatic double-ruled banners · Bold antique serif · Atmospheric 19th-century flair',
    font: '"Vollkorn", Georgia, serif',
    headFont: '"Libertinus Display", "Vollkorn", serif',
    align: 'center',
    numStyle: 'CHAPTER I',
    divider: 'double-rule',
    leadIn: 'dropcap-only',
    sceneBreak: '❖',
    bodyIndent: '1.6em',
    lineHeight: '1.5',
    accent: '#4A1D24',
  },
  {
    id: 'academic',
    name: 'Academic Critical Edition',
    tagline: 'Oxford-grade scholarly typography · Clean section hierarchy · Hanging bibliography',
    font: '"Libertinus Serif", "Charis SIL", serif',
    headFont: '"Libertinus Serif", Georgia, serif',
    align: 'left',
    numStyle: '1.',
    divider: 'rule',
    leadIn: 'noindent',
    sceneBreak: '§',
    bodyIndent: '1.2em',
    lineHeight: '1.48',
    accent: '#1E3A5F',
  },
  {
    id: 'scifi-tech',
    name: 'Sci-Fi & Technical Mono',
    tagline: 'Monospace chapter badges · High-contrast sans body · Built for terminal & log blocks',
    font: '"Libertinus Sans", "Roboto", sans-serif',
    headFont: '"Cascadia Mono", "Libertinus Mono", monospace',
    align: 'left',
    numStyle: 'LOG 01',
    divider: 'rule',
    leadIn: 'noindent',
    sceneBreak: '///',
    bodyIndent: '0',
    lineHeight: '1.55',
    accent: '#0E7490',
  },
  {
    id: 'chapbook-poetry',
    name: 'Chapbook Poetry',
    tagline: 'Delicate small-press verse margins · Hanging wraps · Quiet fleuron intervals',
    font: '"Sorts Mill Goudy", "Garamontio", serif',
    headFont: '"Sorts Mill Goudy", Georgia, serif',
    align: 'center',
    numStyle: 'I',
    divider: '❦',
    leadIn: 'noindent',
    sceneBreak: '❦',
    bodyIndent: '0',
    lineHeight: '1.65',
    accent: '#5B4636',
  },
];

const BOOK_ELEMENTS = [
  { kind: 'half-title',       group: 'Front Matter', icon: '📖', title: 'Half-Title Page',     file: 'halftitle.xhtml',        desc: 'Minimalist opening page displaying only the book title.' },
  { kind: 'titlepage',        group: 'Front Matter', icon: '🏛', title: 'Title Page',          file: 'titlepage.xhtml',        desc: 'Full title, subtitle, author, and imprint from metadata.json.' },
  { kind: 'copyright',        group: 'Front Matter', icon: '©',  title: 'Copyright & Imprint', file: 'copyright.xhtml',        desc: 'Auto-populated ISBN-13, copyright year, DRM-Free notice & colophon.' },
  { kind: 'dedication',       group: 'Front Matter', icon: '❦',  title: 'Dedication',          file: 'dedication.xhtml',       desc: 'Centred italic dedication page wired to epub:type="dedication".' },
  { kind: 'epigraph',         group: 'Front Matter', icon: '❝',  title: 'Epigraph',            file: 'epigraph.xhtml',         desc: 'Typeset opening quotation with right-aligned em-dash attribution.' },
  { kind: 'dramatis',         group: 'Front Matter', icon: '🎭', title: 'Dramatis Personae',   file: 'dramatis-personae.xhtml', desc: 'Motley Press editorial cast-of-characters guide.' },
  { kind: 'also-by',          group: 'Back Matter',  icon: '📚', title: 'Also By + Smart Review Link', file: 'also-by.xhtml', desc: 'Includes {{STORE_SERIES_URL}} & {{STORE_REVIEW_URL}} store-swap tokens!' },
  { kind: 'acknowledgements', group: 'Back Matter',  icon: '🙏', title: 'Acknowledgements',    file: 'acknowledgements.xhtml', desc: 'Thank editors, archivists, proofreaders, and early readers.' },
  { kind: 'about-author',     group: 'Back Matter',  icon: '✍',  title: 'About the Author',    file: 'about-the-author.xhtml', desc: 'Author bio + {{STORE_AUTHOR_URL}} smart link.' },
  { kind: 'colophon',         group: 'Back Matter',  icon: '✒',  title: 'Colophon',            file: 'colophon.xhtml',         desc: 'Fine-press production note crediting typography & DRM-free craft.' },
];

const SPECIAL_BLOCKS = [
  {
    id: 'sms',
    name: 'Text Message Thread (SMS / iMessage)',
    desc: 'Vellum-style left/right speech bubbles for modern fiction dialogues.',
    xhtml: `<div class="sms-thread">
\t<p class="sms-meta">Today, 14:22</p>
\t<p class="sms-them">Did you check the manuscript proofs yet?</p>
\t<p class="sms-me">Just finished! EPUBCheck came back zero errors.</p>
\t<p class="sms-them">Brilliant — let’s send it to print tonight.</p>
</div>`,
  },
  {
    id: 'letter',
    name: 'Handwritten Letter / Diary Entry',
    desc: 'Indented epistolary letter block with right-aligned date, salutation & signature.',
    xhtml: `<div class="letter-block">
\t<p class="letter-date">14 October 1934 · Abbottsville, Connecticut</p>
\t<p class="letter-salutation">My dear Willard,</p>
\t<p class="noindent">The autumn leaves have turned early along the lane, and the old Franklin still refuses to start on cold mornings.</p>
\t<p class="letter-sign">Ever yours,<br/><i>Nancy</i></p>
</div>`,
  },
  {
    id: 'newspaper',
    name: 'Newspaper Clipping Box',
    desc: 'Motley Press archival broadsheet clipping with double rules and centred headline.',
    xhtml: `<div class="newspaper">
\t<p class="newspaper center"><strong>AN ACCEPTABLE PRESENT</strong></p>
\t<hr class="newspaper"/>
\t<p class="noindent-newspaper">Just published, fitted up in an elegant box, price £1. 8s. plain, or £1. 14s. beautifully coloured — sold by all Booksellers and Stationers.</p>
</div>`,
  },
  {
    id: 'email',
    name: 'Email / Official Dispatch',
    desc: 'Clean monospace header fields (From / To / Subject) + message body.',
    xhtml: `<div class="email-block">
\t<p class="email-head"><strong>From:</strong> editor@motleypress.co.uk<br/><strong>To:</strong> production@motleypress.co.uk<br/><strong>Subject:</strong> Final ARC Checksums Approved</p>
\t<p class="noindent">All chapter proofs and ONIX 3.0 records are signed off for release.</p>
</div>`,
  },
  {
    id: 'callout',
    name: 'Non-Fiction Callout / Key Takeaway',
    desc: 'Atticus-style bordered takeaway box for guides, textbooks & workbooks.',
    xhtml: `<aside class="callout-box">
\t<p class="callout-title">Key Takeaway</p>
\t<p class="noindent">Own your ISBN block from Nielsen BookData or Bowker so your imprint — not a single retailer — controls your catalogue forever.</p>
</aside>`,
  },
  {
    id: 'terminal',
    name: 'Archival Terminal / CLI Transcript',
    desc: 'Fixed-width terminal output block for technical manuals & historical computing.',
    xhtml: `<div class="terminal">
\t<p class="terminal">user@studio:~$ cal September 1967</p>
\t<p class="terminal">Labor Day: Monday, 4 September 1967</p>
</div>`,
  },
];

const DEFAULT_STORES = [
  { id: 'kdp',    name: 'Amazon Kindle',     reviewUrl: 'https://www.amazon.co.uk/review/create-review?asin=YOUR_ASIN', seriesUrl: 'https://www.amazon.co.uk/stores/author/YOUR_AUTHOR', authorUrl: 'https://motleypress.co.uk', enabled: true },
  { id: 'apple',  name: 'Apple Books',       reviewUrl: 'https://books.apple.com/book/idYOUR_ID', seriesUrl: 'https://books.apple.com/author/YOUR_AUTHOR', authorUrl: 'https://motleypress.co.uk', enabled: true },
  { id: 'kobo',   name: 'Rakuten Kobo',      reviewUrl: 'https://www.kobo.com/ebook/YOUR-BOOK', seriesUrl: 'https://www.kobo.com/search?query=YOUR+AUTHOR', authorUrl: 'https://motleypress.co.uk', enabled: true },
  { id: 'bn',     name: 'Barnes & Noble',    reviewUrl: 'https://www.barnesandnoble.com/w/YOUR-BOOK', seriesUrl: 'https://www.barnesandnoble.com/s/YOUR-AUTHOR', authorUrl: 'https://motleypress.co.uk', enabled: false },
  { id: 'gplay',  name: 'Google Play Books', reviewUrl: 'https://play.google.com/store/books/details?id=YOUR_ID', seriesUrl: 'https://play.google.com/store/search?q=YOUR+AUTHOR&c=books', authorUrl: 'https://motleypress.co.uk', enabled: false },
  { id: 'direct', name: 'Direct / DRM-Free', reviewUrl: 'https://motleypress.co.uk/reviews', seriesUrl: 'https://motleypress.co.uk/catalogue', authorUrl: 'https://motleypress.co.uk', enabled: true },
];

export const VELLUM_SPECIAL_BLOCKS_CSS = `/* Vellum & Atticus Special Editorial Blocks */
.sms-thread { margin: 1.2em auto; max-width: 30em; display: flex; flex-direction: column; gap: 0.45em; }
.sms-meta { text-align: center; font-size: 0.78em; opacity: 0.7; text-indent: 0; margin: 0.2em 0; }
.sms-them, .sms-me { margin: 0; padding: 0.55em 0.85em; border-radius: 1em; max-width: 82%; text-indent: 0; line-height: 1.4; }
.sms-them { align-self: flex-start; background: rgba(128,128,128,0.16); border-bottom-left-radius: 0.25em; }
.sms-me { align-self: flex-end; background: rgba(37,99,235,0.18); border-bottom-right-radius: 0.25em; }

.letter-block { margin: 1.4em 1.5em; padding: 0.9em 1.2em; border-left: 2px solid currentColor; font-style: italic; }
.letter-date { text-align: right; font-style: normal; font-size: 0.88em; margin-bottom: 0.8em; text-indent: 0; }
.letter-salutation { margin-bottom: 0.5em; text-indent: 0; }
.letter-sign { text-align: right; margin-top: 0.9em; text-indent: 0; }

.newspaper { margin: 1.3em 0.8em; padding: 0.9em 1.1em; border-top: 3px double currentColor; border-bottom: 3px double currentColor; font-size: 0.93em; }
.noindent-newspaper { text-indent: 0; margin: 0.5em 0; }
hr.newspaper { border: 0; border-top: 1px solid currentColor; margin: 0.6em 0; }

.email-block { margin: 1.2em 0.6em; padding: 0.8em 1em; border: 1px solid rgba(128,128,128,0.45); border-radius: 4px; }
.email-head { font-family: monospace; font-size: 0.86em; margin: 0 0 0.7em 0; padding-bottom: 0.5em; border-bottom: 1px solid rgba(128,128,128,0.3); text-indent: 0; }

.callout-box { margin: 1.3em 0; padding: 0.9em 1.1em; border-left: 4px solid #8B262B; background: rgba(139,38,43,0.07); border-radius: 0 4px 4px 0; }
.callout-title { font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; font-size: 0.84em; margin: 0 0 0.45em 0; text-indent: 0; }

.terminal { margin: 1.1em 0; padding: 0.75em 0.95em; font-family: "Cascadia Mono", "Libertinus Mono", monospace; font-size: 0.86em; border: 1px solid rgba(128,128,128,0.4); border-radius: 4px; background: rgba(128,128,128,0.1); }
p.terminal { margin: 0.15em 0; text-indent: 0; padding: 0; border: 0; background: transparent; }`;

export function generateBookStyleCSS(cfg) {
  const st = BOOK_STYLES.find((s) => s.id === cfg.styleId) || BOOK_STYLES[0];
  const font = cfg.bodyFont || st.font;
  const headFont = cfg.headFont || st.headFont;
  const accent = cfg.accent || st.accent;
  const bodySize = cfg.bodySize || '1em';
  const lineHeight = cfg.lineHeight || st.lineHeight;
  const bodyIndent = cfg.paraStyle === 'block' ? '0' : (cfg.paraStyle === 'indent' ? '1.4em' : st.bodyIndent);
  const align = cfg.align || st.align;
  const leadIn = cfg.leadIn || st.leadIn;
  const divider = cfg.divider ?? st.divider;
  const sceneBreak = cfg.sceneBreak ?? st.sceneBreak;

  const headingRuleCSS = divider === 'rule'
    ? `h1.heading::after, h1.chapter-title::after {\n\tcontent: "";\n\tdisplay: block;\n\twidth: 4.5em;\n\theight: 1px;\n\tbackground: ${accent};\n\tmargin: ${align === 'center' ? '0.6em auto 0' : '0.6em 0 0'};\n\topacity: 0.7;\n}`
    : divider === 'double-rule'
      ? `h1.heading, h1.chapter-title {\n\tborder-top: 2px solid ${accent};\n\tborder-bottom: 3px double ${accent};\n\tpadding: 0.45em 0;\n}`
      : (divider && divider !== 'none')
        ? `h1.heading::after, h1.chapter-title::after {\n\tcontent: "${divider.replace(/"/g, '\\"')}";\n\tdisplay: block;\n\tfont-size: 0.72em;\n\tmargin-top: 0.4em;\n\tcolor: ${accent};\n\tletter-spacing: 0.18em;\n}`
        : '';

  const dropcapCSS = (leadIn === 'dropcap-sc' || leadIn === 'dropcap-only')
    ? `span.initial, p.first-para::first-letter {\n\tfloat: left;\n\tfont-family: ${headFont};\n\tfont-size: 3.1em;\n\tline-height: 0.84;\n\tpadding-right: 0.1em;\n\tpadding-top: 0.05em;\n\tcolor: ${accent};\n\tfont-weight: 700;\n}`
    : '';
  const scLeadCSS = (leadIn === 'dropcap-sc' || leadIn === 'sc-line')
    ? `span.sc, p.first-para::first-line { font-variant: small-caps; letter-spacing: 0.04em; }`
    : `span.sc { font-variant: small-caps; letter-spacing: 0.04em; }`;

  return `/* Book Style: ${st.name} */

body {
\tfont-family: ${font};
\tfont-size: ${bodySize};
\tline-height: ${lineHeight};
\tmargin: 0;
\tpadding: 0;
\ttext-align: justify;
\thyphens: auto;
}

h1, h2, h3, .heading, .chapter-title {
\tfont-family: ${headFont};
\ttext-align: ${align};
\tfont-weight: 700;
\tpage-break-after: avoid;
\tbreak-after: avoid;
}

h1.heading, h1.chapter-title {
\tfont-size: 1.75em;
\tmargin: 2.2em 0 1.2em 0;
\tletter-spacing: 0.03em;
}

.chapter-num {
\tdisplay: block;
\tfont-size: 0.62em;
\tletter-spacing: 0.16em;
\ttext-transform: uppercase;
\tcolor: ${accent};
\tmargin-bottom: 0.35em;
\tfont-weight: 600;
}

${headingRuleCSS}

p {
\tmargin: ${bodyIndent === '0' ? '0 0 0.85em 0' : '0'};
\ttext-indent: ${bodyIndent};
}

p.noindent, p.first-para { text-indent: 0; }
p.top { margin-top: 1em; }
p.center { text-align: center; text-indent: 0; }
p.right { text-align: right; text-indent: 0; }

p.scene-break {
\ttext-align: center;
\ttext-indent: 0;
\tmargin: 1.4em 0;
\tletter-spacing: 0.25em;
\tcolor: ${accent};
}
p.scene-break::before { content: "${String(sceneBreak || '❦').replace(/"/g, '\\"')}"; }

${dropcapCSS}
${scLeadCSS}

.title-page { text-align: center; margin-top: 20%; }
.book-title { font-size: 2.2em; margin-bottom: 0.35em; }
.book-subtitle { font-size: 1.15em; font-style: italic; text-indent: 0; margin-bottom: 2em; }
.book-author { font-size: 1.2em; letter-spacing: 0.08em; text-transform: uppercase; text-indent: 0; }
.book-imprint { margin-top: 3.5em; font-size: 0.9em; letter-spacing: 0.1em; text-indent: 0; }
.copyright-page p { font-size: 0.86em; line-height: 1.45; margin-bottom: 0.45em; }
blockquote, .epigraph { margin: 1.2em 1.8em; font-style: italic; }

${VELLUM_SPECIAL_BLOCKS_CSS}`;
}

export async function renderVellumStudioTab(container, tab, hooks) {
  if (!tab.vellumState) {
    let savedStores = DEFAULT_STORES.map((s) => ({ ...s }));
    try {
      const raw = hooks.getSetting ? hooks.getSetting('vellumStoreProfiles') : '';
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length) savedStores = parsed;
      }
    } catch (_) {}
    tab.vellumState = {
      sub: tab.initialSub || 'styles', // styles | print | goals | elements | blocks | endnotes | stores
      styleId: 'motley-archival',
      bodyFont: '',
      headFont: '',
      accent: '#8B262B',
      bodySize: '1em',
      lineHeight: '1.52',
      paraStyle: 'indent', // indent | block
      align: 'center',
      numStyle: 'Chapter One',
      divider: '❦',
      leadIn: 'dropcap-sc',
      sceneBreak: '❦',
      previewPaper: 'sepia', // sepia | light | dark
      stores: savedStores,
      storeResults: [],
      busy: false,
      atticusLoaded: false,
      goal: null,
      pacing: null,
      sessions: [],
      endnoteResult: null,
    };
  }
  const st = tab.vellumState;
  const activeProj = hooks.getProjectPath ? hooks.getProjectPath() : '';
  if (activeProj && st.sub === 'goals' && !st.atticusLoaded) {
    try {
      const [goal, pacing, sessions] = await Promise.all([
        api.getWritingGoal().catch(() => null),
        api.getChapterPacingStats().catch(() => null),
        api.listWritingSessions(30).catch(() => []),
      ]);
      st.goal = goal;
      st.pacing = pacing;
      st.sessions = sessions || [];
      st.atticusLoaded = true;
    } catch (_) {}
  }
  const curStyle = BOOK_STYLES.find((s) => s.id === st.styleId) || BOOK_STYLES[0];
  const effFont = st.bodyFont || curStyle.font;
  const effHeadFont = st.headFont || curStyle.headFont;
  const effAccent = st.accent || curStyle.accent;
  const effLH = st.lineHeight || curStyle.lineHeight;
  const effIndent = st.paraStyle === 'block' ? '0' : '1.4em';
  const generatedCSS = generateBookStyleCSS(st);

  const rerender = () => renderVellumStudioTab(container, tab, hooks);

  const paperStyles = {
    sepia: { bg: '#EFE3C8', fg: '#5B4636', head: '#463222', border: '#CBB794' },
    light: { bg: '#FFFFFF', fg: '#1D1D1D', head: '#111111', border: '#DDD' },
    dark:  { bg: '#1B1C1E', fg: '#DCDCDC', head: '#F3F3F3', border: '#383B42' },
  };
  const pp = paperStyles[st.previewPaper] || paperStyles.sepia;

  const renderStylesView = () => {
    const sampleDrop = (st.leadIn === 'dropcap-sc' || st.leadIn === 'dropcap-only')
      ? `<span style="float:left;font-size:3em;line-height:0.84;padding-right:6px;padding-top:2px;color:${effAccent};font-weight:700;font-family:${effHeadFont}">T</span>`
      : 'T';
    const sampleLead = (st.leadIn === 'dropcap-sc' || st.leadIn === 'sc-line')
      ? `<span style="font-variant:small-caps;letter-spacing:0.04em">he year was 1934,</span>`
      : `he year was 1934,`;

    return `
      <div style="display:grid;grid-template-columns:minmax(320px,1.15fr) minmax(300px,1fr);gap:14px;align-items:start">
        <div>
          <div class="mini-card" style="margin-bottom:12px">
            <div class="mini-card-head">
              <strong>1. Pick a Named Book Style (8 Press-Ready Presets)</strong>
              <span class="lib-val-pill clean">100% Clean Editable CSS</span>
            </div>
            <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(195px,1fr));gap:7px;margin-top:8px">
              ${BOOK_STYLES.map((b) => `
                <button type="button" class="ref-result-item ${st.styleId === b.id ? 'active-style' : ''}" data-vs-style="${b.id}" style="${st.styleId === b.id ? `border-color:var(--accent);background:var(--bg-hover)` : ''}">
                  <div class="ref-result-head">
                    <strong>${escapeHTML(b.name)}</strong>
                    <span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${b.accent}"></span>
                  </div>
                  <div class="ref-result-sub">${escapeHTML(b.tagline)}</div>
                </button>
              `).join('')}
            </div>
          </div>

          <div class="mini-card" style="margin-bottom:12px">
            <div class="mini-card-head"><strong>2. Chapter Heading &amp; First-Paragraph Customiser</strong></div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px">
              <div class="field"><label>Chapter Label Style</label>
                <select id="vs-num">
                  ${['Chapter One', 'CHAPTER 1', 'CHAPTER I', 'I.', '1', 'LOG 01'].map((v) => `<option value="${v}" ${st.numStyle === v ? 'selected' : ''}>${v}</option>`).join('')}
                </select>
              </div>
              <div class="field"><label>Heading Alignment</label>
                <select id="vs-align">
                  <option value="center" ${st.align === 'center' ? 'selected' : ''}>Centred (Classic Trade)</option>
                  <option value="left" ${st.align === 'left' ? 'selected' : ''}>Flush Left (Modern)</option>
                </select>
              </div>
              <div class="field"><label>Heading Ornament / Divider</label>
                <select id="vs-div">
                  <option value="❦" ${st.divider === '❦' ? 'selected' : ''}>Aldus Fleuron (❦)</option>
                  <option value="— ✦ —" ${st.divider === '— ✦ —' ? 'selected' : ''}>Rule &amp; Star (— ✦ —)</option>
                  <option value="rule" ${st.divider === 'rule' ? 'selected' : ''}>Clean Accent Rule</option>
                  <option value="double-rule" ${st.divider === 'double-rule' ? 'selected' : ''}>Gothic Double Banner Rule</option>
                  <option value="none" ${st.divider === 'none' ? 'selected' : ''}>None</option>
                </select>
              </div>
              <div class="field"><label>First Paragraph Treatment</label>
                <select id="vs-lead">
                  <option value="dropcap-sc" ${st.leadIn === 'dropcap-sc' ? 'selected' : ''}>Drop Cap + Small-Caps Lead-In</option>
                  <option value="sc-line" ${st.leadIn === 'sc-line' ? 'selected' : ''}>Small-Caps Lead-In Only</option>
                  <option value="dropcap-only" ${st.leadIn === 'dropcap-only' ? 'selected' : ''}>Drop Cap Only</option>
                  <option value="noindent" ${st.leadIn === 'noindent' ? 'selected' : ''}>Clean Flush Left (No Indent)</option>
                </select>
              </div>
              <div class="field"><label>Scene Break Ornament</label>
                <select id="vs-scene">
                  ${['❦', '— ✦ —', '* * *', '✦', '❖', '§', '///'].map((v) => `<option value="${v}" ${st.sceneBreak === v ? 'selected' : ''}>${v}</option>`).join('')}
                </select>
              </div>
              <div class="field"><label>Accent / Drop-Cap Colour</label>
                <input type="color" id="vs-accent" value="${escapeHTML(effAccent)}" style="width:100%;height:30px;padding:2px;background:var(--bg-input);border:1px solid var(--border);border-radius:4px"/>
              </div>
              <div class="field"><label>Body Font Family (WYSIWYG)</label>
                <select id="vs-bfont">
                  <option value="" ${!st.bodyFont ? 'selected' : ''}>Style Default</option>
                  <option value='"Literata", Georgia, serif' ${st.bodyFont === '"Literata", Georgia, serif' ? 'selected' : ''}>Literata (Book Serif)</option>
                  <option value='"Garamontio", Georgia, serif' ${st.bodyFont === '"Garamontio", Georgia, serif' ? 'selected' : ''}>Garamontio (Fine Press)</option>
                  <option value='"Charis SIL", Georgia, serif' ${st.bodyFont === '"Charis SIL", Georgia, serif' ? 'selected' : ''}>Charis SIL (Charter)</option>
                  <option value='"Libertinus Serif", Georgia, serif' ${st.bodyFont === '"Libertinus Serif", Georgia, serif' ? 'selected' : ''}>Libertinus Serif</option>
                  <option value='"Vollkorn", Georgia, serif' ${st.bodyFont === '"Vollkorn", Georgia, serif' ? 'selected' : ''}>Vollkorn</option>
                  <option value='"Libertinus Sans", sans-serif' ${st.bodyFont === '"Libertinus Sans", sans-serif' ? 'selected' : ''}>Libertinus Sans</option>
                </select>
              </div>
              <div class="field"><label>Paragraph Style</label>
                <select id="vs-pstyle">
                  <option value="indent" ${st.paraStyle !== 'block' ? 'selected' : ''}>Classic First-Line Indent (1.4em)</option>
                  <option value="block" ${st.paraStyle === 'block' ? 'selected' : ''}>Modern Block Spacing (0 indent)</option>
                </select>
              </div>
              <div class="field"><label>Line Height: ${escapeHTML(effLH)}</label>
                <input type="range" id="vs-lh" min="1.3" max="1.85" step="0.02" value="${escapeHTML(effLH)}" style="width:100%"/>
              </div>
              <div class="field"><label>Body Scale: ${escapeHTML(st.bodySize || '1em')}</label>
                <select id="vs-bsize">
                  ${['0.95em', '1em', '1.05em', '1.1em', '1.15em'].map((v) => `<option value="${v}" ${(st.bodySize || '1em') === v ? 'selected' : ''}>${v}</option>`).join('')}
                </select>
              </div>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">
              <button type="button" class="btn btn-primary" id="vs-apply-css" ${activeProj ? '' : 'disabled'}>✨ Write / Update Clean Book CSS in Project</button>
              <button type="button" class="small-btn" id="vs-copy-css">📋 Copy Generated CSS</button>
            </div>
          </div>
        </div>

        <div class="mini-card">
          <div class="mini-card-head">
            <strong>Live Book Page Preview</strong>
            <div class="seg-group">
              <button type="button" class="seg-btn ${st.previewPaper === 'sepia' ? 'active' : ''}" data-vs-paper="sepia">Sepia</button>
              <button type="button" class="seg-btn ${st.previewPaper === 'light' ? 'active' : ''}" data-vs-paper="light">Light</button>
              <button type="button" class="seg-btn ${st.previewPaper === 'dark' ? 'active' : ''}" data-vs-paper="dark">Dark</button>
            </div>
          </div>
          <div style="margin-top:8px;padding:26px 28px;border-radius:6px;border:1px solid ${pp.border};background:${pp.bg};color:${pp.fg};font-family:${effFont};line-height:${effLH};min-height:360px">
            <div style="text-align:${st.align};margin-bottom:18px;${st.divider === 'double-rule' ? `border-top:2px solid ${effAccent};border-bottom:3px double ${effAccent};padding:8px 0` : ''}">
              <div style="font-family:${effHeadFont};font-size:11px;letter-spacing:0.16em;text-transform:uppercase;color:${effAccent};margin-bottom:4px;font-weight:700">${escapeHTML(st.numStyle)}</div>
              <div style="font-family:${effHeadFont};font-size:24px;font-weight:700;color:${pp.head}">The Dark Pillar</div>
              ${st.divider === 'rule' ? `<div style="width:60px;height:1px;background:${effAccent};margin:${st.align === 'center' ? '8px auto 0' : '8px 0 0'};opacity:0.75"></div>`
                : (st.divider !== 'none' && st.divider !== 'double-rule') ? `<div style="font-size:14px;color:${effAccent};margin-top:6px;letter-spacing:0.18em">${escapeHTML(st.divider)}</div>` : ''}
            </div>
            <p style="margin:0;text-align:justify;font-size:14.5px">${sampleDrop}${sampleLead} the occasion was a blithe Saturday morning in June when Willard drove north toward Connecticut, longing to leave the unshaded streets behind.</p>
            <p style="margin:${effIndent === '0' ? '10px 0 0' : '0'};text-indent:${effIndent};text-align:justify;font-size:14.5px">A whim overtook him not far from his destination, and he veered onto a narrow lane overgrown with honeysuckle.</p>
            <div style="text-align:center;margin:16px 0;color:${effAccent};letter-spacing:0.22em;font-size:14px">${escapeHTML(st.sceneBreak)}</div>
            <p style="margin:0;text-align:justify;font-size:14.5px">Later, on the porch rocker, he realised Abbottsville was the point from which there was no turning back.</p>
          </div>
          <details style="margin-top:10px">
            <summary style="cursor:pointer;font-size:12px;color:var(--fg-muted)">Inspect Generated CSS (${generatedCSS.split('\n').length} lines)</summary>
            <pre style="margin-top:6px;max-height:220px;overflow:auto;padding:8px;background:var(--bg-workbench);border:1px solid var(--border);border-radius:4px;font-size:11px">${escapeHTML(generatedCSS)}</pre>
          </details>
        </div>
      </div>
    `;
  };

  const renderElementsView = () => `
    <div class="mini-card" style="margin-bottom:12px">
      <div class="mini-card-head">
        <span><strong>Front Matter &amp; Back Matter Element Wizards</strong> — Auto-Populated From <code>metadata.json</code></span>
        <span class="lib-val-pill clean">Auto-Wires Spine &amp; EPUB Semantics</span>
      </div>
      <p class="mini-card-sub" style="margin-top:4px">One click generates a valid EPUB 3 XHTML file linked to your stylesheet, sets its <code>epub:type</code> landmark role, and inserts it into the front or back of <code>metadata.json</code>.</p>
    </div>
    <div class="css-ref-grid">
      ${BOOK_ELEMENTS.map((el) => `
        <div class="mini-card css-ref-card">
          <div>
            <div class="mini-card-head">
              <strong>${el.icon} ${escapeHTML(el.title)}</strong>
              <span class="lib-val-pill ${el.group === 'Front Matter' ? 'clean' : 'muted'}">${escapeHTML(el.group)}</span>
            </div>
            <div class="mini-card-sub" style="margin-top:4px"><code>${escapeHTML(el.file)}</code></div>
            <div style="font-size:12px;margin-top:5px;line-height:1.45">${escapeHTML(el.desc)}</div>
          </div>
          <div style="margin-top:8px;display:flex;justify-content:flex-end">
            <button type="button" class="btn btn-primary" style="padding:3px 10px;font-size:12px" data-vs-elem="${el.kind}" ${activeProj ? '' : 'disabled'}>+ Generate &amp; Open</button>
          </div>
        </div>
      `).join('')}
    </div>
  `;

  const renderBlocksView = () => `
    <div class="mini-card" style="margin-bottom:12px">
      <div class="mini-card-head" style="flex-wrap:wrap;gap:6px">
        <span><strong>Vellum &amp; Atticus Special Editorial Blocks</strong> — Text Messages, Letters, Newspapers, Callouts &amp; Terminals</span>
        <button type="button" class="small-btn" id="vs-inject-block-css" ${activeProj ? '' : 'disabled'}>🎨 Ensure Block CSS in Stylesheet</button>
      </div>
      <p class="mini-card-sub" style="margin-top:4px">Click <strong>Insert Into Active Chapter</strong> to drop semantic EPUB 3 XHTML straight at your editor cursor (or copy to clipboard).</p>
    </div>
    <div class="css-ref-grid">
      ${SPECIAL_BLOCKS.map((blk) => `
        <div class="mini-card css-ref-card">
          <div>
            <div class="mini-card-head"><strong>${escapeHTML(blk.name)}</strong></div>
            <div class="mini-card-sub" style="margin-top:3px">${escapeHTML(blk.desc)}</div>
            <pre style="margin:6px 0 0;padding:6px;background:var(--bg-workbench);border:1px solid var(--border);border-radius:4px;font-size:11px;white-space:pre-wrap;word-break:break-all">${escapeHTML(blk.xhtml)}</pre>
          </div>
          <div style="margin-top:8px;display:flex;gap:6px;justify-content:flex-end">
            <button type="button" class="btn btn-primary" style="padding:3px 10px;font-size:12px" data-vs-insert-blk="${blk.id}">Insert at Cursor</button>
            <button type="button" class="small-btn" data-vs-copy-blk="${blk.id}">📋 Copy</button>
          </div>
        </div>
      `).join('')}
    </div>
  `;

  const renderStoresView = () => `
    <div class="mini-card" style="margin-bottom:12px">
      <div class="mini-card-head" style="flex-wrap:wrap;gap:6px">
        <span><strong>Store-Specific EPUB Build Profiles &amp; Smart Link Swapper</strong></span>
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          <button type="button" class="small-btn" id="vs-save-stores">💾 Save Store Links</button>
          <button type="button" class="btn btn-primary" style="padding:3px 10px" id="vs-build-all-stores" ${activeProj && !st.busy ? '' : 'disabled'}>⚡ Build All Enabled Store EPUBs</button>
        </div>
      </div>
      <p class="mini-card-sub" style="margin-top:5px">Use tokens <code>{{STORE_NAME}}</code>, <code>{{STORE_REVIEW_URL}}</code>, <code>{{STORE_SERIES_URL}}</code>, and <code>{{STORE_AUTHOR_URL}}</code> inside your Back Matter (e.g. <code>also-by.xhtml</code>). Studio builds clean store-tailored EPUBs into <code>dist-stores/</code> without ever modifying your source XHTML files — so Amazon KDP never rejects your book for linking to Kobo or Apple!</p>
    </div>

    ${st.storeResults.length ? `
      <div class="mini-card" style="margin-bottom:12px;border-left:3px solid var(--success,#22c55e)">
        <div class="mini-card-head"><strong>✓ Store EPUBs Built (${st.storeResults.length})</strong><button type="button" class="small-btn" id="vs-clear-sres">Dismiss</button></div>
        ${st.storeResults.map((r) => `
          <div style="margin-top:5px;font-size:12px;display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap">
            <span><strong>${escapeHTML(r.storeName)}</strong> → <code>${escapeHTML(r.outputPath)}</code></span>
            <span class="mini-card-sub">${(r.sizeBytes / 1024).toFixed(1)} KB · ${r.linksSwapped} file(s) link-swapped · SHA256 ${escapeHTML((r.sha256 || '').slice(0, 12))}…</span>
          </div>
        `).join('')}
      </div>
    ` : ''}

    <div style="display:flex;flex-direction:column;gap:8px">
      ${st.stores.map((sp, idx) => `
        <div class="mini-card">
          <div class="mini-card-head" style="flex-wrap:wrap;gap:6px">
            <label style="display:flex;align-items:center;gap:6px;font-weight:700">
              <input type="checkbox" data-vs-st-en="${idx}" ${sp.enabled ? 'checked' : ''}/>
              ${escapeHTML(sp.name)} <span class="lib-val-pill muted">${escapeHTML(sp.id)}</span>
            </label>
            <button type="button" class="small-btn" data-vs-build-one="${idx}" ${activeProj && !st.busy ? '' : 'disabled'}>Build ${escapeHTML(sp.id)}.epub</button>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px;margin-top:7px">
            <input type="text" data-vs-st-f="reviewUrl" data-vs-st-i="${idx}" value="${escapeHTML(sp.reviewUrl || '')}" placeholder="{{STORE_REVIEW_URL}}" style="font-size:11.5px;background:var(--bg-input);color:var(--fg);border:1px solid var(--border);border-radius:4px;padding:4px 7px"/>
            <input type="text" data-vs-st-f="seriesUrl" data-vs-st-i="${idx}" value="${escapeHTML(sp.seriesUrl || '')}" placeholder="{{STORE_SERIES_URL}}" style="font-size:11.5px;background:var(--bg-input);color:var(--fg);border:1px solid var(--border);border-radius:4px;padding:4px 7px"/>
            <input type="text" data-vs-st-f="authorUrl" data-vs-st-i="${idx}" value="${escapeHTML(sp.authorUrl || '')}" placeholder="{{STORE_AUTHOR_URL}}" style="font-size:11.5px;background:var(--bg-input);color:var(--fg);border:1px solid var(--border);border-radius:4px;padding:4px 7px"/>
          </div>
        </div>
      `).join('')}
    </div>
  `;

  container.className = 'special-tab-view reader-shell';
  container.innerHTML = `
    <div class="reader-toolbar">
      <div class="reader-tb-group">
        <span class="reader-book-title">✨ Vellum &amp; Atticus Book Design Studio</span>
        <div class="seg-group">
          <button type="button" class="seg-btn ${st.sub === 'styles' ? 'active' : ''}" data-vs-sub="styles">🎨 Styles &amp; WYSIWYG</button>
          <button type="button" class="seg-btn ${st.sub === 'print' ? 'active' : ''}" data-vs-sub="print">📖 Print @page Spread</button>
          <button type="button" class="seg-btn ${st.sub === 'goals' ? 'active' : ''}" data-vs-sub="goals">🎯 Goals &amp; Pacing</button>
          <button type="button" class="seg-btn ${st.sub === 'elements' ? 'active' : ''}" data-vs-sub="elements">📄 Front/Back Matter</button>
          <button type="button" class="seg-btn ${st.sub === 'blocks' ? 'active' : ''}" data-vs-sub="blocks">💬 Blocks</button>
          <button type="button" class="seg-btn ${st.sub === 'endnotes' ? 'active' : ''}" data-vs-sub="endnotes">📝 Endnotes</button>
          <button type="button" class="seg-btn ${st.sub === 'stores' ? 'active' : ''}" data-vs-sub="stores">🏪 Store Builds</button>
        </div>
      </div>
    </div>
    <div class="lib-grid-scroll">
      ${st.sub === 'styles' ? renderStylesView()
        : st.sub === 'print' ? renderPrintInteriorView(st, activeProj)
        : st.sub === 'goals' ? renderWritingGoalsView(st, activeProj)
        : st.sub === 'elements' ? renderElementsView()
        : st.sub === 'blocks' ? renderBlocksView()
        : st.sub === 'endnotes' ? renderEndnotesView(st, activeProj)
        : renderStoresView()}
    </div>
  `;

  // Sub-tab switch
  container.querySelectorAll('[data-vs-sub]').forEach((b) => {
    b.addEventListener('click', () => { st.sub = b.dataset.vsSub; rerender(); });
  });

  // Style gallery & customiser
  container.querySelectorAll('[data-vs-style]').forEach((b) => {
    b.addEventListener('click', () => {
      const found = BOOK_STYLES.find((x) => x.id === b.dataset.vsStyle);
      if (found) {
        st.styleId = found.id;
        st.align = found.align;
        st.numStyle = found.numStyle;
        st.divider = found.divider;
        st.leadIn = found.leadIn;
        st.sceneBreak = found.sceneBreak;
        st.accent = found.accent;
        st.lineHeight = found.lineHeight;
        st.paraStyle = found.bodyIndent === '0' ? 'block' : 'indent';
        st.bodyFont = '';
      }
      rerender();
    });
  });
  container.querySelectorAll('[data-vs-paper]').forEach((b) => {
    b.addEventListener('click', () => { st.previewPaper = b.dataset.vsPaper; rerender(); });
  });
  container.querySelector('#vs-num')?.addEventListener('change', (e) => { st.numStyle = e.target.value; rerender(); });
  container.querySelector('#vs-align')?.addEventListener('change', (e) => { st.align = e.target.value; rerender(); });
  container.querySelector('#vs-div')?.addEventListener('change', (e) => { st.divider = e.target.value; rerender(); });
  container.querySelector('#vs-lead')?.addEventListener('change', (e) => { st.leadIn = e.target.value; rerender(); });
  container.querySelector('#vs-scene')?.addEventListener('change', (e) => { st.sceneBreak = e.target.value; rerender(); });
  container.querySelector('#vs-accent')?.addEventListener('input', (e) => { st.accent = e.target.value; rerender(); });
  container.querySelector('#vs-bfont')?.addEventListener('change', (e) => { st.bodyFont = e.target.value; rerender(); });
  container.querySelector('#vs-pstyle')?.addEventListener('change', (e) => { st.paraStyle = e.target.value; rerender(); });
  container.querySelector('#vs-lh')?.addEventListener('change', (e) => { st.lineHeight = e.target.value; rerender(); });
  container.querySelector('#vs-bsize')?.addEventListener('change', (e) => { st.bodySize = e.target.value; rerender(); });

  container.querySelector('#vs-copy-css')?.addEventListener('click', () => {
    navigator.clipboard?.writeText(generatedCSS).catch(() => {});
    hooks.toast('Copied Vellum Book Style CSS to clipboard');
  });
  container.querySelector('#vs-apply-css')?.addEventListener('click', async () => {
    try {
      const rel = await api.applyBookStyleCSS(generatedCSS);
      hooks.toast(`Applied "${curStyle.name}" CSS cleanly into ${rel}`);
      if (hooks.refreshProject) await hooks.refreshProject();
    } catch (err) { hooks.toast(`Apply CSS failed: ${err}`); }
  });

  // Front/Back Matter wizards
  container.querySelectorAll('[data-vs-elem]').forEach((b) => {
    b.addEventListener('click', async () => {
      try {
        const res = await api.scaffoldBookElement(b.dataset.vsElem, '', true);
        hooks.toast(`Generated ${res.relPath} (${res.semanticType})${res.updatedMetadata ? ' & wired to spine!' : ''}`);
        if (hooks.refreshProject) await hooks.refreshProject();
        if (hooks.openFile) await hooks.openFile(res.relPath);
      } catch (err) { hooks.toast(`Scaffold failed: ${err}`); }
    });
  });

  // Special Blocks
  container.querySelector('#vs-inject-block-css')?.addEventListener('click', async () => {
    try {
      const rel = await api.applyBookStyleCSS(generatedCSS);
      hooks.toast(`Added Special Block & Book Style CSS into ${rel}`);
      if (hooks.refreshProject) await hooks.refreshProject();
    } catch (err) { hooks.toast(`CSS update failed: ${err}`); }
  });
  container.querySelectorAll('[data-vs-insert-blk]').forEach((b) => {
    b.addEventListener('click', () => {
      const blk = SPECIAL_BLOCKS.find((x) => x.id === b.dataset.vsInsertBlk);
      if (blk && hooks.insertBlockXHTML) hooks.insertBlockXHTML(blk.name, blk.xhtml);
    });
  });
  container.querySelectorAll('[data-vs-copy-blk]').forEach((b) => {
    b.addEventListener('click', () => {
      const blk = SPECIAL_BLOCKS.find((x) => x.id === b.dataset.vsCopyBlk);
      if (blk) {
        navigator.clipboard?.writeText(blk.xhtml).catch(() => {});
        hooks.toast(`Copied ${blk.name} XHTML`);
      }
    });
  });

  // Store Profiles
  container.querySelectorAll('[data-vs-st-en]').forEach((chk) => {
    chk.addEventListener('change', () => {
      const i = Number(chk.dataset.vsStEn);
      if (st.stores[i]) st.stores[i].enabled = chk.checked;
    });
  });
  container.querySelectorAll('[data-vs-st-f]').forEach((inp) => {
    inp.addEventListener('input', () => {
      const i = Number(inp.dataset.vsStI);
      const f = inp.dataset.vsStF;
      if (st.stores[i] && f) st.stores[i][f] = inp.value;
    });
  });
  container.querySelector('#vs-save-stores')?.addEventListener('click', async () => {
    try {
      await api.setSetting('vellumStoreProfiles', JSON.stringify(st.stores));
      hooks.toast('Saved Store Export Profiles to studio.db');
    } catch (err) { hooks.toast(`Save failed: ${err}`); }
  });
  container.querySelector('#vs-clear-sres')?.addEventListener('click', () => { st.storeResults = []; rerender(); });
  const runStoreBuilds = async (targets) => {
    st.busy = true;
    rerender();
    try {
      for (const sp of targets) {
        const res = await api.buildStoreProfileEPUB({
          id: sp.id, name: sp.name, reviewUrl: sp.reviewUrl, seriesUrl: sp.seriesUrl, authorUrl: sp.authorUrl,
        });
        st.storeResults.push(res);
      }
      hooks.toast(`Built ${targets.length} store-specific EPUB(s) into dist-stores/`);
      if (hooks.refreshProject) await hooks.refreshProject();
    } catch (err) {
      hooks.toast(`Store build failed: ${err}`);
    } finally {
      st.busy = false;
      rerender();
    }
  };
  container.querySelectorAll('[data-vs-build-one]').forEach((b) => {
    b.addEventListener('click', () => {
      const sp = st.stores[Number(b.dataset.vsBuildOne)];
      if (sp) runStoreBuilds([sp]);
    });
  });
  container.querySelector('#vs-build-all-stores')?.addEventListener('click', () => {
    const enabled = st.stores.filter((s) => s.enabled);
    if (!enabled.length) { hooks.toast('Enable at least one store profile first'); return; }
    runStoreBuilds(enabled);
  });

  // Atticus Print @page, Writing Goals & Pacing, and Footnote -> Endnotes handlers
  wireAtticusHandlers(container, st, hooks, rerender);
}
