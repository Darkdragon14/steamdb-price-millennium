package.path = "backend/?.lua;" .. package.path
local json = require("cjson")
local now, hits, lastUrl, nextResponse = 1800000000, 0
os.time = function() return now end
package.loaded.json = json
package.loaded.millennium = { ready = function() end }
package.loaded.logger = { info = function() end }
package.loaded.http = { get = function(url, options)
    hits, lastUrl = hits + 1, url
    assert(options.verify_ssl and options.timeout <= 10)
    assert(options.headers["X-Requested-With"] == "SteamDB")
    assert(options.headers["User-Agent"]:find("RegionalPriceHistory",1,true))
    return nextResponse
end }
local plugin = dofile("backend/main.lua")
plugin.on_load()
assert(type(_G.GetRegionalLow) == "function" and _G.GetRegionalLow == plugin.GetRegionalLow)
local function price(key) return json.decode(_G.GetRegionalLow(key)) end
for _, bad in ipairs({"0:USD", "620:FOO", "620:CHF&cc=US", "620:USD-OTHER", "4294967296:EUR", 3}) do
    assert(not price(bad).success)
end
assert(hits == 0)
nextResponse = { status = 200, body = '{"success":true,"data":{"p":"CHF 1.50","l":"CHF 3.00","d":90,"t":1700000000}}' }
assert(price("620:CHF").region == "CHF")
assert(price("620:CHF").data.p == "CHF 1.50")
assert(lastUrl == "https://extension.steamdb.info/api/ExtensionAppPrice/?appid=620&currency=CHF")
assert(price("620:CHF").data.d == 90 and hits == 1)
nextResponse.body = '{"success":true,"data":{"p":"<b>42</b>"}}'
assert(not price("620:EUR").success and hits == 2)
nextResponse.body = "invalid"
assert(not price("620:USD-MENA").success and hits == 3)
nextResponse = {status = 429, headers = {["retry-after"] = "900"}}
assert(not price("620:USD-LATAM").success and hits == 4)
now = now + 899
assert(not price("620:USD-CIS").success and hits == 4)
assert(price("620:CHF").success and hits == 4)
now = now + 5
nextResponse = nil
assert(not price("620:USD-SASIA").success and hits == 5)
now = now + 3600
assert(not price("620:CHF").success and hits == 6)
print("Lua backend checks passed")
