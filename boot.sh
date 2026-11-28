#!/bin/sh
set -e
cd /app/apps/api
npx prisma db push
node dist/prisma/seed.js
PORT=4000 API_PORT=4000 node dist/src/server.js &
API_PID=$!
trap 'kill $API_PID 2>/dev/null || true' EXIT INT TERM
cd /app/apps/web
PORT=10000 HOSTNAME=0.0.0.0 API_INTERNAL_URL=http://127.0.0.1:4000 node server.js
