import {Scene,viewport,sample,mint,ice,gold,lilac,white} from './space.js';
// Per unit of the common left/right central charge. The film uses b=β/L.
export function evaluateTrial(radius, t) {
  if (![radius,t].every(value=>Number.isFinite(value) && value>0)) {
    throw new RangeError('Radius and inverse temperature must be finite and positive');
  }
  const b=2*Math.PI*t;
  const energy=b*radius**2/12;
  const vacuum=Math.PI**2/(3*b);
  const horizon=Math.PI*radius/3;
  return {energy,vacuum,horizon,total:energy+vacuum};
}

function mount(){
  const get=id=>document.getElementById(id);
  const trial=get('trial');
  const radius=()=>Number(document.querySelector('[name=radius]:checked').value);
  const x=k=>260+1.1*k;
  const y=ratio=>250-56*ratio;
  const temperature=k=>2**(k/100);
  const precision=n=>n.toFixed(5);

  const view=viewport(get('lines').closest('svg'),{
    hide:[...document.querySelectorAll('figure figcaption, figure .axis')],
    initial:{yaw:.55,pitch:.46},
    draw(c,w,h,cam){
      const s=new Scene(c,w,h,cam,{box:[1,.78,.7],pad:26});
      const point=(x,y)=>{
        const v=evaluateTrial(2**y,2**x);
        return [x/2,y*.78,(v.total/v.horizon-1)*.44-.68];
      };
      s.mesh((u,v)=>point(4*u-2,2*v-1),40,22,u=>u>.5?lilac:ice,.47,.39);
      s.flush();
      s.curve(u=>point(2*u-1,1-2*u),mint,2);
      const y=Math.log2(radius()),p=point(trial.valueAsNumber/100,y);
      s.highlight(sample(64,u=>point(2*u-2,y)),white);
      s.curve(u=>point(2*u,y),white,2.4,64,[5,5]);
      s.point(p,gold,5);
      s.label(p,'t = '+temperature(trial.valueAsNumber).toFixed(3),gold);
      s.label(point(-2,y),'¼',ice);s.label(point(2,y),'4',ice);
      s.label(point(-1,1),'R = 2',mint,0,16);s.label(point(1,-1),'R = ½',mint,0,16);
      return 'Drag to rotate. Height is the trial sum divided by horizon entropy. Both t and R use doubling steps. White follows the chosen radius. The mint valley has Rt = 1. Dashes extend the formula beyond t = 1.';
    }
  });
  function plot(){
    const R=radius();
    const lines=get('lines');
    lines.replaceChildren();
    for(const key of ['energy','vacuum','total']){
      for(const start of [-200,0]){
        const line=document.createElementNS('http://www.w3.org/2000/svg','path');
        const points=[];
        for(let k=start;k<=start+200;k++){
          const values=evaluateTrial(R,temperature(k));
          points.push(x(k)+','+y(values[key]/values.horizon));
        }
        line.setAttribute('d','M'+points.join(' L'));
        line.setAttribute('class',key);
        line.setAttribute('stroke','currentColor');
        line.setAttribute('stroke-width',key==='total'?3.5:2.5);
        if(start===0)line.setAttribute('stroke-dasharray','7 5');
        lines.append(line);
      }
    }
    update();
  }

  function update(){
    const R=radius(), k=trial.valueAsNumber, t=temperature(k);
    const {energy,vacuum,horizon,total}=evaluateTrial(R,t);
    const ratio=total/horizon;
    view.invalidate();
    get('temperature').value=t.toFixed(3);
    trial.setAttribute('aria-valuetext',t.toFixed(3)+' times the self-dual inverse temperature');
    get('energy').textContent=precision(energy/horizon);
    get('vacuum').textContent=precision(vacuum/horizon);
    get('sum').textContent=ratio.toFixed(5);
    get('trialValue').textContent=precision(total);
    get('area').textContent=precision(horizon);
    get('cursor').setAttribute('d','M'+x(k)+' 250V'+y(ratio));
    get('dot').setAttribute('cx',x(k));
    get('dot').setAttribute('cy',y(ratio));

    const balanced=R*t===1;
    let title, message;
    if(!balanced){
      title=R*t>1?'Move left toward higher temperature':'Move right toward lower temperature';
      message='The '+(R*t>1?'energy':'vacuum')+' term is larger. The sum is '+Number(((ratio-1)*100).toFixed(3))+'% above the horizon value.';
    }else if(R>1){
      title='Balanced in the hot regime';
      message='Both terms contribute half. For a large central charge c and a sparse spectrum of light states, the leading entropy agrees with gravity. Now try radius ½.';
    }else if(R===1){
      title='Balanced at the transition';
      message='Exchanging the two thermal cycles changes nothing at t = 1. The hot approximation alone cannot decide which contribution dominates here.';
    }else{
      title='The numbers agree. Does the argument hold?';
      message='The minimum lies on the dashed curve. At this low energy, the CFT spectrum matters. The agreement alone cannot establish a universal count.';
    }
    if(get('verdict').textContent!==title)get('verdict').textContent=title;
    get('feedback').textContent=message;
    get('solve').textContent=balanced?'Try another temperature':'Jump to the minimum';
  }
  trial.addEventListener('input',update);
  document.querySelectorAll('[name=radius]').forEach(el=>el.addEventListener('change',plot));
  get('solve').addEventListener('click',()=>{
    const optimum=-100*Math.log2(radius());
    trial.value=trial.valueAsNumber===optimum?(optimum===0?-100:0):optimum;
    update();
  });
  plot();
}

if(typeof document!=='undefined')mount();
