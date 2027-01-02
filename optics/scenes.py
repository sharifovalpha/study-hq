"""The chalkboard scenes, one per chapter, cued to the narration (timeline.Chap.t)."""
import math, numpy as np
import board as b
from board import text as T, line as L, arrow as A, stroke as S, arc as ARC, circle as CIR, fill as FILL
from optdraw import title, axis, obj, lens, thin, focus, ray, lens_rays, mirror
from timeline import Chap
from anim import Anim, pulses, ray_paths, lens_shapes, mirror_shapes, ease, along, length, with_pulses


def BOX(*a, **k):
    it = b.box(*a, **k); it.sfx = 'chime'; return it


def build(ci):
    """build chapter ci with a fixed wobble seed, so every process draws the same chalk"""
    b.rng = np.random.default_rng(1000 + ci); return SC[ci]()

SC = []
def scene(f): SC.append(f); return f


@scene
def ch0():
    c = Chap(0, holds={1: .6}, lead=1.0, tail=1.6); sc = b.Scene(c.dur)
    sc.add(T('Оптика', 960, 140, 110, 'y', .2, anchor='c'))
    sc.add(T('первый курс · от зеркала до телескопа', 960, 215, 48, 'd', .9, anchor='c'))
    t = c.t('двух уравнениях')
    sc.add(T('{1|f} = {1|u} + {1|v}', 480, 390, 84, 'w', t))
    sc.add(T('M = −{v|u}', 1150, 390, 84, 'w', t + 1.2))
    sc.add(BOX(420, 290, 1500, 470, col='y', t0=c.t('две строчки')))
    tq = c.t('где появится')
    sc.add(T('где изображение?', 640, 535, 46, 'b', tq, anchor='c'))
    sc.add(T('какого размера?', 1290, 535, 46, 'b', c.t('какого оно'), anchor='c'))
    # live lens: the object slides, the image moves and grows
    y, xl, f = 800, 900, 200
    sc.add(b.line((120, y), (1840, y), col='d', t0=tq - .6, width=3, dash=(18, 10))); sc.add(thin(xl, y, 170, tq - .4))
    sc.add(focus(xl - f, y, 'F', tq - .2)); sc.add(focus(xl + f, y, "F'", tq - .1))
    t0 = tq + .2; keys = [(t0, 560), (t0 + 4, 470), (c.t('какого оно') + .3, 290), (c.t('какого оно') + 4, 300)]
    k, u = c.t('какого оно') + 4, 300
    while k < c.dur:
        keys += [(k + 3.5, 520), (k + 7, 290)]; k += 7
    def fn(t):
        S, v, hi = lens_shapes(xl, y, f, ease(t, keys), 60, 1840, labels=False); return S
    Anim(sc, t0, c.dur - 1.1, fn, cols=('w', 'y', 'p', 'o'))
    t = c.t('зеркала линзы')
    for i, w in enumerate(['зеркала', 'линзы', 'очки', 'лупа', 'микроскоп', 'телескоп']):
        sc.add(T(w, 300 + i * 265, 1050, 42, 'w', t + i * .45, anchor='c'))
    sc.clear(c.dur - 1.1); return c, sc


@scene
def ch1():
    c = Chap(1, holds={1: .6, 2: .8}, tail=1.4); sc = b.Scene(c.dur)
    sc.add(title(sc, '1. Свет как лучи'))
    P = (560, 600); t0 = c.t('каждая точка')
    sc.add(T('•', P[0] - 9, P[1] + 14, 70, 'y', t0))
    tw = c.t('сферическими волнами')
    def ripples(t, d):
        if t < tw: return None
        for k in range(7):
            r = ((t - tw) * 70 + k * 70) % 490
            if r < 18: continue
            fade = 255 if t < c.t('дальше мы') else max(0, int(255 * (1 - (t - c.t('дальше мы')) / 1.5)))
            a = int(fade * min(1, (490 - r) / 120))
            d.arc([P[0] - r, P[1] - r, P[0] + r, P[1] + r], 0, 360, fill=a, width=4)
        return 'w'
    sc.dynamic(ripples)
    sc.add(T('волны Гюйгенса', 1150, 300, 56, 'w', c.t('вторичные волны')))
    tf = c.t('гребни волн'); sc.add(T('гребни → волновые фронты', 1150, 390, 50, 'w', tf))
    tl = c.t('а луч'); paths = []
    for k, a in enumerate(range(-50, 60, 25)):
        q = math.radians(a); p0, p1 = (P[0] + 40 * math.cos(q), P[1] - 40 * math.sin(q)), (P[0] + 470 * math.cos(q), P[1] - 470 * math.sin(q))
        sc.add(A(p0, p1, col='y', t0=tl + k * .25, width=5)); paths.append([p0, p1])
    pulses(sc, paths, tl + 1.6, c.dur - 1.1, speed=230, gap=140)
    sc.add(T('луч ⊥ фронт', 1150, 500, 64, 'y', c.t('перпендикулярен')))
    sc.add(T('дальше рисуем только лучи', 1150, 640, 50, 'b', c.t('дальше мы')))
    sc.clear(c.dur - 1.1); return c, sc


@scene
def ch2():
    c = Chap(2, holds={1: .8, 2: .6}); sc = b.Scene(c.dur)
    sc.add(title(sc, '2. Отражение. Плоское зеркало'))
    # law of reflection, left
    t = c.t('первый закон'); y0 = 760; xm = 440
    sc.add(L((150, y0), (760, y0), col='b', t0=t, width=6))
    for x in range(170, 760, 32): sc.add(L((x, y0 + 4), (x - 18, y0 + 24), col='d', t0=t + .3, width=2))
    tn = c.t('от нормали'); sc.add(L((xm, y0), (xm, 330), col='d', t0=tn, width=3, dash=(14, 10)))
    sc.add(T('нормаль', xm + 10, 320, 40, 'd', tn))
    st = [S([(190, 400), (xm, y0)], col='y', t0=t + .5, width=5, arrow=False), A((xm, y0), (690, 400), col='y', t0=t + 1.1, width=5),
          ARC((xm, y0), 110, 90, 125, col='w', t0=t + 1.6, width=3), ARC((xm, y0), 110, 55, 90, col='w', t0=t + 1.8, width=3),
          T('θ_i', 370, 610, 50, 'w', t + 1.7), T('θ_r', 470, 610, 50, 'w', t + 1.9)]
    sc.add(st)
    tq = c.t('равен углу'); sc.add(T('θ_i = θ_r', 330, 930, 76, 'y', tq)); sc.add(BOX(300, 860, 620, 960, col='y', t0=tq + 1))
    tA = tq + 2.2
    for it in st: it.hide = tA
    def sweep(t):
        th = math.radians(35 + 22 * math.sin((t - tA) * 2 * math.pi / 9 - .45)); R = 400
        a, o = (xm - R * math.sin(th), y0 - R * math.cos(th)), (xm, y0); r = (xm + R * math.sin(th), y0 - R * math.cos(th))
        dg = math.degrees(th); out = [{'c': 'y', 'k': 'line', 'p': [a, o], 'w': 5}, {'c': 'y', 'k': 'arrow', 'p': [o, r], 'w': 5},
               {'c': 'w', 'k': 'arc', 'p': (o, 110), 'a0': 90, 'a1': 90 + dg, 'w': 3}, {'c': 'w', 'k': 'arc', 'p': (o, 110), 'a0': 90 - dg, 'a1': 90, 'w': 3},
               {'c': 'w', 'k': 'text', 'p': (xm - 95, 620), 's': f'{dg:.0f}°', 'size': 46, 'anchor': 'c'},
               {'c': 'w', 'k': 'text', 'p': (xm + 95, 620), 's': f'{dg:.0f}°', 'size': 46, 'anchor': 'c'}]
        path = [a, o, r]; L_ = length(path); s = ((t - tA) * 260) % 170
        while s < L_: out.append({'c': 'w', 'k': 'dot', 'p': along(path, s), 'r': 5}); s += 170
        return out
    Anim(sc, tA, c.dur - 1.1, sweep, cols=('y', 'w'), fin=0)
    # plane mirror image, right
    t = c.p(1); xm2, ya, H = 1500, 820, 230
    sc.add(L((xm2, 250), (xm2, 900), col='b', t0=t, width=6))
    for yy in range(270, 900, 32): sc.add(L((xm2 + 4, yy), (xm2 + 22, yy - 16), col='d', t0=t + .3, width=2))
    eye = (1030, 400)
    sc.add(CIR(eye, 40, col='w', t0=t + 1, width=3)); sc.add(CIR((eye[0] + 12, eye[1]), 12, col='w', t0=t + 1.2, width=6))
    ox = 1200; ix = 2 * xm2 - ox; tip = (ox, ya - H); img = (ix, ya - H); st = []
    st += [obj(ox, ya, H, t + .6, 'w'), T('предмет', ox, ya + 60, 42, 'w', t + .8, anchor='c')]
    tr = c.t('лучи от предмета'); te = c.t('продолжает их')
    tg = ((eye[0] + 20, eye[1] - 26), (eye[0] + 20, eye[1] + 26))
    def hits(ox):
        ix = 2 * xm2 - ox; return [(xm2, ya - H + (xm2 - ix) / (g[0] - ix) * (g[1] - ya + H)) for g in tg]
    for k, (g, hit) in enumerate(zip(tg, hits(ox))):
        st += [S([tip, hit, g], col='y', t0=tr + k * .6, width=4), S([hit, img], col='p', t0=te + k * .4, width=3, dash=(12, 10))]
    st.append(obj(ix, ya, H, c.t('за зеркалом'), 'p', dash=(14, 10), width=4))
    tt = c.t('на таком же')
    st += [S([(ox, ya + 95), (xm2, ya + 95)], col='d', t0=tt, width=3), S([(xm2, ya + 95), (ix, ya + 95)], col='d', t0=tt + .5, width=3),
           T('d', (ox + xm2) / 2, ya + 140, 46, 'd', tt, anchor='c'), T('d', (ix + xm2) / 2, ya + 140, 46, 'd', tt + .5, anchor='c')]
    tm = c.t('называется мнимым'); st.append(T('мнимое', ix, ya - 270, 50, 'p', tm, anchor='c'))
    sc.add(st); tB = tm + 1.2
    for it in ray_paths(st) or []: pass
    for it in (st if isinstance(st, list) else []):
        for x in (it if isinstance(it, list) else [it]): x.hide = tB
    keys = [(tB, 1200), (tB + 2.5, 1330), (tB + 5.5, 1080), (tB + 8, 1200), (tB + 10.5, 1330), (tB + 13.5, 1080), (tB + 16, 1200)]
    def mov(t):
        ox = ease(t, keys); ix = 2 * xm2 - ox; tip, img = (ox, ya - H), (ix, ya - H); out = []
        out += [{'c': 'w', 'k': 'arrow', 'p': [(ox, ya), tip], 'w': 5}, {'c': 'w', 'k': 'text', 'p': (ox, ya + 60), 's': 'предмет', 'size': 42, 'anchor': 'c'},
                {'c': 'p', 'k': 'arrow', 'p': [(ix, ya), img], 'w': 4, 'dash': True}, {'c': 'p', 'k': 'text', 'p': (ix, ya - 270), 's': 'мнимое', 'size': 50, 'anchor': 'c'},
                {'c': 'd', 'k': 'line', 'p': [(ox, ya + 95), (ix, ya + 95)], 'w': 3},
                {'c': 'd', 'k': 'text', 'p': ((ox + xm2) / 2, ya + 140), 's': 'd', 'size': 46, 'anchor': 'c'}, {'c': 'd', 'k': 'text', 'p': ((ix + xm2) / 2, ya + 140), 's': 'd', 'size': 46, 'anchor': 'c'}]
        for g, hit in zip(tg, hits(ox)):
            out += [{'c': 'y', 'k': 'line', 'p': [tip, hit, g], 'w': 4}, {'c': 'p', 'k': 'line', 'p': [hit, img], 'w': 3, 'dash': True}]
            path = [tip, hit, g]; L_ = length(path); s = ((t - tB) * 260) % 160
            while s < L_: out.append({'c': 'w', 'k': 'dot', 'p': along(path, s), 'r': 5}); s += 160
        return out
    Anim(sc, tB, c.dur - 1.1, mov, cols=('w', 'y', 'p', 'd'), fin=0)
    sc.add(T('на экран не поймать', 1120, 1010, 44, 'p', c.t('нельзя поймать'), anchor='c'))
    sc.clear(c.dur - 1.1); return c, sc


