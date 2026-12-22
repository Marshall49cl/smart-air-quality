import { useCallback, useEffect, useRef, useState } from 'react';
import { api, messageErreur } from './api.js';
import { useLive } from '../contexts/LiveContext.jsx';

// Charge une adresse de l'API, et la recharge quand un des événements « direct » arrive.
//   const { data, erreur, chargement, recharger } = useApi('/zones', { direct: ['device'] });
export function useApi(chemin, { params, direct = [] } = {}) {
  const [etat, setEtat] = useState({ data: null, erreur: '', chargement: true });
  const cle = JSON.stringify(params ?? {});
  const numero = useRef(0);

  const recharger = useCallback(async () => {
    const mien = ++numero.current; // si deux réponses se croisent, seule la dernière compte
    try {
      const r = await api.get(chemin, { params: JSON.parse(cle) });
      if (mien === numero.current) setEtat({ data: r.data, erreur: '', chargement: false });
    } catch (e) {
      if (mien === numero.current) setEtat((avant) => ({ ...avant, erreur: messageErreur(e), chargement: false }));
    }
  }, [chemin, cle]);

  useEffect(() => {
    setEtat((avant) => ({ ...avant, chargement: true }));
    recharger();
    return () => numero.current++;
  }, [recharger]);

  useLive(direct, recharger);
  return { ...etat, recharger };
}
