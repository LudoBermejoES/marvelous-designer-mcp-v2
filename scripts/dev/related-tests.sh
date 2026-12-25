#!/usr/bin/env bash
# Prints the test files related to the given repo-relative paths (space-separated), for the agent gate:
# a test file itself, and every test that imports a touched marvd_mcp module or names a touched plugin file.
# shortcut: matches imports by module name only, so an indirect dependency is left to the full check.sh.
set -euo pipefail
out=()
for f in "$@"; do
  case "$f" in
    tests/*.py) [ -f "$f" ] && case "$(basename "$f")" in test_*) out+=("$f") ;; esac ;;
    src/marvd_mcp/*.py)
      m="${f#src/}"; m="${m%.py}"; m="${m%/__init__}"; m="${m//\//.}"
      leaf="${m##*.}"; parent="${m%.*}"
      while IFS= read -r t; do out+=("$t"); done < <(grep -rlE "(import|from) ${m//./\\.}\b|from ${parent//./\\.} import ([^#]*[ ,(])?${leaf}\b" tests --include='test_*.py' || true) ;;
    plugin/*.py)
      while IFS= read -r t; do out+=("$t"); done < <(grep -rl "$(basename "$f" .py)" tests --include='test_*.py' || true) ;;
  esac
done
[ "${#out[@]}" -eq 0 ] || printf '%s\n' "${out[@]}" | sort -u | tr '\n' ' '
