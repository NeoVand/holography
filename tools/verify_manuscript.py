"""Reproduce Figures 1–2, Tables 1–2 and the supplement's contour check.

From the repository root run
  python3 tools/verify_manuscript.py --csv sweep.csv --profiles profiles.csv

The JSON summary goes to stdout. No files are written without options.
Requires Node.js 24, Python 3, NumPy and SciPy. See SUBMISSION.md for versions.
"""
import argparse
from collections import Counter
import csv
import json
import math
from pathlib import Path
import platform
import subprocess

import numpy as np
import scipy
from scipy.optimize import brentq
from test_pair import CASES, contour, reference, transport

ROOT = Path(__file__).resolve().parents[1]
# Use the actual teaching application, including its default tolerances.
JS = r"""
import {pair, single, loopTrace, interiorRadius, recover}
  from './site/orbits/physics.js';
const {abs, PI, atanh, cos}=Math;
const rows=[], angles=[PI/2,3*PI/2], time=PI/2;
for(let i=15;i<=75;i++) for(let j=5;j<=35;j++){
  const r=i/100,d=j/100,m=pair(r,d);
  // The pair controls reach 0.75. Above 0.70 evaluate the analytic
  // one-body comparison directly, outside the drawing controls.
  const w=d*(2-d)/24,k=x=>w*((1-r*r)/(1+r*r-2*r*cos(x)))**2;
  const s=r<=.70?single(r,r,d):{
    E:2*w*(1+r*r)/(1-r*r),flux:(phi,t)=>k(phi-t)-k(phi+t)
  };
  const D2=recover(2*d,.5,loopTrace(m.active,3072));
  const Db2=2*atanh(interiorRadius(r,d,m.K,m.lambda,6144));
  const [f1a,f1b]=angles.map(phi=>s.flux(phi,time));
  const [f2a,f2b]=angles.map(phi=>m.flux(phi,time));
  rows.push({r,d,K:m.K,lambda:m.lambda,steps:m.steps,
    residual:m.residual,mesh_change:m.error,q_plus:m.q,
    D:m.D,Db:m.Db,D2,Db2,gap:m.gap,gap2:abs(D2-Db2),
    mean_one:s.E,mean_pair:m.E,f1a,f1b,f2a,f2b});
}
const profiles=[],s=single(.5,.5,.12),p=pair(.5,.12);
for(let degree=0;degree<=360;degree+=2){
  const phi=degree*PI/180;
  profiles.push({degree,phi,centred_one:s.energy(phi,time)-s.E,
    centred_pair:p.energy(phi,time)-p.E,flux_one:s.flux(phi,time),
    flux_pair:p.flux(phi,time)});
}
console.log(JSON.stringify({node:process.version,rows,profiles}));
"""


def check(ok, message):
    if not ok:
        raise ArithmeticError(message)


def oblique(r, d):
    """Recover K without using the imaginary-axis endpoint condition."""
    z = np.exp(.83j)

    def trial(k):
        # The radial stem and circular path are symmetric about the real axis.
        # In the (E,O) solution basis the two off-diagonal entries are imaginary.
        m = contour(r, d, k, 1)
        check(abs(m[1, 0].imag) > 1e-13, "Degenerate loop")
        slope2 = -m[0, 1].imag / m[1, 0].imag
        e, _, o, _ = transport(r, d, k, lambda x: (z*x, z))
        return abs(e)**2 - slope2 * abs(o)**2, slope2

    lo = -d*(2-d)*(1-r)**4/4
    k = brentq(lambda t: trial(t)[0], lo, 0.0, xtol=1e-14)
    residual, slope2 = trial(k)
    check(slope2 > 0 and abs(residual) < 1e-9, "Oblique match failed")
    return k, math.sqrt(slope2)


