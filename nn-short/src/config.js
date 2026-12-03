// ===========================================================================
//  Everything you might want to change lives here: song excerpt, scene cuts,
//  titles, equations, colours, watermark.
// ===========================================================================

export const VIDEO = { width: 1080, height: 1920, fps: 60, duration: 60 };

// Song: Pixabay "Inspiring Cinematic Ambient" (Clavier-Music). Video t = 0 is 17.9 s into the
// song: the quiet intro carries the hook, scene 1 starts on the first big beat (21.757 s),
// training kicks off on the loudest hit (59.85 s), 175 billion lands on the surge (70.13 s).
export const MUSIC = { file: 'audio/music.mp3', offset: 17.9, fadeIn: 0.03, fadeOut: 1.6, beat: 0.8591 };

// librosa beat grid (song seconds), extended by the same period past the tracker's last beat.
const SONG_BEATS = [18.32, 19.18, 20.04, 20.9, 21.757, 22.616, 23.475, 24.335, 25.194, 26.03, 26.889, 27.748, 28.607, 29.466, 30.325, 31.184, 32.044, 32.903, 33.762, 34.621, 35.457, 36.316, 37.175, 38.034, 38.893, 39.753, 40.588, 41.285, 42.098, 42.771, 43.607, 44.466, 45.325, 46.184, 47.044, 47.903, 48.762, 49.621, 50.48, 51.339, 52.198, 53.034, 53.894, 54.753, 55.612, 56.471, 57.33, 58.189, 59.048, 59.907, 60.767, 61.626, 62.485, 63.321, 64.18, 65.039, 65.898, 66.757, 67.617, 68.476, 69.335, 70.13, 70.99, 71.85, 72.71, 73.567, 74.43, 75.29, 76.15, 77.02];
export const BEATS = SONG_BEATS.map((b) => +(b - MUSIC.offset).toFixed(3));
const B0 = 4; // index of 21.757 s, where scene 1 starts

export const HIT = +(70.13 - MUSIC.offset).toFixed(3);   // 175,000,000,000
export const HIT2 = +(73.567 - MUSIC.offset).toFixed(3); // "today's models are even larger"
export const TRAIN_HIT = +(59.85 - MUSIC.offset).toFixed(3); // training starts on the loudest hit
export const COLORS = {
  bgTop: '#050a1c', bgBottom: '#0b1838', cyan: '#4fd8ff', cyanDim: '#1f6f8f', gold: '#ffd36e',
  white: '#f4f7ff', grey: '#8a97b8', eq: '#D97757', classA: '#4fd8ff', classB: '#ffb347',
};

// Optional watermark, e.g. '@yourhandle'. Empty = none.
export const HANDLE = '';

