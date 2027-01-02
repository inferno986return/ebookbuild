// Lean in-window VS Code-style Special Tabs:
// 1. EPUB Reader Tab (1-Page / 2-Page Spread + Full Nested TOC + Landmarks + Full Pagination + Safe Links + Full-Screen)
// 2. PDF Reader Tab  (1-Page / 2-Page Spread + Zoom + Full-Screen)
// 3. Go RE2 Regex Lab & Reference Tab (Live Go regexp tester + Original E-Book Regex Reference)

import { api } from './api.js';
import { escapeHTML, bindInlineNumericBadge, renderMarkdownToHTML } from './editor.js';
import { attachPreviewFindController } from './find-replace.js';
import {
  bundledFontFaceCSS,
  READER_FONT_STACKS,
  renderReaderFontOptionsHTML,
  DEVICE_PRESETS,
  renderDeviceOptionsHTML,
  rewriteSerifFallback,
} from './fonts.js';
import {
  ANNOTATION_HIGHLIGHT_CSS,
  isFootnoteRefAnchor,
  extractFootnoteContent,
  showFootnotePopup,
  applyHighlightsToDoc,
  bindSelectionOverlay,
  closeReaderPopovers,
  showAnnotationDetailPopup,
  applyHighlightsToRoot,
  bindElementSelectionOverlay,
  isPageNoteAnnotation,
  pageNoteSelectedText,
  isDictionaryOverlayEnabled,
  setDictionaryOverlayEnabled,
  isFootnoteOverlayEnabled,
  setFootnoteOverlayEnabled,
} from './reader-overlays.js';

const PAPER_STYLES = {
  light:      { bg: '#FFFFFF', fg: '#1B1B1B', heading: '#111111', link: '#0000EE', border: '#D8D8D8', surface: '#F6F6F6', mono: false },
  paperwhite: { bg: '#EAE8E1', fg: '#141414', heading: '#101010', link: '#141414', border: '#C9C6BE', surface: '#DFDDD5', mono: true },
  sepia:      { bg: '#EFE3C8', fg: '#5B4636', heading: '#463222', link: '#8B4513', border: '#CBB794', surface: '#E5D6B6', mono: false },
  dark:       { bg: '#1A1B1E', fg: '#DCDCDC', heading: '#F0F0F0', link: '#6CB4FF', border: '#383B42', surface: '#25272C', mono: false },
};

function resolveRelativeArchiveHref(currentChapterHref, rawHref) {
  const [relPart, frag = ''] = String(rawHref || '').split('#');
  if (!relPart) {
    return { href: currentChapterHref, fragment: frag };
  }
  const baseParts = String(currentChapterHref || '').split('/');
  baseParts.pop();
  const relParts = relPart.split('/');
  for (const seg of relParts) {
    if (!seg || seg === '.') continue;
    if (seg === '..') baseParts.pop();
    else baseParts.push(seg);
  }
  return { href: baseParts.join('/'), fragment: frag };
}

function flattenTOCItems(items, out = []) {
  for (const it of items || []) {
    out.push(it);
    if (it.children && it.children.length) {
      flattenTOCItems(it.children, out);
    }
  }
  return out;
}

