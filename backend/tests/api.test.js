// Test complet : vraie base MongoDB, vrai broker Mosquitto, vraie API, faux ESP32.
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import http from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';
import mqtt from 'mqtt';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server-core';

const MOSQUITTO = process.env.MOSQUITTO_DIR ?? 'C:/Program Files/mosquitto';
const PREFIXE = 'kit-esp32/14/A/test';
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
async function jusqua(fn, quoi, delai = 8000) {
  for (const fin = Date.now() + delai; Date.now() < fin; await attendre(50)) {
    const r = await fn();
    if (r) return r;
  }
  assert.fail(`Délai dépassé : ${quoi}`);
}

let base, broker, serveur, io, dossier, url, m, surveiller, arreterMqtt;
const jetons = {};
const api = async (chemin, { qui, method = 'GET', body } = {}) => {
  const r = await fetch(url + chemin, {
    method,
    headers: { 'content-type': 'application/json', ...(qui && { authorization: `Bearer ${jetons[qui] ?? qui}` }) },
    body: body && JSON.stringify(body),
  });
  return { status: r.status, body: r.status === 204 ? null : await r.json() };
};

before(async () => {
  base = await MongoMemoryServer.create({ binary: { version: '8.0.4' } });
  dossier = mkdtempSync(path.join(tmpdir(), 'smart-air-'));
  const passwd = path.join(dossier, 'passwords');
  execFileSync(`${MOSQUITTO}/mosquitto_passwd`, ['-c', '-b', passwd, 'backend', 'b'], { stdio: 'ignore' });
  execFileSync(`${MOSQUITTO}/mosquitto_passwd`, ['-b', passwd, 'esp32', 'e'], { stdio: 'ignore' });
  const conf = path.join(dossier, 'm.conf');
  writeFileSync(conf, `listener 18831 127.0.0.1\nallow_anonymous false\npassword_file ${passwd.replaceAll('\\', '/')}\n`);
  broker = spawn(`${MOSQUITTO}/mosquitto`, ['-c', conf], { stdio: 'ignore' });
  await attendre(500);

  Object.assign(process.env, {
    MONGODB_URI: base.getUri('test'),
    JWT_SECRET: 'x'.repeat(40),
    JWT_EXPIRES_IN: '1h',
    MQTT_URL: 'mqtt://127.0.0.1:18831',
    MQTT_USERNAME: 'backend',
    MQTT_PASSWORD: 'b',
    MQTT_PREFIX: PREFIXE,
    DEVICE_TIMEOUT_S: '5',
  });
  const { app } = await import('../src/app.js');
  const { connecterBase } = await import('../src/config/db.js');
  const client = await import('../src/mqtt/client.js');
  ({ surveiller } = await import('../src/services/devices.js'));
  const { demarrerTempsReel } = await import('../src/services/realtime.js');
  m = await import('../src/models/index.js');
  arreterMqtt = client.arreterMqtt;

  await connecterBase(process.env.MONGODB_URI);
  await m.User.create({ name: 'Admin', email: 'admin@test.ma', role: 'ADMIN', passwordHash: await m.User.hacher('admin-1234') });
  serveur = http.createServer(app);
  io = demarrerTempsReel(serveur, ['http://localhost:5173']);
  await new Promise((r) => serveur.listen(0, '127.0.0.1', r));
  url = `http://127.0.0.1:${serveur.address().port}/api`;
  client.demarrerMqtt();
  await jusqua(client.mqttConnecte, 'connexion MQTT');
});

after(async () => {
  await arreterMqtt?.();
  await io?.close();
  await mongoose.disconnect();
  broker?.kill();
  await base?.stop();
  await attendre(200);
  if (dossier) rmSync(dossier, { recursive: true, force: true });
});

const ids = {};

