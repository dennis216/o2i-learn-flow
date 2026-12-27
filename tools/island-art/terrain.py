"""Ground textures: 16x16 tiles that repeat without seams. The game lays them
on a tile map and draws the edges between materials (see sampleGround.ts)."""
from lib import Canvas

# Small hand-drawn marks. Each is a list of (dx, dy, colour key) where the
# keys are resolved per season by the ramp passed in.
BLADE = [(0, 0, 'hi'), (0, 1, 'lo'), (2, 0, 'hi'), (2, 1, 'lo'), (1, 2, 'lo')]
TICK = [(0, 0, 'lo'), (0, 1, 'dk')]
TALL = [(1, 0, 'hi'), (0, 1, 'lo'), (1, 1, 'lo'), (2, 1, 'hi'), (1, 2, 'dk')]
FLECK = [(0, 0, 'hi')]

# Where the marks sit in each grass tile (x, y, mark). Placed by hand so the
# tile reads as dense, even grass with no visible grid.
GRASS = [
    [(1, 1, BLADE), (9, 2, TICK), (12, 6, BLADE), (5, 7, TALL), (2, 12, TICK), (8, 11, BLADE),
     (13, 13, FLECK), (6, 3, FLECK), (14, 1, TICK)],
    [(3, 0, TICK), (10, 3, BLADE), (1, 6, BLADE), (7, 9, TICK), (12, 10, TALL), (4, 13, BLADE),
     (14, 7, FLECK), (8, 5, FLECK)],
    [(6, 1, BLADE), (13, 4, TICK), (2, 4, TICK), (9, 8, BLADE), (3, 10, TALL), (11, 13, TICK),
     (15, 10, FLECK), (6, 14, FLECK)],
    [(2, 2, TALL), (11, 1, BLADE), (6, 6, TICK), (13, 8, BLADE), (1, 11, BLADE), (8, 13, TICK),
     (5, 10, FLECK), (14, 14, FLECK)],
]

SEASON_GRASS = {
    'spring': {'base': 'gr3', 'hi': 'gr5', 'lo': 'gr2', 'dk': 'gr1'},
    'summer': {'base': 'gr3', 'hi': 'gr4', 'lo': 'gr1', 'dk': 'gr0'},
    'autumn': {'base': (150, 150, 64), 'hi': (196, 182, 92), 'lo': (112, 112, 50), 'dk': (82, 82, 40)},
    'winter': {'base': 'sn2', 'hi': 'sn3', 'lo': 'sn1', 'dk': 'sn0'},
}
SEASON_DARK = {
    'spring': {'base': 'gr2', 'hi': 'gr3', 'lo': 'gr1', 'dk': 'gr0'},
    'summer': {'base': 'gr2', 'hi': 'gr3', 'lo': 'gr0', 'dk': 'gr0'},
    'autumn': {'base': (118, 118, 52), 'hi': (156, 150, 70), 'lo': (88, 88, 42), 'dk': (66, 64, 34)},
    'winter': {'base': 'sn1', 'hi': 'sn2', 'lo': 'sn0', 'dk': (120, 136, 170)},
}


def marks(cv, table, ramp, ox=0, oy=0):
    for x, y, mark in table:
        for dx, dy, k in mark:
            cv.put((ox + x + dx) % 16, (oy + y + dy) % 16, ramp[k])


def grass(season, variant, dark=False):
    ramp = (SEASON_DARK if dark else SEASON_GRASS)[season]
    cv = Canvas(16, 16)
    cv.rect(0, 0, 16, 16, ramp['base'])
    marks(cv, GRASS[variant], ramp)
    if season == 'autumn' and variant in (1, 3):
        # A few fallen leaves on the lawn.
        for x, y, k in ((5, 4, 'au3'), (6, 4, 'au2'), (11, 12, 'au2'), (12, 12, 'au1')):
            cv.put(x, y, k)
    return cv


def flowers(season, variant):
    """Grass with a small cluster of wild flowers."""
    cv = grass(season, variant)
    if season == 'winter':
        return cv
    sets = {
        'spring': [('fw', 'fy'), ('fp', 'fy'), ('fb', 'fw')],
        'summer': [('fy', 'cr2'), ('fr', 'fy'), ('fw', 'fy')],
        'autumn': [('au3', 'au1'), ('fy', 'au1'), ('fw', 'fy')],
    }[season]
    spots = [(3, 4), (9, 3), (6, 9), (12, 10), (4, 13)]
    for i, (x, y) in enumerate(spots[: 3 + variant % 2]):
        petal, eye = sets[i % len(sets)]
        for dx, dy in ((0, -1), (-1, 0), (1, 0), (0, 1)):
            cv.put(x + dx, y + dy, petal)
        cv.put(x, y, eye)
        cv.put(x, y + 2, 'gr1' if season != 'autumn' else (88, 88, 42))
    return cv


