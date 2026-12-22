import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import mongoose from 'mongoose';
import { adminSeulement, connecte } from '../middleware/auth.js';
import { ApiError } from '../middleware/errors.js';
import { valider } from '../middleware/validate.js';
import { mqttConnecte } from '../mqtt/client.js';
import * as auth from '../controllers/auth.controller.js';
import * as devices from '../controllers/devices.controller.js';
import * as journal from '../controllers/journal.controller.js';
import * as mesures from '../controllers/measurements.controller.js';
import * as users from '../controllers/users.controller.js';
import * as zones from '../controllers/zones.controller.js';
import * as s from './schemas.js';

const tropDeRequetes = (req, res, next) => next(new ApiError(429, 'TOO_MANY_REQUESTS', 'Trop d’essais, réessaie plus tard.'));
// 10 connexions ratées par quart d'heure : bloque la recherche de mot de passe au hasard
const limiteLogin = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, skipSuccessfulRequests: true, handler: tropDeRequetes });
const limiteApi = rateLimit({ windowMs: 60 * 1000, limit: 300, handler: tropDeRequetes });

export const routes = Router();
routes.use(limiteApi);

// --- Public ---
routes.get('/health', (req, res) =>
  res.json({ api: true, database: mongoose.connection.readyState === 1, mqtt: mqttConnecte() }),
);
routes.post('/auth/login', limiteLogin, valider({ body: s.login }), auth.connexion);

// --- À partir d'ici, il faut être connecté ---
routes.use(connecte);
routes.get('/auth/me', auth.moi);
routes.patch('/auth/me', valider({ body: s.profil }), auth.modifierMoi);

routes.get('/zones', zones.lister);
routes.get('/zones/:id', valider({ params: s.params }), zones.lire);
routes.get('/devices', devices.lister);
routes.post('/devices/:id/commands', valider({ params: s.params, body: s.commande }), devices.commander);
routes.get('/measurements', valider({ query: s.historique }), mesures.historique);
routes.get('/stats/ranking', valider({ query: s.classement }), mesures.classement);
routes.get('/alerts', valider({ query: s.alertes }), journal.alertes);
routes.post('/alerts/:id/acknowledgement', valider({ params: s.params }), journal.acquitter);
routes.get('/commands', valider({ query: s.pagination }), journal.commandes);

// --- À partir d'ici, il faut être ADMIN ---
routes.use(adminSeulement);
routes.post('/zones', valider({ body: s.creerZone }), zones.creer);
routes.patch('/zones/:id', valider({ params: s.params, body: s.modifierZone }), zones.modifier);
routes.delete('/zones/:id', valider({ params: s.params }), zones.supprimer);

routes.post('/devices', valider({ body: s.creerDevice }), devices.creer);
routes.patch('/devices/:id', valider({ params: s.params, body: s.modifierDevice }), devices.modifier);
routes.delete('/devices/:id', valider({ params: s.params }), devices.supprimer);

routes.get('/users', valider({ query: s.pagination }), users.lister);
routes.post('/users', valider({ body: s.creerUtilisateur }), users.creer);
routes.patch('/users/:id', valider({ params: s.params, body: s.modifierUtilisateur }), users.modifier);
routes.delete('/users/:id', valider({ params: s.params }), users.supprimer);

routes.get('/audit-logs', valider({ query: s.audit }), journal.audit);
