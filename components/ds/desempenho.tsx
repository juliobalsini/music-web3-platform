import { indiceDoMaiorDia, rotuloAcessivel, textoVariacao, type Kpi } from "@/lib/desempenho";

/** Anel de KPI (#322): SVG, número grande no centro, rótulo embaixo e variação ▲▼; animação some com prefers-reduced-motion. */
function AnelKpi({ kpi }: { kpi: Kpi }) {
  const tam = 96;
  const esp = 8;
  const r = (tam - esp) / 2;
  const c = 2 * Math.PI * r;
  const v = Number.isFinite(kpi.fracao) ? Math.min(1, Math.max(0, kpi.fracao)) : 0;
  const subiu = (kpi.variacao ?? 0) > 0;
  return (
    <li role="img" aria-label={rotuloAcessivel(kpi)} className="flex min-w-0 flex-col items-center gap-1.5 rounded-[var(--ds-raio)] bg-[var(--ds-surface)] px-2 py-3">
      <div className="relative grid place-items-center" style={{ width: tam, height: tam }} aria-hidden="true">
        <svg width={tam} height={tam} viewBox={`0 0 ${tam} ${tam}`} className="-rotate-90">
          <circle cx={tam / 2} cy={tam / 2} r={r} fill="none" stroke="var(--ds-surface-2)" strokeWidth={esp} />
          <circle className="ds-anel" cx={tam / 2} cy={tam / 2} r={r} fill="none" stroke="var(--ds-destaque)" strokeWidth={esp} strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - v)} />
        </svg>
        <span className="absolute text-2xl font-bold tabular-nums text-[var(--ds-texto)]">{kpi.valor}</span>
      </div>
      <span aria-hidden="true" className="w-full truncate text-center text-sm text-[var(--ds-texto-2)]">{kpi.rotulo}</span>
      <span aria-hidden="true" className={`min-h-4 text-xs font-semibold tabular-nums ${subiu ? "text-[var(--ds-destaque)]" : "text-[var(--ds-texto-2)]"}`}>{textoVariacao(kpi.variacao)}</span>
    </li>
  );
}

/** Grade de 2 colunas com anéis de KPI. */
export function AneisKpi({ kpis, rotulo }: { kpis: Kpi[]; rotulo: string }) {
  return (
    <ul aria-label={rotulo} className="grid grid-cols-2 gap-2">
      {kpis.map((k) => <AnelKpi key={k.rotulo} kpi={k} />)}
    </ul>
  );
}

/** 7 colunas verticais compactas por dia; o maior dia em destaque; valor visível sob cada coluna e no title (hover). */
export function ColunasPorDia({ dados, rotulo, unidade }: { dados: { rotulo: string; valor: number }[]; rotulo: string; unidade: string }) {
  const max = Math.max(1, ...dados.map((d) => (Number.isFinite(d.valor) ? d.valor : 0)));
  const maior = indiceDoMaiorDia(dados.map((d) => d.valor));
  return (
    <ul aria-label={rotulo} className="flex h-36 items-end gap-1.5 rounded-[var(--ds-raio)] bg-[var(--ds-surface)] px-3 pb-2 pt-3">
      {dados.map((d, i) => (
        <li key={`${d.rotulo}-${i}`} aria-label={`${d.rotulo}: ${d.valor} ${unidade}`} title={`${d.valor} ${unidade}`} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1">
          <span aria-hidden="true" className="text-xs tabular-nums text-[var(--ds-texto-2)]">{d.valor}</span>
          <div className="flex w-full flex-1 items-end">
            <div className={`w-full rounded-t ${i === maior ? "bg-[var(--ds-destaque)]" : "bg-[var(--ds-texto-2)] opacity-60"}`} style={{ height: `${Math.max(d.valor > 0 ? 4 : 1, (d.valor / max) * 100)}%` }} />
          </div>
          <span aria-hidden="true" className={`text-xs ${i === maior ? "font-bold text-[var(--ds-texto)]" : "text-[var(--ds-texto-2)]"}`}>{d.rotulo}</span>
        </li>
      ))}
    </ul>
  );
}
