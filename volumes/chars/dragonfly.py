"""Humanoid dragonfly robot: writes dragonfly.svg with two poses (wings folded / wings open)."""
import math

def wing(L, h, ang, px, py, flip=1):
    """one long wing pointing along +x, rotated by ang (deg) about the shoulder (px,py); flip mirrors left/right."""
    s = f'<g transform="translate({px},{py}) scale({flip},1) rotate({ang})">'
    s += (f'<path d="M0,-7 C{L*.3},{-h} {L*.8},{-h*1.1} {L},{-h*.35} C{L*1.03},{h*.35} {L*.75},{h*.85} {L*.35},{h*.7} '
          f'C{L*.12},{h*.5} 4,9 0,7 Z" fill="url(#wingf)" stroke="#7FE8FF" stroke-width="2.5" opacity="0.95"/>')
    for k, yy in enumerate((-0.55, -0.15, 0.25)):          # long veins
        s += f'<path d="M6,{yy*8} Q{L*.5},{yy*h*1.15} {L*.95},{yy*h*.45}" fill="none" stroke="#9FF0FF" stroke-width="1.3" opacity="0.6"/>'
    for i in range(1, 12):                                    # cross veins
        x = L * i / 12
        s += f'<path d="M{x},{-h*.85*math.sin(math.pi*i/12)} L{x+6},{h*.6*math.sin(math.pi*i/12)}" stroke="#9FF0FF" stroke-width="0.8" opacity="0.35"/>'
    s += f'<rect x="{L*.82}" y="{-h*.95}" width="{L*.07}" height="7" rx="2" fill="#E8B04A" stroke="#23153A" stroke-width="1.5"/>'  # pterostigma
    return s + '</g>'

def bot(cx, gy, wings_open):
    o = []
    sy = gy - 380                                             # shoulder height
    # wings (behind body)
    if wings_open:
        for flip in (1, -1):
            o.append(wing(250, 34, -14, cx + 14 * flip, sy + 10, flip))
            o.append(wing(225, 38, 12, cx + 14 * flip, sy + 30, flip))
    else:
        for flip in (1, -1):
            o.append(wing(250, 24, 80, cx + 30 * flip, sy + 6, flip))
            o.append(wing(225, 26, 74, cx + 34 * flip, sy + 18, flip))
    st = 'stroke="#1A1230" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"'
    # legs: thigh, shin, pointed foot, with joint discs
    for f in (1, -1):
        hx = cx + 22 * f
        o.append(f'<path d="M{hx-11},{gy-215} L{hx+11},{gy-215} L{hx+8*f+7},{gy-115} L{hx+8*f-7},{gy-115} Z" fill="url(#metal)" {st}/>')
        o.append(f'<path d="M{hx+8*f-7},{gy-112} L{hx+8*f+7},{gy-112} L{hx+10*f+4},{gy-18} L{hx+10*f-4},{gy-18} Z" fill="url(#metal)" {st}/>')
        o.append(f'<path d="M{hx+10*f-10},{gy-20} L{hx+10*f+10},{gy-20} L{hx+10*f+22*f},{gy} L{hx+10*f-6*f},{gy} Z" fill="#2E3A52" {st}/>')
        o.append(f'<circle cx="{hx+8*f}" cy="{gy-114}" r="10" fill="#3FD0F0" {st}/>')
    # arms
    for f in (1, -1):
        ax = cx + 58 * f
        o.append(f'<path d="M{ax-8},{sy+8} L{ax+8},{sy+8} L{ax+20*f+6},{sy+95} L{ax+20*f-6},{sy+95} Z" fill="url(#metal)" {st}/>')
        o.append(f'<path d="M{ax+20*f-6},{sy+98} L{ax+20*f+6},{sy+98} L{ax+30*f+5},{sy+180} L{ax+30*f-5},{sy+180} Z" fill="url(#metal)" {st}/>')
        o.append(f'<circle cx="{ax+20*f}" cy="{sy+96}" r="9" fill="#3FD0F0" {st}/>')
        hx = ax + 30 * f
        o.append(f'<path d="M{hx-9},{sy+178} L{hx+9},{sy+178} L{hx+12},{sy+200} L{hx+4},{sy+212} L{hx},{sy+200} L{hx-4},{sy+212} L{hx-12},{sy+200} Z" fill="#2E3A52" {st}/>')
        o.append(f'<circle cx="{ax}" cy="{sy+10}" r="15" fill="#2E3A52" {st}/>')
    # torso: armoured chest tapering into a segmented, dragonfly-like abdomen
    o.append(f'<path d="M{cx-52},{sy-6} Q{cx},{sy-22} {cx+52},{sy-6} L{cx+40},{sy+86} Q{cx},{sy+100} {cx-40},{sy+86} Z" fill="url(#metal)" {st}/>')
    o.append(f'<path d="M{cx-30},{sy+20} L{cx},{sy+70} L{cx+30},{sy+20}" fill="none" stroke="#3FD0F0" stroke-width="3" opacity="0.8"/>')
    o.append(f'<polygon points="{cx},{sy+18} {cx+14},{sy+26} {cx+14},{sy+42} {cx},{sy+50} {cx-14},{sy+42} {cx-14},{sy+26}" fill="#FFC45C" stroke="#1A1230" stroke-width="3"/>')
    o.append(f'<polygon points="{cx},{sy+18} {cx+14},{sy+26} {cx+14},{sy+42} {cx},{sy+50} {cx-14},{sy+42} {cx-14},{sy+26}" fill="#FFC45C" opacity="0.6" filter="url(#glow)"/>')
    for k in range(3):                                         # abdomen rings
        w = 34 - 4 * k; y0 = sy + 96 + 30 * k
        o.append(f'<rect x="{cx-w}" y="{y0}" width="{2*w}" height="26" rx="10" fill="{"#2E3A52" if k%2 else "url(#metal)"}" {st}/>')
        o.append(f'<line x1="{cx-w+8}" y1="{y0+13}" x2="{cx+w-8}" y2="{y0+13}" stroke="#3FD0F0" stroke-width="2" opacity="0.6"/>')
    o.append(f'<path d="M{cx-36},{sy+186} L{cx+36},{sy+186} L{cx+34},{sy+168+2} Z" fill="none"/>')
    o.append(f'<path d="M{cx-40},{sy+184} Q{cx},{sy+176} {cx+40},{sy+184} L{cx+36},{sy+214} Q{cx},{sy+222} {cx-36},{sy+214} Z" fill="url(#metal)" {st}/>')
    # neck + head
    o.append(f'<rect x="{cx-10}" y="{sy-36}" width="20" height="34" rx="6" fill="#2E3A52" {st}/>')
    hy = sy - 100
    for f in (1, -1):                                          # antennae
        o.append(f'<path d="M{cx+18*f},{hy-52} Q{cx+34*f},{hy-96} {cx+58*f},{hy-106}" fill="none" stroke="#1A1230" stroke-width="7"/>')
        o.append(f'<path d="M{cx+18*f},{hy-52} Q{cx+34*f},{hy-96} {cx+58*f},{hy-106}" fill="none" stroke="#8C9BB5" stroke-width="3"/>')
        o.append(f'<circle cx="{cx+58*f}" cy="{hy-106}" r="7" fill="#3FD0F0" {st}/>')
    o.append(f'<path d="M{cx-58},{hy-10} Q{cx-60},{hy-66} {cx},{hy-68} Q{cx+60},{hy-66} {cx+58},{hy-10} Q{cx+50},{hy+56} {cx},{hy+66} Q{cx-50},{hy+56} {cx-58},{hy-10} Z" fill="url(#metal)" {st}/>')
    for f in (1, -1):                                          # big wrap-around compound eyes
        o.append(f'<ellipse cx="{cx+34*f}" cy="{hy-6}" rx="38" ry="44" transform="rotate({-18*f},{cx+34*f},{hy-6})" fill="url(#eye)" {st}/>')
        o.append(f'<ellipse cx="{cx+34*f}" cy="{hy-6}" rx="38" ry="44" transform="rotate({-18*f},{cx+34*f},{hy-6})" fill="url(#hex)" opacity="0.5"/>')
        o.append(f'<ellipse cx="{cx+22*f}" cy="{hy-26}" rx="10" ry="14" transform="rotate({-18*f},{cx+22*f},{hy-26})" fill="#FFFFFF" opacity="0.85"/>')
        o.append(f'<circle cx="{cx+38*f}" cy="{hy+4}" r="11" fill="#06202C" opacity="0.9"/>')
        o.append(f'<circle cx="{cx+34*f}" cy="{hy}" r="4" fill="#FFFFFF"/>')
    o.append(f'<path d="M{cx-14},{hy+42} Q{cx},{hy+52} {cx+14},{hy+42}" fill="none" stroke="#3FD0F0" stroke-width="4" stroke-linecap="round"/>')
    return '\n'.join(o)

