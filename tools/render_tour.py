#!/usr/bin/env python3
"""Rebuild the 64-second orbit lesson, with open captions and WebVTT.

Run from anywhere with Python 3.10+, skia-python 144, NumPy, Node 22+
and FFmpeg (libx264). The course typefaces and the pair solver stay local.

    python tools/render_tour.py
    python tools/render_tour.py --frames /tmp/orbit-frames

The animation is an orthographic coordinate diagram. The projection
changes the camera angle, never the radius or mass used in the solution.
The two stress components and the accessory parameter come from the same
numerical boundary-value problem as the interactive lab. For background
see Hulík, Procházka & Raeymaekers, JHEP 03 (2017) 129.
"""
from argparse import ArgumentParser
from functools import lru_cache
from math import cos, pi, sin, tau
from pathlib import Path
from random import Random
from subprocess import PIPE, Popen, check_output
import json
import tempfile

import numpy as np
import skia as sk

ROOT = Path(__file__).resolve().parents[1]
ORBIT = ROOT / "site" / "orbits"
ASSETS = ROOT / "site" / "assets"
W, H, FPS, DURATION = 1280, 720, 24, 64
# Draw 50% oversampled. FFmpeg downsamples the combined frame.
SCALE = 1.5
SIZE = int(W * SCALE), int(H * SCALE)
BG, WHITE, GOLD, MINT = 0x030E12, 0xF2F5F1, 0xFFCB88, 0x77E4D2
SOFT, BLUE, GRAY, PAPER = 0xADC6CB, 0x345F69, 0x77989F, 0xFFF3D6
RADIUS, DELTA = 0.5, 0.2

# Captions are open throughout the film, including the prediction pause.
# Vertical bars mark phrases to emphasize, without changing the subtitle.
CUES = [
    (0, "Two equal masses orbit in anti-de Sitter space.",
     "Could a measurement |at its edge| reveal their motion?"),
    (6, "Each mass makes a |conical defect|, like a missing wedge.",
     "Here r gives a position on the map. Geometry sets the distances."),
    (14, "Stack the disks with |later times above earlier ones|.",
     "Each mass traces a helix through spacetime."),
    (22, "Freeze time. Read the |energy density above the vacuum|",
     "at each angle around the boundary. Plot it as a height."),
    (30, "Advance time τ. The profile depends on |φ − τ|,",
     "so its peaks turn at the same rate as the masses."),
    (38, "|Make a prediction.| The masses are identical.",
     "What turn would restore the graph?"),
    (42, "After |half a turn|, each mass takes the other’s place.",
     "Every point on the graph returns to its original height."),
    (48, "We solved the |classical equations| numerically for this pair.",
     "One contribution stays uniform. The other rotates."),
    (56, "This energy pattern reveals motion in a symmetric family.",
     "A |one-point average| alone cannot specify the full quantum state."),
]
TIMES = [cue[0] for cue in CUES] + [DURATION]


def solve():
    """Use the actual course solver and check its normalization at two angles."""
    js = """
      import {solvePair} from './pair.js';
      const p = solvePair(0.50, 0.20);
      const samples = Array.from({length:4096}, (_,i)=>p.active(i*2*Math.PI/4096));
      console.log(JSON.stringify([p.K, p.quiet, samples]));
    """
    k, quiet, samples = json.loads(check_output(
        ["node", "--input-type=module", "-e", js], cwd=ORBIT, text=True))
    assert abs(k + 0.00134933602868) < 1e-10
    assert abs(quiet - (1 - (1 - 2 * DELTA)**2) / 24) < 1e-12
    assert abs(samples[0] + quiet - 0.1629335301) < 1e-8
    assert abs(samples[1024] + quiet - 0.0373227375) < 1e-8
    return np.array(samples), quiet


PROFILE, CONSTANT = solve()


def energy(x):
    """Periodic linear interpolation, including across the angular seam."""
    index = (x % tau) * (len(PROFILE) / tau)
    j = int(index)
    u = index - j
    return CONSTANT + PROFILE[j % len(PROFILE)] * (1-u) + PROFILE[(j+1) % len(PROFILE)] * u


