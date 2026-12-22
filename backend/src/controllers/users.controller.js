import { User, Zone } from '../models/index.js';
import { ApiError, introuvable } from '../middleware/errors.js';
import { journaliser } from '../services/audit.js';
import { paginer } from '../services/pagination.js';
import { deconnecterUtilisateur } from '../services/realtime.js';

const visible = (user) => {
  const { passwordHash, __v, ...reste } = user.toObject();
  return reste;
};

async function verifierZones(zones) {
  if (zones?.length && (await Zone.countDocuments({ _id: { $in: zones } })) !== new Set(zones).size) {
    throw new ApiError(422, 'UNKNOWN_ZONE', "Une des zones n'existe pas.");
  }
}

export async function lister(req, res) {
  res.json(await paginer(User, {}, req.valid.query, { sort: { createdAt: -1 } }));
}

export async function creer(req, res) {
  const { password, ...infos } = req.valid.body;
  await verifierZones(infos.zones);
  const user = await User.create({ ...infos, passwordHash: await User.hacher(password) });
  await journaliser(req, 'USER_CREATED', user.email, { role: user.role });
  res.status(201).json(visible(user));
}

export async function modifier(req, res) {
  const { id } = req.valid.params;
  const { password, ...infos } = req.valid.body;
  // L'admin ne peut pas se bloquer lui-même : il reste toujours au moins un admin actif
  if (req.user.id === id && (infos.role === 'USER' || infos.isActive === false)) {
    throw new ApiError(409, 'SELF_LOCKOUT', 'Tu ne peux pas retirer tes propres droits.');
  }
  await verifierZones(infos.zones);
  if (password) infos.passwordHash = await User.hacher(password);
  const user = await User.findByIdAndUpdate(id, infos, { returnDocument: 'after', runValidators: true });
  if (!user) throw introuvable('Utilisateur');
  deconnecterUtilisateur(id);
  await journaliser(req, 'USER_UPDATED', user.email, { fields: Object.keys(req.valid.body) });
  res.json(visible(user));
}

export async function supprimer(req, res) {
  const { id } = req.valid.params;
  if (req.user.id === id) throw new ApiError(409, 'SELF_LOCKOUT', 'Tu ne peux pas supprimer ton propre compte.');
  const user = await User.findByIdAndDelete(id);
  if (!user) throw introuvable('Utilisateur');
  deconnecterUtilisateur(id);
  await journaliser(req, 'USER_DELETED', user.email);
  res.status(204).end();
}
