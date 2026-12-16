import {turn,clamp,pair,single} from './physics.js';
const {PI,cos,sin,abs,min,max,round}=Math;
const mint='#83fbe0',gold='#ffd18a',gray='#98b9c3',ink='#eaf9f4';
function line(c,points,color,width=1,dash=[]){
  c.beginPath();c.strokeStyle=color;c.lineWidth=width;
  if(dash.length)c.setLineDash(dash);
  for(const [x,y] of points)c.lineTo(x,y);
  c.stroke();if(dash.length)c.setLineDash([]);
}
function dot(c,[x,y],r,color){
  c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,turn);c.fill();
}
function glow(c,p,r,col){
  const g=c.createRadialGradient(...p,0,...p,r);
  g.addColorStop(0,col+'90');g.addColorStop(.35,col+'38');g.addColorStop(1,col+'00');
  dot(c,p,r,g);
}
function label(c,s,x,y,col=gray,pos='left',font='11px Mono,monospace'){
  c.font=font;c.textAlign=pos;c.textBaseline='middle';c.fillStyle=col;c.fillText(s,x,y);
}
function canvas(el){
  const w=el.clientWidth,h=el.clientHeight,dpr=clamp(window.devicePixelRatio,1,2.5);
  if(el.width!==round(w*dpr)||el.height!==round(h*dpr)){
    el.width=round(w*dpr);el.height=round(h*dpr);
  }
  const c=el.getContext('2d');
  c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,w,h);
  c.lineCap='round';c.lineJoin='round';
  return [c,w,h];
}
const sample=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n));
const tone=(v)=>{
  const a=min(1,abs(v));
  return (v<0?[14+233*a,40+119*a,53+64*a]:[14+116*a*a,40+213*a,53+171*a]).map(round);
};
export const scale=(m,field)=>field==='energy'?m.max:
  m.mode==='single'?max(m.active(0)-m.other(PI),m.other(0)-m.active(PI)):
  max(m.active(0)-m.quiet,m.quiet-m.active(PI/2));
const norm=(m,f)=>Math.max(scale(m,f),1e-14);
// The vertical scale depends on geometry, never the selected mass. For the
// single-source family the only mass factor is d(2-d). For the binary the
// two endpoint envelopes are checked on the full slider grid in CI.
export function massView(m,field,pinned=.05,fixed=true){
  const atMass=d=>m.mode==='pair'?pair(m.r,d):single(m.a,m.b,d);
  const reference=atMass(pinned);
  const largest=atMass(m.mode==='pair'?.35:.7);
  const limit=fixed?max(scale(largest,field),scale(m,field),scale(reference,field)):scale(m,field);
  return {reference,limit};
}
const rimColor=(v,alpha=1)=>'rgba('+tone(v).join(',')+','+alpha+')';

// Unroll one exact period of the cylinder. Pixel rows are samples of
// increasing look-back time. Moving the cut keeps the mesh stationary.
export function heatmap(m,field,ceiling=norm(m,field)){
  const el=document.createElement('canvas');
  const w=el.width=680,h=el.height=400;
  const c=el.getContext('2d'),image=c.createImageData(w,h),data=image.data;
  const limit=max(ceiling,1e-14),colors=sample(1024,u=>tone(2*u-1));
  for(let j=0,i=0;j<h;j++)for(let k=0;k<w;k++){
    const v=m[field](turn*(k+.5)/w,-turn*(j+.5)/h)/limit;
    const rgb=colors[clamp(round((v+1)*512),0,1024)];
    data[i++]=rgb[0];data[i++]=rgb[1];data[i++]=rgb[2];data[i++]=255;
  }
  c.putImageData(image,0,0);return el;
}

