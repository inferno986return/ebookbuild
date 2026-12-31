// Right-Panel Reference Book Viewer — Combined Full Dictionary Explorer & World English Bible (WEB)
// Under the top-right Book icon: switch smoothly between 📖 Dictionary (with category buttons,
// dictionary-type & language dropdown, consistent A–Z listing below search advice, chemical symbols,
// Pokédex, Elements, Places, Brands, Astronomy, Firearms, Acronyms & clickable cross-links)
// and 📜 Scripture (WEB).

import { api } from './api.js';
import { escapeHTML } from './editor.js';
import { renderEmbeddedDictionaryCardHTML, bindEmbeddedDictionaryCardEvents } from './reader-overlays.js';

const DICT_CATEGORIES = [
  { id: 'all',      label: 'All',          hint: 'Browse all 131k+ dictionary entries A–Z' },
  { id: 'chem',     label: '⚛ Chem',       hint: 'Chemistry terms, formulas & compounds', featured: ['exothermic', 'endothermic', 'island of stability', 'mass number', 'atomic number', 'BaSO4', 'H2SO4', 'covalent bond', 'catalyst', 'redox'] },
  { id: 'elements', label: '🧪 Elements',   hint: '118 IUPAC Periodic Table elements',     featured: ['Aluminium', 'Barium', 'Carbon', 'Copper', 'Gold', 'Hydrogen', 'Iron', 'Mercury', 'Oxygen', 'Uranium'] },
  { id: 'pharma',   label: '💊 Medicine',   hint: 'WHO Essential Medicines & Drugs',       featured: ['Adrenaline', 'Amoxicillin', 'Aspirin', 'Diazepam', 'Ibuprofen', 'Insulin', 'Morphine', 'Paracetamol'] },
  { id: 'pokedex',  label: '🐾 Pokédex',       hint: 'Pokémon & Pokédex cards',                             featured: ['Bulbasaur', 'Charizard', 'Charmander', 'Ditto', 'Eevee', 'Gengar', 'Mewtwo', 'Onix', 'Pikachu', 'Squirtle'] },
  { id: 'tes',      label: '🐉 Elder Scrolls', hint: 'Nirn, Tamriel, Skyrim Holds, Cities, Lore & Calendar', featured: ['Battlespire', 'Blacklight', 'Cyrodiil', 'Dwarven', 'Eastmarch', 'Hjaalmarch', 'Morrowind', 'Nirn', 'Orsinium', 'Potema', 'Skyrim', 'Solstheim', 'Symmachus', 'Tamriel', 'Tharn', 'Torygg'] },
  { id: 'fallout',  label: '☢️ Fallout',       hint: 'Vault-Tec, Races, Creatures, Brands & FO1/2/3/NV/4/76 Locations', featured: ['Aqua Pura', 'Arroyo', 'BlamCo', 'Brotherhood of Steel', 'Deathclaw', 'Diamond City', 'Dunwich', 'Enclave', 'Far Harbor', 'Goodsprings', 'Hoover Dam', 'Megaton', 'New Reno', 'New Vegas', 'Nuka-Cola', 'Pip-Boy', 'Shady Sands', 'Slocum’s Joe', 'Super Mutant', 'Trog', 'Vault-Tec', 'Wanamingo', 'Whitespring'] },
  { id: 'astro',    label: '🌌 Astronomy',     hint: 'Constellations, stars & planets',                     featured: ['Aldebaran', 'Andromeda', 'Cassiopeia', 'Draco', 'Moon', 'Orion', 'Polaris', 'Sirius', 'Ursa Major', 'Ursa Minor'] },
  { id: 'brands',   label: '🏢 Brands',        hint: 'Companies, publishers & trademarks',                  isBrands: true, featured: ['Brave', 'Deloitte', 'Game Freak', 'Kodak', 'Leica', 'Nintendo', 'Sony', 'Waterstones'] },
  { id: 'places',   label: '🗺 Places',        hint: 'Cities, counties, states & book towns',               featured: ['Cheltenham', 'Connecticut', 'London', 'Monteriggioni', 'New York', 'Piccadilly Circus', 'Seoul', 'Stratford-upon-Avon', 'Tokyo', 'Yorkshire'] },
  { id: 'acronyms', label: '🔤 Acronyms',      hint: 'Publishing, IT & legal acronyms',                     featured: ['DKIM', 'DMARC', 'DNS', 'DRM', 'EPUB', 'GDPR', 'ISBN', 'ITIL', 'ONIX for Books', 'SPF'] },
  { id: 'lit',      label: '📜 Lit & Food',    hint: 'Authors, plays, sauces & studies',                    featured: ['Auguste Escoffier', 'Béchamel', 'Gingerbread men', 'Hajime', 'Hamlet', 'Hollandaise', 'Rōmaji', 'Vexillology', 'Waiting for Godot'] },
  { id: 'firearms', label: '🔫 Firearms',      hint: 'Calibres, makers & models',                           featured: ['9mm Parabellum', 'Colt', 'Glock', 'Lee-Enfield', 'Webley', 'Winchester'] },
  { id: 'gaming',   label: '⚔ Gaming',         hint: 'TES, Fallout, AC & fictional corps',                  featured: ['Abstergo', 'Battlespire', 'Federal Bureau of Control', 'Gadgetron', 'Megacorp', 'Nuka-Cola', 'Skyrim', 'Tamriel', 'Vault-Tec'] },
];

