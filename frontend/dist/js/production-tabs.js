// Wave C Production Suite Tabs:
// 1. Multi-Language Dictionaries & Esperanto 101 (+ EPUB Corpus Vocabulary Importer)
// 2. PDF Toolkit (Extract Text, Merge, Split, Compress, AES-256 Encrypt, Markdown->PDF, Pure-Go E-Sign Proof)
// 3. Scan & OCR (ABBYY FineReader / NAPS2 Acquire & Proof + Tesseract OCR -> EPUB 3 XHTML)
// 4. Git / GitHub SCM (Replacing GitHub Desktop: Status, Stage, Diff, Commit, Branches, Pull/Push, Log)
// 5. ONIX for Books 3.0 Generator & Trade Validator
// 6. Business Management CRM (1-Page Marketing Plan, ITILv5 Service/Request Catalog, Cyber Essentials / ISO 9001)

import { api } from './api.js';
import { escapeHTML, renderMarkdownToHTML, fixBookTypography } from './editor.js';
import { renderOCRLangOptionsHTML, renderOCREditorBarHTML, wireOCREditorArea } from './ocr-editor-bar.js';

function fmtSize(n) {
  if (!n) return '0 B';
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  if (n < 1024 * 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(2)} MB`;
  return `${(n / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

// =============================================================================
// 1. MULTI-LANGUAGE DICTIONARIES & ESPERANTO 101
// =============================================================================
const ESPERANTO_16_RULES = [
  ['1. Article', 'Only one definite article: la (invariable for gender, number, and case). No indefinite article.'],
  ['2. Nouns', 'All nouns end in -o. Plural adds -j (-oj). Accusative adds -n (-on, -ojn).'],
  ['3. Adjectives', 'All adjectives end in -a and agree with their noun in number and case (-aj, -an, -ajn).'],
  ['4. Numerals', 'Cardinal: unu, du, tri, kvar, kvin, ses, sep, ok, naŭ, dek, cent, mil. Ordinals add -a (unua).'],
  ['5. Pronouns', 'mi, vi, li, ŝi, ĝi, si, ni, ili, oni. Possessives add -a (mia, via).'],
  ['6. Verbs', 'Invariable for person/number: -i (infinitive), -as (present), -is (past), -os (future), -us (conditional), -u (imperative).'],
  ['7. Adverbs', 'Derived adverbs end in -e (rapide = quickly, bone = well).'],
  ['8. Prepositions', 'All prepositions govern the nominative case (al la domo), unless showing motion toward (-n).'],
  ['9. Phonetics', 'Strictly phonetic: every letter has one sound; 28 letters including ĉ, ĝ, ĥ, ĵ, ŝ, ŭ.'],
  ['10. Stress', 'Word stress ALWAYS falls on the second-to-last (penultimate) syllable (li-BRO, es-pe-RAN-to).'],
  ['11. Compounds', 'Compound words join roots with the main root last (vapor-ŝipo = steamship, vort-aro = dictionary).'],
  ['12. Negation', 'Only one negative per clause (mi nenion vidis = I saw nothing).'],
  ['13. Direction', 'Accusative -n indicates motion toward a destination (iri hejmen = to go home).'],
  ['14. Je', 'The universal preposition je is used when no other preposition fits clearly (je la tria horo).'],
  ['15. International Words', 'Common international roots enter directly with Esperanto spelling/endings (teatro, tipografio).'],
  ['16. Elision', 'The final -o of a noun or -a of la may be elided with an apostrophe in poetry (l’ esper’).'],
];

const EO_DEMO_WORDS = [
  'pomarbaro',
  'pomarbo',
  'ĉerizarbaro',
  'olivarbaro',
  'librovendejo',
  'malsanulejo',
  'ekmalfermiĝis',
  'ĉefredaktistino',
  'samideanoj',
  'senespereco',
  'panbakejo',
  'lernejestro',
  'mangxocxambro',
  'skribtablo',
];

function renderEOAnalysisCard(an) {
  if (!an || (!an.recognized && !an.partial)) return '';
  const modeLabel = {
    exact: 'Exact Vortaro',
    correlative: 'Correlative',
    agglutinated: 'Predictive Agglutination',
    affixed: 'Predictive Affix Analysis',
    partial: 'Partial Affix Prediction (Unknown Root)',
  }[an.mode] || an.mode;
  const pillClass = an.recognized ? 'clean' : 'warn';
  const chips = (an.morphemes || []).map((m, idx) => `
    ${idx > 0 ? '<span class="eo-morph-plus">+</span>' : ''}
    <div class="eo-morph-chip kind-${escapeHTML(m.kind)}">
      <span class="eo-m-kind">${escapeHTML(m.kind)}</span>
      <span class="eo-m-form">${escapeHTML(m.form)}</span>
      <span class="eo-m-gloss">${escapeHTML(m.gloss)}</span>
    </div>
  `).join('');

  return `
    <div class="eo-analyzer-card">
      <div class="mini-card-head" style="gap:8px;flex-wrap:wrap">
        <div style="display:flex;align-items:baseline;gap:8px;flex-wrap:wrap">
          <strong style="font-size:17px">${escapeHTML(an.normalized)}</strong>
          <span class="lib-val-pill muted">${escapeHTML(an.partOfSpeech || 'word')}</span>
          <span class="lib-val-pill ${pillClass}">★ ${escapeHTML(modeLabel)}</span>
          ${an.unuaLibro ? '<span class="lib-val-pill clean" title="Original L. L. Zamenhof 1887 Unua Libro Vortaro">★ Unua Libro (1887)</span>' : ''}
          ${an.universalaVortaro ? '<span class="lib-val-pill muted" title="Official 1905 Fundamento Universala Vortaro">🏛 UV 1905</span>' : ''}
          ${(an.category === 'modern' || an.category === 'phrase') ? '<span class="lib-val-pill clean" title="Modern Esperanto vocabulary or phrase">💬 Modern / Phrase</span>' : ''}
        </div>
        <button type="button" class="small-btn" id="eo-save-predicted" title="Save this predicted Esperanto word into your SQLite Vortaro">+ Save to SQLite Vortaro</button>
      </div>
      <div style="font-size:14.5px;font-weight:600;margin-top:6px;line-height:1.45">${escapeHTML(an.predicted)}</div>
      <div class="eo-morph-strip">${chips}</div>
      <div class="mini-card-sub">
        <strong>Breakdown:</strong> <code>${escapeHTML(an.breakdown)}</code>
        ${an.grammarNote ? ` · <strong>Grammar:</strong> ${escapeHTML(an.grammarNote)}` : ''}
      </div>
    </div>
  `;
}

export async function renderDictionariesTab(container, tab, hooks) {
  if (!tab.dictState) {
    tab.dictState = {
      sub: 'lexicon',
      lang: 'all',
      query: '',
      items: [],
      eoWord: 'pomarbaro',
      eoAnalysis: null,
      eoCatalog: null,
      koineQuery: '',
      koineItems: [],
      copticQuery: '',
      copticItems: [],
      webQuery: 'Judges 5:25',
      webTestament: 'ALL',
      webBook: 'Genesis',
      webChapter: 1,
      webBooks: [],
      webVerses: [],
      websterQuery: '',
      websterAlpha: '',
      websterItems: [],
      websterTotal: 0,
      projQuery: '',
      projItems: [],
      customQuery: '',
      customItems: [],
      harvestReport: null,
      harvestSelected: {},
      harvestFilter: 'all',
      harvestBusy: false,
      loaded: false,
    };
  }
  const st = tab.dictState;
  if (!st.loaded) {
    try {
      const [items, cat, koineItems, copticItems, projItems, customItems, webBooks, webVerses, websterItems, websterTotal] = await Promise.all([
        st.sub === 'lexicon' || st.sub === 'eo-vortaro' ? api.searchDictionary(st.lang, st.query).catch(() => []) : Promise.resolve(st.items || []),
        st.eoCatalog ? Promise.resolve(st.eoCatalog) : api.getEsperantoAffixCatalog().catch(() => null),
        st.sub === 'koine' || !st.koineItems?.length ? api.searchKoineLexicon(st.koineQuery || '').catch(() => []) : Promise.resolve(st.koineItems),
        st.sub === 'coptic' || !st.copticItems?.length ? api.searchCopticLexicon(st.copticQuery || '').catch(() => []) : Promise.resolve(st.copticItems),
        st.sub === 'project' ? api.listProjectDictionary(st.projQuery || '').catch(() => []) : Promise.resolve(st.projItems || []),
        st.sub === 'custom' ? api.listUserCustomDict(st.customQuery || '').catch(() => []) : Promise.resolve(st.customItems || []),
        st.sub === 'web-bible' && !(st.webBooks && st.webBooks.length) ? api.listWEBBooks().catch(() => []) : Promise.resolve(st.webBooks || []),
        st.sub === 'web-bible'
          ? ((st.webQuery || '').trim()
            ? api.searchWEBBible(st.webQuery.trim(), st.webTestament === 'ALL' ? '' : st.webTestament, 100).catch(() => [])
            : api.getWEBChapter(st.webBook || 'Genesis', st.webChapter || 1).catch(() => []))
          : Promise.resolve(st.webVerses || []),
        st.sub === 'webster'
          ? api.searchWebsterDict((st.websterQuery || '').trim() || (st.websterAlpha ? `alpha:${st.websterAlpha}` : ''), 80).catch(() => [])
          : Promise.resolve(st.websterItems || []),
        st.sub === 'webster' && !st.websterTotal ? api.websterWordCount().catch(() => 0) : Promise.resolve(st.websterTotal || 0),
      ]);
      st.items = items || [];
      if (cat) st.eoCatalog = cat;
      st.koineItems = koineItems || [];
      st.copticItems = copticItems || [];
      st.projItems = projItems || [];
      st.customItems = customItems || [];
      st.webBooks = webBooks || [];
      st.webVerses = webVerses || [];
      st.websterItems = websterItems || [];
      if (websterTotal) st.websterTotal = websterTotal;
      const probe = (st.sub === 'eo-vortaro' ? st.eoWord : st.query).trim();
      if (probe && !/\s/.test(probe) && (st.sub === 'eo-vortaro' || st.lang === 'eo' || st.lang === 'all')) {
        st.eoAnalysis = await api.analyzeEsperantoWord(probe).catch(() => null);
      } else {
        st.eoAnalysis = null;
      }
      st.loaded = true;
    } catch (_) {
      st.items = [];
    }
  }

  const rootTotal = st.eoCatalog?.rootCount || 500;
  const prefCount = (st.eoCatalog?.officialPrefixes?.length || 10) + (st.eoCatalog?.compoundPrefixes?.length || 30);
  const sufCount = st.eoCatalog?.officialSuffixes?.length || 38;
  const activeProjPath = hooks.getProjectPath ? hooks.getProjectPath() : '';

  const renderHarvestPanel = () => {
    const rep = st.harvestReport;
    if (!rep) return '';
    const cands = (rep.candidates || []).filter((c) => {
      if (st.harvestFilter === 'safe') return c.status === 'safe';
      if (st.harvestFilter === 'suspect') return c.status !== 'safe';
      if (st.harvestFilter === 'proper') return c.isProperNoun;
      return true;
    });
    const selectedKeys = Object.keys(st.harvestSelected || {}).filter((k) => st.harvestSelected[k]);
    return `
      <div class="mini-card" style="margin-bottom:14px;border-left:3px solid var(--accent)">
        <div class="mini-card-head" style="flex-wrap:wrap;gap:6px">
          <span><strong>Typo-Guarded Project Vocabulary Review</strong> — ${rep.filesScanned} XHTML/HTML file(s) scanned</span>
          <div style="display:flex;gap:5px;flex-wrap:wrap;align-items:center">
            <span class="lib-val-pill clean">✓ ${rep.safeCount} Safe (auto-checked)</span>
            <span class="lib-val-pill warn">⚠ ${rep.suspectCount} Possible Typos / 1× Hapax (unchecked)</span>
            <span class="lib-val-pill muted">${rep.alreadyKnown} Already Known</span>
            <button type="button" class="small-btn" id="pj-close-review">Dismiss</button>
          </div>
        </div>
        <p class="mini-card-sub" style="margin:4px 0 8px">
          How Typo-Guard protects your dictionary: consistent proper nouns (≥2×) &amp; recurring terms (≥3×) are pre-checked as <strong>Safe</strong>, while single-occurrence words (1× hapax), Damerau-Levenshtein near-misses (e.g. <code>recieve → receive</code>), triple letters, and Shift-key slips (<code>THis</code>) are left <strong>unchecked</strong> so you can click <strong>Jump &amp; Fix</strong> instead of accidentally saving a typo.
        </p>
        <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;justify-content:space-between;margin-bottom:8px">
          <div class="seg-group">
            <button class="seg-btn ${st.harvestFilter === 'all' ? 'active' : ''}" data-hf="all">All Unknown (${(rep.candidates || []).length})</button>
            <button class="seg-btn ${st.harvestFilter === 'safe' ? 'active' : ''}" data-hf="safe">✓ Safe (${rep.safeCount})</button>
            <button class="seg-btn ${st.harvestFilter === 'suspect' ? 'active' : ''}" data-hf="suspect">⚠ Typo Suspects (${rep.suspectCount})</button>
            <button class="seg-btn ${st.harvestFilter === 'proper' ? 'active' : ''}" data-hf="proper">Proper Nouns</button>
          </div>
          <div style="display:flex;gap:5px;flex-wrap:wrap">
            <button type="button" class="small-btn" id="pj-sel-safe">Safe Only (Recommended)</button>
            <button type="button" class="small-btn" id="pj-sel-all">Select All</button>
            <button type="button" class="small-btn" id="pj-sel-none">Clear</button>
            <button type="button" class="btn btn-primary" style="padding:3px 9px" id="pj-commit-proj" ${selectedKeys.length ? '' : 'disabled'}>+ Save ${selectedKeys.length} to Project Dictionary</button>
            <button type="button" class="small-btn" id="pj-commit-global" ${selectedKeys.length ? '' : 'disabled'}>Save to Global…</button>
          </div>
        </div>
        ${cands.length ? `
          <div style="max-height:360px;overflow:auto;display:flex;flex-direction:column;gap:5px">
            ${cands.map((c) => {
              const checked = Boolean(st.harvestSelected[c.lower]);
              const isSafe = c.status === 'safe';
              return `
                <div style="display:flex;gap:8px;align-items:flex-start;padding:6px 8px;border:1px solid var(--border);border-radius:4px;background:${isSafe ? 'var(--bg-elev)' : 'rgba(245,158,11,0.06)'}">
                  <input type="checkbox" data-hchk="${escapeHTML(c.lower)}" ${checked ? 'checked' : ''} style="margin-top:3px"/>
                  <div style="flex:1;min-width:0">
                    <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
                      <strong style="font-size:13px">${escapeHTML(c.word)}</strong>
                      <span class="lib-val-pill muted">×${c.count}</span>
                      <span class="lib-val-pill ${isSafe ? 'clean' : 'warn'}">${isSafe ? (c.isProperNoun ? '✓ Proper Noun' : '✓ Recurring') : (c.suggestion ? `⚠ Near "${escapeHTML(c.suggestion)}"` : '⚠ Review')}</span>
                      <span class="mini-card-sub">${escapeHTML(c.reason)}</span>
                    </div>
                    ${c.context ? `<div class="mini-card-sub" style="margin-top:2px;font-style:italic">${escapeHTML(c.context)}</div>` : ''}
                  </div>
                  ${c.firstFile ? `<button type="button" class="small-btn" data-hjump="${escapeHTML(c.firstFile)}" data-hline="${c.firstLine || 1}" title="Open ${escapeHTML(c.firstFile)} at line ${c.firstLine || 1} to inspect or fix">Jump &amp; Fix (${escapeHTML(c.firstFile.split('/').pop())}:${c.firstLine || 1})</button>` : ''}
                </div>
              `;
            }).join('')}
          </div>
        ` : '<div class="mini-card-sub">No words match this filter — your manuscript looks squeaky clean!</div>'}
      </div>
    `;
  };

  container.className = 'special-tab-view reader-shell';
  container.innerHTML = `
    <div class="reader-toolbar">
      <div class="reader-tb-group" style="flex-wrap:wrap">
        <span class="reader-book-title">Dictionaries · Koine &amp; Coptic SQLite · Project Vocab</span>
        <div class="seg-group">
          <button class="seg-btn ${st.sub === 'lexicon' ? 'active' : ''}" data-ds="lexicon">Dictionaries (${st.items.length})</button>
          <button class="seg-btn ${st.sub === 'webster' ? 'active' : ''}" data-ds="webster">📚 English Dict (129k)</button>
          <button class="seg-btn ${st.sub === 'project' ? 'active' : ''}" data-ds="project">📖 Project Dict (${st.projItems.length})</button>
          <button class="seg-btn ${st.sub === 'custom' ? 'active' : ''}" data-ds="custom">✎ Custom Dict (SQLite · ${st.customItems.length})</button>
          <button class="seg-btn ${st.sub === 'koine' ? 'active' : ''}" data-ds="koine">☧ Koine Greek (${st.koineItems.length})</button>
          <button class="seg-btn ${st.sub === 'coptic' ? 'active' : ''}" data-ds="coptic">Ⲁ Coptic (${st.copticItems.length})</button>
          <button class="seg-btn ${st.sub === 'web-bible' ? 'active' : ''}" data-ds="web-bible">📜 WEB Bible (PD)</button>
          <button class="seg-btn ${st.sub === 'eo-vortaro' ? 'active' : ''}" data-ds="eo-vortaro">★ Esperanto Vortaro</button>
          <button class="seg-btn ${st.sub === 'eo101' ? 'active' : ''}" data-ds="eo101">Esperanto 101</button>
          <button class="seg-btn ${st.sub === 'guides' ? 'active' : ''}" data-ds="guides">Tools</button>
        </div>
      </div>
      <div class="reader-tb-group">
        <button type="button" class="btn btn-primary" style="padding:3px 9px" id="dc-harvest-project" title="Scan active EPUB project with Typo-Guard review to add words at project level">📖 Index Project Words…</button>
        <button type="button" class="small-btn" id="dc-import-library" title="Extract unique words from every EPUB in your EPUB Library into the SQLite dictionary">📚 Index Library EPUBs</button>
        <button type="button" class="small-btn" id="dc-import-epub" title="Scan an EPUB collection folder into your SQLite studio dictionary">+ Scan Folder…</button>
        <button type="button" class="small-btn" id="dc-add-word">+ Add Word</button>
      </div>
    </div>

    ${st.sub === 'lexicon' ? `
      <div class="reader-device-bar">
        <div class="reader-tb-group">
          <select id="dc-lang" class="reader-select">
            <option value="all" ${st.lang === 'all' ? 'selected' : ''}>All Languages</option>
            <option value="en-gb" ${st.lang === 'en-gb' ? 'selected' : ''}>UK English (en-GB)</option>
            <option value="en-us" ${st.lang === 'en-us' ? 'selected' : ''}>US English (en-US)</option>
            <option value="en" ${st.lang === 'en' ? 'selected' : ''}>English Publishing Core</option>
            <option value="eo" ${st.lang === 'eo' ? 'selected' : ''}>Esperanto (Full Vortaro + Predictor)</option>
            <option value="eo-1887" ${st.lang === 'eo-1887' ? 'selected' : ''}>★ Esperanto — Original Unua Libro (1887)</option>
            <option value="eo-1905" ${st.lang === 'eo-1905' ? 'selected' : ''}>🏛 Esperanto — Complete Universala Vortaro (1905)</option>
            <option value="eo-modern" ${st.lang === 'eo-modern' ? 'selected' : ''}>💬 Esperanto — Modern Words &amp; Phrases</option>
            <option value="grc" ${st.lang === 'grc' ? 'selected' : ''}>Koine / Polytonic Greek (SQLite + Bible Refs)</option>
            <option value="cop" ${st.lang === 'cop' ? 'selected' : ''}>Coptic Greek (SQLite Sahidic/Bohairic)</option>
            <option value="el" ${st.lang === 'el' ? 'selected' : ''}>Modern Greek (Monotonic)</option>
            <option value="fr" ${st.lang === 'fr' ? 'selected' : ''}>French (Français)</option>
            <option value="de" ${st.lang === 'de' ? 'selected' : ''}>German (Deutsch)</option>
            <option value="es-es" ${st.lang === 'es-es' ? 'selected' : ''}>Spanish — Castilian / Spain (es-ES)</option>
            <option value="es-419" ${st.lang === 'es-419' ? 'selected' : ''}>Spanish — Latin America (es-419)</option>
            <option value="es" ${st.lang === 'es' ? 'selected' : ''}>Spanish (Español · All)</option>
            <option value="it" ${st.lang === 'it' ? 'selected' : ''}>Italian (Italiano)</option>
            <option value="pt" ${st.lang === 'pt' ? 'selected' : ''}>Portuguese (Português · PT / BR)</option>
            <option value="ru" ${st.lang === 'ru' ? 'selected' : ''}>Russian (Русский · ru)</option>
          </select>
          <input type="text" id="dc-search" value="${escapeHTML(st.query)}" placeholder="Search words, English gloss, Koine (pneuma/πνεῦμα), Coptic (noute), or Esperanto…" style="width:340px;background:var(--bg-input);color:var(--fg-strong);border:1px solid var(--border-strong);border-radius:4px;padding:3px 8px;font-size:12px"/>
        </div>
        <span class="mini-card-sub">Supports Koine + Coptic SQLite, Unicode, X/H-system Esperanto &amp; live agglutination</span>
      </div>
      <div class="lib-grid-scroll">
        ${(st.lang === 'eo' || st.lang === 'all') && st.query.trim() && st.eoAnalysis && (st.eoAnalysis.recognized || st.eoAnalysis.partial) && (st.eoAnalysis.mode === 'agglutinated' || st.eoAnalysis.mode === 'affixed' || st.lang === 'eo')
          ? renderEOAnalysisCard(st.eoAnalysis)
          : ''}
        <div class="css-ref-grid">
          ${st.items.map((it) => `
            <div class="mini-card css-ref-card">
              <div>
                <div class="mini-card-head">
                  <strong style="font-size:14px">${escapeHTML(it.word)}</strong>
                  <span style="display:flex;gap:4px;align-items:center;flex-wrap:wrap">
                    ${it.unuaLibro ? '<span class="lib-val-pill clean" title="Original 1887 Zamenhof Unua Libro Vortaro">★ Unua Libro (1887)</span>' : ''}
                    ${it.universalaVortaro ? '<span class="lib-val-pill muted" title="Official 1905 Fundamento Universala Vortaro">🏛 UV 1905</span>' : ''}
                    ${(it.category === 'modern' || it.category === 'phrase') ? '<span class="lib-val-pill clean" title="Modern Esperanto / Phrase">💬 Modern</span>' : ''}
                    <span class="lib-val-pill muted">${escapeHTML(it.language)} · ${escapeHTML(it.partOfSpeech)}</span>
                  </span>
                </div>
                <div style="font-size:12.5px;line-height:1.5;margin-top:4px">${escapeHTML(it.definition)}</div>
              </div>
              ${it.variant ? `<div class="mini-card-sub" style="margin-top:6px;color:var(--accent)">${escapeHTML(it.variant)}</div>` : ''}
            </div>
          `).join('') || '<div class="mini-card-sub">No matching dictionary entries.</div>'}
        </div>
      </div>
    ` : st.sub === 'project' ? `
      <div class="reader-device-bar">
        <div class="reader-tb-group" style="flex-wrap:wrap">
          <span class="lib-val-pill ${activeProjPath ? 'clean' : 'warn'}">${activeProjPath ? `Project: ${escapeHTML(activeProjPath.split(/[\\/]/).pop())}` : 'No EPUB Project Open'}</span>
          <input type="text" id="pj-search" value="${escapeHTML(st.projQuery || '')}" placeholder="Filter project dictionary words…" style="width:240px;background:var(--bg-input);color:var(--fg-strong);border:1px solid var(--border-strong);border-radius:4px;padding:3px 8px;font-size:12px"/>
          <button type="button" class="btn btn-primary" style="padding:3px 9px" id="pj-run-harvest" ${!activeProjPath || st.harvestBusy ? 'disabled' : ''}>${st.harvestBusy ? 'Scanning XHTML…' : '🔍 Scan Project with Typo-Guard'}</button>
          <button type="button" class="small-btn" id="pj-add-word" ${!activeProjPath ? 'disabled' : ''}>+ Add Project Word</button>
          ${st.projItems.length ? `<button type="button" class="small-btn" style="color:var(--error)" id="pj-clear-all">Clear Project Dict</button>` : ''}
        </div>
        <span class="mini-card-sub">Scoped ONLY to this EPUB project in SQLite (<code>project_dictionary</code>)</span>
      </div>
      <div class="lib-grid-scroll">
        ${renderHarvestPanel()}
        <div class="mini-card-head" style="margin-bottom:8px">
          <span>Saved Project-Level Dictionary (${st.projItems.length} word${st.projItems.length === 1 ? '' : 's'})</span>
          <span class="mini-card-sub">Automatically checked first on word lookup for this book</span>
        </div>
        <div class="css-ref-grid">
          ${st.projItems.map((p) => `
            <div class="mini-card css-ref-card">
              <div>
                <div class="mini-card-head">
                  <strong style="font-size:14px">${escapeHTML(p.word)}</strong>
                  <span>
                    <span class="lib-val-pill muted">${escapeHTML(p.partOfSpeech || 'term')} · ×${p.occurrences || 1}</span>
                    <button type="button" class="icon-mini" style="color:var(--error)" data-del-pword="${p.id}" title="Remove from project dictionary">×</button>
                  </span>
                </div>
                <div style="font-size:12.5px;line-height:1.45;margin-top:4px">${escapeHTML(p.definition || 'Project vocabulary entry.')}</div>
              </div>
            </div>
          `).join('') || `<div class="mini-card"><div class="mini-card-sub">${activeProjPath ? 'No project-specific words saved yet. Click <strong>Scan Project with Typo-Guard</strong> above to harvest character names, place names, and terminology safely without indexing typos!' : 'Open an EPUB project folder first to build its project-level dictionary.'}</div></div>`}
        </div>
      </div>
    ` : st.sub === 'custom' ? `
      <div class="reader-device-bar">
        <div class="reader-tb-group" style="flex-wrap:wrap">
          <span class="lib-val-pill clean">SQLite Table: <code>user_custom_dictionary</code></span>
          <input type="text" id="ucd-search" value="${escapeHTML(st.customQuery || '')}" placeholder="Search your custom dictionary table…" style="width:260px;background:var(--bg-input);color:var(--fg-strong);border:1px solid var(--border-strong);border-radius:4px;padding:3px 8px;font-size:12px"/>
          <button type="button" class="btn btn-primary" style="padding:3px 9px" id="ucd-add-word">+ Add Custom Entry</button>
        </div>
        <span class="mini-card-sub">Separate user-managed SQLite table · Checked automatically during lookup &amp; spellcheck</span>
      </div>
      <div class="lib-grid-scroll">
        <div class="css-ref-grid">
          ${(st.customItems || []).map((it) => `
            <div class="mini-card css-ref-card">
              <div>
                <div class="mini-card-head">
                  <strong style="font-size:14px">${escapeHTML(it.displayWord || it.word)}</strong>
                  <span>
                    <span class="lib-val-pill muted">${escapeHTML(it.language || 'en')} · ${escapeHTML(it.partOfSpeech || 'n.')}</span>
                    <button type="button" class="icon-mini" style="color:var(--error)" data-del-ucd="${it.id}" title="Delete from user_custom_dictionary">×</button>
                  </span>
                </div>
                <div style="font-size:12.5px;line-height:1.45;margin-top:4px">${escapeHTML(it.definition || '')}</div>
                ${it.synonyms ? `<div class="mini-card-sub" style="margin-top:4px;color:var(--accent)">Syn: ${escapeHTML(it.synonyms)}</div>` : ''}
                ${it.notes ? `<div class="mini-card-sub" style="margin-top:3px">${escapeHTML(it.notes)}</div>` : ''}
              </div>
            </div>
          `).join('') || `<div class="mini-card"><div class="mini-card-sub">Your separate <code>user_custom_dictionary</code> SQLite table is empty. Add your own house-style terms, conlang vocabulary, or personal glossaries here — completely isolated from the built-in dictionaries and EPUB scans.</div></div>`}
        </div>
      </div>
    ` : st.sub === 'koine' ? `
      <div class="reader-device-bar">
        <div class="reader-tb-group" style="flex-wrap:wrap">
          <input type="text" id="kn-search" value="${escapeHTML(st.koineQuery || '')}" placeholder="Search Greek (πνεῦμα), transliteration (pneuma), Strong's (G4151), gloss, or Bible verse (John 3, Rom 8, LXX)…" style="width:420px;background:var(--bg-input);color:var(--fg-strong);border:1px solid var(--border-strong);border-radius:4px;padding:4px 9px;font-size:12.5px"/>
          <button type="button" class="btn btn-primary" style="padding:3px 9px" id="kn-add">+ Add Koine Term</button>
          ${st.koineQuery ? `<button type="button" class="small-btn" id="kn-clear">Clear</button>` : ''}
        </div>
        <span class="mini-card-sub">SQLite <code>koine_lexicon</code> · Polytonic + Transliterated + Strong’s + Bible Verse Cross-Refs</span>
      </div>
      <div class="lib-grid-scroll">
        <div style="display:flex;gap:5px;flex-wrap:wrap;margin-bottom:10px;align-items:center">
          <span class="mini-card-sub">Quick Cross-Ref Filters:</span>
          ${['pneuma', 'logos', 'agape', 'charis', 'pistis', 'metanoia', 'John 1', 'Rom 8', '1 Cor 13', 'LXX'].map((q) => `<button type="button" class="small-btn" data-kn-quick="${escapeHTML(q)}">${escapeHTML(q)}</button>`).join('')}
        </div>
        <div class="css-ref-grid">
          ${st.koineItems.map((k) => {
            const verses = (k.bibleVerses || '').split(';').map((v) => v.trim()).filter(Boolean);
            return `
              <div class="mini-card css-ref-card">
                <div>
                  <div class="mini-card-head">
                    <span>
                      <strong style="font-size:16px;font-family:'Literata',Georgia,serif">${escapeHTML(k.greek)}</strong>
                      <span style="margin-left:6px;color:var(--accent);font-weight:600">${escapeHTML(k.transliteration)}</span>
                    </span>
                    <span style="display:flex;gap:4px;align-items:center">
                      ${k.strongs ? `<span class="lib-val-pill clean">${escapeHTML(k.strongs)}</span>` : ''}
                      ${k.ntOccurrences ? `<span class="lib-val-pill muted">×${k.ntOccurrences} NT</span>` : ''}
                      <span class="lib-val-pill muted">${escapeHTML(k.partOfSpeech)}</span>
                      <button type="button" class="icon-mini" style="color:var(--error)" data-del-koine="${k.id}" title="Delete Koine entry">×</button>
                    </span>
                  </div>
                  <div style="font-size:12.5px;line-height:1.5;margin-top:5px">${escapeHTML(k.definition)}</div>
                  ${verses.length ? `
                    <div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:7px;align-items:center">
                      <span class="mini-card-sub" style="font-weight:600">Bible Cross-Refs:</span>
                      ${verses.map((v) => `<button type="button" class="small-btn" style="padding:1px 6px;font-size:11px" data-kn-open-web="${escapeHTML(v.replace(/\s*\(LXX\)/i, '').trim())}" title="Read ${escapeHTML(v)} in offline World English Bible (WEB)">📜 ${escapeHTML(v)}</button>`).join('')}
                    </div>
                  ` : ''}
                  ${k.notes ? `<div class="mini-card-sub" style="margin-top:5px">${escapeHTML(k.notes)}</div>` : ''}
                </div>
              </div>
            `;
          }).join('') || '<div class="mini-card-sub">No Koine Greek entries matched that query.</div>'}
        </div>
      </div>
    ` : st.sub === 'coptic' ? `
      <div class="reader-device-bar">
        <div class="reader-tb-group" style="flex-wrap:wrap">
          <input type="text" id="cp-search" value="${escapeHTML(st.copticQuery || '')}" placeholder="Search Coptic Unicode (ⲛⲟⲩⲧⲉ, ϣⲁϫⲉ), transliteration (noute, shaje), dialect (Sahidic/Bohairic), or gloss…" style="width:420px;background:var(--bg-input);color:var(--fg-strong);border:1px solid var(--border-strong);border-radius:4px;padding:4px 9px;font-size:12.5px"/>
          <button type="button" class="btn btn-primary" style="padding:3px 9px" id="cp-add">+ Add Coptic Term</button>
          ${st.copticQuery ? `<button type="button" class="small-btn" id="cp-clear">Clear</button>` : ''}
        </div>
        <span class="mini-card-sub">SQLite <code>coptic_lexicon</code> · Unicode Coptic (U+2C80) + Demotic Letters + Sahidic/Bohairic</span>
      </div>
      <div class="lib-grid-scroll">
        <div style="display:flex;gap:5px;flex-wrap:wrap;margin-bottom:10px;align-items:center">
          <span class="mini-card-sub">Quick Filters:</span>
          ${['noute', 'shaje', 'pneuma', 'Sahidic', 'Bohairic', 'Egyptian', 'Greek'].map((q) => `<button type="button" class="small-btn" data-cp-quick="${escapeHTML(q)}">${escapeHTML(q)}</button>`).join('')}
        </div>
        <div class="css-ref-grid">
          ${st.copticItems.map((c) => `
            <div class="mini-card css-ref-card">
              <div>
                <div class="mini-card-head">
                  <span>
                    <strong style="font-size:17px">${escapeHTML(c.coptic)}</strong>
                    <span style="margin-left:6px;color:var(--accent);font-weight:600">${escapeHTML(c.transliteration)}</span>
                  </span>
                  <span style="display:flex;gap:4px;align-items:center">
                    <span class="lib-val-pill clean">${escapeHTML(c.dialect)}</span>
                    <span class="lib-val-pill ${String(c.origin || '').toLowerCase().includes('greek') ? 'warn' : 'muted'}">${escapeHTML(c.origin)}</span>
                    <button type="button" class="icon-mini" style="color:var(--error)" data-del-coptic="${c.id}" title="Delete Coptic entry">×</button>
                  </span>
                </div>
                <div style="font-size:12.5px;line-height:1.5;margin-top:5px">${escapeHTML(c.definition)}</div>
                ${c.bibleVerses ? `<div class="mini-card-sub" style="margin-top:5px"><strong>Refs:</strong> ${escapeHTML(c.bibleVerses)}</div>` : ''}
                ${c.notes ? `<div class="mini-card-sub" style="margin-top:3px">${escapeHTML(c.notes)}</div>` : ''}
              </div>
            </div>
          `).join('') || '<div class="mini-card-sub">No Coptic entries matched that query.</div>'}
        </div>
      </div>
    ` : st.sub === 'web-bible' ? `
      <div class="reader-device-bar">
        <div class="reader-tb-group" style="flex-wrap:wrap">
          <input type="text" id="wb-search" value="${escapeHTML(st.webQuery || '')}" placeholder="Search citation (Judges 5:25, John 3:5–8) or idiom (salt of the earth, jackals, sweet cane)…" style="width:360px;background:var(--bg-input);color:var(--fg-strong);border:1px solid var(--border-strong);border-radius:4px;padding:4px 9px;font-size:12.5px"/>
          <select id="wb-testament" class="reader-select">
            <option value="ALL" ${st.webTestament === 'ALL' ? 'selected' : ''}>All (OT + NT + DC)</option>
            <option value="OT" ${st.webTestament === 'OT' ? 'selected' : ''}>Old Testament (39)</option>
            <option value="NT" ${st.webTestament === 'NT' ? 'selected' : ''}>New Testament (27)</option>
            <option value="DC" ${st.webTestament === 'DC' ? 'selected' : ''}>Deuterocanon / Apocrypha (7)</option>
          </select>
          <select id="wb-book" class="reader-select">
            ${(st.webBooks || []).map((b) => `<option value="${escapeHTML(b.book)}" ${st.webBook === b.book ? 'selected' : ''}>${escapeHTML(b.book)} (${b.testament})</option>`).join('')}
          </select>
          <input type="number" id="wb-ch" min="1" max="150" value="${Number(st.webChapter) || 1}" style="width:62px;background:var(--bg-input);color:var(--fg-strong);border:1px solid var(--border-strong);border-radius:4px;padding:3px 6px;font-size:12px" title="Chapter number"/>
          <button type="button" class="small-btn" id="wb-read-ch">Read Chapter</button>
          ${st.webQuery ? `<button type="button" class="small-btn" id="wb-clear">Clear Search</button>` : ''}
        </div>
        <span class="mini-card-sub">World English Bible (WEB · Public Domain · 35,168 verses offline in SQLite)</span>
      </div>
      <div class="lib-grid-scroll">
        <div style="display:flex;gap:5px;flex-wrap:wrap;margin-bottom:10px;align-items:center">
          <span class="mini-card-sub">Scripture Cake &amp; Classic Quick Lookups:</span>
          ${['Judges 5:25', '1 Kings 4:22', 'Jeremiah 6:20', '1 Samuel 30:12', 'Nahum 3:12', 'Numbers 17:8', 'Proverbs 23:14', 'John 3:5–8', 'salt of the earth', 'jackals'].map((q) => `<button type="button" class="small-btn" data-wb-quick="${escapeHTML(q)}">${escapeHTML(q)}</button>`).join('')}
        </div>
        <div style="display:flex;flex-direction:column;gap:6px">
          ${(st.webVerses || []).map((v) => `
            <div class="mini-card" style="padding:8px 11px">
              <div class="mini-card-head">
                <span>
                  <strong style="color:#eab308">${escapeHTML(v.ref)}</strong>
                  <span class="lib-val-pill muted" style="margin-left:6px">WEB · ${escapeHTML(v.testament)}</span>
                </span>
                <button type="button" class="small-btn" data-wb-copy="${escapeHTML(`${v.ref} — “${v.text}” (WEB)`)}">📋 Copy Quote</button>
              </div>
              <div style="font-size:13.5px;line-height:1.58;margin-top:4px;font-family:'Literata',Georgia,serif">${escapeHTML(v.text)}</div>
            </div>
          `).join('') || '<div class="mini-card-sub">No matching verses found. Try a citation like <code>John 3:16</code> or phrase like <code>salt of the earth</code>.</div>'}
        </div>
      </div>
    ` : st.sub === 'eo-vortaro' ? `
      <div class="reader-device-bar">
        <div class="reader-tb-group" style="flex:1;flex-wrap:wrap">
          <strong style="font-size:12px">Predictive Word Analyzer:</strong>
          <input type="text" id="eo-probe" value="${escapeHTML(st.eoWord)}" placeholder="Type any Esperanto word or compound (e.g. pomarbaro, mangxocxambro, malblorgulo)…" style="width:340px;background:var(--bg-input);color:var(--fg-strong);border:1px solid var(--border-strong);border-radius:4px;padding:4px 9px;font-size:13px"/>
          <span class="mini-card-sub">${rootTotal}+ roots · ${prefCount} prefixes · ${sufCount} suffixes &amp; participles · 45 correlatives</span>
        </div>
      </div>
      <div class="lib-grid-scroll">
        <div style="display:flex;flex-wrap:wrap;gap:5px;margin-bottom:12px;align-items:center">
          <span class="mini-card-sub">Try agglutinated &amp; affixed words:</span>
          ${EO_DEMO_WORDS.map((w) => `<button type="button" class="small-btn" data-eo-demo="${escapeHTML(w)}">${escapeHTML(w)}</button>`).join('')}
        </div>
        ${st.eoAnalysis && (st.eoAnalysis.recognized || st.eoAnalysis.partial)
          ? renderEOAnalysisCard(st.eoAnalysis)
          : `<div class="mini-card" style="margin-bottom:12px"><div class="mini-card-sub">Enter any Esperanto word above (Unicode <code>ĉ ĝ ĥ ĵ ŝ ŭ</code>, X-system <code>cx gx hx jx sx ux</code>, or Fundamento H-system <code>ch gh hh jh sh</code>) to split prefixes, roots, linking vowels, suffixes, and grammatical endings automatically.</div></div>`}
        <div class="mini-card-head" style="margin:6px 0 8px">
          <span>Esperanto Vortaro Matches (${st.items.length})</span>
          <span class="mini-card-sub">Also works automatically when selecting Esperanto words inside EPUB &amp; PDF Readers</span>
        </div>
        <div class="css-ref-grid">
          ${st.items.map((it) => `
            <div class="mini-card css-ref-card">
              <div>
                <div class="mini-card-head">
                  <strong style="font-size:14px">${escapeHTML(it.word)}</strong>
                  <span style="display:flex;gap:4px;align-items:center;flex-wrap:wrap">
                    ${it.unuaLibro ? '<span class="lib-val-pill clean" title="Original 1887 Zamenhof Unua Libro Vortaro">★ Unua Libro (1887)</span>' : ''}
                    <span class="lib-val-pill muted">${escapeHTML(it.partOfSpeech)}</span>
                  </span>
                </div>
                <div style="font-size:12.5px;line-height:1.5;margin-top:4px">${escapeHTML(it.definition)}</div>
              </div>
              ${it.variant ? `<div class="mini-card-sub" style="margin-top:6px;color:var(--accent)">${escapeHTML(it.variant)}</div>` : ''}
            </div>
          `).join('')}
        </div>
      </div>
    ` : st.sub === 'webster' ? `
      <div class="lib-grid-scroll">
        <div class="mini-card" style="margin-bottom:14px">
          <div class="mini-card-head" style="flex-wrap:wrap;gap:6px">
            <span><strong>Modern English Dictionary (OEWN 2026 + Concise Webster 1913)</strong> — Offline SQLite</span>
            <span class="lib-val-pill clean">${(st.websterTotal || 131491).toLocaleString()} Headwords · A–Z Browse</span>
          </div>
          <p class="mini-card-sub" style="margin:4px 0 8px">Crisp, debulked modern English definitions with UK/US IPA pronunciations (Open English WordNet 2026) plus concise literary/historical fallbacks (simplified Webster 1913) — backing every hover overlay in the Editor, Previewer, EPUB Reader &amp; PDF Reader. Leave the search blank or pick a letter below to browse consistently <strong>A–Z</strong>.</p>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
            <input type="text" id="wb-dict-search" value="${escapeHTML(st.websterQuery || '')}" placeholder="Search any English word, chemistry term, Pokédex entry, acronym… (blank = A–Z)" style="flex:1;min-width:240px;background:var(--bg-input);color:var(--fg);border:1px solid var(--border);border-radius:4px;padding:6px 10px;font-size:13px"/>
            <button type="button" class="small-btn" id="wb-dict-clear">Clear (A–Z)</button>
          </div>
          <div class="alpha-bar" style="margin-top:8px;margin-bottom:4px" role="navigation" aria-label="Dictionary A to Z index">
            <button type="button" class="alpha-btn ${!(st.websterQuery || '').trim() && !st.websterAlpha ? 'active' : ''}" data-wb-alpha="">A–Z</button>
            ${'abcdefghijklmnopqrstuvwxyz'.split('').map((ch) =>
              `<button type="button" class="alpha-btn ${!(st.websterQuery || '').trim() && st.websterAlpha === ch ? 'active' : ''}" data-wb-alpha="${ch}">${ch.toUpperCase()}</button>`
            ).join('')}
          </div>
          <div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:6px">
            ${['solace', 'pathos', 'exothermic', 'patronymic', 'antipodean', 'abrogate', 'synagogue', 'colophon', 'software', 'onix'].map((w) =>
              `<button type="button" class="small-btn" data-wb-dict-quick="${escapeHTML(w)}">${escapeHTML(w)}</button>`
            ).join('')}
          </div>
        </div>
        <div class="css-ref-grid">
          ${(st.websterItems || []).map((it) => `
            <div class="mini-card css-ref-card">
              <div>
                <div class="mini-card-head" style="flex-wrap:wrap;gap:5px">
                  <strong style="font-size:14.5px">${escapeHTML(it.display || it.word)}</strong>
                  ${it.pos ? `<span class="mini-card-sub" style="font-family:monospace">${escapeHTML(it.pos)}</span>` : ''}
                  <span class="lib-val-pill ${it.source === 'OEWN 2026' ? 'clean' : 'muted'}">${escapeHTML(it.source || 'OEWN 2026')}</span>
                </div>
                <div style="font-size:12.5px;line-height:1.55;margin-top:6px">${escapeHTML(it.definition)}</div>
                ${it.synonyms ? `<div style="margin-top:6px;display:flex;flex-wrap:wrap;gap:4px;align-items:center;font-size:11px"><strong style="color:var(--accent)">Syn:</strong> ${it.synonyms.split(',').map((s) => s.trim()).filter(Boolean).slice(0, 10).map((sw) => `<button type="button" class="sv-chip" data-wb-dict-quick="${escapeHTML(sw)}">${escapeHTML(sw)}</button>`).join('')}</div>` : ''}
                ${it.antonyms ? `<div style="margin-top:4px;display:flex;flex-wrap:wrap;gap:4px;align-items:center;font-size:11px"><strong style="color:var(--warning,#eab308)">Ant:</strong> ${it.antonyms.split(',').map((s) => s.trim()).filter(Boolean).slice(0, 8).map((aw) => `<button type="button" class="sv-chip" data-wb-dict-quick="${escapeHTML(aw)}">${escapeHTML(aw)}</button>`).join('')}</div>` : ''}
              </div>
              <div style="margin-top:8px;display:flex;justify-content:flex-end">
                <button type="button" class="small-btn" data-wb-copy="${escapeHTML((it.display || it.word) + ': ' + it.definition)}">📋 Copy</button>
              </div>
            </div>
          `).join('') || '<div class="mini-card-sub">No matching English headwords found.</div>'}
        </div>
      </div>
    ` : st.sub === 'eo101' ? `
      <div class="lib-grid-scroll">
        <div class="mini-card" style="margin-bottom:14px">
          <div class="mini-card-head"><span>Esperanto 101 — The 16 Fundamental Rules (Fundamento de Esperanto, 1887)</span><span class="lib-val-pill clean">La Verda Stelo ★</span></div>
          <table class="lib-meta-table">
            ${ESPERANTO_16_RULES.map(([r, desc]) => `<tr><td style="width:160px"><strong>${escapeHTML(r)}</strong></td><td>${escapeHTML(desc)}</td></tr>`).join('')}
          </table>
        </div>
        <div class="mini-card" style="margin-bottom:14px">
          <div class="mini-card-head"><span>ASCII Orthography Conventions — X-System &amp; H-System (Surogataj Skribosistemoj)</span><span class="lib-val-pill muted">Both Supported Live</span></div>
          <table class="sql-grid" style="margin-top:6px">
            <thead><tr><th>Unicode Letter</th><th>X-System (Lossless)</th><th>H-System (Fundamento, 1887)</th><th>Example</th></tr></thead>
            <tbody>
              <tr><td><strong>ĉ / Ĉ</strong></td><td><code>cx</code></td><td><code>ch</code></td><td><code>ĉerizarbaro</code> · <code>cxerizarbaro</code> · <code>cherizarbaro</code></td></tr>
              <tr><td><strong>ĝ / Ĝ</strong></td><td><code>gx</code></td><td><code>gh</code></td><td><code>manĝoĉambro</code> · <code>mangxocxambro</code> · <code>manghochambro</code></td></tr>
              <tr><td><strong>ĥ / Ĥ</strong></td><td><code>hx</code></td><td><code>hh</code></td><td><code>eĥo</code> · <code>ehxo</code> · <code>ehho</code></td></tr>
              <tr><td><strong>ĵ / Ĵ</strong></td><td><code>jx</code></td><td><code>jh</code></td><td><code>ĵurnalo</code> · <code>jxurnalo</code> · <code>jhurnalo</code></td></tr>
              <tr><td><strong>ŝ / Ŝ</strong></td><td><code>sx</code></td><td><code>sh</code></td><td><code>vaporŝipo</code> · <code>vaporsxipo</code> · <code>vaporshipo</code></td></tr>
              <tr><td><strong>ŭ / Ŭ</strong></td><td><code>ux</code></td><td><code>u</code> (after <code>a</code> / <code>e</code>)</td><td><code>aŭtuno</code> · <code>auxtuno</code> · <code>autuno</code></td></tr>
            </tbody>
          </table>
          <p class="mini-card-sub" style="margin-top:6px">The <strong>H-system</strong> was proposed by Zamenhof in the 1887 <em>Fundamento</em>; the <strong>X-system</strong> is unambiguous in every compound (unlike H-system edge cases such as <code>flug·haveno</code> = airport). Studio’s analyzer preserves true <code>gh/sh/ch</code> compound boundaries first, and applies H-system decoding automatically whenever needed.</p>
        </div>
        <div class="mini-card" style="margin-bottom:14px">
          <div class="mini-card-head"><span>Official Prefixes (${st.eoCatalog?.officialPrefixes?.length || 10}) &amp; Productive Compounding Prefixes (${st.eoCatalog?.compoundPrefixes?.length || 0})</span></div>
          <table class="sql-grid" style="margin-top:6px">
            <thead><tr><th>Prefix</th><th>Type</th><th>Meaning</th><th>Example</th></tr></thead>
            <tbody>
              ${(st.eoCatalog?.officialPrefixes || []).map((p) => `<tr><td><strong>${escapeHTML(p.form)}-</strong></td><td>Official</td><td>${escapeHTML(p.meaning)}</td><td><code>${escapeHTML(p.example)}</code></td></tr>`).join('')}
              ${(st.eoCatalog?.compoundPrefixes || []).map((p) => `<tr><td><strong>${escapeHTML(p.form)}-</strong></td><td>Compound</td><td>${escapeHTML(p.meaning)}</td><td><code>${escapeHTML(p.example)}</code></td></tr>`).join('')}
            </tbody>
          </table>
        </div>
        <div class="mini-card" style="margin-bottom:14px">
          <div class="mini-card-head"><span>Official Suffixes &amp; Participles (${st.eoCatalog?.officialSuffixes?.length || 38})</span></div>
          <table class="sql-grid" style="margin-top:6px">
            <thead><tr><th>Suffix</th><th>Meaning</th><th>Example</th></tr></thead>
            <tbody>
              ${(st.eoCatalog?.officialSuffixes || []).map((s) => `<tr><td><strong>-${escapeHTML(s.form)}-</strong></td><td>${escapeHTML(s.meaning)}</td><td><code>${escapeHTML(s.example)}</code></td></tr>`).join('')}
            </tbody>
          </table>
        </div>
        <div class="mini-card">
          <div class="mini-card-head"><span>Table of Correlatives (Tabelvortoj — 45 Core Words)</span></div>
          <table class="sql-grid" style="margin-top:6px">
            <thead><tr><th>Prefix \ Suffix</th><th>-o (Thing)</th><th>-u (Person/Which)</th><th>-a (Kind)</th><th>-e (Place)</th><th>-am (Time)</th><th>-el (Manner)</th><th>-al (Reason)</th><th>-om (Amount)</th><th>-es (Whose)</th></tr></thead>
            <tbody>
              <tr><td><strong>ki-</strong> (question/rel)</td><td>kio</td><td>kiu</td><td>kia</td><td>kie</td><td>kiam</td><td>kiel</td><td>kial</td><td>kiom</td><td>kies</td></tr>
              <tr><td><strong>ti-</strong> (demonstrative)</td><td>tio</td><td>tiu</td><td>tia</td><td>tie</td><td>tiam</td><td>tiel</td><td>tial</td><td>tiom</td><td>ties</td></tr>
              <tr><td><strong>i-</strong> (indefinite)</td><td>io</td><td>iu</td><td>ia</td><td>ie</td><td>iam</td><td>iel</td><td>ial</td><td>iom</td><td>ies</td></tr>
              <tr><td><strong>ĉi-</strong> (universal)</td><td>ĉio</td><td>ĉiu</td><td>ĉia</td><td>ĉie</td><td>ĉiam</td><td>ĉiel</td><td>ĉial</td><td>ĉiom</td><td>ĉies</td></tr>
              <tr><td><strong>neni-</strong> (negative)</td><td>nenio</td><td>neniu</td><td>nenia</td><td>nenie</td><td>neniam</td><td>neniel</td><td>nenial</td><td>neniom</td><td>nenies</td></tr>
            </tbody>
          </table>
        </div>
      </div>
    ` : `
      <div class="lib-grid-scroll">
        <div class="css-ref-grid">
          <div class="mini-card">
            <div class="mini-card-head"><span>Novel-Writing Companion Tools</span><span class="lib-val-pill clean">Recommended</span></div>
            <p class="mini-card-sub" style="line-height:1.55">Draft long-form fiction with structured scenes, character sheets, and arcs in <strong>Bibisco</strong> or <strong>Bibis-Go</strong>, then import DOCX/Markdown straight into Ebookbuild Studio for handcrafted EPUB 3.3 &amp; 5×8″ print production.</p>
          </div>
          <div class="mini-card">
            <div class="mini-card-head"><span>Apple Books &amp; Kindle Typography Testing</span></div>
            <p class="mini-card-sub" style="line-height:1.55">For exact platform proofing, download Apple’s <strong>San Francisco &amp; New York</strong> fonts from Apple Developer or Amazon’s <strong>Bookerly &amp; Amazon Ember</strong> per Amazon Typography Guidelines, install locally, and test inside Studio’s Font Previewer &amp; Reader.</p>
            <div style="display:flex;gap:6px;margin-top:8px">
              <button type="button" class="small-btn" data-ext-url="https://developer.apple.com/fonts/">Apple Fonts ↗</button>
              <button type="button" class="small-btn" data-ext-url="https://developer.amazon.com/en-US/alexa/branding/echo-guidelines/identity-guidelines/typography">Amazon Fonts ↗</button>
            </div>
          </div>
          <div class="mini-card">
            <div class="mini-card-head"><span>Micropublishing 101 — “Content is Like Water”</span></div>
            <p class="mini-card-sub" style="line-height:1.55">Keep semantic XHTML clean so your text flows gracefully across phones, 6″ e-ink readers, tablets, and 5×8″ print proofs. Track ISBNs, ONIX 3.0 feeds, royalties, territories (watch UK Crown Copyright for KJV/BCP and Mexico life+100!), and font licences in Studio’s SQLite CRM.</p>
          </div>
        </div>
      </div>
    `}
  `;

  container.querySelectorAll('[data-ds]').forEach((b) => {
    b.addEventListener('click', () => {
      st.sub = b.dataset.ds;
      if (st.sub === 'eo-vortaro') {
        st.lang = 'eo';
        st.query = st.eoWord;
      }
      st.loaded = false;
      renderDictionariesTab(container, tab, hooks);
    });
  });
  container.querySelectorAll('[data-eo-demo]').forEach((b) => {
    b.addEventListener('click', () => {
      st.eoWord = b.dataset.eoDemo;
      st.lang = 'eo';
      st.query = st.eoWord;
      st.loaded = false;
      renderDictionariesTab(container, tab, hooks);
    });
  });
  container.querySelector('#eo-probe')?.addEventListener('input', (e) => {
    st.eoWord = e.target.value;
    st.lang = 'eo';
    st.query = st.eoWord;
    st.loaded = false;
    renderDictionariesTab(container, tab, hooks).then(() => {
      const inp = container.querySelector('#eo-probe');
      if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
    });
  });
  container.querySelector('#eo-save-predicted')?.addEventListener('click', async () => {
    const an = st.eoAnalysis;
    if (!an || !an.normalized) return;
    const def = `${an.predicted} [${an.breakdown}]`;
    await api.saveDictionaryWord(an.normalized, `eo · ${an.partOfSpeech || 'word'}`, def);
    hooks.toast(`Saved "${an.normalized}" to Studio SQLite Vortaro`);
  });
  container.querySelectorAll('[data-ext-url]').forEach((b) => {
    b.addEventListener('click', () => api.openExternalURL(b.dataset.extUrl).catch(() => {}));
  });
  // Clickable Bible Cross-Ref pills in Koine Greek -> jump straight to offline WEB Bible!
  container.querySelectorAll('[data-kn-open-web]').forEach((b) => {
    b.addEventListener('click', () => {
      st.sub = 'web-bible';
      st.webQuery = b.dataset.knOpenWeb;
      st.loaded = false;
      renderDictionariesTab(container, tab, hooks);
    });
  });
  container.querySelector('#wb-search')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      st.webQuery = e.target.value;
      st.loaded = false;
      renderDictionariesTab(container, tab, hooks);
    }
  });
  container.querySelector('#wb-testament')?.addEventListener('change', (e) => {
    st.webTestament = e.target.value;
    st.loaded = false;
    renderDictionariesTab(container, tab, hooks);
  });
  container.querySelector('#wb-read-ch')?.addEventListener('click', () => {
    st.webBook = container.querySelector('#wb-book')?.value || 'Genesis';
    st.webChapter = Number(container.querySelector('#wb-ch')?.value) || 1;
    st.webQuery = '';
    st.loaded = false;
    renderDictionariesTab(container, tab, hooks);
  });
  container.querySelector('#wb-clear')?.addEventListener('click', () => {
    st.webQuery = '';
    st.loaded = false;
    renderDictionariesTab(container, tab, hooks);
  });
  container.querySelectorAll('[data-wb-quick]').forEach((b) => {
    b.addEventListener('click', () => {
      st.webQuery = b.dataset.wbQuick;
      st.loaded = false;
      renderDictionariesTab(container, tab, hooks);
    });
  });
  container.querySelectorAll('[data-wb-copy]').forEach((b) => {
    b.addEventListener('click', () => {
      navigator.clipboard?.writeText(b.dataset.wbCopy || '').catch(() => {});
      hooks.toast('Copied WEB Scripture quote to clipboard');
    });
  });
  container.querySelector('#dc-lang')?.addEventListener('change', (e) => {
    st.lang = e.target.value;
    st.loaded = false;
    renderDictionariesTab(container, tab, hooks);
  });
  container.querySelector('#dc-search')?.addEventListener('input', (e) => {
    st.query = e.target.value;
    st.loaded = false;
    renderDictionariesTab(container, tab, hooks).then(() => {
      const inp = container.querySelector('#dc-search');
      if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
    });
  });
  const runProjectHarvest = async () => {
    st.sub = 'project';
    st.harvestBusy = true;
    renderDictionariesTab(container, tab, hooks);
    try {
      const rep = await api.harvestProjectWords();
      st.harvestReport = rep;
      const sel = {};
      for (const c of (rep?.candidates || [])) {
        // Typo-Guard default: ONLY pre-select "safe" candidates; leave typo-suspects UNCHECKED for review!
        if (c.status === 'safe') sel[c.lower] = true;
      }
      st.harvestSelected = sel;
      st.harvestFilter = 'all';
      hooks.toast(`Scanned ${rep.filesScanned} file(s): ${rep.safeCount} safe candidate(s), ${rep.suspectCount} flagged for typo review`);
    } catch (err) {
      hooks.toast(`Project word scan failed: ${err}`);
    } finally {
      st.harvestBusy = false;
      st.loaded = false;
      renderDictionariesTab(container, tab, hooks);
    }
  };

  container.querySelector('#dc-harvest-project')?.addEventListener('click', runProjectHarvest);
  container.querySelector('#pj-run-harvest')?.addEventListener('click', runProjectHarvest);
  container.querySelector('#pj-close-review')?.addEventListener('click', () => {
    st.harvestReport = null;
    renderDictionariesTab(container, tab, hooks);
  });
  container.querySelectorAll('[data-hf]').forEach((b) => {
    b.addEventListener('click', () => {
      st.harvestFilter = b.dataset.hf;
      renderDictionariesTab(container, tab, hooks);
    });
  });
  container.querySelectorAll('[data-hchk]').forEach((chk) => {
    chk.addEventListener('change', () => {
      st.harvestSelected[chk.dataset.hchk] = chk.checked;
      const n = Object.keys(st.harvestSelected).filter((k) => st.harvestSelected[k]).length;
      const btnP = container.querySelector('#pj-commit-proj');
      const btnG = container.querySelector('#pj-commit-global');
      if (btnP) { btnP.textContent = `+ Save ${n} to Project Dictionary`; btnP.disabled = n === 0; }
      if (btnG) btnG.disabled = n === 0;
    });
  });
  container.querySelector('#pj-sel-safe')?.addEventListener('click', () => {
    st.harvestSelected = {};
    for (const c of (st.harvestReport?.candidates || [])) {
      if (c.status === 'safe') st.harvestSelected[c.lower] = true;
    }
    renderDictionariesTab(container, tab, hooks);
  });
  container.querySelector('#pj-sel-all')?.addEventListener('click', () => {
    st.harvestSelected = {};
    for (const c of (st.harvestReport?.candidates || [])) st.harvestSelected[c.lower] = true;
    renderDictionariesTab(container, tab, hooks);
  });
  container.querySelector('#pj-sel-none')?.addEventListener('click', () => {
    st.harvestSelected = {};
    renderDictionariesTab(container, tab, hooks);
  });
  container.querySelectorAll('[data-hjump]').forEach((b) => {
    b.addEventListener('click', () => {
      if (hooks.openFileAtLine) hooks.openFileAtLine(b.dataset.hjump, Number(b.dataset.hline) || 1);
      else if (hooks.openFile) hooks.openFile(b.dataset.hjump);
    });
  });
  const buildSelectedEntries = () => (st.harvestReport?.candidates || [])
    .filter((c) => st.harvestSelected[c.lower])
    .map((c) => ({
      word: c.word,
      partOfSpeech: c.isProperNoun ? 'proper-noun' : 'project-term',
      definition: c.context ? `${c.reason} — "${c.context}"` : c.reason,
      occurrences: c.count || 1,
    }));
  container.querySelector('#pj-commit-proj')?.addEventListener('click', async () => {
    const entries = buildSelectedEntries();
    if (!entries.length) return;
    try {
      const saved = await api.saveProjectDictionaryWords(entries);
      hooks.toast(`Saved ${saved} reviewed word(s) to this project's dictionary!`);
      st.harvestReport = null;
      st.loaded = false;
      renderDictionariesTab(container, tab, hooks);
    } catch (err) { hooks.toast(`Save failed: ${err}`); }
  });
  container.querySelector('#pj-commit-global')?.addEventListener('click', async () => {
    const entries = buildSelectedEntries();
    if (!entries.length) return;
    try {
      const saved = await api.saveGlobalDictionaryWords(entries);
      hooks.toast(`Saved ${saved} reviewed word(s) to Global Studio Dictionary!`);
      st.harvestReport = null;
      st.loaded = false;
      renderDictionariesTab(container, tab, hooks);
    } catch (err) { hooks.toast(`Save failed: ${err}`); }
  });
  container.querySelector('#pj-search')?.addEventListener('input', (e) => {
    st.projQuery = e.target.value;
    st.loaded = false;
    renderDictionariesTab(container, tab, hooks).then(() => {
      const inp = container.querySelector('#pj-search');
      if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
    });
  });
  container.querySelector('#pj-add-word')?.addEventListener('click', async () => {
    const w = window.prompt('Word to add to THIS project\'s dictionary (e.g. character name, place, dialect):');
    if (!w || !w.trim()) return;
    const pos = window.prompt('Category (e.g. proper-noun, character, place, term):', 'proper-noun') || 'project-term';
    const def = window.prompt(`Optional note / definition for "${w.trim()}":`, '') || '';
    try {
      await api.saveProjectDictionaryWords([{ word: w.trim(), partOfSpeech: pos.trim(), definition: def.trim(), occurrences: 1 }]);
      hooks.toast(`Saved "${w.trim()}" to Project Dictionary`);
      st.loaded = false;
      renderDictionariesTab(container, tab, hooks);
    } catch (err) { hooks.toast(`Save failed: ${err}`); }
  });
  container.querySelector('#pj-clear-all')?.addEventListener('click', async () => {
    if (!window.confirm('Clear all saved project-level dictionary words for this EPUB project?')) return;
    await api.clearProjectDictionary();
    hooks.toast('Cleared project dictionary');
    st.loaded = false;
    renderDictionariesTab(container, tab, hooks);
  });
  container.querySelectorAll('[data-del-pword]').forEach((b) => {
    b.addEventListener('click', async () => {
      await api.deleteProjectDictionaryWord(Number(b.dataset.delPword));
      st.loaded = false;
      renderDictionariesTab(container, tab, hooks);
    });
  });

  // Dedicated User Custom Dictionary SQLite table (user_custom_dictionary) controls
  container.querySelector('#ucd-search')?.addEventListener('input', (e) => {
    st.customQuery = e.target.value;
    st.loaded = false;
    renderDictionariesTab(container, tab, hooks).then(() => {
      const inp = container.querySelector('#ucd-search');
      if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
    });
  });
  container.querySelector('#ucd-add-word')?.addEventListener('click', async () => {
    const w = window.prompt('Custom dictionary headword (saved to user_custom_dictionary SQLite table):');
    if (!w || !w.trim()) return;
    const pos = window.prompt('Part of speech / tag (e.g. n., v., adj., proper-noun):', 'n.') || 'n.';
    const lang = window.prompt('Language code (e.g. en, en-GB, eo, ar, he):', 'en') || 'en';
    const def = window.prompt(`Definition for "${w.trim()}":`, '') || '';
    const syns = window.prompt('Optional comma-separated synonyms:', '') || '';
    try {
      await api.saveUserCustomDictEntry({
        word: w.trim(),
        displayWord: w.trim(),
        partOfSpeech: pos.trim(),
        language: lang.trim(),
        definition: def.trim(),
        synonyms: syns.trim(),
      });
      hooks.toast(`Saved "${w.trim()}" to user_custom_dictionary`);
      st.loaded = false;
      renderDictionariesTab(container, tab, hooks);
    } catch (err) { hooks.toast(`Save failed: ${err}`); }
  });
  container.querySelectorAll('[data-del-ucd]').forEach((b) => {
    b.addEventListener('click', async () => {
      await api.deleteUserCustomDictEntry(Number(b.dataset.delUcd));
      hooks.toast('Deleted custom dictionary entry');
      st.loaded = false;
      renderDictionariesTab(container, tab, hooks);
    });
  });

  // Koine Greek SQLite Lexicon controls
  container.querySelector('#kn-search')?.addEventListener('input', (e) => {
    st.koineQuery = e.target.value;
    st.loaded = false;
    renderDictionariesTab(container, tab, hooks).then(() => {
      const inp = container.querySelector('#kn-search');
      if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
    });
  });
  container.querySelector('#kn-clear')?.addEventListener('click', () => {
    st.koineQuery = '';
    st.loaded = false;
    renderDictionariesTab(container, tab, hooks);
  });
  container.querySelectorAll('[data-kn-quick], [data-kn-verse]').forEach((b) => {
    b.addEventListener('click', () => {
      st.koineQuery = b.dataset.knQuick || b.dataset.knVerse || '';
      st.loaded = false;
      renderDictionariesTab(container, tab, hooks);
    });
  });
  container.querySelector('#kn-add')?.addEventListener('click', async () => {
    const greek = window.prompt('Koine Greek word (polytonic or monotonic, e.g. φιλοξενία):');
    if (!greek || !greek.trim()) return;
    const translit = window.prompt('Latin transliteration (e.g. philoxenia):', '') || '';
    const strongs = window.prompt('Strong\'s number (optional, e.g. G5381):', '') || '';
    const def = window.prompt('Definition / gloss:', '') || '';
    if (!def.trim()) return;
    const verses = window.prompt('Bible verse cross-references (semicolon-separated, e.g. Rom 12:13; Heb 13:2):', '') || '';
    try {
      await api.saveKoineEntry({ greek: greek.trim(), transliteration: translit.trim(), partOfSpeech: 'noun', strongs: strongs.trim(), definition: def.trim(), bibleVerses: verses.trim() });
      hooks.toast(`Saved Koine entry "${greek.trim()}" to SQLite koine_lexicon`);
      st.loaded = false;
      renderDictionariesTab(container, tab, hooks);
    } catch (err) { hooks.toast(`Save failed: ${err}`); }
  });
  container.querySelectorAll('[data-del-koine]').forEach((b) => {
    b.addEventListener('click', async () => {
      await api.deleteKoineEntry(Number(b.dataset.delKoine));
      st.loaded = false;
      renderDictionariesTab(container, tab, hooks);
    });
  });

  // Coptic Greek SQLite Lexicon controls
  container.querySelector('#cp-search')?.addEventListener('input', (e) => {
    st.copticQuery = e.target.value;
    st.loaded = false;
    renderDictionariesTab(container, tab, hooks).then(() => {
      const inp = container.querySelector('#cp-search');
      if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
    });
  });
  container.querySelector('#cp-clear')?.addEventListener('click', () => {
    st.copticQuery = '';
    st.loaded = false;
    renderDictionariesTab(container, tab, hooks);
  });
  container.querySelectorAll('[data-cp-quick]').forEach((b) => {
    b.addEventListener('click', () => {
      st.copticQuery = b.dataset.cpQuick || '';
      st.loaded = false;
      renderDictionariesTab(container, tab, hooks);
    });
  });
  container.querySelector('#cp-add')?.addEventListener('click', async () => {
    const coptic = window.prompt('Coptic word (Unicode U+2C80, e.g. ⲛⲟⲩⲧⲉ):');
    if (!coptic || !coptic.trim()) return;
    const translit = window.prompt('Latin transliteration (e.g. noute):', '') || '';
    const dialect = window.prompt('Dialect (Sahidic or Bohairic):', 'Sahidic') || 'Sahidic';
    const origin = window.prompt('Origin (Egyptian or Greek Loanword):', 'Egyptian') || 'Egyptian';
    const def = window.prompt('Definition / gloss:', '') || '';
    if (!def.trim()) return;
    const verses = window.prompt('Scripture / Nag Hammadi cross-references (optional):', '') || '';
    try {
      await api.saveCopticEntry({ coptic: coptic.trim(), transliteration: translit.trim(), dialect: dialect.trim(), origin: origin.trim(), partOfSpeech: 'noun', definition: def.trim(), bibleVerses: verses.trim() });
      hooks.toast(`Saved Coptic entry "${coptic.trim()}" to SQLite coptic_lexicon`);
      st.loaded = false;
      renderDictionariesTab(container, tab, hooks);
    } catch (err) { hooks.toast(`Save failed: ${err}`); }
  });
  container.querySelectorAll('[data-del-coptic]').forEach((b) => {
    b.addEventListener('click', async () => {
      await api.deleteCopticEntry(Number(b.dataset.delCoptic));
      st.loaded = false;
      renderDictionariesTab(container, tab, hooks);
    });
  });

  container.querySelector('#wb-dict-search')?.addEventListener('input', (e) => {
    st.websterQuery = e.target.value;
    st.loaded = false;
    renderDictionariesTab(container, tab, hooks).then(() => {
      const inp = container.querySelector('#wb-dict-search');
      if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
    });
  });
  container.querySelector('#wb-dict-clear')?.addEventListener('click', () => {
    st.websterQuery = '';
    st.websterAlpha = '';
    st.loaded = false;
    renderDictionariesTab(container, tab, hooks);
  });
  container.querySelectorAll('[data-wb-alpha]').forEach((b) => {
    b.addEventListener('click', () => {
      st.websterQuery = '';
      st.websterAlpha = b.dataset.wbAlpha || '';
      st.loaded = false;
      renderDictionariesTab(container, tab, hooks);
    });
  });
  container.querySelectorAll('[data-wb-dict-quick]').forEach((b) => {
    b.addEventListener('click', () => {
      st.websterQuery = b.dataset.wbDictQuick || '';
      st.loaded = false;
      renderDictionariesTab(container, tab, hooks);
    });
  });
  container.querySelectorAll('[data-wb-copy]').forEach((b) => {
    b.addEventListener('click', () => {
      navigator.clipboard?.writeText(b.dataset.wbCopy || '').catch(() => {});
      hooks.toast('Copied Webster 1913 definition');
    });
  });

  container.querySelector('#dc-import-library')?.addEventListener('click', async () => {
    const btn = container.querySelector('#dc-import-library');
    if (btn) { btn.disabled = true; btn.textContent = 'Indexing Library…'; }
    try {
      const res = await api.scanLibraryEPUBsIntoDictionary();
      hooks.toast(`Indexed ${res?.words || 0} new words across ${res?.books || 0} EPUB Library book(s)!`);
      st.loaded = false;
      renderDictionariesTab(container, tab, hooks);
    } catch (err) {
      hooks.toast(`Library vocabulary scan failed: ${err}`);
      if (btn) { btn.disabled = false; btn.textContent = '📚 Index Library EPUBs'; }
    }
  });
  container.querySelector('#dc-import-epub')?.addEventListener('click', async () => {
    try {
      const res = await api.importEPUBVocabDialog();
      if (res) {
        hooks.toast(`Scanned ${res.booksScanned} EPUB(s) and indexed ${res.wordsAdded} new words into SQLite dictionary!`);
      }
    } catch (err) {
      hooks.toast(`Import failed: ${err}`);
    }
  });
  container.querySelector('#dc-add-word')?.addEventListener('click', async () => {
    const w = window.prompt('Word to add to Studio SQLite Dictionary:');
    if (!w || !w.trim()) return;
    const pos = window.prompt('Part of speech / language (e.g. noun, eo, fr):', 'term') || 'term';
    const def = window.prompt(`Definition for "${w.trim()}":`);
    if (!def || !def.trim()) return;
    await api.saveDictionaryWord(w.trim(), pos.trim(), def.trim());
    hooks.toast(`Saved "${w.trim()}" to Studio Dictionary`);
  });
}

