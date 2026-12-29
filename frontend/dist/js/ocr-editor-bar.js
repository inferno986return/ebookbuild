// Shared Editor-Grade OCR Proofing, Live Wavy Underlines, Click-to-Proof Popup,
// Dictionary Overlay, Undo/Redo (Ctrl+Z / Ctrl+Y), Line Ops & WinRT/Tesseract Messup Fixer.
// Mounted on Image Previewer OCR, SVG Previewer OCR, and the full Scan & OCR tab.

import { api } from './api.js';
import { escapeHTML, fixBookTypography } from './editor.js';
import { initEditorContextAndDictOverlay } from './editor-context.js';
import { overlayProofingHTML, showProofingPopup, hideProofingPopup } from './proofing-ui.js';

export const OCR_LANGUAGE_OPTIONS = [
  ['eng', 'English (en / eng)'],
  ['por', 'Portuguese (pt / por)'],
  ['spa', 'Spanish (es / spa)'],
  ['fra', 'French (fr / fra)'],
  ['deu', 'German (de / deu)'],
  ['ita', 'Italian (it / ita)'],
  ['epo', 'Esperanto (eo / epo)'],
  ['ell', 'Greek — Monotonic (el / ell)'],
  ['grc', 'Koine / Polytonic Greek (grc)'],
  ['lat', 'Latin (la / lat)'],
  ['pol', 'Polish (pl / pol)'],
  ['ces', 'Czech (cs / ces)'],
  ['slk', 'Slovak (sk / slk)'],
  ['nor', 'Norwegian (nb/nn / nor)'],
  ['mlt', 'Maltese (mt / mlt)'],
  ['cym', 'Welsh (cy / cym)'],
  ['gle', 'Irish (ga / gle)'],
];

export function ocrLangToProofLocale(ocrLang) {
  const m = {
    eng: 'en-GB', por: 'pt', spa: 'es', fra: 'fr', deu: 'de',
    ita: 'it', epo: 'eo', ell: 'el', grc: 'grc', lat: 'la',
    pol: 'pl', ces: 'cs', slk: 'sk',
  };
  return m[String(ocrLang || 'eng').toLowerCase()] || 'en-GB';
}

export function renderOCRLangOptionsHTML(selected = 'eng', extra = []) {
  const seen = new Set();
  const list = [];
  for (const [code, label] of OCR_LANGUAGE_OPTIONS) {
    seen.add(code);
    list.push([code, label]);
  }
  for (const code of extra || []) {
    const c = String(code || '').trim();
    if (c && !seen.has(c)) {
      seen.add(c);
      list.push([c, c]);
    }
  }
  return list.map(([code, label]) => `<option value="${escapeHTML(code)}" ${selected === code ? 'selected' : ''}>${escapeHTML(label)}</option>`).join('');
}