test('connexion et création des données par l’ADMIN', async () => {
  assert.equal((await api('/auth/login', { method: 'POST', body: { email: 'admin@test.ma', password: 'faux' } })).status, 401);
  // Injection NoSQL : refusée par la validation
  assert.equal((await api('/auth/login', { method: 'POST', body: { email: { $ne: null }, password: { $ne: null } } })).status, 422);
  const r = await api('/auth/login', { method: 'POST', body: { email: 'ADMIN@test.ma', password: 'admin-1234' } });
  assert.equal(r.status, 200);
  assert.equal(JSON.stringify(r.body).includes('passwordHash'), false);
  jetons.admin = r.body.token;

  for (const name of ['Salle', 'Labo']) {
    const z = await api('/zones', { qui: 'admin', method: 'POST', body: { name } });
    assert.equal(z.status, 201);
    ids[name] = z.body._id;
  }
  assert.equal((await api('/zones', { qui: 'admin', method: 'POST', body: { name: 'Salle' } })).status, 409);
  for (const [deviceId, zone] of [['esp-1', ids.Salle], ['esp-2', ids.Labo]]) {
    const d = await api('/devices', { qui: 'admin', method: 'POST', body: { deviceId, name: deviceId, zone } });
    assert.equal(d.status, 201);
    ids[deviceId] = d.body._id;
  }
  const u = await api('/users', {
    qui: 'admin',
    method: 'POST',
    body: { name: 'Sara', email: 'sara@test.ma', password: 'sara-1234', zones: [ids.Salle] },
  });
  assert.equal(u.status, 201);
  assert.equal('passwordHash' in u.body, false);
  ids.sara = u.body._id;
  jetons.sara = (await api('/auth/login', { method: 'POST', body: { email: 'sara@test.ma', password: 'sara-1234' } })).body.token;
});

test('les droits sont vérifiés par le serveur', async () => {
  assert.equal((await api('/zones')).status, 401);
  assert.equal((await api('/zones', { qui: 'jeton.bidon.xx' })).status, 401);
  for (const [method, chemin] of [
    ['GET', '/users'], ['GET', '/audit-logs'], ['POST', '/zones'], ['PATCH', `/zones/${ids.Salle}`],
    ['DELETE', `/devices/${ids['esp-1']}`], ['PATCH', `/users/${ids.sara}`],
  ]) {
    const r = await api(chemin, { qui: 'sara', method, ...(method !== 'GET' && { body: { role: 'ADMIN' } }) });
    assert.equal(r.status, 403, `${method} ${chemin}`);
  }
  // Une zone qui ne lui est pas attribuée
  assert.equal((await api(`/zones/${ids.Labo}`, { qui: 'sara' })).status, 403);
  assert.equal((await api(`/measurements?zone=${ids.Labo}`, { qui: 'sara' })).status, 403);
  assert.equal((await api(`/alerts?zone=${ids.Labo}`, { qui: 'sara' })).status, 403);
  assert.equal((await api(`/devices/${ids['esp-2']}/commands`, { qui: 'sara', method: 'POST', body: { mode: 'AUTO' } })).status, 403);
  assert.deepEqual((await api('/zones', { qui: 'sara' })).body.data.map((z) => z.name), ['Salle']);
  const refus = await api('/audit-logs?action=ACCESS_DENIED', { qui: 'admin' });
  assert.ok(refus.body.pagination.totalItems >= 10);
});

let carte, recues;
const connecterCarte = async () => {
  recues = [];
  carte = mqtt.connect('mqtt://127.0.0.1:18831', {
    username: 'esp32',
    password: 'e',
    reconnectPeriod: 0,
    will: { topic: `${PREFIXE}/esp-1/status`, payload: '{"deviceId":"esp-1","status":"offline"}', qos: 1, retain: true },
  });
  await new Promise((r) => carte.once('connect', r));
  carte.on('message', (t, c) => {
    const ordre = JSON.parse(c);
    recues.push(ordre);
    carte.publish(`${PREFIXE}/esp-1/state`, JSON.stringify({ deviceId: 'esp-1', ...ordre }), { qos: 1 });
  });
  await carte.subscribeAsync(`${PREFIXE}/esp-1/command`, { qos: 1 });
  await carte.publishAsync(`${PREFIXE}/esp-1/status`, '{"deviceId":"esp-1","status":"online"}', { qos: 1, retain: true });
};
const mesurer = (x = {}) =>
  carte.publishAsync(
    `${PREFIXE}/esp-1/telemetry`,
    JSON.stringify({ deviceId: 'esp-1', timestamp: new Date(), source: 'simulated', temperature: 22, humidity: 50, co2: 500, pm25: 5, ...x }),
    { qos: 1 },
  );
