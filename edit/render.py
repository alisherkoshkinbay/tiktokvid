import subprocess, sys
FONT = '/usr/share/fonts/opentype/inter/Inter-ExtraBold.otf'
FONT2 = '/usr/share/fonts/opentype/inter/Inter-Bold.otf'
DUR = 85.2
HITS = [(0.05, 0.05), (9.95, 0.07), (14.65, 0.05), (18.45, 0.09), (26.05, 0.06), (37.15, 0.04), (43.95, 0.07), (53.15, 0.04), (64.65, 0.06), (74.65, 0.06), (81.55, 0.05)]
FLASH = [(9.95, 0.55), (18.38, 0.75), (26.05, 0.45), (43.95, 0.45), (64.65, 0.5), (74.65, 0.35)]
Z = '1' + ''.join(f'+{a}*exp(-(t-{t})*6)*gte(t,{t})' for t, a in HITS)
S = '+'.join(f'exp(-(t-{t})*6)*gte(t,{t})' for t, a in HITS)
flashes = ''
for t, a in FLASH:
    for k, (d0, d1, m) in enumerate(((0, 0.05, 1), (0.05, 0.1, 0.6), (0.1, 0.17, 0.3), (0.17, 0.26, 0.12))):
        flashes += f",drawbox=x=0:y=0:w=iw:h=ih:color=white@{a*m:.2f}:t=fill:enable='between(t,{t+d0:.2f},{t+d1:.2f})'"
def fadealpha(t0, t1, f=0.5): return f"if(lt(t,{t0}),0,if(lt(t,{t0+f}),(t-{t0})/{f},if(lt(t,{t1-f}),1,if(lt(t,{t1}),({t1}-t)/{f},0))))"
text = (f",drawtext=fontfile={FONT}:textfile=t1.txt:fontsize=84:fontcolor=white:x=(w-tw)/2:y=500:alpha='{fadealpha(0.5, 4.6, 0.6)}':shadowcolor=black@0.7:shadowx=0:shadowy=4"
        f",drawtext=fontfile={FONT2}:textfile=t2.txt:fontsize=44:fontcolor=0x8fe6ff:x=(w-tw)/2:y=610:alpha='{fadealpha(0.9, 4.6, 0.6)}':shadowcolor=black@0.7:shadowx=0:shadowy=3"
        f",drawtext=fontfile={FONT}:textfile=t3.txt:fontsize=76:fontcolor=white:x=(w-tw)/2:y=(h-th)/2:alpha='{fadealpha(82.1, DUR + 1, 0.9)}':shadowcolor=0x6a2cff@0.8:shadowx=0:shadowy=0"
        f",drawtext=fontfile={FONT2}:textfile=t1.txt:fontsize=36:fontcolor=0x8fe6ff:x=(w-tw)/2:y=(h/2)+70:alpha='{fadealpha(82.9, DUR + 1, 0.9)}'")
vf = (
  "[0:v]trim=0:33.52,setpts=PTS-STARTPTS[v1];[1:v]trim=start=0.46,setpts=PTS-STARTPTS[v2];"
  "[v1][v2]concat=n=2:v=1:a=0,fps=60,crop=1920:790:0:60,tpad=stop_mode=add:stop_duration=3:color=black,split[f][b];"
  "[b]crop=444:790:(iw-444)/2:0,scale=270:480,boxblur=10:2,scale=1080:1920,eq=brightness=-0.10:saturation=1.25[bg];"
  f"[f]scale=1080:444,eq=contrast=1.07:saturation=1.18:gamma=0.97,scale=w='trunc(1080*({Z})/2)*2':h='trunc(444*({Z})/2)*2':eval=frame:flags=bicubic,"
  f"crop=1080:444:x='(iw-1080)/2*(1+0.9*sin(t*73)*min(1,{S}))':y='(ih-444)/2*(1+0.9*sin(t*61+1)*min(1,{S}))',vignette=angle=PI/6[fg];"
  f"[bg][fg]overlay=0:738{flashes}{text},format=yuv420p[v];"
  "[0:a]atrim=0:33.52,asetpts=N/SR/TB[a1];[1:a]atrim=start=0.46,asetpts=N/SR/TB[a2];"
  "[a1][a2]concat=n=2:v=0:a=1,aresample=44100,highpass=f=28,acompressor=threshold=-22dB:ratio=3:attack=4:release=180:makeup=2,volume=3dB,apad[g];"
  "[2:a]volume=-1dB[m];"
  "[g][m]amix=inputs=2:normalize=0:duration=longest,atrim=0:" + str(DUR) + f",afade=t=out:st={DUR-1.2}:d=1.2,volume=2.2dB,alimiter=limit=0.93,aformat=channel_layouts=stereo[a]"
)
cmd = ['ffmpeg', '-y', '-v', 'error', '-i', 'src/c1.mov', '-i', 'src/c2.mov', '-i', 'music2.wav', '-filter_complex', vf,
       '-map', '[v]', '-map', '[a]', '-t', str(DUR), '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-profile:v', 'high', '-r', '60',
       '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', sys.argv[1]]
if len(sys.argv) > 2: cmd[cmd.index('-t') + 1] = sys.argv[2]
subprocess.run(cmd, check=True)
