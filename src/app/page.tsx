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
            <span className="text-lg font-bold tracking-[0.4px]">GTM Audit Engine</span>
          </Link>
          <nav className="flex items-center gap-4 text-sm"><Link href="/wallet" className="text-muted hover:text-ink">Tesorería</Link>
            {user ? (
              <>
                <Link href="/dashboard" className="text-muted hover:text-ink">Dashboard</Link>
                <Link href="/projects/new" className="rounded-full bg-gradient-to-r from-primary to-primary-600 px-4 py-2 font-semibold text-white shadow-[0_10px_20px_rgba(37,99,235,0.35)] hover:brightness-110">Nueva auditoría</Link>
              </>
            ) : (
              <>
                <Link href="/login" className="text-muted hover:text-ink">Entrar</Link>
                <Link href="/register" className="rounded-full bg-gradient-to-r from-primary to-primary-600 px-4 py-2 font-semibold text-white shadow-[0_10px_20px_rgba(37,99,235,0.35)] hover:brightness-110">Registrarse</Link>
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
            ["Diagnóstico de producto", "Propuesta de valor, ICP, oferta y camino de conversión inferidos del sitio."],
            ["Auditoría de marca", "Claridad del mensaje, consistencia verbal/visual y riesgo de contenido genérico."],
            ["Estrategia GTM", "Canales priorizados, métricas clave y plan de acción 30/60/90."],
            ["Stack de herramientas", "Recomendaciones concretas con guía paso a paso de conexión."],
          ].map(([title, desc]) => (
            <div key={title} className="rounded-2xl border border-line bg-surface p-6 text-left shadow-[0_10px_30px_rgba(0,0,0,0.35)]">
              <h3 className="font-semibold text-ink">{title}</h3>
              <p className="mt-2 text-sm text-muted">{desc}</p>
            </div>
          ))}
        </div>

        <p className="mt-16 max-w-2xl text-sm text-muted">
          Demo sin cobro. El reporte web se abre mediante un enlace cuando termina el análisis.
          Caso demo: tinegocios.com.
        </p>
      </section>
    </main>
  );
}
