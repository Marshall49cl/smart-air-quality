import mongoose from 'mongoose';

// warn = début du niveau « moyen », crit = début du niveau « mauvais »
const seuil = (warn, crit) => ({
  warn: { type: Number, default: warn },
  crit: { type: Number, default: crit },
});
const plage = (min, max) => ({
  min: { type: Number, default: min },
  max: { type: Number, default: max },
});

const schema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    description: { type: String, default: '', trim: true },
    // Imbrication : les seuils sont toujours lus avec leur zone
    thresholds: {
      co2: seuil(800, 1500), // ppm
      pm25: seuil(15, 35), // µg/m³
      temperature: plage(18, 28), // °C
      humidity: plage(30, 70), // %
    },
  },
  { timestamps: true },
);

export const Zone = mongoose.model('Zone', schema);
