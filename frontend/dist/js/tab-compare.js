// Tab Context Menu (Resize, Close Left/Right/Others/By-Filetype, Clone Tab)
// + Interactive Side-by-Side Split View & LCS Diff Comparison Tool

import { escapeHTML } from './editor.js';

let activeTabCtxMenu = null;

export function closeTabContextMenu() {
  if (activeTabCtxMenu) {
    activeTabCtxMenu.remove();
    activeTabCtxMenu = null;
  }
}

document.addEventListener('mousedown', (e) => {
  if (activeTabCtxMenu && !activeTabCtxMenu.contains(e.target)) {
    closeTabContextMenu();
  }
});
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && activeTabCtxMenu) closeTabContextMenu();
});

function tabFiletypeKey(tab) {
  if (!tab) return '';
  if (tab.kind && tab.kind !== 'file') return `kind:${tab.kind}`;
  const ext = String(tab.ext || '').toLowerCase();
  if (ext) return `ext:${ext}`;
  const m = String(tab.name || '').match(/(\.[a-z0-9]+)$/i);
  return m ? `ext:${m[1].toLowerCase()}` : 'ext:plain';
}

function tabFiletypeLabel(tab) {
  if (!tab) return 'this type';
  if (tab.kind && tab.kind !== 'file') return `${tab.kind} tabs`;
  const ext = String(tab.ext || '').toLowerCase();
  return ext ? `${ext} files` : 'plain files';
}

function isTextTab(tab) {
  return Boolean(tab && !tab.isBinary && (!tab.kind || tab.kind === 'file'));
}

