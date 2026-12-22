import { useState } from 'react';
import { Champ, Etat, Pages, Titre } from '../components/ui.jsx';
import { dateHeure } from '../services/format.js';
import { useApi } from '../services/useApi.js';

const ACTIONS = {
  LOGIN_SUCCESS: 'Connexion',
  LOGIN_FAILED: 'Connexion refusée',
  ACCESS_DENIED: 'Accès interdit',
  PASSWORD_CHANGED: 'Mot de passe changé',
  USER_CREATED: 'Utilisateur créé',
  USER_UPDATED: 'Utilisateur modifié',
  USER_DELETED: 'Utilisateur supprimé',
  ZONE_CREATED: 'Zone créée',
  ZONE_UPDATED: 'Zone modifiée',
  ZONE_DELETED: 'Zone supprimée',
  DEVICE_CREATED: 'Carte ajoutée',
  DEVICE_UPDATED: 'Carte modifiée',
  DEVICE_DELETED: 'Carte supprimée',
  COMMAND_SENT: 'Commande envoyée',
  ALERT_ACKNOWLEDGED: 'Alerte prise en charge',
};

export default function Audit() {
  const [page, setPage] = useState(1);
  const [action, setAction] = useState('');
  const { data, ...etat } = useApi('/audit-logs', { params: { page, ...(action && { action }) } });
  return (
    <>
      <Titre texte="Qui a fait quoi, et quand. Gardé 180 jours.">Journal d'audit</Titre>
      <Champ label="Type d'action">
        {(id) => (
          <select id={id} value={action} onChange={(e) => { setAction(e.target.value); setPage(1); }}>
            <option value="">Toutes</option>
            {Object.entries(ACTIONS).map(([c, n]) => <option key={c} value={c}>{n}</option>)}
          </select>
        )}
      </Champ>
      <Etat {...etat} chargement={etat.chargement && !data} vide={data?.data.length === 0 && 'Aucune ligne.'}>
        <div className="tableau">
          <table>
            <thead><tr><th>Date</th><th>Compte</th><th>Action</th><th>Concerne</th><th>Adresse IP</th></tr></thead>
            <tbody>
              {data?.data.map((l) => (
                <tr key={l._id}>
                  <td>{dateHeure(l.createdAt)}</td>
                  <td>{l.actor}</td>
                  <td>{ACTIONS[l.action] ?? l.action}</td>
                  <td>{l.target}</td>
                  <td>{l.ip}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pages pagination={data?.pagination} onChange={setPage} />
      </Etat>
    </>
  );
}
