"""Burn English dialogue subtitles, an opening hook line and a part badge into a rendered Vale episode.

The characters speak in wordless voices, so their lines appear on screen as subtitles timed to their mouth movements.
Usage: python3 subs/vale_subs.py <episode-number>   (reads output/vale/<name>_1080x1920.mp4, writes <name>_subs_1080x1920.mp4)
"""
import subprocess, sys, os

# speaker -> ASS colour (&HBBGGRR)
COL = {'YOU': '&HFFFFFF&', 'TILDA': '&H7A9BF0&', 'ROOK': '&H3A9BFF&', 'MARA': '&HC8E05A&', 'PIP': '&H4FE3FF&', 'OSWIN': '&HD8D0C8&'}

EPISODES = {
    1: dict(name='ep1_the_vale', part=1, next='PART 2',
            hook=(0.3, 3.6, 'Something is watching the village...'),
            lines=[
                (10.2, 11.9, 'ROOK', 'See? I told you there was a village.'),
                (13.9, 15.0, 'ROOK', 'Last one there cooks dinner!'),
                (15.0, 16.3, 'MARA', 'You say that every time.'),
                (19.9, 21.5, 'PIP', 'Travellers! Real travellers!'),
                (21.6, 23.0, 'ROOK', "Hey, little guy. Where are we?"),
                (23.0, 24.0, 'PIP', 'The Vale!'),
                (24.0, 25.4, 'MARA', "He's adorable."),
                (26.3, 28.8, 'OSWIN', "Welcome. No one has come through here in years."),
                (31.7, 33.8, 'OSWIN', 'Old Bellwright has watched over us since before I was born.'),
                (58.7, 59.9, 'MARA', 'PIP! RING THE BELL!'),
                (78.3, 79.8, 'PIP', "He's awake! Bellwright is awake!"),
                (80.7, 82.3, 'ROOK', 'Did a statue just save us?'),
                (84.5, 87.2, 'OSWIN', 'The wolves only howl like that when HE walks the forest...'),
                (96.5, 97.9, 'MARA', 'ROOK, WAIT!'),
            ]),
    'pov': dict(name='pov_preview', badge='THE VALE  •  POV', next='THE FULL POV', game=True,
            hook=(0.3, 16.4, 'POV: you ignored the warning'),
            lines=[
                (1.2, 3.0, 'PIP', "Don't go into the forest! PLEASE!"),
                (8.7, 9.6, None, '[something is running at you]'),
                (12.2, 13.4, 'YOU', '...uh oh.'),
            ]),
    'pov16': dict(name='pov_preview', size='1920x1080', badge='THE VALE  •  POV', next='THE FULL POV', land=True,
            hook=(0.3, 3.6, 'POV: you ignored the warning'),
            lines=[
                (1.2, 3.0, 'PIP', "Don't go into the forest! PLEASE!"),
                (8.7, 9.6, None, '[something is running at you]'),
                (12.2, 13.4, 'YOU', '...uh oh.'),
            ]),
    'day': dict(name='pov_first_day', size='1920x1080', badge='THE VALE  •  POV', next='PART 2', land=True,
            hook=(0.3, 6.0, 'POV: your first day in The Vale'),
            lines=[
                (12.4, 14.0, 'PIP', 'Hi!! A new traveller!'),
                (15.0, 16.6, 'PIP', 'Come on, follow me!'),
                (27.6, 30.2, 'OSWIN', 'Welcome to the Vale, young traveller.'),
                (31.0, 33.6, 'OSWIN', 'The forest is not safe. Take this.'),
                (34.4, 35.8, None, '[You got: Wooden Sword]'),
                (40.6, 42.6, 'TILDA', 'Ooh, you look starving!'),
                (43.2, 45.4, 'TILDA', 'Here, take some fresh bread!'),
                (46.0, 47.4, None, '[You got: Bread]'),
                (48.6, 50.6, 'PIP', "Bet you can't catch Clucky!"),
                (75.6, 77.2, 'PIP', 'HAHAHA! Clucky wins!'),
                (77.4, 79.2, None, '[Clucky: 1  —  You: 0]'),
                (82.0, 85.0, None, '[nom nom nom]'),
                (91.4, 94.4, 'OSWIN', 'This is Bellwright. He protects our village.'),
                (95.0, 97.6, 'OSWIN', 'He only wakes up when the old bell rings.'),
                (98.2, 99.8, 'PIP', 'Ring it! Ring it!'),
                (110.6, 113.2, None, '[the ground starts shaking]'),
                (113.8, 115.2, 'YOU', "WAIT— IT'S ALIVE?!"),
                (120.2, 122.6, None, '[Bellwright waves at you]'),
                (125.2, 127.4, 'OSWIN', 'Whatever you do... stay away from the old crypt.'),
                (127.5, 128.9, 'PIP', 'Take my torch, just in case!'),
                (129.0, 130.2, None, '[You got: Torch]'),
                (130.4, 132.2, 'YOU', '...so, the crypt. Obviously.'),
                (142.6, 144.4, None, '[something crawls out of the water]'),
                (151.4, 152.8, 'YOU', 'Too many! RUN!'),
                (166.4, 167.8, 'YOU', 'Wolves?! Seriously?!'),
                (174.0, 175.6, 'YOU', 'Easy... want some bread?'),
                (184.6, 186.8, None, '[The alpha is now your friend!]'),
                (204.6, 206.0, 'YOU', 'Who... is that?'),
                (213.8, 216.4, None, '[the Lantern Man points at the cave]'),
                (228.4, 229.8, 'YOU', 'Okay. Torch out. Let’s go.'),
                (246.0, 248.0, None, '[something is breathing]'),
                (252.4, 254.2, 'YOU', "...that's not a statue."),
                (256.8, 258.2, None, '[ROAAAAR]'),
                (258.6, 259.8, 'YOU', 'RUN!!!'),
                (271.0, 273.0, 'YOU', "It can't get out... right?"),
                (279.0, 281.6, None, '[the pack howls]'),
                (286.4, 288.6, 'YOU', "Okay. I'm NOT going back in there."),
            ]),
    2: dict(name='ep2_wolfsong', part=2, next='PART 3',
            hook=(0.3, 3.4, 'They followed him into the forest of wolves...'),
            lines=[
                (6.1, 7.4, 'MARA', 'ROOK! SLOW DOWN!'),
                (15.4, 16.4, 'MARA', 'Are you crazy?!'),
                (16.4, 18.2, 'ROOK', 'He knows what is out there. I saw his eyes.'),
                (18.3, 19.9, 'MARA', "We don't even know where we are!"),
                (20.4, 21.8, 'ROOK', 'Then let’s find out.'),
                (30.0, 31.6, 'ROOK', 'Footprints... they’re still glowing.'),
                (55.2, 56.4, 'MARA', 'ROOK!'),
                (72.1, 73.4, 'MARA', 'Easy... we’re not your enemy.'),
                (77.8, 79.1, 'ROOK', 'Of course the wolf likes YOU.'),
                (92.4, 93.3, 'MARA', 'He wants us to follow him.'),
                (93.4, 94.8, 'ROOK', 'Then we follow.'),
                (103.2, 104.1, None, '[something breathes in the dark]'),
            ]),
}

