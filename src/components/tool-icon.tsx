import { toolLogo, toolMonogram } from "@/lib/tool-logos";

export function ToolIcon({ slug, name, size = 40 }: { slug: string; name: string; size?: number }) {
  const logo = toolLogo(slug);
  const px = size + 16; // tile padding
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-2xl border border-white/15 bg-[#f8fafc] shadow-[0_4px_10px_rgba(0,0,0,0.4)]"
      style={{ width: px, height: px }}
      title={name}
    >
      {logo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={`/logos/${logo}`} alt={name} width={size} height={size} className="object-contain" />
      ) : (
        <span className="text-sm font-bold text-slate-800">{toolMonogram(name)}</span>
      )}
    </span>
  );
}
