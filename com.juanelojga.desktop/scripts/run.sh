#!/bin/bash
set -eu
umask 077
cd "$(dirname "$0")/.."
exec python3 -B backend/app.py "${TRICK_EVENT:-$TRICK_QUERY}"
