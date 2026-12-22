// Lit le fichier .env et vérifie que tout est bien rempli avant de démarrer.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { z } from 'zod';

const dossierBackend = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
dotenv.config({ path: path.join(dossierBackend, '.env'), quiet: true });

const schema = z.object({
  PORT: z.coerce.number().int().default(4000),
  CLIENT_ORIGIN: z.string().default('http://localhost:5173'),
  MONGODB_URI: z.string().min(1),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET doit faire au moins 32 caractères'),
  JWT_EXPIRES_IN: z.string().default('2h'),
  MQTT_URL: z.string().min(1),
  MQTT_USERNAME: z.string().min(1),
  MQTT_PASSWORD: z.string().min(1),
  MQTT_PREFIX: z.string().regex(/^kit-esp32\/\d{2}\/[AB]\/[\w-]+$/, 'Préfixe attendu : kit-esp32/14/A/equipe'),
  DEVICE_TIMEOUT_S: z.coerce.number().int().min(5).default(30),
});

const resultat = schema.safeParse(process.env);
if (!resultat.success) {
  console.error('Configuration incomplète. Vérifie le fichier backend/.env :');
  for (const e of resultat.error.issues) console.error(` - ${e.path.join('.')} : ${e.message}`);
  process.exit(1);
}

export const env = {
  ...resultat.data,
  origines: resultat.data.CLIENT_ORIGIN.split(',').map((o) => o.trim()),
};
