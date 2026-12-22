import mongoose from 'mongoose';
import '../models/index.js';

// Connexion à MongoDB, puis création des collections et des index.
export async function connecterBase(uri) {
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  for (const modele of Object.values(mongoose.models)) await modele.init();
}

export const fermerBase = () => mongoose.disconnect();
