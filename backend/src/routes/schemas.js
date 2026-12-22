// Ce que l'API accepte. Tout ce qui n'est pas décrit ici est refusé.
import { z } from 'zod';

const id = z.string().regex(/^[a-f\d]{24}$/i, 'Identifiant invalide');
const nom = z.string().trim().min(2).max(60);
const email = z.string().trim().toLowerCase().max(120).pipe(z.email('Email invalide'));
// 72 octets : au-delà, bcrypt ignore la suite du mot de passe
const motDePasse = z
  .string()
  .min(8, '8 caractères minimum')
  .refine((m) => Buffer.byteLength(m) <= 72, 'Mot de passe trop long');

const pasVide = (o) => Object.keys(o).length > 0;
const page = {
  page: z.coerce.number().int().min(1).max(10000).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
};

export const params = z.object({ id });
export const pagination = z.strictObject(page);

export const login = z.strictObject({ email, password: z.string().min(1).max(200) });

export const profil = z
  .strictObject({
    name: nom.optional(),
    preferences: z
      .strictObject({
        theme: z.enum(['light', 'dark']),
        defaultPeriod: z.enum(['1h', '24h', '7d', '30d']),
        notifications: z.enum(['ALL', 'CRITICAL', 'NONE']),
      })
      .partial()
      .optional(),
    currentPassword: z.string().max(200).optional(),
    newPassword: motDePasse.optional(),
  })
  .refine(pasVide, 'Rien à modifier')
  .refine((d) => !d.newPassword || d.currentPassword, {
    path: ['currentPassword'],
    message: 'Mot de passe actuel obligatoire',
  });

const utilisateur = {
  name: nom,
  email,
  password: motDePasse,
  role: z.enum(['ADMIN', 'USER']),
  isActive: z.boolean(),
  zones: z.array(id).max(100),
};
export const creerUtilisateur = z.strictObject({
  ...utilisateur,
  role: utilisateur.role.default('USER'),
  isActive: utilisateur.isActive.default(true),
  zones: utilisateur.zones.default([]),
});
export const modifierUtilisateur = z.strictObject(utilisateur).partial().refine(pasVide, 'Rien à modifier');

const seuil = (max) =>
  z
    .strictObject({ warn: z.number().positive().max(max), crit: z.number().positive().max(max) })
    .refine((s) => s.warn < s.crit, 'Le seuil moyen doit être plus petit que le seuil mauvais');
const plage = (bas, haut) =>
  z
    .strictObject({ min: z.number().min(bas).max(haut), max: z.number().min(bas).max(haut) })
    .refine((p) => p.min < p.max, 'Le minimum doit être plus petit que le maximum');

const zone = {
  name: nom,
  description: z.string().trim().max(200),
  thresholds: z.strictObject({
    co2: seuil(10000),
    pm25: seuil(1000),
    temperature: plage(-40, 80),
    humidity: plage(0, 100),
  }),
};
export const creerZone = z.strictObject({
  name: zone.name,
  description: zone.description.default(''),
  thresholds: zone.thresholds.optional(),
});
export const modifierZone = z.strictObject(zone).partial().refine(pasVide, 'Rien à modifier');

export const creerDevice = z.strictObject({
  deviceId: z.string().trim().regex(/^[\w-]{3,40}$/, 'Lettres, chiffres et tirets seulement (3 à 40)'),
  name: nom,
  zone: id.nullable().default(null),
});
export const modifierDevice = z
  .strictObject({ name: nom, zone: id.nullable() })
  .partial()
  .refine(pasVide, 'Rien à modifier');

export const commande = z.discriminatedUnion('mode', [
  z.strictObject({ mode: z.literal('AUTO') }),
  z.strictObject({ mode: z.literal('MANUAL'), led: z.enum(['ON', 'OFF', 'BLINK']) }),
]);

const JOUR = 24 * 60 * 60 * 1000;
// Sans dates, on prend les dernières 24 heures
const periode = (champs) =>
  z
    .strictObject({ ...champs, from: z.coerce.date().optional(), to: z.coerce.date().optional() })
    .transform((d) => {
      const to = d.to ?? new Date();
      return { ...d, to, from: d.from ?? new Date(to - JOUR) };
    })
    .refine((d) => d.from < d.to, { path: ['from'], message: 'La date de début doit être avant la date de fin' })
    .refine((d) => d.to - d.from <= 92 * JOUR, { path: ['from'], message: '92 jours maximum' });

export const historique = periode({ zone: id });
export const classement = periode({});

export const alertes = z.strictObject({
  ...page,
  status: z.enum(['OPEN', 'ACKNOWLEDGED', 'CLOSED']).optional(),
  zone: id.optional(),
});
export const audit = z.strictObject({ ...page, action: z.string().regex(/^[A-Z_]{3,40}$/).optional() });
