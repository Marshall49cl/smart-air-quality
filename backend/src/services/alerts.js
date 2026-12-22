import { Alert } from '../models/index.js';
import { redevenuNormal, trouverDepassements } from './airQuality.js';
import { diffuser } from './realtime.js';

// Crée une alerte, ou met à jour celle qui existe déjà pour le même problème
async function signaler(probleme, zoneName) {
  const { deviceId, metric, message, value, threshold } = probleme;
  let alerte = await Alert.findOne({ deviceId, metric, isActive: true });
  const nouvelle = !alerte;
  const plusGrave = alerte?.severity === 'WARNING' && probleme.severity === 'CRITICAL';

  if (nouvelle) {
    alerte = await Alert.create(probleme);
  } else {
    alerte.set({ message, value, threshold });
    // Le problème s'aggrave : il faut le revoir, même si quelqu'un s'en occupait
    if (plusGrave) alerte.set({ severity: 'CRITICAL', status: 'OPEN', acknowledgedAt: null, acknowledgedBy: null });
    await alerte.save();
  }
  // On prévient le site seulement s'il y a du nouveau
  if (nouvelle || plusGrave) diffuser(alerte.zone, 'alert', { ...alerte.toObject(), zoneName });
}

export async function fermerAlertes(filtre) {
  const alertes = await Alert.find({ ...filtre, isActive: true });
  for (const alerte of alertes) {
    alerte.set({ isActive: false, status: 'CLOSED', closedAt: new Date() });
    await alerte.save();
    diffuser(alerte.zone, 'alert', alerte);
  }
}

// Appelée à chaque mesure : ouvre les alertes nécessaires et ferme les autres
export async function verifierSeuils(deviceId, zone, mesure) {
  for (const depassement of trouverDepassements(mesure, zone.thresholds)) {
    await signaler({ ...depassement, type: 'THRESHOLD', zone: zone._id, deviceId }, zone.name);
  }
  for (const metric of ['co2', 'pm25', 'temperature', 'humidity']) {
    if (redevenuNormal(metric, mesure, zone.thresholds)) await fermerAlertes({ deviceId, metric });
  }
}

export function alerteHorsLigne(device) {
  return signaler({
    type: 'OFFLINE',
    metric: 'connection',
    severity: 'CRITICAL',
    zone: device.zone,
    deviceId: device.deviceId,
    message: `${device.name} ne répond plus.`,
  });
}
