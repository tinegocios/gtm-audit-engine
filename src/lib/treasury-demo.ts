// Datos ficticios y reproducibles para la demo. No son tarifas ni pagos a proveedores.
export type TreasuryEntry = {
  id: string; date: string; direction: "in" | "out"; provider: string;
  category: string; description: string; cents: number; source: "simulated";
};
export const DEMO_DAYS = Array.from({ length: 7 }, (_, i) => `2026-12-${String(i + 3).padStart(2, "0")}`);
const entries: TreasuryEntry[] = [];
function add(day: number, direction: "in" | "out", provider: string, category: string, description: string, cents: number) {
  entries.push({ id: `MOV-${String(entries.length + 1).padStart(3, "0")}`, date: DEMO_DAYS[day], direction, provider, category, description, cents, source: "simulated" });
}
add(0, "in", "Reserva operativa", "Capital", "Fondeo inicial de tesorería", 10000);
add(4, "in", "Reserva operativa", "Capital", "Recarga para servicios de la plataforma", 5000);
[2, 3, 2, 4, 3, 4, 4].forEach((count, day) => {
  for (let i = 0; i < count; i++) add(day, "in", `Cliente ${"ABCDEFG"[day]}.${i + 1}`, "Auditorías", "Cobro de reporte GTM", 500);
  add(day, "out", "Gemma 4 · API de Google", "Inteligencia artificial", "Análisis y síntesis de reportes GTM", 35 + day * 8);
  add(day, "out", "Google Cloud Run", "Infraestructura", "Ejecución de la aplicación y los análisis", 60 + day * 10);
});
add(1, "out", "Devin", "Desarrollo", "Construcción y mantenimiento asistido", 1200);
add(2, "out", "Firecrawl", "Datos web", "Captura y extracción de sitios", 460);
add(3, "out", "Brevo", "Comunicación", "Notificaciones y entrega de reportes", 240);
add(5, "out", "PostHog", "Analítica", "Eventos y seguimiento de conversión", 320);
add(6, "out", "Google Cloud SQL", "Infraestructura", "Persistencia de proyectos y reportes", 680);
export const TREASURY_DEMO = entries.sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));

export function summarizeTreasury(rows: readonly TreasuryEntry[]) {
  let inflow = 0, outflow = 0, revenue = 0, funding = 0;
  const providers = new Map<string, number>();
  for (const row of rows) {
    if (row.direction === "in") {
      inflow += row.cents;
      if (row.category === "Capital") funding += row.cents;
      else revenue += row.cents;
    } else {
      outflow += row.cents;
      providers.set(row.provider, (providers.get(row.provider) ?? 0) + row.cents);
    }
  }
  let balance = 0;
  const daily = [...new Set(rows.map(row => row.date))].sort().map(date => {
    const day = rows.filter(row => row.date === date);
    const income = day.filter(row => row.direction === "in").reduce((sum, row) => sum + row.cents, 0);
    const expense = day.filter(row => row.direction === "out").reduce((sum, row) => sum + row.cents, 0);
    balance += income - expense;
    return { date, income, expense, balance };
  });
  return { inflow, outflow, revenue, funding, balance: inflow - outflow, daily,
    providers: [...providers].map(([label, cents]) => ({ label, cents })).sort((a, b) => b.cents - a.cents) };
}