def ts(t):
    h = int(t // 3600); m = int(t % 3600 // 60); s = t % 60
    return f'{h}:{m:02d}:{s:05.2f}'

def build(n):
    ep = EPISODES[n]
    sz = ep.get('size', '1080x1920'); src = f'output/vale/{ep["name"]}_{sz}.mp4'
    dur = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', src]))
    head = """[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 0
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Sub,Inter ExtraBold,60,&H00FFFFFF,&H00FFFFFF,&H00000000,&H96000000,0,0,0,0,100,100,0,0,1,6,2,2,110,150,500,1
Style: Fx,Inter SemiBold,52,&H00E8E0FF,&H00FFFFFF,&H00000000,&H96000000,0,1,0,0,100,100,0,0,1,5,2,2,110,150,500,1
Style: Hook,Inter ExtraBold,74,&H00FFFFFF,&H00FFFFFF,&H00000000,&H96000000,0,0,0,0,100,100,0,0,1,7,3,8,90,90,330,1
Style: Badge,Inter ExtraBold,50,&H0050C8FF,&H00FFFFFF,&H00000000,&H96000000,0,0,0,0,100,100,6,0,1,5,2,8,90,90,240,1
Style: Follow,Inter ExtraBold,58,&H00FFFFFF,&H00FFFFFF,&H00000000,&H96000000,0,0,0,0,100,100,2,0,1,6,2,2,90,90,560,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    ev = []
    h0, h1, htxt = ep['hook']
    badge = ep.get('badge') or f'THE VALE  •  PART {ep["part"]}'
    ev.append(f'Dialogue: 1,{ts(h0)},{ts(h1)},Badge,,0,0,0,,{{\\fad(200,250)}}{badge}')
    ev.append(f'Dialogue: 1,{ts(h0)},{ts(h1)},Hook,,0,0,0,,{{\\fad(250,300)}}{htxt}')
    for t0, t1, who, txt in ep['lines']:
        if who is None:
            ev.append(f'Dialogue: 0,{ts(t0)},{ts(t1 + 0.5)},Fx,,0,0,0,,{{\\fad(150,250)}}{txt}')
        else:
            ev.append(f'Dialogue: 0,{ts(t0)},{ts(t1 + 0.35)},Sub,,0,0,0,,{{\\fad(90,140)}}{{\\c{COL[who]}}}{who}{{\\c&HFFFFFF&}}\\N{txt}')
    ev.append(f'Dialogue: 1,{ts(dur - 1.75)},{ts(dur)},Follow,,0,0,0,,{{\\fad(200,0)}}FOLLOW FOR {{\\c&H50C8FF&}}{ep["next"]}')
    ass = f'build/vale/{ep["name"]}.ass'
    os.makedirs('build/vale', exist_ok=True)
    mv = ep.get('marginv'); head = head.replace(',500,1', f',{mv},1').replace(',560,1', f',{mv + 60},1') if mv else head
    if ep.get('game'):  # 16:9 gameplay frame in the middle: titles above it, dialogue below it
        import re
        def st(name, size, align, mv):
            global_head = None
            return lambda h: re.sub(rf'Style: {name},([^,]*),\d+,(.*),\d,(\d+),(\d+),\d+,1', lambda m: f'Style: {name},{m.group(1)},{size},{m.group(2)},{align},{m.group(3)},{m.group(4)},{mv},1', h)
        for f in (st('Sub', 62, 8, 1300), st('Fx', 54, 8, 1310), st('Hook', 78, 2, 1920 - 600), st('Badge', 52, 2, 1920 - 470), st('Follow', 60, 8, 1480)):
            head = f(head)
    if ep.get('land'):  # 1920x1080: titles at the top, dialogue just above the HUD
        import re
        head = head.replace('PlayResX: 1080', 'PlayResX: 1920').replace('PlayResY: 1920', 'PlayResY: 1080')
        def st(name, size, align, mv):
            return lambda h: re.sub(rf'Style: {name},([^,]*),\d+,(.*),\d,(\d+),(\d+),\d+,1', lambda m: f'Style: {name},{m.group(1)},{size},{m.group(2)},{align},{m.group(3)},{m.group(4)},{mv},1', h)
        for f in (st('Sub', 50, 2, 300), st('Fx', 44, 2, 300), st('Hook', 62, 8, 96), st('Badge', 40, 8, 44), st('Follow', 56, 5, 0)):
            head = f(head)
    open(ass, 'w').write(head + '\n'.join(ev) + '\n')
    out = f'output/vale/{ep["name"]}_subs_{sz}.mp4'
    subprocess.check_call(['ffmpeg', '-v', 'error', '-y', '-i', src, '-vf', f'ass={ass}', '-c:v', 'libx264', '-preset', 'slow', *(['-crf', '19', '-maxrate', '9M', '-bufsize', '18M'] if ep.get('land') else ['-crf', '16']),
                           '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-movflags', '+faststart', '-c:a', 'copy', out])
    print('wrote', out)

if __name__ == '__main__':
    for a in sys.argv[1:]: build(int(a) if a.isdigit() else a)
