(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.HOLOGRAPHY_STUDY=api;
})(typeof globalThis==='object'?globalThis:this,function(){
  const clean=value=>String(value??'').replace(/\s+/g,' ').trim();
  function promptFor(step,index){
    const head=clean(step?.head),latex=clean(step?.latex);
    if(!head||!Number.isInteger(index)||index<0||index>2)throw new TypeError('Invalid study step');
    if(index===0)return `Prediction · What would you measure or hold fixed to test “${head}”?`;
    if(index===2)return `Claim check · Explain “${head}” in one sentence. What does this calculation still not establish?`;
    if(/\\(?:long)?rightarrow|\\to|→/.test(latex))
      return 'Change check · Name what changes across the arrow and what stays fixed.';
    if(/=|\\(?:approx|simeq|equiv)/.test(latex))
      return 'Equation check · Read the equation as a sentence. What does each side represent, and why can they be equated?';
    return `Reasoning check · Which earlier idea is needed to justify “${head}”?`;
  }
  return Object.freeze({promptFor});
});
