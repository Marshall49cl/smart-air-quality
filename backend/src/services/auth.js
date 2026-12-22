import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/index.js';

export const creerJeton = (user) =>
  jwt.sign({}, env.JWT_SECRET, { subject: user.id, expiresIn: env.JWT_EXPIRES_IN, algorithm: 'HS256' });

// On relit l'utilisateur dans la base à chaque fois : un compte désactivé
// ou un rôle changé prend effet tout de suite, sans attendre la fin du jeton.
export async function utilisateurDepuisJeton(jeton) {
  let contenu;
  try {
    contenu = jwt.verify(jeton, env.JWT_SECRET, { algorithms: ['HS256'] });
  } catch {
    return null;
  }
  return User.findOne({ _id: contenu.sub, isActive: true });
}
