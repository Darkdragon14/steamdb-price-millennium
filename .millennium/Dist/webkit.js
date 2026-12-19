// Regional Price History. Store mappings adapted from SteamDB BrowserExtension.
// See THIRD_PARTY_NOTICES.txt for license and attribution.
(() => {
  'use strict';
  const plugin = 'com.darkdragon14.steamdb-price';
  const id = 'dd-regional-history';
  const regions = {
    'USD-CIS': 'AM AZ BY GE KG MD TJ TM UZ',
    'USD-SASIA': 'BD BT NP PK LK',
    'USD-LATAM': 'AR BO BZ EC GT GY HN NI PA PY SR SV VE',
    'USD-MENA': 'BH DZ EG IQ JO LB LY MA OM PS SD TN TR YE'
  };
  const cartCodes = ('_ USD GBP EUR CHF RUB PLN BRL JPY NOK IDR MYR PHP SGD THB VND KRW _ UAH MXN ' +
    'CAD AUD NZD CNY INR CLP PEN COP ZAR HKD TWD SAR AED _ _ ILS _ KZT KWD QAR CRC UYU').split(' ');

  function parse(value) {
    try { return JSON.parse(value) ?? {}; } catch { return {}; }
  }

  function getRegion(doc, host) {
    if (host === 'store.steamchina.com') return 'CNY-XC';
    const config = doc.getElementById('application_config')?.dataset;
    let currency = doc.querySelector('meta[itemprop="priceCurrency"]')?.content?.trim().toUpperCase();
    if (!currency) {
      const cart = parse(config?.store_user_config);
      const code = cart.accountcart?.cart?.subtotal?.currency_code ??
        cart.shoppingcart?.lineitems?.[0]?.package_item?.costwhenadded?.currencycode;
      currency = cartCodes[code];
    }
    if (!currency || currency === '_' || !cartCodes.includes(currency)) return null;
    if (currency !== 'USD') return currency;
    const country = String(parse(config?.config).COUNTRY || '').toUpperCase();
    if (!/^[A-Z]{2}$/.test(country)) return null;
    return Object.keys(regions).find(zone => regions[zone].split(' ').includes(country)) || 'USD';
  }

  function current(doc, loc) {
    if (loc.protocol !== 'https:' || !['store.steampowered.com', 'store.steamchina.com'].includes(loc.hostname)) return;
    const app = loc.pathname.match(/^\/app\/([1-9]\d{0,9})(?:\/|$)/)?.[1];
    if (!app || Number(app) > 4294967295) return;
    const area = doc.getElementById('game_area_purchase');
    if (!area) return;
    const raw = doc.querySelector('meta[itemprop="price"]')?.content?.trim();
    if (raw && Number(raw.replace(',', '.')) === 0) return;
    const region = getRegion(doc, loc.hostname);
    if (!region) return;
    const lang = doc.documentElement.lang || 'en';
    return { area, region, app, lang, raw };
  }

  // Keep the formatted price verbatim. Only compare unambiguous numbers.
  function amount(label, code) {
    if (!label || /[-−%]/.test(label)) return null;
    const digits = label.replace(/[\s'’]/g, '').replace(/^[^\d]+|[^\d]+$/g, '');
    if (!/^\d+(?:[.,]\d+)*$/.test(digits)) return null;
    let n = digits;
    if (/^\d{1,3}(?:[.,]\d{3})+$/.test(n)) {
      if (code === 'KWD') return null;
      n = n.replace(/[.,]/g, '');
    } else if (/^\d{1,3}(?:[.,]\d{3})+[.,]\d{1,2}$/.test(n)) {
      n = n.replace(/[.,](?=\d{3}[.,])/g, '');
    }
    if (!/^\d+(?:[.,]\d{1,2})?$/.test(n)) return null;
    const minor = Math.round(Number(n.replace(',', '.')) * 100);
    return Number.isSafeInteger(minor) ? minor : null;
  }

  function compare(page, price) {
    const code = page.region.split('-')[0];
    const low = amount(price, code);
    const current = Number(page.raw?.replace(',', '.'));
    if (low === null || !Number.isFinite(current) || current <= 0) return '';
    const diff = Math.round(current * 100) - low;
    if (diff < 0) return ''; // The provider may not have indexed a new sale yet.
    const fr = /^fr\b/i.test(page.lang);
    if (!diff) return fr ? 'Au plus bas' : 'At historical low';
    const formatted = new Intl.NumberFormat(fr ? 'fr-CH' : 'en-GB', {
      style: 'currency', currency: code, currencyDisplay: 'code'
    }).format(diff / 100);
    return (fr ? 'Actuellement +' : 'Now +') + formatted;
  }

  function decode(raw) {
    const value = typeof raw === 'string' ? parse(raw) : raw;
    return typeof value === 'string' ? parse(value) : value;
  }

  function interpret(raw, region) {
    const obj = decode(raw);
    const d = obj?.data;
    if (obj?.success !== true || obj.region !== region || typeof d?.p !== 'string' ||
        d.p.length > 80 || !/\d/.test(d.p) || /[<>\x00-\x1f]/.test(d.p)) return null;
    const code = region.split('-')[0];
    const currencyTag = d.p.match(/\b[A-Z]{3}\b/)?.[0];
    if (currencyTag && currencyTag !== code) return null;
    if (code === 'CHF' && !/\bCHF\b/.test(d.p)) return null;
    if (d.p.includes('€') && code !== 'EUR') return null;
    return {
      price: d.p,
      discount: Number.isInteger(d.d) && d.d >= 1 && d.d <= 100 ? '−' + d.d + ' %' : '',
      date: Number.isFinite(d.t) && d.t > 0 && d.t <= Date.now()/1000 + 86400 ? d.t : 0
    };
  }

  function render(doc, page, data, reason) {
    const fr = /^fr\b/i.test(page.lang);
    const host = doc.createElement('div');
    host.id = id;
    const shadow = host.attachShadow({mode: 'open'});
    const style = doc.createElement('style');
    style.textContent = css;
    const card = doc.createElement('a');
    card.href = 'steam://openurl_external/https://steamdb.info/app/' + page.app + '/#pricehistory';
    card.rel = 'noopener noreferrer';
    card.title = fr ? 'Voir l’historique des prix sur SteamDB' : 'View price history on SteamDB';
    shadow.append(style, card);
    const add = (parent, tag, label) => {
      const el = doc.createElement(tag);
      el.textContent = label;
      parent.append(el);
      return el;
    };
    const left = add(card, 'div', '');
    add(left, 'strong', (fr ? 'Minimum historique' : 'Historical low') + ' · ' + page.region);
    if (data) {
      const date = data.date ? new Intl.DateTimeFormat(fr ? 'fr-CH' : 'en-GB',
        {dateStyle: 'medium', timeZone: 'UTC'}).format(data.date * 1000) : '';
      const source = add(left, 'small', date ? date + ' · ' : '');
      add(source, 'em', fr ? 'Voir sur SteamDB' : 'View on SteamDB');
      if (data.discount) add(card, 'span', data.discount);
      const right = add(card, 'section', '');
      add(right, 'b', data.price);
      const delta = compare(page, data.price);
      if (delta) add(right, 'small', delta);
    } else {
      add(left, 'small', reason || (fr ? 'Prix indisponible pour cette région' :
        'Price unavailable for this region'));
      add(card, 'em', fr ? 'Voir sur SteamDB' : 'View on SteamDB');
    }
    return host;
  }

  const css = [
    ':host{display:block}section{text-align:right}a{display:flex;flex-wrap:wrap;align-items:center;gap:7px 12px;box-sizing:border-box;',
    'background:linear-gradient(108deg,#203c52,#162739);border-left:3px solid #66c0f4;',
    'border-radius:3px;color:#e5f4ff!important;text-decoration:none!important;',
    'margin:0 0 14px;padding:12px 15px;cursor:pointer;font:14px/1.3 "Motiva Sans",Arial,sans-serif}',
    'a:hover,a:focus-visible{background:#284c65;outline:1px solid #66c0f4}',
    'div{flex:1 1 205px}strong{font-weight:500}small{display:block;color:#afc9da;font-size:12px;margin-top:3px}',
    'span{background:#405929;color:#c5ed76;padding:4px 7px;font-size:15px}',
    'b{font-size:20px;font-weight:500;font-variant-numeric:tabular-nums;white-space:nowrap}',
    'em{font-style:normal;color:#8bd2ff;white-space:nowrap}a:hover em,a:focus-visible em{text-decoration:underline;text-underline-offset:2px}'
  ].join('');

  function attach(win, doc, lookup) {
    let active, timer;
    function clear() {
      active?.card?.remove();
      if (active) win.clearTimeout(active.timeout);
      active = undefined;
    }
    function show(task, page) {
      if (!page || active !== task || page.app !== task.app || page.region !== task.region) return;
      if (task.card && task.card.parentElement === page.area &&
          task.raw === page.raw && task.lang === page.lang) return;
      task.card?.remove();
      task.card = render(doc, page, task.data, task.reason);
      task.raw = page.raw;
      task.lang = page.lang;
      page.area.prepend(task.card);
    }
    async function update() {
      const page = current(doc, win.location);
      if (!page) return clear();
      if (active?.app === page.app && active.region === page.region) {
        if (active.done) show(active, page);
        return;
      }
      clear();
      const task = active = {app: page.app, region: page.region};
      try {
        const deadline = new Promise(resolve => {
          task.timeout = win.setTimeout(() => resolve(null), 10000);
        });
        const result = await Promise.race([lookup(page.app + ':' + page.region), deadline]);
        const reply = decode(result);
        task.data = interpret(reply, page.region);
        if (!task.data) {
          const fr = page.lang.startsWith('fr');
          if (!reply || reply.success === undefined) task.reason = fr ? 'Millennium ne répond pas' : 'Millennium did not respond';
          else if (Number.isInteger(reply.status)) {
            task.reason = (fr ? 'SteamDB indisponible' : 'SteamDB unavailable') +
              (reply.status > 0 ? ' (HTTP ' + reply.status + ')' : '');
          }
        }
      } catch {
        task.reason = page.lang.startsWith('fr') ? 'Module de prix inaccessible' : 'Price module unavailable';
      } finally {
        win.clearTimeout(task.timeout);
      }
      task.done = true;
      show(task, current(doc, win.location));
    }
    function schedule() {
      if (timer !== undefined) return;
      timer = win.setTimeout(() => { timer = undefined; update(); }, 80);
    }
    const observer = new win.MutationObserver(schedule);
    observer.observe(doc.documentElement, {childList: true, subtree: true, characterData: true,
      attributes: true, attributeFilter: ['content', 'data-config', 'data-store_user_config', 'lang', 'href']});
    win.addEventListener('popstate', schedule);
    win.addEventListener('pageshow', schedule);
    win.navigation?.addEventListener('currententrychange', schedule);
    schedule();
    return () => {
      observer.disconnect();
      win.clearTimeout(timer);
      win.removeEventListener('popstate', schedule);
      win.removeEventListener('pageshow', schedule);
      win.navigation?.removeEventListener('currententrychange', schedule);
      clear();
    };
  }

  if (typeof window === 'undefined') {
    module.exports = {getRegion, current, interpret, amount, compare, attach};
    return;
  }
  if (window.top !== window || !['store.steampowered.com', 'store.steamchina.com'].includes(location.hostname)) return;
  const plugins = window.PLUGIN_LIST ??= {};
  plugins[plugin]?.dispose?.();
  const start = () => {
    plugins[plugin] = {dispose: attach(window, document, key =>
      window.Millennium.callServerMethod(plugin, 'GetRegionalLow', {key})), __millennium_internal_plugin_name_do_not_use_or_change__: plugin};
  };
  if (document.documentElement) start();
  else document.addEventListener('DOMContentLoaded', start, {once: true});
})();
