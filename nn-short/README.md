# Neural networks Short: 11 ideas, music + sound effects

A 60 s vertical video (1080×1920, 60 fps) cut to the beat of "Inspiring Cinematic Ambient" (Clavier-Music, Pixabay). Every number on screen is computed: `scripts/compute.py` trains the real network and builds the real loss surface.

## Files
| File | What it does |
|---|---|
| `src/config.js` | **Edit this one**: song start, beat grid, scene cuts, titles, equations, colours, optional watermark (`HANDLE`). |
| `scripts/compute.py` | numpy: the neuron, line-fit loss surface and gradient-descent paths, and a 2-16-16-1 network trained on two spirals → `data/nn.json`. |
| `scripts/equations.mjs` | MathJax typesets the equations into `public/eq/*.svg`. |
| `src/stage.js` | The 3D stage: each 2D layer (picture, equation + caption, title) is a plane in a star field; the camera follows `SHOTS` in the config, whips between scenes (with motion blur), punches on each beat, and bloom adds glow. |
| `scripts/sfx.mjs` | Every sound effect, synthesised in code and timed from the config → `audio/sfx.wav`. |
| `src/scenes.js` | The hook + 11 scenes. `src/common.js` has the shared drawing, `src/frame.js` puts a frame together. |
| `scripts/render.mjs` | Deterministic frame export (Playwright) → `output/frames/`; `--stills`, `--cover`. |
| `scripts/encode.mjs` | Builds the sound effects, trims the song, mixes both, normalises, muxes → `output/nn_short_1080x1920_60fps.mp4`. |

## Run it
1. Install Node.js 20+, Python 3 with numpy, and FFmpeg.
2. `npm install`, then `npx playwright install chromium`.
3. Put the song at `public/audio/music.mp3` (it isn't committed).
4. `npm run dev` previews with music (Space play, ←/→ seek, 1–9/0/- jump to a scene, H HUD).
5. `npm run render` renders 3600 frames and encodes. `npm run cover` makes `output/cover.png`.

If you change the maths, run `npm run data` and `npm run eq` first.