// =============================================================================
// 1. LEAN EPUB READER TAB (1/2-Page Spread + Page Turn + Nested TOC + Landmarks + Device Emulation)
// =============================================================================
export function renderEPUBReaderTab(container, tab, hooks) {
  const book = tab.epubBook;
  if (!book) {
    container.innerHTML = '<div class="empty-state">No EPUB loaded.</div>';
    return;
  }
  if (!tab.readerState) {
    const savedAnim = hooks.getSetting ? hooks.getSetting('readerPageTurnAnim') : '';
    tab.readerState = {
      chapterIdx: 0,
      pendingFragment: '',
      snapToLastPage: false,
      spread: 2,              // 1 or 2 pages
      paper: 'light',         // light | sepia | dark
      font: 'book-literata',  // keep embedded @font-face headings + use bundled Literata for serif
      fontSize: 16,
      pageTurnAnim: savedAnim !== 'off', // true = 3D page turn, false = smooth slide
      device: 'fluid',        // fluid | min | phone | ereader | 5x8 | ipad-mini | ipad | ipad-pro
      landscape: false,
      zoom: 'fit',            // 'fit' | 50..200
      otFeatures: { liga: true, smcp: false, onum: false, lnum: false, tnum: false },
      tocOpen: true,          // show TOC & landmarks cleanly by default
      tocFilter: '',
      collapsedTOC: new Set(),
      drawerTab: 'toc',       // 'toc' | 'notes'
      annFilter: 'all',       // 'all' | 'red' | 'yellow' | 'blue' | 'green'
      annotations: [],
      fullscreen: false,
      pageIndex: 0,
      pageCount: 1,
      activeHref: '',
      activeFragment: '',
    };
  }
  const rs = tab.readerState;
  const ch = book.chapters[rs.chapterIdx] || book.chapters[0];
  const projectKey = book.filePath || (hooks.getProjectPath ? hooks.getProjectPath() : '');
  const tocRoots = (book.toc && book.toc.length) ? book.toc : [];
  const flatTOC = flattenTOCItems(tocRoots);
  const landmarks = book.landmarks || [];
  const tocFilterLower = (rs.tocFilter || '').trim().toLowerCase();

  const tocLookup = [];
  const nodeMatchesFilter = (item) => {
    if (!tocFilterLower) return true;
    if ((item.title || '').toLowerCase().includes(tocFilterLower)) return true;
    return (item.children || []).some((child) => nodeMatchesFilter(child));
  };

  const renderTOCNodes = (items, keyPrefix = 'n') => {
    let html = '';
    for (let i = 0; i < (items || []).length; i++) {
      const it = items[i];
      if (!nodeMatchesFilter(it)) continue;
      const nodeKey = `${keyPrefix}-${i}`;
      const idx = tocLookup.length;
      tocLookup.push(it);
      const hasChildren = Boolean(it.children && it.children.length);
      const isCollapsed = hasChildren && !tocFilterLower && rs.collapsedTOC.has(nodeKey);
      const isCurrent = ch && it.href === ch.href && (!it.fragment ? !rs.activeFragment : it.fragment === rs.activeFragment);
      const label = (it.title || '').trim() || (it.href ? it.href.split('/').pop() : 'Untitled Section');
      const isSectionOnly = it.chapterIndex < 0 && !it.href;
      html += `
        <div class="toc-tree-node">
          <div class="toc-tree-row ${isCurrent ? 'active' : ''}">
            ${hasChildren
              ? `<button type="button" class="toc-caret" data-toc-toggle="${nodeKey}" title="${isCollapsed ? 'Expand' : 'Collapse'}">${isCollapsed ? '▸' : '▾'}</button>`
              : '<span class="toc-leaf-dot" aria-hidden="true">·</span>'}
            <button type="button"
                    class="reader-toc-item ${it.depth > 0 ? 'reader-toc-sub' : ''} ${isSectionOnly ? 'reader-toc-heading' : ''} ${isCurrent ? 'active' : ''}"
                    data-toc-idx="${idx}"
                    title="${escapeHTML(label)}">
              ${escapeHTML(label)}
            </button>
          </div>
          ${hasChildren && !isCollapsed ? `<div class="toc-tree-children">${renderTOCNodes(it.children, nodeKey)}</div>` : ''}
        </div>
      `;
    }
    return html;
  };

  const tocHTML = tocRoots.length
    ? (renderTOCNodes(tocRoots) || '<div class="mini-card-sub" style="padding:8px">No matching chapters.</div>')
    : book.chapters.map((c) => `
        <div class="toc-tree-row ${c.index === rs.chapterIdx ? 'active' : ''}">
          <span class="toc-leaf-dot" aria-hidden="true">·</span>
          <button type="button" class="reader-toc-item ${c.index === rs.chapterIdx ? 'active' : ''}" data-ch="${c.index}" title="${escapeHTML(c.title)}">
            ${c.index + 1}. ${escapeHTML(c.title)}
          </button>
        </div>
      `).join('');

  const landmarksHTML = landmarks.length
    ? `
      <div class="reader-toc-head">Landmarks</div>
      <div class="reader-landmarks">
        ${landmarks.map((lm, i) => `
          <button type="button" class="landmark-chip" data-lm-idx="${i}" title="${escapeHTML(lm.type || '')}: ${escapeHTML(lm.href)}">
            ${escapeHTML(lm.title)}
          </button>
        `).join('')}
      </div>
    `
    : '';

  const hasNestedTOC = tocRoots.some((it) => it.children && it.children.length);
  const isLiveSim = Boolean(book.liveDir || String(tab.path || '').startsWith('epub-sim::'));

  container.className = `special-tab-view reader-shell ${rs.fullscreen ? 'reader-fullscreen' : ''}`;
  container.innerHTML = `
    <div class="reader-toolbar">
      <div class="reader-tb-group">
        <button class="small-btn ${rs.tocOpen ? 'active-btn' : ''}" id="er-toc-btn" title="Toggle Contents &amp; Landmarks">☰ Contents</button>
        <span class="reader-book-title" title="${escapeHTML(book.filePath)}">${escapeHTML(book.title)}</span>
        ${book.author ? `<span class="reader-book-sub">by ${escapeHTML(book.author)}</span>` : ''}
      </div>
      ${isLiveSim ? `
      <div class="reader-tb-group" title="Live Book Testing &amp; Source Debugging">
        <button class="small-btn btn-primary" id="er-edit-xhtml" title="Open the currently previewed chapter’s XHTML directly in the Project Code Editor">&lt;/&gt; Edit Chapter XHTML</button>
        <button class="small-btn" id="er-edit-css" title="Open project CSS stylesheet in the Code Editor">🎨 Edit CSS</button>
        <button class="small-btn ${rs.inspectMode ? 'active-btn' : ''}" id="er-inspect-btn" title="Click any element in the previewed book to inspect its XHTML tag, CSS classes, computed styles &amp; jump to source">🔍 Inspect XHTML/CSS</button>
        <button class="small-btn" id="er-reload-live" title="Reload live project chapters &amp; CSS from disk">↻ Reload</button>
      </div>
      ` : ''}
      <div class="reader-tb-group">
        <button class="small-btn" id="er-prev-ch" title="Previous Chapter">⏮</button>
        <button class="small-btn" id="er-prev-pg" title="Previous Page (←)">◀</button>
        <span class="reader-page-info" id="er-page-info">Ch ${rs.chapterIdx + 1}/${book.chapters.length}</span>
        <button class="small-btn" id="er-next-pg" title="Next Page (→)">▶</button>
        <button class="small-btn" id="er-next-ch" title="Next Chapter">⏭</button>
      </div>
      <div class="reader-tb-group">
        <div class="seg-group">
          <button class="seg-btn ${rs.spread === 1 ? 'active' : ''}" data-spread="1" title="Single Page View">1 Page</button>
          <button class="seg-btn ${rs.spread === 2 ? 'active' : ''}" data-spread="2" title="Two-Page Book Spread">2 Pages</button>
        </div>
        <button class="small-btn ${rs.pageTurnAnim ? 'active-btn' : ''}" id="er-anim-toggle" title="Toggle 3D Page Turn Animation vs. Smooth Slide">${rs.pageTurnAnim ? '📖 Page Turn' : '⇄ Slide'}</button>
        <select id="er-font" class="reader-select" title="Reading Font">
          ${renderReaderFontOptionsHTML(rs.font)}
        </select>
        <div class="seg-group" title="Reading Font Size">
          <button class="seg-btn" id="er-font-dec" title="Decrease Font Size">A−</button>
          <button class="seg-btn" id="er-font-reset" title="Reset Font Size to 16px">${rs.fontSize}px</button>
          <button class="seg-btn" id="er-font-inc" title="Increase Font Size">A+</button>
        </div>
        <select id="er-paper" class="reader-select" title="Page Theme">
          <option value="light" ${rs.paper === 'light' ? 'selected' : ''}>Paper</option>
          <option value="paperwhite" ${rs.paper === 'paperwhite' ? 'selected' : ''}>Kindle Paperwhite (E-Ink Greyscale)</option>
          <option value="sepia" ${rs.paper === 'sepia' ? 'selected' : ''}>Sepia</option>
          <option value="dark" ${rs.paper === 'dark' ? 'selected' : ''}>Night</option>
        </select>
        <button class="small-btn ${rs.ttsSpeaking ? 'active-btn' : ''}" id="er-tts" title="Read Aloud (Offline Text-to-Speech)">${rs.ttsSpeaking ? '⏹ Stop TTS' : '🔊 Read Aloud'}</button>
        <button class="small-btn ${rs.fullscreen ? 'active-btn' : ''}" id="er-fs" title="Toggle Full-Screen Reading (Esc to exit)">${rs.fullscreen ? '✕ Exit Full' : '⛶ Full Screen'}</button>
      </div>
    </div>

    <div class="reader-device-bar">
      <div class="reader-tb-group">
        <span class="reader-book-sub">Device:</span>
        <select id="er-device" class="reader-select" title="Emulate Device Viewport Size">
          ${renderDeviceOptionsHTML(rs.device)}
        </select>
        <button class="small-btn ${rs.landscape && rs.device !== 'fluid' ? 'active-btn' : ''}" id="er-rotate" title="Rotate Portrait / Landscape">⤢</button>
        <div class="seg-group" title="Reader Viewport Zoom">
          <button class="seg-btn" id="er-zoom-out" title="Zoom Out">−</button>
          <button class="seg-btn ${rs.zoom === 'fit' ? 'active' : ''}" id="er-zoom-fit" title="Fit Device to Viewport (or Reset 100%)">${rs.zoom === 'fit' ? 'Fit' : `${rs.zoom}%`}</button>
          <button class="seg-btn" id="er-zoom-in" title="Zoom In">+</button>
        </div>
      </div>
      <div class="reader-tb-group reader-ot-group" title="OpenType Typography Features">
        <span class="reader-book-sub">OpenType:</span>
        <button type="button" class="small-btn ${rs.otFeatures?.liga !== false ? 'active-btn' : ''}" data-er-ot="liga" title="Standard Ligatures (fi, fl)">Liga</button>
        <button type="button" class="small-btn ${rs.otFeatures?.smcp ? 'active-btn' : ''}" data-er-ot="smcp" title="Small Capitals (smcp)">SmCp</button>
        <button type="button" class="small-btn ${rs.otFeatures?.onum ? 'active-btn' : ''}" data-er-ot="onum" title="Oldstyle Figures (onum)">Oldstyle</button>
        <button type="button" class="small-btn ${rs.otFeatures?.lnum ? 'active-btn' : ''}" data-er-ot="lnum" title="Lining Figures (lnum)">Lining</button>
        <button type="button" class="small-btn ${rs.otFeatures?.tnum ? 'active-btn' : ''}" data-er-ot="tnum" title="Tabular Figures (tnum)">Tabular</button>
      </div>
      <div class="reader-tb-group" title="Optional Overlays">
        <button type="button" class="small-btn ${isDictionaryOverlayEnabled() ? 'active-btn' : ''}" id="er-dict-toggle" title="Toggle Optional Dictionary Lookup Overlay">📖 Dict</button>
        <button type="button" class="small-btn ${isFootnoteOverlayEnabled() ? 'active-btn' : ''}" id="er-fn-toggle" title="Toggle Optional Google Play Books / Kindle Footnote Popups">¶ Fn</button>
      </div>
      <span class="reader-device-readout" id="er-device-readout">Fluid Viewport</span>
    </div>
    <div id="er-inspector-bar" class="er-inspector-bar ${rs.inspectMode ? '' : 'hidden'}">
      <span class="mini-card-sub">🔍 <strong>XHTML &amp; CSS Inspector active</strong> — click any paragraph, heading, or element on the book page to inspect its tag, classes, computed styles &amp; open the source line.</span>
    </div>

    <div class="reader-body">
      <aside class="reader-toc ${rs.tocOpen ? '' : 'hidden'}" id="er-toc">
        <div class="ann-drawer-tabs">
          <button type="button" class="ann-drawer-tab ${rs.drawerTab !== 'notes' && rs.drawerTab !== 'a11y' ? 'active' : ''}" id="er-dtab-toc">Contents</button>
          <button type="button" class="ann-drawer-tab ${rs.drawerTab === 'notes' ? 'active' : ''}" id="er-dtab-notes">Notes (<span id="er-notes-count">${rs.annotations.length}</span>)</button>
          <button type="button" class="ann-drawer-tab ${rs.drawerTab === 'a11y' ? 'active' : ''}" id="er-dtab-a11y" title="Accessibility &amp; NVDA Screen Reader Audit">♿ NVDA</button>
        </div>
        <div id="er-pane-toc" class="reader-drawer-pane ${rs.drawerTab === 'notes' || rs.drawerTab === 'a11y' ? 'hidden' : ''}">
          ${landmarksHTML}
          <div class="reader-toc-head" style="display:flex;align-items:center;justify-content:space-between;gap:6px">
            <span>Contents (${flatTOC.length || book.chapters.length})</span>
            ${hasNestedTOC ? `
              <span style="display:inline-flex;gap:3px">
                <button type="button" class="icon-mini" id="er-toc-expand" title="Expand All Nested Chapters">⊞</button>
                <button type="button" class="icon-mini" id="er-toc-collapse" title="Collapse All Nested Chapters">⊟</button>
              </span>
            ` : ''}
          </div>
          <div style="padding:5px 6px;border-bottom:1px solid var(--border);flex-shrink:0">
            <input type="text" id="er-toc-filter" value="${escapeHTML(rs.tocFilter || '')}" placeholder="Filter chapters…" style="width:100%;background:var(--bg-input);color:var(--fg-strong);border:1px solid var(--border);border-radius:3px;padding:3px 7px;font-size:11.5px"/>
          </div>
          <div class="reader-toc-list">${tocHTML}</div>
        </div>
        <div id="er-pane-notes" class="reader-drawer-pane ${rs.drawerTab !== 'notes' ? 'hidden' : ''}">
          <div class="ann-filter-row">
            ${['all', 'red', 'yellow', 'blue', 'green'].map((c) => `
              <button type="button" class="small-btn ${rs.annFilter === c ? 'active-btn' : ''}" data-ann-filter="${c}">${c === 'all' ? 'All' : c[0].toUpperCase() + c.slice(1)}</button>
            `).join('')}
          </div>
          <div class="reader-toc-list" id="er-notes-list"></div>
        </div>
        <div id="er-pane-a11y" class="reader-drawer-pane ${rs.drawerTab === 'a11y' ? '' : 'hidden'}">
          <div style="padding:6px;border-bottom:1px solid var(--border);display:flex;align-items:center;justify-content:space-between;gap:6px">
            <strong style="font-size:11.5px;color:var(--fg-strong)">♿ NVDA / EPUB A11y Audit</strong>
            <button type="button" class="small-btn" id="er-run-a11y">↻ Audit</button>
          </div>
          <div class="reader-toc-list" id="er-a11y-list" style="padding:6px">
            <div class="mini-card-sub">Click Audit to inspect headings, alt text, xml:lang, ARIA landmarks &amp; NVDA reading order for this chapter.</div>
          </div>
        </div>
      </aside>

      <div class="reader-viewport reader-paper-${rs.paper}" id="er-viewport">
        <div class="reader-device-shell" id="er-device-shell">
          <div class="epub-book-surface spread-${rs.spread}" id="er-surface">
            ${rs.spread === 2 ? '<div class="book-spine-gutter" aria-hidden="true"></div>' : ''}
            <div class="epub-turn-overlay" id="er-turn-overlay" aria-hidden="true"></div>
            <iframe id="er-frame" class="epub-reader-frame" title="EPUB Reader"></iframe>
          </div>
        </div>
      </div>
    </div>
  `;

  const frame = container.querySelector('#er-frame');
  const pageInfo = container.querySelector('#er-page-info');
  const turnOverlay = container.querySelector('#er-turn-overlay');
  let currentStepPx = 1;
  let resizeObserver = null;
  let pageTurnTimer = null;
  let pageTurnCleanup = null;

  function applyDeviceViewport() {
    const vp = container.querySelector('#er-viewport');
    const shell = container.querySelector('#er-device-shell');
    const surface = container.querySelector('#er-surface');
    const readout = container.querySelector('#er-device-readout');
    const zoomBtn = container.querySelector('#er-zoom-fit');
    const rotateBtn = container.querySelector('#er-rotate');
    if (!vp || !shell || !surface) return;

    const preset = DEVICE_PRESETS[rs.device] || DEVICE_PRESETS.fluid;
    if (rotateBtn) rotateBtn.classList.toggle('active-btn', rs.landscape && Boolean(preset.w));

    if (!preset.w) {
      vp.classList.remove('device-emulated');
      shell.classList.add('fluid-shell');
      shell.style.transform = '';
      surface.style.maxWidth = '';
      surface.style.transformOrigin = '';
      surface.style.transform = '';
      const sc = (rs.zoom !== 'fit' && Number(rs.zoom)) ? Math.max(0.5, Math.min(3.0, Number(rs.zoom) / 100)) : 1;
      rs._renderZoom = sc;
      if (sc > 1) {
        const vpW = Math.max(480, vp.clientWidth - 24);
        const vpH = Math.max(400, vp.clientHeight - 24);
        shell.style.width = `${Math.round(vpW * sc)}px`;
        shell.style.height = `${Math.round(vpH * sc)}px`;
        surface.style.width = `${Math.round(vpW * sc)}px`;
        surface.style.height = `${Math.round(vpH * sc)}px`;
        if (zoomBtn) zoomBtn.textContent = `${rs.zoom}%`;
        if (readout) readout.textContent = `Fluid Viewport · ${rs.spread === 2 ? '2 Pages' : '1 Page'} · Crisp Zoom ${rs.zoom}% (H-Scroll)`;
      } else {
        shell.style.width = '100%';
        shell.style.height = '100%';
        surface.style.width = '100%';
        surface.style.height = '100%';
        if (zoomBtn) zoomBtn.textContent = rs.zoom === 'fit' ? 'Fit' : `${rs.zoom}%`;
        if (readout) readout.textContent = `Fluid Viewport · ${rs.spread === 2 ? '2 Pages' : '1 Page'}${sc < 1 ? ` · Zoom ${rs.zoom}%` : ''}`;
      }
      return;
    }

    vp.classList.add('device-emulated');
    shell.classList.remove('fluid-shell');
    shell.style.transform = '';

    // For 5×8" Print Page in 2-Page Spread mode, emulate two facing 5×8" pages side by side!
    let baseW = preset.w;
    let baseH = preset.h;
    if (rs.device === '5x8' && rs.spread === 2) {
      baseW = preset.w * 2;
    }
    const w = rs.landscape ? baseH : baseW;
    const h = rs.landscape ? baseW : baseH;

    const vpRect = vp.getBoundingClientRect();
    const availW = Math.max(200, vpRect.width - 36);
    const availH = Math.max(200, vpRect.height - 32);

    let scale = 1;
    let zoomLabel = '100%';
    if (rs.zoom === 'fit') {
      scale = Math.min(1, availW / w, availH / h);
      scale = Math.max(0.25, Math.floor(scale * 100) / 100);
      zoomLabel = `Fit ${Math.round(scale * 100)}%`;
      if (zoomBtn) zoomBtn.textContent = 'Fit';
    } else {
      scale = Math.max(0.4, Math.min(3.0, Number(rs.zoom) / 100));
      zoomLabel = `${Math.round(scale * 100)}%`;
      if (zoomBtn) zoomBtn.textContent = zoomLabel;
    }

    // Crisp vector zoom: size the shell & surface directly to scaled px and apply CSS zoom inside iframe (zero blurry bitmap stretch!)
    rs._renderZoom = scale;
    const scaledW = Math.floor(w * scale);
    const scaledH = Math.floor(h * scale);
    shell.style.width = `${scaledW}px`;
    shell.style.height = `${scaledH}px`;
    surface.style.width = `${scaledW}px`;
    surface.style.height = `${scaledH}px`;
    surface.style.maxWidth = 'none';
    surface.style.transformOrigin = '';
    surface.style.transform = '';

    const orient = rs.landscape ? 'Landscape' : 'Portrait';
    const spreadNote = rs.device === '5x8' && rs.spread === 2 ? ' · Facing Spread' : '';
    if (readout) {
      readout.textContent = `${preset.label} (${orient}${spreadNote}) · ${w} × ${h} px · ${zoomLabel}`;
    }
  }

  function updatePageDisplay(animate = false) {
    const doc = frame.contentDocument;
    if (!doc) return;
    const track = doc.getElementById('studio-epub-track');
    if (track) {
      if (animate && !rs.pageTurnAnim) {
        track.style.transition = 'transform 0.22s cubic-bezier(0.22, 0.61, 0.36, 1)';
      } else {
        track.style.transition = 'none';
      }
      track.style.transform = `translate3d(-${rs.pageIndex * currentStepPx}px, 0, 0)`;
    }
    if (pageInfo) {
      const unit = rs.spread === 2 ? 'Spread' : 'Page';
      pageInfo.textContent = `Ch ${rs.chapterIdx + 1}/${book.chapters.length} · ${unit} ${rs.pageIndex + 1}/${rs.pageCount}`;
    }
  }

  function playPageTurnAnimation(direction, onMidpoint) {
    if (pageTurnTimer) { clearTimeout(pageTurnTimer); pageTurnTimer = null; }
    if (pageTurnCleanup) { clearTimeout(pageTurnCleanup); pageTurnCleanup = null; }
    if (!turnOverlay || !rs.pageTurnAnim) {
      onMidpoint();
      return;
    }
    const dirClass = direction === 'next' ? 'turn-next' : 'turn-prev';
    const modeClass = rs.spread === 2 ? 'turn-spread' : 'turn-single';
    const paperClass = `turn-paper-${rs.paper}`;
    turnOverlay.innerHTML = `<div class="epub-turn-leaf ${modeClass} ${dirClass} ${paperClass}"><div class="epub-turn-sheen"></div></div>`;
    pageTurnTimer = setTimeout(() => {
      pageTurnTimer = null;
      onMidpoint();
    }, 135);
    pageTurnCleanup = setTimeout(() => {
      pageTurnCleanup = null;
      if (turnOverlay) turnOverlay.innerHTML = '';
    }, 340);
  }

  function scrollToFragmentInTrack(fragment) {
    const doc = frame.contentDocument;
    if (!doc) return;
    const track = doc.getElementById('studio-epub-track');
    if (!track) return;
    if (!fragment) {
      rs.pageIndex = 0;
      updatePageDisplay(false);
      return;
    }
    const target = doc.getElementById(fragment) || doc.querySelector(`[name="${CSS.escape(fragment)}"]`);
    if (!target) {
      rs.pageIndex = 0;
      updatePageDisplay(false);
      return;
    }
    track.style.transition = 'none';
    track.style.transform = 'none';
    void track.offsetWidth;

    const trackLeft = track.getBoundingClientRect().left;
    let targetRect = target.getBoundingClientRect();
    if (targetRect.width === 0 && targetRect.height === 0 && target.parentElement) {
      targetRect = target.parentElement.getBoundingClientRect();
    }
    const relX = Math.max(0, targetRect.left - trackLeft);
    rs.pageIndex = Math.min(rs.pageCount - 1, Math.max(0, Math.floor((relX + 2) / currentStepPx)));
    updatePageDisplay(false);
  }

  function jumpToChapterAndFragment(chapterIdx, fragment = '', snapLast = false) {
    if (chapterIdx < 0 || chapterIdx >= book.chapters.length) return;
    const sameChapter = chapterIdx === rs.chapterIdx && frame.contentDocument && frame.contentDocument.getElementById('studio-epub-track');
    rs.chapterIdx = chapterIdx;
    rs.activeHref = book.chapters[chapterIdx].href;
    rs.activeFragment = fragment || '';
    rs.pendingFragment = fragment || '';
    rs.snapToLastPage = snapLast;

    if (sameChapter && !snapLast) {
      scrollToFragmentInTrack(fragment);
      container.querySelectorAll('[data-toc-idx]').forEach((btn) => {
        const it = tocLookup[Number(btn.dataset.tocIdx)];
        const active = it && it.href === rs.activeHref && (!it.fragment ? !rs.activeFragment : it.fragment === rs.activeFragment);
        btn.classList.toggle('active', Boolean(active));
        btn.closest('.toc-tree-row')?.classList.toggle('active', Boolean(active));
      });
      return;
    }
    rs.pageIndex = 0;
    renderEPUBReaderTab(container, tab, hooks);
  }

  function rewriteBookSerifFallbacks(doc) {
    const walkRules = (ruleList) => {
      for (const rule of Array.from(ruleList || [])) {
        if (rule.style && rule.style.fontFamily) {
          const updated = rewriteSerifFallback(rule.style.fontFamily);
          if (updated && updated !== rule.style.fontFamily) {
            rule.style.fontFamily = updated;
          }
        }
        if (rule.cssRules && rule.cssRules.length) {
          walkRules(rule.cssRules);
        }
      }
    };
    try {
      for (const sheet of Array.from(doc.styleSheets || [])) {
        if (sheet.ownerNode && sheet.ownerNode.id === 'studio-epub-reader-style') continue;
        let rules;
        try { rules = sheet.cssRules; } catch (_) { continue; }
        walkRules(rules);
      }
    } catch (_) {}

    // Also rewrite inline style="font-family: ..." attributes on headings/titles
    try {
      doc.querySelectorAll('[style]').forEach((el) => {
        if (el.style && el.style.fontFamily) {
          const updated = rewriteSerifFallback(el.style.fontFamily);
          if (updated && updated !== el.style.fontFamily) {
            el.style.fontFamily = updated;
          }
        }
      });
    } catch (_) {}
  }

  function applyPaginationAndStyle() {
    applyDeviceViewport();
    const doc = frame.contentDocument;
    if (!doc || !doc.body) return;

    const surface = container.querySelector('#er-surface');
    if (!surface) return;
    // Divide by native CSS zoom so pagination preserves exact unzoomed book column layout while rendering razor-sharp vector text!
    const zScale = rs._renderZoom || 1;
    const surfW = Math.round(surface.clientWidth / zScale);
    const surfH = Math.round(surface.clientHeight / zScale);
    if (surfW < 80 || surfH < 80) return;

    let viewport = doc.getElementById('studio-epub-viewport');
    let track = doc.getElementById('studio-epub-track');
    if (!viewport || !track) {
      viewport = doc.createElement('div');
      viewport.id = 'studio-epub-viewport';
      track = doc.createElement('div');
      track.id = 'studio-epub-track';
      while (doc.body.firstChild) {
        track.appendChild(doc.body.firstChild);
      }
      viewport.appendChild(track);
      doc.body.appendChild(viewport);
    }

    const compactPadding = surfW < 420;
    const padX = compactPadding ? 18 : (rs.spread === 2 ? 42 : 36);
    const padY = compactPadding ? 18 : 26;
    const gap = rs.spread === 2 ? (surfW < 640 ? 28 : 52) : 36;
    const innerH = Math.max(160, Math.floor(surfH - padY * 2));
    const rawW = Math.max(180, Math.floor(surfW - padX * 2));

    let colW, viewW;
    if (rs.spread === 2) {
      colW = Math.max(110, Math.floor((rawW - gap) / 2));
      viewW = colW * 2 + gap;
    } else {
      colW = rawW;
      viewW = rawW;
    }
    currentStepPx = viewW + gap;

    const pal = PAPER_STYLES[rs.paper] || PAPER_STYLES.light;
    const fontStack = READER_FONT_STACKS[rs.font] || '';

    // In "book-literata" mode, preserve embedded @font-face fonts while rewriting any bare or
    // fallback generic `serif` in stylesheets (including @media) and inline styles to bundled Literata!
    if (rs.font === 'book-literata') {
      rewriteBookSerifFallbacks(doc);
    }

    const fontRule = rs.font === 'book-literata'
      ? `html, body, #studio-epub-track { font-family: "Literata", Georgia, serif; }`
      : fontStack
        ? `#studio-epub-track, #studio-epub-track h1, #studio-epub-track h2, #studio-epub-track h3, #studio-epub-track h4, #studio-epub-track h5, #studio-epub-track h6, #studio-epub-track p, #studio-epub-track li, #studio-epub-track blockquote, #studio-epub-track dd, #studio-epub-track dt, #studio-epub-track table, #studio-epub-track th, #studio-epub-track td, #studio-epub-track caption, #studio-epub-track div, #studio-epub-track span { font-family: ${fontStack} !important; }`
        : '';

    let styleEl = doc.getElementById('studio-epub-reader-style');
    if (!styleEl) {
      styleEl = doc.createElement('style');
      styleEl.id = 'studio-epub-reader-style';
      (doc.head || doc.documentElement).appendChild(styleEl);
    }

    const ot = rs.otFeatures || {};
    const otSettings = [
      `"liga" ${ot.liga !== false ? 1 : 0}`,
      `"clig" ${ot.liga !== false ? 1 : 0}`,
      ot.smcp ? '"smcp" 1' : '',
      ot.onum ? '"onum" 1' : '',
      ot.lnum ? '"lnum" 1' : '',
      ot.tnum ? '"tnum" 1' : '',
    ].filter(Boolean).join(', ');

    styleEl.textContent = `
      ${bundledFontFaceCSS()}
      ${ANNOTATION_HIGHLIGHT_CSS}
      html, body {
        margin: 0 !important;
        padding: 0 !important;
        width: 100% !important;
        height: 100% !important;
        overflow: hidden !important;
        background: ${pal.bg} !important;
        color: ${pal.fg} !important;
        zoom: ${zScale};
        ${pal.mono ? 'filter: grayscale(100%) contrast(1.12);' : ''}
      }
      ${rs.paper === 'paperwhite' ? `
      html { filter: grayscale(100%) contrast(1.14) !important; background: ${p.bg} !important; }
      body, p, li, div, span, blockquote, td, th, dd, dt, caption, figcaption { color: ${p.fg} !important; }
      img, svg, figure { filter: grayscale(100%) contrast(1.1) !important; }
      ` : ''}
      ${(rs.paper === 'sepia' || rs.paper === 'dark') ? `
      #studio-epub-track, #studio-epub-track p, #studio-epub-track li, #studio-epub-track div, #studio-epub-track span, #studio-epub-track blockquote, #studio-epub-track td, #studio-epub-track th, #studio-epub-track dd, #studio-epub-track dt, #studio-epub-track figcaption, #studio-epub-track caption {
        color: ${pal.fg} !important;
      }
      #studio-epub-track h1, #studio-epub-track h2, #studio-epub-track h3, #studio-epub-track h4, #studio-epub-track h5, #studio-epub-track h6, #studio-epub-track strong, #studio-epub-track b {
        color: ${pal.heading} !important;
      }
      #studio-epub-track a { color: ${pal.link} !important; }
      #studio-epub-track blockquote, #studio-epub-track pre, #studio-epub-track code, #studio-epub-track .newspaper {
        background: ${pal.surface} !important;
        border-color: ${pal.border} !important;
      }
      #studio-epub-track hr, #studio-epub-track table, #studio-epub-track td, #studio-epub-track th {
        border-color: ${pal.border} !important;
      }
      ` : ''}
      #studio-epub-viewport {
        width: ${viewW}px !important;
        height: ${innerH}px !important;
        margin: ${padY}px auto 0 auto !important;
        overflow: hidden !important;
        position: relative !important;
        box-sizing: border-box !important;
      }
      html {
        font-size: ${rs.fontSize}px !important;
      }
      #studio-epub-track {
        width: ${viewW}px !important;
        height: ${innerH}px !important;
        column-width: ${colW}px !important;
        column-gap: ${gap}px !important;
        column-fill: auto !important;
        box-sizing: border-box !important;
        font-size: ${rs.fontSize}px !important;
        line-height: 1.62 !important;
        color: ${pal.fg} !important;
        font-variant-ligatures: ${ot.liga !== false ? 'common-ligatures contextual' : 'none'};
        font-feature-settings: ${otSettings};
        will-change: transform;
      }
      #studio-epub-track p, #studio-epub-track li, #studio-epub-track blockquote, #studio-epub-track dd, #studio-epub-track dt {
        font-size: 1em !important;
      }
      ${fontRule}
      /* Zero-specificity default blue hyperlinks — any book CSS rule like a { color: ... } overrides cleanly */
      :where(#studio-epub-track a:any-link) {
        color: ${pal.link};
        text-decoration: underline;
        cursor: pointer;
      }
      #studio-epub-track a { cursor: pointer; }
      #studio-epub-track img, #studio-epub-track svg, #studio-epub-track video {
        max-width: ${colW}px !important;
        max-height: ${innerH - 20}px !important;
        height: auto !important;
        break-inside: avoid !important;
      }
      #studio-epub-track h1, #studio-epub-track h2, #studio-epub-track h3 {
        break-after: avoid !important;
      }
    `;

    // Measure true horizontal extent of all columns (unshifted, with transition disabled)
    track.style.transition = 'none';
    track.style.transform = 'none';
    void track.offsetWidth;
    const trackRect = track.getBoundingClientRect();
    let maxRight = track.scrollWidth;
    const allEls = track.querySelectorAll('*');
    for (let i = 0; i < allEls.length; i++) {
      const r = allEls[i].getBoundingClientRect();
      if (r.width > 0 || r.height > 0) {
        const rightRel = r.right - trackRect.left;
        if (rightRel > maxRight) maxRight = rightRel;
      }
    }

    rs.pageCount = Math.max(1, Math.ceil((maxRight - 2) / currentStepPx));

    if (rs.snapToLastPage) {
      rs.pageIndex = rs.pageCount - 1;
      rs.snapToLastPage = false;
    } else if (rs.pendingFragment) {
      scrollToFragmentInTrack(rs.pendingFragment);
      return;
    }

    if (rs.pageIndex >= rs.pageCount) rs.pageIndex = rs.pageCount - 1;
    if (rs.pageIndex < 0) rs.pageIndex = 0;
    updatePageDisplay(false);
  }

  function goPage(delta) {
    rs.pendingFragment = '';
    const next = rs.pageIndex + delta;
    if (next >= 0 && next < rs.pageCount) {
      if (rs.pageTurnAnim) {
        playPageTurnAnimation(delta > 0 ? 'next' : 'prev', () => {
          rs.pageIndex = next;
          updatePageDisplay(false);
        });
      } else {
        rs.pageIndex = next;
        updatePageDisplay(true);
      }
      return;
    }
    if (delta > 0 && rs.chapterIdx < book.chapters.length - 1) {
      jumpToChapterAndFragment(rs.chapterIdx + 1, '', false);
    } else if (delta < 0 && rs.chapterIdx > 0) {
      jumpToChapterAndFragment(rs.chapterIdx - 1, '', true);
    }
  }

  async function refreshAnnotations() {
    try {
      rs.annotations = await api.listAnnotations(projectKey);
    } catch (_) {
      rs.annotations = [];
    }
    const cntEl = container.querySelector('#er-notes-count');
    if (cntEl) cntEl.textContent = String(rs.annotations.length);

    const listEl = container.querySelector('#er-notes-list');
    if (listEl) {
      const filtered = rs.annFilter === 'all'
        ? rs.annotations
        : rs.annotations.filter((a) => a.color === rs.annFilter);
      if (!filtered.length) {
        listEl.innerHTML = '<div class="mini-card-sub" style="padding:8px">Select any text in the book to look up definitions or add Red / Yellow / Blue / Green review notes.</div>';
      } else {
        listEl.innerHTML = filtered.map((a) => `
          <div class="ann-item" data-jump-ann="${a.id}">
            <div style="display:flex;align-items:center;gap:6px;margin-bottom:3px">
              <span class="pop-dot dot-${escapeHTML(a.color)}"></span>
              <span class="mini-card-sub" style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escapeHTML(a.fileHref)}</span>
              ${a.resolved ? '<span class="mini-card-sub">✓</span>' : ''}
            </div>
            <div style="font-size:11.5px;font-style:italic;color:var(--fg-strong);margin-bottom:2px">“${escapeHTML(a.selectedText.slice(0, 75))}${a.selectedText.length > 75 ? '…' : ''}”</div>
            ${a.note ? `<div class="mini-card-sub">${escapeHTML(a.note)}</div>` : ''}
          </div>
        `).join('');
        listEl.querySelectorAll('[data-jump-ann]').forEach((el) => {
          el.addEventListener('click', () => {
            const ann = rs.annotations.find((x) => x.id === Number(el.dataset.jumpAnn));
            if (!ann) return;
            const idx = book.chapters.findIndex((c) => c.href === ann.fileHref);
            if (idx >= 0) {
              jumpToChapterAndFragment(idx, '', false);
            }
          });
        });
      }
    }

    const doc = frame.contentDocument;
    if (doc && ch) {
      const chAnns = rs.annotations.filter((a) => a.fileHref === ch.href);
      applyHighlightsToDoc(doc, frame, chAnns, () => refreshAnnotations());
    }
  }

  function bindIframeLinks(doc) {
    doc.addEventListener('click', async (e) => {
      // Live XHTML/CSS Element Inspector mode (under Play / Test Book interface!)
      if (rs.inspectMode) {
        e.preventDefault();
        e.stopPropagation();
        const el = e.target && e.target.nodeType === 1 ? e.target : e.target?.parentElement;
        if (!el || el.id === 'studio-epub-viewport' || el.id === 'studio-epub-track') return;
        doc.querySelectorAll('[data-studio-inspected]').forEach((n) => {
          n.style.outline = '';
          n.removeAttribute('data-studio-inspected');
        });
        el.setAttribute('data-studio-inspected', '1');
        el.style.outline = '2px solid #f59e0b';

        const tag = el.tagName.toLowerCase();
        const cls = (el.getAttribute('class') || '').trim();
        const idAttr = (el.getAttribute('id') || '').trim();
        const cs = doc.defaultView ? doc.defaultView.getComputedStyle(el) : null;
        const snippet = (el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 64);
        const selDesc = `<${tag}${idAttr ? ` id="${idAttr}"` : ''}${cls ? ` class="${cls}"` : ''}>`;
        const cssSummary = cs
          ? `font: ${cs.fontFamily.split(',')[0]} ${cs.fontSize}/${cs.lineHeight} · color: ${cs.color} · margin: ${cs.marginTop} ${cs.marginBottom} · indent: ${cs.textIndent}`
          : '';
        const bar = container.querySelector('#er-inspector-bar');
        if (bar) {
          bar.classList.remove('hidden');
          bar.innerHTML = `
            <code style="color:var(--syn-tag);font-weight:700">${escapeHTML(selDesc)}</code>
            <span class="mini-card-sub" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escapeHTML(cssSummary)}</span>
            <button type="button" class="small-btn btn-primary" id="er-insp-open-xhtml" style="margin-left:auto">&lt;/&gt; Jump to XHTML Source</button>
            ${cls ? `<button type="button" class="small-btn" id="er-insp-open-css">🎨 Inspect .${escapeHTML(cls.split(/\s+/)[0])}</button>` : ''}
            <button type="button" class="small-btn" id="er-insp-off">✕</button>
          `;
          bar.querySelector('#er-insp-open-xhtml')?.addEventListener('click', () => {
            hooks.onOpenLiveChapterSource?.(ch?.href || '', snippet || idAttr || cls);
          });
          bar.querySelector('#er-insp-open-css')?.addEventListener('click', () => {
            hooks.onOpenLiveCSS?.(cls.split(/\s+/)[0]);
          });
          bar.querySelector('#er-insp-off')?.addEventListener('click', () => {
            rs.inspectMode = false;
            el.style.outline = '';
            bar.classList.add('hidden');
            container.querySelector('#er-inspect-btn')?.classList.remove('active-btn');
          });
        }
        return;
      }

      const anchor = e.target?.closest ? e.target.closest('a[href]') : null;
      if (!anchor) return;
      const rawHref = (anchor.getAttribute('href') || '').trim();
      if (!rawHref) return;

      // Always prevent the iframe from navigating raw into Wails SPA fallback!
      e.preventDefault();
      e.stopPropagation();

      if (/^(https?:|mailto:)/i.test(rawHref)) {
        api.openExternalURL(rawHref).catch(() => {});
        return;
      }

      const resolved = resolveRelativeArchiveHref(ch.href, rawHref);
      const targetChIdx = book.chapters.findIndex((c) => c.href === resolved.href);

      // Optional Google Play Books / Kindle-style popup for footnote / citation / endnote refs!
      if (isFootnoteOverlayEnabled() && isFootnoteRefAnchor(anchor, resolved.fragment)) {
        const fr = frame.getBoundingClientRect();
        const clickX = fr.left + e.clientX;
        const clickY = fr.top + e.clientY;
        let refContent = null;

        if (resolved.href === ch.href) {
          refContent = extractFootnoteContent(doc, resolved.fragment);
        } else if (resolved.href) {
          try {
            const enc = resolved.href.split('/').map(encodeURIComponent).join('/');
            const resp = await fetch(`/epub-reader/${encodeURIComponent(book.sessionID || book.sessionId)}/${enc}`);
            if (resp.ok) {
              const parsed = new DOMParser().parseFromString(await resp.text(), 'text/html');
              refContent = extractFootnoteContent(parsed, resolved.fragment);
            }
          } catch (_) {}
        }

        if (refContent && refContent.text) {
          showFootnotePopup({
            label: anchor.textContent?.trim() || resolved.fragment,
            text: refContent.text,
            clientX: clickX,
            clientY: clickY,
            onJump: targetChIdx !== -1 ? () => jumpToChapterAndFragment(targetChIdx, resolved.fragment, false) : null,
          });
          return;
        }
      }

      if (targetChIdx !== -1) {
        jumpToChapterAndFragment(targetChIdx, resolved.fragment, false);
      } else if (resolved.fragment) {
        scrollToFragmentInTrack(resolved.fragment);
      } else {
        hooks.toast(`Link target not found in EPUB: ${rawHref}`);
      }
    }, true);
  }

  if (ch) {
    const encodedHref = ch.href.split('/').map(encodeURIComponent).join('/');
    frame.onload = () => {
      const doc = frame.contentDocument;
      if (!doc) return;
      bindIframeLinks(doc);
      bindSelectionOverlay(doc, frame, {
        projectPath: projectKey,
        fileHref: ch.href,
        onSaved: () => refreshAnnotations(),
        toast: hooks.toast,
      });
      applyPaginationAndStyle();
      refreshAnnotations();

      // Re-measure after bundled fonts and images finish loading so pageCount & heading anchors are exact
      if (doc.fonts && doc.fonts.ready) {
        doc.fonts.ready.then(() => {
          applyPaginationAndStyle();
          rs.pendingFragment = '';
        }).catch(() => {});
      }
      doc.querySelectorAll('img').forEach((img) => {
        if (!img.complete) {
          img.addEventListener('load', () => applyPaginationAndStyle(), { once: true });
        }
      });
      requestAnimationFrame(() => applyPaginationAndStyle());

      try {
        frame.contentWindow.addEventListener('keydown', (e) => {
          if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); goPage(1); }
          else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); goPage(-1); }
          else if (e.key === 'Escape' && rs.fullscreen) {
            rs.fullscreen = false;
            renderEPUBReaderTab(container, tab, hooks);
          }
        });
      } catch (_) {}

      const vpEl = container.querySelector('#er-viewport');
      if (vpEl && typeof ResizeObserver !== 'undefined') {
        if (tab._erResizeObserver) {
          try { tab._erResizeObserver.disconnect(); } catch (_) {}
        }
        resizeObserver = new ResizeObserver(() => applyPaginationAndStyle());
        resizeObserver.observe(vpEl);
        tab._erResizeObserver = resizeObserver;
      }
    };
    frame.src = `/epub-reader/${encodeURIComponent(book.sessionID || book.sessionId)}/${encodedHref}`;
  }

  applyDeviceViewport();

  container.querySelector('#er-edit-xhtml')?.addEventListener('click', () => {
    hooks.onOpenLiveChapterSource?.(ch?.href || '', '');
  });
  container.querySelector('#er-edit-css')?.addEventListener('click', () => {
    hooks.onOpenLiveCSS?.('');
  });
  container.querySelector('#er-inspect-btn')?.addEventListener('click', () => {
    rs.inspectMode = !rs.inspectMode;
    container.querySelector('#er-inspect-btn')?.classList.toggle('active-btn', rs.inspectMode);
    const bar = container.querySelector('#er-inspector-bar');
    if (bar) bar.classList.toggle('hidden', !rs.inspectMode);
    hooks.toast?.(rs.inspectMode ? 'XHTML/CSS Inspector ON — click any element on the book page' : 'XHTML/CSS Inspector OFF');
  });
  container.querySelector('#er-reload-live')?.addEventListener('click', () => {
    hooks.onReloadLiveSimulator?.(rs.chapterIdx);
  });

  container.querySelector('#er-toc-btn').addEventListener('click', () => {
    rs.tocOpen = !rs.tocOpen;
    renderEPUBReaderTab(container, tab, hooks);
  });
  container.querySelector('#er-dtab-toc').addEventListener('click', () => {
    rs.drawerTab = 'toc';
    renderEPUBReaderTab(container, tab, hooks);
  });
  container.querySelector('#er-dtab-notes').addEventListener('click', () => {
    rs.drawerTab = 'notes';
    renderEPUBReaderTab(container, tab, hooks);
  });
  container.querySelectorAll('[data-ann-filter]').forEach((b) => {
    b.addEventListener('click', () => {
      rs.annFilter = b.dataset.annFilter;
      renderEPUBReaderTab(container, tab, hooks);
    });
  });
  refreshAnnotations();
  container.querySelector('#er-prev-ch').addEventListener('click', () => {
    if (rs.chapterIdx > 0) jumpToChapterAndFragment(rs.chapterIdx - 1, '', false);
  });
  container.querySelector('#er-next-ch').addEventListener('click', () => {
    if (rs.chapterIdx < book.chapters.length - 1) jumpToChapterAndFragment(rs.chapterIdx + 1, '', false);
  });
  container.querySelector('#er-prev-pg').addEventListener('click', () => goPage(-1));
  container.querySelector('#er-next-pg').addEventListener('click', () => goPage(1));
  container.querySelectorAll('[data-spread]').forEach((b) => {
    b.addEventListener('click', () => {
      rs.spread = Number(b.dataset.spread);
      rs.pageIndex = 0;
      renderEPUBReaderTab(container, tab, hooks);
    });
  });
  container.querySelector('#er-anim-toggle').addEventListener('click', () => {
    rs.pageTurnAnim = !rs.pageTurnAnim;
    const btn = container.querySelector('#er-anim-toggle');
    if (btn) {
      btn.classList.toggle('active-btn', rs.pageTurnAnim);
      btn.textContent = rs.pageTurnAnim ? '📖 Page Turn' : '⇄ Slide';
    }
    api.setSetting('readerPageTurnAnim', rs.pageTurnAnim ? 'on' : 'off').catch(() => {});
    hooks.toast(rs.pageTurnAnim ? 'Page Turn animation enabled' : 'Slide page transition enabled');
  });
  container.querySelector('#er-dict-toggle')?.addEventListener('click', () => {
    const next = !isDictionaryOverlayEnabled();
    setDictionaryOverlayEnabled(next);
    container.querySelector('#er-dict-toggle')?.classList.toggle('active-btn', next);
    hooks.toast(next ? 'Dictionary Overlay enabled' : 'Dictionary Overlay disabled');
  });
  container.querySelector('#er-fn-toggle')?.addEventListener('click', () => {
    const next = !isFootnoteOverlayEnabled();
    setFootnoteOverlayEnabled(next);
    container.querySelector('#er-fn-toggle')?.classList.toggle('active-btn', next);
    hooks.toast(next ? 'Footnote Overlays enabled (Play Books / Kindle style)' : 'Footnote Overlays disabled (direct jump)');
  });
  container.querySelector('#er-device').addEventListener('change', (e) => {
    rs.device = e.target.value;
    const preset = DEVICE_PRESETS[rs.device] || DEVICE_PRESETS.fluid;
    if (preset.compact && rs.spread === 2) {
      rs.spread = 1;
      rs.pageIndex = 0;
      renderEPUBReaderTab(container, tab, hooks);
      return;
    }
    rs.zoom = 'fit';
    applyPaginationAndStyle();
  });
  container.querySelector('#er-rotate').addEventListener('click', () => {
    if (rs.device === 'fluid') return;
    rs.landscape = !rs.landscape;
    applyPaginationAndStyle();
  });
  container.querySelector('#er-zoom-out').addEventListener('click', () => {
    const cur = rs.zoom === 'fit' ? 100 : Number(rs.zoom);
    rs.zoom = Math.max(50, cur - 10);
    applyPaginationAndStyle();
  });
  container.querySelector('#er-zoom-in').addEventListener('click', () => {
    const cur = rs.zoom === 'fit' ? 100 : Number(rs.zoom);
    rs.zoom = Math.min(200, cur + 10);
    applyPaginationAndStyle();
  });
  container.querySelector('#er-zoom-fit').addEventListener('click', () => {
    rs.zoom = rs.zoom === 'fit' ? 100 : 'fit';
    applyPaginationAndStyle();
  });
  container.querySelectorAll('[data-er-ot]').forEach((b) => {
    b.addEventListener('click', () => {
      if (!rs.otFeatures) rs.otFeatures = { liga: true, smcp: false, onum: false, lnum: false, tnum: false };
      const tag = b.dataset.erOt;
      rs.otFeatures[tag] = !rs.otFeatures[tag];
      if (tag === 'onum' && rs.otFeatures.onum) rs.otFeatures.lnum = false;
      if (tag === 'lnum' && rs.otFeatures.lnum) rs.otFeatures.onum = false;
      container.querySelectorAll('[data-er-ot]').forEach((btn) => {
        btn.classList.toggle('active-btn', Boolean(rs.otFeatures[btn.dataset.erOt]));
      });
      applyPaginationAndStyle();
    });
  });
  container.querySelector('#er-font').addEventListener('change', (e) => {
    rs.font = e.target.value;
    renderEPUBReaderTab(container, tab, hooks);
  });
  container.querySelector('#er-paper').addEventListener('change', (e) => {
    rs.paper = e.target.value;
    renderEPUBReaderTab(container, tab, hooks);
  });
  const updateERFontBadge = () => {
    const b = container.querySelector('#er-font-reset');
    if (b) b.textContent = `${rs.fontSize}px`;
  };
  container.querySelector('#er-font-dec').addEventListener('click', () => {
    rs.fontSize = Math.max(10, rs.fontSize - 1);
    updateERFontBadge();
    applyPaginationAndStyle();
  });
  bindInlineNumericBadge(container.querySelector('#er-font-reset'), {
    getValue: () => rs.fontSize,
    min: 9,
    max: 48,
    step: 1,
    suffix: 'px',
    defaultValue: 16,
    onApply: (val) => {
      rs.fontSize = val;
      updateERFontBadge();
      applyPaginationAndStyle();
    },
  });
  container.querySelector('#er-font-inc').addEventListener('click', () => {
    rs.fontSize = Math.min(36, rs.fontSize + 1);
    updateERFontBadge();
    applyPaginationAndStyle();
  });
  container.querySelector('#er-fs').addEventListener('click', () => {
    rs.fullscreen = !rs.fullscreen;
    renderEPUBReaderTab(container, tab, hooks);
  });
  container.querySelector('#er-tts')?.addEventListener('click', () => {
    if (typeof window === 'undefined' || !window.speechSynthesis) {
      hooks.toast('Offline Speech Synthesis is unavailable in this WebView');
      return;
    }
    const synth = window.speechSynthesis;
    if (rs.ttsSpeaking) {
      synth.cancel();
      rs.ttsSpeaking = false;
      const b = container.querySelector('#er-tts');
      if (b) { b.classList.remove('active-btn'); b.textContent = '🔊 Read Aloud'; }
      return;
    }
    const doc = frame.contentDocument;
    const selText = doc?.getSelection ? doc.getSelection().toString().trim() : '';
    const rawText = selText || (doc?.getElementById('studio-epub-track')?.innerText || doc?.body?.innerText || '').trim();
    if (!rawText) {
      hooks.toast('No readable text found in current chapter');
      return;
    }
    synth.cancel();
    const utter = new SpeechSynthesisUtterance(rawText.slice(0, 12000));
    utter.rate = 1.0;
    utter.onend = () => {
      rs.ttsSpeaking = false;
      const b = container.querySelector('#er-tts');
      if (b) { b.classList.remove('active-btn'); b.textContent = '🔊 Read Aloud'; }
    };
    utter.onerror = utter.onend;
    rs.ttsSpeaking = true;
    const b = container.querySelector('#er-tts');
    if (b) { b.classList.add('active-btn'); b.textContent = '⏹ Stop TTS'; }
    synth.speak(utter);
    hooks.toast(selText ? 'Reading selected passage aloud…' : 'Reading chapter aloud (offline TTS)…');
  });

  // In-place TOC tree refresh (filtering / expand / collapse never reloads the EPUB iframe!)
  function bindTOCEvents() {
    const tocListEl = container.querySelector('#er-pane-toc .reader-toc-list');
    if (!tocListEl) return;
    tocListEl.querySelectorAll('[data-toc-toggle]').forEach((b) => {
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        const k = b.dataset.tocToggle;
        if (rs.collapsedTOC.has(k)) rs.collapsedTOC.delete(k);
        else rs.collapsedTOC.add(k);
        refreshTOCTreeInPlace();
      });
    });
    tocListEl.querySelectorAll('[data-toc-idx]').forEach((b) => {
      b.addEventListener('click', () => {
        const it = tocLookup[Number(b.dataset.tocIdx)];
        if (!it) return;
        if (it.chapterIndex >= 0) {
          jumpToChapterAndFragment(it.chapterIndex, it.fragment || '', false);
        } else if (it.children && it.children.length) {
          const toggleBtn = b.closest('.toc-tree-row')?.querySelector('[data-toc-toggle]');
          if (toggleBtn) toggleBtn.click();
        } else {
          hooks.toast(`TOC target "${it.href || it.title}" is missing from this EPUB archive`);
        }
      });
    });
    tocListEl.querySelectorAll('[data-ch]').forEach((b) => {
      b.addEventListener('click', () => {
        jumpToChapterAndFragment(Number(b.dataset.ch), '', false);
      });
    });
  }

  function refreshTOCTreeInPlace() {
    const tocListEl = container.querySelector('#er-pane-toc .reader-toc-list');
    if (!tocListEl) return;
    tocLookup.length = 0;
    const fl = (rs.tocFilter || '').trim().toLowerCase();
    const matches = (item) => {
      if (!fl) return true;
      if ((item.title || '').toLowerCase().includes(fl)) return true;
      return (item.children || []).some((child) => matches(child));
    };
    const build = (items, keyPrefix = 'n') => {
      let html = '';
      for (let i = 0; i < (items || []).length; i++) {
        const it = items[i];
        if (!matches(it)) continue;
        const nodeKey = `${keyPrefix}-${i}`;
        const idx = tocLookup.length;
        tocLookup.push(it);
        const hasChildren = Boolean(it.children && it.children.length);
        const isCollapsed = hasChildren && !fl && rs.collapsedTOC.has(nodeKey);
        const isCurrent = ch && it.href === ch.href && (!it.fragment ? !rs.activeFragment : it.fragment === rs.activeFragment);
        const label = (it.title || '').trim() || (it.href ? it.href.split('/').pop() : 'Untitled Section');
        const isSectionOnly = it.chapterIndex < 0 && !it.href;
        html += `
          <div class="toc-tree-node">
            <div class="toc-tree-row ${isCurrent ? 'active' : ''}">
              ${hasChildren
                ? `<button type="button" class="toc-caret" data-toc-toggle="${nodeKey}" title="${isCollapsed ? 'Expand' : 'Collapse'}">${isCollapsed ? '▸' : '▾'}</button>`
                : '<span class="toc-leaf-dot" aria-hidden="true">·</span>'}
              <button type="button"
                      class="reader-toc-item ${it.depth > 0 ? 'reader-toc-sub' : ''} ${isSectionOnly ? 'reader-toc-heading' : ''} ${isCurrent ? 'active' : ''}"
                      data-toc-idx="${idx}"
                      title="${escapeHTML(label)}">
                ${escapeHTML(label)}
              </button>
            </div>
            ${hasChildren && !isCollapsed ? `<div class="toc-tree-children">${build(it.children, nodeKey)}</div>` : ''}
          </div>
        `;
      }
      return html;
    };
    tocListEl.innerHTML = tocRoots.length
      ? (build(tocRoots) || '<div class="mini-card-sub" style="padding:8px">No matching chapters.</div>')
      : tocListEl.innerHTML;
    bindTOCEvents();
  }

  bindTOCEvents();

  container.querySelector('#er-toc-filter')?.addEventListener('input', (e) => {
    rs.tocFilter = e.target.value;
    refreshTOCTreeInPlace();
  });
  container.querySelector('#er-toc-expand')?.addEventListener('click', () => {
    rs.collapsedTOC.clear();
    refreshTOCTreeInPlace();
  });
  container.querySelector('#er-toc-collapse')?.addEventListener('click', () => {
    const collectKeys = (items, prefix = 'n') => {
      for (let i = 0; i < (items || []).length; i++) {
        const k = `${prefix}-${i}`;
        if (items[i].children && items[i].children.length) {
          rs.collapsedTOC.add(k);
          collectKeys(items[i].children, k);
        }
      }
    };
    collectKeys(tocRoots);
    refreshTOCTreeInPlace();
  });

  // Landmarks click handlers (Cover, TOC, Start Reading / Bodymatter, etc.)
  container.querySelectorAll('[data-lm-idx]').forEach((b) => {
    b.addEventListener('click', () => {
      const lm = landmarks[Number(b.dataset.lmIdx)];
      if (!lm) return;
      if (lm.chapterIndex >= 0) {
        jumpToChapterAndFragment(lm.chapterIndex, lm.fragment || '', false);
      } else {
        hooks.toast(`Landmark "${lm.title}" target not found in EPUB`);
      }
    });
  });

  const runAccessibilityAudit = () => {
    const host = container.querySelector('#er-a11y-list');
    const doc = frame.contentDocument;
    if (!host) return;
    if (!doc || !doc.body) {
      host.innerHTML = '<div class="mini-card-sub">Chapter still loading… click Audit again in a moment.</div>';
      return;
    }
    const issues = [];
    const htmlEl = doc.documentElement;
    const lang = htmlEl.getAttribute('xml:lang') || htmlEl.getAttribute('lang') || '';
    if (!lang) issues.push({ sev: 'error', msg: 'Missing xml:lang / lang on <html> (NVDA cannot select speech language).' });
    if (!(doc.title || '').trim()) issues.push({ sev: 'warning', msg: 'Missing <title> in <head>.' });

    const imgs = Array.from(doc.querySelectorAll('img'));
    const missingAlt = imgs.filter((im) => !im.hasAttribute('alt'));
    if (missingAlt.length) issues.push({ sev: 'error', msg: `${missingAlt.length} image(s) missing alt attribute (NVDA announces raw filename).` });

    const headings = Array.from(doc.querySelectorAll('h1,h2,h3,h4,h5,h6'));
    let prevLvl = 0;
    for (const h of headings) {
      const lvl = Number(h.tagName.slice(1));
      if (prevLvl > 0 && lvl > prevLvl + 1) {
        issues.push({ sev: 'warning', msg: `Heading jump H${prevLvl} → H${lvl} ("${(h.textContent || '').trim().slice(0, 32)}").` });
      }
      prevLvl = lvl;
    }
    const emptyLinks = Array.from(doc.querySelectorAll('a[href]')).filter((a) => !(a.textContent || '').trim() && !a.getAttribute('aria-label') && !a.querySelector('img[alt]'));
    if (emptyLinks.length) issues.push({ sev: 'warning', msg: `${emptyLinks.length} hyperlink(s) have no accessible text or aria-label.` });

    const landmarks = Array.from(doc.querySelectorAll('[role], [epub\\:type], section, nav, main, aside'));
    if (!landmarks.length) issues.push({ sev: 'info', msg: 'No ARIA roles or epub:type landmarks in this chapter.' });

    // Build NVDA linear reading order preview
    const trackEl = doc.getElementById('studio-epub-track') || doc.body;
    const blocks = Array.from(trackEl.querySelectorAll('h1,h2,h3,h4,p,li,blockquote,img,figure')).slice(0, 35);
    const nvdaLines = blocks.map((el) => {
      const tag = el.tagName.toLowerCase();
      if (tag === 'img') {
        const alt = el.getAttribute('alt');
        return alt === null ? 'graphic [MISSING ALT]' : alt === '' ? '(decorative image skipped)' : `graphic: ${alt}`;
      }
      const txt = (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 95);
      if (!txt) return '';
      if (/^h[1-6]$/.test(tag)) return `heading level ${tag[1]}: ${txt}`;
      if (tag === 'blockquote') return `blockquote: ${txt}`;
      if (tag === 'li') return `bullet: ${txt}`;
      return txt;
    }).filter(Boolean);

    host.innerHTML = `
      <div style="margin-bottom:8px">
        <span class="lib-val-pill ${issues.some((i) => i.sev === 'error') ? 'err' : issues.length ? 'warn' : 'clean'}">
          ${issues.length ? `${issues.length} A11y Note(s)` : '✓ NVDA Ready'}
        </span>
        <span class="mini-card-sub" style="margin-left:6px">lang: <code>${escapeHTML(lang || 'missing')}</code> · ${headings.length} headings · ${imgs.length} imgs</span>
      </div>
      ${issues.map((it) => `<div class="lib-val-item ${it.sev}" style="margin-bottom:4px">${it.sev === 'error' ? '✕' : it.sev === 'warning' ? '⚠' : 'ℹ'} ${escapeHTML(it.msg)}</div>`).join('')}
      <div class="reader-toc-head" style="margin:8px 0 4px">NVDA Reading Order Preview</div>
      <div style="font-family:var(--editor-font-family);font-size:11px;line-height:1.5;color:var(--fg-muted);display:flex;flex-direction:column;gap:3px">
        ${nvdaLines.map((l) => `<div style="border-left:2px solid var(--border-strong);padding-left:6px">${escapeHTML(l)}</div>`).join('') || '<div>(Empty chapter)</div>'}
      </div>
    `;
  };

  container.querySelector('#er-dtab-a11y')?.addEventListener('click', () => {
    rs.drawerTab = 'a11y';
    renderEPUBReaderTab(container, tab, hooks);
  });
  container.querySelector('#er-run-a11y')?.addEventListener('click', runAccessibilityAudit);
  if (rs.drawerTab === 'a11y') {
    setTimeout(runAccessibilityAudit, 250);
  }

  tab._onKey = (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT')) return;
    if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); e.stopPropagation(); goPage(1); }
    else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); e.stopPropagation(); goPage(-1); }
    else if (e.key === 'Escape' && rs.fullscreen) {
      rs.fullscreen = false;
      renderEPUBReaderTab(container, tab, hooks);
    }
  };
}

