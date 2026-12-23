// Wave C Production Suite Tabs:
// 1. Multi-Language Dictionaries & Esperanto 101 (+ EPUB Corpus Vocabulary Importer)
// 2. PDF Toolkit (Extract Text, Merge, Split, Compress, AES-256 Encrypt, Markdown->PDF, Pure-Go E-Sign Proof)
// 3. Scan & OCR (ABBYY FineReader / NAPS2 Acquire & Proof + Tesseract OCR -> EPUB 3 XHTML)
// 4. Git / GitHub SCM (Replacing GitHub Desktop: Status, Stage, Diff, Commit, Branches, Pull/Push, Log)
// 5. ONIX for Books 3.0 Generator & Trade Validator
// 6. Business Management CRM (1-Page Marketing Plan, ITILv5 Service/Request Catalog, Cyber Essentials / ISO 9001)
// 7. Built-In Jukebox (SomaFM Live Radio + Spotify + Local ~/Music Library)

import { api } from './api.js';
import { escapeHTML, renderMarkdownToHTML, fixBookTypography } from './editor.js';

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
      loaded: false,
    };
  }
  const st = tab.dictState;
  if (!st.loaded) {
    try {
      const [items, cat] = await Promise.all([
        api.searchDictionary(st.lang, st.query),
        st.eoCatalog ? Promise.resolve(st.eoCatalog) : api.getEsperantoAffixCatalog().catch(() => null),
      ]);
      st.items = items || [];
      if (cat) st.eoCatalog = cat;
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

  container.className = 'special-tab-view reader-shell';
  container.innerHTML = `
    <div class="reader-toolbar">
      <div class="reader-tb-group">
        <span class="reader-book-title">Multi-Language Dictionaries &amp; Esperanto Vortaro</span>
        <div class="seg-group">
          <button class="seg-btn ${st.sub === 'lexicon' ? 'active' : ''}" data-ds="lexicon">Dictionaries (${st.items.length})</button>
          <button class="seg-btn ${st.sub === 'eo-vortaro' ? 'active' : ''}" data-ds="eo-vortaro">★ Esperanto Vortaro &amp; Predictor</button>
          <button class="seg-btn ${st.sub === 'eo101' ? 'active' : ''}" data-ds="eo101">Esperanto 101 &amp; Affixes</button>
          <button class="seg-btn ${st.sub === 'guides' ? 'active' : ''}" data-ds="guides">Publishing &amp; Tools</button>
        </div>
      </div>
      <div class="reader-tb-group">
        <button type="button" class="btn btn-primary" style="padding:3px 9px" id="dc-import-library" title="Extract unique words from every EPUB in your EPUB Library into the SQLite dictionary">📚 Index All EPUB Library Words</button>
        <button type="button" class="small-btn" id="dc-import-epub" title="Scan an EPUB collection folder (e.g. Virginia Moriconi EPUBs) into your SQLite studio dictionary">+ Scan EPUB Folder…</button>
        <button type="button" class="small-btn" id="dc-add-word">+ Add Custom Word</button>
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
            <option value="fr" ${st.lang === 'fr' ? 'selected' : ''}>French (Français)</option>
            <option value="de" ${st.lang === 'de' ? 'selected' : ''}>German (Deutsch)</option>
            <option value="es" ${st.lang === 'es' ? 'selected' : ''}>Spanish (Español)</option>
            <option value="it" ${st.lang === 'it' ? 'selected' : ''}>Italian (Italiano)</option>
            <option value="grc" ${st.lang === 'grc' ? 'selected' : ''}>Koine / Polytonic Greek</option>
            <option value="el" ${st.lang === 'el' ? 'selected' : ''}>Modern Greek (Monotonic)</option>
          </select>
          <input type="text" id="dc-search" value="${escapeHTML(st.query)}" placeholder="Search words, English gloss, or Esperanto compound (e.g. pomarbaro)…" style="width:310px;background:var(--bg-input);color:var(--fg-strong);border:1px solid var(--border-strong);border-radius:4px;padding:3px 8px;font-size:12px"/>
        </div>
        <span class="mini-card-sub">Supports Unicode, X-system (cx/gx/sx/ux), H-system (ch/gh/sh) &amp; live agglutination</span>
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
                  <span class="lib-val-pill muted">${escapeHTML(it.language)} · ${escapeHTML(it.partOfSpeech)}</span>
                </div>
                <div style="font-size:12.5px;line-height:1.5;margin-top:4px">${escapeHTML(it.definition)}</div>
              </div>
              ${it.variant ? `<div class="mini-card-sub" style="margin-top:6px;color:var(--accent)">${escapeHTML(it.variant)}</div>` : ''}
            </div>
          `).join('') || '<div class="mini-card-sub">No matching dictionary entries.</div>'}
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
                  <span class="lib-val-pill muted">${escapeHTML(it.partOfSpeech)}</span>
                </div>
                <div style="font-size:12.5px;line-height:1.5;margin-top:4px">${escapeHTML(it.definition)}</div>
              </div>
              ${it.variant ? `<div class="mini-card-sub" style="margin-top:6px;color:var(--accent)">${escapeHTML(it.variant)}</div>` : ''}
            </div>
          `).join('')}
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
      if (btn) { btn.disabled = false; btn.textContent = '📚 Index All EPUB Library Words'; }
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
          ${Array.from(new Set([...(env.ocrLanguages || ['eng']), 'eng', 'epo', 'fra', 'deu', 'spa', 'ita', 'grc', 'ell'])).map((l) => `<option value="${escapeHTML(l)}" ${st.lang === l ? 'selected' : ''}>${escapeHTML(l)}</option>`).join('')}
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
        <textarea id="sc-text" placeholder="Proofed OCR text will appear here (edit side-by-side against the scan before converting to XHTML)…" style="flex:1;width:100%;background:var(--bg-input);color:var(--fg-strong);border:1px solid var(--border-strong);border-radius:5px;padding:10px;font-family:var(--editor-font-family);font-size:13px;line-height:1.6;resize:none">${escapeHTML(st.ocrText)}</textarea>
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
  container.querySelector('#sc-text').addEventListener('input', (e) => {
    st.ocrText = e.target.value;
    const btn = container.querySelector('#sc-save-ch');
    if (btn) btn.disabled = !st.ocrText;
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
    tab.gitState = { status: null, diffText: '', diffFile: '', commitMsg: '', loaded: false };
  }
  const st = tab.gitState;
  if (!st.loaded) {
    try { st.status = await api.gitStatus(); st.loaded = true; } catch (_) { st.status = { hasGit: false, isRepo: false }; }
  }
  const gs = st.status || {};

  container.className = 'special-tab-view reader-shell';
  container.innerHTML = `
    <div class="reader-toolbar">
      <div class="reader-tb-group">
        <span class="reader-book-title">Git &amp; GitHub SCM</span>
        ${gs.isRepo ? `<span class="lib-val-pill clean">⎇ ${escapeHTML(gs.branch || 'HEAD')}</span>` : ''}
        ${gs.remote ? `<span class="mini-card-sub" title="${escapeHTML(gs.remote)}">${escapeHTML(gs.remote)}</span>` : ''}
      </div>
      <div class="reader-tb-group">
        ${gs.isRepo ? `
          <select id="gt-branch" class="reader-select" title="Switch Branch">
            ${(gs.branches || []).map((b) => `<option value="${escapeHTML(b)}" ${b === gs.branch ? 'selected' : ''}>${escapeHTML(b)}</option>`).join('')}
          </select>
          <button type="button" class="small-btn" id="gt-new-br">+ Branch</button>
          <button type="button" class="small-btn" id="gt-pull">↓ Pull</button>
          <button type="button" class="small-btn" id="gt-push">↑ Push</button>
        ` : (gs.hasGit ? '<button type="button" class="btn btn-primary" style="padding:3px 10px" id="gt-init">Initialize Git Repository</button>' : '')}
        <button type="button" class="small-btn" id="gt-refresh">↻ Refresh</button>
      </div>
    </div>

    ${!gs.hasGit ? '<div class="empty-state">Git is not installed on PATH. Install Git to manage branches, diffs, commits, and GitHub push/pull directly inside Studio.</div>' : !gs.isRepo ? '<div class="empty-state">The currently open project is not yet a Git repository. Click "Initialize Git Repository" above.</div>' : `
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
    try { const out = await api.gitPull(); hooks.toast(`Pull: ${out || 'Up to date'}`); reload(); } catch (err) { hooks.toast(`Pull failed: ${err}`); }
  });
  container.querySelector('#gt-push')?.addEventListener('click', async () => {
    try { const out = await api.gitPush(); hooks.toast(`Push complete ${out || ''}`); reload(); } catch (err) { hooks.toast(`Push failed: ${err}`); }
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
    tab.onixState = { products: [initial], activeIdx: 0, sub: 'identity', sourceFile: '', res: null };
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
              <div class="field"><label>Product Form</label>
                <select data-ox-f="productForm">
                  <option value="EA" ${p.productForm === 'EA' ? 'selected' : ''}>EA — Digital EPUB</option>
                  <option value="ED" ${p.productForm === 'ED' ? 'selected' : ''}>ED — Digital Download</option>
                  <option value="BC" ${p.productForm === 'BC' ? 'selected' : ''}>BC — Trade Paperback</option>
                  <option value="BB" ${p.productForm === 'BB' ? 'selected' : ''}>BB — Hardback</option>
                  <option value="AJ" ${p.productForm === 'AJ' ? 'selected' : ''}>AJ — Downloadable Audiobook</option>
                </select>
              </div>
              <div class="field"><label>EPUB Technical Protection</label>
                <select data-ox-f="epubProtection">
                  <option value="00" ${p.epubProtection === '00' ? 'selected' : ''}>00 — None (DRM-Free)</option>
                  <option value="02" ${p.epubProtection === '02' ? 'selected' : ''}>02 — Social Watermark</option>
                  <option value="03" ${p.epubProtection === '03' ? 'selected' : ''}>03 — Readium LCP / Adobe DRM</option>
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
                    ${['GBP', 'USD', 'EUR', 'CAD', 'AUD'].map((c) => `<option value="${c}" ${pr.currency === c ? 'selected' : ''}>${c}</option>`).join('')}
                  </select>
                </div>
                <div class="field" style="margin:0"><label>Territory</label><input type="text" data-ox-pterr="${pi}" value="${escapeHTML(pr.territory || 'WORLD')}"/></div>
                ${p.prices.length > 1 ? `<button type="button" class="icon-mini" style="color:var(--error);margin-bottom:5px" data-ox-del-p="${pi}">×</button>` : '<span></span>'}
              </div>
            `).join('')}
          ` : `
            ${(st.res?.errors || []).map((e) => `<div class="mini-card" style="border-left:3px solid var(--error);margin-bottom:6px">✕ ${escapeHTML(e)}</div>`).join('')}
            ${(st.res?.warnings || []).map((w) => `<div class="mini-card" style="border-left:3px solid var(--warning);margin-bottom:6px">⚠ ${escapeHTML(w)}</div>`).join('')}
            <pre class="sql-ddl" style="margin:0;white-space:pre;overflow:auto;max-height:65vh">${escapeHTML(st.res?.xml || '')}</pre>
          `}
        </div>
      </div>
    </div>
  `;

  container.querySelectorAll('[data-ox-sub]').forEach((b) => b.addEventListener('click', () => { st.sub = b.dataset.oxSub; renderONIXTab(container, tab, hooks); }));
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
// 6. BUSINESS MANAGEMENT CRM (1-Page Marketing Plan, ITILv5, Cyber Essentials / ISO 9001)
// =============================================================================
export async function renderBusinessCRMTab(container, tab, hooks) {
  if (!tab.bizState) {
    tab.bizState = { sub: 'marketing', leads: [], services: [], compliance: [], loaded: false };
  }
  const st = tab.bizState;
  if (!st.loaded) {
    const [leads, services, compliance] = await Promise.all([
      api.listCRMLeads().catch(() => []),
      api.listCRMServices().catch(() => []),
      api.listCRMCompliance().catch(() => []),
    ]);
    st.leads = leads || [];
    st.services = services || [];
    st.compliance = compliance || [];
    st.loaded = true;
  }

  container.className = 'special-tab-view reader-shell';
  container.innerHTML = `
    <div class="reader-toolbar">
      <div class="reader-tb-group">
        <span class="reader-book-title">Micropublisher Business Management (SQLite)</span>
        <div class="seg-group">
          <button class="seg-btn ${st.sub === 'marketing' ? 'active' : ''}" data-bz="marketing">1-Page Marketing &amp; Leads (${st.leads.length})</button>
          <button class="seg-btn ${st.sub === 'itil' ? 'active' : ''}" data-bz="itil">ITILv5 Service &amp; Request Catalog (${st.services.length})</button>
          <button class="seg-btn ${st.sub === 'compliance' ? 'active' : ''}" data-bz="compliance">Cyber Essentials / ISO 9001 (${st.compliance.length})</button>
        </div>
      </div>
    </div>

    <div class="lib-grid-scroll">
      ${st.sub === 'marketing' ? `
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

// =============================================================================
// 7. BUILT-IN JUKEBOX TAB (SomaFM Live Radio + Spotify + Local ~/Music)
// =============================================================================
function parseEmbeddableMediaURL(rawUrl) {
  const u = String(rawUrl || '').trim();
  if (!u) return null;
  // YouTube playlist (?list=...)
  const listM = u.match(/[?&]list=([a-zA-Z0-9_-]+)/);
  const vidM = u.match(/(?:youtube\.com\/watch\?.*v=|youtu\.be\/|youtube\.com\/embed\/|youtube-nocookie\.com\/embed\/)([a-zA-Z0-9_-]{11})/);
  if (vidM && listM) {
    return { embedUrl: `https://www.youtube-nocookie.com/embed/${vidM[1]}?list=${listM[1]}&rel=0`, label: 'YouTube Playlist' };
  }
  if (vidM) {
    return { embedUrl: `https://www.youtube-nocookie.com/embed/${vidM[1]}?rel=0`, label: 'YouTube Mix' };
  }
  if (listM) {
    return { embedUrl: `https://www.youtube-nocookie.com/embed/videoseries?list=${listM[1]}`, label: 'YouTube Playlist' };
  }
  // Spotify playlist / album / track
  const spotM = u.match(/open\.spotify\.com\/(playlist|album|track)\/([a-zA-Z0-9]+)/);
  if (spotM) {
    return { embedUrl: `https://open.spotify.com/embed/${spotM[1]}/${spotM[2]}?utm_source=generator&theme=0`, label: `Spotify ${spotM[1]}` };
  }
  // Internet Archive embed
  const archM = u.match(/archive\.org\/(?:details|embed)\/([a-zA-Z0-9_.-]+)/);
  if (archM) {
    return { embedUrl: `https://archive.org/embed/${archM[1]}`, label: 'Internet Archive' };
  }
  return null;
}

export async function renderJukeboxTab(container, tab, hooks) {
  if (!tab.jbState) {
    tab.jbState = {
      data: null,
      savedMixes: null,
      subtab: 'mixes', // 'radio' | 'mixes' | 'local'
      customDir: '',
      filter: '',
      nowTitle: '',
      nowSub: '',
      nowUrl: '',
      nowNonce: 0,
      audioStatus: '',
      activeMixId: 'odysseus-waves',
      useAltEmbed: false,
      customTitleInput: '',
      customInput: '',
    };
  }
  const st = tab.jbState;
  if (!st.data) {
    try { st.data = await api.loadJukebox(st.customDir); } catch (_) { st.data = { musicDir: '', stations: [], mixes: [], tracks: [] }; }
  }
  if (st.savedMixes === null) {
    try {
      const settings = await api.getSettings();
      const parsed = JSON.parse(settings?.jukeboxSavedMixes || '[]');
      st.savedMixes = Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      st.savedMixes = [];
    }
  }
  const d = st.data;
  const mixes = [...(d.mixes || []), ...(st.savedMixes || [])];
  const activeMix = mixes.find((m) => m.id === st.activeMixId) || mixes[0] || null;
  const q = (st.filter || '').trim().toLowerCase();
  const visibleTracks = (d.tracks || []).filter((t) => !q || t.title.toLowerCase().includes(q) || t.folder.toLowerCase().includes(q));
  const isLiveRadio = st.nowUrl && (st.nowUrl.includes('/radio/') || st.nowUrl.startsWith('/jukebox-radio/'));
  const audioSrc = st.nowUrl
    ? (isLiveRadio ? `${st.nowUrl}${st.nowUrl.includes('?') ? '&' : '?'}t=${st.nowNonce}` : st.nowUrl)
    : '';
  const currentEmbedUrl = activeMix
    ? (st.useAltEmbed && activeMix.altEmbedUrl ? activeMix.altEmbedUrl : activeMix.embedUrl)
    : '';

  container.className = 'special-tab-view reader-shell';
  container.innerHTML = `
    <div class="reader-toolbar">
      <div class="reader-tb-group">
        <span class="reader-book-title">Studio Jukebox</span>
        <div class="seg-group">
          <button type="button" class="seg-btn ${st.subtab === 'radio' ? 'active' : ''}" data-jb-tab="radio">📻 SomaFM Live (${(d.stations || []).length})</button>
          <button type="button" class="seg-btn ${st.subtab === 'mixes' ? 'active' : ''}" data-jb-tab="mixes">🌌 Odysseus &amp; The Journey (${mixes.length})</button>
          <button type="button" class="seg-btn ${st.subtab === 'local' ? 'active' : ''}" data-jb-tab="local">🎵 Local Music (${(d.tracks || []).length})</button>
        </div>
      </div>
      <div class="reader-tb-group">
        <button type="button" class="small-btn" id="jb-odysseus-ch">Odysseus Channel ↗</button>
        <button type="button" class="small-btn" id="jb-spotify">Spotify Web ↗</button>
        <button type="button" class="small-btn" id="jb-pick-dir">Music Folder…</button>
        <button type="button" class="small-btn" id="jb-rescan">↻ Rescan</button>
      </div>
    </div>

    <div class="reader-device-bar" style="padding:8px 14px">
      <div style="flex:1;min-width:180px">
        <strong style="color:var(--fg-strong)">${escapeHTML(st.nowTitle || 'SomaFM Live Streaming & Local Audio Player')}</strong>
        <div class="mini-card-sub" id="jb-status-line">${escapeHTML(st.audioStatus || st.nowSub || `Select a SomaFM station (direct local streaming proxy) or local track from ${d.musicDir || '~/Music'}`)}</div>
      </div>
      <audio id="jb-audio" controls preload="none" ${audioSrc ? `src="${escapeHTML(audioSrc)}"` : ''} style="width:390px;max-width:52%"></audio>
      ${st.nowUrl ? '<button type="button" class="small-btn" id="jb-stop">⏹ Stop</button>' : ''}
    </div>

    ${st.subtab === 'radio' ? `
      <div class="reader-body" style="overflow-y:auto;padding:16px">
        <div class="reader-toc-head" style="margin-bottom:10px">SomaFM Live Focus Radio — Real-Time Loopback Stream Proxy (Auto-Failover across ice1–ice6)</div>
        <div style="display:grid;grid-template-columns:repeat(auto-fill, minmax(290px, 1fr));gap:10px">
          ${(d.stations || []).map((s) => `
            <div class="mini-card ${st.nowUrl === s.streamUrl ? 'active-btn' : ''}" style="cursor:pointer" data-jb-url="${escapeHTML(s.streamUrl)}" data-jb-title="${escapeHTML(s.name)}" data-jb-sub="${escapeHTML(s.genre + ' — ' + s.description)}">
              <div class="mini-card-head">
                <span>${st.nowUrl === s.streamUrl ? '🔊' : '▶'} ${escapeHTML(s.name)}</span>
                <span class="lib-val-pill muted">${escapeHTML(s.genre)}</span>
              </div>
              <div class="mini-card-sub">${escapeHTML(s.description)}</div>
            </div>
          `).join('')}
        </div>
      </div>
    ` : st.subtab === 'mixes' ? `
      <div class="reader-body" style="display:grid;grid-template-columns:360px 1fr;overflow:hidden">
        <div class="lib-grid-scroll" style="border-right:1px solid var(--border);display:flex;flex-direction:column;gap:10px">
          <div class="reader-toc-head">Odysseus Chillwave &amp; GTA IV Radio</div>
          ${mixes.map((m) => `
            <div class="mini-card ${activeMix && activeMix.id === m.id ? 'active-btn' : ''}" style="cursor:pointer" data-jb-mix="${escapeHTML(m.id)}">
              <div class="mini-card-head">
                <span>▶ ${escapeHTML(m.title)}</span>
                <span style="display:flex;align-items:center;gap:4px">
                  <span class="lib-val-pill muted">${escapeHTML(m.genre || 'Mix')}</span>
                  ${m.isCustom ? `<button type="button" class="icon-mini" data-del-mix="${escapeHTML(m.id)}" title="Remove saved mix">×</button>` : ''}
                </span>
              </div>
              <div class="mini-card-sub" style="margin-top:3px">${escapeHTML(m.subtitle || '')}</div>
              ${m.description ? `<div class="mini-card-sub" style="margin-top:4px">${escapeHTML(m.description)}</div>` : ''}
            </div>
          `).join('')}

          <div class="mini-card" style="margin-top:4px">
            <div class="mini-card-head">
              <span>+ Save &amp; Embed Odysseus / Spotify / YouTube Mix</span>
            </div>
            <div class="mini-card-sub" style="margin:4px 0 6px">Pin any YouTube mix/playlist (e.g. Odysseus <em>MIDNIGHT</em>, <em>PYRAMIDS</em>, <em>Wavesurfer</em>, <em>Offworld</em>, <em>Peripheral</em>), Spotify playlist, or Archive.org mix permanently:</div>
            <input type="text" id="jb-custom-title" value="${escapeHTML(st.customTitleInput)}" placeholder="Title (e.g. Odysseus — MIDNIGHT Chillwave)" style="width:100%;box-sizing:border-box;margin-bottom:5px;background:var(--bg-input);color:var(--fg-strong);border:1px solid var(--border-strong);border-radius:4px;padding:4px 6px;font-size:11.5px"/>
            <div style="display:flex;gap:6px">
              <input type="text" id="jb-custom-url" value="${escapeHTML(st.customInput)}" placeholder="https://youtube.com/watch?v=... or open.spotify.com/..." style="flex:1;min-width:0;background:var(--bg-input);color:var(--fg-strong);border:1px solid var(--border-strong);border-radius:4px;padding:4px 6px;font-size:11.5px"/>
              <button type="button" class="btn btn-primary" style="padding:3px 9px" id="jb-load-custom">Save &amp; Play</button>
            </div>
            <div style="display:flex;gap:6px;margin-top:6px;flex-wrap:wrap">
              <button type="button" class="small-btn" id="jb-browse-odysseus">Browse @OdysseusOfficial ↗</button>
              <button type="button" class="small-btn" id="jb-browse-odysseus-links">Odysseus Playlists Hub ↗</button>
            </div>
          </div>

          ${activeMix && activeMix.tracks && activeMix.tracks.length ? `
            <div class="mini-card">
              <div class="mini-card-head"><span>The Journey — Official Tracklist (${activeMix.tracks.length})</span></div>
              <ol style="margin:6px 0 0 18px;padding:0;font-size:11.5px;line-height:1.55;color:var(--fg-muted)">
                ${activeMix.tracks.map((tr) => `<li>${escapeHTML(tr)}</li>`).join('')}
              </ol>
            </div>
          ` : ''}
        </div>

        <div style="display:flex;flex-direction:column;overflow:hidden;background:var(--bg-workbench)">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 14px;border-bottom:1px solid var(--border);background:var(--bg-sidebar)">
            <div>
              <strong style="color:var(--fg-strong)">${escapeHTML(activeMix?.title || 'Embedded Player')}</strong>
              <div class="mini-card-sub">${escapeHTML(activeMix?.subtitle || '')}</div>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              ${activeMix && activeMix.altEmbedUrl ? `
                <button type="button" class="small-btn" id="jb-toggle-alt">${st.useAltEmbed ? 'Switch to Primary YouTube Embed' : (activeMix.altEmbedUrl.includes('spotify') ? 'Switch to Spotify Playlist Embed' : 'Switch to Internet Archive Backup')}</button>
              ` : ''}
              ${activeMix?.externalURL || activeMix?.externalUrl ? `
                <button type="button" class="small-btn" id="jb-open-mix-ext">Open in Browser ↗</button>
              ` : ''}
            </div>
          </div>
          <div style="flex:1;display:flex;align-items:center;justify-content:center;padding:14px;min-height:0">
            ${currentEmbedUrl ? `
              <iframe
                id="jb-embed-frame"
                src="${escapeHTML(currentEmbedUrl)}"
                referrerpolicy="strict-origin-when-cross-origin"
                allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                allowfullscreen
                style="width:100%;height:100%;max-width:1080px;max-height:620px;border:1px solid var(--border);border-radius:8px;background:#000"
                title="Studio Jukebox Embedded Mix"
              ></iframe>
            ` : '<div class="mini-card-sub">Select a curated mix or paste a YouTube / Spotify URL to embed.</div>'}
          </div>
        </div>
      </div>
    ` : `
      <div class="reader-body" style="overflow-y:auto;padding:14px">
        <div class="reader-toc-head" style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px">
          <span>Local Music (${visibleTracks.length}) — ${escapeHTML(d.musicDir || '~/Music')}</span>
          <input type="text" id="jb-filter" value="${escapeHTML(st.filter)}" placeholder="Filter tracks…" style="width:220px;background:var(--bg-input);color:var(--fg-strong);border:1px solid var(--border-strong);border-radius:3px;padding:3px 7px;font-size:12px"/>
        </div>
        <div style="display:flex;flex-direction:column;gap:5px">
          ${visibleTracks.map((t) => `
            <div class="lib-compact-row ${st.nowUrl === t.streamUrl ? 'selected' : ''}" data-jb-url="${escapeHTML(t.streamUrl)}" data-jb-title="${escapeHTML(t.title)}" data-jb-sub="${escapeHTML(t.folder + ' · ' + t.ext.toUpperCase() + ' · ' + fmtSize(t.sizeBytes))}">
              <span class="tab-badge">${escapeHTML(t.ext.slice(1).toUpperCase())}</span>
              <div style="flex:1;min-width:0">
                <div class="lib-card-title">${escapeHTML(t.title)}</div>
                <div class="lib-card-author">${escapeHTML(t.folder)} · ${fmtSize(t.sizeBytes)}</div>
              </div>
              <span class="mini-card-sub">▶</span>
            </div>
          `).join('') || `<div class="mini-card-sub" style="padding:12px">No local audio tracks found in <code>${escapeHTML(d.musicDir || '~/Music')}</code>. Click “Music Folder…” to pick your library.</div>`}
        </div>
      </div>
    `}
  `;

  const audioEl = container.querySelector('#jb-audio');
  const statusEl = container.querySelector('#jb-status-line');
  if (audioEl && audioSrc) {
    audioEl.addEventListener('playing', () => {
      st.audioStatus = `● Live — ${st.nowSub}`;
      if (statusEl) statusEl.textContent = st.audioStatus;
    });
    audioEl.addEventListener('waiting', () => {
      st.audioStatus = `Buffering live stream…`;
      if (statusEl) statusEl.textContent = st.audioStatus;
    });
    audioEl.addEventListener('error', () => {
      st.audioStatus = `Stream unavailable (check internet connection or click another SomaFM station)`;
      if (statusEl) statusEl.textContent = st.audioStatus;
    });
    if (st._shouldAutoplay) {
      st._shouldAutoplay = false;
      audioEl.load();
      audioEl.play().catch(() => {});
    }
  }

  container.querySelectorAll('[data-jb-tab]').forEach((b) => {
    b.addEventListener('click', () => {
      st.subtab = b.dataset.jbTab;
      renderJukeboxTab(container, tab, hooks);
    });
  });

  container.querySelector('#jb-odysseus-ch')?.addEventListener('click', () => api.openExternalURL('https://www.youtube.com/@OdysseusOfficial/videos').catch(() => {}));
  container.querySelector('#jb-browse-odysseus')?.addEventListener('click', () => api.openExternalURL('https://www.youtube.com/@OdysseusOfficial/videos').catch(() => {}));
  container.querySelector('#jb-browse-odysseus-links')?.addEventListener('click', () => api.openExternalURL('https://linktr.ee/odysseusclub').catch(() => {}));
  container.querySelector('#jb-spotify').addEventListener('click', () => api.openExternalURL('https://open.spotify.com').catch(() => {}));
  container.querySelector('#jb-pick-dir').addEventListener('click', async () => {
    const dir = await api.chooseDirectoryDialog('Choose Local Music Folder').catch(() => '');
    if (dir) {
      st.customDir = dir;
      st.data = null;
      st.subtab = 'local';
      renderJukeboxTab(container, tab, hooks);
    }
  });
  container.querySelector('#jb-rescan').addEventListener('click', () => {
    st.data = null;
    renderJukeboxTab(container, tab, hooks);
  });
  container.querySelector('#jb-stop')?.addEventListener('click', () => {
    if (audioEl) { audioEl.pause(); audioEl.removeAttribute('src'); audioEl.load(); }
    st.nowUrl = '';
    st.nowTitle = '';
    st.nowSub = '';
    st.audioStatus = '';
    renderJukeboxTab(container, tab, hooks);
  });
  container.querySelector('#jb-filter')?.addEventListener('input', (e) => {
    st.filter = e.target.value;
    renderJukeboxTab(container, tab, hooks).then(() => {
      const inp = container.querySelector('#jb-filter');
      if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
    });
  });
  container.querySelectorAll('[data-jb-url]').forEach((el) => {
    el.addEventListener('click', () => {
      st.nowUrl = el.dataset.jbUrl;
      st.nowTitle = el.dataset.jbTitle;
      st.nowSub = el.dataset.jbSub;
      st.nowNonce = Date.now();
      st.audioStatus = 'Connecting to SomaFM live stream…';
      st._shouldAutoplay = true;
      renderJukeboxTab(container, tab, hooks);
    });
  });
  container.querySelectorAll('[data-jb-mix]').forEach((el) => {
    el.addEventListener('click', (ev) => {
      if (ev.target.closest('[data-del-mix]')) return;
      st.activeMixId = el.dataset.jbMix;
      st.useAltEmbed = false;
      renderJukeboxTab(container, tab, hooks);
    });
  });
  container.querySelectorAll('[data-del-mix]').forEach((btn) => {
    btn.addEventListener('click', async (ev) => {
      ev.stopPropagation();
      const id = btn.dataset.delMix;
      st.savedMixes = (st.savedMixes || []).filter((m) => m.id !== id);
      if (st.activeMixId === id) st.activeMixId = 'odysseus-waves';
      await api.setSetting('jukeboxSavedMixes', JSON.stringify(st.savedMixes)).catch(() => {});
      hooks.toast('Removed saved mix');
      renderJukeboxTab(container, tab, hooks);
    });
  });
  container.querySelector('#jb-toggle-alt')?.addEventListener('click', () => {
    st.useAltEmbed = !st.useAltEmbed;
    renderJukeboxTab(container, tab, hooks);
  });
  container.querySelector('#jb-open-mix-ext')?.addEventListener('click', () => {
    const url = activeMix?.externalUrl || activeMix?.externalURL;
    if (url) api.openExternalURL(url).catch(() => {});
  });
  container.querySelector('#jb-load-custom')?.addEventListener('click', async () => {
    const raw = (container.querySelector('#jb-custom-url')?.value || '').trim();
    const titleVal = (container.querySelector('#jb-custom-title')?.value || '').trim();
    st.customInput = raw;
    st.customTitleInput = titleVal;
    const parsed = parseEmbeddableMediaURL(raw);
    if (!parsed) {
      hooks.toast('Paste a valid YouTube video/playlist, Spotify playlist, or Archive.org URL');
      return;
    }
    const newMix = {
      id: `custom-${Date.now()}`,
      title: titleVal || `${parsed.label}`,
      subtitle: raw,
      genre: parsed.label,
      embedUrl: parsed.embedUrl,
      externalUrl: raw,
      isCustom: true,
    };
    st.savedMixes = [...(st.savedMixes || []), newMix];
    st.activeMixId = newMix.id;
    st.useAltEmbed = false;
    st.customInput = '';
    st.customTitleInput = '';
    await api.setSetting('jukeboxSavedMixes', JSON.stringify(st.savedMixes)).catch(() => {});
    hooks.toast(`Saved "${newMix.title}" to Studio Jukebox`);
    renderJukeboxTab(container, tab, hooks);
  });
}
