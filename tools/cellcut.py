# Cut a ChatGPT grid sheet (cream background) into cells: keeps every blob >= minarea inside a cell.
#   python3 tools/cellcut.py sheet.jpg out_dir "x0,x1,..." "y0,y1,..." name_r0c0,name_r0c1,... [--tol=34] [--h=REF] [--puff]
# names: row-major, '-' skips a cell. --match=dir: rescale each piece to the height of dir/<name with suffix stripped> (see --strip)
import sys, os, numpy as np
sys.path.insert(0, os.path.dirname(__file__))
from PIL import Image
from scipy import ndimage
from cut import mask_of
src, out, xs, ys, names = sys.argv[1:6]
xs = [int(v) for v in xs.split(',')]; ys = [int(v) for v in ys.split(',')]; names = names.split(',')
opt = dict(a[2:].split('=', 1) for a in sys.argv[6:] if a.startswith('--') and '=' in a)
im = Image.open(src).convert('RGB'); rgba = np.asarray(im.convert('RGBA'))
fgA, _, _ = mask_of(im, int(opt.get('tol', 34))); fgB, _, _ = mask_of(im, 14)
soft_cols = [int(v) for v in opt.get('softcols', '').split(',') if v != '']
nc = len(xs) - 1; minarea = int(opt.get('min', 30))
for i, n in enumerate(names):
    if n == '-': continue
    r, c = divmod(i, nc); x0, x1, y0, y1 = xs[c], xs[c + 1], ys[r], ys[r + 1]
    m = (fgB if c in soft_cols else fgA)[y0:y1, x0:x1]
    lab, k = ndimage.label(m); sizes = ndimage.sum(m, lab, range(1, k + 1))
    keep = np.zeros_like(m)
    for j in range(1, k + 1):
        if sizes[j - 1] >= minarea: keep |= lab == j
    yy, xx = np.where(keep)
    a = rgba[y0:y1, x0:x1].copy(); al = np.zeros(keep.shape, np.uint8); al[keep] = 255
    soft = ndimage.uniform_filter(al.astype(float), 3); a[..., 3] = np.minimum(al, soft * 1.6).astype(np.uint8)
    p = Image.fromarray(a[yy.min():yy.max() + 1, xx.min():xx.max() + 1])
    if 'scale' in opt: s = float(opt['scale']); p = p.resize((max(1, round(p.width * s)), max(1, round(p.height * s))), Image.LANCZOS)
    p.save(os.path.join(out, n + '.webp'), quality=88); print(n, p.size)
