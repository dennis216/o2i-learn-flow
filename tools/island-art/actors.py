"""People: the player and one resident, four directions, idle and walk.

Frame 18x28, the feet on the bottom row, about 24 px tall (the same height as
the current game's characters). Each person has their own build, hair and
clothes; nothing is a recoloured copy of another.
"""
from lib import Canvas

FW, FH = 18, 28
# Walk cycle, six frames: (body bob, left foot lift, right foot lift,
# left foot shift, right foot shift, arm swing).
WALK = [
    (0, 0, 0, -1, 1, 1),
    (1, 0, 1, 0, 0, 0),
    (0, 0, 2, 1, -1, -1),
    (0, 0, 0, 1, -1, -1),
    (1, 1, 0, 0, 0, 0),
    (0, 2, 0, -1, 1, 1),
]

PLAYER = {
    'skin': ('sk0', 'sk1', 'sk2', 'sk3'), 'hair': ('hr0', 'hr1', 'hr2'), 'style': 'messy',
    'top': ('cr0', 'cr1', 'cr2', 'cr3'), 'legs': ('cb0', 'cb1'), 'shoe': ('wd0', 'wd1'),
    'scarf': ('cb1', 'cb2', 'cb3'), 'build': 'boy', 'eye': 'ink',
}
REEVA = {
    'skin': ('sk0', 'sk1', 'sk2', 'sk3'), 'hair': ('hb0', 'hb1', 'hb2'), 'style': 'long',
    'top': ('cg0', 'cg1', 'cg2', 'cg3'), 'legs': ('cp0', 'cp1'), 'shoe': ('wd0', 'wd1'),
    'scarf': None, 'build': 'skirt', 'eye': 'ink', 'glasses': True, 'apron': ('wh0', 'wh1'),
}


