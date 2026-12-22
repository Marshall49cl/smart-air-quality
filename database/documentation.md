# Choix de modélisation

## Imbriquer ou référencer

**Imbriqué** quand les données sont toujours lues ensemble et restent petites :
- les seuils dans la zone, lus à chaque mesure ;
- les préférences dans l'utilisateur ;
- l'état de la LED et la dernière mesure dans la carte. Cette copie évite de chercher dans tout l'historique pour afficher l'accueil. En échange, chaque mesure fait deux écritures.

**Référencé** quand les données vivent séparément ou grandissent sans limite :
- les zones d'un utilisateur, car une zone appartient à plusieurs comptes et peut changer de nom ;
- les mesures, les alertes et les commandes. Imbriquées dans la zone, elles dépasseraient vite la limite de 16 Mo par document : une carte envoie 17 280 mesures par jour.

## Time Series plutôt que collection standard

`measurements` est une collection Time Series (`timeField` : `timestamp`, `metaField` : `meta`). MongoDB regroupe les mesures d'une même source qui se suivent dans le temps. Elles prennent moins de place et une recherche par période lit moins de blocs.

Contrepartie : modifier une mesure est limité. Ce n'est pas gênant ici, car une mesure n'est jamais modifiée.

## Index composé

L'index `{ "meta.zone": 1, timestamp: -1 }` suit la forme de la requête : d'abord l'égalité (la zone), ensuite l'intervalle (la période). Dans l'ordre inverse, MongoDB devrait parcourir les mesures de toutes les zones sur la période.

## Pipelines d'agrégation

Dans `backend/src/controllers/measurements.controller.js` :

- **Historique** : `$match` (zone et période) → `$group` par tranche de temps avec `$dateTrunc` → `$sort` → `$project`. La taille des tranches s'adapte à la période, de 1 minute à 1 jour, pour garder 200 points au maximum environ.
- **Classement des zones** : `$match` → `$group` par zone (indice moyen, pire indice, pourcentage de temps à chaque niveau) → `$sort`.
- **Répartition** : `$match` → `$bucket` avec les bornes 0, 50, 100 et 151, soit bon, moyen et mauvais.

## Durée de conservation

- Mesures : 90 jours (`expireAfterSeconds` de la collection Time Series).
- Journal d'audit : 180 jours (index TTL).
- Alertes et commandes : gardées, car il y en a peu.
