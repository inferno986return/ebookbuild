// Lean in-window VS Code-style Special Tabs:
// 1. EPUB Reader Tab (1-Page / 2-Page Spread + Full Nested TOC + Landmarks + Full Pagination + Safe Links + Full-Screen)
// 2. PDF Reader Tab  (1-Page / 2-Page Spread + Zoom + Full-Screen)
// 3. Go RE2 Regex Lab & Reference Tab (Live Go regexp tester + Original E-Book Regex Reference)

import { api } from './api.js';
import { escapeHTML, renderMarkdownToHTML } from './editor.js';
import {
  ANNOTATION_HIGHLIGHT_CSS,
  isFootnoteRefAnchor,
  extractFootnoteContent,
  showFootnotePopup,
  applyHighlightsToDoc,
  bindSelectionOverlay,
  closeReaderPopovers,
} from './reader-overlays.js';

const FONT_STACKS = {
  'book-literata': '',
  'book-default': '',
  'serif-literata': '"Literata", Georgia, serif',
  'serif-source': '"Source Serif 4", "Literata", Georgia, serif',
  'serif-garamontio': '"Garamontio", Garamond, "Literata", Georgia, serif',
  'sans': '-apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif',
};

const PAPER_STYLES = {
  light: { bg: '#FFFFFF', fg: '#1B1B1B', link: '#B4171D' },
  sepia: { bg: '#F5EFE0', fg: '#33281A', link: '#8E2800' },
  dark:  { bg: '#1A1B1E', fg: '#DCDCDC', link: '#FF7B72' },
};

