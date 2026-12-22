// Ce que le serveur fait quand une carte ESP32 envoie un message, ou quand on lui en envoie un.
import { env } from '../config/env.js';
import { ApiError, introuvable } from '../middleware/errors.js';
import { Command, Device, Measurement, Zone } from '../models/index.js';
import { publier } from '../mqtt/client.js';
import { calculerIndice, ledPourNiveau } from './airQuality.js';
import { alerteHorsLigne, fermerAlertes, verifierSeuils } from './alerts.js';
import { diffuser } from './realtime.js';

const CINQ_MINUTES = 5 * 60 * 1000;
const APRES = { returnDocument: 'after' }; // pour recevoir le document déjà modifié

// 1. Une mesure arrive
export async function recevoirMesure(carte, donnees) {
  const zone = await Zone.findById(carte.zone);
  if (!zone) return; // carte sans zone : rien à calculer
  const deviceId = carte.deviceId;

  // Si l'horloge de la carte est fausse, on prend l'heure du serveur
  const maintenant = new Date();
  const heureFausse = Math.abs(maintenant - donnees.timestamp) > CINQ_MINUTES;
  const timestamp = heureFausse ? maintenant : donnees.timestamp;

  // Calculer la note, puis enregistrer
  const { source, temperature, humidity, co2, pm25 } = donnees;
  const { index, level } = calculerIndice(donnees, zone.thresholds);
  const mesure = { timestamp, source, temperature, humidity, co2, pm25, index, level };
  await Measurement.create({ ...mesure, meta: { deviceId, zone: zone._id } });
  await Device.updateOne({ deviceId }, { last: mesure, lastSeenAt: maintenant, isOnline: true });

  // En mode automatique, la LED suit la qualité de l'air
  await Device.updateOne({ deviceId, 'led.mode': 'AUTO' }, { 'led.wanted': ledPourNiveau(level) });

  await fermerAlertes({ deviceId, metric: 'connection' }); // elle parle, donc elle est en ligne
  await verifierSeuils(deviceId, zone, mesure);

  const device = await Device.findOne({ deviceId });
  if (device.led.state !== device.led.wanted) {
    await publier(deviceId, 'command', { commandId: 'auto', led: device.led.wanted });
  }
  diffuser(zone._id, 'device', device);
}

// 2. La carte se connecte ou disparaît (message « Last Will » envoyé par le broker)
export async function changerConnexion({ deviceId }, isOnline) {
  const maj = isOnline ? { isOnline, lastSeenAt: new Date() } : { isOnline };
  const device = await Device.findOneAndUpdate({ deviceId }, maj, APRES);
  if (isOnline) await fermerAlertes({ deviceId, metric: 'connection' });
  else if (device.zone && device.lastSeenAt) await alerteHorsLigne(device);
  diffuser(device.zone, 'device', device);
}

// 3. La carte confirme l'état réel de sa LED
export async function confirmerLed({ deviceId }, { commandId, led }) {
  const device = await Device.findOneAndUpdate({ deviceId }, { 'led.state': led }, APRES);
  diffuser(device.zone, 'device', device);

  if (!commandId || commandId === 'auto') return; // pas une commande d'utilisateur
  const commande = await Command.findOneAndUpdate(
    { _id: commandId, deviceId },
    { status: 'CONFIRMED', confirmedAt: new Date() },
    APRES,
  );
  if (commande) diffuser(device.zone, 'command', commande);
}

// 4. Un utilisateur commande la LED depuis le site
export async function commanderLed(device, user, { mode, led }) {
  if (!device.zone) throw introuvable('Zone de cette carte');
  if (!device.isOnline) throw new ApiError(409, 'DEVICE_OFFLINE', 'Cet ESP32 est hors ligne.');
  const { deviceId, zone } = device;
  const voulu = mode === 'AUTO' ? ledPourNiveau(device.last?.level ?? 'GOOD') : led;

  await Device.updateOne({ deviceId }, { 'led.mode': mode, 'led.wanted': voulu });
  const commande = await Command.create({ deviceId, zone, user: user._id, mode, led: voulu });
  await publier(deviceId, 'command', { commandId: commande.id, led: voulu });
  return commande;
}

// 5. Toutes les 5 secondes : chercher les cartes muettes et les commandes sans réponse
export async function surveiller() {
  const limiteCarte = new Date(Date.now() - env.DEVICE_TIMEOUT_S * 1000);
  const muettes = await Device.find({ isOnline: true, lastSeenAt: { $lt: limiteCarte } });
  for (const device of muettes) await changerConnexion(device, false);

  const limiteCommande = new Date(Date.now() - 10 * 1000);
  const perdues = await Command.find({ status: 'SENT', createdAt: { $lt: limiteCommande } });
  for (const commande of perdues) {
    commande.status = 'TIMEOUT';
    await commande.save();
    diffuser(commande.zone, 'command', commande);
  }
}
