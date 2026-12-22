import { createContext, useContext, useEffect, useState } from 'react';
import { api, effacerJeton, garderJeton, lireJeton } from '../services/api.js';

const Contexte = createContext(null);
export const useAuth = () => useContext(Contexte);

// Partage l'utilisateur connecté avec toutes les pages
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // '' = prêt, sinon le message à afficher pendant l'attente
  const [attente, setAttente] = useState(lireJeton() ? 'Chargement…' : '');

  // Au rechargement de la page, on retrouve la session grâce au jeton
  useEffect(() => {
    let minuterie;
    async function retrouverSession() {
      try {
        setUser((await api.get('/auth/me')).data);
        setAttente('');
      } catch {
        if (!lireJeton()) return setAttente(''); // jeton refusé : retour à la connexion
        // Serveur éteint : on garde la session et on réessaie
        setAttente('Le serveur ne répond pas. Nouvel essai…');
        minuterie = setTimeout(retrouverSession, 2000);
      }
    }
    if (lireJeton()) retrouverSession();
    const fin = () => setUser(null);
    window.addEventListener('session-finie', fin);
    return () => {
      clearTimeout(minuterie);
      window.removeEventListener('session-finie', fin);
    };
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = user?.preferences.theme ?? 'light';
  }, [user]);

  async function connecter(email, password) {
    const r = await api.post('/auth/login', { email, password });
    garderJeton(r.data.token);
    setUser(r.data.user);
  }
  function deconnecter() {
    effacerJeton();
    setUser(null);
  }

  return <Contexte value={{ user, setUser, attente, connecter, deconnecter }}>{children}</Contexte>;
}
