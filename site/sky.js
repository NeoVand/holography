import {pair,turn} from './orbits/physics.js';
const {sin,cos,PI,abs,sqrt,pow,exp}=Math;
const mint='#6ef6df',lav='#ac94ff',ice='#82c5ff',peach='#ffae73',gold='#ffe0a5';
const $=id=>document.getElementById(id);
const n=(count,fn)=>{for(let i=0;i<count;i++)fn(i/count,i)};
const gen=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
function dot(c,x,y,r,col){c.beginPath();c.fillStyle=col;c.arc(x,y,r,0,turn);c.fill()}
function glow(c,x,y,r,col,alpha=1){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,col);g.addColorStop(.17,col+'75');g.addColorStop(.43,col+'28');g.addColorStop(1,col+'00');
  c.save();c.globalAlpha*=alpha;dot(c,x,y,r,g);c.restore();
}
function path(c,color,width,count,get){
  c.beginPath();c.lineWidth=width;c.strokeStyle=color;
  for(let i=0;i<=count;i++)c.lineTo(...get(i/count));
  c.stroke();
}
function line(c,a,b,col,width=1){path(c,col,width,1,u=>u?b:a)}
function star(c,x,y,r,col){
  glow(c,x,y,r*9,col,.32);glow(c,x,y,r*4,col,.68);
  const g=c.createRadialGradient(x-.25*r,y-.3*r,0,x,y,r);
  g.addColorStop(0,'#ffffff');g.addColorStop(.45,'#fff5d9');g.addColorStop(1,col);
  dot(c,x,y,r,g);
}
function stars(c,w,h,seed){
  const rand=gen(seed);
  n(w*h/350,()=>{
    const x=w*rand(),y=h*rand(),s=rand();
    c.globalAlpha=.08+.5*rand();dot(c,x,y,.3+.75*s*s,s<.8?ice:'#fff');
  });c.globalAlpha=1;
}
function nebula(c,w,h,v){
  c.save();c.scale(1,h/w);glow(c,w*.5,w*.5,w*.61,v,.27);c.restore();
}
// The hero uses the same two-body solution and fixed mass calibration as the
// orbit page. Dots mark samples of the cylinder. Only radial bar length on
// its rim encodes energy. The perspective and scattered light are illustrative.
const sky=$('binary'),ctx=sky.getContext('2d'),bg=document.createElement('canvas');
const fade=bg.getContext('2d'),reduce=matchMedia('(prefers-reduced-motion: reduce)');
const r=.5, peak=pair(r,.35).max;
let body,phase=.41,paused=reduce.matches,visible=false,frame,prev=0;
const rim=(x,t=0,q=1)=>[q*233*cos(x),-158-q*78*sin(x)+313*t];
function place(c){
  c.setTransform(sky.width/720,0,0,sky.height/590,0,0);c.translate(360,293);c.rotate(.21);
  c.lineCap='round';c.lineJoin='round';
}
function background(){
  bg.width=sky.width;bg.height=sky.height;
  fade.setTransform(bg.width/720,0,0,bg.height/590,0,0);
  stars(fade,720,590,172);
  glow(fade,300,212,355,'#225d83',.58);glow(fade,434,360,306,'#5243a5',.45);
  place(fade);
  const g=fade.createLinearGradient(-233,0,233,0);
  for(const [i,col] of [[0,'#8cffe840'],[.04,'#2996a22a'],[.35,'#0c345333'],[.77,'#41369017'],[.985,'#9996fc31'],[1,'#cccafe6d']])g.addColorStop(i,col);
  fade.fillStyle=g;fade.beginPath();fade.ellipse(0,-158,233,78,0,PI,turn);fade.ellipse(0,155,233,78,0,0,PI);fade.closePath();fade.fill();
  const rand=gen(7);
  n(2200,()=>{let a=rand()*turn,h=rand(),[x,y]=rim(a,h);dot(fade,x,y,.32+rand()*.67,h<.4?'#87ead859':'#a699f856')});
  n(84,(a,i)=>line(fade,rim(a*turn),rim(a*turn,1),i%7?'#91d4fe10':'#a1dbe535',.85));
  n(32,(v,i)=>path(fade,i%4?'#a7caff0e':'#b8c9ff2b',.95,136,u=>rim(u*turn,v)));
  for(let s of [-1,1])line(fade,[233*s,-158],[233*s,155],'#9cc8f976',1.2);
  for(let j=0;j<7;j++)path(fade,j?'#9998ff20':'#cab5ffad',j?.85:1.7,150,u=>rim(turn*u,1,1-j/21));
  n(180,(a,i)=>{const p=rim(a*turn,1),q=rim(a*turn,1,i%15?.985:.91);line(fade,p,q,'#b8a6f99c')});
  n(12,(a,i)=>{if(i%2)glow(fade,...rim(a*turn,1),36,lav,.22)});
}
function draw(){
  ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,sky.width,sky.height);
  ctx.drawImage(bg,0,0);place(ctx);
  ctx.globalCompositeOperation='lighter';
  // The trajectories run from the past to the observation time.
  for(const j of [0,1]){
    const col=j?peach:'#8ddaff';
    const at=u=>rim(phase+j*PI-u*turn*1.35,u,r);
    const g=ctx.createLinearGradient(0,-180,0,200);
    g.addColorStop(0,col);g.addColorStop(.52,col+'fa');g.addColorStop(1,lav+'42');
    for(const [w,a] of [[28,.025],[16,.04],[8,.095],[4,.34],[2.1,1]]){
      ctx.globalAlpha=a;path(ctx,g,w,198,at);
    }
    const rand=gen(17*j+33);
    n(310,u=>{
      const [x,y]=at(u),spread=2+13*rand();
      ctx.globalAlpha=(1-u*.92)*rand()*.85;
      dot(ctx,x+spread*(rand()-.5),y+spread*(rand()-.5),.39+rand(),col);
    });
    ctx.globalAlpha=1;
    n(27,(u,i)=>dot(ctx,...at(u),i%3?.88:2,col));
  }
  ctx.globalCompositeOperation='source-over';
  const g=ctx.createLinearGradient(0,-236,0,-80);
  g.addColorStop(0,'#0d344dc0');g.addColorStop(1,'#1c5a6c43');
  ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(0,-158,233,78,0,0,turn);ctx.fill();
  n(12,(u,i)=>path(ctx,i===6?'#80f9e592':'#83fee439',i===6?1.5:.72,127,x=>rim(x*turn,0,u)));
  n(48,(u,i)=>line(ctx,rim(turn*u,0,.13),rim(turn*u),i%4?'#99ecf123':'#87ffea66',.8));
  ctx.globalCompositeOperation='lighter';
  const height=phi=>body.energy(phi,phase)/peak;
  const sample=phi=>rim(phi,0,1+height(phi)*.265);
  n(400,(a,i)=>{
    const phi=a*turn,q=height(phi),p=rim(phi),b=sample(phi);
    ctx.globalAlpha=.17+q*.63;line(ctx,p,b,mint,i%4?1:1.7);
    if(i%3===0)dot(ctx,...b,1,mint);
  });
  ctx.globalAlpha=1;
  path(ctx,'#73f3dce0',1.4,280,u=>sample(turn*u));
  path(ctx,'#7affef60',4,240,u=>rim(turn*u));
  path(ctx,'#b4fff5',1.55,240,u=>rim(turn*u));
  for(const j of [0,1]){
    const angle=phase+j*PI,col=j?peach:'#91dfff',p=rim(angle,0,r);
    line(ctx,rim(angle,0,0),p,col+'89',1.5);
    line(ctx,p,sample(angle),col+'98',1.5);
    glow(ctx,...rim(angle),65,mint,.46);
    dot(ctx,...rim(angle),3.3,'#c1ffff');
    star(ctx,...p,Math.sqrt(body.d/.2)*10,col);
  }
  star(ctx,0,-158,2.3,mint);
  ctx.globalCompositeOperation='source-over';
}
function tick(now){
  frame=requestAnimationFrame(tick);if(!prev)prev=now;
  if(now-prev<32)return;
  phase=(phase+Math.min(120,now-prev)*turn/24500)%turn;prev=now;draw();
}
function sync(){
  cancelAnimationFrame(frame);prev=0;
  $('motion').setAttribute('aria-label',paused?'Play animation':'Pause animation');
  $('motion').querySelector('use').setAttribute('href',paused?'#play':'#pause');
  if(visible&&!document.hidden&&!paused)frame=requestAnimationFrame(tick);
}
function measure(){
  const d=Number($('mass').value)/100;
  body=pair(r,d);
  $('dval').textContent=d.toFixed(2);$('E').textContent=body.E.toFixed(4);
  $('mass').style.setProperty('--at',((d-.05)/.3*100)+'%');
  $('mass').setAttribute('aria-valuetext','δ = '+d.toFixed(2));
  for(const link of document.querySelectorAll('.launch,#art>a'))link.href='./orbits/?r=0.5&d='+d.toFixed(2);
  draw();
}
function size(){
  const width=Math.max(720,Math.min(1728,Math.round(sky.clientWidth*1.8)));
  sky.width=width;sky.height=Math.round(width*590/720);background();draw();
}
$('motion').onclick=()=>{paused=!paused;sync()};
$('mass').oninput=measure;
document.addEventListener('visibilitychange',sync);
reduce.addEventListener('change',()=>{paused=reduce.matches;sync()});
measure();size();
new ResizeObserver(size).observe(sky);
new IntersectionObserver(([e])=>{visible=e.isIntersecting;sync()}).observe(sky);

