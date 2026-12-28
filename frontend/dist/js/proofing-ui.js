// MS Word-Style 4-Colour Wavy Spelling, Grammar, Style & Smart-Hint Proofing UI:
// - Red wavy:    Spelling (EN-GB, EN-US, FR, ES, IT, DE, EO, Koine Greek + SQLite Project/Custom Dicts)
// - Green wavy:  Grammar & Agreement (repeated words, a/an, French/Spanish/Italian contractions, German dass/seid, Esperanto double negation, Koine sigma/elision)
// - Blue wavy:   Style, Conciseness & UK/US Spelling Consistency
// - Purple wavy: Smart / Typography / Publishing Hints (curly quotes, em-dash, French nbsp, X-system -> Unicode, foreign loanwords, Koine NFC)

import { escapeHTML } from './editor.js';

const CAT_META = {
  spelling:  { label: 'Spelling',   color: '#ef4444', icon: '🔴' },
  grammar:   { label: 'Grammar',    color: '#22c55e', icon: '🟢' },
  style:     { label: 'Style',      color: '#3b82f6', icon: '🔵' },
  smart:     { label: 'Smart Hint', color: '#a855f7', icon: '🟣' },
  scripture: { label: 'Scripture (WEB)', color: '#eab308', icon: '🟡' },
};

// Overlays <span class="proof-mark proof-<cat>" data-proof-idx="i"> cleanly across
// already syntax-highlighted HTML text nodes using exact JS UTF-16 [start, end] offsets.
export function overlayProofingHTML(highlightedHTML, issues) {
  if (!issues || !issues.length) return highlightedHTML;

  // Build non-overlapping sorted intervals (highest priority: scripture/spelling > grammar > style > smart)
  const prio = { scripture: 0, spelling: 1, grammar: 2, style: 3, smart: 4 };
  const indexed = issues.map((it, idx) => ({ ...it, idx }))
    .filter((it) => it.end > it.start)
    .sort((a, b) => (a.start - b.start) || ((prio[a.category] ?? 9) - (prio[b.category] ?? 9)));

  const ranges = [];
  let lastEnd = -1;
  for (const it of indexed) {
    if (it.start < lastEnd) continue;
    ranges.push(it);
    lastEnd = it.end;
  }
  if (!ranges.length) return highlightedHTML;

  let out = '';
  let i = 0;
  const n = highlightedHTML.length;
  let textPos = 0;
  let rIdx = 0;

  while (i < n) {
    // Copy HTML tag verbatim
    if (highlightedHTML[i] === '<') {
      const close = highlightedHTML.indexOf('>', i);
      if (close === -1) {
        out += highlightedHTML.slice(i);
        break;
      }
      out += highlightedHTML.slice(i, close + 1);
      i = close + 1;
      continue;
    }

    // Consume one logical character (either HTML entity &...; or single UTF-16 code unit)
    let tokEnd = i + 1;
    if (highlightedHTML[i] === '&') {
      const semi = highlightedHTML.indexOf(';', i);
      if (semi !== -1 && semi - i <= 10) {
        tokEnd = semi + 1;
      }
    }
    const token = highlightedHTML.slice(i, tokEnd);

    while (rIdx < ranges.length && ranges[rIdx].end <= textPos) {
      rIdx++;
    }
    const cur = rIdx < ranges.length ? ranges[rIdx] : null;
    if (cur && textPos >= cur.start && textPos < cur.end) {
      // Group contiguous plain characters within this range and before any '<' tag
      let seg = token;
      let segEndPos = textPos + 1;
      let j = tokEnd;
      while (j < n && segEndPos < cur.end && highlightedHTML[j] !== '<') {
        let nextEnd = j + 1;
        if (highlightedHTML[j] === '&') {
          const semi = highlightedHTML.indexOf(';', j);
          if (semi !== -1 && semi - j <= 10) nextEnd = semi + 1;
        }
        seg += highlightedHTML.slice(j, nextEnd);
        j = nextEnd;
        segEndPos++;
      }
      const cls = `proof-mark proof-${cur.category}`;
      out += `<span class="${cls}" data-proof-idx="${cur.idx}">${seg}</span>`;
      i = j;
      textPos = segEndPos;
      continue;
    }

    out += token;
    i = tokEnd;
    textPos++;
  }
  return out;
}

// --- Floating MS Word-Style Proofing Hover / Click Card ---
let proofPopupEl = null;
let proofHideTimer = null;

export function hideProofingPopup(immediate = false) {
  if (proofHideTimer) { clearTimeout(proofHideTimer); proofHideTimer = null; }
  if (!proofPopupEl) return;
  if (immediate) {
    proofPopupEl.remove();
    proofPopupEl = null;
  } else {
    proofHideTimer = setTimeout(() => {
      proofPopupEl?.remove();
      proofPopupEl = null;
    }, 220);
  }
}

export function isPointInsideProofingPopup(x, y) {
  if (!proofPopupEl) return false;
  const r = proofPopupEl.getBoundingClientRect();
  return x >= r.left - 8 && x <= r.right + 8 && y >= r.top - 8 && y <= r.bottom + 8;
}

