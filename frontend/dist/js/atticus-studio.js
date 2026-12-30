// Atticus-Inspired Features (Handcrafted Clean CSS & XHTML — Zero Bloated Auto-Gen Soup!):
// 1. Print Interior @page Designer & Live Two-Page Recto/Verso Spread Preview (styles/print.css)
// 2. Writing Goals, Daily Streak Log & Chapter-by-Chapter Pacing Bar Chart (SQLite)
// 3. Inline Footnote -> Backmatter Endnotes Converter (Clean EPUB 3 Bidirectional Links)

import { api } from './api.js';
import { escapeHTML } from './editor.js';

const TRIM_PRESETS = [
  { id: '5x8',     label: '5 × 8 in (Motley Press Standard)',    w: '5in',   h: '8in',   ratio: 5 / 8 },
  { id: '5.25x8',  label: '5.25 × 8 in (US Digest Fiction)',     w: '5.25in', h: '8in',  ratio: 5.25 / 8 },
  { id: '5.5x8.5', label: '5.5 × 8.5 in (Half Letter / Digest)', w: '5.5in', h: '8.5in', ratio: 5.5 / 8.5 },
  { id: '6x9',     label: '6 × 9 in (US Trade / Non-Fiction)',   w: '6in',   h: '9in',   ratio: 6 / 9 },
  { id: 'bformat', label: '129 × 198 mm (UK B-Format Paperback)', w: '129mm', h: '198mm', ratio: 129 / 198 },
  { id: 'royal',   label: '156 × 234 mm (UK Royal Hardback)',    w: '156mm', h: '234mm', ratio: 156 / 234 },
  { id: 'a5',      label: '148 × 210 mm (ISO A5)',               w: '148mm', h: '210mm', ratio: 148 / 210 },
];

export function recommendedInsideGutter(estPages) {
  const p = Number(estPages) || 200;
  if (p < 150) return '0.625in';
  if (p <= 300) return '0.75in';
  if (p <= 500) return '0.875in';
  return '1.0in';
}

