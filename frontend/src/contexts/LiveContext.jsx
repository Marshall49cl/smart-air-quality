import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { lireJeton } from '../services/api.js';
import { useAuth } from './AuthContext.jsx';

const Contexte = createContext(null);
export const useLiveContext = () => useContext(Contexte);

// Garde la ligne directe avec le serveur ouverte et affiche les notifications
export function LiveProvider({ children }) {
  const { user } = useAuth();
  const [socket, setSocket] = useState(null);
  const [enDirect, setEnDirect] = useState(false);
  const [messages, setMessages] = useState([]);
  const choix = useRef(user.preferences.notifications);
  choix.current = user.preferences.notifications;

  const notifier = useCallback((texte, type = 'info') => {
    const id = crypto.randomUUID?.() ?? String(Math.random());
    setMessages((l) => [...l.slice(-3), { id, texte, type }]);
    setTimeout(() => setMessages((l) => l.filter((m) => m.id !== id)), 6000);
  }, []);

  useEffect(() => {
    const s = io({ auth: (envoyer) => envoyer({ token: lireJeton() }) });
    s.on('connect', () => setEnDirect(true));
    s.on('disconnect', (raison) => {
      setEnDirect(false);
      // Le serveur a coupé (droits modifiés) : on se reconnecte avec les nouveaux droits
      if (raison === 'io server disconnect') setTimeout(() => s.connect(), 500);
    });
    s.on('alert', (a) => {
      if (a.status !== 'OPEN' || choix.current === 'NONE') return;
      if (choix.current === 'CRITICAL' && a.severity !== 'CRITICAL') return;
      notifier(a.zoneName ? `${a.zoneName}, ${a.message}` : a.message, a.severity === 'CRITICAL' ? 'mauvais' : 'moyen');
    });
    setSocket(s);
    return () => s.close();
  }, [user._id, notifier]);

  return (
    <Contexte value={{ socket, enDirect, notifier }}>
      {children}
      <div className="notifications" role="status">
        {messages.map((m) => (
          <p key={m.id} className={`notification ${m.type}`}>{m.texte}</p>
        ))}
      </div>
    </Contexte>
  );
}

// Appelle « action » quand un de ces événements arrive (au plus une fois par seconde),
// et aussi au retour de la connexion, pour rattraper ce qu'on a manqué.
export function useLive(evenements, action) {
  const { socket } = useLiveContext();
  const cle = evenements.join(' ');
  useEffect(() => {
    if (!socket || !cle) return;
    let minuterie = null;
    const prevenir = () => {
      minuterie ??= setTimeout(() => {
        minuterie = null;
        action();
      }, 1000);
    };
    const noms = [...cle.split(' '), 'connect'];
    for (const n of noms) socket.on(n, prevenir);
    return () => {
      clearTimeout(minuterie);
      for (const n of noms) socket.off(n, prevenir);
    };
  }, [socket, cle, action]);
}
