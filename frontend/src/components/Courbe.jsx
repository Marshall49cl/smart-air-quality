import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { MESURES, nombre } from '../services/format.js';

// Lignes de seuil à dessiner selon la mesure choisie
function lignes(cle, seuils) {
  if (cle === 'index') return [[50, 'Moyen', 'moyen'], [100, 'Mauvais', 'mauvais']];
  const s = seuils[cle];
  if ('warn' in s) return [[s.warn, 'Moyen', 'moyen'], [s.crit, 'Mauvais', 'mauvais']];
  return [[s.min, 'Min', 'moyen'], [s.max, 'Max', 'moyen']];
}

export default function Courbe({ points, cle, seuils, longue }) {
  const { nom, unite } = MESURES[cle];
  const data = points.map((p) => ({ ...p, t: new Date(p.timestamp).getTime() }));
  const heure = (t, complet) =>
    new Date(t).toLocaleString('fr-FR', {
      ...(longue || complet ? { day: '2-digit', month: 'short' } : {}),
      ...(!longue || complet ? { hour: '2-digit', minute: '2-digit' } : {}),
    });
  const valeurs = data.map((p) => p[cle]);
  const reperes = lignes(cle, seuils);
  return (
    <figure className="courbe" aria-label={`${nom} : minimum ${nombre(Math.min(...valeurs))}, maximum ${nombre(Math.max(...valeurs))} ${unite}`}>
      <ResponsiveContainer width="100%" height={300}>
        <LineChart data={data} margin={{ top: 12, right: 12, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--trait)" />
          <XAxis dataKey="t" type="number" scale="time" domain={['dataMin', 'dataMax']} tickFormatter={(t) => heure(t)} minTickGap={48} tick={{ fill: "var(--encre-3)" }} tickLine={false} axisLine={false} />
          <YAxis width={48} tick={{ fill: "var(--encre-3)" }} tickLine={false} axisLine={false} domain={cle === 'temperature' || cle === 'humidity' ? ['auto', 'auto'] : [0, 'auto']} tickFormatter={(n) => nombre(n, 0)} />
          {reperes.map(([y, label, classe]) => (
            <ReferenceLine key={label} y={y} stroke={`var(--${classe})`} strokeDasharray="4 4" label={{ value: label, position: 'insideTopLeft', fill: `var(--${classe}-texte)`, fontSize: 12 }} />
          ))}
          <Tooltip
            isAnimationActive={false}
            labelFormatter={(t) => heure(t, true)}
            formatter={(v) => [`${nombre(v)} ${unite}`, nom]}
            contentStyle={{ background: 'var(--feuille)', border: '1px solid var(--trait-fort)', borderRadius: 6, color: 'var(--encre)' }}
          />
          <Line dataKey={cle} stroke="var(--accent)" strokeWidth={2} dot={data.length < 3} activeDot={{ r: 4 }} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </figure>
  );
}