@scene
def ch3():
    c = Chap(3, holds={1: .8, 2: 1.0, 3: 1.2, 4: 1.2, 5: .8, 6: 1.5, 7: 1.5, 8: 1.5}); sc = b.Scene(c.dur)
    ttl = sc.add(title(sc, '3. Сферические зеркала'))
    y = 560; xm = 1060; R = 520; f = R / 2
    t = c.t('согнем зеркало')
    sc.add(axis(80, xm + 40, y, t)); sc.add(mirror(xm, y, 300, R, t + .3))
    sc.add(focus(xm - R, y, 'C', c.t('центр кривизны'))); sc.add(focus(xm - f, y, 'F', c.t('и фокус')))
    tf = c.t('ровно посередине'); sc.add(T('f = {R|2}', 1240, 300, 80, 'y', tf))
    sc.add(S([(xm - f, y + 90), (xm, y + 90)], col='y', t0=tf, width=3)); sc.add(T('f', xm - f / 2, y + 140, 44, 'y', tf, anchor='c'))
    # object beyond C, three principal rays (reflection taken at the vertex plane x = xm)
    u = 760; h = 110; xo = xm - u; v = 1 / (1 / f - 1 / u); hi = -h * v / u; xi = xm - v; yt = y - h; yi = y - hi
    tr = c.t('три луча'); sc.add(obj(xo, y, h, tr, 'w'))
    def ext(p, q, x): return (x, p[1] + (x - p[0]) * (q[1] - p[1]) / (q[0] - p[0]))
    rays3 = []
    t1 = c.t('параллельный оси'); rays3.append(ray([(xo, yt), (xm, yt), ext((xm, yt), (xm - f, y), xi - 80)], t1, 'y', arrow_at=0))
    t2 = c.t('в центр зеркала'); rays3.append(ray([(xo, yt), (xm, y), ext((xm, y), (xo, y + h), xi - 80)], t2, 'p', arrow_at=0))
    t3 = c.t('через центр кривизны возвращается'); pC = ext((xo, yt), (xm - R, y), xm - 6); rays3.append(ray([(xo, yt), pC, (xi - 60, pC[1] + (xi - 60 - pC[0]) * (yt - pC[1]) / (xo - pC[0]))], t3, 'g', arrow_at=0))
    sc.add(rays3); pulses(sc, ray_paths(rays3), t3 + 1.8, c.p(3) - 1.8)
    sc.add(obj(xi, y, hi, t3 + 1.6, 'o')); sc.add(T('изображение', xi, yi + 50, 38, 'o', t3 + 1.8, anchor='c'))
    sc.add(S([(xo, y + 200), (xm, y + 200)], col='d', t0=t3 + 2.2, width=3, arrow=True)); sc.add(T('u', (xo + xm) / 2, y + 250, 46, 'w', t3 + 2.3))
    sc.add(S([(xm, y + 150), (xi, y + 150)], col='d', t0=t3 + 2.5, width=3, arrow=True)); sc.add(T('v', (xi + xm) / 2, y + 190, 46, 'w', t3 + 2.6))
    td = c.t('из подобных'); sc.add(FILL([(xo, yt), (xo, y), (xm, y)], 'w', td, op=.12)); sc.add(FILL([(xi, yi), (xi, y), (xm, y)], 'o', td + .6, op=.14))
    te = c.t('первое главное')
    sc.add(T('{1|f} = {1|u} + {1|v}', 1270, 530, 84, 'w', te + .5, dur=3.2))
    sc.add(T('M = {h_i|h_o} = −{v|u}', 1270, 710, 80, 'w', c.t('отношение высот')))
    sc.add(BOX(1240, 420, 1800, 770, col='y', t0=c.t('эм равно минус') + 1.6))
    # board 2: signs
    tS = c.p(3) - .2; sc.clear(tS - 1.6, keep=ttl)
    sc.add(T('Знаки:  действительное > 0', 120, 260, 70, 'y', tS + .2))
    sc.add(T('вогнутое:  f > 0', 160, 390, 62, 'w', c.t('у вогнутого', after=c.p(3) - .5)))
    sc.add(T('выпуклое:  f < 0', 160, 490, 62, 'w', c.t('у выпуклого')))
    sc.add(T('v < 0  →  мнимое (за зеркалом)', 160, 610, 62, 'p', c.t('получилось отрицательным')))
    sc.add(T('M > 0  →  прямое', 160, 730, 62, 'b', c.t('положительно изображение прямое')))
    sc.add(T('M < 0  →  перевёрнутое', 160, 830, 62, 'b', c.t('отрицательно перевернутое')))
    tm0 = c.t('у вогнутого', after=c.p(3) - .5); xm2, y2, K = 1440, 560, 6.0; f2 = 30 * K
    sc.add(axis(1000, 1880, y2, tm0)); sc.add(mirror(xm2, y2, 240, 2 * f2, tm0 + .2)); sc.add(focus(xm2 - f2, y2, 'F', tm0 + .8)); sc.add(focus(xm2 - 2 * f2, y2, 'C', tm0 + .9))
    tn, tp, tq = c.t('получилось отрицательным'), c.t('положительно изображение прямое'), c.t('отрицательно перевернутое')
    ta = tm0 + 1.4
    keys = [(ta, 480), (ta + 3, 300), (tn - 3.5, 260), (tn, 120), (tq - .5, 120), (tq + 2.5, 440)]
    kk = tq + 2.5
    while kk < c.p(4): keys += [(kk + 4, 200), (kk + 6, 110), (kk + 9, 440)]; kk += 9
    def mv(t):
        u = ease(t, keys); S_, v, hi = mirror_shapes(xm2, y2, f2, u, 60, 1000, 1880)
        S_ = with_pulses(S_, t, ta)
        S_.append({'c': 'w', 'k': 'text', 'p': (1010, 990), 's': f'u = {u / K:.0f} см   f = 30 см   v = {v / K:+.0f} см   M = {-v / u:+.1f}' if abs(v) < 1e6 else '', 'size': 44})
        return S_
    Anim(sc, ta, c.p(4) - 1.8, mv, cols=('w', 'y', 'p', 'o'))
    # board 3: worked example + infinity
    tE = c.p(4); sc.clear(tE - 1.6, keep=ttl)
    sc.add(T('Пример:  вогнутое,  f = 30 см,  u = 55 см', 100, 250, 62, 'y', tE))
    sc.add(T('{1|v} = {1|f} − {1|u} = {1|30} − {1|55}', 140, 420, 76, 'w', c.t('один делить на вэ равно')))
    sc.add(T('v = 66 см', 140, 570, 76, 'w', c.t('шестьдесят шесть')))
    sc.add(T('M = −{66|55} = −1.2', 620, 570, 76, 'w', c.t('минус один и две')))
    sc.add(T('действительное, перевёрнутое, чуть больше', 140, 690, 56, 'b', c.t('действительное перевернутое чуть')))
    ti = c.p(5)
    sc.add(T('u → ∞:   {1|u} → 0   ⇒   v = f', 140, 880, 70, 'y', c.t('стремится к нулю') - .6))
    xm3, y3 = 1700, 470; sc.add(mirror(xm3, y3, 170, 360, tE + .4)); sc.add(b.line((1240, y3), (1760, y3), col='d', t0=tE + .4, width=3, dash=(18, 10)))
    sc.add(focus(xm3 - 180, y3, '', tE + .6) if False else b.line((xm3 - 180, y3 - 8), (xm3 - 180, y3 + 8), col='y', t0=tE + .6, width=4))
    tb = c.t('параллельный пучок'); ta3 = tE + 1.2
    keys3 = [(ta3, 330), (ti + .5, 330), (tb - .3, 3000)]
    def ex(t):
        u = ease(t, keys3); S_, v, hi = mirror_shapes(xm3, y3, 180, u, 60, 1240, 1880, labels=False)
        return with_pulses(S_, t, ta3)
    Anim(sc, ta3, tb, ex, cols=('w', 'y', 'p', 'o'), fout=.4)
    beam = []
    for k, yy in enumerate((330, 400, 540, 610)):
        it = S([(1240, yy), (xm3, yy), (xm3 - 180, y3)], col='y', t0=tb + k * .25, width=3); it.pts = [(1240, yy), (xm3, yy), (xm3 - 180, y3)]; beam.append(it)
    sc.add(beam); tl3 = c.t('лампа в фонаре')
    pulses(sc, [it.pts for it in beam], tb + 1, tl3)
    pulses(sc, [it.pts[::-1] for it in beam], tl3 + .3, c.p(6) - 1.6, col='o')
    sc.add(T('F', xm3 - 180, y3 + 56, 44, 'y', c.t('собирается в фокусе'), anchor='c'))
    sc.add(T('лампа в фокусе → параллельный пучок', 1450, 760, 40, 'b', c.t('лампа в фонаре'), anchor='c'))
    # board 4: challenge problem
    tP = c.p(6); sc.clear(tP - 1.6, keep=ttl)
    sc.add(T('★ Задача', 100, 240, 72, 'o', tP))
    sc.add(T('h_o = 1 см,  u = 10 см,  изображение мнимое,  h_i = 2.5 см', 100, 340, 56, 'w', c.t('предмет высотой')))
    sc.add(T('Где изображение?  Какое зеркало?', 100, 430, 56, 'w', c.t('где изображение')))
    tsol = c.p(7)
    sc.add(T('мнимое ⇒ прямое:   M = +2.5', 140, 560, 64, 'b', tsol))
    sc.add(T('v = −M·u = −2.5 · 10 = −25 см', 140, 660, 64, 'w', c.t('получаем вэ')))
    sc.add(T('{1|f} = {1|10} + {1|−25} = {3|50}', 140, 800, 72, 'w', c.t('теперь фокус')))
    tf2 = c.t('плюс шестнадцать')
    sc.add(T('f = +16.7 см > 0  ⇒  вогнутое', 140, 950, 70, 'y', tf2)); sc.add(BOX(110, 880, 1060, 990, col='y', t0=c.t('фокус положительный')))
    sc.add(T('зеркало для макияжа', 1450, 950, 50, 'p', c.t('для макияжа'), anchor='c'))
    tm = c.t('для макияжа') - .4; sc.add(axis(1300, 1880, 700, tm)); sc.add(mirror(1560, 700, 190, 200, tm))
    def mk(t):
        S_, v, hi = mirror_shapes(1560, 700, 100, 60, 40, 1300, 1880, labels=False); return with_pulses(S_, t, tm)
    Anim(sc, tm + .4, c.dur - 1.1, mk, cols=('w', 'y', 'p', 'o'))
    sc.clear(c.dur - 1.1); return c, sc


