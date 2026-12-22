import { utilisateurDepuisJeton } from '../services/auth.js';
import { journaliser } from '../services/audit.js';
import { ApiError } from './errors.js';

// 401 : on ne sait pas qui tu es
export async function connecte(req, res, next) {
  const [type, jeton] = (req.headers.authorization ?? '').split(' ');
  if (type !== 'Bearer' || !jeton) throw new ApiError(401, 'UNAUTHENTICATED', 'Connexion obligatoire.');
  req.user = await utilisateurDepuisJeton(jeton);
  if (!req.user) throw new ApiError(401, 'INVALID_TOKEN', 'Session expirée ou invalide.');
  next();
}

// 403 : on sait qui tu es, mais tu n'as pas le droit
export async function refuser(req, message = 'Accès interdit.') {
  await journaliser(req, 'ACCESS_DENIED', `${req.method} ${req.originalUrl.split('?')[0]}`);
  throw new ApiError(403, 'FORBIDDEN', message);
}

export async function adminSeulement(req, res, next) {
  if (req.user.role !== 'ADMIN') await refuser(req, 'Réservé aux administrateurs.');
  next();
}
