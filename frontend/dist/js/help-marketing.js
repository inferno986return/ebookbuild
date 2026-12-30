// Bibis-Go-Style Marketing, Positioning & Consultative Sales Playbook
// Tailored specifically for Independent Authors & Micropublishers (Ebookbuild Studio's core audience).
// 100% table-free, list/card-first, with pipeline visual, CAC/backend economics, verbatim quotes & copyable canvases.

export function renderMarketingPlaybookSection({ kvList, callout, codeBlock, quoteBlock }) {
  return `
    <div class="mini-card help-card">
      <div class="mini-card-head">
        <h3 style="margin:0">📈 Indie Author &amp; Micropublisher Marketing Playbook (Bibis-Go Edition)</h3>
        <span class="lib-val-pill clean">Pipeline · StoryBrand · 1-Page Plan · Lean · SPIN · CAC</span>
      </div>
      <p class="help-p">Most marketing advice is written either for venture-backed corporations with £500k ad budgets or for hype-driven social-media grifters. <strong>Independent authors and 1–5 person micropublishers</strong> — the prime demographic for Ebookbuild Studio — play a fundamentally different game: <strong>low fixed overheads, unmistakable craft differentiation, owned reader newsletters, and long-tail backend compounding.</strong></p>
      <p class="help-p">Written in the practical, no-fluff <strong>Bibis-Go</strong> reference style, this chapter combines the universal <strong>Prospect → Lead → Customer → Backend Pipeline</strong> with <strong>Building a StoryBrand</strong>, <strong>The 1-Page Marketing Plan</strong>, <strong>Lean Marketing</strong>, <strong>SPIN Selling</strong>, and indie force multipliers from <strong>Godin, Cialdini, Dunford, Sharp, Gaughran, Voss, and Hormozi</strong> — complete with verbatim quotes and copyable templates.</p>
      ${quoteBlock(
        '“The aim of marketing is to know and understand the customer so well the product or service fits him and sells itself.”',
        '<strong>Peter F. Drucker</strong> — <em>Management: Tasks, Responsibilities, Practices</em> (1973)'
      )}
      ${callout('best', 'The Micropublisher Marketing Equation (Do These 4 Things in Order)', '<strong>1. Clarity Before Traffic (StoryBrand + Positioning):</strong> Fix your cover, hook, and blurb before spending £1 on ads.<br/><strong>2. Pipeline &amp; Owned Audience (Hook → Email List → Backend):</strong> Move strangers into leads via a free hook, nurture them on a newsletter you own, and earn your profit on repeat backend sales.<br/><strong>3. Consultative B2B &amp; Institutional Leverage (SPIN Selling + Voss):</strong> Win bookshops, museum/heritage gift shops, libraries, societies, and typesetting clients without pushy gimmicks.<br/><strong>4. Wide Physical &amp; Mental Availability (Sharp + Gaughran + ONIX 3.0):</strong> Pair distinctive house design with global DRM-free distribution.')}
    </div>

    <div class="mini-card help-card">
      <div class="mini-card-head">
        <h3 style="margin:0">0 · The Universal Reader Pipeline, Email Lists &amp; Why Backend Sales Always Win</h3>
        <span class="lib-val-pill clean">Prospects → Leads → Customers → Backend</span>
      </div>
      <p class="help-p">Before touching any tactic or ad platform, internalise the <strong>five-stage customer pipeline</strong> that governs every healthy press — from a solo debut author to Oxford University Press:</p>

      <div class="mkt-pipeline">
        <div class="mkt-stage">
          <div class="mkt-stage-num">Stage 1 · Suspects</div>
          <div class="mkt-stage-title">Cold Strangers</div>
          <div class="mkt-stage-body">Readers in your genre or niche who have never heard of you or your imprint yet. Zero trust; cold “Buy Now!” shouts bounce off.</div>
        </div>
        <div class="mkt-stage">
          <div class="mkt-stage-num">Stage 2 · Prospects</div>
          <div class="mkt-stage-title">Targeted Prospects</div>
          <div class="mkt-stage-body">People actively reading your topic/genre who encounter your <strong>Hook</strong> — a striking cover, essay, podcast interview, or shared excerpt.</div>
        </div>
        <div class="mkt-stage">
          <div class="mkt-stage-num">Stage 3 · Leads</div>
          <div class="mkt-stage-title">Email List &amp; Newsletter</div>
          <div class="mkt-stage-body">Prospects raise their hand for a free <strong>Reader Magnet</strong> (Chapter 1, archival map, companion short) and join your <strong>owned email list</strong>.</div>
        </div>
        <div class="mkt-stage">
          <div class="mkt-stage-num">Stage 4 · Front-End</div>
          <div class="mkt-stage-title">First-Time Customers</div>
          <div class="mkt-stage-body">Warm leads buy a low-friction entry edition (£2.99–£4.99 DRM-free EPUB or Book 1). Their trust barrier is broken!</div>
        </div>
        <div class="mkt-stage">
          <div class="mkt-stage-num">Stage 5 · Backend</div>
          <div class="mkt-stage-title">Repeat Fans &amp; Patrons</div>
          <div class="mkt-stage-body">Delighted buyers purchase <strong>Books 2–10, omnibuses, 5×8″ print+EPUB bundles, signed editions, or B2B press services</strong> at near-zero CAC!</div>
        </div>
      </div>

      ${callout('warn', 'The Universal Law of Acquisition Cost (CAC) vs. Backend Sales', '<strong>New Customer Acquisition Cost (CAC) is ALWAYS dramatically higher than selling to an existing customer — no matter the industry, business size, budget, or company lifespan.</strong> Whether you are a 1-person indie author, a 5-person heritage press, a corner coffee shop, or a 100-year-old multinational:<br/>• Winning a brand-new stranger costs <strong>5× to 25× more</strong> in time, ad spend, metadata friction, and trust-building than inviting a happy past reader to buy your next release.<br/>• <strong>Front-end sales</strong> (Book 1, discounted e-book promos, sample chapters) exist primarily to <em>acquire a reader cheaply and prove your craft</em>.<br/>• <strong>Backend sales</strong> (series read-through, backlist catalogues, direct print+DRM-free EPUB bundles, omnibus box sets, companion study guides, and institutional/B2B contracts) are <strong>always easier to close and generate the overwhelming majority of sustainable profit!</strong>')}

      ${kvList([
        { title: 'The Hook (Lead Magnet) → Email List &amp; Newsletter Engine', badge: 'Asset You Own Forever', badgeClass: 'clean', body: 'Social-media algorithms throttle organic reach to 1–5% of your followers and can suspend accounts overnight. An <strong>email newsletter list</strong> is a direct, portable publishing channel you own 100%. Place a clear, irresistible <strong>Hook</strong> on your website, author bio, <em>and</em> the front &amp; back matter of every EPUB/paperback (e.g. <em>“Get the free DRM-free companion dossier + Chapter 1 of our next restoration at yourpress.com/gift”</em>).' },
        { title: 'What Makes an Indie Newsletter Readers Actually Open?', badge: '80% Value · 20% Offer', body: 'Don’t only email once a year to yell “BUY MY BOOK!”. Send a calm monthly or fortnightly dispatch sharing <strong>real editorial craft</strong>: strange archival discoveries, typography behind-the-scenes, book recommendations, cover previews, and excerpts — then naturally mention new releases and bundles.' },
        { title: 'The Back-Matter Backend Flywheel (Highest ROI in Publishing)', badge: 'Near-£0 Cost', badgeClass: 'clean', body: 'The exact second a reader finishes the final sentence of Book 1 is peak emotional goodwill. Put a clean, clickable <strong>“Continue the Journey / Next in the Catalogue”</strong> page immediately after the closing paragraph (before long appendices!) linking straight to Book 2, your direct bundle store, and your newsletter hook.' },
      ])}

      ${quoteBlock(
        '“Trying to sell to someone who doesn’t know, like, and trust you is like asking someone to marry you on the first date.”',
        '<strong>Allan Dib</strong> — <em>The 1-Page Marketing Plan</em> (2016)'
      )}
    </div>

    <div class="mini-card help-card">
      <div class="mini-card-head">
        <h3 style="margin:0">🛡 Systems Resilience: Avoiding Single Points of Failure (SPOFs), Growth Curves &amp; the Pareto Principle</h3>
        <span class="lib-val-pill clean">IT Redundancy × Business · Log vs. Exponential · 80/20</span>
      </div>
      <p class="help-p">In IT engineering, a <strong>Single Point of Failure (SPOF)</strong> — one unbacked-up server, one fragile network switch, one expired TLS certificate — is treated as an existential defect. <strong>Allan Dib</strong> brings that exact same systems-architecture discipline to small businesses and micropublishers: <em>never build your entire livelihood on a single fragile pillar!</em></p>
      ${callout('warn', 'The Tiferet Balance: Don’t Become Over-Reliant on Existing Customers Alone!', 'Yes, backend sales to existing readers are always cheaper and easier than winning brand-new ones — <strong>but never mistake that for an excuse to stop acquiring fresh readers!</strong> Every reader base experiences natural attrition (people move on, change tastes, retire, or pass away). <strong>A business is never truly standing still: it is always either growing or shrinking — either slowly or quickly.</strong> Healthy presses run <em>both</em> engines in parallel: steady front-end acquisition feeding new prospects into the top of the pipeline, AND high-margin backend offers serving returning fans.')}
      ${kvList([
        { title: '1. Eliminate Single Points of Failure (SPOFs) Across Your Press', badge: 'The Worst Number Is 1', badgeClass: 'err', body: 'Audit your publishing business like an SRE auditing production uptime:<br/>• <strong>Storefront SPOF:</strong> 100% of sales on Amazon KDP (one automated bot ban or KDP Select change zeroes revenue overnight) → <em>Redundancy:</em> Go wide (Kobo, Apple, Google Play, IngramSpark, libraries) + own a direct DRM-free webstore.<br/>• <strong>Traffic / Lead SPOF:</strong> 100% reliant on one social network or one ad platform → <em>Redundancy:</em> Maintain at least 3+ independent lead pillars (owned email list, newsletter swaps, BookBub/retail metadata, evergreen SEO essays, institutional/SPIN outreach).<br/>• <strong>Customer / Title SPOF:</strong> Dependent on one single whale client, one distributor, or one standalone book → <em>Redundancy:</em> Build a diversified reader base and a multi-title backlist.' },
        { title: '2. Growth &amp; Decline Curves — Logarithmic vs. Exponential', badge: 'Know Which Curve You’re On', badgeClass: 'clean', body: 'Not all growth (or decline) behaves the same way mathematically:<br/>• <strong>Logarithmic Growth (Fast Early Pop → Flattening Ceiling):</strong> Classic standalone-book curve — you launch to friends, family, or one tiny exhausted niche, see an exciting Week 1 spike, and then plateau flat because you aren’t adding new readers or follow-up titles.<br/>• <strong>Exponential Growth (Quiet Start → Compounding Flywheel):</strong> Classic multi-book &amp; newsletter curve — slow and unglamorous at Books 1–2, then compounding dramatically at Books 4–10 as every new title cross-sells the backlist, every happy reader refers peers, and evergreen assets stack on top of one another.<br/>• <strong>Slow vs. Rapid Decline:</strong> Neglecting new lead acquisition, letting back-matter links rot, or abandoning your newsletter triggers <em>slow, silent shrinkage</em>; getting wiped out by an unmitigated SPOF (e.g. single-platform ban) triggers <em>sudden exponential collapse</em>.' },
        { title: '3. The Pareto Principle (80/20 &amp; Fractal 64/4 Rule) — Focus Without Fragility', badge: 'Vilfredo Pareto (1896)', badgeClass: 'clean', body: 'Across economics, software, and publishing, outputs rarely distribute evenly — roughly <strong>20% of causes drive ~80% of outcomes</strong> (and applied recursively, <strong>20% of 20% = ~4% of actions drive 80% of 80% = ~64% of results!</strong>):<br/>• <strong>Catalogue 80/20:</strong> Often 20% of your titles generate 80% of profit — double down on companion editions, box sets, and translations of proven winners.<br/>• <strong>Reader 80/20:</strong> Your top ~20% of superfans (newsletter subscribers &amp; direct-bundle collectors) drive the lion’s share of backend revenue and organic reviews.<br/>• <strong>Effort 80/20 (With SPOF Guardrails!):</strong> Ruthlessly prune the distracting 80% of low-ROI busywork — <em>while keeping at least 3 resilient, proven marketing pillars active</em> so Pareto focus never accidentally creates a Single Point of Failure.' },
      ])}
    </div>

    <div class="mini-card help-card">
      <div class="mini-card-head">
        <h3 style="margin:0">1 · Building a StoryBrand (Donald Miller · SB7 Framework for Book Blurbs &amp; Imprints)</h3>
        <span class="lib-val-pill clean">Narrative Positioning · SB7</span>
      </div>
      ${quoteBlock(
        '“If you confuse, you’ll lose… The customer is the hero, not your brand.”',
        '<strong>Donald Miller</strong> — <em>Building a StoryBrand</em> (2017; 2.0 ed. 2025)'
      )}
      <p class="help-p">Most authors and small presses instinctively make <strong>themselves</strong> the hero of their website and book blurb (<em>“Founded in 2024, our passionate press uses bespoke typography…”</em>). Donald Miller’s <strong>StoryBrand 7-Part Framework (SB7)</strong> flips the camera: <strong>your reader is the Hero; your book and imprint are the Guide.</strong></p>
      ${kvList([
        { title: 'Beat 1 · A Character (The Reader Wants Something Specific)', badge: 'Hero = Reader', badgeClass: 'clean', body: 'Open with the reader’s concrete desire — not your biography. <em>Archival press example:</em> “A faithful, beautifully typeset edition of a forgotten classic you can actually keep forever.” <em>Genre fiction example:</em> “A taut, late-night mystery you can’t put down.”' },
        { title: 'Beat 2 · Has a Problem (External · Internal · Philosophical)', badge: '3 Levels of Tension', badgeClass: 'warn', body: 'Readers buy to resolve an <strong>Internal</strong> frustration, not just an External defect:<br/>• <strong>External Problem:</strong> Sloppy auto-OCR public-domain reprints, broken footnotes, locked DRM files, or bland algorithm-chasing fiction.<br/>• <strong>Internal Problem:</strong> Feeling cheated after spending hard-earned money and precious reading hours on an ugly, disposable file.<br/>• <strong>Philosophical Problem:</strong> Great literature and craft shouldn’t be mangled by lazy scrapes or rented behind corporate DRM walls.' },
        { title: 'Beat 3 · Meets a Guide (Your Imprint = Empathy + Authority)', badge: 'Empathy + Proof', badgeClass: 'clean', body: 'Never brag — pair <strong>Empathy</strong> (<em>“We got tired of broken OCR scans and disappearing digital libraries too”</em>) with quiet, verifiable <strong>Authority</strong> (primary-source facsimiles, zero-error EPUBCheck 3.3 validation, archival notes, transparent colophon, real reader reviews).' },
        { title: 'Beat 4 · Who Gives Them a Plan (3 Simple Steps + Risk-Reversal)', badge: 'Remove Friction', body: 'Give the reader a 3-step stepping-stone path across the creek: <em>1. Read Chapter 1 free (no strings) → 2. Choose DRM-free EPUB, 5×8″ Paperback, or Print+Digital Bundle → 3. Read on any device and own it for life.</em> Add an agreement plan (e.g. <em>“Zero DRM · Instant download · Clean refunds”</em>).' },
        { title: 'Beat 5 · And Calls Them to Action (Direct CTA + Transitional CTA)', badge: 'Two Buttons Always', badgeClass: 'clean', body: '• <strong>Direct CTA (for ready buyers):</strong> High-contrast, unambiguous — <em>“Buy the DRM-Free Edition (£4.99)”</em> or <em>“Order 5×8″ Paperback”</em>.<br/>• <strong>Transitional CTA (for curious browsers — your Pipeline Hook!):</strong> Low-commitment on-ramp — <em>“Download Free Sample Chapter &amp; Editorial Notes”</em> in exchange for their email address.' },
        { title: 'Beat 6 · That Helps Them Avoid Failure (The Stakes)', badge: 'Gentle Urgency', body: 'Name one or two realistic downsides of settling for inferior alternatives: reading corrupt text with missing lines, losing annotations when a locked storefront shuts down, or missing the definitive historical context.' },
        { title: 'Beat 7 · And Ends in a Success (The Transformation)', badge: 'Aspirational Identity', badgeClass: 'clean', body: 'Paint the clear “after” picture: a lasting, reference-grade book on their shelf or e-reader, fresh insight they can share with fellow enthusiasts, and a trusted independent press whose next release they eagerly anticipate.' },
      ])}
      ${codeBlock('Copyable StoryBrand (SB7) Book Blurb, One-Liner & Landing Page Template', 'markdown', `## Imprint One-Liner (Problem → Solution → Result)
Most [TARGET READERS] are frustrated by [EXTERNAL/INTERNAL PROBLEM, e.g. sloppy OCR reprints and locked DRM e-books].
At [IMPRINT NAME], we craft [SOLUTION, e.g. zero-error, DRM-free archival editions with primary-source notes]
so you can [RESULT, e.g. read with confidence and own your library forever].

## Book Page / Blurb SB7 Blueprint
1. HOOK (Character + Desire): Looking for [SPECIFIC READING EXPERIENCE]?
2. PROBLEM (Stakes): Too many editions suffer from [SPECIFIC PAIN — broken text / flat clichés / missing context].
3. GUIDE (Empathy + Proof): Restored/written from [PRIMARY SOURCE / EXPERTISE], with [KEY CRAFT FEATURE — e.g. 40 archival annotations & custom maps].
4. 3-STEP PLAN: [1] Sample Chapter 1 free → [2] Pick DRM-free EPUB or 5×8″ Print → [3] Keep forever on any e-reader.
5. DIRECT CTA: [Buy Now — DRM-Free EPUB / Paperback]
   TRANSITIONAL CTA (HOOK): [Get Free Chapter 1 + Companion Guide by Email]
6. SUCCESS: Build a library worth keeping — and rediscover [SUBJECT/GENRE] the way it was meant to be read.`)}
      <p class="mini-card-sub" style="margin-top:8px"><em>Citation:</em> Miller, D. (2017; 2.0 ed. 2025). <em>Building a StoryBrand: Clarify Your Message So Customers Will Listen</em>. HarperCollins Leadership. ISBN 978-0-7180-3332-3.</p>
      <div style="margin-top:6px;display:flex;gap:5px;flex-wrap:wrap">
        <button type="button" class="small-btn" data-help-url="https://www.amazon.co.uk/s?k=Building+a+StoryBrand+Donald+Miller">Amazon ↗</button>
        <button type="button" class="small-btn" data-help-url="https://www.audible.co.uk/search?keywords=Building+a+StoryBrand+Donald+Miller">Audible ↗</button>
        <button type="button" class="small-btn" data-help-url="https://uk.bookshop.org/search?keywords=Building+a+StoryBrand">Bookshop.org ↗</button>
        <button type="button" class="small-btn" data-help-url="https://openlibrary.org/search?q=Building+a+StoryBrand+Donald+Miller">Open Library ↗</button>
      </div>
    </div>

    <div class="mini-card help-card">
      <div class="mini-card-head">
        <h3 style="margin:0">2 · Allan Dib — The 1-Page Marketing Plan &amp; Lean Marketing (Direct-Response Engine)</h3>
        <span class="lib-val-pill clean">9-Square System · 80/20 Speedboat</span>
      </div>
      <p class="help-p">StoryBrand sharpens <em>what</em> you say; <strong>Allan Dib</strong>’s <em>The 1-Page Marketing Plan</em> (2016) and <em>Lean Marketing</em> (2024) give indie authors and micropublishers a calm, repeatable <strong>direct-response operating system</strong> — pairing seamlessly with Studio’s <strong>CRM → Business &amp; ITILv5</strong> workspace.</p>

      <h4 style="margin:12px 0 6px;font-size:12.5px;color:var(--accent)">Part A · The 1-Page Marketing Plan (9 Squares Tailored to Indie Books)</h4>
      ${callout('note', 'Lesson Learned the Hard Way (2015) — Why Small Companies MUST Niche', 'Back in <strong>2015</strong>, when first asked to reach out to prospects without any prior marketing training, untargeted broad outreach quickly proved how exhausting spray-and-pray selling is: massive effort, low reply rates, and weak fit. That hard-won lesson explains why <strong><em>The 1-Page Marketing Plan</em></strong> sits at the heart of this handbook: <strong>small presses and solo authors cannot out-spend giant corporations, so they MUST niche.</strong> Focusing sharply on one hungry, well-defined audience delivers by far the highest <strong>effort-to-value ratio</strong> in business!')}
      <p class="mini-card-sub" style="margin-bottom:6px"><strong>PHASE 1 · BEFORE (Strangers → Prospects)</strong></p>
      <ol class="help-list">
        <li><strong>Square 1 · Target Market (Niche &amp; PVP Index)</strong>: Never publish “for general readers”. Score every book concept on Dib’s <strong>PVP Index</strong> — <em>Personal fulfilment</em> (will you still care in 3 years?), <em>Value to the marketplace</em> (does a hungry niche exist?), and <em>Profitability</em> (will they pay sustainably for print, bundles, or series?).</li>
        <li><strong>Square 2 · Compelling Message</strong>: One unmistakable promise per title (use the StoryBrand SB7 template above!). Avoid clever-but-vague literary riddles on your sales page — clarity converts far better than mystery.</li>
        <li><strong>Square 3 · Media to Reach Prospects</strong>: Go where your niche <em>already congregates</em> — specialist reader newsletters, BookBub, niche podcasts, heritage/academic/Esperanto forums, museum gift shops, and ultra-clean BISAC/Thema + ONIX 3.0 metadata.</li>
      </ol>

      <p class="mini-card-sub" style="margin:10px 0 6px"><strong>PHASE 2 · DURING (Prospects → Leads → First-Time Buyers)</strong></p>
      <ol class="help-list" start="4">
        <li><strong>Square 4 · Lead Capture (Your Hook!)</strong>: Offer a genuine, zero-fluff <strong>Lead Magnet</strong> — a DRM-free sample chapter, companion novella, annotated bibliography, historical map, or Esperanto/typography primer — to invite prospects onto your own email list.</li>
        <li><strong>Square 5 · Lead Nurturing (“The Infrastructure of Trust”)</strong>: Run a calm 4–5 email automated welcome sequence sharing the story behind the book, restoration/research snapshots, and reader excerpts — building warmth so launch emails feel like letters from a favourite editor, not spam.</li>
        <li><strong>Square 6 · Sales Conversion</strong>: Strip away buyer friction: genre-accurate cover thumbnail (legible at 120 px wide!), crisp blurb, transparent DRM-free ownership, clear format choices (EPUB / 5×8″ Paperback / Hardback), and honest early ARC reviews.</li>
      </ol>

      <p class="mini-card-sub" style="margin:10px 0 6px"><strong>PHASE 3 · AFTER (Buyers → Repeat Backend Customers &amp; Referrers)</strong></p>
      <ol class="help-list" start="7">
        <li><strong>Square 7 · World-Class Experience (Craft Is Marketing!)</strong>: Zero EPUBCheck errors, working nested TOC, real small caps, crisp Kindle Paperwhite contrast, verified links, and a warm colophon/editorial voice. Readers immediately recognise a press that cares.</li>
        <li><strong>Square 8 · Increasing Customer Lifetime Value (CLV · Backend Sales!)</strong>: Because acquiring a new customer is always vastly pricier than serving an existing one, your real margin lives here! Offer series read-through links in back-matter, omnibus editions, signed print + DRM-free e-book bundles, companion study guides, or freelance press services (OCR, archival typesetting, EPUB 3 production).</li>
        <li><strong>Square 9 · Orchestrating &amp; Stimulating Referrals</strong>: End every book with a polite, human back-matter note inviting an honest review and linking directly to the next title + newsletter; cultivate a loyal ARC reader street team (tracked cleanly with Studio’s ARC SHA-256/MD5 checksums); run cross-promotions with non-competing peer authors.</li>
      </ol>

      <h4 style="margin:14px 0 6px;font-size:12.5px;color:var(--accent)">Part B · Lean Marketing (2024) — Speedboat Agility &amp; Compounding Assets</h4>
      ${kvList([
        { title: 'Build Evergreen Marketing Assets, Not Exhausting Campaigns', badge: 'Compounding > Treadmill', badgeClass: 'clean', body: 'A social-media post dies in 6–24 hours. A permanent <strong>back-matter reader magnet</strong>, a rich evergreen essay/reference guide on your imprint website, a well-crafted Amazon/Kobo series page, and clean <strong>ONIX 3.0</strong> feeds work silently for 5–10+ years.' },
        { title: 'Speedboat Agility vs. Corporate Cruise Ships', badge: 'Fast MVP Tests', body: 'Legacy publishers take 18 months to notice a cover isn’t working. Micropublishers can A/B test two blurbs, subtitles, or cover concepts with a £20 test or a 200-subscriber poll in 48 hours <em>before</em> committing to a print run.' },
        { title: 'The 80/20 &amp; 64/4 Rule (Pareto Squared)', badge: 'Cut 80% of Busywork', badgeClass: 'warn', body: 'Roughly <strong>4% of marketing activities generate ~64% of indie book revenue</strong>. For most micropublishers, those four high-leverage levers are: <strong>(1) killer cover + hook</strong>, <strong>(2) owned email list</strong>, <strong>(3) back-matter backend read-through across a catalogue</strong>, and <strong>(4) wide retail/library metadata</strong>. Drop every vanity channel you hate!' },
        { title: 'Own Your Platform &amp; Run Calm Systems', badge: 'Anti-Fragile Press', body: 'Storefront rules and ad costs change overnight; your direct reader email list, domain name, and Studio SQLite CRM/ITILv5 service workflows belong to you permanently.' },
      ])}

      ${codeBlock('Copyable 1-Page Indie Book & Imprint Marketing Plan Canvas', 'markdown', `# 1-PAGE MARKETING PLAN — [BOOK TITLE / IMPRINT]
## BEFORE (Strangers → Prospects)
1. Target Niche (PVP Score /10): [Who buys this exact book? Where do they hang out?]
2. Core Message (1 Sentence):    [StoryBrand one-liner / unmistakable hook]
3. Top 3 Reach Channels:         [e.g. Newsletter swaps, BookBub, niche podcast/society]

## DURING (Prospects → Leads → Front-End Buyers)
4. Lead Magnet Hook (Free):      [e.g. Free DRM-free Chapter 1 + Historical Map PDF]
5. Newsletter Nurture (4 Emails):[E1 Deliver gift → E2 Craft story → E3 Excerpt → E4 Soft offer]
6. Conversion Page Checklist:    [ ] Thumbnail-tested cover  [ ] SB7 blurb  [ ] DRM-free badge  [ ] 5+ ARC reviews

## AFTER (Buyers → Backend Sales & Referrers)
7. World-Class Craft Delivery:   [ ] 0 EPUBCheck errors  [ ] E-Ink tested  [ ] Clean colophon & TOC
8. Backend CLV Offer (Next Step):[Link in back-matter to Book 2 / Print+EPUB Bundle / Omnibus]
9. Referral System:              [Polite back-matter review ask + ARC team + 2 peer author swaps]`)}
      <p class="mini-card-sub" style="margin-top:8px"><em>Citations:</em> Dib, A. (2016). <em>The 1-Page Marketing Plan</em>. Successwise (ISBN 978-1-989025-01-7); Dib, A. (2024). <em>Lean Marketing: More Leads. More Profit. Less Marketing.</em> Page Two (ISBN 978-1-77458-420-0).</p>
      <div style="margin-top:6px;display:flex;gap:5px;flex-wrap:wrap">
        <button type="button" class="small-btn" data-help-url="https://www.amazon.co.uk/s?k=1-Page+Marketing+Plan+Allan+Dib">Amazon (1-Page) ↗</button>
        <button type="button" class="small-btn" data-help-url="https://www.amazon.co.uk/s?k=Lean+Marketing+Allan+Dib">Amazon (Lean) ↗</button>
        <button type="button" class="small-btn" data-help-url="https://www.audible.co.uk/search?keywords=Allan+Dib+Marketing">Audible ↗</button>
        <button type="button" class="small-btn" data-help-url="https://uk.bookshop.org/search?keywords=Allan+Dib">Bookshop.org ↗</button>
      </div>
    </div>

    <div class="mini-card help-card">
      <div class="mini-card-head">
        <h3 style="margin:0">3 · SPIN Selling (Neil Rackham · Consultative Sales for Bookshops, Museums, Libraries &amp; B2B)</h3>
        <span class="lib-val-pill clean">35,000-Call Research · Zero Sleaze</span>
      </div>
      ${quoteBlock(
        '“In larger sales, the buyer’s perception of the value of the problem must be greater than the cost of the solution.”',
        '<strong>Neil Rackham</strong> — <em>SPIN Selling</em> (McGraw-Hill, 1988)'
      )}
      <p class="help-p">Single-copy retail sales are automated by good covers and blurbs — but <strong>your highest-margin, most reliable publishing cashflow often comes from larger B2B &amp; institutional deals</strong>: independent bookshop displays, museum &amp; heritage gift shops, church/university bulk orders, library catalogue acquisitions, or freelance EPUB/OCR/typesetting contracts! Neil Rackham’s landmark Huthwaite study of <strong>35,000+ real sales calls</strong> proved that cheesy “always be closing” pressure tactics <em>destroy</em> trust in larger sales. Instead, win calmly by guiding buyers from <em>Implied Need</em> to <em>Explicit Need</em> using four question stages:</p>
      ${kvList([
        { title: 'S · Situation Questions (Establish Context — Keep Brief!)', badge: 'Do Homework First', body: 'Gather essential facts without interrogating the buyer (research their catalogue/website beforehand!).<br/><em>Bookshop / Museum example:</em> “How are you currently sourcing local-history or classic paperback editions for your autumn table?”<br/><em>B2B Typesetting client example:</em> “How are your backlist PDFs currently converted into accessible EPUB 3 files for European Accessibility Act compliance?”' },
        { title: 'P · Problem Questions (Surface Quiet Friction)', badge: 'Uncover Dissatisfaction', badgeClass: 'warn', body: 'Explore where current suppliers or workflows fall short.<br/><em>Bookshop / Museum example:</em> “Do wholesaler margins, print quality, or unpredictable POD delivery times ever make stocking niche local titles awkward?”<br/><em>B2B Typesetting example:</em> “How often do automated exports fail EPUBCheck or render broken footnotes and Greek/Cyrillic text on Kindle?”' },
        { title: 'I · Implication Questions (Make the Hidden Cost Vivid)', badge: 'Highest-Leverage Stage!', badgeClass: 'clean', body: 'Help the buyer weigh the knock-on consequences of leaving the problem unsolved — never lecture, just ask thoughtfully.<br/><em>Museum / Library example:</em> “When visitors pick up a low-grade scraped reprint with OCR errors, what impression does that leave of your museum’s curation?”<br/><em>B2B Typesetting example:</em> “If a distributor rejects your ONIX/EPUB feed two weeks before launch — or EU retailers delist non-accessible files — what does that delay cost your launch schedule?”' },
        { title: 'N · Need-Payoff Questions (Let the Buyer Voice the Value!)', badge: 'Buyer Pulls You In', badgeClass: 'clean', body: 'Shift to positive outcomes so the buyer explains <em>in their own words</em> why your book or service helps.<br/><em>Bookshop / Museum example:</em> “If we supplied a locally curated, archival 5×8″ edition at a straight 45% non-returnable discount with zero wholesaler lag, how well would that fit your gift display?”<br/><em>B2B Typesetting example:</em> “How much calmer would launch month be if every chapter came back hand-typeset, zero-error EPUBCheck 3.3 verified, and EAA accessibility-tagged from one studio?”' },
      ])}
      ${codeBlock('Copyable SPIN Consultative Outreach & Call Script (Bookshops, Heritage Shops & B2B Clients)', 'text', `1. WARM OPENER (Respect Time + Context):
   "Hi [Name] — I noticed [Specific compliment about their shop/catalogue/press].
    I run [Imprint/Studio], specialising in [Niche]. Could I ask two quick questions
    to see if our [Book/Service] is even relevant for you?"

2. SITUATION (1–2 max):
   "How do you currently stock [niche topic] titles / handle [EPUB/archival production]?"

3. PROBLEM:
   "Where do you run into the biggest headaches with [quality / margins / turnaround / accessibility]?"

4. IMPLICATION:
   "When [that headache] happens, how does that affect [reader trust / staff time / launch dates]?"

5. NEED-PAYOFF:
   "If you had [concrete craft outcome — e.g. zero-error archival editions at 45% margin /
    fixed-price EPUB 3.3 turnaround], what difference would that make this quarter?"

