# Crop a captured ChatGPT picture out of the cream overlay margin. python3 tools/grab.py shot.jpg keep.jpg [game.jpg width]
import sys, numpy as np
from PIL import Image
im = Image.open(sys.argv[1]).convert('RGB'); a = np.asarray(im).astype(int)
col = a.std(axis=0).mean(axis=1); xs = np.where(col > 12)[0]; row = a.std(axis=1).mean(axis=1); ys = np.where(row > 12)[0]
c = im.crop((xs[0], ys[0], xs[-1] + 1, ys[-1] + 1)); c.save(sys.argv[2], quality=93); print('picture', c.size)
if len(sys.argv) > 3: w = int(sys.argv[4]); c.resize((w, round(c.height * w / c.width)), Image.LANCZOS).save(sys.argv[3], quality=86)
