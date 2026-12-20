(() => {
  const source = new URL('gate-opening.mp4', document.currentScript.src).href;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const panel = document.createElement('section');
  panel.className = 'gate-transit';
  panel.hidden = true;
  panel.setAttribute('aria-label', 'Page transition');
  const video = document.createElement('video');
  video.muted = true;
  video.defaultMuted = true;
  video.playsInline = true;
  video.preload = 'metadata';
  video.setAttribute('aria-hidden', 'true');
  const bar = document.createElement('div');
  bar.className = 'gate-transit__actions';
  const status = document.createElement('span');
  status.setAttribute('role', 'status');
  status.textContent = 'G0ING TThr0ugH THE G8';
  const skip = document.createElement('button');
  skip.type = 'button';
  skip.className = 'gate-transit__skip';
  skip.textContent = 'Skip';
  bar.append(status, skip);
  panel.append(video, bar);
  document.body.append(panel);
  const allowMotion = () => !reduced.matches && !navigator.connection?.saveData;
  if (allowMotion()) video.src = source;
  let next, timeout, recovery, previousFocus, busy = false;
  function reset() {
    clearTimeout(timeout);
    clearTimeout(recovery);
    video.pause();
    panel.hidden = true;
    next = null;
    busy = false;
    if (document.activeElement === skip && previousFocus?.isConnected) previousFocus.focus();
    previousFocus = null;
  }
  function finish() {
    if (!next) return;
    const go = next;
    next = null;
    clearTimeout(timeout);
    video.pause();
    recovery = setTimeout(reset, 7000);
    go();
  }
  window.playGateTransition = navigate => {
    if (busy) return;
    if (!allowMotion()) { navigate(); return; }
    busy = true;
    previousFocus = document.activeElement;
    next = navigate;
    panel.hidden = false;
    skip.focus({preventScroll:true});
    timeout = setTimeout(finish, 2300);
    if (!video.getAttribute('src')) video.src = source;
    if (video.readyState) video.currentTime = 0;
    try { const playback = video.play(); if (playback) playback.catch(finish); }
    catch { finish(); }
  };
  video.addEventListener('ended', finish);
  video.addEventListener('error', finish);
  skip.addEventListener('click', finish);
  window.addEventListener('pageshow', event => { if (event.persisted) reset(); });
  document.addEventListener('click', event => {
    const link = event.target.closest?.('a[data-gate-transition]');
    if (!link || event.defaultPrevented || event.button !== 0 ||
        event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    window.playGateTransition(() => window.location.assign(link.href));
  });
})();