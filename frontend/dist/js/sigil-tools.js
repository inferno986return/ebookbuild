// Sigil-Inspired EPUB Power Tools:
// 1. Book Reports Dashboard (Files/Words, CSS Classes, Images Audit, Characters, Links)
// 2. Saved Regex Searches & Chained Cleanup Pipelines (Dry-Run Diff + Apply)
// 3. Reusable Clips Palette ($1 selection wrapping) + Quick Clips Modal (Ctrl+Alt+C)
// 4. Auto-Rebuild TOC (EPUB 3 nav.xhtml + EPUB 2 toc.ncx) & Chapter Semantics Picker
// 5. Split Chapter at Cursor (Ctrl+Enter) & Merge Selected Chapters

import { api } from './api.js';
import { escapeHTML } from './editor.js';

const SEMANTIC_OPTIONS = [
  ['', '(None)'],
  ['cover', 'Cover (cover)'],
  ['titlepage', 'Title Page (titlepage)'],
  ['toc', 'Table of Contents (toc)'],
  ['frontmatter', 'Front Matter (frontmatter)'],
  ['dedication', 'Dedication (dedication)'],
  ['epigraph', 'Epigraph (epigraph)'],
  ['bodymatter', 'Start Reading / Body Matter (bodymatter)'],
  ['backmatter', 'Back Matter (backmatter)'],
  ['endnotes', 'Notes / Endnotes (endnotes)'],
  ['acknowledgements', 'Acknowledgements (acknowledgements)'],
  ['bibliography', 'Bibliography (bibliography)'],
  ['glossary', 'Glossary (glossary)'],
  ['index', 'Index (index)'],
  ['colophon', 'Colophon (colophon)'],
];

function fmtBytes(b) {
  const n = Number(b) || 0;
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}

