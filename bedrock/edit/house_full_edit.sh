#!/usr/bin/env bash
# Full-frame 9:16 edit: the wide recording in the middle, blurred copy above and below.
# Usage: house_full_edit.sh p1 p2 p3 p4 out.mp4   (caption PNGs from house_caps_full.py in the cwd)
set -euo pipefail
ffmpeg -y -ss 0.4 -i "$1" -i "$2" -i "$3" -i "$4" -loop 1 -i title.png -loop 1 -i dims.png -loop 1 -i end.png -filter_complex "\
[0:v]fps=60,setpts=PTS-STARTPTS[v0];[1:v]fps=60[v1];[2:v]fps=60[v2];[3:v]fps=60[v3];\
[v0][0:a][v1][1:a][v2][2:a][v3][3:a]concat=n=4:v=1:a=1[cv][ca];\
[cv]crop=1920:788:0:64,split[s0][s1];[s1]crop=760:130:40:170,gblur=sigma=3[ch];[s0][ch]overlay=40:35:enable='lt(t,2.9)',\
setpts=PTS/1.4,fps=30,eq=contrast=1.06:saturation=0.92,curves=r='0/0 0.5/0.52 1/1':b='0/0 0.5/0.47 1/0.96',split[f1][f2];\
[f1]scale=1080:444:flags=lanczos,unsharp=5:5:0.8:3:3:0.3,setsar=1[fg];\
[f2]scale=-2:480,crop=270:480,gblur=sigma=12,eq=brightness=-0.07,scale=1080:1920,setsar=1[bg];[bg][fg]overlay=0:738[m];\
[4:v]format=rgba,fade=in:st=0.2:d=0.25:alpha=1,fade=out:st=3.1:d=0.3:alpha=1[t];\
[5:v]format=rgba,fade=in:st=3.6:d=0.25:alpha=1,fade=out:st=7.2:d=0.3:alpha=1[d];\
[6:v]format=rgba,fade=in:st=61.2:d=0.3:alpha=1[e];\
[m][t]overlay=enable='lt(t,3.45)':shortest=1[x];[x][d]overlay=enable='between(t,3.6,7.5)':shortest=1[y];[y][e]overlay=enable='gte(t,61.1)':shortest=1,format=yuv420p[v];\
[ca]atempo=1.4,loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000[a]" \
-map "[v]" -map "[a]" -c:v libx264 -preset slow -crf 16 -profile:v high -level 4.2 -movflags +faststart -c:a aac -b:a 192k -r 30 "$5"
