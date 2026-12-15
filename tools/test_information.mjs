// From the repository root run node --test tools/test_information.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {pageBits, pageLeadingBits, pageDiagnostics, islandInterval, informationWorkings, readSettings} from '../site/labs/information.js';

function near(x,y,tol=1e-12) {
  assert.ok(Math.abs(x-y)<tol, `${x} differs from ${y}`);
}

test('A two-qubit pair and the finite-size example', () => {
  near(pageBits(2,1), 1/(3*Math.LN2), 1e-15);
  near(pageBits(12,6), 5.278857933613293);
  near(pageBits(12,7)-pageBits(12,6), -0.459011372774223);
});

test('Exact Page mean against a reverse finite sum, in bits', () => {
  for(const N of [3,5,12,16,20]) {
    const total = 2**N;
    for(const k of [1, Math.floor(N/2), N-2]){
      const m=2**Math.min(k,N-k), n=total/m;
      let sum=0;
      for(let j=total;j>n;--j) sum+=1/j;
      near(pageBits(N,k), (sum-(m-1)/(2*n))/Math.LN2, 2e-12);
    }
  }
});

test('Leading Page estimate exposes finite-size corrections without replacing the exact mean', () => {
  near(pageLeadingBits(2,1),1-1/(2*Math.LN2));
  near(pageBits(2,1)-pageLeadingBits(2,1),0.20224586740746975);
  near(pageBits(12,6)-pageLeadingBits(12,6),0.00020545405777472325);
  for(let N=2;N<=20;N++)for(let k=0;k<=N;k++){
    const leading=pageLeadingBits(N,k), exact=pageBits(N,k);
    assert.ok(leading>=0 && leading<=exact+1e-12);
    assert.equal(leading,pageLeadingBits(N,N-k));
  }
  const balanced=[2,4,6,8,10,12].map(N=>pageBits(N,N/2)-pageLeadingBits(N,N/2));
  for(let i=1;i<balanced.length;i++)assert.ok(balanced[i]<balanced[i-1]);
  assert.throws(()=>pageLeadingBits(1,0),RangeError);
});

test('All finite systems are symmetric, concave and obey both capacity bounds', () => {
  for(let n=2; n<=20; ++n) {
    assert.equal(pageBits(n,0),0);
    assert.equal(pageBits(n,n),0);
    for(let k=1;k<n;++k) {
      const s=pageBits(n,k);
      assert.equal(s,pageBits(n,n-k));
      assert.ok(s>0 && s<Math.min(k,n-k));
      assert.ok(pageBits(n,k+1)+pageBits(n,k-1)<=2*s+1e-13);
    }
  }
  // At a balanced partition the large-system deficit approaches half a nat.
  near((10-pageBits(20,10))*Math.LN2, .5, 1e-6);
});

test('Exact entropy accounting separates entropy, deficit, correlation and conditional entropy', () => {
  for(let N=2;N<=20;N++) for(let k=0;k<=N;k++) {
    const d=pageDiagnostics(N,k), s=pageBits(N,k);
    near(d.entropy,s);
    assert.equal(d.radiationCapacity,k);
    assert.equal(d.holeCapacity,N-k);
    near(d.deficit,k-s);
    near(d.mutual,2*s);
    assert.ok(d.deficit>=-1e-12);
    assert.ok(d.mutual>=0 && d.mutual<=2*Math.min(k,N-k)+1e-12);
    if(k) near(d.conditional,s-pageBits(N,k-1));
    else assert.equal(d.conditional,null);
  }
  assert.deepEqual(pageDiagnostics(4,0), {
    entropy:0,radiationCapacity:0,holeCapacity:4,deficit:0,mutual:0,conditional:null
  });
  assert.deepEqual(pageDiagnostics(4,4), {
    entropy:0,radiationCapacity:4,holeCapacity:0,deficit:4,mutual:0,
    conditional:-pageBits(4,3)
  });
  near(pageDiagnostics(12,7).conditional,-0.459011372774223);
  assert.ok(pageDiagnostics(12,7).deficit>pageDiagnostics(12,6).deficit);
});

