import mongoose from 'mongoose';

// Journal d'audit : qui a fait quoi, et quand.
const schema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    actor: { type: String, default: 'inconnu' }, // email gardé même si le compte est supprimé
    action: { type: String, required: true, index: true },
    target: { type: String, default: '' },
    details: { type: mongoose.Schema.Types.Mixed, default: null },
    ip: { type: String, default: '' },
    createdAt: { type: Date, default: Date.now },
  },
  { versionKey: false },
);

// TTL : MongoDB efface seul les lignes de plus de 180 jours
schema.index({ createdAt: -1 }, { expireAfterSeconds: 60 * 60 * 24 * 180 });

export const AuditLog = mongoose.model('AuditLog', schema);
