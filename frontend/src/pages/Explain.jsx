import { useState } from 'react';
import Pane from '../components/Pane.jsx';
import { Niveau, Titre } from '../components/ui.jsx';
import { nombre } from '../services/format.js';
import { niveau, notePolluant, SEUILS_DEPART } from '../services/qualite.js';

const { co2: S_CO2, pm25: S_PM } = SEUILS_DEPART;

function Curseur({ nom, unite, valeur, max, pas, note, onChange }) {
  return (
    <label className="curseur">
      <span>{nom}</span>
      <strong>{nombre(valeur)} {unite}</strong>
      <input type="range" min="0" max={max} step={pas} value={valeur} onChange={(e) => onChange(Number(e.target.value))} />
      <span>Note : {Math.floor(note)}</span>
      <Niveau level={niveau(note)} />
    </label>
  );
}

export default function Explain() {
  const [co2, setCo2] = useState(500);
  const [pm25, setPm25] = useState(40);
  const noteCo2 = notePolluant(co2, S_CO2);
  const notePm = notePolluant(pm25, S_PM);
  const pire = Math.max(noteCo2, notePm);
  const index = Math.floor(pire);

  return (
    <div className="explication">
      <Titre texte="Trois étapes : on mesure, on note, on garde la pire note.">Comprendre la note</Titre>

      <section>
        <h2>1. On mesure deux polluants</h2>
        <p><strong>Le CO₂</strong> est le gaz qu'on rejette en respirant. Il monte quand une salle est pleine et fermée.</p>
        <p><strong>Les PM2.5</strong> sont des poussières très fines : fumée, pollution, craie.</p>
        <p>
          La température et l'humidité ne changent pas la note. Elles servent au confort : le site prévient s'il fait trop
          chaud, trop froid, trop sec ou trop humide.
        </p>
      </section>

      <section>
        <h2>2. Chaque polluant reçoit une note</h2>
        <div className="tableau">
          <table>
            <thead>
              <tr><th>Niveau</th><th>Note</th><th>CO₂ (ppm)</th><th>PM2.5 (µg/m³)</th><th>LED en mode automatique</th></tr>
            </thead>
            <tbody>
              <tr><td><Niveau level="GOOD" /></td><td>0 à 49</td><td>moins de {S_CO2.warn}</td><td>moins de {S_PM.warn}</td><td>éteinte</td></tr>
              <tr><td><Niveau level="MEDIUM" /></td><td>50 à 99</td><td>de {S_CO2.warn} à moins de {S_CO2.crit}</td><td>de {S_PM.warn} à moins de {S_PM.crit}</td><td>clignote</td></tr>
              <tr><td><Niveau level="BAD" /></td><td>100 à 150</td><td>{S_CO2.crit} et plus</td><td>{S_PM.crit} et plus</td><td>allumée</td></tr>
            </tbody>
          </table>
        </div>
        <p>Ce sont les limites de départ. Un administrateur peut les changer pour chaque zone.</p>
        <p>Pour redescendre, la LED attend que la note passe 5 points sous la limite. Ainsi, elle ne change pas sans arrêt.</p>
      </section>

      <section>
        <h2>3. La pire note décide</h2>
        <p>On ne fait pas la moyenne : un bon CO₂ ne doit pas cacher une salle pleine de fumée.</p>
        <div className="essai">
          <div>
            <h3>Essaie toi-même</h3>
            <Curseur nom="CO₂" unite="ppm" valeur={co2} max={3000} pas={10} note={noteCo2} onChange={setCo2} />
            <Curseur nom="PM2.5" unite="µg/m³" valeur={pm25} max={80} pas={1} note={notePm} onChange={setPm25} />
            <p aria-live="polite">
              {Math.floor(noteCo2) === Math.floor(notePm)
                ? 'Les deux polluants ont la même note.'
                : `C'est ${noteCo2 > notePm ? 'le CO₂ qui décide' : 'la poussière (PM2.5) qui décide'}, car sa note est la plus haute.`}
            </p>
          </div>
          <Pane mesure={{ index, level: niveau(pire), pm25 }}>
            <span className="vitre-indice">{index}</span>
            <Niveau level={niveau(pire)} />
          </Pane>
        </div>
      </section>

      <p className="legende">Cette note a été créée pour ce projet. Ce n'est pas un indice officiel.</p>
    </div>
  );
}
