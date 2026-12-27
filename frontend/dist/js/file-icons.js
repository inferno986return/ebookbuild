// Crisp 16x16 colour-coded SVG file-extension & folder icons for Explorer and Editor Tabs.

function svgWrap(color, inner, title = '') {
  return `<span class="file-icon" style="color:${color}"${title ? ` title="${title}"` : ''} aria-hidden="true"><svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round">${inner}</svg></span>`;
}

function docBadge(color, label, title = '') {
  return `<span class="file-icon" style="color:${color}"${title ? ` title="${title}"` : ''} aria-hidden="true"><svg viewBox="0 0 16 16" width="15" height="15" fill="none"><path d="M3 1.5h6.5L13 5v9.5H3z" stroke="currentColor" stroke-width="1.25" stroke-linejoin="round"/><path d="M9.5 1.5V5H13" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/><text x="8" y="12.2" text-anchor="middle" fill="currentColor" font-family="Segoe UI,system-ui,sans-serif" font-size="${label.length >= 3 ? '4.6' : '5.4'}" font-weight="800">${label}</text></svg></span>`;
}

export function getFileIconHTML(ext = '', isDir = false, isOpen = false, kind = '') {
  if (isDir) {
    if (isOpen) {
      return svgWrap('#E5B567', '<path d="M1.8 4.2A1.2 1.2 0 0 1 3 3h3l1.3 1.4H13A1.2 1.2 0 0 1 14.2 5.6v.8H3.4L2 12.6V4.2z" fill="currentColor" fill-opacity="0.22"/><path d="M2 12.6l1.4-6.2h11.1l-1.4 6.2H2z" fill="currentColor" fill-opacity="0.34"/>', 'Folder');
    }
    return svgWrap('#DCAC5A', '<path d="M1.8 4.2A1.2 1.2 0 0 1 3 3h3l1.3 1.4H13A1.2 1.2 0 0 1 14.2 5.6v6.8A1.2 1.2 0 0 1 13 13.6H3a1.2 1.2 0 0 1-1.2-1.2V4.2z" fill="currentColor" fill-opacity="0.24"/>', 'Folder');
  }

  // Special Studio Tabs
  switch (kind) {
    case 'library':
      return svgWrap('#D31F26', '<path d="M2.5 13V3.2h2.8V13M6.2 13V3.2H9V13M9.8 4.4l2.7-.7L14 12.6l-2.7.7M1.5 13.5h13"/>', 'Library');
    case 'epub-reader':
      return svgWrap('#D31F26', '<path d="M2 3.5c2 0 4.5.4 6 1.5 1.5-1.1 4-1.5 6-1.5v9c-2 0-4.5.4-6 1.5-1.5-1.1-4-1.5-6-1.5v-9z" fill="currentColor" fill-opacity="0.18"/><line x1="8" y1="5" x2="8" y2="14"/>', 'EPUB Reader');
    case 'pdf-reader':
      return docBadge('#F44747', 'PDF', 'PDF Reader');
    case 'font-preview':
      return svgWrap('#C586C0', '<path d="M2.2 12.5L5.4 3.5h.7l3.2 9M3.4 9.6h4.7M10.4 8.4c.4-.5 1-.8 1.8-.8 1.2 0 1.8.6 1.8 1.8v3.1m0-2.1h-1.8c-1 0-1.7.4-1.7 1.1s.6 1.1 1.5 1.1c.9 0 1.7-.4 2-1.1"/>', 'Font Previewer');
    case 'font-studio':
      return svgWrap('#D31F26', '<path d="M2.2 12.5L5.4 3.5h.7l3.2 9M3.4 9.6h4.7M10.4 8.4c.4-.5 1-.8 1.8-.8 1.2 0 1.8.6 1.8 1.8v3.1m0-2.1h-1.8c-1 0-1.7.4-1.7 1.1s.6 1.1 1.5 1.1c.9 0 1.7-.4 2-1.1"/>', 'Editor Font Studio');
    case 'image-preview':
      return svgWrap('#4EC9B0', '<rect x="2" y="2.5" width="12" height="11" rx="1.4" fill="currentColor" fill-opacity="0.14"/><circle cx="5.5" cy="6" r="1.1" fill="currentColor"/><path d="M2.5 11.5l3.2-3.2 2.4 2.4 2-1.8 3.4 2.6"/>', 'Image Previewer');
    case 'sqlite':
      return svgWrap('#8BE9FD', '<ellipse cx="8" cy="3.8" rx="5" ry="1.8" fill="currentColor" fill-opacity="0.2"/><path d="M3 3.8v8.4c0 1 2.2 1.8 5 1.8s5-.8 5-1.8V3.8M3 8c0 1 2.2 1.8 5 1.8s5-.8 5-1.8"/>', 'SQLite Database');
    case 'regex-lab':
      return svgWrap('#CE9178', '<circle cx="4.5" cy="11.5" r="1.2" fill="currentColor"/><path d="M10.5 3v6M7.9 4.5l5.2 3M13.1 4.5l-5.2 3"/>', 'Regex Lab');
    case 'css-ref':
      return svgWrap('#4FC1FF', '<path d="M5.5 3C4 3 3.5 3.7 3.5 4.8v1.8c0 .8-.5 1.4-1.3 1.4.8 0 1.3.6 1.3 1.4v1.8c0 1.1.5 1.8 2 1.8M10.5 3c1.5 0 2 .7 2 1.8v1.8c0 .8.5 1.4 1.3 1.4-.8 0-1.3.6-1.3 1.4v1.8c0 1.1-.5 1.8-2 1.8"/>', 'CSS Reference');
    case 'md-reader':
      return svgWrap('#9CDCFE', '<rect x="1.8" y="3" width="12.4" height="10" rx="1.4" fill="currentColor" fill-opacity="0.14"/><path d="M4 10.5V5.5l2 2.4 2-2.4v5M11.5 5.5v4.8M9.8 8.6l1.7 1.8 1.7-1.8"/>', 'Markdown Reader');
    case 'charmap':
      return svgWrap('#F1FA8C', '<rect x="2" y="2" width="12" height="12" rx="1.5" fill="currentColor" fill-opacity="0.12"/><path d="M5 11.5V6.5a3 3 0 0 1 6 0v5M4.5 11.5h2M9.5 11.5h2"/>', 'Unicode Character Map');
    case 'notes':
      return svgWrap('#A855F7', '<rect x="2.5" y="2" width="11" height="12" rx="1.5" fill="currentColor" fill-opacity="0.15"/><path d="M5.5 5.5h5M5.5 8h5M5.5 10.5h3.5"/>', 'Studio Notes');
    case 'pdf-tools':
      return docBadge('#FF6B6B', 'PDF', 'PDF Toolkit');
    case 'scan-ocr':
      return svgWrap('#38BDF8', '<rect x="2" y="3" width="12" height="10" rx="1.4" fill="currentColor" fill-opacity="0.14"/><line x1="2" y1="8" x2="14" y2="8" stroke-width="1.6"/>', 'Scan & OCR');
    case 'git':
      return svgWrap('#F97316', '<circle cx="4.5" cy="4" r="1.5"/><circle cx="4.5" cy="12" r="1.5"/><circle cx="11.5" cy="6" r="1.5"/><path d="M4.5 5.5v5M4.5 10.5c0-3 7-1.5 7-3"/>', 'Git & SCM');
    case 'onix':
      return svgWrap('#38BDF8', '<path d="M2.5 3h11v10h-11z" fill="currentColor" fill-opacity="0.12"/><path d="M5 6h6M5 8.5h6M5 11h4"/>', 'ONIX for Books 3.0');
    case 'business-crm':
      return svgWrap('#FBBF24', '<rect x="2" y="4" width="12" height="9" rx="1.4" fill="currentColor" fill-opacity="0.14"/><path d="M5.5 4V2.8h5V4M2 8h12"/>', 'Business & ITILv5 CRM');
    case 'esperanto':
      return svgWrap('#22C55E', '<polygon points="8,1.8 9.8,6 14.3,6.3 10.8,9.2 11.9,13.6 8,11.2 4.1,13.6 5.2,9.2 1.7,6.3 6.2,6" fill="currentColor" fill-opacity="0.25"/>', 'Esperanto 101 & Dictionaries');
    case 'help':
      return svgWrap('#38BDF8', '<circle cx="8" cy="8" r="6" fill="currentColor" fill-opacity="0.14"/><path d="M6.3 6.2a1.8 1.8 0 0 1 3.4.7c0 1.2-1.7 1.5-1.7 2.6"/><circle cx="8" cy="11.6" r="0.7" fill="currentColor" stroke="none"/>', 'Help & Handbook');
  }

  const e = String(ext || '').toLowerCase();
  switch (e) {
    // E-Book & Markup
    case '.epub':
      return svgWrap('#E63946', '<path d="M2 3.5c2 0 4.5.4 6 1.5 1.5-1.1 4-1.5 6-1.5v9c-2 0-4.5.4-6 1.5-1.5-1.1-4-1.5-6-1.5v-9z" fill="currentColor" fill-opacity="0.22"/><line x1="8" y1="5" x2="8" y2="14"/>', 'EPUB');
    case '.pdf':
      return docBadge('#F44747', 'PDF', 'PDF');
    case '.xhtml':
    case '.html':
    case '.htm':
      return svgWrap('#E37933', '<path d="M5.5 4.5L2 8l3.5 3.5M10.5 4.5L14 8l-3.5 3.5M8.8 3.5L7.2 12.5"/>', 'XHTML / HTML');
    case '.css':
      return svgWrap('#4FC1FF', '<path d="M5.5 3C4 3 3.5 3.7 3.5 4.8v1.8c0 .8-.5 1.4-1.3 1.4.8 0 1.3.6 1.3 1.4v1.8c0 1.1.5 1.8 2 1.8M10.5 3c1.5 0 2 .7 2 1.8v1.8c0 .8.5 1.4 1.3 1.4-.8 0-1.3.6-1.3 1.4v1.8c0 1.1-.5 1.8-2 1.8"/>', 'CSS Stylesheet');
    case '.opf':
    case '.ncx':
    case '.xml':
    case '.smil':
    case '.pls':
    case '.ttml':
    case '.docbook':
      return svgWrap('#4EC9B0', '<path d="M4.8 4.8L1.8 8l3 3.2M11.2 4.8L14.2 8l-3 3.2M7.2 8h1.6"/>', 'EPUB XML / OPF / NCX / DocBook');
    case '.rtf':
      return docBadge('#38BDF8', 'RTF', 'Rich Text Format');
    case '.docx':
    case '.odt':
    case '.pages':
      return docBadge('#2B579A', e.slice(1, 4).toUpperCase(), `Document (${e.slice(1).toUpperCase()})`);
    case '.bibisco2':
      return docBadge('#A855F7', 'BIB', 'bibisco Novel Project');
    case '.bibis':
      return docBadge('#F1FA8C', 'BIB', 'Bibis-Go Project JSON');
    case '.vtt':
      return docBadge('#4EC9B0', 'VTT', 'WebVTT Subtitles');
    case '.php':
    case '.phtml':
      return docBadge('#8892BF', 'PHP', 'PHP / WordPress');
    case '.tex':
    case '.latex':
    case '.ltx':
    case '.sty':
    case '.bib':
      return docBadge('#3D6117', 'TeX', 'LaTeX');
    case '.lyx':
      return docBadge('#6366F1', 'LyX', 'LyX Document');
    case '.ly':
    case '.ily':
      return svgWrap('#A3E635', '<path d="M6.5 11.8V4l6.5-1.4v7.6"/><circle cx="4.8" cy="11.8" r="1.7" fill="currentColor" fill-opacity="0.3"/><circle cx="11.3" cy="10.2" r="1.7" fill="currentColor" fill-opacity="0.3"/>', 'LilyPond Score');
    case '.nfo':
    case '.diz':
      return docBadge('#F59E0B', 'NFO', 'NFO ASCII Art');
    case '.md':
    case '.markdown':
      return svgWrap('#79C0FF', '<rect x="1.8" y="3" width="12.4" height="10" rx="1.4" fill="currentColor" fill-opacity="0.14"/><path d="M4 10.5V5.5l2 2.4 2-2.4v5M11.5 5.5v4.8M9.8 8.6l1.7 1.8 1.7-1.8"/>', 'Markdown');
    case '.svg':
      return svgWrap('#FF79C6', '<polygon points="8,2 13.8,13 2.2,13" fill="currentColor" fill-opacity="0.18"/><circle cx="8" cy="2.3" r="1.1" fill="currentColor"/><circle cx="2.5" cy="12.7" r="1.1" fill="currentColor"/><circle cx="13.5" cy="12.7" r="1.1" fill="currentColor"/>', 'SVG Vector');

    // Fonts
    case '.ttf':
    case '.otf':
    case '.woff':
    case '.woff2':
      return svgWrap('#C586C0', '<path d="M2.2 12.5L5.4 3.5h.7l3.2 9M3.4 9.6h4.7M10.4 8.4c.4-.5 1-.8 1.8-.8 1.2 0 1.8.6 1.8 1.8v3.1m0-2.1h-1.8c-1 0-1.7.4-1.7 1.1s.6 1.1 1.5 1.1c.9 0 1.7-.4 2-1.1"/>', `Font (${e.slice(1).toUpperCase()})`);

    // Images (distinct accent tints for PNG, WebP, GIF/APNG, JPEG)
    case '.png':
    case '.apng':
      return svgWrap('#38BDF8', '<rect x="2" y="2.5" width="12" height="11" rx="1.4" fill="currentColor" fill-opacity="0.15"/><circle cx="5.5" cy="6" r="1.1" fill="currentColor"/><path d="M2.5 11.5l3.2-3.2 2.4 2.4 2-1.8 3.4 2.6"/>', e === '.apng' ? 'APNG Image' : 'PNG Image');
    case '.webp':
      return svgWrap('#4ADE80', '<rect x="2" y="2.5" width="12" height="11" rx="1.4" fill="currentColor" fill-opacity="0.16"/><circle cx="5.5" cy="6" r="1.1" fill="currentColor"/><path d="M2.5 11.5l3.2-3.2 2.4 2.4 2-1.8 3.4 2.6"/>', 'WebP Image');
    case '.gif':
      return svgWrap('#FBBF24', '<rect x="2" y="2.5" width="12" height="11" rx="1.4" fill="currentColor" fill-opacity="0.16"/><circle cx="5.5" cy="6" r="1.1" fill="currentColor"/><path d="M2.5 11.5l3.2-3.2 2.4 2.4 2-1.8 3.4 2.6"/>', 'GIF Image');
    case '.jpg':
    case '.jpeg':
    case '.avif':
    case '.bmp':
    case '.ico':
      return svgWrap('#A3E635', '<rect x="2" y="2.5" width="12" height="11" rx="1.4" fill="currentColor" fill-opacity="0.15"/><circle cx="5.5" cy="6" r="1.1" fill="currentColor"/><path d="M2.5 11.5l3.2-3.2 2.4 2.4 2-1.8 3.4 2.6"/>', `Image (${e.slice(1).toUpperCase()})`);

    // SQLite / Databases
    case '.db':
    case '.sqlite':
    case '.sqlite3':
    case '.db3':
      return svgWrap('#8BE9FD', '<ellipse cx="8" cy="3.8" rx="5" ry="1.8" fill="currentColor" fill-opacity="0.2"/><path d="M3 3.8v8.4c0 1 2.2 1.8 5 1.8s5-.8 5-1.8V3.8M3 8c0 1 2.2 1.8 5 1.8s5-.8 5-1.8"/>', 'Database');

    // Audio & Video
    case '.mp3':
    case '.m4a':
    case '.opus':
    case '.ogg':
    case '.oga':
    case '.wav':
      return svgWrap('#F472B6', '<path d="M6.5 11.8V4l6.5-1.4v7.6"/><circle cx="4.8" cy="11.8" r="1.7" fill="currentColor" fill-opacity="0.3"/><circle cx="11.3" cy="10.2" r="1.7" fill="currentColor" fill-opacity="0.3"/>', 'Audio');
    case '.mp4':
    case '.m4v':
    case '.webm':
    case '.ogv':
      return svgWrap('#FB923C', '<rect x="1.8" y="3" width="12.4" height="10" rx="1.4" fill="currentColor" fill-opacity="0.14"/><polygon points="6.5,5.7 11,8 6.5,10.3" fill="currentColor"/>', 'Video');

    // Code & Scripting Stack
    case '.json':
    case '.jsonc':
      return svgWrap('#F1FA8C', '<path d="M5.5 3C4 3 3.5 3.7 3.5 4.8v1.8c0 .8-.5 1.4-1.3 1.4.8 0 1.3.6 1.3 1.4v1.8c0 1.1.5 1.8 2 1.8M10.5 3c1.5 0 2 .7 2 1.8v1.8c0 .8.5 1.4 1.3 1.4-.8 0-1.3.6-1.3 1.4v1.8c0 1.1-.5 1.8-2 1.8"/>', 'JSON');
    case '.js':
    case '.mjs':
    case '.cjs':
      return docBadge('#F7DF1E', 'JS', 'JavaScript');
    case '.go':
      return docBadge('#00ADD8', 'GO', 'Go');
    case '.v':
    case '.vsh':
    case '.vv':
      return docBadge('#5D87BF', 'V', 'V');
    case '.py':
    case '.pyw':
      return docBadge('#4B8BBE', 'PY', 'Python');
    case '.pl':
    case '.pm':
    case '.t':
      return docBadge('#7B68EE', 'PL', 'Perl');
    case '.vba':
    case '.bas':
    case '.cls':
    case '.frm':
    case '.vbs':
      return docBadge('#A855F7', 'VB', 'VBA / VBScript');
    case '.cmd':
    case '.bat':
    case '.sh':
    case '.bash':
      return svgWrap('#73C991', '<rect x="1.8" y="2.8" width="12.4" height="10.4" rx="1.4" fill="currentColor" fill-opacity="0.14"/><path d="M4.2 6.2L6.6 8 4.2 9.8M7.8 9.8h3.6"/>', 'Shell / Batch');
    case '.zip':
    case '.jar':
      return svgWrap('#D29922', '<rect x="2.5" y="2.5" width="11" height="11" rx="1.3" fill="currentColor" fill-opacity="0.15"/><path d="M8 2.5v11M6.6 5h2.8M6.6 7.5h2.8M6.6 10h2.8"/>', 'Archive');
    default:
      return svgWrap('#9A9A9A', '<path d="M3.5 1.8h6L12.8 5v9.2H3.5z" fill="currentColor" fill-opacity="0.1"/><path d="M9.5 1.8V5h3.3M5.5 8h5M5.5 10.6h3.5"/>', e ? e.slice(1).toUpperCase() : 'File');
  }
}
