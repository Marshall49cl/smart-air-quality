import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const schema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    // select: false => le mot de passe haché ne sort jamais d'une requête normale
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ['ADMIN', 'USER'], default: 'USER' },
    isActive: { type: Boolean, default: true },
    // Référencement : on garde seulement l'identifiant des zones autorisées
    zones: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Zone' }],
    // Imbrication : les préférences n'existent pas sans l'utilisateur
    preferences: {
      theme: { type: String, enum: ['light', 'dark'], default: 'light' },
      defaultPeriod: { type: String, enum: ['1h', '24h', '7d', '30d'], default: '24h' },
      notifications: { type: String, enum: ['ALL', 'CRITICAL', 'NONE'], default: 'ALL' },
    },
  },
  { timestamps: true },
);

schema.index({ zones: 1 });

// 12 tours : assez lent pour gêner un attaquant, assez rapide pour nous
schema.statics.hacher = (motDePasse) => bcrypt.hash(motDePasse, 12);
schema.methods.verifierMotDePasse = function (motDePasse) {
  return bcrypt.compare(motDePasse, this.passwordHash);
};

export const User = mongoose.model('User', schema);
