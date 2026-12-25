# MarvD MCP — Claude Code instructions

Guarded MCP server (`src/marvd_mcp`, Python 3.11, uv) and resident in-app dispatcher plug-in
(`plugin/`) for Marvelous Designer 2026 on Windows. How it works: `docs/architecture.md`; the safety
contract every change keeps: `docs/safety-and-verification.md`. This is the owner's fork of
`muhwagwa0112/marvelous-designer-mcp-v2` (remote `upstream`); push only to `origin`, and only when asked.

## Always on in this repo

- **Ponytail** (plugin, enabled in `.claude/settings.json`): smallest complete change. Before
  editing, find every caller the change must reach. No abstraction, option or "for later" code
  nobody asked for.
- **CodeGraph**: this repo has `.codegraph/` (git-ignored; rebuild with `codegraph init -y`).
  `codegraph_explore` (MCP, `projectPath` = the repo root) or `codegraph explore "<question>"`
  returns the verbatim source plus callers and blast radius in one call, usually cheaper than a
  grep-and-read loop over 250 modules; grep is fine for a known file or a literal string. Run
  `codegraph sync` after merges into `main`.
- **Beads** (`bd`, prefix `md`) is the task list: `bd ready`, `bd show <id>`, `bd update <id> --claim`,
  `bd close <id> --reason "<what was verified>"`. No TodoWrite or markdown TODO lists.
  `bd` runs from WSL (it is not installed on Windows).

## Running things

The project is Windows-only, and sessions usually run in WSL. Every Python command goes through
`scripts/dev/run.sh <checkout dir> "<cmd>"`: on WSL it runs the command in Windows `pwsh` with the
main checkout's `.local\uv.exe`, managed Python and cache (set up by `local\setup.ps1`), so agent
worktrees need no setup of their own.

```bash
scripts/dev/check.sh                      # full offline gate: locked sync (dev + qt), ruff, whole pytest suite
scripts/dev/run.sh . "uv run --extra dev pytest -q tests/test_x.py"   # one test file while iterating
scripts/dev/run.sh . "uv run --extra dev ruff check src/marvd_mcp/x.py"
```

Work test-first: failing test, make it pass, `scripts/dev/check.sh` before closing a bead.

Two kinds of rule hold for every agent and every change:

- **Hash-pinned files** keep their exact bytes: everything under `[tool.ruff] extend-exclude` in
  `pyproject.toml` (today only `scripts/recovery_operator_guard.py`). Other code verifies them by
  SHA-256; the agent gate refuses edits to them.
- **Live Marvelous Designer is the orchestrator's or the owner's.** Tests use a throwaway state
  root and recorded manifests (`tests/conftest.py`). Running the installer, `local\setup.ps1`,
  `scripts/live_*`, benchmarks without `--mock-verify`, or anything that writes to
  `%LOCALAPPDATA%\MarvD` changes the owner's open document or plug-in registration: only after the
  owner agrees, following the `verify-live` skill.

## How we work with agents

