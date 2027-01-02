// Code Editor Right-Click Context Menu & Optional Word-Selection Dictionary Overlay
// Integrates Webster/OEWN, Brands, Non-Profits/Charities, Government Depts, Esperanto, Koine, Coptic,
// 5-Colour Proofing quick-fixes, Live Language Identification & xml:lang/lang Replacement,
// Reference Auto-Numbering, and Shared Template saving.

import { api } from './api.js';
import { escapeHTML } from './editor.js';
import { sortIssuesByPriority, isProofingPopupOpen, isProofingPopupPinned } from './proofing-ui.js';
import { showDictionaryPopup, closeReaderPopovers, inspectXMLEntity, inspectRegexToken, inspectNetworkingToken } from './reader-overlays.js';
import { lookupEPUBCodeReference } from './help-tags.js';
import { openLanguagePickerDropdown, isLanguagePickerOpen } from './lang-picker.js';

// Outer quote marks, brackets, dashes & surrounding symbols to keep OUTSIDE <span xml:lang="...">
// and strip when triggering dictionary lookups (while still sending the raw selection with guillemets
// « » or German low-high quotes „ “ to language detection so those grammar marks help identify language!).
const OUTER_QUOTE_OR_SYM_LEAD = /^[\s"'“”‘’«»„‚‹›`()[\]{},;:!?\-—–…*•·]+/;
const OUTER_QUOTE_OR_SYM_TRAIL = /[\s"'“”‘’«»„‚‹›`()[\]{},;:!?\-—–…*•·]+$/;

export function stripOuterQuotesAndSymbols(raw) {
  if (!raw) return '';
  let s = raw.replace(OUTER_QUOTE_OR_SYM_LEAD, '').replace(OUTER_QUOTE_OR_SYM_TRAIL, '');
  // Keep trailing dot only for dotted abbreviations like "i.e.", "e.g.", "M.D.", "Ph.D.", "F.B.E.A."
  if (s.endsWith('.') && !/\.[A-Za-z]\.$/.test(s)) {
    s = s.replace(/\.+$/, '');
  }
  return s.trim();
}

// Compute inner [start, end] offsets excluding outer quote marks, brackets, and trailing punctuation
// so applying <span xml:lang="…"> wraps ONLY the word/phrase and leaves quotes & symbols outside.
export function trimSelectionRangeForLangTag(text, selStart, selEnd) {
  if (!text || selEnd <= selStart) return { start: selStart, end: selEnd, inner: '' };
  const raw = text.slice(selStart, selEnd);
  const leadMatch = raw.match(OUTER_QUOTE_OR_SYM_LEAD);
  const leadLen = leadMatch ? leadMatch[0].length : 0;
  let innerStart = selStart + leadLen;
  let innerEnd = selEnd;
  let sub = text.slice(innerStart, innerEnd);
  const trailMatch = sub.match(OUTER_QUOTE_OR_SYM_TRAIL);
  if (trailMatch) {
    innerEnd -= trailMatch[0].length;
    sub = text.slice(innerStart, innerEnd);
  }
  if (sub.endsWith('.') && !/\.[A-Za-z]\.$/.test(sub)) {
    const dotMatch = sub.match(/\.+$/);
    if (dotMatch) innerEnd -= dotMatch[0].length;
  }
  if (innerEnd <= innerStart) {
    return { start: selStart, end: selEnd, inner: raw };
  }
  return { start: innerStart, end: innerEnd, inner: text.slice(innerStart, innerEnd) };
}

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

function findProofIssuesAtOffset(tab, offset) {
  const issues = tab?._proofReport?.issues;
  if (!issues || !issues.length) return [];
  return sortIssuesByPriority(issues.filter((it) => offset >= it.start && offset <= it.end));
}

const QUICK_LANG_CHOICES = [
  ['en-GB', 'English UK (en-GB / eng)'],
  ['en-US', 'English US (en-US / eng)'],
  ['pt-PT', 'Portuguese EU (pt-PT / por)'],
  ['pt-BR', 'Portuguese BR (pt-BR / por)'],
  ['es-ES', 'Spanish Castilian (es-ES / spa)'],
  ['es-419', 'Spanish LatAm (es-419 / spa)'],
  ['eo', 'Esperanto (eo / epo)'],
  ['fr', 'French (fr / fra)'],
  ['it', 'Italian (it / ita)'],
  ['de', 'German (de / deu)'],
  ['el', 'Monotonic Greek (el / ell)'],
  ['grc', 'Koine / Polytonic Greek (grc)'],
  ['la', 'Latin (la / lat)'],
  ['pl', 'Polish (pl / pol)'],
  ['cs', 'Czech (cs / ces)'],
  ['sk', 'Slovak (sk / slk)'],
  ['isv', 'Interslavic (isv)'],
  ['mt', 'Maltese (mt / mlt)'],
  ['nb', 'Norwegian Bokmål (nb / nob)'],
  ['nn', 'Norwegian Nynorsk (nn / nno)'],
  ['cy', 'Welsh (cy / cym)'],
  ['ga', 'Irish (ga / gle)'],
  ['gd', 'Scottish Gaelic (gd / gla)'],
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
    if (lastLt <= lastGt) return false;
    // Allow Dictionary Overlay inside prose HTML attributes — especially img alt="...", title="...", aria-label="..."!
    const tagPrefix = before.slice(lastLt);
    const attrM = tagPrefix.match(/\b(alt|title|aria-label|aria-description|placeholder|summary|label|data-caption|data-note)\s*=\s*(["'])[^"']*$/i);
    if (attrM) return false;
    return true;
  };
  const triggerEditorDictOverlay = (e) => {
    if (!hooks.isEditorDictOverlayEnabled?.()) return;
    if (activeCtxMenu || isLanguagePickerOpen() || isProofingPopupPinned()) return;
    clearTimeout(selTimer);
    selTimer = setTimeout(() => {
      if (activeCtxMenu || isLanguagePickerOpen() || isProofingPopupPinned()) return;
      const s = editor.selectionStart;
      const en = editor.selectionEnd;
      if (en <= s || en - s > 64) {
        lastSelKey = '';
        return;
      }
      // If user clicked/double-clicked a red spelling typo while a proofing card is open, don't let placename/dict cards jump over it!
      const tabPre = hooks.getActiveTab?.();
      if (isProofingPopupOpen() && findProofIssuesAtOffset(tabPre, s).some((it) => it.category === 'spelling')) {
        return;
      }
      const key = `${s}:${en}`;
      if (key === lastSelKey) return;
      const text = editor.value || '';
      const rawSel = text.slice(s, en).trim();
      const tabNow = hooks.getActiveTab?.();
      const isXHTMLNow = /\.(?:xhtml|html|htm|xml)$/i.test(tabNow?.ext || tabNow?.name || '');
      // If user selected or double-clicked an XML/HTML entity (&amp;, &#160;, &mdash;), show Entity Inspector!
      const entDirect = inspectXMLEntity(rawSel) ? rawSel : extractEntityAtOffset(text, s);
      if (entDirect && (rawSel === entDirect || rawSel === entDirect.replace(/^&|;$/g, ''))) {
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
      // If user selected a Regex / Find & Replace escape token (\t, \T, \n, \s, $1, .*?, (?i), etc.), show Regex Token Card!
      if (inspectRegexToken(rawSel)) {
        lastSelKey = key;
        showDictionaryPopup({
          word: rawSel,
          lang: '',
          clientX: e.clientX || (window.innerWidth / 2),
          clientY: e.clientY || (window.innerHeight / 2),
          toast: hooks.toast,
        });
        return;
      }
      // If user highlighted a Networking IPv4/CIDR, IPv6, or OSI Layer (L1–L8), show live Networking Inspector!
      if (inspectNetworkingToken(rawSel)) {
        lastSelKey = key;
        showDictionaryPopup({
          word: rawSel,
          lang: '',
          clientX: e.clientX || (window.innerWidth / 2),
          clientY: e.clientY || (window.innerHeight / 2),
          toast: hooks.toast,
        });
        return;
      }
      // If user highlighted an XHTML/HTML tag, HTML/EPUB attribute, CSS property/@at-rule, or EPUB JS API, show its EPUB 2.0.1 vs 3+ Reference Card!
      const fileExt = String(tabNow?.ext || tabNow?.name || '').toLowerCase();
      const isCSSNow = /\.css$/i.test(fileExt);
      const isJSNow = /\.(?:js|mjs)$/i.test(fileExt);
      let detectedCodeCtx = null;
      if (isCSSNow) {
        detectedCodeCtx = 'css';
      } else if (isJSNow) {
        detectedCodeCtx = 'js';
      } else if (isXHTMLNow) {
        const beforePos = text.slice(Math.max(0, s - 400), s);
        const lastLt = beforePos.lastIndexOf('<');
        const lastGt = beforePos.lastIndexOf('>');
        if (lastLt > lastGt) {
          const tagPrefix = beforePos.slice(lastLt);
          // Inside style="..." inline CSS attribute -> CSS reference!
          if (/\bstyle\s*=\s*(["'])[^"']*$/i.test(tagPrefix)) {
            detectedCodeCtx = 'css';
          } else if (/\b(alt|title|aria-label|aria-description|placeholder|summary|label|data-caption|data-note)\s*=\s*(["'])[^"']*$/i.test(tagPrefix)) {
            // Prose attribute value -> let normal Dictionary handle it!
            detectedCodeCtx = null;
          } else if (/^<\/?\s*$/.test(tagPrefix) || /^<\/?\s*[a-zA-Z0-9]*$/.test(tagPrefix)) {
            detectedCodeCtx = 'tag';
          } else if (!/=\s*["'][^"']*$/.test(tagPrefix)) {
            detectedCodeCtx = 'attr';
          }
        } else if (/^<\/?\s*[a-z][a-z0-9]*\s*\/?>$/i.test(rawSel)) {
          detectedCodeCtx = 'tag';
        } else {
          const styleOpen = text.lastIndexOf('<style', s);
          const styleClose = text.lastIndexOf('</style', s);
          const scriptOpen = text.lastIndexOf('<script', s);
          const scriptClose = text.lastIndexOf('</script', s);
          if (styleOpen > styleClose) detectedCodeCtx = 'css';
          else if (scriptOpen > scriptClose) detectedCodeCtx = 'js';
        }
      }
      if (detectedCodeCtx && lookupEPUBCodeReference(rawSel, detectedCodeCtx)) {
        lastSelKey = key;
        showDictionaryPopup({
          word: rawSel,
          lang: '',
          codeContext: detectedCodeCtx,
          clientX: e.clientX || (window.innerWidth / 2),
          clientY: e.clientY || (window.innerHeight / 2),
          toast: hooks.toast,
        });
        return;
      }
      // Also allow explicit namespaced attrs / bracketed tags / EPUB JS APIs in Markdown or notes!
      if (lookupEPUBCodeReference(rawSel, 'auto')) {
        lastSelKey = key;
        showDictionaryPopup({
          word: rawSel,
          lang: '',
          codeContext: 'auto',
          clientX: e.clientX || (window.innerWidth / 2),
          clientY: e.clientY || (window.innerHeight / 2),
          toast: hooks.toast,
        });
        return;
      }
      // If user highlighted an image filename with extension (e.g. cover.jpg, images/fig1.png, map.svg), show a compact popup image preview!
      const cleanImgRef = rawSel.replace(/^["'`(<[]+|[>"'`)\],;]+$/g, '').trim();
      if (cleanImgRef && /\.(png|apng|jpe?g|gif|webp|avif|bmp|ico|svg)$/i.test(cleanImgRef) && !/\s/.test(cleanImgRef)) {
        lastSelKey = key;
        hooks.onPreviewHighlightedImage?.(
          cleanImgRef,
          e.clientX || (window.innerWidth / 2),
          e.clientY || (window.innerHeight / 2),
        );
        return;
      }
      // Strip surrounding quote marks & outer punctuation when highlighting a word/phrase for lookup!
      const sel = stripOuterQuotesAndSymbols(rawSel);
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
        onTagLang: isXHTMLNow ? (px, py) => {
          closeReaderPopovers();
          openLanguagePickerDropdown({
            title: `Wrap “${sel.slice(0, 26)}” in <span xml:lang="…">`,
            initialCode: inheritedLang || 'it',
            clientX: px,
            clientY: py,
            onSelect: (code) => {
              const curText = editor.value || '';
              const trimmed = trimSelectionRangeForLangTag(curText, s, en);
              if (trimmed.end > trimmed.start && trimmed.inner) {
                hooks.onReplaceRange?.(trimmed.start, trimmed.end, `<span xml:lang="${code}">${trimmed.inner}</span>`);
                hooks.toast?.(`Wrapped “${trimmed.inner.slice(0, 28)}” in <span xml:lang="${code}">`);
              }
            },
          });
        } : null,
      });
    }, 220);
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
    clearTimeout(selTimer);
    closeEditorContextMenu();
    closeReaderPopovers();

    const text = editor.value || '';
    const selStart = editor.selectionStart || 0;
    const selEnd = editor.selectionEnd || 0;
    const hasSel = selEnd > selStart;
    const rawSelectedText = hasSel ? text.slice(selStart, selEnd).trim() : '';
    const selectedText = hasSel ? stripOuterQuotesAndSymbols(rawSelectedText) : '';
    const selWords = selectedText ? selectedText.split(/\s+/) : [];
    const isXHTML = /\.(?:xhtml|html|htm|xml)$/i.test(tab.ext || tab.name || '');

    // Determine target entity, word, OR multi-word entity phrase (e.g. "American Theater Wing", "HM Treasury")
    const caretEntity = extractEntityAtOffset(text, selStart);
    const selectedEntity = inspectXMLEntity(rawSelectedText) ? rawSelectedText : '';
    const entityToken = selectedEntity || (!hasSel ? caretEntity : '');
    const caretWordInfo = extractWordAtOffset(text, selStart);
    const targetTerm = entityToken || ((hasSel && selectedText.length <= 64 && selWords.length <= 6 && !/[<>{}]/.test(selectedText))
      ? selectedText
      : caretWordInfo.word);

    const { inlineLang, enclosingLangTag } = detectEnclosingLangTag(text, selStart);
    const issuesAtCaret = findProofIssuesAtOffset(tab, selStart);
    const issue = issuesAtCaret[0] || null;
    const shortWord = targetTerm.length > 30 ? targetTerm.slice(0, 29) + '…' : targetTerm;

    // Auto-identify language of the RAW selected text (preserving guillemets « » / German „ “ as grammar clues!)
    // OR the enclosing xml:lang element's text!
    let detectedLang = null;
    const probeForLang = rawSelectedText || enclosingLangTag?.innerText || '';
    if (probeForLang && probeForLang.trim().length >= 2) {
      try {
        detectedLang = await api.detectSnippetLanguage(probeForLang);
      } catch (_) {}
    }

    const menu = document.createElement('div');
    menu.className = 'editor-ctx-menu';
    const items = [];

    // Section A: ALL Overlapping Proofing Issues at Caret (Red Spelling > Green Grammar > Blue Style > Purple Smart)
    // Users can pick and choose which issue to fix next instead of Smart Hints swallowing Typos!
    if (issuesAtCaret.length) {
      for (const curIssue of issuesAtCaret) {
        const isDateIssue = String(curIssue.code || '').startsWith('DT-');
        if (curIssue.category === 'scripture' && !isDateIssue) {
          const verseQuote = (curIssue.suggestions && curIssue.suggestions[0]) || '';
          items.push({ header: `🟡 Scripture · ${curIssue.text}` });
          if (verseQuote) {
            items.push({ label: '↙ Insert Inline WEB Quote', act: () => hooks.onProofReplace?.(curIssue, verseQuote) });
          }
          items.push({ label: `📜 Open “${curIssue.text}” in Scripture Panel`, act: () => hooks.onOpenScripture?.(curIssue.text) });
        } else {
          const catLabels = {
            spelling: '🔴 Spelling',
            grammar: '🟢 Grammar',
            style: '🔵 Style',
            smart: curIssue.code === 'SM-ADDRESS' ? '🟣 Address (Smart Tag)' : '🟣 Smart / Lang Hint',
            scripture: '🟡 Date Range / Context',
          };
          items.push({ header: `${catLabels[curIssue.category] || '🔵 Proofing'} · ${curIssue.text.slice(0, 34)}` });
          if (curIssue.code === 'SM-ADDRESS') {
            items.push({
              label: `📍 Locate “${curIssue.text.slice(0, 32)}${curIssue.text.length > 32 ? '…' : ''}” in Map Viewer`,
              bold: true,
              act: () => hooks.onOpenMap?.(curIssue.text),
            });
          }
          (curIssue.suggestions || []).slice(0, 4).forEach((s) => {
            const disp = s.length > 44 ? s.slice(0, 42) + '…' : s;
            items.push({ label: `✓ Replace with “${disp}”`, bold: true, act: () => hooks.onProofReplace?.(curIssue, s) });
          });
          if (curIssue.category === 'spelling' && isXHTML && curIssue.suggestedLangs?.length) {
            curIssue.suggestedLangs.slice(0, 2).forEach((ls) => {
              items.push({
                label: `🌐 Tag as ${ls.name} (<span xml:lang="${ls.code}">…</span>)`,
                bold: true,
                act: () => hooks.onProofWrapLang?.(curIssue, ls.code),
              });
            });
          }
          if (curIssue.category === 'spelling') {
            items.push({ label: `+ Add “${curIssue.text}” to Project Dictionary`, act: () => hooks.onAddProjectWord?.(curIssue.text) });
            items.push({ label: `+ Add “${curIssue.text}” to Global Dictionary`, act: () => hooks.onAddCustomWord?.(curIssue.text) });
          }
          items.push({ label: 'Ignore Once (Session)', act: () => hooks.onIgnoreWord?.(curIssue.text) });
        }
      }
      items.push({ sep: true });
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
          openLanguagePickerDropdown({
            title: `Replace xml:lang="${enclosingLangTag.lang}" on <${enclosingLangTag.tag}>`,
            initialCode: detectedLang?.code || enclosingLangTag.lang,
            clientX: e.clientX,
            clientY: e.clientY,
            onSelect: (picked, meta) => {
              const newOpen = replaceLangAttrInOpenTag(enclosingLangTag.rawOpen, picked);
              hooks.onReplaceRange?.(enclosingLangTag.openStart, enclosingLangTag.openEnd, newOpen);
              hooks.toast?.(`Updated <${enclosingLangTag.tag}> language → ${meta?.english || picked} (${picked})`);
            },
          });
        },
      });
      items.push({ sep: true });
    } else if (hasSel && isXHTML) {
      const detCode = detectedLang?.code || 'eo';
      const detName = detectedLang?.name || detCode;
      const wrapInnerWithLang = (code) => {
        const trimmed = trimSelectionRangeForLangTag(text, selStart, selEnd);
        if (trimmed.end > trimmed.start && trimmed.inner) {
          hooks.onReplaceRange?.(trimmed.start, trimmed.end, `<span xml:lang="${code}">${trimmed.inner}</span>`);
          hooks.toast?.(`Wrapped “${trimmed.inner.slice(0, 28)}” in <span xml:lang="${code}">`);
        } else {
          hooks.onWrap?.(`<span xml:lang="${code}">`, '</span>', 'text');
        }
      };
      items.push({
        label: `🌐 Wrap in <span xml:lang="${detCode}">…</span> (${detName})`,
        bold: Boolean(detectedLang && detectedLang.confidence !== 'low'),
        act: () => wrapInnerWithLang(detCode),
      });
      items.push({
        label: '🌐 Wrap in <span xml:lang="…"> (Choose Language)…',
        act: () => {
          openLanguagePickerDropdown({
            title: 'Wrap Selection in <span xml:lang="…">',
            initialCode: detCode,
            clientX: e.clientX,
            clientY: e.clientY,
            onSelect: (code) => wrapInnerWithLang(code),
          });
        },
      });
    }

    // Section D: IDE, Formatting, References & Templates
    items.push({ label: '💬 Add Code Review Comment Bubble…', kbd: 'Ctrl+Alt+M', bold: true, act: () => hooks.onAddReviewComment?.() });
    items.push({ label: '💡 Intention Actions / Quick Fixes', kbd: 'Alt+Enter', act: () => hooks.onIntentionActions?.() });
    if (hasSel) {
      if (isXHTML) {
        items.push({
          label: '¶ Wrap Selected Paragraphs in \\t\\t<p>…</p>',
          bold: true,
          act: () => {
            const rawBlock = text.slice(selStart, selEnd);
            const lines = rawBlock.split('\n');
            let wrappedCount = 0;
            const out = lines.map((ln) => {
              const trimmed = ln.trim();
              if (!trimmed) return '';
              // Skip if already wrapped in <p ...>...</p>
              if (/^<p\b[^>]*>[\s\S]*<\/p>$/i.test(trimmed)) {
                wrappedCount++;
                return `\t\t${trimmed}`;
              }
              wrappedCount++;
              return `\t\t<p>${trimmed}</p>`;
            }).join('\n');
            hooks.onReplaceRange?.(selStart, selEnd, out);
            hooks.toast?.(`Wrapped ${wrappedCount} paragraph${wrappedCount === 1 ? '' : 's'} in \\t\\t<p>…</p> (Ctrl+Z to undo)`);
          },
        });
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
    items.push({ label: '⊞ Insert / Populate Table (Google Docs Grid)…', kbd: 'Ctrl+Alt+T', act: () => hooks.onOpenTablePicker?.(e.clientX, e.clientY) });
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
        hooks.toast?.('✂ Cut selection');
      },
    });
    items.push({
      label: 'Copy', kbd: 'Ctrl+C', disabled: !hasSel,
      act: () => {
        if (!hasSel) return;
        navigator.clipboard?.writeText(text.slice(selStart, selEnd)).catch(() => {});
        hooks.toast?.('📋 Copied selection');
      },
    });
    items.push({
      label: 'Paste', kbd: 'Ctrl+V',
      act: async () => {
        try {
          const clip = await navigator.clipboard.readText();
          if (clip) {
            hooks.onInsertText?.(clip);
            hooks.toast?.('📋 Pasted from clipboard');
          }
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
        ev.stopPropagation();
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
