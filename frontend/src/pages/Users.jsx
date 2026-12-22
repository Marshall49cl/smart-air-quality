import { useState } from 'react';
import { Champ, Etat, Formulaire, Pages, Titre } from '../components/ui.jsx';
import { useAuth } from '../contexts/AuthContext.jsx';
import { api } from '../services/api.js';
import { useApi } from '../services/useApi.js';

export default function Users() {
  const { user: moi } = useAuth();
  const [page, setPage] = useState(1);
  const { data, recharger, ...etat } = useApi('/users', { params: { page } });
  const { data: zones } = useApi('/zones');
  const [edition, setEdition] = useState(null);
  const [suppression, setSuppression] = useState(null);
  const nomZone = (id) => zones?.data.find((z) => z._id === id)?.name;

  async function enregistrer(form) {
    const f = new FormData(form);
    const corps = {
      name: f.get('name'),
      email: f.get('email'),
      role: f.get('role') ?? edition.role,
      zones: f.getAll('zones'),
      isActive: edition._id === moi._id || f.has('isActive'),
      ...(f.get('password') && { password: f.get('password') }),
    };
    await (edition._id ? api.patch(`/users/${edition._id}`, corps) : api.post('/users', corps));
    recharger();
  }

  return (
    <>
      <Titre texte="Un utilisateur voit et commande seulement ses zones." action={<button className="principal" onClick={() => setEdition({})}>Ajouter un utilisateur</button>}>
        Utilisateurs
      </Titre>
      <Etat {...etat} recharger={recharger} chargement={etat.chargement && !data}>
        <div className="tableau">
          <table>
            <thead><tr><th>Nom</th><th>Rôle</th><th>Zones</th><th>Compte</th><th><span className="cache">Actions</span></th></tr></thead>
            <tbody>
              {data?.data.map((u) => (
                <tr key={u._id}>
                  <td><strong>{u.name}</strong><small>{u.email}</small></td>
                  <td>{u.role === 'ADMIN' ? 'Administrateur' : 'Utilisateur'}</td>
                  <td>{u.role === 'ADMIN' ? 'Toutes' : u.zones.map(nomZone).filter(Boolean).join(', ') || 'Aucune'}</td>
                  <td>{u.isActive ? 'Actif' : 'Désactivé'}</td>
                  <td className="boutons">
                    <button onClick={() => setEdition(u)}>Modifier</button>
                    <button disabled={u._id === moi._id} onClick={() => setSuppression(u)}>Supprimer</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pages pagination={data?.pagination} onChange={setPage} />
      </Etat>

      {edition && (
        <Formulaire titre={edition._id ? `Modifier ${edition.name}` : 'Nouvel utilisateur'} onFermer={() => setEdition(null)} onValider={enregistrer}>
          <Champ label="Nom" name="name" defaultValue={edition.name} minLength={2} maxLength={60} required />
          <Champ label="Email" name="email" type="email" defaultValue={edition.email} autoComplete="off" required />
          <Champ label={edition._id ? 'Nouveau mot de passe' : 'Mot de passe'} name="password" type="password" autoComplete="new-password" minLength={8} required={!edition._id} aide={edition._id ? 'Laisse vide pour ne pas le changer.' : '8 caractères minimum.'} />
          <Champ label="Rôle">
            {(id) => (
              <select id={id} name="role" defaultValue={edition.role ?? 'USER'} disabled={edition._id === moi._id}>
                <option value="USER">Utilisateur</option>
                <option value="ADMIN">Administrateur</option>
              </select>
            )}
          </Champ>
          <fieldset className="cases">
            <legend>Zones autorisées</legend>
            {zones?.data.map((z) => (
              <label key={z._id}><input type="checkbox" name="zones" value={z._id} defaultChecked={edition.zones?.includes(z._id)} /> {z.name}</label>
            ))}
          </fieldset>
          {edition._id !== moi._id && (
            <label className="case"><input type="checkbox" name="isActive" defaultChecked={edition.isActive ?? true} /> Compte actif</label>
          )}
        </Formulaire>
      )}
      {suppression && (
        <Formulaire
          titre={`Supprimer ${suppression.name} ?`}
          bouton="Supprimer"
          danger
          onFermer={() => setSuppression(null)}
          onValider={async () => { await api.delete(`/users/${suppression._id}`); recharger(); }}
        >
          <p>Cette personne ne pourra plus se connecter.</p>
        </Formulaire>
      )}
    </>
  );
}
