import type { WalletTransfer } from "./tangem";
export type TreasuryEntry = {
  id: string; date: string; direction: "in" | "out" | "self"; provider: string;
  category: string; description: string; units: number; txHash: string; timestamp: number | null;
};
const faucetTx = "0x5df391db164465d77fc59138f0ce49f69f17e47c48faf7c87f5e77a4e428efe1";
export function treasuryEntries(transfers: readonly WalletTransfer[], address: string): TreasuryEntry[] {
  const wallet = address.toLowerCase();
  return [...transfers].sort((a, b) => a.blockNumber - b.blockNumber).flatMap((t) => {
    const incoming = t.to.toLowerCase() === wallet, outgoing = t.from.toLowerCase() === wallet;
    if (!incoming && !outgoing) return [];
    const direction = incoming && outgoing ? "self" : incoming ? "in" : "out";
    const peer = incoming ? t.from : t.to;
    const units = Number(t.amountRaw ?? Math.round(t.amount * 1e6));
    if (!Number.isSafeInteger(units) || units < 0) throw new Error("Importe fuera del rango de cálculo de tesorería");
    return [{ id: `${t.txHash}:${t.logIndex ?? t.blockNumber}`, txHash: t.txHash, timestamp: t.timestamp,
      date: t.timestamp ? new Intl.DateTimeFormat("en-CA", { timeZone: "America/Mexico_City", year: "numeric", month: "2-digit", day: "2-digit" }).format(t.timestamp * 1000) : "Sin fecha",
      direction, units, provider: t.txHash.toLowerCase() === faucetTx ? "Circle Faucet" : `${peer.slice(0, 6)}…${peer.slice(-4)}`,
      category: direction === "self" ? "Interno" : t.txHash.toLowerCase() === faucetTx ? "Fondeo" : incoming ? "Entrada" : "Salida",
      description: direction === "self" ? "Transferencia a la misma dirección" : incoming ? "Transferencia USDC recibida" : "Transferencia USDC enviada" }];
  });
}
export function summarizeTreasury(rows: readonly TreasuryEntry[]) {
  let inflow = 0, outflow = 0;
  const providers = new Map<string, number>();
  for (const row of rows) {
    if (row.direction === "in") inflow += row.units;
    if (row.direction === "out") { outflow += row.units; providers.set(row.provider, (providers.get(row.provider) ?? 0) + row.units); }
  }
  let balance = 0;
  const daily = [...new Set(rows.map(row => row.date))].sort().map(date => {
    const day = rows.filter(row => row.date === date);
    const income = day.filter(row => row.direction === "in").reduce((sum, row) => sum + row.units, 0);
    const expense = day.filter(row => row.direction === "out").reduce((sum, row) => sum + row.units, 0);
    balance += income - expense;
    return { date, income, expense, balance };
  });
  return { inflow, outflow, balance: inflow - outflow, daily,
    providers: [...providers].map(([label, units]) => ({ label, units })).sort((a, b) => b.units - a.units) };
}
