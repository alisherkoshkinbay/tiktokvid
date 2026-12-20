#!/usr/bin/env bash
# Simulates the whole story against a validating mock of @minecraft/server.
# Usage: bedrock/test/run.sh   (needs node; fetches @minecraft/vanilla-data for id checks)
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"; W="$(mktemp -d)"
cp "$HERE"/../packs/gravity_story_bp/scripts/*.js "$HERE"/mock.mjs "$HERE"/test.mjs "$W"/
sed -i "s#from '@minecraft/server'#from './mock.mjs'#" "$W"/*.js
echo '{"type":"module"}' > "$W"/package.json
(cd "$W" && npm i --silent --no-save @minecraft/vanilla-data@latest >/dev/null)
python3 - "$W" <<'PY'
import re,json,sys
d=sys.argv[1]+'/node_modules/@minecraft/vanilla-data/lib'
ids=lambda f: sorted(set(re.findall(r'"minecraft:([a-z0-9_]+)"', open(f'{d}/{f}').read())))
json.dump({'blocks':ids('mojang-block.d.ts'),'entities':ids('mojang-entity.d.ts'),'effects':ids('mojang-effect.d.ts'),'presets':ids('mojang-cameraPresets.d.ts')},open(sys.argv[1]+'/ids.json','w'))
PY
node "$W"/test.mjs
