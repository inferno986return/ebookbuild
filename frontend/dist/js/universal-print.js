// Universal Print Dialogue for Ebookbuild Studio
// Prints PDFs (page ranges via native PDFium), EPUBs (current chapter / range / full book),
// Markdown (rendered typeset or source), XHTML/HTML (rendered book page or source),
// Source Code (monospace with optional line numbers), Images, Fonts, and Help Handbook!

import { escapeHTML, renderMarkdownToHTML } from './editor.js';

// Parse human page/chapter range strings like "1-5, 8, 12-14" into sorted unique 1-based page numbers
export function parsePageRangeSpec(spec, maxPages) {
  const max = Math.max(1, Number(maxPages) || 1);
  const s = String(spec || '').trim();
  if (!s || /^all$/i.test(s)) {
    return Array.from({ length: max }, (_, i) => i + 1);
  }
  const set = new Set();
  for (const part of s.split(',')) {
    const seg = part.trim();
    if (!seg) continue;
    const m = seg.match(/^(\d+)\s*[-–—]\s*(\d+)$/);
    if (m) {
      let a = Math.max(1, Math.min(max, parseInt(m[1], 10)));
      let b = Math.max(1, Math.min(max, parseInt(m[2], 10)));
      if (a > b) [a, b] = [b, a];
      for (let i = a; i <= b; i++) set.add(i);
    } else if (/^\d+$/.test(seg)) {
      const n = parseInt(seg, 10);
      if (n >= 1 && n <= max) set.add(n);
    }
  }
  return Array.from(set).sort((a, b) => a - b);
}

const PAPER_CSS = {
  'a4': 'A4 portrait',
  'a4-land': 'A4 landscape',
  'letter': 'letter portrait',
  'letter-land': 'letter landscape',
  '5x8': '5in 8in',
  '6x9': '6in 9in',
};

function printHTMLViaHiddenFrame(fullHTML) {
  const existing = document.getElementById('studio-universal-print-frame');
  if (existing) existing.remove();

  const iframe = document.createElement('iframe');
  iframe.id = 'studio-universal-print-frame';
  iframe.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden;pointer-events:none';
  document.body.appendChild(iframe);

  const doc = iframe.contentDocument || iframe.contentWindow.document;
  doc.open();
  doc.write(fullHTML);
  doc.close();

  const triggerPrint = () => {
    try {
      iframe.contentWindow.focus();
      iframe.contentWindow.print();
    } catch (_) {}
    setTimeout(() => {
      try { iframe.remove(); } catch (_) {}
    }, 60000);
  };

  // Wait for all <img> tags (PDFium PNGs, book images) to finish loading before invoking system print dialog
  const imgs = Array.from(doc.querySelectorAll('img'));
  if (!imgs.length) {
    setTimeout(triggerPrint, 120);
    return;
  }
  let done = 0;
  let fired = false;
  const finish = () => {
    if (fired) return;
    fired = true;
    setTimeout(triggerPrint, 140);
  };
  imgs.forEach((img) => {
    if (img.complete) {
      done++;
      if (done >= imgs.length) finish();
    } else {
      img.addEventListener('load', () => { done++; if (done >= imgs.length) finish(); }, { once: true });
      img.addEventListener('error', () => { done++; if (done >= imgs.length) finish(); }, { once: true });
    }
  });
  setTimeout(finish, 8000);
}

function buildSourceCodeHTML(title, content, { showLineNums, wrapLines, showHeader, fontSizePt, pageRule }) {
  const lines = String(content || '').replace(/\r\n/g, '\n').split('\n');
  const rows = lines.map((ln, idx) => `
    <tr>
      ${showLineNums ? `<td class="ln">${idx + 1}</td>` : ''}
      <td class="code">${escapeHTML(ln) || ' '}</td>
    </tr>
  `).join('');
  return `<!doctype html>
<html>
<head>
<meta charset="utf-8"/>
<title>${escapeHTML(title)}</title>
<style>
  @page { size: ${pageRule}; margin: 14mm; }
  body { margin: 0; color: #111; background: #fff; font-family: "Cascadia Mono", Consolas, "Courier New", monospace; font-size: ${fontSizePt}pt; }
  .print-hdr { font-family: "Segoe UI", system-ui, sans-serif; font-size: 9pt; color: #555; border-bottom: 1px solid #ccc; padding-bottom: 5px; margin-bottom: 10px; display: flex; justify-content: space-between; }
  table { width: 100%; border-collapse: collapse; table-layout: fixed; }
  td { vertical-align: top; padding: 0.5px 4px; line-height: 1.42; }
  td.ln { width: 38px; text-align: right; color: #777; border-right: 1px solid #ddd; padding-right: 8px; user-select: none; }
  td.code { white-space: ${wrapLines ? 'pre-wrap' : 'pre'}; overflow-wrap: ${wrapLines ? 'anywhere' : 'normal'}; padding-left: 8px; }
</style>
</head>
<body>
  ${showHeader ? `<div class="print-hdr"><strong>${escapeHTML(title)}</strong><span>${lines.length} lines · Ebookbuild Studio</span></div>` : ''}
  <table><tbody>${rows}</tbody></table>
</body>
</html>`;
}

