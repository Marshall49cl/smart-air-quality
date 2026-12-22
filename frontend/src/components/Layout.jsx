import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router';
import { useAuth } from '../contexts/AuthContext.jsx';
import { useNotification } from '../contexts/NotificationContext.jsx';

const LIENS = [
  ['/', 'Zones'],
  ['/comparaison', 'Comparaison'],
  ['/alertes', 'Alertes'],
  ['/commandes', 'Commandes'],
  ['/comprendre', 'Comprendre la note'],
];
const LIENS_ADMIN = [
  ['/admin/zones', 'Zones et seuils'],
  ['/admin/esp32', 'Cartes ESP32'],
  ['/admin/utilisateurs', 'Utilisateurs'],
  ['/admin/journal', "Journal d'audit"],
];

const Liens = ({ liste }) =>
  liste.map(([to, nom]) => (
    <NavLink key={to} to={to} end={to === '/'}>
      {nom}
    </NavLink>
  ));

export default function Layout() {
  const { user, deconnecter } = useAuth();
  const { connecte } = useNotification();
  const { pathname } = useLocation();
  const [ouvert, setOuvert] = useState(false);
  useEffect(() => setOuvert(false), [pathname]); // sur téléphone, le menu se ferme après un choix

  return (
    <div className="cadre">
      <a className="evitement" href="#contenu">Aller au contenu</a>
      <header className={`menu ${ouvert ? 'ouvert' : ''}`}>
        <div className="menu-tete">
          <strong className="marque">Smart Air</strong>
          <span className={`direct ${connecte ? 'oui' : ''}`}>{connecte ? 'Connecté' : 'Reconnexion…'}</span>
          <button className="menu-bouton" aria-expanded={ouvert} aria-controls="navigation" onClick={() => setOuvert(!ouvert)}>
            {ouvert ? 'Fermer' : 'Menu'}
          </button>
        </div>
        <nav id="navigation" aria-label="Navigation principale">
          <Liens liste={LIENS} />
          {user.role === 'ADMIN' && (
            <>
              <p className="menu-titre">Administration</p>
              <Liens liste={LIENS_ADMIN} />
            </>
          )}
          <div className="menu-pied">
            <NavLink to="/profil">
              {user.name}
              <small>{user.role === 'ADMIN' ? 'Administrateur' : 'Utilisateur'}</small>
            </NavLink>
            <button className="discret" onClick={deconnecter}>Se déconnecter</button>
          </div>
        </nav>
      </header>
      <main id="contenu" tabIndex={-1}>
        <Outlet />
      </main>
    </div>
  );
}