export function openTabContextMenu(e, tab, hooks) {
  e.preventDefault();
  e.stopPropagation();
  closeTabContextMenu();

  const tabs = hooks.getOpenTabs() || [];
  const idx = tabs.findIndex((t) => t.path === tab.path);
  if (idx === -1) return;

  const leftCount = idx;
  const rightCount = tabs.length - 1 - idx;
  const othersCount = tabs.length - 1;
  const ftKey = tabFiletypeKey(tab);
  const ftLabel = tabFiletypeLabel(tab);
  const sameTypeTabs = tabs.filter((t) => tabFiletypeKey(t) === ftKey);
  const savedTabs = tabs.filter((t) => !t.dirty);
  const otherTextTabs = tabs.filter((t) => t.path !== tab.path && isTextTab(t));

  const menu = document.createElement('div');
  menu.className = 'editor-ctx-menu tab-ctx-menu';
  const items = [];
  const groups = hooks.getTabGroups?.() || [];
  const isPinned = Boolean(tab.pinned);

  items.push({ header: `Tab · ${tab.name.slice(0, 34)}` });
  items.push({
    label: isPinned ? '📌 Unpin Tab' : '📌 Pin Tab',
    bold: true,
    act: () => hooks.togglePinTab?.(tab.path),
  });
  items.push({
    label: '← Move Tab Left',
    disabled: idx <= 0,
    act: () => hooks.moveTabBy?.(tab.path, -1),
  });
  items.push({
    label: 'Move Tab Right →',
    disabled: idx >= tabs.length - 1,
    act: () => hooks.moveTabBy?.(tab.path, 1),
  });

  items.push({ sep: true });
  items.push({ header: 'Tab Groups (Chrome-Style)' });
  items.push({
    label: '🎨 Add Tab to New Group…',
    bold: true,
    act: () => hooks.createGroupForTab?.(tab.path),
  });
  if (groups.length) {
    for (const g of groups) {
      const inThis = tab.groupId === g.id;
      items.push({
        label: `${inThis ? '✓ ' : '● '}Group: ${g.name}`,
        disabled: inThis,
        act: () => hooks.addTabToGroup?.(tab.path, g.id),
      });
    }
  }
  if (tab.groupId) {
    items.push({
      label: '✕ Remove Tab from Group',
      act: () => hooks.removeTabFromGroup?.(tab.path),
    });
  }

  items.push({ sep: true });
  items.push({ label: 'Close Tab', kbd: 'Ctrl+W', act: () => hooks.closeTab(tab.path) });
  items.push({ label: `Close Others (${othersCount})`, disabled: othersCount <= 0, act: () => hooks.closeOtherTabs(tab.path) });
  items.push({ label: `Close Tabs to the Left (${leftCount})`, disabled: leftCount <= 0, act: () => hooks.closeTabsLeft(tab.path) });
  items.push({ label: `Close Tabs to the Right (${rightCount})`, disabled: rightCount <= 0, act: () => hooks.closeTabsRight(tab.path) });
  items.push({
    label: `Close All ${ftLabel} (${sameTypeTabs.length})`,
    disabled: sameTypeTabs.length <= 0,
    act: () => hooks.closeTabsByFiletype(ftKey, ftLabel),
  });
  items.push({
    label: `Close All Saved / Unmodified (${savedTabs.length})`,
    disabled: savedTabs.length <= 0,
    act: () => hooks.closeSavedTabs(),
  });

  items.push({ sep: true });
  items.push({ header: 'Clone, Split & Diff Comparison' });
  items.push({
    label: '⧉ Clone Tab (Open Duplicate)',
    bold: true,
    disabled: !isTextTab(tab),
    act: () => hooks.cloneTab(tab),
  });
  items.push({
    label: '◫ Open Side-by-Side / Diff Comparison…',
    bold: true,
    disabled: !isTextTab(tab),
    act: () => hooks.openCompareSplit(tab, otherTextTabs[0] || null, 'diff'),
  });
  if (isTextTab(tab) && tab.dirty) {
    items.push({
      label: '⇄ Diff Against Saved Disk Version',
      act: () => hooks.openCompareSplit(tab, { path: '__saved__', name: `${tab.name} (Saved on Disk)`, content: tab.savedContent || '' }, 'diff'),
    });
  }
  if (isTextTab(tab) && otherTextTabs.length > 0) {
    otherTextTabs.slice(0, 5).forEach((other) => {
      items.push({
        label: `⇄ Compare with “${other.name.slice(0, 26)}”`,
        act: () => hooks.openCompareSplit(tab, other, 'diff'),
      });
    });
  }

  items.push({ sep: true });
  items.push({ header: 'Resize Tab Width' });
  const curW = tab.customWidth || hooks.getDefaultTabWidth?.() || 168;
  for (const [lbl, px] of [['Compact (110 px)', 110], ['Standard (168 px)', 168], ['Wide (240 px)', 240], ['Extra Wide (320 px)', 320]]) {
    items.push({
      label: `${Math.abs(curW - px) <= 6 ? '✓ ' : '   '}${lbl}`,
      act: () => hooks.setTabWidth(tab, px, false),
    });
  }
  items.push({
    label: '↔ Apply Width to All Tabs (Prompt px)…',
    act: () => {
      const val = window.prompt('Enter tab width in pixels (72 – 420) for all tabs:', String(hooks.getDefaultTabWidth?.() || 168));
      const num = parseInt(val || '', 10);
      if (Number.isFinite(num) && num >= 72 && num <= 420) {
        hooks.setTabWidth(tab, num, true);
      }
    },
  });
  items.push({ label: '↺ Reset Tab Widths', act: () => hooks.resetTabWidths(tab) });

  items.forEach((it) => {
    if (it.sep) {
      const hr = document.createElement('div');
      hr.className = 'editor-ctx-sep';
      menu.appendChild(hr);
      return;
    }
    if (it.header) {
      const hd = document.createElement('div');
      hd.className = 'editor-ctx-head';
      hd.textContent = it.header;
      menu.appendChild(hd);
      return;
    }
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'editor-ctx-item' + (it.bold ? ' ctx-bold' : '');
    if (it.disabled) btn.disabled = true;
    btn.innerHTML = `<span>${escapeHTML(it.label)}</span>${it.kbd ? `<span class="editor-ctx-kbd">${escapeHTML(it.kbd)}</span>` : ''}`;
    btn.addEventListener('mousedown', (ev) => {
      ev.preventDefault();
      closeTabContextMenu();
      if (!it.disabled) it.act?.();
    });
    menu.appendChild(btn);
  });

  document.body.appendChild(menu);
  activeTabCtxMenu = menu;
  const r = menu.getBoundingClientRect();
  const pad = 8;
  menu.style.left = `${Math.min(window.innerWidth - r.width - pad, Math.max(pad, e.clientX))}px`;
  menu.style.top = `${Math.min(window.innerHeight - r.height - pad, Math.max(pad, e.clientY))}px`;
}

