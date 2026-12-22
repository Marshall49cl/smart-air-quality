import { useState } from 'react';
import { Champ } from '../components/ui.jsx';
import Pane from '../components/Pane.jsx';
import { useAuth } from '../contexts/AuthContext.jsx';
import { messageErreur } from '../services/api.js';

export default function Login() {
  const { connecter } = useAuth();
  const [email, setEmail] = useState('');
  const [motDePasse, setMotDePasse] = useState('');
  const [erreur, setErreur] = useState('');
  const [envoi, setEnvoi] = useState(false);

  async function envoyer(e) {
    e.preventDefault();
    setEnvoi(true);
    setErreur('');
    try {
      await connecter(email, motDePasse);
    } catch (err) {
      setErreur(err.response?.status === 422 ? 'Écris un email et un mot de passe valides.' : messageErreur(err));
      setEnvoi(false);
    }
  }

  return (
    <main className="connexion">
      <form onSubmit={envoyer}>
        <strong className="marque">Smart Air</strong>
        <h1>Quelle salle faut-il aérer&nbsp;?</h1>
        <Champ label="Email" name="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" required />
        <Champ label="Mot de passe" name="password" type="password" value={motDePasse} onChange={(e) => setMotDePasse(e.target.value)} autoComplete="current-password" required />
        {erreur && <p className="erreur" role="alert">{erreur}</p>}
        <button className="principal" disabled={envoi}>{envoi ? 'Connexion…' : 'Se connecter'}</button>
        <small>Les comptes sont créés par un administrateur.</small>
      </form>
      <div className="croisee" aria-hidden="true">
        <Pane mesure={{ level: 'GOOD', index: 12, pm25: 2 }} />
        <Pane mesure={{ level: 'MEDIUM', index: 62, pm25: 18 }} />
        <Pane mesure={{ level: 'GOOD', index: 25, pm25: 6 }} />
        <Pane mesure={{ level: 'BAD', index: 112, pm25: 44 }} />
      </div>
    </main>
  );
}
