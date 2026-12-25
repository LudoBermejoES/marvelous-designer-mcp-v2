#!/usr/bin/env bash
# Runs a command in a checkout (main or an agent worktree) with this repo's Python toolchain.
# Usage: scripts/dev/run.sh <checkout dir> "<command>"   e.g. scripts/dev/run.sh . "uv run --extra dev pytest -q tests/test_x.py"
# The toolchain (uv.exe, managed Python, cache) lives in the MAIN checkout's .local/ (local/setup.ps1); worktrees reuse it.
# The project is Windows-only (pywin32, Marvelous Designer), so on WSL the command runs in Windows pwsh 7 (so `&&` works in both shells).
set -euo pipefail
dir="$(cd "$1" && pwd)"; shift; cmd="$*"
main="$(cd "$dir" && cd "$(git rev-parse --path-format=absolute --git-common-dir)/.." && pwd)"
if grep -qi microsoft /proc/version 2>/dev/null; then
  wdir="$(wslpath -w "$dir")"; wl="$(wslpath -w "$main")\\.local"
  exec pwsh.exe -NoProfile -Command "\$env:Path = '$wl;' + \$env:Path; \$env:UV_CACHE_DIR = '$wl\\cache'; \$env:UV_PYTHON_INSTALL_DIR = '$wl\\python'; \$env:UV_PYTHON_PREFERENCE = 'only-managed'; \$env:UV_LINK_MODE = 'copy'; \$env:PYTHONUTF8 = '1'; Set-Location -LiteralPath '$wdir'; $cmd; if (-not \$?) { if (\$LASTEXITCODE) { exit \$LASTEXITCODE } else { exit 1 } }; exit 0"
fi
l="$main/.local"
export PATH="$l:$PATH" UV_CACHE_DIR="$l/cache" UV_PYTHON_INSTALL_DIR="$l/python" UV_PYTHON_PREFERENCE=only-managed UV_LINK_MODE=copy PYTHONUTF8=1
cd "$dir"
exec bash -c "$cmd"