LO, HI = energy(pi / 2), energy(0)
FACES = {name: sk.Typeface.MakeFromFile(str(ASSETS / (name + ".ttf")))
         for name in ("inter", "inter-bold", "lora", "mono")}


def unit(t):
    return min(1.0, max(0.0, t))


def ease(t):
    t = unit(t)
    return (3 - 2*t)*t*t


def mix(a, b, t):
    return a + t*(b-a)


def rgba(color, alpha=1):
    return int(255*unit(alpha) + .5) << 24 | color


def pen(color, a=1, w=0):
    p = sk.Paint(Color=rgba(color, a), AntiAlias=True)
    if w:
        p.setStyle(sk.Paint.kStroke_Style)
        p.setStrokeWidth(w)
        p.setStrokeCap(sk.Paint.kRound_Cap)
        p.setStrokeJoin(sk.Paint.kRound_Join)
    return p


def fill(x, y, w, h, col, a=1):
    canvas.drawRect(sk.Rect.MakeXYWH(x, y, w, h), pen(col, a))


def circle(x, y, r, color, a=1, w=0):
    canvas.drawCircle(x, y, r, pen(color, a, w))


def oval(x, y, rx, ry, color, a=1, width=0):
    canvas.drawOval(sk.Rect.MakeXYWH(x-rx, y-ry, 2*rx, 2*ry), pen(color, a, width))


def line(x1, y1, x2, y2, color, a=1, width=1):
    canvas.drawLine(x1, y1, x2, y2, pen(color, a, width))


def poly(points, color, a=1, w=1):
    if len(points) > 1 and a > 0:
        canvas.drawPath(sk.Path().addPoly(points, not w), pen(color, a, w))


def dashed(x, y, X, Y, color, a=1, w=1.3, n=8):
    for i in range(n):
        p, q = i/n, (i+.53)/n
        line(mix(x, X, p), mix(y, Y, p), mix(x, X, q), mix(y, Y, q), color, a, w)


def glow(x, y, r, color, a):
    paint = sk.Paint(AntiAlias=True)
    paint.setShader(sk.GradientShader.MakeRadial(
        (x, y), r, [rgba(color, a), rgba(color, .35*a), rgba(color, 0)], [0, .41, 1]))
    canvas.drawCircle(x, y, r, paint)


def pearl(x, y, color, size=7, a=1):
    glow(x, y, 5*size, color, .33*a)
    circle(x, y, 1.55*size, color, .45*a, 1.3)
    circle(x, y, size, color, a)
    circle(x, y, .58*size, PAPER, a)


def arrowhead(x, y, angle, color, a=1, size=9):
    poly([(x-size*cos(angle+.5), y-size*sin(angle+.5)),
          (x, y), (x-size*cos(angle-.5), y-size*sin(angle-.5))], color, a, 1.8)


@lru_cache(None)
def font(name, size):
    f = sk.Font(FACES[name], size)
    f.setSubpixel(True)
    f.setHinting(sk.FontHinting.kNone)
    f.setEdging(sk.Font.Edging.kAntiAlias)
    return f


def text(value, x, y, size=23, col=WHITE, face="inter", center=False, a=1, right=False):
    if a <= .001:
        return
    f = font(face, size)
    if center or right:
        x -= f.measureText(value) * (.5 if center else 1)
    canvas.drawString(value, x, y, f, pen(col, a))


def label(value, x, y, col=SOFT, size=17, center=False, a=1, right=False):
    text(value, x, y, size, col, "mono", center, a, right)


def heading(title, a=1):
    text(title, 65, 122, 48, WHITE, "lora", a=a)


def polar(x, y, r, phi, squash=1):
    return (x+r*cos(phi), y-r*sin(phi)*squash)


def points(x, y, r, start=0, end=tau, squash=1, n=160):
    return [polar(x, y, r, start+(end-start)*i/n, squash) for i in range(n+1)]


