import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router';
import Courbe from '../components/Courbe.jsx';
import { CommandeLed } from '../components/Led.jsx';
import Mesures from '../components/Mesures.jsx';
import Pane from '../components/Pane.jsx';
import { Etat, Niveau, Onglets, Periode } from '../components/ui.jsx';
import { useAuth } from '../contexts/AuthContext.jsx';
import { debutPeriode, ilYa, MESURES, nombre } from '../services/format.js';
import { useApi } from '../services/useApi.js';

const NOMS = Object.fromEntries(Object.entries(MESURES).map(([c, m]) => [c, m.nom]));

function Historique({ zone }) {
  const { user } = useAuth();
  const [periode, setPeriode] = useState(user.preferences.defaultPeriod);
  const [cle, setCle] = useState('index');
  const [dates, setDates] = useState(null); // période choisie à la main

  const params = useMemo(
    () =>
      dates
        ? { zone: zone._id, from: new Date(`${dates.from}T00:00:00`), to: new Date(`${dates.to}T23:59:59`) }
        : { zone: zone._id, from: debutPeriode(periode) },
    [zone._id, periode, dates],
  );
  const { data, ...etat } = useApi('/measurements', { params, direct: dates ? [] : ['device'] });
  const points = data?.data ?? [];
  const mesures = points.reduce((n, p) => n + p.count, 0);
  const simulees = points.reduce((n, p) => n + p.simulated, 0);

  function choisirDates(e) {
    e.preventDefault();
    const f = new FormData(e.target);
    setDates({ from: f.get('from'), to: f.get('to') });
  }

  return (
    <section className="bloc">
      <div className="bloc-tete">
        <h2>Historique</h2>
        <Periode valeur={dates ? null : periode} onChange={(p) => { setDates(null); setPeriode(p); }} />
      </div>
      <div className="bloc-tete">
        <Onglets legende="Mesure affichée" options={NOMS} valeur={cle} onChange={setCle} />
        <form className="dates" onSubmit={choisirDates}>
          <label>Du <input type="date" name="from" required /></label>
          <label>au <input type="date" name="to" required /></label>
          <button>Afficher</button>
        </form>
      </div>
      <Etat {...etat} chargement={etat.chargement && !data} vide={points.length === 0 && 'Aucune mesure sur cette période.'}>
        <Courbe points={points} cle={cle} seuils={zone.thresholds} longue={Boolean(dates) || periode === '7d' || periode === '30d'} />
        <p className="legende">
          {nombre(mesures)} mesures, moyenne par tranche de {data?.bucketMinutes} min.{' '}
          {simulees === mesures ? 'Toutes sont simulées.' : simulees > 0 ? `${nombre(simulees)} sont simulées.` : 'Toutes sont réelles.'}
        </p>
      </Etat>
    </section>
  );
}

export default function ZoneDetail() {
  const { id } = useParams();
  const { data: zone, ...etat } = useApi(`/zones/${id}`, { direct: ['device'] });
  const c = zone?.current;
  return (
    <>
      <Link to="/" className="retour">Toutes les zones</Link>
      <Etat {...etat} chargement={etat.chargement && !zone}>
        {zone && (
          <>
            <section className="fiche">
              <Pane mesure={c}>
                <span className="vitre-indice">{c ? c.index : '–'}</span>
                <Niveau level={c?.level} />
              </Pane>
              <div>
                <h1>{zone.name}</h1>
                {zone.description && <p>{zone.description}</p>}
                {c && <Mesures mesure={c} seuils={zone.thresholds} detail />}
                <h2>Que faire</h2>
                {c ? <ul className="conseils">{zone.advice.map((t) => <li key={t}>{t}</li>)}</ul> : <p>Pas de mesure en ce moment.</p>}
                <p className="legende"><Link to="/comprendre">Comment la note est calculée</Link></p>
              </div>
            </section>
            {zone.devices.map((d) => (
              <section className="bloc" key={d._id}>
                <div className="bloc-tete">
                  <h2>{d.name}</h2>
                  <span className={`connexion-etat ${d.isOnline ? 'oui' : ''}`}>
                    {d.isOnline ? 'En ligne' : `Hors ligne, vue ${ilYa(d.lastSeenAt)}`}
                  </span>
                </div>
                <CommandeLed device={d} />
              </section>
            ))}
            <Historique zone={zone} />
          </>
        )}
      </Etat>
    </>
  );
}
