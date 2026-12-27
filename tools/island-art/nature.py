"""Trees, bushes and small nature props, one picture per season."""
import math
import lib
from lib import Canvas, c, squash

LEAF = {
    'spring': ['lf0', 'lf1', 'lf3', 'lf4', 'lf5'],
    'summer': ['lf0', 'lf1', 'lf2', 'lf3', 'lf4'],
    'autumn': ['au0', 'au1', 'au2', 'au3', 'au4'],
}


def clump(cv, cx, cy, r, ramp, phase=0.0, lobes=9):
    """One rounded mass of leaves: scalloped edge, three clear values lit from
    the top left, a dark rim on the lower right that separates it from the
    clump behind, and a few hand-placed leaf marks on the lit side."""
    dk, sh, mid, hi, top = ramp
    for j in range(int(cy - r) - 2, int(cy + r) + 3):
        for i in range(int(cx - r) - 2, int(cx + r) + 3):
            dx, dy = i + 0.5 - cx, j + 0.5 - cy
            d = math.hypot(dx, dy)
            a = math.atan2(dy, dx)
            edge = r * (1 + 0.13 * math.cos(lobes * a + phase))
            if d > edge:
                continue
            lx, ly = dx + r * 0.35, dy + r * 0.4
            ld = math.hypot(lx, ly) / r
            rim = edge - d
            if rim < 1.6 and dx * 0.5 + dy > r * 0.15:
                col = dk
            elif ld > 1.0:
                col = sh
            elif ld < 0.48:
                col = hi
            else:
                col = mid
            cv.put(i, j, col)
    # Leaf marks: a light tip over a mid-tone stem, on the lit half.
    for k in range(6):
        a = phase * 1.7 + k * 1.05 - 3.0
        x = int(cx + math.cos(a) * r * 0.5 - r * 0.15)
        y = int(cy + math.sin(a) * r * 0.45 - r * 0.15)
        if cv.get(x, y)[3] and cv.get(x, y + 1)[3]:
            cv.put(x, y, top)
            cv.put(x - 1, y + 1, hi)
            cv.put(x + 1, y + 1, mid)


def twigs(cv, x, y, ang, length, depth, out):
    """A deterministic branching crown: each limb forks into two shorter ones."""
    x1 = x + math.cos(ang) * length
    y1 = y + math.sin(ang) * length
    out.append((round(x), round(y), round(x1), round(y1), 2 if depth >= 3 else 1))
    if depth == 0:
        return
    for k, da in enumerate((-0.48, 0.42)):
        twigs(cv, x1, y1, ang + da + (0.08 if depth % 2 else -0.06), length * (0.72 if k else 0.68), depth - 1, out)


# Oak: clumps back to front (cx, cy, r, phase).
OAK = [
    (24, 11, 10, 2.0), (14, 18, 10, 0.3), (34, 18, 10, 1.1), (9, 29, 9, 0.7),
    (39, 29, 9, 2.6), (24, 22, 12, 1.7), (16, 34, 10, 0.2), (32, 34, 10, 1.4), (24, 36, 9, 2.2),
]
# Bare branches for winter: (x0, y0, x1, y1, thick).
OAK_BRANCHES = [
    (24, 44, 24, 30, 3), (24, 34, 14, 24, 2), (24, 32, 34, 22, 2), (24, 30, 22, 14, 2),
    (14, 24, 9, 18, 1), (14, 24, 16, 15, 1), (34, 22, 39, 16, 1), (34, 22, 31, 13, 1),
    (22, 14, 19, 8, 1), (22, 16, 27, 9, 1), (19, 28, 11, 32, 1), (29, 28, 38, 31, 1),
    (9, 18, 6, 15, 1), (39, 16, 42, 13, 1),
]


