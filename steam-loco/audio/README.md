# Narration audio

Put your voiceover here as **`narration.mp3`** (or `narration.wav`).

- Start talking at 0.0 s. The video is exactly 40.0 s; shorter audio is padded with silence and longer audio is cut.
- `npm run dev` plays it in sync with the preview, and the timeline follows the audio clock.
- `npm run render` / `npm run encode` mux it into the MP4 automatically.
- To move an animation to match a word, edit the times in `src/timelineConfig.js`.

If the file is missing, everything still works and the preview is just muted.
