import {strict as assert} from 'node:assert';
import {test} from 'node:test';
import chapter, {pairCuts, excess, distance, onCurve, pairing} from '../site/book/emergence.js';

function near(actual,expected,tolerance=1e-12){
  assert.ok(Math.abs(actual-expected)<tolerance,actual+' differs from '+expected);
}

test('Opposite Bell pairs give the same entropy to a region and its complement',()=>{
  for(let n=0;n<=12;n++){
    const k=pairCuts(n).filter(Boolean).length;
    assert.equal(k,Math.min(n,12-n));
    assert.equal(k,pairCuts(12-n).filter(Boolean).length);
  }
  assert.deepEqual(pairCuts(7),[false,true,true,true,true,true]);
  for(const n of [-1,1.5,13])assert.throws(()=>pairCuts(n),RangeError);
});

test('The exact interval difference follows the endpoint chord and is symmetric',()=>{
  near(excess(60),0);
  near(excess(300),0);
  near(excess(180),Math.LN2/3);
  for(let x=30;x<=330;x+=5){
    const a=x*Math.PI/180;
    near(excess(x),Math.log(Math.hypot(1-Math.cos(a),Math.sin(a)))/3);
    near(excess(x),excess(360-x));
  }
  for(const deg of [0,360])assert.throws(()=>excess(deg),RangeError);
});

test('The drawn curves integrate to the displayed hyperbolic lengths',()=>{
  // Integrate ds/L = |dX| / depth directly in the hemisphere coordinates
  // used in the drawing. A Euclidean measurement would fail this check.
  for(const rho of [1,1.5,3,5])for(const angle of [60,180]){
    let integral=0, previous;
    const n=20000;
    for(let k=0;k<=n;k++){
      const [x,y,z]=onCurve(Math.PI/2,angle,rho,k/n);
      const depth=.5-z;
      near(Math.hypot(x,y,depth),1);
      near(y,Math.tanh(rho)*Math.cos(angle*Math.PI/360));
      if(!k || k===n)near(depth,1/Math.cosh(rho));
      if(previous){
        const [a,b,c]=previous;
        integral+=2*Math.hypot(x-a,y-b,depth-c)/(c+depth);
      }
      previous=[x,y,depth];
    }
    near(integral,distance(angle,rho),2e-5);
  }
});

test('A common cutoff cancels and reproduces the field theory difference',()=>{
  let remaining=Infinity;
  for(let step=10;step<=50;step++){
    const rho=step/10;
    near(distance(180,rho),2*rho);
    const error=excess(180)-(distance(180,rho)-distance(60,rho))/6;
    assert.ok(0<error && error<remaining);
    remaining=error;
  }
  assert.ok(remaining<.00005);
});

test('Symmetric two-arc competition agrees with regulated lengths and preserves a tie',()=>{
  const {min,max,step}=chapter.pages[3].control;
  for(let g=min;g<=max;g+=step){
    const value=pairing(g);
    near(value.info,Math.max(0,(distance(180-g,18)-distance(g,18))/3));
    assert.equal(value.phase,g<90?'joined':g>90?'split':'tie');
    near(value.delta,-pairing(180-g).delta);
  }
  near(pairing(60).info,Math.log(3)/3);
  near(pairing(90).x,.5);
  assert.equal(pairing(90).info,0);
  assert.match(chapter.pages[3].readout(90),/no unique region/);
});
