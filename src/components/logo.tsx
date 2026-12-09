export function Logo({ size = 34 }: { size?: number }) {
  return (
    <span
      className="grid shrink-0 place-items-center rounded-[9px] bg-gradient-to-br from-[#2563eb] to-[#38bdf8] font-extrabold tracking-widest text-white shadow-[0_10px_30px_rgba(0,0,0,0.35)]"
      style={{ width: size, height: size, fontSize: Math.max(10, size * 0.42) }}
      aria-hidden
    >
      T
    </span>
  );
}
