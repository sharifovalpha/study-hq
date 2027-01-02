"""The chalkboard scenes, one per chapter, cued to the narration (timeline.Chap.t)."""
import math, numpy as np
import board as b
from board import text as T, line as L, arrow as A, box as BOX, stroke as S, arc as ARC, circle as CIR, fill as FILL
from optdraw import title, axis, obj, lens, thin, focus, ray, lens_rays, mirror
from timeline import Chap

SC = []
def scene(f): SC.append(f); return f


@scene
def ch0():
    c = Chap(0, holds={1: .6}, lead=1.0, tail=1.6); sc = b.Scene(c.dur)
    sc.add(T('Оптика', 960, 200, 120, 'y', .2, anchor='c'))
    sc.add(T('первый курс · от зеркала до телескопа', 960, 285, 52, 'd', .9, anchor='c'))
    t = c.t('двух уравнениях')
    sc.add(T('{1|f} = {1|u} + {1|v}', 470, 560, 96, 'w', t))
    sc.add(T('M = −{v|u}', 1150, 560, 96, 'w', t + 1.2))
    sc.add(T('где изображение?', 600, 700, 52, 'b', c.t('где появится'), anchor='c'))
    sc.add(T('какого размера?', 1290, 700, 52, 'b', c.t('какого оно'), anchor='c'))
    t = c.t('зеркала линзы')
    for i, w in enumerate(['зеркала', 'линзы', 'очки', 'лупа', 'микроскоп', 'телескоп']):
        sc.add(T(w, 300 + i * 265, 880, 50, 'w', t + i * .45, anchor='c'))
    sc.add(BOX(400, 450, 1520, 740, col='y', t0=c.t('две строчки')))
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
    tl = c.t('а луч')
    for k, a in enumerate(range(-50, 60, 25)):
        q = math.radians(a); sc.add(A((P[0] + 40 * math.cos(q), P[1] - 40 * math.sin(q)), (P[0] + 470 * math.cos(q), P[1] - 470 * math.sin(q)), col='y', t0=tl + k * .25, width=5))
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
    sc.add(S([(190, 400), (xm, y0)], col='y', t0=t + .5, width=5, arrow=False)); sc.add(A((xm, y0), (690, 400), col='y', t0=t + 1.1, width=5))
    sc.add(ARC((xm, y0), 110, 90, 125, col='w', t0=t + 1.6, width=3)); sc.add(ARC((xm, y0), 110, 55, 90, col='w', t0=t + 1.8, width=3))
    sc.add(T('θ_i', 370, 610, 50, 'w', t + 1.7)); sc.add(T('θ_r', 470, 610, 50, 'w', t + 1.9))
    tq = c.t('равен углу'); sc.add(T('θ_i = θ_r', 330, 930, 76, 'y', tq)); sc.add(BOX(300, 860, 620, 960, col='y', t0=tq + 1))
    # plane mirror image, right
    t = c.p(1); xm2, ya = 1500, 820
    sc.add(L((xm2, 250), (xm2, 900), col='b', t0=t, width=6))
    for yy in range(270, 900, 32): sc.add(L((xm2 + 4, yy), (xm2 + 22, yy - 16), col='d', t0=t + .3, width=2))
    ox = 1200; sc.add(obj(ox, ya, 230, t + .6, 'w')); sc.add(T('предмет', ox, ya + 60, 42, 'w', t + .8, anchor='c'))
    eye = (1030, 400); ix = 2 * xm2 - ox; tip = (ox, ya - 230); img = (ix, ya - 230)
    sc.add(CIR(eye, 40, col='w', t0=t + 1, width=3)); sc.add(CIR((eye[0] + 12, eye[1]), 12, col='w', t0=t + 1.2, width=6))
    tr = c.t('лучи от предмета'); te = c.t('продолжает их')
    for k, tgt in enumerate(((eye[0] + 20, eye[1] - 26), (eye[0] + 20, eye[1] + 26))):
        s_ = (xm2 - img[0]) / (tgt[0] - img[0]); hit = (xm2, img[1] + s_ * (tgt[1] - img[1]))   # reflection point on the mirror
        sc.add(S([tip, hit, tgt], col='y', t0=tr + k * .6, width=4))
        sc.add(S([hit, img], col='p', t0=te + k * .4, width=3, dash=(12, 10)))
    sc.add(obj(ix, ya, 230, c.t('за зеркалом'), 'p', dash=(14, 10), width=4))
    tt = c.t('на таком же')
    sc.add(S([(ox, ya + 95), (xm2, ya + 95)], col='d', t0=tt, width=3)); sc.add(S([(xm2, ya + 95), (ix, ya + 95)], col='d', t0=tt + .5, width=3))
    sc.add(T('d', (ox + xm2) / 2, ya + 140, 46, 'd', tt, anchor='c')); sc.add(T('d', (ix + xm2) / 2, ya + 140, 46, 'd', tt + .5, anchor='c'))
    tm = c.t('называется мнимым'); sc.add(T('мнимое', ix, ya - 270, 50, 'p', tm, anchor='c'))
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
    t1 = c.t('параллельный оси'); sc.add(ray([(xo, yt), (xm, yt), ext((xm, yt), (xm - f, y), xi - 80)], t1, 'y', arrow_at=0))
    t2 = c.t('в центр зеркала'); sc.add(ray([(xo, yt), (xm, y), ext((xm, y), (xo, y + h), xi - 80)], t2, 'p', arrow_at=0))
    t3 = c.t('через центр кривизны возвращается'); pC = ext((xo, yt), (xm - R, y), xm - 6); sc.add(ray([(xo, yt), pC, (xi - 60, pC[1] + (xi - 60 - pC[0]) * (yt - pC[1]) / (xo - pC[0]))], t3, 'g', arrow_at=0))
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
    mx = 1500; sc.add(mirror(mx, 560, 200, 380, c.t('у вогнутого', after=c.p(3) - .5))); sc.add(focus(mx - 190, 560, 'F', c.t('у вогнутого', after=c.p(3) - .5) + .8))
    mx2 = 1500; sc.add(mirror(mx2 - 80, 860, 110, 300, c.t('у выпуклого'), concave=False))
    # board 3: worked example + infinity
    tE = c.p(4); sc.clear(tE - 1.6, keep=ttl)
    sc.add(T('Пример:  вогнутое,  f = 30 см,  u = 55 см', 100, 250, 62, 'y', tE))
    sc.add(T('{1|v} = {1|f} − {1|u} = {1|30} − {1|55}', 140, 420, 76, 'w', c.t('один делить на вэ равно')))
    sc.add(T('v = 66 см', 140, 570, 76, 'w', c.t('шестьдесят шесть')))
    sc.add(T('M = −{66|55} = −1.2', 620, 570, 76, 'w', c.t('минус один и две')))
    sc.add(T('действительное, перевёрнутое, чуть больше', 140, 690, 56, 'b', c.t('действительное перевернутое чуть')))
    ti = c.p(5)
    sc.add(T('u → ∞:   {1|u} → 0   ⇒   v = f', 140, 880, 70, 'y', c.t('стремится к нулю') - .6))
    xm3, y3 = 1700, 470; sc.add(mirror(xm3, y3, 170, 360, ti + .4))
    for k, yy in enumerate((330, 400, 540, 610)):
        sc.add(S([(1240, yy), (xm3, yy), (xm3 - 180, y3)], col='y', t0=c.t('параллельный пучок') + k * .25, width=3))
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
    tm = c.t('для макияжа') - .4; sc.add(axis(1380, 1860, 760, tm)); sc.add(mirror(1560, 760, 170, 420, tm))
    sc.add(obj(1480, 760, 60, tm + .3, 'w')); sc.add(obj(1760, 760, 150, tm + .9, 'p', dash=(12, 8)))
    sc.clear(c.dur - 1.1); return c, sc
