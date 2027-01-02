// MS Word-Style 5-Colour Wavy Spelling, Grammar, Style, Smart-Hint & Scripture Proofing UI:
// - Red wavy:    Spelling (EN-GB, EN-US, FR, ES, IT, DE, PT, EO, Monotonic Greek, Koine Greek, Latin, Coptic)
// - Green wavy:  Grammar & Agreement + SI Metric Units
// - Blue wavy:   Style, Conciseness & UK/US Spelling Consistency
// - Purple wavy: Smart / Typography / Publishing Hints
// - Gold wavy:   World English Bible (WEB) Scripture Citations
// Supports overlapping issues (e.g. a spelling typo inside a smart hint/link) so typos NEVER get
// swallowed and users can pick & choose which issue to fix next, plus "Different language?" quick-tags!

import { escapeHTML } from './editor.js';
import { openLanguagePickerDropdown } from './lang-picker.js';

const CAT_META = {
  spelling:  { label: 'Spelling',        color: '#ef4444', icon: '🔴' },
  grammar:   { label: 'Grammar',         color: '#22c55e', icon: '🟢' },
  style:     { label: 'Style',           color: '#3b82f6', icon: '🔵' },
  smart:     { label: 'Smart Hint',      color: '#a855f7', icon: '🟣' },
  scripture: { label: 'Scripture (WEB)', color: '#eab308', icon: '🟡' },
};

const CAT_PRIO = { spelling: 0, scripture: 1, grammar: 2, style: 3, smart: 4 };

export function sortIssuesByPriority(list) {
  return [...(list || [])].sort((a, b) => {
    const pa = CAT_PRIO[a.category] ?? 9;
    const pb = CAT_PRIO[b.category] ?? 9;
    if (pa !== pb) return pa - pb;
    const la = (a.end || 0) - (a.start || 0);
    const lb = (b.end || 0) - (b.start || 0);
    return la - lb;
  });
}

