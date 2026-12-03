// ===========================================================================
//  Everything you might want to change lives here: song excerpt, scene cuts,
//  titles, equations, colours, watermark.
// ===========================================================================

export const VIDEO = { width: 1080, height: 1920, fps: 60, duration: 42.5 };

// Song: Pixabay "Inspiring Cinematic Ambient" (Clavier-Music). The video starts on
// the song's first beat (21.757 s) and the "huge" number lands on its biggest hit.
export const MUSIC = { file: 'audio/music.mp3', offset: 21.757, fadeIn: 0.03, fadeOut: 2.2, beat: 0.8591 };

// Beat grid of the excerpt (librosa beat tracker, in video seconds = song time − offset).
const SONG_BEATS = [21.757, 22.616, 23.475, 24.335, 25.194, 26.03, 26.889, 27.748, 28.607, 29.466, 30.325, 31.184, 32.044, 32.903, 33.762, 34.621, 35.457, 36.316, 37.175, 38.034, 38.893, 39.753, 40.588, 41.285, 42.098, 42.771, 43.607, 44.466, 45.325, 46.184, 47.044, 47.903, 48.762, 49.621, 50.48, 51.339, 52.198, 53.034, 53.894, 54.753, 55.612, 56.471, 57.33, 58.189, 59.048, 59.907, 60.767, 61.626, 62.485, 63.321, 64.18];
export const BEATS = SONG_BEATS.map((b) => +(b - MUSIC.offset).toFixed(3));

// Scene i runs from beat CUTS[i] to beat CUTS[i+1] (indices into BEATS).
const CUTS = [0, 4, 8, 12, 16, 20, 24, 28, 32, 36, 41];
export const HIT = BEATS[45]; // 59.907 s in the song: the loudest moment

export const COLORS = {
  bgTop: '#050a1c', bgBottom: '#0b1838', cyan: '#4fd8ff', cyanDim: '#1f6f8f', gold: '#ffd36e',
  white: '#f4f7ff', grey: '#8a97b8', eq: '#D97757', classA: '#4fd8ff', classB: '#ffb347',
};

// Optional watermark, e.g. '@yourhandle'. Empty = none.
export const HANDLE = '';

// [before, *highlighted*, after]
export const SCENES = [
  { id: 'neuron',    title: ['One neuron, ', 'three', ' numbers'], eq: 's1' },
  { id: 'line',      title: ['It draws a ', 'line', ''], eq: 's2' },
  { id: 'layers',    title: ['Stack them into ', 'layers', ''], eq: 's3' },
  { id: 'bend',      title: ['Now the line can ', 'bend', ''], eq: 's4' },
  { id: 'wrong',     title: ['How ', 'wrong', ' is it?'], eq: 's5' },
  { id: 'landscape', title: ['Wrong, as a ', 'landscape', ''], eq: 's6' },
  { id: 'downhill',  title: ['Learning is going ', 'downhill', ''], eq: 's7' },
  { id: 'chaos',     title: ['Too big a step: ', 'chaos', ''], eq: 's8' },
  { id: 'backprop',  title: ['Blame flows ', 'backwards', ''], eq: 's9' },
  { id: 'learn',     title: ['Watch it ', 'learn', ''], eq: 's10' },
  { id: 'huge',      title: ['Now make it ', 'huge', ''], eq: null },
].map((s, i) => ({ ...s, index: i, start: BEATS[CUTS[i]], end: i + 1 < CUTS.length ? BEATS[CUTS[i + 1]] : VIDEO.duration }));

