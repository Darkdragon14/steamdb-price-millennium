# Regional Price History for Millennium

[Français](README.fr.md) · Private preview 0.1.0

See the historical low **for the current Steam store region** next to the purchase options. The card shows the recorded price, the last time it was seen and the discount when available. It compares Steam's current price with that low, and opens the game's SteamDB price history in the default browser. Instant Gaming and Steam purchase controls are left intact.

## Installation

1. In Millennium → Plugins, install [Extendium](https://steambrew.app/plugin/788ed8554492) (ID `788ed8554492`, version 2 or later), enable it and restart Steam when prompted.
2. Open the puzzle icon in Steam → Manage extensions → Install extension. Install [SteamDB](https://chromewebstore.google.com/detail/steamdb/kdbmhfkmnlmbkgbabkdealhhbfhlmmon) **inside Steam**. Leave the lowest recorded price option enabled. You can disable unrelated SteamDB features.
3. Extract the packaged `com.darkdragon14.steamdb-price` folder under `Steam/millennium/plugins/` on Windows or `~/.local/share/millennium/plugins/` on Linux. The plugin folder must contain `plugin.json` and `.millennium/Dist/` directly. Restart Steam, enable **Regional Price History** under Millennium → Plugins and apply.
4. Open a paid store page, for example [Portal 2](https://store.steampowered.com/app/620/). Compare the card with the same currency on [SteamDB](https://steamdb.info/app/620/#pricehistory). Disable the plugin to restore the original SteamDB card.

## How it works

This is a companion to SteamDB. The official extension supplies the price. This plugin reads the existing store widget locally, without fetching SteamDB pages or calling private APIs. It has no backend, credentials, telemetry or persistent storage. SteamDB and Extendium have their own permissions and network behavior.

Steam store currency determines the price zone. For USD we also use the store country to distinguish CIS, LATAM, MENA and South Asia. Interface language affects labels only. No cross-country search or conversion is performed. The price belongs to the app, not every package or deluxe edition. Only the first historical price is retained when SteamDB also lists a two-year low.

No amount is fabricated when a widget is missing. After six seconds a link is shown instead. Check Extendium and SteamDB, then reload the page. Unknown widget formats are left alone. Price differences are omitted if parsing is uncertain, no current price is present or Steam's latest sale undercuts the record. Free apps and unknown price zones are skipped.

## Development

The readable scripts under `.millennium/Dist` are the runtime sources. No compilation or production dependencies are needed. Target is Millennium 3.7.0 with the plugin.json loader. Use Node 22+ and Python 3 for tests and packaging.

```sh
npm install --no-save --ignore-scripts jsdom@26.1.0
node --test
python package.py
```

DOM tests use fixtures, not live Steam accounts. Check [the source of the official widget](https://github.com/SteamDatabase/BrowserExtension/blob/master/scripts/store/app.js) if SteamDB changes its markup. See [third-party notices](THIRD_PARTY_NOTICES.txt). Independent project by Darkdragon14, unaffiliated with Valve, SteamDB or Millennium.
