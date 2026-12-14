// One and two are the two preparations from the paper. These are
// ideal readings plus a constant within-run bias, without added noise.
import {single,pair} from './physics.js';

export function contrast(model,t,bias=0) {
  const left=model.flux(Math.PI/2,t)+bias;
  const right=model.flux(3*Math.PI/2,t)+bias;
  return {left,right,c:(left-right)/2};
}

export function detectorTest(r,d,t,eta,shiftOne,shiftTwo) {
  const one=contrast(single(r,r,d),t,shiftOne);
  const two=contrast(pair(r,d),t,shiftTwo);
  const w=d*(2-d)/24, B=8*w*r*(1+r*r)/(1-r*r)**2;
  const gap=Math.abs(one.c-two.c);
  // When the intervals touch, a single measurement could fit either
  // model. Treat floating-point residue near exact contact as contact.
  const unique=gap-2*eta>64*Number.EPSILON*Math.max(1,gap);
  return {one,two,B,gap,unique};
}
