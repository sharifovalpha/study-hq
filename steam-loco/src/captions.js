// Burned-in word-by-word captions, synced to audio/narration.mp3.
// Each chunk is shown as one line; the word being spoken turns gold.
// Format: [word, start, end] in seconds. Times come from Whisper word timestamps,
// snapped to the pauses in the recording. Edit freely to retime.
export const CAPTIONS = {
  enabled: true,
  y: 1262,        // top of the caption line (output pixels, inside the Shorts safe zone)
  scale: 7,       // pixel-font scale (7 → 42 px per letter)
  color: '#ffffff',
  active: '#ffd36e',
};

export const CAPTION_CHUNKS = [
  // Beat 1
  [['HOW', 0.33, 0.52], ['DOES', 0.52, 0.68], ['A', 0.68, 0.82], ['PILE', 0.82, 1.08]],
  [['OF', 1.08, 1.22], ['BURNING', 1.22, 1.5], ['COAL', 1.5, 1.82]],
  [['PUSH', 1.82, 2.12], ['HUNDREDS', 2.12, 2.54]],
  [['OF', 2.54, 2.82], ['TONS', 2.82, 3.12], ['OF', 3.12, 3.34], ['STEEL', 3.34, 3.56]],
  [['DOWN', 3.56, 3.84], ['THE', 3.84, 4.0], ['TRACKS?', 4.0, 4.54]],
  // Beat 2
  [['INSIDE', 5.02, 5.22], ['THE', 5.22, 5.52], ['BOILER,', 5.52, 5.9]],
  [['A', 6.2, 6.32], ['ROARING', 6.32, 6.48], ['FIRE', 6.48, 6.78]],
  [['HEATS', 6.78, 7.12], ['TUBES', 7.12, 7.44]],
  [['SURROUNDED', 7.44, 7.96]],
  [['BY', 7.96, 8.36], ['WATER,', 8.36, 8.88]],
  [['TURNING', 9.27, 9.52], ['IT', 9.52, 9.72], ['INTO', 9.72, 9.92]],
  [['A', 9.92, 10.1], ['HIGH-PRESSURE', 10.1, 10.7]],
  [['STEAM', 10.7, 11.02], ['TRAPPED', 11.02, 11.4]],
  [['AT', 11.4, 11.68], ['THE', 11.68, 11.84], ['TOP.', 11.84, 12.12]],
  // Beat 3
  [['RIP', 12.75, 12.9], ['THE', 12.9, 13.14], ['ENGINE', 13.14, 13.36]],
  [['APART', 13.36, 13.74], ['AND', 13.74, 14.04]],
  [['FOUR', 14.04, 14.32], ['PARTS', 14.32, 14.78]],
  [['DO', 14.78, 15.02], ['THE', 15.02, 15.14], ['WORK.', 15.14, 15.46]],
  [['THE', 15.93, 16.02], ['BOILER', 16.02, 16.3]],
  [['MAKES', 16.3, 16.62], ['THE', 16.62, 16.86], ['STEAM,', 16.86, 17.2]],
  [['THE', 17.58, 17.66], ['VALVE', 17.66, 18.0]],
  [['TIMES', 18.0, 18.42], ['IT,', 18.42, 18.7]],
  [['THE', 19.1, 19.2], ['PISTON', 19.2, 19.58]],
  [['CATCHES', 19.58, 20.06], ['THE', 20.06, 20.34], ['PUSH', 20.34, 20.76]],
  [['AND', 21.21, 21.3], ['THE', 21.3, 21.46], ['RODS', 21.46, 21.9]],
  [['TURN', 22.3, 22.5], ['THE', 22.5, 22.68], ['WHEELS.', 22.68, 23.36]],
  // Beat 4
  [['BACK', 23.75, 24.0], ['TOGETHER,', 24.0, 24.46]],
  [['PRESSURIZED', 24.79, 25.58], ['STEAM', 25.58, 25.84]],
  [['SLAMS', 25.84, 26.36], ['THE', 26.36, 26.62], ['PISTON', 26.62, 26.98]],
  [['BACK', 26.98, 27.42], ['AND', 27.42, 27.58], ['FORTH,', 27.58, 27.96]],
  [['CONVERTING', 28.34, 28.74]],
  [['STRAIGHT-LINE', 28.74, 29.56], ['FORCE', 29.56, 29.86]],
  [['INTO', 29.86, 30.18], ['RAW', 30.18, 30.58]],
  [['ROTATIONAL', 30.58, 31.36], ['TORQUE.', 31.36, 31.96]],
  // Beat 5
  [['FIRE,', 32.29, 32.86]],
  [['PRESSURE,', 33.19, 33.7]],
  [['PUSH,', 33.97, 34.4]],
  [['ROTATION.', 34.56, 35.29]],
  [['ALL', 36.35, 37.18], ['IN', 37.18, 37.38], ['ONE', 37.38, 37.56]],
  [['MECHANICAL', 37.56, 38.18], ['LOOP.', 38.18, 38.62]],
];
