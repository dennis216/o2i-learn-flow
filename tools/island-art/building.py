"""The farmhouse in three upgrade levels, plus its yard props.

Projection: the front wall is seen straight on; roofs are seen from above at
the same 3/4 angle as the ground, so a roof plane that runs back from the
eave shows as a tall shape above the wall. Light comes from the top left.
"""
import lib
from lib import Canvas

# Hand-set shade for individual shingles: 0 normal, 1 lighter, -1 darker.
SHINGLE_VARY = [0, 0, 1, 0, -1, 0, 0, 1, 0, 0, -1, 0, 1, 0, 0, 0, -1, 1, 0, 0, 0, -1, 0, 1]


def plank_wall(cv, x, y, w, h, board=4, ramp=('pw0', 'pw1', 'pw2', 'pw3', 'pw4')):
    """Vertical boards: a light left edge, a mid face and a dark gap."""
    g, d, m, l, t = ramp
    for i in range(w):
        k = i % board
        col = l if k == 0 else (m if k < board - 1 else g)
        cv.vline(x + i, y, y + h - 1, col)
        # Board ends and nail heads at fixed heights.
        if k == 1:
            for yy in (y + 5, y + h - 6):
                cv.put(x + i, yy, d)
    # Knots: hand-placed.
    for kx, ky in ((5, 9), (17, 22), (29, 13), (46, 25), (58, 8), (66, 19), (81, 14), (93, 24)):
        if kx < w - 1 and ky < h - 1:
            cv.put(x + kx, y + ky, d)