W, H = 1300, 820
svg = f'''<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">
<defs>
 <filter id="glow" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="7"/></filter>
 <linearGradient id="metal" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5E6F8E"/><stop offset="0.5" stop-color="#3A4762"/><stop offset="1" stop-color="#26304A"/></linearGradient>
 <radialGradient id="eye" cx="0.35" cy="0.3" r="0.8"><stop offset="0" stop-color="#7FF5E0"/><stop offset="0.55" stop-color="#16A9B8"/><stop offset="1" stop-color="#0B4E7A"/></radialGradient>
 <linearGradient id="wingf" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5FE0FF" stop-opacity="0.45"/><stop offset="0.6" stop-color="#7FB8FF" stop-opacity="0.22"/><stop offset="1" stop-color="#C79BFF" stop-opacity="0.3"/></linearGradient>
 <pattern id="hex" width="12" height="10.4" patternUnits="userSpaceOnUse"><path d="M3,0 L9,0 L12,5.2 L9,10.4 L3,10.4 L0,5.2 Z" fill="none" stroke="#C9FFF6" stroke-width="0.8"/></pattern>
</defs>
<rect width="{W}" height="{H}" fill="#0A1026"/>
<text x="330" y="790" font-family="Liberation Sans" font-size="26" fill="#6F7FA0" text-anchor="middle">wings folded</text>
<text x="950" y="790" font-family="Liberation Sans" font-size="26" fill="#6F7FA0" text-anchor="middle">wings open</text>
<ellipse cx="950" cy="745" rx="70" ry="10" fill="#3FD0F0" opacity="0.18" filter="url(#glow)"/>
{bot(330, 740, False)}
{bot(950, 690, True)}
</svg>'''
open('dragonfly.svg', 'w').write(svg)
