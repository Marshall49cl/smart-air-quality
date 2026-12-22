import { useState } from 'react';
import { Champ, Etat, Formulaire, Titre } from '../components/ui.jsx';
import { api } from '../services/api.js';
import { SEUILS_DEPART } from '../services/qualite.js';
import { useApi } from '../services/useApi.js';

const SEUILS = [
  ['co2', 'CO₂ (ppm)', [['warn', 'Moyen à partir de'], ['crit', 'Mauvais à partir de']]],
  ['pm25', 'Particules PM2.5 (µg/m³)', [['warn', 'Moyen à partir de'], ['crit', 'Mauvais à partir de']]],
  ['temperature', 'Température (°C)', [['min', 'Minimum'], ['max', 'Maximum']]],
  ['humidity', 'Humidité (%)', [['min', 'Minimum'], ['max', 'Maximum']]],
];

function lireZone(form) {
  const f = new FormData(form);
  const thresholds = {};
  for (const [cle, , bornes] of SEUILS) {
    thresholds[cle] = Object.fromEntries(bornes.map(([b]) => [b, Number(f.get(`${cle}.${b}`))]));
  }
  return { name: f.get('name'), description: f.get('description'), thresholds };
}

export default function Zones() {
  const { data, recharger, ...etat } = useApi('/zones');
  const [edition, setEdition] = useState(null); // {} = nouvelle zone
  const [suppression, setSuppression] = useState(null);
  const zones = data?.data ?? [];
  const seuils = edition?.thresholds ?? SEUILS_DEPART;

  return (
    <>
      <Titre texte="Chaque zone a ses propres seuils. Ils décident du niveau et des alertes." action={<button className="principal" onClick={() => setEdition({})}>Ajouter une zone</button>}>
        Zones et seuils
      </Titre>
      <Etat {...etat} recharger={recharger} chargement={etat.chargement && !data} vide={zones.length === 0 && 'Aucune zone pour le moment.'}>
        <div className="tableau">
          <table>
            <thead><tr><th>Zone</th><th>CO₂</th><th>PM2.5</th><th>Température</th><th>Humidité</th><th>Cartes</th><th><span className="cache">Actions</span></th></tr></thead>
            <tbody>
              {zones.map((z) => (
                <tr key={z._id}>
                  <td><strong>{z.name}</strong><small>{z.description}</small></td>
                  <td>{z.thresholds.co2.warn} / {z.thresholds.co2.crit}</td>
                  <td>{z.thresholds.pm25.warn} / {z.thresholds.pm25.crit}</td>
                  <td>{z.thresholds.temperature.min} à {z.thresholds.temperature.max}</td>
                  <td>{z.thresholds.humidity.min} à {z.thresholds.humidity.max}</td>
                  <td>{z.devices.length}</td>
                  <td className="boutons">
                    <button onClick={() => setEdition(z)}>Modifier</button>
                    <button onClick={() => setSuppression(z)}>Supprimer</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Etat>

      {edition && (
        <Formulaire
          titre={edition._id ? `Modifier ${edition.name}` : 'Nouvelle zone'}
          onFermer={() => setEdition(null)}
          onValider={async (form) => {
            const corps = lireZone(form);
            await (edition._id ? api.patch(`/zones/${edition._id}`, corps) : api.post('/zones', corps));
            recharger();
          }}
        >
          <Champ label="Nom" name="name" defaultValue={edition.name} minLength={2} maxLength={60} required />
          <Champ label="Description" name="description" defaultValue={edition.description} maxLength={200} />
          {SEUILS.map(([cle, nom, bornes]) => (
            <fieldset key={cle}>
              <legend>{nom}</legend>
              {bornes.map(([b, label]) => (
                <Champ key={b} label={label} name={`${cle}.${b}`} type="number" step="any" defaultValue={seuils[cle][b]} required />
              ))}
            </fieldset>
          ))}
        </Formulaire>
      )}
      {suppression && (
        <Formulaire
          titre={`Supprimer ${suppression.name} ?`}
          bouton="Supprimer"
          danger
          onFermer={() => setSuppression(null)}
          onValider={async () => { await api.delete(`/zones/${suppression._id}`); recharger(); }}
        >
          <p>Ses mesures et ses alertes seront effacées. C'est définitif.</p>
        </Formulaire>
      )}
    </>
  );
}
