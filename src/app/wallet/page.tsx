import Link from "next/link";
import { connection } from "next/server";
import { TreasuryDashboard } from "@/components/treasury-dashboard";
import { Logo } from "@/components/logo";
import { WalletRefresh } from "@/components/wallet-refresh";
import { getWalletOverview, getWalletActivity } from "@/lib/tangem";

export const metadata = { title: "Wallet — GTM Audit Engine" };

function fmt(n: number | null, digits = 4) {
  if (n === null) return "—";
  return n.toLocaleString("en-US", { maximumFractionDigits: digits });
}

export default async function WalletPage() {
  await connection();
  const [w, activity] = await Promise.all([getWalletOverview(), getWalletActivity()]);
  const short = (a: string) => `${a.slice(0, 6)}…${a.slice(-4)}`;

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-10">
      <WalletRefresh seconds={30} />
      <header className="flex items-center justify-between">
        <Link href="/"><Logo /></Link>
        <Link href="/" className="text-sm text-muted hover:text-ink">← Inicio</Link>
      </header>

      <div className="mt-8">
        <p className="text-sm font-semibold uppercase tracking-widest text-accent">Tesorería crypto</p>
        <h1 className="mt-2 text-3xl font-bold">Tesorería de la plataforma</h1>
        <p className="mt-2 text-sm text-muted">
          Wallet monitoreada · <span className="font-semibold text-ink">{w.chainName}</span> · se actualiza cada 30s
        </p>
      </div>

      <TreasuryDashboard transfers={activity.transfers} address={w.address} balance={w.usdcBalance} error={activity.error} />

      <section className="mt-12 border-t border-line pt-8" aria-label="Wallet on-chain">
        <h2 className="text-xl font-bold">Wallet on-chain · Base Sepolia</h2>
        <p className="mt-2 text-sm text-muted">Saldos y transferencias registradas en la blockchain. Estos fondos no tienen valor monetario.</p>
      {w.error && (
        <div className="mt-6 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-300">
          {w.error}
        </div>
      )}

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-line bg-surface p-6">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">ETH (gas)</p>
          <p className="mt-2 text-3xl font-bold text-ink">{fmt(w.ethBalance, 6)}</p>
          <p className="mt-1 text-sm text-muted">Ether · {w.chainName}</p>
        </div>
        <div className="rounded-2xl border border-line bg-surface p-6">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">USDC (cobros)</p>
          <p className="mt-2 text-3xl font-bold text-ink">{fmt(w.usdcBalance, 2)}</p>
          <p className="mt-1 text-sm text-muted">USD Coin · {w.chainName}</p>
        </div>
      </div>

      <div className="mt-6 rounded-2xl border border-line bg-surface p-6">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted">Dirección de recepción</p>
        <code className="mt-2 block break-all rounded-lg bg-bg px-4 py-3 text-sm text-accent">{w.address}</code>
        <div className="mt-4 flex flex-wrap gap-3 text-sm">
          <a href={w.explorerUrl} target="_blank" rel="noreferrer" className="text-accent hover:underline">
            Ver en explorer ↗
          </a>
          <span className="text-muted">·</span>
          <span className="text-muted">Dirección de recepción de USDC.</span>
        </div>
      </div>

      <div className="mt-6 rounded-2xl border border-line bg-surface p-6">
        <div className="flex items-center justify-between">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">Movimientos recientes (USDC)</p>
          <p className="text-xs text-muted">últimas ~16h</p>
        </div>
        {activity.error && <p className="mt-3 text-sm text-amber-300">{activity.error}</p>}
        {!activity.error && activity.transfers.length === 0 && (
          <p className="mt-3 text-sm text-muted">Sin movimientos todavía. Los pagos de auditorías y transferencias aparecerán aquí.</p>
        )}
        {activity.transfers.length > 0 && (
          <div className="mt-4 flex flex-col divide-y divide-line">
            {activity.transfers.map((t) => {
              const incoming = t.to.toLowerCase() === w.address.toLowerCase();
              return (
                <a
                  key={t.txHash + t.blockNumber}
                  href={`https://sepolia.basescan.org/tx/${t.txHash}`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-between gap-4 py-3 hover:bg-white/[0.02]"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-ink">
                      <span className={incoming ? "text-emerald-400" : "text-rose-400"}>{incoming ? "↓" : "↑"}</span>{" "}
                      {incoming ? `De ${short(t.from)}` : `Para ${short(t.to)}`}
                    </p>
                    <p className="mt-0.5 text-xs text-muted">
                      {t.timestamp ? new Date(t.timestamp * 1000).toLocaleString("es-MX", { timeZone: "America/Mexico_City" }) : `bloque ${t.blockNumber}`}
                    </p>
                  </div>
                  <p className={`shrink-0 text-sm font-bold ${incoming ? "text-emerald-400" : "text-rose-400"}`}>
                    {incoming ? "+" : "−"}{t.amount.toFixed(2)} USDC
                  </p>
                </a>
              );
            })}
          </div>
        )}
      </div>

      <p className="mt-8 text-xs text-muted">
        Datos leídos directamente de la blockchain pública ({w.chainName}, chain id {w.chainId}).
        Consulta de solo lectura; no ejecuta pagos ni firma transferencias.
      </p>
      </section>
    </main>
  );
}
