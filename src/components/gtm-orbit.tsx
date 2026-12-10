"use client";

const TOOLS = [
  { name: "Google Analytics 4", logo: "ga4.svg" },
  { name: "PostHog", logo: "posthog.svg" },
  { name: "Semrush", logo: "semrush.svg" },
  { name: "Ahrefs", logo: "ahrefs.png" },
  { name: "HubSpot", logo: "hubspot.svg" },
  { name: "Pipedrive", logo: "pipedrive.png" },
  { name: "WhatsApp", logo: "whatsapp.svg" },
  { name: "Twilio", logo: "twilio.png" },
  { name: "Stripe", logo: "stripe.svg" },
  { name: "Shopify", logo: "shopify.svg" },
  { name: "Webflow", logo: "webflow.svg" },
  { name: "Brevo", logo: "brevo.svg" },
  { name: "GrowthBook", logo: "growthbook.png" },
  { name: "Klaviyo", logo: "klaviyo.png" },
  { name: "n8n", logo: "n8n.svg" },
  { name: "Attio", logo: "attio.png" },
];

// Orbit ellipse params (viewBox 0 0 1000 420, center 500,200)
const CX = 500;
const CY = 200;
const RX = 300;
const RY = 115;
const NODE_OFFSET = 115;
const NODE_LEFT_X = CX - RX - NODE_OFFSET;
const NODE_RIGHT_X = CX + RX + NODE_OFFSET;
const ORBIT_DUR = 30;

function orbitPath(): string {
  // Ellipse approximated with two arcs, starting at left point
  const x0 = CX - RX;
  const x1 = CX + RX;
  return `M ${x0} ${CY} A ${RX} ${RY} 0 1 1 ${x1} ${CY} A ${RX} ${RY} 0 1 1 ${x0} ${CY}`;
}

function Chip({ tool, index }: { tool: (typeof TOOLS)[number]; index: number }) {
  const begin = -(index * (ORBIT_DUR / TOOLS.length));
  return (
    <g style={{ filter: "drop-shadow(0 6px 10px rgba(0,0,0,0.45))" }}>
      {/* iOS-style app icon tile */}
      <rect x={-28} y={-28} width={56} height={56} rx={15} fill="#f8fafc" stroke="rgba(255,255,255,0.28)" strokeWidth={1} />
      <rect x={-28} y={-28} width={56} height={56} rx={15} fill="none" stroke="rgba(15,23,42,0.35)" strokeWidth={0.5} />
      <image href={`/logos/${tool.logo}`} x={-20} y={-20} width={40} height={40} preserveAspectRatio="xMidYMid meet" />
      <title>{tool.name}</title>
      <animateMotion dur={`${ORBIT_DUR}s`} begin={`${begin}s`} repeatCount="indefinite" rotate="0" path={orbitPath()} />
    </g>
  );
}

function CharacterNode({ x, title, subtitle, image, description }: { x: number; title: string; subtitle: string; image: string; description: string }) {
  return (
    <g transform={`translate(${x},0)`}>
      <image href={image} x={-88} y={32} width={176} height={306} preserveAspectRatio="xMidYMid meet">
        <title>{description}</title>
      </image>
      <rect x={-78} y={342} width={156} height={46} rx={14} fill="#10192d" fillOpacity={0.9} stroke="rgba(56,189,248,0.22)" />
      <text x={0} y={361} textAnchor="middle" fontSize={14} fontWeight={800} fill="#e6edf6">{title}</text>
      <text x={0} y={378} textAnchor="middle" fontSize={10.5} fill="#aab4c3">{subtitle}</text>
    </g>
  );
}

