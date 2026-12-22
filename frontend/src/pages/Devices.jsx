import { useState } from 'react';
import { Champ, Etat, Formulaire, Titre } from '../components/ui.jsx';
import { Voyant } from '../components/Led.jsx';
import { api } from '../services/api.js';
import { ilYa } from '../services/format.js';
import { useApi } from '../services/useApi.js';

export default function Devices() {
  const { data, recharger, ...etat } = useApi('/devices', { direct: ['device'] });
  const { data: zones } = useApi('/zones');
  const [edition, setEdition] = useState(null);
  const [suppression, setSuppression] = useState(null);
  const devices = data?.data ?? [];

  return (
    <>
      <Titre texte="Une carte doit être enregistrée ici, sinon ses messages sont ignorés." action={<button className="principal" onClick={() => setEdition({})}>Ajouter une carte</button>}>
        Cartes ESP32
      </Titre>
      <Etat {...etat} recharger={recharger} chargement={etat.chargement && !data} vide={devices.length === 0 && 'Aucune carte enregistrée.'}>
        <div className="tableau">
          <table>
            <thead><tr><th>Carte</th><th>Zone</th><th>Connexion</th><th>LED</th><th><span className="cache">Actions</span></th></tr></thead>
            <tbody>
              {devices.map((d) => (
                <tr key={d._id}>
                  <td><strong>{d.name}</strong><small>{d.deviceId}</small></td>
                  <td>{d.zone?.name ?? 'Aucune'}</td>
                  <td><span className={`connexion-etat ${d.isOnline ? 'oui' : ''}`}>{d.isOnline ? 'En ligne' : 'Hors ligne'}</span><small>Vue {ilYa(d.lastSeenAt)}</small></td>
                  <td><Voyant etat={d.isOnline ? d.led.state : null} /></td>
                  <td className="boutons">
                    <button onClick={() => setEdition(d)}>Modifier</button>
                    <button onClick={() => setSuppression(d)}>Supprimer</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Etat>

      {edition && (
        <Formulaire
          titre={edition._id ? `Modifier ${edition.name}` : 'Nouvelle carte'}
          onFermer={() => setEdition(null)}
          onValider={async (form) => {
            const f = new FormData(form);
            const corps = { name: f.get('name'), zone: f.get('zone') || null };
            await (edition._id
              ? api.patch(`/devices/${edition._id}`, corps)
              : api.post('/devices', { ...corps, deviceId: f.get('deviceId') }));
            recharger();
          }}
        >
          {!edition._id && (
            <Champ label="Identifiant (deviceId)" name="deviceId" pattern="[A-Za-z0-9_\-]{3,40}" placeholder="esp32-04" aide="Le même que dans le code de la carte." required />
          )}
          <Champ label="Nom" name="name" defaultValue={edition.name} minLength={2} maxLength={60} required />
          <Champ label="Zone">
            {(id) => (
              <select id={id} name="zone" key={zones ? 'pret' : 'attente'} defaultValue={edition.zone?._id ?? ''}>
                <option value="">Aucune</option>
                {zones?.data.map((z) => <option key={z._id} value={z._id}>{z.name}</option>)}
              </select>
            )}
          </Champ>
        </Formulaire>
      )}
      {suppression && (
        <Formulaire
          titre={`Supprimer ${suppression.name} ?`}
          bouton="Supprimer"
          danger
          onFermer={() => setSuppression(null)}
          onValider={async () => { await api.delete(`/devices/${suppression._id}`); recharger(); }}
        >
          <p>Ses prochains messages seront ignorés. L'historique de la zone est gardé.</p>
        </Formulaire>
      )}
    </>
  );
}
