import { NIVEAUX } from '../services/format.js';

// Positions fixes des grains de poussière, bien réparties sur toute la vitre
const GRAINS = Array.from({ length: 48 }, (_, i) => ({
  x: ((i + 1) * 75.49) % 100,
  y: ((i + 1) * 56.98) % 100,
  r: 0.5 + ((i * 7) % 5) * 0.22,
}));

// La « vitre » : claire quand l'air est bon, de plus en plus brouillée quand l'indice monte.
// Le voile suit l'indice, les grains suivent les particules PM2.5.
export default function Pane({ mesure, children }) {
  const classe = mesure ? NIVEAUX[mesure.level].classe : 'inconnu';
  const voile = mesure ? Math.min(1, (mesure.index / 120) ** 1.8) : 0; // presque rien tant que l’air est bon
  const grains = mesure ? Math.min(GRAINS.length, Math.round(mesure.pm25)) : 0;
  return (
    <div className={`vitre ${classe}`}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <rect className="ciel" width="100" height="100" />
        <rect className="voile" width="100" height="100" style={{ opacity: voile }} />
      </svg>
      <svg className="grains" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        {GRAINS.slice(0, grains).map((g, i) => (
          <circle key={i} cx={g.x} cy={g.y} r={g.r} />
        ))}
      </svg>
      <div className="vitre-contenu">{children}</div>
    </div>
  );
}
