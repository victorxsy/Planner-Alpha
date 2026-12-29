#!/bin/sh
set -eu
export PORT=3125
export NEXT_PUBLIC_SUPABASE_URL=https://planner-test.invalid
export NEXT_PUBLIC_SUPABASE_ANON_KEY=fixture
node node_modules/next/dist/bin/next dev --webpack --hostname 127.0.0.1 --port "$PORT" > /dev/null &
pid=$!
trap 'kill "$pid" 2>/dev/null || true' EXIT
curl --retry 15 --retry-connrefused --retry-delay 1 -fsS "http://127.0.0.1:$PORT/" -o /dev/null
node tests/auth.mjs
