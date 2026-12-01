#!/usr/bin/env bash
# Vercel build: generate Prisma client, sync DB schema (if a DB is configured), build the web app.
set -e

pnpm --filter server exec prisma generate

# Prefer the direct (unpooled) URL for schema changes when the provider gives one.
if [ -n "${DATABASE_URL_UNPOOLED:-$DATABASE_URL}" ]; then
  DATABASE_URL="${DATABASE_URL_UNPOOLED:-$DATABASE_URL}" \
    pnpm --filter server exec prisma db push --skip-generate \
    || echo "WARN: prisma db push failed - check DATABASE_URL"
else
  echo "WARN: DATABASE_URL not set - skipping prisma db push"
fi

pnpm --filter web build

# Vercel serves ./dist
rm -rf dist
cp -r apps/web/dist dist
