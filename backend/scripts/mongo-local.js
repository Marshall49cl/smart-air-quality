// Plan B : une vraie base MongoDB sur ce PC, si Atlas ou Internet ne marche pas.
// Les données restent dans backend/.mongo-local. Dans .env : MONGODB_URI=mongodb://127.0.0.1:27018/smart_air
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { MongoMemoryServer } from 'mongodb-memory-server-core';

const dbPath = fileURLToPath(new URL('../.mongo-local', import.meta.url));
mkdirSync(dbPath, { recursive: true });
const serveur = await MongoMemoryServer.create({
  instance: { port: 27018, ip: '127.0.0.1', dbPath, storageEngine: 'wiredTiger' },
  binary: { version: '8.0.4' },
});
console.log(`MongoDB local prêt : ${serveur.getUri()} (Ctrl+C pour arrêter)`);
process.on('SIGINT', async () => {
  await serveur.stop({ doCleanup: false });
  process.exit(0);
});
