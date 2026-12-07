# v4.8: cut a 4x3 hero pose sheet (stitched 1368x912) into hero_<h>_<pose>.webp at the same pixel scale as the hero's
# standing sprite (cell 1 = the calm blink pose is matched to hero_<h>_idle_0 or hero_<h>). python3 tools/posecut.py sheet.jpg hero
import sys, os, subprocess, tempfile
from PIL import Image
sheet, h = sys.argv[1], sys.argv[2]
POSES = ['blink', 'fidget_0', 'fidget_1', 'look', 'wince', 'launch', 'flat', 'daze', 'shake', 'dance_0', 'dance_1', 'droop']
tmp = tempfile.mkdtemp(); args = []
for i, n in enumerate(POSES):
    c, r = i % 4, i // 4; args.append('%s=@%d,%d,%d,%d' % (n, c * 342, r * 304, c * 342 + 342, r * 304 + 304))
tool = '/floodcut.py' if '--flood' in sys.argv else '/cutgroup.py'
subprocess.run(['python3', os.path.dirname(__file__) + tool, sheet, tmp] + args + [a for a in sys.argv[3:] if a.startswith('--t=') or a.startswith('--close=')], check=True, capture_output=True)
def ld(n):
    for d in ['assets/ext', 'assets/sprites']:
        p = '%s/%s.webp' % (d, n)
        if os.path.exists(p): return Image.open(p)
ref = ld('hero_%s_idle_0' % h) or ld('hero_' + h)
bl = Image.open(tmp + '/blink.webp'); k = ref.height / bl.height
for n in POSES:
    im = Image.open('%s/%s.webp' % (tmp, n)).convert('RGBA'); im = im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS)
    im.save('assets/ext/hero_%s_%s.webp' % (h, n), quality=88)
print(h, 'scale', round(k, 3), 'ref', ref.size)
