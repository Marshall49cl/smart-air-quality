import { User } from '../models/index.js';
import { ApiError } from '../middleware/errors.js';
import { creerJeton } from '../services/auth.js';
import { journaliser } from '../services/audit.js';

export async function connexion(req, res) {
  const { email, password } = req.valid.body;
  const user = await User.findOne({ email }).select('+passwordHash');
  const correct = user && user.isActive && (await user.verifierMotDePasse(password));
  if (!correct) {
    await journaliser(req, 'LOGIN_FAILED', email, null, user);
    // Même message dans tous les cas : on ne dit pas si l'email existe
    throw new ApiError(401, 'BAD_CREDENTIALS', 'Email ou mot de passe incorrect.');
  }
  await journaliser(req, 'LOGIN_SUCCESS', email, null, user);
  res.json({ token: creerJeton(user), user: profil(user) });
}

const profil = (u) => ({
  _id: u._id,
  name: u.name,
  email: u.email,
  role: u.role,
  zones: u.zones,
  preferences: u.preferences,
});

export const moi = (req, res) => res.json(profil(req.user));

export async function modifierMoi(req, res) {
  const { name, preferences, currentPassword, newPassword } = req.valid.body;
  const user = await User.findById(req.user.id).select('+passwordHash');
  if (newPassword) {
    if (!(await user.verifierMotDePasse(currentPassword))) {
      throw new ApiError(422, 'BAD_PASSWORD', 'Mot de passe actuel incorrect.');
    }
    user.passwordHash = await User.hacher(newPassword);
  }
  if (name) user.name = name;
  for (const [cle, valeur] of Object.entries(preferences ?? {})) user.preferences[cle] = valeur;
  await user.save();
  if (newPassword) await journaliser(req, 'PASSWORD_CHANGED', user.email);
  res.json(profil(user));
}
