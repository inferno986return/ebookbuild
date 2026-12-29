// Searchable Dropdown Language Picker for xml:lang / lang Tagging & Proofing
// Displays Flag, English Name, Endonym (Native Name), ISO 639-1 / BCP-47 Code, and Built-in Dict badge.

import { escapeHTML } from './editor.js';

export const STUDIO_LANGUAGES = [
  // Core Ebookbuild Studio Built-in Proofing / Dictionary Languages
  { code: 'en-GB', iso2: 'en', iso3: 'eng', flag: '🇬🇧', english: 'English (UK)', endonym: 'English (United Kingdom)', family: 'Germanic', builtIn: true },
  { code: 'en-US', iso2: 'en', iso3: 'eng', flag: '🇺🇸', english: 'English (US)', endonym: 'English (United States)', family: 'Germanic', builtIn: true },
  { code: 'en',    iso2: 'en', iso3: 'eng', flag: '🌐', english: 'English (International)', endonym: 'English', family: 'Germanic', builtIn: true },
  { code: 'eo',    iso2: 'eo', iso3: 'epo', flag: '★',  flagClass: 'lp-flag-eo', english: 'Esperanto', endonym: 'Esperanto', family: 'Planned / International', builtIn: true },
  { code: 'fr',    iso2: 'fr', iso3: 'fra', flag: '🇫🇷', english: 'French', endonym: 'Français', family: 'Romance', builtIn: true },
  { code: 'de',    iso2: 'de', iso3: 'deu', flag: '🇩🇪', english: 'German', endonym: 'Deutsch', family: 'Germanic', builtIn: true },
  { code: 'it',    iso2: 'it', iso3: 'ita', flag: '🇮🇹', english: 'Italian', endonym: 'Italiano', family: 'Romance', builtIn: true },
  { code: 'es',    iso2: 'es', iso3: 'spa', flag: '🇪🇸', english: 'Spanish', endonym: 'Español', family: 'Romance', builtIn: true },
  { code: 'es-ES', iso2: 'es', iso3: 'spa', flag: '🇪🇸', english: 'Spanish (Castilian)', endonym: 'Español (España)', family: 'Romance', builtIn: true },
  { code: 'es-419',iso2: 'es', iso3: 'spa', flag: '🇲🇽', english: 'Spanish (Latin America)', endonym: 'Español (Latinoamérica)', family: 'Romance', builtIn: true },
  { code: 'pt',    iso2: 'pt', iso3: 'por', flag: '🇵🇹', english: 'Portuguese', endonym: 'Português', family: 'Romance', builtIn: true },
  { code: 'pt-PT', iso2: 'pt', iso3: 'por', flag: '🇵🇹', english: 'Portuguese (European)', endonym: 'Português Europeu', family: 'Romance', builtIn: true },
  { code: 'pt-BR', iso2: 'pt', iso3: 'por', flag: '🇧🇷', english: 'Portuguese (Brazilian)', endonym: 'Português do Brasil', family: 'Romance', builtIn: true },
  { code: 'el',    iso2: 'el', iso3: 'ell', flag: '🇬🇷', english: 'Greek (Modern / Monotonic)', endonym: 'Ελληνικά', family: 'Hellenic', builtIn: true },
  { code: 'grc',   iso2: '—',  iso3: 'grc', flag: '🏛', english: 'Greek (Koine / Ancient Polytonic)', endonym: 'Κοινή Ἑλληνική', family: 'Hellenic / Biblical', builtIn: true },
  { code: 'la',    iso2: 'la', iso3: 'lat', flag: '🇻🇦', english: 'Latin', endonym: 'Latina', family: 'Italic / Classical', builtIn: true },
  { code: 'cop',   iso2: '—',  iso3: 'cop', flag: '☥',  english: 'Coptic', endonym: 'Ⲙⲉⲧⲣⲉⲙ̀ⲛⲭⲏⲙⲓ', family: 'Afroasiatic / Biblical', builtIn: true },
  { code: 'pl',    iso2: 'pl', iso3: 'pol', flag: '🇵🇱', english: 'Polish', endonym: 'Polski', family: 'Slavic (West · Latin)', builtIn: true },
  { code: 'cs',    iso2: 'cs', iso3: 'ces', flag: '🇨🇿', english: 'Czech', endonym: 'Čeština', family: 'Slavic (West · Latin)', builtIn: true },
  { code: 'sk',    iso2: 'sk', iso3: 'slk', flag: '🇸🇰', english: 'Slovak', endonym: 'Slovenčina', family: 'Slavic (West · Latin)', builtIn: true },
  { code: 'isv',   iso2: '—',  iso3: 'isv', flag: '✦',  english: 'Interslavic', endonym: 'Medžuslovjansky / Меджусловјанскы', family: 'Slavic (Zonal Planned)', builtIn: true },

  // Nordic, Maltese & Celtic Publishing Niches
  { code: 'nb',    iso2: 'nb', iso3: 'nob', flag: '🇳🇴', english: 'Norwegian Bokmål', endonym: 'Norsk bokmål', family: 'Nordic / Germanic' },
  { code: 'nn',    iso2: 'nn', iso3: 'nno', flag: '🇳🇴', english: 'Norwegian Nynorsk', endonym: 'Norsk nynorsk', family: 'Nordic / Germanic' },
  { code: 'no',    iso2: 'no', iso3: 'nor', flag: '🇳🇴', english: 'Norwegian (General)', endonym: 'Norsk', family: 'Nordic / Germanic' },
  { code: 'mt',    iso2: 'mt', iso3: 'mlt', flag: '🇲🇹', english: 'Maltese', endonym: 'Malti', family: 'Semitic (Latin Script)' },
  { code: 'cy',    iso2: 'cy', iso3: 'cym', flag: '🏴󠁧󠁢󠁷󠁬󠁳󠁿', english: 'Welsh', endonym: 'Cymraeg', family: 'Celtic (Brythonic)' },
  { code: 'br',    iso2: 'br', iso3: 'bre', flag: '🇫🇷', english: 'Breton', endonym: 'Brezhoneg', family: 'Celtic (Brythonic)' },
  { code: 'kw',    iso2: 'kw', iso3: 'cor', flag: '🏴', english: 'Cornish', endonym: 'Kernewek', family: 'Celtic (Brythonic)' },
  { code: 'ga',    iso2: 'ga', iso3: 'gle', flag: '🇮🇪', english: 'Irish', endonym: 'Gaeilge', family: 'Celtic (Goidelic)' },
  { code: 'gd',    iso2: 'gd', iso3: 'gla', flag: '🏴󠁧󠁢󠁳󠁣󠁴󠁿', english: 'Scottish Gaelic', endonym: 'Gàidhlig', family: 'Celtic (Goidelic)' },
  { code: 'gv',    iso2: 'gv', iso3: 'glv', flag: '🇮🇲', english: 'Manx', endonym: 'Gaelg', family: 'Celtic (Goidelic)' },

  // Major European, Slavic & Mediterranean Languages
  { code: 'nl',    iso2: 'nl', iso3: 'nld', flag: '🇳🇱', english: 'Dutch', endonym: 'Nederlands', family: 'Germanic' },
  { code: 'sv',    iso2: 'sv', iso3: 'swe', flag: '🇸🇪', english: 'Swedish', endonym: 'Svenska', family: 'Nordic / Germanic' },
  { code: 'da',    iso2: 'da', iso3: 'dan', flag: '🇩🇰', english: 'Danish', endonym: 'Dansk', family: 'Nordic / Germanic' },
  { code: 'fi',    iso2: 'fi', iso3: 'fin', flag: '🇫🇮', english: 'Finnish', endonym: 'Suomi', family: 'Uralic' },
  { code: 'is',    iso2: 'is', iso3: 'isl', flag: '🇮🇸', english: 'Icelandic', endonym: 'Íslenska', family: 'Nordic / Germanic' },
  { code: 'fo',    iso2: 'fo', iso3: 'fao', flag: '🇫🇴', english: 'Faroese', endonym: 'Føroyskt', family: 'Nordic / Germanic' },
  { code: 'ru',    iso2: 'ru', iso3: 'rus', flag: '🇷🇺', english: 'Russian', endonym: 'Русский', family: 'Slavic (East · Cyrillic)' },
  { code: 'uk',    iso2: 'uk', iso3: 'ukr', flag: '🇺🇦', english: 'Ukrainian', endonym: 'Українська', family: 'Slavic (East · Cyrillic)' },
  { code: 'be',    iso2: 'be', iso3: 'bel', flag: '🇧🇾', english: 'Belarusian', endonym: 'Беларуская', family: 'Slavic (East · Cyrillic)' },
  { code: 'bg',    iso2: 'bg', iso3: 'bul', flag: '🇧🇬', english: 'Bulgarian', endonym: 'Български', family: 'Slavic (South · Cyrillic)' },
  { code: 'sr',    iso2: 'sr', iso3: 'srp', flag: '🇷🇸', english: 'Serbian', endonym: 'Српски / Srpski', family: 'Slavic (South · Cyrillic/Latin)' },
  { code: 'hr',    iso2: 'hr', iso3: 'hrv', flag: '🇭🇷', english: 'Croatian', endonym: 'Hrvatski', family: 'Slavic (South · Latin)' },
  { code: 'bs',    iso2: 'bs', iso3: 'bos', flag: '🇧🇦', english: 'Bosnian', endonym: 'Bosanski', family: 'Slavic (South · Latin)' },
  { code: 'sl',    iso2: 'sl', iso3: 'slv', flag: '🇸🇮', english: 'Slovenian', endonym: 'Slovenščina', family: 'Slavic (South · Latin)' },
  { code: 'mk',    iso2: 'mk', iso3: 'mkd', flag: '🇲🇰', english: 'Macedonian', endonym: 'Македонски', family: 'Slavic (South · Cyrillic)' },
  { code: 'hu',    iso2: 'hu', iso3: 'hun', flag: '🇭🇺', english: 'Hungarian', endonym: 'Magyar', family: 'Uralic' },
  { code: 'ro',    iso2: 'ro', iso3: 'ron', flag: '🇷🇴', english: 'Romanian', endonym: 'Română', family: 'Romance' },
  { code: 'ca',    iso2: 'ca', iso3: 'cat', flag: '🇪🇸', english: 'Catalan', endonym: 'Català', family: 'Romance' },
  { code: 'gl',    iso2: 'gl', iso3: 'glg', flag: '🇪🇸', english: 'Galician', endonym: 'Galego', family: 'Romance' },
  { code: 'eu',    iso2: 'eu', iso3: 'eus', flag: '🇪🇸', english: 'Basque', endonym: 'Euskara', family: 'Language Isolate' },
  { code: 'et',    iso2: 'et', iso3: 'est', flag: '🇪🇪', english: 'Estonian', endonym: 'Eesti', family: 'Uralic' },
  { code: 'lv',    iso2: 'lv', iso3: 'lav', flag: '🇱🇻', english: 'Latvian', endonym: 'Latviešu', family: 'Baltic' },
  { code: 'lt',    iso2: 'lt', iso3: 'lit', flag: '🇱🇹', english: 'Lithuanian', endonym: 'Lietuvių', family: 'Baltic' },
  { code: 'sq',    iso2: 'sq', iso3: 'sqi', flag: '🇦🇱', english: 'Albanian', endonym: 'Shqip', family: 'Indo-European' },
  { code: 'lb',    iso2: 'lb', iso3: 'ltz', flag: '🇱🇺', english: 'Luxembourgish', endonym: 'Lëtzebuergesch', family: 'Germanic' },
  { code: 'tr',    iso2: 'tr', iso3: 'tur', flag: '🇹🇷', english: 'Turkish', endonym: 'Türkçe', family: 'Turkic' },
  { code: 'hy',    iso2: 'hy', iso3: 'hye', flag: '🇦🇲', english: 'Armenian', endonym: 'Հայերեն', family: 'Indo-European' },
  { code: 'ka',    iso2: 'ka', iso3: 'kat', flag: '🇬🇪', english: 'Georgian', endonym: 'ქართული', family: 'Kartvelian' },

  // Semitic, Biblical, Middle Eastern & World Languages
  { code: 'he',    iso2: 'he', iso3: 'heb', flag: '🇮🇱', english: 'Hebrew', endonym: 'עברית', family: 'Semitic (RTL)' },
  { code: 'ar',    iso2: 'ar', iso3: 'ara', flag: '🇸🇦', english: 'Arabic', endonym: 'العربية', family: 'Semitic (RTL)' },
  { code: 'yi',    iso2: 'yi', iso3: 'yid', flag: '✡️', english: 'Yiddish', endonym: 'ייִדיש', family: 'Germanic (Hebrew Script · RTL)' },
  { code: 'fa',    iso2: 'fa', iso3: 'fas', flag: '🇮🇷', english: 'Persian (Farsi)', endonym: 'فارسی', family: 'Indo-Iranian (RTL)' },
  { code: 'ur',    iso2: 'ur', iso3: 'urd', flag: '🇵🇰', english: 'Urdu', endonym: 'اردو', family: 'Indo-Aryan (RTL)' },
  { code: 'hi',    iso2: 'hi', iso3: 'hin', flag: '🇮🇳', english: 'Hindi', endonym: 'हिन्दी', family: 'Indo-Aryan' },
  { code: 'sa',    iso2: 'sa', iso3: 'san', flag: '🕉️', english: 'Sanskrit', endonym: 'संस्कृतम्', family: 'Indo-Aryan / Classical' },
  { code: 'bn',    iso2: 'bn', iso3: 'ben', flag: '🇧🇩', english: 'Bengali', endonym: 'বাংলা', family: 'Indo-Aryan' },
  { code: 'ta',    iso2: 'ta', iso3: 'tam', flag: '🇮🇳', english: 'Tamil', endonym: 'தமிழ்', family: 'Dravidian' },
  { code: 'ja',    iso2: 'ja', iso3: 'jpn', flag: '🇯🇵', english: 'Japanese', endonym: '日本語', family: 'Japonic' },
  { code: 'zh',    iso2: 'zh', iso3: 'zho', flag: '🇨🇳', english: 'Chinese (Mandarin)', endonym: '中文', family: 'Sino-Tibetan' },
  { code: 'zh-Hans',iso2:'zh', iso3: 'zho', flag: '🇨🇳', english: 'Chinese (Simplified)', endonym: '简体中文', family: 'Sino-Tibetan' },
  { code: 'zh-Hant',iso2:'zh', iso3: 'zho', flag: '🇹🇼', english: 'Chinese (Traditional)', endonym: '繁體中文', family: 'Sino-Tibetan' },
  { code: 'ko',    iso2: 'ko', iso3: 'kor', flag: '🇰🇷', english: 'Korean', endonym: '한국어', family: 'Koreanic' },
  { code: 'vi',    iso2: 'vi', iso3: 'vie', flag: '🇻🇳', english: 'Vietnamese', endonym: 'Tiếng Việt', family: 'Austroasiatic' },
  { code: 'th',    iso2: 'th', iso3: 'tha', flag: '🇹🇭', english: 'Thai', endonym: 'ไทย', family: 'Kra-Dai' },
  { code: 'id',    iso2: 'id', iso3: 'ind', flag: '🇮🇩', english: 'Indonesian', endonym: 'Bahasa Indonesia', family: 'Austronesian' },
  { code: 'ms',    iso2: 'ms', iso3: 'msa', flag: '🇲🇾', english: 'Malay', endonym: 'Bahasa Melayu', family: 'Austronesian' },
  { code: 'tl',    iso2: 'tl', iso3: 'tgl', flag: '🇵🇭', english: 'Tagalog / Filipino', endonym: 'Tagalog', family: 'Austronesian' },
  { code: 'sw',    iso2: 'sw', iso3: 'swa', flag: '🇰🇪', english: 'Swahili', endonym: 'Kiswahili', family: 'Niger-Congo' },
  { code: 'af',    iso2: 'af', iso3: 'afr', flag: '🇿🇦', english: 'Afrikaans', endonym: 'Afrikaans', family: 'Germanic' },
  { code: 'am',    iso2: 'am', iso3: 'amh', flag: '🇪🇹', english: 'Amharic', endonym: 'አማርኛ', family: 'Semitic' },
  { code: 'mi',    iso2: 'mi', iso3: 'mri', flag: '🇳🇿', english: 'Māori', endonym: 'Te Reo Māori', family: 'Polynesian' },
  { code: 'non',   iso2: '—',  iso3: 'non', flag: '⚔️', english: 'Old Norse', endonym: 'Norrœnt mál', family: 'Historical Nordic' },
  { code: 'ang',   iso2: '—',  iso3: 'ang', flag: '📜', english: 'Old English (Anglo-Saxon)', endonym: 'Ænglisc', family: 'Historical Germanic' },
];

