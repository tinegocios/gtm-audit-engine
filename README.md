# GTM Audit Engine

Demo pública: https://click-ai-vlg5zbkk5a-uc.a.run.app

Reporte de TiNegocios: https://click-ai-vlg5zbkk5a-uc.a.run.app/r/cmxguxdcj001201s6vwv6g9n0

Tesorería: https://click-ai-vlg5zbkk5a-uc.a.run.app/wallet

Demo del hackathon: convierte una URL pública en un diagnóstico de marca, estrategia de salida al mercado y stack de herramientas con guía de implementación.

## Estado funcional actual

- URL → vista previa de la home con KPIs y señales de conversión → correo → reporte completo en un enlace.
- No hay pasarela ni pantalla de pago en el flujo público actual. Se genera el reporte sin cobrar. El correo identifica el proyecto; no hay envío de email implementado.
- El backend conserva registros y endpoints de pagos mock de la versión anterior. La demo debe ejecutarse con `PAYMENT_MODE=mock`; la confirmación interna no mueve dinero. El cobro Tangem/test no se presenta como flujo terminado ni activo.
- Gemma 4 (`gemma-4-26b-a4b-it`) sintetiza la vista previa y el reporte mediante la API de Google. `LLM_ENGINE=gemini` nombra el adaptador, no el modelo. Si falla el proveedor, se registra el fallback heurístico; no todos los campos son generación del LLM: también hay extracción y señales deterministas.
- Reporte con evidencias, confianza, estrategia, catálogo de herramientas y pasos sugeridos. Las herramientas recomendadas no se conectan automáticamente.
- `/wallet`: tesorería derivada exclusivamente de transferencias USDC de Base Sepolia por RPC. KPIs de saldo actual y flujos del historial; gráficos de flujo neto, entradas/salidas diarias y egresos por destinatario; filtros y CSV con hashes verificables. Conserva seis decimales. No contiene movimientos inventados.
- Historial limitado a hasta 25 eventos de las últimas ~16 horas, no es contabilidad histórica completa. Gas ETH se muestra como saldo aparte. Se recibieron 20 USDC de prueba desde Circle; no se efectuaron pagos a proveedores. Una transferencia por sí sola no acredita un gasto de LLM o Cloud.
- Integración Tangem: dirección configurada y lectura de la blockchain; no se afirma firma desde el hardware, ejecución MCP ni pagos autónomos.

## Desarrollo local

Node.js 24, pnpm 11.1.2 y PostgreSQL. Copiar `.env.example` a `.env` y completar secretos localmente; nunca subir `.env` a Git.

```bash
pnpm install
pnpm db:generate
pnpm exec prisma migrate deploy --config prisma7.config.ts
pnpm seed
pnpm dev --port 3001
```

Verificaciones: `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build`.

## Despliegue

Google Cloud Run + Cloud SQL + Secret Manager en el proyecto `click-ai-devfest-20261209`. Estado y alcance: `docs/IMPLEMENTACION.md`; recursos verificados: `docs/deployment-result.json`. La página de GitHub Pages enlaza la aplicación funcional.

Repositorio: https://github.com/tinegocios/gtm-audit-engine

Video: https://www.youtube.com/watch?v=LZHsSi4hXq8

## Actualizaciones manuales desde GitHub

Procedimiento: [Despliegue desde el repositorio](docs/DESPLIEGUE-DESDE-REPO.md). Cloud Build toma el commit de `main` directamente de GitHub al ejecutar `python3 deploy/update_from_repo.py` desde Cloud Shell. No hay despliegue automático por push. Reutiliza Cloud SQL y secretos; el modo de actualización omite migraciones y seed.
