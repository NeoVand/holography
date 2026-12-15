import test from 'node:test';
import assert from 'node:assert/strict';
import chapter, {splitPairs, agree, compareAreas} from '../site/book/blackholes.js';
import {pageBits} from '../site/labs/information.js';

function near(x,y) { assert.ok(Math.abs(x-y)<1e-12, x+' vs '+y); }

test('The nested Bell pairs saturate the smaller-side bound at every cut', () => {
  assert.deepEqual(splitPairs(5),[[1,8],[2,7],[3,6]]);
  for (let k=0;k<=8;k++) {
    const split=splitPairs(k);
    assert.equal(split.length,Math.min(k,8-k));
    assert.equal(split.length,splitPairs(8-k).length);
    assert.equal(split.length%2,k%2);
  }
  for (const k of [-1,2.5,9,NaN]) assert.throws(()=>splitPairs(k),RangeError);
});

test('Joint sign probabilities from complex amplitudes leave either marginal uniform', () => {
  for (let angle=0;angle<=360;angle+=5) {
    const phi=angle*Math.PI/180;
    const prob=(a,b)=>((1+a*b*Math.cos(phi))**2+Math.sin(phi)**2)/8;
    near(agree(angle),prob(1,1)+prob(-1,-1));
    for (const a of [1,-1]) {
      near(prob(a,1)+prob(a,-1),.5);
      near(prob(1,a)+prob(-1,a),.5);
    }
  }
  near(agree(0),1);
  near(agree(90),agree(270));
  near(agree(180),0);
});

test('Page mean displayed for each cut agrees with a direct finite sum', () => {
  for(let k=0;k<=8;k++) {
    const m=2**Math.min(k,8-k), n=256/m;
    let mean=-(m-1)/(2*n);
    for(let j=n+1;j<=256;j++) mean+=1/j;
    mean/=Math.LN2;
    near(pageBits(8,k),mean);
    if(k>0&&k<8) {
      assert.ok(mean<splitPairs(k).length);
      assert.ok(chapter.pages[2].readout(k).includes(mean.toFixed(3)));
    }
  }
});

test('The gravitational turnover is one third in area loss and a different fraction in time', () => {
  const turn=compareAreas(1/3);
  near(turn.time,1-Math.sqrt(8/27));
  near(turn.hawking,turn.island);
  near(turn.entropy,2/3);
  for(let i=0;i<=30;i++) {
    const {time,hawking,island,entropy}=compareAreas(i/30);
    near(hawking,i/15);
    near(island,(30-i)/30);
    near(entropy,Math.min(i/15,(30-i)/30));
    near((1-time)**2,island**3);
  }
  for(const x of [-.1,1.2,NaN]) assert.throws(()=>compareAreas(x),RangeError);
});
