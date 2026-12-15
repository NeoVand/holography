// Run from the repository root with Node 22.7+ (no dependencies):
//   node --test tools/test_orbits.mjs
// Tests the public orbit models. The pair shooting problem has a separate suite.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {trials} from '../site/book/trials.js';
import {
  binary, interiorRadius, loopTrace, pair, recover, single, split,
} from '../site/orbits/physics.js';

const {PI, abs, asinh, atanh, cos, cosh, sin, sinh, sqrt} = Math;
const period = 2 * PI;
test('The gallery opens one mass at the center with two energy peaks that later merge',()=>{
  const p=new URL(trials.orbit.href,'https://example.org/').searchParams;
  assert.equal(p.get('mode'),'single');
  const m=single(+p.get('a'),+p.get('b'),+p.get('d'));
  const t=+p.get('t');
  close(Math.hypot(...m.position(t)[0]),0,1e-14,'central crossing');
  for(const [time,expected] of [[t,[128,384]],[PI,[256]]]){
    const samples=Array.from({length:512},(_,i)=>m.energy(i*period/512,time));
    const peaks=samples.flatMap((v,i)=>v>samples[(i+511)%512] && v>samples[(i+1)%512]?[i]:[]);
    assert.deepEqual(peaks,expected);
    close(mean(phi=>m.energy(phi,time)),m.E,1e-13,'same energy');
  }
});
function close(actual, expected, tolerance, label) {
  assert.ok(Number.isFinite(actual) && abs(actual - expected) <= tolerance,
    label + ': got ' + actual + ', expected ' + expected + ' ± ' + tolerance);
}

// Periodic midpoint rule. All displayed charges are angular MEANS in these units.
function mean(f, n = 1024) {
  let total = 0;
  for (let j = 0; j < n; j++) total += f(period * (j + 0.5) / n);
  return total / n;
}
function derivative(f, x) {
  const h = 0.0002;
  return (f(x-2*h) - 8*f(x-h) + 8*f(x+h) - f(x+2*h)) / (12*h);
}
function checkCylinder(model) {
  const {energy, flux, E, J, max} = model;
  close(energy(0, 0), max, 2e-14, 'peak energy');
  for (const t of [0, 0.371, PI/2, -3.17]) {
    close(mean(x => energy(x,t)), E, 1e-13, 'integrated energy');
    close(mean(x => flux(x,t)), J, 1e-13, 'integrated angular momentum');
    for (const x of [-1.26, 0.13, 2.8, t, -t]) {
      const e = energy(x,t), j = flux(x,t);
      assert.ok(e <= max + 1e-13);
      close(energy(x+period,t), e, 1e-13, 'angle period');
      close(flux(x,t+period), j, 1e-13, 'time period');
      // Both components of stress conservation, tested on the displayed fields.
      close(derivative(s => energy(x,s),t), -derivative(y => flux(y,t),x),
        3e-9, 'energy continuity');
      close(derivative(s => flux(x,s),t), -derivative(y => energy(y,t),x),
        3e-9, 'momentum continuity');
    }
  }
}

const samples = [[0,0,0.2], [0,0.7,0.4], [0.7,0,0.12], [0.7,0.7,0.65],
  [0.24,0.6,0.35], [0.63,0.1,0.8], [0.12,0.7,0.99]];

test('single defect — integrated stress, Fourier moments and inverse boost', () => {
  for (const [a,b,d] of samples) {
    const m = single(a,b,d);
    checkCylinder(m);
    const h = (1-(1-d)**2)/24;
    close(m.h, h, 1e-15, 'rest weight');
    for (const [f,r,sign] of [[m.active,b,1],[m.other,a,-1]]) {
      const m0 = mean(f), m1 = mean(x => f(x)*cos(x));
      // Fourier convolution of the Poisson kernel with itself:
      // M_n = r^n (M_0 + n h), hence M_0² − M_1² = h².
      close(m0, (m.E+sign*m.J)/2, 1e-13, 'chiral charge');
      close(m0*m0-m1*m1, h*h, 1e-14, 'quadratic invariant');
      close(m1/(m0+h), r, 8e-14, 'boost inferred from stress');
      for (const n of [1,2,5]) {
        close(mean(x => f(x)*cos(n*x)), r**n*(m0+n*h), 1e-13, 'cosine moment');
        close(mean(x => f(x)*sin(n*x)), 0, 1e-13, 'sine moment');
      }
      close(loopTrace(f), cos(PI*d), 6e-11, 'boost invariant Hill trace');
      close(loopTrace(x => f(x+0.82)), cos(PI*d), 6e-11, 'change of base point');
    }
    const reversed = single(b,a,d);
    close(reversed.J, -m.J, 1e-14, 'reversed angular momentum');
    close(reversed.energy(0.4,0.8), m.energy(0.4,-0.8), 1e-14, 'reversed density');
    close(reversed.flux(0.4,0.8), -m.flux(0.4,-0.8), 1e-14, 'reversed flux');
  }
});

