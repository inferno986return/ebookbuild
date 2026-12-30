// Dedicated Tiferet Chapter: DRM 101, Voices of Concern, Storefront Shutdowns,
// Shadow Libraries & Piracy Economics (100% table-free, list-first).

export function renderDRMAndOwnershipSection({ kvList, callout, quoteBlock, docFigure }) {
  return `
    <div class="mini-card help-card">
      <div class="mini-card-head">
        <h3 style="margin:0">🔓 DRM 101, Digital Ownership, Storefront Shutdowns &amp; Shadow Libraries</h3>
        <span class="lib-val-pill clean">Balanced Publisher’s Reality Check</span>
      </div>
      <p class="help-p">Every independent publisher eventually confronts the same hard tension: <strong>how do you earn a sustainable living from your craft without treating your paying readers like suspected criminals?</strong> This chapter brings together the landmark essays, real-world e-book shutdown disasters, honest DRM security posture, storefront policies, licensing costs, shadow libraries, and empirical piracy economics so you can make informed, level-headed decisions.</p>
      ${callout('best', 'The Fundamental Paradox of E-Book DRM (The “Analog Hole”)', 'Any e-book that a human eye can read on a screen can be captured and OCR’d in minutes. Consequently, <strong>DRM almost never stops professional pirates</strong> — it primarily taxes honest paying customers with activation failures, device lock-in, and vanishing libraries when storefronts shut down.')}
      ${docFigure?.('assets/docs/DRM-free-label.svg', 'Defective by Design DRM-Free Label', 'The internationally recognised DRM-Free label promoted by the Free Software Foundation’s Defective by Design campaign — signalling that readers truly own their EPUB files.', 'Source: Defective by Design / Free Software Foundation (Wikimedia Commons: File:DRM-free label.en.svg) · Licence: CC BY-SA 3.0 / GFDL.') || ''}
    </div>

    <div class="mini-card help-card">
      <h3>Landmark Concerns &amp; Opinion Pieces on E-Book Ownership</h3>
      ${kvList([
        { title: 'Baldur Bjarnason — E-Book Craft, Platform Decay &amp; Amazon Lock-In', badge: 'Bundled in source/ PDFs!', badgeClass: 'clean', body: 'Icelandic web &amp; e-book technologist whose incisive essays — <em>The End of Ebook Development</em>, <em>The Web and Ebooks Have Little in Common</em>, and <em>Aftermath: Notes on the Amazon Post</em> — dissect why corporate e-reader ecosystems stagnated and why open standards + handcrafted EPUB matter. <button type="button" class="small-btn" data-help-source="source/The end of ebook development.pdf" style="padding:1px 6px;font-size:10.5px">📖 Open in Studio</button> <button type="button" class="small-btn" data-help-source="source/Aftermath – notes on the Amazon post.pdf" style="padding:1px 6px;font-size:10.5px">📖 Aftermath PDF</button>' },
        { title: 'Richard Stallman (RMS), Free Software Foundation (FSF) &amp; Defective by Design (DBD)', badge: 'Digital Restrictions Management', badgeClass: 'warn', body: 'In <em>The Danger of E-Books</em> (bundled in <code>source/ebooks.pdf</code>) and <em>Non-Oppressive E-Books</em>, Stallman and the FSF’s <strong>Defective by Design</strong> campaign argue that DRM strips four centuries-old paper book freedoms: buying anonymously with cash, lending to a friend, keeping permanently without remote deletion or reading-surveillance, and reselling secondhand. <button type="button" class="small-btn" data-help-source="source/ebooks.pdf" style="padding:1px 6px;font-size:10.5px">📖 ebooks.pdf</button> <button type="button" class="small-btn" data-help-url="https://stallman.org/non-oppressive-ebooks.html" style="padding:1px 6px;font-size:10.5px">Stallman ↗</button> <button type="button" class="small-btn" data-help-url="https://www.defectivebydesign.org/" style="padding:1px 6px;font-size:10.5px">DBD ↗</button>' },
        { title: 'Cory Doctorow — Chokepoint Capitalism &amp; Anti-DRM Advocacy (EFF)', badge: 'Publisher Lock-In Warning', badgeClass: 'clean', body: 'Author and EFF adviser Cory Doctorow points out that DRM doesn’t merely hurt readers — <strong>it hurts publishers!</strong> Because DMCA §1201 makes bypassing a retailer’s DRM illegal, Amazon’s DRM locks your readers inside Amazon’s walled garden so they cannot leave for Kobo, Bookshop.org, or your direct webstore without abandoning their paid library.' },
        { title: 'Tor Books, Baen Books &amp; Neil Gaiman — Commercial Proof That DRM-Free Works', badge: 'Industry Pioneers', badgeClass: 'clean', body: '<strong>Baen Books</strong> (since 1999) and Macmillan’s <strong>Tor Books</strong> (since 2012) dropped DRM across their entire e-book lines and saw <em>zero</em> piracy apocalypse — instead gaining fierce reader goodwill and strong direct sales. Neil Gaiman famously noted that lending and unauthorised sharing often act like a public library introducing future paying fans to an author’s backlist.' },
      ])}
    </div>

    <div class="mini-card help-card">
      <h3>Notable E-Book Storefront Shutdowns, Remote Deletions &amp; Sideloading Lockdowns</h3>
      <p class="help-p">Whenever skeptics ask <em>“why do readers care so much about DRM-free EPUBs?”</em>, point them to this real historical ledger:</p>
      ${kvList([
        { title: 'Amazon Kindle Remotely Deletes George Orwell’s <em>1984</em> &amp; <em>Animal Farm</em> (July 2009)', badge: 'Peak Orwellian Irony', badgeClass: 'err', body: 'After discovering a third-party publisher had uploaded editions of Orwell’s novels without US rights, Amazon silently reached into customers’ Kindles over Whispernet and <strong>deleted the paid books (and readers’ notes!)</strong> overnight. Following global uproar, Jeff Bezos issued a rare apology calling it “stupid, thoughtless, and painfully out of line with our principles.” <button type="button" class="small-btn" data-help-url="https://archive.fo/roHyY" style="padding:1px 6px;font-size:10.5px">NYT Archive ↗</button>' },
        { title: 'Microsoft Shuts Down Store Books Library &amp; Removes EPUB Support from Edge (2019)', badge: '“The Books Will Stop Working”', badgeClass: 'err', body: 'In April–July 2019, Microsoft closed its Microsoft Store e-books section and turned off its DRM licence servers. Every legally bought e-book literally ceased to open (Microsoft issued full automatic refunds plus $25 credits for lost highlights/notes), and subsequently stripped the native EPUB reader out of Chromium-based Microsoft Edge. <button type="button" class="small-btn" data-help-url="https://archive.fo/RqF33" style="padding:1px 6px;font-size:10.5px">BBC Archive ↗</button>' },
        { title: 'Amazon Removes “Download &amp; Transfer via USB” (Feb 2025) &amp; Kindle Sideloading Reality', badge: 'Lock-In Tightened', badgeClass: 'warn', body: 'In February 2025, Amazon discontinued the classic <em>Download &amp; Transfer via USB</em> button for purchased Kindle books, preventing buyers from archiving local backup copies of their purchases. <strong>Sideloading status:</strong> You can still sideload <strong>DRM-free EPUBs</strong> onto Kindles via Amazon’s <em>Send to Kindle</em> (auto-converted to KFX) or via USB/Calibre in AZW3/KFX — another huge reason to sell clean DRM-free EPUBs direct!' },
        { title: 'Other Major E-Book Storefront Shutdowns &amp; Casualties', badge: '2012–2024 Graveyard', badgeClass: 'warn', body: '• <strong>Fictionwise &amp; eReader.com (2012):</strong> Beloved indie e-book pioneers acquired and shut down by Barnes &amp; Noble.<br/>• <strong>Sony Reader Store (2014) &amp; Diesel eBooks (2014):</strong> Closed; Sony migrated customers to Kobo.<br/>• <strong>Oyster (2015) &amp; Tesco Blinkbox Books (2015):</strong> Subscription and retail platforms shuttered.<br/>• <strong>Nook UK (2016) &amp; Sainsbury’s eBooks (2016):</strong> Exited the UK market, forcing multi-hop library migrations.<br/>• <strong>Waterstones eBooks:</strong> Retired its proprietary store in favour of Kobo integration.<br/>• <strong>Lesson:</strong> Only a standard, unencrypted <strong>DRM-free EPUB</strong> sitting on your own hard drive is guaranteed to open in 2046!' },
      ])}
    </div>

    <div class="mini-card help-card">
      <div class="mini-card-head">
        <h3 style="margin:0">💬 In Their Own Words — Verbatim Quotes from Cited Anti-DRM, Anti-Piracy &amp; E-Book Works</h3>
        <span class="lib-val-pill clean">Primary-Source Citations</span>
      </div>
      <p class="help-p">Key passages pulled directly from the bundled <code>source/</code> essays and landmark voices cited throughout this handbook:</p>
      ${quoteBlock(
        '“In an age where business dominates our governments and writes our laws, every technological advance offers business an opportunity to impose new restrictions on the public. Technologies that could have empowered us are used to chain us instead… Each one of these infringements makes these ebooks ethically inferior to printed books. We must demand that ebooks respect the whole of readers’ traditional freedom — not one jot less… Ebooks don’t have to attack our freedom (Project Gutenberg’s ebooks don’t), but they will if companies get to decide.”',
        '<strong>Richard Stallman</strong> — <em>The Danger of Ebooks</em> (CC BY 3.0, 2011–2015)',
        '<button type="button" class="small-btn" data-help-source="source/ebooks.pdf" style="padding:1px 6px;font-size:10.5px">📖 Open source/ebooks.pdf</button>'
      )}
      ${quoteBlock(
        '“The more they rely on their private ebook format for some sort of lock-in, the more they cut themselves off [from] a growing ecosystem of ebook production and development tools, which requires them to make their own development tools, which further drives down their margins.”',
        '<strong>Baldur Bjarnason</strong> — <em>Aftermath – Notes on the Amazon Post</em> (20 April 2012)',
        '<button type="button" class="small-btn" data-help-source="source/Aftermath – notes on the Amazon post.pdf" style="padding:1px 6px;font-size:10.5px">📖 Open Aftermath PDF</button>'
      )}
      ${quoteBlock(
        '“When it comes to the nitty gritty of making things, they [websites and ebooks] have about as much in common as a bespoke suit and a woollen cardigan — having the same base materials might be the only thing they have in common.”',
        '<strong>Baldur Bjarnason</strong> — <em>The Web and Ebooks Have Little in Common</em> (7 May 2012)',
        '<button type="button" class="small-btn" data-help-source="source/The web and ebooks have little in common.pdf" style="padding:1px 6px;font-size:10.5px">📖 Open Essay PDF</button>'
      )}
      ${quoteBlock(
        '“We think there is a fundamental misconception about piracy. Piracy is almost always a service problem and not a pricing problem.”',
        '<strong>Gabe Newell</strong> (Co-founder, Valve / Steam) — <em>The Cambridge Student</em> interview (November 2011)'
      )}
      ${quoteBlock(
        '“Obscurity is a far greater threat to authors and creative artists than piracy.”',
        '<strong>Tim O’Reilly</strong> (Founder, O’Reilly Media — DRM-free publisher) — <em>O’Reilly Radar</em>'
      )}
      ${quoteBlock(
        '“Nobody who wouldn’t have bought my book is a lost sale… You don’t lose sales by people lending books. You sell books because people lend books.”',
        '<strong>Neil Gaiman</strong> — <em>Open Rights Group / Bookseller</em> interview (2011)'
      )}
      ${quoteBlock(
        '“DRM doesn’t stop piracy — it stops your customers from leaving your distributor.”',
        '<strong>Cory Doctorow</strong> (Author &amp; EFF) — on DMCA §1201 &amp; <em>Chokepoint Capitalism</em>'
      )}
      ${quoteBlock(
        '“This was stupid, thoughtless, and painfully out of line with our principles.”',
        '<strong>Jeff Bezos</strong> (Amazon CEO) — public apology after remotely deleting George Orwell’s <em>1984</em> from Kindles (July 2009)',
        '<button type="button" class="small-btn" data-help-url="https://archive.fo/roHyY" style="padding:1px 6px;font-size:10.5px">NYT Archive ↗</button>'
      )}
      <details class="mini-card" style="margin-top:10px;padding:10px 12px;background:var(--bg-workbench);border:1px solid var(--border);border-radius:6px">
        <summary style="cursor:pointer;font-weight:700;color:var(--fg-strong);font-size:12.5px">📜 Read Full Verbatim Primary-Source Essay: <em>The Danger of Ebooks</em> — Richard Stallman (CC BY 3.0)</summary>
        <div style="margin-top:10px;font-size:12px;line-height:1.6;color:var(--fg)">
          <p><strong>The Danger of Ebooks</strong></p>
          <p>In an age where business dominates our governments and writes our laws, every technological advance offers business an opportunity to impose new restrictions on the public. Technologies that could have empowered us are used to chain us instead.</p>
          <p><strong>With printed books,</strong></p>
          <ul class="help-list">
            <li>You can buy one with cash, anonymously.</li>
            <li>Then you own it.</li>
            <li>You are not required to sign a license that restricts your use of it.</li>
            <li>The format is known, and no proprietary technology is needed to read the book.</li>
            <li>You have the right to give, lend or sell the book to another.</li>
            <li>You can, physically, copy the book, and it’s sometimes lawful under copyright.</li>
            <li>Nobody has the power to remotely destroy your book.</li>
          </ul>
          <p style="margin-top:8px"><strong>Contrast that with Amazon ebooks (fairly typical):</strong></p>
          <ul class="help-list">
            <li>Amazon requires users to identify themselves to get an ebook.</li>
            <li>In some countries, including the US, Amazon says the user cannot own the ebook.</li>
            <li>Amazon requires the user to accept a restrictive license on use of the ebook.</li>
            <li>The format is secret and only proprietary user-restricting software lawfully supports it.</li>
            <li>The Kindle tells Amazon what page the user is reading, plus any notes the user enters.</li>
            <li>An ersatz “lending” is allowed for some books, for a limited time, but only by specifying by name another user of the same system. No giving or selling.</li>
            <li>Copying the ebook is blocked by Digital Restrictions Management.</li>
            <li>Amazon can remotely delete the ebook using a back door. In 2009, Amazon deleted thousands of copies of George Orwell’s <em>1984</em> this way.</li>
            <li>Amazon can do anything to a Kindle user through a universal back door.</li>
          </ul>
          <p style="margin-top:8px">Each one of these infringements makes these ebooks ethically inferior to printed books. We must demand that ebooks respect the whole of readers’ traditional freedom – not one jot less.</p>
          <p>The ebook companies say these restrictions and assaults are necessary to pay authors. The current copyright system supports those companies handsomely, and most authors badly. We can support authors better in other ways that don’t entail curtailing our freedom, and even legalize sharing. Two methods I’ve suggested are:</p>
          <ul class="help-list">
            <li>To distribute tax funds to authors based on the cube root of each author’s popularity. (<code>http://stallman.org/articles/internet-sharing-license.en.html</code>)</li>
            <li>To design players so users can easily send authors anonymous voluntary payments.</li>
          </ul>
          <p style="margin-top:8px">Ebooks don’t have to attack our freedom (Project Gutenberg’s ebooks don’t), but they will if companies get to decide. It’s up to us to stop them.</p>
          <p class="mini-card-sub" style="margin-top:8px;padding-top:6px;border-top:1px solid var(--border)"><strong>Verbatim Attribution:</strong> Richard Stallman, <em>The Danger of Ebooks</em> (<code>http://stallman.org/articles/ebooks.pdf</code> · bundled in <code>source/ebooks.pdf</code>). Copyright 2011, 2012, 2014, 2015 Richard Stallman. Released under the <strong>Creative Commons Attribution 3.0 (CC BY 3.0)</strong> license.</p>
        </div>
      </details>
    </div>

    <div class="mini-card help-card">
      <h3>DRM 101 — Standards &amp; Real-World Bypass Status Matrix (Security-Audit View)</h3>
      <p class="help-p">Much like an iOS jailbreak compatibility chart, here is the candid, current security posture of every major e-book DRM system — strictly for publisher threat-modelling and format selection:</p>
      ${kvList([
        { title: 'Adobe ADEPT / ACS4 (<code>.acsm</code> · EPUB &amp; PDF)', badge: 'Bypass Status: Long Defeated (Trivial)', badgeClass: 'err', body: '<strong>Used by:</strong> Kobo, Google Play Books, Barnes &amp; Noble (legacy), Bookshop.org (legacy), many library/academic portals. <strong>Reality:</strong> Public decryption tools have existed for over 15 years. Stops zero organised piracy while generating endless customer-support tickets over Adobe ID activation limits.' },
        { title: 'Amazon Kindle DRM (Legacy AZW/KF8 vs. Hardened 2023–2026 KFX)', badge: 'Bypass Status: Legacy Defeated · KFX Cat-and-Mouse', badgeClass: 'warn', body: '<strong>Used by:</strong> Amazon Kindle Store &amp; Kindle Unlimited. <strong>Reality:</strong> Classic MOBI/AZW3/early KFX were long defeated; newer KFX firmware encryption plus the Feb 2025 removal of USB Download raised friction considerably, though older clients/Android extractors remain an active cat-and-mouse arena.' },
        { title: 'Apple FairPlay (Apple Books)', badge: 'Bypass Status: Hardened / Tightly Locked', badgeClass: 'muted', body: '<strong>Used by:</strong> Apple Books (macOS/iOS/iPadOS). <strong>Reality:</strong> Deeply tied to Apple OS keychain &amp; hardware security; the toughest consumer e-book DRM to strip cleanly on current Apple Silicon — at the cost of total Apple ecosystem lock-in (zero native e-ink Kindle/Kobo portability).' },
        { title: 'Readium LCP (Licensed Content Protection · ISO/IEC 23078)', badge: 'Bypass Status: Moderate · Better UX', badgeClass: 'clean', body: '<strong>Used by:</strong> European bookstores, public libraries, Thorium Reader, PocketBook, Vivlio, Cantook. <strong>Reality:</strong> Open-spec, vendor-neutral passphrase DRM created by EDRLab — eliminates hated Adobe IDs! Still vulnerable to the universal analog hole and key extraction, yet far kinder to readers than ACS4.' },
        { title: 'Social DRM / Invisible Watermarking (LemonInk · BookFunnel · BooXtream · Studio ARC)', badge: 'Bypass Status: Zero Friction · Traceable Deterrent', badgeClass: 'clean', body: '<strong>Used by:</strong> Forward-thinking independent presses, O’Reilly, Baen, Pottermore/Wizarding World. <strong>Reality:</strong> Ships a <strong>100% DRM-free EPUB</strong> stamped with subtle buyer/order ex-libris metadata or invisible forensic markers + cryptographic ARC hashes — works on every device forever while deterring casual re-uploading!' },
      ])}
    </div>

    <div class="mini-card help-card">
      <h3>DRM-Free Support by Storefront &amp; Real DRM Licensing Costs</h3>
      ${kvList([
        { title: 'Storefront DRM-Free Policy Matrix', badge: 'Every Major Store Allows DRM-Free!', badgeClass: 'clean', body: '• <strong>Amazon KDP:</strong> Publisher chooses <em>Enable DRM</em> or <em>Do not enable DRM</em> at upload ($0 fee; note Amazon still binds downloads to account delivery).<br/>• <strong>Kobo Writing Life, Apple Books, Google Play Books, Barnes &amp; Noble &amp; Draft2Digital:</strong> All allow opting out of DRM (or enabling store DRM at $0 extra charge to the publisher).<br/>• <strong>Direct Sales (Payhip, WooCommerce, Shopify, Gumroad, Itch.io, BookFunnel):</strong> 100% DRM-free out of the box (with optional Social Watermarking) — keeping 90–95% net revenue!' },
        { title: 'What Commercial DRM Licensing Actually Costs (If Running Your Own Store)', badge: 'Huge Cost Gap!', badgeClass: 'warn', body: '• <strong>Adobe Content Server (ACS):</strong> Historically enterprise-priced at <strong>~$5,000–$10,000+ setup + annual maintenance + per-fulfilment fees</strong> — completely prohibitive for micropublishers.<br/>• <strong>EDRLab Readium LCP:</strong> Open-source codebase, but commercial production certification &amp; hosting require EDRLab membership (typically <strong>~€1,500–€6,000+/yr</strong> tiered by turnover, or hosted SaaS per-transaction fees).<br/>• <strong>Social Watermarking (LemonInk / BookFunnel):</strong> Indie-friendly — roughly <strong>$0.10–$0.25 per watermarked copy</strong> or ~$20–$100/year plans.<br/>• <strong>True DRM-Free (Ebookbuild Studio + ARC Checksums):</strong> <strong>£0 / $0 forever!</strong>' },
      ])}
    </div>

    <div class="mini-card help-card">
      <h3>Centuries of Piracy &amp; Copy-Protection History (From <em>The Pirates of Penzance</em> to Code Wheels)</h3>
      <p class="help-p">Copyright disputes and piracy did not begin with BitTorrent or e-books — they are nearly as old as the printing press itself:</p>
      ${docFigure?.('assets/docs/Home_taping_is_killing_music.png', 'Home Taping Is Killing Music 1980s BPI anti-piracy logo', 'The British Phonographic Industry’s iconic 1980s “Home Taping Is Killing Music” cassette-and-crossbones campaign — later widely parodied as music sales grew alongside blank tape adoption.', 'Source: British Phonographic Industry (1980s) via Wikimedia Commons (Historical commentary / Fair Use; see also Cassette_and_Crossbones.png).') || ''}
      ${kvList([
        { title: '19th-Century Book &amp; Theatre Piracy — Gilbert &amp; Sullivan’s <em>The Pirates of Penzance</em> (1879)', badge: 'Pre-Berne Copyright Chaos', badgeClass: 'warn', body: 'Before the <strong>Berne Convention (1886)</strong> and the US International Copyright Act of 1891 (Chace Act), foreign authors enjoyed <strong>zero copyright protection in the United States</strong>! American publishers routinely pirated Dickens, Trollope, and Gilbert &amp; Sullivan’s smash hit <em>H.M.S. Pinafore</em> without paying a penny. In brilliant self-defence, Gilbert &amp; Sullivan staged a single hasty copyright matinee of <strong><em>The Pirates of Penzance</em></strong> in Paignton, Devon (30 December 1879) one day before its official New York premiere (31 December 1879) to secure simultaneous British and American rights!' },
        { title: 'Software Copy Protection History (1970s–2000s): Code Wheels, Licence Keys &amp; Hostile DRM', badge: 'Customer Friction Legacy', badgeClass: 'warn', body: 'Long before e-book DRM, software publishers cycled through escalating anti-piracy obstacles: printed manual look-ups (<em>“enter word 4 on page 17”</em>), cardboard <strong>code wheels</strong> (such as LucasArts’ iconic <em>Dial-a-Pirate</em> wheel for <em>The Secret of Monkey Island</em> and SSI’s <em>Pool of Radiance</em>), copy-protected floppy disk sectors, 25-character <strong>licence keys</strong>, hardware dongles, invasive kernel drivers (<strong>SecuROM</strong>, <strong>StarForce</strong>, the infamous <strong>2005 Sony BMG CD Rootkit</strong>), and always-online / Denuvo checks. Time and again, the pattern repeated: paying customers endured broken installs, lost wheels, and degraded performance while pirates ran clean, hassle-free builds.' },
      ])}
    </div>

    <div class="mini-card help-card">
      <h3>Shadow Libraries, the “Lost Sale” Fallacy, Piracy Economics &amp; the Attention Economy</h3>
      ${docFigure?.('assets/docs/Swiss_cheese_model.svg', 'Swiss Cheese Model of Lost Sales and Failures', 'James Reason’s Swiss Cheese Model applied to publishing: real lost sales occur when aligned holes across discovery, availability, DRM friction, and pricing/craft let a buyer slip away.', 'Illustration: Ebookbuild Studio (adapted after James Reason, 1990) · Licence: CC0 1.0 Public Domain.', true) || ''}
      ${kvList([
        { title: 'Shadow Libraries &amp; the Legal Crackdown on Anna’s Archive', badge: '2022–2026 Escalation', badgeClass: 'warn', body: 'Major shadow libraries — <strong>Library Genesis (LibGen)</strong>, <strong>Z-Library</strong> (hit by 2022 US DOJ domain seizures and arrests, continuing via Tor/private domains), <strong>Sci-Hub</strong> (academic papers), and <strong>Anna’s Archive</strong> (the massive metasearch preservation project indexing LibGen, Z-Library, Sci-Hub, and Internet Archive) — became flashpoints in both publishing piracy and AI training lawsuits (e.g. <em>Bartz v. Anthropic</em>). Between 2024 and 2026, Anna’s Archive faced escalating <strong>OCLC injunctions, US/EU publisher lawsuits, domain registrar suspensions, Cloudflare/DNS takedowns, and widespread ISP blocks/closures</strong> across the UK and Europe. <em>(Studio retains <strong>MD5</strong> alongside SHA-256 in ARC checksums specifically so publishers can verify whether their files were indexed or leaked!)</em>' },
        { title: 'The “Lost Sale” Fallacy &amp; the Swiss Cheese Model of Disasters', badge: 'Logic · James Reason · Bibis-Go', badgeClass: 'warn', body: 'Industry trade groups routinely multiply pirated downloads by full retail price and claim “billions in lost sales.” Logically, this commits the <strong>Lost Sale Fallacy</strong>: it is notoriously difficult to <strong>prove a negative</strong>, and you can never prove that someone who downloaded a free copy would otherwise have bought your book at full RRP (many downloaders cannot afford it, live in geo-blocked territories, or are merely sampling something they would never have risked £15 on blind). Worse, the fallacy ignores the upside: <strong>exposure frequently <em>increases</em> sales</strong> via word-of-mouth, backlist discovery, and sequel purchases (as Tim O’Reilly famously observed: <em>“Obscurity is a far greater threat to authors than piracy”</em>).<br/><br/><strong>Swiss Cheese Model of Lost Sales (James Reason):</strong> Treat real lost sales the same way aviation safety engineers treat disasters — using Reason’s <strong>Swiss Cheese Model</strong>! A genuine lost sale almost never comes from a single cause (like piracy alone); it happens when holes align simultaneously across multiple defensive slices: <em>(1) poor discoverability/cover positioning</em> + <em>(2) missing territory/storefront availability (e.g. KDP language exclusion)</em> + <em>(3) punishing DRM/activation friction</em> + <em>(4) mismatched pricing or poor craft</em>. Plug those controllable slices first — see the <strong>Bibis-Go documentation</strong> for a full deep dive into the Swiss Cheese Model and systems failure analysis!' },
        { title: 'Piracy Statistics — Do Pirates Actually Buy More Content? (TorrentFreak &amp; EU Commission)', badge: 'Surprising Empirical Findings', badgeClass: 'clean', body: 'Counter-intuitively, major independent studies regularly reported by <strong>TorrentFreak</strong> — including the landmark <strong>2017 European Commission / Ecorys €360,000 study</strong> (30,000+ EU citizens), Columbia University’s American Assembly, and UK IPO / Ofcom trackers — found <strong>no statistically robust proof that online piracy reduces aggregate book or media sales</strong> (outside narrow blockbuster theatrical windows). Even more strikingly, studies repeatedly show that <strong>people who pirate media frequently spend <em>more</em> money legally buying books, music, and games than non-pirates</strong> — they are heavy cultural “super-consumers” who sample widely, run into regional blocks/DRM walls, and happily pay for authors and editions they value!' },
        { title: 'The Attention Economy &amp; Brave — Official Web Browser of Motley Press', badge: '🦁 Motley Press Official Browser', badgeClass: 'clean', body: 'In the modern <strong>Attention Economy</strong>, digital files are infinitely copyable — the truly scarce resource is <strong>human attention and trust</strong>! Most of the commercial web monetises attention through invasive surveillance ads and tracking pixels. <strong>Brave Browser</strong> (co-founded by Brendan Eich, creator of JavaScript and co-founder of Mozilla) flips that model: built-in <strong>Brave Shields</strong> block intrusive ads, trackers, and fingerprinting out of the box for faster, calmer research and reading, while optional privacy-respecting <strong>Brave Rewards (BAT)</strong> reimagines creator tipping without surveillance capitalism — making <strong>Brave the official web browser of Motley Press</strong>. <button type="button" class="small-btn" data-help-url="https://brave.com/" style="padding:1px 6px;font-size:10.5px">🦁 Brave.com ↗</button>' },
        { title: 'The Tiferet (Balanced) Micropublisher Strategy', badge: 'Win on Craft &amp; Trust', badgeClass: 'clean', body: 'Don’t waste £5,000 on DRM that gets stripped in 10 seconds anyway — and don’t lose sleep chasing every mirror site. Instead: <strong>(1) ship DRM-free EPUBs</strong> with superior archival craft, verified footnotes, and handsome covers; <strong>(2) price fairly &amp; distribute globally</strong> so readers never have to pirate due to geo-blocks; <strong>(3) retain MD5/SHA-256 ARC hashes</strong> and file targeted DMCA notices only where commercial counterfeit clones (e.g. Amazon KDP scrapers) directly siphon your sales!' },
      ])}
    </div>

    <div class="mini-card help-card">
      <h3>DMCA Weaponised as Censorship — Landmark Creator Case Studies</h3>
      <p class="help-p">While the DMCA (§512) was designed to curb commercial piracy, automated takedown systems make it trivially easy for thin-skinned companies to abuse copyright claims to silence honest criticism and bad reviews:</p>
      ${kvList([
        { title: 'Wild Games Studio (<em>Day One: Garry’s Incident</em>) vs. TotalBiscuit (Oct 2013 · RIP John Bain)', badge: 'Textbook DMCA Censorship Backlash', badgeClass: 'err', body: 'After legendary games critic <strong>John “TotalBiscuit” Bain</strong> (1984–2018) published a blunt, thoroughly lawful critical review of <em>Day One: Garry’s Incident</em>, Wild Games Studio filed a retaliatory YouTube copyright/DMCA claim to pull the negative video offline. TotalBiscuit publicly exposed the abuse, triggering a massive Streisand-Effect firestorm that forced the developer to retract the claim and apologise — cementing the case as a permanent warning against silencing critics with copyright.' },
        { title: 'Digital Homicide vs. James Stephanie Sterling (<em>The Jimquisition</em>, 2014–2017)', badge: 'SLAPP Suit + DMCA Abuse', badgeClass: 'err', body: 'Following scathing reviews of <em>The Slaughtering Grounds</em>, developer Digital Homicide escalated from retaliatory DMCA takedowns to a $10M–$15M defamation lawsuit against critic James Stephanie Sterling — and even attempted to subpoena 100 Steam users for negative comments! Valve permanently severed ties with Digital Homicide and pulled its catalogue from Steam, and the lawsuit was dismissed with prejudice in 2017.' },
        { title: 'What Independent Book Publishers Must Know (DMCA §512(f) &amp; §512(g))', badge: 'Know Your Defences', badgeClass: 'clean', body: 'Book critics, literary essayists, and restoration editors face similar risks from abusive takedown bots. Under <strong>17 U.S.C. §512(g)</strong> you may file a sworn <strong>Counter-Notice</strong> against bogus US takedowns, and under <strong>§512(f)</strong> parties who <em>knowingly materially misrepresent</em> infringement (including ignoring obvious Fair Use — see <em>Lenz v. Universal Music Corp.</em>, 2015) face statutory liability for damages and legal fees.' },
      ])}
    </div>

    <div class="mini-card help-card">
      <div class="mini-card-head">
        <h3 style="margin:0">🧠 Primer: Logical Argumentation, Cognitive Biases, Fallacies &amp; Socratism</h3>
        <span class="lib-val-pill clean">Full Guide in Bibis-Go →</span>
      </div>
      <p class="help-p">Sharp editorial prose — whether writing book introductions, historical essays, legal/copyright commentary, or evaluating industry claims like the Lost Sale Fallacy — rests on disciplined critical thinking. Here is Studio’s concise desk reference; for a <strong>comprehensive, full-length guide</strong>, see <strong>Bibis-Go</strong>!</p>
      ${kvList([
        { title: 'Core Logical Argumentation &amp; Burden of Proof', badge: 'Foundations', badgeClass: 'clean', body: '• <strong>Structure:</strong> <em>Premises → Inference → Conclusion</em> (check both <strong>validity</strong> — does the conclusion follow? — and <strong>soundness</strong> — are the premises actually true?).<br/>• <strong>Modes:</strong> <em>Deductive</em> (general rule → necessary conclusion), <em>Inductive</em> (observations → probabilistic generalisation), and <em>Abductive</em> (inference to the best explanation, paired with Occam’s Razor).<br/>• <strong>Burden of Proof:</strong> Rests on the claimant making a positive assertion — demanding that critics “prove a negative” (e.g. proving piracy didn’t cost a hypothetical sale) is an illicit reversal of proof.' },
        { title: 'High-Frequency Logical Fallacies to Spot &amp; Avoid', badge: 'Editorial Radar', badgeClass: 'warn', body: '<strong>Ad Hominem</strong> (attacking the speaker, not the argument) · <strong>Straw Man</strong> (distorting an opponent’s claim into an easier target) · <strong>False Dilemma</strong> (pretending only two extreme choices exist) · <strong>Post Hoc Ergo Propter Hoc</strong> (assuming correlation/sequence equals causation) · <strong>Motte-and-Bailey</strong> (retreating from a bold claim to a trivial truism when challenged) · <strong>Appeal to Authority / Popularity</strong> · <strong>Begging the Question</strong> (circular reasoning) · <strong>Slippery Slope</strong> · <strong>No True Scotsman</strong> · <strong>Hasty Generalisation</strong>.' },
        { title: 'Cognitive Biases Every Publisher &amp; Historian Battles', badge: 'Mental Hygiene', body: '<strong>Confirmation Bias</strong> (seeking only evidence that fits prior beliefs) · <strong>Survivorship Bias</strong> (studying only breakout bestsellers while ignoring 10,000 identical failed books) · <strong>Sunk Cost Fallacy</strong> (pouring more cash into a doomed ad campaign or print run because you already spent £1,000) · <strong>Dunning–Kruger Effect</strong> · <strong>Availability Heuristic</strong> · <strong>Anchoring</strong> · <strong>Hindsight Bias</strong> · <strong>Pareidolia</strong> (finding patterns in noise).' },
        { title: 'Socratism (The Socratic Method / <em>Elenchus</em>)', badge: 'Disciplined Inquiry', badgeClass: 'clean', body: 'Named for Socrates (470–399 BC): testing beliefs through calm, probing questions rather than shouting assertions — <em>“Define that term precisely. What evidence would change your mind? If we apply that same principle universally, does it contradict something else you hold true?”</em> Indispensable for fair, steel-manned non-fiction commentary.' },
      ])}
      <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:10px;padding-top:8px;border-top:1px solid var(--border)">
        <button type="button" class="small-btn btn-primary" data-help-jump="external-apps">📘 See Bibis-Go (Comprehensive Argumentation &amp; Biases Guide) →</button>
        <button type="button" class="small-btn" data-help-url="https://www.defectivebydesign.org/">🚫 Defective by Design (FSF) ↗</button>
        <button type="button" class="small-btn" data-help-url="https://stallman.org/non-oppressive-ebooks.html">📜 Stallman: Non-Oppressive E-Books ↗</button>
        <button type="button" class="small-btn" data-help-url="https://www.edrlab.org/readium-lcp/">🔐 EDRLab Readium LCP ↗</button>
        <button type="button" class="small-btn" data-help-url="https://torrentfreak.com/">📰 TorrentFreak ↗</button>
        <button type="button" class="small-btn" data-help-url="https://brave.com/">🦁 Brave Browser ↗</button>
        <button type="button" class="small-btn" data-help-url="https://www.eff.org/issues/drm">⚖ EFF on DRM ↗</button>
      </div>
    </div>
  `;
}
