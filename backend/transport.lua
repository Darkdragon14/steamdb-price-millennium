-- Price transport ported from the MIT-licensed Steam-SteamDB-extension
-- backend/main.py by BossSloth. See THIRD_PARTY_NOTICES.txt.
local http = require("http")
local client = "https://github.com/BossSloth/Steam-SteamDB-extension"
local endpoint = "https://extension.steamdb.info/api/ExtensionAppPrice/"

local function price(app, currency)
    return http.get(endpoint .. "?appid=" .. app .. "&currency=" .. currency, {
        timeout = 7, verify_ssl = true, follow_redirects = false,
        headers = {
            ["Accept"] = "application/json",
            ["X-Requested-With"] = "SteamDB",
            ["User-Agent"] = "RegionalPriceHistory/0.2.1 (Millennium; based on " .. client .. ")",
            ["Origin"] = client,
            ["Sec-Fetch-Dest"] = "empty",
            ["Sec-Fetch-Mode"] = "cors",
            ["Sec-Fetch-Site"] = "cross-site"
        }
    })
end

return { price = price }
