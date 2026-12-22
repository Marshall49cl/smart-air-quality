# Collections et index

Base `smart_air`, 7 collections. Les schémas sont dans `backend/src/models/`, les index sont créés au démarrage du serveur.

| Collection | Contenu | Liens |
|---|---|---|
| `users` | nom, email, mot de passe haché, rôle, compte actif, préférences | `zones` → `zones` |
| `zones` | nom, description, seuils | |
| `devices` | carte, connexion, LED, copie de la dernière mesure | `zone` → `zones` |
| `measurements` | mesures horodatées (Time Series) | `meta.zone` → `zones` |
| `alerts` | dépassements et cartes hors ligne | `zone` → `zones`, `acknowledgedBy` → `users` |
| `commands` | ordres envoyés aux LED et réponses | `zone` → `zones`, `user` → `users` |
| `auditlogs` | qui a fait quoi, et quand | `user` → `users` |

## Index

| Collection | Index | Sert à |
|---|---|---|
| `users` | `email` unique | se connecter, interdire deux comptes avec le même email |
| `users` | `zones` | retirer une zone supprimée des comptes |
| `zones` | `name` unique | interdire deux zones du même nom |
| `devices` | `deviceId` unique | retrouver la carte à chaque message MQTT |
| `devices` | `zone` | lister les cartes d'une zone |
| `measurements` | `meta.zone` + `timestamp` (décroissant) | historique d'une zone sur une période |
| `alerts` | `zone` + `openedAt` (décroissant) | alertes d'un utilisateur, les plus récentes d'abord |
| `alerts` | `openedAt` (décroissant) | alertes de toutes les zones, pour l'ADMIN |
| `alerts` | `deviceId` + `metric`, unique si `isActive` est vrai | une seule alerte en cours par problème |
| `commands` | `user` + `createdAt` (décroissant) | les commandes d'un utilisateur |
| `commands` | `status` + `createdAt` | trouver les commandes restées sans réponse |
| `auditlogs` | `action` | filtrer le journal |
| `auditlogs` | `createdAt` avec TTL de 180 jours | trier, et effacer les vieilles lignes |
