import Link from "next/link";
import { getSessionUser } from "@/lib/session";
import { Logo } from "@/components/logo";
import { GtmOrbit } from "@/components/gtm-orbit";
import { UrlAnalyzer } from "@/components/url-analyzer";

export default async function Home() {
  const user = await getSessionUser();
  return (
    <main className="flex flex-1 flex-col">
      <header className="sticky top-0 z-50 border-b border-line bg-bg/60 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <Link href="/" className="flex items-center gap-2.5">
            <Logo />
            <span className="text-lg font-bold tracking-[0.4px]">click.ai</span>
          </Link>
          <nav className="flex items-center gap-4 text-sm"><Link href="/wallet" className="text-muted hover:text-ink">Tesorería</Link>
            {user && (
              <>
                <Link href="/dashboard" className="text-muted hover:text-ink">Dashboard</Link>
                <Link href="/projects/new" className="rounded-full bg-gradient-to-r from-primary to-primary-600 px-4 py-2 font-semibold text-white shadow-[0_10px_20px_rgba(37,99,235,0.35)] hover:brightness-110">Nueva auditoría</Link>
              </>
            )}
          </nav>
        </div>
      </header>

      <section className="mx-auto flex max-w-6xl flex-1 flex-col px-6 py-14">
        <div className="-mt-4">
          <GtmOrbit />
        </div>

        <UrlAnalyzer />

        <div className="mt-10 text-center">
          <p className="mb-4 text-sm font-semibold uppercase tracking-widest text-accent">Consultoría GTM digital</p>
          <h1 className="mx-auto max-w-3xl text-4xl font-bold leading-tight tracking-tight text-ink sm:text-5xl">
            Conectamos tu producto con el cliente a través de <span className="bg-gradient-to-r from-accent to-accent-soft bg-clip-text text-transparent">AI</span>
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-lg text-muted">
            Pegamos la URL de tu sitio y en minutos tienes un diagnóstico GTM con la estrategia,
            las herramientas exactas y la guía para conectarlas. La operación de canales por resultados es la siguiente etapa del producto.
          </p>
        </div>

        <div className="mt-6 flex justify-center">
          <a href="#que-incluye" className="text-sm text-muted hover:text-ink">
            Ver qué incluye el reporte ↓
          </a>
        </div>

        <div id="que-incluye" className="mt-20 grid w-full gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[
            [
              <svg key="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="h-7 w-7"><circle cx="11" cy="11" r="7" /><path d="m21 21-4.3-4.3" /><path d="M11 8v3l2 2" /></svg>,
              "Diagnóstico de producto",
              "Propuesta de valor, ICP, oferta y camino de conversión inferidos del sitio.",
            ],
            [
              <svg key="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="h-7 w-7"><path d="M12 22s8-3.6 8-10V5l-8-3-8 3v7c0 6.4 8 10 8 10Z" /><path d="m9 12 2 2 4-4" /></svg>,
              "Auditoría de marca",
              "Claridad del mensaje, consistencia verbal/visual y riesgo de contenido genérico.",
            ],
            [
              <svg key="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="h-7 w-7"><circle cx="6" cy="19" r="2.5" /><circle cx="18" cy="5" r="2.5" /><path d="M8.5 19H15a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h6.5" /></svg>,
              "Estrategia GTM",
              "Canales priorizados, métricas clave y plan de acción 30/60/90.",
            ],
            [
              <svg key="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="h-7 w-7"><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></svg>,
              "Stack de herramientas",
              "Recomendaciones concretas con guía paso a paso de conexión.",
            ],
          ].map(([icon, title, desc]) => (
            <div key={title as string} className="flex flex-col items-center rounded-2xl border border-line bg-surface p-6 text-center shadow-[0_10px_30px_rgba(0,0,0,0.35)]">
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-accent/10 text-accent">{icon}</div>
              <h3 className="font-semibold text-ink">{title}</h3>
              <p className="mt-2 text-sm text-muted">{desc}</p>
            </div>
          ))}
        </div>

        <p className="mt-16 max-w-2xl text-sm text-muted">
          Pega la URL de cualquier sitio y obtén en minutos un diagnóstico GTM con IA:
          producto, marca, canales y el stack exacto de herramientas.
        </p>
      </section>
    </main>
  );
}