def _deg(v): return math.degrees(math.atan2(-v[1], v[0]))


@scene
def ch4():
    c = Chap(4, holds={1: .8, 2: 1.0, 3: .8, 4: 1.2, 5: 1.6}); sc = b.Scene(c.dur)
    ttl = sc.add(title(sc, '4. Преломление. Закон Снелла'))
    sc.add(T('n = {c|v}', 1080, 290, 90, 'y', c.t('показатель преломления')))
    sc.add(T('вода ≈ 1.33,   стекло ≈ 1.5', 1080, 400, 54, 'w', c.t('у воды')))
    yI = 620; Pa = (250, yI); l = 470; B = (Pa[0] + l, yI)
    t1 = c.p(1)
    sc.add(L((100, yI), (1000, yI), col='b', t0=t1, width=5)); sc.add(FILL([(100, yI), (1000, yI), (1000, 1010), (100, 1010)], 'b', t1 + .3, op=.07))
    sc.add(T('воздух', 820, yI - 24, 44, 'w', t1 + .4)); sc.add(T('стекло', 820, yI + 64, 44, 'w', t1 + .4))
    th1 = math.radians(50); th2 = math.asin(math.sin(th1) / 1.5)
    d1 = (math.sin(th1), math.cos(th1)); d2 = (math.sin(th2), math.cos(th2))
    ct, vt = l * math.sin(th1), l * math.sin(th2)
    P = (B[0] - ct * d1[0], B[1] - ct * d1[1]); Q = (Pa[0] + vt * d2[0], Pa[1] + vt * d2[1])
    back = lambda p, d, s: (p[0] - s * d[0], p[1] - s * d[1]); fwd = lambda p, d, s: (p[0] + s * d[0], p[1] + s * d[1])
    tf = c.t('фронт подходит'); tl = c.t('общая гипотенуза'); tc0 = c.t('цэ тэ'); tv0 = c.t('меньше', after=tc0)
    # moving wavefronts: they slow down and turn as they enter the glass
    n_ = 1.5; sp, lam = 120., 80.; s1, c1, c2 = math.sin(th1), math.cos(th1), math.cos(th2); ytop, ybot = 250, 1000
    def waves(t):
        out = []; ph0 = (t - tf) * sp
        for kk in range(40):
            ph = ph0 - kk * lam + 250
            pts = []
            for yy in np.linspace(ytop, ybot, 60):
                x = (ph - (yy - yI) * (c1 if yy <= yI else n_ * c2)) / s1
                if 100 <= x <= 1000: pts.append((x, yy))
                elif pts: break
            if len(pts) > 1: out.append({'c': 'w', 'k': 'line', 'p': pts, 'w': 3, 'op': .85})
        for x0 in (330, 650):
            a_ = (x0 - (yI - ytop) * math.tan(th1), ytop); g_ = (x0 + (ybot - yI) * math.tan(th2), ybot)
            out.append({'c': 'y', 'k': 'arrow', 'p': [a_, (x0, yI), g_], 'w': 4})
        return out
    Anim(sc, tf - .2, tl - 1.2, waves, cols=('w', 'y'), fout=.6)
    sc.add(T('быстрее', 820, 420, 44, 'o', tc0)); sc.add(T('медленнее', 800, 900, 44, 'p', tv0))
    tb = tl - 1.0
    sc.add(A(back(Pa, d1, 200), Pa, col='y', t0=tb, width=4)); sc.add(A(back(P, d1, 200), P, col='y', t0=tb + .2, width=4))
    sc.add(L(Pa, P, col='w', t0=tb + .5, width=5)); sc.add(T('фронт', (Pa[0] + P[0]) / 2 - 150, (Pa[1] + P[1]) / 2 - 10, 42, 'w', tb + .7))
    tc = c.t('в воздухе синус') - 1.2; sc.add(L(P, B, col='o', t0=tc, width=5)); sc.add(T('c·t', (P[0] + B[0]) / 2 + 18, (P[1] + B[1]) / 2, 50, 'o', tc))
    tv = tc + .8; sc.add(L(Pa, Q, col='p', t0=tv, width=5)); sc.add(T('v·t', (Pa[0] + Q[0]) / 2 - 100, (Pa[1] + Q[1]) / 2 + 30, 50, 'p', tv))
    sc.add(L(Q, B, col='w', t0=tv + .6, width=5))
    sc.add(A(Q, fwd(Q, d2, 230), col='y', t0=tv + .9, width=4)); sc.add(A(B, fwd(B, d2, 230), col='y', t0=tv + 1.1, width=4))
    sc.add(L(Pa, B, col='y', t0=tl, width=7)); sc.add(T('l', (Pa[0] + B[0]) / 2, yI + 6, 50, 'y', tl + .3, anchor='c'))
    sc.add(FILL([Pa, P, B], 'o', tl + .6, op=.12)); sc.add(FILL([Pa, Q, B], 'p', tl + .9, op=.12))
    sc.add(ARC(Pa, 90, 0, math.degrees(th1), col='w', t0=tl + 1.2, width=3)); sc.add(T('θ_1', Pa[0] + 100, yI - 30, 46, 'w', tl + 1.3))
    sc.add(ARC(B, 90, 180, 180 + math.degrees(th2), col='w', t0=tl + 1.4, width=3)); sc.add(T('θ_2', B[0] - 170, yI + 54, 46, 'w', tl + 1.5))
    sc.add(T('sin θ_1 = {c t|l}', 1080, 560, 70, 'w', c.t('в воздухе синус')))
    sc.add(T('sin θ_2 = {v t|l}', 1480, 560, 70, 'w', c.t('в стекле вэ тэ')))
    sc.add(T('{sin θ_1|sin θ_2} = {c|v} = {n_2|n_1}', 1080, 740, 74, 'w', c.t('делим одно')))
    ts = c.t('закон снелла'); sc.add(T('n_1 sin θ_1 = n_2 sin θ_2', 1100, 920, 80, 'y', ts)); sc.add(BOX(1070, 840, 1850, 960, col='y', t0=ts + 2.4))
    sc.add(T('часть фронта тормозит раньше → фронт поворачивает', 110, 1060, 44, 'b', c.t('одна его часть')))
    # plate stack
    tP = c.p(4); sc.clear(tP - 1.6, keep=ttl)
    sc.add(T('★ Задача', 900, 250, 70, 'o', tP))
    sc.add(T('луч под 45°:  n = 1.5,  затем n = 2,  затем воздух', 900, 340, 48, 'w', c.t('луч падает')))
    sc.add(T('Под каким углом выйдет?', 900, 420, 48, 'w', c.t('под каким углом')))
    ys = (420, 580, 740)
    sc.add(FILL([(120, ys[0]), (820, ys[0]), (820, ys[1]), (120, ys[1])], 'b', c.t('сначала эн'), op=.10))
    sc.add(FILL([(120, ys[1]), (820, ys[1]), (820, ys[2]), (120, ys[2])], 'b', c.t('потом два'), op=.2))
    for yy in ys: sc.add(L((120, yy), (820, yy), col='b', t0=c.t('луч падает') + .3, width=3))
    sc.add(T('1.5', 760, ys[0] + 90, 44, 'b', c.t('сначала эн'))); sc.add(T('2', 770, ys[1] + 90, 44, 'b', c.t('потом два')))
    E0 = (330, ys[0]); a1, a2 = math.radians(28.13), math.radians(20.70)
    E1 = (E0[0] + 160 * math.tan(a1), ys[1]); E2 = (E1[0] + 160 * math.tan(a2), ys[2]); E3 = (E2[0] + 220, ys[2] + 220)
    tr = c.p(5)
    sc.add(S([(E0[0] - 170, E0[1] - 170), E0], col='y', t0=c.t('луч падает') + .6, width=5))
    sc.add(S([E0, E1], col='y', t0=c.t('в первой пластине'), width=5)); sc.add(S([E1, E2], col='y', t0=c.t('во второй'), width=5))
    sc.add(A(E2, E3, col='y', t0=c.t('на выходе'), width=5))
    pulses(sc, [[(E0[0] - 170, E0[1] - 170), E0, E1, E2, E3]], c.t('на выходе') + 1.2, c.dur - 1.1)
    for p, tt in ((E0, c.t('луч падает') + .6), (E2, c.t('на выходе'))): sc.add(L((p[0], p[1] - 110), (p[0], p[1] + 110), col='d', t0=tt, width=2, dash=(10, 8)))
    sc.add(T('45°', E0[0] - 110, E0[1] - 60, 44, 'w', c.t('луч падает') + 1)); sc.add(T('28.1°', E0[0] + 20, E0[1] + 120, 40, 'w', c.t('в первой пластине')))
    sc.add(T('20.7°', E1[0] + 20, E1[1] + 120, 40, 'w', c.t('во второй'))); sc.add(T('45°', E2[0] + 40, E2[1] + 150, 44, 'y', c.t('на выходе')))
    sc.add(S([E0, (E0[0] + 560, E0[1] + 560)], col='d', t0=c.t('смещается вбок'), width=3, dash=(12, 10)))
    sc.add(T('смещение', 680, 1020, 44, 'd', c.t('смещается вбок')))
    sc.add(T('1·sin 45° = 1.5 sin θ_1  →  θ_1 = 28.1°', 900, 560, 52, 'w', c.t('в первой пластине')))
    sc.add(T('1.5 sin 28.1° = 2 sin θ_2  →  θ_2 = 20.7°', 900, 650, 52, 'w', c.t('во второй')))
    sc.add(T('2 sin 20.7° = 1·sin θ_3  →  θ_3 = 45°', 900, 740, 52, 'w', c.t('на выходе')))
    tk = c.t('сохраняется'); sc.add(T('n sin θ = const', 1000, 890, 80, 'y', tk)); sc.add(BOX(970, 810, 1560, 930, col='y', t0=tk + 1.4))
    sc.add(T('пластины не важны!', 1000, 1010, 52, 'p', c.t('вообще не важны')))
    sc.clear(c.dur - 1.1); return c, sc


