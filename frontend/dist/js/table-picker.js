// Google Docs-Style Visual Table Grid Inserter for Ebookbuild Studio
// Hover to choose Columns × Rows (up to 10×10), toggle <th> Header Row, <thead>/<tbody>,
// <caption>, and Tabular-Aligned Visual Grid syntax (<tr><th>Column 1</th><th>Column 2</th></tr>),
// and auto-fill any enclosing <table></table> tag in-place with full Ctrl+Z undo!

import { escapeHTML } from './editor.js';

let activeTablePicker = null;
let outsideHandler = null;

export function closeTablePicker() {
  if (activeTablePicker) {
    activeTablePicker.remove();
    activeTablePicker = null;
  }
  if (outsideHandler) {
    document.removeEventListener('mousedown', outsideHandler, true);
    outsideHandler = null;
  }
}

// Detect if cursor is on/inside an empty or existing <table>...</table> tag so clicking the grid
// can cleanly populate or replace that exact table!
export function detectEmptyOrEnclosingTable(text, offset) {
  const s = String(text || '');
  const pos = Math.max(0, Math.min(s.length, Number(offset) || 0));
  const winStart = Math.max(0, pos - 400);
  const winEnd = Math.min(s.length, pos + 400);
  const slice = s.slice(winStart, winEnd);
  const relPos = pos - winStart;

  const re = /<table\b[^>]*>[\s\S]*?<\/table>/gi;
  let m;
  while ((m = re.exec(slice)) !== null) {
    const a = m.index;
    const b = m.index + m[0].length;
    if (relPos >= a && relPos <= b) {
      const inner = m[0].replace(/^<table\b[^>]*>/i, '').replace(/<\/table>$/i, '').trim();
      return {
        start: winStart + a,
        end: winStart + b,
        isEmpty: inner === '',
        openTag: (m[0].match(/^<table\b[^>]*>/i) || ['<table>'])[0],
      };
    }
  }
  // Also match an unclosed `<table...>` directly before cursor
  const openRe = /<table\b[^>]*>\s*$/i;
  const before = s.slice(Math.max(0, pos - 80), pos);
  const om = before.match(openRe);
  if (om) {
    return {
      start: pos - om[0].length,
      end: pos,
      isEmpty: true,
      openTag: om[0].trim(),
    };
  }
  return null;
}

// Build clean, readable visual-grid XHTML (or GFM Markdown) table code
export function buildVisualTableCode({
  cols = 3,
  rows = 3,
  includeHeader = true,
  includeTheadTbody = false,
  includeCaption = false,
  alignGrid = false,
  isMarkdown = false,
  openTag = '<table>',
  indent = '',
} = {}) {
  const c = Math.max(1, Math.min(12, Number(cols) || 2));
  const r = Math.max(1, Math.min(20, Number(rows) || 2));

  if (isMarkdown) {
    const hdr = Array.from({ length: c }, (_, i) => `Column ${i + 1}`);
    const sep = Array.from({ length: c }, () => '--------');
    const lines = [
      `| ${hdr.join(' | ')} |`,
      `| ${sep.join(' | ')} |`,
    ];
    const bodyRows = includeHeader ? Math.max(1, r - 1) : r;
    for (let ri = 1; ri <= bodyRows; ri++) {
      const cells = Array.from({ length: c }, (_, ci) => `Row ${ri}, Col ${ci + 1}`);
      lines.push(`| ${cells.join(' | ')} |`);
    }
    return lines.join('\n') + '\n';
  }

  const rowPad = indent + '\t';
  const bodyRowsCount = includeHeader ? Math.max(0, r - 1) : r;

  const headerCells = Array.from({ length: c }, (_, i) => `Column ${i + 1}`);
  const bodyMatrix = Array.from({ length: bodyRowsCount }, (_, ri) =>
    Array.from({ length: c }, (_, ci) => `Row ${ri + 1}, Col ${ci + 1}`)
  );

  // Optional visual column padding so <th> and <td> line up vertically like a real table in source view
  const colWidths = Array.from({ length: c }, (_, ci) => {
    let maxW = includeHeader ? headerCells[ci].length : 0;
    for (const row of bodyMatrix) maxW = Math.max(maxW, row[ci].length);
    return maxW;
  });
  const fmtCell = (txt, ci) => (alignGrid ? txt.padEnd(colWidths[ci], ' ') : txt);

  const mkRow = (cells, tag, prefix) =>
    `${prefix}<tr>` + cells.map((t, ci) => `<${tag}>${fmtCell(t, ci)}</${tag}>`).join('') + `</tr>`;

  const out = [indent + openTag];
  if (includeCaption) {
    out.push(`${rowPad}<caption>Table Caption</caption>`);
  }
  if (includeTheadTbody) {
    if (includeHeader) {
      out.push(`${rowPad}<thead>`);
      out.push(mkRow(headerCells, 'th', rowPad + '\t'));
      out.push(`${rowPad}</thead>`);
    }
    out.push(`${rowPad}<tbody>`);
    for (const row of bodyMatrix) {
      out.push(mkRow(row, 'td', rowPad + '\t'));
    }
    out.push(`${rowPad}</tbody>`);
  } else {
    if (includeHeader) {
      out.push(mkRow(headerCells, 'th', rowPad));
    }
    for (const row of bodyMatrix) {
      out.push(mkRow(row, 'td', rowPad));
    }
  }
  out.push(`${indent}</table>`);
  return out.join('\n');
}

