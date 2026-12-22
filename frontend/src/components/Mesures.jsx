import { MESURES, nombre } from '../services/format.js';
import { indication } from '../services/qualite.js';

// Les 4 mesures d'une zone, avec une indication pour chacune
export default function Mesures({ mesure, seuils, detail }) {
  return (
    <dl className={detail ? 'valeurs grandes' : 'valeurs'}>
      {['co2', 'pm25', 'temperature', 'humidity'].map((cle) => {
        const { classe, nom, aide } = indication(cle, mesure[cle], seuils);
        return (
          <div key={cle}>
            <dt>{MESURES[cle].nom}</dt>
            <dd>
              {nombre(mesure[cle])} <small>{MESURES[cle].unite}</small>
              <span className={`indication ${classe}`}>{nom}</span>
              {detail && <small className="aide">{aide}</small>}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}