export function showProofingPopup({ issue, anchorRect, onReplace, onAddProjectWord, onAddCustomWord, onIgnore, onOpenBibleRef }) {
  if (!issue || !anchorRect) return;
  if (proofHideTimer) { clearTimeout(proofHideTimer); proofHideTimer = null; }
  proofPopupEl?.remove();

  const meta = CAT_META[issue.category] || CAT_META.spelling;
  const suggs = issue.suggestions || [];
  const isScripture = issue.category === 'scripture';

  const el = document.createElement('div');
  el.id = 'proof-popup';
  el.className = `proof-popup proof-popup-${issue.category}`;
  el.innerHTML = `
    <div class="proof-popup-head">
      <span class="proof-badge proof-badge-${escapeHTML(issue.category)}">${meta.icon} ${escapeHTML(meta.label)}</span>
      <span class="proof-meta-tag">${escapeHTML(issue.language || '')} · ${escapeHTML(issue.code || '')}</span>
      <button type="button" class="proof-close" id="proof-pop-close" title="Close">×</button>
    </div>
    <div class="proof-popup-msg">${escapeHTML(issue.message)}</div>
    <div class="proof-popup-word"><code>${escapeHTML(issue.text)}</code></div>
    ${suggs.length ? `
      <div class="proof-sugg-row">
        ${suggs.map((s, idx) => `<button type="button" class="proof-sugg-btn" data-sugg-idx="${idx}">${escapeHTML(isScripture ? 'Insert Inline WEB Quote' : s)}</button>`).join('')}
      </div>
    ` : (isScripture ? '' : `<div class="proof-no-sugg">No automatic replacement suggested.</div>`)}
    <div class="proof-popup-actions">
      ${isScripture ? `<button type="button" class="proof-act-btn" id="proof-copy-web">📋 Copy WEB Verse</button>` : ''}
      ${isScripture && onOpenBibleRef ? `<button type="button" class="proof-act-btn" id="proof-open-web">📜 Open in WEB Bible</button>` : ''}
      ${issue.category === 'spelling' && onAddProjectWord ? `<button type="button" class="proof-act-btn" id="proof-add-proj">+ Project Dict</button>` : ''}
      ${issue.category === 'spelling' && onAddCustomWord ? `<button type="button" class="proof-act-btn" id="proof-add-custom">+ Custom Dict</button>` : ''}
      ${!isScripture && onIgnore ? `<button type="button" class="proof-act-btn" id="proof-ignore">Ignore Once</button>` : ''}
    </div>
  `;

  document.body.appendChild(el);
  proofPopupEl = el;

  const w = Math.min(360, window.innerWidth - 20);
  let left = Math.max(10, Math.min(window.innerWidth - w - 10, anchorRect.left));
  let top = anchorRect.bottom + 6;
  const h = el.offsetHeight || 160;
  if (top + h > window.innerHeight - 12) {
    top = Math.max(10, anchorRect.top - h - 6);
  }
  el.style.left = `${left}px`;
  el.style.top = `${top}px`;

  el.addEventListener('mouseenter', () => {
    if (proofHideTimer) { clearTimeout(proofHideTimer); proofHideTimer = null; }
  });
  el.addEventListener('mouseleave', () => hideProofingPopup(false));
  el.querySelector('#proof-pop-close')?.addEventListener('click', () => hideProofingPopup(true));

  el.querySelectorAll('.proof-sugg-btn').forEach((btn) => {
    btn.addEventListener('mousedown', (ev) => {
      ev.preventDefault();
      const repl = suggs[Number(btn.dataset.suggIdx)];
      hideProofingPopup(true);
      if (repl !== undefined && onReplace) onReplace(issue, repl);
    });
  });
  el.querySelector('#proof-copy-web')?.addEventListener('mousedown', (ev) => {
    ev.preventDefault();
    navigator.clipboard?.writeText(issue.message.replace(/^📜\s*/, '')).catch(() => {});
    hideProofingPopup(true);
  });
  el.querySelector('#proof-open-web')?.addEventListener('mousedown', (ev) => {
    ev.preventDefault();
    hideProofingPopup(true);
    onOpenBibleRef?.(issue.text);
  });
  el.querySelector('#proof-add-proj')?.addEventListener('mousedown', (ev) => {
    ev.preventDefault();
    hideProofingPopup(true);
    onAddProjectWord?.(issue.text);
  });
  el.querySelector('#proof-add-custom')?.addEventListener('mousedown', (ev) => {
    ev.preventDefault();
    hideProofingPopup(true);
    onAddCustomWord?.(issue.text);
  });
  el.querySelector('#proof-ignore')?.addEventListener('mousedown', (ev) => {
    ev.preventDefault();
    hideProofingPopup(true);
    onIgnore?.(issue.text);
  });
}

