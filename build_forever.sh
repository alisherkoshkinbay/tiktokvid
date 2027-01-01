#!/bin/bash
# WHAT IF YOU COULD NEVER DIE? (16:9) → out/forever/never_die.mp4
set -e; cd "$(dirname "$0")"; [ -d node_modules/three ] || npm i
export EP=forever; O=out/forever; K=${K:-4}; pids=(); for i in $(seq 0 $((K-1))); do node render.mjs seg $i $K & pids+=($!); done; for p in "${pids[@]}"; do wait $p; done
python3 audio_forever.py
for i in $(seq 0 $((K-1))); do echo "file 'seg$i.mp4'"; done > $O/segs.txt
ffmpeg -y -v error -f concat -safe 0 -i $O/segs.txt -i $O/audio.wav -c:v copy -af "loudnorm=I=-15:TP=-2:LRA=14,aresample=44100,alimiter=limit=0.72:level=0" -c:a aac -b:a 192k -movflags +faststart $O/never_die.mp4; rm $O/segs.txt
