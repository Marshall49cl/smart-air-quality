import { createContext, useContext, useEffect, useState } from 'react';
import { api } from '../services/api.js';
import { useAuth } from './AuthContext.jsx';

const Contexte = createContext(null);
export const useNotification = () => useContext(Contexte);

// Affiche les petits messages en bas de l'écran.
// Toutes les 5 secondes, on demande au serveur s'il y a de nouvelles alertes.
export function NotificationProvider({ children }) {
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [connecte, setConnecte] = useState(true);
  const choix = user.preferences.notifications; // ALL, CRITICAL ou NONE

  // Affiche un message pendant 6 secondes
  function notifier(texte, type = 'info') {
    const id = Date.now() + Math.random();
    setMessages((liste) => [...liste.slice(-3), { id, texte, type }]);
    setTimeout(() => setMessages((liste) => liste.filter((m) => m.id !== id)), 6000);
  }

  useEffect(() => {
    let dejaVues = null; // null = premier appel : on ne notifie pas les anciennes alertes

    function chercherAlertes() {
      api
        .get('/alerts', { params: { status: 'OPEN' } })
        .then((res) => {
          setConnecte(true);
          const alertes = res.data.data;
          for (const a of alertes) {
            const grave = a.severity === 'CRITICAL';
            const nouvelle = dejaVues && !dejaVues.includes(a._id + a.severity);
            if (nouvelle && (choix === 'ALL' || (choix === 'CRITICAL' && grave))) {
              notifier(`${a.zone.name}, ${a.message}`, grave ? 'mauvais' : 'moyen');
            }
          }
          dejaVues = alertes.map((a) => a._id + a.severity);
        })
        .catch(() => setConnecte(false));
    }

    chercherAlertes();
    const minuterie = setInterval(chercherAlertes, 5000);
    return () => clearInterval(minuterie); // en quittant : on arrête la minuterie
  }, [user._id, choix]);

  return (
    <Contexte value={{ notifier, connecte }}>
      {children}
      <div className="notifications" role="status">
        {messages.map((m) => (
          <p key={m.id} className={`notification ${m.type}`}>{m.texte}</p>
        ))}
      </div>
    </Contexte>
  );
}
