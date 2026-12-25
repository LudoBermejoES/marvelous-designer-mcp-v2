#!/usr/bin/env bash
# Full offline gate (the integrator runs it on main after each merge; agents before they finish):
# the same locked environment as local/setup.ps1 (dev + qt, so main keeps its Qt bindings), ruff, the whole pytest suite. Live Marvelous Designer checks are not here (owner/orchestrator only).
# Usage: scripts/dev/check.sh [checkout dir, default: this repo]
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
dir="${1:-$(cd "$here/../.." && pwd)}"
exec "$here/run.sh" "$dir" "uv sync --locked --extra dev --extra qt -q && uv run --no-sync ruff check . && uv run --no-sync pytest -q -p no:cacheprovider"
