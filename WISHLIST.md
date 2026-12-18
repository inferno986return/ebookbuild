# Wishlist.md for Ebookbuild Studio - the ultimate IDE / CRM for micropublishers that craft beautiful books

All can be AI'd - the goal is to use Google Antigravity to create Ebookbuild Studio to replace ebookbuild as the definitive one-stop-shop for ebook production and micropublisher management:

What can we learn from dedicated EPUB tools like Calibre and Sigil?
Styles menu can take a CSS template
ServiceNow-style optional demo data - fictional publisher and their portfolio
Motley Press accent colour by default
Form factor for print including hardback, paperback, spiralbound, stapled chapbook and dimensions: 5 by 8 is the default 
Word counts and page counts
Intellisense autocomplete
Copyright section, PD and PD countdown across different territories even Mexico, a note that KJV and BCP are held under indefinite Crown copyright in the United Kingdom (England, Scotland, Wales and Northern Ireland)...
Style guide including italicise foreign loan words, text language
Font licencing manager - family, weights, styles, name, licence type with checkboxes, users licenced
In Go, SQLite and Wails - as Go as much as possible including epubcheck 5.4.0 rewritten in Go!
New e-book project includes opening and fetching the word count to help with quoting. 
ITILv5-style Service catalog and Request catalog for the services offered by the micropublisher and ancillary services: e-book production, typesetting, cover design, distribution, etc.
Niche management (what does the micropublisher specialise in?) which helps with lead generation. 1 Page Marketing Plan form with links to the book on Amazon, Audible etc. and Lean Marketing - full Dib.
Works without AI but also Agentic friendly, kinda like Artcraft
Users with local accounts and support for Fidreto Directory built-in with a permissions structure
Built-in spellcheck and grammar checking with wordlists across multiple languages (akin to MS Word) with dictionary definitions in English: US English, UK English, Esperanto, French, German, Italian, Russian, Spanish
EPUB previewer with the dictionary built in and annotations which are saved and can be marked as revisions to make
XHTML default fonts for previewing set to serif, sans-serif, mono and math.
Serif fonts include Garamontio, Literata and Source Serif 4
 everything including ISBN management, EPUB development, XHTML, CSS, JS, Python, Perl, Batch, VBA, Bash Syntax support, 
Delegate tasks, subtasks and projects, customer timesheets, Gantt charts, tasks can be emailed out and marked in assignee calendar in Outlook or Mail (or Fidreto Mail on Portalo)
XHTML and CSS reference with suggestions
Go through LLM threads like Gemini and Google Docs for notes
Metadata.json with ONIX for Books
Agentic creation of EPUB 3.3 with auto testing, need a test book for this - try the Skyrim Library e-book
Auto indexer
Import DOCX, PDF
OCR scanning with Tesseract?
Visual Studio Code plugin
AI and AI-less modes (it can work without AI still)

All can be AI'd to write the code, but more deeply we can consider Agentic to auto-write the chapters and auto-convert with a defined style guide prompt for each file – try with Skyrim
Full EPUB 2.0.1 and 3.2+ combatitloty 
ebookbuild 2.0.1 and 3.2+ with header swapping in the XHTML and even HTML support for full compatibility - maybe via a dict
runs touch on each file as it's added so that zipfile always works
It can heal bad ebooks and autofix errors and warnings 
Auto-resize images to test how much they can shrink ebook size
Watermarking with an ARC mode which embeds the leaker in each file as a comment (or something more elegant)
All files must be touched especially outside the Python date threshold for zipfile
We also need full documentation and refactoring of the code.
Remove unused CSS classes from EPUB
Minify the XHTML, CSS and JS
For ONIX for Books - OnixEdit is expensive we can do something similar 
Indexer which automakes in the index using page number tags
Processes PDF, Word documents etc. automatically into cleaned XHTML.
LCP DRM encryption



[] Full EPUB 2.0.1 and 3.2+ compatibilty - even quite esoteric parts of the standards. Once fully compatible there's a universal `ebookbuild.py` script. 
[] ebookbuild 2.0.1 and 3.2+ with header swapping in the XHTML and even HTML support for full compatibility - maybe via a dict
[] Runs touch on each file as it's added so that zipfile always works
[] It can heal bad ebooks and autofix errors and warnings 
[] Auto-resize images to test how much they can shrink ebook size
[] Watermarking with an ARC mode which embeds the leaker in each file as a comment (or something more elegant)
[] All files must be touched especially outside the Python date threshold for zipfile
[] We also need full documentation and refactoring of the code.
[] Remove unused CSS classes from EPUB
[] Minify the XHTML, CSS and JS
[] For ONIX for Books - OnixEdit is expensive we can do something similar 
[] Indexer which automakes in the index using page number tags
[] Processes PDF, Word documents etc. automatically into cleaned XHTML.
[] LCP DRM encryption