// =============================================================================
// 2. NATIVE PDFIUM READER + PRO PDF STUDIO (zero PDF.js — see pdf-studio.js)
// =============================================================================
export { renderNativePDFStudioTab as renderPDFReaderTab } from './pdf-studio.js';

// =============================================================================
// 3. GO RE2 REGEX LAB & ORIGINAL E-BOOK PRODUCTION REFERENCE TAB
// =============================================================================
const EBOOK_REGEX_RECIPES = [
  {
    name: 'Indent <p> tags with two tabs (Motley Press)',
    pattern: '^<p>',
    replace: '\\t\\t<p>',
    flags: { caseSensitive: true, multiline: true, dotAll: false, wholeWord: false },
    sample: '<h1 class="heading">Chapter 1</h1>\n<p>First paragraph line.</p>\n<p>Second paragraph line.</p>',
  },
  {
    name: 'Modernize <b>…</b> to <strong>…</strong>',
    pattern: '<b>(.*?)</b>',
    replace: '<strong>$1</strong>',
    flags: { caseSensitive: false, multiline: true, dotAll: true, wholeWord: false },
    sample: '<p>Keep <b>bold emphasis</b> semantic in EPUB 3.</p>',
  },
  {
    name: 'Modernize <i>…</i> to <em>…</em>',
    pattern: '<i>(.*?)</i>',
    replace: '<em>$1</em>',
    flags: { caseSensitive: false, multiline: true, dotAll: true, wholeWord: false },
    sample: '<p>She whispered <i>au revoir</i> before leaving.</p>',
  },
  {
    name: 'Shift heading levels <h1> → <h2>',
    pattern: '<(/?)h1(\\b[^>]*)>',
    replace: '<${1}h2${2}>',
    flags: { caseSensitive: false, multiline: true, dotAll: false, wholeWord: false },
    sample: '<h1 class="heading">Section Title</h1>',
  },
  {
    name: 'Remove empty <p></p> paragraphs',
    pattern: '^\\s*<p[^>]*>\\s*(?:&nbsp;)?\\s*</p>\\s*\\n?',
    replace: '',
    flags: { caseSensitive: false, multiline: true, dotAll: false, wholeWord: false },
    sample: '<p>Line one.</p>\n<p>&nbsp;</p>\n<p>Line two.</p>',
  },
  {
    name: 'Collapse double spaces in prose',
    pattern: '([^\\s]) {2,}([^\\s])',
    replace: '$1 $2',
    flags: { caseSensitive: true, multiline: true, dotAll: false, wholeWord: false },
    sample: '<p>Sentence one.  Sentence two.   Sentence three.</p>',
  },
];

