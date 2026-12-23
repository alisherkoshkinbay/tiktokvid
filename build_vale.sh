#!/usr/bin/env bash
# THE VALE pipeline: render one episode chapter at 1080x1920/30fps with parallel headless workers, synthesize the
# cue-driven soundtrack, 2-pass H.264 encode, verify with ffprobe.
#   ./build_vale.sh 1 ep1_the_vale_preview      chapter index in src/vale/series.js, output name
# Env: WORKERS (default 3), KEEP_FRAMES=1 to keep the JPEG frames.
set -euo pipefail
cd "$(dirname "$0")"
[ -d node_modules/three ] || npm install
C=$1; NAME=$2; WORKERS=${WORKERS:-3}
D=build/vale/ch$C; OUTF=output/vale/${NAME}_${SIZE:-1080x1920}.mp4
mkdir -p $D/frames output/vale
ENC="-c:v libx264 -preset slow -b:v 8500k -maxrate 12M -bufsize 16M -pix_fmt yuv420p -profile:v high"
TOT=$(node --input-type=module -e "import S from './src/vale/series.js'; console.log(S.chapters[$C-1].duration)")
F1=$(python3 -c "print(round($TOT*30))")
node render.js --series vale --ch $C --scale 1 --times 0 --events $D/cues.json --out $D/tmp > /dev/null 2>&1; rm -rf $D/tmp
n=$(( (F1 + WORKERS - 1) / WORKERS )); pids=()
for ((w = 0; w < WORKERS; w++)); do
  a=$((w * n)); b=$(((w + 1) * n)); ((b > F1)) && b=$F1
  node render.js --series vale --ch $C --start $a --end $b --out $D/frames --skip 1 > $D/render_$w.log 2>&1 & pids+=($!)
done
for p in "${pids[@]}"; do wait $p; done
got=$(ls $D/frames | wc -l); [ "$got" -ge $F1 ] || { echo "ch$C: only $got frames"; exit 1; }
python3 audio/series_audio.py $D/cues.json $D/audio.wav
ffmpeg -loglevel error -y -framerate 30 -i $D/frames/%05d.jpg $ENC -pass 1 -passlogfile $D/x264 -an -f null /dev/null
ffmpeg -loglevel error -y -framerate 30 -i $D/frames/%05d.jpg -i $D/audio.wav $ENC -pass 2 -passlogfile $D/x264 \
  -movflags +faststart -c:a aac -b:a 192k -shortest "$OUTF"
[ "${KEEP_FRAMES:-0}" = 1 ] || rm -rf $D/frames
ffprobe -v error -select_streams v:0 -show_entries stream=width,height,r_frame_rate,nb_frames -show_entries format=duration -of compact "$OUTF"
