const test = require('node:test');
const assert = require('node:assert/strict');
const {JSDOM} = require('jsdom');
const {attach} = require('../.millennium/Dist/webkit.js');

function fixture(t) {
  const dom = new JSDOM('<html lang="fr"><head><meta itemprop="priceCurrency" content="CHF">' +
    '<meta itemprop="price" content="12.50"></head><body><div id="game_area_purchase">' +
    '<div id="millennium-instant-gaming-price"></div><button>Steam</button></div></body></html>',
    {url:'https://store.steampowered.com/app/620/Portal_2/'});
  const w = dom.window, d = w.document, area = d.getElementById('game_area_purchase');
  t.after(() => w.close());
  const settle = () => new Promise(resolve => setTimeout(resolve,200));
  const card = () => d.getElementById('dd-regional-history');
  return {w,d,area,settle,card};
}
const response = (region='CHF',p='CHF 1.05') =>
  JSON.stringify({success:true, region, data:{p,d:90,t:1576713600}});

test('standalone card, no duplicate or interference, currency change and teardown', async t => {
  const {w,d,area,settle,card} = fixture(t);
  const requests = [];
  const stop = attach(w,d,async key => {
    requests.push(key);
    return key.endsWith('CHF') ? response() : response('EUR','0,81€');
  });
  await settle();
  const root = card().shadowRoot;
  assert.equal(root.querySelector('b').textContent,'CHF 1.05');
  assert.match(root.querySelector('strong').textContent,/CHF/);
  assert.match(root.querySelector('section small').textContent,/11[.,]45/);
  assert.match(root.querySelector('small').textContent,/2019/);
  assert.equal(root.querySelector('span').textContent,'−90 %');
  assert.equal(root.querySelector('a').href,'steam://openurl_external/https://steamdb.info/app/620/#pricehistory');
  assert.ok(d.getElementById('millennium-instant-gaming-price'));
  assert.equal(area.querySelector('button').textContent,'Steam');
  d.querySelector('[itemprop=price]').content = '1.05';
  await settle();
  assert.equal(card().shadowRoot.querySelector('section small').textContent,'Au plus bas');
  assert.equal(area.querySelectorAll('#dd-regional-history').length,1);
  assert.deepEqual(requests,['620:CHF']);
  d.querySelector('[itemprop=priceCurrency]').content = 'EUR';
  await settle();
  assert.deepEqual(requests,['620:CHF','620:EUR']);
  assert.equal(card().shadowRoot.querySelector('b').textContent,'0,81€');
  stop();
  assert.equal(card(),null);
});

test('delayed reply from previous game cannot replace the current game', async t => {
  const {w,d,settle,card} = fixture(t);
  let send;
  const stop = attach(w,d,key => key === '620:CHF' ? new Promise(resolve=>{send=resolve}) : response('CHF','CHF 4.90'));
  await settle();
  assert.equal(card(),null);
  w.history.pushState({},'', '/app/10/');
  w.dispatchEvent(new w.PopStateEvent('popstate'));
  await settle();
  send(response());
  await settle();
  assert.equal(card().shadowRoot.querySelector('b').textContent,'CHF 4.90');
  w.history.pushState({},'', '/wishlist/');
  w.dispatchEvent(new w.PopStateEvent('popstate'));
  await settle();
  assert.equal(card(),null);
  stop();
});

test('service failure leaves a history link without a made-up price', async t => {
  const {w,d,settle,card} = fixture(t);
  const stop = attach(w,d,async () => { throw Error('offline'); });
  await settle();
  assert.equal(card().shadowRoot.querySelector('b'),null);
  assert.match(card().shadowRoot.querySelector('em').textContent,/SteamDB/);
  stop();
});
test('runtime entry point calls Millennium with the app and regional currency only',async t => {
  const {readFileSync}=require('node:fs');
  const {runInNewContext}=require('node:vm');
  const {w,d,settle,card} = fixture(t);
  const calls=[];
  w.Millennium={callServerMethod:async (...args) => {calls.push(JSON.stringify(args));return response()}};
  runInNewContext(readFileSync('.millennium/Dist/webkit.js','utf8'),{window:w,document:d,location:w.location});
  await settle();
  assert.deepEqual(calls,[JSON.stringify(['com.darkdragon14.steamdb-price','GetRegionalLow',{key:'620:CHF'}])]);
  assert.equal(card().shadowRoot.querySelector('b').textContent,'CHF 1.05');
  w.PLUGIN_LIST['com.darkdragon14.steamdb-price'].dispose();
});

test('equal price on Cyberpunk 2077 keeps the history link separate from the price', async t => {
  const {w,d,settle,card} = fixture(t);
  w.history.replaceState({}, '', '/app/1091500/Cyberpunk_2077/');
  d.querySelector('meta[itemprop=price]').content = '16.79';
  const stop = attach(w,d,async () => ({success:true,region:'CHF',data:{p:'CHF 16.79',d:70,t:1797465600}}));
  await settle();
  const root = card().shadowRoot;
  assert.equal(root.querySelector('section b').textContent, 'CHF 16.79');
  assert.equal(root.querySelector('section small').textContent, 'Au plus bas');
  assert.equal(root.querySelector('div small em').textContent, 'Voir sur SteamDB');
  assert.equal(root.querySelector('span').textContent, '−70 %');
  assert.doesNotMatch(root.querySelector('a').textContent, /[↗↑]/);
  assert.equal(root.querySelector('a').href, 'steam://openurl_external/https://steamdb.info/app/1091500/#pricehistory');
  stop();
});
