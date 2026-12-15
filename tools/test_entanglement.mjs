// Run with node --test tools/test_entanglement.mjs on Node 22.7+.
import assert from "node:assert/strict";
import {test} from "node:test";
import {intervals, parseIntervals, dragEndpoint, geodesic, entanglementWorkings} from "../site/labs/entanglement.js";

const rad = Math.PI / 180;
const {abs, cos, sin, hypot, log, max} = Math;
const close = (a,b,tolerance=1e-12) => {
  assert.ok(Number.isFinite(a) && abs(a-b) <= tolerance,
    "Expected " + b + " within " + tolerance + ", received " + a);
};
function distance(a,b) {
  return hypot(cos(rad*a)-cos(rad*b),sin(rad*a)-sin(rad*b));
}

test("The three teaching presets and the unequal gap exercise",()=>{
  const tie=intervals([90,90,90]);
  assert.equal(tie.phase,"tie");
  assert.equal(tie.info,0);
  assert.equal(tie.x,.5);
  const joined=intervals([120,60,120]), split=intervals([60,120,60]);
  assert.equal(joined.phase,"joined");
  assert.equal(split.phase,"split");
  close(joined.info,log(3)/3);
  close(joined.x,.75);
  close(split.delta,-log(3)/3);
  close(split.x,.25);
  assert.equal(split.info,0);
  const half=intervals([90,60,90]);
  close(half.info,log(2/Math.sqrt(3))/3);
  close(half.x,2/(2+Math.sqrt(3)));
  assert.equal(intervals([89,90,90]).phase,"split");
  assert.equal(intervals([91,90,90]).phase,"joined");
});

test("Cross ratio from diagonal chords and mutual information from regulated lengths",()=>{
  // Compute geodesic lengths directly from four points at a common finite
  // radial cutoff. Each length divided by 4G_3 c is length in AdS units / 6.
  const r = 1-1e-7;
  const l = (a,b) => Math.acosh(1 + 2*(r*distance(a,b)/(1-r*r))**2) / 6;
  let count=0;
  for(let a=18;a<=306;a+=11) for(let g=18;g<=324-a;g+=13) {
    for(let b=18;b<=342-a-g;b+=17) {
      const m=intervals([a,g,b, (3*a-5*g+b)/2]);
      const [p,q,s,t]=m.ends;
      const split=l(p,q)+l(s,t), joined=l(p,t)+l(q,s);
      const crossing=l(p,s)+l(q,t);
      close(m.x,distance(p,q)*distance(s,t)/(distance(p,s)*distance(q,t)));
      assert.ok(crossing > max(split,joined));
      close(m.delta,split-joined,2e-12);
      close(m.info,split-Math.min(split,joined),2e-12);
      assert.ok(m.info>=0 && m.info<1.3 && m.x>0 && m.x<1);
      count++;
    }
  }
  assert.ok(count>1000);
});

test("The displayed RT arithmetic exactly reproduces every plotted phase",()=>{
  for(let a=18;a<=306;a+=9) for(let g=18;g<=324-a;g+=11) {
    for(let b=18;b<=342-a-g;b+=13) {
      const work=entanglementWorkings([a,g,b,271.5]);
      close(work.p,sin(a*rad/2)*sin(b*rad/2));
      close(work.q,sin(g*rad/2)*sin(work.h*rad/2));
      close(work.x,work.p/(work.p+work.q));
      close(work.delta,log(work.p/work.q)/3);
      close(work.info,max(0,work.delta));
      assert.equal(work.phase,work.delta>2e-14?'joined':work.delta< -2e-14?'split':'tie');
    }
  }
});

test("Exchanging the two intervals preserves the entropy gap and taking the complement reverses it",()=>{
  for (const spans of [[102,52,116],[19,26,290],[92,70,110],[18,162,18],[90,90,90],[306,18,18]]) {
    const {spans:[a,g,b,h],x,delta}=intervals(spans);
    close(intervals([b,h,a]).delta,delta);
    close(intervals([b,g,a]).x,x);
    close(intervals([g,b,h]).delta,-delta);
    close(intervals([g,b,h]).x,1-x);
  }
});

test("The plotted geodesics meet the rim at right angles, including major arcs and diameters",()=>{
  for (let d=18;d<=306;d++) {
    const a=d*7.5-180, curve=geodesic(a,d);
    const [px,py]=curve.point(0), [qx,qy]=curve.point(1);
    close(px,cos(a*rad)); close(py,sin(a*rad));
    close(qx,cos((a+d)*rad));close(qy,sin((a+d)*rad));
    if (d!==180) {
      const {cx,cy,radius}=curve;
      close(hypot(cx,cy),hypot(1,radius));
      close(px*(px-cx)+py*(py-cy),0,3e-11);
      close(qx*(qx-cx)+qy*(qy-cy),0,3e-11);
    }
    const [mx,my]=curve.point(.5);
    // Signed midpoint, negative for intervals wider than a semicircle.
    const signed=cos(d*rad/2)/(1+sin(d*rad/2));
    close(mx,signed*cos((a+d/2)*rad));
    close(my,signed*sin((a+d/2)*rad));
    for (let i=1;i<20;i++) assert.ok(hypot(...curve.point(i/20))<1);
  }
});

test("Moving each numbered endpoint leaves all other endpoints fixed, even across the angular seam",()=>{
  for (let i=0;i<4;i++) for(const angle of [0,270,359.5]) {
    const s=[102,52,116,angle], initial=intervals(s);
    for(const d of [-173,-1,1,20,135]) {
      const next=dragEndpoint(s,i,initial.ends[i]+d+720);
      const after=intervals(next);
      assert.ok(after.spans.every(a=>a>=18));
      assert.equal(after.spans.reduce((a,b)=>a+b),360);
      for(let j=0;j<4;j++) {
        if(j!==i) close(distance(after.ends[j],initial.ends[j]),0);
        else if(abs(d)<=20) close(distance(after.ends[j],initial.ends[j]+d),0);
      }
    }
  }
});

test("Shared-view inputs stay finite, ordered, and round-trip on the half-degree grid",()=>{
  for(const s of ["","a=&gap=x&b=NaN&angle=Infinity","a=-99&b=9999999&gap=361&angle=-721.5",
                  "a=1e300&gap=−88&b=18&angle=1e300","a=90&b=90&gap=90&angle=359.5"]) {
    const values=parseIntervals(new URLSearchParams(s));
    const {spans}=intervals(values);
    assert.ok(spans.every(x=>Number.isInteger(x) && x>=18));
    const [a,gap,b,angle]=values;
    assert.ok(angle>=0 && angle<360);
    assert.deepEqual(parseIntervals(new URLSearchParams({a,gap,b,angle})), values);
  }
  assert.throws(()=>intervals([145,120,95]),RangeError);
});