export async function renderSigilToolsTab(container, tab, hooks) {
  if (!tab.sigilState) {
    tab.sigilState = {
      sub: tab.initialSub || 'reports', // reports | searches | clips | toc | split-merge
      reportTab: 'files', // files | classes | images | chars | links
      report: null,
      reportErr: '',
      searches: [],
      searchGroup: 'ALL',
      searchScope: 'all',
      pipelineRes: null,
      editingSearch: null,
      clips: [],
      clipGroup: 'ALL',
      editingClip: null,
      headings: [],
      tocDepth: 2,
      tocUpdateMeta: true,
      tocResult: null,
      semantics: [],
      mergeSelected: [],
      loaded: false,
    };
  }
  const st = tab.sigilState;
  const activeProj = hooks.getProjectPath ? hooks.getProjectPath() : '';

  if (!st.loaded) {
    try {
      const [searches, clips] = await Promise.all([
        api.listSavedSearches().catch(() => []),
        api.listStudioClips().catch(() => []),
      ]);
      st.searches = searches || [];
      st.clips = clips || [];
      if (activeProj) {
        if (st.sub === 'reports' && !st.report) {
          st.report = await api.generateBookReports().catch((e) => { st.reportErr = String(e); return null; });
        }
        if (st.sub === 'toc' || st.sub === 'split-merge') {
          if (!st.headings.length && st.sub === 'toc') {
            st.headings = await api.scanBookHeadings().catch(() => []);
          }
          st.semantics = await api.listChapterSemantics().catch(() => []);
        }
      }
      st.loaded = true;
    } catch (err) {
      st.reportErr = String(err);
    }
  }

  const rerender = (reload = false) => {
    if (reload) st.loaded = false;
    renderSigilToolsTab(container, tab, hooks);
  };

  const renderReportsView = () => {
    if (!activeProj) {
      return `<div class="mini-card"><strong>No Book Project Open</strong><p class="mini-card-sub" style="margin-top:6px">Open an EPUB project folder first to run whole-book Reports (Files &amp; Words, CSS Classes, Images Audit, Character Inventory, and Links Integrity).</p></div>`;
    }
    const r = st.report;
    if (!r) {
      return `<div class="mini-card"><strong>Book Reports</strong><p class="mini-card-sub">${escapeHTML(st.reportErr || 'Click Refresh Reports to audit this book.')}</p><button type="button" class="btn btn-primary" id="sg-rep-refresh">↻ Run Book Reports</button></div>`;
    }
    return `
      <div class="mini-card" style="margin-bottom:12px">
        <div class="mini-card-head" style="flex-wrap:wrap;gap:8px">
          <span><strong>Sigil-Style Whole-Book Audit</strong> — ${r.totalFiles} XHTML file(s) · ${r.totalWords.toLocaleString()} words (~${r.totalReadingMins} min read)</span>
          <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
            <span class="lib-val-pill ${r.unusedImagesCount ? 'warn' : 'clean'}">${r.totalImages} Images (${r.unusedImagesCount} unused)</span>
            <span class="lib-val-pill ${r.brokenLinksCount ? 'warn' : 'clean'}">${r.brokenLinksCount} Broken Links</span>
            <span class="lib-val-pill ${r.undefinedClassesCount ? 'warn' : 'clean'}">${r.undefinedClassesCount} Undefined Classes</span>
            <span class="lib-val-pill ${r.suspiciousCharsCount ? 'warn' : 'clean'}">${r.suspiciousCharsCount} Suspicious Chars</span>
            <button type="button" class="small-btn" id="sg-rep-refresh">↻ Refresh Audit</button>
          </div>
        </div>
        <div class="seg-group" style="margin-top:8px">
          <button type="button" class="seg-btn ${st.reportTab === 'files' ? 'active' : ''}" data-rt="files">📄 Files &amp; Words (${r.files.length})</button>
          <button type="button" class="seg-btn ${st.reportTab === 'classes' ? 'active' : ''}" data-rt="classes">🎨 CSS Classes (${r.classes.length})</button>
          <button type="button" class="seg-btn ${st.reportTab === 'images' ? 'active' : ''}" data-rt="images">🖼 Images (${r.images.length})</button>
          <button type="button" class="seg-btn ${st.reportTab === 'chars' ? 'active' : ''}" data-rt="chars">Ω Characters (${r.characters.length})</button>
          <button type="button" class="seg-btn ${st.reportTab === 'links' ? 'active' : ''}" data-rt="links">🔗 Links &amp; Anchors (${r.links.length})</button>
        </div>
      </div>

      ${st.reportTab === 'files' ? `
        <table class="sql-grid">
          <thead><tr><th>Chapter File</th><th>&lt;title&gt;</th><th>Words</th><th>Read Time</th><th>Headings</th><th>Size</th><th>Action</th></tr></thead>
          <tbody>
            ${r.files.map((f) => `
              <tr>
                <td><code>${escapeHTML(f.relPath)}</code></td>
                <td>${escapeHTML(f.title || '—')}</td>
                <td><strong>${f.words.toLocaleString()}</strong></td>
                <td>${f.readingMins} min</td>
                <td>${f.headingsCount}</td>
                <td>${fmtBytes(f.bytes)}</td>
                <td><button type="button" class="small-btn" data-sg-open="${escapeHTML(f.relPath)}">Open</button></td>
              </tr>
            `).join('') || '<tr><td colspan="7">No XHTML/HTML files found in project.</td></tr>'}
          </tbody>
        </table>
      ` : st.reportTab === 'classes' ? `
        ${r.unusedCss?.length ? `
          <div class="mini-card" style="margin-bottom:10px;border-left:3px solid var(--warning,#eab308)">
            <div class="mini-card-head"><span><strong>Unused CSS Classes (${r.unusedCss.length})</strong> — defined in stylesheets but never referenced in XHTML</span></div>
            <div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:6px">
              ${r.unusedCss.map((c) => `<span class="lib-val-pill muted">.${escapeHTML(c)}</span>`).join('')}
            </div>
          </div>
        ` : ''}
        <table class="sql-grid">
          <thead><tr><th>CSS Class</th><th>Status</th><th>Uses</th><th>Files</th></tr></thead>
          <tbody>
            ${r.classes.map((c) => `
              <tr>
                <td><code>.${escapeHTML(c.className)}</code></td>
                <td><span class="lib-val-pill ${c.definedInCss ? 'clean' : 'warn'}">${c.definedInCss ? '✓ Defined' : '⚠ Undefined (Typo?)'}</span></td>
                <td><strong>${c.count}</strong></td>
                <td style="font-size:11.5px">${(c.files || []).slice(0, 5).map((f) => `<button type="button" class="sv-chip" data-sg-open="${escapeHTML(f)}">${escapeHTML(f.split('/').pop())}</button>`).join(' ')}${(c.files || []).length > 5 ? ` +${c.files.length - 5} more` : ''}</td>
              </tr>
            `).join('') || '<tr><td colspan="4">No CSS classes used in XHTML files.</td></tr>'}
          </tbody>
        </table>
      ` : st.reportTab === 'images' ? `
        <table class="sql-grid">
          <thead><tr><th>Image File</th><th>Dimensions</th><th>Format</th><th>Size</th><th>Status</th><th>Used In</th><th>Action</th></tr></thead>
          <tbody>
            ${r.images.map((im) => `
              <tr>
                <td><code>${escapeHTML(im.relPath)}</code></td>
                <td>${im.width && im.height ? `${im.width} × ${im.height} px` : 'Vector / N/A'}</td>
                <td>${escapeHTML((im.format || '').toUpperCase())}</td>
                <td>${fmtBytes(im.bytes)} ${im.largeWarning ? '<span class="lib-val-pill warn" title="Large image (>1.5MB) increases KDP delivery fees">⚠ Large</span>' : ''}</td>
                <td><span class="lib-val-pill ${im.unused ? 'warn' : 'clean'}">${im.unused ? '⚠ Unused' : `✓ Used (${im.usedCount}×)`}</span></td>
                <td style="font-size:11.5px">${(im.usedIn || []).slice(0, 3).map((f) => escapeHTML(f.split('/').pop())).join(', ') || '—'}</td>
                <td>
                  <button type="button" class="small-btn" data-sg-open="${escapeHTML(im.relPath)}">View</button>
                  ${im.unused ? `<button type="button" class="small-btn" style="color:var(--error,#ef4444)" data-sg-del-img="${escapeHTML(im.relPath)}">Prune</button>` : ''}
                </td>
              </tr>
            `).join('') || '<tr><td colspan="7">No images found in project.</td></tr>'}
          </tbody>
        </table>
      ` : st.reportTab === 'chars' ? `
        <table class="sql-grid">
          <thead><tr><th>Glyph</th><th>Codepoint</th><th>Count</th><th>Category</th><th>Editorial Note</th></tr></thead>
          <tbody>
            ${r.characters.slice(0, 250).map((ch) => `
              <tr>
                <td style="font-size:15px;font-weight:700;text-align:center">${escapeHTML(ch.char)}</td>
                <td><code>${escapeHTML(ch.codepoint)}</code></td>
                <td><strong>${ch.count.toLocaleString()}</strong></td>
                <td><span class="lib-val-pill ${ch.suspicious ? 'warn' : 'muted'}">${escapeHTML(ch.category)}</span></td>
                <td style="font-size:12px">${escapeHTML(ch.note || '—')}</td>
              </tr>
            `).join('') || '<tr><td colspan="5">No non-alphanumeric characters detected.</td></tr>'}
          </tbody>
        </table>
      ` : `
        <table class="sql-grid">
          <thead><tr><th>Status</th><th>Kind</th><th>Source File</th><th>Href Target</th><th>Detail</th></tr></thead>
          <tbody>
            ${r.links.map((lk) => `
              <tr>
                <td><span class="lib-val-pill ${lk.broken ? 'warn' : 'clean'}">${lk.broken ? '❌ Broken' : '✓ OK'}</span></td>
                <td>${escapeHTML(lk.kind)}</td>
                <td><button type="button" class="sv-chip" data-sg-open="${escapeHTML(lk.sourceFile)}">${escapeHTML(lk.sourceFile.split('/').pop())}</button></td>
                <td style="word-break:break-all;font-size:12px"><code>${escapeHTML(lk.href)}</code></td>
                <td style="font-size:11.5px;color:${lk.broken ? 'var(--error,#ef4444)' : 'var(--fg-muted)'}">${escapeHTML(lk.reason || 'Valid')}</td>
              </tr>
            `).join('') || '<tr><td colspan="5">No links found in project.</td></tr>'}
          </tbody>
        </table>
      `}
    `;
  };

  const renderSearchesView = () => {
    const groups = Array.from(new Set(st.searches.map((s) => s.groupName || 'General'))).sort();
    const filtered = st.searchGroup === 'ALL' ? st.searches : st.searches.filter((s) => (s.groupName || 'General') === st.searchGroup);
    const ed = st.editingSearch;
    return `
      <div class="mini-card" style="margin-bottom:12px">
        <div class="mini-card-head" style="flex-wrap:wrap;gap:6px">
          <span><strong>Sigil Saved Searches &amp; Chained Cleanup Pipelines</strong> — SQLite Persisted (${st.searches.length} rules)</span>
          <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
            <select id="sg-ss-scope" class="reader-select">
              <option value="all" ${st.searchScope === 'all' ? 'selected' : ''}>Scope: All XHTML Files</option>
              <option value="active" ${st.searchScope === 'active' ? 'selected' : ''}>Scope: Active Editor File</option>
            </select>
            <button type="button" class="small-btn" id="sg-ss-new">+ New Saved Search</button>
            <button type="button" class="btn" style="padding:3px 10px" id="sg-ss-dryrun" ${filtered.length ? '' : 'disabled'}>🔍 Dry-Run Group (${filtered.length})</button>
            <button type="button" class="btn btn-primary" style="padding:3px 10px" id="sg-ss-apply" ${filtered.length ? '' : 'disabled'}>⚡ Apply Group (${filtered.length})</button>
          </div>
        </div>
        <div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:8px">
          <button type="button" class="sv-chip ${st.searchGroup === 'ALL' ? 'active-chip' : ''}" data-sg-grp="ALL">All Groups (${st.searches.length})</button>
          ${groups.map((g) => `<button type="button" class="sv-chip ${st.searchGroup === g ? 'active-chip' : ''}" data-sg-grp="${escapeHTML(g)}">${escapeHTML(g)} (${st.searches.filter((s) => (s.groupName || 'General') === g).length})</button>`).join('')}
        </div>
      </div>

      ${ed ? `
        <div class="mini-card" style="margin-bottom:12px;border-left:3px solid var(--accent)">
          <div class="mini-card-head"><strong>${ed.id ? 'Edit Saved Search' : 'New Saved Search Rule'}</strong><button type="button" class="small-btn" id="sg-ss-cancel">Cancel</button></div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px">
            <input type="text" id="sg-ed-name" placeholder="Rule Name (e.g. Join OCR line breaks)" value="${escapeHTML(ed.name || '')}" style="background:var(--bg-input);color:var(--fg);border:1px solid var(--border);border-radius:4px;padding:5px 8px"/>
            <input type="text" id="sg-ed-group" placeholder="Pipeline Group (e.g. OCR Cleanup)" value="${escapeHTML(ed.groupName || 'OCR Cleanup')}" style="background:var(--bg-input);color:var(--fg);border:1px solid var(--border);border-radius:4px;padding:5px 8px"/>
            <input type="text" id="sg-ed-pat" placeholder="Find Pattern (Go RE2 regex or literal)" value="${escapeHTML(ed.pattern || '')}" style="font-family:monospace;background:var(--bg-input);color:var(--fg);border:1px solid var(--border);border-radius:4px;padding:5px 8px"/>
            <input type="text" id="sg-ed-rep" placeholder="Replacement (supports $1, $2…)" value="${escapeHTML(ed.replacement || '')}" style="font-family:monospace;background:var(--bg-input);color:var(--fg);border:1px solid var(--border);border-radius:4px;padding:5px 8px"/>
          </div>
          <div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin-top:8px">
            <label style="font-size:12px"><input type="checkbox" id="sg-ed-regex" ${ed.isRegex !== false ? 'checked' : ''}/> Regex</label>
            <label style="font-size:12px"><input type="checkbox" id="sg-ed-cs" ${ed.caseSensitive ? 'checked' : ''}/> Case-Sensitive</label>
            <label style="font-size:12px"><input type="checkbox" id="sg-ed-dotall" ${ed.dotAll ? 'checked' : ''}/> Dot Matches Newline (?s)</label>
            <input type="text" id="sg-ed-notes" placeholder="Optional notes…" value="${escapeHTML(ed.notes || '')}" style="flex:1;min-width:180px;background:var(--bg-input);color:var(--fg);border:1px solid var(--border);border-radius:4px;padding:4px 8px;font-size:12px"/>
            <button type="button" class="btn btn-primary" id="sg-ss-save">Save Rule</button>
          </div>
        </div>
      ` : ''}

      ${st.pipelineRes ? `
        <div class="mini-card" style="margin-bottom:12px;border-left:3px solid ${st.pipelineRes.dryRun ? 'var(--warning,#eab308)' : 'var(--success,#22c55e)'}">
          <div class="mini-card-head">
            <span><strong>${st.pipelineRes.dryRun ? '🔍 Dry-Run Preview (No Files Modified Yet)' : '✓ Pipeline Applied to Disk'}</strong> — ${st.pipelineRes.rulesRun} rule(s) · ${st.pipelineRes.filesScanned} file(s) scanned · <strong>${st.pipelineRes.totalReplacements} replacement(s)</strong> across ${st.pipelineRes.filesChanged} file(s)</span>
            <button type="button" class="small-btn" id="sg-ss-clearres">Dismiss</button>
          </div>
          ${(st.pipelineRes.diffs || []).map((d) => `
            <div style="margin-top:6px;padding:6px 8px;border:1px solid var(--border);border-radius:4px;background:var(--bg-workbench)">
              <div style="display:flex;justify-content:space-between;align-items:center">
                <code>${escapeHTML(d.relPath)}</code>
                <span class="lib-val-pill clean">${d.replacements} change(s)</span>
              </div>
              ${(d.samples || []).map((smp) => `<div style="font-family:monospace;font-size:11px;color:var(--fg-muted);margin-top:3px;word-break:break-all">${escapeHTML(smp)}</div>`).join('')}
            </div>
          `).join('') || '<div class="mini-card-sub" style="margin-top:4px">No matches found — files are already clean!</div>'}
        </div>
      ` : ''}

      <div class="css-ref-grid">
        ${filtered.map((s) => `
          <div class="mini-card css-ref-card">
            <div>
              <div class="mini-card-head" style="gap:6px">
                <strong>${escapeHTML(s.name)}</strong>
                <span class="lib-val-pill muted">${escapeHTML(s.groupName)}</span>
              </div>
              <div style="font-family:monospace;font-size:11.5px;margin-top:6px;background:var(--bg-workbench);padding:5px 7px;border-radius:4px;border:1px solid var(--border);word-break:break-all">
                <div><span style="color:var(--accent)">Find:</span> ${escapeHTML(s.pattern)}</div>
                <div><span style="color:var(--success,#22c55e)">Repl:</span> ${escapeHTML(s.replacement || '(empty)')}</div>
              </div>
              ${s.notes ? `<div class="mini-card-sub" style="margin-top:5px">${escapeHTML(s.notes)}</div>` : ''}
            </div>
            <div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:8px;justify-content:flex-end">
              <button type="button" class="small-btn" data-sg-run-one="${s.id}" data-dry="1">Dry-Run</button>
              <button type="button" class="small-btn" data-sg-run-one="${s.id}" data-dry="0">Apply</button>
              <button type="button" class="small-btn" data-sg-edit-ss="${s.id}">Edit</button>
              <button type="button" class="small-btn" style="color:var(--error,#ef4444)" data-sg-del-ss="${s.id}">Delete</button>
            </div>
          </div>
        `).join('')}
      </div>
    `;
  };

  const renderClipsView = () => {
    const groups = Array.from(new Set(st.clips.map((c) => c.groupName || 'XHTML'))).sort();
    const filtered = st.clipGroup === 'ALL' ? st.clips : st.clips.filter((c) => (c.groupName || 'XHTML') === st.clipGroup);
    const ed = st.editingClip;
    return `
      <div class="mini-card" style="margin-bottom:12px">
        <div class="mini-card-head" style="flex-wrap:wrap;gap:6px">
          <span><strong>Sigil Clips Bar — Reusable XHTML/CSS Snippets</strong> (<code>$1</code> wraps your editor selection · Quick popup: <code>Ctrl+Alt+C</code>)</span>
          <button type="button" class="small-btn" id="sg-clip-new">+ New Clip</button>
        </div>
        <div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:8px">
          <button type="button" class="sv-chip ${st.clipGroup === 'ALL' ? 'active-chip' : ''}" data-sg-cgrp="ALL">All Clips (${st.clips.length})</button>
          ${groups.map((g) => `<button type="button" class="sv-chip ${st.clipGroup === g ? 'active-chip' : ''}" data-sg-cgrp="${escapeHTML(g)}">${escapeHTML(g)}</button>`).join('')}
        </div>
      </div>

      ${ed ? `
        <div class="mini-card" style="margin-bottom:12px;border-left:3px solid var(--accent)">
          <div class="mini-card-head"><strong>${ed.id ? 'Edit Clip' : 'New Reusable Clip'}</strong><button type="button" class="small-btn" id="sg-clip-cancel">Cancel</button></div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px">
            <input type="text" id="sg-cl-name" placeholder="Clip Name (e.g. Small Caps)" value="${escapeHTML(ed.name || '')}" style="background:var(--bg-input);color:var(--fg);border:1px solid var(--border);border-radius:4px;padding:5px 8px"/>
            <input type="text" id="sg-cl-group" placeholder="Group (e.g. Inline Typography)" value="${escapeHTML(ed.groupName || 'Inline Typography')}" style="background:var(--bg-input);color:var(--fg);border:1px solid var(--border);border-radius:4px;padding:5px 8px"/>
          </div>
          <textarea id="sg-cl-tpl" rows="3" placeholder="Template with $1 for selection, e.g. <span class=&quot;sc&quot;>$1</span>" style="width:100%;margin-top:8px;font-family:monospace;background:var(--bg-input);color:var(--fg);border:1px solid var(--border);border-radius:4px;padding:6px 8px">${escapeHTML(ed.template || '')}</textarea>
          <div style="display:flex;justify-content:flex-end;margin-top:6px"><button type="button" class="btn btn-primary" id="sg-clip-save">Save Clip</button></div>
        </div>
      ` : ''}

      <div class="css-ref-grid">
        ${filtered.map((c) => `
          <div class="mini-card css-ref-card">
            <div>
              <div class="mini-card-head">
                <strong>${escapeHTML(c.name)}</strong>
                <span class="lib-val-pill muted">${escapeHTML(c.groupName)}</span>
              </div>
              <pre style="margin:6px 0 0;padding:6px;background:var(--bg-workbench);border:1px solid var(--border);border-radius:4px;font-size:11px;white-space:pre-wrap;word-break:break-all">${escapeHTML(c.template)}</pre>
            </div>
            <div style="display:flex;gap:5px;margin-top:8px;justify-content:flex-end">
              <button type="button" class="btn btn-primary" style="padding:2px 9px;font-size:11.5px" data-sg-apply-clip="${c.id}">Insert / Wrap</button>
              <button type="button" class="small-btn" data-sg-edit-clip="${c.id}">Edit</button>
              <button type="button" class="small-btn" style="color:var(--error,#ef4444)" data-sg-del-clip="${c.id}">Delete</button>
            </div>
          </div>
        `).join('')}
      </div>
    `;
  };

  const renderTOCAndSemanticsView = () => {
    if (!activeProj) {
      return `<div class="mini-card"><strong>No Book Project Open</strong><p class="mini-card-sub" style="margin-top:6px">Open an EPUB project to scan headings, rebuild <code>nav.xhtml</code> + <code>toc.ncx</code>, and assign chapter EPUB semantics.</p></div>`;
    }
    return `
      <div class="mini-card" style="margin-bottom:14px">
        <div class="mini-card-head" style="flex-wrap:wrap;gap:6px">
          <span><strong>Auto-Generate Table of Contents (EPUB 3 <code>nav.xhtml</code> + EPUB 2 <code>toc.ncx</code>)</strong></span>
          <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
            <select id="sg-toc-depth" class="reader-select">
              <option value="1" ${st.tocDepth === 1 ? 'selected' : ''}>Depth: H1 Only</option>
              <option value="2" ${st.tocDepth === 2 ? 'selected' : ''}>Depth: H1 – H2</option>
              <option value="3" ${st.tocDepth === 3 ? 'selected' : ''}>Depth: H1 – H3</option>
            </select>
            <label style="font-size:12px"><input type="checkbox" id="sg-toc-meta" ${st.tocUpdateMeta ? 'checked' : ''}/> Sync subheadings to metadata.json</label>
            <button type="button" class="small-btn" id="sg-toc-scan">↻ Scan Headings</button>
            <button type="button" class="btn btn-primary" style="padding:3px 10px" id="sg-toc-build" ${st.headings.length ? '' : 'disabled'}>⚡ Rebuild nav.xhtml &amp; toc.ncx</button>
          </div>
        </div>
        ${st.tocResult ? `<div class="mini-card-sub" style="margin-top:6px;color:var(--success,#22c55e)">✓ Wrote <code>${escapeHTML(st.tocResult.navPath)}</code> &amp; <code>${escapeHTML(st.tocResult.ncxPath)}</code> (${st.tocResult.entriesCount} entries, ${st.tocResult.idsInjected} missing heading IDs injected).</div>` : ''}
        <div style="max-height:280px;overflow:auto;margin-top:8px">
          <table class="sql-grid">
            <thead><tr><th style="width:40px">Use</th><th>Level</th><th>Heading Text</th><th>Target File &amp; Anchor</th></tr></thead>
            <tbody>
              ${st.headings.map((h, i) => `
                <tr>
                  <td style="text-align:center"><input type="checkbox" data-toc-chk="${i}" ${h.include && h.level <= st.tocDepth ? 'checked' : ''}/></td>
                  <td><span class="lib-val-pill muted">H${h.level}</span></td>
                  <td style="padding-left:${(h.level - 1) * 16 + 6}px"><strong>${escapeHTML(h.text)}</strong></td>
                  <td><code>${escapeHTML(h.fileName)}#${escapeHTML(h.id)}</code> ${h.hasId ? '' : '<span class="lib-val-pill clean" title="ID will be injected automatically">auto-id</span>'}</td>
                </tr>
              `).join('') || '<tr><td colspan="4">No &lt;h1&gt;–&lt;h3&gt; headings scanned yet — click Scan Headings.</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>

      <div class="mini-card">
        <div class="mini-card-head">
          <span><strong>EPUB Semantics &amp; Landmarks Picker</strong> (<code>epub:type</code> + EPUB 2 <code>&lt;guide&gt;</code>)</span>
          <button type="button" class="small-btn" id="sg-sem-refresh">↻ Refresh Chapters</button>
        </div>
        <table class="sql-grid" style="margin-top:8px">
          <thead><tr><th>Chapter File</th><th>Spine Title</th><th>EPUB Semantic Role</th></tr></thead>
          <tbody>
            ${st.semantics.map((c) => `
              <tr>
                <td><code>${escapeHTML(c.relPath)}</code></td>
                <td>${escapeHTML(c.pageName)}</td>
                <td>
                  <select class="reader-select" data-sg-sem="${escapeHTML(c.fileName)}">
                    ${SEMANTIC_OPTIONS.map(([val, lbl]) => `<option value="${val}" ${c.type === val ? 'selected' : ''}>${lbl}</option>`).join('')}
                  </select>
                </td>
              </tr>
            `).join('') || '<tr><td colspan="3">No chapters found.</td></tr>'}
          </tbody>
        </table>
      </div>
    `;
  };

  const renderSplitMergeView = () => {
    if (!activeProj) {
      return `<div class="mini-card"><strong>No Book Project Open</strong><p class="mini-card-sub" style="margin-top:6px">Open an EPUB project to split chapters at cursor or merge chapters together.</p></div>`;
    }
    return `
      <div class="mini-card" style="margin-bottom:14px;border-left:3px solid var(--accent)">
        <div class="mini-card-head">
          <span><strong>✂ Split Chapter at Cursor (<code>Ctrl+Enter</code>)</strong></span>
          <button type="button" class="btn btn-primary" style="padding:3px 10px" id="sg-split-now">✂ Split Active XHTML File at Cursor</button>
        </div>
        <p class="mini-card-sub" style="margin-top:6px">Place your cursor anywhere inside <code>&lt;body&gt;...&lt;/body&gt;</code> in your XHTML chapter and press <strong><code>Ctrl+Enter</code></strong> (or click above). Ebookbuild Studio preserves <code>&lt;head&gt;</code>/stylesheets, writes a clean new chapter file, auto-detects its <code>&lt;title&gt;</code> from the first heading, and inserts it right after the original in <code>metadata.json</code>!</p>
      </div>

      <div class="mini-card">
        <div class="mini-card-head">
          <span><strong>🔗 Merge Selected Chapters</strong> (${st.mergeSelected.length} selected)</span>
          <button type="button" class="btn btn-primary" style="padding:3px 10px" id="sg-merge-now" ${st.mergeSelected.length >= 2 ? '' : 'disabled'}>Merge ${st.mergeSelected.length} Chapter(s) Into First Selected</button>
        </div>
        <p class="mini-card-sub" style="margin-top:4px">Tick 2 or more chapters below. The <code>&lt;body&gt;</code> contents of subsequent chapters will be appended cleanly into the first selected chapter, and merged source files will be removed from the spine.</p>
        <table class="sql-grid" style="margin-top:8px">
          <thead><tr><th style="width:40px">Pick</th><th>Chapter File</th><th>Spine Title</th></tr></thead>
          <tbody>
            ${st.semantics.map((c) => `
              <tr>
                <td style="text-align:center"><input type="checkbox" data-sg-mchk="${escapeHTML(c.relPath)}" ${st.mergeSelected.includes(c.relPath) ? 'checked' : ''}/></td>
                <td><code>${escapeHTML(c.relPath)}</code></td>
                <td>${escapeHTML(c.pageName)}</td>
              </tr>
            `).join('') || '<tr><td colspan="3">No chapters found in project.</td></tr>'}
          </tbody>
        </table>
      </div>
    `;
  };

  container.className = 'special-tab-view reader-shell';
  container.innerHTML = `
    <div class="reader-toolbar">
      <div class="reader-tb-group">
        <span class="reader-book-title">🛠 Sigil-Inspired EPUB Power Tools</span>
        <div class="seg-group">
          <button type="button" class="seg-btn ${st.sub === 'reports' ? 'active' : ''}" data-sg-sub="reports">📊 Book Reports</button>
          <button type="button" class="seg-btn ${st.sub === 'searches' ? 'active' : ''}" data-sg-sub="searches">🔎 Saved Searches (${st.searches.length})</button>
          <button type="button" class="seg-btn ${st.sub === 'clips' ? 'active' : ''}" data-sg-sub="clips">📎 Clips Bar (${st.clips.length})</button>
          <button type="button" class="seg-btn ${st.sub === 'toc' ? 'active' : ''}" data-sg-sub="toc">📑 Auto-TOC &amp; Semantics</button>
          <button type="button" class="seg-btn ${st.sub === 'split-merge' ? 'active' : ''}" data-sg-sub="split-merge">✂ Split &amp; Merge</button>
        </div>
      </div>
    </div>
    <div class="lib-grid-scroll">
      ${st.sub === 'reports' ? renderReportsView()
        : st.sub === 'searches' ? renderSearchesView()
        : st.sub === 'clips' ? renderClipsView()
        : st.sub === 'toc' ? renderTOCAndSemanticsView()
        : renderSplitMergeView()}
    </div>
  `;

  // Sub-tab navigation
  container.querySelectorAll('[data-sg-sub]').forEach((btn) => {
    btn.addEventListener('click', () => {
      st.sub = btn.dataset.sgSub;
      rerender(true);
    });
  });

  // Reports listeners
  container.querySelectorAll('[data-rt]').forEach((btn) => {
    btn.addEventListener('click', () => {
      st.reportTab = btn.dataset.rt;
      rerender(false);
    });
  });
  container.querySelector('#sg-rep-refresh')?.addEventListener('click', async () => {
    st.report = null;
    st.reportErr = '';
    rerender(true);
  });
  container.querySelectorAll('[data-sg-open]').forEach((btn) => {
    btn.addEventListener('click', () => hooks.openFile && hooks.openFile(btn.dataset.sgOpen));
  });
  container.querySelectorAll('[data-sg-del-img]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const rel = btn.dataset.sgDelImg;
      if (!window.confirm(`Permanently delete unused image "${rel}" from disk?`)) return;
      try {
        await api.deletePath(rel);
        hooks.toast(`Pruned unused image: ${rel}`);
        if (hooks.refreshProject) await hooks.refreshProject();
        st.report = null;
        rerender(true);
      } catch (err) { hooks.toast(`Delete failed: ${err}`); }
    });
  });

  // Saved Searches listeners
  container.querySelector('#sg-ss-scope')?.addEventListener('change', (e) => {
    st.searchScope = e.target.value;
  });
  container.querySelectorAll('[data-sg-grp]').forEach((btn) => {
    btn.addEventListener('click', () => {
      st.searchGroup = btn.dataset.sgGrp;
      rerender(false);
    });
  });
  container.querySelector('#sg-ss-new')?.addEventListener('click', () => {
    st.editingSearch = { id: 0, name: '', groupName: st.searchGroup === 'ALL' ? 'OCR Cleanup' : st.searchGroup, pattern: '', replacement: '', isRegex: true, caseSensitive: false, dotAll: false, notes: '' };
    rerender(false);
  });
  container.querySelector('#sg-ss-cancel')?.addEventListener('click', () => {
    st.editingSearch = null;
    rerender(false);
  });
  container.querySelector('#sg-ss-save')?.addEventListener('click', async () => {
    const payload = {
      id: st.editingSearch?.id || 0,
      name: container.querySelector('#sg-ed-name')?.value || 'Untitled Rule',
      groupName: container.querySelector('#sg-ed-group')?.value || 'General',
      pattern: container.querySelector('#sg-ed-pat')?.value || '',
      replacement: container.querySelector('#sg-ed-rep')?.value || '',
      isRegex: Boolean(container.querySelector('#sg-ed-regex')?.checked),
      caseSensitive: Boolean(container.querySelector('#sg-ed-cs')?.checked),
      dotAll: Boolean(container.querySelector('#sg-ed-dotall')?.checked),
      notes: container.querySelector('#sg-ed-notes')?.value || '',
    };
    if (!payload.pattern) { hooks.toast('Enter a Find pattern first'); return; }
    try {
      await api.saveSavedSearch(payload);
      st.editingSearch = null;
      hooks.toast(`Saved search rule: ${payload.name}`);
      rerender(true);
    } catch (err) { hooks.toast(`Save failed: ${err}`); }
  });
  container.querySelectorAll('[data-sg-edit-ss]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = Number(btn.dataset.sgEditSs);
      st.editingSearch = st.searches.find((s) => s.id === id) || null;
      rerender(false);
    });
  });
  container.querySelectorAll('[data-sg-del-ss]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = Number(btn.dataset.sgDelSs);
      if (!window.confirm('Delete this saved search rule?')) return;
      await api.deleteSavedSearch(id);
      hooks.toast('Deleted saved search rule');
      rerender(true);
    });
  });
  const executeRules = async (rulesList, dryRun) => {
    if (!activeProj) { hooks.toast('Open a book project first'); return; }
    if (!dryRun && !window.confirm(`Apply ${rulesList.length} rule(s) to ${st.searchScope === 'active' ? 'the active file' : 'all XHTML files in this project'}?`)) return;
    try {
      const activeRel = hooks.getLastCodeFilePath ? hooks.getLastCodeFilePath() : '';
      const payload = rulesList.map((r) => ({
        name: r.name, pattern: r.pattern, replacement: r.replacement,
        isRegex: Boolean(r.isRegex), caseSensitive: Boolean(r.caseSensitive), dotAll: Boolean(r.dotAll),
      }));
      st.pipelineRes = await api.runSavedSearchPipeline(payload, st.searchScope, activeRel, dryRun);
      if (!dryRun && st.pipelineRes?.filesChanged > 0 && hooks.reloadOpenFiles) {
        await hooks.reloadOpenFiles();
      }
      hooks.toast(dryRun
        ? `Dry-run: ${st.pipelineRes.totalReplacements} match(es) in ${st.pipelineRes.filesChanged} file(s)`
        : `Applied ${st.pipelineRes.totalReplacements} replacement(s) across ${st.pipelineRes.filesChanged} file(s)`);
      rerender(false);
    } catch (err) { hooks.toast(`Pipeline error: ${err}`); }
  };
  container.querySelector('#sg-ss-dryrun')?.addEventListener('click', () => {
    const list = st.searchGroup === 'ALL' ? st.searches : st.searches.filter((s) => (s.groupName || 'General') === st.searchGroup);
    executeRules(list, true);
  });
  container.querySelector('#sg-ss-apply')?.addEventListener('click', () => {
    const list = st.searchGroup === 'ALL' ? st.searches : st.searches.filter((s) => (s.groupName || 'General') === st.searchGroup);
    executeRules(list, false);
  });
  container.querySelectorAll('[data-sg-run-one]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = Number(btn.dataset.sgRunOne);
      const item = st.searches.find((s) => s.id === id);
      if (item) executeRules([item], btn.dataset.dry === '1');
    });
  });
  container.querySelector('#sg-ss-clearres')?.addEventListener('click', () => {
    st.pipelineRes = null;
    rerender(false);
  });

  // Clips listeners
  container.querySelectorAll('[data-sg-cgrp]').forEach((btn) => {
    btn.addEventListener('click', () => {
      st.clipGroup = btn.dataset.sgCgrp;
      rerender(false);
    });
  });
  container.querySelector('#sg-clip-new')?.addEventListener('click', () => {
    st.editingClip = { id: 0, name: '', groupName: st.clipGroup === 'ALL' ? 'Inline Typography' : st.clipGroup, template: '<span class="">$1</span>' };
    rerender(false);
  });
  container.querySelector('#sg-clip-cancel')?.addEventListener('click', () => {
    st.editingClip = null;
    rerender(false);
  });
  container.querySelector('#sg-clip-save')?.addEventListener('click', async () => {
    const payload = {
      id: st.editingClip?.id || 0,
      name: container.querySelector('#sg-cl-name')?.value || 'Untitled Clip',
      groupName: container.querySelector('#sg-cl-group')?.value || 'XHTML',
      template: container.querySelector('#sg-cl-tpl')?.value || '',
      shortcut: '',
    };
    if (!payload.template) { hooks.toast('Enter a clip template first'); return; }
    await api.saveStudioClip(payload);
    st.editingClip = null;
    hooks.toast(`Saved clip: ${payload.name}`);
    rerender(true);
  });
  container.querySelectorAll('[data-sg-edit-clip]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = Number(btn.dataset.sgEditClip);
      st.editingClip = st.clips.find((c) => c.id === id) || null;
      rerender(false);
    });
  });
  container.querySelectorAll('[data-sg-del-clip]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = Number(btn.dataset.sgDelClip);
      if (!window.confirm('Delete this clip?')) return;
      await api.deleteStudioClip(id);
      hooks.toast('Deleted clip');
      rerender(true);
    });
  });
  container.querySelectorAll('[data-sg-apply-clip]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = Number(btn.dataset.sgApplyClip);
      const clip = st.clips.find((c) => c.id === id);
      if (clip && hooks.applyClipTemplate) hooks.applyClipTemplate(clip);
    });
  });

  // TOC & Semantics listeners
  container.querySelector('#sg-toc-depth')?.addEventListener('change', (e) => {
    st.tocDepth = Number(e.target.value) || 2;
    st.headings.forEach((h) => { h.include = h.level <= st.tocDepth; });
    rerender(false);
  });
  container.querySelector('#sg-toc-meta')?.addEventListener('change', (e) => {
    st.tocUpdateMeta = Boolean(e.target.checked);
  });
  container.querySelectorAll('[data-toc-chk]').forEach((chk) => {
    chk.addEventListener('change', () => {
      const idx = Number(chk.dataset.tocChk);
      if (st.headings[idx]) st.headings[idx].include = chk.checked;
    });
  });
  container.querySelector('#sg-toc-scan')?.addEventListener('click', async () => {
    st.headings = await api.scanBookHeadings().catch(() => []);
    st.tocResult = null;
    rerender(false);
  });
  container.querySelector('#sg-toc-build')?.addEventListener('click', async () => {
    try {
      st.tocResult = await api.rebuildBookTOC(st.headings, st.tocDepth, st.tocUpdateMeta);
      hooks.toast(`Rebuilt ${st.tocResult.navPath} & ${st.tocResult.ncxPath} (${st.tocResult.entriesCount} entries)!`);
      if (hooks.refreshProject) await hooks.refreshProject();
      rerender(false);
    } catch (err) { hooks.toast(`TOC rebuild failed: ${err}`); }
  });
  container.querySelector('#sg-sem-refresh')?.addEventListener('click', async () => {
    st.semantics = await api.listChapterSemantics().catch(() => []);
    rerender(false);
  });
  container.querySelectorAll('[data-sg-sem]').forEach((sel) => {
    sel.addEventListener('change', async () => {
      const fn = sel.dataset.sgSem;
      try {
        await api.setChapterSemantic(fn, sel.value);
        hooks.toast(`Updated EPUB semantic role for ${fn}: ${sel.value || '(none)'}`);
        if (hooks.refreshProject) await hooks.refreshProject();
      } catch (err) { hooks.toast(`Semantic update failed: ${err}`); }
    });
  });

  // Split & Merge listeners
  container.querySelector('#sg-split-now')?.addEventListener('click', () => {
    if (hooks.splitActiveChapter) hooks.splitActiveChapter();
  });
  container.querySelectorAll('[data-sg-mchk]').forEach((chk) => {
    chk.addEventListener('change', () => {
      const rel = chk.dataset.sgMchk;
      if (chk.checked) {
        if (!st.mergeSelected.includes(rel)) st.mergeSelected.push(rel);
      } else {
        st.mergeSelected = st.mergeSelected.filter((x) => x !== rel);
      }
      rerender(false);
    });
  });
  container.querySelector('#sg-merge-now')?.addEventListener('click', async () => {
    if (st.mergeSelected.length < 2) return;
    const target = st.mergeSelected[0];
    if (!window.confirm(`Merge ${st.mergeSelected.length} chapters into "${target}" and delete the ${st.mergeSelected.length - 1} merged source file(s)?`)) return;
    try {
      const res = await api.mergeChapters(st.mergeSelected);
      hooks.toast(`Merged ${res.mergedRelPaths.length} chapter(s) into ${res.targetRelPath}`);
      st.mergeSelected = [];
      if (hooks.refreshProject) await hooks.refreshProject();
      if (hooks.openFile) await hooks.openFile(res.targetRelPath);
      rerender(true);
    } catch (err) { hooks.toast(`Merge failed: ${err}`); }
  });
}

