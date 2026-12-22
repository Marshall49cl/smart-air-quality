import { useState } from 'react';
import { Champ, Titre } from '../components/ui.jsx';
import { useAuth } from '../contexts/AuthContext.jsx';
import { useLiveContext } from '../contexts/LiveContext.jsx';
import { api, messageErreur } from '../services/api.js';
import { PERIODES } from '../services/format.js';

export default function Profile() {
  const { user, setUser } = useAuth();
  const { notifier } = useLiveContext();
  const [erreur, setErreur] = useState('');

  async function envoyer(e, donnees, message) {
    e.preventDefault();
    const form = e.target;
    setErreur('');
    try {
      const r = await api.patch('/auth/me', donnees(new FormData(form)));
      setUser(r.data);
      notifier(message, 'bon');
      if (form.dataset.vider) form.reset();
    } catch (err) {
      setErreur(messageErreur(err));
    }
  }
  const preferences = (f) => ({
    name: f.get('name'),
    preferences: { theme: f.get('theme'), defaultPeriod: f.get('defaultPeriod'), notifications: f.get('notifications') },
  });
  const motDePasse = (f) => ({ currentPassword: f.get('currentPassword'), newPassword: f.get('newPassword') });
  const p = user.preferences;

  return (
    <>
      <Titre texte={user.email}>Mon profil</Titre>
      {erreur && <p className="erreur" role="alert">{erreur}</p>}
      <div className="deux">
        <form className="bloc" onSubmit={(e) => envoyer(e, preferences, 'Préférences enregistrées.')}>
          <h2>Préférences</h2>
          <Champ label="Nom" name="name" defaultValue={user.name} minLength={2} maxLength={60} required />
          <Champ label="Apparence">
            {(id) => <select id={id} name="theme" defaultValue={p.theme}><option value="light">Claire</option><option value="dark">Sombre</option></select>}
          </Champ>
          <Champ label="Période affichée par défaut">
            {(id) => <select id={id} name="defaultPeriod" defaultValue={p.defaultPeriod}>{Object.entries(PERIODES).map(([c, n]) => <option key={c} value={c}>{n}</option>)}</select>}
          </Champ>
          <Champ label="Notifications à l'écran">
            {(id) => (
              <select id={id} name="notifications" defaultValue={p.notifications}>
                <option value="ALL">Toutes les alertes</option>
                <option value="CRITICAL">Alertes graves seulement</option>
                <option value="NONE">Aucune</option>
              </select>
            )}
          </Champ>
          <button className="principal">Enregistrer</button>
        </form>
        <form className="bloc" data-vider="1" onSubmit={(e) => envoyer(e, motDePasse, 'Mot de passe changé.')}>
          <h2>Mot de passe</h2>
          <Champ label="Mot de passe actuel" name="currentPassword" type="password" autoComplete="current-password" required />
          <Champ label="Nouveau mot de passe" name="newPassword" type="password" autoComplete="new-password" minLength={8} aide="8 caractères minimum." required />
          <button className="principal">Changer le mot de passe</button>
        </form>
      </div>
    </>
  );
}