export function renderRegexLabTab(container, tab, hooks) {
  if (!tab.regexState) {
    tab.regexState = {
      pattern: '<b>(.*?)</b>',
      replace: '<strong>$1</strong>',
      sample: '<p>Use <b>Go RE2</b> capture groups like <i>this</i> to speed up e-book production.</p>\n<p>Press Run or type live to test patterns safely.</p>',
      caseSensitive: false,
      multiline: true,
      dotAll: false,
      wholeWord: false,
    };
  }
  const rs = tab.regexState;

  container.className = 'special-tab-view regex-lab-view';
  container.innerHTML = `
    <div class="regex-lab-inner">
      <div class="regex-lab-header">
        <div>
          <h2>Go RE2 Regex Workbench &amp; E-Book Reference</h2>
          <p class="mini-card-sub">Powered directly by Go's linear-time <code>regexp</code> (RE2) engine — safe against catastrophic backtracking, with capture registers (<code>$1</code>, <code>\${name}</code>) and escape sequences (<code>\\t</code>, <code>\\n</code>).</p>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          <button class="btn" id="rl-load-active">Load Active Editor</button>
          <button class="btn btn-primary" id="rl-apply-active">Apply to Active Editor</button>
          <button class="btn" id="rl-apply-all-open" title="Apply this Go RE2 replacement to all open matching text tabs (produces confirmation warning)">Apply to All Open Tabs…</button>
          <button class="btn" id="rl-save-catalog" title="Save current expression to SQLite Regex Catalogue">+ Save to Catalogue</button>
        </div>
      </div>

      <div class="regex-controls-grid">
        <div class="field">
          <label>Pattern (Go RE2 Syntax)</label>
          <input type="text" id="rl-pattern" value="${escapeHTML(rs.pattern)}" placeholder="e.g. ^<p> or <b>(.*?)</b>" style="font-family:var(--editor-font-family)"/>
        </div>
        <div class="field">
          <label>Replacement ($1, \${1}, \\t, \\n)</label>
          <input type="text" id="rl-replace" value="${escapeHTML(rs.replace)}" placeholder="e.g. <strong>$1</strong>" style="font-family:var(--editor-font-family)"/>
        </div>
      </div>

      <div class="regex-flags-row">
        <label class="check-row"><input type="checkbox" id="rl-case" ${rs.caseSensitive ? 'checked' : ''}/> Case-sensitive</label>
        <label class="check-row"><input type="checkbox" id="rl-multi" ${rs.multiline ? 'checked' : ''}/> Multiline <code>(?m)</code> (^/$ match line edges)</label>
        <label class="check-row"><input type="checkbox" id="rl-dotall" ${rs.dotAll ? 'checked' : ''}/> Dot matches newline <code>(?s)</code></label>
        <label class="check-row"><input type="checkbox" id="rl-word" ${rs.wholeWord ? 'checked' : ''}/> Whole word <code>\\b</code></label>
        <span class="badge" id="rl-status" style="margin-left:auto">Ready</span>
      </div>

      <div class="regex-io-grid">
        <div class="field">
          <label>Test Input</label>
          <textarea id="rl-input" rows="6" style="font-family:var(--editor-font-family)">${escapeHTML(rs.sample)}</textarea>
        </div>
        <div class="field">
          <label>Replacement Preview (Go RE2 Output)</label>
          <textarea id="rl-output" rows="6" readonly style="font-family:var(--editor-font-family)"></textarea>
        </div>
      </div>

      <div class="mini-card" id="rl-matches-box">
        <div class="mini-card-head"><span>Matches &amp; Capture Groups</span></div>
        <div class="mini-card-sub" id="rl-matches-list">Waiting for evaluation…</div>
      </div>

      <div class="regex-ref-grid">
        <div class="mini-card">
          <div class="mini-card-head">
            <span>Saved Regex Catalogue (SQLite)</span>
            <span class="mini-card-sub" id="rl-cat-count">loading…</span>
          </div>
          <div class="recipe-list" id="rl-cat-list"></div>
          <div class="mini-card-head" style="margin-top:12px"><span>Built-In E-Book Recipes (Click to Load)</span></div>
          <div class="recipe-list">
            ${EBOOK_REGEX_RECIPES.map((r, i) => `
              <button type="button" class="recipe-btn" data-recipe="${i}">
                <strong>${escapeHTML(r.name)}</strong>
                <code>${escapeHTML(r.pattern)}  →  ${escapeHTML(r.replace || '(delete)')}</code>
              </button>
            `).join('')}
          </div>
        </div>

        <div class="mini-card">
          <div class="mini-card-head"><span>Go RE2 Syntax Quick Guide</span></div>
          <table class="ref-table">
            <tr><td><code>^</code> / <code>$</code></td><td>Start / end of line (with <code>(?m)</code>) or text</td></tr>
            <tr><td><code>\\b</code> / <code>\\B</code></td><td>Word boundary / non-word boundary</td></tr>
            <tr><td><code>.</code></td><td>Any character (incl. newline with <code>(?s)</code>)</td></tr>
            <tr><td><code>\\d</code> <code>\\w</code> <code>\\s</code></td><td>Digit, word char, whitespace (uppercase negates)</td></tr>
            <tr><td><code>[abc]</code> <code>[^a-z]</code></td><td>Character class / negated class</td></tr>
            <tr><td><code>*</code> <code>+</code> <code>?</code></td><td>0+, 1+, or 0–1 times (add <code>?</code> for non-greedy)</td></tr>
            <tr><td><code>{n,m}</code></td><td>Between <em>n</em> and <em>m</em> repetitions</td></tr>
            <tr><td><code>(…)</code> / <code>(?:…)</code></td><td>Capturing register (<code>$1</code>) / non-capturing group</td></tr>
            <tr><td><code>(?P&lt;name&gt;…)</code></td><td>Named capture group (replace with <code>\${name}</code>)</td></tr>
            <tr><td><code>(?i)</code> <code>(?m)</code> <code>(?s)</code></td><td>Inline flags: ignore-case, multiline, dotall</td></tr>
            <tr><td><code>\\</code> Escape</td><td>Escape reserved metacharacters: <code>. + * ? ^ $ ( ) [ ] { } | \\</code></td></tr>
          </table>
        </div>
      </div>
    </div>
  `;

  async function runEval() {
    rs.pattern = container.querySelector('#rl-pattern').value;
    rs.replace = container.querySelector('#rl-replace').value;
    rs.sample = container.querySelector('#rl-input').value;
    rs.caseSensitive = container.querySelector('#rl-case').checked;
    rs.multiline = container.querySelector('#rl-multi').checked;
    rs.dotAll = container.querySelector('#rl-dotall').checked;
    rs.wholeWord = container.querySelector('#rl-word').checked;

    const status = container.querySelector('#rl-status');
    const outEl = container.querySelector('#rl-output');
    const listEl = container.querySelector('#rl-matches-list');

    if (!rs.pattern) {
      status.textContent = 'Enter pattern';
      outEl.value = rs.sample;
      listEl.textContent = 'Enter a Go RE2 pattern above.';
      return;
    }

    try {
      const res = await api.regexEvaluate(rs.sample, rs.pattern, rs.replace, rs.caseSensitive, rs.multiline, rs.dotAll, rs.wholeWord, false);
      if (!res.valid) {
        status.textContent = 'Syntax Error';
        status.style.color = 'var(--error)';
        listEl.innerHTML = `<span style="color:var(--error)">${escapeHTML(res.error)}</span>`;
        return;
      }
      status.style.color = '';
      status.textContent = `${res.matchCount} match${res.matchCount === 1 ? '' : 'es'}`;
      outEl.value = res.replaced;

      if (!res.matches || !res.matches.length) {
        listEl.textContent = 'No matches in test input.';
      } else {
        listEl.innerHTML = res.matches.slice(0, 25).map((m, idx) => {
          const grp = m.groups && m.groups.length
            ? ` · groups: ${m.groups.map((g, gi) => `$${gi + 1}=${JSON.stringify(g)}`).join(', ')}`
            : '';
          return `<div style="font-family:monospace;padding:2px 0">#${idx + 1} [Ln ${m.line}:${m.column}] <strong>${escapeHTML(m.text)}</strong>${escapeHTML(grp)}</div>`;
        }).join('');
      }
    } catch (err) {
      status.textContent = 'Error';
      listEl.textContent = String(err);
    }
  }

  ['#rl-pattern', '#rl-replace', '#rl-input'].forEach((sel) => {
    container.querySelector(sel).addEventListener('input', runEval);
  });
  ['#rl-case', '#rl-multi', '#rl-dotall', '#rl-word'].forEach((sel) => {
    container.querySelector(sel).addEventListener('change', runEval);
  });

  container.querySelectorAll('[data-recipe]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const r = EBOOK_REGEX_RECIPES[Number(btn.dataset.recipe)];
      if (!r) return;
      container.querySelector('#rl-pattern').value = r.pattern;
      container.querySelector('#rl-replace').value = r.replace;
      container.querySelector('#rl-input').value = r.sample;
      container.querySelector('#rl-case').checked = r.flags.caseSensitive;
      container.querySelector('#rl-multi').checked = r.flags.multiline;
      container.querySelector('#rl-dotall').checked = r.flags.dotAll;
      container.querySelector('#rl-word').checked = r.flags.wholeWord;
      runEval();
    });
  });

  container.querySelector('#rl-load-active').addEventListener('click', () => {
    const text = hooks.getLastCodeTabContent();
    if (text == null) {
      hooks.toast('Open a text/XHTML file tab first');
      return;
    }
    container.querySelector('#rl-input').value = text;
    runEval();
    hooks.toast('Loaded active editor content into Regex Lab');
  });

  container.querySelector('#rl-apply-active').addEventListener('click', async () => {
    const out = container.querySelector('#rl-output').value;
    if (hooks.applyToLastCodeTab(out)) {
      hooks.toast('Applied Go RE2 replacement to active editor tab (press Ctrl+S to save)');
    } else {
      hooks.toast('No text editor tab available to update');
    }
  });

  container.querySelector('#rl-apply-all-open')?.addEventListener('click', async () => {
    if (!hooks.applyRegexToAllOpenTabs) return;
    const pat = container.querySelector('#rl-pattern').value;
    const repl = container.querySelector('#rl-replace').value;
    if (!pat) { hooks.toast('Enter a regex pattern first'); return; }
    const ok = window.confirm(`WARNING: Apply Go RE2 replacement\n\n  Pattern: ${pat}\n  Replace: ${repl || '(delete)'}\n\nto ALL open text editor tabs matching this pattern?`);
    if (!ok) return;
    await hooks.applyRegexToAllOpenTabs({
      pattern: pat,
      replacement: repl,
      caseSensitive: container.querySelector('#rl-case').checked,
      multiline: container.querySelector('#rl-multi').checked,
      dotAll: container.querySelector('#rl-dotall').checked,
      wholeWord: container.querySelector('#rl-word').checked,
    });
  });

  async function loadSavedCatalogue() {
    const listEl = container.querySelector('#rl-cat-list');
    const cntEl = container.querySelector('#rl-cat-count');
    if (!listEl) return;
    try {
      const items = (await api.listRegexCatalog()) || [];
      if (cntEl) cntEl.textContent = `${items.length} saved`;
      if (!items.length) {
        listEl.innerHTML = '<div class="mini-card-sub">No saved patterns yet.</div>';
        return;
      }
      listEl.innerHTML = items.map((it) => `
        <div class="recipe-btn" style="display:flex;align-items:center;justify-content:space-between;gap:6px" data-cat-id="${it.id}">
          <div style="flex:1;min-width:0;cursor:pointer" data-cat-load="${it.id}">
            <strong>${escapeHTML(it.name)}</strong> <span class="mini-card-sub">[${escapeHTML(it.category)}]</span>
            <code style="display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escapeHTML(it.pattern)} → ${escapeHTML(it.replacement || '(delete)')}</code>
          </div>
          <button type="button" class="icon-mini" data-cat-del="${it.id}" title="Delete from catalogue">×</button>
        </div>
      `).join('');
      listEl.querySelectorAll('[data-cat-load]').forEach((el) => {
        el.addEventListener('click', () => {
          const it = items.find((x) => x.id === Number(el.dataset.catLoad));
          if (!it) return;
          container.querySelector('#rl-pattern').value = it.pattern;
          container.querySelector('#rl-replace').value = it.replacement || '';
          try {
            const fl = JSON.parse(it.flagsJson || '{}');
            if (typeof fl.caseSensitive === 'boolean') container.querySelector('#rl-case').checked = fl.caseSensitive;
            if (typeof fl.multiline === 'boolean') container.querySelector('#rl-multi').checked = fl.multiline;
            if (typeof fl.dotAll === 'boolean') container.querySelector('#rl-dotall').checked = fl.dotAll;
            if (typeof fl.wholeWord === 'boolean') container.querySelector('#rl-word').checked = fl.wholeWord;
          } catch (_) {}
          runEval();
          hooks.toast(`Loaded "${it.name}"`);
        });
      });
      listEl.querySelectorAll('[data-cat-del]').forEach((btn) => {
        btn.addEventListener('click', async (e) => {
          e.stopPropagation();
          await api.deleteRegexCatalogItem(Number(btn.dataset.catDel));
          loadSavedCatalogue();
        });
      });
    } catch (_) {
      if (cntEl) cntEl.textContent = '';
    }
  }

  container.querySelector('#rl-save-catalog')?.addEventListener('click', async () => {
    const pat = container.querySelector('#rl-pattern').value;
    if (!pat) { hooks.toast('Enter a pattern before saving'); return; }
    const name = window.prompt('Name for this saved Regex Catalogue entry:', pat.slice(0, 36));
    if (!name || !name.trim()) return;
    const category = window.prompt('Category (Typography, XHTML Cleanup, Motley Style, Custom):', 'Custom') || 'Custom';
    const flagsJson = JSON.stringify({
      caseSensitive: container.querySelector('#rl-case').checked,
      multiline: container.querySelector('#rl-multi').checked,
      dotAll: container.querySelector('#rl-dotall').checked,
      wholeWord: container.querySelector('#rl-word').checked,
    });
    await api.saveRegexCatalogItem({
      name: name.trim(),
      category: category.trim(),
      pattern: pat,
      replacement: container.querySelector('#rl-replace').value,
      flagsJson,
      notes: '',
    });
    hooks.toast(`Saved "${name.trim()}" to Regex Catalogue`);
    loadSavedCatalogue();
  });

  loadSavedCatalogue();
  runEval();
}

