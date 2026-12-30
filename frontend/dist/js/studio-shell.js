// Interactive Ebookbuild Studio Shell (Bottom Panel tab `❯_ Shell`)
// Supports built-in cd, pwd, ls, dir, mkdir/md, touch, cat/type, cp, mv, rm, echo, clear/cls,
// which, help, plus first-class native `git` and `fossil` SCM commands.

import { escapeHTML } from './editor.js';

export function createStudioShell(container, { runCommand, getDefaultCwd }) {
  const st = {
    cwd: '',
    vcs: '',
    history: [],
    histIdx: -1,
    lines: [
      { kind: 'info', text: 'Ebookbuild Studio Shell — supports cd, ls, dir, mkdir/md, cat, git, and fossil.' },
      { kind: 'info', text: 'Type "help" for commands, or click a quick Git / Fossil chip above.' },
    ],
  };

  function ensureCwd() {
    if (!st.cwd) {
      st.cwd = (typeof getDefaultCwd === 'function' ? getDefaultCwd() : '') || '';
    }
  }

  function render() {
    ensureCwd();
    container.innerHTML = `
      <div class="studio-shell-wrap">
        <div class="studio-shell-bar">
          <span class="studio-shell-cwd" title="${escapeHTML(st.cwd || '(default)')}">📁 ${escapeHTML(st.cwd || '(workspace)')}</span>
          ${st.vcs ? `<span class="lib-val-pill clean">${escapeHTML(st.vcs)}</span>` : ''}
          <div class="studio-shell-chips">
            <button type="button" class="small-btn" data-sh-cmd="ls">ls</button>
            <button type="button" class="small-btn" data-sh-cmd="git status">git status</button>
            <button type="button" class="small-btn" data-sh-cmd="git log -n 5 --oneline">git log</button>
            <button type="button" class="small-btn" data-sh-cmd="fossil status">fossil status</button>
            <button type="button" class="small-btn" data-sh-cmd="fossil timeline -n 8">fossil timeline</button>
            <button type="button" class="small-btn" data-sh-cmd="fossil ui">fossil ui</button>
            <button type="button" class="small-btn" data-sh-cmd="help">help</button>
            <button type="button" class="small-btn" data-sh-cmd="clear">clear</button>
          </div>
        </div>
        <div class="studio-shell-log" id="studio-shell-log">
          ${st.lines.map((ln) => `<div class="sh-line sh-${ln.kind}">${escapeHTML(ln.text)}</div>`).join('')}
        </div>
        <form class="studio-shell-input-row" id="studio-shell-form" autocomplete="off">
          <span class="studio-shell-prompt">❯</span>
          <input type="text" id="studio-shell-input" class="studio-shell-input" placeholder="Enter command: cd, ls, dir, mkdir, md, git status, fossil status, fossil init book.fossil…" spellcheck="false" />
          <button type="submit" class="small-btn btn-primary">Run</button>
        </form>
      </div>
    `;

    const logEl = container.querySelector('#studio-shell-log');
    if (logEl) logEl.scrollTop = logEl.scrollHeight;

    const inp = container.querySelector('#studio-shell-input');
    const form = container.querySelector('#studio-shell-form');

    container.querySelectorAll('[data-sh-cmd]').forEach((btn) => {
      btn.addEventListener('click', () => execLine(btn.dataset.shCmd));
    });

    form?.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!inp) return;
      const val = inp.value.trim();
      inp.value = '';
      if (val) execLine(val);
    });

    inp?.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowUp') {
        if (!st.history.length) return;
        e.preventDefault();
        if (st.histIdx < 0) st.histIdx = st.history.length - 1;
        else if (st.histIdx > 0) st.histIdx--;
        inp.value = st.history[st.histIdx] || '';
      } else if (e.key === 'ArrowDown') {
        if (!st.history.length) return;
        e.preventDefault();
        if (st.histIdx < 0) return;
        st.histIdx++;
        if (st.histIdx >= st.history.length) {
          st.histIdx = -1;
          inp.value = '';
        } else {
          inp.value = st.history[st.histIdx] || '';
        }
      }
    });
  }

  async function execLine(cmdLine) {
    ensureCwd();
    st.history.push(cmdLine);
    if (st.history.length > 200) st.history.shift();
    st.histIdx = -1;
    st.lines.push({ kind: 'cmd', text: `${st.cwd || '.'} ❯ ${cmdLine}` });
    render();
    try {
      const res = await runCommand(st.cwd, cmdLine);
      if (res?.cwd) st.cwd = res.cwd;
      if (typeof res?.vcs === 'string') st.vcs = res.vcs;
      if (res?.clear) {
        st.lines = [];
      } else {
        if (res?.output) st.lines.push({ kind: 'out', text: res.output.replace(/\r?\n$/, '') });
        if (res?.error) st.lines.push({ kind: 'err', text: res.error.replace(/\r?\n$/, '') });
      }
    } catch (err) {
      st.lines.push({ kind: 'err', text: String(err) });
    }
    if (st.lines.length > 500) st.lines = st.lines.slice(-400);
    render();
    container.querySelector('#studio-shell-input')?.focus();
  }

  return {
    render,
    setCwd(newCwd) {
      if (newCwd) {
        st.cwd = newCwd;
        render();
      }
    },
    focus() {
      container.querySelector('#studio-shell-input')?.focus();
    },
    execLine,
  };
}
