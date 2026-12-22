import { ApiError } from './errors.js';

// Vérifie req.body, req.query ou req.params avec un schéma zod.
// Le résultat propre est rangé dans req.valid : les contrôleurs n'utilisent que lui.
export const valider = (schemas) => (req, res, next) => {
  req.valid = {};
  for (const [partie, schema] of Object.entries(schemas)) {
    const r = schema.safeParse(req[partie] ?? {});
    if (!r.success) {
      const details = r.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }));
      return next(new ApiError(422, 'VALIDATION_ERROR', 'Données invalides.', details));
    }
    req.valid[partie] = r.data;
  }
  next();
};