const SCOPE_CATEGORY_IDS = new Set(['chem', 'elements', 'pharma', 'pokedex', 'tes', 'fallout', 'astro', 'places', 'brands', 'acronyms', 'firearms', 'gaming', 'lit']);

const DICT_LANG_OPTIONS = [
  ['', '🌐 Auto'],
  ['en', '🇬🇧 English'],
  ['chem', '⚛ Chem'],
  ['elements', '🧪 Elements'],
  ['pharma', '💊 Medicine'],
  ['pokedex', '🐾 Pokédex'],
  ['tes', '🐉 Elder Scrolls'],
  ['fallout', '☢️ Fallout'],
  ['astro', '🌌 Astronomy'],
  ['places', '🗺 Places'],
  ['brands', '🏢 Brands'],
  ['acronyms', '🔤 Acronyms'],
  ['firearms', '🔫 Firearms'],
  ['gaming', '⚔ Gaming'],
  ['lit', '📜 Lit & Food'],
  ['la', '🏛 Latin'],
  ['el', '🇬🇷 Greek'],
  ['eo', '★ Esperanto'],
  ['ja', '🇯🇵 Japanese'],
  ['ko', '🇰🇷 Korean'],
  ['fr', '🇫🇷 French'],
  ['de', '🇩🇪 German'],
  ['it', '🇮🇹 Italian'],
  ['es', '🇪🇸 Spanish'],
  ['cs', '🇨🇿 Czech'],
  ['nl', '🇳🇱 Dutch'],
  ['ru', '🇷🇺 Russian'],
  ['mi', '🇳🇿 Māori'],
];

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

const panelState = {
  mode: 'dict', // 'dict' | 'scripture'
  // Dictionary sub-state
  dictQuery: '',
  dictLang: '',
  dictCategory: 'all',
  dictAlpha: '', // '' (A-Z from A) | 'a'..'z'
  dictResult: null,
  dictMatches: [],
  dictBrandMatches: [],
  dictView: 'search', // 'search' | 'card'
  dictHistory: [],
  dictLoadedOnce: false,
  // Scripture sub-state
  books: [],
  testament: 'ALL',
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

function cleanDefSnippet(def) {
  return String(def || '')
    .replace(/\[[A-Z]+\|[^\]]*\]\s*/g, '')
    .replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, a, b) => b || a)
    .trim();
}

