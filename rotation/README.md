# Вращение: long-form explainer (Russian)

A 16½-minute video (1920×1080, 30 fps) built in code on top of the narration `audio/narration.mp3`
(script: `script_ru.txt`). Every animation is triggered by the moment its word is spoken.

## How the timing works
1. `data/words.json`: word-level timings from Whisper (faster-whisper, small model, Russian).
2. `src/cueList.js`: for each section, a list of cue phrases as spoken ("Посмотрите на таблицу", …).
3. `npm run cues` (`scripts/cues.mjs`): finds each phrase in the timings → `data/cues.json`.
4. `src/sec00.js` …: each section draws itself from those cue times.

## Run it
1. Node.js 20+ and FFmpeg. `npm install`, then `npx playwright install chromium`.
2. Put the narration at `audio/narration.mp3`.
3. `npm run dev` previews with sound (Space, ←/→, H). `npm run stills` / `npm run render`.

Status: test build of section 00 («Карта»). Output → `output/rotation_00.mp4`.
