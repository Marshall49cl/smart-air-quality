import { useState } from 'react';
import { Etat, Pages, Titre } from '../components/ui.jsx';
import { useAuth } from '../contexts/AuthContext.jsx';
import { dateHeure, LED } from '../services/format.js';
import { useApi } from '../services/useApi.js';

const ETATS = { SENT: ['En attente', 'moyen'], CONFIRMED: ['Confirmée', 'bon'], TIMEOUT: ['Sans réponse', 'mauvais'] };

export default function Commands() {
  const { user } = useAuth();
  const [page, setPage] = useState(1);
  const { data, ...etat } = useApi('/commands', { params: { page }, direct: ['command'] });
  const admin = user.role === 'ADMIN';
  return (
    <>
      <Titre texte={admin ? 'Ordres envoyés aux LED par tous les utilisateurs.' : 'Les ordres que tu as envoyés aux LED.'}>Commandes</Titre>
      <Etat {...etat} chargement={etat.chargement && !data} vide={data?.data.length === 0 && 'Aucune commande. Ouvre une zone pour commander sa LED.'}>
        <div className="tableau">
          <table>
            <thead><tr><th>Date</th><th>Zone</th><th>Carte</th><th>Ordre</th>{admin && <th>Par</th>}<th>Résultat</th></tr></thead>
            <tbody>
              {data?.data.map((c) => (
                <tr key={c._id}>
                  <td>{dateHeure(c.createdAt)}</td>
                  <td>{c.zone?.name ?? '–'}</td>
                  <td>{c.deviceId}</td>
                  <td>{c.mode === 'AUTO' ? 'Mode automatique' : `LED ${LED[c.led]}`}</td>
                  {admin && <td>{c.user?.name ?? 'Compte supprimé'}</td>}
                  <td><span className={`etiquette ${ETATS[c.status][1]}`}>{ETATS[c.status][0]}</span></td>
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