def person(st, face, frame, walking):
    cv = Canvas(FW, FH)
    bob, ll, rl, ls, rs, arm = WALK[frame] if walking else (0, 0, 0, 0, 0, 0)
    if not walking and frame == 1:
        bob = 1  # breathing
    s0, s1, s2, s3 = st['skin']
    h0, h1, h2 = st['hair']
    t0, t1, t2, t3 = st['top']
    p0, p1 = st['legs']
    sh0, sh1 = st['shoe']
    cx = 9
    top = 3 + bob  # top of the head
    # --- Legs (feet at y = 26/27) ---------------------------------------------
    if st['build'] == 'skirt':
        # A long skirt flares to the ankles; feet peek out below.
        for j in range(8):
            w = 3 + (j + 1) // 2
            cv.hline(cx - w, cx + w - 1, 18 + j, p1 if j < 6 else p0)
            cv.put(cx - w, 18 + j, p0)
        cv.put(cx - 2 + ls, 26 - ll, sh1)
        cv.put(cx - 3 + ls, 26 - ll, sh0)
        cv.put(cx + 1 + rs, 26 - rl, sh1)
        cv.put(cx + 2 + rs, 26 - rl, sh0)
    else:
        for side, lift, shift in ((-1, ll, ls), (1, rl, rs)):
            x = cx - 3 if side < 0 else cx
            if face in ('left', 'right'):
                x = cx - 2 + (shift * 2 if side < 0 else -shift * 2)
            for y in range(18 + bob, 25 - lift):
                cv.hline(x, x + 2, y, p1 if side < 0 or face != 'right' else p0)
            cv.vline(x, 18 + bob, 24 - lift, p0)
            cv.hline(x, x + 2, 25 - lift, sh1)
            cv.hline(x - (1 if face == 'left' else 0), x + 2 + (1 if face == 'right' else 0), 26 - lift, sh0)
    # --- Torso -------------------------------------------------------------------
    ty = 11 + bob
    cv.rect(cx - 4, ty, 8, 8 if st['build'] != 'skirt' else 7, t2)
    cv.vline(cx - 4, ty, ty + 7, t3)
    cv.vline(cx + 3, ty, ty + 7, t1)
    cv.hline(cx - 4, cx + 3, ty + 7, t0)
    if face == 'down':
        cv.vline(cx - 1, ty + 2, ty + 6, t1)  # jacket opening
        cv.put(cx, ty + 3, 'cy2')
        cv.put(cx, ty + 5, 'cy2')
        if st.get('apron'):
            a0, a1 = st['apron']
            cv.rect(cx - 2, ty + 3, 4, 5, a1)
            cv.hline(cx - 2, cx + 1, ty + 7, a0)
    elif face == 'up':
        cv.vline(cx - 1, ty + 1, ty + 6, t1)
    else:
        cv.vline(cx + (2 if face == 'right' else -3), ty + 1, ty + 6, t1)
    # Arms.
    if face in ('down', 'up'):
        for side in (-1, 1):
            ax = cx - 6 if side < 0 else cx + 4
            sw = arm * side
            cv.rect(ax, ty + 1 + max(0, -sw), 2, 6, t2 if side < 0 else t1)
            cv.put(ax, ty + 1 + max(0, -sw), t3 if side < 0 else t2)
            cv.rect(ax, ty + 7 + max(0, -sw) - (1 if sw > 0 else 0), 2, 2, s2)
    else:
        d = 1 if face == 'right' else -1
        ax = cx - 1 + d * arm * 2
        cv.rect(ax, ty + 1, 2, 6, t1)
        cv.put(ax + (1 if d > 0 else 0), ty + 1, t3)
        cv.rect(ax, ty + 7, 2, 2, s2)
    # Scarf.
    if st.get('scarf'):
        c0, c1, c2 = st['scarf']
        cv.hline(cx - 4, cx + 3, ty, c1)
        cv.hline(cx - 3, cx + 2, ty - 1 + 1, c2)
        if face == 'down':
            cv.vline(cx + 2, ty + 1, ty + 3, c1)
        elif face == 'up':
            cv.vline(cx - 2, ty + 1, ty + 4, c0)
        else:
            cv.vline(cx - 3 * (1 if face == 'right' else -1), ty + 1, ty + 3, c0)
    # --- Head --------------------------------------------------------------------
    hy = top
    cv.rect(cx - 4, hy + 1, 8, 7, s2)
    cv.hline(cx - 3, cx + 2, hy, s2)
    cv.hline(cx - 3, cx + 2, hy + 8, s1)
    cv.vline(cx + 3, hy + 2, hy + 7, s1)
    if face == 'down':
        ey = hy + 4
        cv.rect(cx - 3, ey, 1, 2, st['eye'])
        cv.rect(cx + 1, ey, 1, 2, st['eye'])
        cv.put(cx - 3, ey, 'wh2')
        cv.put(cx + 1, ey, 'wh2')
        cv.put(cx - 4, ey + 2, 'cr3')
        cv.put(cx + 3, ey + 2, 'cr3')
        cv.put(cx - 1, ey + 3, s0)
        if st.get('glasses'):
            cv.hline(cx - 4, cx + 2, ey - 1, 'ink2')
            cv.put(cx - 1, ey, 'ink2')
    elif face in ('left', 'right'):
        d = 1 if face == 'right' else -1
        ex = cx + 1 if d > 0 else cx - 2
        cv.rect(ex, hy + 4, 1, 2, st['eye'])
        cv.put(cx + 4 * d - (1 if d < 0 else 0), hy + 5, s2)  # nose
        cv.put(ex + d, hy + 7, s0)
        if st.get('glasses'):
            cv.hline(ex - 1, ex + 1, hy + 3, 'ink2')
    # Hair.
    style = st['style']
    if style == 'messy':
        cv.rect(cx - 5, hy - 1, 10, 3, h1)
        cv.hline(cx - 4, cx + 3, hy - 2, h1)
        # Spiky crown: three tufts, lit on the left.
        for x, y in ((cx - 4, hy - 3), (cx - 1, hy - 4), (cx + 2, hy - 3)):
            cv.put(x, y, h1)
            cv.put(x + 1, y, h1)
            cv.put(x, y, h2)
        cv.hline(cx - 4, cx - 1, hy - 1, h2)
        cv.hline(cx + 1, cx + 4, hy + 1, h0)
        if face == 'down':
            cv.vline(cx - 5, hy, hy + 4, h0)
            cv.vline(cx + 4, hy, hy + 4, h0)
            for x in (cx - 3, cx - 1, cx + 1):
                cv.put(x, hy + 2, h1)  # fringe
            cv.put(cx + 2, hy + 3, h1)
        elif face == 'up':
            cv.rect(cx - 5, hy, 10, 8, h1)
            cv.vline(cx - 5, hy, hy + 7, h0)
            cv.vline(cx + 4, hy, hy + 7, h0)
            for x, y0, y1 in ((cx - 3, hy + 1, hy + 4), (cx - 1, hy + 3, hy + 6), (cx + 2, hy + 2, hy + 5)):
                cv.vline(x, y0, y1, h2 if x < cx else h0)
            for x in range(cx - 4, cx + 4, 2):
                cv.put(x, hy + 8, h1)
            cv.hline(cx - 3, cx + 2, hy + 9, s1)
        else:
            d = 1 if face == 'right' else -1
            back = cx - 5 if d > 0 else cx + 1
            cv.rect(back, hy, 4, 7, h1)
            cv.vline(back if d > 0 else back + 3, hy, hy + 7, h0)
            cv.put(cx + 3 * d, hy + 2, h1)
    else:  # long hair, parted, falling past the shoulders
        cv.rect(cx - 5, hy - 1, 10, 3, h1)
        cv.hline(cx - 4, cx + 3, hy - 2, h1)
        cv.hline(cx - 2, cx + 1, hy - 2, h2)
        if face == 'down':
            cv.put(cx - 1, hy - 1, h0)  # parting
            for side in (cx - 6, cx + 4):
                cv.rect(side, hy + 1, 2, 11, h1)
                cv.vline(side, hy + 1, hy + 11, h0)
            cv.hline(cx - 4, cx + 3, hy + 2, h1)
            cv.put(cx - 4, hy + 3, h1)
        elif face == 'up':
            cv.rect(cx - 6, hy, 12, 13, h1)
            cv.vline(cx - 6, hy, hy + 12, h0)
            cv.vline(cx + 5, hy, hy + 12, h0)
            cv.vline(cx - 1, hy - 1, hy + 2, h0)
            for x, y0, y1, k in ((cx - 4, hy + 2, hy + 10, h2), (cx - 2, hy + 4, hy + 12, h2),
                                 (cx + 1, hy + 3, hy + 11, h0), (cx + 3, hy + 2, hy + 9, h0)):
                cv.vline(x, y0, y1, k)
            cv.hline(cx - 5, cx + 4, hy + 13, h0)
        else:
            d = 1 if face == 'right' else -1
            back = cx - 6 if d > 0 else cx + 1
            cv.rect(back, hy, 5, 13, h1)
            cv.vline(back if d > 0 else back + 4, hy, hy + 12, h0)
            cv.put(cx + 3 * d, hy + 2, h1)
    cv.outline('ink')
    return cv


