import { useState } from 'react';
import { Link } from 'react-router';
import { Etat, Periode, Titre } from '../components/ui.jsx';
import { useAuth } from '../contexts/AuthContext.jsx';
import { debutPeriode, nombre } from '../services/format.js';
import { useApi } from '../services/useApi.js';

function Barre({ good, medium, bad }) {
  const texte = `${nombre(good, 0)} % bon, ${nombre(medium, 0)} % moyen, ${nombre(bad, 0)} % mauvais`;
  return (
    <div className="repartition">
      <div className="barre" role="img" aria-label={texte}>
        <i className="bon" style={{ width: `${good}%` }} />
        <i className="moyen" style={{ width: `${medium}%` }} />
        <i className="mauvais" style={{ width: `${bad}%` }} />
      </div>
      <small>{texte}</small>
    </div>
  );
}

export default function Compare() {
  const { user } = useAuth();
  const [periode, setPeriode] = useState(user.preferences.defaultPeriod);
  const [debut, setDebut] = useState(debutPeriode(periode));
  const { data, ...etat } = useApi('/stats/ranking', { params: { from: debut } });

  function changerPeriode(p) {
    setPeriode(p);
    setDebut(debutPeriode(p));
  }

  const lignes = data?.data ?? [];
  return (
    <>
      <Titre texte="De la zone la plus saine à la plus polluée, selon l'indice moyen." action={<Periode valeur={periode} onChange={changerPeriode} />}>
        Comparaison des zones
      </Titre>
      <Etat {...etat} vide={lignes.length === 0 && 'Aucune mesure sur cette période.'}>
        <ol className="classement">
          {lignes.map((l) => (
            <li key={l.zone._id}>
              <span className="rang">{l.rank}</span>
              <div className="classement-nom">
                <Link to={`/zones/${l.zone._id}`}>{l.zone.name}</Link>
                <small>CO₂ {nombre(l.avgCo2, 0)} ppm · PM2.5 {nombre(l.avgPm25)} µg/m³ · pire indice {l.maxIndex}</small>
              </div>
              <Barre {...l} />
              <strong className="classement-indice">{nombre(l.avgIndex, 0)}<small>indice moyen</small></strong>
            </li>
          ))}
        </ol>
      </Etat>
    </>
  );
}