// =============================================================================
// 2. PDF TOOLKIT TAB (Acrobat / iLovePDF Offline Replacement)
// =============================================================================
export async function renderPDFToolkitTab(container, tab, hooks) {
  if (!tab.ptState) {
    tab.ptState = { status: null, extractedText: '', extractedEngine: '', lastMsg: '' };
  }
  const st = tab.ptState;
  if (!st.status) {
    try { st.status = await api.pdfToolsStatus(); } catch (_) { st.status = {}; }
  }
  const ts = st.status || {};

  container.className = 'special-tab-view reader-shell';
  container.innerHTML = `
    <div class="reader-toolbar">
      <div class="reader-tb-group">
        <span class="reader-book-title">PDF Toolkit (Offline Acrobat / iLovePDF Suite)</span>
      </div>
      <div class="reader-tb-group">
        <span class="lib-val-pill clean">Pure-Go PDF 1.4 ✓</span>
        <span class="lib-val-pill ${ts.hasBrowserPdf ? 'clean' : 'muted'}">HTML→PDF ${ts.hasBrowserPdf ? '✓' : '—'}</span>
        <span class="lib-val-pill ${ts.hasQpdf ? 'clean' : 'muted'}">qpdf ${ts.hasQpdf ? '✓' : 'opt'}</span>
        <span class="lib-val-pill ${ts.hasGhostscript ? 'clean' : 'muted'}">Ghostscript ${ts.hasGhostscript ? '✓' : 'opt'}</span>
        <span class="lib-val-pill ${ts.hasPdfToText ? 'clean' : 'muted'}">pdftotext ${ts.hasPdfToText ? '✓' : 'pure-Go'}</span>
      </div>
    </div>

    <div class="lib-grid-scroll">
      ${st.lastMsg ? `<div class="quote-box" style="margin-bottom:14px">${escapeHTML(st.lastMsg)}</div>` : ''}
      <div class="css-ref-grid">
        <div class="mini-card">
          <div class="mini-card-head"><span>1. Extract Text (pdftotext / Pure-Go)</span></div>
          <p class="mini-card-sub">Extract searchable prose from a PDF into clean text ready for XHTML chapter conversion.</p>
          <button type="button" class="btn btn-primary btn-block" id="pt-extract">Pick PDF &amp; Extract Text…</button>
        </div>

        <div class="mini-card">
          <div class="mini-card-head"><span>2. Merge Multiple PDFs</span></div>
          <p class="mini-card-sub">Combine cover, frontmatter, and interior PDFs into a single press-ready file.</p>
          <button type="button" class="btn btn-block" id="pt-merge">Select PDFs to Merge…</button>
        </div>

        <div class="mini-card">
          <div class="mini-card-head"><span>3. Split / Extract Page Range</span></div>
          <div class="field"><label>Pages (e.g. 1-5 or 1,3,7-10)</label><input type="text" id="pt-range" value="1-5"/></div>
          <button type="button" class="btn btn-block" id="pt-split">Select PDF &amp; Split…</button>
        </div>

        <div class="mini-card">
          <div class="mini-card-head"><span>4. Compress PDF</span></div>
          <div class="field"><label>Quality Profile</label>
            <select id="pt-preset">
              <option value="ebook">eBook (150 DPI Balanced)</option>
              <option value="screen">Screen (72 DPI Smallest)</option>
              <option value="printer">Printer (300 DPI High Quality)</option>
            </select>
          </div>
          <button type="button" class="btn btn-block" id="pt-compress">Select PDF &amp; Compress…</button>
        </div>

        <div class="mini-card">
          <div class="mini-card-head"><span>5. Encrypt PDF (AES-256)</span></div>
          <div class="field"><label>Password</label><input type="text" id="pt-pass" placeholder="Enter open password…"/></div>
          <button type="button" class="btn btn-block" id="pt-encrypt">Select PDF &amp; Encrypt…</button>
        </div>

        <div class="mini-card">
          <div class="mini-card-head"><span>6. Active Markdown / XHTML → PDF</span></div>
          <p class="mini-card-sub">Render your active Markdown or XHTML editor file straight to a clean print PDF.</p>
          <button type="button" class="btn btn-primary btn-block" id="pt-md-pdf">Export Active Editor to PDF…</button>
        </div>

        <div class="mini-card">
          <div class="mini-card-head"><span>7. E-Signature Approval Proof (Pure Go)</span></div>
          <div class="field"><label>Signer Name</label><input type="text" id="pt-signer" value="Motley Press Editor"/></div>
          <div class="field"><label>Approval Reason</label><input type="text" id="pt-reason" value="Approved for Final EPUB / Print Release"/></div>
          <button type="button" class="btn btn-primary btn-block" id="pt-sign">Generate Signed Proof PDF…</button>
        </div>
      </div>

      ${st.extractedText ? `
        <div class="mini-card" style="margin-top:14px">
          <div class="mini-card-head">
            <span>Extracted PDF Text (${escapeHTML(st.extractedEngine)})</span>
            <button type="button" class="small-btn" id="pt-copy-txt">Copy Text</button>
          </div>
          <textarea rows="12" style="width:100%;margin-top:6px;background:var(--bg-input);color:var(--fg-strong);border:1px solid var(--border);border-radius:4px;padding:8px;font-family:var(--editor-font-family);font-size:12px">${escapeHTML(st.extractedText)}</textarea>
        </div>
      ` : ''}
    </div>
  `;

  const report = (msg) => { st.lastMsg = msg; hooks.toast(msg); renderPDFToolkitTab(container, tab, hooks); };

  container.querySelector('#pt-extract').addEventListener('click', async () => {
    try {
      const files = await api.pickPDFsDialog();
      if (!files || !files.length) return;
      const res = await api.pdfExtractText(files[0]);
      st.extractedText = res.text;
      st.extractedEngine = res.engine;
      report(`Extracted ${res.text.length.toLocaleString()} chars via ${res.engine}`);
    } catch (err) { hooks.toast(`Extract failed: ${err}`); }
  });
  container.querySelector('#pt-merge').addEventListener('click', async () => {
    try {
      const files = await api.pickPDFsDialog();
      if (!files || files.length < 2) { hooks.toast('Select at least 2 PDF files'); return; }
      const out = await api.savePDFDialog('merged.pdf');
      if (!out) return;
      const res = await api.pdfMerge(files, out);
      report(`${res.message} → ${res.outputPath} (${fmtSize(res.newSizeBytes)})`);
    } catch (err) { hooks.toast(`Merge failed: ${err}`); }
  });
  container.querySelector('#pt-split').addEventListener('click', async () => {
    try {
      const files = await api.pickPDFsDialog();
      if (!files || !files.length) return;
      const out = await api.savePDFDialog('split.pdf');
      if (!out) return;
      const res = await api.pdfSplit(files[0], container.querySelector('#pt-range').value, out);
      report(`${res.message} → ${res.outputPath} (${fmtSize(res.newSizeBytes)})`);
    } catch (err) { hooks.toast(`Split failed: ${err}`); }
  });
  container.querySelector('#pt-compress').addEventListener('click', async () => {
    try {
      const files = await api.pickPDFsDialog();
      if (!files || !files.length) return;
      const out = await api.savePDFDialog('compressed.pdf');
      if (!out) return;
      const res = await api.pdfCompress(files[0], out, container.querySelector('#pt-preset').value);
      report(`${res.message}: ${fmtSize(res.origSizeBytes)} → ${fmtSize(res.newSizeBytes)}`);
    } catch (err) { hooks.toast(`Compress failed: ${err}`); }
  });
  container.querySelector('#pt-encrypt').addEventListener('click', async () => {
    try {
      const pass = container.querySelector('#pt-pass').value;
      if (!pass) { hooks.toast('Enter a password first'); return; }
      const files = await api.pickPDFsDialog();
      if (!files || !files.length) return;
      const out = await api.savePDFDialog('encrypted.pdf');
      if (!out) return;
      const res = await api.pdfEncrypt(files[0], out, pass, pass);
      report(`${res.message} → ${res.outputPath}`);
    } catch (err) { hooks.toast(`Encrypt failed: ${err}`); }
  });
  container.querySelector('#pt-md-pdf').addEventListener('click', async () => {
    try {
      const src = hooks.getLastCodeTabContent ? hooks.getLastCodeTabContent() : null;
      if (!src) { hooks.toast('Open a Markdown or XHTML editor tab first'); return; }
      const out = await api.savePDFDialog('document.pdf');
      if (!out) return;
      const htmlDoc = src.trim().startsWith('<') ? src : renderMarkdownToHTML(src, { font: 'serif', paper: 'light', fontSize: 15 });
      const res = await api.pdfRenderFromHTML(htmlDoc, out);
      report(`${res.message} → ${res.outputPath} (${fmtSize(res.newSizeBytes)})`);
    } catch (err) { hooks.toast(`Export PDF failed: ${err}`); }
  });
  container.querySelector('#pt-sign').addEventListener('click', async () => {
    try {
      const out = await api.savePDFDialog('signed-proof.pdf');
      if (!out) return;
      const signer = container.querySelector('#pt-signer').value.trim() || 'Authorized Signer';
      const reason = container.querySelector('#pt-reason').value.trim() || 'Proof Approved';
      const body = hooks.getLastCodeTabContent ? (hooks.getLastCodeTabContent() || '').slice(0, 1800) : 'Official release approval proof generated by Ebookbuild Studio.';
      const res = await api.pdfCreateSignedProof('Ebookbuild Studio Proof Sign-Off', signer, reason, body, out);
      report(`${res.message} → ${res.outputPath} (${fmtSize(res.newSizeBytes)})`);
      if (hooks.openPDF) hooks.openPDF(res.outputPath);
    } catch (err) { hooks.toast(`Sign failed: ${err}`); }
  });
  container.querySelector('#pt-copy-txt')?.addEventListener('click', () => {
    navigator.clipboard?.writeText(st.extractedText).catch(() => {});
    hooks.toast('Copied extracted text');
  });
}

