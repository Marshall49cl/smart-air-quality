import { useState } from 'react';
import { useNotification } from '../contexts/NotificationContext.jsx';
import { api, messageErreur } from '../services/api.js';
import { LED } from '../services/format.js';

export function Voyant({ etat }) {
  return (
    <span className="voyant-texte">
      <i className={`voyant ${etat ?? ''}`} aria-hidden="true" />
      LED {LED[etat] ?? 'inconnue'}
    </span>
  );
}

const CHOIX = [
  ['Automatique', { mode: 'AUTO' }, "La LED suit la qualité de l'air"],
  ['Allumer', { mode: 'MANUAL', led: 'ON' }],
  ['Clignoter', { mode: 'MANUAL', led: 'BLINK' }],
  ['Éteindre', { mode: 'MANUAL', led: 'OFF' }],
];

export function CommandeLed({ device, recharger }) {
  const { notifier } = useNotification();
  const [envoi, setEnvoi] = useState(false);
  const { mode, wanted, state } = device.led;
  const attente = device.isOnline && state !== wanted;

  async function envoyer(ordre) {
    setEnvoi(true);
    try {
      await api.post(`/devices/${device._id}/commands`, ordre);
      recharger();
      setTimeout(recharger, 1000); // le temps que la carte réponde
    } catch (e) {
      notifier(messageErreur(e), 'mauvais');
    } finally {
      setEnvoi(false);
    }
  }

  return (
    <div className="led">
      <div className="led-etat">
        <Voyant etat={device.isOnline ? state : null} />
        <small>
          {!device.isOnline
            ? 'Carte hors ligne : commande impossible.'
            : attente
              ? 'Ordre envoyé, en attente de la carte…'
              : `Confirmé par la carte, mode ${mode === 'AUTO' ? 'automatique' : 'manuel'}.`}
        </small>
      </div>
      <div className="onglets" role="group" aria-label={`Commande de la LED, ${device.name}`}>
        {CHOIX.map(([nom, ordre, aide]) => (
          <button
            key={nom}
            title={aide}
            disabled={!device.isOnline || envoi}
            aria-pressed={mode === ordre.mode && (mode === 'AUTO' || wanted === ordre.led)}
            onClick={() => envoyer(ordre)}
          >
            {nom}
          </button>
        ))}
      </div>
    </div>
  );
}
