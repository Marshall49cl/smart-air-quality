import { Alert } from '../models/index.js';
import { redevenuNormal, trouverDepassements } from './airQuality.js';

// Crée une alerte, ou met à jour celle qui existe déjà pour le même problème
async function signaler(probleme) {
  const { deviceId, metric, message, value, threshold } = probleme;
  const alerte = await Alert.findOne({ deviceId, metric, isActive: true });
  if (!alerte) {
    await Alert.create(probleme);
    return;
  }
  alerte.set({ message, value, threshold });
  // Le problème s'aggrave : il faut le revoir, même si quelqu'un s'en occupait
  if (alerte.severity === 'WARNING' && probleme.severity === 'CRITICAL') {
    alerte.set({ severity: 'CRITICAL', status: 'OPEN', acknowledgedAt: null, acknowledgedBy: null });
  }
  await alerte.save();
}

export async function fermerAlertes(filtre) {
  await Alert.updateMany({ ...filtre, isActive: true }, { isActive: false, status: 'CLOSED', closedAt: new Date() });
}

// Appelée à chaque mesure : ouvre les alertes nécessaires et ferme les autres
export async function verifierSeuils(deviceId, zone, mesure) {
  for (const depassement of trouverDepassements(mesure, zone.thresholds)) {
    await signaler({ ...depassement, type: 'THRESHOLD', zone: zone._id, deviceId });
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
