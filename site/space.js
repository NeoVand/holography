// Orthographic camera. World +z is up, positive camera depth points at the viewer.
// The mesh is a sampled illustration. Never read observables back from pixels.
export const tau=2*Math.PI, mint='#7ff4da', lilac='#b39cff', gold='#ffc18b', ice='#a7ccff', white='#f1faff';
export const polar=(r,a,z)=>[r*Math.cos(a),r*Math.sin(a),z];
export const sample=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n,i));
export const fade=(hex,a)=>hex+Math.round(Math.max(0,Math.min(1,a))*255).toString(16).padStart(2,'0');
export function project([x,y,z],{yaw,pitch}){
  const d=x*Math.sin(yaw)+y*Math.cos(yaw);
  return [x*Math.cos(yaw)-y*Math.sin(yaw),-d*Math.sin(pitch)-z*Math.cos(pitch),z*Math.sin(pitch)-d*Math.cos(pitch)];
}

export class Scene {
  constructor(c,w,h,cam,{box=[1,1,.75],round=false,x=0,y=0,pad=24,backdrop=true}={}){
    const [a,b,z]=box, co=Math.abs(Math.cos(cam.yaw)),si=Math.abs(Math.sin(cam.yaw));
    const rx=round?a:a*co+b*si, ry=round?b:b*co+a*si;
    const scale=Math.min((w-2*pad)/(2*rx),(h-2*pad)/(2*(z*Math.cos(cam.pitch)+ry*Math.sin(cam.pitch))));
    this.at=p=>{
      const [u,v,d]=project(p,cam);
      return [x+w/2+scale*u,y+h/2+scale*v,d];
    };
    this.c=c;this.scale=scale;this.faces=[];this.notes=[];
    this.rect=[x,y,w,h];
    const r=Math.max(w,h)*.62;
    const g=c.createRadialGradient(x+w*.48,y+h*.48,0,x+w*.48,y+h*.48,r);
    g.addColorStop(0,'#16416288');g.addColorStop(.55,'#10294250');g.addColorStop(1,'#0b162000');
    if(backdrop){c.fillStyle=g;c.fillRect(x,y,w,h)}
    c.lineJoin='round';c.lineCap='round';
  }
  path(points,color,width=1,dash=[],fill=null){
    const c=this.c;
    c.beginPath();
    for(const [u,v] of points)c.lineTo(u,v);
    if(fill){c.closePath();c.fillStyle=fill;c.fill()}
    if(color){c.strokeStyle=color;c.lineWidth=width;c.setLineDash(dash);c.stroke();c.setLineDash([])}
  }
  line(points,...args){this.path(points.map(this.at),...args)}
  curve(fn,color,width=1,n=96,dash=[]){this.line(sample(n,fn),color,width,dash)}
  highlight(points,color=mint,width=2.5){
    const path=points.map(this.at);
    this.path(path,fade(color,.07),width*5);
    this.path(path,fade(color,.18),width*2.25);
    this.path(path,color,width);
  }
  point(p,color=mint,r=4){
    const c=this.c,[x,y]=this.at(p);
    const g=c.createRadialGradient(x,y,0,x,y,r*3);
    g.addColorStop(0,fade(color,.55));g.addColorStop(1,fade(color,0));
    c.fillStyle=g;c.fillRect(x-3*r,y-3*r,6*r,6*r);
    c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill();
    c.strokeStyle='#071522';c.lineWidth=1.3;c.stroke();
  }
  // Sort translucent cells together, including cells of intersecting surfaces.
  // The projected area divided by 3D area gives |normal · view| for rim lighting.
  mesh(fn,n,m,color=mint,opacity=.42,grid=.29){
    const rows=sample(m,v=>sample(n,u=>this.at(fn(u,v))));
    for(let j=0;j<m;j++)for(let i=0;i<n;i++){
      const p=rows[j][i],q=rows[j][i+1],r=rows[j+1][i+1],s=rows[j+1][i];
      const a=r[0]-p[0],b=r[1]-p[1],d=(r[2]-p[2])*this.scale;
      const e=s[0]-q[0],f=s[1]-q[1],g=(s[2]-q[2])*this.scale;
      const nx=b*g-d*f,ny=d*e-a*g,nz=a*f-b*e;
      const norm=Math.hypot(nx,ny,nz)||1;
      const rim=1-Math.abs(nz)/norm;
      const light=.29+.41*Math.abs((nx*.5+ny*.8+nz*.32)/norm)+.55*rim*rim;
      const tint=typeof color==='function'?color((i+.5)/n,(j+.5)/m):color;
      this.faces.push({p:[p,q,r,s],depth:(p[2]+q[2]+r[2]+s[2])/4,
        face:fade(tint,opacity*light),edge:fade(tint,grid*(.62+.35*light))});
    }
  }
  flush(){
    this.faces.sort((a,b)=>a.depth-b.depth);
    for(const f of this.faces)this.path(f.p,f.edge,.55,[],f.face);
    this.faces=[];
  }
  label(p,text,color=ice,dx=0,dy=-15){
    const [x,y]=this.at(p),[l,t,w,h]=this.rect,c=this.c;
    c.font='600 12px Inter,system-ui,sans-serif';c.textAlign='center';c.textBaseline='middle';
    const half=c.measureText(text).width/2+4;
    const u=Math.max(l+half,Math.min(l+w-half,x+dx));
    for(const shift of [0,18,-18,36,-36,54,-54]){
      const v=Math.max(t+9,Math.min(t+h-9,y+dy+shift));
      if(this.notes.some(([a,b,r])=>Math.abs(a-u)<half+r&&Math.abs(b-v)<16))continue;
      this.notes.push([u,v,half]);
      if(Math.hypot(x-u,y-v)>24)this.path([[x,y],[u,v]],fade(color,.52),.9);
      c.lineWidth=4;c.strokeStyle='#091827';c.strokeText(text,u,v);
      c.fillStyle=color;c.fillText(text,u,v);break;
    }
  }
}

