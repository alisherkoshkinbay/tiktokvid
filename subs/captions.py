"""Post-production for a standalone video: captions (.ass) and optional voiceover mix.

Usage: python3 subs/captions.py video.json out.ass          write captions
       python3 subs/captions.py --mix video.json in.wav out.wav   mix voiceover, ducking the soundtrack under it
video.json is the video file's default export (functions dropped). captions: { hook: [t0, t1, text],
lines: [[t0, t1, text, speaker?]], end: [t0, t1, text] };  vo: [{ t, file, gain? }] with paths from the repo root.
"""
import json, subprocess, sys

COLORS = ['&H3A9BFF&', '&HC8E05A&', '&H4FE3FF&', '&H7A9BF0&', '&HF0B46E&', '&HD8D0C8&']

def ts(t): return f'{int(t // 3600)}:{int(t % 3600 // 60):02d}:{t % 60:05.2f}'
def clean(s): return s.replace('\\', '/').replace('{', '(').replace('}', ')').replace('\n', '\\N')

def captions(v, out):
    c = v.get('captions') or {}; land = v.get('frame') == 'landscape'; game = v.get('frame') == 'game'
    w, h = (1920, 1080) if land else (1080, 1920)
    sub_mv, hook_mv = (150, 90) if land else (440, 300) if not game else (480, 420)
    fmt = 'Name,Fontname,Fontsize,PrimaryColour,OutlineColour,BackColour,Bold,BorderStyle,Outline,Shadow,Alignment,MarginL,MarginR,MarginV,Encoding'
    def style(n, size, al, mv): return f'Style: {n},Inter ExtraBold,{size},&H00FFFFFF,&H00000000,&H96000000,0,1,6,2,{al},110,150,{mv},1'
    ev = []; who = {}
    for key in ('hook', 'end'):
        if c.get(key): t0, t1, txt = c[key]; ev.append(f'Dialogue: 1,{ts(t0)},{ts(t1)},Hook,,0,0,0,,{{\\fad(150,250)}}{clean(txt)}')
    for t0, t1, txt, *sp in c.get('lines', []):
        name = ''
        if sp and sp[0]: col = who.setdefault(sp[0], COLORS[len(who) % len(COLORS)]); name = f'{{\\c{col}}}{clean(sp[0])}{{\\c&HFFFFFF&}}\\N'
        ev.append(f'Dialogue: 0,{ts(t0)},{ts(t1)},Sub,,0,0,0,,{{\\fad(80,120)}}{name}{clean(txt)}')
    open(out, 'w').write('\n'.join(['[Script Info]', 'ScriptType: v4.00+', f'PlayResX: {w}', f'PlayResY: {h}', 'WrapStyle: 0', 'ScaledBorderAndShadow: yes', '',
        '[V4+ Styles]', 'Format: ' + fmt, style('Sub', 50 if land else 60, 2, sub_mv), style('Hook', 66 if land else 78, 8, hook_mv), '',
        '[Events]', 'Format: Layer,Start,End,Style,Name,MarginL,MarginR,MarginV,Effect,Text', *ev]) + '\n')

def mix(v, src, out):
    vo = v['vo']; args = ['ffmpeg', '-v', 'error', '-y', '-i', src]
    for x in vo: args += ['-i', x['file']]
    f = [f'[{i + 1}:a]aresample=44100,aformat=channel_layouts=stereo,volume={x.get("gain", 1)},adelay={int(x["t"] * 1000)}:all=1[v{i}]' for i, x in enumerate(vo)]
    f.append(''.join(f'[v{i}]' for i in range(len(vo))) + f'amix=inputs={len(vo)}:normalize=0,apad,asplit[vo][key]')
    f.append('[0:a]aresample=44100[bed];[bed][key]sidechaincompress=threshold=0.03:ratio=5:attack=40:release=400[duck];[duck][vo]amix=inputs=2:normalize=0:duration=first,alimiter=limit=0.95:level=0[a]')
    subprocess.check_call(args + ['-filter_complex', ';'.join(f), '-map', '[a]', '-t', str(v['duration']), out])

if __name__ == '__main__':
    if sys.argv[1] == '--mix': mix(json.load(open(sys.argv[2])), sys.argv[3], sys.argv[4])
    else: captions(json.load(open(sys.argv[1])), sys.argv[2])
