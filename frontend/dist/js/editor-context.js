// Code Editor Right-Click Context Menu & Optional Word-Selection Dictionary Overlay
// Integrates Webster/OEWN, Brands, Non-Profits/Charities, Government Depts, Esperanto, Koine, Coptic,
// 5-Colour Proofing quick-fixes, Live Language Identification & xml:lang/lang Replacement,
// Reference Auto-Numbering, and Shared Template saving.

import { api } from './api.js';
import { escapeHTML } from './editor.js';
import { showDictionaryPopup, closeReaderPopovers, inspectXMLEntity } from './reader-overlays.js';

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

function extractEntityAtOffset(text, offset) {
  if (!text) return '';
  const startScan = Math.max(0, offset - 18);
  const endScan = Math.min(text.length, offset + 18);
  const sub = text.slice(startScan, endScan);
  const re = /&(?:#x[0-9a-fA-F]{1,6}|#[0-9]{1,7}|[a-zA-Z][a-zA-Z0-9]{1,31});/g;
  let m;
  while ((m = re.exec(sub)) !== null) {
    const absS = startScan + m.index;
    const absE = absS + m[0].length;
    if (offset >= absS && offset <= absE) return m[0];
  }
  return '';
}

function extractWordAtOffset(text, offset) {
  if (!text) return { word: '', start: offset, end: offset };
  const isWordChar = (ch) => /[\p{L}\p{M}0-9'’.-]/u.test(ch);
  let start = Math.max(0, Math.min(offset, text.length));
  let end = start;
  if (start > 0 && !isWordChar(text[start] || '') && isWordChar(text[start - 1] || '')) {
    start--;
    end = start;
  }
  while (start > 0 && isWordChar(text[start - 1])) start--;
  while (end < text.length && isWordChar(text[end])) end++;
  const raw = text.slice(start, end).replace(/^['’.-]+|['’-]+$/g, '');
  // Keep trailing dot only for dotted abbreviations like "i.e.", "e.g.", "M.D.", "Ph.D.", "F.B.E.A."
  const cleaned = /\.[A-Za-z]\.$/.test(raw) ? raw : raw.replace(/\.+$/, '');
  return { word: cleaned, start, end };
}

const HTML_VOID_TAGS = new Set([
  'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input',
  'link', 'meta', 'param', 'source', 'track', 'wbr',
]);

// Scan markup up to offset with an element stack to find:
//  - inlineLang / htmlLang (for dictionary inheritance)
//  - enclosingLangTag: exact offsets of the nearest enclosing tag carrying xml:lang / lang
//    so the context menu can inspect its text and replace the lang code in 1 click!
export function detectEnclosingLangTag(text, offset) {
  if (!text || offset <= 0) return { inlineLang: '', htmlLang: '', enclosingLangTag: null };
  const slice = text.slice(0, offset);
  if (!slice.includes('<')) return { inlineLang: '', htmlLang: '', enclosingLangTag: null };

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
      stack.push({
        tag,
        lang: tagLang,
        openStart: m.index,
        openEnd: m.index + raw.length,
        rawOpen: raw,
      });
    }
  }

  let inlineLang = '';
  let enclosingLangTag = null;
  for (let i = stack.length - 1; i >= 0; i--) {
    if (stack[i].lang) {
      inlineLang = stack[i].lang;
      // Find matching closing tag to extract enclosed text for auto-identification
      const closeRe = new RegExp(`</${stack[i].tag}\\s*>`, 'i');
      const rest = text.slice(stack[i].openEnd, Math.min(text.length, stack[i].openEnd + 2000));
      const cm = closeRe.exec(rest);
      const innerText = cm ? rest.slice(0, cm.index) : rest.slice(0, 300);
      enclosingLangTag = {
        ...stack[i],
        innerText,
      };
      break;
    }
  }
  return { inlineLang, htmlLang, enclosingLangTag };
}

