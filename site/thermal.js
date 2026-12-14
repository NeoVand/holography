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
  function draw() {
    const u = slider.valueAsNumber;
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
