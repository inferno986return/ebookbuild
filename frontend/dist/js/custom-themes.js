// Custom Theme Engine & Manager Modal (stored locally in SQLite — never committed to repo)
// Accepts simple 11-colour palette JSON (background, comment, selection, foreground, cyan,
// green, orange, pink, purple, red, yellow) or raw CSS variable overrides, and automatically
// derives all Studio workbench, chrome, border, selection, and syntax-highlighting variables.

import { escapeHTML } from './editor.js';

const ALL_THEME_VARS = [
  '--accent', '--accent-hover', '--accent-soft',
  '--bg-workbench', '--bg-titlebar', '--bg-activity', '--bg-sidebar',
  '--bg-panel', '--bg-tab', '--bg-tab-active', '--bg-input',
  '--bg-hover', '--bg-selected', '--editor-selection', '--editor-active-line',
  '--border', '--border-strong', '--fg', '--fg-muted', '--fg-strong',
  '--status-bg', '--status-fg', '--error', '--warning', '--success',
  '--syn-tag', '--syn-attr', '--syn-string', '--syn-comment',
  '--syn-key', '--syn-number', '--syn-keyword', '--syn-entity', '--syn-prop',
];

function parseHex(hex) {
  const m = String(hex || '').trim().match(/^#?([0-9a-f]{6})$/i);
  if (!m) return null;
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function toHex(r, g, b) {
  const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
  return '#' + [clamp(r), clamp(g), clamp(b)].map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase();
}

function shiftHex(hex, delta) {
  const rgb = parseHex(hex);
  if (!rgb) return hex;
  return toHex(rgb[0] + delta, rgb[1] + delta, rgb[2] + delta);
}

function hexAlpha(hex, alpha) {
  const rgb = parseHex(hex);
  if (!rgb) return `rgba(128, 128, 128, ${alpha})`;
  return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha})`;
}

export function isHexLight(hex) {
  const rgb = parseHex(hex);
  if (!rgb) return false;
  const lum = (0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2]) / 255;
  return lum > 0.55;
}

export function deriveStudioVarsFromPalette(themeObj) {
  if (!themeObj || typeof themeObj !== 'object') return {};
  // Support raw CSS variable map directly if keys start with `--`
  const hasRawVars = Object.keys(themeObj).some((k) => k.startsWith('--'));
  const raw = {};
  if (hasRawVars) {
    for (const k of ALL_THEME_VARS) {
      if (typeof themeObj[k] === 'string' && themeObj[k].trim()) raw[k] = themeObj[k].trim();
    }
  }
  const bg = themeObj.background || themeObj.bg || raw['--bg-workbench'];
  const fg = themeObj.foreground || themeObj.fg || raw['--fg'];
  if (!bg || !fg) return raw;

  const light = themeObj.mode ? themeObj.mode === 'light' : isHexLight(bg);
  const comment = themeObj.comment || (light ? '#6C664B' : '#6272A4');
  const sel = themeObj.selection || (light ? '#D4D4E0' : shiftHex(bg, 26));
  const cyan = themeObj.cyan || (light ? '#036A96' : '#8BE9FD');
  const green = themeObj.green || (light ? '#14710A' : '#50FA7B');
  const orange = themeObj.orange || (light ? '#A34D14' : '#FFB86C');
  const pink = themeObj.pink || (light ? '#A3144D' : '#FF79C6');
  const purple = themeObj.purple || themeObj.accent || (light ? '#644AC9' : '#BD93F9');
  const red = themeObj.red || (light ? '#CB3A2A' : '#FF5555');
  const yellow = themeObj.yellow || (light ? '#846E15' : '#F1FA8C');

  const dChrome = light ? -12 : -8;
  const dAct = light ? -20 : -15;
  const dBorder = light ? -26 : 18;
  const dInput = light ? 8 : 14;

  const derived = {
    '--accent': purple,
    '--accent-hover': shiftHex(purple, light ? -14 : 14),
    '--accent-soft': hexAlpha(purple, light ? 0.14 : 0.18),
    '--bg-workbench': bg,
    '--bg-titlebar': shiftHex(bg, dChrome),
    '--bg-activity': shiftHex(bg, dAct),
    '--bg-sidebar': shiftHex(bg, dChrome),
    '--bg-panel': light ? shiftHex(bg, -6) : bg,
    '--bg-tab': shiftHex(bg, dChrome),
    '--bg-tab-active': bg,
    '--bg-input': light ? '#FFFFFF' : shiftHex(bg, dInput),
    '--bg-hover': light ? 'rgba(0, 0, 0, 0.06)' : 'rgba(255, 255, 255, 0.06)',
    '--bg-selected': hexAlpha(purple, light ? 0.18 : 0.22),
    '--editor-selection': hexAlpha(sel, 0.82),
    '--editor-active-line': hexAlpha(sel, light ? 0.35 : 0.38),
    '--border': shiftHex(bg, dBorder),
    '--border-strong': shiftHex(bg, light ? -42 : 32),
    '--fg': fg,
    '--fg-muted': comment,
    '--fg-strong': light ? shiftHex(fg, -14) : '#FFFFFF',
    '--status-bg': light ? purple : shiftHex(bg, dAct),
    '--status-fg': light ? '#FFFFFF' : fg,
    '--error': red,
    '--warning': yellow,
    '--success': green,
    '--syn-tag': pink,
    '--syn-attr': green,
    '--syn-string': yellow,
    '--syn-comment': comment,
    '--syn-key': cyan,
    '--syn-number': purple,
    '--syn-keyword': pink,
    '--syn-entity': orange,
    '--syn-prop': cyan,
  };
  return { ...derived, ...raw };
}

export function clearCustomThemeVars() {
  const root = document.documentElement;
  ALL_THEME_VARS.forEach((k) => root.style.removeProperty(k));
}

export function applyCustomThemeObject(themeObj) {
  clearCustomThemeVars();
  if (!themeObj) return false;
  const vars = deriveStudioVarsFromPalette(themeObj);
  const root = document.documentElement;
  for (const [k, v] of Object.entries(vars)) {
    root.style.setProperty(k, v);
  }
  const light = themeObj.mode ? themeObj.mode === 'light' : isHexLight(vars['--bg-workbench']);
  return !light; // returns isDark boolean
}

export function loadCustomThemesFromSettings(settings) {
  try {
    const raw = settings?.customThemesJson;
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr.filter((t) => t && t.id && t.name) : [];
  } catch (_) {
    return [];
  }
}

export function openCustomThemesModal({
  openModal,
  closeModal,
  settings,
  activeThemeId,
  onSaveList,
  onActivateTheme,
  openExternal,
  toast,
}) {
  let themes = loadCustomThemesFromSettings(settings);
  const draft = {
    name: '',
    mode: 'dark',
    background: '#1E1E2E',
    comment: '#6C7086',
    selection: '#45475A',
    foreground: '#CDD6F4',
    cyan: '#89DCEB',
    green: '#A6E3A1',
    orange: '#FAB387',
    pink: '#F5C2E7',
    purple: '#CBA6F7',
    red: '#F38BA8',
    yellow: '#F9E2AF',
  };

  const sampleJson = JSON.stringify([
    {
      id: 'motley-midnight-example',
      name: 'Motley Midnight (Example)',
      mode: 'dark',
      background: '#1A1B24',
      comment: '#707894',
      selection: '#3A3F58',
      foreground: '#ECEFF4',
      cyan: '#7DCFFF',
      green: '#8CD99B',
      orange: '#F5A97F',
      pink: '#F28BA8',
      purple: '#D31F26',
      red: '#F46868',
      yellow: '#F2D57E',
    },
  ], null, 2);

  const render = () => {
    openModal(`
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px">
        <h2 style="margin:0">🎨 Custom Themes Studio (Local SQLite)</h2>
        <span class="lib-val-pill clean">Private · Never Committed to Repo</span>
      </div>
      <p class="mini-card-sub" style="line-height:1.5;margin-bottom:10px">
        Create your own colour schemes or import commercial palettes you own (such as <strong>Dracula Pro</strong> / <strong>Alucard Pro</strong> variants from <code>draculatheme.com/pro</code>) as local JSON in <code>studio.db</code>. Studio automatically derives all 34 editor, syntax, border, and chrome colours from an 11-colour palette!
      </p>

      ${themes.length ? `
        <div class="mini-card" style="margin-bottom:10px">
          <div class="mini-card-head"><span>Your Saved Custom Themes (${themes.length})</span></div>
          <div style="display:flex;flex-direction:column;gap:5px;margin-top:6px">
            ${themes.map((t) => {
              const isAct = activeThemeId === `custom:${t.id}`;
              return `
                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:5px 8px;border:1px solid var(--border);border-radius:5px;background:var(--bg-workbench)">
                  <div style="display:flex;align-items:center;gap:7px">
                    <span style="display:inline-block;width:14px;height:14px;border-radius:3px;border:1px solid var(--border-strong);background:${escapeHTML(t.background || '#222')}"></span>
                    <span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:${escapeHTML(t.purple || t.accent || '#BD93F9')}"></span>
                    <strong style="font-size:12px">${escapeHTML(t.name)}</strong>
                    <span class="lib-val-pill muted">${t.mode === 'light' ? 'Light' : 'Dark'}</span>
                    ${isAct ? '<span class="lib-val-pill clean">Active ✓</span>' : ''}
                  </div>
                  <div style="display:flex;gap:4px">
                    <button type="button" class="small-btn btn-primary" data-ct-apply="${escapeHTML(t.id)}">Apply</button>
                    <button type="button" class="small-btn" data-ct-export="${escapeHTML(t.id)}">Copy JSON</button>
                    <button type="button" class="small-btn" data-ct-del="${escapeHTML(t.id)}">✕</button>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      ` : ''}

      <div class="mini-card" style="margin-bottom:10px">
        <div class="mini-card-head">
          <span>Add / Import Custom Theme</span>
          <button type="button" class="small-btn" id="ct-open-dracula-pro">🌐 Dracula Pro Website ↗</button>
        </div>
        <div style="display:grid;grid-template-columns:1fr 120px;gap:8px;margin-top:8px">
          <div class="field"><label>Theme Name</label><input type="text" id="ct-name" value="${escapeHTML(draft.name)}" placeholder="e.g. My Midnight Ink or Dracula Pro — Blade"/></div>
          <div class="field"><label>Base Mode</label>
            <select id="ct-mode">
              <option value="dark" ${draft.mode === 'dark' ? 'selected' : ''}>Dark</option>
              <option value="light" ${draft.mode === 'light' ? 'selected' : ''}>Light</option>
            </select>
          </div>
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(108px,1fr));gap:6px;margin-top:8px">
          ${[
            ['background', 'Background'], ['foreground', 'Foreground'], ['comment', 'Comment'],
            ['selection', 'Selection'], ['purple', 'Purple/Accent'], ['pink', 'Pink'],
            ['cyan', 'Cyan'], ['green', 'Green'], ['yellow', 'Yellow'],
            ['orange', 'Orange'], ['red', 'Red'],
          ].map(([k, lbl]) => `
            <label style="font-size:10.5px;color:var(--fg-muted);display:flex;flex-direction:column;gap:2px">
              ${lbl}
              <input type="color" data-ct-color="${k}" value="${escapeHTML(draft[k])}" style="width:100%;height:26px;border:1px solid var(--border-strong);border-radius:4px;background:none;cursor:pointer"/>
            </label>
          `).join('')}
        </div>
        <div class="field" style="margin-top:10px">
          <label>Or Edit / Paste 11-Colour JSON (pre-loaded with <code>themes/custom-theme.example.json</code> format — supports single theme or array of variants):</label>
          <textarea id="ct-json" rows="6" style="width:100%;font-family:var(--editor-font-family);font-size:11px;background:var(--bg-input);color:var(--fg-strong);border:1px solid var(--border-strong);border-radius:4px;padding:6px">${escapeHTML(sampleJson)}</textarea>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px;align-items:center">
          <button type="button" class="small-btn btn-primary" id="ct-save-pickers">💾 Save From Colour Pickers &amp; Apply</button>
          <button type="button" class="small-btn" id="ct-import-json">📥 Import JSON &amp; Apply</button>
          <button type="button" class="small-btn" id="ct-load-file">📂 Load .json File…</button>
          <input type="file" id="ct-file-input" accept=".json,application/json" style="display:none"/>
        </div>
      </div>

      <div class="modal-footer">
        <button type="button" class="btn btn-primary" id="modal-cancel">Close</button>
      </div>
    `);

    const host = document.getElementById('modal-card');
    if (!host) return;
    host.style.maxWidth = '720px';
    host.style.width = '92vw';

    host.querySelector('#modal-cancel')?.addEventListener('click', () => {
      host.style.maxWidth = '';
      host.style.width = '';
      closeModal();
    });
    host.querySelector('#ct-open-dracula-pro')?.addEventListener('click', () => openExternal?.('https://draculatheme.com/pro'));

    host.querySelectorAll('[data-ct-color]').forEach((inp) => {
      inp.addEventListener('input', () => { draft[inp.dataset.ctColor] = inp.value.toUpperCase(); });
    });

    host.querySelector('#ct-save-pickers')?.addEventListener('click', async () => {
      const name = (host.querySelector('#ct-name')?.value || '').trim();
      const mode = host.querySelector('#ct-mode')?.value || 'dark';
      if (!name) { toast?.('Enter a theme name first'); return; }
      const id = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || `custom-${Date.now()}`;
      const entry = { ...draft, id, name, mode };
      themes = [...themes.filter((t) => t.id !== id), entry];
      await onSaveList(themes);
      await onActivateTheme(`custom:${id}`);
      activeThemeId = `custom:${id}`;
      toast?.(`Saved & activated custom theme "${name}"`);
      render();
    });

    const importRawJson = async (raw) => {
      if (!raw) { toast?.('Paste or load theme JSON first'); return; }
      let parsed;
      try { parsed = JSON.parse(raw); } catch (e) { toast?.(`Invalid JSON: ${e.message}`); return; }
      const items = Array.isArray(parsed) ? parsed : [parsed];
      let lastId = '';
      for (const item of items) {
        if (!item || typeof item !== 'object') continue;
        const name = String(item.name || 'Imported Theme').trim();
        const id = String(item.id || name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || `custom-${Date.now()}`);
        const mode = item.mode || (item.background && isHexLight(item.background) ? 'light' : 'dark');
        themes = [...themes.filter((t) => t.id !== id), { ...item, id, name, mode }];
        lastId = id;
      }
      if (!lastId) { toast?.('No valid theme objects found in JSON'); return; }
      await onSaveList(themes);
      await onActivateTheme(`custom:${lastId}`);
      activeThemeId = `custom:${lastId}`;
      toast?.(`Imported ${items.length} custom theme${items.length > 1 ? 's' : ''} locally!`);
      render();
    };

    host.querySelector('#ct-import-json')?.addEventListener('click', () => {
      importRawJson((host.querySelector('#ct-json')?.value || '').trim());
    });

    const fileInp = host.querySelector('#ct-file-input');
    host.querySelector('#ct-load-file')?.addEventListener('click', () => fileInp?.click());
    fileInp?.addEventListener('change', async () => {
      const f = fileInp.files?.[0];
      if (!f) return;
      try {
        const text = await f.text();
        const ta = host.querySelector('#ct-json');
        if (ta) ta.value = text;
        await importRawJson(text.trim());
      } catch (e) {
        toast?.(`Failed to read JSON file: ${e.message}`);
      }
    });

    host.querySelectorAll('[data-ct-apply]').forEach((b) => {
      b.addEventListener('click', async () => {
        const tid = `custom:${b.dataset.ctApply}`;
        await onActivateTheme(tid);
        activeThemeId = tid;
        toast?.('Activated custom theme');
        render();
      });
    });

    host.querySelectorAll('[data-ct-export]').forEach((b) => {
      b.addEventListener('click', () => {
        const t = themes.find((x) => x.id === b.dataset.ctExport);
        if (t) {
          navigator.clipboard?.writeText(JSON.stringify(t, null, 2)).catch(() => {});
          toast?.(`Copied "${t.name}" JSON to clipboard`);
        }
      });
    });

    host.querySelectorAll('[data-ct-del]').forEach((b) => {
      b.addEventListener('click', async () => {
        themes = themes.filter((x) => x.id !== b.dataset.ctDel);
        await onSaveList(themes);
        if (activeThemeId === `custom:${b.dataset.ctDel}`) {
          await onActivateTheme('motley-dark');
          activeThemeId = 'motley-dark';
        }
        toast?.('Deleted custom theme');
        render();
      });
    });
  };

  render();
}