6. LOW-FRICTION ADVANCE (Never a Sleazy Hard Close — Ask for One Clear Next Step):
   "Would it be helpful if I posted you a complimentary physical reading copy /
    ran a free 1-chapter Pre-Flight audit on one of your backlist titles this week?"`)}
      <p class="mini-card-sub" style="margin-top:8px"><em>Citation:</em> Rackham, N. (1988). <em>SPIN Selling</em>. McGraw-Hill. ISBN 978-0-07-051113-2.</p>
      <div style="margin-top:6px;display:flex;gap:5px;flex-wrap:wrap">
        <button type="button" class="small-btn" data-help-url="https://www.amazon.co.uk/s?k=SPIN+Selling+Neil+Rackham">Amazon ↗</button>
        <button type="button" class="small-btn" data-help-url="https://www.audible.co.uk/search?keywords=SPIN+Selling+Neil+Rackham">Audible ↗</button>
        <button type="button" class="small-btn" data-help-url="https://uk.bookshop.org/search?keywords=SPIN+Selling+Neil+Rackham">Bookshop.org ↗</button>
        <button type="button" class="small-btn" data-help-url="https://openlibrary.org/search?q=SPIN+Selling+Neil+Rackham">Open Library ↗</button>
      </div>
    </div>

    <div class="mini-card help-card">
      <div class="mini-card-head">
        <h3 style="margin:0">4 · Indie Author &amp; Micropublisher Force Multipliers (8 Proven Playbooks)</h3>
        <span class="lib-val-pill clean">Godin · Cialdini · Dunford · Sharp · Gaughran · Voss · Hormozi · Jones</span>
      </div>
      ${quoteBlock(
        '“Don’t find customers for your products, find products for your customers.”',
        '<strong>Seth Godin</strong> — <em>This Is Marketing</em> (Portfolio, 2018)'
      )}
      <p class="help-p">Pair your Pipeline + StoryBrand + 1-Page Plan + SPIN foundation with these eight practical indie-publishing multipliers:</p>
      ${kvList([
        { title: '1. Smallest Viable Audience &amp; Permission Marketing — Seth Godin (<em>This Is Marketing</em>, 2018; <em>Purple Cow</em>, 2003)', badge: 'Niche Devotion', badgeClass: 'clean', body: '<strong>Indie Application:</strong> You do not need 1,000,000 casual readers to run a thriving micropress — 1,000 true fans who buy every book you release can sustain an imprint! Make every edition <em>remarkable</em> (literally worth remarking upon: bilingual facing text, restored engravings, archival maps, bespoke commentary) for a tight, enthusiastic tribe.<br/><em>Citation:</em> Godin, S. (2018). <em>This Is Marketing</em>. Portfolio. ISBN 978-0-525-54083-0.<br/><div style="margin-top:5px;display:flex;gap:5px;flex-wrap:wrap"><button type="button" class="small-btn" data-help-url="https://www.amazon.co.uk/s?k=This+Is+Marketing+Seth+Godin">Amazon ↗</button><button type="button" class="small-btn" data-help-url="https://www.audible.co.uk/search?keywords=This+Is+Marketing+Seth+Godin">Audible ↗</button><button type="button" class="small-btn" data-help-url="https://uk.bookshop.org/search?keywords=This+Is+Marketing+Seth+Godin">Bookshop.org ↗</button></div>' },
        { title: '2. Seven Ethical Persuasion Triggers — Robert B. Cialdini (<em>Influence</em>, 1984 / Expanded 2021)', badge: 'Psychology of Reader Trust', body: '<strong>Indie Application:</strong><br/>• <strong>Reciprocity:</strong> Give away a genuinely generous free sample chapter, glossary, or essay before asking for a sale.<br/>• <strong>Social Proof:</strong> Display honest reader quotes and verified editorial blurbs prominently near the Buy button.<br/>• <strong>Authority:</strong> Show your scholarship transparently — primary sources, ISBN/ONIX metadata, clean bibliography, and a handsome colophon.<br/>• <strong>Commitment &amp; Consistency:</strong> Invite tiny low-risk steps (read sample → join newsletter → buy Book 1 → collect the series).<br/>• <strong>Liking &amp; Unity:</strong> Write like a real, generous human editor sharing a common passion with readers.<br/>• <strong>Scarcity (Honest Only!):</strong> Genuine numbered/signed first printings or limited museum-partner editions — never fake countdown timers.<br/><em>Citation:</em> Cialdini, R. B. (2021). <em>Influence, New and Expanded</em>. Harper Business. ISBN 978-0-06-293765-0.<br/><div style="margin-top:5px;display:flex;gap:5px;flex-wrap:wrap"><button type="button" class="small-btn" data-help-url="https://www.amazon.co.uk/s?k=Influence+Robert+Cialdini">Amazon ↗</button><button type="button" class="small-btn" data-help-url="https://www.audible.co.uk/search?keywords=Influence+Robert+Cialdini">Audible ↗</button><button type="button" class="small-btn" data-help-url="https://uk.bookshop.org/search?keywords=Influence+Robert+Cialdini">Bookshop.org ↗</button></div>' },
        { title: '3. Category Positioning — Al Ries &amp; Jack Trout (<em>Positioning</em>) &amp; April Dunford (<em>Obviously Awesome</em>)', badge: 'Own a Mental Shelf', badgeClass: 'clean', body: '<strong>Indie Application:</strong> Run Dunford’s 5-step positioning lens on your imprint: <em>(1) Competitive Alternatives</em> (sloppy Amazon PD scrapes / big-5 DRM books) → <em>(2) Unique Attributes</em> (hand-checked XHTML, archival notes, DRM-free) → <em>(3) Value</em> (permanence &amp; reading pleasure) → <em>(4) Best-Fit Customer</em> (collectors, scholars, serious genre readers) → <em>(5) Market Category</em> (position as <strong>“Handcrafted Archival &amp; Independent Editions”</strong>, never “cheap e-books”).<br/><em>Citations:</em> Ries, A. &amp; Trout, J. (2001). <em>Positioning</em>. McGraw-Hill (ISBN 978-0-07-137358-6); Dunford, A. (2019). <em>Obviously Awesome</em>. Ambient Press (ISBN 978-1-9990230-0-3).<br/><div style="margin-top:5px;display:flex;gap:5px;flex-wrap:wrap"><button type="button" class="small-btn" data-help-url="https://www.amazon.co.uk/s?k=Obviously+Awesome+April+Dunford">Amazon (Dunford) ↗</button><button type="button" class="small-btn" data-help-url="https://www.audible.co.uk/search?keywords=Obviously+Awesome+April+Dunford">Audible ↗</button><button type="button" class="small-btn" data-help-url="https://www.amazon.co.uk/s?k=Positioning+Ries+Trout">Amazon (Ries &amp; Trout) ↗</button></div>' },
        { title: '4. Distinctive Brand Assets &amp; Wide Availability — Byron Sharp (<em>How Brands Grow</em>, OUP 2010)', badge: 'Ehrenberg-Bass Science', body: '<strong>Indie Application:</strong> Think of <strong>Penguin Classics</strong>, <strong>NYRB Classics</strong>, or <strong>Fitzcarraldo Editions</strong> — you recognise them from 20 feet away! Sharp’s empirical research proves sustainable growth relies on <strong>Mental Availability</strong> (consistent house spine layout, signature colour band, unmistakable colophon logo across every book) and <strong>Physical Availability</strong> (being easy to find &amp; buy across KDP, Kobo, Apple, Google Play, IngramSpark, libraries, and your direct webstore).<br/><em>Citation:</em> Sharp, B. (2010). <em>How Brands Grow</em>. Oxford University Press. ISBN 978-0-19-557356-5.<br/><div style="margin-top:5px;display:flex;gap:5px;flex-wrap:wrap"><button type="button" class="small-btn" data-help-url="https://www.amazon.co.uk/s?k=How+Brands+Grow+Byron+Sharp">Amazon (Sharp) ↗</button><button type="button" class="small-btn" data-help-url="https://uk.bookshop.org/search?keywords=How+Brands+Grow+Byron+Sharp">Bookshop.org ↗</button></div>' },
        { title: '5. Indie Book Launch &amp; Read-Through Mechanics — David Gaughran (<em>Let’s Get Digital</em> &amp; <em>BookBub Ads Expert</em>)', badge: 'Built for Indie Authors', badgeClass: 'clean', body: '<strong>Indie Application:</strong> Gaughran is the gold standard for real-world self-publishing mechanics: <strong>don’t burn cash on paid ads for Book 1 alone</strong> — wait until you have 3+ books or a strong bundle so backend read-through pays back front-end CAC! Use <strong>clean genre-matching covers &amp; BISAC/Thema categories</strong>, clickable <strong>back-matter links</strong> straight to Book 2 and your newsletter, <strong>BookFunnel / StoryOrigin newsletter swaps</strong>, and targeted <strong>BookBub Featured Deals / Ads</strong>.<br/><em>Citation:</em> Gaughran, D. (2020). <em>Let’s Get Digital</em> (4th ed., ISBN 978-1-9162041-1-9).<br/><div style="margin-top:5px;display:flex;gap:5px;flex-wrap:wrap"><button type="button" class="small-btn" data-help-url="https://www.amazon.co.uk/s?k=Lets+Get+Digital+David+Gaughran">Amazon (Gaughran) ↗</button><button type="button" class="small-btn" data-help-url="https://davidgaughran.com/">David Gaughran Site ↗</button></div>' },
        { title: '6. Tactical Empathy &amp; Calibrated Negotiation — Chris Voss (<em>Never Split the Difference</em>, 2016)', badge: 'Printers, Estates &amp; Rights', body: '<strong>Indie Application:</strong> Essential whenever negotiating short-run print quotes, cover-illustration licences, literary estate clearances, or distributor terms. Use <strong>Mirroring</strong> (repeat the last 1–3 critical words), <strong>Labelling</strong> (<em>“It sounds like minimum bindery setup is your tightest constraint…”</em>), and <strong>Calibrated “How / What” Questions</strong> (<em>“How can we structure a 250-copy print run so it works cleanly for both of us?”</em>) instead of haggling angrily.<br/><em>Citation:</em> Voss, C. (2016). <em>Never Split the Difference</em>. Harper Business. ISBN 978-0-06-240780-1.<br/><div style="margin-top:5px;display:flex;gap:5px;flex-wrap:wrap"><button type="button" class="small-btn" data-help-url="https://www.amazon.co.uk/s?k=Never+Split+the+Difference+Chris+Voss">Amazon (Voss) ↗</button><button type="button" class="small-btn" data-help-url="https://www.audible.co.uk/search?keywords=Never+Split+the+Difference+Chris+Voss">Audible ↗</button><button type="button" class="small-btn" data-help-url="https://uk.bookshop.org/search?keywords=Never+Split+the+Difference+Chris+Voss">Bookshop.org ↗</button></div>' },
        { title: '7. Irresistible Direct-to-Reader Bundles — Alex Hormozi (<em>$100M Offers</em>, 2021)', badge: 'High-Margin Direct Store', body: '<strong>Indie Application:</strong> Never compete with Amazon purely on lowest price! On your own direct storefront (Payhip, WooCommerce, Shopify, BookFunnel), stack high-value, zero-marginal-cost digital bonuses onto physical editions: e.g. <strong>5×8″ Paperback + Instant DRM-Free EPUB &amp; PDF + Printable Archival Map/Glossary + Signed Ex-Libris Bookplate</strong>. Readers get far more value, and you keep <strong>90–95% net margin</strong> while building a direct backend relationship.<br/><em>Citation:</em> Hormozi, A. (2021). <em>$100M Offers</em>. Acquisition.com. ISBN 978-1-7374757-4-3.<br/><div style="margin-top:5px;display:flex;gap:5px;flex-wrap:wrap"><button type="button" class="small-btn" data-help-url="https://www.amazon.co.uk/s?k=100M+Offers+Alex+Hormozi">Amazon (Hormozi) ↗</button><button type="button" class="small-btn" data-help-url="https://www.audible.co.uk/search?keywords=100M+Offers+Alex+Hormozi">Audible ↗</button></div>' },
        { title: '8. Radical Sub-Niching &amp; Location-Independent Income — Caleb Jones (<em>The Unchained Man</em>, 2019)', badge: 'Acquired Taste · Sub-Niching', badgeClass: 'warn', body: '<strong>Candid Tiferet Note:</strong> Caleb Jones is decidedly an <em>acquired taste</em> — <em>The Unchained Man</em> is a controversial, no-holds-barred holistic lifestyle and business guide that is certainly not for everyone. Even if you discard his broader worldview, two of his operational business lessons are pure gold for solo authors and micropublishers:<br/>• <strong>Radical Niching &amp; Sub-Niching:</strong> Drawing on decades of consulting, Jones argues that <strong>no niche is too small</strong> — drilling down from a crowded broad topic into a laser-focused sub-niche slashes competition and produces the sharpest possible positioning.<br/>• <strong>Location-Independent Digital Income:</strong> Driven by his view that Western institutions and economies face severe structural collapse within our lifetimes, Jones pushes aggressively for <strong>100% portable, location-independent digital income</strong> (e-books, direct publishing, remote services) — eliminating geographic and single-country <strong>Single Points of Failure</strong>.<br/><em>Citation:</em> Jones, C. (2019). <em>The Unchained Man: The Alpha Male 2.0</em>. Sovereign CEO. ISBN 978-1-7325699-4-2.<br/><div style="margin-top:5px;display:flex;gap:5px;flex-wrap:wrap"><button type="button" class="small-btn" data-help-url="https://www.amazon.co.uk/s?k=The+Unchained+Man+Caleb+Jones">Amazon ↗</button><button type="button" class="small-btn" data-help-url="https://www.audible.co.uk/search?keywords=The+Unchained+Man+Caleb+Jones">Audible ↗</button><button type="button" class="small-btn" data-help-url="https://openlibrary.org/search?q=The+Unchained+Man+Caleb+Jones">Open Library ↗</button></div>' },
      ])}
    </div>

    <div class="mini-card help-card">
      <div class="mini-card-head">
        <h3 style="margin:0">5 · Operational Launch &amp; Evergreen Backlist SOP (10-Step Micropublisher Checklist)</h3>
        <span class="lib-val-pill muted">Repeatable Per Title</span>
      </div>
      <ol class="help-list">
        <li><strong>T–60 Days · Positioning &amp; Metadata Freeze:</strong> Lock your StoryBrand one-liner, subtitle, BISAC/Thema categories, keywords, ISBN-13s (separate per format!), and <strong>ONIX 3.0 XML</strong> record inside Studio.</li>
        <li><strong>T–45 Days · Thumbnail Cover Stress-Test:</strong> Shrink your cover to <strong>120 px wide</strong> in greyscale and beside the top 10 category bestsellers — verify title legibility and clear genre/imprint signalling.</li>
        <li><strong>T–30 Days · ARC Street Team Dispatch:</strong> Build a clean zero-error EPUB, log its <strong>SHA-256 &amp; MD5</strong> checksums in Studio, and send ARCs via BookFunnel / direct email to 15–50 genuine niche readers (never pay for fake reviews!).</li>
        <li><strong>T–14 Days · Back-Matter Funnel Check:</strong> Verify every e-book and print proof ends with: (a) a polite review request, (b) your next title link, and (c) a working URL/QR code to your free Lead Magnet newsletter signup.</li>
        <li><strong>T–7 Days · Wide Store &amp; Library Pre-Order Upload:</strong> Push cleanly to Direct Store, KDP, Kobo Writing Life, Apple Books, Google Play Books, Draft2Digital (including OverDrive/BorrowBox/Hoopla libraries!), and IngramSpark.</li>
        <li><strong>Launch Week · Warm Audience First:</strong> Email your owned newsletter list (value + behind-the-scenes craft story, not a dry press release), thank ARC reviewers so early honest reviews land on Day 1–3, and announce in 2–3 relevant niche communities where you are already a helpful member.</li>
        <li><strong>T+14 Days · SPIN Institutional &amp; Special Sales Outreach:</strong> Reach out to 5–10 hand-picked independent bookshops, museum/heritage gift shops, specialist societies, or podcasts using the consultative SPIN script above.</li>
        <li><strong>T+30 Days · Direct Backend Bundle &amp; Cross-Promo:</strong> Launch your Print + DRM-free EPUB direct bundle and schedule 1–2 newsletter swaps with aligned indie authors.</li>
        <li><strong>Quarterly · Backlist Hygiene:</strong> Update back-matter links across older books so every backlist title points to your newest release; inspect sales channels and cut low-ROI busywork (Lean Marketing 80/20 audit).</li>
        <li><strong>Annual · Catalogue &amp; Rights Review:</strong> Re-export updated ONIX feeds, audit pricing/territories, and evaluate omnibus box sets or companion editions for your strongest-performing titles.</li>
      </ol>
    </div>

    <div class="mini-card help-card">
      <div class="mini-card-head">
        <h3 style="margin:0">6 · Retail Distribution, Direct Sales, ONIX 3.0 &amp; Global Copyright Territories</h3>
        <button type="button" class="small-btn" data-help-act="onix">📦 Open ONIX 3.0 Studio</button>
      </div>
      ${kvList([
        { title: 'Direct-to-Reader Storefront (Payhip · WooCommerce · Shopify · BookFunnel)', meta: '90–95% net margin · 100% customer data · DRM-free', badge: 'Highest Leverage', badgeClass: 'clean', body: 'Sell DRM-free EPUBs, PDFs, and print+digital bundles directly to your own email list — zero algorithm gatekeeping, instant payouts, and full ownership of your reader relationship.' },
        { title: 'Amazon KDP &amp; Kindle Unlimited', meta: 'Largest English-language reach · 70% band ($2.99–$9.99)', body: 'KDP Select (Kindle Unlimited) requires 90-day digital exclusivity and strict public-domain annotation rules; watch delivery fees on oversized image-heavy files, and never lock international/multilingual titles into exclusivity.' },
        { title: 'Google Play Books', meta: 'Global reach · Broad language support · Optional DRM-free', body: 'Excellent EPUB 3 support, zero restrictive language whitelist, and ideal partner for Esperanto, European, Asian, and scholarly editions.' },
        { title: 'Apple Books', meta: 'High-craft typography · Global storefronts', body: 'Enforces strict title-case metadata rules and zero-error EPUBCheck compliance — rewards clean handcrafted XHTML/CSS.' },
        { title: 'Kobo Writing Life, Draft2Digital &amp; IngramSpark', meta: 'Commonwealth e-ink + Public Libraries + Bookstore Print-on-Demand', body: 'Assign separate GS1-validated ISBN-13s per format (EPUB, Paperback, Hardback, Audiobook), reach OverDrive/BorrowBox/Libby libraries, and export ONIX 3.0 XML from Studio.' },
        { title: 'Copyright Territories &amp; Font Licences', meta: 'Life+70 (UK/EU/US) · Mexico Life+100 · UK KJV Crown Copyright', body: 'Always verify territory PD status (especially <strong>Mexico Life+100</strong> and <strong>UK indefinite Crown Copyright on KJV &amp; BCP</strong>) and confirm commercial EPUB embedding rights in <strong>CRM → Font Licences</strong> (SIL OFL fonts are free for commercial EPUBs).' },
      ])}
    </div>

    <div class="mini-card help-card">
      <div class="mini-card-head">
        <h3 style="margin:0">7 · Amazon KDP Approved Languages (as of December 2026) &amp; Who Gets Left Out</h3>
        <span class="lib-val-pill warn">Only ~48 Languages · 4B+ Readers Excluded</span>
      </div>
      <p class="help-p">Amazon KDP strictly enforces a closed whitelist of supported languages: <strong>any e-book uploaded in an unsupported language risks rendering errors, file rejection in Kindle Previewer, or outright removal from sale</strong> — and your Bookshelf language metadata must match the manuscript language. As of <strong>December 2026</strong>, KDP’s entire approved list breaks down as follows:</p>
      ${kvList([
        { title: 'Full KDP Support (eBook, Paperback &amp; Hardcover · 36 Languages)', badge: 'Mostly Western European', badgeClass: 'clean', body: 'Afrikaans · Alsatian · Basque · Bokmål Norwegian · Breton · Catalan · Cornish · Corsican · Danish · Dutch/Flemish · Eastern Frisian · English · Finnish · French · Frisian · Galician · German · Hebrew · Icelandic · Irish · Italian · Latin · Luxembourgish · Manx · Northern Frisian · Norwegian · Nynorsk Norwegian · Portuguese · Provençal · Romansh · Scots · Scottish Gaelic · Spanish · Swedish · Welsh.' },
        { title: 'KDP eBook-Only Languages (Cannot Convert to KDP Paperback · 8 Languages)', badge: 'No KDP Print', badgeClass: 'warn', body: '<strong>Arabic</strong> · <strong>Chinese (Traditional)</strong> · <strong>Gujarati</strong> · <strong>Hindi</strong> · <strong>Malayalam</strong> · <strong>Marathi</strong> · <strong>Persian</strong> · <strong>Tamil</strong>.' },
        { title: 'KDP Paperback / Hardcover-Only Languages (NO Kindle eBooks! · 3 Languages)', badge: 'No Kindle eBook', badgeClass: 'err', body: '<strong>Polish</strong> (paperback &amp; hardcover only) · <strong>Ukrainian</strong> (paperback &amp; hardcover only) · <strong>Yiddish</strong> (paperback &amp; LTR hardcover only). Content uploaded in a paperback-only language cannot be converted into a Kindle eBook!' },
        { title: 'KDP eBook + Paperback Only (NO Hardcover · 1 Language)', badge: 'No KDP Hardcover', badgeClass: 'warn', body: '<strong>Japanese</strong> (eBook + paperback only; XDMF available for Japanese publishers). Hardcover publishing is not supported on <code>kdp.amazon.co.jp</code>, and standard-colour distribution for RTL paperbacks is limited to <code>Amazon.co.jp</code>.' },
        { title: 'KDP PDF Upload Restriction (Only 9 Languages!)', badge: '9 of 48 Only', badgeClass: 'warn', body: 'KDP only accepts PDF manuscript uploads in <strong>English, French, German, Italian, Portuguese, Spanish, Catalan, Galician, and Basque</strong>. All other supported languages must use EPUB (<code>.epub</code>), HTML/Zipped HTML, DOCX/DOC, RTF, or TXT.' },
      ])}
      ${callout('warn', 'Over 4 Billion+ Readers Left Out of Amazon KDP — Why Going Wide Is Non-Negotiable', 'Look at the staggering global readership <strong>completely excluded from KDP (or blocked from Kindle eBooks)</strong> as of December 2026 — even while tiny European regional tongues like Cornish, Manx, Alsatian, and Eastern Frisian are approved:<br/>• <strong>East &amp; Southeast Asia (~1.6B+ readers):</strong> Zero <strong>Simplified Chinese</strong> (~1.1B+), zero <strong>Korean</strong> (~80M+), zero <strong>Vietnamese</strong> (~85M+), zero <strong>Indonesian / Malay</strong> (~290M+), zero <strong>Thai</strong> (~70M+), zero <strong>Tagalog / Filipino</strong> (~80M+).<br/>• <strong>South Asia &amp; Africa (~1.0B+ readers):</strong> Zero <strong>Bengali</strong> (~270M+), zero <strong>Urdu</strong> (~230M+), zero <strong>Punjabi</strong> (~150M+), zero <strong>Telugu</strong> (~95M+), zero <strong>Kannada</strong> (~60M+), zero <strong>Swahili</strong> (~200M+), zero <strong>Amharic</strong> (~60M+), zero <strong>Hausa / Yoruba</strong>.<br/>• <strong>Eastern Europe, Mediterranean, Caucasus &amp; Middle East (~600M+ readers):</strong> Zero <strong>Russian</strong> (~250M+), zero <strong>Turkish</strong> (~90M+), zero <strong>Greek</strong> (neither Modern nor Polytonic!), zero <strong>Czech, Slovak, Hungarian, Romanian, Bulgarian, Serbian, Croatian, Lithuanian, Latvian, Estonian, Georgian, Armenian</strong> — plus <strong>zero Kindle eBooks in Polish, Ukrainian, or Yiddish</strong>.<br/>• <strong>International &amp; Constructed Languages:</strong> Zero <strong>Esperanto (<code>eo</code>)</strong> (Kindle Previewer actively rejects <code>&lt;dc:language&gt;eo&lt;/dc:language&gt;</code>!).<br/><br/><strong>Publisher Takeaway:</strong> Never hand Amazon exclusivity (KDP Select) for international, multilingual, scholarly, Greek, Slavic, CJK, or Esperanto books. Publish wide on <strong>Google Play Books</strong> (no language whitelist + Literata/Roboto Unicode coverage), <strong>Kobo Writing Life</strong>, <strong>Apple Books</strong>, <strong>Draft2Digital / IngramSpark</strong>, specialist <em>Libroservoj</em>, and your own <strong>DRM-free direct store</strong>!')}
    </div>

    <div class="mini-card help-card">
      <div class="mini-card-head">
        <h3 style="margin:0">📚 Further Reading &amp; Companion Studio Chapters</h3>
        <span class="lib-val-pill muted">Next Steps</span>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:4px">
        <button type="button" class="small-btn" data-help-jump="onix-guide">📦 Ch. 33 · ONIX 3.0 / 3.1 Metadata</button>
        <button type="button" class="small-btn" data-help-jump="publishing-business">🏛 Ch. 37 · Publishing Business &amp; BookBub</button>
        <button type="button" class="small-btn" data-help-jump="drm-ownership">🔓 Ch. 39 · DRM-Free &amp; Ownership Economics</button>
        <button type="button" class="small-btn" data-help-jump="rights-royalties">📜 Ch. 40 · Rights, Estates &amp; Cost Estimates</button>
        <button type="button" class="small-btn" data-help-url="https://www.allianceindependentauthors.org/">ALLi (Alliance of Independent Authors) ↗</button>
        <button type="button" class="small-btn" data-help-url="https://independentpublishersguild.com/">IPG (Independent Publishers Guild UK) ↗</button>
      </div>
    </div>
  `;
}
