-- Regional Price History. Adapted from SteamDB BrowserExtension (see THIRD_PARTY_NOTICES.txt).
local millennium = require("millennium")
local transport = require("transport")
local json = require("json")
local logger = require("logger")
local supported = {}
for code in string.gmatch([[
  USD GBP EUR CHF RUB PLN BRL JPY NOK IDR MYR PHP SGD THB VND KRW UAH MXN
  CAD AUD NZD CNY INR CLP PEN COP ZAR HKD TWD SAR AED ILS KZT KWD QAR CRC
  UYU USD-CIS USD-SASIA USD-LATAM USD-MENA CNY-XC
]], "%S+") do supported[code] = true end

local cache, blockedUntil = {}, 0
local empty = '{"success":false}'

local function remember(key, body, ttl)
    local count, oldest, now = 0, nil, os.time()
    for k, entry in pairs(cache) do
        if entry.untilTime <= now then
            cache[k] = nil
        else
            count = count + 1
            if not oldest or entry.untilTime < cache[oldest].untilTime then oldest = k end
        end
    end
    if count >= 128 then cache[oldest] = nil end
    cache[key] = { body = body, untilTime = now + ttl }
    return body
end

-- Millennium resolves RPC entry points by name in the plugin's global Lua environment.
function GetRegionalLow(key)
    if type(key) ~= "string" or #key > 20 then return empty end
    local app, region = key:match("^([1-9]%d*):([A-Z%-]+)$")
    if not supported[region] or tonumber(app) > 4294967295 then return empty end
    local now = os.time()
    local entry = cache[key]
    if entry and entry.untilTime > now then return entry.body end
    if now < blockedUntil then return empty end

    local ok, res = pcall(transport.price, app, region)
    if not ok or not res or res.status ~= 200 then
        local status = ok and res and res.status or 0
        if status == 429 or status == 403 then
            local headers = res.headers or {}
            local delay = tonumber(headers["Retry-After"] or headers["retry-after"])
            blockedUntil = now + math.max(60, delay or 600)
        end
        logger:info("Regional price unavailable (HTTP " .. tostring(status) .. ")")
        return remember(key, json.encode({success = false, status = status}), 120)
    end
    if type(res.body) ~= "string" or #res.body > 8192 then return remember(key, empty, 120) end
    local parsed, obj = pcall(json.decode, res.body)
    local data = parsed and type(obj) == "table" and obj.success == true and obj.data
    if type(data) ~= "table" or type(data.p) ~= "string" or #data.p > 80
        or not data.p:find("%d") or data.p:find("[<>%c]") then
        logger:info("Regional price missing from SteamDB response")
        return remember(key, empty, 300)
    end
    if region == "CHF" and not data.p:find("CHF", 1, true) then return remember(key, empty, 300) end
    local clean = { p = data.p }
    if type(data.t) == "number" and data.t > 0 and data.t <= now + 86400 then clean.t = data.t end
    if type(data.d) == "number" and data.d > 0 and data.d <= 100 and data.d % 1 == 0 then
        clean.d = data.d
    end
    return remember(key, json.encode({success = true, region = region, data = clean}), 3600)
end

return {
    on_load = function()
        logger:info("Regional Price History loaded")
        millennium.ready()
    end,
    on_frontend_loaded = function() end,
    on_unload = function() cache = {} end,
    GetRegionalLow = GetRegionalLow
}
