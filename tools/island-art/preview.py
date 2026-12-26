import sys, json
from lib import Sheet
import terrain, nature, building, actors
from PIL import Image
sh = Sheet(512); atlas = {}
mods = {'terrain': terrain, 'nature': nature, 'building': building, 'actors': actors}
for m in sys.argv[1].split(','): mods[m].build(sh)
im = sh.save('/tmp/claude-0/s/526202333749/scratchpad/shots/prev.png', atlas)
bg = Image.new('RGBA', im.size, (120, 170, 80, 255)); bg.alpha_composite(im)
bg.resize((im.width * 4, im.height * 4), Image.NEAREST).save('/tmp/claude-0/s/526202333749/scratchpad/shots/prev4.png')
print(im.size)
