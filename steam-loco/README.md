# How a Steam Locomotive Works: 40 s voxel Short

A vertical (1080×1920, 60 fps) 3D voxel animation built with Three.js. The 3D is rendered at 360×640 and upscaled ×3 with nearest-neighbour filtering, which gives the crisp pixel look. Every frame is a pure function of time, so a render always produces identical output.

## Files
| File | What it does |
|---|---|
| `src/timelineConfig.js` | **Every timing in one place**: beats, cues, label windows, speed profile, camera keys, safe zone. Edit this one to match your voiceover. |
| `src/mechanics.js` | One crank angle `theta(t)` drives the piston, crosshead, connecting rod, wheels, slide valve and exhaust beats (exact slider-crank geometry, D-valve with lap and lead). |
| `src/locomotive.js` | The voxel 0-6-0 tank engine, its 4 exploded assemblies, the cutaways, and the steam, fire and smoke voxels. |
| `src/scene.js` | Low-res renderer, landscape, camera path, and nearest-neighbour upscale. |
| `src/labels.js` | Pixel-font labels (kept inside the Shorts safe zone) and the preview HUD. |
| `src/export.js` + `scripts/render.mjs` | Deterministic frame export to `output/frames/`. |
| `scripts/encode.mjs` | FFmpeg mux into the MP4: voice + machine sounds, ducked and normalised to about −14 LUFS. |
| `scripts/sfx.mjs` | Generates every machine sound in code (chuffs, clanks, hiss, fire, whistle) → `audio/sfx.wav`, timed from the same crank angle. |
| `src/captions.js` | Word-by-word burned-in captions with word times (edit to retime). |

## Setup (once)
1. Install **Node.js 20 or newer** from nodejs.org (LTS).
2. Install **FFmpeg**. On Windows: `winget install Gyan.FFmpeg`. On macOS: `brew install ffmpeg`.
3. In this folder, run:
   ```
   npm install
   npx playwright install chromium
   ```

## Preview with your voiceover
1. Put your narration at `audio/narration.mp3` (or `.wav`). If it's missing, the preview runs muted.
2. Run `npm run dev`. It opens http://localhost:5173.
3. Controls:
   - **Space**: play/pause (the audio is the master clock).
   - **H**: show/hide the HUD (timecode, frame, beat, active cues, safe zone).
   - **← / →**: seek ±1 s. **Shift + ← / →**: seek ±1 frame.
   - **1–5**: jump to a beat. **L**: loop on/off.
4. Find the time where a word lands, edit `src/timelineConfig.js`, and the page reloads instantly.

## Render the final video
```
npm run stills    # optional: quick check frames → output/stills/
npm run render    # 2400 PNGs → output/frames/, then encodes automatically
```
The result is `output/steam_locomotive_1080x1920_60fps.mp4`. The exact FFmpeg command is saved in `output/ffmpeg_command.txt`.

- If you change only the audio, run `npm run encode` to re-mux without re-rendering.
- To re-render part of the video: `node scripts/render.mjs --from 900 --to 1500 --no-encode`, then `npm run encode`.
- The HUD is never drawn in renders.

## Loop
The cruise speed is solved automatically, so that 40 s is a whole number of wheel turns and a whole number of scenery periods. Frame 2400 is therefore identical to frame 0, and the video loops seamlessly.