def tickring(x, y, r, count, squash, col, alpha=1):
    for i in range(count):
        ang = i*tau/count
        major = i % 6 == 0
        d = 10 if major else 5
        line(*polar(x, y, r+5, ang, squash), *polar(x, y, r+5+d, ang, squash),
             col, alpha*(.69 if major else .34), 1.9 if major else 1.3)


def backdrop():
    """Static navy stock with sparse pinpoints and a subtle central wash."""
    surface = sk.Surface(*SIZE)
    global canvas
    canvas = surface.getCanvas()
    canvas.scale(SCALE, SCALE)
    canvas.clear(rgba(BG))
    glow(344, 326, 530, 0x113E47, .33)
    glow(965, 254, 590, 0x0A3F4A, .24)
    rng = Random(49)
    for _ in range(280):
        x, y = rng.uniform(24, W-24), rng.uniform(25, 557)
        circle(x, y, rng.uniform(.42, 1.22), SOFT, rng.uniform(.06, .29))
    line(64, 580, 1216, 580, BLUE, .65)
    return surface.makeImageSnapshot()


BACKDROP = backdrop()


def chrome(t, scene):
    # Fixed print-like running head and a thin chapter progress marker.
    label("ORBIT LAB", 65, 48, GOLD, 18)
    line(181, 31, 181, 50, BLUE, 1, 1.4)
    text("AdS₃ / CFT₂", 199, 48, 20, MINT)
    chapters = ("THE QUESTION", "A SPATIAL SLICE", "WORLDLINES", "A BOUNDARY READING",
                "IN MOTION", "PREDICT", "HALF A TURN", "THE SOLUTION", "THE LIMIT")
    label(chapters[scene], 1215, 48, SOFT, 18, right=True)
    off = 64
    for i, (p, q) in enumerate(zip(TIMES, TIMES[1:])):
        width = 1154*(q-p)/DURATION
        fill(off, 697, width-4, 3, 0x23414A)
        fill(off, 697, (width-4)*unit((t-p)/(q-p)), 3, MINT, .85)
        off += width


def subtitles(t, i):
    a = (1 if i == 0 else ease((t-TIMES[i])/.23)) * (
        1 if i == len(CUES)-1 else ease((TIMES[i+1]-t)/.21))
    f = font("inter", 29)
    for j, row in enumerate(CUES[i][1:]):
        chunks = row.split("|")
        width = sum(f.measureText(chunk) for chunk in chunks)
        assert width < W-78, row
        x = (W-width)/2
        for k, chunk in enumerate(chunks):
            text(chunk, x, 627+41*j, 29, MINT if k%2 else WHITE, a=a)
            x += f.measureText(chunk)


def vtt(path):
    def stamp(sec):
        return f"00:{sec//60:02d}:{sec%60:02d}.000"
    with path.open("w", encoding="utf-8") as stream:
        print("WEBVTT\n", file=stream)
        for i, (t, line1, line2) in enumerate(CUES):
            print(stamp(t), "-->", stamp(TIMES[i+1]), file=stream)
            print(line1.replace("|", ""), line2.replace("|", ""), "", sep="\n", file=stream)


def stress_rim(x, y, r, phase, squash=1, a=1):
    """The mint halo along the rim follows the very same boundary profile."""
    if a <= 0:
        return
    for side in (0, pi):
        for i in range(41):
            ang = phase + side + (i-20)*.043
            level = (energy(ang-phase)-LO)/(HI-LO)
            p = polar(x, y, r, ang, squash)
            glow(*p, 19, MINT, .085*a*level)
            line(*p, *polar(x, y, r, ang+.043, squash), MINT, level*a, 4)
        pearl(*polar(x, y, r, phase+side, squash), MINT, 4, a)


