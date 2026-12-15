import {test} from 'node:test';
import assert from 'node:assert/strict';
import {project,polar,tau} from '../site/space.js';
import {lift,geodesic} from '../site/labs/entanglement.js';
import {solve,btz,pulse,event,shell,apparent} from '../site/labs/collapse.js';
import {bloch,embedding,dimensionRoots,transportAngles,viewFacts} from '../site/practice.js';

function close(x,y,tol=1e-10){
  assert.ok(Math.abs(x-y)<tol, x+' differs from '+y);
}

test('orthographic camera is rigid before depth is discarded',()=>{
  for(const yaw of [-2.9,-.5,0,1.2,4.5])for(const pitch of [.055,.45,1.53]){
    const cam={yaw,pitch},a=[1,-.65,.91],b=[.3,.9,-.6];
    const u=project(a,cam),v=project(b,cam);
    close(Math.hypot(...u),Math.hypot(...a));
    close(Math.hypot(...u.map((x,i)=>x-v[i])),Math.hypot(...a.map((x,i)=>x-b[i])));
    assert.ok(project([0,0,1],cam)[1]<0);
  }
});

test('RT arcs lift to vertical plane sections even for diameters and major arcs',()=>{
  for(const span of [19,90,179,180,181,224,300]){
    const a=37,h=span*tau/720,m=a*tau/360+h;
    for(let j=0;j<=48;j++){
      const [x,y,z]=lift(geodesic(a,span).point(j/48));
      close(Math.hypot(x,y,z),1);
      close(x*Math.cos(m)+y*Math.sin(m),Math.cos(h));
      assert.ok(z<=1e-12);
    }
  }
});

test('the stacked shell, horizons and flash meet the same circular slices',()=>{
  for(const mass of [.25,.52,1,2,4]){
    const {birth}=solve(mass,0);
    for(const d of [-.4,-1e-6,0,1e-6,.4]){
      const m=solve(mass,birth+d);
      close(event(m,m.joint),shell(m.joint));
      close(apparent(m,m.joint),shell(m.joint));
      assert.equal(apparent(m,m.joint-1e-6),null);
      close(pulse(m,m.hit),shell(m.hit));
      for(const f of [.01,.1,.65,.99]){
        const v=f*Math.min(4,m.vEnd),r=btz(m,v),time=v+tau/4-r;
        const [x,y]=polar(pulse(m,time),tau*f,time);
        close(Math.hypot(x,y),r);
        if(!d)close(r,event(m,time));
      }
    }
  }
});

test('Flamm embedding preserves radial and azimuthal distances outside rₛ',()=>{
  for(const r of [1.01,1.33,2,4,8]){
    const h=1e-6;
    const diff=(a,b)=>Math.hypot(...a.map((x,i)=>(x-b[i])/(2*h)));
    close(diff(embedding(r+h,1),embedding(r-h,1)),Math.sqrt(r/(r-1)),3e-8);
    close(diff(embedding(r,1+h),embedding(r,1-h)),r,2e-9);
  }
});

test('Bloch shadows reproduce the interference and partial trace exercises',()=>{
  for(const p of [0,.1,.5,.88,1])for(const phi of [0,60,180,240,360]){
    const [x,y,z]=bloch(p,phi);
    close(Math.hypot(x,y,z),1);
    close((x+1)/2,.5+Math.sqrt(p*(1-p))*Math.cos(phi*tau/360));
    close((z+1)/2,p);
  }
});

test('the gauge relabeling cancels only after traversing the loop',()=>{
  for(const chi of [-180,-45,0,130,180]){
    const a=transportAngles(60,chi);
    assert.deepEqual(a.slice(1).map((x,i)=>x-a[i]),[60-chi,0,0,chi]);
    close(a.at(-1),60);
  }
});

test('both branches satisfy Δ(Δ−3) = μ across the stability bound',()=>{
  for(const mu of [-3,-2.26,-2.25,-2,-1.25,0,4])for(const [x,y] of dimensionRoots(mu)){
    close(x*(x-3)-y*y,mu);
    close(y*(2*x-3),0);
  }
});

test('every online practice view says what its third axis represents',()=>{
  const exercises=['powers','tangent','phase','modes','action','thermal','interference','trace','cones','gravity',
    'quanta','gaussian','gauge','scale','geometry','couplings','dimensions','waves','intervals','page'];
  assert.deepEqual(Object.keys(viewFacts).sort(),exercises.sort());
  for(const id of exercises){
    const fact=viewFacts[id];
    assert.equal(fact.axes.length,3,id);
    for(const value of [fact.kind,...fact.axes,fact.claim,fact.display]){
      assert.equal(typeof value,'string',id);
      assert.ok(value.trim().length>3,id);
    }
    assert.ok(fact.claim.length>45,id);
    assert.ok(fact.display.length>45,id);
  }
});