async function runDictSearch(query, catId = panelState.dictCategory, alpha = panelState.dictAlpha) {
  const q = String(query || '').trim();
  panelState.dictQuery = q;
  panelState.dictCategory = catId || 'all';
  panelState.dictAlpha = q ? '' : String(alpha || '').toLowerCase();
  panelState.dictView = 'search';
  panelState.dictMatches = [];
  panelState.dictBrandMatches = [];
  panelState.dictLoadedOnce = true;

  // Dedicated Brands & Trademarks SQLite table
  if (panelState.dictCategory === 'brands') {
    try {
      const allBrands = (await api.searchBrands(q, 'all', 120)) || [];
      const sorted = [...allBrands].sort((a, b) =>
        String(a.display || a.key || '').localeCompare(String(b.display || b.key || ''), undefined, { sensitivity: 'base' })
      );
      panelState.dictBrandMatches = panelState.dictAlpha
        ? sorted.filter((b) => String(b.display || b.key || '').toLowerCase().startsWith(panelState.dictAlpha))
        : sorted;
    } catch (_) {}
    renderScripturePanel();
    return;
  }

  // Places category (gazetteer browse + search)
  if (panelState.dictCategory === 'places' && !q) {
    const placesCat = DICT_CATEGORIES.find((c) => c.id === 'places');
    const featured = [...(placesCat?.featured || [])].sort((a, b) => a.localeCompare(b));
    const filtered = panelState.dictAlpha
      ? featured.filter((p) => p.toLowerCase().startsWith(panelState.dictAlpha))
      : featured;
    panelState.dictMatches = filtered.map((p) => ({ word: p.toLowerCase(), display: p, pos: 'place', source: 'Gazetteer', definition: 'Click to open full Place & Geo-Coordinates card (with Map Viewer & Google/OSM/Apple links).' }));
    renderScripturePanel();
    return;
  }

  try {
    let searchArg = q;
    if (panelState.dictCategory !== 'all' && panelState.dictCategory !== 'places') {
      if (q) searchArg = `cat:${panelState.dictCategory}|${q}`;
      else if (panelState.dictAlpha) searchArg = `cat:${panelState.dictCategory}|alpha:${panelState.dictAlpha}`;
      else searchArg = `cat:${panelState.dictCategory}`;
    } else if (!q && panelState.dictAlpha) {
      searchArg = `alpha:${panelState.dictAlpha}`;
    }

    if (q) {
      const langArg = SCOPE_CATEGORY_IDS.has(panelState.dictLang)
        ? (panelState.dictLang === 'chem' ? 'chem' : '')
        : panelState.dictLang;
      const [exact, list] = await Promise.all([
        langArg ? api.lookupWordInLang(q, langArg) : api.lookupWord(q),
        api.searchWebsterDict(searchArg, 80),
      ]);
      panelState.dictResult = exact || null;
      panelState.dictMatches = Array.isArray(list) ? list : [];
      if (exact?.found && (panelState.dictCategory === 'all' || panelState.dictMatches.length <= 1)) {
        panelState.dictView = 'card';
      }
      if (!panelState.dictHistory.includes(q)) {
        panelState.dictHistory.unshift(q);
        if (panelState.dictHistory.length > 10) panelState.dictHistory.pop();
      }
    } else {
      panelState.dictResult = null;
      const list = await api.searchWebsterDict(searchArg, 80);
      panelState.dictMatches = (Array.isArray(list) ? list : []).sort((a, b) =>
        String(a.display || a.word || '').localeCompare(String(b.display || b.word || ''), undefined, { sensitivity: 'base' })
      );
    }
  } catch (_) {
    panelState.dictResult = q ? { found: false, entry: { word: q } } : null;
  }
  renderScripturePanel();
}

