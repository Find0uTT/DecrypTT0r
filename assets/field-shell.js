(() => {
  const mode = document.body.dataset.shellMode;
  const log = document.getElementById('shell-log');
  const form = document.getElementById('shell-form');
  const input = document.getElementById('shell-input');
  const prefix = 'guest@find0utt:~/' + mode + '$ ';
  let handler, history = [], cursor = 0, draft = '';
  const print = (text, kind) => {
    const row = document.createElement('p');
    row.className = 'line' + (kind ? ' ' + kind : '');
    row.textContent = text;
    append(row);
  };
  function append(node) {
    log.append(node);
    while (log.childElementCount > 160) log.firstElementChild.remove();
    log.scrollTop = log.scrollHeight;
  }
  function link(label, href) {
    const row = document.createElement('p'); row.className = 'line';
    const a = document.createElement('a'); a.textContent = label; a.href = href; a.setAttribute('data-gate-transition','');
    row.append(a); append(row);
  }
  function navigate(href) {
    const go = () => window.location.assign(href);
    if (window.playGateTransition) window.playGateTransition(go);
    else go();
  }
  function run(value) {
    const entered = String(value).trim();
    if (!entered || !handler) return;
    const raw = entered.toLowerCase() === '0help' ? '0helpme' : entered;
    if (history.at(-1) !== raw) history.push(raw);
    if (history.length > 40) history.shift();
    cursor = history.length;
    draft = ''; input.value = '';
    if (raw.toLowerCase() === '0clear') { log.replaceChildren(); input.focus(); return; }
    print(prefix + raw, 'entered');
    const [command, ...rest] = raw.split(/\s+/);
    input.focus();
    handler(command.toLowerCase(), rest.join(' '));
  }
  form.addEventListener('submit', e => {e.preventDefault(); run(input.value);});
  input.addEventListener('keydown',e => {
    if (e.isComposing || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || !history.length) return;
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      if (cursor === history.length) draft = input.value;
      cursor = Math.min(history.length,Math.max(0,cursor+(e.key === 'ArrowUp' ? -1 : 1)));
      input.value = cursor === history.length ? draft : history[cursor];
    }
  });
  document.querySelectorAll('[data-shell-command]').forEach(control => control.addEventListener('click', () => run(control.dataset.shellCommand)));
  window.FindShell={print,link,navigate,run, init(next){handler=next;}};
})();