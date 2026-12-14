// Dimensionless time τ and angles in radians. Energy and flux above the
// cylinder vacuum are measured in units c/(2π). See paper.tex for conventions.
import {solvePair} from './pair.js';
const {sin,cos,PI,sinh,asinh,tanh,atanh,sqrt,acos,exp} = Math;
export const turn=2*PI;
export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const circle=(r,t)=>[r*cos(t),r*sin(t)];
const opposite=r=>t=>[circle(r,t),circle(-r,t)];
const weight=d=>d*(2-d)/24;
const profile=(b,x)=>(1-b*b)/(1+b*b-2*b*cos(x));
const boost=b=>(1+b*b)/(1-b*b);

// Both columns of u'' = q(t) u + p u', with constant p. RK4 applied
// independently of the shooting solution. The flat initial frame is I.
function transport(q,p,end,steps) {
  const h=end/steps, m=[1,0,0,1];
  for(let i=0;i<steps;i++){
    const q1=q(i*h), q2=q((i+.5)*h), q3=q((i+1)*h);
    for(let j=0;j<4;j+=2){
      const u=m[j],v=m[j+1];
      const a=q1*u+p*v, w=v+h*a/2;
      const b=q2*(u+h*v/2)+p*w,x=v+h*b/2;
      const c=q2*(u+h*w/2)+p*x,y=v+h*c;
      const d=q3*(u+h*x)+p*y;
      m[j]=u+h*(v+2*w+2*x+y)/6;
      m[j+1]=v+h*(a+2*b+2*c+d)/6;
    }
  }
  return m;
}
export function loopTrace(active,steps=1536){
  // The spinor frame changes sign on passing from plane to cylinder.
  const m=transport(x=>6*active(x)-.25,0,turn,steps);
  return -(m[0]+m[3])/2;
}
export function interiorRadius(r,d,K,lambda,steps=3072){
  // z=r(1-exp(-s)) removes the divergence at the tip. E and O satisfy
  // y_ss = -y_s - (r-z)^2 T(z) y. m[2] needs O_s(0)=r. At s=44
  // the subleading branch decays relatively as exp[-(1-d)*44].
  const eps=d*(2-d)/4, k=1-r*r;
  const m=transport(s=>{
    const u=r*exp(-s), z=r-u, v=r+z, a=1-r*z, b=1+r*z;
    return -eps*k*k*(1/(a*a)+(u/(v*b))**2)+K*u/(v*a*b);
  },-1,44,steps);
  return lambda*r*m[2]/m[0];
}
export function split(sum,fraction){
  const d1=sum*fraction,d2=sum-d1, quiet=cos(PI*sum);
  const scale=2*sin(PI*d1)*sin(PI*d2);
  return {d1,d2,quiet,scale,Dmax:asinh(sqrt((1+quiet)/scale))};
}
export function recover(sum,fraction,q) {
  const {quiet,scale}=split(sum,fraction);
  return asinh(sqrt(Math.max(0,(quiet-q)/scale)));
}
export function pair(r,d){
  const s=solvePair(r,d);
  const q=loopTrace(s.active), D=recover(2*d,.5,q);
  const radius=interiorRadius(r,d,s.K,s.lambda);
  const Db=2*atanh(radius), gap=Math.abs(Db-D);
  if (!(q<cos(2*PI*d)&&gap<1e-6)) throw new Error("Bulk and boundary checks disagree");
  return {...s,mode:'pair',r,d,q,D,Db,gap,position:opposite(r),
    energy:(phi,t)=>s.active(phi-t)+s.quiet,
    flux:(phi,t)=>s.active(phi-t)-s.quiet,
    E:s.mean+s.quiet,J:s.mean-s.quiet,max:s.active(0)+s.quiet};
}
export function single(a,b,d){
  if(!(0<=a&&a<=.7&&0<=b&&b<=.7&&0<d&&d<1))throw new RangeError('Single defect outside domain');
  const h=weight(d),g=1/(1-a*a*b*b),u=g*b*(1-a*a),v=g*a*(1-b*b);
  const active=x=>h*profile(b,x)**2,other=x=>h*profile(a,x)**2;
  return {mode:'single',a,b,d,h,active,other,
    position:t=>[[(u+v)*cos(t),(u-v)*sin(t)]],
    energy:(phi,t)=>active(phi-t)+other(phi+t),
    flux:(phi,t)=>active(phi-t)-other(phi+t),
    E:h*(boost(b)+boost(a)),J:h*(boost(b)-boost(a)),max:active(0)+other(0)};
}
export function binary(sum,fraction,D){
  const {d1,d2,quiet,scale,Dmax}=split(sum,fraction);
  if(!(d1>0&&d2>0&&sum<1&&D>0&&D<Dmax))throw new RangeError("Outside the elliptic branch");
  const q=quiet-scale*sinh(D)**2, activeWeight=weight(acos(q)/PI),quietWeight=weight(sum);
  const equivalent=recover(sum,.5,q);
  return {mode:'binary',sum,fraction,d1,d2,D,Dmax,quiet,q,activeWeight,quietWeight,
    equivalent,refRadius:tanh(equivalent/2),position:opposite(tanh(D/2)),
    E:activeWeight+quietWeight,J:activeWeight-quietWeight};
}
