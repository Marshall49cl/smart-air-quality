// npm run seed       → crée le premier ADMIN (seule façon d'en créer un sans être déjà ADMIN)
// npm run seed:demo  → ajoute aussi des zones, des ESP32, un USER et 48 h de mesures simulées
import { connecterBase, fermerBase } from '../backend/src/config/db.js';
import { env } from '../backend/src/config/env.js';
import { Device, Measurement, User, Zone } from '../backend/src/models/index.js';
import { creerUtilisateur } from '../backend/src/routes/schemas.js';
import { simuler } from '../backend/src/services/simulation.js';
import { calculerIndice } from '../backend/src/services/airQuality.js';

async function creerCompte(prefixe, name, role, zones = []) {
  const email = process.env[`${prefixe}_EMAIL`];
  const password = process.env[`${prefixe}_PASSWORD`];
  const r = creerUtilisateur.safeParse({ name, email, password, role });
  if (!r.success) {
    throw new Error(`Remplis ${prefixe}_EMAIL et ${prefixe}_PASSWORD (8 caractères minimum) dans backend/.env`);
  }
  if (await User.exists({ email: r.data.email })) return console.log(`${role} ${r.data.email} existe déjà.`);
  await User.create({ name, role, zones, email: r.data.email, passwordHash: await User.hacher(password) });
  console.log(`${role} ${r.data.email} créé.`);
}

const DEMO = [
  { zone: 'Salle A', description: 'Salle de cours, 40 places', deviceId: 'esp32-01', name: 'ESP32 Salle A' },
  { zone: 'Laboratoire', description: 'Salle de TP', deviceId: 'esp32-02', name: 'ESP32 Laboratoire' },
  { zone: 'Couloir', description: 'Couloir du département', deviceId: 'esp32-03', name: 'ESP32 Couloir' },
];

async function creerDemo() {
  const zones = [];
  for (const d of DEMO) {
    const zone =
      (await Zone.findOne({ name: d.zone })) ?? (await Zone.create({ name: d.zone, description: d.description }));
    zones.push(zone);
    if (!(await Device.exists({ deviceId: d.deviceId }))) {
      await Device.create({ deviceId: d.deviceId, name: d.name, zone: zone._id });
    }
    if (await Measurement.exists({ 'meta.zone': zone._id })) continue;

    const mesures = [];
    const maintenant = Date.now();
    for (let t = maintenant - 48 * 3600 * 1000; t < maintenant; t += 5 * 60 * 1000) {
      const valeurs = simuler(d.deviceId, new Date(t));
      mesures.push({
        timestamp: new Date(t),
        meta: { deviceId: d.deviceId, zone: zone._id },
        source: 'simulated',
        ...valeurs,
        ...calculerIndice(valeurs, zone.thresholds),
      });
    }
    await Measurement.insertMany(mesures);
    console.log(`${d.zone} : ${mesures.length} mesures simulées.`);
  }
  // Le USER de démo voit seulement les deux premières zones
  await creerCompte('SEED_USER', 'Étudiant Démo', 'USER', [zones[0]._id, zones[1]._id]);
}

try {
  await connecterBase(env.MONGODB_URI);
  await creerCompte('SEED_ADMIN', process.env.SEED_ADMIN_NAME || 'Administrateur', 'ADMIN');
  if (process.argv.includes('--demo')) await creerDemo();
} catch (e) {
  console.error('Échec :', e.message);
  process.exitCode = 1;
} finally {
  await fermerBase();
}
