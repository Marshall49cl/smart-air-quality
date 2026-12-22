// Point de départ du serveur : base de données → API → temps réel → MQTT
import http from 'node:http';
import { app } from './src/app.js';
import { connecterBase, fermerBase } from './src/config/db.js';
import { env } from './src/config/env.js';
import { arreterMqtt, demarrerMqtt } from './src/mqtt/client.js';
import { surveiller } from './src/services/devices.js';
import { demarrerTempsReel } from './src/services/realtime.js';

try {
  await connecterBase(env.MONGODB_URI);
  console.log('MongoDB connecté');
} catch (e) {
  console.error('MongoDB injoignable :', e.message);
  console.error("Vérifie MONGODB_URI dans .env, et l'adresse IP autorisée dans Atlas.");
  process.exit(1);
}

const serveur = http.createServer(app);
const io = demarrerTempsReel(serveur, env.origines);
demarrerMqtt();

serveur.listen(env.PORT, () => console.log(`API prête : http://localhost:${env.PORT}/api`));
const ronde = setInterval(() => surveiller().catch((e) => console.error('Ronde :', e.message)), 5000);

async function arreter() {
  clearInterval(ronde);
  await io.close();
  await arreterMqtt();
  await fermerBase();
  process.exit(0);
}
process.on('SIGINT', arreter);
process.on('SIGTERM', arreter);