@scene
def ch5():
    c = Chap(5, holds={1: .8, 2: 1.0}); sc = b.Scene(c.dur)
    ttl = sc.add(title(sc, '5. Полное внутреннее отражение'))
    O = (560, 470); t0 = c.p(0) + .3
    sc.add(L((100, O[1]), (1000, O[1]), col='b', t0=t0, width=5)); sc.add(FILL([(100, O[1]), (1000, O[1]), (1000, 800), (100, 800)], 'b', t0 + .3, op=.10))
    sc.add(T('воздух  n_2', 110, O[1] - 30, 42, 'w', t0 + .4)); sc.add(T('стекло  n_1', 110, O[1] + 70, 42, 'w', t0 + .4))
    sc.add(L((O[0], O[1] - 280), (O[0], O[1] + 300), col='d', t0=t0 + .6, width=2, dash=(10, 8)))
    tA, t90, tM = c.p(0) + 1.5, c.t('девяносто градусов'), c.t('больше критического')
    tEnd = c.dur - 1.0
    def ang(t): return float(np.interp(t, [tA, t90, tM, tM + 1.6], [12, 41.81, 41.81, 58]))
    def inc(t, d):
        if t < tA or t > tEnd: return None
        q = math.radians(ang(t)); s = (O[0] - 330 * math.sin(q), O[1] + 330 * math.cos(q))
        d.line([s, O], fill=255, width=5); return 'y'
    def refr(t, d):
        if t < tA or t > tEnd: return None
        q = math.radians(ang(t)); sp = 1.5 * math.sin(q)
        if sp > 1.0001: return None
        p = math.asin(min(1, sp)); d.line([O, (O[0] + 330 * math.sin(p), O[1] - 330 * math.cos(p))], fill=255, width=5); return 'y'
    def refl(t, d):
        if t < tA or t > tEnd: return None
        q = math.radians(ang(t)); sp = 1.5 * math.sin(q); a = 255 if sp > 1 else int(80 + 100 * sp)
        d.line([O, (O[0] + 330 * math.sin(q), O[1] + 330 * math.cos(q))], fill=a, width=5); return 'p'
    def lab(t, d):
        if t < tA or t > tEnd: return None
        d.text((O[0] + 150, O[1] + 200), f'θ = {ang(t):.0f}°', font=b.font(54, 1), fill=255); return 'w'
    for f in (inc, refr, refl, lab): sc.dynamic(f)
    sc.add(T('90°', O[0] + 250, O[1] - 20, 48, 'y', t90)); sc.add(T('θ_c', O[0] - 90, O[1] + 120, 50, 'o', c.t('называется критическим')))
    sc.add(T('n_1 sin θ_c = n_2 sin 90°', 1060, 330, 62, 'w', c.t('подставляем')))
    tc = c.t('синус тета цэ'); sc.add(T('sin θ_c = {n_2|n_1}', 1100, 480, 84, 'y', tc)); sc.add(BOX(1070, 390, 1560, 520, col='y', t0=tc + 1.6))
    sc.add(T('θ > θ_c  →  100% отражение', 1060, 620, 58, 'p', c.t('больше критического')))
    sc.add(T('стекло:  sin θ_c = {1|1.5}  →  θ_c = 41.8°', 1060, 760, 58, 'w', c.t('для стекла')))
    # fibre
    tf = c.t('оптоволокну'); y1, y2 = 880, 1000
    sc.add(L((120, y1), (1800, y1), col='b', t0=tf - .8, width=4)); sc.add(L((120, y2), (1800, y2), col='b', t0=tf - .8, width=4))
    sc.add(FILL([(120, y1), (1800, y1), (1800, y2), (120, y2)], 'b', tf - .5, op=.10))
    zz = [(120, 960)]; x, up = 120 + 40 / math.tan(math.radians(14)) * .5, True
    dx = 120 / math.tan(math.radians(20)) * 1.0
    x = 120 + (960 - y1) / math.tan(math.radians(20))
    while x < 1800: zz.append((x, y1 if up else y2)); up = not up; x += dx
    zz.append((1800, zz[-1][1] + (1800 - zz[-1][0]) * math.tan(math.radians(20)) * (1 if not up else -1)))
    sc.add(S(zz, col='y', t0=tf - .3, width=4, speed=1300)); pulses(sc, [zz], tf + .8, c.dur - 1.1, speed=420, gap=240); sc.add(T('оптоволокно', 130, 1058, 44, 'w', tf))
    sc.add(T('эндоскоп', 1600, 1058, 44, 'p', c.t('эндоскоп')))
    sc.clear(c.dur - 1.1); return c, sc


@scene
def ch6():
    c = Chap(6, holds={1: .8, 2: 2.6, 3: 1.0}); sc = b.Scene(c.dur)
    ttl = sc.add(title(sc, '6. Линзы'))
    y = 520; x1, f1 = 480, 260
    t0 = c.t('изогнутыми'); sc.add(axis(120, 960, y, t0)); sc.add(lens(x1, y, 190, t0 + .3, 'conv', w=34))
    tr = c.t('каждая граница'); P6, D6 = [], []
    for k, o in enumerate((-130, -65, 65, 130)):
        pa, pb = (x1 - 30 + 30 * (o / 190) ** 2 * 0, y + o), (x1 + 30, y + o * .9)
        pp = [(140, y + o), (x1 - 28 * (1 - (o / 190) ** 2), y + o), (x1 + 28 * (1 - (o / 190) ** 2), y + o * .93), (x1 + f1, y)]
        sc.add(S(pp, col='y', t0=tr + k * .3, width=4)); P6.append(pp)
    sc.add(T('каждая граница — Снелл', 160, 860, 50, 'w', tr + .5))
    tc = c.t('собирающая линза'); sc.add(focus(x1 + f1, y, 'F', tc + .5)); sc.add(T('собирающая:  f > 0', 160, 780, 58, 'y', tc))
    x2, f2 = 1400, 240; td = c.t('рассеивающая')
    sc.add(axis(1020, 1860, y, td)); sc.add(lens(x2, y, 190, td + .2, 'div', w=30))
    for k, o in enumerate((-130, -65, 65, 130)):
        q = (x2, y + o); dirx, diry = f2, o; s_ = 380 / math.hypot(dirx, diry)
        pp = [(1040, y + o), q, (x2 + dirx * s_, y + o + diry * s_)]; sc.add(S(pp, col='y', t0=td + .6 + k * .3, width=4)); D6.append(pp)
        sc.add(S([q, (x2 - f2, y)], col='p', t0=td + 2 + k * .2, width=3, dash=(12, 9)))
    sc.add(focus(x2 - f2, y, 'F', td + 2.2)); sc.add(T('рассеивающая:  f < 0', 1080, 780, 58, 'p', c.t('эф отрицательно')))
    tP = c.p(2); sc.clear(tP - 1.6, keep=ttl)
    pulses(sc, P6, tr + 2, tP - 1.6); pulses(sc, D6, td + 2.5, tP - 1.6)
    sc.add(T('P = {1|f}', 140, 330, 96, 'y', c.t('оптическая сила'))); sc.add(T('[дптр],  f в метрах', 520, 320, 54, 'w', c.t('в диоптриях')))
    sc.add(T('f = +5 см  →  P = {1|0.05 м} = +20 дптр', 140, 500, 64, 'w', c.t('плюс пять')))
    tl = c.t('формулы тонкой линзы')
    sc.add(T('P = {1|f} = (n − 1)({1|R_1} − {1|R_2})', 140, 720, 84, 'w', tl)); sc.add(BOX(110, 620, 1140, 790, col='y', t0=tl + 4))
    tb = c.t('чем сильнее')
    xL, yL = 1320, 460; sc.add(axis(1180, 1880, yL, tl))
    def bend(t):
        w = ease(t, [(tl + 1, 14)] + [(tl + 1 + 2.6 * j, (48 if j % 2 else 14)) for j in range(1, 14)])
        fpx = 4600 / w; out = []; ss = np.linspace(-1, 1, 30)
        Lp = [(xL - w * (1 - q * q), yL + 150 * q) for q in ss]; Rp = [(xL + w * (1 - q * q), yL - 150 * q) for q in ss]
        out.append({'c': 'b', 'k': 'line', 'p': Lp + Rp + [Lp[0]], 'w': 4})
        for o in (-110, -55, 55, 110):
            F_ = (xL + fpx, yL); e = (F_[0] + 160, yL - o * 160 / fpx)
            out.append({'c': 'y', 'k': 'line', 'p': [(1190, yL + o), (xL, yL + o), F_, e], 'w': 3})
        out += [{'c': 'y', 'k': 'dot', 'p': (xL + fpx, yL), 'r': 6, 'glow': False}, {'c': 'y', 'k': 'text', 'p': (xL + fpx, yL + 70), 's': 'F', 'size': 46, 'anchor': 'c'},
                {'c': 'w', 'k': 'text', 'p': (1530, 720), 's': 'слабо изогнута' if w < 30 else 'сильно изогнута', 'size': 46, 'anchor': 'c'}]
        return with_pulses(out, t, tl)
    Anim(sc, tl + .5, c.dur - 1.1, bend, cols=('b', 'y', 'w'))
    sc.add(T('сильнее изогнута → короче f', 140, 930, 58, 'b', tb + .4))
    sc.clear(c.dur - 1.1); return c, sc