// --- Pure-JS Myers/LCS Line-by-Line Diff Engine + Word-Level Inline Highlight ---
function computeLineDiff(leftText, rightText, ignoreWS = false) {
  const aLines = String(leftText || '').replace(/\r\n/g, '\n').split('\n');
  const bLines = String(rightText || '').replace(/\r\n/g, '\n').split('\n');
  const norm = (s) => (ignoreWS ? s.trim().replace(/\s+/g, ' ') : s);

  const aNorm = aLines.map(norm);
  const bNorm = bLines.map(norm);
  const n = aLines.length;
  const m = bLines.length;

  // Fast trim of common prefix & suffix for instant performance even on 5,000-line XHTML chapters
  let pre = 0;
  while (pre < n && pre < m && aNorm[pre] === bNorm[pre]) pre++;
  let suf = 0;
  while (suf < (n - pre) && suf < (m - pre) && aNorm[n - 1 - suf] === bNorm[m - 1 - suf]) suf++;

  const ops = [];
  for (let i = 0; i < pre; i++) {
    ops.push({ type: 'eq', la: i + 1, lb: i + 1, a: aLines[i], b: bLines[i] });
  }

  const nMid = n - pre - suf;
  const mMid = m - pre - suf;
  if (nMid * mMid <= 4000000) {
    // Exact LCS DP over the differing middle window
    const dp = new Int32Array((nMid + 1) * (mMid + 1));
    const stride = mMid + 1;
    for (let i = nMid - 1; i >= 0; i--) {
      for (let j = mMid - 1; j >= 0; j--) {
        if (aNorm[pre + i] === bNorm[pre + j]) {
          dp[i * stride + j] = dp[(i + 1) * stride + (j + 1)] + 1;
        } else {
          const d1 = dp[(i + 1) * stride + j];
          const d2 = dp[i * stride + (j + 1)];
          dp[i * stride + j] = d1 >= d2 ? d1 : d2;
        }
      }
    }
    let i = 0;
    let j = 0;
    while (i < nMid && j < mMid) {
      if (aNorm[pre + i] === bNorm[pre + j]) {
        ops.push({ type: 'eq', la: pre + i + 1, lb: pre + j + 1, a: aLines[pre + i], b: bLines[pre + j] });
        i++;
        j++;
      } else if (dp[(i + 1) * stride + j] >= dp[i * stride + (j + 1)]) {
        ops.push({ type: 'del', la: pre + i + 1, lb: null, a: aLines[pre + i], b: '' });
        i++;
      } else {
        ops.push({ type: 'add', la: null, lb: pre + j + 1, a: '', b: bLines[pre + j] });
        j++;
      }
    }
    while (i < nMid) { ops.push({ type: 'del', la: pre + i + 1, lb: null, a: aLines[pre + i], b: '' }); i++; }
    while (j < mMid) { ops.push({ type: 'add', la: null, lb: pre + j + 1, a: '', b: bLines[pre + j] }); j++; }
  } else {
    // Fallback linear pairing for massive files
    const maxLen = Math.max(nMid, mMid);
    for (let k = 0; k < maxLen; k++) {
      if (k < nMid && k < mMid) {
        if (aNorm[pre + k] === bNorm[pre + k]) {
          ops.push({ type: 'eq', la: pre + k + 1, lb: pre + k + 1, a: aLines[pre + k], b: bLines[pre + k] });
        } else {
          ops.push({ type: 'del', la: pre + k + 1, lb: null, a: aLines[pre + k], b: '' });
          ops.push({ type: 'add', la: null, lb: pre + k + 1, a: '', b: bLines[pre + k] });
        }
      } else if (k < nMid) {
        ops.push({ type: 'del', la: pre + k + 1, lb: null, a: aLines[pre + k], b: '' });
      } else {
        ops.push({ type: 'add', la: null, lb: pre + k + 1, a: '', b: bLines[pre + k] });
      }
    }
  }

  for (let k = 0; k < suf; k++) {
    const ia = n - suf + k;
    const ib = m - suf + k;
    ops.push({ type: 'eq', la: ia + 1, lb: ib + 1, a: aLines[ia], b: bLines[ib] });
  }

  // Pair adjacent del + add blocks into aligned side-by-side rows (marking modified pairs!)
  const rows = [];
  let idx = 0;
  let added = 0;
  let removed = 0;
  let changed = 0;
  while (idx < ops.length) {
    if (ops[idx].type === 'eq') {
      rows.push({ kind: 'eq', la: ops[idx].la, lb: ops[idx].lb, a: ops[idx].a, b: ops[idx].b });
      idx++;
      continue;
    }
    const dels = [];
    const adds = [];
    while (idx < ops.length && ops[idx].type !== 'eq') {
      if (ops[idx].type === 'del') dels.push(ops[idx]);
      else adds.push(ops[idx]);
      idx++;
    }
    const pairs = Math.max(dels.length, adds.length);
    for (let k = 0; k < pairs; k++) {
      const d = dels[k] || null;
      const a = adds[k] || null;
      if (d && a) {
        changed++;
        rows.push({ kind: 'chg', la: d.la, lb: a.lb, a: d.a, b: a.b });
      } else if (d) {
        removed++;
        rows.push({ kind: 'del', la: d.la, lb: null, a: d.a, b: '' });
      } else if (a) {
        added++;
        rows.push({ kind: 'add', la: null, lb: a.lb, a: '', b: a.b });
      }
    }
  }
  const total = Math.max(1, rows.length);
  const eqCount = rows.filter((r) => r.kind === 'eq').length;
  return { rows, added, removed, changed, pctIdentical: Math.round((eqCount / total) * 100) };
}

