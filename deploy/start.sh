#!/bin/sh
set -eu
: "${DATABASE_URL:?DATABASE_URL must be injected at runtime}"
: "${SESSION_SECRET:?SESSION_SECRET must be injected at runtime}"
pnpm exec prisma migrate deploy --config prisma7.config.ts
SEED_CATALOG_ONLY=1 pnpm seed
exec node node_modules/next/dist/bin/next start --hostname 0.0.0.0 --port "${PORT:-8080}"
