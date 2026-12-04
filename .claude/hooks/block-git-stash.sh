#!/bin/sh
# @purpose Block `git stash` in every form.
# @why     A stash hides work where no other agent or worktree can see it, and it is easy to lose.
#          Use a branch or a worktree instead. This backs up the deny rule in settings.json.
# Reads the tool call as JSON on stdin; exit 2 blocks it and stderr is shown to Claude.
input=$(cat)
cmd=$(printf '%s' "$input" | jq -r '.tool_input.command // empty' 2>/dev/null) || cmd=$input
[ -n "$cmd" ] || cmd=$input
if printf '%s\n' "$cmd" | grep -Eq 'git[[:space:]]+(-C[[:space:]]+[^[:space:]]+[[:space:]]+)?stash([[:space:]]|$|["'"'"';&|)])'; then
  echo "Blocked: never use git stash. Commit to a branch or use a worktree instead." >&2
  exit 2
fi
exit 0
