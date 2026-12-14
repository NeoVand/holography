// The renderer uses 6 shots of 7 seconds at 24 fps. Parameter changes
// ease in and out, leaving the first and last half-seconds still.
export function shotAt(shots,time){
  const t=Math.min(42-1/24,Math.floor(24*Math.max(0,time))/24);
  const i=Math.floor(t/7), local=t-7*i, shot=shots[i];
  const q=Math.max(0,Math.min(1,(local-.5)/6)), blend=q*q*(3-2*q);
  const params={...shot.params};
  for(const [k,target] of Object.entries(shot.to||{})){
    const v=params[k]+(target-params[k])*blend;
    params[k]=shot.ints?.includes(k)?Math.round(v):v;
  }
  return {i,params,clock:shot.start+(shot.end-shot.start)*(local/7)};
}
