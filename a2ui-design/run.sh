#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
root=$PWD
rev=f3016b8992af70bb1e94d5b9d165638937e190a2
labs="${LABS_DIR:-$root/.labs}"
if [[ ! -d "$labs/.git" ]]; then
  git init -q "$labs"
  git -C "$labs" remote add origin https://github.com/a2ui-project/labs.git
  git -C "$labs" sparse-checkout set samples/travel-a2ui
  git -C "$labs" fetch --filter=blob:none --depth=1 origin "$rev"
  git -C "$labs" checkout --detach FETCH_HEAD
fi
[[ "$(git -C "$labs" rev-parse HEAD)" == "$rev" ]] || exit 1
sample="$labs/samples/travel-a2ui"
cd "$sample"
python3 -m venv .venv
py="$sample/.venv/bin/python"
"$py" -m pip install -r apps/server/requirements.lock
"$py" -m pip install --no-deps -e apps/server
"$py" "$root/configure.py" "$sample"
npm ci --no-fund --no-audit
npm run build
npm run typecheck
(cd apps/flutter && flutter pub get && flutter build web --release --base-href=/flutter/ --no-web-resources-cdn)
cd "$root"
exec "$py" -m uvicorn server:app --app-dir "$sample/apps/server/src" --host 127.0.0.1 --port "${PORT:-3000}" --no-access-log
