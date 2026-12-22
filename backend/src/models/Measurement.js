import mongoose from 'mongoose';

// Collection « Time Series » : MongoDB range ensemble les mesures d'un même capteur,
// ce qui prend moins de place et accélère les recherches par période.
const schema = new mongoose.Schema(
  {
    timestamp: { type: Date, required: true },
    meta: {
      deviceId: { type: String, required: true },
      zone: { type: mongoose.Schema.Types.ObjectId, required: true },
    },
    source: { type: String, enum: ['real', 'simulated'], required: true },
    temperature: Number,
    humidity: Number,
    co2: Number,
    pm25: Number,
    index: Number,
    level: String,
  },
  {
    versionKey: false,
    timeseries: { timeField: 'timestamp', metaField: 'meta', granularity: 'seconds' },
    expireAfterSeconds: 60 * 60 * 24 * 90, // rétention : effacées après 90 jours
  },
);

// Index composé : « les mesures de telle zone, de la plus récente à la plus ancienne »
schema.index({ 'meta.zone': 1, timestamp: -1 });

export const Measurement = mongoose.model('Measurement', schema);
