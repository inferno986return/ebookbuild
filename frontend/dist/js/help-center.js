// Comprehensive Help & Micropublisher Encyclopaedic Handbook (vertical '?' Activity Bar tab)
// 100% table-free, list-first 20-chapter encyclopaedia inspired by Bibis-Go documentation:
// Complete Guide to E-Books, JetBrains/Dial-1 Authoring, Polytonic vs Monotonic Greek 101,
// Cyrillic & CJKV, Esperanto (16 rules, word list, literature, Kongresoj, Esperantujo, Vikipedio & OLE),
// World Religions (Christianity, Judaism, Islam), Link Rot & Archival, Stock Images & Wikimedia,
// External Apps & Novel-Writing Tools (Bibis-Go by Hal Motley, WordStar, Scrivener, Snowflake Pro, Word, LaTeX/Overleaf),
// Allan Dib Marketing, Project Management (Gantt, Agile Theme→Subtask, PRINCE2 7 Principles),
// ITIL 4/v5 (7 Guiding Principles & Core Practices), Competitive Publishing Business & Niche Strategy,
// Recommended Reading & Focus Music, PDFium/OCR/Git/Portable DB, Troubleshooting & Shortcuts.

import { escapeHTML } from './editor.js';
import { openImageZoomLightbox, showDictionaryPopup, closeReaderPopovers, inspectRegexToken } from './reader-overlays.js';
import { renderExtraNicheSection } from './help-niches.js';
import { renderLanguageSection } from './help-languages.js';
import { renderNordicAndEuroLanguageSection } from './help-languages-nordic-eu.js';
import { renderBibleGuideSection } from './help-bible.js';
import { renderEPUBTagReferenceSection } from './help-tags.js';
import { renderDRMAndOwnershipSection } from './help-drm.js';
import { renderMarketingPlaybookSection } from './help-marketing.js';
import { renderInfraSection } from './help-infra.js';
import { renderBookDesignSection } from './help-bookdesign.js';

export const HELP_SECTIONS = [
  // Group 1: Getting Started & The Complete Guide to E-Books
  { id: 'overview',            group: 'Getting Started & E-Books',      num: '01', readMin: 4, icon: '🏠', title: 'Quick Start & Walkthroughs',        sub: '6-step pipeline, replaced tools & tutorials' },
  { id: 'ebook-guide',         group: 'Getting Started & E-Books',      num: '02', readMin: 7, icon: '🧬', title: 'Complete Guide to E-Books',          sub: 'Formats, OCF/OPF, Valid vs Publishable & EPUB 2/3' },
  { id: 'craft',               group: 'Getting Started & E-Books',      num: '03', readMin: 5, icon: '💧', title: 'EPUB Craft & Philosophy',            sub: 'Content is Like Water, Bjarnason source PDFs & DRM-free' },
  { id: 'standard-ebooks',     group: 'Getting Started & E-Books',      num: '03b', readMin: 9, icon: '📚', title: 'Standard Ebooks & Studio Workflow', sub: 'Mission, popular editions, Standard Blackletter (CC0), se lint & Studio onboarding' },
  // Group 2: Studio Authoring, Pre-Flight & Readers
  { id: 'authoring',           group: 'Authoring, Pre-Flight & Readers', num: '04', readMin: 6, icon: '✍', title: 'Code Editor, JetBrains IDE & CSS',   sub: 'Inline B/I tags, GDocs Table Grid, Shift+Shift, Alt+Enter & CSS' },
  { id: 'epub-tags',           group: 'Authoring, Pre-Flight & Readers', num: '05', readMin: 10, icon: '🏷', title: 'EPUB 2.0.1 & 3+ Tag Reference & Formats', sub: 'HTML vs XHTML, CSS/JS/SVG/WOFF2, every supported tag (W3C × W3Schools)' },
  { id: 'preflight',           group: 'Authoring, Pre-Flight & Readers', num: '06', readMin: 5, icon: '⚡', title: 'Early Pre-Flight & EPUBCheck',       sub: '27-rule list, Ln/Col flags, F8 jump & preflight-rules.json' },
  { id: 'readers',             group: 'Authoring, Pre-Flight & Readers', num: '07', readMin: 4, icon: '📖', title: 'Readers, E-Ink & Accessibility',     sub: 'Paperwhite mono, crisp 300% zoom, 5×8″ & NVDA audit' },
  // Group 3: Languages & Writing Systems (Split Cleanly by Region)
  { id: 'lang-atlas',          group: 'Languages: Overview & Scripts',      num: '07',  readMin: 8,  icon: '🌐', title: 'Language Profiles & Writing Atlas',  sub: 'Speakers, KDP/POD status, scripts, Esperanto Cyrillic polyglot & further reading' },
  { id: 'lang-romanisation',   group: 'Languages: Overview & Scripts',      num: '07b', readMin: 8,  icon: '🔤', title: 'Romanisation Standards (or Lack Of)', sub: 'Pinyin vs Wade–Giles, Hepburn vs Kunrei, RR vs M–R, Arabic/Hebrew/Cyrillic & rules' },
  { id: 'greek-scripts',       group: 'Languages: Overview & Scripts',      num: '07c', readMin: 8,  icon: '🏛', title: 'Cyrillic & World Scripts Atlas (Unicode)', sub: 'Bulgarian/Serbian/Russian/Mongolian Cyrillic, RTL overview & CJKV cross-script hanzi' },

  // Nordic & Arctic Languages
  { id: 'niche-norwegian',     group: 'Languages: Nordic & Arctic',         num: '08',  readMin: 10, icon: '🇳🇴', title: 'Norwegian (Bokmål & Nynorsk · nb/nn)', sub: '29-letter alphabet, Bjørnson poem, Nynorsk canon, 1889–2024 Bibles & Samlaget' },
  { id: 'lang-swedish',        group: 'Languages: Nordic & Arctic',         num: '08b', readMin: 8,  icon: '🇸🇪', title: 'Swedish 101 (Svenska · sv)',         sub: 'Å/Ä/Ö, Gustav Vasa Bible (1541), Strindberg, Lagerlöf, Karin Boye & Projekt Runeberg' },
  { id: 'lang-danish',         group: 'Languages: Nordic & Arctic',         num: '08c', readMin: 8,  icon: '🇩🇰', title: 'Danish 101 (Dansk · da)',            sub: 'Æ/Ø/Å, 1948 reform, Christian III Bible (1550), H. C. Andersen & Kierkegaard' },
  { id: 'lang-finnish',        group: 'Languages: Nordic & Arctic',         num: '08d', readMin: 8,  icon: '🇫🇮', title: 'Finnish 101 (Suomi · fi · Uralic)',  sub: '15 cases, vowel harmony, Agricola 1548 / 1642 Biblia, Kalevala & Aleksis Kivi' },
  { id: 'lang-icelandic',      group: 'Languages: Nordic & Arctic',         num: '08e', readMin: 8,  icon: '🇮🇸', title: 'Icelandic 101 (Íslenska · is)',      sub: 'Þ/þ & Ð/ð, 1584 Guðbrandsbiblía, Eddas, Icelandic Sagas & Jólabókaflóð' },
  { id: 'lang-greenlandic',    group: 'Languages: Nordic & Arctic',         num: '08f', readMin: 8,  icon: '🇬🇱', title: 'Greenlandic / Kalaallisut 101 (kl)', sub: 'Polysynthesis, ĸ vs 1973 reform, 1766 Egede NT / Biibili, Atuagagdliutit & Storch' },

  // European, Slavic, Uralic & Celtic Languages
  { id: 'lang-dutch-afrikaans', group: 'Languages: European, Slavic & Uralic', num: '09',  readMin: 7,  icon: '🇳🇱', title: 'Dutch & Afrikaans 101 (nl & af)',     sub: '~25M Dutch & ~7–17M Afrikaans, KDP ✓, Kobo Plus, IJ/’n & DBNL PD goldmine' },
  { id: 'lang-greek',          group: 'Languages: European, Slavic & Uralic', num: '09b', readMin: 12, icon: '🇬🇷', title: 'Greek 101 (el & grc · Polytonic, Koine & Coptic)', sub: '24 letters + final ς, Polytonic Marks, Minoan/Linear B, Koine/Coptic lexicons, Homer & John 1:1' },
  { id: 'niche-slavic',        group: 'Languages: European, Slavic & Uralic', num: '09c', readMin: 9,  icon: '🜲', title: 'Slavic Languages & Interslavic (isv)', sub: 'Catholic Latin vs Orthodox Cyrillic split, Polish/Czech/Slovak & Medžuslovjansky' },
  { id: 'lang-russian',        group: 'Languages: European, Slavic & Uralic', num: '09d', readMin: 9,  icon: '🇷🇺', title: 'Russian 101 (Русский · ru · Cyrillic)', sub: '33 letters, 1918 reform, 1876 Synodal Bible, Pushkin, Tolstoy, Dostoevsky & Chekhov' },
  { id: 'lang-hungarian',      group: 'Languages: European, Slavic & Uralic', num: '09e', readMin: 8,  icon: '🇭🇺', title: 'Hungarian 101 (Magyar · hu · Uralic)', sub: 'Double-acute Ő/Ű, 1590 Vizsoly Bible (Károli), Petőfi, Arany, Madách & MEK archive' },
  { id: 'niche-maltese',       group: 'Languages: European, Slavic & Uralic', num: '09f', readMin: 10, icon: '🇲🇹', title: 'Maltese (Semitic EU Language · mt)',  sub: '30-letter alphabet, triliteral roots, Il-Kantilena, Malta flags, Bibles & Merlin' },
  { id: 'niche-brythonic',     group: 'Languages: European, Slavic & Uralic', num: '09g', readMin: 10, icon: '🐉', title: 'Brythonic (Welsh, Cornish & Breton)', sub: 'Cymraeg, Kernewek & Brezhoneg: PD/copyright, Bibles, Eisteddfod & Diwan' },
  { id: 'niche-gaelic',        group: 'Languages: European, Slavic & Uralic', num: '09h', readMin: 10, icon: '☘',  title: 'Goidelic / Gaelic (Irish, Scots & Manx)', sub: 'Gaeilge, Gàidhlig & Gaelg: PD/copyright, Bibles, Gaeltacht, Acair & Culture Vannin' },

  // East Asian & Pacific Languages
  { id: 'lang-chinese',        group: 'Languages: East Asian & Pacific',    num: '10',  readMin: 10, icon: '🇨🇳', title: 'Chinese 101 (zh · Simplified, Trad & Mahjong)', sub: '~1.3B speakers, 60 core Hanzi (Simp/Trad), Mahjong Hanzi, Pinyin/Zhuyin & Li Bai' },
  { id: 'lang-japanese',       group: 'Languages: East Asian & Pacific',    num: '10b', readMin: 8,  icon: '🇯🇵', title: 'Japanese 101 (Kanji, Kana & EPUB)',  sub: '~124M speakers, KDP ✓, Kanji/Hiragana/Katakana, Hepburn, vertical-rl & ruby' },
  { id: 'lang-korean',         group: 'Languages: East Asian & Pacific',    num: '10c', readMin: 7,  icon: '🇰🇷', title: 'Korean 101 (Hangeul, Hanja & Jikji)', sub: '~81M speakers, KDP caveat, featural Hangeul blocks, Hanja & Korean storefronts' },
  { id: 'lang-maori',          group: 'Languages: East Asian & Pacific',    num: '10d', readMin: 7,  icon: '🇳🇿', title: 'Te Reo Māori 101 (mi · Aotearoa)',    sub: 'Macrons (tohutō), 1837/1868 Te Paipera Tapu, compounding & Ralph Williams NZ books' },

  // Middle Eastern, Turkic & Constructed Languages
  { id: 'lang-arabic',         group: 'Languages: Middle Eastern, Turkic & Auxiliary', num: '11',  readMin: 10, icon: '🕌', title: 'Arabic & Persian 101 (ar & fa · RTL)', sub: '4 positional forms, triliteral roots, Kashida, ﷺ glyphs, Swissra & dialects' },
  { id: 'lang-hebrew',         group: 'Languages: Middle Eastern, Turkic & Auxiliary', num: '11b', readMin: 9,  icon: '✡️', title: 'Hebrew & Yiddish 101 (he & yi · RTL)', sub: '22 letters + 5 sofit, Niqqud, YIVO Yiddish, EPUB 2.0.1 vs. EPUB 3 RTL & Yiddish Book Center' },
  { id: 'lang-turkish',        group: 'Languages: Middle Eastern, Turkic & Auxiliary', num: '11c', readMin: 8,  icon: '🇹🇷', title: 'Turkish 101 (tr · Türkçe & Agglutination)', sub: '~88M speakers, 1928 reform, İ/ı trap, vowel harmony, agglutination & Yunus Emre' },
  { id: 'esperanto',           group: 'Languages: Middle Eastern, Turkic & Auxiliary', num: '11d', readMin: 16, icon: '★',  title: 'Esperanto (La Espero & Preservation · eo)', sub: 'Zamenhof 1908, agglutination, La Espero, Duolingo/lernu, house clearances & publishers' },

  { id: 'archival',            group: 'Editorial Craft & Companion Apps', num: '12', readMin: 5, icon: '🗄', title: 'Link Rot & Web Archival',            sub: 'archive.org, archive.today mirrors, Perma.cc & PRE-LINK-004' },
  { id: 'images',              group: 'Editorial Craft & Companion Apps', num: '13', readMin: 6, icon: '🖼', title: 'Stock Images & Wikimedia Commons',   sub: 'CC0/PD/CC BY TASL credits, Museums, RGB & Quick Edit' },
  { id: 'external-apps',       group: 'Editorial Craft & Companion Apps', num: '14', readMin: 7, icon: '🧩', title: 'External Apps, Bibis-Go & LaTeX',    sub: 'Bibis-Go (Hal Motley), WordStar, Scrivener, Snowflake, Word, Overleaf & Affinity' },
  { id: 'arts-and-crafts',     group: 'Editorial Craft & Companion Apps', num: '15', readMin: 10, icon: '✒', title: 'Arts & Crafts, Fine Press & Typography', sub: 'Kelmscott, Doves, Ashendene, Golden Cockerel, Morris, Gill, Morison & bespoke type' },
  { id: 'book-design-101',     group: 'Editorial Craft & Companion Apps', num: '16', readMin: 10, icon: '📐', title: 'Book Design 101, Bleed, Typography & Reading Refs', sub: 'Recto/verso, trim/bleed, serif/sans/mono, Univ. of Reading SC9, The Mentor & 2015 stack' },
  // Group 4: Religion & Scripture Publishing
  { id: 'niche-christianity',      group: 'Religion & Scripture Publishing', num: '17', readMin: 10, icon: '✝',  title: 'Niche: Christianity',                     sub: 'Top 8 Bibles, WEB Scripture Cake, KJV Crown Copyright, Oslo Museum & CFP/SLG' },
  { id: 'bible-guide',             group: 'Religion & Scripture Publishing', num: '18', readMin: 14, icon: '📜', title: 'Bible Origins, Tanakh vs. OT & 66-Book Synopsis', sub: 'Manuscripts, Tanakh vs OT order, why WEB, translation origins & every book' },
  { id: 'niche-judaism',           group: 'Religion & Scripture Publishing', num: '19', readMin: 9,  icon: '✡',  title: 'Niche: Judaism',                          sub: 'Tanakh/Talmud, LXX vs Masoretic, tannîn diffs, Hebrew/Yiddish & publishers' },
  { id: 'niche-islam',             group: 'Religion & Scripture Publishing', num: '20', readMin: 9,  icon: '☪',  title: 'Niche: Islam',                            sub: 'Uthmanic order, Naskh abrogation, Sahih vs Clear, Hadith, Arabic & publishers' },
  // Group 6: Publishing Niches & Imprint Specialisms
  { id: 'publishing-niches',       group: 'Publishing Niches & Specialisms', num: '27', readMin: 4,  icon: '🎯', title: 'Publishing Niches Hub & Directory',      sub: 'Overview of all 16 dedicated imprint niches & craft moats' },
  { id: 'niche-classics',          group: 'Publishing Niches & Specialisms', num: '28', readMin: 6,  icon: '📜', title: 'Niche: Literary Classics & Archival',     sub: 'Motley Press core, bilingual restorations, PD rules & NYRB/Fitzcarraldo' },
  { id: 'niche-academic',          group: 'Publishing Niches & Specialisms', num: '29', readMin: 6,  icon: '🎓', title: 'Niche: Academic & University Press',      sub: 'Oxford eBooks core, scholarly apparatus, libraries & OUP/CUP/Brill' },
  { id: 'niche-fiction',           group: 'Publishing Niches & Specialisms', num: '30', readMin: 6,  icon: '🗡', title: 'Niche: Genre Fiction & Designer Trade',   sub: 'BB eBooks core, series read-through, DRM-free & Tor/Baen/Gollancz' },
  { id: 'niche-technical',         group: 'Publishing Niches & Specialisms', num: '31', readMin: 5,  icon: '💻', title: 'Niche: Technical & Reference Manuals',    sub: 'DRM-free EPUB+PDF bundles, beta books & O’Reilly/No Starch/PragProg' },
  { id: 'niche-heritage',          group: 'Publishing Niches & Specialisms', num: '32', readMin: 5,  icon: '⚓', title: 'Niche: Regional Heritage & Military',     sub: 'Museums, non-returnable special sales & Osprey/Pen & Sword/Shire' },
  { id: 'niche-illustrated',       group: 'Publishing Niches & Specialisms', num: '32b', readMin: 5, icon: '🍳', title: 'Niche: Cookbooks & Field Guides',         sub: 'Reflowable kitchen/field EPUB 3, sRGB craft & Phaidon/DK/Cicerone' },
  { id: 'niche-language-learning', group: 'Publishing Niches & Specialisms', num: '32c', readMin: 5, icon: '🗣', title: 'Niche: Language-Learning & Graded',       sub: 'Popup glosses, CEFR series flywheel & Assimil/Teach Yourself/StoryLearning' },
  // Group 5: Business Strategy, Project Management & ITIL
  { id: 'onix-guide',          group: 'Business, PM, ITIL & Strategy',  num: '33', readMin: 12, icon: '📦', title: 'Nielsen 101 & ONIX for Books 3.0 / 3.1 Guide', sub: 'Nielsen BookData/BookScan, ISBN blocks, EDItEUR Code Lists (not the Pokémon!)' },
  { id: 'dib-marketing',       group: 'Business, PM, ITIL & Strategy',  num: '34', readMin: 14, icon: '📈', title: 'Indie Marketing, Pipeline & Sales Playbook', sub: 'Bibis-Go edition: Pipeline/CAC/Backend, 1-Page Plan, Lean, StoryBrand, SPIN & KDP' },
  { id: 'project-mgmt',        group: 'Business, PM, ITIL & Strategy',  num: '35', readMin: 10, icon: '📊', title: 'Project Management: Gantt, Agile & PRINCE2', sub: 'Gantt & Critical Path, Theme→Subtask, 7 PRINCE2 Principles, Lean & Shape Up' },
  { id: 'itil-service-mgmt',   group: 'Business, PM, ITIL & Strategy',  num: '36', readMin: 8,  icon: '⚙', title: 'ITIL 4 / v5: 7 Principles & Core Practices', sub: 'Service Value System, 7 Guiding Principles, Incident/Problem/Change & CSI' },
  { id: 'publishing-business', group: 'Business, PM, ITIL & Strategy',  num: '37', readMin: 14, icon: '🏛', title: 'Publishing Business: Dunbar, BookBub & M365', sub: 'Dunbar (~150), lean SMEs, BookBub marketing & M365 vs Google Workspace' },
  { id: 'grc-gdpr-ip',         group: 'Business, PM, ITIL & Strategy',  num: '38', readMin: 13, icon: '⚖', title: 'GRC 101, GDPR / EU / US Laws & IP',  sub: 'Governance/Risk/Compliance, UK/EU GDPR, Fair Use/Dealing, #WTFU & Copyright' },
  { id: 'drm-ownership',       group: 'Business, PM, ITIL & Strategy',  num: '39', readMin: 12, icon: '🔓', title: 'DRM 101, Shutdowns & Shadow Libraries', sub: 'RMS/FSF/Bjarnason, MS Edge/Kindle 1984, DRM hackability, costs & TorrentFreak' },
  { id: 'rights-royalties',    group: 'Business, PM, ITIL & Strategy',  num: '40', readMin: 11, icon: '📜', title: 'Rights Holders, Estates, Agents & Costs', sub: 'Tracing copyright/estates, literary agents, royalties, orphan works & cost guestimates' },
  // Group 6: Editorial Craft, Manual of Style & Reference
  { id: 'manual-of-style',     group: 'Reading, Source Books & Reference', num: '41', readMin: 12, icon: '✒', title: 'Manual of Style (Chicago-Inspired Guide)', sub: 'Citational vs Harvard referencing, abbreviations/initialisms/acronyms, dashes & Spanish' },
  { id: 'music-reading',       group: 'Reading, Source Books & Reference', num: '42', readMin: 6, icon: '📚', title: 'Reading Shelf, Source Books & Music', sub: 'Open tracked source PDFs in Studio, Dib, Tim Owen, 1-Hour Bible & SomaFM' },
  { id: 'production-ops',      group: 'Reading, Source Books & Reference', num: '43', readMin: 6, icon: '📄', title: 'PDFium, OCR, Library, Git & SQLite', sub: 'Pro PDF/Bates/E-Sign, CBZ/XPS, Git 101 & VACUUM Portable Mode' },
  { id: 'markdown-vcs-101',    group: 'Infrastructure, VCS, Backups & Cloud', num: '44', readMin: 9, icon: '🦴', title: 'Markdown 101, Git 101 & Fossil 101', sub: 'CommonMark/GFM, Git vs single-file SQLite Fossil & Studio Shell (Ctrl+`)' },
  { id: 'storage-backups-101', group: 'Infrastructure, VCS, Backups & Cloud', num: '45', readMin: 10, icon: '💾', title: 'SMB/CIFS, NFS, Servers & Backups 101', sub: 'NAS RAID 1 vs Backups, Win/Linux servers, RTO/RPO, 3-2-1-1-0 & multi-cloud' },
  { id: 'cloud-smb-it-101',    group: 'Infrastructure, VCS, Backups & Cloud', num: '46', readMin: 10, icon: '☁', title: 'Cloud 101, Small Business IT & M365 vs Google', sub: 'Shared Responsibility, ITILv5, M365 (2026 outages)/Publisher EOL, Workspace & Themes' },
  { id: 'troubleshooting',     group: 'Reading, Source Books & Reference', num: '47', readMin: 5, icon: '🛠', title: 'Troubleshooting, FAQ & Glossary',    sub: 'Symptom → Fix playbook & 24-term publishing glossary' },
  { id: 'shortcuts',           group: 'Reading, Source Books & Reference', num: '48', readMin: 4, icon: '⌨', title: 'Shortcuts & Regex Dialect Guide',    sub: 'All hotkeys, Go RE2 vs Perl/Python/JS/Notepad++/GDocs & RegExr' },
];

function codeBlock(label, lang, code) {
  return `
    <div class="help-code-wrap">
      <div class="help-code-head">
        <span>${escapeHTML(label)}</span>
        <div style="display:flex;align-items:center;gap:6px">
          <span class="mini-card-sub">${escapeHTML(lang)}</span>
          <button type="button" class="small-btn help-copy-btn" data-copy-code="${escapeHTML(code)}">Copy</button>
        </div>
      </div>
      <pre class="help-code"><code>${escapeHTML(code)}</code></pre>
    </div>
  `;
}

// Safely render doc titles & badges without double-escaping existing HTML entities like &amp; or &lt;
function safeDocBadge(str) {
  return String(str || '').replace(/&(?!amp;|lt;|gt;|quot;|#x?[0-9a-fA-F]+;)/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function callout(kind, title, bodyHTML) {
  const meta = {
    tip:  { icon: '💡', label: 'TIP' },
    warn: { icon: '⚠',  label: 'WARNING' },
    note: { icon: '📘', label: 'PUBLISHER NOTE' },
    best: { icon: '★',  label: 'BEST PRACTICE' },
  }[kind] || { icon: 'ℹ', label: 'NOTE' };
  return `
    <div class="help-callout kind-${kind}">
      <div class="help-callout-title">${meta.icon} <span>${meta.label}</span> — ${title}</div>
      <div class="help-callout-body">${bodyHTML}</div>
    </div>
  `;
}

function kvList(items, twoCol = false) {
  return `
    <div class="${twoCol ? 'help-two-col-list' : 'help-kv-list'}">
      ${items.map(({ title, badge, badgeClass, meta, body }) => `
        <div class="help-kv-item">
          <div class="help-kv-head">
            <strong>${title}</strong>
            ${badge ? `<span class="lib-val-pill ${badgeClass || 'muted'}">${safeDocBadge(badge)}</span>` : ''}
            ${meta ? `<span class="help-kv-meta">${meta}</span>` : ''}
          </div>
          ${body ? `<div class="help-kv-body">${body}</div>` : ''}
        </div>
      `).join('')}
    </div>
  `;
}

function quoteBlock(quoteHTML, attributionHTML, extraActionsHTML = '') {
  return `
    <blockquote class="help-quote">
      <p class="help-quote-text">${quoteHTML}</p>
      <footer class="help-quote-attr">
        <span>— ${attributionHTML}</span>
        ${extraActionsHTML ? `<span>${extraActionsHTML}</span>` : ''}
      </footer>
    </blockquote>
  `;
}

function docFigure(src, alt, captionHTML, creditHTML, darkNative = false, maxHeight = '') {
  const imgStyle = maxHeight ? ` style="max-height:${escapeHTML(maxHeight)};width:auto"` : '';
  return `
    <figure class="help-figure">
      <div class="help-figure-img-wrap${darkNative ? ' dark-native' : ''}">
        <img src="${escapeHTML(src)}" alt="${escapeHTML(alt)}" title="Click to open &amp; zoom (Kindle-style)" class="help-zoomable-img" loading="lazy"${imgStyle} />
        <button type="button" class="help-fig-zoom-btn" title="Open full-screen zoomable view">🔍 Zoom</button>
      </div>
      <figcaption class="help-figcaption">
        <strong>Figure:</strong> ${captionHTML}
        <span class="help-fig-credit"><strong>Source &amp; Licence:</strong> ${creditHTML}</span>
      </figcaption>
    </figure>
  `;
}

const SAMPLE_METADATA_JSON = `{
  "containerFolder": "OEBPS",
  "cssFolder": "styles",
  "imagesFolder": "images",
  "fontsFolder": "fonts",
  "epubCover": "cover.jpg",
  "fileName": "my-book.epub",
  "epubVersion": "3.3",
  "enableNcx": true,
  "enableGuide": true,
  "title": "Crafting Beautiful Books",
  "creator": "Jane Author",
  "publisher": "Motley Press",
  "language": "en-GB",
  "ISBN": "978-0-306-40615-7",
  "deweyDecimal": "070.5",
  "subject": "Publishing; Typography; E-Books",
  "description": "A handcrafted EPUB 3.3 edition built with Ebookbuild Studio.",
  "print": { "formFactor": "paperback", "trimWidthIn": 5.0, "trimHeightIn": 8.0 },
  "enableChecksums": true,
  "md5": true,
  "sha256": true,
  "pages": [
    { "pageName": "Title Page", "fileName": "title.xhtml", "type": "titlepage" },
    { "pageName": "Chapter 1",  "fileName": "chapter1.xhtml", "type": "bodymatter" }
  ]
}`;

const SAMPLE_MOTLEY_XHTML = `<?xml version="1.0" encoding="utf-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml"
      xmlns:epub="http://www.idpf.org/2007/ops"
      xml:lang="en-GB" lang="en-GB">
<head>
	<meta charset="utf-8" />
	<title>Chapter 1 — Content Is Like Water</title>
	<link rel="stylesheet" type="text/css" href="styles/book.css" />
</head>
<body epub:type="bodymatter">
	<section epub:type="chapter" role="doc-chapter" aria-labelledby="ch1-title">
		<h1 id="ch1-title">Chapter 1 — Content Is Like Water</h1>
		<p class="first">Opening paragraphs after a heading omit first-line indent.</p>
		<p>Subsequent narrative paragraphs sit at two tabs in Motley Press style, using true UTF-8 curly quotes (“like this”) and em dashes (—) instead of HTML4 named entities.</p>
	</section>
</body>
</html>`;

const SAMPLE_EPUB2_XHTML = `<?xml version="1.0" encoding="utf-8"?>
<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.1//EN"
  "http://www.w3.org/TR/xhtml11/DTD/xhtml11.dtd">
<html xmlns="http://www.w3.org/1999/xhtml" xml:lang="en-GB">
<head>
	<title>Chapter 1 — Legacy-Compatible Edition</title>
	<link rel="stylesheet" type="text/css" href="styles/book.css" />
</head>
<body>
	<div class="chapter" id="ch1">
		<h1>Chapter 1 — Legacy-Compatible Edition</h1>
		<p class="first">Clean XHTML 1.1 renders reliably across older ADE, RMSDK, Sony, Kobo, and Kindle devices as well as modern EPUB 3 readers.</p>
		<p>Keep body CSS grounded in rock-solid CSS 2.1 rules so every generation of e-reader displays handsome typography.</p>
	</div>
</body>
</html>`;

const SAMPLE_HOUSE_CSS = `/* Motley Press / Oxford-Grade Reflowable House Stylesheet (EPUB 2.0.1 & 3.3 Safe) */
body {
  font-family: "Literata", Georgia, serif;
  line-height: 1.55;
  margin: 0 5%;
  text-align: left;
  widows: 2;
  orphans: 2;
}
h1, h2, h3 {
  font-weight: 600;
  line-height: 1.25;
  page-break-after: avoid;
  break-after: avoid;
}
h1 { font-size: 1.65em; margin: 1.8em 0 1em; text-align: center; }
p  { margin: 0; text-indent: 1.5em; }
p.first, h1 + p, h2 + p, hr + p { text-indent: 0; }
blockquote { margin: 1em 1.5em; font-style: italic; }
figure { margin: 1.2em 0; text-align: center; page-break-inside: avoid; }
img { max-width: 100%; height: auto; }
figcaption { font-size: 0.88em; margin-top: 0.4em; opacity: 0.82; }
hr.scene { border: 0; text-align: center; margin: 1.4em 0; }
hr.scene::before { content: "* * *"; letter-spacing: 0.4em; }`;

const SAMPLE_PREFLIGHT_JSON = `{
  "disabledRules": [
    "PRE-INFO-003"
  ],
  "severityOverrides": {
    "PRE-A11Y-001": "error",
    "PRE-XHTML-004": "error",
    "PRE-LINK-004": "warning"
  }
}`;

const SAMPLE_ARCHIVAL_CITATION = `<p class="citation" id="ref-1">
  1. BBC News, “Microsoft closes its e-book store and deletes users’ libraries” (2019):
  <a href="https://www.bbc.co.uk/news/technology-47810367">live article</a>
  [<a href="https://archive.fo/RqF33">archive.today snapshot</a> ·
   <a href="https://web.archive.org/web/20190404/https://www.bbc.co.uk/news/technology-47810367">Wayback Machine</a>].
</p>`;

const SAMPLE_TASL_CREDIT = `<p class="credit">
  <strong>Figure 3:</strong> “Gutenberg Press Woodcut” by Jost Amman (1568), via
  <a href="https://commons.wikimedia.org/wiki/File:Buchdrucker-1568.png">Wikimedia Commons</a>
  (<a href="https://web.archive.org/web/20240101/https://commons.wikimedia.org/wiki/File:Buchdrucker-1568.png">archived</a>),
  Public Domain (PD-Old-100).
</p>
<p class="credit">
  <strong>Figure 4:</strong> “Reading Room Interior” by Jane Photographer, via
  <a href="https://commons.wikimedia.org/wiki/File:Example.jpg">Wikimedia Commons</a>
  (<a href="https://archive.ph/Example">archived</a>), licensed under
  <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a> (cropped for 5×8″ trim).
</p>`;

const SAMPLE_POLYTONIC_XHTML = `<!-- Polytonic Koine Greek (NFC precomposed U+1F00-U+1FFF) + Hebrew & Arabic RTL -->
<p>John 1:1 in Polytonic Koine Greek:
  <span xml:lang="grc" lang="grc">Ἐν ἀρχῇ ἦν ὁ λόγος, καὶ ὁ λόγος ἦν πρὸς τὸν θεόν</span>.
</p>
<p>Genesis 1:1 in Hebrew:
  <span xml:lang="he" lang="he" dir="rtl">בְּרֵאשִׁית בָּרָא אֱלֹהִים</span>.
</p>
<p>Surah Al-Fatihah 1:1 in Arabic:
  <span xml:lang="ar" lang="ar" dir="rtl">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</span>.
</p>`;

function renderSectionBody(secId) {
  switch (secId) {
    case 'overview':
      return `
        <div class="help-hero">
          <div class="mini-card-head">
            <h2 style="margin:0">01 · Welcome to Ebookbuild Studio</h2>
            <span class="lib-val-pill clean">100% Offline · Pure Go + SQLite · Zero Telemetry</span>
          </div>
          <p class="help-p">Ebookbuild Studio is an all-in-one desktop IDE, EPUB/PDF/CBZ/XPS reader, library, OCR workbench, Esperanto &amp; multilingual dictionary, and micropublisher CRM crafted for traditional and independent houses alike (such as <strong>Motley Press</strong>, <strong>Oxford eBooks</strong>, and literary/academic publishers). Everything lives in one fast native binary and one portable SQLite database (<code>studio.db</code>), supporting both modern <strong>EPUB 3.3</strong> and battle-tested <strong>EPUB 2.0.1</strong> seamlessly.</p>
          ${callout('note', 'Documentation Ethos — Written in the Style of Tiferet (תִּפְאֶרֶת)', 'Ebookbuild Studio’s handbook intentionally aims to provide a <strong>complete, balanced perspective in the style of <em>Tiferet</em></strong> — uniting technical rigour with human craft, commercial reality with reader freedom, typography with history, and legal pragmatism with intellectual honesty. Rather than offering sterile software manuals in a vacuum, these <strong>51 chapters</strong> give independent bookmakers the whole picture: code, book design, languages, VCS/infrastructure, law, economics, archival permanence, and critical thinking under one roof.<br/><br/><strong>Living Companion Book:</strong> All documentation is <strong>bundled 100% offline inside Ebookbuild Studio</strong> and is designed to be compiled and distributed as a companion sample EPUB titled <strong><em>Crafting Beautiful Books with Ebookbuild Studio</em></strong> — an inspectable e-book serving as a working reference for making e-books!')}
          <div class="help-quick-grid">
            <button type="button" class="btn" data-help-act="library">📚 Open Library</button>
            <button type="button" class="btn" data-help-act="rulelist">⚙ Pre-Flight Rulelist</button>
            <button type="button" class="btn" data-help-act="dict">★ Esperanto Vortaro</button>
            <button type="button" class="btn" data-help-act="charmap">Ω Character Map</button>
            <button type="button" class="btn" data-help-act="onix">📦 ONIX 3.0 Studio</button>
            <button type="button" class="btn" data-help-act="scan">📷 Scan &amp; OCR</button>
            <button type="button" class="btn" data-help-act="cssref">🎨 CSS Reference</button>
            <button type="button" class="btn" data-help-act="pdftools">📄 PDF Toolkit</button>
          </div>
        </div>

        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">What Ebookbuild Studio Aims to Be — &amp; The Software It Replaces</h3>
            <span class="lib-val-pill clean">One Cohesive Offline Workbench</span>
          </div>
          <p class="help-p">Independent micropublishers and archival editors routinely have to juggle <strong>a dozen separate, bloated, or subscription-locked programs</strong> just to produce one clean book. Ebookbuild Studio aims to be the single fast, zero-telemetry, 100% offline workbench that consolidates or replaces the entire daily publishing toolchain:</p>
          ${kvList([
            { title: 'Code &amp; Manuscript Editors', badge: 'Replaces VS Code · Notepad++ · Sigil · Calibre Editor', badgeClass: 'clean', body: 'Zero-drift XHTML/HTML/CSS/Markdown syntax highlighting, Find &amp; Replace 2.0, side-by-side LCS Diff Comparison, Google Docs-style review comment bubbles (<code>Ctrl+Alt+M</code>), 5-colour 15-language proofing, inline <code>xml:lang</code> wrapping, and Drop Cap + Small Caps automation.' },
            { title: 'Web Browsers (for Local Preview &amp; Inspection)', badge: 'Replaces Brave · Edge · Chrome · Firefox Tab Juggling', body: 'Built-in live XHTML/HTML Previewer, dedicated <strong>▶ Test Book</strong> simulator with click-to-inspect CSS/XHTML debugger, local Font Previewer, and integrated OpenStreetMap Map Viewer — no more opening 14 browser tabs just to verify a chapter or stylesheet!' },
            { title: 'PDF &amp; E-Reader Suites', badge: 'Replaces Adobe Acrobat DC · Digital Editions · Foxit · Kindle Previewer', badgeClass: 'clean', body: 'In-process Apache-2.0 <strong>PDFium</strong> reader + Pro PDF Studio (split, merge, rotate, Bates numbering, watermarks, visual e-signatures, redaction, AES-256 encryption) alongside native Reflowable EPUB 2/3, Kindle Paperwhite E-Ink simulation, CBZ Manga, and XPS readers.' },
            { title: 'Scanning, OCR, Image Viewers, Typography &amp; Quick Asset Prep', badge: 'Replaces Windows Scan · NAPS2 · ABBYY FineReader · FreeOCR · Windows Photos · Previewer · Font Book · Everyday CC / Affinity / Corel / Artcraft Prep', body: 'Built-in WIA/flatbed &amp; webcam book scanning, pure-Go pre-OCR enhancement + WinRT/Tesseract OCR with deterministic proofing, arrow-key Image Previewer (transparency-aware checkerboard, crop/resize, EXIF, SVG OCR), and Hyperglot/OpenType Font Previewer (Warde &amp; Gill specimens) — while cleanly handing off bespoke vector cover art to <strong>Affinity</strong>, <strong>CorelDRAW</strong>, or <strong>Artcraft</strong>.' },
            { title: 'CLI Validators, Git Clients, File Managers &amp; Legacy Scripts', badge: 'Replaces Java epubcheck · GitHub Desktop · File Explorer (mostly) · Original Python/V Scripts · Excel ONIX', badgeClass: 'clean', body: 'Native Go EPUB 2.0.1 &amp; 3.3 compiler + <code>.epub</code> project importer, built-in <strong>Git Studio</strong> (stage, diff, commit, branch, history), numerical-sorted Project Explorer with inline file/folder management &amp; asset previewers, 27-rule Pre-Flight + EPUBCheck 5.4 port, MD5/SHA-256/SHA-512 checksums (keeping MD5 for shadow-library lookup), ONIX 3.0 Studio, dynamic <code>bibliography.md</code> sourcing, and integrated Micropublisher CRM.' },
          ])}
        </div>

        <div class="mini-card help-card">
          <h3>End-to-End 6-Step Book Production Pipeline</h3>
          <ol class="help-list">
            <li><strong>Acquire or Import (100% Pure Go)</strong> — Start from a new book template (<code>File → New Book Project…</code>), import <strong>Microsoft Word (<code>.docx</code>)</strong>, <strong>Apple Pages (<code>.pages</code>)</strong>, <strong>LibreOffice Writer (<code>.odt</code>)</strong>, <strong>RTF (<code>.rtf</code>)</strong>, <strong>LaTeX / TeX (<code>.tex</code>/<code>.latex</code>)</strong>, <strong>bibisco (<code>.bibisco2</code>)</strong>, <strong>Bibis-Go (<code>.bibis</code>/<code>.json</code>/<code>.db</code>)</strong>, <strong>PDF (<code>.pdf</code>)</strong>, or <strong>Markdown</strong> with zero external tools required — or digitise a physical print book via <strong>Scan &amp; OCR</strong>.</li>
            <li><strong>Author &amp; Style with Live Proofing</strong> — Write in Markdown or clean XHTML with automatic side-by-side preview (5×8″ print page, 6″ Kindle Paperwhite monochrome e-ink, phone, iPad), Motley Press auto-indent, CSS IntelliSense, and Smart Quotes cleanup.</li>
            <li><strong>Catch Errors Early (Before EPUBCheck)</strong> — Resolve red/amber/blue diagnostics live via the top Pre-Flight strip, clickable gutter dots, and <code>F8</code> (jumps to exact <strong>Line &amp; Column</strong>), including unarchived external citations (link rot).</li>
            <li><strong>Compile &amp; Fingerprint</strong> — Press <code>Ctrl+Shift+B</code> to build standards-compliant EPUB 2.0.1 or EPUB 3.3 packages with Nav/NCX, OPF Dewey Decimal (DDC), ARC checksums (MD5 / SHA-256 / SHA-512), and W3C EPUBCheck / Go validation.</li>
            <li><strong>Proof Like a Reader</strong> — Inspect the compiled book in Studio’s <strong>EPUB Reader</strong> (crisp 200%–300% zoom, Paperwhite E-Ink, OpenType toggles, TTS, ♿ NVDA Accessibility Audit, SQLite highlights &amp; revision notes).</li>
            <li><strong>Catalogue, Market &amp; Back Up</strong> — Export trade-ready <strong>ONIX 3.0 XML</strong>, run your 1-Page Marketing Plan &amp; ITILv5 CRM, and take clean <code>VACUUM INTO</code> SQLite backups.</li>
          </ol>
        </div>

        <div class="mini-card help-card">
          <h3>Three Guided Walkthroughs</h3>
          <div class="help-grid-3">
            <div class="help-step-box">
              <strong>Walkthrough A · Raw Manuscript → EPUB 3.3</strong>
              <ol class="help-list">
                <li>Click <code>File → New Book Project…</code> and enter Title, Author, Language (<code>en-GB</code>), and 5×8″ print spec.</li>
                <li>Open <code>File → Import Manuscript…</code> (or draft in <code>.md</code> with live Markdown preview, then <code>Book → Convert Markdown → EPUB 3 XHTML</code>).</li>
                <li>Run <strong>Style Guide Fix</strong> for curly quotes/dashes, clear Pre-Flight red dots (<code>F8</code>), then hit <code>Ctrl+Shift+B</code>.</li>
              </ol>
            </div>
            <div class="help-step-box">
              <strong>Walkthrough B · Physical Book → Digital Edition</strong>
              <ol class="help-list">
                <li>Open the <strong>Scan &amp; OCR</strong> vertical tab.</li>
                <li>Acquire pages at <code>300 DPI</code> JPG/TIFF via Phone Link / USB Webcam or WIA/NAPS2 scanner.</li>
                <li>Run offline OCR (zero-install Windows WinRT OCR or Tesseract), proof side-by-side with Smart Quotes, and click <strong>Save → EPUB 3 XHTML Chapter</strong>.</li>
              </ol>
            </div>
            <div class="help-step-box">
              <strong>Walkthrough C · Pro PDF Packet (Legal / Print)</strong>
              <ol class="help-list">
                <li>Open any PDF in the native <strong>PDFium Studio</strong> tab (zero PDF.js).</li>
                <li>Open the <strong>Pro PDF</strong> drawer: split subsets, reorder/rotate pages, stamp sequential <strong>Bates numbers</strong> (<code>MP-0001</code>), place a transparent PNG <strong>E-Signature</strong>, or redact boxes.</li>
                <li>Run <strong>Print Preflight</strong> and optional <strong>AES-256 Encrypt</strong> before distribution.</li>
              </ol>
            </div>
          </div>
        </div>

        <div class="mini-card help-card">
          <h3>What Ebookbuild Studio Replaces</h3>
          ${kvList([
            { title: 'VS Code / Notepad++ / Sublime / UltraEdit', body: 'Replaced by Studio’s dedicated <code>code-editor.js</code> engine: undo-safe multi-line Tab/Shift+Tab, Ctrl+Shift+K/J, bookmarks, Command Palette, Go RE2 Regex Lab, CSS IntelliSense &amp; 20+ syntax highlighters.' },
            { title: 'Adobe Digital Editions / Web Browsers', body: 'Replaced by Studio’s built-in EPUB Reader + Live XHTML/Markdown Previewer with device emulation (6″ E-Ink Paperwhite, 5×8″, iPad), OpenType toggles &amp; NVDA Accessibility Audit.' },
            { title: 'Adobe Acrobat DC / iLovePDF / Paperbat / PDFsam', body: 'Replaced by the native in-process <strong>PDFium</strong> Reader (zero PDF.js) + pure-Go <code>pdfcpu</code> Pro PDF Suite (Split/Subsets, Organizer, Bates Numbering, Visual E-Sign, Redact, AES-256).' },
            { title: 'ABBYY FineReader / NAPS2 / FreeOCR', body: 'Replaced by Scan &amp; OCR: Phone Link / USB Webcam capture, WIA/TWAIN/NAPS2/SANE 300 DPI acquisition, zero-install Windows Built-in OCR + Tesseract OCR → EPUB 3 XHTML.' },
            { title: 'ONIXEDIT / Excel ISBN Trackers', body: 'Replaced by Studio’s ONIX for Books 2.1/3.0 Importer, Multi-Edition Editor, GS1 ISBN-13 validator, Dewey Decimal (DDC) field, and SQLite Micropublisher CRM.' },
            { title: 'GitHub Desktop / Microsoft OneNote', body: 'Replaced by the built-in Git &amp; Diff SCM tab + OneNote-style SQLite Studio Notes preserved across file moves/renames via path + filename + SHA-256/MD5 checksums.' },
          ])}
        </div>
      `;

    case 'ebook-guide':
      return `
        <div class="mini-card help-card">
          <h3>02 · The Complete Guide to E-Books — Formats, History &amp; Architecture</h3>
          ${callout('best', 'In One Sentence: “An EPUB Is a Website in a ZIP Folder”', 'Stripped of jargon, an <strong>EPUB</strong> is literally <strong>a self-contained website (XHTML chapters, CSS stylesheets, images, and embedded fonts) packaged inside a ZIP folder</strong>! Originally created and stewarded by the <strong>IDPF (International Digital Publishing Forum)</strong> (which merged into the <strong>W3C</strong> in 2017), EPUB is now an official <strong>W3C (World Wide Web Consortium) Web Standard / Recommendation</strong> (EPUB 3.3).')}
          <p class="help-p">Over the last two decades, dozens of proprietary e-book formats came and went (Sony <code>.lrx</code>, Newton <code>.pkg</code>, Archos <code>.aeh</code>, Apple <code>.ibooks</code>, legacy Amazon <code>.mobi</code> / KF7). Today, <strong>EPUB</strong> (formerly IDPF, now W3C) is the universal open publishing standard accepted by <strong>Amazon KDP</strong> (which now ingests EPUB directly rather than MOBI!), <strong>Apple Books</strong>, <strong>Google Play Books</strong>, <strong>Kobo</strong>, <strong>Barnes &amp; Noble</strong>, <strong>Draft2Digital</strong>, <strong>Smashwords</strong>, and public libraries worldwide.</p>
          ${docFigure('assets/docs/Printable_ASCII_characters.svg', 'Printable ASCII characters table', 'Printable ASCII (U+0020–U+007E) forms the core structural subset of UTF-8 used by XML/XHTML tags and EPUB mimetype headers, while UTF-8 extends seamlessly to all world scripts.', 'Wikimedia Commons (File:Printable_ASCII_characters.svg) · Licence: Public Domain / CC0.')}
          ${kvList([
            { title: 'Reflowable EPUB (Gold Standard for Prose)', badge: 'Recommended', badgeClass: 'clean', body: 'Text reflows dynamically across any screen size, font choice, magnification (50%–300%), night mode, or screen reader. Use for novels, non-fiction, theology, history, essays, and poetry.' },
            { title: 'Fixed-Layout EPUB (FXL)', badge: 'Special Cases Only', badgeClass: 'warn', body: 'Pixel-locked pages meant strictly for children’s picture books, graphic novels, or coffee-table art books. Avoid FXL for prose — it breaks accessibility and frustrates phone/e-ink readers.' },
            { title: 'PDF (Portable Document Format)', badge: 'Print & Archival', badgeClass: 'muted', body: 'Designed to freeze exact physical pages for print-on-demand (5×8″ trade paperbacks, hardbacks), legal filings (Bates numbering), and scholarly handouts — not a substitute for reflowable e-books.' },
            { title: 'CBZ & XPS / OpenXPS', badge: 'Niche Readers Built In', badgeClass: 'muted', body: 'CBZ (ZIP archive of numbered images + <code>ComicInfo.xml</code>) is the open standard for digital comics &amp; manga; XPS/OpenXPS is Microsoft’s XML fixed-page format. Studio reads both natively.' },
          ])}
        </div>

        <div class="mini-card help-card">
          <h3>Inside an EPUB Archive (OCF 3.3 &amp; 2.0.1 Anatomy)</h3>
          <p class="help-p">An <code>.epub</code> file is a strictly ordered ZIP archive governed by the W3C Open Container Format (OCF). Ebookbuild Studio builds every required packaging file automatically from your project folder and <code>metadata.json</code>:</p>
          ${codeBlock('Standard Ebookbuild Studio Project & EPUB Package Tree', 'text', `my-book/
├── metadata.json            # Book metadata, spine/TOC order, DDC, print trim, checksum flags
├── preflight-rules.json     # (Optional) Per-project overrides for the 27-rule Pre-Flight list
├── mimetype                 # Generated: MUST be 1st ZIP entry, uncompressed (Store), exact ASCII "application/epub+zip"
├── META-INF/
│   └── container.xml        # Generated: points readers to OEBPS/content.opf
└── OEBPS/                   # Container folder (configurable in metadata.json)
    ├── content.opf          # Generated: Dublin Core metadata, full <manifest>, <spine>, <guide>
    ├── toc.xhtml            # Generated: EPUB 3 Navigation Document (TOC + Landmarks)
    ├── toc.ncx              # Generated: Legacy EPUB 2 NCX for older e-readers
    ├── title.xhtml          # Title page (required by retail distributors)
    ├── copyright.xhtml      # Copyright / indicia page
    ├── chapter1.xhtml       # Narrative chapters (strict XHTML5 or XHTML 1.1, UTF-8)
    ├── styles/book.css      # External house stylesheet
    ├── images/cover.jpg     # Cover art & interior illustrations (RGB, 1600×2560 cover)
    └── fonts/               # Embedded SIL OFL / licensed .otf / .ttf / .woff2 fonts`)}
        </div>

        <div class="mini-card help-card">
          <h3>“Valid” vs. “Publishable” — The Distributor Reality Check</h3>
          ${callout('warn', 'Passing EPUBCheck is necessary, NOT sufficient for retail acceptance!', 'An EPUB can pass validation with zero errors and STILL be rejected by Apple Books, Amazon KDP, Lulu, or Ingram if distributor-specific publishing rules are ignored.')}
          <ul class="help-list">
            <li><strong>UTF-8 Without BOM &amp; Lowercase Tags</strong>: Always save XHTML as clean UTF-8, keep all element/attribute names strictly lowercase, and close every void tag (<code>&lt;br /&gt;</code>, <code>&lt;hr /&gt;</code>, <code>&lt;img ... /&gt;</code>).</li>
            <li><strong>Title-Case Discipline</strong>: Apple Books rejects books whose title metadata or headings violate grammatical title casing (or use ALL CAPS inappropriately).</li>
            <li><strong>Matching <code>&lt;title&gt;</code> &amp; <code>&lt;h1&gt;</code></strong>: Make sure every chapter’s <code>&lt;head&gt;&lt;title&gt;</code> matches its opening <code>&lt;h1&gt;</code> heading, and keep chapter titles inside genuine <code>&lt;h1&gt;</code> elements.</li>
            <li><strong>Essential Front &amp; Back Matter</strong>: Include dedicated <code>cover.xhtml</code>, <code>title.xhtml</code>, <code>copyright.xhtml</code>, navigable <code>toc.xhtml</code>, and optionally an author bio, illustration credits/colophon, or back-cover page.</li>
            <li><strong>Semantic Inline Formatting</strong>: Prefer semantic <code>&lt;em&gt;</code> / <code>&lt;i&gt;</code> and <code>&lt;strong&gt;</code> / <code>&lt;b&gt;</code> over fragile CSS-variable <code>&lt;span&gt;</code> wrappers that older Kindle renderers strip.</li>
            <li><strong>Cover &amp; Image Hygiene</strong>: Export covers in <strong>sRGB</strong> JPEG at <code>1600×2560 px</code> (1:1.6 ratio), keep interior images under <code>4 MB</code> / 4 MP, and test greyscale legibility in Kindle Paperwhite mode.</li>
          </ul>
        </div>

        <div class="mini-card help-card">
          <h3>EPUB 2.0.1 vs. EPUB 3.0 / 3.2 / 3.3 — Built-In Standards Reference &amp; Best Practices</h3>
          <p class="help-p">Ebookbuild Studio ships a native pure-Go compiler for <strong>both EPUB 2.0.1 and EPUB 3.3</strong>. Knowing the exact architectural differences ensures your books validate cleanly, look crisp on legacy 2010 e-ink devices AND modern 2026 apps, and sail through every retailer QA gate:</p>
          ${kvList([
            { title: 'EPUB 2.0.1 Specification (IDPF 2010 — Legacy Workhorse)', badge: 'OPS 2.0.1 · OPF 2.0.1 · OCF 2.0.1', body: '<strong>Markup:</strong> Strict <code>XHTML 1.1</code> with full W3C DOCTYPE (no HTML5 tags like <code>&lt;section&gt;</code>, <code>&lt;nav&gt;</code>, <code>&lt;figure&gt;</code>, <code>&lt;aside&gt;</code>).<br/><strong>Navigation:</strong> Required <code>toc.ncx</code> (DAISY NCX XML) plus optional OPF <code>&lt;guide&gt;</code> landmarks (cover, toc, text).<br/><strong>Metadata:</strong> OPF 2.0 Dublin Core using inline attributes like <code>&lt;dc:creator opf:role="aut"&gt;</code> and <code>&lt;meta name="cover" content="cover-img"/&gt;</code>.<br/><strong>Styling &amp; Media:</strong> CSS 2.1 subset (no Flexbox/Grid/variables, no WebP, no audio/video, no MathML/JS). Ideal for ultra-lean prose editions targeting older Adobe Digital Editions (RMSDK), Sony Reader, and archival simplicity.' },
            { title: 'EPUB 3.0 → 3.3 Specification (W3C Current Standard)', badge: 'W3C Recommendation', badgeClass: 'clean', body: '<strong>Markup:</strong> Strict XML-serialized <strong>HTML5 (XHTML5)</strong> with <code>&lt;!DOCTYPE html&gt;</code>, semantic landmarks (<code>&lt;section&gt;</code>, <code>&lt;nav&gt;</code>, <code>&lt;figure&gt;</code>, <code>&lt;aside&gt;</code>), and <code>epub:type</code> / ARIA <code>role</code> attributes.<br/><strong>Navigation:</strong> Required HTML Navigation Document (<code>nav.xhtml</code> / <code>toc.xhtml</code>) containing <code>epub:type="toc"</code>, <code>epub:type="landmarks"</code>, and optional <code>page-list</code> (print page-sync!).<br/><strong>Metadata:</strong> OPF 3.0 with mandatory <code>&lt;meta property="dcterms:modified"&gt;</code> UTC timestamp, refined creator roles via <code>&lt;meta refines="#creator1" property="role" scheme="marc:relators"&gt;aut&lt;/meta&gt;</code>, <code>properties="cover-image"</code>, and <strong>EPUB Accessibility 1.1</strong> (<code>schema:accessMode</code>, <code>schema:accessibilityFeature</code>).<br/><strong>Rich Features:</strong> Native <strong>popup footnotes</strong> (<code>epub:type="noteref"</code> + <code>&lt;aside epub:type="footnote"&gt;</code>), SVG, MathML, vertical CJK/RTL scripts, SMIL Media Overlays, and WebP/WOFF2.' },
            { title: 'Best-Practice Golden Rules Across BOTH EPUB 2.0.1 &amp; EPUB 3.3', badge: 'Publisher Checklist', badgeClass: 'clean', body: '• <strong>Hybrid Backward Compatibility:</strong> Target <code>"epubVersion": "3.3"</code> while keeping <code>"enableNcx": true</code> and <code>"enableGuide": true</code> so EPUB 2 readers still get a working TOC and Kindle Start Reading landmark.<br/>• <strong>Never Use Named HTML4 Entities:</strong> Only the 5 XML entities (<code>&amp;amp; &amp;lt; &amp;gt; &amp;quot; &amp;apos;</code>) or UTF-8 characters / numeric refs (<code>&amp;#160;</code>) — never <code>&amp;nbsp;</code> or <code>&amp;mdash;</code>!<br/>• <strong>Use <code>em</code> / <code>rem</code> / <code>%</code>, Never Fixed <code>px</code> Body Fonts:</strong> Let readers scale text freely (50%–300%) and never force <code>color: #000</code> or <code>background: #fff</code> on <code>body</code> (it breaks Night Mode!).<br/>• <strong>Per-File Localisation:</strong> Tag mixed-language chapters accurately (<code>xml:lang="en-US"</code> for US stories, <code>xml:lang="en-GB"</code> for UK commentaries, <code>xml:lang="eo"</code> for Esperanto) via Studio’s Status Bar or Explorer right-click!' },
          ])}
        </div>

        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">MARC Code List for Relators — Built Into Studio (302 Official Codes)</h3>
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              <button type="button" class="small-btn" data-help-act="marc-relators">🏷 Browse All 302 MARC Relators</button>
              <button type="button" class="small-btn" data-help-source="e-book/MARC Relator Code and Term List -.pdf">📄 Open Official LoC PDF</button>
            </div>
          </div>
          <p class="help-p">Both <strong>EPUB 2.0.1</strong> (<code>opf:role="…"</code>) and <strong>EPUB 3.0–3.3</strong> (<code>&lt;meta property="role" scheme="marc:relators"&gt;…&lt;/meta&gt;</code>) mandate the <strong>Library of Congress MARC Code List for Relators</strong> (<code>marcrelator</code>) to describe every creator and contributor role cleanly. All <strong>302 official codes, terms, UF aliases, and definitions</strong> are embedded offline inside Ebookbuild Studio — validated automatically by Pre-Flight rule <strong><code>PRE-META-003</code> (→ <code>OPF-052</code>)</strong>, normalized by the EPUB compiler, and selectable via the <code>🏷</code> picker in the Metadata Sidebar!</p>
          ${kvList([
            { title: 'Core Authorial &amp; Editorial Roles', badge: 'Most Common', badgeClass: 'clean', body: '<code>aut</code> (author) · <code>edt</code> (editor) · <code>trl</code> (translator) · <code>cwt</code> (commentator for written text) · <code>ann</code> (annotator) · <code>edc</code> (editor of compilation) · <code>com</code> (compiler) · <code>adp</code> (adapter) · <code>abr</code> (abridger) · <code>ctb</code> (contributor)' },
            { title: 'Front Matter &amp; Commentary Writers', badge: 'Academic &amp; Classics', body: '<code>wfw</code> (writer of foreword) · <code>win</code> (writer of introduction) · <code>wpr</code> (writer of preface) · <code>wac</code> (writer of added commentary) · <code>blw</code> (blurb writer) · <code>wam</code> (writer of accompanying material)' },
            { title: 'Design, E-Book Production &amp; Typography', badge: 'Studio Craft', badgeClass: 'clean', body: '<code>bkd</code> (book designer · <em>UF: designer of e-book</em>) · <code>cov</code> (cover designer) · <code>bjd</code> (bookjacket designer) · <code>ill</code> (illustrator) · <code>mrk</code> (markup editor · <em>UF: encoder</em>) · <code>cmt</code> (compositor · <em>UF: typesetter</em>) · <code>pfr</code> (proofreader) · <code>tyd</code> (type designer) · <code>bkp</code> (book producer)' },
            { title: 'Publishing, Rights &amp; Audio', body: '<code>pbl</code> (publisher) · <code>cph</code> (copyright holder) · <code>nrt</code> (narrator — audiobooks / Media Overlays) · <code>cre</code> (creator)' },
          ], true)}
          ${codeBlock('EPUB 2.0.1 vs. EPUB 3.3 MARC Relator XML Output (Generated Automatically by Studio)', 'xml', `<!-- EPUB 2.0.1 (OPF 2.0) -->
<dc:creator opf:role="aut">Edith Alleyne Sinnotte</dc:creator>
<dc:contributor opf:role="trl">Hal Motley</dc:contributor>
<dc:contributor opf:role="bkd">Motley Press</dc:contributor>

<!-- EPUB 3.3 (OPF 3.0) -->
<dc:creator id="creator1">Edith Alleyne Sinnotte</dc:creator>
<meta refines="#creator1" property="role" scheme="marc:relators">aut</meta>
<dc:contributor id="contributor1">Hal Motley</dc:contributor>
<meta refines="#contributor1" property="role" scheme="marc:relators">trl</meta>`)}
        </div>

        <div class="mini-card help-card">
          <h3>Copyable Templates: <code>metadata.json</code>, EPUB 3.3 XHTML5 &amp; EPUB 2.0.1 XHTML 1.1</h3>
          ${codeBlock('metadata.json (EPUB 3.3 + Legacy NCX/Guide + Dewey DDC + 5×8″ Print + ARC Checksums)', 'json', SAMPLE_METADATA_JSON)}
          ${codeBlock('Motley Press EPUB 3.3 Chapter Template (Strict XHTML5 + Accessibility Landmarks)', 'xhtml', SAMPLE_MOTLEY_XHTML)}
          ${codeBlock('Legacy-Compatible EPUB 2.0.1 Chapter Template (XHTML 1.1 — ADE / RMSDK / Older Kindles)', 'xhtml', SAMPLE_EPUB2_XHTML)}
        </div>
      `;

    case 'craft':
      return `
        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">03 · 💧 “Content Is Like Water” — Reflowable Craft</h3>
            <span class="lib-val-pill clean">Reflowable First</span>
          </div>
          <p class="help-p">Print pages are rigid containers; e-books are liquid. The same chapter must read gracefully on a 390 px phone, a 6″ 16-greyscale Kindle Paperwhite, an 11″ iPad Pro, a 5×8″ trade paperback proof, and an NVDA screen reader speaking aloud.</p>
          ${docFigure('assets/docs/Content-is-like-water.svg', 'Content is like water reflowable e-book diagram', '“Content is like water” — reflowable EPUB prose pours naturally into any viewport, e-ink screen, or accessibility font size without fighting the reader.', 'Source: Ebookbuild / Motley Press (docs/assets/Content-is-like-water.svg, inspired by Bruce Lee / Josh Clark) · Licence: CC BY-SA 4.0.')}
          ${callout('best', 'Graceful Degradation vs. Progressive Enhancement (W3C)', 'Build an indestructible semantic core first (clean <code>&lt;h1&gt;</code>–<code>&lt;h3&gt;</code>, <code>&lt;p&gt;</code>, <code>&lt;blockquote&gt;</code>, <code>&lt;figure&gt;</code>, relative <code>em</code> spacing). Then layer EPUB 3 landmarks, OpenType ligatures/oldstyle figures, and refined typography cleanly so older readers degrade without breaking.')}
          <ul class="help-list">
            <li><strong>Never Fight the Reader</strong>: Do not lock body font size in <code>px</code>, do not use <code>position: fixed</code>, and do not hardcode black text on white backgrounds that break Night Mode.</li>
            <li><strong>Never Use Spacer Paragraphs</strong>: Replace empty <code>&lt;p&gt;&lt;/p&gt;</code> or <code>&lt;p&gt;&amp;#160;&lt;/p&gt;</code> hacks with clean CSS margin classes (Studio’s <code>PRE-INFO-001</code> rule flags these automatically).</li>
          </ul>
        </div>

        <div class="mini-card help-card">
          <h3>Baldur Bjarnason’s E-Book Craft Principles</h3>
          <p class="mini-card-sub" style="margin-bottom:8px">Distilled from the bundled essays in <code>source/</code> — click any button below to open the full PDF directly in Studio’s Native PDFium Reader:</p>
          <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px">
            <button type="button" class="small-btn" data-help-source="source/The end of ebook development.pdf">📄 Open: The End of Ebook Development</button>
            <button type="button" class="small-btn" data-help-source="source/The web and ebooks have little in common.pdf">📄 Open: The Web and Ebooks Have Little in Common</button>
            <button type="button" class="small-btn" data-help-source="source/Aftermath – notes on the Amazon post.pdf">📄 Open: Aftermath — Notes on Amazon</button>
            <button type="button" class="small-btn" data-help-source="source/ebooks.pdf">📄 Open: source/ebooks.pdf</button>
          </div>
          ${quoteBlock(
            '“The publishing and ebook industry is completely in reaction mode… It’s not really about abolishing development but about decoupling it from the writing and publishing process. So no ebook development, just theme, systems, and tools development.”',
            '<strong>Baldur Bjarnason</strong> — <em>The End of Ebook Development</em> &amp; <em>The Web and Ebooks Have Little in Common</em> (2012)',
            '<button type="button" class="small-btn" data-help-source="source/The end of ebook development.pdf" style="padding:1px 6px;font-size:10.5px">📖 Open Essay PDF</button>'
          )}
          <ol class="help-list">
            <li><strong>Strict XML Means Zero Tolerance for Hand-Editing Slip-Ups</strong>: Web browsers hide broken HTML behind massive error-recovery parsers. E-readers parse XHTML as strict XML — one stray <code>&amp;</code> or unclosed tag can fail the entire spine document. That is why Studio catches XML &amp; entity errors live by exact Line and Column.</li>
            <li><strong>Decouple Writing from Production Tag-Goo</strong>: Writing in Word and “converting” afterwards with ad-hoc regexes or InDesign div-soup creates expensive QA loops. Maintain tested house CSS themes (like Penguin’s iconic series grids), draft in clean Markdown or structured XHTML templates, and compile with one click.</li>
            <li><strong>Preview in Final Form <em>While</em> Writing</strong>: Previewing live at 6″ e-ink or 5×8″ print scale during drafting catches bloated blockquotes, deep heading nesting, and awkward image breaks immediately rather than weeks later.</li>
            <li><strong>The 4-Tier Tooling Maturity Ladder</strong>: (1) Reliable one-button export for standard books → (2) Reusable publisher themes → (3) Capable multi-platform craft tools like Ebookbuild Studio → (4) Standards-first developers focused on reusable systems instead of firefighting vendor quirks.</li>
            <li><strong>Expert Readers vs. Casual Readers &amp; Ecosystem Health</strong>: Avid book-lovers value open, portable libraries they genuinely own across devices; proprietary single-vendor lock-in harms both publishers and the open tooling ecosystem.</li>
          </ol>
        </div>

        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">🔓 Non-Oppressive, DRM-Free Publishing</h3>
            <span class="lib-val-pill muted">source/ebooks.pdf · Defective by Design</span>
          </div>
          <p class="help-p">In <em>The Danger of Ebooks</em>, Richard Stallman contrasts traditional printed book freedoms (buy anonymously, genuinely own, lend/sell, keep permanently without surveillance or remote deletion) with locked-down DRM stores — underscored by Amazon’s 2009 remote deletion of George Orwell’s <em>1984</em> from customers’ Kindles and Microsoft’s 2019 e-book store shutdown.</p>
          ${callout('note', 'Why Studio Champions DRM-Free EPUB 3.3 + ARC Checksums', 'Ebookbuild Studio produces clean, DRM-free EPUB 2.0.1 &amp; 3.3 files with cryptographic MD5/SHA-256/SHA-512 ARC fingerprints, zero telemetry, and a 100% offline SQLite library you own forever.')}
        </div>
      `;

    case 'authoring':
      return `
        <div class="mini-card help-card">
          <h3>04 · Dial-1 Code Editor, Inline Bold/Italic &amp; Commercial-IDE Suite</h3>
          <p class="help-p">Studio’s dedicated <code>code-editor.js</code> and <code>ide-features.js</code> engines combine the best of <strong>JetBrains (IntelliJ / WebStorm), VS Code, Notepad++, Sublime Text, and UltraEdit</strong> directly inside an offline e-book IDE — with full native Undo/Redo safety:</p>
          <ul class="help-list">
            <li><strong>Casual Ad-Hoc Editing (No Project Needed · <code>Ctrl+Alt+N</code>) &amp; Clickable Status-Bar Syntax Switcher</strong>: Just like Notepad++ and VS Code, you can spin up a scratch file (<code>Untitled-1.txt</code>) via <strong>File → New Ad-Hoc / Scratch File</strong> or open any loose file on disk without committing to an EPUB project — press <code>Ctrl+S</code> whenever you want to Save As anywhere. Click the <strong>File Type / Language</strong> indicator in the bottom status bar (e.g. <code>Plain Text</code>, <code>XHTML</code>, <code>Markdown</code>, <code>CSS</code>, <code>Python</code>, <code>Go</code>) to switch live syntax highlighting and unlock side-by-side Live Preview instantly!</li>
            <li><strong>Live Inline Bold &amp; Italic Tag Preview (Optional)</strong>: Text inside <code>&lt;b&gt;</code>, <code>&lt;strong&gt;</code>, <code>&lt;i&gt;</code>, and <code>&lt;em&gt;</code> (including nested <code>&lt;strong&gt;&lt;em&gt;</code>) renders in crisp bold and italic right inside the code editor with zero caret drift. Toggle anytime via the <strong>B/I: On</strong> status-bar pill, <strong>View → Editor Inline Bold/Italic</strong>, or Settings.</li>
            <li><strong>JetBrains <code>Shift+Shift</code> Search Everywhere</strong>: Double-tap <code>Shift</code> anywhere to fuzzy-search across <em>Files</em>, <em>Chapter Headings</em>, <em>CSS .classes / #ids</em>, <em>Studio Actions</em>, and all <em>20 Handbook Chapters</em> in one tabbed popup.</li>
            <li><strong>JetBrains <code>Alt+Enter</code> Intention Actions &amp; Yellow Lightbulb (💡)</strong>: Contextual quick-fixes right at your cursor — convert <code>&lt;i&gt;</code> ↔ <code>&lt;em&gt;</code> or <code>&lt;b&gt;</code> ↔ <code>&lt;strong&gt;</code>, unwrap tags, promote/demote headings, replace forbidden HTML4 entities (<code>&amp;nbsp;</code>, <code>&amp;mdash;</code>), add missing <code>alt=""</code>, create undefined CSS stubs, convert CSS hex colours to <code>rgb()</code>/<code>hsl()</code>, or extract a selection into a brand-new XHTML chapter!</li>
            <li><strong>JetBrains Local History (<code>Alt+Shift+H</code>)</strong>: Every save automatically records a deduplicated revision in SQLite (up to 30 snapshots per file, plus custom named <strong>Labels</strong> like <em>“Before Chapter 4 Rewrite”</em>) with a side-by-side green/red line diff viewer and undo-safe one-click Restore — protecting your manuscript even between Git commits.</li>
            <li><strong>JetBrains Navigation &amp; Selection Power Tools</strong>: <strong><code>Ctrl+F12</code> File Structure</strong> popup, <strong><code>Ctrl+E</code> Recent Files</strong> MRU switcher, clickable <strong>Sticky Scroll Scope Header</strong> (<code>&lt;body&gt; › &lt;section#ch3&gt; › &lt;blockquote&gt;</code>), <strong><code>Alt+Shift+Right / Left</code> Smart Structural Selection Expand/Shrink</strong>, and <strong><code>Ctrl+Shift+Insert</code> Clipboard History Ring</strong> (last 20 copies).</li>
            <li><strong>CSS Hover Overlay &amp; <code>Ctrl+Click</code> Instant Jump</strong>: Hover any <code>class="..."</code> or <code>id="..."</code> in XHTML for a syntax-highlighted CSS rule card, live hex colour underlines in stylesheets, <code>+ Create .classname { }</code> stubs for undefined classes, and pixel-exact <code>Ctrl+Click</code> jump to line.</li>
            <li><strong>Smart Motley Press Auto-Indent, Whitespace &amp; Live Markdown Preview</strong>: Pressing <code>Enter</code> places root tags at <code>0</code>, body children at <code>1</code>, and continuation <code>&lt;p&gt;</code> at <code>2+</code>; clickable <code>Tabs: 4</code> / <code>Spaces: 4</code>, visible grey arrows (<code>→</code>) &amp; dots (<code>·</code>), bookmarks (<code>Ctrl+F2</code>), and immediate side-by-side GFM Markdown preview with <code>Ctrl+F</code> Find in Previewers.</li>
          </ul>
        </div>

        <div class="mini-card help-card">
          <h3>Copyable Reflowable EPUB 2.0.1 &amp; 3.3 House CSS Template</h3>
          ${codeBlock('OEBPS/styles/book.css — Clean, Dark-Mode, Legacy-ADE & E-Ink Safe House Stylesheet', 'css', SAMPLE_HOUSE_CSS)}
          ${callout('tip', 'Typography Linter & Auto-Fixer', 'In Settings (or Style menu), choose Curly vs Straight quotes and optional space before ellipsis, then run <strong>Lint Active File</strong> or <strong>Auto-Fix Typography</strong> — it safely converts straight quotes (<code>“ ” ‘ ’</code>), primes (<code>′ ″</code>), em dashes (<code>—</code>), and ellipses (<code>…</code>) while leaving XML tags and attribute quotes untouched!')}
        </div>
      `;

    case 'preflight':
      return `
        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">05 · Two-Stage Validation: Early Pre-Flight → EPUBCheck</h3>
            <button type="button" class="small-btn" data-help-act="rulelist">⚙ Open Separate Rulelist Manager</button>
          </div>
          <p class="help-p">Instead of waiting until after packaging to discover dozens of EPUBCheck errors, Studio runs a <strong>separate 27-rule Pre-Flight engine</strong> continuously in &lt;2 ms while you write, save, or open a project — completely decoupled from the OCF/OPF validator and W3C EPUBCheck.</p>
          <ul class="help-list">
            <li><strong>Transparent Line &amp; Column Pinpointing</strong>: Every XHTML, XML, CSS, and JSON finding records exact 1-based <code>Line</code>, <code>Column</code>, <code>EndColumn</code>, and the offending source line snippet.</li>
            <li><strong>3 Visual Surfaces at Once</strong>: (1) Live top-of-editor <strong>Pre-Flight Strip</strong> with <code>↑</code>/<code>↓</code> (<code>F8</code>/<code>Shift+F8</code>) jump; (2) Clickable red/amber/blue <strong>Gutter Dots</strong> with hover tooltips; (3) Filterable <strong>Problems Panel</strong> (<code>All</code> / <code>Errors</code> / <code>Warnings</code> / <code>Info</code>) with highlighted-column code snippets and actionable Fix Tips.</li>
            <li><strong>Per-Project Customisation</strong>: Open <strong>⚙ Rulelist</strong> to toggle individual rules, promote Warnings/Info → Errors (e.g. making missing <code>alt</code> or unarchived external links mandatory for non-fiction), or click <strong>Export preflight-rules.json</strong> to commit project-specific rules in Git.</li>
          </ul>
          ${codeBlock('preflight-rules.json — Optional Per-Project Rulelist Override', 'json', SAMPLE_PREFLIGHT_JSON)}
        </div>

        <div class="mini-card help-card">
          <h3>Top 14 Pre-Flight &amp; EPUBCheck Checks Caught Early</h3>
          ${kvList([
            { title: '<code>PRE-XML-002 → RSC-005</code> · Forbidden HTML Named Entities or Bare &amp;', badge: 'Error', badgeClass: 'err', body: 'Flags <code>&amp;nbsp;</code>, <code>&amp;mdash;</code>, <code>&amp;copy;</code>, or unescaped <code>&amp;</code>. <strong>Fix:</strong> Use UTF-8 characters (—, “, ”) or numeric entities (<code>&amp;#160;</code>) and escape bare <code>&amp;</code> as <code>&amp;amp;</code>.' },
            { title: '<code>PRE-XML-001 → RSC-005</code> · Malformed XML / Unclosed Void Tags', badge: 'Error', badgeClass: 'err', body: 'Flags unclosed <code>&lt;br&gt;</code>, <code>&lt;hr&gt;</code>, <code>&lt;img&gt;</code>, or mismatched closing tags at exact Line &amp; Column. <strong>Fix:</strong> Self-close void tags (<code>&lt;br /&gt;</code>, <code>&lt;img ... /&gt;</code>).' },
            { title: '<code>PRE-XML-003 → HTM-004</code> · Missing XHTML / EPUB XML Namespaces', badge: 'Error', badgeClass: 'err', body: 'Checks <code>xmlns="http://www.w3.org/1999/xhtml"</code> and <code>xmlns:epub="http://www.idpf.org/2007/ops"</code> whenever <code>epub:type</code> is used.' },
            { title: '<code>PRE-LINK-001 → RSC-007</code> · Broken Local Links &amp; Windows Case Mismatch', badge: 'Error', badgeClass: 'err', body: 'ZIP/EPUB paths are strictly case-sensitive even when Windows opens both! Studio checks actual disk casing via <code>os.ReadDir</code> and flags <code>Cover.jpg</code> vs <code>cover.jpg</code> early.' },
            { title: '<code>PRE-LINK-002 → RSC-012</code> · Broken Internal #Fragment Anchors', badge: 'Error', badgeClass: 'err', body: 'Checks every same-file and cross-chapter <code>#section-id</code> against real <code>id="..."</code> targets.' },
            { title: '<code>PRE-LINK-004 → ARCH-001</code> · Link Rot / Missing Web Archive Backup', badge: 'Info', badgeClass: 'muted', body: 'Flags external <code>http(s)://</code> links lacking a companion <code>web.archive.org</code> or <code>archive.today</code> (<code>.today/.is/.ph/.fo/.li/.md/.vn</code>) snapshot.' },
            { title: '<code>PRE-XHTML-001 / 002 → RSC-005</code> · Duplicate or Invalid IDs', badge: 'Error', badgeClass: 'err', body: 'Every <code>id</code> in an XHTML file must be unique and begin with a letter or underscore.' },
            { title: '<code>PRE-XHTML-003 → RSC-005</code> · Obsolete HTML4 Elements', badge: 'Error', badgeClass: 'err', body: 'Flags <code>&lt;font&gt;</code>, <code>&lt;center&gt;</code>, <code>&lt;big&gt;</code>, <code>&lt;strike&gt;</code>, <code>&lt;tt&gt;</code>. Replace with semantic XHTML + CSS.' },
            { title: '<code>PRE-XHTML-004 → HTM-009</code> · Missing or Empty &lt;title&gt;', badge: 'Warning', badgeClass: 'warn', body: 'Every chapter needs a non-empty <code>&lt;title&gt;</code> inside <code>&lt;head&gt;</code> matching its <code>&lt;h1&gt;</code>.' },
            { title: '<code>PRE-A11Y-001 / 002 → ACC-001/002</code> · Missing alt &amp; Heading Skips', badge: 'Warning', badgeClass: 'warn', body: 'Checks every <code>&lt;img&gt;</code> for <code>alt="..."</code> and ensures sequential headings (<code>h1 → h2 → h3</code>).' },
            { title: '<code>PRE-CSS-001 / 002 → CSS-008/001</code> · CSS Braces, Missing url(...) &amp; Unsafe Rules', badge: 'Error / Warn', badgeClass: 'warn', body: 'Catches unbalanced <code>{ }</code>, broken <code>@font-face url(...)</code>, <code>position: fixed</code>, CSS <code>direction:</code>, and external <code>@import</code>.' },
            { title: '<code>PRE-EPUB-002 → PKG-009</code> · Spaces or Non-ASCII in Filenames', badge: 'Warning', badgeClass: 'warn', body: 'Use clean lowercase ASCII filenames (<code>chapter-01.xhtml</code>) so older e-readers never choke.' },
          ])}
          ${callout('tip', 'Optional External W3C EPUBCheck Integration', 'Click <strong>✓ Run W3C EPUBCheck</strong> in Problems or Build to invoke local <code>epubcheck</code> on your <code>PATH</code> or <code>epubcheck.jar</code> (set <code>EPUBCHECK_JAR</code> or place it in <code>C:\\epubcheck\\epubcheck.jar</code>). If Java/EPUBCheck is not installed, Studio runs its native Go OCF/OPF validator automatically.')}
        </div>
      `;

    case 'readers':
      return `
        <div class="mini-card help-card">
          <h3>06 · EPUB Reader, Crisp Zoom &amp; Kindle Paperwhite E-Ink</h3>
          <ul class="help-list">
            <li><strong>1-Page &amp; 2-Page Book Spreads</strong>: Switch smoothly between 1-page and 2-page spread layouts, with toggleable 3D <strong>Page Turn</strong> or clean <strong>Slide</strong> animation, nested collapsible Contents, and EPUB 3 Landmarks.</li>
            <li><strong>Crisp Vector Zoom (50%–300%) + Horizontal Scrolling</strong>: Uses native vector CSS zoom with exact unzoomed column pagination math — text stays razor-sharp at 200%+ and pans cleanly both horizontally and vertically.</li>
            <li><strong>Kindle Paperwhite (E-Ink Monochrome) Mode</strong>: Available in <strong>both</strong> the EPUB Reader and live XHTML Previewer (<code>#EAE8E1</code> matte backdrop, <code>#141414</code> ink, <code>grayscale(100%) contrast(1.12)</code>) so you can proof greyscale contrast before uploading to KDP.</li>
            <li><strong>Live OpenType Feature Toggles</strong>: Toggle <code>Liga</code> (ligatures), <code>SmCp</code> (small caps), <code>Oldstyle</code> (medieval figures), <code>Lining</code>, and <code>Tabular</code> numerals live while reading.</li>
            <li><strong>Persistent Cross-Path SQLite Annotations &amp; TTS</strong>: Highlight in 4 colours, attach revision notes, look up words (including Esperanto compounds!), and listen via offline Read Aloud (TTS). Annotations match by path, filename, SHA-256, and MD5 so moving or rebuilding a book never loses your notes.</li>
          </ul>
        </div>

        <div class="mini-card help-card">
          <h3>E-Reader Default Fonts Encyclopaedia (December 2026 &amp; Legacy) + Official Download Links</h3>
          <p class="help-p">Both Studio’s <strong>EPUB Reader</strong> and live <strong>XHTML Previewer</strong> bundle SIL OFL <strong>Literata</strong>, <strong>Charis SIL 7.0</strong> (SIL International’s complete Unicode revival of Matthew Carter’s Bitstream Charter — replacing generic Charter!), <strong>Sorts Mill Goudy</strong>, <strong>Vollkorn</strong>, <strong>Merriweather</strong>, <strong>Roboto</strong>, and <strong>Cascadia Mono</strong>, plus presets for <strong>Amazon Kindle</strong>, <strong>Apple Books</strong>, <strong>Rakuten Kobo</strong>, <strong>Garamontio</strong>, and <strong>Gentium Plus</strong>. Proprietary platform fonts activate automatically the instant you install them locally.</p>

          <h4 style="margin:12px 0 6px;font-size:12.5px;color:var(--accent)">1. Amazon Kindle — Current (December 2026) &amp; Legacy Built-In Fonts</h4>
          ${kvList([
            { title: 'Bookerly', badge: 'Current Default · Proprietary (Dalton Maag, 2015–)', badgeClass: 'clean', body: 'Amazon’s flagship E-Ink book serif, commissioned from Dalton Maag. Warm humanist proportions, crisp screen hinting, and remarkably solid <strong>Polytonic Greek</strong> &amp; Extended Latin support. Free to download for dev/testing via Amazon Alexa Typography Guidelines.' },
            { title: 'Amazon Ember &amp; Amazon Ember Bold', badge: 'Current Sans · Proprietary (Dalton Maag, 2016–)', badgeClass: 'clean', body: 'Amazon’s custom humanist sans-serif family used for Kindle UI and optional body reading. High x-height and open apertures tuned for low-DPI E-Ink and tablets.' },
            { title: 'Caecilia (PMN Caecilia) &amp; Caecilia Condensed', badge: 'Current &amp; Historic Classic · Linotype (Peter Matthias Noordzij)', body: 'Sturdy humanist slab serif that served as the original iconic Kindle default from 2007–2015 and remains built-in on modern Kindles. Exceptionally legible on lower-resolution E-Ink panels.' },
            { title: 'Baskerville &amp; Palatino', badge: 'Current Classical Serifs · Commercial Licensed', body: '<strong>Baskerville</strong> (transitional 18th-century literary serif) and <strong>Palatino</strong> (Hermann Zapf’s Renaissance humanist serif) provide traditional trade-paperback aesthetics.' },
            { title: 'Futura &amp; Helvetica', badge: 'Current Geometric / Neo-Grotesque Sans', body: '<strong>Futura</strong> (Paul Renner’s 1927 geometric sans) and <strong>Helvetica</strong> (Max Miedinger’s 1957 neo-grotesque) for non-fiction, textbooks, and clean modern layouts.' },
            { title: 'OpenDyslexic', badge: 'Current Accessibility · Open Licence (Abelardo Gonzalez)', badgeClass: 'clean', body: 'Bottom-weighted letterforms engineered to mitigate letter-flipping and line-tracking fatigue for dyslexic readers.' },
            { title: 'Legacy &amp; Regional Kindle Fonts (Prior Firmware / Non-Latin)', badge: 'Legacy &amp; Regional', badgeClass: 'muted', body: 'Older Kindle generations (Kindle 1–4 / Touch / early Fire) shipped with <strong>Georgia</strong>, <strong>Trebuchet MS</strong>, <strong>Verdana</strong>, and <strong>Droid Serif</strong>. Regional Kindle builds also bundle <strong>Noto Sans CJK / Songti / Heiti</strong>, <strong>Code2000</strong> (historic fallback), and dedicated <strong>Kindle Arabic, Devanagari, Gujarati, Malayalam &amp; Tamil</strong> families.' },
          ])}

          <h4 style="margin:12px 0 6px;font-size:12.5px;color:var(--accent)">2. Apple Books — Current (December 2026) &amp; Legacy Built-In Fonts</h4>
          ${kvList([
            { title: 'New York', badge: 'Current Default · Proprietary (Apple, 2019–)', badgeClass: 'clean', body: 'Apple’s custom optical-sized transitional serif (designed as the serif companion to San Francisco). Crisp on Retina displays; officially downloadable from Apple Developer Fonts for UI testing.' },
            { title: 'San Francisco (SF Pro)', badge: 'Current Sans · Proprietary (Apple, 2015–)', badgeClass: 'clean', body: 'Apple’s system neo-grotesque sans-serif with optical Text/Display variants and tabular figures. Officially downloadable from Apple Developer Fonts.' },
            { title: 'Charter (Bundled in Studio as Charis SIL 7.0!)', badge: 'Current · Matthew Carter (1987) · SIL OFL Revival Bundled ✓', badgeClass: 'clean', body: 'Matthew Carter’s iconic Bitstream Charter — originally engineered for 300-DPI laser printers with sturdy simplified curves that happen to look extraordinary on modern E-Ink and LCD screens. Studio bundles <strong>Charis SIL 7.0</strong> (SIL International’s official OFL Unicode expansion of Charter covering full Latin, Esperanto, Cyrillic &amp; IPA!).' },
            { title: 'Athelas &amp; Iowan Old Style', badge: 'Current Literary Serifs · TypeTogether / Bitstream', body: '<strong>Athelas</strong> (Veronika Burian &amp; José Scaglione, TypeTogether — the same foundry behind Literata!) and <strong>Iowan Old Style</strong> (John Downer, sturdy Renaissance serif with generous x-height) are Apple Books reader favourites.' },
            { title: 'Georgia, Palatino &amp; Seravek', badge: 'Current Platform Classics', body: '<strong>Georgia</strong> (Matthew Carter’s classic screen serif), <strong>Palatino</strong> (Hermann Zapf), and <strong>Seravek</strong> (Eric Olson’s warm humanist sans).' },
            { title: 'Legacy / macOS &amp; Earlier iBooks Fonts', badge: 'Legacy &amp; macOS', badgeClass: 'muted', body: 'Earlier iBooks / macOS Apple Books versions also exposed <strong>Baskerville</strong>, <strong>Hoefler Text</strong> (Jonathan Hoefler — still available on macOS), <strong>Cochin</strong>, <strong>Times New Roman</strong>, and CJK families <strong>Hiragino Mincho</strong> / <strong>PingFang</strong>.' },
          ])}

          <h4 style="margin:12px 0 6px;font-size:12.5px;color:var(--accent)">3. Rakuten Kobo — Current (December 2026) &amp; Legacy Built-In Fonts</h4>
          ${kvList([
            { title: 'Rakuten Serif &amp; Rakuten Sans', badge: 'Current Default · Proprietary Non-Public (Dalton Maag, 2022–)', badgeClass: 'warn', body: 'Commissioned exclusively for Rakuten Kobo from Dalton Maag and rolled out in late-2022 firmware (standard on Clara BW/Colour, Libra Colour, Elipsa 2E). <strong>Proprietary and not publicly licensed</strong> for desktop download or EPUB embedding.' },
            { title: 'Kobo Nickel', badge: 'Current · Proprietary Non-Public House Sans', badgeClass: 'warn', body: 'Kobo’s bespoke, <strong>proprietary non-public</strong> sans-serif typeface engineered specifically for Kobo’s E-Ink UI and clean sans-serif reading. Not legally redistributable outside Kobo firmware.' },
            { title: 'Georgia, Gill Sans &amp; OpenDyslexic', badge: 'Current Standard &amp; Accessibility', body: '<strong>Georgia</strong> (screen serif), <strong>Gill Sans</strong> (Eric Gill’s British humanist sans), and <strong>OpenDyslexic</strong> remain standard built-ins on current Kobo devices alongside <em>Publisher Default</em>.' },
            { title: 'Kobo CJK Fonts (Kobo Tsukushi Mincho, Kobo UD Kakugo, AR UDJingxihei)', badge: 'Current CJK', body: 'High-legibility Japanese Mincho/Gothic and Traditional/Simplified Chinese families bundled on Kobo firmware for vertical &amp; horizontal CJK typography.' },
            { title: 'Legacy Kobo Fonts (Phased Out Post-2022 Due to Licensing)', badge: 'Legacy · Pre-2022 Firmware', badgeClass: 'muted', body: 'Older Kobo generations shipped with beloved commercial serif classics that were later removed from newer models as foundry licences expired: <strong>Malabar</strong> (Linotype / Dan Reynolds — widely considered one of the finest E-Ink serifs ever made), <strong>Amasis</strong> (Monotype / Cliff Segrove — robust slab serif), <strong>Caecilia / ITC Caecilia</strong>, <strong>Avenir Next</strong>, <strong>Delima</strong>, <strong>Felbridge</strong>, <strong>Gothic MB101</strong>, and <strong>Ryumin</strong>. Kobo still lets readers sideload any <code>.ttf</code>/<code>.otf</code> into a root <code>/fonts</code> folder!' },
          ])}

          <h4 style="margin:12px 0 6px;font-size:12.5px;color:var(--accent)">4. Google Play Books, Barnes &amp; Noble Nook, PocketBook &amp; Tolino</h4>
          ${kvList([
            { title: 'Google Play Books — Current (December 2026) &amp; Legacy', badge: 'Mostly SIL OFL · Bundled in Studio ✓', badgeClass: 'clean', body: '<strong>Current:</strong> <strong>Literata</strong> (TypeTogether, flagship default since 2015 — bundled in Studio!), <strong>Merriweather</strong> (bundled!), <strong>Vollkorn</strong> (bundled!), <strong>Sorts Mill Goudy</strong> (bundled!), <strong>Roboto</strong> (bundled!), <strong>Noto Serif / Noto Sans</strong>, <strong>Open Sans</strong>, <strong>Source Serif</strong>, and <strong>Arbutus Slab</strong>. <strong>Legacy:</strong> <strong>Droid Serif</strong> (pre-2015 default) and <strong>Caecilia</strong>.' },
            { title: 'Barnes &amp; Noble Nook (Current &amp; Legacy)', badge: 'Commercial Licensed', body: 'Historically built around <strong>Malabar</strong>, <strong>Amasis</strong>, <strong>Caecilia</strong>, <strong>Century Schoolbook</strong>, <strong>Georgia</strong>, <strong>Ascender Sans</strong>, <strong>Gill Sans</strong>, and <strong>Trebuchet MS</strong>.' },
            { title: 'PocketBook, Tolino &amp; Onyx Boox (European Open Ecosystem)', badge: 'SIL OFL / Open Fonts', body: 'Heavy adopters of open-source book typography: <strong>Literata</strong>, <strong>Charis SIL</strong>, <strong>Vollkorn</strong>, <strong>Bitter</strong>, <strong>PT Serif / PT Sans</strong>, <strong>Liberation Serif / Sans</strong>, <strong>DejaVu</strong>, and <strong>OpenDyslexic</strong> — plus unrestricted user font sideloading.' },
          ])}

          <h4 style="margin:12px 0 6px;font-size:12.5px;color:var(--accent)">Official Font Download Links for Local Proofing</h4>
          ${kvList([
            { title: 'Amazon Kindle &amp; Alexa Developer Fonts (Bookerly &amp; Amazon Ember)', badge: 'Official Amazon Download', badgeClass: 'clean', body: 'Download official <strong>Bookerly</strong> (Polytonic Greek ✓) and <strong>Amazon Ember</strong> from Amazon’s Alexa Developer Typography Guidelines. <button type="button" class="small-btn" style="margin-left:6px" data-help-url="https://developer.amazon.com/en-US/alexa/branding/echo-guidelines/identity-guidelines/typography">Download Amazon Fonts ↗</button>' },
            { title: 'Apple Developer Fonts for UI Testing (New York &amp; SF Pro)', badge: 'Official Apple Download', badgeClass: 'clean', body: 'Download Apple’s <strong>New York</strong> and <strong>SF Pro / San Francisco</strong> directly from Apple Developer Fonts. <button type="button" class="small-btn" style="margin-left:6px" data-help-url="https://developer.apple.com/fonts/">Download Apple Fonts ↗</button>' },
            { title: 'SIL Charis 7.0 (Proper Charter) &amp; Google Literata (Already Bundled!)', badge: 'SIL OFL 1.1 · Bundled ✓', badgeClass: 'clean', body: 'Studio already bundles both <strong>Literata</strong> and <strong>Charis SIL 7.0</strong> (Regular, Italic, Bold, Bold Italic). <button type="button" class="small-btn" style="margin-left:6px" data-help-url="https://software.sil.org/charis/">SIL Charis ↗</button> <button type="button" class="small-btn" style="margin-left:4px" data-help-url="https://fonts.google.com/specimen/Literata">Google Literata ↗</button>' },
            { title: 'SIL Gentium Plus &amp; Latest Garamontio (EB Garamond Heritage)', badge: 'SIL OFL · Scholarly', badgeClass: 'muted', body: 'Install <strong>Gentium Plus</strong> for gold-standard Polytonic Greek &amp; biblical linguistics, or install the latest <strong>Garamontio</strong> / <strong>EB Garamond</strong> release. <button type="button" class="small-btn" style="margin-left:6px" data-help-url="https://software.sil.org/gentium/">SIL Gentium Plus ↗</button> <button type="button" class="small-btn" style="margin-left:4px" data-help-url="https://fonts.google.com/specimen/EB+Garamond">EB Garamond ↗</button>' },
          ])}
        </div>

        <div class="mini-card help-card">
          <h3>♿ Accessibility &amp; NVDA Screen Reader Proofing (WCAG / EAA)</h3>
          <p class="help-p">Under the European Accessibility Act (EAA) and EPUB Accessibility 1.1, trade e-books increasingly require clean semantic accessibility. Open the <strong><code>♿ A11y</code></strong> drawer inside Studio’s EPUB Reader to audit every chapter live:</p>
          <ol class="help-list">
            <li><strong>Image Descriptions</strong>: Flags every <code>&lt;img&gt;</code> lacking an <code>alt</code> attribute. Use meaningful descriptions for informative graphics and <code>alt=""</code> for purely decorative flourishes.</li>
            <li><strong>Heading Hierarchy</strong>: Ensures logical outline flow (<code>h1 → h2 → h3</code>) with zero skipped levels or empty headings (NVDA users navigate chapters using the <code>H</code> key!).</li>
            <li><strong>Language Declarations</strong>: Confirms <code>xml:lang</code> and <code>lang</code> on <code>&lt;html&gt;</code> so NVDA switches speech synthesisers automatically on multilingual quotes.</li>
            <li><strong>Document Titles, Links &amp; Landmarks</strong>: Checks non-empty <code>&lt;title&gt;</code>, empty/ambiguous links, and <code>epub:type</code> + ARIA <code>role="doc-chapter"</code> landmarks, plus renders a linear <strong>NVDA Reading-Order Preview</strong>.</li>
          </ol>
          ${callout('note', '5×8″ Print Page Estimates', 'Studio’s status bar estimates physical page count automatically from your book’s total word count and trim size (default 5×8″ trade paperback at 11/12 pt body text). Adjust trim dimensions anytime in the Metadata sidebar.')}
        </div>
      `;

    case 'greek-scripts':
      return `
        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">🏛 World Scripts Atlas — Cyrillic, RTL &amp; Cross-Script CJKV</h3>
            <div style="display:flex;gap:5px;flex-wrap:wrap">
              <button type="button" class="small-btn" data-help-jump="lang-greek">🇬🇷 Open Greek 101 (Polytonic, Koine, Minoan &amp; Coptic) →</button>
              <button type="button" class="small-btn" data-help-act="charmap">Ω Character Map &amp; Hyperglot</button>
            </div>
          </div>
          <p class="help-p">Looking for <strong>Greek (Monotonic vs. Polytonic Marks 101, Minoan Linear A/B, Phaistos Disc, Koine Greek &amp; Coptic Greek)</strong>? All Greek, Koine, Aegean, and Coptic material now lives in its dedicated <button type="button" class="small-btn" data-help-jump="lang-greek" style="padding:1px 6px;font-size:11px">🇬🇷 Chapter 10f · Greek 101</button> profile! This chapter covers <strong>Cyrillic</strong> (Bulgarian, Serbian, Russian, Ukrainian, Mongolian), cross-script Unicode rules, and shared <strong>CJKV Hanzi</strong>.</p>
        </div>

        <div class="mini-card help-card">
          <h3>Cyrillic — History, Regional Letterforms &amp; Non-Slavic Cyrillic</h3>
          <p class="help-p">Created in the <strong>First Bulgarian Empire (Preslav Literary School, c. 890s CE)</strong> by disciples of Saints Cyril and Methodius (notably St. Clement of Ohrid and St. Naum), Cyrillic succeeded the earlier <strong>Glagolitic</strong> alphabet (<code>U+2C00–U+2C5F</code>) by adapting Greek uncial letters (<code>А, В, Г, Д, Е, И, К, Л, М, Н, О, П, Р, С, Т, Ф, Х</code>) and adding Slavonic characters (<code>Б, Ж, Ч, Ш, Щ, Ъ, Ы, Ь, Ю, Я</code>). In 1708–1710, Peter the Great introduced the Westernised <em>Civil Script</em> (<em>Grazhdanka</em>) for secular books while Church Slavonic retained traditional <em>Poluustav</em> forms.</p>
          ${kvList([
            { title: 'Bulgarian Cyrillic (<code>xml:lang="bg"</code>) — Closest to Greek!', badge: 'Humanist Forms · locl ✓', badgeClass: 'clean', body: 'Modern Bulgarian typography is the <strong>closest living Cyrillic form to Greek</strong>: rather than boxy Russian small-cap shapes, Bulgarian upright lowercase uses warm calligraphic ascenders &amp; descenders (<code>в, г, д, з, и, й, к, л, н, п, т, ц, ш, щ, ю</code> — e.g. peaked <code>л</code> like Greek <code>λ</code>, rounded <code>в</code>, cursive-shaped <code>д</code>, <code>п</code>, <code>т</code>). Always tag <code>xml:lang="bg"</code> and use a <code>locl</code>-aware font like bundled <strong>Literata</strong>!' },
            { title: 'Serbian &amp; Macedonian Cyrillic (<code>xml:lang="sr"</code> / <code>"mk"</code>)', badge: 'Vuk Karadžić Reform · locl ✓', badgeClass: 'clean', body: 'Shaped by Vuk Karadžić’s 1818 phonetic reform (“write as you speak”), introducing unique letters <code>Ђ ђ, Ј ј, Љ љ, Њ њ, Ћ ћ, Џ џ</code> (plus Macedonian <code>Ѓ ѓ, Ѕ ѕ, Ќ ќ</code>) and distinctive italic <code>locl</code> forms for <code>б, г, д, п, т</code> (e.g. italic <code>т</code> looks like a stroked <code>ɯ̄</code>). Serbian is uniquely digraphic across Cyrillic and Latin (<em>Gajica</em>).' },
            { title: 'Russian Cyrillic (<code>xml:lang="ru"</code>) &amp; Pre-1918 Liturgical', badge: '33 Letters + Historical', body: 'Standard modern Russian uses 33 letters including <code>Ё ё</code> (keep the dots in learner, children’s, and reference editions!), <code>Ы ы</code>, <code>Э э</code>, hard sign <code>Ъ</code>, and soft sign <code>Ь</code>. Orthodox liturgical and pre-revolutionary reprints preserve pre-1918 letters: <code>ѣ</code> (yat), <code>і</code> (decimal i), <code>ѳ</code> (fita), and <code>ѵ</code> (izhitsa).' },
            { title: 'Ukrainian (<code>xml:lang="uk"</code>) &amp; Belarusian (<code>xml:lang="be"</code>)', badge: 'Unique Letters', body: 'Ukrainian uses 33 letters with unique <code>Ґ ґ</code> (hard /g/ vs fricative <code>Г г</code>), <code>Є є</code>, <code>І і</code>, <code>Ї ї</code>, and hard apostrophe <code>’</code> (omitting Russian <code>ё, ъ, ы, э</code>). Belarusian features unique short-u <code>Ў ў</code> alongside <code>І і</code>.' },
            { title: 'Non-Slavic Cyrillic — Mongolian (Before Switching Back to Vertical Script!)', badge: 'mn-Cyrl → mn-Mong', badgeClass: 'warn', body: 'Cyrillic spread widely across non-Slavic languages in Central Asia, the Caucasus, and Siberia using extended Unicode blocks (<code>U+0500–U+052F</code>). <strong>Mongolian</strong> adopted Cyrillic in 1941 (adding two unique rounded vowels <code>Ө ө</code> and <code>Ү ү</code>), powering nearly all modern Mongolian print &amp; digital publishing — even as Mongolia transitions back toward its historic vertical <strong>Traditional Mongolian script</strong> (<em>Hudum Mongol Bichig</em>, <code>U+1800–U+18AF</code>, official dual-script government use from 2025!). Other major non-Slavic Cyrillic languages include <strong>Kazakh</strong> (<code>Ә, Ғ, Қ, Ң, Ө, Ұ, Ү, Һ, І</code>), <strong>Kyrgyz</strong>, <strong>Tajik</strong> (an Iranic/Persian language in Cyrillic: <code>Ғ, Ӣ, Қ, Ӯ, Ҳ, Ҷ</code>), <strong>Tatar</strong>, <strong>Sakha/Yakut</strong>, and <strong>Abkhaz</strong>.' },
          ])}
        </div>

        <div class="mini-card help-card">
          <h3>Latin, Hebrew, Arabic &amp; CJKV Typesetting</h3>
          ${kvList([
            { title: 'Latin &amp; Extended Scripts (<code>en-GB</code>, <code>en-US</code>, <code>eo</code>, <code>fr</code>, <code>de</code>, <code>es</code>, <code>it</code>)', body: 'Declare accurate BCP-47 <code>xml:lang</code> so hyphenation and NVDA speech synthesisers switch properly. Wrap foreign loan words in <code>&lt;em xml:lang="fr"&gt;</code> and verify diacritics (Esperanto <code>ĉ ĝ ĥ ĵ ŝ ŭ</code>, guillemets <code>« »</code>, <code>ß</code>) in Hyperglot.' },
            { title: 'Hebrew (<code>xml:lang="he" dir="rtl"</code>)', body: 'Always set HTML <code>dir="rtl"</code> (never CSS <code>direction: rtl</code>). Note <em>Yod</em> (<code>י</code>, resembling an apostrophe and the calligraphic root of Hebrew strokes), <em>niqqud</em> vowel points, cantillation marks (<em>te’amim</em>), and respectful rendering of the Tetragrammaton (<code>יהוה</code>).' },
            { title: 'Arabic (<code>xml:lang="ar" dir="rtl"</code>)', body: 'Set HTML <code>dir="rtl"</code>. Distinguish <em>Naskh</em> (legible book body text) from <em>Kufic</em> (geometric display headings), understand <em>Kashida</em> (<code>ـ</code>) baseline elongation, 3-consonant trilateral roots (e.g. <em>k-t-b</em> = write/book), and Eastern (<code>٠١٢٣٤٥٦٧٨٩</code>) vs Western Arabic numerals.' },
            { title: 'CJKV — Chinese, Japanese, Korean &amp; Vietnamese (<code>zh-Hans</code>, <code>zh-Hant</code>, <code>ja</code>, <code>ko</code>, <code>vi</code>)', body: 'Tag exact regional BCP-47 locales so Unicode’s unified Hanzi / Kanji / Hanja / Chữ Hán codepoints pick the correct regional stroke variant. See the full CJKV Top-30 Hanzi, Hangul 101, and Simplified vs. Traditional Chinese guide below!' },
          ])}
          ${codeBlock('Proper Polytonic Greek & Inline RTL Hebrew/Arabic Markup in EPUB 3.3', 'xhtml', SAMPLE_POLYTONIC_XHTML)}
        </div>

        <div class="mini-card help-card">
          <h3>CJKV — Top 30 Most Used Hanzi Across Chinese, Japanese, Korean &amp; Vietnamese</h3>
          <p class="help-p">Across East Asia, classical Chinese characters — called <strong>Hanzi</strong> (漢字, China), <strong>Kanji</strong> (漢字, Japan), <strong>Hanja</strong> (漢字/한자, Korea), and <strong>Chữ Hán / Hán-Việt</strong> (漢字, historical Vietnam) — form a shared cultural and literary bedrock. Here are <strong>30 of the highest-frequency characters</strong> shared across all four traditions (with Mandarin <em>Pinyin</em> · Japanese <em>On/Kun</em> · Korean <em>Hanja</em> · Vietnamese <em>Hán-Việt</em>):</p>
          ${kvList([
            { title: '1. 一 (one) · 2. 二 (two) · 3. 三 (three)', body: '<code>一</code>: yī · ichi/hito · il (일) · nhất · <code>二</code>: èr · ni/futa · i (이) · nhị · <code>三</code>: sān · san/mi · sam (삼) · tam.' },
            { title: '4. 人 (person) · 5. 大 (big) · 6. 小 (small)', body: '<code>人</code>: rén · jin/hito · in (인) · nhân · <code>大</code>: dà · dai/ō · dae (대) · đại · <code>小</code>: xiǎo · shō/chii · so (소) · tiểu.' },
            { title: '7. 日 (sun / day) · 8. 月 (moon / month) · 9. 年 (year)', body: '<code>日</code>: rì · nichi/hi · il (일) · nhật · <code>月</code>: yuè · getsu/tsuki · wol (월) · nguyệt · <code>年</code>: nián · nen/toshi · nyeon (년) · niên.' },
            { title: '10. 中 (middle / centre) · 11. 上 (up / above) · 12. 下 (down / below)', body: '<code>中</code>: zhōng · chū/naka · jung (중) · trung · <code>上</code>: shàng · jō/ue · sang (상) · thượng · <code>下</code>: xià · ka/shita · ha (하) · hạ.' },
            { title: '13. 水 (water) · 14. 火 (fire) · 15. 山 (mountain)', body: '<code>水</code>: shuǐ · sui/mizu · su (수) · thủy · <code>火</code>: huǒ · ka/hi · hwa (화) · hỏa · <code>山</code>: shān · san/yama · san (산) · sơn.' },
            { title: '16. 木 (tree / wood) · 17. 金 (gold / metal) · 18. 土 (earth / soil)', body: '<code>木</code>: mù · moku/ki · mok (목) · mộc · <code>金</code>: jīn · kin/kane · geum (금) · kim · <code>土</code>: tǔ · do/tsuchi · to (토) · thổ.' },
            { title: '19. 口 (mouth) · 20. 心 (heart / mind) · 21. 手 (hand)', body: '<code>口</code>: kǒu · kō/kuchi · gu (구) · khẩu · <code>心</code>: xīn · shin/kokoro · sim (심) · tâm · <code>手</code>: shǒu · shu/te · su (수) · thủ.' },
            { title: '22. 天 (heaven / sky) · 23. 生 (life / birth) · 24. 行 (go / walk)', body: '<code>天</code>: tiān · ten/ama · cheon (천) · thiên · <code>生</code>: shēng · sei/ikiru · saeng (생) · sinh · <code>行</code>: xíng · kō/iku · haeng (행) · hành.' },
            { title: '25. 國 / 国 (country) · 26. 學 / 学 (study / learn) · 27. 書 / 书 (book / write)', body: '<code>國/国</code>: guó · koku/kuni · guk (국) · quốc · <code>學/学</code>: xué · gaku/manabu · hak (학) · học · <code>書/书</code>: shū · sho/kaku · seo (서) · thư.' },
            { title: '28. 文 (writing / culture) · 29. 道 (way / path) · 30. 和 (harmony / peace)', body: '<code>文</code>: wén · bun/fumi · mun (문) · văn · <code>道</code>: dào · dō/michi · do (도) · đạo · <code>和</code>: hé · wa/yawara · hwa (화) · hòa.' },
          ])}
        </div>

        <div class="mini-card help-card">
          <h3>Intro to Korean Hangul (한글) — Jamo into Unified Syllable Blocks (음절 · Eumjeol)</h3>
          <p class="help-p">Commissioned in 1443 and promulgated in 1446 by <strong>King Sejong the Great</strong> in the <em>Hunminjeongeum</em> (훈민정음, “The Proper Sounds for the Instruction of the People”), <strong>Hangul</strong> was explicitly engineered for <strong>universal mass literacy</strong> so ordinary citizens no longer needed years of elite Hanja study to read and write. As the 1446 preface famously declared: <em>“A wise person can learn it before the morning is over; even a slow learner can master it in ten days.”</em></p>
          ${kvList([
            { title: 'Featural Consonants — Drawn from Your Mouth &amp; Throat!', badge: '14 Basic Jamo', badgeClass: 'clean', body: 'Hangul’s basic consonant letters (<strong><em>jamo</em> · 자모</strong>) visually picture the speech organs that produce them: <code>ㄱ</code> (g/k — back of tongue blocking soft palate), <code>ㄴ</code> (n — tongue tip touching upper gum ridge), <code>ㅁ</code> (m — shape of closed lips), <code>ㅅ</code> (s — outline of a tooth), and <code>ㅇ</code> (silent/ng — open throat). Adding a single stroke marks aspiration (<code>ㄱ → ㅋ</code>, <code>ㄴ → ㄷ → ㅌ</code>, <code>ㅁ → ㅂ → ㅍ</code>)!' },
            { title: 'Philosophical Vowels — Sky, Earth &amp; Human', badge: '10 Basic Jamo', body: 'Every Hangul vowel combines just three strokes: a dot/short tick (originally <code>•</code>, Heaven), a horizontal bar (<code>ㅡ</code>, Earth), and a vertical line (<code>ㅣ</code>, Human) → giving <code>ㅏ</code> (a), <code>ㅓ</code> (eo), <code>ㅗ</code> (o), <code>ㅜ</code> (u), <code>ㅡ</code> (eu), <code>ㅣ</code> (i), plus an extra tick for <em>y-</em> glides (<code>ㅑ</code> ya, <code>ㅕ</code> yeo, <code>ㅛ</code> yo, <code>ㅠ</code> yu)!' },
            { title: 'How Jamo Stack into a Unified Syllable Block — Eumjeol (음절 / 글자)', badge: 'Modular Block Architecture', badgeClass: 'clean', body: 'Instead of writing letters strictly left-to-right like Latin, Hangul packs 2 to 4 <em>jamo</em> into a square, self-contained <strong>syllable block (<em>eumjeol</em>, 음절 — or <em>geulja</em>, 글자)</strong>: (1) Initial consonant (<em>choseong</em>), (2) Medial vowel (<em>jungseong</em> — placed to the right if vertical like <code>ㅏ</code>, or underneath if horizontal like <code>ㅗ</code>), and (3) Optional final consonant (<em>jongseong / batchim</em> 받침) underneath. Example: <code>ㅎ</code>(h) + <code>ㅏ</code>(a) + <code>ㄴ</code>(n) = <strong><code>한</code> (han)</strong>; <code>ㄱ</code>(g) + <code>ㅡ</code>(eu) + <code>ㄹ</code>(l) = <strong><code>글</code> (geul)</strong> → <strong><code>한글</code> (Hangul)</strong>!' },
            { title: 'EPUB &amp; Unicode Note (<code>xml:lang="ko"</code>)', body: 'Unicode encodes all 11,172 precomposed Hangul syllable blocks in <code>U+AC00–U+D7AF</code> (alongside individual Jamo in <code>U+1100–U+11FF</code>). Always store prose in <strong>NFC precomposed Hangul Syllables</strong> so every e-reader renders crisp blocks without broken combining stacks.' },
          ])}
        </div>

        <div class="mini-card help-card">
          <h3>Simplified Chinese (<code>zh-Hans</code>) vs. Traditional Chinese (<code>zh-Hant</code>)</h3>
          <p class="help-p">Speaking of literacy reforms: in the 1950s–1960s, the People’s Republic of China systematically reduced stroke counts across ~2,200 common characters to boost mass literacy — creating <strong>Simplified Chinese</strong> (简体字, <code>zh-Hans</code>, used in mainland China, Singapore, and Malaysia), while <strong>Traditional Chinese</strong> (繁體字 / 正體字, <code>zh-Hant</code>) remained the standard in Taiwan, Hong Kong, Macau, classical scholarship, and many overseas publishing houses.</p>
          ${kvList([
            { title: 'How Simplification Works (Concrete Side-by-Side Examples)', badge: 'Traditional → Simplified', body: '<code>愛 → 爱</code> (love — removed central heart 心), <code>書 → 书</code> (book — from cursive calligraphy), <code>國 → 国</code> (country — jade 玉 inside border), <code>學 → 学</code> (study), <code>龍 → 龙</code> (dragon), <code>體 → 体</code> (body — person 人 + root 本), <code>語 → 语</code> (language), <code>電 → 电</code> (electricity/lightning), <code>門 → 门</code> (gate/door), <code>漢 → 汉</code> (Han).' },
            { title: 'Systematic Radical Reductions', body: 'Entire recurring radicals were streamlined consistently: speech <code>言 → 讠</code> (<code>語→语, 說→说</code>), metal/gold <code>金 → 钅</code> (<code>銀→银, 鐵→铁</code>), silk <code>糹 → 纟</code> (<code>經→经, 紙→纸</code>), horse <code>馬 → 马</code>, bird <code>鳥 → 鸟</code>, gate <code>門 → 门</code>.' },
            { title: 'Publishing &amp; EPUB Gotcha: One-to-Many Mergers &amp; BCP-47 Tagging', badge: 'Critical for Typesetters', badgeClass: 'warn', body: 'Never blindly machine-convert Simplified → Traditional without human proofreading: several distinct Traditional characters merged into one Simplified form (e.g. <code>發</code> “emit/send” and <code>髮</code> “hair” both became <code>发</code>; <code>後</code> “after” and <code>后</code> “queen” both became <code>后</code>!). Always declare exact <code>xml:lang="zh-Hans"</code> or <code>xml:lang="zh-Hant"</code> in <code>&lt;html&gt;</code> and <code>content.opf</code> so Unicode Han Unification renders the proper regional glyph shapes (and consider vertical <code>writing-mode: vertical-rl</code> for traditional literary editions).' },
          ])}
        </div>
      `;

    case 'arts-and-crafts':
      return `
        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">11 · Arts &amp; Crafts, Fine Book Printing &amp; Bespoke Typography</h3>
            <span class="lib-val-pill clean">The Spiritual Heritage of Craft Publishing</span>
          </div>
          <p class="help-p">Modern craft micropublishing — whether printed letterpress on cotton rag or handcrafted in valid EPUB 3 inside Ebookbuild Studio — stands directly on the shoulders of the late-19th-century <strong>Arts &amp; Crafts Private Press Movement</strong>. Revolted by grey, flimsy, spindly Victorian industrial books printed on acidic wood-pulp paper, a handful of artists, calligraphers, and punchcutters returned to 15th-century Venetian incunabula and rebuilt the art of the book from first principles.</p>
          ${callout('best', 'William Morris’s “The Ideal Book” (1893) — Still True for EPUB &amp; Print Today', 'Morris insisted that <strong>the true unit of book design is the two-page opening (spread), never a single isolated page</strong>: margins should progress harmoniously (inner gutter smallest → top → outer thumb-margin → bottom widest), type must carry rich, even typographic colour without loose “rivers” of white space, and ornament must belong organically to the page architecture — never glued on as afterthought.')}
          ${quoteBlock(
            '“But tho’ industrialism has now won an almost complete victory, the handicrafts are not killed, &amp; they cannot be quite killed because they meet an inherent, indestructible, permanent need in human nature.”',
            '<strong>Eric Gill</strong> — <em>An Essay on Typography</em> (Sheed &amp; Ward, 1931)',
            '<button type="button" class="small-btn" data-help-source="source/Gill_Eric_An_Essay_on_Typography.pdf" style="padding:1px 6px;font-size:10.5px">📖 Open Gill PDF</button>'
          )}
          ${quoteBlock(
            '“Printing should be invisible… Type well used is invisible as type, just as the perfect talking voice is the unnoticed vehicle for the transmission of words, ideas.”',
            '<strong>Beatrice Warde</strong> — <em>The Crystal Goblet, or Printing Should Be Invisible</em> (1930)',
            '<button type="button" class="small-btn" data-help-source="source/523734-The Crystal Goblet.pdf" style="padding:1px 6px;font-size:10.5px">📖 Open Crystal Goblet PDF</button>'
          )}
          ${docFigure('assets/docs/Typography_Line_Terms.svg', 'Typographic anatomy: baseline, x-height, cap height, ascenders and descenders', 'Classic typographic line terms (ascender, cap height, median/x-height, baseline, descender) — essential vocabulary when sizing drop caps, line-height, and house serif pairings.', 'Source: Wikimedia Commons (File:Typography_Line_Terms.svg, Max Naylor) · Licence: CC BY-SA 3.0.')}
          ${docFigure('assets/docs/Mediaevalziffern.svg', 'Oldstyle text figures (Mediävalziffern) vs lining numerals', 'Oldstyle / text figures (Mediävalziffern) blend harmoniously with running lowercase prose, just as championed by Tschichold, Gill, and fine private presses.', 'Source: Wikimedia Commons (File:Mediaevalziffern.svg) · Licence: Public Domain / CC BY-SA 3.0.')}
        </div>

        <div class="mini-card help-card">
          <h3>The Great Private Presses, Key People &amp; Landmark Specific Works</h3>
          ${kvList([
            { title: 'William Morris (1834–1896) &amp; Emery Walker (1851–1933) — The Kelmscott Press (1891–1898)', badge: 'Hammersmith, London · The Spark', badgeClass: 'clean', body: 'Fired up by <strong>Emery Walker’s</strong> famous November 1888 magic-lantern lecture projecting magnified 15th-century Venetian types by Nicolas Jenson, Morris founded the <strong>Kelmscott Press</strong> and designed three bespoke typefaces cut by Edward Prince: <strong>Golden Type</strong> (1890, Jenson-inspired roman), <strong>Troy Type</strong> (1891, blackletter), and <strong>Chaucer Type</strong> (smaller Troy).<br/>• <strong>Landmark Works:</strong> <strong><em>The Works of Geoffrey Chaucer</em> (The Kelmscott Chaucer, 1896)</strong> — 87 woodcut illustrations by <strong>Edward Burne-Jones</strong>, lush foliate borders &amp; initials by Morris, bound in blind-tooled white pigskin by T. J. Cobden-Sanderson (widely revered as one of the supreme books ever printed!); <em>The Story of the Glittering Plain</em> (1891); <em>News from Nowhere</em> (1892); John Ruskin’s <em>The Nature of Gothic</em> (1892).' },
            { title: 'T. J. Cobden-Sanderson (1840–1922) &amp; Emery Walker — The Doves Press (1900–1916)', badge: 'Pure Architectural Typography', badgeClass: 'clean', body: 'Where Kelmscott revelled in medieval woodcut richness, the <strong>Doves Press</strong> banished illustrations altogether in favour of razor-sharp, luminous Venetian minimalism — pure proportion, black ink, red rubrics, and calligraphic initials drawn by <strong>Edward Johnston</strong>.<br/>• <strong>Bespoke Typeface:</strong> <strong>Doves Type</strong> (1900, drawn from Jenson’s 1470 roman — notoriously dumped piece-by-piece into the River Thames off Hammersmith Bridge by Cobden-Sanderson in 1916–1917 during a bitter feud with Walker, then heroically salvaged from the riverbed mud a century later by designer Robert Green!).<br/>• <strong>Landmark Work:</strong> <strong><em>The English Bible</em> (The Doves Bible, 5 vols., 1903–1905)</strong> — immortalised by its towering red calligraphic <em>“IN THE BEGINNING”</em> opening on Genesis 1.' },
            { title: 'C. H. St John Hornby (1867–1946) — The Ashendene Press (1894–1935)', badge: 'Chelsea · Third Titan of the “Big Three”', badgeClass: 'clean', body: 'A W. H. Smith partner who operated one of the most exacting private presses in history, commissioning two legendary bespoke types: <strong>Subiaco</strong> (1902, modelled on Sweynheym &amp; Pannartz’s 1465 Italian semi-roman) and <strong>Ptolemy</strong> (1927).<br/>• <strong>Landmark Works:</strong> <strong><em>Tutte le Opere di Dante Alighieri</em> (1909)</strong>, Malory’s <strong><em>Le Morte d’Arthur</em> (1913)</strong>, <strong><em>Don Quixote</em> (1927–28)</strong>, and <strong><em>Thucydides</em> (1930)</strong>.' },
            { title: 'Eric Gill (1882–1940), Robert Gibbings &amp; The Golden Cockerel Press (1920–1961)', badge: 'Wood-Engraving &amp; Bespoke Type', body: 'Sculptor, letter-cutter, and type designer <strong>Eric Gill</strong> collaborated with wood-engraver <strong>Robert Gibbings</strong> to fuse letterform and illustration into a single sculptural rhythm.<br/>• <strong>Landmark Work:</strong> <strong><em>The Four Gospels</em> (1931)</strong> — set in Gill’s bespoke <strong>Golden Cockerel Type</strong> with extraordinary wood-engraved initials interlocking directly into the text lines — alongside Gill’s enduring commercial book &amp; sans families (<strong>Perpetua</strong>, <strong>Joanna</strong>, <strong>Gill Sans</strong>) and <em>The Canterbury Tales</em> (1929–31).' },
            { title: 'Charles Ricketts (Vale Press), Lucien &amp; Esther Pissarro (Eragny Press) &amp; Elbert Hubbard (Roycroft)', badge: 'Arts &amp; Crafts Contemporaries', body: '<strong>Vale Press</strong> (1896–1904, Ricketts’s bespoke Vale, Avon &amp; King’s types), <strong>Eragny Press</strong> (1894–1914, Brook type &amp; luminous colour wood-engravings), and <strong>Roycroft Press</strong> (East Aurora, New York — brought Arts &amp; Crafts leather bindings and bookmaking to America).' },
          ])}
        </div>

        <div class="mini-card help-card">
          <h3>Masters of Bespoke Typography &amp; Translating Fine-Press Craft to Trade Books</h3>
          ${kvList([
            { title: 'Edward Johnston (1872–1944) — Father of Modern Calligraphy &amp; Bespoke Sans', badge: 'London Underground 1916', badgeClass: 'clean', body: 'Rediscovered broad-edged pen calligraphy in <strong><em>Writing &amp; Illuminating, &amp; Lettering</em> (1906)</strong>, taught Eric Gill and German calligrapher Anna Simons, and designed <strong>Johnston Sans</strong> (1916) for London Underground — proving bespoke humanist sans-serif typography could possess classical Roman proportion.' },
            { title: 'Stanley Morison (1889–1967) &amp; Beatrice Warde (1900–1969) — Monotype’s Historic Revivals', badge: 'Fine Press Meets Mass Trade', badgeClass: 'clean', body: 'As typographical adviser to Monotype and Cambridge University Press, <strong>Morison</strong> brought Renaissance private-press beauty to everyday trade books via faithful revivals of <strong>Bembo</strong>, <strong>Garamond</strong>, <strong>Poliphilus</strong>, <strong>Bell</strong>, and commissioning <strong>Times New Roman</strong> (1931). Meanwhile, <strong>Beatrice Warde</strong> penned typography’s most famous manifesto, <strong><em>“The Crystal Goblet”</em> (1930)</strong>: fine book typography should be transparent like a clear crystal glass displaying the wine of the author’s words, never a gaudy gold cup distracting the reader.' },
            { title: 'Jan Tschichold (1902–1974) — The Penguin Books Redesign (1947–1949)', badge: 'Penguin Composition Rules', badgeClass: 'clean', body: 'Transformed cheap sixpenny paperbacks into timeless objects of beauty by enforcing his 4-page <strong><em>Penguin Composition Rules</em></strong>: tight word spacing, crisp small caps, optical letter-spacing on all-caps titles, true oldstyle figures, and disciplined title pages.' },
            { title: 'Bruce Rogers (1870–1957) &amp; Frederic W. Goudy (1865–1947) — American Masters', body: '<strong>Bruce Rogers</strong> drew the sublime Venetian revival <strong>Centaur</strong> (1914) and designed the monumental <strong><em>Oxford Lectern Bible</em> (1935)</strong> for Oxford University Press — widely hailed as the finest 20th-century English Bible! <strong>Frederic W. Goudy</strong> founded the Village Press and cut over 100 faces including <strong>Goudy Old Style</strong> (honoured directly in Studio’s bundled <strong>Sorts Mill Goudy</strong>!).' },
            { title: 'W. A. Dwiggins, Hermann Zapf &amp; Matthew Carter — Living Lineage into Digital E-Books', badge: 'Bundled in Studio ✓', badgeClass: 'clean', body: '<strong>W. A. Dwiggins</strong> (<em>Electra</em>, <em>Caledonia</em> — coined “graphic designer”), <strong>Hermann Zapf</strong> (<em>Palatino</em>, <em>Aldus</em>, <em>Optima</em>), and <strong>Matthew Carter</strong> — creator of <strong>Georgia</strong>, <strong>Galliard</strong>, and <strong>Bitstream Charter</strong> (1987), whose SIL OFL Unicode expansion <strong>Charis SIL 7.0</strong> is bundled natively right inside Ebookbuild Studio!' },
            { title: 'Contemporary Fine Presses Carrying the Torch Today', badge: 'Living Craft', body: '<strong>Arion Press</strong> (San Francisco — still casts its own hot metal type at M&amp;H Type!), <strong>The Whittington Press</strong> (Gloucestershire — publishers of <em>Matrix</em>), <strong>Barbarian Press</strong> (British Columbia), <strong>Thornwillow Press</strong> (Newburgh, NY), and <strong>The Folio Society</strong> (London — bringing sewn bindings, commissioned illustration, and fine typography to wide readerships).' },
          ])}
        </div>

        <div class="mini-card help-card">
          <h3>Applying Arts &amp; Crafts &amp; Fine-Press Discipline Inside Ebookbuild Studio</h3>
          <ul class="help-list">
            <li><strong>Honour the Opening Spread &amp; Rhythm:</strong> Proof books in Studio’s <strong>2-Page Spread</strong> view and <strong>5×8″ Print Page</strong> device preset; keep consistent <code>line-height</code> (<code>1.45–1.6</code>) and balanced <code>em</code> margins rather than raw pixel hacks.</li>
            <li><strong>Enable True OpenType Craft:</strong> Test <strong>Ligatures (<code>Liga</code>)</strong>, <strong>Small Caps (<code>SmCp</code>)</strong>, and <strong>Oldstyle Figures (<code>Oldstyle</code>)</strong> live inside Studio’s EPUB Reader, and pair classic <code>.initial</code> drop caps with <code>.noindent</code> lead paragraphs.</li>
            <li><strong>Choose Honest, Properly Licensed Typefaces:</strong> Track every typeface in Studio’s <strong>Font Licenses</strong> panel and verify full diacritic/script coverage (Latin, Esperanto, Greek, Cyrillic, Brythonic/Gaelic) in <strong>Character Map → Hyperglot</strong> — using bundled SIL OFL <strong>Literata</strong>, <strong>Charis SIL (Charter)</strong>, <strong>Sorts Mill Goudy</strong>, and <strong>Vollkorn</strong> freely without legal anxiety.</li>
            <li><strong>Write a Real Colophon:</strong> Follow Kelmscott, Doves, and Ashendene by ending every book with an honest colophon recording the typeface, edition provenance, archive sources, and press imprint!</li>
          </ul>
        </div>
      `;

    case 'publishing-niches':
      return `
        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">11 · Specialist Publishing Niches — Motley Press, Oxford eBooks, BB eBooks &amp; Beyond</h3>
            <span class="lib-val-pill clean">Category-of-One Imprint Craft</span>
          </div>
          <p class="help-p">Great independent presses and e-book production houses do not try to publish “everything for everyone” — they own distinctive, high-craft niches where editorial authority, typographic polish, and technical accuracy turn casual browsers into lifelong imprint collectors. <strong>Every single niche below now has its own dedicated deep chapter with editorial craft rules and a full Publisher Profiles list:</strong></p>
          <div style="display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 4px">
            <button type="button" class="small-btn" data-jump-sec="esperanto">★ Esperanto →</button>
            <button type="button" class="small-btn" data-jump-sec="niche-christianity">✝ Christianity →</button>
            <button type="button" class="small-btn" data-jump-sec="niche-judaism">✡ Judaism →</button>
            <button type="button" class="small-btn" data-jump-sec="niche-islam">☪ Islam →</button>
            <button type="button" class="small-btn" data-jump-sec="niche-classics">📜 Literary Classics →</button>
            <button type="button" class="small-btn" data-jump-sec="niche-academic">🎓 Academic &amp; University →</button>
            <button type="button" class="small-btn" data-jump-sec="niche-fiction">🗡 Commercial Fiction →</button>
            <button type="button" class="small-btn" data-jump-sec="niche-technical">💻 Technical Manuals →</button>
            <button type="button" class="small-btn" data-jump-sec="niche-heritage">⚓ Regional Heritage →</button>
            <button type="button" class="small-btn" data-jump-sec="niche-illustrated">🍳 Cookbooks &amp; Field Guides →</button>
            <button type="button" class="small-btn" data-jump-sec="niche-language-learning">🗣 Language Learning →</button>
            <button type="button" class="small-btn" data-jump-sec="niche-norwegian">🇳🇴 Norwegian (Bokmål &amp; Nynorsk) →</button>
            <button type="button" class="small-btn" data-jump-sec="niche-maltese">🇲🇹 Maltese →</button>
            <button type="button" class="small-btn" data-jump-sec="niche-brythonic">🐉 Brythonic (Welsh, Cornish &amp; Breton) →</button>
            <button type="button" class="small-btn" data-jump-sec="niche-gaelic">☘ Goidelic / Gaelic (Irish, Scots &amp; Manx) →</button>
          </div>
          ${callout('best', 'Ebookbuild Studio Itself Is a Proud Niche Project', 'Just like the specialist presses it serves, <strong>Ebookbuild Studio</strong> is deliberately a niche project — engineered from the ground up as a complete, 100% offline <strong>IDE + CRM for micropublishers and micropublishing</strong>. Rather than chasing generic “all-in-one” corporate bloat, it puts handcrafted EPUB 2/3 authoring, JetBrains-style editing, early Pre-Flight, native PDFium, ONIX 3.0, ITILv5/Dib CRM, and deep linguistic dictionaries under one single executable built specifically for independent bookmakers.')}
        </div>

        <div class="mini-card help-card">
          <h3>Core Imprint &amp; Studio Niches (Motley Press · Oxford eBooks · BB eBooks)</h3>
          ${kvList([
            { title: '1. Literary Classics, Bilingual Editions &amp; Archival Public-Domain Restorations', badge: 'Motley Press · Oxford eBooks', badgeClass: 'clean', body: 'Restoring forgotten novels, essays, letters, and bilingual editions (like English/Esperanto parallel texts) with authentic editorial introductions, verified punctuation, working footnotes, and crisp typography — standing miles above lazy OCR dumps. <em>Key craft:</em> NFC diacritics, <code>archive.org</code> provenance, honest colophons, and dual EPUB 2/3 + 5×8″ print editions.' },
            { title: '2. Academic, Scholarly, Reference &amp; University Press Monographs', badge: 'Oxford eBooks Core', badgeClass: 'clean', body: 'History, classics, theology, linguistics, philosophy, and reference works built to institutional standards. <em>Key craft:</em> Polytonic Greek, Koine/Coptic, Hebrew/Arabic RTL, rigorous multi-level TOCs, bidirectional popup footnotes (<code>epub:type="noteref"</code>), linked bibliographies, Dewey DDC / THEMA metadata, WCAG / NVDA accessibility compliance, and library channels (OverDrive, ProQuest, EBSCO).' },
            { title: '3. Trade Fiction, Multi-Book Genre Series &amp; Designer Commercial E-Books', badge: 'BB eBooks (Paul Salvette) Core', badgeClass: 'clean', body: 'High-polish commercial fiction (literary, mystery, sci-fi, fantasy, romance, thriller), memoirs, and non-fiction styled with unmistakable house design: bespoke chapter heads, drop caps (<code>.initial</code>), tasteful ornamental scene breaks, balanced Kindle Paperwhite greyscale contrast, series back-matter links, and zero bloat across Kindle, Apple Books, and Kobo.' },
            { title: '4. Esperanto Publishing &amp; International Auxiliary Literature', badge: 'Dedicated Chapter 12', badgeClass: 'clean', body: 'Original Esperanto novels, poetry, learner graded readers, <em>vortaroj</em>, and classic translations distributed via <strong>Google Play Books</strong> (Literata &amp; Roboto full accent support), Kobo, UEA/EAB <em>Libroservoj</em>, and <em>Universala Kongreso</em> bookstalls — bypassing Amazon KDP’s <code>eo</code> block!' },
            { title: '5. Religious, Scriptural, Liturgical &amp; Theological Editions', badge: 'Dedicated Chapter 13', badgeClass: 'clean', body: 'Bibles, commentaries, devotionals, apologetics, Jewish Tanakh/Talmud studies, and Islamic Qur’an/Hadith scholarship — requiring meticulous attention to translation copyright (including UK KJV Crown Copyright), verse cross-referencing, Koine/Hebrew/Arabic script fidelity, and respectful scholarly apparatus.' },
          ])}
        </div>

        <div class="mini-card help-card">
          <h3>Additional High-Potential Independent Book Niches</h3>
          ${kvList([
            { title: '6. Technical, Programming, Craft &amp; Collector Reference Manuals', badge: 'High-Margin Direct Sales', badgeClass: 'clean', body: 'Programming, typography, woodworking, amateur radio, tabletop RPGs, vintage hardware, and specialist hobbies. Readers gladly pay £12–£35 for authoritative, searchable <strong>DRM-free EPUB + PDF</strong> bundles sold direct (90%+ margin!), with crisp monospace code blocks, SVG diagrams, and evergreen updates.' },
            { title: '7. Local History, Maritime, Military &amp; Regional Heritage Publishing', badge: 'Museums &amp; Special Sales', badgeClass: 'clean', body: 'Focused regional chronicles (e.g. Gibraltar &amp; Mediterranean history, British county heritage, railway/maritime monographs, architectural guides). Enjoys fierce community loyalty, zero Amazon ad wars, Wikimedia Commons / museum archive photography, and high-margin non-returnable bulk sales to heritage gift shops, tourism boards, and local societies.' },
            { title: '8. Cookbooks, Field Guides &amp; Practical Illustrated Non-Fiction', badge: 'Gift &amp; Hybrid Format', body: 'Regional cookery, foraging, botanical &amp; birding guides, and travel handbooks. Pair clean reflowable EPUB 3 (for phones &amp; tablets in the kitchen or field) with vibrant print editions; keep sRGB photography crisp, verify alt text, and test image-caption page breaks carefully in both Previewer and Paperwhite monochrome.' },
            { title: '9. Language-Learning Graded Readers &amp; Interlinear Editions', badge: 'Repeat Series Buyers', badgeClass: 'clean', body: 'Side-by-side or footnote-glossed graded readers (in Esperanto, Greek, Latin, French, Japanese, etc.) like <em>Gerda Malaperis!</em> — readers who finish Level 1 immediately buy Levels 2, 3, and 4, creating one of the strongest Backlist Flywheels in independent publishing!' },
          ])}
        </div>

        <div class="mini-card help-card">
          <h3>Notable Specialist &amp; Niche Publisher Profiles (Scale, Premises &amp; Strategy)</h3>
          <p class="help-p">Understanding the real-world scale of publishers across niches — from global university giants down to revered 2-person artisan micro-presses — helps micropublishers benchmark overhead, print runs, and realistic revenue targets (figures are approximate public estimates):</p>
          ${kvList([
            { title: 'Oxford University Press (OUP)', badge: 'Global Giant · ~6,000+ Staff', badgeClass: 'clean', body: '<strong>Premises:</strong> Great Clarendon Street, Oxford (plus global offices in 50+ countries) · <strong>Revenue:</strong> ~£850M+/yr (a department of the University of Oxford, reinvesting surplus into scholarship) · <strong>Niche Lesson:</strong> World-class dictionaries, academic monographs, <em>Oxford World’s Classics</em>, and reference titles built on unmatched institutional authority and decades-long backlists.' },
            { title: 'Cambridge University Press &amp; Assessment (CUP)', badge: 'Global Giant · ~5,000+ Staff', badgeClass: 'clean', body: '<strong>Premises:</strong> University Printing House, Shaftesbury Road, Cambridge · <strong>Revenue:</strong> ~£1B+ combined press &amp; assessment · <strong>Niche Lesson:</strong> World’s oldest continuously operating publisher (Letters Patent 1534), King’s Printer for UK KJV/BCP Bibles, and pioneer of scholarly digital monographs.' },
            { title: 'O’Reilly Media &amp; No Starch Press', badge: 'Mid-Size Tech Leaders · 40–400 Staff', body: '<strong>Premises:</strong> Sebastopol, CA (O’Reilly) &amp; San Francisco, CA (No Starch, ~35–50 staff) · <strong>Scale:</strong> Tens of millions USD/yr · <strong>Niche Lesson:</strong> Recognisable visual identity (woodcut animals / bold graphic covers), <strong>DRM-free EPUB + PDF direct bundles</strong>, and deep practitioner trust.' },
            { title: 'NYRB Classics (New York Review Books)', badge: 'Boutique Literary · ~25–40 Staff', badgeClass: 'clean', body: '<strong>Premises:</strong> Manhattan, New York City · <strong>Scale:</strong> Mid-single-digit to low-double-digit million USD/yr · <strong>Niche Lesson:</strong> Uniform, instantly collectible trade-paperback &amp; e-book design rescuing forgotten 20th-century world literature with commissioned introductions.' },
            { title: 'Fitzcarraldo Editions (UK)', badge: 'Artisan Micro-Press · ~5–8 Staff', badgeClass: 'clean', body: '<strong>Premises:</strong> Deptford, South-East London · <strong>Scale:</strong> ~£1M–£3M/yr · <strong>Niche Lesson:</strong> Proof that a tiny team with obsessive typographic consistency (signature Klein Blue / white covers set in custom serif) and fearless taste can win four Nobel laureates and cultivate fierce subscriber loyalty.' },
            { title: 'BB eBooks (Paul Salvette)', badge: 'Boutique E-Book Studio · Micro Team', badgeClass: 'clean', body: '<strong>Premises:</strong> Independent boutique studio (Bangkok / global remote) · <strong>Scale:</strong> Lean, profitable specialist design &amp; conversion studio · <strong>Niche Lesson:</strong> High-craft handcrafted EPUB/Kindle formatting, free educational developer guides (<em>EPUB 3</em>, <em>Kindle Formatting</em>), and bespoke trade-grade typography.' },
            { title: 'Motley Press / Oxford eBooks &amp; Micropublishers', badge: '1–5 Person Micropublisher', badgeClass: 'clean', body: '<strong>Premises:</strong> Home studio / lean virtual office · <strong>Scale:</strong> £5k–£250k/yr with minimal fixed overhead · <strong>Niche Lesson:</strong> Zero warehouse drag, direct-to-reader margins (70–95%), bilingual/archival/specialist editions, and single-tool IDE+CRM leverage via <strong>Ebookbuild Studio</strong>.' },
          ])}
        </div>
      `;

    case 'esperanto':
      return `
        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">12 · Niche: Esperanto — Zamenhof, Phonology, Affixes, <em>Vortaroj</em> &amp; <em>Esperantujo</em></h3>
            <button type="button" class="small-btn" data-help-act="dict">★ Open Esperanto Vortaro &amp; Predictor</button>
          </div>
          <div class="help-portrait-row">
            <figure class="help-portrait-frame">
              <img src="assets/zamenhof-1908.jpg" alt="Portrait photograph of L. L. Zamenhof in Dresden, 1908, by Otto Mayer" />
              <figcaption><strong>L. L. Zamenhof</strong> (1859–1917)<br/>Dresden, 1908 · Photo: Otto Mayer<br/><em>Bildarchiv Austria / Public Domain</em></figcaption>
            </figure>
            <div style="flex:1;min-width:240px">
              <p class="help-p">Published in Warsaw in 1887 by ophthalmologist <strong>L. L. Zamenhof</strong> under the pseudonym <em>Doktoro Esperanto</em> (“One Who Hopes”, symbolised by <em>La Verda Stelo</em> ★), Esperanto is the world’s most vibrant international auxiliary language. Built on a strictly phonetic 28-letter alphabet, crystal-clear grammar with zero irregular verbs, and productive agglutinative word-building, it has grown over nearly 140 years into a living global culture with original novels, world-class translations, physical centres across Europe, hospitality networks, and thriving digital publishing.</p>
              ${callout('best', 'L. L. Zamenhof (15 Dec 1859 – 14 Apr 1917) · Zamenhof-Tago &amp; The 1905 Copyright Renunciation', '<strong>Ludwik Lejzer Zamenhof</strong> — born <strong>15 December 1859</strong> in Białystok — is one of the most underrated inventors, linguists, and inspirational founder-figures of the 19th and 20th centuries. Every year on <strong>15 December</strong>, communities worldwide celebrate <strong><em>Zamenhof-Tago</em></strong> (also <strong>Esperanto Book Day</strong> / <em>Tago de la Esperanta Libro</em>) by gifting books and celebrating literature.<br/><br/>In a visionary act predating Free Software and Creative Commons by decades, Zamenhof relinquished all personal claims from day one (1887) and formally ratified this at the <strong>First World Congress (<em>1-a Universala Kongreso</em>, Boulogne-sur-Mer, France, 9 August 1905)</strong> in the <strong>Declaration of Boulogne (<em>Deklaracio de Bulonjo</em>, Point 3)</strong>: <em>“Esperanto belongs to no one, neither materially nor morally.”</em> Anyone on Earth is forever legally free to write, publish, translate, teach, and build tools in Esperanto for any purpose — an open-culture ethos Ebookbuild Studio shares to its core!')}
            </div>
          </div>

          <h4 style="margin:14px 0 6px;font-size:12.5px;color:var(--accent)">The 28-Letter Alphabet &amp; Complete Phonology Guide (One Letter = One Sound)</h4>
          <p class="help-p">Every single letter in Esperanto is pronounced identically in every word — zero silent letters, zero spelling traps. Four redundant English/Latin letters — <strong><code>Q</code>, <code>W</code>, <code>X</code>, and <code>Y</code></strong> — are intentionally <strong>omitted</strong> from the official alphabet (<code>kv</code> replaces <code>qu</code>, <code>v</code>/<code>ŭ</code> replaces <code>w</code>, <code>ks</code> replaces <code>x</code>, and <code>j</code>/<code>i</code> replaces <code>y</code>). Because <code>X</code> is absent, it became the unambiguous ASCII marker for the X-system!</p>
          ${kvList([
            { title: 'Vowels (5 Pure Continental Vowels)', badge: 'A · E · I · O · U', badgeClass: 'clean', body: '<strong>A a</strong> <code>/a/</code> as in <em>f<strong>a</strong>ther</em> · <strong>E e</strong> <code>/e/</code> as in <em>p<strong>e</strong>t</em> · <strong>I i</strong> <code>/i/</code> as in <em>mach<strong>i</strong>ne</em> · <strong>O o</strong> <code>/o/</code> as in <em>m<strong>o</strong>re</em> (pure, no glide) · <strong>U u</strong> <code>/u/</code> as in <em>r<strong>u</strong>le</em>.' },
            { title: 'Standard Consonants (Familiar to English)', badge: 'B D F H K L M N P S T V Z', body: '<strong>B, D, F, H, K, L, M, N, P, S, T, V, Z</strong> sound essentially as in English (<code>s</code> is always voiceless as in <em><strong>s</strong>un</em>, never <em>z</em>; <code>h</code> is always sounded).' },
            { title: 'Distinctive Consonants — Especially Nordic <code>J</code>!', badge: 'C · G · J · R', badgeClass: 'warn', body: '<strong>C c</strong> <code>/t͡s/</code> as <em>ts</em> in <em>ca<strong>ts</strong></em> (<em>celo</em> = “tseh-lo”) · <strong>G g</strong> <code>/ɡ/</code> ALWAYS hard as in <em><strong>g</strong>o</em> (never soft!) · <strong>J j</strong> <code>/j/</code> ALWAYS like English <strong>y</strong> in <em><strong>y</strong>es</em> — just like the <strong>Nordic &amp; Germanic languages</strong> (Swedish, Norwegian, Danish, Icelandic, German, Polish: <em>jes</em> = “yes”, <em>juna</em> = “yoo-nah”, <em>kaj</em> = “kye”!) · <strong>R r</strong> <code>/r/</code> rolled or tapped alveolar <em>r</em> (as in Scottish, Italian, or Spanish).' },
            { title: 'The 6 Accented Letters — <em>Ĉapelo</em> (Hat) &amp; <em>Hoko</em> (Hook)', badge: 'Ĉ Ĝ Ĥ Ĵ Ŝ · Ŭ', badgeClass: 'clean', body: '<strong>Ĉ ĉ</strong> <code>/t͡ʃ/</code> as <em>ch</em> in <em><strong>ch</strong>urch</em> · <strong>Ĝ ĝ</strong> <code>/d͡ʒ/</code> as <em>j</em> in <em><strong>j</strong>ump</em> · <strong>Ĥ ĥ</strong> <code>/x/</code> guttural <em>ch</em> as in Scottish <em>lo<strong>ch</strong></em> or German <em>Ba<strong>ch</strong></em> · <strong>Ĵ ĵ</strong> <code>/ʒ/</code> as <em>s</em> in <em>mea<strong>s</strong>ure</em> or French <em><strong>j</strong>our</em> · <strong>Ŝ ŝ</strong> <code>/ʃ/</code> as <em>sh</em> in <em><strong>sh</strong>ip</em> · <strong>Ŭ ŭ</strong> <code>/w/</code> short semivowel <em>w</em> in diphthongs <code>aŭ</code> (<em>co<strong>w</strong></em>) &amp; <code>eŭ</code> (<em>eh-w</em>, as in <em>Eŭropo</em>).' },
          ])}

          <h4 style="margin:14px 0 6px;font-size:12.5px;color:var(--accent)">Names of the Esperanto Accents (English &amp; Esperanto)</h4>
          ${kvList([
            { title: '<code>^</code> Circumflex — <em>ĉapelo</em> (“Hat”) / <em>cirkumflekso</em>', badge: 'ĉ · ĝ · ĥ · ĵ · ŝ', badgeClass: 'clean', body: 'In English it is the <strong>circumflex</strong>; in Esperanto it is affectionately called the <strong><em>ĉapelo</em></strong> (literally “hat”!), and the five letters carrying it are known as <strong><em>ĉapelitaj literoj</em></strong> (“hatted letters”) or <em>supersignoj</em>.' },
            { title: '<code>˘</code> Breve — <em>hoko</em> (“Hook”) / <em>brevo</em> / <em>luneto</em>', badge: 'ŭ · Ŭ', badgeClass: 'clean', body: 'In English it is the <strong>breve</strong> (curved cup, never a caron/háček <code>ǔ</code>!); in Esperanto it is commonly called the <strong><em>hoko</em></strong> (“hook”) or <em>luneto</em> (“little moon”), giving <code>ŭ</code> its playful name <em>u-hoko</em> or <em>ŭo</em>.' },
          ], true)}

          ${callout('note', 'Slavic Phonology &amp; Cyrillic Mapping vs. Recommended Latin Script', 'Because L. L. Zamenhof grew up in multilingual <strong>Białystok</strong> (hearing Polish, Russian, Belarusian, Yiddish, and German daily), Esperanto’s consonant system mirrors <strong>Slavic phonology</strong> so closely that it maps almost 1-to-1 onto <strong>Cyrillic</strong>: <code>c → ц</code>, <code>ĉ → ч</code>, <code>ĝ → дж</code>, <code>ĥ → х</code>, <code>ĵ → ж</code>, <code>ŝ → ш</code>, <code>j → й</code>, and even <code>ŭ → ў</code> (the exact Belarusian short-u!). Despite this neat Slavic fit — and the existence of historical experiments and editions transcribed into Cyrillic (as well as Braille and Shavian) — <strong>the Latin script is strongly recommended and universally standard</strong> across Esperanto books, libraries, and Unicode <code>xml:lang="eo"</code> publishing (and vast original and translated works are published in Esperanto Latin).')}

          <h4 style="margin:14px 0 6px;font-size:12.5px;color:var(--accent)">The 16 Fundamental Rules (Fundamento de Esperanto, 1887 / 1905)</h4>
          <ol class="help-list">
            <li><strong>Article</strong> — One invariable definite article: <code>la</code> (no gender, plural, or case changes). No indefinite article.</li>
            <li><strong>Nouns</strong> — All nouns end in <code>-o</code>; plural adds <code>-j</code> (<code>-oj</code>); accusative (direct object) adds <code>-n</code> (<code>-on</code>, <code>-ojn</code>).</li>
            <li><strong>Adjectives</strong> — End in <code>-a</code> and agree with their noun in number and case (<code>bona libro</code>, <code>bonajn librojn</code>).</li>
            <li><strong>Numerals</strong> — <code>unu, du, tri, kvar, kvin, ses, sep, ok, naŭ, dek, cent, mil</code>. Ordinals add <code>-a</code> (<code>unua</code>); multiples <code>-obl-</code>; fractions <code>-on-</code>.</li>
            <li><strong>Pronouns</strong> — <code>mi, vi, li, ŝi, ĝi, si, ni, ili, oni</code>. Possessives add <code>-a</code> (<code>mia, via</code>); accusative adds <code>-n</code> (<code>min</code>).</li>
            <li><strong>Verbs</strong> — Never change for person or number: <code>-i</code> (infinitive), <code>-as</code> (present), <code>-is</code> (past), <code>-os</code> (future), <code>-us</code> (conditional), <code>-u</code> (imperative). Participles: <code>-ant/-int/-ont</code> (active), <code>-at/-it/-ot</code> (passive).</li>
            <li><strong>Adverbs</strong> — Derived adverbs end in <code>-e</code> (<code>bone</code> = well, <code>rapide</code> = quickly).</li>
            <li><strong>Prepositions</strong> — All prepositions govern the nominative (<code>al la domo</code>), unless showing motion toward (<code>-n</code>).</li>
            <li><strong>Phonetics</strong> — Strictly phonetic: every letter has one sound across 28 letters including <code>ĉ, ĝ, ĥ, ĵ, ŝ, ŭ</code>.</li>
            <li><strong>Stress</strong> — Word stress <em>always</em> falls on the second-to-last (penultimate) syllable (<code>li-BRO</code>, <code>es-pe-RAN-to</code>, <code>po-mar-BA-ro</code>).</li>
            <li><strong>Compounds</strong> — Words combine directly with the main (head) root last (<code>pom-arb-ar-o</code> = apple orchard, <code>vapor-ŝip-o</code> = steamship).</li>
            <li><strong>Negation</strong> — Only one negative per clause (<code>mi nenion vidis</code> = I saw nothing).</li>
            <li><strong>Direction</strong> — Accusative <code>-n</code> expresses motion toward a destination (<code>iri hejmen</code> = to go home).</li>
            <li><strong>Universal “je”</strong> — The preposition <code>je</code> is used whenever no specific preposition fits clearly (<code>je la tria horo</code>).</li>
            <li><strong>International Words</strong> — Shared international terms enter directly with Esperanto spelling and endings (<code>tipografio, teatro, biblioteko</code>).</li>
            <li><strong>Elision</strong> — In poetry, final noun <code>-o</code> and the <code>-a</code> of <code>la</code> may be elided with an apostrophe (<code>l’ esper’</code>).</li>
          </ol>

          <h4 style="margin:14px 0 6px;font-size:12.5px;color:var(--accent)">Upfront Core Word List (Baza Vortaro &amp; Publishing Terms)</h4>
          ${kvList([
            { title: 'Greetings &amp; Basics', body: '<code>saluton</code> (hello) · <code>dankon</code> (thank you) · <code>bonvolu</code> (please) · <code>jes</code> (yes) · <code>ne</code> (no) · <code>kaj</code> (and) · <code>sed</code> (but)' },
            { title: 'People &amp; Community', body: '<code>homo</code> (person) · <code>amiko</code> (friend) · <code>samideano</code> (fellow thinker / Esperantist) · <code>verkisto</code> (author) · <code>tradukisto</code> (translator) · <code>leganto</code> (reader)' },
            { title: 'Books &amp; Publishing', body: '<code>libro</code> (book) · <code>paĝo</code> (page) · <code>ĉapitro</code> (chapter) · <code>vortaro</code> (dictionary) · <code>libroservo</code> (book service) · <code>eldonejo</code> (publishing house) · <code>librovendejo</code> (bookshop) · <code>tiparo</code> (typeface)' },
            { title: 'Nature &amp; Daily Life', body: '<code>domo</code> (house) · <code>hejmo</code> (home) · <code>akvo</code> (water) · <code>pano</code> (bread) · <code>pomo</code> (apple) · <code>pomarbo</code> (apple tree) · <code>pomarbaro</code> (apple orchard) · <code>malsanulejo</code> (hospital)' },
            { title: 'Core Verbs &amp; Qualities', body: '<code>legi</code> (read) · <code>skribi</code> (write) · <code>eldoni</code> (publish) · <code>korekti</code> (proofread) · <code>presi</code> (print) · <code>bona / malbona</code> (good / bad) · <code>espero</code> (hope) · <code>paco</code> (peace) · <code>stelo</code> (star)' },
          ], true)}

          <h4 style="margin:14px 0 6px;font-size:12.5px;color:var(--accent)">Interrogatives, <em>Ĉu</em> (“Whether”), <em>tiu / tio / ke</em> &amp; Proximity <em>ĉi</em></h4>
          <p class="help-p">Esperanto’s question words and demonstratives come from the famously logical 45-word <em>Tabelvortoj</em> (Correlatives) — mastering these few distinctions eliminates 90% of English-speaker mistakes:</p>
          ${kvList([
            { title: '<code>Kio</code> &amp; <code>Kion</code> (“What?” — Subject vs. Direct Object)', badge: 'Thing / Concept', badgeClass: 'clean', body: '<strong><code>Kio</code></strong> asks <em>what</em> as subject or predicate: <em>Kio estas tio?</em> (“What is that?”). Add accusative <code>-n</code> for a direct object → <strong><code>Kion</code></strong>: <em>Kion vi legas?</em> (“What are you reading?”).' },
            { title: '<code>Kiu</code> &amp; <code>Kiun</code> (“Who / Which?” — Subject vs. Object)', badge: 'Person / Specific Item', badgeClass: 'clean', body: '<strong><code>Kiu</code></strong> asks <em>who</em> or <em>which</em>: <em>Kiu verkis ĉi tiun libron?</em> (“Who wrote this book?”). Add <code>-n</code> when it receives the verb → <strong><code>Kiun</code></strong>: <em>Kiun libron vi preferas?</em> (“Which book do you prefer?”), <em>Kiun vi vidis?</em> (“Whom did you see?”).' },
            { title: '<code>Kiel</code> (“How / Like”) &amp; <code>Kiom</code> (“How Much / How Many”)', badge: 'Manner &amp; Quantity', body: '<strong><code>Kiel</code></strong> = how / as / like: <em>Kiel vi fartas?</em> (“How are you?”), <em>blanka kiel neĝo</em> (“white as snow”). <strong><code>Kiom</code></strong> = how much / how many (paired with <code>da</code> for quantities): <em>Kiom da paĝoj?</em> (“How many pages?”), <em>Kiom kostas?</em> (“How much does it cost?”).' },
            { title: '<code>Ĉu</code> — Yes/No Question Particle AND “Whether”!', badge: 'Dual Superpower', badgeClass: 'clean', body: '<strong>1. Direct Yes/No Questions:</strong> Place <strong><code>Ĉu</code></strong> at the front of any statement without changing word order: <em>Vi legas</em> (“You read”) → <em><strong>Ĉu</strong> vi legas?</em> (“Do you read?”).<br/><strong>2. Indirect Questions (“Whether / If”):</strong> Inside a sentence, <strong><code>ĉu</code></strong> translates English <em>whether</em>: <em>Mi ne scias, <strong>ĉu</strong> la libro estas preta</em> (“I don’t know <strong>whether</strong> the book is ready”).' },
            { title: 'The Big English Trap: <code>tiu</code> vs. <code>tio</code> vs. <code>ke</code> (Three Different “That”s!)', badge: 'Must-Know Distinction', badgeClass: 'warn', body: 'English overloads the single word “that” for three completely different grammatical jobs — Esperanto keeps them crystal clear:<br/>• <strong><code>tiu</code></strong> = <em>that</em> specific person or named noun (adjective/pronoun): <em><strong>tiu</strong> libro</em> (“that book”), <em><strong>tiu</strong>, kiu legas</em> (“the one who reads”).<br/>• <strong><code>tio</code></strong> = <em>that</em> whole idea, unnamed thing, or situation (never before a noun!): <em><strong>Tio</strong> estas bona!</em> (“That is good!”), <em>Mi vidis <strong>tion</strong></em> (“I saw that”).<br/>• <strong><code>ke</code></strong> = <em>that</em> as a subordinating conjunction joining clauses: <em>Mi scias, <strong>ke</strong> vi amas librojn</em> (“I know <strong>that</strong> you love books”) — <em>never</em> use <code>tio</code> or <code>tiu</code> here!' },
            { title: 'Proximity Particle <code>ĉi</code> — Turning “That” Into “This” (<code>ĉi tiu</code> &amp; <code>ĉi tio</code>)', badge: 'Near vs. Far', badgeClass: 'clean', body: 'By itself, <code>ti-</code> means “that / there”. Place <strong><code>ĉi</code></strong> right before or after it to bring it close (“this / here”):<br/>• <strong><code>ĉi tiu</code></strong> (or <code>tiu ĉi</code>) = <em>this</em> specific person/thing: <em>ĉi tiu ĉapitro</em> (“this chapter”); plural <code>ĉi tiuj</code> (“these”).<br/>• <strong><code>ĉi tio</code></strong> (or <code>tio ĉi</code>) = <em>this</em> thing/situation/idea: <em>Ĉi tio estas mirinda!</em> (“This is wonderful!”).<br/>• Also works with place &amp; time: <code>tie</code> (there) → <code>ĉi tie</code> (here); <code>tiam</code> (then) → <code>ĉi-jare</code> (this year).' },
          ], true)}

          <h4 style="margin:14px 0 6px;font-size:12.5px;color:var(--accent)">ASCII Orthography — X-System vs. Fundamento H-System</h4>
          <p class="help-p">When typing without Esperanto diacritics (<code>ĉ ĝ ĥ ĵ ŝ ŭ</code>), two conventions exist — Studio supports <strong>both</strong> live alongside Unicode:</p>
          ${kvList([
            { title: '<code>ĉ / Ĉ</code> (c-ĉapelo)', meta: 'X: cx · H: ch', body: '<code>ĉerizarbaro</code> · <code>cxerizarbaro</code> · <code>cherizarbaro</code> → <em>cherry orchard</em>' },
            { title: '<code>ĝ / Ĝ</code> (g-ĉapelo)', meta: 'X: gx · H: gh', body: '<code>manĝoĉambro</code> · <code>mangxocxambro</code> · <code>manghochambro</code> → <em>dining room</em>' },
            { title: '<code>ĥ / Ĥ</code> (h-ĉapelo)', meta: 'X: hx · H: hh', body: '<code>eĥo</code> · <code>ehxo</code> · <code>ehho</code> → <em>echo</em>' },
            { title: '<code>ĵ / Ĵ</code> (j-ĉapelo)', meta: 'X: jx · H: jh', body: '<code>ĵurnalo</code> · <code>jxurnalo</code> · <code>jhurnalo</code> → <em>newspaper / journal</em>' },
            { title: '<code>ŝ / Ŝ</code> (s-ĉapelo)', meta: 'X: sx · H: sh', body: '<code>vaporŝipo</code> · <code>vaporsxipo</code> · <code>vaporshipo</code> → <em>steamship</em>' },
            { title: '<code>ŭ / Ŭ</code> (u-hoko)', meta: 'X: ux · H: u', body: '<code>aŭtuno</code> · <code>auxtuno</code> · <code>autuno</code> → <em>autumn</em> (H-system drops the <em>hoko</em> after <code>a</code>/<code>e</code>)' },
          ], true)}
          ${callout('best', 'Predictive Agglutinative Analyzer Built Into Studio', 'Select any Esperanto word in the EPUB Reader, PDF Reader, or <strong>★ Esperanto Vortaro &amp; Predictor</strong> — even an unrecognised compound! Studio decomposes prefixes, roots, linking vowels (<code>-o-/-a-/-e-/-i-</code>), suffixes, and endings:<br/>• <code>pomarbaro</code> → <code>pom</code> (apple) + <code>arb</code> (tree) + <code>-ar-</code> (collection) + <code>-o</code> (noun) = <strong>apple orchard</strong><br/>• <code>librovendejo</code> → <code>libr</code> + <code>o</code> + <code>vend</code> + <code>-ej-</code> + <code>-o</code> = <strong>bookshop</strong><br/>• <code>flughaveno</code> → preserves true <code>flug</code> + <code>haven</code> boundary (airport) instead of mangling <code>gh</code> into <code>ĝ</code>!')}
        </div>

        <div class="mini-card help-card">
          <h3>Affixes, Prefixes &amp; Suffixes — The Lego Engine of Esperanto Vocabulary</h3>
          <p class="help-p">Learning ~40 reusable affixes multiplies every root you know by 10×–30×. Even better: <strong>every affix in Esperanto is itself a standalone root!</strong> You can stack affixes together with zero separate root at all — e.g. <strong><code>estr-</code></strong> (leader) + <strong><code>-ar-</code></strong> (group) + <strong><code>-o</code></strong> = <strong><code>estraro</code></strong> (board of directors / executive committee), or <strong><code>ĉef-</code></strong> (chief) + <strong><code>-estr-</code></strong> (leader) + <strong><code>-o</code></strong> = <strong><code>ĉefestro</code></strong> (chief leader / head boss)! Watch a single root blossom: <strong><code>arb-</code></strong> (tree) → <code>arbo</code> (tree), <strong><code>arbaro</code></strong> (forest / woods), <code>arbareto</code> (copse / grove), <code>arbarego</code> (vast forest), <code>praarbaro</code> (primeval jungle), <code>pomarbaro</code> (apple orchard), <code>senarba</code> (treeless); and <strong><code>libr-</code></strong> → <code>libro</code> (book), <code>libreto</code> (booklet/chapbook), <code>librego</code> (huge tome), <code>libraĉo</code> (trashy book), <code>libraro</code> (book collection/library), <code>librejo</code> (bookshop), <code>libristo</code> (bookseller), <code>senlibra</code> (bookless)!</p>

          ${callout('best', 'Classic Multi-Affix Showcase — Build Full Words Like Lego', '• <strong><code>ĉefestro</code></strong> = <code>ĉef-</code> (chief/head) + <code>estr-</code> (leader) + <code>-o</code> (noun) → <em>chief leader / head boss / supreme chief</em><br/>• <strong><code>estraro</code></strong> = <code>estr-</code> (leader) + <code>-ar-</code> (collection) + <code>-o</code> → <em>board of directors / leadership / executive committee</em> (and <code>estrarano</code> = <em>board member</em>!)<br/>• <strong><code>arbaro</code></strong> = <code>arb-</code> (tree) + <code>-ar-</code> (collection) + <code>-o</code> → <em>forest / woods</em> (plus <code>arbareto</code> = grove, <code>praarbaro</code> = primeval forest, <code>arbaristo</code> = forester)<br/>• <strong><code>malsanulejo</code></strong> = <code>mal-</code> (opposite) + <code>san-</code> (healthy) + <code>-ul-</code> (person) + <code>-ej-</code> (place) + <code>-o</code> → <em>hospital</em><br/>• <strong><code>ekmalfermiĝis</code></strong> = <code>ek-</code> (suddenly) + <code>mal-</code> (opposite) + <code>ferm-</code> (close) + <code>-iĝ-</code> (become) + <code>-is</code> (past) → <em>suddenly swung open</em><br/>• <strong><code>kunlaborantoj</code></strong> = <code>kun-</code> (together) + <code>labor-</code> (work) + <code>-ant-</code> (doing) + <code>-o</code> + <code>-j</code> (plural) → <em>collaborators / co-workers</em>')}

          <h4 style="margin:12px 0 6px;font-size:12.5px;color:var(--accent)">All 10 Official Prefixes (+ Key Productive Prefixes)</h4>
          ${kvList([
            { title: '<code>bo-</code> (Relation by Marriage)', body: '<code>bopatro</code> (father-in-law) · <code>bopatrino</code> (mother-in-law) · <code>bofrato</code> (brother-in-law) · <code>bofilo</code> (son-in-law)' },
            { title: '<code>dis-</code> (Scattering / Apart)', body: '<code>dissendi</code> (broadcast/distribute) · <code>disdoni</code> (hand out) · <code>disiri</code> (part ways) · <code>disrompi</code> (shatter)' },
            { title: '<code>ek-</code> (Sudden / Momentary Start)', body: '<code>ekridi</code> (burst out laughing) · <code>ekvidi</code> (catch sight of) · <code>eklegi</code> (start reading) · <code>ekpluvi</code> (begin to rain)' },
            { title: '<code>eks-</code> (Former / Ex-)', body: '<code>eksprezidanto</code> (former president) · <code>eksĉefo</code> (former boss) · <code>eksedzo</code> (ex-husband) · <code>eksigi</code> (dismiss / sack)' },
            { title: '<code>fi-</code> (Shameful / Morally Contemptible)', body: '<code>fiulo</code> (scoundrel) · <code>fiago</code> (vile deed) · <code>fifama</code> (infamous) · <code>filibro</code> (sordid book)' },
            { title: '<code>ge-</code> (Both Sexes Together)', body: '<code>gepatroj</code> (parents) · <code>gefratoj</code> (siblings) · <code>geamikoj</code> (friends of both sexes) · <code>gesinjoroj</code> (ladies &amp; gentlemen)' },
            { title: '<code>mal-</code> (Direct Opposite)', body: '<code>malbona</code> (bad) · <code>malgranda</code> (small) · <code>malnova</code> (old) · <code>malfermi</code> (open) · <code>malsanulejo</code> (hospital!)' },
            { title: '<code>mis-</code> (Wrongly / Mis-)', body: '<code>miskompreni</code> (misunderstand) · <code>mispreso</code> (misprint/typo!) · <code>misuzi</code> (misuse / abuse) · <code>misaŭdi</code> (mishear)' },
            { title: '<code>pra-</code> (Primordial / Ancient / Great-)', body: '<code>praavo</code> (great-grandfather) · <code>praarbaro</code> (primeval forest) · <code>pralingvo</code> (proto-language) · <code>prahistorio</code> (prehistory)' },
            { title: '<code>re-</code> (Again / Back)', body: '<code>relegi</code> (reread) · <code>reeldoni</code> (republish!) · <code>redoni</code> (give back) · <code>reveni</code> (return)' },
            { title: '<code>ĉef-</code> (Chief / Main / Head — Productive Prefix)', body: '<strong><code>ĉefestro</code></strong> (chief leader / head boss) · <code>ĉefurbo</code> (capital city) · <code>ĉefredaktoro</code> (editor-in-chief) · <code>ĉefpaĝo</code> (front page / homepage)' },
            { title: 'More Productive Prefixes (<code>mem- · ne- · sen- · sam- · vic- · ekster- · for-</code>)', body: '<code>memeldoni</code> (self-publish!) · <code>nelibera</code> (unfree) · <code>senerara</code> (error-free!) · <code>samideano</code> (fellow Esperantist) · <code>vicestro</code> (deputy chief) · <code>eksterlando</code> (abroad) · <code>foriri</code> (depart)' },
          ], true)}

          <h4 style="margin:14px 0 6px;font-size:12.5px;color:var(--accent)">Core Official &amp; Productive Suffixes (30 Covered with Examples)</h4>
          ${kvList([
            { title: '<code>-aĉ-</code> (Poor Quality / Pejorative)', body: '<code>libraĉo</code> (trashy/badly made book) · <code>domaĉo</code> (shack) · <code>skribaĉi</code> (scribble)' },
            { title: '<code>-ad-</code> (Continuous / Repeated Action)', body: '<code>legado</code> (reading) · <code>skribado</code> (writing) · <code>parolado</code> (speech/lecture)' },
            { title: '<code>-aĵ-</code> (Concrete Thing / Product)', body: '<code>skribaĵo</code> (piece of writing) · <code>manĝaĵo</code> (food) · <code>novaĵo</code> (news)' },
            { title: '<code>-an-</code> (Member / Inhabitant)', body: '<code>samideano</code> (fellow Esperantist) · <code>estrarano</code> (board member) · <code>urbano</code> (townsperson) · <code>klubano</code> (club member)' },
            { title: '<code>-ar-</code> (Collective Group)', body: '<strong><code>arbaro</code></strong> (forest / woods) · <strong><code>estraro</code></strong> (board / leadership) · <code>vortaro</code> (dictionary!) · <code>homaro</code> (humanity) · <code>libraro</code> (book collection) · <code>pomarbaro</code> (apple orchard)' },
            { title: '<code>-ĉj- / -nj-</code> (Affectionate Nicknames)', body: '<code>paĉjo</code> (dad) · <code>panjo</code> (mum) · <code>Joĉjo</code> (Johnny) · <code>Manjo</code> (Maggie)' },
            { title: '<code>-ebl-</code> (Possibility: “-able / -ible”)', body: '<code>legebla</code> (legible!) · <code>komprenebla</code> (understandable) · <code>videbla</code> (visible)' },
            { title: '<code>-ec-</code> (Abstract Quality: “-ness / -ity”)', body: '<code>amikeco</code> (friendship) · <code>beleco</code> (beauty) · <code>libereco</code> (freedom)' },
            { title: '<code>-eg-</code> (Augmentative: Huge / Intense)', body: '<code>librego</code> (massive tome) · <code>domego</code> (mansion) · <code>arbarego</code> (vast forest) · <code>ridegi</code> (roar with laughter)' },
            { title: '<code>-ej-</code> (Place Devoted To)', body: '<code>librovendejo</code> (bookshop) · <code>lernejo</code> (school) · <code>eldonejo</code> (publishing house) · <code>bakejo</code> (bakery)' },
            { title: '<code>-em-</code> (Tendency / Inclination)', body: '<code>legema</code> (fond of reading / bookish) · <code>laborema</code> (hardworking) · <code>babilema</code> (chatty)' },
            { title: '<code>-end-</code> (Obligation: “Must Be Done”)', body: '<code>legenda</code> (required reading) · <code>pagenda</code> (due for payment) · <code>farinda vs farenda</code>' },
            { title: '<code>-er-</code> (Single Grain / Unit)', body: '<code>sablero</code> (grain of sand) · <code>neĝero</code> (snowflake) · <code>monero</code> (coin)' },
            { title: '<code>-estr-</code> (Leader / Head / Chief)', body: '<strong><code>ĉefestro</code></strong> (chief leader / head boss) · <strong><code>estraro</code></strong> (board of directors) · <code>ŝipestro</code> (ship’s captain) · <code>lernejestro</code> (headteacher) · <code>urbestro</code> (mayor)' },
            { title: '<code>-et-</code> (Diminutive: Small / Mild)', body: '<code>libreto</code> (booklet / chapbook!) · <code>arbareto</code> (grove / copse) · <code>rideti</code> (smile) · <code>varmeta</code> (lukewarm)' },
            { title: '<code>-id-</code> (Offspring / Descendant)', body: '<code>katido</code> (kitten) · <code>hundido</code> (puppy) · <code>reĝido</code> (prince)' },
            { title: '<code>-ig-</code> (Causative: “Make / Cause To”)', body: '<code>publikigi</code> (make public / publish) · <code>beligi</code> (beautify) · <code>purigi</code> (clean)' },
            { title: '<code>-iĝ-</code> (Inchoative: “Become”)', body: '<code>ekmalfermiĝis</code> (suddenly swung open) · <code>ruĝiĝi</code> (blush) · <code>edziĝi</code> (get married)' },
            { title: '<code>-il-</code> (Tool / Instrument)', body: '<code>skribilo</code> (pen) · <code>tranĉilo</code> (knife) · <code>ŝlosilo</code> (key) · <code>komputilo</code> (computer)' },
            { title: '<code>-in-</code> (Feminine)', body: '<code>verkistino</code> (female author) · <code>patrino</code> (mother) · <code>reĝino</code> (queen)' },
            { title: '<code>-ind-</code> (Worthy Of)', body: '<code>leginda</code> (worth reading!) · <code>laŭdinda</code> (praiseworthy) · <code>vidindaĵo</code> (sight worth seeing)' },
            { title: '<code>-ing-</code> (Holder / Socket / Sheath)', body: '<code>kandelingo</code> (candlestick) · <code>glavingo</code> (scabbard) · <code>plumingo</code> (penholder)' },
            { title: '<code>-ism-</code> (Doctrine / System / Movement)', body: '<code>esperantismo</code> (Esperantism) · <code>humanismo</code> (humanism) · <code>realismo</code> (realism)' },
            { title: '<code>-ist-</code> (Profession / Habitual Adherent)', body: '<code>verkisto</code> (author) · <code>tradukisto</code> (translator) · <code>presisto</code> (printer) · <code>arbaristo</code> (forester) · <code>esperantisto</code>' },
            { title: '<code>-obl- / -on- / -op-</code> (Multiples · Fractions · Groups)', body: '<code>duobla</code> (double) · <code>duono</code> (half) · <code>triope</code> (in a group of three)' },
            { title: '<code>-uj- / -i-</code> (Container · Fruit Tree · Country)', body: '<code>inkujo</code> (inkwell) · <code>pomujo</code> (apple tree) · <code>Esperantujo</code> · <code>Anglujo / Anglio</code> (England)' },
            { title: '<code>-ul-</code> (Person Characterised By)', body: '<code>junulo</code> (young person) · <code>saĝulo</code> (wise person) · <code>denaskulo</code> (native Esperanto speaker!)' },
            { title: '<code>-um-</code> (Flexible / Idiomatic Suffix)', body: '<code>brakumi</code> (hug) · <code>kolumo</code> (collar) · <code>foliumi</code> (leaf/flip through a book!) · <code>plenumi</code> (fulfil)' },
          ], true)}
        </div>

        <div class="mini-card help-card">
          <h3><em>Vortaroj</em> — What the Word Means &amp; From the 1887 <em>Unua Libro</em> to Wells (2010)</h3>
          <p class="help-p">The word <strong><em>vortaro</em></strong> (plural: <strong><em>vortaroj</em></strong>) is a textbook showcase of Esperanto’s logical beauty: <strong><code>vort-</code></strong> (word) + <strong><code>-ar-</code></strong> (collective group of things) + <strong><code>-o</code></strong> (noun) = literally <strong>“a collection of words”</strong> — i.e., a <em>dictionary</em>!</p>
          ${kvList([
            { title: '1887 · L. L. Zamenhof’s <em>Unua Libro</em> Vortaro', badge: '★ Built into Studio', badgeClass: 'clean', body: 'The original ~920 foundational roots printed on a fold-out sheet inside Zamenhof’s 1887 Warsaw booklet — proving that an entire expressive language could fit in a coat pocket. <strong>All ~920+ original 1887 roots are seeded in Ebookbuild Studio’s SQLite <code>esperanto_vortaro</code> table with the green <code>★ Unua Libro (1887)</code> badge!</strong>' },
            { title: '1894 / 1905 · <em>Universala Vortaro</em> (Fundamento de Esperanto)', badge: 'Official Core', body: 'Zamenhof’s five-language canonical root dictionary (French, English, German, Russian, Polish), ratified at the 1905 Boulogne-sur-Mer Congress as the untouchable linguistic bedrock of Esperanto.' },
            { title: '1930 → 2020 · <em>Plena Vortaro (PV)</em> &amp; <em>Plena Ilustrita Vortaro (PIV / vortaro.net)</em>', badge: 'Monolingual Authority', badgeClass: 'clean', body: 'Published by SAT (<em>Sennacieca Asocio Tutmonda</em>), <strong>PIV</strong> is Esperanto’s equivalent of the <em>Oxford English Dictionary</em> — tens of thousands of definitions, literary citations, scientific terms, and free online lookup at <code>vortaro.net</code>.' },
            { title: '1969 → 2010 · <em>John C. Wells’s Vortaro</em> (<em>English–Esperanto–English Dictionary</em>, Mondial 2010)', badge: '★ Modern EN↔EO Gold Standard', badgeClass: 'clean', body: 'Compiled by eminent British phonetician <strong>Prof. John C. Wells</strong> (University College London) and massively updated &amp; expanded in the landmark <strong>2010 Mondial edition</strong>. Indispensable for English-speaking authors and translators for its clear modern idioms, British/American nuances, and crisp usage guidance.' },
            { title: 'Digital Open Lexicons · <em>Reta Vortaro</em> &amp; <em>Vikivortaro</em>', badge: 'Open Source', body: '<strong>Reta Vortaro</strong> (<code>reta-vortaro.de</code>, XML/GPL multilingual dictionary with cross-links into dozens of languages) and <strong>Vikivortaro</strong> (Esperanto Wiktionary) provide living, community-maintained definitions alongside <strong>Tekstaro de Esperanto</strong> (<code>tekstaro.com</code>) for checking real literary usage.' },
          ])}
        </div>

        <div class="mini-card help-card">
          <h3>Well-Known Works in Esperanto — Original, Learning &amp; Rich Literary Translations</h3>
          <div class="help-grid-3">
            <div class="help-step-box">
              <strong>Original Literature &amp; Learning Classics</strong>
              <ul class="help-list">
                <li><strong>Tim Owen</strong> (with Judith Meyer) — <em>Complete Esperanto</em> (Teach Yourself) &amp; <em>Enjoy Esperanto</em> — the modern gold-standard English courses</li>
                <li><strong>Claude Piron</strong> — <em>Gerda Malaperis!</em> (beloved graded learner mystery novella!) &amp; <em>La Bona Lingvo</em></li>
                <li><strong>William Auld</strong> — <em>La Infana Raso</em> (1956, epic poem nominated for the Nobel Prize in Literature)</li>
                <li><strong>Kálmán Kalocsay</strong> — <em>Streĉita Kordo</em> &amp; <em>Parnasa Gvidlibro</em> (Budapest School)</li>
                <li><strong>Julio Baghy</strong> — <em>Viktimoj</em> &amp; <em>Hura!</em></li>
                <li><strong>Raymond Schwartz</strong> — <em>Kiel Akvo de l’ Rivero</em> (1963 classic novel)</li>
                <li><strong>Marjorie Boulton</strong> — <em>Zamenhof: Creator of Esperanto</em>, poetry &amp; short stories</li>
                <li><strong>Sten Johansson</strong> — <em>Dis!</em>, <em>Marina</em>, <em>Skabio</em> (modern novelist &amp; OLE curator)</li>
                <li><strong>Cezaro Rossetti</strong> — <em>Kredu min, sinjorino!</em> (1950 — witty, page-turning picaresque classic and one of the most beloved original Esperanto novels!)</li>
                <li><strong>Baldur Ragnarsson</strong> — Acclaimed Icelandic Esperanto poet (<em>Ŝtupoj sen nomo</em>, <em>Esploroj</em>), nominated for the Nobel Prize in Literature</li>
                <li><strong>Heinrich August Luyken</strong> — <em>Paŭlo Debenham</em> &amp; <em>Stranga Heredaĵo</em> (pioneering early 20th-century Esperanto novelist)</li>
                <li><strong>Edith Alleyne Sinnotte</strong> — <em>Lilio</em> (1918, BEA London) — the first original Esperanto novel written by a woman and the first Australian Esperanto novel!</li>
                <li><strong>Henri Vallienne</strong> — <em>Kastelo de Prelongo</em> (1907 — the very first full-length original Esperanto novel!) &amp; <em>Ĉu li?</em> (1908 — gripping courtroom thriller, PD)</li>
                <li><strong>Sándor Szathmári</strong> — <em>Vojaĝo al Kazohinio</em> (1958 — brilliant Swiftian dystopian satire contrasting hyper-rational Hins with chaotic Behins)</li>
                <li><strong>Anna Löwenstein</strong> — <em>La Ŝtona Urbo</em> (1999 — acclaimed historical epic following a Celtic woman enslaved in 1st-century Roman Britain and Rome)</li>
                <li><strong>Jean Forge</strong> (<em>Abismoj</em>, <em>Saltego trans jarmiloj</em>) · <strong>Tibor Sekelj</strong> (<em>Kumeŭaŭa, la filo de la ĝangalo</em>) · <strong>Stellan Engholm</strong> (<em>Al Torento</em>)</li>
                <li><strong>Spomenka Štimec</strong> (<em>Ombro sur interna pejzaĝo</em>) &amp; <strong>Trevor Steele</strong> (<em>Sed nur fragmento</em>)</li>
              </ul>
            </div>
            <div class="help-step-box">
              <strong>Landmark Translations into Esperanto</strong>
              <ul class="help-list">
                <li><strong>Eliza Orzeszkowa — <em>Marta</em> (tr. L. L. Zamenhof, 1910)</strong>: One of Zamenhof’s crowning prose translations — a deeply moving Polish social novel about a widowed mother’s fight for survival and dignity in 19th-century Warsaw, famously translated into Japanese via Zamenhof’s Esperanto edition!</li>
                <li><strong>Bolesław Prus — <em>La Faraono</em> (tr. Kazimierz Bein / “Kabe”, 1907)</strong>: Widely revered as a stylistic benchmark of crystal-clear classical Esperanto prose.</li>
                <li><strong>L. L. Zamenhof</strong> — <em>La Sankta Biblio</em> (Old Testament direct from Hebrew!), Shakespeare’s <em>Hamleto</em>, Gogol’s <em>La Revizoro</em>, Molière’s <em>Georgo Dandin</em>, Schiller’s <em>La Rabistoj</em>, Goethe’s <em>Ifigenio en Taŭrido</em>, Dickens’s <em>La Batalo de l’ Vivo</em>, Andersen’s <em>Fabeloj</em></li>
                <li><strong>William Auld</strong> — J. R. R. Tolkien’s <em>La Mastro de l’ Ringoj</em> (<em>The Lord of the Rings</em>) &amp; <em>La Hobito</em> (with Christopher Gledhill)</li>
                <li><strong>Antoni Grabowski</strong> — Adam Mickiewicz’s <em>Sinjoro Tadeo</em> (<em>Pan Tadeusz</em>)</li>
                <li><strong>Kálmán Kalocsay</strong> — Dante’s <em>Infero</em>, Madách’s <em>La Tragedio de l’ Homo</em>, Baudelaire’s <em>La Floroj de l’ Malbono</em></li>
                <li><strong>World Classics</strong> — <em>La Eta Princo</em> (<em>The Little Prince</em>), <em>La Aventuroj de Alico en Mirlando</em>, <em>Don Kiĥoto</em>, <em>Krimo kaj Puno</em>, George Orwell’s <em>La Besto-Farmo</em> &amp; <em>1984</em>, Homer’s <em>Iliado</em> &amp; <em>Odiseado</em>, and <em>La Kalevala</em></li>
              </ul>
            </div>
          </div>
          <h4 style="margin:14px 0 6px;font-size:12.5px;color:var(--accent)">L. L. Zamenhof’s Own Works — <em>Proverbaro Esperanta</em> (1910), <em>Homaranismo</em> &amp; Original Poems</h4>
          <p class="help-p">Beyond inventing the language, Zamenhof himself was Esperanto’s first great prose stylist, poet, proverb-maker, and moral philosopher — all of his original writings are <strong>100% Public Domain</strong>:</p>
          ${kvList([
            { title: '<em>Proverbaro Esperanta</em> (1910) — 2,630 Esperanto Proverbs', badge: 'Public Domain Classic', badgeClass: 'clean', body: 'Compiled by L. L. Zamenhof from his father Markus Zamenhof’s four-language proverb collection (<em>Frazeologio rusa-pola-franca-germana</em>), giving Esperanto immediate idiomatic richness and rhythm:<br/>• <em>“Guto malgranda, konstante frapante, traboras la monton granitan.”</em> — “A tiny drop, steadily striking, bores through a mountain of granite.”<br/>• <em>“Al ĉiu birdo plaĉas ĝia nesto.”</em> — “Every bird is pleased with its own nest.”<br/>• <em>“Pli bona estas ovo hodiaŭ, ol kokino morgaŭ.”</em> — “Better an egg today than a hen tomorrow.”<br/>• <em>“Ne ŝovu la nazon en fremdan vazon.”</em> — “Don’t poke your nose into a stranger’s pot.”<br/>• <em>“Unu hirundo printempon ne alportas.”</em> — “One swallow does not bring spring.”<br/>• <em>“Kio pasis, ne revenos.”</em> — “What has passed will not return.”' },
            { title: '<em>Homaranismo</em> (“Humanitism”, 1906 / 1913) — Zamenhof’s Universal Ethics', badge: 'Internal Idea (Interna Ideo)', badgeClass: 'clean', body: 'Developed out of his earlier <em>Hilelismo</em> (named after Rabbi Hillel’s Golden Rule), <strong><em>Homaranismo</em></strong> was Zamenhof’s ethical vision of a peaceful, border-transcending human brotherhood where ethnicity, religion, and language never justify hatred. From his 1913 <em>Deklaracio pri Homaranismo</em>:<br/>• <em>“Mi estas homo, kaj la tutan homaron mi rigardas kiel unu familion.”</em> — “I am a human being, and I regard all of humanity as one family.”<br/>• <em>“Ĉiu lando apartenas ne al tiu aŭ alia gento, sed plene egalrajte al ĉiuj ĝiaj loĝantoj.”</em> — “Every country belongs not to this or that tribe, but with fully equal rights to all its inhabitants.”<br/>• From his historic 1905 Boulogne-sur-Mer Congress Speech: <em>“Hodiaŭ inter la gastamaj muroj de Bulonjo-sur-Maro kunvenis ne francoj kun angloj, ne rusoj kun poloj, sed homoj kun homoj.”</em> — “Today within the hospitable walls of Boulogne-sur-Mer there have gathered not French with English, not Russians with Poles, but human beings with human beings.”' },
            { title: 'Zamenhof’s Original Poems (<em>Originala Verkaro</em>, 1887–1917)', badge: 'Mia Penso · Ho, mia kor’', body: '• <strong><em>Mia Penso</em> (1887, in the <em>Unua Libro</em>):</strong> <em>“Sur la kampo for de l’ mondo, antaŭ nokto de somero…”</em> — poignant reflection on the lonely years he spent secretly perfecting Esperanto.<br/>• <strong><em>Ho, mia kor’</em> (1887):</strong> <em>“Ho, mia kor’, ne batu maltrankvile, el mia brusto nun ne saltu for!”</em> (“Oh, my heart, do not beat restlessly, do not leap out of my chest now!”) — written on the eve of publishing Esperanto.<br/>• <strong><em>Preĝo sub la verda standardo</em> (1905):</strong> <em>“Al Vi, ho potenca senkorpa mistero, forto, la mondon reganta…”</em> (“To You, O mighty bodiless mystery, force governing the world…”).' },
          ])}
        </div>

        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">★ <em>Esperantujo</em> — The Stateless Global Esperanto Community, <em>Libroservo</em> &amp; <em>Pasporta Servo</em></h3>
            <span class="lib-val-pill clean">La Verda Stelo · Worldwide Diaspora</span>
          </div>
          <p class="help-p"><em>Esperantujo</em> (literally “Esperanto-Land” or “the container of Esperantists”) is the living stateless community of Esperanto speakers, writers, musicians, families, and bookshops spanning 120+ countries — both online and in bricks-and-mortar libraries, castles, museums, and welcoming homes across Europe and the world!</p>
          ${docFigure('assets/docs/Flag_of_Esperanto.svg', 'Flag of Esperanto (Verda Stelo)', 'The official Esperanto flag (<em>La Verda Flago</em>, adopted at the 1905 Boulogne-sur-Mer Universal Congress): green symbolises hope, the white canton symbolises peace and neutrality, and the five-pointed green star (<em>Verda Stelo</em>) represents the five continents of <em>Esperantujo</em>.', 'Based on Wikimedia Commons (File:Flag_of_Esperanto.svg) · Licence: Public Domain (historic 1905 design).', true, '110px')}
          ${docFigure('assets/docs/Landaj_Asocioj.svg', 'World Map of Esperantujo — UEA National Associations (Landaj Asocioj)', '<em>Esperantujo</em> across the globe (scalable vector SVG — click to zoom in!): <strong>green</strong> = national association affiliated with the Universal Esperanto Association (UEA), <strong>blue</strong> = World Esperanto Youth Organization (TEJO) only, <strong>cyan</strong> = neither.', 'Author: Jordon Kalilich (2020 update by Hogweard) · Source: Wikimedia Commons (File:Landaj Asocioj.svg) · Licence: Public Domain. <button type="button" class="small-btn" data-help-url="https://commons.wikimedia.org/wiki/File:Landaj_Asocioj.svg" style="padding:1px 6px;font-size:10px;margin-left:4px">Commons SVG ↗</button>', true, '320px')}
          ${kvList([
            { title: 'Barlaston, Staffordshire (England) — Esperanto House &amp; Butler Library', badge: 'UK Hub · EAB', badgeClass: 'clean', body: 'Headquarters of the <strong>Esperanto Association of Britain (EAB)</strong>, situated right near Wedgwood in Staffordshire. Home to the extraordinary <strong>Montagu Butler Library</strong> (over 12,000 books, periodicals, and historic archives), weekend immersion courses, and the British <em>Libroservo</em>!' },
            { title: 'Rotterdam (Netherlands) — UEA <em>Centra Oficejo</em> &amp; <em>Libroservo</em>', badge: 'Global HQ', body: 'Historic headquarters of the <strong>Universal Esperanto Association (UEA)</strong> on Nieuwe Binnenweg, housing the Hector Hodler Library and the world’s largest Esperanto <strong><em>Libroservo</em></strong> (<code>katalogo.uea.org</code> — thousands of original &amp; translated books shipped worldwide and sold at bustling bookstalls at every Congress).' },
            { title: 'Vienna (Austria) — <em>Esperantomuzeo</em> (Austrian National Library)', badge: 'UNESCO-Linked Archive', badgeClass: 'clean', body: 'Located inside the stunning Baroque <strong>Palais Mollard</strong> in central Vienna: a permanent public museum and the world’s largest Planned Languages Collection.' },
            { title: 'Grésillon (France) — <em>Kastelo Greziljono</em>', badge: 'Esperanto Château', body: 'A genuine 18th-century French château in the Loire Valley owned by Esperantists since 1951 — hosting summer cultural festivals, theatre, choir weeks, and language courses.' },
            { title: 'Herzberg am Harz (Germany) — <em>Die Esperanto-Stadt</em>', badge: 'Official Esperanto City', body: 'Officially designated “The Esperanto City” by its town council, complete with bilingual signs, the Interkultura Centro Herzberg (ICH), Esperanto-themed streets, and international training courses.' },
            { title: 'Białystok (Poland) &amp; La Chaux-de-Fonds (Switzerland)', badge: 'Birthplace &amp; CDELI', body: '<strong>Centrum im. Ludwika Zamenhofa</strong> in Zamenhof’s birthplace Białystok, and <strong>CDELI</strong> in La Chaux-de-Fonds (one of Europe’s premier interlinguistics research libraries).' },
            { title: 'Malta! — <em>Malta Esperanto-Societo</em>', badge: 'Mediterranean Community', badgeClass: 'clean', body: 'Even sunny <strong>Malta</strong> has a proud, welcoming Esperanto tradition via the <strong>Malta Esperanto-Societo</strong> — hosting courses, <em>Zamenhof-Tago</em> celebrations, Mediterranean meetups, and warm island hospitality for travelling <em>samideanoj</em>!' },
            { title: '<em>Pasporta Servo</em> (Worldwide Hospitality Network since 1974)', badge: 'Free Hosting · 80+ Countries', badgeClass: 'clean', body: 'Long before Couchsurfing or Airbnb existed, TEJO launched <strong><em>Pasporta Servo</em></strong> (<code>pasportaservo.org</code>): a global network of Esperanto hosts offering <strong>free lodging</strong> to visiting travellers — with one joyful rule: you speak Esperanto together!' },
            { title: '<em>Libroservo</em> (The Esperanto Book Service Ecosystem)', badge: 'Publishing Lifeline', body: 'Alongside UEA’s Rotterdam <em>Libroservo</em>, national book services — including <strong>EAB Libroservo</strong> (UK), <strong>FEL Retbutiko</strong> (Antwerp), <strong>Mondial</strong> (New York), and <strong>KAVA-PECH</strong> (Czechia) — form the dedicated distribution backbone connecting Esperanto micropublishers directly to collectors.' },
          ])}
        </div>

        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">🎵 <em>La Espero</em> (1891 / 1909) — Lyrics, Public-Domain Musical Score &amp; Audio Player</h3>
            <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
              <button type="button" class="small-btn btn-primary" id="btn-play-la-espero" title="Play Félicien Menu de Ménil's 1909 march melody offline via Web Audio">▶ Play La Espero Melody</button>
              <button type="button" class="small-btn" data-help-url="https://commons.wikimedia.org/wiki/Category:La_Espero" title="Open Wikimedia Commons full sheet music & choral recordings">Commons Score &amp; OGG ↗</button>
            </div>
          </div>
          <p class="help-p">Written by <strong>Dr. L. L. Zamenhof</strong> and set to a stirring march melody by French composer <strong>Félicien Menu de Ménil (1909, Public Domain)</strong>, <strong><em>La Espero</em></strong> (“The Hope”) is the traditional anthem of <em>Esperantujo</em>. Click <strong>▶ Play La Espero Melody</strong> above to hear the opening march theme synthesised 100% offline:</p>
          <div style="background:#FAF8F2;color:#1A1A1A;border:1px solid var(--border-strong);border-radius:6px;padding:10px 14px;margin:8px 0 12px;overflow-x:auto">
            <div style="font-size:11px;font-weight:700;margin-bottom:4px;display:flex;justify-content:space-between">
              <span>La Espero — Opening Vocal Melody (F. Menu de Ménil, 1909 · C Major · Tempo di Marcia)</span>
              <span style="opacity:0.7">Public Domain</span>
            </div>
            <svg viewBox="0 0 760 112" width="100%" style="max-width:740px;display:block;margin:0 auto" aria-label="Sheet music notation for opening bars of La Espero">
              <g stroke="#444" stroke-width="1">
                <line x1="14" y1="22" x2="746" y2="22"/><line x1="14" y1="32" x2="746" y2="32"/>
                <line x1="14" y1="42" x2="746" y2="42"/><line x1="14" y1="52" x2="746" y2="52"/>
                <line x1="14" y1="62" x2="746" y2="62"/>
                <line x1="14" y1="22" x2="14" y2="62" stroke-width="2"/>
                <line x1="210" y1="22" x2="210" y2="62"/>
                <line x1="392" y1="22" x2="392" y2="62"/>
                <line x1="572" y1="22" x2="572" y2="62"/>
                <line x1="742" y1="22" x2="742" y2="62"/><line x1="746" y1="22" x2="746" y2="62" stroke-width="2.5"/>
              </g>
              <text x="20" y="56" font-size="38" font-family="serif" fill="#111">𝄞</text>
              <text x="50" y="40" font-size="16" font-weight="bold" font-family="serif" fill="#111">4</text>
              <text x="50" y="58" font-size="16" font-weight="bold" font-family="serif" fill="#111">4</text>
              <!-- Bar 1: G4 C5 E5 G5 ("En la mon-don") -->
              <g fill="#111" stroke="#111" stroke-width="1.4">
                <ellipse cx="86" cy="52" rx="5.5" ry="4" transform="rotate(-18 86 52)"/><line x1="91" y1="52" x2="91" y2="20"/>
                <ellipse cx="122" cy="37" rx="5.5" ry="4" transform="rotate(-18 122 37)"/><line x1="117" y1="37" x2="117" y2="68"/>
                <ellipse cx="156" cy="27" rx="5.5" ry="4" transform="rotate(-18 156 27)"/><line x1="151" y1="27" x2="151" y2="58"/>
                <ellipse cx="188" cy="17" rx="5.5" ry="4" transform="rotate(-18 188 17)"/><line x1="183" y1="17" x2="183" y2="48"/>
              </g>
              <!-- Bar 2: F5 E5 D5 C5 ("ve-nis no-va") -->
              <g fill="#111" stroke="#111" stroke-width="1.4">
                <ellipse cx="234" cy="22" rx="5.5" ry="4" transform="rotate(-18 234 22)"/><line x1="229" y1="22" x2="229" y2="54"/>
                <ellipse cx="274" cy="27" rx="5.5" ry="4" transform="rotate(-18 274 27)"/><line x1="269" y1="27" x2="269" y2="58"/>
                <ellipse cx="314" cy="32" rx="5.5" ry="4" transform="rotate(-18 314 32)"/><line x1="309" y1="32" x2="309" y2="63"/>
                <ellipse cx="354" cy="37" rx="5.5" ry="4" transform="rotate(-18 354 37)"/><line x1="349" y1="37" x2="349" y2="68"/>
              </g>
              <!-- Bar 3: D5 (half) G4 (half) ("sen-to,") -->
              <g fill="none" stroke="#111" stroke-width="1.6">
                <ellipse cx="424" cy="32" rx="5.8" ry="4.2" transform="rotate(-18 424 32)"/><line x1="418" y1="32" x2="418" y2="64"/>
                <ellipse cx="504" cy="52" rx="5.8" ry="4.2" transform="rotate(-18 504 52)"/><line x1="510" y1="52" x2="510" y2="20"/>
              </g>
              <!-- Bar 4: A4 B4 C5 D5 ("tra la mon-do") -->
              <g fill="#111" stroke="#111" stroke-width="1.4">
                <ellipse cx="596" cy="47" rx="5.5" ry="4" transform="rotate(-18 596 47)"/><line x1="601" y1="47" x2="601" y2="16"/>
                <ellipse cx="634" cy="42" rx="5.5" ry="4" transform="rotate(-18 634 42)"/><line x1="629" y1="42" x2="629" y2="70"/>
                <ellipse cx="672" cy="37" rx="5.5" ry="4" transform="rotate(-18 672 37)"/><line x1="667" y1="37" x2="667" y2="68"/>
                <ellipse cx="710" cy="32" rx="5.5" ry="4" transform="rotate(-18 710 32)"/><line x1="705" y1="32" x2="705" y2="63"/>
              </g>
              <g font-size="12" font-family="Georgia, serif" fill="#222" text-anchor="middle">
                <text x="86" y="92">En</text><text x="122" y="92">la</text><text x="156" y="92">mon-</text><text x="188" y="92">don</text>
                <text x="234" y="92">ve-</text><text x="274" y="92">nis</text><text x="314" y="92">no-</text><text x="354" y="92">va</text>
                <text x="424" y="92">sen-</text><text x="504" y="92">to,</text>
                <text x="596" y="92">tra</text><text x="634" y="92">la</text><text x="672" y="92">mon-</text><text x="710" y="92">do…</text>
              </g>
            </svg>
          </div>
          <div class="poem-parallel">
            <div class="poem-col">
              <div class="poem-col-head">Esperanto Original (L. L. Zamenhof)</div>
              <p class="poem-stanza" lang="eo">
                <span class="poem-line"><em>En la mondon venis nova sento,</em></span>
                <span class="poem-line"><em>tra la mondo iras forta voko;</em></span>
                <span class="poem-line"><em>per flugiloj de facila vento</em></span>
                <span class="poem-line"><em>nun de loko flugu ĝi al loko.</em></span>
              </p>
              <p class="poem-stanza" lang="eo">
                <span class="poem-line"><em>Ne al glavo sangon soifanta</em></span>
                <span class="poem-line"><em>ĝi la homan tiras familion:</em></span>
                <span class="poem-line"><em>al la mond’ eterne militanta</em></span>
                <span class="poem-line"><em>ĝi promesas sanktan harmonion.</em></span>
              </p>
              <p class="poem-stanza" lang="eo">
                <span class="poem-line"><em>Sub la sankta signo de l’ espero</em></span>
                <span class="poem-line"><em>kolektiĝas pacaj batalantoj,</em></span>
                <span class="poem-line"><em>kaj rapide kreskas la afero</em></span>
                <span class="poem-line"><em>per laboro de la esperantoj.</em></span>
              </p>
              <p class="poem-stanza" lang="eo">
                <span class="poem-line"><em>Forte staras muroj de miljaroj</em></span>
                <span class="poem-line"><em>inter la popoloj dividitaj;</em></span>
                <span class="poem-line"><em>sed dissaltos la obstinaj baroj,</em></span>
                <span class="poem-line"><em>per la sankta amo disbatitaj.</em></span>
              </p>
            </div>
            <div class="poem-col">
              <div class="poem-col-head">English Translation</div>
              <p class="poem-stanza">
                <span class="poem-line">Into the world has come a new feeling,</span>
                <span class="poem-line">Through the world goes a mighty call;</span>
                <span class="poem-line">On wings of a gentle wind</span>
                <span class="poem-line">Now let it fly from place to place.</span>
              </p>
              <p class="poem-stanza">
                <span class="poem-line">Not to the sword thirsting for blood</span>
                <span class="poem-line">Does it draw the human family:</span>
                <span class="poem-line">To the world eternally at war</span>
                <span class="poem-line">It promises a sacred harmony.</span>
              </p>
              <p class="poem-stanza">
                <span class="poem-line">Beneath the sacred sign of hope</span>
                <span class="poem-line">Gather peaceful fighters,</span>
                <span class="poem-line">And swiftly grows the cause</span>
                <span class="poem-line">Through the labour of the hopeful.</span>
              </p>
              <p class="poem-stanza">
                <span class="poem-line">Strongly stand walls of millennia</span>
                <span class="poem-line">Between the divided peoples;</span>
                <span class="poem-line">Yet the stubborn barriers shall shatter,</span>
                <span class="poem-line">Smashed apart by sacred love.</span>
              </p>
            </div>
          </div>
          ${callout('best', 'Learning Esperanto Online &amp; Agglutination Bridge', 'Just like <strong>Turkish</strong> (and Hungarian/Japanese), Esperanto is cleanly <strong>agglutinative</strong> — stacking transparent, unchanging morphemes like Lego bricks (<code>mal-san-ul-ej-o</code> = hospital; <code>ĉef-estr-ar-o</code> = chief executive board; <code>pom-arb-ar-o</code> = apple orchard!).<br/><strong>Top Free Online Learning &amp; Community Hubs:</strong><br/>• <strong>Duolingo</strong> (<code>duolingo.com</code> — fast gamified English→Esperanto, Spanish→Esperanto &amp; French→Esperanto courses that brought hundreds of thousands of new learners into <em>Esperantujo</em>!).<br/>• <strong>lernu.net</strong> (<code>lernu.net</code> — the flagship free multilingual Esperanto academy with full graded story course <em>La teorio Nakamura</em>, grammar reference, dictionary &amp; forums).<br/>• <strong>Facebook Groups &amp; Social Communities</strong> — vibrant active groups including <em>Esperanto</em>, <em>Duolingo Esperanto Learners</em>, and regional groups like <em>Esperanto Association of Britain</em> for daily conversation, book recommendations, and Congress meetups! <button type="button" class="small-btn" data-help-jump="lang-turkish" style="margin-left:4px">Compare with Turkish Agglutination →</button>')}
        </div>

        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">⚠️ Threats to Esperanto — Aging Demographics, House Clearances &amp; Archival Preservation</h3>
            <span class="lib-val-pill warn">Cultural Heritage at Risk</span>
          </div>
          <p class="help-p">Esperanto has survived banning by both Hitler and Stalin, two World Wars, and a century of indifference from major commercial publishers — yet in the 21<sup>st</sup> century it faces a quieter, deeply urgent crisis that every independent Esperanto publisher and archivist needs to confront:</p>
          ${callout('warn', 'Historical Documentation — Totalitarian Persecution of Esperanto (Nazi Germany &amp; Stalinist USSR)', 'Esperanto’s ideal of international human brotherhood made it a target of both 20th-century totalitarian regimes — documented extensively in Ulrich Lins’s landmark history <strong><em>La Danĝera Lingvo</em></strong> (<em>The Dangerous Language</em>):<br/><br/>• <strong>Nazi Germany &amp; <em>Mein Kampf</em> (1925):</strong> Because L. L. Zamenhof was Jewish, Adolf Hitler explicitly singled out Esperanto in <em>Mein Kampf</em> (Vol. I, Ch. XI, 1925, historical documentary quote): <em>“As long as the Jew has not become the master of the other peoples, he must speak their languages whether he likes it or not; but as soon as they became his slaves, they would all have to learn a universal language (Esperanto, for instance!), so that by this additional means the Jews could more easily dominate them.”</em> After seizing power, the Third Reich banned Esperanto in schools (1935), dissolved the German Esperanto Association (1936), and murdered all three of L. L. Zamenhof’s children — <strong>Adam</strong> (shot in Palmiry, 1940), <strong>Zofia</strong>, and <strong>Lidia</strong> (both murdered at Treblinka, 1942) — in the Holocaust.<br/>• <strong>Stalin’s Great Purge (1937–1938):</strong> Initially promoted in the early Soviet Union, Esperanto was denounced under Stalin as “the language of spies” because Esperantists corresponded directly with foreigners — thousands of Soviet Esperantists, including leaders of the Soviet Esperanto Union (SEU), were arrested, sent to the Gulag, or executed.')}
          ${kvList([
            { title: 'Aging Traditional Membership &amp; Shrinking Local Clubs', badge: 'Demographic Shift', badgeClass: 'warn', body: 'While hundreds of thousands of younger learners discover Esperanto online via <em>lernu!</em>, Duolingo, Telegram, and Discord, the historic backbone of physical Esperanto publishing — local town clubs, national association memberships, and physical <em>Libroservo</em> subscribers — skews heavily elderly. As long-time members pass away, club libraries close and print runs shrink further.' },
            { title: 'House Clearances — The Silent Loss of Irreplaceable Libraries', badge: 'Critical Threat', badgeClass: 'warn', body: 'One of the single greatest unrecorded losses in Esperanto history happens quietly every week during <strong>house clearances</strong>. When a lifelong Esperantist passes away, grieving relatives or probate clearance firms who do not recognise the language frequently assume shelves of yellowing booklets, small-run 1920s–1980s novels, club gazettes, Congress programmes, and handwritten correspondence are worthless foreign paperbacks — and send entire lifetime collections straight to landfill or pulp. Once a 300-copy print run vanishes into a skip, it is gone forever.' },
            { title: 'Small Print Runs, Acid Paper &amp; Digital Link Rot', badge: 'Double Fragility', body: 'Most original Esperanto books were printed in tiny runs of 200 to 1,500 copies on acidic mid-20th-century paper that is now brittle and browning. Meanwhile, early 1990s–2000s Esperanto web portals, personal sites, and digital magazines disappear silently every year to expired domains and link rot.' },
            { title: 'How to Rescue &amp; Preserve Esperanto Works (Before It Is Too Late)', badge: '★ Archival Action Plan', badgeClass: 'clean', body: '• <strong>Leave clear instructions in your will or bookshelf note</strong>: tell relatives <em>never</em> to bin Esperanto books — list direct contacts for the <strong>EAB Montagu Butler Library (Barlaston, UK)</strong>, <strong>CDELI (Switzerland)</strong>, <strong>Esperantomuzeo (Vienna)</strong>, or your national <em>Landa Asocio</em>.<br/>• <strong>Digitise fragile &amp; public-domain editions into clean, DRM-free EPUB 3</strong>: scan with Ebookbuild Studio’s OCR &amp; Esperanto Proofing engine, preserve authentic Unicode <em>ĉapeloj</em> (<code>ĉ ĝ ĥ ĵ ŝ ŭ</code>), embed proper <code>xml:lang="eo"</code> metadata, and mirror to open repositories like <strong>Bitoteko</strong> (<code>bitoteko.esperanto.es</code>), <strong>Vikifontaro</strong>, <strong>Project Gutenberg</strong>, and the <strong>Internet Archive</strong>.<br/>• <strong>Never lock Esperanto books behind proprietary DRM</strong>: durable, open XHTML/EPUB 3 files ensure that a novel published in 1918 or 2026 remains readable by <em>samideanoj</em> a hundred years from now!' },
          ])}
          ${callout('best', 'Why Archival E-Book Craft Matters in Esperantujo', 'Every clean, well-proofed, DRM-free Esperanto EPUB you build — whether rescuing a forgotten 1910s classic like Edith Alleyne Sinnotte’s <em>Lilio</em> (1918) or publishing a brand-new original work — acts as a permanent lifeboat against house clearances, crumbling paper, and storefront lock-in.')}
        </div>

        <div class="mini-card help-card">
          <h3>Publishing Esperanto E-Books: Google Play Books vs. Kindle + <em>Kongresoj</em>, <em>Vikipedio</em> &amp; OLE</h3>
          ${callout('warn', 'Amazon Kindle / KDP Rejects <code>xml:lang="eo"</code> — Use Google Play Books!', '<strong>Critical Storefront Reality:</strong> Amazon KDP enforces a closed whitelist of supported languages, and <strong>Kindle Previewer actively rejects EPUBs whose <code>&lt;dc:language&gt;</code> is set to <code>eo</code></strong>!<br/><br/>By contrast, <strong>Google Play Books is a paradise for Esperanto publishers</strong>: Google does <strong>not</strong> restrict e-books to an approved language whitelist, accepts valid <code>&lt;dc:language&gt;eo&lt;/dc:language&gt;</code> EPUB 3 files globally, and <strong>both Google’s flagship bundled fonts — Literata (serif) and Roboto (sans-serif), both bundled offline inside Ebookbuild Studio! — have complete, razor-sharp support for every Esperanto <em>ĉapelo</em> (<code>ĉ ĝ ĥ ĵ ŝ</code>) and <em>hoko</em> (<code>ŭ</code>) character!</strong> Pair Google Play Books with <strong>Kobo Writing Life</strong>, direct DRM-free sales, <strong>Mondial</strong>, and the <strong>UEA / EAB Libroservoj</strong>.')}
          <ul class="help-list">
            <li><strong><em>Kongresoj</em> (International Gatherings)</strong>: Flagship events include the annual <strong>Universala Kongreso (UK)</strong> running since Boulogne-sur-Mer (1905), youth congress <strong>IJK</strong> (TEJO), <strong>JES</strong> (<em>Junulara E-Semajno</em>), <strong>SES</strong> (<em>Somera Esperanto-Studado</em>), <strong>NASK</strong> (North American Summer Courses), and national gatherings like the <strong>Brita Kongreso de Esperanto</strong> — vibrant book fairs and literary launches happen at every UK!</li>
            <li><strong>Music &amp; Periodicals in <em>Esperantujo</em></strong>: Native speakers raised in Esperanto families (<em>denaskuloj</em>), independent label <strong>Vinilkosmo</strong> (Persone, Dolchamar, Kajto, JoMo, La Perdita Generacio), and leading journals (<strong><em>Beletra Almanako</em></strong>, <strong><em>Monato</em></strong>, <strong><em>Libera Folio</em></strong>, <strong><em>La Ondo de Esperanto</em></strong>).</li>
            <li><strong><em>Vikipedio</em> (Esperanto Wikipedia — <code>eo.wikipedia.org</code>)</strong>: With 360,000+ articles, <em>Vikipedio</em> is one of the world’s largest and most active Wikipedias, serving as a vital hub for cross-cultural translation alongside <strong>Vikifontaro</strong> (Esperanto Wikisource) and <strong>Vikivortaro</strong>.</li>
            <li><strong>OLE — <em>Originala Literaturo Esperanta</em> by Sten Johansson</strong> (<code>esperanto.net/literaturo/</code>): The indispensable online bibliography, author directory, and critical review portal covering original Esperanto novels, novellas, poetry, and drama.</li>
            <li><strong>Essential Reference Sites</strong>: <strong>PMEG</strong> (<code>bertilow.com/pmeg/</code>, Bertilo Wennergren’s authoritative grammar), <strong>PIV / Vortaro.net</strong> (<code>vortaro.net</code>), <strong>Reta Vortaro</strong> (<code>reta-vortaro.de</code>), <strong>Tekstaro de Esperanto</strong> (<code>tekstaro.com</code>), and <strong>Project Gutenberg Esperanto</strong>.</li>
          </ul>
        </div>

        <div class="mini-card help-card">
          <h3>Notable Esperanto Publisher Profiles (Scale, Premises &amp; Reach)</h3>
          <p class="help-p">Esperanto publishing is a classic international micro-niche — small dedicated teams and cultural associations punch far above their headcount through low-overhead POD, direct <em>Libroservo</em> mail order, Congress bookstalls, and Google Play Books:</p>
          ${kvList([
            { title: 'UEA (Universala Esperanto-Asocio) &amp; Libroservo', badge: 'Flagship NGO · ~5–12 Staff + Volunteers', badgeClass: 'clean', body: '<strong>Premises:</strong> Nieuwe Binnenweg 176, Rotterdam (Netherlands) · <strong>Scale:</strong> ~€500k–€1M/yr total association budget; largest global Esperanto book catalogue (4,000+ titles stocked) · <strong>Focus:</strong> Official handbooks, <em>Jarlibro</em>, literature, and worldwide <em>Libroservo</em> fulfilment.' },
            { title: 'Mondial (Ulrich Becker)', badge: 'Leading Commercial Press · 1–3 Staff', badgeClass: 'clean', body: '<strong>Premises:</strong> New York City, USA · <strong>Scale:</strong> Lean independent micropublisher (low-six-figure USD/yr) · <strong>Focus:</strong> Modern Esperanto literary flagship — publishes <em>Beletra Almanako</em>, Prof. John C. Wells’s 2010 <em>English–Esperanto Dictionary</em>, original novels, and global POD + e-book editions.' },
            { title: 'FEL (Flandra Esperanto-Ligo)', badge: 'Regional Powerhouse · ~2–5 Staff', body: '<strong>Premises:</strong> Lange Beeldekensstraat, Antwerp (Belgium) · <strong>Scale:</strong> Small cultural non-profit + vibrant <em>Retbutiko</em> online shop · <strong>Focus:</strong> International news magazine <em>Monato</em>, original fiction (<em>Serio Stafeto</em>), and pioneering Esperanto EPUB/PDF e-books.' },
            { title: 'KAVA-PECH (Petr Chrdle) &amp; Impeto (Moscow)', badge: 'Boutique Literary Presses · 1–4 Staff', body: '<strong>Premises:</strong> Dobřichovice near Prague (KAVA-PECH) &amp; Moscow (Impeto) · <strong>Scale:</strong> Specialist micro-presses · <strong>Focus:</strong> High-craft hardcover translations, historical memoirs, encyclopaedic reference works, and Slavic–Esperanto editions.' },
            { title: 'Esperanto Association of Britain (EAB)', badge: 'UK Charity · 1–3 Staff + Trustees', badgeClass: 'clean', body: '<strong>Premises:</strong> Esperanto House, Station Road, Barlaston, Staffordshire · <strong>Scale:</strong> UK registered charity (~£100k–£250k/yr) · <strong>Focus:</strong> UK <em>Libroservo</em>, learner books, <em>La Brita Esperantisto</em>, and the Montagu Butler Library.' },
          ])}
        </div>

        <div class="mini-card help-card">
          <h3>⚠ Existential Challenges &amp; Archival Urgency in Esperanto Publishing</h3>
          <p class="help-p">Every small-language niche faces real structural headwinds — and in Esperanto’s case, <strong>the race against physical loss is genuinely urgent</strong>:</p>
          ${kvList([
            { title: 'Aging Core Demographic &amp; Shifting Community Habits', badge: 'Demographic Risk', badgeClass: 'warn', body: 'While online learners (Duolingo, Lernu!) continually discover Esperanto, the traditional print-buying, club-attending membership base of national associations and <em>Universala Kongreso</em> bookstall patrons has aged sharply. Without bridging younger digital readers into proper books and EPUBs, demand for serious original literature shrinks.' },
            { title: 'House Clearances, Floods &amp; Irrevocable Loss of Rare Print Runs', badge: 'Archival Emergency!', badgeClass: 'err', body: 'Historic Esperanto books were frequently printed in tiny runs of <strong>300–1,500 copies</strong> on acidic mid-century paper, held mostly in private enthusiasts’ home shelves rather than national legal-deposit libraries. When an elderly Esperantist passes away, families unfamiliar with Esperanto routinely discard priceless shelves during <strong>house clearances</strong> — and fires, floods, or damp basements wipe out the last surviving copies forever.' },
            { title: 'Ghost Books That Are Already Nearly Impossible to Find', badge: 'Case Study: 1970s Kuirlibro', badgeClass: 'warn', body: 'Numerous beloved 20th-century Esperanto titles — from regional club anthologies and early translated novels to practical cultural gems like the <strong>1970s Esperanto <em>kuirlibro</em> (cookbook)</strong> — have become practically impossible to locate even through specialist antiquarian networks or <em>Libroservoj</em>. Once a private shelf vanishes into a skip, nobody can ever verify the text again.' },
            { title: 'Platform Lock-Out (Amazon KDP) &amp; Orphan Works', badge: 'Distribution Friction', body: 'KDP’s rejection of <code>dc:language=eo</code> cuts off the world’s largest e-book storefront, while tracing heirs of mid-20th-century Esperanto authors across dozens of countries creates daunting orphan-works bottlenecks. <strong>The Micropublisher’s Mission:</strong> Scan, proofread, typeset into open DRM-free EPUB 3, deposit metadata in OLE / Vikipedio / Internet Archive, and publish on Google Play Books &amp; Kobo while copies still exist!' },
          ])}
        </div>
      `;

    case 'niche-christianity':
      return `
        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">13 · Niche: Christianity — Bible 101, Top 8 Translations, Scripture Cake &amp; Publishers</h3>
            <button type="button" class="small-btn" data-help-act="web-bible">📜 Open Scripture Panel</button>
          </div>
          <p class="help-p">Publishing Christian theology, liturgical editions, devotionals, apologetics, or scripture-quoting works requires careful attention to textual history, translation copyright, and clean verse typography (see also <strong><em>The 1-Hour Bible</em></strong> in Chapter 27 for a rapid big-picture grounding in the biblical arc).</p>
          <ul class="help-list">
            <li><strong>Textual Origins</strong>: The Old Testament rests primarily on the Hebrew <em>Masoretic Text</em> (Leningrad &amp; Aleppo Codices), illuminated by the <em>Dead Sea Scrolls</em> (Qumran) and the ancient Greek <em>Septuagint (LXX)</em>. The New Testament rests on thousands of Koine Greek manuscripts edited in the critical <em>Novum Testamentum Graece</em> (Nestle-Aland / UBS) alongside the traditional <em>Byzantine / Majority Text</em> and <em>Textus Receptus</em>.</li>
            <li><strong>Liturgical &amp; Scripture Typography</strong>: Style chapter/verse numbers cleanly with <code>&lt;sup class="verse-num"&gt;</code>, render the Hebrew Tetragrammaton translation in genuine CSS small caps (<code>&lt;span class="smcp"&gt;Lord&lt;/span&gt;</code>) rather than crude fake all-caps, and test poetic psalms in 6″ Kindle Paperwhite mode so wrapped lines use clean hanging indents.</li>
          </ul>
          <h4 style="margin:12px 0 6px;font-size:12.5px;color:var(--accent)">The 4 Bible Translation Philosophies &amp; Copyright Status</h4>
          ${kvList([
            { title: '1. Formal Equivalence (Word-for-Word)', meta: 'KJV (1611), ASV (1901), NASB, ESV, NKJV, RSV', body: 'Fidelity to original Hebrew/Greek syntax &amp; vocabulary. <strong>ASV 1901</strong> is Public Domain; <strong>ESV / NASB / NKJV</strong> are strictly copyrighted (quotation limits apply!).' },
            { title: '2. Optimal Equivalence', meta: 'CSB (Christian Standard Bible), NET Bible', body: 'Balances original-language structure with natural target-language cadence. Copyrighted (NET offers generous open quotation terms with attribution — verify current licence).' },
            { title: '3. Dynamic Equivalence (Thought-for-Thought)', meta: 'NIV, NLT, GNT, WEB (World English Bible)', body: 'Prioritises natural modern readability. <strong>WEB</strong> is dedicated to the Public Domain (ideal for open EPUBs!); NIV &amp; NLT are strictly copyrighted.' },
            { title: '4. Paraphrase', meta: 'The Message, The Living Bible, J. B. Phillips', body: 'Free contemporary literary retelling. Strictly copyrighted — never quote extended passages without written permission.' },
          ])}
          ${callout('warn', 'UK Indefinite Crown Copyright — King James Bible (KJV) & Book of Common Prayer (BCP)', 'In the United Kingdom (England, Scotland, Wales, and Northern Ireland), the <strong>King James Bible (Authorised Version, 1611)</strong> and the <strong>Book of Common Prayer (1662)</strong> remain protected under <strong>perpetual Crown Copyright</strong> via Royal Letters Patent (administered by Cambridge University Press / King’s Printer), even though both are Public Domain in the United States. Always verify UK clearance before distributing KJV/BCP editions to UK storefronts.')}
        </div>

        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">Top 8 English Bible Translation Profile Cards</h3>
            <button type="button" class="small-btn" data-help-act="web-bible">📜 Open Offline WEB Bible</button>
          </div>
          <p class="help-p">Every major English translation sits at a deliberate point on the spectrum between <strong>Formal Equivalence</strong> (word-for-word) and <strong>Dynamic / Functional Equivalence</strong> (thought-for-thought), drawing on distinct Hebrew/Greek textual bases and strict copyright terms:</p>
          ${kvList([
            { title: '1. KJV — King James Version (Authorised Version)', badge: 'Formal · 1611 (1769 Blayney)', body: '<strong>Publisher:</strong> Crown / Cambridge University Press &amp; Oxford University Press · <strong>Textual Base:</strong> Masoretic Hebrew (OT) &amp; <em>Textus Receptus</em> (NT) · <strong>Style:</strong> Early Modern English cadence that shaped Western literature · <strong>Copyright:</strong> Public Domain in US &amp; most of world; <strong>Perpetual UK Crown Copyright</strong> (Letters Patent).' },
            { title: '2. NIV — New International Version', badge: 'Optimal / Dynamic · 1978 (Rev. 2011)', body: '<strong>Publisher:</strong> Biblica (licence) / Zondervan (US) &amp; Hodder &amp; Stoughton (UK) · <strong>Textual Base:</strong> Critical MT + DSS/LXX (OT) &amp; NA/UBS Critical Greek (NT) · <strong>Style:</strong> Smooth, evangelical global bestseller · <strong>Copyright:</strong> Strictly copyrighted (up to 500 verses free quotation if &lt;25% of work &amp; no whole book).' },
            { title: '3. ESV — English Standard Version', badge: 'Essentially Literal (Formal) · 2001 (Rev. 2016/2025)', body: '<strong>Publisher:</strong> Crossway (Wheaton, IL; revision of 1971 RSV) · <strong>Textual Base:</strong> Critical MT/DSS (OT) &amp; NA28/UBS5 Greek (NT) · <strong>Style:</strong> Crisp literary rhythm favoured in Reformed &amp; study-Bible publishing · <strong>Copyright:</strong> Strictly copyrighted (up to 500 verses free quotation if &lt;25% of text).' },
            { title: '4. NRSVue — New Revised Standard Version Updated Edition', badge: 'Formal Academic · 1989 (NRSVue 2021)', body: '<strong>Publisher:</strong> National Council of Churches / Friendship Press (UK: SPCK/HarperCollins) · <strong>Textual Base:</strong> Latest Dead Sea Scrolls, LXX &amp; critical NA28/SBLGNT · <strong>Style:</strong> Gold standard in universities, seminaries, Anglican &amp; mainline scholarship · <strong>Copyright:</strong> Strictly copyrighted (up to 500 verses; attribution required).' },
            { title: '5. NLT — New Living Translation', badge: 'Dynamic (Thought-for-Thought) · 1996 (Rev. 2015)', body: '<strong>Publisher:</strong> Tyndale House Publishers (Carol Stream, IL) · <strong>Textual Base:</strong> Critical Hebrew &amp; Greek texts translated by 90+ scholars for immediate spoken clarity · <strong>Style:</strong> Warm, natural contemporary English ideal for devotionals &amp; audio · <strong>Copyright:</strong> Strictly copyrighted (up to 500 verses if &lt;25% of work).' },
            { title: '6. CSB — Christian Standard Bible', badge: 'Optimal Equivalence · 2004 HCSB → 2017 CSB (Rev. 2020)', body: '<strong>Publisher:</strong> Holman Bible Publishers / Lifeway (Nashville, TN) · <strong>Textual Base:</strong> Critical Hebrew/Greek balancing literal precision with smooth modern idiom · <strong>Style:</strong> Rapidly growing study &amp; church edition · <strong>Copyright:</strong> Strictly copyrighted (up to 1,000 verses free quotation if &lt;50% of work).' },
            { title: '7. NASB — New American Standard Bible', badge: 'Ultra-Formal · 1971 (1995 &amp; 2020)', body: '<strong>Publisher:</strong> The Lockman Foundation (La Habra, CA) · <strong>Textual Base:</strong> Critical MT &amp; NA28 Greek · <strong>Style:</strong> Prized by Greek/Hebrew exegesis students for tight lexical consistency (italicising supplied English words) · <strong>Copyright:</strong> Strictly copyrighted (up to 500–1,000 verses depending on edition).' },
            { title: '8. WEB — World English Bible (★ Built Into Ebookbuild Studio!)', badge: 'Formal/Modern · 1997–2020+ · PUBLIC DOMAIN', badgeClass: 'clean', body: '<strong>Publisher:</strong> Rainbow Missions / eBible.org (modern update of the 1901 ASV) · <strong>Textual Base:</strong> Masoretic Hebrew (OT) &amp; Majority/Byzantine Greek Text (NT) + full Deuterocanon · <strong>Style:</strong> Clean modern English (“you” instead of “thee/thou”, uses “Yahweh” in OT) · <strong>Copyright:</strong> <strong>100% Dedicated Public Domain worldwide</strong> — quote, embed, or publish entire books royalty-free! All <strong>35,168 verses</strong> ship offline inside Studio’s SQLite DB.' },
          ])}
        </div>

        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">🍰 Bonus Worked Example: Victorian Scripture Cake (Live Yellow Wavy Demo!)</h3>
            <button type="button" class="small-btn" data-help-act="web-bible">📜 Open Scripture Panel</button>
          </div>
          <p class="help-p">Whenever <strong>🟡 Yellow Wavy Scripture Proofing</strong> is enabled (Settings → Proofing), Studio detects every Bible citation in your XHTML/Markdown manuscript, verifies it offline against its <strong>35,168-verse World English Bible (WEB)</strong> SQLite database, and pops up the exact verse on hover (with one-click <em>Insert Inline WEB Quote</em> &amp; <em>Open in Scripture Panel</em>). Test it with a genuine 19th-century <strong>Victorian Scripture Cake</strong> — a spiced fruitcake whose ingredients &amp; method are encoded entirely as Bible verses!</p>

          <h4 style="margin:10px 0 6px;font-size:12.5px;color:var(--accent)">Dry &amp; Wet Ingredients (Decoded Key)</h4>
          ${kvList([
            { title: '4½ cups of 1 Kings 4:22', badge: 'Fine Flour', body: '<em>“Solomon’s provision for one day was thirty cors of <strong>fine flour</strong>…”</em> → 4½ cups (560 g) plain flour' },
            { title: '1½ cups of Judges 5:25', badge: 'Butter', body: '<em>“…she brought him <strong>butter</strong> in a lordly dish.”</em> → 1½ cups (340 g) softened butter' },
            { title: '2 cups of Jeremiah 6:20', badge: 'Sugar (Sweet Cane)', body: '<em>“…and the <strong>sweet cane</strong> from a far country?”</em> → 2 cups (400 g) caster or soft brown sugar' },
            { title: '6 of Isaiah 10:14', badge: 'Eggs', body: '<em>“…and as one gathers <strong>eggs</strong> that are left…”</em> → 6 large eggs, beaten' },
            { title: '1 cup of Judges 4:19', badge: 'Milk', body: '<em>“She opened a container of <strong>milk</strong>, and gave him a drink…”</em> → 1 cup (240 ml) whole milk' },
            { title: '2 tbsp of 1 Samuel 14:25', badge: 'Honey', body: '<em>“…and there was <strong>honey</strong> on the ground.”</em> → 2 tablespoons runny honey' },
            { title: '2 cups of 1 Samuel 30:12', badge: 'Raisins', body: '<em>“…and two clusters of <strong>raisins</strong>…”</em> → 2 cups raisins (or mixed vine fruit)' },
            { title: '2 cups of Nahum 3:12', badge: 'Figs', body: '<em>“…like fig trees with the first-ripe <strong>figs</strong>…”</em> → 2 cups finely chopped dried figs' },
            { title: '1 cup of Numbers 17:8', badge: 'Almonds', body: '<em>“…and bore ripe <strong>almonds</strong>.”</em> → 1 cup chopped blanched almonds' },
            { title: 'A pinch of Leviticus 2:13', badge: 'Salt', body: '<em>“Every offering… you shall season with <strong>salt</strong>.”</em> → ½ tsp fine sea salt' },
            { title: 'Season with 2 Chronicles 9:9', badge: 'Spices', body: '<em>“…and <strong>spices</strong> in great abundance…”</em> → 2 tsp mixed spice, 1 tsp cinnamon, ½ tsp nutmeg' },
            { title: '2 tsp of Amos 4:5', badge: 'Leaven / Baking Powder', body: '<em>“Offer a sacrifice of thanksgiving with <strong>leaven</strong>…”</em> → 2 tsp baking powder' },
          ], true)}

          <h4 style="margin:10px 0 6px;font-size:12.5px;color:var(--accent)">Baking Method</h4>
          <ol class="help-list">
            <li><strong>Cream &amp; Beat (Proverbs 23:14)</strong>: Follow Solomon’s Victorian kitchen joke in <strong>Proverbs 23:14</strong> (<em>“You shall <strong>beat</strong> him with the rod…”</em>) — cream the butter and sugar until pale, then beat in the eggs and honey thoroughly!</li>
            <li><strong>Fold Dry &amp; Fruit</strong>: Sift the flour, salt, spices, and baking powder; fold alternately with the milk, then stir in the raisins, chopped figs, and almonds.</li>
            <li><strong>Bake Low &amp; Slow</strong>: Turn into a lined deep 9-inch (23 cm) tin and bake at <strong>160°C / 325°F (Gas Mark 3)</strong> for <strong>90–105 minutes</strong> until a skewer emerges clean.</li>
          </ol>

          ${codeBlock('Copyable XHTML Demo — Paste Into Any Chapter to See 13 Live Yellow Wavy Underlines!', 'xhtml', `<section id="scripture-cake">
  <h2>Victorian Scripture Cake</h2>
  <ul>
    <li>4½ cups of 1 Kings 4:22 (flour) and 1½ cups of Judges 5:25 (butter)</li>
    <li>2 cups of Jeremiah 6:20 (sugar), 6 of Isaiah 10:14 (eggs), and 1 cup of Judges 4:19 (milk)</li>
    <li>2 tbsp of 1 Samuel 14:25 (honey), 2 cups of 1 Samuel 30:12 (raisins), and 2 cups of Nahum 3:12 (figs)</li>
    <li>1 cup of Numbers 17:8 (almonds), a pinch of Leviticus 2:13 (salt), 2 Chronicles 9:9 (spices), and 2 tsp of Amos 4:5 (leaven)</li>
  </ul>
  <p>Method: Follow Solomon’s advice in Proverbs 23:14 — beat well and bake slowly! (Try changing Judges 5:25 to Judges 5:99 to test Studio’s out-of-range verse error detector.)</p>
</section>`)}
        </div>

        <div class="mini-card help-card">
          <h3>Notable Christian Publisher Profiles (Global Giants to Beloved UK Independents)</h3>
          <p class="help-p">Christian publishing spans billion-dollar Nashville conglomerates down to revered monastic presses in Oxford and Scottish Highland heritage houses (approximate public figures):</p>
          ${kvList([
            { title: 'HarperCollins Christian Publishing (Zondervan &amp; Thomas Nelson)', badge: 'Global Giant · ~600–800 Staff', body: '<strong>Premises:</strong> Nashville, TN &amp; Grand Rapids, MI · <strong>Revenue:</strong> ~$300M+/yr · <strong>Focus:</strong> World’s largest commercial Christian publisher — NIV, NKJV, study Bibles, apologetics, and mainstream trade.' },
            { title: 'Tyndale House Publishers', badge: 'Major Non-Profit · ~250–300 Staff', body: '<strong>Premises:</strong> Carol Stream, Illinois · <strong>Revenue:</strong> ~$100M+/yr · <strong>Focus:</strong> Creator of the NLT Bible, devotionals, Christian fiction, and major philanthropic grant-making.' },
            { title: 'Crossway', badge: 'Mid-Size Ministry · ~100–130 Staff', body: '<strong>Premises:</strong> Wheaton, Illinois · <strong>Revenue:</strong> ~$40M–$60M/yr · <strong>Focus:</strong> Publisher of the ESV Bible, high-craft clothbound editions, and Reformed theology.' },
            { title: 'SPCK Group (incorporating IVP UK &amp; Lion Hudson)', badge: 'UK Flagship Charity · ~70–100 Staff', badgeClass: 'clean', body: '<strong>Premises:</strong> London, UK (founded 1698 — one of Britain’s oldest publishers!) · <strong>Revenue:</strong> ~£8M–£12M/yr · <strong>Focus:</strong> Anglican, ecumenical, biblical commentaries (Tyndale/IVP series), and N. T. Wright.' },
            { title: 'Christian Focus Publications (CFP)', badge: 'Scottish Independent · ~25–35 Staff', badgeClass: 'clean', body: '<strong>Premises:</strong> Geanies House, Fearn, Ross-shire, Scottish Highlands (18th-century country house!) · <strong>Scale:</strong> ~£3M–£5M/yr, 1,200+ active titles in 80+ languages · <strong>Focus:</strong> Reformed &amp; evangelical books across <em>Mentor</em> (academic), <em>Christian Heritage</em> (classics), and <em>CF4Kids</em> (famous children’s biographies).' },
            { title: 'Banner of Truth Trust', badge: 'Heritage Scottish Press · ~20–30 Staff', badgeClass: 'clean', body: '<strong>Premises:</strong> Murrayfield, Edinburgh (UK) &amp; Carlisle, PA (US) · <strong>Scale:</strong> ~£2.5M–£4M/yr · <strong>Focus:</strong> Renowned Smyth-sewn cloth hardbacks preserving Puritan, Reformed, and Martyn Lloyd-Jones classics built to last generations.' },
            { title: 'Anchor Recordings (David Pawson Publishing)', badge: 'Specialist Ministry · ~3–10 Staff', badgeClass: 'clean', body: '<strong>Premises:</strong> UK (associated with David Pawson Teaching Trust) · <strong>Scale:</strong> Lean specialist charitable/independent publisher · <strong>Focus:</strong> Print, e-book, and audio editions of Bible teacher David Pawson’s expositions (<em>Unlocking the Bible</em>, <em>A Commentary on Romans</em>, etc.) with devoted worldwide readership.' },
            { title: 'SLG Press (Community of the Sisters of the Love of God)', badge: 'Monastic Oxford Press · Small Religious Community', badgeClass: 'clean', body: '<strong>Premises:</strong> Convent of the Incarnation, Fairacres, Parker Street, Oxford (founded 1967) · <strong>Scale:</strong> Intimate contemplative micro-press run by Anglican Benedictine-inspired nuns &amp; collaborators · <strong>Focus:</strong> Beloved <em>Fairacres Publications</em> chapbooks, patristics, prayer, silence, Rowan Williams &amp; Sister Wendy Beckett titles, and the <em>Fairacres Chronicle</em> — proof that quiet editorial purity builds a timeless global following.' },
          ])}
        </div>

        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">🇳🇴 Recommended Visit — The Nordic Bible Museum (<em>Nordisk Bibelmuseum</em>), Oslo</h3>
            <span class="lib-val-pill clean">Oslo, Norway · 6,000+ Historic Bibles</span>
          </div>
          <p class="help-p">If you ever travel to Oslo, Norway, make a beeline for the <strong>Nordic Bible Museum (<em>Nordisk Bibelmuseum</em> / Nobimu)</strong> at <em>Nedre Slottsgate 4C</em> in central Oslo — the <strong>only dedicated Bible museum in the Nordic countries</strong>! Founded by collector Rune Arnhoff, this intimate, passionately curated museum houses over <strong>6,000 Bibles</strong> spanning five centuries of bookmaking craft:</p>
          ${kvList([
            { title: '16th-Century Nordic &amp; Reformation Treasures', badge: '1541–1584 Originals', badgeClass: 'clean', body: 'See rare early Nordic printings up close — including Sweden’s landmark <strong>Gustav Vasa Bible (1541)</strong>, Denmark–Norway’s <strong>Christian III Bible (1550)</strong>, Iceland’s <strong>Guðbrandsbiblía (1584)</strong>, and historic Sámi &amp; Norwegian editions that forged the written Nordic languages.' },
            { title: 'Typography, Binding &amp; Miniature Printing Craft', badge: 'Book-Lover’s Heaven', body: 'Highlights include a genuine <strong>Gutenberg Bible facsimile &amp; historic 16th/17th-century KJV / Geneva leaves</strong>, the world’s tiniest micro-printed miniature Bibles, trench Bibles carried by soldiers in WWII, and hands-on exhibits showing how letterpress type, woodcuts, and vellum bindings evolved across Europe.' },
          ])}
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">
            <button type="button" class="small-btn" data-help-url="https://nobimu.no/en/">🏛 Nordic Bible Museum (nobimu.no) ↗</button>
          </div>
        </div>
      `;

    case 'niche-judaism':
      return `
        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">14 · Niche: Judaism — Tanakh, LXX vs. Masoretic, Translation Diffs, Hebrew/Yiddish &amp; Publishers</h3>
            <button type="button" class="small-btn" data-help-act="web-bible">📜 Open Scripture Panel</button>
          </div>
          <ul class="help-list">
            <li><strong>The Tanakh (Hebrew Bible)</strong>: Acronym for its three canonical divisions: <strong>Torah</strong> (The Five Books of Moses — Genesis through Deuteronomy), <strong>Nevi’im</strong> (The Prophets), and <strong>Ketuvim</strong> (The Writings — Psalms, Proverbs, Job, Song of Songs, etc.).</li>
            <li><strong>The Talmud &amp; Zohar</strong>: The central rabbinic legal and narrative compendium, combining the <strong>Mishnah</strong> (codified Oral Law, c. 200 CE) with the <strong>Gemara</strong> (rabbinic commentary and debate) in the authoritative <strong>Babylonian Talmud (<em>Bavli</em>)</strong> and the <strong>Jerusalem Talmud (<em>Yerushalmi</em>)</strong>, alongside the <strong>Zohar</strong> (13th-century Aramaic mystical commentary of <em>Kabbalah</em>).</li>
            <li><strong>Editorial &amp; Typesetting Respect</strong>: Wrap Hebrew/Aramaic phrases in <code>&lt;span xml:lang="he" dir="rtl"&gt;</code>, verify vowel points (<em>niqqud</em>) and <em>Yod</em> spacing in Hyperglot, and honour house conventions for the Divine Name (<em>HaShem</em>, <em>Adonai</em>, <em>G-d</em>, or unvocalised <code>יהוה</code>). The 1917 JPS Tanakh is Public Domain in the US; modern JPS (1985), ArtScroll, and Koren editions are copyrighted.</li>
          </ul>

          <h4 style="margin:12px 0 6px;font-size:12.5px;color:var(--accent)">Septuagint (LXX) vs. Masoretic Text (MT) — Why the Masoretic Became Central After the Fall of Judea</h4>
          ${kvList([
            { title: 'The Septuagint (LXX · 3rd–1st c. BCE, Alexandria)', badge: 'Greek Diaspora Bible', body: 'Translated into Koine Greek by Jewish scholars in Ptolemaic Alexandria for Greek-speaking Jews across the Mediterranean. Preserves an older Hebrew textual family (<em>Vorlage</em>) echoed in several Dead Sea Scrolls, plus books later called Deuterocanon/Apocrypha (Tobit, Judith, Wisdom, Sirach, 1–2 Maccabees). It became the primary Old Testament cited by the New Testament writers and the Eastern Orthodox Church.' },
            { title: 'Consolidation Around the Proto-Masoretic Hebrew After the Fall of Judea (70 CE &amp; 135 CE)', badge: 'Historical Turning Point', badgeClass: 'warn', body: 'Prior to 70 CE, Second Temple Judaism was textually plural (as proven at Qumran!). Following the catastrophic <strong>Fall of Judea</strong> — Rome’s destruction of the Second Temple in <strong>70 CE</strong>, the rabbinic regrouping at <strong>Yavneh (Jamnia)</strong>, and the crushing of the <strong>Bar Kokhba Revolt in 135 CE</strong> — Pharisaic/Rabbinic Judaism standardised exclusively around the consonantal <strong>proto-Masoretic Hebrew text</strong> (preserving Hebrew national &amp; liturgical identity, and distancing synagogue scripture from the Greek LXX adopted by early Christianity and contested in Jewish–Christian polemics). Centuries later (6th–10th c. CE), the <strong>Masoretes</strong> of Tiberias added vowel points (<em>niqqud</em>), cantillation accents (<em>te’amim</em>), and marginal verification notes (<em>Masorah</em>), culminating in the <strong>Aleppo Codex</strong> (c. 930) and <strong>Leningrad Codex</strong> (1008).' },
          ])}

          <h4 style="margin:12px 0 6px;font-size:12.5px;color:var(--accent)">Iconic LXX vs. Masoretic &amp; Translation Differences (Including <em>Tannîn</em>: Dragons vs. Jackals!)</h4>
          ${kvList([
            { title: 'Hebrew <em>tannîn / tannîm</em> (<code>תַּנִּין / תַּנִּים</code>) — “Dragons” vs. “Jackals”!', badge: 'Famous Translation Diff', badgeClass: 'warn', body: 'One of the most striking differences between older and modern translations! Classical Hebrew has two closely overlapping roots: <strong><em>tannîn</em></strong> (singular sea monster / serpent / crocodile / mythic dragon — e.g. Exodus 7:9, Psalm 74:13, Isaiah 27:1) and plural <strong><em>tannîm</em></strong> (desert howling <strong>jackals</strong> — e.g. Micah 1:8, Isaiah 13:22, Jeremiah 9:11, Psalm 44:19). Because the LXX often rendered both with Greek <em>drakōn</em> (serpent/dragon) and the 1611 KJV followed suit, KJV reads <em>“wailing like the <strong>dragons</strong>”</em> (Micah 1:8) and <em>“a den of <strong>dragons</strong>”</em> (Jeremiah 9:11), whereas modern Masoretic-informed translations (NIV, ESV, NRSV, WEB, JPS) distinguish desert <strong>jackals</strong> from cosmic <strong>sea monsters / serpents</strong>!' },
            { title: 'Isaiah 7:14 — <em>‘Almah</em> (“Young Woman”) vs. LXX <em>Parthenos</em> (“Virgin”)', body: 'Hebrew MT uses <code>עַלְמָה</code> (<em>‘almah</em>, young woman of marriageable age — rendered “young woman” in JPS/NRSV); the pre-Christian Greek LXX rendered it <code>παρθένος</code> (<em>parthenos</em>, “virgin”), which Matthew 1:23 quotes directly.' },
            { title: 'Psalm 22:16 (MT 22:17) — “Like a Lion” vs. “They Pierced”', body: 'Standard MT reads <code>כָּאֲרִי</code> (<em>ka’ari</em>, “like a lion [are] my hands and feet” — JPS); LXX (<code>ὤρυξαν</code>, “they dug/pierced”) and the Nahal Hever Dead Sea Scroll fragment (<code>כארו</code>) read a verb meaning “pierced / gouged” (KJV/NIV/ESV/WEB).' },
            { title: 'Book of Jeremiah (~1/8 Shorter in LXX &amp; Qumran 4QJer-b)', body: 'The Septuagint Jeremiah is roughly 2,700 words shorter than the Masoretic Jeremiah and places the Oracles Against the Nations in the middle of the book rather than at the end — revealing two ancient editions circulating side by side.' },
            { title: '1 Samuel 17:4 — Goliath’s Height', body: 'MT gives Goliath as <strong>six cubits and a span</strong> (~9 ft 9 in / 2.97 m), whereas both the Greek LXX and Dead Sea Scroll <code>4QSam-a</code> (and Josephus) give <strong>four cubits and a span</strong> (~6 ft 9 in / 2.06 m — towering in the Iron Age!).' },
            { title: 'Deuteronomy 32:8 &amp; Psalm 40:6', body: 'In <strong>Deut 32:8</strong>, MT reads “according to the number of the <em>sons of Israel</em>”, while Dead Sea Scroll <code>4QDeut-j</code> and LXX read “<em>sons of God / angels of God</em>”. In <strong>Ps 40:6</strong>, MT reads “my <em>ears</em> you have dug/opened”, while LXX (quoted in Hebrews 10:5) reads “a <em>body</em> you have prepared for me”.' },
          ], true)}

          <h4 style="margin:12px 0 6px;font-size:12.5px;color:var(--accent)">Essential Hebrew &amp; Yiddish Religious Vocabulary (Editorial &amp; Proofing Reference)</h4>
          ${kvList([
            { title: 'Core Hebrew Terms', badge: 'Biblical &amp; Rabbinic', body: '<strong>Torah</strong> (Instruction/Law) · <strong>Halakha</strong> (Jewish legal path) · <strong>Midrash</strong> (scriptural exegesis/story) · <strong>Mitzvah / Mitzvot</strong> (commandment[s]) · <strong>Shabbat</strong> (Sabbath) · <strong>Kosher / Kashrut</strong> (ritually fit / dietary laws) · <strong>Tzedakah</strong> (righteous charity) · <strong>Pikuach Nefesh</strong> (saving a life overrides almost all laws) · <strong>Tikkun Olam</strong> (repairing the world) · <strong>Kavanah</strong> (focused intention in prayer) · <strong>Kiddush</strong> (sanctification blessing over wine) · <strong>Mezuzah</strong> (doorpost parchment scroll) · <strong>Tallit</strong> (prayer shawl) · <strong>Tefillin</strong> (phylacteries) · <strong>Shofar</strong> (ram’s horn) · <strong>Siddur</strong> (daily prayer book) · <strong>Machzor</strong> (High Holiday prayer book).' },
            { title: 'Core Yiddish Religious &amp; Cultural Terms', badge: 'Ashkenazi Heritage', body: '<strong>Shul</strong> (synagogue) · <strong>Shabbos</strong> (Sabbath) · <strong>Daven</strong> (to pray) · <strong>Yahrzeit</strong> (anniversary of a death) · <strong>Mensch</strong> (person of integrity) · <strong>Frum</strong> (religiously observant) · <strong>Treif</strong> (non-kosher) · <strong>Tzadik</strong> (righteous sage) · <strong>Heimish</strong> (warm/homely/traditional) · <strong>Mazel Tov</strong> (congratulations / good fortune) · <strong>Naches</strong> (pride/joy from family) · <strong>Chutzpah</strong> (audacity/nerve) · <strong>Kvetch</strong> (complain) · <strong>Goy / Goyim</strong> (nation[s] / non-Jew).' },
          ], true)}

          <h4 style="margin:12px 0 6px;font-size:12.5px;color:var(--accent)">Notable Jewish Publisher Profiles</h4>
          ${kvList([
            { title: 'ArtScroll / Mesorah Publications', badge: 'Orthodox Leader · ~50–80 Staff', body: '<strong>Premises:</strong> Brooklyn, NY &amp; Rahway, NJ · <strong>Scale:</strong> ~$25M–$40M/yr · <strong>Focus:</strong> Monumental 73-volume <em>Schottenstein Edition</em> of the Babylonian Talmud, Stone Chumash, Siddurim, and Orthodox commentaries.' },
            { title: 'Koren Publishers Jerusalem (incl. Maggid Books)', badge: 'Typographic Icon · ~30–50 Staff', badgeClass: 'clean', body: '<strong>Premises:</strong> Jerusalem, Israel · <strong>Focus:</strong> Renowned for Eliyahu Koren’s masterwork Hebrew typeface, Rabbi Lord Jonathan Sacks’s editions, and the Steinsaltz Talmud.' },
            { title: 'Jewish Publication Society (JPS)', badge: 'Historic Non-Profit · ~10–15 Staff', body: '<strong>Premises:</strong> Philadelphia, PA (founded 1888; partnered with Univ. of Nebraska Press) · <strong>Focus:</strong> The landmark 1917 &amp; 1985 NJPS English Tanakh and scholarly Torah commentaries.' },
            { title: 'Littman Library of Jewish Civilization', badge: 'Oxford Scholarly Micro-Press · ~5–10 Staff', badgeClass: 'clean', body: '<strong>Premises:</strong> Oxford, UK (distributed with Liverpool University Press) · <strong>Focus:</strong> Premier academic monographs on Jewish history, Hasidism, philosophy, and Polish Jewry.' },
            { title: 'Gefen Publishing House &amp; Schocken Books', badge: 'Israel &amp; Literary Heritage · 10–30 Staff', body: '<strong>Premises:</strong> Jerusalem &amp; New York (Schocken imprint within Knopf/PRH) · <strong>Focus:</strong> Jewish history, memoirs, Franz Kafka, Gershom Scholem, and modern Israeli non-fiction.' },
          ])}
        </div>
      `;

    case 'niche-islam':
      return `
        <div class="mini-card help-card">
          <h3>15 · Niche: Islam — Non-Chronological Ordering, Abrogation (<em>Naskh</em>), Translations, Hadith &amp; Publishers</h3>
          <ul class="help-list">
            <li><strong>Structure of the Qur’an</strong>: Comprises <strong>114 Surahs</strong> (chapters, revealed in Mecca or Medina over 23 years, 610–632 CE) subdivided into <strong>Ayahs / Ayat</strong> (verses), traditionally also grouped into <strong>30 Juz’</strong> for liturgical recitation. Cite cleanly as <em>Qur’an 2:255</em> (Surah:Ayah).</li>
            <li><strong>Non-Chronological (<em>Uthmanic</em>) Ordering</strong>: Crucially for editors and readers, <strong>the Qur’an is NOT arranged in chronological order of revelation</strong>! After the short opening prayer (<em>Surah 1, al-Fatihah</em>), the remaining 113 surahs are ordered roughly from <strong>longest to shortest</strong> — meaning early Meccan revelations (such as <em>Surah 96, al-‘Alaq</em>, traditionally the very first revelation) appear near the back, while late Medinan legislative surahs (such as <em>Surah 2, al-Baqarah</em> and <em>Surah 9, at-Tawbah</em>) sit right near the front. Scholars therefore reconstruct revelation sequence using classical <strong><em>asbab al-nuzul</em></strong> (“occasions of revelation”) and traditional chronological lists (such as the standard Egyptian / Azhar chronology and Nöldeke’s academic sequence).</li>
          </ul>

          <h4 style="margin:12px 0 6px;font-size:12.5px;color:var(--accent)">Abrogation (<em>Naskh</em>) — Why Chronological Order Determines Precedence of <em>Ayat</em></h4>
          ${callout('note', 'Understanding <em>Naskh</em> (Abrogation: <em>Nasikh</em> vs. <em>Mansukh</em>)', 'Because Qur’anic legal rulings unfolded progressively over 23 years — and the final Uthmanic codex is non-chronological — classical Islamic jurisprudence (<em>usul al-fiqh</em>) developed the science of <strong><em>Naskh</em> (abrogation)</strong>, grounded in <em>Qur’an 2:106</em> and <em>16:101</em>. Where two verses address the same legal obligation in different stages, the <strong>later verse (<em>nasikh</em> — “abrogating”) takes legal precedence over the earlier verse (<em>mansukh</em> — “abrogated”)</strong>, even if the earlier verse is printed physically later in the book! Never cite a Qur’anic verse on law without checking its chronological context and classical <em>tafsir</em>.')}
          ${kvList([
            { title: 'Classic Gradual Example: Prohibition of Intoxicants (Alcohol / <em>Khamr</em>)', badge: '4 Chronological Stages', body: '1) <strong>16:67</strong> (Meccan — mentions wholesome drink &amp; intoxicant neutrally) → 2) <strong>2:219</strong> (Medinan — “great sin and some benefit, but the sin is greater”) → 3) <strong>4:43</strong> (do not approach prayer while intoxicated) → 4) <strong>5:90–91</strong> (late Medinan — complete, permanent prohibition). Notice how <strong>5:90</strong> supersedes <strong>2:219</strong> and <strong>4:43</strong>!' },
            { title: 'Change of the <em>Qiblah</em> (Prayer Direction)', badge: 'Qur’an 2:142–144', body: 'Early Muslims in Medina initially prayed facing Jerusalem (<em>Bayt al-Maqdis</em>); <em>2:142–144</em> abrogated that practice and established the Ka’bah in Mecca as the permanent <em>Qiblah</em>.' },
            { title: 'Night Vigil &amp; Bequest Rulings (Plus Scholarly Debate)', body: 'Extended compulsory night prayer in <strong>73:2–4</strong> was eased in <strong>73:20</strong>; earlier bequest instructions (<strong>2:180</strong>) were superseded by fixed inheritance shares (<strong>4:11–12</strong>). Scholars differ sharply on how many verses are legally abrogated — classical jurists like al-Suyuti narrowed genuine cases to ~20, while Shah Waliullah reduced them to 5, and many modernists read earlier Meccan verses as situational rather than permanently erased.' },
          ], true)}

          <h4 style="margin:12px 0 6px;font-size:12.5px;color:var(--accent)">English Qur’an Translations Compared — <em>Sahih International</em> vs. <em>The Clear Qur’an</em> &amp; Others</h4>
          ${kvList([
            { title: '<em>Sahih International</em> (1997 · Abul-Qasim Publishing House, Jeddah)', badge: 'Literal / Formal · Widely Cited', body: 'Translated by three American Muslim women converts (Emily Assami, Mary Kennedy, Amatullah Bantley) under Saudi sponsorship. <strong>Strengths:</strong> Tight, faithful word-for-word rendering of the Arabic with clean modern syntax and parenthetical theological clarifications (often reflecting classic Ibn Kathir / Salafi-leaning <em>tafsir</em>). Very popular on <code>quran.com</code> and in apologetic &amp; comparative study.' },
            { title: '<em>The Clear Qur’an</em> (2015 · Dr Mustafa Khattab, Book of Signs / Al-Furqaan)', badge: 'Dynamic / Thematic · Modern Bestseller', badgeClass: 'clean', body: 'Translated by Canadian-Egyptian Azhari scholar Dr Mustafa Khattab. <strong>Strengths:</strong> Flows like smooth contemporary English prose, groups passages under helpful <strong>thematic subheadings</strong>, avoids awkward brackets, and embeds concise mainstream Sunni <em>tafsir</em> footnotes explaining historical context — the most widely recommended edition for newcomers and non-specialists.' },
            { title: 'M. A. S. Abdel Haleem (2004 · Oxford World’s Classics)', badge: 'Academic British English', badgeClass: 'clean', body: 'Professor of Islamic Studies at SOAS, University of London. Clean, idiomatic, paragraph-formatted British English with crisp historical introductions to every surah; widely used in UK universities.' },
            { title: '<em>The Study Quran</em> (2015 · Seyyed Hossein Nasr et al., HarperOne)', badge: 'Encyclopaedic Commentary', body: 'Massive verse-by-verse scholarly apparatus synthesising classical Sunni, Shia, and Sufi commentators (al-Tabari, al-Qurtubi, al-Razi, Ibn Arabi, Tabataba’i) plus essays on <em>naskh</em>, law, and theology.' },
            { title: 'Classic Historical Editions: Pickthall (1930) &amp; Abdullah Yusuf Ali (1934)', badge: 'Archaic / KJV-Style Cadence', body: '<strong>Marmaduke Pickthall</strong> (English novelist convert, concise archaic prose) and <strong>Yusuf Ali</strong> (poetic cadence + famous extensive commentary). Often used in public-domain projects (always check territory copyright &amp; revised-edition status!).' },
          ])}

          <h4 style="margin:12px 0 6px;font-size:12.5px;color:var(--accent)">Hadith &amp; The <em>Kutub al-Sittah</em> (Six Canonical Sunni Collections) — Reliability Hierarchy</h4>
          <ol class="help-list" style="margin-top:4px">
            <li><strong><em>Sahih al-Bukhari</em> &amp; <em>Sahih Muslim</em> (<em>Sahihayn</em>)</strong> — Highest canonical tier of authenticated prophetic traditions (<em>sahih</em> chains of transmission / <em>isnad</em>).</li>
            <li><strong>The Four <em>Sunan</em></strong> — <em>Sunan Abi Dawud</em>, <em>Jami’ at-Tirmidhi</em>, <em>Sunan an-Nasa’i</em>, and <em>Sunan Ibn Majah</em> (graded individually from <em>sahih</em> and <em>hasan</em> down to <em>da’if</em>).</li>
            <li><strong>Early Compendia &amp; <em>Sirah</em> (Biographical Literature)</strong> — Works like <em>Muwatta Malik</em>, <em>Musnad Ahmad</em>, and historical/biographical <em>Sirah</em> narratives (Ibn Ishaq / Ibn Hisham, al-Tabari), which historians treat with far looser <em>isnad</em> scrutiny than <em>Sahih</em> legal Hadith — never conflate popular <em>Sirah</em> anecdotes with <em>Sahih</em> Hadith in scholarly footnotes!</li>
          </ol>

          <h4 style="margin:12px 0 6px;font-size:12.5px;color:var(--accent)">Essential Arabic Religious Vocabulary &amp; Typesetting Tips</h4>
          ${kvList([
            { title: 'Scripture, Law &amp; Scholarship', body: '<strong>Qur’an</strong> (Recitation) · <strong>Surah</strong> (chapter) · <strong>Ayah / Ayat</strong> (verse/sign) · <strong>Tafsir</strong> (exegesis) · <strong>Naskh</strong> (abrogation) · <strong>Sunnah</strong> (prophetic practice) · <strong>Hadith</strong> (reported tradition) · <strong>Isnad</strong> (chain of narrators) · <strong>Matn</strong> (hadith text) · <strong>Sahih / Hasan / Da’if</strong> (authentic / good / weak) · <strong>Fiqh</strong> (jurisprudence) · <strong>Shari’ah</strong> (divine legal path) · <strong>Halal / Haram / Makruh</strong> (permissible / forbidden / disliked) · <strong>Fatwa</strong> (non-binding legal opinion) · <strong>Madhhab</strong> (school of law: Hanafi, Maliki, Shafi’i, Hanbali, Ja’fari).' },
            { title: 'Belief, Worship &amp; Everyday Devotion', body: '<strong>Tawhid</strong> (absolute monotheism) · <strong>Shirk</strong> (associating partners with God) · <strong>Iman</strong> (faith) · <strong>Ihsan</strong> (spiritual excellence) · <strong>Taqwa</strong> (God-consciousness) · <strong>Salah</strong> (ritual prayer) · <strong>Zakah</strong> (obligatory alms) · <strong>Sawm</strong> (fasting) · <strong>Hajj</strong> (pilgrimage) · <strong>Qiblah</strong> (prayer direction) · <strong>Masjid</strong> (mosque) · <strong>Ummah</strong> (global Muslim community) · <strong>Barakah</strong> (blessing) · <strong>Jihad</strong> (striving/struggle) · <strong>Bismillah</strong> (in the name of God) · <strong>Insha’Allah</strong> (God willing) · <strong>Alhamdulillah</strong> (praise be to God) · <strong>SubhanAllah</strong> (glory be to God).' },
            { title: 'Arabic EPUB Typesetting', body: 'Use <code>xml:lang="ar" dir="rtl"</code>, test <em>Naskh</em> readability at small e-ink sizes, and check honourific ligatures such as <code>ﷺ</code> (<code>U+FDFA</code>) in Hyperglot — many Latin fonts lack Arabic presentation forms, so embed a SIL OFL Arabic font (e.g. Amiri or Scheherazade New) or spell out <em>(peace be upon him)</em>.' },
          ], true)}

          <h4 style="margin:12px 0 6px;font-size:12.5px;color:var(--accent)">Notable Islamic Publisher Profiles</h4>
          ${kvList([
            { title: 'Darussalam Publishers &amp; Distributors', badge: 'Global Giant · ~150–300+ Staff', body: '<strong>Premises:</strong> Riyadh (HQ), London, Houston, Lahore · <strong>Scale:</strong> Major international Islamic house (1,500+ multilingual titles) · <strong>Focus:</strong> Full English translations of the <em>Kutub al-Sittah</em>, <em>Tafsir Ibn Kathir</em>, <em>The Sealed Nectar</em>, and children’s books.' },
            { title: 'Kube Publishing (The Islamic Foundation)', badge: 'UK Flagship · ~15–25 Staff', badgeClass: 'clean', body: '<strong>Premises:</strong> Markfield, Leicestershire, UK · <strong>Scale:</strong> Leading British Muslim independent publisher · <strong>Focus:</strong> Academic studies, modern Muslim fiction, award-winning children’s books, and educational titles.' },
            { title: 'The Islamic Texts Society (ITS)', badge: 'Cambridge Scholarly Press · ~5–10 Staff', badgeClass: 'clean', body: '<strong>Premises:</strong> Cambridge, UK (founded 1981) · <strong>Scale:</strong> Boutique UK charity/academic press · <strong>Focus:</strong> High-craft definitive English translations of Imam al-Ghazali’s <em>Ihya’ ‘Ulum al-Din</em>, Martin Lings’s <em>Muhammad</em>, and classical Sufism &amp; jurisprudence.' },
            { title: 'Turath Publishing', badge: 'London Independent · ~5–12 Staff', body: '<strong>Premises:</strong> London, UK · <strong>Focus:</strong> Accessible classical Sunni scholarship, Hanafi/Shafi’i/Maliki manuals, and beautifully bound heritage editions.' },
          ])}
        </div>
      `;

    case 'archival':
      return `
        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">08 · Link Rot, Reference Rot &amp; Permanent Citations</h3>
            <button type="button" class="small-btn" data-help-act="rulelist">⚙ Configure PRE-LINK-004</button>
          </div>
          <p class="help-p">Books are meant to outlive websites. Empirical studies show that <strong>25%–50%+ of external web URLs suffer “link rot”</strong> (404 errors, expired domains, paywalls, or silent content drift — “reference rot”) within a decade. Every unarchived external link in a print book or non-fiction EPUB is a ticking time bomb for future readers.</p>
          ${callout('note', 'Origin Note — Why Studio Takes Link Rot Personally (2015)', 'The obsession with archival permanence built into Ebookbuild Studio began back in <strong>2015</strong>, when following a cited web URL straight out of a published Christian print-book PDF led straight to a dead page! Once ink hits paper — or an EPUB ships to a reader’s shelf — an unarchived URL freezes broken forever. Pairing every live citation with a permanent archive snapshot ensures your footnotes still work a decade from now.')}
          ${callout('best', 'Automatic Link-Rot Detection Built Into Ebookbuild Studio (PRE-LINK-004)', 'Studio’s separate Pre-Flight Rulelist includes rule <strong><code>PRE-LINK-004</code> (<code>ARCH-001</code>)</strong>, which inspects every external <code>http(s)://</code> citation in your XHTML chapters and flags any link lacking a companion archival snapshot from <strong>Internet Archive</strong> or <strong>archive.today</strong> (including all approved mirrors)! Open <strong>⚙ Rulelist</strong> to promote <code>PRE-LINK-004</code> from <em>Info</em> to <em>Warning</em> or <em>Error</em> on non-fiction and academic titles.')}
        </div>

        <div class="mini-card help-card">
          <h3>Approved Web Archival Services &amp; Domains Recognised by Studio</h3>
          ${kvList([
            { title: 'Internet Archive (Wayback Machine)', meta: 'web.archive.org · archive.org', body: 'Gold-standard non-profit digital library; capture any URL instantly at <code>https://web.archive.org/save/</code>.' },
            { title: 'archive.today &amp; All 7 Approved Mirrors', meta: 'archive.today · archive.is · archive.ph · archive.fo · archive.li · archive.md · archive.vn', body: 'Produces crisp static snapshots (often bypassing JS-heavy breakage); Studio recognises <strong>every official archive.today domain</strong> automatically!' },
            { title: 'Perma.cc &amp; Ghostarchive', meta: 'perma.cc · ghostarchive.org · webcitation.org', body: 'Harvard Law School’s <em>Perma.cc</em> is widely trusted by legal and university presses (including Oxford-style academic footnotes).' },
            { title: 'DOI (Digital Object Identifier)', meta: 'doi.org · dx.doi.org', body: 'Persistent resolver for peer-reviewed journal articles and academic monographs — always prefer DOI over fragile publisher URLs.' },
          ])}
          ${codeBlock('Recommended Dual-Link Archival Footnote Pattern (Passes PRE-LINK-004 Cleanly!)', 'xhtml', SAMPLE_ARCHIVAL_CITATION)}
          ${callout('tip', 'Dual-Archive Redundancy', 'For pivotal primary sources (news reports, government announcements, blog essays like Baldur Bjarnason’s or Stallman’s), archive the page on <strong>both</strong> <code>web.archive.org</code> AND <code>archive.today</code>, and save a local PDF snapshot inside your project’s <code>source/</code> research folder!')}
        </div>
      `;

    case 'images':
      return `
        <div class="mini-card help-card">
          <h3>09 · Wikimedia Commons &amp; Public-Domain Museum Archives</h3>
          <p class="help-p"><strong>Wikimedia Commons</strong> (<code>commons.wikimedia.org</code>) is one of the finest resources on Earth for independent and academic publishers: over 100 million freely usable historical engravings, woodcuts, title pages, maps, botanical plates, portraits, SVG diagrams, and high-resolution photographs — with clear provenance and licence templates on every file page.</p>
          <ul class="help-list">
            <li><strong>Always Open the Full Commons File Page</strong>: Never just right-click a Wikipedia thumbnail! Click through to <code>File:...</code> on Commons, inspect the <strong>Licensing</strong> box, verify the original source/author/date, download the highest-resolution master, and archive the Commons URL!</li>
            <li><strong>Open-Access Museum Goldmines (CC0 / Public Domain)</strong>: Pair Wikimedia Commons with the <strong>Metropolitan Museum of Art Open Access</strong>, <strong>Rijksmuseum</strong>, <strong>Library of Congress (LOC)</strong>, <strong>British Library Flickr Commons</strong>, <strong>Wellcome Collection</strong>, <strong>Smithsonian Open Access</strong>, and <strong>Biodiversity Heritage Library</strong> — all offering crisp high-DPI public-domain scans ideal for covers and chapter vignettes.</li>
          </ul>
        </div>

        <div class="mini-card help-card">
          <h3>Complete Image Licensing Matrix for Commercial &amp; Independent Books</h3>
          ${kvList([
            { title: 'Public Domain (PD-Old / PD-US) &amp; CC0', badge: 'Yes · Safest', badgeClass: 'clean', body: 'No legal attribution required (though scholarly credit is good practice). Verify territory PD rules (e.g. Life+70 in UK/EU vs Life+100 in Mexico).' },
            { title: 'CC BY 4.0 (Attribution)', badge: 'Yes · Credit Required', badgeClass: 'clean', body: 'Must give full <strong>TASL attribution</strong> (Title, Author, Source URL + archive link, Licence URL) and note if you cropped or edited the image.' },
            { title: 'CC BY-SA 4.0 (ShareAlike)', badge: 'Caution', badgeClass: 'warn', body: 'Safe for standalone unmodified illustrations inside a collection with full credit; avoid for modified cover art unless you understand ShareAlike derivative obligations.' },
            { title: 'CC BY-NC / CC BY-ND', badge: 'Avoid in Commercial Books', badgeClass: 'err', body: '<strong>NC</strong> forbids commercial book sales (even £0.99); <strong>ND</strong> forbids cropping, resizing, or adding cover typography!' },
            { title: 'Unsplash / Pexels / Pixabay', badge: 'Yes · Check Releases', badgeClass: 'clean', body: 'Royalty-free for commercial covers/interiors, BUT watch for recognisable people (model release), private buildings, logos, and trademarks!' },
            { title: 'Paid Stock (Bridgeman, Alamy, Shutterstock, Getty)', badge: 'Licence-Dependent', badgeClass: 'muted', body: 'Check print-run caps (often 250k–500k on standard licences), “Editorial Use Only” restrictions (cannot be used on commercial fiction covers), and store receipts in Studio CRM.' },
          ])}
          ${codeBlock('TASL Illustration Credit Pattern for Colophon / Credits Page', 'xhtml', SAMPLE_TASL_CREDIT)}
        </div>

        <div class="mini-card help-card">
          <h3>EPUB Image Preparation &amp; Studio’s Image Previewer Quick Edit</h3>
          <ul class="help-list">
            <li><strong>RGB Only for EPUB (Never CMYK)</strong>: E-readers expect <strong>sRGB</strong> PNG, JPEG, GIF, or SVG. CMYK print images can invert or turn neon in Adobe Digital Editions and older Kindles.</li>
            <li><strong>Format Selection</strong>: Use <strong>JPEG</strong> for photographs &amp; painted covers (<code>1600×2560 px</code>, 1:1.6 aspect ratio), <strong>PNG</strong> for crisp diagrams/screenshots/transparency, and <strong>SVG</strong> for sharp vector emblems, publisher colophons, and typography diagrams.</li>
            <li><strong>Edit &amp; Test Live Inside Studio</strong>: Open any image in Studio’s <strong>Image Previewer</strong> to inspect EXIF, DPI, alpha transparency (checkerboard backdrop), and animation frames, then use <strong>Quick Edit (Crop / Resize)</strong> and click <strong>Test in XHTML…</strong> to verify layout before overwriting!</li>
          </ul>
        </div>
      `;

    case 'external-apps':
      return `
        <div class="mini-card help-card">
          <h3>10 · Novel-Writing Tools, LaTeX / Overleaf &amp; Companion Apps Ecosystem</h3>
          <p class="help-p">Ebookbuild Studio is built to master the entire e-book production pipeline under one roof, yet drafting a novel or scholarly monograph is deeply personal. Use whichever writing environment puts you in flow — Studio imports clean manuscripts from all of them!</p>
          ${callout('best', 'Our Definitive Novel-Writing Recommendation: Bibis-Go (by Hal Motley)', '<strong>Bibis-Go</strong> — actively developed by <strong>Hal Motley</strong> — is our definitive recommendation for serious novelists. Combining lightning-fast native Go/SQLite reliability with deep story architecture (characters, psychological interviews, locations, narrative strands, timelines, scene planning, and an encyclopaedic craft reference), Bibis-Go pairs natively with Ebookbuild Studio via direct <code>.bibis</code> / SQLite / JSON manuscript import!')}

          <h4 style="margin:12px 0 6px;font-size:12.5px;color:var(--accent)">Writing &amp; Typesetting Environments (Different Tools Suit Different Minds)</h4>
          ${kvList([
            { title: 'Bibis-Go (by Hal Motley)', badge: '★ Definitive Novel Tool', badgeClass: 'clean', body: 'Our flagship companion for fiction writers: structured chapters &amp; scenes, deep character &amp; world-building dossiers, offline SQLite safety, and seamless import straight into Ebookbuild Studio for handcrafted EPUB 3.3 &amp; 5×8″ print mastering.' },
            { title: 'WordStar (The George R. R. Martin Way)', badge: 'Zero-Distraction Classic', badgeClass: 'muted', body: 'Proof that great prose needs focus, not bloat: George R. R. Martin famously writes <em>A Song of Ice and Fire</em> in DOS <strong>WordStar 4.0</strong> because there are no notifications, no squiggly spellcheck interruptions, and no internet rabbit holes.' },
            { title: 'Scrivener (Literature &amp; Latte)', badge: 'Research Binder &amp; Corkboard', badgeClass: 'clean', body: 'Beloved by novelists and non-fiction authors juggling heavy research folders, index cards, and non-linear chapter reorganising (used to draft <code>docs/ebookbuild-manual.scriv</code>). Compile to clean DOCX, RTF, or Markdown and import directly into Studio.' },
            { title: 'Snowflake Pro (by Randy Ingermanson)', badge: 'Snowflake Method Planning', badgeClass: 'muted', body: 'Purpose-built around <strong>Randy Ingermanson’s</strong> acclaimed 10-step <em>Snowflake Method</em> — growing a novel organically from a 1-sentence hook → 1-paragraph pitch → character sheets → 4-page synopsis → full scene spreadsheet before drafting.' },
            { title: 'Microsoft Word &amp; LibreOffice Writer', badge: 'Old-Reliable Industry Standard', badgeClass: 'clean', body: 'Still the universal standard for traditional editors, proofreaders, and agents relying on <strong>Track Changes</strong> and Comments. Studio’s pure-Go <code>.docx</code>, <code>.odt</code>, and <code>.rtf</code> importers preserve headings, emphasis, lists, quotes, and links cleanly without Word’s notorious HTML bloat.' },
            { title: 'LaTeX &amp; Overleaf (Scholarly &amp; Technical Typesetting)', badge: 'Math, Citations &amp; Print Precision', badgeClass: 'clean', body: 'Unrivalled for mathematics, linguistics, critical editions, BibTeX bibliographies, and razor-sharp academic print PDFs. <strong>Overleaf</strong> is especially helpful for getting started without fighting local TeX Live installations, offering live split-screen PDF compilation, Git sync, and effortless co-author collaboration — and Ebookbuild Studio natively highlights <code>.tex</code>/<code>.latex</code>/<code>.ltx</code> and imports LaTeX manuscripts straight into EPUB 3 XHTML!' },
          ])}
        </div>

        <div class="mini-card help-card">
          <h3>Design, Illustration, Type &amp; QA Companion Apps</h3>
          ${kvList([
            { title: 'Affinity Suite (Designer, Photo, Publisher)', badge: 'Covers, Vector & Print DTP', badgeClass: 'clean', body: 'Superb for designing crisp print/e-book covers, vector typography diagrams (like <code>docs/ligature_example.afdesign</code>), photo retouching, and complex print-ready CMYK PDF interiors. Export sRGB covers/SVGs straight into Studio’s <code>OEBPS/images/</code>.' },
            { title: 'Adobe Creative Cloud (Photoshop, Illustrator, InDesign)', badge: 'Industry Interchange', badgeClass: 'muted', body: 'Ideal when collaborating with external cover designers, photographers, or print agencies exchanging PSD/AI/INDD masters. Avoid raw InDesign EPUB div-soup exports — export clean artwork &amp; text and assemble handcrafted EPUB 2/3 in Studio!' },
            { title: 'Artcraft', badge: 'Creative Direction', badgeClass: 'muted', body: 'Excellent companion for visual art direction, creative exploration, and concept work alongside Studio’s optional AI-off / Agentic workflow.' },
            { title: 'FOSS Graphics &amp; Print (Inkscape, GIMP, Krita, Scribus)', badge: 'Open Source', badgeClass: 'clean', body: '100% open-source pipeline for clean SVG illustrations, cover photo editing, and CMYK print layout matching Studio’s GPLv3 ethos.' },
            { title: 'Font Creation (FontForge, Glyphs, BirdFont)', badge: 'Type Design', badgeClass: 'muted', body: 'Build custom display fonts or add missing Esperanto/polytonic Greek glyphs, then verify SFNT <code>cmap</code> coverage in Studio’s Font Previewer &amp; Hyperglot Character Map.' },
            { title: 'Validation, Scanning &amp; Device Proofing (W3C EPUBCheck, Calibre, Kindle Previewer, NVDA, NAPS2, Tesseract)', badge: 'QA &amp; Capture', badgeClass: 'muted', body: 'Studio integrates directly with local <code>epubcheck</code>, <code>NAPS2</code>, <code>Tesseract</code>, and Calibre/ADE folders. Run final KFX checks in Kindle Previewer and real spoken-audio testing in free Windows <strong>NVDA</strong>!' },
          ])}
        </div>
      `;

    case 'onix-guide':
      return `
        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">📦 Nielsen 101 &amp; ONIX for Books 3.0 / 3.1 — Complete Guide for Publishers of All Sizes</h3>
            <button type="button" class="small-btn" data-help-act="onix">📦 Open ONIX 3.0 Studio</button>
          </div>
          <p class="help-p"><strong>ONIX for Books</strong> (<em>ONline Information eXchange</em>, governed by <strong>EDItEUR</strong>) is the international XML language used by publishers, distributors, wholesalers, and bookstores (Nielsen BookData, Bowker, Ingram, Amazon, Apple Books, Kobo, Gardners, Bokbasen) to communicate clean bibliographic, pricing, rights, and accessibility metadata. Just as EPUB 3.3 replaced EPUB 2, <strong>ONIX 3.0 / 3.1</strong> supersedes legacy ONIX 2.1 — supporting digital editions, granular territories, multi-currency pricing, Thema subjects, and mandatory <strong>European Accessibility Act (EAA 2025+)</strong> declarations.</p>
          ${callout('note', 'Not to Be Confused With Onix the Pokémon (#0095)!', 'Yes, the book trade really did name its global metadata standard <strong>ONIX</strong> — completely unrelated to Brock’s giant 8.8-metre Rock/Ground-type Rock Snake Pokémon <strong>Onix (#0095)</strong>! <em>(Studio’s offline dictionary includes both cards so you’ll never mix them up!)</em>')}
          ${callout('best', 'Why ONIX Matters for Publishers of ALL Sizes (Solo Authors to Big-5 Houses)', '• <strong>One Source of Truth, Everywhere:</strong> Instead of re-typing blurbs, contributor roles, prices, and territory exclusions manually across 15 retail dashboards (where typos breed!), one validated ONIX 3.0 feed distributes consistent trade data to wholesalers, bookshops, libraries, and aggregators.<br/>• <strong>Looks Like a Real Trade House:</strong> Clean ONIX metadata (with proper Thema/BISAC categories, Format Linking across EPUB/Paperback/Hardback, and List 196 accessibility tags) ensures Waterstones, Blackwell’s, Gardners, and international libraries actually surface your titles.<br/>• <strong>Zero Expensive Software Needed:</strong> Studio’s built-in <strong>ONIX 3.0 Studio</strong> replaces costly desktop ONIX editors — auto-populating from <code>metadata.json</code>, validating against <strong>15 official EDItEUR Code Lists</strong>, tracking SHA-256 revisions, and exporting <strong>.xml, .xlsx, .xls, .ods, .csv, and .tsv</strong>!')}
        </div>

        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">🇬🇧 Nielsen 101 — NielsenIQ BookData, UK ISBN Agency &amp; BookScan</h3>
            <span class="lib-val-pill clean">UK &amp; Ireland Trade Backbone</span>
          </div>
          <p class="help-p">If you publish in the UK or Ireland (and sell internationally across the Commonwealth), <strong>NielsenIQ BookData</strong> (historically Nielsen Book) is the single most important bibliographic gateway in the book trade:</p>
          ${kvList([
            { title: '1. Official UK &amp; Ireland ISBN Agency (Buying Your Own ISBN Blocks)', badge: 'Own Your Imprint!', badgeClass: 'clean', body: 'Nielsen BookData is the sole official registrar for UK/Ireland ISBN-13s (equivalent to <strong>Bowker</strong> in the US or <strong>Library and Archives Canada</strong> [free!] in Canada). Buying your own block (10 ISBNs ≈ £174, 100 ISBNs ≈ £379 — <em>far</em> better value than buying singles at ~£93 each!) registers <strong>your own publishing imprint</strong> as publisher of record rather than letting Amazon KDP list “Independently published” on a free KDP ISBN. Assign a <em>separate</em> ISBN-13 to each distinct format (EPUB, 5×8″ paperback, hardback, audiobook).' },
            { title: '2. Nielsen Title Editor &amp; ONIX 3.0 Metadata Aggregation', badge: 'Feeds Every UK Bookshop', body: 'Nielsen’s global bibliographic database feeds <strong>Waterstones, Blackwell’s, Foyles, Bookshop.org UK, Gardners, Bertelsmann, public library suppliers, and international retail catalogues</strong>. Solo presses can enter titles free via <strong>Nielsen Title Editor</strong> or submit bulk <strong>ONIX 3.0 XML</strong> feeds directly from Ebookbuild Studio — adding rich cover art, author bios, Thema codes, and RRP increases discoverability dramatically!' },
            { title: '3. Nielsen BookScan (Point-of-Sale Physical Sales Tracking)', badge: 'How Bestseller Lists Work', body: '<strong>Nielsen BookScan</strong> aggregates real EPOS till scans from thousands of physical UK/international bookshops and online print retailers (producing the <em>Sunday Times</em> bestseller charts). Note: BookScan tracks <strong>print ISBNs</strong> sold through participating trade retailers — it does <em>not</em> capture direct webstore sales, most e-books, or KDP-only free ISBNs.' },
            { title: '4. BIC → Thema Subject Classification Migration', badge: 'Global Subject Standard', badgeClass: 'warn', body: 'Legacy UK <strong>BIC</strong> subject codes have been officially superseded by <strong>Thema</strong> (EDItEUR’s multilingual global subject tree — ONIX Subject Scheme <code>93</code>). Always include at least one crisp <strong>Thema</strong> code + qualifiers (geographic/time period) alongside US <strong>BISAC</strong> (Scheme <code>10</code>) and <strong>Dewey DDC</strong> (Scheme <code>01</code>).' },
          ])}
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">
            <button type="button" class="small-btn" data-help-url="https://www.nielsenisbnstore.com/">🇬🇧 Nielsen UK ISBN Store ↗</button>
            <button type="button" class="small-btn" data-help-url="https://www.editeur.org/83/Overview/">📦 EDItEUR ONIX for Books ↗</button>
            <button type="button" class="small-btn" data-help-url="https://ns.editeur.org/onix/en/">📋 Official EDItEUR Code Lists Browser ↗</button>
            <button type="button" class="small-btn" data-help-url="https://ns.editeur.org/thema/en">🏷 Official Thema Subject Browser ↗</button>
          </div>
        </div>

        <div class="mini-card help-card">
          <h3>How Nielsen + ONIX Distribution Actually Works for Authors &amp; Micropublishers</h3>
          <p class="help-p">Many solo authors assume ONIX for Books is only for Penguin Random House or HarperCollins. In reality, <strong>clean ONIX + Nielsen BookData is the single biggest leveller in modern publishing</strong>: inside a bookshop buyer’s EPOS screen (Waterstones, Blackwell’s, Foyles, independent bookshops) or a public library acquisition portal, a one-person micropress with a crisp ONIX 3.0 feed looks <em>identical</em> to a major trade house!</p>
          ${kvList([
            { title: 'The Real-World Metadata Pipeline (How Your Book Reaches Bookshops)', badge: 'Supply Chain', badgeClass: 'clean', body: '<strong>Your Imprint (Ebookbuild Studio ONIX 3.0)</strong> → <strong>NielsenIQ BookData</strong> (UK/IE/Commonwealth) &amp; <strong>Bowker</strong> (US) → <strong>Wholesalers &amp; POD</strong> (Gardners, IngramSpark, Bertram’s, Askews &amp; Holts) → <strong>Retailers &amp; Libraries</strong> (Waterstones, Blackwell’s, Foyles, Bookshop.org UK, Amazon UK, Apple Books, Kobo, OverDrive, BorrowBox).' },
            { title: 'Why Free Amazon KDP ISBNs Lock You Out of Trade Distribution', badge: 'Own Your ISBNs', badgeClass: 'warn', body: 'A free KDP ISBN lists Amazon’s imprint as publisher of record and <strong>cannot be used</strong> with IngramSpark, Gardners, or UK high-street bookshops. Buying a 10- or 100-ISBN block from Nielsen BookData puts <strong>your imprint</strong> on every trade catalogue, lets you move printers/distributors freely without losing reviews or library listings, and qualifies your print editions for Nielsen BookScan.' },
            { title: 'Free Nielsen Title Editor vs. Paid Enhanced Data &amp; PubEasy', badge: 'Zero-Cost Entry Path', badgeClass: 'clean', body: '<strong>Free Tier (Start Here):</strong> Every Nielsen ISBN owner gets free access to <strong>Nielsen Title Editor</strong> to register title, subtitle, author, RRP, pub date, Thema codes, and distributor — or upload validated <strong>ONIX 3.0 XML</strong> batches directly. <strong>Paid Tier (When Scaling):</strong> Nielsen <em>Enhanced Data</em> distributes high-res cover images, full marketing blurbs, reviews, and table-of-contents text across retail websites; <em>PubEasy / TeleOrdering</em> automates trade bookshop orders directly to your wholesaler.' },
            { title: 'Why ONIX 3.0 Beats Typing Into 12 Storefront Dashboards', badge: 'Single Source of Truth', body: 'Typing blurbs, BISAC/Thema codes, contributor roles, and prices into KDP, IngramSpark, Draft2Digital, Kobo, Apple, Google Play, and Nielsen separately guarantees stale prices and mismatched subtitles. Generate one canonical <strong>ONIX 3.0 XML</strong> feed in Studio, keep every update versioned in SQLite <code>onix_revisions</code>, and use the same validated record to populate every partner (or export <code>.xlsx/.csv</code> for smaller aggregators).' },
            { title: 'Practical Micropublisher Distribution Checklist (Per New Title)', badge: '6-Step SOP', badgeClass: 'clean', body: '1) Assign separate Nielsen ISBN-13s for EPUB, Paperback, and Hardback. 2) Register the imprint &amp; titles in <strong>Nielsen Title Editor / ONIX 3.0</strong> 6–12 weeks ahead (Status <code>02 Forthcoming</code>) so pre-orders &amp; library catalogues pick them up. 3) Link all formats via ONIX Block 5 (<code>&lt;RelatedMaterial&gt;</code>). 4) Declare <strong>List 196</strong> accessibility + <strong>List 144 <code>00</code> DRM-Free</strong>. 5) Set distributor availability (IngramSpark / Gardners) so any high-street shop can order on demand. 6) Send a Legal Deposit copy to the <strong>British Library</strong> within 1 month of UK publication!' },
          ])}
        </div>

        <div class="mini-card help-card">
          <h3>Plain-English Guide to the Essential EDItEUR ONIX Code Lists</h3>
          <p class="help-p">Rather than free-typing messy strings like “paperback” or “e-book” (which automated retailer parsers choke on), ONIX uses numbered, standardised <strong>EDItEUR Code Lists</strong> updated quarterly. Master these 10 lists and you know 95% of ONIX:</p>
          ${kvList([
            { title: 'List 5 (Product ID Type) &amp; List 15 (Title Type)', badge: 'ISBN &amp; Titles', body: '<strong>List 5:</strong> <code>15</code> = ISBN-13 (mandatory for trade!), <code>03</code> = GTIN-13, <code>06</code> = DOI. <strong>List 15:</strong> <code>01</code> = Distinctive Book Title, <code>05</code> = Abbreviated Title.' },
            { title: 'List 150 (Product Form) &amp; List 175 (Product Form Detail)', badge: 'Format Precision', badgeClass: 'clean', body: '<strong>List 150:</strong> <code>EA</code> = Digital (delivered electronically), <code>BC</code> = Paperback, <code>BB</code> = Hardback, <code>AJ</code> = Downloadable Audiobook. <strong>List 175:</strong> <code>E101</code> = EPUB, <code>E107</code> = PDF, <code>E200</code> = Reflowable, <code>B102</code> = Trade Paperback.' },
            { title: 'List 17 (Contributor Role) &amp; List 74 (Language Code)', badge: 'People &amp; Languages', body: '<strong>List 17:</strong> <code>A01</code> Author, <code>B01</code> Editor, <code>B06</code> Translator, <code>A12</code> Illustrator, <code>A24</code> Introduction. <strong>List 74:</strong> 3-letter ISO 639-2/B codes (<code>eng</code>, <code>epo</code>, <code>fre</code>, <code>ger</code>, <code>jpn</code>, <code>kor</code>, <code>dut</code>, <code>afr</code>).' },
            { title: 'List 27 (Subject Scheme), List 64 (Status) &amp; List 144 (DRM)', badge: 'Discovery &amp; Rights', body: '<strong>List 27:</strong> <code>93</code> Thema, <code>10</code> BISAC, <code>01</code> Dewey DDC. <strong>List 64:</strong> <code>02</code> Forthcoming, <code>04</code> Active, <code>07</code> Out of Print. <strong>List 144:</strong> <code>00</code> <strong>No DRM (DRM-Free!)</strong>, <code>02</code> Watermark, <code>06</code> Readium LCP.' },
            { title: 'List 58 (Price Type), List 96 (ISO 4217 Currency) &amp; List 196 (Accessibility)', badge: 'Commerce &amp; EAA 2025+', badgeClass: 'warn', body: '<strong>List 58:</strong> <code>01</code> RRP excl. tax, <code>02</code> RRP incl. tax (UK books are 0% VAT!). <strong>List 96:</strong> <code>GBP, USD, EUR, JPY, KRW…</code>. <strong>List 196:</strong> EAA Accessibility declarations (<code>04</code> EPUB A11y 1.1, <code>81</code> WCAG 2.1, <code>85</code> AA, <code>10</code> No options disabled, <code>14</code> Alt text).' },
          ])}
        </div>

        <div class="mini-card help-card">
          <h3>Anatomy of an ONIX 3.0 / 3.1 Message — The Header &amp; 6 Product Blocks</h3>
          <p class="help-p">Unlike flat ONIX 2.1 records, every ONIX 3.0 / 3.1 <code>&lt;Product&gt;</code> is cleanly modularised into 6 numbered blocks so publishers can even transmit targeted partial updates (Notification Type <code>04</code>):</p>
          ${kvList([
            { title: 'Message <code>&lt;Header&gt;</code>', badge: 'Envelope', body: 'Identifies the sending publisher/imprint (<code>&lt;SenderName&gt;</code>, <code>&lt;EmailAddress&gt;</code>), UTC timestamp (<code>&lt;SentDateTime&gt;</code> in <code>YYYYMMDDThhmmZ</code>), and default language &amp; currency.' },
            { title: 'Block 1 · <code>&lt;DescriptiveDetail&gt;</code>', badge: 'Core Identity', badgeClass: 'clean', body: 'Format (List 150 <code>ProductForm</code>: <code>EA</code> EPUB, <code>BC</code> Paperback, <code>BB</code> Hardback), format detail (List 175: <code>E101</code> EPUB, <code>E200</code> Reflowable), DRM protection (List 144: <code>00</code> DRM-Free, <code>06</code> Readium LCP), <strong>Accessibility (List 196)</strong>, physical trim measures, titles (List 15), contributors (List 17), languages (List 74 ISO 639-2/B), page count, and subjects (List 27: <strong>Thema <code>93</code></strong>, BISAC <code>10</code>, Dewey DDC <code>01</code>).' },
            { title: 'Block 2 · <code>&lt;CollateralDetail&gt;</code>', badge: 'Marketing &amp; Cover', body: 'Marketing blurbs/descriptions (<code>TextType 03</code>), review quotes, author biographies, and cover/sample image URLs (<code>&lt;SupportingResource&gt;</code>).' },
            { title: 'Block 3 · <code>&lt;ContentDetail&gt;</code>', badge: 'Optional TOC', body: 'Optional chapter-by-chapter or anthology-story table-of-contents metadata for discovery indexing.' },
            { title: 'Block 4 · <code>&lt;PublishingDetail&gt;</code>', badge: 'Rights &amp; Dates', badgeClass: 'clean', body: 'Imprint, Publisher (List 45), Publishing Status (List 64: <code>02</code> Forthcoming, <code>04</code> Active, <code>07</code> Out of Print), Publication Date (<code>YYYYMMDD</code>), Copyright Year, and <strong>Sales Rights</strong> (<code>WORLD</code> or explicit ISO-3166 country inclusions/exclusions — crucial for KJV UK Crown Copyright or territory licences!).' },
            { title: 'Block 5 · <code>&lt;RelatedMaterial&gt;</code>', badge: 'Format Linking', body: 'Links your EPUB, 5×8″ Trade Paperback, Hardback, and Audiobook under a shared <code>&lt;WorkIdentifier&gt;</code> so retailers like Amazon &amp; Kobo merge all formats onto one product page!' },
            { title: 'Block 6 · <code>&lt;ProductSupply&gt;</code>', badge: 'Markets &amp; Prices', badgeClass: 'clean', body: 'Market territories, supplier details, availability status, and multi-currency retail/wholesale prices using List 58 (<code>01</code> RRP excl. tax, <code>02</code> RRP incl. tax, <code>03</code> Fixed retail price) and List 96 (<strong>ISO 4217</strong> currencies).' },
          ])}
        </div>

        <div class="mini-card help-card">
          <h3>Top Global ISO 4217 Currencies (ONIX List 96 — 33 Supported in Studio)</h3>
          <p class="help-p">Global digital &amp; print-on-demand distribution spans North America, Europe, East Asia, and emerging English/multilingual markets. Note that <strong>JPY (Japanese Yen)</strong> and <strong>KRW (South Korean Won)</strong> are <em>zero-decimal currencies</em> (price whole integers like <code>1500 JPY</code> or <code>14000 KRW</code>, never <code>.99</code>!):</p>
          ${kvList([
            { title: 'Tier 1 Reserve &amp; Major Western Markets', badge: 'USD · EUR · GBP · CAD · AUD · CHF', badgeClass: 'clean', body: '<code>USD</code> US Dollar ($) · <code>EUR</code> Euro (€ — Eurozone incl. Malta, Ireland, DE, FR, ES, IT) · <code>GBP</code> Pound Sterling (£ — UK &amp; Gibraltar) · <code>CAD</code> Canadian Dollar (C$) · <code>AUD</code> Australian Dollar (A$) · <code>CHF</code> Swiss Franc · <code>NZD</code> New Zealand Dollar (NZ$)' },
            { title: 'East &amp; South Asia Powerhouses (Incl. JPY &amp; KRW!)', badge: 'JPY · KRW · CNY · TWD · HKD · SGD · INR', badgeClass: 'clean', body: '<code>JPY</code> <strong>Japanese Yen (¥)</strong> — Amazon.co.jp, Rakuten Kobo JP · <code>KRW</code> <strong>South Korean Won (₩)</strong> — Kyobo, Aladin, Ridibooks, Google Play KR · <code>CNY</code> Chinese Yuan Renminbi (¥) · <code>TWD</code> New Taiwan Dollar (NT$ — Readmoo, Kobo TW) · <code>HKD</code> Hong Kong Dollar · <code>SGD</code> Singapore Dollar · <code>INR</code> Indian Rupee (₹) · <code>THB</code> Thai Baht · <code>MYR</code> Malaysian Ringgit · <code>IDR</code> Indonesian Rupiah · <code>PHP</code> Philippine Peso' },
            { title: 'Nordics, Central Europe, Latin America &amp; MENA', badge: 'NOK · SEK · DKK · PLN · BRL · MXN · TRY', body: '<code>NOK</code> Norwegian Krone (Bokbasen / EBOK.NO) · <code>SEK</code> Swedish Krona · <code>DKK</code> Danish Krone · <code>ISK</code> Icelandic Króna · <code>PLN</code> Polish Zloty · <code>CZK</code> Czech Koruna · <code>HUF</code> Hungarian Forint · <code>RON</code> Romanian Leu · <code>BRL</code> Brazilian Real · <code>MXN</code> Mexican Peso · <code>ZAR</code> South African Rand · <code>TRY</code> Turkish Lira (₺) · <code>ILS</code> Israeli New Shekel (₪) · <code>AED</code> UAE Dirham · <code>SAR</code> Saudi Riyal' },
          ])}
        </div>

        <div class="mini-card help-card">
          <h3>Key Crosswalks, European Accessibility Act (List 196) &amp; Version Control</h3>
          ${kvList([
            { title: 'MARC Relators (EPUB) ↔ ONIX List 17 Crosswalk', badge: 'Auto-Mapped in Studio', badgeClass: 'clean', body: '<code>aut → A01</code> (Author) · <code>edt → B01</code> (Editor) · <code>trl → B06</code> (Translator) · <code>ill → A12</code> (Illustrator) · <code>cov / bkd → A36</code> (Cover/Book Designer) · <code>wfw → A23</code> (Foreword) · <code>win → A24</code> (Introduction) · <code>wpr → A15</code> (Preface) · <code>cwt → B08</code> (Commentary) · <code>nrt → E07</code> (Narrator) · <code>com → C01</code> (Compiler).' },
            { title: 'EPUB BCP-47 ↔ ONIX List 74 (ISO 639-2/B) Gotcha!', badge: 'Bibliographic 3-Letter Codes', badgeClass: 'warn', body: 'EPUB uses 2-letter BCP-47 tags (<code>en, eo, nb, nn, mt, fr, de</code>), whereas ONIX 3.0 mandates 3-letter <strong>ISO 639-2/B</strong> bibliographic codes: <code>en → eng</code>, <code>eo → epo</code>, <code>nb → nob</code>, <code>nn → nno</code>, <code>mt → mlt</code>, <code>fr → fre</code> (not <code>fra</code>!), <code>de → ger</code> (not <code>deu</code>!), <code>el → gre</code>, <code>grc → grc</code>, <code>he → heb</code>, <code>ar → ara</code>. Studio converts these automatically!' },
            { title: 'List 196 — European Accessibility Act (EAA June 2025+) Compliance', badge: 'Mandatory in EU', badgeClass: 'warn', body: 'To sell e-books across EU storefronts (incl. Malta, Ireland, Germany, France), declare List 196 accessibility codes: <code>04</code> (EPUB Accessibility 1.1), <code>81</code> (WCAG 2.1), <code>85</code> (Level AA), <code>10</code> (No accessibility options disabled), <code>11</code> (TOC navigation), <code>13</code> (Reading order), <code>14</code> (Alt text), <code>22</code> (Language tagging), <code>36</code> (Reflowable text modifiable).' },
            { title: 'ONIX Feed Version Control &amp; Multi-Format Export in Studio', badge: 'Tab 7 in ONIX Studio', badgeClass: 'clean', body: 'Every time you prepare a trade submission, click <strong>💾 Commit Revision</strong> in ONIX Studio to store a SHA-256-verified snapshot (<code>v1.0</code>, <code>v1.1-ingram</code>…) inside SQLite <code>onix_revisions</code>. Use <strong>± Diff</strong> to inspect exact XML changes before sending, <strong>↺ Restore</strong> to roll back, and export one-click to <strong>.xml</strong>, <strong>.xlsx</strong> (Excel &amp; Apple Numbers), <strong>.xls</strong>, <strong>.ods</strong> (LibreOffice), <strong>.csv</strong>, or <strong>.tsv</strong>!' },
          ])}
          ${codeBlock('Minimal Valid ONIX for Books 3.0 Product Snippet (DRM-Free EPUB + Multi-Currency)', 'xml', `<?xml version="1.0" encoding="UTF-8"?>
<ONIXMessage release="3.0" xmlns="http://ns.editeur.org/onix/3.0/reference">
  <Header>
    <Sender><SenderName>Motley Press</SenderName></Sender>
    <SentDateTime>20261228T2000Z</SentDateTime>
  </Header>
  <Product>
    <RecordReference>motley.ea.9780306406157</RecordReference>
    <NotificationType>03</NotificationType>
    <ProductIdentifier><ProductIDType>15</ProductIDType><IDValue>9780306406157</IDValue></ProductIdentifier>
    <DescriptiveDetail>
      <ProductComposition>00</ProductComposition>
      <ProductForm>EA</ProductForm>
      <ProductFormDetail>E101</ProductFormDetail>
      <ProductFormDetail>E200</ProductFormDetail>
      <EpubTechnicalProtection>00</EpubTechnicalProtection>
      <TitleDetail><TitleType>01</TitleType><TitleElement><TitleElementLevel>01</TitleElementLevel><TitleText>Lilio</TitleText></TitleElement></TitleDetail>
      <Contributor><SequenceNumber>1</SequenceNumber><ContributorRole>A01</ContributorRole><PersonName>Edith Alleyne Sinnotte</PersonName></Contributor>
      <Language><LanguageRole>01</LanguageRole><LanguageCode>epo</LanguageCode></Language>
      <Subject><SubjectSchemeIdentifier>93</SubjectSchemeIdentifier><SubjectCode>FBA</SubjectCode></Subject>
    </DescriptiveDetail>
    <PublishingDetail>
      <Publisher><PublishingRole>01</PublishingRole><PublisherName>Motley Press</PublisherName></Publisher>
      <PublishingStatus>04</PublishingStatus>
      <SalesRights><SalesRightsType>01</SalesRightsType><Territory><RegionsIncluded>WORLD</RegionsIncluded></Territory></SalesRights>
    </PublishingDetail>
    <ProductSupply>
      <SupplyDetail>
        <ProductAvailability>20</ProductAvailability>
        <Price><PriceType>01</PriceType><PriceAmount>9.99</PriceAmount><CurrencyCode>GBP</CurrencyCode></Price>
        <Price><PriceType>01</PriceType><PriceAmount>1500</PriceAmount><CurrencyCode>JPY</CurrencyCode></Price>
        <Price><PriceType>01</PriceType><PriceAmount>14000</PriceAmount><CurrencyCode>KRW</CurrencyCode></Price>
      </SupplyDetail>
    </ProductSupply>
  </Product>
</ONIXMessage>`)}
        </div>
      `;

    case 'dib-marketing':
      return renderMarketingPlaybookSection({ kvList, callout, codeBlock, quoteBlock });

    case 'project-mgmt':
      return `
        <div class="mini-card help-card">
          <h3>15 · Project Management Encyclopaedia for E-Book &amp; Print Publishing</h3>
          <p class="help-p">Writing a single draft is creative craft; <strong>shipping a polished, error-free EPUB, print paperback, audiobook, ONIX feed, and launch campaign on schedule</strong> is project management. Borrowing the strongest, lightest pieces of classical and modern project management turns chaotic late-night sprints into calm, repeatable publishing releases.</p>
          ${callout('best', 'The Golden Rule of Methodology Selection', 'Never worship a framework for its own sake. Use <strong>Gantt + Critical Path</strong> when fixed external dates exist (printers, pre-orders, book fairs), <strong>Agile / Kanban</strong> while writing, editing, and typesetting iteratively, and <strong>PRINCE2 stage gates</strong> to protect your budget and quality bar.')}
        </div>

        <div class="mini-card help-card">
          <h3>How Gantt Charts Actually Work (Henry Gantt, 1910s)</h3>
          <p class="help-p">A <strong>Gantt chart</strong> maps <em>what must happen</em> on the vertical axis (your Work Breakdown Structure) against <em>when it happens</em> on the horizontal calendar axis. Unlike a flat to-do list, a true Gantt chart reveals <strong>concurrency</strong> (what can happen in parallel) and <strong>bottlenecks</strong> (what will delay launch day if it slips by a single day).</p>
          ${kvList([
            { title: '1. Work Breakdown Structure (WBS)', badge: 'Scope Tree', body: 'Decompose the book into deliverable-oriented phases (<em>1. Manuscript → 2. Editorial → 3. Design &amp; Typeset → 4. QA &amp; Proofing → 5. Distribution &amp; Launch</em>) until every leaf task is small enough to estimate honestly (0.5 to 5 days).' },
            { title: '2. Task Dependencies (The 4 Link Types)', badge: 'FS · SS · FF · SF', body: '<strong>Finish-to-Start (FS)</strong> — most common: Copy-editing must finish before XHTML typesetting starts. <strong>Start-to-Start (SS)</strong> — Cover art research can start as soon as developmental editing starts. <strong>Finish-to-Finish (FF)</strong> — Index/glossary finishes alongside final page proof. <strong>Start-to-Finish (SF)</strong> — rare: legacy edition retires only when revised edition goes live.' },
            { title: '3. Milestones (◆ Zero-Duration Gates)', badge: 'Decision Points', body: 'Markers with zero duration representing contractual or irreversible checkpoints: <em>◆ Manuscript Freeze</em>, <em>◆ Zero-Error EPUBCheck Sign-Off</em>, <em>◆ Print Proof Approved</em>, <em>◆ Pre-Order Upload Cutoff (KDP/Ingram)</em>.' },
            { title: '4. Critical Path Method (CPM) &amp; Float / Slack', badge: 'Schedule Math', badgeClass: 'warn', body: 'The <strong>Critical Path</strong> is the longest chain of dependent tasks from start to launch — it has <strong>zero float (slack)</strong>. Any 3-day slip on a critical-path task pushes launch back by 3 days. Tasks <em>off</em> the critical path (e.g. writing author bio or ordering ISBN barcodes early) have positive <strong>float</strong> and can slip slightly without hurting launch day.' },
            { title: '5. Baselines vs. Actuals &amp; Resource Levelling', badge: 'Tracking', body: 'Freeze your original schedule as a <strong>Baseline</strong> before production begins so you can see where slippage occurs (e.g. proofing always takes 2× longer than estimated) and feed that reality back into your next book’s estimates.' },
          ])}
          ${codeBlock('Worked 10-Week E-Book & 5×8″ Paperback Launch Gantt (Critical Path Marked with ===)', 'text', `TASK                                 W1  W2  W3  W4  W5  W6  W7  W8  W9  W10
1. Developmental & Copy Edit        [==========]
   ◆ Manuscript Freeze                          ◆
2. Cover Design (Parallel / SS)          [==============]
3. XHTML Typeset + House CSS                    [===========]
4. Pre-Flight + EPUBCheck + NVDA                            [======]
5. Print 5×8″ PDF + Proof Copy                              [==========]
6. ARC Readers & Errata Fixes                                   [======]
   ◆ Gold Master & SHA-256 Sign-Off                                     ◆
7. ONIX 3.0 + KDP / Kobo / Apple                                        [===]
8. Launch Week & Newsletter                                                 [===]

Legend: [===] Critical Path (0 float) · ◆ Zero-duration Milestone Gate`)}
        </div>

        <div class="mini-card help-card">
          <h3>Agile 101 — Manifesto, Backlog Hierarchy (Theme → Subtask), Scrum &amp; Kanban</h3>
          <p class="help-p"><strong>Agile</strong> replaces big-bang, 12-month-in-the-dark planning with short feedback loops, inspect-and-adapt cycles, and working increments. In publishing, Agile means compiling a readable EPUB every week — testing typography, links, and pacing early instead of discovering structural nightmares on launch eve.</p>
          ${kvList([
            { title: 'The 4 Agile Manifesto Values (Publishing Translation)', badge: 'Core Mindset', body: '<strong>Readers &amp; collaborators</strong> over rigid bureaucracy · <strong>Readable working EPUB increments</strong> over endless planning docs · <strong>Beta-reader collaboration</strong> over isolated perfectionism · <strong>Responding to editorial reality</strong> over blindly following a stale calendar.' },
            { title: 'Level 1 · Theme (Strategic Umbrella)', badge: 'Multi-Quarter', badgeClass: 'clean', body: 'A high-level strategic goal spanning multiple books or quarters. <em>Example:</em> <strong>“2026 Bilingual Literary Classics Imprint (English + Esperanto)”</strong>.' },
            { title: 'Level 2 · Epic (Major Deliverable)', badge: 'Multi-Sprint', badgeClass: 'clean', body: 'A substantial body of work too big for a single 1–2 week sprint, broken down into multiple User Stories. <em>Example:</em> <strong>“Produce &amp; Ship Lilio (EN + EO) EPUB 3.3 &amp; 5×8″ Trade Paperback”</strong>.' },
            { title: 'Level 3 · User Story (Reader-Centred Outcome)', badge: '1 Sprint', badgeClass: 'clean', body: 'Written as <em>“As a [persona], I want [goal] so that [value]”</em> with testable <strong>Acceptance Criteria</strong> &amp; <strong>Definition of Done (DoD)</strong>. <em>Example:</em> “As an Esperanto Kindle reader, I want clickable glossed footnotes and zero EPUBCheck errors so I can read smoothly on Paperwhite.”' },
            { title: 'Level 4 · Task (Concrete Sprint Work Unit)', badge: 'Half-Day to 2 Days', body: 'An actionable production job inside a story. <em>Example:</em> “Typeset Esperanto Chapters 1–6 in Studio XHTML and verify CSS drop-caps.”' },
            { title: 'Level 5 · Subtask (Granular Atomic Step)', badge: '15–90 Mins', body: 'A binary, checkable micro-step beneath a task. <em>Example:</em> “Run Style Guide Auto-Fix on ch03.xhtml”, “Verify <code>xml:lang="eo"</code>”, “Check <code>PRE-LINK-004</code> archive.org links”.' },
          ])}
          ${kvList([
            { title: 'Scrum (Time-Boxed 1–2 Week Sprints)', badge: 'Cadence', body: 'Uses a prioritised <strong>Product Backlog</strong>, <strong>Sprint Planning</strong> (commit to a Sprint Goal), relative sizing in <strong>Story Points</strong> (Fibonacci: <code>1, 2, 3, 5, 8, 13</code>), a 5-minute daily stand-up (Done / Next / Blockers), a <strong>Sprint Review</strong> (demo the compiled EPUB!), and a <strong>Sprint Retrospective</strong> (what to improve next sprint).' },
            { title: 'Kanban &amp; WIP Limits (Visual Continuous Flow)', badge: 'Best for Solo Presses', badgeClass: 'clean', body: 'No fixed sprints — chapters flow continuously across columns: <code>Backlog → Drafting → Editing → Typesetting → Pre-Flight/QA → Done</code>. Crucially, enforce <strong>WIP (Work-In-Progress) Limits</strong> (e.g. max 2 chapters in Typesetting at once): by <strong>Little’s Law</strong> (<em>Lead Time = WIP ÷ Throughput</em>), finishing before starting slashes delivery time and eliminates half-built books!' },
            { title: 'Scrumban (Hybrid Flow + Retrospectives)', badge: 'Sweet Spot', body: 'Combines Kanban’s pull-based board &amp; WIP limits with Scrum’s bi-weekly retrospectives and milestone reviews — ideal for a 1–5 person micropublisher.' },
          ])}
        </div>

        <div class="mini-card help-card">
          <h3>PRINCE2 (PRojects IN Controlled Environments) — All 7 Guiding Principles</h3>
          <p class="help-p">Born in UK government &amp; widely respected across Oxford, academic, and institutional publishing, <strong>PRINCE2</strong> is a process- and governance-driven method built to stop scope creep, runaway costs, and unclear ownership. A project is only truly PRINCE2 if it honours all <strong>7 Guiding Principles</strong>:</p>
          ${kvList([
            { title: '1. Ensure Continued Business Justification', badge: 'Principle 1', body: 'Every book project must have a living <strong>Business Case</strong> (target audience, realistic sales/grant/mission value vs. production cost). If costs double or the niche evaporates mid-way, you have explicit permission to pause, rescope, or kill it before sinking more capital.' },
            { title: '2. Learn from Experience', badge: 'Principle 2', body: 'Maintain a persistent <strong>Lessons Log</strong> (in Studio Notes!) across every book — recording font glitches, KDP bleed surprises, cover artist turnaround times, and marketing ROI — and review it at the start of every new project.' },
            { title: '3. Define Roles, Responsibilities &amp; Relationships', badge: 'Principle 3', body: 'Separates three core stakeholder interests: <strong>Business</strong> (Executive/Publisher funding the book), <strong>User</strong> (Reader Advocate demanding readability &amp; accessibility), and <strong>Supplier</strong> (Author, Typesetter, Cover Designer, Printer). Even as a solo founder, consciously wear one hat at a time!' },
            { title: '4. Manage by Stages', badge: 'Principle 4', body: 'Divide production into controlled management stages (<em>Initiation → Manuscript → Production/Typeset → Proof/QA → Launch</em>). Plan the overall book at high level, plan the <em>current</em> stage in detail, and hold a formal go/no-go gate before spending money on the next stage.' },
            { title: '5. Manage by Exception', badge: 'Principle 5', badgeClass: 'clean', body: 'Define explicit <strong>6 Tolerances</strong> up front — <strong>Time</strong> (±1 week), <strong>Cost</strong> (±10%), <strong>Quality</strong> (0 EPUBCheck errors), <strong>Scope</strong>, <strong>Risk</strong>, and <strong>Benefits</strong>. Team members work autonomously inside tolerances and only escalate when a tolerance is forecast to be breached.' },
            { title: '6. Focus on Products (Product-Based Planning)', badge: 'Principle 6', badgeClass: 'clean', body: 'Define exact <strong>Product Descriptions</strong> and objective Quality Criteria <em>before</em> writing task lists (e.g. “Reflowable EPUB 3.3 + NCX, 0 RSC-005 errors, Literata fallback, 1600×2560 RGB cover, ONIX 3.0 XML”). This prevents ambiguous “done-ish” handoffs.' },
            { title: '7. Tailor to Suit the Project', badge: 'Principle 7', body: 'Never drown a 40-page chapbook in enterprise paperwork. Keep PRINCE2 featherlight (a 1-page Business Case + Studio Tasks board) for solo titles, and scale up formal Stage Plans and Risk Registers for multi-author anthologies or institutional contracts.' },
          ])}
          ${callout('note', 'PRINCE2 7 Practices &amp; 7 Processes at a Glance', '<strong>7 Practices (formerly Themes):</strong> Business Case, Organizing, Quality, Plans, Risk, Issues, Progress. <strong>7 Processes:</strong> Starting Up a Project (SU) → Directing a Project (DP) → Initiating a Project (IP) → Controlling a Stage (CS) → Managing Product Delivery (MP) → Managing a Stage Boundary (SB) → Closing a Project (CP). Pair PRINCE2 governance on the outside with Agile Kanban on the inside (<strong>PRINCE2 Agile</strong>) for publishing perfection!')}
        </div>

        <div class="mini-card help-card">
          <h3>Other Notable Methodologies Applicable to E-Book Dev &amp; Publishing</h3>
          ${kvList([
            { title: 'Waterfall (Sequential Editorial Gatekeeping)', badge: 'Fixed Print Dates', body: 'Linear phase-by-phase execution (Acquisition → Copyedit → Proof → Print Press). Ideal when a litho offset printer or academic journal has immovable physical press slots and requirements are completely stable.' },
            { title: 'Lean Publishing &amp; Lean Six Sigma (Kaizen / Muda)', badge: 'Zero Waste', badgeClass: 'clean', body: 'Eliminates the 7 wastes (<em>Muda</em> — waiting on slow handoffs, rework from broken Word styles, over-engineering unused features). Champions continuous small improvements (<em>Kaizen</em>) and shipping early reader proofs to validate market demand before ordering 500 print copies.' },
            { title: 'Shape Up (Basecamp — 6-Week Appetite Cycles)', badge: 'Solo Dev-Publisher', badgeClass: 'clean', body: 'Replaces infinite backlogs with fixed-time, variable-scope <strong>Appetites</strong> (e.g. “We have a 6-week appetite to ship this annotated edition + 2-week cooldown for maintenance &amp; tools”). Cuts endless perfectionism with a clean circuit-breaker.' },
            { title: 'Critical Chain Project Management (CCPM — Theory of Constraints)', badge: 'Anti-Delay', body: 'Eliyahu Goldratt’s breakthrough: instead of padding every chapter with hidden safety margin (which gets eaten by Student Syndrome &amp; Parkinson’s Law), estimate aggressive 50%-confidence task durations and pool safety time into a single visible <strong>Project Buffer</strong> before launch day.' },
          ])}
        </div>
      `;

    case 'itil-service-mgmt':
      return `
        <div class="mini-card help-card">
          <h3>16 · ITIL 4 (and ITIL v5 Evolution) for Modern Digital Publishers</h3>
          <p class="help-p"><strong>ITIL</strong> (<em>Information Technology Infrastructure Library</em>) is the world’s leading framework for <strong>Service Management</strong> — turning ad-hoc heroics into reliable, repeatable <strong>Value Co-Creation</strong>. Whether you run a solo micropress selling direct EPUBs or a full editorial/production studio serving client authors (such as university presses or Oxford-grade digital imprints), ITIL stops small operational failures from eroding reader and author trust.</p>
          ${kvList([
            { title: 'The ITIL Service Value System (SVS)', badge: 'Architecture', body: 'Every request or publishing opportunity flows through 5 components to create Value: <strong>Guiding Principles</strong>, <strong>Governance</strong>, the <strong>Service Value Chain</strong> (<em>Plan · Improve · Engage · Design &amp; Transition · Obtain/Build · Deliver &amp; Support</em>), <strong>Management Practices</strong>, and <strong>Continual Improvement</strong>.' },
            { title: 'The 4 Dimensions of Service Management', badge: 'Balanced View', body: 'Never fix only software while ignoring people or suppliers. Balance all four: (1) <strong>Organizations &amp; People</strong> (skills, editorial roles), (2) <strong>Information &amp; Technology</strong> (Ebookbuild Studio, SQLite, Git, ONIX), (3) <strong>Partners &amp; Suppliers</strong> (freelance editors, KDP, IngramSpark, printers), and (4) <strong>Value Streams &amp; Processes</strong> (manuscript-to-reader workflow).' },
          ])}
        </div>

        <div class="mini-card help-card">
          <h3>All 7 ITIL Guiding Principles (Applied to Book Publishing)</h3>
          ${kvList([
            { title: '1. Focus on Value', badge: 'Principle 1', badgeClass: 'clean', body: 'Everything you do must map — directly or indirectly — to value for the reader, bookseller, library, or client author. Spend hours polishing chapter legibility, footnote usability, and cover clarity — not obscure CSS tricks no e-reader supports.' },
            { title: '2. Start Where You Are', badge: 'Principle 2', body: 'Observe and measure your actual current workflow before ripping everything out. Keep what already works (your clean Word styles, house CSS, existing backlist metadata) and upgrade the real bottlenecks one by one.' },
            { title: '3. Progress Iteratively with Feedback', badge: 'Principle 3', badgeClass: 'clean', body: 'Break big book launches and tool builds into small, shippable iterations. Send an early ARC EPUB to 10 real readers, inspect their feedback, refine, and repeat — never disappear for two years hoping the market agrees.' },
            { title: '4. Collaborate and Promote Visibility', badge: 'Principle 4', body: 'Hidden work breeds missed deadlines and duplicated effort. Share clear ONIX feeds, transparent proofing schedules, and visible errata logs with co-authors, translators, cover artists, and printers.' },
            { title: '5. Think and Work Holistically', badge: 'Principle 5', body: 'An e-book never lives in isolation. Typography, XHTML semantics, Paperwhite contrast, 5×8″ print trim, ISBN/ONIX metadata, archival links, website checkout, and customer support form one integrated reader experience.' },
            { title: '6. Keep It Simple and Practical', badge: 'Principle 6', badgeClass: 'clean', body: 'Use the minimum number of steps and tools required to deliver excellence. A single clean SQLite database (<code>studio.db</code>), semantic XHTML, and zero-bloat stylesheets always outperform fragile 14-plugin toolchains.' },
            { title: '7. Optimize and Automate', badge: 'Principle 7', badgeClass: 'clean', body: '<strong>Optimize first, automate second</strong> (automating a messy manual workflow only creates faster mess!). Once your XHTML conventions and checklist are clean, let Studio automate Pre-Flight, EPUBCheck, SHA-256 ARC checksums, Local History, and ONIX 3.0 generation.' },
          ])}
        </div>

        <div class="mini-card help-card">
          <h3>Core ITIL Management Practices Mapped to Publishing Operations</h3>
          <p class="help-p">ITIL organizes 34 practices into <em>General</em>, <em>Service</em>, and <em>Technical</em> management. These 9 core practices deliver 90% of the operational payoff for a publishing house (and tie directly into Studio’s built-in <strong>Business CRM → ITILv5 Service &amp; Request Catalog</strong>):</p>
          ${kvList([
            { title: 'Incident Management', badge: 'Restore Fast', badgeClass: 'err', body: '<em>Goal:</em> Restore normal reader experience as fast as possible after an unplanned disruption (e.g. broken KDP chapter upload, dead download link, wrong price). Fix the live file first; do deep root-cause analysis afterward.' },
            { title: 'Problem Management &amp; Known Error Database (KEDB)', badge: 'Kill Root Causes', badgeClass: 'warn', body: '<em>Goal:</em> Find and permanently eliminate the underlying root cause of recurring incidents (e.g. why ADE de-DRMed covers fail or why legacy DOCX exports inject <code>&amp;nbsp;</code>). Document workarounds and permanent fixes in Studio Notes.' },
            { title: 'Change Enablement', badge: 'Safe Updates', body: 'Classify updates into <strong>Standard Changes</strong> (pre-approved low-risk typo fixes), <strong>Normal Changes</strong> (revised 2nd edition with new ISBN/cover), and <strong>Emergency Changes</strong> (legal/errata pull) — always backed by Git &amp; Local History rollback plans.' },
            { title: 'Release &amp; Deployment Management', badge: 'Versioned Editions', body: 'Bundle tested edits into clean versioned releases (<code>v1.0.0 → v1.0.1</code>) with recorded SHA-256 ARC checksums, changelogs, and coordinated deployment across KDP, Apple Books, Kobo, IngramSpark, and direct store.' },
            { title: 'Service Catalogue &amp; Service Request Management', badge: 'Client Clarity', badgeClass: 'clean', body: 'If you offer typesetting, EPUB conversion, or cover design to other authors, publish a clear <strong>Service Catalogue</strong> with fixed deliverables, turnaround SLAs, and standard request intake forms (tracked in Studio’s CRM tab!).' },
            { title: 'Service Level Management (SLAs, OLAs &amp; XLAs)', badge: 'Reader Delight', body: 'Set realistic <strong>SLAs</strong> (commitments to clients/readers), <strong>OLAs</strong> (internal turnaround targets between editing and proofing), and modern <strong>XLAs (Experience Level Agreements)</strong> measuring genuine reader satisfaction, not just vanity speed.' },
            { title: 'Service Configuration Management (CMDB) &amp; IT Asset Management', badge: 'Single Source of Truth', body: 'Treat every ISBN, font licence (in Studio’s Font Licensing Manager), Wikimedia image attribution, cover PSD/Affinity source, and compiled EPUB hash as a tracked <strong>Configuration Item (CI)</strong>.' },
            { title: 'Continual Improvement (7-Step CSI Model)', badge: 'Compounding Quality', badgeClass: 'clean', body: 'Run the classic 7-step loop after every book release: (1) <em>What is the vision?</em> → (2) <em>Where are we now?</em> → (3) <em>Where do we want to be?</em> → (4) <em>How do we get there?</em> → (5) <em>Take action</em> → (6) <em>Did we get there?</em> → (7) <em>How do we keep momentum going?</em>' },
            { title: 'Information Security Management', badge: 'Cyber Essentials', body: 'Protect unpublished manuscripts, author PII, and store credentials: 2FA on KDP/Ingram/DNS, Studio’s Universal VCS <strong>TLS Guard</strong> anti-MITM pinning, encrypted backups, and portable offline SQLite snapshots.' },
          ])}
        </div>
      `;

    case 'publishing-business':
      return `
        <div class="mini-card help-card">
          <h3>17 · Running a Competitive Publishing Business: Moats, Niches &amp; Survival Economics</h3>
          <p class="help-p">Publishing is one of the most romantic — and brutally competitive — businesses on earth. Millions of new titles hit Amazon KDP and Ingram every year, ad costs climb relentlessly, and algorithmic feeds reward volume over craft. Yet <strong>disciplined, niche-focused micropublishers consistently build durable, profitable, deeply respected catalogues</strong>. Here is the unvarnished playbook.</p>
          ${callout('warn', 'The 4 Traps That Bankrupt New Indie Presses', '<strong>1. Generalist Catalogues:</strong> Publishing random genres destroys brand recognition and prevents cross-selling readers from Book 1 to Book 5.<br/><strong>2. Returnable Print Runs:</strong> Opting into bookstore returnability (55% wholesale discount + return shipping + damaged returns) without deep cash reserves can wipe out a small press 6 months after launch.<br/><strong>3. Cold Ads on a Single Book:</strong> Paying £0.50–£1.20 per click on Amazon Ads rarely breaks even on a single £3.99 e-book without a backlist.<br/><strong>4. Competing in AI-Slop Commodity Niches:</strong> Generic “beginner guides” and shallow summaries are flooded with zero-cost AI spam — never compete on cheapness.')}
        </div>

        <div class="mini-card help-card">
          <h3>The Unfair Advantage: Owning a Defensible Micro-Niche (“Category of One”)</h3>
          <p class="help-p">You cannot outspend Penguin Random House on airport tables — and you don’t need to. Big publishers need 15,000+ copies just to cover corporate overhead, leaving hundreds of passionate, high-value niches completely underserved. A lean micropublisher needs only 1,000–3,000 loyal readers to build a thriving business.</p>
          ${kvList([
            { title: 'Criterion 1 · Passionate, Identifiable Community', badge: 'Reachable', badgeClass: 'clean', body: 'Can you name 5 specific newsletters, podcasts, associations, forums, bookshops, or annual congresses where your ideal readers already gather? (e.g. <em>Universala Kongreso</em> &amp; OLE for Esperanto; classical/patristic societies for polytonic Greek; regional heritage societies for Mediterranean/Gibraltar history; specialist craft guilds).' },
            { title: 'Criterion 2 · Underserved Craft &amp; Typography Bar', badge: 'Quality Gap', badgeClass: 'clean', body: 'Look at the top 10 books in the niche: are they ugly scanned PDFs, broken Kindle auto-conversions, missing diacritics, or outdated 1990s editions? Delivering <strong>Oxford-calibre typography, spotless EPUB 3.3, real footnotes, and archival accuracy</strong> creates instant authority.' },
            { title: 'Criterion 3 · Multi-Book Backlist &amp; Collector Potential', badge: 'Series LTV', body: 'A reader who loves one thoughtfully edited book in a cohesive imprint immediately asks <em>“What else have you published?”</em> — think <strong>NYRB Classics</strong>, <strong>Fitzcarraldo Editions</strong>, or <strong>Loeb Classical Library</strong> where the spine design itself signals trust.' },
            { title: 'Criterion 4 · Direct-Sales &amp; Institutional Viability', badge: '90%+ Margin', body: 'Does the niche support direct website bundles (signed paperback + DRM-free EPUB + PDF) and bulk non-returnable orders from museums, universities, heritage gift shops, churches, or libraries?' },
            { title: 'Criterion 5 · AI-Proof Human Authority', badge: 'Durable Moat', badgeClass: 'clean', body: 'Original scholarship, lived expertise, authentic literary translation, verified <code>archive.org</code> citations, curatorial introductions, and bespoke design cannot be replicated by commodity LLM generators.' },
          ])}
        </div>

        <div class="mini-card help-card">
          <h3>Dunbar’s Number (~150), Corporate Psychology &amp; Why Lean SMEs Out-Execute Giants</h3>
          <p class="help-p"><strong>Dunbar’s number (~150 stable social relationships)</strong> is not a rigid biological wall — modern reanalyses debate the exact primate-brain extrapolation — yet as an <strong>organisational design heuristic</strong> it explains precisely why corporate psychology warps as headcount climbs, and why disciplined SMEs and micropublishers consistently beat bloated enterprises on speed and signal-to-noise.</p>
          ${callout('best', 'The Combinatorics Engine: Pairwise Coordination Channels = n(n − 1) / 2', 'Communication overhead does not grow linearly with staff count — it explodes quadratically. Every extra layer of approvals and handoffs eats creative throughput long before headcount looks huge on paper.')}
          <h4 style="margin:10px 0 6px;font-size:12.5px;color:var(--accent)">How Coordination &amp; Corporate Psychology Shift by Cohort Size</h4>
          ${kvList([
            { title: '5 People → 10 Pairwise Links', badge: 'Direct Trust · Implicit Context', badgeClass: 'clean', body: '<strong>Psychology:</strong> High personal ownership, instant feedback, zero performative politics. Every person sees the whole book from manuscript to customer.' },
            { title: '15 People → 105 Pairwise Links', badge: 'Lightweight Standups · Shared Norms', badgeClass: 'clean', body: '<strong>Psychology:</strong> First sub-cliques appear; clear domain ownership becomes necessary, yet reputation and craft remain directly visible.' },
            { title: '50 People → 1,225 Pairwise Links', badge: 'Pods · Written Specs · Defined Leads', body: '<strong>Psychology:</strong> Early silos begin forming; <em>“who actually owns this?”</em> grows hazy unless interfaces and decision rights are explicitly documented.' },
            { title: '150 People → 11,175 Pairwise Links (Dunbar Threshold)', badge: 'Middle Layers · Ticketing · Policy', badgeClass: 'warn', body: '<strong>Psychology:</strong> Anonymity rises sharply; reputation-based trust thins out and formal policy replaces lived familiarity.' },
            { title: '300+ People → 44,850+ Pairwise Links', badge: 'Committees · CABs · Compliance Theatre', badgeClass: 'err', body: '<strong>Psychology:</strong> Risk aversion, diffusion of responsibility, endless slide decks, and multi-week change-board queues.' },
          ])}
          <h4 style="margin:12px 0 6px;font-size:12.5px;color:var(--accent)">Four Shifts in Corporate Psychology Above the ~150 Threshold</h4>
          <ol class="help-list">
            <li><strong>Trust Shifts from Reputational to Procedural:</strong> Below ~150, everyone knows who ships cleanly, who panics, and who cuts corners. Above it, leadership substitutes bureaucracy (RACI matrices, vendor committees, multi-stage sign-offs) for shared context.</li>
            <li><strong>Incentives Diverge from Outcomes:</strong> In large organisations, internal visibility and <em>not being blamed</em> often beat shipping great books. Defensive CYA documentation, endless status syncs, and SaaS tool sprawl (five overlapping platforms because nobody has authority to retire one) become rational career strategies.</li>
            <li><strong>Psychological Safety Fractures by Distance:</strong> People speak candidly inside their immediate inner circle; across distant divisions, honest feedback hardens into formal escalations, tickets, or political slide decks.</li>
            <li><strong>Conway’s Law Hardens:</strong> Org charts dictate architecture and publishing workflows. Fragmented departments build fragmented systems — then hire extra coordinators solely to glue the seams back together.</li>
          </ol>
          <h4 style="margin:12px 0 6px;font-size:12.5px;color:var(--accent)">Why Well-Run SMEs &amp; Micropublishers Are Leaner and More Efficient</h4>
          <ul class="help-list">
            <li><strong>Shorter Feedback Loops:</strong> An editor, designer, and founder can spot a typesetting flaw, agree on the fix, rebuild the EPUB, and ship an update in an afternoon — zero three-week change-board queue.</li>
            <li><strong>Higher Blast-Radius Accountability:</strong> In a 5-, 20-, or 80-person firm, nobody can hide behind abstraction layers. Everyone’s work is legible, raising generalist craft and pride.</li>
            <li><strong>Lower Coordination Tax &amp; Licensing Drag:</strong> Fewer handoffs, no enterprise seat/CAL sprawl, and cohesive single-tool stacks (like Ebookbuild Studio!) instead of bloated corporate theatre.</li>
            <li><strong>Selective Specialisation:</strong> SMEs rent narrow expertise on demand (a specialist proofreader, legal rights adviser, illustrator, or open-source stack) only where it yields genuine leverage instead of carrying permanent overhead for edge cases.</li>
          </ul>
          ${callout('warn', 'The Honest Caveat (Never Romanticise Smallness)', 'SMEs are <strong>not</strong> automatically efficient — smallness merely removes the cushion. A badly run SME suffers from <strong>single-point-of-failure fragility</strong> (one person holding all tribal knowledge and passwords), founder bottlenecks, neglected backups/security, and chaotic scope creep. Famous “stay-small” playbooks — such as <strong>W. L. Gore</strong> splitting plants and business units whenever headcount approaches ~150 — succeed because they pair <strong>small human boundaries with explicit interfaces and clean systems</strong>, not because they reject structure.')}
        </div>

        <div class="mini-card help-card">
          <h3>Organisational Siloing &amp; Allan Dib’s Recommendations on Being Agile</h3>
          <p class="help-p">Even small publishing houses can sabotage themselves the moment editorial, cover design, EPUB engineering, and marketing stop talking to one another. <strong>Organisational siloing</strong> — where each function protects its own turf, tools, and jargon — is one of the primary reasons legacy publishers move at glacial speed while nimble micropublishers run circles around them.</p>
          ${kvList([
            { title: 'Why Siloing Kills Publishing Businesses (Conway’s Law in Action)', badge: 'Anti-Pattern', badgeClass: 'err', body: 'In traditional houses, <em>Editorial</em> acquires a book without consulting <em>Marketing</em> on audience demand; <em>Production</em> typesets an EPUB without consulting <em>Design</em> on thumbnail legibility; and <em>IT/Metadata</em> uploads ONIX feeds months late. Readers end up experiencing the company’s internal org chart as broken links, mismatched blurbs, and late launches!' },
            { title: 'Breaking Silos with Cross-Functional Craft &amp; Shared Visibility', badge: 'ITIL Principle 4', badgeClass: 'clean', body: 'Keep one shared source of truth (<code>metadata.json</code> + <code>studio.db</code> + Git repo) where editorial quality, typographic design, ONIX metadata, and launch marketing evolve together from Day 1 — never “thrown over the wall” at the end.' },
            { title: 'Allan Dib’s Recommendations on Being Agile (<em>Lean Marketing</em> &amp; <em>1-Page Marketing Plan</em>)', badge: 'Dib Agile Playbook', badgeClass: 'clean', body: 'Allan Dib stresses that small businesses hold one unbeatable superpower over corporate giants: <strong>speed and agility</strong>. Instead of writing 80-page marketing plans or waiting 18 months for committee approval:<br/>• <strong>Ship Lean MVPs &amp; Test Early:</strong> Validate book concepts, titles, subtitles, and cover thumbnails with real target readers before investing thousands.<br/>• <strong>Short Feedback Loops Over Perfectionism:</strong> Treat every launch email, lead magnet, and back-matter CTA as a fast measurable experiment — keep what converts, kill what doesn’t.<br/>• <strong>Act Like a Speedboat, Not an Oil Tanker:</strong> Pivot rapidly when a niche responds (e.g. a breakout graded reader or bilingual restoration) while legacy publishers are still booking Q3 steering meetings.<br/>• <strong>Systematise Without Bureaucratising:</strong> Turn winning experiments into simple 1-page repeatable checklists inside Studio’s CRM so agility scales without chaos.' },
          ])}
        </div>

        <div class="mini-card help-card">
          <h3>Unit Economics, Pricing &amp; The Backlist Flywheel</h3>
          ${kvList([
            { title: 'Know Your True Break-Even Before Spending £1', badge: 'Cashflow', body: 'Separate <strong>Fixed Costs</strong> (editing, proofreading, cover art, ISBN block, font licences, marketing) from <strong>Variable Costs</strong> (POD print cost per copy + retailer commission 30%–55% + KDP delivery fee). Divide Fixed Costs by Net Profit Per Copy to know your exact break-even unit count.' },
            { title: 'Direct-to-Reader DRM-Free Bundles (Your Highest-Margin Channel)', badge: '90–95% Net', badgeClass: 'clean', body: 'Selling direct via Payhip, WooCommerce, Shopify, or BookFunnel keeps ~92% after Stripe fees AND gives you the reader’s email permission — whereas Amazon keeps 30%–65% and hides who bought your book. Offering <strong>DRM-free EPUB + PDF</strong> builds fierce reader loyalty.' },
            { title: 'The Backlist Flywheel (Why Book 3 Changes Everything)', badge: 'Compounding', body: 'If Book 1 nets £3.00 and costs £4.00 in ads to acquire a reader, you lose £1.00. When you have 5 cohesive books in your imprint and 40% of readers buy 3 more books via your newsletter &amp; back-of-book links, each reader is worth £10–£18 — suddenly your marketing turns sustainably profitable!' },
            { title: 'Wide Distribution + Libraries + Special Sales', badge: 'Resilience', body: 'Never build your entire livelihood on one retailer’s algorithm (KDP account bans happen!). Distribute wide (Kobo, Apple Books, Barnes &amp; Noble, Draft2Digital, IngramSpark), enable <strong>Library channels</strong> (OverDrive/Libby, BorrowBox, Hoopla — strong steady revenue for non-fiction &amp; classics), and pitch <strong>non-returnable Special Sales</strong> directly to heritage shops and societies at 45–50% off retail.' },
            { title: 'Treat Your Colophon &amp; Brand Like an Asset', badge: 'Imprint Trust', body: 'Consistent spine grids, honest copyright &amp; font-licence colophons, crisp metadata (ONIX 3.0 + Dewey DDC + BISAC/THEMA), and zero-error EPUBs compound over years into a press readers and institutions actively seek out by name.' },
          ])}
          ${codeBlock('Copyable Publishing Business & Pre-Launch Feasibility Checklist', 'markdown', `# Title Feasibility & Launch Checklist
- [ ] Niche & Reader Persona: Named 5 communities/newsletters where readers gather
- [ ] PRINCE2 Business Case: Fixed costs budgeted; break-even units calculated
- [ ] Rights & Assets Cleared: Text copyright / PD proof, Wikimedia TASL credits, font e-book licences
- [ ] Technical Quality Gate: 0 Pre-Flight errors, 0 W3C EPUBCheck errors, Paperwhite & NVDA pass
- [ ] Metadata & Discovery: Unique ISBN per format, ONIX 3.0 XML, Dewey DDC, 7 keywords, blurb tested
- [ ] Direct Channel Ready: DRM-free EPUB+PDF bundle live + email reader magnet in back matter
- [ ] Post-Launch ITIL CSI: Logged lessons learned, errata tracker open, 30-day review scheduled`)}
        </div>

        <div class="mini-card help-card">
          <h3>BookBub &amp; High-ROI Book Marketing Platforms</h3>
          <p class="help-p">Paid social algorithms burn micropublisher cash quickly. Dedicated reader-discovery newsletters and galley networks outperform general ad networks because every subscriber explicitly opted in to buy books:</p>
          ${kvList([
            { title: 'BookBub Featured Deals', badge: 'Gold Standard', badgeClass: 'clean', body: 'Curated daily deal newsletter reaching millions of voracious genre readers. Competitive to land (typically requires strong cover, clean metadata, social proof/reviews, and a steep temporary discount to £0.99/$0.99 or Free), yet a single Featured Deal routinely shifts thousands of copies and ignites series read-through across Amazon, Kobo, Apple Books, and Google Play.' },
            { title: 'BookBub Ads (Self-Serve CPM / CPC)', badge: 'Always Available', badgeClass: 'clean', body: 'Open to every publisher without editorial approval. Target readers who specifically follow comparable authors (e.g. targeting fans of Barbara Pym, Shirley Jackson, or Muriel Spark for a Virginia Moriconi edition) and filter cleanly by retailer (Kobo, Apple, Google Play, Kindle) and country.' },
            { title: 'Chirp (BookBub’s Audiobook Deals) &amp; New Release Alerts', badge: 'Ecosystem', badgeClass: 'muted', body: 'Chirp runs limited-time DRM-free audiobook promotions with zero subscription wall; building your BookBub Author Followers triggers automatic New Release Alerts whenever a fresh edition drops.' },
            { title: 'Promo Stack Companions (BookFunnel · NetGalley · Written Word Media)', badge: 'Launch &amp; Backlist', badgeClass: 'muted', body: 'Pair <strong>BookFunnel</strong> (effortless reader-magnet &amp; ARC delivery), <strong>NetGalley / Edelweiss+</strong> (pre-pub librarian &amp; reviewer galleys), and <strong>Freebooksy / Bargain Booksy / Fussy Librarian</strong> for predictable price-pulse promotions on backlist titles.' },
          ])}
        </div>

        <div class="mini-card help-card">
          <h3>Microsoft 365 vs Google Workspace — Studio Operational Recommendation</h3>
          <div class="help-callout"><strong>Rule of Thumb for Micropublishers:</strong> When you are a solo founder, lean standalone tools (your domain email + Git + Ebookbuild Studio) keep overhead near zero. <strong>As soon as your publishing company employs more than 1 permanent staff member</strong>, adopt either <strong>Microsoft 365 Business</strong> or <strong>Google Workspace</strong> — shared domain mailboxes (<code>rights@</code>, <code>editorial@</code>), centralised MFA/SSO offboarding, shared calendars, versioned contracts/royalty sheets, and audit logs immediately pay for themselves and prevent single-point-of-failure chaos.</div>
          ${kvList([
            { title: 'Microsoft 365 Business (Standard / Premium)', badge: 'Best for Word/Excel &amp; Windows', badgeClass: 'clean', body: '<strong>Strengths:</strong> Full desktop Word (still the universal format authors &amp; freelance copy-editors send with Track Changes), Excel (royalty/ONIX spreadsheets), Exchange Online shared mailboxes (free!), SharePoint/OneDrive permissions, Teams, and Intune device security on Business Premium.<br/><strong>Watch-outs:</strong> Heavier admin surface (Entra ID + SharePoint + Exchange portals); avoid buying enterprise E3/E5 theatre when Business Standard/Premium covers SMEs cleanly.' },
            { title: 'Google Workspace (Business Standard / Plus)', badge: 'Best for Browser-First &amp; Simplicity', badgeClass: 'clean', body: '<strong>Strengths:</strong> Effortless browser-native collaboration in Docs/Sheets/Shared Drives, clean single Admin Console, superb spam filtering in Gmail, seamless multi-OS support (Windows/Linux/Mac), and rock-solid uptime with minimal IT overhead.<br/><strong>Watch-outs:</strong> Complex Word Track Changes and macro-heavy Excel royalty workbooks occasionally lose subtle formatting on round-trip conversion.' },
            { title: 'Non-Negotiables Whichever You Pick (>1 Staff)', badge: 'IT Hygiene', badgeClass: 'warn', body: 'Enforce hardware/app MFA for every seat; put production manuscripts in <strong>Git</strong> (not just OneDrive/Drive sync folders!) to avoid sync-conflict duplicates; use role aliases (<code>press@</code>, <code>submissions@</code>) rather than personal inboxes; and maintain an offline backup outside the cloud tenant (3-2-1 rule).' },
          ])}
        </div>
      `;

    case 'grc-gdpr-ip':
      return `
        <div class="mini-card help-card">
          <h3>GRC 101 — Governance, Risk &amp; Compliance for Micropublishers</h3>
          <p class="help-p"><strong>GRC (Governance, Risk, and Compliance)</strong> is the structured discipline of aligning business objectives with sound decision-making, proactive risk management, and legal/regulatory adherence — without drowning a lean SME in enterprise bureaucracy. <em>(Practical publisher reference; consult a qualified solicitor/attorney for binding legal advice.)</em></p>
          ${kvList([
            { title: 'G — Governance (Who Decides &amp; How)', badge: 'Pillar 1', badgeClass: 'clean', body: 'Clear ownership of contracts, ISBN registrations, financial sign-off, editorial sign-off, brand guidelines, and backup custody. Even a 1–5 person press needs written policies for author agreements, royalty accounting, and incident response.' },
            { title: 'R — Risk Management (Likelihood × Impact)', badge: 'Pillar 2', badgeClass: 'warn', body: 'Maintain a lightweight <strong>Risk Register</strong> covering copyright/libel exposure, single-platform dependency (e.g. KDP account suspension), data loss (3-2-1 backups + Git), supply-chain print disruption, and cyber/phishing threats. For each risk choose one of four treatments: <em>Avoid, Mitigate, Transfer (insurance/contract), or Accept</em>.' },
            { title: 'C — Compliance (Laws, Standards &amp; Contracts)', badge: 'Pillar 3', badgeClass: 'muted', body: 'Proving adherence to statutory laws (UK/EU GDPR, EU Accessibility Act, GPSR, tax/VAT, legal deposit), retailer rules (KDP/Apple/Kobo content &amp; AI disclosures), and third-party licences (font embedding rights, Wikimedia CC BY-SA attribution, ISBN agency rules). Studio’s <strong>CRM → Compliance</strong> tab tracks these obligations directly.' },
          ])}
        </div>

        <div class="mini-card help-card">
          <h3>UK &amp; EU Regulations Every Publisher Must Know</h3>
          ${kvList([
            { title: 'EU GDPR &amp; UK GDPR + PECR (Privacy &amp; Mailing Lists)', badge: 'Data Protection', badgeClass: 'warn', body: 'Applies whenever you collect emails (reader magnets, newsletters, author submissions, direct e-book store orders) from UK/EU residents. Core duties: <strong>Lawful Basis</strong> (explicit opt-in consent for marketing or contract necessity for fulfilling an order), <strong>Data Minimisation</strong>, a clear <strong>Privacy Notice</strong>, <strong>Right to Erasure / Access (DSAR)</strong> within 1 month, <strong>Data Processing Agreements (DPAs)</strong> with your mailer/storefront, and <strong>72-hour breach reporting</strong> to the ICO (UK) or EU supervisory authority. UK companies processing personal data also pay the annual <strong>ICO Data Protection Fee</strong> (typically £52/yr for micro-organisations).' },
            { title: 'EU Accessibility Act (EAA · Directive 2019/882 — In Force June 2025)', badge: 'Mandatory for E-Books', badgeClass: 'warn', body: 'Requires commercial e-books sold into the EU to meet EPUB Accessibility 1.1 / WCAG 2.1 AA (semantic headings, <code>alt</code> text, <code>xml:lang</code> tags, logical reading order, no accessibility-blocking DRM, and ONIX List 196 accessibility metadata). Micro-enterprises (&lt;10 staff &amp; &lt;€2M turnover) have narrow exemptions in some member states, yet major EU retailers still enforce compliance across all feeds.' },
            { title: 'EU General Product Safety Regulation (GPSR · Dec 2024)', badge: 'Print Books in EU/NI', badgeClass: 'warn', body: 'Applies to physical consumer products (including printed paperbacks &amp; hardbacks) placed on the EU/Northern Ireland market: requires publisher name, postal address, electronic contact, product identifier (ISBN), and an <strong>EU Authorised Representative / Responsible Person</strong> if the publisher is outside the EU.' },
            { title: 'EU Digital Services Act (DSA) &amp; EU AI Act', badge: 'Digital &amp; AI Disclosure', badgeClass: 'muted', body: 'The DSA enforces trader transparency on online marketplaces; the EU AI Act (phased 2025–2026) mandates transparency for synthetic/AI-generated content and respects text-and-data-mining (TDM) opt-out reservations (<code>tdm-reservation</code> metadata in EPUB/web).' },
            { title: 'UK &amp; EU Legal Deposit &amp; VAT on E-Books', badge: 'Statutory', badgeClass: 'clean', body: 'Under the UK Legal Deposit Libraries Act 2003, UK publishers must deposit one copy of every published UK print book with the <strong>British Library</strong> within 1 month (plus up to 5 other legal deposit libraries on request). UK VAT on qualifying e-books and print books is <strong>0% (zero-rated)</strong>; EU member states apply reduced e-book VAT rates (collected via EU VAT OSS or marketplace facilitator rules).' },
          ])}
        </div>

        <div class="mini-card help-card">
          <h3>United States Privacy, Marketing &amp; Consumer Rules</h3>
          ${kvList([
            { title: 'CAN-SPAM Act (FTC · Commercial Email)', badge: 'US Email Law', badgeClass: 'warn', body: 'Every marketing email to US readers MUST include: accurate header/sender info, a non-deceptive subject line, a <strong>valid physical postal address</strong> (PO Box or registered agent address is fine), and a working <strong>one-click unsubscribe</strong> honoured within 10 business days.' },
            { title: 'CCPA / CPRA (California) &amp; US State Privacy Patchwork', badge: 'State Privacy', badgeClass: 'muted', body: 'California’s CCPA/CPRA (plus Virginia, Colorado, Connecticut, Texas, and 15+ other states) grants residents rights to know, delete, and opt out of sale/sharing of personal data. Small presses below revenue/record thresholds are often exempt from full CCPA, yet honouring GDPR-grade hygiene automatically satisfies almost every US state law.' },
            { title: 'COPPA (Children Under 13) &amp; FTC Endorsement Guides', badge: 'Youth &amp; Reviews', badgeClass: 'warn', body: '<strong>COPPA</strong> strictly forbids collecting personal data from children under 13 without verifiable parental consent (never run newsletter sign-ups inside kids’ e-books!). <strong>FTC Endorsement Guides</strong> require clear disclosure when a reviewer received a free ARC or paid promotion.' },
            { title: 'US Copyright Registration &amp; Library of Congress (CIP / PCN)', badge: 'Publishing', badgeClass: 'clean', body: 'Copyright exists automatically on creation, but timely registration with the <strong>U.S. Copyright Office</strong> unlocks statutory damages and attorney’s fees in US federal court. Apply for a Library of Congress Control Number (LCCN) before printing US editions.' },
          ])}
        </div>

        <div class="mini-card help-card">
          <h3>Intellectual Property (IP) 101 for Book Publishers</h3>
          ${kvList([
            { title: 'Copyright &amp; Berne Convention (Automatic Global Protection)', badge: 'Literary &amp; Artistic Works', badgeClass: 'clean', body: 'Protects original expression (text, illustrations, cover art, translations, annotations, and — in the UK — 25-year typographical arrangement copyright) — never bare ideas, titles, or historical facts. Standard term across UK, EU, US, Australia, Norway &amp; Malta is <strong>life of the author + 70 years</strong> (post-1978 US works; pre-1978 US works follow complex publication/renewal rules — anything published in the US before 1931 is Public Domain as of 2026; Mexico is life + 100!). Always verify copyright in <em>every</em> territory you distribute to.' },
            { title: 'Fair Dealing (UK/Commonwealth) vs. Fair Use (US) — What They Actually Mean!', badge: 'Crucial Distinction · Not a Free Pass', badgeClass: 'warn', body: '<strong>1. US Fair Use (17 U.S.C. § 107):</strong> An open-ended, flexible <strong>four-factor balancing test</strong> weighed case-by-case by a federal judge: (a) <em>Purpose &amp; character</em> (commercial vs. non-profit, and especially whether your use is <strong>transformative</strong> — adding new meaning, criticism, or commentary rather than merely republishing), (b) <em>Nature of the source work</em> (factual works get more leeway than unpublished or highly creative fiction/poetry), (c) <em>Amount &amp; substantiality</em> (taking even 300 words can fail if it is the “heart of the work”!), and (d) <em>Market effect</em> (does your book act as a market substitute?). <strong>Hard truth:</strong> Fair Use is an <em>affirmative legal defence</em> decided in court, NOT a magical shield against receiving a cease-and-desist letter!<br/><strong>2. UK &amp; Commonwealth Fair Dealing (CDPA 1988 §§ 29–30A):</strong> Narrower and strictly tied to a <strong>closed statutory list of purposes</strong> — non-commercial research/private study, criticism or review, quotation (post-2014 UK reform), reporting current events, and caricature/parody/pastiche — ALWAYS requiring <strong>sufficient acknowledgement</strong> of author/title and genuine fairness (no commercial substitution). Song lyrics and in-copyright poetry are notoriously litigious under both systems.<br/><strong>3. Cultural Flashpoint — “Where’s the Fair Use?” (#WTFU · Nostalgia Critic / Doug Walker, Feb 2016):</strong> Doug Walker’s landmark 2016 video essay exposed how automated platform enforcement (YouTube’s Content ID and hair-trigger DMCA bots) routinely ignores lawful Fair Use criticism and parody — freezing revenue or deleting work <em>first</em> and forcing small creators to risk legal escalation to appeal. Independent book publishers face the exact same algorithmic asymmetry on Amazon KDP and social platforms, so keep rock-solid provenance records for every quotation!<div style="display:flex;flex-wrap:wrap;gap:5px;margin-top:6px"><button type="button" class="small-btn" data-help-url="https://fairuse.stanford.edu/">🏛 Stanford Copyright &amp; Fair Use Center ↗</button> <button type="button" class="small-btn" data-help-url="https://ogc.harvard.edu/pages/copyright-and-fair-use">🎓 Harvard Copyright &amp; Fair Use Guide ↗</button> <button type="button" class="small-btn" data-help-url="https://www.copyright.gov/fair-use/">⚖ U.S. Copyright Office Fair Use Index ↗</button> <button type="button" class="small-btn" data-help-url="https://www.gov.uk/guidance/exceptions-to-copyright">🇬🇧 UK IPO Exceptions to Copyright ↗</button> <button type="button" class="small-btn" data-help-url="https://en.wikipedia.org/wiki/Where%27s_the_Fair_Use%3F">🎬 Where’s the Fair Use? (#WTFU) ↗</button></div>' },
            { title: 'Trademarks (® / ™ / ℠) &amp; Nominative Fair Use', badge: 'Brands in Prose', badgeClass: 'muted', body: 'Trademarks protect brand identifiers in commerce (registered with UK IPO, USPTO, or EUIPO). Mentioning real brands accurately in fiction or non-fiction (<em>nominative use</em>) is lawful — capitalise them properly (e.g. <em>Kindle</em>, <em>BookBub</em>, <em>Hoover</em>), never imply endorsement, and avoid genericising active marks. Studio’s <code>brands_trademarks</code> dictionary flags mark status automatically!' },
            { title: 'Moral Rights (Paternity &amp; Integrity) &amp; Translations', badge: 'Author Rights', badgeClass: 'muted', body: 'Under UK/European law, authors hold <strong>moral rights</strong> to be identified as author (paternity) and to object to derogatory treatment (integrity). Translations create a <em>separate</em> copyright in the translation itself (e.g. translating 1918 PD <em>Lilio</em> into English creates a brand-new copyright in your English translation!).' },
            { title: 'Font Licences, Stock/Wikimedia Images &amp; Defamation/Libel', badge: 'Hidden Pitfalls', badgeClass: 'warn', body: '<strong>Fonts:</strong> Desktop font licences do NOT automatically permit EPUB embedding — prefer SIL OFL 1.1 fonts (Charis SIL, Literata, Source Serif 4, Gentium) or buy explicit e-book embedding licences.<br/><strong>Images:</strong> Verify CC BY-SA / Public Domain provenance and keep TASL attribution + archive mirrors.<br/><strong>Defamation:</strong> UK libel law is claimant-friendly — verify every factual claim about living individuals with contemporaneous primary sources.' },
          ])}
        </div>

        <div class="mini-card help-card">
          <h3>Global Copyright Terms by Country &amp; Public Domain Traps</h3>
          ${kvList([
            { title: 'United Kingdom &amp; European Union', badge: 'Life + 70 Years', badgeClass: 'clean', body: 'Standard term is <strong>life of the author + 70 years</strong> (expiring 31 December; as of 2026, authors who died in or before 1955 are PD). Watch UK quirks: <strong>25-year typographical arrangement copyright</strong> on published editions, <strong>Crown Copyright</strong> (50 yrs published / 125 yrs unpublished; perpetual Royal Prerogative for KJV/BCP in England &amp; Wales), and the notorious <strong>UK “2039 Rule”</strong> keeping pre-1989 unpublished manuscripts under copyright until 31 Dec 2039 regardless of how long ago the author died!' },
            { title: 'United States', badge: 'Rolling Jan 1 PD + Renewal Maze', badgeClass: 'warn', body: '• <strong>Published before 1931 (as of 2026):</strong> Public Domain in the US.<br/>• <strong>1931–1963:</strong> 95 years from publication ONLY if copyright was formally renewed after 28 years (thousands of unrenewed works fell into US PD!).<br/>• <strong>1964–1977:</strong> 95 years from publication (auto-renewed).<br/>• <strong>1978 onward:</strong> Life + 70 years (corporate / work-for-hire: 95 years from publication or 120 years from creation).<br/>• <strong>URAA (1996) Trap:</strong> Foreign works that lacked US formalities were <em>restored</em> into US copyright if still protected in their home country on 1 Jan 1996.' },
            { title: 'Canada, Australia, New Zealand, Japan &amp; Mexico', badge: 'Key International Variations', badgeClass: 'muted', body: '• <strong>Canada:</strong> Extended from life + 50 to <strong>life + 70</strong> on 30 Dec 2022 (CUSMA), <em>non-retroactively</em> — works of authors who died ≤1971 remain PD in Canada!<br/>• <strong>Australia &amp; Japan:</strong> Life + 70 years (Australia shifted from +50 to +70 in 2005, non-retroactive for deaths ≤1954).<br/>• <strong>New Zealand &amp; South Africa:</strong> Life + 50 years.<br/>• <strong>Mexico:</strong> <strong>Life + 100 years</strong> — the longest general copyright term in the world! Watch global distribution settings when selling PD restorations into Mexico.' },
            { title: 'Berne Convention “Rule of the Shorter Term” (Art. 7(8))', badge: 'Cross-Border Clearance', badgeClass: 'muted', body: 'Unless local law provides otherwise (the US does <em>not</em> apply the Rule of the Shorter Term), countries may cap foreign works’ protection at the term granted in their country of origin. Always verify both country-of-origin and country-of-sale before publishing worldwide.' },
          ])}
        </div>

        <div class="mini-card help-card">
          <h3>DMCA, Copyright Infringement, Right of First Sale &amp; AI Book Destruction</h3>
          ${kvList([
            { title: 'DMCA (§512 Takedown &amp; Counter-Notice · §1201 Anti-Circumvention)', badge: 'US Digital Millennium Copyright Act (1998)', badgeClass: 'warn', body: '<strong>Section 512 Safe Harbor:</strong> Shields platforms (Amazon, GitHub, hosts) from monetary liability for user uploads only if they promptly remove infringing material upon receiving a sworn <strong>DMCA Takedown Notice</strong> (identifying the copyrighted work, exact infringing URLs, good-faith belief, and perjury statement). Wrongly targeted publishers can file a <strong>§512(g) Counter-Notice</strong> (restoring content in 10–14 business days unless the claimant files suit).<br/><strong>Section 1201 Anti-Circumvention:</strong> Makes bypassing technological DRM locks unlawful even for lawful personal backups (subject to narrow triennial Library of Congress exemptions) — one reason independent micropublishers champion <strong>DRM-free EPUBs</strong>.' },
            { title: 'Copyright Infringement (Direct, Secondary &amp; Remedies)', badge: 'Enforcement &amp; Risk', badgeClass: 'warn', body: 'Infringement occurs when someone reproduces, distributes, adapts, or publicly displays protected expression without licence or statutory exception (Fair Use / Fair Dealing). Liability can be <strong>direct</strong>, <strong>contributory</strong> (knowingly inducing/assisting piracy), or <strong>vicarious</strong> (right to supervise + direct financial benefit). Timely US registration unlocks <strong>statutory damages</strong> ($750–$30,000 per work; up to $150,000 for wilful infringement) plus attorney’s fees; UK IPEC Small Claims Track offers capped-cost relief up to £10,000 for independent publishers.' },
            { title: 'Right of First Sale (Exhaustion Doctrine · 17 U.S.C. §109)', badge: 'Print Ownership vs. Digital Licences', badgeClass: 'clean', body: 'Established by the US Supreme Court in the famous <strong>Macy’s lawsuit — <em>Bobbs-Merrill Co. v. Straus</em> (1908)</strong> — once a publisher sells a physical book, its distribution right in <em>that particular copy</em> is exhausted: the buyer may resell it at any price, lend it, donate it to a charity shop, or even cut it up without asking the publisher. Crucially, courts (<em>Capitol Records v. ReDigi</em>, 2018) hold that <strong>First Sale does NOT apply to digital e-books</strong>, because transferring a file creates a new unauthorised reproduction rather than moving the original physical object.' },
            { title: 'Unintended Fallout: First Sale &amp; Physical Book Destruction by AI Companies', badge: '2025–2026 Publishing Flashpoint', badgeClass: 'warn', body: 'Unlike <strong>Google Books</strong> (which partnered with university libraries for <em>non-destructive</em> optical scanning and returned intact books to shelves), several AI labs exploited the physical <strong>First Sale Doctrine</strong> in a stark way: buying millions of used print books in bulk, <strong>guillotining off the spines</strong>, feeding loose pages through high-speed sheet-fed scanners, and pulping/discarding the destroyed paper books to build training corpora! In <strong><em>Bartz v. Anthropic</em> (N.D. Cal., June 2025)</strong>, Judge William Alsup ruled that buying lawful physical copies, destructively scanning them into an internal searchable archive, and discarding the paper originals was transformative Fair Use — while simultaneously ruling that downloading millions of pirated shadow-library copies (LibGen / Books3) was <strong>blatant infringement</strong> (triggering a landmark multi-billion-dollar author settlement). For micropublishers, reserve TDM rights explicitly in EPUB metadata, website <code>robots.txt</code>, and EU DSM Directive Art. 4 opt-out headers.' },
          ])}
        </div>

        <div class="mini-card help-card">
          <h3>Landmark Publishing &amp; Digital Copyright Case Law</h3>
          ${kvList([
            { title: 'Donaldson v. Beckett (House of Lords, 1774)', badge: 'End of Perpetual Copyright', badgeClass: 'clean', body: 'Landmark British ruling confirming that copyright is a <strong>time-limited statutory monopoly</strong> under the Statute of Anne (1710), not a perpetual common-law right — creating the modern <strong>Public Domain</strong>.' },
            { title: 'Bobbs-Merrill Co. v. Straus (U.S. Supreme Court, 1908 — The Macy’s Suit)', badge: 'Birth of First Sale Doctrine', badgeClass: 'clean', body: 'Publisher Bobbs-Merrill printed a $1 minimum-price notice inside <em>The Castaway</em> and sued <strong>R. H. Macy &amp; Co.</strong> for reselling lawfully bought copies at 89¢. The Supreme Court sided with Macy’s, establishing the <strong>First Sale Doctrine</strong> (now 17 U.S.C. §109(a)) that anchors secondhand bookshops, libraries, and physical ownership — and later became the legal foundation for lawful purchase-and-scan arguments.' },
            { title: 'Feist Publications v. Rural Telephone Service (U.S. Supreme Court, 1991)', badge: 'No “Sweat of the Brow”', badgeClass: 'muted', body: 'Rejected “sweat of the brow” copyright for unoriginal alphabetical phone directories: copyright requires at least a modicum of <strong>human creative originality</strong>, not mere labour or raw facts.' },
            { title: 'Bridgeman Art Library v. Corel Corp. (S.D.N.Y., 1999)', badge: 'Public Domain Art Scans', badgeClass: 'clean', body: 'Held that exact slavish photographic reproductions of flat 2D public-domain artworks lack originality and receive <strong>no new US copyright</strong> (the backbone of Wikimedia Commons PD-Art; note UK/EU courts historically took a stricter view until recent EU CDSM Art. 14 harmonisation).' },
            { title: 'Kirtsaeng v. John Wiley &amp; Sons (U.S. Supreme Court, 2013)', badge: 'International First Sale', badgeClass: 'muted', body: 'Confirmed that First Sale applies globally to physical textbooks lawfully printed abroad and resold into the United States — preventing publishers from using copyright to police parallel print imports.' },
            { title: 'Authors Guild v. Google (2nd Cir., 2015)', badge: 'Google Books · Non-Destructive Scan', badgeClass: 'clean', body: 'Held Google’s library-partnered non-destructive book scanning and short search-snippet display to be transformative Fair Use because it created a research index without substituting for buying the book.' },
            { title: 'Capitol Records v. ReDigi (2nd Cir., 2018) &amp; Hachette v. Internet Archive (2nd Cir., 2024)', badge: 'Digital Lending &amp; Resale Limits', badgeClass: 'warn', body: '<strong>ReDigi</strong> confirmed no “digital First Sale” for reselling downloaded files. <strong>Hachette v. Internet Archive</strong> decisively rejected “Controlled Digital Lending” (scanning print books to lend full bootleg e-books online), ruling that 1:1 full-book substitution harms publishers’ legitimate e-book licensing market.' },
            { title: 'Andy Warhol Foundation v. Goldsmith (U.S. Supreme Court, 2023)', badge: 'Commercial Substitution Limits Fair Use', badgeClass: 'warn', body: 'Narrowed Fair Use when a secondary work shares the <strong>same commercial licensing purpose</strong> as the original — vital precedent against commercial AI outputs that substitute directly for human authors’ books.' },
            { title: 'Thomson Reuters v. Ross Intelligence (D. Del., 2025) &amp; Bartz v. Anthropic (N.D. Cal., 2025)', badge: 'AI Training &amp; Pirated Corpora', badgeClass: 'warn', body: '<strong>Ross Intelligence</strong> ruled that training a competing legal AI on copyrighted Westlaw headnotes failed Fair Use. <strong>Bartz v. Anthropic</strong> drew a sharp line: lawful training on purchased/destructively scanned books was held transformative, whereas training on millions of <strong>pirated shadow-library books</strong> was illegal infringement. Meanwhile, US Copyright Office guidance confirms purely AI-generated works without sufficient human creative authorship cannot be copyrighted.' },
          ])}
          <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:10px;padding-top:8px;border-top:1px solid var(--border)">
            <span class="mini-card-sub" style="width:100%"><strong>Check Works Affected by <em>Bartz v. Anthropic</em> &amp; Shadow-Library Settlements:</strong></span>
            <button type="button" class="small-btn btn-primary" data-help-url="https://www.anthropiccopyrightsettlement.com/">⚖ Official Bartz v. Anthropic Works List &amp; Claims ↗</button>
            <button type="button" class="small-btn" data-help-url="https://www.theatlantic.com/technology/archive/2025/03/search-libgen-data-set/682094/">🔍 Search The Atlantic LibGen Book Database ↗</button>
            <button type="button" class="small-btn" data-help-url="https://authorsguild.org/news/">📚 Authors Guild — Bartz Settlement &amp; AI Updates ↗</button>
            <button type="button" class="small-btn" data-help-url="https://www2.societyofauthors.org/advice/ai/">🇬🇧 Society of Authors (UK) — AI &amp; Copyright Advice ↗</button>
          </div>
        </div>

        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">🚨 Counterfeit &amp; AI-Generated Books (Especially on Amazon) — Defence Playbook</h3>
            <span class="lib-val-pill warn">Active Threat · 2024–2026</span>
          </div>
          <p class="help-p">Since 2023, independent publishers and readers on <strong>Amazon</strong> have faced a surge of two distinct abuses: <strong>physical print counterfeits</strong> hijacking real ISBN listings and <strong>automated AI-generated slop, summary clones, and author-name impersonators</strong> flooding Kindle and KDP Print. Knowing how these scams work — and how to document ironclad proof of provenance — protects both your revenue and your imprint’s reputation.</p>
          ${kvList([
            { title: '1. Physical Counterfeit Books &amp; Buy Box Hijacking on Amazon', badge: 'Third-Party FBM / FBA', badgeClass: 'warn', body: 'Fraudulent third-party sellers attach cheap, unauthorised photocopied/re-bound print runs directly onto a real publisher’s legitimate ISBN listing, undercutting RRP to steal the <strong>Buy Box</strong>. Readers receive crooked margins, fuzzy scanned text, and weak glue — and leave 1-star reviews blaming the genuine publisher!' },
            { title: '2. AI-Generated “Summary &amp; Study Guide” Clones &amp; Author Impersonation', badge: 'KDP Slop Epidemic', badgeClass: 'warn', body: 'Within days of a book’s release, scrapers pump out AI-generated <em>“Summary &amp; Workbook of [Your Title]”</em> knockoffs using deceptively similar cover palettes, or attach AI-generated biographies/field guides directly onto a real author’s <strong>Amazon Author Central</strong> page (notoriously including dangerously inaccurate AI mushroom-foraging and medical guides!).' },
            { title: '3. Amazon KDP’s Official Guardrails (as of 2026)', badge: 'Disclosure &amp; 3/Day Cap', body: 'Amazon now enforces: (a) a mandatory <strong>AI-Generated vs. AI-Assisted disclosure</strong> flag during KDP setup, (b) a hard <strong>3-new-titles-per-day</strong> KDP publishing limit to slow bulk slop farms, (c) strict takedowns against misleading companion/summary titles that infringe trade dress or trademarked titles, and (d) <strong>Amazon Brand Registry</strong> &amp; <strong>Project Zero</strong> anti-counterfeit tools for registered imprint marks.' },
            { title: '4. Why Ebookbuild Studio Retains MD5 Alongside SHA-256 &amp; SHA-512', badge: 'Shadow-Library Lookup!', badgeClass: 'clean', body: 'Every EPUB build with <code>enableChecksums: true</code> writes <strong>MD5, SHA-256, and SHA-512</strong> digests to <code>checksums.txt</code>. While SHA-256/512 guarantee cryptographic integrity, <strong>retaining MD5 is deliberate and practical: major shadow libraries (such as LibGen / Anna’s Archive mirrors) index and allow direct lookup by MD5 hash!</strong> Keeping your exact build MD5 lets you immediately verify whether a specific retail file or Advance Reader Copy (ARC) has leaked onto a shadow library or AI training corpus.' },
            { title: '5. Micropublisher Counter-Measures Checklist', badge: 'Launch-Day Hygiene', badgeClass: 'clean', body: '<strong>(a) Own your ISBNs</strong> (Nielsen UK / Bowker US) — never rely solely on free KDP ASINs so your imprint is the verifiable publisher of record. <strong>(b) Claim Amazon Author Central</strong> immediately and unlink any bogus titles attached to your author name. <strong>(c) Run a Test Buy</strong> on suspicious cheap “New” third-party listings: photograph the inferior paper/binding/colophon &amp; shipping label and submit an <strong>Amazon Report Infringement</strong> claim citing your Order ID, ISBN, and copyright ownership. <strong>(d) Differentiate with real craft:</strong> verified archival footnotes, colophons, crisp typography, and DRM-free direct bundles that AI slop cannot fake.' },
          ])}
          <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:10px;padding-top:8px;border-top:1px solid var(--border)">
            <button type="button" class="small-btn btn-primary" data-help-url="https://www.amazon.com/report/infringement">🛡 Amazon Report Infringement Portal ↗</button>
            <button type="button" class="small-btn" data-help-url="https://kdp.amazon.com/en_US/help/topic/G200672390">📋 KDP Content &amp; AI Disclosure Guidelines ↗</button>
            <button type="button" class="small-btn" data-help-url="https://brandservices.amazon.com/">® Amazon Brand Registry ↗</button>
          </div>
        </div>
      `;

    case 'rights-royalties':
      return `
        <div class="mini-card help-card">
          <h3>Tracing Rights Holders, Literary Estates &amp; Backlist Clearance</h3>
          <p class="help-p">Reviving overlooked 20th-century authors and out-of-print editions is one of the highest-craft niches in micropublishing — and it starts with disciplined, documented rights clearance:</p>
          ${kvList([
            { title: '1 · WATCH File (Writers, Artists, and Their Copyright Holders)', badge: 'First Stop', badgeClass: 'clean', body: 'Jointly maintained by the University of Reading (UK) and the Harry Ransom Center (University of Texas). Lists known literary estates, executors, and controlling literary agencies for thousands of English-language authors.' },
            { title: '2 · Probate Records, Wills &amp; Literary Executors', badge: 'Primary Evidence', badgeClass: 'clean', body: 'In England &amp; Wales, search <strong>HMCTS Probate Search</strong> (<code>probatesearch.service.gov.uk</code>) for a deceased author’s will — copyrights pass as personal property either to named <em>literary executors</em> (who may be a family member, literary agent, or joint executors) or under the residuary estate clause.' },
            { title: '3 · US Copyright Office, Stanford Renewal DB &amp; Publisher M&amp;A Chains', badge: 'US &amp; Backlist', badgeClass: 'muted', body: 'Check the US Copyright Office Public Catalog (post-1978) and Stanford Copyright Renewal Database (1923–1963 renewals — many unrenewed mid-century US works entered the US public domain!). Trace defunct publishers through acquisition chains (e.g. Duckworth → Duckworth Books Group; Chatto &amp; Windus → Penguin Random House) and check whether out-of-print reversion clauses already returned rights to the author/estate.' },
            { title: '4 · Society of Authors, Authors Guild &amp; Diligent Search (Orphan Works)', badge: 'Orphan Works', badgeClass: 'warn', body: 'Query the <strong>Society of Authors</strong> (UK), <strong>Authors Guild</strong> (US), ALCS/PLR, and newspaper obituary archives. If an exhaustive documented search still finds no rights holder, the work is an <em>Orphan Work</em> — in the UK, the <strong>UK IPO Orphan Works Licensing Scheme</strong> can grant a 7-year non-exclusive licence for UK distribution upon proof of diligent search.' },
          ])}
        </div>

        <div class="mini-card help-card">
          <h3>Literary Agents, Contracts &amp; Standard Publishing Royalties</h3>
          ${kvList([
            { title: 'Literary Agents &amp; Commission Structure', badge: '15% Domestic · 20% Foreign', badgeClass: 'clean', body: 'A literary agent represents authors/estates in negotiating publishing contracts, subsidiary rights (translation, audiobook, film/TV, anthology/serial), and royalty audits. Standard commissions are <strong>15%</strong> on domestic book deals and <strong>20%</strong> on foreign/translation/dramatic deals (often split with a local co-agent). Keep clean client-book records of publication dates, ISBNs, and reversion triggers.' },
            { title: 'Publishing Royalty Models (Net Receipts vs RRP)', badge: 'Micropublisher Norms', badgeClass: 'clean', body: '<strong>E-Books:</strong> Typically <strong>25%–50% of net receipts</strong> (the payout received from KDP/Kobo/Apple/Google Play after retailer cut; indie/micropublishers frequently offer 40%–50% net to attract strong estates without huge upfront advances).<br/><strong>Paperback / Hardback Print:</strong> Either <strong>7.5%–10% of RRP/list price</strong> (traditional) or <strong>20%–35% of net profit</strong> after POD printing &amp; distribution fees (common in lean POD micropublishing).<br/><strong>Accounting:</strong> Issue clear biannual (30 June / 31 December) or quarterly royalty statements with unit counts by retailer/territory and transparent deductions.' },
            { title: 'Key Contract Clauses to Always Include', badge: 'Clean Agreements', badgeClass: 'muted', body: 'Specify exact territory (worldwide vs UK/Commonwealth vs US), languages (English only vs translation rights), formats (e-book, POD paperback, hardback, audiobook), grant term (fixed 5–7 years renewable vs life of copyright with fair out-of-print/low-sales reversion threshold), and clear warranty/indemnity boundaries.' },
          ])}
        </div>

        <div class="mini-card help-card">
          <h3>Publishing &amp; Audiobook Cost Guestimates (Worked Example + Live Studio Calculator)</h3>
          <p class="help-p">Ebookbuild Studio automatically computes live book &amp; chapter cost/duration guestimates in the <strong>Build &amp; Validate</strong> sidebar. Here is the calibrated single-chapter benchmark using Charles Lamb’s essay <em>Christ’s Hospital Five and Thirty Years Ago</em> (from <em>Essays of Elia</em>, 1823):</p>
          ${kvList([
            { title: 'Word Count (Benchmark Chapter)', badge: '5,086 words', badgeClass: 'clean', body: 'Exact prose count of <em>Christ’s Hospital Five and Thirty Years Ago</em>.' },
            { title: '5×8&quot; Print Book Pages (12 pt)', badge: '~18–20 pages', badgeClass: 'clean', body: 'Standard trade 5×8&quot; trim at 12 pt serif (~254–282 words/page including chapter opening drop and paragraph breaks).' },
            { title: 'Audiobook Finished Duration', badge: '~32–34 minutes', badgeClass: 'clean', body: 'Calibrated at ~150–158 words per minute (~9,300 words per finished hour, or ~0.55 PFH for 5,086 words).' },
            { title: 'Audiobook Narration Cost', badge: '~$82–$275', badgeClass: 'warn', body: 'Professional human narrator rates of <strong>$150–$500 Per Finished Hour (PFH)</strong> × ~0.55 PFH (ACX / Findaway / SAG-AFTRA scale).' },
            { title: 'Audiobook Post-Production &amp; Mastering', badge: '~$28–$83', badgeClass: 'muted', body: 'Noise-floor cleaning, breath/click editing, ACX/Audible RMS (-23 to -18 dB) &amp; -3 dB peak mastering at <strong>$50–$150 PFH</strong> × ~0.55 PFH.' },
            { title: 'Full-Book Scaling Rule of Thumb (e.g. 50,000-word Novel)', badge: '10× Scaling', badgeClass: 'muted', body: '~180–200 pages (5×8&quot; 12 pt) · ~5.4 finished audio hours · ~$810–$2,700 narration · ~$270–$810 post-production · ~$750–$2,000 copy-edit/proofread ($15–$40 per 1,000 words).' },
          ])}
        </div>
      `;

    case 'manual-of-style':
      return `
        <div class="mini-card help-card">
          <h3>Manual of Style — Chicago-Inspired Referencing, Abbreviations &amp; House Conventions</h3>
          <p class="help-p">Inspired by <em>The Chicago Manual of Style</em> (CMOS) and <em>New Hart’s Rules</em>, this reference guides editors on consistent referencing, scholarly abbreviations, and modular UK/US punctuation inside Ebookbuild Studio.</p>
          ${docFigure('assets/docs/quotes-vs-primes-diagram.png', 'Curly typographic quotation marks versus straight prime marks', 'Typographic curly quotation marks (“ ” ‘ ’) belong in running prose; straight primes (′ ″) are reserved for feet/inches and latitude/longitude coordinates.', 'Source: Ebookbuild / Motley Press (docs/assets/quotes-vs-primes-diagram.png) · Licence: CC BY-SA 4.0.')}
          ${docFigure('assets/docs/ligature_example.png', 'Typographic fi and fl ligature comparison', 'Standard typographic ligatures (fi, fl, ffi) prevent awkward collisions between the hook of the lowercase f and the dot of i or ascender of l.', 'Source: Wikimedia Commons / Motley Press (docs/assets/ligature_example.png) · Licence: Public Domain / CC BY-SA 4.0.')}
          <div class="help-callout"><strong>Built-In Automation:</strong> Press <kbd class="help-kbd">Ctrl+Alt+R</kbd> (or right-click → <em>Insert Next Auto-Numbered Citation</em>) to insert paired <code>cit-N ↔ ref-N</code> (XHTML) or <code>[^N]</code> (Markdown) links automatically. Use <strong>Edit → References: Renumber All Citations &amp; References (1…N)</strong> whenever you insert, delete, or reorder notes to eliminate gaps and duplicate IDs in one click.</div>
        </div>

        <div class="mini-card help-card">
          <h3>1 · Citational Referencing (Chicago Notes &amp; Bibliography · Wikipedia Style)</h3>
          <p class="help-p">Preferred for <strong>literary biographies, historical editions, humanities, critical introductions, and Editor’s Notes</strong> (such as Motley Press’s editions of <em>Lilio</em> and <em>The Mark of St. Crispin</em>). Keeps flowing narrative prose uncluttered by placing a clean superscript numeral at the end of a clause or sentence, linked bidirectionally to numbered endnotes or footnotes.</p>
          ${kvList([
            { title: 'Placement of Superscript Callouts', badge: 'CMOS 14.26', badgeClass: 'clean', body: 'Place the superscript numeral <em>after</em> terminal punctuation (period, comma, closing quotation mark, or closing parenthesis): <code>…boarding house.&lt;a id="cit-2" href="#ref-2"&gt;&lt;sup&gt;2&lt;/sup&gt;&lt;/a&gt;</code>. The sole exception is a dash — place the callout <em>before</em> an en or em dash.' },
            { title: 'Full Note Format (Books, Newspapers &amp; Web)', badge: 'Notes &amp; Bibliography', badgeClass: 'muted', body: '<strong>Book:</strong> Author First Last, <em>Title in Italics</em> (Place: Publisher, Year), 42–45.<br/><strong>Newspaper:</strong> “Article Headline,” <em>The Argus</em> (Melbourne), 24 January 1931, p. 11.<br/><strong>Web (Link-Rot Proof):</strong> Author/Site, “Page Title,” Date, Available at: <code>&lt;a href="https://…"&gt;https://…&lt;/a&gt;</code> (archive: <code>&lt;a href="https://archive.ph/…"&gt;https://archive.ph/…&lt;/a&gt;</code>). Studio’s purple proofing automatically clears link-rot warnings once a live <code>&lt;a&gt;</code> is paired with an <code>archive.org</code> / <code>archive.ph</code> / <code>perma.cc</code> mirror!' },
            { title: 'EPUB 3 Popup Footnotes &amp; Bidirectional Links', badge: 'Kindle / Apple / Google Play', badgeClass: 'clean', body: 'Keep bidirectional anchors (<code>id="cit-1" href="#ref-1"</code> ↔ <code>id="ref-1" href="#cit-1"</code>) and optionally add <code>epub:type="noteref" role="doc-noteref"</code> so Apple Books, Kindle, and Google Play Books display footnotes as instant tap-to-read overlays without losing the reader’s place.' },
          ])}
          ${codeBlock('Bidirectional XHTML Citation Pattern (Auto-Renumberable in Studio)', 'xhtml', `<p>Isabella operated a seaside boarding house.<a id="cit-1" href="#ref-1"><sup>1</sup></a></p>
...
<hr />
<p class="noindent ref top"><a id="ref-1" href="#cit-1">1.</a> 1881 England Census, New Brighton, Cheshire (archive: <a href="https://archive.ph/example">https://archive.ph/example</a>).</p>`)}
        </div>

        <div class="mini-card help-card">
          <h3>2 · Parenthetical Referencing (Harvard &amp; Chicago Author–Date)</h3>
          <p class="help-p">Preferred for <strong>social sciences, linguistics, technical manuals, business guides, and academic monographs</strong> where readers want instant author and publication-year context inline without flipping to endnotes.</p>
          ${kvList([
            { title: 'Inline Parenthetical Citation', badge: 'Harvard / CMOS Author–Date', badgeClass: 'clean', body: 'Insert <code>(Author Year, page)</code> inside the sentence <em>before</em> the terminal period: <em>Sinnotte’s novel was the first original Esperanto novel by a woman (Sinnotte 1918, 12).</em> If the author is already named in the sentence, give only year and page: <em>As Stroele (1921, 88) observed…</em>' },
            { title: 'Multiple Authors &amp; Multiple Works', badge: 'Conventions', badgeClass: 'muted', body: 'Two authors: <code>(Owen and Meyer 2018)</code>. Three or more authors: <code>(Smith et al. 2024)</code> (note <code>et</code> is a whole Latin word — never write <code>et. al.</code>). Multiple citations in one parenthesis are separated by semicolons: <code>(Bringhurst 2012; Bjarnason 2022)</code>.' },
            { title: 'Alphabetical Reference List at End of Chapter / Book', badge: 'Full Bibliography', badgeClass: 'muted', body: 'Every parenthetical citation must match an entry sorted alphabetically by lead author surname: <code>Sinnotte, E. Alleyne. 1918. <em>Lilio</em>. London: British Esperanto Association.</code>' },
          ])}
        </div>

        <div class="mini-card help-card">
          <h3>3 · Abbreviations, Initialisms &amp; Acronyms (Know the Difference!)</h3>
          <p class="help-p">Editors and style guides draw a sharp, useful distinction between three kinds of shortened forms — knowing which is which governs articles (<em>a</em> vs <em>an</em>), capitalisation, and full stops:</p>
          ${kvList([
            { title: 'Abbreviations (Shortened Words)', badge: 'etc. · pp. · Mr. · Dr. · vol.', badgeClass: 'clean', body: 'Any contracted or truncated spelling of a word or phrase, usually pronounced as the full word when read aloud (<code>Dr.</code> → “Doctor”, <code>pp.</code> → “pages”, <code>etc.</code> → “et cetera”). Latin scholarly abbreviations include <strong><code>i.e.</code></strong> (<em>id est</em>, “that is”), <strong><code>e.g.</code></strong> (<em>exempli gratia</em>, “for example”), <strong><code>cf.</code></strong> (<em>confer</em>, “compare”), <strong><code>et al.</code></strong> (<em>et alii</em>, “and others”), <strong><code>vide</code></strong> (“see”), <strong><code>ibid.</code></strong> (“in the same place”), and <strong><code>viz.</code></strong> (“namely”). Always keep <code>i.e.</code> and <code>e.g.</code> lowercase mid-sentence (e.g. an apple) — never capitalise the word after <code>e.g.</code>!' },
            { title: 'Initialisms (Pronounced Letter-by-Letter)', badge: 'M.D. · BBC · ISBN · FBI · USO · F.B.E.A.', badgeClass: 'clean', body: 'Formed from initial letters and spoken <em>letter by letter</em>: <code>M.D.</code> (“em-dee”), <code>Ph.D.</code>, <code>F.B.E.A.</code>, <code>BBC</code>, <code>HMRC</code>, <code>ISBN</code>, <code>HTML</code>, <code>XHTML</code>, <code>USO</code>. Choose <em>a</em> vs <em>an</em> by the <strong>spoken sound of the first letter</strong>: <em>an M.D.</em> (“em”), <em>an ISBN</em> (“eye”), <em>an HTML file</em> (“aitch”), but <em>a USO show</em> (“yoo”).' },
            { title: 'Acronyms (Pronounced as a Spoken Word)', badge: 'NASA · UNESCO · NATO · Ofcom · TEJO · EPUB', badgeClass: 'clean', body: 'Formed from initial letters (or syllables) and pronounced <em>as a single word</em>: <code>NASA</code> (“nah-sah”), <code>UNESCO</code>, <code>NATO</code>, <code>LASER</code>, <code>SCUBA</code>, <code>Ofcom</code>, <code>TEJO</code>, <code>ONIX</code>, <code>EPUB</code> (“ee-pub”). Never take internal full stops; mixed-case acronyms of 5+ letters often take Title Case in UK house style (<em>Unesco</em>, <em>Ofcom</em>, <em>Defra</em>).' },
          ])}
        </div>

        <div class="mini-card help-card">
          <h3>4 · Modular UK vs US Editorial Conventions &amp; Spanish Regional Variants</h3>
          <p class="help-p">Real publishers rarely follow a rigid textbook monolith — for example, British prose with American honourific periods (<code>Mr.</code>) and colon times (<code>6:30 pm</code>). Configure every rule independently under <strong>Settings → Style Guide Typography Rules</strong>:</p>
          ${kvList([
            { title: 'Hyphens (-), En Dashes (–) &amp; Em Dashes (—)', badge: 'Modular Dash Rule', badgeClass: 'clean', body: '<strong>Hyphen (<code>-</code>):</strong> Compound modifiers (<em>well-known author</em>, <em>mid-century</em>).<br/><strong>En Dash (<code>–</code>, U+2013):</strong> Number/date ranges (<em>1871–1947</em>, <em>pp. 12–18</em>) AND — in British / Motley Press house style (<code>en-GB</code>) — <strong>spaced en dashes (<code> – </code>)</strong> for parenthetical clauses.<br/><strong>Em Dash (<code>—</code>, U+2014):</strong> Closed em dashes (<code>word—word</code>) in American house style (<code>en-US</code>), AND universally used for <strong>quote attributions on their own line</strong> (<code>—Charles Lamb</code>, <code>— G. S.</code>) and vintage newspaper dateline breaks (<code>SMITHETT.—</code>).' },
            { title: 'Honourific Abbreviation Dots (Mr. vs Mr) &amp; Clock Times (6:30 pm vs 6.30pm)', badge: 'Fully Modular', badgeClass: 'muted', body: 'Strict UK style (Oxford/Hart’s) omits the period on contractions ending in the same letter as the full word (<code>Mr</code>, <code>Mrs</code>, <code>Dr</code>, <code>St</code>) and uses a dot for clock times (<code>6.30pm</code>). US / Motley Press modular preference uses periods (<code>Mr.</code>, <code>Dr.</code>, <code>St.</code>) and colons (<code>6:30 pm</code>). Switch each independently in Studio Settings!' },
            { title: 'Castilian Spanish (<code>es-ES</code>) vs Latin American Spanish (<code>es-419</code>)', badge: 'BCP-47 Support', badgeClass: 'muted', body: 'Choose <code>es-ES</code> for Peninsular Spain (<em>ordenador, coche, móvil, zumo, bolígrafo, vosotros</em>) or <code>es-419</code> for Pan-Latin American editions (<em>computadora, carro/auto, celular, jugo, pluma, ustedes</em>). Both are supported in New Book Project, Metadata, Dictionaries, Proofing, and Right-Click Language Replacement.' },
            { title: 'Chapter-Opening Drop Cap + 4-Word Small-Caps Lead-In (<kbd class="help-kbd">Ctrl+Alt+D</kbd>)', badge: 'Fine Bookcraft', badgeClass: 'clean', body: 'Press <kbd class="help-kbd">Ctrl+Alt+D</kbd> (or right-click inside any <code>&lt;p&gt;</code>) to wrap the opening letter, number, or symbol in <code>&lt;span class="initial"&gt;</code> and small-cap the first 4 words in <code>&lt;span class="sc"&gt;</code> — automatically counting the initial word when multi-letter (<code>&lt;span class="initial"&gt;I&lt;/span&gt;&lt;span class="sc"&gt;t begins here on&lt;/span&gt;…</code>) while skipping single-letter opening words like “A” or “I” (<code>&lt;span class="initial"&gt;A&lt;/span&gt; &lt;span class="sc"&gt;long time ago in&lt;/span&gt;…</code>).' },
          ])}
        </div>
      `;

    case 'music-reading':
      return `
        <div class="mini-card help-card">
          <h3>18 · Bundled Repository Source Books &amp; Reference Library (Open Inside Studio!)</h3>
          <p class="help-p">Click any bundled PDF or document below to open it directly inside Ebookbuild Studio’s Native PDFium Reader or Code Editor — no external browser or Acrobat required:</p>
          ${kvList([
            { title: 'Baldur Bjarnason — <em>The End of Ebook Development</em>', badge: 'source/ PDF', badgeClass: 'clean', body: 'Candid analysis of why e-book tooling stalled and how standards-first craft tools change the game. <button type="button" class="small-btn" style="margin-left:6px" data-help-source="source/The end of ebook development.pdf">📖 Read PDF in Studio</button>' },
            { title: 'Baldur Bjarnason — <em>The Web and Ebooks Have Little in Common</em>', badge: 'source/ PDF', badgeClass: 'clean', body: 'Why strict XML, pagination, and e-ink readers demand dedicated e-book engineering rather than web assumptions. <button type="button" class="small-btn" style="margin-left:6px" data-help-source="source/The web and ebooks have little in common.pdf">📖 Read PDF in Studio</button>' },
            { title: 'Baldur Bjarnason — <em>Aftermath: Notes on the Amazon Post</em>', badge: 'source/ PDF', badgeClass: 'clean', body: 'Reflections on vendor lock-in, independent publishing ecosystems, and open e-book formats. <button type="button" class="small-btn" style="margin-left:6px" data-help-source="source/Aftermath – notes on the Amazon post.pdf">📖 Read PDF in Studio</button>' },
            { title: '<em>The Danger of Ebooks / DRM-Free Manifesto</em> (<code>source/ebooks.pdf</code>)', badge: 'source/ PDF', badgeClass: 'clean', body: 'Foundational case for DRM-free ownership and non-oppressive e-book formats. <button type="button" class="small-btn" style="margin-left:6px" data-help-source="source/ebooks.pdf">📖 Read PDF in Studio</button>' },
            { title: '<em>Regular Expressions Cheat Sheet v2</em>', badge: 'source/ PDF', badgeClass: 'muted', body: 'Handy regex quick-reference companion to Studio’s Go RE2 Find &amp; Replace and Regex Lab. <button type="button" class="small-btn" style="margin-left:6px" data-help-source="source/regular-expressions-cheat-sheet-v2.pdf">📖 Read PDF in Studio</button>' },
            { title: 'InkShard — <em>How To Make An eBook EPUB File</em>', badge: 'docs/ PDF', badgeClass: 'clean', body: 'Hands-on EPUB structure walkthrough archived in <code>docs/</code>. <button type="button" class="small-btn" style="margin-left:6px" data-help-source="docs/How To Make An eBook EPUB File _ InkShard _.pdf">📖 Read PDF in Studio</button>' },
            { title: 'Repository Manuals — <em>Code Commentary</em>, <em>Git Tutorial</em> &amp; <em>Curated Sources</em>', badge: 'Markdown Docs', badgeClass: 'muted', body: '<button type="button" class="small-btn" data-help-source="docs/ebookbuild_codecommentary.md">📝 Code Commentary</button> <button type="button" class="small-btn" data-help-source="docs/ebookbuild_gittutorial.md">📝 Git Tutorial</button> <button type="button" class="small-btn" data-help-source="source/sourcestouse.md">📝 Sources to Use</button>' },
            { title: 'Archived Web Citations from <code>source/sourcestouse.md</code>', badge: 'With archive.fo Mirrors', badgeClass: 'muted', body: '<button type="button" class="small-btn" data-help-url="https://archive.fo/WuWVi">W3C Graceful Degradation ↗</button> <button type="button" class="small-btn" data-help-url="https://archive.fo/RqF33">BBC E-Book DRM ↗</button> <button type="button" class="small-btn" data-help-url="https://www.defectivebydesign.org/">Defective by Design ↗</button> <button type="button" class="small-btn" data-help-url="https://stallman.org/non-oppressive-ebooks.html">Stallman Non-Oppressive Ebooks ↗</button> <button type="button" class="small-btn" data-help-url="https://archive.fo/roHyY">NYT Amazon Erases Orwell ↗</button>' },
          ])}
        </div>

        <div class="mini-card help-card">
          <h3>Recommended Reading Shelf</h3>
          <p class="help-p">A curated shelf of high-signal books on micropublisher marketing, scripture overview, Esperanto mastery, and typographic craft:</p>

          <h4 style="margin:10px 0 6px;font-size:12.5px;color:var(--accent)">Marketing, Positioning &amp; Sales Classics (Full Citations + Store Links)</h4>
          ${kvList([
            { title: '<em>Building a StoryBrand</em> — Donald Miller (HarperCollins Leadership, 2017 / 2.0 ed. 2025 · ISBN 978-0-7180-3332-3)', badge: 'Narrative Clarity', badgeClass: 'clean', body: 'Applies seven-part storytelling structure to book blurbs, websites, and imprint messaging so the reader is always the hero. <button type="button" class="small-btn" data-help-url="https://www.amazon.co.uk/s?k=Building+a+StoryBrand+Donald+Miller" style="padding:1px 6px;font-size:10.5px">Amazon ↗</button> <button type="button" class="small-btn" data-help-url="https://www.audible.co.uk/search?keywords=Building+a+StoryBrand+Donald+Miller" style="padding:1px 6px;font-size:10.5px">Audible ↗</button> <button type="button" class="small-btn" data-help-url="https://uk.bookshop.org/search?keywords=Building+a+StoryBrand" style="padding:1px 6px;font-size:10.5px">Bookshop.org ↗</button>' },
            { title: '<em>SPIN Selling</em> — Neil Rackham (McGraw-Hill, 1988 · ISBN 978-0-07-051113-2)', badge: 'B2B &amp; Institutional Sales', badgeClass: 'clean', body: 'Evidence-based consultative questioning framework (Situation, Problem, Implication, Need-Payoff) ideal for library sales, museum stockists, and publishing production services. <button type="button" class="small-btn" data-help-url="https://www.amazon.co.uk/s?k=SPIN+Selling+Neil+Rackham" style="padding:1px 6px;font-size:10.5px">Amazon ↗</button> <button type="button" class="small-btn" data-help-url="https://www.audible.co.uk/search?keywords=SPIN+Selling+Neil+Rackham" style="padding:1px 6px;font-size:10.5px">Audible ↗</button>' },
            { title: '<em>This Is Marketing</em> — Seth Godin (Portfolio, 2018 · ISBN 978-0-525-54083-0) &amp; <em>Influence</em> — Robert Cialdini (2021 · ISBN 978-0-06-293765-0)', badge: 'Audience &amp; Psychology', badgeClass: 'clean', body: 'Essential companion volumes on serving your Smallest Viable Audience and applying ethical social proof, reciprocity, and authority. <button type="button" class="small-btn" data-help-url="https://www.amazon.co.uk/s?k=This+Is+Marketing+Seth+Godin" style="padding:1px 6px;font-size:10.5px">Amazon (Godin) ↗</button> <button type="button" class="small-btn" data-help-url="https://www.audible.co.uk/search?keywords=Influence+Robert+Cialdini" style="padding:1px 6px;font-size:10.5px">Audible (Cialdini) ↗</button>' },
            { title: '<em>Obviously Awesome</em> — April Dunford (2019 · ISBN 978-1-9990230-0-3) &amp; <em>How Brands Grow</em> — Byron Sharp (OUP, 2010 · ISBN 978-0-19-557356-5)', badge: 'Positioning &amp; Brand Science', body: 'Sharp modern frameworks for category positioning and distinctive imprint visual assets. <button type="button" class="small-btn" data-help-url="https://www.amazon.co.uk/s?k=Obviously+Awesome+April+Dunford" style="padding:1px 6px;font-size:10.5px">Amazon ↗</button> <button type="button" class="small-btn" data-help-url="https://www.audible.co.uk/search?keywords=Obviously+Awesome+April+Dunford" style="padding:1px 6px;font-size:10.5px">Audible ↗</button>' },
            { title: '<em>Never Split the Difference</em> — Chris Voss (2016) · <em>Let’s Get Digital</em> — David Gaughran (2020) · <em>The 1-Page Marketing Plan</em> &amp; <em>Lean Marketing</em> — Allan Dib', badge: 'Negotiation &amp; Direct Response', body: 'Practical negotiation for rights/printers, indie e-book launch mechanics, and Dib’s 9-square direct-response checklist. <button type="button" class="small-btn" data-help-url="https://www.amazon.co.uk/s?k=Lets+Get+Digital+David+Gaughran" style="padding:1px 6px;font-size:10.5px">Amazon (Gaughran) ↗</button> <button type="button" class="small-btn" data-help-url="https://www.audible.co.uk/search?keywords=Never+Split+the+Difference+Chris+Voss" style="padding:1px 6px;font-size:10.5px">Audible (Voss) ↗</button> <button type="button" class="small-btn" data-help-url="https://www.amazon.co.uk/s?k=Lean+Marketing+Allan+Dib" style="padding:1px 6px;font-size:10.5px">Amazon (Dib) ↗</button>' },
          ])}

          <h4 style="margin:12px 0 6px;font-size:12.5px;color:var(--accent)">Scripture &amp; Big-Picture Foundations</h4>
          ${kvList([
            { title: '<em>The 1-Hour Bible</em> — Philip Law (SPCK Publishing, 2010 · ISBN 978-0-281-06238-6)', badge: 'Quick Overview', badgeClass: 'clean', body: 'A brisk, unified walkthrough of the entire biblical narrative from Genesis to Revelation in a single sitting — superb context for editors and publishers working with Christian, historical, or literary texts. <button type="button" class="small-btn" data-help-url="https://www.amazon.co.uk/s?k=The+1-Hour+Bible+SPCK" style="padding:1px 6px;font-size:10.5px">Amazon ↗</button> <button type="button" class="small-btn" data-help-url="https://uk.bookshop.org/search?keywords=The+1-Hour+Bible" style="padding:1px 6px;font-size:10.5px">Bookshop.org ↗</button> <button type="button" class="small-btn" data-help-url="https://openlibrary.org/search?q=The+1-Hour+Bible" style="padding:1px 6px;font-size:10.5px">Open Library ↗</button>' },
          ])}

          <h4 style="margin:12px 0 6px;font-size:12.5px;color:var(--accent)">Esperanto Learning &amp; Literature</h4>
          ${kvList([
            { title: '<em>Complete Esperanto</em> — Tim Owen &amp; Judith Meyer (Teach Yourself / John Murray, 2018 · ISBN 978-1-4736-6918-5) &amp; <em>Enjoy Esperanto</em> — Tim Owen (2022 · ISBN 978-1-5293-7799-6)', badge: 'Top Courses', badgeClass: 'clean', body: 'The gold-standard modern English-language Esperanto textbooks — crystal-clear grammar explanations, real idiomatic dialogue, and cultural depth. <button type="button" class="small-btn" data-help-url="https://www.amazon.co.uk/s?k=Complete+Esperanto+Tim+Owen" style="padding:1px 6px;font-size:10.5px">Amazon ↗</button> <button type="button" class="small-btn" data-help-url="https://uk.bookshop.org/search?keywords=Complete+Esperanto+Tim+Owen" style="padding:1px 6px;font-size:10.5px">Bookshop.org ↗</button>' },
            { title: '<em>Gerda Malaperis!</em> — Claude Piron (1983 · ISBN 978-0-939785-04-9)', badge: 'Learner Classic', badgeClass: 'clean', body: 'The beloved graded mystery novella cleverly engineered to introduce Esperanto grammar and core vocabulary step-by-step until you are reading real Esperanto fiction effortlessly. <button type="button" class="small-btn" data-help-url="https://www.amazon.co.uk/s?k=Gerda+Malaperis+Claude+Piron" style="padding:1px 6px;font-size:10.5px">Amazon ↗</button> <button type="button" class="small-btn" data-help-url="https://esperanto.net/literaturo/" style="padding:1px 6px;font-size:10.5px">OLE Catalogue ↗</button>' },
            { title: '<em>La Bona Lingvo</em> — Claude Piron (1989) · <em>Zamenhof: Creator of Esperanto</em> — Marjorie Boulton (Routledge, 1960) · <em>La Infana Raso</em> — William Auld (1956)', badge: 'Culture &amp; Canon', badgeClass: 'muted', body: 'Deepen your feel for Esperanto’s expressive style, history, and Nobel-nominated poetry — and browse <strong>Sten Johansson’s OLE</strong> for original Esperanto books. <button type="button" class="small-btn" data-help-url="https://openlibrary.org/search?q=Zamenhof+Creator+of+Esperanto+Marjorie+Boulton" style="padding:1px 6px;font-size:10.5px">Open Library ↗</button> <button type="button" class="small-btn" data-help-url="https://esperanto.net/literaturo/" style="padding:1px 6px;font-size:10.5px">OLE ↗</button>' },
          ])}

          <h4 style="margin:12px 0 6px;font-size:12.5px;color:var(--accent)">Typography &amp; Book Craft Classics</h4>
          ${kvList([
            { title: '<em>The Elements of Typographic Style</em> — Robert Bringhurst (Hartley &amp; Marks, 4th ed. 2012 · ISBN 978-0-88179-212-6)', badge: 'Typography Bible', badgeClass: 'muted', body: 'Timeless masterwork on proportion, rhythm, punctuation, small caps, oldstyle figures, and page harmony. <button type="button" class="small-btn" data-help-url="https://www.amazon.co.uk/s?k=The+Elements+of+Typographic+Style+Bringhurst" style="padding:1px 6px;font-size:10.5px">Amazon ↗</button> <button type="button" class="small-btn" data-help-url="https://uk.bookshop.org/search?keywords=The+Elements+of+Typographic+Style" style="padding:1px 6px;font-size:10.5px">Bookshop.org ↗</button> <button type="button" class="small-btn" data-help-url="https://openlibrary.org/search?q=The+Elements+of+Typographic+Style+Bringhurst" style="padding:1px 6px;font-size:10.5px">Open Library ↗</button>' },
            { title: '<em>New Hart’s Rules: The Oxford Style Guide</em> — Oxford University Press (2nd ed. 2014 · ISBN 978-0-19-957002-7) &amp; <em>An Essay on Typography</em> — Eric Gill (1931)', badge: 'House Craft', badgeClass: 'muted', body: 'Essential editorial punctuation/typesetting authority paired with Gill’s landmark treatise and Baldur Bjarnason’s candid essays on e-book workflows (archived in <code>source/</code>). <button type="button" class="small-btn" data-help-url="https://www.amazon.co.uk/s?k=New+Harts+Rules+Oxford" style="padding:1px 6px;font-size:10.5px">Amazon (New Hart’s) ↗</button> <button type="button" class="small-btn" data-help-url="https://uk.bookshop.org/search?keywords=New+Harts+Rules" style="padding:1px 6px;font-size:10.5px">Bookshop.org ↗</button> <button type="button" class="small-btn" data-help-url="https://openlibrary.org/search?q=An+Essay+on+Typography+Eric+Gill" style="padding:1px 6px;font-size:10.5px">Open Library (Gill) ↗</button>' },
          ])}
        </div>

        <div class="mini-card help-card">
          <h3>🎧 Focus Music &amp; Listening Guide (While Writing &amp; Typesetting)</h3>
          <p class="help-p">Rather than embedding a heavy audio/streaming player inside Ebookbuild Studio, we keep the IDE lean and reliable and recommend running your favourite dedicated player (VLC, foobar2000, MusicBee, or a browser tab) alongside Studio with these great lyric-free focus streams:</p>
          ${kvList([
            { title: 'SomaFM — Ad-Free Listener-Supported Ambient &amp; Electronic Radio (<code>somafm.com</code>)', badge: 'Free · No Ads', badgeClass: 'clean', body: 'Top focus channels (click any button to launch directly in your browser):<div style="display:flex;flex-wrap:wrap;gap:5px;margin-top:6px"><button type="button" class="small-btn btn-primary" data-help-url="https://somafm.com/">🌐 SomaFM Home ↗</button><button type="button" class="small-btn" data-help-url="https://somafm.com/groovesalad/">🥗 Groove Salad ↗</button><button type="button" class="small-btn" data-help-url="https://somafm.com/dronezone/">🌌 Drone Zone ↗</button><button type="button" class="small-btn" data-help-url="https://somafm.com/spacestation/">🛰 Space Station Soma ↗</button><button type="button" class="small-btn" data-help-url="https://somafm.com/deepspaceone/">🪐 Deep Space One ↗</button><button type="button" class="small-btn" data-help-url="https://somafm.com/defcon/">💻 DEF CON Radio ↗</button><button type="button" class="small-btn" data-help-url="https://somafm.com/vaporwaves/">📼 Vaporwaves ↗</button><button type="button" class="small-btn" data-help-url="https://somafm.com/thistle/">☘ ThistleRadio ↗</button><button type="button" class="small-btn" data-help-url="https://somafm.com/suburbsofgoa/">🪷 Suburbs of Goa ↗</button></div>' },
            { title: 'Odysseus — Chillwave &amp; Synthwave Mixes (YouTube)', badge: 'Synthwave Focus', badgeClass: 'muted', body: 'Long uninterrupted chillwave/synthwave sessions such as <em>Waves</em> and <em>O A S I S</em> — great momentum for late-night CSS &amp; XHTML proofing.<div style="display:flex;flex-wrap:wrap;gap:5px;margin-top:6px"><button type="button" class="small-btn" data-help-url="https://www.youtube.com/@OdysseusOfficial">▶ Odysseus Channel ↗</button><button type="button" class="small-btn" data-help-url="https://www.youtube.com/results?search_query=Odysseus+Waves+synthwave">🌊 Waves Mix ↗</button><button type="button" class="small-btn" data-help-url="https://www.youtube.com/results?search_query=Odysseus+OASIS+synthwave">🏜 O A S I S Mix ↗</button></div>' },
            { title: 'GTA IV — <em>The Journey</em> Ambient Radio Playlist', badge: 'Ambient Classics', badgeClass: 'muted', body: 'Classic electronic &amp; minimalist ambient set featuring Jean-Michel Jarre (<em>Oxygène Pt. 4</em>), Tangerine Dream, Aphex Twin (<em>Selected Ambient Works Vol. II</em>), Brian Eno, Steve Roach, Philip Glass (<em>Pruit Igoe</em>), Ray Lynch, Michael Shrieve, and Global Communication.<div style="display:flex;flex-wrap:wrap;gap:5px;margin-top:6px"><button type="button" class="small-btn" data-help-url="https://www.youtube.com/results?search_query=GTA+IV+The+Journey+full+radio">▶ Listen on YouTube ↗</button><button type="button" class="small-btn" data-help-url="https://gta.fandom.com/wiki/The_Journey">📜 Full Tracklist ↗</button></div>' },
            { title: 'Your Local <code>~/Music</code> Library &amp; Offline Players', badge: '100% Offline', badgeClass: 'clean', body: 'Play FLAC/MP3/OGG albums locally for zero buffering and full offline reliability anywhere — even on holiday in Gibraltar!<div style="display:flex;flex-wrap:wrap;gap:5px;margin-top:6px"><button type="button" class="small-btn" data-help-url="https://www.foobar2000.org/">🎵 foobar2000 ↗</button><button type="button" class="small-btn" data-help-url="https://getmusicbee.com/">🐝 MusicBee ↗</button><button type="button" class="small-btn" data-help-url="https://www.videolan.org/vlc/">🎬 VLC Media Player ↗</button></div>' },
          ])}
        </div>
      `;

    case 'production-ops':
      return `
        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">19 · Native PDFium Studio, CBZ/XPS &amp; Scan/OCR</h3>
            <button type="button" class="small-btn" data-help-act="pdftools">Open PDF Toolkit</button>
          </div>
          <ul class="help-list">
            <li><strong>Native PDFium Reader (Zero PDF.js)</strong>: Embedded Apache-2.0 <code>pdfium.dll</code> loaded via pure-Go <code>LazyDLL</code> with zero Windows file locking. Supports <code>1 Page</code>, <code>2 Pages</code> (+ <code>Cover Solo</code>), <code>Continuous Scroll</code>, Thumbnails rail, nested Contents, <code>Ctrl+F</code> search, selectable text + SQLite annotations, TTS, and Full Screen.</li>
            <li><strong>Pro PDF Studio (Pure-Go <code>pdfcpu</code>)</strong>: iLovePDF-style Split &amp; Subsets (visual page picker, custom ranges → separate or merged PDF, split every N pages, split by bookmarks), Visual Page Organizer (reorder/rotate/duplicate/delete), single &amp; batch <strong>Bates Numbering</strong> (<code>MP-0001</code>), Watermarks/Headers/Footers/Stamps, <strong>Visual E-Signature PNG placement</strong>, <strong>Permanent Black-Box Redaction</strong>, Print Preflight &amp; AES-256 Encrypt/Decrypt.</li>
            <li><strong>Separate CBZ Comic Reader &amp; XPS / OpenXPS Reader</strong>: CBZ (<code>.cbz</code>, natural sort, <code>ComicInfo.xml</code>, 1/2-page spread &amp; RTL Manga mode) and XPS/OpenXPS (<code>.xps</code>/<code>.oxps</code>, pure-Go FixedPage XML → crisp vector SVG + TTS).</li>
            <li><strong>Scan &amp; OCR (Acquire &amp; Proof)</strong>: Phone Link / USB Webcam live viewfinder, WIA/TWAIN/NAPS2/SANE 300 DPI acquisition, zero-install <strong>Windows Built-in OCR (WinRT)</strong> + <strong>Tesseract OCR</strong> (<code>winget install UB-Mannheim.TesseractOCR</code>) → Motley Press EPUB 3 XHTML chapter.</li>
          </ul>
        </div>

        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">Unified Library, Git 101 &amp; Portable SQLite Backup</h3>
            <button type="button" class="small-btn" data-help-act="library">Open Library</button>
          </div>
          <ul class="help-list">
            <li><strong>EPUB Library &amp; PDF Collection</strong>: Instant SQLite search (Title, Author, Publisher, Subject, <strong>Dewey Decimal DDC</strong>, Language, Path, Checksum), Unified Left-Sidebar Scanner (auto-detecting Calibre, Adobe Digital Editions <code>My Digital Editions</code>, Kindle, Apple Books, Downloads), Reload Book/All, Right-Click Context Menu, Collapsible Organisers (including Dewey 000–900), SHA-256 deduplicator, and one-click <strong>📚 Words → Dict</strong> vocabulary harvest.</li>
            <li><strong>Git 101 (Filing Cabinet Metaphor — from <code>docs/ebookbuild_gittutorial.md</code>)</strong>: <em>Repository</em> = the filing cabinet holding your book + full edit history; <em>Branch</em> = a drawer (<code>main</code> vs <code>second-edition</code>); <em>Commit</em> = a colour-diffed snapshot; <em>Push/Pull</em> = syncing with GitHub, GitLab, Bitbucket, or self-hosted Gitea/Forgejo right from Studio’s built-in Git tab.</li>
            <li><strong>Portable SQLite Backup, Smart Merge &amp; Portable Mode</strong>: Use <code>Studio → Backup Studio Database…</code> (WAL-checkpointed <code>VACUUM INTO</code>) to export one clean <code>studio.db</code> snapshot; restore via Full Replace (with automatic safety backup) or <strong>Smart Merge</strong> across PCs; or drop <code>studio.db</code> / <code>portable.txt</code> beside <code>ebookbuild-studio.exe</code> for zero-config Portable Mode.</li>
          </ul>
        </div>
      `;

    case 'troubleshooting':
      return `
        <div class="mini-card help-card">
          <h3>20 · Troubleshooting &amp; FAQ Playbook</h3>
          ${kvList([
            { title: 'EPUBCheck fails with RSC-005 on &amp;nbsp; or &amp;mdash;', meta: 'Cause: EPUB 3 XHTML forbids HTML4 named entities', body: '<strong>Fix:</strong> Run Studio Early Pre-Flight (<code>F8</code> jumps to exact <code>Ln, Col</code>). Replace with UTF-8 characters (—, “, ”) or numeric <code>&amp;#160;</code>.' },
            { title: 'Image shows on Windows, fails EPUBCheck (RSC-007)', meta: 'Cause: NTFS is case-insensitive, ZIP/EPUB is case-sensitive', body: '<strong>Fix:</strong> Watch Studio’s <code>PRE-LINK-001</code> error — it checks actual disk casing via <code>os.ReadDir</code> and reports exact mismatches before build.' },
            { title: 'External citation flagged by PRE-LINK-004 (Link Rot)', meta: 'Cause: Live URL has no nearby archive.org / archive.today link', body: '<strong>Fix:</strong> Save at <code>web.archive.org/save</code> or <code>archive.today</code> and place the archived URL beside the live link (or toggle <code>PRE-LINK-004</code> in ⚙ Rulelist).' },
            { title: 'Polytonic Greek breathings/accents scatter on older e-ink', meta: 'Cause: Loose combining diacritics or incomplete font cmap', body: '<strong>Fix:</strong> Use NFC precomposed characters (<code>U+1F00–U+1FFF</code>) and verify your embedded font in Studio’s Hyperglot Character Map.' },
            { title: 'Chapter looks crisp on desktop, washed out on Kindle', meta: 'Cause: Low-contrast pastel colours on 16-greyscale e-ink', body: '<strong>Fix:</strong> Switch both XHTML Previewer and EPUB Reader to <strong>Kindle Paperwhite (E-Ink Mono)</strong> to verify contrast early.' },
            { title: 'Image colours invert or look neon in EPUB', meta: 'Cause: CMYK colour profile exported for print', body: '<strong>Fix:</strong> Always export EPUB covers &amp; interior images in <strong>sRGB</strong> PNG/JPEG; keep CMYK strictly for print PDFs.' },
            { title: 'Tesseract OCR not detected on Windows', meta: 'Cause: Tesseract binary not installed or not on PATH', body: '<strong>Fix:</strong> Windows 10/11 Built-in OCR (WinRT) works automatically with zero install! For Esperanto/Ancient Greek, run <code>winget install UB-Mannheim.TesseractOCR</code>.' },
            { title: 'Moving Studio to a new computer safely', meta: 'Cause: Copying a live WAL SQLite file manually can miss frames', body: '<strong>Fix:</strong> Use <code>Studio → Backup Studio Database…</code> (<code>VACUUM INTO</code>), then Restore or Smart Merge on the new PC — or enable Portable Mode!' },
          ])}
        </div>

        <div class="mini-card help-card">
          <h3>Publishing, Typography &amp; EPUB Glossary (24 Terms)</h3>
          <div class="help-glossary-grid">
            ${[
              ['ARC Checksums', 'Cryptographic hashes (MD5, SHA-256, SHA-512) generated on build to verify file integrity and identify exact Advance Reader Copy editions.'],
              ['Agglutination', 'Forming words seamlessly from roots &amp; affixes (Esperanto: pom + arb + -ar- + -o = pomarbaro, “apple orchard”).'],
              ['Bates Numbering', 'Sequential alphanumeric page stamping (e.g. MP-0001) across single or multi-PDF batches for legal, archival, and editorial production.'],
              ['BCP-47', 'Standard language tags used in xml:lang and OPF dc:language (en-GB, en-US, eo, grc, el, zh-Hans, he, ar).'],
              ['DDC (Dewey Decimal)', 'Dewey Decimal Classification (000–999) stored in Studio’s Library, metadata.json, and OPF <dc:subject>.'],
              ['EPUBCheck', 'Official W3C validator for EPUB 2 &amp; 3 packages. Studio catches most errors early via its separate 27-rule Pre-Flight list.'],
              ['Estia (Εστία)', 'Historic Athens daily newspaper famous for maintaining polytonic Greek orthography after Greece’s 1982 monotonic reform.'],
              ['FXL (Fixed-Layout)', 'Pixel-locked EPUB layout for picture books/comics — avoid for prose where reflowable text is superior.'],
              ['H-System &amp; X-System', 'Esperanto ASCII diacritic conventions: Zamenhof’s 1887 H-system (ch/gh/hh/jh/sh) and lossless X-system (cx/gx/hx/jx/sx/ux).'],
              ['Hyperglot', 'Auditing a font’s SFNT cmap table to prove whether it supports every required glyph of a language before embedding.'],
              ['Kashida (Tatweel)', 'Arabic horizontal baseline elongation character (ـ) used in traditional calligraphic justification.'],
              ['Link Rot', 'Decay of external web URLs over time (404s, domain expiry, paywalls) — defeated by pairing citations with archive.org / archive.today.'],
              ['NavDoc (toc.xhtml)', 'Mandatory EPUB 3 HTML5 Navigation Document (<nav epub:type="toc"> and <nav epub:type="landmarks">).'],
              ['NCX (toc.ncx)', 'Legacy EPUB 2 XML TOC; Studio generates it alongside EPUB 3 NavDoc when enableNcx is true for older ADE/Kobo/Kindle support.'],
              ['OCF &amp; OPF', 'OCF = strict EPUB ZIP container rules; OPF (content.opf) = metadata, manifest, spine &amp; guide XML.'],
              ['OLE (Originala Literaturo Esperanta)', 'Sten Johansson’s comprehensive online bibliography &amp; review portal for original Esperanto literature (esperanto.net/literaturo/).'],
              ['ONIX for Books 3.0', 'International XML trade metadata standard sent to wholesalers, Ingram, Amazon, Apple, and libraries.'],
              ['Orphan / Widow', 'Orphan: first line of a paragraph stranded at page bottom. Widow: last line stranded at top of next page.'],
              ['PDFium', 'Google’s Apache-2.0 native PDF engine embedded compressed inside Studio and loaded via pure-Go LazyDLL (zero PDF.js).'],
              ['Polytonic / Monotonic', 'Polytonic Greek preserves breathings &amp; 3 pitch accents (like musical notation); Monotonic (1982) uses only the tonos (´) + diaeresis.'],
              ['PVP Index', 'Allan Dib’s niche selection score: Personal fulfilment, Value to market, and Profitability.'],
              ['Recto / Verso', 'Recto = right-hand (odd) page of a physical spread; Verso = left-hand (even) page.'],
              ['TASL Attribution', 'Creative Commons credit formula: Title, Author, Source URL (+ archive link), and Licence URL.'],
              ['Vortaro', 'Esperanto for “dictionary” (vort = word + -ar- = collection + -o = noun).'],
            ].map(([term, def]) => `
              <div class="help-gloss-item">
                <strong>${term}</strong>
                <div>${escapeHTML(def)}</div>
              </div>
            `).join('')}
          </div>
        </div>
      `;

    case 'shortcuts':
      return `
        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">21 · Complete Keyboard Shortcuts Reference</h3>
            <button type="button" class="small-btn" data-help-source="source/regular-expressions-cheat-sheet-v2.pdf">📄 Open Regex Cheat Sheet PDF</button>
          </div>
          <h4 style="margin:10px 0 6px;font-size:12.5px;color:var(--accent)">JetBrains Commercial-IDE Suite</h4>
          ${kvList([
            { title: '<kbd class="help-kbd">Shift+Shift</kbd> · Search Everywhere', body: 'Double-tap Shift to fuzzy-search Files, Chapter Headings, CSS Classes/IDs, Actions &amp; all 20 Handbook chapters.' },
            { title: '<kbd class="help-kbd">Alt+Enter</kbd> · Intention Actions &amp; Quick Fixes (💡)', body: 'Context-aware refactoring: swap <code>&lt;i&gt;</code>↔<code>&lt;em&gt;</code> / <code>&lt;b&gt;</code>↔<code>&lt;strong&gt;</code>, unwrap tags, fix HTML4 entities, add <code>alt=""</code>, create CSS stubs, convert hex→RGB/HSL, or extract chapter.' },
            { title: '<kbd class="help-kbd">Ctrl+F12</kbd> · File Structure / Outline Popup', body: 'Instant searchable outline of all headings, anchors, landmarks &amp; CSS selectors in the active file.' },
            { title: '<kbd class="help-kbd">Ctrl+E</kbd> · Recent Files Switcher (MRU)', body: 'Hop instantly between recently visited chapters and stylesheets.' },
            { title: '<kbd class="help-kbd">Alt+Shift+Right</kbd> / <kbd class="help-kbd">Left</kbd> · Smart Selection Expand/Shrink', body: 'Semantically expand or shrink selection: Word → Quoted → Inner Tag → Element → Parent → Document.' },
            { title: '<kbd class="help-kbd">Ctrl+Shift+Insert</kbd> · Clipboard History Ring', body: 'Preview and paste any of your last 20 editor copies/cuts.' },
            { title: '<kbd class="help-kbd">Alt+Shift+H</kbd> · Local History &amp; Line Diffs (SQLite)', body: 'Browse auto-saved snapshots &amp; named Labels with green/red line diffs and undo-safe restore.' },
            { title: '<kbd class="help-kbd">Ctrl+Click</kbd> (on CSS class/id) · Instant Jump to CSS', body: 'Hover for syntax-highlighted CSS rule overlay; Ctrl+Click to jump straight to its CSS line.' },
          ], true)}

          <h4 style="margin:12px 0 6px;font-size:12.5px;color:var(--accent)">Navigation, Palette &amp; Files</h4>
          ${kvList([
            { title: '<kbd class="help-kbd">Ctrl+Shift+P</kbd> · Command Palette', body: 'Search and run any Studio command.' },
            { title: '<kbd class="help-kbd">Ctrl+P</kbd> · Fuzzy Quick Open', body: 'Open any project file (or type <code>:42</code> to jump directly to line 42).' },
            { title: '<kbd class="help-kbd">Ctrl+G</kbd> · Go to Line', body: 'Jump immediately to any line number.' },
            { title: '<kbd class="help-kbd">Ctrl+S</kbd> / <kbd class="help-kbd">Ctrl+Shift+S</kbd> · Save / Save All', body: 'Save the active file or every modified open tab.' },
            { title: '<kbd class="help-kbd">Ctrl+Shift+O</kbd> · Open Any External File', body: 'Auto-routes EPUB, PDF, CBZ, XPS, Fonts, Images, SQLite DBs &amp; source code.' },
            { title: '<kbd class="help-kbd">F11</kbd> · Toggle Full Screen', body: 'Distraction-free writing and proofing.' },
          ], true)}

          <h4 style="margin:12px 0 6px;font-size:12.5px;color:var(--accent)">Dial-1 Code Editor &amp; Line Operations</h4>
          ${kvList([
            { title: '<kbd class="help-kbd">Tab</kbd> / <kbd class="help-kbd">Shift+Tab</kbd> · Indent / Outdent', body: 'Undo-safe multi-line &amp; whole-line indentation (also <kbd class="help-kbd">Ctrl+]</kbd> / <kbd class="help-kbd">Ctrl+[</kbd>).' },
            { title: '<kbd class="help-kbd">Ctrl+Shift+K</kbd> · Delete Line(s)', body: 'Delete current line or all selected lines cleanly.' },
            { title: '<kbd class="help-kbd">Ctrl+Shift+J</kbd> · Join Lines', body: 'Join selected lines or pull the next line up.' },
            { title: '<kbd class="help-kbd">Alt+Up</kbd> / <kbd class="help-kbd">Alt+Down</kbd> · Move Line(s)', body: 'Shift current or selected lines up or down.' },
            { title: '<kbd class="help-kbd">Ctrl+D</kbd> · Duplicate Line(s)', body: 'Duplicate the active line or selection.' },
            { title: '<kbd class="help-kbd">Ctrl+/</kbd> · Toggle Line Comment', body: 'Works across XHTML, CSS, JS, Go, Python, LaTeX, etc.' },
            { title: '<kbd class="help-kbd">Ctrl+Space</kbd> / <kbd class="help-kbd">F1</kbd> · CSS IntelliSense &amp; Reference', body: 'Project <code>.class</code>/<code>#id</code> &amp; CSS property autocomplete + contextual W3C/MDN card.' },
            { title: '<kbd class="help-kbd">Alt+Z</kbd> · Toggle Word Wrap', body: 'Switch soft line wrapping on or off (persisted in SQLite).' },
          ], true)}

          <h4 style="margin:12px 0 6px;font-size:12.5px;color:var(--accent)">Pre-Flight, Bookmarks, Find &amp; Build</h4>
          ${kvList([
            { title: '<kbd class="help-kbd">F8</kbd> / <kbd class="help-kbd">Shift+F8</kbd> · Next / Prev Problem (Ln &amp; Col)', body: 'Step directly through Pre-Flight Errors, Warnings &amp; Info by exact line and column.' },
            { title: '<kbd class="help-kbd">Ctrl+F2</kbd> / <kbd class="help-kbd">F2</kbd> / <kbd class="help-kbd">Shift+F2</kbd> · Bookmarks', body: 'Toggle or cycle clickable gutter line bookmarks.' },
            { title: '<kbd class="help-kbd">Ctrl+F</kbd> / <kbd class="help-kbd">Ctrl+H</kbd> / <kbd class="help-kbd">Ctrl+Shift+F</kbd> · Find &amp; Replace', body: 'Go RE2 regex search in active file or across the entire book project.' },
            { title: '<kbd class="help-kbd">Ctrl+Alt+T</kbd> · Insert / Populate Visual Table Grid (GDocs Style)', body: 'Hover to choose Columns × Rows and insert clean visual XHTML (<code>&lt;tr&gt;&lt;th&gt;Column 1&lt;/th&gt;…&lt;/tr&gt;</code>) or Markdown tables, or populate an existing <code>&lt;table&gt;&lt;/table&gt;</code>.' },
            { title: '<kbd class="help-kbd">Ctrl+Alt+O</kbd> · Vellum-Style Drop Caps &amp; Fleuron Gallery', body: 'Browse bundled Garamontio &amp; Libertinus Serif Initials drop caps plus 14+ public-domain typographic &amp; SVG fleurons.' },
            { title: '<kbd class="help-kbd">Ctrl+&#96;</kbd> · Open Ebookbuild Studio Shell', body: 'Run <code>cd</code>, <code>ls</code>, <code>dir</code>, <code>mkdir</code>/<code>md</code>, <code>cat</code>, native <code>git</code>, and <code>fossil</code> directly inside Studio.' },
            { title: '<kbd class="help-kbd">Ctrl+Shift+B</kbd> · Build EPUB &amp; Validate', body: 'Compile EPUB 2.0.1/3.3 with ARC checksums and validation.' },
            { title: '<kbd class="help-kbd">Ctrl+Shift+V</kbd> · Toggle Live Preview', body: 'Side-by-side XHTML, Markdown, or SVG live preview.' },
          ], true)}
        </div>

        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">🔎 Regular Expressions (Regex) — Why Investing Time Learning Them Pays Back Forever</h3>
            <button type="button" class="small-btn" data-help-source="source/regular-expressions-cheat-sheet-v2.pdf">📄 Open Regex Cheat Sheet PDF</button>
          </div>
          <p class="help-p"><strong>Regular expressions (regex)</strong> look cryptic for your first afternoon — and then become one of the highest-leverage skills you will ever learn as an editor, micropublisher, archivist, or software engineer. A single 30-character pattern replaces 6 hours of mind-numbing manual editing across 40 book chapters (converting OCR straight quotes, reformatting 200 footnote anchors, indenting continuation paragraphs, stripping Word junk spans, or auditing bare ampersands) in under a second with zero fatigue mistakes.</p>
          ${callout('best', '10-Minute Regex Starter Ladder (Learn in This Order!)', '<strong>1. Anchors:</strong> <code>^</code> (start of line) &amp; <code>$</code> (end of line) · <strong>2. Character classes:</strong> <code>[0-9]</code> (<code>\\d</code>), <code>[a-zA-Z]</code>, <code>\\s</code> (whitespace), <code>[^&gt;]+</code> (anything except <code>&gt;</code>) · <strong>3. Quantifiers:</strong> <code>?</code> (0–1), <code>*</code> (0+), <code>+</code> (1+), <code>{2,4}</code> (2 to 4) · <strong>4. Lazy vs Greedy:</strong> add <code>?</code> (<code>&lt;i&gt;.+?&lt;/i&gt;</code>) so it stops at the <em>first</em> closing tag instead of swallowing the whole paragraph! · <strong>5. Capture groups &amp; backreferences:</strong> wrap what you want to keep in <code>(…)</code> and reuse it in Replace as <code>$1</code>, <code>$2</code> (or <code>\\1</code> in Python/Notepad++).')}

          <h4 style="margin:12px 0 6px;font-size:12.5px;color:var(--accent)">Regex Engines &amp; Syntax Dialects Compared (Know Which Tool Speaks Which!)</h4>
          ${kvList([
            { title: 'Go RE2 (Ebookbuild Studio &amp; Google Docs!)', badge: 'Linear-Time Safe · Zero Freeze', badgeClass: 'clean', body: '<strong>Where:</strong> Ebookbuild Studio’s Find &amp; Replace / Regex Lab AND <strong>Google Docs</strong> (<code>Ctrl+H</code> → ☑ <em>Use regular expressions</em> — yes, Google Docs natively supports RE2 regex for pre-import manuscript cleanup!).<br/><strong>Syntax:</strong> Uses <code>$1</code> / <code>${1}</code> in replacements, inline flags <code>(?i)</code> case-insensitive / <code>(?m)</code> multiline / <code>(?s)</code> dot-all, and rich UTF-8 Unicode classes (<code>\\p{L}</code>, <code>\\p{Greek}</code>).<br/><strong>Key Guardrail:</strong> Deliberately omits search-side backreferences (<code>\\1</code> inside Find) and lookarounds (<code>(?=…)</code> / <code>(?&lt;=…)</code>) to guarantee <code>O(n)</code> linear speed — it can <em>never</em> catastrophically hang on a 500-page book!' },
            { title: 'Perl &amp; PCRE / PCRE2 (Perl, PHP, Sigil, ripgrep --pcre2)', badge: 'Full Powerhouse', badgeClass: 'clean', body: 'The gold-standard dialect that inspired almost every modern regex engine. Supports full positive/negative <strong>lookaheads</strong> (<code>(?=…)</code>, <code>(?!…)</code>), <strong>lookbehinds</strong> (<code>(?&lt;=…)</code>, <code>(?&lt;!…)</code>), <code>\\K</code> match reset, atomic groups, and recursive patterns. Note: Sigil’s EPUB editor uses PCRE2!' },
            { title: 'Python (re &amp; third-party regex module)', badge: 'Clean Scripting', body: 'Always write patterns with raw strings <code>r"\\b\\d{4}\\b"</code> so backslashes aren’t eaten by Python string escapes! Uses named capture groups <code>(?P&lt;year&gt;\\d{4})</code> with <code>\\g&lt;year&gt;</code> or <code>\\1</code> in <code>re.sub()</code>, supports <code>re.VERBOSE</code> multi-line commented patterns, and handles full Unicode cleanly in Python 3.' },
            { title: 'JavaScript / ECMAScript (VS Code, Browsers, Node.js)', badge: 'ES2018+ Modern', body: 'Supports lookbehinds, named groups <code>(?&lt;name&gt;…)</code>, Unicode property escapes <code>\\p{Script=Greek}</code> with <code>/u</code> flag, and <code>$1</code> / <code>$&lt;name&gt;</code> in replacements. <em>VS Code quirk:</em> Single-file Find uses JS/ECMAScript regex, while Workspace Search uses Rust <code>regex</code> (auto-falling back to PCRE2 when lookarounds/backreferences are detected)!' },
            { title: 'Notepad++ (Boost.Regex / PCRE-Style)', badge: 'Windows Classic · Case Magic!', badgeClass: 'clean', body: 'Beloved by Windows bookmakers! Uses <code>\\1</code> or <code>$1</code> in replacements, distinguishes Windows <code>\\r\\n</code> vs Unix <code>\\n</code> line endings, has a dedicated <em>“. matches newline”</em> checkbox, and shines with <strong>built-in replacement case modifiers</strong>: <code>\\U$1</code> (UPPERCASE), <code>\\L$1</code> (lowercase), and <code>\\u$1</code> (Capitalise First Letter) — brilliant for fixing shouted headings!' },
            { title: 'POSIX BRE / ERE (grep, sed, awk) &amp; Vim', badge: 'Unix CLI Quirks', body: 'Watch out in terminal scripts: classic <code>grep</code>/<code>sed</code> (BRE) require escaping <code>\\(…\\)</code> and <code>\\+</code> unless you pass <code>grep -E</code> / <code>sed -E</code> (ERE), and lack <code>\\d</code> shortcuts (use <code>[0-9]</code> or <code>[[:digit:]]</code> instead).' },
          ])}

          <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:10px;padding-top:8px;border-top:1px solid var(--border)">
            <button type="button" class="small-btn btn-primary" data-help-url="https://regexr.com/">⚡ RegExr — Interactive Playground &amp; Learn Regex ↗</button>
            <button type="button" class="small-btn" data-help-url="https://regex101.com/">🧪 Regex101 Live Debugger (Go/PCRE/Python/JS) ↗</button>
            <button type="button" class="small-btn" data-help-url="https://regexone.com/">🎓 RegexOne Interactive Lessons ↗</button>
            <button type="button" class="small-btn" data-help-url="https://github.com/google/re2/wiki/Syntax">📘 Official Go RE2 Syntax Reference ↗</button>
            <button type="button" class="small-btn" data-help-url="https://www.regular-expressions.info/">📚 Regular-Expressions.info ↗</button>
          </div>
        </div>

        <div class="mini-card help-card">
          <h3>Copyable Go RE2 E-Book Production Regex Cookbook (Fixing Line Breaks &amp; Adding Tags!)</h3>
          <p class="help-p">Most real-world e-book regex work comes down to two repetitive jobs: <strong>fixing broken OCR / PDF hard line-breaks</strong> and <strong>wrapping raw text cleanly into semantic XHTML tags</strong>. Copy any recipe straight into Studio’s Find &amp; Replace (<code>Ctrl+H</code>) or Regex Lab:</p>
          ${codeBlock('1. Join Broken OCR / PDF Hard Line-Breaks Inside Paragraphs', 'Go RE2', 'Find:    ([^.!?:;"”’>\\n])\\n([a-z0-9“"‘\'(])\nReplace: $1 $2\n// Tip: Rejoins wrapped lines where the previous line didn\'t finish a sentence!')}
          ${codeBlock('2. Wrap Every Plain-Text Line Into <p>…</p> Paragraph Tags', 'Go RE2', 'Find:    (?m)^([^<\\s][^\\n]+)$\nReplace: \\t\\t<p>$1</p>')}
          ${codeBlock('3. Promote First Paragraph After Headings / Scene Breaks to <p class="noindent">', 'Go RE2', 'Find:    (</h[1-6]>|<hr\\s*/>)\\s*\\n\\s*<p>\nReplace: $1\\n\\t<p class="noindent">')}
          ${codeBlock('4. Strip Trailing Spaces & Collapse 3+ Blank Lines Into One', 'Go RE2', 'Trailing spaces -> Find: (?m)[ \\t]+$   Replace: (empty)\nExtra blanks    -> Find: \\n{3,}        Replace: \\n\\n')}
          ${codeBlock('5. Convert Markdown **Bold** and *Italic* Into XHTML <b> / <i> Tags', 'Go RE2', 'Bold   -> Find: \\*\\*([^*\\n]+?)\\*\\*   Replace: <b>$1</b>\nItalic -> Find: \\*([^*\\n]+?)\\*       Replace: <i>$1</i>')}
          ${codeBlock('6. Wrap Bare Chapter Headings Into Semantic <h2 id="ch-N"> Tags', 'Go RE2', 'Find:    (?m)^Chapter\\s+(\\d+)\\s*[:\\-–—]?\\s*(.*)$\nReplace: <h2 id="ch-$1" class="subheading">Chapter $1: $2</h2>')}
          ${codeBlock('7. Convert Double Hyphens (--) to Em Dash (—) & Spaced Hyphens to En Dash', 'Go RE2', 'Em dash -> Find: --        Replace: —\nEn dash -> Find: \\s-\\s     Replace:  – ')}
          ${codeBlock('8. Strip Junk Word/InDesign <span class="calibreN">…</span> Wrappers', 'Go RE2', 'Find:    <span\\s+class="calibre\\d+">([\\s\\S]*?)</span>\nReplace: $1')}
          ${codeBlock('9. Fix Spaced Punctuation Artifacts from OCR (space before , ; : ? !)', 'Go RE2', 'Find:    \\s+([,;:\\?!])\nReplace: $1')}
          ${codeBlock('10. Find Forbidden HTML4 Named Entities in XHTML', 'Go RE2 (Studio & GDocs)', '&([a-zA-Z][a-zA-Z0-9]*);  // Tip: Studio Pre-Flight flags non-XML named entities automatically!')}
          ${codeBlock('11. Indent Continuation <p> Tags to 2 Tabs (Motley Press)', 'Go RE2', 'Find:    ^\\t?<p>\\nReplace: \\t\\t<p>')}
          ${codeBlock('12. Find Empty Spacer Paragraphs (<p></p> / <p>&#160;</p>)', 'Go RE2', '(?i)<p\\b[^>]*>(?:\\s|&#160;|&nbsp;|<br\\s*/?>)*</p>')}
          ${codeBlock('13. Swap Hyphenated Year Ranges to En Dash (1871-1947 → 1871–1947)', 'Go RE2', 'Find:    \\b((?:1[0-9]|20)[0-9]{2})-((?:1[0-9]|20)[0-9]{2})\\b\\nReplace: $1–$2')}
          ${codeBlock('14. Find Bare Unescaped Ampersands in XHTML', 'Go RE2', '&(?:[^#a-zA-Z]|#[xX]?[^0-9a-fA-F;]|[a-zA-Z][a-zA-Z0-9]*[^;a-zA-Z0-9]|$)')}
        </div>
      `;

    case 'epub-tags':
      return renderEPUBTagReferenceSection({ kvList, callout, docFigure }, tagFilterState);

    case 'drm-ownership':
      return renderDRMAndOwnershipSection({ kvList, callout, quoteBlock, docFigure });

    case 'book-design-101':
      return renderBookDesignSection({ kvList, callout, codeBlock, quoteBlock, docFigure });

    case 'standard-ebooks':
      return `
        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">📚 Standard Ebooks — Mission, Craft Standards &amp; Ebookbuild Studio Workflow</h3>
            <span class="lib-val-pill clean">CC0 Public Domain · Built-In Studio Support ✓</span>
          </div>
          <p class="help-p"><strong>Standard Ebooks</strong> (<code>standardebooks.org</code>, founded by Alex Cabal) is a volunteer-driven, not-for-profit project dedicated to producing <strong>meticulously typeset, semantically rich, DRM-free, CC0 public-domain editions</strong> of classic literature. Where raw Project Gutenberg files are often stripped-down plain text or rough automated HTML, Standard Ebooks treats every e-book like a fine-press archival edition — hand-proofed against original page scans, upgraded with modern typography, wrapped in fine-art public-domain covers, and distributed freely in Compatible EPUB, Advanced EPUB 3, Kobo Kepub, and Kindle formats.</p>
          ${callout('best', 'Standard Ebooks’ Core Mission &amp; Philosophy', '• <strong>100% Free &amp; Uncopyrighted (CC0):</strong> Every typographic improvement, cover design, and semantic markup edit is dedicated straight back into the public domain.<br/>• <strong>Modern Typography &amp; Clean Semantics:</strong> Strict HTML5/XHTML 5 with zero inline <code>style</code> hacks, zero empty spacer paragraphs, genuine curly punctuation, closed em-dashes, small-caps Roman numerals (<code>z3998:roman</code>), and accessible DAISY/EPUB 3 landmarks.<br/>• <strong>Volunteer Peer Review on GitHub:</strong> Every single book lives in its own Git repository and passes automated <code>se lint</code> + human editorial review before release.')}
          ${kvList([
            { title: 'Popular &amp; Landmark Standard Ebooks Editions (1,000+ Free Titles!)', badge: 'Benchmark Craft Showcase', badgeClass: 'clean', body: '• <strong><em>The Count of Monte Cristo</em></strong> (Alexandre Dumas) &amp; <strong><em>Les Misérables</em></strong> (Victor Hugo) — monumental multi-volume classics made effortless to navigate.<br/>• <strong><em>Ulysses</em></strong> (James Joyce) &amp; <strong><em>The Great Gatsby</em></strong> (F. Scott Fitzgerald) — celebrated for typographic fidelity and faithful handling of experimental prose.<br/>• <strong><em>Pride and Prejudice</em></strong> (Jane Austen), <strong><em>Dracula</em></strong> (Bram Stoker), <strong><em>Frankenstein</em></strong> (Mary Shelley), <strong><em>Crime and Punishment</em></strong> (Fyodor Dostoevsky), <strong><em>Moby-Dick</em></strong> (Herman Melville), <strong><em>Meditations</em></strong> (Marcus Aurelius), <strong><em>The Republic</em></strong> (Plato), and the complete <strong>Sherlock Holmes</strong> &amp; <strong>H. P. Lovecraft</strong> canons!' },
            { title: 'Standard Ebooks Typography &amp; Bespoke <em>Standard Blackletter</em> (CC0 — Bundled in Studio!)', badge: '★ CC0 Font Bundled Offline!', badgeClass: 'clean', body: 'Standard Ebooks covers and title pages pair <strong>League Spartan</strong> (bold geometric all-caps sans) with <strong>Sorts Mill Goudy</strong> (classic oldstyle serif) from The League of Moveable Type — and when historical editions call for authentic gothic/blackletter headings (e.g. medieval notices, newspaper mastheads, or Victorian certificates), Standard Ebooks created its own public-domain typeface: <strong><em>Standard Blackletter</em></strong> (designed by David Grigg in 2019 from pre-1924 engrossing manuals like <em>The Zanerian Manual</em>, released under <strong>CC0</strong>).<div class="se-blackletter-specimen">Standard Blackletter — Craft Editions for the Public Domain (1887–2026)</div><div class="mini-card-sub">Rendered live above using <code>frontend/dist/fonts/Standard-Blackletter.otf</code> bundled offline inside Ebookbuild Studio!</div>' },
          ])}
        </div>

        <div class="mini-card help-card">
          <h3>How Ebookbuild Studio Fits the Official Standard Ebooks Workflow (Step by Step)</h3>
          <p class="help-p">Traditionally, Standard Ebooks contributors juggle a Python CLI (<code>se</code>), a text editor, Git, Inkscape/GIMP, Java <code>epubcheck</code>, and Kobo/Kindle previewers. <strong>Ebookbuild Studio brings the entire SE production cycle into one offline desktop workbench</strong> (via <strong>Book → 📚 Standard Ebooks Workflow Studio</strong>):</p>
          ${kvList([
            { title: 'Step 1 · Scaffold Official SE Repo Layout (<code>se create-draft</code>)', badge: 'Native in Studio ✓', badgeClass: 'clean', body: 'Generates <code>src/epub/text/</code>, <code>src/epub/css/core.css</code>, <code>se.css</code>, <code>local.css</code>, <code>titlepage.xhtml</code>, <code>imprint.xhtml</code>, <code>colophon.xhtml</code>, <code>uncopyright.xhtml</code>, <code>toc.xhtml</code>, and <code>content.opf</code> pre-wired with <code>se:</code> RDFa vocabulary, <code>marc:relators</code>, and EPUB Accessibility 1.1 metadata.' },
            { title: 'Step 2 · Source Cleanup, Typogrify &amp; TagMechanic', badge: 'Native in Studio ✓', badgeClass: 'clean', body: 'Clean raw Gutenberg/OCR HTML using Studio’s balanced <strong>TagMechanic</strong> (unwrap junk spans), <strong>Saved Regex Pipelines</strong>, and <strong>Standard Ebooks Typogrify Polish</strong> (initials NBSP <code>J.&#160;R.&#160;R.</code>, SI unit NBSP, smart quotes, closed em-dashes, ellipses).' },
            { title: 'Step 3 · Automated Semantic Tagging (<code>se semanticate</code>) &amp; Lint (<code>se lint</code>)', badge: 'Native in Studio ✓', badgeClass: 'clean', body: 'Auto-wraps Roman numerals (<code>&lt;abbr epub:type="z3998:roman"&gt;</code>), dotted initialisms (<code>z3998:initialism</code>), and semantic <code>&lt;strong&gt;</code>, then runs Studio’s 12-rule <strong><code>se lint</code></strong> pass + full native <strong>EPUBCheck 5.4</strong> + <strong>Access-Aide Accessibility Auditor</strong>!' },
            { title: 'Step 4 · 1400×2100 Fine-Art Cover &amp; Titlepage SVG (<code>se build-images</code>)', badge: 'Native in Studio ✓', badgeClass: 'clean', body: 'Generates SE’s iconic 1400×2100 translucent-banner cover SVG (League Spartan + gold rule) and matching <code>titlepage.svg</code> directly into <code>src/epub/images/</code>.' },
            { title: 'Step 5 · Multi-Format Distribution Build (<code>se build</code>) &amp; Git PR', badge: 'Compatible · Advanced · Kobo Kepub', badgeClass: 'clean', body: 'Builds <strong>Compatible EPUB</strong>, <strong>Advanced EPUB 3</strong>, and <strong>Kobo Kepub (<code>.kepub.epub</code> with <code>koboSpan</code> wrapping)</strong> into <code>dist-se/</code>, tests live in <strong>▶ Test Book</strong>, and commits/pushes cleanly via Studio’s built-in <strong>Git Studio</strong>!' },
          ])}
          <div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap">
            <button type="button" class="small-btn" data-help-url="https://standardebooks.org/">Standard Ebooks Catalogue ↗</button>
            <button type="button" class="small-btn" data-help-url="https://standardebooks.org/manual">Standard Ebooks Manual of Style ↗</button>
            <button type="button" class="small-btn" data-help-url="https://github.com/standardebooks/standard-blackletter">Standard Blackletter (CC0 GitHub) ↗</button>
            <button type="button" class="small-btn" data-help-url="https://github.com/standardebooks/tools">Official SE Python CLI Tools ↗</button>
          </div>
        </div>
      `;

    default:
      return renderBibleGuideSection(secId, { kvList, callout, docFigure }) || renderInfraSection(secId, { kvList, callout, codeBlock, quoteBlock, docFigure }) || renderNordicAndEuroLanguageSection(secId, { kvList, callout, codeBlock }) || renderLanguageSection(secId, { kvList, callout, codeBlock, docFigure }) || renderExtraNicheSection(secId, { kvList, callout, docFigure }) || '';
  }
}

let tagFilterState = { cat: 'all', q: '' };

// =============================================================================
// INSTANT CACHED HANDBOOK SEARCH INDEX (<1ms per search · Ranked Snippets · In-Chapter Jump)
// =============================================================================
let HELP_SEARCH_INDEX = null;

function decodeBasicEntities(s) {
  return String(s || '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;|&#160;/g, ' ')
    .replace(/&mdash;|&#8212;/g, '—')
    .replace(/&ndash;|&#8211;/g, '–')
    .replace(/&hellip;|&#8230;/g, '…');
}

function getHelpSearchIndex() {
  if (HELP_SEARCH_INDEX) return HELP_SEARCH_INDEX;
  const savedTagFilter = { ...tagFilterState };
  tagFilterState = { cat: 'all', q: '' };
  HELP_SEARCH_INDEX = HELP_SECTIONS.map((sec) => {
    const html = renderSectionBody(sec.id) || '';
    // Extract section headings (h2, h3, h4, .kv-title)
    const headings = [];
    const seenH = new Set();
    const hRe = /<(?:h2|h3|h4)\b[^>]*>([\s\S]*?)<\/(?:h2|h3|h4)>|<div class="kv-title">([\s\S]*?)<\/div>/gi;
    let hm;
    while ((hm = hRe.exec(html)) !== null) {
      const txt = decodeBasicEntities((hm[1] || hm[2] || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
      if (txt && txt.length >= 2 && txt.length <= 140 && !seenH.has(txt)) {
        seenH.add(txt);
        headings.push({ text: txt, lower: txt.toLowerCase() });
      }
    }
    // Strip inline <style>, <script>, <svg> markup before flattening plain text
    const stripped = html
      .replace(/<svg\b[\s\S]*?<\/svg>/gi, ' ')
      .replace(/<style\b[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, ' ');
    const plain = decodeBasicEntities(stripped).replace(/\s+/g, ' ').trim();
    return {
      sec,
      titleLower: sec.title.toLowerCase(),
      subLower: sec.sub.toLowerCase(),
      groupLower: sec.group.toLowerCase(),
      headings,
      plain,
      plainLower: plain.toLowerCase(),
    };
  });
  tagFilterState = savedTagFilter;
  return HELP_SEARCH_INDEX;
}

function highlightQueryTermsHTML(text, tokens) {
  const safe = escapeHTML(text);
  if (!tokens.length) return safe;
  const sorted = [...tokens].sort((a, b) => b.length - a.length);
  const pat = sorted.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
  try {
    return safe.replace(new RegExp(`(${pat})`, 'gi'), '<mark class="help-hit">$1</mark>');
  } catch (_) {
    return safe;
  }
}

function searchHelpIndex(rawQuery) {
  const t0 = performance.now();
  const qNorm = String(rawQuery || '').trim().toLowerCase();
  if (!qNorm) return { results: [], tokens: [], elapsedMs: 0 };
  const tokens = qNorm.split(/\s+/).filter(Boolean);
  const idx = getHelpSearchIndex();
  const results = [];

  for (const item of idx) {
    // Require every token to appear somewhere in title, subtitle, group, or plain body
    let allFound = true;
    for (const tok of tokens) {
      if (!item.plainLower.includes(tok) && !item.titleLower.includes(tok) && !item.subLower.includes(tok) && !item.groupLower.includes(tok)) {
        allFound = false;
        break;
      }
    }
    if (!allFound) continue;

    let score = 0;
    if (item.titleLower.includes(qNorm)) score += 140;
    if (item.subLower.includes(qNorm)) score += 60;
    if (item.plainLower.includes(qNorm)) score += 35;

    const matchedHeadings = [];
    for (const h of item.headings) {
      if (h.lower.includes(qNorm) || tokens.every((tok) => h.lower.includes(tok))) {
        matchedHeadings.push(h.text);
        score += 32;
      } else if (tokens.some((tok) => tok.length >= 3 && h.lower.includes(tok))) {
        if (matchedHeadings.length < 4) matchedHeadings.push(h.text);
        score += 10;
      }
    }

    for (const tok of tokens) {
      if (item.titleLower.includes(tok)) score += 45;
      if (item.subLower.includes(tok)) score += 18;
    }

    // Count occurrences & extract up to 3 distinct non-overlapping context excerpts
    const snippets = [];
    let totalHits = 0;
    const primaryTok = item.plainLower.includes(qNorm) ? qNorm : tokens[0];
    let pos = 0;
    let lastSnipEnd = -1;
    while (pos < item.plainLower.length) {
      const hit = item.plainLower.indexOf(primaryTok, pos);
      if (hit < 0) break;
      totalHits++;
      if (snippets.length < 3 && hit >= lastSnipEnd + 40) {
        const s = Math.max(0, hit - 72);
        const e = Math.min(item.plain.length, hit + primaryTok.length + 110);
        const lead = s > 0 ? '…' : '';
        const trail = e < item.plain.length ? '…' : '';
        snippets.push(lead + item.plain.slice(s, e).trim() + trail);
        lastSnipEnd = e;
      }
      pos = hit + primaryTok.length;
      if (totalHits >= 99) break;
    }
    score += Math.min(25, totalHits * 2);

    results.push({
      sec: item.sec,
      score,
      totalHits: Math.max(totalHits, matchedHeadings.length || 1),
      matchedHeadings: matchedHeadings.slice(0, 4),
      snippets,
    });
  }

  results.sort((a, b) => b.score - a.score);
  return { results, tokens, elapsedMs: Math.max(0.1, performance.now() - t0) };
}

// Safely highlight search tokens inside a rendered chapter's DOM text nodes (never touching tags/SVGs/buttons)
function applyInChapterHighlights(rootEl, rawQuery) {
  if (!rootEl || !rawQuery) return [];
  const tokens = String(rawQuery).trim().toLowerCase().split(/\s+/).filter((t) => t.length >= 2);
  if (!tokens.length) return [];
  const sorted = [...tokens].sort((a, b) => b.length - a.length);
  const re = new RegExp(`(${sorted.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'gi');

  const walker = document.createTreeWalker(rootEl, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
      const p = node.parentElement;
      if (!p || p.closest('button, input, textarea, select, svg, script, style, .help-inpage-bar, .help-pager')) {
        return NodeFilter.FILTER_REJECT;
      }
      return re.test(node.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
    },
  });

  const nodes = [];
  let n;
  while ((n = walker.nextNode())) {
    re.lastIndex = 0;
    nodes.push(n);
    if (nodes.length >= 300) break;
  }

  const marks = [];
  for (const textNode of nodes) {
    const val = textNode.nodeValue;
    re.lastIndex = 0;
    const frag = document.createDocumentFragment();
    let last = 0;
    let m;
    while ((m = re.exec(val)) !== null) {
      if (m.index > last) frag.appendChild(document.createTextNode(val.slice(last, m.index)));
      const mk = document.createElement('mark');
      mk.className = 'help-hit';
      mk.textContent = m[0];
      frag.appendChild(mk);
      marks.push(mk);
      last = m.index + m[0].length;
    }
    if (last < val.length) frag.appendChild(document.createTextNode(val.slice(last)));
    textNode.parentNode?.replaceChild(frag, textNode);
  }
  return marks;
}

export function renderHelpCenterTab(container, tab, hooks) {
  if (!tab.helpState) {
    tab.helpState = { section: 'overview', query: '', activeHighlight: '', lastSearchQuery: '' };
  }
  const st = tab.helpState;

  const groups = [];
  for (const s of HELP_SECTIONS) {
    let g = groups.find((x) => x.name === s.group);
    if (!g) {
      g = { name: s.group, items: [] };
      groups.push(g);
    }
    g.items.push(s);
  }

  container.className = 'special-tab-view reader-shell';
  container.innerHTML = `
    <div class="reader-toolbar">
      <div class="reader-tb-group">
        <span class="reader-book-title">❓ Ebookbuild Studio — Comprehensive Help &amp; Micropublisher Handbook</span>
        <span class="lib-val-pill muted">${HELP_SECTIONS.length} Chapters · Instant Search · Offline</span>
      </div>
      <div class="reader-tb-group">
        <input type="text" id="help-search" value="${escapeHTML(st.query)}" placeholder="Search ${HELP_SECTIONS.length} chapters (/ or Ctrl+K): Greek, Kashida, ONIX, DRM, Regex, Standard Ebooks…" style="width:420px;background:var(--bg-input);color:var(--fg-strong);border:1px solid var(--border-strong);border-radius:4px;padding:4px 9px;font-size:12px"/>
        <button type="button" class="small-btn ${st.query ? '' : 'hidden'}" id="help-clear">Clear</button>
      </div>
    </div>

    <div class="help-layout">
      <nav class="help-nav" id="help-nav-rail">
        ${groups.map((g) => `
          <div class="help-nav-group">${escapeHTML(g.name)}</div>
          ${g.items.map((s) => `
            <button type="button" class="help-nav-item" data-help-sec="${escapeHTML(s.id)}">
              <span class="help-nav-num">${s.num}</span>
              <span class="help-nav-text">
                <strong>${s.icon} ${escapeHTML(s.title)}</strong>
                <small>${escapeHTML(s.sub)}</small>
              </span>
              <span class="help-nav-badge hidden" data-nav-badge="${escapeHTML(s.id)}"></span>
            </button>
          `).join('')}
        `).join('')}
      </nav>
      <div class="help-content" id="help-content-scroll"></div>
    </div>
  `;

  const searchInp = container.querySelector('#help-search');
  const clearBtn = container.querySelector('#help-clear');
  const navRail = container.querySelector('#help-nav-rail');
  const helpScroll = container.querySelector('#help-content-scroll');

  const openFigZoom = (imgEl) => {
    if (!imgEl || !imgEl.src) return;
    const fig = imgEl.closest('figure');
    const cap = fig?.querySelector('figcaption')?.textContent?.trim() || imgEl.alt || '';
    const isDarkNative = Boolean(imgEl.closest('.help-figure-img-wrap.dark-native'));
    openImageZoomLightbox({
      src: imgEl.currentSrc || imgEl.src,
      alt: imgEl.alt || 'Documentation Figure',
      caption: cap,
      darkCanvas: isDarkNative,
    });
  };

  const updateNavHighlights = (matchMap = null) => {
    const q = (st.query || '').trim();
    navRail?.querySelectorAll('.help-nav-item').forEach((btn) => {
      const id = btn.dataset.helpSec;
      const badge = btn.querySelector('[data-nav-badge]');
      if (matchMap && q) {
        const cnt = matchMap.get(id) || 0;
        btn.classList.toggle('active', false);
        btn.classList.toggle('is-dimmed', cnt === 0);
        if (badge) {
          badge.textContent = cnt >= 99 ? '99+' : String(cnt);
          badge.classList.toggle('hidden', cnt === 0);
        }
      } else {
        btn.classList.toggle('active', st.section === id);
        btn.classList.remove('is-dimmed');
        if (badge) badge.classList.add('hidden');
      }
    });
  };

  const bindContentEvents = (marks = []) => {
    let curMarkIdx = 0;
    const focusMark = (idx) => {
      if (!marks.length) return;
      curMarkIdx = ((idx % marks.length) + marks.length) % marks.length;
      marks.forEach((m, i) => m.classList.toggle('help-hit-cur', i === curMarkIdx));
      const target = marks[curMarkIdx];
      target?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      const ctr = helpScroll.querySelector('#help-inpage-counter');
      if (ctr) ctr.textContent = `${curMarkIdx + 1} / ${marks.length}`;
    };

    if (marks.length) {
      setTimeout(() => focusMark(0), 20);
      helpScroll.querySelector('#help-inpage-prev')?.addEventListener('click', () => focusMark(curMarkIdx - 1));
      helpScroll.querySelector('#help-inpage-next')?.addEventListener('click', () => focusMark(curMarkIdx + 1));
    }
    helpScroll.querySelector('#help-inpage-back')?.addEventListener('click', () => {
      st.query = st.lastSearchQuery || st.activeHighlight || '';
      st.activeHighlight = '';
      if (searchInp) searchInp.value = st.query;
      clearBtn?.classList.toggle('hidden', !st.query);
      renderContent(false);
    });
    helpScroll.querySelector('#help-inpage-clear')?.addEventListener('click', () => {
      st.activeHighlight = '';
      renderContent(false);
    });

    helpScroll.querySelectorAll('[data-jump-sec], [data-help-jump]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const targetSec = btn.dataset.jumpSec || btn.dataset.helpJump;
        const keepHighlight = btn.dataset.jumpHighlight || '';
        if (!targetSec) return;
        st.section = targetSec;
        if (keepHighlight) {
          st.lastSearchQuery = st.query;
          st.activeHighlight = keepHighlight;
          st.query = '';
          if (searchInp) searchInp.value = '';
          clearBtn?.classList.add('hidden');
        } else {
          st.query = '';
          st.activeHighlight = '';
          if (searchInp) searchInp.value = '';
          clearBtn?.classList.add('hidden');
        }
        renderContent(true);
      });
    });

    helpScroll.querySelector('#tag-ref-search')?.addEventListener('input', (e) => {
      tagFilterState.q = e.target.value;
      renderContent(false);
      const inp = helpScroll.querySelector('#tag-ref-search');
      if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
    });
    helpScroll.querySelectorAll('[data-tag-cat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        tagFilterState.cat = btn.dataset.tagCat || 'all';
        renderContent(false);
      });
    });
    helpScroll.querySelectorAll('[data-help-act]').forEach((btn) => {
      btn.addEventListener('click', () => hooks?.runHelpAction?.(btn.dataset.helpAct));
    });
    helpScroll.querySelectorAll('[data-help-url]').forEach((btn) => {
      btn.addEventListener('click', () => hooks?.openExternalURL?.(btn.dataset.helpUrl));
    });
    helpScroll.querySelectorAll('[data-help-source]').forEach((btn) => {
      btn.addEventListener('click', () => hooks?.openSourceDoc?.(btn.dataset.helpSource));
    });
    helpScroll.querySelectorAll('.help-copy-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const txt = btn.dataset.copyCode || '';
        try {
          await navigator.clipboard.writeText(txt);
          const orig = btn.textContent;
          btn.textContent = 'Copied ✓';
          setTimeout(() => { btn.textContent = orig; }, 1400);
          hooks?.toast?.('Copied code snippet to clipboard');
        } catch (_) {}
      });
    });
    helpScroll.querySelectorAll('.help-figure img, .help-portrait-frame img').forEach((im) => {
      im.style.cursor = 'zoom-in';
      im.addEventListener('click', () => openFigZoom(im));
    });
    helpScroll.querySelectorAll('.help-fig-zoom-btn').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const im = btn.closest('.help-figure-img-wrap')?.querySelector('img');
        openFigZoom(im);
      });
    });
  };

  const renderContent = (scrollTop = false) => {
    const q = (st.query || '').trim();
    clearBtn?.classList.toggle('hidden', !q);

    if (q) {
      const { results, tokens, elapsedMs } = searchHelpIndex(q);
      const matchMap = new Map(results.map((r) => [r.sec.id, r.totalHits]));
      updateNavHighlights(matchMap);

      if (!results.length) {
        helpScroll.innerHTML = `
          <div class="empty-state" style="padding:36px 24px">
            <div style="font-size:26px;margin-bottom:8px">🔎</div>
            <strong>No handbook chapters matched “${escapeHTML(q)}”</strong>
            <div class="mini-card-sub" style="margin-top:6px">Try shorter or multi-word queries like <code>greek polytonic</code>, <code>arabic kashida</code>, <code>onix</code>, <code>standard ebooks</code>, <code>drm</code>, <code>regex</code>, <code>esperanto</code>, or <code>raid</code>.</div>
          </div>
        `;
      } else {
        helpScroll.innerHTML = `
          <div class="help-sr-header">
            <span>Found <strong>${results.length}</strong> chapter${results.length === 1 ? '' : 's'} matching <strong>“${escapeHTML(q)}”</strong> <span class="mini-card-sub">(${elapsedMs.toFixed(1)} ms · ranked by relevance)</span></span>
            <span class="mini-card-sub">Click any result to jump straight to the highlighted match</span>
          </div>
          <div class="help-sr-list">
            ${results.map((r) => `
              <div class="help-sr-card" data-jump-sec="${escapeHTML(r.sec.id)}" data-jump-highlight="${escapeHTML(q)}" role="button" tabindex="0">
                <div class="help-sr-top">
                  <span class="help-nav-num">${escapeHTML(r.sec.num)}</span>
                  <strong class="help-sr-title">${r.sec.icon} ${highlightQueryTermsHTML(r.sec.title, tokens)}</strong>
                  <span class="lib-val-pill muted" style="font-size:10px">${escapeHTML(r.sec.group)}</span>
                  <span class="lib-val-pill clean" style="margin-left:auto;font-size:10px">${r.totalHits >= 99 ? '99+' : r.totalHits} hit${r.totalHits === 1 ? '' : 's'} →</span>
                </div>
                <div class="help-sr-sub">${highlightQueryTermsHTML(r.sec.sub, tokens)}</div>
                ${r.matchedHeadings.length ? `
                  <div class="help-sr-headings">
                    ${r.matchedHeadings.map((h) => `<span class="help-sr-hchip">§ ${highlightQueryTermsHTML(h, tokens)}</span>`).join('')}
                  </div>
                ` : ''}
                ${r.snippets.length ? `
                  <div class="help-sr-snips">
                    ${r.snippets.map((sn) => `<div class="help-sr-snip">${highlightQueryTermsHTML(sn, tokens)}</div>`).join('')}
                  </div>
                ` : ''}
              </div>
            `).join('')}
          </div>
        `;
      }
      bindContentEvents([]);
      if (scrollTop) helpScroll.scrollTop = 0;
      return;
    }

    updateNavHighlights(null);
    const curIdx = Math.max(0, HELP_SECTIONS.findIndex((s) => s.id === st.section));
    const sec = HELP_SECTIONS[curIdx];
    const prevSec = curIdx > 0 ? HELP_SECTIONS[curIdx - 1] : null;
    const nextSec = curIdx < HELP_SECTIONS.length - 1 ? HELP_SECTIONS[curIdx + 1] : null;
    const hlBanner = st.activeHighlight ? `
      <div class="help-inpage-bar">
        <span>🔍 Highlighting <strong>“${escapeHTML(st.activeHighlight)}”</strong></span>
        <span class="lib-val-pill muted" id="help-inpage-counter">0 / 0</span>
        <button type="button" class="small-btn" id="help-inpage-prev">↑ Prev</button>
        <button type="button" class="small-btn" id="help-inpage-next">↓ Next</button>
        <button type="button" class="small-btn" id="help-inpage-back" style="margin-left:auto">← Back to Search Results</button>
        <button type="button" class="small-btn" id="help-inpage-clear">✕ Clear</button>
      </div>
    ` : '';

    helpScroll.innerHTML = `
      ${hlBanner}
      <div class="help-chapter-meta">
        <span>Chapter ${sec.num} of ${String(HELP_SECTIONS.length).padStart(2, '0')} · ${escapeHTML(sec.group)}</span>
        <span>~${sec.readMin} min read</span>
      </div>
      ${renderSectionBody(st.section)}
      <div class="help-pager">
        ${prevSec ? `<button type="button" class="btn" data-jump-sec="${escapeHTML(prevSec.id)}">← ${prevSec.num} · ${escapeHTML(prevSec.title)}</button>` : '<span></span>'}
        ${nextSec ? `<button type="button" class="btn btn-primary" data-jump-sec="${escapeHTML(nextSec.id)}">${nextSec.num} · ${escapeHTML(nextSec.title)} →</button>` : '<span></span>'}
      </div>
    `;

    const marks = st.activeHighlight ? applyInChapterHighlights(helpScroll, st.activeHighlight) : [];
    bindContentEvents(marks);
    if (scrollTop && !marks.length) helpScroll.scrollTop = 0;
  };

  // Sidebar navigation clicks (never rebuilds the shell!)
  navRail?.querySelectorAll('[data-help-sec]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetId = btn.dataset.helpSec;
      const hadQuery = (st.query || '').trim();
      st.section = targetId;
      if (hadQuery) {
        st.lastSearchQuery = hadQuery;
        st.activeHighlight = hadQuery;
        st.query = '';
        if (searchInp) searchInp.value = '';
      } else {
        st.activeHighlight = '';
      }
      renderContent(true);
    });
  });

  // Instant debounced search (keeps input focus 100% steady — zero DOM teardown!)
  let searchTimer = null;
  searchInp?.addEventListener('input', (e) => {
    st.query = e.target.value;
    st.activeHighlight = '';
    clearBtn?.classList.toggle('hidden', !st.query.trim());
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => renderContent(true), 60);
  });
  searchInp?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      clearTimeout(searchTimer);
      renderContent(true);
      // If user presses Enter on results, jump into top hit immediately!
      const firstCard = helpScroll.querySelector('.help-sr-card');
      if (firstCard && st.query.trim()) firstCard.click();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      st.query = '';
      st.activeHighlight = '';
      searchInp.value = '';
      renderContent(false);
    }
  });
  clearBtn?.addEventListener('click', () => {
    st.query = '';
    st.activeHighlight = '';
    if (searchInp) { searchInp.value = ''; searchInp.focus(); }
    renderContent(false);
  });

  // Quick `/` or `Ctrl+K` inside Help focuses search
  container.addEventListener('keydown', (e) => {
    if ((e.key === '/' && !e.target.closest('input, textarea')) || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k')) {
      e.preventDefault();
      searchInp?.focus();
      searchInp?.select();
    }
  });

  // Enable highlight-to-copy AND offline Dictionary / Reference Card popups right inside Handbook pages!
  if (helpScroll) {
    // Offline Web Audio Synthesizer for "La Espero" (F. Menu de Ménil, 1909 march theme)
    let esperanzaAudioCtx = null;
    helpScroll.addEventListener('click', (e) => {
      const playBtn = e.target.closest?.('#btn-play-la-espero');
      if (!playBtn) return;
      if (esperanzaAudioCtx) {
        try { esperanzaAudioCtx.close(); } catch (_) {}
        esperanzaAudioCtx = null;
        playBtn.textContent = '▶ Play La Espero Melody';
        return;
      }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) { hooks?.toast?.('Web Audio not available in this WebView'); return; }
      const ctx = new AC();
      esperanzaAudioCtx = ctx;
      playBtn.textContent = '⏹ Stop Melody';
      // Opening 8-bar melody of "La Espero" (C major march tempo, Hz & beat durations)
      const notes = [
        [392.00, 0.5], [523.25, 0.5], [659.25, 0.5], [783.99, 0.5],
        [698.46, 0.5], [659.25, 0.5], [587.33, 0.5], [523.25, 0.5],
        [587.33, 1.0], [392.00, 1.0],
        [440.00, 0.5], [493.88, 0.5], [523.25, 0.5], [587.33, 0.5],
        [659.25, 0.5], [587.33, 0.5], [523.25, 0.5], [493.88, 0.5],
        [523.25, 1.5],
      ];
      let t = ctx.currentTime + 0.05;
      for (const [freq, dur] of notes) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.exponentialRampToValueAtTime(0.16, t + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, t + dur * 0.44);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + dur * 0.46);
        t += dur * 0.46;
      }
      const totalMs = Math.round((t - ctx.currentTime) * 1000) + 120;
      setTimeout(() => {
        if (esperanzaAudioCtx === ctx) {
          try { ctx.close(); } catch (_) {}
          esperanzaAudioCtx = null;
          const b = helpScroll.querySelector('#btn-play-la-espero');
          if (b) b.textContent = '▶ Play La Espero Melody';
        }
      }, totalMs);
    });

    let docSelTimer = null;
    helpScroll.addEventListener('mousedown', (e) => {
      if (!e.target.closest?.('.studio-popover')) closeReaderPopovers();
    });
    helpScroll.addEventListener('mouseup', (e) => {
      if (e.button !== 0 || e.target.closest?.('button, input, textarea, select, pre.help-code, .help-sr-card')) return;
      clearTimeout(docSelTimer);
      docSelTimer = setTimeout(() => {
        const sel = window.getSelection ? window.getSelection() : null;
        const raw = sel ? sel.toString().trim() : '';
        if (!raw || raw.length > 64) return;
        const node = sel.anchorNode;
        const el = node && (node.nodeType === 1 ? node : node.parentElement);
        if (!el || !helpScroll.contains(el)) return;
        if (inspectRegexToken(raw)) {
          showDictionaryPopup({ word: raw, lang: '', clientX: e.clientX, clientY: e.clientY, toast: hooks?.toast });
          return;
        }
        const cleaned = raw.replace(/^[\s"'“”‘’«»„‚()[\]{},;:!?\-—–…*•·]+|[\s"'“”‘’«»„‚()[\]{},;:!?\-—–…*•·]+$/g, '');
        if (!cleaned || cleaned.split(/\s+/).length > 5 || /[<>{}=/\\]/.test(cleaned)) return;
        const langEl = el.closest?.('[lang]');
        const langHint = langEl ? (langEl.getAttribute('lang') || '') : '';
        showDictionaryPopup({
          word: cleaned,
          lang: langHint,
          clientX: e.clientX,
          clientY: e.clientY,
          toast: hooks?.toast,
        });
      }, 120);
    });
  }

  renderContent(false);
}
