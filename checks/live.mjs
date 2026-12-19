// Explicit integration test only. No account or credentials needed.
import assert from 'node:assert/strict';
for(const country of ['CH','ch']) {
const res = await fetch('https://api.augmentedsteam.com/prices/v2', {
  method:'POST', signal:AbortSignal.timeout(10000),
  headers: { 'User-Agent':'RegionalPriceHistory/0.2.0 (Millennium)', 'Accept':'application/json',
    'Origin':'https://store.steampowered.com' },
  body: JSON.stringify({country,apps:[620,1174180,1086940,1245620],subs:[],bundles:[],voucher:false,shops:[61]})
});
console.log('Provider response',res.status, res.headers.get('access-control-allow-origin'));
assert.ok(res.ok);
const data=await res.json();
console.log('Price keys',Object.keys(data.prices));
for (const [key, record] of Object.entries(data.prices)) {
  console.log('Record',country,key, JSON.stringify([record.current?.price, record.lowest]));
  assert.equal(record.lowest?.shop.id,61);
}
}
