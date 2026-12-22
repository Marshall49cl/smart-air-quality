// Les règles de la note, expliquées sur la page « Comprendre la note ».
// Le vrai calcul est fait par le serveur : backend/src/services/airQuality.js
// (un test vérifie que les deux donnent toujours le même résultat).

export const SEUILS_DEPART = {
  co2: { warn: 800, crit: 1500 },
  pm25: { warn: 15, crit: 35 },
  temperature: { min: 18, max: 28 },
  humidity: { min: 30, max: 70 },
};

// Note d'un polluant : 50 au premier seuil, 100 au deuxième, 150 au maximum
export function notePolluant(valeur, { warn, crit }) {
  if (valeur <= warn) return (valeur / warn) * 50;
  if (valeur <= crit) return 50 + ((valeur - warn) / (crit - warn)) * 50;
  return Math.min(150, 100 + ((valeur - crit) / crit) * 50);
}

export function niveau(note) {
  if (note < 50) return 'GOOD';
  if (note < 100) return 'MEDIUM';
  return 'BAD';
}

// L'indication affichée à côté de chaque mesure
const TROP = { temperature: ['Trop froid', 'Trop chaud'], humidity: ['Trop sec', 'Trop humide'] };

export function indication(cle, valeur, seuils) {
  const s = seuils[cle];
  if (cle === 'co2' || cle === 'pm25') {
    if (valeur < s.warn) return { classe: 'bon', nom: 'Bon', aide: `bon sous ${s.warn}` };
    if (valeur < s.crit) return { classe: 'moyen', nom: 'Moyen', aide: `mauvais à partir de ${s.crit}` };
    return { classe: 'mauvais', nom: 'Mauvais', aide: `limite : ${s.crit}` };
  }
  const aide = `normal de ${s.min} à ${s.max}`;
  if (valeur < s.min) return { classe: 'moyen', nom: TROP[cle][0], aide };
  if (valeur > s.max) return { classe: 'moyen', nom: TROP[cle][1], aide };
  return { classe: 'bon', nom: 'Normal', aide };
}
