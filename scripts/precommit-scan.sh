#!/usr/bin/env bash
# Counts (never prints) secret-looking patterns in the staged diff, and checks no env/key files are staged.
set -u
bad_files=$(git diff --cached --name-only | grep -cE '(^|/)\.env($|\.)|\.key$|\.pem$|id_rsa' | grep -v '^0$' || true)
names=$(git diff --cached --name-only | grep -E '(^|/)\.env' | grep -v '\.env\.example$' | wc -l | tr -d ' ')
hex=$(git diff --cached -U0 | grep -E '^\+' | grep -cE '\b[0-9a-fA-F]{64}\b' || true)
sk=$(git diff --cached -U0 | grep -E '^\+' | grep -cE 'sk-[A-Za-z0-9]{20,}' || true)
pk=$(git diff --cached -U0 | grep -E '^\+' | grep -cE 'BEGIN [A-Z ]*PRIVATE' || true)
echo "env-files-staged=$names hex64-lines=$hex sk-lines=$sk pem-lines=$pk"
