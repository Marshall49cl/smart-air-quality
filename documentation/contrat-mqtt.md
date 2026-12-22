# Messages MQTT entre l'ESP32 et le serveur

Tous les topics commencent par `kit-esp32/14/A/team14/<deviceId>`, par exemple `kit-esp32/14/A/team14/esp32-01`. Le contenu est toujours du JSON, et `deviceId` doit être le même que dans le topic.

| Topic | Sens | Quand | Retenu |
|---|---|---|---|
| `.../telemetry` | ESP32 → serveur | toutes les 5 secondes | non |
| `.../status` | ESP32 → serveur | à la connexion, et Last Will | oui |
| `.../command` | serveur → ESP32 | quand la LED doit changer | non |
| `.../state` | ESP32 → serveur | à la connexion et après chaque commande | oui |

« Retenu » : le broker garde le dernier message et le donne aux nouveaux abonnés.

## Mesure : `telemetry`

```json
{
  "deviceId": "esp32-01",
  "timestamp": "2026-12-22T17:30:00Z",
  "source": "simulated",
  "temperature": 24.5,
  "humidity": 55,
  "co2": 950,
  "pm25": 18
}
```

- `source` : `real` (capteur) ou `simulated`.
- `timestamp` : heure ISO, obtenue par NTP. Si elle est fausse de plus de 5 minutes, le serveur met sa propre heure.
- Limites acceptées : température -40 à 80, humidité 0 à 100, CO₂ 0 à 10000, PM2.5 0 à 1000. En dehors, le message est ignoré.

## Connexion : `status`

À la connexion, l'ESP32 publie `{"deviceId":"esp32-01","status":"online"}`.

Son **Last Will** est `{"deviceId":"esp32-01","status":"offline"}` sur le même topic, retenu. Le broker le publie tout seul si la carte disparaît. En plus, le serveur déclare hors ligne une carte muette depuis 30 secondes.

## Commande : `command`

```json
{ "commandId": "6b2ab5284deeea9df2592f86", "led": "BLINK" }
```

`led` vaut `ON`, `OFF` ou `BLINK`. La carte vérifie la valeur et ignore tout le reste. En mode automatique, le serveur choisit : bon = `OFF`, moyen = `BLINK`, mauvais = `ON`. Pour redescendre, l'indice doit passer 5 points sous la limite.

Si la carte perd le réseau plus de 30 secondes, elle choisit elle-même l'état de sa LED. À son retour, elle publie son état réel et obéit de nouveau au serveur.

## Réponse : `state`

```json
{ "deviceId": "esp32-01", "led": "BLINK", "commandId": "6b2ab5284deeea9df2592f86" }
```

La carte répond avec l'état **réel** de sa LED et recopie le `commandId` reçu. Sans réponse en 10 secondes, la commande est marquée « Sans réponse ». À la connexion, elle envoie `state` sans `commandId`.

## Comptes du broker

La carte utilise le compte `esp32`, le serveur utilise `backend`. Leurs droits sont dans `broker/acl`.
