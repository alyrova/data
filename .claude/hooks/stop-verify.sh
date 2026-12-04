#!/bin/sh
# @purpose Stop hook: run `pnpm validate` when data, schemas, licences or the validator changed, and block the
#          end of the turn if it fails.
# @why     A worker says "done" before it checks. Validation is the gate for every data change and takes about
#          two seconds here. Lint, types and tests stay in the `verify` skill. Claude Code ends the turn after
#          eight blocks in a row, so this must stay fast. Exit 2 blocks; stderr is shown to Claude.
cd "${CLAUDE_PROJECT_DIR:-.}" || exit 0
changed=$({ git diff --name-only --diff-filter=d HEAD; git ls-files --others --exclude-standard; } 2>/dev/null |
  grep -E '^(datasets/|LICENSES/|LICENSE$|scripts/)')
[ -n "$changed" ] || exit 0
if ! out=$(pnpm validate 2>&1); then
  echo "Blocked: pnpm validate fails. Fix the data or the schema, then finish." >&2
  printf '%s\n' "$out" | tail -20 >&2
  exit 2
fi
exit 0