test('Klein orbits — boost map, reference clocks, charges and limiting shapes', () => {
  for (const [a,b,d] of samples) {
    const m = single(a,b,d);
    const point = t => m.position(t)[0];
    const [A] = point(0), [,B] = point(PI/2);
    if (a === b) close(B, 0, 1e-15, 'radial through center');
    if (a*b === 0) close(abs(B), A, 1e-15, 'circular orbit');
    if (a+b === 0) close(A, 0, 1e-15, 'static origin');
    if (a+b > 0) close(Math.sign(B), Math.sign(m.J), 0, 'orientation');
    // Pull back the empty AdS reference metric along x=sin(ρ)cos(φ), y=sin(ρ)sin(φ).
    // The rest-frame clock for the actual conical metric adds a factor 1−d.
    function rate(t) {
      const [x,y] = point(t), scale = 1-x*x-y*y;
      const dx = derivative(s => point(s)[0],t), dy = derivative(s => point(s)[1],t);
      assert.ok(scale > 0, 'the massive orbit stays in the disk');
      // Upper-right entry of B(−a) X B(−b) must vanish along the orbit.
      close((1+a*b)*x-(a+b)*cos(t), 0, 1e-14, 'rest-frame real component');
      close((1-a*b)*y-(b-a)*sin(t), 0, 1e-14, 'rest-frame imaginary component');
      const proper = sqrt(scale*(1-dx*dx-dy*dy)-(x*dx+y*dy)**2)/scale;
      const specificEnergy = 1/(proper*scale);
      close(specificEnergy, m.E/(2*m.h), 5e-10, 'specific energy');
      close((x*dy-y*dx)*specificEnergy, m.J/(2*m.h), 5e-10, 'specific angular momentum');
      return proper;
    }
    close(mean(rate, 256), 1, 1e-10, 'one reference period per global period');
  }
  const weak = single(0,0,1e-7);
  close(weak.E/weak.d, 1/6, 1e-8, 'small mass slope');
});

test('Hill transport — spinor sign, nonuniform change of chart and refinement', () => {
  const profiles = [[0,1], [1/32,0], [1/24,-1], [1/20,-cosh(PI/sqrt(5))]];
  for (const [weight,q] of profiles) {
    close(loopTrace(() => weight), q, 2e-12, 'constant coefficient trace');
    // Pull back a constant Hill potential by the smooth circle diffeomorphism
    // f(x)=x+0.35 sin(3x)/3. The half-density factor adds a Schwarzian.
    const profile = x => {
      const p = 1+0.35*cos(3*x), dp = -1.05*sin(3*x), ddp = -3.15*cos(3*x);
      const schwarzian = ddp/p-1.5*(dp/p)**2;
      return 1/24+(weight-1/24)*p*p-schwarzian/12;
    };
    close(loopTrace(profile), q, 3e-9, 'trace after chart change');
    const coarse = abs(loopTrace(profile,384)-q), fine = abs(loopTrace(profile,768)-q);
    assert.ok(fine < coarse/10, 'error drops with mesh refinement');
  }
});

