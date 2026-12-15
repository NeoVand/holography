import test from 'node:test';
import assert from 'node:assert/strict';
import lesson, {clockReading} from '../site/clock.js';

function near(a,b) {
  assert.ok(Math.abs(a-b)<1e-12,`Expected ${b}, got ${a}`);
}

// Clock bras <tick j|n> in the energy basis, with n = 0 through 7.
function tickBra(j,n){
  const angle=Math.PI*j*n/4;
  return [Math.cos(angle)/Math.sqrt(8),Math.sin(angle)/Math.sqrt(8)];
}

test('All eight clock readings are mutually orthogonal, including across the seam',()=>{
  for(let i=0;i<8;i++)for(let j=0;j<8;j++){
    let re=0,im=0;
    for(let n=0;n<8;n++){
      const [a,b]=tickBra(i,n), [c,d]=tickBra(j,n);
      re+=a*c+b*d;
      im+=b*c-a*d;
    }
    near(re,Number(i===j));near(im,0);
  }
});

test('Born probabilities for the stationary pair and its incoherent mixture',()=>{
  for(let percent=0;percent<=100;percent++){
    const v=percent/100;
    let marginal=0;
    for(let j=0;j<8;j++){
      const d=clockReading(j,v);
      const [a,b]=tickBra(j,0), [c,e]=tickBra(j,1);
      for(const sign of [1,-1]){
        // Project clock and qubit directly onto |tick j> and |±>.
        // Each factor of 1/√2 arises from a different superposition.
        const coherent=((sign*a+c)**2+(sign*b+e)**2)/4;
        const lottery=(a*a+b*b+c*c+e*e)/4;
        near(sign===1?d.jointPlus:d.jointMinus,v*coherent+(1-v)*lottery);
      }
      near(d.jointPlus+d.jointMinus,1/8);
      near(d.plus,d.jointPlus/(d.jointPlus+d.jointMinus));
      near(d.plus+clockReading((j+4)%8,v).plus,1);
      marginal+=d.jointPlus;
    }
    near(marginal,.5);
  }
});

test('Quarter turns, zero coherence and invalid readings',()=>{
  for(const [j,p] of [[0,1],[2,.5],[4,0],[6,.5]]){
    near(clockReading(j).plus,p);
    near(clockReading(j,0).plus,.5);
  }
  for(const [j,v] of [[-1],[8],[.5],[Infinity],[0,-.1],[0,NaN],[2,1.01]])
    assert.throws(()=>clockReading(j,v),RangeError);
  assert.equal(lesson.id,'clock');
});
