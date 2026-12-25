# Smart Air : surveillance de la qualité de l'air

Projet IoT, sujet 14 (Smart Air Quality Monitoring), équipe A.

| Membre | Compte GitHub | Rôle |
|---|---|---|
| BAYSSER Yassine | [Marshall49cl](https://github.com/Marshall49cl) | Serveur, base de données, site React, documentation |
| FARES Bilal | [BILAL-FARES](https://github.com/BILAL-FARES) | Programme de la carte ESP32, montage, boîtier, photos |

Des cartes ESP32 envoient la température, l'humidité, le CO₂ et les particules PM2.5 de plusieurs zones. Le site affiche la qualité de l'air, se met à jour toutes les 5 secondes, classe les zones, donne des conseils d'aération et commande la LED de chaque carte.

```
ESP32 ──MQTT──► Mosquitto ──MQTT──► Node.js / Express ──► MongoDB
  ▲                                      │
  └────────── commande LED ◄─────────────┤
                                         └──API REST──► React
```

## Installation

Il faut Node.js 20 ou plus et [Mosquitto](https://mosquitto.org/download/).

1. Installer les bibliothèques :
   ```
   npm --prefix backend install
   npm --prefix frontend install
   ```
2. Copier `backend/.env.example` en `backend/.env` et remplir chaque ligne vide.
3. Créer les deux comptes du broker, avec les mêmes mots de passe que dans `.env` :
   ```
   cd broker
   mkdir data
   mosquitto_passwd -c passwords backend
   mosquitto_passwd passwords esp32
   ```
4. Démarrer la base (voir plus bas), puis créer le premier administrateur :
   ```
   npm --prefix backend run seed
   ```
   `seed:demo` à la place de `seed` ajoute 3 zones, 3 cartes, un utilisateur et 48 h de mesures simulées.

## Lancement

Sous Windows, double-cliquer sur `demarrer.cmd` : il ouvre la base locale, le broker, le serveur, le faux ESP32 et le site. Ou à la main, chacun dans son terminal :

| Dossier | Commande | Rôle |
|---|---|---|
| `backend` | `npm run mongo:local` | Base MongoDB sur ce PC (inutile avec Atlas) |
| `broker` | `mosquitto -c mosquitto.conf -v` | Broker MQTT |
| `backend` | `npm start` | Serveur, http://localhost:4000/api |
| `backend` | `npm run faux-esp32` | Imite 3 cartes (touches `1`, `2`, `3` : polluer une zone peu à peu) |
| `frontend` | `npm run dev` | Site, http://localhost:5173 |

Avec une vraie carte `esp32-01`, lancer le simulateur pour les autres seulement : `npm run faux-esp32 -- esp32-02 esp32-03`.

Pour ouvrir le site depuis un téléphone sur le même Wi-Fi : `npm run dev -- --host`, puis l'adresse « Network » affichée.

### Base MongoDB : Atlas ou locale

- **Atlas** : mettre l'adresse du cluster dans `MONGODB_URI`. L'adresse IP du PC doit être autorisée dans Atlas (Network Access), et elle change selon le Wi-Fi.
- **Locale** : `npm run mongo:local`, avec `MONGODB_URI=mongodb://127.0.0.1:27018/smart_air`. Le premier lancement télécharge MongoDB (740 Mo).

## Tests

```
npm --prefix backend test
```

15 tests, avec une vraie base, un vrai broker et un faux ESP32 : connexion, droits, mesures, alertes, commande de LED, coupure de la carte. Si Mosquitto n'est pas dans `C:/Program Files/mosquitto`, indiquer son dossier dans la variable `MOSQUITTO_DIR`.

## Organisation

| Dossier | Contenu |
|---|---|
| `esp32/` | Code de la carte |
| `backend/` | API, règles métier, MQTT, sécurité |
| `frontend/` | Site React |
| `database/` | Script `seed.js`, collections, index, choix de modélisation |
| `broker/` | Configuration de Mosquitto et droits de chaque compte |
| `documentation/` | [Messages MQTT](documentation/contrat-mqtt.md), collection Postman, rapports, diagrammes |

## Sécurité

- Mots de passe hachés avec bcrypt (12 tours). La bibliothèque utilisée est `bcryptjs`, la version JavaScript du même algorithme.
- Jeton JWT valable 2 h. L'utilisateur est relu dans la base à chaque requête : un compte désactivé est bloqué tout de suite.
- Rôle et zones vérifiés par le serveur pour chaque demande. Les refus sont écrits dans le journal d'audit.
- Toutes les entrées, API et MQTT, passent par un schéma `zod`. 10 connexions ratées en 15 minutes bloquent les suivantes.
- Deux comptes MQTT, `backend` et `esp32`, avec des droits différents (`broker/acl`).
- Secrets dans `.env` et `broker/passwords`, jamais dans Git.

## Limites

- MQTT circule sans chiffrement sur le réseau local. Pour passer par Internet, il faut un broker TLS (`mqtts://`, port 8883).
- L'indice de qualité de l'air est pédagogique. Ses seuils se règlent par zone et ne remplacent pas un indice officiel.
- Le jeton est gardé dans `sessionStorage` : il disparaît avec l'onglet, mais un script malveillant dans la page pourrait le lire. Un cookie `httpOnly` serait plus sûr.
