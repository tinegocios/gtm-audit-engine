export function Logo({ size = 34 }: { size?: number }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/logo.jpg"
      alt="click.ai"
      width={size}
      height={size}
      className="shrink-0 rounded-[9px] object-cover shadow-[0_10px_30px_rgba(0,0,0,0.35)]"
      style={{ width: size, height: size }}
    />
  );
}