@scene
def ch7():
    c = Chap(7, holds={1: 1.2, 2: 1.2, 3: 1.4, 4: 1.4}); sc = b.Scene(c.dur)
    ttl = sc.add(title(sc, '7. Изображение в линзе'))
    y, xl, f, u, h = 560, 860, 220, 400, 140
    t0 = c.p(0) + .4
    sc.add(axis(120, 1820, y, t0)); sc.add(thin(xl, y, 230, t0 + .3)); sc.add(focus(xl - f, y, 'F', t0 + .8)); sc.add(focus(xl + f, y, "F'", t0 + .9))
    sc.add(T('{1|f} = {1|u} + {1|v}', 1280, 250, 60, 'w', c.t('те же два')))
    sc.add(T('M = −{v|u}', 1610, 250, 60, 'w', c.t('те же два') + .6))
    sc.add(obj(xl - u, y, h, c.t('те же три'), 'w'))
    for w, ph in ((1, 'параллельный идет'), (3, 'через передний фокус'), (2, 'через центр линзы')):
        it, v, hi = lens_rays(xl, y, u, f, h, c.t(ph), which=(w,), cols=({1: 'y', 2: 'g', 3: 'p'}[w],), reach=1800); sc.add(it)
    sc.add(obj(xl + v, y, hi, c.t('не отклоняется') + .6, 'o'))
    ts = c.p(1)
    for it in sc.items[:]:
        if it.t0 >= c.t('те же три') - .05 and it.kind != 'text': it.hide = ts + .3
    tl_ = c.t('если слева'); K = 11.
    keys = [(ts + .3, 400), (c.t('справа от линзы') + 1.5, 300), (tl_ - 1.2, 250), (tl_ + .3, 110), (tl_ + 3, 110), (tl_ + 6, 400)]
    kk = tl_ + 6
    while kk < c.p(2): keys += [(kk + 3, 260), (kk + 5, 110), (kk + 8, 400)]; kk += 8
    def live(t):
        u_ = ease(t, keys); S_, v_, hi_ = lens_shapes(xl, y, f, u_, h, 1800, left=130)
        S_ = with_pulses(S_, t, ts)
        S_.append({'c': 'w', 'k': 'text', 'p': (140, 1035), 's': f'u = {u_ / K:.0f} см     f = 20 см     v = {v_ / K:+.0f} см' if abs(v_) < 1e5 else f'u = {u_ / K:.0f} см     f = 20 см     v → ∞', 'size': 50})
        return S_
    Anim(sc, ts + .3, c.p(2) - 1.6, live, cols=('w', 'y', 'p', 'o'), fin=0)
    sc.add(T('предмет слева:  u > 0', 140, 930, 50, 'w', ts))
    sc.add(T('справа:  v > 0  действительное', 700, 930, 50, 'o', c.t('справа от линзы')))
    sc.add(T('слева:  v < 0  мнимое', 1400, 930, 50, 'p', c.t('если слева')))
    # projector
    tP = c.p(2); sc.clear(tP - 1.6, keep=ttl)
    sc.add(T('Проектор:  слайд 35 мм  →  1 м на экране в 10 м,  перевёрнуто', 100, 250, 54, 'y', tP + .3))
    sc.add(T('M = −{1 м|0.035 м} ≈ −28.6', 140, 420, 72, 'w', c.t('значит эм')))
    sc.add(T('u = {v|28.6} ≈ {10 м|28.6} ≈ 35 см', 140, 580, 72, 'w', c.t('отсюда у')))
    tf = c.t('из уравнения линзы')
    sc.add(T('{1|f} = {1|0.35} + {1|10}  →  f ≈ 33.7 см', 140, 740, 72, 'w', tf)); sc.add(BOX(110, 650, 1080, 790, col='y', t0=tf + 3))
    tn = c.p(3)
    sc.add(T('слайд на 20 см < f:', 140, 880, 56, 'w', tn + .2))
    sc.add(T('{1|v} = {1|33.7} − {1|20}  →  v ≈ −49 см', 140, 1000, 64, 'p', c.t('минус сорок девять')))
    xl2, y2, f2, scr = 1250, 560, 150, 1860; tq = tP + .8
    sc.add(axis(1000, 1880, y2, tq)); sc.add(thin(xl2, y2, 150, tq + .2)); sc.add(focus(xl2 - f2, y2, 'F', tq + .4))
    sc.add(L((scr, 330), (scr, 800), col='w', t0=tq + .5, width=6)); sc.add(T('экран', scr - 10, 860, 42, 'w', tq + .6, anchor='r'))
    sc.add(CIR((1000, y2 - 20), 26, col='o', t0=tq + .6, width=3)); sc.add(T('лампа', 1000, 440, 38, 'o', tq + .7, anchor='c'))
    tm_ = c.t('минус сорок девять')
    def proj(t):
        u_ = ease(t, [(tq + 1, 199), (tn + .8, 199), (tm_ - .5, 75)])
        S_, v_, hi_ = lens_shapes(xl2, y2, f2, u_, 45, scr, left=1000, screen=scr, labels=False); return with_pulses(S_, t, tq + 1)
    Anim(sc, tq + 1, c.dur - 1.1, proj, cols=('w', 'y', 'p', 'o'))
    sc.add(T('на экране — ничего', 1500, 880, 50, 'p', c.t('на экране', after=c.p(3)), anchor='c'))
    sc.clear(c.dur - 1.1); return c, sc


