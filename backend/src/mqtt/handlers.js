import { z } from 'zod';
import { env } from '../config/env.js';
import { Device } from '../models/index.js';
import { changerConnexion, confirmerLed, recevoirMesure } from '../services/devices.js';

// Un message MQTT vient de l'extérieur : on le vérifie comme une requête web.
const deviceId = z.string().regex(/^[\w-]{3,40}$/);

const schemas = {
  telemetry: z.object({
    deviceId,
    timestamp: z.coerce.date(),
    source: z.enum(['real', 'simulated']),
    temperature: z.number().min(-40).max(80),
    humidity: z.number().min(0).max(100),
    co2: z.number().min(0).max(10000),
    pm25: z.number().min(0).max(1000),
  }),
  status: z.object({ deviceId, status: z.enum(['online', 'offline']) }),
  state: z.object({
    deviceId,
    led: z.enum(['ON', 'OFF', 'BLINK']),
    commandId: z.string().regex(/^(auto|[a-f\d]{24})$/).optional(),
  }),
};

const actions = {
  telemetry: recevoirMesure,
  status: (device, d) => changerConnexion(device, d.status === 'online'),
  state: confirmerLed,
};

// Les messages sont traités un par un, dans l'ordre d'arrivée
let precedent = Promise.resolve();
export function recevoirMessage(topic, contenu) {
  precedent = precedent.then(() => traiter(topic, contenu));
}

async function traiter(topic, contenu) {
  // kit-esp32/14/A/team14/esp32-01/telemetry → ['esp32-01', 'telemetry']
  const [idTopic, sujet] = topic.slice(env.MQTT_PREFIX.length + 1).split('/');
  try {
    const donnees = schemas[sujet].parse(JSON.parse(contenu.toString()));
    if (donnees.deviceId !== idTopic) throw new Error('le deviceId ne correspond pas au topic');
    const device = await Device.findOne({ deviceId: idTopic });
    if (!device) throw new Error("cet ESP32 n'est pas enregistré sur le site");
    await actions[sujet](device, donnees);
  } catch (e) {
    // Un mauvais message ne doit jamais arrêter le serveur
    console.warn(`Message ignoré (${topic}) : ${e instanceof z.ZodError ? z.prettifyError(e) : e.message}`);
  }
}