// Quick Clips Picker Modal (Ctrl+Alt+C) — summon right over the active XHTML/CSS editor!
export async function showQuickClipsModal({ openModal, closeModal, applyClipTemplate, openSigilClipsTab, toast }) {
  const clips = await api.listStudioClips().catch(() => []);
  const groups = Array.from(new Set(clips.map((c) => c.groupName || 'XHTML'))).sort();
  let filter = '';

  const renderBody = () => {
    const q = filter.trim().toLowerCase();
    const list = clips.filter((c) => !q || c.name.toLowerCase().includes(q) || c.groupName.toLowerCase().includes(q) || c.template.toLowerCase().includes(q));
    return `
      <div style="display:flex;gap:8px;align-items:center;margin-bottom:10px">
        <input type="text" id="qc-filter" value="${escapeHTML(filter)}" placeholder="Filter clips (small caps, french, newspaper, footnote, fleuron…)" style="flex:1;background:var(--bg-input);color:var(--fg);border:1px solid var(--border);border-radius:4px;padding:6px 9px;font-size:12.5px"/>
        <button type="button" class="small-btn" id="qc-manage">Manage Clips…</button>
      </div>
      <div style="max-height:380px;overflow:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:7px">
        ${list.map((c) => `
          <button type="button" class="ref-result-item" data-qc-id="${c.id}">
            <div class="ref-result-head">
              <strong>${escapeHTML(c.name)}</strong>
              <span class="ref-result-meta">${escapeHTML(c.groupName)}</span>
            </div>
            <div class="ref-result-sub" style="font-family:monospace;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escapeHTML(c.template)}</div>
          </button>
        `).join('') || `<div class="mini-card-sub">No matching clips (${groups.length} groups available).</div>`}
      </div>
    `;
  };

  openModal('📎 Quick Clips Palette (Wraps Editor Selection $1)', renderBody(), '');
  const wire = () => {
    const modal = document.getElementById('modal-body');
    if (!modal) return;
    const inp = modal.querySelector('#qc-filter');
    if (inp) {
      inp.focus();
      inp.setSelectionRange(inp.value.length, inp.value.length);
      inp.addEventListener('input', (e) => {
        filter = e.target.value;
        modal.innerHTML = renderBody();
        wire();
      });
    }
    modal.querySelector('#qc-manage')?.addEventListener('click', () => {
      closeModal();
      if (openSigilClipsTab) openSigilClipsTab();
    });
    modal.querySelectorAll('[data-qc-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const clip = clips.find((c) => c.id === Number(btn.dataset.qcId));
        closeModal();
        if (clip && applyClipTemplate) applyClipTemplate(clip);
        else if (toast) toast('Open an XHTML/CSS file first to insert a clip');
      });
    });
  };
  wire();
}