// --- F7 MS Word-Style Spelling & Grammar Review Dialog ---
export function openProofingModal({ tabName, report, onJump, onReplace, onAddProjectWord, onAddCustomWord, onIgnore }) {
  hideProofingPopup(true);
  document.getElementById('ide-popup-backdrop')?.remove();

  const issues = report?.issues || [];
  let activeFilter = 'all';

  const bd = document.createElement('div');
  bd.id = 'ide-popup-backdrop';
  bd.className = 'ide-popup-backdrop';
  bd.innerHTML = `
    <div class="ide-popup-card ide-popup-wide">
      <div class="ide-popup-head">
        <span class="ide-popup-title">✓ Spelling &amp; Grammar Review — ${escapeHTML(tabName || 'Active File')} <span class="ide-popup-badge">${escapeHTML(report?.detectedLanguage || 'auto')}</span></span>
        <button class="btn btn-sm" id="pf-close">Close (Esc)</button>
      </div>
      <div class="ide-se-tabs" id="pf-tabs">
        <button class="ide-se-tab active" data-pf="all">All (${issues.length})</button>
        <button class="ide-se-tab" data-pf="spelling">🔴 Spelling (${report?.spellingCount || 0})</button>
        <button class="ide-se-tab" data-pf="grammar">🟢 Grammar (${report?.grammarCount || 0})</button>
        <button class="ide-se-tab" data-pf="style">🔵 Style (${report?.styleCount || 0})</button>
        <button class="ide-se-tab" data-pf="smart">🟣 Smart Hints (${report?.smartCount || 0})</button>
        <button class="ide-se-tab" data-pf="scripture">🟡 Scripture (${report?.scriptureCount || 0})</button>
      </div>
      <div class="ide-popup-list" id="pf-list" style="max-height:58vh"></div>
    </div>
  `;
  document.body.appendChild(bd);

  const render = () => {
    bd.querySelectorAll('.ide-se-tab').forEach((b) => b.classList.toggle('active', b.dataset.pf === activeFilter));
    const list = bd.querySelector('#pf-list');
    const filtered = activeFilter === 'all' ? issues : issues.filter((it) => it.category === activeFilter);
    if (!filtered.length) {
      list.innerHTML = `<div class="ide-popup-empty">✨ Clean! Zero ${activeFilter === 'all' ? '' : activeFilter + ' '}proofing issues found in ${escapeHTML(tabName || 'this file')}.</div>`;
      return;
    }
    list.innerHTML = filtered.map((it, i) => {
      const m = CAT_META[it.category] || CAT_META.spelling;
      const suggBtns = (it.suggestions || []).slice(0, 4).map((s, si) =>
        `<button type="button" class="proof-sugg-btn" data-fi="${i}" data-si="${si}">${escapeHTML(s)}</button>`
      ).join('');
      return `
        <div class="proof-review-row">
          <div class="proof-review-top">
            <span class="proof-badge proof-badge-${escapeHTML(it.category)}">${m.icon} ${escapeHTML(m.label)}</span>
            <code class="proof-review-word">${escapeHTML(it.text)}</code>
            <span class="proof-meta-tag">Ln ${it.line}, Col ${it.column} · ${escapeHTML(it.language)}</span>
            <button type="button" class="small-btn" style="margin-left:auto" data-jump-fi="${i}">Jump →</button>
          </div>
          <div class="proof-review-msg">${escapeHTML(it.message)}</div>
          <div class="proof-review-acts">
            ${suggBtns}
            ${it.category === 'spelling' ? `<button type="button" class="proof-act-btn" data-proj-fi="${i}">+ Project Dict</button><button type="button" class="proof-act-btn" data-cust-fi="${i}">+ Custom Dict</button>` : ''}
            <button type="button" class="proof-act-btn" data-ign-fi="${i}">Ignore</button>
          </div>
        </div>
      `;
    }).join('');

    list.querySelectorAll('[data-jump-fi]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const it = filtered[Number(btn.dataset.jumpFi)];
        bd.remove();
        if (it && onJump) onJump(it);
      });
    });
    list.querySelectorAll('.proof-sugg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const it = filtered[Number(btn.dataset.fi)];
        const repl = it?.suggestions?.[Number(btn.dataset.si)];
        bd.remove();
        if (it && repl !== undefined && onReplace) onReplace(it, repl);
      });
    });
    list.querySelectorAll('[data-proj-fi]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const it = filtered[Number(btn.dataset.projFi)];
        bd.remove();
        if (it && onAddProjectWord) onAddProjectWord(it.text);
      });
    });
    list.querySelectorAll('[data-cust-fi]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const it = filtered[Number(btn.dataset.custFi)];
        bd.remove();
        if (it && onAddCustomWord) onAddCustomWord(it.text);
      });
    });
    list.querySelectorAll('[data-ign-fi]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const it = filtered[Number(btn.dataset.ignFi)];
        bd.remove();
        if (it && onIgnore) onIgnore(it.text);
      });
    });
  };

  render();
  bd.querySelectorAll('.ide-se-tab').forEach((b) => {
    b.addEventListener('click', () => { activeFilter = b.dataset.pf; render(); });
  });
  bd.querySelector('#pf-close')?.addEventListener('click', () => bd.remove());
  bd.addEventListener('click', (e) => { if (e.target === bd) bd.remove(); });
}
