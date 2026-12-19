# Regional Price History pour Millennium

[English](README.md) · Version privée 0.2.1

L’encart affiche le minimum historique SteamDB de la région du magasin, près des options d’achat. Il indique la dernière date connue et la remise quand elles sont disponibles. La mention « Au plus bas » signifie que le jeu est actuellement au prix record. Sinon, l’écart indique le supplément à payer aujourd’hui. Un clic ouvre l’historique SteamDB dans le navigateur par défaut.

## Installation

**Un seul plugin Millennium suffit.** Le module de prix et l’affichage sont inclus. Aucune extension de navigateur ni clé API à configurer.

1. Télécharge [com.darkdragon14.steamdb-price-v0.2.1.star](https://github.com/Darkdragon14/steamdb-price-millennium/releases/tag/v0.2.1) depuis la section Releases.
2. Dans Millennium → Plugins → Installer un plugin, sélectionne le fichier `.star`. Active **Regional Price History** et applique les changements.
3. Ouvre une fiche payante, par exemple [Portal 2](https://store.steampowered.com/app/620/). Compare le prix à la ligne de ta devise dans [SteamDB](https://steamdb.info/app/620/#pricehistory).

Si le plugin est déjà installé sous forme de dossier, conserve une seule copie. Pour passer au fichier `.star`, déplace d’abord le dossier `com.darkdragon14.steamdb-price` hors du répertoire des plugins, Steam fermé.

## Fonctionnement

Le plugin utilise la devise du magasin Steam. En Suisse, il affiche le record en CHF même si Steam est en anglais. Pour les régions en dollars américains, le pays du magasin détermine la zone tarifaire. Le record concerne la fiche du jeu et peut différer du prix d’une édition spéciale. Les jeux gratuits et les zones indéterminées sont ignorés.

À l’ouverture d’une fiche, le module Lua demande à `extension.steamdb.info` le prix pour l’identifiant du jeu et la zone tarifaire. Il reprend le format du [client Millennium de BossSloth](https://github.com/BossSloth/Steam-SteamDB-extension), dont il conserve l’en-tête Origin. Il s’identifie comme RegionalPriceHistory dans le champ User-Agent. Il n’envoie ni identifiant de compte Steam, ni cookie, ni jeton. Il conserve jusqu’à 128 réponses en mémoire, une heure pour les résultats valides. Il n’y a pas de collecte en arrière-plan.

Le service utilisé par l’extension SteamDB est non documenté et peut changer. En cas d’indisponibilité, le lien reste accessible sans inventer de prix. L’écart est omis si le montant est ambigu ou si une nouvelle promotion est déjà inférieure au record enregistré. Le panier et le plugin Instant Gaming restent intacts.

Version prévue pour Millennium 3.7.0. Les tests d’interface emploient des fiches simulées. Un test réseau séparé vérifie la réponse suisse sur Portal 2.

## Publication

Indique la même version dans `plugin.json` et `millennium.toml`, puis publie une Release GitHub sur ce commit avec le tag correspondant, par exemple `v0.2.1`. À la publication, GitHub Actions lance les tests, compile et vérifie le plugin avec Starlight, joint le fichier `.star` et contrôle son empreinte SHA-256. Un brouillon ne déclenche aucun envoi. Un fichier différent portant le même nom reste intact.
