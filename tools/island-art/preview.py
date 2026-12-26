import json, os, sys, tempfile
from lib import Sheet
import terrain, nature, building, actors
from PIL import Image
sh = Sheet(512); atlas = {}
mods = {'terrain': terrain, 'nature': nature, 'building': building, 'actors': actors}
for m in sys.argv[1].split(','): mods[m].build(sh)
im = sh.save(os.path.join(tempfile.gettempdir(), 'prev.png'), atlas)
bg = Image.new('RGBA', im.size, (120, 170, 80, 255)); bg.alpha_composite(im)
bg.resize((im.width * 4, im.height * 4), Image.NEAREST).save(os.path.join(tempfile.gettempdir(), 'prev4.png'))
print(im.size)
