import sys, os, glob
from PIL import Image
h = sys.argv[1]; P = ['blink', 'fidget_0', 'fidget_1', 'look', 'wince', 'launch', 'flat', 'daze', 'shake', 'dance_0', 'dance_1', 'droop']
def ld(n):
    for d in ['assets/ext', 'assets/sprites']:
        p = '%s/%s.webp' % (d, n)
        if os.path.exists(p): return Image.open(p).convert('RGBA')
ims = [ld('hero_%s_%s' % (h, p)) for p in P] + [ld('hero_%s_idle_0' % h) or ld('hero_' + h)]
H = max(i.height for i in ims); o = Image.new('RGBA', (sum(i.width for i in ims) + 8 * len(ims), H + 4), (40, 90, 60, 255)); x = 0
for i in ims: o.alpha_composite(i, (x, H - i.height)); x += i.width + 8
o.save('/tmp/prev_%s.png' % h); print(o.size)
