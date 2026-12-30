// Right-Panel Reference Book Viewer — Combined Offline Dictionary & World English Bible (WEB)
// Under the top-right Book icon: switch smoothly between 📖 Dictionary (with multi-language lookup,
// chemical symbols, Pokédex, Elements, Places, Plays, Brands & clickable cross-links) and 📜 Scripture (WEB).

import { api } from './api.js';
import { escapeHTML } from './editor.js';
import { renderEmbeddedDictionaryCardHTML, bindEmbeddedDictionaryCardEvents } from './reader-overlays.js';

const panelState = {
  mode: 'dict', // 'dict' | 'scripture'
  // Dictionary sub-state
  dictQuery: '',
  dictLang: '',
  dictResult: null,
  dictHistory: [],
  // Scripture sub-state
  books: [],
  testament: 'ALL', // ALL | OT | NT | DC
  book: 'Genesis',
  chapter: 1,
  highlightVerse: 0,
  verses: [],
  searchQuery: '',
  searchResults: [],
  searchMode: false,
  passageBanner: null,
  loaded: false,
};

const QUICK_DICT_CHIPS = [
  { label: 'BaSO₄', q: 'BaSO4', lang: '' },
  { label: 'Hollandaise', q: 'Hollandaise', lang: '' },
  { label: 'Escoffier', q: 'Auguste Escoffier', lang: '' },
  { label: 'Vexillology', q: 'vexillology', lang: '' },
  { label: 'Pikachu', q: 'Pikachu', lang: '' },
  { label: 'Cheltenham', q: 'Cheltenham', lang: '' },
  { label: 'Waiting for Godot', q: 'Waiting for Godot', lang: '' },
  { label: 'C (Element)', q: 'C', lang: 'chem' },
];

async function runDictLookup(query, lang = panelState.dictLang) {
  const q = String(query || '').trim();
  panelState.dictQuery = q;
  panelState.dictLang = String(lang || '').trim();
  if (!q) {
    panelState.dictResult = null;
    renderScripturePanel();
    return;
  }
  try {
    panelState.dictResult = panelState.dictLang
      ? await api.lookupWordInLang(q, panelState.dictLang)
      : await api.lookupWord(q);
  } catch (_) {
    panelState.dictResult = { found: false, entry: { word: q } };
  }
  if (!panelState.dictHistory.includes(q)) {
    panelState.dictHistory.unshift(q);
    if (panelState.dictHistory.length > 10) panelState.dictHistory.pop();
  }
  renderScripturePanel();
}

let hostEl = null;
let panelHooks = {};

const QUICK_REFS = [
  { label: 'Gen 1', ref: 'Genesis 1:1' },
  { label: 'Ps 23', ref: 'Psalms 23:1' },
  { label: 'Judges 5:25', ref: 'Judges 5:25' },
  { label: 'Prov 23:14', ref: 'Proverbs 23:14' },
  { label: 'Isa 53', ref: 'Isaiah 53:1' },
  { label: 'Tobit 4:7', ref: 'Tobit 4:7' },
  { label: 'Matt 5', ref: 'Matthew 5:1' },
  { label: 'John 1', ref: 'John 1:1' },
  { label: 'Rom 8', ref: 'Romans 8:1' },
  { label: '1 Cor 13', ref: '1 Corinthians 13:1' },
  { label: 'Rev 21', ref: 'Revelation 21:1' },
];

function filteredBooks() {
  if (panelState.testament === 'ALL') return panelState.books;
  return panelState.books.filter((b) => b.testament === panelState.testament);
}

function currentBookObj() {
  return panelState.books.find((b) => b.book === panelState.book) || filteredBooks()[0] || null;
}

async function ensureBooksLoaded() {
  if (panelState.books.length) return;
  try {
    panelState.books = (await api.listWEBBooks()) || [];
  } catch (_) {
    panelState.books = [];
  }
}

