// Toutes les erreurs de l'API ont la même forme : { error: { code, message, details } }
export class ApiError extends Error {
  constructor(status, code, message, details) {
    super(message);
    Object.assign(this, { status, code, details });
  }
}

export const introuvable = (quoi) => new ApiError(404, 'NOT_FOUND', `${quoi} introuvable.`);

export function routeInconnue(req, res, next) {
  next(new ApiError(404, 'NOT_FOUND', "Cette adresse n'existe pas."));
}

// Express reconnaît un gestionnaire d'erreurs à ses 4 paramètres
export function gererErreurs(err, req, res, next) {
  if (res.headersSent) return next(err);
  let e = err;
  if (err.code === 11000) e = new ApiError(409, 'DUPLICATE', 'Cette valeur existe déjà.', Object.keys(err.keyPattern ?? {}));
  else if (err.type === 'entity.parse.failed') e = new ApiError(400, 'INVALID_JSON', 'JSON invalide.');
  else if (err.type === 'entity.too.large') e = new ApiError(413, 'TOO_LARGE', 'Requête trop grosse.');

  if (!(e instanceof ApiError)) {
    console.error(err); // le détail reste dans le serveur, jamais envoyé au client
    e = new ApiError(500, 'SERVER_ERROR', 'Erreur interne du serveur.');
  }
  res.status(e.status).json({ error: { code: e.code, message: e.message, details: e.details } });
}
