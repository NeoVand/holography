// spacing = b/b₀, scale = ℓₛ/ℓₛ₀, mass unit = b₀/(2πℓₛ₀²).
export function relativeMass([i,j], spacing, scale) {
  return Math.abs(i-j)*spacing/(scale*scale);
}

export function multiply([i,j],[k,l]) {
  return j===k ? [i,l] : null;
}

function mount(){
  const get=id=>document.getElementById(id);
  const grid=get('pairs');
  const gap=get('gap');
  let selected, first=null;
  const name=([i,j])=>i+' → '+j;
  const matrix=([i,j])=>'E'+'₀₁₂₃'[i]+'₀₁₂₃'[j];
  const cells=[];
  const label=text=>{
    const el=document.createElement('span');
    el.textContent=text;
    grid.append(el);
  };
  label('↘');
  for(let j=1;j<=3;j++)label(j);
  for(let i=1;i<=3;i++){
    label(i);
    for(let j=1;j<=3;j++){
      const button=document.createElement('button');
      button.type='button';
      const pair=[i,j];
      button.onclick=()=>{selected=pair;draw()};
      cells.push({pair,button});
      grid.append(button);
      if(i===1 && j===2)selected=pair;
    }
  }

  function draw(){
    const b=gap.valueAsNumber/16;
    const scale=Number(document.querySelector('[name=size]:checked').value);
    const [i,j]=selected;
    for(const {pair,button} of cells){
      const value=relativeMass(pair,b,scale);
      button.textContent=value;
      button.setAttribute('aria-label','From '+pair[0]+' to '+pair[1]+', mass '+value);
      button.setAttribute('aria-pressed',String(pair===selected));
      button.classList.toggle('held',pair===first);
    }
    get('pair').textContent=name(selected);
    get('mass').value='Mass = '+relativeMass(selected,b,scale);
    get('spacing').value=b*100+'%';
    gap.setAttribute('aria-valuetext',b*100+' percent of original spacing');

    // A fixed transverse scale keeps distances comparable, including at b=0.
    const x=n=>272+(n-2)*224*b;
    const labelX=n=>272+(n-2)*Math.max(54,224*b);
    get('leaders').setAttribute('d',b && b*224<54?
      [1,3].map(n=>'M'+labelX(n)+' 23L'+x(n)+' 36').join(' '):'');
    [...get('branes').children].forEach((el,k)=>{
      el.setAttribute('x',x(k+1));
      el.style.display=!b && k!==1?'none':'';
      const text=get('labels').children[k];
      text.setAttribute('x',labelX(k+1));
      text.textContent=!b?(k===1?'1, 2, 3':''):k+1;
    });
    const flat=x(i)===x(j);
    get('string').setAttribute('d','M'+x(i)+' 100H'+x(j));
    const tip=flat?1:Math.min(1,Math.abs(x(i)-x(j))/22);
    get('start').setAttribute('cx',x(i));
    get('start').setAttribute('r',5*tip);
    get('same').setAttribute('cx',x(i));
    get('same').style.display=flat?'':'none';
    get('arrow').style.display=flat?'none':'';
    get('arrow').setAttribute('transform','translate('+x(j)+' 100) rotate('+(j<i?180:0)+') scale('+tip+')');
    const caption=!b?'All three branes coincide. Every stretch mass vanishes.':
      i===j?'Both ends lie on the same brane. The span is zero.':
      'Edge-on view · '+(Math.abs(i-j)===1?'one gap':'two gaps');
    get('caption').textContent=caption;
    get('description').textContent='String '+name(selected)+'. '+caption;
    let hint;
    if(i===j)hint='Choose different endpoints so the string can stretch.';
    else if(scale===1)hint='Choose Half. Can you recover the original mass of '+Math.abs(i-j)+' by changing only the spacing?';
    else if(b===scale*scale)hint='You recovered the original mass. The spacing fell by the same factor as the square of the string scale.';
    else hint='Aim for '+Math.abs(i-j)+'. '+(b>scale*scale?'Bring the branes closer.':'Move the branes farther apart.');
    get('feedback').textContent=hint;
    if(first){
      const result=multiply(first,selected);
      get('product').textContent=matrix(first)+' × '+matrix(selected)+' = '+(result?
        matrix(result)+'. The shared label '+first[1]+' leaves '+name(result)+'.':
        '0. The first ends on '+first[1]+', but the second starts on '+i+'.');
    }else get('product').textContent='Try reversing the endpoints. Does the mass change?';
  }
  get('pin').onclick=()=>{
    first=first?null:selected;
    get('pin').textContent=first?'Release '+name(first):'Multiply by a second string';
    draw();
  };
  gap.oninput=draw;
  document.querySelectorAll('[name=size]').forEach(input=>input.onchange=draw);
  draw();
}

if(typeof document!=='undefined')mount();
