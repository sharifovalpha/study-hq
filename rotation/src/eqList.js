// Every formula in sections 01–07: id → TeX (rendered in Claude orange unless listed in LIN).
// Russian units/labels are drawn as normal text next to the formula (see engine.js).
export const EQS = {
  // 01 angle, ω, α
  s_rtheta: 's = r\\theta', full_turn: 's = 2\\pi r \\;\\Rightarrow\\; \\theta = 2\\pi', v_rw: 'v = r\\omega', at_ra: 'a_t = r\\alpha',
  w_f: '\\omega = 2\\pi f = \\frac{2\\pi}{T}', rpm: '\\omega = n \\cdot \\frac{2\\pi}{60}',
  k1: '\\omega = \\omega_0 + \\alpha t', k2: '\\theta = \\omega_0 t + \\tfrac{1}{2}\\alpha t^2', k3: '\\omega^2 = \\omega_0^2 + 2\\alpha\\theta', k4: '\\theta = \\tfrac{1}{2}(\\omega_0 + \\omega)\\,t',
  l1: 'v = v_0 + at', l2: 's = v_0 t + \\tfrac{1}{2}at^2', l3: 'v^2 = v_0^2 + 2as', l4: 's = \\tfrac{1}{2}(v_0 + v)\\,t',
  roll: 'v_{\\text{c}} = r\\omega', roll_d: 'd = 2\\pi r',
  hd1: '\\omega = 4500 \\cdot \\frac{2\\pi}{60} \\approx 471', hd2: '\\alpha = \\frac{\\omega}{t} = \\frac{471}{2{,}0} \\approx 236', hd3: 'N = \\frac{\\bar{\\omega}\\, t}{2\\pi} = \\frac{236 \\cdot 2{,}0}{2\\pi} = 75',
  // 02 circular motion
  ac: 'a = \\frac{v^2}{r} = \\omega^2 r', Fc: 'F = \\frac{m v^2}{r}', bob1: '\\mu m g \\ge m\\omega^2 r', bob2: '\\mu \\cancel{m} g = \\cancel{m}\\,\\omega^2 r',
  bob3: '\\omega_{\\max} = \\sqrt{\\mu g / r} = \\sqrt{\\frac{0{,}5 \\cdot 9{,}81}{1{,}5}} \\approx 1{,}8', gear: '\\frac{\\omega_1}{\\omega_2} = \\frac{N_2}{N_1}',
  // 03 torque
  tau: '\\tau = rF\\sin\\theta', tau_perp: '\\tau = r\\,(F\\sin\\theta)', tau_arm: '\\tau = F d', arm: 'd = r\\sin\\theta', tau_unit: '\\mathrm{N\\cdot m} \\;\\ne\\; \\mathrm{J}',
  tw1: '\\Delta s = r\\,\\Delta\\varphi', tw2: 'W = F_{\\perp}\\, r\\,\\Delta\\varphi = \\tau\\,\\Delta\\varphi', tP: 'P = \\tau\\,\\omega', mom: '\\sum \\tau = 0', couple: '\\sum F = 0, \\quad \\sum \\tau \\ne 0', screw: '\\frac{F_{\\text{out}}}{F_{\\text{in}}} = \\frac{2\\pi r}{L}',
  // 04 moment of inertia
  i1: 'F = ma', i2: '\\tau = Fr = mar', i3: 'a = r\\alpha', i4: '\\tau = m r^2 \\alpha', i5: 'I = m r^2', i6: 'I = \\sum m_i r_i^2', i7: 'r \\to 2r \\;\\Rightarrow\\; I \\to 4I',
  sI1: 'I = MR^2', sI2: 'I = \\tfrac{1}{2}MR^2', sI3: 'I = \\tfrac{2}{5}MR^2', sI4: 'I = \\tfrac{1}{12}ML^2', sI5: 'I = \\tfrac{1}{3}ML^2',
  sk1: 'I \\approx 0{,}36', sk2: 'I \\approx 2{,}34', sk3: '\\frac{2{,}34}{0{,}36} \\approx 6{,}5',
  // 05 energy and rolling
  e1: 'W = \\tau\\,\\Delta\\varphi', e2: '\\omega^2 = 2\\alpha\\,\\Delta\\varphi, \\quad \\alpha = \\frac{\\tau}{I}', e3: '\\tau\\,\\Delta\\varphi = \\tfrac{1}{2} I \\omega^2',
  e4: 'E = \\tfrac{1}{2}mv^2 + \\tfrac{1}{2}I\\omega^2', e5: 'E = mgh + \\tfrac{1}{2}mv^2 + \\tfrac{1}{2}I\\omega^2', e6: 'I = k\\,mR^2,\\quad v = R\\omega',
  e7: 'mgh = \\tfrac{1}{2}mv^2 + \\tfrac{1}{2}k\\,mv^2', e8: 'v = \\sqrt{\\frac{2gh}{1+k}}', e9: 'k \\to 0: \\quad v = \\sqrt{2gh}',
  e10: 'h = 3 \\sin 30^\\circ = 1{,}5', e11: 'v = \\sqrt{\\frac{2 \\cdot 9{,}81 \\cdot 1{,}5}{1 + 0{,}4}} \\approx 4{,}6', e12: 'v_{\\text{sl}} = \\sqrt{2 \\cdot 9{,}81 \\cdot 1{,}5} \\approx 5{,}4', e13: '\\frac{k}{1+k} = \\frac{0{,}4}{1{,}4} = \\frac{2}{7}',
  // 06 angular momentum
  L1: 'F = m\\frac{\\Delta v}{\\Delta t} = \\frac{\\Delta (mv)}{\\Delta t}', L2: 'p = mv', L3: '\\tau = I\\frac{\\Delta \\omega}{\\Delta t} = \\frac{\\Delta (I\\omega)}{\\Delta t}',
  L4: 'L = I\\omega', L5: 'L = m v r', L6: '\\tau_{\\text{ext}} = 0 \\;\\Rightarrow\\; I_1\\omega_1 = I_2\\omega_2', L7: '\\mathrm{kg\\cdot m^2/s}',
  L8: 'I_1\\omega_1^2 = I_2\\omega_2^2', L9: 'R \\to 0{,}01R \\;\\Rightarrow\\; I \\to 10^{-4}\\, I', L10: 'T = 25 \\cdot 24 \\cdot 60 \\cdot 10^{-4} \\approx 3{,}6',
  // 07 checklist
  c_eq: '\\sum\\tau = 0', c_dyn: '\\tau = I\\alpha', c_en: '\\tfrac{1}{2}I\\omega^2', c_L: 'I_1\\omega_1 = I_2\\omega_2',
};
export const LIN = ['l1', 'l2', 'l3', 'l4', 'i1', 'L1', 'L2'];
