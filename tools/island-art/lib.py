"""Pixel-art drawing helpers for the Infinity Island sample area.

Every asset is drawn on purpose, pixel by pixel or shape by shape, into an
RGBA image with one shared palette. There is no random noise: where a
surface needs variation (a board, a stone, a leaf clump) the variation comes
from hand-written tables in the asset files, so the same input always draws
the same picture and an artist can repaint any PNG directly afterwards.
"""
from PIL import Image, ImageDraw

# The shared palette. Ramps run dark to light; light comes from the top left.
P = {
    # Outline and near-black, warm rather than pure black.
    'ink': (42, 29, 26), 'ink2': (61, 42, 36),
    # Wood: logs, planks, fences, furniture.
    'wd0': (58, 33, 22), 'wd1': (90, 52, 30), 'wd2': (125, 77, 42), 'wd3': (160, 106, 58),
    'wd4': (196, 140, 80), 'wd5': (226, 178, 112),
    # Warm plank wall (yellow tan, like a sunlit cabin).
    'pw0': (104, 60, 34), 'pw1': (150, 92, 48), 'pw2': (192, 128, 66), 'pw3': (222, 164, 88),
    'pw4': (240, 196, 122),
    # Roof red.
    'rf0': (66, 24, 22), 'rf1': (104, 36, 28), 'rf2': (142, 52, 36), 'rf3': (180, 74, 46),
    'rf4': (210, 104, 62), 'rf5': (232, 140, 88),
    # Warm stone.
    'st0': (52, 48, 54), 'st1': (78, 74, 80), 'st2': (108, 104, 108), 'st3': (142, 137, 136),
    'st4': (178, 172, 166), 'st5': (210, 204, 194),
    # Grass, bright and warm.
    'gr0': (38, 74, 40), 'gr1': (52, 104, 44), 'gr2': (74, 134, 48), 'gr3': (104, 164, 56),
    'gr4': (138, 190, 66), 'gr5': (176, 214, 92),
    # Foliage, a little cooler and deeper than the grass.
    'lf0': (24, 52, 38), 'lf1': (34, 78, 46), 'lf2': (50, 108, 52), 'lf3': (76, 140, 60),
    'lf4': (112, 172, 70), 'lf5': (158, 202, 92),
    # Pine needles, blue green.
    'pn0': (20, 46, 44), 'pn1': (28, 70, 60), 'pn2': (40, 98, 74), 'pn3': (62, 128, 88),
    'pn4': (98, 160, 104),
    # Autumn leaves.
    'au0': (98, 38, 22), 'au1': (146, 62, 28), 'au2': (196, 98, 36), 'au3': (226, 140, 50),
    'au4': (244, 186, 84),
    # Spring blossom.
    'bl0': (150, 70, 100), 'bl1': (206, 112, 146), 'bl2': (238, 162, 186), 'bl3': (250, 212, 222),
    # Dirt path.
    'dt0': (96, 62, 38), 'dt1': (130, 88, 52), 'dt2': (164, 118, 70), 'dt3': (194, 148, 92),
    'dt4': (218, 178, 120),
    # Water.
    'wa0': (22, 52, 90), 'wa1': (32, 78, 126), 'wa2': (46, 108, 160), 'wa3': (74, 146, 196),
    'wa4': (130, 194, 226), 'wa5': (214, 238, 246),
    # Snow.
    'sn0': (150, 166, 196), 'sn1': (192, 206, 226), 'sn2': (226, 234, 244), 'sn3': (248, 250, 255),
    # Skin.
    'sk0': (150, 86, 60), 'sk1': (206, 140, 100), 'sk2': (240, 190, 146), 'sk3': (252, 220, 184),
    # Hair.
    'hr0': (34, 26, 40), 'hr1': (58, 44, 66), 'hr2': (88, 68, 94),
    'hb0': (70, 36, 22), 'hb1': (112, 60, 32), 'hb2': (156, 92, 46), 'hb3': (196, 132, 70),
    # Cloth.
    'cr0': (96, 26, 30), 'cr1': (150, 44, 42), 'cr2': (196, 72, 56), 'cr3': (226, 112, 82),
    'cb0': (30, 40, 78), 'cb1': (46, 66, 120), 'cb2': (72, 100, 168), 'cb3': (114, 142, 206),
    'cg0': (44, 66, 50), 'cg1': (64, 98, 70), 'cg2': (96, 136, 94), 'cg3': (140, 176, 124),
    'cy0': (130, 96, 40), 'cy1': (186, 146, 60), 'cy2': (226, 192, 96),
    'cp0': (70, 40, 80), 'cp1': (104, 62, 120), 'cp2': (146, 98, 164), 'cp3': (190, 146, 204),
    # Glass, light, white.
    'gl0': (52, 92, 128), 'gl1': (96, 150, 196), 'gl2': (158, 204, 232), 'gl3': (220, 240, 250),
    'lt0': (214, 140, 40), 'lt1': (246, 196, 80), 'lt2': (255, 232, 150),
    'wh0': (200, 192, 176), 'wh1': (236, 230, 214), 'wh2': (252, 248, 238),
    # Flowers.
    'fr': (220, 70, 70), 'fy': (246, 206, 70), 'fb': (110, 140, 230), 'fw': (250, 246, 236),
    'fp': (230, 120, 180),
}


