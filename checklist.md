100% — dogfooding against a real book (like The Dark Pillar or Christ’s Hospital) will immediately show what feels effortless and what
  needs polish. Here’s a crisp 10-minute real-book smoke-test checklist across the new features:

  1. Previewer & Ergonomics

  [ ] Single-Scroll XHTML Previewer + Sepia: Open a long chapter, switch to Sepia, verify warm parchment (#EFE3C8) + brown text (#5B4636),
  and confirm only the right-pane scrollbar moves (no inner scrollbar) — test jumping a #footnote or #id anchor link and zooming to 125%.
  [ ] Brightness Sliders (Settings → Appearance): Nudge Universal, Editor, and Previewer sliders, hit Night Dim / Reset 100%, then restart
  the app to verify persistence.

  2. Sigil Power Tools (Book Menu)

  [ ] Book Reports Dashboard: Run on an open project — check Files & Words, look for any real ⚠ Undefined (Typo?) CSS classes, verify Images
  [ ] Saved Regex Pipelines: Pick OCR Line-Break Joining or Typography & Quotes, click 🔍 Dry-Run Group first to inspect before→after samples,
  then Apply on a test file.
  [ ] Quick Clips (Ctrl+Alt+C): Highlight a French/Italian word or quote in an XHTML chapter, hit Ctrl+Alt+C, pick Small Caps or Italian
  Loanword, and verify $1 wraps cleanly.
  [ ] Split at Cursor (Ctrl+Enter) & Merge: Put cursor before an <h2> inside <body>, hit Ctrl+Enter, verify the new chapter opens and appears
  in metadata.json, then merge it right back via Split & Merge.
  [ ] Auto-Rebuild TOC & Semantics: Click Scan Headings → Rebuild nav.xhtml & toc.ncx, and assign a semantic role (bodymatter, colophon, etc.
  ).

  3. Vellum & Atticus Book Design Studio (Book Menu)

  [ ] WYSIWYG Book Styles → Clean CSS: Try 2–3 presets, tweak accent colour/line-height/drop-cap, click Write / Update Clean Book CSS, then
  open your .css file and judge whether the generated CSS passes your "looks hand-written" bar!
  [ ] Front/Back Matter Wizards: Generate a Copyright & Imprint and Also By page — confirm metadata fields populated cleanly and spine
  updated.
  [ ] Atticus Print @page Spread: Pick 5×8″, set page count (watch inside gutter auto-adjust), enter Verso/Recto running headers, and write
  styles/print.css.
  [ ] Atticus Writing Goals & Pacing: Save a word-count goal, click Log Today’s Snapshot, and click a bar in the Chapter Pacing Chart to jump
  straight to that chapter.
  [ ] Store-Specific Build Profiles: Add dummy URLs for KDP & Kobo, click Build All Enabled Store EPUBs, confirm dist-stores/<book>-kdp.epub
  and <book>-kobo.epub build cleanly while your source also-by.xhtml still keeps its {{STORE_*}} tokens untouched.

  4. Dictionaries & Docs Quick Spot-Check

  [ ] Hover/search AD (Anno Domini + clickable Active Directory link), aka, CE, BCE, cryptozoology / phoenix (🏛 Greek origin), hamantaschen,
  droog, хорошо, whānau, and sussultò (under xml:lang="it").
  [ ] Open the Reference Panel → switch to Brands (zero undefined), click a few A–Z letters, and glance over Te Reo Māori 101 (10b) & Bible
  Origins / 66-Book Synopsis (18b).

  Take notes on anything that feels janky, slow, or ugly while you test it — toss me the bug/polish list whenever you're ready and we'll
  tighten every screw!