// Explicit integration test only. No account or credentials needed.
import assert from 'node:assert/strict';
const res = await fetch('https://api.augmentedsteam.com/prices/v2', {
  method:'POST', signal:AbortSignal.timeout(10000),
  headers: { 'User-Agent':'RegionalPriceHistory/0.2.0 (Millennium)', 'Accept':'application/json',
    'Origin':'https://store.steampowered.com' },
  body: JSON.stringify({country:'CH',apps:[620,1174180],subs:[],bundles:[],voucher:false,shops:[61]})
});
console.log('Provider response',res.status, res.headers.get('access-control-allow-origin'));
assert.ok(res.ok);
const data=await res.json();
console.log('Price keys',Object.keys(data.prices));
for (const [key, record] of Object.entries(data.prices)) {
  console.log('Record', key, JSON.stringify(record.lowest));
  assert.equal(record.lowest.shop.name,'Steam');
  assert.equal(record.lowest.price.currency,'CHF');
}
assert.equal(Object.keys(data.prices).length,2);