def c(name):
    """A palette colour with full alpha."""
    if isinstance(name, tuple):
        return name if len(name) == 4 else name + (255,)
    return P[name] + (255,)


class Canvas:
    """An RGBA image with pixel-art drawing helpers (no anti-aliasing)."""

    def __init__(self, w, h):
        self.im = Image.new('RGBA', (w, h), (0, 0, 0, 0))
        self.px = self.im.load()
        self.w, self.h = w, h

    def put(self, x, y, col):
        if 0 <= x < self.w and 0 <= y < self.h and col is not None:
            self.px[x, y] = c(col)

    def get(self, x, y):
        if 0 <= x < self.w and 0 <= y < self.h:
            return self.px[x, y]
        return (0, 0, 0, 0)

    def rect(self, x, y, w, h, col):
        for j in range(y, y + h):
            for i in range(x, x + w):
                self.put(i, j, col)

    def hline(self, x0, x1, y, col):
        for i in range(min(x0, x1), max(x0, x1) + 1):
            self.put(i, y, col)

    def vline(self, x, y0, y1, col):
        for j in range(min(y0, y1), max(y0, y1) + 1):
            self.put(x, j, col)

    def line(self, x0, y0, x1, y1, col):
        dx, dy = abs(x1 - x0), -abs(y1 - y0)
        sx, sy = (1 if x0 < x1 else -1), (1 if y0 < y1 else -1)
        err = dx + dy
        while True:
            self.put(x0, y0, col)
            if x0 == x1 and y0 == y1:
                break
            e2 = 2 * err
            if e2 >= dy:
                err += dy
                x0 += sx
            if e2 <= dx:
                err += dx
                y0 += sy

    def poly(self, pts, col):
        layer = Image.new('RGBA', (self.w, self.h), (0, 0, 0, 0))
        ImageDraw.Draw(layer).polygon(pts, fill=c(col))
        self.im.alpha_composite(layer)
        self.px = self.im.load()

    def disc(self, cx, cy, rx, ry, col):
        """A filled pixel ellipse centred on (cx, cy) (half-pixel centres allowed)."""
        for j in range(int(cy - ry) - 1, int(cy + ry) + 2):
            for i in range(int(cx - rx) - 1, int(cx + rx) + 2):
                if ((i + 0.5 - cx) / rx) ** 2 + ((j + 0.5 - cy) / ry) ** 2 <= 1:
                    self.put(i, j, col)

    def blit(self, other, x, y):
        self.im.alpha_composite(other.im, (x, y))
        self.px = self.im.load()

    def outline(self, col=None, darken=0.45, inner=False):
        """Selective outline: every transparent pixel touching the sprite gets a
        darker version of the colour it touches (or `col`)."""
        src = self.im.copy()
        sp = src.load()
        for y in range(self.h):
            for x in range(self.w):
                if sp[x, y][3] != 0:
                    continue
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    nx, ny = x + dx, y + dy
                    if 0 <= nx < self.w and 0 <= ny < self.h and sp[nx, ny][3] > 128:
                        if col:
                            self.put(x, y, col)
                        else:
                            r, g, b, _ = sp[nx, ny]
                            self.px[x, y] = (int(r * darken), int(g * darken), int(b * darken), 255)
                        break

    def flip(self):
        out = Canvas(self.w, self.h)
        out.im = self.im.transpose(Image.FLIP_LEFT_RIGHT)
        out.px = out.im.load()
        return out

    def recolor(self, mapping):
        """Swap palette colours: mapping is {old name: new name}."""
        table = {c(k)[:3]: c(v) for k, v in mapping.items()}
        out = Canvas(self.w, self.h)
        for y in range(self.h):
            for x in range(self.w):
                p = self.px[x, y]
                if p[3] and p[:3] in table:
                    out.px[x, y] = table[p[:3]]
                else:
                    out.px[x, y] = p
        return out


