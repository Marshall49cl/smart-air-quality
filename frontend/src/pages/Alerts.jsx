import { useState } from 'react';
import { Etat, Onglets, Pages, Titre } from '../components/ui.jsx';
import { useNotification } from '../contexts/NotificationContext.jsx';
import { api, messageErreur } from '../services/api.js';
import { dateHeure } from '../services/format.js';
import { useApi } from '../services/useApi.js';

const FILTRES = { OPEN: 'À traiter', ACKNOWLEDGED: 'Prises en charge', CLOSED: 'Terminées', ALL: 'Toutes' };
const ETATS = { OPEN: 'À traiter', ACKNOWLEDGED: 'Prise en charge', CLOSED: 'Terminée' };

export default function Alerts() {
  const { notifier } = useNotification();
  const [filtre, setFiltre] = useState('OPEN');
  const [page, setPage] = useState(1);
  const params = { page, ...(filtre !== 'ALL' && { status: filtre }) };
  const { data, recharger, ...etat } = useApi('/alerts', { params, auto: true });

  async function acquitter(a) {
    try {
      await api.post(`/alerts/${a._id}/acknowledgement`);
    } catch (e) {
      notifier(messageErreur(e), 'mauvais');
    }
    recharger();
  }

  return (
    <>
      <Titre texte="Une alerte se termine toute seule quand la mesure redevient normale.">Alertes</Titre>
      <Onglets legende="Filtrer" options={FILTRES} valeur={filtre} onChange={(f) => { setFiltre(f); setPage(1); }} />
      <Etat {...etat} recharger={recharger} chargement={etat.chargement && !data} vide={data?.data.length === 0 && (filtre === 'OPEN' ? 'Rien à traiter.' : 'Aucune alerte ici.')}>
        <ul className="liste">
          {data?.data.map((a) => (
            <li key={a._id} className={a.severity === 'CRITICAL' ? 'mauvais' : 'moyen'}>
              <div>
                <strong>{a.message}</strong>
                <small>
                  {a.zone?.name ?? 'Zone supprimée'} · {a.severity === 'CRITICAL' ? 'Grave' : 'Attention'} · {dateHeure(a.openedAt)}
                  {a.closedAt && ` → ${dateHeure(a.closedAt)}`}
                  {a.acknowledgedBy && ` · vue par ${a.acknowledgedBy.name}`}
                </small>
              </div>
              {a.status === 'OPEN' ? <button onClick={() => acquitter(a)}>Je m'en occupe</button> : <span className="etiquette">{ETATS[a.status]}</span>}
            </li>
          ))}
        </ul>
        <Pages pagination={data?.pagination} onChange={setPage} />
      </Etat>
    </>
  );
}
