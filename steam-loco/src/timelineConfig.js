// ============================================================================
//  TIMELINE CONFIG: the ONE file to edit when syncing to your voiceover.
//  Every value below is in SECONDS on the 0–40 s timeline.
//  Ranges are written [start, end]: the effect eases in between those times.
//  Tip: run `npm run dev`, turn the HUD on (H key), scrub to a word in your
//  narration, read the timecode, and paste it here. The page hot-reloads.
// ============================================================================

export const VIDEO = {
  width: 1080,
  height: 1920,
  fps: 60,
  duration: 40.0,
  pixelScale: 3, // 3D is rendered at 360×640, then upscaled ×3 with nearest-neighbour
};

// The 5 voiceover beats (the HUD shows these names).
// Synced to audio/narration (Steam_Engine.m4a, 39.0 s). Word times came from Whisper
// and pause detection; the narration line for each beat is in the comment.
export const BEATS = [
  { id: 'hook',     name: 'HOOK & MOTION',        start: 0.0,  end: 4.9 },  // "How does a pile of burning coal…"
  { id: 'steam',    name: 'FIRE TO STEAM',        start: 4.9,  end: 12.5 }, // "Inside the boiler, roaring fire…"
  { id: 'exploded', name: 'EXPLODED VIEW',        start: 12.5, end: 23.7 }, // "Rip the engine apart…"
  { id: 'power',    name: 'DOUBLE-ACTING STROKE', start: 23.7, end: 32.2 }, // "Back together, pressurized steam…"
  { id: 'payoff',   name: 'FULL SPEED',           start: 32.2, end: 40.0 }, // "Fire, pressure, push, rotation…"
];

// Individual animation cues.
export const CUES = {
  // ---- Beat 2: fire → pressurised steam -----------------------------------
  boilerPeelOpen:  [4.9, 6.4],   // "Inside the boiler" (5.0): the shell peels away
  fireFlare:       [6.2, 7.0],   // "roaring fire" (6.3)
  hotGasFlow:      [6.7, 7.5],   // "heats tubes" (6.8)
  boiling:         [9.1, 10.0],  // "turning it into" (9.2)
  domeFill:        [10.1, 11.9], // "high-pressure steam trapped at the top" (10.1–11.9)
  boilerPeelClose: [12.0, 12.7], // shell voxels fly back

  // ---- Beat 3: exploded view ----------------------------------------------
  hover:           [12.5, 13.3], // "Rip the engine apart" (12.6)
  explode:         [12.6, 13.8],
  valvePeelOpen:   [17.0, 17.6], // just before "the valve times it" (17.6)
  cylPeelOpen:     [18.5, 19.1], // just before "the piston" (19.1)

  // ---- Beat 4: reassembly + power stroke ----------------------------------
  reassemble:      [23.75, 24.45], // "Back together" (23.75)
  land:            [24.1, 24.8],

  // ---- Beat 5: payoff -----------------------------------------------------
  valveCylPeelClose: [31.4, 32.2], // close up before the pull-back
  whistle:         [38.7, 39.85],  // steam whistle after "…mechanical loop."
};

// Mechanical labels. Each one is shown ONLY inside its window.
// `assembly` is the part that glows; `color` is the label frame colour.
export const LABELS = [
  { id: 'boiler',   text: 'FIREBOX & BOILER',  start: 15.86, end: 17.55, assembly: 'boiler',   color: '#ff9a2a' }, // "the boiler makes the steam"
  { id: 'valve',    text: 'VALVE CHEST',       start: 17.58, end: 19.05, assembly: 'valve',    color: '#e8fbff' }, // "the valve times it"
  { id: 'cylinder', text: 'CYLINDER & PISTON', start: 19.1,  end: 21.15, assembly: 'cylinder', color: '#f3cf6e' }, // "the piston catches the push"
  { id: 'wheels',   text: 'RODS & WHEELS',     start: 21.2,  end: 23.5,  assembly: 'wheels',   color: '#ff6a55' }, // "and the rods turn the wheels"
];

// Quick glows with NO text: one assembly flashes on each spoken word.
export const PULSES = [
  { t: 32.29, assembly: 'boiler' },   // "Fire"
  { t: 33.19, assembly: 'valve' },    // "pressure"
  { t: 33.97, assembly: 'cylinder' }, // "push"
  { t: 34.56, assembly: 'wheels' },   // "rotation"
];

// Driving-wheel speed in revolutions per second, eased between keys.
// 'cruise' is solved automatically (close to cruiseNominal) so that 0 s and 40 s
// land on the same crank angle AND the same scenery position, which makes the loop seamless.
// Keep rps > 0 everywhere.
export const SPEED = {
  cruiseNominal: 1.5,
  sceneryPeriodRevs: 5, // the scenery repeats every 5 wheel turns
  keys: [
    { t: 0.0,  rps: 'cruise' },
    { t: 4.8,  rps: 'cruise' },
    { t: 6.8,  rps: 0.9 },
    { t: 11.6, rps: 0.9 },
    { t: 13.6, rps: 0.25 },   // ≈ one piston stroke during "the piston catches the push"
    { t: 23.6, rps: 0.25 },
    { t: 25.0, rps: 0.5 },    // slow enough to read every stroke in the close-up
    { t: 31.6, rps: 0.5 },
    { t: 35.0, rps: 'cruise' },
    { t: 40.0, rps: 'cruise' },
  ],
};

// Camera keyframes (eased in-out between keys). Positions are in voxel units.
// The loco is ~80 voxels long, centred on x = 0, with its wheels on y = 0, and the
// visible side faces +z. Key 0 and the last key must match for a seamless loop.
const HERO = { pos: [112, 25, 80], target: [9, 16, 0], fov: 46 };
export const CAMERA = [
  { t: 0.0,  ...HERO },
  { t: 4.6,  ...HERO },
  { t: 6.8,  pos: [14, 30, 92],   target: [6, 21, 0],   fov: 46 }, // push into the cutaway
  { t: 11.9, pos: [8, 31, 86],    target: [7, 22, 0],   fov: 46 },
  { t: 12.6, pos: [14, 32, 92],   target: [7, 22, 0],   fov: 46 },
  { t: 14.2, pos: [112, 66, 112], target: [8, 33, 8],   fov: 46 }, // exploded showcase (front 3/4)
  { t: 23.6, pos: [92, 62, 132],  target: [8, 33, 8],   fov: 46 }, // slow orbit
  { t: 25.2, pos: [46, 17, 88],   target: [30, 11, 12], fov: 44 }, // tight: cylinder + valve chest
  { t: 28.2, pos: [42, 16, 92],   target: [28, 11, 12], fov: 44 },
  { t: 30.0, pos: [32, 18, 124],  target: [17, 11, 11], fov: 44 }, // "straight-line force into torque": widen to the wheel
  { t: 31.8, pos: [34, 19, 128],  target: [16, 12, 10], fov: 44 },
  { t: 34.2, ...HERO },                                             // whole loco for "fire, pressure, push, rotation"
  { t: 40.0, ...HERO },
];

// Gentle hand-held drift added on top of the camera keys (periods divide 40 s, so it loops).
export const CAMERA_DRIFT = { amount: 1.6, periodA: 20, periodB: 8 };

// YouTube Shorts safe zone in output pixels (labels are clamped inside it).
export const SAFE_ZONE = { left: 72, right: 1080 - 190, top: 250, bottom: 1920 - 500 };
