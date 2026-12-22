import mongoose from 'mongoose';

const schema = new mongoose.Schema(
  {
    deviceId: { type: String, required: true },
    zone: { type: mongoose.Schema.Types.ObjectId, ref: 'Zone', required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    mode: { type: String, enum: ['AUTO', 'MANUAL'], required: true },
    led: { type: String, enum: ['ON', 'OFF', 'BLINK'], required: true },
    // SENT = envoyée, CONFIRMED = l'ESP32 a répondu, TIMEOUT = pas de réponse
    status: { type: String, enum: ['SENT', 'CONFIRMED', 'TIMEOUT'], default: 'SENT' },
    createdAt: { type: Date, default: Date.now },
    confirmedAt: { type: Date, default: null },
  },
  { versionKey: false },
);

schema.index({ user: 1, createdAt: -1 });
schema.index({ status: 1, createdAt: 1 });

export const Command = mongoose.model('Command', schema);
