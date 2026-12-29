// Native PDFium Reader + Pro PDF Studio (zero PDF.js!), CBZ Comic Reader, and XPS Reader
// Powered by in-process Windows PDFium (Apache-2.0) + pure-Go pdfcpu + pure-Go CBZ/XPS parsers.

import { api } from './api.js';
import { escapeHTML, bindInlineNumericBadge } from './editor.js';
import {
  bindElementSelectionOverlay,
  bindPDFFootnoteOverlay,
  applyHighlightsToRoot,
  showAnnotationDetailPopup,
  isPageNoteAnnotation,
  pageNoteSelectedText,
  isDictionaryOverlayEnabled,
  setDictionaryOverlayEnabled,
  isFootnoteOverlayEnabled,
  setFootnoteOverlayEnabled,
} from './reader-overlays.js';

function formatSize(bytes) {
  if (!bytes) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

function pdfSpreadFor(ps, page, total) {
  const p = Math.min(Math.max(1, page), Math.max(1, total));
  if (ps.spread !== 2 || total <= 1) return [p];
  if (ps.coverSolo) {
    if (p === 1) return [1];
    const left = p % 2 === 0 ? p : p - 1;
    return left + 1 <= total ? [left, left + 1] : [left];
  }
  const left = p % 2 === 1 ? p : p - 1;
  return left + 1 <= total ? [left, left + 1] : [left];
}

function pdfStep(ps, page, total, dir) {
  const cur = pdfSpreadFor(ps, page, total);
  const next = dir > 0 ? cur[cur.length - 1] + 1 : cur[0] - 1;
  if (next < 1) return 1;
  if (next > total) return cur[0];
  return pdfSpreadFor(ps, next, total)[0];
}

function renderOutlineTree(items, collapsedSet, filterQ, depth = 0) {
  if (!items || !items.length) return '';
  let html = '';
  const fq = (filterQ || '').toLowerCase().trim();
  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    const key = `${depth}:${i}:${it.title}`;
    const hasKids = it.children && it.children.length > 0;
    const kidsHTML = hasKids ? renderOutlineTree(it.children, collapsedSet, filterQ, depth + 1) : '';
    const selfMatch = !fq || (it.title || '').toLowerCase().includes(fq);
    if (!selfMatch && !kidsHTML) continue;
    const isCol = !fq && collapsedSet.has(key);
    html += `
      <div class="reader-toc-node" style="padding-left:${depth * 12}px">
        ${hasKids ? `<button type="button" class="toc-caret" data-toc-key="${escapeHTML(key)}">${isCol ? '▸' : '▾'}</button>` : '<span class="toc-caret-pad"></span>'}
        <button type="button" class="reader-toc-item ${depth > 0 ? 'reader-toc-sub' : ''}" data-outline-page="${it.page || 0}" title="${escapeHTML(it.title)}">
          <span style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escapeHTML(it.title)}</span>
          ${it.page ? `<span class="mini-card-sub" style="margin-left:6px">${it.page}</span>` : ''}
        </button>
      </div>
      ${hasKids && !isCol ? kidsHTML : ''}
    `;
  }
  return html;
}

