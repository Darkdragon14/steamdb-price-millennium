# Regional Price History pour Millennium

[English](README.md) · Version privée 0.1.0

L’encart affiche le minimum historique SteamDB de la région du magasin, près des options d’achat. Il indique la dernière date connue et la remise quand elles sont disponibles. La mention « Au plus bas » signifie que le jeu est actuellement au prix record. Sinon, l’écart indique le supplément à payer aujourd’hui. Un clic ouvre l’historique SteamDB dans le navigateur par défaut.

## Installation

1. Dans Millennium → Plugins, installe [Extendium](https://steambrew.app/plugin/788ed8554492) version 2 ou plus récente avec l’identifiant `788ed8554492`. Active-le et redémarre Steam si nécessaire.
2. Dans Steam, ouvre l’icône de puzzle → Manage extensions → Install extension. Installe [SteamDB](https://chromewebstore.google.com/detail/steamdb/kdbmhfkmnlmbkgbabkdealhhbfhlmmon) dans **le navigateur de Steam**. L’installation dans Chrome seul ne suffit pas. Laisse activée l’option du prix historique le plus bas. Les autres fonctions de SteamDB sont facultatives.
3. Extrais le dossier `com.darkdragon14.steamdb-price` dans `Steam\millennium\plugins\` sous Windows, ou `~/.local/share/millennium/plugins/` sous Linux. Vérifie que `plugin.json` et `.millennium/Dist/` figurent directement dans ce dossier.
4. Redémarre Steam et active **Regional Price History** dans Millennium → Plugins. Applique les changements et ouvre la fiche d’un jeu payant, par exemple [Portal 2](https://store.steampowered.com/app/620/). Compare le montant avec la ligne de ta devise dans [SteamDB](https://steamdb.info/app/620/#pricehistory).

## Fonctionnement

L’extension officielle SteamDB fournit le prix. Ce plugin lit son encart localement, sans requête réseau supplémentaire ni stockage persistant. Il ne modifie ni le panier, ni la région du compte, ni le plugin Instant Gaming. Désactive Regional Price History pour retrouver l’encart SteamDB d’origine.

La devise vient du magasin Steam, indépendamment de la langue. En Suisse, le record est en CHF. Pour les régions en USD, le pays du magasin distingue les zones tarifaires. Le record concerne la fiche du jeu et peut différer du prix d’une édition spéciale. Le minimum sur deux ans et les prix étrangers sont exclus.

Si le prix manque après six secondes, un lien vers SteamDB reste disponible. Vérifie alors l’option de prix dans SteamDB via Extendium et recharge la fiche. Le calcul de l’écart est omis en cas de montant ambigu ou de promotion plus récente que les données SteamDB. Les jeux gratuits et les régions indéterminées sont ignorés.

Version prévue pour Millennium 3.7.0. Les tests automatisés utilisent des fiches simulées. Le format de l’encart dépend de la version de SteamDB.