PEBBLES = [
    [(3, 3), (10, 6), (6, 12), (13, 13)],
    [(1, 8), (8, 2), (12, 10), (5, 14)],
]


def dirt(variant, wet=False):
    base, hi, lo, dk = ('dt1', 'dt2', 'dt0', 'wd0') if wet else ('dt2', 'dt3', 'dt1', 'dt0')
    cv = Canvas(16, 16)
    cv.rect(0, 0, 16, 16, base)
    # Soft lighter dust in streaks along the walking direction.
    for x, y, w in ((2, 1, 4), (9, 9, 5), (4, 6, 3), (11, 3, 3)):
        cv.hline(x, x + w - 1, y, hi)
    for x, y in PEBBLES[variant]:
        cv.put(x, y, 'dt4' if not wet else 'dt2')
        cv.put(x + 1, y, hi)
        cv.put(x, y + 1, lo)
        cv.put(x + 1, y + 1, dk)
    # Fine cracks.
    cv.put(7 + variant, 8, lo)
    cv.put(8 + variant, 9, lo)
    return cv


# Cobbles for the planned town road: two rows of rounded stones per tile,
# the second row offset by half a stone (running bond).
COBBLE_TONE = [['st3', 'st4', 'st3'], ['st4', 'st3', 'st3'], ['st3', 'st3', 'st4']]


def cobble(variant, wet=False):
    cv = Canvas(16, 16)
    mortar = 'st1' if not wet else 'st0'
    cv.rect(0, 0, 16, 16, mortar)
    tones = COBBLE_TONE[variant % 3]
    rows = [(0, 0), (8, 4)]  # (y, x offset)
    for r, (y, off) in enumerate(rows):
        for k in range(3):
            x = off + k * 8 - 8
            body = tones[(k + r) % 3]
            if wet:
                body = {'st3': 'st2', 'st4': 'st3'}[body]
            for j in range(7):
                for i in range(7):
                    # Rounded corners.
                    if (i in (0, 6)) and (j in (0, 6)):
                        continue
                    cv.put((x + i) % 16, y + j, body)
            # Light from the top left, shadow bottom right.
            for i in range(1, 6):
                cv.put((x + i) % 16, y, 'st5' if not wet else 'st4')
                cv.put((x + i) % 16, y + 6, 'st2' if not wet else 'st1')
            for j in range(1, 6):
                cv.put((x) % 16, y + j, 'st5' if not wet else 'st4')
                cv.put((x + 6) % 16, y + j, 'st2' if not wet else 'st1')
            if wet:
                cv.put((x + 2) % 16, y + 2, 'wa4')
    return cv


SHIMMER = [
    [(2, 3, 4), (10, 7, 3), (5, 12, 3), (13, 13, 2)],
    [(4, 3, 3), (9, 8, 4), (2, 11, 2), (12, 12, 3)],
    [(3, 4, 2), (11, 6, 3), (6, 11, 4), (14, 14, 2)],
]


def water(frame, season):
    cv = Canvas(16, 16)
    base, line, hi = ('wa2', 'wa3', 'wa4') if season != 'winter' else ('wa3', 'wa4', 'wa5')
    cv.rect(0, 0, 16, 16, base)
    for x, y, w in SHIMMER[frame]:
        cv.hline(x, x + w - 1, y, line)
        cv.put(x + w // 2, y, hi)
    return cv


def build(sheet):
    for s in ('spring', 'summer', 'autumn', 'winter'):
        for v in range(4):
            sheet.add(f'grass_{s}_{v}', grass(s, v), 0, 0)
            sheet.add(f'dgrass_{s}_{v}', grass(s, v, True), 0, 0)
        for v in range(2):
            sheet.add(f'flowers_{s}_{v}', flowers(s, v), 0, 0)
        for f in range(3):
            sheet.add(f'water_{s}_{f}', water(f, s), 0, 0)
    for v in range(2):
        sheet.add(f'dirt_{v}', dirt(v), 0, 0)
        sheet.add(f'dirtwet_{v}', dirt(v, True), 0, 0)
    for v in range(3):
        sheet.add(f'cobble_{v}', cobble(v), 0, 0)
        sheet.add(f'cobblewet_{v}', cobble(v, True), 0, 0)
