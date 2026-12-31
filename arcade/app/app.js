// Jungle Star Kids app: turns on offline play, and gives every game a way back to the app's front page.
window.JSK = (() => {
  const inApp = navigator.standalone === true || ['fullscreen', 'standalone'].some(m => matchMedia(`(display-mode:${m})`).matches && !document.fullscreenElement);
  const base = new URL('.', document.currentScript.src).href, front = location.href.split(/[?#]/)[0].startsWith(base);
  if ('serviceWorker' in navigator) navigator.serviceWorker.register(new URL('../sw.js', base)).then(() => navigator.serviceWorker.ready).then(r => { if (inApp && front) r.active.postMessage('save-games'); }).catch(() => { /* still plays online */ });
  if ('serviceWorker' in navigator && front && inApp) navigator.serviceWorker.addEventListener('message', e => { const o = document.getElementById('off'); if (o && e.data === 'saved') o.textContent = 'Ready to play without internet. Music needs internet.'; });
  if (!front) { const home = document.querySelector('#title'), quit = document.getElementById('quit');
    const link = c => { const a = document.createElement('a'); a.href = base; a.className = c; a.textContent = inApp ? 'All games' : 'Get the app'; return a; };
    if (home) { const a = link('jsk'); a.style.cssText = 'align-self:flex-start;flex:none;margin-top:12px;padding:12px 18px;border-radius:12px;border:2px solid #fff8;color:#fff;background:#0008;text-decoration:none;font-weight:800;touch-action:auto'; home.append(a); }
    if (inApp && quit) { const a = link('b'); a.style.fontFamily = 'Bungee,Impact,sans-serif'; quit.after(a); } }
  return {inApp};
})();