def disk(x, y, r, phase, squash=1, signal=0, dial=False):
    """A polar coordinate grid and the two opposite point particles."""
    oval(x, y, r, r*squash, 0x0A2630, .64)
    for k in range(12):
        line(x, y, *polar(x, y, r, k*pi/6, squash), BLUE, .48)
    for scale in (.25, .5, .75):
        oval(x, y, r*scale, r*scale*squash, GOLD if scale == .5 else BLUE,
             .45 if scale == .5 else .68, 1.5 if scale == .5 else 1.1)
    oval(x, y, r, r*squash, MINT, .67, 1.8)
    tickring(x, y, r, 72, squash, MINT, .8)
    stress_rim(x, y, r, phase, squash, signal)
    if dial:
        for k, title in enumerate(("0", "π/2", "π", "3π/2")):
            tx, ty = polar(x, y, r+32, k*pi/2)
            text(title, tx, ty+6, 19, SOFT, center=True)
    for phi in (phase, phase+pi):
        p = polar(x, y, r*RADIUS, phi, squash)
        line(x, y, *p, GOLD, .76, 1.7)
        dashed(*p, *polar(x, y, r, phi, squash), MINT, .73*signal, 1.8, 7)
        pearl(*p, GOLD, 8)
    circle(x, y, 3.4, WHITE)


def cylinder(x, base, r, start, end, height, squash=.28, signal=1):
    """True helical paths in the coordinates (r cos τ, r sin τ, τ).

    The phase also fixes the glints on the boundary. Occlusion accents are
    determined by the depth of the corresponding half of each worldline.
    """
    top = base-height
    weight = unit(height/100)
    oval(x, base, r, r*squash, 0x103844, .45*weight)
    oval(x, base, r, r*squash, MINT, .46*weight, 1.6)
    # Fine meridians and subdued horizontal sections suggest the time axis.
    for i in range(24):
        X, Y = polar(x, base, r, tau*i/24, squash)
        line(X, Y, X, Y-height, MINT, weight*(.14 if i%6 else .56), 1 if i%6 else 1.6)
    if end-start > .01:
        n = int((end-start)/(pi/3))
        for i in range(1, n+1):
            dy = height*i*(pi/3)/(end-start)
            oval(x, base-dy, r, r*squash, MINT, .18*weight*unit((height-dy)/22), 1.2)
        line(x, base, x, top, SOFT, .31*weight, 1.15)
        circle(x, base, 3.8, SOFT, .64*weight)
        for side in (0, pi):
            def xyz(u):
                t = mix(start, end, u)
                return polar(x, base-height*u, r*RADIUS, t+side, squash)
            path = [xyz(i/240) for i in range(241)]
            poly(path, GOLD, .065*weight, 14)
            poly(path, GOLD, .125*weight, 7)
            for j in range(24):
                p = (j+.5)/24
                depth = .5-.5*sin(side+mix(start, end, p))
                poly(path[j*10:j*10+11], GOLD, (.54+.45*depth)*weight, 2.6+1.1*depth)
            for i in range(1, n+1):
                u = i*(pi/3)/(end-start)
                circle(*xyz(u), 2.7, GOLD, .76*weight)
            circle(*xyz(0), 4.7, GOLD, .8*weight)
            circle(*xyz(0), 9.3, GOLD, .43*weight, 1.3)
    disk(x, top, r, end, squash, signal)


def bookend(t, final=False):
    # The cylinder is a rolling window through the helical history.
    phase = (.52*t+.3) if not final else (.52*(t-56)+1.3)
    cylinder(934, 446, 228, phase-2.42*pi, phase, 282, .216, 1)
    line(659, 457, 659, 138, SOFT, .66, 1.7)
    arrowhead(659, 138, -pi/2, MINT)
    label("TIME", 659, 487, SOFT, 17, True)
    if final:
        text("A clue to the", 65, 201, 67, WHITE, "lora")
        text("interior", 65, 282, 67, MINT, "lora")
        line(67, 341, 133, 341, GOLD, .87, 2.4)
        text("Each height is the average of", 66, 399, 28, SOFT)
        text("one stress tensor component", 66, 439, 28, SOFT)
        text("at one boundary point.", 66, 479, 28, SOFT)
    else:
        text("What can the", 65, 214, 71, WHITE, "lora")
        text("boundary see?", 65, 300, 71, MINT, "lora")
        line(67, 355, 133, 355, GOLD, .86, 2.4)
        for i, (title, col) in enumerate((("Point masses in the interior", GOLD),
                                          ("Energy at the boundary", MINT))):
            pearl(79, 413+51*i, col, 6)
            text(title, 108, 422+51*i, 26, SOFT)


