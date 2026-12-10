import { describe, expect, it } from "vitest";
import { summarizeTreasury, TREASURY_DEMO } from "../treasury-demo";

describe("tesorería de demostración", () => {
  it("reconcilia capital, cobros, egresos, proveedores y saldos diarios en centavos", () => {
    const result = summarizeTreasury(TREASURY_DEMO);
    expect(result.funding).toBe(15000);
    expect(result.revenue).toBe(11000);
    expect(result.inflow).toBe(result.funding + result.revenue);
    expect(result.balance).toBe(result.inflow - result.outflow);
    expect(result.daily.at(-1)?.balance).toBe(result.balance);
    expect(result.providers.reduce((sum, p) => sum + p.cents, 0)).toBe(result.outflow);
    expect(result.daily.every(day => day.balance >= 0)).toBe(true);
    expect(TREASURY_DEMO.every(row => row.source === "simulated" && Number.isInteger(row.cents) && row.cents > 0)).toBe(true);
    expect(new Set(TREASURY_DEMO.map(row => row.id)).size).toBe(TREASURY_DEMO.length);
  });
  it("calcula selecciones vacías y gastos de IA sin incluir ingresos ni otras plataformas", () => {
    expect(summarizeTreasury([]).balance).toBe(0);
    const expenses = summarizeTreasury(TREASURY_DEMO.filter(row => row.category === "Inteligencia artificial"));
    expect(expenses.inflow).toBe(0);
    expect(expenses.outflow).toBe(413);
    expect(expenses.balance).toBe(-413);
    expect(expenses.providers).toHaveLength(1);
  });
});