async function loadCurrentChapter() {
  await ensureBooksLoaded();
  const bObj = currentBookObj();
  if (bObj) {
    panelState.book = bObj.book;
    if (panelState.chapter < 1) panelState.chapter = 1;
    if (bObj.chapterCount && panelState.chapter > bObj.chapterCount) panelState.chapter = bObj.chapterCount;
  }
  try {
    panelState.verses = (await api.getWEBChapter(panelState.book, panelState.chapter)) || [];
  } catch (_) {
    panelState.verses = [];
  }
  panelState.loaded = true;
}

async function runSearch(query) {
  const q = String(query || '').trim();
  panelState.searchQuery = q;
  panelState.passageBanner = null;
  if (!q) {
    panelState.searchMode = false;
    panelState.searchResults = [];
    await loadCurrentChapter();
    renderScripturePanel();
    return;
  }
  await ensureBooksLoaded();
  // Try exact Scripture citation lookup first (e.g. "Judges 5:25", "John 3:16", "Tobit 4:7")
  try {
    const p = await api.lookupWEBPassage(q);
    if (p && p.valid && p.book && p.chapter) {
      panelState.testament = 'ALL';
      panelState.book = p.book;
      panelState.chapter = p.chapter;
      panelState.highlightVerse = p.startVerse || 0;
      panelState.searchMode = false;
      panelState.searchResults = [];
      panelState.passageBanner = p;
      await loadCurrentChapter();
      renderScripturePanel();
      scrollToHighlightedVerse();
      return;
    }
    if (p && p.errorMsg && p.book) {
      panelState.passageBanner = p;
    }
  } catch (_) {}

  // Otherwise run full-text term/idiom search across selected Testament/Apocrypha
  panelState.searchMode = true;
  try {
    const testFilter = panelState.testament === 'ALL' ? '' : panelState.testament;
    panelState.searchResults = (await api.searchWEBBible(q, testFilter, 120)) || [];
  } catch (_) {
    panelState.searchResults = [];
  }
  renderScripturePanel();
}

function scrollToHighlightedVerse() {
  if (!hostEl || !panelState.highlightVerse) return;
  requestAnimationFrame(() => {
    const row = hostEl.querySelector(`[data-sv-verse="${panelState.highlightVerse}"]`);
    if (row) row.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });
}

function formatVerseInsert(v, mode) {
  if (mode === 'quote') {
    return `<blockquote class="scripture">\n  <p>“${v.text}”</p>\n  <cite>${v.ref} (WEB)</cite>\n</blockquote>\n`;
  }
  return `“${v.text}” (${v.ref}, WEB)`;
}

