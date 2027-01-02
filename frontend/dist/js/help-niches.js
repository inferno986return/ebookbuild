// Dedicated Deep Publishing Niche Pages (100% table-free, list-first)
// Imported by help-center.js so every niche has its own full-depth chapter + Publisher Profiles list.

export function renderExtraNicheSection(id, { kvList, callout, docFigure } = {}) {
  switch (id) {
    case 'niche-classics':
      return `
        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">Niche: Literary Classics, Bilingual &amp; Archival Restorations</h3>
            <span class="lib-val-pill clean">Motley Press Core Niche</span>
          </div>
          <p class="help-p">Restoring forgotten novels, short-story collections, letters, essays, and bilingual parallel editions (such as English/Esperanto editions of Edith Alleyne Sinnotte’s <em>Lilio</em> or Virginia Moriconi’s stories) is one of the highest-prestige niches in independent publishing. Readers despise sloppy, uncorrected Project Gutenberg OCR dumps — and happily pay £6–£18 for editions featuring real archival scholarship, verified punctuation, working popup footnotes, and timeless house typography.</p>
          ${callout('best', 'How to Beat Free Public-Domain Clones (Value-Add Moat)', 'Never republish raw text alone! Differentiate every edition with: (1) a researched biographical &amp; historical <strong>Introduction / About the Author</strong> with verified <code>archive.org</code> / <code>archive.ph</code> primary newspaper citations, (2) restored <strong>Unicode NFC diacritics</strong>, curly quotes, proper ligatures, and em-dashes, (3) <strong>clickable EPUB 3 popup notes</strong>, (4) clean <strong>5×8″ print + DRM-free EPUB</strong> parity, and (5) an honest colophon &amp; distinctive uniform series cover grid.')}
        </div>
        <div class="mini-card help-card">
          <h3>Editorial Craft, Rights Verification &amp; Distribution Playbook</h3>
          ${kvList([
            { title: 'Public Domain Territory Verification', badge: 'Critical', badgeClass: 'warn', body: 'Check copyright terms per country before setting global rights: UK/EU/Australia = <strong>Life + 70</strong>; US = pre-1931 published works (plus unrenewed pre-1964 works); Canada = Life + 70 (transitional); Mexico = <strong>Life + 100</strong>! Document exact provenance inside <code>metadata.json → copyrightNotes</code>.' },
            { title: 'Bilingual &amp; Parallel Editions', badge: 'Folder Translation Tracking', badgeClass: 'clean', body: 'Keep source and translated chapters in separate project folders (right-click any folder in Studio’s Explorer → <strong>🌐 Mark Folder as Translation</strong> to track word &amp; page counts independently!). Tag every foreign passage with exact <code>xml:lang</code>.' },
            { title: 'Best Channels', body: 'Direct DRM-free website bundles, independent bookshops (via Gardners / IngramSpark), <strong>Google Play Books</strong> (especially for minority/auxiliary languages), Kobo, Apple Books, and university/public library networks (OverDrive/Libby).' },
          ])}
        </div>
        <div class="mini-card help-card">
          <h3>Notable Literary Classics &amp; Boutique Restoration Publisher Profiles</h3>
          ${kvList([
            { title: 'Penguin Classics (Penguin Random House)', badge: 'Global Giant · Part of ~10,000+ Staff Group', body: '<strong>Premises:</strong> Embassy Gardens, London &amp; New York · <strong>Scale:</strong> Hundreds of millions GBP/USD globally across PRH · <strong>Craft Lesson:</strong> Iconic black-spine design (Marber/Romek grid), commissioned academic introductions, and authoritative explanatory notes that became university syllabus defaults.' },
            { title: 'NYRB Classics (New York Review Books)', badge: 'Boutique Literary · ~25–40 Staff', badgeClass: 'clean', body: '<strong>Premises:</strong> Manhattan, New York City · <strong>Scale:</strong> ~$5M–$15M/yr · <strong>Craft Lesson:</strong> Instantly recognisable uniform cover template rescuing overlooked 20th-century world literature — readers subscribe to the imprint itself.' },
            { title: 'Fitzcarraldo Editions', badge: 'Artisan UK Micro-Press · ~5–8 Staff', badgeClass: 'clean', body: '<strong>Premises:</strong> Deptford, South-East London · <strong>Scale:</strong> ~£1M–£3M/yr · <strong>Craft Lesson:</strong> Signature Klein Blue (fiction) / White (essays) covers set in bespoke serif, winning four Nobel laureates with a tiny team.' },
            { title: 'Persephone Books', badge: 'Cult UK Restoration Press · ~6–10 Staff', badgeClass: 'clean', body: '<strong>Premises:</strong> George Street, Bath (formerly Lamb’s Conduit St, London) · <strong>Scale:</strong> ~£1M–£2M/yr · <strong>Craft Lesson:</strong> Dove-grey jackets with period fabric endpapers &amp; matching bookmarks reprinting neglected mid-century women writers — 70%+ direct sales!' },
            { title: 'Pushkin Press &amp; Peirene Press', badge: 'Translated Fiction Specialists · 3–15 Staff', body: '<strong>Premises:</strong> London (Pushkin) &amp; Bath (Peirene) · <strong>Craft Lesson:</strong> Curated European translations in collectible pocket formats with devoted subscription clubs.' },
            { title: 'Motley Press (Ebookbuild Studio Home Imprint)', badge: 'Artisan Micropublisher · 1–3 Staff', badgeClass: 'clean', body: '<strong>Premises:</strong> Independent UK studio · <strong>Focus:</strong> Handcrafted archival restorations, Esperanto/English bilingual editions (<em>Lilio</em>), short-story collections (<em>The Mark of St. Crispin</em>), and zero-bloat EPUB 2/3 + 5×8″ print craft.' },
          ])}
        </div>

        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">📚 Global &amp; Regional Public Domain Repositories — Where to Source &amp; Verify Classics</h3>
            <span class="lib-val-pill clean">Archival Sourcing Playbook</span>
          </div>
          <p class="help-p">Never trust a single unverified OCR dump when restoring a Public Domain classic! Cross-check primary page scans from national libraries against clean proofread editions, and always verify <strong>territory-specific copyright status</strong> (US pre-1931 vs. UK/EU/AU Life+70 vs. Canada transitional Life+50/70).</p>
          ${kvList([
            { title: 'Internet Archive (archive.org) &amp; Open Library', badge: 'Primary Scans + Wayback Machine', badgeClass: 'clean', body: 'The single indispensable archive for micropublishers: millions of high-resolution scanned 19th- and early-20th-century first editions (downloadable JP2/PDF/DJVU for side-by-side proofing), historical periodicals, plus the <strong>Wayback Machine</strong> (<code>web.archive.org</code>) for preserving every cited web reference against link rot.' },
            { title: 'Project Gutenberg (gutenberg.org) &amp; Distributed Proofreaders (pgdp.net)', badge: 'Est. 1971 · 75,000+ US PD Books', badgeClass: 'clean', body: 'The world’s oldest digital library (founded by Michael Hart in 1971). Focused on <strong>United States Public Domain</strong> works proofread page-by-page by volunteers at Distributed Proofreaders. Best used as a baseline text that you verify against original scans and elevate with clean house typography &amp; notes.' },
            { title: 'Wikisource (wikisource.org) &amp; Multilingual Sisters (e.g. Vikifontaro)', badge: 'Scan-Backed Page-by-Page Proofing', badgeClass: 'clean', body: 'Wikimedia’s free source-text library where transcribed pages sit <strong>directly beside the original scanned book leaf</strong> (<code>Index:</code> namespaces) — making it easy to verify dubious punctuation, archaic spellings, footnotes, and multi-language editions (including Esperanto <em>Vikifontaro</em>, French, Italian, and Norwegian Wikisource).' },
            { title: 'Standard Ebooks (standardebooks.org) — The Modern PD Craft Benchmark', badge: 'CC0 · Handcrafted EPUB 3 Gold Standard', badgeClass: 'clean', body: 'Volunteer-run artisanal project producing ultra-clean, typographically immaculate US Public Domain EPUBs with strict semantic HTML5, proper curly quotes, em-dashes, small caps, and high-res classic fine-art covers. Study their Manual of Style &amp; GitHub repos as a masterclass in clean EPUB engineering!' },
            { title: 'LibriVox (librivox.org) — Free Public Domain Audiobooks (CC0)', badge: '100% Public Domain Audio', badgeClass: 'clean', body: 'Global volunteer community recording free, 100% Public Domain (CC0) unabridged audiobooks of classic literature in dozens of languages — invaluable for studying chapter pacing, historical pronunciation, and benchmarking audiobook duration/cost.' },
            { title: 'Region-Specific PD Treasure Troves (Canada, Australia, Europe &amp; Nordics)', badge: 'Watch Territory Split!', badgeClass: 'warn', body: '• <strong>Faded Page (<code>fadedpage.com</code> · Distributed Proofreaders Canada):</strong> Premier Canadian PD archive with rich 20th-century British/Commonwealth/Canadian fiction (verify US/UK status before selling globally!).<br/>• <strong>Project Gutenberg Australia (<code>gutenberg.net.au</code>):</strong> Essential Australian/Commonwealth PD repository (George Orwell, classic detective &amp; Australian novels).<br/>• <strong>Trove (<code>trove.nla.gov.au</code> · National Library of Australia):</strong> Digitised historical Australian newspapers &amp; gazettes (crucial for primary archival biography!).<br/>• <strong>HathiTrust (<code>hathitrust.org</code>):</strong> Academic library consortium scanning millions of university-held PD monographs.<br/>• <strong>Gallica (<code>gallica.bnf.fr</code> · BnF France), Europeana, British Newspaper Archive, Projekt Runeberg (<code>runeberg.org</code> · Nordic/Norwegian/Swedish PD), National Library of Norway (<code>nb.no</code>), Delpher (Dutch), &amp; Biblioteca Virtual Miguel de Cervantes (Spanish).</strong>' },
          ])}
          <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:10px;padding-top:8px;border-top:1px solid var(--border)">
            <button type="button" class="small-btn btn-primary" data-help-url="https://archive.org/">🏛 Internet Archive ↗</button>
            <button type="button" class="small-btn" data-help-url="https://www.gutenberg.org/">📖 Project Gutenberg ↗</button>
            <button type="button" class="small-btn" data-help-url="https://en.wikisource.org/">📜 Wikisource ↗</button>
            <button type="button" class="small-btn" data-help-url="https://standardebooks.org/">✨ Standard Ebooks ↗</button>
            <button type="button" class="small-btn" data-help-url="https://librivox.org/">🎧 LibriVox ↗</button>
            <button type="button" class="small-btn" data-help-url="https://www.fadedpage.com/">🍁 Faded Page (CA) ↗</button>
            <button type="button" class="small-btn" data-help-url="https://gutenberg.net.au/">🦘 Gutenberg AU ↗</button>
            <button type="button" class="small-btn" data-help-url="https://trove.nla.gov.au/">🗞 Trove (NLA) ↗</button>
            <button type="button" class="small-btn" data-help-url="https://gallica.bnf.fr/">🇫🇷 Gallica (BnF) ↗</button>
            <button type="button" class="small-btn" data-help-url="https://runeberg.org/">🇳🇴 Projekt Runeberg ↗</button>
          </div>
        </div>

        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">🎮 The Complete Nintendo DS <em>100 Classic Book Collection</em> List (2008 / 2010)</h3>
            <span class="lib-val-pill clean">All 100 PD Canon Titles</span>
          </div>
          <p class="help-p">Released by Nintendo / Genius Sonority with HarperCollins as <strong><em>100 Classic Book Collection</em></strong> (UK/EU 2008; North America 2010 as <em>100 Classic Books</em> — holding the dual-screen DS sideways like a pocket paperback!), this curated canon remains one of the best ready-made Public Domain checklists for restoration micropublishers. <em>(All 100 titles below are Worldwide Public Domain in their original 18th/19th/early-20th-century texts — always verify translations for foreign works!)</em></p>
          <div class="help-grid-3">
            <div class="help-step-box">
              <strong>1–34 · Austen, Brontës, Dickens &amp; Core British Novels</strong>
              <ol class="help-list" start="1">
                <li><em>Emma</em> — Jane Austen</li>
                <li><em>Mansfield Park</em> — Jane Austen</li>
                <li><em>Northanger Abbey</em> — Jane Austen</li>
                <li><em>Persuasion</em> — Jane Austen</li>
                <li><em>Pride and Prejudice</em> — Jane Austen</li>
                <li><em>Sense and Sensibility</em> — Jane Austen</li>
                <li><em>Jane Eyre</em> — Charlotte Brontë</li>
                <li><em>The Professor</em> — Charlotte Brontë</li>
                <li><em>Shirley</em> — Charlotte Brontë</li>
                <li><em>Villette</em> — Charlotte Brontë</li>
                <li><em>Wuthering Heights</em> — Emily Brontë</li>
                <li><em>Agnes Grey</em> — Anne Brontë</li>
                <li><em>The Tenant of Wildfell Hall</em> — Anne Brontë</li>
                <li><em>Bleak House</em> — Charles Dickens</li>
                <li><em>A Christmas Carol</em> — Charles Dickens</li>
                <li><em>David Copperfield</em> — Charles Dickens</li>
                <li><em>Great Expectations</em> — Charles Dickens</li>
                <li><em>Hard Times</em> — Charles Dickens</li>
                <li><em>Little Dorrit</em> — Charles Dickens</li>
                <li><em>Martin Chuzzlewit</em> — Charles Dickens</li>
                <li><em>Nicholas Nickleby</em> — Charles Dickens</li>
                <li><em>The Old Curiosity Shop</em> — Charles Dickens</li>
                <li><em>Oliver Twist</em> — Charles Dickens</li>
                <li><em>Our Mutual Friend</em> — Charles Dickens</li>
                <li><em>The Pickwick Papers</em> — Charles Dickens</li>
                <li><em>A Tale of Two Cities</em> — Charles Dickens</li>
                <li><em>Middlemarch</em> — George Eliot</li>
                <li><em>The Mill on the Floss</em> — George Eliot</li>
                <li><em>Silas Marner</em> — George Eliot</li>
                <li><em>Adam Bede</em> — George Eliot</li>
                <li><em>Far from the Madding Crowd</em> — Thomas Hardy</li>
                <li><em>Jude the Obscure</em> — Thomas Hardy</li>
                <li><em>The Mayor of Casterbridge</em> — Thomas Hardy</li>
                <li><em>Tess of the d’Urbervilles</em> — Thomas Hardy</li>
              </ol>
            </div>
            <div class="help-step-box">
              <strong>35–67 · Gothic, Detective, Adventure &amp; American Classics</strong>
              <ol class="help-list" start="35">
                <li><em>The Return of the Native</em> — Thomas Hardy</li>
                <li><em>Under the Greenwood Tree</em> — Thomas Hardy</li>
                <li><em>The Woodlanders</em> — Thomas Hardy</li>
                <li><em>The Adventures of Sherlock Holmes</em> — Arthur Conan Doyle</li>
                <li><em>The Case-Book / Memoirs of Sherlock Holmes</em> — Arthur Conan Doyle</li>
                <li><em>The Hound of the Baskervilles</em> — Arthur Conan Doyle</li>
                <li><em>The Sign of the Four</em> — Arthur Conan Doyle</li>
                <li><em>A Study in Scarlet</em> — Arthur Conan Doyle</li>
                <li><em>Dracula</em> — Bram Stoker</li>
                <li><em>Frankenstein</em> — Mary Shelley</li>
                <li><em>Strange Case of Dr Jekyll and Mr Hyde</em> — R. L. Stevenson</li>
                <li><em>Kidnapped</em> — R. L. Stevenson</li>
                <li><em>Treasure Island</em> — R. L. Stevenson</li>
                <li><em>The Picture of Dorian Gray</em> — Oscar Wilde</li>
                <li><em>The Importance of Being Earnest</em> — Oscar Wilde</li>
                <li><em>The Moonstone</em> — Wilkie Collins</li>
                <li><em>The Woman in White</em> — Wilkie Collins</li>
                <li><em>The Thirty-Nine Steps</em> — John Buchan</li>
                <li><em>King Solomon’s Mines</em> — H. Rider Haggard</li>
                <li><em>The Coral Island</em> — R. M. Ballantyne</li>
                <li><em>Robinson Crusoe</em> — Daniel Defoe</li>
                <li><em>Moll Flanders</em> — Daniel Defoe</li>
                <li><em>Gulliver’s Travels</em> — Jonathan Swift</li>
                <li><em>Tom Jones</em> — Henry Fielding</li>
                <li><em>Vanity Fair</em> — William Makepeace Thackeray</li>
                <li><em>Cranford</em> — Elizabeth Gaskell</li>
                <li><em>North and South</em> — Elizabeth Gaskell</li>
                <li><em>Wives and Daughters</em> — Elizabeth Gaskell</li>
                <li><em>Barchester Towers</em> — Anthony Trollope</li>
                <li><em>The Warden</em> — Anthony Trollope</li>
                <li><em>Ivanhoe</em> — Sir Walter Scott</li>
                <li><em>Rob Roy</em> — Sir Walter Scott</li>
                <li><em>Waverley</em> — Sir Walter Scott</li>
              </ol>
            </div>
            <div class="help-step-box">
              <strong>68–100 · World, Sci-Fi, Children’s &amp; Shakespeare</strong>
              <ol class="help-list" start="68">
                <li><em>Lorna Doone</em> — R. D. Blackmore</li>
                <li><em>The Prisoner of Zenda</em> — Anthony Hope</li>
                <li><em>The Scarlet Pimpernel</em> — Baroness Orczy</li>
                <li><em>The Diary of a Nobody</em> — George &amp; Weedon Grossmith</li>
                <li><em>Three Men in a Boat</em> — Jerome K. Jerome</li>
                <li><em>Alice’s Adventures in Wonderland</em> — Lewis Carroll</li>
                <li><em>Through the Looking-Glass</em> — Lewis Carroll</li>
                <li><em>Black Beauty</em> — Anna Sewell</li>
                <li><em>The Secret Garden</em> — Frances Hodgson Burnett</li>
                <li><em>A Little Princess</em> — Frances Hodgson Burnett</li>
                <li><em>The Railway Children</em> — E. Nesbit</li>
                <li><em>The Water-Babies</em> — Charles Kingsley</li>
                <li><em>The Wind in the Willows</em> — Kenneth Grahame</li>
                <li><em>The Jungle Book</em> — Rudyard Kipling</li>
                <li><em>The Time Machine</em> — H. G. Wells</li>
                <li><em>The War of the Worlds</em> — H. G. Wells</li>
                <li><em>The Invisible Man</em> — H. G. Wells</li>
                <li><em>Around the World in Eighty Days</em> — Jules Verne</li>
                <li><em>Twenty Thousand Leagues Under the Seas</em> — Jules Verne</li>
                <li><em>The Count of Monte Cristo</em> — Alexandre Dumas</li>
                <li><em>The Three Musketeers</em> — Alexandre Dumas</li>
                <li><em>Les Misérables</em> — Victor Hugo</li>
                <li><em>The Hunchback of Notre-Dame</em> — Victor Hugo</li>
                <li><em>The Phantom of the Opera</em> — Gaston Leroux</li>
                <li><em>Madame Bovary</em> — Gustave Flaubert</li>
                <li><em>Crime and Punishment</em> — Fyodor Dostoevsky</li>
                <li><em>Anna Karenina</em> — Leo Tolstoy</li>
                <li><em>War and Peace</em> — Leo Tolstoy</li>
                <li><em>Little Women</em> — Louisa May Alcott</li>
                <li><em>The Adventures of Huckleberry Finn</em> — Mark Twain</li>
                <li><em>The Adventures of Tom Sawyer</em> — Mark Twain</li>
                <li><em>Moby-Dick</em> — Herman Melville</li>
                <li><em>The Scarlet Letter</em> — Nathaniel Hawthorne <em>(plus US/EU regional swaps: Hamlet, Macbeth, Othello, Romeo &amp; Juliet, The Call of the Wild, White Fang, Uncle Tom’s Cabin, The Last of the Mohicans, Tales of Mystery &amp; Imagination by Poe, Aesop’s Fables)</em></li>
              </ol>
            </div>
          </div>
        </div>

        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">🏆 Literary Prizes — International, Regional &amp; Indie-Friendly Awards Guide</h3>
            <span class="lib-val-pill clean">Built-in 🏆 Prize Cards</span>
          </div>
          <p class="help-p">Even a single major longlist or regional shortlist can transform a micropublisher’s backlist visibility overnight — and Studio includes dedicated offline <strong>🏆 Literary Prize Cards</strong> when you select any prize name (e.g. <code>Booker Prize</code>, <code>Bagutta Prize</code>, <code>Prix Goncourt</code>, <code>Brage Prize</code>, <code>Belartaj Konkursoj</code>, <code>Hugo Award</code>)!</p>
          ${kvList([
            { title: 'Global &amp; International Flagships', badge: 'Worldwide Prestige', badgeClass: 'clean', body: '<strong>Nobel Prize in Literature</strong> (Swedish Academy, est. 1901 — lifetime), <strong>International Booker Prize</strong> (£50k split 50/50 author &amp; translator — huge indie-press launchpad!), <strong>Neustadt International Prize</strong> (“American Nobel”), <strong>Dublin Literary Award</strong> (€100k nominated by public libraries worldwide), <strong>Cervantes Prize</strong> (Spanish), <strong>Prémio Camões</strong> (Portuguese), <strong>Franz Kafka Prize</strong> (Prague), <strong>ALMA &amp; Hans Christian Andersen Awards</strong> (children’s).' },
            { title: 'UK, Irish &amp; Indie-Press Powerhouses', badge: 'Micropublisher Sweet Spot!', badgeClass: 'clean', body: '<strong>The Booker Prize</strong> (£50k; watch shortlist contribution fees), <strong>Women’s Prize for Fiction &amp; Non-Fiction</strong>, <strong>Baillie Gifford Prize</strong> (non-fiction), <strong>Nero Book Awards</strong> (successor to Costa/Whitbread), <strong>Republic of Consciousness Prize</strong> (specifically for small presses &lt;12 staff!), <strong>Goldsmiths Prize</strong> (inventive fiction), <strong>James Tait Black Memorial Prize</strong> (UK’s oldest, est. 1919 — zero entry fee!), <strong>Orwell Prize</strong>, <strong>T. S. Eliot Prize</strong> (poetry), <strong>Carnegie Medal</strong>, <strong>Dylan Thomas Prize</strong>, <strong>Wales Book of the Year</strong> (bilingual), &amp; <strong>Saltire Society Awards</strong> (Scotland).' },
            { title: 'Continental Europe, Nordic, Maltese &amp; Esperanto Regional Prizes', badge: 'Small-Language Lifelines', body: '<strong>European Union Prize for Literature (EUPL)</strong> (translation grants across 41 countries), <strong>Prix Goncourt</strong> (France — symbolic €10 cheque, 400k+ print multiplier!), <strong>Premio Strega</strong>, <strong>Premio Campiello</strong> &amp; <strong>Premio Bagutta</strong> (Italy’s oldest, est. 1927 — won by Giuseppe Dessì’s <em>Il Disertore</em>!), <strong>Deutscher Buchpreis</strong> (Frankfurt Book Fair), <strong>Nordic Council Literature Prize</strong>, <strong>Brageprisen</strong> (Norway — Bokmål &amp; Nynorsk), <strong>National Book Prize of Malta</strong>, <strong>Magnesia Litera</strong> (Czechia), <strong>Nike Award</strong> (Poland), &amp; <strong>Belartaj Konkursoj de UEA</strong> (Esperanto’s annual global literary competition since 1950).' },
            { title: 'North America, Commonwealth, Asia &amp; Genre Awards', badge: 'Niche Sales Multipliers', body: '<strong>Pulitzer Prize</strong>, <strong>National Book Award</strong>, <strong>Newbery / Caldecott</strong>, <strong>Giller Prize</strong> (Canada), <strong>Miles Franklin</strong> (Australia), <strong>Akutagawa &amp; Naoki Prizes</strong> (Japan), <strong>Jnanpith Award</strong> (India), <strong>Caine Prize</strong> (African short fiction), <strong>IPAF</strong> (“Arabic Booker”); plus high-velocity genre awards: <strong>CWA Gold &amp; Historical Daggers</strong> &amp; <strong>Edgar Awards</strong> (crime/mystery), <strong>Hugo, Nebula &amp; Arthur C. Clarke Awards</strong> (sci-fi/fantasy), <strong>Bram Stoker Award</strong> (horror), &amp; <strong>Eisner Awards</strong> (comics/graphic novels).' },
          ])}
        </div>

        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">🗺 UK Literary Towns, Book Towns &amp; Author Heritage Trail</h3>
            <span class="lib-val-pill clean">Geo-Coded Placename Cards</span>
          </div>
          <p class="help-p">Britain’s literary geography is extraordinarily dense — select any town or author below in Ebookbuild Studio to pop up its geo-coded <strong>📍 Placename &amp; Map Card</strong> (with UK Ordnance Survey &amp; Map Viewer buttons!) or offline author biography:</p>
          ${kvList([
            { title: 'Official Book Towns &amp; Flagship Literature Festivals', badge: 'Must-Visit Trade Hubs', badgeClass: 'clean', body: '<strong>Cheltenham</strong> (Gloucestershire — home of the world’s oldest &amp; largest <em>Cheltenham Literature Festival</em> since 1949, plus The History Press), <strong>Hay-on-Wye</strong> (Powys, Wales — the original “Town of Books” with 20+ secondhand bookshops &amp; the global <em>Hay Festival</em>), <strong>Wigtown</strong> (Dumfries &amp; Galloway — Scotland’s National Book Town), <strong>Sedbergh</strong> (Cumbria — England’s Official Book Town), and <strong>Alnwick</strong> (Northumberland — home of iconic <em>Barter Books</em> inside a Victorian railway station, where the “Keep Calm and Carry On” poster was rediscovered in 2000).' },
            { title: 'Playwrights, Poets &amp; Novelists’ Hometowns', badge: 'Canon &amp; Footnotes', badgeClass: 'clean', body: '<strong>Stratford-upon-Avon</strong> (William Shakespeare &amp; RSC), <strong>Canterbury</strong> (Geoffrey Chaucer &amp; Christopher Marlowe), <strong>Haworth</strong> (Charlotte, Emily &amp; Anne Brontë — Brontë Parsonage Museum), <strong>Chawton</strong> &amp; <strong>Bath</strong> (Jane Austen’s House &amp; Persephone Books), <strong>Grasmere</strong> &amp; <strong>Keswick</strong> (Wordsworth’s Dove Cottage &amp; Coleridge’s Greta Hall), <strong>Dorchester</strong> (Thomas Hardy’s “Casterbridge”), <strong>Rochester</strong> (Charles Dickens’s Gad’s Hill Place), <strong>Lichfield</strong> (Dr. Samuel Johnson), <strong>Knutsford</strong> (Elizabeth Gaskell’s <em>Cranford</em>), <strong>Torquay</strong> (Agatha Christie), <strong>St Ives</strong> (Virginia Woolf), <strong>Laugharne</strong> (Dylan Thomas’s Boathouse), <strong>Olney</strong> (William Cowper &amp; John Newton’s <em>Amazing Grace</em>), and <strong>Alloway</strong> (Robert Burns).' },
            { title: 'UK UNESCO Cities of Literature &amp; London’s Great Bookshop', badge: 'Global Recognition', body: '<strong>Edinburgh</strong> (world’s first UNESCO City of Literature, 2004), <strong>Norwich</strong> (England’s first — Julian of Norwich &amp; UEA), <strong>Nottingham</strong> (Lord Byron &amp; D. H. Lawrence), <strong>Manchester</strong>, <strong>Exeter</strong> (10th-century <em>Exeter Book</em> of Old English verse), plus London’s <strong>Waterstones Piccadilly</strong> (203–206 Piccadilly, right beside Piccadilly Circus — Europe’s largest bookshop with 6 floors &amp; 8+ miles of shelving, next door to historic <strong>Hatchards</strong>, est. 1797!).' },
          ])}
          <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:10px;padding-top:8px;border-top:1px solid var(--border)">
            <button type="button" class="small-btn btn-primary" data-help-url="https://www.cheltenhamfestivals.org/literature">🎭 Cheltenham Literature Festival ↗</button>
            <button type="button" class="small-btn" data-help-url="https://www.hayfestival.com/">📚 Hay Festival ↗</button>
            <button type="button" class="small-btn" data-help-url="https://www.wigtownbookfestival.com/">🏴󠁧󠁢󠁳󠁣󠁴󠁿 Wigtown Book Festival ↗</button>
            <button type="button" class="small-btn" data-help-url="https://www.shakespeare.org.uk/">🪶 Shakespeare Birthplace Trust ↗</button>
            <button type="button" class="small-btn" data-help-url="https://www.bronte.org.uk/">🏛 Brontë Parsonage Museum ↗</button>
            <button type="button" class="small-btn" data-help-url="https://janeaustens.house/">🏡 Jane Austen’s House (Chawton) ↗</button>
            <button type="button" class="small-btn" data-help-url="https://www.citiesoflit.com/">🌐 UNESCO Cities of Literature ↗</button>
          </div>
        </div>
      `;

    case 'niche-academic':
      return `
        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">Niche: Academic, Scholarly &amp; University Press Monographs</h3>
            <span class="lib-val-pill clean">Oxford eBooks Core Niche</span>
          </div>
          <p class="help-p">Academic monographs, critical editions, history, linguistics, philosophy, classics, and reference volumes demand institutional-grade technical accuracy. Unlike throwaway trade books, scholarly e-books must survive 30+ years inside university libraries, screen readers, and citation indexes.</p>
          ${callout('best', 'The Oxford-Grade Technical Checklist', 'Every scholarly EPUB built in Studio should include: (1) full <strong>Unicode Polytonic Greek / Hebrew / Arabic / IPA</strong> tested in Hyperglot &amp; bundled SIL/Literata fonts, (2) bidirectional <strong><code>epub:type="noteref"</code> / <code>footnote</code></strong> popups + linked bibliography, (3) <strong>Dewey Decimal (DDC) + BISAC/THEMA + ONIX 3.0</strong> metadata, (4) <strong>WCAG 2.1 AA / NVDA</strong> accessibility semantics (ARIA roles, image <code>alt</code>, logical <code>h1–h4</code> hierarchy), and (5) zero W3C EPUBCheck errors.')}
        </div>
        <div class="mini-card help-card">
          <h3>Institutional Distribution &amp; Business Model</h3>
          ${kvList([
            { title: 'Library Aggregators (Primary Revenue Engine)', badge: 'High Unit Price', badgeClass: 'clean', body: 'Academic e-books routinely retail at £25–£90+ to institutions via <strong>ProQuest Ebook Central</strong>, <strong>EBSCOhost</strong>, <strong>JSTOR Books</strong>, <strong>Project MUSE</strong>, and <strong>OverDrive</strong> — often with perpetual-access library licences.' },
            { title: 'Open Access (Gold OA) + Print-on-Demand Hybrid', body: 'Many university presses publish free DRM-free PDF/EPUB funded by institutional grants while selling handsome Smyth-sewn hardbacks &amp; 6×9″ / 5×8″ paperbacks via POD.' },
            { title: 'DOI &amp; Archival Link Permanence', body: 'Assign Crossref DOIs to chapters where possible, and run Studio’s <strong><code>PRE-LINK-004</code></strong> rule so every cited web URL carries an <code>archive.org</code> or <code>archive.today</code> permanent mirror.' },
          ])}
        </div>
        <div class="mini-card help-card">
          <h3>Notable Academic &amp; University Press Publisher Profiles</h3>
          ${kvList([
            { title: 'Oxford University Press (OUP)', badge: 'Global Giant · ~6,000+ Staff', badgeClass: 'clean', body: '<strong>Premises:</strong> Great Clarendon Street, Oxford (+ 50+ countries) · <strong>Revenue:</strong> ~£850M+/yr · <strong>Focus:</strong> World’s largest university press — <em>OED</em>, <em>Oxford Classical Texts</em>, monographs, <em>Very Short Introductions</em>, and institutional digital platforms.' },
            { title: 'Cambridge University Press &amp; Assessment (CUP)', badge: 'Global Giant · ~5,000+ Staff', badgeClass: 'clean', body: '<strong>Premises:</strong> Shaftesbury Road, Cambridge (est. 1534) · <strong>Revenue:</strong> ~£1B+ combined · <strong>Focus:</strong> Oldest continuously operating press; Cambridge Companions, scholarly journals, Bibles, and STEM/humanities monographs.' },
            { title: 'Princeton University Press (PUP)', badge: 'Elite US Press · ~180–220 Staff', body: '<strong>Premises:</strong> 41 William Street, Princeton, NJ &amp; Oxford, UK · <strong>Scale:</strong> ~$40M–$55M/yr · <strong>Focus:</strong> Prestigious crossover trade-academic titles in history, philosophy, mathematics, and classics.' },
            { title: 'Brill (De Gruyter Brill)', badge: 'Specialist Scholarly Giant · ~1,000+ Combined', body: '<strong>Premises:</strong> Leiden (Netherlands) &amp; Berlin (Germany) · <strong>Focus:</strong> Unmatched authority in Ancient Near East, Biblical Studies, Classical Antiquity, Islamic &amp; Jewish Studies, and rare-script typography.' },
            { title: 'Bloomsbury Academic &amp; Edinburgh University Press', badge: 'Mid-Size UK Leaders · 50–300 Staff', body: '<strong>Premises:</strong> Bedford Square, London &amp; George Square, Edinburgh · <strong>Focus:</strong> Classics, theology, Scottish studies, Middle East studies, and modern humanities monographs.' },
            { title: 'Oxford eBooks &amp; Specialist Academic Production Houses', badge: 'Boutique Conversion &amp; Craft', badgeClass: 'clean', body: '<strong>Focus:</strong> High-precision XML/EPUB 3.3 conversion, complex multi-script typesetting, accessibility remediation (European Accessibility Act / WCAG), and institutional QA.' },
          ])}
        </div>
      `;

    case 'niche-fiction':
      return `
        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">Niche: Commercial Genre Fiction &amp; Designer Trade E-Books</h3>
            <span class="lib-val-pill clean">BB eBooks (Paul Salvette) Core Niche</span>
          </div>
          <p class="help-p">Mystery, thriller, sci-fi, fantasy, romance, historical fiction, and literary trade novels represent the largest volume market in digital reading. Readers devour series rapidly — and immediately notice the difference between amateur auto-converted Word exports and bespoke designer e-books crafted with care.</p>
          ${callout('best', 'The BB eBooks Craft Signature', 'Elevate commercial fiction with: (1) distinctive but lightweight <strong>chapter headers</strong> &amp; tasteful SVG/CSS ornamental scene breaks, (2) crisp <strong>drop caps (<code>.initial</code>)</strong> tested in Kindle Paperwhite monochrome, (3) clean <code>text-indent</code> dialogue rhythms with zero forced line-heights that break user accessibility sliders, (4) clickable <strong>Series Back-Matter</strong> (“Read Book 2 →” + newsletter signup), and (5) tight 1600×2560 thumbnail-legible genre covers.')}
        </div>
        <div class="mini-card help-card">
          <h3>Commercial Fiction Economics &amp; Series Mechanics</h3>
          ${kvList([
            { title: 'Series Read-Through (Books 1 → 5)', badge: 'Core Engine', badgeClass: 'clean', body: 'Standalone novels struggle to recoup ad spend; a 3–6 book series lets you discount or promote Book 1 (£0.99 or free reader magnet) while earning full 70%–92% royalties on Books 2 through 6.' },
            { title: 'DRM-Free Direct Sales vs. Kindle Unlimited', body: 'Going wide + selling DRM-free EPUB bundles direct (following Baen Books’ legendary model) builds a recession-proof readership you actually own via email, whereas Kindle Unlimited trades exclusivity for page-read payouts.' },
            { title: 'Drafting Pipeline', body: 'Draft cleanly in <strong>Bibis-Go</strong>, Scrivener, or WordStar, import DOCX/Markdown into Ebookbuild Studio, polish house CSS, and verify across 6″ Kindle Paperwhite, Apple Books, and Kobo presets.' },
          ])}
        </div>
        <div class="mini-card help-card">
          <h3>Notable Genre &amp; Commercial Fiction Publisher Profiles</h3>
          ${kvList([
            { title: 'Tor Books (Macmillan) &amp; Orbit (Hachette)', badge: 'Big-5 Genre Powerhouses · 50–150 Imprint Staff', body: '<strong>Premises:</strong> Flatiron/Broadway, New York &amp; Carmelite House, London · <strong>Scale:</strong> Tens of millions USD/yr · <strong>Notable:</strong> Tor famously sells its entire e-book catalogue <strong>100% DRM-free</strong>!' },
            { title: 'Baen Books', badge: 'DRM-Free Sci-Fi Pioneer · ~15–25 Staff', badgeClass: 'clean', body: '<strong>Premises:</strong> Wake Forest, North Carolina · <strong>Scale:</strong> ~$8M–$15M/yr · <strong>Craft Lesson:</strong> Proved decades ago via the <em>Baen Free Library</em> and direct DRM-free eARC bundles that treating readers with trust skyrockets print &amp; digital sales.' },
            { title: 'Gollancz (Orion / Hachette UK) &amp; Head of Zeus (Bloomsbury)', badge: 'Major UK Genre Houses · 20–60 Staff', body: '<strong>Premises:</strong> London, UK · <strong>Focus:</strong> <em>SF Masterworks</em> classic backlist (Gollancz) and rapid-response commercial thriller/historical/sci-fi trade hits (Head of Zeus).' },
            { title: 'Subterranean Press &amp; Grim Oak Press', badge: 'Collector Boutique · ~3–10 Staff', badgeClass: 'clean', body: '<strong>Premises:</strong> Burton, Michigan (Subterranean) &amp; Seattle, WA (Grim Oak) · <strong>Craft Lesson:</strong> Signed, numbered, illustrated collector hardcovers + clean digital companions selling directly to superfans at £40–£250+.' },
            { title: 'BB eBooks (Paul Salvette)', badge: 'Boutique E-Book Design Studio · Micro Team', badgeClass: 'clean', body: '<strong>Premises:</strong> Bangkok / global remote · <strong>Focus:</strong> Bespoke handcrafted EPUB 3 &amp; Kindle formatting for indie authors and small presses, plus widely respected open developer tutorials.' },
          ])}
        </div>
      `;

    case 'niche-technical':
      return `
        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">Niche: Technical, Programming &amp; Collector Reference Manuals</h3>
            <span class="lib-val-pill clean">90%+ Direct DRM-Free Margin</span>
          </div>
          <p class="help-p">Software engineering, typography, electronics, woodworking, amateur radio, tabletop RPG rulesets, retro-computing, and craft handbooks enjoy some of the highest willingness-to-pay in all of publishing. Practitioners gladly pay £18–£45 for an authoritative, searchable <strong>DRM-free EPUB + PDF</strong> bundle with working code listings and evergreen errata updates.</p>
          ${callout('best', 'Technical Typesetting Craft in Ebookbuild Studio', 'Keep code samples inside semantic <code>&lt;pre&gt;&lt;code&gt;</code> blocks formatted to ≤64–72 characters per line (so lines never wrap awkwardly on 6″ e-readers!), use crisp <strong>vector SVG diagrams</strong> instead of blurry low-DPI PNGs, bundle <strong>Cascadia Mono</strong> cleanly, and track edition revisions via Studio’s Git + Local History.')}
        </div>
        <div class="mini-card help-card">
          <h3>Business Model: Early Access, Bundles &amp; Evergreen Updates</h3>
          ${kvList([
            { title: 'Early Access / Beta Books (MEAP &amp; Leanpub Model)', badge: 'Cashflow Day 1', badgeClass: 'clean', body: 'Sell chapters 1–4 early at a discount to fund writing the rest of the book, incorporate real practitioner feedback (ITIL Principle 3!), and deliver free updates to buyers.' },
            { title: 'Direct DRM-Free Multi-Format Bundles', body: 'Bundle Reflowable EPUB 3 + Print-Formatted PDF + companion GitHub code repo on your own site for 90–95% net margin (keeping buyer emails for future editions).' },
          ])}
        </div>
        <div class="mini-card help-card">
          <h3>Notable Technical &amp; Reference Publisher Profiles</h3>
          ${kvList([
            { title: 'O’Reilly Media', badge: 'Global Tech Leader · ~350–500 Staff', body: '<strong>Premises:</strong> Sebastopol, California &amp; Boston, MA · <strong>Scale:</strong> ~$100M+/yr (books + learning platform) · <strong>Lesson:</strong> Iconic woodcut animal covers + trusted practitioner-author authority.' },
            { title: 'No Starch Press', badge: 'Beloved Independent · ~35–50 Staff', badgeClass: 'clean', body: '<strong>Premises:</strong> San Francisco, California · <strong>Scale:</strong> ~$10M–$20M/yr · <strong>Lesson:</strong> Bold irreverent covers, strict technical editing, and <strong>free DRM-free e-book with every print purchase</strong> bought direct!' },
            { title: 'The Pragmatic Bookshelf (PragProg)', badge: 'Boutique Dev Press · ~15–25 Staff', badgeClass: 'clean', body: '<strong>Premises:</strong> Raleigh, North Carolina · <strong>Lesson:</strong> Pioneered Beta Books, DRM-free EPUB+PDF direct bundles, and ultra-practical craft titles (<em>The Pragmatic Programmer</em>).' },
            { title: 'Manning Publications', badge: 'Mid-Size Specialist · ~60–100 Staff', body: '<strong>Premises:</strong> Shelter Island, New York · <strong>Lesson:</strong> Famous MEAP (Manning Early Access Program) turning readers into live technical reviewers before print.' },
            { title: 'Stripe Press', badge: 'Curated Artisan Imprint · Small Team', badgeClass: 'clean', body: '<strong>Premises:</strong> San Francisco / Dublin · <strong>Lesson:</strong> Ultra-high-craft clothbound editions on technology, economic progress, and engineering history proving physical+digital book craft builds huge brand halo.' },
          ])}
        </div>
      `;

    case 'niche-heritage':
      return `
        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">Niche: Regional Heritage, Local History, Maritime &amp; Military</h3>
            <span class="lib-val-pill clean">Museums &amp; Non-Returnable Special Sales</span>
          </div>
          <p class="help-p">Focused regional chronicles — Mediterranean &amp; Gibraltar history, British county &amp; railway heritage, maritime voyages, architectural walks, and regiment/battlefield monographs — enjoy fiercely loyal local communities, zero cutthroat Amazon keyword wars, and lucrative non-returnable wholesale sales to museums, tourist offices, and heritage trusts.</p>
          ${callout('best', 'Archival Integrity &amp; Photo Craft', 'Leverage <strong>Wikimedia Commons</strong>, National Archives, Trove (Australia), British Newspaper Archive, and local museum collections (with strict TASL credits and <code>archive.org</code>/<code>archive.ph</code> mirrors!), preserve clean sRGB monochrome plates tested in Studio’s Paperwhite preview, and pair every historical map with concise descriptive alt-text &amp; captions.')}
        </div>
        <div class="mini-card help-card">
          <h3>Distribution Playbook (Beyond Online Storefronts)</h3>
          ${kvList([
            { title: 'Heritage Gift Shops &amp; Tourist Centres', badge: '45–50% Non-Returnable', badgeClass: 'clean', body: 'Castles, maritime museums, cathedral shops, local independent bookshops, and heritage railways actively seek crisp local history paperbacks on firm (non-returnable) terms — steady year-round cashflow!' },
            { title: 'Historical Societies, Talks &amp; Local Press', body: 'One illustrated evening talk to a county historical society or maritime club routinely sells 25–60 signed copies at full RRP while building word-of-mouth for your entire regional backlist.' },
          ])}
        </div>
        <div class="mini-card help-card">
          <h3>Notable Heritage, History &amp; Military Publisher Profiles</h3>
          ${kvList([
            { title: 'Osprey Publishing (Bloomsbury)', badge: 'Global Military Icon · ~40–60 Staff', badgeClass: 'clean', body: '<strong>Premises:</strong> Kemp House, Chawley Park, Oxford · <strong>Scale:</strong> Multi-million GBP/yr · <strong>Lesson:</strong> Uniform numbered series (<em>Men-at-Arms</em>, <em>Campaign</em>) with bespoke colour plates that collectors buy by spine number.' },
            { title: 'Pen &amp; Sword Books', badge: 'UK History Powerhouse · ~80–120 Staff', body: '<strong>Premises:</strong> Church Street, Barnsley, South Yorkshire · <strong>Scale:</strong> ~£10M–£15M/yr · <strong>Lesson:</strong> Prolific backlist across military, maritime, aviation, railway, genealogy, and local history using lean POD + direct web sales.' },
            { title: 'The History Press &amp; Amberley Publishing', badge: 'UK Local Heritage Leaders · 30–70 Staff', body: '<strong>Premises:</strong> Cheltenham &amp; Stroud, Gloucestershire · <strong>Focus:</strong> Town-by-town photographic chronicles, <em>Secret [Town]</em> series, and county heritage paperbacks stocked in every UK high-street bookshop.' },
            { title: 'Shire Publications (Bloomsbury)', badge: 'Beloved Pocket Monograph Series', badgeClass: 'clean', body: '<strong>Premises:</strong> Oxford (founded in Tring, 1966) · <strong>Lesson:</strong> Crisp 64-page illustrated pocket introductions to British architecture, canals, inns, fossils, and folklore — the ultimate museum-shop format.' },
            { title: 'Regional Heritage Trusts (e.g. Gibraltar Heritage Trust / County Record Societies)', badge: 'Micro &amp; Charitable Presses · 1–5 Staff', badgeClass: 'clean', body: '<strong>Focus:</strong> Deep primary-source local monographs, walking guides, and annual journals serving devoted local &amp; diaspora readers.' },
          ])}
        </div>
        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">🪨 Case Study: The Gibraltar Publishing Scene, Llanito Literature &amp; Author Walking Tours</h3>
            <span class="lib-val-pill clean">Micro-Territory Publishing Powerhouse</span>
          </div>
          <p class="help-p">With a population of roughly 34,000 perched on 6.8 km² at the mouth of the Mediterranean, <strong>Gibraltar</strong> is a textbook real-world masterclass in how a tiny, fiercely proud territory sustains a vibrant literary, heritage, and independent publishing ecosystem — blending British, Andalusian, Genoese, Maltese, and Sephardic Jewish heritage and bilingual <strong>Llanito</strong> culture:</p>
          ${kvList([
            { title: 'Gibraltar Garrison Library (Founded 1793) &amp; Gibunco Gibraltar Literary Festival', badge: 'Cultural Anchor', badgeClass: 'clean', body: 'Founded in 1793 by Captain (later Colonel) John Drinkwater, the historic <strong>Gibraltar Garrison Library</strong> houses over 45,000 volumes, rare military archives, and 200+ years of the <em>Gibraltar Chronicle</em> (one of the world’s oldest continuously published English-language newspapers, since 1801!). Every autumn, the <strong>Gibunco Gibraltar International Literary Festival</strong> draws global authors alongside local Gibraltarian writers.' },
            { title: 'Local Authors, Heritage Imprints &amp; Author-Led Literary Walking Tours', badge: 'Books + Live Tours Flywheel!', badgeClass: 'clean', body: '• <strong>Gibraltar Heritage Trust:</strong> Publishes sought-after local history books, architectural guides, and the annual <em>Gibraltar Heritage Journal</em> — and runs <strong>author-led Old Town walking tours</strong> (such as historian <strong>Manolo Galliano</strong> guiding readers through the exact steps, ramps, and narrow lanes of his book <em>A Rocky Labyrinth</em>, including historic <strong><em>Parody’s Passage</em></strong>!).<br/>• <strong>Sam Benady &amp; Mary Chiappe:</strong> Celebrated Gibraltarian historical-mystery &amp; Sherlockian pastiche authors (the <em>Bresciano</em> detective series &amp; <em>Sherlock Holmes in Gibraltar</em>).<br/>• <strong>M. G. Sanchez:</strong> Prolific Gibraltarian novelist and essayist chronicling Llanito identity and border history (<em>Rock Black</em>, <em>The Escape Artist</em>, <em>Gibraltariana</em>).<br/>• <strong>Parody Tours &amp; Literary Parody on the Rock:</strong> Long-established Gibraltarian family tour operator <strong>Parody Tours</strong> (founded 1941 by Sixto A. Parody) is woven into the Rock’s tourism &amp; Old Town heritage (alongside <em>Parody’s Passage</em>), while in classic literature <strong>Jules Verne</strong> penned the cheeky Public-Domain satire/parody <strong><em>Gil Braltar</em> (1887)</strong> lampooning colonial fortress pride and Barbary macaques!<br/>• <strong>Indie Publisher Lesson:</strong> Pairing a crisp local history/mystery paperback with <strong>guided walking tours</strong> turns every tour guest into an eager full-price book buyer with zero ad spend!' },
          ])}
        </div>
        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">🎯 Firearms, Calibres &amp; Historical Accuracy Reference (Crime, Thriller &amp; Military Editing)</h3>
            <span class="lib-val-pill clean">Built-in Dictionary Cards</span>
          </div>
          <p class="help-p">Nothing breaks reader immersion in military history, Victorian detective fiction, or modern thrillers faster than an anachronistic gun or mangled terminology. Select any manufacturer, model, or calibre (e.g. <code>Webley Mk VI</code>, <code>.455 Webley</code>, <code>.303 British</code>, <code>Walther PPK</code>, <code>9mm</code>, <code>12-gauge</code>, <code>M1 Garand</code>) anywhere in Ebookbuild Studio to pop up its dedicated <strong>🎯 Firearms &amp; Calibres Reference Card</strong>!</p>
          ${kvList([
            { title: 'Magazine vs. Clip vs. Cylinder', badge: '#1 Editorial Pitfall', badgeClass: 'warn', body: 'A <strong>magazine</strong> is a spring-fed container (Glock, Colt 1911, Walther PPK, Lee-Enfield, AK-47). A <strong>clip</strong> is a simple metal strip that loads a magazine (e.g. M1 Garand 8-round en-bloc clip, Lee-Enfield 5-round charger clip). A <strong>revolver</strong> uses a rotating <strong>cylinder</strong> — it never ejects brass cases automatically on firing and cannot take a magazine!' },
            { title: 'UK vs. US House Terminology (Calibre &amp; Bore)', badge: 'en-GB vs. en-US', body: 'Use <strong>calibre</strong> and <strong>centrefire</strong> in en-GB manuscripts (<strong>caliber</strong> / <strong>centerfire</strong> in en-US). In British sporting/estate prose prefer <strong>12-bore</strong> over <strong>12-gauge</strong> — and never write “.410 gauge” (<code>.410</code> is a decimal-inch bore diameter, roughly 67.5-gauge!).' },
            { title: 'Historical Era Anachronism Quick-Checks', badge: 'Timeline Guard', badgeClass: 'clean', body: '<strong>Victorian / Sherlock Holmes:</strong> Webley revolvers (<code>.455 Webley</code>), Martini-Henry, Derringer, Purdey 12-bore. <strong>WWI / WWII British:</strong> Lee-Enfield SMLE (<code>.303 British</code>), Webley Mk VI / Enfield No. 2 (<code>.38/200</code>), Bren, Sten. <strong>Cold War / Spy:</strong> Walther PPK (<code>.32 ACP</code>), Browning Hi-Power (British L9A1 until 2013!), Makarov (<code>9×18mm</code> — NOT interchangeable with NATO <code>9×19mm</code>!). <strong>Modern Post-1982:</strong> Glock 17 (no manual thumb safety!), <code>.40 S&amp;W</code> (post-1990), <code>6.5 Creedmoor</code> (post-2007).' },
          ])}
        </div>
      `;

    case 'niche-illustrated':
      return `
        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">Niche: Cookbooks, Field Guides &amp; Practical Illustrated Non-Fiction</h3>
            <span class="lib-val-pill clean">Hybrid Print Gift + Reflowable Field EPUB</span>
          </div>
          <p class="help-p">Regional cookery, foraging, botanical &amp; birding field guides, walking routes, gardening, and craft manuals thrive as durable physical gift books <em>and</em> pocket-friendly phone/tablet EPUB 3 companions used right in the kitchen, garden, or coastal trail.</p>
          ${callout('best', 'Reflowable vs. Fixed-Layout Discipline', 'Resist Fixed-Layout EPUB unless artwork physically requires two-page spreads! A clean <strong>Reflowable EPUB 3</strong> with structured <code>&lt;figure&gt;&lt;img&gt;&lt;figcaption&gt;</code> blocks, <code>break-inside: avoid</code> on short recipe ingredient lists, sRGB compressed photography (≤1500px wide), and clickable jump-links to every recipe or species index works brilliantly on a phone in one hand!')}
        </div>
        <div class="mini-card help-card">
          <h3>Notable Cookbook, Field Guide &amp; Illustrated Publisher Profiles</h3>
          ${kvList([
            { title: 'DK (Dorling Kindersley — PRH)', badge: 'Global Visual Leader · ~700+ Staff', body: '<strong>Premises:</strong> Embassy Gardens, London (+ New York, Delhi, Munich) · <strong>Focus:</strong> White-background visual encyclopaedias, travel guides, gardening, and cookbooks.' },
            { title: 'Phaidon Press', badge: 'Prestige Art &amp; Culinary · ~120–180 Staff', badgeClass: 'clean', body: '<strong>Premises:</strong> Wharf Road, London &amp; New York · <strong>Focus:</strong> Iconic tactile national cookbooks (<em>The Silver Spoon</em>), architecture, and art monographs.' },
            { title: 'Bloomsbury Wildlife (Helm Field Guides) &amp; Collins New Naturalist', badge: 'Specialist Natural History · 15–40 Imprint Staff', badgeClass: 'clean', body: '<strong>Premises:</strong> London, UK · <strong>Focus:</strong> Authoritative ornithology, botany, and British natural history series prized by lifelong collectors.' },
            { title: 'Quarto Group (Frances Lincoln / White Lion)', badge: 'Global Illustrated Specialist · ~350–450 Staff', body: '<strong>Premises:</strong> London &amp; Beverly, MA · <strong>Focus:</strong> Practical craft, food, music, nature, and lifestyle co-editions.' },
            { title: 'Cicerone Press', badge: 'Beloved UK Outdoor Micro-Press · ~10–15 Staff', badgeClass: 'clean', body: '<strong>Premises:</strong> Kendal, Cumbria (Lake District) · <strong>Scale:</strong> ~£2M–£3M/yr · <strong>Lesson:</strong> Family-owned specialist publishing 400+ trusted walking, trekking, and mountaineering guidebooks with pocket print + crisp GPX/EPUB companions.' },
          ])}
        </div>
      `;

    case 'niche-language-learning':
      return `
        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">Niche: Language-Learning Graded Readers &amp; Interlinear Editions</h3>
            <span class="lib-val-pill clean">Highest Repeat Series Velocity</span>
          </div>
          <p class="help-p">Language learners crave compelling stories written at their exact comprehension level (CEFR A1–C1) — from Claude Piron’s beloved Esperanto mystery <em>Gerda Malaperis!</em> to Hans Ørberg’s <em>Lingua Latina per se Illustrata</em> and graded Spanish, Greek, or Japanese readers. When a learner finishes Level 1 and actually enjoys reading in a new language, they immediately buy Levels 2, 3, and 4!</p>
          ${callout('best', 'Studio Superpowers for Language-Learning Publishers', 'Combine: (1) <strong>clickable EPUB 3 popup vocabulary glosses</strong> (<code>epub:type="noteref"</code>) so learners tap unfamiliar words without leaving the story, (2) accurate <strong><code>xml:lang</code></strong> tagging so Kindle/Apple/Play Books built-in dictionaries trigger in the right language, (3) Studio’s <strong>7-language Proofing + Esperanto Vortaro + Koine/Coptic SQLite lexicons</strong>, and (4) optional companion MP3 narration sold in direct bundles.')}
        </div>
        <div class="mini-card help-card">
          <h3>Notable Language-Learning Publisher Profiles</h3>
          ${kvList([
            { title: 'Teach Yourself (John Murray / Hodder &amp; Stoughton)', badge: 'UK Heritage Imprint · Part of Hachette UK', badgeClass: 'clean', body: '<strong>Premises:</strong> Carmelite House, London (est. 1938) · <strong>Focus:</strong> Flagship self-study courses in 65+ languages — including Tim Owen &amp; Judith Meyer’s <em>Complete Esperanto</em> and <em>Enjoy Esperanto</em>!' },
            { title: 'Assimil', badge: 'French Family Icon · ~25–40 Staff', badgeClass: 'clean', body: '<strong>Premises:</strong> Chennevières-sur-Marne, France (est. 1929) · <strong>Lesson:</strong> Cult “intuitive assimilation” pocket books with facing-page translations, cultural footnotes, and high-craft audio.' },
            { title: 'StoryLearning Press (Olly Richards)', badge: 'Modern Indie Powerhouse · ~15–30 Staff', badgeClass: 'clean', body: '<strong>Premises:</strong> UK / remote · <strong>Lesson:</strong> Built a multi-million-pound business publishing graded <em>Short Stories for Beginners</em> across 15+ languages via direct bundles, Amazon, and Teach Yourself co-editions.' },
            { title: 'Hackett Publishing (Focus / <em>Lingua Latina</em>)', badge: 'Independent Academic · ~25–35 Staff', body: '<strong>Premises:</strong> Indianapolis, IN · <strong>Focus:</strong> Premier affordable editions of Greek/Latin classics and Ørberg’s legendary natural-method Latin &amp; Greek readers.' },
            { title: 'Tuttle Publishing &amp; Multilingual Matters', badge: 'Mid-Size Specialists · 20–50 Staff', body: '<strong>Premises:</strong> Clarendon, VT / Tokyo (Tuttle — Asian languages &amp; kanji/hangul) &amp; Bristol, UK (Multilingual Matters — applied linguistics).' },
          ])}
        </div>
      `;

    case 'niche-norwegian': {
      const NO_ALPHA_29 = [
        ['A a','a'],['B b','b'],['C c','s / k'],['D d','d'],['E e','e'],['F f','f'],
        ['G g','g'],['H h','h'],['I i','i'],['J j','y'],['K k','k'],['L l','l'],
        ['M m','m'],['N n','n'],['O o','o / u'],['P p','p'],['Q q','k'],['R r','r'],
        ['S s','s'],['T t','t'],['U u','u'],['V v','v'],['W w','v'],['X x','ks'],
        ['Y y','y (rounded)'],['Z z','s'],['Æ æ','ae (as in cat)'],['Ø ø','ø (as in bird)'],['Å å','å (as in awe)'],
      ];
      return `
        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">🇳🇴 Niche: Norwegian Publishing — Bokmål (<code>nb</code>) &amp; Nynorsk (<code>nn</code>)</h3>
            <span class="lib-val-pill clean">World-Leading Per-Capita Reading Market</span>
          </div>
          <p class="help-p">Norway (<strong>~5.64–5.65 million residents</strong> in 2026) punches far above its demographic weight in global publishing, consistently ranking among Earth’s highest per-capita readers and book buyers. Having spent over four centuries in union with Denmark (1380–1814), Norway forged a uniquely vibrant dual-standard literary ecosystem governed by <strong>Bokmål</strong> (<code>nb</code>) and <strong>Nynorsk</strong> (<code>nn</code>), reinforced by state library purchasing and fixed launch pricing.</p>
          <h4 style="margin:10px 0 6px;font-size:12.5px;color:var(--accent)">Complete 29-Letter Norwegian Alphabet (Det norske alfabetet · A–Å)</h4>
          <div class="jp-char-grid" style="margin-bottom:10px">
            ${NO_ALPHA_29.map(([g, p]) => `<div class="jp-char-chip"><span class="jp-glyph" style="font-size:17px">${g}</span><span class="jp-rom">${p}</span></div>`).join('')}
          </div>
          ${kvList([
            { title: 'Bokmål (~85–90%) vs. Nynorsk (~10–15%) — Two Official Written Standards', badge: 'nb · nn · (Riksmål)', badgeClass: 'clean', body: 'Bokmål (“book tongue”) and Nynorsk (“new Norwegian”) are <strong>written standards, not spoken dialects</strong> — Norwegians speak their local regional dialects while learning both written norms in school (<em>hovedmål</em> + <em>sidemål</em>), and state bodies must publish ≥25% in Nynorsk. <strong>Bokmål (<code>nb</code>)</strong> evolved from urban Dano-Norwegian (reformed in 1907 &amp; 1917); <strong>Nynorsk (<code>nn</code>)</strong> was crafted in the mid-19th century by linguist-poet <strong>Ivar Aasen</strong> (1813–1896) from rural Western/Central dialects (originally <em>Landsmål</em>). A third unofficial traditionalist norm, <em>Riksmål</em>, is maintained by the Norwegian Academy (favoured by André Bjerke &amp; Arnulf Øverland).' },
            { title: 'Key Bokmål vs. Nynorsk Differences at a Glance', badge: 'Quick Linguistic Guide', body: '• <strong>Pronouns (“I / we / they”):</strong> Bokmål <code>jeg / vi / de</code> vs. Nynorsk <code>eg / vi (me) / dei</code><br/>• <strong>Question words (“what / who / why”):</strong> Bokmål <code>hva / hvem / hvorfor</code> vs. Nynorsk <code>kva / kven / kvifor</code><br/>• <strong>Indefinite articles (M / F / N):</strong> Bokmål <code>en / ei (or en) / et</code> vs. Nynorsk <code>ein / ei / eit</code><br/>• <strong>Old Norse diphthongs:</strong> Bokmål <code>stein/sten, bein/ben</code> vs. Nynorsk <code>stein, bein</code> (retained!)<br/>• <strong>Definite plurals (“the boys, the houses”):</strong> Bokmål <code>guttene, husene</code> vs. Nynorsk <code>gutane, husa</code><br/>• <strong>Negation (“not”):</strong> Bokmål <code>ikke</code> vs. Nynorsk <code>ikkje</code>' },
            { title: 'Industry Scale, State Purchasing &amp; Revenue', badge: '~6.5–7.0B NOK/yr (~£500M)', badgeClass: 'clean', body: '<strong>Readers:</strong> ~4M+ active adult readers (~70%+ read books annually, plus huge audiobook streaming via <strong>Storytel</strong> &amp; <strong>Fabel</strong>). <strong>Total Revenue:</strong> ~<strong>6.5–7.0 billion NOK</strong>/yr (~£480M–£530M). <strong>Secret Weapons:</strong> Arts Council Norway’s automatic purchasing scheme (<strong><em>innkjøpsordningen</em></strong>) buys ~600–1,000 copies of approved Norwegian fiction, poetry, children’s, and Nynorsk titles for public libraries nationwide, paired with the Fixed Book Price Agreement (<strong><em>bokavtalen / Bokloven</em></strong>) and 0% VAT on both print and e-books!' },
            { title: 'EPUB Craft &amp; Challenges Facing the Niche', badge: 'KDP Supports Both nb &amp; nn ✓', body: 'Always tag <code>xml:lang="nb"</code> vs. <code>xml:lang="nn"</code> cleanly and verify <code>Æ æ Ø ø Å å</code> in Hyperglot. <strong>Storefronts:</strong> Amazon KDP supports BOTH Bokmål and Nynorsk; domestically distribute via <strong>Bokbasen</strong>, <strong>EBOK.NO</strong>, <strong>Norli</strong>, <strong>ARK</strong>, Apple Books, and Kobo. <strong>Niche Headwinds:</strong> Intense competition from English-language youth media, streaming audio squeezing traditional retail margins, and Nynorsk’s smaller commercial market (~10–15% share) making state subsidies &amp; specialist houses like Samlaget indispensable.' },
          ])}
        </div>

        <div class="mini-card help-card">
          <h3>Norwegian Bible Translations: Nynorsk Beat Bokmål to the First NT by 15 Years!</h3>
          <p class="help-p">For over 300 years under Danish rule, Norway read Danish Bibles (Christian III 1550, Resen-Svaning). Translating Scripture into domestic Norwegian became a battleground for cultural sovereignty — and <strong>Nynorsk actually beat Bokmål to the first distinctly Norwegian New Testament</strong>:</p>
          ${kvList([
            { title: 'Nynorsk (Landsmål) Milestones: 1859 → 1889 → 1921 → 1938 → 1978/85 → 2011/2024', badge: 'First Norwegian NT (1889!)', badgeClass: 'clean', body: '• <strong>1859:</strong> Ivar Aasen published the first Nynorsk Scripture portion (the Prodigal Son).<br/>• <strong>1889 (Det Norske Samlaget NT):</strong> The very first complete New Testament in any form of Norwegian — 15 years ahead of Bokmål! Translated from Greek by Elias Blix, John Belsheim &amp; Matias Skard (Bible Society revision 1899).<br/>• <strong>1921 (<em>Studentmållagsbibelen</em>):</strong> First complete Nynorsk Bible, led by Semitic scholar <strong>Alexander Seippel</strong> &amp; Peter Hognestad in vibrant, farmer-spoken idiomatic prose.<br/>• <strong>1938 (Indrebø Bible · NO38):</strong> Bible Society’s first full Nynorsk Bible (Ragnvald &amp; Gustav Indrebø), harmonised with 1930 Bokmål.<br/>• <strong>1978/85 &amp; 2011/2024:</strong> Parallel modernisation and the acclaimed literary <em>Bibel 2011 / 2024</em> (with Nobel laureate <strong>Jon Fosse</strong> contributing to Nynorsk prose!).' },
            { title: 'Bokmål (Riksmål) Milestones: 1819–1904 → 1930 → 1978/85 → 2011/2024', badge: 'Official Church of Norway Standard', badgeClass: 'clean', body: '• <strong>1816–1904:</strong> Norwegian Bible Society gradually Norwegianised Danish orthography, publishing the 1891 OT and first non-Danish Riksmål NT in <strong>1904</strong>.<br/>• <strong>1930 (<em>Bibel 1930</em>):</strong> First complete Bokmål Bible from Hebrew &amp; Greek — beloved majestic standard for half a century.<br/>• <strong>1978/85 (<em>Bibel 78</em>):</strong> Dynamic-equivalence modernisation (parallel with Nynorsk).<br/>• <strong><em>Bibel 2011</em> &amp; <em>Bibel 2024</em>:</strong> Translated fresh from original texts with secular literary authors (including <strong>Karl Ove Knausgård</strong>!), becoming a surprise national bestseller outperforming mainstream novels; updated in March 2024.<br/>• <strong>Independent / Evangelical Editions:</strong> <em>Bibelen – Guds Ord</em> (Hermon Forlag, rev. 2017) &amp; <em>Norsk Bibel 88/07</em>.' },
          ])}
        </div>

        <div class="mini-card help-card">
          <h3>Norwegian Literature &amp; Poetry — Public Domain (≤1955 Deaths in 2026) vs. In Copyright</h3>
          <p class="help-p">Norway follows the EU/EEA <strong>life + 70 years</strong> copyright term — so in 2026, authors who died on or before <strong>31 December 1955</strong> are generally Public Domain (excluding modern translations/typesetting).</p>
          <div class="help-grid-3">
            <div class="help-step-box">
              <strong>Public Domain (Deaths ≤ 1955 · Safe to Restore!)</strong>
              <ul class="help-list">
                <li><strong>Henrik Wergeland</strong> (1808–1845) — Romantic national poet (<em>Jan van Huysums Blomsterstykke</em>)</li>
                <li><strong>Henrik Ibsen</strong> (1828–1906) — <em>Et dukkehjem</em>, <em>Hedda Gabler</em>, <em>Peer Gynt</em>, poem <em>Terje Vigen</em></li>
                <li><strong>Bjørnstjerne Bjørnson</strong> (1832–1910, 1903 Nobel) — National anthem <em>Ja, vi elsker</em></li>
                <li><strong>Rudolf Nilsen</strong> (1901–1929) — Iconic working-class Oslo urban poet</li>
                <li><strong>Nordahl Grieg</strong> (1902–1943) — Wartime resistance poet (<em>Til ungdommen</em> — PD since 2014!)</li>
                <li><strong>Sigrid Undset</strong> (1882–1949, 1928 Nobel) — <em>Kristin Lavransdatter</em> (PD in Europe 2020)</li>
                <li><strong>Knut Hamsun</strong> (1859–1952, 1920 Nobel) — <em>Sult</em> (<em>Hunger</em>), <em>Markens Grøde</em> (PD 2023)</li>
                <li><strong>Nynorsk PD Founders:</strong> <strong>Ivar Aasen</strong> (d. 1896, <em>Nordmannen</em>, <em>Ervingen</em>), <strong>Aasmund Olavsson Vinje</strong> (d. 1870, <em>Ferdaminni</em>, <em>Dølen</em>), <strong>Arne Garborg</strong> (d. 1924, <em>Bondestudentar</em>, <em>Haugtussa</em>), <strong>Olav Duun</strong> (d. 1939, <em>Juvikfolke</em>)</li>
              </ul>
            </div>
            <div class="help-step-box">
              <strong>In Copyright (Post-1955 Deaths &amp; Living Authors)</strong>
              <ul class="help-list">
                <li><strong>Kristofer Uppdal</strong> (1878–1961, Nynorsk) — 10-vol. epic <em>Dansen gjenom skuggeheimen</em> (PD 2032)</li>
                <li><strong>Jakob Sande</strong> (1906–1967, Nynorsk) — Earthy sea &amp; folk ballads (PD 2038)</li>
                <li><strong>Arnulf Øverland</strong> (1889–1968) — Anti-fascist poem <em>Du må ikke sove</em> (PD 2039)</li>
                <li><strong>Tarjei Vesaas</strong> (1897–1970, Nynorsk) — <em>Is-slottet</em> (<em>The Ice Palace</em>), <em>Fuglane</em> (PD 2041)</li>
                <li><strong>Inger Hagerup</strong> (1905–1985), <strong>Olav H. Hauge</strong> (1908–1994, Zen-inflected Nynorsk poet — <em>Det er den draumen</em>), <strong>Rolf Jacobsen</strong> (1907–1994), <strong>Halldis Moren Vesaas</strong> (1907–1995)</li>
                <li><strong>Living &amp; Contemporary:</strong> <strong>Jon Fosse</strong> (2023 Nobel, Nynorsk — <em>Septologien</em>, <em>Trilogien</em>), <strong>Karl Ove Knausgård</strong> (<em>Min kamp</em>), <strong>Per Petterson</strong>, <strong>Jostein Gaarder</strong> (<em>Sofies verden</em>), <strong>Jo Nesbø</strong>, <strong>Maja Lunde</strong>, <strong>Kjartan Fløgstad</strong>, <strong>Frode Grytten</strong>, <strong>Maria Parr</strong> (<em>Vaffelhjarte</em>), <strong>Agnes Ravatn</strong>, <strong>Carl Frode Tiller</strong></li>
              </ul>
            </div>
          </div>
        </div>

        <div class="mini-card help-card">
          <h3>🎵 Classic Short Specimen — Bjørnstjerne Bjørnson’s <em>Ja, vi elsker dette landet</em> (1859, Public Domain)</h3>
          <div class="poem-parallel">
            <div class="poem-col">
              <div class="poem-col-head">Norwegian Original (Bjørnstjerne Bjørnson · 1903 Nobel)</div>
              <p class="poem-stanza" lang="nb">
                <span class="poem-line"><em>Ja, vi elsker dette landet,</em></span>
                <span class="poem-line"><em>som det stiger frem,</em></span>
                <span class="poem-line"><em>furet, værbitt over vannet,</em></span>
                <span class="poem-line"><em>med de tusen hjem.</em></span>
              </p>
              <p class="poem-stanza" lang="nb">
                <span class="poem-line"><em>Elsker, elsker det og tenker</em></span>
                <span class="poem-line"><em>på vår far og mor</em></span>
                <span class="poem-line"><em>og den saganatt som senker</em></span>
                <span class="poem-line"><em>drømme på vår jord.</em></span>
              </p>
            </div>
            <div class="poem-col">
              <div class="poem-col-head">English Translation</div>
              <p class="poem-stanza">
                <span class="poem-line">Yes, we love this country</span>
                <span class="poem-line">As it rises forth,</span>
                <span class="poem-line">Furrowed, weathered, above the sea,</span>
                <span class="poem-line">With its thousand homes.</span>
              </p>
              <p class="poem-stanza">
                <span class="poem-line">Love it, love it, and think</span>
                <span class="poem-line">Of our father and mother,</span>
                <span class="poem-line">And the saga night that lowers</span>
                <span class="poem-line">Dreams upon our earth.</span>
              </p>
            </div>
          </div>
        </div>

        <div class="mini-card help-card">
          <h3>Notable Norwegian Publisher Profiles (Bokmål &amp; Nynorsk)</h3>
          ${kvList([
            { title: 'Cappelen Damm', badge: 'Norway #1 Giant · ~250–300 Staff', body: '<strong>Premises:</strong> Akersgata 47/49, Oslo · <strong>Revenue:</strong> ~1.5B+ NOK/yr (~£115M+) · <strong>Focus:</strong> Norway’s largest trade, schoolbook, and audiobook house (co-owner of Storytel Norway / Tanum).' },
            { title: 'Gyldendal Norsk Forlag &amp; Aschehoug', badge: 'Historic Oslo Big-3 · ~200+ Staff Each', body: '<strong>Premises:</strong> Sehesteds plass, Oslo (both!) · <strong>Revenue:</strong> ~1B+ NOK/yr each · <strong>Focus:</strong> Prestige literary fiction, non-fiction, Jo Nesbø (Aschehoug), Henrik Ibsen backlist, and co-owners of Fabel streaming audio.' },
            { title: 'Det Norske Samlaget', badge: '★ Flagship Nynorsk House (est. 1868) · ~30–40 Staff', badgeClass: 'clean', body: '<strong>Premises:</strong> Oslo · <strong>Scale:</strong> ~80M–120M NOK/yr (~£6M–£9M) · <strong>Focus:</strong> The cultural powerhouse of Nynorsk publishing — publisher of Nobel laureate <strong>Jon Fosse</strong>, Agnes Ravatn, reference dictionaries, and children’s literature.' },
            { title: 'Skald Forlag', badge: 'Artisan Nynorsk Micro-Press · ~5–10 Staff', badgeClass: 'clean', body: '<strong>Premises:</strong> Leikanger, Sogn (Western Norway fjord country!) · <strong>Focus:</strong> High-craft Nynorsk literary fiction, illustrated regional books, and acclaimed translations into Nynorsk.' },
            { title: 'Forlaget Oktober &amp; Vigmostad &amp; Bjørke', badge: 'Literary &amp; Bergen Challenger · 15–80 Staff', body: '<strong>Premises:</strong> Oslo (Oktober — publishes Karl Ove Knausgård &amp; Per Petterson) &amp; Bergen (Vigmostad &amp; Bjørke — Norway’s fast-growing #4 publisher).' },
            { title: 'Bibelselskapet / Verbum Forlag', badge: 'Bible &amp; Christian Flagship · ~20–30 Staff', badgeClass: 'clean', body: '<strong>Premises:</strong> Bernhard Getz’ gate, Oslo · <strong>Focus:</strong> Official Bokmål &amp; Nynorsk Bibles (<em>Bibel 2011/2024</em>), liturgy, theology, and Christian non-fiction.' },
          ])}
        </div>
      `;
    }

    case 'niche-maltese': {
      const MT_ALPHA_30 = [
        ['A a','a'],['B b','b'],['Ċ ċ','ch'],['D d','d'],['E e','e'],['F f','f'],
        ['Ġ ġ','j'],['G g','g (hard)'],['GĦ għ','silent / lengthens'],['H h','silent / ħ'],['Ħ ħ','hard h'],['I i','i'],
        ['IE ie','ee / ie'],['J j','y'],['K k','k'],['L l','l'],['M m','m'],['N n','n'],
        ['O o','o'],['P p','p'],['Q q','glottal stop ʔ'],['R r','r'],['S s','s'],['T t','t'],
        ['U u','u'],['V v','v'],['W w','w'],['X x','sh'],['Ż ż','z'],['Z z','ts'],
      ];
      const KANTILENA_STANZAS = [
        [
          ['Xidew il-qada, ja ġirieni, talli nħadditkom,', 'Witness my predicament, my neighbours, as I relate it to you,'],
          ['Ma nsab fil-weri u la nsab f’għomorkom.', 'Such as was found neither in the past nor in your lifetime.'],
          ['Qalb m’għandha ħakem, sultan u la mula,', 'An ungoverned heart, without ruler, king, or lord,'],
          ['Bir imgħammiq irmietni, b’turġien muħsula,', 'Has cast me into a deep well with broken stairs,'],
          ['Fejn ħajran għall-għarqa, ninżel f’taraġ minżeli,', 'Where, longing to drown, I descend the steps of my downfall,'],
          ['Nitla’ u nerġa’ ninżel dejjem fil-baħar il-għoli.', 'Rising and falling ever again in the stormy deep.'],
        ],
        [
          ['Waqgħet hi, imrammti, l’ili żmien nibni,', 'It has collapsed, my house, which I spent so long building,'],
          ['Ma ħtatlix mgħallmin, ’mma qatagħli tafal merħi;', 'The master-builders were not at fault, but loose clay gave way;'],
          ['Fejn tmajt insib il-ġebel, sibt tafal merħi,', 'Where I had hoped to find solid rock, I found loose clay,'],
          ['Waqgħet hi, imrammti!', 'It has fallen down, my house!'],
        ],
        [
          ['Waqgħet hi, imrammti! Niżlet hi lis-sisien.', 'My house has collapsed! It sank down to its very foundations.'],
          ['Ma ħtatlix il-mgħallmin, ma qatatx li ġebel,', 'The workmen were not to blame, nor did the stone fail,'],
          ['Fejn tumajt insib il-ġebel, sibt tafal merħi.', 'Where I hoped to find rock, I found loose clay.'],
          ['Waqgħet hi, imrammti, l’ili żmien nibni!', 'It has fallen, my house, which I built for so long!'],
        ],
        [
          ['Hekk waqgħet hi, imrammti, u erġa’ ibniha,', 'Thus my house fell — now build it up anew,'],
          ['Biddlilha int il-post li jagħtiha.', 'Change for it the site that harms it.'],
          ['Min ibiddel il-post ibiddel il-vintura,', 'Whoever changes his place changes his fortune;'],
          ['Għaliex l-artijiet għal kull xiber sura:', 'For the earth varies in every span of land:'],
          ['Hemm art bajda u hemm art sewda u ħamra.', 'There is white soil, and there is black soil and red.'],
          ['Aktar minn hekk, hemm trid minnha t-tamar.', 'Beyond all this, there you must seek its fruit.'],
        ],
      ];
      return `
        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">🇲🇹 Niche: Maltese Publishing (<code>mt</code> · Malti) — The EU’s Only Semitic Official Language</h3>
            <span class="lib-val-pill clean">Distinctive Mediterranean Micro-Niche</span>
          </div>
          <p class="help-p"><strong>Maltese (<em>Malti</em> · <code>xml:lang="mt"</code>)</strong> is one of Europe’s rarest linguistic jewels: the <strong>only Semitic language written natively in the Latin alphabet</strong> and the <strong>only Semitic official language of the European Union</strong>. Shaped by bilingualism (Maltese &amp; English) and the century-long <strong><em>Il-Kwistjoni tal-Lingwa</em></strong> (Language Question — Italian vs. English vs. Maltese), it anchors a fiercely resilient micro-publishing scene serving <strong>~549,000 island residents</strong> and ~500,000–520,000 native speakers globally (including vibrant diaspora communities in Australia, Canada, and the UK).</p>
          ${docFigure?.('assets/docs/Flag_of_Malta.svg', 'Flag of Malta featuring the George Cross', '<strong>Flag of Malta</strong>: white and red bicolour bearing the <strong>George Cross</strong> (outlined in red in the upper hoist canton), awarded collectively to the entire island of Malta by King George VI on 15 April 1942 in recognition of the Maltese people’s extraordinary gallantry during the WWII Axis siege.', 'Source: Wikimedia Commons (File:Flag_of_Malta.svg) · Licence: Public Domain.', true, '120px') || ''}
          ${docFigure?.('assets/docs/Maltese_Cross_St_John.svg', 'Maltese Cross (Cross of St. John / Knights Hospitaller)', '<strong>The Maltese Cross (Cross of St. John · ✠)</strong>: the famous eight-pointed cross of the Knights Hospitaller (Order of St. John), formed by four V-shaped arrowheads meeting at the centre (symbolising the eight Beatitudes and the eight <em>langues</em> of the Order; featured on Malta’s civil ensign, €1/€2 coins, and St John Ambulance).', 'Source: Wikimedia Commons (File:Cross_of_the_Knights_Hospitaller.svg) · Licence: Public Domain.', false, '120px') || ''}
          ${callout('warn', 'Heraldic &amp; Copy-Editing Distinction: Three Commonly Confused Crosses!', '• <strong>Maltese Cross (Cross of St. John):</strong> Deeply V-notched <strong>8-pointed cross</strong> (4 arrowhead arms meeting at the centre) — associated with Malta, the Knights Hospitaller, and St John Ambulance.<br/>• <strong>George Cross vs. St. George’s Cross:</strong> The emblem on Malta’s national flag is the <strong>George Cross</strong> (a silver WWII gallantry medal with St. George slaying the dragon in the centre medallion), <em>not</em> the plain red-on-white <strong>Cross of St. George</strong> (flag of England/Genoa) and <em>not</em> the Maltese Cross!<br/>• <strong>Cross Pattée (<em>Croix Pattée</em>):</strong> Flared arms with <strong>flat or gently curved outer ends</strong> (no V-shaped notches — e.g. the Knights Templar cross, Iron Cross, and Victoria Cross). Editors frequently mislabel a Cross Pattée as a “Maltese Cross” — keep all three distinct in historical &amp; Melitensia editions!')}
          ${docFigure?.('assets/docs/Coat_of_arms_of_Malta.svg', 'Coat of Arms of Malta', '<strong>Coat of Arms of the Republic of Malta</strong> (1988): heraldic white-and-red shield crowned by the mural crown of Fort St. Elmo / Valletta’s fortifications, flanked by olive and palm branches of peace and victory, with the George Cross in the canton.', 'Source: Wikimedia Commons (File:Coat_of_arms_of_Malta.svg) · Licence: Public Domain.', true, '135px') || ''}
          ${kvList([
            { title: 'Unique Maltese Orthography &amp; Unicode Craft', badge: '30 Letters · Ċ · Ġ · Ħ · Ż · Għ · Ie', badgeClass: 'clean', body: 'Maltese has <strong>30 official letters</strong> (no <code>C</code> or <code>Y</code>!), featuring 4 distinctive accented letters — <strong><code>Ċ ċ</code></strong> (<em>ch</em>), <strong><code>Ġ ġ</code></strong> (<em>j</em>), <strong><code>Ħ ħ</code></strong> (voiceless pharyngeal <em>h</em> — the iconic Maltese barred-H!), and <strong><code>Ż ż</code></strong> (<em>z</em>; plain <code>z</code> sounds like <em>ts</em>!) — plus two official digraph letters <strong><code>Għ għ</code></strong> and <strong><code>Ie ie</code></strong>. Verify <code>Ħ ħ</code> in Hyperglot — Studio’s bundled <strong>Literata</strong>, <strong>Charis SIL</strong> &amp; <strong>Roboto</strong> cover every Maltese glyph crisply!' },
            { title: 'Semitic 3-Consonant Root System in Latin Script (Shared with Arabic!)', badge: 'k-t-b · ħ-b-b · q-r-ʾ · f-t-ħ', badgeClass: 'clean', body: 'Just like Arabic’s triliteral <em>jidr</em>, Maltese derives core verbs, nouns, and adjectives by slotting vowels around a <strong>3-consonant Semitic root</strong>:<br/>• <strong><code>k-t-b</code> (writing):</strong> <em>kiteb</em> (he wrote), <em>ktieb</em> (book), <em>kotba</em> (books), <em>kittieb</em> (author), <em>miktub</em> (written), <em>kitba</em> (writing).<br/>• <strong><code>ħ-b-b</code> (love/friendship):</strong> <em>ħabb</em> (he loved), <em>ħabib</em> (friend), <em>ħbieb</em> (friends), <em>imħabba</em> (love).<br/>• <strong><code>q-r-ʾ</code> (reading):</strong> <em>qara</em> (he read), <em>qari</em> (reading), <em>qarrej</em> (reader).<br/>• <strong><code>f-t-ħ</code> (opening):</strong> <em>fetaħ</em> (he opened), <em>miftuħ</em> (open), <em>muftieħ</em> (key).<br/>These Semitic roots weave seamlessly with Sicilian/Italian and English vocabulary!' },
            { title: 'Industry Scale, Print Runs &amp; Institutional Backing', badge: '~€8M–€15M/yr · 300–1,500 Runs', badgeClass: 'clean', body: '<strong>Annual Output:</strong> ~400–600 new Maltese ISBNs/yr with naturally compact print runs (300–1,500 copies — textbook micropublishing!). Strongly supported by the <strong>National Book Council (<em>Kunsill Nazzjonali tal-Ktieb</em>)</strong>, the flagship <strong>Malta Book Festival</strong>, the <strong>National Book Prize</strong>, Public Lending Rights, and translation grants.' },
            { title: 'Storefront Reality &amp; Niche Headwinds', badge: 'Not on KDP Whitelist!', badgeClass: 'warn', body: '<strong>KDP Block:</strong> Like Esperanto, Maltese (<code>mt</code>) is NOT on Amazon KDP’s approved e-book language list — distribute EPUB 3 files via <strong>Google Play Books</strong>, <strong>Kobo</strong>, <strong>Apple Books</strong>, direct DRM-free shops, and local retailers (Agenda Bookshop, BDL). <strong>Commercial Reality:</strong> Because Maltese readers are fluent in English and buy genre fiction/non-fiction in English, Maltese-language publishing leans heavily toward literary fiction, poetry, Melitensia history, folklore, and children’s books — making institutional grants and careful low-overhead digital production vital.' },
          ])}
        </div>

        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">Ċ · Ġ · Ħ · Ż — The Complete 30-Letter Maltese Alphabet (<em>L-Alfabet Malti</em>)</h3>
            <span class="lib-val-pill clean">Official 1924 / Akkademja tal-Malti Order</span>
          </div>
          <div class="jp-char-grid">
            ${MT_ALPHA_30.map(([g, p]) => `<div class="jp-char-chip"><span class="jp-glyph" style="font-size:17px">${g}</span><span class="jp-rom">${p}</span></div>`).join('')}
          </div>
        </div>

        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">📜 <em>Il-Kantilena</em> (c. 1470–1485) by Pietru Caxaro — Complete Side-by-Side Text</h3>
            <span class="lib-val-pill clean">Oldest Surviving Literary Text in Maltese · Public Domain</span>
          </div>
          <p class="help-p">Rediscovered in the late 1960s by Godfrey Wettinger and Mikiel Fsadni inside a 1530s Valletta notarial register, <strong><em>Il-Kantilena</em></strong> (“The Song”, incipit <em>Xidew il-qada</em>) by philosopher-poet <strong>Pietru Caxaro</strong> (c. 1400–1485) is a moving 20-line allegory of a house collapsing on loose clay — remarkably written almost entirely in pure Semitic Maltese roots (only <em>vintura</em> is Romance!):</p>
          <div class="poem-parallel">
            <div class="poem-col">
              <div class="poem-col-head">Modern Maltese (<em>Malti</em>)</div>
              ${KANTILENA_STANZAS.map((stanza) => `<p class="poem-stanza" lang="mt">${stanza.map(([mt]) => `<span class="poem-line"><em>${mt}</em></span>`).join('')}</p>`).join('')}
            </div>
            <div class="poem-col">
              <div class="poem-col-head">English Translation</div>
              ${KANTILENA_STANZAS.map((stanza) => `<p class="poem-stanza">${stanza.map(([, en]) => `<span class="poem-line">${en}</span>`).join('')}</p>`).join('')}
            </div>
          </div>
        </div>

        <div class="mini-card help-card">
          <h3>Maltese Bible Translations (<em>Il-Bibbja</em>) — Semitic Purism vs. Modern Vernacular</h3>
          <p class="help-p">For centuries Catholic Malta used the Latin Vulgate and Italian sermons while elites dismissed Maltese as a peasant dialect. Translating Scripture became a defining battleground for Maltese literacy and identity:</p>
          ${kvList([
            { title: '1822 · Mikiel Anton Vassalli — Gospel of St. John (<em>L-Evanġelju ta’ San Ġwann</em>)', badge: 'First Printed Maltese Scripture', body: 'The “Father of the Maltese Language” published a bilingual Maltese–Italian John in London from the Latin Vulgate, funded by the British Church Missionary Society — famously dubbed the “<em>Kafir</em> (infidel) version” by suspicious local clergy!' },
            { title: '1845–1847 · Michael Camilleri — First Complete Maltese New Testament', badge: 'SPCK / Anglican Pioneer', body: 'A Maltese priest who converted to Anglicanism, Camilleri revised Vassalli and translated the entire New Testament (1847, SPCK), the Psalms from Hebrew, and the Anglican Book of Common Prayer into Maltese.' },
            { title: '1929–1959 · Mons. Pietru Pawl Saydon — <em>Il-Kotba Mqaddsa bil-Malti</em>', badge: 'First Full Bible · Semitic Purist Masterwork', badgeClass: 'clean', body: 'Professor of Scripture &amp; Semitic Languages at the Royal University of Malta, Saydon spent 30 years translating the entire Bible directly from Hebrew, Aramaic, and Greek. He deliberately purged Italian/Sicilian loanwords in favour of pure Arabic-derived Maltese roots to mirror Biblical Hebrew cadence — initially lacking official Church backing during the tense Language Question, yet revered ever since for linguistic brilliance.' },
            { title: '1984–Present · Karm Żammit &amp; Malta Bible Society (<em>Għaqda Biblika Maltija</em>) — <em>Il-Bibbja</em>', badge: 'Current Catholic &amp; Ecumenical Standard', badgeClass: 'clean', body: 'Following Vatican II and initial revisions by Fr Karm Żammit, a scholarly committee (led by Fr Carmelo Sant &amp; colleagues) translated afresh from the original languages into clear, natural modern Maltese comfortable with standard Romance loanwords — now the universal parish, school, and liturgical Bible across Malta &amp; Gozo.' },
          ])}
        </div>

        <div class="mini-card help-card">
          <h3>Maltese Literature &amp; Poetry — Public Domain (≤1955 Deaths in 2026) vs. In Copyright</h3>
          <p class="help-p">Under EU <strong>life + 70 years</strong> law, in 2026 only Maltese authors who died on or before <strong>31 December 1955</strong> are in the Public Domain — watch out for major 20th-century icons whose estates remain protected into the 2030s–2040s!</p>
          <div class="help-grid-3">
            <div class="help-step-box">
              <strong>Public Domain (Deaths ≤ 1955)</strong>
              <ul class="help-list">
                <li><strong>Pietru Caxaro</strong> (d. 1485) — <em>Il-Kantilena</em> (c. 1470–1485): 20-line poem rediscovered in the Valletta Notarial Archives in the late 1960s; oldest known text in Maltese!</li>
                <li><strong>Mikiel Anton Vassalli</strong> (1764–1829) — <em>Ktyb yl Klym Malti</em> (1796) &amp; <em>Motti, aforismi e proverbii maltesi</em> (1828)</li>
                <li><strong>Ġan Anton Vassallo</strong> (1817–1868) — Romantic poetry &amp; fables (<em>Ħrejjef u Ċajt</em>)</li>
                <li><strong>Anton Manwel Caruana</strong> (1838–1907) — <em>Ineż Farruġ</em> (1889): first major novel written originally in Maltese (inspired by Manzoni)</li>
                <li><strong>Juann Mamo</strong> (1886–1941) — <em>Ulied in-Nanna Venut fl-Amerka</em> (1930 satire on emigration)</li>
              </ul>
            </div>
            <div class="help-step-box">
              <strong>In Copyright (Post-1955 Deaths &amp; Living Authors)</strong>
              <ul class="help-list">
                <li><strong>Dun Karm Psaila</strong> (1871–1961) — National Poet &amp; anthem <em>L-Innu Malti</em> (<strong>PD 1 Jan 2032!</strong>)</li>
                <li><strong>Ġużè Ellul Mercer</strong> (1897–1961) — <em>Leli ta’ Ħaż-Żgħir</em> (1938 psychological classic; <strong>PD 2032</strong>)</li>
                <li><strong>Rużar Briffa</strong> (1906–1963) — <em>Quo Vadis?</em> &amp; <em>Jum ir-Rebħ</em> lyric poet (<strong>PD 2034</strong>)</li>
                <li><strong>Ninu Cremona</strong> (1880–1972 · PD 2043), <strong>Herbert Ganado</strong> (<em>Rajt Malta Tinbidel</em>, 1974–77), <strong>Anton Buttigieg</strong> (1912–1983, poet &amp; President)</li>
                <li><strong>Frans Sammut</strong> (1945–2011 — <em>Il-Gaġġa</em>, <em>Samuraj</em>), <strong>Oliver Friggieri</strong> (1947–2020 — <em>Fil-Parlament Ma Jikbrux Fjuri</em>)</li>
                <li><strong>Contemporary:</strong> <strong>Walid Nabhan</strong> (EUPL — <em>L-Eżodu taċ-Ċikonji</em>), <strong>Trevor Żahra</strong>, <strong>Immanuel Mifsud</strong> (EUPL), <strong>Clare Azzopardi</strong>, <strong>Adrian Grima</strong>, <strong>Simone Inguanez</strong></li>
              </ul>
            </div>
          </div>
        </div>

        <div class="mini-card help-card">
          <h3>Notable Maltese Publisher Profiles (Scale, Premises &amp; Specialisms)</h3>
          ${kvList([
            { title: 'Merlin Publishers', badge: 'Malta Trade Leader · ~10–15 Staff', badgeClass: 'clean', body: '<strong>Premises:</strong> Blata l-Bajda, Malta (founded 1964) · <strong>Scale:</strong> Leading Maltese independent (~€1M–€2.5M/yr) · <strong>Focus:</strong> Contemporary Maltese fiction (Trevor Żahra, Clare Azzopardi, Loranne Vella), award-winning children’s books, and modern design craft.' },
            { title: 'Klabb Kotba Maltin (KKM) &amp; Midsea Books', badge: 'Historic Heritage Flagship · ~10–15 Staff', badgeClass: 'clean', body: '<strong>Premises:</strong> Santa Venera, Malta (KKM founded 1971) · <strong>Focus:</strong> The archival backbone of Maltese literature, Oliver Friggieri, Dun Karm, Melitensia history, art, and scholarly editions.' },
            { title: 'Horizons', badge: 'Contemporary Literary House · ~5–10 Staff', body: '<strong>Premises:</strong> Qormi, Malta · <strong>Focus:</strong> Literary Maltese novels, poetry, translations (including world classics into Maltese), and non-fiction.' },
            { title: 'Ede Books &amp; Kotba Calleja', badge: 'Artisan Micro-Presses · 1–3 Staff', badgeClass: 'clean', body: '<strong>Premises:</strong> Malta · <strong>Focus:</strong> High-craft avant-garde contemporary literature (Ede Books), bilingual poetry, and curated small-run print + digital editions.' },
            { title: 'BDL Publishing (Book Distributors Ltd) &amp; Malta University Publishing (MUP)', badge: 'Distributor &amp; Academic · 5–20 Staff', body: '<strong>Premises:</strong> San Ġwann (BDL — major local wholesaler &amp; Melitensia press) &amp; University of Malta, Msida (MUP — academic &amp; Maltese linguistics monographs).' },
          ])}
        </div>
      `;
    }

    case 'niche-brythonic':
      return `
        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">Niche: Brythonic Celtic Publishing — Welsh (<code>cy</code>), Cornish (<code>kw</code>) &amp; Breton (<code>br</code>)</h3>
            <span class="lib-val-pill clean">The Complete Living Brythonic Family</span>
          </div>
          <p class="help-p">The <strong>Brythonic (Brittonic)</strong> branch of the Celtic languages — <strong>Welsh (<em>Cymraeg</em> · <code>cy</code>)</strong>, <strong>Cornish (<em>Kernewek</em> · <code>kw</code>)</strong>, and <strong>Breton (<em>Brezhoneg</em> · <code>br</code>)</strong>, alongside extinct northern cousin <strong>Cumbric</strong> (of the <em>Hen Ogledd</em>) — reveals a dramatic publishing experiment: three sister tongues navigating centuries of English and French state pressure with wildly different outcomes. Remarkably, <strong>Amazon KDP supports ALL THREE (Welsh, Cornish, and Breton!)</strong>, and UK/EU <strong>life + 70 years</strong> places authors deceased <strong>≤ 31 December 1955</strong> in the Public Domain as of 2026.</p>
          ${kvList([
            { title: 'Welsh (<em>Cymraeg</em> · <code>xml:lang="cy"</code>) — Thriving State-Backed Literary Giant', badge: '~3.1M Pop · ~538k–850k Speakers', badgeClass: 'clean', body: 'One of Europe’s healthiest minority-language book markets! Subsidised by the <strong>Books Council of Wales (<em>Cyngor Llyfrau Cymru</em>)</strong> and anchored culturally by the annual <strong>National Eisteddfod (<em>Eisteddfod Genedlaethol</em>)</strong> awarding the coveted Crown &amp; Chair for strict-metre (<em>cynghanedd</em>) and free-metre poetry. Watch circumflex vowels <code>â ê î ô û ŵ ŷ</code> (verify <code>ŵ ŷ</code> in Hyperglot — Studio’s bundled <strong>Literata</strong> &amp; <strong>Charis SIL</strong> support them!).' },
            { title: 'Cornish (<em>Kernewek</em> · <code>xml:lang="kw"</code>) — The Modern Revival (<em>Dasserghyans</em>)', badge: '~570k Pop · ~500–2,000 Fluent + Learners', badgeClass: 'clean', body: 'Ceased to be spoken as a traditional community language in the late 18th century, then resurrected in the 20th century from medieval plays and early modern fragments. Small dedicated houses (<em>Kesva an Taves Kernewek</em>, <em>Spyrys a Gernow</em>, Evertype) publish primers, poetry, novels, and translations — though orthography debates (Unified, Kemmyn, Modern/Late, Kernowek Standard, and the 2008 compromise <strong>Standard Written Form / SWF</strong>) remain a recurring market challenge.' },
            { title: 'Breton (<em>Brezhoneg</em> · <code>xml:lang="br"</code>) — Continental Brythonic Under French Centralism', badge: '~4.8M Historic Brittany · ~100k–200k Speakers', badgeClass: 'warn', body: 'Carried across the Channel by British settlers in the 4th–6th centuries CE, Breton is mutually closest to Cornish — yet unlike Welsh enjoys <strong>no co-official national status</strong> under the French Constitution. Despite heavy 20th-century suppression, Brittany sustains an extraordinary grassroots publishing ecosystem powered by <strong>Diwan</strong> immersion schools, <em>Ofis Publik ar Brezhoneg</em>, the Carhaix Book Festival (<em>Festival du Livre en Bretagne</em>), and fierce indie presses. Watch the unique Breton trigraph <code>c’h</code> and <code>ñ</code>.' },
          ])}
        </div>

        <div class="mini-card help-card">
          <h3>How Bible Translations Decided the Fate of Welsh, Cornish &amp; Breton</h3>
          <p class="help-p">Historians routinely point to Tudor Bible translation as the single decisive fork in the road between Welsh survival and Cornish decline:</p>
          ${kvList([
            { title: 'Welsh Bibles (1567 → 1588 → 1620 → 1988/2004 → 2015)', badge: 'Literally Saved Written Welsh!', badgeClass: 'clean', body: '• <strong>1567 (William Salesbury):</strong> First Welsh New Testament (<em>Testament Newydd</em>) &amp; Book of Common Prayer by Act of Parliament.<br/>• <strong>1588 (Bishop William Morgan — <em>Beibl William Morgan</em>):</strong> First complete Welsh Bible from Hebrew &amp; Greek (with Apocrypha) — its majestic prose standardised classical Welsh much as the KJV shaped English.<br/>• <strong>1620 (Richard Parry &amp; John Davies):</strong> Definitive revision used in Welsh chapels and homes for over 350 years.<br/>• <strong>1988 / rev. 2004 (<em>Y Beibl Cymraeg Newydd</em>):</strong> Modern scholarly liturgical standard.<br/>• <strong>2015 (<em>Beibl.net</em>):</strong> Accessible contemporary colloquial Welsh led by Arfon Jones.' },
            { title: 'Cornish Bibles (1549 Tragedy → 2004 NT → 2011 First Full Bible!)', badge: '423 Years After Welsh!', badgeClass: 'warn', body: '• <strong>1549 Prayer Book Rebellion:</strong> When the English Book of Common Prayer was forced on Cornwall, Cornish protesters declared they “utterly refuse this new English” — yet no Tudor Cornish Bible was ever authorised, accelerating language shift (only John Tregear’s homilies &amp; 18th-c. fragments survived).<br/>• <strong>20th-c. Portions:</strong> A. S. D. Smith’s Gospel of Mark (1936) &amp; later Psalms.<br/>• <strong>2004 (<em>An Testament Nowyth</em>):</strong> Full New Testament by Keith Syed &amp; Ray Edwards (<em>Kesva an Taves Kernewek</em> in Kernewek Kemmyn / SWF).<br/>• <strong>2011 (<em>An Beybel Sans</em>):</strong> Cornwall’s <strong>first complete Bible ever</strong>, translated from Hebrew &amp; Greek by linguist <strong>Nicholas Williams</strong> (Kernowek Standard, published by Evertype).' },
            { title: 'Breton Bibles (1827 → 1866 → 1953–1986 → 1982)', badge: 'Scholarly &amp; Catholic Revivals', body: '• <strong>1827 / 1866 (Jean-François Le Gonidec):</strong> Father of modern Breton orthography translated the first complete Breton New Testament (1827) and full Bible (posthumously 1866, supported by Welsh Baptist missionaries!).<br/>• <strong>1953–1986 (<em>Ar Bibl Santel</em> — Maodez Glanndour &amp; <em>Al Liamm</em>):</strong> Landmark modern literary Breton translation from original Hebrew &amp; Greek.<br/>• <strong>1982 (<em>Ar Pevar Aviel</em> / <em>Kenvreuriez ar Brezoneg</em>):</strong> Widely used Catholic liturgical Gospels in natural Léon/Cornouaille Breton.' },
          ])}
        </div>

        <div class="mini-card help-card">
          <h3>Notable Brythonic Works &amp; Poetry — Public Domain (≤1955) vs. In Copyright</h3>
          <div class="help-grid-3">
            <div class="help-step-box">
              <strong>Welsh (<em>Cymraeg</em>)</strong>
              <ul class="help-list">
                <li><strong>PD (≤1955):</strong> <em>Y Gododdin</em> (Aneirin, c. 600), <em>Pedair Cainc y Mabinogi</em>, <strong>Dafydd ap Gwilym</strong> (c. 1315–1350), <strong>Morgan Llwyd</strong> (<em>Llyfr y Tri Aderyn</em>, 1653), <strong>Daniel Owen</strong> (<em>Rhys Lewis</em> 1885, <em>Enoc Huws</em> 1891), <strong>T. Gwynn Jones</strong> (d. 1949), WWI poet <strong>Hedd Wyn</strong> (1887–1917, <em>Y Gadair Ddu</em>)</li>
                <li><strong>In Copyright:</strong> <strong>R. Williams Parry</strong> (d. 1956 · <strong>PD 2027!</strong>), <strong>Waldo Williams</strong> (d. 1971, <em>Dail Pren</em>), <strong>Caradog Prichard</strong> (d. 1980, <em>Un Nos Ola Leuad</em>), <strong>Kate Roberts</strong> (d. 1985, <em>Traed Mewn Cyffion</em>), <strong>Saunders Lewis</strong> (d. 1985, <em>Tynged yr Iaith</em>), <strong>Manon Steffan Ros</strong> (<em>Llyfr Glas Nebo</em>), <strong>Gwyneth Lewis</strong>, <strong>Mererid Hopwood</strong></li>
              </ul>
            </div>
            <div class="help-step-box">
              <strong>Cornish (<em>Kernewek</em>)</strong>
              <ul class="help-list">
                <li><strong>PD (≤1955):</strong> The medieval <em>Ordinalia</em> trilogy (late 14th c.), <em>Beunans Meriasek</em> (1504), <em>Beunans Ke</em> (c. 1500), <strong>Nicholas &amp; John Boson</strong> (<em>Jowan Chy-an-Horth</em>), <strong>Henry Jenner</strong> (1848–1934, <em>Handbook of the Cornish Language</em> 1904)</li>
                <li><strong>In Copyright:</strong> <strong>Robert Morton Nance</strong> (d. 1959 · <strong>PD 2030</strong>, co-founder Gorsedh Kernow), <strong>Edwin Chirgwin</strong> (d. 1960 · <strong>PD 2031</strong>), <strong>Melville Bennetto</strong> (1925–1992, <em>An Gurun Wosek a Geltya</em> 1984 — first full Cornish novel), <strong>Tim Saunders</strong>, <strong>Nicholas Williams</strong> (translations of <em>Alice</em> &amp; <em>The Hobbit</em>), <strong>Pol Hodge</strong>, <strong>Craig Weatherhill</strong> (d. 2020), <strong>Jenefer Lowe</strong></li>
              </ul>
            </div>
            <div class="help-step-box">
              <strong>Breton (<em>Brezhoneg</em>)</strong>
              <ul class="help-list">
                <li><strong>PD (≤1955):</strong> <em>Catholicon</em> (Jehan Lagadeuc, 1499 — first trilingual Breton–French–Latin dictionary!), <strong>Hersart de la Villemarqué</strong> (<em>Barzaz Breiz</em>, 1839), WWI poet <strong>Yann-Ber Kalloc’h</strong> (1888–1917, <em>Ar en Deulin</em>), <strong>Jakez Riou</strong> (d. 1937), <strong>Tangi Malmanche</strong> (d. 1953)</li>
                <li><strong>In Copyright:</strong> <strong>Roparz Hemon</strong> (d. 1978, founder of <em>Gwalarn</em>), <strong>Anjela Duval</strong> (d. 1981, beloved farmer-poet), <strong>Maodez Glanndour</strong> (d. 1986), <strong>Per-Jakez Helias</strong> (d. 1995, <em>Marh ar Lorh / Le Cheval d’orgueil</em>), <strong>Youenn Gwernig</strong>, <strong>Goulc’han Kervella</strong>, <strong>Riwal Huon</strong></li>
              </ul>
            </div>
          </div>
        </div>

        <div class="mini-card help-card">
          <h3>🐉 Classic Short Specimen — Evan James’s <em>Hen Wlad Fy Nhadau</em> (1856, Welsh National Anthem · PD)</h3>
          <div class="poem-parallel">
            <div class="poem-col">
              <div class="poem-col-head">Welsh Original (<em>Cymraeg</em>)</div>
              <p class="poem-stanza" lang="cy">
                <span class="poem-line"><em>Mae hen wlad fy nhadau yn annwyl i mi,</em></span>
                <span class="poem-line"><em>Gwlad beirdd a chantorion, enwogion o fri;</em></span>
                <span class="poem-line"><em>Ei gwrol ryfelwyr, gwladgarwyr tra mâd,</em></span>
                <span class="poem-line"><em>Dros ryddid collasant eu gwaed.</em></span>
              </p>
            </div>
            <div class="poem-col">
              <div class="poem-col-head">English Translation</div>
              <p class="poem-stanza">
                <span class="poem-line">This old land of my fathers is dear unto me,</span>
                <span class="poem-line">A land of bards and singers, famed men of renown;</span>
                <span class="poem-line">Her brave warriors, patriots most noble,</span>
                <span class="poem-line">For freedom they shed their blood.</span>
              </p>
            </div>
          </div>
        </div>

        <div class="mini-card help-card">
          <h3>Notable Brythonic Publishers &amp; Shared Small-Language Threats</h3>
          ${kvList([
            { title: 'Welsh Houses: Gwasg Gomer, Y Lolfa, Barddas &amp; University of Wales Press', badge: 'Wales · 10–40 Staff Each', badgeClass: 'clean', body: '<strong>Y Lolfa</strong> (Talybont, Ceredigion — energetic independent trade/politics/fiction leader), <strong>Gwasg Gomer</strong> (Llandysul), <strong>Cyhoeddiadau Barddas</strong> (poetry &amp; <em>cynghanedd</em>), and <strong>UWP</strong> (Cardiff — scholarly Celtic studies).' },
            { title: 'Cornish Houses: Kesva an Taves Kernewek, Spyrys a Gernow &amp; Evertype', badge: 'Cornwall / Ireland · Micro-Presses', body: 'Small specialist teams and volunteer boards producing Cornish dictionaries, SWF/KS graded readers, poetry, and classic translations.' },
            { title: 'Breton Houses: Al Liamm, An Alarc’h, Skol Vreizh, Keit Vimp Bev &amp; Bannoù-Heol', badge: 'Brittany · Lean Indie Presses', badgeClass: 'clean', body: '<strong>Al Liamm</strong> (flagship Breton literary journal &amp; press since 1945), <strong>An Alarc’h</strong> (Lannion), <strong>Skol Vreizh</strong> (Morlaix), <strong>Keit Vimp Bev</strong> (children’s/youth), and <strong>Bannoù-Heol</strong> (Quimper — comics &amp; Tintin/Asterix in Breton!).' },
            { title: 'Structural Threats Facing Brythonic &amp; Small-Language Niches', badge: 'Shared Challenges', badgeClass: 'warn', body: '• <strong>Aging Native Speaker Base (Breton &amp; Esperanto):</strong> Urgent need to preserve elderly speakers’ idioms and private libraries before house clearances erase unarchived pamphlets and books.<br/>• <strong>Orthography Fragmentation (Cornish &amp; Breton):</strong> Competing spelling standards split tiny reader pools and complicate spellchecking.<br/>• <strong>Dominant-Language Gravity &amp; Subsidy Dependence:</strong> Almost all Welsh, Cornish, and Breton readers are bilingual in English or French — making distinctive cultural identity, audio/e-book accessibility, and lean micropublishing workflows essential to stay viable.' },
          ])}
        </div>
      `;

    case 'niche-gaelic':
      return `
        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">Niche: Goidelic / Gaelic Publishing — Irish (<code>ga</code>), Scottish Gaelic (<code>gd</code>) &amp; Manx (<code>gv</code>)</h3>
            <span class="lib-val-pill clean">The Complete Living Goidelic Family</span>
          </div>
          <p class="help-p">Split cleanly from the Brythonic branch, the three <strong>Goidelic (Gaelic)</strong> Celtic languages — <strong>Irish (<em>Gaeilge</em> · <code>ga</code>)</strong>, <strong>Scottish Gaelic (<em>Gàidhlig</em> · <code>gd</code>)</strong>, and <strong>Manx (<em>Gaelg / Gailck</em> · <code>gv</code>)</strong> — descend from Old Irish and boast one of Europe’s oldest continuous vernacular literary traditions (dating back to the 6th century CE!). Remarkably, <strong>Amazon KDP supports ALL THREE (Irish, Scottish Gaelic, and Manx!)</strong>, and Ireland/UK/Isle of Man <strong>life + 70 years</strong> law places authors deceased <strong>≤ 31 December 1955</strong> in the Public Domain as of 2026.</p>
          ${kvList([
            { title: 'Irish (<em>Gaeilge</em> · <code>xml:lang="ga"</code>) — First Official Language of Ireland &amp; EU Official Language', badge: '~5.4M ROI / 1.9M NI · ~72k Daily Speakers', badgeClass: 'clean', body: 'Anchored in the western <em>Gaeltacht</em> heartlands (Donegal, Connemara, Kerry, Waterford, Meath) plus urban <em>Gaelscoileanna</em> immersion networks. Uses <strong>acute accents (<em>síneadh fada</em>: <code>á é í ó ú</code>)</strong> under the 1958 <em>Caighdeán Oifigiúil</em> (replacing traditional <em>Cló Gaelach</em> insular script and dotted lenition <em>ponc séimhithe</em>). Backed by <strong>Foras na Gaeilge</strong>, <strong>Clár na Leabhar Gaeilge</strong>, and the annual <strong>Oireachtas na Gaeilge</strong> literary awards.' },
            { title: 'Scottish Gaelic (<em>Gàidhlig</em> · <code>xml:lang="gd"</code>) — Highland, Hebridean &amp; Nova Scotia Literary Culture', badge: '~5.5M Scotland · ~70k Speakers (130k Skills)', badgeClass: 'clean', body: 'Strongest in the Outer Hebrides (<em>Na h-Eileanan Siar</em>), Skye, and Glasgow’s urban Gaelic revival — plus historic Canadian Gaelic in Cape Breton, Nova Scotia! Unlike Irish, Scottish Gaelic uses <strong>grave accents (<code>à è ì ò ù</code>)</strong> (never mix up Irish acute and Scottish grave in EPUB proofreading!). Supported by <strong>Comhairle nan Leabhraichean</strong> (The Gaelic Books Council, Glasgow) and <strong>Bòrd na Gàidhlig</strong>.' },
            { title: 'Manx (<em>Gaelg / Gailck</em> · <code>xml:lang="gv"</code>) — Inspiring Island Revival on <em>Ellan Vannin</em>', badge: '~84k Residents · ~1,800–2,200 Speakers', badgeClass: 'clean', body: 'Though the last traditional native speaker (<strong>Ned Maddrell</strong>) passed away in 1974, Manx achieved a celebrated modern revival led by <strong>Bunscoill Ghaelgagh</strong> (Manx-medium primary school), <strong>Culture Vannin</strong>, and <strong>Yn Cheshaght Ghailckagh</strong> (est. 1899). Unlike Irish and Scottish Gaelic, Manx uses a distinctive 17th-century phonetic orthography inspired by English/Welsh spelling (including <code>çh</code> with cedilla — verify in Hyperglot!).' },
          ])}
        </div>

        <div class="mini-card help-card">
          <h3>Goidelic Bible Translations — Irish, Scottish Gaelic &amp; Manx</h3>
          ${kvList([
            { title: 'Irish Bibles (1602 → 1685 → 1981)', badge: 'Bedell’s OT &amp; Maynooth Standard', badgeClass: 'clean', body: '• <strong>1602 (Uilliam Ó Domhnaill / William Daniel):</strong> First Irish New Testament (<em>Tiomna Nuadh</em>), printed in Dublin in insular Gaelic type.<br/>• <strong>1685 (Bishop William Bedell):</strong> First complete Irish Old Testament (translated 1630s–40s with native scholars Murtagh King &amp; Denis Sheridan, finally printed in 1685 funded by scientist Robert Boyle!).<br/>• <strong>1981 (<em>An Bíobla Naofa</em> — Maynooth Bible):</strong> First complete Catholic Irish Bible translated directly from Hebrew &amp; Greek under <strong>Pádraig Ó Fiannachta</strong> — the modern liturgical &amp; literary gold standard.' },
            { title: 'Scottish Gaelic Bibles (1690 → 1767 → 1801/1826 → 1992)', badge: 'Shaped Highland Literacy', badgeClass: 'clean', body: '• <strong>1690 (Robert Kirk):</strong> Adapted the Irish Bible into Roman type for Scottish Highlanders.<br/>• <strong>1767 (James Stuart of Killin):</strong> First truly Scottish Gaelic New Testament.<br/>• <strong>1783–1801 / rev. 1826 (John Stuart of Luss &amp; John Smith):</strong> First complete <strong><em>Am Bìoball Gàidhlig</em></strong> — became the cornerstone of Highland literacy and standard written Scottish Gaelic.<br/>• <strong>1992 (Scottish Bible Society):</strong> Modernised orthography &amp; accessible contemporary <em>Am Bìoball Gàidhlig</em>.' },
            { title: 'Manx Bible — <em>Yn Vible Casherick</em> (1748 → 1767 → 1775)', badge: 'Lifeline of the Manx Revival!', badgeClass: 'clean', body: 'Following Bishop John Phillips’s manuscript Book of Common Prayer (c. 1610) and Bishop Thomas Wilson’s Gospel of Matthew (1748), <strong>Bishop Mark Hildesley</strong> rallied twenty-four Manx clergy to translate the entire Bible into spoken 18th-century Manx (NT 1767, full <strong><em>Yn Vible Casherick</em></strong> 1771–1775). Its massive prose corpus later made the 20th-century Manx revival possible!' },
          ])}
        </div>

        <div class="mini-card help-card">
          <h3>Notable Goidelic Literature &amp; Poetry — Public Domain (≤1955) vs. In Copyright</h3>
          <div class="help-grid-3">
            <div class="help-step-box">
              <strong>Irish (<em>Gaeilge</em>)</strong>
              <ul class="help-list">
                <li><strong>PD (≤1955):</strong> <em>Táin Bó Cúailnge</em> &amp; Ulster/Fenian sagas, <strong>Brian Merriman</strong> (<em>Cúirt an Mheán Oíche</em>, 1780), <strong>Peadar Ua Laoghaire</strong> (d. 1920, <em>Séadna</em> — first modern Irish novel!), <strong>Pádraic Ó Conaire</strong> (d. 1928, <em>Deoraíocht</em>), <strong>Tomás Ó Criomhthain</strong> (d. 1937, <em>An tOileánach</em>), <strong>Muiris Ó Súilleabháin</strong> (d. 1950, <em>Fiche Blian ag Fás</em>)</li>
                <li><strong>In Copyright:</strong> <strong>Peig Sayers</strong> (d. 1958 · <strong>PD 2029!</strong>), <strong>Máirtín Ó Cadhain</strong> (d. 1970 · <strong>PD 2041</strong> — <em>Cré na Cille</em>, Irish modernism’s supreme masterpiece!), <strong>Seán Ó Ríordáin</strong> (d. 1977), <strong>Máirtín Ó Direáin</strong> (d. 1988), <strong>Nuala Ní Dhomhnaill</strong>, <strong>Cathal Ó Searcaigh</strong>, <strong>Alan Titley</strong>, <strong>Darach Ó Scolaí</strong>, <strong>Doireann Ní Ghríofa</strong></li>
              </ul>
            </div>
            <div class="help-step-box">
              <strong>Scottish Gaelic (<em>Gàidhlig</em>)</strong>
              <ul class="help-list">
                <li><strong>PD (≤1955):</strong> <strong>Alasdair mac Mhaighstir Alasdair</strong> (c. 1698–1770, <em>Birlinn Chlann Raghnaill</em>), <strong>Donnchadh Bàn Mac an t-Saoir</strong> (1724–1812, <em>Moladh Beinn Dòbhrain</em>), <strong>Màiri Mhòr nan Òran</strong> (1821–1898), <strong>Iain MacCormaic</strong> (d. 1947, <em>Dùn-Àluinn</em> 1912 — first full Scottish Gaelic novel!)</li>
                <li><strong>In Copyright:</strong> <strong>Somhairle MacGill-Eain / Sorley MacLean</strong> (1911–1996, <em>Dàin do Eimhir</em> — giant of 20th-c. European poetry), <strong>Iain Crichton Smith / Iain Mac a’ Ghobhainn</strong> (d. 1998, <em>An t-Aonaran</em>), <strong>Ruaraidh MacThòmais / Derick Thomson</strong> (d. 2012, <em>Gairm</em>), <strong>Aonghas MacNeacail</strong>, <strong>Meg Bateman</strong>, <strong>Màrtainn Mac an t-Saoir</strong>, <strong>Maracas Mac an Tuairneir</strong></li>
              </ul>
            </div>
            <div class="help-step-box">
              <strong>Manx (<em>Gaelg</em>)</strong>
              <ul class="help-list">
                <li><strong>PD (≤1955):</strong> Traditional <em>carvalyn</em> (Manx religious carols), <strong>Edward Faragher / Ned Beg Hom Ruy</strong> (1831–1908, <em>Skeealyn Aesop</em> &amp; island folklore), <strong>A. W. Moore</strong> (d. 1909, Manx ballad collections), <strong>J. J. Kneen</strong> (d. 1938, Manx grammar &amp; place-names)</li>
                <li><strong>In Copyright:</strong> <strong>Brian Stowell</strong> (1936–2019 — <em>Dunveryssyn yn Tooder-Folley</em>, 2006 first full original novel in Manx!), <strong>Robert Carswell</strong>, <strong>Christopher Lewin</strong>, <strong>Adrian Cain</strong>, and modern Manx translations of world classics &amp; children’s picture books</li>
              </ul>
            </div>
          </div>
        </div>

        <div class="mini-card help-card">
          <h3>☘️ Classic Short Specimen — Pádraig Pearse’s <em>Mise Éire</em> (1912, Irish Classic · PD)</h3>
          <div class="poem-parallel">
            <div class="poem-col">
              <div class="poem-col-head">Irish Original (<em>Gaeilge</em>)</div>
              <p class="poem-stanza" lang="ga">
                <span class="poem-line"><em>Mise Éire:</em></span>
                <span class="poem-line"><em>Sine mé ná an Chailleach Bhéarra.</em></span>
              </p>
              <p class="poem-stanza" lang="ga">
                <span class="poem-line"><em>Mór mo ghlóir:</em></span>
                <span class="poem-line"><em>Mé a rug Cú Chulainn cróga.</em></span>
              </p>
            </div>
            <div class="poem-col">
              <div class="poem-col-head">English Translation</div>
              <p class="poem-stanza">
                <span class="poem-line">I am Ireland:</span>
                <span class="poem-line">I am older than the Old Woman of Beare.</span>
              </p>
              <p class="poem-stanza">
                <span class="poem-line">Great my glory:</span>
                <span class="poem-line">I that bore Cú Chulainn the valiant.</span>
              </p>
            </div>
          </div>
        </div>

        <div class="mini-card help-card">
          <h3>Notable Goidelic Publishers &amp; Niche Challenges</h3>
          ${kvList([
            { title: 'Irish Houses: Cló Iar-Chonnacht, Leabhar Breac, An Gúm, Futa Fata &amp; Éabhlóid', badge: 'Ireland · Lean Specialist Presses', badgeClass: 'clean', body: '<strong>Cló Iar-Chonnacht</strong> (Indreabhán, Connemara — flagship Irish literature &amp; audio), <strong>Leabhar Breac</strong> (literary fiction &amp; world classics translated into Irish), <strong>Futa Fata</strong> (children’s books), <strong>Éabhlóid</strong> (Donegal), and <strong>An Gúm</strong> (state educational &amp; reference publisher since 1926).' },
            { title: 'Scottish Gaelic Houses: Acair, CLÀR, Luath Press &amp; Bradán Press', badge: 'Hebrides / Highlands / Nova Scotia', badgeClass: 'clean', body: '<strong>Acair</strong> (Stornoway, Isle of Lewis — premier Gaelic house since 1977), <strong>CLÀR</strong> (Inverness — contemporary Gaelic fiction &amp; <em>Ur-sgeul</em> series), <strong>Luath Press</strong> (Edinburgh), and <strong>Bradán Press</strong> (Halifax, Nova Scotia — Canadian Gaelic!).' },
            { title: 'Manx Houses: Culture Vannin &amp; Yn Cheshaght Ghailckagh', badge: 'Isle of Man · Cultural Trust &amp; Society', body: 'Dedicated micro-publishing powering bilingual children’s books, learner readers, audio resources, and archival restorations for <em>Ellan Vannin</em>.' },
            { title: 'Key Challenges in Goidelic Micropublishing', badge: 'Shared Pressures', badgeClass: 'warn', body: '• <strong>Gaeltacht / Hebridean Housing &amp; Demographic Pressure:</strong> Traditional heartland communities face steep housing costs and outward migration, shrinking the native-speaker readership pool.<br/>• <strong>Acute vs. Grave vs. Cedilla Proofing:</strong> Confusing Irish acute (<code>á</code>) with Scottish grave (<code>à</code>) or corrupting Manx <code>çh</code> instantly signals amateur production — Studio’s Hyperglot &amp; bundled <strong>Charis SIL / Literata</strong> prevent broken glyphs.<br/>• <strong>Small Print-Run Economics:</strong> Grant schemes (Foras na Gaeilge, Gaelic Books Council, Culture Vannin) plus low-overhead DRM-free EPUB 3 &amp; POD distribution keep niche literary catalogues alive.' },
          ])}
        </div>
      `;

    case 'niche-slavic':
      return `
        <div class="mini-card help-card">
          <h3>Slavic Languages &amp; Publishing — Catholicism (Latin) vs. Orthodoxy (Cyrillic) &amp; Interslavic</h3>
          <p class="help-p">Over <strong>300 million native speakers</strong> across Central, Eastern, and Southeastern Europe speak Slavic languages divided into three branches — <strong>West Slavic</strong> (Polish, Czech, Slovak, Sorbian), <strong>East Slavic</strong> (Russian, Ukrainian, Belarusian), and <strong>South Slavic</strong> (Bulgarian, Macedonian, Serbian, Croatian, Bosnian, Montenegrin, Slovenian). For book publishers and typographers, the single most striking rule of thumb in Slavic Europe is religious history:</p>
          ${callout('best', 'The Historic Script Divide: Roman Catholicism → Latin Alphabet · Eastern Orthodoxy → Cyrillic Script', 'Whether a Slavic country uses the <strong>Latin alphabet</strong> or the <strong>Cyrillic alphabet</strong> was largely determined a millennium ago by which branch of Christianity it adopted after the 1054 East–West Schism:<br/>• <strong>Historically Catholic (and later Protestant-influenced) Slavic lands → Latin script:</strong> Poland (<code>pl</code>), Czechia (<code>cs</code>), Slovakia (<code>sk</code>), Croatia (<code>hr</code>), Slovenia (<code>sl</code>), and Lusatian Sorbia.<br/>• <strong>Historically Eastern Orthodox Slavic lands → Cyrillic script:</strong> Russia (<code>ru</code>), Ukraine (<code>uk</code>), Belarus (<code>be</code>), Bulgaria (<code>bg</code>), North Macedonia (<code>mk</code>), and Serbia (<code>sr</code>) — descended from the 9th-century mission of Saints Cyril &amp; Methodius (Glagolitic) and the First Bulgarian Empire’s Preslav Literary School (Early Cyrillic).<br/>• <strong>Bridge / Digraphia Zone:</strong> Serbian, Bosnian, and Montenegrin stand across the fault line: Serbian officially uses Cyrillic while everyday publishing and web media freely use both Cyrillic and Gaj’s Latin (<em>latinica</em>); Bosnian and Croatian primarily use Latin.')}
          ${kvList([
            { title: 'Polish (język polski · ISO 639-1: pl / 639-2: pol)', badge: '~40M+ Speakers · Latin Script (Catholic Heritage)', badgeClass: 'clean', body: 'Uses Latin script enriched with 9 distinctive diacritics (<code>ą ć ę ł ń ó ś ź ż</code>) and digraphs (<code>cz sz rz dz dż dź ch</code>). Major book market (~£700M+ annual publishing turnover) anchored by <strong>Znak</strong>, <strong>Wydawnictwo Literackie</strong>, <strong>Czarne</strong>, <strong>Rebis</strong>, and <strong>PIW</strong>. Classic PD canon: Adam Mickiewicz (<em>Pan Tadeusz</em>), Bolesław Prus (<em>Lalka</em>), Henryk Sienkiewicz (1905 Nobel, <em>Quo Vadis</em>). Bible landmarks: <strong>Jakub Wujek Bible (1599, Catholic)</strong>, <strong>Gdańsk Bible (1632, Protestant)</strong>, and <strong>Biblia Tysiąclecia (1965 Millennium Bible)</strong>.' },
            { title: 'Czech (čeština · ISO 639-1: cs / 639-2: ces) &amp; Slovak (slovenčina · sk / slk)', badge: '~16M Combined · Háček &amp; Acute Latin', badgeClass: 'clean', body: 'Jan Hus’s 15th-century orthographic reform pioneered the <em>háček</em> caron (<code>č š ž ř ě ň ď ť</code>) that later spread across Central Europe and Interslavic! Czech uses unique <code>ř</code> and ring-u <code>ů</code>; Slovak uses distinctive <code>ľ ĺ ŕ ô ä</code>. Exceptionally high per-capita book readership (~15,000+ new titles/year in Czechia alone; major presses <strong>Albatros</strong>, <strong>Argo</strong>, <strong>Host</strong>, <strong>Odeon</strong>, <strong>Ikar</strong>, <strong>Slovart</strong>). Bible landmarks: the <strong>Bible of Kralice (1579–1593)</strong> — the Czech counterpart to the KJV — plus modern <em>Český ekumenický překlad</em> (1979). Notable PD authors: Karel Čapek (<em>R.U.R.</em>, coined “robot”, d. 1938), Jaroslav Hašek (<em>The Good Soldier Švejk</em>, d. 1923), Božena Němcová, Pavol Országh Hviezdoslav.<br/><strong>Famous Literary Distinction — Franz Kafka (1883–1924):</strong> Although Kafka was born and lived in Prague (Bohemia / Czechoslovakia) and is universally associated with Czech culture, <strong>he wrote all of his masterpieces (<em>Die Verwandlung / The Metamorphosis</em>, <em>Der Prozess / The Trial</em>, <em>Das Schloss / The Castle</em>) in German</strong>, not Czech! Always catalogue Kafka’s originals under <code>xml:lang="de"</code> (and his Czech editions as translations!).' },
            { title: 'East &amp; South Cyrillic Markets (Bulgarian, Serbian, Ukrainian, Russian)', badge: 'Orthodox Cyrillic Heritage · Font Alert', badgeClass: 'warn', body: 'Crucial typography check for EPUB 3: <strong>Bulgarian and Serbian Cyrillic italics differ dramatically from Russian Cyrillic italics</strong> (e.g. upright vs. italic <code>г д и п т</code>)! Always tag <code>xml:lang="bg"</code> or <code>xml:lang="sr"</code> and use a font with OpenType <code>locl</code> Cyrillic localisation (such as Studio’s bundled <strong>Literata</strong> or <strong>Charis SIL</strong>). Historic scripture milestone: the <strong>Ostrog Bible (1581)</strong> — first complete printed Bible in Church Slavonic.' },
            { title: 'Interslavic (Medžuslovjansky / Меджусловјанскы · ISO 639-3: isv)', badge: 'Pan-Slavic Zonal Auxiliary · Dual Script', badgeClass: 'clean', body: 'Developed by linguists Jan van Steenbergen and Vojtěch Merunka (merging Slovianski &amp; Novosloviensky), <strong>Interslavic (<code>isv</code>)</strong> is a naturalistic zonal auxiliary language designed so any Slavic speaker (Polish, Czech, Slovak, Ukrainian, Russian, Serbian, Croatian, Bulgarian) can understand it immediately without prior study — famously featured in the film <em>The Painted Bird</em> (2019). Written seamlessly in both <strong>Latin</strong> (<code>ě č š ž</code>) and <strong>Cyrillic</strong> (<code>ѣ ч ш ж ј љ њ</code>), and now built directly into Studio’s proofing engine alongside Polish, Czech, and Slovak!' },
          ])}
        </div>

        <div class="mini-card help-card">
          <h3>🦅 Classic Short Specimen — Adam Mickiewicz’s <em>Pan Tadeusz</em> (1834, Opening Invocation · PD)</h3>
          <div class="poem-parallel">
            <div class="poem-col">
              <div class="poem-col-head">Polish Original (<em>Polski</em>)</div>
              <p class="poem-stanza" lang="pl">
                <span class="poem-line"><em>Litwo! Ojczyzno moja! ty jesteś jak zdrowie:</em></span>
                <span class="poem-line"><em>Ile cię trzeba cenić, ten tylko się dowie,</em></span>
                <span class="poem-line"><em>Kto cię stracił. Dziś piękność twą w całej ozdobie</em></span>
                <span class="poem-line"><em>Widzę i opisuję, bo tęsknię po tobie.</em></span>
              </p>
            </div>
            <div class="poem-col">
              <div class="poem-col-head">English Translation</div>
              <p class="poem-stanza">
                <span class="poem-line">Lithuania, my homeland! You are like good health:</span>
                <span class="poem-line">How much you must be prized, he only can know</span>
                <span class="poem-line">Who has lost you. Today your beauty in all its splendour</span>
                <span class="poem-line">I see and describe, for I long for you.</span>
              </p>
            </div>
          </div>
        </div>
      `;

    default:
      return '';
  }
}
