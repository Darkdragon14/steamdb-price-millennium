const test = require('node:test');
const assert = require('node:assert/strict');
const {getRegion, interpret, current, compare, amount} = require('../.millennium/Dist/webkit.js');

function store(currency, country, price = '12.50', code) {
  const dataset = {
    config: JSON.stringify({COUNTRY: country}),
    store_user_config: JSON.stringify({accountcart: {cart: {subtotal: {currency_code: code}}}})
  };
  return {
    documentElement: {lang:'fr'},
    getElementById: id => id === 'application_config' ? {dataset} : {},
    querySelector: selector => ({content: selector.includes('Currency') ? currency : price})
  };
}
const url = {hostname: 'store.steampowered.com', protocol: 'https:', pathname: '/app/620/Portal_2/'};
for (const [currency, country, expected] of [
  ['CHF','CH','CHF'], ['EUR','FR','EUR'], ['CAD','CA','CAD'], ['JPY','JP','JPY'],
  ['USD','US','USD'], ['USD','AR','USD-LATAM'], ['USD','TR','USD-MENA'],
  ['USD','pk','USD-SASIA'], ['USD','GE','USD-CIS'], ['USD',undefined,null],
  ['ZZZ','CH',null], [null,undefined,null]
]) test('store ' + currency + ' / ' + country, () => assert.equal(getRegion(store(currency, country)),expected));

test('cart fallback, China and free games', () => {
  assert.equal(getRegion(store(null,'CH','10',4)), 'CHF');
  assert.equal(getRegion(store('CNY','CN'), 'store.steamchina.com'), 'CNY-XC');
  assert.equal(current(store('CHF','CH','0,00'),url),undefined);
});
test('only game pages in the Steam store', () => {
  const doc = store('CHF','CH');
  assert.equal(current(doc, url).app,'620');
  assert.equal(current(doc, {...url, hostname:'other.example'}),undefined);
  assert.equal(current(doc, {...url, pathname:'/wishlist/'}),undefined);
});
test('keep only the regional all-time low and ignore the two-year low', () => {
  const response = {success:true, region:'CHF', data:{p:'CHF 1.05', d:90, t:1576713600, l:'CHF 1.99'}};
  assert.deepEqual(interpret(JSON.stringify(response), 'CHF'),
    {price:'CHF 1.05', discount:'−90 %',date:1576713600});
  assert.equal(interpret(JSON.stringify(JSON.stringify(response)),'CHF').price,'CHF 1.05');
  assert.equal(interpret(response,'EUR'),null);
  for (const p of ['1,99€', 'EUR 1.99', 'USD 1.99', '<img src=1>', '']) {
    assert.equal(interpret({...response,data:{p}},'CHF'),null);
  }
  assert.equal(interpret('bad JSON','CHF'),null);
});
test('localized amounts and exact difference', () => {
  assert.equal(amount('CHF 1’234.50'),123450);
  assert.equal(amount('1.234,56 €'),123456);
  assert.equal(amount('¥1,250'),125000);
  assert.equal(amount('1.234 KD','KWD'),null);
  const page = {raw:'12.50',region:'CHF',lang:'fr'};
  assert.match(compare(page, 'CHF 7.50'), /(?:CHF\s5[.,]00|5[.,]00\sCHF)/);
  assert.equal(compare(page,'CHF 12.50'),'Au plus bas');
  assert.equal(compare(page,'CHF 13.00'),'');
  assert.equal(compare(page,'…'),'');
});
