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

  function readWidget(widget, app) {
    if (!widget) return;
    const url = widget.href?.replace(/^steam:\/\/openurl_external\//, '');
    if (url?.split(/[?#]/)[0] !== 'https://steamdb.info/app/' + app + '/') return;
    // In Japanese the discount comes first. With two prices the second is the 2-year low.
    const values = Array.from(widget.querySelectorAll('.steamdb_prices_top b'), b => b.textContent.trim());
    const price = values.find(x => /\d/.test(x) && !/[%٪％]/.test(x));
    if (!price || price.length > 80 || /[<>]/.test(price)) return;
    const discount = values.find(x => /[%٪％]/.test(x) && x.length < 12);
    const date = widget.querySelector('.steamdb_prices_bottom')?.textContent.trim();
    return {price, discount, date: date && !date.includes('…') ? date.slice(0, 160) : ''};
  }

  function render(doc, page, data) {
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
      add(left, 'small', ['SteamDB', data.date].filter(Boolean).join(' · '));
      if (data.discount) add(card, 'span', data.discount);
      const right = add(card, 'section', '');
      add(right, 'b', data.price);
      const delta = compare(page, data.price);
      if (delta) add(right, 'small', delta);
    } else {
      add(left, 'small', fr ? 'Prix indisponible · Vérifie SteamDB dans Extendium' :
        'Price unavailable · Check SteamDB in Extendium');
      add(card, 'em', fr ? 'Voir sur SteamDB' : 'View on SteamDB');
    }
    add(card, 'i', '↗').setAttribute('aria-hidden', 'true');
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
    'i,em{font-style:normal;color:#8bd2ff}i{font-size:17px}'
  ].join('');

  function attach(win, doc) {
    let active, timer, fallback, waiting;
    const seen = new WeakMap();
    function clear() {
      if (active) {
        active.card.remove();
        active.widget?.style.removeProperty('display');
        if (active.display) active.widget.style.setProperty('display', active.display, active.priority);
        active = undefined;
      }
    }
    function update() {
      const page = current(doc, win.location);
      const key = page && page.app + ':' + page.region;
      if (waiting !== key) {
        win.clearTimeout(fallback);
        waiting = key;
        fallback = undefined;
        if (key) fallback = win.setTimeout(() => { fallback = undefined; update(); }, 6000);
      }
      if (!page) return clear();
      const widget = page.area.querySelector('a.steamdb_prices');
      const data = readWidget(widget, page.app);
      if (widget) {
        // Do not relabel a previous region's price during an in-place store change.
        if (seen.has(widget) && seen.get(widget) !== key) return clear();
        seen.set(widget, key);
        if (!data) return clear(); // Preserve SteamDB's own loading or unknown format.
      } else if (fallback !== undefined) return clear();

      const signature = JSON.stringify([key, page.lang, page.raw, data]);
      if (active?.signature === signature && active.widget === widget &&
          active.card.parentElement === page.area) return;
      clear();
      const card = render(doc, page, data);
      active = { card, signature, widget, display: widget?.style.getPropertyValue('display'),
        priority: widget?.style.getPropertyPriority('display') };
      page.area.prepend(card);
      widget?.style.setProperty('display', 'none', 'important');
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
      win.clearTimeout(fallback);
      win.removeEventListener('popstate', schedule);
      win.removeEventListener('pageshow', schedule);
      win.navigation?.removeEventListener('currententrychange', schedule);
      clear();
    };
  }

  if (typeof window === 'undefined') {
    module.exports = {getRegion, current, readWidget, amount, compare, attach};
    return;
  }
  if (window.top !== window || !['store.steampowered.com', 'store.steamchina.com'].includes(location.hostname)) return;
  const plugins = window.PLUGIN_LIST ??= {};
  plugins[plugin]?.dispose?.();
  const start = () => {
    plugins[plugin] = {dispose: attach(window, document), __millennium_internal_plugin_name_do_not_use_or_change__: plugin};
  };
  if (document.documentElement) start();
  else document.addEventListener('DOMContentLoaded', start, {once: true});
})();
