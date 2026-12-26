"""Farmhouse interior: floor, walls and furniture, all at the 24-px character scale.

Interior walls are drawn as a front-facing strip 40 px tall (a bit taller than
a person) seen from the same 3/4 angle as outdoors; the floor is seen from
above.
"""
from lib import Canvas


def floor(variant):
    """16x16 plank floor tile: boards run left-right, ends staggered."""
    cv = Canvas(16, 16)
    ends = [(5, 12), (11, 2), (3, 9), (14, 7)][variant % 4]
    for b in range(4):
        y = b * 4
        cv.rect(0, y, 16, 4, 'wd3')
        cv.hline(0, 15, y, 'wd4')
        cv.hline(0, 15, y + 3, 'wd1')
        e = ends[b % 2] if b < 2 else ends[(b + 1) % 2]
        cv.vline(e, y, y + 3, 'wd1')
        cv.put(e + 1, y + 1, 'wd4')
        cv.put((e + 6) % 16, y + 2, 'wd2')  # grain
        cv.put((e + 9) % 16, y + 1, 'wd2')
    return cv


def wall(variant, kind='paper'):
    """16x40 wall strip: wallpaper above, a wainscot and skirting below."""
    cv = Canvas(16, 40)
    if kind == 'paper':
        cv.rect(0, 0, 16, 26, (214, 196, 150))
        for y in range(2, 26, 6):
            for x in range(2 + (y // 6 % 2) * 4, 16, 8):
                cv.put(x, y, (190, 160, 110))
                cv.put(x, y + 1, (168, 132, 96))
        cv.hline(0, 15, 0, (232, 218, 176))
    else:  # log wall for level 1
        for b in range(0, 26, 5):
            cv.rect(0, b, 16, 5, 'wd2')
            cv.hline(0, 15, b, 'wd3')
            cv.hline(0, 15, b + 4, 'wd0')
            cv.put((variant * 5 + b) % 16, b + 2, 'wd1')
    cv.rect(0, 26, 16, 11, 'wd2')
    cv.hline(0, 15, 26, 'wd4')
    cv.hline(0, 15, 27, 'wd1')
    for x in range(0, 16, 4):
        cv.vline(x, 28, 36, 'wd1')
        cv.vline(x + 1, 28, 36, 'wd3')
    cv.rect(0, 37, 16, 3, 'wd0')
    cv.hline(0, 15, 37, 'wd1')
    return cv


def window_in(night=False):
    cv = Canvas(20, 20)
    cv.rect(0, 0, 20, 18, 'wd1')
    cv.rect(2, 2, 16, 14, 'lt0' if night else 'gl1')
    cv.rect(2, 2, 16, 3, 'lt1' if night else 'gl2')
    cv.vline(9, 2, 15, 'wd3')
    cv.hline(2, 17, 8, 'wd3')
    cv.rect(0, 16, 20, 4, 'wd3')
    cv.hline(0, 19, 16, 'wd4')
    # Curtains.
    for x in (0, 16):
        cv.rect(x, 0, 4, 15, 'cr2')
        cv.vline(x + 1, 0, 14, 'cr3')
    cv.outline()
    return cv


def bed(level):
    cv = Canvas(22, 34)
    cv.rect(0, 0, 22, 8, 'wd2')  # headboard
    cv.hline(0, 21, 0, 'wd4')
    cv.vline(0, 0, 33, 'wd3')
    cv.vline(21, 0, 33, 'wd1')
    cv.rect(1, 8, 20, 24, 'wh1')
    cv.rect(3, 9, 16, 6, 'wh2')  # pillow
    cv.hline(3, 18, 14, 'wh0')
    quilt = 'cb1' if level == 1 else 'cr2'
    cv.rect(1, 16, 20, 16, quilt)
    for y in range(18, 32, 4):
        for x in range(2 + (y // 4 % 2) * 2, 20, 4):
            cv.put(x, y, 'cb2' if level == 1 else 'cr3')
    cv.hline(1, 20, 16, 'wh2')
    cv.rect(0, 32, 22, 2, 'wd1')
    cv.outline()
    return cv


def table():
    cv = Canvas(28, 20)
    cv.rect(0, 0, 28, 12, 'wd3')
    for y in (3, 6, 9):
        cv.hline(1, 26, y, 'wd2')
    cv.hline(0, 27, 0, 'wd5')
    cv.rect(0, 12, 28, 3, 'wd1')
    for x in (1, 24):
        cv.rect(x, 15, 3, 5, 'wd1')
        cv.vline(x, 15, 19, 'wd2')
    # A plate and a cup.
    cv.disc(9, 5, 3, 2, 'wh2')
    cv.put(9, 5, 'wh1')
    cv.rect(18, 3, 3, 3, 'cb2')
    cv.outline()
    return cv


def chair(face):
    cv = Canvas(10, 18)
    if face == 'up':  # seen from behind: the back covers the seat
        cv.rect(1, 0, 8, 11, 'wd2')
        cv.hline(1, 8, 0, 'wd4')
        cv.vline(1, 0, 10, 'wd3')
        cv.rect(1, 11, 8, 2, 'wd1')
    else:
        cv.rect(1, 0, 8, 3, 'wd2')
        cv.hline(1, 8, 0, 'wd4')
        cv.vline(1, 3, 8, 'wd1')
        cv.vline(8, 3, 8, 'wd1')
        cv.rect(1, 8, 8, 4, 'wd3')
        cv.hline(1, 8, 8, 'wd4')
    for x in (1, 7):
        cv.rect(x, 12, 2, 6, 'wd1')
    cv.outline()
    return cv


def chest():
    cv = Canvas(18, 14)
    cv.rect(0, 2, 18, 12, 'wd2')
    cv.rect(0, 0, 18, 5, 'wd3')
    cv.hline(1, 16, 0, 'wd4')
    cv.hline(0, 17, 5, 'wd0')
    for x in (2, 15):
        cv.vline(x, 0, 13, 'st2')
    cv.rect(7, 4, 4, 4, 'cy2')
    cv.put(8, 6, 'ink')
    cv.outline()
    return cv


def fireplace(lit):
    cv = Canvas(30, 42)
    cv.rect(2, 0, 26, 42, 'st2')
    for y in range(1, 42, 4):
        off = (y // 4 % 2) * 4
        for x in range(2 + off, 28, 8):
            cv.vline(x, y, y + 2, 'st0')
        cv.hline(2, 27, y + 3, 'st1')
    cv.vline(2, 0, 41, 'st4')
    cv.rect(0, 18, 30, 3, 'wd2')  # mantel
    cv.hline(0, 29, 18, 'wd4')
    cv.rect(7, 26, 16, 16, 'ink')
    cv.rect(8, 27, 14, 15, (40, 26, 22))
    cv.hline(6, 23, 25, 'st4')
    if lit:
        for x, h, k in ((10, 8, 'cr2'), (13, 11, 'lt1'), (16, 9, 'cr3'), (19, 7, 'lt1')):
            cv.vline(x, 41 - h, 39, k)
            cv.vline(x + 1, 41 - h + 2, 39, 'lt2')
    cv.rect(9, 39, 12, 2, 'wd1')
    # Mantel things: a clock and a jar.
    cv.rect(6, 13, 5, 5, 'wd1')
    cv.put(8, 15, 'wh2')
    cv.rect(21, 14, 3, 4, 'gl1')
    cv.outline()
    return cv


def rug(level):
    w, h = (32, 20) if level == 1 else (44, 26)
    cv = Canvas(w, h)
    cv.rect(0, 0, w, h, 'cr1')
    cv.rect(2, 2, w - 4, h - 4, 'cr2')
    cv.rect(5, 5, w - 10, h - 10, 'cy1')
    cv.rect(7, 7, w - 14, h - 14, 'cr2')
    for x in range(0, w, 2):
        cv.put(x, 0, 'cy2')
        cv.put(x, h - 1, 'cy2')
    return cv


def bookshelf():
    cv = Canvas(24, 38)
    cv.rect(0, 0, 24, 38, 'wd1')
    cv.rect(2, 2, 20, 34, 'wd0')
    cols = ['cr2', 'cb2', 'cg2', 'cy2', 'cp1', 'wh1', 'cr1', 'cb1']
    for s, y in enumerate((3, 12, 21, 30)):
        x = 2
        k = s * 3
        while x < 21:
            w = 2 + (k % 2)
            h = 7 - (k % 3)
            cv.rect(x, y + 7 - h, w, h, cols[k % len(cols)])
            cv.put(x, y + 7 - h, 'wh2')
            x += w + (1 if k % 4 == 0 else 0)
            k += 1
        cv.rect(1, y + 7, 22, 2, 'wd3')
        cv.hline(1, 22, y + 7, 'wd4')
    cv.hline(0, 23, 0, 'wd3')
    cv.outline()
    return cv


def study_desk():
    """The study table where the player does math tasks."""
    cv = Canvas(30, 26)
    cv.rect(0, 8, 30, 10, 'wd3')
    cv.hline(0, 29, 8, 'wd5')
    cv.rect(0, 18, 30, 3, 'wd1')
    for x in (1, 26):
        cv.rect(x, 21, 3, 5, 'wd1')
    cv.rect(18, 18, 9, 7, 'wd2')  # drawer block
    cv.hline(20, 24, 21, 'wd4')
    # Open book, an abacus-like counter and a candle.
    cv.rect(4, 9, 12, 6, 'wh2')
    cv.vline(10, 9, 14, 'wh0')
    for y in (10, 12):
        cv.hline(5, 8, y, 'ink2')
        cv.hline(12, 14, y, 'ink2')
    cv.rect(20, 4, 2, 6, 'wh2')
    cv.put(20, 3, 'lt2')
    cv.put(21, 2, 'lt1')
    cv.outline()
    return cv


def kitchen():
    cv = Canvas(44, 34)
    cv.rect(0, 10, 44, 24, 'wd2')
    cv.rect(0, 8, 44, 4, 'st3')
    cv.hline(0, 43, 8, 'st5')
    for x in (0, 15, 30):
        cv.rect(x + 2, 14, 11, 16, 'wd3')
        cv.rect(x + 9, 20, 2, 3, 'cy2')
    # Stove on the right.
    cv.rect(30, 0, 14, 12, 'st0')
    cv.disc(34, 9, 2.5, 1.5, 'st2')
    cv.disc(40, 9, 2.5, 1.5, 'st2')
    cv.rect(31, 14, 12, 10, 'st1')
    cv.rect(33, 16, 8, 6, 'ink')
    # A pot and a cutting board.
    cv.rect(4, 4, 8, 5, 'st1')
    cv.hline(4, 11, 4, 'st4')
    cv.rect(16, 6, 10, 3, 'wd4')
    cv.outline()
    return cv


def plant():
    cv = Canvas(12, 18)
    cv.rect(3, 12, 6, 6, 'cr1')
    cv.hline(2, 9, 12, 'cr2')
    for x, y, h in ((5, 2, 10), (3, 5, 7), (8, 4, 8), (6, 0, 12)):
        cv.vline(x, y, y + h, 'lf2')
        cv.put(x, y, 'lf4')
        cv.put(x - 1, y + 2, 'lf3')
        cv.put(x + 1, y + 3, 'lf3')
    cv.outline()
    return cv


def painting():
    cv = Canvas(18, 14)
    cv.rect(0, 0, 18, 14, 'cy1')
    cv.rect(2, 2, 14, 10, 'gl1')
    cv.rect(2, 8, 14, 4, 'lf2')
    cv.poly([(4, 8), (8, 4), (12, 8)], 'st3')  # the stone circle hill
    cv.put(8, 3, 'wh2')
    cv.outline()
    return cv


def doormat():
    cv = Canvas(18, 8)
    cv.rect(0, 0, 18, 8, 'wd2')
    for x in range(1, 17, 2):
        cv.vline(x, 1, 6, 'wd3')
    return cv


def build(sheet):
    for v in range(4):
        sheet.add(f'floor_{v}', floor(v), 0, 0)
        sheet.add(f'wall_paper_{v}', wall(v, 'paper'), 0, 0)
        sheet.add(f'wall_log_{v}', wall(v, 'log'), 0, 0)
    sheet.add('win_in_day', window_in(False), 0, 0)
    sheet.add('win_in_night', window_in(True), 0, 0)
    sheet.add('bed_1', bed(1), 11, 33)
    sheet.add('bed_2', bed(2), 11, 33)
    sheet.add('table', table(), 14, 19)
    sheet.add('chair_down', chair('down'), 5, 17)
    sheet.add('chair_up', chair('up'), 5, 17)
    sheet.add('chest', chest(), 9, 13)
    sheet.add('fireplace_off', fireplace(False), 15, 41)
    sheet.add('fireplace_on', fireplace(True), 15, 41)
    sheet.add('rug_1', rug(1), 0, 0)
    sheet.add('rug_2', rug(2), 0, 0)
    sheet.add('bookshelf', bookshelf(), 12, 37)
    sheet.add('study_desk', study_desk(), 15, 25)
    sheet.add('kitchen', kitchen(), 22, 33)
    sheet.add('plant', plant(), 6, 17)
    sheet.add('painting', painting(), 0, 0)
    sheet.add('doormat', doormat(), 0, 0)