const lireCarte = () => m.Device.findOne({ deviceId: 'esp-1' }).lean();

test('une mesure MQTT est stockée, les mauvaises sont ignorées', async () => {
  await connecterCarte();
  await mesurer();
  await carte.publishAsync(`${PREFIXE}/esp-1/telemetry`, 'pas du json', { qos: 1 });
  await mesurer({ co2: 'beaucoup' });
  await mesurer({ deviceId: 'esp-2' }); // se fait passer pour un autre
  await mesurer({ timestamp: '2001-01-01T00:00:00Z' }); // horloge fausse : heure du serveur
  await jusqua(async () => (await m.Measurement.countDocuments()) === 2, '2 mesures');
  await attendre(200);
  assert.equal(await m.Measurement.countDocuments(), 2);
  assert.equal(await m.Measurement.countDocuments({ timestamp: { $lt: new Date('2020-01-01') } }), 0);

  const h = await api(`/measurements?zone=${ids.Salle}`, { qui: 'sara' });
  assert.equal(h.body.data.reduce((n, p) => n + p.count, 0), 2);
  assert.equal(h.body.data[0].co2, 500);
  const c = await api('/stats/ranking', { qui: 'sara' });
  assert.equal(c.body.data[0].zone.name, 'Salle');
  assert.deepEqual(c.body.distribution, { good: 2, medium: 0, bad: 0 });
});

test('alerte : une seule par problème, aggravation, acquittement, fermeture', async () => {
  await mesurer({ co2: 900 });
  await mesurer({ co2: 950 });
  const [a] = await jusqua(async () => {
    const l = await m.Alert.find({ metric: 'co2' }).lean();
    return l[0]?.value === 950 && l;
  }, 'alerte CO2');
  assert.equal(await m.Alert.countDocuments({ metric: 'co2' }), 1);
  assert.equal((await api(`/alerts/${a._id}/acknowledgement`, { qui: 'sara', method: 'POST' })).status, 200);
  assert.equal((await api(`/alerts/${a._id}/acknowledgement`, { qui: 'sara', method: 'POST' })).status, 409);
  await mesurer({ co2: 1800 });
  await jusqua(async () => {
    const x = await m.Alert.findById(a._id).lean();
    return x.severity === 'CRITICAL' && x.status === 'OPEN';
  }, 'aggravation');
  // Mode automatique : mauvais air = LED allumée, confirmée par la carte
  await jusqua(async () => (await lireCarte()).led.state === 'ON', 'LED automatique');
  // Juste sous les seuils : l'alerte reste ouverte et garde sa gravité
  await mesurer({ co2: 1490 });
  await mesurer({ co2: 1510 });
  await mesurer({ co2: 790 });
  await jusqua(async () => (await lireCarte()).last.co2 === 790, 'mesure 790');
  await attendre(100);
  const oscille = await m.Alert.find({ metric: 'co2' }).lean();
  assert.equal(oscille.length, 1);
  assert.equal(oscille[0].isActive, true);
  assert.equal(oscille[0].severity, 'CRITICAL');
  await mesurer();
  await jusqua(async () => (await m.Alert.findById(a._id).lean()).status === 'CLOSED', 'fermeture');
  await jusqua(async () => (await lireCarte()).led.state === 'OFF', 'LED éteinte');
});

