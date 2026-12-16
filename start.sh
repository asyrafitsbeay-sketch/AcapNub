#!/bin/sh
set -eu
cd "$(dirname "$0")"
if ! command -v node >/dev/null 2>&1; then
  echo "Hosting needs Node.js 24. Open index.html to play solo or Play-Online.html for the public game."
  exit 1
fi
exec node start.mjs --open "$@"
