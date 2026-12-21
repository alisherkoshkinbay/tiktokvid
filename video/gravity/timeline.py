"""Voiceover sentences -> absolute timeline, story clock (tau) and physics."""
import json, os

HERE = os.path.dirname(os.path.abspath(__file__))
A = os.path.join(HERE, "assets")
WORDS = json.load(open(os.path.join(A, "vo_words.json")))
SEGS = ["vo1", "vo2", "vo3", "vo4", "vo5", "vo6", "vo7"]

PRE = {"vo1": 8.0, "vo2": 8.5, "vo3": 0.8, "vo4": 0.8, "vo5": 0.8, "vo6": 1.0, "vo7": 0.8}
EXTRA = {("vo1", 4): 0.6, ("vo1", 5): 1.2, ("vo1", 6): 1.2, ("vo1", 12): 0.0,
         ("vo2", 1): 1.6, ("vo2", 3): 0.8, ("vo2", 9): 1.0, ("vo2", 10): 1.5, ("vo2", 13): 2.0,
         ("vo3", 2): 2.2, ("vo3", 4): 1.6, ("vo3", 8): 1.2, ("vo3", 10): 2.0, ("vo3", 12): 1.8,
         ("vo4", 3): 2.0, ("vo4", 8): 1.0, ("vo4", 9): 0.6, ("vo4", 12): 1.0, ("vo4", 13): 0.8, ("vo4", 14): 2.2,
         ("vo5", 1): 1.2, ("vo5", 5): 1.0, ("vo5", 7): 1.5, ("vo5", 9): 1.0, ("vo5", 15): 0.8, ("vo5", 18): 7.0,
         ("vo6", 1): 0.8, ("vo6", 3): 1.2, ("vo6", 5): 1.4, ("vo6", 10): 1.5, ("vo6", 13): 1.5, ("vo6", 15): 1.8,
         ("vo6", 17): 1.8, ("vo6", 18): 2.0,
         ("vo7", 3): 1.2}
END = 6.5


def sentences(seg):
    out, cur = [], []
    for w in WORDS[seg]:
        cur.append(w)
        if w[0].endswith((".", "?", "!", "...")):
            out.append(cur); cur = []
    if cur: out.append(cur)
    return out


LINES = {}      # (seg, i) -> dict(start, end, src0, src1, text, words[(w, t_abs)])
ORDER = []
t = 0.0
for seg in SEGS:
    t += PRE[seg]
    sl = sentences(seg)
    for i, ws in enumerate(sl):
        src0, src1 = ws[0][1], ws[-1][2]
        st = t
        LINES[(seg, i)] = dict(start=st, end=st + (src1 - src0), src0=src0, src1=src1,
                               text=" ".join(w[0] for w in ws), words=[(w[0], st + w[1] - src0) for w in ws])
        ORDER.append((seg, i))
        t = st + (src1 - src0)
        if i + 1 < len(sl):
            gap = max(0.18, sl[i + 1][0][1] - src1)
            t += gap
        t += EXTRA.get((seg, i), 0.0)
TOTAL = t + END


def S(seg, i): return LINES[(seg, i)]["start"]
def E(seg, i): return LINES[(seg, i)]["end"]


def Wd(seg, i, word, n=1):
    k = word.lower().strip(".,?!:;\"'"); c = 0
    for w, tt in LINES[(seg, i)]["words"]:
        if w.lower().strip(".,?!:;\"'").startswith(k):
            c += 1
            if c == n: return tt
    raise KeyError((seg, i, word))


# ------------------------------------------------------------------ story clock
T0 = S("vo1", 6)          # gravity switches off
TAU_KEYS = [(T0, 0.0), (S("vo2", 0), 1.0), (S("vo3", 0), 10.0), (S("vo4", 0), 30.0), (S("vo4", 10), 45.0),
            (S("vo5", 0), 50.0), (S("vo5", 10), 57.0), (S("vo5", 11), 58.0), (S("vo5", 12), 59.0), (S("vo5", 13), 60.0)]
T60 = S("vo5", 13)
T_FALL = S("vo5", 15) + 0.6     # things start to visibly fall
CRASH = E("vo5", 18) + 1.2      # impact moment in the montage


def tau(t):
    if t < T0: return -1.0
    for (t0, v0), (t1, v1) in zip(TAU_KEYS, TAU_KEYS[1:]):
        if t <= t1:
            return v0 + (v1 - v0) * (t - t0) / (t1 - t0)
    return 60.0 + (t - T60)


A_C = 0.01696  # 0.5 * omega^2 * R at the equator (m/s^2 * 0.5)


def rise(tu):
    """height gained relative to the ground while gravity is off (equator)"""
    if tu <= 0: return 0.0
    tu = min(tu, 60.0)
    return A_C * tu * tu


def rise_v(tu):
    return 2 * A_C * min(max(tu, 0), 60.0)


def fall_y(y60, v60, dt, ground):
    """after gravity returns. dt seconds of fall (story seconds)."""
    y = y60 + v60 * dt - 4.905 * dt * dt
    return max(y, ground)


if __name__ == "__main__":
    for key in ORDER:
        L = LINES[key]
        print(f"{L['start']:7.2f} {L['end']:7.2f} tau={tau(L['start']):5.1f} {key} {L['text'][:60]}")
    print("TOTAL", round(TOTAL, 1), "T0", round(T0, 2), "T60", round(T60, 2))