// Independent 2×2 product in the SL(2,R) convention of the holonomy derivation.
function mul([a,b,c,d], [e,f,g,h]) {
  return [a*e+b*g, a*f+b*h, c*e+d*g, c*f+d*h];
}
const R = x => [cos(x),sin(x),-sin(x),cos(x)];
const P = s => [cosh(s),sinh(s),sinh(s),cosh(s)];
function traceOfRotations(d1,d2,D,shift=0) {
  const V = (d,s) => mul(mul(P(-s),R(PI*d)),P(s));
  const [a,,,z] = mul(V(d1,shift+D/2), V(d2,shift-D/2));
  return (a+z)/2;
}
test('binary — explicit rotation products, inverse, elliptic endpoints and swaps', () => {
  for (const sum of [0.1,1/3,0.58,0.87]) {
    for (const fraction of [0.12,0.32,0.5,0.74]) {
      const {d1,d2,quiet,Dmax} = split(sum,fraction);
      close(d1+d2, sum, 1e-15, 'total deficit');
      close(d1/sum, fraction, 1e-15, 'mass split');
      close(traceOfRotations(d1,d2,0), quiet, 1e-14, 'coincident limit');
      close(recover(sum,fraction,quiet), 0, 1e-14, 'inverse at coincidence');
      close(traceOfRotations(d1,d2,Dmax), -1, 2e-12, 'branch endpoint');
      let previous = quiet;
      for (const D of [0.003*Dmax,0.3*Dmax,0.91*Dmax,0.99999*Dmax]) {
        const m = binary(sum,fraction,D);
        assert.ok(m.q < previous && m.q > -1, 'monotonic elliptic trace');
        previous = m.q;
        close(m.q, traceOfRotations(d1,d2,D), 2e-12, 'product trace');
        close(m.q, traceOfRotations(d1,d2,D,0.35), 2e-12, 'change of origin');
        close(m.q, binary(sum,1-fraction,D).q, 2e-13, 'exchange of labels');
        close(recover(sum,fraction,m.q), D, 2e-12, 'known masses recover distance');
        close(loopTrace(() => m.activeWeight), m.q, 2e-12, 'active representative');
        close(loopTrace(() => m.quietWeight), quiet, 2e-12, 'quiet representative');
        close(m.E+m.J, 2*m.activeWeight, 1e-15, 'active charge');
        close(m.E-m.J, 2*m.quietWeight, 1e-15, 'quiet charge');
        assert.ok(m.J > 0 && m.equivalent <= D+2e-12);
        close(2*atanh(m.refRadius), m.equivalent, 2e-13, 'equal mass radius');
        const [[x,y],[u,v]] = m.position(0.63);
        close(x+u, 0, 1e-15, 'opposite x');
        close(y+v, 0, 1e-15, 'opposite y');
        close(2*atanh(Math.hypot(x,y)), D, 3e-14, 'developed separation');
      }
      assert.throws(() => binary(sum,fraction,Dmax), RangeError);
      assert.throws(() => binary(sum,fraction,Dmax+0.001), RangeError);
    }
  }
});

test('binary — distinct mass splits with identical total traces and weights', () => {
  const d = asinh(1), unequal = asinh(sqrt((1+sqrt(3))/2));
  for (const m of [binary(1/3,0.5,d), binary(1/3,0.25,unequal)]) {
    close(m.quiet, 1/2, 1e-15, 'quiet trace');
    close(m.q, 0, 1e-15, 'active trace');
    close(m.activeWeight, 1/32, 1e-15, 'active weight');
    close(m.quietWeight, 5/216, 1e-15, 'quiet weight');
    close(m.equivalent, d, 1e-15, 'minimum possible separation');
  }
  assert.ok(unequal > d);
});

test('equal pair — boundary charges and developed distance on both sides of q = −1', () => {
  for (const [r,d] of [[0.15,0.05],[0.4,0.2],[0.4,0.3],[0.75,0.35]]) {
    const m = pair(r,d);
    checkCylinder(m);
    close(interiorRadius(r,0,0,1), r, 2e-12, 'empty disk limit');
    close(loopTrace(() => m.quiet), cos(2*PI*d), 2e-12, 'quiet sector');
    const radius = interiorRadius(r,d,m.K,m.lambda,6144);
    assert.ok(radius > r && radius < 1);
    close(2*atanh(radius), m.D, 3e-9, 'refined bulk and boundary distances');
    close(m.Db,m.D, 3e-9, 'default bulk and boundary distances');
    close(m.gap, abs(m.Db-m.D), 2e-15, 'reported mismatch');
    close(m.q, traceOfRotations(d,d,m.Db), 3e-9*(1+abs(m.q)), 'bulk trace');
    if (m.q > -1) {
      const rep = binary(2*d,0.5,m.D);
      close(rep.q, m.q, 1e-14, 'elliptic representative of pair');
      assert.ok(abs(rep.activeWeight-m.mean) > 1e-7, 'profile mean differs from representative');
    } else {
      assert.throws(() => binary(2*d,0.5,m.D), RangeError);
    }
  }
});

test('opening figure — two similar energy profiles with opposite flux at the second peak', () => {
  const one = single(0.5,0.5,0.12), two = pair(0.5,0.12), t = PI/2;
  close(Math.hypot(...one.position(t)[0]), 0, 1e-14, 'crossing the center');
  const [[x,y],[u,v]] = two.position(t);
  close(x, 0, 1e-14, 'first position x');
  close(u, 0, 1e-14, 'second position x');
  close(y, 0.5, 1e-14, 'first disk coordinate');
  close(v, -0.5, 1e-14, 'second disk coordinate');
  let largest = 0;
  for (let k = 0; k < 4096; k++) {
    const phi = k*period/4096;
    const difference = (one.energy(phi,t)-one.E) - (two.energy(phi,t)-two.E);
    largest = Math.max(largest, abs(difference));
  }
  close(largest, 0.000062762066, 1e-10, 'maximum mean-subtracted difference');
  close(one.flux(3*t,t), -0.083555556, 1e-9, 'single object at second peak');
  close(two.flux(3*t,t), 0.067887539, 1e-9, 'orbiting pair at second peak');
});

