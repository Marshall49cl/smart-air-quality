// Invente des mesures réalistes : l'air se dégrade quand il y a du monde (8h-18h).
const PROFILS = {
  'esp32-01': { co2: 900, pm25: 8, temperature: 23 }, // salle pleine d'étudiants
  'esp32-02': { co2: 450, pm25: 22, temperature: 24 }, // labo avec de la poussière
  'esp32-03': { co2: 150, pm25: 6, temperature: 20 }, // couloir bien ventilé
};

const hasard = (amplitude) => (Math.random() - 0.5) * 2 * amplitude;
const arrondir = (n) => Math.round(n * 10) / 10;

export function simuler(deviceId, date = new Date()) {
  const p = PROFILS[deviceId] ?? PROFILS['esp32-03'];
  const heure = date.getHours() + date.getMinutes() / 60;
  // 0 la nuit, monte jusqu'à 1 à 13 h
  const monde = heure > 8 && heure < 18 ? Math.sin(((heure - 8) / 10) * Math.PI) : 0;
  return {
    temperature: arrondir(p.temperature + monde * 3 + hasard(0.4)),
    humidity: arrondir(48 + monde * 10 + hasard(2)),
    co2: Math.round(430 + monde * p.co2 + hasard(30)),
    pm25: arrondir(Math.max(1, 5 + monde * p.pm25 + hasard(1.5))),
  };
}
