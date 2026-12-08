#!/bin/sh
set -eu

garage server &
pid=$!
trap 'kill -TERM "$pid" 2>/dev/null || true' EXIT
trap 'kill -TERM "$pid"; wait "$pid"; exit' TERM INT

for attempt in $(seq 1 60); do
  if garage status >/dev/null 2>&1; then
    setup.sh /etc/garage.toml
    wait "$pid"
    exit
  fi
  kill -0 "$pid" 2>/dev/null || exit 1
  sleep 1
done
echo "Garage did not become ready" >&2
exit 1
