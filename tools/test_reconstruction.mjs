// Run with node --test tools/test_reconstruction.mjs. No browser or network.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {
  boundary, field, forecastError, measure, measuredResidual, preset, radial, reconstruct, relativeError,
  reconstructionClaim, reconstructionWorkings, snapshotSchedule,
} from '../site/labs/reconstruction.js';

const {sin,cos,PI,sqrt,abs} = Math;
const turn=2*PI;
const close=(x,y,tol=1e-11) => assert.ok(Number.isFinite(x) && abs(x-y)<=tol,
  'got '+x+', expected '+y+' ± '+tol);
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);

test('A second snapshot distinguishes the two standing waves but leaves a nonunique full fit',()=>{
  const a=preset('ground'),b=preset('overtone');
  assert.deepEqual(measure(a,1),measure(b,1));
  assert.deepEqual(reconstruct(measure(a,1)),reconstruct(measure(b,1)));
  for (const t of [0,PI/12,.42,2.3]) for(const angle of [0,.31,1.72]) {
    close(boundary(a,t,angle),cos(2*t));
    close(boundary(b,t,angle),cos(4*t));
    for (const r of [0,1/sqrt(3),.8,1]) {
      close(field(a,t,r,angle),(1-r*r)*cos(2*t));
      close(field(b,t,r,angle),(1-r*r)*(3*r*r-1)*cos(4*t)/2);
    }
  }
  for (const [c,second] of [[a,sqrt(3)/2],[b,.5]]) {
    const readings=measure(c,2), fit=reconstruct(readings);
    for (const value of readings[1]) close(value,second);
    close(measuredResidual(readings,fit),0);
    assert.ok(relativeError(c,fit)>.1);
    close(relativeError(c,reconstruct(measure(c,6))),0);
  }
});

test('all twelve radial shapes obey the massless Klein–Gordon equation', () => {
  for (let m=0;m<=3;m++) for (let n=0;n<=2;n++) {
    const w=2+m+2*n;
    close(radial(m,n,1),0);
    const edge=1-1e-9;
    close(radial(m,n,edge)/(1-edge*edge),1,3e-8);
    close(radial(m,n,0),m===0?(-1)**n/(n+1):0);
    for (const rho of [.14,.39,.69,1.03,1.36]) {
      // Fourth-order finite differences in the global radial angle, not in r.
      const h=.0006;
      const [a,b,c,d,e]=[-2,-1,0,1,2].map(k=>radial(m,n,sin(rho+k*h)));
      const first=(a-8*b+8*d-e)/(12*h);
      const second=(-a+16*b-30*c+16*d-e)/(12*h*h);
      const residual=second+first/(sin(rho)*cos(rho))+(w*w-(m/sin(rho))**2)*c;
      close(residual,0,5e-8);
    }
  }
});

test('boundary extraction agrees with the interior limit and the two-ring example', () => {
  const example=new Array(42).fill(0);
  example[0]=example[2]=1;
  close(field(example,0,0,.8),.5);
  close(boundary(example,0,.8),2);
  close(field(example,PI/2,0,.8),-1.5);
  close(boundary(example,PI/2,.8),0);
  const c=preset('twin'), r=1-1e-10;
  for (const t of [0,.26,2,3.91]) for (const theta of [.5,2.9,5.14]) {
    close(field(c,t,r,theta)/(1-r*r),boundary(c,t,theta),5e-8);
    close(field(c,t+turn,.7,theta),field(c,t,.7,theta+turn));
  }
});