// Render the reusable OCR Editor Tools bar (Undo/Redo + Smart Non-AI OCR Fixer + Live Proofing + Line Ops)
export function renderOCREditorBarHTML(prefix) {
  return `
    <div class="ocr-tools-bar" style="display:flex;gap:4px;flex-wrap:wrap;align-items:center;padding:4px 0">
      <button type="button" class="small-btn" id="${prefix}-undo" title="Undo OCR edit (Ctrl+Z / Cmd+Z)" disabled>↶ Undo</button>
      <button type="button" class="small-btn" id="${prefix}-redo" title="Redo OCR edit (Ctrl+Y / Cmd+Shift+Z)" disabled>↷ Redo</button>
      <span style="opacity:0.35">|</span>
      <button type="button" class="small-btn btn-primary" id="${prefix}-clean-book" title="FineReader-Style 1-Click Book Page Clean (zero AI): strips stray page numbers, unwraps hyphens, reconstructs paragraphs, fixes 85+ WinRT/Tesseract OCR messups &amp; applies curly quotes">📖 Clean Book Page</button>
      <button type="button" class="small-btn" id="${prefix}-autofix" title="Fix common WinRT/Tesseract OCR messups, hyphen wraps, spaced punctuation &amp; ligatures">✨ Auto-Fix OCR</button>
      <button type="button" class="small-btn" id="${prefix}-proof" title="Re-run 5-Colour Proofing &amp; OCR Check (click any underlined word to fix like MS Word)">ABC Proof</button>
      <button type="button" class="small-btn" id="${prefix}-confusions" title="Browse SQLite index of common WinRT &amp; Tesseract OCR messups">📋 OCR Index</button>
      <span id="${prefix}-proof-pill" class="lib-val-pill muted" style="font-size:10px">Proofing…</span>
      <span style="opacity:0.35">|</span>
      <button type="button" class="small-btn" id="${prefix}-unwrap" title="Rejoin hyphenated word breaks across lines">Unwrap -↵</button>
      <button type="button" class="small-btn" id="${prefix}-join" title="Join broken single line wraps into flowing paragraphs">Join Lines</button>
      <button type="button" class="small-btn" id="${prefix}-trim" title="Trim leading/trailing whitespace">Trim WS</button>
      <button type="button" class="small-btn" id="${prefix}-noblank" title="Collapse extra blank lines">Clean Blanks</button>
      <button type="button" class="small-btn" id="${prefix}-dedupe" title="Remove consecutive duplicate lines">Dedupe</button>
      <button type="button" class="small-btn" id="${prefix}-sort" title="Sort lines A → Z">Sort A→Z</button>
      <button type="button" class="small-btn" id="${prefix}-quotes" title="Apply typographic curly quotes &amp; ellipses">Curly Quotes</button>
    </div>
    <div id="${prefix}-issues" class="ocr-issues-strip hidden" style="max-height:115px;overflow-y:auto;padding:6px 8px;background:var(--bg-workbench);border:1px solid var(--border);border-radius:4px;font-size:11.5px;display:flex;flex-direction:column;gap:4px"></div>
  `;
}

// Wrap a plain OCR <textarea> in a zero-drift live wavy-underline overlay surface so proofing lines
// appear instantaneously and clicking any underlined word opens the MS Word Proofing Popup!
function upgradeToProofOverlaySurface(textareaEl) {
  if (!textareaEl || textareaEl.dataset.ocrSurfaceReady === '1') {
    return textareaEl?.parentElement?.querySelector('.ocr-proof-hl') || null;
  }
  textareaEl.dataset.ocrSurfaceReady = '1';
  const parent = textareaEl.parentElement;
  if (!parent) return null;

  const wrap = document.createElement('div');
  wrap.className = 'ocr-proof-wrap';
  wrap.style.cssText = 'position:relative;flex:1 1 auto;min-height:135px;width:100%;border:1px solid var(--border-strong);border-radius:5px;background:var(--bg-input);overflow:hidden;';

  const pre = document.createElement('pre');
  pre.className = 'ocr-proof-hl';
  pre.setAttribute('aria-hidden', 'true');

  parent.insertBefore(wrap, textareaEl);
  wrap.appendChild(pre);
  wrap.appendChild(textareaEl);

  textareaEl.classList.add('ocr-proof-input');
  textareaEl.style.cssText = '';

  const syncScroll = () => {
    pre.scrollTop = textareaEl.scrollTop;
    pre.scrollLeft = textareaEl.scrollLeft;
  };
  textareaEl.addEventListener('scroll', syncScroll);
  return pre;
}

