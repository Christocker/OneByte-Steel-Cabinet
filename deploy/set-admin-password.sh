#!/usr/bin/env bash
# Asks for a new admin password, saves its hash in .env.local and restarts the
# laptop site. The password itself is never saved or shown.
set -euo pipefail
cd "$(dirname "$(readlink -f "$0")")/.."
env_file="${ENV_FILE:-.env.local}"

hash="$(node scripts/hash-password.mjs)"
[[ "$hash" == scrypt\$* ]] || { echo "No password was saved." >&2; exit 1; }

# Next.js reads a bare $ as a variable, so each one is escaped.
HASH="$hash" node -e '
  const fs = require("fs");
  const file = process.argv[1];
  const line = "ADMIN_PASSWORD_HASH=\x27" + process.env.HASH.replaceAll("$", "\\$") + "\x27";
  const rest = fs.readFileSync(file, "utf8").split("\n").filter((l) => !l.startsWith("ADMIN_PASSWORD_HASH="));
  while (rest.at(-1) === "") rest.pop();
  fs.writeFileSync(file, [...rest, line, ""].join("\n"), { mode: 0o600 });
' "$env_file"

[[ -n "${ENV_FILE:-}" ]] || systemctl --user restart onebyte
echo "Password saved. You can sign in now."
