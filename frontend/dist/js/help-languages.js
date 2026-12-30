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
      const KANJI_46 = [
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
        ['女','jo / onna','woman'],['書','sho / ka(ku)','write, book'],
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
            <h3 style="margin:0">あ · ア · 日 — Complete 46 Hiragana, 46 Katakana &amp; Top 46 Foundational Kanji</h3>
            <span class="lib-val-pill clean">The Classic Japanese 46-Character Sets</span>
          </div>
          <p class="help-p">Modern Japanese <em>gojūon</em> (“fifty-sound”) kana charts contain exactly <strong>46 basic Hiragana</strong> and <strong>46 basic Katakana</strong> (plus voiced <em>dakuten</em> ゛, <em>handakuten</em> ゜, and palatalised <em>yōon</em> combos) — so we pair both full 46-character syllabaries with the <strong>Top 46 High-Frequency Kanji</strong> you encounter everywhere in Japanese books and publishing:</p>
          <h4 style="margin:10px 0 6px;font-size:12.5px;color:var(--accent)">All 46 Basic Hiragana (ひらがな)</h4>
          ${renderCharGrid(HIRA_46, false)}
          <h4 style="margin:12px 0 6px;font-size:12.5px;color:var(--accent)">All 46 Basic Katakana (カタカナ)</h4>
          ${renderCharGrid(KATA_46, false)}
          <h4 style="margin:12px 0 6px;font-size:12.5px;color:var(--accent)">Top 46 Essential Everyday Kanji (頻度上位46漢字)</h4>
          ${renderCharGrid(KANJI_46, true)}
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

    case 'lang-korean':
      return `
        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">🇰🇷 Korean 101 (<code>ko</code> · 한국어) — Hangeul, Hanja, Jikji &amp; Distribution</h3>
            <span class="lib-val-pill warn">~81M Native · KDP ✕ → Play Books / Ridibooks / Kyobo</span>
          </div>
          <p class="help-p">Korea holds a towering place in world book history: Goryeo artisans printed <strong><em>Jikji</em> (직지 · 1377)</strong> in Cheongju with movable metal type 78 years before Gutenberg, King Sejong engineered the world’s most logical alphabet (<strong>Hangeul · 한글</strong>, 1443–1446), and today South Korea anchors a global literary, webtoon, and printing powerhouse centred on <strong>Paju Book City (파주출판도시)</strong>.</p>
          ${kvList([
            { title: 'Speaker Profile &amp; Storefront Reality', badge: '~81M Native Speakers · KDP Warning!', badgeClass: 'warn', body: '<strong>Speakers:</strong> ~81 million native speakers (~51.7M South Korea, ~26M North Korea, ~7M global diaspora). <strong>Critical KDP Caveat:</strong> Amazon KDP does <strong>not</strong> currently support Korean (<code>ko</code>) on its standard e-book/POD language whitelist! Publish Korean EPUB 3 files via <strong>Google Play Books</strong>, <strong>Apple Books</strong>, <strong>Kobo</strong>, and South Korean domestic leaders (<strong>Ridibooks</strong>, <strong>Kyobo eBook</strong>, <strong>Yes24</strong>, <strong>Aladin</strong>, <strong>Millie’s Library</strong>).' },
            { title: 'How Hangeul (한글) Works — The World’s Premier Featural Alphabet', badge: '24 Jamo → Syllable Blocks', badgeClass: 'clean', body: 'Created under King Sejong in <em>Hunminjeongeum</em> (1446) so every citizen could learn to read in days (“a wise man can acquaint himself with them before the morning is over”). Consonant shapes visually depict speech organs (<code>ㄱ</code> back of tongue at velum; <code>ㄴ</code> tongue tip at alveolar ridge; <code>ㅁ</code> closed lips; <code>ㅅ</code> teeth; <code>ㅇ</code> open throat), while vowels combine Heaven (<code>·</code>), Earth (<code>ㅡ</code>), and Human (<code>ㅣ</code>). Letters pack neatly into 2–4-jamo square syllable blocks: <code>ㅎ+ㅏ+ㄴ = 한</code>, <code>ㄱ+ㅡ+ㄹ = 글</code> → <strong>한글 (Hangeul)</strong>!' },
            { title: 'Hanja (한자 · 漢字) &amp; Revised Romanization', badge: 'Use NFC Precomposed U+AC00–U+D7A3', body: '<strong>Hanja:</strong> Sino-Korean Chinese characters used historically and today for scholarly/legal/newspaper disambiguation (e.g. <code>財閥</code> chaebol, <code>苦椒醬</code> gochujang, <code>巨濟島</code> Geoje-do). <strong>Romanisation:</strong> South Korea’s official <strong>Revised Romanization (2000)</strong> writes <code>Busan</code>, <code>Jeju</code>, <code>Geoje</code>, <code>Hangeul</code>, <code>jaebeol</code> (while established English loanwords like <code>kimchi</code>, <code>chaebol</code>, <code>Hangul</code>, <code>taekwondo</code>, <code>Seoul</code> keep their familiar forms).' },
            { title: 'Notable Korean Works (Public Domain &amp; Modern)', badge: 'South Korea = Life + 70', body: '<strong>Classic &amp; PD:</strong> <em>Hunminjeongeum</em> (1446), <em>The Story of Hong Gildong</em> (Heo Gyun), <em>Chunhyangjeon</em>, poet <strong>Kim Sowol</strong> (d. 1934 — <em>Azaleas</em>), resistance poet <strong>Yun Dong-ju</strong> (d. 1945 — <em>Sky, Wind, Star and Poem</em>), Yi Sang (d. 1937).<br/><strong>Modern &amp; Copyrighted:</strong> <strong>Han Kang</strong> (2024 Nobel Laureate — <em>The Vegetarian</em>, <em>Human Acts</em>), Park Kyong-ni (<em>Toji / The Land</em>), Hwang Sok-yong, Shin Kyung-sook, Cho Nam-joo (<em>Kim Jiyoung, Born 1982</em>), Bora Chung.' },
          ])}
        </div>

        ${furtherReadingCard([
          { title: 'W3C KLREQ — Requirements for Hangul Text Layout and Typography', desc: 'Official W3C specification for Korean line-breaking, punctuation, spacing, and EPUB 3 typography.', url: 'https://www.w3.org/TR/klreq/' },
          { title: 'Literature Translation Institute of Korea (LTI Korea)', desc: 'Grant programmes, Korean literary canon profiles, and translator directories for international publishers.', url: 'https://www.ltikorea.or.kr/en/main.do' },
          { title: 'National Institute of Korean Language — Revised Romanization Guide', desc: 'Official Romanization rules for Korean personal names, cities, islands, and cultural terms.', url: 'https://www.korean.go.kr/front_eng/roman/roman_01.do' },
          { title: 'UNESCO Memory of the World — Jikji (1377) &amp; Hunminjeongeum (1446)', desc: 'Primary historical documentation of Korea’s movable metal type and Hangeul alphabet milestones.', url: 'https://www.unesco.org/en/memory-world' },
        ])}
      `;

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
          ${callout('note', '2015 Publishing Memory — Ralph Williams’s Harry Evans Trilogy (New Zealand)', 'Back in 2015 while training under <strong>The Mentor</strong>, one of the early e-book projects I worked on was <strong>Ralph Williams’s <em>Harry Evans</em> trilogy</strong> set in New Zealand (including <em>A Flash in the Pan</em>, Quoin Press, Christchurch), which featured authentic Māori words scattered through the Kiwi dialogue and landscape descriptions. Handling those terms respectfully — preserving exact spelling, macrons, and clean italics/language tags — sparked an early appreciation for minority and indigenous orthographies in digital books!')}
          ${kvList([
            { title: 'Writing System — 15 Phonemes &amp; Crucial Macrons (<em>Tohutō</em>)', badge: 'a e i o u · ā ē ī ō ū', badgeClass: 'clean', body: '<strong>Vowels (5 short + 5 long):</strong> <code>a, e, i, o, u</code> and macronised <code>ā, ē, ī, ō, ū</code> (pronounced with pure Continental/Latin vowel values, never English diphthongs!).<br/><strong>Consonants (10):</strong> <code>h, k, m, n, ng</code> (/ŋ/ as in <em>si<strong>ng</strong>er</em>, even word-initially as in <em>ngā</em>!), <code>p, r</code> (rolled/tapped), <code>t, w, wh</code> (/f/ in most dialects).<br/><strong>Why Macrons Are Non-Negotiable:</strong> Vowel length completely changes meaning: <code>keke</code> (cake) vs. <code>kēkē</code> (armpit), <code>kaka</code> (garment) vs. <code>kākā</code> (native parrot), <code>mata</code> (face) vs. <code>māta</code> (cold/raw). Never strip macrons to plain ASCII when setting EPUBs!' },
            { title: 'Compound Richness &amp; Polysynthetic Comparison', badge: 'Agglutinative / Compounding Depth', body: 'Like many indigenous and tribal languages famed for polysynthetic word-building (such as Inuktitut, Mohawk, Cree, or Navajo), Te Reo Māori packs rich narratives and abstract concepts into multi-part compounds using productive affixes (especially causative <code>whaka-</code>, nominaliser <code>-tanga</code>, and reduplication) — e.g. <code>whakawhanaungatanga</code> (building kinship/relationships), <code>kaitiakitanga</code> (environmental guardianship), and the world-famous 85-letter Hawke’s Bay hill name <code>Taumatawhakatangihangakoauauotamateaturipukakapikimaungahoronukupokaiwhenuakitanatahu</code>! (Linguistically, Māori is classified as an analytic/isolating Polynesian language whose layered compounding &amp; affixation create remarkably expressive long words.)' },
            { title: 'Romanisation History &amp; Early Missionary Printing (1815–1868)', badge: 'Oral → Ultra-High Literacy in 25 Years', badgeClass: 'clean', body: 'Before 1815, Te Reo Māori was purely oral (preserved in <em>whakapapa</em>, <em>waiata</em>, and <em>karakia</em>). Following the wider tradition of early European &amp; Portuguese Jesuit missionaries who pioneered phonetic Latin-alphabet romanisations across Asia and the Pacific (using Continental pure vowel values rather than English spelling chaos), CMS missionary <strong>Thomas Kendall</strong> published <em>A Korao no New Zealand</em> (1815) and worked with Cambridge orientalist <strong>Prof. Samuel Lee</strong> alongside Ngāpuhi chiefs <strong>Hongi Hika</strong> and <strong>Waikato</strong> in <strong>1820</strong> to codify the clean 15-letter Māori alphabet.<br/><strong>First Māori Bible (<em>Te Paipera Tapu</em>):</strong> Early Scripture portions were printed in Sydney (1827). Printer <strong>William Colenso</strong> landed a Stanhope press at Paihia in 1834, printing Ephesians &amp; Philippians in 1835 (the first book printed in New Zealand!) and <strong>William Williams’s</strong> complete New Testament (<em>Ko te Kawenata Hou</em>) in <strong>1837</strong>. <strong>Robert Maunsell</strong> completed the Old Testament, producing the unified full Bible — <strong><em>Te Paipera Tapu</em></strong> — in <strong>1868</strong> (revised 1889, 1925, 1952). By 1840, Māori literacy rates rivalled or exceeded working-class Britain!' },
            { title: 'Kindle / KDP, POD &amp; EPUB 3 Support for <code>xml:lang="mi"</code>', badge: 'Macron Font Embedding Required!', badgeClass: 'warn', body: '<strong>Amazon KDP:</strong> Full Māori-language books are not yet a primary KDP storefront language, so bilingual or NZ-English books containing Māori terms should declare primary metadata <code>en-NZ</code> (or <code>en</code>) while tagging Māori words/passages inline with <code>&lt;span xml:lang="mi"&gt;whānau&lt;/span&gt;</code>. <strong>Kobo, Apple Books, Google Play &amp; Direct EPUB</strong> handle <code>mi</code> cleanly.<br/><strong>Font Safety:</strong> Older e-ink readers sometimes lack precomposed <code>ā ē ī ō ū</code> glyphs in fallback fonts — always embed a full Latin-Extended-A SIL OFL font such as Studio’s bundled <strong>Literata, Charis SIL, Garamontio, or Libertinus Serif</strong>! Studio’s offline dictionary &amp; spellchecker are now pre-seeded with 75+ core Te Reo Māori words (both macron and ASCII forms).' },
          ])}
        </div>

        ${furtherReadingCard([
          { title: 'Te Aka Māori Dictionary (maoridictionary.co.nz)', desc: 'The authoritative online Te Reo Māori–English dictionary with audio pronunciation and macron verification.', url: 'https://maoridictionary.co.nz/' },
          { title: 'Te Paipera Tapu — Historical Māori Bible Editions (Bible Society NZ)', desc: 'History of William Williams’s 1837 New Testament, Robert Maunsell’s 1868 full Bible, and modern editions.', url: 'https://biblesociety.org.nz/' },
          { title: 'Te Taura Whiri i te Reo Māori (Māori Language Commission)', desc: 'Official orthography guidelines (including tohutō/macron conventions) established under the Māori Language Act 1987.', url: 'https://www.tetaurawhiri.govt.nz/' },
          { title: 'NZETC (New Zealand Electronic Text Collection)', desc: 'Rich Victoria University of Wellington digital archive of historic New Zealand &amp; Māori texts.', url: 'https://ndhadeliver.natlib.govt.nz/' },
        ])}
      `;

    default:
      return null;
  }
}
