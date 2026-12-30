#!/usr/bin/env bash
# Browser test of the admission profile flow (login, signing, mobile change, re-sign, logout): npm run test:e2e
# Runs a temporary copy of the app on the local Firebase emulators with a demo project, so it can't reach production:
# no real .env is copied and Chromium may only open 127.0.0.1. Needs: java, firebase CLI, Chromium/Chrome.
set -euo pipefail
repo=$(cd "$(dirname "$0")/.." && pwd)
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
app=$tmp/app; out=${E2E_OUT:-$repo/e2e/out}; mkdir -p "$app" "$out"; rm -f "$out/fail.png"

export CHROME=${CHROME:-$(command -v chromium || command -v chromium-browser || command -v google-chrome || true)}
[ -n "$CHROME" ] || { echo "Chromium or Chrome not found. Set CHROME=/path/to/it."; exit 1; }

cp -r "$repo"/{src,public,netlify,package.json,tailwind.config.js} "$repo"/e2e/*.mjs "$app"/
ln -s "$repo/node_modules" "$app/node_modules"
# Exported, so they win over any REACT_APP_* already in the shell.
export REACT_APP_FIREBASE_API_KEY=demo REACT_APP_FIREBASE_AUTH_DOMAIN=demo-e2e.firebaseapp.com \
  REACT_APP_FIREBASE_PROJECT_ID=demo-e2e REACT_APP_FIREBASE_APP_ID=demo

# Point the copy's three SDKs at the emulators.
cat >> "$app/src/firebase/firebase.js" <<'JS'
import { connectFirestoreEmulator } from 'firebase/firestore';
import { connectAuthEmulator } from 'firebase/auth';
connectFirestoreEmulator(db, '127.0.0.1', 8787);
connectAuthEmulator(auth, 'http://127.0.0.1:9199', { disableWarnings: true });
JS
cat >> "$app/src/profile/firebase.js" <<'JS'
import { connectFirestoreEmulator } from 'firebase/firestore/lite'
connectFirestoreEmulator(db, '127.0.0.1', 8787)
JS

cp "$repo/firestore.rules" "$tmp/"
cat > "$tmp/firebase.json" <<'JSON'
{"firestore":{"rules":"firestore.rules"},"emulators":{"firestore":{"host":"127.0.0.1","port":8787},"auth":{"host":"127.0.0.1","port":9199},"ui":{"enabled":false},"singleProjectMode":false}}
JSON

echo "Building the test copy…"
(cd "$app" && GENERATE_SOURCEMAP=false DISABLE_ESLINT_PLUGIN=true CI=false npx react-scripts build > "$out/build.log" 2>&1) || { tail -30 "$out/build.log"; exit 1; }
cd "$tmp"
OUT=$out timeout 150 firebase emulators:exec --project demo-e2e --only firestore,auth "cd '$app' && node flow.mjs"
