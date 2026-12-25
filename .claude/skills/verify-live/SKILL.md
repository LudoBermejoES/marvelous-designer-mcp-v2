---
name: verify-live
description: Use after merging a change that touches the in-app dispatcher (plugin/), the bridge, broker, install or bootstrap code, or whose acceptance says "live", to check it against a running Marvelous Designer 2026. Trigger on "verify live", "check it in Marvelous Designer", "live smoke". Orchestrator only, main checkout only.
---
# Verify a change in the real Marvelous Designer

Offline tests use a throwaway state root and recorded manifests (`tests/conftest.py`); they cannot show what Marvelous Designer does. This skill is the live check. Only the orchestrator runs it, in the main checkout, because there is one Marvelous Designer on this machine with the owner's documents open, and a live dispatch edits that document.

## Before anything live

1. Ask the owner first: Marvelous Designer must be running, with a scratch project open (never their real garment), and they must agree to the run. Live runs change the open document and `%LOCALAPPDATA%\MarvD\MCP\v2`.
2. `scripts/dev/check.sh` is green on the merged `main`.
3. If `plugin/` or install/registration code changed, the plug-in must be refreshed: the owner runs `local\setup.ps1` (it re-syncs the environment and re-registers the plug-in) and restarts Marvelous Designer. Do not run the installer yourself.

## The checks (cheapest first; stop at the first failure)

Run each through `scripts/dev/run.sh . "<cmd>"`, and read a script's `--help` before passing flags.

1. `uv run marvd-mcp-doctor --strict`: environment, plug-in registration, dispatcher contract.
2. `uv run python scripts/mcp_smoke.py`: the MCP server over stdio.
3. `uv run python scripts/live_smoke.py`: one guarded round trip through the resident dispatcher.
4. Only when the change is about a specific route: the matching `scripts/live_*_v3.py` probe.

## Report and close

- Per bead: which check, its result, and where the evidence was written (state root, screenshots, the bead notes).
- A missing response is `unknown_outcome`: inspect the scene or project state before anything else; never rerun a mutation to "see if it works".
- Close the bead only with the reason you verified (`bd close <id> --reason "..."`). If a check needs something only the owner can do (an edition-specific feature, a UI dialog), leave it for the owner-check bead.
