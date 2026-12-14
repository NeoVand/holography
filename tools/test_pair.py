"""Check the browser pair solver independently. Run python3 tools/test_pair.py.

Tests require Node.js, numpy and scipy. The live app has no such dependencies.
The reference calculation uses the holomorphic plane equation, complex
contours and adaptive DOP853 integration, independent of the real RK4 kernel.
"""

import json
from pathlib import Path
import subprocess
import unittest

import numpy as np
from scipy.integrate import solve_ivp
from scipy.optimize import brentq

MODULE = Path(__file__).resolve().parents[1] / "site" / "orbits" / "pair.js"
CASES = [(r, d) for r in (0.15, 0.23, 0.5, 0.75) for d in (0.05, 0.2, 0.35)]

# Import via a data URL to support Node versions where .js defaults to CommonJS.
JAVASCRIPT = r"""
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const src = readFileSync(process.argv[1]).toString('base64');
const {solvePair} = await import('data:text/javascript;base64,' + src);
for (const args of [[0,.2],[.751,.2],[.1,.05],[.5,.04],[.5,.36],['.5',.1],
                    [.5, NaN],[NaN,.2],[.5, Infinity],[.5]]) {
  assert.throws(() => solvePair(...args), RangeError);
}
assert.throws(() => solvePair(.5,.2).active(NaN), RangeError);
let count = 0, residual = 0, error = 0;
for (let i = 15; i <= 75; i++) for (let j = 5; j <= 35; j++) {
  const r=i/100, d=j/100, s=solvePair(r,d);
  assert(s.residual <= 3e-14 && s.error <= 1e-10);
  assert([128,256,512,1024,2048].includes(s.steps));
  assert(s.K < 0 && s.lambda > 1 && s.mean > s.quiet);
  assert(Math.abs(s.quiet-d*(1-d)/6) < 1e-15);
  const x = i - j*.1;
  assert(Math.abs(s.active(x) - s.active(-x)) < 1e-14);
  assert(Math.abs(s.active(x) - s.active(x+Math.PI)) < 2e-13);
  assert(s.active(0) >= s.active(x)-1e-13 && s.active(x) > 0);
  residual=Math.max(residual,s.residual);
  error=Math.max(error,s.error);
  count++;
}
const samples = JSON.parse(process.argv[2]).map(([r,d])=>{
  const s = solvePair(r,d);
  return {r,d,...s,values:Array.from({length:512},(_,i)=>s.active(i*Math.PI/256))};
});
console.log(JSON.stringify({count,residual,error,samples}));
"""


def stress(z, r, d, k):
    """Meromorphic stress on the doubled disk, independent of the real kernel."""
    eps = (1 - (1 - d) ** 2) / 4
    one = sum(((1 - p*p) / ((z - p) * (1 - p*z))) ** 2 for p in (-r, r))
    return eps * one + k / ((z*z - r*r) * (1 - r*r*z*z))


def transport(r, d, k, path, initial=None, end=1, times=None):
    """Continue [E, E', O, O'] along a path returning (z, dz/dt)."""
    def rhs(t, state):
        z, dz = path(t)
        a, b, c, h = state
        potential = stress(z, r, d, k)
        return dz * np.array([b, -potential*a, h, -potential*c])

    if initial is None:
        initial = np.eye(2, dtype=complex).ravel()
    result = solve_ivp(rhs, (0, end), initial, method="DOP853", t_eval=times,
                       rtol=4e-13, atol=1e-14)
    if not result.success:
        raise ArithmeticError(result.message)
    return result.y if times is not None else result.y[:, -1]


def contour(r, d, k, sign):
    """A stem, a counterclockwise circle around one source, and the return."""
    a = min(0.83*r, 0.70*(1-r))
    start = sign * (r - a)

    def circle(t):
        u = -sign * a * np.exp(2j*np.pi*t)
        return sign*r + u, 2j*np.pi*u

    y = transport(r, d, k, lambda t: (start*t, start))
    y = transport(r, d, k, circle, y)
    y = transport(r, d, k, lambda t: (start*(1-t), -start), y)
    return y.reshape(2, 2)


def reference(r, d):
    """Solve the unscaled reflection condition with a nonuniform complex path."""
    def data(k):
        # Stretch the path near the origin to resolve the coalescence limit.
        z = lambda t: (1j*r*np.sinh(t), 1j*r*np.cosh(t))
        a, b, c, h = transport(r, d, k, z, end=np.arcsinh(1/r))
        return (b*c + a*h + 1j*a*c).real, (1j*a/c).real

    k = brentq(lambda trial: data(trial)[0], -d*d/2, 0, xtol=1e-14) if d else 0
    return k, data(k)[1]


