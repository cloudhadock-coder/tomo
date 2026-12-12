export type Barra = { rotulo: string; valor: number };

/** Barras simples em SVG. Acessível por texto (aria-label resume todos os valores). */
export function BarChart({ dados, titulo, unidade = "" }: { dados: Barra[]; titulo: string; unidade?: string }) {
  const max = Math.max(...dados.map((d) => d.valor), 1);
  const W = 30 * dados.length, H = 150, topo = 18;
  const resumo = `${titulo}: ${dados.map((d) => `${d.rotulo} ${d.valor}${unidade}`).join(", ")}`;
  return (
    <svg role="img" aria-label={resumo} viewBox={`0 0 ${W} ${H + 20}`} className="block w-full max-w-full overflow-visible text-fg">
      <line x1="0" x2={W} y1={H} y2={H} stroke="currentColor" strokeWidth="2" />
      {dados.map((d, i) => {
        const h = Math.round((d.valor / max) * (H - topo));
        const x = i * 30 + 4;
        return (
          <g key={d.rotulo}>
            {d.valor > 0 && <rect x={x} y={H - h} width="22" height={h} className="fill-primary" stroke="currentColor" strokeWidth="1.5" />}
            {d.valor > 0 && <text x={x + 11} y={H - h - 4} textAnchor="middle" fontSize="10" fontWeight="800" fill="currentColor">{d.valor}</text>}
            <text x={x + 11} y={H + 14} textAnchor="middle" fontSize="10" fill="currentColor">{d.rotulo}</text>
          </g>
        );
      })}
    </svg>
  );
}
