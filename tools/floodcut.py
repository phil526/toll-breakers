# Cut sheet cells by flooding the cream background in from the cell edges (stops at the ink outline), for pale characters
# like Puff whose fur is close to the cream. python3 tools/floodcut.py sheet.jpg out_dir name=@x0,y0,x1,y1 ... [--t=26] [--close=2]
import sys, numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage
src, out = sys.argv[1], sys.argv[2]; T = 26; CL = 2
for a in sys.argv[3:]:
    if a.startswith('--t='): T = float(a[4:])
    if a.startswith('--close='): CL = int(a[8:])
im = np.asarray(Image.open(src).convert('RGB')).astype(int)
for a in sys.argv[3:]:
    if a.startswith('--'): continue
    name, box = a.split('=@'); x0, y0, x1, y1 = map(int, box.split(','))
    c = im[y0:y1, x0:x1]; bg = np.median(np.concatenate([c[0], c[-1], c[:, 0], c[:, -1]]), axis=0)
    d = np.sqrt(((c - bg) ** 2).sum(-1)); fgish = d > T
    if CL: fgish = ndimage.binary_closing(fgish, iterations=CL) | fgish
    lab, n = ndimage.label(~fgish); edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    bgm = np.isin(lab, list(edge)); fg = ~bgm
    fg &= ~(ndimage.binary_dilation(bgm, iterations=4) & (d < 45)) # trim the cream fringe left by closing the gaps
    lab2, n2 = ndimage.label(fg); sizes = ndimage.sum(fg, lab2, range(1, n2 + 1)); keep = np.zeros_like(fg)
    for i, s in enumerate(sizes):
        if s > 60: keep |= lab2 == i + 1
    al = ndimage.binary_erosion(keep, iterations=1) * 255; al = np.asarray(Image.fromarray(al.astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.7)))
    ys, xs = np.where(keep); 
    if not len(ys): continue
    rgba = np.dstack([c, al]).astype(np.uint8)[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    Image.fromarray(rgba, 'RGBA').save('%s/%s.webp' % (out, name), quality=90); print('saved', name)