export const EQUATIONS = {
  s1: 'z = w_1 x_1 + w_2 x_2 + b',
  s2: '\\sigma(z) = \\frac{1}{1 + e^{-z}}',
  s3: '\\mathbf{a} = \\sigma(W\\mathbf{x} + \\mathbf{b})',
  s4: '\\hat{y} = \\sigma\\big(W_3\\,\\sigma(W_2\\,\\sigma(W_1\\mathbf{x} + \\mathbf{b}_1) + \\mathbf{b}_2) + \\mathbf{b}_3\\big)',
  s5: 'L = \\frac{1}{n}\\sum_{i=1}^{n}\\left(y_i - \\hat{y}_i\\right)^2',
  s6: 'L(w_1, w_2) = \\frac{1}{n}\\sum_{i=1}^{n}\\left(y_i - w_1 x_i - w_2\\right)^2',
  s7: '\\mathbf{w} \\leftarrow \\mathbf{w} - \\eta\\,\\nabla L',
  s8: '\\eta = 1.0 \\,>\\, \\frac{2}{\\lambda_{\\max}} \\approx 0.79',
  s9: '\\frac{\\partial L}{\\partial w_1} = \\frac{\\partial L}{\\partial a}\\cdot\\frac{\\partial a}{\\partial z}\\cdot\\frac{\\partial z}{\\partial w_1}',
  s10: '\\mathbf{w} \\leftarrow \\mathbf{w} - \\eta\\,\\nabla L \\quad \\times\\, 20{,}000',
};

// ---------------------------------------------------------------------------
//  Camera: one move per scene, from → to (eased), in degrees / pixels.
//  yaw = orbit left/right, pitch = orbit up/down, roll = tilt, dist = 1 frames the
//  full 1080×1920 picture (smaller = closer), x/y = pan.
// ---------------------------------------------------------------------------
export const SHOTS = [
  { from: { yaw: -16, pitch: 8, roll: -3, dist: 1.25, x: 0, y: 0 },   to: { yaw: -4, pitch: 2, roll: 0, dist: 0.97, x: 0, y: 0 } },     // neuron: push in
  { from: { yaw: 0, pitch: 22, roll: 4, dist: 1.1, x: 0, y: 60 },     to: { yaw: 6, pitch: 6, roll: 0, dist: 0.98, x: 0, y: 0 } },      // line: crane down
  { from: { yaw: 18, pitch: -4, roll: 0, dist: 1.02, x: 60, y: 0 },   to: { yaw: -12, pitch: 2, roll: 0, dist: 0.98, x: -40, y: 0 } },  // layers: orbit across
  { from: { yaw: 0, pitch: 0, roll: 9, dist: 1.2, x: 0, y: 0 },       to: { yaw: -6, pitch: 4, roll: -2, dist: 0.95, x: 0, y: 0 } },    // bend: spin in
  { from: { yaw: -12, pitch: 6, roll: 0, dist: 1.0, x: 90, y: 0 },    to: { yaw: 10, pitch: 0, roll: 0, dist: 0.97, x: -50, y: 0 } },   // wrong: pan
  { from: { yaw: 6, pitch: 26, roll: 0, dist: 1.22, x: 0, y: 80 },    to: { yaw: -4, pitch: 10, roll: 0, dist: 0.98, x: 0, y: 0 } },    // landscape: crane down
  { from: { yaw: 12, pitch: 8, roll: 0, dist: 1.04, x: 0, y: 0 },     to: { yaw: -12, pitch: 12, roll: 0, dist: 0.93, x: 0, y: 30 } },  // downhill: follow
  { from: { yaw: -8, pitch: 4, roll: -4, dist: 1.0, x: 0, y: 0 },     to: { yaw: 10, pitch: 8, roll: 4, dist: 0.95, x: 0, y: 0 } },     // chaos: unstable
  { from: { yaw: 8, pitch: -14, roll: 0, dist: 1.02, x: 0, y: -160 }, to: { yaw: -6, pitch: 12, roll: 0, dist: 0.98, x: 0, y: 120 } }, // backprop: rise with the blame
  { from: { yaw: 16, pitch: 6, roll: 0, dist: 1.2, x: 0, y: 0 },      to: { yaw: -14, pitch: 4, roll: 0, dist: 0.93, x: 0, y: 0 } },    // learn: slow orbit push
  { from: { yaw: 0, pitch: 8, roll: -6, dist: 0.97, x: 0, y: 0 },    to: { yaw: 0, pitch: 4, roll: 0, dist: 1.04, x: 0, y: 0 } },      // huge: pull out to the hit
];
export const WHIP = { before: 0.1, after: 0.2, yaw: 28, blurSamples: 5 }; // cut transitions
export const PUNCH = { dist: 0.03, bloom: 0.25 };                         // per-beat energy
