# Actualización manual desde GitHub

El primer despliegue aprovisionó la infraestructura. A partir de ahora el flujo para actualizar solo código está en `deploy/update_from_repo.py`.

## Origen y activación

Se ejecuta manualmente, cuando lo indiquemos. No hay trigger por push ni un workflow automático. El repositorio es `https://github.com/tinegocios/gtm-audit-engine.git`, rama `main`.

El script resuelve el último commit de main y solicita `gcloud builds submit` con la URL de GitHub y `--git-source-revision=SHA`. **Cloud Build descarga ese commit directamente de GitHub. No se envía el directorio de la Mac ni un ZIP local.** Una copia temporal de Git sirve solo para revisar historial y cambios de esquema y no se usa como origen del build.

## Primera ejecución en Cloud Shell

Con la sesión habitual ya autorizada:

```bash
git clone https://github.com/tinegocios/gtm-audit-engine.git ~/gtm-audit-ops
cd ~/gtm-audit-ops
python3 deploy/update_from_repo.py --check
```

`--check` solo consulta el repositorio y la configuración existente; no compila ni despliega. Para ejecutar la actualización:

```bash
python3 deploy/update_from_repo.py
```

En ejecuciones posteriores, actualizar primero el propio script:

```bash
cd ~/gtm-audit-ops
git pull --ff-only origin main
python3 deploy/update_from_repo.py
```

Requisitos: Python 3, git, gcloud, sesión con permisos ya utilizados para Cloud Build y actualizar el servicio Cloud Run. No crea ni amplía permisos automáticamente.

## Qué hace

1. Lee la revisión que recibe el 100% del tráfico y su commit de origen. Para la publicación inicial `click-ai-00002-zhk`, la base documentada es `57f2e4c1ded10be2eeac70a88e3624031fe13463`.
2. Compara `prisma/schema.prisma` y `prisma/migrations/` contra el commit remoto. Si cambiaron, detiene este flujo de código y solicita un procedimiento específico de migración.
3. Compila en Cloud Build desde GitHub con SHA completo y etiqueta única de imagen.
4. Crea una revisión candidata sin mover el tráfico principal, conservando configuración, conexión a Cloud SQL y referencias existentes de Secret Manager.
5. Añade `SKIP_DATABASE_SETUP=1`: el arranque omite migraciones y seed. No recrea la base, no cambia credenciales ni aprovisiona recursos de infraestructura.
6. Verifica `/api/health` de la candidata y conexión a PostgreSQL. Comprueba que nadie haya cambiado el tráfico mientras se compilaba.
7. Pasa el tráfico a la candidata y vuelve a comprobar salud. Ante fallo posterior restaura la revisión anterior.
8. Guarda SHA, build, imagen, revisión, URL y comando de rollback en `~/click-ai-deploy/releases/`.

Las comprobaciones de salud hacen lectura de la base. La aplicación sigue teniendo su funcionamiento habitual; esta opción evita cambios de esquema y carga del catálogo durante el despliegue. No sustituye las pruebas funcionales específicas de cada cambio.

## Recuperación

Cada despliegue imprime el comando exacto para volver a la revisión anterior:

```bash
gcloud run services update-traffic click-ai --project=click-ai-devfest-20261209 --region=us-central1 --to-revisions=REVISION_ANTERIOR=100
```

Como este flujo omite migraciones, la restauración del tráfico no requiere deshacer un cambio de esquema. Si falla la candidata antes de recibir tráfico, la versión pública anterior sigue activa.

## Verificación del procedimiento

Pruebas locales de fijación del origen remoto, bloqueo de cambios de esquema, exclusión de reparto de tráfico, restauración tras fallo y detección de despliegue concurrente. Sintaxis Python/shell verificada. El procedimiento queda preparado en el repositorio; la primera ejecución real en Google Cloud está pendiente de que se indique una nueva actualización. No se modifica la demo publicada al instalar estos archivos.

## Referencias

- https://docs.cloud.google.com/sdk/gcloud/reference/builds/submit
- https://docs.cloud.google.com/run/docs/rollouts-rollbacks-traffic-migration
- https://docs.cloud.google.com/run/docs/configuring/services/labels
