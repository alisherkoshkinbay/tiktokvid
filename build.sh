#!/usr/bin/env bash
# Full pipeline: render frames (2 parallel headless Chromium workers) -> synthesize audio -> encode MP4.
set -euo pipefail
cd "$(dirname "$0")"
[ -d node_modules/three ] || npm install
mkdir -p build/frames output
TOTAL=$(node -e "const t=require('./src/timeline.json');console.log(Math.round(t.fps*t.duration))")
HALF=$((TOTAL/2))
node render.js --start 0 --end $HALF --out build/frames --skip 1 --events build/audio_events.json > build/render_0.log 2>&1 &
node render.js --start $HALF --end $TOTAL --out build/frames --skip 1 > build/render_1.log 2>&1 &
wait
python3 audio/make_audio.py src/timeline.json build/audio_events.json build/soundtrack.wav
ENC="-c:v libx264 -preset slow -b:v 8500k -maxrate 12M -bufsize 16M -pix_fmt yuv420p -profile:v high"
ffmpeg -y -framerate 30 -i build/frames/%05d.jpg $ENC -pass 1 -passlogfile build/x264 -an -f null /dev/null
ffmpeg -y -framerate 30 -i build/frames/%05d.jpg -i build/soundtrack.wav $ENC -pass 2 -passlogfile build/x264 \
  -movflags +faststart -c:a aac -b:a 192k -shortest output/the_last_night_1080x1920.mp4
echo "done -> output/the_last_night_1080x1920.mp4"