class Sheet:
    """Packs named frames into one PNG and records an atlas entry for each:
    [x, y, w, h, anchorX, anchorY] where the anchor is the frame's foot point."""

    def __init__(self, width=1024):
        self.width = width
        self.frames = []

    def add(self, name, cv, ax=None, ay=None):
        self.frames.append((name, cv, cv.w // 2 if ax is None else ax, cv.h if ay is None else ay))

    def save(self, png, atlas):
        x = y = row = 0
        place = []
        for name, cv, ax, ay in self.frames:
            if x + cv.w + 1 > self.width:
                x, y, row = 0, y + row + 1, 0
            place.append((name, cv, x, y, ax, ay))
            x += cv.w + 1
            row = max(row, cv.h)
        im = Image.new('RGBA', (self.width, y + row + 1), (0, 0, 0, 0))
        for name, cv, px_, py_, ax, ay in place:
            im.alpha_composite(cv.im, (px_, py_))
            atlas[name] = [px_, py_, cv.w, cv.h, ax, ay]
        im.save(png)
        return im


# ----- View (camera elevation) ---------------------------------------------
# Stage 1 compares three camera elevations with the same scene. Upright
# faces (walls, trunks, posts) get shorter and the faces seen from above
# (roofs, barrel and crate tops, rail tops) get deeper as the camera rises.
# Sizes are in pixels; a person is 24 px tall in every view, doors stay
# about one person high.
VIEWS = {
    # roof: visible roof depth in total; backroof: the part of it that is the
    # far slope, seen behind the ridge once the camera is high enough; slant:
    # how far the hip lines run in (a plan view puts them at 45 degrees);
    # row: shingle course height.
    'low': dict(wall=38, roof=42, backroof=0, slant=16, row=6, rise=24, back=14, door=26, top=0, trunk=0),
    'mid': dict(wall=34, roof=50, backroof=7, slant=24, row=7, rise=21, back=22, door=25, top=1, trunk=3),
    'high': dict(wall=30, roof=58, backroof=14, slant=32, row=8, rise=18, back=30, door=24, top=2, trunk=6),
}
V = VIEWS['mid']


def squash(cv, y_from, k):
    """Remove k pixel rows starting at y_from, moving everything above down,
    so an upright part (a trunk) gets shorter while the base stays put."""
    if k <= 0:
        return cv
    im = cv.im
    top = im.crop((0, 0, cv.w, y_from))
    out = Image.new('RGBA', (cv.w, cv.h), (0, 0, 0, 0))
    out.alpha_composite(im.crop((0, y_from + k, cv.w, cv.h)), (0, y_from + k))
    out.alpha_composite(top, (0, k))
    cv.im = out
    cv.px = out.load()
    return cv