function highlightInlineWordDiff(aStr, bStr) {
  let pre = 0;
  const minLen = Math.min(aStr.length, bStr.length);
  while (pre < minLen && aStr[pre] === bStr[pre]) pre++;
  let suf = 0;
  while (suf < (minLen - pre) && aStr[aStr.length - 1 - suf] === bStr[bStr.length - 1 - suf]) suf++;
  const aMid = aStr.slice(pre, aStr.length - suf);
  const bMid = bStr.slice(pre, bStr.length - suf);
  const aHTML = escapeHTML(aStr.slice(0, pre))
    + (aMid ? `<mark class="cmp-char-del">${escapeHTML(aMid)}</mark>` : '')
    + escapeHTML(aStr.slice(aStr.length - suf));
  const bHTML = escapeHTML(bStr.slice(0, pre))
    + (bMid ? `<mark class="cmp-char-add">${escapeHTML(bMid)}</mark>` : '')
    + escapeHTML(bStr.slice(bStr.length - suf));
  return { aHTML, bHTML };
}

function buildUnifiedPatchText(leftName, rightName, rows) {
  const out = [`--- ${leftName}`, `+++ ${rightName}`];
  for (const r of rows) {
    if (r.kind === 'eq') out.push(` ${r.a}`);
    else if (r.kind === 'del') out.push(`-${r.a}`);
    else if (r.kind === 'add') out.push(`+${r.b}`);
    else {
      out.push(`-${r.a}`);
      out.push(`+${r.b}`);
    }
  }
  return out.join('\n');
}

