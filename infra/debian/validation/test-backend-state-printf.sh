#!/usr/bin/env bash
set -Eeuo pipefail
umask 077
work=$(mktemp -d)
trap 'rm -rf -- "$work"' EXIT HUP INT TERM

# Reproduce the exact production format strings without invoking the deployer.
printf '%s\\n%s\\n' '/release/old' '0123456789abcdef0123456789abcdef01234567' > "$work/bad-pending"
printf '%s\n%s\n' '/release/old' '0123456789abcdef0123456789abcdef01234567' > "$work/good-pending"
mapfile -t bad < "$work/bad-pending"
mapfile -t good < "$work/good-pending"
[[ ${#bad[@]} -eq 1 && ${bad[0]} == *'\n'* ]] || { echo 'FAIL: expected literal-escape reproduction did not match'; exit 1; }
[[ ${#good[@]} -eq 2 && ${good[0]} == '/release/old' && ${good[1]} =~ ^[a-f0-9]{40}$ ]] || { echo 'FAIL: corrected transaction record malformed'; exit 1; }
printf '%s\\n' '0123456789abcdef0123456789abcdef01234567' > "$work/bad-sha"
printf '%s\n' '0123456789abcdef0123456789abcdef01234567' > "$work/good-sha"
[[ $(cat "$work/bad-sha") == *'\n'* ]] || { echo 'FAIL: expected literal SHA escape'; exit 1; }
[[ $(cat "$work/good-sha") =~ ^[a-f0-9]{40}$ ]] || { echo 'FAIL: corrected SHA record malformed'; exit 1; }
echo 'PASS: production double-escaped printf formats create literal backslash-n and break pending mapfile/SHA parsing'
echo 'PASS: corrected formats create two transaction lines and a valid SHA line'