def portrait(st, mood='smile'):
    """A 40x40 dialogue portrait that keeps the sprite's colours and shapes."""
    cv = Canvas(40, 40)
    s0, s1, s2, s3 = st['skin']
    h0, h1, h2 = st['hair']
    t0, t1, t2, t3 = st['top']
    cv.rect(0, 0, 40, 40, 'wh1')
    # Shoulders and clothes.
    cv.disc(20, 40, 17, 8, t2)
    cv.disc(20, 41, 15, 6, t1)
    if st.get('scarf'):
        cv.disc(20, 32, 9, 3, st['scarf'][1])
    if st.get('apron'):
        cv.rect(16, 34, 8, 6, st['apron'][1])
    # Neck and face.
    cv.rect(17, 26, 6, 6, s1)
    cv.disc(20, 19, 10, 11, s2)
    cv.disc(17, 16, 5, 6, s3)
    # Eyes, brows, mouth.
    for ex in (15, 24):
        cv.rect(ex, 18, 2, 3, st['eye'])
        cv.put(ex, 18, 'wh2')
        cv.hline(ex - 1, ex + 2, 16, h0)
    cv.put(13, 22, 'cr3')
    cv.put(14, 22, 'cr3')
    cv.put(26, 22, 'cr3')
    cv.put(27, 22, 'cr3')
    cv.put(20, 21, s0)
    if mood == 'smile':
        cv.hline(18, 22, 25, s0)
        cv.put(17, 24, s0)
        cv.put(23, 24, s0)
    else:
        cv.hline(18, 21, 25, s0)
    if st.get('glasses'):
        for ex in (13, 22):
            cv.hline(ex, ex + 5, 17, 'ink2')
            cv.hline(ex, ex + 5, 21, 'ink2')
            cv.vline(ex, 17, 21, 'ink2')
            cv.vline(ex + 5, 17, 21, 'ink2')
        cv.hline(19, 21, 18, 'ink2')
        for ex in (15, 24):
            cv.rect(ex, 18, 2, 3, st['eye'])
    # Hair.
    if st['style'] == 'messy':
        cv.disc(20, 11, 12, 7, h1)
        for x, y, r in ((10, 13, 3), (30, 13, 3), (14, 7, 4), (25, 6, 4), (20, 5, 4)):
            cv.disc(x, y, r, r, h1)
        for x, y in ((13, 9), (17, 6), (22, 6), (27, 9), (19, 12), (24, 12)):
            cv.put(x, y, h2)
            cv.put(x + 1, y, h2)
        cv.poly([(12, 14), (16, 10), (18, 15)], h1)
        cv.poly([(19, 14), (23, 9), (26, 14)], h1)
    else:
        cv.disc(20, 12, 13, 9, h1)
        cv.rect(7, 12, 5, 22, h1)
        cv.rect(28, 12, 5, 22, h1)
        cv.vline(7, 12, 33, h0)
        cv.vline(32, 12, 33, h0)
        cv.poly([(11, 15), (19, 9), (19, 13)], h1)
        cv.poly([(21, 9), (29, 15), (21, 13)], h1)
        cv.line(20, 5, 20, 10, h0)
        for x, y in ((14, 8), (25, 8), (9, 20), (30, 22)):
            cv.put(x, y, h2)
    return cv


def build(sheet):
    for name, st in (('player', PLAYER), ('reeva', REEVA)):
        for face in ('down', 'up', 'right', 'left'):
            for f in range(2):
                cv = person(st, 'right' if face == 'left' else face, f, False)
                sheet.add(f'{name}_idle_{face}_{f}', cv.flip() if face == 'left' else cv, 9, 27)
            for f in range(6):
                cv = person(st, 'right' if face == 'left' else face, f, True)
                sheet.add(f'{name}_walk_{face}_{f}', cv.flip() if face == 'left' else cv, 9, 27)
        sheet.add(f'{name}_portrait', portrait(st), 0, 0)
