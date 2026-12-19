const test = require('node:test');
const assert = require('node:assert/strict');
const {JSDOM} = require('jsdom');
const {attach} = require('../.millennium/Dist/webkit.js');

test('store integration, late SteamDB, other plug-ins, region change, SPA and cleanup', async t => {
  const dom = new JSDOM('<html lang="fr"><head><meta itemprop="priceCurrency" content="CHF">' +
    '<meta itemprop="price" content="12.50"></head><body><div id="game_area_purchase">' +
    '<div id="millennium-instant-gaming-price"></div><button>Steam</button></div></body></html>',
    {url:'https://store.steampowered.com/app/620/Portal_2/'});
  const w = dom.window, d = w.document, area = d.getElementById('game_area_purchase');
  t.after(() => w.close());
  const settle = () => new Promise(resolve => setTimeout(resolve,200));
  const card = () => d.getElementById('dd-regional-history');
  const html = '<a href="https://steamdb.info/app/620/" class="steamdb_prices">' +
    '<div class="steamdb_prices_top">Prix le plus bas <b>CHF 3.50</b> et <b>CHF 5.00</b> sur 2 ans</div>' +
    '<div class="steamdb_prices_bottom">Prix vu le 10 décembre</div></a>';
  const stop = attach(w,d);
  await settle();
  assert.equal(card(),null);
  area.insertAdjacentHTML('afterbegin',html);
  await settle();
  const original = area.querySelector('.steamdb_prices');
  const root = card().shadowRoot;
  assert.equal(root.querySelector('b').textContent,'CHF 3.50');
  assert.match(root.querySelector('strong').textContent,/CHF/);
  assert.match(root.querySelector('section small').textContent,/9[.,]00/);
  assert.equal(root.querySelector('a').href,'steam://openurl_external/https://steamdb.info/app/620/#pricehistory');
  assert.equal(original.style.display,'none');
  assert.ok(d.getElementById('millennium-instant-gaming-price'));
  assert.equal(area.querySelector('button').textContent,'Steam');
  d.querySelector('[itemprop=price]').content = '3.50';
  await settle();
  assert.equal(card().shadowRoot.querySelector('section small').textContent,'Au plus bas');
  assert.equal(area.querySelectorAll('#dd-regional-history').length,1);
  d.querySelector('[itemprop=priceCurrency]').content = 'EUR';
  await settle();
  assert.equal(card(),null);
  assert.equal(original.style.display,'');
  original.remove();
  area.insertAdjacentHTML('afterbegin',html.replaceAll('CHF','EUR'));
  await settle();
  assert.match(card().shadowRoot.querySelector('strong').textContent,/EUR/);
  w.history.pushState({},'', '/app/10/');
  w.dispatchEvent(new w.PopStateEvent('popstate'));
  await settle();
  assert.equal(card(),null);
  w.history.pushState({},'', '/app/620/');
  w.dispatchEvent(new w.PopStateEvent('popstate'));
  await settle();
  assert.ok(card());
  stop();
  assert.equal(card(),null);
  assert.equal(area.querySelector('.steamdb_prices').style.display,'');
});

test('no invented price when missing, recovery when SteamDB arrives later', async t => {
  const dom = new JSDOM('<meta itemprop="priceCurrency" content="EUR"><div id="game_area_purchase"></div>',
    {url:'https://store.steampowered.com/app/620/'});
  const w = dom.window, d = w.document;
  t.after(() => w.close());
  const later = w.setTimeout.bind(w);
  w.setTimeout = (callback, ms) => later(callback, ms === 6000 ? 20 : 10);
  const stop = attach(w,d);
  const root = () => d.getElementById('dd-regional-history').shadowRoot;
  await new Promise(resolve => setTimeout(resolve,150));
  assert.equal(root().querySelector('b'),null);
  assert.match(root().querySelector('small').textContent,/unavailable/);
  d.getElementById('game_area_purchase').insertAdjacentHTML('afterbegin',
    '<a href="https://steamdb.info/app/620/" class="steamdb_prices"><div class="steamdb_prices_top">' +
    '<b>−80%</b><b>1,99€</b></div></a>');
  await new Promise(resolve => setTimeout(resolve,100));
  assert.equal(root().querySelector('b').textContent,'1,99€');
  assert.equal(root().querySelector('span').textContent,'−80%');
  stop();
});
