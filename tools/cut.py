# Cut pieces out of a ChatGPT sheet drawn on a plain cream background.
#   python3 tools/cut.py sheet.jpg list                 -> prints numbered boxes (and writes /tmp/cut_preview.png)
#   python3 tools/cut.py sheet.jpg save out_dir n=name ... [--h=256]  -> saves the numbered pieces as transparent webp
import sys, numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage

def mask_of(im, tol=34):
    a = np.asarray(im.convert('RGB')).astype(int)
    h, w, _ = a.shape
    # background colour = median of the border
    border = np.concatenate([a[0], a[-1], a[:, 0], a[:, -1]])
    bg = np.median(border, axis=0)
    d = np.sqrt(((a - bg) ** 2).sum(2))
    near = d < tol
    # background = near-bg pixels connected to the border
    lab, n = ndimage.label(near)
    edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    bgm = np.isin(lab, list(edge))
    fg = ~bgm
    fg = ndimage.binary_opening(fg, iterations=1)
    fg = ndimage.binary_fill_holes(fg)
    return fg, d, bg

def boxes(fg, min_area=400):
    lab, n = ndimage.label(ndimage.binary_dilation(fg, iterations=3))
    out = []
    for i, sl in enumerate(ndimage.find_objects(lab)):
        if sl is None: continue
        area = (lab[sl] == i + 1).sum()
        if area < min_area: continue
        out.append((sl[1].start, sl[0].start, sl[1].stop, sl[0].stop, i + 1))
    out.sort(key=lambda b: (round(b[1] / 60), b[0]))
    return out, lab

if __name__ == '__main__':
    src, cmd = sys.argv[1], sys.argv[2]
    im = Image.open(src).convert('RGB')
    tol = 34
    for a in sys.argv[3:]:
        if a.startswith('--tol='): tol = int(a[6:])
    fg, d, bg = mask_of(im, tol)
    bx, lab = boxes(fg)
    if cmd == 'list':
        pv = im.copy(); dr = ImageDraw.Draw(pv)
        for k, b in enumerate(bx):
            dr.rectangle(b[:4], outline=(255, 0, 0), width=2); dr.text((b[0] + 3, b[1] + 3), str(k), fill=(255, 0, 0))
            print(k, b[:4], 'w', b[2] - b[0], 'h', b[3] - b[1])
        pv.save('/tmp/cut_preview.png')
    elif cmd == 'save':
        out = sys.argv[3]; H = None
        for a in sys.argv[4:]:
            if a.startswith('--h='): H = int(a[4:])
        rgba = np.asarray(im.convert('RGBA')).copy()
        for a in sys.argv[4:]:
            if '=' not in a or a.startswith('--'): continue
            k, name = a.split('='); b = bx[int(k)]
            x0, y0, x1, y1, li = b
            m = (lab[y0:y1, x0:x1] == li) & fg[y0:y1, x0:x1]
            # soft edge: fade pixels that are close to the background colour at the rim
            alpha = (m * 255).astype(np.uint8)
            al = Image.fromarray(alpha).filter(ImageFilter.GaussianBlur(0.7))
            piece = Image.fromarray(rgba[y0:y1, x0:x1]); piece.putalpha(al)
            pad = 2; can = Image.new('RGBA', (piece.width + pad * 2, piece.height + pad * 2), (0, 0, 0, 0)); can.paste(piece, (pad, pad))
            if H and can.height > H: can = can.resize((round(can.width * H / can.height), H), Image.LANCZOS)
            can.save('%s/%s.webp' % (out, name), quality=90)
            print('saved', name, can.size)
