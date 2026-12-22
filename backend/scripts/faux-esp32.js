// Imite une ou plusieurs cartes ESP32, pour tester sans matériel.
//   npm run faux-esp32                               → esp32-01, esp32-02, esp32-03
//   npm run faux-esp32 -- esp32-02 esp32-03          → seulement ces deux-là
// Touches :
//   1, 2 ou 3 = l'air de cette carte se dégrade peu à peu (appuyer encore : il s'améliore)
//   p = toutes les cartes à la fois, q ou Ctrl+C = arrêt propre
// Le vrai ESP32 doit envoyer et recevoir exactement les mêmes messages.
import mqtt from 'mqtt';
import '../src/config/env.js';
import { simuler } from '../src/services/simulation.js';

const { MQTT_URL, MQTT_PREFIX, ESP32_MQTT_USERNAME, ESP32_MQTT_PASSWORD } = process.env;
const demandes = process.argv.slice(2);
const cartes = demandes.length ? demandes : ['esp32-01', 'esp32-02', 'esp32-03'];
const INTERVALLE = Number(process.env.FAUX_ESP32_INTERVALLE_MS) || 5000;
// Cartes en train d'être polluées. Pour en polluer une dès le départ : FAUX_ESP32_PIC=esp32-01
const polluees = new Set((process.env.FAUX_ESP32_PIC ?? '').split(',').filter(Boolean));
const PAS = 0.1; // 10 mesures, donc 50 secondes, pour passer d'un air bon à mauvais

const clients = cartes.map((deviceId) => {
  const base = `${MQTT_PREFIX}/${deviceId}`;
  let led = 'OFF';
  let dose = 0; // 0 = air normal, 1 = pollution maximale
  const client = mqtt.connect(MQTT_URL, {
    username: ESP32_MQTT_USERNAME,
    password: ESP32_MQTT_PASSWORD,
    clientId: `faux-${deviceId}`,
    // Last Will : le broker publiera ce message si la carte disparaît sans prévenir
    will: {
      topic: `${base}/status`,
      payload: JSON.stringify({ deviceId, status: 'offline' }),
      qos: 1,
      retain: true,
    },
  });
  const envoyer = (sujet, donnees, retain = false) =>
    client.publish(`${base}/${sujet}`, JSON.stringify({ deviceId, ...donnees }), { qos: 1, retain });

  const mesurer = () => {
    if (!client.connected) return;
    const valeurs = simuler(deviceId);
    dose = Math.min(1, Math.max(0, dose + (polluees.has(deviceId) ? PAS : -PAS)));
    valeurs.co2 = Math.round(valeurs.co2 + dose * 1300);
    valeurs.pm25 = Math.round((valeurs.pm25 + dose * 30) * 10) / 10;
    envoyer('telemetry', { timestamp: new Date().toISOString(), source: 'simulated', ...valeurs });
    console.log(`${deviceId}  CO2 ${valeurs.co2}  PM2.5 ${valeurs.pm25}  LED ${led}`);
  };

  client.on('connect', () => {
    client.subscribe(`${base}/command`, { qos: 1 });
    envoyer('status', { status: 'online' }, true);
    envoyer('state', { led }, true);
    mesurer();
  });
  client.on('message', (topic, message) => {
    let ordre;
    try {
      ordre = JSON.parse(message.toString());
    } catch {
      return;
    }
    if (!['ON', 'OFF', 'BLINK'].includes(ordre.led)) return console.log(`${deviceId}  ordre inconnu, ignoré`);
    led = ordre.led;
    console.log(`${deviceId}  >>> LED ${led}`);
    envoyer('state', { led, commandId: ordre.commandId }, true);
  });
  client.on('error', (e) => console.error(`${deviceId} : ${e.message}`));
  setInterval(mesurer, INTERVALLE);
  return { client, envoyer };
});

async function arreter() {
  for (const { client, envoyer } of clients) {
    if (client.connected) envoyer('status', { status: 'offline' }, true);
    await client.endAsync();
  }
  process.exit(0);
}
process.on('SIGINT', arreter);

function basculer(liste) {
  const polluer = !liste.every((c) => polluees.has(c));
  for (const c of liste) polluer ? polluees.add(c) : polluees.delete(c);
  console.log(`${liste.join(', ')} : ${polluer ? "l'air se dégrade..." : "l'air s'améliore..."}`);
}

if (process.stdin.isTTY) {
  console.log(`Touches : ${cartes.map((c, i) => `${i + 1} = polluer ${c}`).join(', ')}, p = toutes, q = arrêter`);
  process.stdin.setRawMode(true);
  process.stdin.on('data', (touche) => {
    const t = touche.toString();
    if (t === 'p') basculer(cartes);
    if (cartes[t - 1]) basculer([cartes[t - 1]]);
    if (t === 'q' || t === '\u0003') arreter();
  });
}
