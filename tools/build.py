# Builds dist/index.html: one file with planck.js, the game code and every picture inlined (works as a Claude artifact
# and on GitHub Pages). python3 tools/build.py
import base64, json, os, glob
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = lambda p: open(os.path.join(R, p), encoding='utf-8').read()
html = src('src/index.template.html')
sprites = {}
for f in sorted(glob.glob(os.path.join(R, 'assets', '**', '*.*'), recursive=True)):
    ext = f.rsplit('.', 1)[1].lower()
    if ext not in ('png', 'webp', 'jpg', 'jpeg'): continue
    rel = os.path.relpath(f, os.path.join(R, 'assets')).replace('\\', '/')
    name = os.path.splitext(rel)[0].replace('buttons/', 'btn_').replace('sprites/', '').replace('/', '_')
    mime = 'image/jpeg' if ext in ('jpg', 'jpeg') else 'image/' + ext
    sprites[name] = 'data:%s;base64,%s' % (mime, base64.b64encode(open(f, 'rb').read()).decode())
code = '\n'.join(src('src/' + n) for n in ['sim.js', 'levels.js', 'audio.js', 'art.js', 'game.js'])
code = code.replace("if (typeof module !== 'undefined') module.exports", "if (false) module.exports")
html = html.replace('/*SPRITES*/', 'window.TB_SPRITES=' + json.dumps(sprites) + ';')
html = html.replace('/*PLANCK*/', src('node_modules/planck/dist/planck.min.js').replace('</script', '<\\/script'))
html = html.replace('/*GAME*/', code)
os.makedirs(os.path.join(R, 'dist'), exist_ok=True)
open(os.path.join(R, 'dist', 'index.html'), 'w', encoding='utf-8').write(html)
print('dist/index.html', len(html) // 1024, 'KB,', len(sprites), 'pictures')
open(os.path.join(R, 'index.html'), 'w', encoding='utf-8').write(html)  # GitHub Pages serves the root copy