// =============================================================================
// 3. SCAN & OCR TAB (ABBYY FineReader / NAPS2 Acquire & Proof + Tesseract)
// =============================================================================
export async function renderScanOCRTab(container, tab, hooks) {
  if (!tab.scanState) {
    tab.scanState = {
      env: null, page: null, dpi: 300, format: 'jpg', driver: '',
      lang: 'eng', engine: 'auto', ocrText: '', lastEngine: '',
      title: 'Scanned Chapter', addToSpine: true, busy: false,
      camOpen: false, camStream: null, camDevices: [], camDeviceId: '', camRotate: 0,
    };
  }
  const st = tab.scanState;
  const stopCamera = () => {
    if (st.camStream) {
      try { st.camStream.getTracks().forEach((t) => t.stop()); } catch (_) {}
      st.camStream = null;
    }
    st.camOpen = false;
  };
  if (!st.env) {
    try { st.env = await api.detectScanEnvironment(); } catch (_) { st.env = { ocrLanguages: ['eng'], scanners: [] }; }
  }
  const env = st.env;
  const hasAnyOCR = Boolean(env.hasTesseract || env.hasWindowsOcr);
  const ocrBadgeClass = hasAnyOCR ? 'clean' : 'warn';
  const ocrBadgeLabel = env.hasTesseract
    ? (env.hasWindowsOcr ? 'Tesseract + Win OCR ✓' : 'Tesseract ✓')
    : (env.hasWindowsOcr ? 'Windows OCR ✓ (Built-in)' : 'No OCR Engine');

  container.className = 'special-tab-view reader-shell';
  container.innerHTML = `
    <div class="reader-toolbar">
      <div class="reader-tb-group">
        <span class="reader-book-title">Scan &amp; OCR (Acquire &amp; Proof)</span>
        <span class="lib-val-pill ${ocrBadgeClass}" title="${env.hasTesseract ? escapeHTML(env.tesseractPath || env.tesseractVer || 'Tesseract') : 'Install Tesseract via: winget install UB-Mannheim.TesseractOCR'}">${ocrBadgeLabel}</span>
        <span class="lib-val-pill ${env.hasNaps2 || env.hasWia || env.hasSane ? 'clean' : 'muted'}">${env.hasNaps2 ? 'NAPS2' : env.hasWia ? 'WIA + Webcam' : env.hasSane ? 'SANE + Webcam' : 'Webcam / Import'}</span>
      </div>
      <div class="reader-tb-group">
        <select id="sc-dpi" class="reader-select" title="Scan Resolution">
          ${[150, 300, 400, 600].map((d) => `<option value="${d}" ${st.dpi === d ? 'selected' : ''}>${d} DPI</option>`).join('')}
        </select>
        <select id="sc-fmt" class="reader-select" title="Scan Image Format">
          <option value="jpg" ${st.format === 'jpg' ? 'selected' : ''}>JPG (Default)</option>
          <option value="tiff" ${st.format === 'tiff' ? 'selected' : ''}>TIFF (Archival)</option>
          <option value="png" ${st.format === 'png' ? 'selected' : ''}>PNG</option>
        </select>
        <button type="button" class="btn btn-primary" style="padding:3px 10px" id="sc-acquire">Acquire from Scanner</button>
        <button type="button" class="small-btn ${st.camOpen ? 'active-btn' : ''}" id="sc-webcam-toggle" title="Capture a page using Phone Link virtual camera or USB webcam">📷 ${st.camOpen ? 'Close Camera' : 'Phone Link / Webcam'}</button>
        <button type="button" class="small-btn" id="sc-load-img">Load Image…</button>
        <button type="button" class="small-btn" id="sc-redetect" title="Re-detect Tesseract, Windows OCR &amp; Scanners">↻</button>
      </div>
    </div>

    <div class="reader-device-bar">
      <div class="reader-tb-group">
        <span class="reader-book-sub">Engine:</span>
        <select id="sc-engine" class="reader-select" title="Choose OCR Engine">
          <option value="auto" ${st.engine === 'auto' ? 'selected' : ''}>Auto (${env.hasTesseract ? 'Tesseract → Win OCR' : env.hasWindowsOcr ? 'Windows Built-in OCR' : 'Tesseract'})</option>
          <option value="tesseract" ${st.engine === 'tesseract' ? 'selected' : ''}>Tesseract OCR${env.hasTesseract ? '' : ' (Not Installed)'}</option>
          <option value="windows" ${st.engine === 'windows' ? 'selected' : ''}>Windows Built-in OCR${env.hasWindowsOcr ? ' ✓' : ''}</option>
        </select>
        <span class="reader-book-sub">Language:</span>
        <select id="sc-lang" class="reader-select">
          ${renderOCRLangOptionsHTML(st.lang, env.ocrLanguages || [])}
        </select>
        <button type="button" class="small-btn" id="sc-run-ocr" ${!st.page || st.busy ? 'disabled' : ''}>${st.busy ? 'Running OCR…' : '▶ Run OCR'}</button>
        <button type="button" class="small-btn" id="sc-smart-quotes" ${!st.ocrText ? 'disabled' : ''}>Apply Smart Quotes</button>
      </div>
      <span class="mini-card-sub">${st.lastEngine ? `Last OCR: ${escapeHTML(st.lastEngine)} · ` : ''}${env.scanners && env.scanners.length ? `Scanners: ${escapeHTML(env.scanners.join(', '))}` : 'Supports WIA/TWAIN/NAPS2 + Phone Link / USB Webcam'}</span>
    </div>

    <div class="reader-body" style="display:grid;grid-template-columns:1fr 1fr;overflow:hidden">
      <div class="image-stage backdrop-dark" style="border-right:1px solid var(--border);overflow:auto;flex-direction:column;gap:10px;padding:12px">
        ${st.camOpen
          ? `
            <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;width:100%;justify-content:center">
              <select id="sc-cam-select" class="reader-select" style="max-width:280px">
                ${st.camDevices.length ? st.camDevices.map((d, i) => `<option value="${escapeHTML(d.deviceId)}" ${d.deviceId === st.camDeviceId ? 'selected' : ''}>${escapeHTML(d.label || `Camera ${i + 1}`)}</option>`).join('') : '<option value="">Default Camera / Phone Link</option>'}
              </select>
              <button type="button" class="small-btn" id="sc-cam-rotate" title="Rotate viewfinder 90°">↻ Rotate (${st.camRotate}°)</button>
              <button type="button" class="btn btn-primary" style="padding:4px 12px" id="sc-cam-snap">📸 Snap Page</button>
            </div>
            <video id="sc-cam-video" autoplay playsinline muted style="max-width:96%;max-height:74vh;border-radius:6px;background:#000;box-shadow:0 6px 24px rgba(0,0,0,0.45);transform:rotate(${st.camRotate}deg)"></video>
            <div class="mini-card-sub">Phone Link / USB Document Camera live preview — frame the page squarely and click <strong>📸 Snap Page</strong>.</div>
          `
          : (st.page
            ? `<img src="${st.page.url}" alt="${escapeHTML(st.page.fileName)}" style="max-width:96%;max-height:94%;box-shadow:0 6px 24px rgba(0,0,0,0.45)"/>`
            : `<div class="mini-card" style="max-width:420px;text-align:center;padding:18px">
                <strong>No Scanned Page Loaded</strong>
                <p class="mini-card-sub" style="margin-top:6px">Click <strong>📷 Phone Link / Webcam</strong> to snap a book page from your phone or camera, <strong>Acquire from Scanner</strong> (WIA/TWAIN/NAPS2/SANE), or <strong>Load Image…</strong>.</p>
                ${!env.hasTesseract && env.hasWindowsOcr ? '<p class="mini-card-sub" style="margin-top:6px;color:var(--success)">Windows Built-in OCR is ready offline with zero install! For Esperanto/Ancient Greek, install Tesseract: <code>winget install UB-Mannheim.TesseractOCR</code></p>' : ''}
              </div>`)}
      </div>
      <div class="font-studio-main" style="display:flex;flex-direction:column;gap:8px">
        <div style="display:flex;gap:8px;align-items:center">
          <input type="text" id="sc-title" value="${escapeHTML(st.title)}" placeholder="Chapter Title" style="flex:1;background:var(--bg-input);color:var(--fg-strong);border:1px solid var(--border-strong);border-radius:4px;padding:4px 8px;font-size:12.5px"/>
          <label class="check-row" style="margin:0"><input type="checkbox" id="sc-spine" ${st.addToSpine ? 'checked' : ''}/> Add to Spine</label>
          <button type="button" class="btn btn-primary" style="padding:4px 10px" id="sc-save-ch" ${!st.ocrText ? 'disabled' : ''}>Save → EPUB 3 XHTML</button>
        </div>
        ${renderOCREditorBarHTML('scocr')}
        <textarea id="sc-text" placeholder="Proofed OCR text will appear here (edit side-by-side against the scan — full Dictionary Overlay, Right-Click Menu, 5-Colour Proofing, Line Ops &amp; SQLite OCR Messup Auto-Fix enabled)…" style="flex:1;width:100%;background:var(--bg-input);color:var(--fg-strong);border:1px solid var(--border-strong);border-radius:5px;padding:10px;font-family:var(--editor-font-family);font-size:13px;line-height:1.6;resize:none">${escapeHTML(st.ocrText)}</textarea>
      </div>
    </div>
  `;

  const attachCameraStream = async (preferredId = '') => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      hooks.toast('Camera capture unavailable in this WebView');
      stopCamera();
      renderScanOCRTab(container, tab, hooks);
      return;
    }
    try {
      if (st.camStream) {
        try { st.camStream.getTracks().forEach((t) => t.stop()); } catch (_) {}
      }
      const videoConstraints = preferredId
        ? { deviceId: { exact: preferredId }, width: { ideal: 2560 }, height: { ideal: 1920 } }
        : { width: { ideal: 2560 }, height: { ideal: 1920 } };
      const stream = await navigator.mediaDevices.getUserMedia({ video: videoConstraints, audio: false });
      st.camStream = stream;
      const devices = await navigator.mediaDevices.enumerateDevices();
      const cams = devices.filter((d) => d.kind === 'videoinput');
      st.camDevices = cams;
      const activeTrack = stream.getVideoTracks()[0];
      const activeId = activeTrack?.getSettings?.()?.deviceId || preferredId || (cams[0]?.deviceId || '');
      st.camDeviceId = activeId;

      const vid = container.querySelector('#sc-cam-video');
      if (vid) {
        vid.srcObject = stream;
        vid.play().catch(() => {});
      }
      const sel = container.querySelector('#sc-cam-select');
      if (sel && cams.length) {
        sel.innerHTML = cams.map((d, i) => `<option value="${escapeHTML(d.deviceId)}" ${d.deviceId === st.camDeviceId ? 'selected' : ''}>${escapeHTML(d.label || `Camera ${i + 1}`)}</option>`).join('');
      }
    } catch (err) {
      hooks.toast(`Camera access failed: ${err.message || err}`);
      stopCamera();
      renderScanOCRTab(container, tab, hooks);
    }
  };

  if (st.camOpen) {
    attachCameraStream(st.camDeviceId);
  }

  container.querySelector('#sc-dpi').addEventListener('change', (e) => { st.dpi = Number(e.target.value); });
  container.querySelector('#sc-fmt').addEventListener('change', (e) => { st.format = e.target.value; });
  container.querySelector('#sc-engine').addEventListener('change', (e) => { st.engine = e.target.value; });
  container.querySelector('#sc-lang').addEventListener('change', (e) => { st.lang = e.target.value; });
  container.querySelector('#sc-title').addEventListener('input', (e) => { st.title = e.target.value; });
  container.querySelector('#sc-spine').addEventListener('change', (e) => { st.addToSpine = Boolean(e.target.checked); });
  const scTextarea = container.querySelector('#sc-text');
  wireOCREditorArea(container, 'scocr', scTextarea, {
    getLang: () => st.lang || 'eng',
    onTextChanged: (next) => {
      st.ocrText = next;
      const saveBtn = container.querySelector('#sc-save-ch');
      if (saveBtn) saveBtn.disabled = !st.ocrText;
      const sqBtn = container.querySelector('#sc-smart-quotes');
      if (sqBtn) sqBtn.disabled = !st.ocrText;
    },
    toast: hooks.toast,
  });

  container.querySelector('#sc-redetect')?.addEventListener('click', async () => {
    st.env = null;
    await renderScanOCRTab(container, tab, hooks);
    hooks.toast('Re-scanned local OCR engines & scanner drivers');
  });

  container.querySelector('#sc-webcam-toggle')?.addEventListener('click', () => {
    if (st.camOpen) {
      stopCamera();
    } else {
      st.camOpen = true;
    }
    renderScanOCRTab(container, tab, hooks);
  });

  container.querySelector('#sc-cam-select')?.addEventListener('change', (e) => {
    st.camDeviceId = e.target.value;
    attachCameraStream(st.camDeviceId);
  });

  container.querySelector('#sc-cam-rotate')?.addEventListener('click', () => {
    st.camRotate = (st.camRotate + 90) % 360;
    const vid = container.querySelector('#sc-cam-video');
    if (vid) vid.style.transform = `rotate(${st.camRotate}deg)`;
    const btn = container.querySelector('#sc-cam-rotate');
    if (btn) btn.textContent = `↻ Rotate (${st.camRotate}°)`;
  });

  container.querySelector('#sc-cam-snap')?.addEventListener('click', async () => {
    const vid = container.querySelector('#sc-cam-video');
    if (!vid || !vid.videoWidth) {
      hooks.toast('Camera stream is not ready yet');
      return;
    }
    const rot = st.camRotate % 360;
    const vw = vid.videoWidth;
    const vh = vid.videoHeight;
    const swap = rot === 90 || rot === 270;
    const canvas = document.createElement('canvas');
    canvas.width = swap ? vh : vw;
    canvas.height = swap ? vw : vh;
    const ctx2d = canvas.getContext('2d');
    ctx2d.translate(canvas.width / 2, canvas.height / 2);
    ctx2d.rotate((rot * Math.PI) / 180);
    ctx2d.drawImage(vid, -vw / 2, -vh / 2, vw, vh);
    const fmt = st.format === 'png' ? 'png' : 'jpg';
    const dataURL = canvas.toDataURL(fmt === 'png' ? 'image/png' : 'image/jpeg', 0.94);
    try {
      const pg = await api.saveScanCameraCapture(dataURL, fmt);
      if (pg) {
        stopCamera();
        st.page = pg;
        hooks.toast(`Captured ${pg.fileName} (${canvas.width}×${canvas.height})`);
        renderScanOCRTab(container, tab, hooks);
      }
    } catch (err) {
      hooks.toast(`Camera capture failed: ${err}`);
    }
  });

  container.querySelector('#sc-acquire').addEventListener('click', async () => {
    stopCamera();
    try {
      const pg = await api.scanAcquirePage(st.dpi, st.format, st.driver);
      if (pg) {
        st.page = pg;
        hooks.toast(`Acquired ${pg.fileName} at ${st.dpi} DPI`);
        renderScanOCRTab(container, tab, hooks);
      }
    } catch (err) { hooks.toast(`Acquire failed: ${err}`); }
  });
  container.querySelector('#sc-load-img').addEventListener('click', async () => {
    stopCamera();
    try {
      const pg = await api.pickScanImageDialog();
      if (pg) {
        st.page = pg;
        renderScanOCRTab(container, tab, hooks);
      }
    } catch (err) { hooks.toast(`Load image failed: ${err}`); }
  });
  container.querySelector('#sc-run-ocr')?.addEventListener('click', async () => {
    if (!st.page) return;
    st.busy = true;
    renderScanOCRTab(container, tab, hooks);
    try {
      const res = await api.runImageOCRWithEngine(st.page.filePath, st.lang, st.engine);
      st.ocrText = res.text;
      st.lastEngine = res.engine || st.engine;
      hooks.toast(`${res.engine || 'OCR'} complete: ${res.wordCount} words in ${res.durationMs}ms`);
    } catch (err) {
      hooks.toast(`OCR failed: ${err}`);
    } finally {
      st.busy = false;
      renderScanOCRTab(container, tab, hooks);
    }
  });
  container.querySelector('#sc-smart-quotes')?.addEventListener('click', () => {
    st.ocrText = fixBookTypography(st.ocrText, '.txt', { quoteStyle: 'curly', spaceBeforeEllipsis: false });
    renderScanOCRTab(container, tab, hooks);
    hooks.toast('Converted straight quotes & ellipses in OCR proof');
  });
  container.querySelector('#sc-save-ch')?.addEventListener('click', async () => {
    try {
      const rel = await api.saveOCRAsChapter(st.title || 'Scanned Chapter', st.ocrText, '', st.addToSpine);
      hooks.toast(`Saved OCR chapter to ${rel}`);
      if (hooks.openFile) hooks.openFile(rel);
    } catch (err) { hooks.toast(`Save chapter failed: ${err}`); }
  });
}

