# Save several cut.py pieces merged into one sprite (e.g. a dizzy pose and its ring of stars).
#   name=@x0,y0,x1,y1 takes every piece whose centre lies in that rectangle
#   python3 tools/cutgroup.py sheet.jpg out_dir name=1+2+3 ... [--h=256]
import sys, numpy as np
from PIL import Image, ImageFilter
sys.path.insert(0, __file__.rsplit('/', 1)[0])
from cut import mask_of, boxes
src, out = sys.argv[1], sys.argv[2]; H = None
for a in sys.argv[3:]:
    if a.startswith('--h='): H = int(a[4:])
im = Image.open(src).convert('RGB'); fg, d, bg = mask_of(im); bx, lab = boxes(fg)
rgba = np.asarray(im.convert('RGBA')).copy()
for a in sys.argv[3:]:
    if a.startswith('--'): continue
    name, ids = a.split('=')
    if ids.startswith('@'): # every piece whose centre is inside the rectangle x0,y0,x1,y1
        r = [int(v) for v in ids[1:].split(',')]; sel = [b for b in bx if r[0] <= (b[0] + b[2]) / 2 <= r[2] and r[1] <= (b[1] + b[3]) / 2 <= r[3]]
    else: sel = [bx[int(k)] for k in ids.split('+')]
    x0 = min(b[0] for b in sel); y0 = min(b[1] for b in sel); x1 = max(b[2] for b in sel); y1 = max(b[3] for b in sel)
    m = np.isin(lab[y0:y1, x0:x1], [b[4] for b in sel]) & fg[y0:y1, x0:x1]
    al = Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.7))
    piece = Image.fromarray(rgba[y0:y1, x0:x1]); piece.putalpha(al)
    can = Image.new('RGBA', (piece.width + 4, piece.height + 4), (0, 0, 0, 0)); can.paste(piece, (2, 2))
    if H and can.height > H: can = can.resize((round(can.width * H / can.height), H), Image.LANCZOS)
    can.save('%s/%s.webp' % (out, name), quality=90); print('saved', name, can.size)
