import { Alert, AuditLog, Command } from '../models/index.js';
import { ApiError, introuvable } from '../middleware/errors.js';
import { refuser } from '../middleware/auth.js';
import { estAdmin, filtreZones, peutVoirZone } from '../services/access.js';
import { journaliser } from '../services/audit.js';
import { paginer } from '../services/pagination.js';
import { diffuser } from '../services/realtime.js';

export async function alertes(req, res) {
  const { status, zone, ...page } = req.valid.query;
  if (zone && !peutVoirZone(req.user, zone)) await refuser(req, "Cette zone ne t'est pas attribuée.");
  const filtre = { ...filtreZones(req.user), ...(zone && { zone }), ...(status && { status }) };
  res.json(
    await paginer(Alert, filtre, page, {
      sort: { openedAt: -1 },
      populate: [{ path: 'zone', select: 'name' }, { path: 'acknowledgedBy', select: 'name' }],
    }),
  );
}

// Acquitter = « j'ai vu l'alerte, je m'en occupe »
export async function acquitter(req, res) {
  const alerte = await Alert.findById(req.valid.params.id);
  if (!alerte) throw introuvable('Alerte');
  if (!peutVoirZone(req.user, alerte.zone)) await refuser(req, "Cette alerte ne te concerne pas.");
  const maj = await Alert.findOneAndUpdate(
    { _id: alerte._id, status: 'OPEN' },
    { status: 'ACKNOWLEDGED', acknowledgedAt: new Date(), acknowledgedBy: req.user._id },
    { returnDocument: 'after' },
  );
  if (!maj) throw new ApiError(409, 'NOT_OPEN', "Cette alerte n'est plus ouverte.");
  diffuser(maj.zone, 'alert', maj);
  await journaliser(req, 'ALERT_ACKNOWLEDGED', maj.deviceId, { metric: maj.metric });
  res.json(maj);
}

// L'ADMIN voit toutes les commandes, l'USER seulement les siennes
export async function commandes(req, res) {
  const filtre = estAdmin(req.user) ? {} : { user: req.user._id };
  res.json(
    await paginer(Command, filtre, req.valid.query, {
      sort: { createdAt: -1 },
      populate: [{ path: 'zone', select: 'name' }, { path: 'user', select: 'name' }],
    }),
  );
}

export async function audit(req, res) {
  const { action, ...page } = req.valid.query;
  res.json(await paginer(AuditLog, action ? { action } : {}, page, { sort: { createdAt: -1 } }));
}