// Small illustrative plates for navigation. The linked experiments carry
// the calibrated numerical data, controls, and model restrictions.
function illustration(el,id){
  const c=el.getContext('2d'),col=[mint,peach,lav,ice,mint,gold][id];
  const rand=gen(822+id);
  stars(c,720,330,226+id);
  nebula(c,720,330,col);
  c.translate(360,165);c.globalCompositeOperation='lighter';
  if(id===0){
    c.rotate(-.19);
    const p=(s,m,a=0)=>[m*144*cos(s*turn+a),-83+166*s+47*m*sin(s*turn+a)];
    n(13,s=>path(c,'#90ffed60',1,110,u=>[144*cos(u*turn),-83+166*s+47*sin(u*turn)]));
    n(45,s=>line(c,p(0,1,s*turn),p(1,1,s*turn),'#8be3ef50'));
    for(let a of [0,PI]){
      for(let [w,opacity] of [[14,.1],[6,.25],[2.5,1]]){
        c.globalAlpha=opacity;path(c,a?peach:mint,w,128,s=>p(s,.56,a));
      }
      star(c,...p(0,.56,a),7,a?peach:mint);
    }
  }
  if(id===1){
    c.rotate(-.25);
    n(32,(u,i)=>path(c,i%4?'#ffa57335':'#ffbc7880',1,90,a=>[cos(a*turn)*(90+140*u),sin(a*turn)*(30+59*u)]));
    n(1400,()=>{const a=rand()*turn,d=rand()**3;dot(c,(115+175*d)*cos(a),(43+52*d)*sin(a),rand()*2,'#ff9659a0')});
    glow(c,0,0,180,peach,1);
    c.globalCompositeOperation='source-over';dot(c,0,-13,88,'#050909');
    c.globalCompositeOperation='lighter';
    for(let [w,a] of [[22,.08],[9,.27],[3,.95]]){
      c.globalAlpha=a;path(c,peach,w,128,u=>[88*cos(turn*u),-13+88*sin(turn*u)]);
      path(c,gold,w,110,u=>[153*cos(PI*u),48*sin(PI*u)]);
    }
    c.globalAlpha=1;star(c,131,25,4,gold);
  }
  if(id===2){
    const R=134,p=a=>[R*cos(a),R*sin(a)];
    path(c,lav,2,180,u=>p(turn*u));
    for(const dir of [-1,1])for(const sign of [-1,1]){
      const u=dir>0?0:PI,v=sign>0?PI/2:3*PI/2;
      const curve=(theta,k)=>[R*(cos(theta)/cos(k)-Math.tan(k)*cos(theta+taper(k))),
        R*(sin(theta)/cos(k)-Math.tan(k)*sin(theta+taper(k)))];
      function taper(k){return (state*2-1)*(PI/2-k)}
      let state;
      n(16,q=>{
        const k=(.18+.52*q),a=sign<0?v:u;
        path(c,'#b891fe54',1,75,s=>{state=s;return curve(a,k)});
      });
    }
    for(const [a,k,t] of [[0,.75,lav],[PI,.75,lav],[PI/2,PI/2-.75,mint],[3*PI/2,PI/2-.75,mint]]){
      path(c,t,3,110,s=>{const b=a+(s*2-1)*(PI/2-k);return [R*(cos(a)/cos(k)-Math.tan(k)*cos(b)),R*(sin(a)/cos(k)-Math.tan(k)*sin(b))]});
      star(c,...p(a+k),5,t);
    }
  }
  if(id===3){
    c.rotate(-.16);
    n(46,(s,i)=>{
      const y=(s-.5)*270;
      path(c,i%3?'#83d5fc68':'#97fcffbf',1.5,180,u=>{
        const x=450*(u-.5),d=Math.hypot(x+12,y*.8);
        return [x,y*.68-74*cos(d*.057)*exp(-d*d/9600)];
      });
    });
    n(46,(s,i)=>dot(c,-228,(s-.5)*183,i%6?1:3,mint));glow(c,0,-62,79,ice,.48);
  }
  if(id===4){
    const p=[[0,-122],[-137,86],[137,86]];
    for(let i=0;i<3;i++){
      const a=p[i],b=p[(i+1)%3];
      n(22,s=>path(c,i===1?'#98aaff5a':'#84f3df58',1.25,80,u=>[0,1].map(k=>a[k]*(1-u)**2+2*u*(1-u)*p[(i+2)%3][k]*(.02+.86*s)+u*u*b[k])));
      n(4,u=>path(c,'#a4ffcfa1',1.6,60,s=>[a[0]+(11+18*u)*cos(s*turn),a[1]+(11+18*u)*sin(s*turn)]));
      star(c,...a,8,i===1?lav:mint);
    }
    star(c,0,3,11,gold);
  }
  if(id===5){
    const f=u=>[421*(u-.5),101-218*Math.min(u,1-u)*2];
    n(1600,()=>{const [x,y]=f(rand());dot(c,x,y+rand()**2*82,rand()*1.8,'#ffd7a16a')});
    n(14,(u,i)=>path(c,'#82e1ff33',1,90,t=>[421*(t-.5),101-205*t+90*u]));
    path(c,'#73efd4aa',2,60,t=>[421*(t-.5),101-218*t]);
    path(c,gold,3,70,f);star(c,...f(.5),6,peach);
  }
}
document.querySelectorAll('[data-graphic]').forEach((el,i)=>illustration(el,i));

