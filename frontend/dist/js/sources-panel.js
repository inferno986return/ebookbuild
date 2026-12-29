// Right-Panel Dynamic Sources & Project Bibliography (Readeck Web Clipper + Zotero Citations + bibliography.md)

import { api } from './api.js';
import { escapeHTML } from './editor.js';

const STYLE_KEY = 'ebs.bibStyle';

const srcState = {
  initialized: false,
  sources: [],
  query: '',
  style: 'chicago', // chicago | harvard | wikipedia | mhra
  editing: null,    // null | ResearchSource draft
  viewingSnapId: 0,
  busy: false,
};

try {
  const saved = localStorage.getItem(STYLE_KEY);
  if (saved) srcState.style = saved;
} catch (_) {}

let hostEl = null;
let hooks = {};

function shortInlineCite(src, style, nextNum = 1) {
  const lastAuthor = (src.author || '').split(',')[0].trim().split(/\s+/).pop() || src.citeKey || 'Source';
  const yr = (src.year || (src.datePublished || '').match(/\d{4}/)?.[0] || 'n.d.');
  if (style === 'harvard') {
    return `(${lastAuthor}, ${yr})`;
  }
  return `<a id="cit-${nextNum}" href="#ref-${nextNum}" data-cite="${escapeHTML(src.citeKey || '')}"><sup>${nextNum}</sup></a>`;
}

function formatRefHTML(src, num, style) {
  const parts = [];
  if (src.author) parts.push(escapeHTML(src.author));
  if (style === 'harvard' && src.year) parts.push(`(${escapeHTML(src.year)})`);
  if (src.title) {
    parts.push(src.itemType === 'book' ? `<i>${escapeHTML(src.title)}</i>` : `“${escapeHTML(src.title)}”`);
  }
  if (src.containerTitle) parts.push(`<i>${escapeHTML(src.containerTitle)}</i>`);
  if (src.publisher) parts.push(escapeHTML(src.publisher));
  if (style !== 'harvard' && (src.datePublished || src.year)) parts.push(escapeHTML(src.datePublished || src.year));
  if (src.pages) parts.push(`pp. ${escapeHTML(src.pages)}`);
  let line = parts.join(', ');
  if (line && !line.endsWith('.')) line += '.';
  if (src.isbn) line += ` ISBN ${escapeHTML(src.isbn)}.`;
  if (src.url) {
    line += ` Available at: <a href="${escapeHTML(src.url)}">${escapeHTML(src.url)}</a>`;
    if (src.accessedDate) line += ` (accessed ${escapeHTML(src.accessedDate)})`;
    if (src.archiveUrl) line += ` (archive: <a href="${escapeHTML(src.archiveUrl)}">${escapeHTML(src.archiveUrl)}</a>)`;
    line += '.';
  }
  return `<p class="noindent ref"><a id="ref-${num}" href="#cit-${num}">${num}.</a> ${line}</p>`;
}

export async function refreshSourcesPanel() {
  if (!hostEl) return;
  try {
    srcState.sources = (await api.listProjectSources(srcState.query)) || [];
  } catch (_) {
    srcState.sources = [];
  }
  renderSourcesPanel();
}

