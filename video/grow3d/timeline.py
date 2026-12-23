# Builds timeline.json: VO sentences placed on the global timeline.
import json, os
D = os.path.dirname(os.path.abspath(__file__))
W = json.load(open(os.path.join(D, "../grow/assets/vo_words.json")))
SEGS = ["vo1", "vo2", "vo3", "vo4", "vo5", "vo6", "vo7"]
# segment start offsets & extra pauses before sentence (seg, i) -> seconds
SEG_GAP = {"vo1": 0.7, "vo2": 1.4, "vo3": 1.2, "vo4": 1.2, "vo5": 1.3, "vo6": 1.4, "vo7": 1.6}
PAUSE = {("vo1", 2): 4.6,  # title card
         ("vo1", 5): 0.8, ("vo2", 8): 0.6, ("vo2", 11): 0.5, ("vo2", 14): 0.4, ("vo2", 16): 0.4,
         ("vo3", 3): 0.5, ("vo3", 8): 0.6, ("vo3", 11): 0.8, ("vo3", 17): 0.6, ("vo3", 18): 1.2, ("vo3", 21): 0.8,
         ("vo4", 3): 0.4, ("vo4", 6): 1.0, ("vo4", 9): 0.5,
         ("vo5", 6): 0.8, ("vo5", 8): 0.6, ("vo5", 9): 1.0, ("vo5", 10): 0.6, ("vo5", 13): 0.8,
         ("vo6", 2): 0.8, ("vo6", 6): 0.8, ("vo6", 10): 0.8, ("vo6", 13): 0.8, ("vo6", 14): 0.7, ("vo6", 15): 0.6, ("vo6", 16): 0.9, ("vo6", 17): 1.0,
         ("vo7", 2): 0.7}
def split(ws):
    out, cur = [], []
    for k, (w, s, e) in enumerate(ws):
        if w.startswith("["): continue
        cur.append((w, s, e))
        nxt = next((x[0] for x in ws[k + 1:] if not x[0].startswith("[")), None)
        if w[-1] in ".?!" and not w.endswith("...") and (nxt is None or nxt[0].isupper() or nxt[0] == '"'):
            out.append(cur); cur = []
        elif nxt is None: out.append(cur); cur = []
    if cur: out.append(cur)
    return out
LINES = []; SEG = {}
t = 0.0
for sg in SEGS:
    t += SEG_GAP[sg]
    sents = split(W[sg]); base = t; shift = 0.0
    SEG[sg] = {"start": base}
    for i, s in enumerate(sents):
        shift += PAUSE.get((sg, i), 0)
        st = base + shift
        LINES.append({"seg": sg, "i": i, "start": round(st + s[0][1], 3), "end": round(st + s[-1][2], 3), "off": round(st, 3),
                      "src0": s[0][1], "src1": s[-1][2], "text": " ".join(w for w, _, _ in s),
                      "words": [[w, round(st + a, 3)] for w, a, _ in s]})
    t = LINES[-1]["end"]
    SEG[sg]["end"] = t
TOTAL = t + 7.0
json.dump({"LINES": LINES, "SEG": SEG, "TOTAL": TOTAL}, open(os.path.join(D, "timeline.json"), "w"))
for L in LINES: print(f'{L["seg"]}:{L["i"]:2d} {L["start"]:7.2f}-{L["end"]:7.2f} {L["text"]}')
print("TOTAL", TOTAL)