def positions(t):
    heading("One instant on a disk")
    phase = -.35*pi * (1-ease((t-6)/5.6))
    disk(322, 353, 176, phase)
    # An inset shows the local geometry of a single tip, independently of
    # the disk chart. A 72-degree missing sector leaves 288 degrees.
    cx, cy, radius = 760, 348, 110
    theta = DELTA*pi
    circle(cx, cy, radius, 0x0D2B32)
    face = [(cx, cy)] + points(cx, cy, radius, theta, tau-theta)
    poly(face, GOLD, .14, 0)
    poly(points(cx, cy, radius, theta, tau-theta), GOLD, 1, 2.7)
    for s in (-1, 1):
        line(cx, cy, *polar(cx, cy, radius, s*theta), GOLD, .9, 1.9)
    for k in range(8):
        first = -theta + k*theta/4
        poly(points(cx, cy, radius, first, first+theta/9, n=5), SOFT, .52, 1.6)
    poly(points(cx, cy, radius*.45, -theta, theta, n=30), MINT, .82, 2)
    pearl(cx, cy, GOLD, 6)
    text("72°", cx+78, cy+7, 21, MINT, center=True)
    line(888, cy, 928, cy, MINT, .69, 1.4)
    line(580, 199, 580, 503, BLUE, .54, 1.2)
    label("AT EACH MASS", 944, 273, GOLD)
    text("Deficit angle", 942, 323, 32, WHITE, "lora")
    text("20% of a turn", 942, 370, 26)
    text("δ = 0.20", 942, 411, 23, SOFT)
    # Label the ring, rather than following one of the two particles.
    p = polar(322, 353, 88, .78)
    poly([p, (443, 232), (474, 232)], GOLD, .76, 1.4)
    circle(*p, 3.7, GOLD)
    text("r = 0.50", 481, 239, 22, GOLD)
    poly([polar(322, 353, 176, pi+.51), (129, 471), (75, 471)], MINT, .81, 1.6)
    text("Rim", 75, 500, 21, MINT)


def stack(t):
    u = ease((t-14)/1.7)
    advance = ease((t-15.2)/6.1)
    p = advance*2.5*pi
    x = mix(322, 511, u)
    r = mix(176, 246, u)
    base = mix(353, 495, u)
    squash = mix(1, .204, u)
    h = 279*advance
    heading("How a circle becomes a helix")
    cylinder(x, base, r, 0, p, h, squash, ease((t-20)/1.7))
    line(160, 495, 160, 187, SOFT, u*.75, 1.9)
    arrowhead(160, 187, -pi/2, MINT, u, 13)
    circle(160, base-h, 5, MINT, u)
    label("TIME", 160, 527, SOFT, 18, True, u)
    x0 = 854
    label("TWO ANGLES", x0, 228, GOLD, 17, a=u)
    text("φ = τ", x0, 292, 40, WHITE, a=u)
    text("φ = τ + π", x0, 355, 40, WHITE, a=u)
    line(x0, 395, x0+304, 395, BLUE, u)
    text("τ    time in AdS units", x0, 442, 23, SOFT, a=u)
    text("φ    angle in radians", x0, 481, 23, SOFT, a=u)