// Independent data generator. No calls to the lab's forward functions.
// Coordinates are supplied in cycles and integer sample indices.
function synthesize(coef,count) {
  return Array.from({length:count},(_,j)=>Array.from({length:16},(_,k)=>{
    let signal=0;
    for(let i=0;i<coef.length;i++) {
      const channel=Math.floor(i/6),m=Math.ceil(channel/2),n=Math.floor(i/2)%3;
      const spatial=m===0?1:sqrt(2)*cos(m*k*turn/16-(channel%2===0?PI/2:0));
      const temporal=cos((2+2*n+m)*j*turn/24-(i%2)*PI/2);
      signal+=coef[i]*spatial*temporal;
    }
    return signal;
  }));
}
test('independent sensor readings recover all 42 basis vectors from six frames', () => {
  for(let i=0;i<42;i++) {
    const truth=new Array(42).fill(0);
    truth[i]=1;
    const independent=synthesize(truth,6);
    const answer=reconstruct(independent);
    assert.equal(answer.length,42);
    answer.forEach((a,j)=>close(a,truth[j]));
  }
});
test('independent mixed records reconstruct future and off-grid values', () => {
  const truth=Array.from({length:42},(_,i)=>cos(7*i/3)-sin(i*i+.17));
  for(let n=6;n<=12;n++) {
    const answer=reconstruct(synthesize(truth,n));
    close(relativeError(truth,answer),0,5e-14);
    close(boundary(answer,5.142,.09),boundary(truth,5.142,.09));
    close(field(answer,5.142,.53,1.67),field(truth,5.142,.53,1.67));
  }
});
test('short records fit the data with a minimum-norm solution', () => {
  const c=preset('packet');
  for(let n=1;n<=5;n++) {
    const data=synthesize(c,n), estimate=reconstruct(data);
    const residual=c.map((v,i)=>v-estimate[i]);
    for(const row of synthesize(residual,n)) row.forEach(x=>close(x,0));
    close(dot(estimate,residual),0); // fitted vector perpendicular to kernel error
    assert.ok(dot(estimate,estimate)<dot(c,c));
    for(let i=0;i<42;i++) {
      const e=new Array(42).fill(0);
      e[i]=1;
      const projected=reconstruct(synthesize(e,n));
      close(dot(estimate,e)-dot(estimate,projected),0);
    }
  }
});
test('snapshot twins have the same entire first trace but opposite probe signs', () => {
  const a=preset('packet'), b=preset('twin');
  for (let i=0;i<51;i++) close(boundary(a,0,i*.13),boundary(b,0,i*.13));
  close(field(a,0,.75,0),.8217064374300957);
  close(field(b,0,.75,0),-.3042995892636281);
  const guess=reconstruct(measure(a,1)), other=reconstruct(measure(b,1));
  close(relativeError(guess,other),0);
  close(field(guess,0,.75,0),.17747219247551993);
  assert.ok(abs(boundary(a,.19,1.5)-boundary(b,.19,1.5))>.1);
  close(relativeError(a,reconstruct(measure(a,4))),.442,5e-4);
});

test('seen-data fit and held-out prediction are distinct diagnostics', () => {
  for(const name of ['packet','twin','pulse','turn']) {
    const truth=preset(name), one=measure(truth,1), short=reconstruct(one);
    close(measuredResidual(one,short),0);
    assert.ok(forecastError(truth,short,1)>.1,name+' should not be identified by one frame');
    const six=measure(truth,6), exact=reconstruct(six);
    close(measuredResidual(six,exact),0);
    close(forecastError(truth,exact,6),0);
  }
});

test('reported residuals equal independent sums over seen and withheld sensors', () => {
  const truth=preset('packet'), readings=measure(truth,9,3), fit=reconstruct(readings);
  let seenNum=0,seenDen=0,futureNum=0,futureDen=0;
  for(let j=0;j<9;j++)for(let i=0;i<16;i++){
    const value=readings[j][i], residual=boundary(fit,j*PI/12,i*turn/16)-value;
    seenNum+=residual*residual;seenDen+=value*value;
  }
  for(let j=9;j<25;j++)for(let i=0;i<16;i++){
    const value=boundary(truth,j*PI/12,i*turn/16);
    const residual=boundary(fit,j*PI/12,i*turn/16)-value;
    futureNum+=residual*residual;futureDen+=value*value;
  }
  close(measuredResidual(readings,fit),sqrt(seenNum/seenDen));
  close(forecastError(truth,fit,9),sqrt(futureNum/futureDen));
  assert.ok(measuredResidual(readings,fit)>0);
  assert.ok(forecastError(truth,fit,9)>0);
});

test('diagnostic scores reject malformed inputs', () => {
  const truth=preset('packet'), fit=reconstruct(measure(truth,6));
  assert.throws(()=>measuredResidual([],fit),RangeError);
  assert.throws(()=>measuredResidual(measure(truth,1),fit.slice(1)),RangeError);
  assert.throws(()=>forecastError(truth,fit,0),RangeError);
  assert.throws(()=>forecastError(truth,fit,6,26),RangeError);
});

