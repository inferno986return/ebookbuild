// Google Docs / MS Word-Style Code Review Commenting Bubbles for the Code Editor
// Persisted per-project & per-file in Studio's SQLite annotations table with threaded replies,
// line-anchored margin bubbles, colour categories (Review / Critical / Question / Approved),
// and 1-click Resolve / Reopen / Jump / Reply / Delete.

import { api } from './api.js';
import { escapeHTML } from './editor.js';

const COMMENT_PREFIX = '__EBS_REVIEW_V1__:';

function encodeReviewNote(payload) {
  return COMMENT_PREFIX + JSON.stringify(payload);
}

function decodeReviewNote(rawNote) {
  const s = String(rawNote || '');
  if (!s.startsWith(COMMENT_PREFIX)) return null;
  try {
    const obj = JSON.parse(s.slice(COMMENT_PREFIX.length));
    if (obj && typeof obj === 'object') return obj;
  } catch (_) {}
  return null;
}

function isReviewAnnotation(ann) {
  return Boolean(ann && String(ann.note || '').startsWith(COMMENT_PREFIX));
}

export function createCodeCommentsController({
  surfaceEl,
  editorEl,
  getActiveTab,
  getProjectPath,
  getEditorMetrics,
  jumpToEditorLine,
  toast,
}) {
  if (!surfaceEl || !editorEl) return null;

  let railEl = surfaceEl.querySelector('#code-comment-rail');
  if (!railEl) {
    railEl = document.createElement('div');
    railEl.id = 'code-comment-rail';
    railEl.className = 'code-comment-rail';
    surfaceEl.appendChild(railEl);
  }

  let activeCardEl = null;
  let activeCommentId = null;
  let showResolved = false;
  let commentsByFile = new Map(); // fileHref -> Array<{ ann, meta }>

  const closeActiveCard = () => {
    if (activeCardEl) {
      activeCardEl.remove();
      activeCardEl = null;
    }
    activeCommentId = null;
  };

  document.addEventListener('mousedown', (e) => {
    if (activeCardEl && !activeCardEl.contains(e.target) && !e.target.closest('.cc-bubble')) {
      closeActiveCard();
    }
  });

  const getTabComments = (tab) => {
    if (!tab || !tab.path) return [];
    return commentsByFile.get(tab.path) || [];
  };

  const updateToolbarCount = () => {
    const tab = getActiveTab();
    const list = getTabComments(tab);
    const openCnt = list.filter((x) => !x.ann.resolved).length;
    const badge = document.getElementById('status-comments');
    if (badge) {
      badge.textContent = openCnt > 0 ? `💬 ${openCnt}` : '💬 0';
      badge.title = `${openCnt} open review comment(s) in this file (${list.length} total) — Click to add or browse (Ctrl+Alt+M)`;
      badge.classList.toggle('has-comments', openCnt > 0);
    }
  };

  async function loadCommentsForTab(tab) {
    if (!tab || !tab.path || tab.isBinary || (tab.kind && tab.kind !== 'file')) {
      railEl.innerHTML = '';
      closeActiveCard();
      updateToolbarCount();
      return [];
    }
    const proj = getProjectPath() || tab.path;
    try {
      const all = (await api.listAnnotations(proj, tab.path)) || [];
      const parsed = all
        .filter(isReviewAnnotation)
        .map((ann) => ({ ann, meta: decodeReviewNote(ann.note) || { line: 1, body: '', author: 'Editor', replies: [] } }))
        .sort((a, b) => (a.meta.line || 1) - (b.meta.line || 1) || (a.ann.id - b.ann.id));
      commentsByFile.set(tab.path, parsed);
    } catch (_) {
      commentsByFile.set(tab.path, []);
    }
    renderBubbles();
    updateToolbarCount();
    return commentsByFile.get(tab.path) || [];
  }

  function renderBubbles() {
    const tab = getActiveTab();
    if (!tab || tab.isBinary || (tab.kind && tab.kind !== 'file')) {
      railEl.innerHTML = '';
      return;
    }
    const all = getTabComments(tab);
    const visible = showResolved ? all : all.filter((x) => !x.ann.resolved);
    if (!visible.length) {
      railEl.innerHTML = '';
      return;
    }

    const { lineHeight, padTop } = getEditorMetrics();
    const scrollTop = editorEl.scrollTop || 0;
    const viewH = editorEl.clientHeight || 600;

    // Group comments on the same line into a single bubble badge (with count!)
    const byLine = new Map();
    for (const item of visible) {
      const ln = Math.max(1, Number(item.meta.line) || 1);
      if (!byLine.has(ln)) byLine.set(ln, []);
      byLine.get(ln).push(item);
    }

    let html = '';
    for (const [ln, group] of byLine.entries()) {
      const topPx = padTop + (ln - 1) * lineHeight - scrollTop;
      if (topPx < -24 || topPx > viewH + 24) continue;
      const primary = group[0];
      const col = primary.ann.color || 'yellow';
      const resolvedAll = group.every((g) => g.ann.resolved);
      const replyCount = group.reduce((acc, g) => acc + ((g.meta.replies || []).length), 0);
      const label = group.length > 1 ? `💬 ${group.length}` : (replyCount > 0 ? `💬 ${1 + replyCount}` : '💬');
      const tip = `Ln ${ln}: ${primary.meta.body || primary.ann.selectedText || 'Review comment'}`;
      html += `
        <button type="button"
          class="cc-bubble cc-col-${escapeHTML(col)}${resolvedAll ? ' cc-resolved' : ''}${group.some((g) => g.ann.id === activeCommentId) ? ' active' : ''}"
          data-cc-line="${ln}"
          style="top:${Math.round(topPx)}px"
          title="${escapeHTML(tip)}">${label}</button>
      `;
    }
    railEl.innerHTML = html;
    railEl.querySelectorAll('.cc-bubble').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const ln = Number(btn.dataset.ccLine) || 1;
        const group = byLine.get(ln) || [];
        if (group.length) {
          openThreadCard(tab, group, btn.getBoundingClientRect());
        }
      });
    });
  }

  function openThreadCard(tab, group, anchorRect) {
    closeActiveCard();
    if (!group || !group.length) return;
    activeCommentId = group[0].ann.id;

    const card = document.createElement('div');
    card.className = 'cc-thread-card';
    const ln = group[0].meta.line || 1;

    const renderGroupHTML = () => group.map((item) => {
      const { ann, meta } = item;
      const colLabels = { yellow: 'Review', red: 'Critical', blue: 'Question', green: 'Approved' };
      const replies = meta.replies || [];
      return `
        <div class="cc-item ${ann.resolved ? 'cc-item-resolved' : ''}" data-cc-id="${ann.id}">
          <div class="cc-item-head">
            <span class="pop-dot dot-${escapeHTML(ann.color || 'yellow')}"></span>
            <strong>${escapeHTML(meta.author || 'Reviewer')}</strong>
            <span class="lib-val-pill muted" style="font-size:10px">${escapeHTML(colLabels[ann.color] || 'Review')}</span>
            ${ann.resolved ? '<span class="lib-val-pill clean" style="font-size:10px">✓ Resolved</span>' : ''}
            <span class="mini-card-sub" style="margin-left:auto">Ln ${meta.line || 1}</span>
          </div>
          ${ann.selectedText ? `<div class="cc-quote">“${escapeHTML(ann.selectedText.slice(0, 120))}${ann.selectedText.length > 120 ? '…' : ''}”</div>` : ''}
          <div class="cc-body">${escapeHTML(meta.body || '')}</div>
          ${replies.length ? `
            <div class="cc-replies">
              ${replies.map((r) => `
                <div class="cc-reply-row">
                  <span class="cc-reply-author">${escapeHTML(r.author || 'Reviewer')}</span>
                  <span class="cc-reply-time">${escapeHTML(r.at || '')}</span>
                  <div class="cc-reply-text">${escapeHTML(r.text || '')}</div>
                </div>
              `).join('')}
            </div>
          ` : ''}
          <div class="cc-reply-form">
            <input type="text" class="cc-reply-input" data-reply-for="${ann.id}" placeholder="Reply to thread… (Enter)"/>
            <button type="button" class="small-btn" data-reply-send="${ann.id}">Reply</button>
          </div>
          <div class="cc-item-actions">
            <button type="button" class="small-btn" data-cc-jump="${meta.line || 1}">Jump to Ln ${meta.line || 1}</button>
            <button type="button" class="small-btn" data-cc-resolve="${ann.id}">${ann.resolved ? '↺ Reopen' : '✓ Resolve'}</button>
            <button type="button" class="small-btn" data-cc-del="${ann.id}" style="color:var(--error);margin-left:auto">Delete</button>
          </div>
        </div>
      `;
    }).join('<div class="proof-item-sep"></div>');

    card.innerHTML = `
      <div class="cc-card-head">
        <span>💬 Code Review · Line ${ln}</span>
        <label class="check-row" style="margin:0 6px 0 auto;font-size:10.5px"><input type="checkbox" id="cc-show-res" ${showResolved ? 'checked' : ''}/> Resolved</label>
        <button type="button" class="proof-close" id="cc-close" title="Close">×</button>
      </div>
      <div class="cc-card-list">${renderGroupHTML()}</div>
    `;

    document.body.appendChild(card);
    activeCardEl = card;

    const w = Math.min(370, window.innerWidth - 20);
    const left = Math.max(10, Math.min(window.innerWidth - w - 12, (anchorRect?.left ?? (window.innerWidth - w - 30)) - w - 8));
    let top = (anchorRect?.top ?? 120) - 6;
    const h = card.offsetHeight || 220;
    if (top + h > window.innerHeight - 14) top = Math.max(10, window.innerHeight - h - 14);
    card.style.left = `${left}px`;
    card.style.top = `${top}px`;

    card.querySelector('#cc-close')?.addEventListener('click', closeActiveCard);
    card.querySelector('#cc-show-res')?.addEventListener('change', (e) => {
      showResolved = e.target.checked;
      renderBubbles();
    });

    card.querySelectorAll('[data-cc-jump]').forEach((b) => {
      b.addEventListener('click', () => {
        jumpToEditorLine(Number(b.dataset.ccJump) || 1);
      });
    });

    const postReply = async (annId) => {
      const inp = card.querySelector(`[data-reply-for="${annId}"]`);
      const text = inp?.value.trim();
      if (!text) return;
      const target = group.find((g) => g.ann.id === annId);
      if (!target) return;
      const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      target.meta.replies = [...(target.meta.replies || []), { author: 'Editor', at: now, text }];
      await api.updateAnnotation(target.ann.id, encodeReviewNote(target.meta), target.ann.color, target.ann.resolved);
      await loadCommentsForTab(tab);
      const refreshed = getTabComments(tab).filter((x) => (x.meta.line || 1) === ln && (showResolved || !x.ann.resolved));
      openThreadCard(tab, refreshed.length ? refreshed : [target], anchorRect);
    };

    card.querySelectorAll('[data-reply-send]').forEach((b) => {
      b.addEventListener('click', () => postReply(Number(b.dataset.replySend)));
    });
    card.querySelectorAll('.cc-reply-input').forEach((inp) => {
      inp.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter') { ev.preventDefault(); postReply(Number(inp.dataset.replyFor)); }
      });
    });

    card.querySelectorAll('[data-cc-resolve]').forEach((b) => {
      b.addEventListener('click', async () => {
        const id = Number(b.dataset.ccResolve);
        const target = group.find((g) => g.ann.id === id);
        if (!target) return;
        const nextRes = !target.ann.resolved;
        await api.updateAnnotation(target.ann.id, encodeReviewNote(target.meta), target.ann.color, nextRes);
        toast?.(nextRes ? 'Review comment resolved ✓' : 'Review comment reopened');
        closeActiveCard();
        await loadCommentsForTab(tab);
      });
    });

    card.querySelectorAll('[data-cc-del]').forEach((b) => {
      b.addEventListener('click', async () => {
        const id = Number(b.dataset.ccDel);
        await api.deleteAnnotation(id);
        toast?.('Deleted review comment');
        closeActiveCard();
        await loadCommentsForTab(tab);
      });
    });
  }

  function promptAddCommentAtSelection() {
    const tab = getActiveTab();
    if (!tab || tab.isBinary || (tab.kind && tab.kind !== 'file')) {
      toast?.('Open a text / XHTML / CSS file to add a code review comment');
      return;
    }
    closeActiveCard();

    const text = editorEl.value || '';
    const s = editorEl.selectionStart || 0;
    const en = editorEl.selectionEnd || s;
    const line = text.slice(0, s).split('\n').length;
    const excerpt = en > s
      ? text.slice(s, en).trim().slice(0, 160)
      : (text.split('\n')[line - 1] || '').trim().slice(0, 140);

    const card = document.createElement('div');
    card.className = 'cc-thread-card cc-new-card';
    card.innerHTML = `
      <div class="cc-card-head">
        <span>💬 New Code Review Comment · Line ${line}</span>
        <button type="button" class="proof-close" id="cc-new-close">×</button>
      </div>
      ${excerpt ? `<div class="cc-quote">“${escapeHTML(excerpt)}”</div>` : ''}
      <div class="pop-colors" style="margin:6px 0">
        <span class="mini-card-sub" style="margin-right:4px">Tag:</span>
        <button type="button" class="swatch swatch-yellow selected" data-cc-c="yellow" title="Review Note"></button>
        <button type="button" class="swatch swatch-red" data-cc-c="red" title="Critical Issue / Bug"></button>
        <button type="button" class="swatch swatch-blue" data-cc-c="blue" title="Question / Fact-Check"></button>
        <button type="button" class="swatch swatch-green" data-cc-c="green" title="Approved / LGTM"></button>
      </div>
      <textarea id="cc-new-body" rows="3" class="cc-new-ta" placeholder="Write your Google Docs / MS Word-style review note… (Ctrl+Enter to save)"></textarea>
      <div class="cc-item-actions" style="margin-top:7px">
        <button type="button" class="small-btn" id="cc-new-cancel">Cancel</button>
        <button type="button" class="small-btn btn-primary" id="cc-new-save" style="margin-left:auto">💬 Post Comment</button>
      </div>
    `;
    document.body.appendChild(card);
    activeCardEl = card;

    const r = surfaceEl.getBoundingClientRect();
    card.style.left = `${Math.max(12, r.right - 390)}px`;
    card.style.top = `${Math.max(60, r.top + 48)}px`;

    let chosenCol = 'yellow';
    card.querySelectorAll('[data-cc-c]').forEach((b) => {
      b.addEventListener('click', () => {
        chosenCol = b.dataset.ccC;
        card.querySelectorAll('[data-cc-c]').forEach((x) => x.classList.toggle('selected', x === b));
      });
    });

    const save = async () => {
      const body = card.querySelector('#cc-new-body')?.value.trim();
      if (!body) { toast?.('Enter a comment before posting'); return; }
      const proj = getProjectPath() || tab.path;
      const meta = {
        line,
        start: s,
        end: en,
        author: 'Reviewer',
        createdAt: new Date().toISOString(),
        body,
        replies: [],
      };
      try {
        await api.addAnnotation({
          projectPath: proj,
          fileHref: tab.path,
          selectedText: excerpt,
          note: encodeReviewNote(meta),
          color: chosenCol,
          resolved: false,
        });
        closeActiveCard();
        await loadCommentsForTab(tab);
        toast?.(`Added review comment bubble on Line ${line}`);
      } catch (err) {
        toast?.(`Failed to save comment: ${err}`);
      }
    };

    card.querySelector('#cc-new-close')?.addEventListener('click', closeActiveCard);
    card.querySelector('#cc-new-cancel')?.addEventListener('click', closeActiveCard);
    card.querySelector('#cc-new-save')?.addEventListener('click', save);
    const ta = card.querySelector('#cc-new-body');
    ta?.focus();
    ta?.addEventListener('keydown', (ev) => {
      if ((ev.ctrlKey || ev.metaKey) && ev.key === 'Enter') { ev.preventDefault(); save(); }
      if (ev.key === 'Escape') { ev.preventDefault(); closeActiveCard(); }
    });
  }

  function openCommentsOverviewPopup() {
    const tab = getActiveTab();
    if (!tab || tab.isBinary || (tab.kind && tab.kind !== 'file')) {
      toast?.('Open a text file to view or add review comments');
      return;
    }
    const all = getTabComments(tab);
    if (!all.length) {
      promptAddCommentAtSelection();
      return;
    }
    const r = surfaceEl.getBoundingClientRect();
    openThreadCard(tab, showResolved ? all : (all.filter((x) => !x.ann.resolved).length ? all.filter((x) => !x.ann.resolved) : all), {
      left: r.right - 8,
      top: r.top + 38,
    });
  }

  return {
    loadCommentsForTab,
    renderBubbles,
    promptAddCommentAtSelection,
    openCommentsOverviewPopup,
    closeActiveCard,
  };
}