function renderEditForm() {
  const d = srcState.editing;
  if (!d) return '';
  return `
    <div style="border:1px solid var(--syn-entity,#BD93F9);border-radius:6px;padding:8px;background:var(--bg-workbench);display:flex;flex-direction:column;gap:6px;margin-bottom:8px">
      <div style="display:flex;justify-content:space-between;align-items:center">
        <strong style="font-size:11.5px">${d.id ? 'Edit Source' : 'New Source'}</strong>
        <button type="button" class="icon-mini" id="sp-form-cancel">✕</button>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:5px">
        <select id="sp-f-type" class="reader-select" style="width:100%">
          ${['webpage', 'book', 'newspaper-article', 'journal-article', 'encyclopedia', 'archival-record', 'manuscript', 'letter', 'interview'].map((t) => `<option value="${t}" ${d.itemType === t ? 'selected' : ''}>${t}</option>`).join('')}
        </select>
        <input type="text" id="sp-f-key" value="${escapeHTML(d.citeKey || '')}" placeholder="Cite key (auto)" style="font-size:11px;padding:3px 6px;background:var(--bg-input);color:var(--fg-strong);border:1px solid var(--border);border-radius:3px"/>
      </div>
      <input type="text" id="sp-f-title" value="${escapeHTML(d.title || '')}" placeholder="Title *" style="font-size:11.5px;padding:4px 6px;background:var(--bg-input);color:var(--fg-strong);border:1px solid var(--border);border-radius:3px"/>
      <input type="text" id="sp-f-author" value="${escapeHTML(d.author || '')}" placeholder="Author(s) (e.g. Georges Stroele)" style="font-size:11.5px;padding:4px 6px;background:var(--bg-input);color:var(--fg-strong);border:1px solid var(--border);border-radius:3px"/>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:5px">
        <input type="text" id="sp-f-container" value="${escapeHTML(d.containerTitle || '')}" placeholder="Newspaper / Journal / Site" style="font-size:11px;padding:3px 6px;background:var(--bg-input);color:var(--fg-strong);border:1px solid var(--border);border-radius:3px"/>
        <input type="text" id="sp-f-pub" value="${escapeHTML(d.publisher || '')}" placeholder="Publisher" style="font-size:11px;padding:3px 6px;background:var(--bg-input);color:var(--fg-strong);border:1px solid var(--border);border-radius:3px"/>
      </div>
      <div style="display:grid;grid-template-columns:72px 1fr 78px;gap:5px">
        <input type="text" id="sp-f-year" value="${escapeHTML(d.year || '')}" placeholder="Year" style="font-size:11px;padding:3px 6px;background:var(--bg-input);color:var(--fg-strong);border:1px solid var(--border);border-radius:3px"/>
        <input type="text" id="sp-f-date" value="${escapeHTML(d.datePublished || '')}" placeholder="Full date (e.g. 24 Jan 1931)" style="font-size:11px;padding:3px 6px;background:var(--bg-input);color:var(--fg-strong);border:1px solid var(--border);border-radius:3px"/>
        <input type="text" id="sp-f-pages" value="${escapeHTML(d.pages || '')}" placeholder="Pages" style="font-size:11px;padding:3px 6px;background:var(--bg-input);color:var(--fg-strong);border:1px solid var(--border);border-radius:3px"/>
      </div>
      <input type="text" id="sp-f-url" value="${escapeHTML(d.url || '')}" placeholder="Source URL (https://…)" style="font-size:11px;padding:3px 6px;background:var(--bg-input);color:var(--fg-strong);border:1px solid var(--border);border-radius:3px"/>
      <input type="text" id="sp-f-arch" value="${escapeHTML(d.archiveUrl || '')}" placeholder="Wayback / Archive URL (auto-filled when available)" style="font-size:11px;padding:3px 6px;background:var(--bg-input);color:var(--fg-strong);border:1px solid var(--border);border-radius:3px"/>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:5px">
        <input type="text" id="sp-f-isbn" value="${escapeHTML(d.isbn || '')}" placeholder="ISBN" style="font-size:11px;padding:3px 6px;background:var(--bg-input);color:var(--fg-strong);border:1px solid var(--border);border-radius:3px"/>
        <input type="text" id="sp-f-acc" value="${escapeHTML(d.accessedDate || '')}" placeholder="Accessed YYYY-MM-DD" style="font-size:11px;padding:3px 6px;background:var(--bg-input);color:var(--fg-strong);border:1px solid var(--border);border-radius:3px"/>
      </div>
      <textarea id="sp-f-notes" rows="2" placeholder="Editorial notes / archival transcription…" style="font-size:11px;padding:4px 6px;background:var(--bg-input);color:var(--fg-strong);border:1px solid var(--border);border-radius:3px;resize:vertical">${escapeHTML(d.notes || '')}</textarea>
      <div style="display:flex;gap:6px;justify-content:flex-end">
        <button type="button" class="btn btn-sm" id="sp-form-cancel2">Cancel</button>
        <button type="button" class="btn btn-sm btn-primary" id="sp-form-save">Save &amp; Sync bibliography.md</button>
      </div>
    </div>
  `;
}

