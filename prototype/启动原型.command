#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
export PATH="/usr/local/bin:/opt/homebrew/bin:$PATH"
review="$PWD/.local-preview/native-review"
export TMPDIR="$review/work"
export JAVA_HOME="$PWD/output/local-acceptance-20260914/toolchain/amazon-corretto-21.jdk/Contents/Home"
export PREVIEW_PORT=4173
cd "$review"
if ! pg_ctl -D pgdata status >/dev/null; then
  pg_ctl -D pgdata -l "$review/db.log" -o "-p 55446 -h 127.0.0.1 -k ''" -w start
fi
cd ../..
if ! curl -fsS --max-time 3 http://127.0.0.1:8096/api/v1/system/readiness >/dev/null 2>&1; then
  /bin/bash prototype/start-api.sh
  for attempt in {1..180}; do
    launchctl list local.haoemr.review.api >/dev/null
    if curl -fsS --max-time 3 http://127.0.0.1:8096/api/v1/system/readiness >/dev/null 2>&1; then break; fi
    sleep 1
  done
fi
curl -fsS http://127.0.0.1:8096/api/v1/system/readiness
if ! curl -fsS --max-time 3 http://127.0.0.1:4173/api/v1/system/readiness >/dev/null 2>&1; then
  launchctl submit -l local.haoemr.review.web -- "$(command -v node)" "$PWD/prototype/serve.mjs"
  for attempt in {1..20}; do
    launchctl list local.haoemr.review.web >/dev/null
    if curl -fsS --max-time 3 http://127.0.0.1:4173/api/v1/system/readiness >/dev/null 2>&1; then break; fi
    sleep 1
  done
fi
curl -fsS http://127.0.0.1:4173/api/v1/system/readiness
open 'http://127.0.0.1:4173/#/ai-assistant'
