import Link from "next/link";
import { connection } from "next/server";
import { Logo } from "@/components/logo";
import { WalletRefresh } from "@/components/wallet-refresh";
import { getWalletOverview } from "@/lib/tangem";

export const metadata = { title: "Wallet — GTM Audit Engine" };

function fmt(n: number | null, digits = 4) {
  if (n === null) return "—";
  return n.toLocaleString("en-US", { maximumFractionDigits: digits });
}

export default async function WalletPage() {
  await connection();
  const w = await getWalletOverview();

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-10">
      <WalletRefresh seconds={30} />
      <header className="flex items-center justify-between">
        <Link href="/"><Logo /></Link>
        <Link href="/" className="text-sm text-muted hover:text-ink">← Inicio</Link>
      </header>

      <div className="mt-8">
        <p className="text-sm font-semibold uppercase tracking-widest text-accent">Tesorería crypto</p>
        <h1 className="mt-2 text-3xl font-bold">Wallet de la plataforma</h1>
        <p className="mt-2 text-sm text-muted">
          Wallet Tangem · <span className="font-semibold text-ink">{w.chainName}</span> (testnet) · se actualiza cada 30s
        </p>
      </div>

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
          <span className="text-muted">Los pagos de auditoría llegan aquí en USDC.</span>
        </div>
      </div>

      <p className="mt-8 text-xs text-muted">
        Datos leídos directamente de la blockchain pública ({w.chainName}, chain id {w.chainId}).
        Esta página es de solo lectura; los fondos los controla tu tarjeta Tangem.
      </p>
    </main>
  );
}
