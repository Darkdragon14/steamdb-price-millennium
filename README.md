# Regional Price History for Millennium

[Français](README.fr.md) · Private preview 0.2.1

See the historical low **for the current Steam store region** next to the purchase options. The card shows the recorded price, the last time it was seen and the discount when available. It compares Steam's current price with that low, and opens the game's SteamDB price history in the default browser. Instant Gaming and Steam purchase controls are left intact.

## Installation

Install **Regional Price History** as one plugin. The archive includes both the Lua client and the store integration. No browser extension, key, Python runtime or additional plugin is required.

1. Extract the `com.darkdragon14.steamdb-price` folder into `Steam/millennium/plugins/` on Windows or `~/.local/share/millennium/plugins/` on Linux. The plugin folder contains `plugin.json`, `backend/` and `.millennium/Dist/`.
2. Restart Steam, enable Regional Price History in Millennium → Plugins and apply changes.
3. Open [Portal 2](https://store.steampowered.com/app/620/) and check the price against your currency on [SteamDB](https://steamdb.info/app/620/#pricehistory).

## Data and privacy

The store currency determines the price region. For USD, the Steam storefront country selects the relevant regional market. The interface language only controls labels. No exchange rate conversion or global price comparison takes place.

Opening a paid app requests its Steam app ID and currency zone from `extension.steamdb.info` through the bundled Lua transport, a port of [BossSloth's Millennium client](https://github.com/BossSloth/Steam-SteamDB-extension). It preserves that client's Origin header and identifies RegionalPriceHistory in its user agent. No Steam account identifiers, tokens, cookies or titles are sent. The plugin does not scrape site pages, poll in the background or store browsing history on disk. Up to 128 results are kept in memory with a one-hour lifetime for successful lookups.

This is an undocumented extension endpoint. A change or refusal may leave just a history link. The recorded price is for the app, not every package. Price differences are suppressed for ambiguous amounts or if Steam's current sale is lower than the record. Free games and unidentified price regions are skipped.

## Development

The checked-in scripts are ready for Millennium 3.7.0. For development only, use Node 22+, Python 3, Lua 5.1 and lua-cjson.

```sh
npm install --no-save --ignore-scripts jsdom@26.1.0
node --test
lua5.1 test/backend.lua
python3 package.py
```

The optional `lua5.1 checks/live.lua` uses curl for one network test on Linux. Store integration tests simulate Millennium and the store DOM. See [third-party notices](THIRD_PARTY_NOTICES.txt). Independent project by Darkdragon14, unaffiliated with Valve, SteamDB or Millennium.
