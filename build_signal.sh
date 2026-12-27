#!/bin/bash
# SIGNAL 13. Usage: ./build_signal.sh [part]  → out/signal[N]/signal13_partN.mp4
set -e; cd "$(dirname "$0")"; [ -d node_modules/three ] || npm i
P=${1:-1}; export EP=signal; [ $P = 1 ] || EP=signal$P; O=out/$EP; K=${K:-4}; pids=(); for i in $(seq 0 $((K-1))); do node render.mjs seg $i $K & pids+=($!); done; for p in "${pids[@]}"; do wait $p; done
python3 audio_signal.py
for i in $(seq 0 $((K-1))); do echo "file 'seg$i.mp4'"; done > $O/segs.txt
ffmpeg -y -v error -f concat -safe 0 -i $O/segs.txt -i $O/audio.wav -c:v copy -af "loudnorm=I=-15:TP=-2,aresample=44100,alimiter=limit=0.8:level=0,volume=-1.5dB" -c:a aac -b:a 192k -movflags +faststart $O/signal13_part$P.mp4; rm $O/segs.txt
