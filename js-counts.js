// Aggregate daily counts. No visitor ID, cookies, location, referrer or gameplay details.
(() => {
  if (location.hostname !== 'junglestar.net' || window.jungleDaily) return;
  const path = location.pathname.replace(/index\.html$/, '');
  const load = {'/':'home_load', '/arcade/app/':'app_load', '/arcade/general-broccoli/':'game_load'}[path];
  if (!load) return;
  function count(kind) {
    if (!["home_load","app_load","game_load","mission_start","mission_win","mission_loss","boss_spawn","home_play_click","home_app_click"].includes(kind)) return;
    try {
      fetch('https://xfknuiuqzihtgodnybwv.supabase.co/rest/v1/rpc/js_count_v1', {
        method:'POST', credentials:'omit', referrerPolicy:'no-referrer', keepalive:true,
        headers:{'Content-Type':'application/json',apikey:'sb_publishable_GEtDFPOEv3WS2vo76wBd-g_7BgGEPQG'},
        body:JSON.stringify({kind})
      }).catch(() => {});
    } catch {}
  }
  window.jungleDaily = count;
  if (document.prerendering) document.addEventListener('prerenderingchange',()=>count(load),{once:true});
  else count(load);
  if (path === '/') document.addEventListener('click',e=>{
    const link = e.target.closest('a[href]');
    if (!link || link.origin !== location.origin) return;
    if (link.pathname === '/arcade/general-broccoli/') count('home_play_click');
    if (link.pathname === '/kids-app/') count('home_app_click');
  },true);
})();
