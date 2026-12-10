// Gráficas SVG ligeras para KPIs del análisis. Sin dependencias externas.

export function KpiCard({
  label,
  value,
  hint,
  tone = "default",
}: {
  label: string;
  value: React.ReactNode;
  hint?: string;
  tone?: "default" | "good" | "warn" | "bad" | "accent";
}) {
  const tones: Record<string, string> = {
    default: "text-ink",
    good: "text-emerald-400",
    warn: "text-amber-400",
    bad: "text-rose-400",
    accent: "text-accent",
  };
  return (
    <div className="rounded-xl border border-line bg-surface p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted">{label}</p>
      <p className={`mt-1 text-2xl font-bold ${tones[tone]}`}>{value}</p>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  );
}

function scoreColor(score: number): string {
  if (score >= 70) return "#34d399";
  if (score >= 45) return "#fbbf24";
  return "#fb7185";
}

export function ScoreGauge({ score, label, size = 120 }: { score: number; label?: string; size?: number }) {
  const clamped = Math.max(0, Math.min(100, score));
  const r = 44;
  const cx = 60;
  const cy = 58;
  const circumference = Math.PI * r; // semi-circle
  const filled = (clamped / 100) * circumference;
  const color = scoreColor(clamped);

  return (
    <div className="flex flex-col items-center">
      <svg width={size} height={size * 0.62} viewBox="0 0 120 74" role="img" aria-label={`Puntaje ${clamped}`}>
        <path d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="10" strokeLinecap="round" />
        <path
          d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
          fill="none"
          stroke={color}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={`${filled} ${circumference}`}
        />
        <text x={cx} y={cy - 4} textAnchor="middle" fill="#e6edf6" fontSize="26" fontWeight="800">
          {clamped}
        </text>
        <text x={cx} y={cy + 14} textAnchor="middle" fill="#aab4c3" fontSize="9" fontWeight="600" letterSpacing="1">
          /100
        </text>
      </svg>
      {label && <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-muted">{label}</p>}
    </div>
  );
}

const LEVEL_COLOR: Record<string, string> = { low: "#34d399", medium: "#fbbf24", high: "#fb7185" };
const LEVEL_LABEL: Record<string, string> = { low: "bajo", medium: "medio", high: "alto" };

export function LevelChip({ level, label }: { level?: string; label?: string }) {
  const key = level ?? "medium";
  const color = LEVEL_COLOR[key] ?? LEVEL_COLOR.medium;
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold"
      style={{ color, borderColor: `${color}55`, background: `${color}14` }}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: color }} />
      {label ?? LEVEL_LABEL[key] ?? key}
    </span>
  );
}

export type HBarItem = { label: string; value: number; display?: string; color?: string };

export function HBars({ items, max }: { items: HBarItem[]; max?: number }) {
  const top = max ?? Math.max(...items.map((i) => i.value), 1);
  return (
    <div className="flex flex-col gap-2.5">
      {items.map((it) => (
        <div key={it.label}>
          <div className="mb-1 flex items-baseline justify-between gap-3">
            <p className="truncate text-xs font-medium text-ink">{it.label}</p>
            <p className="shrink-0 text-xs font-semibold text-muted">{it.display ?? it.value}</p>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-white/5">
            <div
              className="h-full rounded-full transition-all"
              style={{
                width: `${Math.max(4, (it.value / top) * 100)}%`,
                background: it.color ?? "#2563eb",
              }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

export function SignalList({
  signals,
}: {
  signals: { key: string; label: string; present: boolean; detail: string }[];
}) {
  const present = signals.filter((s) => s.present).length;
  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted">
          Señales de conversión detectadas
        </p>
        <p className="text-xs font-bold text-accent">
          {present}/{signals.length}
        </p>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {signals.map((s) => (
          <div
            key={s.key}
            className={`flex items-start gap-2.5 rounded-xl border p-3 ${
              s.present ? "border-emerald-400/20 bg-emerald-400/5" : "border-line bg-surface"
            }`}
            title={s.detail}
          >
            <span
              className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                s.present ? "bg-emerald-400/20 text-emerald-300" : "bg-white/5 text-muted"
              }`}
            >
              {s.present ? "✓" : "—"}
            </span>
            <div className="min-w-0">
              <p className={`text-sm font-medium ${s.present ? "text-ink" : "text-muted"}`}>{s.label}</p>
              <p className="mt-0.5 truncate text-xs text-muted">{s.detail}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

const CONFIDENCE_BAR: Record<string, number> = { high: 3, medium: 2, low: 1 };
const CONFIDENCE_COLOR: Record<string, string> = { high: "#34d399", medium: "#fbbf24", low: "#fb7185" };

export function ConfidenceMeter({ confidence }: { confidence: string }) {
  const level = CONFIDENCE_BAR[confidence] ?? 2;
  const color = CONFIDENCE_COLOR[confidence] ?? CONFIDENCE_COLOR.medium;
  return (
    <span className="inline-flex items-center gap-1.5" title={`Confianza ${confidence}`}>
      {[1, 2, 3].map((i) => (
        <span
          key={i}
          className="h-1.5 w-5 rounded-full"
          style={{ background: i <= level ? color : "rgba(255,255,255,0.1)" }}
        />
      ))}
      <span className="ml-1 text-xs font-semibold" style={{ color }}>
        {confidence}
      </span>
    </span>
  );
}
