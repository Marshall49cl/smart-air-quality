import { Device, Zone } from '../models/index.js';
import { ApiError, introuvable } from '../middleware/errors.js';
import { refuser } from '../middleware/auth.js';
import { filtreZones, peutVoirZone } from '../services/access.js';
import { fermerAlertes } from '../services/alerts.js';
import { journaliser } from '../services/audit.js';
import { commanderLed } from '../services/devices.js';

async function verifierZone(id) {
  if (id && !(await Zone.exists({ _id: id }))) throw new ApiError(422, 'UNKNOWN_ZONE', "Cette zone n'existe pas.");
}

export async function lister(req, res) {
  const data = await Device.find(filtreZones(req.user)).sort('deviceId').populate('zone', 'name').lean();
  res.json({ data });
}

export async function creer(req, res) {
  await verifierZone(req.valid.body.zone);
  const device = await Device.create(req.valid.body);
  await journaliser(req, 'DEVICE_CREATED', device.deviceId);
  res.status(201).json(device);
}

export async function modifier(req, res) {
  await verifierZone(req.valid.body.zone);
  const actuel = await Device.findById(req.valid.params.id);
  if (!actuel) throw introuvable('ESP32');
  const ancienneZone = String(actuel.zone);
  const device = await Device.findByIdAndUpdate(actuel._id, req.valid.body, { returnDocument: 'after' });
  if (!device) throw introuvable('ESP32');
  // Changement de zone : les alertes et la dernière mesure de l'ancienne zone ne comptent plus
  if (String(device.zone) !== ancienneZone) {
    await fermerAlertes({ deviceId: device.deviceId });
    await Device.updateOne({ _id: device._id }, { $unset: { last: 1 } });
  }
  await journaliser(req, 'DEVICE_UPDATED', device.deviceId, req.valid.body);
  res.json(device);
}

export async function supprimer(req, res) {
  const device = await Device.findByIdAndDelete(req.valid.params.id);
  if (!device) throw introuvable('ESP32');
  await fermerAlertes({ deviceId: device.deviceId });
  await journaliser(req, 'DEVICE_DELETED', device.deviceId);
  res.status(204).end();
}

export async function commander(req, res) {
  const device = await Device.findById(req.valid.params.id);
  if (!device) throw introuvable('ESP32');
  if (!peutVoirZone(req.user, device.zone)) await refuser(req, "Cet ESP32 ne t'est pas attribué.");
  const commande = await commanderLed(device, req.user, req.valid.body);
  await journaliser(req, 'COMMAND_SENT', device.deviceId, req.valid.body);
  res.status(202).json(commande); // 202 : envoyée, l'ESP32 doit encore confirmer
}
