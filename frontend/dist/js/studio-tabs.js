// Lean in-window VS Code-style Special Tabs:
// 1. EPUB Reader Tab (1-Page / 2-Page Spread + Full Nested TOC + Landmarks + Full Pagination + Safe Links + Full-Screen)
// 2. PDF Reader Tab  (1-Page / 2-Page Spread + Zoom + Full-Screen)
// 3. Go RE2 Regex Lab & Reference Tab (Live Go regexp tester + Original E-Book Regex Reference)

import { api } from './api.js';
import { escapeHTML, renderMarkdownToHTML } from './editor.js';
import { bundledFontFaceCSS, READER_FONT_STACKS, renderReaderFontOptionsHTML } from './fonts.js';
import {
  ANNOTATION_HIGHLIGHT_CSS,
  isFootnoteRefAnchor,
  extractFootnoteContent,
  showFootnotePopup,
  applyHighlightsToDoc,
  bindSelectionOverlay,
  closeReaderPopovers,
} from './reader-overlays.js';

const PAPER_STYLES = {
  light: { bg: '#FFFFFF', fg: '#1B1B1B', link: '#B4171D' },
  sepia: { bg: '#F5EFE0', fg: '#33281A', link: '#8E2800' },
  dark:  { bg: '#1A1B1E', fg: '#DCDCDC', link: '#FF7B72' },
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
          ${renderReaderFontOptionsHTML(rs.font)}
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
    const fontStack = READER_FONT_STACKS[rs.font] || '';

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
// 4. DEDICATED MINIMAL MARKDOWN READER TAB (Clean, Airy Sans-Serif by Default)
// =============================================================================
export function renderMarkdownReaderTab(container, tab, hooks) {
  if (!tab.mdReaderState) {
    tab.mdReaderState = {
      font: 'sans',     // Clean minimal sans-serif by default
      paper: 'light',   // light | dark
      fontSize: 15.5,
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
        <button class="small-btn" id="mr-font-toggle" title="Toggle Sans-Serif / Serif">${ms.font === 'sans' ? 'Sans' : 'Serif'}</button>
        <button class="small-btn" id="mr-theme-toggle" title="Toggle Light / Dark">${ms.paper === 'dark' ? 'Dark' : 'Light'}</button>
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

  container.querySelector('#mr-font-toggle').addEventListener('click', () => {
    ms.font = ms.font === 'sans' ? 'serif' : 'sans';
    renderMarkdownReaderTab(container, tab, hooks);
  });
  container.querySelector('#mr-theme-toggle').addEventListener('click', () => {
    ms.paper = ms.paper === 'dark' ? 'light' : 'dark';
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
// 6. EPUB LIBRARY TAB (Calibre / Google Play Books / Apple Books / ADE Replacement)
// =============================================================================
const LIBRARY_SHELVES = ['All Books', 'Studio Builds', 'Proofs / ARCs', 'Published', 'Reference'];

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
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export async function renderEPUBLibraryTab(container, tab, hooks) {
  if (!tab.libState) {
    tab.libState = {
      viewMode: 'grid', // 'grid' | 'list' | 'compact'
      sortBy: 'added_desc',
      shelf: 'All Books',
      query: '',
      books: [],
      selectedId: null,
      loaded: false,
    };
  }
  const st = tab.libState;

  if (!st.loaded) {
    try {
      st.books = await api.listLibraryBooks(st.sortBy, st.shelf, st.query);
      st.loaded = true;
      if (!st.selectedId && st.books.length) st.selectedId = st.books[0].id;
    } catch (_) {
      st.books = [];
    }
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

  const validationBadgeMarkup = (b) => {
    if (!b.validatedAt) return '<span class="lib-val-pill muted">Unchecked</span>';
    const e = b.errorsCount || 0;
    const w = b.warningsCount || 0;
    if (e > 0) return `<span class="lib-val-pill err" title="${e} error(s), ${w} warning(s)">✕ ${e} err${w ? ` · ${w} warn` : ''}</span>`;
    if (w > 0) return `<span class="lib-val-pill warn" title="0 errors, ${w} warning(s)">⚠ ${w} warn</span>`;
    return '<span class="lib-val-pill clean" title="0 errors, 0 warnings">✓ Clean</span>';
  };

  const coverMarkup = (b) => b.coverDataUrl
    ? `<img src="${b.coverDataUrl}" alt="${escapeHTML(b.title)}" />`
    : `<div class="lib-cover-fallback">
         <div class="lib-cover-fallback-title">${escapeHTML(b.title)}</div>
         <div class="lib-cover-fallback-author">${escapeHTML(b.author || 'Unknown Author')}</div>
       </div>`;

  let bodyMarkup = '';
  if (!st.books.length) {
    bodyMarkup = `
      <div class="lib-grid-scroll">
        <div class="mini-card" style="max-width:520px;margin:32px auto;padding:22px;text-align:center">
          <strong style="font-size:15px;color:var(--fg-strong)">Your EPUB Library is Ready</strong>
          <p class="mini-card-sub" style="margin:8px 0 14px;line-height:1.55">
            Replace Adobe Digital Editions: add any <code>.epub</code> files, scan an entire folder of e-books, or build a book in Ebookbuild Studio (freshly compiled EPUBs are added automatically with compile date &amp; checksums).
          </p>
          <div style="display:flex;justify-content:center;gap:8px;flex-wrap:wrap">
            <button type="button" class="btn btn-primary" id="lib-empty-add">+ Add EPUB File(s)…</button>
            <button type="button" class="btn" id="lib-empty-scan">Scan Folder for EPUBs…</button>
          </div>
        </div>
      </div>
    `;
  } else if (st.viewMode === 'grid') {
    bodyMarkup = `
      <div class="lib-grid-scroll">
        <div class="lib-cover-grid">
          ${st.books.map((b) => `
            <div class="lib-book-card ${selectedBook && b.id === selectedBook.id ? 'selected' : ''}" data-lib-id="${b.id}" data-lib-path="${escapeHTML(b.filePath)}">
              <div class="lib-cover-box">
                ${coverMarkup(b)}
                <span class="lib-cover-badge">EPUB ${escapeHTML(b.epubVersion || '3')}</span>
              </div>
              <div class="lib-card-title" title="${escapeHTML(b.title)}">${escapeHTML(b.title)}</div>
              <div class="lib-card-author" title="${escapeHTML(b.author)}">${escapeHTML(b.author || 'Unknown Author')}</div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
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
              <th>EPUB</th>
              <th>Compiled</th>
              <th>Size</th>
              <th>Validation</th>
              <th>SHA-256</th>
              <th>Shelf</th>
            </tr>
          </thead>
          <tbody>
            ${st.books.map((b) => `
              <tr class="${selectedBook && b.id === selectedBook.id ? 'active' : ''}" data-lib-id="${b.id}" data-lib-path="${escapeHTML(b.filePath)}" style="cursor:pointer;${selectedBook && b.id === selectedBook.id ? 'background:var(--accent-soft)' : ''}">
                <td>${b.coverDataUrl ? `<img class="lib-thumb" src="${b.coverDataUrl}" alt=""/>` : '<span class="tab-badge">EPUB</span>'}</td>
                <td style="font-family:inherit;font-weight:600;color:var(--fg-strong)">${escapeHTML(b.title)}</td>
                <td style="font-family:inherit">${escapeHTML(b.author || '—')}</td>
                <td style="font-family:inherit">${escapeHTML(b.publisher || '—')}</td>
                <td>${escapeHTML(b.epubVersion || '—')}</td>
                <td>${escapeHTML(formatDateShort(b.compiledAt))}</td>
                <td>${formatSize(b.fileSize)}</td>
                <td>${validationBadgeMarkup(b)}</td>
                <td title="${escapeHTML(b.sha256)}">${escapeHTML((b.sha256 || '').slice(0, 14))}…</td>
                <td style="font-family:inherit">${escapeHTML(b.shelf)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  } else {
    bodyMarkup = `
      <div class="lib-grid-scroll">
        ${st.books.map((b) => `
          <div class="lib-compact-row ${selectedBook && b.id === selectedBook.id ? 'selected' : ''}" data-lib-id="${b.id}" data-lib-path="${escapeHTML(b.filePath)}">
            ${b.coverDataUrl ? `<img class="lib-thumb" src="${b.coverDataUrl}" alt=""/>` : '<span class="tab-badge">EPUB</span>'}
            <div style="flex:1;min-width:0">
              <div class="lib-card-title">${escapeHTML(b.title)}</div>
              <div class="lib-card-author">${escapeHTML(b.author || 'Unknown Author')} · ${escapeHTML(b.publisher || '—')} · Compiled ${escapeHTML(formatDateShort(b.compiledAt))} · ${formatSize(b.fileSize)}</div>
            </div>
            ${validationBadgeMarkup(b)}
            <button type="button" class="small-btn" data-quick-read="${escapeHTML(b.filePath)}">Read</button>
          </div>
        `).join('')}
      </div>
    `;
  }

  const inspectorHTML = selectedBook
    ? `
      <aside class="lib-inspector">
        <div class="lib-inspector-cover">${coverMarkup(selectedBook)}</div>
        <div style="text-align:center;margin-bottom:10px">
          <div style="font-size:15px;font-weight:700;color:var(--fg-strong)">${escapeHTML(selectedBook.title)}</div>
          <div class="mini-card-sub">${escapeHTML(selectedBook.author || 'Unknown Author')}</div>
        </div>
        <div style="display:flex;gap:6px;margin-bottom:10px">
          <button type="button" class="btn btn-primary" style="flex:1" id="lib-ins-read">📖 Open in EPUB Reader</button>
          <button type="button" class="btn" id="lib-ins-val" title="Validate EPUB with Go Validator">Validate</button>
        </div>

        <div class="field">
          <label>Shelf</label>
          <select id="lib-ins-shelf">
            ${LIBRARY_SHELVES.filter((s) => s !== 'All Books').map((s) => `<option value="${s}" ${selectedBook.shelf === s ? 'selected' : ''}>${s}</option>`).join('')}
          </select>
        </div>

        <table class="lib-meta-table">
          <tr><td>Publisher</td><td>${escapeHTML(selectedBook.publisher || '—')}</td></tr>
          <tr><td>ISBN / ID</td><td><code>${escapeHTML(selectedBook.isbn || '—')}</code></td></tr>
          <tr><td>EPUB Ver</td><td>${escapeHTML(selectedBook.epubVersion || '—')} · ${selectedBook.chapterCount || 0} chapters</td></tr>
          <tr><td>Language</td><td>${escapeHTML(selectedBook.language || 'en')}</td></tr>
          <tr><td>File Size</td><td>${formatSize(selectedBook.fileSize)}</td></tr>
          <tr><td>Compiled</td><td>${escapeHTML(formatDateShort(selectedBook.compiledAt))}</td></tr>
          <tr><td>Added</td><td>${escapeHTML(formatDateShort(selectedBook.addedAt))}</td></tr>
          <tr><td>Last Read</td><td>${selectedBook.lastReadAt ? escapeHTML(formatDateShort(selectedBook.lastReadAt)) : 'Not yet'}</td></tr>
          <tr><td>File</td><td style="word-break:break-all;font-size:10.5px">${escapeHTML(selectedBook.filePath)}</td></tr>
        </table>

        <div class="mini-card">
          <div class="mini-card-head"><span>ARC Checksums</span></div>
          <div class="lib-hash-row"><strong>MD5</strong><span class="lib-hash-val" title="${escapeHTML(selectedBook.md5)}">${escapeHTML(selectedBook.md5 || '—')}</span><button type="button" class="icon-mini" data-copy="${escapeHTML(selectedBook.md5)}">Copy</button></div>
          <div class="lib-hash-row"><strong>SHA256</strong><span class="lib-hash-val" title="${escapeHTML(selectedBook.sha256)}">${escapeHTML(selectedBook.sha256 || '—')}</span><button type="button" class="icon-mini" data-copy="${escapeHTML(selectedBook.sha256)}">Copy</button></div>
          <div class="lib-hash-row"><strong>SHA512</strong><span class="lib-hash-val" title="${escapeHTML(selectedBook.sha512)}">${escapeHTML(selectedBook.sha512 || '—')}</span><button type="button" class="icon-mini" data-copy="${escapeHTML(selectedBook.sha512)}">Copy</button></div>
        </div>

        ${selectedBook.description ? `
          <div class="mini-card">
            <div class="mini-card-head"><span>Description</span></div>
            <div class="mini-card-sub" style="line-height:1.5;max-height:140px;overflow-y:auto">${escapeHTML(selectedBook.description)}</div>
          </div>
        ` : ''}

        ${(() => {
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
        })()}

        <button type="button" class="btn btn-block" id="lib-ins-remove" style="color:var(--error);margin-top:6px">Remove from Library (Keeps File)</button>
      </aside>
    `
    : `<aside class="lib-inspector"><div class="mini-card-sub">Select a book to inspect metadata, compile date, and ARC checksums.</div></aside>`;

  container.className = 'special-tab-view reader-shell';
  container.innerHTML = `
    <div class="reader-toolbar">
      <div class="reader-tb-group">
        <span class="tab-badge">Library</span>
        <input type="text" id="lib-search" value="${escapeHTML(st.query)}" placeholder="Search title, author, ISBN, SHA-256…" style="width:240px;background:var(--bg-input);color:var(--fg-strong);border:1px solid var(--border-strong);border-radius:4px;padding:3px 8px;font-size:12px"/>
        <select id="lib-sort" class="reader-select" title="Sort Library">
          <option value="added_desc" ${st.sortBy === 'added_desc' ? 'selected' : ''}>Recently Added</option>
          <option value="recent_read" ${st.sortBy === 'recent_read' ? 'selected' : ''}>Recently Read</option>
          <option value="title_asc" ${st.sortBy === 'title_asc' ? 'selected' : ''}>Title (A → Z)</option>
          <option value="title_desc" ${st.sortBy === 'title_desc' ? 'selected' : ''}>Title (Z → A)</option>
          <option value="author_asc" ${st.sortBy === 'author_asc' ? 'selected' : ''}>Author (A → Z)</option>
          <option value="compiled_desc" ${st.sortBy === 'compiled_desc' ? 'selected' : ''}>Compile Date (Newest)</option>
          <option value="size_desc" ${st.sortBy === 'size_desc' ? 'selected' : ''}>File Size (Largest)</option>
        </select>
      </div>
      <div class="reader-tb-group">
        <div class="seg-group" title="Library Layout">
          <button class="seg-btn ${st.viewMode === 'grid' ? 'active' : ''}" data-lib-view="grid">⊞ Grid</button>
          <button class="seg-btn ${st.viewMode === 'list' ? 'active' : ''}" data-lib-view="list">☰ List</button>
          <button class="seg-btn ${st.viewMode === 'compact' ? 'active' : ''}" data-lib-view="compact">▤ Compact</button>
        </div>
        <button class="small-btn" id="lib-add-btn">+ Add EPUBs</button>
        <button class="small-btn" id="lib-scan-btn">Scan Folder</button>
        <button class="small-btn" id="lib-refresh-btn" title="Refresh Library">↻</button>
      </div>
    </div>

    <div class="lib-layout">
      <div class="lib-content-pane">
        <div class="lib-shelves-strip">
          ${LIBRARY_SHELVES.map((sh) => `
            <button type="button" class="pill-tab ${st.shelf === sh ? 'active' : ''}" data-lib-shelf="${escapeHTML(sh)}">${escapeHTML(sh)}</button>
          `).join('')}
          <span class="mini-card-sub" style="margin-left:auto">${st.books.length} book${st.books.length === 1 ? '' : 's'}</span>
        </div>
        ${bodyMarkup}
      </div>
      ${inspectorHTML}
    </div>
  `;

  async function reloadAndRender(keepSearchFocus = false) {
    st.books = await api.listLibraryBooks(st.sortBy, st.shelf, st.query);
    st.loaded = true;
    await renderEPUBLibraryTab(container, tab, hooks);
    if (keepSearchFocus) {
      const inp = container.querySelector('#lib-search');
      if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
    }
  }

  container.querySelector('#lib-search').addEventListener('input', (e) => {
    st.query = e.target.value;
    reloadAndRender(true);
  });
  container.querySelector('#lib-sort').addEventListener('change', (e) => {
    st.sortBy = e.target.value;
    reloadAndRender();
  });
  container.querySelectorAll('[data-lib-view]').forEach((b) => {
    b.addEventListener('click', () => {
      st.viewMode = b.dataset.libView;
      renderEPUBLibraryTab(container, tab, hooks);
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
      const added = await api.addEPUBFilesDialog(st.shelf);
      if (added && added.length) {
        hooks.toast(`Added ${added.length} EPUB(s) to Library`);
        st.selectedId = added[0].id;
        await reloadAndRender();
      }
    } catch (err) {
      hooks.toast(`Add failed: ${err}`);
    }
  };
  const handleScanFolder = async () => {
    try {
      const count = await api.scanFolderToLibraryDialog(st.shelf);
      if (count > 0) {
        hooks.toast(`Imported ${count} EPUB(s) into Library`);
        await reloadAndRender();
      } else {
        hooks.toast('No .epub files found in selected folder');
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

  container.querySelectorAll('[data-lib-id]').forEach((el) => {
    el.addEventListener('click', (e) => {
      if (e.target.dataset.quickRead) return;
      st.selectedId = Number(el.dataset.libId);
      renderEPUBLibraryTab(container, tab, hooks);
    });
    el.addEventListener('dblclick', () => {
      if (hooks.openEPUB) hooks.openEPUB(el.dataset.libPath);
    });
  });
  container.querySelectorAll('[data-quick-read]').forEach((b) => {
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      if (hooks.openEPUB) hooks.openEPUB(b.dataset.quickRead);
    });
  });

  if (selectedBook) {
    container.querySelector('#lib-ins-read')?.addEventListener('click', () => {
      if (hooks.openEPUB) hooks.openEPUB(selectedBook.filePath);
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
    container.querySelector('#lib-ins-remove')?.addEventListener('click', async () => {
      await api.removeLibraryBook(selectedBook.id);
      st.selectedId = null;
      hooks.toast(`Removed "${selectedBook.title}" from Library`);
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
