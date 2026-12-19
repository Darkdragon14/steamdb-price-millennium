-- Exercise the actual Lua transport using curl in place of Millennium's HTTP module.
package.path = "backend/?.lua;" .. package.path
local json = require('cjson')
package.loaded.json = json
package.loaded.millennium = { ready = function() end }
package.loaded.logger = { info = print }
local function quote(text)
    assert(not text:find("['%c]"))
    return "'" .. text .. "'"
end
package.loaded.http = {get = function(url, opts)
    assert(url == 'https://extension.steamdb.info/api/ExtensionAppPrice/?appid=620&currency=CHF')
    local cmd = 'curl -sS --max-time 7 -w "\\n%{http_code}" '
    for k, v in pairs(opts.headers) do cmd = cmd .. '-H ' .. quote(k .. ': ' .. v) .. ' ' end
    local pipe = assert(io.popen(cmd .. quote(url)))
    local payload = pipe:read('*a')
    pipe:close()
    local body, status = payload:match('^(.*)\n(%d%d%d)$')
    print('Provider response', status)
    return {body=body, status=tonumber(status)}
end}
local result = json.decode(require('main').GetRegionalLow('620:CHF'))
assert(result.success and result.region == 'CHF' and result.data.p:find('CHF'))
print('Record', result.data.p, result.data.d, result.data.t)