test('commande de la LED par un USER, confirmée par la carte', async () => {
  const chemin = `/devices/${ids['esp-1']}/commands`;
  assert.equal((await api(chemin, { qui: 'sara', method: 'POST', body: { mode: 'MANUAL', led: 'DISCO' } })).status, 422);
  const r = await api(chemin, { qui: 'sara', method: 'POST', body: { mode: 'MANUAL', led: 'ON' } });
  assert.equal(r.status, 202);
  await jusqua(async () => (await m.Command.findById(r.body._id).lean()).status === 'CONFIRMED', 'confirmation');
  // En mode manuel, une mesure « bon air » n'éteint pas la LED
  await mesurer();
  await attendre(400);
  assert.equal((await lireCarte()).led.state, 'ON');
  assert.equal((await api('/commands', { qui: 'sara' })).body.data.length, 1);
  assert.equal((await api(chemin, { qui: 'admin', method: 'POST', body: { mode: 'AUTO' } })).status, 202);
  await jusqua(async () => (await lireCarte()).led.state === 'OFF', 'retour en automatique');
  assert.equal((await api('/commands', { qui: 'sara' })).body.data.length, 1); // pas celles de l'admin
});

test('coupure de la carte : hors ligne, alerte, puis retour', async () => {
  carte.stream.destroy(); // comme si on débranchait le câble
  await jusqua(async () => !(await lireCarte()).isOnline, 'Last Will');
  await jusqua(() => m.Alert.exists({ type: 'OFFLINE', isActive: true }), 'alerte hors ligne');
  const r = await api(`/devices/${ids['esp-1']}/commands`, { qui: 'sara', method: 'POST', body: { mode: 'AUTO' } });
  assert.equal(r.body.error.code, 'DEVICE_OFFLINE');
  await connecterCarte();
  await jusqua(async () => !(await m.Alert.exists({ type: 'OFFLINE', isActive: true })), 'retour en ligne');
  // Sans Last Will : la ronde détecte une carte muette
  await m.Device.updateOne({ deviceId: 'esp-1' }, { lastSeenAt: new Date(Date.now() - 60000) });
  await surveiller();
  assert.equal((await lireCarte()).isOnline, false);
  await mesurer();
  await jusqua(async () => (await lireCarte()).isOnline, 'reprise par une mesure');
});

test('temps réel : chacun ne reçoit que ses zones', async () => {
  // Client Socket.IO minimal, sans bibliothèque : connexion par « polling »
  const sio = url.replace('/api', '/socket.io/?EIO=4&transport=polling');
  const ouvrir = async (token) => {
    const { sid } = JSON.parse((await (await fetch(sio)).text()).slice(1));
    const u = `${sio}&sid=${sid}`;
    await fetch(u, { method: 'POST', headers: { 'content-type': 'text/plain' }, body: `40${JSON.stringify({ token })}` });
    return { u, premier: await (await fetch(u)).text() };
  };
  assert.match((await ouvrir('faux')).premier, /^44.*INVALID_TOKEN/);
  const sara = await ouvrir(jetons.sara);
  assert.match(sara.premier, /^40/);
  assert.deepEqual([...io.sockets.adapter.rooms.keys()].filter((r) => r.startsWith('zone:')), [`zone:${ids.Salle}`]);
  await mesurer();
  assert.match(await (await fetch(sara.u)).text(), /"device"/);
});

test('un compte désactivé est bloqué tout de suite', async () => {
  const moi = (await api('/auth/me', { qui: 'admin' })).body._id;
  assert.equal((await api(`/users/${moi}`, { qui: 'admin', method: 'PATCH', body: { role: 'USER' } })).status, 409);
  assert.equal((await api(`/users/${ids.sara}`, { qui: 'admin', method: 'PATCH', body: { isActive: false } })).status, 200);
  assert.equal((await api('/zones', { qui: 'sara' })).status, 401);
  assert.equal((await api(`/zones/${ids.Salle}`, { qui: 'admin', method: 'DELETE' })).body.error.code, 'ZONE_IN_USE');
});

test('trop de mots de passe faux : bloqué', async () => {
  let dernier;
  for (let i = 0; i < 12; i++) dernier = await api('/auth/login', { method: 'POST', body: { email: 'a@b.ma', password: 'x' } });
  assert.equal(dernier.status, 429);
});
