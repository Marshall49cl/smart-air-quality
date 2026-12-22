import { Alert, Device, Measurement, User, Zone } from '../models/index.js';
import { ApiError, introuvable } from '../middleware/errors.js';
import { refuser } from '../middleware/auth.js';
import { filtreZones, peutVoirZone } from '../services/access.js';
import { conseils } from '../services/airQuality.js';
import { journaliser } from '../services/audit.js';

// Ajoute à chaque zone ses ESP32, sa dernière mesure et ses conseils
async function completer(zones) {
  const devices = await Device.find({ zone: { $in: zones.map((z) => z._id) } }).sort('deviceId').lean();
  return zones.map((zone) => {
    const siens = devices.filter((d) => d.zone.equals(zone._id));
    // Plusieurs ESP32 dans la zone : on retient le pire de ceux qui sont en ligne
    const mesures = siens.filter((d) => d.isOnline && d.last).map((d) => d.last);
    const current = mesures.sort((a, b) => b.index - a.index)[0] ?? null;
    return { ...zone, devices: siens, current, advice: conseils(current, zone.thresholds) };
  });
}

export async function lister(req, res) {
  const zones = await Zone.find(filtreZones(req.user, '_id')).sort('name').lean();
  res.json({ data: await completer(zones) });
}

export async function lire(req, res) {
  const { id } = req.valid.params;
  if (!peutVoirZone(req.user, id)) await refuser(req, "Cette zone ne t'est pas attribuée.");
  const zone = await Zone.findById(id).lean();
  if (!zone) throw introuvable('Zone');
  res.json((await completer([zone]))[0]);
}

export async function creer(req, res) {
  const zone = await Zone.create(req.valid.body);
  await journaliser(req, 'ZONE_CREATED', zone.name);
  res.status(201).json(zone);
}

export async function modifier(req, res) {
  const zone = await Zone.findByIdAndUpdate(req.valid.params.id, req.valid.body, {
    returnDocument: 'after',
    runValidators: true,
  });
  if (!zone) throw introuvable('Zone');
  await journaliser(req, 'ZONE_UPDATED', zone.name, req.valid.body);
  res.json(zone);
}

export async function supprimer(req, res) {
  const { id } = req.valid.params;
  if (await Device.exists({ zone: id })) {
    throw new ApiError(409, 'ZONE_IN_USE', "Déplace ou supprime d'abord les ESP32 de cette zone.");
  }
  const zone = await Zone.findByIdAndDelete(id);
  if (!zone) throw introuvable('Zone');
  await Promise.all([
    User.updateMany({ zones: id }, { $pull: { zones: id } }),
    Alert.deleteMany({ zone: id }),
    Measurement.deleteMany({ 'meta.zone': zone._id }),
  ]);
  await journaliser(req, 'ZONE_DELETED', zone.name);
  res.status(204).end();
}