// Scenes in story order. beats = [first, last) beat index relative to scene 1's beat.
// caption: plain-English line(s) [text, appears at local time].
const DEF = [
  { id: 'hook',      title: ['', '', ''], eq: null, beats: null, caption: [] },
  { id: 'neuron',    title: ['One neuron, ', 'three', ' numbers'], eq: 's1', beats: [0, 5], caption: [['It weighs two clues, then adds them up', 0.9]] },
  { id: 'line',      title: ['It draws a ', 'line', ''], eq: 's2', beats: [5, 10], caption: [['One side: pass. Other side: fail.', 1.3]] },
  { id: 'layers',    title: ['Stack them into ', 'layers', ''], eq: 's3', beats: [10, 15], caption: [['Wire lots of neurons together', 0.9]] },
  { id: 'bend',      title: ['Now the line can ', 'bend', ''], eq: 's4', beats: [15, 20], caption: [['Together they draw curved borders', 1.3]] },
  { id: 'wrong',     title: ['How ', 'wrong', ' is it?'], eq: 's5', beats: [20, 26], caption: [['To measure mistakes, zoom in on one line', 0.3], ['Wrong = average size of the squares', 2.3]] },
  { id: 'landscape', title: ['Wrong, as a ', 'landscape', ''], eq: 's6', beats: [26, 31], caption: [['Every choice of weights has an error', 1.0]] },
  { id: 'downhill',  title: ['Learning is going ', 'downhill', ''], eq: 's7', beats: [31, 36], caption: [['Learning = rolling down to the lowest error', 0.6]] },
  { id: 'backprop',  title: ['Blame flows ', 'backwards', ''], eq: 's9', beats: [36, 41], caption: [['Which way is downhill?', 0.3], ['Trace the mistake backwards', 1.6]] },
  { id: 'chaos',     title: ['Too big a step: ', 'chaos', ''], eq: 's8', beats: [41, 45], caption: [['Step too big, and it overshoots…', 0.3], ['…and explodes', 2.2]] },
  { id: 'learn',     title: ['Watch it ', 'learn', ''], eq: 's10', beats: [45, 53], caption: [['Repeat 20,000 times. It learns the spiral.', 0.6]] },
  { id: 'huge',      title: ['Now make it ', 'huge', ''], eq: null, beats: [53, null], caption: [['Same recipe. Just way bigger.', 0.4]] },
];
export const SCENES = DEF.map((s, i) => {
  const start = s.beats ? BEATS[B0 + s.beats[0]] : 0;
  const end = i + 1 < DEF.length ? BEATS[B0 + DEF[i + 1].beats[0]] : VIDEO.duration;
  return { ...s, index: i, num: i, start, end };
});
SCENES[SCENES.length - 1].caption.push(['Today’s biggest AI models are even larger', +(73.567 - 17.9 - SCENES[SCENES.length - 1].start).toFixed(3)]);
export const SCENE = Object.fromEntries(SCENES.map((s) => [s.id, s]));
export const NUMBERED = SCENES.length - 1; // the hook isn't numbered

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
export const SHOTS = {
  hook:      { from: { yaw: 0, pitch: 10, roll: 3, dist: 1.18, x: 0, y: 0 },     to: { yaw: 0, pitch: 0, roll: 0, dist: 0.98, x: 0, y: 0 } },
  neuron:    { from: { yaw: -16, pitch: 8, roll: -3, dist: 1.25, x: 0, y: 0 },   to: { yaw: -4, pitch: 2, roll: 0, dist: 0.97, x: 0, y: 0 } },
  line:      { from: { yaw: 0, pitch: 22, roll: 4, dist: 1.1, x: 0, y: 60 },     to: { yaw: 6, pitch: 6, roll: 0, dist: 0.98, x: 0, y: 0 } },
  layers:    { from: { yaw: 18, pitch: -4, roll: 0, dist: 1.02, x: 60, y: 0 },   to: { yaw: -12, pitch: 2, roll: 0, dist: 0.98, x: -40, y: 0 } },
  bend:      { from: { yaw: 0, pitch: 0, roll: 9, dist: 1.2, x: 0, y: 0 },       to: { yaw: -6, pitch: 4, roll: -2, dist: 0.95, x: 0, y: 0 } },
  wrong:     { from: { yaw: -12, pitch: 6, roll: 0, dist: 1.0, x: 90, y: 0 },    to: { yaw: 10, pitch: 0, roll: 0, dist: 0.97, x: -50, y: 0 } },
  landscape: { from: { yaw: 6, pitch: 26, roll: 0, dist: 1.22, x: 0, y: 80 },    to: { yaw: -4, pitch: 10, roll: 0, dist: 0.98, x: 0, y: 0 } },
  downhill:  { from: { yaw: 12, pitch: 8, roll: 0, dist: 1.04, x: 0, y: 0 },     to: { yaw: -12, pitch: 12, roll: 0, dist: 0.93, x: 0, y: 30 } },
  backprop:  { from: { yaw: 8, pitch: -14, roll: 0, dist: 1.02, x: 0, y: -160 }, to: { yaw: -6, pitch: 12, roll: 0, dist: 0.98, x: 0, y: 120 } },
  chaos:     { from: { yaw: -8, pitch: 4, roll: -4, dist: 1.0, x: 0, y: 0 },     to: { yaw: 10, pitch: 8, roll: 4, dist: 0.95, x: 0, y: 0 } },
  learn:     { from: { yaw: 16, pitch: 6, roll: 0, dist: 1.2, x: 0, y: 0 },      to: { yaw: -14, pitch: 4, roll: 0, dist: 0.93, x: 0, y: 0 } },
  huge:      { from: { yaw: 0, pitch: 8, roll: -6, dist: 0.97, x: 0, y: 0 },     to: { yaw: 0, pitch: 4, roll: 0, dist: 1.04, x: 0, y: 0 } },
};
export const WHIP = { before: 0.1, after: 0.2, yaw: 28, blurSamples: 5 }; // cut transitions
export const PUNCH = { dist: 0.03, bloom: 0.25 };                         // per-beat energy