// Overlays <span class="proof-mark proof-<cat>" data-proof-idx="i" data-proof-idxs="i,j"> cleanly
// across already syntax-highlighted HTML text nodes using exact JS UTF-16 [start, end] offsets.
// Uses atomic boundary splitting so higher-priority issues (Red Spelling > Green Grammar > Blue Style > Purple Smart)
// ALWAYS remain visible and clickable even when enclosed inside a wider Smart Hint / URL span!
export function overlayProofingHTML(highlightedHTML, issues) {
  if (!issues || !issues.length) return highlightedHTML;

  const valid = [];
  const pointsSet = new Set();
  for (let idx = 0; idx < issues.length; idx++) {
    const it = issues[idx];
    if (it && it.end > it.start) {
      valid.push({ ...it, idx });
      pointsSet.add(it.start);
      pointsSet.add(it.end);
    }
  }
  if (!valid.length) return highlightedHTML;

  const points = Array.from(pointsSet).sort((a, b) => a - b);
  const ranges = [];
  for (let p = 0; p < points.length - 1; p++) {
    const s = points[p];
    const e = points[p + 1];
    if (e <= s) continue;
    const covering = valid.filter((it) => it.start <= s && it.end >= e);
    if (!covering.length) continue;
    covering.sort((a, b) => ((CAT_PRIO[a.category] ?? 9) - (CAT_PRIO[b.category] ?? 9)) || ((a.end - a.start) - (b.end - b.start)));
    const top = covering[0];
    const idxs = covering.map((c) => c.idx);
    // Merge adjacent atomic ranges with identical primary category and identical covering issue set
    const prev = ranges.length ? ranges[ranges.length - 1] : null;
    const idxStr = idxs.join(',');
    if (prev && prev.end === s && prev.category === top.category && prev.idxStr === idxStr) {
      prev.end = e;
    } else {
      ranges.push({ start: s, end: e, category: top.category, idx: top.idx, idxStr });
    }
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
      out += `<span class="${cls}" data-proof-idx="${cur.idx}" data-proof-idxs="${cur.idxStr}">${seg}</span>`;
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

// --- Floating MS Word-Style Proofing Hover / Click Card (Multi-Issue + Language Suggestions) ---
let proofPopupEl = null;
let proofHideTimer = null;
let proofPopupPinned = false;
let proofPopupSig = '';

export function isProofingPopupOpen() {
  return Boolean(proofPopupEl && document.body.contains(proofPopupEl));
}

export function isProofingPopupPinned() {
  return Boolean(proofPopupPinned && isProofingPopupOpen());
}

export function hideProofingPopup(immediate = false) {
  if (proofHideTimer) { clearTimeout(proofHideTimer); proofHideTimer = null; }
  if (!proofPopupEl) return;
  if (immediate) {
    proofPopupEl.remove();
    proofPopupEl = null;
    proofPopupPinned = false;
    proofPopupSig = '';
  } else {
    if (proofPopupPinned) return;
    proofHideTimer = setTimeout(() => {
      if (proofPopupPinned) return;
      proofPopupEl?.remove();
      proofPopupEl = null;
      proofPopupSig = '';
    }, 280);
  }
}

export function isPointInsideProofingPopup(x, y) {
  if (!proofPopupEl) return false;
  const r = proofPopupEl.getBoundingClientRect();
  return x >= r.left - 14 && x <= r.right + 14 && y >= r.top - 14 && y <= r.bottom + 14;
}

function renderIssueSectionHTML(issue, idx, { isMarkup, hasAddProj, hasAddCust, hasIgnore, hasOpenBible, hasOpenMap, hasWrapLang, hasSwitchLang }) {
  const isDateIssue = String(issue.code || '').startsWith('DT-');
  const meta = isDateIssue
    ? { label: 'Date Range & Context', color: '#eab308', icon: '📅' }
    : (CAT_META[issue.category] || CAT_META.spelling);
  const suggs = issue.suggestions || [];
  const isScripture = issue.category === 'scripture' && !isDateIssue;
  const isSpelling = issue.category === 'spelling';
  const langSuggs = issue.suggestedLangs || [];

  const langSection = (isSpelling && (langSuggs.length > 0 || (isMarkup && hasWrapLang))) ? `
    <div class="proof-lang-row">
      <span class="proof-lang-label">🌐 ${langSuggs.length ? 'Different language?' : 'Foreign word?'}</span>
      ${langSuggs.map((ls, li) => (
        isMarkup && hasWrapLang
          ? `<button type="button" class="proof-lang-btn" data-issue-i="${idx}" data-lang-code="${escapeHTML(ls.code)}" data-lang-name="${escapeHTML(ls.name)}" title="Wrap word in &lt;span xml:lang=&quot;${escapeHTML(ls.code)}&quot;&gt;">Tag ${escapeHTML(ls.name)} (${escapeHTML(ls.code)})</button>`
          : (hasSwitchLang
              ? `<button type="button" class="proof-lang-btn proof-lang-switch-btn" data-issue-i="${idx}" data-lang-code="${escapeHTML(ls.code)}" data-lang-name="${escapeHTML(ls.name)}" title="Switch file proofing locale to ${escapeHTML(ls.name)}">Use ${escapeHTML(ls.name)} (${escapeHTML(ls.code)})</button>`
              : `<span class="proof-meta-tag">${escapeHTML(ls.name)} (${escapeHTML(ls.code)})</span>`)
      )).join('')}
      ${isMarkup && hasWrapLang && langSuggs.length && hasSwitchLang ? `
        <button type="button" class="proof-act-btn proof-lang-switch-btn" data-issue-i="${idx}" data-lang-code="${escapeHTML(langSuggs[0].code)}" data-lang-name="${escapeHTML(langSuggs[0].name)}" title="Switch entire file proofing locale to ${escapeHTML(langSuggs[0].name)}">File → ${escapeHTML(langSuggs[0].code)}</button>
      ` : ''}
      ${isMarkup && hasWrapLang ? `
        <button type="button" class="proof-act-btn proof-lang-other-btn" data-issue-i="${idx}" title="Choose another ISO 639 language code to wrap this word">Other lang…</button>
      ` : ''}
    </div>
  ` : '';

  return `
    <div class="proof-issue-section" data-issue-sec="${idx}">
      <div class="proof-popup-head">
        <span class="proof-badge proof-badge-${escapeHTML(issue.category)}">${meta.icon} ${escapeHTML(meta.label)}</span>
        <span class="proof-meta-tag">${escapeHTML(issue.language || '')} · ${escapeHTML(issue.code || '')}</span>
        ${idx === 0 ? `<button type="button" class="proof-close" id="proof-pop-close" title="Close">×</button>` : ''}
      </div>
      <div class="proof-popup-msg">${escapeHTML(issue.message)}</div>
      <div class="proof-popup-word"><code>${escapeHTML(issue.text)}</code></div>
      ${suggs.length ? `
        <div class="proof-sugg-row">
          ${suggs.map((s, sIdx) => `<button type="button" class="proof-sugg-btn" data-issue-i="${idx}" data-sugg-idx="${sIdx}">${escapeHTML(isScripture ? 'Insert Inline WEB Quote' : s)}</button>`).join('')}
        </div>
      ` : (isScripture ? '' : `<div class="proof-no-sugg">No automatic replacement suggested.</div>`)}
      ${langSection}
      <div class="proof-popup-actions">
        ${isScripture ? `<button type="button" class="proof-act-btn" data-act="copy-web" data-issue-i="${idx}">📋 Copy WEB Verse</button>` : ''}
        ${isScripture && hasOpenBible ? `<button type="button" class="proof-act-btn" data-act="open-web" data-issue-i="${idx}">📜 Open in WEB Bible</button>` : ''}
        ${issue.code === 'SM-ADDRESS' && hasOpenMap ? `<button type="button" class="proof-act-btn" data-act="open-map" data-issue-i="${idx}">📍 Open in Map</button>` : ''}
        ${isSpelling && hasAddProj ? `<button type="button" class="proof-act-btn" data-act="add-proj" data-issue-i="${idx}">+ Project Dict</button>` : ''}
        ${isSpelling && hasAddCust ? `<button type="button" class="proof-act-btn" data-act="add-cust" data-issue-i="${idx}">+ Custom Dict</button>` : ''}
        ${!isScripture && hasIgnore ? `<button type="button" class="proof-act-btn" data-act="ignore" data-issue-i="${idx}">Ignore Once</button>` : ''}
      </div>
    </div>
  `;
}

export function showProofingPopup({
  issue,
  issues,
  anchorRect,
  isMarkup = true,
  pinned = false,
  onReplace,
  onWrapLang,
  onSwitchFileLang,
  onAddProjectWord,
  onAddCustomWord,
  onIgnore,
  onOpenBibleRef,
  onOpenMap,
}) {
  const list = sortIssuesByPriority((issues && issues.length) ? issues : (issue ? [issue] : []));
  if (!list.length || !anchorRect) return;
  if (proofHideTimer) { clearTimeout(proofHideTimer); proofHideTimer = null; }

  const sig = list.map((it) => `${it.start}:${it.end}:${it.code}:${it.text}`).join('|');
  // If already displaying this exact issue set, don't tear down and rebuild DOM mid-click!
  if (proofPopupEl && document.body.contains(proofPopupEl) && proofPopupSig === sig) {
    if (pinned) proofPopupPinned = true;
    return;
  }

  proofPopupEl?.remove();
  proofPopupPinned = Boolean(pinned);
  proofPopupSig = sig;

  const primary = list[0];
  const el = document.createElement('div');
  el.id = 'proof-popup';
  el.className = `proof-popup proof-popup-${primary.category}${list.length > 1 ? ' proof-popup-multi' : ''}${pinned ? ' is-pinned' : ''}`;
  const multiBanner = list.length > 1
    ? `<div class="proof-multi-banner">${list.length} overlapping proofing items — pick which one to fix next</div>`
    : '';
  el.innerHTML = multiBanner + list.map((it, idx) => renderIssueSectionHTML(it, idx, {
    isMarkup,
    hasAddProj: Boolean(onAddProjectWord),
    hasAddCust: Boolean(onAddCustomWord),
    hasIgnore: Boolean(onIgnore),
    hasOpenBible: Boolean(onOpenBibleRef),
    hasOpenMap: Boolean(onOpenMap),
    hasWrapLang: Boolean(onWrapLang),
    hasSwitchLang: Boolean(onSwitchFileLang),
  })).join('<div class="proof-item-sep"></div>');

  document.body.appendChild(el);
  proofPopupEl = el;

  const w = Math.min(390, window.innerWidth - 20);
  let left = Math.max(10, Math.min(window.innerWidth - w - 10, anchorRect.left));
  let top = anchorRect.bottom + 6;
  const h = el.offsetHeight || 180;
  if (top + h > window.innerHeight - 12) {
    top = Math.max(10, anchorRect.top - h - 6);
  }
  el.style.left = `${left}px`;
  el.style.top = `${top}px`;

  // Allow mouse click-and-drag OR touch hold-and-drag on the proofing popup header
  const dragHandle = el.querySelector('.proof-multi-banner') || el.querySelector('.proof-popup-head');
  if (dragHandle) {
    dragHandle.style.cursor = 'grab';
    dragHandle.style.touchAction = 'none';
    let dragging = false, pid = null, sx = 0, sy = 0, ol = 0, ot = 0;
    dragHandle.addEventListener('pointerdown', (ev) => {
      if (ev.pointerType === 'mouse' && ev.button !== 0) return;
      if (ev.target && ev.target.closest?.('button')) return;
      dragging = true;
      pid = ev.pointerId;
      proofPopupPinned = true;
      el.classList.add('is-pinned');
      const r = el.getBoundingClientRect();
      sx = ev.clientX; sy = ev.clientY; ol = r.left; ot = r.top;
      dragHandle.style.cursor = 'grabbing';
      try { dragHandle.setPointerCapture(pid); } catch (_) {}
      ev.preventDefault();
    });
    dragHandle.addEventListener('pointermove', (ev) => {
      if (!dragging || ev.pointerId !== pid) return;
      const r = el.getBoundingClientRect();
      el.style.left = `${Math.max(6, Math.min(window.innerWidth - r.width - 6, ol + (ev.clientX - sx)))}px`;
      el.style.top = `${Math.max(6, Math.min(window.innerHeight - r.height - 6, ot + (ev.clientY - sy)))}px`;
    });
    const endPDrag = (ev) => {
      if (!dragging || (pid !== null && ev.pointerId !== pid)) return;
      dragging = false;
      dragHandle.style.cursor = 'grab';
      try { dragHandle.releasePointerCapture(pid); } catch (_) {}
      pid = null;
    };
    dragHandle.addEventListener('pointerup', endPDrag);
    dragHandle.addEventListener('pointercancel', endPDrag);
  }

  el.addEventListener('mouseenter', () => {
    if (proofHideTimer) { clearTimeout(proofHideTimer); proofHideTimer = null; }
  });
  el.addEventListener('mouseleave', () => {
    if (!proofPopupPinned) hideProofingPopup(false);
  });
  el.querySelector('#proof-pop-close')?.addEventListener('click', () => hideProofingPopup(true));

  el.querySelectorAll('.proof-sugg-btn').forEach((btn) => {
    btn.addEventListener('mousedown', (ev) => {
      ev.preventDefault();
      const it = list[Number(btn.dataset.issueI)];
      const repl = it?.suggestions?.[Number(btn.dataset.suggIdx)];
      hideProofingPopup(true);
      if (it && repl !== undefined && onReplace) onReplace(it, repl);
    });
  });

  el.querySelectorAll('.proof-lang-btn:not(.proof-lang-switch-btn)').forEach((btn) => {
    btn.addEventListener('mousedown', (ev) => {
      ev.preventDefault();
      const it = list[Number(btn.dataset.issueI)];
      const code = btn.dataset.langCode;
      hideProofingPopup(true);
      if (it && code && onWrapLang) onWrapLang(it, code);
    });
  });

  el.querySelectorAll('.proof-lang-switch-btn').forEach((btn) => {
    btn.addEventListener('mousedown', (ev) => {
      ev.preventDefault();
      const code = btn.dataset.langCode;
      const name = btn.dataset.langName || code;
      hideProofingPopup(true);
      if (code && onSwitchFileLang) onSwitchFileLang(code, name);
    });
  });

  el.querySelectorAll('.proof-lang-other-btn').forEach((btn) => {
    btn.addEventListener('mousedown', (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      const it = list[Number(btn.dataset.issueI)];
      const rect = btn.getBoundingClientRect();
      hideProofingPopup(true);
      if (!it || !onWrapLang) return;
      openLanguagePickerDropdown({
        title: `Tag “${String(it.text || '').slice(0, 24)}” with xml:lang`,
        initialCode: it?.suggestedLangs?.[0]?.code || 'fr',
        clientX: rect.left,
        clientY: rect.bottom,
        onSelect: (code) => onWrapLang(it, code),
      });
    });
  });

  el.querySelectorAll('[data-act]').forEach((btn) => {
    btn.addEventListener('mousedown', (ev) => {
      ev.preventDefault();
      const it = list[Number(btn.dataset.issueI)];
      const act = btn.dataset.act;
      hideProofingPopup(true);
      if (!it) return;
      if (act === 'copy-web') navigator.clipboard?.writeText(it.message.replace(/^📜\s*/, '')).catch(() => {});
      else if (act === 'open-web') onOpenBibleRef?.(it.text);
      else if (act === 'open-map') onOpenMap?.(it.text);
      else if (act === 'add-proj') onAddProjectWord?.(it.text);
      else if (act === 'add-cust') onAddCustomWord?.(it.text);
      else if (act === 'ignore') onIgnore?.(it.text);
    });
  });
}

// --- F7 / ABC Status Pill MS Word-Style Sequential Spelling & Grammar Review Dialog ---
export function openProofingModal({
  tabName,
  report,
  isMarkup = true,
  getText,
  onRefreshReport,
  onJump,
  onReplace,
  onReplaceAll,
  onWrapLang,
  onAddProjectWord,
  onAddCustomWord,
  onIgnore,
}) {
  hideProofingPopup(true);
  document.getElementById('ide-popup-backdrop')?.remove();

  let currentReport = report || { detectedLanguage: 'auto', issues: [] };
  let activeFilter = 'all';
  let viewMode = 'sequential'; // 'sequential' (MS Word step-by-step) | 'list' (All Issues)
  let seqIdx = 0;
  const skippedOnce = new Set();

  const bd = document.createElement('div');
  bd.id = 'ide-popup-backdrop';
  bd.className = 'ide-popup-backdrop';
  bd.innerHTML = `
    <div class="ide-popup-card ide-popup-wide" id="pf-card">
      <div class="ide-popup-head">
        <span class="ide-popup-title">✓ Spelling &amp; Grammar Check — ${escapeHTML(tabName || 'Active File')} <span class="ide-popup-badge" id="pf-lang-badge">${escapeHTML(currentReport?.detectedLanguage || 'auto')}</span></span>
        <div style="display:flex;align-items:center;gap:6px">
          <div class="fw-mode-seg" title="Switch between MS Word Sequential Walkthrough and All Issues List">
            <button type="button" class="fw-mode-btn active" data-pf-mode="sequential">▶ Step-by-Step</button>
            <button type="button" class="fw-mode-btn" data-pf-mode="list">☰ All Issues</button>
          </div>
          <button class="btn btn-sm" id="pf-close">Close (Esc)</button>
        </div>
      </div>
      <div class="ide-se-tabs" id="pf-tabs"></div>
      <div id="pf-body" style="max-height:62vh;overflow-y:auto"></div>
    </div>
  `;
  document.body.appendChild(bd);

  const issueKey = (it) => `${it.start}:${it.end}:${it.code}:${it.text}`;

  const getFilteredIssues = () => {
    const all = (currentReport?.issues || []).filter((it) => !skippedOnce.has(issueKey(it)));
    if (activeFilter === 'all') return all;
    return all.filter((it) => it.category === activeFilter);
  };

  const renderContextExcerpt = (issue) => {
    const src = typeof getText === 'function' ? String(getText() || '') : '';
    if (!src || !issue) return `<code>${escapeHTML(issue?.text || '')}</code>`;
    const s = Math.max(0, Math.min(src.length, Number(issue.start) || 0));
    const e = Math.max(s, Math.min(src.length, Number(issue.end) || s));
    const ctxBeforeStart = Math.max(0, s - 90);
    const ctxAfterEnd = Math.min(src.length, e + 90);
    const before = src.slice(ctxBeforeStart, s).replace(/\s+/g, ' ');
    const target = src.slice(s, e) || String(issue.text || '');
    const after = src.slice(e, ctxAfterEnd).replace(/\s+/g, ' ');
    const lead = ctxBeforeStart > 0 ? '…' : '';
    const trail = ctxAfterEnd < src.length ? '…' : '';
    return `${lead}${escapeHTML(before)}<mark class="proof-seq-mark proof-seq-${escapeHTML(issue.category || 'spelling')}">${escapeHTML(target)}</mark>${escapeHTML(after)}${trail}`;
  };

  const refreshLive = async (keepIndex = seqIdx) => {
    if (typeof onRefreshReport === 'function') {
      try {
        const fresh = await onRefreshReport();
        if (fresh) currentReport = fresh;
      } catch (_) {}
    }
    const list = getFilteredIssues();
    seqIdx = list.length ? Math.max(0, Math.min(keepIndex, list.length - 1)) : 0;
    render();
  };

  const renderTabs = () => {
    const all = (currentReport?.issues || []).filter((it) => !skippedOnce.has(issueKey(it)));
    const countCat = (c) => all.filter((it) => it.category === c).length;
    const tabsEl = bd.querySelector('#pf-tabs');
    if (!tabsEl) return;
    tabsEl.innerHTML = `
      <button class="ide-se-tab ${activeFilter === 'all' ? 'active' : ''}" data-pf="all">All (${all.length})</button>
      <button class="ide-se-tab ${activeFilter === 'spelling' ? 'active' : ''}" data-pf="spelling">🔴 Spelling (${countCat('spelling')})</button>
      <button class="ide-se-tab ${activeFilter === 'grammar' ? 'active' : ''}" data-pf="grammar">🟢 Grammar (${countCat('grammar')})</button>
      <button class="ide-se-tab ${activeFilter === 'style' ? 'active' : ''}" data-pf="style">🔵 Style (${countCat('style')})</button>
      <button class="ide-se-tab ${activeFilter === 'smart' ? 'active' : ''}" data-pf="smart">🟣 Smart Hints (${countCat('smart')})</button>
      <button class="ide-se-tab ${activeFilter === 'scripture' ? 'active' : ''}" data-pf="scripture">🟡 Scripture &amp; Dates (${countCat('scripture')})</button>
    `;
    tabsEl.querySelectorAll('.ide-se-tab').forEach((b) => {
      b.addEventListener('click', () => {
        activeFilter = b.dataset.pf;
        seqIdx = 0;
        render();
      });
    });
    const langBadge = bd.querySelector('#pf-lang-badge');
    if (langBadge) langBadge.textContent = currentReport?.detectedLanguage || 'auto';
  };

  const render = () => {
    renderTabs();
    bd.querySelectorAll('[data-pf-mode]').forEach((b) => b.classList.toggle('active', b.dataset.pfMode === viewMode));
    const body = bd.querySelector('#pf-body');
    const filtered = getFilteredIssues();

    if (!filtered.length) {
      body.innerHTML = `
        <div class="ide-popup-empty" style="padding:26px 18px">
          <div style="font-size:24px;margin-bottom:6px">✨</div>
          <strong>Proofing Complete!</strong>
          <div style="margin-top:4px;opacity:.85">Zero remaining ${activeFilter === 'all' ? '' : activeFilter + ' '}proofing issues in ${escapeHTML(tabName || 'this file')}.</div>
        </div>
      `;
      return;
    }

    if (viewMode === 'sequential') {
      if (seqIdx >= filtered.length) seqIdx = filtered.length - 1;
      if (seqIdx < 0) seqIdx = 0;
      const it = filtered[seqIdx];
      const m = CAT_META[it.category] || CAT_META.spelling;
      const suggs = it.suggestions || [];
      const langBtns = (it.category === 'spelling' && isMarkup && onWrapLang && it.suggestedLangs?.length)
        ? it.suggestedLangs.map((ls) =>
          `<button type="button" class="proof-lang-btn" data-seq-lang="${escapeHTML(ls.code)}">🌐 Tag ${escapeHTML(ls.name)} (${escapeHTML(ls.code)})</button>`
        ).join('')
        : '';

      // Jump editor in background so user sees the highlighted issue live!
      if (onJump) onJump(it, { keepModal: true });

      body.innerHTML = `
        <div class="proof-seq-panel">
          <div class="proof-seq-bar">
            <span class="proof-badge proof-badge-${escapeHTML(it.category)}">${m.icon} ${escapeHTML(m.label)}</span>
            <span class="proof-meta-tag">Issue <strong>${seqIdx + 1}</strong> of <strong>${filtered.length}</strong> · Ln ${it.line}, Col ${it.column} · ${escapeHTML(it.language || '')} · ${escapeHTML(it.code || '')}</span>
            <div style="margin-left:auto;display:flex;gap:4px">
              <button type="button" class="small-btn" id="pf-prev" ${seqIdx <= 0 ? 'disabled' : ''} title="Previous Issue (Alt+←)">← Prev</button>
              <button type="button" class="small-btn" id="pf-next" ${seqIdx >= filtered.length - 1 ? 'disabled' : ''} title="Next Issue (Alt+→)">Next →</button>
            </div>
          </div>

          <div class="proof-seq-context" title="Live excerpt from document">${renderContextExcerpt(it)}</div>
          <div class="proof-review-msg" style="margin:6px 0 8px">${escapeHTML(it.message)}</div>

          <div class="proof-seq-edit-row">
            <label class="mini-card-sub" for="pf-custom-repl" style="white-space:nowrap">Replace with:</label>
            <input type="text" id="pf-custom-repl" class="input" value="${escapeHTML(suggs[0] ?? it.text)}" placeholder="Edit replacement text…" />
            <button type="button" class="btn btn-sm btn-primary" id="pf-apply-custom" title="Replace this occurrence and advance to the next issue">Change</button>
            ${onReplaceAll && it.category !== 'scripture' ? `<button type="button" class="btn btn-sm" id="pf-apply-all" title="Replace every matching occurrence of “${escapeHTML(it.text)}” in this file">Change All</button>` : ''}
          </div>

          ${suggs.length ? `
            <div class="proof-seq-sugg-wrap">
              <span class="mini-card-sub" style="margin-right:4px">Suggestions (click to change &amp; advance):</span>
              ${suggs.slice(0, 8).map((s, si) => `<button type="button" class="proof-sugg-btn" data-seq-sugg="${si}">${escapeHTML(s)}</button>`).join('')}
            </div>
          ` : `<div class="proof-no-sugg" style="margin:4px 0 8px">No automatic dictionary suggestions — edit above or ignore/add to dictionary.</div>`}

          ${(langBtns || (it.category === 'spelling' && isMarkup && onWrapLang)) ? `
            <div class="proof-lang-row" style="margin-top:6px">
              <span class="proof-lang-label">🌐 Language tag:</span>
              ${langBtns}
              ${isMarkup && onWrapLang ? `<button type="button" class="proof-act-btn" id="pf-seq-other-lang">Other xml:lang…</button>` : ''}
            </div>
          ` : ''}

          <div class="proof-seq-footer">
            <button type="button" class="proof-act-btn" id="pf-ignore-once" title="Skip just this occurrence and move to next">Ignore Once →</button>
            <button type="button" class="proof-act-btn" id="pf-ignore-all" title="Ignore “${escapeHTML(it.text)}” for this session">Ignore All</button>
            ${it.category === 'spelling' ? `
              <button type="button" class="proof-act-btn" id="pf-add-proj">+ Project Dict</button>
              <button type="button" class="proof-act-btn" id="pf-add-cust">+ Custom Dict</button>
            ` : ''}
            <button type="button" class="small-btn" id="pf-jump-close" style="margin-left:auto">Jump &amp; Close</button>
          </div>
        </div>
      `;

      const customInput = body.querySelector('#pf-custom-repl');
      body.querySelector('#pf-prev')?.addEventListener('click', () => { seqIdx = Math.max(0, seqIdx - 1); render(); });
      body.querySelector('#pf-next')?.addEventListener('click', () => { seqIdx = Math.min(filtered.length - 1, seqIdx + 1); render(); });

      body.querySelector('#pf-apply-custom')?.addEventListener('click', async () => {
        const val = customInput?.value ?? '';
        if (onReplace) await onReplace(it, val);
        await refreshLive(seqIdx);
      });
      customInput?.addEventListener('keydown', async (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          if (onReplace) await onReplace(it, customInput.value);
          await refreshLive(seqIdx);
        }
      });
      body.querySelector('#pf-apply-all')?.addEventListener('click', async () => {
        const val = customInput?.value ?? '';
        if (onReplaceAll) await onReplaceAll(it, val);
        await refreshLive(seqIdx);
      });

      body.querySelectorAll('[data-seq-sugg]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const repl = suggs[Number(btn.dataset.seqSugg)];
          if (repl !== undefined && onReplace) await onReplace(it, repl);
          await refreshLive(seqIdx);
        });
      });

      body.querySelectorAll('[data-seq-lang]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const code = btn.dataset.seqLang;
          if (code && onWrapLang) await onWrapLang(it, code);
          await refreshLive(seqIdx);
        });
      });

      body.querySelector('#pf-seq-other-lang')?.addEventListener('click', (e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        openLanguagePickerDropdown({
          title: `Tag “${String(it.text || '').slice(0, 24)}” with xml:lang`,
          initialCode: it?.suggestedLangs?.[0]?.code || 'fr',
          clientX: rect.left,
          clientY: rect.bottom,
          onSelect: async (code) => {
            if (onWrapLang) await onWrapLang(it, code);
            await refreshLive(seqIdx);
          },
        });
      });

      body.querySelector('#pf-ignore-once')?.addEventListener('click', () => {
        skippedOnce.add(issueKey(it));
        render();
      });
      body.querySelector('#pf-ignore-all')?.addEventListener('click', async () => {
        if (onIgnore) await onIgnore(it.text);
        await refreshLive(seqIdx);
      });
      body.querySelector('#pf-add-proj')?.addEventListener('click', async () => {
        if (onAddProjectWord) await onAddProjectWord(it.text);
        await refreshLive(seqIdx);
      });
      body.querySelector('#pf-add-cust')?.addEventListener('click', async () => {
        if (onAddCustomWord) await onAddCustomWord(it.text);
        await refreshLive(seqIdx);
      });
      body.querySelector('#pf-jump-close')?.addEventListener('click', () => {
        bd.remove();
        if (onJump) onJump(it, { keepModal: false });
      });
      return;
    }

    // --- All Issues List View ---
    body.innerHTML = `<div class="ide-popup-list">` + filtered.map((it, i) => {
      const m = CAT_META[it.category] || CAT_META.spelling;
      const suggBtns = (it.suggestions || []).slice(0, 4).map((s, si) =>
        `<button type="button" class="proof-sugg-btn" data-fi="${i}" data-si="${si}">${escapeHTML(s)}</button>`
      ).join('');
      const langBtns = (it.category === 'spelling' && isMarkup && onWrapLang && it.suggestedLangs?.length)
        ? it.suggestedLangs.map((ls) =>
          `<button type="button" class="proof-lang-btn" data-lang-fi="${i}" data-lang-code="${escapeHTML(ls.code)}">🌐 Tag ${escapeHTML(ls.name)} (${escapeHTML(ls.code)})</button>`
        ).join('')
        : '';
      return `
        <div class="proof-review-row">
          <div class="proof-review-top">
            <span class="proof-badge proof-badge-${escapeHTML(it.category)}">${m.icon} ${escapeHTML(m.label)}</span>
            <code class="proof-review-word">${escapeHTML(it.text)}</code>
            <span class="proof-meta-tag">Ln ${it.line}, Col ${it.column} · ${escapeHTML(it.language)}</span>
            <button type="button" class="small-btn" style="margin-left:auto" data-step-fi="${i}" title="Inspect this issue in Step-by-Step mode">Step ▶</button>
            <button type="button" class="small-btn" data-jump-fi="${i}">Jump →</button>
          </div>
          <div class="proof-review-msg">${escapeHTML(it.message)}</div>
          <div class="proof-review-acts">
            ${suggBtns}
            ${langBtns}
            ${it.category === 'spelling' ? `<button type="button" class="proof-act-btn" data-proj-fi="${i}">+ Project Dict</button><button type="button" class="proof-act-btn" data-cust-fi="${i}">+ Custom Dict</button>` : ''}
            <button type="button" class="proof-act-btn" data-ign-fi="${i}">Ignore</button>
          </div>
        </div>
      `;
    }).join('') + `</div>`;

    body.querySelectorAll('[data-step-fi]').forEach((btn) => {
      btn.addEventListener('click', () => {
        seqIdx = Number(btn.dataset.stepFi);
        viewMode = 'sequential';
        render();
      });
    });
    body.querySelectorAll('[data-jump-fi]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const it = filtered[Number(btn.dataset.jumpFi)];
        bd.remove();
        if (it && onJump) onJump(it, { keepModal: false });
      });
    });
    body.querySelectorAll('.proof-sugg-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const it = filtered[Number(btn.dataset.fi)];
        const repl = it?.suggestions?.[Number(btn.dataset.si)];
        if (it && repl !== undefined && onReplace) await onReplace(it, repl);
        await refreshLive(seqIdx);
      });
    });
    body.querySelectorAll('[data-lang-fi]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const it = filtered[Number(btn.dataset.langFi)];
        const code = btn.dataset.langCode;
        if (it && code && onWrapLang) await onWrapLang(it, code);
        await refreshLive(seqIdx);
      });
    });
    body.querySelectorAll('[data-proj-fi]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const it = filtered[Number(btn.dataset.projFi)];
        if (it && onAddProjectWord) await onAddProjectWord(it.text);
        await refreshLive(seqIdx);
      });
    });
    body.querySelectorAll('[data-cust-fi]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const it = filtered[Number(btn.dataset.custFi)];
        if (it && onAddCustomWord) await onAddCustomWord(it.text);
        await refreshLive(seqIdx);
      });
    });
    body.querySelectorAll('[data-ign-fi]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const it = filtered[Number(btn.dataset.ignFi)];
        if (it && onIgnore) await onIgnore(it.text);
        await refreshLive(seqIdx);
      });
    });
  };

  const onKeyDown = (e) => {
    if (!document.body.contains(bd)) {
      window.removeEventListener('keydown', onKeyDown);
      return;
    }
    if (e.key === 'Escape') {
      e.preventDefault();
      bd.remove();
      window.removeEventListener('keydown', onKeyDown);
    } else if (viewMode === 'sequential' && e.altKey && e.key === 'ArrowRight') {
      e.preventDefault();
      const filtered = getFilteredIssues();
      if (seqIdx < filtered.length - 1) { seqIdx++; render(); }
    } else if (viewMode === 'sequential' && e.altKey && e.key === 'ArrowLeft') {
      e.preventDefault();
      if (seqIdx > 0) { seqIdx--; render(); }
    }
  };
  window.addEventListener('keydown', onKeyDown);

  bd.querySelectorAll('[data-pf-mode]').forEach((b) => {
    b.addEventListener('click', () => { viewMode = b.dataset.pfMode; render(); });
  });
  bd.querySelector('#pf-close')?.addEventListener('click', () => { bd.remove(); window.removeEventListener('keydown', onKeyDown); });
  bd.addEventListener('click', (e) => { if (e.target === bd) { bd.remove(); window.removeEventListener('keydown', onKeyDown); } });

  render();
}
