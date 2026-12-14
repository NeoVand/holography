import test from "node:test";
import assert from "node:assert/strict";
import {solve, pulse, btz, shell, event, apparent} from "../site/labs/collapse.js";

const half = Math.PI / 2;
const masses = [.25, .36, .8, 1, 1.44, 2, 3.5, 4];
const close = (actual, expected, tol=2e-12) =>
  assert.ok(Number.isFinite(actual) && Math.abs(actual - expected) <= tol,
    `Expected ${expected}, found ${actual}`);

test("one global AdS shell with v=0 falls from the boundary to the center", () => {
  assert.equal(shell(-.001),null);
  assert.equal(shell(half+.001),null);
  close(shell(0),half);
  close(shell(half),0);
  for(let j=0;j<=20;j++){
    const t=half*j/20;
    close(t+shell(t)-half,0);
  }
});

test("an exactly solvable pair of flashes at μ=1", () => {
  const early=solve(1,-Math.PI/6), late=solve(1,Math.PI/6);
  assert.equal(early.outcome,"escape");
  assert.equal(late.outcome,"capture");
  close(early.radius,Math.sqrt(3));
  close(late.radius,1/Math.sqrt(3));
  close(early.q,2-Math.sqrt(3));
  close(late.q,Math.sqrt(3)-2);
  close(early.end,Math.log(2+Math.sqrt(3)));
  close(late.end,Math.log(2+Math.sqrt(3))+half);
  close(pulse(early,early.end),half);
  close(pulse(late,late.end),0);
  assert.equal(pulse(early,early.end+1e-6),null);
  assert.equal(pulse(late,late.end+1e-6),null);
});

test("event horizon traced back to its regular center, then joined to a marginal circle", () => {
  for(const mass of masses){
    const m = solve(mass,0);
    const crit = solve(mass,m.birth);
    assert.equal(crit.outcome,"critical");
    assert.equal(crit.end,Infinity);
    close(m.birth, Math.atan((1-mass)/(2*Math.sqrt(mass))));
    close(Math.tan(shell(m.joint)),Math.sqrt(mass));
    assert.equal(event(m,m.birth-1e-5),null);
    assert.equal(apparent(m,m.joint-1e-5),null);
    for(const t of [m.birth, (m.birth+m.joint)/2, m.joint, m.joint+2, 200]){
      close(pulse(crit,t),event(m,t));
      if(t>=m.joint){
        close(apparent(m,t),event(m,t));
        close(Math.tan(apparent(m,t))**2,mass);
      }
    }
    assert.equal(Math.sign(m.birth),Math.sign(1-mass));
  }
});

test("outgoing BTZ null equation and monotone common time on both branches", () => {
  for(const mass of masses) for(const emit of [-1.2,-.35,0,.46,1.28]){
    const m=solve(mass,emit);
    const h=1e-6;
    for(const a of [.02,.12,.26,.52,.8]){
      const v=a*Math.min(m.vEnd,2);
      const rho=btz(m,v), r=Math.tan(rho);
      const drdv=(Math.tan(btz(m,v+h))-Math.tan(btz(m,v-h)))/(2*h);
      const prediction=(r*r-mass)/2;
      close(drdv,prediction,2e-7*Math.max(1,Math.abs(prediction)));
      const dtdv=1-(btz(m,v+h)-btz(m,v-h))/(2*h);
      assert.ok(dtdv>=.4999999);
      close(pulse(m,v+half-rho),rho);
    }
  }
});

test("radius is continuous at the shell, pulse stays on its side of the event horizon", () => {
  for(const mass of masses) for(let k=-30;k<=30;k++){
    const m=solve(mass,k/20);
    assert.equal(pulse(m,m.emit-1e-5),null);
    close(pulse(m,m.emit),0);
    close(pulse(m,m.hit),shell(m.hit));
    close(btz(m,0),m.cross);
    close(pulse(m,m.hit+1e-9),m.cross,2e-9);
    assert.equal(m.outcome,m.emit<m.birth?"escape":m.emit>m.birth?"capture":"critical");
    const from=Math.max(m.emit,m.birth);
    const to=Math.min(8,m.end);
    if (to <= from) {
      // Some early pulses reach infinity before the first horizon circle exists.
      assert.equal(m.outcome,'escape');
      assert.equal(event(m,m.end),null);
      continue;
    }
    for(let j=1;j<9;j++){
      const t=from+(to-from)*j/9;
      const diff=pulse(m,t)-event(m,t);
      if(m.outcome==="critical") close(diff,0);
      else assert.equal(Math.sign(diff),Math.sign(m.q));
    }
  }
});

test("logarithmic delay on approach to the critical ray", () => {
  for(const mass of masses) for(const sign of [-1,1]){
    const {birth,R}=solve(mass,0);
    const a=solve(mass,birth+sign*1e-5);
    const b=solve(mass,birth+sign*1e-7);
    close(R*(b.vEnd-a.vEnd),Math.log(100),2e-5);
    assert.ok(b.end>a.end);
    assert.equal(b.outcome,sign<0?"escape":"capture");
  }
});

test("positive masses and interior emission times are required",()=>{
  for(const m of [0,-1,Infinity,NaN]) assert.throws(()=>solve(m,0),RangeError);
  for(const t of [-half,half,3,NaN]) assert.throws(()=>solve(1,t),RangeError);
});