// --- Side-by-Side Split & Live Diff Comparison Tab Renderer ---
export function renderCompareSplitTab(container, tab, hooks) {
  if (!tab.compareState) {
    tab.compareState = {
      mode: 'diff', // diff | split | unified
      leftPath: '',
      rightPath: '',
      leftTitle: 'Left',
      rightTitle: 'Right',
      leftText: '',
      rightText: '',
      ignoreWS: false,
      onlyDiffs: false,
      syncScroll: true,
      diffCursor: -1,
    };
  }
  const st = tab.compareState;
  const openTextTabs = (hooks.getOpenTabs?.() || []).filter(isTextTab);

  // Sync live content from open tabs if linked
  const leftLive = openTextTabs.find((t) => t.path === st.leftPath);
  if (leftLive) {
    st.leftText = leftLive.content || '';
    st.leftTitle = leftLive.name;
  }
  const rightLive = openTextTabs.find((t) => t.path === st.rightPath);
  if (rightLive) {
    st.rightText = rightLive.content || '';
    st.rightTitle = rightLive.name;
  }

  const diff = computeLineDiff(st.leftText, st.rightText, st.ignoreWS);
  const diffIndices = [];
  diff.rows.forEach((r, i) => { if (r.kind !== 'eq') diffIndices.push(i); });

  const renderSourceOptions = (curPath, fallbackTitle) => {
    const opts = openTextTabs.map((t) =>
      `<option value="${escapeHTML(t.path)}" ${curPath === t.path ? 'selected' : ''}>${escapeHTML(t.name)}${t.dirty ? ' •' : ''}</option>`
    );
    if (!openTextTabs.some((t) => t.path === curPath)) {
      opts.unshift(`<option value="${escapeHTML(curPath || '__buf__')}" selected>${escapeHTML(fallbackTitle || 'Snapshot / Buffer')}</option>`);
    }
    return opts.join('');
  };

  let bodyHTML = '';
  if (st.mode === 'split') {
    bodyHTML = `
      <div class="cmp-split-grid">
        <div class="cmp-pane">
          <div class="cmp-pane-head">
            <strong>${escapeHTML(st.leftTitle)}</strong>
            <span class="mini-card-sub">${st.leftText.split('\n').length} lines</span>
            ${leftLive ? `<button type="button" class="small-btn" id="cmp-save-left">Save Left</button>` : ''}
          </div>
          <textarea id="cmp-ed-left" class="cmp-textarea" spellcheck="false">${escapeHTML(st.leftText)}</textarea>
        </div>
        <div class="cmp-pane">
          <div class="cmp-pane-head">
            <strong>${escapeHTML(st.rightTitle)}</strong>
            <span class="mini-card-sub">${st.rightText.split('\n').length} lines</span>
            ${rightLive ? `<button type="button" class="small-btn" id="cmp-save-right">Save Right</button>` : ''}
          </div>
          <textarea id="cmp-ed-right" class="cmp-textarea" spellcheck="false">${escapeHTML(st.rightText)}</textarea>
        </div>
      </div>
    `;
  } else if (st.mode === 'unified') {
    const linesHTML = diff.rows.map((r, i) => {
      if (st.onlyDiffs && r.kind === 'eq') return '';
      if (r.kind === 'eq') {
        return `<div class="cmp-u-row cmp-eq" data-row="${i}"><span class="cmp-ln">${r.la}</span><span class="cmp-ln">${r.lb}</span><span class="cmp-sig"> </span><span class="cmp-code">${escapeHTML(r.a)}</span></div>`;
      }
      if (r.kind === 'del') {
        return `<div class="cmp-u-row cmp-del" data-row="${i}"><span class="cmp-ln">${r.la}</span><span class="cmp-ln"></span><span class="cmp-sig">-</span><span class="cmp-code">${escapeHTML(r.a)}</span></div>`;
      }
      if (r.kind === 'add') {
        return `<div class="cmp-u-row cmp-add" data-row="${i}"><span class="cmp-ln"></span><span class="cmp-ln">${r.lb}</span><span class="cmp-sig">+</span><span class="cmp-code">${escapeHTML(r.b)}</span></div>`;
      }
      const { aHTML, bHTML } = highlightInlineWordDiff(r.a, r.b);
      return `<div class="cmp-u-row cmp-del" data-row="${i}"><span class="cmp-ln">${r.la}</span><span class="cmp-ln"></span><span class="cmp-sig">-</span><span class="cmp-code">${aHTML}</span></div>`
        + `<div class="cmp-u-row cmp-add" data-row="${i}"><span class="cmp-ln"></span><span class="cmp-ln">${r.lb}</span><span class="cmp-sig">+</span><span class="cmp-code">${bHTML}</span></div>`;
    }).join('');
    bodyHTML = `<div class="cmp-diff-scroll" id="cmp-diff-scroll">${linesHTML || '<div class="empty-state">✨ Files are 100% identical!</div>'}</div>`;
  } else {
    // Side-by-Side Diff View
    const rowsHTML = diff.rows.map((r, i) => {
      if (st.onlyDiffs && r.kind === 'eq') return '';
      let aHTML = escapeHTML(r.a);
      let bHTML = escapeHTML(r.b);
      if (r.kind === 'chg') {
        const hi = highlightInlineWordDiff(r.a, r.b);
        aHTML = hi.aHTML;
        bHTML = hi.bHTML;
      }
      const lCls = r.kind === 'del' || r.kind === 'chg' ? 'cmp-del' : (r.kind === 'add' ? 'cmp-empty' : 'cmp-eq');
      const rCls = r.kind === 'add' || r.kind === 'chg' ? 'cmp-add' : (r.kind === 'del' ? 'cmp-empty' : 'cmp-eq');
      return `
        <div class="cmp-sbs-row ${r.kind !== 'eq' ? 'cmp-has-diff' : ''}" data-row="${i}">
          <div class="cmp-cell ${lCls}"><span class="cmp-ln">${r.la ?? ''}</span><span class="cmp-code">${aHTML}</span></div>
          <div class="cmp-cell ${rCls}"><span class="cmp-ln">${r.lb ?? ''}</span><span class="cmp-code">${bHTML}</span></div>
        </div>
      `;
    }).join('');
    bodyHTML = `
      <div class="cmp-sbs-header">
        <div>Left: <strong>${escapeHTML(st.leftTitle)}</strong></div>
        <div>Right: <strong>${escapeHTML(st.rightTitle)}</strong></div>
      </div>
      <div class="cmp-diff-scroll" id="cmp-diff-scroll">${rowsHTML || '<div class="empty-state">✨ Files are 100% identical!</div>'}</div>
    `;
  }

  container.innerHTML = `
    <div class="reader-toolbar cmp-toolbar">
      <div class="reader-tb-group">
        <span class="reader-book-title">◫ Side-by-Side &amp; Diff</span>
        <select id="cmp-left-sel" class="reader-select" title="Left tab">${renderSourceOptions(st.leftPath, st.leftTitle)}</select>
        <button type="button" class="small-btn" id="cmp-swap" title="Swap Left &amp; Right">⇄</button>
        <select id="cmp-right-sel" class="reader-select" title="Right tab">${renderSourceOptions(st.rightPath, st.rightTitle)}</select>
      </div>
      <div class="reader-tb-group">
        <div class="seg-group">
          <button type="button" class="seg-btn ${st.mode === 'diff' ? 'active' : ''}" data-cmode="diff">Side-by-Side Diff</button>
          <button type="button" class="seg-btn ${st.mode === 'unified' ? 'active' : ''}" data-cmode="unified">Unified Diff</button>
          <button type="button" class="seg-btn ${st.mode === 'split' ? 'active' : ''}" data-cmode="split">Side-by-Side Edit</button>
        </div>
        <button type="button" class="small-btn" id="cmp-prev-diff" title="Previous Difference">↑ Diff</button>
        <button type="button" class="small-btn" id="cmp-next-diff" title="Next Difference">↓ Diff</button>
        <label class="check-row" style="font-size:11px;margin:0"><input type="checkbox" id="cmp-ign-ws" ${st.ignoreWS ? 'checked' : ''}/> Ignore WS</label>
        <label class="check-row" style="font-size:11px;margin:0"><input type="checkbox" id="cmp-only-diffs" ${st.onlyDiffs ? 'checked' : ''}/> Diffs Only</label>
        <button type="button" class="small-btn" id="cmp-copy-patch" title="Copy Unified Diff Patch">📋 Copy Patch</button>
      </div>
    </div>
    <div class="cmp-stats-bar">
      <span class="lib-val-pill clean">+${diff.added} added</span>
      <span class="lib-val-pill err">-${diff.removed} removed</span>
      <span class="lib-val-pill warn">~${diff.changed} modified</span>
      <span class="lib-val-pill muted">${diff.pctIdentical}% identical · ${diffIndices.length} diff line(s)</span>
      ${st.mode === 'split' ? `<label class="check-row" style="margin:0 0 0 auto;font-size:11px"><input type="checkbox" id="cmp-sync-scroll" ${st.syncScroll ? 'checked' : ''}/> 🔗 Sync Scroll</label>` : ''}
    </div>
    <div class="cmp-stage">${bodyHTML}</div>
  `;

  const rerender = () => renderCompareSplitTab(container, tab, hooks);
  container.querySelectorAll('[data-cmode]').forEach((b) => b.addEventListener('click', () => { st.mode = b.dataset.cmode; rerender(); }));
  container.querySelector('#cmp-left-sel')?.addEventListener('change', (e) => { st.leftPath = e.target.value; rerender(); });
  container.querySelector('#cmp-right-sel')?.addEventListener('change', (e) => { st.rightPath = e.target.value; rerender(); });
  container.querySelector('#cmp-swap')?.addEventListener('click', () => {
    [st.leftPath, st.rightPath] = [st.rightPath, st.leftPath];
    [st.leftTitle, st.rightTitle] = [st.rightTitle, st.leftTitle];
    [st.leftText, st.rightText] = [st.rightText, st.leftText];
    rerender();
  });
  container.querySelector('#cmp-ign-ws')?.addEventListener('change', (e) => { st.ignoreWS = e.target.checked; rerender(); });
  container.querySelector('#cmp-only-diffs')?.addEventListener('change', (e) => { st.onlyDiffs = e.target.checked; rerender(); });
  container.querySelector('#cmp-sync-scroll')?.addEventListener('change', (e) => { st.syncScroll = e.target.checked; });
  container.querySelector('#cmp-copy-patch')?.addEventListener('click', () => {
    const patch = buildUnifiedPatchText(st.leftTitle, st.rightTitle, diff.rows);
    navigator.clipboard?.writeText(patch).catch(() => {});
    hooks.toast?.('Copied unified diff patch to clipboard');
  });

  const jumpDiff = (dir) => {
    if (!diffIndices.length) { hooks.toast?.('Files are identical — no differences to jump to'); return; }
    st.diffCursor = (st.diffCursor + dir + diffIndices.length) % diffIndices.length;
    const rowIdx = diffIndices[st.diffCursor];
    const rowEl = container.querySelector(`[data-row="${rowIdx}"]`);
    if (rowEl) {
      container.querySelectorAll('.cmp-row-active').forEach((x) => x.classList.remove('cmp-row-active'));
      rowEl.classList.add('cmp-row-active');
      rowEl.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
  };
  container.querySelector('#cmp-prev-diff')?.addEventListener('click', () => jumpDiff(-1));
  container.querySelector('#cmp-next-diff')?.addEventListener('click', () => jumpDiff(1));

  if (st.mode === 'split') {
    const edL = container.querySelector('#cmp-ed-left');
    const edR = container.querySelector('#cmp-ed-right');
    let syncing = false;
    edL?.addEventListener('input', () => {
      st.leftText = edL.value;
      if (leftLive) {
        leftLive.content = edL.value;
        leftLive.dirty = leftLive.content !== leftLive.savedContent;
        hooks.onTabMutated?.(leftLive);
      }
    });
    edR?.addEventListener('input', () => {
      st.rightText = edR.value;
      if (rightLive) {
        rightLive.content = edR.value;
        rightLive.dirty = rightLive.content !== rightLive.savedContent;
        hooks.onTabMutated?.(rightLive);
      }
    });
    edL?.addEventListener('scroll', () => {
      if (!st.syncScroll || syncing || !edR) return;
      syncing = true;
      edR.scrollTop = edL.scrollTop;
      edR.scrollLeft = edL.scrollLeft;
      syncing = false;
    });
    edR?.addEventListener('scroll', () => {
      if (!st.syncScroll || syncing || !edL) return;
      syncing = true;
      edL.scrollTop = edR.scrollTop;
      edL.scrollLeft = edR.scrollLeft;
      syncing = false;
    });
    container.querySelector('#cmp-save-left')?.addEventListener('click', () => leftLive && hooks.saveSpecificTab?.(leftLive));
    container.querySelector('#cmp-save-right')?.addEventListener('click', () => rightLive && hooks.saveSpecificTab?.(rightLive));
  }
}
