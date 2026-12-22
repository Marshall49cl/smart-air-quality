import mongoose from 'mongoose';

const LED = ['ON', 'OFF', 'BLINK'];

const schema = new mongoose.Schema(
  {
    deviceId: { type: String, required: true, unique: true, trim: true }, // ex. esp32-01
    name: { type: String, required: true, trim: true },
    zone: { type: mongoose.Schema.Types.ObjectId, ref: 'Zone', default: null, index: true },
    isOnline: { type: Boolean, default: false },
    lastSeenAt: { type: Date, default: null },
    led: {
      mode: { type: String, enum: ['AUTO', 'MANUAL'], default: 'AUTO' },
      wanted: { type: String, enum: LED, default: 'OFF' }, // ce que le serveur demande
      state: { type: String, enum: LED, default: null }, // ce que l'ESP32 confirme
    },
    // Copie de la dernière mesure : évite de fouiller tout l'historique pour le tableau de bord
    last: {
      timestamp: Date,
      source: { type: String, enum: ['real', 'simulated'] },
      temperature: Number,
      humidity: Number,
      co2: Number,
      pm25: Number,
      index: Number,
      level: { type: String, enum: ['GOOD', 'MEDIUM', 'BAD'] },
    },
  },
  { timestamps: true },
);

export const Device = mongoose.model('Device', schema);