function renderSourcesPanel() {
  if (!hostEl) return;
  hostEl.innerHTML = `
    <div class="sv-header">
      <div class="sv-title-row">
        <div style="display:flex;align-items:center;gap:5px">
          <strong style="font-size:12px">Sources &amp; Bibliography</strong>
          <span class="mp-osm-badge">${srcState.sources.length}</span>
        </div>
        <div style="display:flex;align-items:center;gap:4px">
          <button class="icon-mini" id="sp-btn-sync" title="Regenerate project root bibliography.md now">↻</button>
          <button class="icon-mini" id="sp-btn-close" title="Close Sources Panel (Ctrl+Alt+C)">✕</button>
        </div>
      </div>

      <div style="display:flex;gap:4px;margin-top:4px">
        <input type="text" id="sp-magic-input" placeholder="Paste URL to clip or ISBN to look up…" autocomplete="off" style="flex:1;min-width:0;font-size:11.5px;padding:4px 7px;background:var(--bg-input);color:var(--fg-strong);border:1px solid var(--border);border-radius:4px"/>
        <button type="button" class="btn btn-sm btn-primary" id="sp-magic-go" ${srcState.busy ? 'disabled' : ''}>${srcState.busy ? '…' : 'Clip / Lookup'}</button>
      </div>

      <div style="display:flex;gap:4px;align-items:center;margin-top:5px;flex-wrap:wrap">
        <select id="sp-style" class="reader-select" title="Citation &amp; bibliography.md Style" style="font-size:11px">
          <option value="chicago" ${srcState.style === 'chicago' ? 'selected' : ''}>Chicago</option>
          <option value="harvard" ${srcState.style === 'harvard' ? 'selected' : ''}>Harvard</option>
          <option value="wikipedia" ${srcState.style === 'wikipedia' ? 'selected' : ''}>Wikipedia / Citational</option>
          <option value="mhra" ${srcState.style === 'mhra' ? 'selected' : ''}>MHRA</option>
        </select>
        <button type="button" class="btn btn-sm" id="sp-add-manual">+ Manual</button>
        <button type="button" class="btn btn-sm" id="sp-open-bib" title="Sync and open auto-generated bibliography.md">bibliography.md</button>
        <button type="button" class="btn btn-sm" id="sp-copy-bib" title="Copy BibTeX (.bib) for Zotero">BibTeX</button>
      </div>

      <input type="text" id="sp-search" value="${escapeHTML(srcState.query)}" placeholder="Filter sources, keys, notes, offline snapshots…" style="width:100%;margin-top:5px;font-size:11.5px;padding:4px 7px;background:var(--bg-input);color:var(--fg-strong);border:1px solid var(--border);border-radius:4px"/>
    </div>

    <div class="mp-body" style="flex:1;overflow-y:auto;padding:8px">
      ${renderEditForm()}
      ${srcState.sources.length ? srcState.sources.map((s) => `
        <div class="mp-pin-item" style="cursor:default;margin-bottom:6px;display:flex;flex-direction:column;gap:4px">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:6px">
            <strong style="font-size:11.5px;line-height:1.3">${escapeHTML(s.title || s.citeKey)}</strong>
            <span class="mp-line-pill">${escapeHTML(s.itemType)}</span>
          </div>
          <div class="mini-card-sub">
            <code>${escapeHTML(s.citeKey)}</code>
            ${s.author ? ` · ${escapeHTML(s.author)}` : ''}${s.year ? ` (${escapeHTML(s.year)})` : ''}
            ${s.containerTitle ? ` · <i>${escapeHTML(s.containerTitle)}</i>` : ''}
          </div>
          ${s.citedIn ? `<div class="mini-card-sub" style="color:var(--accent)">Cited in: ${escapeHTML(s.citedIn)}</div>` : ''}
          <div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:2px">
            <button type="button" class="btn btn-sm btn-primary" data-sp-cite="${s.id}" title="Insert inline citation at cursor &amp; record chapter">Cite</button>
            <button type="button" class="btn btn-sm" data-sp-ref="${s.id}" title="Insert formatted footnote/reference paragraph">Insert Ref</button>
            <button type="button" class="btn btn-sm" data-sp-edit="${s.id}">Edit</button>
            ${s.snapshotText ? `<button type="button" class="btn btn-sm" data-sp-snap="${s.id}">${srcState.viewingSnapId === s.id ? 'Hide Clip' : 'Offline Clip'}</button>` : ''}
            ${s.url ? `<button type="button" class="btn btn-sm" data-sp-url="${escapeHTML(s.url)}">Web ↗</button>` : ''}
            ${s.archiveUrl ? `<button type="button" class="btn btn-sm" data-sp-url="${escapeHTML(s.archiveUrl)}">Archive ↗</button>` : ''}
            <button type="button" class="btn btn-sm" data-sp-del="${s.id}" title="Delete source">✕</button>
          </div>
          ${srcState.viewingSnapId === s.id && s.snapshotText ? `
            <div style="margin-top:4px;padding:6px;max-height:150px;overflow-y:auto;background:var(--bg-workbench);border:1px solid var(--border);border-radius:4px;font-size:11px;white-space:pre-wrap;line-height:1.45">${escapeHTML(s.snapshotText.slice(0, 3500))}</div>
          ` : ''}
        </div>
      `).join('') : `
        <div class="mp-empty-hint">
          No sources tracked for this project yet.<br/><br/>
          Paste any <strong>URL</strong> above for a Readeck-style offline clip + Wayback Machine archive lookup, or paste an <strong>ISBN</strong> for Zotero-style Magic Wand metadata.<br/><br/>
          Every save automatically maintains <code>bibliography.md</code> at the project root!
        </div>
      `}
    </div>
  `;

  hostEl.querySelector('#sp-btn-close')?.addEventListener('click', () => hooks.onClose?.());
  hostEl.querySelector('#sp-btn-sync')?.addEventListener('click', async () => {
    try {
      const res = await api.syncProjectBibliography(srcState.style);
      hooks.toast?.(`Synced bibliography.md (${res.sourceCount} source(s) · ${res.style})`);
      hooks.onRefreshTree?.();
    } catch (err) {
      hooks.toast?.(`Sync failed: ${err}`);
    }
  });
  hostEl.querySelector('#sp-style')?.addEventListener('change', async (e) => {
    srcState.style = e.target.value;
    try { localStorage.setItem(STYLE_KEY, srcState.style); } catch (_) {}
    try { await api.syncProjectBibliography(srcState.style); } catch (_) {}
    hooks.toast?.(`Bibliography style set to ${srcState.style} (bibliography.md updated)`);
  });
  hostEl.querySelector('#sp-add-manual')?.addEventListener('click', () => {
    srcState.editing = { id: 0, itemType: 'book', title: '', author: '', year: '', url: '', archiveUrl: '', accessedDate: new Date().toISOString().slice(0, 10) };
    renderSourcesPanel();
  });
  hostEl.querySelector('#sp-open-bib')?.addEventListener('click', async () => {
    try {
      const res = await api.syncProjectBibliography(srcState.style);
      hooks.toast?.(`Updated bibliography.md (${res.sourceCount} source(s))`);
      hooks.onRefreshTree?.();
      hooks.onOpenFile?.('bibliography.md');
    } catch (err) {
      hooks.toast?.(`${err}`);
    }
  });
  hostEl.querySelector('#sp-copy-bib')?.addEventListener('click', async () => {
    try {
      const bib = await api.exportProjectBibTeX();
      if (!bib.trim()) { hooks.toast?.('No sources to export yet'); return; }
      await navigator.clipboard.writeText(bib);
      hooks.toast?.(`Copied BibTeX (${srcState.sources.length} source(s)) to clipboard`);
    } catch (err) {
      hooks.toast?.(`BibTeX export failed: ${err}`);
    }
  });

  const runMagicClip = async () => {
    const raw = (hostEl.querySelector('#sp-magic-input')?.value || '').trim();
    if (!raw) return;
    srcState.busy = true;
    renderSourcesPanel();
    try {
      const isISBN = /^(?:97[89][- ]?)?\d[- \d]{8,14}[\dXx]$/.test(raw);
      const clipped = isISBN ? await api.lookupISBNSource(raw) : await api.clipWebSource(raw);
      srcState.editing = clipped;
      hooks.toast?.(isISBN ? `Fetched ISBN metadata: ${clipped.title}` : `Clipped webpage${clipped.archiveUrl ? ' + Wayback archive found!' : ''}`);
    } catch (err) {
      hooks.toast?.(`Clip / lookup failed: ${err}`);
    } finally {
      srcState.busy = false;
      renderSourcesPanel();
    }
  };
  hostEl.querySelector('#sp-magic-go')?.addEventListener('click', runMagicClip);
  hostEl.querySelector('#sp-magic-input')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); runMagicClip(); }
  });

  let qTimer = null;
  hostEl.querySelector('#sp-search')?.addEventListener('input', (e) => {
    srcState.query = e.target.value;
    clearTimeout(qTimer);
    qTimer = setTimeout(() => refreshSourcesPanel(), 150);
  });

  // Edit form bindings
  const closeForm = () => { srcState.editing = null; renderSourcesPanel(); };
  hostEl.querySelector('#sp-form-cancel')?.addEventListener('click', closeForm);
  hostEl.querySelector('#sp-form-cancel2')?.addEventListener('click', closeForm);
  hostEl.querySelector('#sp-form-save')?.addEventListener('click', async () => {
    const d = srcState.editing || {};
    const payload = {
      ...d,
      itemType: hostEl.querySelector('#sp-f-type')?.value || 'webpage',
      citeKey: (hostEl.querySelector('#sp-f-key')?.value || '').trim(),
      title: (hostEl.querySelector('#sp-f-title')?.value || '').trim(),
      author: (hostEl.querySelector('#sp-f-author')?.value || '').trim(),
      containerTitle: (hostEl.querySelector('#sp-f-container')?.value || '').trim(),
      publisher: (hostEl.querySelector('#sp-f-pub')?.value || '').trim(),
      year: (hostEl.querySelector('#sp-f-year')?.value || '').trim(),
      datePublished: (hostEl.querySelector('#sp-f-date')?.value || '').trim(),
      pages: (hostEl.querySelector('#sp-f-pages')?.value || '').trim(),
      url: (hostEl.querySelector('#sp-f-url')?.value || '').trim(),
      archiveUrl: (hostEl.querySelector('#sp-f-arch')?.value || '').trim(),
      isbn: (hostEl.querySelector('#sp-f-isbn')?.value || '').trim(),
      accessedDate: (hostEl.querySelector('#sp-f-acc')?.value || '').trim(),
      notes: (hostEl.querySelector('#sp-f-notes')?.value || '').trim(),
    };
    if (!payload.title) { hooks.toast?.('Title is required'); return; }
    try {
      await api.saveProjectSource(payload, srcState.style);
      srcState.editing = null;
      hooks.toast?.('Saved source & synced bibliography.md');
      hooks.onRefreshTree?.();
      await refreshSourcesPanel();
    } catch (err) {
      hooks.toast?.(`Save failed: ${err}`);
    }
  });

  // Card actions
  hostEl.querySelectorAll('[data-sp-cite]').forEach((b) => {
    b.addEventListener('click', async () => {
      const s = srcState.sources.find((x) => x.id === Number(b.dataset.spCite));
      if (!s) return;
      const curFile = hooks.getActiveFileName?.() || '';
      const nextNum = hooks.getNextCitationNumber?.() || 1;
      const snippet = shortInlineCite(s, srcState.style, nextNum);
      hooks.onInsertText?.(snippet);
      if (curFile) {
        const list = (s.citedIn || '').split(',').map((x) => x.trim()).filter(Boolean);
        if (!list.includes(curFile)) {
          list.push(curFile);
          s.citedIn = list.join(', ');
          api.saveProjectSource(s, srcState.style).then(() => refreshSourcesPanel()).catch(() => {});
        }
      }
    });
  });
  hostEl.querySelectorAll('[data-sp-ref]').forEach((b) => {
    b.addEventListener('click', () => {
      const s = srcState.sources.find((x) => x.id === Number(b.dataset.spRef));
      if (!s) return;
      const nextNum = hooks.getNextCitationNumber?.() || 1;
      hooks.onInsertText?.('\n' + formatRefHTML(s, nextNum, srcState.style));
    });
  });
  hostEl.querySelectorAll('[data-sp-edit]').forEach((b) => {
    b.addEventListener('click', () => {
      const s = srcState.sources.find((x) => x.id === Number(b.dataset.spEdit));
      if (s) { srcState.editing = { ...s }; renderSourcesPanel(); }
    });
  });
  hostEl.querySelectorAll('[data-sp-snap]').forEach((b) => {
    b.addEventListener('click', () => {
      const id = Number(b.dataset.spSnap);
      srcState.viewingSnapId = srcState.viewingSnapId === id ? 0 : id;
      renderSourcesPanel();
    });
  });
  hostEl.querySelectorAll('[data-sp-url]').forEach((b) => {
    b.addEventListener('click', () => api.openExternalURL(b.dataset.spUrl).catch(() => {}));
  });
  hostEl.querySelectorAll('[data-sp-del]').forEach((b) => {
    b.addEventListener('click', async () => {
      const id = Number(b.dataset.spDel);
      if (!window.confirm('Delete this source and update bibliography.md?')) return;
      await api.deleteProjectSource(id, srcState.style);
      hooks.toast?.('Deleted source & updated bibliography.md');
      await refreshSourcesPanel();
    });
  });
}

export function initSourcesPanel(container, panelHooks = {}) {
  hostEl = container;
  hooks = panelHooks;
  srcState.initialized = true;
  refreshSourcesPanel();
}