def shingles(cv, x0, x1, y0, y1, slant_l=0, slant_r=0, ramp=('rf0', 'rf1', 'rf2', 'rf3', 'rf4', 'rf5'),
             row=6, tab=7, snow=False):
    """A roof plane seen from above: overlapping rows of shingles from the
    ridge (y0) down to the eave (y1). Each shingle has a rounded lower edge,
    a lit upper face and a shadow cast on the row below; gaps between
    shingles only show in the exposed part of each row. The plane can narrow
    towards the ridge (hip ends) by slant_l / slant_r pixels."""
    k0, k1, k2, k3, k4, k5 = ramp
    h = y1 - y0
    for j in range(h):
        y = y0 + j
        t = j / max(h - 1, 1)
        left = round(x0 + slant_l * (1 - t))
        right = round(x1 - slant_r * (1 - t))
        if snow:
            for x in range(left, right + 1):
                # A smooth layer: brightest near the ridge, a soft shade band
                # mid-slope and a thick bright drift along the eave.
                if j < 2:
                    col = 'sn3'
                elif h - j <= 3:
                    col = 'sn3' if h - j > 1 else 'sn1'
                elif (h - j) % 9 == 4 and (x // 11 + j) % 3:
                    col = 'sn1'
                else:
                    col = 'sn2' if t > 0.45 else 'sn3'
                cv.put(x, y, col)
            cv.put(left, y, 'sn1')
            cv.put(right, y, 'sn0')
            continue
        r = (y1 - 1 - y) // row
        k = (y1 - 1 - y) % row  # 0 = bottom pixel row of a course
        shift = (r % 2) * (tab // 2)
        for x in range(left, right + 1):
            u = (x - x0 + shift) % tab  # position across one shingle
            n = (x - x0 + shift) // tab
            v = SHINGLE_VARY[(n + r * 5) % len(SHINGLE_VARY)]
            face = [k2, k3, k4][v + 1]
            if k == 0:
                # Rounded lower edge: the corners of each shingle curl back.
                col = k1 if u in (0, tab - 1) else (k2 if v < 0 else k3)
            elif k == 1:
                col = face if u not in (0,) else k1
            elif k >= row - 2:
                # The top of a course sits in the shadow of the row above.
                col = k1 if k == row - 1 else k2
            else:
                col = k1 if u == 0 else face
                if u == 1 and k == 2:
                    col = k5 if v > 0 else k4
            cv.put(x, y, col)
        # Darker ends where the plane turns away at the hips.
        if slant_l or slant_r:
            cv.put(left, y, k1)
            cv.put(left + 1, y, k2)
            cv.put(right, y, k0)
            cv.put(right - 1, y, k1)


def eave(cv, x0, x1, y, snow=False):
    """The thick front edge of a roof and its shadow on the wall below."""
    cv.hline(x0, x1, y, 'rf1' if not snow else 'sn1')
    cv.hline(x0, x1, y + 1, 'rf0' if not snow else 'sn0')
    cv.hline(x0 + 1, x1 - 1, y + 2, 'wd0')
    if snow:
        cv.hline(x0, x1, y - 1, 'sn3')
        for x in range(x0 + 3, x1 - 2, 7):
            cv.vline(x, y + 2, y + 3 + (x // 7) % 2, 'gl3')


def wall_shadow(cv, x0, x1, y, depth=3):
    for j in range(depth):
        for x in range(x0, x1 + 1):
            p = cv.get(x, y + j)
            if p[3]:
                f = 0.62 + 0.12 * j
                cv.px[x, y + j] = (int(p[0] * f), int(p[1] * f), int(p[2] * f), 255)


def window(cv, x, y, w=14, h=14, night=False, shutters=True, box=False):
    frame, sash = 'wh1', 'wh0'
    cv.rect(x - 1, y - 1, w + 2, h + 2, 'wd0')
    cv.rect(x, y, w, h, frame)
    glass = ['gl1', 'gl2', 'gl0'] if not night else ['lt1', 'lt2', 'lt0']
    mx, my = x + w // 2, y + h // 2
    for gx0, gy0, gx1, gy1 in ((x + 1, y + 1, mx - 1, my - 1), (mx + 1, y + 1, x + w - 2, my - 1),
                               (x + 1, my + 1, mx - 1, y + h - 2), (mx + 1, my + 1, x + w - 2, y + h - 2)):
        cv.rect(gx0, gy0, gx1 - gx0 + 1, gy1 - gy0 + 1, glass[0])
        # Reflection: a light diagonal in the upper left of each pane.
        cv.put(gx0, gy0, glass[1])
        cv.put(gx0 + 1, gy0, glass[1])
        cv.put(gx0, gy0 + 1, glass[1])
        cv.put(gx1, gy1, glass[2])
    cv.vline(mx, y, y + h - 1, sash)
    cv.hline(x, x + w - 1, my, sash)
    # Sill.
    cv.hline(x - 2, x + w + 1, y + h + 1, 'wd3')
    cv.hline(x - 2, x + w + 1, y + h + 2, 'wd1')
    if shutters:
        for sx in (x - 5, x + w + 1):
            cv.rect(sx, y, 4, h, 'cg1')
            for j in range(y + 1, y + h, 3):
                cv.hline(sx, sx + 3, j, 'cg2')
            cv.vline(sx, y, y + h - 1, 'cg2')
            cv.vline(sx + 3, y, y + h - 1, 'cg0')
    if box:
        cv.rect(x - 1, y + h + 3, w + 2, 4, 'wd2')
        cv.hline(x - 1, x + w, y + h + 3, 'wd3')
        for i, fx in enumerate(range(x, x + w, 3)):
            cv.put(fx, y + h + 2, ['fr', 'fy', 'fp', 'fw'][i % 4])
            cv.put(fx + 1, y + h + 2, 'lf3')


def door(cv, x, y, w=14, h=26, night=False):
    cv.rect(x - 2, y - 2, w + 4, h + 2, 'wd0')
    cv.rect(x - 1, y - 1, w + 2, h + 1, 'wd2')
    cv.rect(x, y, w, h, 'cr1')
    for i in range(x + 1, x + w - 1, 3):
        cv.vline(i, y + 1, y + h - 1, 'cr2')
    cv.vline(x, y, y + h - 1, 'cr3')
    cv.rect(x + 3, y + 3, w - 6, 6, 'gl1' if not night else 'lt1')
    cv.hline(x + 3, x + w - 4, y + 3, 'gl2' if not night else 'lt2')
    cv.rect(x + w - 4, y + h // 2 + 1, 2, 2, 'cy2')
    cv.hline(x, x + w - 1, y + h - 1, 'cr0')


def foundation(cv, x0, x1, y, h=5):
    cv.rect(x0, y, x1 - x0 + 1, h, 'st2')
    stones = [5, 7, 6, 8, 5, 6, 7, 5, 8, 6, 7, 6, 5, 7, 8, 6, 5, 7, 6, 8, 7, 5, 6, 7]
    x, k = x0, 0
    while x <= x1:
        w = stones[k % len(stones)]
        for row in range(0, h, 3):
            off = 0 if (row // 3) % 2 == 0 else w // 2
            cv.vline(min(x + off, x1), y + row, min(y + row + 2, y + h - 1), 'st0')
        cv.hline(x + 1, min(x + w - 2, x1), y, 'st4')
        x += w
        k += 1
    for row in range(3, h, 3):
        cv.hline(x0, x1, y + row, 'st1')
    cv.hline(x0, x1, y + h - 1, 'st1')


def chimney(cv, x, y, w, h, snow=False):
    cv.rect(x, y, w, h, 'st2')
    for j in range(y + 1, y + h, 3):
        off = 0 if (j // 3) % 2 else 2
        for i in range(x + off, x + w, 4):
            cv.put(i, j, 'st0')
        cv.hline(x, x + w - 1, j + 2, 'st1')
    cv.vline(x, y, y + h - 1, 'st4')
    cv.vline(x + w - 1, y, y + h - 1, 'st1')
    cv.rect(x - 1, y - 3, w + 2, 3, 'st3')
    cv.hline(x - 1, x + w, y - 3, 'st5' if not snow else 'sn3')
    cv.rect(x + 1, y - 2, w - 2, 1, 'ink')


def gable(cv, cx, base, half, rise, snow=False, night=False, vent=True):
    """A front-facing gable: a triangle of wall with a thick roof edge."""
    for j in range(rise):
        y = base - j
        hw = round(half * (1 - j / rise))
        cv.hline(cx - hw, cx + hw, y, 'pw2' if (cx - hw + j) % 4 else 'pw3')
    for i in range(-half, half + 1):
        if (i + cx) % 4 == 0:
            top = base - round(rise * (1 - abs(i) / half))
            cv.vline(cx + i, top + 1, base, 'pw1')
    if vent:
        cv.disc(cx + 0.5, base - rise * 0.42, 4.5, 4.5, 'wd0')
        cv.disc(cx + 0.5, base - rise * 0.42, 3.5, 3.5, 'gl1' if not night else 'lt1')
        cv.vline(cx, base - round(rise * 0.42) - 3, base - round(rise * 0.42) + 3, 'wh1')
        cv.hline(cx - 3, cx + 3, base - round(rise * 0.42), 'wh1')
    # Bargeboards: thick roof edges, 4 px, lit on the left slope.
    edge = ['rf2', 'rf3', 'rf4', 'rf1'] if not snow else ['sn1', 'sn2', 'sn3', 'sn0']
    for side in (-1, 1):
        for s in range(half + 4):
            x = cx + side * s
            y = base + 2 - round((rise + 3) * (1 - s / (half + 3)))
            for t in range(4):
                col = edge[t] if side < 0 else edge[max(0, t - 1)]
                if t == 3:
                    col = 'rf0' if not snow else 'sn0'
                cv.put(x, y + t, col)
            if snow:
                cv.put(x, y - 1, 'sn3')
    wall_shadow(cv, cx - half + 2, cx + half - 2, base + 1, 2)


def hip(cv, xa, slant, ytop, ybot, side, snow=False):
    """The end of a hipped roof, seen from the front and above: the triangle
    between the side eave (x = xa, upright in the picture because it runs
    away from the viewer) and the front plane's sloped edge. The left end
    faces the light and the right end is in shade, so the roof reads as one
    solid mass instead of a flat trapezoid."""
    if snow:
        lit, mid, dark = ('sn3', 'sn2', 'sn1') if side < 0 else ('sn2', 'sn1', 'sn0')
    else:
        lit, mid, dark = ('rf5', 'rf4', 'rf2') if side < 0 else ('rf2', 'rf1', 'rf0')
    h = ybot - ytop
    for j in range(h + 1):
        t = j / max(h, 1)
        reach = round(slant * (1 - t))
        for i in range(reach + 1):
            x = xa - side * i
            k = (ybot - ytop - j) % 6
            col = dark if k == 0 else (lit if k == 4 and (i + j // 6) % 4 == 1 else mid)
            cv.put(x, ytop + j, col)
        # Hip rafter: where the end meets the front plane.
        cv.put(xa - side * reach, ytop + j, 'rf0' if not snow else 'sn0')
    # The outer eave edge, upright.
    cv.vline(xa, ytop, ybot, ('rf1' if side < 0 else 'rf0') if not snow else 'sn1')


def roof_block(cv, xl, xr, top, ridge, eave, slant, row=6, snow=False):
    """A hipped roof seen from the front and above. Between the eaves the
    front slope (lit, courses running across) reaches up to the ridge; above
    the ridge, once the camera is high enough (top < ridge), the far slope
    shows in shade, widening up to the back eave. At each end the hip plane
    is the triangle between the side eave (upright in the picture, because
    it runs away from the viewer) and the two hip lines that meet at the
    ridge end; the left one is lit, the right one in shade."""
    shingles(cv, xl, xr, ridge, eave, slant, slant, snow=snow, row=row)
    # Far slope: narrow at the ridge, full width at the back eave.
    for y in range(top, ridge):
        t = (y - top) / max(ridge - top, 1)
        a, b = round(xl + slant * t), round(xr - slant * t)
        k = (y - top) % row
        for x in range(a, b + 1):
            if snow:
                col = 'sn1' if k == row - 1 else 'sn2'
            else:
                col = 'rf0' if k == row - 1 else ('rf1' if (x + (y // row) * 3) % 7 == 0 else 'rf2')
            cv.put(x, y, col)
    for side in (-1, 1):
        xa = xl if side < 0 else xr
        if snow:
            lit, mid, dark = ('sn3', 'sn2', 'sn1') if side < 0 else ('sn2', 'sn1', 'sn0')
        else:
            lit, mid, dark = ('rf5', 'rf4', 'rf2') if side < 0 else ('rf2', 'rf1', 'rf0')
        for y in range(top, eave + 1):
            if y <= ridge:
                reach = slant * (y - top) / max(ridge - top, 1) if ridge > top else slant
            else:
                reach = slant * (eave - y) / max(eave - ridge, 1)
            reach = round(reach)
            for i in range(reach + 1):
                k = (eave - y) % row
                col = dark if k == 0 else (lit if k == row - 2 and (i + y // row) % 4 == 1 else mid)
                cv.put(xa - side * i, y, col)
            cv.put(xa - side * reach, y, 'rf0' if not snow else 'sn0')
        cv.vline(xa, top, eave, ('rf1' if side < 0 else 'rf0') if not snow else 'sn1')
    # Ridge cap.
    cv.hline(xl + slant, xr - slant, ridge - 1, 'rf0' if not snow else 'sn1')
    for x in range(xl + slant, xr - slant, 3):
        cv.put(x, ridge - 2, 'rf3' if not snow else 'sn3')
        cv.put(x + 1, ridge - 2, 'rf4' if not snow else 'sn3')
    if top < ridge:
        cv.hline(xl, xr, top, 'rf0' if not snow else 'sn1')


def farmhouse(level, night=False, snow=False):
    """Farmhouse v2, drawn for the current camera view (lib.V). A hipped main
    roof whose two ends are lit and shaded planes, and a gabled entry wing
    standing 8 px nearer the viewer, with its roof slopes running back into
    the main roof. As the camera rises the walls get shorter and the roof
    and the wing's slopes get deeper. The canvas is 128 px tall with the
    ground line of the porch at y = 122 (the anchor)."""
    v = lib.V
    O = 12
    W = {1: 104, 2: 136, 3: 168}[level]
    cv = Canvas(W, 128)
    x0, x1 = {1: (12, 92), 2: (12, 92), 3: (12, 124)}[level]
    base_y, wbase = 90 + O, 98 + O
    eave_y = base_y - v['wall']
    top_y = eave_y - v['roof']  # back eave (or the ridge, if no far slope shows)
    ridge = top_y + v['backroof']
    ov, slant = 6, v['slant']
    if level == 2:
        wx0, wx1 = 93, 128
        plank_wall(cv, wx0, 64 + O, wx1 - wx0 + 1, wbase - 64 - O, ramp=('pw0', 'pw0', 'pw1', 'pw2', 'pw3'))
        shingles(cv, wx0 - 2, wx1 + 4, 40 + O, 62 + O, 0, 8, snow=snow)
        hip(cv, wx1 + 4, 8, 40 + O, 62 + O, 1, snow)
        eave(cv, wx0 - 2, wx1 + 4, 62 + O, snow)
        wall_shadow(cv, wx0, wx1, 65 + O, 4)
        window(cv, 106, 72 + O, 12, 11, night, shutters=False, box=True)
        foundation(cv, wx0 - 1, wx1 + 1, wbase, 5)
        cv.rect(120, 26 + O, 4, 16, 'st1')
        cv.rect(119, 24 + O, 6, 2, 'st0')
    plank_wall(cv, x0, eave_y + 2, x1 - x0 + 1, base_y - eave_y - 2)
    roof_block(cv, x0 - ov, x1 + ov, top_y, ridge, eave_y, slant, v['row'], snow)
    # The chimney stands on the far slope: redraw the part above the ridge.
    chimney(cv, x0 - ov + slant + 4, min(top_y, ridge - 6) - 2, 9, ridge - min(top_y, ridge - 6) + 12, snow)
    eave(cv, x0 - ov, x1 + ov, eave_y, snow)
    wall_shadow(cv, x0, x1, eave_y + 3, 5)
    foundation(cv, x0 - 1, x1 + 1, base_y, 5)
    wy = eave_y + 12 - (38 - v['wall']) // 3
    mains = {1: [17, 77], 2: [17, 77], 3: [17, 69, 109]}[level]
    for wx in mains:
        window(cv, wx, wy, 11, 12, night, shutters=False, box=level >= 2)
    if level == 3:
        dx, dy0 = 74, ridge + 14
        plank_wall(cv, dx - 8, dy0 + 2, 17, 14)
        window(cv, dx - 4, dy0 + 4, 9, 9, night, shutters=False)
        shingles(cv, dx - 11, dx + 11, dy0 - 8, dy0 + 2, 5, 5, snow=snow, row=4)
        hip(cv, dx + 11, 5, dy0 - 8, dy0 + 2, 1, snow)
        hip(cv, dx - 11, 5, dy0 - 8, dy0 + 2, -1, snow)
        eave(cv, dx - 11, dx + 11, dy0 + 2, snow)
    wings = {1: [52], 2: [52], 3: [48, 100]}[level]
    half, rise, back = 20, v['rise'], v['back']
    hw = max(v['wall'] - 6, v['door'] + 4)
    for gx in wings:
        wx0, wx1 = gx - half + 2, gx + half - 2
        top = wbase - hw
        for y in range(eave_y + 4, base_y + 3):
            for x in range(wx1 + 1, min(wx1 + 6, W - 1)):
                p = cv.get(x, y)
                if p[3]:
                    cv.px[x, y] = (int(p[0] * 0.66), int(p[1] * 0.66), int(p[2] * 0.7), 255)
        for side in (-1, 1):
            for s_ in range(half + 3):
                x = gx + side * s_
                yr = top - round((rise + 2) * (1 - s_ / (half + 2)))
                for d in range(back):
                    y = yr - d
                    if side < 0:
                        col = 'rf4' if d % 5 == 0 else ('rf3' if (x + d) % 7 else 'rf2')
                    else:
                        col = 'rf1' if d % 5 == 0 else ('rf2' if (x + d) % 7 else 'rf1')
                    if snow:
                        col = 'sn3' if side < 0 else ('sn1' if d % 5 == 0 else 'sn2')
                    cv.put(x, y, col)
        cv.vline(gx, top - rise - back, top - rise, 'rf0' if not snow else 'sn1')
        for d in range(back):
            cv.put(gx - half - 2, top - 1 - d, 'rf0' if not snow else 'sn0')
            cv.put(gx + half + 2, top - 1 - d, 'rf0' if not snow else 'sn0')
        plank_wall(cv, wx0, top, wx1 - wx0 + 1, wbase - top)
        gable(cv, gx, top - 1, half - 2, rise - 2, snow, night, vent=True)
        wall_shadow(cv, wx0, wx1, top, 3)
        foundation(cv, wx0 - 1, wx1 + 1, wbase, 5)
        for y in range(top + 2, wbase + 5):
            cv.put(wx1 + 1, y, 'pw0')
    door_x = {1: 45, 2: 45, 3: 41}[level]
    door(cv, door_x, wbase - v['door'], 14, v['door'], night)
    if level == 3:
        window(cv, 95, wbase - 26, 11, 12, night, shutters=True, box=True)
    # Porch deck: deeper (its top shows more) as the camera rises.
    deck_x0 = {1: 30, 2: 8, 3: 8}[level]
    deck_x1 = {1: 74, 2: 92, 3: 126}[level]
    dy = wbase + 2
    dtop = 6 + v['top']
    cv.rect(deck_x0, dy, deck_x1 - deck_x0 + 1, dtop, 'wd3')
    for x in range(deck_x0, deck_x1 + 1, 5):
        cv.vline(x, dy, dy + dtop - 1, 'wd2')
    cv.hline(deck_x0, deck_x1, dy, 'wd4')
    cv.rect(deck_x0, dy + dtop, deck_x1 - deck_x0 + 1, 4 - v['top'] // 2, 'wd1')
    cv.hline(deck_x0, deck_x1, dy + dtop + 3 - v['top'] // 2, 'wd0')
    sx = door_x - 2
    for k in range(3):
        cv.rect(sx - k, dy + 6 + k * 3, 18 + 2 * k, 3, 'wd3' if k % 2 == 0 else 'wd4')
        cv.hline(sx - k, sx + 17 + k, dy + 8 + k * 3, 'wd1')
    if level >= 2:
        cv.hline(deck_x0, door_x - 4, dy - 6, 'wd3')
        cv.hline(door_x + 17, deck_x1, dy - 6, 'wd3')
        for x in list(range(deck_x0 + 2, door_x - 4, 4)) + list(range(door_x + 19, deck_x1, 4)):
            cv.vline(x, dy - 5, dy - 1, 'wd2')
        for px_ in (deck_x0, deck_x1 - 2):
            cv.rect(px_, dy - 9, 3, 9, 'wd2')
            cv.vline(px_, dy - 9, dy - 1, 'wd4')
    lx = door_x + 17
    cv.rect(lx, wbase - 20, 3, 4, 'lt2' if night else 'cy1')
    cv.put(lx + 1, wbase - 21, 'ink')
    cv.outline()
    return cv


def roof_mask_box(level):
    """Rough bounds of the roof (for fading it when the player walks behind)."""
    return {1: (6, 6, 92, 60), 2: (6, 6, 128, 68), 3: (6, 2, 160, 60)}[level]


# ----- Yard props -----------------------------------------------------------

def barrel(water=False):
    t = lib.V['top']
    cv = Canvas(12, 15)
    ty = 2 + t  # centre of the top ellipse
    cv.rect(1, ty, 10, 14 - ty, 'wd2')
    for x in (3, 6, 9):
        cv.vline(x, ty + 1, 13, 'wd1')
    cv.vline(1, ty, 13, 'wd3')
    for y in (ty + 2, 10):
        cv.hline(1, 10, y, 'st1')
    cv.disc(6, ty, 5, 2 + t * 0.75, 'wd1')
    cv.disc(6, ty, 4, 1.5 + t * 0.75, 'wa2' if water else 'wd3')
    if water:
        cv.put(4, 2, 'wa4')
    cv.outline()
    return cv


def crate():
    t = lib.V['top']
    cv = Canvas(14, 13)
    cv.rect(1, 1, 12, 11, 'wd3')
    cv.rect(1, 1, 12, 3 + t, 'wd4')
    cv.hline(1, 12, 2 + t, 'wd3')
    for y in (4 + t, 8 + t // 2):
        cv.hline(1, 12, y, 'wd1')
    cv.line(2, 11, 12, 5, 'wd2')
    cv.vline(1, 1, 11, 'wd2')
    cv.vline(12, 1, 11, 'wd1')
    cv.outline()
    return cv


def woodpile():
    cv = Canvas(22, 16)
    logs = [(4, 12), (10, 12), (16, 12), (7, 8), (13, 8), (10, 4)]
    for x, y in logs:
        cv.disc(x, y, 3.5, 3.5, 'wd2')
        cv.disc(x, y, 2.5, 2.5, 'wd4')
        cv.put(int(x), int(y), 'wd3')
        cv.put(int(x) - 1, int(y) - 1, 'wd5')
    cv.outline()
    return cv


def mailbox():
    cv = Canvas(10, 18)
    cv.rect(4, 7, 2, 11, 'wd2')
    cv.rect(1, 1, 8, 6, 'cb1')
    cv.hline(1, 8, 1, 'cb2')
    cv.disc(5, 1.5, 4, 1.5, 'cb2')
    cv.rect(8, 0, 1, 4, 'cr2')
    cv.outline()
    return cv


def lamp(night=False):
    cv = Canvas(8, 26)
    cv.rect(3, 6, 2, 20, 'st1')
    cv.vline(3, 6, 25, 'st2')
    cv.rect(1, 0, 6, 7, 'st0')
    cv.rect(2, 1, 4, 5, 'lt2' if night else 'gl2')
    cv.hline(0, 7, 0, 'st1')
    cv.outline()
    return cv


def bench():
    cv = Canvas(22, 12)
    cv.rect(1, 2, 20, 2, 'wd3')
    cv.rect(1, 6, 20, 3, 'wd4')
    cv.hline(1, 20, 6, 'wd5')
    for x in (2, 18):
        cv.rect(x, 9, 2, 3, 'wd1')
        cv.rect(x, 4, 2, 2, 'wd1')
    cv.outline()
    return cv


def flowerbed(season):
    cv = Canvas(24, 9)
    cv.rect(0, 3, 24, 6, 'wd2')
    cv.hline(0, 23, 3, 'wd4')
    cv.rect(1, 4, 22, 3, 'dt1')
    if season != 'winter':
        cols = {'spring': ['fp', 'fy', 'fw', 'fb'], 'summer': ['fr', 'fy', 'fr', 'fw'],
                'autumn': ['au3', 'au2', 'fy', 'au4']}[season]
        for i, x in enumerate(range(2, 22, 3)):
            cv.put(x, 2, 'lf2')
            cv.put(x, 3, 'lf2')
            cv.put(x, 1, cols[i % 4])
            cv.put(x + 1, 1, cols[(i + 1) % 4])
            cv.put(x, 0, cols[i % 4])
    else:
        cv.hline(1, 22, 3, 'sn3')
    cv.outline()
    return cv


def fence(kind):
    """kind 'h' is a horizontal 16-px section, 'post' a single post, 'v' a
    vertical section seen from the front (just posts and a rail end)."""
    if kind == 'h':
        t = lib.V['top']
        cv = Canvas(16, 14)
        for y in (4, 9):
            # The rail's top face shows more as the camera rises.
            cv.rect(0, y - t, 16, 2 + t, 'wd3')
            cv.rect(0, y - t, 16, 1 + t, 'wd4')
            cv.hline(0, 15, y + 1, 'wd1')
        for x in (1,):
            cv.rect(x, 0, 3, 14, 'wd2')
            cv.vline(x, 0, 13, 'wd4')
            cv.vline(x + 2, 0, 13, 'wd0')
            cv.hline(x, x + 2, 0, 'wd5')
        cv.outline()
        return cv
    cv = Canvas(5, 15)
    cv.rect(1, 0, 3, 15, 'wd2')
    cv.vline(1, 0, 14, 'wd4')
    cv.vline(3, 0, 14, 'wd0')
    cv.hline(1, 3, 0, 'wd5')
    cv.outline()
    return cv


def signpost():
    cv = Canvas(18, 20)
    cv.rect(8, 6, 2, 14, 'wd2')
    cv.rect(1, 2, 16, 7, 'wd4')
    cv.hline(1, 16, 2, 'wd5')
    cv.hline(3, 13, 5, 'wd1')
    cv.poly([(16, 2), (17, 5), (16, 8)], 'wd4')
    cv.outline()
    return cv


def bridge_deck():
    """One 16-px length of a north-south footbridge, 48 px wide: planks run
    across, a thick rail beam on each side seen from above."""
    cv = Canvas(48, 16)
    for b in range(4):
        y = b * 4
        cv.rect(6, y, 36, 4, 'wd3')
        cv.hline(6, 41, y, 'wd4')
        cv.hline(6, 41, y + 3, 'wd1')
        cv.put(8, y + 1, 'wd0')
        cv.put(39, y + 1, 'wd0')
        cv.put(14 + (b * 7) % 18, y + 2, 'wd2')
        cv.put(25 + (b * 5) % 12, y + 1, 'wd2')
    for x0, lit in ((0, True), (42, False)):
        cv.rect(x0, 0, 6, 16, 'wd2')
        cv.vline(x0, 0, 15, 'wd3' if lit else 'wd1')
        cv.vline(x0 + 1, 0, 15, 'wd4' if lit else 'wd2')
        cv.vline(x0 + 5, 0, 15, 'wd1' if lit else 'wd0')
    return cv


def bridge_post():
    cv = Canvas(8, 16)
    cv.rect(1, 2, 6, 14, 'wd2')
    cv.vline(1, 2, 15, 'wd4')
    cv.vline(6, 2, 15, 'wd0')
    cv.rect(0, 0, 8, 3, 'wd3')
    cv.hline(0, 7, 0, 'wd5')
    cv.hline(1, 6, 13, 'st1')
    cv.outline()
    return cv


def abutment():
    """Stone footing where the bridge lands on the bank."""
    cv = Canvas(56, 10)
    cv.rect(0, 0, 56, 10, 'st2')
    x = 0
    for k, w in enumerate([7, 9, 6, 8, 7, 9, 5, 8]):
        cv.vline(x, 0, 9, 'st0')
        cv.hline(x + 1, x + w - 1, 0, 'st4')
        cv.hline(x + 1, x + w - 1, 5 + k % 2, 'st1')
        cv.put(x + 2, 2, 'st5')
        x += w
    cv.hline(0, 55, 9, 'st0')
    cv.outline()
    return cv


def build(sheet):
    sheet.add('bridge_deck', bridge_deck(), 0, 0)
    sheet.add('bridge_post', bridge_post(), 4, 15)
    sheet.add('abutment', abutment(), 28, 9)
    for lv in (1, 2, 3):
        for night in (False, True):
            for snow in (False, True):
                tag = ('night' if night else 'day') + ('_snow' if snow else '')
                cv = farmhouse(lv, night, snow)
                sheet.add(f'house{lv}_{tag}', cv, cv.w // 2, 122)
    sheet.add('barrel', barrel(), 6, 14)
    sheet.add('rainbarrel', barrel(True), 6, 14)
    sheet.add('crate', crate(), 7, 12)
    sheet.add('woodpile', woodpile(), 11, 15)
    sheet.add('mailbox', mailbox(), 5, 17)
    sheet.add('lamp_day', lamp(), 4, 25)
    sheet.add('lamp_night', lamp(True), 4, 25)
    sheet.add('bench', bench(), 11, 11)
    sheet.add('signpost', signpost(), 9, 19)
    for s in ('spring', 'summer', 'autumn', 'winter'):
        sheet.add(f'flowerbed_{s}', flowerbed(s), 12, 8)
    sheet.add('fence_h', fence('h'), 0, 13)
    sheet.add('fence_post', fence('post'), 2, 14)
