import mongoose from 'mongoose';

const schema = new mongoose.Schema(
  {
    type: { type: String, enum: ['THRESHOLD', 'OFFLINE'], required: true },
    metric: { type: String, enum: ['co2', 'pm25', 'temperature', 'humidity', 'connection'], required: true },
    severity: { type: String, enum: ['WARNING', 'CRITICAL'], required: true },
    zone: { type: mongoose.Schema.Types.ObjectId, ref: 'Zone', required: true },
    deviceId: { type: String, required: true },
    message: { type: String, required: true },
    value: { type: Number, default: null },
    threshold: { type: Number, default: null },
    status: { type: String, enum: ['OPEN', 'ACKNOWLEDGED', 'CLOSED'], default: 'OPEN' },
    isActive: { type: Boolean, default: true }, // true tant que le problème continue
    openedAt: { type: Date, default: Date.now },
    acknowledgedAt: { type: Date, default: null },
    acknowledgedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    closedAt: { type: Date, default: null },
  },
  { versionKey: false },
);

schema.index({ zone: 1, openedAt: -1 });
schema.index({ openedAt: -1 });
// Une seule alerte active à la fois pour un même problème sur un même ESP32
schema.index(
  { deviceId: 1, metric: 1 },
  { unique: true, partialFilterExpression: { isActive: true } },
);

export const Alert = mongoose.model('Alert', schema);
