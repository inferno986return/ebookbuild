// Dedicated asset inspection tabs:
//   1. Font Previewer  (.ttf .otf .woff .woff2) — live specimen, waterfall, glyph map, metadata, @font-face CSS
//   2. Image Previewer (.png .apng .jpg .gif .webp .avif .bmp .ico) — transparency, animation, zoom, metadata & EXIF

import { api } from './api.js';
import { escapeHTML } from './editor.js';

// =============================================================================
// 1. FONT PREVIEWER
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
  ['Esperanto & Extended Latin', '\u0108\u0109\u011C\u011D\u0124\u0125\u0134\u0135\u015C\u015D\u016C\u016D\u0141\u0142\u0152\u0153\u0160\u0161\u017D\u017E'],
  ['Symbols & Currency', '\u00A9\u00AE\u2122\u00A7\u00B6\u2020\u2021\u00B0\u00B1\u00D7\u00F7\u20AC\u00A3\u00A5\u00A2\u2116\u2190\u2192\u2191\u2193'],
  ['Ligatures', '\uFB00\uFB01\uFB02\uFB03\uFB04'],
];

const OT_FEATURE_LABELS = {
  liga: 'Ligatures', dlig: 'Discretionary Lig.', smcp: 'Small Caps', c2sc: 'Caps to Small Caps',
  onum: 'Oldstyle Figures', lnum: 'Lining Figures', tnum: 'Tabular Figures', pnum: 'Proportional Figures',
  frac: 'Fractions', sups: 'Superscript', subs: 'Subscript', swsh: 'Swashes', salt: 'Stylistic Alts',
  kern: 'Kerning', zero: 'Slashed Zero', case: 'Case-Sensitive Forms', calt: 'Contextual Alts',
};
const TOGGLEABLE_FEATURES = ['liga', 'dlig', 'smcp', 'c2sc', 'onum', 'lnum', 'tnum', 'pnum', 'frac', 'sups', 'subs', 'swsh', 'salt', 'zero', 'case', 'calt'];

function fontFormatHint(fi) {
  const m = (fi.mimeType || '').toLowerCase();
  if (m.includes('woff2')) return 'woff2';
  if (m.includes('woff')) return 'woff';
  if (m.includes('otf')) return 'opentype';
  return 'truetype';
}

function fontFamilyToken(fi) {
  const tail = String(fi.url || fi.fileName).split('/').pop();
  return `StudioPreview-${tail.replace(/[^A-Za-z0-9_-]/g, '')}`;
}

