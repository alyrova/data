#!/bin/sh
# @purpose Block reading or editing `.env*`, key files and `secrets/`, from Read, Edit, Write and Bash.
# @why     The deny rules in settings.json cover the file tools and a few shell reads. This catches the rest
#          of the shell reads. `.env.example` holds no values, so it is allowed. The validator scans the files.
# Reads the tool call as JSON on stdin; exit 2 blocks it and stderr is shown to Claude.
input=$(cat)
text=$(printf '%s' "$input" | jq -r '.tool_input.file_path // .tool_input.command // empty' 2>/dev/null) || text=$input
[ -n "$text" ] || text=$input
secret='(^|[/[:space:]"'"'"'=])(\.env(\.[A-Za-z0-9_-]+)?|[^/[:space:]]*\.(pem|p12|key)|secrets?/)'
if printf '%s\n' "$text" | grep -Eq "$secret" && ! printf '%s\n' "$text" | grep -Eq '\.env\.example'; then
  echo "Blocked: do not read or edit secret files. This repository holds no secrets; ask the founder." >&2
  exit 2
fi
exit 0
