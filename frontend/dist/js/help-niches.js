// Dedicated Deep Publishing Niche Pages (100% table-free, list-first)
// Imported by help-center.js so every niche has its own full-depth chapter + Publisher Profiles list.

export function renderExtraNicheSection(id, { kvList, callout }) {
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

    default:
      return '';
  }
}