const RECENT_KEY = 'ebs.recentLangPicker.v1';

function getRecentCodes() {
  try {
    const arr = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
    return Array.isArray(arr) ? arr.slice(0, 6) : [];
  } catch (_) {
    return [];
  }
}

function recordRecentCode(code) {
  try {
    const cur = getRecentCodes().filter((c) => c.toLowerCase() !== String(code).toLowerCase());
    cur.unshift(code);
    localStorage.setItem(RECENT_KEY, JSON.stringify(cur.slice(0, 6)));
  } catch (_) {}
}

let activePickerEl = null;
let outsideClickHandler = null;

export function isLanguagePickerOpen() {
  return Boolean(activePickerEl);
}

export function closeLanguagePickerDropdown() {
  if (outsideClickHandler) {
    document.removeEventListener('mousedown', outsideClickHandler, true);
    outsideClickHandler = null;
  }
  if (activePickerEl) {
    activePickerEl.remove();
    activePickerEl = null;
  }
}

/**
 * Open a sleek searchable Language Picker dropdown showing Flag, English Name,
 * Endonym (native name), and ISO 639-1 / BCP-47 code.
 */
export function openLanguagePickerDropdown({
  title = 'Choose Language (xml:lang)',
  initialCode = '',
  clientX = null,
  clientY = null,
  onSelect,
}) {
  closeLanguagePickerDropdown();
  // Always clear any dictionary/placename popovers or context menus so nothing blocks tagging!
  document.querySelectorAll('.studio-popover, .editor-ctx-menu').forEach((n) => n.remove());

  const el = document.createElement('div');
  el.className = 'lang-picker-pop';
  el.innerHTML = `
    <div class="lp-header">
      <span class="lp-title">🌐 ${escapeHTML(title)}</span>
      <button type="button" class="pop-close" id="lp-close" title="Close (Esc)">×</button>
    </div>
    <div class="lp-search-wrap">
      <input type="text" id="lp-search" class="lp-search" placeholder="Search language, endonym, or ISO-639 code (e.g. cs, Čeština, eo, Welsh)…" autocomplete="off" spellcheck="false"/>
    </div>
    <div class="lp-col-head">
      <span>Language &amp; Endonym</span>
      <span>ISO-639</span>
    </div>
    <div class="lp-list" id="lp-list" role="listbox"></div>
    <div class="lp-foot">↑↓ Navigate · Enter Select · Esc Close · 📖 = Built-in Studio Dict</div>
  `;

  document.body.appendChild(el);
  activePickerEl = el;

  // Position cleanly inside viewport near anchor (or centred if keyboard-triggered)
  const w = Math.min(440, window.innerWidth - 20);
  const h = 420;
  el.style.width = `${w}px`;
  let left = clientX != null ? clientX : Math.round((window.innerWidth - w) / 2);
  let top = clientY != null ? clientY + 8 : Math.round(Math.max(60, (window.innerHeight - h) / 3));
  left = Math.max(10, Math.min(window.innerWidth - w - 10, left));
  top = Math.max(10, Math.min(window.innerHeight - h - 10, top));
  el.style.left = `${left}px`;
  el.style.top = `${top}px`;

  const input = el.querySelector('#lp-search');
  const listEl = el.querySelector('#lp-list');
  el.querySelector('#lp-close')?.addEventListener('click', closeLanguagePickerDropdown);

  let visibleItems = [];
  let selectedIdx = 0;

  const choose = (item) => {
    if (!item || !item.code) return;
    recordRecentCode(item.code);
    closeLanguagePickerDropdown();
    onSelect?.(item.code, item);
  };

  const renderList = (query) => {
    const q = String(query || '').trim().toLowerCase();
    const recent = getRecentCodes();

    let matches;
    if (!q) {
      // Pin suggested initialCode + recently used at top, followed by all languages
      const pinnedCodes = [];
      if (initialCode) pinnedCodes.push(initialCode.toLowerCase());
      recent.forEach((c) => { if (!pinnedCodes.includes(c.toLowerCase())) pinnedCodes.push(c.toLowerCase()); });

      const pinned = [];
      const rest = [];
      for (const lang of STUDIO_LANGUAGES) {
        const pIdx = pinnedCodes.indexOf(lang.code.toLowerCase());
        if (pIdx !== -1) pinned.push({ ...lang, _pIdx: pIdx, _pinned: true });
        else rest.push(lang);
      }
      pinned.sort((a, b) => a._pIdx - b._pIdx);
      matches = [...pinned, ...rest];
    } else {
      matches = STUDIO_LANGUAGES.map((lang) => {
        const codeL = lang.code.toLowerCase();
        const iso2L = lang.iso2.toLowerCase();
        const iso3L = lang.iso3.toLowerCase();
        const engL = lang.english.toLowerCase();
        const endoL = lang.endonym.toLowerCase();
        const famL = (lang.family || '').toLowerCase();
        let score = 0;
        if (codeL === q || iso2L === q || iso3L === q) score = 100;
        else if (codeL.startsWith(q) || engL.startsWith(q) || endoL.startsWith(q)) score = 80;
        else if (engL.includes(q) || endoL.includes(q)) score = 50;
        else if (famL.includes(q) || iso3L.includes(q)) score = 25;
        return score > 0 ? { ...lang, _score: score } : null;
      }).filter(Boolean).sort((a, b) => b._score - a._score);

      // Offer custom BCP-47 fallback if typed string looks like a valid code and isn't an exact match
      if (/^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/i.test(q) && !matches.some((m) => m.code.toLowerCase() === q)) {
        matches.push({
          code: query.trim(),
          iso2: query.trim().split('-')[0].toLowerCase(),
          iso3: '',
          flag: '🏷',
          english: `Use custom BCP-47 tag “${query.trim()}”`,
          endonym: 'Custom xml:lang attribute',
          family: 'Custom',
        });
      }
    }

    visibleItems = matches;
    if (selectedIdx >= visibleItems.length) selectedIdx = 0;
    if (selectedIdx < 0) selectedIdx = 0;

    if (!visibleItems.length) {
      listEl.innerHTML = `<div class="lp-empty">No matching languages for “${escapeHTML(query)}”. Type an ISO 639-1 code (e.g. <code>cs</code>, <code>eo</code>, <code>fr</code>, <code>en-GB</code>).</div>`;
      return;
    }

    listEl.innerHTML = visibleItems.map((lang, idx) => {
      const showEndo = lang.endonym && lang.endonym.toLowerCase() !== lang.english.toLowerCase();
      const isoTag = (lang.iso2 && lang.iso2 !== '—' && lang.iso2 !== lang.code.toLowerCase())
        ? `${lang.code}`
        : lang.code;
      const subIso = (lang.iso2 && lang.iso2 !== '—' && lang.code.includes('-'))
        ? `ISO-639: ${lang.iso2}`
        : (lang.iso3 ? lang.iso3 : '');
      return `
        <button type="button" class="lp-row ${idx === selectedIdx ? 'lp-active' : ''}" data-idx="${idx}" role="option" aria-selected="${idx === selectedIdx}">
          <span class="lp-flag ${lang.flagClass || ''}">${escapeHTML(lang.flag)}</span>
          <span class="lp-names">
            <span class="lp-eng">
              ${escapeHTML(lang.english)}
              ${lang._pinned ? '<span class="lp-pin-tag">Recent</span>' : ''}
              ${lang.builtIn ? '<span class="lp-dict-tag" title="Built-in Ebookbuild Studio dictionary &amp; proofing">📖</span>' : ''}
            </span>
            <span class="lp-endo">${showEndo ? escapeHTML(lang.endonym) : escapeHTML(lang.family || lang.endonym)}</span>
          </span>
          <span class="lp-codes">
            <code class="lp-code-pill">${escapeHTML(isoTag)}</code>
            ${subIso ? `<span class="lp-iso-sub">${escapeHTML(subIso)}</span>` : ''}
          </span>
        </button>
      `;
    }).join('');

    listEl.querySelectorAll('.lp-row').forEach((btn) => {
      btn.addEventListener('mouseenter', () => {
        selectedIdx = Number(btn.dataset.idx);
        listEl.querySelectorAll('.lp-row').forEach((r, i) => r.classList.toggle('lp-active', i === selectedIdx));
      });
      btn.addEventListener('mousedown', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        choose(visibleItems[Number(btn.dataset.idx)]);
      });
    });
  };

  input.addEventListener('input', () => {
    selectedIdx = 0;
    renderList(input.value);
  });

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      closeLanguagePickerDropdown();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (visibleItems.length) {
        selectedIdx = (selectedIdx + 1) % visibleItems.length;
        listEl.querySelectorAll('.lp-row').forEach((r, i) => r.classList.toggle('lp-active', i === selectedIdx));
        listEl.querySelector('.lp-row.lp-active')?.scrollIntoView({ block: 'nearest' });
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (visibleItems.length) {
        selectedIdx = (selectedIdx - 1 + visibleItems.length) % visibleItems.length;
        listEl.querySelectorAll('.lp-row').forEach((r, i) => r.classList.toggle('lp-active', i === selectedIdx));
        listEl.querySelector('.lp-row.lp-active')?.scrollIntoView({ block: 'nearest' });
      }
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (visibleItems[selectedIdx]) choose(visibleItems[selectedIdx]);
    }
  });

  renderList('');
  setTimeout(() => {
    if (!activePickerEl || activePickerEl !== el) return;
    input.focus();
    outsideClickHandler = (e) => {
      if (activePickerEl && !activePickerEl.contains(e.target)) {
        closeLanguagePickerDropdown();
      }
    };
    document.addEventListener('mousedown', outsideClickHandler, true);
  }, 15);
}