export function plot(el,m,s,heat){
  const [c,w,h]=canvas(el),{t,field:f,probe}=s;
  const signed=f==='flux',limit=max(s.limit??norm(m,f),1e-14);
  const x=38,y=12,r=w-10,W=r-x,H=round(h*.44)-17;
  const top=H+49,bottom=h-23,ht=bottom-top;
  if(ht<3)return;
  const X=phi=>x+W*phi/turn, Y=v=>y+H*(1-v/limit)/(signed?2:1);
  c.save();c.beginPath();c.rect(x,top,W,ht);c.clip();
  const dy=top+(t/turn%1)*ht;
  c.drawImage(heat,x,dy-ht,W,ht+.5);c.drawImage(heat,x,dy,W,ht+.5);
  c.restore();
  for(let i=0;i<=4;i++){
    const xp=X(i*PI/2);
    line(c,[[xp,y],[xp,y+H]],'#39566685',.85);
    line(c,[[xp,top],[xp,bottom]],'#9ce5d635',.75);
    label(c,['0','π/2','π','3π/2','2π'][i],xp,h-7,gray,'center');
  }
  for(const u of [0,.5,1]){
    const v=limit*(1-(signed?2:1)*u);
    line(c,[[x,y+u*H],[r,y+u*H]],v===0?'#567483':'#314750',.8);
    const str=abs(v)<1e-12?'0':v.toFixed(limit<.1?3:2);
    label(c,str,x-4,y+u*H,gray,'right','10px Mono, monospace');
    line(c,[[x,top+u*ht],[r,top+u*ht]],'#a7e1d944',.7);
    label(c,['now','−π','−2π'][2*u],x-6,top+u*ht,gray,'right','10px Mono, monospace');
  }
  if(s.ref&&abs(s.ref.d-m.d)>1e-10){
    const ref=sample(480,a=>[X(a*turn),Y(s.ref[f](a*turn,t))]);
    line(c,ref,'#c0adffdc',1.8,[5,5]);
  }
  const curve=sample(480,a=>[X(a*turn),Y(m[f](a*turn,t))]);
  for(const sign of signed?[1,-1]:[1]){
    if(signed){
      c.save();c.beginPath();c.rect(x-2,sign>0?y-2:Y(0),W+4,H/2+2);c.clip();
    }
    const col=sign>0?mint:'#ffa176';
    const gr=c.createLinearGradient(0,sign>0?y:y+H,0,Y(0));
    gr.addColorStop(0,col+'59');gr.addColorStop(1,col+'09');
    line(c,curve,col,2.2);
    c.lineTo(r,Y(0));c.lineTo(x,Y(0));c.closePath();c.fillStyle=gr;c.fill();
    if(signed)c.restore();
  }
  label(c,'Past cycle',x,H+32,ink,'left','12px Inter,sans-serif');
  if(w>330)label(c,'angle φ →',r,H+32,gray,'right');
  const xp=X(probe), yp=Y(m[f](probe,t));
  line(c,[[xp,y-3],[xp,y+H]],gold,1,[3,4]);
  line(c,[[xp,top],[xp,bottom]],'#04141eaa',2.5);
  line(c,[[xp,top],[xp,bottom]],gold,1.2,[3,3]);
  dot(c,[xp,yp],6,'#04141e');dot(c,[xp,yp],4,gold);
  dot(c,[xp,top],3,gold);
}
export function sliceCenter(w,h){
  const [top,foot]=w<435?[52,42]:[57,46];
  return [w/2,(h+top-foot)/2];
}