@scene
def ch8():
    c = Chap(8, holds={1: .8, 2: 1.0, 3: 1.2, 4: 1.6, 5: 1.6, 6: 1.6, 7: 1.0}); sc = b.Scene(c.dur)
    ttl = sc.add(title(sc, '8. Глаз и очки'))
    E0 = (640, 560); R = 230; t0 = c.p(0) + .2
    sc.add(CIR(E0, R, col='w', t0=t0, width=4))
    sc.add(ARC((E0[0] - 170, E0[1]), 110, 130, 230, col='b', t0=t0 + .8, width=4)); sc.add(T('роговица', 250, 380, 44, 'b', c.t('роговица')))
    hr = lens(E0[0] - 140, E0[1], 80, c.t('хрусталик'), 'conv', w=26); sc.add(hr); sc.add(T('хрусталик', 420, 760, 44, 'b', c.t('хрусталик')))
    sc.add(ARC(E0, R, -50, 50, col='p', t0=c.t('на сетчатке') - .8, width=8)); sc.add(T('сетчатка', 880, 360, 44, 'p', c.t('на сетчатке') - .6))
    tr = c.t('одна собирающая'); ox, h = 160, 110; xl = E0[0] - 140; xi = E0[0] + R - 4
    hi = -h * (xi - xl) / (xl - ox)
    st8 = [obj(ox, E0[1], h, tr, 'w'), S([(ox, E0[1] - h), (xl, E0[1] - h), (xi, E0[1] - hi)], col='y', t0=tr + .5, width=3),
           S([(ox, E0[1] - h), (xl, E0[1]), (xi, E0[1] - hi)], col='y', t0=tr + .9, width=3), obj(xi - 8, E0[1], hi, c.t('на сетчатке'), 'o', width=4), hr]
    sc.add(st8); tA = c.p(1) + .3
    for it in st8:
        for x in (it if isinstance(it, list) else [it]): x.hide = tA
    ey = E0[1]; keys = [(tA, 160)]
    for j in range(1, 12): keys.append((tA + 3 * j, 330 if j % 2 else 90))
    def acc(t):
        ox_ = ease(t, keys); w = 16 + 26 * (ox_ - 90) / 240; hi_ = -h * (xi - xl) / (xl - ox_); qs = np.linspace(-1, 1, 24)
        Lp = [(xl - w * (1 - q * q), ey + 80 * q) for q in qs]; Rp = [(xl + w * (1 - q * q), ey - 80 * q) for q in qs]
        out = [{'c': 'b', 'k': 'line', 'p': Lp + Rp + [Lp[0]], 'w': 4}, {'c': 'w', 'k': 'arrow', 'p': [(ox_, ey), (ox_, ey - h)], 'w': 5},
               {'c': 'y', 'k': 'line', 'p': [(ox_, ey - h), (xl, ey - h), (xi, ey - hi_)], 'w': 3}, {'c': 'y', 'k': 'line', 'p': [(ox_, ey - h), (xl, ey), (xi, ey - hi_)], 'w': 3},
               {'c': 'o', 'k': 'arrow', 'p': [(xi - 8, ey), (xi - 8, ey - hi_)], 'w': 4},
               {'c': 'w', 'k': 'text', 'p': (560, 1000), 's': 'близко: хрусталик толще' if ox_ > 210 else 'далеко: хрусталик тоньше', 'size': 46, 'anchor': 'c'}]
        return with_pulses(out, t, tA)
    Anim(sc, tA, c.p(2) - 1.6, acc, cols=('b', 'w', 'y', 'o'), fin=0)
    sc.add(T('f ≈ 17 мм', 520, 900, 52, 'w', c.t('семнадцати')))
    sc.add(T('аккомодация:  хрусталик меняет форму', 1020, 480, 48, 'w', c.t('аккомодация')))
    sc.add(T('дальняя точка:  ∞', 1060, 600, 58, 'y', c.t('дальняя точка')))
    td = c.t('ближняя'); sc.add(T('ближняя точка:  D = 25 см', 1060, 700, 58, 'y', td)); sc.add(BOX(1030, 630, 1720, 730, col='y', t0=c.t('обозначают дэ')))
    # corrections
    tC = c.p(2); sc.clear(tC - 1.6, keep=ttl)
    ya = 400; xl = 700
    sc.add(T('близорукость', 110, 260, 56, 'o', tC)); sc.add(axis(120, 1100, ya, tC + .2)); sc.add(thin(xl, ya, 110, tC + .4, 'div'))
    for k, o in enumerate((-70, 70)):
        q = (xl, ya + o); pp = [(180, ya + o), q, (xl + 360, ya + o + o * 360 / 340)]; sc.add(S(pp, col='y', t0=c.t('на бесконечности') + k * .3, width=4))
        pulses(sc, [pp], c.t('на бесконечности') + 1.5, c.p(3) - 1.6)
        sc.add(S([q, (xl - 340, ya)], col='p', t0=c.t('мнимое изображение в его дальней') + k * .3, width=3, dash=(12, 9)))
    sc.add(focus(xl - 340, ya, 'дальняя', c.t('мнимое изображение в его дальней')))
    sc.add(T('∞  →  мнимое в дальней точке', 1180, ya + 16, 52, 'w', c.t('мнимое изображение в его дальней')))
    yb = 820; t2 = c.t('у дальнозоркого')
    sc.add(T('дальнозоркость', 110, 680, 56, 'o', t2)); sc.add(axis(120, 1100, yb, t2 + .2)); sc.add(thin(xl, yb, 110, t2 + .4, 'conv'))
    sc.add(obj(xl - 160, yb, 60, c.t('предмет на двадцати'), 'w'))
    it, v, hi = lens_rays(xl, yb, 160, 280, 60, c.t('предмет на двадцати') + .5, which=(1, 2), reach=1080); sc.add(it)
    pulses(sc, ray_paths(it), c.t('предмет на двадцати') + 2, c.p(3) - 1.6)
    sc.add(obj(xl + v, yb, hi, c.t('в его ближней'), 'p', dash=(12, 8)))
    sc.add(T('25 см  →  мнимое в ближней точке', 1180, yb + 16, 52, 'w', c.t('в его ближней')))
    # problem
    tP = c.p(3); sc.clear(tP - 1.6, keep=ttl)
    stm = [T('★ Задача:  дальняя точка 250 см,  ближняя 15 см', 100, 250, 60, 'o', tP), T('Кто он?  Какие очки?  Где ближняя точка в очках?', 100, 335, 50, 'w', c.t('дальнозоркий он'))]
    sc.add(stm)
    tS = c.p(4)
    sc.add(T('дальняя ≠ ∞  →  близорукость', 100, 460, 54, 'b', tS))
    sc.add(T('u = ∞,   v = −250 см', 100, 570, 60, 'w', c.t('предмет на бесконечности', after=tS)))
    sc.add(T('{1|f} = 0 + {1|−2.5 м}', 100, 710, 70, 'w', c.t('один делить на эф равно нулю')))
    sc.add(T('f = −2.5 м', 100, 850, 66, 'w', c.t('минус два с половиной', after=c.t('один делить на эф равно нулю') + 2)))
    tq = c.t('ноль целых четыре'); sc.add(T('P = −0.4 дптр', 100, 960, 72, 'y', tq)); sc.add(BOX(70, 890, 560, 990, col='y', t0=tq + 1.2))
    sc.add(T('рассеивающая', 600, 960, 52, 'y', c.t('рассеивающая линза')))
    # picture: glasses make rays from infinity look as if they come from the far point
    tg = tS + .8; ey2 = (1740, 680); FP = (1150, 680); xs = 1480
    sc.add(CIR(ey2, 100, col='w', t0=tg, width=4)); sc.add(ARC(ey2, 100, -45, 45, col='p', t0=tg + .4, width=7)); sc.add(lens(1665, 680, 50, tg + .5, 'conv', w=14))
    sc.add(thin(xs, 680, 120, tg + .7, 'div')); sc.add(T('очки', xs, 540, 44, 'b', tg + .8, anchor='c'))
    sc.add(b.line((1060, 680), (1860, 680), col='d', t0=tg + .2, width=2, dash=(14, 10)))
    gp = []
    for k_, o in enumerate((-55, 55)):
        pp = [(1060, 680 + o), (xs, 680 + o), (1665, 680 + o * (1665 - FP[0]) / (xs - FP[0])), (ey2[0] + 98, 680)]
        sc.add(S(pp, col='y', t0=tg + 1.2 + k_ * .3, width=4)); gp.append(pp)
        sc.add(S([(xs, 680 + o), FP], col='p', t0=c.t('минус двухстах') + k_ * .3, width=3, dash=(12, 9)))
    sc.add(focus(FP[0], 680, '250 см', c.t('минус двухстах'), col='p'))
    pulses(sc, gp, tg + 2.5, c.p(5) - 1.6)
    tT = c.p(5); sc.clear(tT - 1.6, keep=ttl + stm)
    sc.add(T('ловушка!  в очках:  v = −15 см', 100, 460, 54, 'p', tT))
    sc.add(T('{1|u} = {1|f} − {1|v}', 100, 600, 66, 'w', c.t('один делить на у равно')))
    sc.add(T('= −{1|250} + {1|15}', 160, 740, 66, 'w', c.t('минус одна двухсотпятидесятая')))
    tu = c.t('почти шестнадцать'); sc.add(T('u ≈ 16 см', 100, 870, 72, 'y', tu)); sc.add(BOX(70, 800, 420, 900, col='y', t0=tu + 1))
    # distance bars: what he sees sharply
    X = lambda d: 1080 + 720 * math.log10(d / 10) / math.log10(400 / 10)
    sc.add(b.line((1060, 700), (1880, 700), col='d', t0=tT + .5, width=2))
    for d_ in (10, 25, 50, 100, 250):
        sc.add(b.line((X(d_), 692), (X(d_), 708), col='d', t0=tT + .6, width=2)); sc.add(T(str(d_), X(d_), 750, 36, 'd', tT + .7, anchor='c'))
    sc.add(T('см', 1860, 750, 36, 'd', tT + .7, anchor='c'))
    sc.add(T('без очков', 1060, 520, 46, 'w', tT + 1)); sc.add(S([(X(15), 560), (X(250), 560)], col='w', t0=tT + 1.3, width=14, speed=300))
    sc.add(T('15', X(15), 610, 38, 'w', tT + 1.3, anchor='c')); sc.add(T('250', X(250), 610, 38, 'w', tT + 2.8, anchor='c'))
    t6 = c.p(6); sc.add(T('в очках', 1060, 850, 46, 'b', t6)); sc.add(S([(X(16), 890), (1880, 890)], col='b', t0=t6 + .3, width=14, speed=300, arrow=True))
    sc.add(T('16', X(16), 945, 38, 'b', t6 + .3, anchor='c')); sc.add(T('∞', 1860, 945, 44, 'b', t6 + 2.5, anchor='c'))
    sc.add(T('чётко:  16 см … ∞', 100, 990, 60, 'b', t6))
    sc.clear(c.dur - 1.1); return c, sc


