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
export const BEATS = [
  { id: 'hook',     name: 'HOOK & MOTION',        start: 0.0,  end: 6.0 },
  { id: 'steam',    name: 'FIRE TO STEAM',        start: 6.0,  end: 15.0 },
  { id: 'exploded', name: 'EXPLODED VIEW',        start: 15.0, end: 24.5 },
  { id: 'power',    name: 'DOUBLE-ACTING STROKE', start: 24.5, end: 34.5 },
  { id: 'payoff',   name: 'FULL SPEED',           start: 34.5, end: 40.0 },
];

// Individual animation cues.
export const CUES = {
  // ---- Beat 2: fire → pressurised steam -----------------------------------
  boilerPeelOpen:  [6.6, 8.2],   // outer shell voxels peel away (cutaway opens)
  fireFlare:       [7.8, 9.0],   // coal in the firebox flares up
  hotGasFlow:      [8.8, 9.8],   // hot gases start racing through the fire tubes
  boiling:         [10.2, 11.6], // water starts boiling (bubbles rise)
  domeFill:        [12.0, 14.2], // steam gathers in the steam dome
  boilerPeelClose: [14.3, 15.2], // shell voxels fly back (cutaway closes)

  // ---- Beat 3: exploded view ----------------------------------------------
  hover:           [15.0, 15.8], // loco lifts off the rails
  explode:         [15.1, 16.3], // assemblies separate
  valvePeelOpen:   [17.7, 18.3], // valve-chest side wall peels (steam path visible)
  cylPeelOpen:     [19.9, 20.5], // cylinder side wall peels (piston visible)

  // ---- Beat 4: reassembly + power stroke ----------------------------------
  reassemble:      [24.5, 25.2], // assemblies snap back
  land:            [24.9, 25.6], // loco settles back onto the rails

  // ---- Beat 5: payoff -----------------------------------------------------
  valveCylPeelClose: [33.8, 34.6], // valve chest + cylinder close up again
};

// Mechanical labels. Each one is shown ONLY inside its window.
// `assembly` is the part that glows; `color` is the label frame colour.
export const LABELS = [
  { id: 'boiler',   text: 'FIREBOX & BOILER',  start: 15.5, end: 17.8, assembly: 'boiler',   color: '#ff9a2a' },
  { id: 'valve',    text: 'VALVE CHEST',       start: 17.8, end: 20.0, assembly: 'valve',    color: '#e8fbff' },
  { id: 'cylinder', text: 'CYLINDER & PISTON', start: 20.0, end: 22.2, assembly: 'cylinder', color: '#f3cf6e' },
  { id: 'wheels',   text: 'RODS & WHEELS',     start: 22.2, end: 24.5, assembly: 'wheels',   color: '#ff6a55' },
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
    { t: 6.0,  rps: 'cruise' },
    { t: 8.5,  rps: 0.9 },
    { t: 14.0, rps: 0.9 },
    { t: 16.0, rps: 0.227 },  // ≈ one piston stroke during the CYLINDER label (2.2 s)
    { t: 24.5, rps: 0.227 },
    { t: 26.0, rps: 0.5 },    // slow enough to read every stroke in the close-up
    { t: 34.5, rps: 0.5 },
    { t: 37.5, rps: 'cruise' },
    { t: 40.0, rps: 'cruise' },
  ],
};

// Camera keyframes (eased in-out between keys). Positions are in voxel units.
// The loco is ~80 voxels long, centred on x = 0, with its wheels on y = 0, and the
// visible side faces +z. Key 0 and the last key must match for a seamless loop.
const HERO = { pos: [112, 25, 80], target: [9, 16, 0], fov: 46 };
export const CAMERA = [
  { t: 0.0,  ...HERO },
  { t: 5.6,  ...HERO },
  { t: 8.2,  pos: [14, 30, 92],   target: [6, 21, 0],   fov: 46 }, // push into the cutaway
  { t: 14.2, pos: [8, 31, 86],    target: [7, 22, 0],   fov: 46 },
  { t: 15.0, pos: [14, 32, 92],   target: [7, 22, 0],   fov: 46 },
  { t: 16.6, pos: [112, 66, 112], target: [8, 33, 8],   fov: 46 }, // exploded showcase (front 3/4)
  { t: 24.4, pos: [92, 62, 132],  target: [8, 33, 8],   fov: 46 }, // slow orbit
  { t: 26.2, pos: [46, 17, 88],   target: [30, 11, 12], fov: 44 }, // tight: cylinder + valve chest
  { t: 30.0, pos: [42, 16, 92],   target: [28, 11, 12], fov: 44 },
  { t: 32.0, pos: [32, 18, 124],  target: [17, 11, 11], fov: 44 }, // widen to the main wheel
  { t: 34.4, pos: [34, 19, 128],  target: [16, 12, 10], fov: 44 },
  { t: 37.4, ...HERO },
  { t: 40.0, ...HERO },
];

// Gentle hand-held drift added on top of the camera keys (periods divide 40 s, so it loops).
export const CAMERA_DRIFT = { amount: 1.6, periodA: 20, periodB: 8 };

// YouTube Shorts safe zone in output pixels (labels are clamped inside it).
export const SAFE_ZONE = { left: 72, right: 1080 - 190, top: 250, bottom: 1920 - 500 };