export function GtmOrbit() {
  return (
    <div className="relative w-full">
      <svg viewBox="0 0 1000 420" className="h-auto w-full" role="img" aria-label="Un emprendedor ofrece su producto a la izquierda y una cliente lo recibe a la derecha, conectados por click.ai y herramientas GTM">
        <defs>
          <radialGradient id="coreGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.55" />
            <stop offset="55%" stopColor="#2563eb" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#2563eb" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="streamGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#38bdf8" />
            <stop offset="100%" stopColor="#22c55e" />
          </linearGradient>
          <clipPath id="coreClip">
            <circle cx={CX} cy={CY} r={50} />
          </clipPath>
        </defs>

        {/* orbit ring */}
        <ellipse cx={CX} cy={CY} rx={RX} ry={RY} fill="none" stroke="rgba(56,189,248,0.18)" strokeWidth={1.5} strokeDasharray="4 8" />

        {/* connection streams: producto -> nucleo -> cliente */}
        <path
          d={`M ${NODE_LEFT_X} ${CY} C ${CX - RX - 30} ${CY - 70}, ${CX - 60} ${CY - 60}, ${CX} ${CY}`}
          fill="none"
          stroke="url(#streamGrad)"
          strokeWidth={2.5}
          strokeDasharray="10 14"
          opacity={0.85}
        >
          <animate attributeName="stroke-dashoffset" from="0" to="-48" dur="1.6s" repeatCount="indefinite" />
        </path>
        <path
          d={`M ${CX} ${CY} C ${CX + 60} ${CY + 60}, ${CX + RX + 30} ${CY + 70}, ${NODE_RIGHT_X} ${CY}`}
          fill="none"
          stroke="url(#streamGrad)"
          strokeWidth={2.5}
          strokeDasharray="10 14"
          opacity={0.85}
        >
          <animate attributeName="stroke-dashoffset" from="0" to="-48" dur="1.6s" repeatCount="indefinite" />
        </path>

        {/* endpoint nodes */}
        <CharacterNode x={NODE_LEFT_X} title="Tu producto" subtitle="web · oferta · marca" image="/hero/entrepreneur.png" description="Emprendedor ofreciendo su producto hacia el centro" />
        <CharacterNode x={NODE_RIGHT_X} title="Tu cliente" subtitle="lead → reunión → venta" image="/hero/customer.png" description="Cliente recibiendo el producto desde el centro" />

        {/* product logo core */}
        <circle cx={CX} cy={CY} r={86} fill="url(#coreGlow)" />
        <circle cx={CX} cy={CY} r={52} fill="#10192d" stroke="#38bdf8" strokeOpacity={0.5} strokeWidth={1.5} />
        <g clipPath="url(#coreClip)">
          <image href="/logo.jpg" x={CX - 56} y={CY - 56} width={112} height={112} preserveAspectRatio="xMidYMid slice" />
        </g>
        <circle cx={CX} cy={CY} r={52} fill="none" stroke="#38bdf8" strokeWidth={1.5} opacity={0.4}>
          <animate attributeName="r" values="52;64;52" dur="2.8s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="0.5;0;0.5" dur="2.8s" repeatCount="indefinite" />
        </circle>

        {/* traveling pulse product -> client */}
        <circle r={5} fill="#22c55e">
          <animateMotion dur="4.5s" repeatCount="indefinite" path={`M ${NODE_LEFT_X} ${CY} C ${CX - 60} ${CY - 60}, ${CX + 60} ${CY + 60}, ${NODE_RIGHT_X} ${CY}`} />
        </circle>
        <circle r={3.5} fill="#38bdf8">
          <animateMotion dur="4.5s" begin="-2.2s" repeatCount="indefinite" path={`M ${NODE_LEFT_X} ${CY} C ${CX - 60} ${CY - 60}, ${CX + 60} ${CY + 60}, ${NODE_RIGHT_X} ${CY}`} />
        </circle>

        {/* orbiting tools */}
        {TOOLS.map((t, i) => (
          <Chip key={t.logo} tool={t} index={i} />
        ))}
      </svg>

      <p className="pointer-events-none absolute bottom-1 left-1/2 -translate-x-1/2 text-[11px] text-muted">
        27 herramientas GTM orquestadas por IA · catálogo real
      </p>
    </div>
  );
}
