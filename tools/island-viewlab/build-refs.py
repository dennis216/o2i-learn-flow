"""Build the view lab's local reference library.

    python3 tools/island-viewlab/build-refs.py <numbered-dir> <classified-dir> <out-dir>

<numbered-dir> holds the numbered reference images (1.png ... 431.webp);
<classified-dir> holds the category folders. Images are re-encoded as
webp (long side <= 1600 px) and listed in <out-dir>/manifest.json.
The output is for the local debug tool only: it is excluded from git and
never becomes a game asset.
"""
import json, os, sys
from PIL import Image

NUM, CLS, OUT = sys.argv[1:4]
os.makedirs(OUT, exist_ok=True)
R = lambda a, b: list(range(a, b + 1))
INTERIOR = [122, 175, 177, 179, 181, 182, 183, 184, 185, 186, 187, 188, 189, 299, 300, 301, 316, 317, 318, 323, 324, 331, 339, 340, 416, 418, 421, 422, 425, 427, 428, 429]
NUM_CATS = [
    ('编号图 · 核心视角标准（431）', [431]),
    ('编号图 · 游戏画面与地图', [1, 2, 336, 430]),
    ('编号图 · 农舍与小型建筑', [176, 178, 180, 190]),
    ('编号图 · 镇上建筑', R(215, 227) + [417, 419, 420, 423, 424, 426]),
    ('编号图 · 农场建筑与物件', [330, 335, 337, 338, 341, 342]),
    ('编号图 · 室内', INTERIOR),
    ('编号图 · 人物头像', [327, 328, 329]),
    ('编号图 · 动物', R(111, 121) + R(123, 132) + [134, 355, 358]),
    ('编号图 · 树木与环境', [133] + R(135, 174) + R(228, 246)),
    ('编号图 · 作物与种子', R(3, 110) + R(373, 398)),
    ('编号图 · 物品与工具', R(191, 214) + [343, 344, 356, 357] + R(359, 372)),
]

def find(n):
    for e in ('png', 'webp', 'jpg', 'jpeg', 'gif'):
        p = os.path.join(NUM, f'{n}.{e}')
        if os.path.exists(p):
            return p

def save(src, name):
    im = Image.open(src)
    im = im.convert('RGBA') if im.mode in ('P', 'LA', 'RGBA') else im.convert('RGB')
    k = 1600 / max(im.size)
    if k < 1:
        im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    im.save(os.path.join(OUT, name), 'WEBP', quality=82, method=5)
    return name

cats = []
used = set()
for title, nums in NUM_CATS:
    items = []
    for n in nums:
        p = find(n)
        if p:
            items.append({'file': save(p, f'n{n}.webp'), 'label': f'图 {n}'})
            used.add(n)
    cats.append({'name': title, 'items': items})
rest = [n for n in range(1, 432) if n not in used and find(n)]
cats.append({'name': '编号图 · 资料表格（wiki 截图）', 'items': [{'file': save(find(n), f'n{n}.webp'), 'label': f'图 {n}'} for n in rest]})
order = ['画面风格', '房子', '农舍', '家具', '小镇', '居民', '牧场', '动物', '树木', '果树', '作物', '产品和资源', '工具', '工匠', '烹饪', '肥料']
dirs = sorted(os.listdir(CLS), key=lambda d: order.index(d) if d in order else 99)
for i, d in enumerate(dirs):
    p = os.path.join(CLS, d)
    if not os.path.isdir(p):
        continue
    items = []
    for j, f in enumerate(sorted(os.listdir(p))):
        if f.lower().rsplit('.', 1)[-1] not in ('png', 'webp', 'jpg', 'jpeg', 'gif'):
            continue
        items.append({'file': save(os.path.join(p, f), f'c{i:02d}-{j:03d}.webp'), 'label': f.rsplit('.', 1)[0]})
    cats.append({'name': f'分类 · {d}', 'items': items})
json.dump({'cats': cats}, open(os.path.join(OUT, 'manifest.json'), 'w'), ensure_ascii=False, indent=1)
print(sum(len(c['items']) for c in cats), 'images in', len(cats), 'categories')
