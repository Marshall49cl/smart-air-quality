// Petits éléments réutilisés dans toutes les pages
import { useState } from 'react';
import { messageErreur } from '../services/api.js';
import { NIVEAUX, PERIODES } from '../services/format.js';

export function Titre({ children, texte, action }) {
  return (
    <div className="titre">
      <div>
        <h1>{children}</h1>
        {texte && <p>{texte}</p>}
      </div>
      {action}
    </div>
  );
}

// Gère les 3 cas communs : chargement, erreur, liste vide
export function Etat({ chargement, erreur, vide, recharger, children }) {
  if (erreur) {
    return (
      <div className="vide" role="alert">
        <p>{erreur}</p>
        {recharger && <button onClick={recharger}>Réessayer</button>}
      </div>
    );
  }
  if (chargement) return <p className="vide">Chargement…</p>;
  if (vide) return <div className="vide">{vide}</div>;
  return children;
}

export function Niveau({ level }) {
  const n = NIVEAUX[level];
  return n ? <span className={`etiquette ${n.classe}`}>{n.nom}</span> : <span className="etiquette">Sans mesure</span>;
}

export function Onglets({ legende, options, valeur, onChange }) {
  return (
    <div className="onglets" role="group" aria-label={legende}>
      {Object.entries(options).map(([cle, nom]) => (
        <button key={cle} type="button" aria-pressed={cle === valeur} onClick={() => onChange(cle)}>
          {nom}
        </button>
      ))}
    </div>
  );
}

export const Periode = (props) => <Onglets legende="Période" options={PERIODES} {...props} />;

// Un champ de formulaire : l'étiquette entoure le champ, donc un clic dessus le sélectionne
export function Champ({ label, aide, children, ...props }) {
  return (
    <label className="champ">
      <span>{label}</span>
      {children ? children : <input {...props} />}
      {aide && <small>{aide}</small>}
    </label>
  );
}

// Fenêtre de formulaire : <dialog> gère le clavier (Échap, focus) tout seul
export function Formulaire({ titre, bouton = 'Enregistrer', onFermer, onValider, danger, children }) {
  const [erreur, setErreur] = useState('');
  const [envoi, setEnvoi] = useState(false);

  // Appelée par React quand la fenêtre apparaît
  function ouvrir(fenetre) {
    if (fenetre && !fenetre.open) fenetre.showModal();
  }

  async function envoyer(e) {
    e.preventDefault();
    setEnvoi(true);
    setErreur('');
    try {
      await onValider(e.target);
      onFermer();
    } catch (err) {
      setErreur(messageErreur(err));
      setEnvoi(false);
    }
  }

  return (
    <dialog ref={ouvrir} onCancel={(e) => { e.preventDefault(); onFermer(); }} aria-label={titre}>
      <form onSubmit={envoyer}>
        <h2>{titre}</h2>
        {children}
        {erreur && <p className="erreur" role="alert">{erreur}</p>}
        <div className="actions">
          <button type="button" onClick={onFermer}>Annuler</button>
          <button className={danger ? 'danger' : 'principal'} disabled={envoi}>{envoi ? 'Envoi…' : bouton}</button>
        </div>
      </form>
    </dialog>
  );
}

export function Pages({ pagination, onChange }) {
  if (!pagination || pagination.totalPages <= 1) return null;
  const { page, totalPages, totalItems } = pagination;
  return (
    <div className="pages">
      <button disabled={page <= 1} onClick={() => onChange(page - 1)}>Précédent</button>
      <span>Page {page} sur {totalPages} ({totalItems} lignes)</span>
      <button disabled={page >= totalPages} onClick={() => onChange(page + 1)}>Suivant</button>
    </div>
  );
}