function replaceLangAttrInOpenTag(rawOpen, newLang) {
  let out = rawOpen;
  const hasXmlLang = /\bxml:lang\s*=\s*["'][^"']*["']/i.test(out);
  const hasPlainLang = /(?:^|[\s])lang\s*=\s*["'][^"']*["']/i.test(out);
  if (hasXmlLang) {
    out = out.replace(/\bxml:lang\s*=\s*["'][^"']*["']/i, `xml:lang="${newLang}"`);
  }
  if (hasPlainLang) {
    out = out.replace(/(^|[\s])lang\s*=\s*["'][^"']*["']/i, `$1lang="${newLang}"`);
  }
  if (!hasXmlLang && !hasPlainLang) {
    out = out.replace(/>$/, ` xml:lang="${newLang}">`);
  }
  return out;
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

const QUICK_LANG_CHOICES = [
  ['en-GB', 'English (UK)'],
  ['en-US', 'English (US)'],
  ['pt-PT', 'Portuguese (EU)'],
  ['pt-BR', 'Portuguese (BR)'],
  ['es-ES', 'Spanish (Castilian)'],
  ['es-419', 'Spanish (LatAm)'],
  ['eo', 'Esperanto'],
  ['fr', 'French'],
  ['it', 'Italian'],
  ['de', 'German'],
  ['grc', 'Koine Greek'],
  ['la', 'Latin'],
  ['mt', 'Maltese'],
  ['nb', 'Norwegian Bokmål'],
  ['nn', 'Norwegian Nynorsk'],
  ['cy', 'Welsh'],
  ['ga', 'Irish'],
  ['gd', 'Scottish Gaelic'],
];

export function initEditorContextAndDictOverlay(editor, hooks) {
  if (!editor) return;

  // 1. Optional Editor Dictionary Overlay on word or entity-phrase selection (instant & deduplicated)
  let selTimer = null;
  let lastSelKey = '';
  const isOffsetInsideHTMLTag = (text, pos) => {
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
      if (en <= s || en - s > 64) {
        lastSelKey = '';
        return;
      }
      const key = `${s}:${en}`;
      if (key === lastSelKey) return;
      const text = editor.value || '';
      const sel = text.slice(s, en).trim();
      // If user selected or double-clicked an XML/HTML entity (&amp;, &#160;, &mdash;), show Entity Inspector!
      const entDirect = inspectXMLEntity(sel) ? sel : extractEntityAtOffset(text, s);
      if (entDirect && (sel === entDirect || sel === entDirect.replace(/^&|;$/g, ''))) {
        lastSelKey = key;
        showDictionaryPopup({
          word: entDirect,
          lang: '',
          clientX: e.clientX || (window.innerWidth / 2),
          clientY: e.clientY || (window.innerHeight / 2),
          toast: hooks.toast,
        });
        return;
      }
      const words = sel ? sel.split(/\s+/) : [];
      if (!sel || words.length > 6 || /[<>{}=/\\]/.test(sel) || /^\d+$/.test(sel)) return;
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

  // 2. Rich Code Editor Right-Click Context Menu (with Language Identification & xml:lang Replacement)
  editor.addEventListener('contextmenu', async (e) => {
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
    const selWords = selectedText ? selectedText.split(/\s+/) : [];
    const isXHTML = /\.(?:xhtml|html|htm|xml)$/i.test(tab.ext || tab.name || '');

    // Determine target entity, word, OR multi-word entity phrase (e.g. "American Theater Wing", "HM Treasury")
    const caretEntity = extractEntityAtOffset(text, selStart);
    const selectedEntity = inspectXMLEntity(selectedText) ? selectedText : '';
    const entityToken = selectedEntity || (!hasSel ? caretEntity : '');
    const caretWordInfo = extractWordAtOffset(text, selStart);
    const targetTerm = entityToken || ((hasSel && selectedText.length <= 64 && selWords.length <= 6 && !/[<>{}]/.test(selectedText))
      ? selectedText
      : caretWordInfo.word);

    const { inlineLang, enclosingLangTag } = detectEnclosingLangTag(text, selStart);
    const issue = findProofIssueAtOffset(tab, selStart);
    const shortWord = targetTerm.length > 30 ? targetTerm.slice(0, 29) + '…' : targetTerm;

    // Auto-identify language of either the selected text OR the enclosing xml:lang element's text!
    let detectedLang = null;
    const probeForLang = selectedText || enclosingLangTag?.innerText || '';
    if (probeForLang && probeForLang.trim().length >= 2) {
      try {
        detectedLang = await api.detectSnippetLanguage(probeForLang);
      } catch (_) {}
    }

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
        const catLabels = {
          spelling: '🔴 Spelling',
          grammar: '🟢 Grammar',
          style: '🔵 Style',
          smart: issue.code === 'SM-ADDRESS' ? '🟣 Address (Smart Tag)' : '🟣 Smart / Lang Hint',
        };
        items.push({ header: `${catLabels[issue.category] || '🔵 Proofing'} · ${issue.text.slice(0, 34)}` });
        if (issue.code === 'SM-ADDRESS') {
          items.push({
            label: `📍 Locate “${issue.text.slice(0, 32)}${issue.text.length > 32 ? '…' : ''}” in Map Viewer`,
            bold: true,
            act: () => hooks.onOpenMap?.(issue.text),
          });
        }
        (issue.suggestions || []).slice(0, 5).forEach((s) => {
          const disp = s.length > 44 ? s.slice(0, 42) + '…' : s;
          items.push({ label: `✓ Replace with “${disp}”`, bold: true, act: () => hooks.onProofReplace?.(issue, s) });
        });
        if (issue.category === 'spelling') {
          items.push({ label: `+ Add “${issue.text}” to Project Dictionary`, act: () => hooks.onAddProjectWord?.(issue.text) });
          items.push({ label: `+ Add “${issue.text}” to Global Dictionary`, act: () => hooks.onAddCustomWord?.(issue.text) });
        }
        items.push({ label: 'Ignore Once (Session)', act: () => hooks.onIgnoreWord?.(issue.text) });
        items.push({ sep: true });
      }
    }

    // Section B: XML/HTML Entity Inspector OR Dictionary Overlay + Map / Scripture Lookup
    if (entityToken) {
      items.push({
        label: `& Inspect Entity “${entityToken}” (XHTML/HTML Standard)`,
        bold: true,
        act: () => showDictionaryPopup({
          word: entityToken,
          lang: '',
          clientX: e.clientX,
          clientY: e.clientY,
          toast: hooks.toast,
        }),
      });
      items.push({ sep: true });
    } else if (targetTerm) {
      const inheritedLang = resolveLangAtOffset(text, selStart, hooks);
      const langSuffix = inheritedLang ? ` (${inheritedLang})` : '';
      items.push({
        label: `📖 Look up “${shortWord}” in Dictionary${langSuffix}`,
        act: () => showDictionaryPopup({
          word: targetTerm,
          lang: inheritedLang,
          clientX: e.clientX,
          clientY: e.clientY,
          toast: hooks.toast,
          onAddProjectWord: hooks.onAddProjectWord,
        }),
      });
      if (hasSel && selectedText.length >= 4 && selectedText.length <= 120) {
        items.push({
          label: `📍 Locate “${shortWord}” in Map Viewer`,
          act: () => hooks.onOpenMap?.(selectedText),
        });
      }
      items.push({
        label: `📜 Search “${shortWord}” in Scripture Viewer`,
        act: () => hooks.onOpenScripture?.(selectedText || targetTerm),
      });
      if (!issue && selWords.length <= 1) {
        items.push({ label: `+ Add “${shortWord}” to Project Dictionary`, act: () => hooks.onAddProjectWord?.(targetTerm) });
      }
      items.push({ sep: true });
    } else if (hasSel && selectedText.length <= 120) {
      items.push({
        label: `📍 Locate Selection in Map Viewer`,
        act: () => hooks.onOpenMap?.(selectedText),
      });
      items.push({
        label: '📜 Search Selection in Scripture Viewer',
        act: () => hooks.onOpenScripture?.(selectedText),
      });
      items.push({ sep: true });
    }

    // Section C: Language Identification & xml:lang / lang Replacement or Wrapping!
    if (enclosingLangTag && isXHTML) {
      items.push({ header: `🌐 Enclosing <${enclosingLangTag.tag} xml:lang="${enclosingLangTag.lang}">` });
      if (detectedLang && detectedLang.code && detectedLang.code.toLowerCase() !== enclosingLangTag.lang.toLowerCase()) {
        items.push({
          label: `✨ Replace lang “${enclosingLangTag.lang}” → “${detectedLang.code}” (${detectedLang.name})`,
          bold: true,
          act: () => {
            const newOpen = replaceLangAttrInOpenTag(enclosingLangTag.rawOpen, detectedLang.code);
            hooks.onReplaceRange?.(enclosingLangTag.openStart, enclosingLangTag.openEnd, newOpen);
            hooks.toast?.(`Updated <${enclosingLangTag.tag}> language: ${enclosingLangTag.lang} → ${detectedLang.code}`);
          },
        });
      }
      items.push({
        label: `🌐 Change <${enclosingLangTag.tag}> Language Code…`,
        act: () => {
          const picked = window.prompt(
            `Replace xml:lang="${enclosingLangTag.lang}" with BCP-47 code (e.g. en-GB, en-US, pt-PT, pt-BR, es-ES, es-419, eo, fr, it, de, grc, la):`,
            detectedLang?.code || enclosingLangTag.lang
          );
          if (!picked || !picked.trim()) return;
          const newOpen = replaceLangAttrInOpenTag(enclosingLangTag.rawOpen, picked.trim());
          hooks.onReplaceRange?.(enclosingLangTag.openStart, enclosingLangTag.openEnd, newOpen);
          hooks.toast?.(`Updated <${enclosingLangTag.tag}> language to ${picked.trim()}`);
        },
      });
      items.push({ sep: true });
    } else if (hasSel && isXHTML) {
      const detCode = detectedLang?.code || 'eo';
      const detName = detectedLang?.name || detCode;
      items.push({
        label: `🌐 Wrap in <span xml:lang="${detCode}">…</span> (${detName})`,
        bold: Boolean(detectedLang && detectedLang.confidence !== 'low'),
        act: () => hooks.onWrap?.(`<span xml:lang="${detCode}">`, '</span>', 'text'),
      });
      items.push({
        label: '🌐 Wrap in <span xml:lang="…"> (Choose Language)…',
        act: () => {
          const code = window.prompt(
            `BCP-47 language code for selection:\n${QUICK_LANG_CHOICES.map(([c, n]) => `${c} (${n})`).join(', ')}`,
            detCode
          );
          if (!code || !code.trim()) return;
          hooks.onWrap?.(`<span xml:lang="${code.trim()}">`, '</span>', 'text');
        },
      });
    }

    // Section D: IDE, Formatting, References & Templates
    items.push({ label: '💡 Intention Actions / Quick Fixes', kbd: 'Alt+Enter', act: () => hooks.onIntentionActions?.() });
    if (hasSel) {
      if (isXHTML) {
        items.push({ label: 'Wrap in <em>…</em> (Italic)', kbd: 'Ctrl+I', act: () => hooks.onWrap?.('<em>', '</em>', 'text') });
        items.push({ label: 'Wrap in <strong>…</strong> (Bold)', kbd: 'Ctrl+B', act: () => hooks.onWrap?.('<strong>', '</strong>', 'text') });
      } else {
        items.push({ label: 'Wrap in *…* (Italic)', kbd: 'Ctrl+I', act: () => hooks.onWrap?.('*', '*', 'text') });
        items.push({ label: 'Wrap in **…** (Bold)', kbd: 'Ctrl+B', act: () => hooks.onWrap?.('**', '**', 'text') });
      }
      items.push({ label: `🔍 Find “${selectedText.slice(0, 22)}${selectedText.length > 22 ? '…' : ''}” in File`, kbd: 'Ctrl+F', act: () => hooks.onFindText?.(selectedText) });
    }
    items.push({ label: '📑 Insert Next Auto-Numbered Citation & Reference', kbd: 'Ctrl+Alt+R', act: () => hooks.onInsertCitation?.() });
    items.push({ label: '🔢 Renumber All Citations & References (1…N)', act: () => hooks.onRenumberReferences?.() });
    if (isXHTML) {
      items.push({ label: '✒ Apply Drop Cap (.initial) + 4-Word Small Caps (.sc)', kbd: 'Ctrl+Alt+D', act: () => hooks.onApplyDropCapLeadIn?.() });
    }
    items.push({ label: '📄 Save Page as Shared Cross-Project Template…', act: () => hooks.onSaveAsTemplate?.() });
    items.push({ sep: true });

    // Section E: Clipboard
    items.push({
      label: 'Cut', kbd: 'Ctrl+X', disabled: !hasSel,
      act: () => {
        if (!hasSel) return;
        navigator.clipboard?.writeText(text.slice(selStart, selEnd)).catch(() => {});
        hooks.onReplaceRange?.(selStart, selEnd, '');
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
    const left = Math.min(window.innerWidth - rect.width - pad, Math.max(pad, e.clientX));
    const top = Math.min(window.innerHeight - rect.height - pad, Math.max(pad, e.clientY));
    menu.style.left = `${left}px`;
    menu.style.top = `${top}px`;
  });
}
