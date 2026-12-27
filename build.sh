#!/bin/bash
# Full render: out/kek.mp4 (needs node, playwright+chromium, ffmpeg, python3 with numpy/scipy)
set -e; cd "$(dirname "$0")"; [ -d node_modules/three ] || npm i
K=${K:-4}; pids=(); for i in $(seq 0 $((K-1))); do node render.mjs seg $i $K & pids+=($!); done; for p in "${pids[@]}"; do wait $p; done
python3 audio.py
for i in $(seq 0 $((K-1))); do echo "file 'seg$i.mp4'"; done > out/segs.txt
ffmpeg -y -v error -f concat -safe 0 -i out/segs.txt -i out/audio.wav -c:v copy -af loudnorm=I=-15:TP=-2,aresample=44100,alimiter=limit=0.8:level=0,volume=-1.5dB -c:a aac -b:a 192k -shortest -movflags +faststart out/kek.mp4; rm out/segs.txt
