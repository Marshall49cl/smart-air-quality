// Toutes les règles métier du sujet 14, sans base de données ni réseau.

// Note de 0 à 150 pour UN polluant :
//   0 à 50 = bon, 50 à 100 = moyen, 100 et plus = mauvais
export function notePolluant(valeur, { warn, crit }) {
  if (valeur <= warn) return (valeur / warn) * 50;
  if (valeur <= crit) return 50 + ((valeur - warn) / (crit - warn)) * 50;
  return Math.min(150, 100 + ((valeur - crit) / crit) * 50);
}

export function niveau(index) {
  if (index < 50) return 'GOOD';
  if (index < 100) return 'MEDIUM';
  return 'BAD';
}

// L'indice de la zone = la note du PIRE polluant (même principe que les vrais indices de l'air)
export function calculerIndice(mesure, seuils) {
  const pire = Math.max(notePolluant(mesure.co2, seuils.co2), notePolluant(mesure.pm25, seuils.pm25));
  const index = Math.floor(pire); // arrondi vers le bas : la note et le niveau restent d'accord
  return { index, level: niveau(index) };
}

// En mode automatique, une seule LED montre les 3 niveaux : OFF = bon, BLINK = moyen, ON = mauvais.
// Hystérésis : pour redescendre, l'indice doit passer 5 points SOUS la limite.
// Sinon, la LED changerait sans arrêt quand l'indice oscille autour de 50 ou de 100.
const MARGE = 5;
export function choisirLed(index, ledActuelle) {
  const limiteOn = ledActuelle === 'ON' ? 100 - MARGE : 100;
  const limiteBlink = ledActuelle === 'OFF' ? 50 : 50 - MARGE;
  if (index >= limiteOn) return 'ON';
  if (index >= limiteBlink) return 'BLINK';
  return 'OFF';
}

const UNITES = { co2: 'ppm', pm25: 'µg/m³', temperature: '°C', humidity: '%' };
const fr = (n) => n.toLocaleString('fr-FR');
const NOMS = { co2: 'CO₂', pm25: 'Particules PM2.5', temperature: 'Température', humidity: 'Humidité' };

// Liste des dépassements de seuil d'une mesure
export function trouverDepassements(mesure, seuils) {
  const liste = [];
  for (const metric of ['co2', 'pm25']) {
    const { warn, crit } = seuils[metric];
    const value = mesure[metric];
    if (value < warn) continue;
    const critique = value >= crit;
    const threshold = critique ? crit : warn;
    liste.push({
      metric,
      value,
      threshold,
      severity: critique ? 'CRITICAL' : 'WARNING',
      message: `${NOMS[metric]} : ${fr(value)} ${UNITES[metric]} (seuil ${fr(threshold)})`,
    });
  }
  for (const metric of ['temperature', 'humidity']) {
    const { min, max } = seuils[metric];
    const value = mesure[metric];
    if (value >= min && value <= max) continue;
    const threshold = value < min ? min : max;
    liste.push({
      metric,
      value,
      threshold,
      severity: 'WARNING',
      message: `${NOMS[metric]} : ${fr(value)} ${UNITES[metric]} (${value < min ? 'minimum' : 'maximum'} ${fr(threshold)})`,
    });
  }
  return liste;
}

// Pour fermer une alerte, il faut repasser NETTEMENT sous le seuil (hystérésis).
// Sinon, une valeur qui oscille autour du seuil ouvrirait des dizaines d'alertes.
export function redevenuNormal(metric, mesure, seuils) {
  const value = mesure[metric];
  const s = seuils[metric];
  if ('warn' in s) return value < s.warn * 0.95;
  return value >= s.min + 0.5 && value <= s.max - 0.5;
}

// Valeur ajoutée du sujet : des conseils d'aération
export function conseils(mesure, seuils) {
  if (!mesure) return [];
  const { co2, pm25, temperature, humidity } = mesure;
  const liste = [];
  const air = co2 >= seuils.co2.warn;
  const poussiere = pm25 >= seuils.pm25.warn;

  if (co2 >= seuils.co2.crit) liste.push('Ouvrir les fenêtres 10 à 15 minutes et réduire le nombre de personnes.');
  else if (air) liste.push('Aérer la pièce 5 à 10 minutes.');

  if (pm25 >= seuils.pm25.crit) liste.push('Trouver la source de poussière ou de fumée et utiliser un purificateur.');
  else if (poussiere) liste.push('Limiter les sources de poussière (balayage, bougies, fumée).');
  if (poussiere && !air) liste.push("Vérifier l'air extérieur avant d'ouvrir : il peut aussi être pollué.");

  if (humidity > seuils.humidity.max) liste.push("Aérer pour faire baisser l'humidité et éviter les moisissures.");
  if (humidity < seuils.humidity.min) liste.push('Air trop sec : baisser le chauffage ou humidifier.');
  if (temperature > seuils.temperature.max) liste.push('Pièce trop chaude : aérer aux heures fraîches.');
  if (temperature < seuils.temperature.min) liste.push("Pièce froide : garder l'aération courte.");

  return liste.length ? liste : ["Rien à faire : l'air est bon."];
}