// =============================================================================
// 1. NATIVE PDFIUM READER + PRO PDF STUDIO (Acrobat / PDFsam / iLovePDF / Paperbat)
// =============================================================================
export function renderNativePDFStudioTab(container, tab, hooks) {
  const pdf = tab.pdfDoc;
  if (!pdf) {
    container.innerHTML = '<div class="empty-state">No PDF loaded.</div>';
    return;
  }
  if (!tab.pdfState) {
    const total = pdf.pageCount || (pdf.pages ? pdf.pages.length : 1) || 1;
    tab.pdfState = {
      page: 1,
      viewMode: 'continuous', // Default to Scroll mode ('continuous' | 'single' | 'spread')
      spread: 1,
      coverSolo: true,
      zoom: 100,            // Default 100% zoom for wide PDF tabs ('fit' | 'width' | number %)
      drawerOpen: false,
      drawerTab: 'toc',     // 'toc' | 'thumbs' | 'search' | 'notes'
      tocFilter: '',
      collapsedTOC: new Set(),
      searchQuery: '',
      searchHits: [],
      annFilter: 'all',
      annotations: [],
      proTool: '',          // '' | 'split' | 'organize' | 'bates' | 'stamp' | 'sign' | 'redact' | 'preflight'
      selectedPages: new Set(),
      splitMode: 'ranges',  // 'ranges' | 'everyN' | 'bookmarks'
      splitRanges: '1-3, 4-6',
      splitMergeOne: false,
      splitEveryN: 2,
      orgPages: Array.from({ length: total }, (_, i) => ({ orig: i + 1, rot: 0 })),
      bates: { prefix: 'MP-', suffix: '', startNumber: 1, digits: 6, position: 'br', fontSize: 10, colorHex: '#111111', includeDate: false, batchPaths: [pdf.filePath] },
      stamp: { text: 'ARC — NOT FOR RESALE', pages: 'all', position: 'c', fontSize: 36, rotation: 45, opacity: 0.30, colorHex: '#D31F26', onTop: true },
      sign: { mode: 'draw', typedText: '', signerName: '', includeDate: true, xPct: 0.15, yPct: 0.78, widthPct: 0.28, dataUrl: '', placing: false },
      redactBoxes: [],
      redactDrawMode: false,
      preflight: null,
      nativeBrowser: !pdf.nativePdfium,
      readingMode: false,   // Distraction-free reading mode (hides selectable text layer & popups when true)
      fullscreen: false,
      reloadNonce: 0,
      textCache: new Map(),
      ttsSpeaking: false,
    };
  }
  const ps = tab.pdfState;
  const total = Math.max(1, pdf.pageCount || (pdf.pages ? pdf.pages.length : 1) || 1);
  if (ps.orgPages.length === 0) {
    ps.orgPages = Array.from({ length: total }, (_, i) => ({ orig: i + 1, rot: 0 }));
  }
  ps.spread = ps.viewMode === 'spread' ? 2 : 1;
  const projectKey = pdf.filePath;
  const shown = () => pdfSpreadFor(ps, ps.page, total);
  const pageLabel = () => {
    const s = shown();
    return s.length === 2 ? `${s[0]}–${s[1]}` : String(s[0]);
  };
  const pageImgUrl = (pNum, wPx, fmt = 'png') =>
    `/pdfium-page/${encodeURIComponent(pdf.sessionId)}/${pNum}?w=${wPx}&fmt=${fmt}&v=${ps.reloadNonce}`;

  container.className = `special-tab-view reader-shell ${ps.fullscreen ? 'reader-fullscreen' : ''}`;
  container.innerHTML = `
    <div class="reader-toolbar">
      <div class="reader-tb-group">
        <button class="small-btn ${ps.drawerOpen ? 'active-btn' : ''}" id="pr-drawer-btn" title="Toggle Contents, Thumbnails, Search &amp; Notes">☰ Panel</button>
        <span class="reader-book-title" title="${escapeHTML(pdf.filePath)}">${escapeHTML(pdf.title || pdf.fileName)}</span>
        <span class="lib-val-pill clean" title="${escapeHTML(pdf.engine || 'PDFium Native')}">${pdf.nativePdfium ? 'PDFium Native' : 'Browser PDF'}</span>
        <span class="reader-book-sub">${total} pp · ${formatSize(pdf.sizeBytes)}</span>
      </div>
      <div class="reader-tb-group">
        <button class="small-btn" id="pr-first" title="First Page">⏮</button>
        <button class="small-btn" id="pr-prev" title="Previous Page/Spread (←)">◀</button>
        <label class="reader-page-jump">
          <input type="number" id="pr-page-num" min="1" max="${total}" value="${shown()[0]}" />
          <span class="reader-book-sub">${ps.viewMode === 'spread' && shown().length === 2 ? `– ${shown()[1]} ` : ''}/ ${total}</span>
        </label>
        <button class="small-btn" id="pr-next" title="Next Page/Spread (→)">▶</button>
        <button class="small-btn" id="pr-last" title="Last Page">⏭</button>
      </div>
      <div class="reader-tb-group">
        <div class="seg-group" title="Reading Layout (SumatraPDF Modes)">
          <button class="seg-btn ${ps.viewMode === 'single' ? 'active' : ''}" data-pdf-mode="single">1 Page</button>
          <button class="seg-btn ${ps.viewMode === 'spread' ? 'active' : ''}" data-pdf-mode="spread">2 Pages</button>
          <button class="seg-btn ${ps.viewMode === 'continuous' ? 'active' : ''}" data-pdf-mode="continuous">Scroll</button>
        </div>
        ${ps.viewMode === 'spread' ? `<button class="small-btn ${ps.coverSolo ? 'active-btn' : ''}" id="pr-cover-solo" title="Show cover page 1 alone">Cover Solo</button>` : ''}
        <select id="pr-zoom" class="reader-select" title="Zoom Mode">
          <option value="fit" ${ps.zoom === 'fit' ? 'selected' : ''}>Fit Page</option>
          <option value="width" ${ps.zoom === 'width' ? 'selected' : ''}>Fit Width</option>
          ${Array.from(new Set([50, 75, 100, 125, 150, 200, 250, 300, ...(typeof ps.zoom === 'number' ? [ps.zoom] : [])])).sort((a, b) => a - b).map((z) => `<option value="${z}" ${Number(ps.zoom) === z ? 'selected' : ''}>${z}%</option>`).join('')}
        </select>
        <button class="small-btn" id="pr-zoom-badge" title="Click to type exact zoom %">${typeof ps.zoom === 'number' ? `${ps.zoom}%` : (ps.zoom === 'width' ? 'Width' : 'Fit')}</button>
        <button class="small-btn" id="pr-zoom-reset100" title="Reset Zoom to 100% (Ctrl+0 / Cmd+0)">↺ 100%</button>
        <button class="small-btn" id="pr-reload" title="Reload PDF from disk (zero file lock — SumatraPDF style)">↻</button>
        <button class="small-btn ${ps.readingMode ? 'active-btn' : ''}" id="pr-reading-mode" title="Toggle Distraction-Free Reading Mode (hides selectable text layer, dictionary &amp; popups)">${ps.readingMode ? '📖 Reading Mode: On' : '📖 Reading Mode'}</button>
        ${ps.readingMode ? '' : `
          <button class="small-btn" id="pr-note-btn" title="Add persistent SQLite page note">+ Note</button>
          <button class="small-btn ${isDictionaryOverlayEnabled() ? 'active-btn' : ''}" id="pr-dict-toggle" title="Toggle Optional Dictionary Lookup Overlay on Word Selection">📖 Dict</button>
          <button class="small-btn ${isFootnoteOverlayEnabled() ? 'active-btn' : ''}" id="pr-fn-toggle" title="Toggle Optional Google Play Books / Kindle Footnote Popups">¶ Fn</button>
        `}
        <button class="small-btn ${ps.ttsSpeaking ? 'active-btn' : ''}" id="pr-tts" title="Read Current Page Aloud (Offline TTS)">${ps.ttsSpeaking ? '⏹ Stop' : '🔊 TTS'}</button>
        <button class="small-btn ${ps.proTool ? 'active-btn' : ''}" id="pr-pro-toggle" title="Open Acrobat / PDFsam / iLovePDF / Paperbat Pro Tools">🛠 Pro Studio</button>
        <button class="small-btn ${ps.fullscreen ? 'active-btn' : ''}" id="pr-fs" title="Full Screen (Esc)">${ps.fullscreen ? '✕ Exit' : '⛶'}</button>
      </div>
    </div>

    <div class="reader-device-bar" style="gap:6px;flex-wrap:wrap">
      <div class="reader-tb-group" style="flex-wrap:wrap">
        <span class="reader-book-sub" style="font-weight:600;color:var(--fg-strong)">Pro PDF Studio:</span>
        <button class="small-btn ${ps.proTool === 'split' ? 'active-btn' : ''}" data-pro-tool="split">✂️ Split &amp; Subsets</button>
        <button class="small-btn ${ps.proTool === 'organize' ? 'active-btn' : ''}" data-pro-tool="organize">📑 Page Organizer</button>
        <button class="small-btn ${ps.proTool === 'bates' ? 'active-btn' : ''}" data-pro-tool="bates">🔢 Bates Numbering</button>
        <button class="small-btn ${ps.proTool === 'stamp' ? 'active-btn' : ''}" data-pro-tool="stamp">🔖 Watermark / Stamp</button>
        <button class="small-btn ${ps.proTool === 'sign' ? 'active-btn' : ''}" data-pro-tool="sign">✍️ Visual E-Sign</button>
        <button class="small-btn ${ps.proTool === 'redact' ? 'active-btn' : ''}" data-pro-tool="redact">⬛ Redact</button>
        <button class="small-btn ${ps.proTool === 'preflight' ? 'active-btn' : ''}" data-pro-tool="preflight">🖨 Preflight &amp; Security</button>
      </div>
      <div class="reader-tb-group">
        <button class="small-btn" id="pr-add-lib">+ PDF Collection</button>
        <button class="small-btn ${ps.nativeBrowser ? 'active-btn' : ''}" id="pr-browser-fallback" title="Toggle WebView2 built-in PDF view">WebView</button>
      </div>
    </div>

    <div class="reader-body">
      <aside class="reader-toc ${ps.drawerOpen ? '' : 'hidden'}" id="pr-drawer" style="width:270px">
        <div class="ann-drawer-tabs">
          <button type="button" class="ann-drawer-tab ${ps.drawerTab === 'toc' ? 'active' : ''}" data-dtab="toc">Contents</button>
          <button type="button" class="ann-drawer-tab ${ps.drawerTab === 'thumbs' ? 'active' : ''}" data-dtab="thumbs">Pages</button>
          <button type="button" class="ann-drawer-tab ${ps.drawerTab === 'search' ? 'active' : ''}" data-dtab="search">Find</button>
          <button type="button" class="ann-drawer-tab ${ps.drawerTab === 'notes' ? 'active' : ''}" data-dtab="notes">Notes (${ps.annotations.length})</button>
        </div>

        <div class="reader-drawer-pane ${ps.drawerTab === 'toc' ? '' : 'hidden'}">
          <div style="padding:5px 6px;border-bottom:1px solid var(--border)">
            <input type="text" id="pr-toc-filter" value="${escapeHTML(ps.tocFilter)}" placeholder="Filter bookmarks…" style="width:100%;background:var(--bg-input);color:var(--fg-strong);border:1px solid var(--border);border-radius:3px;padding:3px 7px;font-size:11.5px"/>
          </div>
          <div class="reader-toc-list" id="pr-toc-list">
            ${(pdf.outline && pdf.outline.length)
              ? (renderOutlineTree(pdf.outline, ps.collapsedTOC, ps.tocFilter) || '<div class="mini-card-sub" style="padding:8px">No matching bookmarks.</div>')
              : '<div class="mini-card-sub" style="padding:8px">This PDF has no embedded outline / bookmarks. Use the Pages tab to jump visually.</div>'}
          </div>
        </div>

        <div class="reader-drawer-pane ${ps.drawerTab === 'thumbs' ? '' : 'hidden'}">
          <div class="reader-toc-list" style="display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:8px">
            ${Array.from({ length: Math.min(total, 160) }, (_, i) => {
              const p = i + 1;
              return `
                <button type="button" class="pdf-thumb-tile ${shown().includes(p) ? 'active' : ''}" data-thumb-page="${p}">
                  ${pdf.nativePdfium ? `<img loading="lazy" src="${pageImgUrl(p, 180, 'jpg')}" alt="Page ${p}"/>` : `<div class="mini-card-sub" style="padding:24px 0">p.${p}</div>`}
                  <span>${p}</span>
                </button>
              `;
            }).join('')}
          </div>
        </div>

        <div class="reader-drawer-pane ${ps.drawerTab === 'search' ? '' : 'hidden'}">
          <div style="padding:6px;border-bottom:1px solid var(--border);display:flex;gap:4px">
            <input type="text" id="pr-search-input" value="${escapeHTML(ps.searchQuery)}" placeholder="Search in PDF…" style="flex:1;min-width:0;background:var(--bg-input);color:var(--fg-strong);border:1px solid var(--border);border-radius:3px;padding:3px 7px;font-size:11.5px"/>
            <button type="button" class="btn btn-primary" style="padding:2px 8px" id="pr-search-go">Go</button>
          </div>
          <div class="reader-toc-list" id="pr-search-results">
            ${ps.searchHits.length
              ? ps.searchHits.map((h) => `
                  <div class="ann-item" data-search-page="${h.page}">
                    <div class="mini-card-head"><strong>Page ${h.page}</strong><span class="lib-val-pill muted">${h.count}×</span></div>
                    <div class="mini-card-sub">${escapeHTML(h.snippet)}</div>
                  </div>
                `).join('')
              : `<div class="mini-card-sub" style="padding:8px">${ps.searchQuery ? 'No matches found.' : 'Type a phrase and click Go to search all pages via PDFium.'}</div>`}
          </div>
        </div>

        <div class="reader-drawer-pane ${ps.drawerTab === 'notes' ? '' : 'hidden'}">
          <div class="ann-filter-row">
            ${['all', 'red', 'yellow', 'blue', 'green'].map((c) => `
              <button type="button" class="small-btn ${ps.annFilter === c ? 'active-btn' : ''}" data-ann-filter="${c}">${c === 'all' ? 'All' : c[0].toUpperCase() + c.slice(1)}</button>
            `).join('')}
          </div>
          <div class="reader-toc-list" id="pr-notes-list"></div>
        </div>
      </aside>

      <div class="pdf-pages-stage" id="pr-stage" style="overflow:auto"></div>

      ${ps.proTool ? `<aside class="lib-inspector" id="pr-pro-panel" style="width:340px;border-left:1px solid var(--border)"></aside>` : ''}
    </div>
  `;

  const stage = container.querySelector('#pr-stage');
  const rerender = () => renderNativePDFStudioTab(container, tab, hooks);
  const goTo = (p) => {
    ps.page = Math.min(Math.max(1, p), total);
    ps.page = shown()[0];
    rerender();
  };

  // ---- Render PDF Stage (Native PDFium or WebView2 fallback) ----
  const computeTargetWidth = (pNum) => {
    const dim = (pdf.pages && pdf.pages[pNum - 1]) || { widthPt: 612, heightPt: 792 };
    const ratio = dim.heightPt / Math.max(1, dim.widthPt);
    const stageW = Math.max(400, (stage.clientWidth || 860) - 48);
    const stageH = Math.max(400, (stage.clientHeight || 720) - 36);
    const perPageW = ps.viewMode === 'spread' ? (stageW - 18) / 2 : stageW;
    if (ps.zoom === 'width') return Math.round(perPageW);
    if (ps.zoom === 'fit') return Math.round(Math.min(perPageW, stageH / Math.max(0.2, ratio)));
    const pct = Number(ps.zoom) || 100;
    return Math.round((dim.widthPt / 72) * 96 * (pct / 100));
  };

  const renderPageCard = (pNum) => {
    const cssW = Math.max(200, computeTargetWidth(pNum));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const renderPx = Math.min(2800, Math.max(600, Math.round(cssW * dpr)));
    const wrap = document.createElement('div');
    wrap.className = 'pdf-page-wrap';
    const pageDim = (pdf.pages && pdf.pages[pNum - 1]) || { widthPt: 612, heightPt: 792 };
    const pW = pageDim.widthPt > 0 ? pageDim.widthPt : 612;
    const pH = pageDim.heightPt > 0 ? pageDim.heightPt : 792;
    const cssH = cssW * (pH / pW);

    wrap.dataset.page = String(pNum);
    wrap.style.width = `${cssW}px`;
    wrap.style.aspectRatio = `${pW} / ${pH}`;
    wrap.style.position = 'relative';

    const img = document.createElement('img');
    img.src = pageImgUrl(pNum, renderPx, 'png');
    img.alt = `Page ${pNum}`;
    img.draggable = false;
    img.style.width = '100%';
    img.style.height = 'auto';
    img.style.display = 'block';
    img.style.userSelect = 'none';
    wrap.appendChild(img);

    const textLayer = document.createElement('div');
    textLayer.className = 'pdf-text-layer';
    textLayer.style.position = 'absolute';
    textLayer.style.inset = '0';
    if (ps.readingMode) {
      textLayer.style.display = 'none';
      textLayer.style.pointerEvents = 'none';
    }
    wrap.appendChild(textLayer);

    // Interactive Redaction & Visual Signature overlay layer
    const overlay = document.createElement('div');
    overlay.className = 'pdf-pro-overlay';
    overlay.style.position = 'absolute';
    overlay.style.inset = '0';
    overlay.style.pointerEvents = (ps.proTool === 'sign' && ps.sign.placing) || (ps.proTool === 'redact' && ps.redactDrawMode) ? 'auto' : 'none';
    overlay.style.cursor = overlay.style.pointerEvents === 'auto' ? 'crosshair' : 'default';

    // Show existing redaction boxes on this page
    for (const bx of ps.redactBoxes.filter((b) => b.page === pNum)) {
      const rDiv = document.createElement('div');
      rDiv.style.cssText = `position:absolute;left:${bx.xPct * 100}%;top:${bx.yPct * 100}%;width:${bx.wPct * 100}%;height:${bx.hPct * 100}%;background:rgba(0,0,0,0.88);border:1px solid #F44747;pointer-events:none;`;
      overlay.appendChild(rDiv);
    }

    // Show pending visual signature preview on this page
    if (ps.proTool === 'sign' && ps.sign.dataUrl && pNum === shown()[0]) {
      const sigPrev = document.createElement('img');
      sigPrev.src = ps.sign.dataUrl;
      sigPrev.style.cssText = `position:absolute;left:${ps.sign.xPct * 100}%;top:${ps.sign.yPct * 100}%;width:${ps.sign.widthPct * 100}%;height:auto;border:1.5px dashed #268BD2;background:rgba(38,139,210,0.08);pointer-events:none;`;
      overlay.appendChild(sigPrev);
    }

    if (ps.proTool === 'sign' && ps.sign.placing) {
      overlay.addEventListener('click', (ev) => {
        const rect = overlay.getBoundingClientRect();
        ps.sign.xPct = Math.max(0, Math.min(0.85, (ev.clientX - rect.left) / rect.width));
        ps.sign.yPct = Math.max(0, Math.min(0.92, (ev.clientY - rect.top) / rect.height));
        ps.page = pNum;
        hooks.toast(`Signature positioned at (${Math.round(ps.sign.xPct * 100)}%, ${Math.round(ps.sign.yPct * 100)}%) on page ${pNum}`);
        rerender();
      });
    }

    if (ps.proTool === 'redact' && ps.redactDrawMode) {
      let dragStart = null;
      let ghost = null;
      overlay.addEventListener('mousedown', (ev) => {
        ev.preventDefault();
        const rect = overlay.getBoundingClientRect();
        dragStart = { x: (ev.clientX - rect.left) / rect.width, y: (ev.clientY - rect.top) / rect.height };
        ghost = document.createElement('div');
        ghost.style.cssText = 'position:absolute;background:rgba(0,0,0,0.75);border:1.5px dashed #F44747;pointer-events:none;';
        overlay.appendChild(ghost);
        const onMove = (mv) => {
          const cx = Math.max(0, Math.min(1, (mv.clientX - rect.left) / rect.width));
          const cy = Math.max(0, Math.min(1, (mv.clientY - rect.top) / rect.height));
          const lx = Math.min(dragStart.x, cx);
          const ly = Math.min(dragStart.y, cy);
          const lw = Math.abs(cx - dragStart.x);
          const lh = Math.abs(cy - dragStart.y);
          ghost.style.left = `${lx * 100}%`;
          ghost.style.top = `${ly * 100}%`;
          ghost.style.width = `${lw * 100}%`;
          ghost.style.height = `${lh * 100}%`;
        };
        const onUp = (up) => {
          window.removeEventListener('mousemove', onMove);
          window.removeEventListener('mouseup', onUp);
          const cx = Math.max(0, Math.min(1, (up.clientX - rect.left) / rect.width));
          const cy = Math.max(0, Math.min(1, (up.clientY - rect.top) / rect.height));
          const lx = Math.min(dragStart.x, cx);
          const ly = Math.min(dragStart.y, cy);
          const lw = Math.abs(cx - dragStart.x);
          const lh = Math.abs(cy - dragStart.y);
          ghost?.remove();
          if (lw > 0.01 && lh > 0.008) {
            ps.redactBoxes.push({ page: pNum, xPct: lx, yPct: ly, wPct: lw, hPct: lh, label: 'REDACTED' });
            rerender();
          }
        };
        window.addEventListener('mousemove', onMove);
        window.addEventListener('mouseup', onUp);
      });
    }
    wrap.appendChild(overlay);

    // Load exact PDFium selectable text spans asynchronously (skipped when Distraction-Free Reading Mode is active)
    if (!ps.readingMode) {
      (async () => {
        let pt = ps.textCache.get(pNum);
        if (!pt) {
          try {
            pt = await api.pdfGetPageText(pdf.sessionId, pNum);
            ps.textCache.set(pNum, pt);
          } catch (_) {
            pt = { page: pNum, text: '', spans: [] };
          }
        }
        if (!wrap.isConnected || ps.readingMode) return;
        textLayer.innerHTML = '';
        for (const sp of pt.spans || []) {
          const spanEl = document.createElement('span');
          spanEl.textContent = sp.text + ' ';
          const fontPx = Math.max(8, sp.h * cssH * 0.92);
          spanEl.style.cssText = `position:absolute;left:${sp.x * 100}%;top:${sp.y * 100}%;min-width:${sp.w * 100}%;height:${Math.max(sp.h * 100, 1.1)}%;font-size:${fontPx.toFixed(1)}px;line-height:1;color:transparent;white-space:pre;user-select:text;-webkit-user-select:text;`;
          textLayer.appendChild(spanEl);
        }
        decoratePage(wrap);
        bindElementSelectionOverlay(textLayer, {
          projectPath: projectKey,
          getFileHref: () => `page:${pNum}`,
          onSaved: () => refreshAnnotations(),
          toast: hooks.toast,
        });
        bindPDFFootnoteOverlay(textLayer, pt);
      })();
    }

    return wrap;
  };

  if (ps.nativeBrowser || !pdf.nativePdfium) {
    const zParam = ps.zoom === 'fit' ? 'view=Fit' : ps.zoom === 'width' ? 'view=FitH' : `zoom=${ps.zoom}`;
    stage.innerHTML = `<iframe class="pdf-frame pdf-native-frame" src="${pdf.url}#toolbar=1&navpanes=0&page=${ps.page}&${zParam}" title="PDF (WebView2 native)"></iframe>`;
  } else if (ps.viewMode === 'continuous') {
    const col = document.createElement('div');
    col.style.cssText = 'display:flex;flex-direction:column;align-items:center;gap:14px;padding:14px;width:100%';
    // Render a fast window around current page (up to 30 pages at once for instant scroll)
    const startP = Math.max(1, ps.page - 5);
    const endP = Math.min(total, startP + 24);
    for (let p = startP; p <= endP; p++) {
      col.appendChild(renderPageCard(p));
    }
    if (endP < total) {
      const moreBtn = document.createElement('button');
      moreBtn.className = 'btn btn-primary';
      moreBtn.textContent = `Jump to Next Pages (${endP + 1}–${Math.min(total, endP + 25)})`;
      moreBtn.addEventListener('click', () => goTo(endP + 1));
      col.appendChild(moreBtn);
    }
    stage.innerHTML = '';
    stage.appendChild(col);
  } else {
    const spreadEl = document.createElement('div');
    spreadEl.className = `pdf-spread ${shown().length === 2 ? 'two-page' : ''}`;
    for (const pNum of shown()) {
      spreadEl.appendChild(renderPageCard(pNum));
    }
    stage.innerHTML = '';
    stage.appendChild(spreadEl);
  }

  // ---- Annotations Helpers ----
  const pageOfAnn = (a) => {
    const m = /^page:(\d+)$/.exec(a.fileHref || '');
    return m ? Number(m[1]) : 0;
  };

  function decoratePage(wrap) {
    const pNum = Number(wrap.dataset.page);
    const textLayer = wrap.querySelector('.pdf-text-layer');
    if (textLayer) {
      applyHighlightsToRoot(textLayer, ps.annotations.filter((a) => pageOfAnn(a) === pNum && !isPageNoteAnnotation(a)), () => {
        refreshAnnotations();
      });
    }
    wrap.querySelector('.pdf-page-notes-pin')?.remove();
    const pageNotes = ps.annotations.filter((a) => pageOfAnn(a) === pNum && isPageNoteAnnotation(a));
    if (pageNotes.length) {
      const pin = document.createElement('button');
      pin.type = 'button';
      pin.className = 'pdf-page-notes-pin';
      pin.textContent = `📝 ${pageNotes.length}`;
      pin.title = 'Click to view page notes';
      pin.addEventListener('click', (e) => {
        e.stopPropagation();
        showAnnotationDetailPopup(pageNotes[0], e.clientX, e.clientY, () => refreshAnnotations());
      });
      wrap.appendChild(pin);
    }
  }

  function renderNotesList() {
    const listEl = container.querySelector('#pr-notes-list');
    if (!listEl) return;
    const filtered = (ps.annFilter === 'all' ? ps.annotations : ps.annotations.filter((a) => a.color === ps.annFilter))
      .slice().sort((a, b) => pageOfAnn(a) - pageOfAnn(b) || a.id - b.id);
    if (!filtered.length) {
      listEl.innerHTML = '<div class="mini-card-sub" style="padding:8px">Select text on any page to highlight &amp; annotate, or click + Note. Saved permanently in SQLite.</div>';
      return;
    }
    listEl.innerHTML = filtered.map((a) => `
      <div class="ann-item" data-jump-ann="${a.id}">
        <div style="display:flex;align-items:center;gap:6px;margin-bottom:3px">
          <span class="pop-dot dot-${escapeHTML(a.color)}"></span>
          <span class="mini-card-sub" style="flex:1">Page ${pageOfAnn(a) || '?'}</span>
          <button type="button" class="icon-mini" data-edit-ann="${a.id}">✎</button>
        </div>
        ${isPageNoteAnnotation(a) ? '' : `<div style="font-size:11.5px;font-style:italic;color:var(--fg-strong)">“${escapeHTML(a.selectedText.slice(0, 75))}”</div>`}
        ${a.note ? `<div class="mini-card-sub">${escapeHTML(a.note)}</div>` : ''}
      </div>
    `).join('');
    listEl.querySelectorAll('[data-jump-ann]').forEach((el) => {
      el.addEventListener('click', (e) => {
        if (e.target.closest('[data-edit-ann]')) return;
        const ann = ps.annotations.find((x) => x.id === Number(el.dataset.jumpAnn));
        if (ann && pageOfAnn(ann)) goTo(pageOfAnn(ann));
      });
    });
    listEl.querySelectorAll('[data-edit-ann]').forEach((b) => {
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        const ann = ps.annotations.find((x) => x.id === Number(b.dataset.editAnn));
        if (ann) showAnnotationDetailPopup(ann, e.clientX, e.clientY, () => refreshAnnotations());
      });
    });
  }

  async function refreshAnnotations() {
    try {
      ps.annotations = await api.listAnnotations(projectKey);
    } catch (_) {
      ps.annotations = [];
    }
    renderNotesList();
    stage.querySelectorAll('.pdf-page-wrap').forEach((w) => decoratePage(w));
  }
  refreshAnnotations();

  // ---- Pro PDF Studio Side Panel ----
  const proPanel = container.querySelector('#pr-pro-panel');
  if (proPanel && ps.proTool) {
    renderProPDFPanel(proPanel, pdf, ps, total, pageImgUrl, rerender, hooks);
  }

  // ---- Toolbar & Drawer Event Wiring ----
  container.querySelector('#pr-drawer-btn').addEventListener('click', () => { ps.drawerOpen = !ps.drawerOpen; rerender(); });
  container.querySelectorAll('[data-dtab]').forEach((b) => {
    b.addEventListener('click', () => { ps.drawerTab = b.dataset.dtab; rerender(); });
  });
  container.querySelector('#pr-first').addEventListener('click', () => goTo(1));
  container.querySelector('#pr-last').addEventListener('click', () => goTo(total));
  container.querySelector('#pr-prev').addEventListener('click', () => goTo(pdfStep(ps, ps.page, total, -1)));
  container.querySelector('#pr-next').addEventListener('click', () => goTo(pdfStep(ps, ps.page, total, 1)));
  container.querySelector('#pr-page-num').addEventListener('change', (e) => goTo(parseInt(e.target.value, 10) || 1));
  container.querySelectorAll('[data-pdf-mode]').forEach((b) => {
    b.addEventListener('click', () => { ps.viewMode = b.dataset.pdfMode; rerender(); });
  });
  container.querySelector('#pr-cover-solo')?.addEventListener('click', () => { ps.coverSolo = !ps.coverSolo; rerender(); });
  container.querySelector('#pr-zoom')?.addEventListener('change', (e) => {
    const v = e.target.value;
    ps.zoom = v === 'fit' || v === 'width' ? v : Number(v);
    rerender();
  });
  bindInlineNumericBadge(container.querySelector('#pr-zoom-badge'), {
    getValue: () => (typeof ps.zoom === 'number' ? ps.zoom : 100),
    min: 25,
    max: 400,
    step: 5,
    suffix: '%',
    defaultValue: 100,
    onApply: (val) => {
      ps.zoom = val;
      rerender();
    },
  });
  container.querySelector('#pr-zoom-reset100')?.addEventListener('click', () => {
    ps.zoom = 100;
    rerender();
  });
  tab._resetZoom = () => { ps.zoom = 100; rerender(); };
  tab._stepZoom = (dir) => {
    const base = typeof ps.zoom === 'number' ? ps.zoom : 100;
    ps.zoom = Math.min(400, Math.max(25, base + (dir > 0 ? 15 : -15)));
    rerender();
  };
  container.querySelector('#pr-fs').addEventListener('click', () => { ps.fullscreen = !ps.fullscreen; rerender(); });
  container.querySelector('#pr-browser-fallback').addEventListener('click', () => { ps.nativeBrowser = !ps.nativeBrowser; rerender(); });
  container.querySelector('#pr-pro-toggle').addEventListener('click', () => {
    ps.proTool = ps.proTool ? '' : 'split';
    rerender();
  });
  container.querySelectorAll('[data-pro-tool]').forEach((b) => {
    b.addEventListener('click', () => {
      ps.proTool = ps.proTool === b.dataset.proTool ? '' : b.dataset.proTool;
      rerender();
    });
  });
  container.querySelector('#pr-reload').addEventListener('click', async () => {
    try {
      const fresh = await api.reloadPDFSession(pdf.sessionId);
      if (fresh) {
        tab.pdfDoc = fresh;
        ps.reloadNonce = Date.now();
        ps.textCache.clear();
        hooks.toast(`Reloaded "${fresh.fileName}" from disk (${fresh.pageCount} pages)`);
        rerender();
      }
    } catch (err) {
      hooks.toast(`Reload failed: ${err}`);
    }
  });
  container.querySelector('#pr-add-lib')?.addEventListener('click', async () => {
    try {
      const saved = await api.addPDFToLibrary(pdf.filePath, 'Reference');
      hooks.toast(`Added "${saved.title || pdf.fileName}" to PDF Collection`);
    } catch (err) {
      hooks.toast(`Add failed: ${err}`);
    }
  });
  container.querySelector('#pr-note-btn')?.addEventListener('click', async () => {
    const text = window.prompt(`Note for page ${shown()[0]}:`, '');
    if (!text || !text.trim()) return;
    await api.addAnnotation({
      projectPath: projectKey,
      fileHref: `page:${shown()[0]}`,
      selectedText: pageNoteSelectedText(shown()[0]),
      note: text.trim(),
      color: 'yellow',
      resolved: false,
    });
    hooks.toast(`Saved note on page ${shown()[0]}`);
    await refreshAnnotations();
  });
  container.querySelector('#pr-reading-mode')?.addEventListener('click', () => {
    ps.readingMode = !ps.readingMode;
    if (ps.readingMode) {
      ps.drawerOpen = false;
      ps.proTool = '';
    }
    rerender();
    hooks.toast(ps.readingMode
      ? 'Distraction-Free Reading Mode enabled (text selection & overlays hidden)'
      : 'Study Mode enabled (highlightable PDF text, Dictionary & Footnote overlays active)');
  });
  container.querySelector('#pr-dict-toggle')?.addEventListener('click', () => {
    const next = !isDictionaryOverlayEnabled();
    setDictionaryOverlayEnabled(next);
    container.querySelector('#pr-dict-toggle')?.classList.toggle('active-btn', next);
    hooks.toast(next ? 'Dictionary Overlay enabled' : 'Dictionary Overlay disabled');
  });
  container.querySelector('#pr-fn-toggle')?.addEventListener('click', () => {
    const next = !isFootnoteOverlayEnabled();
    setFootnoteOverlayEnabled(next);
    container.querySelector('#pr-fn-toggle')?.classList.toggle('active-btn', next);
    hooks.toast(next ? 'Footnote Overlays enabled (Play Books / Kindle style)' : 'Footnote Overlays disabled');
  });
  container.querySelector('#pr-tts')?.addEventListener('click', async () => {
    if (!window.speechSynthesis) { hooks.toast('TTS unavailable'); return; }
    if (ps.ttsSpeaking) {
      window.speechSynthesis.cancel();
      ps.ttsSpeaking = false;
      rerender();
      return;
    }
    const sel = window.getSelection ? window.getSelection().toString().trim() : '';
    let txt = sel;
    if (!txt) {
      const pt = ps.textCache.get(shown()[0]) || await api.pdfGetPageText(pdf.sessionId, shown()[0]).catch(() => ({ text: '' }));
      txt = pt?.text || '';
    }
    if (!txt.trim()) { hooks.toast('No text on this page (use Scan & OCR for scanned PDFs)'); return; }
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(txt.slice(0, 12000));
    u.onend = () => { ps.ttsSpeaking = false; rerender(); };
    u.onerror = u.onend;
    ps.ttsSpeaking = true;
    window.speechSynthesis.speak(u);
    hooks.toast(`Reading page ${pageLabel()} aloud…`);
    rerender();
  });
  container.querySelector('#pr-toc-filter')?.addEventListener('input', (e) => {
    ps.tocFilter = e.target.value;
    rerender();
    const inp = container.querySelector('#pr-toc-filter');
    if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
  });
  container.querySelectorAll('[data-toc-key]').forEach((b) => {
    b.addEventListener('click', () => {
      const k = b.dataset.tocKey;
      if (ps.collapsedTOC.has(k)) ps.collapsedTOC.delete(k);
      else ps.collapsedTOC.add(k);
      rerender();
    });
  });
  container.querySelectorAll('[data-outline-page]').forEach((b) => {
    b.addEventListener('click', () => {
      const p = Number(b.dataset.outlinePage);
      if (p > 0) goTo(p);
    });
  });
  container.querySelectorAll('[data-thumb-page]').forEach((b) => {
    b.addEventListener('click', () => goTo(Number(b.dataset.thumbPage)));
  });
  container.querySelectorAll('[data-ann-filter]').forEach((b) => {
    b.addEventListener('click', () => { ps.annFilter = b.dataset.annFilter; rerender(); });
  });
  const runSearch = async () => {
    const q = (container.querySelector('#pr-search-input')?.value || '').trim();
    ps.searchQuery = q;
    if (!q) { ps.searchHits = []; rerender(); return; }
    ps.searchHits = (await api.pdfSearchText(pdf.sessionId, q).catch(() => [])) || [];
    rerender();
  };
  container.querySelector('#pr-search-go')?.addEventListener('click', runSearch);
  container.querySelector('#pr-search-input')?.addEventListener('keydown', (e) => { if (e.key === 'Enter') runSearch(); });
  container.querySelectorAll('[data-search-page]').forEach((el) => {
    el.addEventListener('click', () => goTo(Number(el.dataset.searchPage)));
  });

  tab._onKey = (e) => {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
      e.preventDefault();
      ps.drawerOpen = true;
      ps.drawerTab = 'search';
      rerender();
      setTimeout(() => container.querySelector('#pr-search-input')?.focus(), 20);
      return;
    }
    if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); goTo(pdfStep(ps, ps.page, total, 1)); }
    else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); goTo(pdfStep(ps, ps.page, total, -1)); }
    else if (e.key === 'Home') { e.preventDefault(); goTo(1); }
    else if (e.key === 'End') { e.preventDefault(); goTo(total); }
    else if (e.key === 'Escape' && ps.fullscreen) { ps.fullscreen = false; rerender(); }
  };
}

