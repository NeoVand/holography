import {Scene,viewport,sample,mint,ice,gold,lilac,white} from './space.js';
// Infinite line, positive temperature. u is the interval half-width in
// horizon units. The z coordinate increases inward from the boundary.
export function depth(u, x = 0) {
  if (u <= 0 || Math.abs(x) > u) throw new RangeError('Outside the interval');
  return Math.sqrt(Math.max(0, 1 - (Math.cosh(x) / Math.cosh(u)) ** 2));
}

export function excess(u) {
  return u === 0 ? 0 : Math.log(Math.sinh(u) / u) / 3;
}

export function mountInterval() {
  const slider = document.querySelector('#width');
  const path = document.querySelector('#geodesic');
  const segment = document.querySelector('#segment');
  const percent = document.querySelector('#depth');
  const entropy = document.querySelector('#entropy');
  const view=viewport(path.closest('svg'),{
    hide:[...document.querySelectorAll('#thermal-interval figcaption, .horizon')],
    initial:{yaw:.55,pitch:.38},
    draw(c,w,h,cam){
      const s=new Scene(c,w,h,cam,{box:[1,.64,.48],pad:25});
      const p=(u,x,d)=>[x/2.5,(u-1.3)*.53,.48-.96*d];
      const line=(u,t)=>{
        const x=-u*Math.cos(Math.PI*t);
        return p(u,x,depth(u,x));
      };
      const r=slider.valueAsNumber;
      s.mesh((x,y)=>line(.1+2.4*y,x),46,20,lilac,.38,.4);
      s.flush();
      s.line([p(r,-r,0),p(r,r,0)],mint,3);
      s.line([p(r,-2.5,1),p(r,2.5,1)],gold,1.5,[5,5]);
      s.highlight(sample(144,t=>line(r,t)),white);
      s.point(line(r,.5),mint,4);
      s.label(line(r,.5),(100*depth(r)).toFixed(2)+'%',mint,0,20);
      s.label(p(r,-2.5,1),'Horizon',gold);
      s.label(p(2.5,2.5,0),'u = 2.5',ice);
      return 'Drag to rotate. Each row is a different interval half-width u. Follow the white geodesic from the mint interval toward the gold horizon. Depth increases downward.';
    }
  });
  function draw() {
    const u = slider.valueAsNumber;
    view.invalidate();
    // Cluster samples at both vertical tangents. The plot spans ±2.8 horizons.
    const points = [];
    for (let i = 0; i <= 160; i++) {
      const x = -u * Math.cos(Math.PI * i / 160);
      points.push([280 + 100 * x, 10 + 160 * depth(u, x)]);
    }
    const curve = 'M' + points.join(' L');
    path.setAttribute('d', curve);
    document.querySelector('#wash').setAttribute('d', curve + ' Z');
    segment.setAttribute('x1', 280 - 100 * u);
    segment.setAttribute('x2', 280 + 100 * u);
    document.querySelector('#size').value = u.toFixed(2);
    percent.textContent = (100 * depth(u)).toFixed(2) + '%';
    entropy.textContent = excess(u).toFixed(4);
    const hint = document.querySelector('#hint');
    const message = depth(u) < .9 ? 'Below 90%. Widen the interval.' :
      depth(u - Number(slider.step)) < .9 ? 'First crossing! One step back puts you below 90%.' :
      'Past 90%. Narrow the interval to find the first crossing.';
    if (hint.textContent !== message) hint.textContent = message;
    slider.setAttribute('aria-valuetext', u.toFixed(2) + ' in horizon units');
  }
  slider.addEventListener('input', draw);
  draw();
}