test('invalid defect parameters are rejected', () => {
  for (const args of [[-0.1,0,0.2],[0,0.71,0.2],[0,0,0],[0,0,1],[0,NaN,0.1]]) {
    assert.throws(() => single(...args), RangeError);
  }
  for (const args of [[0,0.5,1],[1,0.5,1],[0.3,0,1],[0.3,1,1],[0.3,0.5,0],[0.3,0.5,NaN]]) {
    assert.throws(() => binary(...args), RangeError);
  }
});

// Exercise the same drawing paths as the interactive Figure 1. Record
// numeric coordinates as well as labels without requiring a DOM in CI.
import {compare} from '../site/orbits/render.js';
test('Figure 1 renders with shared axes and marked angles for all three quantities', () => {
  const before=globalThis.window;
  globalThis.window={devicePixelRatio:2};
  try {
    for(const w of [278,720])for(const key of ['centered','energy','flux']){
      let points=0;const labels=[];
      const finite=(...values)=>assert.ok(values.every(Number.isFinite));
      const noop=()=>{};
      const c={
        setTransform:noop, clearRect:noop, beginPath:noop, setLineDash:noop,
        stroke:noop, fill:noop, lineTo:finite, arc(x,y,r){finite(x,y,r);points++},
        fillText(text,x,y){finite(x,y);labels.push(text)}
      };
      const canvas={clientWidth:w,clientHeight:220,getContext:()=>c};
      compare(canvas,single(.5,.5,.12),pair(.5,.12),key);
      assert.equal(points,2);
      assert.equal(labels.length,10);
      assert.ok(labels.includes('3π/2'));
      assert.equal(canvas.width,2*w);
    }
  }finally{
    if(before===undefined)delete globalThis.window;
    else globalThis.window=before;
  }
});

import {massView,scale} from '../site/orbits/render.js';
test('one calibration covers the mass slider for energy and signed flux',()=>{
  // Test all solver inputs without repeating each shooting solve for both fields.
  for(let i=15;i<=75;i++){
    const r=i/100;
    const high=pair(r,.35);
    for(let j=5;j<=35;j++){
      const m=pair(r,j/100);
      for(const field of ['energy','flux'])
        assert.ok(scale(m,field)<=scale(high,field)+1e-12);
    }
  }
  for(const make of [d=>pair(.5,d), d=>single(.15,.55,d)]){
    const light=make(.05),heavy=make(.35);
    for(const field of ['energy','flux']){
      const low=massView(light,field,.12),high=massView(heavy,field,.12);
      assert.equal(low.limit,high.limit);
      assert.equal(low.reference.E,high.reference.E);
      assert.ok(scale(heavy,field)/high.limit>4*scale(light,field)/low.limit);
      assert.equal(massView(light,field,.05,false).limit,scale(light,field));
    }
  }
});

import {detectorTest} from '../site/orbits/detectors.js';
test('worksheet readings, transfer problem and the phase failure',()=>{
  const {one,two,unique,B}=detectorTest(.5,.12,PI/2,.005,.05,-.08);
  assert.equal(unique,true);
  close(one.left,.133556,5e-7,'A1');
  close(one.right,-.033556,5e-7,'A2');
  for(const x of [two.left,two.right])close(x,-.012112,5e-7,'run B');
  close(one.c,B,1e-13,'one-mass contrast');
  const transfer=detectorTest(.25,.12,PI/2,.005,.035,.12);
  close(transfer.gap,.02272711,5e-8,'transfer contrast');
  assert.equal(transfer.unique,true);
  assert.equal(detectorTest(.5,.12,PI/2,B/2,0,0).unique,false);
  assert.equal(detectorTest(.5,.12,PI,0,.13,.11).unique,false);
});

test('common shifts cancel and angular symmetry survives away from peak',()=>{
  for(const r of [.15,.25,.5,.7])for(const d of [.05,.12,.35])for(const t of [PI/2,1.89,2.7,PI]){
    const a=detectorTest(r,d,t,0,-.15,.075), b=detectorTest(r,d,t,0,.08,-.15);
    close(a.one.c,b.one.c,1e-13,'offset independence');
    close(a.two.c,0,1e-13,'symmetric pair');
    assert.ok(a.one.c<=a.B+1e-13&&a.one.c>=-1e-13);
    if(t===PI/2)close(b.one.c,b.B,2e-13,'peak separation');
  }
});
