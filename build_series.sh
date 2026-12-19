#!/usr/bin/env bash
# Series pipeline. For each chapter: render frames (parallel headless Chromium workers) -> export audio cues ->
# synthesize the soundtrack -> 2-pass H.264 encode -> delete frames.
#   ./build_series.sh            all chapters
#   ./build_series.sh 2 5        only chapters 2 and 5
#   PREVIEW="3 48 58" ./build_series.sh   10 s preview of chapter 3 (seconds 48-58)
# When all chapters exist, they are also joined into output/series/the_last_night_complete_1080x1920.mp4
# Env: WORKERS (default 3), KEEP_FRAMES=1 to keep the JPEG frames.
set -euo pipefail
cd "$(dirname "$0")"
[ -d node_modules/three ] || npm install
WORKERS=${WORKERS:-3}
mkdir -p build/series output/series
ENC="-c:v libx264 -preset slow -b:v 8500k -maxrate 12M -bufsize 16M -pix_fmt yuv420p -profile:v high"
TITLES=$(node --input-type=module -e "import S from './src/series/series.js'; console.log(S.chapters.map(c => c.title.join('_').toLowerCase()).join(' '))")
read -ra TITLE <<< "$TITLES"

build() { # chapter, start frame, end frame, output file
  local C=$1 F0=$2 F1=$3 OUTF=$4 D=build/series/ch$1
  mkdir -p $D/frames
  node render.js --ch $C --scale 1 --times 0 --events $D/cues.json --out $D/tmp > /dev/null 2>&1; rm -rf $D/tmp
  local n=$(( (F1 - F0 + WORKERS - 1) / WORKERS )) pids=()
  for ((w = 0; w < WORKERS; w++)); do
    local a=$((F0 + w * n)) b=$((F0 + (w + 1) * n)); ((b > F1)) && b=$F1
    node render.js --ch $C --start $a --end $b --out $D/frames --skip 1 > $D/render_$w.log 2>&1 & pids+=($!)
  done
  for p in "${pids[@]}"; do wait $p; done
  local got=$(ls $D/frames | wc -l); [ "$got" -ge $((F1 - F0)) ] || { echo "ch$C: only $got frames"; exit 1; }
  python3 audio/series_audio.py $D/cues.json $D/audio.wav
  local SS=$(python3 -c "print($F0/30)") DUR=$(python3 -c "print(($F1-$F0)/30)")
  ffmpeg -loglevel error -y -framerate 30 -start_number $F0 -i $D/frames/%05d.jpg $ENC -pass 1 -passlogfile $D/x264 -an -f null /dev/null
  ffmpeg -loglevel error -y -framerate 30 -start_number $F0 -i $D/frames/%05d.jpg -ss $SS -t $DUR -i $D/audio.wav $ENC -pass 2 \
    -passlogfile $D/x264 -movflags +faststart -c:a aac -b:a 192k -shortest "$OUTF"
  [ "${KEEP_FRAMES:-0}" = 1 ] || rm -rf $D/frames
  ffprobe -v error -select_streams v:0 -show_entries stream=width,height,r_frame_rate,nb_frames -show_entries format=duration -of compact "$OUTF"
}

if [ -n "${PREVIEW:-}" ]; then
  read -r C S E <<< "$PREVIEW"
  build $C $((S * 30)) $((E * 30)) output/series/preview_ch${C}_${S}-${E}s.mp4
  exit 0
fi
CHS=("$@"); [ ${#CHS[@]} -gt 0 ] || CHS=($(seq 1 ${#TITLE[@]}))
for C in "${CHS[@]}"; do
  TOT=$(node --input-type=module -e "import S from './src/series/series.js'; console.log(S.chapters[$C-1].duration)")
  F1=$(python3 -c "print(round($TOT*30))")
  build $C 0 $F1 "output/series/ch${C}_${TITLE[$((C-1))]}_1080x1920.mp4"
done

# complete story: all chapters back to back (stream copy — identical encode settings, no re-encode)
ALL=(); for C in $(seq 1 ${#TITLE[@]}); do f="output/series/ch${C}_${TITLE[$((C-1))]}_1080x1920.mp4"; [ -f "$f" ] && ALL+=("$f"); done
if [ ${#ALL[@]} -eq ${#TITLE[@]} ]; then
  printf "file '%s'\n" "${ALL[@]/#/$PWD/}" > build/series/concat.txt
  ffmpeg -loglevel error -y -f concat -safe 0 -i build/series/concat.txt -c copy -movflags +faststart output/series/the_last_night_complete_1080x1920.mp4
  ffprobe -v error -show_entries format=duration -of compact output/series/the_last_night_complete_1080x1920.mp4
fi
# two halves of the complete story (each under 500 MB, for upload limits)
if [ ${#ALL[@]} -eq 6 ]; then
  for H in "1 0 1 2" "2 3 4 5"; do set -- $H; P=$1; shift; : > build/series/half$P.txt
    for i in "$@"; do echo "file '$PWD/${ALL[$i]}'" >> build/series/half$P.txt; done
    R=$(( $1 + 1 ))-$(( $1 + 2 ))-$(( $1 + 3 ))
    ffmpeg -loglevel error -y -f concat -safe 0 -i build/series/half$P.txt -c copy -movflags +faststart output/series/the_last_night_complete_part${P}_ch${R}_1080x1920.mp4
  done
fi
