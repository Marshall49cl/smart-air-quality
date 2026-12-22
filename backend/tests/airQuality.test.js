import test from 'node:test';
import assert from 'node:assert/strict';
import * as site from '../../frontend/src/services/qualite.js';
import { calculerIndice, choisirLed, conseils, trouverDepassements } from '../src/services/airQuality.js';

const seuils = {
  co2: { warn: 800, crit: 1500 },
  pm25: { warn: 15, crit: 35 },
  temperature: { min: 18, max: 28 },
  humidity: { min: 30, max: 70 },
};
const mesure = (x = {}) => ({ co2: 500, pm25: 5, temperature: 22, humidity: 50, ...x });

test('air propre : niveau bon, aucun dépassement', () => {
  assert.equal(calculerIndice(mesure(), seuils).level, 'GOOD');
  assert.deepEqual(trouverDepassements(mesure(), seuils), []);
  assert.match(conseils(mesure(), seuils)[0], /Rien à faire/);
});

test('exactement au seuil : le niveau et l’alerte sont d’accord', () => {
  for (const [co2, level, severity] of [
    [799, 'GOOD', undefined],
    [800, 'MEDIUM', 'WARNING'],
    [1499, 'MEDIUM', 'WARNING'],
    [1500, 'BAD', 'CRITICAL'],
  ]) {
    assert.equal(calculerIndice(mesure({ co2 }), seuils).level, level, `CO2 ${co2}`);
    assert.equal(trouverDepassements(mesure({ co2 }), seuils)[0]?.severity, severity, `CO2 ${co2}`);
  }
});

test('le pire polluant décide, et la note ne dépasse pas 150', () => {
  assert.equal(calculerIndice(mesure({ pm25: 40 }), seuils).level, 'BAD');
  assert.equal(calculerIndice(mesure({ co2: 9999, pm25: 999 }), seuils).index, 150);
});

test('la LED suit le niveau, avec une marge pour redescendre', () => {
  assert.deepEqual([49, 50, 99, 100].map((i) => choisirLed(i, 'OFF')), ['OFF', 'BLINK', 'BLINK', 'ON']);
  assert.deepEqual([99, 95, 94].map((i) => choisirLed(i, 'ON')), ['ON', 'ON', 'BLINK']);
  assert.deepEqual([49, 45, 44].map((i) => choisirLed(i, 'BLINK')), ['BLINK', 'BLINK', 'OFF']);
});

test('la page « Comprendre la note » utilise le même calcul que le serveur', () => {
  for (let co2 = 0; co2 <= 3000; co2 += 50) {
    for (let pm25 = 0; pm25 <= 80; pm25 += 5) {
      const pire = Math.max(site.notePolluant(co2, seuils.co2), site.notePolluant(pm25, seuils.pm25));
      assert.deepEqual(calculerIndice(mesure({ co2, pm25 }), seuils), { index: Math.floor(pire), level: site.niveau(pire) });
    }
  }
  assert.deepEqual(site.SEUILS_DEPART, seuils);
});