export function cameraControls(canvas,bar,draw,initial={}){
  const home=()=>({yaw:-.53,pitch:.47,...initial});
  const cam=home();
  const reset=document.createElement('button');
  reset.type='button';reset.textContent='Reset angle';reset.className='space-reset';
  bar.append(reset);
  canvas.tabIndex=0;
  canvas.setAttribute('aria-keyshortcuts','ArrowLeft ArrowRight ArrowUp ArrowDown Home');
  canvas.classList.add('space-drag');
  const move=(yaw,pitch)=>{
    cam.yaw=yaw%tau;cam.pitch=Math.max(.055,Math.min(1.53,pitch));
    draw();
  };
  reset.onclick=()=>move(home().yaw,home().pitch);
  // At the near rim d < 0, so dx/dyaw = −d and dy/dpitch = depth
  // are both positive in screen coordinates. Drag the object with the pointer.
  let start;
  canvas.addEventListener('pointerdown',e=>{
    if(start||e.button!==0||!e.isPrimary)return;
    canvas.setPointerCapture(e.pointerId);
    start={id:e.pointerId,x:e.clientX,y:e.clientY,...cam};
  });
  canvas.addEventListener('pointermove',e=>{
    if(start?.id===e.pointerId&&canvas.hasPointerCapture(e.pointerId))
      move(start.yaw+(e.clientX-start.x)*.009,start.pitch+(e.clientY-start.y)*.007);
  });
  canvas.addEventListener('lostpointercapture',e=>{if(e.pointerId===start?.id)start=null});
  canvas.addEventListener('keydown',e=>{
    const step=e.shiftKey?.35:.09;
    if(e.key==='Home')reset.click();
    else if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))
      move(cam.yaw+step*((e.key==='ArrowRight')-(e.key==='ArrowLeft')),
           cam.pitch+step*((e.key==='ArrowDown')-(e.key==='ArrowUp')));
    else return;
    e.preventDefault();
  });
  return cam;
}

// Keep the original measurement diagram, keyboard controls and export path intact.
export function viewport(target,{draw,hide=[],flat='Diagram',initial,active=true,onchange,requestDraw}={}){
  const el=tag=>document.createElement(tag);
  const bar=el('div'),canvas=el('canvas'),note=el('div'),three=el('button'),two=el('button');
  bar.className='space-bar';canvas.className='space-board';note.className='space-note';
  three.type=two.type='button';three.textContent='3D';two.textContent=flat;
  bar.append(three,two);
  target.before(bar,canvas,note);
  let frame=0;
  function render(){
    frame=0;
    if(!active)return;
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(w<70||h<70)return;
    const d=Math.min(2.5,window.devicePixelRatio||1);
    if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){
      canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);
    }
    const c=canvas.getContext('2d');c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,w,h);
    c.save();
    const hint=draw(c,w,h,cam);
    c.restore();
    if(note.textContent!==hint){
      note.textContent=hint;
      canvas.setAttribute('aria-label',hint+' Drag or use arrow keys to rotate. Home resets the angle.');
    }
  }
  function invalidate(){
    if(requestDraw)requestDraw();
    else if(active&&!frame)frame=requestAnimationFrame(render);
  }
  const cam=cameraControls(canvas,bar,invalidate,initial);
  const reset=bar.lastChild;
  function show(value,notify=true){
    active=value;
    for(const e of [target,...hide])e.classList.toggle('space-hidden',active);
    for(const e of [canvas,note,reset])e.classList.toggle('space-hidden',!active);
    three.setAttribute('aria-pressed',String(active));two.setAttribute('aria-pressed',String(!active));
    if(notify)onchange?.(active);
    invalidate();
  }
  three.onclick=()=>show(true);two.onclick=()=>show(false);
  new ResizeObserver(invalidate).observe(canvas);
  show(active,false);
  return {canvas,bar,cam,note,reset,render,invalidate,show,get active(){return active}};
}