def row_checks(p):
    """A and B denote centred-energy and flux separations in the manuscript."""
    r, d, k = p["r"], p["d"], p["K"]
    w = d*(2-d)/24
    a = abs(k)*r*r/(3*(1-r*r)**2*(1+r*r))
    b = 8*w*r*(1+r*r)/(1-r*r)**2
    bound = r*(1-r)**4/(4*(1+r*r)**2)
    c1 = (p["f1a"]-p["f1b"])/2
    c2 = (p["f2a"]-p["f2b"])/2
    check(abs(c1-b) < 2e-13 and abs(c2) < 2e-13, "Flux symmetry failed")
    check(0 <= a/b <= bound+1e-12 and bound <= .02048, "Analytic bound failed")
    p.update(A=a, B=b, C1=c1, C2=c2, ratio=a/b, ratio_bound=bound)
    p["change_D"] = abs(p["D"]-p["D2"])
    p["change_Db"] = abs(p["Db"]-p["Db2"])


def cross_checks(p):
    r, d, k, slope = (p[name] for name in ("r", "d", "K", "lambda"))
    ref_k, ref_slope = reference(r, d)
    alt_k, alt_slope = oblique(r, d)
    h = np.diag([1., -slope*slope])
    loops = [contour(r, d, k, sign) for sign in (-1, 1)]
    p.update(adaptive_K=ref_k, adaptive_lambda=ref_slope,
             oblique_K=alt_k, oblique_lambda=alt_slope,
             error_K=abs(ref_k-k), error_lambda=abs(ref_slope-slope),
             error_K_oblique=abs(alt_k-k), error_lambda_oblique=abs(alt_slope-slope),
             trace_error=max(abs(m.trace()-2*np.cos(np.pi*d)) for m in loops),
             form_error=max(abs(m.conj().T@h@m-h).max() for m in loops))


def write_table(path, rows):
    if path:
        fields = list(dict.fromkeys(key for row in rows for key in row))
        with path.open("w", newline="", encoding="utf-8") as stream:
            table = csv.DictWriter(stream, fieldnames=fields, lineterminator="\n")
            table.writeheader()
            table.writerows(rows)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--csv", type=Path, help="1891 parameter rows, including 12 checks")
    parser.add_argument("--profiles", type=Path, help="Figure 1, every two degrees")
    args = parser.parse_args()
    run = subprocess.run(["node", "--input-type=module"], input=JS, text=True,
                         cwd=ROOT, stdout=subprocess.PIPE, check=True)
    data = json.loads(run.stdout)
    rows = data["rows"]
    for p in rows:
        row_checks(p)
    cases = [p for p in rows if (p["r"], p["d"]) in CASES]
    check(len(rows) == 1891 and len(cases) == 12, "Input grid mismatch")
    for p in cases:
        cross_checks(p)
    peaks = next(p for p in rows if (p["r"], p["d"]) == (.5, .12))
    observed = max(abs(x["centred_one"]-x["centred_pair"]) for x in data["profiles"])
    check(abs(peaks["A"]-observed) < 1e-13, "Centred energy mismatch")
    maxima = {name: max(p[name] for p in rows) for name in
              ("gap", "gap2", "mesh_change", "residual", "change_D", "change_Db", "ratio")}
    maxima.update({name: max(p[name] for p in cases) for name in
                   ("error_K", "error_lambda", "error_K_oblique",
                    "error_lambda_oblique", "trace_error", "form_error")})
    # Loose tolerances allow for platform-dependent floating-point differences.
    checks = {"gap": 1e-8, "gap2": 1e-9, "error_K": 2e-11, "error_lambda": 2e-11,
              "error_K_oblique": 2e-11, "error_lambda_oblique": 2e-11,
              "trace_error": 2e-10, "form_error": 2e-9}
    for name, limit in checks.items():
        check(maxima[name] < limit, f"{name} exceeded {limit}")
    result = dict(versions=dict(node=data["node"], python=platform.python_version(),
                                numpy=np.__version__, scipy=scipy.__version__),
                  grid_points=len(rows), cross_checks=len(cases),
                  step_counts=Counter(p["steps"] for p in rows),
                  mixed=sum(p["q_plus"] < -1 for p in rows),
                  nonpositive_pair_peak=sum(p["f2b"] <= 0 for p in rows),
                  maxima=maxima, reference=peaks)
    print(json.dumps(result, allow_nan=False, indent=2, sort_keys=True))
    write_table(args.csv, rows)
    write_table(args.profiles, data["profiles"])


if __name__ == "__main__":
    main()
