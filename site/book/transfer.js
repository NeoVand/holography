// The book keeps a single slider tick. The lab URL carries both that fixed
// reference and independently editable lab controls, including in copied views.
const choices = new Map([
  ['#quantum/4', ['code', 0, 100, '2.4']],
  ['#emergence/4', ['entanglement', 45, 135, '5.4']],
  ['#blackholes/1', ['information', 0, 8, '6.1']],
  ['#blackholes/3', ['information', 0, 8, '6.3']],
  ['#blackholes/4', ['information', 0, 30, '6.4']]
]);
const percent = fraction => Number((100*fraction).toFixed(1))+'%';

export function transfer(id, x) {
  // The same mass rule in a different dimension. Save Δ for the trip
  // back, never pass it to the fixed massless AdS₃ solver as a parameter.
  if (id==='#dictionary/3') {
    if (!Number.isFinite(x) || x<2 || x>4 || !Number.isInteger(4*x)) return null;
    const lab='reconstruction';
    const query=new URLSearchParams({lab,wave:'ground',frames:1,clock:0,px:0,py:0,lesson:id.slice(1),tick:x});
    return {id,lab,number:'4.3',label:'AdS₄ with Δ = '+x,modelChange:true,
      invite:'Compare two massless waves in AdS₃',
      question:'In the book, a massless field in AdS₄ has Δ = 3. Here the boundary has one space direction and one time direction, so Δ(Δ − 2) = 0. Both waves decay with Δ = 2. Can you tell them apart from the rim?',
      href:'labs/?'+query,back:'../book.html'+id+'?x='+x};
  }
  const spec = choices.get(id);
  if (!spec || !Number.isInteger(x) || x<spec[1] || x>spec[2]) return null;
  const [lab,,,number] = spec;
  let controls, label, question, invite;
  if (lab==='code') {
    controls = {kept:'AB',fault:'none',p0:300-3*x,p1:3*x,f1:0,f2:0,partner:1};
    label = x+'% chance of VV';
    invite = 'Send one half of this pair through the code';
    question = 'In the partner test, Alice keeps her photon and Bob encodes his as a qutrit with H = 0 and V = 1. Try Z on A. Can their digits still agree if their joint state changes?';
  } else if (lab==='entanglement') {
    controls = {a:180-x, gap:x, b:180-x, angle:90};
    label = 'two '+x+'° gaps';
    question = 'Can the cuts tie with different gaps? Try “Unequal gaps · tie”, then change interval A by one degree.';
    invite = 'Open the wedge lab with '+label;
  } else if (id==='#blackholes/4') {
    // In the slow Schwarzschild model, remaining area scales as
    // (1 − elapsed lifetime fraction)^(2/3). Round only at URL precision.
    const at = Number((100*(1-(1-x/30)**1.5)).toFixed(12));
    controls = {model:'islands', start:0, at};
    label = (x===10?'⅓':x===20?'⅔':percent(x/30))+' area lost';
    question = 'Start collecting at zero and choose “At the turn”. Why does losing a third of the horizon area take more than a third of the lifetime?';
    invite = 'See '+label+' on the lifetime curve';
  } else {
    controls = {model:'qubits', qubits:8, emitted:x};
    label = x+' of 8 collected';
    question = 'The book’s four nested Bell pairs reach the entropy ceiling. How close does a random pure state come on average? Try collecting four qubits.';
    invite = (id==='#blackholes/1'?'Compare with Page’s mean':'Open the Page lab')+' · '+label;
  }
  const query = new URLSearchParams({lab, ...controls, lesson:id.slice(1), tick:x});
  return {id, lab, number, label, question, invite, controls,
    href:'labs/?'+query, back:'../book.html'+id+'?x='+x};
}

// Never use a supplied URL as a return address. Only accept a known lesson
// paired with the right experiment and a tick on the original slider.
export function reference(params) {
  const raw = params.get('tick');
  if (!raw || !/^\d{1,3}(?:\.\d{1,2})?$/.test(raw)) return null;
  const ref = transfer('#'+params.get('lesson'),Number(raw));
  return ref && ref.lab===params.get('lab') ? ref : null;
}

// Use each experiment's parsers even after sharing a changed configuration.
export function compare(ref, params, mod) {
  const base = ref.controls;
  if (ref.lab==='code') {
    const state=mod.settings(params);
    const same=Object.entries(base).every(([key,value])=>key==='partner' ?
      params.get(key)===String(value) : state[key]===value);
    const p2=300-state.p0-state.p1;
    return {same,text:'Book pair · '+ref.label+'. '+(p2 ?
      'The partner test now includes a third digit with probability '+percent(p2/300)+'.' :
      'The partner test uses '+percent(state.p1/300)+' for 11 and '+percent(state.p0/300)+' for 00.')};
  }
  if (ref.lab==='entanglement') {
    const [a,g,b,angle] = mod.parseIntervals(params);
    const {x,phase,spans} = mod.intervals([a,g,b,angle]);
    const symmetric = a===b && g===spans[3];
    const result = phase==='tie' ? 'At ½ both cuts tie at leading order.' :
      phase==='joined' ? 'Above ½ the connected cut wins.' : 'Below ½ the separate caps win.';
    return {same:a===base.a && g===base.gap && b===base.b,
      text:(symmetric?'Equal arcs and equal gaps. ':'Gaps of '+g+'° and '+spans[3]+'°. ')+
        'Cross ratio x = '+Number(x.toFixed(6))+'. '+result};
  }
  const {model,qubits,emitted:k,start,at} = mod.readSettings(params);
  if (model!==base.model) return {same:false,text:'You changed models. Restore the book setting to compare like quantities.'};
  if (model==='qubits') {
    if (qubits!==8) return {same:false,text:'The book uses eight qubits. Return to eight to compare with the same four Bell pairs.'};
    // In the release order (1,8), (2,7), (3,6), (4,5) each cut splits
    // exactly min(k,8−k) pairs. This equality is special to that order.
    const split = Math.min(k,8-k);
    const difference = split-mod.pageBits(8,k);
    return {same:k===base.emitted, text:split ?
      'Nested Bell pairs give '+split+(split===1?' bit':' bits')+'. The exact random-state mean is '+difference.toFixed(3)+' bits lower.' :
      'One side is empty. Both the Bell-pair entropy and the random-state mean are zero.'};
  }
  const {last,winners} = mod.islandInterval(start/100,at/100);
  const why = at>=98 ? 'Slow evaporation can fail near the endpoint.' :
    start>0 ? 'Late collection changes the entropy comparison.' :
    winners.length>1 ? 'With ⅔ of the area left, the remaining lifetime fraction is ⅔ × √(⅔) ≈ 0.544.' :
    'Area scales with mass squared and remaining lifetime with mass cubed.';
  return {same:start===0 && at===base.at,
    text:percent(1-last)+' area lost at '+percent(at/100)+' of the lifetime. '+why};
}
