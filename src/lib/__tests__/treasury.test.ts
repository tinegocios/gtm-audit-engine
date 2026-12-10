import { describe, expect, it } from "vitest";
import { summarizeTreasury, treasuryEntries } from "../treasury";
import type { WalletTransfer } from "../tangem";
const wallet = "0x1111111111111111111111111111111111111111";
const peer = "0x2222222222222222222222222222222222222222";
const tx = (from: string, to: string, raw: string, block: number): WalletTransfer => ({ from, to, amount: Number(raw) / 1e6, amountRaw: raw, txHash: `0x${block}`, logIndex: "0x1", blockNumber: block, timestamp: 1796860000 });
describe("tesorería on-chain", () => {
  it("reconcilia entradas y salidas conservando los seis decimales y omite wallets ajenas", () => {
    const rows = treasuryEntries([tx(peer, wallet, "20000000", 1), tx(wallet, peer, "1234567", 2), tx(peer, peer, "999000000", 3)], wallet.toUpperCase());
    const result = summarizeTreasury(rows);
    expect(rows).toHaveLength(2);
    expect(result.inflow).toBe(20000000);
    expect(result.outflow).toBe(1234567);
    expect(result.balance).toBe(18765433);
    expect(result.daily.at(-1)?.balance).toBe(result.balance);
    expect(result.providers.reduce((sum, row) => sum + row.units, 0)).toBe(result.outflow);
  });
  it("no contabiliza transferencias a sí misma como ingresos o gastos y soporta historial vacío", () => {
    const result = summarizeTreasury(treasuryEntries([tx(wallet, wallet, "5000000", 1)], wallet));
    expect(result.inflow).toBe(0); expect(result.outflow).toBe(0);
    expect(summarizeTreasury([]).balance).toBe(0);
  });
});