@scene
def ch9():
    c = Chap(9, holds={1: .8, 2: 1.0, 3: 1.4, 4: 1.4}); sc = b.Scene(c.dur)
    ttl = sc.add(title(sc, '9. Угловой размер и лупа'))
    y1, xe = 470, 1000; t0 = c.p(0) + .2
    def eye(x, y, t): return [CIR((x, y), 30, col='w', t0=t, width=3), CIR((x - 12, y), 10, col='w', t0=t + .2, width=5)]
    sc.add(axis(150, 1040, y1, t0)); sc.add(eye(xe, y1, t0 + .2))
    st9 = [obj(300, y1, 110, t0 + .5, 'w'), S([(300, y1 - 110), (xe - 30, y1)], col='y', t0=c.t('а угол'), width=3),
           ARC((xe - 30, y1), 150, 180, 180 - math.degrees(math.atan(110 / 670)), col='y', t0=c.t('а угол') + .8, width=3), T('α', xe - 230, y1 - 14, 54, 'y', c.t('а угол') + .9)]
    sc.add(st9); ta9 = c.t('а угол') + 1.6
    for it in st9:
        for x in (it if isinstance(it, list) else [it]): x.hide = ta9
    keys9 = [(ta9, 300)]; kk = ta9
    while kk + 5 < c.p(1): keys9 += [(kk + 2.5, 720), (kk + 5, 300)]; kk += 5
    def ang9(t):
        ox_ = ease(t, keys9); e_ = (xe - 30, y1); a_ = math.degrees(math.atan(110 / (e_[0] - ox_)))
        out = [{'c': 'w', 'k': 'arrow', 'p': [(ox_, y1), (ox_, y1 - 110)], 'w': 5}, {'c': 'y', 'k': 'line', 'p': [(ox_, y1 - 110), e_], 'w': 3},
               {'c': 'y', 'k': 'arc', 'p': (e_, 150), 'a0': 180 - a_, 'a1': 180, 'w': 3}, {'c': 'y', 'k': 'text', 'p': (e_[0] - 250, y1 - 6), 's': f'{a_:.0f}°', 'size': 50, 'anchor': 'c'}]
        return with_pulses(out, t, ta9)
    Anim(sc, ta9, c.dur - 1.1, ang9, cols=('w', 'y'), fin=0)
    sc.add(S([(300, y1 + 60), (xe - 30, y1 + 60)], col='d', t0=c.t('в ближней точке'), width=3, arrow=True)); sc.add(T('D = 25 см', 560, y1 + 110, 46, 'd', c.t('в ближней точке')))
    sc.add(T('важен угол, а не высота', 160, 250, 52, 'b', c.t('именно угол')))
    y2 = 860; t2 = c.t('лупа позволяет')
    sc.add(axis(150, 1040, y2, t2)); sc.add(eye(xe, y2, t2)); sc.add(thin(900, y2, 120, t2 + .3)); sc.add(obj(780, y2, 110, t2 + .6, 'w'))
    sc.add(S([(780, y2 - 110), (xe - 30, y2)], col='o', t0=t2 + 1.2, width=3)); pulses(sc, [[(780, y2 - 110), (xe - 30, y2)]], t2 + 2, c.dur - 1.1, speed=180, gap=110)
    sc.add(ARC((xe - 30, y2), 120, 180, 180 - math.degrees(math.atan(110 / 190)), col='o', t0=c.t('большим углом'), width=3))
    sc.add(T('β', xe - 190, y2 - 30, 54, 'o', c.t('большим углом')))
    tm = c.t('угловое увеличение'); sc.add(T('M_A = {β|α}', 1180, 330, 90, 'y', tm)); sc.add(BOX(1150, 230, 1560, 370, col='y', t0=tm + 1.6))
    sc.add(T('изобр. на ∞:   M_A = {D|f}', 1150, 520, 62, 'w', c.t('если изображение на бесконечности')))
    sc.add(T('в ближней точке:   M_A = {D|f} + 1', 1150, 660, 62, 'w', c.t('если в ближней')))
    tE = c.p(3)
    sc.add(T('2 мм,  f = 5 см:', 1150, 790, 54, 'b', tE))
    sc.add(T('α = {2|250} = 0.008 рад', 1150, 900, 58, 'w', c.t('глазом')))
    sc.add(T('β = ({25|5} + 1)·α = 0.048 рад', 1150, 1020, 58, 'y', c.t('в шесть раз')))
    sc.clear(c.dur - 1.1); return c, sc


@scene
def ch10():
    c = Chap(10, holds={1: .8, 2: 1.2, 3: 1.4, 4: 1.6, 5: 1.6, 6: 1.6, 7: 1.6}); sc = b.Scene(c.dur)
    ttl = sc.add(title(sc, '10. Системы из двух линз'))
    y, x1, x2 = 540, 520, 1260; t0 = c.p(0) + .2
    sc.add(axis(120, 1820, y, t0)); sc.add(thin(x1, y, 200, t0 + .3)); sc.add(thin(x2, y, 200, t0 + .5))
    sc.add(T('1', x1 + 40, y - 170, 50, 'b', t0 + .6)); sc.add(T('2', x2 + 40, y - 170, 50, 'b', t0 + .7))
    sc.add(obj(x1 - 260, y, 100, t0 + .8, 'w'))
    it, v1, h1 = lens_rays(x1, y, 260, 170, 100, t0 + 1.2, which=(1, 2), reach=x1 + 560); sc.add(it); pulses(sc, ray_paths(it), t0 + 3, c.p(2) - 1.6)
    ti = c.t('промежуточным') - .6; sc.add(obj(x1 + v1, y, h1, ti, 'o')); sc.add(T('промежуточное', x1 + v1, y + 250, 44, 'o', ti, anchor='c'))
    sc.add(T('= предмет для линзы 2', x1 + v1, y + 300, 40, 'o', ti + .6, anchor='c'))
    tL = c.p(1)
    sc.add(S([(x1, y + 360), (x2, y + 360)], col='d', t0=tL, width=3)); sc.add(T('L', (x1 + x2) / 2, y + 350, 46, 'd', tL, anchor='c'))
    sc.add(S([(x1 + v1, y - 250), (x2, y - 250)], col='o', t0=tL + .6, width=3)); sc.add(T('u_2', (x1 + v1 + x2) / 2, y - 262, 46, 'o', tL + .6, anchor='c'))
    tu = c.t('у два равно'); sc.add(T('u_2 = L − v_1', 300, 1010, 72, 'y', tu))
    tm = c.t('эм равно эм один'); sc.add(T('M = M_1 · M_2', 1100, 1010, 72, 'y', tm)); sc.add(BOX(270, 930, 1560, 1040, col='y', t0=tm + 1.6))
    # problem 1
    tP = c.p(2); sc.clear(tP - 1.6, keep=ttl)
    sc.add(T('★ Задача:  h = 5 см,  u = 12 см,  f_1 = 8 см;  через 28 см  f_2 = −6 см', 90, 250, 52, 'o', tP))
    k = 18; ya = 650; L1 = 330; L2 = L1 + 28 * k
    sc.add(axis(60, 900, ya, tP + .6)); sc.add(thin(L1, ya, 210, c.t('собирающей линзы'))); sc.add(thin(L2, ya, 210, c.t('рассеивающая линза'), 'div'))
    sc.add(obj(L1 - 12 * k, ya, 5 * k, c.t('предмет высотой'), 'w'))
    sc.add(T('f_1 = 8', L1, ya + 270, 40, 'b', c.t('собирающей линзы'), anchor='c')); sc.add(T('f_2 = −6', L2, ya + 270, 40, 'b', c.t('рассеивающая линза'), anchor='c'))
    tS1 = c.p(3)
    sc.add(T('{1|v_1} = {1|8} − {1|12} = {1|24}', 960, 440, 62, 'w', tS1 + .2))
    sc.add(T('v_1 = 24 см,   M_1 = −2', 960, 560, 58, 'w', c.t('вэ один', after=tS1)))
    sc.add(obj(L1 + 24 * k, ya, -10 * k, c.t('изображение перевернутое'), 'o'))
    r1, _, _ = lens_rays(L1, ya, 12 * k, 8 * k, 5 * k, tS1 + .4, which=(1, 2), reach=L2); sc.add(r1); pulses(sc, ray_paths(r1), tS1 + 2.5, c.p(6) - 1.6)
    tS2 = c.p(4)
    sc.add(T('u_2 = 28 − 24 = 4 см', 960, 660, 58, 'o', tS2 + .2))
    sc.add(T('{1|v_2} = −{1|6} − {1|4}', 960, 790, 62, 'w', c.t('один делить на вэ два')))
    sc.add(T('v_2 = −2.4 см,   M_2 = +0.6', 960, 900, 58, 'w', c.t('минус два и четыре')))
    sc.add(obj(L2 - 2.4 * k, ya, -6 * k, c.t('изображение мнимое') , 'p', dash=(10, 8)))
    r2, _, _ = lens_rays(L2, ya, 4 * k, -6 * k, -10 * k, tS2 + .8, which=(1, 2), reach=L2 + 45, cols=('g', 'b')); sc.add(r2); pulses(sc, ray_paths(r2), tS2 + 3, c.p(6) - 1.6)
    tA = c.p(5); sc.add(T('M = (−2)(0.6) = −1.2   →   6 см,  мнимое,  перевёрнутое', 90, 1030, 56, 'y', tA + .2))
    sc.add(BOX(60, 960, 1520, 1060, col='y', t0=c.t('итог')))
    # problem 2
    tQ = c.p(6); sc.clear(tQ - 1.6, keep=ttl)
    sc.add(T('★ Поворот:  f_1 = −15,  через 25 см  f_2 = +20,  предмет на ∞', 90, 250, 56, 'o', tQ))
    k = 14; ya = 560; L1 = 520; L2 = L1 + 25 * k; F1 = L1 - 15 * k; IM = L2 + 40 * k
    sc.add(axis(100, 1860, ya, tQ + .4)); sc.add(thin(L1, ya, 150, tQ + .6, 'div')); sc.add(thin(L2, ya, 190, c.t('собирающая с фокусом')))
    tr = c.t('предмет на бесконечности')
    for j, hgt in enumerate((-45, 45)):
        h2 = hgt * (L2 - F1) / (L1 - F1)
        sc.add(S([(120, ya + hgt), (L1, ya + hgt), (L2, ya + h2)], col='y', t0=tr + j * .3, width=4))
        sc.add(S([(L1, ya + hgt), (F1, ya)], col='p', t0=c.t('мнимое изображение в ее фокусе') + j * .2, width=3, dash=(12, 9)))
        sc.add(S([(L2, ya + h2), (IM, ya)], col='y', t0=c.t('окончательное изображение', after=tQ) + j * .3, width=4))
        pulses(sc, [[(120, ya + hgt), (L1, ya + hgt), (L2, ya + h2), (IM, ya)]], c.t('окончательное изображение', after=tQ) + 1.5, c.dur - 1.1)
    sc.add(focus(F1, ya, 'v_1 = −15', c.t('мнимое изображение в ее фокусе')))
    sc.add(S([(F1, ya + 220), (L2, ya + 220)], col='o', t0=c.t('двадцать пять плюс'), width=3)); sc.add(T('40 см', (F1 + L2) / 2, ya + 210, 46, 'o', c.t('двадцать пять плюс'), anchor='c'))
    tu = c.t('у два равно эль минус', after=tQ)
    sc.add(T('u_2 = L − v_1 = 25 − (−15) = 40 см', 100, 880, 64, 'w', tu)); sc.add(L((590, 900), (900, 900), col='p', t0=c.t('знак минус'), width=5))
    tv = c.t('одна двадцатая')
    sc.add(T('{1|v_2} = {1|20} − {1|40} = {1|40}', 100, 1020, 64, 'w', tv - .4))
    sc.add(T('v_2 = 40 см', 1080, 1020, 72, 'y', c.t('окончательное изображение', after=tQ))); sc.add(BOX(1050, 950, 1440, 1050, col='y', t0=c.t('за второй линзой')))
    sc.add(focus(IM, ya, 'v_2', c.t('окончательное изображение', after=tQ), col='y'))
    sc.clear(c.dur - 1.1); return c, sc


