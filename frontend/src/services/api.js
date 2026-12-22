import axios from 'axios';

const CLE = 'smart-air-jeton';
// sessionStorage : le jeton disparaît quand on ferme l'onglet
export const lireJeton = () => sessionStorage.getItem(CLE);
export const garderJeton = (jeton) => sessionStorage.setItem(CLE, jeton);
export const effacerJeton = () => sessionStorage.removeItem(CLE);

export const api = axios.create({ baseURL: '/api', timeout: 15000 });

// Avant chaque requête : on ajoute le jeton
api.interceptors.request.use((config) => {
  const jeton = lireJeton();
  if (jeton) config.headers.Authorization = `Bearer ${jeton}`;
  return config;
});

// Après chaque erreur : session finie → retour à la connexion
api.interceptors.response.use(null, (erreur) => {
  if (erreur.response?.status === 401 && lireJeton()) {
    effacerJeton();
    window.dispatchEvent(new Event('session-finie'));
  }
  return Promise.reject(erreur);
});

// Transforme une erreur technique en phrase lisible
export function messageErreur(e) {
  const erreur = e.response?.data?.error;
  if (!erreur) return 'Le serveur ne répond pas. Vérifie qu’il est lancé.';
  const details = Array.isArray(erreur.details)
    ? erreur.details.filter((d) => d.message).map((d) => d.message).join(' ')
    : '';
  return [erreur.message, details].filter(Boolean).join(' ');
}