class PairChecks(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        run = subprocess.run(
            ["node", "--input-type=module", "-e", JAVASCRIPT, str(MODULE), json.dumps(CASES)],
            text=True, capture_output=True, check=False)
        if run.returncode:
            raise RuntimeError(run.stderr[-2500:])
        cls.data = json.loads(run.stdout)
        cls.samples = cls.data["samples"]

    def test_browser_grid(self):
        self.assertEqual(self.data["count"], 61*31)
        self.assertEqual(len(self.samples), len(CASES))

    def test_refinement_against_adaptive_reference(self):
        for s in self.samples:
            r, d = s["r"], s["d"]
            with self.subTest(r=r, d=d):
                k, lam = reference(r, d)
                self.assertLess(abs(k - s["K"]), 2e-11)
                self.assertLess(abs(lam - s["lambda"]), 2e-11)

    def test_disk_monodromies(self):
        for s in self.samples:
            r, d, k = s["r"], s["d"], s["K"]
            # These matrices act on (E,O), before the rescaling by lambda.
            form = np.diag([1, -s["lambda"]**2])
            for sign in (-1, 1):
                with self.subTest(r=r, d=d, sign=sign):
                    m = contour(r, d, k, sign)
                    self.assertLess(abs(np.linalg.det(m) - 1), 2e-10)
                    self.assertLess(abs(m.trace() - 2*np.cos(np.pi*d)), 2e-10)
                    diff = m.conj().T @ form @ m - form
                    self.assertLess(abs(diff).max(), 2e-9)

    def test_regular_rays_and_boundary_matching(self):
        for s in self.samples:
            r, d, k, lam = s["r"], s["d"], s["K"], s["lambda"]
            for angle in (0.12, 0.98, 1.87, 3.24, 5.99):
                with self.subTest(r=r, d=d, angle=angle):
                    direction = np.exp(1j*angle)
                    ray = lambda t: (direction*t, direction)
                    a, b, c, h = transport(r, d, k, ray, times=np.linspace(0, 1, 81))
                    self.assertLess(abs(a*h - b*c - 1).max(), 1e-10)
                    self.assertTrue(np.all(abs(a[:-1]) > lam * abs(c[:-1])))
                    self.assertLess(abs(a[-1] - direction*lam*c[-1].conjugate()), 2e-10)

    def test_stress_and_charges(self):
        for s in self.samples:
            r, d, k = s["r"], s["d"], s["K"]
            with self.subTest(r=r, d=d):
                x = np.arange(512)*np.pi/256
                z = np.exp(-1j*x)
                u = z**2*stress(z, r, d, k)/6
                self.assertLess(abs(u - s["values"]).max(), 1e-13)
                self.assertLess(abs(u.mean() - s["mean"]), 1e-14)
                # Single-source comparison bounds at the boundary.
                one = np.array([d*(2-d)/24 * ((1-r*r)/abs(z-p)**2)**2 for p in (-r, r)])
                self.assertTrue(np.all(one.max(axis=0) <= u.real + 1e-13))
                self.assertTrue(np.all(u.real <= one.sum(axis=0) + 1e-13))
                # Reflection makes every odd angular harmonic vanish.
                self.assertLess(abs(np.fft.fft(u)[1::2]).max(), 3e-12)

    def test_continuum_limits(self):
        # These limits are outside the UI. Use the independent solver only.
        k, lam = reference(.5, 0)
        self.assertEqual(k, 0)
        self.assertLess(abs(lam - 1), 1e-12)
        # First variation of the two single-cone factors at the origin.
        r = .5
        expected = 2*(-1 - (1+r*r)/(1-r*r)*np.log(r))
        slopes = []
        for d in (.002, .001):
            k, lam = reference(r, d)
            slopes.append((lam - 1)/d)
            self.assertLess(abs(k), .05*d*d)
        self.assertLess(abs(2*slopes[1]-slopes[0]-expected), 2e-7)
        # As the poles merge, recover a single defect with fraction 2d.
        d = .15
        z = np.exp(-1j*np.linspace(0, 2*np.pi, 63))
        last = np.inf
        for r in (.03, .005, .0002, .00004):
            k, lam = reference(r, d)
            self.assertGreater(lam, 0)
            err = abs(k + d*d/2)
            self.assertLess(err, last)
            last = err
        self.assertLess(last, 1e-7)
        self.assertLess(abs(z*z*stress(z, r, d, k)/6 - d*(1-d)/6).max(), 2e-8)


if __name__ == "__main__":
    unittest.main(verbosity=2)
