// Qui a le droit de voir quelle zone ? Tout passe par ces fonctions.

export const estAdmin = (user) => user.role === 'ADMIN';

export const peutVoirZone = (user, zoneId) =>
  Boolean(zoneId) && (estAdmin(user) || user.zones.some((z) => z.equals(zoneId)));

// Morceau de filtre MongoDB : rien pour l'ADMIN, ses zones pour l'USER
export const filtreZones = (user, champ = 'zone') =>
  estAdmin(user) ? {} : { [champ]: { $in: [...user.zones] } };
