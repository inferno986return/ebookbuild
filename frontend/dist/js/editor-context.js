// Code Editor Right-Click Context Menu & Optional Word-Selection Dictionary Overlay
// Integrates Webster 1913 / Esperanto / Koine / Coptic / Project Dictionary lookups,
// 5-Colour Proofing quick-fixes (incl. Yellow WEB Scripture), CSS Jump, Intentions & Formatting.

import { escapeHTML } from './editor.js';
import { showDictionaryPopup, closeReaderPopovers } from './reader-overlays.js';

let activeCtxMenu = null;

export function closeEditorContextMenu() {
  if (activeCtxMenu) {
    activeCtxMenu.remove();
    activeCtxMenu = null;
  }
}

document.addEventListener('mousedown', (e) => {
  if (activeCtxMenu && !activeCtxMenu.contains(e.target)) {
    closeEditorContextMenu();
  }
});

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && activeCtxMenu) {
    closeEditorContextMenu();
  }
});

function extractWordAtOffset(text, offset) {
  if (!text) return { word: '', start: offset, end: offset };
  const isWordChar = (ch) => /[\p{L}\p{M}0-9'’-]/u.test(ch);
  let start = Math.max(0, Math.min(offset, text.length));
  let end = start;
  if (start > 0 && !isWordChar(text[start] || '') && isWordChar(text[start - 1] || '')) {
    start--;
    end = start;
  }
  while (start > 0 && isWordChar(text[start - 1])) start--;
  while (end < text.length && isWordChar(text[end])) end++;
  const raw = text.slice(start, end).replace(/^['’-]+|['’-]+$/g, '');
  return { word: raw, start, end };
}

const HTML_VOID_TAGS = new Set([
  'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input',
  'link', 'meta', 'param', 'source', 'track', 'wbr',
]);

// Scan markup up to offset with an element stack to inherit the innermost enclosing
// xml:lang or lang attribute (e.g. <span xml:lang="eo">…</span>, <i lang="fr">…</i>).
export function detectEnclosingLangTag(text, offset) {
  if (!text || offset <= 0) return { inlineLang: '', htmlLang: '' };
  const slice = text.slice(0, offset);
  if (!slice.includes('<')) return { inlineLang: '', htmlLang: '' };

  const tagRe = /<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<!DOCTYPE[^>]*>|<(\/?)([a-zA-Z][\w:-]*)(\s[^<>]*?)?(\/?)>/g;
  const xmlLangRe = /\bxml:lang\s*=\s*["']([a-zA-Z]{2,3}(?:-[a-zA-Z0-9]{2,8})*)["']/i;
  const plainLangRe = /(?:^|[\s])lang\s*=\s*["']([a-zA-Z]{2,3}(?:-[a-zA-Z0-9]{2,8})*)["']/i;

  const stack = [];
  let htmlLang = '';
  let m;
  while ((m = tagRe.exec(slice)) !== null) {
    const raw = m[0];
    if (raw.startsWith('<!--') || raw.startsWith('<?') || raw.startsWith('<!')) continue;
    const isClose = m[1] === '/';
    const tag = (m[2] || '').toLowerCase();
    const attrs = m[3] || '';
    const isSelf = m[4] === '/';

    if (isClose) {
      for (let i = stack.length - 1; i >= 0; i--) {
        if (stack[i].tag === tag) {
          stack.length = i;
          break;
        }
      }
      continue;
    }

    let tagLang = '';
    if (attrs) {
      const xm = xmlLangRe.exec(attrs);
      const pm = xm ? null : plainLangRe.exec(attrs);
      tagLang = (xm?.[1] || pm?.[1] || '').trim();
    }

    if (tag === 'html') {
      if (tagLang) htmlLang = tagLang;
      continue;
    }
    if (!isSelf && !HTML_VOID_TAGS.has(tag)) {
      stack.push({ tag, lang: tagLang });
    }
  }

  let inlineLang = '';
  for (let i = stack.length - 1; i >= 0; i--) {
    if (stack[i].lang) {
      inlineLang = stack[i].lang;
      break;
    }
  }
  return { inlineLang, htmlLang };
}

function resolveLangAtOffset(text, offset, hooks) {
  const { inlineLang, htmlLang } = detectEnclosingLangTag(text, offset);
  if (inlineLang) return inlineLang;
  const fileLoc = String(hooks.getFileLocale?.() || '').trim();
  if (fileLoc && fileLoc.toLowerCase() !== 'auto') return fileLoc;
  return htmlLang || '';
}

function findProofIssueAtOffset(tab, offset) {
  const issues = tab?._proofReport?.issues;
  if (!issues || !issues.length) return null;
  return issues.find((it) => offset >= it.start && offset <= it.end) || null;
}

export function initEditorContextAndDictOverlay(editor, hooks) {
  if (!editor) return;

  // 1. Optional Editor Dictionary Overlay on word selection / double-click (instant & deduplicated)
  let selTimer = null;
  let lastSelKey = '';
  const isOffsetInsideHTMLTag = (text, pos) => {
    // Allow dictionary lookup anywhere inside HTML/XHTML comments (<!-- ... -->), even long multi-paragraph comments
    const cBefore = text.slice(Math.max(0, pos - 16000), pos);
    const lastCommOpen = cBefore.lastIndexOf('<!--');
    const lastCommClose = cBefore.lastIndexOf('-->');
    if (lastCommOpen > lastCommClose) return false;

    const before = text.slice(Math.max(0, pos - 400), pos);
    const lastLt = before.lastIndexOf('<');
    const lastGt = before.lastIndexOf('>');
    return lastLt > lastGt;
  };
  const triggerEditorDictOverlay = (e) => {
    if (!hooks.isEditorDictOverlayEnabled?.()) return;
    clearTimeout(selTimer);
    selTimer = setTimeout(() => {
      const s = editor.selectionStart;
      const en = editor.selectionEnd;
      if (en <= s || en - s > 48) {
        lastSelKey = '';
        return;
      }
      const key = `${s}:${en}`;
      if (key === lastSelKey) return;
      const text = editor.value || '';
      const sel = text.slice(s, en).trim();
      if (!sel || /\s/.test(sel) || /[<>{}=/\\]/.test(sel) || /^\d+$/.test(sel)) return;
      // Don't pop dictionary on HTML/XHTML tag names or attribute names when double-clicking markup
      if (isOffsetInsideHTMLTag(text, s)) return;
      lastSelKey = key;
      const inheritedLang = resolveLangAtOffset(text, s, hooks);
      showDictionaryPopup({
        word: sel,
        lang: inheritedLang,
        clientX: e.clientX || (window.innerWidth / 2),
        clientY: e.clientY || (window.innerHeight / 2),
        toast: hooks.toast,
        onAddProjectWord: hooks.onAddProjectWord,
      });
    }, 55);
  };

  editor.addEventListener('mousedown', () => {
    clearTimeout(selTimer);
    lastSelKey = '';
    closeReaderPopovers();
  });
  editor.addEventListener('keydown', () => {
    clearTimeout(selTimer);
    lastSelKey = '';
    closeReaderPopovers();
  });
  editor.addEventListener('scroll', () => {
    clearTimeout(selTimer);
    lastSelKey = '';
    closeReaderPopovers();
  });
  editor.addEventListener('mouseup', (e) => {
    if (e.button === 0) triggerEditorDictOverlay(e);
  });
  editor.addEventListener('dblclick', (e) => {
    triggerEditorDictOverlay(e);
  });

  // 2. Rich Code Editor Right-Click Context Menu
  editor.addEventListener('contextmenu', (e) => {
    const tab = hooks.getActiveTab?.();
    if (!tab || tab.isBinary) return;
    e.preventDefault();
    closeEditorContextMenu();
    closeReaderPopovers();

    const text = editor.value || '';
    const selStart = editor.selectionStart || 0;
    const selEnd = editor.selectionEnd || 0;
    const hasSel = selEnd > selStart;
    const selectedText = hasSel ? text.slice(selStart, selEnd).trim() : '';

    // Determine target word (either selection or word at caret)
    const caretWordInfo = extractWordAtOffset(text, selStart);
    const targetWord = (hasSel && selectedText.length <= 48 && !/\s/.test(selectedText))
      ? selectedText
      : caretWordInfo.word;

    const issue = findProofIssueAtOffset(tab, selStart);
    const shortWord = targetWord.length > 26 ? targetWord.slice(0, 26) + '…' : targetWord;

    const menu = document.createElement('div');
    menu.className = 'editor-ctx-menu';
    const items = [];

    // Section A: Active Proofing Issue Quick-Fixes (Red / Green / Blue / Purple / Yellow Scripture)
    if (issue) {
      if (issue.category === 'scripture') {
        const verseQuote = (issue.suggestions && issue.suggestions[0]) || '';
        items.push({ header: `🟡 Scripture · ${issue.text}` });
        if (verseQuote) {
          items.push({ label: '↙ Insert Inline WEB Quote', act: () => hooks.onProofReplace?.(issue, verseQuote) });
        }
        items.push({ label: `📜 Open “${issue.text}” in Scripture Panel`, act: () => hooks.onOpenScripture?.(issue.text) });
        items.push({ sep: true });
      } else {
        items.push({ header: `${issue.category === 'spelling' ? '🔴 Spelling' : issue.category === 'grammar' ? '🟢 Grammar' : '🔵 Style'} · ${issue.text}` });
        (issue.suggestions || []).slice(0, 5).forEach((s) => {
          items.push({ label: `✓ Replace with “${s}”`, bold: true, act: () => hooks.onProofReplace?.(issue, s) });
        });
        if (issue.category === 'spelling') {
          items.push({ label: `+ Add “${issue.text}” to Project Dictionary`, act: () => hooks.onAddProjectWord?.(issue.text) });
          items.push({ label: `+ Add “${issue.text}” to Global Dictionary`, act: () => hooks.onAddCustomWord?.(issue.text) });
        }
        items.push({ label: 'Ignore Once (Session)', act: () => hooks.onIgnoreWord?.(issue.text) });
        items.push({ sep: true });
      }
    }

    // Section B: Dictionary Overlay & Scripture Lookup
    if (targetWord) {
      const inheritedLang = resolveLangAtOffset(text, selStart, hooks);
      const langSuffix = inheritedLang ? ` (${inheritedLang})` : '';
      items.push({
        label: `📖 Look up “${shortWord}” in Dictionary${langSuffix}`,
        act: () => showDictionaryPopup({
          word: targetWord,
          lang: inheritedLang,
          clientX: e.clientX,
          clientY: e.clientY,
          toast: hooks.toast,
          onAddProjectWord: hooks.onAddProjectWord,
        }),
      });
      items.push({
        label: `📜 Search “${shortWord}” in Scripture Viewer`,
        act: () => hooks.onOpenScripture?.(selectedText || targetWord),
      });
      if (!issue) {
        items.push({ label: `+ Add “${shortWord}” to Project Dictionary`, act: () => hooks.onAddProjectWord?.(targetWord) });
      }
      items.push({ sep: true });
    } else if (hasSel && selectedText.length <= 80) {
      items.push({
        label: `📜 Search Selection in Scripture Viewer`,
        act: () => hooks.onOpenScripture?.(selectedText),
      });
      items.push({ sep: true });
    }

    // Section C: IDE & Markup Actions
    items.push({ label: '💡 Intention Actions / Quick Fixes', kbd: 'Alt+Enter', act: () => hooks.onIntentionActions?.() });
    if (hasSel) {
      items.push({ label: 'Wrap in <em>…</em> (Italic)', act: () => hooks.onWrap?.('<em>', '</em>', 'text') });
      items.push({ label: 'Wrap in <strong>…</strong> (Bold)', act: () => hooks.onWrap?.('<strong>', '</strong>', 'text') });
      items.push({ label: 'Wrap in <span xml:lang="eo">…</span>', act: () => hooks.onWrap?.('<span xml:lang="eo">', '</span>', 'vorto') });
      items.push({ label: `🔍 Find “${selectedText.slice(0, 22)}${selectedText.length > 22 ? '…' : ''}” in File`, kbd: 'Ctrl+F', act: () => hooks.onFindText?.(selectedText) });
    }
    items.push({ sep: true });

    // Section D: Clipboard
    items.push({
      label: 'Cut', kbd: 'Ctrl+X', disabled: !hasSel,
      act: () => {
        if (!hasSel) return;
        navigator.clipboard?.writeText(text.slice(selStart, selEnd)).catch(() => {});
        document.execCommand('delete');
      },
    });
    items.push({
      label: 'Copy', kbd: 'Ctrl+C', disabled: !hasSel,
      act: () => {
        if (!hasSel) return;
        navigator.clipboard?.writeText(text.slice(selStart, selEnd)).catch(() => {});
      },
    });
    items.push({
      label: 'Paste', kbd: 'Ctrl+V',
      act: async () => {
        try {
          const clip = await navigator.clipboard.readText();
          if (clip) hooks.onInsertText?.(clip);
        } catch (_) {
          document.execCommand('paste');
        }
      },
    });
    items.push({
      label: 'Select All', kbd: 'Ctrl+A',
      act: () => { editor.focus(); editor.select(); },
    });

    items.forEach((it) => {
      if (it.sep) {
        const hr = document.createElement('div');
        hr.className = 'editor-ctx-sep';
        menu.appendChild(hr);
        return;
      }
      if (it.header) {
        const hd = document.createElement('div');
        hd.className = 'editor-ctx-head';
        hd.textContent = it.header;
        menu.appendChild(hd);
        return;
      }
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'editor-ctx-item' + (it.bold ? ' ctx-bold' : '');
      if (it.disabled) btn.disabled = true;
      btn.innerHTML = `<span>${escapeHTML(it.label)}</span>${it.kbd ? `<span class="editor-ctx-kbd">${escapeHTML(it.kbd)}</span>` : ''}`;
      btn.addEventListener('mousedown', (ev) => {
        ev.preventDefault();
        closeEditorContextMenu();
        it.act?.();
      });
      menu.appendChild(btn);
    });

    document.body.appendChild(menu);
    activeCtxMenu = menu;
    const rect = menu.getBoundingClientRect();
    const pad = 8;
    let left = Math.min(window.innerWidth - rect.width - pad, Math.max(pad, e.clientX));
    let top = Math.min(window.innerHeight - rect.height - pad, Math.max(pad, e.clientY));
    menu.style.left = `${left}px`;
    menu.style.top = `${top}px`;
  });
}
