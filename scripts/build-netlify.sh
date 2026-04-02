#!/usr/bin/env bash
set -euo pipefail

echo "==> Installing dependencies..."
pnpm install --frozen-lockfile

echo "==> Building API server for Netlify Functions..."
node artifacts/api-server/build-netlify.mjs

echo "==> Building frontend..."
BASE_PATH="/" PORT=4173 pnpm --filter @workspace/bake-manager run build

echo "==> Build complete!"
echo "    Frontend: artifacts/bake-manager/dist/public"
echo "    Function: netlify/functions/api.mjs"