export function openTableGridPicker({
  clientX = 240,
  clientY = 120,
  isMarkdown = false,
  replacingExisting = false,
  onInsert,
} = {}) {
  closeTablePicker();

  const MAX_C = 10;
  const MAX_R = 10;
  let hoverC = 3;
  let hoverR = 3;
  let includeHeader = true;
  let includeTheadTbody = false;
  let includeCaption = false;
  let alignGrid = false;

  const pop = document.createElement('div');
  pop.className = 'table-picker-pop';
  pop.innerHTML = `
    <div class="tp-head">
      <strong>⊞ ${replacingExisting ? 'Populate &lt;table&gt; Grid' : 'Insert Table (Google Docs Grid)'}</strong>
      <span class="tp-dim" id="tp-dim">3 × 3</span>
      <button type="button" class="pop-close" id="tp-close" title="Close">×</button>
    </div>
    <div class="tp-grid" id="tp-grid" role="grid" aria-label="Select table dimensions">
      ${Array.from({ length: MAX_R }, (_, ri) =>
        Array.from({ length: MAX_C }, (_, ci) =>
          `<button type="button" class="tp-cell" data-r="${ri + 1}" data-c="${ci + 1}" title="${ci + 1} columns × ${ri + 1} rows"></button>`
        ).join('')
      ).join('')}
    </div>
    ${isMarkdown ? `
      <div class="tp-opts">
        <span class="mini-card-sub">Markdown mode: inserts a clean GFM pipe table (<code>| Column 1 | Column 2 |</code>).</span>
      </div>
    ` : `
      <div class="tp-opts">
        <label class="tp-check"><input type="checkbox" id="tp-hdr" checked/> Header row (<code>&lt;th&gt;</code>)</label>
        <label class="tp-check"><input type="checkbox" id="tp-thead"/> Wrap <code>&lt;thead&gt;</code> / <code>&lt;tbody&gt;</code></label>
        <label class="tp-check"><input type="checkbox" id="tp-cap"/> Include <code>&lt;caption&gt;</code></label>
        <label class="tp-check"><input type="checkbox" id="tp-align"/> Pad cells into vertical grid</label>
      </div>
    `}
    <pre class="tp-preview" id="tp-preview"></pre>
    <div class="tp-foot">
      <span class="mini-card-sub">Hover cells &amp; click to insert</span>
      <button type="button" class="small-btn btn-primary" id="tp-insert-btn">Insert 3×3</button>
    </div>
  `;

  const cells = Array.from(pop.querySelectorAll('.tp-cell'));
  const dimEl = pop.querySelector('#tp-dim');
  const prevEl = pop.querySelector('#tp-preview');
  const insBtn = pop.querySelector('#tp-insert-btn');

  const updateVisual = () => {
    dimEl.textContent = `${hoverC} × ${hoverR}`;
    insBtn.textContent = `Insert ${hoverC}×${hoverR}`;
    for (const el of cells) {
      const r = Number(el.dataset.r);
      const c = Number(el.dataset.c);
      const active = r <= hoverR && c <= hoverC;
      el.classList.toggle('active', active);
      el.classList.toggle('hdr-row', active && includeHeader && r === 1);
    }
    const sample = buildVisualTableCode({
      cols: Math.min(hoverC, 3),
      rows: Math.min(hoverR, 3),
      includeHeader,
      includeTheadTbody,
      includeCaption,
      alignGrid,
      isMarkdown,
    });
    prevEl.textContent = sample + (hoverC > 3 || hoverR > 3 ? `\n… (${hoverC} cols × ${hoverR} rows)` : '');
  };

  const commit = () => {
    const opts = { cols: hoverC, rows: hoverR, includeHeader, includeTheadTbody, includeCaption, alignGrid, isMarkdown };
    closeTablePicker();
    onInsert?.(opts);
  };

  cells.forEach((el) => {
    el.addEventListener('mouseenter', () => {
      hoverC = Number(el.dataset.c);
      hoverR = Number(el.dataset.r);
      updateVisual();
    });
    el.addEventListener('mousedown', (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      hoverC = Number(el.dataset.c);
      hoverR = Number(el.dataset.r);
      commit();
    });
  });

  pop.querySelector('#tp-hdr')?.addEventListener('change', (e) => { includeHeader = e.target.checked; updateVisual(); });
  pop.querySelector('#tp-thead')?.addEventListener('change', (e) => { includeTheadTbody = e.target.checked; updateVisual(); });
  pop.querySelector('#tp-cap')?.addEventListener('change', (e) => { includeCaption = e.target.checked; updateVisual(); });
  pop.querySelector('#tp-align')?.addEventListener('change', (e) => { alignGrid = e.target.checked; updateVisual(); });
  pop.querySelector('#tp-insert-btn')?.addEventListener('mousedown', (ev) => { ev.preventDefault(); ev.stopPropagation(); commit(); });
  pop.querySelector('#tp-close')?.addEventListener('mousedown', (ev) => { ev.preventDefault(); ev.stopPropagation(); closeTablePicker(); });

  updateVisual();
  document.body.appendChild(pop);
  activeTablePicker = pop;

  const rect = pop.getBoundingClientRect();
  const pad = 10;
  const left = Math.min(window.innerWidth - rect.width - pad, Math.max(pad, clientX));
  const top = Math.min(window.innerHeight - rect.height - pad, Math.max(pad, clientY));
  pop.style.left = `${left}px`;
  pop.style.top = `${top}px`;

  setTimeout(() => {
    outsideHandler = (ev) => {
      if (activeTablePicker && !activeTablePicker.contains(ev.target)) {
        closeTablePicker();
      }
    };
    document.addEventListener('mousedown', outsideHandler, true);
  }, 15);
}