const BUNDLED_LITERATA_CSS = () => {
  const origin = window.location.origin || '';
  return `
@font-face {
  font-family: "Literata";
  src: url("${origin}/fonts/Literata-Roman.ttf") format("truetype");
  font-weight: 200 900;
  font-style: normal;
  font-display: swap;
}
@font-face {
  font-family: "Literata";
  src: url("${origin}/fonts/Literata-Italic.ttf") format("truetype");
  font-weight: 200 900;
  font-style: italic;
  font-display: swap;
}
`;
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
// 1. LEAN EPUB READER TAB (1-Page / 2-Page Spread + Full TOC + Landmarks + Full-Screen)
// =============================================================================
export function renderEPUBReaderTab(container, tab, hooks) {
  const book = tab.epubBook;
  if (!book) {
    container.innerHTML = '<div class="empty-state">No EPUB loaded.</div>';
    return;
  }
  if (!tab.readerState) {
    tab.readerState = {
      chapterIdx: 0,
      pendingFragment: '',
      snapToLastPage: false,
      spread: 2,              // 1 or 2 pages
      paper: 'light',         // light | sepia | dark
      font: 'book-literata',  // keep embedded @font-face headings + use bundled Literata for serif
      fontSize: 16,
      tocOpen: true,          // show TOC & landmarks cleanly by default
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
  const projectKey = hooks.getProjectPath ? (hooks.getProjectPath() || book.filePath) : book.filePath;
  const flatTOC = flattenTOCItems(book.toc && book.toc.length ? book.toc : []);
  const landmarks = book.landmarks || [];

  const tocHTML = flatTOC.length
    ? flatTOC.map((it, idx) => {
        const isCurrent = ch && it.href === ch.href && (!it.fragment || it.fragment === rs.activeFragment);
        const indentPx = 8 + Math.min(5, it.depth || 0) * 14;
        return `
          <button type="button"
                  class="reader-toc-item ${it.depth > 0 ? 'reader-toc-sub' : ''} ${isCurrent ? 'active' : ''}"
                  style="padding-left:${indentPx}px"
                  data-toc-idx="${idx}"
                  title="${escapeHTML(it.title)}">
            ${it.depth > 0 ? '↳ ' : ''}${escapeHTML(it.title)}
          </button>
        `;
      }).join('')
    : book.chapters.map((c) => `
        <button type="button" class="reader-toc-item ${c.index === rs.chapterIdx ? 'active' : ''}" data-ch="${c.index}">
          ${c.index + 1}. ${escapeHTML(c.title)}
        </button>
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

  container.className = `special-tab-view reader-shell ${rs.fullscreen ? 'reader-fullscreen' : ''}`;
  container.innerHTML = `
    <div class="reader-toolbar">
      <div class="reader-tb-group">
        <button class="small-btn ${rs.tocOpen ? 'active-btn' : ''}" id="er-toc-btn" title="Toggle Contents &amp; Landmarks">☰ Contents</button>
        <span class="reader-book-title" title="${escapeHTML(book.filePath)}">${escapeHTML(book.title)}</span>
        ${book.author ? `<span class="reader-book-sub">by ${escapeHTML(book.author)}</span>` : ''}
      </div>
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
        <select id="er-font" class="reader-select" title="Reading Font">
          <option value="book-literata" ${rs.font === 'book-literata' ? 'selected' : ''}>Book CSS + Literata</option>
          <option value="book-default" ${rs.font === 'book-default' ? 'selected' : ''}>Book CSS (System)</option>
          <option value="serif-literata" ${rs.font === 'serif-literata' ? 'selected' : ''}>Force: Literata</option>
          <option value="serif-source" ${rs.font === 'serif-source' ? 'selected' : ''}>Force: Source Serif 4</option>
          <option value="serif-garamontio" ${rs.font === 'serif-garamontio' ? 'selected' : ''}>Force: Garamontio</option>
          <option value="sans" ${rs.font === 'sans' ? 'selected' : ''}>Force: Sans-Serif</option>
        </select>
        <button class="small-btn" id="er-font-dec" title="Smaller Text">A-</button>
        <button class="small-btn" id="er-font-inc" title="Larger Text">A+</button>
        <select id="er-paper" class="reader-select" title="Page Theme">
          <option value="light" ${rs.paper === 'light' ? 'selected' : ''}>Paper</option>
          <option value="sepia" ${rs.paper === 'sepia' ? 'selected' : ''}>Sepia</option>
          <option value="dark" ${rs.paper === 'dark' ? 'selected' : ''}>Night</option>
        </select>
        <button class="small-btn ${rs.fullscreen ? 'active-btn' : ''}" id="er-fs" title="Toggle Full-Screen Reading (Esc to exit)">${rs.fullscreen ? '✕ Exit Full' : '⛶ Full Screen'}</button>
      </div>
    </div>

    <div class="reader-body">
      <aside class="reader-toc ${rs.tocOpen ? '' : 'hidden'}" id="er-toc">
        <div class="ann-drawer-tabs">
          <button type="button" class="ann-drawer-tab ${rs.drawerTab !== 'notes' ? 'active' : ''}" id="er-dtab-toc">Contents</button>
          <button type="button" class="ann-drawer-tab ${rs.drawerTab === 'notes' ? 'active' : ''}" id="er-dtab-notes">Notes (<span id="er-notes-count">${rs.annotations.length}</span>)</button>
        </div>
        <div id="er-pane-toc" class="${rs.drawerTab === 'notes' ? 'hidden' : ''}" style="display:flex;flex-direction:column;flex:1;min-height:0">
          ${landmarksHTML}
          <div class="reader-toc-head">Table of Contents (${flatTOC.length || book.chapters.length})</div>
          <div class="reader-toc-list">${tocHTML}</div>
        </div>
        <div id="er-pane-notes" class="${rs.drawerTab !== 'notes' ? 'hidden' : ''}" style="display:flex;flex-direction:column;flex:1;min-height:0">
          <div class="ann-filter-row">
            ${['all', 'red', 'yellow', 'blue', 'green'].map((c) => `
              <button type="button" class="small-btn ${rs.annFilter === c ? 'active-btn' : ''}" data-ann-filter="${c}">${c === 'all' ? 'All' : c[0].toUpperCase() + c.slice(1)}</button>
            `).join('')}
          </div>
          <div class="reader-toc-list" id="er-notes-list"></div>
        </div>
      </aside>

      <div class="reader-viewport reader-paper-${rs.paper}">
        <div class="epub-book-surface spread-${rs.spread}" id="er-surface">
          ${rs.spread === 2 ? '<div class="book-spine-gutter" aria-hidden="true"></div>' : ''}
          <iframe id="er-frame" class="epub-reader-frame" title="EPUB Reader"></iframe>
        </div>
      </div>
    </div>
  `;

  const frame = container.querySelector('#er-frame');
  const pageInfo = container.querySelector('#er-page-info');
  let currentStepPx = 1;
  let resizeObserver = null;

  function updatePageDisplay() {
    const doc = frame.contentDocument;
    if (!doc) return;
    const track = doc.getElementById('studio-epub-track');
    if (track) {
      track.style.transform = `translate3d(-${rs.pageIndex * currentStepPx}px, 0, 0)`;
    }
    if (pageInfo) {
      const unit = rs.spread === 2 ? 'Spread' : 'Page';
      pageInfo.textContent = `Ch ${rs.chapterIdx + 1}/${book.chapters.length} · ${unit} ${rs.pageIndex + 1}/${rs.pageCount}`;
    }
  }

  function scrollToFragmentInTrack(fragment) {
    const doc = frame.contentDocument;
    if (!doc) return;
    const track = doc.getElementById('studio-epub-track');
    if (!track) return;
    if (!fragment) {
      rs.pageIndex = 0;
      updatePageDisplay();
      return;
    }
    const target = doc.getElementById(fragment) || doc.querySelector(`[name="${CSS.escape(fragment)}"]`);
    if (!target) {
      rs.pageIndex = 0;
      updatePageDisplay();
      return;
    }
    // Disable CSS transition and force synchronous layout before measuring so multi-column coordinates are exact
    track.style.transition = 'none';
    track.style.transform = 'none';
    void track.offsetWidth;

    const trackLeft = track.getBoundingClientRect().left;
    let targetRect = target.getBoundingClientRect();
    // If target is an empty anchor (<a id="..."/>), fall back to its parent heading/paragraph rect
    if (targetRect.width === 0 && targetRect.height === 0 && target.parentElement) {
      targetRect = target.parentElement.getBoundingClientRect();
    }
    const relX = Math.max(0, targetRect.left - trackLeft);
    rs.pageIndex = Math.min(rs.pageCount - 1, Math.max(0, Math.floor((relX + 2) / currentStepPx)));
    updatePageDisplay();
    requestAnimationFrame(() => {
      if (track) track.style.transition = 'transform 0.14s ease-out';
    });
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
      // Update active highlight in TOC without reloading iframe
      container.querySelectorAll('[data-toc-idx]').forEach((btn) => {
        const it = flatTOC[Number(btn.dataset.tocIdx)];
        const active = it && it.href === rs.activeHref && (!it.fragment ? !rs.activeFragment : it.fragment === rs.activeFragment);
        btn.classList.toggle('active', Boolean(active));
      });
      return;
    }
    rs.pageIndex = 0;
    renderEPUBReaderTab(container, tab, hooks);
  }

  function applyPaginationAndStyle() {
    const doc = frame.contentDocument;
    if (!doc || !doc.body) return;

    const surface = container.querySelector('#er-surface');
    if (!surface) return;
    const rect = surface.getBoundingClientRect();
    if (rect.width < 80 || rect.height < 80) return;

    // Wrap body children once inside a dedicated paginated column track so translate3d
    // turns every single page (including partial last pages) without browser scrollLeft clamping.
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

    const padX = rs.spread === 2 ? 44 : 42;
    const padY = 28;
    const gap = rs.spread === 2 ? 56 : 40;
    const innerH = Math.max(220, Math.floor(rect.height - padY * 2));
    const rawW = Math.max(260, Math.floor(rect.width - padX * 2));

    let colW, viewW;
    if (rs.spread === 2) {
      colW = Math.max(140, Math.floor((rawW - gap) / 2));
      viewW = colW * 2 + gap;
    } else {
      colW = rawW;
      viewW = rawW;
    }
    currentStepPx = viewW + gap;

    const pal = PAPER_STYLES[rs.paper] || PAPER_STYLES.light;
    const fontStack = FONT_STACKS[rs.font] || '';

    // In "book-literata" mode, preserve embedded @font-face fonts (like YoungSerif-Bold) while
    // mapping bare generic "font-family: serif" rules in the book's stylesheets to bundled Literata!
    if (rs.font === 'book-literata') {
      try {
        for (const sheet of Array.from(doc.styleSheets || [])) {
          if (sheet.ownerNode && sheet.ownerNode.id === 'studio-epub-reader-style') continue;
          let rules;
          try { rules = sheet.cssRules; } catch (_) { continue; }
          for (const rule of Array.from(rules || [])) {
            if (rule.style && rule.style.fontFamily) {
              const ff = rule.style.fontFamily.trim().toLowerCase();
              if (ff === 'serif') {
                rule.style.fontFamily = '"Literata", Georgia, serif';
              }
            }
          }
        }
      } catch (_) {}
    }

    const fontRule = rs.font === 'book-literata'
      ? `#studio-epub-track { font-family: "Literata", Georgia, serif; }`
      : fontStack
        ? `#studio-epub-track, #studio-epub-track h1, #studio-epub-track h2, #studio-epub-track h3, #studio-epub-track h4, #studio-epub-track h5, #studio-epub-track h6, #studio-epub-track p, #studio-epub-track li, #studio-epub-track blockquote, #studio-epub-track dd, #studio-epub-track dt, #studio-epub-track table, #studio-epub-track th, #studio-epub-track td, #studio-epub-track caption, #studio-epub-track div, #studio-epub-track span { font-family: ${fontStack} !important; }`
        : '';

    let styleEl = doc.getElementById('studio-epub-reader-style');
    if (!styleEl) {
      styleEl = doc.createElement('style');
      styleEl.id = 'studio-epub-reader-style';
      (doc.head || doc.documentElement).appendChild(styleEl);
    }

    styleEl.textContent = `
      ${BUNDLED_LITERATA_CSS()}
      ${ANNOTATION_HIGHLIGHT_CSS}
      html, body {
        margin: 0 !important;
        padding: 0 !important;
        width: 100% !important;
        height: 100% !important;
        overflow: hidden !important;
        background: ${pal.bg} !important;
        color: ${pal.fg} !important;
      }
      #studio-epub-viewport {
        width: ${viewW}px !important;
        height: ${innerH}px !important;
        margin: ${padY}px auto 0 auto !important;
        overflow: hidden !important;
        position: relative !important;
        box-sizing: border-box !important;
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
        transition: transform 0.14s ease-out;
        will-change: transform;
      }
      ${fontRule}
      #studio-epub-track a { color: ${pal.link} !important; cursor: pointer !important; }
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
    updatePageDisplay();
    requestAnimationFrame(() => {
      if (track) track.style.transition = 'transform 0.14s ease-out';
    });
  }

  function goPage(delta) {
    rs.pendingFragment = '';
    const next = rs.pageIndex + delta;
    if (next >= 0 && next < rs.pageCount) {
      rs.pageIndex = next;
      updatePageDisplay();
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

      // Google Play Books-style popup for footnote / citation / endnote refs!
      if (isFootnoteRefAnchor(anchor, resolved.fragment)) {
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

      const surface = container.querySelector('#er-surface');
      if (surface && typeof ResizeObserver !== 'undefined') {
        resizeObserver = new ResizeObserver(() => applyPaginationAndStyle());
        resizeObserver.observe(surface);
      }
    };
    frame.src = `/epub-reader/${encodeURIComponent(book.sessionID || book.sessionId)}/${encodedHref}`;
  }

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
  container.querySelector('#er-font').addEventListener('change', (e) => {
    rs.font = e.target.value;
    renderEPUBReaderTab(container, tab, hooks);
  });
  container.querySelector('#er-paper').addEventListener('change', (e) => {
    rs.paper = e.target.value;
    renderEPUBReaderTab(container, tab, hooks);
  });
  container.querySelector('#er-font-dec').addEventListener('click', () => {
    rs.fontSize = Math.max(12, rs.fontSize - 1);
    applyPaginationAndStyle();
  });
  container.querySelector('#er-font-inc').addEventListener('click', () => {
    rs.fontSize = Math.min(28, rs.fontSize + 1);
    applyPaginationAndStyle();
  });
  container.querySelector('#er-fs').addEventListener('click', () => {
    rs.fullscreen = !rs.fullscreen;
    renderEPUBReaderTab(container, tab, hooks);
  });

  // Nested TOC click handlers (with fragment anchor jumping!)
  container.querySelectorAll('[data-toc-idx]').forEach((b) => {
    b.addEventListener('click', () => {
      const it = flatTOC[Number(b.dataset.tocIdx)];
      if (!it) return;
      if (it.chapterIndex >= 0) {
        jumpToChapterAndFragment(it.chapterIndex, it.fragment || '', false);
      } else {
        hooks.toast(`TOC target "${it.href}" is missing from this EPUB archive`);
      }
    });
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

  // Spine fallback buttons
  container.querySelectorAll('[data-ch]').forEach((b) => {
    b.addEventListener('click', () => {
      jumpToChapterAndFragment(Number(b.dataset.ch), '', false);
    });
  });

  tab._onKey = (e) => {
    if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); goPage(1); }
    else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); goPage(-1); }
    else if (e.key === 'Escape' && rs.fullscreen) {
      rs.fullscreen = false;
      renderEPUBReaderTab(container, tab, hooks);
    }
  };
}

// =============================================================================
// 2. LEAN PDF READER TAB (1-Page / 2-Page Spread + Zoom + Full-Screen)
// =============================================================================
export function renderPDFReaderTab(container, tab, hooks) {
  const pdf = tab.pdfDoc;
  if (!pdf) {
    container.innerHTML = '<div class="empty-state">No PDF loaded.</div>';
    return;
  }
  if (!tab.pdfState) {
    tab.pdfState = {
      page: 1,
      spread: 1,        // 1 or 2 pages
      zoom: 'page-fit', // page-fit | page-width | 75 | 100 | 125 | 150
      fullscreen: false,
    };
  }
  const ps = tab.pdfState;
  const sizeKB = pdf.sizeBytes ? `${(pdf.sizeBytes / 1024).toFixed(0)} KB` : '';

  const buildPDFUrl = (pageNum) => {
    const base = pdf.url;
    const zParam = (ps.zoom === 'page-fit') ? 'view=Fit'
      : (ps.zoom === 'page-width') ? 'view=FitH'
      : `zoom=${ps.zoom}`;
    return `${base}#toolbar=0&navpanes=0&scrollbar=1&page=${pageNum}&${zParam}`;
  };

  container.className = `special-tab-view reader-shell ${ps.fullscreen ? 'reader-fullscreen' : ''}`;
  container.innerHTML = `
    <div class="reader-toolbar">
      <div class="reader-tb-group">
        <span class="reader-book-title" title="${escapeHTML(pdf.filePath)}">${escapeHTML(pdf.fileName)}</span>
        ${sizeKB ? `<span class="reader-book-sub">${sizeKB}</span>` : ''}
      </div>
      <div class="reader-tb-group">
        <button class="small-btn" id="pr-prev" title="Previous ${ps.spread === 2 ? 'Spread' : 'Page'} (←)">◀</button>
        <label class="reader-page-jump">
          Page <input type="number" id="pr-page-num" min="1" value="${ps.page}" />
          ${ps.spread === 2 ? `<span class="reader-book-sub">– ${ps.page + 1}</span>` : ''}
        </label>
        <button class="small-btn" id="pr-next" title="Next ${ps.spread === 2 ? 'Spread' : 'Page'} (→)">▶</button>
      </div>
      <div class="reader-tb-group">
        <div class="seg-group">
          <button class="seg-btn ${ps.spread === 1 ? 'active' : ''}" data-pdf-spread="1" title="Single Page View">1 Page</button>
          <button class="seg-btn ${ps.spread === 2 ? 'active' : ''}" data-pdf-spread="2" title="Two-Page Book Spread">2 Pages</button>
        </div>
        <select id="pr-zoom" class="reader-select" title="PDF Zoom">
          <option value="page-fit" ${ps.zoom === 'page-fit' ? 'selected' : ''}>Fit Page</option>
          <option value="page-width" ${ps.zoom === 'page-width' ? 'selected' : ''}>Fit Width</option>
          <option value="75" ${ps.zoom === '75' ? 'selected' : ''}>75%</option>
          <option value="100" ${ps.zoom === '100' ? 'selected' : ''}>100%</option>
          <option value="125" ${ps.zoom === '125' ? 'selected' : ''}>125%</option>
          <option value="150" ${ps.zoom === '150' ? 'selected' : ''}>150%</option>
        </select>
        <button class="small-btn ${ps.fullscreen ? 'active-btn' : ''}" id="pr-fs" title="Toggle Full-Screen PDF View (Esc to exit)">${ps.fullscreen ? '✕ Exit Full' : '⛶ Full Screen'}</button>
      </div>
    </div>

    <div class="reader-body">
      <div class="pdf-stage spread-${ps.spread}">
        <iframe class="pdf-frame" src="${buildPDFUrl(ps.page)}" title="PDF Page ${ps.page}"></iframe>
        ${ps.spread === 2 ? `<iframe class="pdf-frame" src="${buildPDFUrl(ps.page + 1)}" title="PDF Page ${ps.page + 1}"></iframe>` : ''}
      </div>
    </div>
  `;

  const step = ps.spread === 2 ? 2 : 1;
  container.querySelector('#pr-prev').addEventListener('click', () => {
    ps.page = Math.max(1, ps.page - step);
    renderPDFReaderTab(container, tab, hooks);
  });
  container.querySelector('#pr-next').addEventListener('click', () => {
    ps.page = ps.page + step;
    renderPDFReaderTab(container, tab, hooks);
  });
  container.querySelector('#pr-page-num').addEventListener('change', (e) => {
    ps.page = Math.max(1, parseInt(e.target.value, 10) || 1);
    renderPDFReaderTab(container, tab, hooks);
  });
  container.querySelectorAll('[data-pdf-spread]').forEach((b) => {
    b.addEventListener('click', () => {
      ps.spread = Number(b.dataset.pdfSpread);
      renderPDFReaderTab(container, tab, hooks);
    });
  });
  container.querySelector('#pr-zoom').addEventListener('change', (e) => {
    ps.zoom = e.target.value;
    renderPDFReaderTab(container, tab, hooks);
  });
  container.querySelector('#pr-fs').addEventListener('click', () => {
    ps.fullscreen = !ps.fullscreen;
    renderPDFReaderTab(container, tab, hooks);
  });

  tab._onKey = (e) => {
    if (e.key === 'ArrowRight' || e.key === 'PageDown') {
      e.preventDefault();
      ps.page += step;
      renderPDFReaderTab(container, tab, hooks);
    } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
      e.preventDefault();
      ps.page = Math.max(1, ps.page - step);
      renderPDFReaderTab(container, tab, hooks);
    } else if (e.key === 'Escape' && ps.fullscreen) {
      ps.fullscreen = false;
      renderPDFReaderTab(container, tab, hooks);
    }
  };
}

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
        <div style="display:flex;gap:6px">
          <button class="btn" id="rl-load-active">Load Active Editor</button>
          <button class="btn btn-primary" id="rl-apply-active">Apply to Active Editor</button>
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
          <div class="mini-card-head"><span>E-Book Production Recipes (Click to Load)</span></div>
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

  runEval();
}

// =============================================================================
// 4. DEDICATED MARKDOWN READER TAB (Sans-Serif by default, separate from XHTML & EPUB)
// =============================================================================
export function renderMarkdownReaderTab(container, tab, hooks) {
  if (!tab.mdReaderState) {
    tab.mdReaderState = {
      font: 'sans',     // Sans-serif by default!
      paper: 'light',   // light | sepia | dark
      fontSize: 15,
      fullscreen: false,
    };
  }
  const ms = tab.mdReaderState;
  const content = hooks.getMarkdownSource ? hooks.getMarkdownSource(tab.sourcePath) : (tab.mdContent || '');

  container.className = `special-tab-view reader-shell ${ms.fullscreen ? 'reader-fullscreen' : ''}`;
  container.innerHTML = `
    <div class="reader-toolbar">
      <div class="reader-tb-group">
        <span class="tab-badge">MD Reader</span>
        <span class="reader-book-title" title="${escapeHTML(tab.sourcePath || tab.name)}">${escapeHTML(tab.name)}</span>
      </div>
      <div class="reader-tb-group">
        <select id="mr-font" class="reader-select" title="Markdown Reader Font (Sans-Serif default)">
          <option value="sans" ${ms.font === 'sans' ? 'selected' : ''}>Sans-Serif (Default)</option>
          <option value="serif" ${ms.font === 'serif' ? 'selected' : ''}>Serif (Literata)</option>
          <option value="mono" ${ms.font === 'mono' ? 'selected' : ''}>Monospace</option>
        </select>
        <button class="small-btn" id="mr-dec" title="Smaller Text">A-</button>
        <span class="reader-page-info">${ms.fontSize}px</span>
        <button class="small-btn" id="mr-inc" title="Larger Text">A+</button>
        <select id="mr-paper" class="reader-select" title="Reader Theme">
          <option value="light" ${ms.paper === 'light' ? 'selected' : ''}>Light</option>
          <option value="sepia" ${ms.paper === 'sepia' ? 'selected' : ''}>Sepia</option>
          <option value="dark" ${ms.paper === 'dark' ? 'selected' : ''}>Dark</option>
        </select>
        ${tab.sourcePath ? '<button class="small-btn" id="mr-edit" title="Edit Markdown Source">Edit Source</button>' : ''}
        ${tab.sourcePath ? '<button class="small-btn" id="mr-to-xhtml" title="Convert Markdown to EPUB 3 XHTML Chapter">MD → XHTML</button>' : ''}
        <button class="small-btn ${ms.fullscreen ? 'active-btn' : ''}" id="mr-fs" title="Toggle Full-Screen (Esc to exit)">${ms.fullscreen ? '✕ Exit Full' : '⛶ Full Screen'}</button>
      </div>
    </div>
    <div class="reader-body">
      <iframe id="mr-frame" class="epub-reader-frame" sandbox="allow-same-origin" title="Markdown Reader"></iframe>
    </div>
  `;

  const frame = container.querySelector('#mr-frame');
  frame.onload = () => {
    const doc = frame.contentDocument;
    if (!doc) return;
    doc.addEventListener('click', (e) => {
      const a = e.target?.closest ? e.target.closest('a[href]') : null;
      if (!a) return;
      const href = (a.getAttribute('href') || '').trim();
      if (!href) return;
      e.preventDefault();
      if (/^(https?:|mailto:)/i.test(href)) {
        api.openExternalURL(href).catch(() => {});
      } else if (href.startsWith('#')) {
        doc.getElementById(href.slice(1))?.scrollIntoView({ behavior: 'smooth' });
      }
    }, true);
  };
  frame.srcdoc = renderMarkdownToHTML(content, { font: ms.font, paper: ms.paper, fontSize: ms.fontSize });

  container.querySelector('#mr-font').addEventListener('change', (e) => {
    ms.font = e.target.value;
    renderMarkdownReaderTab(container, tab, hooks);
  });
  container.querySelector('#mr-paper').addEventListener('change', (e) => {
    ms.paper = e.target.value;
    renderMarkdownReaderTab(container, tab, hooks);
  });
  container.querySelector('#mr-dec').addEventListener('click', () => {
    ms.fontSize = Math.max(11, ms.fontSize - 1);
    renderMarkdownReaderTab(container, tab, hooks);
  });
  container.querySelector('#mr-inc').addEventListener('click', () => {
    ms.fontSize = Math.min(26, ms.fontSize + 1);
    renderMarkdownReaderTab(container, tab, hooks);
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

  tab._onKey = (e) => {
    if (e.key === 'Escape' && ms.fullscreen) {
      ms.fullscreen = false;
      renderMarkdownReaderTab(container, tab, hooks);
    }
  };
}
