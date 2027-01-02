// Bible Origins, Tanakh vs. Old Testament Ordering, Notable Translations, Why WEB, & 66-Book Synopsis
// Zero <table> tags — pure accessible card & kvList layout.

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

export function renderBibleGuideSection(secId, helpers) {
  if (secId !== 'bible-guide') return null;
  const { callout, kvList, docFigure } = helpers;

  return `
    <div class="mini-card help-card">
      <div class="mini-card-head">
        <h3 style="margin:0">📜 Where the Bible Comes From — Manuscripts, Languages &amp; Canon</h3>
        <span class="lib-val-pill clean">66 Protestant · 73 Catholic · 76+ Orthodox · 81 Ethiopian</span>
      </div>
      <p class="help-p">The word <strong>Bible</strong> comes from Ancient Greek <em>τὰ βιβλία</em> (<em>ta biblía</em> — literally <strong>“the books”</strong>, a library of scrolls bound into one codex). Composed over roughly <strong>1,500 years</strong> by around <strong>40 authors</strong> (shepherds, kings, fishermen, tax collectors, prophets, doctors, and scholars) across Asia, Africa, and Europe, it was originally written in three languages: <strong>Biblical Hebrew</strong> (most of the Old Testament), <strong>Aramaic</strong> (parts of Daniel and Ezra), and <strong>Koine Greek</strong> (all 27 New Testament books, plus the pre-Christian Greek Septuagint).</p>
      ${docFigure?.('assets/docs/Gutenberg_Bible_Lenox.jpg', 'Gutenberg Bible (Lenox Copy, New York Public Library)', 'Johannes Gutenberg’s 42-line Latin Vulgate Bible (Mainz, c. 1455 — Lenox Copy, New York Public Library): the dawn of European movable-type bookmaking and the direct ancestor of every modern book and e-book.', 'Author: NYCWanderer (Kevin Eng) · Source: Wikimedia Commons (File:Gutenberg Bible, Lenox Copy, New York Public Library, 2009. Pic 01.jpg) · Licence: CC BY-SA 2.0.', true, '240px') || ''}
      ${kvList([
        { title: 'Dead Sea Scrolls (Qumran, c. 250 BC – AD 68)', badge: '1,000-Year Leap Back', badgeClass: 'clean', body: 'Discovered in caves beside the Dead Sea starting in 1947, containing fragments of every Hebrew Bible book except Esther — including the complete <strong>Great Isaiah Scroll</strong> (c. 125 BC), demonstrating remarkable textual continuity with medieval Masoretic manuscripts over a millennium later.' },
        { title: 'Septuagint (LXX, Alexandria, c. 250 – 132 BC)', badge: 'Greek Old Testament', body: 'Translated into Koine Greek for Greek-speaking Jews in Alexandria (traditionally attributed to 70/72 scholars). The LXX became the primary Scripture quoted by New Testament authors and shaped the Christian Old Testament book order.' },
        { title: 'Masoretic Text (MT · Aleppo c. AD 920 &amp; Leningrad AD 1008)', badge: 'Standard Hebrew Text', badgeClass: 'clean', body: 'Meticulously copied and vowel-pointed (<em>niqqud</em>) by Jewish scholar-scribes (the Masoretes) in Tiberias and Babylon with mathematical letter/word checksums (<em>Masorah</em>) to guard against copying errors.' },
        { title: 'New Testament Papyri &amp; Great Uncial Codices (AD 125 – 400)', badge: '5,800+ Greek MSS', body: 'From tiny early papyrus scraps like <strong>Papyrus P52</strong> (John 18, c. AD 125, held at the John Rylands Library in Manchester!) and the Chester Beatty / Bodmer papyri to complete 4th-century parchment Bibles — <strong>Codex Sinaiticus</strong> (British Library) and <strong>Codex Vaticanus</strong>.' },
        { title: 'Deuterocanon / Apocrypha &amp; Canon Traditions', badge: '66 vs. 73 vs. 81', body: '<strong>Hebrew Tanakh / Protestant OT:</strong> 39 books (24 Hebrew scrolls). <strong>Catholic Canon (73 books):</strong> adds 7 Deuterocanonical books from the LXX (Tobit, Judith, 1–2 Maccabees, Wisdom of Solomon, Sirach/Ecclesiasticus, Baruch) plus Greek additions to Esther &amp; Daniel. <strong>Eastern Orthodox:</strong> ~76–79 books (adds 1 Esdras, 3 Maccabees, Psalm 151, Prayer of Manasseh). <strong>Ethiopian Orthodox Tewahedo:</strong> 81 books (uniquely includes <em>1 Enoch</em> and <em>Jubilees</em>!).' },
      ])}
    </div>

    <div class="mini-card help-card">
      <h3>Ordering of the Tanakh (Hebrew Bible) vs. the Christian Old Testament</h3>
      <p class="help-p">The <strong>Jewish Tanakh</strong> and the <strong>Protestant Old Testament</strong> contain the <em>exact same text</em> — yet they arrange the books in a deliberately different theological arc (and count 24 scrolls in Hebrew vs. 39 individual books in English because Samuel, Kings, Chronicles, Ezra–Nehemiah, and the 12 Minor Prophets were each kept on single scrolls):</p>
      ${kvList([
        { title: 'Jewish Tanakh Order (<em>TaNaKh</em> = Torah · Nevi’im · Ketuvim · 24 Scrolls)', badge: 'Ends With Return to Jerusalem!', badgeClass: 'clean', body: '<strong>1. Torah (Law — 5):</strong> Genesis, Exodus, Leviticus, Numbers, Deuteronomy.<br/><strong>2. Nevi’im (Prophets — 8 scrolls):</strong> <em>Former Prophets:</em> Joshua, Judges, Samuel, Kings; <em>Latter Prophets:</em> Isaiah, Jeremiah, Ezekiel, The Twelve (<em>Trei Asar</em>).<br/><strong>3. Ketuvim (Writings — 11 scrolls):</strong> Psalms, Proverbs, Job, the Five <em>Megillot</em> (Song of Songs, Ruth, Lamentations, Ecclesiastes, Esther), Daniel, Ezra–Nehemiah, and <strong>Chronicles last!</strong><br/><em>Why it matters:</em> Ending on <strong>2 Chronicles 36:23</strong> (King Cyrus’s decree: <em>“Let him go up!”</em>) closes the Hebrew Bible on an enduring call to return to Jerusalem and rebuild.' },
        { title: 'Christian Old Testament Order (Following the Greek Septuagint · 39 Books)', badge: 'Ends With Malachi → Gospels!', badgeClass: 'clean', body: '<strong>1. Law / Pentateuch (5):</strong> Genesis – Deuteronomy.<br/><strong>2. History (12):</strong> Joshua, Judges, Ruth, 1–2 Samuel, 1–2 Kings, 1–2 Chronicles, Ezra, Nehemiah, Esther.<br/><strong>3. Poetry &amp; Wisdom (5):</strong> Job, Psalms, Proverbs, Ecclesiastes, Song of Solomon.<br/><strong>4. Major Prophets (5):</strong> Isaiah, Jeremiah, Lamentations, Ezekiel, Daniel.<br/><strong>5. Minor Prophets (12):</strong> Hosea through <strong>Malachi last!</strong><br/><em>Why it matters:</em> Placing the Prophets at the end means <strong>Malachi 4:5–6</strong> (promising the coming of Elijah before the Day of the Lord) flows directly into <strong>Matthew</strong> and John the Baptist!' },
      ])}
    </div>

    <div class="mini-card help-card">
      <h3>Why Ebookbuild Studio Uses the World English Bible (WEB) — &amp; Origins of Notable Translations</h3>
      ${callout('best', 'Why the World English Bible (WEB)?', '• <strong>100% Public Domain (Zero Copyright Strings):</strong> Modern commercial Bibles (NIV, ESV, NLT, NKJV) restrict publishers to ~250–500 quoted verses and forbid bundling full text in software. Even the 1611 KJV remains under UK Crown Copyright (Letters Patent) inside the United Kingdom! The <strong>World English Bible (WEB)</strong>, led by Michael Paul Johnson since 1997, is explicitly dedicated to the <strong>Public Domain worldwide</strong> — free to quote, typeset, embed, and publish commercially forever.<br/>• <strong>Modern Dignity + Scholarly Lineage:</strong> Updated directly from the rock-solid 1901 <strong>American Standard Version (ASV)</strong> (replacing archaic <em>thee/thou/eth</em> with crisp modern English while keeping literary rhythm), cross-checked against the Greek Majority Text &amp; Hebrew Biblia Hebraica, and available in both US and <strong>British English (WEBBE)</strong> plus Deuterocanon!<br/>• <strong>Honourable Modern PD Companion:</strong> The <strong>Berean Standard Bible (BSB, 2023)</strong> was also generously released into the <strong>CC0 Public Domain</strong> — making WEB + BSB an unbeatable free pair for Motley Press editorial citations!')}
      ${kvList([
        { title: 'Latin Vulgate (AD 382 – 405 · St Jerome)', badge: '1,000-Year Standard', body: 'Commissioned by Pope Damasus I, Jerome settled in Bethlehem and translated directly from Hebrew and Greek into clear everyday Latin (<em>versio vulgata</em>) — shaping Western theology, art, and European literature for a millennium.' },
        { title: 'Wycliffe Bible (1382 – 1395)', badge: 'First Complete English Bible', body: 'Hand-copied in Middle English from the Latin Vulgate by Oxford theologian John Wycliffe and his Lollard associates (notably John Purvey) — predating Gutenberg’s printing press by half a century.' },
        { title: 'Luther Bible (1522 NT · 1534 Full)', badge: 'Forged Modern German', body: 'Translated by Martin Luther (beginning in hiding at Wartburg Castle) from Erasmus’s Greek NT and the Hebrew OT; its vivid idiomatic power effectively standardised modern High German.' },
        { title: 'Tyndale Bible (1526 NT · 1530–35 OT)', badge: 'Father of the English Bible', badgeClass: 'clean', body: 'William Tyndale printed the first English Bible translated directly from original Greek and Hebrew (smuggled into England from Worms/Antwerp; executed in 1536). Roughly <strong>80%+</strong> of Tyndale’s wording passed directly into the 1611 KJV — giving English phrases like <em>“let there be light”</em>, <em>“salt of the earth”</em>, and <em>“powers that be”</em>!' },
        { title: 'Coverdale (1535), Great Bible (1539) &amp; Geneva Bible (1560)', badge: 'First Verse Numbers', body: 'Miles Coverdale completed the first printed full English Bible (1535). The <strong>Geneva Bible (1560)</strong> — produced by Protestant exiles in Switzerland — introduced chapter-and-verse numbering, Roman type, and marginal notes; it was the Bible of William Shakespeare, John Bunyan, and the <em>Mayflower</em> Pilgrims.' },
        { title: 'King James Version / Authorised Version (1611)', badge: 'Literary Monument', badgeClass: 'clean', body: 'Commissioned by King James I at the 1604 Hampton Court Conference and crafted by 47 scholars in six panels (Oxford, Cambridge, Westminster) to be read aloud with unmatched acoustic majesty. <em>Note:</em> Public domain outside the UK, but protected inside the UK by Crown Letters Patent (Cambridge University Press).' },
        { title: 'Douay–Rheims (1582 NT · 1609–10 OT · Rev. Challoner 1749–52)', badge: 'Historic Catholic English', body: 'Translated by English Catholic exiles in France (Reims &amp; Douai) from the Latin Vulgate; Bishop Richard Challoner’s 1750 revision remained the English Catholic standard until the mid-20th century.' },
        { title: 'Modern Family Tree: ERV (1885) → ASV (1901) → RSV / NASB / ESV / NRSV / WEB', badge: 'Formal Equivalence', body: 'Incorporating newly discovered ancient manuscripts (Sinaiticus, Vaticanus, Dead Sea Scrolls), the British Revised Version (1885) and American Standard Version (1901) spawned the modern literal family: <strong>RSV (1952)</strong>, <strong>NASB (1971/2020)</strong>, <strong>NRSV (1989/ue)</strong>, <strong>ESV (2001)</strong>, and the Public Domain <strong>WEB</strong>.' },
        { title: 'CSB — Christian Standard Bible (2017 · Rev. 2020)', badge: 'Optimal Equivalence · Holman', badgeClass: 'clean', body: 'Published by <strong>Holman Bible Publishers</strong> (Nashville, TN) as a comprehensive revision of the 2004 <em>Holman Christian Standard Bible (HCSB)</em> by over 100 scholars across 17 denominations. Built around an <strong>Optimal Equivalence</strong> philosophy — keeping strict fidelity to original Hebrew, Aramaic, and Greek wherever clear while switching to natural modern idiom where literal syntax would obscure meaning (widely used in study Bibles, church liturgy, and commentaries; copyrighted with up to 1,000 verses free quotation if &lt;50% of the work).' },
        { title: 'Thought-for-Thought &amp; Landmark Vernacular Bibles', badge: 'NIV · NLT · BSB · Global', body: '<strong>NIV (1978/2011)</strong> balances readability and fidelity; <strong>NLT (1996)</strong> aims for natural modern clarity; <strong>BSB (2023)</strong> offers crisp modern scholarship in the Public Domain. Globally, Bible translation drove national literacy everywhere — from Sweden’s <strong>Gustav Vasa Bible (1541)</strong> and Denmark–Norway’s <strong>Christian III Bible (1550)</strong> (see the <strong>Nordic Bible Museum</strong> in Oslo!) to Welsh <strong>William Morgan (1588)</strong>, Māori <strong><em>Te Paipera Tapu</em> (1837/1868)</strong>, and Esperanto <strong><em>La Sankta Biblio</em> (1926)</strong>.' },
      ])}
    </div>

    <div class="mini-card help-card">
      <h3>Old Testament — Short Synopsis of All 39 Books</h3>
      <h4 style="margin:10px 0 6px;font-size:12.5px;color:var(--accent)">1. Pentateuch / Torah (5 Books)</h4>
      ${kvList([
        { title: 'Genesis', body: 'Creation, the Fall, Noah’s Flood, Babel, and the covenant patriarchs Abraham, Isaac, Jacob (Israel), and Joseph in Egypt.' },
        { title: 'Exodus', body: 'Israel’s liberation from Egyptian slavery under Moses, the Plagues, Passover, crossing the Red Sea, Ten Commandments at Sinai, and the Tabernacle.' },
        { title: 'Leviticus', body: 'Holiness code, sacrificial worship, priesthood of Aaron, Day of Atonement (Yom Kippur), and ethical laws (“love your neighbour as yourself”).' },
        { title: 'Numbers', body: 'Two desert censuses and Israel’s forty years of wilderness wandering from Mount Sinai to the plains of Moab overlooking Canaan.' },
        { title: 'Deuteronomy', body: 'Moses’s three farewell speeches renewing the covenant (including the <em>Shema</em>, Deut 6:4) before his death on Mount Nebo.' },
      ], true)}

      <h4 style="margin:12px 0 6px;font-size:12.5px;color:var(--accent)">2. Historical Books (12 Books)</h4>
      ${kvList([
        { title: 'Joshua', body: 'Crossing the Jordan, the fall of Jericho, conquest and tribal allotment of the Promised Land.' },
        { title: 'Judges', body: 'Recurring cycles of apostasy, oppression, and rescue through charismatic deliverers (Deborah, Gideon, Jephthah, Samson).' },
        { title: 'Ruth', body: 'Intimate famine-era story of Moabite loyalty (<em>“where you go I will go”</em>), Boaz the kinsman-redeemer, and King David’s ancestry.' },
        { title: '1 Samuel', body: 'Transition from judges to monarchy: prophet Samuel, tragic first King Saul, and young David defeating Goliath.' },
        { title: '2 Samuel', body: 'King David’s reign over united Israel, capture of Jerusalem, Davidic covenant, Bathsheba crisis, and Absalom’s rebellion.' },
        { title: '1 Kings', body: 'Solomon’s wisdom and Temple, the kingdom splitting into northern Israel and southern Judah, and prophet Elijah on Mount Carmel.' },
        { title: '2 Kings', body: 'Prophet Elisha, the fall of northern Israel to Assyria (722 BC), Josiah’s reforms, and Judah’s Babylonian Exile (586 BC).' },
        { title: '1 Chronicles', body: 'Genealogies from Adam to the returnees and a priestly retelling of David’s reign and Temple preparations.' },
        { title: '2 Chronicles', body: 'Solomon’s Temple, the kings of Judah, exile to Babylon, and Cyrus’s closing decree allowing return (538 BC).' },
        { title: 'Ezra', body: 'Return of exiles under Zerubbabel, rebuilding the Second Temple, and scribe Ezra’s spiritual renewal.' },
        { title: 'Nehemiah', body: 'Cupbearer Nehemiah’s return to rebuild Jerusalem’s shattered walls in 52 days despite fierce opposition.' },
        { title: 'Esther', body: 'Queen Esther and Mordecai thwarting Haman’s genocidal plot in Persia — the origin of Purim (notably never naming God explicitly).' },
      ], true)}

      <h4 style="margin:12px 0 6px;font-size:12.5px;color:var(--accent)">3. Poetry &amp; Wisdom Literature (5 Books)</h4>
      ${kvList([
        { title: 'Job', body: 'Profound poetic drama wrestling with innocent suffering, friends’ flawed theology, and God’s voice from the whirlwind.' },
        { title: 'Psalms', body: 'Israel’s 150-poem hymnal of praise, lament, thanksgiving, royal songs, and pilgrimage (many attributed to David).' },
        { title: 'Proverbs', body: 'Practical wisdom sayings contrasting Lady Wisdom and Folly for everyday speech, family, justice, and work.' },
        { title: 'Ecclesiastes', body: '“The Preacher” (<em>Qoheleth</em>) meditating on life’s fleeting vapour (<em>hevel</em>) “under the sun” and revering God.' },
        { title: 'Song of Solomon', body: 'Lyrical Hebrew love poetry celebrating romantic devotion between bride and bridegroom.' },
      ], true)}

      <h4 style="margin:12px 0 6px;font-size:12.5px;color:var(--accent)">4. Major Prophets (5 Books)</h4>
      ${kvList([
        { title: 'Isaiah', body: 'Towering visions of holiness, judgement on nations, comfort for exiles, and the Messianic Suffering Servant (Ch. 53).' },
        { title: 'Jeremiah', body: 'The “weeping prophet” warning Jerusalem before Babylon’s siege and promising a New Covenant written on the heart (Ch. 31).' },
        { title: 'Lamentations', body: 'Five acrostic funeral dirges mourning the 586 BC destruction of Jerusalem yet affirming “great is your faithfulness.”' },
        { title: 'Ezekiel', body: 'Priest-prophet in Babylon seeing the fiery chariot-throne, Valley of Dry Bones (Ch. 37), and a visionary restored Temple.' },
        { title: 'Daniel', body: 'Court tales of faithfulness in Babylon (fiery furnace, lions’ den) paired with apocalyptic visions of rising/falling empires.' },
      ], true)}

      <h4 style="margin:12px 0 6px;font-size:12.5px;color:var(--accent)">5. Minor Prophets / The Twelve (12 Books)</h4>
      ${kvList([
        { title: 'Hosea', body: 'Hosea’s rocky marriage to Gomer dramatising God’s relentless covenant love for unfaithful Israel.' },
        { title: 'Joel', body: 'A devastating locust plague foreshadowing the Day of the Lord and the outpouring of the Spirit on all people.' },
        { title: 'Amos', body: 'Judean shepherd-prophet thundering for social justice (“let justice roll down like waters”) against wealthy northern Israel.' },
        { title: 'Obadiah', body: 'Shortest OT book (21 verses): oracle of judgement on Edom for gloating over Jerusalem’s fall.' },
        { title: 'Jonah', body: 'Reluctant prophet swallowed by a great fish, sent to preach repentance to enemy Nineveh, learning God’s mercy reaches outsiders.' },
        { title: 'Micah', body: 'Indicts corrupt leaders, foretells Bethlehem as ruler’s birthplace (5:2), and distils faith: act justly, love mercy, walk humbly (6:8).' },
        { title: 'Nahum', body: 'Vivid poetic oracle announcing the coming downfall of brutal imperial Nineveh (Assyria).' },
        { title: 'Habakkuk', body: 'Prophet’s candid dialogue questioning why God lets wicked Babylon prosper — answered by “the righteous shall live by faith.”' },
        { title: 'Zephaniah', body: 'Stern warning of the approaching Day of the Lord concluding with God rejoicing over a restored remnant in song.' },
        { title: 'Haggai', body: 'Four concise dated messages (520 BC) urging returned exiles to finish rebuilding the neglected Temple.' },
        { title: 'Zechariah', body: 'Eight symbolic night visions encouraging Temple rebuilders plus Messianic prophecies (humble king on a donkey, 9:9).' },
        { title: 'Malachi', body: 'Post-exilic courtroom dialogues confronting half-hearted worship and promising a messenger/Elijah before the Lord’s coming.' },
      ], true)}
    </div>

    <div class="mini-card help-card">
      <h3>New Testament — Short Synopsis of All 27 Books (+ Core Deuterocanon)</h3>
      <h4 style="margin:10px 0 6px;font-size:12.5px;color:var(--accent)">1. The Four Gospels &amp; Acts (5 Books)</h4>
      ${kvList([
        { title: 'Matthew', body: 'Presents Jesus as the promised Jewish Messiah and New Moses, structured around five major discourses (incl. the Sermon on the Mount).' },
        { title: 'Mark', body: 'Fast-paced, vivid earliest Gospel (“immediately!”) centred on Jesus’s deeds of power and the paradox of the Cross.' },
        { title: 'Luke', body: 'Carefully researched historical account by physician Luke highlighting compassion for outsiders, women, and the poor (Good Samaritan, Prodigal Son).' },
        { title: 'John', body: 'Theological Gospel opening “In the beginning was the Word (<em>Logos</em>)” built around seven signs and seven “I Am” declarations.' },
        { title: 'Acts of the Apostles', body: 'Luke’s sequel tracing Pentecost, the birth of the Church in Jerusalem, and Paul’s missionary journeys to Rome.' },
      ], true)}

      <h4 style="margin:12px 0 6px;font-size:12.5px;color:var(--accent)">2. Pauline Epistles (13 Letters)</h4>
      ${kvList([
        { title: 'Romans', body: 'Paul’s magisterial theological synthesis on universal sin, justification by faith, life in the Spirit, Israel’s destiny, and Christian ethics.' },
        { title: '1 Corinthians', body: 'Pastoral remedies for a fractured Greek port church — divisions, marriage, spiritual gifts, the Love chapter (Ch. 13), and Resurrection (Ch. 15).' },
        { title: '2 Corinthians', body: 'Paul’s most personal letter defending his apostolic ministry and teaching that divine strength is perfected in human weakness.' },
        { title: 'Galatians', body: 'Fiery defence of Christian freedom and grace against legalism (including “whatever a man sows, he will also reap”, 6:7–8!).' },
        { title: 'Ephesians', body: 'Lofty vision of cosmic unity in Christ, salvation by grace, household harmony, and the Armour of God (Ch. 6).' },
        { title: 'Philippians', body: 'Warm “letter of joy” written from Roman imprisonment featuring the early Christ-hymn of humility (2:5–11).' },
        { title: 'Colossians', body: 'Exalts the supremacy of Christ over all cosmic powers and warns against hollow speculative philosophies.' },
        { title: '1 Thessalonians', body: 'One of the earliest NT writings: encouraging a young Macedonian church amid persecution and clarifying Christ’s return.' },
        { title: '2 Thessalonians', body: 'Steadies believers shaken by false rumours that the Day of the Lord had already arrived, urging steady daily work.' },
        { title: '1 Timothy', body: 'Pastoral instructions to Timothy in Ephesus on sound doctrine, public worship, and qualifications for church elders and deacons.' },
        { title: '2 Timothy', body: 'Paul’s poignant final testament from a Roman dungeon passing the torch (“I have fought the good fight, I have finished the race”).' },
        { title: 'Titus', body: 'Practical guidance for organising churches on Crete and adorning sound teaching with visible good works.' },
        { title: 'Philemon', body: 'Brief, masterfully diplomatic personal note urging a Christian master to welcome back runaway slave Onesimus as a beloved brother.' },
      ], true)}

      <h4 style="margin:12px 0 6px;font-size:12.5px;color:var(--accent)">3. General Epistles &amp; Revelation (9 Books)</h4>
      ${kvList([
        { title: 'Hebrews', body: 'Eloquent homily showing Jesus as superior to angels, Moses, and Levitical sacrifices, capped by the Hall of Faith (Ch. 11).' },
        { title: 'James', body: 'Punchy wisdom letter (“Proverbs of the NT”) insisting genuine faith shows itself in taming the tongue and caring for the vulnerable.' },
        { title: '1 Peter', body: 'Strengthens scattered Anatolian believers facing social hostility to live honourably as “living stones” and strangers in the world.' },
        { title: '2 Peter', body: 'Final warning against false teachers and scoffers doubting Christ’s promised return.' },
        { title: '1 John', body: 'Meditates on light, love, truth, and assurance (“God is love”) countering early denials of Christ’s real humanity.' },
        { title: '2 John', body: 'Compact postcard urging a “chosen lady” (church) to walk in truth and love while refusing deceptive teachers.' },
        { title: '3 John', body: 'Personal letter commending hospitable Gaius and confronting power-hungry local leader Diotrephes.' },
        { title: 'Jude', body: 'Urgent single-chapter call to “contend earnestly for the faith” (uniquely quoting 1 Enoch!).' },
        { title: 'Revelation', body: 'John’s apocalyptic vision from Patmos: seven letters to Asian churches, cosmic throne-room worship, defeat of evil, and New Heaven &amp; New Earth.' },
      ], true)}

      <h4 style="margin:12px 0 6px;font-size:12.5px;color:var(--accent)">4. Core Deuterocanonical / Apocryphal Books (Catholic &amp; Orthodox Canons + WEB Apocrypha)</h4>
      ${kvList([
        { title: 'Tobit &amp; Judith', body: '<strong>Tobit:</strong> Righteous exile Tobit, his son Tobias, and archangel Raphael. <strong>Judith:</strong> Brave widow Judith saving Israel from Assyrian general Holofernes.' },
        { title: 'Wisdom of Solomon &amp; Sirach (Ecclesiasticus)', body: '<strong>Wisdom:</strong> Hellenistic-Jewish praise of divine Wisdom. <strong>Sirach:</strong> Ben Sira’s rich 51-chapter treasury of practical ethics (c. 180 BC).' },
        { title: 'Baruch &amp; 1–2 Maccabees', body: '<strong>Baruch:</strong> Penitential prayers attributed to Jeremiah’s scribe. <strong>1–2 Maccabees:</strong> Historical accounts of the 167–160 BC Maccabean revolt and the origin of Hanukkah.' },
      ], true)}
    </div>

    ${furtherReadingCard([
      { title: 'World English Bible Official Site (worldenglish.bible)', desc: 'Full Public Domain downloads, US/British editions (WEBBE), and Apocrypha.', url: 'https://worldenglish.bible/' },
      { title: 'Berean Standard Bible (berean.bible — CC0 Public Domain)', desc: 'Modern scholarly English translation freely dedicated to the Public Domain.', url: 'https://berean.bible/' },
      { title: 'Nordic Bible Museum (Nordisk Bibelmuseum, Oslo)', desc: 'Europe’s northernmost dedicated Bible museum housing 6,000+ historic editions.', url: 'https://nobimu.no/en/' },
      { title: 'The Digital Dead Sea Scrolls (Israel Museum, Jerusalem)', desc: 'High-resolution interactive scans of the Great Isaiah Scroll and Qumran manuscripts.', url: 'https://dss.collections.imj.org.il/' },
    ])}
  `;
}
