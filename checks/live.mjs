// Manual price-provider contract check for this Millennium port.
import assert from 'node:assert/strict';
const project = 'https://github.com/BossSloth/Steam-SteamDB-extension';
const res = await fetch('https://extension.steamdb.info/api/ExtensionAppPrice/?appid=620&currency=CHF', {
  signal:AbortSignal.timeout(10000), redirect:'error',
  headers: { 'User-Agent':'RegionalPriceHistory/0.2.0 (Millennium; based on ' + project + ')', 'Origin':project, Accept:'application/json',
    'X-Requested-With':'SteamDB', 'Sec-Fetch-Dest':'empty', 'Sec-Fetch-Mode':'cors',
    'Sec-Fetch-Site':'cross-site' }
});
console.log('Provider response',res.status);
assert.ok(res.ok);
const data = await res.json();
console.log('Record',data.data?.p,data.data?.d,data.data?.t);
assert.equal(data.success,true);
assert.match(data.data.p,/CHF/);