function renderProPDFPanel(panel, pdf, ps, total, pageImgUrl, rerender, hooks) {
  if (ps.proTool === 'split') {
    const selList = [...ps.selectedPages].sort((a, b) => a - b);
    const bmPages = (pdf.outline || []).map((o) => o.page).filter((p) => p > 1);
    panel.innerHTML = `
      <div class="mini-card">
        <div class="mini-card-head"><strong>✂️ iLovePDF Split &amp; Subsets</strong><button type="button" class="icon-mini" id="pro-close">×</button></div>
        <div class="seg-group" style="width:100%;margin:6px 0">
          <button class="seg-btn ${ps.splitMode === 'ranges' ? 'active' : ''}" data-sm="ranges" style="flex:1">Ranges / Subsets</button>
          <button class="seg-btn ${ps.splitMode === 'everyN' ? 'active' : ''}" data-sm="everyN" style="flex:1">Every N Pages</button>
          <button class="seg-btn ${ps.splitMode === 'bookmarks' ? 'active' : ''}" data-sm="bookmarks" style="flex:1">Bookmarks</button>
        </div>

        ${ps.splitMode === 'ranges' ? `
          <div class="field">
            <label>Page Ranges (comma-separated subsets, e.g. <code>1-3, 5, 8-12</code>)</label>
            <input type="text" id="pro-split-ranges" value="${escapeHTML(ps.splitRanges)}"/>
          </div>
          <label class="check-row"><input type="checkbox" id="pro-split-merge" ${ps.splitMergeOne ? 'checked' : ''}/> Merge all selected ranges into ONE subset PDF</label>
          <div class="mini-card-sub" style="margin:6px 0 4px">Or visually pick pages (${selList.length} selected):</div>
          <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:4px;max-height:220px;overflow-y:auto;padding:4px;background:var(--bg-workbench);border:1px solid var(--border);border-radius:4px">
            ${Array.from({ length: Math.min(total, 120) }, (_, i) => {
              const p = i + 1;
              return `<button type="button" class="small-btn ${ps.selectedPages.has(p) ? 'active-btn' : ''}" data-pick-pg="${p}" style="padding:4px 2px">${p}</button>`;
            }).join('')}
          </div>
          <div style="display:flex;gap:6px;margin-top:8px">
            <button type="button" class="small-btn" id="pro-sel-use" ${!selList.length ? 'disabled' : ''}>Use Selected (${selList.length})</button>
            <button type="button" class="small-btn" id="pro-sel-clear">Clear</button>
          </div>
          <button type="button" class="btn btn-primary btn-block" style="margin-top:10px" id="pro-split-run">✂️ Split / Extract Subset PDF(s)…</button>
        ` : ps.splitMode === 'everyN' ? `
          <div class="field">
            <label>Split Every N Pages (1 = every page separate)</label>
            <input type="number" id="pro-split-n" min="1" max="${total}" value="${ps.splitEveryN}"/>
          </div>
          <button type="button" class="btn btn-primary btn-block" id="pro-split-n-run">✂️ Split Every ${ps.splitEveryN} Page(s)…</button>
        ` : `
          <div class="mini-card-sub" style="margin:6px 0">Detected top-level bookmark break pages: <code>${bmPages.length ? bmPages.join(', ') : 'None found'}</code></div>
          <button type="button" class="btn btn-primary btn-block" id="pro-split-bm-run" ${!bmPages.length ? 'disabled' : ''}>✂️ Split at ${bmPages.length} Bookmark Break(s)…</button>
        `}
      </div>
    `;
    panel.querySelectorAll('[data-sm]').forEach((b) => b.addEventListener('click', () => { ps.splitMode = b.dataset.sm; rerender(); }));
    panel.querySelector('#pro-split-ranges')?.addEventListener('input', (e) => { ps.splitRanges = e.target.value; });
    panel.querySelector('#pro-split-merge')?.addEventListener('change', (e) => { ps.splitMergeOne = e.target.checked; });
    panel.querySelector('#pro-split-n')?.addEventListener('change', (e) => { ps.splitEveryN = Math.max(1, Number(e.target.value) || 1); rerender(); });
    panel.querySelectorAll('[data-pick-pg]').forEach((b) => {
      b.addEventListener('click', () => {
        const p = Number(b.dataset.pickPg);
        if (ps.selectedPages.has(p)) ps.selectedPages.delete(p);
        else ps.selectedPages.add(p);
        rerender();
      });
    });
    panel.querySelector('#pro-sel-use')?.addEventListener('click', () => {
      ps.splitRanges = selList.join(', ');
      ps.splitMergeOne = true;
      rerender();
    });
    panel.querySelector('#pro-sel-clear')?.addEventListener('click', () => { ps.selectedPages.clear(); rerender(); });
    panel.querySelector('#pro-split-run')?.addEventListener('click', async () => {
      const ranges = ps.splitRanges.split(',').map((s) => s.trim()).filter(Boolean);
      try {
        const res = await api.pdfSplitByRangesDialog(pdf.filePath, ranges, ps.splitMergeOne);
        if (res) hooks.toast(res.message);
      } catch (err) { hooks.toast(`Split failed: ${err}`); }
    });
    panel.querySelector('#pro-split-n-run')?.addEventListener('click', async () => {
      try {
        const res = await api.pdfSplitEveryNDialog(pdf.filePath, ps.splitEveryN);
        if (res) hooks.toast(res.message);
      } catch (err) { hooks.toast(`Split failed: ${err}`); }
    });
    panel.querySelector('#pro-split-bm-run')?.addEventListener('click', async () => {
      try {
        const res = await api.pdfSplitAtPagesDialog(pdf.filePath, bmPages);
        if (res) hooks.toast(res.message);
      } catch (err) { hooks.toast(`Bookmark split failed: ${err}`); }
    });
  } else if (ps.proTool === 'organize') {
    panel.innerHTML = `
      <div class="mini-card">
        <div class="mini-card-head"><strong>📑 Visual Page Organizer (PDFsam)</strong><button type="button" class="icon-mini" id="pro-close">×</button></div>
        <div class="mini-card-sub" style="margin:4px 0 8px">Reorder, rotate 90°, duplicate, or delete pages (${ps.orgPages.length} in output):</div>
        <div style="display:flex;gap:6px;margin-bottom:8px">
          <button type="button" class="btn btn-primary" style="flex:1" id="pro-org-save">💾 Save Organized PDF…</button>
          <button type="button" class="small-btn" id="pro-org-reset">Reset</button>
        </div>
        <div style="display:flex;flex-direction:column;gap:5px;max-height:460px;overflow-y:auto">
          ${ps.orgPages.slice(0, 120).map((item, idx) => `
            <div class="lib-compact-row" style="padding:4px 6px">
              ${pdf.nativePdfium ? `<img src="${pageImgUrl(item.orig, 90, 'jpg')}" style="width:28px;height:36px;object-fit:cover;border-radius:2px;transform:rotate(${item.rot}deg)"/>` : ''}
              <div style="flex:1;font-size:11.5px"><strong>#${idx + 1}</strong> (orig p.${item.orig}${item.rot ? ` · ${item.rot}°` : ''})</div>
              <button type="button" class="icon-mini" data-org-up="${idx}" title="Move Up">↑</button>
              <button type="button" class="icon-mini" data-org-dn="${idx}" title="Move Down">↓</button>
              <button type="button" class="icon-mini" data-org-rot="${idx}" title="Rotate 90°">↻</button>
              <button type="button" class="icon-mini" data-org-dup="${idx}" title="Duplicate">❐</button>
              <button type="button" class="icon-mini" data-org-del="${idx}" title="Delete" style="color:var(--error)">×</button>
            </div>
          `).join('')}
        </div>
      </div>
    `;
    panel.querySelectorAll('[data-org-up]').forEach((b) => b.addEventListener('click', () => {
      const i = Number(b.dataset.orgUp);
      if (i > 0) { [ps.orgPages[i - 1], ps.orgPages[i]] = [ps.orgPages[i], ps.orgPages[i - 1]]; rerender(); }
    }));
    panel.querySelectorAll('[data-org-dn]').forEach((b) => b.addEventListener('click', () => {
      const i = Number(b.dataset.orgDn);
      if (i < ps.orgPages.length - 1) { [ps.orgPages[i + 1], ps.orgPages[i]] = [ps.orgPages[i], ps.orgPages[i + 1]]; rerender(); }
    }));
    panel.querySelectorAll('[data-org-rot]').forEach((b) => b.addEventListener('click', () => {
      const i = Number(b.dataset.orgRot);
      ps.orgPages[i].rot = (ps.orgPages[i].rot + 90) % 360;
      rerender();
    }));
    panel.querySelectorAll('[data-org-dup]').forEach((b) => b.addEventListener('click', () => {
      const i = Number(b.dataset.orgDup);
      ps.orgPages.splice(i + 1, 0, { ...ps.orgPages[i] });
      rerender();
    }));
    panel.querySelectorAll('[data-org-del]').forEach((b) => b.addEventListener('click', () => {
      if (ps.orgPages.length <= 1) return;
      ps.orgPages.splice(Number(b.dataset.orgDel), 1);
      rerender();
    }));
    panel.querySelector('#pro-org-reset')?.addEventListener('click', () => {
      ps.orgPages = Array.from({ length: total }, (_, i) => ({ orig: i + 1, rot: 0 }));
      rerender();
    });
    panel.querySelector('#pro-org-save')?.addEventListener('click', async () => {
      const order = ps.orgPages.map((x) => x.orig);
      const rots = {};
      ps.orgPages.forEach((x, idx) => { if (x.rot) rots[idx + 1] = x.rot; });
      try {
        const res = await api.pdfOrganizePagesDialog(pdf.filePath, order, rots);
        if (res) hooks.toast(res.message);
      } catch (err) { hooks.toast(`Organize failed: ${err}`); }
    });
  } else if (ps.proTool === 'bates') {
    const bt = ps.bates;
    const previewNum = `${bt.prefix || ''}${String(bt.startNumber || 1).padStart(bt.digits || 6, '0')}${bt.suffix || ''}`;
    panel.innerHTML = `
      <div class="mini-card">
        <div class="mini-card-head"><strong>🔢 Bates Numbering</strong><button type="button" class="icon-mini" id="pro-close">×</button></div>
        <div class="mini-card-sub" style="margin:4px 0 8px">Preview: <code style="font-size:12.5px;color:var(--fg-strong)">${escapeHTML(previewNum)}</code></div>
        <div class="field-row">
          <div class="field"><label>Prefix</label><input type="text" id="bt-prefix" value="${escapeHTML(bt.prefix)}"/></div>
          <div class="field"><label>Suffix</label><input type="text" id="bt-suffix" value="${escapeHTML(bt.suffix)}"/></div>
        </div>
        <div class="field-row">
          <div class="field"><label>Start #</label><input type="number" id="bt-start" min="1" value="${bt.startNumber}"/></div>
          <div class="field"><label>Digits</label><input type="number" id="bt-digits" min="2" max="10" value="${bt.digits}"/></div>
        </div>
        <div class="field-row">
          <div class="field">
            <label>Position</label>
            <select id="bt-pos">
              ${[['br', 'Bottom Right'], ['bl', 'Bottom Left'], ['bc', 'Bottom Center'], ['tr', 'Top Right'], ['tl', 'Top Left'], ['tc', 'Top Center']].map(([v, l]) => `<option value="${v}" ${bt.position === v ? 'selected' : ''}>${l}</option>`).join('')}
            </select>
          </div>
          <div class="field"><label>Font Pt</label><input type="number" id="bt-size" min="6" max="24" value="${bt.fontSize}"/></div>
        </div>
        <div class="field-row">
          <div class="field"><label>Colour</label><input type="color" id="bt-color" value="${escapeHTML(bt.colorHex)}" style="height:28px;padding:2px"/></div>
          <label class="check-row" style="margin-top:14px"><input type="checkbox" id="bt-date" ${bt.includeDate ? 'checked' : ''}/> Append Date</label>
        </div>
        <div class="mini-card-sub" style="margin:6px 0">Files in Bates batch: <strong>${bt.batchPaths.length}</strong></div>
        <div style="display:flex;gap:6px;margin-bottom:8px">
          <button type="button" class="small-btn" id="bt-add-files">+ Pick Multi-PDF Batch…</button>
          <button type="button" class="small-btn" id="bt-only-this">Current PDF Only</button>
        </div>
        <button type="button" class="btn btn-primary btn-block" id="bt-run">🔢 Apply Bates Numbering…</button>
      </div>
    `;
    panel.querySelector('#bt-prefix').addEventListener('input', (e) => { bt.prefix = e.target.value; });
    panel.querySelector('#bt-suffix').addEventListener('input', (e) => { bt.suffix = e.target.value; });
    panel.querySelector('#bt-start').addEventListener('input', (e) => { bt.startNumber = Number(e.target.value) || 1; });
    panel.querySelector('#bt-digits').addEventListener('input', (e) => { bt.digits = Number(e.target.value) || 6; });
    panel.querySelector('#bt-pos').addEventListener('change', (e) => { bt.position = e.target.value; });
    panel.querySelector('#bt-size').addEventListener('input', (e) => { bt.fontSize = Number(e.target.value) || 10; });
    panel.querySelector('#bt-color').addEventListener('input', (e) => { bt.colorHex = e.target.value; });
    panel.querySelector('#bt-date').addEventListener('change', (e) => { bt.includeDate = e.target.checked; });
    panel.querySelector('#bt-add-files').addEventListener('click', async () => {
      const paths = await api.pickMultiplePDFsDialog().catch(() => []);
      if (paths && paths.length) { bt.batchPaths = paths; rerender(); }
    });
    panel.querySelector('#bt-only-this').addEventListener('click', () => { bt.batchPaths = [pdf.filePath]; rerender(); });
    panel.querySelector('#bt-run').addEventListener('click', async () => {
      try {
        const res = await api.pdfApplyBatesDialog(bt.batchPaths, bt);
        if (res) hooks.toast(res.message);
      } catch (err) { hooks.toast(`Bates failed: ${err}`); }
    });
  } else if (ps.proTool === 'stamp') {
    const sm = ps.stamp;
    panel.innerHTML = `
      <div class="mini-card">
        <div class="mini-card-head"><strong>🔖 Watermarks, Headers &amp; Stamps</strong><button type="button" class="icon-mini" id="pro-close">×</button></div>
        <div style="display:flex;gap:4px;flex-wrap:wrap;margin:6px 0">
          <button type="button" class="small-btn" data-st-pre="draft">DRAFT</button>
          <button type="button" class="small-btn" data-st-pre="arc">ARC PROOF</button>
          <button type="button" class="small-btn" data-st-pre="conf">CONFIDENTIAL</button>
          <button type="button" class="small-btn" data-st-pre="footer">Page %p of %P</button>
        </div>
        <div class="field"><label>Text (supports %p page, %P total)</label><input type="text" id="st-text" value="${escapeHTML(sm.text)}"/></div>
        <div class="field-row">
          <div class="field"><label>Pages</label><input type="text" id="st-pages" value="${escapeHTML(sm.pages)}" placeholder="all, 1-5, odd"/></div>
          <div class="field">
            <label>Position</label>
            <select id="st-pos">
              ${[['c', 'Center'], ['tc', 'Top Center'], ['bc', 'Bottom Center'], ['tl', 'Top Left'], ['tr', 'Top Right'], ['bl', 'Bottom Left'], ['br', 'Bottom Right']].map(([v, l]) => `<option value="${v}" ${sm.position === v ? 'selected' : ''}>${l}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="field-row">
          <div class="field"><label>Font Pt</label><input type="number" id="st-size" value="${sm.fontSize}"/></div>
          <div class="field"><label>Rotate°</label><input type="number" id="st-rot" value="${sm.rotation}"/></div>
          <div class="field"><label>Opacity</label><input type="number" id="st-op" step="0.05" min="0.05" max="1" value="${sm.opacity}"/></div>
        </div>
        <div class="field-row">
          <div class="field"><label>Colour</label><input type="color" id="st-col" value="${escapeHTML(sm.colorHex)}" style="height:28px;padding:2px"/></div>
          <label class="check-row" style="margin-top:14px"><input type="checkbox" id="st-top" ${sm.onTop ? 'checked' : ''}/> On Top (Stamp)</label>
        </div>
        <button type="button" class="btn btn-primary btn-block" style="margin-top:8px" id="st-run">🔖 Apply &amp; Save PDF…</button>
      </div>
    `;
    panel.querySelectorAll('[data-st-pre]').forEach((b) => b.addEventListener('click', () => {
      const k = b.dataset.stPre;
      if (k === 'draft') Object.assign(sm, { text: 'DRAFT', position: 'c', fontSize: 54, rotation: 45, opacity: 0.25, colorHex: '#D31F26', onTop: true });
      if (k === 'arc') Object.assign(sm, { text: 'ARC — NOT FOR RESALE', position: 'c', fontSize: 36, rotation: 45, opacity: 0.28, colorHex: '#D31F26', onTop: true });
      if (k === 'conf') Object.assign(sm, { text: 'CONFIDENTIAL', position: 'c', fontSize: 48, rotation: 45, opacity: 0.25, colorHex: '#B4171D', onTop: true });
      if (k === 'footer') Object.assign(sm, { text: 'Page %p of %P', position: 'bc', fontSize: 10, rotation: 0, opacity: 0.9, colorHex: '#333333', onTop: true, offsetY: 18 });
      rerender();
    }));
    panel.querySelector('#st-text').addEventListener('input', (e) => { sm.text = e.target.value; });
    panel.querySelector('#st-pages').addEventListener('input', (e) => { sm.pages = e.target.value; });
    panel.querySelector('#st-pos').addEventListener('change', (e) => { sm.position = e.target.value; });
    panel.querySelector('#st-size').addEventListener('input', (e) => { sm.fontSize = Number(e.target.value) || 24; });
    panel.querySelector('#st-rot').addEventListener('input', (e) => { sm.rotation = Number(e.target.value) || 0; });
    panel.querySelector('#st-op').addEventListener('input', (e) => { sm.opacity = Number(e.target.value) || 0.3; });
    panel.querySelector('#st-col').addEventListener('input', (e) => { sm.colorHex = e.target.value; });
    panel.querySelector('#st-top').addEventListener('change', (e) => { sm.onTop = e.target.checked; });
    panel.querySelector('#st-run').addEventListener('click', async () => {
      try {
        const res = await api.pdfApplyStampDialog(pdf.filePath, sm);
        if (res) hooks.toast(res.message);
      } catch (err) { hooks.toast(`Stamp failed: ${err}`); }
    });
  } else if (ps.proTool === 'sign') {
    const sg = ps.sign;
    panel.innerHTML = `
      <div class="mini-card">
        <div class="mini-card-head"><strong>✍️ Visual E-Signature</strong><button type="button" class="icon-mini" id="pro-close">×</button></div>
        <div class="mini-card-sub" style="margin:4px 0 6px">Draw your signature below, type it, or upload PNG — then click on the PDF page to position it!</div>
        <canvas id="sig-canvas" width="290" height="96" style="width:100%;height:96px;background:#fff;border:1px solid var(--border-strong);border-radius:4px;cursor:crosshair"></canvas>
        <div style="display:flex;gap:6px;margin:6px 0">
          <button type="button" class="small-btn" id="sig-clear">Clear</button>
          <button type="button" class="small-btn" id="sig-use-draw">Use Drawing</button>
          <label class="small-btn" style="cursor:pointer">PNG…<input type="file" id="sig-upload" accept="image/png" style="display:none"/></label>
        </div>
        <div style="display:flex;gap:6px;margin-bottom:8px">
          <input type="text" id="sig-type" value="${escapeHTML(sg.typedText)}" placeholder="Or type calligraphic signature…" style="flex:1;background:var(--bg-input);color:var(--fg-strong);border:1px solid var(--border);border-radius:4px;padding:3px 6px;font-size:12px"/>
          <button type="button" class="small-btn" id="sig-use-type">Render</button>
        </div>
        <div class="field"><label>Signer Caption (optional)</label><input type="text" id="sig-name" value="${escapeHTML(sg.signerName)}" placeholder="e.g. Hal · Motley Press"/></div>
        <div class="field"><label>Width (${Math.round(sg.widthPct * 100)}% of page)</label><input type="range" id="sig-w" min="10" max="60" value="${Math.round(sg.widthPct * 100)}"/></div>
        <label class="check-row"><input type="checkbox" id="sig-date" ${sg.includeDate ? 'checked' : ''}/> Stamp UTC timestamp</label>
        <div style="display:flex;gap:6px;margin-top:8px">
          <button type="button" class="btn ${sg.placing ? 'btn-primary' : ''}" style="flex:1" id="sig-place-toggle">${sg.placing ? '✓ Click Page to Place' : '📍 Position on Page'}</button>
          <button type="button" class="btn btn-primary" style="flex:1" id="sig-stamp-run" ${!sg.dataUrl ? 'disabled' : ''}>✍️ Bake Into PDF…</button>
        </div>
      </div>
    `;
    const canvas = panel.querySelector('#sig-canvas');
    const ctx2 = canvas.getContext('2d');
    ctx2.strokeStyle = '#0B256B';
    ctx2.lineWidth = 2.4;
    ctx2.lineCap = 'round';
    let drawing = false;
    const pt = (ev) => {
      const r = canvas.getBoundingClientRect();
      return [(ev.clientX - r.left) * (canvas.width / r.width), (ev.clientY - r.top) * (canvas.height / r.height)];
    };
    canvas.addEventListener('mousedown', (ev) => { drawing = true; ctx2.beginPath(); const [x, y] = pt(ev); ctx2.moveTo(x, y); });
    canvas.addEventListener('mousemove', (ev) => { if (!drawing) return; const [x, y] = pt(ev); ctx2.lineTo(x, y); ctx2.stroke(); });
    window.addEventListener('mouseup', () => { drawing = false; }, { once: false });
    panel.querySelector('#sig-clear').addEventListener('click', () => { ctx2.clearRect(0, 0, canvas.width, canvas.height); sg.dataUrl = ''; rerender(); });
    panel.querySelector('#sig-use-draw').addEventListener('click', () => { sg.dataUrl = canvas.toDataURL('image/png'); sg.placing = true; rerender(); });
    panel.querySelector('#sig-use-type').addEventListener('click', () => {
      sg.typedText = panel.querySelector('#sig-type').value.trim();
      if (!sg.typedText) return;
      ctx2.clearRect(0, 0, canvas.width, canvas.height);
      ctx2.fillStyle = '#0B256B';
      ctx2.font = 'italic 36px "Georgia", serif';
      ctx2.fillText(sg.typedText, 12, 62);
      sg.dataUrl = canvas.toDataURL('image/png');
      sg.placing = true;
      rerender();
    });
    panel.querySelector('#sig-upload').addEventListener('change', (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      const fr = new FileReader();
      fr.onload = () => { sg.dataUrl = String(fr.result || ''); sg.placing = true; rerender(); };
      fr.readAsDataURL(f);
    });
    panel.querySelector('#sig-name').addEventListener('input', (e) => { sg.signerName = e.target.value; });
    panel.querySelector('#sig-w').addEventListener('input', (e) => { sg.widthPct = Number(e.target.value) / 100; rerender(); });
    panel.querySelector('#sig-date').addEventListener('change', (e) => { sg.includeDate = e.target.checked; });
    panel.querySelector('#sig-place-toggle').addEventListener('click', () => { sg.placing = !sg.placing; rerender(); });
    panel.querySelector('#sig-stamp-run').addEventListener('click', async () => {
      try {
        const res = await api.pdfApplyVisualSignatureDialog(pdf.filePath, {
          page: ps.page,
          dataUrl: sg.dataUrl,
          xPct: sg.xPct,
          yPct: sg.yPct,
          widthPct: sg.widthPct,
          signerName: sg.signerName,
          includeDate: sg.includeDate,
        });
        if (res) hooks.toast(res.message);
      } catch (err) { hooks.toast(`Visual signature failed: ${err}`); }
    });
  } else if (ps.proTool === 'redact') {
    panel.innerHTML = `
      <div class="mini-card">
        <div class="mini-card-head"><strong>⬛ Permanent Redaction</strong><button type="button" class="icon-mini" id="pro-close">×</button></div>
        <p class="mini-card-sub" style="margin:4px 0 8px">Enable Draw Mode, drag black redaction bars across sensitive text on any page(s), then burn permanently into a new PDF.</p>
        <button type="button" class="btn ${ps.redactDrawMode ? 'btn-primary' : ''} btn-block" id="red-toggle">${ps.redactDrawMode ? '✓ Drawing Redaction Boxes (Drag on Page)' : '⬛ Enable Draw Redaction Boxes'}</button>
        <div class="mini-card-sub" style="margin:8px 0 4px">Queued Redaction Boxes (${ps.redactBoxes.length}):</div>
        <div style="max-height:200px;overflow-y:auto;display:flex;flex-direction:column;gap:4px">
          ${ps.redactBoxes.map((b, i) => `
            <div class="lib-compact-row" style="padding:3px 6px">
              <span style="flex:1;font-size:11.5px">Page ${b.page} · ${Math.round(b.wPct * 100)}%×${Math.round(b.hPct * 100)}%</span>
              <button type="button" class="icon-mini" data-red-del="${i}">×</button>
            </div>
          `).join('') || '<div class="mini-card-sub">No redaction boxes drawn yet.</div>'}
        </div>
        <div style="display:flex;gap:6px;margin-top:10px">
          <button type="button" class="small-btn" id="red-clear">Clear All</button>
          <button type="button" class="btn btn-primary" style="flex:1" id="red-apply" ${!ps.redactBoxes.length ? 'disabled' : ''}>⬛ Burn Redactions into PDF…</button>
        </div>
      </div>
    `;
    panel.querySelector('#red-toggle').addEventListener('click', () => { ps.redactDrawMode = !ps.redactDrawMode; rerender(); });
    panel.querySelector('#red-clear').addEventListener('click', () => { ps.redactBoxes = []; rerender(); });
    panel.querySelectorAll('[data-red-del]').forEach((b) => b.addEventListener('click', () => { ps.redactBoxes.splice(Number(b.dataset.redDel), 1); rerender(); }));
    panel.querySelector('#red-apply').addEventListener('click', async () => {
      try {
        const res = await api.pdfApplyRedactionsDialog(pdf.filePath, ps.redactBoxes);
        if (res) { hooks.toast(res.message); ps.redactBoxes = []; ps.redactDrawMode = false; rerender(); }
      } catch (err) { hooks.toast(`Redaction failed: ${err}`); }
    });
  } else if (ps.proTool === 'preflight') {
    const pf = ps.preflight;
    panel.innerHTML = `
      <div class="mini-card">
        <div class="mini-card-head"><strong>🖨 Print Preflight &amp; Security</strong><button type="button" class="icon-mini" id="pro-close">×</button></div>
        <button type="button" class="btn btn-primary btn-block" style="margin:6px 0" id="pf-run">Run Print Preflight Audit</button>
        ${pf ? `
          <table class="lib-meta-table">
            <tr><td>Trim Size</td><td><strong>${escapeHTML(pf.trimSummary)}</strong></td></tr>
            <tr><td>Standard</td><td>${escapeHTML(pf.trimMatchNotes)}</td></tr>
            <tr><td>Pages</td><td>${pf.pageCount} (${pf.mixedSizes ? '⚠ Mixed sizes' : '✓ Uniform'})</td></tr>
            <tr><td>Bookmarks</td><td>${pf.bookmarkCount}</td></tr>
            <tr><td>Size</td><td>${formatSize(pf.sizeBytes)}</td></tr>
          </table>
          ${(pf.warnings || []).map((w) => `<div class="lib-val-item warning" style="margin-top:4px">⚠ ${escapeHTML(w)}</div>`).join('')}
        ` : ''}
        <div style="display:flex;flex-direction:column;gap:6px;margin-top:10px">
          <button type="button" class="btn btn-block" id="pf-opt">Optimize / Compress PDF (Pure Go)…</button>
          <button type="button" class="btn btn-block" id="pf-enc">AES-256 Encrypt PDF…</button>
          <button type="button" class="btn btn-block" id="pf-dec">Decrypt Password-Protected PDF…</button>
        </div>
      </div>
    `;
    panel.querySelector('#pf-run').addEventListener('click', async () => {
      try { ps.preflight = await api.pdfPreflight(pdf.filePath); rerender(); }
      catch (err) { hooks.toast(`Preflight failed: ${err}`); }
    });
    panel.querySelector('#pf-opt').addEventListener('click', async () => {
      try {
        const res = await api.pdfCompress(pdf.filePath, '', 'ebook');
        if (res) hooks.toast(`${res.message} (${formatSize(res.origSizeBytes)} → ${formatSize(res.newSizeBytes)})`);
      } catch (err) { hooks.toast(`Optimize failed: ${err}`); }
    });
    panel.querySelector('#pf-enc').addEventListener('click', async () => {
      const pw = window.prompt('Enter AES-256 password to protect this PDF:');
      if (!pw) return;
      try {
        const res = await api.pdfEncrypt(pdf.filePath, '', pw, pw);
        if (res) hooks.toast(res.message);
      } catch (err) { hooks.toast(`Encrypt failed: ${err}`); }
    });
    panel.querySelector('#pf-dec').addEventListener('click', async () => {
      const pw = window.prompt('Enter current PDF password to decrypt:');
      if (pw === null) return;
      try {
        const res = await api.pdfDecryptDialog(pdf.filePath, pw);
        if (res) hooks.toast(res.message);
      } catch (err) { hooks.toast(`Decrypt failed: ${err}`); }
    });
  }
  panel.querySelector('#pro-close')?.addEventListener('click', () => { ps.proTool = ''; rerender(); });
}

// =============================================================================
// 2. DEDICATED NATIVE CBZ COMIC READER
// =============================================================================
export function renderCBZReaderTab(container, tab, hooks) {
  const cbz = tab.cbzDoc;
  if (!cbz) { container.innerHTML = '<div class="empty-state">No CBZ comic loaded.</div>'; return; }
  if (!tab.cbzState) {
    tab.cbzState = { page: 1, spread: 1, coverSolo: true, rtl: false, zoom: 'fit', thumbsOpen: false, fullscreen: false };
  }
  const cs = tab.cbzState;
  const total = cbz.pageCount || cbz.pages.length || 1;
  const shown = () => {
    const p = Math.min(Math.max(1, cs.page), total);
    if (cs.spread !== 2 || total <= 1) return [p];
    if (cs.coverSolo && p === 1) return [1];
    const left = cs.coverSolo ? (p % 2 === 0 ? p : p - 1) : (p % 2 === 1 ? p : p - 1);
    const pair = left + 1 <= total ? [left, left + 1] : [left];
    return cs.rtl && pair.length === 2 ? [pair[1], pair[0]] : pair;
  };
  const pagesNow = shown();
  const rerender = () => renderCBZReaderTab(container, tab, hooks);
  const goTo = (p) => { cs.page = Math.min(Math.max(1, p), total); rerender(); };

  container.className = `special-tab-view reader-shell ${cs.fullscreen ? 'reader-fullscreen' : ''}`;
  container.innerHTML = `
    <div class="reader-toolbar">
      <div class="reader-tb-group">
        <button class="small-btn ${cs.thumbsOpen ? 'active-btn' : ''}" id="cbz-thumbs">☰ Pages</button>
        <span class="reader-book-title">${escapeHTML(cbz.meta?.title || cbz.fileName)}</span>
        <span class="lib-val-pill clean">CBZ Comic</span>
        <span class="reader-book-sub">${cbz.meta?.series ? `${escapeHTML(cbz.meta.series)}${cbz.meta.number ? ` #${escapeHTML(cbz.meta.number)}` : ''} · ` : ''}${total} pages</span>
      </div>
      <div class="reader-tb-group">
        <button class="small-btn" id="cbz-prev">◀</button>
        <span class="reader-book-sub">Page ${pagesNow.join('–')} / ${total}</span>
        <button class="small-btn" id="cbz-next">▶</button>
      </div>
      <div class="reader-tb-group">
        <div class="seg-group">
          <button class="seg-btn ${cs.spread === 1 ? 'active' : ''}" data-cbz-sp="1">1 Page</button>
          <button class="seg-btn ${cs.spread === 2 ? 'active' : ''}" data-cbz-sp="2">2 Pages</button>
        </div>
        ${cs.spread === 2 ? `<button class="small-btn ${cs.rtl ? 'active-btn' : ''}" id="cbz-rtl" title="Right-to-Left Manga Reading Order">RTL Manga</button>` : ''}
        <select id="cbz-zoom" class="reader-select">
          <option value="fit" ${cs.zoom === 'fit' ? 'selected' : ''}>Fit Page</option>
          <option value="width" ${cs.zoom === 'width' ? 'selected' : ''}>Fit Width</option>
          ${[75, 100, 125, 150, 200].map((z) => `<option value="${z}" ${Number(cs.zoom) === z ? 'selected' : ''}>${z}%</option>`).join('')}
        </select>
        <button class="small-btn" id="cbz-fs">${cs.fullscreen ? '✕ Exit' : '⛶'}</button>
      </div>
    </div>
    <div class="reader-body">
      <aside class="reader-toc ${cs.thumbsOpen ? '' : 'hidden'}" style="width:230px">
        <div class="reader-toc-list" style="display:grid;grid-template-columns:1fr 1fr;gap:6px;padding:8px">
          ${cbz.pages.map((pg) => `
            <button type="button" class="pdf-thumb-tile ${pagesNow.includes(pg.index) ? 'active' : ''}" data-cbz-pg="${pg.index}">
              <img loading="lazy" src="${pg.url}" alt="Page ${pg.index}"/>
              <span>${pg.index}</span>
            </button>
          `).join('')}
        </div>
      </aside>
      <div class="pdf-pages-stage" style="overflow:auto">
        <div style="display:flex;gap:8px;align-items:flex-start;justify-content:center;padding:12px">
          ${pagesNow.map((p) => {
            const pg = cbz.pages[p - 1];
            const style = cs.zoom === 'fit'
              ? `max-height:calc(100vh - 150px);max-width:${cs.spread === 2 ? '47vw' : '94vw'};width:auto;height:auto;`
              : cs.zoom === 'width'
                ? `width:${cs.spread === 2 ? '46vw' : '92vw'};height:auto;`
                : `width:${Math.round(800 * (Number(cs.zoom) / 100))}px;height:auto;`;
            return `<img src="${pg.url}" alt="Page ${p}" style="${style}box-shadow:0 8px 28px rgba(0,0,0,0.45);border-radius:3px"/>`;
          }).join('')}
        </div>
      </div>
    </div>
  `;
  container.querySelector('#cbz-thumbs').addEventListener('click', () => { cs.thumbsOpen = !cs.thumbsOpen; rerender(); });
  container.querySelector('#cbz-prev').addEventListener('click', () => goTo(cs.page - cs.spread));
  container.querySelector('#cbz-next').addEventListener('click', () => goTo(cs.page + cs.spread));
  container.querySelectorAll('[data-cbz-sp]').forEach((b) => b.addEventListener('click', () => { cs.spread = Number(b.dataset.cbzSp); rerender(); }));
  container.querySelector('#cbz-rtl')?.addEventListener('click', () => { cs.rtl = !cs.rtl; rerender(); });
  container.querySelector('#cbz-zoom').addEventListener('change', (e) => { cs.zoom = e.target.value; rerender(); });
  container.querySelector('#cbz-fs').addEventListener('click', () => { cs.fullscreen = !cs.fullscreen; rerender(); });
  container.querySelectorAll('[data-cbz-pg]').forEach((b) => b.addEventListener('click', () => goTo(Number(b.dataset.cbzPg))));
  tab._onKey = (e) => {
    if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); goTo(cs.page + cs.spread); }
    else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); goTo(cs.page - cs.spread); }
    else if (e.key === 'Escape' && cs.fullscreen) { cs.fullscreen = false; rerender(); }
  };
}

// =============================================================================
// 3. DEDICATED NATIVE XPS / OpenXPS READER
// =============================================================================
export function renderXPSReaderTab(container, tab, hooks) {
  const xps = tab.xpsDoc;
  if (!xps) { container.innerHTML = '<div class="empty-state">No XPS document loaded.</div>'; return; }
  if (!tab.xpsState) {
    tab.xpsState = { page: 1, zoom: 100, fullscreen: false, ttsSpeaking: false };
  }
  const xs = tab.xpsState;
  const total = xps.pageCount || xps.pages.length || 1;
  const cur = xps.pages[Math.min(Math.max(1, xs.page), total) - 1];
  const rerender = () => renderXPSReaderTab(container, tab, hooks);
  const goTo = (p) => { xs.page = Math.min(Math.max(1, p), total); rerender(); };

  container.className = `special-tab-view reader-shell ${xs.fullscreen ? 'reader-fullscreen' : ''}`;
  container.innerHTML = `
    <div class="reader-toolbar">
      <div class="reader-tb-group">
        <span class="reader-book-title">${escapeHTML(xps.fileName)}</span>
        <span class="lib-val-pill clean">OpenXPS Native SVG</span>
        <span class="reader-book-sub">${total} page(s)</span>
      </div>
      <div class="reader-tb-group">
        <button class="small-btn" id="xps-prev">◀</button>
        <span class="reader-book-sub">Page ${xs.page} / ${total}</span>
        <button class="small-btn" id="xps-next">▶</button>
      </div>
      <div class="reader-tb-group">
        <select id="xps-zoom" class="reader-select">
          ${[50, 75, 100, 125, 150, 200, 250].map((z) => `<option value="${z}" ${xs.zoom === z ? 'selected' : ''}>${z}%</option>`).join('')}
        </select>
        <button class="small-btn ${xs.ttsSpeaking ? 'active-btn' : ''}" id="xps-tts">${xs.ttsSpeaking ? '⏹ Stop' : '🔊 TTS'}</button>
        <button class="small-btn" id="xps-fs">${xs.fullscreen ? '✕ Exit' : '⛶'}</button>
      </div>
    </div>
    <div class="pdf-pages-stage" style="overflow:auto;padding:18px">
      <div style="width:${Math.round((cur.width || 816) * (xs.zoom / 100))}px;margin:0 auto;box-shadow:0 8px 28px rgba(0,0,0,0.45);background:#fff">
        ${cur.svg}
      </div>
    </div>
  `;
  container.querySelector('#xps-prev').addEventListener('click', () => goTo(xs.page - 1));
  container.querySelector('#xps-next').addEventListener('click', () => goTo(xs.page + 1));
  container.querySelector('#xps-zoom').addEventListener('change', (e) => { xs.zoom = Number(e.target.value) || 100; rerender(); });
  container.querySelector('#xps-fs').addEventListener('click', () => { xs.fullscreen = !xs.fullscreen; rerender(); });
  container.querySelector('#xps-tts').addEventListener('click', () => {
    if (!window.speechSynthesis) return;
    if (xs.ttsSpeaking) { window.speechSynthesis.cancel(); xs.ttsSpeaking = false; rerender(); return; }
    if (!cur.text) { hooks.toast('No text glyphs on this XPS page'); return; }
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(cur.text.slice(0, 12000));
    u.onend = () => { xs.ttsSpeaking = false; rerender(); };
    xs.ttsSpeaking = true;
    window.speechSynthesis.speak(u);
    rerender();
  });
  tab._onKey = (e) => {
    if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); goTo(xs.page + 1); }
    else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); goTo(xs.page - 1); }
    else if (e.key === 'Escape' && xs.fullscreen) { xs.fullscreen = false; rerender(); }
  };
}