// =============================================================================
// 4. DEDICATED MINIMAL MARKDOWN READER TAB (Clean, Airy Sans-Serif by Default)
// =============================================================================
export function renderMarkdownReaderTab(container, tab, hooks) {
  if (!tab.mdReaderState) {
    tab.mdReaderState = {
      font: 'sans',     // Clean minimal sans-serif by default
      paper: 'light',   // light | dark
      fontSize: 16,
      zoom: 100,
      fullscreen: false,
    };
  }
  const ms = tab.mdReaderState;
  const content = hooks.getMarkdownSource ? hooks.getMarkdownSource(tab.sourcePath) : (tab.mdContent || '');

  container.className = `special-tab-view reader-shell ${ms.fullscreen ? 'reader-fullscreen' : ''}`;
  container.innerHTML = `
    <div class="reader-toolbar" style="height:34px;border-bottom-color:var(--border)">
      <div class="reader-tb-group">
        <span class="reader-book-title" style="font-weight:500" title="${escapeHTML(tab.sourcePath || tab.name)}">${escapeHTML(tab.name.replace(' (Reader)', ''))}</span>
      </div>
      <div class="reader-tb-group">
        <button class="small-btn" id="mr-find-toggle" title="Find in Markdown Reader (Ctrl+F / Cmd+F)">🔍 Find</button>
        <div class="seg-group" title="Markdown Font Size (click value to type exact size)">
          <button class="seg-btn" id="mr-font-dec" title="Decrease Font Size">A−</button>
          <button class="seg-btn" id="mr-font-size" title="Font Size">${ms.fontSize}px</button>
          <button class="seg-btn" id="mr-font-inc" title="Increase Font Size">A+</button>
        </div>
        <div class="seg-group" title="Markdown Zoom (click value to type exact % · Ctrl+0 / Cmd+0 resets)">
          <button class="seg-btn" id="mr-zoom-out" title="Zoom Out">−</button>
          <button class="seg-btn" id="mr-zoom-val" title="Zoom">${ms.zoom || 100}%</button>
          <button class="seg-btn" id="mr-zoom-in" title="Zoom In">+</button>
          <button class="seg-btn" id="mr-zoom-reset100" title="Reset Zoom to 100% (Ctrl+0 / Cmd+0)">↺</button>
        </div>
        <button class="small-btn" id="mr-font-toggle" title="Toggle Sans-Serif / Serif">${ms.font === 'sans' ? 'Sans' : 'Serif'}</button>
        <button class="small-btn" id="mr-theme-toggle" title="Toggle Light / Dark">${ms.paper === 'dark' ? 'Dark' : 'Light'}</button>
        <button class="small-btn ${isDictionaryOverlayEnabled() ? 'active-btn' : ''}" id="mr-dict-toggle" title="Toggle Optional Dictionary Lookup Overlay">📖 Dict</button>
        <button class="small-btn ${isFootnoteOverlayEnabled() ? 'active-btn' : ''}" id="mr-fn-toggle" title="Toggle Optional Google Play Books / Kindle Footnote Popups">¶ Fn</button>
        ${tab.sourcePath ? '<button class="small-btn" id="mr-edit" title="Edit Markdown Source">Edit</button>' : ''}
        ${tab.sourcePath ? '<button class="small-btn" id="mr-to-xhtml" title="Convert Markdown to EPUB 3 XHTML Chapter">→ XHTML</button>' : ''}
        <button class="small-btn ${ms.fullscreen ? 'active-btn' : ''}" id="mr-fs" title="Toggle Full-Screen (Esc to exit)">${ms.fullscreen ? '✕' : '⛶'}</button>
      </div>
    </div>
    <div class="reader-body">
      <iframe id="mr-frame" class="epub-reader-frame" sandbox="allow-same-origin" title="Markdown Reader"></iframe>
    </div>
  `;

  const frame = container.querySelector('#mr-frame');
  const mrBody = container.querySelector('.reader-body');
  const mrFind = attachPreviewFindController({
    hostEl: mrBody,
    getDoc: () => frame.contentDocument,
    toggleBtn: container.querySelector('#mr-find-toggle'),
  });
  tab._openFind = () => mrFind?.open('');
  frame.onload = () => {
    const doc = frame.contentDocument;
    if (!doc) return;
    mrFind?.bindDocHotkey(doc);
    bindSelectionOverlay(doc, frame, {
      fileHref: tab.sourcePath || tab.name,
      dictionaryOnly: true,
      toast: hooks.toast,
    });
    doc.addEventListener('click', (e) => {
      const a = e.target?.closest ? e.target.closest('a[href]') : null;
      if (!a) return;
      const href = (a.getAttribute('href') || '').trim();
      if (!href) return;
      e.preventDefault();
      if (/^(https?:|mailto:)/i.test(href)) {
        api.openExternalURL(href).catch(() => {});
      } else if (href.startsWith('#')) {
        const frag = href.slice(1);
        if (isFootnoteOverlayEnabled() && isFootnoteRefAnchor(a, frag)) {
          const refContent = extractFootnoteContent(doc, frag);
          if (refContent && refContent.text) {
            const fr = frame.getBoundingClientRect();
            showFootnotePopup({
              label: a.textContent?.trim() || frag,
              text: refContent.text,
              clientX: fr.left + e.clientX,
              clientY: fr.top + e.clientY,
              onJump: () => doc.getElementById(frag)?.scrollIntoView({ behavior: 'smooth', block: 'center' }),
            });
            return;
          }
        }
        doc.getElementById(frag)?.scrollIntoView({ behavior: 'smooth' });
      }
    }, true);
  };
  const effectiveMDSize = Math.round((ms.fontSize || 16) * ((ms.zoom || 100) / 100) * 10) / 10;
  frame.srcdoc = renderMarkdownToHTML(content, { font: ms.font, paper: ms.paper, fontSize: effectiveMDSize });

  container.querySelector('#mr-font-dec')?.addEventListener('click', () => {
    ms.fontSize = Math.max(10, Math.round((ms.fontSize || 16) - 1));
    renderMarkdownReaderTab(container, tab, hooks);
  });
  container.querySelector('#mr-font-inc')?.addEventListener('click', () => {
    ms.fontSize = Math.min(48, Math.round((ms.fontSize || 16) + 1));
    renderMarkdownReaderTab(container, tab, hooks);
  });
  bindInlineNumericBadge(container.querySelector('#mr-font-size'), {
    getValue: () => ms.fontSize || 16,
    min: 9,
    max: 48,
    step: 1,
    suffix: 'px',
    defaultValue: 16,
    onApply: (val) => {
      ms.fontSize = val;
      renderMarkdownReaderTab(container, tab, hooks);
    },
  });
  container.querySelector('#mr-zoom-out')?.addEventListener('click', () => {
    ms.zoom = Math.max(50, (ms.zoom || 100) - 10);
    renderMarkdownReaderTab(container, tab, hooks);
  });
  container.querySelector('#mr-zoom-in')?.addEventListener('click', () => {
    ms.zoom = Math.min(250, (ms.zoom || 100) + 10);
    renderMarkdownReaderTab(container, tab, hooks);
  });
  bindInlineNumericBadge(container.querySelector('#mr-zoom-val'), {
    getValue: () => ms.zoom || 100,
    min: 50,
    max: 250,
    step: 5,
    suffix: '%',
    defaultValue: 100,
    onApply: (val) => {
      ms.zoom = val;
      renderMarkdownReaderTab(container, tab, hooks);
    },
  });
  container.querySelector('#mr-zoom-reset100')?.addEventListener('click', () => {
    ms.zoom = 100;
    renderMarkdownReaderTab(container, tab, hooks);
  });
  tab._resetZoom = () => { ms.zoom = 100; renderMarkdownReaderTab(container, tab, hooks); };
  tab._stepZoom = (dir) => {
    ms.zoom = Math.min(250, Math.max(50, (ms.zoom || 100) + (dir > 0 ? 10 : -10)));
    renderMarkdownReaderTab(container, tab, hooks);
  };
  container.querySelector('#mr-font-toggle').addEventListener('click', () => {
    ms.font = ms.font === 'sans' ? 'serif' : 'sans';
    renderMarkdownReaderTab(container, tab, hooks);
  });
  container.querySelector('#mr-theme-toggle').addEventListener('click', () => {
    ms.paper = ms.paper === 'dark' ? 'light' : 'dark';
    renderMarkdownReaderTab(container, tab, hooks);
  });
  container.querySelector('#mr-dict-toggle')?.addEventListener('click', () => {
    const next = !isDictionaryOverlayEnabled();
    setDictionaryOverlayEnabled(next);
    container.querySelector('#mr-dict-toggle')?.classList.toggle('active-btn', next);
    hooks.toast(next ? 'Dictionary Overlay enabled' : 'Dictionary Overlay disabled');
  });
  container.querySelector('#mr-fn-toggle')?.addEventListener('click', () => {
    const next = !isFootnoteOverlayEnabled();
    setFootnoteOverlayEnabled(next);
    container.querySelector('#mr-fn-toggle')?.classList.toggle('active-btn', next);
    hooks.toast(next ? 'Footnote Overlays enabled (Play Books / Kindle style)' : 'Footnote Overlays disabled');
  });
  container.querySelector('#mr-edit')?.addEventListener('click', () => {
    if (hooks.openFile) hooks.openFile(tab.sourcePath);
  });
  container.querySelector('#mr-to-xhtml')?.addEventListener('click', () => {
    if (hooks.convertMarkdownPath) hooks.convertMarkdownPath(tab.sourcePath);
  });
  container.querySelector('#mr-fs').addEventListener('click', () => {
    ms.fullscreen = !ms.fullscreen;
    renderMarkdownReaderTab(container, tab, hooks);
  });

  const runAccessibilityAudit = () => {
    const host = container.querySelector('#er-a11y-list');
    const doc = frame.contentDocument;
    if (!host) return;
    if (!doc || !doc.body) {
      host.innerHTML = '<div class="mini-card-sub">Chapter still loading… click Audit again in a moment.</div>';
      return;
    }
    const issues = [];
    const htmlEl = doc.documentElement;
    const lang = htmlEl.getAttribute('xml:lang') || htmlEl.getAttribute('lang') || '';
    if (!lang) issues.push({ sev: 'error', msg: 'Missing xml:lang / lang on <html> (NVDA cannot select speech language).' });
    if (!(doc.title || '').trim()) issues.push({ sev: 'warning', msg: 'Missing <title> in <head>.' });

    const imgs = Array.from(doc.querySelectorAll('img'));
    const missingAlt = imgs.filter((im) => !im.hasAttribute('alt'));
    if (missingAlt.length) issues.push({ sev: 'error', msg: `${missingAlt.length} image(s) missing alt attribute (NVDA announces raw filename).` });

    const headings = Array.from(doc.querySelectorAll('h1,h2,h3,h4,h5,h6'));
    let prevLvl = 0;
    for (const h of headings) {
      const lvl = Number(h.tagName.slice(1));
      if (prevLvl > 0 && lvl > prevLvl + 1) {
        issues.push({ sev: 'warning', msg: `Heading jump H${prevLvl} → H${lvl} ("${(h.textContent || '').trim().slice(0, 32)}").` });
      }
      prevLvl = lvl;
    }
    const emptyLinks = Array.from(doc.querySelectorAll('a[href]')).filter((a) => !(a.textContent || '').trim() && !a.getAttribute('aria-label') && !a.querySelector('img[alt]'));
    if (emptyLinks.length) issues.push({ sev: 'warning', msg: `${emptyLinks.length} hyperlink(s) have no accessible text or aria-label.` });

    const landmarks = Array.from(doc.querySelectorAll('[role], [epub\\:type], section, nav, main, aside'));
    if (!landmarks.length) issues.push({ sev: 'info', msg: 'No ARIA roles or epub:type landmarks in this chapter.' });

    // Build NVDA linear reading order preview
    const trackEl = doc.getElementById('studio-epub-track') || doc.body;
    const blocks = Array.from(trackEl.querySelectorAll('h1,h2,h3,h4,p,li,blockquote,img,figure')).slice(0, 35);
    const nvdaLines = blocks.map((el) => {
      const tag = el.tagName.toLowerCase();
      if (tag === 'img') {
        const alt = el.getAttribute('alt');
        return alt === null ? 'graphic [MISSING ALT]' : alt === '' ? '(decorative image skipped)' : `graphic: ${alt}`;
      }
      const txt = (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 95);
      if (!txt) return '';
      if (/^h[1-6]$/.test(tag)) return `heading level ${tag[1]}: ${txt}`;
      if (tag === 'blockquote') return `blockquote: ${txt}`;
      if (tag === 'li') return `bullet: ${txt}`;
      return txt;
    }).filter(Boolean);

    host.innerHTML = `
      <div style="margin-bottom:8px">
        <span class="lib-val-pill ${issues.some((i) => i.sev === 'error') ? 'err' : issues.length ? 'warn' : 'clean'}">
          ${issues.length ? `${issues.length} A11y Note(s)` : '✓ NVDA Ready'}
        </span>
        <span class="mini-card-sub" style="margin-left:6px">lang: <code>${escapeHTML(lang || 'missing')}</code> · ${headings.length} headings · ${imgs.length} imgs</span>
      </div>
      ${issues.map((it) => `<div class="lib-val-item ${it.sev}" style="margin-bottom:4px">${it.sev === 'error' ? '✕' : it.sev === 'warning' ? '⚠' : 'ℹ'} ${escapeHTML(it.msg)}</div>`).join('')}
      <div class="reader-toc-head" style="margin:8px 0 4px">NVDA Reading Order Preview</div>
      <div style="font-family:var(--editor-font-family);font-size:11px;line-height:1.5;color:var(--fg-muted);display:flex;flex-direction:column;gap:3px">
        ${nvdaLines.map((l) => `<div style="border-left:2px solid var(--border-strong);padding-left:6px">${escapeHTML(l)}</div>`).join('') || '<div>(Empty chapter)</div>'}
      </div>
    `;
  };

  container.querySelector('#er-dtab-a11y')?.addEventListener('click', () => {
    rs.drawerTab = 'a11y';
    renderEPUBReaderTab(container, tab, hooks);
  });
  container.querySelector('#er-run-a11y')?.addEventListener('click', runAccessibilityAudit);
  if (rs.drawerTab === 'a11y') {
    setTimeout(runAccessibilityAudit, 250);
  }

  tab._onKey = (e) => {
    if (e.key === 'Escape' && ms.fullscreen) {
      ms.fullscreen = false;
      renderMarkdownReaderTab(container, tab, hooks);
    }
  };
}

