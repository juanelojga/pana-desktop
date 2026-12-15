#!/bin/bash
set -eu
umask 077
cd "$(dirname "$0")"
export TRICK_APP_SUPPORT="${TRICK_APP_SUPPORT:-$HOME/app_support/$(basename "$PWD")}"
exec python3 -B backend/app.py --migrate
