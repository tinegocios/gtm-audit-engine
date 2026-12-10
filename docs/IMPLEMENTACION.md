# Implementación presentada

## Experiencia

URL pública → vista previa → correo → reporte completo en enlace. Sin pasarela ni cobro en el flujo público. No existe envío automático de correo. El backend conserva pagos mock por compatibilidad con la versión inicial.

## Gemma 4

Modelo `gemma-4-26b-a4b-it` a través de Gemini API. Adaptador `src/lib/gemini.ts`; `LLM_ENGINE=gemini` identifica el transporte. Captura pública, análisis determinista y catálogo complementan la síntesis. Metadatos registran motor y tokens. Fallback heurístico cuando falla el proveedor.

Prueba en Cloud Run: reporte completo de TiNegocios finalizado y página con “síntesis IA”. La primera vista previa recibió HTTP 503 del proveedor y usó fallback; la disponibilidad del modelo puede ser intermitente. No se oculta esa limitación ni se atribuye al modelo una respuesta heurística.

## Tesorería vinculada a Tangem

La wallet configurada se monitorea por JSON-RPC en Base Sepolia, chain ID 84532. `src/lib/tangem.ts` consulta ETH, USDC y eventos ERC-20 Transfer; `src/lib/treasury.ts` agrega entradas/salidas en unidades enteras con seis decimales. `src/components/treasury-dashboard.tsx` presenta KPIs, flujos, egresos por destinatario, filtros y CSV con hash/red.

Se recibieron 20 USDC de prueba de Circle Faucet, hash `0x5df391db164465d77fc59138f0ce49f69f17e47c48faf7c87f5e77a4e428efe1`. No hay egresos confirmados, movimientos inventados ni pagos efectuados a proveedores. Los tokens no tienen valor monetario.

Propósito: hacer trazable la tesorería que sostendrá LLM, nube y herramientas. Asociar un gasto con un proveedor requiere comprobar el concepto fuera de la cadena; no inferimos proveedores a partir de una dirección desconocida. El historial actual abarca hasta 25 eventos de las últimas ~16 horas; no es contabilidad histórica completa y excluye gas ETH de los egresos USDC. Transferencias a sí misma no alteran el flujo.

La integración actual es lectura de la dirección configurada; MCP, firma del hardware, smart contracts y pagos autónomos no están implementados. El usuario no ve Base Sepolia en su app Tangem y decidió presentar con la wallet actual.

## Infraestructura y verificación

Cloud Run + Cloud SQL PostgreSQL 16 + Secret Manager, proyecto `click-ai-devfest-20261209`, región `us-central1`. Máximo una instancia Cloud Run, mínimo cero; PostgreSQL db-f1-micro, 10 GB. Node.js 24, pnpm 11.1.2. Al iniciar se ejecutan migraciones y se siembra solo catálogo, sin cuentas demo administrativas.

Cloud Build aprobado y health `{status:ok,database:connected}`. Flujo público probado desde URL hasta reporte, sin pantalla de pago. Wallet pública verificada en 20 USDC y entrada Circle con explorador. Typecheck, lint, 11 pruebas y build aprobados antes de publicación.

Los recursos de nube generan cargos según uso y permanencia. Para desactivar la demo, limitar/deshabilitar Cloud Run y detener o eliminar la instancia Cloud SQL únicamente con decisión del responsable; borrar la base requiere respaldo y autorización.

Código de despliegue: `deploy/cloud_run_deploy.py`, `deploy/start.sh`, `Dockerfile`. `.env` y secretos excluidos de Git, Docker y del ZIP subido. Configuración sensible se inyecta mediante Secret Manager.

## Estado de entrega

Kaggle tiene descripción y enlaces guardados. No enviado: el usuario pidió revisar y probar la demo desplegada antes del envío final. Metadatos de recursos y URLs: `deployment-result.json`.

La segunda prueba de preview también respondió con Gemma 4: motor `gemini`, 3795 tokens. Vista previa verificada: https://click-ai-vlg5zbkk5a-uc.a.run.app/preview/cmxgv061x001x01s6ddo6vpcj . El HTTP 503 inicial fue transitorio.