// =============================================================================
// 5. SQLITE 3 DATABASE EXPLORER TAB (Magic-Verified Tree, Schema, Data & SQL)
// =============================================================================
export function renderSQLiteViewerTab(container, tab, hooks) {
  const info = tab.dbInfo;
  if (!info) {
    container.innerHTML = '<div class="empty-state">No SQLite database loaded.</div>';
    return;
  }
  if (!tab.dbState) {
    const firstTbl = info.tables && info.tables.length ? info.tables[0].name : '';
    tab.dbState = {
      selectedType: firstTbl ? 'table' : 'view',
      selectedName: firstTbl || (info.views?.[0]?.name || ''),
      expandedTables: new Set(firstTbl ? [firstTbl] : []),
      treeFilter: '',
      subTab: 'data', // 'data' | 'schema' | 'sql'
      offset: 0,
      limit: 100,
      sortCol: '',
      sortDir: 'asc',
      rowFilter: '',
      selectedCell: null, // { col, value }
      sqlText: firstTbl ? `SELECT * FROM "${firstTbl}" LIMIT 50;` : 'SELECT type, name, tbl_name FROM sqlite_master;',
      queryResult: null,
      sqlResult: null,
      sqlError: '',
    };
  }
  const st = tab.dbState;
  const allObjs = [
    ...(info.tables || []),
    ...(info.views || []),
    ...(info.indexes || []),
    ...(info.triggers || []),
  ];
  const selectedObj = allObjs.find((o) => o.type === st.selectedType && o.name === st.selectedName) || info.tables?.[0] || allObjs[0] || null;
  const tf = (st.treeFilter || '').trim().toLowerCase();
  const filterObjs = (arr) => !tf ? (arr || []) : (arr || []).filter((o) => o.name.toLowerCase().includes(tf));

  const sizeKB = info.sizeBytes < 1024 ? `${info.sizeBytes} B`
    : info.sizeBytes < 1024 * 1024 ? `${(info.sizeBytes / 1024).toFixed(1)} KB`
    : `${(info.sizeBytes / (1024 * 1024)).toFixed(2)} MB`;

  const renderTableTree = (items, typeLabel, icon) => {
    if (!items || !items.length) return '';
    return `
      <div class="reader-toc-head">${typeLabel} (${items.length})</div>
      <div class="sql-tree-group">
        ${items.map((obj) => {
          const isSel = selectedObj && selectedObj.type === obj.type && selectedObj.name === obj.name;
          const isExp = obj.type === 'table' && st.expandedTables.has(obj.name);
          const colsHTML = isExp && obj.columns?.length
            ? `<div class="sql-col-list">${obj.columns.map((c) => `
                <div class="sql-col-row">
                  <span class="sql-col-pk">${c.pk ? 'PK' : '·'}</span>
                  <span class="sql-col-name">${escapeHTML(c.name)}</span>
                  <span class="sql-col-type">${escapeHTML(c.type || 'ANY')}</span>
                </div>
              `).join('')}</div>`
            : '';
          return `
            <div class="sql-tree-node">
              <div class="sql-tree-row ${isSel ? 'active' : ''}" data-obj-type="${escapeHTML(obj.type)}" data-obj-name="${escapeHTML(obj.name)}">
                ${obj.type === 'table' ? `<button type="button" class="sql-caret" data-toggle-tbl="${escapeHTML(obj.name)}">${isExp ? '▾' : '▸'}</button>` : `<span class="sql-caret">${icon}</span>`}
                <span class="sql-node-name" title="${escapeHTML(obj.name)}">${escapeHTML(obj.name)}</span>
                ${obj.type === 'table' ? `<span class="tree-meta">${obj.rowCount}</span>` : ''}
              </div>
              ${colsHTML}
            </div>
          `;
        }).join('')}
      </div>
    `;
  };

  container.className = 'special-tab-view reader-shell';
  container.innerHTML = `
    <div class="reader-toolbar">
      <div class="reader-tb-group">
        <span class="tab-badge">SQLite ${escapeHTML(info.sqliteVersion || '3')}</span>
        <span class="reader-book-title" title="${escapeHTML(info.filePath)}">${escapeHTML(info.fileName)}</span>
        <span class="reader-book-sub">${sizeKB} · ${info.tables.length} tables · ${info.views.length} views · ${info.indexes.length} indexes · ${escapeHTML(info.journalMode || 'ro')} (Read-Only)</span>
      </div>
      <div class="reader-tb-group">
        <div class="seg-group">
          <button class="seg-btn ${st.subTab === 'data' ? 'active' : ''}" data-sql-tab="data">Data</button>
          <button class="seg-btn ${st.subTab === 'schema' ? 'active' : ''}" data-sql-tab="schema">Schema</button>
          <button class="seg-btn ${st.subTab === 'sql' ? 'active' : ''}" data-sql-tab="sql">SQL Query</button>
        </div>
        <button class="small-btn" id="sq-refresh" title="Reload Schema from Disk">↻ Refresh</button>
      </div>
    </div>

    <div class="reader-body">
      <aside class="reader-toc" style="width:270px">
        <div style="padding:6px;border-bottom:1px solid var(--border)">
          <input type="text" id="sq-tree-filter" value="${escapeHTML(st.treeFilter || '')}" placeholder="Filter schema tree…" style="width:100%;background:var(--bg-input);color:var(--fg-strong);border:1px solid var(--border-strong);border-radius:3px;padding:3px 6px;font-size:11.5px"/>
        </div>
        <div style="flex:1;overflow-y:auto">
          ${renderTableTree(filterObjs(info.tables), 'Tables', '⊞')}
          ${renderTableTree(filterObjs(info.views), 'Views', '◎')}
          ${renderTableTree(filterObjs(info.indexes), 'Indexes', '⚡')}
          ${renderTableTree(filterObjs(info.triggers), 'Triggers', '⚙')}
        </div>
      </aside>

      <div class="sql-main-pane" id="sq-main"></div>
    </div>
  `;

  const mainEl = container.querySelector('#sq-main');

  function exportGrid(qr, format, baseName) {
    if (!qr || !qr.columns || !qr.columns.length) return;
    let text = '';
    let mime = 'text/plain';
    if (format === 'json') {
      const objs = (qr.rows || []).map((r) => {
        const o = {};
        qr.columns.forEach((c, i) => { o[c] = r[i]; });
        return o;
      });
      text = JSON.stringify(objs, null, 2);
      mime = 'application/json';
    } else {
      const csvCell = (v) => {
        if (v === null || v === undefined) return '';
        const s = String(v);
        return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
      };
      text = [qr.columns.map(csvCell).join(','), ...(qr.rows || []).map((r) => r.map(csvCell).join(','))].join('\n');
      mime = 'text/csv';
    }
    const blob = new Blob([text], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${baseName || 'export'}.${format}`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    hooks.toast(`Exported ${baseName}.${format}`);
  }

  function renderResultGrid(qr, sortable = false) {
    if (!qr || !qr.columns || !qr.columns.length) {
      return '<div class="mini-card-sub" style="padding:12px">No rows returned.</div>';
    }
    const header = qr.columns.map((c) => {
      const arrow = sortable && st.sortCol === c ? (st.sortDir === 'desc' ? ' ▼' : ' ▲') : '';
      return `<th ${sortable ? `data-sort-col="${escapeHTML(c)}" style="cursor:pointer"` : ''}>${escapeHTML(c)}${arrow}</th>`;
    }).join('');
    const rows = (qr.rows || []).map((r, rIdx) => `
      <tr>${r.map((val, cIdx) => {
        if (val === null || val === undefined) return `<td data-cell-r="${rIdx}" data-cell-c="${cIdx}"><span class="sql-null">NULL</span></td>`;
        const str = String(val);
        const clipped = str.length > 180 ? str.slice(0, 180) + '…' : str;
        return `<td data-cell-r="${rIdx}" data-cell-c="${cIdx}" title="${escapeHTML(str)}">${escapeHTML(clipped)}</td>`;
      }).join('')}</tr>
    `).join('');
    const cellInspector = st.selectedCell
      ? `<div class="sql-cell-inspector">
           <strong>${escapeHTML(st.selectedCell.col)}:</strong>
           <span>${escapeHTML(st.selectedCell.value === null ? 'NULL' : String(st.selectedCell.value))}</span>
           <button type="button" class="icon-mini" id="sq-close-cell" style="margin-left:auto">×</button>
         </div>`
      : '';
    return `
      <div class="sql-grid-wrap">
        <table class="sql-grid">
          <thead><tr>${header}</tr></thead>
          <tbody>${rows || `<tr><td colspan="${qr.columns.length}" style="text-align:center;color:var(--fg-muted)">0 rows</td></tr>`}</tbody>
        </table>
      </div>
      ${cellInspector}
    `;
  }

  async function renderMainPane() {
    if (st.subTab === 'schema') {
      if (!selectedObj) {
        mainEl.innerHTML = '<div class="mini-card-sub" style="padding:16px">Select a table, view, index, or trigger from the tree.</div>';
        return;
      }
      const colsTable = selectedObj.columns?.length
        ? `
          <div class="mini-card" style="margin-bottom:12px">
            <div class="mini-card-head"><span>Columns (${selectedObj.columns.length})</span></div>
            <table class="ref-table">
              <tr><td><strong>#</strong></td><td><strong>Name</strong></td><td><strong>Type</strong></td><td><strong>Not Null</strong></td><td><strong>Default</strong></td><td><strong>PK</strong></td></tr>
              ${selectedObj.columns.map((c) => `
                <tr>
                  <td>${c.cid}</td>
                  <td><code>${escapeHTML(c.name)}</code></td>
                  <td>${escapeHTML(c.type || 'ANY')}</td>
                  <td>${c.notNull ? 'YES' : 'no'}</td>
                  <td><code>${escapeHTML(c.defaultValue || '')}</code></td>
                  <td>${c.pk ? '🔑 ' + c.pk : ''}</td>
                </tr>
              `).join('')}
            </table>
          </div>
        `
        : '';

      mainEl.innerHTML = `
        <div class="sql-schema-pad">
          <div style="display:flex;align-items:center;gap:8px;margin-bottom:10px">
            <span class="tab-badge">${escapeHTML(selectedObj.type)}</span>
            <strong style="font-size:15px;color:var(--fg-strong)">${escapeHTML(selectedObj.name)}</strong>
            ${selectedObj.type === 'table' ? `<span class="mini-card-sub">${selectedObj.rowCount.toLocaleString()} rows</span>` : ''}
          </div>
          ${colsTable}
          <div class="mini-card">
            <div class="mini-card-head"><span>CREATE Statement (sqlite_master)</span></div>
            <pre class="sql-ddl">${escapeHTML(selectedObj.sql || '(No DDL stored in sqlite_master)')}</pre>
          </div>
        </div>
      `;
      return;
    }

    if (st.subTab === 'sql') {
      mainEl.innerHTML = `
        <div class="sql-query-pane">
          <div class="sql-query-top">
            <textarea id="sq-editor" rows="4" spellcheck="false" style="font-family:var(--editor-font-family)">${escapeHTML(st.sqlText)}</textarea>
            <div style="display:flex;align-items:center;gap:8px;margin-top:6px">
              <button type="button" class="btn btn-primary" id="sq-run">▶ Run Read-Only SQL (Ctrl+Enter)</button>
              <span class="mini-card-sub" id="sq-timing">${st.sqlResult ? `${st.sqlResult.rows.length} rows in ${st.sqlResult.durationMs}ms` : 'query_only=ON enforced by SQLite'}</span>
            </div>
            ${st.sqlError ? `<div style="color:var(--error);margin-top:6px;font-size:12px">${escapeHTML(st.sqlError)}</div>` : ''}
          </div>
          <div style="flex:1;min-height:0;display:flex;flex-direction:column">
            ${renderResultGrid(st.sqlResult)}
          </div>
        </div>
      `;
      const runSQL = async () => {
        st.sqlText = mainEl.querySelector('#sq-editor').value;
        st.sqlError = '';
        try {
          st.sqlResult = await api.runSQLiteQuery(info.filePath, st.sqlText);
        } catch (err) {
          st.sqlError = String(err);
          st.sqlResult = null;
        }
        renderMainPane();
      };
      mainEl.querySelector('#sq-run').addEventListener('click', runSQL);
      mainEl.querySelector('#sq-editor').addEventListener('keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
          e.preventDefault();
          runSQL();
        }
      });
      return;
    }

    // Default: Data tab (SQLite Viewer PRO-inspired filter, click-to-sort, CSV/JSON export, cell inspector)
    if (!selectedObj || (selectedObj.type !== 'table' && selectedObj.type !== 'view')) {
      st.subTab = 'schema';
      renderMainPane();
      return;
    }
    mainEl.innerHTML = '<div class="mini-card-sub" style="padding:14px">Loading rows…</div>';
    try {
      const qr = await api.querySQLiteTable(info.filePath, selectedObj.name, st.limit, st.offset, st.sortCol, st.sortDir, st.rowFilter);
      st.queryResult = qr;
      const startRow = qr.totalRows === 0 ? 0 : st.offset + 1;
      const endRow = Math.min(qr.totalRows, st.offset + qr.rows.length);
      mainEl.innerHTML = `
        <div class="sql-data-bar">
          <strong>${escapeHTML(selectedObj.name)}</strong>
          <input type="text" id="sq-row-filter" value="${escapeHTML(st.rowFilter || '')}" placeholder="Filter rows (Enter)…" style="width:190px;background:var(--bg-input);color:var(--fg-strong);border:1px solid var(--border-strong);border-radius:3px;padding:2px 7px;font-size:11.5px"/>
          <span class="mini-card-sub">${startRow}–${endRow} of ${qr.totalRows.toLocaleString()} (${qr.durationMs}ms)</span>
          <div style="margin-left:auto;display:flex;gap:4px">
            <button type="button" class="small-btn" id="sq-exp-csv" title="Export visible rows to CSV">CSV</button>
            <button type="button" class="small-btn" id="sq-exp-json" title="Export visible rows to JSON">JSON</button>
            <button type="button" class="small-btn" id="sq-prev" ${st.offset <= 0 ? 'disabled' : ''}>◀ Prev</button>
            <button type="button" class="small-btn" id="sq-next" ${st.offset + st.limit >= qr.totalRows ? 'disabled' : ''}>Next ▶</button>
          </div>
        </div>
        ${renderResultGrid(qr, true)}
      `;
      mainEl.querySelector('#sq-row-filter')?.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          st.rowFilter = e.target.value;
          st.offset = 0;
          renderMainPane();
        }
      });
      mainEl.querySelector('#sq-exp-csv')?.addEventListener('click', () => exportGrid(qr, 'csv', selectedObj.name));
      mainEl.querySelector('#sq-exp-json')?.addEventListener('click', () => exportGrid(qr, 'json', selectedObj.name));
      mainEl.querySelectorAll('[data-sort-col]').forEach((th) => {
        th.addEventListener('click', () => {
          const col = th.dataset.sortCol;
          if (st.sortCol === col) st.sortDir = st.sortDir === 'asc' ? 'desc' : 'asc';
          else { st.sortCol = col; st.sortDir = 'asc'; }
          st.offset = 0;
          renderMainPane();
        });
      });
      mainEl.querySelectorAll('[data-cell-r]').forEach((td) => {
        td.addEventListener('click', () => {
          const r = Number(td.dataset.cellR);
          const c = Number(td.dataset.cellC);
          st.selectedCell = { col: qr.columns[c], value: qr.rows[r][c] };
          renderMainPane();
        });
      });
      mainEl.querySelector('#sq-close-cell')?.addEventListener('click', () => {
        st.selectedCell = null;
        renderMainPane();
      });
      mainEl.querySelector('#sq-prev')?.addEventListener('click', () => {
        st.offset = Math.max(0, st.offset - st.limit);
        renderMainPane();
      });
      mainEl.querySelector('#sq-next')?.addEventListener('click', () => {
        st.offset += st.limit;
        renderMainPane();
      });
    } catch (err) {
      mainEl.innerHTML = `<div style="padding:14px;color:var(--error)">Error reading table: ${escapeHTML(String(err))}</div>`;
    }
  }

  container.querySelectorAll('[data-sql-tab]').forEach((b) => {
    b.addEventListener('click', () => {
      st.subTab = b.dataset.sqlTab;
      renderSQLiteViewerTab(container, tab, hooks);
    });
  });

  container.querySelector('#sq-refresh').addEventListener('click', async () => {
    try {
      tab.dbInfo = await api.openSQLiteDB(info.filePath);
      renderSQLiteViewerTab(container, tab, hooks);
      hooks.toast('Reloaded SQLite schema');
    } catch (err) {
      hooks.toast(`Refresh failed: ${err}`);
    }
  });

  container.querySelectorAll('[data-toggle-tbl]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const name = btn.dataset.toggleTbl;
      if (st.expandedTables.has(name)) st.expandedTables.delete(name);
      else st.expandedTables.add(name);
      renderSQLiteViewerTab(container, tab, hooks);
    });
  });

  container.querySelector('#sq-tree-filter')?.addEventListener('input', (e) => {
    st.treeFilter = e.target.value;
    renderSQLiteViewerTab(container, tab, hooks);
    const inp = container.querySelector('#sq-tree-filter');
    if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
  });

  container.querySelectorAll('[data-obj-name]').forEach((row) => {
    row.addEventListener('click', () => {
      st.selectedType = row.dataset.objType;
      st.selectedName = row.dataset.objName;
      st.offset = 0;
      st.sortCol = '';
      st.rowFilter = '';
      st.selectedCell = null;
      if (st.selectedType === 'table' || st.selectedType === 'view') {
        st.sqlText = `SELECT * FROM "${st.selectedName}" LIMIT 50;`;
      } else {
        st.subTab = 'schema';
      }
      renderSQLiteViewerTab(container, tab, hooks);
    });
  });

  renderMainPane();
}

// =============================================================================
// 6. LIBRARY TAB — Separated EPUB Library & PDF Collection
// =============================================================================
const EPUB_SHELVES = ['All Books', 'Studio Builds', 'Proofs / ARCs', 'Published', 'Reference'];
const PDF_SHELVES  = ['All PDFs', 'Print Proofs', 'Reference', 'Manuscripts', 'Guides'];

const ALLOWED_DESC_TAGS = new Set([
  'p', 'br', 'b', 'strong', 'i', 'em', 'u', 's', 'del', 'ins',
  'small', 'mark', 'sub', 'sup', 'span', 'div',
  'ul', 'ol', 'li', 'dl', 'dt', 'dd',
  'blockquote', 'pre', 'code', 'hr',
  'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'a',
]);

const STRIP_DESC_CONTENT_TAGS = new Set(['script', 'style', 'iframe', 'object', 'embed', 'svg', 'noscript']);

function sanitizeDescriptionHTML(raw) {
  if (!raw) return '';
  const doc = new DOMParser().parseFromString(String(raw), 'text/html');
  const walk = (node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      return escapeHTML(node.nodeValue || '');
    }
    if (node.nodeType !== Node.ELEMENT_NODE) {
      return '';
    }
    const tag = node.tagName.toLowerCase();
    if (STRIP_DESC_CONTENT_TAGS.has(tag)) {
      return '';
    }
    const inner = Array.from(node.childNodes).map(walk).join('');
    if (!ALLOWED_DESC_TAGS.has(tag)) {
      return inner;
    }
    if (tag === 'br' || tag === 'hr') {
      return `<${tag}/>`;
    }
    if (tag === 'a') {
      const href = (node.getAttribute('href') || '').trim();
      if (/^(https?:|mailto:)/i.test(href)) {
        return `<a href="#" data-desc-href="${escapeHTML(href)}" title="${escapeHTML(href)}">${inner}</a>`;
      }
      return inner;
    }
    return `<${tag}>${inner}</${tag}>`;
  };
  return Array.from(doc.body.childNodes).map(walk).join('');
}

function formatDateShort(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 16);
  return d.toISOString().replace('T', ' ').slice(0, 16) + ' UTC';
}

function formatSize(bytes) {
  if (!bytes) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  if (bytes < 1024 * 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
  return `${(bytes / (1024 * 1024 * 1024 * 1024)).toFixed(2)} TB`;
}

function shortFolderLabel(dirPath) {
  if (!dirPath) return '—';
  const parts = String(dirPath).replace(/\\/g, '/').split('/').filter(Boolean);
  if (parts.length <= 2) return dirPath;
  return `…/${parts.slice(-2).join('/')}`;
}

export async function renderLibraryTab(container, tab, hooks) {
  if (!tab.libState) {
    tab.libState = {
      collection: 'epub', // 'epub' | 'pdf'
      viewMode: 'grid',   // 'grid' | 'list' | 'compact'
      sortBy: 'added_desc',
      groupBy: 'none',    // 'none' | 'author' | 'publisher' | 'language' | 'subject' | 'folder' | 'shelf'
      collapsedGroups: new Set(),
      shelf: 'All Books',
      folder: 'All Folders',
      searchField: 'all',
      query: '',
      dedupe: true,
      renderDescHTML: true,
      books: [],
      epubCount: 0,
      pdfCount: 0,
      epubFolders: [],
      pdfFolders: [],
      suggestedDirs: null,
      dismissedSuggest: false,
      coverNonce: 0,
      selectedId: null,
      loaded: false,
      coverGenEpoch: 0,
    };
  }
  if (!tab._pdfCoverFailed) tab._pdfCoverFailed = new Set();
  const st = tab.libState;
  if (!st.groupBy) st.groupBy = 'none';
  if (!(st.collapsedGroups instanceof Set)) st.collapsedGroups = new Set();
  if (st.suggestedDirs === undefined) st.suggestedDirs = null;
  if (st.coverNonce === undefined) st.coverNonce = 0;
  const isPDF = st.collection === 'pdf';
  const shelves = isPDF ? PDF_SHELVES : EPUB_SHELVES;
  if (!shelves.includes(st.shelf)) {
    st.shelf = shelves[0];
  }

  if (!st.loaded) {
    try {
      const reqs = [
        api.listLibraryBooks(st.collection, st.sortBy, st.shelf, st.folder, st.searchField, st.query, st.dedupe),
        api.getLibrarySummary(),
      ];
      if (st.suggestedDirs === null) {
        reqs.push(api.detectBookDirectories().catch(() => []));
      }
      const res = await Promise.all(reqs);
      const items = res[0];
      const summary = res[1];
      if (res.length > 2) {
        st.suggestedDirs = res[2] || [];
      }
      st.books = items || [];
      st.epubCount = summary?.epubCount || 0;
      st.pdfCount = summary?.pdfCount || 0;
      st.epubFolders = summary?.epubFolders || [];
      st.pdfFolders = summary?.pdfFolders || [];
      st.loaded = true;
      if (!st.books.some((b) => b.id === st.selectedId)) {
        st.selectedId = st.books.length ? st.books[0].id : null;
      }
    } catch (_) {
      st.books = [];
    }
  }

  const folders = isPDF ? st.pdfFolders : st.epubFolders;
  if (st.folder !== 'All Folders' && !folders.includes(st.folder)) {
    st.folder = 'All Folders';
  }

  const selectedBook = st.books.find((b) => b.id === st.selectedId) || st.books[0] || null;
  if (selectedBook) st.selectedId = selectedBook.id;

  const parseBookDiags = (b) => {
    try {
      const arr = JSON.parse(b.diagnosticsJson || '[]');
      return Array.isArray(arr) ? arr : [];
    } catch (_) {
      return [];
    }
  };

  const detectDRMBadge = (b) => {
    const raw = String(b.diagnosticsJson || '');
    if (!raw.includes('DRM-001')) return '';
    if (raw.includes('DRM-LCP') || raw.includes('Readium LCP')) {
      return '<span class="lib-val-pill warn" title="Protected with Readium LCP DRM — open in Thorium Reader or import a DRM-free edition">🔒 Readium LCP</span>';
    }
    if (raw.includes('DRM-ADOBE') || raw.includes('Adobe ADEPT')) {
      return '<span class="lib-val-pill warn" title="Protected with Adobe ADEPT DRM — open in Adobe Digital Editions or import your DRM-free Calibre copy">🔒 Adobe DRM</span>';
    }
    if (raw.includes('DRM-FAIRPLAY') || raw.includes('Apple FairPlay')) {
      return '<span class="lib-val-pill warn" title="Protected with Apple FairPlay DRM">🔒 FairPlay DRM</span>';
    }
    if (raw.includes('DRM-KOBO') || raw.includes('Kobo DRM')) {
      return '<span class="lib-val-pill warn" title="Protected with Kobo DRM">🔒 Kobo DRM</span>';
    }
    if (raw.includes('DRM-BN') || raw.includes('Barnes & Noble')) {
      return '<span class="lib-val-pill warn" title="Protected with Barnes & Noble DRM">🔒 B&amp;N DRM</span>';
    }
    return '<span class="lib-val-pill warn" title="Encrypted EPUB DRM detected in META-INF/encryption.xml">🔒 DRM</span>';
  };

  const validationBadgeMarkup = (b) => {
    if (b.mediaType === 'pdf') {
      return `<span class="lib-val-pill muted">${b.pageCount ? `${b.pageCount} pp` : 'PDF'}</span>`;
    }
    if (!b.validatedAt) return '<span class="lib-val-pill muted">Unchecked</span>';
    const drmPill = detectDRMBadge(b);
    const e = b.errorsCount || 0;
    const w = b.warningsCount || 0;
    if (drmPill && e === 0 && w <= 1) return drmPill;
    const prefix = drmPill ? `${drmPill} ` : '';
    if (e > 0) return `${prefix}<span class="lib-val-pill err" title="${e} error(s), ${w} warning(s)">✕ ${e} err${w ? ` · ${w} warn` : ''}</span>`;
    if (w > 0) return `${prefix}<span class="lib-val-pill warn" title="0 errors, ${w} warning(s)">⚠ ${w} warn</span>`;
    return '<span class="lib-val-pill clean" title="0 errors, 0 warnings">✓ Clean</span>';
  };

  const bookCoverSrc = (b) => {
    if (!b.hasCover || !b.coverUrl) return '';
    return st.coverNonce ? `${b.coverUrl}${b.coverUrl.includes('?') ? '&' : '?'}v=${st.coverNonce}` : b.coverUrl;
  };

  const coverMarkup = (b) => {
    const src = bookCoverSrc(b);
    if (src) {
      return `<img loading="lazy" src="${src}" alt="${escapeHTML(b.title)}" data-lib-img-fallback="${escapeHTML(b.title)}" data-lib-img-author="${escapeHTML(b.author || 'Unknown Author')}" onerror="const d=document.createElement('div');d.className='lib-cover-fallback';const t=document.createElement('div');t.className='lib-cover-fallback-title';t.textContent=this.dataset.libImgFallback||'';const a=document.createElement('div');a.className='lib-cover-fallback-author';a.textContent=this.dataset.libImgAuthor||'';d.append(t,a);this.replaceWith(d);" />`;
    }
    if (b.mediaType === 'pdf') {
      return `<div class="lib-cover-fallback lib-cover-pdf">
         <div class="lib-pdf-stamp">PDF</div>
         <div class="lib-cover-fallback-title">${escapeHTML(b.title)}</div>
         <div class="lib-cover-fallback-author">${escapeHTML(b.author || (b.pageCount ? `${b.pageCount} pages` : 'PDF Document'))}</div>
       </div>`;
    }
    return `<div class="lib-cover-fallback">
         <div class="lib-cover-fallback-title">${escapeHTML(b.title)}</div>
         <div class="lib-cover-fallback-author">${escapeHTML(b.author || 'Unknown Author')}</div>
       </div>`;
  };

  const dupBadgeMarkup = (b) => (b.duplicateCount > 1
    ? `<span class="lib-dup-badge" title="${b.duplicateCount} duplicate copies collapsed">×${b.duplicateCount}</span>`
    : '');

  const LANG_LABELS = {
    en: 'English (en)', 'en-gb': 'English UK (en-GB)', 'en-us': 'English US (en-US)',
    eo: 'Esperanto (eo)', fr: 'French (fr)', de: 'German (de)', es: 'Spanish (es)',
    it: 'Italian (it)', pt: 'Portuguese (pt)', 'pt-pt': 'Portuguese EU (pt-PT)', 'pt-br': 'Portuguese BR (pt-BR)', nl: 'Dutch (nl)', el: 'Greek (el)',
    grc: 'Ancient Greek (grc)', la: 'Latin (la)', ru: 'Russian (ru)', ja: 'Japanese (ja)',
    zh: 'Chinese (zh)', pl: 'Polish (pl)', sv: 'Swedish (sv)',
  };

  const DDC_CLASSES = {
    '0': '000 Computer Science & General',
    '1': '100 Philosophy & Psychology',
    '2': '200 Religion',
    '3': '300 Social Sciences',
    '4': '400 Language',
    '5': '500 Natural Sciences & Math',
    '6': '600 Technology & Applied Sciences',
    '7': '700 Arts & Recreation',
    '8': '800 Literature',
    '9': '900 History & Geography',
  };

  const groupKeyForBook = (b, mode) => {
    if (mode === 'author') return (b.author || '').trim() || 'Unknown Author';
    if (mode === 'publisher') return (b.publisher || '').trim() || 'Unknown Publisher';
    if (mode === 'dewey') {
      const d = (b.deweyDecimal || '').trim();
      if (!d) return 'Unclassified (No DDC)';
      return DDC_CLASSES[d[0]] || `DDC ${d}`;
    }
    if (mode === 'language') {
      const raw = (b.language || '').trim().toLowerCase();
      if (!raw) return 'Unspecified Language';
      return LANG_LABELS[raw] || LANG_LABELS[raw.split('-')[0]] || raw.toUpperCase();
    }
    if (mode === 'subject') {
      const first = (b.subject || '').split(/[,;]/)[0].trim();
      return first || 'Uncategorised';
    }
    if (mode === 'folder') return b.parentFolder || 'Unknown Folder';
    if (mode === 'shelf') return b.shelf || 'Unshelved';
    return '';
  };

  const renderGridCards = (items) => `
    <div class="lib-cover-grid">
      ${items.map((b) => `
        <div class="lib-book-card ${selectedBook && b.id === selectedBook.id ? 'selected' : ''}" data-lib-id="${b.id}" data-lib-path="${escapeHTML(b.filePath)}">
          <div class="lib-cover-box" data-lib-cover-id="${b.id}">
            ${coverMarkup(b)}
            <span class="lib-cover-badge">${b.mediaType === 'pdf' ? escapeHTML(b.epubVersion || 'PDF') : `EPUB ${escapeHTML(b.epubVersion || '3')}`}</span>
            ${dupBadgeMarkup(b)}
          </div>
          <div class="lib-card-title" title="${escapeHTML(b.title)}">${escapeHTML(b.title)}</div>
          <div class="lib-card-author" title="${escapeHTML(b.author || b.parentFolder || '')}">${escapeHTML(b.author || (b.mediaType === 'pdf' ? (b.pageCount ? `${b.pageCount} pages` : 'PDF Document') : 'Unknown Author'))}</div>
        </div>
      `).join('')}
    </div>
  `;

  const renderCompactRows = (items) => items.map((b) => {
    const src = bookCoverSrc(b);
    return `
      <div class="lib-compact-row ${selectedBook && b.id === selectedBook.id ? 'selected' : ''}" data-lib-id="${b.id}" data-lib-path="${escapeHTML(b.filePath)}">
        <span data-lib-thumb-id="${b.id}">${src ? `<img loading="lazy" class="lib-thumb" src="${src}" alt=""/>` : `<span class="tab-badge">${b.mediaType === 'pdf' ? 'PDF' : 'EPUB'}</span>`}</span>
        <div style="flex:1;min-width:0">
          <div class="lib-card-title">${escapeHTML(b.title)}${b.duplicateCount > 1 ? ` <span class="lib-dup-inline">×${b.duplicateCount}</span>` : ''}</div>
          <div class="lib-card-author">${escapeHTML(b.author || 'Unknown Author')} · ${escapeHTML(b.publisher || '—')} · ${escapeHTML(shortFolderLabel(b.parentFolder))}${b.language ? ` · ${escapeHTML(b.language)}` : ''} · ${formatSize(b.fileSize)}</div>
        </div>
        ${validationBadgeMarkup(b)}
        <button type="button" class="small-btn" data-quick-read="${escapeHTML(b.filePath)}">Read</button>
      </div>
    `;
  }).join('');

  const renderListRows = (items) => items.map((b) => {
    const src = bookCoverSrc(b);
    return `
      <tr class="${selectedBook && b.id === selectedBook.id ? 'active' : ''}" data-lib-id="${b.id}" data-lib-path="${escapeHTML(b.filePath)}" style="cursor:pointer;${selectedBook && b.id === selectedBook.id ? 'background:var(--accent-soft)' : ''}">
        <td data-lib-thumb-id="${b.id}">${src ? `<img loading="lazy" class="lib-thumb" src="${src}" alt=""/>` : `<span class="tab-badge">${b.mediaType === 'pdf' ? 'PDF' : 'EPUB'}</span>`}</td>
        <td style="font-family:inherit;font-weight:600;color:var(--fg-strong)">${escapeHTML(b.title)}${b.duplicateCount > 1 ? ` <span class="lib-dup-inline">×${b.duplicateCount}</span>` : ''}</td>
        <td style="font-family:inherit">${escapeHTML(b.author || '—')}</td>
        <td style="font-family:inherit">${escapeHTML(b.publisher || '—')}</td>
        <td style="font-family:inherit;max-width:160px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="${escapeHTML(b.parentFolder || '')}">${escapeHTML(shortFolderLabel(b.parentFolder))}</td>
        <td>${escapeHTML(b.language || '—')}</td>
        <td style="font-family:inherit;max-width:160px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="${escapeHTML(b.subject || '')}">${escapeHTML(b.subject || '—')}</td>
        <td>${escapeHTML(b.epubVersion || '—')}</td>
        <td>${escapeHTML(formatDateShort(b.compiledAt))}</td>
        <td>${formatSize(b.fileSize)}</td>
        <td>${validationBadgeMarkup(b)}</td>
        <td title="${escapeHTML(b.sha256)}">${escapeHTML((b.sha256 || '').slice(0, 14))}…</td>
        <td style="font-family:inherit">${escapeHTML(b.shelf)}</td>
      </tr>
    `;
  }).join('');

  const buildGroups = (items) => {
    const map = new Map();
    for (const b of items) {
      const k = groupKeyForBook(b, st.groupBy);
      if (!map.has(k)) map.set(k, []);
      map.get(k).push(b);
    }
    return [...map.entries()].sort((a, b) => a[0].localeCompare(b[0], undefined, { sensitivity: 'base' }));
  };

  let bodyMarkup = '';
  if (!st.books.length) {
    bodyMarkup = isPDF
      ? `
      <div class="lib-grid-scroll">
        <div class="mini-card" style="max-width:520px;margin:32px auto;padding:22px;text-align:center">
          <strong style="font-size:15px;color:var(--fg-strong)">${st.query || st.folder !== 'All Folders' ? 'No Matching PDFs' : 'Your PDF Collection is Empty'}</strong>
          <p class="mini-card-sub" style="margin:8px 0 14px;line-height:1.55">
            Organize print proofs, typography manuals, manuscripts, and reference <code>.pdf</code> files separately from your EPUB Library — complete with first-page covers, page counts, folder organiser, deduplication, and ARC checksums.
          </p>
          <div style="display:flex;justify-content:center;gap:8px;flex-wrap:wrap">
            <button type="button" class="btn btn-primary" id="lib-empty-add">+ Add PDF File(s)…</button>
            <button type="button" class="btn" id="lib-empty-scan">Scan Folder for PDFs…</button>
          </div>
        </div>
      </div>
    `
      : `
      <div class="lib-grid-scroll">
        <div class="mini-card" style="max-width:520px;margin:32px auto;padding:22px;text-align:center">
          <strong style="font-size:15px;color:var(--fg-strong)">${st.query || st.folder !== 'All Folders' ? 'No Matching EPUBs' : 'Your EPUB Library is Ready'}</strong>
          <p class="mini-card-sub" style="margin:8px 0 14px;line-height:1.55">
            Replace Adobe Digital Editions: add any <code>.epub</code> files, scan an entire folder of e-books, or build a book in Ebookbuild Studio (freshly compiled EPUBs are added automatically with compile date, validation status &amp; checksums).
          </p>
          <div style="display:flex;justify-content:center;gap:8px;flex-wrap:wrap">
            <button type="button" class="btn btn-primary" id="lib-empty-add">+ Add EPUB File(s)…</button>
            <button type="button" class="btn" id="lib-empty-scan">Scan Folder for EPUBs…</button>
          </div>
        </div>
      </div>
    `;
  } else if (st.groupBy && st.groupBy !== 'none') {
    const groups = buildGroups(st.books);
    if (st.viewMode === 'list') {
      bodyMarkup = `
        <div class="sql-grid-wrap">
          <table class="sql-grid">
            <thead>
              <tr>
                <th>Cover</th><th>Title</th><th>Author</th><th>Publisher</th><th>Folder</th><th>Language</th><th>Subject</th>
                <th>${isPDF ? 'Format' : 'EPUB'}</th><th>${isPDF ? 'Modified' : 'Compiled'}</th><th>Size</th>
                <th>${isPDF ? 'Pages' : 'Validation'}</th><th>SHA-256</th><th>Shelf</th>
              </tr>
            </thead>
            <tbody>
              ${groups.map(([gName, gItems]) => {
                const isCol = st.collapsedGroups.has(gName);
                const label = st.groupBy === 'folder' ? shortFolderLabel(gName) : gName;
                return `
                  <tr class="lib-group-table-row" data-lib-group="${escapeHTML(gName)}">
                    <td colspan="13"><strong>${isCol ? '▸' : '▾'} ${escapeHTML(label)}</strong> <span class="lib-group-count">${gItems.length}</span></td>
                  </tr>
                  ${isCol ? '' : renderListRows(gItems)}
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      `;
    } else {
      bodyMarkup = `
        <div class="lib-grid-scroll">
          ${groups.map(([gName, gItems]) => {
            const isCol = st.collapsedGroups.has(gName);
            const label = st.groupBy === 'folder' ? shortFolderLabel(gName) : gName;
            return `
              <div class="lib-group-section">
                <button type="button" class="lib-group-header" data-lib-group="${escapeHTML(gName)}" title="${escapeHTML(gName)}">
                  <span class="lib-group-caret">${isCol ? '▸' : '▾'}</span>
                  <span class="lib-group-title">${escapeHTML(label)}</span>
                  <span class="lib-group-count">${gItems.length} ${isPDF ? (gItems.length === 1 ? 'PDF' : 'PDFs') : (gItems.length === 1 ? 'book' : 'books')}</span>
                </button>
                ${isCol ? '' : (st.viewMode === 'grid' ? renderGridCards(gItems) : renderCompactRows(gItems))}
              </div>
            `;
          }).join('')}
        </div>
      `;
    }
  } else if (st.viewMode === 'grid') {
    bodyMarkup = `<div class="lib-grid-scroll">${renderGridCards(st.books)}</div>`;
  } else if (st.viewMode === 'list') {
    bodyMarkup = `
      <div class="sql-grid-wrap">
        <table class="sql-grid">
          <thead>
            <tr>
              <th>Cover</th>
              <th>Title</th>
              <th>Author</th>
              <th>Publisher</th>
              <th>Folder</th>
              <th>Language</th>
              <th>Subject</th>
              <th>${isPDF ? 'Format' : 'EPUB'}</th>
              <th>${isPDF ? 'Modified' : 'Compiled'}</th>
              <th>Size</th>
              <th>${isPDF ? 'Pages' : 'Validation'}</th>
              <th>SHA-256</th>
              <th>Shelf</th>
            </tr>
          </thead>
          <tbody>${renderListRows(st.books)}</tbody>
        </table>
      </div>
    `;
  } else {
    bodyMarkup = `<div class="lib-grid-scroll">${renderCompactRows(st.books)}</div>`;
  }

  const inspectorHTML = selectedBook
    ? `
      <aside class="lib-inspector">
        <div class="lib-inspector-cover" data-lib-inspector-cover-id="${selectedBook.id}">${coverMarkup(selectedBook)}</div>
        <div style="text-align:center;margin-bottom:10px">
          <div style="font-size:15px;font-weight:700;color:var(--fg-strong)">${escapeHTML(selectedBook.title)}</div>
          <div class="mini-card-sub">${escapeHTML(selectedBook.author || (selectedBook.mediaType === 'pdf' ? 'PDF Document' : 'Unknown Author'))}</div>
        </div>
        <div style="display:flex;gap:6px;margin-bottom:6px">
          <button type="button" class="btn btn-primary" style="flex:1" id="lib-ins-read">${selectedBook.mediaType === 'pdf' ? '📄 Open in PDF Reader' : '📖 Open in EPUB Reader'}</button>
        </div>
        <div style="display:flex;gap:6px;margin-bottom:10px">
          <button type="button" class="btn" style="flex:1" id="lib-ins-reload" title="Re-read this book from disk to refresh cover, metadata, chapters, validation &amp; checksums">↻ Reload Book</button>
          ${selectedBook.mediaType !== 'pdf' ? '<button type="button" class="btn" id="lib-ins-val" title="Validate EPUB with Go Validator">Validate</button>' : ''}
          <button type="button" class="btn" id="lib-ins-reveal" title="Reveal file in File Explorer">📂</button>
        </div>

        <div class="field">
          <label>Shelf</label>
          <select id="lib-ins-shelf">
            ${shelves.slice(1).map((s) => `<option value="${s}" ${selectedBook.shelf === s ? 'selected' : ''}>${s}</option>`).join('')}
          </select>
        </div>

        <table class="lib-meta-table">
          <tr><td>Publisher</td><td>${escapeHTML(selectedBook.publisher || '—')}</td></tr>
          ${selectedBook.mediaType !== 'pdf' ? `<tr><td>ISBN / ID</td><td><code>${escapeHTML(selectedBook.isbn || '—')}</code></td></tr>` : ''}
          <tr><td>Dewey (DDC)</td><td>
            <div style="display:flex;gap:4px;align-items:center">
              <input type="text" id="lib-ins-dewey" value="${escapeHTML(selectedBook.deweyDecimal || '')}" placeholder="e.g. 823.914" style="width:92px;background:var(--bg-input);color:var(--fg-strong);border:1px solid var(--border);border-radius:3px;padding:2px 5px;font-size:11px;font-family:var(--editor-font-family)"/>
              <button type="button" class="icon-mini" id="lib-ins-dewey-save" title="Save Dewey Decimal Classification">Save</button>
            </div>
          </td></tr>
          <tr><td>Subject</td><td>${escapeHTML(selectedBook.subject || '—')}</td></tr>
          <tr><td>Language</td><td>${escapeHTML(selectedBook.language || '—')}</td></tr>
          <tr><td>Folder</td><td style="word-break:break-all;font-size:10.5px" title="${escapeHTML(selectedBook.parentFolder || '')}">${escapeHTML(selectedBook.parentFolder || '—')}</td></tr>
          <tr><td>${selectedBook.mediaType === 'pdf' ? 'Format' : 'EPUB Ver'}</td><td>${escapeHTML(selectedBook.epubVersion || '—')} · ${selectedBook.mediaType === 'pdf' ? `${selectedBook.pageCount || 0} pages` : `${selectedBook.chapterCount || 0} chapters`}</td></tr>
          <tr><td>File Size</td><td>${formatSize(selectedBook.fileSize)}</td></tr>
          <tr><td>${selectedBook.mediaType === 'pdf' ? 'Modified' : 'Compiled'}</td><td>${escapeHTML(formatDateShort(selectedBook.compiledAt))}</td></tr>
          <tr><td>Added</td><td>${escapeHTML(formatDateShort(selectedBook.addedAt))}</td></tr>
          <tr><td>Last Read</td><td>${selectedBook.lastReadAt ? escapeHTML(formatDateShort(selectedBook.lastReadAt)) : 'Not yet'}</td></tr>
          <tr><td>File</td><td style="word-break:break-all;font-size:10.5px">${escapeHTML(selectedBook.filePath)}</td></tr>
        </table>

        ${selectedBook.duplicateCount > 1 && selectedBook.duplicatePaths && selectedBook.duplicatePaths.length ? `
          <div class="mini-card">
            <div class="mini-card-head">
              <span>Duplicate Copies (${selectedBook.duplicateCount})</span>
              <span class="lib-dup-inline">Same File</span>
            </div>
            <div class="mini-card-sub" style="line-height:1.45;word-break:break-all;max-height:110px;overflow-y:auto">
              <div>• ${escapeHTML(selectedBook.filePath)}</div>
              ${selectedBook.duplicatePaths.map((dp) => `<div>• ${escapeHTML(dp)}</div>`).join('')}
            </div>
          </div>
        ` : ''}

        <div class="mini-card">
          <div class="mini-card-head"><span>ARC Checksums</span></div>
          <div class="lib-hash-row"><strong>MD5</strong><span class="lib-hash-val" title="${escapeHTML(selectedBook.md5)}">${escapeHTML(selectedBook.md5 || '—')}</span><button type="button" class="icon-mini" data-copy="${escapeHTML(selectedBook.md5)}">Copy</button></div>
          <div class="lib-hash-row"><strong>SHA256</strong><span class="lib-hash-val" title="${escapeHTML(selectedBook.sha256)}">${escapeHTML(selectedBook.sha256 || '—')}</span><button type="button" class="icon-mini" data-copy="${escapeHTML(selectedBook.sha256)}">Copy</button></div>
          <div class="lib-hash-row"><strong>SHA512</strong><span class="lib-hash-val" title="${escapeHTML(selectedBook.sha512)}">${escapeHTML(selectedBook.sha512 || '—')}</span><button type="button" class="icon-mini" data-copy="${escapeHTML(selectedBook.sha512)}">Copy</button></div>
        </div>

        ${selectedBook.description ? `
          <div class="mini-card">
            <div class="mini-card-head">
              <span>Description</span>
              <label class="lib-desc-toggle" title="Toggle sanitized HTML rendering vs. raw plain text">
                <input type="checkbox" id="lib-desc-html-chk" ${st.renderDescHTML ? 'checked' : ''}/> Render HTML
              </label>
            </div>
            ${st.renderDescHTML
              ? `<div class="lib-desc-html" id="lib-desc-body">${sanitizeDescriptionHTML(selectedBook.description)}</div>`
              : `<div class="mini-card-sub" id="lib-desc-body" style="line-height:1.5;max-height:180px;overflow-y:auto;white-space:pre-wrap">${escapeHTML(selectedBook.description)}</div>`}
          </div>
        ` : ''}

        ${selectedBook.mediaType !== 'pdf' ? (() => {
          const diags = parseBookDiags(selectedBook);
          const errs = selectedBook.errorsCount || 0;
          const warns = selectedBook.warningsCount || 0;
          const hasCheck = Boolean(selectedBook.validatedAt);
          const summaryPills = !hasCheck
            ? '<span class="lib-val-pill muted">Not yet validated</span>'
            : (errs === 0 && warns === 0)
              ? '<span class="lib-val-pill clean">✓ 0 Errors · 0 Warnings</span>'
              : `${errs > 0 ? `<span class="lib-val-pill err">✕ ${errs} Error${errs === 1 ? '' : 's'}</span>` : '<span class="lib-val-pill clean">0 Errors</span>'} ${warns > 0 ? `<span class="lib-val-pill warn">⚠ ${warns} Warning${warns === 1 ? '' : 's'}</span>` : '<span class="lib-val-pill clean">0 Warnings</span>'}`;
          const diagBody = !hasCheck
            ? '<div class="mini-card-sub" style="margin-top:6px">Click Re-validate to check OCF, OPF &amp; XHTML conformance.</div>'
            : diags.length === 0
              ? '<div class="mini-card-sub" style="margin-top:6px;color:var(--success, #3fb950)">No errors or warnings — EPUB passed structural, OPF &amp; XHTML validation cleanly.</div>'
              : `<div class="lib-val-list">${diags.map((d) => `
                  <div class="lib-val-item ${escapeHTML(d.severity || 'info')}">
                    <div class="lib-val-item-head">
                      <span>${d.severity === 'error' ? '✕' : d.severity === 'warning' ? '⚠' : 'ℹ'} ${escapeHTML((d.code || d.severity || 'NOTE').toUpperCase())}</span>
                      <span class="lib-val-item-file" title="${escapeHTML(d.file || '')}${d.line ? ':' + d.line : ''}">${escapeHTML(d.file || '')}${d.line ? ':' + d.line : ''}</span>
                    </div>
                    <div>${escapeHTML(d.message || '')}</div>
                  </div>
                `).join('')}</div>`;
          return `
            <div class="mini-card">
              <div class="mini-card-head">
                <span>Validation</span>
                <button type="button" class="icon-mini" id="lib-ins-reval" title="Re-run EPUB Validator">↻ Re-validate</button>
              </div>
              <div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:4px">${summaryPills}</div>
              ${diagBody}
              ${hasCheck ? `<div class="mini-card-sub" style="margin-top:6px;font-size:10px">Checked ${escapeHTML(formatDateShort(selectedBook.validatedAt))}</div>` : ''}
            </div>
          `;
        })() : ''}

        <button type="button" class="btn btn-block" id="lib-ins-remove" style="color:var(--error);margin-top:6px">Remove from ${selectedBook.mediaType === 'pdf' ? 'PDF Collection' : 'EPUB Library'} (Keeps File)</button>
      </aside>
    `
    : `<aside class="lib-inspector"><div class="mini-card-sub">Select ${isPDF ? 'a PDF' : 'an EPUB'} to inspect metadata, subject, language, and ARC checksums.</div></aside>`;

  container.className = 'special-tab-view reader-shell';
  container.innerHTML = `
    <div class="reader-toolbar">
      <div class="reader-tb-group">
        <div class="seg-group lib-collection-tabs" title="Switch Library Collection">
          <button class="seg-btn ${!isPDF ? 'active' : ''}" data-lib-col="epub">📚 EPUB Library (${st.epubCount})</button>
          <button class="seg-btn ${isPDF ? 'active' : ''}" data-lib-col="pdf">📄 PDF Collection (${st.pdfCount})</button>
        </div>
        <select id="lib-search-field" class="reader-select" title="Search Metadata Category">
          <option value="all" ${st.searchField === 'all' ? 'selected' : ''}>All Fields</option>
          <option value="title" ${st.searchField === 'title' ? 'selected' : ''}>Title</option>
          <option value="author" ${st.searchField === 'author' ? 'selected' : ''}>Author</option>
          <option value="publisher" ${st.searchField === 'publisher' ? 'selected' : ''}>Publisher</option>
          <option value="subject" ${st.searchField === 'subject' ? 'selected' : ''}>Subject</option>
          <option value="dewey" ${st.searchField === 'dewey' ? 'selected' : ''}>Dewey Decimal (DDC)</option>
          <option value="language" ${st.searchField === 'language' ? 'selected' : ''}>Language</option>
          <option value="folder" ${st.searchField === 'folder' ? 'selected' : ''}>Folder / Path</option>
          <option value="checksum" ${st.searchField === 'checksum' ? 'selected' : ''}>Checksum</option>
        </select>
        <input type="text" id="lib-search" value="${escapeHTML(st.query)}" placeholder="Search library…" style="width:210px;background:var(--bg-input);color:var(--fg-strong);border:1px solid var(--border-strong);border-radius:4px;padding:3px 8px;font-size:12px"/>
        <select id="lib-folder" class="reader-select" style="max-width:175px" title="Filter by Parent Folder">
          <option value="All Folders" ${st.folder === 'All Folders' ? 'selected' : ''}>All Folders (${folders.length})</option>
          ${folders.map((dir) => `<option value="${escapeHTML(dir)}" title="${escapeHTML(dir)}" ${st.folder === dir ? 'selected' : ''}>${escapeHTML(shortFolderLabel(dir))}</option>`).join('')}
        </select>
        <select id="lib-sort" class="reader-select" title="Sort Library">
          <option value="added_desc" ${st.sortBy === 'added_desc' ? 'selected' : ''}>Recently Added</option>
          <option value="recent_read" ${st.sortBy === 'recent_read' ? 'selected' : ''}>Recently Read</option>
          <option value="title_asc" ${st.sortBy === 'title_asc' ? 'selected' : ''}>Title (A → Z)</option>
          <option value="title_desc" ${st.sortBy === 'title_desc' ? 'selected' : ''}>Title (Z → A)</option>
          <option value="author_asc" ${st.sortBy === 'author_asc' ? 'selected' : ''}>Author (A → Z)</option>
          <option value="publisher_asc" ${st.sortBy === 'publisher_asc' ? 'selected' : ''}>Publisher (A → Z)</option>
          <option value="language_asc" ${st.sortBy === 'language_asc' ? 'selected' : ''}>Language (A → Z)</option>
          <option value="subject_asc" ${st.sortBy === 'subject_asc' ? 'selected' : ''}>Subject (A → Z)</option>
          <option value="dewey_asc" ${st.sortBy === 'dewey_asc' ? 'selected' : ''}>Dewey Decimal (000 → 999)</option>
          <option value="folder_asc" ${st.sortBy === 'folder_asc' ? 'selected' : ''}>Parent Folder (A → Z)</option>
          <option value="compiled_desc" ${st.sortBy === 'compiled_desc' ? 'selected' : ''}>${isPDF ? 'Modified Date (Newest)' : 'Compile Date (Newest)'}</option>
          <option value="size_desc" ${st.sortBy === 'size_desc' ? 'selected' : ''}>File Size (Largest)</option>
          ${!isPDF ? `<option value="errors_desc" ${st.sortBy === 'errors_desc' ? 'selected' : ''}>Validation Issues First</option>` : ''}
        </select>
      </div>
      <div class="reader-tb-group">
        <div class="seg-group" title="Library Layout">
          <button class="seg-btn ${st.viewMode === 'grid' ? 'active' : ''}" data-lib-view="grid">⊞ Grid</button>
          <button class="seg-btn ${st.viewMode === 'list' ? 'active' : ''}" data-lib-view="list">☰ List</button>
          <button class="seg-btn ${st.viewMode === 'compact' ? 'active' : ''}" data-lib-view="compact">▤ Compact</button>
        </div>
        <button class="small-btn" id="lib-add-btn">${isPDF ? '+ Add PDFs' : '+ Add EPUBs'}</button>
        <button class="small-btn" id="lib-scan-btn">${isPDF ? 'Scan PDFs' : 'Scan EPUBs'}</button>
        ${!isPDF ? '<button class="small-btn" id="lib-vocab-all-btn" title="Extract all unique words from every EPUB in your Library into the Studio SQLite Dictionary">📚 Words → Dict</button>' : ''}
        <button class="small-btn" id="lib-reload-all-btn" title="Re-index all books in this collection from disk">↻ Reload All</button>
        <button class="small-btn" id="lib-refresh-btn" title="Refresh Library View">⟳</button>
      </div>
    </div>

    <div class="lib-layout">
      <div class="lib-content-pane">
        <div class="lib-shelves-strip">
          ${shelves.map((sh) => `
            <button type="button" class="pill-tab ${st.shelf === sh ? 'active' : ''}" data-lib-shelf="${escapeHTML(sh)}">${escapeHTML(sh)}</button>
          `).join('')}
          <div style="display:flex;align-items:center;gap:6px;margin-left:auto;flex-wrap:wrap">
            <select id="lib-group-by" class="reader-select" title="Organiser: Separate current view (All Books, Studio Builds, etc.) into groups">
              <option value="none" ${st.groupBy === 'none' ? 'selected' : ''}>Organiser: None (Flat)</option>
              <option value="author" ${st.groupBy === 'author' ? 'selected' : ''}>Organiser: By Author</option>
              <option value="publisher" ${st.groupBy === 'publisher' ? 'selected' : ''}>Organiser: By Publisher</option>
              <option value="language" ${st.groupBy === 'language' ? 'selected' : ''}>Organiser: By Language</option>
              <option value="subject" ${st.groupBy === 'subject' ? 'selected' : ''}>Organiser: By Subject</option>
              <option value="dewey" ${st.groupBy === 'dewey' ? 'selected' : ''}>Organiser: By Dewey Decimal (DDC)</option>
              <option value="folder" ${st.groupBy === 'folder' ? 'selected' : ''}>Organiser: By Parent Folder</option>
              <option value="shelf" ${st.groupBy === 'shelf' ? 'selected' : ''}>Organiser: By Shelf</option>
            </select>
            ${st.groupBy !== 'none' ? `<button type="button" class="small-btn" id="lib-toggle-groups" title="Collapse or Expand All Groups">${st.collapsedGroups.size > 0 ? 'Expand All' : 'Collapse All'}</button>` : ''}
            <label class="lib-desc-toggle" title="Collapse duplicate files with identical SHA-256 checksum (or filename &amp; size)">
              <input type="checkbox" id="lib-dedupe-chk" ${st.dedupe ? 'checked' : ''}/> Deduplicate
            </label>
            <span class="mini-card-sub">${st.books.length} ${isPDF ? (st.books.length === 1 ? 'PDF' : 'PDFs') : (st.books.length === 1 ? 'book' : 'books')}</span>
          </div>
        </div>
        ${!st.dismissedSuggest && st.suggestedDirs && st.suggestedDirs.length ? `
          <div class="lib-suggest-bar">
            <span class="mini-card-sub" style="color:var(--fg-strong);font-weight:600">💡 Detected Book Directories:</span>
            ${st.suggestedDirs.map((sd, idx) => {
              const cnt = isPDF ? sd.pdfCount : sd.epubCount;
              const unit = isPDF ? 'PDF' : 'EPUB';
              const icon = sd.kind === 'calibre' ? '📚' : sd.kind === 'ade' ? '📖' : '📁';
              return `<button type="button" class="small-btn lib-suggest-btn" data-suggest-idx="${idx}" title="Scan ${escapeHTML(sd.path)}">${icon} Scan ${escapeHTML(sd.label)}${cnt > 0 ? ` (${cnt} ${unit}${cnt === 1 ? '' : 's'})` : ''}</button>`;
            }).join('')}
            <button type="button" class="icon-mini" id="lib-dismiss-suggest" style="margin-left:auto" title="Dismiss suggestions">×</button>
          </div>
        ` : ''}
        ${bodyMarkup}
      </div>
      ${inspectorHTML}
    </div>
  `;

  async function reloadAndRender(keepSearchFocus = false) {
    if (tab._libSearchTimer) { clearTimeout(tab._libSearchTimer); tab._libSearchTimer = null; }
    st.coverGenEpoch++;
    st.loaded = false;
    await renderLibraryTab(container, tab, hooks);
    if (keepSearchFocus) {
      const inp = container.querySelector('#lib-search');
      if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
    }
  }

  function openItemInReader(filePath) {
    if (isPDF) {
      if (hooks.openPDF) hooks.openPDF(filePath);
    } else if (hooks.openEPUB) {
      hooks.openEPUB(filePath);
    }
  }

  // Native PDFium server-side first-page cover loader (zero PDF.js!)
  if (isPDF && st.books.length) {
    const missing = st.books.filter((b) => !b.hasCover && !tab._pdfCoverFailed.has(b.id)).slice(0, 24);
    for (const book of missing) {
      const coverUrl = `/library-pdf-cover/${book.id}`;
      const cardCover = container.querySelector(`[data-lib-cover-id="${book.id}"]`);
      if (cardCover) {
        const oldFallback = cardCover.querySelector('.lib-cover-fallback');
        if (oldFallback) {
          const img = document.createElement('img');
          img.loading = 'lazy';
          img.src = coverUrl;
          img.alt = book.title || '';
          img.onerror = () => { tab._pdfCoverFailed.add(book.id); img.replaceWith(oldFallback); };
          img.onload = () => { book.hasCover = true; book.coverUrl = `/library-cover/${book.id}?v=${Date.now()}`; };
          oldFallback.replaceWith(img);
        }
      }
    }
  }

  container.querySelectorAll('[data-lib-col]').forEach((b) => {
    b.addEventListener('click', () => {
      const nextCol = b.dataset.libCol;
      if (st.collection === nextCol) return;
      st.collection = nextCol;
      st.shelf = nextCol === 'pdf' ? PDF_SHELVES[0] : EPUB_SHELVES[0];
      st.folder = 'All Folders';
      if (nextCol === 'pdf' && st.sortBy === 'errors_desc') st.sortBy = 'added_desc';
      st.selectedId = null;
      reloadAndRender();
    });
  });

  container.querySelector('#lib-search').addEventListener('input', (e) => {
    st.query = e.target.value;
    st.coverGenEpoch++;
    if (tab._libSearchTimer) clearTimeout(tab._libSearchTimer);
    tab._libSearchTimer = setTimeout(() => {
      tab._libSearchTimer = null;
      reloadAndRender(true);
    }, 180);
  });
  container.querySelector('#lib-search-field').addEventListener('change', (e) => {
    st.searchField = e.target.value;
    reloadAndRender(true);
  });
  container.querySelector('#lib-folder').addEventListener('change', (e) => {
    st.folder = e.target.value;
    reloadAndRender();
  });
  container.querySelector('#lib-sort').addEventListener('change', (e) => {
    st.sortBy = e.target.value;
    reloadAndRender();
  });
  container.querySelector('#lib-dedupe-chk').addEventListener('change', (e) => {
    st.dedupe = Boolean(e.target.checked);
    reloadAndRender();
  });
  container.querySelectorAll('[data-lib-view]').forEach((b) => {
    b.addEventListener('click', () => {
      st.viewMode = b.dataset.libView;
      renderLibraryTab(container, tab, hooks);
    });
  });
  container.querySelectorAll('[data-lib-shelf]').forEach((b) => {
    b.addEventListener('click', () => {
      st.shelf = b.dataset.libShelf;
      reloadAndRender();
    });
  });

  const handleAddFiles = async () => {
    try {
      const added = isPDF
        ? await api.addPDFFilesDialog(st.shelf)
        : await api.addEPUBFilesDialog(st.shelf);
      if (added && added.length) {
        hooks.toast(`Added ${added.length} ${isPDF ? 'PDF(s) to PDF Collection' : 'EPUB(s) to EPUB Library'}`);
        st.selectedId = added[0].id;
        await reloadAndRender();
      }
    } catch (err) {
      hooks.toast(`Add failed: ${err}`);
    }
  };
  const handleScanFolder = async () => {
    try {
      const count = isPDF
        ? await api.scanFolderToPDFLibraryDialog(st.shelf)
        : await api.scanFolderToLibraryDialog(st.shelf);
      if (count > 0) {
        hooks.toast(`Imported ${count} ${isPDF ? 'PDF(s) into PDF Collection' : 'EPUB(s) into EPUB Library'}`);
        await reloadAndRender();
      } else {
        hooks.toast(`No ${isPDF ? '.pdf' : '.epub'} files found in selected folder`);
      }
    } catch (err) {
      hooks.toast(`Scan failed: ${err}`);
    }
  };

  container.querySelector('#lib-add-btn').addEventListener('click', handleAddFiles);
  container.querySelector('#lib-scan-btn').addEventListener('click', handleScanFolder);
  container.querySelector('#lib-empty-add')?.addEventListener('click', handleAddFiles);
  container.querySelector('#lib-empty-scan')?.addEventListener('click', handleScanFolder);
  container.querySelector('#lib-refresh-btn').addEventListener('click', () => reloadAndRender());

  container.querySelector('#lib-group-by')?.addEventListener('change', (e) => {
    st.groupBy = e.target.value;
    st.collapsedGroups.clear();
    renderLibraryTab(container, tab, hooks);
  });
  container.querySelector('#lib-toggle-groups')?.addEventListener('click', () => {
    if (st.collapsedGroups.size > 0) {
      st.collapsedGroups.clear();
    } else {
      for (const b of st.books) st.collapsedGroups.add(groupKeyForBook(b, st.groupBy));
    }
    renderLibraryTab(container, tab, hooks);
  });
  container.querySelectorAll('[data-lib-group]').forEach((hdr) => {
    hdr.addEventListener('click', () => {
      const g = hdr.dataset.libGroup;
      if (st.collapsedGroups.has(g)) st.collapsedGroups.delete(g);
      else st.collapsedGroups.add(g);
      renderLibraryTab(container, tab, hooks);
    });
  });

  // Auto-detected Calibre & Adobe Digital Editions scan suggestion buttons
  container.querySelectorAll('[data-suggest-idx]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const sd = st.suggestedDirs?.[Number(btn.dataset.suggestIdx)];
      if (!sd) return;
      btn.disabled = true;
      const origTxt = btn.textContent;
      btn.textContent = `Scanning ${sd.label}…`;
      try {
        const count = await api.scanSpecificFolderToLibrary(sd.path, st.collection, st.shelf);
        hooks.toast(count > 0
          ? `Imported/updated ${count} ${isPDF ? 'PDF(s)' : 'EPUB(s)'} from ${sd.label}`
          : `No ${isPDF ? '.pdf' : '.epub'} files found in ${sd.label}`);
        st.coverNonce = Date.now();
        await reloadAndRender();
      } catch (err) {
        hooks.toast(`Scan failed: ${err}`);
        btn.disabled = false;
        btn.textContent = origTxt;
      }
    });
  });
  container.querySelector('#lib-dismiss-suggest')?.addEventListener('click', () => {
    st.dismissedSuggest = true;
    renderLibraryTab(container, tab, hooks);
  });

  const reloadSingleBook = async (book) => {
    if (!book) return;
    try {
      const updated = await api.reloadLibraryBook(book.id);
      st.coverNonce = Date.now();
      if (book.mediaType === 'pdf') tab._pdfCoverFailed.delete(book.id);
      hooks.toast(`Reloaded "${updated?.title || book.title}" from disk`);
      await reloadAndRender();
    } catch (err) {
      hooks.toast(`Reload failed: ${err}`);
    }
  };

  container.querySelector('#lib-vocab-all-btn')?.addEventListener('click', async () => {
    const btn = container.querySelector('#lib-vocab-all-btn');
    if (btn) { btn.disabled = true; btn.textContent = 'Indexing…'; }
    try {
      const res = await api.scanLibraryEPUBsIntoDictionary();
      hooks.toast(`Added ${res?.words || 0} new words across ${res?.books || 0} EPUB Library book(s) to Studio Dictionary!`);
    } catch (err) {
      hooks.toast(`Dictionary index failed: ${err}`);
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = '📚 Words → Dict'; }
    }
  });

  container.querySelector('#lib-reload-all-btn')?.addEventListener('click', async () => {
    const btn = container.querySelector('#lib-reload-all-btn');
    if (btn) { btn.disabled = true; btn.textContent = 'Reloading…'; }
    try {
      const count = await api.reloadAllLibraryBooks(st.collection);
      st.coverNonce = Date.now();
      hooks.toast(`Reloaded ${count} ${isPDF ? 'PDF(s)' : 'EPUB(s)'} from disk`);
      await reloadAndRender();
    } catch (err) {
      hooks.toast(`Reload all failed: ${err}`);
      if (btn) { btn.disabled = false; btn.textContent = '↻ Reload All'; }
    }
  });

  // Floating Right-Click Context Menu for any book card / row
  const closeLibCtxMenu = () => {
    document.getElementById('lib-context-menu')?.remove();
  };
  const showLibCtxMenu = (e, book) => {
    e.preventDefault();
    e.stopPropagation();
    closeLibCtxMenu();
    if (!book) return;
    if (st.selectedId !== book.id) {
      st.selectedId = book.id;
    }

    const menu = document.createElement('div');
    menu.id = 'lib-context-menu';
    menu.className = 'lib-ctx-menu';
    const shelfChoices = shelves.slice(1);
    menu.innerHTML = `
      <div class="lib-ctx-title" title="${escapeHTML(book.title)}">${escapeHTML(book.title)}</div>
      <button type="button" class="lib-ctx-item" data-act="open">${book.mediaType === 'pdf' ? '📄 Open in PDF Reader' : '📖 Open in EPUB Reader'}</button>
      <button type="button" class="lib-ctx-item" data-act="reload">↻ Reload / Re-Index from Disk</button>
      ${book.mediaType !== 'pdf'
        ? '<button type="button" class="lib-ctx-item" data-act="validate">✓ Validate EPUB</button>'
        : '<button type="button" class="lib-ctx-item" data-act="regen-cover">🖼 Regenerate First-Page Cover</button>'}
      <div class="lib-ctx-sep"></div>
      <div class="lib-ctx-label">Move to Shelf:</div>
      <div class="lib-ctx-shelves">
        ${shelfChoices.map((sh) => `<button type="button" class="lib-ctx-shelf-btn ${book.shelf === sh ? 'active' : ''}" data-act="shelf" data-shelf="${escapeHTML(sh)}">${escapeHTML(sh)}</button>`).join('')}
      </div>
      <div class="lib-ctx-sep"></div>
      <button type="button" class="lib-ctx-item" data-act="reveal">📂 Reveal in File Explorer</button>
      <button type="button" class="lib-ctx-item" data-act="copy-path">📋 Copy File Path</button>
      <button type="button" class="lib-ctx-item" data-act="copy-sha">📋 Copy SHA-256 Checksum</button>
      <div class="lib-ctx-sep"></div>
      <button type="button" class="lib-ctx-item lib-ctx-danger" data-act="remove">✕ Remove from Library (Keeps File)</button>
    `;
    document.body.appendChild(menu);

    const rect = menu.getBoundingClientRect();
    const x = Math.min(e.clientX, window.innerWidth - rect.width - 8);
    const y = Math.min(e.clientY, window.innerHeight - rect.height - 8);
    menu.style.left = `${Math.max(6, x)}px`;
    menu.style.top = `${Math.max(6, y)}px`;

    const onDocClose = () => {
      closeLibCtxMenu();
      document.removeEventListener('click', onDocClose);
      document.removeEventListener('contextmenu', onDocClose);
    };
    setTimeout(() => {
      document.addEventListener('click', onDocClose);
      document.addEventListener('contextmenu', onDocClose);
    }, 0);

    menu.querySelectorAll('[data-act]').forEach((btn) => {
      btn.addEventListener('click', async (ev) => {
        ev.stopPropagation();
        const act = btn.dataset.act;
        closeLibCtxMenu();
        if (act === 'open') {
          openItemInReader(book.filePath);
        } else if (act === 'reload') {
          await reloadSingleBook(book);
        } else if (act === 'validate') {
          const diags = await api.validateEPUBFile(book.filePath);
          if (hooks.showDiagnostics) hooks.showDiagnostics(diags, book.fileName);
          await reloadAndRender();
        } else if (act === 'regen-cover') {
          tab._pdfCoverFailed.delete(book.id);
          await api.saveLibraryBookCover(book.id, '');
          st.coverNonce = Date.now();
          hooks.toast(`Regenerating first-page cover for "${book.title}"…`);
          await reloadAndRender();
        } else if (act === 'shelf') {
          const nextShelf = btn.dataset.shelf;
          await api.updateLibraryBookShelf(book.id, nextShelf);
          hooks.toast(`Moved "${book.title}" to ${nextShelf}`);
          await reloadAndRender();
        } else if (act === 'reveal') {
          api.revealInFileExplorer(book.filePath).catch((err) => hooks.toast(`Reveal failed: ${err}`));
        } else if (act === 'copy-path') {
          try { await navigator.clipboard.writeText(book.filePath || ''); hooks.toast('Copied file path'); } catch (_) {}
        } else if (act === 'copy-sha') {
          try { await navigator.clipboard.writeText(book.sha256 || ''); hooks.toast('Copied SHA-256 checksum'); } catch (_) {}
        } else if (act === 'remove') {
          await api.removeLibraryBook(book.id);
          if (st.selectedId === book.id) st.selectedId = null;
          hooks.toast(`Removed "${book.title}" from ${isPDF ? 'PDF Collection' : 'EPUB Library'}`);
          await reloadAndRender();
        }
      });
    });
  };

  container.querySelectorAll('[data-lib-id]').forEach((el) => {
    el.addEventListener('click', (e) => {
      if (e.target.dataset.quickRead) return;
      st.selectedId = Number(el.dataset.libId);
      renderLibraryTab(container, tab, hooks);
    });
    el.addEventListener('dblclick', () => openItemInReader(el.dataset.libPath));
    el.addEventListener('contextmenu', (e) => {
      const id = Number(el.dataset.libId);
      const book = st.books.find((b) => b.id === id);
      showLibCtxMenu(e, book);
    });
  });
  container.querySelectorAll('[data-quick-read]').forEach((b) => {
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      openItemInReader(b.dataset.quickRead);
    });
  });

  if (selectedBook) {
    container.querySelector('#lib-ins-read')?.addEventListener('click', () => openItemInReader(selectedBook.filePath));
    container.querySelector('#lib-ins-reload')?.addEventListener('click', () => reloadSingleBook(selectedBook));
    container.querySelector('#lib-ins-reveal')?.addEventListener('click', () => {
      api.revealInFileExplorer(selectedBook.filePath).catch((err) => hooks.toast(`Reveal failed: ${err}`));
    });
    const runBookValidation = async () => {
      const diags = await api.validateEPUBFile(selectedBook.filePath);
      if (hooks.showDiagnostics) hooks.showDiagnostics(diags, selectedBook.fileName);
      await reloadAndRender();
    };
    container.querySelector('#lib-ins-val')?.addEventListener('click', runBookValidation);
    container.querySelector('#lib-ins-reval')?.addEventListener('click', runBookValidation);
    container.querySelector('#lib-ins-shelf')?.addEventListener('change', async (e) => {
      await api.updateLibraryBookShelf(selectedBook.id, e.target.value);
      hooks.toast(`Moved "${selectedBook.title}" to ${e.target.value}`);
      await reloadAndRender();
    });
    const saveDewey = async () => {
      const val = (container.querySelector('#lib-ins-dewey')?.value || '').trim();
      await api.updateLibraryBookDewey(selectedBook.id, val);
      hooks.toast(val ? `Set Dewey Decimal ${val} on "${selectedBook.title}"` : `Cleared Dewey Decimal on "${selectedBook.title}"`);
      await reloadAndRender();
    };
    container.querySelector('#lib-ins-dewey-save')?.addEventListener('click', saveDewey);
    container.querySelector('#lib-ins-dewey')?.addEventListener('keydown', (e) => { if (e.key === 'Enter') saveDewey(); });
    container.querySelector('#lib-desc-html-chk')?.addEventListener('change', (e) => {
      st.renderDescHTML = Boolean(e.target.checked);
      renderLibraryTab(container, tab, hooks);
    });
    container.querySelectorAll('[data-desc-href]').forEach((a) => {
      a.addEventListener('click', (e) => {
        e.preventDefault();
        api.openExternalURL(a.dataset.descHref).catch(() => {});
      });
    });
    container.querySelector('#lib-ins-remove')?.addEventListener('click', async () => {
      await api.removeLibraryBook(selectedBook.id);
      st.selectedId = null;
      hooks.toast(`Removed "${selectedBook.title}" from ${isPDF ? 'PDF Collection' : 'EPUB Library'}`);
      await reloadAndRender();
    });
    container.querySelectorAll('[data-copy]').forEach((b) => {
      b.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(b.dataset.copy || '');
          hooks.toast('Copied checksum to clipboard');
        } catch (_) {}
      });
    });
  }
}