async function runDictLookup(query, lang = panelState.dictLang) {
  const q = String(query || '').trim();
  panelState.dictQuery = q;
  panelState.dictLang = String(lang || '').trim();
  if (!q) {
    await runDictSearch('', panelState.dictCategory, panelState.dictAlpha);
    return;
  }
  const backendLang = SCOPE_CATEGORY_IDS.has(panelState.dictLang)
    ? (panelState.dictLang === 'chem' ? 'chem' : '')
    : panelState.dictLang;
  try {
    panelState.dictResult = backendLang
      ? await api.lookupWordInLang(q, backendLang)
      : await api.lookupWord(q);
    panelState.dictView = 'card';
  } catch (_) {
    panelState.dictResult = { found: false, entry: { word: q } };
    panelState.dictView = 'card';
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

function renderAlphaBarHTML() {
  return `
    <div class="alpha-bar" aria-label="Browse A to Z">
      <button type="button" class="alpha-btn ${!panelState.dictAlpha ? 'active' : ''}" data-ref-alpha="">A–Z</button>
      ${ALPHABET.map((L) => `
        <button type="button" class="alpha-btn ${panelState.dictAlpha === L.toLowerCase() ? 'active' : ''}" data-ref-alpha="${L.toLowerCase()}">${L}</button>
      `).join('')}
    </div>
  `;
}

function renderDictBodyContent() {
  const activeCat = DICT_CATEGORIES.find((c) => c.id === panelState.dictCategory) || DICT_CATEGORIES[0];

  if (panelState.dictView === 'card' && panelState.dictQuery && panelState.dictResult) {
    const backBtn = `<div style="margin-bottom:8px"><button type="button" class="small-btn" id="ref-dict-back">← Back to ${escapeHTML(activeCat.label)} A–Z List</button></div>`;
    return `${backBtn}${renderEmbeddedDictionaryCardHTML(panelState.dictQuery, panelState.dictResult, panelState.dictLang)}`;
  }

  const adviceBox = `
    <div class="ref-advice-box">
      <div><strong>${escapeHTML(activeCat.label)}</strong> — ${escapeHTML(activeCat.hint)}</div>
      <div class="mini-card-sub">Search any headword, chemical formula (<code>BaSO4</code>), element, place, Pokémon, or brand — or browse alphabetically below:</div>
      ${renderAlphaBarHTML()}
    </div>
  `;

  // Brands directory results (using exact BrandEntry JSON fields: display, key, sector, owner, definition!)
  if (panelState.dictCategory === 'brands') {
    const list = panelState.dictBrandMatches || [];
    const itemsHTML = list.length
      ? `
        <div class="mini-card-sub" style="margin:6px 0">Showing ${list.length} brands A–Z${panelState.dictAlpha ? ` (${panelState.dictAlpha.toUpperCase()})` : ''}${panelState.dictQuery ? ` matching “${escapeHTML(panelState.dictQuery)}”` : ''}:</div>
        <div class="ref-results-list">
          ${list.map((b) => {
            const title = b.display || b.key || 'Brand';
            const badge = b.sector || (b.markType ? b.markType.replace(/_/g, ' ') : 'Brand');
            const summary = b.definition || b.editorialAdvice || b.owner || '';
            return `
              <button type="button" class="ref-result-item" data-ref-pick="${escapeHTML(title)}">
                <div class="ref-result-head">
                  <strong>${escapeHTML(title)}</strong>
                  <span class="lib-val-pill muted">${escapeHTML(badge)}</span>
                </div>
                ${b.owner ? `<div class="ref-result-meta">${escapeHTML(b.owner)}</div>` : ''}
                ${summary ? `<div class="ref-result-sub">${escapeHTML(summary.slice(0, 130))}</div>` : ''}
              </button>
            `;
          }).join('')}
        </div>
      `
      : `<div class="mini-card-sub" style="padding:8px 2px">No brands found${panelState.dictAlpha ? ` starting with “${panelState.dictAlpha.toUpperCase()}”` : ''}. Click <strong>A–Z</strong> above to view all.</div>`;
    return `${adviceBox}${itemsHTML}`;
  }

  // Standard & categorized dictionary A–Z results
  const list = panelState.dictMatches || [];
  const itemsHTML = list.length
    ? `
      <div class="mini-card-sub" style="margin:6px 0">Showing ${list.length} entries (${escapeHTML(activeCat.label)}${panelState.dictAlpha ? ` · ${panelState.dictAlpha.toUpperCase()}` : ' · A–Z'}):</div>
      <div class="ref-results-list">
        ${list.slice(0, 80).map((e) => {
          const title = e.display || e.word || '';
          const badge = e.pos || e.source || '';
          const desc = cleanDefSnippet(e.definition).slice(0, 130);
          return `
            <button type="button" class="ref-result-item" data-ref-pick="${escapeHTML(title)}">
              <div class="ref-result-head">
                <strong>${escapeHTML(title)}</strong>
                ${badge ? `<span class="lib-val-pill muted">${escapeHTML(badge)}</span>` : ''}
              </div>
              ${desc ? `<div class="ref-result-sub">${escapeHTML(desc)}</div>` : ''}
            </button>
          `;
        }).join('')}
      </div>
    `
    : `
      <div class="mini-card-sub" style="padding:8px 2px">
        No matching entries${panelState.dictAlpha ? ` starting with “${panelState.dictAlpha.toUpperCase()}”` : ''} in ${escapeHTML(activeCat.label)}.
        ${panelState.dictQuery ? `<div style="margin-top:8px"><button type="button" class="small-btn btn-primary" id="ref-dict-exact">🔍 Open Full Lookup Card for “${escapeHTML(panelState.dictQuery)}”</button></div>` : ''}
      </div>
    `;

  const recentStrip = panelState.dictHistory.length
    ? `<div style="margin-top:10px;padding-top:8px;border-top:1px solid var(--border);display:flex;flex-wrap:wrap;gap:4px;align-items:center"><span class="mini-card-sub">Recent:</span> ${panelState.dictHistory.map((h) => `<button type="button" class="sv-chip" data-ref-pick="${escapeHTML(h)}">${escapeHTML(h)}</button>`).join('')}</div>`
    : '';

  return `${adviceBox}${itemsHTML}${recentStrip}`;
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

  if (panelState.mode === 'dict') {
    hostEl.innerHTML = `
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
          <input type="text" id="ref-dict-input" value="${escapeHTML(panelState.dictQuery)}" placeholder="Search 131k+ words, chem (exothermic, BaSO4), Pokémon…" />
          <select id="ref-dict-lang" title="Dictionary Type or Language" style="max-width:96px;background:var(--bg-input);color:var(--fg-strong);border:1px solid var(--border-strong);border-radius:4px;padding:2px 4px;font-size:11px">
            ${DICT_LANG_OPTIONS.map(([k, lbl]) => `<option value="${k}" ${(panelState.dictLang === k || (!panelState.dictLang && panelState.dictCategory === k)) ? 'selected' : ''}>${lbl}</option>`).join('')}
          </select>
          <button type="button" class="small-btn" id="ref-dict-go" title="Search">Go</button>
          ${panelState.dictQuery ? '<button type="button" class="small-btn" id="ref-dict-clr" title="Clear">✕</button>' : ''}
        </div>
        <div class="sv-quick-strip" id="ref-cat-strip">
          ${DICT_CATEGORIES.map((c) => `
            <button type="button" class="sv-chip ${panelState.dictCategory === c.id ? 'active-chip' : ''}" data-ref-cat="${c.id}" title="${escapeHTML(c.hint)}">${escapeHTML(c.label)}</button>
          `).join('')}
        </div>
      </div>
      <div class="sv-body" id="sv-body">
        ${renderDictBodyContent()}
      </div>
    `;

    hostEl.querySelector('#sv-close')?.addEventListener('click', () => panelHooks.onClose?.());
    hostEl.querySelector('#sv-open-full')?.addEventListener('click', () => panelHooks.onOpenFullTab?.(panelState.dictQuery || ''));
    hostEl.querySelectorAll('[data-ref-mode]').forEach((b) => {
      b.addEventListener('click', async () => {
        panelState.mode = b.dataset.refMode || 'dict';
        if (panelState.mode === 'scripture' && !panelState.loaded) await loadCurrentChapter();
        renderScripturePanel();
      });
    });

    const dInp = hostEl.querySelector('#ref-dict-input');
    const dLang = hostEl.querySelector('#ref-dict-lang');
    dLang?.addEventListener('change', () => {
      const val = dLang.value;
      panelState.dictLang = val;
      if (SCOPE_CATEGORY_IDS.has(val)) {
        runDictSearch(dInp?.value || '', val, '');
      } else if (val === '' || val === 'en') {
        runDictSearch(dInp?.value || '', 'all', panelState.dictAlpha);
      } else if (panelState.dictQuery) {
        runDictLookup(panelState.dictQuery, val);
      }
    });
    dInp?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        runDictSearch(dInp.value, panelState.dictCategory, '');
      }
    });
    hostEl.querySelector('#ref-dict-go')?.addEventListener('click', () => runDictSearch(dInp?.value || '', panelState.dictCategory, ''));
    hostEl.querySelector('#ref-dict-clr')?.addEventListener('click', () => runDictSearch('', panelState.dictCategory, ''));
    hostEl.querySelectorAll('[data-ref-cat]').forEach((b) => {
      b.addEventListener('click', () => {
        const cid = b.dataset.refCat || 'all';
        panelState.dictLang = SCOPE_CATEGORY_IDS.has(cid) ? cid : '';
        runDictSearch(dInp?.value || '', cid, '');
      });
    });
    hostEl.querySelectorAll('[data-ref-alpha]').forEach((b) => {
      b.addEventListener('click', () => {
        runDictSearch('', panelState.dictCategory, b.dataset.refAlpha || '');
      });
    });
    hostEl.querySelectorAll('[data-ref-pick]').forEach((b) => {
      b.addEventListener('click', () => runDictLookup(b.dataset.refPick, panelState.dictLang));
    });
    hostEl.querySelector('#ref-dict-back')?.addEventListener('click', () => {
      panelState.dictView = 'search';
      if (!panelState.dictMatches.length && !panelState.dictBrandMatches.length) {
        runDictSearch('', panelState.dictCategory, panelState.dictAlpha);
      } else {
        renderScripturePanel();
      }
    });
    hostEl.querySelector('#ref-dict-exact')?.addEventListener('click', () => {
      runDictLookup(panelState.dictQuery, panelState.dictLang);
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
        <span><strong>${escapeHTML(panelState.passageBanner.ref)}</strong> (${panelState.passageBanner.verses?.length || 0} v.)</span>
        <button type="button" class="small-btn" id="sv-copy-passage" title="Copy passage">Copy</button>
      </div>
    ` : ''}

    <div class="sv-body" id="sv-body">
      ${panelState.searchMode ? renderSearchResultsHTML() : renderChapterVersesHTML()}
    </div>
  `;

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
      panelState.testament = btn.dataset.svTest;
      if (panelState.searchMode && panelState.searchQuery) {
        await runSearch(panelState.searchQuery);
      } else {
        const nextList = filteredBooks();
        if (nextList.length && !nextList.some((b) => b.book === panelState.book)) {
          panelState.book = nextList[0].book;
          panelState.chapter = 1;
        }
        panelState.highlightVerse = 0;
        await loadCurrentChapter();
        renderScripturePanel();
      }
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
    panelState.chapter = parseInt(e.target.value, 10) || 1;
    panelState.highlightVerse = 0;
    panelState.searchMode = false;
    panelState.passageBanner = null;
    await loadCurrentChapter();
    renderScripturePanel();
  });

  hostEl.querySelector('#sv-prev-ch')?.addEventListener('click', async () => {
    if (panelState.chapter > 1) {
      panelState.chapter--;
      panelState.highlightVerse = 0;
      panelState.searchMode = false;
      panelState.passageBanner = null;
      await loadCurrentChapter();
      renderScripturePanel();
    }
  });

  hostEl.querySelector('#sv-next-ch')?.addEventListener('click', async () => {
    if (panelState.chapter < chCount) {
      panelState.chapter++;
      panelState.highlightVerse = 0;
      panelState.searchMode = false;
      panelState.passageBanner = null;
      await loadCurrentChapter();
      renderScripturePanel();
    }
  });

  hostEl.querySelector('#sv-verse-jump')?.addEventListener('change', (e) => {
    const v = parseInt(e.target.value, 10) || 0;
    if (!v) return;
    panelState.highlightVerse = v;
    renderScripturePanel();
    scrollToHighlightedVerse();
  });

  hostEl.querySelectorAll('[data-sv-quick]').forEach((btn) => {
    btn.addEventListener('click', () => runSearch(btn.dataset.svQuick));
  });

  hostEl.querySelector('#sv-copy-passage')?.addEventListener('click', () => {
    const p = panelState.passageBanner;
    if (!p?.verses?.length) return;
    const txt = `${p.ref} (WEB)\n` + p.verses.map((v) => `${v.verse} ${v.text}`).join('\n');
    navigator.clipboard?.writeText(txt).catch(() => {});
    panelHooks.toast?.(`Copied ${p.ref}`);
  });

  hostEl.querySelectorAll('[data-sv-open-ch]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      panelState.testament = 'ALL';
      panelState.book = btn.dataset.svBook;
      panelState.chapter = parseInt(btn.dataset.svCh, 10) || 1;
      panelState.highlightVerse = parseInt(btn.dataset.svV, 10) || 0;
      panelState.searchMode = false;
      panelState.passageBanner = null;
      await loadCurrentChapter();
      renderScripturePanel();
      scrollToHighlightedVerse();
    });
  });

  hostEl.querySelectorAll('[data-sv-copy-v]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = parseInt(btn.dataset.svCopyV, 10);
      const list = panelState.searchMode ? panelState.searchResults : panelState.verses;
      const v = list[idx];
      if (!v) return;
      const txt = formatVerseInsert(v, 'inline');
      navigator.clipboard?.writeText(txt).catch(() => {});
      panelHooks.toast?.(`Copied ${v.ref}`);
    });
  });

  hostEl.querySelectorAll('[data-sv-ins-v]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = parseInt(btn.dataset.svInsV, 10);
      const list = panelState.searchMode ? panelState.searchResults : panelState.verses;
      const v = list[idx];
      if (!v) return;
      panelHooks.onInsertSnippet?.(formatVerseInsert(v, 'quote'));
      panelHooks.toast?.(`Inserted ${v.ref} blockquote`);
    });
  });
}

