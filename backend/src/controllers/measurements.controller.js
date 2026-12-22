import mongoose from 'mongoose';
import { refuser } from '../middleware/auth.js';
import { ApiError } from '../middleware/errors.js';
import { Measurement, Zone } from '../models/index.js';
import { filtreZones, peutVoirZone } from '../services/access.js';

const MINUTE = 60 * 1000;
// Taille d'une tranche : on garde environ 100 à 200 points quelle que soit la période
const TRANCHES = [1, 5, 10, 15, 30, 60, 120, 360, 720, 1440];
function tailleTranche(from, to) {
  const minutes = (to - from) / MINUTE;
  return TRANCHES.find((t) => minutes / t <= 200) ?? 1440;
}

// Sans dates, on prend les dernières 24 heures
const JOUR = 24 * 60 * MINUTE;
function lirePeriode({ from, to }) {
  const fin = to ?? new Date();
  const debut = from ?? new Date(fin - JOUR);
  if (debut >= fin) throw new ApiError(422, 'VALIDATION_ERROR', 'La date de début doit être avant la date de fin.');
  if (fin - debut > 92 * JOUR) throw new ApiError(422, 'VALIDATION_ERROR', 'Choisis 92 jours maximum.');
  return { from: debut, to: fin };
}

const arrondi = (champ, chiffres) => ({ $round: [champ, chiffres] });

// Historique d'une zone : moyenne par tranche de temps
export async function historique(req, res) {
  const { zone } = req.valid.query;
  const { from, to } = lirePeriode(req.valid.query);
  if (!peutVoirZone(req.user, zone)) await refuser(req, "Cette zone ne t'est pas attribuée.");
  const binSize = tailleTranche(from, to);
  const data = await Measurement.aggregate([
    // 1. $match : garder la bonne zone et la bonne période (utilise l'index composé)
    { $match: { 'meta.zone': new mongoose.Types.ObjectId(zone), timestamp: { $gte: from, $lte: to } } },
    // 2. $group : une ligne par tranche de temps
    {
      $group: {
        _id: { $dateTrunc: { date: '$timestamp', unit: 'minute', binSize } },
        temperature: { $avg: '$temperature' },
        humidity: { $avg: '$humidity' },
        co2: { $avg: '$co2' },
        pm25: { $avg: '$pm25' },
        index: { $avg: '$index' },
        maxIndex: { $max: '$index' },
        simulated: { $sum: { $cond: [{ $eq: ['$source', 'simulated'] }, 1, 0] } },
        count: { $sum: 1 },
      },
    },
    { $sort: { _id: 1 } },
    // 3. $project : présenter le résultat
    {
      $project: {
        _id: 0,
        timestamp: '$_id',
        temperature: arrondi('$temperature', 1),
        humidity: arrondi('$humidity', 1),
        co2: arrondi('$co2', 0),
        pm25: arrondi('$pm25', 1),
        index: arrondi('$index', 0),
        maxIndex: 1,
        simulated: 1,
        count: 1,
      },
    },
  ]);
  res.json({ data, bucketMinutes: binSize });
}

// Valeur ajoutée : classement des zones, de la plus saine à la plus polluée
export async function classement(req, res) {
  const { from, to } = lirePeriode(req.valid.query);
  const zones = await Zone.find(filtreZones(req.user, '_id')).select('name').lean();
  const filtre = { 'meta.zone': { $in: zones.map((z) => z._id) }, timestamp: { $gte: from, $lte: to } };
  // Pourcentage de mesures à ce niveau
  const part = (level) => ({ $avg: { $cond: [{ $eq: ['$level', level] }, 100, 0] } });

  const [stats, repartition] = await Promise.all([
    Measurement.aggregate([
      { $match: filtre },
      {
        $group: {
          _id: '$meta.zone',
          avgIndex: { $avg: '$index' },
          maxIndex: { $max: '$index' },
          avgCo2: { $avg: '$co2' },
          avgPm25: { $avg: '$pm25' },
          good: part('GOOD'),
          medium: part('MEDIUM'),
          bad: part('BAD'),
          count: { $sum: 1 },
        },
      },
      { $sort: { avgIndex: 1, _id: 1 } },
      { $set: { avgIndex: arrondi('$avgIndex', 1), avgCo2: arrondi('$avgCo2', 0), avgPm25: arrondi('$avgPm25', 1) } },
    ]),
    // $bucket : range les mesures dans 3 boîtes selon leur note
    Measurement.aggregate([
      { $match: filtre },
      { $bucket: { groupBy: '$index', boundaries: [0, 50, 100, 151], output: { count: { $sum: 1 } } } },
    ]),
  ]);

  const nom = (id) => zones.find((z) => z._id.equals(id)).name;
  const total = (borne) => repartition.find((r) => r._id === borne)?.count ?? 0;
  res.json({
    data: stats.map(({ _id, ...s }, i) => ({ rank: i + 1, zone: { _id, name: nom(_id) }, ...s })),
    distribution: { good: total(0), medium: total(50), bad: total(100) },
  });
}
