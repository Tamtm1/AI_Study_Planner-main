#!/bin/sh
set -eu

node -e 'const fs = require("node:fs"); fs.writeFileSync(".dev.vars", `GATEWAY_SECRET=${JSON.stringify(process.env.D1_ADAPTER_SECRET)}\n`, {mode: 0o600});'
./node_modules/.bin/wrangler d1 migrations apply DB --local --persist-to /data
if [ -f /seed/learning.sql ]; then
  if ! ./node_modules/.bin/wrangler d1 execute DB --local --persist-to /data --file /seed/learning.sql > /tmp/learning-import.log 2>&1; then
    tail -n 30 /tmp/learning-import.log
    exit 1
  fi
  printf '%s\n' 'Validated local learning seed imported.'
fi
exec ./node_modules/.bin/wrangler dev --local --ip 0.0.0.0 --port 8787 --persist-to /data --var ENVIRONMENT:development
