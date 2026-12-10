"use client";

import { useState } from "react";
import { HBars, KpiCard } from "@/components/charts";
import { summarizeTreasury, TREASURY_DEMO } from "@/lib/treasury-demo";

const money = (cents: number) => (cents / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const colors = ["#a78bfa", "#38bdf8", "#34d399", "#fbbf24", "#fb7185", "#818cf8", "#2dd4bf"];
const summary = summarizeTreasury(TREASURY_DEMO);
const panel = "rounded-2xl border border-line bg-surface p-5 sm:p-6";

export function TreasuryDashboard() {
  const [direction, setDirection] = useState("all");
  const [category, setCategory] = useState("all");
  const rows = [...TREASURY_DEMO].reverse().filter(row => (direction === "all" || row.direction === direction) && (category === "all" || row.category === category));
  const selected = summarizeTreasury(rows);
  const maxBalance = Math.max(...summary.daily.map(d => d.balance), 1);
  const maxFlow = Math.max(...summary.daily.flatMap(d => [d.income, d.expense]), 1);
  const points = summary.daily.map((d, i) => `${56 + i * 70},${180 - d.balance / maxBalance * 140}`).join(" ");
  function exportCsv() {
    const header = "Referencia,Fecha,Tipo,Proveedor,Categoria,Concepto,USDC,Origen";
    const csv = [header, ...rows.map(row => [row.id, row.date, row.direction === "in" ? "Ingreso" : "Egreso", row.provider, row.category, row.description, (row.direction === "in" ? "" : "-") + money(row.cents), "SIMULADO"].map(value => `"${value.replaceAll('"', '""')}"`).join(","))].join("\r\n");
    const url = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url; link.download = "tesoreria-demo-2026-12-03-a-09.csv"; link.click();
    URL.revokeObjectURL(url);
  }
  return (
    <section className="mt-8 space-y-5" aria-labelledby="treasury-title">
      <div className="rounded-2xl border border-accent/30 bg-accent/5 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="treasury-title" className="text-xl font-bold">Tesorería interna</h2>
          <span className="rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-1 text-xs font-semibold text-amber-300">DEMO · movimientos simulados</span>
        </div>
        <p className="mt-2 text-sm text-muted">3–9 dic 2026 · Escenario de cobros y pagos operativos en USDC. Los importes son ficticios y no representan tarifas ni pagos efectuados a estos proveedores. Este saldo es independiente de la wallet on-chain.</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Saldo simulado" value={`${money(summary.balance)} USDC`} hint="Capital + cobros − gastos" tone="accent" />
        <KpiCard label="Ingresos simulados" value={`+${money(summary.inflow)}`} hint={`${money(summary.revenue)} en reportes · ${money(summary.funding)} de capital`} tone="good" />
        <KpiCard label="Gastos simulados" value={`−${money(summary.outflow)}`} hint={`${summary.providers.length} servicios · importes ficticios`} tone="bad" />
        <KpiCard label="Resultado operativo demo" value={`${money(summary.revenue - summary.outflow)}`} hint="Cobros de reportes − gastos; excluye capital" tone="good" />
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <div className={panel}>
          <h3 className="font-semibold">Evolución del saldo</h3>
          <p className="mt-1 text-xs text-muted">Saldo acumulado al cierre · USDC simulados</p>
          <svg viewBox="0 0 520 225" className="mt-4 w-full" role="img" aria-label={`Evolución del saldo simulado: ${summary.daily.map(d => `${d.date}: ${money(d.balance)} USDC`).join("; ")}`}>
            {[0, 0.5, 1].map(n => <g key={n}><line x1="56" x2="476" y1={180 - n * 140} y2={180 - n * 140} stroke="#ffffff14" /><text x="48" y={184 - n * 140} textAnchor="end" fill="#aab4c3" fontSize="10">{Math.round(maxBalance * n / 100)}</text></g>)}
            <polygon points={`56,180 ${points} 476,180`} fill="#a78bfa18" />
            <polyline points={points} fill="none" stroke="#a78bfa" strokeWidth="3" strokeLinejoin="round" />
            {summary.daily.map((d, i) => <g key={d.date}><circle cx={56 + i * 70} cy={180 - d.balance / maxBalance * 140} r="4" fill="#c4b5fd"><title>{d.date}: {money(d.balance)} USDC simulados</title></circle><text x={56 + i * 70} y="207" textAnchor="middle" fill="#aab4c3" fontSize="11">{Number(d.date.slice(-2))} dic</text></g>)}
          </svg>
        </div>
        <div className={panel}>
          <h3 className="font-semibold">Ingresos y egresos diarios</h3>
          <div className="mt-2 flex gap-4 text-xs"><span className="text-emerald-400">● Ingresos (incluye capital)</span><span className="text-rose-400">● Egresos</span></div>
          <svg viewBox="0 0 520 225" className="mt-4 w-full" role="img" aria-label={`Flujo diario simulado: ${summary.daily.map(d => `${d.date}: ingresos ${money(d.income)}, egresos ${money(d.expense)} USDC`).join("; ")}`}>
            {[0, 0.5, 1].map(n => <g key={n}><line x1="56" x2="476" y1={180 - n * 140} y2={180 - n * 140} stroke="#ffffff14" /><text x="48" y={184 - n * 140} textAnchor="end" fill="#aab4c3" fontSize="10">{Math.round(maxFlow * n / 100)}</text></g>)}
            {summary.daily.map((d, i) => <g key={d.date}><rect x={40 + i * 70} y={180 - d.income / maxFlow * 140} width="16" height={d.income / maxFlow * 140} rx="3" fill="#34d399"><title>Ingreso: {money(d.income)} USDC simulados</title></rect><rect x={60 + i * 70} y={180 - d.expense / maxFlow * 140} width="16" height={d.expense / maxFlow * 140} rx="3" fill="#fb7185"><title>Egreso: {money(d.expense)} USDC simulados</title></rect><text x={56 + i * 70} y="207" textAnchor="middle" fill="#aab4c3" fontSize="11">{Number(d.date.slice(-2))} dic</text></g>)}
          </svg>
        </div>
      </div>
      <div className={panel}>
        <h3 className="font-semibold">¿En qué se utiliza la tesorería?</h3>
        <p className="mb-5 mt-1 text-xs text-muted">Distribución del gasto simulado por plataforma · porcentaje del total de egresos</p>
        <HBars max={summary.outflow} items={summary.providers.map((p, i) => ({ label: p.label, value: p.cents, color: colors[i % colors.length], display: `${money(p.cents)} USDC · ${(p.cents / summary.outflow * 100).toFixed(1)}%` }))} />
      </div>
      <div className={panel}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><h3 className="font-semibold">Libro de movimientos demo</h3><p className="mt-1 text-xs text-muted">{rows.length} de {TREASURY_DEMO.length} movimientos · todos simulados · denominados en USDC</p></div>
          <button type="button" onClick={exportCsv} className="rounded-lg border border-line px-3 py-2 text-xs font-semibold hover:border-accent">Exportar CSV demo</button>
        </div>
        <div className="my-5 flex flex-wrap gap-3">
          <label className="text-xs text-muted">Tipo<select aria-label="Filtrar tipo de movimiento" value={direction} onChange={e => setDirection(e.target.value)} className="ml-2 rounded-lg border border-line bg-bg px-3 py-2 text-ink"><option value="all">Todos</option><option value="in">Ingresos</option><option value="out">Egresos</option></select></label>
          <label className="text-xs text-muted">Categoría<select aria-label="Filtrar categoría" value={category} onChange={e => setCategory(e.target.value)} className="ml-2 rounded-lg border border-line bg-bg px-3 py-2 text-ink"><option value="all">Todas</option>{[...new Set(TREASURY_DEMO.map(row => row.category))].sort().map(c => <option key={c} value={c}>{c}</option>)}</select></label>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[650px] text-left text-sm">
            <caption className="sr-only">Movimientos ficticios de tesorería en USDC. No son transacciones blockchain.</caption>
            <thead className="border-b border-line text-xs text-muted"><tr><th className="pb-3">Fecha / referencia</th><th className="pb-3">Plataforma y concepto</th><th className="pb-3">Categoría</th><th className="pb-3 text-right">Monto demo</th></tr></thead>
            <tbody className="divide-y divide-line">{rows.map(row => <tr key={row.id} className="hover:bg-white/[0.02]"><td className="py-3 pr-4 text-xs text-muted"><p>{Number(row.date.slice(-2))} dic 2026</p><p className="mt-1">{row.id} · Simulado</p></td><td className="py-3 pr-4"><p className="font-medium">{row.provider}</p><p className="mt-1 text-xs text-muted">{row.description}</p></td><td className="py-3 pr-4 text-xs text-muted">{row.category}</td><td className={`py-3 text-right font-semibold whitespace-nowrap ${row.direction === "in" ? "text-emerald-400" : "text-rose-400"}`}>{row.direction === "in" ? "+" : "−"}{money(row.cents)}</td></tr>)}</tbody>
          </table>
          {rows.length === 0 && <p className="py-8 text-center text-sm text-muted">No hay movimientos con estos filtros.</p>}
        </div>
        <p className="mt-4 text-xs text-muted">Selección: ingresos {money(selected.inflow)} · egresos {money(selected.outflow)} · neto {money(selected.balance)} USDC. Los gráficos muestran la semana completa.</p>
      </div>
    </section>
  );
}
