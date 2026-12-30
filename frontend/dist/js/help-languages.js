// Dedicated Languages & Writing Systems Atlas (100% table-free, list-first)
// Profiles: Speaker Counts, Kindle/KDP & POD Support, How Each Writing System Works,
// Esperanto Cyrillic Polyglot Reference, Japanese 101, Korean 101 & Further Reading Links.

function furtherReadingCard(links) {
  return `
    <div class="mini-card help-card">
      <h3 style="margin-top:0">📚 Further Reading &amp; Authoritative Reference</h3>
      <ul class="help-list">
        ${links.map(({ title, desc, url }) => `
          <li>
            <strong>${title}</strong> — ${desc}
            ${url ? ` <button type="button" class="small-btn" data-help-url="${url}" style="padding:1px 6px;font-size:10.5px;margin-left:4px">Open ↗</button>` : ''}
          </li>
        `).join('')}
      </ul>
    </div>
  `;
}

export function renderLanguageSection(id, { kvList, callout, codeBlock, docFigure }) {
  switch (id) {
    case 'lang-atlas':
      return `
        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">🌐 Global Language Profiles &amp; Writing Systems Atlas</h3>
            <span class="lib-val-pill clean">Speakers · Scripts · KDP / POD · Notable Works</span>
          </div>
          <p class="help-p">Every publishing language sits at the intersection of <strong>speaker demographics</strong>, <strong>script engineering</strong> (alphabet, abjad, abugida, featural block, or logographic-syllabary hybrid), and <strong>retailer gatekeeping</strong> (especially Amazon KDP’s closed e-book language whitelist vs. open EPUB storefronts like Google Play Books, Kobo, Apple Books, and direct DRM-free sales).</p>
          ${callout('best', 'How the World’s 5 Major Writing System Families Work', '• <strong>Alphabets</strong> (Latin, Cyrillic, Greek): separate letters for both consonants and vowels (e.g. English, Esperanto, Polish, Norwegian, Greek).<br/>• <strong>Featural Alphabets</strong> (Korean <em>Hangeul</em>): letter shapes physically encode tongue/lip articulation and pack into square syllable blocks.<br/>• <strong>Abjads</strong> (Arabic, Hebrew): primarily record consonants, with optional vowel diacritics (<em>niqqud</em> / <em>harakat</em>) used in Scripture, poetry &amp; learners’ editions; written Right-to-Left (RTL).<br/>• <strong>Syllabaries &amp; Logosyllabaries</strong> (Japanese Kana + Kanji, Chinese Hanzi): symbols encode whole morae/syllables (<code>か ka</code>) or semantic morphemes (<code>本 book</code>).<br/>• <strong>Abugidas</strong> (Devanagari, Thai, Geʽez): consonant bases carry an inherent vowel modified by attached vowel signs.')}
        </div>

        <div class="mini-card help-card">
          <h3>Language Publishing Profiles (Speakers · Script · KDP / POD · Storefronts · Notable Works)</h3>
          ${kvList([
            { title: 'English (en-GB / en-US)', badge: '~380M Native · ~1.5B Total · KDP ✓ · POD ✓', badgeClass: 'clean', body: '<strong>Script:</strong> Latin (LTR) · <strong>Distribution:</strong> Universal (KDP, IngramSpark, Gardners, Apple, Kobo, Play Books, Direct) · <strong>Craft:</strong> Track <code>en-GB</code> vs <code>en-US</code> strictly per file · <strong>Notable:</strong> Shakespeare, Austen, Dickens, Shelley, Conrad, Orwell.' },
            { title: 'Japanese (ja · 日本語)', badge: '~124M Native · KDP ✓ · POD ✓', badgeClass: 'clean', body: '<strong>Script:</strong> Kanji + Hiragana + Katakana (Vertical RTL or Horizontal LTR) · <strong>Distribution:</strong> Full KDP JP/Global (vertical writing &amp; <code>&lt;ruby&gt;</code> furigana!), Rakuten Kobo, BookWalker, Apple Books · <strong>Notable:</strong> <em>The Tale of Genji</em>, Sōseki, Akutagawa, Dazai, Murakami. <em>See full Japanese 101 chapter →</em>' },
            { title: 'Korean (ko · 한국어)', badge: '~81M Native · KDP E-Book ✕ (Watch Whitelist!)', badgeClass: 'warn', body: '<strong>Script:</strong> Hangeul featural syllable blocks + scholarly Hanja (LTR) · <strong>Distribution:</strong> Google Play Books, Apple Books, Kobo, Ridibooks, Kyobo, Millie’s Library, Yes24 · <strong>Notable:</strong> <em>Hunminjeongeum</em>, <em>Jikji</em> (1377), Yun Dong-ju, Han Kang (2024 Nobel). <em>See full Korean 101 chapter →</em>' },
            { title: 'Spanish (es-ES / es-419 · Español)', badge: '~485M Native · ~560M Total · KDP ✓ · POD ✓', badgeClass: 'clean', body: '<strong>Script:</strong> Latin with <code>ñ á é í ó ú ü ¿ ¡</code> (LTR) · <strong>Distribution:</strong> Full KDP, Casa del Libro, Apple, Kobo, Play Books · <strong>Craft:</strong> Distinguish Castilian (<code>es-ES</code>, <em>vosotros</em>) vs Latin American (<code>es-419</code>) · <strong>Notable:</strong> Cervantes (<em>Don Quixote</em>), Borges, García Márquez, Lorca.' },
            { title: 'Portuguese (pt-PT / pt-BR · Português)', badge: '~235M Native · ~265M Total · KDP ✓ · POD ✓', badgeClass: 'clean', body: '<strong>Script:</strong> Latin with <code>ã õ ç á â à é ê í ó ô ú</code> · <strong>Distribution:</strong> Full KDP (huge Brazil market!), Wook/Bertrand (PT), Kobo, Play Books · <strong>Notable:</strong> Camões (<em>Os Lusíadas</em>), Fernando Pessoa, Machado de Assis, Clarice Lispector.' },
            { title: 'French (fr) · German (de) · Italian (it)', badge: 'Major EU Core · KDP ✓ · POD ✓', badgeClass: 'clean', body: '<strong>French (~80M L1 / ~310M total):</strong> guillemets <code>« »</code> with narrow non-breaking spaces; Hugo, Dumas, Flaubert, Verne. <strong>German (~95M L1):</strong> <code>ä ö ü ß</code>, <code>„ “</code> quotes; Goethe, Kafka, Mann. <strong>Italian (~65M L1):</strong> Dante, Manzoni, Calvino, Dessì (<em>Il Disertore</em>).' },
            { title: 'Dutch (nl-NL / nl-BE · Nederlands) &amp; Afrikaans (af · Zuid-Afrika / Namibië)', badge: '~25M Dutch · ~7–17M Afrikaans · KDP ✓ · POD ✓', badgeClass: 'clean', body: '<strong>Script:</strong> Latin (LTR) with Dutch digraph <code>ij/IJ</code> &amp; tremas (<code>ë ï ö ü</code>) and Afrikaans circumflexes/tremas (<code>ê î ô û ë ï ’n</code>) · <strong>Distribution:</strong> Full KDP (eBook + Print for BOTH!), Bol.com, Kobo Plus (huge in NL/BE!), Standaard Boekhandel, Takealot, NB-Uitgewers · <strong>Notable:</strong> Multatuli (<em>Max Havelaar</em>), Anne Frank, Gerard Reve, C. J. Langenhoven, Ingrid Jonker, Dalene Matthee. <em>See full Dutch &amp; Afrikaans 101 chapter →</em>' },
            { title: 'Esperanto (eo · ★ Planned International)', badge: '~100k–2M Users · KDP ✕ · Google Play Books ✓', badgeClass: 'warn', body: '<strong>Script:</strong> Latin with <code>ĉ ĝ ĥ ĵ ŝ ŭ</code> (plus historic Cyrillic &amp; Shavian polyglot scripts — see below!) · <strong>Distribution:</strong> <strong>Google Play Books</strong> (Literata/Roboto have full ĉapelo support!), Kobo, UEA/EAB Libroservoj, Direct DRM-free · <strong>Notable:</strong> Zamenhof, Vallienne, Sinnotte (<em>Lilio</em>, 1918), Auld, Piron.' },
            { title: 'Norwegian (nb Bokmål / nn Nynorsk)', badge: '~5.6M Speakers · KDP ✓ (nb &amp; nn!) · 0% VAT', badgeClass: 'clean', body: '<strong>Script:</strong> Latin with <code>Æ æ Ø ø Å å</code> · <strong>Distribution:</strong> KDP (supports both <code>nb</code> &amp; <code>nn</code>!), Bokbasen, EBOK.NO, Arts Council <em>innkjøpsordningen</em> · <strong>Notable:</strong> Ibsen, Undset, Hamsun, Vesaas, Jon Fosse (2023 Nobel), Knausgård.' },
            { title: 'Maltese (mt · Malti)', badge: '~520k Native · KDP ✕ · Play Books / Kobo ✓', badgeClass: 'warn', body: '<strong>Script:</strong> Only Semitic language written natively in Latin (<code>Ċ Ġ Ħ Ż</code>) · <strong>Distribution:</strong> Google Play Books, Kobo, Apple Books, Malta National Book Council · <strong>Notable:</strong> Caxaro (<em>Il-Kantilena</em>), Caruana, Friggieri, Walid Nabhan.' },
            { title: 'Slavic: Polish (pl) · Czech (cs) · Slovak (sk) · Interslavic (isv)', badge: 'Catholic Latin vs Orthodox Cyrillic', badgeClass: 'clean', body: '<strong>Latin-script West Slavic:</strong> Polish (~40M, KDP ✓), Czech (~10.7M, KDP ✕ → Palmknihy/Kosmas/Play Books!), Slovak (~5.4M). <strong>Cyrillic East/South Slavic:</strong> Russian (~150M L1, KDP ✓), Ukrainian (~35M, KDP ✓). <strong>Interslavic (<code>isv</code>):</strong> dual-script Latin + Cyrillic pan-Slavic bridge!' },
            { title: 'Greek (el Modern · grc Koine) &amp; Latin (la) &amp; Coptic (cop)', badge: 'Classical &amp; Biblical Core', body: '<strong>Modern Monotonic Greek (<code>el</code>, ~13.5M):</strong> single acute <em>tonos</em>; <strong>Koine Polytonic (<code>grc</code>):</strong> breathings + 3 accents (NFC U+1F00–U+1FFF); <strong>Latin (<code>la</code>):</strong> KDP ✓; <strong>Coptic (<code>cop</code>):</strong> Bohairic/Sahidic liturgical script (Unicode U+2C80).' },
            { title: 'Celtic: Welsh (cy) · Irish (ga) · Scottish Gaelic (gd) · Cornish (kw) · Breton (br) · Manx (gv)', badge: 'KDP ✓ for cy/ga/gd/kw/br/gv (verify print!)', body: 'Living literary &amp; bilingual revival markets supported by Welsh Books Council, Foras na Gaeilge, Gaelic Books Council (Acair), and Culture Vannin — verify diacritics (<code>ŵ ŷ á é í ó ú à è ì ò ù ñ</code>) in Hyperglot!' },
            { title: 'Arabic (ar) &amp; Hebrew (he) &amp; Yiddish (yi)', badge: 'RTL Abjads · KDP Arabic ✓ / Hebrew ✓', body: 'Set <code>dir="rtl"</code> on <code>&lt;html&gt;</code> and <code>page-progression-direction="rtl"</code> in OPF spine! Pair Noto Naskh Arabic / Ezra SIL / Taamey Frank for vocalised Scripture and literary editions.' },
          ])}
        </div>

        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">★ Reference: Esperanto Cyrillic Polyglot &amp; Alternative Script Transliterations</h3>
            <span class="lib-val-pill clean">Polyglot Bridge · Latin ↔ Cyrillic</span>
          </div>
          <p class="help-p">Because Esperanto is 100% phonemic (one letter = one sound), Zamenhof’s 28-letter Latin alphabet maps almost 1-to-1 into <strong>Cyrillic</strong> — a tradition dating back to 1887 Warsaw/Russian Empire publishing (<em>Эсперанто</em>) and celebrated today by Slavic-Esperanto polyglot communities alongside <strong>Interslavic (<code>isv</code>)</strong>!</p>
          ${kvList([
            { title: 'Standard Esperanto Cyrillic Polyglot Mapping (Латиница ↔ Кириллица)', badge: '1-to-1 Phonemic', badgeClass: 'clean', body: '• <strong>Vowels:</strong> <code>a→а, e→е/э, i→и, o→о, u→у</code><br/>• <strong>Supersigned <em>ĉapeloj</em> &amp; <em>hoko</em>:</strong> <code>ĉ→ч, ĝ→дж (or џ), ĥ→х, ĵ→ж, ŝ→ш, ŭ→ў (or у)</code><br/>• <strong>Consonants:</strong> <code>b→б, c→ц, d→д, f→ф, g→г, h→һ/г, j→й, k→к, l→л, m→м, n→н, p→п, r→р, s→с, t→т, v→в, z→з</code><br/>• <strong>Example (Unua Libro):</strong> <em>“La Espero — En la mondon venis nova sento”</em> → <em>«Ла Эсперо — Эн ла мондон венис нова сенто»</em>!' },
            { title: 'Comparing Esperanto Cyrillic with Interslavic (Medžuslovjansky) &amp; x/h-Sistemo', badge: 'Polyglot Cross-Reference', body: 'Just as <strong>Interslavic (<code>isv</code>)</strong> publishes parallel editions in both Catholic Latin (<code>č ž š</code>) and Orthodox Cyrillic (<code>ч ж ш</code>), Esperanto Cyrillic lets Cyrillic-first readers read Esperanto fluently on day one without diacritic barriers — while Zamenhof’s Fundamento <code>h-sistemo</code> (<code>ch gh hh jh sh u</code>) and modern <code>x-sistemo</code> (<code>cx gx hx jx sx ux</code>) remain ASCII typing fallbacks.' },
            { title: 'Shavian Esperanto (Ŝava Alfabeto)', badge: 'Typographic Curio', body: 'John Wesley Starling adapted George Bernard Shaw’s phonetic <strong>Shavian alphabet</strong> (Unicode <code>U+10450–U+1047F</code>) cleanly to Esperanto — an inspiring niche specimen when testing exotic Unicode blocks in Studio’s Font Previewer!' },
          ])}
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">
            <button type="button" class="small-btn" data-help-jump="esperanto">★ Jump to Full Esperanto Chapter</button>
            <button type="button" class="small-btn" data-help-jump="niche-slavic">🜲 Jump to Slavic &amp; Interslavic Chapter</button>
            <button type="button" class="small-btn" data-help-jump="greek-scripts">🏛 Jump to Greek, Cyrillic &amp; Scripts</button>
          </div>
        </div>

        ${furtherReadingCard([
          { title: 'Amazon KDP Official Supported Languages List', desc: 'Always verify current e-book vs. paperback KDP language eligibility before launching non-English titles.', url: 'https://kdp.amazon.com/en_US/help/topic/G200673300' },
          { title: 'W3C Internationalization (i18n) &amp; BCP-47 Language Tags', desc: 'Authoritative specification for xml:lang, dir="rtl", ruby annotations, and script subtags in EPUB 3.', url: 'https://www.w3.org/International/' },
          { title: 'Rosetta Hyperglot &amp; SIL ScriptSource', desc: 'Comprehensive open databases of world writing systems, orthographies, and font glyph coverage.', url: 'https://scriptsource.org/' },
          { title: 'Omniglot — Encyclopedia of Writing Systems &amp; Languages', desc: 'Clear visual primers on alphabets, abjads, abugidas, Hangeul, Kana, and Esperanto Cyrillic/Shavian scripts.', url: 'https://www.omniglot.com/' },
          { title: 'Esperanto in Cyrillic (Vikipedio / Interlinguistics Reference)', desc: 'Historical and polyglot overview of Cyrillic orthographies for Esperanto.', url: 'https://eo.wikipedia.org/wiki/Cirila_alfabeto' },
        ])}
      `;

    case 'lang-chinese': {
      // Top 60 Most Common Hanzi [Simplified/Traditional display, Pinyin, English Gloss]
      const HANZI_60 = [
        ['的','de','possessive / of'],['一','yī','one'],['是','shì','to be'],['不','bù','not, no'],
        ['了','le','completed aspect'],['人','rén','person'],['我','wǒ','I, me'],['在','zài','at, in'],
        ['有','yǒu','to have'],['他','tā','he, him'],['这 / 這','zhè','this'],['为 / 為','wèi / wéi','for, to be'],
        ['之','zhī','of (literary)'],['大','dà','big, great'],['来 / 來','lái','to come'],['以','yǐ','by, with'],
        ['个 / 個','gè','general counter'],['中','zhōng','middle, China'],['上','shàng','up, on'],['们 / 們','men','plural marker'],
        ['到','dào','to arrive, to'],['说 / 說','shuō','to speak, say'],['国 / 國','guó','country, nation'],['和','hé','and, harmony'],
        ['地','dì / de','earth, ground'],['也','yě','also, too'],['子','zǐ','child, master'],['时 / 時','shí','time, hour'],
        ['道','dào','way, path, Dao'],['出','chū','to go out'],['而','ér','and, yet'],['要','yào','to want, must'],
        ['于 / 於','yú','at, in, than'],['就','jiù','then, just'],['下','xià','down, under'],['得','dé / de','to obtain'],
        ['可','kě','can, may'],['你','nǐ','you'],['年','nián','year'],['生','shēng','life, birth'],
        ['自','zì','self, from'],['会 / 會','huì','can, meeting'],['那','nà','that'],['后 / 後','hòu','after, behind'],
        ['能','néng','able, can'],['对 / 對','duì','toward, right'],['着 / 著','zhe / zhù','aspect / write'],['事','shì','matter, affair'],
        ['其','qí','his, its, that'],['里 / 裡','lǐ','inside, mile'],['所','suǒ','place, that which'],['去','qù','to go'],
        ['行','xíng / háng','walk, row'],['过 / 過','guò','to pass'],['家','jiā','home, family'],['十','shí','ten'],
        ['用','yòng','to use'],['发 / 發','fā','to send, emit'],['天','tiān','sky, day, heaven'],['书 / 書','shū','book, writing'],
      ];
      const MAHJONG_HANZI = [
        // Wan / Characters Suit (萬子)
        ['一','yī','1 Wan (Characters)'],['二','èr','2 Wan'],['三','sān','3 Wan'],['四','sì','4 Wan'],
        ['五','wǔ','5 Wan'],['六','liù','6 Wan'],['七','qī','7 Wan'],['八','bā','8 Wan'],
        ['九','jiǔ','9 Wan'],['萬 / 万','wàn','Ten Thousand (Wan Suit)'],
        // Four Winds (四風牌)
        ['東 / 东','dōng','East Wind (Dealer)'],['南','nán','South Wind'],['西','xī','West Wind'],['北','běi','North Wind'],
        // Three Dragons (三元牌)
        ['中','zhōng','Red Dragon (Centre)'],['發 / 发','fā','Green Dragon (Fortune)'],['白','bái','White Dragon (Soap/Blank)'],
        // Four Seasons & Four Gentlemen Flowers (花牌: 四季 & 四君子)
        ['春','chūn','Spring (Season 1)'],['夏','xià','Summer (Season 2)'],['秋','qiū','Autumn (Season 3)'],['冬','dōng','Winter (Season 4)'],
        ['梅','méi','Plum Blossom (Flower 1)'],['蘭 / 兰','lán','Orchid (Flower 2)'],['竹','zhú','Bamboo (Flower 3)'],['菊','jú','Chrysanthemum (Flower 4)'],
      ];
      const renderZhGrid = (list) => `
        <div class="jp-char-grid jp-kanji-grid">
          ${list.map(([g, py, gloss]) => `<div class="jp-char-chip jp-kanji-chip" style="min-width:104px"><span class="jp-glyph" lang="zh" style="font-size:19px">${g}</span><span class="jp-rom">${py}</span><span class="jp-gloss">${gloss}</span></div>`).join('')}
        </div>
      `;
      return `
        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">🇨🇳 Chinese 101 (<code>zh</code> · 中文 / 漢語) — Simplified vs. Traditional, Pinyin, Top 60 &amp; Mahjong Hanzi</h3>
            <span class="lib-val-pill clean">~1.3B+ Speakers · KDP Chinese ✓ · zh-Hans &amp; zh-Hant</span>
          </div>
          <p class="help-p"><strong>Chinese (<em>Zhōngwén</em> · 中文)</strong> is the world’s largest language by native speakers (~1.3 billion+), spanning spoken varieties as distinct as European languages — <strong>Mandarin</strong> (<em>Putonghua / Guoyu</em>), <strong>Cantonese</strong> (<em>Yue</em>), <strong>Wu / Shanghainese</strong>, <strong>Min Nan / Hokkien</strong>, and <strong>Hakka</strong> — all bound together across three millennia by a shared logographic script: <strong>Hanzi (汉字 / 漢字)</strong>.</p>
          ${kvList([
            { title: 'Simplified (<code>zh-Hans</code> · 简体字) vs. Traditional (<code>zh-Hant</code> · 繁體字)', badge: 'Always Tag Region Accurately!', badgeClass: 'clean', body: '• <strong>Simplified Chinese (<code>zh-Hans</code> / <code>zh-CN</code> / <code>zh-SG</code>):</strong> Codified in the 1950s–60s PRC reforms to reduce stroke counts and boost literacy (e.g. <code>书</code> book, <code>国</code> country, <code>龙</code> dragon) — standard across Mainland China, Singapore, and UN documents.<br/>• <strong>Traditional Chinese (<code>zh-Hant</code> / <code>zh-TW</code> / <code>zh-HK</code>):</strong> Preserves classical historical character architecture (<code>書</code>, <code>國</code>, <code>龍</code>) — standard across Taiwan, Hong Kong, Macau, classical scholarship, and overseas Chinatown presses. Traditional Taiwanese &amp; Hong Kong novels frequently still publish in classic <strong>vertical right-to-left (<code>vertical-rl</code>)</strong> layout!' },
            { title: 'Romanisation &amp; Phonetic Standards — Pinyin, Wade–Giles, Zhuyin &amp; Jyutping', badge: 'ISO 7098 Hanyu Pinyin Standard', badgeClass: 'clean', body: '• <strong>Hanyu Pinyin (汉语拼音 · ISO 7098):</strong> Universal international standard for Mandarin since 1982, marking the 4 lexical tones (plus neutral tone) with diacritics: <code>mā</code> (1st high level — 妈 mother), <code>má</code> (2nd rising — 麻 hemp), <code>mǎ</code> (3rd dipping — 马 horse), <code>mà</code> (4th falling — 骂 scold), <code>ma</code> (neutral question particle 吗).<br/>• <strong>Wade–Giles (1859/1892):</strong> Older colonial academic system still encountered in pre-1980s books and legacy names (<em>Peking</em>, <em>Taoism</em>, <em>Taipei</em>, <em>Chiang Kai-shek</em>, <em>Kung Fu</em>).<br/>• <strong>Bopomofo / Zhuyin Fuhao (注音符號 · ㄅㄆㄇㄈ):</strong> Non-Latin phonetic symbols used in Taiwan for keyboards and children’s <code>&lt;ruby&gt;</code> reading glosses!<br/>• <strong>Cantonese (Jyutping &amp; Yale):</strong> Hong Kong &amp; Guangdong Cantonese use 6–9 tones romanised via academic <em>Jyutping</em> (e.g. <code>gwong2 dung1 waa2</code>) or <em>Yale</em> alongside traditional Hong Kong spellings (<code>dim sum</code>, <code>mahjong</code>, <code>kowtow</code>).' },
            { title: 'Storefronts &amp; Notable Works (Public Domain &amp; Modern)', badge: 'KDP ✓ · Play Books · Readmoo · WeRead', body: '<strong>Storefronts:</strong> Amazon KDP supports Chinese e-books (Simplified &amp; Traditional); wide international &amp; Sinophone reach runs through <strong>Google Play Books, Apple Books, Kobo</strong> (huge in Taiwan!), <strong>Readmoo</strong>, <strong>Books.com.tw</strong>, and <strong>WeRead (微信读书)</strong>.<br/><strong>Public Domain Masterpieces:</strong> The <strong>Four Great Classical Novels</strong> (<em>Romance of the Three Kingdoms</em>, <em>Water Margin</em>, <em>Journey to the West</em>, <em>Dream of the Red Chamber</em>), Sun Tzu’s <em>The Art of War</em>, Laozi’s <em>Dao De Jing</em>, Confucius’s <em>Analects</em>, Tang poets <strong>Li Bai</strong> &amp; <strong>Du Fu</strong>, and modern father <strong>Lu Xun</strong> (d. 1936).<br/><strong>Modern Copyrighted Giants:</strong> <strong>Mo Yan</strong> (2012 Nobel), <strong>Liu Cixin</strong> (<em>The Three-Body Problem</em>), <strong>Jin Yong / Louis Cha</strong> (wuxia legend), <strong>Eileen Chang</strong>, <strong>Yu Hua</strong>, <strong>Sanmao</strong>.' },
          ])}
        </div>

        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">的 · 一 · 书/書 — Top 60 Most Common Hanzi (Simplified &amp; Traditional + Pinyin)</h3>
            <span class="lib-val-pill clean">Both Simplified &amp; Traditional Shown Side-by-Side</span>
          </div>
          <p class="help-p">Where Simplified and Traditional forms diverge, both are displayed cleanly as <code>Simplified / Traditional</code> (e.g. <code>书 / 書</code>); single glyphs are identical in both scripts:</p>
          ${renderZhGrid(HANZI_60)}
        </div>

        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">🀄 Mahjong Hanzi Reference (麻将 / 麻雀) — Characters, Winds, Dragons, Seasons &amp; Flowers</h3>
            <span class="lib-val-pill clean">Every Classic Tile Character Explained</span>
          </div>
          <p class="help-p">Mahjong tiles are one of the most iconic ways English-speaking readers first encounter Chinese characters — and a notorious source of copy-editing mistakes in fiction! Here is the complete set of <strong>25 Mahjong Hanzi</strong> (Characters/Wan 1–9 + 萬, Four Winds, Three Dragons, Four Seasons &amp; Four Gentlemen Flowers):</p>
          ${renderZhGrid(MAHJONG_HANZI)}
        </div>

        <div class="mini-card help-card">
          <h3>🌕 Classic Short Specimen — Li Bai’s <em>Quiet Night Thought</em> (靜夜思 · Tang Dynasty, Public Domain)</h3>
          <div class="poem-parallel">
            <div class="poem-col">
              <div class="poem-col-head">Chinese Original (李白 · Traditional / Simplified)</div>
              <p class="poem-stanza" lang="zh-Hant" style="font-size:15px">
                <span class="poem-line">床前明月光，</span>
                <span class="poem-line">疑是地上霜。</span>
                <span class="poem-line">舉頭望明月，</span>
                <span class="poem-line">低頭思故鄉。</span>
              </p>
              <p class="poem-stanza" lang="zh-Hans" style="opacity:0.85">
                <span class="poem-line">床前明月光，疑是地上霜。举头望明月，低头思故乡。</span>
              </p>
            </div>
            <div class="poem-col">
              <div class="poem-col-head">English Translation</div>
              <p class="poem-stanza">
                <span class="poem-line">Before my bed, the bright moonlight gleams—</span>
                <span class="poem-line">I wonder if it is frost upon the floor.</span>
                <span class="poem-line">I raise my head to gaze at the bright moon,</span>
                <span class="poem-line">And lower it, thinking of my distant home.</span>
              </p>
            </div>
          </div>
        </div>

        <div class="mini-card help-card">
          <h3>EPUB 3 Craft for Chinese: <code>zh-Hans</code> vs. <code>zh-Hant</code> &amp; Pinyin Ruby</h3>
          ${codeBlock('EPUB 3 Chinese Simplified/Traditional & Ruby Snippet', 'XHTML / CSS', `<!-- Specify zh-Hans (Simplified) or zh-Hant (Traditional) accurately! -->
<p xml:lang="zh-Hans">
  <ruby>汉<rt>hàn</rt></ruby><ruby>字<rt>zì</rt></ruby>与<ruby>麻<rt>má</rt></ruby><ruby>将<rt>jiàng</rt></ruby>
</p>

/* Clean Simplified & Traditional Serif Font Stacks */
:lang(zh-Hans) { font-family: "Noto Serif SC", "Songti SC", serif; line-height: 1.8; }
:lang(zh-Hant) { font-family: "Noto Serif TC", "Songti TC", serif; line-height: 1.8; }`)}
        </div>

        ${furtherReadingCard([
          { title: 'W3C CLREQ — Requirements for Chinese Text Layout', desc: 'Authoritative W3C specification covering Simplified/Traditional Chinese punctuation, ruby, horizontal &amp; vertical EPUB 3 typography.', url: 'https://www.w3.org/TR/clreq/' },
          { title: 'Chinese Text Project (ctext.org — Open Classical Chinese Library)', desc: 'Vast, searchable public-domain archive of pre-modern Chinese philosophy, history, and poetry with parallel translations.', url: 'https://ctext.org/' },
          { title: 'MDBG Chinese–English Dictionary', desc: 'Fast online lookup with Simplified/Traditional pairs, Pinyin tones, stroke animations, and HSK levels.', url: 'https://www.mdbg.net/chinese/dictionary' },
        ])}
      `;
    }

    case 'lang-japanese': {
      const HIRA_46 = [
        ['あ','a'],['い','i'],['う','u'],['え','e'],['お','o'],
        ['か','ka'],['き','ki'],['く','ku'],['け','ke'],['こ','ko'],
        ['さ','sa'],['し','shi'],['す','su'],['せ','se'],['そ','so'],
        ['た','ta'],['ち','chi'],['つ','tsu'],['て','te'],['と','to'],
        ['な','na'],['に','ni'],['ぬ','nu'],['ね','ne'],['の','no'],
        ['は','ha'],['ひ','hi'],['ふ','fu'],['へ','he'],['ほ','ho'],
        ['ま','ma'],['み','mi'],['む','mu'],['め','me'],['も','mo'],
        ['や','ya'],['ゆ','yu'],['よ','yo'],
        ['ら','ra'],['り','ri'],['る','ru'],['れ','re'],['ろ','ro'],
        ['わ','wa'],['を','wo'],['ん','n'],
      ];
      const KATA_46 = [
        ['ア','a'],['イ','i'],['ウ','u'],['エ','e'],['オ','o'],
        ['カ','ka'],['キ','ki'],['ク','ku'],['ケ','ke'],['コ','ko'],
        ['サ','sa'],['シ','shi'],['ス','su'],['セ','se'],['ソ','so'],
        ['タ','ta'],['チ','chi'],['ツ','tsu'],['テ','te'],['ト','to'],
        ['ナ','na'],['ニ','ni'],['ヌ','nu'],['ネ','ne'],['ノ','no'],
        ['ハ','ha'],['ヒ','hi'],['フ','fu'],['ヘ','he'],['ホ','ho'],
        ['マ','ma'],['ミ','mi'],['ム','mu'],['メ','me'],['モ','mo'],
        ['ヤ','ya'],['ユ','yu'],['ヨ','yo'],
        ['ラ','ra'],['リ','ri'],['ル','ru'],['レ','re'],['ロ','ro'],
        ['ワ','wa'],['ヲ','wo'],['ン','n'],
      ];
      const KANJI_48 = [
        ['日','nichi / hi','sun, day'],['一','ichi','one'],['国','koku / kuni','country'],['人','jin / hito','person'],
        ['年','nen / toshi','year'],['大','dai / ō','big'],['十','jū','ten'],['二','ni','two'],
        ['本','hon / moto','book, origin'],['中','chū / naka','middle, in'],['長','chō / naga','long, chief'],['出','shutsu / de','exit, go out'],
        ['三','san','three'],['時','ji / toki','time, hour'],['行','kō / i(ku)','go, line'],['見','ken / mi(ru)','see, look'],
        ['月','getsu / tsuki','moon, month'],['分','bun / fun','part, minute'],['後','go / ato','after, behind'],['前','zen / mae','before, front'],
        ['生','sei / i(kiru)','life, birth'],['五','go','five'],['間','kan / aida','interval, space'],['上','jō / ue','up, above'],
        ['東','tō / higashi','east'],['四','shi / yon','four'],['今','kon / ima','now'],['金','kin / kane','gold, money'],
        ['九','kyū / ku','nine'],['入','nyū / hai(ru)','enter'],['学','gaku / mana(bu)','study, learn'],['高','kō / taka(i)','tall, high'],
        ['円','en / maru','yen, circle'],['子','shi / ko','child'],['外','gai / soto','outside'],['八','hachi','eight'],
        ['六','roku','six'],['下','ka / shita','down, below'],['来','rai / ku(ru)','come'],['気','ki','spirit, air'],
        ['小','shō / chii(sai)','small'],['七','shichi / nana','seven'],['山','san / yama','mountain'],['話','wa / hanashi','talk, story'],
        ['女','jo / onna','woman'],['書','sho / ka(ku)','write, book'],['道','dō / michi','way, path'],['心','shin / kokoro','heart, mind'],
      ];
      const renderCharGrid = (list, isKanji = false) => `
        <div class="jp-char-grid ${isKanji ? 'jp-kanji-grid' : ''}">
          ${list.map((it) => isKanji
            ? `<div class="jp-char-chip jp-kanji-chip"><span class="jp-glyph">${it[0]}</span><span class="jp-rom">${it[1]}</span><span class="jp-gloss">${it[2]}</span></div>`
            : `<div class="jp-char-chip"><span class="jp-glyph">${it[0]}</span><span class="jp-rom">${it[1]}</span></div>`
          ).join('')}
        </div>
      `;
      return `
        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">🇯🇵 Japanese 101 (<code>ja</code> · 日本語) — Literature, Homophones, Kanji Lists, Kana &amp; EPUB</h3>
            <span class="lib-val-pill clean">~124M Native · KDP ✓ · Vertical &amp; Ruby EPUB 3</span>
          </div>
          <p class="help-p">Japanese literature is remarkably comprehensive and varied — stretching in an unbroken written tradition from modern global <strong>manga</strong>, light novels, and literary fiction all the way back to court masterpieces written <strong>before the 1066 Norman Conquest of England</strong> (such as Murasaki Shikibu’s <em>The Tale of Genji</em>, c. 1008, and Sei Shōnagon’s <em>The Pillow Book</em>, c. 1002!). Today Japan’s book culture — anchored by Tokyo’s legendary <strong>Jimbōchō</strong> antiquarian book town — remains one of the largest publishing markets on earth.</p>
          ${callout('best', 'Why Japanese Relies on Kanji — Homophones &amp; Untranslatable Word Puns', 'Because Japanese has a compact set of phonetic syllables (morae), <strong>vast numbers of completely unrelated words sound identical</strong>! Kanji instantly disambiguates meaning at a glance without forcing the reader to decode context:<br/>• <strong><code>hashi</code>:</strong> <code>橋</code> (bridge) · <code>箸</code> (chopsticks) · <code>端</code> (edge)<br/>• <strong><code>kami</code>:</strong> <code>神</code> (god/spirit) · <code>紙</code> (paper) · <code>髪</code> (hair)<br/>• <strong><code>kōshō</code>:</strong> 30+ distinct words — <code>交渉</code> (negotiation), <code>高尚</code> (noble), <code>考証</code> (historical research), <code>口承</code> (oral tradition)…<br/>This extraordinary homophone density also powers the famously hard-to-translate <strong>word puns</strong> permeating Japanese media — from classical poetry’s <em>kakekotoba</em> (“pivot words”) to everyday <em>dajare</em> dad-puns, manga, anime, and game naming (like Pokémon’s <em>Fushigidane</em> = “mysterious seed” / “isn’t it strange?”)!')}
          ${kvList([
            { title: 'Speaker Profile &amp; Market Scale', badge: '~124M Native Speakers', badgeClass: 'clean', body: '<strong>Native Speakers:</strong> ~123–125 million (Japan + diaspora in Brazil, US, UK). <strong>Format Culture:</strong> Iconic palm-sized <em>bunkobon</em> (文庫本, A6) paperbacks, <em>tankōbon</em> manga, and huge mobile e-book readership via Kindle JP, Rakuten Kobo, BookWalker, and Comic Seymour.' },
            { title: 'Kindle / KDP &amp; POD Support', badge: 'KDP E-Book ✓ · KDP Print ✓', badgeClass: 'clean', body: 'Amazon KDP fully supports Japanese (<code>ja</code>) for both Kindle e-books (including native vertical text <code>vertical-rl</code>, RTL page progression, and <code>&lt;ruby&gt;</code> furigana!) and KDP Paperback/Hardcover POD. Also distribute via <strong>Rakuten Kobo</strong>, <strong>Apple Books JP</strong>, and <strong>Google Play Books</strong>.' },
            { title: '1. Kanji (漢字) — No Single Unified Source, But Clear Official School &amp; Civic Lists', badge: '1,026 Kyōiku · 2,136 Jōyō · 863 Jinmeiyō', body: 'There is <strong>no single closed master canon of all Kanji</strong> (classical literature, historic names, and regional variants span tens of thousands of characters; Unicode CJK encodes 97,000+!). Instead, modern Japanese education and publishing rely on tiered official lists:<br/>• <strong>Kyōiku Kanji (教育漢字 · 1,026):</strong> taught grade-by-grade across elementary school (Grades 1–6).<br/>• <strong>Jōyō Kanji (常用漢字 · 2,136):</strong> Japan’s official “regular-use” baseline for newspapers, government, and secondary school.<br/>• <strong>Jinmeiyō Kanji (人名用漢字 · 863):</strong> additional characters approved for personal names.<br/>• <strong>Hyōgai Kanji (表外漢字):</strong> rarer/literary Kanji outside the lists, typically given <code>&lt;ruby&gt;</code> <em>furigana</em> glosses in books! Most Kanji carry both <strong>on’yomi</strong> (Sino-Japanese) and <strong>kun’yomi</strong> (native Japanese) readings.' },
            { title: '2. Hiragana (ひらがな) — 46 Basic Cursive Morae', badge: '46 Basic Characters', body: 'Flowing phonetic script evolved from cursive Kanji during the Heian period (used famously by court women like Murasaki Shikibu!). Writes grammatical particles (<code>は が を に</code>), verb inflections, native words (<code>ありがとう</code>, <code>こんにちは</code>, <code>はじめ</code>), and <strong>furigana</strong> reading guides over rare Kanji.' },
            { title: '3. Katakana (カタカナ) — 46 Basic Angular Morae', badge: '46 Basic Characters', body: 'Crisp, geometric phonetic script used for foreign loanwords (<code>ラーメン</code> ramen, <code>カツ</code> katsu, <code>ギョーザ</code> gyoza, <code>ローマ字</code> rōmaji), scientific names, sound-effect onomatopoeia in manga, and italic-style emphasis (e.g. <code>ヤクザ</code> yakuza, <code>ハジメ</code> hajime).' },
            { title: '4. Rōmaji (ローマ字) — Romanisation of Japanese (Modified Hepburn Standard)', badge: 'Use Macrons Consistently!', badgeClass: 'clean', body: '<strong>Rōmaji (ローマ字 / ろーまじ, “Roman letters”)</strong> is the fourth script used daily in Japan — for signage, brand names, keyboard IME input (<em>wāpuro rōmaji</em>), and English publishing! In English books (Chicago Manual of Style, Oxford, British Library), always use <strong>Modified Hepburn</strong>: mark long vowels with macrons (<code>ā ī ū ē ō</code> — <em>rōmaji</em>, <em>shōgun</em>, <em>shōgi</em>, <em>gyōza</em>, <em>arigatō</em>, <em>Tōkyō</em>, <em>Kyōto</em>), write clear syllables like <code>hajime</code> (始め / はじめ / ハジメ), write double-n in <code>konnichiwa</code> (こんにちは), and drop macrons only on fully Anglicised English headwords (Tokyo, Kyoto, Osaka, judo, sumo, ramen, romaji) per your house style.' },
          ])}
        </div>

        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">あ · ア · 日 — Complete 46 Hiragana, 46 Katakana &amp; Top 48 CJKV / Kanji</h3>
            <span class="lib-val-pill clean">46 Hiragana · 46 Katakana · Top 48 Kanji (CJKV Bridge)</span>
          </div>
          <p class="help-p">Modern Japanese <em>gojūon</em> (“fifty-sound”) kana charts contain exactly <strong>46 basic Hiragana</strong> and <strong>46 basic Katakana</strong> — paired here with a clean <strong>Top 48 High-Frequency Kanji</strong> set (rounded to 48 across our CJKV guides, bridging Chinese <em>Hanzi</em>, Japanese <em>Kanji</em>, Korean <em>Hanja</em>, and historic Vietnamese <em>Chữ Hán</em>!):</p>
          <h4 style="margin:10px 0 6px;font-size:12.5px;color:var(--accent)">All 46 Basic Hiragana (ひらがな)</h4>
          ${renderCharGrid(HIRA_46, false)}
          <h4 style="margin:12px 0 6px;font-size:12.5px;color:var(--accent)">All 46 Basic Katakana (カタカナ)</h4>
          ${renderCharGrid(KATA_46, false)}
          <h4 style="margin:12px 0 6px;font-size:12.5px;color:var(--accent)">Top 48 Essential Everyday Kanji / CJKV Core (頻度上位48漢字)</h4>
          ${renderCharGrid(KANJI_48, true)}
        </div>

        <div class="mini-card help-card">
          <h3>🎋 Classic Short Specimen — Matsuo Bashō’s <em>Furuike ya</em> (1686, Public Domain)</h3>
          <div class="poem-parallel">
            <div class="poem-col">
              <div class="poem-col-head">Japanese (Kanji/Kana &amp; Hepburn)</div>
              <p class="poem-stanza" lang="ja">
                <span class="poem-line">古池や</span>
                <span class="poem-line">蛙飛びこむ</span>
                <span class="poem-line">水の音</span>
              </p>
              <p class="poem-stanza">
                <span class="poem-line"><em>Furuike ya / kawazu tobikomu / mizu no oto</em></span>
              </p>
            </div>
            <div class="poem-col">
              <div class="poem-col-head">English Translation</div>
              <p class="poem-stanza">
                <span class="poem-line">An ancient pond—</span>
                <span class="poem-line">A frog leaps in,</span>
                <span class="poem-line">The sound of water.</span>
              </p>
            </div>
          </div>
        </div>

        <div class="mini-card help-card">
          <h3>EPUB 3 Craft for Japanese: Ruby Furigana &amp; Vertical Text (<code>vertical-rl</code>)</h3>
          ${codeBlock('EPUB 3 Japanese Furigana & Vertical Writing Snippet', 'XHTML / CSS', `<!-- Inline Ruby Furigana reading aid (supported in EPUB 3, Kindle, Kobo & Apple Books!) -->
<p xml:lang="ja">
  <ruby>積<rt>つ</rt></ruby>ん<ruby>読<rt>どく</rt></ruby> —
  <ruby>将軍<rt>しょうぐん</rt></ruby>と<ruby>鳥居<rt>とりい</rt></ruby>
</p>

/* Traditional vertical book layout (tategaki) — pair with page-progression-direction="rtl" in OPF! */
html.tategaki {
  writing-mode: vertical-rl;
  -epub-writing-mode: vertical-rl;
  font-family: "Noto Serif JP", "Shippori Mincho", serif;
}`)}
          ${kvList([
            { title: 'Notable Public Domain &amp; Modern Japanese Works', badge: 'Japan Copyright = Life + 70 (since Dec 2018)', body: '<strong>Public Domain Classics:</strong> Murasaki Shikibu (<em>The Tale of Genji</em>, c. 1008), Sei Shōnagon (<em>The Pillow Book</em>), Matsuo Bashō (<em>Oku no Hosomichi</em>), <strong>Natsume Sōseki</strong> (d. 1916 — <em>Kokoro</em>, <em>Botchan</em>, <em>I Am a Cat</em>), <strong>Ryūnosuke Akutagawa</strong> (d. 1927 — <em>Rashōmon</em>), <strong>Kenji Miyazawa</strong> (d. 1933), <strong>Osamu Dazai</strong> (d. 1948 — <em>No Longer Human</em>, PD!).<br/><strong>Modern &amp; Copyrighted Icons:</strong> Yasunari Kawabata (1968 Nobel), Yukio Mishima, Kenzaburō Ōe (1994 Nobel), Haruki Murakami, Banana Yoshimoto, Mieko Kawakami, Sayaka Murata.' },
            { title: 'Built-in Ebookbuild Studio Japanese Support', badge: 'All 47 Prefectures + Loanwords!', badgeClass: 'clean', body: 'Highlight any Japanese loanword (<code>yakuza</code>, <code>katana</code>, <code>wakizashi</code>, <code>bokken</code>, <code>sai</code>, <code>Koi-Koi</code>, <code>Hachi-Hachi</code>, <code>shogi</code>, <code>ramen</code>, <code>katsu</code>, <code>gyoza</code>, <code>torii</code>, <code>tsundoku</code>), historical era (<code>Heian</code> → <code>Reiwa</code>), or prefecture/city (<code>Tokyo</code>, <code>Kyoto</code>, <code>Okinawa</code>, <code>Jimbōchō</code>) for instant Kanji/Kana/Hepburn &amp; geo-coded Map Cards!' },
          ])}
        </div>

        ${furtherReadingCard([
          { title: 'Aozora Bunko (青空文庫 — Japan’s Project Gutenberg!)', desc: 'Over 17,000 free Public Domain Japanese classics (Sōseki, Akutagawa, Dazai, Miyazawa) complete with Ruby furigana markup.', url: 'https://www.aozora.gr.jp/' },
          { title: 'W3C JLREQ — Requirements for Japanese Text Layout', desc: 'The gold-standard W3C specification for vertical writing, kinsoku line-breaking, ruby furigana, and Japanese typography.', url: 'https://www.w3.org/TR/jlreq/' },
          { title: 'National Diet Library Digital Collections (NDL)', desc: 'High-resolution scans of historic Japanese books, Edo woodblock editions, and Meiji-era literature.', url: 'https://dl.ndl.go.jp/en/' },
          { title: 'Library of Congress ALA-LC Japanese Romanization (Modified Hepburn)', desc: 'Official bibliographic standard for romanising Japanese book titles, authors, and MARC/ONIX records.', url: 'https://www.loc.gov/catdir/cpso/romanization/japanese.pdf' },
        ])}
      `;
    }

    case 'lang-korean': {
      const KO_CONS_14 = [
        ['ㄱ','g / k'],['ㄴ','n'],['ㄷ','d / t'],['ㄹ','r / l'],['ㅁ','m'],
        ['ㅂ','b / p'],['ㅅ','s'],['ㅇ','∅ / ng'],['ㅈ','j'],['ㅊ','ch'],
        ['ㅋ','k'],['ㅌ','t'],['ㅍ','p'],['ㅎ','h'],
      ];
      const KO_TENSE_5 = [
        ['ㄲ','kk'],['ㄸ','tt'],['ㅃ','pp'],['ㅆ','ss'],['ㅉ','jj'],
      ];
      const KO_VOWELS_10 = [
        ['ㅏ','a'],['ㅑ','ya'],['ㅓ','eo'],['ㅕ','yeo'],['ㅗ','o'],
        ['ㅛ','yo'],['ㅜ','u'],['ㅠ','yu'],['ㅡ','eu'],['ㅣ','i'],
      ];
      const KO_DIPH_11 = [
        ['ㅐ','ae'],['ㅒ','yae'],['ㅔ','e'],['ㅖ','ye'],['ㅘ','wa'],
        ['ㅙ','wae'],['ㅚ','oe'],['ㅝ','wo'],['ㅞ','we'],['ㅟ','wi'],['ㅢ','ui'],
      ];
      const HANJA_48 = [
        ['韓','한 · han','Korea'],['國','국 · guk','country, nation'],['人','인 · in','person'],['日','일 · il','sun, day'],
        ['月','월 · wol','moon, month'],['火','화 · hwa','fire'],['水','수 · su','water'],['木','목 · mok','tree, wood'],
        ['金','금 · geum','gold, metal'],['土','토 · to','earth, soil'],['天','천 · cheon','heaven, sky'],['地','지 · ji','ground, land'],
        ['山','산 · san','mountain'],['川','천 · cheon','river, stream'],['大','대 · dae','big, great'],['中','중 · jung','middle, centre'],
        ['小','소 · so','small'],['上','상 · sang','up, above'],['下','하 · ha','down, below'],['一','일 · il','one'],
        ['二','이 · i','two'],['三','삼 · sam','three'],['四','사 · sa','four'],['五','오 · o','five'],
        ['十','십 · sip','ten'],['百','백 · baek','hundred'],['千','천 · cheon','thousand'],['萬','만 · man','ten thousand'],
        ['年','년 · nyeon','year'],['時','시 · si','time, hour'],['生','생 · saeng','life, birth'],['學','학 · hak','study, learn'],
        ['文','문 · mun','writing, culture'],['書','서 · seo','book, write'],['語','어 · eo','language, word'],['心','심 · sim','heart, mind'],
        ['家','가 · ga','house, family'],['王','왕 · wang','king'],['民','민 · min','people, citizen'],['世','세 · se','world, age'],
        ['道','도 · do','way, province'],['力','력 · ryeok','power, strength'],['正','정 · jeong','right, upright'],['新','신 · sin','new'],
        ['東','동 · dong','east'],['西','서 · seo','west'],['南','남 · nam','south'],['北','북 · buk','north'],
      ];
      const renderKoGrid = (list, isHanja = false) => `
        <div class="jp-char-grid ${isHanja ? 'jp-kanji-grid' : ''}">
          ${list.map((it) => isHanja
            ? `<div class="jp-char-chip jp-kanji-chip"><span class="jp-glyph">${it[0]}</span><span class="jp-rom">${it[1]}</span><span class="jp-gloss">${it[2]}</span></div>`
            : `<div class="jp-char-chip"><span class="jp-glyph">${it[0]}</span><span class="jp-rom">${it[1]}</span></div>`
          ).join('')}
        </div>
      `;
      return `
        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">🇰🇷 Korean 101 (<code>ko</code> · 한국어) — Hangeul, Hanja, Jikji, Literature &amp; EPUB</h3>
            <span class="lib-val-pill warn">~81M Native · KDP ✕ → Play Books / Ridibooks / Kyobo</span>
          </div>
          <p class="help-p">Korea holds a towering place in world book history: Goryeo artisans printed <strong><em>Jikji</em> (직지 · 1377)</strong> in Cheongju with movable metal type 78 years before Gutenberg, King Sejong engineered the world’s most logical featural alphabet (<strong>Hangeul · 한글</strong>, 1443–1446), and today South Korea anchors a global literary, manhwa/webtoon, and printing powerhouse centred on <strong>Paju Book City (파주출판도시)</strong>.</p>
          ${callout('best', 'Why Korean Still Cares About Hanja (한자 · 漢字) — Sino-Korean Homophones &amp; Archival Editions', 'Roughly <strong>60% of Korean vocabulary</strong> consists of Sino-Korean words (<em>Hanjaeo</em> · 한자어). Although everyday modern Korean is written almost exclusively in Hangeul, knowing Hanja unlocks deep vocabulary patterns and resolves striking homophones in newspapers, law, scholarship, and classical reprints:<br/>• <strong><code>수도</code> (<em>sudo</em>):</strong> <code>首都</code> (capital city) · <code>水道</code> (waterworks) · <code>修道</code> (spiritual discipline) · <code>囚徒</code> (prisoner)<br/>• <strong><code>사과</code> (<em>sagwa</em>):</strong> <code>沙果</code> (apple) · <code>謝過</code> (apology)<br/>• <strong><code>방화</code> (<em>banghwa</em>):</strong> <code>放火</code> (arson) · <code>防火</code> (fire prevention — exact opposites!)<br/>• <strong>Official List:</strong> South Korea’s Ministry of Education defines <strong>1,800 Basic Educational Hanja (교육용 기초 한자)</strong> — 900 for middle school and 900 for high school — plus ~8,200 approved Supreme Court personal-name Hanja (<em>Inmyeongyong Hanja</em>). Historic 20th-century books often used mixed Hangeul–Hanja script (<em>Gukhanmun-honyong</em> · 국한문혼용)!')}
          ${kvList([
            { title: 'Speaker Profile &amp; Storefront Reality', badge: '~81M Native Speakers · KDP Warning!', badgeClass: 'warn', body: '<strong>Speakers:</strong> ~81 million native speakers (~51.7M South Korea, ~26M North Korea, ~7M global diaspora). <strong>Critical KDP Caveat:</strong> Amazon KDP does <strong>not</strong> currently support Korean (<code>ko</code>) on its standard e-book/POD language whitelist! Publish Korean EPUB 3 files via <strong>Google Play Books</strong>, <strong>Apple Books</strong>, <strong>Kobo</strong>, and South Korean domestic leaders (<strong>Ridibooks</strong>, <strong>Kyobo eBook</strong>, <strong>Yes24</strong>, <strong>Aladin</strong>, <strong>Millie’s Library</strong>).' },
            { title: '1. Hangeul (한글) — The World’s Premier Featural Alphabet', badge: '24 Basic Jamo (40 Total) → 11,172 Blocks', badgeClass: 'clean', body: 'Created under King Sejong in <em>Hunminjeongeum</em> (훈민정음, 1446) so every citizen could learn to read in days (“a wise man can acquaint himself with them before the morning is over”). Consonant shapes physically depict speech organs (<code>ㄱ</code> back of tongue at velum; <code>ㄴ</code> tongue tip at alveolar ridge; <code>ㅁ</code> closed lips; <code>ㅅ</code> teeth; <code>ㅇ</code> open throat), while vowels combine Heaven (<code>·</code>), Earth (<code>ㅡ</code>), and Human (<code>ㅣ</code>). Letters pack into square 2–4-jamo syllable blocks with an initial consonant, medial vowel, and optional final <em>batchim</em> (받침): <code>ㅎ+ㅏ+ㄴ = 한</code>, <code>ㄱ+ㅡ+ㄹ = 글</code> → <strong>한글 (Hangeul)</strong>!' },
            { title: '2. Hanja (한자 · 漢字) &amp; Korean Readings (<em>Hun</em> + <em>Eum</em>)', badge: 'Traditional Forms · 1,800 School List', body: 'Unlike Japanese Kanji (which often have multiple <em>on’yomi</em> and <em>kun’yomi</em> readings) or PRC Simplified Chinese, Korean Hanja generally retain <strong>traditional character forms</strong> and usually have <strong>one single Sino-Korean pronunciation (<em>eum</em> · 음)</strong> paired with a native Korean meaning gloss (<em>hun</em> · 훈) — e.g. <code>山</code> is memorised as <em>뫼 산</em> (“mountain <em>san</em>”) and <code>書</code> as <em>글 서</em> (“book/writing <em>seo</em>”).' },
            { title: '3. Romanisation — Revised Romanization (2000) vs. McCune–Reischauer (1939)', badge: 'Use Revised Romanization in Modern Trade Books', badgeClass: 'clean', body: 'South Korea’s official <strong>Revised Romanization (2000)</strong> avoids breves/apostrophes (<code>Busan</code>, <code>Jeju</code>, <code>Geoje</code>, <code>Joseon</code>, <code>Hangeul</code>, <code>jaebeol</code>, <code>kimchi</code>), while North Korea, ALA-LC library catalogues, and older academic histories use <strong>McCune–Reischauer</strong> (<code>Pusan</code>, <code>Cheju</code>, <code>Kŏjedo</code>, <code>Chosŏn</code>, <code>Han’gŭl</code>). Keep established English forms for surnames &amp; global loanwords (<code>Kim</code>, <code>Park</code>, <code>Lee</code>, <code>Seoul</code>, <code>chaebol</code>, <code>taekwondo</code>, <code>gochujang</code>).' },
          ])}
        </div>

        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">ㄱ · ㅏ · 韓 — Complete Hangeul Jamo (40) &amp; Top 48 CJKV / Hanja</h3>
            <span class="lib-val-pill clean">14 Consonants · 5 Tense · 21 Vowels · Top 48 Hanja</span>
          </div>
          <p class="help-p">Every one of Unicode’s <strong>11,172 precomposed Hangeul syllable blocks</strong> (<code>U+AC00–U+D7A3</code>) is built from these 40 Jamo letters — paired below with the <strong>Top 48 Foundational Hanja / CJKV Core</strong> (shared across Chinese <em>Hanzi</em>, Japanese <em>Kanji</em>, Korean <em>Hanja</em>, and classical Vietnamese <em>Chữ Hán</em>!):</p>
          <h4 style="margin:10px 0 6px;font-size:12.5px;color:var(--accent)">14 Basic Consonants (기본 자음) &amp; 5 Double / Tense Consonants (쌍자음)</h4>
          ${renderKoGrid([...KO_CONS_14, ...KO_TENSE_5], false)}
          <h4 style="margin:12px 0 6px;font-size:12.5px;color:var(--accent)">10 Basic Vowels (기본 모음) &amp; 11 Compound Vowels / Diphthongs (복합 모음)</h4>
          ${renderKoGrid([...KO_VOWELS_10, ...KO_DIPH_11], false)}
          <h4 style="margin:12px 0 6px;font-size:12.5px;color:var(--accent)">Top 48 Essential Korean Hanja / CJKV Core (핵심 기초 한자 48자)</h4>
          ${renderKoGrid(HANJA_48, true)}
        </div>

        <div class="mini-card help-card">
          <h3>🌸 Classic Short Specimen — Kim Sowol’s <em>Azaleas / 진달래꽃</em> (1922, Public Domain)</h3>
          <div class="poem-parallel">
            <div class="poem-col">
              <div class="poem-col-head">Korean Original (김소월 · d. 1934)</div>
              <p class="poem-stanza" lang="ko">
                <span class="poem-line">나 보기가 역겨워</span>
                <span class="poem-line">가실 때에는</span>
                <span class="poem-line">말없이 고이 보내 드리우리다.</span>
              </p>
              <p class="poem-stanza" lang="ko">
                <span class="poem-line">영변에 약산</span>
                <span class="poem-line">진달래꽃</span>
                <span class="poem-line">아름 따다 가실 길에 뿌리우리다.</span>
              </p>
            </div>
            <div class="poem-col">
              <div class="poem-col-head">English Translation</div>
              <p class="poem-stanza">
                <span class="poem-line">When you grow weary of seeing me</span>
                <span class="poem-line">And turn to depart,</span>
                <span class="poem-line">Silently and gently I will let you go.</span>
              </p>
              <p class="poem-stanza">
                <span class="poem-line">From Mount Yaksan in Yeongbyeon,</span>
                <span class="poem-line">An armful of azalea blossoms</span>
                <span class="poem-line">I shall gather and scatter along your path.</span>
              </p>
            </div>
          </div>
        </div>

        <div class="mini-card help-card">
          <h3>EPUB 3 Craft for Korean: NFC Hangeul, <code>word-break: keep-all</code> &amp; Hanja Glosses</h3>
          ${codeBlock('EPUB 3 Korean Typography & Inline Hanja Snippet', 'XHTML / CSS', `<!-- Always store Korean in Unicode NFC precomposed blocks (U+AC00–U+D7A3), never decomposed Jamo! -->
<p xml:lang="ko">
  한국의 책 역사는 1377년 <ruby>直指<rt>직지</rt></ruby>(직지심체요절)와
  1446년 <ruby>訓民正音<rt>훈민정음</rt></ruby>(한글)으로 빛납니다.
</p>

/* Crucial Korean CSS rule: break lines at word spaces (어절), NOT awkwardly mid-word! */
:lang(ko) {
  word-break: keep-all;
  overflow-wrap: break-word;
  line-height: 1.75;
  font-family: "Noto Serif KR", "Nanum Myeongjo", serif;
}`)}
          ${kvList([
            { title: 'Notable Korean Works (Public Domain &amp; Modern)', badge: 'South Korea Copyright = Life + 70', body: '<strong>Classic &amp; PD:</strong> <em>Samguk Yusa</em> (삼국유사), <em>Hunminjeongeum</em> (1446), <em>The Story of Hong Gildong</em> (홍길동전, Heo Gyun), <em>Chunhyangjeon</em> (춘향전), classical <em>Sijo</em> (시조) poetry, <strong>Kim Sowol</strong> (d. 1934 — <em>Azaleas / 진달래꽃</em>), resistance poet <strong>Yun Dong-ju</strong> (d. 1945 — <em>Sky, Wind, Star and Poem / 하늘과 바람과 별과 시</em>), modernist <strong>Yi Sang</strong> (d. 1937).<br/><strong>Modern &amp; Copyrighted Icons:</strong> <strong>Han Kang</strong> (한강 · 2024 Nobel Laureate — <em>The Vegetarian</em>, <em>Human Acts</em>, <em>We Do Not Part</em>), Park Kyong-ni (<em>Toji / The Land</em>), Hwang Sok-yong, Shin Kyung-sook, Cho Nam-joo (<em>Kim Jiyoung, Born 1982</em>), Bora Chung.' },
            { title: 'Built-in Ebookbuild Studio Korean Support', badge: 'Loanwords, K-Pop &amp; Cities Seeded!', badgeClass: 'clean', body: 'Highlight Korean loanwords &amp; cultural terms (<code>kimchi</code>, <code>gochujang</code>, <code>chaebol</code>, <code>Hangeul</code>, <code>Hanja</code>, <code>Go-Stop</code>, <code>manhwa</code>, <code>aegyo</code>, <code>hallyu</code>, <code>maknae</code>, <code>daebak</code>, <code>nunchi</code>) or major Korean cities &amp; islands (<code>Seoul</code>, <code>Busan</code>, <code>Incheon</code>, <code>Daegu</code>, <code>Gyeongju</code>, <code>Jeju</code>, <code>Geoje</code>, <code>Paju</code>) for instant Hangeul/Hanja/Romanisation &amp; Map Cards, and inspect any Korean font’s <strong>Hangul Syllables</strong> &amp; <strong>CJK Unified Ideographs</strong> coverage in Studio’s Font Previewer → Unicode Blocks tab!' },
          ])}
        </div>

        ${furtherReadingCard([
          { title: 'W3C KLREQ — Requirements for Hangul Text Layout and Typography', desc: 'Official W3C specification for Korean line-breaking (keep-all), punctuation, spacing, and EPUB 3 typography.', url: 'https://www.w3.org/TR/klreq/' },
          { title: 'Literature Translation Institute of Korea (LTI Korea)', desc: 'Grant programmes, Korean literary canon profiles, and translator directories for international publishers.', url: 'https://www.ltikorea.or.kr/en/main.do' },
          { title: 'National Institute of Korean Language — Revised Romanization Guide', desc: 'Official Romanization rules for Korean personal names, cities, islands, and cultural terms.', url: 'https://www.korean.go.kr/front_eng/roman/roman_01.do' },
          { title: 'Naver Hanja Dictionary (네이버 한자사전)', desc: 'Comprehensive lookup for all 1,800 Educational Hanja, stroke order, readings (eum/hun), and Sino-Korean compounds.', url: 'https://hanja.dict.naver.com/' },
          { title: 'UNESCO Memory of the World — Jikji (1377) &amp; Hunminjeongeum (1446)', desc: 'Primary historical documentation of Korea’s movable metal type and Hangeul alphabet milestones.', url: 'https://www.unesco.org/en/memory-world' },
        ])}
      `;
    }

    case 'lang-romanisation':
      return `
        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">🔤 Romanisation Standards — And the Lack Thereof!</h3>
            <span class="lib-val-pill warn">Major Copy-Editing Minefield</span>
          </div>
          <p class="help-p">Converting non-Latin scripts (Chinese, Japanese, Korean, Cyrillic, Arabic, Hebrew, Greek, Sanskrit, Thai, Tibetan) into the Latin alphabet is called <strong>romanisation</strong> (splitting into <em>transliteration</em> = letter-for-letter lossless mapping vs. <em>transcription</em> = sound-based phonetic spelling). In real-world publishing, almost every script has <strong>competing academic, government, library, journalistic, and colonial-era systems</strong> — or no universally accepted lay standard at all!</p>
          ${callout('best', 'The Micropublisher’s 4 Golden Rules of Romanisation', '<strong>1. Pick ONE system per book</strong> and declare it briefly in a front-matter <em>Note on Transliteration</em>.<br/><strong>2. Never mix systems mid-manuscript</strong> (e.g. writing <em>Peking</em> and <em>Mao Tse-tung</em> in Chapter 1, then <em>Beijing</em> and <em>Mao Zedong</em> in Chapter 4 — unless quoting a verbatim historical source!).<br/><strong>3. Keep established Anglicised forms</strong> for famous cities, people, and loanwords (<code>Tokyo</code>, <code>Seoul</code>, <code>Cairo</code>, <code>Moscow</code>, <code>kimchi</code>, <code>chaebol</code>, <code>ramen</code>, <code>Quran</code>).<br/><strong>4. Test every scholarly diacritic</strong> (<code>ā ī ū ō ḥ ṣ ṭ ś ṛ ʾ ʿ</code>) in Studio’s <strong>Font Previewer / Hyperglot</strong> — Kindle default fonts frequently drop under-dots and half-rings into ugly tofu boxes (<code>□</code>) unless you bundle <strong>Charis SIL</strong> or <strong>Literata</strong>!')}
        </div>

        <div class="mini-card help-card">
          <h3>Script-by-Script Breakdown: Rival Standards &amp; Chaos Zones</h3>
          ${kvList([
            { title: 'Chinese (Mandarin &amp; Cantonese) — Pinyin Won, Wade–Giles Lingers', badge: 'ISO 7098 (Pinyin) vs. Wade–Giles', badgeClass: 'clean', body: '<strong>Hanyu Pinyin</strong> (official UN/ISO/PRC standard since 1982: <code>Beijing</code>, <code>Mao Zedong</code>, <code>Daoism</code>, <code>Qigong</code>) decisively replaced colonial <strong>Wade–Giles</strong> (<code>Peking</code>, <code>Mao Tse-tung</code>, <code>Taoism</code>, <code>Ch’i-kung</code>) and Postal Map spellings (<code>Canton</code>, <code>Nanking</code>). <strong>Caveat:</strong> Taiwan retains legacy names (<code>Taipei</code>, <code>Chiang Kai-shek</code>), and <strong>Cantonese</strong> has NO single lay standard (academic <em>Jyutping</em> vs. <em>Yale</em> vs. Hong Kong spellings: <code>dim sum</code>, <code>char siu</code>, <code>Kwun Tong</code>)!' },
            { title: 'Japanese (Rōmaji · ローマ字) — Modified Hepburn vs. Kunrei-shiki vs. Nihon-shiki vs. Wāpuro', badge: 'Use Modified Hepburn in English Books!', badgeClass: 'clean', body: 'Japanese romanisation (<strong>Rōmaji · ローマ字</strong>) has four main flavours:<br/>• <strong>Modified Hepburn (<em>Hebon-shiki</em>):</strong> mirrors English phonetics (<code>shōgun</code>, <code>Shinjuku</code>, <code>konnichiwa</code>, <code>tsunami</code>, <code>hajime</code>, <code>Fuji</code>) — universal standard for English publishing, train stations, passports &amp; ALA-LC libraries.<br/>• <strong>Kunrei-shiki (ISO 3602) &amp; Nihon-shiki:</strong> systematic kana-table spellings taught in Japanese primary schools (<code>syōgun</code>, <code>Sinzyuku</code>, <code>tunami</code>, <code>Huzi</code>, <code>hazime</code>) — avoid in English trade prose!<br/>• <strong>Wāpuro Rōmaji (IME Keyboard Input):</strong> how Japanese speakers type on QWERTY keyboards (typing <code>ou</code>/<code>oo</code> for <code>ō</code>, <code>nn</code> for <code>ん</code>, <code>du</code> for <code>づ</code>) — never leak raw IME spellings like <em>Toukyou</em> into finished books!' },
            { title: 'Korean — Revised Romanization (2000) vs. McCune–Reischauer (1939)', badge: 'Two Active Rival Standards!', badgeClass: 'warn', body: 'South Korea’s official <strong>Revised Romanization (2000)</strong> avoids breves/apostrophes (<code>Busan</code>, <code>Jeju</code>, <code>Geoje</code>, <code>Joseon</code>, <code>Hangeul</code>, <code>jaebeol</code>), whereas North Korea, US Library of Congress (ALA-LC), and older scholarship still use <strong>McCune–Reischauer</strong> (<code>Pusan</code>, <code>Cheju</code>, <code>Kŏjedo</code>, <code>Chosŏn</code>, <code>Han’gŭl</code>). Meanwhile, surnames &amp; legacy brands follow neither (<code>Kim</code> not <em>Gim</em>, <code>Park</code> not <em>Bak</em>, <code>Lee</code> not <em>I</em>, <code>Samsung</code>, <code>Hyundai</code>, <code>chaebol</code>)!' },
            { title: 'Cyrillic (Russian, Ukrainian &amp; South Slavic) — BGN/PCGN vs. ALA-LC vs. ISO 9', badge: 'Political &amp; Orthographic Shifts', badgeClass: 'warn', body: '<strong>BGN/PCGN</strong> reads naturally in trade English (<code>Yeltsin</code>, <code>Dostoevsky</code>, <code>Tchaikovsky</code>); <strong>ALA-LC</strong> serves libraries (<code>Dostoevskiĭ</code>); <strong>ISO 9</strong> uses lossless 1-to-1 Slavic diacritics (<code>Čehov</code>, <code>Puškin</code>). <strong>Modern Standard:</strong> For Ukraine, use official 2010 Ukrainian romanisation (<code>Kyiv</code>, <code>Odesa</code>, <code>Lviv</code>, <code>Kharkiv</code>) rather than Russian-derived legacy forms (<em>Kiev</em>, <em>Lvov</em>). Note frozen French-style classical spellings (<code>Rachmaninoff</code>, <code>Stravinsky</code>, <code>Czar</code>/<code>Tsar</code>).' },
            { title: 'Arabic &amp; Persian — The Classic “No Universal Trade Standard” Zone', badge: '30+ Spellings of Gaddafi!', badgeClass: 'warn', body: 'Academic works use <strong>IJMES / DIN 31635 / ALA-LC</strong> with macrons, underdots &amp; ayn/hamza half-rings (<code>Muḥammad</code>, <code>Qurʾān</code>, <code>Ḥadīth</code>, <code>al-Qāhirah</code>). Trade journalism &amp; everyday English have NO single standard — producing notorious variants like <code>Quran/Koran</code>, <code>Muhammad/Mohammed/Mohamad</code>, <code>hummus/houmous/hommus</code>, <code>Gaddafi/Qaddafi/Khadafy</code>, and regional dialect splits (Cairo <em>Gamal</em> vs. Levantine <em>Jamal</em>)!' },
            { title: 'Hebrew &amp; Yiddish — SBL Academic vs. Everyday Trade Chaos', badge: '16+ Spellings of Hanukkah!', body: 'Biblical scholarship uses <strong>SBL Academic</strong> (<code>YHWH</code>, <code>tannîn</code>, <code>Ḥanukkah</code>) and Yiddish scholarship uses strict <strong>YIVO</strong> (<code>shul</code>, <code>mensch</code>, <code>khutspe</code>), whereas popular English mixes Ashkenazi, Sephardi, and Germanised spellings (<code>Hanukkah / Chanukah / Hannukah</code>, <code>Shabbat / Shabbos</code>, <code>kosher / kasher</code>, <code>chutzpah</code>).' },
            { title: 'Greek (Classical vs. Modern) &amp; Indic / Thai / Tibetan', badge: 'Erasmian vs. Phonetic', body: '<strong>Greek:</strong> Classical works keep Latinised/Erasmian names (<code>Aeschylus</code>, <code>Thucydides</code>, <code>Plato</code>), while Modern Greek uses ELOT 743 phonetic romanisation (<code>Athina</code>, <code>Thessaloniki</code>, <code>beta→v</code>). <strong>Sanskrit:</strong> <strong>IAST</strong> (<code>Bhagavad Gītā</code>, <code>Kṛṣṇa</code>, <code>Śiva</code>) vs. plain trade English. <strong>Thai (RTGS) &amp; Tibetan (Wylie):</strong> Etymological spellings diverge wildly from speech (Thai <code>Suvarnabhumi</code> → <em>Suwannaphum</em>; Tibetan Wylie <code>bka’-brgyud</code> → <em>Kagyu</em>)!' },
          ])}
        </div>

        ${furtherReadingCard([
          { title: 'Library of Congress ALA-LC Romanization Tables (60+ Scripts!)', desc: 'Authoritative library standard covering Arabic, Chinese, Greek, Hebrew, Japanese, Korean, Cyrillic, Sanskrit, Thai, and Tibetan.', url: 'https://www.loc.gov/catdir/cpso/roman.html' },
          { title: 'UK PCGN / US BGN Romanization Systems', desc: 'Official British &amp; US geographic/cartographic romanisation tables used by publishers, atlases, and newsrooms.', url: 'https://www.gov.uk/government/groups/permanent-committee-on-geographical-names' },
          { title: 'IJMES Transliteration Chart (Arabic, Persian, Ottoman Turkish)', desc: 'Standard scholarly romanisation chart for Middle Eastern history and Islamic studies publishing.', url: 'https://www.cambridge.org/core/journals/international-journal-of-middle-east-studies/information/author-resources/ijmes-translation-and-transliteration-guide' },
          { title: 'ISO Transliteration Standards (ISO 9, ISO 233, ISO 3602, ISO 7098)', desc: 'Strict 1-to-1 international transliteration standards maintained by ISO TC 46.', url: 'https://en.wikipedia.org/wiki/List_of_ISO_romanizations' },
          { title: 'Chicago Manual of Style — Foreign Languages &amp; Transliteration', desc: 'Practical editorial guidance balancing scholarly diacritics with trade readability.', url: 'https://www.chicagomanualofstyle.org/' },
        ])}
      `;

    case 'lang-dutch-afrikaans':
      return `
        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">🇳🇱🇿🇦 Dutch &amp; Afrikaans 101 — Low Franconian Publishing Sisters</h3>
            <span class="lib-val-pill clean">~25M Dutch · ~7–17M Afrikaans · KDP ✓ · Kobo Plus ✓</span>
          </div>
          <p class="help-p"><strong>Dutch (<em>Nederlands</em>, <code>nl</code>)</strong> and <strong>Afrikaans (<code>af</code>)</strong> are closely related West Germanic (Low Franconian) daughter languages sharing deep vocabulary and partial mutual intelligibility — yet each possesses its own distinct orthography, literary canon, Bible tradition, and vibrant book market.</p>
          ${docFigure?.('assets/docs/Flags_NL_ZA.svg', 'Flags of the Netherlands, Belgium, and South Africa', 'Dutch (Netherlands, Flanders/Belgium, Suriname) and Afrikaans (South Africa, Namibia) — both enjoy full Amazon KDP eBook & Print support plus thriving regional digital bookstores.', 'Composite vector based on public-domain national flags (Wikimedia Commons) · Licence: Public Domain / CC0.', true) || ''}
          ${kvList([
            { title: 'Dutch (<code>nl-NL</code> · <code>nl-BE</code> · Suriname)', badge: '~25M Native · KDP ✓ · Huge Kobo Plus Market!', badgeClass: 'clean', body: '<strong>Orthography &amp; Standards:</strong> Governed jointly by the <strong>Nederlandse Taalunie</strong> (<em>Het Groene Boekje</em> — the official Green Booklet). Watch the famous <strong><code>ij / IJ</code> digraph</strong> (capitalised together at the start of a word: <em>IJsselmeer</em>, <em>IJsland</em> — avoid legacy Unicode <code>Ĳ</code>/<code>ĳ</code> compatibility ligatures in EPUB text unless intentional!) and diaeresis/trema marks (<code>ë ï ö ü</code>) separating vowel clusters (<em>zeeën</em>, <em>poëzie</em>).<br/><strong>Storefronts:</strong> The Netherlands &amp; Flanders boast one of Europe’s strongest non-Amazon e-book markets led by <strong>Bol.com + Kobo Plus</strong> (massive subscription &amp; e-ink share!), <strong>Standaard Boekhandel</strong>, <strong>CB (Centraal Boekhuis)</strong>, Google Play Books, Apple Books, and Amazon KDP.<br/><strong>Notable Canon:</strong> <em>Statenvertaling</em> Bible (1637 — shaped modern Dutch just as the KJV shaped English!), Joost van den Vondel, Multatuli (<em>Max Havelaar</em>, 1860), Louis Couperus, Anne Frank (<em>Het Achterhuis</em>), Gerard Reve, Willem Frederik Hermans, Harry Mulisch, Hendrik Conscience (Flanders), and Marieke Lucas Rijneveld.' },
            { title: 'Afrikaans (<code>af-ZA</code> · Namibia)', badge: '~7M Native · ~17M Total · KDP ✓', badgeClass: 'clean', body: '<strong>Origin &amp; Structure:</strong> Evolved from 17th-century Cape Dutch with rich Malay, Khoisan, Portuguese, French Huguenot, and English influences — famously streamlined grammar (no grammatical gender, minimal verb conjugation, and distinctive double negation: <em>“Ek weet nie”</em>).<br/><strong>Orthography &amp; Typography:</strong> Governed by the <em>Taalkommissie</em> (<strong>AWS — <em>Afrikaanse Woordelys en Spelreëls</em></strong>). Uses circumflexes (<code>ê î ô û</code>), tremas (<code>ë ï ö</code>), acute accents for emphasis (<code>á é ó</code>), and the signature indefinite article <strong><code>’n</code></strong> (always lowercase at sentence start — capitalise the <em>next</em> word instead: <em>’n Mooi boek</em>!).<br/><strong>Storefronts &amp; Publishers:</strong> Full Amazon KDP (eBook + Paperback + Hardcover!), Kobo, Apple Books, Google Play Books, plus South African giants <strong>NB-Uitgewers</strong> (Tafelberg, Human &amp; Rousseau, Queillerie), <strong>LAPA</strong>, <strong>Protea Boekhuis</strong>, and <strong>Takealot / Exclusive Books</strong>.<br/><strong>Notable Canon:</strong> <em>1933 Afrikaanse Bybel</em>, C. J. Langenhoven, N. P. van Wyk Louw, Eugène Marais, Ingrid Jonker, André P. Brink, Breyten Breytenbach, Dalene Matthee (<em>Kringe in ’n bos</em>), and Deon Meyer.' },
            { title: 'EPUB 3 &amp; Proofing Checklist for <code>nl</code> and <code>af</code>', badge: 'Studio Ready ✓', badgeClass: 'clean', body: '• Set <code>xml:lang="nl"</code> (or <code>nl-NL</code> / <code>nl-BE</code>) or <code>xml:lang="af"</code> accurately so e-reader hyphenation dictionaries break long compound nouns cleanly!<br/>• Verify Dutch <code>IJ</code> capitalisation, trema vowels (<code>ë ï</code>), and Afrikaans sentence-initial <code>’n</code> (with curly right single quote <code>U+2019</code>, never an opening single quote <code>‘n</code>!).<br/>• Bundled <strong>Literata, Garamontio, Libertinus Serif, and Charis SIL</strong> all have 100% native glyph coverage for Dutch &amp; Afrikaans.' },
          ])}
        </div>

        <div class="mini-card help-card">
          <h3>🕊️ Classic Short Specimen — <em>Hebban olla vogala</em> (c. 1100, Oldest Known Old Dutch Verse)</h3>
          <p class="help-p">Jotted down as a pen-trial by a Flemish monk in Rochester Cathedral around 1100 CE — treasured in the Low Countries just as <em>Il-Kantilena</em> is treasured in Malta:</p>
          <div class="poem-parallel">
            <div class="poem-col">
              <div class="poem-col-head">Old Dutch (c. 1100) &amp; Modern Dutch</div>
              <p class="poem-stanza" lang="nl">
                <span class="poem-line"><em>Hebban olla vogala nestas hagunnan</em></span>
                <span class="poem-line"><em>hinase hic enda thu,</em></span>
                <span class="poem-line"><em>wat unbidan we nu?</em></span>
              </p>
              <p class="poem-stanza" lang="nl" style="opacity:0.85">
                <span class="poem-line">Hebben alle vogels nesten begonnen, behalve ik en jij — waarop wachten wij nu?</span>
              </p>
            </div>
            <div class="poem-col">
              <div class="poem-col-head">English Translation</div>
              <p class="poem-stanza">
                <span class="poem-line">All the birds have begun their nests</span>
                <span class="poem-line">Except for me and you—</span>
                <span class="poem-line">What are we waiting for now?</span>
              </p>
            </div>
          </div>
        </div>

        ${furtherReadingCard([
          { title: 'Nederlandse Taalunie — Woordenlijst (Het Groene Boekje)', desc: 'Official Dutch spelling &amp; orthography reference for the Netherlands, Flanders, and Suriname.', url: 'https://woordenlijst.org/' },
          { title: 'DBNL (Digitale Bibliotheek voor de Nederlandse Letteren)', desc: 'Extraordinary free public-domain library of classic Dutch &amp; Flemish literature (huge PD restoration goldmine!).', url: 'https://www.dbnl.org/' },
          { title: 'VivA — Virtuele Instituut vir Afrikaans', desc: 'Authoritative Afrikaans linguistic portal, spelling guidance, and corpus tools.', url: 'https://viva-afrikaans.org/' },
          { title: 'Kobo Writing Life &amp; Bol.com (Netherlands / Belgium)', desc: 'Essential wide distribution gateway for Dutch-language e-books and Kobo Plus.', url: 'https://www.kobo.com/writinglife' },
        ])}
      `;

    case 'lang-maori':
      return `
        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">🇳🇿 Te Reo Māori 101 (<code>mi</code>) — Polynesian Orthography, <em>Te Paipera Tapu</em> &amp; NZ Publishing</h3>
            <span class="lib-val-pill clean">~185k–213k Speakers · Official Language of NZ (1987) · Latin + Tohutō (Macrons)</span>
          </div>
          <p class="help-p"><strong>Te Reo Māori</strong> (ISO 639-1: <code>mi</code>, ISO 639-2/B: <code>mao</code>, ISO 639-2/T: <code>mri</code>) is the indigenous Eastern Polynesian language of <strong>Aotearoa (New Zealand)</strong>, closely related to Cook Islands Māori, Tahitian, and Hawaiian. Even when editing English-language New Zealand fiction or non-fiction, Māori vocabulary is woven naturally into everyday prose — and getting macrons (<em>tohutō</em>), spelling, and <code>xml:lang="mi"</code> tags right is a hallmark of serious craft.</p>
          ${docFigure?.('assets/docs/Flag_of_New_Zealand.svg', 'Flag of New Zealand (Aotearoa)', 'Aotearoa / New Zealand — where Te Reo Māori became an official language under the Māori Language Act 1987 and Māori terms enrich everyday New Zealand literature.', 'Source: Wikimedia Commons (File:Flag_of_New_Zealand.svg) · Licence: Public Domain.', true, '105px') || ''}
          ${docFigure?.('assets/docs/Tino_Rangatiratanga_flag.svg', 'Tino Rangatiratanga — The National Māori Flag with Koru Spiral Swirl', '<strong><em>Tino Rangatiratanga</em> (The National Māori Flag)</strong>, designed in 1990 by Hiraina Marsden, Jan Smith, and Linda Munn: black represents <em>Te Korekore</em> (the realm of potential being), red represents <em>Te Whai Ao</em> (earth mother Papatūānuku and coming into being), and the sweeping white <strong><em>koru</em> (unfurling silver-fern spiral swirl)</strong> symbolises new life, growth, harmony, and renewal — one of the most distinctive graphic motifs in Māori art and book design!', 'Source: Wikimedia Commons (File:Tino_Rangatiratanga_Maori_sovereignty_movement_flag.svg) · Licence: Public Domain (geometric vector).', true, '115px') || ''}
          ${callout('note', '2015 Publishing Memory — Ralph Williams’s Harry Evans Trilogy (New Zealand)', 'Back in 2015 while training under <strong>The Mentor</strong>, one of the early e-book projects I worked on was <strong>Ralph Williams’s <em>Harry Evans</em> trilogy</strong> set in New Zealand (including <em>A Flash in the Pan</em>, Quoin Press, Christchurch), which featured authentic Māori words scattered through the Kiwi dialogue and landscape descriptions. Handling those terms respectfully — preserving exact spelling, macrons, and clean italics/language tags — sparked an early appreciation for minority and indigenous orthographies in digital books!')}
          ${kvList([
            { title: 'Writing System — 15 Phonemes &amp; Crucial Macrons (<em>Tohutō</em>)', badge: 'a e i o u · ā ē ī ō ū', badgeClass: 'clean', body: '<strong>Vowels (5 short + 5 long):</strong> <code>a, e, i, o, u</code> and macronised <code>ā, ē, ī, ō, ū</code> (pronounced with pure Continental/Latin vowel values, never English diphthongs!).<br/><strong>Consonants (10):</strong> <code>h, k, m, n, ng</code> (/ŋ/ as in <em>si<strong>ng</strong>er</em>, even word-initially as in <em>ngā</em>!), <code>p, r</code> (rolled/tapped), <code>t, w, wh</code> (/f/ in most dialects).<br/><strong>Why Macrons Are Non-Negotiable:</strong> Vowel length completely changes meaning: <code>keke</code> (cake) vs. <code>kēkē</code> (armpit), <code>kaka</code> (garment) vs. <code>kākā</code> (native parrot), <code>mata</code> (face) vs. <code>māta</code> (cold/raw). Never strip macrons to plain ASCII when setting EPUBs!' },
            { title: 'Compound Richness &amp; Polysynthetic Comparison', badge: 'Agglutinative / Compounding Depth', body: 'Like many indigenous and tribal languages famed for polysynthetic word-building (such as Inuktitut, Mohawk, Cree, or Navajo), Te Reo Māori packs rich narratives and abstract concepts into multi-part compounds using productive affixes (especially causative <code>whaka-</code>, nominaliser <code>-tanga</code>, and reduplication) — e.g. <code>whakawhanaungatanga</code> (building kinship/relationships), <code>kaitiakitanga</code> (environmental guardianship), and the world-famous 85-letter Hawke’s Bay hill name <code>Taumatawhakatangihangakoauauotamateaturipukakapikimaungahoronukupokaiwhenuakitanatahu</code>! (Linguistically, Māori is classified as an analytic/isolating Polynesian language whose layered compounding &amp; affixation create remarkably expressive long words.)' },
            { title: 'Romanisation History &amp; Early Missionary Printing (1815–1868)', badge: 'Oral → Ultra-High Literacy in 25 Years', badgeClass: 'clean', body: 'Before 1815, Te Reo Māori was purely oral (preserved in <em>whakapapa</em>, <em>waiata</em>, and <em>karakia</em>). Following the wider tradition of early European &amp; Portuguese Jesuit missionaries who pioneered phonetic Latin-alphabet romanisations across Asia and the Pacific (using Continental pure vowel values rather than English spelling chaos), CMS missionary <strong>Thomas Kendall</strong> published <em>A Korao no New Zealand</em> (1815) and worked with Cambridge orientalist <strong>Prof. Samuel Lee</strong> alongside Ngāpuhi chiefs <strong>Hongi Hika</strong> and <strong>Waikato</strong> in <strong>1820</strong> to codify the clean 15-letter Māori alphabet.<br/><strong>First Māori Bible (<em>Te Paipera Tapu</em>):</strong> Early Scripture portions were printed in Sydney (1827). Printer <strong>William Colenso</strong> landed a Stanhope press at Paihia in 1834, printing Ephesians &amp; Philippians in 1835 (the first book printed in New Zealand!) and <strong>William Williams’s</strong> complete New Testament (<em>Ko te Kawenata Hou</em>) in <strong>1837</strong>. <strong>Robert Maunsell</strong> completed the Old Testament, producing the unified full Bible — <strong><em>Te Paipera Tapu</em></strong> — in <strong>1868</strong> (revised 1889, 1925, 1952). By 1840, Māori literacy rates rivalled or exceeded working-class Britain!' },
            { title: 'Kindle / KDP, POD &amp; EPUB 3 Support for <code>xml:lang="mi"</code>', badge: 'Macron Font Embedding Required!', badgeClass: 'warn', body: '<strong>Amazon KDP:</strong> Full Māori-language books are not yet a primary KDP storefront language, so bilingual or NZ-English books containing Māori terms should declare primary metadata <code>en-NZ</code> (or <code>en</code>) while tagging Māori words/passages inline with <code>&lt;span xml:lang="mi"&gt;whānau&lt;/span&gt;</code>. <strong>Kobo, Apple Books, Google Play &amp; Direct EPUB</strong> handle <code>mi</code> cleanly.<br/><strong>Font Safety:</strong> Older e-ink readers sometimes lack precomposed <code>ā ē ī ō ū</code> glyphs in fallback fonts — always embed a full Latin-Extended-A SIL OFL font such as Studio’s bundled <strong>Literata, Charis SIL, Garamontio, or Libertinus Serif</strong>! Studio’s offline dictionary &amp; spellchecker are now pre-seeded with 75+ core Te Reo Māori words (both macron and ASCII forms).' },
          ])}
        </div>

        <div class="mini-card help-card">
          <h3>🌿 Traditional Māori <em>Whakataukī</em> (Classic Proverb &amp; Verse)</h3>
          <div class="poem-parallel">
            <div class="poem-col">
              <div class="poem-col-head">Te Reo Māori</div>
              <p class="poem-stanza" lang="mi">
                <span class="poem-line"><em>He aha te mea nui o te ao?</em></span>
                <span class="poem-line"><em>He tāngata, he tāngata, he tāngata!</em></span>
              </p>
            </div>
            <div class="poem-col">
              <div class="poem-col-head">English Translation</div>
              <p class="poem-stanza">
                <span class="poem-line">What is the most important thing in the world?</span>
                <span class="poem-line">It is people, it is people, it is people!</span>
              </p>
            </div>
          </div>
        </div>

        ${furtherReadingCard([
          { title: 'Te Aka Māori Dictionary (maoridictionary.co.nz)', desc: 'The authoritative online Te Reo Māori–English dictionary with audio pronunciation and macron verification.', url: 'https://maoridictionary.co.nz/' },
          { title: 'Te Paipera Tapu — Historical Māori Bible Editions (Bible Society NZ)', desc: 'History of William Williams’s 1837 New Testament, Robert Maunsell’s 1868 full Bible, and modern editions.', url: 'https://biblesociety.org.nz/' },
          { title: 'Te Taura Whiri i te Reo Māori (Māori Language Commission)', desc: 'Official orthography guidelines (including tohutō/macron conventions) established under the Māori Language Act 1987.', url: 'https://www.tetaurawhiri.govt.nz/' },
          { title: 'NZETC (New Zealand Electronic Text Collection)', desc: 'Rich Victoria University of Wellington digital archive of historic New Zealand &amp; Māori texts.', url: 'https://ndhadeliver.natlib.govt.nz/' },
        ])}
      `;

    case 'lang-arabic': {
      // [Isolated, Initial (Beginning), Medial (Middle), Final (End), Name & Romanisation, rightJoinOnly]
      const AR_28 = [
        ['ا','ا','ـا','ـا','alif · ā *'],['ب','بـ','ـبـ','ـب','bāʾ · b'],['ت','تـ','ـتـ','ـت','tāʾ · t'],['ث','ثـ','ـثـ','ـث','thāʾ · th'],
        ['ج','جـ','ـجـ','ـج','jīm · j'],['ح','حـ','ـحـ','ـح','ḥāʾ · ḥ'],['خ','خـ','ـخـ','ـخ','khāʾ · kh'],['د','د','ـد','ـد','dāl · d *'],
        ['ذ','ذ','ـذ','ـذ','dhāl · dh *'],['ر','ر','ـر','ـر','rāʾ · r *'],['ز','ز','ـز','ـز','zāy · z *'],['س','سـ','ـسـ','ـس','sīn · s'],
        ['ش','شـ','ـشـ','ـش','shīn · sh'],['ص','صـ','ـصـ','ـص','ṣād · ṣ'],['ض','ضـ','ـضـ','ـض','ḍād · ḍ'],['ط','طـ','ـطـ','ـط','ṭāʾ · ṭ'],
        ['ظ','ظـ','ـظـ','ـظ','ẓāʾ · ẓ'],['ع','عـ','ـعـ','ـع','ʿayn · ʿ'],['غ','غـ','ـغـ','ـغ','ghayn · gh'],['ف','فـ','ـفـ','ـف','fāʾ · f'],
        ['ق','قـ','ـقـ','ـق','qāf · q'],['ك','كـ','ـكـ','ـك','kāf · k'],['ل','لـ','ـلـ','ـل','lām · l'],['م','مـ','ـمـ','ـم','mīm · m'],
        ['ن','نـ','ـنـ','ـن','nūn · n'],['ه','هـ','ـهـ','ـه','hāʾ · h'],['و','و','ـو','ـو','wāw · w/ū *'],['ي','يـ','ـيـ','ـي','yāʾ · y/ī'],
      ];
      const FA_4 = [
        ['پ','پـ','ـپـ','ـپ','pe · p'],['چ','چـ','ـچـ','ـچ','che · ch'],['ژ','ژ','ـژ','ـژ','zhe · zh *'],['گ','گـ','ـگـ','ـگ','gāf · g'],
      ];
      const AR_SPECIAL = [
        ['ـ','U+0640','Kashida / Tatweel (stretch)'],
        ['۝','U+06DD','End of Ayah (Verse Marker)'],
        ['۞','U+06DE','Rub el Hizb (Surah/Section)'],
        ['۩','U+06E9','Place of Sajdah (Prostration)'],
        ['ﷺ','U+FDFA','Prophet Muhammad (SAW)'],
        ['﷽','U+FDFD','Basmala Ligature'],
        ['ﷲ','U+FDF2','Allah Ligature'],
        ['ﷻ','U+FDFB','Jalla Jalaluhu'],
        ['ؑ','U+0611','Alayhi as-Salam (AS)'],
        ['ؓ','U+0613','Radi Allahu Anhu (RA)'],
        ['ؒ','U+0612','Rahmatullah Alayhi'],
        ['؟','U+061F','Arabic Question Mark (RTL)'],
        ['،','U+060C','Arabic Comma (RTL)'],
        ['؛','U+061B','Arabic Semicolon (RTL)'],
        ['٠١٢٣٤٥٦٧٨٩','U+0660–69','Arabic-Indic Digits'],
        ['۰۱۲۳۴۵۶۷۸۹','U+06F0–F9','Persian / Urdu Digits'],
      ];
      const renderArGrid = (list, isSpecial = false) => `
        <div class="jp-char-grid ${isSpecial ? 'jp-kanji-grid' : 'ar-char-grid'}" dir="rtl">
          ${list.map((it) => isSpecial
            ? `<div class="jp-char-chip jp-kanji-chip" dir="ltr"><span class="jp-glyph" dir="rtl" style="font-size:20px">${it[0]}</span><span class="jp-rom">${it[1]}</span><span class="jp-gloss">${it[2]}</span></div>`
            : `<div class="jp-char-chip ar-forms-chip" dir="ltr" title="Isolated · Beginning · Middle · End"><div class="ar-pos-row" dir="rtl"><span>${it[0]}</span><span>${it[1]}</span><span>${it[2]}</span><span>${it[3]}</span></div><span class="jp-rom">${it[4]}</span></div>`
          ).join('')}
        </div>
      `;
      return `
        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">🕌 Arabic &amp; Persian 101 (<code>ar</code> · العربية &amp; <code>fa</code> · فارسی) — RTL Abjad, Kashida, Type Styles &amp; Canon</h3>
            <span class="lib-val-pill clean">~380M+ Arabic · ~110M+ Persian · RTL EPUB 3 · KDP Arabic ✓</span>
          </div>
          <p class="help-p">The <strong>Arabic script</strong> is the world’s second most widely used writing system after Latin — anchoring <strong>Arabic (<code>ar</code>)</strong> across 22 Arab League nations and serving (with four extra letters: <code>پ چ ژ گ</code>) as the classical literary script of <strong>Persian / Farsi / Dari (<code>fa</code>)</strong> as well as Urdu, Pashto, and Kurdish. It is a cursive, contextual <strong>Right-to-Left (RTL) abjad</strong> where letters reshape smoothly across four positional forms (<em>isolated, initial, medial, final</em>) — making Arabic &amp; Persian typography one of the richest visual arts in publishing.</p>
          ${callout('warn', 'Golden Rule of Arabic &amp; Persian Typography — Kashida Justification vs. CSS <code>letter-spacing</code>!', 'Because Arabic &amp; Persian letters join continuously along the baseline, applying positive CSS <code>letter-spacing</code> physically rips words into ugly disconnected fragments! Instead, classical and digital Arabic typography uses <strong><em>Kashida / Tatweel</em> (<code>ـ</code> · <code>U+0640</code>)</strong> — an elastic horizontal elongation of baseline strokes between joinable letters (e.g. <code>كـــتاب</code>) — to <strong>justify full lines cleanly without ugly rivers of whitespace</strong> and to balance display titles! In EPUB 3 / CSS, pair <code>text-align: justify; text-justify: kashida;</code> (or typographic OpenType justification in modern HarfBuzz/WebKit engines) with <code>letter-spacing: 0 !important;</code>.')}
          ${kvList([
            { title: 'Speaker Profile &amp; Storefront Support (Arabic vs. Persian)', badge: 'KDP Arabic eBook ✓ · Persian → Play Books / Fidibo', badgeClass: 'clean', body: '<strong>Arabic (<code>ar</code>):</strong> ~380M+ total speakers (~310M+ native across regional dialects united in print by Modern Standard Arabic / <em>Fuṣḥā</em>). <strong>Amazon KDP supports Arabic e-books</strong> (native RTL reflowable EPUB 3!), alongside <strong>Apple Books, Google Play Books, Kobo, Hindawi Foundation</strong> (free legal DRM-free Arabic classics!), and <strong>Abjjad</strong>.<br/><strong>Persian / Farsi (<code>fa</code>):</strong> ~110M+ speakers across Iran, Afghanistan (Dari), and Tajikistan (Cyrillic Tajik). KDP does not currently whitelist <code>fa</code> — distribute Persian EPUB 3 editions via <strong>Google Play Books, Apple Books, Kobo, Fidibo, Taaghche</strong>, and direct DRM-free sales.' },
            { title: 'Arabic vs. Persian Script Differences (Crucial for Typesetters!)', badge: '4 Extra Letters + Different Digits + ی / ک', body: '• <strong>4 Extra Persian Consonants:</strong> <code>پ</code> (p), <code>چ</code> (ch), <code>ژ</code> (zh), <code>گ</code> (g).<br/>• <strong>Dotless Final Yeh &amp; Keheh:</strong> Persian uses <code>ک</code> (<code>U+06A9</code>) and dotless <code>ی</code> (<code>U+06CC</code>) instead of Arabic <code>ك</code> (<code>U+0643</code>) and dotted <code>ي</code> (<code>U+064A</code>) — mixing them breaks search and sorting!<br/>• <strong>Digits:</strong> Eastern Arabic uses <code>٠ ١ ٢ ٣ ٤ ٥ ٦ ٧ ٨ ٩</code>; Persian uses <code>۰ ۱ ۲ ۳ ۴ ۵ ۶ ۷ ۸ ۹</code> (notice <code>۴ ۵ ۶</code> differ in shape!). Note that numbers inside RTL Arabic/Persian prose STILL read <strong>Left-to-Right</strong> (bidirectional / BiDi).' },
            { title: 'Vowels (<em>Harakat / Tashkīl</em>) — Unvocalised Trade Prose vs. Vocalised Editions', badge: 'Abjad Flexibility', body: 'Everyday novels, journalism, and non-fiction omit short vowel marks (<em>fatḥa</em> <code>َ</code>, <em>kasra</em> <code>ِ</code>, <em>ḍamma</em> <code>ُ</code>, <em>sukūn</em> <code>ْ</code>, <em>shadda</em> <code>ّ</code>) because fluent readers recognise tri-consonantal root patterns instantly (<code>ك-ت-ب</code> → <em>kitāb</em> book, <em>kātib</em> author, <em>maktaba</em> library!). Full vocalisation (<em>tashkīl</em>) is essential for the <strong>Qur’an</strong>, classical poetry, children’s books, and language-learning editions.' },
            { title: 'The 3-Consonant Triliteral Root Engine (<em>al-Jidr</em> · الجذر الثلاثي) — Shared with Maltese!', badge: '★ Semitic Lego Root System', badgeClass: 'clean', body: 'Almost every Arabic word grows from a <strong>3-consonant root identifier (triliteral root)</strong> slotted into predictable vowel &amp; prefix templates (<em>awzān</em>):<br/>• <strong><code>ك-ت-ب</code> (<em>k-t-b</em> · writing):</strong> <code>كَتَبَ</code> <em>kataba</em> (wrote), <code>كِتاب</code> <em>kitāb</em> (book), <code>كاتِب</code> <em>kātib</em> (author), <code>مَكْتَبَة</code> <em>maktaba</em> (library), <code>مَكْتُوب</code> <em>maktūb</em> (written / destiny).<br/>• <strong><code>س-ل-م</code> (<em>s-l-m</em> · peace/wholeness):</strong> <code>سَلام</code> <em>salām</em> (peace), <code>إِسْلام</code> <em>islām</em>, <code>مُسْلِم</code> <em>muslim</em>, <code>سَلِيم</code> <em>salīm</em> (safe/sound).<br/>• <strong><code>ع-ل-م</code> (<em>ʿ-l-m</em> · knowing):</strong> <code>عِلْم</code> <em>ʿilm</em> (knowledge/science), <code>عالِم</code> <em>ʿālim</em> (scholar), <code>مُعَلِّم</code> <em>muʿallim</em> (teacher), <code>تَعْلِيم</code> <em>taʿlīm</em> (education).<br/>• <strong><code>د-ر-س</code> (<em>d-r-s</em> · studying):</strong> <code>دَرْس</code> <em>dars</em> (lesson), <code>مَدْرَسَة</code> <em>madrasa</em> (school), <code>مُدَرِّس</code> <em>mudarris</em> (instructor).<br/><strong>Maltese Uses the Exact Same 3-Consonant Engine in Latin Letters!</strong> Because Maltese descended from Siculo-Arabic, it still builds core verbs &amp; nouns from triliteral roots: <code>k-t-b</code> → <em>kiteb</em> (wrote), <em>ktieb</em> (book), <em>kittieb</em> (writer), <em>miktub</em> (written); <code>ħ-b-b</code> → <em>ħabb</em> (loved), <em>ħabib</em> (friend), <em>imħabba</em> (love)! <button type="button" class="small-btn" data-help-jump="niche-maltese" style="margin-left:4px">See Complete Maltese Alphabet &amp; Il-Kantilena →</button>' },
          ])}
        </div>

        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">🗺️ Countries Using Arabic &amp; The Great Dialect Split — Maghreb (West) vs. Mashriq (East)</h3>
            <span class="lib-val-pill warn">22 Arab League Countries · Asymmetric Mutual Intelligibility</span>
          </div>
          <p class="help-p">Arabic is an official language across <strong>22 Arab League states</strong> (plus Chad, and co-official/liturgical heritage worldwide) — yet spoken Arabic behaves like the Romance language family (Spanish vs. French vs. Italian) united under one classical written roof (<strong><em>Fuṣḥā</em> / Modern Standard Arabic</strong>):</p>
          ${kvList([
            { title: 'Where Arabic Is Official (22 Arab League Countries + Regional Groups)', badge: 'Atlantic to Indian Ocean', badgeClass: 'clean', body: '• <strong>Maghreb (West / North Africa):</strong> Morocco, Algeria, Tunisia, Libya, Mauritania.<br/>• <strong>Nile Valley:</strong> Egypt (largest Arabic-speaking population &amp; cinema/book hub!), Sudan.<br/>• <strong>Mashriq (East / Levant &amp; Mesopotamia):</strong> Syria, Lebanon, Jordan, Palestine, Iraq.<br/>• <strong>Arabian Peninsula / Gulf (<em>Khalīji</em>):</strong> Saudi Arabia, United Arab Emirates, Qatar, Kuwait, Bahrain, Oman, Yemen.<br/>• <strong>Horn of Africa &amp; Indian Ocean:</strong> Somalia, Djibouti, Comoros (plus Chad as co-official).' },
            { title: 'Maghreb (<em>Darija</em>) vs. Mashriq (East) — Frequently Mutually Unintelligible!', badge: 'West vs. East Divide', badgeClass: 'warn', body: '<strong>Maghrebi Arabic (<em>Darija</em> · الدارجة — Morocco, Algeria, Tunisia):</strong> Shaped by deep Amazigh (Berber) grammar/vocabulary, heavy French &amp; Spanish loanwords, and ultra-rapid vowel dropping (e.g. <em>kitāb</em> → <em>ktab</em>; <em>bezzaf</em> “a lot”). Spoken fast, Moroccan or Algerian <em>Darija</em> is often <strong>mutually unintelligible to speakers from the Mashriq (Egypt, Levant, Gulf)</strong> — Middle Eastern TV channels routinely subtitle Moroccan interviews in MSA! Conversely, intelligibility is <em>asymmetric</em>: Maghrebis understand Eastern Arabic easily due to decades of Egyptian film and Levantine television.' },
            { title: 'Syrian / Levantine Arabic (<em>Shāmi</em>) — The Clean, Universally Clear Standard Dialect', badge: '★ Gold-Standard Spoken Dialect', badgeClass: 'clean', body: 'Among spoken dialects, <strong>Syrian Arabic (especially Damascus <em>Shāmi</em>)</strong> — alongside Egyptian (<em>Maṣri</em>) — is widely regarded as one of the <strong>cleanest, clearest, and most widely understood everyday dialects across the entire Arab world</strong>. Its phonology and core vocabulary stay remarkably close to Modern Standard Arabic, and acclaimed Syrian historical and drama series broadcast from Casablanca to Dubai have made Damascus Arabic effortlessly intelligible everywhere.' },
            { title: 'Publishing Impact — Diglossia (<em>Fuṣḥā</em> vs. <em>ʿĀmmiyya</em>)', badge: 'Write Books in Fuṣḥā for Pan-Arab Reach', body: 'Because spoken dialects diverge so sharply, virtually all formal books, history, journalism, and trade translations are written in <strong>Modern Standard Arabic (<em>Fuṣḥā</em>)</strong> so a single EPUB sells seamlessly across all 22 countries — reserving regional dialect (<em>ʿāmmiyya</em>) for realistic character dialogue, plays, or vernacular fiction.' },
          ])}
        </div>

        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">🎨 Arabic &amp; Persian Typeface Styles — From Naskh &amp; Kufic to Humanist &amp; Neo-Grotesque (<em>Swissra</em>!)</h3>
            <span class="lib-val-pill clean">Classical Calligraphy → Modernist Sans</span>
          </div>
          <p class="help-p">Just as Latin book design spans Oldstyle Serifs, Grotesques, Neo-Grotesques (Helvetica), and Humanist Sans, Arabic &amp; Persian typography boasts an extraordinary spectrum of distinct historical and modern styles:</p>
          ${kvList([
            { title: 'Naskh (نسخ) — The Book Serif Standard', badge: 'Best for Long-Form Reading &amp; EPUB Body', badgeClass: 'clean', body: 'Developed by Abbasid master calligraphers (Ibn Muqla, Ibn al-Bawwab), <strong>Naskh</strong> (“copying script”) is the timeless workhorse of Arabic books, newspapers, and Qur’anic typesetting — crisp horizontal baseline, generous counters, effortless long-form legibility. Top open fonts: <strong>Amiri</strong> (reviving the historic 1905 Cairo Bulaq Press metal type!), <strong>Noto Naskh Arabic</strong>, and SIL’s <strong>Scheherazade New</strong>.' },
            { title: 'Kufic (كوفي) — Monumental Geometric Display', badge: 'Titles · Covers · Architecture', body: 'The oldest calligraphic book hand (named after Kufa, Iraq): bold, angular, architectural, and geometric — originally used in early Abbasid Qur’an parchments and today prized for striking book covers, chapter headings, geometric logos, and contemporary display faces (e.g. <strong>Reem Kufi</strong>, <strong>Noto Kufi Arabic</strong>).' },
            { title: 'Nastaʿlīq (نستعلیق) — The Signature Script of Persian &amp; Urdu Poetry', badge: 'Persian &amp; Urdu Literary Crown', badgeClass: 'clean', body: 'Hanging, cascading diagonal strokes with dramatic thick–thin reed-pen contrast (“the bride of Islamic scripts”), perfected in 14th–15th century Persia. Essential for classical Persian &amp; Urdu verse editions (Hafez, Rumi, Saadi, Iqbal) — e.g. <strong>Noto Nastaliq Urdu</strong> and <strong>IranNastaliq</strong> (requires generous CSS <code>line-height: 2.2–2.6</code>!).' },
            { title: 'Thuluth (ثلث) &amp; Ruqʿah (رقعة)', badge: 'Ceremonial vs. Everyday Hand', body: '<strong>Thuluth</strong> (“one-third”) is the majestic monumental display script of grand title pages and architectural calligraphy, whereas <strong>Ruqʿah</strong> is the brisk, compact everyday handwriting &amp; commercial headline style across the Arab world.' },
            { title: 'Humanist Arabic Sans', badge: 'Warm Modern Editorial &amp; UI', body: 'Blends subtle calligraphic stroke modulation from Naskh with clean, open sans-serif geometry for effortless screen and non-fiction readability — e.g. <strong>IBM Plex Sans Arabic</strong>, <strong>Noto Sans Arabic</strong>, <strong>Vazirmatn</strong> (outstanding open-source Persian/Arabic face!), and <strong>Cairo</strong>.' },
            { title: 'Neo-Grotesque Arabic (e.g. <em>Swissra</em>, <em>Helvetica Neue Arabic</em>, <em>GESSTwo</em>)', badge: '★ Proof Neo-Grotesque Exists in Arabic!', badgeClass: 'clean', body: '<strong>Yes — true Neo-Grotesque Arabic typography exists and thrives!</strong> Pioneered by typefaces like <strong>Swissra</strong> (inspired by Swiss International Typographic Style / Helvetica) and <strong>Helvetica Neue Arabic</strong>, Arabic Neo-Grotesques strip away reed-pen contrast into clean monolinear strokes, flattened baseline terminals, and tight rational grids — hugely popular in Gulf corporate reports, modern non-fiction, bilingual English–Arabic magazines, and minimalist book covers.' },
          ])}
        </div>

        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">ا · ب · ۝ · ﷺ — The 28 Arabic Letters, 4 Persian Letters &amp; Special Typographic Glyphs</h3>
            <span class="lib-val-pill clean">Including Kashida, Ayah/Surah &amp; Prophet Muhammad (ﷺ) Ligatures</span>
          </div>
          <h4 style="margin:10px 0 6px;font-size:12.5px;color:var(--accent)">All 28 Arabic Letters — Isolated · Beginning · Middle · End Forms (الحروف العربية)</h4>
          <p class="mini-card-sub" style="margin-bottom:6px">Read each chip right-to-left: <strong>Isolated · Beginning (Initial) · Middle (Medial) · End (Final)</strong>. Letters marked <code>*</code> (<strong>ا د ذ ر ز و</strong> + Persian <strong>ژ</strong>) are the 6 “non-connecting” letters that join only to the right and never connect to the letter following them!</p>
          ${renderArGrid(AR_28, false)}
          <h4 style="margin:12px 0 6px;font-size:12.5px;color:var(--accent)">4 Additional Persian Letters — All 4 Positional Forms (حروف ویژه فارسی)</h4>
          ${renderArGrid(FA_4, false)}
          <h4 style="margin:12px 0 6px;font-size:12.5px;color:var(--accent)">Special Arabic, Quranic &amp; Honorific Unicode Glyphs (Check Font Support in Font Previewer → Unicode Blocks!)</h4>
          ${renderArGrid(AR_SPECIAL, true)}
        </div>

        <div class="mini-card help-card">
          <h3>Religious &amp; Secular Literary Canon (Public Domain Classics &amp; Modern Copyrighted Works)</h3>
          ${kvList([
            { title: 'Religious Books (Qur’an, <em>Kutub al-Sittah</em> &amp; Classical Scholarship)', badge: 'See Islam Niche Chapter →', badgeClass: 'clean', body: 'The sacred foundation is the <strong>Qur’an (القرآن)</strong> and the <strong><em>Kutub al-Sittah</em></strong> (the Six Canonical Sunni Hadith Collections — <em>Sahih al-Bukhari, Sahih Muslim, Sunan Abi Dawud, Jamiʿ at-Tirmidhi, Sunan an-Nasaʾi, Sunan Ibn Majah</em>), alongside landmark classical works like Al-Ghazali’s <em>Ihyaʾ ʿUlum al-Din</em>, Ibn Kathir’s <em>Tafsir</em>, and <em>Nahj al-Balagha</em>. <button type="button" class="small-btn" data-help-jump="niche-islam" style="margin-left:4px">Open Full Islam Publishing Chapter →</button>' },
            { title: 'Secular Arabic Classics (Public Domain Restoration Goldmine!)', badge: 'Public Domain ✓', badgeClass: 'clean', body: '• <strong>Ibn al-Muqaffaʿ — <em>Kalīla wa-Dimna</em> (كليلة ودمنة · 8th c.):</strong> The immortal Arabic animal-parable &amp; statecraft masterpiece (adapted via Middle Persian from the Sanskrit <em>Panchatantra</em> — famously featured in our Bibis-Go literary corpus!), brimming with fables of jackals, lions, owls, and wise counsel.<br/>• <strong><em>One Thousand and One Nights</em> (<em>Alf Layla wa-Layla</em> · ألف ليلة وليلة):</strong> World literature’s quintessential frame-tale collection (Scheherazade, Sindbad, Ali Baba, Aladdin).<br/>• <strong>Ibn Tufayl — <em>Hayy ibn Yaqdhan</em> (حي بن يقظان · 12th c.):</strong> Groundbreaking Andalusian philosophical desert-island novel that influenced Enlightenment Europe and Defoe’s <em>Robinson Crusoe</em>.<br/>• <strong>Ibn Khaldun — <em>Al-Muqaddimah</em> (1377):</strong> Visionary philosophy of history, economics, and sociology.<br/>• <strong>Ibn Battuta</strong> (<em>The Rihla / Travels</em>), <strong>Ibn Hazm</strong> (<em>The Ring of the Dove</em>), <strong>Al-Hariri</strong> (<em>Maqamat</em>), and classical poets <strong>Al-Mutanabbi</strong> &amp; <strong>Al-Maʿarri</strong>.' },
            { title: 'Secular Persian Classics (Public Domain)', badge: 'Public Domain ✓', badgeClass: 'clean', body: '• <strong>Ferdowsi — <em>Shahnameh</em> (شاهنامه · c. 1010):</strong> Iran’s 50,000-couplet national epic (“The Book of Kings”).<br/>• <strong>Jalāl al-Dīn Rūmī — <em>Masnavi-ye Maʿnavi</em> &amp; <em>Divan-e Shams</em></strong> (13th c.).<br/>• <strong>Hafez of Shiraz — <em>Divan-e Hafez</em></strong> (14th c. lyric <em>ghazals</em>).<br/>• <strong>Saadi — <em>Golestan</em> (Rose Garden) &amp; <em>Bustan</em> (Orchard)</strong> (13th c. parables &amp; ethics).<br/>• <strong>Omar Khayyám</strong> (<em>Rubaiyat</em>), <strong>Farid ud-Din Attar</strong> (<em>The Conference of the Birds</em>), and <strong>Nizami Ganjavi</strong> (<em>Layla and Majnun</em>).' },
            { title: 'Notable Modern Copyrighted Arabic &amp; Persian Works', badge: 'Copyrighted (Usually Life + 50/70)', body: '<strong>Arabic:</strong> <strong>Naguib Mahfouz</strong> (1988 Nobel Laureate — <em>The Cairo Trilogy</em>, <em>Children of Gebelawi</em>), <strong>Taha Hussein</strong> (<em>The Days</em>), <strong>Tayeb Salih</strong> (<em>Season of Migration to the North</em>), <strong>Ghassan Kanafani</strong> (<em>Men in the Sun</em>), <strong>Mahmoud Darwish</strong>, <strong>Alaa Al Aswany</strong> (<em>The Yacoubian Building</em>), and <strong>Jokha Alharthi</strong> (<em>Celestial Bodies</em>, 2019 International Booker Prize).<br/><strong>Persian:</strong> <strong>Sadegh Hedayat</strong> (<em>The Blind Owl</em>, 1937 — check local jurisdiction copyright!), <strong>Forough Farrokhzad</strong>, <strong>Simin Daneshvar</strong> (<em>Savushun</em>), and <strong>Mahmoud Dowlatabadi</strong>.' },
          ])}
        </div>

        <div class="mini-card help-card">
          <h3>🌹 Classic Short Specimen — Omar Khayyám’s <em>Rubaiyat</em> (Persian Quatrain, Public Domain)</h3>
          <div class="poem-parallel">
            <div class="poem-col" dir="rtl">
              <div class="poem-col-head" dir="ltr">Persian Original (عمر خیام)</div>
              <p class="poem-stanza" lang="fa" style="font-size:15px;line-height:1.9">
                <span class="poem-line">این قافلهٔ عمر عجب می‌گذرد</span>
                <span class="poem-line">دریاب دمی که با طرب می‌گذرد</span>
                <span class="poem-line">ساقی غم فردای حریفان چه خوری</span>
                <span class="poem-line">پیش آر پیاله را که شب می‌گذرد</span>
              </p>
            </div>
            <div class="poem-col">
              <div class="poem-col-head">English Translation</div>
              <p class="poem-stanza">
                <span class="poem-line">How wondrously this caravan of life speeds by—</span>
                <span class="poem-line">Seize every passing moment steeped in joy;</span>
                <span class="poem-line">Cupbearer, why grieve for tomorrow’s cares?</span>
                <span class="poem-line">Bring forth the goblet, for the night slips away.</span>
              </p>
            </div>
          </div>
        </div>

        <div class="mini-card help-card">
          <h3>EPUB 3 RTL &amp; BiDi Craft for Arabic and Persian</h3>
          ${codeBlock('EPUB 3 Arabic/Persian RTL XHTML, OPF & CSS Template', 'XHTML / CSS / OPF', `<!-- 1. In content.opf: declare Right-to-Left page turning! -->
<spine page-progression-direction="rtl">

<!-- 2. In chapter.xhtml: set dir="rtl" and xml:lang="ar" (or "fa") -->
<html xmlns="http://www.w3.org/1999/xhtml" xml:lang="ar" lang="ar" dir="rtl">
  <body>
    <h1>كليلة ودمنة</h1>
    <p>بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ — صدرت الطبعة عام <bdi>2026</bdi>
       (ISBN <bdi>978-1-917951-00-0</bdi>)؛ قال النبي ﷺ حديثاً شريفاً.</p>
  </body>
</html>

/* 3. CSS: NEVER set letter-spacing > 0 on Arabic/Persian! Use Kashida justification! */
:lang(ar), :lang(fa) {
  direction: rtl;
  letter-spacing: 0 !important;
  text-align: justify;
  text-justify: kashida;
  line-height: 1.85;
  font-family: "Amiri", "Noto Naskh Arabic", "Vazirmatn", serif;
}`)}
        </div>

        ${furtherReadingCard([
          { title: 'W3C ALREQ — Text Layout Requirements for the Arabic Script', desc: 'Authoritative W3C specification covering RTL BiDi, Kashida justification, diacritics, Quranic symbols, and Arabic/Persian EPUB 3 layout.', url: 'https://www.w3.org/TR/alreq/' },
          { title: 'Amiri Font Project (SIL OFL — Classic Cairo Bulaq Naskh)', desc: 'Gold-standard open-source Naskh typeface engineered by Khaled Hosny for Arabic book &amp; Qur’anic publishing.', url: 'https://www.amirifont.org/' },
          { title: 'Hindawi Foundation (مؤسسة هنداوي — Free Legal Arabic E-Books)', desc: 'Thousands of beautifully typeset, DRM-free Arabic classics &amp; translations in EPUB and PDF.', url: 'https://www.hindawi.org/' },
          { title: 'Ganjoor (گنجور — Open Classical Persian Poetry Archive)', desc: 'Complete searchable public-domain library of Ferdowsi, Rumi, Hafez, Saadi, Khayyám, and Nizami.', url: 'https://ganjoor.net/' },
          { title: 'SIL Scheherazade New &amp; Vazirmatn (Open-Source Arabic/Persian Fonts)', desc: 'Comprehensive Unicode Arabic, Persian, and Islamic presentation-form font families free to embed in EPUBs.', url: 'https://software.sil.org/scheherazade/' },
        ])}
      `;
    }

    case 'lang-hebrew': {
      const HE_22 = [
        ['א','alef · ∅'],['ב','bet · b/v'],['ג','gimel · g'],['ד','dalet · d'],['ה','he · h'],['ו','vav · v/o/u'],
        ['ז','zayin · z'],['ח','chet · kh'],['ט','tet · t'],['י','yod · y/i'],['כ','kaf · k/kh'],['ל','lamed · l'],
        ['מ','mem · m'],['נ','nun · n'],['ס','samekh · s'],['ע','ayin · ∅'],['פ','pe · p/f'],['צ','tsadi · ts'],
        ['ק','qof · k'],['ר','resh · r'],['ש','shin · sh/s'],['ת','tav · t'],
      ];
      const HE_SOFIT_5 = [
        ['ך','kaf sofit'],['ם','mem sofit'],['ן','nun sofit'],['ף','pe sofit'],['ץ','tsadi sofit'],
      ];
      const HE_YI_SPECIAL = [
        ['װ','U+05F0','Yiddish Double Vav (v)'],
        ['ױ','U+05F1','Yiddish Vav-Yod (oy)'],
        ['ײ','U+05F2','Yiddish Double Yod (ey)'],
        ['ײַ','YIVO','Yiddish Pasekh Tsvey Yudn (ay)'],
        ['אַ','YIVO','Yiddish Pasekh Alef (a)'],
        ['אָ','YIVO','Yiddish Komets Alef (o)'],
        ['פּ / פֿ','YIVO','Yiddish Pe (p) vs. Fey (f)'],
        ['׳','U+05F3','Geresh (abbrev. / ch, j, zh)'],
        ['״','U+05F4','Gershayim (acronyms: תנ״ך)'],
        ['־','U+05BE','Maqaf (Hebrew hyphen)'],
        ['׃','U+05C3','Sof Pasuq (Bible verse end)'],
        ['◌ָ ◌ַ ◌ֶ ◌ֵ','Niqqud','Vowel Points (Kamatz, Patach…)'],
      ];
      const renderHeGrid = (list, isSpecial = false) => `
        <div class="jp-char-grid ${isSpecial ? 'jp-kanji-grid' : ''}" dir="rtl">
          ${list.map((it) => isSpecial
            ? `<div class="jp-char-chip jp-kanji-chip" dir="ltr"><span class="jp-glyph" dir="rtl" style="font-size:19px">${it[0]}</span><span class="jp-rom">${it[1]}</span><span class="jp-gloss">${it[2]}</span></div>`
            : `<div class="jp-char-chip" dir="ltr"><span class="jp-glyph" dir="rtl">${it[0]}</span><span class="jp-rom">${it[1]}</span></div>`
          ).join('')}
        </div>
      `;
      return `
        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">✡️ Hebrew &amp; Yiddish 101 (<code>he</code> · עברית &amp; <code>yi</code> · ייִדיש) — Abjad vs. Alphabet &amp; EPUB 2 vs. 3 RTL</h3>
            <span class="lib-val-pill clean">~9M+ Hebrew · ~600k–1.5M Yiddish · KDP Hebrew ✓ · EPUB 3 Native RTL</span>
          </div>
          <p class="help-p"><strong>Hebrew (<code>he</code> · עברית)</strong> and <strong>Yiddish (<code>yi</code> · ייִדיש)</strong> share the same historic square 22-letter Right-to-Left (RTL) Hebrew script — yet work under completely different linguistic engines: Hebrew is a Northwest Semitic <strong>abjad</strong> (consonant-root system), while Yiddish is a High Germanic language (enriched with Hebrew/Aramaic and Slavic vocabulary) that turns the Hebrew letters into a <strong>full phonemic alphabet with explicit vowels</strong>!</p>
          ${kvList([
            { title: 'Speaker Profile &amp; Storefront Support (Hebrew vs. Yiddish)', badge: 'KDP Hebrew eBook ✓ · Yiddish → Play Books / Direct', badgeClass: 'clean', body: '<strong>Hebrew (<code>he</code>):</strong> ~9M+ speakers (Israel &amp; global diaspora; the world’s greatest triumph of full modern language revival!). <strong>Amazon KDP supports Hebrew e-books</strong> (native RTL EPUB 3!), alongside <strong>Apple Books, Google Play Books, Kobo, e-vrit (עברית), Steimatzky, and Tzomet Sfarim</strong>.<br/><strong>Yiddish (<code>yi</code>):</strong> ~600k–1.5M speakers (thriving Haredi communities in NY/Antwerp/Jerusalem plus secular literary &amp; academic readers worldwide). KDP does not whitelist <code>yi</code> — publish Yiddish EPUB 3 files via <strong>Google Play Books, Apple Books, Kobo</strong>, and open preservation archives like the <strong>Yiddish Book Center</strong>!' },
            { title: 'Hebrew Abjad &amp; <em>Niqqud</em> vs. YIVO Yiddish Full Alphabet', badge: 'Same Letters · Two Systems', body: '• <strong>Hebrew:</strong> Everyday adult books omit vowel dots (<em>niqqud</em> · ניקוד), using <em>matres lectionis</em> (<code>ו י ה א</code>) as partial vowel hints (<em>ktiv male</em>), while Scripture (<em>Tanakh</em>), prayerbooks (<em>siddurim</em>), poetry, and children’s books include full <em>niqqud</em> and Biblical cantillation marks (<em>teʿamim</em>). Note the 5 word-final <strong><em>sofit</em></strong> letterforms: <code>כ→ך, מ→ם, נ→ן, פ→ף, צ→ץ</code>.<br/>• <strong>Yiddish (YIVO 1937 Standard):</strong> Writes every vowel explicitly: <code>אַ</code> (a), <code>אָ</code> (o), <code>ע</code> (e), <code>י</code> (i), <code>ו</code> (u), <code>ײ</code> (ey), <code>ײַ</code> (ay), <code>ױ</code> (oy) — except Hebrew-origin loanwords (<em>loshn-koydesh</em>), which keep traditional Hebrew spelling (e.g. <code>שלום</code> <em>sholem</em>, <code>שבת</code> <em>shabes</em>)!' },
            { title: 'Hebrew &amp; Yiddish Typeface Styles (Serif, Sans &amp; Rashi)', badge: 'Frank Ruhl · SBL Hebrew · Rashi', body: '• <strong>Frank Ruhl (<em>Frank Ruhl Libre</em>):</strong> Designed in 1908 — the undisputed “Times/Garamond” workhorse of modern Hebrew &amp; Yiddish books.<br/>• <strong>SBL Hebrew &amp; Taamey Frank:</strong> Gold-standard SIL OFL scholarly typefaces with rock-solid OpenType positioning for <em>niqqud</em> vowel dots and Biblical cantillation marks.<br/>• <strong>David Libre &amp; Hadassah Friedlaender:</strong> Classic book serifs for literary fiction and essays.<br/>• <strong>Rashi Script:</strong> Semi-cursive typeface traditionally reserved for rabbinic commentaries printed alongside square-script Biblical/Talmudic text.<br/>• <strong>Modern Sans:</strong> <em>Heebo</em>, <em>Assistant</em>, <em>Noto Sans Hebrew</em>, and <em>Rubik</em> for crisp non-fiction &amp; UI.' },
          ])}
        </div>

        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">⚡ Critical Deep Dive: How EPUB 2.0.1 vs. EPUB 3.3 Handles Right-to-Left (RTL) Books</h3>
            <span class="lib-val-pill warn">Always Use EPUB 3.3 for RTL (Arabic, Persian, Hebrew, Yiddish, Urdu)!</span>
          </div>
          <p class="help-p">If you publish ANY Right-to-Left book (Hebrew, Yiddish, Arabic, Persian, Urdu, or vertical Japanese), understanding the chasm between <strong>EPUB 2.0.1</strong> and <strong>EPUB 3.3</strong> saves days of broken layout headaches:</p>
          ${kvList([
            { title: '1. Page Turning &amp; Book Binding (<code>&lt;spine page-progression-direction="rtl"&gt;</code>)', badge: 'EPUB 2.0.1 ✕ · EPUB 3.3 ✓', badgeClass: 'warn', body: '<strong>EPUB 2.0.1:</strong> Had <strong>NO standard way</strong> to declare right-to-left page progression! Legacy Adobe Digital Editions (ADE / RMSDK) forced RTL books to open on the left and flip backwards like an English book unless publishers injected non-standard Amazon-only <code>&lt;meta name="primary-writing-mode" content="horizontal-rl"/&gt;</code> hacks.<br/><strong>EPUB 3.3:</strong> Standardised <code>&lt;spine page-progression-direction="rtl"&gt;</code> right in <code>content.opf</code> — every modern e-reader (Kindle, Apple Books, Google Play Books, Kobo, Thorium) automatically binds the spine on the right and flips pages cleanly right-to-left!' },
            { title: '2. Document Direction &amp; Bidirectional Isolation (<code>dir="rtl"</code> &amp; <code>&lt;bdi&gt;</code>)', badge: 'EPUB 2.0.1 Buggy · EPUB 3.3 Native HTML5', badgeClass: 'clean', body: '<strong>EPUB 2.0.1 (XHTML 1.1):</strong> Lacked HTML5’s <code>&lt;bdi&gt;</code> (bidirectional isolation) element and <code>dir="auto"</code>. Mixing an English brand name, phone number, or ISBN inside a Hebrew/Arabic sentence frequently scrambled surrounding punctuation and parentheses — forcing editors to insert invisible Unicode <code>&amp;#x200F;</code> (RLM) and <code>&amp;#x200E;</code> (LRM) control marks by hand.<br/><strong>EPUB 3.3 (HTML5 XHTML):</strong> Native <code>&lt;html dir="rtl" xml:lang="he"&gt;</code> plus <code>&lt;bdi&gt;978-1-917951-00-0&lt;/bdi&gt;</code> isolates embedded LTR text cleanly so parentheses, colons, and numbers never jump to the wrong end of the line!' },
            { title: '3. CSS Logical Properties vs. Physical Left/Right Margins', badge: 'EPUB 3 Modern CSS Win', body: '<strong>EPUB 2.0.1:</strong> Relied on physical <code>margin-left</code>, <code>border-left</code>, and <code>text-align: left</code> — breaking blockquotes, drop caps, and lists whenever switched to RTL.<br/><strong>EPUB 3.3:</strong> Supports CSS Logical Properties (<code>margin-inline-start</code>, <code>padding-inline-end</code>, <code>border-inline-start</code>, <code>text-align: start</code>) so one clean stylesheet flips symmetrically between LTR and RTL editions!' },
            { title: '4. OpenType Font Shaping &amp; <em>Niqqud</em> / Cursive Joining', badge: 'EPUB 2 ADE Weak · EPUB 3 HarfBuzz ✓', body: '<strong>EPUB 2.0.1 Legacy RMSDK:</strong> Older e-ink ADE renderers often stripped OpenType GPOS mark positioning — floating Hebrew <em>niqqud</em> dots off to the side of letters or rendering Arabic letters disconnected!<br/><strong>EPUB 3.3 Engines:</strong> Modern WebKit/Chromium/Kindle KFX engines run full HarfBuzz/CoreText shaping, keeping Hebrew <em>niqqud</em>, Yiddish digraphs, and Arabic Kashida joins razor-sharp when you embed a proper SIL OFL font (<em>Frank Ruhl Libre</em>, <em>SBL Hebrew</em>, <em>Amiri</em>).' },
          ])}
          ${codeBlock('EPUB 3.3 Hebrew / Yiddish RTL Template (OPF + XHTML + Logical CSS)', 'XHTML / CSS / OPF', `<!-- content.opf -->
<spine page-progression-direction="rtl">

<!-- chapter.xhtml (use xml:lang="he" for Hebrew or xml:lang="yi" for Yiddish) -->
<html xmlns="http://www.w3.org/1999/xhtml" xml:lang="he" lang="he" dir="rtl">
  <body>
    <h1>בראשית — פרק א׳</h1>
    <p>בְּרֵאשִׁית בָּרָא אֱלֹהִים אֵת הַשָּׁמַיִם וְאֵת הָאָרֶץ׃
       (מהדורת <bdi>2026</bdi> · <bdi>EPUB 3.3</bdi>)</p>
  </body>
</html>

/* CSS Logical Properties work seamlessly for RTL! */
:lang(he), :lang(yi) {
  direction: rtl;
  font-family: "Frank Ruhl Libre", "SBL Hebrew", "Noto Serif Hebrew", serif;
  line-height: 1.75;
}
blockquote {
  margin-inline-start: 1.5em;
  padding-inline-start: 0.8em;
  border-inline-start: 3px solid #666;
}`)}
        </div>

        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">א · ב · ך · ײ — 22 Hebrew Letters, 5 Final <em>Sofit</em> Forms &amp; Yiddish / Punctuation Glyphs</h3>
            <span class="lib-val-pill clean">Complete Hebrew &amp; YIVO Yiddish Character Set</span>
          </div>
          <h4 style="margin:10px 0 6px;font-size:12.5px;color:var(--accent)">All 22 Hebrew Letters (אלף-בית) &amp; 5 Final <em>Sofit</em> Forms (אותיות סופיות)</h4>
          ${renderHeGrid([...HE_22, ...HE_SOFIT_5], false)}
          <h4 style="margin:12px 0 6px;font-size:12.5px;color:var(--accent)">Yiddish Digraphs, <em>Niqqud</em> &amp; Hebrew Punctuation Marks</h4>
          ${renderHeGrid(HE_YI_SPECIAL, true)}
        </div>

        <div class="mini-card help-card">
          <h3>Religious &amp; Secular Literary Canon (Hebrew &amp; Yiddish — PD &amp; Modern Copyrighted)</h3>
          ${kvList([
            { title: 'Sacred &amp; Classical Hebrew / Aramaic Works (Public Domain)', badge: 'See Judaism &amp; Bible Chapters →', badgeClass: 'clean', body: '<strong>Tanakh</strong> (Torah, Neviʾim, Ketuvim), <strong>Mishnah</strong>, <strong>Babylonian &amp; Jerusalem Talmud</strong>, <strong><em>Pirkei Avot</em></strong> (Ethics of the Fathers), <strong>Maimonides (Rambam)</strong> (<em>Mishneh Torah</em> &amp; <em>The Guide for the Perplexed</em>), <strong>Rashi</strong>’s commentaries, <strong>Yehuda Halevi</strong> (<em>Kuzari</em>), and the <strong><em>Zohar</em></strong>. <button type="button" class="small-btn" data-help-jump="niche-judaism" style="margin-left:4px">Open Judaism Chapter →</button>' },
            { title: 'Secular Hebrew Literature (Public Domain &amp; Modern Copyrighted)', badge: 'Israel Copyright = Life + 70', body: '<strong>Public Domain Pioneers:</strong> <strong>Haim Nahman Bialik</strong> (d. 1934 — Israel’s national poet), <strong>Ahad Ha’am</strong> (d. 1927), <strong>Shaul Tchernichovsky</strong> (d. 1943), <strong>Rachel Bluwstein</strong> (d. 1931).<br/><strong>Modern Copyrighted Masters:</strong> <strong>S. Y. Agnon</strong> (1966 Nobel Laureate — <em>The Bridal Canopy</em>, <em>Only Yesterday</em>), <strong>Amos Oz</strong> (<em>A Tale of Love and Darkness</em>), <strong>A. B. Yehoshua</strong>, <strong>David Grossman</strong>, <strong>Yehuda Amichai</strong>, <strong>Etgar Keret</strong>, <strong>Zeruya Shalev</strong>.' },
            { title: 'Yiddish Literary Canon &amp; Archival Rescue (Parallel to Esperanto!)', badge: 'Yiddish Book Center — 1.5M+ Rescued Volumes!', badgeClass: 'clean', body: '<strong>Public Domain Classics:</strong> <strong>Sholem Aleichem</strong> (d. 1916 — <em>Tevye the Dairyman</em>, inspiration for <em>Fiddler on the Roof</em>!), <strong>I. L. Peretz</strong> (d. 1915), <strong>Mendele Mocher Sforim</strong> (d. 1917), <strong>S. Ansky</strong> (<em>The Dybbuk</em>, d. 1920).<br/><strong>Modern Copyrighted Icons:</strong> <strong>Isaac Bashevis Singer</strong> (1978 Nobel Laureate — <em>Gimpel the Fool</em>, <em>The Magician of Lublin</em>), <strong>Sholem Asch</strong>, <strong>Avrom Sutzkever</strong>, <strong>Chava Rosenfarb</strong>.<br/><strong>Preservation Inspiration:</strong> Just like Esperanto’s threat from house clearances, Aaron Lansky founded the <strong>Yiddish Book Center</strong> in 1980 to rescue Yiddish books from basements and skips — saving over 1.5 million physical volumes and digitising 11,000+ free public-domain titles!' },
          ])}
        </div>

        ${furtherReadingCard([
          { title: 'W3C HLREQ — Hebrew Layout Requirements', desc: 'Official W3C specification for Hebrew RTL typography, niqqud vowel placement, punctuation, and EPUB 3 layout.', url: 'https://www.w3.org/TR/hlreq/' },
          { title: 'Sefaria — Free Open-Licence Jewish Texts Library', desc: 'Enormous structured Hebrew/Aramaic/English library of Tanakh, Talmud, Midrash, and classical commentaries.', url: 'https://www.sefaria.org/' },
          { title: 'Yiddish Book Center — Steven Spielberg Digital Yiddish Library', desc: 'Over 11,000 free digitised Yiddish books rescued from house clearances worldwide — a model for minority-language preservation!', url: 'https://www.yiddishbookcenter.org/collections/digital-yiddish-library' },
          { title: 'SBL Hebrew Font (Society of Biblical Literature)', desc: 'Free scholarly OpenType font with rock-solid Biblical Hebrew niqqud and cantillation mark positioning.', url: 'https://www.sbl-site.org/educational/BiblicalFonts_SBLHebrew.aspx' },
          { title: 'YIVO Institute for Jewish Research — Standardized Yiddish Orthography', desc: 'Official 1937 YIVO Yiddish spelling and transliteration standards.', url: 'https://yivo.org/' },
        ])}
      `;
    }

    case 'lang-turkish': {
      const TR_29 = [
        ['A a','a'],['B b','b'],['C c','j (as in jam)'],['Ç ç','ch'],['D d','d'],['E e','e'],
        ['F f','f'],['G g','g (hard)'],['Ğ ğ','yumuşak g (lengthens)'],['H h','h'],['I ı','dotless ı (uh)'],['İ i','dotted i (ee)'],
        ['J j','zh'],['K k','k'],['L l','l'],['M m','m'],['N n','n'],['O o','o'],
        ['Ö ö','ö (German ö)'],['P p','p'],['R r','r'],['S s','s'],['Ş ş','sh'],['T t','t'],
        ['U u','u'],['Ü ü','ü (German ü)'],['V v','v'],['Y y','y'],['Z z','z'],
      ];
      return `
        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">🇹🇷 Turkish 101 (<code>tr</code> · Türkçe) — Agglutination, Vowel Harmony &amp; The 1928 Alphabet</h3>
            <span class="lib-val-pill clean">~88M Speakers · 29-Letter Latin Alphabet · KDP ✕ → Play Books / Apple / D&amp;R</span>
          </div>
          <p class="help-p"><strong>Turkish (<em>Türkçe</em> · <code>xml:lang="tr"</code>)</strong> is the flagship member of the Turkic language family (~88M+ speakers across Turkey, Northern Cyprus, the Balkans, and a huge European diaspora). In <strong>1928</strong>, Mustafa Kemal Atatürk’s sweeping Alphabet Reform replaced Ottoman Turkish’s Arabic script overnight with a razor-clean, 100% phonemic <strong>29-letter Latin alphabet</strong> (dropping <code>Q, W, X</code> and introducing <code>Ç, Ğ, İ/ı, Ö, Ş, Ü</code>) — launching one of the largest literacy leaps in modern history.</p>
          ${callout('best', 'How Turkish Agglutinates — Stacking Suffixes Like Lego Bricks (Just Like Esperanto!)', 'Turkish is one of the world’s purest <strong>agglutinative languages</strong>: instead of using separate prepositions and auxiliary verbs, it chains crisp, regular suffixes onto an unchanging root — while automatically shifting every suffix vowel to match the root via <strong>Vowel Harmony</strong> (front vowels <code>e i ö ü</code> vs. back vowels <code>a ı o u</code>)!<br/>Watch a single 2-letter root <strong><code>ev</code></strong> (house) expand into an entire English phrase:<br/>• <code>ev</code> = house<br/>• <code>ev<strong>ler</strong></code> = houses (plural)<br/>• <code>evler<strong>im</strong></code> = my houses<br/>• <code>evlerim<strong>de</strong></code> = in my houses<br/>• <code>evlerimde<strong>ki</strong></code> = the one(s) in my houses<br/>• <code>evlerimdeki<strong>ler</strong></code> = the ones in my houses!<br/>Famous maximum chain: <strong><code>Çekoslovakyalılaştıramadıklarımızdan mısınız?</code></strong> (“Are you one of those whom we could not make Czechoslovakian?”). Compare this directly with <strong>Esperanto’s agglutination</strong> (<code>arb → arbaro → pomarbaro</code>, <code>ĉef → ĉefestro → ĉefestraro</code>) — except Esperanto skips vowel harmony so its affixes stay 100% invariant!')}
          ${kvList([
            { title: 'The Infamous Turkish Dotted/Dotless I Trap (<code>İ/i</code> vs. <code>I/ı</code>)', badge: 'Critical EPUB &amp; CSS Bug Warning!', badgeClass: 'warn', body: 'In English, lowercase <code>i</code> uppercases to <code>I</code>. In Turkish, they are <strong>two completely different letters</strong>:<br/>• <strong>Dotless:</strong> <code>I</code> ↔ <code>ı</code> (as in <em>İstanbul</em> vs. <em>Irmak</em>)<br/>• <strong>Dotted:</strong> <code>İ</code> ↔ <code>i</code> (as in <em>İzmir</em>, <em>kitap → KİTAP</em>)<br/><strong>Publisher Rule:</strong> ALWAYS set <code>xml:lang="tr" lang="tr"</code> on Turkish XHTML files — otherwise CSS <code>text-transform: uppercase</code> or <code>font-variant: small-caps</code> silently mangles <code>i</code> into dotless <code>I</code> (which can turn polite Turkish words into embarrassing typos!).' },
            { title: 'Storefronts &amp; Font Coverage for Turkish', badge: 'Play Books / Apple / Kobo / D&amp;R / Kitapyurdu', badgeClass: 'clean', body: '<strong>Storefronts:</strong> Amazon KDP does not currently include Turkish (<code>tr</code>) on its primary e-book language list — distribute Turkish EPUB 3 files via <strong>Google Play Books, Apple Books, Kobo</strong>, and Turkish domestic platforms (<strong>D&amp;R, Kitapyurdu, İdefix, Storytel TR</strong>).<br/><strong>Fonts:</strong> Always verify <code>Ğ ğ İ ı Ş ş</code> in Studio’s Font Previewer (bundled <strong>Literata, Charis SIL, Garamontio &amp; Libertinus</strong> have 100% Turkish coverage!).' },
            { title: 'Notable Turkish Works (Public Domain &amp; Modern)', badge: 'Turkey Copyright = Life + 70', body: '<strong>Public Domain &amp; Classical:</strong> <strong>Yunus Emre</strong> (13th–14th c. Anatolian humanist mystic poet), <em>Book of Dede Korkut</em>, <strong>Ahmet Haşim</strong> (d. 1933), <strong>Mehmet Akif Ersoy</strong> (d. 1936 — national anthem <em>İstiklâl Marşı</em>), <strong>Sabahattin Ali</strong> (d. 1948 — <em>Madonna in a Fur Coat / Kürk Mantolu Madonna</em>, huge PD classic!), <strong>Orhan Veli Kanık</strong> (d. 1950).<br/><strong>Modern Copyrighted Giants:</strong> <strong>Orhan Pamuk</strong> (2006 Nobel Laureate — <em>My Name Is Red</em>, <em>Snow</em>), <strong>Yaşar Kemal</strong> (<em>Memed, My Hawk</em>), <strong>Ahmet Hamdi Tanpınar</strong> (<em>The Time Regulation Institute</em>), <strong>Nâzım Hikmet</strong>, <strong>Elif Shafak</strong>.' },
          ])}
        </div>

        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">Ç · Ğ · İ · ı · Ş — Complete 29-Letter Turkish Alphabet (Türk Alfabesi)</h3>
            <span class="lib-val-pill clean">1928 Phonemic Latin Reform (No Q, W, X)</span>
          </div>
          <div class="jp-char-grid">
            ${TR_29.map(([g, p]) => `<div class="jp-char-chip"><span class="jp-glyph" style="font-size:17px">${g}</span><span class="jp-rom">${p}</span></div>`).join('')}
          </div>
        </div>

        <div class="mini-card help-card">
          <h3>🌙 Classic Short Specimen — Yunus Emre (c. 1240–1321, Public Domain)</h3>
          <div class="poem-parallel">
            <div class="poem-col">
              <div class="poem-col-head">Turkish Original (Yunus Emre)</div>
              <p class="poem-stanza" lang="tr">
                <span class="poem-line"><em>İlim ilim bilmektir,</em></span>
                <span class="poem-line"><em>İlim kendin bilmektir.</em></span>
                <span class="poem-line"><em>Sen kendini bilmezsen,</em></span>
                <span class="poem-line"><em>Ya nice okumaktır?</em></span>
              </p>
            </div>
            <div class="poem-col">
              <div class="poem-col-head">English Translation</div>
              <p class="poem-stanza">
                <span class="poem-line">Knowledge means to know true knowledge;</span>
                <span class="poem-line">Knowledge means to know thyself.</span>
                <span class="poem-line">If you do not know yourself,</span>
                <span class="poem-line">What is the use of all your reading?</span>
              </p>
            </div>
          </div>
        </div>

        ${furtherReadingCard([
          { title: 'TDK — Türk Dil Kurumu (Turkish Language Association)', desc: 'Official Turkish dictionary, spelling guide (Yazım Kılavuzu), and agglutination orthography reference.', url: 'https://sozluk.gov.tr/' },
          { title: 'Turkish Dotted &amp; Dotless I — W3C Internationalization Guide', desc: 'Essential technical explanation of lang="tr" case-folding in HTML/CSS/EPUB 3.', url: 'https://www.w3.org/International/questions/qa-lang-why' },
          { title: 'Omniglot — Turkish Alphabet, Pronunciation &amp; Language', desc: 'Clear primer on Turkish phonology, vowel harmony, and historical Ottoman→Latin script transition.', url: 'https://www.omniglot.com/writing/turkish.htm' },
        ])}
      `;
    }

    case 'lang-greek': {
      const GR_24 = [
        ['Α α', 'Alpha · a'], ['Β β', 'Beta · v / b'], ['Γ γ', 'Gamma · gh / g'], ['Δ δ', 'Delta · dh / d'],
        ['Ε ε', 'Epsilon · e'], ['Ζ ζ', 'Zeta · z'], ['Η η', 'Eta · i / ē'], ['Θ θ', 'Theta · th'],
        ['Ι ι', 'Iota · i'], ['Κ κ', 'Kappa · k'], ['Λ λ', 'Lambda · l'], ['Μ μ', 'Mu · m'],
        ['Ν ν', 'Nu · n'], ['Ξ ξ', 'Xi · ks'], ['Ο ο', 'Omicron · o'], ['Π π', 'Pi · p'],
        ['Ρ ρ', 'Rho · r'], ['Σ σ ς', 'Sigma · s (final ς)'], ['Τ τ', 'Tau · t'], ['Υ υ', 'Upsilon · i / u'],
        ['Φ φ', 'Phi · f / ph'], ['Χ χ', 'Chi · kh / ch'], ['Ψ ψ', 'Psi · ps'], ['Ω ω', 'Omega · o / ō'],
      ];
      return `
        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">🇬🇷 Greek 101 (<code>el</code> &amp; <code>grc</code> · Ελληνικά) — Monotonic, Polytonic, Koine &amp; Coptic</h3>
            <div style="display:flex;gap:5px;flex-wrap:wrap">
              <button type="button" class="small-btn" data-help-act="charmap">Ω Character Map</button>
              <button type="button" class="small-btn" data-help-act="koine">☧ Koine Lexicon</button>
              <button type="button" class="small-btn" data-help-act="coptic">Ⲁ Coptic Lexicon</button>
            </div>
          </div>
          <p class="help-p"><strong>Greek (<em>Ελληνικά</em>)</strong> boasts the longest continuous documented history of any Indo-European language (~3,400+ years from Mycenaean Linear B through Classical Attic, New Testament Koine, Byzantine Medieval Greek, and Modern Demotic). For more than 2,000 years, Greek was written in <strong>polytonic</strong> orthography — invented by Alexandrian scholars (traditionally <strong>Aristophanes of Byzantium</strong>, c. 200 BCE) to preserve the pitch contours and aspiration of Classical Greek. In <strong>1982</strong> (Presidential Decree 297/1982), Greece adopted <strong>monotonic Greek (<code>xml:lang="el"</code>)</strong> for modern publishing, while <strong>polytonic (<code>xml:lang="grc"</code>)</strong> remains essential for Homer, Plato, the Septuagint (LXX), the Greek New Testament, the Greek Orthodox Church, and historic Athens daily <strong><em>Estia</em></strong> (<em>Εστία</em>). Ebookbuild Studio ships native offline spellchecking and SQLite lexicons for <em>both</em>!</p>
          ${callout('best', 'Polytonic as Musical Notation — Consistent Phonology', 'Think of polytonic Greek diacritics like <strong>musical notation printed above the vowels</strong>: whereas modern English uses stress loudness, Ancient Greek had a genuine <em>musical pitch accent</em> (high, low, and rising-falling tones) plus explicit aspiration. Removing polytonic marks collapses real grammatical distinctions (<code>ἦν</code> vs. <code>ἥν</code>, <code>εἰς</code> vs. <code>εἷς</code>, <code>αὐτῇ</code> vs. <code>αὕτη</code>)!')}
          ${kvList([
            { title: 'Sigma Has Two Lowercase Forms: <code>σ</code> vs. Final <code>ς</code>', badge: 'U+03C3 vs U+03C2', body: 'Lowercase sigma is written <strong><code>σ</code></strong> at the beginning or middle of a word and <strong><code>ς</code></strong> (<em>teliko sigma</em>) at the end of a word — e.g. <strong><code>κόσμος</code></strong> (<em>kósmos</em>, “world”) or <strong><code>λόγος</code></strong> (<em>lógos</em>, “word”). Never let OCR leave a regular <code>σ</code> at the end of a Greek word!' },
            { title: 'Unicode Greek Blocks &amp; E-Reader Font Coverage (Literata · Bookerly · Apple NY)', badge: 'NFC Precomposed Critical!', badgeClass: 'warn', body: '<strong>Blocks:</strong> <strong>Greek and Coptic</strong> (<code>U+0370–U+03FF</code>), <strong>Greek Extended</strong> (<code>U+1F00–U+1FFF</code> — NFC precomposed polytonic breathings/accents), <strong>Ancient Greek Numbers</strong> (<code>U+10140–U+1018F</code>), <strong>Linear B</strong> (<code>U+10000–U+100FF</code>), <strong>Phaistos Disc</strong> (<code>U+101D0–U+101FF</code>), and <strong>Linear A</strong> (<code>U+10600–U+1077F</code>).<br/><strong>Fonts:</strong> Studio’s bundled <strong>Literata</strong>, <strong>Libertinus Serif</strong>, and <strong>Garamontio</strong> (plus Amazon Kindle’s <strong>Bookerly</strong> and SIL <strong>Gentium Plus</strong>) cover full Polytonic Greek cleanly; verify Apple Books New York in Studio’s Font Previewer and ALWAYS save XHTML in <strong>UTF-8 NFC</strong> so older e-ink readers never scatter combining marks!' },
            { title: 'Storefronts &amp; Notable Greek Literature', badge: 'Play Books / Apple / Kobo / Politeia / Ianos', body: '<strong>Storefronts:</strong> Distribute Modern Greek via <strong>Google Play Books, Apple Books, Kobo, Smashwords</strong>, and Greek bookstores (<strong>Politeia, Ianos, Public.gr, Psichogios, Patakis</strong>); bilingual Classical/Koine editions with English facing text sell briskly on <strong>KDP</strong>.<br/><strong>Key Works:</strong> <strong>Homer</strong> (<em>Iliad</em>, <em>Odyssey</em>), <strong>Sophocles / Euripides / Aeschylus</strong>, <strong>Plato &amp; Aristotle</strong>, the <strong>Greek New Testament (NA28 / SBLGNT / Textus Receptus)</strong>, <strong>C. P. Cavafy</strong> (d. 1933 — Public Domain!), <strong>Nikos Kazantzakis</strong> (<em>Zorba the Greek</em>), Nobel laureates <strong>Giorgos Seferis</strong> &amp; <strong>Odysseas Elytis</strong>.' },
          ])}
        </div>

        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">Α–Ω — Complete 24-Letter Greek Alphabet (Ελληνικό Αλφάβητο)</h3>
            <span class="lib-val-pill clean">Modern Pronunciation / Classical Erasmian Reference</span>
          </div>
          <div class="jp-char-grid jp-kanji-grid">
            ${GR_24.map(([g, p]) => `<div class="jp-char-chip"><span class="jp-glyph" style="font-size:17px">${g}</span><span class="jp-rom">${p}</span></div>`).join('')}
          </div>
        </div>

        <div class="mini-card help-card">
          <h3>🎼 Polytonic Marks 101 — Complete 7-Symbol Field Guide</h3>
          ${kvList([
            { title: '1. Smooth Breathing — Psilī (ψιλή · <code>᾽</code> · <code>ἀ ἐ ἠ ἰ ὀ ὐ ὠ</code>)', badge: 'No /h/ sound', body: 'Placed over an initial vowel (or second vowel of an initial diphthong) to indicate a clean, unaspirated vowel onset — e.g. <code>ἀρχή</code> (<em>arkhē</em>, “beginning”).' },
            { title: '2. Rough Breathing — Daseîa (δασεῖα · <code>῾</code> · <code>ἁ ἑ ἡ ἱ ὁ ὑ ὡ ῥ</code>)', badge: 'Initial /h/', body: 'Indicates an aspirated <code>/h/</code> before the vowel (and on initial rho <code>ῥ</code>, giving English <code>rh-</code>!). Source of English <em>h-</em> in <code>ἱστορία</code> (history), <code>ἁρμονία</code> (harmony), <code>ῥυθμός</code> (rhythm), <code>ὕδωρ</code> (hydro-).' },
            { title: '3. Acute Accent — Oxeîa (ὀξεῖα · <code>´</code> · <code>ά έ ή ί ό ύ ώ</code>)', badge: 'Rising Pitch', body: 'High musical note: raised pitch on one of the last three syllables (e.g. <code>λόγος</code>, <em>lógos</em>). Combines cleanly with breathings on one precomposed letter (<code>ἄ</code>, <code>ἅ</code>).' },
            { title: '4. Grave Accent — Bareîa (βαρεῖα · <code>&#96;</code> · <code>ὰ ὲ ὴ ὶ ὸ ὺ ὼ</code>)', badge: 'Lowered Pitch', body: 'Replaces a final-syllable acute when another accented word immediately follows in connected speech (e.g. <code>πρὸς τὸν θεόν</code>).' },
            { title: '5. Circumflex — Perispōménē (περισπωμένη · <code>῀</code> · <code>ᾶ ῆ ῖ ῦ ῶ</code>)', badge: 'Rise–Fall Slur', body: 'Occurs ONLY on long vowels or diphthongs on the last two syllables: the voice rises and falls within a single long vowel like a two-note musical slur (e.g. <code>ἦν</code>, <code>φῶς</code>, <code>αὐτοῦ</code>).' },
            { title: '6. Iota Subscript (<code>ᾳ ῃ ῳ</code>) &amp; Iota Adscript (<code>ᾼ ῌ ῼ</code>)', badge: 'Grammar Marker', body: 'A small historical iota tucked underneath long vowels <code>α, η, ω</code> (written beside capitals as adscript) marking dative singulars and subjunctive verbs (e.g. <code>ἐν ἀρχῇ</code>, “in [the] beginning”).' },
            { title: '7. Diaeresis — Dialytiká (διαλυτικά · <code>¨</code> · <code>ϊ ϋ ΐ ΰ</code>)', badge: 'Vowel Split', body: 'Shared by both polytonic and monotonic Greek: tells the reader to pronounce two adjacent vowels separately rather than as a diphthong (e.g. <code>Μωϋσῆς</code>, <em>Mō-y-sēs</em>).' },
          ])}
        </div>

        <div class="mini-card help-card">
          <h3>🏺 Eras of Greek &amp; Pre-Greek Aegean Scripts (Minoan, Linear A/B &amp; the Phaistos Disc)</h3>
          ${kvList([
            { title: 'Pre-Greek Aegean: Minoan Cretan Hieroglyphs &amp; Linear A (<code>U+10600–U+1077F</code>)', badge: 'Undeciphered · Pre-Greek', badgeClass: 'warn', body: 'Used by the Bronze Age Minoan civilisation on Crete (c. 1800–1450 BCE). Linear A records a non-Greek Minoan language and remains undeciphered.' },
            { title: 'The Mysterious Phaistos Disc (<code>U+101D0–U+101FF</code>)', badge: 'Undeciphered · Earliest Stamped Type!', badgeClass: 'warn', body: 'Discovered in 1908 at Phaistos on Crete (c. 1700 BCE): a fired clay disc stamped on both sides in a spiral with 45 unique signs impressed via pre-formed punches — arguably humanity’s earliest surviving movable-type stamp artifact!' },
            { title: 'Mycenaean Linear B (<code>U+10000–U+100FF</code>) &amp; Cypriot Syllabary (<code>U+10800–U+1083F</code>)', badge: 'Earliest Greek · 1952 Decipherment', badgeClass: 'clean', body: 'Deciphered by Michael Ventris &amp; John Chadwick in 1952, proving Linear B tablets (c. 1450–1200 BCE) were written in archaic syllabic Greek five centuries before Homer.' },
            { title: 'Archaic &amp; Classical Unaccented Alphabet (c. 800–200 BCE)', badge: 'Pre-Polytonic Era', body: 'Adapted from Phoenician — earliest inscriptions ran right-to-left or <em>boustrophedon</em> (“as the ox ploughs”, alternating line direction), written in ALL-CAPS with no accents, breathings, or word spaces.' },
            { title: 'Alexandrian / Koine / Byzantine Polytonic Era (c. 200 BCE – 1982 CE)', badge: 'Polytonic Orthography', badgeClass: 'clean', body: 'Aristophanes of Byzantium introduced breathings and pitch accents; Byzantine minuscule scribes unified lowercase letters with full polytonic marks (preserved today in <em>Estia</em>, the Orthodox liturgy, and all Ancient/Koine editions).' },
            { title: 'Modern Monotonic Era (1982 Reform · <code>xml:lang="el"</code>)', badge: 'Tonos Only', body: 'After decades of debate between archaising <em>Katharevousa</em> and spoken <em>Dimotiki</em>, the 1982 reform made monotonic Greek official.' },
          ])}
        </div>

        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">☧ In-Depth Koine Greek (ἡ κοινὴ διάλεκτος, c. 300 BCE–300 CE)</h3>
            <button type="button" class="small-btn" data-help-act="koine">☧ Open Koine SQLite Lexicon</button>
          </div>
          <p class="help-p"><strong>Koine Greek</strong> (“the common dialect”) was the international lingua franca following Alexander the Great’s conquests — the language of the <strong>Septuagint (LXX)</strong>, the entire <strong>New Testament</strong>, Philo, Josephus, Epictetus, Marcus Aurelius’s <em>Meditations</em>, and the <strong>Oxyrhynchus Papyri</strong>.</p>
          ${kvList([
            { title: 'Key Koine Shifts vs. Classical Attic', badge: 'Linguistics', body: 'Replacement of the optative mood with subjunctive, simpler verb forms, compound prepositions, and <strong><em>itacism</em></strong> (vowels/diphthongs <code>η, ι, υ, ει, οι</code> converging toward <code>/i/</code>, explaining why early manuscripts swap <code>εἰ/ἰ</code> or <code>οἱ/ὑ</code>).' },
            { title: 'Studio’s Built-in SQLite <code>koine_lexicon</code> Table (with Bible Verse Cross-Refs!)', badge: '89+ Terms · SQLite ✓', badgeClass: 'clean', body: 'Stores every term in polytonic Greek (<code>πνεῦμα</code>), accent-stripped Greek (<code>πνευμα</code>), and Latin transliteration (<code>pneuma</code>) with Strong’s numbers (<code>G4151</code>), NT occurrence counts, definitions, and Bible cross-references (<code>John 3:5–8; Rom 8:9–16</code>).' },
            { title: 'Essential Koine Terms Publishers Encounter Daily', body: '<code>λόγος</code> (<em>logos</em>, word — John 1:1), <code>πνεῦμα</code> (<em>pneuma</em>, spirit — John 3:5–8), <code>ἀγάπη</code> (<em>agape</em>, love — 1 Cor 13), <code>χάρις</code> (<em>charis</em>, grace — Eph 2:8), <code>πίστις</code> (<em>pistis</em>, faith — Heb 11:1), <code>μετάνοια</code> (<em>metanoia</em>, repentance — Matt 3:8), <code>εὐαγγέλιον</code> (<em>euangelion</em>, gospel — Mark 1:1), <code>ἐκκλησία</code> (<em>ekklesia</em>, church — Matt 16:18).' },
          ])}
        </div>

        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">Ⲁ Coptic Greek / Coptic Script (Ⲙⲉⲧⲣⲉⲙ̀ⲛⲭⲏⲙⲓ · <code>xml:lang="cop"</code>)</h3>
            <button type="button" class="small-btn" data-help-act="coptic">Ⲁ Open Coptic SQLite Lexicon</button>
          </div>
          <p class="help-p"><strong>Coptic</strong> is the final, vocalised stage of <strong>Ancient Egyptian</strong> — written using the <strong>24-letter Greek uncial alphabet</strong> supplemented by <strong>7 Demotic letters</strong> for Egyptian consonants Greek lacked! It unlocked Champollion’s decipherment of the Rosetta Stone and preserves early Christian scripture and the Nag Hammadi codices.</p>
          ${kvList([
            { title: 'The 7 Demotic Letters Added to Greek (<code>U+03E2–U+03EF</code> · Coptic Block <code>U+2C80–U+2CFF</code>)', badge: 'SQLite ✓', badgeClass: 'clean', body: '<code>Ϣ ϣ</code> (<em>shai</em>, /ʃ/), <code>Ϥ ϥ</code> (<em>fai</em>, /f/), <code>Ϧ ϧ</code> (<em>khai</em>, /x/), <code>Ϩ ϩ</code> (<em>hori</em>, /h/), <code>Ϫ ϫ</code> (<em>janja</em>, /dʒ/), <code>Ϭ ϭ</code> (<em>chima</em>, /kʲ/), and <code>Ϯ ϯ</code> (<em>ti</em>). Dialects: <strong>Sahidic</strong> (Upper Egypt, Nag Hammadi) &amp; <strong>Bohairic</strong> (Alexandria, Coptic Orthodox liturgy). Coptic bookbinders also pioneered the leather-sewn bound <strong>codex</strong> (<code>ϫⲱⲱⲙⲉ</code>, <em>jōōme</em>) — ancestor of every modern book! Embed SIL OFL <strong>Antinoou</strong> or <strong>Noto Sans Coptic</strong>.' },
          ])}
        </div>

        <div class="mini-card help-card">
          <h3>⚔️ Classical Polytonic Specimen — Homer, <em>Iliad</em> I.1–5 (<code>xml:lang="grc"</code>, Public Domain)</h3>
          <div class="poem-parallel">
            <div class="poem-col">
              <div class="poem-col-head">Ancient Greek (Homeric Polytonic)</div>
              <p class="poem-stanza" lang="grc">
                <span class="poem-line">Μῆνιν ἄειδε, θεά, Πηληϊάδεω Ἀχιλῆος</span>
                <span class="poem-line">οὐλομένην, ἣ μυρί’ Ἀχαιοῖς ἄλγε’ ἔθηκε,</span>
                <span class="poem-line">πολλὰς δ’ ἰφθίμους ψυχὰς Ἄϊδι προΐαψεν</span>
                <span class="poem-line">ἡρώων, αὐτοὺς δὲ ἑλώρια τεῦχε κύνεσσιν</span>
                <span class="poem-line">οἰωνοῖσί τε πᾶσι· Διὸς δ’ ἐτελείετο βουλή.</span>
              </p>
            </div>
            <div class="poem-col">
              <div class="poem-col-head">English Translation</div>
              <p class="poem-stanza">
                <span class="poem-line">Sing, O goddess, the wrath of Achilles, son of Peleus —</span>
                <span class="poem-line">ruinous wrath, which laid countless woes upon the Achaeans,</span>
                <span class="poem-line">and hurled many valiant souls of heroes down to Hades,</span>
                <span class="poem-line">and made themselves prey for the dogs</span>
                <span class="poem-line">and all the birds; and the will of Zeus was being fulfilled.</span>
              </p>
            </div>
          </div>
        </div>

        <div class="mini-card help-card">
          <h3>📜 Koine Greek Specimen — Gospel of John 1:1–4 (<code>xml:lang="grc"</code> · SBLGNT / WEB)</h3>
          <div class="poem-parallel">
            <div class="poem-col">
              <div class="poem-col-head">Koine Greek (Polytonic)</div>
              <p class="poem-stanza" lang="grc">
                <span class="poem-line">Ἐν ἀρχῇ ἦν ὁ λόγος, καὶ ὁ λόγος ἦν πρὸς τὸν θεόν, καὶ θεὸς ἦν ὁ λόγος.</span>
                <span class="poem-line">οὗτος ἦν ἐν ἀρχῇ πρὸς τὸν θεόν.</span>
                <span class="poem-line">πάντα δι’ αὐτοῦ ἐγένετο, καὶ χωρὶς αὐτοῦ ἐγένετο οὐδὲ ἕν ὃ γέγονεν.</span>
                <span class="poem-line">ἐν αὐτῷ ζωὴ ἦν, καὶ ἡ ζωὴ ἦν τὸ φῶς τῶν ἀνθρώπων.</span>
              </p>
            </div>
            <div class="poem-col">
              <div class="poem-col-head">World English Bible (Public Domain)</div>
              <p class="poem-stanza">
                <span class="poem-line">In the beginning was the Word, and the Word was with God, and the Word was God.</span>
                <span class="poem-line">The same was in the beginning with God.</span>
                <span class="poem-line">All things were made through him. Without him, nothing was made that has been made.</span>
                <span class="poem-line">In him was life, and the life was the light of men.</span>
              </p>
            </div>
          </div>
        </div>

        <div class="mini-card help-card">
          <h3>⛵ Modern Monotonic Specimen — C. P. Cavafy, <em>Ithaka</em> (1911, Public Domain)</h3>
          <div class="poem-parallel">
            <div class="poem-col">
              <div class="poem-col-head">Modern Greek (<code>el</code> · Κ. Π. Καβάφης)</div>
              <p class="poem-stanza" lang="el">
                <span class="poem-line">Σα βγεις στον πηγαιμό για την Ιθάκη,</span>
                <span class="poem-line">να εύχεσαι νάναι μακρύς ο δρόμος,</span>
                <span class="poem-line">γεμάτος περιπέτειες, γεμάτος γνώσεις.</span>
              </p>
            </div>
            <div class="poem-col">
              <div class="poem-col-head">English Translation</div>
              <p class="poem-stanza">
                <span class="poem-line">As you set out on the voyage to Ithaka,</span>
                <span class="poem-line">pray that the road be long,</span>
                <span class="poem-line">full of adventures, full of discoveries.</span>
              </p>
            </div>
          </div>
        </div>

        <div class="mini-card help-card">
          <h3>💻 EPUB 3 XHTML + CSS Recipe for Greek (Monotonic &amp; Polytonic)</h3>
          <pre class="help-code">&lt;html xmlns="http://www.w3.org/1999/xhtml" xml:lang="el" lang="el"&gt;
&lt;body&gt;
  &lt;p&gt;Η ελληνική γλώσσα — &lt;span xml:lang="grc" lang="grc" class="polytonic"&gt;Ἐν ἀρχῇ ἦν ὁ λόγος&lt;/span&gt;.&lt;/p&gt;
&lt;/body&gt;
&lt;/html&gt;

/* CSS: guarantee Polytonic breathings &amp; circumflexes never tofu-box */
.polytonic { font-family: "Libertinus Serif", "Gentium Plus", "Garamontio", serif; }</pre>
        </div>

        ${furtherReadingCard([
          { title: 'Perseus Digital Library (Tufts University)', desc: 'Free authoritative Classical &amp; Koine Greek texts with morphological word lookup (LSJ lexicon).', url: 'https://www.perseus.tufts.edu/' },
          { title: 'SBL Greek New Testament (SBLGNT)', desc: 'Freely licensed critical edition of the Greek New Testament with apparatus.', url: 'https://sblgnt.com/' },
          { title: 'Portal for the Greek Language (Centre for the Greek Language)', desc: 'Official Greek dictionaries, Triantafyllidis lexicon, and Modern/Ancient literature portal.', url: 'https://www.greek-language.gr/' },
          { title: 'SIL Gentium Plus &amp; Libertinus Serif Fonts (OFL)', desc: 'Gold-standard open-source serif typefaces with 100% Polytonic Greek Extended coverage.', url: 'https://software.sil.org/gentium/' },
        ])}
      `;
    }

    default:
      return null;
  }
}