export function bulk(el,m,s){
  const [c,w,h]=canvas(el),{t,yaw,tilt,probe,field:f,view}=s;
  const disc=view==='disk',binary=m.mode==='binary';
  const small=w<435,xc=w/2,y0=small?52:57,foot=small?42:46;
  const R=disc?min(.35*w,(h-y0-foot)/2.42):min(.36*w,(h-y0-foot)*.515);
  const ry=disc?R:tilt*R;
  const height=disc?0:h-y0-foot-2*ry;
  const yc=disc?sliceCenter(w,h)[1]:y0+ry;
  const point=([x,y],u=0)=>[xc+R*(x*cos(yaw)+y*sin(yaw)),yc+height*u-ry*(y*cos(yaw)-x*sin(yaw))];
  const at=(p,u=0,r=1)=>[xc+r*R*cos(p-yaw),yc+height*u-r*ry*sin(p-yaw)];
  const ring=(u,r=1)=>sample(120,a=>at(a*turn,u,r));
  const limit=binary?1:max(s.limit??norm(m,f),1e-14);
  const dist=(p,u=0)=>binary?0:m[f](p,t-u*turn)/limit;
  const count=binary||m.mode==='pair'?2:1;
  // Vessel. Shading is a depth cue. Subject data are confined to the
  // coloured rim, helical tracks, markers and the labelled measuring line.
  if(!disc){
    const g=c.createLinearGradient(xc-R,0,xc+R,0);
    for(const [k,col] of [[0,'#559bad26'],[.03,'#31799910'],[.28,'#0d4d6018'],[.68,'#10455916'],[.98,'#489dba12'],[1,'#88e8f027']])g.addColorStop(k,col);
    c.fillStyle=g;c.beginPath();
    c.ellipse(xc,yc,R,ry,0,PI,turn);c.ellipse(xc,yc+height,R,ry,0,0,PI);
    c.closePath();c.fill();
    for(let k=0;k<=12;k++)line(c,ring(k/12),k%3?'#5895a722':'#72bfd043',k%3?.6:.9);
    for(let k=0;k<32;k++){
      const p=k*turn/32;line(c,[at(p),at(p,1)],k%4?'#699bb128':'#60b0bd49',.65);
    }
    for(const dx of [-R,R])line(c,[[xc+dx,yc],[xc+dx,yc+height]],'#6ba5ac80');
    const tx=xc-R-(small?14:26),top=yc-3;
    line(c,[[tx,yc+height],[tx,top]],'#6593a4a0');
    line(c,[[tx-3,top+5],[tx,top],[tx+3,top+5]],gray);
    label(c,'τ',tx,top-12,gray,'center','italic 16px Georgia');
    if(!small)for(let j=0;j<=2;j++){
      line(c,[[tx-3,yc+height*j/2],[tx+3,yc+height*j/2]],gray);
      label(c,['now','−π','−2π'][j],tx-8,yc+height*j/2,gray,'right');
    }
    if(!binary){
      // Thin courses of the boundary cylinder carry samples of the
      // actual field. Keep the front translucent so the bulk is legible.
      for(let k=0;k<76;k++){
        const p=k*turn/76;
        const pts=sample(42,u=>[at(p,u),dist(p,u)]);
        for(let j=1;j<pts.length;j++){
          const a=pts[j-1],b=pts[j],v=(a[1]+b[1])/2;
          if(abs(v)>.035)line(c,[a[0],b[0]],rimColor(v,.09+.27*abs(v)),1.35);
        }
      }
      line(c,[at(probe),at(probe,1)],'#ffe5b885',1,[3,5]);
    }
    line(c,[[xc,yc+height],[xc,yc]],'#bcdbdb55',1,[2,5]);
    for(let k=0;k<count;k++){
      const path=sample(220,u=>point(m.position(t-u*turn)[k],u));
      const col=k?'#ff935c':'#ffe3ad';
      const grad=c.createLinearGradient(0,yc-ry,0,yc+height+ry);
      grad.addColorStop(0,col);grad.addColorStop(.55,col+'e8');grad.addColorStop(1,col+'60');
      for(const [width,alpha] of [[21,.028],[10,.07],[5,.14],[2.6,1]]){
        c.globalAlpha=alpha;line(c,path,grad,width);
      }
      c.globalAlpha=1;
      for(let i=0;i<=16;i++)dot(c,path[round(220*i/16)],1.65,'#ffe3ad');
    }
    line(c,ring(1),'#8bcacf51',1);
  }
  // The current slice.
  const wash=c.createRadialGradient(xc,yc,0,xc,yc,R);
  wash.addColorStop(0,'#163e4b99');wash.addColorStop(.83,'#13506565');wash.addColorStop(1,'#30849088');
  c.beginPath();c.ellipse(xc,yc,R,ry,0,0,turn);c.fillStyle=wash;c.fill();
  for(let j=1;j<=4;j++)line(c,ring(0,j/4),'#8bcacd4d',.8);
  for(let j=0;j<16;j++)line(c,[[xc,yc],at(j*PI/8)],'#94e4e633',.7);
  line(c,ring(0),'#83fbe039',7);line(c,ring(0),'#83e8edcd',1.2);
  if(binary)line(c,ring(0,m.refRadius),'#84ffe3cc',1.5,[4,4]);
  if(disc||binary)line(c,sample(144,u=>point(m.position(t+u*turn)[0])),'#ffe4ad99',1.5,[2,4]);
  dot(c,[xc,yc],2,'#efffffaa');
  const pos=m.position(t);
  for(let k=0;k<pos.length;k++){
    const p=point(pos[k]),col=k?'#ffa163':'#ffdc8c';
    const size=(small?12:15)*Math.sqrt((binary?(k?m.d2:m.d1):m.d)/.7);
    line(c,[[xc,yc],p],'#ffdf9caa',1.15);
    glow(c,p,size*4.6,col);
    const body=c.createRadialGradient(p[0]-.26*size,p[1]-.28*size,0,p[0],p[1],size);
    body.addColorStop(0,'#fffef4');body.addColorStop(.63,col);body.addColorStop(1,k?'#e87342':'#ed963e');
    dot(c,p,size,body);
    if(binary)label(c,k?'B':'A',p[0]+(p[0]<xc?-19:19),p[1],'#ffe9bb','center','bold 13px Inter');
  }
  for(let j=0;j<120;j++){
    const p=j*turn/120;line(c,[at(p,0,.963),at(p)],j%5?'#b5e3ed50':'#ddf5f6ac',.95);
  }
  if(!binary){
    const n=260;
    for(let j=0;j<n;j++){
      const p=j*turn/n,v=dist(p);
      const col=v>=0?mint:'#ff9966', out=at(p,0,1+abs(v)*.175);
      line(c,[at(p),out],col+'80',1.6);
      line(c,[out,at(p+turn/n,0,1+.175*abs(dist(p+turn/n)))],col,1.5);
    }
    const sensor=at(probe);
    line(c,[[xc,yc],sensor],'#ffe6ab99',1,[4,4]);
    glow(c,sensor,16,mint);dot(c,sensor,5,'#06222c');dot(c,sensor,3.5,'#fff');
    if(w>385&&!disc){
      const dx=cos(probe-yaw),dy=-sin(probe-yaw);
      const side=dx>=0?1:-1,len=small?14:22;
      const xp=clamp(sensor[0]+side*len,16,w-16);
      const yp=clamp(sensor[1]+dy*len,y0-4,h-foot);
      line(c,[sensor,[xp,yp],[xp+side*8,yp]],'#ffffffe0',.9);
      label(c,'φ',xp+side*14,yp,'white','center','italic 16px Georgia');
    }
  }
  if(disc)for(let j=0;j<4;j++){
    const a=j*PI/2-yaw,p=at(j*PI/2,0,1.13);
    label(c,['0','π/2','π','3π/2'][j],p[0]+8*cos(a),clamp(p[1]-8*sin(a),y0-2,h-foot+8),gray,'center');
  }
}

