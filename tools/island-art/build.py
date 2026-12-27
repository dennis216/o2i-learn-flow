"""Build every sample-area sprite into one PNG sheet plus an atlas JSON.

Run: python3 tools/island-art/build.py
Output: src/assets/island-sample/sample.png and sample.json
"""
import json, os
import lib
from lib import Sheet
import terrain, nature, building, actors, interior

OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'src', 'assets', 'island-sample')
# One sheet per camera view (stage 1 comparison): sample-low/mid/high.
for view in ('low', 'mid', 'high'):
    lib.V = lib.VIEWS[view]
    sheet = Sheet(1024)
    for m in (terrain, nature, building, actors, interior):
        m.build(sheet)
    atlas = {}
    im = sheet.save(os.path.join(OUT, f'sample-{view}.png'), atlas)
    with open(os.path.join(OUT, f'sample-{view}.json'), 'w') as f:
        json.dump(atlas, f, separators=(',', ':'), sort_keys=True)
    print(view, im.size, len(atlas), 'sprites')
