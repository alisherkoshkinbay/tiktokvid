"""Scene list, narration text and word timings for
'What If You Kept Walking in One Direction Forever?'.

Scenes with a voiceover file use the word timings ElevenLabs returned.
Scenes without one get estimated timings (captions only)."""
import os, re

HERE = os.path.dirname(os.path.abspath(__file__))
VO_DIR = os.path.join(HERE, "vo")

LEAD = 0.35   # silence before narration in a scene
TAIL = 0.65   # silence after narration

# word@start (seconds) for scenes that have real voiceover
REAL = {
 "s01": (9.64, "You@0 step@.28 out@.48 of@.6 your@.72 front@.88 door.@1.2 You@2.0 pick@2.16 a@2.32 "
         "direction.@2.4 And@3.28 you@3.52 never,@3.76 ever@4.56 turn.@5.12 Here's@6.0 the@6.28 "
         "twist:@6.4 you@7.28 probably@7.68 can't@8.0 even@8.24 do@8.48 the@8.6 first@8.8 part.@9.12"),
 "s02": (18.83, "In@0 2009,@.24 scientists@1.6 put@2.08 people@2.24 in@2.64 a@2.72 forest@2.88 and@3.44 "
         "a@3.6 desert,@3.76 and@4.4 told@4.52 them@4.8 to@5.04 walk@5.2 straight.@5.44 Without@6.4 "
         "the@6.68 sun@6.88 to@7.12 guide@7.28 them,@7.64 they@8.08 walked@8.28 in@8.56 circles.@8.8 "
         "Some@9.76 as@10.08 small@10.4 as@10.64 twenty@10.8 meters@11.2 across.@11.6 Your@12.72 "
         "body@12.96 cannot@13.36 walk@13.84 straight@14.16 on@14.56 its@14.72 own.@14.88 So@15.64 "
         "let's@16.0 give@16.24 you@16.36 a@16.44 compass.@16.56 And@17.36 let's@17.6 start@17.84 walking.@18.16"),
 "s04": (16.27, "That@0 trip@.24 is@.56 about@.72 fifty-three@1.04 million@2.0 steps.@2.48 A@3.44 pair@3.52 "
         "of@3.72 shoes@3.92 lasts@4.32 around@4.64 six@5.12 hundred@5.36 kilometers,@5.68 so@6.64 "
         "you'd@7.04 wear@7.32 out@7.52 about@7.76 sixty-five@8.08 pairs.@8.72 You'd@9.52 burn@9.8 "
         "roughly@10.0 two@10.56 million@10.96 extra@11.44 calories.@11.76 That's@12.64 about@12.8 "
         "a@13.08 thousand@13.28 days@13.76 of@14.0 food,@14.16 just@14.8 to@15.0 fuel@15.2 your@15.44 legs.@15.6"),
 "s05": (16.77, "Then@0 you@.24 hit@.4 your@.56 first@.8 real@1.2 problem.@1.6 Water.@2.72 Seventy-one@3.76 "
         "percent@4.4 of@4.72 Earth@4.88 is@5.28 ocean.@5.52 If@6.32 you@6.56 walked@6.72 along@7.0 "
         "the@7.2 equator,@7.28 almost@8.08 eighty@8.56 percent@8.88 of@9.24 your@9.36 path@9.52 "
         "would@9.92 be@10.12 water.@10.32 So@11.12 in@11.44 our@11.6 scenario,@11.76 every@12.68 "
         "time@12.88 the@13.12 land@13.28 ends,@13.6 you@14.36 get@14.48 a@14.6 boat.@14.72 And@15.44 "
         "you@15.6 keep@15.84 going.@16.28"),
}

# narration for scenes without voiceover (captions + estimated timing)
TEXT = {
 "s03": "An average person walks about five kilometers per hour. After eight hours, you've done "
        "forty kilometers. Your feet hurt. Your shoes are fine. But Earth's circumference is forty "
        "thousand kilometers. At this pace, walking nonstop, day and night, you'd need three hundred "
        "thirty-four days. Walking eight hours a day? Nearly three years.",
 "s06": "Now here's something strange. Walk west long enough, and when you finally get home, your "
        "diary will be one day behind everyone else's. This really happened. In 1522, the last "
        "survivors of Magellan's voyage sailed home after going all the way around the world. They "
        "had kept a careful log. And they were still a full day off.",
 "s07": "Could a human really do it? In the 1970s, a man named Dave Kunst became the first person "
        "verified to walk around the world. It took him four years, and about twenty million steps. "
        "And then, one day, you see your own front door. Again. You walked in a straight line, and "
        "ended up exactly where you started.",
 "s08": "But wait. Was that actually straight? You followed the curve of the Earth. What if you "
        "walked truly straight, like a laser beam, and never bent with the planet?",
 "s09": "After one kilometer, the ground is only eight centimeters below your feet. After ten "
        "kilometers, about eight meters. After a hundred kilometers, you're nearly eight hundred "
        "meters in the air, almost as high as the tallest skyscraper on Earth. After a thousand "
        "kilometers, you're seventy-eight kilometers up. The sky around you is black. You've walked "
        "into space.",
 "s10": "So walking forever in one direction gives you two endings. Follow the planet, and it always "
        "brings you home. Walk truly straight, and you never come back. Which way would you walk? "
        "Tell me in the comments. And subscribe, because next time, we stop sleeping. Forever.",
}

ORDER = ["s01", "s02", "s03", "s04", "s05", "s06", "s07", "s08", "s09", "s10"]


def estimate(text):
    """Rough narration timing (about 2.6 words per second)."""
    words, t = [], 0.0
    for w in text.split():
        words.append((w, t))
        letters = len(re.sub(r"[^A-Za-z0-9]", "", w))
        t += 0.12 + 0.042 * letters
        if w[-1] in ",;:":
            t += 0.15
        elif w[-1] in ".?!":
            t += 0.35
    return t, words


def build():
    scenes, t0 = [], 0.0
    for sid in ORDER:
        vo = os.path.join(VO_DIR, sid + ".mp3")
        if sid in REAL and os.path.exists(vo):
            dur, raw = REAL[sid]
            words = [(p.rsplit("@", 1)[0], float(p.rsplit("@", 1)[1])) for p in raw.split()]
            has_vo = True
        else:
            dur, words = estimate(TEXT[sid])
            vo, has_vo = None, False
        total = LEAD + dur + TAIL
        scenes.append(dict(id=sid, start=t0, dur=total, speech=dur, vo=vo if has_vo else None,
                           words=[(w, LEAD + s) for w, s in words]))
        t0 += total
    return scenes, t0


if __name__ == "__main__":
    sc, total = build()
    for s in sc:
        print(f"{s['id']}  start {s['start']:6.2f}  dur {s['dur']:5.2f}  vo={'yes' if s['vo'] else 'no'}")
    print("total", round(total, 2))