def chart(phase, shown=1, reference=0, split=0):
    """The horizontal axis is the unwrapped rim. Heights are the live solution."""
    left, right, top, bottom = 602, 1193, 235, 489
    X = lambda x: left + (right-left)*x/tau
    Y = lambda v: bottom - (bottom-top)*v/.18
    text("Boundary energy density", left, 183, 25, WHITE, "inter-bold")
    text("in units of c / (2π)", right, 183, 20, SOFT, right=True)
    for i in range(4):
        y = Y(i*.05)
        line(left, y, right, y, BLUE, .64, 1.2)
        label(f"{i*.05:.2f}", left-16, y+6, GRAY if not i else SOFT, 18, right=True)
    for i, name in enumerate(("0", "π/2", "π", "3π/2", "2π")):
        x = X(i*tau/4)
        dashed(x, top, x, bottom, BLUE, .63, 1.1, 19)
        text(name, x, bottom+30, 20, SOFT, center=True)
    line(left, top, left, bottom, SOFT, .72, 1.3)
    line(left, bottom, right, bottom, SOFT, .72, 1.3)
    text("Boundary angle φ", (left+right)/2, 556, 21, SOFT, center=True)
    if reference > 0:
        for i in range(70):
            x = i*tau/70
            pts = [(X(s), Y(energy(s-pi/2))) for s in (x, x+.025, x+.05)]
            poly(pts, WHITE, reference*.57, 2)
    steps = max(2, int(375*shown))
    pts = []
    for i in range(steps+1):
        x = tau*shown*i/steps
        pts.append((X(x), Y(energy(x-phase))))
    y0 = Y(CONSTANT*split)
    poly([(left, y0)] + pts + [(pts[-1][0], y0)], MINT, .14, 0)
    if split:
        fill(left, y0, right-left, bottom-y0, GOLD, .25)
        line(left, y0, right, y0, GOLD, split*.91, 2.8)
    poly(pts, MINT, .08, 11)
    poly(pts, MINT, 1, 3.3)
    for offset in (0, pi):
        x = (phase+offset) % tau
        if x < tau*shown:
            pearl(X(x), Y(HI), MINT, 4.6)
    if shown < 1:
        x, y = pts[-1]
        line(x, y, x, bottom, GOLD, .94, 2.1)
        pearl(x, y, GOLD, 6)


def scan(t):
    heading("Unroll the rim into a graph")
    portion = ease((t-22.2)/7.3)
    theta = portion*tau
    cx, cy, r, phase = 287, 352, 157, pi/2
    disk(cx, cy, r, phase, signal=.85, dial=True)
    # An angular cursor sweeps the ring and the plot together.
    poly(points(cx, cy, r+7, 0, theta), GOLD, .84, 2.8)
    edge = polar(cx, cy, r+7, theta)
    dashed(cx, cy, *edge, GOLD, .57, 1.7, 13)
    pearl(*edge, GOLD, 6)
    chart(phase, portion)


def moving(t):
    heading("Two peaks travel with the pair")
    phase = pi/2 + tau*ease((t-30)/8)
    disk(287, 352, 157, phase, signal=1, dial=True)
    chart(phase)


def predict(t):
    advance = ease((t-42)/4.8)
    phase = pi/2 + pi*advance
    heading("When will the pattern repeat?" if t < 42 else "A half turn is enough")
    cx, cy, r = 287, 352, 157
    disk(cx, cy, r, phase, signal=1, dial=True)
    chart(phase, reference=1)
    if t < 42:
        # A quiet reading pause. The three dots are a visual countdown.
        for i in range(3):
            remain = unit((42-t)-i)
            circle(1097+31*i, 105, 6, GOLD, .26+.74*remain)
    else:
        poly(points(cx, cy, .5*r, pi/2, phase), GOLD, .89, 3.5)
        circle(*polar(cx, cy, .5*r, pi/2), 11, WHITE, .77, 1.6)
        text(f"Turned {round(180*advance)}°", 1194, 113, 27, GOLD, right=True)