export function renderScripturePanel() {
  if (!hostEl) return;
  const fBooks = filteredBooks();
  const bObj = currentBookObj();
  const chCount = bObj?.chapterCount || 1;
  const testCounts = {
    ALL: panelState.books.length || 73,
    OT: panelState.books.filter((b) => b.testament === 'OT').length || 39,
    NT: panelState.books.filter((b) => b.testament === 'NT').length || 27,
    DC: panelState.books.filter((b) => b.testament === 'DC').length || 7,
  };

  const isDict = panelState.mode === 'dict';
  const dictBodyHTML = `
    <div class="sv-header">
      <div class="sv-title-row">
        <span class="preview-title">📖 Reference <span class="sv-pd-badge">Dictionary &amp; Scripture</span></span>
        <div style="display:flex;gap:4px;align-items:center">
          <button type="button" class="small-btn" id="sv-open-full" title="Open full Dictionaries &amp; Esperanto tab">⤢ Tab</button>
          <button type="button" class="small-btn" id="sv-close" title="Close Reference Panel">×</button>
        </div>
      </div>
      <div class="ref-mode-bar">
        <button type="button" class="sv-tab-btn active" data-ref-mode="dict">📖 Dictionary</button>
        <button type="button" class="sv-tab-btn" data-ref-mode="scripture">📜 Scripture (WEB)</button>
      </div>
      <div class="sv-search-row">
        <input type="text" id="ref-dict-input" value="${escapeHTML(panelState.dictQuery)}" placeholder="Word, chemical (BaSO4), place, play, Pokémon, chef…" />
        <button type="button" class="small-btn" id="ref-dict-go" title="Look up">Go</button>
        ${panelState.dictQuery ? '<button type="button" class="small-btn" id="ref-dict-clr" title="Clear">✕</button>' : ''}
      </div>
      <div class="sv-quick-strip">
        ${QUICK_DICT_CHIPS.map((c) => `<button type="button" class="sv-chip" data-ref-quick="${escapeHTML(c.q)}" data-ref-qlang="${escapeHTML(c.lang)}">${escapeHTML(c.label)}</button>`).join('')}
      </div>
    </div>
    <div class="sv-body" id="sv-body">
      ${panelState.dictQuery && panelState.dictResult
        ? renderEmbeddedDictionaryCardHTML(panelState.dictQuery, panelState.dictResult, panelState.dictLang)
        : `<div class="sv-empty" style="text-align:left;line-height:1.6">
            <strong>Unified Offline Dictionary &amp; Reference</strong><br/>
            Search 131,000+ English &amp; multi-language entries, 118 Periodic Elements &amp; chemical symbols (<code>BaSO4</code>, <code>Au</code>, <code>C</code>), US States &amp; UK/Ireland Counties, French Mother Sauces &amp; Escoffier, Plays, Artists, Authors, Acronyms, Firearms, Literary Prizes, and Pokédex Cards.<br/>
            <span class="mini-card-sub">Switch to <strong>📜 Scripture (WEB)</strong> above anytime for the full offline World English Bible.</span>
            ${panelState.dictHistory.length ? `<div style="margin-top:8px;display:flex;flex-wrap:wrap;gap:4px;align-items:center"><span class="mini-card-sub">Recent:</span> ${panelState.dictHistory.map((h) => `<button type="button" class="sv-chip" data-ref-quick="${escapeHTML(h)}" data-ref-qlang="">${escapeHTML(h)}</button>`).join('')}</div>` : ''}
          </div>`
      }
    </div>
  `;

  if (isDict) {
    hostEl.innerHTML = dictBodyHTML;
    hostEl.querySelector('#sv-close')?.addEventListener('click', () => panelHooks.onClose?.());
    hostEl.querySelector('#sv-open-full')?.addEventListener('click', () => {
      panelHooks.onOpenFullTab?.(panelState.dictQuery || '');
    });
    hostEl.querySelectorAll('[data-ref-mode]').forEach((b) => {
      b.addEventListener('click', async () => {
        panelState.mode = b.dataset.refMode || 'dict';
        if (panelState.mode === 'scripture' && !panelState.loaded) await loadCurrentChapter();
        renderScripturePanel();
      });
    });
    const dInp = hostEl.querySelector('#ref-dict-input');
    dInp?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        runDictLookup(dInp.value, panelState.dictLang);
      }
    });
    hostEl.querySelector('#ref-dict-go')?.addEventListener('click', () => runDictLookup(dInp?.value || '', panelState.dictLang));
    hostEl.querySelector('#ref-dict-clr')?.addEventListener('click', () => runDictLookup('', ''));
    hostEl.querySelectorAll('[data-ref-quick]').forEach((b) => {
      b.addEventListener('click', () => runDictLookup(b.dataset.refQuick, b.dataset.refQlang || ''));
    });
    bindEmbeddedDictionaryCardEvents(hostEl, {
      onLookup: (term, lang) => runDictLookup(term, lang),
    });
    return;
  }

  hostEl.innerHTML = `
    <div class="sv-header">
      <div class="sv-title-row">
        <span class="preview-title">📖 Reference <span class="sv-pd-badge">WEB · Public Domain</span></span>
        <div style="display:flex;gap:4px;align-items:center">
          <button type="button" class="small-btn" id="sv-open-full" title="Open full-screen WEB Bible tab in Dictionaries">⤢ Tab</button>
          <button type="button" class="small-btn" id="sv-close" title="Close Reference Panel">×</button>
        </div>
      </div>

      <div class="ref-mode-bar">
        <button type="button" class="sv-tab-btn" data-ref-mode="dict">📖 Dictionary</button>
        <button type="button" class="sv-tab-btn active" data-ref-mode="scripture">📜 Scripture (WEB)</button>
      </div>

      <div class="sv-testament-row">
        ${[
          ['ALL', `All (${testCounts.ALL})`],
          ['OT', `OT (${testCounts.OT})`],
          ['NT', `NT (${testCounts.NT})`],
          ['DC', `Apoc / DC (${testCounts.DC})`],
        ].map(([k, lbl]) => `
          <button type="button" class="sv-tab-btn ${panelState.testament === k ? 'active' : ''}" data-sv-test="${k}">${lbl}</button>
        `).join('')}
      </div>

      <div class="sv-search-row">
        <input type="text" id="sv-search" value="${escapeHTML(panelState.searchQuery)}" placeholder="Citation (Judges 5:25) or term (salt of the earth)…" />
        <button type="button" class="small-btn" id="sv-search-go" title="Search or Jump">Go</button>
        ${panelState.searchQuery ? '<button type="button" class="small-btn" id="sv-search-clr" title="Clear Search">✕</button>' : ''}
      </div>

      <div class="sv-nav-row">
        <select id="sv-book" title="Select Bible Book">
          ${fBooks.map((b) => `<option value="${escapeHTML(b.book)}" ${b.book === panelState.book ? 'selected' : ''}>${escapeHTML(b.book)} (${b.testament})</option>`).join('')}
        </select>
        <div class="sv-ch-nav">
          <button type="button" class="small-btn" id="sv-prev-ch" ${panelState.chapter <= 1 ? 'disabled' : ''} title="Previous Chapter">◀</button>
          <select id="sv-chapter" title="Select Chapter">
            ${Array.from({ length: chCount }, (_, i) => i + 1).map((n) => `<option value="${n}" ${n === panelState.chapter ? 'selected' : ''}>Ch ${n}</option>`).join('')}
          </select>
          <button type="button" class="small-btn" id="sv-next-ch" ${panelState.chapter >= chCount ? 'disabled' : ''} title="Next Chapter">▶</button>
        </div>
        <select id="sv-verse-jump" title="Jump to Verse">
          <option value="0">v…</option>
          ${(panelState.verses || []).map((v) => `<option value="${v.verse}" ${v.verse === panelState.highlightVerse ? 'selected' : ''}>v.${v.verse}</option>`).join('')}
        </select>
      </div>

      <div class="sv-quick-strip">
        ${QUICK_REFS.map((q) => `<button type="button" class="sv-chip" data-sv-quick="${escapeHTML(q.ref)}">${escapeHTML(q.label)}</button>`).join('')}
      </div>
    </div>

    ${panelState.passageBanner?.errorMsg ? `
      <div class="sv-banner sv-banner-warn">⚠ ${escapeHTML(panelState.passageBanner.errorMsg)}</div>
    ` : panelState.passageBanner?.valid ? `
      <div class="sv-banner sv-banner-ok">
        <span><strong>${escapeHTML(panelState.passageBanner.canonical)}</strong> (WEB)</span>
        <button type="button" class="small-btn" id="sv-banner-insert">↙ Insert</button>
      </div>
    ` : ''}

    <div class="sv-body" id="sv-body">
      ${panelState.searchMode ? `
        <div class="sv-meta-bar">
          <span>Search: <strong>“${escapeHTML(panelState.searchQuery)}”</strong> — ${panelState.searchResults.length} verse(s)</span>
          <button type="button" class="small-btn" id="sv-back-chapter">← Back to ${escapeHTML(panelState.book)} ${panelState.chapter}</button>
        </div>
        ${panelState.searchResults.length ? panelState.searchResults.map((v, idx) => `
          <div class="sv-verse-row sv-search-hit" data-sv-sidx="${idx}">
            <div class="sv-hit-head">
              <button type="button" class="sv-ref-link" data-sv-goto-book="${escapeHTML(v.book)}" data-sv-goto-ch="${v.chapter}" data-sv-goto-v="${v.verse}">${escapeHTML(v.ref)} <span class="sv-t-tag">${escapeHTML(v.testament)}</span></button>
              <div class="sv-v-actions">
                <button type="button" class="sv-act" data-sv-copy-s="${idx}" title="Copy verse">📋</button>
                <button type="button" class="sv-act" data-sv-ins-s="${idx}" title="Insert inline quote at cursor">↙ Text</button>
                <button type="button" class="sv-act" data-sv-bq-s="${idx}" title="Insert XHTML blockquote at cursor">↙ Quote</button>
              </div>
            </div>
            <div class="sv-verse-text">${escapeHTML(v.text)}</div>
          </div>
        `).join('') : '<div class="sv-empty">No matching WEB Bible verses found for this search in the selected Testament filter.</div>'}
      ` : `
        <div class="sv-chapter-head">
          <h4>${escapeHTML(panelState.book)} ${panelState.chapter}</h4>
          <span class="sv-t-tag">${escapeHTML(bObj?.testament || '')} · ${(panelState.verses || []).length} verses</span>
        </div>
        ${(panelState.verses || []).map((v, idx) => `
          <div class="sv-verse-row ${v.verse === panelState.highlightVerse ? 'sv-verse-hi' : ''}" data-sv-verse="${v.verse}">
            <div class="sv-verse-line">
              <sup class="sv-vnum">${v.verse}</sup>
              <span class="sv-verse-text">${escapeHTML(v.text)}</span>
            </div>
            <div class="sv-v-actions">
              <button type="button" class="sv-act" data-sv-copy-c="${idx}" title="Copy ${escapeHTML(v.ref)}">📋 Copy</button>
              <button type="button" class="sv-act" data-sv-ins-c="${idx}" title="Insert inline quote at editor cursor">↙ Text</button>
              <button type="button" class="sv-act" data-sv-bq-c="${idx}" title="Insert XHTML blockquote at editor cursor">↙ Blockquote</button>
            </div>
          </div>
        `).join('') || '<div class="sv-empty">Loading World English Bible (WEB)…</div>'}
      `}
    </div>
  `;

  // Wire events
  hostEl.querySelector('#sv-close')?.addEventListener('click', () => panelHooks.onClose?.());
  hostEl.querySelector('#sv-open-full')?.addEventListener('click', () => {
    panelHooks.onOpenFullTab?.(panelState.searchQuery || `${panelState.book} ${panelState.chapter}`);
  });
  hostEl.querySelectorAll('[data-ref-mode]').forEach((b) => {
    b.addEventListener('click', () => {
      panelState.mode = b.dataset.refMode || 'scripture';
      renderScripturePanel();
    });
  });

  hostEl.querySelectorAll('[data-sv-test]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      panelState.testament = btn.dataset.svTest || 'ALL';
      if (panelState.searchMode && panelState.searchQuery) {
        await runSearch(panelState.searchQuery);
        return;
      }
      const list = filteredBooks();
      if (list.length && !list.some((b) => b.book === panelState.book)) {
        panelState.book = list[0].book;
        panelState.chapter = 1;
        panelState.highlightVerse = 0;
      }
      await loadCurrentChapter();
      renderScripturePanel();
    });
  });

  const searchInp = hostEl.querySelector('#sv-search');
  searchInp?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      runSearch(searchInp.value);
    }
  });
  hostEl.querySelector('#sv-search-go')?.addEventListener('click', () => runSearch(searchInp?.value || ''));
  hostEl.querySelector('#sv-search-clr')?.addEventListener('click', () => runSearch(''));
  hostEl.querySelector('#sv-back-chapter')?.addEventListener('click', async () => {
    panelState.searchMode = false;
    panelState.searchQuery = '';
    await loadCurrentChapter();
    renderScripturePanel();
  });

  hostEl.querySelector('#sv-book')?.addEventListener('change', async (e) => {
    panelState.book = e.target.value;
    panelState.chapter = 1;
    panelState.highlightVerse = 0;
    panelState.searchMode = false;
    panelState.passageBanner = null;
    await loadCurrentChapter();
    renderScripturePanel();
  });
  hostEl.querySelector('#sv-chapter')?.addEventListener('change', async (e) => {
    panelState.chapter = Number(e.target.value) || 1;
    panelState.highlightVerse = 0;
    panelState.searchMode = false;
    panelState.passageBanner = null;
    await loadCurrentChapter();
    renderScripturePanel();
  });
  hostEl.querySelector('#sv-prev-ch')?.addEventListener('click', async () => {
    if (panelState.chapter > 1) {
      panelState.chapter -= 1;
      panelState.highlightVerse = 0;
      panelState.searchMode = false;
      await loadCurrentChapter();
      renderScripturePanel();
    }
  });
  hostEl.querySelector('#sv-next-ch')?.addEventListener('click', async () => {
    if (panelState.chapter < chCount) {
      panelState.chapter += 1;
      panelState.highlightVerse = 0;
      panelState.searchMode = false;
      await loadCurrentChapter();
      renderScripturePanel();
    }
  });
  hostEl.querySelector('#sv-verse-jump')?.addEventListener('change', (e) => {
    panelState.highlightVerse = Number(e.target.value) || 0;
    renderScripturePanel();
    scrollToHighlightedVerse();
  });

  hostEl.querySelectorAll('[data-sv-quick]').forEach((b) => {
    b.addEventListener('click', () => runSearch(b.dataset.svQuick));
  });

  hostEl.querySelector('#sv-banner-insert')?.addEventListener('click', () => {
    const p = panelState.passageBanner;
    if (!p || !p.combined) return;
    panelHooks.onInsertText?.(`“${p.combined}” (${p.canonical}, WEB)`);
  });

  // Search hit click → jump to full chapter with that verse highlighted
  hostEl.querySelectorAll('[data-sv-goto-book]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      panelState.book = btn.dataset.svGotoBook;
      panelState.chapter = Number(btn.dataset.svGotoCh) || 1;
      panelState.highlightVerse = Number(btn.dataset.svGotoV) || 0;
      panelState.searchMode = false;
      await loadCurrentChapter();
      renderScripturePanel();
      scrollToHighlightedVerse();
    });
  });

  // Copy / Insert buttons for chapter verses & search results
  const bindActs = (attr, list, mode) => {
    hostEl.querySelectorAll(`[${attr}]`).forEach((btn) => {
      btn.addEventListener('click', () => {
        const v = list[Number(btn.getAttribute(attr))];
        if (!v) return;
        const txt = formatVerseInsert(v, mode);
        if (mode === 'copy') {
          navigator.clipboard?.writeText(`“${v.text}” (${v.ref}, WEB)`).catch(() => {});
          panelHooks.toast?.(`Copied ${v.ref} (WEB)`);
        } else {
          panelHooks.onInsertText?.(txt);
        }
      });
    });
  };
  bindActs('data-sv-copy-c', panelState.verses || [], 'copy');
  bindActs('data-sv-ins-c', panelState.verses || [], 'text');
  bindActs('data-sv-bq-c', panelState.verses || [], 'quote');
  bindActs('data-sv-copy-s', panelState.searchResults || [], 'copy');
  bindActs('data-sv-ins-s', panelState.searchResults || [], 'text');
  bindActs('data-sv-bq-s', panelState.searchResults || [], 'quote');
}

export async function initScripturePanel(container, hooks = {}) {
  hostEl = container;
  panelHooks = hooks;
  if (!panelState.loaded) {
    await loadCurrentChapter();
  }
  renderScripturePanel();
}

export async function openScripturePanelQuery(refOrQuery) {
  if (!hostEl) return;
  panelState.mode = 'scripture';
  if (refOrQuery && String(refOrQuery).trim()) {
    await runSearch(String(refOrQuery).trim());
  } else {
    if (!panelState.loaded) await loadCurrentChapter();
    renderScripturePanel();
  }
}

export async function openDictionaryPanelQuery(word, lang = '') {
  if (!hostEl) return;
  panelState.mode = 'dict';
  await runDictLookup(word, lang);
}
