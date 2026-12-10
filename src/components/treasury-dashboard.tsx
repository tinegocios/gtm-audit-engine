"use client";

import { useState } from "react";
import { HBars, KpiCard } from "@/components/charts";
import { summarizeTreasury, treasuryEntries } from "@/lib/treasury";

import type { WalletTransfer } from "@/lib/tangem";
const money = (units: number) => (units / 1e6).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 6 });
const dayLabel = (date: string) => date === "Sin fecha" ? date : `${date.slice(8)}/${date.slice(5, 7)}`;
const colors = ["#a78bfa", "#38bdf8", "#34d399", "#fbbf24", "#fb7185", "#818cf8", "#2dd4bf"];
const panel = "rounded-2xl border border-line bg-surface p-5 sm:p-6";

export function TreasuryDashboard({ transfers, address, balance, error }: { transfers: WalletTransfer[]; address: string; balance: number | null; error?: string }) {
  const entries = treasuryEntries(transfers, address);
  const summary = summarizeTreasury(entries);
  const [direction, setDirection] = useState("all");
  const [category, setCategory] = useState("all");
  const rows = [...entries].reverse().filter(row => (direction === "all" || row.direction === direction) && (category === "all" || row.category === category));
  const selected = summarizeTreasury(rows);
  const maxBalance = Math.max(...summary.daily.map(d => d.balance), 1);
  const minBalance = Math.min(0, ...summary.daily.map(d => d.balance));
  const y = (amount: number) => 180 - (amount - minBalance) / (maxBalance - minBalance) * 140;
  const x = (i: number) => summary.daily.length === 1 ? 266 : 56 + i * (420 / Math.max(1, summary.daily.length - 1));
  const maxFlow = Math.max(...summary.daily.flatMap(d => [d.income, d.expense]), 1);
  const points = summary.daily.map((d, i) => `${x(i)},${y(d.balance)}`).join(" ");
  function exportCsv() {
    const header = "Transaccion,Fecha,Tipo,Contraparte,Categoria,Concepto,USDC,Red";
    const csv = [header, ...rows.map(row => [row.txHash, row.date, row.direction === "self" ? "Interno" : row.direction === "in" ? "Ingreso" : "Egreso", row.provider, row.category, row.description, (row.direction === "out" ? "-" : "") + money(row.units), "Base Sepolia"].map(value => `"${value.replaceAll('"', '""')}"`).join(","))].join("\r\n");
    const url = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url; link.download = "tesoreria-base-sepolia.csv"; link.click();
    URL.revokeObjectURL(url);
  }
  return (
    <section className="mt-8 space-y-5" aria-labelledby="treasury-title">
      <div className="rounded-2xl border border-accent/30 bg-accent/5 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="treasury-title" className="text-xl font-bold">Tesorería interna</h2><span className="rounded-full border border-accent/30 px-3 py-1 text-xs font-semibold text-accent">ON-CHAIN · Base Sepolia</span>
        </div>
        <p className="mt-2 text-sm text-muted">Transferencias USDC leídas de la red de prueba. Historial de hasta 25 eventos de las últimas ~16 horas; estos tokens no tienen valor monetario. La red identifica direcciones: el concepto de un gasto requiere asociar una transacción con su comprobante.</p>
      </div>
      {error && <p className="rounded-xl border border-amber-400/30 p-4 text-sm text-amber-300">Historial no disponible: {error}. No se pueden calcular los flujos.</p>}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Saldo USDC on-chain" value={balance === null ? "—" : `${money(Math.round(balance * 1e6))} USDC`} hint="Saldo actual de la dirección monitoreada" tone="accent" />
        <KpiCard label="Ingresos del historial" value={error ? "—" : `+${money(summary.inflow)}`} hint="USDC recibidos · ventana consultada" tone="good" />
        <KpiCard label="Egresos del historial" value={error ? "—" : `−${money(summary.outflow)}`} hint="USDC enviados · excluye gas ETH" tone="bad" />
        <KpiCard label="Flujo neto del historial" value={error ? "—" : money(summary.balance)} hint="Ingresos − egresos; no es rentabilidad" tone="accent" />
      </div>
      {!error && entries.length === 0 && <p className="rounded-xl border border-line p-5 text-sm text-muted">Todavía no hay transferencias USDC en el historial consultado. Los gráficos aparecerán al detectar movimientos en la red.</p>}
      {!error && entries.length > 0 && <>
      <div className="grid gap-5 lg:grid-cols-2">
        <div className={panel}>
          <h3 className="font-semibold">Flujo neto acumulado</h3>
          <p className="mt-1 text-xs text-muted">Variación de USDC en el historial consultado</p>
          <svg viewBox="0 0 520 225" className="mt-4 w-full" role="img" aria-label={`Flujo neto acumulado: ${summary.daily.map(d => `${d.date}: ${money(d.balance)} USDC`).join("; ")}`}>
            {[0, 0.5, 1].map(n => <g key={n}><line x1="56" x2="476" y1={180 - n * 140} y2={180 - n * 140} stroke="#ffffff14" /><text x="48" y={184 - n * 140} textAnchor="end" fill="#aab4c3" fontSize="10">{((minBalance + (maxBalance - minBalance) * n) / 1e6).toFixed(2)}</text></g>)}
            
            <polyline points={points} fill="none" stroke="#a78bfa" strokeWidth="3" strokeLinejoin="round" />
            {summary.daily.map((d, i) => <g key={d.date}><circle cx={x(i)} cy={y(d.balance)} r="4" fill="#c4b5fd"><title>{d.date}: {money(d.balance)} USDC</title></circle><text x={x(i)} y="207" textAnchor="middle" fill="#aab4c3" fontSize="11">{dayLabel(d.date)}</text></g>)}
          </svg>
        </div>
        <div className={panel}>
          <h3 className="font-semibold">Ingresos y egresos diarios</h3>
          <div className="mt-2 flex gap-4 text-xs"><span className="text-emerald-400">● Ingresos</span><span className="text-rose-400">● Egresos</span></div>
          <svg viewBox="0 0 520 225" className="mt-4 w-full" role="img" aria-label={`Flujo diario: ${summary.daily.map(d => `${d.date}: ingresos ${money(d.income)}, egresos ${money(d.expense)} USDC`).join("; ")}`}>
            {[0, 0.5, 1].map(n => <g key={n}><line x1="56" x2="476" y1={180 - n * 140} y2={180 - n * 140} stroke="#ffffff14" /><text x="48" y={184 - n * 140} textAnchor="end" fill="#aab4c3" fontSize="10">{((maxFlow * n) / 1e6).toFixed(2)}</text></g>)}
            {summary.daily.map((d, i) => <g key={d.date}><rect x={x(i) - 16} y={180 - d.income / maxFlow * 140} width="16" height={d.income / maxFlow * 140} rx="3" fill="#34d399"><title>Ingreso: {money(d.income)} USDC</title></rect><rect x={x(i) + 4} y={180 - d.expense / maxFlow * 140} width="16" height={d.expense / maxFlow * 140} rx="3" fill="#fb7185"><title>Egreso: {money(d.expense)} USDC</title></rect><text x={x(i)} y="207" textAnchor="middle" fill="#aab4c3" fontSize="11">{dayLabel(d.date)}</text></g>)}
          </svg>
        </div>
      </div>
      <div className={panel}>
        <h3 className="font-semibold">Distribución de egresos</h3>
        <p className="mb-5 mt-1 text-xs text-muted">USDC enviados por dirección destinataria · porcentaje del total de egresos</p>
        {summary.outflow === 0 ? <p className="text-sm text-muted">Aún no se detectaron egresos USDC en esta dirección.</p> : <HBars max={summary.outflow} items={summary.providers.map((p, i) => ({ label: p.label, value: p.units, color: colors[i % colors.length], display: `${money(p.units)} USDC · ${(p.units / summary.outflow * 100).toFixed(1)}%` }))} />}
      </div>
      </>}
      <div className={panel}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><h3 className="font-semibold">Libro de movimientos</h3><p className="mt-1 text-xs text-muted">{rows.length} de {entries.length} movimientos · denominados en USDC</p></div>
          <button type="button" onClick={exportCsv} className="rounded-lg border border-line px-3 py-2 text-xs font-semibold hover:border-accent">Exportar CSV</button>
        </div>
        <div className="my-5 flex flex-wrap gap-3">
          <label className="text-xs text-muted">Tipo<select aria-label="Filtrar tipo de movimiento" value={direction} onChange={e => setDirection(e.target.value)} className="ml-2 rounded-lg border border-line bg-bg px-3 py-2 text-ink"><option value="all">Todos</option><option value="in">Ingresos</option><option value="out">Egresos</option><option value="self">Internos</option></select></label>
          <label className="text-xs text-muted">Categoría<select aria-label="Filtrar categoría" value={category} onChange={e => setCategory(e.target.value)} className="ml-2 rounded-lg border border-line bg-bg px-3 py-2 text-ink"><option value="all">Todas</option>{[...new Set(entries.map(row => row.category))].sort().map(c => <option key={c} value={c}>{c}</option>)}</select></label>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[650px] text-left text-sm">
            <caption className="sr-only">Movimientos de tesorería en USDC.</caption>
            <thead className="border-b border-line text-xs text-muted"><tr><th className="pb-3">Fecha / referencia</th><th className="pb-3">Contraparte y movimiento</th><th className="pb-3">Categoría</th><th className="pb-3 text-right">Monto</th></tr></thead>
            <tbody className="divide-y divide-line">{rows.map(row => <tr key={row.id} className="hover:bg-white/[0.02]"><td className="py-3 pr-4 text-xs text-muted"><p>{row.date}</p><p className="mt-1"><a href={`https://sepolia.basescan.org/tx/${row.txHash}`} target="_blank" rel="noreferrer" className="text-accent hover:underline">{row.txHash.slice(0, 10)}… ↗</a></p></td><td className="py-3 pr-4"><p className="font-medium">{row.provider}</p><p className="mt-1 text-xs text-muted">{row.description}</p></td><td className="py-3 pr-4 text-xs text-muted">{row.category}</td><td className={`py-3 text-right font-semibold whitespace-nowrap ${row.direction === "in" ? "text-emerald-400" : "text-rose-400"}`}>{row.direction === "self" ? "↔" : row.direction === "in" ? "+" : "−"}{money(row.units)}</td></tr>)}</tbody>
          </table>
          {rows.length === 0 && <p className="py-8 text-center text-sm text-muted">No hay movimientos con estos filtros.</p>}
        </div>
        <p className="mt-4 text-xs text-muted">Selección: ingresos {money(selected.inflow)} · egresos {money(selected.outflow)} · neto {money(selected.balance)} USDC. Los gráficos muestran todo el historial consultado; las transferencias internas no alteran el flujo.</p>
      </div>
    </section>
  );
}
