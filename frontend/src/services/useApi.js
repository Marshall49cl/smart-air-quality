import { useEffect, useState } from 'react';
import { api, messageErreur } from './api.js';

// Charge une adresse de l'API et garde le résultat.
//   const { data, erreur, chargement, recharger } = useApi('/zones', { auto: true });
// auto : recharger tout seul toutes les 5 secondes
export function useApi(chemin, { params = {}, auto = false } = {}) {
  const [data, setData] = useState(null);
  const [erreur, setErreur] = useState('');
  const [chargement, setChargement] = useState(true);
  const [numero, setNumero] = useState(0);

  // Changer le numéro relance l'appel ci-dessous
  const recharger = () => setNumero((n) => n + 1);

  // React compare les dépendances : un texte identique ne relance pas l'appel
  const texteParams = JSON.stringify(params);

  useEffect(() => {
    let abandonne = false; // vrai si la page a changé avant la réponse
    api
      .get(chemin, { params: JSON.parse(texteParams) })
      .then((res) => {
        if (abandonne) return;
        setData(res.data);
        setErreur('');
        setChargement(false);
      })
      .catch((e) => {
        if (abandonne) return;
        setErreur(messageErreur(e));
        setChargement(false);
      });
    return () => {
      abandonne = true;
    };
  }, [chemin, texteParams, numero]);

  useEffect(() => {
    if (!auto) return;
    const minuterie = setInterval(recharger, 5000);
    return () => clearInterval(minuterie);
  }, [auto]);

  return { data, erreur, chargement, recharger };
}
