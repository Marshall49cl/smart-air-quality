export const NIVEAUX = {
  GOOD: { nom: 'Bon', classe: 'bon' },
  MEDIUM: { nom: 'Moyen', classe: 'moyen' },
  BAD: { nom: 'Mauvais', classe: 'mauvais' },
};

export const MESURES = {
  index: { nom: 'Indice', unite: '' },
  co2: { nom: 'CO₂', unite: 'ppm' },
  pm25: { nom: 'PM2.5', unite: 'µg/m³' },
  temperature: { nom: 'Température', unite: '°C' },
  humidity: { nom: 'Humidité', unite: '%' },
};

export const LED = { ON: 'allumée', OFF: 'éteinte', BLINK: 'clignote' };

export const PERIODES = { '1h': '1 h', '24h': '24 h', '7d': '7 jours', '30d': '30 jours' };
const DUREES = { '1h': 1, '24h': 24, '7d': 168, '30d': 720 };
export const debutPeriode = (p) => new Date(Date.now() - DUREES[p] * 3600 * 1000);

export const nombre = (n, d = 1) =>
  n == null ? '–' : n.toLocaleString('fr-FR', { maximumFractionDigits: d });

export const dateHeure = (d) =>
  d ? new Date(d).toLocaleString('fr-FR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', second: '2-digit' }) : '–';

export function ilYa(d) {
  if (!d) return 'jamais';
  const s = Math.max(0, Math.round((Date.now() - new Date(d)) / 1000));
  if (s < 60) return `il y a ${s} s`;
  if (s < 3600) return `il y a ${Math.floor(s / 60)} min`;
  if (s < 86400) return `il y a ${Math.floor(s / 3600)} h`;
  return `il y a ${Math.floor(s / 86400)} j`;
}