// =============================================================================
// 4. GIT / GITHUB SCM TAB (Replacing GitHub Desktop)
// =============================================================================
export async function renderGitTab(container, tab, hooks) {
  if (!tab.gitState) {
    tab.gitState = {
      sub: 'changes',
      status: null,
      vcsEnv: null,
      tlsUrl: '',
      tlsKind: 'git',
      tlsReport: null,
      tlsPins: [],
      tlsBusy: false,
      diffText: '',
      diffFile: '',
      commitMsg: '',
      loaded: false,
    };
  }
  const st = tab.gitState;
  if (!st.loaded) {
    // Render a seamless immediate loading shell before awaiting background Git/VCS inspection
    container.className = 'special-tab-view reader-shell';
    container.innerHTML = `
      <div class="reader-toolbar">
        <div class="reader-tb-group">
          <span class="reader-book-title">Universal VCS &amp; TLS Guard (Git · SVN · Fossil)</span>
          <span class="lib-val-pill muted">Loading repository…</span>
        </div>
      </div>
      <div class="empty-state" style="opacity:0.75">Inspecting repository status, branches, commits &amp; TLS pins…</div>
    `;
    try {
      const [gs, vcsEnv, pins] = await Promise.all([
        api.gitStatus().catch(() => ({ hasGit: false, isRepo: false })),
        api.vcsEnvironment().catch(() => ({ detected: 'none', hasGit: false, hasSvn: false, hasFossil: false })),
        api.listVCSTLSPins().catch(() => []),
      ]);
      st.status = gs;
      st.vcsEnv = vcsEnv;
      st.tlsPins = pins || [];
      if (!st.tlsUrl && gs?.remote) st.tlsUrl = gs.remote;
      st.loaded = true;
    } catch (_) {
      st.status = { hasGit: false, isRepo: false };
    }
  }
  const gs = st.status || {};
  const venv = st.vcsEnv || {};
  const rep = st.tlsReport;

  container.className = 'special-tab-view reader-shell';
  container.innerHTML = `
    <div class="reader-toolbar">
      <div class="reader-tb-group" style="flex-wrap:wrap">
        <span class="reader-book-title">Universal VCS &amp; TLS Guard (Git · SVN · Fossil)</span>
        <div class="seg-group">
          <button class="seg-btn ${st.sub === 'changes' ? 'active' : ''}" data-gtsub="changes">Changes &amp; Diffs</button>
          <button class="seg-btn ${st.sub === 'tls' ? 'active' : ''}" data-gtsub="tls">🛡️ TLS Guard &amp; Cert Pinning (${st.tlsPins.length})</button>
        </div>
        ${gs.isRepo ? `<span class="lib-val-pill clean">⎇ ${escapeHTML(gs.branch || 'HEAD')}</span>` : ''}
        ${venv.provider ? `<span class="lib-val-pill muted">${escapeHTML(venv.provider)}</span>` : ''}
      </div>
      <div class="reader-tb-group">
        ${gs.isRepo ? `
          <select id="gt-branch" class="reader-select" title="Switch Branch">
            ${(gs.branches || []).map((b) => `<option value="${escapeHTML(b)}" ${b === gs.branch ? 'selected' : ''}>${escapeHTML(b)}</option>`).join('')}
          </select>
          <button type="button" class="small-btn" id="gt-new-br">+ Branch</button>
          <button type="button" class="small-btn" id="gt-pull" title="Pre-flight TLS Guard checks remote HTTPS certificate before pulling">↓ Pull (TLS Guard)</button>
          <button type="button" class="small-btn" id="gt-push" title="Pre-flight TLS Guard checks remote HTTPS certificate before pushing">↑ Push (TLS Guard)</button>
        ` : (gs.hasGit ? '<button type="button" class="btn btn-primary" style="padding:3px 10px" id="gt-init">Initialize Git Repository</button>' : '')}
        <button type="button" class="small-btn" id="gt-refresh">↻ Refresh</button>
      </div>
    </div>

    ${st.sub === 'tls' ? `
      <div class="reader-device-bar">
        <div class="reader-tb-group" style="flex-wrap:wrap;flex:1">
          <select id="gt-tls-kind" class="reader-select" title="VCS Engine">
            <option value="git" ${st.tlsKind === 'git' ? 'selected' : ''}>Git (GitHub / GitLab / Codeberg / Forgejo / Self-Hosted)</option>
            <option value="svn" ${st.tlsKind === 'svn' ? 'selected' : ''}>Subversion (SVN · HTTPS)</option>
            <option value="fossil" ${st.tlsKind === 'fossil' ? 'selected' : ''}>Fossil SCM (HTTPS)</option>
          </select>
          <input type="text" id="gt-tls-url" value="${escapeHTML(st.tlsUrl || '')}" placeholder="https://github.com/…, https://codeberg.org/…, https://git.yourserver.tld/repo.git" style="flex:1;min-width:280px;background:var(--bg-input);color:var(--fg-strong);border:1px solid var(--border-strong);border-radius:4px;padding:4px 9px;font-size:12px"/>
          <button type="button" class="btn btn-primary" style="padding:3px 10px" id="gt-tls-check" ${st.tlsBusy ? 'disabled' : ''}>${st.tlsBusy ? 'Scrutinising TLS…' : '🛡️ Scrutinise Certificate'}</button>
        </div>
        <div class="reader-tb-group">
          <span class="lib-val-pill ${venv.hasGit ? 'clean' : 'muted'}">git ${venv.hasGit ? '✓' : '—'}</span>
          <span class="lib-val-pill ${venv.hasSvn ? 'clean' : 'muted'}">svn ${venv.hasSvn ? '✓' : 'opt'}</span>
          <span class="lib-val-pill ${venv.hasFossil ? 'clean' : 'muted'}">fossil ${venv.hasFossil ? '✓' : 'opt'}</span>
        </div>
      </div>

      <div class="lib-grid-scroll">
        <div style="display:flex;gap:5px;flex-wrap:wrap;margin-bottom:10px;align-items:center">
          <span class="mini-card-sub">Quick Scrutiny Presets:</span>
          ${[
            ['GitHub', 'https://github.com/'],
            ['GitLab', 'https://gitlab.com/'],
            ['Codeberg', 'https://codeberg.org/'],
            ['Forgejo', 'https://codeberg.org/forgejo/forgejo.git'],
          ].map(([lbl, u]) => `<button type="button" class="small-btn" data-tls-preset="${escapeHTML(u)}">${escapeHTML(lbl)}</button>`).join('')}
        </div>

        ${rep ? `
          <div class="mini-card" style="margin-bottom:14px;border-left:4px solid ${rep.status === 'trusted' || rep.status === 'ssh-bypass' ? 'var(--ok,#22c55e)' : rep.status === 'warning' ? 'var(--warning,#f59e0b)' : 'var(--error,#ef4444)'}">
            <div class="mini-card-head" style="flex-wrap:wrap;gap:6px">
              <span><strong>${escapeHTML(rep.host || rep.remoteUrl)}</strong> · ${escapeHTML(rep.provider || 'Remote')} (${escapeHTML(rep.vcsKind || 'git')})</span>
              <span style="display:flex;gap:5px;flex-wrap:wrap;align-items:center">
                <span class="lib-val-pill ${rep.status === 'trusted' || rep.status === 'ssh-bypass' ? 'clean' : rep.status === 'warning' ? 'warn' : 'err'}">${escapeHTML(rep.status.toUpperCase())}</span>
                ${rep.tlsVersion ? `<span class="lib-val-pill muted">${escapeHTML(rep.tlsVersion)}</span>` : ''}
                ${rep.pinState ? `<span class="lib-val-pill ${rep.pinState === 'matched' || rep.pinState === 'self-signed-pinned' ? 'clean' : rep.pinState === 'pin-mismatch' ? 'err' : 'muted'}">Pin: ${escapeHTML(rep.pinState)}</span>` : ''}
                ${rep.chain && rep.chain.length ? `<button type="button" class="btn btn-primary" style="padding:2px 9px" id="gt-tls-pin" title="Save this server's SPKI &amp; Leaf SHA-256 into SQLite vcs_tls_pins">${rep.systemTrusted ? '📌 Pin Host SPKI' : '📌 Explicitly Trust &amp; Pin Self-Hosted Cert'}</button>` : ''}
              </span>
            </div>
            <p style="font-size:12.5px;margin:6px 0 8px;font-weight:600">${escapeHTML(rep.summary)}</p>
            ${rep.gitSslVerify ? `<div class="mini-card-sub" style="margin-bottom:8px">Git <code>http.sslVerify</code>: <strong>${escapeHTML(rep.gitSslVerify)}</strong></div>` : ''}

            <div style="display:flex;flex-direction:column;gap:5px;margin-bottom:10px">
              ${(rep.findings || []).map((f) => `
                <div style="padding:6px 8px;border-radius:4px;border:1px solid var(--border);background:${f.severity === 'critical' ? 'rgba(239,68,68,0.10)' : f.severity === 'warning' ? 'rgba(245,158,11,0.08)' : 'var(--bg-elev)'}">
                  <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
                    <span class="lib-val-pill ${f.severity === 'critical' ? 'err' : f.severity === 'warning' ? 'warn' : f.severity === 'ok' ? 'clean' : 'muted'}">${escapeHTML(f.code)}</span>
                    <strong style="font-size:12.5px">${escapeHTML(f.title)}</strong>
                  </div>
                  <div class="mini-card-sub" style="margin-top:3px">${escapeHTML(f.detail)}</div>
                </div>
              `).join('')}
            </div>

            ${(rep.chain || []).length ? `
              <div class="mini-card-head" style="margin-bottom:6px"><span>Verified Certificate Chain (${rep.chain.length})</span></div>
              <div style="display:flex;flex-direction:column;gap:6px">
                ${rep.chain.map((c, idx) => `
                  <div class="mini-card" style="padding:8px 10px">
                    <div class="mini-card-head">
                      <strong>${idx === 0 ? 'Leaf' : idx === rep.chain.length - 1 ? 'Root / Top' : `Intermediate #${idx}`}: ${escapeHTML(c.subjectCn || '(no CN)')}</strong>
                      <span class="lib-val-pill ${c.daysLeft < 14 ? 'warn' : 'muted'}">Expires ${escapeHTML(c.notAfter)} (${c.daysLeft}d) · ${escapeHTML(c.keyInfo)}</span>
                    </div>
                    <div class="mini-card-sub">Issuer: <strong>${escapeHTML(c.issuerCn)}</strong> ${c.issuerOrg ? `(${escapeHTML(c.issuerOrg)})` : ''} · Sig: ${escapeHTML(c.sigAlgorithm)} ${c.isSelfSigned ? '· Self-Signed' : ''}</div>
                    <div class="mini-card-sub" style="font-family:monospace;word-break:break-all;margin-top:3px">SPKI: ${escapeHTML(c.spkiSha256)}</div>
                    <div class="mini-card-sub" style="font-family:monospace;word-break:break-all">Leaf SHA-256: ${escapeHTML(c.leafSha256)}</div>
                  </div>
                `).join('')}
              </div>
            ` : ''}
          </div>
        ` : `
          <div class="mini-card" style="margin-bottom:14px">
            <div class="mini-card-head"><span>GitHub-Desktop-Style Universal TLS Scrutiny — Built in Pure Go</span><span class="lib-val-pill clean">Anti-On-Path Exfil ✓</span></div>
            <p class="mini-card-sub" style="line-height:1.55">Before every <strong>Pull</strong> and <strong>Push</strong>, Studio’s TLS Guard automatically checks: (1) No plaintext <code>http://</code> or <code>git://</code> downgrade; (2) <code>git config http.sslVerify</code> was not silently disabled; (3) TLS 1.2/1.3 + strong keys &amp; OS root verification; (4) On-path corporate / MITM proxy issuer detection (Zscaler, Netskope, Blue Coat, mitmproxy, rogue local roots on GitHub/GitLab/Codeberg); and (5) <strong>Universal SQLite SPKI Certificate Pinning (TOFU)</strong> across GitHub, GitLab, Codeberg, Forgejo/Gitea, self-hosted Git servers, SVN, and Fossil!</p>
          </div>
        `}

        <div class="mini-card-head" style="margin-bottom:8px">
          <span>Pinned VCS Hosts in SQLite (<code>vcs_tls_pins</code> — ${st.tlsPins.length})</span>
          <span class="mini-card-sub">Backed up automatically with studio.db</span>
        </div>
        <div class="css-ref-grid">
          ${st.tlsPins.map((p) => `
            <div class="mini-card">
              <div class="mini-card-head">
                <strong>${escapeHTML(p.host)}</strong>
                <span>
                  <span class="lib-val-pill clean">${escapeHTML(p.vcsKind)} · ${escapeHTML(p.provider)}</span>
                  ${p.allowSelfSign ? '<span class="lib-val-pill warn">Self-Signed</span>' : ''}
                  <button type="button" class="icon-mini" style="color:var(--error)" data-del-pin="${escapeHTML(p.host)}" title="Remove TLS Pin">×</button>
                </span>
              </div>
              <div class="mini-card-sub">Issuer: ${escapeHTML(p.issuerCn || '—')} · Expires: ${escapeHTML(p.notAfter || '—')}</div>
              <div class="mini-card-sub" style="font-family:monospace;word-break:break-all;margin-top:3px">${escapeHTML(p.spkiSha256)}</div>
              ${p.notes ? `<div class="mini-card-sub" style="margin-top:3px">${escapeHTML(p.notes)}</div>` : ''}
            </div>
          `).join('') || '<div class="mini-card-sub">No pinned hosts yet. Scrutinise any HTTPS remote above (or run Pull/Push) to record its SPKI fingerprint.</div>'}
        </div>
      </div>
    ` : !gs.hasGit ? '<div class="empty-state">Git is not installed on PATH. Install Git to manage branches, diffs, commits, and push/pull directly inside Studio (you can still use 🛡️ TLS Guard above to scrutinise any remote HTTPS host!).</div>' : !gs.isRepo ? '<div class="empty-state">The currently open project is not yet a Git repository. Click "Initialize Git Repository" above, or switch to 🛡️ TLS Guard to scrutinise any Git/SVN/Fossil remote.</div>' : `
      <div class="reader-body">
        <aside class="reader-toc" style="width:300px">
          <div class="reader-toc-head" style="display:flex;justify-content:space-between;align-items:center">
            <span>Changes (${(gs.files || []).length})</span>
            <button type="button" class="icon-mini" id="gt-stage-all">Stage All</button>
          </div>
          <div class="reader-toc-list" style="max-height:42%">
            ${(gs.files || []).map((f) => `
              <div class="ann-item" style="display:flex;align-items:center;gap:6px;padding:5px 7px" data-gt-diff="${escapeHTML(f.path)}" data-gt-staged="${f.staged ? '1' : '0'}">
                <span class="lib-val-pill ${f.staged ? 'clean' : 'warn'}" style="font-family:monospace">${escapeHTML((f.index + f.workTree).trim() || 'M')}</span>
                <span style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px" title="${escapeHTML(f.path)}">${escapeHTML(f.path)}</span>
                <button type="button" class="icon-mini" data-gt-toggle="${escapeHTML(f.path)}" data-gt-is-staged="${f.staged ? '1' : '0'}" title="${f.staged ? 'Unstage' : 'Stage'}">${f.staged ? '−' : '+'}</button>
              </div>
            `).join('') || '<div class="mini-card-sub" style="padding:8px">Working tree clean ✓</div>'}
          </div>
          <div style="padding:8px;border-top:1px solid var(--border);border-bottom:1px solid var(--border)">
            <textarea id="gt-msg" rows="3" placeholder="Commit message…" style="width:100%;background:var(--bg-input);color:var(--fg-strong);border:1px solid var(--border-strong);border-radius:4px;padding:6px;font-size:12px;resize:none">${escapeHTML(st.commitMsg)}</textarea>
            <button type="button" class="btn btn-primary btn-block" style="margin-top:6px" id="gt-commit">Commit Staged</button>
          </div>
          <div class="reader-toc-head">Recent Commits</div>
          <div class="reader-toc-list">
            ${(gs.commits || []).map((c) => `
              <div class="mini-card" style="margin-bottom:5px;padding:6px 8px">
                <div class="mini-card-head"><code style="color:var(--accent)">${escapeHTML(c.short)}</code><span class="mini-card-sub">${escapeHTML(c.date)}</span></div>
                <div style="font-size:12px">${escapeHTML(c.subject)}</div>
                <div class="mini-card-sub">${escapeHTML(c.author)}</div>
              </div>
            `).join('') || '<div class="mini-card-sub" style="padding:8px">No commits yet.</div>'}
          </div>
        </aside>

        <div class="font-studio-main">
          <div class="reader-toc-head" style="margin:-18px -24px 12px;padding:8px 16px">Diff Viewer ${st.diffFile ? `— ${escapeHTML(st.diffFile)}` : ''}</div>
          <pre class="git-diff-view">${st.diffText ? st.diffText.split('\n').map((l) => {
            const esc = escapeHTML(l);
            if (l.startsWith('+') && !l.startsWith('+++')) return `<span class="diff-add">${esc}</span>`;
            if (l.startsWith('-') && !l.startsWith('---')) return `<span class="diff-del">${esc}</span>`;
            if (l.startsWith('@@')) return `<span class="diff-hunk">${esc}</span>`;
            return esc;
          }).join('\n') : '<span class="mini-card-sub">Click any changed file on the left to inspect its diff.</span>'}</pre>
        </div>
      </div>
    `}
  `;

  const reload = () => { st.loaded = false; renderGitTab(container, tab, hooks); };
  container.querySelectorAll('[data-gtsub]').forEach((b) => {
    b.addEventListener('click', () => { st.sub = b.dataset.gtsub; renderGitTab(container, tab, hooks); });
  });
  container.querySelector('#gt-tls-kind')?.addEventListener('change', (e) => { st.tlsKind = e.target.value; });
  container.querySelector('#gt-tls-url')?.addEventListener('input', (e) => { st.tlsUrl = e.target.value; });
  const runTLSScrutiny = async () => {
    if (!st.tlsUrl.trim()) { hooks.toast('Enter an HTTPS remote URL to scrutinise'); return; }
    st.tlsBusy = true;
    renderGitTab(container, tab, hooks);
    try {
      st.tlsReport = await api.inspectRemoteTLS(st.tlsUrl.trim(), st.tlsKind);
      hooks.toast(st.tlsReport?.summary || 'TLS check complete');
    } catch (err) {
      hooks.toast(`TLS scrutiny failed: ${err}`);
    } finally {
      st.tlsBusy = false;
      renderGitTab(container, tab, hooks);
    }
  };
  container.querySelector('#gt-tls-check')?.addEventListener('click', runTLSScrutiny);
  container.querySelectorAll('[data-tls-preset]').forEach((b) => {
    b.addEventListener('click', () => {
      st.tlsUrl = b.dataset.tlsPreset;
      runTLSScrutiny();
    });
  });
  container.querySelector('#gt-tls-pin')?.addEventListener('click', async () => {
    const allowSelf = !st.tlsReport?.systemTrusted;
    const notes = window.prompt(`Optional trust note for ${st.tlsReport?.host || st.tlsUrl}:`, allowSelf ? 'Approved self-hosted VCS server' : `Verified ${st.tlsReport?.provider || 'remote'}`) ?? '';
    try {
      const pin = await api.pinRemoteTLS(st.tlsUrl.trim(), st.tlsKind, allowSelf, notes);
      hooks.toast(`Pinned SPKI for ${pin.host} in SQLite!`);
      st.tlsReport = await api.inspectRemoteTLS(st.tlsUrl.trim(), st.tlsKind);
      st.loaded = false;
      renderGitTab(container, tab, hooks);
    } catch (err) { hooks.toast(`Pin failed: ${err}`); }
  });
  container.querySelectorAll('[data-del-pin]').forEach((b) => {
    b.addEventListener('click', async () => {
      await api.deleteVCSTLSPin(b.dataset.delPin);
      hooks.toast(`Removed TLS pin for ${b.dataset.delPin}`);
      st.loaded = false;
      renderGitTab(container, tab, hooks);
    });
  });
  container.querySelector('#gt-refresh')?.addEventListener('click', reload);
  container.querySelector('#gt-init')?.addEventListener('click', async () => {
    try { await api.gitInit(); hooks.toast('Initialized Git repository'); reload(); } catch (err) { hooks.toast(String(err)); }
  });
  container.querySelector('#gt-stage-all')?.addEventListener('click', async () => {
    try { await api.gitStage('.'); hooks.toast('Staged all changes'); reload(); } catch (err) { hooks.toast(String(err)); }
  });
  container.querySelectorAll('[data-gt-toggle]').forEach((b) => {
    b.addEventListener('click', async (e) => {
      e.stopPropagation();
      try {
        if (b.dataset.gtIsStaged === '1') await api.gitUnstage(b.dataset.gtToggle);
        else await api.gitStage(b.dataset.gtToggle);
        reload();
      } catch (err) { hooks.toast(String(err)); }
    });
  });
  container.querySelectorAll('[data-gt-diff]').forEach((el) => {
    el.addEventListener('click', async () => {
      st.diffFile = el.dataset.gtDiff;
      try {
        st.diffText = await api.gitDiff(st.diffFile, el.dataset.gtStaged === '1');
        if (!st.diffText) st.diffText = await api.gitDiff(st.diffFile, false);
        renderGitTab(container, tab, hooks);
      } catch (err) { hooks.toast(String(err)); }
    });
  });
  container.querySelector('#gt-msg')?.addEventListener('input', (e) => { st.commitMsg = e.target.value; });
  container.querySelector('#gt-commit')?.addEventListener('click', async () => {
    try {
      const out = await api.gitCommit(st.commitMsg);
      st.commitMsg = '';
      st.diffText = '';
      hooks.toast(`Committed! ${out.split('\n')[0] || ''}`);
      reload();
    } catch (err) { hooks.toast(`Commit failed: ${err}`); }
  });
  container.querySelector('#gt-branch')?.addEventListener('change', async (e) => {
    try { await api.gitSwitchBranch(e.target.value, false); hooks.toast(`Switched to ${e.target.value}`); reload(); } catch (err) { hooks.toast(String(err)); }
  });
  container.querySelector('#gt-new-br')?.addEventListener('click', async () => {
    const b = window.prompt('New branch name:');
    if (!b || !b.trim()) return;
    try { await api.gitSwitchBranch(b.trim(), true); hooks.toast(`Created branch ${b.trim()}`); reload(); } catch (err) { hooks.toast(String(err)); }
  });
  container.querySelector('#gt-pull')?.addEventListener('click', async () => {
    try { const out = await api.gitPull(); hooks.toast(`Pull: ${out || 'Up to date'}`); reload(); } catch (err) { hooks.toast(`Pull blocked/failed: ${err}`); }
  });
  container.querySelector('#gt-push')?.addEventListener('click', async () => {
    try { const out = await api.gitPush(); hooks.toast(`Push complete ${out || ''}`); reload(); } catch (err) { hooks.toast(`Push blocked/failed: ${err}`); }
  });
}

// =============================================================================
// 5. ONIXEDIT REPLACEMENT — FULL ONIX FOR BOOKS 3.0 STUDIO (Import 2.1/3.0, Multi-Edition, Validate & Export)
// =============================================================================
const ONIX_ROLES = [
  ['A01', 'A01 — Author'],
  ['B01', 'B01 — Editor'],
  ['A12', 'A12 — Illustrator'],
  ['B06', 'B06 — Translator'],
  ['A23', 'A23 — Foreword By'],
  ['A08', 'A08 — Photographer'],
];

export async function renderONIXTab(container, tab, hooks) {
  if (!tab.onixState) {
    const initial = await api.loadONIXFromProject().catch(() => ({
      title: 'Untitled Book', productForm: 'EA', epubProtection: '00', language: 'eng',
      contributors: [{ role: 'A01', personName: '' }], bisacCode: 'FIC000000', themaCode: 'FBA',
      publisher: 'Motley Press', imprint: 'Motley Press', publishingStatus: '04',
      pubDate: new Date().toISOString().slice(0, 10).replace(/-/g, ''),
      copyrightYear: new Date().getUTCFullYear().toString(),
      salesRightsIncluded: 'WORLD', trimWidthIn: 5, trimHeightIn: 8, pageCount: 0,
      prices: [{ priceType: '01', amount: 9.99, currency: 'GBP', territory: 'GB' }],
      senderName: 'Motley Press', senderEmail: 'metadata@motleypress.example',
    }));
    tab.onixState = { products: [initial], activeIdx: 0, sub: 'identity', sourceFile: '', res: null, clNum: 0, clQuery: '', clLists: null, revisions: null, diffRev: null, revTag: '', revMsg: '' };
  }
  const st = tab.onixState;
  if (!st.products.length) {
    st.products.push(await api.loadONIXFromProject());
  }
  if (st.activeIdx >= st.products.length) st.activeIdx = st.products.length - 1;
  const p = st.products[st.activeIdx];
  if (!Array.isArray(p.contributors) || !p.contributors.length) p.contributors = [{ role: 'A01', personName: '' }];
  if (!Array.isArray(p.prices) || !p.prices.length) p.prices = [{ priceType: '01', amount: 9.99, currency: 'GBP', territory: 'GB' }];

  st.res = await api.generateONIXProducts(st.products);
  if (st.sub === 'codelists' && !st.clLists) {
    st.clLists = (await api.searchONIXCodeLists(st.clNum || 0, st.clQuery || '').catch(() => [])) || [];
  }
  if (st.sub === 'revisions' && !st.revisions) {
    st.revisions = (await api.listONIXRevisions().catch(() => [])) || [];
  }
  const errCnt = (st.res?.errors || []).length;
  const warnCnt = (st.res?.warnings || []).length;

  container.className = 'special-tab-view reader-shell';
  container.innerHTML = `
    <div class="reader-toolbar">
      <div class="reader-tb-group">
        <span class="reader-book-title">ONIX for Books 3.0 Studio (ONIXEdit Replacement)</span>
        <span class="lib-val-pill ${errCnt ? 'err' : warnCnt ? 'warn' : 'clean'}">${errCnt ? `✕ ${errCnt} err` : warnCnt ? `⚠ ${warnCnt} warn` : '✓ Valid ONIX 3.0'}</span>
      </div>
      <div class="reader-tb-group">
        <button type="button" class="small-btn" id="ox-open-xml" title="Import &amp; edit an existing ONIX 2.1 or 3.0 XML file">Open ONIX XML…</button>
        <button type="button" class="small-btn" id="ox-load-proj" title="Load active project metadata.json">Load metadata.json</button>
        <button type="button" class="small-btn" id="ox-copy">Copy XML</button>
        <button type="button" class="btn btn-primary" style="padding:3px 10px" id="ox-export">Export ONIX 3.0 XML…</button>
      </div>
    </div>

    <div class="reader-body">
      <aside class="reader-toc" style="width:230px">
        <div class="reader-toc-head" style="display:flex;align-items:center;justify-content:space-between">
          <span>Products (${st.products.length})</span>
          <button type="button" class="icon-mini" id="ox-add-prod" title="Add another edition (e.g. Paperback / Hardback / EPUB)">+ Edition</button>
        </div>
        <div class="reader-toc-list">
          ${st.products.map((pr, idx) => `
            <div class="ann-item ${idx === st.activeIdx ? 'active-btn' : ''}" data-ox-prod="${idx}">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:4px">
                <strong style="font-size:12px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escapeHTML(pr.title || 'Untitled')}</strong>
                ${st.products.length > 1 ? `<button type="button" class="icon-mini" data-ox-del-prod="${idx}" title="Remove edition">×</button>` : ''}
              </div>
              <div class="mini-card-sub">${escapeHTML(pr.productForm || 'EA')} · ${escapeHTML(pr.isbn13 || 'No ISBN')}</div>
            </div>
          `).join('')}
        </div>
        ${st.sourceFile ? `<div class="mini-card-sub" style="padding:8px;border-top:1px solid var(--border);word-break:break-all">Loaded: ${escapeHTML(st.sourceFile)}</div>` : ''}
      </aside>

      <div style="flex:1;display:flex;flex-direction:column;min-width:0;overflow:hidden">
        <div class="lib-shelves-strip">
          ${[
            ['identity', '1. Identity & Print'],
            ['contributors', `2. Contributors (${p.contributors.length})`],
            ['subjects', '3. Subjects & Blurb'],
            ['markets', `4. Rights & Prices (${p.prices.length})`],
            ['xml', `5. ONIX 3.0 XML & QA (${errCnt + warnCnt})`],
            ['codelists', '6. Code Lists (EDItEUR 3.0/3.1)'],
            ['revisions', `7. Version Control & Export${st.revisions ? ` (${st.revisions.length})` : ''}`],
          ].map(([k, lbl]) => `<button type="button" class="pill-tab ${st.sub === k ? 'active' : ''}" data-ox-sub="${k}">${lbl}</button>`).join('')}
        </div>

        <div class="font-studio-main">
          ${st.sub === 'identity' ? `
            <div class="field-row">
              <div class="field"><label>Title</label><input type="text" data-ox-f="title" value="${escapeHTML(p.title || '')}"/></div>
              <div class="field"><label>Subtitle</label><input type="text" data-ox-f="subtitle" value="${escapeHTML(p.subtitle || '')}"/></div>
            </div>
            <div class="field-row">
              <div class="field"><label>ISBN-13 (Check-Digit Validated)</label><input type="text" data-ox-f="isbn13" value="${escapeHTML(p.isbn13 || '')}" placeholder="978-0-306-40615-7"/></div>
              <div class="field"><label>Record Reference</label><input type="text" data-ox-f="recordReference" value="${escapeHTML(p.recordReference || '')}"/></div>
            </div>
            <div class="field-row">
              <div class="field"><label>EAN (Optional)</label><input type="text" data-ox-f="ean" value="${escapeHTML(p.ean || '')}"/></div>
              <div class="field"><label>DOI (Optional)</label><input type="text" data-ox-f="doi" value="${escapeHTML(p.doi || '')}"/></div>
            </div>
            <div class="field-row">
              <div class="field"><label>Series Title</label><input type="text" data-ox-f="seriesTitle" value="${escapeHTML(p.seriesTitle || '')}"/></div>
              <div class="field"><label>Series Number</label><input type="text" data-ox-f="seriesNumber" value="${escapeHTML(p.seriesNumber || '')}"/></div>
            </div>
            <div class="field-row">
              <div class="field"><label>Product Form (List 150)</label>
                <select data-ox-f="productForm">
                  <option value="EA" ${p.productForm === 'EA' ? 'selected' : ''}>EA — Digital EPUB (Delivered Electronically)</option>
                  <option value="EB" ${p.productForm === 'EB' ? 'selected' : ''}>EB — Digital Download &amp; Online</option>
                  <option value="ED" ${p.productForm === 'ED' ? 'selected' : ''}>ED — Digital Download</option>
                  <option value="BC" ${p.productForm === 'BC' ? 'selected' : ''}>BC — Trade Paperback / Softback</option>
                  <option value="BB" ${p.productForm === 'BB' ? 'selected' : ''}>BB — Hardback</option>
                  <option value="BE" ${p.productForm === 'BE' ? 'selected' : ''}>BE — Spiral Bound</option>
                  <option value="BF" ${p.productForm === 'BF' ? 'selected' : ''}>BF — Pamphlet / Chapbook</option>
                  <option value="AJ" ${p.productForm === 'AJ' ? 'selected' : ''}>AJ — Downloadable Audiobook</option>
                </select>
              </div>
              <div class="field"><label>EPUB Technical Protection (List 144)</label>
                <select data-ox-f="epubProtection">
                  <option value="00" ${p.epubProtection === '00' ? 'selected' : ''}>00 — None (DRM-Free · Recommended)</option>
                  <option value="02" ${p.epubProtection === '02' ? 'selected' : ''}>02 — Digital Watermarking (Social DRM)</option>
                  <option value="03" ${p.epubProtection === '03' ? 'selected' : ''}>03 — Adobe DRM (ADEPT)</option>
                  <option value="04" ${p.epubProtection === '04' ? 'selected' : ''}>04 — Apple FairPlay DRM</option>
                  <option value="06" ${p.epubProtection === '06' ? 'selected' : ''}>06 — Readium LCP DRM</option>
                </select>
              </div>
            </div>
            <div class="field-row">
              <div class="field"><label>Trim Width (in)</label><input type="number" step="0.1" data-ox-num="trimWidthIn" value="${p.trimWidthIn || 5}"/></div>
              <div class="field"><label>Trim Height (in)</label><input type="number" step="0.1" data-ox-num="trimHeightIn" value="${p.trimHeightIn || 8}"/></div>
            </div>
            <div class="field-row">
              <div class="field"><label>Page Count / Extent</label><input type="number" data-ox-int="pageCount" value="${p.pageCount || 0}"/></div>
              <div class="field"><label>Language (ISO 639-2/B)</label><input type="text" data-ox-f="language" value="${escapeHTML(p.language || 'eng')}"/></div>
            </div>
            <div class="field-row">
              <div class="field"><label>Publisher</label><input type="text" data-ox-f="publisher" value="${escapeHTML(p.publisher || '')}"/></div>
              <div class="field"><label>Imprint</label><input type="text" data-ox-f="imprint" value="${escapeHTML(p.imprint || '')}"/></div>
            </div>
            <div class="field-row">
              <div class="field"><label>Publishing Status</label>
                <select data-ox-f="publishingStatus">
                  <option value="02" ${p.publishingStatus === '02' ? 'selected' : ''}>02 — Forthcoming</option>
                  <option value="04" ${p.publishingStatus === '04' ? 'selected' : ''}>04 — Active</option>
                  <option value="07" ${p.publishingStatus === '07' ? 'selected' : ''}>07 — Out of Print</option>
                </select>
              </div>
              <div class="field"><label>Pub Date (YYYYMMDD)</label><input type="text" data-ox-f="pubDate" value="${escapeHTML(p.pubDate || '')}"/></div>
            </div>
          ` : st.sub === 'contributors' ? `
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
              <strong>Contributors (Authors, Editors, Illustrators, Translators)</strong>
              <button type="button" class="btn btn-primary" id="ox-add-contrib">+ Add Contributor</button>
            </div>
            ${p.contributors.map((c, ci) => `
              <div class="mini-card">
                <div class="field-row">
                  <div class="field"><label>Role</label>
                    <select data-ox-crole="${ci}">
                      ${ONIX_ROLES.map(([code, lbl]) => `<option value="${code}" ${c.role === code ? 'selected' : ''}>${lbl}</option>`).join('')}
                    </select>
                  </div>
                  <div class="field"><label>Person Name</label><input type="text" data-ox-cname="${ci}" value="${escapeHTML(c.personName || '')}"/></div>
                </div>
                <div class="field"><label>Biographical Note (Optional)</label><textarea rows="2" data-ox-cbio="${ci}">${escapeHTML(c.bio || '')}</textarea></div>
                ${p.contributors.length > 1 ? `<button type="button" class="small-btn" style="color:var(--error)" data-ox-del-c="${ci}">Remove Contributor</button>` : ''}
              </div>
            `).join('')}
          ` : st.sub === 'subjects' ? `
            <div class="field-row">
              <div class="field"><label>Main BISAC Code (Scheme 10)</label><input type="text" data-ox-f="bisacCode" value="${escapeHTML(p.bisacCode || '')}" placeholder="e.g. FIC009000"/></div>
              <div class="field"><label>THEMA Subject Code (Scheme 93)</label><input type="text" data-ox-f="themaCode" value="${escapeHTML(p.themaCode || '')}" placeholder="e.g. FBA"/></div>
            </div>
            <div class="field"><label>Keywords (Scheme 20, semicolon-separated)</label><input type="text" data-ox-f="keywords" value="${escapeHTML(p.keywords || '')}" placeholder="micropublishing; gothic; typographic edition"/></div>
            <div class="field"><label>Main Marketing Description / Blurb (TextType 03)</label><textarea rows="8" data-ox-f="blurb">${escapeHTML(p.blurb || '')}</textarea></div>
          ` : st.sub === 'markets' ? `
            <div class="field-row">
              <div class="field"><label>Sales Rights Included (Regions/Countries)</label><input type="text" data-ox-f="salesRightsIncluded" value="${escapeHTML(p.salesRightsIncluded || 'WORLD')}"/></div>
              <div class="field"><label>Countries Excluded (Optional ISO-2, e.g. US CA)</label><input type="text" data-ox-f="salesRightsExcluded" value="${escapeHTML(p.salesRightsExcluded || '')}"/></div>
            </div>
            <div class="field-row">
              <div class="field"><label>Sender Name</label><input type="text" data-ox-f="senderName" value="${escapeHTML(p.senderName || '')}"/></div>
              <div class="field"><label>Sender Email</label><input type="text" data-ox-f="senderEmail" value="${escapeHTML(p.senderEmail || '')}"/></div>
            </div>
            <div style="display:flex;justify-content:space-between;align-items:center;margin:10px 0 8px">
              <strong>Multi-Currency Trade Prices</strong>
              <button type="button" class="btn btn-primary" id="ox-add-price">+ Add Market Price</button>
            </div>
            ${p.prices.map((pr, pi) => `
              <div class="mini-card" style="display:grid;grid-template-columns:130px 100px 90px 1fr auto;gap:8px;align-items:end">
                <div class="field" style="margin:0"><label>Price Type</label>
                  <select data-ox-ptype="${pi}">
                    <option value="01" ${pr.priceType === '01' ? 'selected' : ''}>01 — Excl Tax</option>
                    <option value="02" ${pr.priceType === '02' ? 'selected' : ''}>02 — Incl Tax</option>
                  </select>
                </div>
                <div class="field" style="margin:0"><label>Amount</label><input type="number" step="0.01" data-ox-pamt="${pi}" value="${pr.amount}"/></div>
                <div class="field" style="margin:0"><label>Currency</label>
                  <select data-ox-pcurr="${pi}">
                    ${['GBP', 'USD', 'EUR', 'JPY', 'KRW', 'CNY', 'AUD', 'CAD', 'CHF', 'HKD', 'SGD', 'SEK', 'NOK', 'NZD', 'INR', 'MXN', 'TWD', 'ZAR', 'BRL', 'DKK', 'PLN', 'THB', 'ILS', 'TRY', 'AED', 'SAR', 'CZK', 'HUF', 'RON', 'ISK', 'MYR', 'IDR', 'PHP'].map((c) => `<option value="${c}" ${pr.currency === c ? 'selected' : ''}>${c}</option>`).join('')}
                  </select>
                </div>
                <div class="field" style="margin:0"><label>Territory</label><input type="text" data-ox-pterr="${pi}" value="${escapeHTML(pr.territory || 'WORLD')}"/></div>
                ${p.prices.length > 1 ? `<button type="button" class="icon-mini" style="color:var(--error);margin-bottom:5px" data-ox-del-p="${pi}">×</button>` : '<span></span>'}
              </div>
            `).join('')}
          ` : st.sub === 'codelists' ? `
            <div class="mini-card" style="margin-bottom:10px">
              <div class="mini-card-head" style="flex-wrap:wrap;gap:6px">
                <span><strong>Official EDItEUR ONIX for Books 3.0 / 3.1 Code Lists</strong></span>
                <span class="lib-val-pill clean">15 Core Trade Lists · EAA 2025 List 196 Included</span>
              </div>
              <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">
                <select id="ox-cl-num" style="background:var(--bg-input);color:var(--fg);border:1px solid var(--border);border-radius:4px;padding:4px 8px;font-size:12px">
                  <option value="0" ${!st.clNum ? 'selected' : ''}>All 15 Core ONIX Lists</option>
                  <option value="1" ${st.clNum === 1 ? 'selected' : ''}>List 1 — Notification Type</option>
                  <option value="5" ${st.clNum === 5 ? 'selected' : ''}>List 5 — Product ID Type</option>
                  <option value="15" ${st.clNum === 15 ? 'selected' : ''}>List 15 — Title Type</option>
                  <option value="17" ${st.clNum === 17 ? 'selected' : ''}>List 17 — Contributor Role (MARC Crosswalk)</option>
                  <option value="27" ${st.clNum === 27 ? 'selected' : ''}>List 27 — Subject Scheme (Thema/BISAC/DDC)</option>
                  <option value="45" ${st.clNum === 45 ? 'selected' : ''}>List 45 — Publishing Role</option>
                  <option value="58" ${st.clNum === 58 ? 'selected' : ''}>List 58 — Price Type</option>
                  <option value="64" ${st.clNum === 64 ? 'selected' : ''}>List 64 — Publishing Status</option>
                  <option value="74" ${st.clNum === 74 ? 'selected' : ''}>List 74 — Language Code (ISO 639-2/B)</option>
                  <option value="81" ${st.clNum === 81 ? 'selected' : ''}>List 81 — Product Content Type</option>
                  <option value="96" ${st.clNum === 96 ? 'selected' : ''}>List 96 — Currency Code</option>
                  <option value="144" ${st.clNum === 144 ? 'selected' : ''}>List 144 — E-Pub Protection (DRM / LCP)</option>
                  <option value="150" ${st.clNum === 150 ? 'selected' : ''}>List 150 — Product Form</option>
                  <option value="175" ${st.clNum === 175 ? 'selected' : ''}>List 175 — Product Form Detail (E101 EPUB)</option>
                  <option value="196" ${st.clNum === 196 ? 'selected' : ''}>List 196 — E-Pub Accessibility (EAA 2025 / WCAG)</option>
                </select>
                <input type="text" id="ox-cl-q" value="${escapeHTML(st.clQuery || '')}" placeholder="Search ONIX codes (e.g. LCP, WCAG, Thema, A01, E101, nno, mlt)…" style="flex:1;min-width:200px;background:var(--bg-input);color:var(--fg);border:1px solid var(--border);border-radius:4px;padding:4px 8px;font-size:12px"/>
              </div>
            </div>
            <div style="display:flex;flex-direction:column;gap:10px;max-height:62vh;overflow:auto">
              ${(st.clLists || []).map((cl) => `
                <div class="mini-card">
                  <div class="mini-card-head" style="flex-wrap:wrap;gap:6px">
                    <span><strong>List ${cl.listNumber} · ${escapeHTML(cl.name)}</strong></span>
                    <code style="font-size:11px;color:var(--accent)">${escapeHTML(cl.xmlTag)}</code>
                  </div>
                  <div class="mini-card-sub" style="margin:3px 0 8px">${escapeHTML(cl.description)}</div>
                  <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:6px">
                    ${(cl.entries || []).map((e) => `
                      <div style="padding:5px 7px;border:1px solid var(--border);border-radius:4px;background:var(--bg-elev);display:flex;align-items:flex-start;justify-content:space-between;gap:6px">
                        <div style="min-width:0">
                          <div><code style="font-weight:700;color:var(--accent)">${escapeHTML(e.code)}</code> <strong>${escapeHTML(e.label)}</strong></div>
                          ${e.description ? `<div class="mini-card-sub" style="font-size:10.5px;margin-top:2px">${escapeHTML(e.description)}</div>` : ''}
                        </div>
                        <button type="button" class="icon-mini" data-ox-copy-code="${escapeHTML(e.code)}" title="Copy code ${escapeHTML(e.code)}">📋</button>
                      </div>
                    `).join('')}
                  </div>
                </div>
              `).join('') || '<div class="mini-card-sub">No matching ONIX 3.0 / 3.1 codes found.</div>'}
            </div>
          ` : st.sub === 'revisions' ? `
            <div class="mini-card" style="margin-bottom:10px">
              <div class="mini-card-head" style="flex-wrap:wrap;gap:6px">
                <span><strong>Export Current ONIX Feed (${st.products.length} product(s))</strong></span>
                <span class="lib-val-pill clean">Pure-Go Multi-Format · 3 Relational Sheets (Products · Contributors · Prices)</span>
              </div>
              <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">
                <button type="button" class="btn btn-primary" style="padding:4px 10px" data-ox-exp="xml">📄 ONIX 3.0 XML (.xml)</button>
                <button type="button" class="small-btn" data-ox-exp="xlsx">📊 Excel Workbook (.xlsx)</button>
                <button type="button" class="small-btn" data-ox-exp="xls">📗 Legacy Excel (.xls)</button>
                <button type="button" class="small-btn" data-ox-exp="ods">📘 LibreOffice / OpenDocument (.ods)</button>
                <button type="button" class="small-btn" data-ox-exp="numbers" title="Exports a clean 3-sheet .xlsx workbook natively readable by Apple Numbers on macOS/iPadOS">🍎 Apple Numbers (.xlsx)</button>
                <button type="button" class="small-btn" data-ox-exp="csv">📋 CSV UTF-8 (.csv)</button>
                <button type="button" class="small-btn" data-ox-exp="tsv">📑 TSV (.tsv)</button>
              </div>
              <div class="mini-card-sub" style="margin-top:6px">All spreadsheet workbooks include 3 structured tabs (<strong>Products</strong>, <strong>Contributors</strong> with List 17 role labels, and <strong>Prices &amp; Markets</strong>) with UTF-8 Unicode preservation for Esperanto, Norwegian, Maltese, Greek &amp; Hebrew.</div>
            </div>

            <div class="mini-card" style="margin-bottom:10px">
              <div class="mini-card-head">
                <span><strong>Commit New ONIX Version Snapshot (SQLite Version Control)</strong></span>
                <span class="lib-val-pill muted">SHA-256 Verified · Portable DB Backup</span>
              </div>
              <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">
                <input type="text" id="ox-rev-tag" value="${escapeHTML(st.revTag || '')}" placeholder="Tag (e.g. v1.0, v1.1-ingram)…" style="width:180px;background:var(--bg-input);color:var(--fg);border:1px solid var(--border);border-radius:4px;padding:5px 8px;font-size:12px"/>
                <input type="text" id="ox-rev-msg" value="${escapeHTML(st.revMsg || '')}" placeholder="Change notes (e.g. Added 5×8 paperback ISBN, updated GBP/EUR prices &amp; Thema 93)…" style="flex:1;min-width:220px;background:var(--bg-input);color:var(--fg);border:1px solid var(--border);border-radius:4px;padding:5px 8px;font-size:12px"/>
                <button type="button" class="btn btn-primary" style="padding:4px 12px" id="ox-commit-rev">💾 Commit Revision</button>
              </div>
            </div>

            ${st.diffRev ? (() => {
              const oldLines = (st.diffRev.xmlContent || '').split('\n');
              const newLines = (st.res?.xml || '').split('\n');
              const oldSet = new Set(oldLines);
              const newSet = new Set(newLines);
              const diffHTML = [];
              oldLines.forEach((l) => {
                if (!newSet.has(l) && l.trim()) diffHTML.push(`<div style="color:#f87171;background:rgba(248,113,113,0.10);padding:0 6px">- ${escapeHTML(l)}</div>`);
              });
              newLines.forEach((l) => {
                if (!oldSet.has(l) && l.trim()) diffHTML.push(`<div style="color:#4ade80;background:rgba(74,222,128,0.10);padding:0 6px">+ ${escapeHTML(l)}</div>`);
              });
              return `
                <div class="mini-card" style="margin-bottom:10px;border-left:3px solid var(--accent)">
                  <div class="mini-card-head">
                    <span><strong>XML Diff: ${escapeHTML(st.diffRev.versionTag)} → Current Working Draft</strong></span>
                    <button type="button" class="small-btn" id="ox-close-diff">Close Diff</button>
                  </div>
                  <div style="font-family:Consolas,monospace;font-size:11.5px;max-height:210px;overflow:auto;margin-top:6px;line-height:1.45">
                    ${diffHTML.length ? diffHTML.join('') : '<div class="mini-card-sub">✨ Identical — zero XML differences between this committed version and your current draft!</div>'}
                  </div>
                </div>
              `;
            })() : ''}

            <div style="display:flex;flex-direction:column;gap:6px;max-height:44vh;overflow:auto">
              ${(st.revisions || []).map((r) => `
                <div class="mini-card" style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
                  <div style="min-width:0;flex:1">
                    <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                      <code style="font-weight:700;color:var(--accent)">${escapeHTML(r.versionTag)}</code>
                      <strong>${escapeHTML(r.commitMessage || 'ONIX snapshot')}</strong>
                      <span class="lib-val-pill muted">${r.productCount} prod · ONIX ${escapeHTML(r.onixRelease)}</span>
                      <span class="lib-val-pill ${r.errorsCount ? 'err' : r.warningsCount ? 'warn' : 'clean'}">${r.errorsCount ? `${r.errorsCount} err` : r.warningsCount ? `${r.warningsCount} warn` : '✓ Clean'}</span>
                    </div>
                    <div class="mini-card-sub" style="margin-top:2px;font-family:monospace">
                      ${escapeHTML(r.createdAt || '')} · SHA-256: ${escapeHTML((r.sha256 || '').slice(0, 16))}…
                    </div>
                  </div>
                  <div style="display:flex;gap:4px;flex-wrap:wrap">
                    <button type="button" class="small-btn" data-ox-rev-diff="${r.id}">± Diff</button>
                    <button type="button" class="small-btn" data-ox-rev-restore="${r.id}">↺ Restore</button>
                    <button type="button" class="small-btn" data-ox-rev-exp-xlsx="${r.id}">📊 .xlsx</button>
                    <button type="button" class="small-btn" style="color:var(--error)" data-ox-rev-del="${r.id}">✕</button>
                  </div>
                </div>
              `).join('') || '<div class="mini-card-sub">No committed ONIX revisions yet. Click <strong>💾 Commit Revision</strong> above to record your first SHA-256 versioned feed snapshot!</div>'}
            </div>
          ` : `
            ${(st.res?.errors || []).map((e) => `<div class="mini-card" style="border-left:3px solid var(--error);margin-bottom:6px">✕ ${escapeHTML(e)}</div>`).join('')}
            ${(st.res?.warnings || []).map((w) => `<div class="mini-card" style="border-left:3px solid var(--warning);margin-bottom:6px">⚠ ${escapeHTML(w)}</div>`).join('')}
            <pre class="sql-ddl" style="margin:0;white-space:pre;overflow:auto;max-height:65vh">${escapeHTML(st.res?.xml || '')}</pre>
          `}
        </div>
      </div>
    </div>
  `;

  container.querySelectorAll('[data-ox-sub]').forEach((b) => b.addEventListener('click', () => {
    st.sub = b.dataset.oxSub;
    if (st.sub === 'codelists') st.clLists = null;
    if (st.sub === 'revisions') st.revisions = null;
    renderONIXTab(container, tab, hooks);
  }));
  container.querySelectorAll('[data-ox-exp]').forEach((b) => {
    b.addEventListener('click', async () => {
      const fmt = b.dataset.oxExp;
      try {
        const saved = await api.exportONIXFormatDialog(st.products, fmt);
        if (saved) hooks.toast(`Exported ONIX (${fmt.toUpperCase()}) → ${saved}`);
      } catch (err) { hooks.toast(`Export failed: ${err}`); }
    });
  });
  container.querySelector('#ox-commit-rev')?.addEventListener('click', async () => {
    const tag = container.querySelector('#ox-rev-tag')?.value.trim() || '';
    const msg = container.querySelector('#ox-rev-msg')?.value.trim() || 'ONIX catalog snapshot';
    try {
      const rev = await api.commitONIXRevision(st.products, tag, msg, 'catalog');
      st.revTag = '';
      st.revMsg = '';
      st.revisions = null;
      hooks.toast(`Committed ONIX revision ${rev.versionTag} (SHA-256 ${rev.sha256.slice(0, 12)}…)`);
      renderONIXTab(container, tab, hooks);
    } catch (err) { hooks.toast(`Commit failed: ${err}`); }
  });
  container.querySelector('#ox-close-diff')?.addEventListener('click', () => {
    st.diffRev = null;
    renderONIXTab(container, tab, hooks);
  });
  container.querySelectorAll('[data-ox-rev-diff]').forEach((b) => {
    b.addEventListener('click', async () => {
      try {
        st.diffRev = await api.getONIXRevision(Number(b.dataset.oxRevDiff));
        renderONIXTab(container, tab, hooks);
      } catch (err) { hooks.toast(`Diff failed: ${err}`); }
    });
  });
  container.querySelectorAll('[data-ox-rev-restore]').forEach((b) => {
    b.addEventListener('click', async () => {
      try {
        const full = await api.getONIXRevision(Number(b.dataset.oxRevRestore));
        const parsed = JSON.parse(full.productsJson || '[]');
        if (Array.isArray(parsed) && parsed.length) {
          st.products = parsed;
          st.activeIdx = 0;
          st.diffRev = null;
          hooks.toast(`Restored ONIX ${full.versionTag} (${parsed.length} product(s)) into working draft!`);
          renderONIXTab(container, tab, hooks);
        }
      } catch (err) { hooks.toast(`Restore failed: ${err}`); }
    });
  });
  container.querySelectorAll('[data-ox-rev-exp-xlsx]').forEach((b) => {
    b.addEventListener('click', async () => {
      try {
        const full = await api.getONIXRevision(Number(b.dataset.oxRevExpXlsx));
        const parsed = JSON.parse(full.productsJson || '[]');
        const saved = await api.exportONIXFormatDialog(parsed, 'xlsx');
        if (saved) hooks.toast(`Exported revision ${full.versionTag} → ${saved}`);
      } catch (err) { hooks.toast(`Export failed: ${err}`); }
    });
  });
  container.querySelectorAll('[data-ox-rev-del]').forEach((b) => {
    b.addEventListener('click', async () => {
      if (!window.confirm('Delete this saved ONIX revision from SQLite history?')) return;
      await api.deleteONIXRevision(Number(b.dataset.oxRevDel));
      st.revisions = null;
      st.diffRev = null;
      renderONIXTab(container, tab, hooks);
    });
  });
  container.querySelector('#ox-cl-num')?.addEventListener('change', (e) => {
    st.clNum = Number(e.target.value) || 0;
    st.clLists = null;
    renderONIXTab(container, tab, hooks);
  });
  container.querySelector('#ox-cl-q')?.addEventListener('input', (e) => {
    st.clQuery = e.target.value;
    st.clLists = null;
    renderONIXTab(container, tab, hooks).then(() => {
      const inp = container.querySelector('#ox-cl-q');
      if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
    });
  });
  container.querySelectorAll('[data-ox-copy-code]').forEach((b) => {
    b.addEventListener('click', () => {
      navigator.clipboard?.writeText(b.dataset.oxCopyCode || '').catch(() => {});
      hooks.toast(`Copied ONIX code "${b.dataset.oxCopyCode}"`);
    });
  });
  container.querySelectorAll('[data-ox-prod]').forEach((el) => el.addEventListener('click', (e) => {
    if (e.target.dataset.oxDelProd !== undefined) return;
    st.activeIdx = Number(el.dataset.oxProd);
    renderONIXTab(container, tab, hooks);
  }));
  container.querySelectorAll('[data-ox-del-prod]').forEach((b) => b.addEventListener('click', (e) => {
    e.stopPropagation();
    st.products.splice(Number(b.dataset.oxDelProd), 1);
    st.activeIdx = Math.max(0, st.activeIdx - 1);
    renderONIXTab(container, tab, hooks);
  }));
  container.querySelector('#ox-add-prod').addEventListener('click', () => {
    const clone = structuredClone(p);
    clone.productForm = p.productForm === 'EA' ? 'BC' : 'EA';
    clone.isbn13 = '';
    clone.recordReference = '';
    st.products.push(clone);
    st.activeIdx = st.products.length - 1;
    renderONIXTab(container, tab, hooks);
  });
  container.querySelectorAll('[data-ox-f]').forEach((el) => el.addEventListener('input', () => { p[el.dataset.oxF] = el.value; }));
  container.querySelectorAll('[data-ox-num]').forEach((el) => el.addEventListener('input', () => { p[el.dataset.oxNum] = parseFloat(el.value) || 0; }));
  container.querySelectorAll('[data-ox-int]').forEach((el) => el.addEventListener('input', () => { p[el.dataset.oxInt] = parseInt(el.value, 10) || 0; }));
  container.querySelector('#ox-add-contrib')?.addEventListener('click', () => { p.contributors.push({ role: 'B01', personName: '', bio: '' }); renderONIXTab(container, tab, hooks); });
  container.querySelectorAll('[data-ox-crole]').forEach((el) => el.addEventListener('change', () => { p.contributors[Number(el.dataset.oxCrole)].role = el.value; }));
  container.querySelectorAll('[data-ox-cname]').forEach((el) => el.addEventListener('input', () => { p.contributors[Number(el.dataset.oxCname)].personName = el.value; }));
  container.querySelectorAll('[data-ox-cbio]').forEach((el) => el.addEventListener('input', () => { p.contributors[Number(el.dataset.oxCbio)].bio = el.value; }));
  container.querySelectorAll('[data-ox-del-c]').forEach((b) => b.addEventListener('click', () => { p.contributors.splice(Number(b.dataset.oxDelC), 1); renderONIXTab(container, tab, hooks); }));
  container.querySelector('#ox-add-price')?.addEventListener('click', () => { p.prices.push({ priceType: '01', amount: 12.99, currency: 'USD', territory: 'US' }); renderONIXTab(container, tab, hooks); });
  container.querySelectorAll('[data-ox-ptype]').forEach((el) => el.addEventListener('change', () => { p.prices[Number(el.dataset.oxPtype)].priceType = el.value; }));
  container.querySelectorAll('[data-ox-pamt]').forEach((el) => el.addEventListener('input', () => { p.prices[Number(el.dataset.oxPamt)].amount = parseFloat(el.value) || 0; }));
  container.querySelectorAll('[data-ox-pcurr]').forEach((el) => el.addEventListener('change', () => { p.prices[Number(el.dataset.oxPcurr)].currency = el.value; }));
  container.querySelectorAll('[data-ox-pterr]').forEach((el) => el.addEventListener('input', () => { p.prices[Number(el.dataset.oxPterr)].territory = el.value; }));
  container.querySelectorAll('[data-ox-del-p]').forEach((b) => b.addEventListener('click', () => { p.prices.splice(Number(b.dataset.oxDelP), 1); renderONIXTab(container, tab, hooks); }));

  container.querySelector('#ox-open-xml').addEventListener('click', async () => {
    try {
      const imp = await api.openONIXFileDialog();
      if (imp && imp.products && imp.products.length) {
        st.products = imp.products;
        st.activeIdx = 0;
        st.sourceFile = imp.filePath;
        hooks.toast(`Imported ${imp.products.length} product(s) from ONIX ${imp.release} XML`);
        renderONIXTab(container, tab, hooks);
      }
    } catch (err) { hooks.toast(`Import ONIX failed: ${err}`); }
  });
  container.querySelector('#ox-load-proj').addEventListener('click', async () => {
    const projProd = await api.loadONIXFromProject();
    st.products = [projProd];
    st.activeIdx = 0;
    st.sourceFile = '';
    hooks.toast('Loaded metadata.json into ONIX 3.0 Studio');
    renderONIXTab(container, tab, hooks);
  });
  container.querySelector('#ox-copy').addEventListener('click', async () => {
    const latest = await api.generateONIXProducts(st.products);
    navigator.clipboard?.writeText(latest.xml || '').catch(() => {});
    hooks.toast('Copied ONIX 3.0 XML');
  });
  container.querySelector('#ox-export').addEventListener('click', async () => {
    try {
      const saved = await api.exportONIXProducts(st.products);
      if (saved) hooks.toast(`Exported ONIX 3.0 XML (${st.products.length} product(s)) → ${saved}`);
    } catch (err) { hooks.toast(`Export failed: ${err}`); }
  });
}

// =============================================================================
// 6. BUSINESS MANAGEMENT CRM (Portfolio ↔ IDE Bridge, 1-Page Marketing, ITILv5, Compliance)
// =============================================================================
const PORTFOLIO_STAGES = [
  { id: 'concept', label: 'Concept', cls: 'muted' },
  { id: 'drafting', label: 'Drafting', cls: 'muted' },
  { id: 'editing', label: 'Editing', cls: 'warn' },
  { id: 'typesetting', label: 'Typesetting', cls: 'warn' },
  { id: 'preflight', label: 'Pre-Flight', cls: 'warn' },
  { id: 'published', label: 'Published', cls: 'clean' },
  { id: 'backlist', label: 'Backlist', cls: 'clean' },
];

export async function renderBusinessCRMTab(container, tab, hooks) {
  if (!tab.bizState) {
    tab.bizState = {
      sub: 'portfolio',
      portfolio: [],
      stageFilter: 'all',
      query: '',
      editItem: null,
      showForm: false,
      leads: [],
      services: [],
      compliance: [],
      loaded: false,
    };
  }
  const st = tab.bizState;
  if (!st.loaded) {
    const [portfolio, leads, services, compliance] = await Promise.all([
      api.listCRMPortfolioLive().catch(() => []),
      api.listCRMLeads().catch(() => []),
      api.listCRMServices().catch(() => []),
      api.listCRMCompliance().catch(() => []),
    ]);
    st.portfolio = portfolio || [];
    st.leads = leads || [];
    st.services = services || [];
    st.compliance = compliance || [];
    st.loaded = true;
  }

  const totalTitles = st.portfolio.length;
  const inProdCount = st.portfolio.filter((p) => ['concept', 'drafting', 'editing', 'typesetting', 'preflight'].includes(p.stage)).length;
  const pubCount = st.portfolio.filter((p) => ['published', 'backlist'].includes(p.stage)).length;
  const totalWords = st.portfolio.reduce((acc, p) => acc + (p.wordCount || 0), 0);
  const totalOpenTasks = st.portfolio.reduce((acc, p) => acc + (p.openTasks || 0), 0);
  const totalBuilds = st.portfolio.reduce((acc, p) => acc + (p.totalBuilds || 0), 0);

  const qLow = (st.query || '').trim().toLowerCase();
  const filteredPortfolio = st.portfolio.filter((p) => {
    if (st.stageFilter !== 'all' && p.stage !== st.stageFilter) return false;
    if (!qLow) return true;
    const hay = `${p.title} ${p.subtitle} ${p.author} ${p.imprint} ${p.series} ${p.language} ${p.isbnEpub} ${p.isbnPrint} ${p.channels} ${p.projectPath}`.toLowerCase();
    return hay.includes(qLow);
  });

  const stageMeta = (s) => PORTFOLIO_STAGES.find((x) => x.id === s) || { id: s, label: s || 'drafting', cls: 'muted' };
  const ef = st.editItem || {};

  container.className = 'special-tab-view reader-shell';
  container.innerHTML = `
    <div class="reader-toolbar">
      <div class="reader-tb-group">
        <span class="reader-book-title">Micropublisher Business Management &amp; Portfolio (SQLite)</span>
        <div class="seg-group">
          <button class="seg-btn ${st.sub === 'portfolio' ? 'active' : ''}" data-bz="portfolio">📚 Portfolio &amp; IDE (${st.portfolio.length})</button>
          <button class="seg-btn ${st.sub === 'marketing' ? 'active' : ''}" data-bz="marketing">1-Page Marketing &amp; Leads (${st.leads.length})</button>
          <button class="seg-btn ${st.sub === 'itil' ? 'active' : ''}" data-bz="itil">ITILv5 Service &amp; Request Catalog (${st.services.length})</button>
          <button class="seg-btn ${st.sub === 'compliance' ? 'active' : ''}" data-bz="compliance">Cyber Essentials / ISO 9001 (${st.compliance.length})</button>
        </div>
      </div>
      ${st.sub === 'portfolio' ? `
        <div class="reader-tb-group">
          <button type="button" class="small-btn" id="bz-port-import-active" title="Sync the currently open IDE project into your Portfolio">✨ Sync Active IDE Book</button>
          <button type="button" class="small-btn" id="bz-port-toggle-form">${st.showForm ? '✕ Hide Form' : '+ Add Book Title'}</button>
          <button type="button" class="small-btn" id="bz-port-refresh" title="Refresh live IDE word counts, Git, Builds &amp; Tasks">↻ Refresh Live Dev</button>
        </div>
      ` : ''}
    </div>

    <div class="lib-grid-scroll">
      ${st.sub === 'portfolio' ? `
        <div class="mini-card" style="margin-bottom:12px;display:flex;flex-wrap:wrap;gap:16px;align-items:center;justify-content:space-between">
          <div style="display:flex;flex-wrap:wrap;gap:14px;font-size:12px">
            <span><strong>${totalTitles}</strong> Titles</span>
            <span><strong>${inProdCount}</strong> In Production</span>
            <span><strong>${pubCount}</strong> Published / Backlist</span>
            <span><strong>${totalWords.toLocaleString()}</strong> Linked Words</span>
            <span><strong>${totalOpenTasks}</strong> Open Dev Tasks</span>
            <span><strong>${totalBuilds}</strong> EPUB Builds</span>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
            <input type="text" id="bz-port-search" value="${escapeHTML(st.query)}" placeholder="Filter title, author, ISBN, imprint…" style="width:210px;padding:4px 8px;font-size:12px;background:var(--bg-input);color:var(--fg);border:1px solid var(--border);border-radius:4px"/>
            <select id="bz-port-stage-filter" style="padding:4px 6px;font-size:12px;background:var(--bg-input);color:var(--fg);border:1px solid var(--border);border-radius:4px">
              <option value="all" ${st.stageFilter === 'all' ? 'selected' : ''}>All Stages</option>
              ${PORTFOLIO_STAGES.map((ps) => `<option value="${ps.id}" ${st.stageFilter === ps.id ? 'selected' : ''}>${ps.label}</option>`).join('')}
            </select>
          </div>
        </div>

        ${st.showForm ? `
          <div class="mini-card" style="margin-bottom:14px;border-color:var(--accent)">
            <div class="mini-card-head">
              <strong>${ef.id ? `Edit Portfolio Title: ${escapeHTML(ef.title)}` : 'Add New Book / Edition to Micropublisher Portfolio'}</strong>
              <button type="button" class="icon-mini" id="bz-port-cancel-edit">×</button>
            </div>
            <form id="bz-port-form" style="display:grid;grid-template-columns:1.2fr 1.2fr 1fr 140px;gap:8px;margin-top:8px">
              <input type="hidden" name="id" value="${ef.id || 0}"/>
              <input type="text" name="title" required value="${escapeHTML(ef.title || '')}" placeholder="Book Title *"/>
              <input type="text" name="subtitle" value="${escapeHTML(ef.subtitle || '')}" placeholder="Subtitle"/>
              <input type="text" name="author" value="${escapeHTML(ef.author || '')}" placeholder="Author / Translator"/>
              <select name="stage">
                ${PORTFOLIO_STAGES.map((ps) => `<option value="${ps.id}" ${(ef.stage || 'typesetting') === ps.id ? 'selected' : ''}>${ps.label}</option>`).join('')}
              </select>
              <input type="text" name="imprint" value="${escapeHTML(ef.imprint || 'Motley Press')}" placeholder="Imprint (e.g. Motley Press)"/>
              <input type="text" name="series" value="${escapeHTML(ef.series || '')}" placeholder="Series / Collection"/>
              <input type="text" name="language" value="${escapeHTML(ef.language || 'en-GB')}" placeholder="Language (en-GB, eo, en-US)"/>
              <input type="text" name="releaseDate" value="${escapeHTML(ef.releaseDate || '')}" placeholder="Release YYYY-MM-DD"/>
              <input type="text" name="isbnEpub" value="${escapeHTML(ef.isbnEpub || '')}" placeholder="ISBN-13 (EPUB)"/>
              <input type="text" name="isbnPrint" value="${escapeHTML(ef.isbnPrint || '')}" placeholder="ISBN-13 (Print)"/>
              <input type="text" name="formats" value="${escapeHTML(ef.formats || 'EPUB 3, 5×8″ Paperback')}" placeholder="Formats"/>
              <input type="text" name="trimSize" value="${escapeHTML(ef.trimSize || '5×8 in')}" placeholder="Trim Size"/>
              <input type="text" name="retailPrice" value="${escapeHTML(ef.retailPrice || '')}" placeholder="Retail Price (e.g. £4.99 / £11.99)"/>
              <input type="text" name="unitCost" value="${escapeHTML(ef.unitCost || '')}" placeholder="Print Unit Cost / Margin"/>
              <input type="text" name="channels" value="${escapeHTML(ef.channels || 'Direct (DRM-Free), Google Play, Kobo, KDP, Apple Books')}" placeholder="Distribution Channels" style="grid-column:3 / span 2"/>
              <div style="grid-column:1 / span 3;display:flex;gap:6px">
                <input type="text" name="projectPath" id="bz-port-path-inp" value="${escapeHTML(ef.projectPath || '')}" placeholder="Linked Local IDE Book Project Folder (enables live word count, Git, Tasks, ONIX &amp; 1-click Build!)" style="flex:1"/>
                <button type="button" class="small-btn" id="bz-port-browse-dir">📁 Browse…</button>
              </div>
              <button type="submit" class="btn btn-primary">${ef.id ? '✓ Update Title' : '+ Save to Portfolio'}</button>
              <input type="text" name="notes" value="${escapeHTML(ef.notes || '')}" placeholder="Rights, archival provenance, editorial &amp; marketing notes…" style="grid-column:1 / span 4"/>
            </form>
          </div>
        ` : ''}

        <div class="css-ref-grid">
          ${filteredPortfolio.map((p) => {
            const sm = stageMeta(p.stage);
            const hasLink = Boolean(p.projectPath);
            const totalT = (p.openTasks || 0) + (p.doneTasks || 0);
            return `
              <div class="mini-card" style="${p.isActiveInIde ? 'border-color:var(--accent);box-shadow:0 0 0 1px var(--accent-soft)' : ''}">
                <div class="mini-card-head" style="align-items:flex-start;gap:8px">
                  <div>
                    <strong style="font-size:13.5px">${escapeHTML(p.title)}</strong>
                    ${p.subtitle ? `<div class="mini-card-sub" style="margin-top:1px">${escapeHTML(p.subtitle)}</div>` : ''}
                  </div>
                  <div style="display:flex;gap:4px;align-items:center;flex-shrink:0">
                    ${p.isActiveInIde ? '<span class="lib-val-pill clean" title="Currently open in the IDE">● Open in IDE</span>' : ''}
                    <button type="button" class="lib-val-pill ${sm.cls}" style="cursor:pointer;border:none" data-cycle-port="${p.id}" title="Click to advance production stage">${escapeHTML(sm.label)}</button>
                    <button type="button" class="icon-mini" data-edit-port="${p.id}" title="Edit title details">✎</button>
                    <button type="button" class="icon-mini" data-del-port="${p.id}" title="Remove from portfolio">×</button>
                  </div>
                </div>

                <div class="mini-card-sub" style="margin-top:6px;line-height:1.55">
                  <strong>Author:</strong> ${escapeHTML(p.author || '—')}
                  · <strong>Imprint:</strong> ${escapeHTML(p.imprint || '—')}
                  ${p.series ? ` · <strong>Series:</strong> ${escapeHTML(p.series)}` : ''}
                  · <strong>Lang:</strong> <code>${escapeHTML(p.language || 'en-GB')}</code>
                </div>
                <div class="mini-card-sub" style="margin-top:3px;line-height:1.55">
                  ${p.formats ? `<strong>Formats:</strong> ${escapeHTML(p.formats)}` : ''}
                  ${p.trimSize ? ` (${escapeHTML(p.trimSize)})` : ''}
                  ${p.retailPrice ? ` · <strong>Price:</strong> ${escapeHTML(p.retailPrice)}` : ''}
                  ${p.unitCost ? ` · <strong>Cost:</strong> ${escapeHTML(p.unitCost)}` : ''}
                  ${p.releaseDate ? ` · <strong>Release:</strong> ${escapeHTML(p.releaseDate)}` : ''}
                </div>
                ${(p.isbnEpub || p.isbnPrint) ? `
                  <div class="mini-card-sub" style="margin-top:3px">
                    ${p.isbnEpub ? `<strong>EPUB ISBN:</strong> <code>${escapeHTML(p.isbnEpub)}</code> ` : ''}
                    ${p.isbnPrint ? `<strong>Print ISBN:</strong> <code>${escapeHTML(p.isbnPrint)}</code>` : ''}
                  </div>
                ` : ''}
                ${p.channels ? `<div class="mini-card-sub" style="margin-top:3px"><strong>Channels:</strong> ${escapeHTML(p.channels)}</div>` : ''}

                ${hasLink ? `
                  <div style="margin-top:8px;padding:7px 9px;background:var(--bg-elevated,rgba(255,255,255,0.03));border:1px solid var(--border);border-radius:5px">
                    <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;font-size:11.5px;margin-bottom:6px">
                      <span class="lib-val-pill ${p.projectExists ? 'clean' : 'err'}">${p.projectExists ? '✓ IDE Linked' : '⚠ Folder Missing'}</span>
                      ${p.wordCount ? `<span class="lib-val-pill muted">📝 ${p.wordCount.toLocaleString()} words (~${p.estPages} pp)</span>` : ''}
                      ${totalT ? `<span class="lib-val-pill ${p.openTasks === 0 ? 'clean' : 'warn'}">✅ Tasks ${p.doneTasks}/${totalT}</span>` : ''}
                      ${p.lastBuildStatus ? `<span class="lib-val-pill ${p.lastBuildStatus === 'ok' ? 'clean' : 'err'}">📦 Build: ${escapeHTML(p.lastBuildStatus)} (${p.totalBuilds})</span>` : '<span class="lib-val-pill muted">📦 Not built yet</span>'}
                      ${p.onixRevisions ? `<span class="lib-val-pill clean">🏷 ONIX v${p.onixRevisions}</span>` : ''}
                      ${p.hasMetadataJson ? '<span class="lib-val-pill clean">metadata.json ✓</span>' : ''}
                      ${p.gitBranch ? `<span class="lib-val-pill muted">🌿 ${escapeHTML(p.gitBranch)}</span>` : ''}
                      ${p.translations ? `<span class="lib-val-pill muted">🌐 ${p.translations} translation(s)</span>` : ''}
                    </div>
                    <div class="mini-card-sub" style="font-family:var(--editor-font-family);font-size:10.5px;margin-bottom:6px;word-break:break-all">${escapeHTML(p.projectPath)}</div>
                    <div style="display:flex;flex-wrap:wrap;gap:5px">
                      <button type="button" class="small-btn" data-port-open="${p.id}" ${!p.projectExists ? 'disabled' : ''}>📂 Open in IDE</button>
                      <button type="button" class="small-btn" data-port-build="${p.id}" ${!p.projectExists ? 'disabled' : ''}>🔨 Build EPUB</button>
                      <button type="button" class="small-btn" data-port-onix="${p.id}" ${!p.projectExists ? 'disabled' : ''}>📦 ONIX 3.0</button>
                      <button type="button" class="small-btn" data-port-tasks="${p.id}" ${!p.projectExists ? 'disabled' : ''}>📋 Tasks</button>
                      <button type="button" class="small-btn" data-port-git="${p.id}" ${!p.projectExists ? 'disabled' : ''}>🌿 Git</button>
                    </div>
                  </div>
                ` : `
                  <div class="mini-card-sub" style="margin-top:8px;opacity:0.8">Not linked to a local IDE project folder yet — click <strong>✎</strong> to link for live word counts, builds &amp; ONIX sync.</div>
                `}

                ${p.notes ? `<div style="margin-top:6px;font-size:12px;line-height:1.45">${escapeHTML(p.notes)}</div>` : ''}
              </div>
            `;
          }).join('') || `
            <div class="mini-card" style="grid-column:1 / -1;text-align:center;padding:24px">
              <strong>Your Micropublisher Portfolio is empty</strong>
              <div class="mini-card-sub" style="margin:6px 0 12px">Click <strong>✨ Sync Active IDE Book</strong> above to pull in your open project’s metadata, word count, Kanban tasks, Git branch, ONIX revisions, and EPUB build status automatically — or add a planned title!</div>
            </div>
          `}
        </div>
      ` : st.sub === 'marketing' ? `
        <div class="mini-card" style="margin-bottom:14px">
          <div class="mini-card-head"><span>Add Lead / Prospect / Customer (1-Page Marketing Plan · 90-Day Business Builder)</span></div>
          <form id="bz-lead-form" style="display:grid;grid-template-columns:1fr 120px 1fr 1fr;gap:8px;margin-top:8px">
            <input type="text" name="name" required placeholder="Author / Client Name"/>
            <select name="stage"><option value="lead">Lead</option><option value="prospect">Prospect</option><option value="customer">Customer</option><option value="partner">Partner</option></select>
            <input type="text" name="niche" placeholder="Publishing Niche (e.g. Speculative, Academic)"/>
            <input type="text" name="bookLinks" placeholder="Amazon / Audible / Store URL"/>
            <input type="text" name="planNotes" placeholder="1-Page Marketing Plan / 90-Day Builder action…" style="grid-column:1 / span 3"/>
            <button type="submit" class="btn btn-primary">+ Save Contact</button>
          </form>
        </div>
        <div class="css-ref-grid">
          ${st.leads.map((l) => `
            <div class="mini-card">
              <div class="mini-card-head">
                <strong>${escapeHTML(l.name)}</strong>
                <span><span class="lib-val-pill clean">${escapeHTML(l.stage)}</span> <button type="button" class="icon-mini" data-del-lead="${l.id}">×</button></span>
              </div>
              <div class="mini-card-sub">Niche: ${escapeHTML(l.niche || '—')}</div>
              ${l.bookLinks ? `<div class="mini-card-sub" style="word-break:break-all">Links: ${escapeHTML(l.bookLinks)}</div>` : ''}
              ${l.planNotes ? `<div style="margin-top:6px;font-size:12px">${escapeHTML(l.planNotes)}</div>` : ''}
            </div>
          `).join('') || '<div class="mini-card-sub">No leads or customers tracked yet.</div>'}
        </div>
      ` : st.sub === 'itil' ? `
        <div class="mini-card" style="margin-bottom:14px">
          <div class="mini-card-head"><span>Add ITILv5 Service or Request Catalog Offering</span></div>
          <form id="bz-svc-form" style="display:grid;grid-template-columns:1fr 140px 130px 130px;gap:8px;margin-top:8px">
            <input type="text" name="name" required placeholder="Service Name"/>
            <select name="catalogType"><option>Service Catalog</option><option>Request Catalog</option></select>
            <input type="text" name="sla" value="5 business days" placeholder="SLA Target"/>
            <input type="text" name="ola" value="2 business days" placeholder="OLA Internal"/>
            <input type="text" name="priceGuide" placeholder="Price Guide (e.g. From £249)"/>
            <input type="text" name="description" placeholder="Service scope &amp; deliverables…" style="grid-column:2 / span 2"/>
            <button type="submit" class="btn btn-primary">+ Add Offering</button>
          </form>
        </div>
        <div class="css-ref-grid">
          ${st.services.map((s) => `
            <div class="mini-card">
              <div class="mini-card-head">
                <strong>${escapeHTML(s.name)}</strong>
                <span><span class="lib-val-pill muted">${escapeHTML(s.catalogType)}</span> <button type="button" class="icon-mini" data-del-svc="${s.id}">×</button></span>
              </div>
              <div class="mini-card-sub">SLA: <strong>${escapeHTML(s.sla)}</strong> · OLA: <strong>${escapeHTML(s.ola)}</strong> ${s.priceGuide ? `· ${escapeHTML(s.priceGuide)}` : ''}</div>
              <div style="margin-top:6px;font-size:12px;line-height:1.45">${escapeHTML(s.description)}</div>
            </div>
          `).join('')}
        </div>
      ` : `
        <div class="mini-card" style="margin-bottom:14px">
          <div class="mini-card-head"><span>Add Governance / Excellence Control</span></div>
          <form id="bz-comp-form" style="display:grid;grid-template-columns:180px 1fr 130px auto;gap:8px;margin-top:8px">
            <select name="framework">
              <option>Cyber Essentials</option>
              <option>ISO 9001</option>
              <option>ITILv5</option>
              <option>Hospitality Mindset</option>
              <option>Operational Excellence</option>
            </select>
            <input type="text" name="control" required placeholder="Control / practice description…"/>
            <input type="text" name="owner" value="Studio Ops" placeholder="Owner"/>
            <button type="submit" class="btn btn-primary">+ Add Control</button>
          </form>
        </div>
        <div class="css-ref-grid">
          ${st.compliance.map((c) => `
            <div class="mini-card">
              <div class="mini-card-head">
                <span><strong>${escapeHTML(c.framework)}</strong></span>
                <span>
                  <button type="button" class="lib-val-pill ${c.status === 'compliant' ? 'clean' : c.status === 'in_progress' ? 'warn' : 'muted'}" style="cursor:pointer;border:none" data-cycle-comp="${c.id}" title="Click to cycle status">${escapeHTML(c.status)}</button>
                  <button type="button" class="icon-mini" data-del-comp="${c.id}">×</button>
                </span>
              </div>
              <div style="font-size:12.5px;margin-top:4px">${escapeHTML(c.control)}</div>
              <div class="mini-card-sub" style="margin-top:4px">Owner: ${escapeHTML(c.owner || '—')} ${c.notes ? `· ${escapeHTML(c.notes)}` : ''}</div>
            </div>
          `).join('')}
        </div>
      `}
    </div>
  `;

  const reload = () => { st.loaded = false; renderBusinessCRMTab(container, tab, hooks); };
  container.querySelectorAll('[data-bz]').forEach((b) => {
    b.addEventListener('click', () => { st.sub = b.dataset.bz; renderBusinessCRMTab(container, tab, hooks); });
  });

  // Portfolio handlers
  container.querySelector('#bz-port-refresh')?.addEventListener('click', reload);
  container.querySelector('#bz-port-toggle-form')?.addEventListener('click', () => {
    st.showForm = !st.showForm;
    if (!st.showForm) st.editItem = null;
    renderBusinessCRMTab(container, tab, hooks);
  });
  container.querySelector('#bz-port-cancel-edit')?.addEventListener('click', () => {
    st.showForm = false;
    st.editItem = null;
    renderBusinessCRMTab(container, tab, hooks);
  });
  container.querySelector('#bz-port-search')?.addEventListener('input', (e) => {
    st.query = e.target.value;
    renderBusinessCRMTab(container, tab, hooks);
  });
  container.querySelector('#bz-port-stage-filter')?.addEventListener('change', (e) => {
    st.stageFilter = e.target.value;
    renderBusinessCRMTab(container, tab, hooks);
  });
  container.querySelector('#bz-port-import-active')?.addEventListener('click', async () => {
    try {
      const saved = await api.importActiveProjectToPortfolio();
      hooks.toast(`Synced "${saved.title}" from IDE into Portfolio`);
      reload();
    } catch (err) {
      hooks.toast(`Sync failed: ${err}`);
    }
  });
  container.querySelector('#bz-port-browse-dir')?.addEventListener('click', async () => {
    try {
      const dir = await api.chooseDirectoryDialog('Link Local IDE Book Project Folder');
      if (dir) {
        const inp = container.querySelector('#bz-port-path-inp');
        if (inp) inp.value = dir;
      }
    } catch (_) {}
  });
  container.querySelector('#bz-port-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    await api.saveCRMPortfolioItem({
      id: Number(fd.get('id') || 0),
      title: fd.get('title'),
      subtitle: fd.get('subtitle'),
      author: fd.get('author'),
      imprint: fd.get('imprint'),
      series: fd.get('series'),
      language: fd.get('language'),
      stage: fd.get('stage'),
      formats: fd.get('formats'),
      isbnEpub: fd.get('isbnEpub'),
      isbnPrint: fd.get('isbnPrint'),
      trimSize: fd.get('trimSize'),
      retailPrice: fd.get('retailPrice'),
      unitCost: fd.get('unitCost'),
      releaseDate: fd.get('releaseDate'),
      channels: fd.get('channels'),
      projectPath: fd.get('projectPath'),
      notes: fd.get('notes'),
    });
    hooks.toast('Saved title to Micropublisher Portfolio');
    st.showForm = false;
    st.editItem = null;
    reload();
  });
  container.querySelectorAll('[data-edit-port]').forEach((b) => {
    b.addEventListener('click', () => {
      const item = st.portfolio.find((x) => x.id === Number(b.dataset.editPort));
      if (!item) return;
      st.editItem = { ...item };
      st.showForm = true;
      renderBusinessCRMTab(container, tab, hooks);
    });
  });
  container.querySelectorAll('[data-del-port]').forEach((b) => {
    b.addEventListener('click', async () => {
      await api.deleteCRMPortfolioItem(Number(b.dataset.delPort));
      hooks.toast('Removed title from Portfolio');
      reload();
    });
  });
  container.querySelectorAll('[data-cycle-port]').forEach((b) => {
    b.addEventListener('click', async () => {
      const item = st.portfolio.find((x) => x.id === Number(b.dataset.cyclePort));
      if (!item) return;
      const ids = PORTFOLIO_STAGES.map((x) => x.id);
      const nextStage = ids[(ids.indexOf(item.stage) + 1) % ids.length];
      await api.saveCRMPortfolioItem({ ...item, stage: nextStage });
      reload();
    });
  });
  const ensureProjectOpen = async (item) => {
    if (!item || !item.projectPath) return false;
    if (!item.isActiveInIde && hooks.openProjectByPath) {
      await hooks.openProjectByPath(item.projectPath);
    }
    return true;
  };
  container.querySelectorAll('[data-port-open]').forEach((b) => {
    b.addEventListener('click', async () => {
      const item = st.portfolio.find((x) => x.id === Number(b.dataset.portOpen));
      if (await ensureProjectOpen(item)) {
        hooks.openSidebarView?.('explorer');
        hooks.toast(`Opened "${item.title}" in IDE`);
        reload();
      }
    });
  });
  container.querySelectorAll('[data-port-build]').forEach((b) => {
    b.addEventListener('click', async () => {
      const item = st.portfolio.find((x) => x.id === Number(b.dataset.portBuild));
      if (await ensureProjectOpen(item)) {
        await hooks.buildActiveProject?.();
        reload();
      }
    });
  });
  container.querySelectorAll('[data-port-onix]').forEach((b) => {
    b.addEventListener('click', async () => {
      const item = st.portfolio.find((x) => x.id === Number(b.dataset.portOnix));
      if (await ensureProjectOpen(item)) hooks.openONIXStudio?.();
    });
  });
  container.querySelectorAll('[data-port-tasks]').forEach((b) => {
    b.addEventListener('click', async () => {
      const item = st.portfolio.find((x) => x.id === Number(b.dataset.portTasks));
      if (await ensureProjectOpen(item)) hooks.openSidebarView?.('crm');
    });
  });
  container.querySelectorAll('[data-port-git]').forEach((b) => {
    b.addEventListener('click', async () => {
      const item = st.portfolio.find((x) => x.id === Number(b.dataset.portGit));
      if (await ensureProjectOpen(item)) hooks.openGitStudio?.();
    });
  });

  // Marketing, ITIL, Compliance handlers
  container.querySelector('#bz-lead-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    await api.saveCRMLead({ name: fd.get('name'), stage: fd.get('stage'), niche: fd.get('niche'), bookLinks: fd.get('bookLinks'), planNotes: fd.get('planNotes') });
    hooks.toast('Saved contact to Marketing CRM');
    reload();
  });
  container.querySelectorAll('[data-del-lead]').forEach((b) => b.addEventListener('click', async () => { await api.deleteCRMLead(Number(b.dataset.delLead)); reload(); }));
  container.querySelector('#bz-svc-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    await api.saveCRMService({ name: fd.get('name'), catalogType: fd.get('catalogType'), category: 'Publishing', sla: fd.get('sla'), ola: fd.get('ola'), priceGuide: fd.get('priceGuide'), description: fd.get('description') });
    hooks.toast('Added ITILv5 service');
    reload();
  });
  container.querySelectorAll('[data-del-svc]').forEach((b) => b.addEventListener('click', async () => { await api.deleteCRMService(Number(b.dataset.delSvc)); reload(); }));
  container.querySelector('#bz-comp-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    await api.saveCRMCompliance({ framework: fd.get('framework'), control: fd.get('control'), status: 'planned', owner: fd.get('owner'), notes: '' });
    hooks.toast('Added compliance control');
    reload();
  });
  container.querySelectorAll('[data-cycle-comp]').forEach((b) => b.addEventListener('click', async () => {
    const item = st.compliance.find((x) => x.id === Number(b.dataset.cycleComp));
    if (!item) return;
    const order = ['planned', 'in_progress', 'compliant'];
    item.status = order[(order.indexOf(item.status) + 1) % order.length];
    await api.saveCRMCompliance(item);
    reload();
  }));
  container.querySelectorAll('[data-del-comp]').forEach((b) => b.addEventListener('click', async () => { await api.deleteCRMCompliance(Number(b.dataset.delComp)); reload(); }));
}
