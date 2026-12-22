import { Link } from 'react-router';
import { Voyant } from '../components/Led.jsx';
import Mesures from '../components/Mesures.jsx';
import Pane from '../components/Pane.jsx';
import { Etat, Niveau } from '../components/ui.jsx';
import { useAuth } from '../contexts/AuthContext.jsx';
import { ilYa } from '../services/format.js';
import { useApi } from '../services/useApi.js';

function Zone({ zone }) {
  const { current, devices } = zone;
  const enLigne = devices.filter((d) => d.isOnline);
  return (
    <li>
      <Link to={`/zones/${zone._id}`} className="zone">
        <Pane mesure={current}>
          <span className="vitre-indice">{current ? current.index : '–'}</span>
          <Niveau level={current?.level} />
        </Pane>
        <div className="zone-texte">
          <h2>{zone.name}</h2>
          {current ? (
            <Mesures mesure={current} seuils={zone.thresholds} />
          ) : (
            <p className="hors-ligne">
              {devices.length === 0
                ? 'Aucune carte ESP32 dans cette zone.'
                : enLigne.length
                  ? 'Carte en ligne, en attente de mesures.'
                  : `Carte hors ligne. Vue ${ilYa(devices[0].lastSeenAt)}.`}
            </p>
          )}
          <p className="zone-pied">
            {enLigne[0] && <Voyant etat={enLigne[0].led.state} />}
            {current?.source === 'simulated' && <span className="simule">Données simulées</span>}
          </p>
        </div>
      </Link>
    </li>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const { data, ...etat } = useApi('/zones', { direct: ['device'] });
  const zones = [...(data?.data ?? [])].sort((a, b) => (b.current?.index ?? -1) - (a.current?.index ?? -1));
  const pire = zones[0];
  const aAerer = pire?.current && pire.current.level !== 'GOOD';
  const mesurees = zones.some((z) => z.current);

  return (
    <Etat
      {...etat}
      vide={
        zones.length === 0 &&
        (user.role === 'ADMIN' ? (
          <p>Aucune zone. <Link to="/admin/zones">Crée la première zone</Link>.</p>
        ) : (
          <p>Aucune zone ne t'est attribuée. Demande à un administrateur.</p>
        ))
      }
    >
      <section className="verdict" aria-live="polite">
        <h1>
          {aAerer ? <>À aérer d'abord&nbsp;: {pire.name}</> : mesurees ? "L'air est bon partout" : 'Aucune mesure en ce moment'}
        </h1>
        {aAerer ? (
          <ul>{pire.advice.map((c) => <li key={c}>{c}</li>)}</ul>
        ) : (
          <p>{mesurees ? 'Aucune zone ne demande une action.' : 'Allume une carte ESP32 pour recevoir des mesures.'}</p>
        )}
      </section>
      <ul className="zones">{zones.map((z) => <Zone key={z._id} zone={z} />)}</ul>
      <p className="legende">
        Plus la note est haute, plus l'air est mauvais (de 0 à 150). <Link to="/comprendre">Comment la note est calculée</Link>
      </p>
    </Etat>
  );
}
