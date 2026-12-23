#!/usr/bin/env bash
# Standalone video pipeline for src/videos/<slug>.js: check, render, soundtrack, voiceover, captions, encode.
#   ./make_video.sh <slug> check               camera scan (cameras inside blocks) and script errors
#   ./make_video.sh <slug> stills 1,4.5,9      still frames at those seconds -> build/videos/<slug>/stills
#   ./make_video.sh <slug> draft               fast half-size video -> output/videos/<slug>_draft.mp4
#   ./make_video.sh <slug>                     full video -> output/videos/<slug>.mp4
# Env: WORKERS (default: CPU count - 1). Re-running after an interruption keeps finished frames unless the script changed.
set -euo pipefail
cd "$(dirname "$0")"
V=${1:?usage: make_video.sh <slug> [check|stills <times>]}; MODE=${2:-full}
[[ "$V" =~ ^[a-zA-Z0-9_-]+$ ]] && [ -f "src/videos/$V.js" ] || { echo "no src/videos/$V.js"; exit 1; }
[ -d node_modules/three ] || npm ci --silent
python3 -c 'import numpy, scipy' 2>/dev/null || pip install -q numpy scipy
D=build/videos/$V; mkdir -p "$D" output/videos
if [ "$MODE" = check ]; then
  node render.js --video "$V" --scale 0.25 --scan 1 --times 0 --out "$D/probe" | tee "$D/check.log"
  ! grep -qE '\[pageerror\]|scan shot' "$D/check.log"; exit
fi
if [ "$MODE" = stills ]; then
  node render.js --video "$V" --scale "${SCALE:-0.5}" --times "${3:?times}" --out "$D/stills"; exit
fi
SC=1; OUT=output/videos/$V.mp4; FR=frames
if [ "$MODE" = draft ]; then SC=0.5; OUT=output/videos/${V}_draft.mp4; FR=draft_frames; fi
KEY=$(cat "src/videos/$V.js" src/videos/worlds.js src/*.js src/engine/*.js src/vale/*.js | sha256sum | cut -d' ' -f1)
[ "$(cat "$D/$FR.key" 2>/dev/null)" = "$KEY" ] || rm -rf "${D:?}/${FR:?}"
echo "$KEY" > "$D/$FR.key"; mkdir -p "$D/$FR"
node --input-type=module -e "import v from './src/videos/$V.js'; console.log(JSON.stringify(v))" > "$D/video.json"
F=$(python3 -c "import json; print(round(json.load(open('$D/video.json'))['duration'] * 30))")
node render.js --video "$V" --scale 0.25 --times 0 --events "$D/cues.json" --out "$D/probe" > "$D/cues.log"
W=${WORKERS:-$(($(nproc) > 1 ? $(nproc) - 1 : 1))}; n=$(((F + W - 1) / W)); pids=()
trap 'kill "${pids[@]}" 2>/dev/null || true' EXIT
for ((w = 0; w < W; w++)); do
  node render.js --video "$V" --scale $SC --start $((w * n)) --end $(((w + 1) * n)) --out "$D/$FR" --skip 1 > "$D/render_$w.log" 2>&1 & pids+=($!)
done
for p in "${pids[@]}"; do wait "$p" || { tail -5 "$D"/render_*.log; exit 1; }; done
got=$(find "$D/$FR" -name '*.jpg' | wc -l); [ "$got" -eq "$F" ] || { echo "only $got of $F frames"; exit 1; }
python3 audio/series_audio.py "$D/cues.json" "$D/audio.wav"; A=$D/audio.wav
if grep -q '"vo":\[{' "$D/video.json"; then python3 subs/captions.py --mix "$D/video.json" "$A" "$D/mixed.wav"; A=$D/mixed.wav; fi
python3 subs/captions.py "$D/video.json" "$D/captions.ass"
ffmpeg -loglevel error -y -framerate 30 -i "$D/$FR/%05d.jpg" -i "$A" -vf "ass=$D/captions.ass" -c:v libx264 -preset medium -crf 18 -maxrate 12M -bufsize 24M \
  -pix_fmt yuv420p -profile:v high -c:a aac -b:a 192k -shortest -movflags +faststart "$OUT"
rm -rf "${D:?}/${FR:?}"
ffprobe -v error -show_entries stream=codec_name,width,height -show_entries format=duration,size -of compact "$OUT"
