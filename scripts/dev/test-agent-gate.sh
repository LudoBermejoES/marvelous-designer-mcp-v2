#!/usr/bin/env bash
# Throwaway repo checks for agent-gate.sh: main checkout, no changes, failing bash -n, block counter, hash-pinned files.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
T="$(cd "$(mktemp -d)" && pwd -P)"; trap 'rm -rf "$T"' EXIT
export TMPDIR="$T"
R="$T/repo"; mkdir "$R"; cd "$R"
fail() { echo "FAIL: $*" >&2; exit 1; }
g() { git -c user.name=t -c user.email=t@t "$@"; }
gate() { printf '{"cwd":"%s","agent_id":"a1"}' "$1" | bash "$here/agent-gate.sh" 2>"$T/err"; }

g init -q -b main .; mkdir scripts; echo 'echo ok' > scripts/a.sh
printf '.claude/worktrees/\n' > .gitignore; g add .; g commit -qm init
g worktree add -q -b wt .claude/worktrees/wt; W="$R/.claude/worktrees/wt"

echo 'if then' > scripts/a.sh   # uncommitted in main checkout
rc=0; gate "$R" || rc=$?; [ "$rc" = 0 ] || fail "main checkout should pass, got $rc"
g checkout -q -- scripts/a.sh

rc=0; gate "$W" || rc=$?; [ "$rc" = 0 ] || fail "no changes should pass, got $rc"

echo 'if then' > "$W/scripts/a.sh"
rc=0; gate "$W" || rc=$?; [ "$rc" = 2 ] || fail "broken script should block (2), got $rc"
grep -q 'FAILED: bash -n' "$T/err" || fail "message missing: $(cat "$T/err")"

rc=0; gate "$W" || rc=$?; [ "$rc" = 2 ] || fail "2nd block expected, got $rc"
rc=0; gate "$W" || rc=$?; [ "$rc" = 2 ] || fail "3rd block expected, got $rc"
rc=0; gate "$W" || rc=$?; [ "$rc" = 0 ] || fail "4th call should be allowed, got $rc"
grep -q 'allowing stop' "$T/err" || fail "missing loop-protection warning"

echo 'echo fixed' > "$W/scripts/a.sh"; rm -f "$T"/marvd-agent-gate/*
rc=0; gate "$W" || rc=$?; [ "$rc" = 0 ] || fail "fixed script should pass, got $rc"
g -C "$W" add -A; g -C "$W" commit -qm fix
mkdir -p "$W/scripts" && echo x > "$W/scripts/recovery_operator_guard.py"; rm -f "$T"/marvd-agent-gate/*
rc=0; gate "$W" || rc=$?; [ "$rc" = 2 ] || fail "hash-pinned file should block, got $rc"
grep -q 'FAILED: hash-pinned files' "$T/err" || fail "hash-pinned message missing: $(cat "$T/err")"
echo "PASS"