test('Full detector crosses with two thirds of the horizon entropy left', () => {
  const turn=1-(2/3)**1.5;
  const s=islandInterval(0,turn);
  near(s.turn,turn);
  near(s.last,2/3);
  near(s.entropy,2/3);
  assert.deepEqual(s.winners,[0,1]);
  assert.equal(islandInterval(0,0).entropy,0);
  assert.equal(islandInterval(0,1).entropy,0);
  // At t=7/8 the radius halves and the area falls to a quarter.
  const {last,costs}=islandInterval(0,7/8);
  near(last,.25);
  [1.5,.25,1.25].forEach((v,i)=>near(costs[i],v));
});

test('Delayed collection changes the winning island, including a triple tie', () => {
  const late=islandInterval(.55,.95);
  near(late.entropy,.722951027005075);
  near(late.turn,.9133974596215562);
  assert.deepEqual(late.winners,[2]);
  assert.deepEqual(islandInterval(.55,.87).winners,[0]);
  assert.deepEqual(islandInterval(.55,late.turn).winners,[0,2]);
  const initialTurn=islandInterval(0,0).turn;
  const later=islandInterval(initialTurn,1);
  assert.deepEqual(later.winners,[1,2]);
  assert.deepEqual(islandInterval(initialTurn,later.turn).winners,[0,1,2]);
});

test('Interval entropies obey the entropic triangle inequalities and endpoint complementarity', () => {
  for(let i=0;i<=100;i++) {
    const a=i/100;
    const early=islandInterval(0,a).entropy;
    near(islandInterval(a,a).entropy,0);
    near(islandInterval(a,1).entropy,early);
    for(let j=i;j<=100;j++) {
      const b=j/100;
      const joint=islandInterval(0,b).entropy;
      const interval=islandInterval(a,b);
      assert.ok(interval.entropy >= Math.abs(joint-early)-1e-12);
      assert.ok(interval.entropy <= joint+early+1e-12);
      assert.ok(interval.turn>=a && interval.turn<=1);
      if(b<interval.turn-1e-10) assert.deepEqual(interval.winners,[0]);
      if(b>interval.turn+1e-10) assert.equal(interval.winners.includes(0),false);
    }
  }
});

test('Displayed arithmetic is the plotted calculation, not a second approximation', () => {
  for(let start=0;start<=70;start+=5) for(let at=start;at<=100;at+=5) {
    const work=informationWorkings('islands',{start,at});
    const result=islandInterval(start/100,at/100);
    near(work.first,result.first);
    near(work.last,result.last);
    near(work.entropy,result.entropy);
    assert.deepEqual(work.costs,result.costs);
    assert.deepEqual(work.winners,result.winners);
  }
  for(let N=2;N<=20;N++) for(let k=0;k<=N;k++) {
    const work=informationWorkings('qubits',{qubits:N,emitted:k});
    assert.equal(work.smallDimension*work.largeDimension,work.totalDimension);
    assert.ok(work.smallDimension<=work.largeDimension);
    near((work.harmonicTotal-work.harmonicLarge-work.correction)/Math.LN2,work.entropy,2e-12);
    near(work.entropy,pageBits(N,k));
    near(work.leading,pageLeadingBits(N,k));
  }
  assert.throws(()=>informationWorkings('literal-black-hole',{}),RangeError);
});

test('Invalid physics inputs are rejected and malformed links have bounded controls', () => {
  for(const pair of [[NaN,1],[1,0],[-.3,.5],[.7,1.01],[0,Infinity]])
    assert.throws(()=>islandInterval(...pair),RangeError);
  for(const pair of [[4,5],[4,1.5],[1,1],[NaN,2],[21,0],[20,-1]])
    assert.throws(()=>pageBits(...pair),RangeError);
  const settings = query => readSettings(new URLSearchParams(query));
  assert.deepEqual(settings('start=100&at=-1&model=invalid&qubits=0&emitted=1e2&compare=NaN'),
    {model:'islands',start:70,at:70,qubits:2,emitted:2,compare:1});
  assert.deepEqual(settings('model=qubits&qubits=20&emitted=3&start=0&at=NaN&compare=0'),
    {model:'qubits',start:0,at:70,qubits:20,emitted:3,compare:0});
  for(let i=0;i<=140;i++) {
    const start=i*.5;
    const at=100*islandInterval(start/100,1).turn;
    const s=settings(`start=${start}&at=${at}`);
    assert.equal(islandInterval(s.start/100,s.at/100).winners.length,2);
  }
});


