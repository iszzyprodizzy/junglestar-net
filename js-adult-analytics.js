// Optional analytics for adult visitors on the two commerce pages only.
(() => {
  const match = /^\/(shop|sponsor)\/(?:index\.html)?$/.exec(location.pathname);
  if (!match || location.hostname !== 'junglestar.net' || window.jsMetricsLoaded) return;
  window.jsMetricsLoaded = true;
  const id = 'G-0NBDL534GR', section = match[1], key = 'js-adult-analytics-v1';
  let choice = '';
  try { choice = localStorage.getItem(key) || ''; } catch {}
  const box = document.createElement('aside');
  box.setAttribute('aria-label', 'Analytics choices');
  box.style.cssText = 'background:#151b24;color:white;padding:12px 5%;font:15px/1.5 system-ui;text-align:center';
  document.body.append(box);
  function button(text, action) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = text;
    b.style.cssText = 'margin:5px;padding:8px 14px;border:1px solid #cad2df;background:#202c40;color:white;border-radius:9px;cursor:pointer;font:inherit';
    b.onclick = action;
    box.append(b);
  }
  function clearCookies() {
    for (const item of [...document.cookie.split(';'), 'jsadult_ga', 'jsadult_ga_0NBDL534GR']) {
      const name = item.trim().split('=')[0];
      if (/^jsadult_?[A-Za-z0-9_]+$/.test(name)) {
        for (const path of ['/shop/', '/sponsor/']) {
          document.cookie = name + '=; Max-Age=0; Path=' + path + '; Secure';
        }
      }
    }
  }
  function save(value) {
    const wasOn = choice === 'yes';
    choice = value;
    try { localStorage.setItem(key, value); } catch {}
    if (value === 'no') {
      window['ga-disable-' + id] = true;
      clearCookies();
    } else if (!wasOn) start();
    compact();
    if (wasOn && value === 'no') location.reload();
  }
  function compact() {
    box.replaceChildren();
    box.style.position = 'static';
    button('Analytics settings · ' + (choice === 'yes' ? 'allowed' : 'off'), ask);
  }
  function ask() {
    box.style.cssText += ';position:fixed;bottom:0;left:0;right:0;z-index:9999;max-height:48vh;overflow:auto';
    box.textContent = 'Adults only • May we use Google Analytics cookies to measure visits, campaigns and link clicks on Shop and Support? Google receives browser and page data. Your choice is saved on this device. Change it below anytime. ';
    const a = document.createElement('a');
    a.href = 'https://policies.google.com/technologies/partner-sites';
    a.textContent = 'How Google uses data';
    a.style.cssText = 'color:#bcf7ff;text-decoration:underline';
    box.append(a, document.createElement('br'));
    button('No thanks', () => save('no'));
    button('I’m an adult · Allow analytics', () => save('yes'));
  }
  function start() {
    window['ga-disable-' + id] = false;
    window.dataLayer = window.dataLayer || [];
    function tag() { window.dataLayer.push(arguments); }
    tag('consent', 'default', {analytics_storage:'granted', ad_storage:'denied', ad_user_data:'denied', ad_personalization:'denied'});
    tag('js', new Date());
    const clean = new URL(location.pathname, location.origin);
    const params = new URLSearchParams(location.search);
    for (const k of ['utm_source','utm_medium','utm_campaign','utm_content']) {
      const v = params.get(k);
      if (v && /^[a-z0-9_-]{1,80}$/i.test(v)) clean.searchParams.set(k,v);
    }
    let ref = '';
    try { ref = new URL(document.referrer).origin; } catch {}
    tag('config', id, {page_location:clean.href, page_referrer:ref,
      cookie_domain:'none', cookie_path:'/' + section + '/', cookie_prefix:'jsadult',
      allow_google_signals:false, allow_ad_personalization_signals:false});
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
    document.head.append(script);
    document.addEventListener('click', e => {
      const a = e.target.closest('a[href]');
      if (!a || choice !== 'yes') return;
      const u = new URL(a.href);
      const events = {'junglestar.printify.me':'merch_click','square.link':'square_click',
        'cash.app':'cash_app_click','venmo.com':'venmo_click','iszzyprodizzy.itch.io':'demo_click'};
      const event = u.protocol === 'mailto:' ? 'contact_click' :
        u.origin === location.origin ? ({'/publishing/':'books_click','/shop/':'shop_click'})[u.pathname] : events[u.hostname];
      if (event) tag('event',event,{site_section:section, link_label:a.textContent.trim().slice(0,70)});
    },true);
  }
  window.addEventListener('storage', e => {
    if ((e.key === key || e.key === null) && choice === 'yes' && e.newValue !== 'yes') {
      window['ga-disable-' + id] = true;
      clearCookies();
      location.reload();
    }
  });
  if (choice === 'yes') start();
  if (choice) compact(); else ask();
})();