@scene
def ch11():
    c = Chap(11, holds={1: .8, 2: 1.2, 3: 1.2, 4: 1.4, 5: 1.6}); sc = b.Scene(c.dur)
    ttl = sc.add(title(sc, '11. Микроскоп и телескоп'))
    y = 520; xo, xe = 380, 1130; t0 = c.p(0) + .2
    sc.add(axis(120, 1500, y, t0)); sc.add(thin(xo, y, 120, t0 + .3)); sc.add(thin(xe, y, 220, t0 + .5))
    sc.add(T('объектив', xo, 320, 44, 'b', c.t('объектив'), anchor='c')); sc.add(T('окуляр', xe, 260, 44, 'b', c.t('окуляр'), anchor='c'))
    sc.add(obj(xo - 110, y, 30, c.t('с маленьким'), 'w'))
    it, v, hi = lens_rays(xo, y, 110, 90, 30, c.t('большое действительное'), which=(1, 2), reach=xo + 540); sc.add(it); pulses(sc, ray_paths(it), c.t('большое действительное') + 2, c.p(2) - 1.6)
    sc.add(obj(xo + v, y, hi, c.t('промежуточное изображение'), 'o')); sc.add(focus(xo + 90, y, 'f_o', c.t('с маленьким')))
    sc.add(T('рассматривает как лупа', xe + 60, 700, 44, 'b', c.t('как лупа')))
    sc.add(CIR((xe + 130, y), 30, col='w', t0=c.t('как лупа'), width=3))
    tf = c.t('увеличения перемножаются')
    sc.add(T('M_T ≈ −{v_o|f_o} · {D|f_E}', 200, 900, 84, 'y', tf + 1)); sc.add(BOX(170, 800, 900, 950, col='y', t0=tf + 4))
    tx = c.p(1); sc.add(T('= −{10|2} · {25|5} = −25', 960, 900, 74, 'w', tx + .3))
    # telescope
    tT = c.p(2); sc.clear(tT - 1.6, keep=ttl)
    y = 560; fo, fe = 600, 170; X1 = 260; X2 = X1 + fo + fe; a = math.radians(4.5); p = fo * math.tan(a); PF = (X1 + fo, y + p)
    sc.add(axis(100, 1840, y, tT)); sc.add(thin(X1, y, 170, tT + .2)); sc.add(thin(X2, y, 170, tT + .4))
    tr = c.t('объектив собирает'); st11 = []
    for j, hgt in enumerate((-120, 0, 120)):
        h2 = PF[1] + (PF[1] - (y + hgt)) * fe / fo
        st11.append(S([(X1 - 200, y + hgt - 200 * math.tan(a)), (X1, y + hgt), PF, (X2, h2)], col='y', t0=tr + j * .3, width=4))
        s2 = (p / fe); st11.append(A((X2, h2), (X2 + 330, h2 + 330 * s2), col='o', t0=c.t('в его фокусе') + j * .3, width=4))
    sc.add(st11); tw = c.t('в его фокусе') + 2
    for it in st11: it.hide = tw
    def tele(t):
        a_ = math.radians(4.5 + 2.2 * math.sin((t - tw) * 2 * math.pi / 7)); p_ = fo * math.tan(a_); PF_ = (X1 + fo, y + p_); out = []
        for hgt in (-120, 0, 120):
            h2_ = PF_[1] + (PF_[1] - (y + hgt)) * fe / fo
            out.append({'c': 'y', 'k': 'line', 'p': [(X1 - 200, y + hgt - 200 * math.tan(a_)), (X1, y + hgt), PF_, (X2, h2_)], 'w': 4})
            out.append({'c': 'o', 'k': 'arrow', 'p': [(X2, h2_), (X2 + 330, h2_ + 330 * p_ / fe)], 'w': 4})
        out.append({'c': 'y', 'k': 'text', 'p': (170, y - 250), 's': f'вход: {math.degrees(a_):.1f}°', 'size': 48})
        out.append({'c': 'o', 'k': 'text', 'p': (1450, y - 250), 's': f'выход: {math.degrees(math.atan(p_ / fe)):.0f}°', 'size': 48})
        return with_pulses(out, t, tw, cols=('y',))
    Anim(sc, tw, c.dur - 1.1, tele, cols=('w', 'y', 'o'), fin=0)
    sc.add(focus(X1 + fo, y, 'F', tr + 1.5))
    tl = c.t('расстояние между'); sc.add(S([(X1, y + 250), (X2, y + 250)], col='d', t0=tl, width=3))
    sc.add(T('f_o', X1 + fo / 2, y + 240, 46, 'd', tl, anchor='c')); sc.add(T('f_E', X1 + fo + fe / 2, y + 240, 46, 'd', tl, anchor='c'))
    sc.add(T('L = f_o + f_E', 200, 960, 76, 'w', tl + .5))
    tm = c.t('угловое увеличение эф'); sc.add(T('M_A = {f_o|f_E}', 900, 970, 84, 'y', tm)); sc.add(BOX(870, 880, 1250, 1010, col='y', t0=tm + 1.8))
    # moon
    tP = c.p(3); sc.clear(tP - 1.6, keep=ttl)
    sc.add(T('★ Задача:  f_o = 90 см,  f_E = 5 см,  Луна в телескопе — 5.7°', 90, 250, 56, 'o', tP))
    sc.add(T('угол без телескопа?  диаметр Луны,  если до неё 380 000 км?', 90, 340, 50, 'w', c.t('под каким углом')))
    tS = c.p(4)
    sc.add(T('M_A = {90|5} = 18', 110, 500, 74, 'w', tS + .2))
    sc.add(T('α = {5.7°|18} ≈ 0.32°', 110, 680, 74, 'w', c.t('без телескопа', after=tS)))
    td = c.t('диаметр', after=tS)
    sc.add(T('d = 380 000 км · tg 0.32°', 110, 840, 70, 'w', td))
    tk = c.t('две тысячи сто'); sc.add(T('d ≈ 2100 км', 110, 990, 84, 'y', tk)); sc.add(BOX(80, 900, 560, 1030, col='y', t0=tk + 1))
    mc = (1480, 700); moon = [CIR(mc, 190, col='w', t0=tP + .8, width=4), FILL([(mc[0] + 190 * math.cos(q), mc[1] + 190 * math.sin(q)) for q in np.linspace(0, 2 * math.pi, 60)], 'w', tP + 1.4, op=.08)]
    cr = ((-60, -50, 40), (70, 30, 28), (-20, 90, 22), (40, -100, 18))
    for (dx, dy, r) in cr: moon.append(CIR((mc[0] + dx, mc[1] + dy), r, col='d', t0=tP + 1.6, width=3))
    sc.add(moon); tz = c.t('девяносто на пять')
    for it in moon: it.hide = tz
    def zoom(t):
        k_ = ease(t, [(tz, 1), (tz + 2.5, 1 / 18), (tz + 5, 1 / 18), (tz + 7.5, 1)] + [(tz + 7.5 + 8 * j + d, v) for j in range(6) for d, v in ((2, 1), (4.5, 1 / 18), (6, 1 / 18), (8, 1))])
        R_ = 190 * k_; out = [{'c': 'w', 'k': 'line', 'p': [(mc[0] + R_ * math.cos(q), mc[1] + R_ * math.sin(q)) for q in np.linspace(0, 2 * math.pi, 80)], 'w': 4}]
        if R_ > 40:
            for dx, dy, r in cr: out.append({'c': 'd', 'k': 'line', 'p': [(mc[0] + k_ * dx + k_ * r * math.cos(q), mc[1] + k_ * dy + k_ * r * math.sin(q)) for q in np.linspace(0, 2 * math.pi, 40)], 'w': 3})
        out.append({'c': 'w', 'k': 'text', 'p': (mc[0], mc[1] + 240), 's': 'в телескопе: 5.7°' if k_ > .5 else 'глазом: 0.32°', 'size': 46, 'anchor': 'c'})
        return out
    Anim(sc, tz, c.dur - 1.1, zoom, cols=('w', 'd'), fin=0)
    sc.add(T('мы измерили Луну!', mc[0], 420, 54, 'p', c.t('мы измерили'), anchor='c'))
    sc.clear(c.dur - 1.1); return c, sc


@scene
def ch12():
    c = Chap(12, holds={1: 1.0}, tail=3.0); sc = b.Scene(c.dur)
    sc.add(T('Итог', 960, 150, 84, 'y', .2, anchor='c'))
    t = c.t('отражение'); sc.add(T('θ_i = θ_r', 200, 330, 64, 'w', t))
    t = c.t('закон снелла'); sc.add(T('n_1 sin θ_1 = n_2 sin θ_2', 700, 330, 64, 'w', t)); sc.add(T('sin θ_c = {n_2|n_1}', 1420, 330, 64, 'w', t + 1))
    t = c.t('два уравнения')
    sc.add(T('{1|f} = {1|u} + {1|v}', 480, 560, 100, 'y', t)); sc.add(T('M = −{v|u}', 1100, 560, 100, 'y', t + 1.2))
    sc.add(BOX(430, 440, 1520, 630, col='y', t0=c.t('какого оно')))
    sc.add(T('действительное > 0', 960, 720, 60, 'p', c.t('знаки'), anchor='c'))
    t = c.t('если разберетесь')
    for i, s_ in enumerate(['P = {1|f}', 'M_A = {D|f}', 'u_2 = L − v_1', 'M = M_1·M_2', 'M_A = {f_o|f_E}']):
        sc.add(T(s_, 150 + i * 350, 880, 56, 'w', t + i * .35))
    sc.add(T('подпишитесь!', 960, 1020, 64, 'o', c.p(1), anchor='c'))
    return c, sc