function renderChapterVersesHTML() {
  if (!panelState.verses.length) {
    return '<div class="sv-empty">Loading World English Bible (WEB)…</div>';
  }
  return `
    <div class="sv-ch-heading">${escapeHTML(panelState.book)} ${panelState.chapter} <span class="sv-ch-sub">World English Bible (Public Domain)</span></div>
    ${panelState.verses.map((v, i) => `
      <div class="sv-verse-row ${v.verse === panelState.highlightVerse ? 'sv-hl' : ''}" data-sv-verse="${v.verse}">
        <span class="sv-vnum">${v.verse}</span>
        <span class="sv-vtext">${escapeHTML(v.text)}</span>
        <span class="sv-vacts">
          <button type="button" class="sv-mini-act" data-sv-copy-v="${i}" title="Copy verse with citation">📋</button>
          <button type="button" class="sv-mini-act" data-sv-ins-v="${i}" title="Insert as XHTML &lt;blockquote&gt;">⤵</button>
        </span>
      </div>
    `).join('')}
  `;
}

function renderSearchResultsHTML() {
  if (!panelState.searchResults.length) {
    return `<div class="sv-empty">No verses found matching “${escapeHTML(panelState.searchQuery)}”. Try a book citation like <code>John 3:16</code>, <code>Judges 5:25</code>, or a phrase like <code>living water</code>.</div>`;
  }
  return `
    <div class="sv-ch-heading">Search: “${escapeHTML(panelState.searchQuery)}” <span class="sv-ch-sub">${panelState.searchResults.length} verse${panelState.searchResults.length === 1 ? '' : 's'}</span></div>
    ${panelState.searchResults.map((v, i) => `
      <div class="sv-search-card">
        <div class="sv-search-head">
          <button type="button" class="sv-ref-link" data-sv-open-ch="1" data-sv-book="${escapeHTML(v.book)}" data-sv-ch="${v.chapter}" data-sv-v="${v.verse}">${escapeHTML(v.ref)} (${escapeHTML(v.testament)})</button>
          <div style="display:flex;gap:3px">
            <button type="button" class="sv-mini-act" data-sv-copy-v="${i}" title="Copy verse">📋</button>
            <button type="button" class="sv-mini-act" data-sv-ins-v="${i}" title="Insert XHTML blockquote">⤵</button>
          </div>
        </div>
        <div class="sv-vtext">${escapeHTML(v.text)}</div>
      </div>
    `).join('')}
  `;
}

export async function initScripturePanel(container, hooks = {}) {
  hostEl = container;
  panelHooks = hooks;
  renderScripturePanel();
  if (panelState.mode === 'dict' && !panelState.dictLoadedOnce) {
    await runDictSearch('', 'all', '');
  }
}

export async function openScripturePanelQuery(query, preferredMode = null) {
  if (!hostEl) return;
  if (preferredMode === 'dict' || preferredMode === 'scripture') {
    panelState.mode = preferredMode;
  } else if (query) {
    panelState.mode = /\d+:\d+|\b(genesis|exodus|psalms?|proverbs?|matthew|mark|luke|john|romans|corinthians|galatians|revelation|judges|isaiah|tobit|jeremiah)\b/i.test(query)
      ? 'scripture'
      : 'dict';
  }
  if (panelState.mode === 'dict') {
    if (query) await runDictLookup(query, panelState.dictLang);
    else await runDictSearch('', panelState.dictCategory, panelState.dictAlpha);
    return;
  }
  if (query) {
    await runSearch(query);
  } else {
    if (!panelState.loaded) await loadCurrentChapter();
    renderScripturePanel();
  }
}
