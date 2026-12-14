// Equal spinless defects at z = ±r. See pair.tex for the reduction of the
// disk monodromy problem to a real boundary condition on z = i s.
const tolerance = 1e-10;

// Solve on one mesh. Both columns of the fundamental matrix obey the same
// linear equation, so we can reuse the RK4 transfer matrix at each step.
function shoot(r, epsilon, steps) {
  const h = 1 / steps;
  const r2 = r * r;
  const fixed = new Float64Array(2 * steps + 1);
  const weight = new Float64Array(fixed.length);
  for (let i = 0; i < fixed.length; ++i) {
    const s = (i * h) / 2;
    const D = (r2 + s * s) * (1 + r2 * s * s);
    const a = r * (1 - s * s), b = s * (1 + r2);
    weight[i] = h * h / D;
    fixed[i] = weight[i] * 2 * epsilon * (1 - r2) ** 2 * (a * a - b * b) / D;
  }

  function integrate(K) {
    // E(i s) = e(s), O(i s) = i o(s). q(s) = T(i s) has a plus sign
    // in e'' = q e, o'' = q o. A, B, C include the factor h².
    let e = 1, ep = 0, o = 0, op = 1;
    let A = fixed[0] - K * weight[0];
    for (let i = 1; i < fixed.length; i += 2) {
      const B = fixed[i] - K * weight[i];
      const C = fixed[i + 1] - K * weight[i + 1];
      const aa = 1 + (A + 2 * B + A * B / 4) / 6;
      const ab = h * (1 + B / 6);
      const ba = (A + 4 * B + C + B * (A + C) / 2) / (6 * h);
      const bb = 1 + (C + 2 * B + B * C / 4) / 6;
      const nextE = aa * e + ab * ep;
      const nextO = aa * o + ab * op;
      ep = ba * e + bb * ep;
      op = ba * o + bb * op;
      e = nextE;
      o = nextO;
      if (!(e > 0 && o > 0)) throw new Error("Pair solution left the nodeless branch");
      A = C;
    }
    const F = ep / e + op / o - 1;
    const lambda = e / o;
    const W = e * op - ep * o;
    if (![F, lambda, W].every(Number.isFinite)) throw new Error("Nonfinite pair solution");
    return { K, lambda, F, W };
  }

  // Single-cone comparison gives −epsilon (1−r)^4 ≤ K ≤ 0. Give the
  // lower end a margin, and require opposite signs on every mesh.
  let left = integrate(-2 * epsilon * (1 - r) ** 4);
  let right = integrate(0);
  if (!(left.F > 0 && right.F < 0)) throw new Error("Unable to bracket pair solution");
  for (let n = 0; n < 60; ++n) {
    // Use false position first, then bisection to guarantee interval shrinkage.
    const f = n < 10 ? left.F / (left.F - right.F) : 0.5;
    const trial = integrate(left.K + (right.K - left.K) * f);
    if (Math.abs(trial.F) <= 3e-14) return trial;
    if (trial.F > 0) left = trial;
    else right = trial;
  }
  throw new Error("Pair shooting residual failed to converge");
}

/**
 * r is a coordinate radius on the Liouville disk. d = 4 G m is each
 * deficit angle divided by 2π. Both stresses are above the cylinder vacuum
 * in units c/(2π). x = φ − τ. Evaluate once per parameter change.
 * error: largest absolute mesh change of K or lambda (not a rigorous bound).
 * residual: absolute logarithmic derivative mismatch at s = 1.
 * Throws if inputs, bracket, branch, residual or refinement checks fail.
 */
export function solvePair(r, d) {
  if (!Number.isFinite(r) || !Number.isFinite(d) ||
      r < 0.15 || r > 0.75 || d < 0.05 || d > 0.35) {
    throw new RangeError("Pair requires 0.15 ≤ r ≤ 0.75 and 0.05 ≤ δ ≤ 0.35");
  }
  const epsilon = d * (2 - d) / 4;
  let prev = shoot(r, epsilon, 64);
  for (let steps = 128; steps <= 2048; steps *= 2) {
    const state = shoot(r, epsilon, steps);
    const { K, lambda, F, W } = state;
    const error = Math.max(Math.abs(K - prev.K), Math.abs(lambda - prev.lambda));
    if (error <= tolerance && Math.abs(W - 1) <= tolerance) {
      const r2 = r * r;
      // The same comparison at the origin bounds the developing map slope.
      const alpha = 1 - d;
      const slope = alpha * (1 - r2) * r ** (-d) / (1 - r2 ** alpha);
      if (K < -epsilon * (1 - r) ** 4 - tolerance ||
          lambda < slope - tolerance || lambda > slope * slope + tolerance) {
        throw new Error("Pair solution violates single-cone bounds");
      }
      const scale = epsilon * (1 - r2) ** 2;
      const mean = (2 * epsilon * (1 + r2) / (1 - r2) + K / (1 - r2 * r2)) / 6;
      const quiet = (1 - (1 - 2 * d) ** 2) / 24;
      function active(x) {
        if (!Number.isFinite(x)) throw new RangeError("Pair phase must be finite");
        const c = 2 * r * Math.cos(x);
        const p = 1 / (1 + r2 + c), m = 1 / (1 + r2 - c);
        return (scale * (p * p + m * m) + K * p * m) / 6;
      }
      return { K, lambda, error, residual: Math.abs(F), steps, mean, active, quiet };
    }
    prev = state;
  }
  throw new Error("Pair mesh refinement failed to converge");
}