def decompose(t):
    heading("Where does the curve come from?")
    phase = pi/2 + pi*ease((t-48)/8)
    chart(phase, split=1)
    label("ONE SYMMETRIC SOLUTION", 69, 186, GOLD)
    text("r = 0.50     δ = 0.20", 67, 232, 27, WHITE)
    line(69, 265, 477, 265, BLUE, .7)
    line(72, 311, 108, 311, MINT, 1, 4)
    text("Rotating part", 131, 320, 28, MINT, "inter-bold")
    text("Depends on φ − τ", 131, 360, 23, SOFT)
    line(72, 418, 108, 418, GOLD, 1, 4)
    text("Uniform part", 131, 427, 28, GOLD, "inter-bold")
    text(f"Adds {CONSTANT:.4f} everywhere", 131, 467, 23, SOFT)
    text("c is the central charge of the boundary theory.", 69, 549, 19, SOFT)


def draw(frame):
    global canvas
    t = frame/FPS
    scene = max(i for i, start in enumerate(TIMES[:-1]) if t >= start)
    surface = sk.Surface(*SIZE)
    canvas = surface.getCanvas()
    canvas.drawImage(BACKDROP, 0, 0)
    canvas.scale(SCALE, SCALE)
    # Hold related shots in place. Only the structural cuts dissolve.
    fade = 1
    for cut in (6, 14, 22, 48, 56):
        fade = min(fade, .17+.83*ease(abs(t-cut)/.34))
    if scene == 0:
        bookend(t)
    elif scene == 1:
        positions(t)
    elif scene == 2:
        stack(t)
    elif scene == 3:
        scan(t)
    elif scene == 4:
        moving(t)
    elif scene in (5, 6):
        predict(t)
    elif scene == 7:
        decompose(t)
    else:
        bookend(t, True)
    if fade < 1:
        fill(0, 0, W, 579, BG, 1-fade)
    chrome(t, scene)
    subtitles(t, scene)
    return surface.makeImageSnapshot()


def render(path, crf):
    cmd = ["ffmpeg", "-nostdin", "-v", "error", "-y", "-f", "rawvideo",
           "-pixel_format", "bgra", "-video_size", f"{SIZE[0]}x{SIZE[1]}",
           "-framerate", str(FPS), "-i", "pipe:0",
           "-vf", f"scale={W}:{H}:flags=lanczos:out_color_matrix=bt709,format=yuv420p",
           "-an", "-c:v", "libx264", "-threads", "4", "-preset", "medium",
           "-crf", str(crf), "-g", str(FPS*3), "-colorspace", "bt709",
           "-color_primaries", "bt709", "-color_trc", "bt709", "-movflags", "+faststart",
           "-metadata", "title=What can the boundary see?", str(path)]
    with Popen(cmd, stdin=PIPE) as encoder:
        for frame in range(FPS*DURATION):
            pixels = draw(frame).toarray(colorType=sk.ColorType.kBGRA_8888_ColorType)
            encoder.stdin.write(memoryview(pixels).cast("B"))
            if frame % (FPS*4) == 0:
                print(f"Encoded to {frame/FPS:.0f} s", flush=True)
        encoder.stdin.close()
        if encoder.wait():
            raise SystemExit("FFmpeg could not encode the film.")


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--frames", type=Path, help="Export only review stills to this directory.")
    parser.add_argument("--crf", type=int, default=21)
    args = parser.parse_args()
    if args.frames:
        args.frames.mkdir(exist_ok=True, parents=True)
        for t in (3, 10, 15, 19, 21, 27, 32, 39, 44, 47, 52, 60):
            still = draw(t*FPS).resize(W, H, sk.SamplingOptions(sk.CubicResampler.Mitchell()))
            still.save(str(args.frames / f"tour-{t:02d}.png"))
        return
    # Only replace the published film after the encoder has completed.
    with tempfile.TemporaryDirectory(dir=ORBIT) as tmp:
        output = Path(tmp) / "tour.mp4"
        render(output, args.crf)
        if output.stat().st_size >= 5_000_000:
            raise SystemExit("Over 5 MB. Increase --crf by one and retry.")
        output.replace(ORBIT / output.name)
    vtt(ORBIT / "tour.vtt")


if __name__ == "__main__":
    main()
