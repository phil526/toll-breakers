# Toll Breakers

A 2D slingshot physics game in a 1990s hand-drawn animated film look. The trolls have built toll forts on every bridge of the River Wend; fling the hedge folk (Bristle, Cobble, Puff and Wick) to knock them down, bridge by bridge downstream.

- Play: https://phil526.github.io/toll-breakers/ or open `index.html` (one self-contained file; the build writes it and `dist/index.html`).
- Controls: drag back on the sling and let go (touch or mouse); tap or click in flight for the hero's power. Keyboard: arrows aim, Space flings / power, Z look at the fort, R restart, P or Esc pause, M mute. Controller (also Edge on Xbox): stick or D-pad aims, A flings / power, Y look, X restart, B or Menu pause.
- Source: `src/` (sim.js physics with planck.js, levels.js, audio.js, art.js, game.js). Build with `python3 tools/build.py` (needs `npm install` for planck). `node tools/proof.js` checks every bridge stands on its own and a bot can clear it.
- Art: drawn in ChatGPT from concept sheets, cut out with `tools/cut.py`; touch buttons are Blender renders.