**Principles.** Give agents the goal, the reason and the completion criteria (a bead's acceptance),
not the steps; prescribe steps only where order matters (merges, live runs). Check finished work
once against those criteria, send back specific failures, cap retries. Delegation is a judgement
call. Boundaries stay hard: who merges, who closes beads, who touches the live app, owner
approvals. Agents report a broken harness (missing `.local\uv.exe`, a tool failing silently)
instead of working around it.

**Roles.** The main session is the **orchestrator**. It delegates when that pays: parallel work,
work that needs a lot of context it does not need to keep, or a review that should not be anchored
on its own reasoning. A change it can make and check in a few steps it makes itself. It owns what
agents cannot: live checks (`verify-live`), merges (via the integrator), closing beads, version
bumps. **Implementers** (`implementer`, `debugger`; `isolation: worktree`) work in
`.claude/worktrees/<name>` on branch `worktree-<name>`; they never push, bump, close beads or touch
the live app. The **integrator** merges worktree branches into `main` one by one, runs
`scripts/dev/check.sh` after each, and cleans up. **Reviewers** (`reviewer`, `security-auditor`) are
read-only: one review per finished branch, at most 2 fix rounds; outside an epic, ask for one when a
mistake would be costly or hard to see: the signed request protocol, the dispatcher, confirmation
tokens and checkpoints, install and registration, file paths for import and export.

**Flow.** owner asks -> `/opsx:propose` (spec, design, epic, beads incl. `owner-check`) ->
`/implement-epic` -> orchestrator runs live checks where needed and closes beads -> cleanup ->
owner-check -> `/opsx:archive`.

**Running an epic** (orchestrator only): `/implement-epic`, or the Workflow tool with
`{name: "implement-epic", args: {epic: "<bead id>"}}` (optional `maxGroups`, `dryRun`, `target`).
Start with `dryRun: true`; the first real run should be an epic of at most three beads. It never
closes beads and skips `owner-check` beads. A workflow file created after the session started is
not found by name: use `scriptPath` (`.claude/workflows/implement-epic.js`) or restart.

**Quality gate.** A `SubagentStop` hook (`scripts/dev/agent-gate.sh`) checks what a worktree agent
touched: hash-pinned files, ruff on changed Python, the tests that import a changed module
(`scripts/dev/related-tests.sh`), `bash -n` on scripts. It blocks (exit 2, max 3 times) until they
pass. The full suite stays the integrator's job. Self-tests: `bash scripts/dev/test-agent-gate.sh`,
`bash scripts/dev/test-clean-worktrees.sh`.

**Worktrees.** `.claude/worktrees/` is git-ignored; `.worktreeinclude` copies nothing (the
toolchain stays in the main checkout's `.local/`). Each worktree gets its own `.venv`.
`scripts/dev/clean-worktrees.sh [--dry-run] [--targets-only]` removes merged worktrees with branch
and `.venv` and keeps the rest.

**Owner check.** Each epic has one bead labelled `owner-check` with the exact steps the owner runs
in Marvelous Designer; it is blocked by all other beads and blocks archive.

## OpenSpec + beads

OpenSpec is the contract (proposal, specs, design); beads is the task list. Schema `spec-beads`
(`openspec/schemas/spec-beads`): no `tasks.md`; each change has one epic and issues labelled
`openspec:<change>`, indexed in the change's `beads.md` (an index, never ticked). `design.md`
records decisions and constraints, not a step-by-step plan. A fix that changes no specified
behaviour needs no OpenSpec change: one bead with an acceptance is enough.

- **Propose** (`/opsx:propose`): proposal, specs, design, then the epic and issues with `bd create`
  (acceptance = how to verify, saying which parts are offline and which need a live run), ordered
  with `bd dep add`; write `beads.md`.
- **Apply** (`/opsx:apply`): take work from `bd ready --parent <epic>`, claim, implement, check,
  close with the reason. The apply skill's checkbox steps do not apply here; ignore "0/0 tasks".
- **Archive** (`/opsx:archive`): only when `bd show <epic>` has no open children. The archive skill
  cannot see beads and reports "0 incomplete tasks": check beads yourself first.

`docs/history.md` keeps what was worth saving from the plans and receipts before this setup. The
JSON files left in the dated `docs/` folders are inputs of tests and scripts, not plans.

## Which skill or agent for which job

Skills are cheap context: load the one that covers the task. Agent types are options, except the
boundaries: `reviewer` and `security-auditor` are read-only, only the `integrator` merges.

| The task | Use |
|---|---|
| A feature or a change to one | OpenSpec skills with beads (above) |
| Implementing beads in parallel | `/implement-epic` (`implementer` agents in worktrees) |
| A bug, a failing or flaky test, a traceback | `debugger` agent |
| Merging worktree branches, full check, cleanup | `integrator` agent |
| Reviewing a branch before merging | `reviewer` agent, or `/code-review` |
| The request protocol, dispatcher, tokens, install, paths | `security-auditor` agent |
| Checking a change in the running Marvelous Designer | `verify-live` skill (orchestrator, owner agrees first) |
| Garment quality: drafting, sewing, plates, staged draping, fabric physics | `skills/md-garment-authoring` (the product skill shipped for MCP clients) |
| Garments to Unreal with iClone, Character Creator and Blender | `skills/marvelous-to-unreal`; Blender and Unreal skills from their plugins |
