// Everything you might tweak: format, colours, section list, which section to render.
export const VIDEO = { width: 1920, height: 1080, fps: 30 };

export const COLORS = {
  bgTop: '#040817', bgBottom: '#0a1633', cyan: '#4fd8ff', cyanDim: '#1d5f7d', gold: '#ffd36e',
  white: '#f2f6ff', grey: '#8d9abb', eq: '#D97757', pink: '#ff6fae', lin: '#cfe3ff',
};

// The 8 sections of the course (titles on screen, in Russian).
export const SECTIONS = [
  { id: '00', title: 'Карта' },
  { id: '01', title: 'Угол, ω, α' },
  { id: '02', title: 'Окружность' },
  { id: '03', title: 'Момент силы' },
  { id: '04', title: 'Момент инерции' },
  { id: '05', title: 'Энергия и качение' },
  { id: '06', title: 'Момент импульса' },
  { id: '07', title: 'Чек-лист' },
];

// Which section to build: '00'…'07' or 'all' (the whole video). Stills can override it
// with --sec NN (render.mjs passes ?sec=NN to the page).
export const BUILD = { section: 'all' };