def trunk(cv, x, top, bottom, w=6):
    for y in range(top, bottom + 1):
        cv.hline(x - w // 2, x + w // 2 - 1, y, 'wd1')
        cv.put(x - w // 2, y, 'wd2')
        cv.put(x - w // 2 + 1, y, 'wd3')
        if y % 4 == 1:
            cv.put(x, y, 'wd0')
        if y % 5 == 3:
            cv.put(x + 1, y, 'wd2')
    # Root flare.
    for i, (dx, dy) in enumerate(((-w // 2 - 1, 0), (-w // 2 - 2, 0), (w // 2, 0), (w // 2 + 1, 0),
                                   (-w // 2 - 1, -1), (w // 2, -1))):
        cv.put(x + dx, bottom + dy, 'wd1' if i % 2 else 'wd2')


def branch(cv, x0, y0, x1, y1, thick, col='wd1', hi='wd3'):
    steps = max(abs(x1 - x0), abs(y1 - y0), 1)
    for s in range(steps + 1):
        x = round(x0 + (x1 - x0) * s / steps)
        y = round(y0 + (y1 - y0) * s / steps)
        for t in range(thick):
            cv.put(x + t - thick // 2, y, col)
        cv.put(x - thick // 2, y, hi)


def oak(season):
    cv = Canvas(48, 64)
    trunk(cv, 24, 38, 61, 8)
    if season == 'winter':
        limbs = []
        for ang, ln in ((-1.57, 11), (-2.2, 10), (-0.95, 10), (-2.75, 8), (-0.4, 8)):
            twigs(cv, 24, 40, ang, ln, 3, limbs)
        global OAK_BRANCHES
        OAK_BRANCHES = limbs
        for b in OAK_BRANCHES:
            branch(cv, *b)
        # Snow lies on the upper side of the near-horizontal limbs.
        for x0, y0, x1, y1, t in OAK_BRANCHES:
            if abs(y1 - y0) < abs(x1 - x0) * 1.2:
                steps = max(abs(x1 - x0), 1)
                for s in range(1, steps):
                    x = round(x0 + (x1 - x0) * s / steps)
                    y = round(y0 + (y1 - y0) * s / steps)
                    cv.put(x, y - 1, 'sn3' if s % 3 else 'sn2')
    else:
        ramp = LEAF[season]
        # A few branches show through the gaps.
        branch(cv, 24, 40, 17, 33, 2)
        branch(cv, 24, 38, 31, 33, 2)
        for cx, cy, r, ph in OAK:
            clump(cv, cx, cy, r, ramp, ph)
        if season == 'spring':
            for x, y in ((14, 16), (30, 13), (22, 9), (36, 26), (10, 28), (26, 24), (19, 30), (33, 34)):
                cv.put(x, y, 'bl2')
                cv.put(x + 1, y, 'bl3')
                cv.put(x, y + 1, 'bl1')
    cv.outline()
    return cv


def pine(season):
    cv = Canvas(32, 56)
    trunk(cv, 16, 42, 53, 4)
    ramp = ['pn0', 'pn1', 'pn2', 'pn3', 'pn4']
    tiers = [(16, 2, 5, 8), (16, 9, 9, 11), (16, 18, 12, 12), (16, 28, 15, 14)]  # cx, top, half width, height
    for cx, ty, hw, h in tiers:
        for j in range(h):
            half = 1 + (hw - 1) * j / (h - 1)
            for i in range(-int(half), int(half) + 1):
                x, y = cx + i, ty + j
                # Drooping tips along the bottom edge.
                if j >= h - 2 and (i + 1) % 3 != 0 and j == h - 1:
                    continue
                side = i / max(half, 1)
                if side < -0.45:
                    col = ramp[3]
                elif side < 0.2:
                    col = ramp[2]
                else:
                    col = ramp[1]
                # Needle strokes run down and out from the trunk.
                if (j - abs(i)) % 3 == 0 and abs(i) > 1:
                    col = ramp[4] if side < -0.3 else (ramp[2] if side < 0.3 else ramp[0])
                if j >= h - 2:
                    col = ramp[1] if i < 0 else ramp[0]
                cv.put(x, y, col)
        if season == 'winter':
            # Snow sits on the upper face of each tier and hangs in lumps.
            for j in range(0, h - 3):
                half = 1 + (hw - 1) * j / (h - 1)
                if j % 4 in (0, 1):
                    for i in range(-int(half), int(half) + 1):
                        if j % 4 == 0 or abs(i) > half - 2:
                            cv.put(cx + i, ty + j, 'sn3' if i < half * 0.3 else 'sn2')
            for i in range(-hw + 1, hw, 3):
                cv.put(cx + i, ty + h - 3, 'sn2')
                cv.put(cx + i, ty + h - 2, 'sn1')
    cv.outline()
    return cv


BUSH = [(7, 9, 6, 0.4), (16, 8, 6, 1.6), (11, 11, 7, 2.5)]


def bush(season, berries=False):
    cv = Canvas(24, 18)
    if season == 'winter':
        for x0, y0, x1, y1 in ((12, 17, 6, 6), (12, 17, 17, 5), (12, 17, 11, 4), (9, 12, 4, 9), (15, 12, 20, 9)):
            branch(cv, x0, y0, x1, y1, 1, 'wd1', 'wd2')
        for x, y in ((6, 5), (17, 4), (11, 3), (4, 8), (20, 8)):
            cv.put(x, y, 'sn3')
    else:
        ramp = LEAF[season]
        for cx, cy, r, ph in BUSH:
            clump(cv, cx, cy, r, ramp, ph, 6)
        if berries and season in ('summer', 'autumn'):
            for x, y in ((6, 7), (14, 6), (17, 11), (9, 12), (12, 9)):
                cv.put(x, y, 'fr')
                cv.put(x, y - 1, 'cr3')
        if season == 'spring':
            for x, y in ((6, 6), (15, 5), (11, 10), (18, 10)):
                cv.put(x, y, 'fw')
    cv.outline()
    return cv


def stump(season):
    cv = Canvas(16, 12)
    cv.disc(8, 4, 6, 3, 'wd3')
    cv.disc(8, 4, 4, 2, 'wd4')
    cv.put(8, 4, 'wd2')
    cv.rect(2, 4, 12, 6, 'wd1')
    for x in (3, 6, 10, 12):
        cv.vline(x, 5, 9, 'wd0')
    cv.vline(2, 4, 9, 'wd2')
    cv.put(1, 9, 'wd1')
    cv.put(14, 9, 'wd1')
    if season == 'winter':
        cv.disc(8, 3.5, 6, 2.5, 'sn3')
    cv.outline()
    return cv


def rock(size, season):
    w, h = (16, 11) if size else (10, 7)
    cv = Canvas(w, h)
    if size:
        cv.poly([(2, 9), (1, 5), (4, 2), (9, 1), (13, 3), (15, 7), (13, 10), (4, 10)], 'st2')
        cv.poly([(3, 5), (5, 3), (9, 2), (11, 4), (8, 6), (4, 6)], 'st4')
        cv.poly([(9, 6), (12, 4), (14, 7), (12, 9), (9, 9)], 'st1')
        cv.put(6, 4, 'st5')
        cv.put(7, 3, 'st5')
    else:
        cv.poly([(1, 6), (0, 3), (3, 1), (7, 1), (9, 4), (8, 6)], 'st2')
        cv.poly([(1, 3), (3, 2), (6, 2), (5, 4), (2, 4)], 'st4')
        cv.put(3, 2, 'st5')
    if season == 'winter':
        for i in range(2, w - 3):
            cv.put(i, 2 if size else 1, 'sn3')
            if size and 3 < i < w - 5:
                cv.put(i, 1, 'sn2')
    cv.outline()
    return cv


def mushrooms():
    cv = Canvas(12, 9)
    for x, y, cap in ((3, 4, 'cr2'), (8, 5, 'cr2'), (6, 2, 'cr3')):
        cv.vline(x, y + 1, y + 3, 'wh1')
        cv.hline(x - 2, x + 2, y, cap)
        cv.hline(x - 1, x + 1, y - 1, cap)
        cv.put(x - 1, y - 1, 'wh2')
        cv.put(x + 1, y, 'wh2')
    cv.outline()
    return cv


def reeds(season):
    cv = Canvas(14, 18)
    stem = 'gr2' if season != 'autumn' else 'au2'
    if season == 'winter':
        stem = (150, 140, 110)
    for x, top, lean in ((3, 3, -1), (6, 0, 0), (9, 4, 1), (11, 7, 1), (5, 8, -1)):
        for y in range(top, 18):
            cv.put(x + (lean if y < top + 4 else 0), y, stem)
        if season in ('summer', 'autumn'):
            cv.vline(x + lean, top, top + 3, 'wd1')
            cv.vline(x + lean + 1, top + 1, top + 2, 'wd2')
    cv.outline()
    return cv


def lily(frame=0):
    cv = Canvas(12, 7)
    cv.disc(6, 3.5, 5.5, 3, 'lf3')
    cv.poly([(6, 3), (11, 2), (11, 4)], (0, 0, 0, 0))
    cv.put(4, 2, 'lf4')
    cv.put(5, 2, 'lf4')
    if frame:
        cv.put(3, 3, 'fp')
        cv.put(4, 3, 'fw')
    cv.outline()
    return cv


def tuft(season, kind):
    """Tall grass that hangs over path and water edges."""
    cv = Canvas(8, 6)
    hi, lo = {'spring': ('gr4', 'gr2'), 'summer': ('gr4', 'gr1'),
              'autumn': ((196, 182, 92), (112, 112, 50)), 'winter': ('sn3', 'sn1')}[season]
    pts = [(1, 2), (3, 0), (5, 1), (6, 3)] if kind else [(2, 1), (4, 0), (6, 2)]
    for x, y in pts:
        cv.vline(x, y, 5, lo)
        cv.put(x, y, hi)
    return cv


def leaves_pile():
    cv = Canvas(14, 6)
    for x, y, k in ((2, 3, 'au2'), (4, 2, 'au3'), (6, 3, 'au1'), (8, 2, 'au2'), (10, 3, 'au3'), (5, 4, 'au1'),
                    (9, 4, 'au2'), (3, 4, 'au3'), (11, 4, 'au1'), (7, 1, 'au4')):
        cv.put(x, y, k)
        cv.put(x + 1, y, k)
    return cv


def shadow(w, h, alpha=70):
    cv = Canvas(w, h)
    col = (24, 34, 20, alpha)
    cv.disc(w / 2, h / 2, w / 2, h / 2, col)
    return cv


def build(sheet):
    for s in ('spring', 'summer', 'autumn', 'winter'):
        # Trunks show less of their height as the camera rises.
        sheet.add(f'oak_{s}', squash(oak(s), 52, lib.V['trunk']), 24, 62)
        sheet.add(f'pine_{s}', squash(pine(s), 47, lib.V['trunk'] // 2), 16, 54)
        sheet.add(f'bush_{s}', bush(s), 12, 17)
        sheet.add(f'berrybush_{s}', bush(s, True), 12, 17)
        sheet.add(f'stump_{s}', stump(s), 8, 10)
        sheet.add(f'rock_{s}', rock(1, s), 8, 10)
        sheet.add(f'pebble_{s}', rock(0, s), 5, 6)
        sheet.add(f'reeds_{s}', reeds(s), 7, 17)
        sheet.add(f'tuft0_{s}', tuft(s, 0), 4, 6)
        sheet.add(f'tuft1_{s}', tuft(s, 1), 4, 6)
    sheet.add('mushrooms', mushrooms(), 6, 8)
    sheet.add('lily_0', lily(0), 6, 4)
    sheet.add('lily_1', lily(1), 6, 4)
    sheet.add('leaves', leaves_pile(), 7, 5)
    sheet.add('shadow_tree', shadow(30, 10), 15, 6)
    sheet.add('shadow_pine', shadow(22, 8), 11, 5)
    sheet.add('shadow_small', shadow(14, 5), 7, 3)
    sheet.add('shadow_actor', shadow(12, 4, 90), 6, 2)
