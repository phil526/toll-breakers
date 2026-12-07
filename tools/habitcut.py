# v4.8: cut the 4x3 boss habit sheet (stitched 1368x912) into foe_<boss>_habit_0/1.webp, scaled so habit_0 is
# FOE_POSE_K (0.72) x the boss's foe_<t>_n height. python3 tools/habitcut.py sheet.jpg [--flood ...]
import sys, os, subprocess, tempfile
from PIL import Image
sheet = sys.argv[1]
BOSS = ['tollmaw', 'frostqueen', 'boghag', 'tinker', 'kite', 'tollking']
tmp = tempfile.mkdtemp(); args = []
for i in range(12):
    c, r = i % 4, i // 4; args.append('%s_%d=@%d,%d,%d,%d' % (BOSS[i // 2], i % 2, c * 342, r * 304, c * 342 + 342, r * 304 + 304))
tool = '/floodcut.py' if '--flood' in sys.argv else '/cutgroup.py'
subprocess.run(['python3', os.path.dirname(__file__) + tool, sheet, tmp] + args + [a for a in sys.argv[2:] if a.startswith('--t=') or a.startswith('--close=')], check=True, capture_output=True)
for b in BOSS:
    ref = Image.open(next(q for q in ['assets/ext/foe_%s_n.webp' % b, 'assets/sprites/foe_%s_n.webp' % b] if os.path.exists(q)))
    h0 = Image.open('%s/%s_0.webp' % (tmp, b)); k = 0.72 * ref.height / h0.height
    for j in range(2):
        im = Image.open('%s/%s_%d.webp' % (tmp, b, j)).convert('RGBA')
        im = im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS)
        im.save('assets/ext/foe_%s_habit_%d.webp' % (b, j), quality=88)
    # facing: mirror after cutting (tools note): tollmaw, frostqueen, boghag, tollking both cells, tinker cell 1 were painted facing right
    print(b, 'k', round(k, 3), 'ref', ref.size)