function buildMarkdownTypesetHTML(title, mdContent, { showHeader, fontSizePt, pageRule }) {
  const rendered = renderMarkdownToHTML(mdContent || '');
  return `<!doctype html>
<html>
<head>
<meta charset="utf-8"/>
<title>${escapeHTML(title)}</title>
<style>
  @page { size: ${pageRule}; margin: 16mm; }
  body { margin: 0; color: #151515; background: #fff; font-family: "Charis SIL", Georgia, serif; font-size: ${fontSizePt}pt; line-height: 1.58; }
  .print-hdr { font-family: "Segoe UI", system-ui, sans-serif; font-size: 8.5pt; color: #666; border-bottom: 1px solid #ddd; padding-bottom: 5px; margin-bottom: 14px; display: flex; justify-content: space-between; }
  h1, h2, h3, h4 { page-break-after: avoid; break-after: avoid; color: #111; }
  pre, code { font-family: "Cascadia Mono", Consolas, monospace; font-size: 0.88em; background: #f4f4f4; }
  pre { padding: 8px 10px; border: 1px solid #ddd; border-radius: 4px; white-space: pre-wrap; }
  blockquote { border-left: 3px solid #999; margin: 10px 0; padding: 2px 12px; color: #333; font-style: italic; }
  img { max-width: 100%; height: auto; }
  table { border-collapse: collapse; width: 100%; margin: 10px 0; }
  th, td { border: 1px solid #ccc; padding: 4px 8px; text-align: left; }
</style>
</head>
<body>
  ${showHeader ? `<div class="print-hdr"><strong>${escapeHTML(title)}</strong><span>Ebookbuild Studio</span></div>` : ''}
  ${rendered}
</body>
</html>`;
}

function buildXHTMLTypesetHTML(title, rawXHTML, baseHref, { pageRule, fontSizePt }) {
  // Inject clean @page + base href so relative project stylesheets/images resolve when printing
  const baseTag = baseHref ? `<base href="${escapeHTML(baseHref)}"/>` : '';
  const printStyle = `<style>@page { size: ${pageRule}; margin: 15mm; } body { background: #fff !important; color: #111 !important; font-size: ${fontSizePt}pt; } img { max-width: 100%; height: auto; }</style>`;
  if (/<head[^>]*>/i.test(rawXHTML)) {
    return rawXHTML.replace(/<head[^>]*>/i, (m) => `${m}\n${baseTag}\n${printStyle}`);
  }
  return `<!doctype html><html><head><meta charset="utf-8"/>${baseTag}<title>${escapeHTML(title)}</title>${printStyle}</head><body>${rawXHTML}</body></html>`;
}

