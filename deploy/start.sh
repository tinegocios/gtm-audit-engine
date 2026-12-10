#!/bin/sh
set -eu
: "${DATABASE_URL:?DATABASE_URL must be injected at runtime}"
: "${SESSION_SECRET:?SESSION_SECRET must be injected at runtime}"
# Initial provisioning keeps database setup; code-only repository updates skip it.
if [ "${SKIP_DATABASE_SETUP:-0}" != "1" ]; then
  pnpm exec prisma migrate deploy --config prisma7.config.ts
  SEED_CATALOG_ONLY=1 pnpm seed
fi
exec node node_modules/next/dist/bin/next start --hostname 0.0.0.0 --port "${PORT:-8080}"