// Paired experiment in Figure 1. The only preprocessing is the explicitly
// requested subtraction of each angular mean. Both curves share one scale.
export function compare(canvasEl,single,pair,key){
  if(!canvasEl.clientWidth)return;
  const [c,w,h]=canvas(canvasEl),t=PI/2,p=3*PI/2;
  const get=(m,phi)=>key==='centered'?m.energy(phi,t)-m.E:m[key](phi,t);
  const x=45,right=w-14,y=20,H=h-47;
  const X=phi=>x+(right-x)*phi/turn;
  const a=key==='energy'?0:key==='centered'?-.04:-.1,b=key==='energy'?.12:key==='centered'?.08:.1;
  const Y=v=>y+H*(b-v)/(b-a);
  for(let j=0;j<=4;j++){
    const v=a+j*(b-a)/4,xx=X(j*PI/2);
    line(c,[[x,Y(v)],[right,Y(v)]],abs(v)<1e-9?'#698094':'#284451');
    line(c,[[xx,y],[xx,y+H]],j===3?'#f6eed4aa':'#284451',1,[2,3]);
    label(c,v.toFixed(2),x-7,Y(v),gray,'right');
    label(c,['0','π/2','π','3π/2','2π'][j],xx,h-10,gray,'center');
  }
  for(const [m,color,dash] of [[single,mint,[]],[pair,gold,[7,7]]]){
    line(c,sample(512,u=>[X(u*turn),Y(get(m,u*turn))]),color,2.6,dash);
    dot(c,[X(p),Y(get(m,p))],4,color);
  }
}
