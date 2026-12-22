import { AuditLog } from '../models/index.js';

// Écrit une ligne dans le journal. Une panne du journal ne doit pas bloquer l'utilisateur.
export async function journaliser(req, action, target = '', details = null, acteur = req.user) {
  try {
    await AuditLog.create({
      user: acteur?._id ?? null,
      actor: acteur?.email ?? 'inconnu',
      action,
      target: String(target),
      details,
      ip: req.ip,
    });
  } catch (e) {
    console.error("Journal d'audit :", e.message);
  }
}
