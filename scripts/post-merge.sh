#!/bin/bash
set -e
pnpm install --frozen-lockfile
pnpm --filter @workspace/creative-catalog-design-system run tokens </dev/null
pnpm --filter @workspace/db run push-force