// Wire Live Wavy Proofing, Click-to-Proof Popup, Full Undo/Redo (Ctrl+Z / Ctrl+Y),
// Dictionary Overlay, Right-Click Menu, Line Ops & SQLite OCR Messup Fixer onto an OCR <textarea>.
export function wireOCREditorArea(rootEl, prefix, textareaEl, { getLang, onTextChanged, toast }) {
  if (!rootEl || !textareaEl) return;

  const hlPre = upgradeToProofOverlaySurface(textareaEl);
  const undoBtn = rootEl.querySelector(`#${prefix}-undo`);
  const redoBtn = rootEl.querySelector(`#${prefix}-redo`);
  const proofPill = rootEl.querySelector(`#${prefix}-proof-pill`);
  const issuesHost = rootEl.querySelector(`#${prefix}-issues`);

  // Built-in Undo / Redo stack (Ctrl+Z / Cmd+Z and Ctrl+Y / Cmd+Shift+Z)
  const history = {
    stack: [String(textareaEl.value || '')],
    idx: 0,
    ignored: [],
  };

  const syncUndoButtons = () => {
    if (undoBtn) undoBtn.disabled = history.idx <= 0;
    if (redoBtn) redoBtn.disabled = history.idx >= history.stack.length - 1;
  };

  const pushSnapshot = (val) => {
    const s = String(val ?? '');
    if (history.stack[history.idx] === s) return;
    history.stack = history.stack.slice(0, history.idx + 1);
    history.stack.push(s);
    if (history.stack.length > 80) {
      history.stack.shift();
    }
    history.idx = history.stack.length - 1;
    syncUndoButtons();
  };

  const virtualTab = {
    path: `ocr::${prefix}`,
    name: 'OCR Text',
    ext: '.txt',
    isBinary: false,
    content: textareaEl.value || '',
    _proofReport: null,
  };

  const renderOverlay = () => {
    if (!hlPre) return;
    const raw = String(textareaEl.value || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    let html = escapeHTML(raw);
    const issues = virtualTab._proofReport?.issues;
    if (issues && issues.length) {
      html = overlayProofingHTML(html, issues);
    }
    hlPre.innerHTML = html + '\n';
    hlPre.scrollTop = textareaEl.scrollTop;
    hlPre.scrollLeft = textareaEl.scrollLeft;
  };

  let proofTimer = null;
  let proofSeq = 0;

  const setVal = (next, recordHistory = true) => {
    const norm = String(next ?? '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    textareaEl.value = norm;
    virtualTab.content = norm;
    if (recordHistory) pushSnapshot(norm);
    renderOverlay();
    onTextChanged?.(norm);
    scheduleLiveProof(180);
  };

  const doUndo = () => {
    if (history.idx <= 0) return;
    history.idx--;
    const prev = history.stack[history.idx];
    syncUndoButtons();
    setVal(prev, false);
    toast?.('Undo');
  };

  const doRedo = () => {
    if (history.idx >= history.stack.length - 1) return;
    history.idx++;
    const next = history.stack[history.idx];
    syncUndoButtons();
    setVal(next, false);
    toast?.('Redo');
  };

  undoBtn?.addEventListener('click', doUndo);
  redoBtn?.addEventListener('click', doRedo);

  textareaEl.addEventListener('keydown', (e) => {
    const mod = e.ctrlKey || e.metaKey;
    if (!mod) return;
    const k = e.key.toLowerCase();
    if (k === 'z' && !e.shiftKey) {
      e.preventDefault();
      doUndo();
    } else if (k === 'y' || (k === 'z' && e.shiftKey)) {
      e.preventDefault();
      doRedo();
    }
  });

  let inputHistTimer = null;
  textareaEl.addEventListener('input', () => {
    const val = String(textareaEl.value || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    virtualTab.content = val;
    renderOverlay();
    onTextChanged?.(val);
    clearTimeout(inputHistTimer);
    inputHistTimer = setTimeout(() => pushSnapshot(val), 350);
    scheduleLiveProof(240);
  });

  const replaceRange = (start, end, repl) => {
    const val = textareaEl.value || '';
    const next = val.slice(0, start) + repl + val.slice(end);
    setVal(next, true);
    textareaEl.focus();
    const pos = start + repl.length;
    textareaEl.setSelectionRange(pos, pos);
  };

  const applyIssueFix = (issue, repl) => {
    const val = textareaEl.value || '';
    let s = Number(issue.start) || 0;
    let en = Number(issue.end) || 0;
    if (issue.text && val.slice(s, en) !== issue.text) {
      const idx = val.indexOf(issue.text, Math.max(0, s - 40));
      if (idx >= 0) { s = idx; en = idx + issue.text.length; }
      else return;
    }
    replaceRange(s, en, repl);
    hideProofingPopup(true);
  };

  // Click any wavy-underlined word in OCR text -> open MS Word-style Proofing Popup immediately!
  const hitTestOCRProofMark = (clientX, clientY) => {
    const issues = virtualTab._proofReport?.issues;
    if (!hlPre || !issues || !issues.length) return null;
    const marks = hlPre.querySelectorAll('span.proof-mark[data-proof-idx]');
    for (let i = 0; i < marks.length; i++) {
      const sp = marks[i];
      const r = sp.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) continue;
      if (clientX >= r.left - 2 && clientX <= r.right + 2 && clientY >= r.top - 2 && clientY <= r.bottom + 3) {
        const issue = issues[Number(sp.dataset.proofIdx)];
        if (issue) return { issue, rect: r };
      }
    }
    return null;
  };

  textareaEl.addEventListener('click', (e) => {
    if (textareaEl.selectionEnd > textareaEl.selectionStart) return; // Don't hijack drag selection for Dictionary
    const hit = hitTestOCRProofMark(e.clientX, e.clientY);
    if (!hit) return;
    showProofingPopup({
      issue: hit.issue,
      anchorRect: hit.rect,
      onReplace: applyIssueFix,
      onAddProjectWord: (w) => {
        api.saveProjectDictionaryWords([{ word: w, partOfSpeech: 'term', definition: 'Added from OCR proofing' }]).catch(() => {});
        toast?.(`Added “${w}” to Project Dictionary`);
        runProof(false);
      },
      onAddCustomWord: (w) => {
        api.saveDictionaryWord(w, 'term', 'Added from OCR proofing').catch(() => {});
        toast?.(`Added “${w}” to Global Dictionary`);
        runProof(false);
      },
      onIgnore: (w) => {
        history.ignored.push(String(w || '').toLowerCase());
        runProof(false);
      },
    });
  });

  initEditorContextAndDictOverlay(textareaEl, {
    getActiveTab: () => {
      virtualTab.content = textareaEl.value || '';
      return virtualTab;
    },
    getFileLocale: () => ocrLangToProofLocale(getLang?.()),
    isEditorDictOverlayEnabled: () => true,
    onProofReplace: applyIssueFix,
    onAddProjectWord: (w) => {
      api.saveProjectDictionaryWords([{ word: w, partOfSpeech: 'term', definition: 'Added from OCR proofing' }]).catch(() => {});
      toast?.(`Added “${w}” to Project Dictionary`);
      runProof(false);
    },
    onAddCustomWord: (w) => {
      api.saveDictionaryWord(w, 'term', 'Added from OCR proofing').catch(() => {});
      toast?.(`Added “${w}” to Global Dictionary`);
      runProof(false);
    },
    onWrap: (before, after, ph) => {
      const s = textareaEl.selectionStart || 0;
      const e = textareaEl.selectionEnd || 0;
      const sel = (textareaEl.value || '').slice(s, e) || ph || '';
      replaceRange(s, e, before + sel + after);
    },
    onInsertText: (txt) => {
      const s = textareaEl.selectionStart || 0;
      const e = textareaEl.selectionEnd || 0;
      replaceRange(s, e, txt);
    },
    onReplaceRange: replaceRange,
    toast,
  });

  const runProof = async (showDrawer = false) => {
    const txt = String(textareaEl.value || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    if (!txt.trim()) {
      virtualTab._proofReport = null;
      renderOverlay();
      if (proofPill) { proofPill.textContent = 'ABC Idle'; proofPill.className = 'lib-val-pill muted'; }
      return;
    }
    const mySeq = ++proofSeq;
    const locale = ocrLangToProofLocale(getLang?.());
    try {
      const [rep, ocrHits] = await Promise.all([
        api.proofDocument(txt, locale, '.txt', true, true, true, true, true, history.ignored),
        api.scanOCRMessups(txt).catch(() => []),
      ]);
      if (mySeq !== proofSeq) return;
      virtualTab._proofReport = rep;
      renderOverlay();
      const allIssues = rep?.issues || [];
      const hitCount = (ocrHits || []).length;
      if (proofPill) {
        if (!allIssues.length && !hitCount) {
          proofPill.textContent = `ABC ✓ Clean (${locale})`;
          proofPill.className = 'lib-val-pill clean';
        } else {
          proofPill.textContent = `ABC ${allIssues.length} issue(s)${hitCount ? ` · ${hitCount} OCR` : ''}`;
          proofPill.className = 'lib-val-pill warn';
        }
      }
      if (!showDrawer || !issuesHost) return;
      issuesHost.classList.remove('hidden');
      if (!allIssues.length && !hitCount) {
        issuesHost.innerHTML = `<span style="color:var(--success)">✓ Proofing (${escapeHTML(locale)}) &amp; OCR Messup Check: 0 issues found!</span>`;
        return;
      }
      const hitHTML = (ocrHits || []).map((h) => `
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
          <span class="lib-val-pill warn">OCR ×${h.count}</span>
          <code>${escapeHTML(h.pattern)}</code> → <code>${escapeHTML(h.replacement)}</code>
          <span class="mini-card-sub">(${escapeHTML(h.engine)} · ${escapeHTML(h.notes)})</span>
        </div>
      `).join('');
      const issHTML = allIssues.slice(0, 24).map((it, idx) => {
        const icon = it.category === 'spelling' ? '🔴' : it.category === 'grammar' ? '🟢' : it.category === 'style' ? '🔵' : '🟣';
        const fixBtn = (it.suggestions && it.suggestions[0])
          ? `<button type="button" class="small-btn" data-ocr-fix="${idx}">→ ${escapeHTML(it.suggestions[0])}</button>`
          : '';
        return `
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
            <span>${icon} <strong>${escapeHTML(it.text)}</strong></span>
            <span class="mini-card-sub">${escapeHTML(it.message)}</span>
            ${fixBtn}
          </div>
        `;
      }).join('');
      issuesHost.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center">
          <strong>Proofing (${escapeHTML(locale)}): ${allIssues.length} issue(s) · ${hitCount} OCR pattern(s) — click any underlined word to fix</strong>
          <button type="button" class="icon-mini" id="${prefix}-iss-close">✕</button>
        </div>
        ${hitHTML}${issHTML}
      `;
      issuesHost.querySelector(`#${prefix}-iss-close`)?.addEventListener('click', () => issuesHost.classList.add('hidden'));
      issuesHost.querySelectorAll('[data-ocr-fix]').forEach((b) => {
        b.addEventListener('click', () => {
          const it = allIssues[Number(b.dataset.ocrFix)];
          if (it && it.suggestions?.[0]) {
            applyIssueFix(it, it.suggestions[0]);
          }
        });
      });
    } catch (err) {
      if (showDrawer) toast?.(`Proofing failed: ${err}`);
    }
  };

  function scheduleLiveProof(delay = 180) {
    clearTimeout(proofTimer);
    proofTimer = setTimeout(() => runProof(false), delay);
  }

  rootEl.querySelector(`#${prefix}-proof`)?.addEventListener('click', () => runProof(true));

  rootEl.querySelector(`#${prefix}-clean-book`)?.addEventListener('click', async () => {
    const raw = textareaEl.value || '';
    if (!raw.trim()) return;
    try {
      // 1. Strip standalone page numbers & trailing spaces
      let cleaned = raw
        .replace(/\r\n/g, '\n')
        .split('\n')
        .filter((ln) => !/^\s*(?:[-—–]\s*)?\d{1,4}(?:\s*[-—–])?\s*$/.test(ln))
        .map((ln) => ln.replace(/[ \t]+$/g, ''))
        .join('\n');
      // 2. Rejoin hyphenated end-of-line word breaks
      cleaned = cleaned.replace(/([A-Za-zÀ-ÖØ-öø-ÿĉĝĥĵŝŭ]{2,})-\n([a-zà-öø-ÿĉĝĥĵŝŭ]{2,})/g, '$1$2');
      // 3. Reconstruct true paragraphs (join soft line wraps while preserving blank-line breaks & dialogue starts)
      cleaned = cleaned.replace(/([^\n.!?:;”"'])\n(?=[a-zà-öø-ÿĉĝĥĵŝŭ(])/g, '$1 ');
      // 4. Run SQLite 85+ WinRT/Tesseract OCR messup & punctuation auto-fixer
      const res = await api.autoFixOCRMessups(cleaned);
      if (res && typeof res.text === 'string') cleaned = res.text;
      // 5. Apply typographic curly quotes & ellipses
      cleaned = fixBookTypography(cleaned, '.txt', { quoteStyle: 'curly', spaceBeforeEllipsis: false }).trim();
      setVal(cleaned, true);
      toast?.(`Book Page Cleaned (${res?.fixCount || 0} OCR fixes + paragraphs & curly quotes · Ctrl+Z to undo)`);
    } catch (err) {
      toast?.(`Clean Book Page failed: ${err}`);
    }
  });

  rootEl.querySelector(`#${prefix}-autofix`)?.addEventListener('click', async () => {
    const txt = textareaEl.value || '';
    if (!txt.trim()) return;
    try {
      const res = await api.autoFixOCRMessups(txt);
      if (res && typeof res.text === 'string') {
        setVal(res.text, true);
        toast?.(res.summary || `Fixed ${res.fixCount} OCR messup(s) (Ctrl+Z to undo)`);
      }
    } catch (err) {
      toast?.(`OCR auto-fix failed: ${err}`);
    }
  });

  rootEl.querySelector(`#${prefix}-confusions`)?.addEventListener('click', async () => {
    try {
      const rows = (await api.listOCRConfusions()) || [];
      if (!issuesHost) return;
      issuesHost.classList.remove('hidden');
      issuesHost.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">
          <strong>SQLite Common WinRT &amp; Tesseract OCR Messups Index (${rows.length} patterns)</strong>
          <button type="button" class="icon-mini" id="${prefix}-idx-close">✕</button>
        </div>
        ${rows.map((r) => `
          <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
            <code>${escapeHTML(r.pattern)}</code> → <code>${escapeHTML(r.replacement)}</code>
            <span class="lib-val-pill ${r.autoSafe ? 'clean' : 'muted'}" style="font-size:9.5px">${r.autoSafe ? 'Auto-Fix' : 'Review'}</span>
            <span class="mini-card-sub">${escapeHTML(r.engine)} · ${escapeHTML(r.notes)}</span>
          </div>
        `).join('')}
      `;
      issuesHost.querySelector(`#${prefix}-idx-close`)?.addEventListener('click', () => issuesHost.classList.add('hidden'));
    } catch (err) {
      toast?.(`Could not load OCR index: ${err}`);
    }
  });

  // Line Operations (every op pushes onto the Undo/Redo stack!)
  rootEl.querySelector(`#${prefix}-unwrap`)?.addEventListener('click', () => {
    setVal((textareaEl.value || '').replace(/([A-Za-zÀ-ÖØ-öø-ÿĉĝĥĵŝŭ]{2,})-\r?\n([a-zà-öø-ÿĉĝĥĵŝŭ]{2,})/g, '$1$2'), true);
    toast?.('Rejoined hyphenated line breaks (Ctrl+Z to undo)');
  });
  rootEl.querySelector(`#${prefix}-join`)?.addEventListener('click', () => {
    setVal((textareaEl.value || '').replace(/([^\n])\r?\n([^\n])/g, '$1 $2'), true);
    toast?.('Joined soft line breaks into paragraphs (Ctrl+Z to undo)');
  });
  rootEl.querySelector(`#${prefix}-trim`)?.addEventListener('click', () => {
    setVal((textareaEl.value || '').split(/\r?\n/).map((l) => l.trim()).join('\n'), true);
    toast?.('Trimmed leading & trailing whitespace (Ctrl+Z to undo)');
  });
  rootEl.querySelector(`#${prefix}-noblank`)?.addEventListener('click', () => {
    setVal((textareaEl.value || '').replace(/\n{3,}/g, '\n\n').trim(), true);
    toast?.('Collapsed extra blank lines (Ctrl+Z to undo)');
  });
  rootEl.querySelector(`#${prefix}-dedupe`)?.addEventListener('click', () => {
    const out = [];
    for (const l of (textareaEl.value || '').split(/\r?\n/)) {
      if (out.length === 0 || out[out.length - 1] !== l || l.trim() === '') out.push(l);
    }
    setVal(out.join('\n'), true);
    toast?.('Removed consecutive duplicate lines (Ctrl+Z to undo)');
  });
  rootEl.querySelector(`#${prefix}-sort`)?.addEventListener('click', () => {
    const sorted = (textareaEl.value || '').split(/\r?\n/).sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }));
    setVal(sorted.join('\n'), true);
    toast?.('Sorted lines A → Z (Ctrl+Z to undo)');
  });
  rootEl.querySelector(`#${prefix}-quotes`)?.addEventListener('click', () => {
    setVal(fixBookTypography(textareaEl.value || '', '.txt', { quoteStyle: 'curly', spaceBeforeEllipsis: false }), true);
    toast?.('Applied typographic curly quotes & ellipses (Ctrl+Z to undo)');
  });

  syncUndoButtons();
  renderOverlay();
  // Instantly run live 5-colour proofing when OCR text is already present!
  if ((textareaEl.value || '').trim()) {
    runProof(false);
  }
}