async function buildEPUBPrintHTML(book, chapterIndices, { pageRule, fontSizePt, showHeader }) {
  const sid = encodeURIComponent(book.sessionID || book.sessionId || '');
  const spine = book.spine || [];
  const parts = [];
  for (let i = 0; i < chapterIndices.length; i++) {
    const idx = chapterIndices[i] - 1;
    const item = spine[idx];
    if (!item || !item.href) continue;
    const encHref = item.href.split('/').map(encodeURIComponent).join('/');
    try {
      const resp = await fetch(`/epub-reader/${sid}/${encHref}`);
      const txt = await resp.text();
      const bodyMatch = txt.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
      const inner = bodyMatch ? bodyMatch[1] : txt;
      const chapDir = item.href.includes('/') ? item.href.slice(0, item.href.lastIndexOf('/') + 1) : '';
      const fixed = inner.replace(/(src|href)=(["'])(?!(?:https?:|data:|mailto:|#))([^"']+)\2/gi, (_, attr, q, val) => {
        const joined = (chapDir + val).replace(/\/+/g, '/');
        return `${attr}=${q}/epub-reader/${sid}/${joined.split('/').map(encodeURIComponent).join('/')}${q}`;
      });
      parts.push(`<section class="epub-print-chap">${fixed}</section>`);
    } catch (_) {}
  }
  return `<!doctype html>
<html>
<head>
<meta charset="utf-8"/>
<title>${escapeHTML(book.title || book.fileName || 'EPUB Print')}</title>
<style>
  @page { size: ${pageRule}; margin: 16mm; }
  body { margin: 0; color: #111; background: #fff; font-family: "Charis SIL", Georgia, serif; font-size: ${fontSizePt}pt; line-height: 1.56; }
  .print-hdr { font-family: "Segoe UI", system-ui, sans-serif; font-size: 8.5pt; color: #666; border-bottom: 1px solid #ddd; padding-bottom: 4px; margin-bottom: 12px; display: flex; justify-content: space-between; }
  .epub-print-chap { page-break-after: always; break-after: page; }
  .epub-print-chap:last-child { page-break-after: auto; break-after: auto; }
  img { max-width: 100%; height: auto; }
  h1, h2, h3 { page-break-after: avoid; break-after: avoid; }
</style>
</head>
<body>
  ${showHeader ? `<div class="print-hdr"><strong>${escapeHTML(book.title || book.fileName)}</strong><span>Chapters ${escapeHTML(chapterIndices.join(', '))} · Ebookbuild Studio</span></div>` : ''}
  ${parts.join('\n')}
</body>
</html>`;
}

function buildPDFPrintHTML(pdf, pageNumbers, { pageRule, dpiWidth }) {
  const sid = encodeURIComponent(pdf.sessionId || pdf.sessionID || '');
  const imgs = pageNumbers.map((pNum) => `
    <div class="pdf-print-sheet">
      <img src="/pdfium-page/${sid}/${pNum}?w=${dpiWidth}&fmt=png" alt="Page ${pNum}"/>
    </div>
  `).join('');
  return `<!doctype html>
<html>
<head>
<meta charset="utf-8"/>
<title>${escapeHTML(pdf.fileName || 'PDF Print')}</title>
<style>
  @page { size: ${pageRule}; margin: 0; }
  html, body { margin: 0; padding: 0; background: #fff; }
  .pdf-print-sheet { page-break-after: always; break-after: page; display: flex; align-items: center; justify-content: center; width: 100vw; height: 100vh; overflow: hidden; }
  .pdf-print-sheet:last-child { page-break-after: auto; break-after: auto; }
  .pdf-print-sheet img { max-width: 100%; max-height: 100%; object-fit: contain; display: block; }
</style>
</head>
<body>${imgs}</body>
</html>`;
}

function buildActivePanelHTML(title, { pageRule, fontSizePt }) {
  // Fallback for Help Center, Font Previewer, Image Previewer, Bible, Notes, etc.
  const host = document.querySelector('#special-tab-host') || document.querySelector('#editor-stage');
  const clone = host ? host.cloneNode(true) : null;
  if (clone) {
    clone.querySelectorAll('button, input, select, .help-sidebar, .pr-toolbar').forEach((el) => el.remove());
  }
  const inner = clone ? clone.innerHTML : '<p>Nothing printable in active view.</p>';
  return `<!doctype html>
<html>
<head>
<meta charset="utf-8"/>
<title>${escapeHTML(title)}</title>
<style>
  @page { size: ${pageRule}; margin: 14mm; }
  body { margin: 0; color: #111; background: #fff; font-family: "Segoe UI", system-ui, sans-serif; font-size: ${fontSizePt}pt; line-height: 1.5; }
  img { max-width: 100%; height: auto; }
  pre, code { font-family: "Cascadia Mono", Consolas, monospace; background: #f4f4f4; padding: 1px 4px; border-radius: 3px; }
  .mini-card { border: 1px solid #ddd; border-radius: 6px; padding: 10px 12px; margin-bottom: 10px; page-break-inside: avoid; }
</style>
</head>
<body>${inner}</body>
</html>`;
}

export function openUniversalPrintDialog({ tab, openModal, closeModal, toast }) {
  if (!tab) {
    toast?.('Open a PDF, EPUB, Markdown, XHTML, or source file to print');
    return;
  }

  const kind = tab.kind || 'file';
  const ext = String(tab.ext || '').toLowerCase();
  const isPDF = kind === 'pdf-reader' && tab.pdfDoc;
  const isEPUB = (kind === 'epub-reader' || kind === 'epub-sim') && tab.epubBook;
  const isMD = kind === 'md-reader' || ext === '.md' || ext === '.markdown';
  const isXHTML = ext === '.xhtml' || ext === '.html' || ext === '.htm';
  const isSource = (!kind || kind === 'file') && !tab.isBinary;

  const pdfPages = isPDF ? (tab.pdfDoc.pageCount || tab.pdfDoc.numPages || 1) : 0;
  const epubChapters = isEPUB ? ((tab.epubBook.spine || []).length || 1) : 0;
  const currentPDFPage = isPDF ? (parseInt(document.querySelector('#pr-page-input')?.value || '1', 10) || 1) : 1;
  const currentEPUBChap = isEPUB ? ((Number(tab._currentSpineIdx) || 0) + 1) : 1;

  const modeLabel = isPDF
    ? `PDF Document (${pdfPages} pages · Native PDFium)`
    : isEPUB
      ? `EPUB Book (${epubChapters} spine chapters)`
      : isMD
        ? 'Markdown Document (Typeset or Source)'
        : isXHTML
          ? 'XHTML / HTML Chapter (Typeset or Source)'
          : isSource
            ? `Source Code (${ext || 'text'})`
            : `Active Studio View (${tab.name || kind})`;

  openModal(`
    <h2 style="margin-top:0">🖨 Universal Print Dialogue</h2>
    <p class="mini-card-sub" style="margin-bottom:10px">
      <strong>Document:</strong> ${escapeHTML(tab.name || tab.path || 'Untitled')} · <span class="lib-val-pill clean">${escapeHTML(modeLabel)}</span>
    </p>
    <form id="uprint-form" style="display:flex;flex-direction:column;gap:10px">
      ${isPDF ? `
        <div class="field">
          <label>PDF Page Selection</label>
          <select name="pdfScope" id="up-pdf-scope">
            <option value="all">All Pages (1–${pdfPages})</option>
            <option value="current">Current Page Only (Page ${currentPDFPage})</option>
            <option value="range">Custom Page Range (e.g. 1-5, 8, 12-15)</option>
          </select>
        </div>
        <div class="field hidden" id="up-pdf-range-wrap">
          <label>Page Range</label>
          <input type="text" name="pdfRange" value="1-${Math.min(pdfPages, 5)}" placeholder="e.g. 1-3, 5, 10-12"/>
        </div>
        <div class="field">
          <label>PDFium Render Quality</label>
          <select name="pdfDpi">
            <option value="1600" selected>High (1600px · Recommended)</option>
            <option value="2200">Print Ultra (2200px · Crisp Typography)</option>
            <option value="1100">Fast Draft (1100px)</option>
          </select>
        </div>
      ` : ''}

      ${isEPUB ? `
        <div class="field">
          <label>EPUB Chapter Selection</label>
          <select name="epubScope" id="up-epub-scope">
            <option value="current">Current Chapter Only (Chapter ${currentEPUBChap})</option>
            <option value="all">Entire Book (All ${epubChapters} Spine Chapters)</option>
            <option value="range">Custom Chapter Range (e.g. 1-3, 6)</option>
          </select>
        </div>
        <div class="field hidden" id="up-epub-range-wrap">
          <label>Chapter Range (1–${epubChapters})</label>
          <input type="text" name="epubRange" value="1-${Math.min(epubChapters, 3)}" placeholder="e.g. 1-3, 5"/>
        </div>
      ` : ''}

      ${(isMD || isXHTML) ? `
        <div class="field">
          <label>Print Format</label>
          <select name="docMode">
            <option value="rendered" selected>Rendered Typeset Page (Book / Prose Layout)</option>
            <option value="source">Raw Source Code (Monospace with Line Numbers)</option>
          </select>
        </div>
      ` : ''}

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
        <div class="field">
          <label>Paper / Trim Size</label>
          <select name="paper">
            <option value="a4" selected>A4 Portrait (210 × 297 mm)</option>
            <option value="letter">US Letter Portrait (8.5 × 11 in)</option>
            <option value="5x8">Trade Paperback (5 × 8 in)</option>
            <option value="6x9">Trade Paperback (6 × 9 in)</option>
            <option value="a4-land">A4 Landscape</option>
            <option value="letter-land">US Letter Landscape</option>
          </select>
        </div>
        <div class="field">
          <label>Base Font Size</label>
          <select name="fontSize">
            <option value="9">9 pt (Compact Code)</option>
            <option value="10.5">10.5 pt (Standard Code)</option>
            <option value="11.5" selected>11.5 pt (Book Proof)</option>
            <option value="13">13 pt (Large Print)</option>
          </select>
        </div>
      </div>

      ${!isPDF ? `
        <div style="display:flex;gap:14px;flex-wrap:wrap;font-size:12px">
          <label class="check-row"><input type="checkbox" name="showHeader" checked/> Header (Filename &amp; Studio stamp)</label>
          ${(isSource || isMD || isXHTML) ? `
            <label class="check-row"><input type="checkbox" name="lineNums" checked/> Line Numbers (Source mode)</label>
            <label class="check-row"><input type="checkbox" name="wrapLines" checked/> Wrap Long Lines</label>
          ` : ''}
        </div>
      ` : ''}

      <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:6px">
        <button type="button" class="btn" id="up-cancel">Cancel</button>
        <button type="submit" class="btn btn-primary">🖨 Open System Print Dialog…</button>
      </div>
    </form>
  `);

  document.getElementById('up-cancel')?.addEventListener('click', () => closeModal?.());
  document.getElementById('up-pdf-scope')?.addEventListener('change', (e) => {
    document.getElementById('up-pdf-range-wrap')?.classList.toggle('hidden', e.target.value !== 'range');
  });
  document.getElementById('up-epub-scope')?.addEventListener('change', (e) => {
    document.getElementById('up-epub-range-wrap')?.classList.toggle('hidden', e.target.value !== 'range');
  });

  document.getElementById('uprint-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const pageRule = PAPER_CSS[fd.get('paper')] || 'A4 portrait';
    const fontSizePt = parseFloat(fd.get('fontSize')) || 11.5;
    const showHeader = fd.get('showHeader') === 'on';
    const showLineNums = fd.get('lineNums') === 'on';
    const wrapLines = fd.get('wrapLines') === 'on';
    const docMode = String(fd.get('docMode') || (isSource ? 'source' : 'rendered'));

    closeModal?.();
    toast?.('Preparing print layout…');

    try {
      if (isPDF) {
        const scope = String(fd.get('pdfScope') || 'all');
        const pages = scope === 'current'
          ? [currentPDFPage]
          : scope === 'range'
            ? parsePageRangeSpec(fd.get('pdfRange'), pdfPages)
            : parsePageRangeSpec('all', pdfPages);
        if (!pages.length) { toast?.('No valid PDF pages in range'); return; }
        const dpiWidth = parseInt(fd.get('pdfDpi'), 10) || 1600;
        printHTMLViaHiddenFrame(buildPDFPrintHTML(tab.pdfDoc, pages, { pageRule, dpiWidth }));
        return;
      }

      if (isEPUB) {
        const scope = String(fd.get('epubScope') || 'current');
        const chaps = scope === 'current'
          ? [currentEPUBChap]
          : scope === 'range'
            ? parsePageRangeSpec(fd.get('epubRange'), epubChapters)
            : parsePageRangeSpec('all', epubChapters);
        if (!chaps.length) { toast?.('No valid EPUB chapters in range'); return; }
        const html = await buildEPUBPrintHTML(tab.epubBook, chaps, { pageRule, fontSizePt, showHeader });
        printHTMLViaHiddenFrame(html);
        return;
      }

      if (isMD) {
        const raw = tab.mdContent ?? tab.content ?? '';
        if (docMode === 'source') {
          printHTMLViaHiddenFrame(buildSourceCodeHTML(tab.name || tab.path, raw, { showLineNums, wrapLines, showHeader, fontSizePt: Math.min(fontSizePt, 10.5), pageRule }));
        } else {
          printHTMLViaHiddenFrame(buildMarkdownTypesetHTML(tab.name || tab.path, raw, { showHeader, fontSizePt, pageRule }));
        }
        return;
      }

      if (isXHTML) {
        const raw = tab.content || '';
        if (docMode === 'source') {
          printHTMLViaHiddenFrame(buildSourceCodeHTML(tab.name || tab.path, raw, { showLineNums, wrapLines, showHeader, fontSizePt: Math.min(fontSizePt, 10.5), pageRule }));
        } else {
          const dir = String(tab.path || '').replace(/\\/g, '/');
          const baseDir = dir.includes('/') ? dir.slice(0, dir.lastIndexOf('/') + 1) : '';
          const baseHref = baseDir ? `/project-file/${baseDir.split('/').map(encodeURIComponent).join('/')}` : '/project-file/';
          printHTMLViaHiddenFrame(buildXHTMLTypesetHTML(tab.name || tab.path, raw, baseHref, { pageRule, fontSizePt }));
        }
        return;
      }

      if (isSource) {
        printHTMLViaHiddenFrame(buildSourceCodeHTML(tab.name || tab.path, tab.content || '', { showLineNums, wrapLines, showHeader, fontSizePt: Math.min(fontSizePt, 10.5), pageRule }));
        return;
      }

      printHTMLViaHiddenFrame(buildActivePanelHTML(tab.name || 'Ebookbuild Studio', { pageRule, fontSizePt }));
    } catch (err) {
      toast?.(`Print preparation failed: ${err}`);
    }
  });
}