test('live solve accounting separates samples, equations, rank and nullity', () => {
  for(let frames=1;frames<=12;frames++) for(const noise of [0,1,12]) {
    const work=reconstructionWorkings(frames,noise);
    assert.equal(work.rawReadings,16*frames);
    assert.equal(work.projectedEquations,7*frames);
    assert.equal(work.rowsPerChannel,frames);
    assert.equal(work.columnsPerChannel,6);
    assert.equal(work.rank,7*Math.min(frames,6));
    assert.equal(work.nullity,42-work.rank);
    assert.equal(work.regime,frames<6?'underdetermined':frames===6?'determined':'overdetermined');
    assert.equal(work.solve,frames<6?'minimum-norm':frames===6?'square QR':'least-squares QR');
  }
  assert.match(reconstructionClaim(1,0).text,/matches the single snapshot/);
  assert.match(reconstructionClaim(1,1).text,/seven retained angular projections/);
  assert.doesNotMatch(reconstructionClaim(1,1).text,/matches the single snapshot/);
  assert.throws(()=>reconstructionWorkings(0,0),RangeError);
});

test('seeded noise is nested and the tall fit is least squares', () => {
  const truth=preset('pulse'), record=measure(truth,11,4);
  assert.deepEqual(record.slice(0,4),measure(truth,4,4));
  const fit=reconstruct(record), pred=synthesize(fit,11).flat();
  const error=record.flat().map((u,i)=>u-pred[i]);
  assert.ok(dot(error,error)>0);
  for(let i=0;i<42;i++) {
    const basis=new Array(42).fill(0); basis[i]=1;
    // Least squares leaves no component in the column space.
    close(dot(error,synthesize(basis,11).flat()),0,2e-12);
  }
  close(relativeError(truth,reconstruct(measure(truth,11,8))),
    2*relativeError(truth,fit));
});
test('reported bulk error matches direct quadrature over disk and time', () => {
  const truth=preset('twin'), fit=reconstruct(measure(truth,4,2));
  let original=0,difference=0;
  // Uniform midpoint spacing in r² gives equal projected area.
  for(let j=0;j<120;j++) for(let u=0;u<20;u++) for(let k=0;k<8;k++) {
    const r=sqrt((j+.5)/120),t=turn*u/20,theta=turn*k/8;
    const v=field(truth,t,r,theta),w=field(fit,t,r,theta);
    original+=v*v;
    difference+=(v-w)**2;
  }
  close(relativeError(truth,fit),sqrt(difference/original),.0002);
});
test('decoder rejects malformed, nonfinite and unsupported measurements', () => {
  for(const invalid of [null,[],[[1]],measure(preset('turn'),13),[Array(16).fill(NaN)]]) {
    assert.throws(()=>reconstruct(invalid),RangeError);
  }
});


test('strobe rank agrees with elimination on all 96 sensor rows at each spacing',()=>{
  for (const [d,expected] of [[12,42],[6,27],[3,21],[1,7]]) {
    const {times,rank}=snapshotSchedule(d);
    assert.equal(times.length,6);
    assert.equal(rank,expected);
    const basis=Array.from({length:42},(_,k)=>Array.from({length:42},(_,j)=>Number(j===k)));
    const matrix=times.flatMap((t,i)=>{
      close(t,i*PI/d);
      const difference=boundary(preset('ground'),t,0)-boundary(preset('overtone'),t,0);
      if (d<=3) close(difference,0);
      else if (i===1) assert.ok(abs(difference)>.3);
      return Array.from({length:16},(_,j)=>basis.map(c=>boundary(c,t,j*turn/16)));
    });
    let pivots=0;
    for(let col=0;col<42;col++){
      let p=pivots;
      for(let k=p+1;k<matrix.length;k++) if(abs(matrix[k][col])>abs(matrix[p][col])) p=k;
      if(abs(matrix[p][col])<1e-9) continue;
      const pivot=matrix[p];
      [matrix[p],matrix[pivots]]=[matrix[pivots],pivot];
      for(const row of matrix.slice(++pivots)){
        const factor=row[col]/pivot[col];
        for(let j=col;j<42;j++) row[j]-=factor*pivot[j];
      }
    }
    assert.equal(pivots,rank);
  }
});