// Emits crisp, minimal, hand-crafted Paged Media CSS (zero machine boilerplate!).
export function generateCleanPrintCSS(cfg) {
  const trim = TRIM_PRESETS.find((t) => t.id === cfg.trimId) || TRIM_PRESETS[0];
  const inside = cfg.insideMargin || recommendedInsideGutter(cfg.estPages);
  const outside = cfg.outsideMargin || '0.6in';
  const top = cfg.topMargin || '0.7in';
  const bottom = cfg.bottomMargin || '0.75in';
  const versoHdr = (cfg.versoHeader || 'Author Name').replace(/"/g, '\\"');
  const rectoHdr = (cfg.rectoHeader || 'Book Title').replace(/"/g, '\\"');
  const bleedRule = cfg.bleed ? `\tbleed: 0.125in;\n\tmarks: crop cross;\n` : '';

  const pageNumPos = cfg.pageNumPos || 'bottom-center';
  const leftNumBox = pageNumPos === 'top-outer'
    ? `\t@top-left { content: counter(page); font-size: 8.5pt; }\n\t@top-center { content: "${versoHdr}"; font-size: 8.5pt; font-variant: small-caps; letter-spacing: 0.06em; }\n`
    : pageNumPos === 'bottom-outer'
      ? `\t@top-center { content: "${versoHdr}"; font-size: 8.5pt; font-variant: small-caps; letter-spacing: 0.06em; }\n\t@bottom-left { content: counter(page); font-size: 9pt; }\n`
      : `\t@top-center { content: "${versoHdr}"; font-size: 8.5pt; font-variant: small-caps; letter-spacing: 0.06em; }\n\t@bottom-center { content: counter(page); font-size: 9pt; }\n`;

  const rightNumBox = pageNumPos === 'top-outer'
    ? `\t@top-right { content: counter(page); font-size: 8.5pt; }\n\t@top-center { content: "${rectoHdr}"; font-size: 8.5pt; font-variant: small-caps; letter-spacing: 0.06em; }\n`
    : pageNumPos === 'bottom-outer'
      ? `\t@top-center { content: "${rectoHdr}"; font-size: 8.5pt; font-variant: small-caps; letter-spacing: 0.06em; }\n\t@bottom-right { content: counter(page); font-size: 9pt; }\n`
      : `\t@top-center { content: "${rectoHdr}"; font-size: 8.5pt; font-variant: small-caps; letter-spacing: 0.06em; }\n\t@bottom-center { content: counter(page); font-size: 9pt; }\n`;

  return `/* Print Interior Stylesheet (${trim.label}) */

@page {
\tsize: ${trim.w} ${trim.h};
${bleedRule}\tmargin-top: ${top};
\tmargin-bottom: ${bottom};
}

@page :left {
\tmargin-left: ${outside};
\tmargin-right: ${inside};
${leftNumBox}}

@page :right {
\tmargin-left: ${inside};
\tmargin-right: ${outside};
${rightNumBox}}

@page :first {
\t@top-left { content: none; }
\t@top-center { content: none; }
\t@top-right { content: none; }
}

@media print {
\tbody {
\t\tfont-size: ${cfg.printFontPt || 10.5}pt;
\t\tline-height: 1.42;
\t\torphans: 2;
\t\twidows: 2;
\t}

\th1, h2, h3 {
\t\tbreak-after: avoid;
\t\tpage-break-after: avoid;
\t}

\t.chapter-start {
\t\tbreak-before: ${cfg.rectoChapters ? 'right' : 'page'};
\t}
}`;
}

export function renderPrintInteriorView(st, activeProj) {
  if (!st.printCfg) {
    st.printCfg = {
      trimId: '5x8',
      estPages: 240,
      insideMargin: '0.75in',
      outsideMargin: '0.6in',
      topMargin: '0.7in',
      bottomMargin: '0.75in',
      printFontPt: 10.5,
      bleed: false,
      rectoChapters: true,
      versoHeader: 'Hal Motley',
      rectoHeader: 'The Dark Pillar',
      pageNumPos: 'bottom-center',
    };
  }
  const pc = st.printCfg;
  const trim = TRIM_PRESETS.find((t) => t.id === pc.trimId) || TRIM_PRESETS[0];
  const css = generateCleanPrintCSS(pc);

  return `
    <div style="display:grid;grid-template-columns:minmax(300px,1fr) minmax(360px,1.25fr);gap:14px;align-items:start">
      <div class="mini-card">
        <div class="mini-card-head">
          <strong>📖 Print Interior &amp; <code>@page</code> Designer</strong>
          <span class="lib-val-pill clean">Clean <code>styles/print.css</code></span>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px">
          <div class="field" style="grid-column:span 2"><label>Physical Trim Size</label>
            <select id="at-trim">
              ${TRIM_PRESETS.map((t) => `<option value="${t.id}" ${pc.trimId === t.id ? 'selected' : ''}>${escapeHTML(t.label)}</option>`).join('')}
            </select>
          </div>
          <div class="field"><label>Est. Page Count (Auto-Gutter)</label>
            <input type="number" id="at-pages" min="24" max="1200" step="10" value="${pc.estPages}"/>
          </div>
          <div class="field"><label>Print Body Font (pt)</label>
            <input type="number" id="at-pt" min="8" max="14" step="0.5" value="${pc.printFontPt}"/>
          </div>
          <div class="field"><label>Inside Gutter Margin</label>
            <input type="text" id="at-inside" value="${escapeHTML(pc.insideMargin)}"/>
          </div>
          <div class="field"><label>Outside Margin</label>
            <input type="text" id="at-outside" value="${escapeHTML(pc.outsideMargin)}"/>
          </div>
          <div class="field"><label>Verso Running Header (Left Page)</label>
            <input type="text" id="at-verso" value="${escapeHTML(pc.versoHeader)}"/>
          </div>
          <div class="field"><label>Recto Running Header (Right Page)</label>
            <input type="text" id="at-recto" value="${escapeHTML(pc.rectoHeader)}"/>
          </div>
          <div class="field" style="grid-column:span 2"><label>Page Number Placement</label>
            <select id="at-pnum">
              <option value="bottom-center" ${pc.pageNumPos === 'bottom-center' ? 'selected' : ''}>Bottom Centred (Classic Trade)</option>
              <option value="bottom-outer" ${pc.pageNumPos === 'bottom-outer' ? 'selected' : ''}>Bottom Outer Corners</option>
              <option value="top-outer" ${pc.pageNumPos === 'top-outer' ? 'selected' : ''}>Top Outer Corners (Beside Running Header)</option>
            </select>
          </div>
        </div>
        <label class="check-row" style="margin-top:6px"><input type="checkbox" id="at-recto-ch" ${pc.rectoChapters ? 'checked' : ''}/> Start new chapters on Recto (right-hand odd page)</label>
        <label class="check-row"><input type="checkbox" id="at-bleed" ${pc.bleed ? 'checked' : ''}/> Include 0.125 in full bleed &amp; crop marks</label>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">
          <button type="button" class="btn btn-primary" id="at-write-print" ${activeProj ? '' : 'disabled'}>💾 Write Clean styles/print.css</button>
          <button type="button" class="small-btn" id="at-copy-print">📋 Copy CSS</button>
        </div>
      </div>

      <div class="mini-card">
        <div class="mini-card-head">
          <strong>Live Two-Page Print Spread Preview (${escapeHTML(trim.w)} × ${escapeHTML(trim.h)})</strong>
          <span class="lib-val-pill muted">Verso (Even) | Gutter ${escapeHTML(pc.insideMargin)} | Recto (Odd)</span>
        </div>
        <div style="display:flex;justify-content:center;gap:2px;margin-top:10px;padding:16px;background:#2b2620;border-radius:6px">
          <!-- Verso (Left Page) -->
          <div style="width:210px;aspect-ratio:${trim.ratio.toFixed(3)};background:#faf6ee;color:#2b2118;padding:16px 24px 16px 14px;box-shadow:inset -10px 0 14px rgba(0,0,0,0.08);display:flex;flex-direction:column;justify-content:space-between;font-family:Literata,Georgia,serif">
            <div style="display:flex;justify-content:space-between;font-size:8.5px;letter-spacing:0.08em;text-transform:uppercase;color:#6e5b47">
              <span>${pc.pageNumPos === 'top-outer' ? '14' : ''}</span>
              <span>${escapeHTML(pc.versoHeader)}</span>
              <span></span>
            </div>
            <div style="font-size:9.5px;line-height:1.45;text-align:justify;flex:1;margin:10px 0">
              <p style="margin:0;text-indent:1.2em">The narrow lane was overgrown with honeysuckle, and Willard braked sharply as the old Ford came into view around the bend.</p>
              <p style="margin:4px 0 0;text-indent:1.2em">He had meant only to escape the hard streets of New York for an afternoon, yet Abbottsville felt strangely like a homecoming.</p>
            </div>
            <div style="display:flex;justify-content:${pc.pageNumPos === 'bottom-outer' ? 'flex-start' : 'center'};font-size:8.5px;color:#6e5b47">${pc.pageNumPos !== 'top-outer' ? '14' : ''}</div>
          </div>
          <!-- Recto (Right Page) -->
          <div style="width:210px;aspect-ratio:${trim.ratio.toFixed(3)};background:#faf6ee;color:#2b2118;padding:16px 14px 16px 24px;box-shadow:inset 10px 0 14px rgba(0,0,0,0.08);display:flex;flex-direction:column;justify-content:space-between;font-family:Literata,Georgia,serif">
            <div style="display:flex;justify-content:space-between;font-size:8.5px;letter-spacing:0.08em;text-transform:uppercase;color:#6e5b47">
              <span></span>
              <span>${escapeHTML(pc.rectoHeader)}</span>
              <span>${pc.pageNumPos === 'top-outer' ? '15' : ''}</span>
            </div>
            <div style="font-size:9.5px;line-height:1.45;text-align:justify;flex:1;margin:10px 0">
              <div style="text-align:center;font-weight:700;font-size:12px;margin:12px 0 8px;color:#463222">Chapter Two</div>
              <p style="margin:0">Later that evening on the porch rocker, while soap bubbles drifted across the lawn, Mr. Laycock spoke quietly of simpler times.</p>
            </div>
            <div style="display:flex;justify-content:${pc.pageNumPos === 'bottom-outer' ? 'flex-end' : 'center'};font-size:8.5px;color:#6e5b47">${pc.pageNumPos !== 'top-outer' ? '15' : ''}</div>
          </div>
        </div>
        <details style="margin-top:10px" open>
          <summary style="cursor:pointer;font-size:12px;color:var(--fg-muted)">Handcrafted <code>styles/print.css</code> (${css.split('\n').length} lines)</summary>
          <pre style="margin-top:6px;max-height:220px;overflow:auto;padding:8px;background:var(--bg-workbench);border:1px solid var(--border);border-radius:4px;font-size:11px">${escapeHTML(css)}</pre>
        </details>
      </div>
    </div>
  `;
}

function calcStreak(sessions) {
  if (!sessions || !sessions.length) return 0;
  const dates = new Set(sessions.filter((s) => s.wordsWritten > 0 || s.totalWords > 0).map((s) => s.sessionDate));
  let streak = 0;
  const d = new Date();
  for (let i = 0; i < 365; i++) {
    const key = d.toISOString().slice(0, 10);
    if (dates.has(key)) {
      streak++;
      d.setDate(d.getDate() - 1);
    } else if (i === 0) {
      d.setDate(d.getDate() - 1); // allow checking yesterday if not logged yet today
    } else {
      break;
    }
  }
  return streak;
}

export function renderWritingGoalsView(st, activeProj) {
  if (!activeProj) {
    return `<div class="mini-card"><strong>No Book Project Open</strong><p class="mini-card-sub" style="margin-top:6px">Open an EPUB project to track manuscript word-count goals, daily writing streaks, and Atticus-style chapter pacing.</p></div>`;
  }
  const goal = st.goal || { targetWords: 50000, dailyTarget: 1000, deadline: '' };
  const pace = st.pacing || { chapters: [], totalWords: 0, totalPages: 0, totalReadingMin: 0, avgWords: 0, maxWords: 1 };
  const sessions = st.sessions || [];
  const pct = Math.min(100, Math.round((pace.totalWords / Math.max(1, goal.targetWords)) * 100));
  const remaining = Math.max(0, goal.targetWords - pace.totalWords);
  const estDays = Math.ceil(remaining / Math.max(1, goal.dailyTarget));
  const streak = calcStreak(sessions);
  const maxBar = Math.max(1, pace.maxWords || 1);

  return `
    <div style="display:grid;grid-template-columns:1fr 1.2fr;gap:14px;align-items:start;margin-bottom:14px">
      <div class="mini-card">
        <div class="mini-card-head">
          <strong>🎯 Manuscript Word-Count Goal</strong>
          <span class="lib-val-pill clean">🔥 ${streak}-day streak</span>
        </div>
        <div style="margin:10px 0 6px;display:flex;justify-content:space-between;font-size:12.5px">
          <span><strong>${pace.totalWords.toLocaleString()}</strong> / ${goal.targetWords.toLocaleString()} words</span>
          <strong style="color:var(--accent)">${pct}%</strong>
        </div>
        <div style="height:10px;background:var(--bg-workbench);border:1px solid var(--border);border-radius:999px;overflow:hidden">
          <div style="height:100%;width:${pct}%;background:var(--accent);transition:width 0.25s"></div>
        </div>
        <div class="mini-card-sub" style="margin-top:6px">
          ~${pace.totalPages} print pages (250 wpp) · ~${pace.totalReadingMin} min read · ${remaining.toLocaleString()} words to go (${estDays} day(s) at ${goal.dailyTarget.toLocaleString()}/day)
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin-top:10px">
          <div class="field"><label>Target Words</label><input type="number" id="at-g-target" min="500" step="1000" value="${goal.targetWords}"/></div>
          <div class="field"><label>Daily Target</label><input type="number" id="at-g-daily" min="50" step="100" value="${goal.dailyTarget}"/></div>
          <div class="field"><label>Deadline</label><input type="date" id="at-g-dead" value="${escapeHTML(goal.deadline || '')}"/></div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">
          <button type="button" class="btn btn-primary" id="at-g-save">💾 Save Goal</button>
          <button type="button" class="small-btn" id="at-g-log">✓ Log Today’s Snapshot (${pace.totalWords.toLocaleString()} w)</button>
        </div>
      </div>

      <div class="mini-card">
        <div class="mini-card-head">
          <strong>📅 Recent Daily Writing Log (${sessions.length} session(s))</strong>
          <button type="button" class="small-btn" id="at-g-refresh">↻ Refresh Counts</button>
        </div>
        ${sessions.length ? `
          <div style="display:flex;align-items:flex-end;gap:5px;height:95px;margin-top:12px;padding:6px;background:var(--bg-workbench);border:1px solid var(--border);border-radius:5px">
            ${sessions.slice(0, 14).reverse().map((s) => {
              const h = Math.max(8, Math.min(80, Math.round((Math.max(s.wordsWritten, 50) / Math.max(goal.dailyTarget, 1)) * 70)));
              const met = s.wordsWritten >= goal.dailyTarget;
              return `<div title="${escapeHTML(s.sessionDate)}: +${s.wordsWritten.toLocaleString()} words (Total ${s.totalWords.toLocaleString()})" style="flex:1;display:flex;flex-direction:column;align-items:center;gap:3px">
                <div style="width:100%;max-width:22px;height:${h}px;border-radius:3px 3px 0 0;background:${met ? 'var(--success,#22c55e)' : 'var(--accent)'}"></div>
                <span style="font-size:9px;color:var(--fg-muted)">${escapeHTML(s.sessionDate.slice(5))}</span>
              </div>`;
            }).join('')}
          </div>
        ` : `<p class="mini-card-sub" style="margin-top:8px">Click <strong>Log Today’s Snapshot</strong> to start tracking daily word-count gains and streaks in SQLite.</p>`}
      </div>
    </div>

    <div class="mini-card">
      <div class="mini-card-head">
        <span><strong>📊 Atticus-Style Chapter Pacing Chart</strong> (${pace.chapters.length} chapters · Avg ${pace.avgWords.toLocaleString()} words/chapter)</span>
        <span class="mini-card-sub">Spot unusually thin or long chapters at a glance · Click any chapter to open</span>
      </div>
      <div style="display:flex;flex-direction:column;gap:6px;margin-top:10px">
        ${pace.chapters.map((ch) => {
          const wPct = Math.max(3, Math.round((ch.words / maxBar) * 100));
          const barCol = ch.paceStatus === 'long' ? 'var(--warning,#eab308)' : ch.paceStatus === 'thin' ? '#60a5fa' : 'var(--accent)';
          return `
            <div style="display:grid;grid-template-columns:190px 1fr 120px 70px;gap:8px;align-items:center">
              <button type="button" class="sv-chip" style="text-align:left;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" data-at-open="${escapeHTML(ch.relPath)}" title="Open ${escapeHTML(ch.relPath)}">${escapeHTML(ch.title)}</button>
              <div style="height:12px;background:var(--bg-workbench);border:1px solid var(--border);border-radius:4px;overflow:hidden">
                <div style="height:100%;width:${wPct}%;background:${barCol}"></div>
              </div>
              <span style="font-size:11.5px;text-align:right"><strong>${ch.words.toLocaleString()}</strong> w (${ch.estPages}p)</span>
              <span class="lib-val-pill ${ch.paceStatus === 'balanced' ? 'clean' : 'muted'}" style="text-align:center">${escapeHTML(ch.paceStatus)}</span>
            </div>
          `;
        }).join('') || '<div class="mini-card-sub">No XHTML chapters found in this project.</div>'}
      </div>
    </div>
  `;
}

export function renderEndnotesView(st, activeProj) {
  return `
    <div class="mini-card" style="margin-bottom:12px;border-left:3px solid var(--accent)">
      <div class="mini-card-head">
        <strong>📝 Clean EPUB 3 Inline Footnote → Backmatter Endnotes Converter</strong>
        <button type="button" class="btn btn-primary" id="at-conv-endnotes" ${activeProj ? '' : 'disabled'}>⚡ Consolidate Inline Footnotes Into endnotes.xhtml</button>
      </div>
      <p class="mini-card-sub" style="margin-top:6px">
        Scans every chapter in spine order for inline <code>&lt;aside epub:type="footnote" id="fn1"&gt;…&lt;/aside&gt;</code> blocks, moves them into a cleanly formatted, chapter-grouped <code>endnotes.xhtml</code> backmatter file, rewrites all <code>href="#fn1"</code> citations to <code>endnotes.xhtml#fn1</code>, and updates reciprocal return links (<code>chapter1.xhtml#fnref1</code>) automatically!
      </p>
      ${st.endnoteResult ? `
        <div class="mini-card-sub" style="margin-top:8px;color:var(--success,#22c55e)">
          ✓ Consolidated <strong>${st.endnoteResult.notesMoved}</strong> note(s) from ${st.endnoteResult.filesUpdated} chapter(s) into <code>${escapeHTML(st.endnoteResult.endnotesRelPath)}</code>!
        </div>
      ` : ''}
    </div>

    <div class="mini-card">
      <div class="mini-card-head">
        <strong>Clean EPUB 3 Footnote Pattern (Zero Bloat)</strong>
        <button type="button" class="small-btn" id="at-insert-fn-pair">Insert Sample Footnote Pair at Cursor</button>
      </div>
      <pre style="margin-top:8px;padding:8px;background:var(--bg-workbench);border:1px solid var(--border);border-radius:4px;font-size:11.5px;white-space:pre-wrap">${escapeHTML(`<p>In-text sentence with citation<sup><a epub:type="noteref" id="fnref1" href="#fn1">1</a></sup>.</p>
<aside epub:type="footnote" id="fn1">
\t<p class="footnote"><a href="#fnref1">1.</a> Clean note text with bidirectional backlink.</p>
</aside>`)}</pre>
    </div>
  `;
}

export function wireAtticusHandlers(container, st, hooks, rerender) {
  // Print @page handlers
  const pc = st.printCfg;
  if (pc) {
    container.querySelector('#at-trim')?.addEventListener('change', (e) => { pc.trimId = e.target.value; rerender(); });
    container.querySelector('#at-pages')?.addEventListener('change', (e) => {
      pc.estPages = Number(e.target.value) || 200;
      pc.insideMargin = recommendedInsideGutter(pc.estPages);
      rerender();
    });
    container.querySelector('#at-pt')?.addEventListener('change', (e) => { pc.printFontPt = Number(e.target.value) || 10.5; rerender(); });
    container.querySelector('#at-inside')?.addEventListener('change', (e) => { pc.insideMargin = e.target.value.trim() || '0.75in'; rerender(); });
    container.querySelector('#at-outside')?.addEventListener('change', (e) => { pc.outsideMargin = e.target.value.trim() || '0.6in'; rerender(); });
    container.querySelector('#at-verso')?.addEventListener('input', (e) => { pc.versoHeader = e.target.value; });
    container.querySelector('#at-verso')?.addEventListener('change', rerender);
    container.querySelector('#at-recto')?.addEventListener('input', (e) => { pc.rectoHeader = e.target.value; });
    container.querySelector('#at-recto')?.addEventListener('change', rerender);
    container.querySelector('#at-pnum')?.addEventListener('change', (e) => { pc.pageNumPos = e.target.value; rerender(); });
    container.querySelector('#at-recto-ch')?.addEventListener('change', (e) => { pc.rectoChapters = e.target.checked; rerender(); });
    container.querySelector('#at-bleed')?.addEventListener('change', (e) => { pc.bleed = e.target.checked; rerender(); });
    container.querySelector('#at-copy-print')?.addEventListener('click', () => {
      navigator.clipboard?.writeText(generateCleanPrintCSS(pc)).catch(() => {});
      hooks.toast('Copied clean print.css to clipboard');
    });
    container.querySelector('#at-write-print')?.addEventListener('click', async () => {
      try {
        const rel = await api.writeCleanPrintCSS(generateCleanPrintCSS(pc));
        hooks.toast(`Wrote clean print interior stylesheet: ${rel}`);
        if (hooks.refreshProject) await hooks.refreshProject();
        if (hooks.openFile) await hooks.openFile(rel);
      } catch (err) { hooks.toast(`Write print.css failed: ${err}`); }
    });
  }

  // Writing Goals & Pacing handlers
  container.querySelector('#at-g-save')?.addEventListener('click', async () => {
    try {
      st.goal = await api.saveWritingGoal({
        projectPath: hooks.getProjectPath ? hooks.getProjectPath() : '',
        targetWords: Number(container.querySelector('#at-g-target')?.value) || 50000,
        dailyTarget: Number(container.querySelector('#at-g-daily')?.value) || 1000,
        deadline: container.querySelector('#at-g-dead')?.value || '',
        notes: '',
      });
      hooks.toast('Saved manuscript writing goal to studio.db');
      rerender();
    } catch (err) { hooks.toast(`Save goal failed: ${err}`); }
  });
  container.querySelector('#at-g-log')?.addEventListener('click', async () => {
    try {
      const total = st.pacing?.totalWords || 0;
      await api.logWritingSession(total, 0);
      st.sessions = await api.listWritingSessions(30).catch(() => []);
      hooks.toast(`Logged today’s snapshot (${total.toLocaleString()} words)`);
      rerender();
    } catch (err) { hooks.toast(`Log session failed: ${err}`); }
  });
  container.querySelector('#at-g-refresh')?.addEventListener('click', () => {
    st.atticusLoaded = false;
    rerender();
  });
  container.querySelectorAll('[data-at-open]').forEach((b) => {
    b.addEventListener('click', () => hooks.openFile && hooks.openFile(b.dataset.atOpen));
  });

  // Endnotes handlers
  container.querySelector('#at-conv-endnotes')?.addEventListener('click', async () => {
    if (!window.confirm('Consolidate all inline <aside epub:type="footnote"> notes into backmatter endnotes.xhtml?')) return;
    try {
      st.endnoteResult = await api.convertFootnotesToEndnotes('endnotes.xhtml');
      hooks.toast(`Moved ${st.endnoteResult.notesMoved} footnote(s) into ${st.endnoteResult.endnotesRelPath}`);
      if (hooks.refreshProject) await hooks.refreshProject();
      if (hooks.openFile) await hooks.openFile(st.endnoteResult.endnotesRelPath);
      rerender();
    } catch (err) { hooks.toast(`Convert failed: ${err}`); }
  });
  container.querySelector('#at-insert-fn-pair')?.addEventListener('click', () => {
    if (hooks.insertBlockXHTML) {
      hooks.insertBlockXHTML('EPUB 3 Footnote Pair', `<sup><a epub:type="noteref" id="fnref1" href="#fn1">1</a></sup>\n<aside epub:type="footnote" id="fn1">\n\t<p class="footnote"><a href="#fnref1">1.</a> Note text here.</p>\n</aside>`);
    }
  });
}
