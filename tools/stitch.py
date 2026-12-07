# stitch two 1368-wide ChatGPT tiles (offsets 0 and 912-H) into 1368x912. python3 tools/stitch.py a.jpg b.jpg out.jpg
import sys
from PIL import Image
a = Image.open(sys.argv[1]).convert('RGB'); b = Image.open(sys.argv[2]).convert('RGB'); H = a.height; off = 912 - H
o = Image.new('RGB', (1368, 912)); o.paste(a.crop((0, 0, 1368, 600)), (0, 0)); o.paste(b.crop((0, 600 - off, 1368, H)), (0, 600)); o.save(sys.argv[3], quality=95)
