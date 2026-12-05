# Cut a ChatGPT grid of animation frames: every frame in a row gets the SAME crop box (union), so the loop does not jitter,
# (--shrink=0.72 --q=82 stores it smaller; the game scales new foe poses back up by FOE_POSE_K)
# then the row is rescaled so that one anchor frame matches a reference sprite's width or height.
#   python3 tools/rowcut.py sheet.jpg out_dir "x0,x1,.." "y0,y1,.." rowname1,rowname2,.. framenames(comma, use {r}) --ref=assets/sprites/foe_{r}_n.webp --anchor=3 --by=width [--union=0,1,2,3]
import sys, os, numpy as np
sys.path.insert(0, os.path.dirname(__file__))
from PIL import Image
from scipy import ndimage
from cut import mask_of
src, out, xs, ys, rows, frames = sys.argv[1:7]
opt = dict(a[2:].split('=', 1) for a in sys.argv[7:] if a.startswith('--'))
xs = [int(v) for v in xs.split(',')]; ys = [int(v) for v in ys.split(',')]; rows = rows.split(','); frames = frames.split(',')
im = Image.open(src).convert('RGB'); rgba = np.asarray(im.convert('RGBA')); fg, _, _ = mask_of(im, int(opt.get('tol', 34)))
union = [int(v) for v in opt.get('union', ','.join(str(i) for i in range(len(frames)))).split(',')]
anchor = int(opt.get('anchor', 0)); by = opt.get('by', 'width')
for r, rn in enumerate(rows):
    if rn == '-': continue
    cells = []
    for c in range(len(frames)):
        x0, x1, y0, y1 = xs[c], xs[c + 1], ys[r], ys[r + 1]
        m = fg[y0:y1, x0:x1]; lab, k = ndimage.label(m); sizes = ndimage.sum(m, lab, range(1, k + 1))
        keep = np.zeros_like(m)
        for j in range(1, k + 1):
            if sizes[j - 1] >= 30: keep |= lab == j
        a = rgba[y0:y1, x0:x1].copy(); al = np.zeros(keep.shape, np.uint8); al[keep] = 255
        soft = ndimage.uniform_filter(al.astype(float), 3); a[..., 3] = np.minimum(al, soft * 1.6).astype(np.uint8)
        yy, xx = np.where(keep); cells.append((a, [yy.min(), yy.max() + 1, xx.min(), xx.max() + 1]))
    ub = None
    for c in union:
        b = cells[c][1]; ub = b if ub is None else [min(ub[0], b[0]), max(ub[1], b[1]), min(ub[2], b[2]), max(ub[3], b[3])]
    ab = cells[anchor][1]; ref = Image.open(opt['ref'].replace('{r}', rn))
    f = (ref.width / (ab[3] - ab[2])) if by == 'width' else (ref.height / (ab[1] - ab[0]))
    for c, fn in enumerate(frames):
        if fn == '-': continue
        a, b = cells[c]; bb = ub if c in union else b
        p = Image.fromarray(a[bb[0]:bb[1], bb[2]:bb[3]]); sh = float(opt.get('shrink', 1)); p = p.resize((max(1, round(p.width * f * sh)), max(1, round(p.height * f * sh))), Image.LANCZOS)
        p.save(os.path.join(out, fn.replace('{r}', rn) + '.webp'), quality=int(opt.get('q', 88)))
    print(rn, 'scale', round(f, 2), 'union', ub)
