import mqtt from 'mqtt';
import { env } from '../config/env.js';
import { ApiError } from '../middleware/errors.js';
import { recevoirMessage } from './handlers.js';

let client = null;

export function demarrerMqtt() {
  client = mqtt.connect(env.MQTT_URL, {
    username: env.MQTT_USERNAME,
    password: env.MQTT_PASSWORD,
    clientId: `backend-${Math.random().toString(16).slice(2, 10)}`,
    reconnectPeriod: 3000, // si le broker tombe, on réessaie toutes les 3 secondes
  });
  client.on('connect', () => {
    console.log('MQTT connecté');
    // + remplace n'importe quel deviceId
    client.subscribe(
      ['telemetry', 'status', 'state'].map((t) => `${env.MQTT_PREFIX}/+/${t}`),
      { qos: 1 },
      (e) => e && console.error('Abonnement MQTT refusé :', e.message),
    );
  });
  client.on('message', recevoirMessage);
  client.on('error', (e) => console.error('MQTT :', e.message));
  return client;
}

export const mqttConnecte = () => Boolean(client?.connected);
export const arreterMqtt = () => client?.endAsync(true);

export async function publier(deviceId, sujet, donnees) {
  if (!mqttConnecte()) throw new ApiError(503, 'MQTT_UNAVAILABLE', 'Le broker MQTT ne répond pas.');
  await client.publishAsync(`${env.MQTT_PREFIX}/${deviceId}/${sujet}`, JSON.stringify(donnees), { qos: 1 });
}
