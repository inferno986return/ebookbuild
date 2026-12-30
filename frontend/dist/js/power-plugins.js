// Native IDE & E-Book Power Plugins Suite:
// - Auto Rename Tag (VS Code formulahendry)
// - Notepad++ Wrap Each Line / Line Utilities / Macro Recorder
// - Todo Tree (TODO / FIXME / NOTE / EDITORIAL across whole project)
// - EPUB Accessibility 1.1 Auditor & Alt-Text Gallery (Sigil Access-Aide)
// - TagMechanic (Balanced Tag Unwrap / Rename / Class / Delete)
// - Project-Wide XPath / Tag Query & XML Pretty-Print / Linearize
// - Standard Ebooks Typogrify Polish (Initials NBSP, SI Units NBSP, Smart Quotes, Dashes)
// - Project-Wide 5-Colour Proofing Queue

import { api } from './api.js';
import { escapeHTML } from './editor.js';
import { replaceTextareaRange } from './code-editor.js';

const VOID_HTML_TAGS = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr']);

// =============================================================================
// 1. AUTO RENAME TAG (Live Paired Opening <-> Closing Tag Renaming)
// =============================================================================
function findTagNameAtCursor(text, pos) {
  const lt = text.lastIndexOf('<', Math.max(0, pos - 1));
  if (lt < 0) return null;
  const gtBefore = text.lastIndexOf('>', Math.max(0, pos - 1));
  if (gtBefore > lt) return null;
  const gtAfter = text.indexOf('>', lt);
  if (gtAfter < 0) return null;
  const raw = text.slice(lt, gtAfter + 1);
  if (raw.startsWith('<!--') || raw.startsWith('<?') || raw.startsWith('<!')) return null;
  if (raw.endsWith('/>')) return null;
  const isClose = raw.startsWith('</');
  const nameStart = lt + (isClose ? 2 : 1);
  const m = raw.slice(isClose ? 2 : 1).match(/^([A-Za-z][A-Za-z0-9:_-]*)/);
  if (!m) return null;
  const nameEnd = nameStart + m[1].length;
  // Caret must sit inside or right at the end of the tag name
  if (pos < nameStart || pos > nameEnd) return null;
  return { isClose, name: m[1], nameStart, nameEnd, tagStart: lt, tagEnd: gtAfter + 1 };
}

function findMatchingTagPair(text, targetTagInfo, matchName) {
  const lowerMatch = matchName.toLowerCase();
  if (!lowerMatch || VOID_HTML_TAGS.has(lowerMatch)) return null;
  const re = /<(\/?)([A-Za-z][A-Za-z0-9:_-]*)(?:\s+[^<>]*?)?(\/?)>/g;

  if (!targetTagInfo.isClose) {
    // Search forward for matching </matchName>
    re.lastIndex = targetTagInfo.tagEnd;
    let depth = 0;
    let m;
    while ((m = re.exec(text)) !== null) {
      if (m[3] === '/') continue;
      const isClose = m[1] === '/';
      const nm = m[2].toLowerCase();
      if (nm !== lowerMatch) continue;
      if (!isClose) {
        depth++;
      } else {
        if (depth === 0) {
          return { nameStart: m.index + 2, nameEnd: m.index + 2 + m[2].length };
        }
        depth--;
      }
    }
    return null;
  }

  // Search backward for matching <matchName ...>
  const tokens = [];
  let m;
  while ((m = re.exec(text)) !== null) {
    if (m.index >= targetTagInfo.tagStart) break;
    if (m[3] === '/') continue;
    const nm = m[2].toLowerCase();
    if (nm !== lowerMatch) continue;
    tokens.push({ isClose: m[1] === '/', nameStart: m.index + (m[1] === '/' ? 2 : 1), nameEnd: m.index + (m[1] === '/' ? 2 : 1) + m[2].length });
  }
  let depth = 0;
  for (let i = tokens.length - 1; i >= 0; i--) {
    if (tokens[i].isClose) {
      depth++;
    } else {
      if (depth === 0) return { nameStart: tokens[i].nameStart, nameEnd: tokens[i].nameEnd };
      depth--;
    }
  }
  return null;
}

// Computes paired tag rename edit if the user just edited a tag name in XHTML/HTML/XML/SVG.
export function computeAutoRenameTagEdit(oldText, newText, cursorPos, ext) {
  const e = String(ext || '').toLowerCase();
  if (!['.xhtml', '.html', '.htm', '.xml', '.svg', '.opf', '.ncx'].includes(e)) return null;
  if (!oldText || !newText || oldText === newText) return null;
  // Only trigger on small single-tag-name edits (not bulk paste/replace)
  if (Math.abs(newText.length - oldText.length) > 16) return null;

  const newInfo = findTagNameAtCursor(newText, cursorPos);
  if (!newInfo) return null;
  const delta = newText.length - oldText.length;
  const oldCursor = Math.max(0, cursorPos - delta);
  const oldInfo = findTagNameAtCursor(oldText, oldCursor);
  if (!oldInfo || oldInfo.isClose !== newInfo.isClose) return null;
  if (oldInfo.name === newInfo.name) return null;
  // Guard: tag opening position must match
  if (oldInfo.tagStart !== newInfo.tagStart) return null;

  const partner = findMatchingTagPair(newText, newInfo, oldInfo.name);
  if (!partner) return null;
  const updated = newText.slice(0, partner.nameStart) + newInfo.name + newText.slice(partner.nameEnd);
  const shiftBeforeCursor = partner.nameStart < cursorPos ? (newInfo.name.length - (partner.nameEnd - partner.nameStart)) : 0;
  return {
    text: updated,
    nextCursor: cursorPos + shiftBeforeCursor,
    oldName: oldInfo.name,
    newName: newInfo.name,
  };
}

// =============================================================================
// 2. NOTEPAD++ LINE UTILITIES & MACRO RECORDER
// =============================================================================
export function removeBlankLinesInEditor(input) {
  if (!input) return 0;
  const val = input.value;
  const s = input.selectionStart ?? 0;
  const e = input.selectionEnd ?? s;
  const useWhole = e <= s;
  const target = useWhole ? val : val.slice(s, e);
  const lines = target.split('\n');
  const kept = lines.filter((l) => l.trim() !== '');
  const removed = lines.length - kept.length;
  if (removed === 0) return 0;
  const next = kept.join('\n');
  if (useWhole) replaceTextareaRange(input, 0, val.length, next, 0, 0);
  else replaceTextareaRange(input, s, e, next, s, s + next.length);
  return removed;
}