function buildFontFaceCSS(fi, forExport = false) {
  const wAxis = (fi.axes || []).find((a) => a.tag === 'wght');
  const weight = wAxis ? `${Math.round(wAxis.min)} ${Math.round(wAxis.max)}` : String(fi.weightClass || 400);
  const family = forExport ? (fi.family || fi.fileName) : fontFamilyToken(fi);
  const src = forExport ? `../fonts/${fi.fileName}` : fi.url;
  return `@font-face {\n  font-family: "${family}";\n  src: url("${src}") format("${fontFormatHint(fi)}");\n  font-weight: ${weight};\n  font-style: ${fi.isItalic ? 'italic' : 'normal'};\n  font-display: swap;\n}`;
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
      sub: 'specimen',      // specimen | glyphs | meta
      theme: 'dark',        // dark | light | sepia
      size: 44,
      weight: wAxis ? Math.round(wAxis.default) : (fi.weightClass || 400),
      lineHeight: 1.3,
      tracking: 0,
      text: FONT_DEFAULT_SAMPLE,
      features: {},
      axisVals,
      glyph: 'A',
    };
  }
  const fs = tab.fontState;
  const fam = fontFamilyToken(fi);
  const wAxis = (fi.axes || []).find((a) => a.tag === 'wght');
  const featureTags = (fi.features || []).filter((t) => TOGGLEABLE_FEATURES.includes(t));

  const previewStyle = () => {
    const feats = Object.entries(fs.features).filter(([, on]) => on).map(([t]) => `"${t}" 1`);
    const vars = (fi.axes || []).map((a) => `"${a.tag}" ${fs.axisVals[a.tag] ?? a.default}`);
    return [
      `font-family:"${fam}", sans-serif`,
      `font-weight:${wAxis ? fs.weight : (fi.weightClass || 400)}`,
      `font-style:${fi.isItalic ? 'italic' : 'normal'}`,
      `letter-spacing:${fs.tracking}em`,
      feats.length ? `font-feature-settings:${feats.join(', ')}` : '',
      vars.length ? `font-variation-settings:${vars.join(', ')}` : '',
    ].filter(Boolean).join(';');
  };

  const metaRows = [
    ['Family', fi.family], ['Style', fi.subfamily], ['Full Name', fi.fullName], ['PostScript Name', fi.postScriptName],
    ['Format', fi.format], ['Version', fi.version], ['Designer', fi.designer], ['Manufacturer', fi.manufacturer],
    ['Copyright', fi.copyright], ['License', fi.license], ['License URL', fi.licenseUrl],
    ['Glyph Count', fi.glyphCount ? fi.glyphCount.toLocaleString() : ''], ['Units per Em', fi.unitsPerEm],
    ['Weight Class', fi.weightClass], ['Italic', fi.isItalic ? 'Yes' : 'No'], ['Monospaced', fi.isMonospace ? 'Yes' : 'No'],
    ['Variable Font', fi.isVariable ? `Yes (${fi.axes.length} axes)` : 'No'], ['SFNT Tables', fi.tableCount || ''],
    ['File Size', fmtBytes(fi.sizeBytes)],
    ['File', fi.filePath],
  ].filter(([, v]) => v !== '' && v !== undefined && v !== null);

  const specimenHTML = () => `
    <div class="font-controls">
      <label>Size <input type="range" id="fp-size" min="12" max="120" value="${fs.size}"/> <span id="fp-size-v">${fs.size}px</span></label>
      ${wAxis
        ? `<label>Weight <input type="range" id="fp-weight" min="${Math.round(wAxis.min)}" max="${Math.round(wAxis.max)}" value="${fs.weight}"/> <span id="fp-weight-v">${fs.weight}</span></label>`
        : `<span class="mini-card-sub">Weight ${fi.weightClass || 400} (static)</span>`}
      <label>Leading <input type="range" id="fp-lh" min="0.9" max="2.2" step="0.05" value="${fs.lineHeight}"/> <span id="fp-lh-v">${fs.lineHeight}</span></label>
      <label>Tracking <input type="range" id="fp-track" min="-0.08" max="0.3" step="0.01" value="${fs.tracking}"/> <span id="fp-track-v">${fs.tracking}em</span></label>
    </div>
    ${(fi.axes || []).filter((a) => a.tag !== 'wght').length ? `
      <div class="font-controls">
        ${(fi.axes || []).filter((a) => a.tag !== 'wght').map((a) => `
          <label>${escapeHTML(a.tag)} <input type="range" data-axis="${escapeHTML(a.tag)}" min="${a.min}" max="${a.max}" step="${(a.max - a.min) / 100 || 1}" value="${fs.axisVals[a.tag] ?? a.default}"/></label>
        `).join('')}
      </div>` : ''}
    ${featureTags.length ? `
      <div class="font-controls font-feature-pills">
        <span class="mini-card-sub">OpenType:</span>
        ${featureTags.map((t) => `<button type="button" class="small-btn ${fs.features[t] ? 'active-btn' : ''}" data-feature="${t}" title="${escapeHTML(OT_FEATURE_LABELS[t] || t)}">${t}</button>`).join('')}
      </div>` : ''}
    <textarea id="fp-text" class="font-sample-input" rows="3" spellcheck="false">${escapeHTML(fs.text)}</textarea>
    <div class="font-specimen" id="fp-main" style="${previewStyle()};font-size:${fs.size}px;line-height:${fs.lineHeight}">${escapeHTML(fs.text).replace(/\n/g, '<br>')}</div>
    <div class="reader-toc-head">Type Waterfall</div>
    <div class="font-waterfall">
      ${[12, 14, 16, 18, 24, 32, 48, 64].map((px) => `
        <div class="font-wf-row"><span class="font-wf-size">${px}px</span><span class="font-wf-line" style="${previewStyle()};font-size:${px}px;line-height:${fs.lineHeight}">${escapeHTML(fs.text.split('\n')[0].slice(0, 64))}</span></div>
      `).join('')}
    </div>
    <div class="reader-toc-head">Book Paragraph (16px / 1.6)</div>
    <p class="font-book-para" style="${previewStyle()}">${escapeHTML(fs.text.replace(/\n/g, ' '))} ${escapeHTML(FONT_DEFAULT_SAMPLE.split('\n')[0])} ${escapeHTML(FONT_DEFAULT_SAMPLE.split('\n')[0])}</p>
  `;

  const glyphsHTML = () => `
    <div class="font-glyph-detail">
      <div class="font-glyph-big" style="${previewStyle()}">${escapeHTML(fs.glyph)}</div>
      <div class="mini-card-sub">U+${(fs.glyph.codePointAt(0) || 0).toString(16).toUpperCase().padStart(4, '0')} · click any glyph to copy it</div>
    </div>
    ${GLYPH_GROUPS.map(([label, chars]) => `
      <div class="reader-toc-head">${escapeHTML(label)}</div>
      <div class="font-glyph-grid">
        ${Array.from(chars).map((ch) => `<button type="button" class="font-glyph-cell ${ch === fs.glyph ? 'active' : ''}" data-glyph="${escapeHTML(ch)}" style="${previewStyle()}">${escapeHTML(ch)}</button>`).join('')}
      </div>
    `).join('')}
  `;

  const metaHTML = () => `
    <table class="lib-meta-table font-meta-table">
      ${metaRows.map(([k, v]) => `<tr><td>${escapeHTML(k)}</td><td>${escapeHTML(String(v))}</td></tr>`).join('')}
    </table>
    ${(fi.axes || []).length ? `
      <div class="reader-toc-head">Variable Axes</div>
      <table class="lib-meta-table">
        ${fi.axes.map((a) => `<tr><td>${escapeHTML(a.tag)}</td><td>${a.min} \u2013 ${a.max} (default ${a.default})</td></tr>`).join('')}
      </table>` : ''}
    ${(fi.features || []).length ? `
      <div class="reader-toc-head">OpenType Features (${fi.features.length})</div>
      <div class="font-feature-list">${fi.features.map((t) => `<span class="lib-val-pill muted" title="${escapeHTML(OT_FEATURE_LABELS[t] || '')}">${escapeHTML(t)}</span>`).join(' ')}</div>` : ''}
    <div class="reader-toc-head">@font-face CSS</div>
    <pre class="font-css-block" id="fp-css">${escapeHTML(buildFontFaceCSS(fi, true))}</pre>
  `;

  container.className = 'special-tab-view reader-shell';
  container.innerHTML = `
    <style>${buildFontFaceCSS(fi)}</style>
    <div class="reader-toolbar">
      <div class="reader-tb-group">
        <span class="reader-book-title" title="${escapeHTML(fi.filePath)}">${escapeHTML(fi.family || fi.fileName)}</span>
        <span class="reader-book-sub">${escapeHTML(fi.subfamily || '')} · ${escapeHTML(fi.format)}${fi.glyphCount ? ` · ${fi.glyphCount.toLocaleString()} glyphs` : ''}${fi.isVariable ? ' · Variable' : ''}</span>
      </div>
      <div class="reader-tb-group">
        <div class="seg-group">
          <button class="seg-btn ${fs.sub === 'specimen' ? 'active' : ''}" data-fsub="specimen">Specimen &amp; Waterfall</button>
          <button class="seg-btn ${fs.sub === 'glyphs' ? 'active' : ''}" data-fsub="glyphs">Glyph Map</button>
          <button class="seg-btn ${fs.sub === 'meta' ? 'active' : ''}" data-fsub="meta">Metadata &amp; CSS</button>
        </div>
        <select id="fp-theme" class="reader-select" title="Specimen Background">
          <option value="dark" ${fs.theme === 'dark' ? 'selected' : ''}>Dark</option>
          <option value="light" ${fs.theme === 'light' ? 'selected' : ''}>Light</option>
          <option value="sepia" ${fs.theme === 'sepia' ? 'selected' : ''}>Sepia</option>
        </select>
        <button class="small-btn" id="fp-copy-css" title="Copy @font-face CSS">Copy @font-face</button>
        <button class="small-btn" id="fp-add-license" title="Add to the Font Licensing Manager">+ Font License</button>
      </div>
    </div>
    <div class="font-stage font-theme-${fs.theme}">
      ${fs.sub === 'specimen' ? specimenHTML() : fs.sub === 'glyphs' ? glyphsHTML() : metaHTML()}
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

  if (fs.sub === 'specimen') {
    const live = () => {
      const main = container.querySelector('#fp-main');
      if (main) {
        main.setAttribute('style', `${previewStyle()};font-size:${fs.size}px;line-height:${fs.lineHeight}`);
      }
      container.querySelectorAll('.font-wf-line').forEach((el) => {
        const px = el.parentElement.querySelector('.font-wf-size').textContent;
        el.setAttribute('style', `${previewStyle()};font-size:${parseInt(px, 10)}px;line-height:${fs.lineHeight}`);
      });
      const para = container.querySelector('.font-book-para');
      if (para) para.setAttribute('style', previewStyle());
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
    bind('#fp-size', (v) => { fs.size = Number(v); }, (v) => `${v}px`);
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
    container.querySelector('#fp-text').addEventListener('input', (e) => {
      fs.text = e.target.value;
      const main = container.querySelector('#fp-main');
      if (main) main.innerHTML = escapeHTML(fs.text).replace(/\n/g, '<br>');
      const first = fs.text.split('\n')[0].slice(0, 64);
      container.querySelectorAll('.font-wf-line').forEach((el) => { el.textContent = first; });
    });
  } else if (fs.sub === 'glyphs') {
    container.querySelectorAll('[data-glyph]').forEach((b) => {
      b.addEventListener('click', async () => {
        fs.glyph = b.dataset.glyph;
        try { await navigator.clipboard.writeText(fs.glyph); } catch (_) {}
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
      backdrop: 'checker',
      zoom: 'fit',
      crisp: false,
      paused: false,
      editOpen: false,
      cropX: 0,
      cropY: 0,
      cropW: ii.width || 0,
      cropH: ii.height || 0,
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
        <div class="seg-group" title="Zoom">
          <button class="seg-btn" id="ip-zoom-out">\u2212</button>
          <button class="seg-btn ${st.zoom === 'fit' ? 'active' : ''}" id="ip-zoom-fit" title="Click to toggle Fit / 100%"><span id="ip-zoom-label">${st.zoom === 'fit' ? 'Fit' : `${st.zoom}%`}</span></button>
          <button class="seg-btn" id="ip-zoom-in">+</button>
        </div>
        <button class="small-btn ${st.crisp ? 'active-btn' : ''}" id="ip-crisp" title="Nearest-neighbour scaling for pixel art">Pixel Crisp</button>
        ${canRasterEdit ? `<button class="small-btn ${st.editOpen ? 'active-btn' : ''}" id="ip-edit-toggle" title="Quick Resize, Crop &amp; Test in XHTML before saving">✂ Resize / Crop</button>` : ''}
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
              <span>Quick Resize &amp; Crop</span>
              ${st.tempResult ? `<span class="lib-val-pill clean">${st.tempResult.width}×${st.tempResult.height} · ${fmtBytes(st.tempResult.sizeBytes)}</span>` : ''}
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

  const setZoom = (z) => { st.zoom = z; container.querySelector('#ip-zoom-fit').classList.toggle('active', z === 'fit'); applyZoom(); };
  const curPct = () => (st.zoom === 'fit' ? Math.round(parseFloat(target().style.width) / (ii.width || 1) * 100) || 100 : Number(st.zoom));
  container.querySelector('#ip-zoom-in').addEventListener('click', () => setZoom(Math.min(1600, Math.round(curPct() * 1.25))));
  container.querySelector('#ip-zoom-out').addEventListener('click', () => setZoom(Math.max(5, Math.round(curPct() / 1.25))));
  container.querySelector('#ip-zoom-fit').addEventListener('click', () => setZoom(st.zoom === 'fit' ? 100 : 'fit'));
  stage.addEventListener('wheel', (e) => {
    if (!e.ctrlKey) return;
    e.preventDefault();
    setZoom(Math.min(1600, Math.max(5, Math.round(curPct() * (e.deltaY < 0 ? 1.12 : 1 / 1.12)))));
  }, { passive: false });

  // Drag-to-pan when zoomed in beyond the stage
  let drag = null;
  stage.addEventListener('mousedown', (e) => { drag = { x: e.clientX, y: e.clientY, sl: stage.scrollLeft, st: stage.scrollTop }; stage.classList.add('panning'); });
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