export function sortLinesNumericallyInEditor(input, descending = false) {
  if (!input) return false;
  const val = input.value;
  const s = input.selectionStart ?? 0;
  const e = input.selectionEnd ?? s;
  const useWhole = e <= s;
  const target = useWhole ? val : val.slice(s, e);
  const lines = target.split('\n');
  const numOf = (l) => {
    const m = l.match(/-?\d+(?:\.\d+)?/);
    return m ? parseFloat(m[0]) : Number.POSITIVE_INFINITY;
  };
  lines.sort((a, b) => {
    const na = numOf(a);
    const nb = numOf(b);
    if (na !== nb) return descending ? (nb - na) : (na - nb);
    return descending ? b.localeCompare(a) : a.localeCompare(b);
  });
  const next = lines.join('\n');
  if (next === target) return false;
  if (useWhole) replaceTextareaRange(input, 0, val.length, next, 0, 0);
  else replaceTextareaRange(input, s, e, next, s, s + next.length);
  return true;
}

export function openWrapLinesModal(input, hooks) {
  if (!input) return;
  document.getElementById('wrap-lines-backdrop')?.remove();
  const bd = document.createElement('div');
  bd.id = 'wrap-lines-backdrop';
  bd.className = 'ide-popup-backdrop';
  bd.innerHTML = `
    <div class="ide-popup-card" style="width:min(520px,92vw)">
      <div class="ide-popup-head">
        <span class="ide-popup-title">🧱 Wrap Each Line (Notepad++ / TextFX Style)</span>
        <button class="btn btn-sm" id="wl-close">Close</button>
      </div>
      <div style="padding:12px;display:flex;flex-direction:column;gap:10px">
        <div style="display:flex;flex-wrap:wrap;gap:6px">
          <button type="button" class="small-btn" data-wl-pre="<p>" data-wl-suf="</p>">&lt;p&gt;…&lt;/p&gt;</button>
          <button type="button" class="small-btn" data-wl-pre="&#9;&#9;&lt;p&gt;" data-wl-suf="&lt;/p&gt;">\t\t&lt;p&gt;…&lt;/p&gt;</button>
          <button type="button" class="small-btn" data-wl-pre="<li>" data-wl-suf="</li>">&lt;li&gt;…&lt;/li&gt;</button>
          <button type="button" class="small-btn" data-wl-pre='<p class="poem">' data-wl-suf="</p>">Poem Line</button>
          <button type="button" class="small-btn" data-wl-pre="> " data-wl-suf="">MD Quote</button>
          <button type="button" class="small-btn" data-wl-pre="- " data-wl-suf="">MD Bullet</button>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
          <label class="mini-card-sub">Prefix (supports <code>\\t</code>)
            <input type="text" id="wl-pre" value="\t\t<p>" style="width:100%;margin-top:4px;background:var(--bg-input);color:var(--fg-strong);border:1px solid var(--border-strong);border-radius:4px;padding:5px 8px;font-family:var(--editor-font-family);font-size:12px"/>
          </label>
          <label class="mini-card-sub">Suffix
            <input type="text" id="wl-suf" value="</p>" style="width:100%;margin-top:4px;background:var(--bg-input);color:var(--fg-strong);border:1px solid var(--border-strong);border-radius:4px;padding:5px 8px;font-family:var(--editor-font-family);font-size:12px"/>
          </label>
        </div>
        <label class="check-row"><input type="checkbox" id="wl-skip-empty" checked/> Skip empty / whitespace-only lines</label>
        <label class="check-row"><input type="checkbox" id="wl-trim" checked/> Trim leading/trailing spaces on each line before wrapping</label>
        <div style="display:flex;justify-content:flex-end;gap:8px">
          <button type="button" class="btn btn-primary" id="wl-apply">Wrap Selected Lines (or All)</button>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(bd);

  const preEl = bd.querySelector('#wl-pre');
  const sufEl = bd.querySelector('#wl-suf');
  preEl.value = '\\t\\t<p>';
  bd.querySelectorAll('[data-wl-pre]').forEach((b) => {
    b.addEventListener('click', () => {
      preEl.value = b.dataset.wlPre.replace(/\t/g, '\\t');
      sufEl.value = b.dataset.wlSuf || '';
    });
  });
  bd.querySelector('#wl-close').addEventListener('click', () => bd.remove());
  bd.addEventListener('click', (e) => { if (e.target === bd) bd.remove(); });
  bd.querySelector('#wl-apply').addEventListener('click', () => {
    const pre = preEl.value.replace(/\\t/g, '\t').replace(/\\n/g, '\n');
    const suf = sufEl.value.replace(/\\t/g, '\t').replace(/\\n/g, '\n');
    const skipEmpty = bd.querySelector('#wl-skip-empty').checked;
    const trimLines = bd.querySelector('#wl-trim').checked;
    const val = input.value;
    const s = input.selectionStart ?? 0;
    const e = input.selectionEnd ?? s;
    const useWhole = e <= s;
    const blockStart = useWhole ? 0 : val.lastIndexOf('\n', Math.max(0, s) - 1) + 1;
    let blockEnd = useWhole ? val.length : val.indexOf('\n', e);
    if (blockEnd < 0) blockEnd = val.length;
    const target = val.slice(blockStart, blockEnd);
    let wrappedCount = 0;
    const out = target.split('\n').map((ln) => {
      if (skipEmpty && !ln.trim()) return ln;
      wrappedCount++;
      return `${pre}${trimLines ? ln.trim() : ln}${suf}`;
    }).join('\n');
    replaceTextareaRange(input, blockStart, blockEnd, out, blockStart, blockStart + out.length);
    bd.remove();
    hooks?.toast?.(`Wrapped ${wrappedCount} line(s) (Ctrl+Z to undo)`);
  });
}

// Lightweight Notepad++-style Editor Macro Recorder (records per-line transforms & keystrokes)
export function createMacroRecorder(hooks) {
  let recording = false;
  let steps = [];
  try {
    const saved = JSON.parse(localStorage.getItem('eb_studio_last_macro') || '[]');
    if (Array.isArray(saved)) steps = saved;
  } catch (_) {}

  const persist = () => {
    try { localStorage.setItem('eb_studio_last_macro', JSON.stringify(steps.slice(0, 200))); } catch (_) {}
  };

  return {
    isRecording: () => recording,
    stepCount: () => steps.length,
    toggle() {
      recording = !recording;
      if (recording) {
        steps = [];
        hooks?.toast?.('🔴 Macro recording started — type or run line edits, then press Ctrl+Shift+M to stop');
      } else {
        persist();
        hooks?.toast?.(`⏹ Macro saved (${steps.length} step${steps.length === 1 ? '' : 's'}) — run Replay from Edit menu`);
      }
      hooks?.onStateChange?.(recording, steps.length);
      return recording;
    },
    recordStep(step) {
      if (!recording) return;
      steps.push(step);
    },
    replay(editor, times = 1) {
      if (!editor || !steps.length) {
        hooks?.toast?.('No recorded macro yet — press Ctrl+Shift+M to record one');
        return;
      }
      const runs = Math.max(1, Math.min(200, Number(times) || 1));
      for (let r = 0; r < runs; r++) {
        for (const st of steps) {
          const pos = editor.selectionStart || 0;
          const end = editor.selectionEnd || pos;
          if (st.type === 'insert') {
            replaceTextareaRange(editor, pos, end, st.text, pos + st.text.length, pos + st.text.length);
          } else if (st.type === 'backspace') {
            const delS = end > pos ? pos : Math.max(0, pos - 1);
            replaceTextareaRange(editor, delS, end, '', delS, delS);
          } else if (st.type === 'enter') {
            replaceTextareaRange(editor, pos, end, '\n', pos + 1, pos + 1);
          } else if (st.type === 'down-line') {
            const nextNl = editor.value.indexOf('\n', pos);
            const nextPos = nextNl >= 0 ? Math.min(editor.value.length, nextNl + 1) : editor.value.length;
            editor.setSelectionRange(nextPos, nextPos);
          } else if (st.type === 'action' && typeof hooks?.runAction === 'function') {
            hooks.runAction(st.name);
          }
        }
      }
      hooks?.toast?.(`▶ Replayed macro (${steps.length} steps × ${runs})`);
    },
  };
}

// =============================================================================
// 3. POWER PLUGINS HUB TAB (TODO Tree · Access-Aide · TagMechanic · XPath · Typogrify · Proofing Queue)
// =============================================================================
export function renderPowerPluginsTab(container, tab, hooks) {
  if (!tab.pluginState) {
    tab.pluginState = {
      sub: 'todos', // todos | a11y | tagmechanic | xpath | typogrify | proofqueue
      todos: null,
      todoFilter: 'ALL',
      a11y: null,
      altDrafts: {},
      tm: { scope: 'all', tagName: 'span', classFilter: '', action: 'unwrap', newTag: 'em', newClass: '', res: null },
      xpathQuery: `//img[not(@alt) or @alt='']`,
      xpathHits: null,
      typ: { scope: 'all', initialsNbsp: true, siUnitsNbsp: true, smartQuotes: true, dashesEllipsis: true, collapseSpaces: true, res: null },
      proofQueue: null,
      proofFilter: 'all',
      se: {
        title: 'The Picture of Dorian Gray',
        author: 'Oscar Wilde',
        subtitle: '',
        producer: 'Independent Producer',
        sourceUrl: 'https://www.gutenberg.org/ebooks/174',
        subject: 'Fiction',
        language: 'en-US',
        artDataUrl: '',
        lintRep: null,
        semRes: null,
        coverRes: null,
        buildRes: null,
      },
    };
  }
  const st = tab.pluginState;
  const rerender = () => renderPowerPluginsTab(container, tab, hooks);

  const renderTodos = () => {
    const items = st.todos;
    if (items === null) {
      api.scanProjectTodos().then((list) => { st.todos = list || []; rerender(); }).catch(() => { st.todos = []; rerender(); });
      return '<div class="empty-state">Scanning project for editorial TODO / FIXME / NOTE markers…</div>';
    }
    const tags = ['ALL', ...Array.from(new Set(items.map((x) => x.tag)))];
    const filtered = st.todoFilter === 'ALL' ? items : items.filter((x) => x.tag === st.todoFilter);
    return `
      <div class="font-controls">
        <strong style="font-size:12.5px">📋 Editorial TODO / FIXME / NOTE Tree</strong>
        <span class="lib-val-pill ${items.length ? 'warn' : 'clean'}">${items.length} item(s) across project</span>
        <div class="seg-group">
          ${tags.map((t) => `<button type="button" class="seg-btn ${st.todoFilter === t ? 'active' : ''}" data-todo-tag="${escapeHTML(t)}">${escapeHTML(t)}</button>`).join('')}
        </div>
        <button type="button" class="small-btn" id="pp-todo-refresh" style="margin-left:auto">↻ Rescan</button>
      </div>
      <div class="pp-list">
        ${filtered.map((it) => `
          <div class="pp-row" data-jump-file="${escapeHTML(it.file)}" data-jump-line="${it.line}">
            <span class="lib-val-pill ${it.tag === 'FIXME' || it.tag === 'XXX' ? 'err' : it.tag === 'TODO' ? 'warn' : 'muted'}">${escapeHTML(it.tag)}</span>
            <strong>${escapeHTML(it.text || it.snippet)}</strong>
            <span class="mini-card-sub" style="margin-left:auto;font-family:Consolas,monospace">${escapeHTML(it.file)}:${it.line}</span>
          </div>
        `).join('') || '<div class="mini-card-sub" style="padding:14px">✨ No editorial TODO / FIXME / NOTE markers found in this project.</div>'}
      </div>
    `;
  };

  const renderA11y = () => {
    const rep = st.a11y;
    if (rep === null) {
      api.auditEPUBAccessibility().then((r) => { st.a11y = r; rerender(); }).catch((e) => { st.a11y = { error: String(e) }; rerender(); });
      return '<div class="empty-state">Running EPUB Accessibility 1.1 Audit &amp; building Alt-Text Gallery…</div>';
    }
    if (rep.error) return `<div class="mini-card" style="padding:14px">${escapeHTML(rep.error)}</div>`;
    const scoreCls = rep.score >= 90 ? 'clean' : rep.score >= 70 ? 'warn' : 'err';
    return `
      <div class="font-controls">
        <strong style="font-size:12.5px">♿ EPUB Accessibility 1.1 Auditor (Access-Aide)</strong>
        <span class="lib-val-pill ${scoreCls}">Score: ${rep.score}/100</span>
        <span class="mini-card-sub">${rep.filesScanned} chapters · ${rep.totalImages} images · ${rep.missingAltCount} missing alt · ${rep.headingSkips} heading skips · ${rep.missingLangFiles} missing xml:lang</span>
        <button type="button" class="small-btn" id="pp-a11y-refresh" style="margin-left:auto">↻ Re-Audit</button>
      </div>
      ${rep.issues?.length ? `
        <div class="reader-toc-head">Accessibility Issues (${rep.issues.length})</div>
        <div class="pp-list" style="max-height:220px;overflow-y:auto;margin-bottom:14px">
          ${rep.issues.map((iss) => `
            <div class="pp-row" data-jump-file="${escapeHTML(iss.file)}" data-jump-line="${iss.line}">
              <span class="lib-val-pill ${iss.severity === 'error' ? 'err' : 'warn'}">${escapeHTML(iss.rule)}</span>
              <span>${escapeHTML(iss.message)}</span>
              <span class="mini-card-sub" style="margin-left:auto;font-family:Consolas,monospace">${escapeHTML(iss.file)}:${iss.line}</span>
            </div>
          `).join('')}
        </div>
      ` : '<div class="mini-card" style="padding:10px;margin-bottom:12px">✨ Zero accessibility errors detected across all chapters!</div>'}

      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px">
        <div class="reader-toc-head" style="margin:0">🖼️ Interactive Image Alt-Text Gallery (${rep.images?.length || 0} images)</div>
        ${rep.images?.length ? '<button type="button" class="btn btn-primary btn-sm" id="pp-a11y-save-alts">💾 Save All Alt Texts</button>' : ''}
      </div>
      <div class="pp-alt-grid">
        ${(rep.images || []).map((im) => {
          const key = `${im.file}::${im.index}`;
          const curVal = Object.prototype.hasOwnProperty.call(st.altDrafts, key) ? st.altDrafts[key] : (im.alt || '');
          const assetSrc = `/studio-asset/${encodeURIComponent(im.resolvedPath)}`;
          return `
            <div class="pp-alt-card ${im.missingAlt ? 'is-missing' : ''}">
              <div class="pp-alt-thumb-wrap">
                <img src="${assetSrc}" alt="${escapeHTML(curVal)}" onerror="this.style.opacity='0.25'" />
              </div>
              <div class="pp-alt-body">
                <div style="display:flex;align-items:center;gap:6px;justify-content:space-between">
                  <code style="font-size:11px">${escapeHTML(im.src)}</code>
                  <button type="button" class="small-btn" data-jump-file="${escapeHTML(im.file)}" data-jump-line="${im.line}" style="font-size:10px">${escapeHTML(im.file)}:${im.line}</button>
                </div>
                <input type="text" class="pp-alt-input" data-alt-key="${escapeHTML(key)}" value="${escapeHTML(curVal)}" placeholder="Describe this image for screen readers (or leave empty if decorative)…" />
                <div style="display:flex;gap:6px;align-items:center">
                  <button type="button" class="small-btn" data-alt-decor="${escapeHTML(key)}" style="font-size:10px">Mark Decorative (alt="")</button>
                  <span class="lib-val-pill ${im.missingAlt ? 'err' : im.emptyAlt ? 'muted' : 'clean'}" style="font-size:10px">${im.missingAlt ? 'Missing alt' : im.emptyAlt ? 'Decorative' : 'Has alt ✓'}</span>
                </div>
              </div>
            </div>
          `;
        }).join('') || '<div class="mini-card-sub">No &lt;img&gt; tags found in this project.</div>'}
      </div>
    `;
  };

  const renderTagMechanic = () => {
    const tm = st.tm;
    return `
      <div class="mini-card" style="padding:12px;margin-bottom:12px">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px">
          <strong>🔧 TagMechanic — Balanced Bulk Tag Unwrap, Rename &amp; Cleanup</strong>
          <span class="mini-card-sub">Uses depth-balanced XML matching (safe with nested tags!)</span>
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:8px;margin-bottom:10px">
          <label class="mini-card-sub">Scope
            <select id="tm-scope" class="reader-select" style="width:100%;margin-top:3px">
              <option value="all" ${tm.scope === 'all' ? 'selected' : ''}>All XHTML Chapters</option>
              <option value="active" ${tm.scope === 'active' ? 'selected' : ''}>Active File Only</option>
            </select>
          </label>
          <label class="mini-card-sub">Target Tag (e.g. span, div, i, b, font)
            <input type="text" id="tm-tag" value="${escapeHTML(tm.tagName)}" style="width:100%;margin-top:3px;background:var(--bg-input);color:var(--fg-strong);border:1px solid var(--border-strong);border-radius:4px;padding:4px 8px;font-size:12px"/>
          </label>
          <label class="mini-card-sub">Optional Class Filter (e.g. calibre4)
            <input type="text" id="tm-cls" value="${escapeHTML(tm.classFilter)}" placeholder="(any class)" style="width:100%;margin-top:3px;background:var(--bg-input);color:var(--fg-strong);border:1px solid var(--border-strong);border-radius:4px;padding:4px 8px;font-size:12px"/>
          </label>
          <label class="mini-card-sub">Action
            <select id="tm-act" class="reader-select" style="width:100%;margin-top:3px">
              <option value="unwrap" ${tm.action === 'unwrap' ? 'selected' : ''}>Unwrap (Strip Tag, Keep Text)</option>
              <option value="rename" ${tm.action === 'rename' ? 'selected' : ''}>Rename Tag → New Tag</option>
              <option value="set-class" ${tm.action === 'set-class' ? 'selected' : ''}>Set / Replace Class</option>
              <option value="strip-class" ${tm.action === 'strip-class' ? 'selected' : ''}>Strip class="…" Attribute</option>
              <option value="delete" ${tm.action === 'delete' ? 'selected' : ''}>Delete Element + Contents</option>
            </select>
          </label>
          ${tm.action === 'rename' ? `<label class="mini-card-sub">New Tag Name<input type="text" id="tm-newtag" value="${escapeHTML(tm.newTag)}" style="width:100%;margin-top:3px;background:var(--bg-input);color:var(--fg-strong);border:1px solid var(--border-strong);border-radius:4px;padding:4px 8px;font-size:12px"/></label>` : ''}
          ${tm.action === 'set-class' ? `<label class="mini-card-sub">New Class Name<input type="text" id="tm-newcls" value="${escapeHTML(tm.newClass)}" style="width:100%;margin-top:3px;background:var(--bg-input);color:var(--fg-strong);border:1px solid var(--border-strong);border-radius:4px;padding:4px 8px;font-size:12px"/></label>` : ''}
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button type="button" class="btn btn-sm" id="tm-dry">👁 Dry-Run Preview</button>
          <button type="button" class="btn btn-primary btn-sm" id="tm-apply">⚡ Apply Transform</button>
        </div>
      </div>
      ${tm.res ? `
        <div class="font-controls">
          <span class="lib-val-pill ${tm.res.totalMatches ? 'clean' : 'muted'}">${tm.res.dryRun ? 'Dry-Run' : 'Applied'}: ${tm.res.totalMatches} match(es) across ${tm.res.filesChanged} file(s)</span>
        </div>
        <div class="pp-list">
          ${(tm.res.hits || []).map((h) => `
            <div class="pp-row" style="flex-direction:column;align-items:stretch;gap:4px" data-jump-file="${escapeHTML(h.file)}" data-jump-line="1">
              <div style="display:flex;justify-content:space-between"><strong>${escapeHTML(h.file)}</strong><span class="lib-val-pill clean">${h.matches} match(es)</span></div>
              <div class="mini-card-sub"><code>Before:</code> ${escapeHTML(h.before)}</div>
              <div class="mini-card-sub"><code>After: </code> ${escapeHTML(h.after)}</div>
            </div>
          `).join('') || '<div class="mini-card-sub" style="padding:10px">No matching tags found.</div>'}
        </div>
      ` : ''}
    `;
  };

  const renderXPath = () => `
    <div class="mini-card" style="padding:12px;margin-bottom:12px">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px">
        <strong>🔍 Project-Wide XPath / Tag Query &amp; XML Tools</strong>
        <div style="display:flex;gap:6px">
          <button type="button" class="small-btn" id="pp-xml-pretty">✨ Pretty-Print Active File</button>
          <button type="button" class="small-btn" id="pp-xml-linear">━ Linearize Active File</button>
        </div>
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px">
        ${[
          ['Missing Alt', `//img[not(@alt) or @alt='']`],
          ['Foreign xml:lang', `//span[@xml:lang]`],
          ['All Links', `//a[@href]`],
          ['All Headings', `//h1|//h2|//h3`],
          ['Inline Styles', `//*[@style]`],
          ['Tables', `//table`],
        ].map(([lbl, q]) => `<button type="button" class="small-btn" data-xp-preset="${escapeHTML(q)}">${escapeHTML(lbl)}</button>`).join('')}
      </div>
      <div style="display:flex;gap:8px">
        <input type="text" id="pp-xp-input" value="${escapeHTML(st.xpathQuery)}" placeholder="//img[not(@alt)] or //span[@xml:lang] or //p[@class='quote']" style="flex:1;background:var(--bg-input);color:var(--fg-strong);border:1px solid var(--border-strong);border-radius:4px;padding:6px 10px;font-family:var(--editor-font-family);font-size:12px"/>
        <button type="button" class="btn btn-primary btn-sm" id="pp-xp-run">Run XPath</button>
      </div>
    </div>
    ${st.xpathHits ? `
      <div class="font-controls"><span class="lib-val-pill clean">${st.xpathHits.length} node(s) matched</span></div>
      <div class="pp-list">
        ${st.xpathHits.map((h) => `
          <div class="pp-row" data-jump-file="${escapeHTML(h.file)}" data-jump-line="${h.line}">
            <span class="lib-val-pill muted">&lt;${escapeHTML(h.tag)}&gt;</span>
            <code style="font-size:11.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escapeHTML(h.snippet)}</code>
            <span class="mini-card-sub" style="margin-left:auto;font-family:Consolas,monospace;flex-shrink:0">${escapeHTML(h.file)}:${h.line}</span>
          </div>
        `).join('') || '<div class="mini-card-sub" style="padding:10px">No matching nodes found.</div>'}
      </div>
    ` : ''}
  `;

  const renderTypogrify = () => {
    const ty = st.typ;
    return `
      <div class="mini-card" style="padding:12px;margin-bottom:12px">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px">
          <strong>✨ Standard Ebooks Typogrify Polish (Prose-Only Safe Pass)</strong>
          <span class="mini-card-sub">Never modifies XML tags, attributes, &lt;head&gt;, &lt;style&gt;, or &lt;code&gt;</span>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:14px;margin-bottom:10px">
          <label class="mini-card-sub">Scope
            <select id="ty-scope" class="reader-select" style="margin-left:6px">
              <option value="all" ${ty.scope === 'all' ? 'selected' : ''}>All XHTML Chapters</option>
              <option value="active" ${ty.scope === 'active' ? 'selected' : ''}>Active File Only</option>
            </select>
          </label>
          <label class="check-row"><input type="checkbox" id="ty-init" ${ty.initialsNbsp ? 'checked' : ''}/> Initials NBSP (<code>J.&#160;R.&#160;R.</code>)</label>
          <label class="check-row"><input type="checkbox" id="ty-si" ${ty.siUnitsNbsp ? 'checked' : ''}/> SI Units NBSP (<code>12&#160;km</code>, <code>50&#160;mg</code>)</label>
          <label class="check-row"><input type="checkbox" id="ty-quotes" ${ty.smartQuotes ? 'checked' : ''}/> Smarten Straight Quotes &amp; Apostrophes</label>
          <label class="check-row"><input type="checkbox" id="ty-dash" ${ty.dashesEllipsis ? 'checked' : ''}/> Convert <code>--</code> → <code>—</code> &amp; <code>...</code> → <code>…</code></label>
          <label class="check-row"><input type="checkbox" id="ty-sp" ${ty.collapseSpaces ? 'checked' : ''}/> Collapse Double Spaces</label>
        </div>
        <div style="display:flex;gap:8px">
          <button type="button" class="btn btn-sm" id="ty-dry">👁 Dry-Run Preview</button>
          <button type="button" class="btn btn-primary btn-sm" id="ty-apply">✨ Apply Typogrify Polish</button>
        </div>
      </div>
      ${ty.res ? `
        <div class="font-controls">
          <span class="lib-val-pill ${ty.res.totalChanges ? 'clean' : 'muted'}">${ty.res.dryRun ? 'Dry-Run' : 'Applied'}: ${ty.res.totalChanges} typographic fix(es) across ${ty.res.filesChanged} file(s)</span>
        </div>
        <div class="pp-list">
          ${(ty.res.hits || []).map((h) => `
            <div class="pp-row" style="flex-direction:column;align-items:stretch;gap:4px" data-jump-file="${escapeHTML(h.file)}" data-jump-line="1">
              <div style="display:flex;justify-content:space-between"><strong>${escapeHTML(h.file)}</strong><span class="lib-val-pill clean">${h.changes} fix(es)</span></div>
              <div class="mini-card-sub"><code>Before:</code> ${escapeHTML(h.before)}</div>
              <div class="mini-card-sub"><code>After: </code> ${escapeHTML(h.after)}</div>
            </div>
          `).join('') || '<div class="mini-card-sub" style="padding:10px">✨ Typography already spotless!</div>'}
        </div>
      ` : ''}
    `;
  };

  const renderProofQueue = () => {
    const pq = st.proofQueue;
    if (pq === null) {
      api.scanProjectProofingQueue(hooks?.getProofingLang?.() || 'auto')
        .then((r) => { st.proofQueue = r; rerender(); })
        .catch((e) => { st.proofQueue = { error: String(e) }; rerender(); });
      return '<div class="empty-state">Running 5-colour Spelling, Grammar &amp; Style Proofing across all book chapters…</div>';
    }
    if (pq.error) return `<div class="mini-card" style="padding:14px">${escapeHTML(pq.error)}</div>`;
    const items = pq.items || [];
    const filtered = st.proofFilter === 'all' ? items : items.filter((it) => it.category === st.proofFilter);
    return `
      <div class="font-controls">
        <strong style="font-size:12.5px">✓ Project-Wide Proofing Queue</strong>
        <span class="lib-val-pill ${items.length ? 'warn' : 'clean'}">${items.length} issue(s) across ${pq.filesScanned} chapters</span>
        <div class="seg-group">
          ${[['all', 'All'], ['spelling', '🔴 Spelling'], ['grammar', '🟢 Grammar'], ['style', '🔵 Style'], ['smart', '🟣 Smart'], ['scripture', '🟡 Scripture']].map(([k, lbl]) => `
            <button type="button" class="seg-btn ${st.proofFilter === k ? 'active' : ''}" data-pq-cat="${k}">${lbl}</button>
          `).join('')}
        </div>
        <button type="button" class="small-btn" id="pp-pq-refresh" style="margin-left:auto">↻ Rescan Book</button>
      </div>
      <div class="pp-list">
        ${filtered.map((it) => `
          <div class="pp-row" data-jump-file="${escapeHTML(it.file)}" data-jump-line="${it.line}" data-jump-col="${it.column}">
            <span class="lib-val-pill ${it.category === 'spelling' ? 'err' : it.category === 'grammar' ? 'clean' : 'warn'}">${escapeHTML(it.code)}</span>
            <code>${escapeHTML(it.text)}</code>
            <span class="mini-card-sub" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escapeHTML(it.message)}</span>
            <span class="mini-card-sub" style="margin-left:auto;font-family:Consolas,monospace;flex-shrink:0">${escapeHTML(it.file)}:${it.line}</span>
          </div>
        `).join('') || '<div class="mini-card-sub" style="padding:14px">✨ Clean! No proofing issues match this filter.</div>'}
      </div>
    `;
  };

  const renderStandardEbooks = () => {
    const se = st.se || (st.se = { title: 'The Picture of Dorian Gray', author: 'Oscar Wilde', subtitle: '', producer: 'Independent Producer', sourceUrl: 'https://www.gutenberg.org/ebooks/174', subject: 'Fiction', language: 'en-US', artDataUrl: '', lintRep: null, semRes: null, coverRes: null, buildRes: null });
    return `
      <div class="mini-card" style="padding:12px;margin-bottom:12px">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px">
          <strong>📚 Standard Ebooks Native Workflow (<code>se create-draft</code> · <code>se lint</code> · <code>se semanticate</code> · <code>se build</code>)</strong>
          <span class="lib-val-pill clean">CC0 Public Domain Craft</span>
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(175px,1fr));gap:8px;margin-bottom:10px">
          <label class="mini-card-sub">Book Title<input type="text" id="se-title" value="${escapeHTML(se.title)}" style="width:100%;margin-top:3px;background:var(--bg-input);color:var(--fg-strong);border:1px solid var(--border-strong);border-radius:4px;padding:4px 8px;font-size:12px"/></label>
          <label class="mini-card-sub">Author<input type="text" id="se-author" value="${escapeHTML(se.author)}" style="width:100%;margin-top:3px;background:var(--bg-input);color:var(--fg-strong);border:1px solid var(--border-strong);border-radius:4px;padding:4px 8px;font-size:12px"/></label>
          <label class="mini-card-sub">Subtitle (Optional)<input type="text" id="se-sub" value="${escapeHTML(se.subtitle || '')}" style="width:100%;margin-top:3px;background:var(--bg-input);color:var(--fg-strong);border:1px solid var(--border-strong);border-radius:4px;padding:4px 8px;font-size:12px"/></label>
          <label class="mini-card-sub">Producer Name<input type="text" id="se-prod" value="${escapeHTML(se.producer)}" style="width:100%;margin-top:3px;background:var(--bg-input);color:var(--fg-strong);border:1px solid var(--border-strong);border-radius:4px;padding:4px 8px;font-size:12px"/></label>
          <label class="mini-card-sub">Source Transcription URL<input type="text" id="se-src" value="${escapeHTML(se.sourceUrl)}" style="width:100%;margin-top:3px;background:var(--bg-input);color:var(--fg-strong);border:1px solid var(--border-strong);border-radius:4px;padding:4px 8px;font-size:12px"/></label>
          <label class="mini-card-sub">Subject / Language
            <div style="display:flex;gap:4px;margin-top:3px">
              <input type="text" id="se-subj" value="${escapeHTML(se.subject)}" style="flex:1;background:var(--bg-input);color:var(--fg-strong);border:1px solid var(--border-strong);border-radius:4px;padding:4px 8px;font-size:12px"/>
              <input type="text" id="se-lang" value="${escapeHTML(se.language)}" style="width:68px;background:var(--bg-input);color:var(--fg-strong);border:1px solid var(--border-strong);border-radius:4px;padding:4px 6px;font-size:12px"/>
            </div>
          </label>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
          <button type="button" class="btn btn-primary btn-sm" id="se-btn-draft">📁 Scaffold SE Repo (se create-draft)</button>
          <button type="button" class="btn btn-sm" id="se-btn-lint">✓ Run se lint</button>
          <button type="button" class="btn btn-sm" id="se-btn-sem-dry">👁 se semanticate (Dry-Run)</button>
          <button type="button" class="btn btn-sm" id="se-btn-sem-apply">🏷 Apply se semanticate</button>
          <button type="button" class="btn btn-sm" id="se-btn-cover">🎨 Preview &amp; Save Cover/Title SVG</button>
          <button type="button" class="btn btn-sm" id="se-btn-build">📦 Multi-Format se build (EPUB + Kepub)</button>
        </div>
      </div>

      ${se.buildRes ? `
        <div class="mini-card" style="padding:10px;margin-bottom:10px">
          <strong>📦 Multi-Format Build Complete (${se.buildRes.filesPacked} files packed into <code>${escapeHTML(se.buildRes.outputDir)}/</code>)</strong>
          <div class="mini-card-sub" style="margin-top:4px">• Compatible EPUB: <code>${escapeHTML(se.buildRes.compatibleEpub)}</code><br/>• Advanced EPUB 3: <code>${escapeHTML(se.buildRes.advancedEpub)}</code><br/>• Kobo Kepub (with <code>koboSpan</code>): <code>${escapeHTML(se.buildRes.koboKepub)}</code></div>
        </div>
      ` : ''}

      ${se.coverRes ? `
        <div class="mini-card" style="padding:10px;margin-bottom:10px;display:flex;gap:14px;align-items:flex-start;flex-wrap:wrap">
          <div style="width:170px;flex-shrink:0;border:1px solid var(--border);border-radius:4px;overflow:hidden;background:#111">
            <img src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(se.coverRes.coverSvg)}" alt="SE Cover Preview" style="width:100%;display:block"/>
          </div>
          <div style="flex:1;min-width:240px">
            <strong>🎨 1400×2100 Standard Ebooks Cover &amp; Titlepage SVG</strong>
            ${se.coverRes.savedCover ? `<div class="mini-card-sub" style="margin-top:4px">Saved to <code>${escapeHTML(se.coverRes.savedCover)}</code> &amp; <code>${escapeHTML(se.coverRes.savedTitle)}</code></div>` : ''}
            <div style="margin-top:8px;padding:8px;background:#fff;border-radius:4px;border:1px solid var(--border)">
              <img src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(se.coverRes.titlepageSvg)}" alt="Titlepage SVG" style="max-width:100%;max-height:110px;display:block;margin:0 auto"/>
            </div>
          </div>
        </div>
      ` : ''}

      ${se.semRes ? `
        <div class="font-controls"><span class="lib-val-pill clean">se semanticate (${se.semRes.dryRun ? 'Dry-Run' : 'Applied'}): ${se.semRes.totalChanges} tag(s) across ${se.semRes.filesChanged} file(s)</span></div>
        <div class="pp-list" style="margin-bottom:10px">
          ${(se.semRes.hits || []).map((h) => `
            <div class="pp-row" style="flex-direction:column;align-items:stretch;gap:3px" data-jump-file="${escapeHTML(h.file)}" data-jump-line="1">
              <div style="display:flex;justify-content:space-between"><strong>${escapeHTML(h.file)}</strong><span class="lib-val-pill clean">${h.changes} change(s)</span></div>
              <div class="mini-card-sub"><code>Before:</code> ${escapeHTML(h.before)}</div>
              <div class="mini-card-sub"><code>After: </code> ${escapeHTML(h.after)}</div>
            </div>
          `).join('') || '<div class="mini-card-sub" style="padding:8px">No bare Roman numerals, initialisms, or &lt;b&gt; tags found.</div>'}
        </div>
      ` : ''}

      ${se.lintRep ? `
        <div class="font-controls">
          <span class="lib-val-pill ${se.lintRep.errors ? 'err' : se.lintRep.warnings ? 'warn' : 'clean'}">se lint: ${se.lintRep.errors} error(s) · ${se.lintRep.warnings} warning(s) across ${se.lintRep.filesScanned} file(s)</span>
        </div>
        <div class="pp-list">
          ${(se.lintRep.issues || []).map((iss) => `
            <div class="pp-row" data-jump-file="${escapeHTML(iss.file)}" data-jump-line="${iss.line}">
              <span class="lib-val-pill ${iss.severity === 'error' ? 'err' : 'warn'}">${escapeHTML(iss.code)}</span>
              <span>${escapeHTML(iss.message)}</span>
              <span class="mini-card-sub" style="margin-left:auto;font-family:Consolas,monospace;flex-shrink:0">${escapeHTML(iss.file)}:${iss.line}</span>
            </div>
          `).join('') || '<div class="mini-card-sub" style="padding:10px">✨ Spotless! Zero Standard Ebooks Manual of Style lint issues found.</div>'}
        </div>
      ` : ''}
    `;
  };

  container.className = 'special-tab-view reader-shell';
  container.innerHTML = `
    <div class="reader-toolbar">
      <div class="reader-tb-group">
        <span class="reader-book-title">⚡ Native Power Plugins Hub</span>
        <span class="reader-book-sub">Todo Tree · Access-Aide · TagMechanic · XPath · Typogrify · Proofing Queue · Standard Ebooks</span>
      </div>
      <div class="reader-tb-group">
        <div class="seg-group">
          <button class="seg-btn ${st.sub === 'todos' ? 'active' : ''}" data-ppsub="todos">📋 TODO Tree</button>
          <button class="seg-btn ${st.sub === 'a11y' ? 'active' : ''}" data-ppsub="a11y">♿ Access-Aide</button>
          <button class="seg-btn ${st.sub === 'tagmechanic' ? 'active' : ''}" data-ppsub="tagmechanic">🔧 TagMechanic</button>
          <button class="seg-btn ${st.sub === 'xpath' ? 'active' : ''}" data-ppsub="xpath">🔍 XPath &amp; XML</button>
          <button class="seg-btn ${st.sub === 'typogrify' ? 'active' : ''}" data-ppsub="typogrify">✨ Typogrify</button>
          <button class="seg-btn ${st.sub === 'proofqueue' ? 'active' : ''}" data-ppsub="proofqueue">✓ Book Proofing</button>
          <button class="seg-btn ${st.sub === 'se' ? 'active' : ''}" data-ppsub="se">📚 Standard Ebooks</button>
        </div>
      </div>
    </div>
    <div style="flex:1;min-height:0;overflow:auto;padding:14px 18px">
      ${st.sub === 'todos' ? renderTodos()
        : st.sub === 'a11y' ? renderA11y()
        : st.sub === 'tagmechanic' ? renderTagMechanic()
        : st.sub === 'xpath' ? renderXPath()
        : st.sub === 'typogrify' ? renderTypogrify()
        : st.sub === 'se' ? renderStandardEbooks()
        : renderProofQueue()}
    </div>
  `;

  container.querySelectorAll('[data-ppsub]').forEach((b) => {
    b.addEventListener('click', () => { st.sub = b.dataset.ppsub; rerender(); });
  });
  container.querySelectorAll('[data-jump-file]').forEach((el) => {
    el.addEventListener('click', () => {
      hooks?.openFile?.(el.dataset.jumpFile, Number(el.dataset.jumpLine) || 1, Number(el.dataset.jumpCol) || 1);
    });
  });

  if (st.sub === 'todos') {
    container.querySelectorAll('[data-todo-tag]').forEach((b) => {
      b.addEventListener('click', () => { st.todoFilter = b.dataset.todoTag; rerender(); });
    });
    container.querySelector('#pp-todo-refresh')?.addEventListener('click', () => { st.todos = null; rerender(); });
  } else if (st.sub === 'a11y') {
    container.querySelector('#pp-a11y-refresh')?.addEventListener('click', () => { st.a11y = null; st.altDrafts = {}; rerender(); });
    container.querySelectorAll('.pp-alt-input').forEach((inp) => {
      inp.addEventListener('input', () => { st.altDrafts[inp.dataset.altKey] = inp.value; });
    });
    container.querySelectorAll('[data-alt-decor]').forEach((b) => {
      b.addEventListener('click', () => {
        const key = b.dataset.altDecor;
        st.altDrafts[key] = '';
        const inp = container.querySelector(`.pp-alt-input[data-alt-key="${CSS.escape(key)}"]`);
        if (inp) inp.value = '';
      });
    });
    container.querySelector('#pp-a11y-save-alts')?.addEventListener('click', async () => {
      const updates = Object.entries(st.altDrafts).map(([k, alt]) => {
        const idxSep = k.lastIndexOf('::');
        return { file: k.slice(0, idxSep), index: Number(k.slice(idxSep + 2)), alt };
      });
      if (!updates.length) { hooks?.toast?.('No alt text changes to save'); return; }
      try {
        const n = await api.saveImageAltTexts(updates);
        st.a11y = null;
        st.altDrafts = {};
        hooks?.refreshProject?.();
        hooks?.toast?.(`Saved ${n} image alt attribute(s) across project`);
        rerender();
      } catch (err) {
        hooks?.toast?.(`Save alt texts failed: ${err}`);
      }
    });
  } else if (st.sub === 'tagmechanic') {
    const syncTM = () => {
      st.tm.scope = container.querySelector('#tm-scope')?.value || 'all';
      st.tm.tagName = container.querySelector('#tm-tag')?.value || 'span';
      st.tm.classFilter = container.querySelector('#tm-cls')?.value || '';
      st.tm.action = container.querySelector('#tm-act')?.value || 'unwrap';
      if (container.querySelector('#tm-newtag')) st.tm.newTag = container.querySelector('#tm-newtag').value;
      if (container.querySelector('#tm-newcls')) st.tm.newClass = container.querySelector('#tm-newcls').value;
    };
    container.querySelector('#tm-act')?.addEventListener('change', () => { syncTM(); rerender(); });
    const runTM = async (dryRun) => {
      syncTM();
      try {
        st.tm.res = await api.runTagMechanic({
          ...st.tm,
          activeFile: hooks?.getActiveCodePath?.() || '',
          dryRun,
        });
        if (!dryRun && st.tm.res.totalMatches > 0) {
          hooks?.refreshProject?.();
          hooks?.toast?.(`TagMechanic applied ${st.tm.res.totalMatches} transform(s) across ${st.tm.res.filesChanged} file(s)`);
        }
        rerender();
      } catch (err) {
        hooks?.toast?.(`TagMechanic error: ${err}`);
      }
    };
    container.querySelector('#tm-dry')?.addEventListener('click', () => runTM(true));
    container.querySelector('#tm-apply')?.addEventListener('click', () => runTM(false));
  } else if (st.sub === 'xpath') {
    const runXP = async () => {
      st.xpathQuery = container.querySelector('#pp-xp-input')?.value || '';
      try {
        st.xpathHits = await api.runProjectXPathQuery(st.xpathQuery);
        rerender();
      } catch (err) {
        hooks?.toast?.(`XPath error: ${err}`);
      }
    };
    container.querySelectorAll('[data-xp-preset]').forEach((b) => {
      b.addEventListener('click', () => { st.xpathQuery = b.dataset.xpPreset; runXP(); });
    });
    container.querySelector('#pp-xp-run')?.addEventListener('click', runXP);
    container.querySelector('#pp-xp-input')?.addEventListener('keydown', (e) => { if (e.key === 'Enter') runXP(); });
    container.querySelector('#pp-xml-pretty')?.addEventListener('click', () => hooks?.formatActiveXML?.(false));
    container.querySelector('#pp-xml-linear')?.addEventListener('click', () => hooks?.formatActiveXML?.(true));
  } else if (st.sub === 'typogrify') {
    const runTyp = async (dryRun) => {
      st.typ.scope = container.querySelector('#ty-scope')?.value || 'all';
      st.typ.initialsNbsp = Boolean(container.querySelector('#ty-init')?.checked);
      st.typ.siUnitsNbsp = Boolean(container.querySelector('#ty-si')?.checked);
      st.typ.smartQuotes = Boolean(container.querySelector('#ty-quotes')?.checked);
      st.typ.dashesEllipsis = Boolean(container.querySelector('#ty-dash')?.checked);
      st.typ.collapseSpaces = Boolean(container.querySelector('#ty-sp')?.checked);
      try {
        st.typ.res = await api.runTypogrifyPolish({
          ...st.typ,
          activeFile: hooks?.getActiveCodePath?.() || '',
          dryRun,
        });
        if (!dryRun && st.typ.res.totalChanges > 0) {
          hooks?.refreshProject?.();
          hooks?.toast?.(`Typogrify applied ${st.typ.res.totalChanges} polish fix(es) across ${st.typ.res.filesChanged} file(s)`);
        }
        rerender();
      } catch (err) {
        hooks?.toast?.(`Typogrify failed: ${err}`);
      }
    };
    container.querySelector('#ty-dry')?.addEventListener('click', () => runTyp(true));
    container.querySelector('#ty-apply')?.addEventListener('click', () => runTyp(false));
  } else if (st.sub === 'proofqueue') {
    container.querySelectorAll('[data-pq-cat]').forEach((b) => {
      b.addEventListener('click', () => { st.proofFilter = b.dataset.pqCat; rerender(); });
    });
    container.querySelector('#pp-pq-refresh')?.addEventListener('click', () => { st.proofQueue = null; rerender(); });
  } else if (st.sub === 'se') {
    const syncSE = () => {
      st.se.title = container.querySelector('#se-title')?.value || '';
      st.se.author = container.querySelector('#se-author')?.value || '';
      st.se.subtitle = container.querySelector('#se-sub')?.value || '';
      st.se.producer = container.querySelector('#se-prod')?.value || '';
      st.se.sourceUrl = container.querySelector('#se-src')?.value || '';
      st.se.subject = container.querySelector('#se-subj')?.value || '';
      st.se.language = container.querySelector('#se-lang')?.value || 'en-US';
    };
    container.querySelector('#se-btn-draft')?.addEventListener('click', async () => {
      syncSE();
      try {
        const ch = await api.scaffoldStandardEbooksProject(st.se);
        hooks?.refreshProject?.();
        hooks?.toast?.(`Scaffolded Standard Ebooks repository → ${ch}`);
        if (ch) hooks?.openFile?.(ch, 1, 1);
      } catch (err) { hooks?.toast?.(`SE scaffold failed: ${err}`); }
    });
    container.querySelector('#se-btn-lint')?.addEventListener('click', async () => {
      syncSE();
      try { st.se.lintRep = await api.runStandardEbooksLint(); rerender(); } catch (err) { hooks?.toast?.(`se lint failed: ${err}`); }
    });
    container.querySelector('#se-btn-sem-dry')?.addEventListener('click', async () => {
      syncSE();
      try { st.se.semRes = await api.runStandardEbooksSemanticate(true); rerender(); } catch (err) { hooks?.toast?.(`se semanticate failed: ${err}`); }
    });
    container.querySelector('#se-btn-sem-apply')?.addEventListener('click', async () => {
      syncSE();
      try {
        st.se.semRes = await api.runStandardEbooksSemanticate(false);
        hooks?.refreshProject?.();
        hooks?.toast?.(`se semanticate applied ${st.se.semRes.totalChanges} tag(s)`);
        rerender();
      } catch (err) { hooks?.toast?.(`se semanticate failed: ${err}`); }
    });
    container.querySelector('#se-btn-cover')?.addEventListener('click', async () => {
      syncSE();
      try {
        st.se.coverRes = await api.buildStandardEbooksCoverSVG(st.se.title, st.se.author, st.se.subtitle, st.se.artDataUrl || '', true);
        hooks?.refreshProject?.();
        hooks?.toast?.('Generated Standard Ebooks 1400×2100 cover.svg & titlepage.svg');
        rerender();
      } catch (err) { hooks?.toast?.(`Cover build failed: ${err}`); }
    });
    container.querySelector('#se-btn-build')?.addEventListener('click', async () => {
      syncSE();
      try {
        st.se.buildRes = await api.buildStandardEbooksMultiFormat();
        hooks?.refreshProject?.();
        hooks?.toast?.('Built Compatible EPUB, Advanced EPUB 3 & Kobo Kepub in dist-se/');
        rerender();
      } catch (err) { hooks?.toast?.(`SE build failed: ${err}`); }
    });
  }
}
