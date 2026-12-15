import {Scene, fade, gold, ice, lilac, mint, polar, sample, tau, white} from '../space.js';

const halfPi = Math.PI / 2;
const fixed = x => Math.abs(x) < .005 ? '0' : String(Number(x.toFixed(2)));

// x in light-seconds, t in seconds. Both events lie on the x axis.
export function boost(x, t, beta) {
  if (!(Math.abs(beta) < 1)) throw new RangeError('An inertial observer must travel below light speed.');
  const gamma = 1 / Math.sqrt(1 - beta * beta);
  return {x: gamma * (x - beta * t), t: gamma * (t - beta * x)};
}

// Map a fraction of the plotted radius to the outgoing ray. The rim is
// included only as a limit. Math.cos(π/2) is not exactly zero in JS.
export function radial(fraction) {
  if (!(fraction >= 0 && fraction <= 1)) throw new RangeError('Radius fraction outside the disk.');
  const rho = halfPi * fraction;
  return {rho, time: rho, distance: fraction === 1 ? Infinity : Math.asinh(Math.tan(rho))};
}

// The disk radius in the drawing is 2ρ/π. The two rays start at θ = π,
// finish at θ = 2π, and share a time coordinate. The diameter uses signed x
// to pass through the coordinate singularity at the center without a jump.
export function race(u) {
  if (!(u >= 0 && u <= 1)) throw new RangeError('Time fraction outside the crossing.');
  const time = Math.PI * u, height = 2 * u - 1;
  const bulk = [height, 0, height];
  return {time, bulk, rim: u === 0 || u === 1 ? [...bulk] : polar(1, Math.PI + time, height)};
}

function ring(s, r, z, color, weight = .8) {
  s.curve(u => polar(r, tau * u, z), color, weight);
}

function grid(s, r, z) {
  for (let j = 1; j <= 4; j++) ring(s, r * j / 4, z, fade(ice, .2));
  for (let j = 0; j < 16; j++) s.line([[0, 0, z], polar(r, j * tau / 16, z)], fade(ice, .14), .8);
}

// Equal radial and vertical coordinate scales on the two flat-space pages.
function cones(s, span) {
  for (const sign of [-1, 1]) {
    const color = sign === 1 ? gold : lilac;
    s.mesh((u, v) => polar(span * v, tau * u, sign * span * v),
      36, 12, color, sign === 1 ? .20 : .11, sign === 1 ? .20 : .13);
    ring(s, span, sign * span, fade(color, .68), 1.15);
  }
  s.flush();
  s.line([[0, 0, -span], [0, 0, span]], fade(white, .52), 1, [3, 5]);
  s.point([0, 0, 0], white, 4);
}

function flash(ctx, w, h, cam, time) {
  const s = new Scene(ctx, w, h, cam, {box:[5, 5, 5], round:true, pad:18});
  grid(s, 5, 0);
  cones(s, 5);
  const detector = [3, 0, time];
  s.line([[3, 0, -5], [3, 0, 5]], fade(ice, .65), 1.3, [4, 3]);
  if (time) {
    s.highlight(sample(96, u => polar(time, tau * u, time)), gold, 1.9);
    s.highlight([[0, 0, 0], [time, 0, time]], gold, 1.7);
    s.line([[0, 0, time], detector], mint, 1.2);
  }
  s.point(detector, time === 3 ? white : mint, 5);
  s.label(detector, time === 3 ? 'First contact' : 'Detector', mint, 40, 12);
  s.label([0, 0, 0], 'Flash', white, -28, 21);
  s.label([-5, 0, 5], 'Future', gold, -18, -9);
  s.label([-5, 0, -5], 'Past', lilac, -18, 6);
}

function frames(ctx, w, h, cam, speed) {
  const s = new Scene(ctx, w, h, cam, {box:[9, 9, 8], round:true, pad:16});
  grid(s, 8, 0);
  cones(s, 8);
  const event = beta => {
    const result = boost(5, 3, beta);
    return [result.x, 0, result.t];
  };
  const p = event(speed / 100);
  s.highlight(sample(100, u => event(-.6 + 1.5 * u)), mint, 1.6);
  s.line([[0, 0, 0], [p[0], 0, 0], p], fade(mint, .85), 1.3, [3, 3]);
  s.point(p, mint, 5);
  s.label(p, 'B', mint, 27, -6);
  s.label([0, 0, 0], 'A', white, -19, -9);
  s.label([-8, 0, 0], 'Same time', ice, -16, 12);
}

function cylinder(ctx, w, h, cam, z) {
  const s = new Scene(ctx, w, h, cam, {box:[1, 1, z], round:true, pad:22});
  s.mesh((u, v) => polar(1, tau * u, z * (2 * v - 1)), 40, 16, ice, .075, .13);
  s.flush();
  for (const edge of [-z, z]) ring(s, 1, edge, fade(ice, .82), 1.1);
  s.line([[0, 0, -z], [0, 0, z]], fade(white, .5), 1, [3, 4]);
  return s;
}

function outgoing(ctx, w, h, cam, degrees) {
  const s = cylinder(ctx, w, h, cam, .5);
  // Successive circles on the base represent proper radii L, 2L, 3L, 4L.
  for (let j = 1; j <= 4; j++) {
    const r = Math.atan(Math.sinh(j)) / halfPi;
    ring(s, r, -.5, fade(lilac, .72));
    s.point([r, 0, -.5], lilac, 1.9);
  }
  const u = radial(degrees / 90).rho / halfPi;
  s.mesh((a, v) => polar(v, tau * a, v - .5), 32, 12, gold, .17, .14);
  s.flush();
  const origin = [0, 0, -.5], ray = [u, 0, u - .5];
  if (u) {
    s.highlight(sample(96, a => polar(u, tau * a, u - .5)), gold, 1.7);
    s.highlight([origin, ray], gold, 2);
    s.line([origin, [u, 0, -.5], ray], fade(mint, .85), 1.2, [3, 3]);
  }
  s.point(origin, white);
  s.point(ray, gold, 5);
  s.label(origin, 'Center', white, -36, 19);
  s.label(ray, degrees === 90 ? 'Limit' : 'Light', gold, 26, -14);
  s.label([-1, 0, .5], 'Boundary', ice, -12, -11);
}

function crossing(ctx, w, h, cam, percent) {
  const s = cylinder(ctx, w, h, cam, 1);
  const u = percent / 100, {bulk, rim} = race(u);
  const start = race(0).bulk, end = race(1).bulk;
  grid(s, 1, 0);
  ring(s, 1, bulk[2], fade(white, .55), 1);
  for (const [key, color] of [['bulk', gold], ['rim', mint]]) {
    s.curve(v => race(v)[key], fade(color, .48), 1.4, 96, [3, 4]);
    if (u) s.highlight(sample(96, v => race(u * v)[key]), color, 2);
  }
  s.point(start, white);
  s.point(end, white);
  if (u > 0 && u < 1) {
    s.point(bulk, gold, 5);
    s.point(rim, mint, 5);
    if (u >= .18 && u <= .82) {
      s.label(bulk, 'Interior', gold, -34, -16);
      s.label(rim, 'Rim', mint, 23, 17);
    }
  }
  s.label(start, 'Start', white, -23, 16);
  s.label(end, u === 1 ? 'Tie at π' : 'Opposite side', white, 16, -15);
}

export default {
  id: 'geometry',
  title: 'A race through spacetime',
  teaser: 'Can a ray through the middle beat light on the rim?',
  sources: [
    ['A. Einstein, On the Electrodynamics of Moving Bodies (1905), §§2–3', 'https://www.fourmilab.ch/etexts/einstein/specrel/www/'],
    ['V. Balasubramanian, P. Kraus & A. Lawrence, Bulk vs. Boundary Dynamics in Anti-de Sitter Spacetime (1998), Eqs. 88–89', 'https://arxiv.org/pdf/hep-th/9805171#page=24'],
    ['S. Gao & R. Wald, Theorems on gravitational time delay and related issues (2000), discussion of antipodal points', 'https://arxiv.org/pdf/gr-qc/0007021#page=6']
  ],
  lab: ['Move two events across a light cone', 'practice.html#cones'],
  film: [2, 3],
  pages: [
    {
      title: 'How soon can the news arrive?',
      text: `<p>You switch on a beacon. A friend waits three light-seconds away. A light-second is the distance light covers in vacuum in one second. Even if you shared an entangled pair, your friend would need a signal to learn when you chose to switch on.</p>
      <p>After time <i>t</i>, light at speed <i>c</i> traces a circle of radius <i>r</i> in a plane. Stack the circles with time running upward and you have a <strong>light cone</strong>. Find the first circle that touches the detector.</p>`,
      equation: '<i>r</i> = <i>c t</i>',
      proof: `<p>Use a grid of synchronized clocks at rest with the beacon and detector. In flat spacetime, a vacuum light ray travels at speed <i>c</i> in every inertial frame, a frame moving freely at constant velocity. This is an input from special relativity.</p>
      <p>After elapsed time <i>t</i>, the front has radius <i>r</i> = <i>ct</i>. In light-seconds and seconds, <i>c</i> has numerical value 1. The earliest arrival is 3 ÷ 1 = 3 seconds. A slower messenger reaches an event inside the future cone. The lower cone collects the paths of incoming light that could reach the switch at the instant you press it.</p>
      <p>Sharing correlations does not give you control of a distant measurement outcome. Your friend can compare records once information about your choice arrives.</p>`,
      status: 'Exact · flat spacetime',
      legend: 'Height gives time in seconds. The gold ring expands across two space directions. The dashed detector line stays three light-seconds from the beacon.',
      control: {label:'Time since flash', min:0, max:5, step:.1, initial:2, format:t=>fixed(t)+' s'},
      readout: t => t < 3 ? 'The front still has '+fixed(3-t)+' light-second'+(t === 2 ? '' : 's')+' to travel. No news yet.'
        : t === 3 ? 'First contact. The detector event is on the light cone.'
        : 'The flash passed '+fixed(t-3)+' s ago. A slower signal could arrive now.',
      draw: flash,
      camera: {yaw:-.28, pitch:.32},
      quiz: {
        ask: 'A relayed message travels four light-seconds in total to reach the same friend. Can it tie the direct flash?',
        options: ['Yes, if every leg uses light', 'No, even an instant relay loses'],
        correct: 1,
        why: ['At light speed a longer route still takes more time. Four light-seconds take four seconds.', 'The extra leg costs at least a second, even with zero processing time.']
      }
    },
    {
      title: 'Can observers disagree on what came first?',
      text: `<p>Call the first flash A. A second beacon flashes at B, five light-seconds to the right and three seconds later by the lab clocks. Light from A cannot get there in time.</p>
      <p>Switch to clocks moving together to the right at over 60% of light speed. They put B <em>before</em> A. The spatial gap <i>x</i> and time gap <i>t</i> change together. The squared interval <i>s</i>² stays fixed at 16. Both events stay outside each other’s light cones.</p>`,
      equation: '<i>s</i>² = <i>x</i>² − (<i>ct</i>)²',
      proof: `<p>Put A at the origin. The distance along the line is <i>x</i> and the time difference is <i>t</i>. The squared <strong>interval</strong> <i>s</i>² measures separation in spacetime. For B it is 5² − 3² = 16 in squared light-seconds. A positive interval is called spacelike. Zero puts B on the cone. A negative interval puts it inside.</p>
      <p>Set <i>c</i> = 1 in our units. For an observer moving at speed fraction β, define the stretch factor γ = 1/√(1 − β²). Einstein’s change of coordinates gives <i>t</i>′ = γ(<i>t</i> − β<i>x</i>) and <i>x</i>′ = γ(<i>x</i> − β<i>t</i>). Primes mark the new clock and ruler readings. These are synchronized readings, distinct from when a photograph reaches the observer.</p>
      <p>At β = 0.6, γ = 1.25. The time becomes 1.25 × (3 − 3) = 0 and the distance becomes 1.25 × (5 − 1.8) = 4. Squaring and subtracting in general cancels the cross terms. The remaining factor γ²(1 − β²) equals one. That is why the sign survives every change of frame.</p>`,
      status: 'Exact · Lorentz transformation',
      legend: 'A stays at the origin. The mint curve traces different coordinates of one event B as you switch observers. Height is time, the grid is simultaneity with A.',
      control: {label:'Observer velocity', min:-60, max:90, step:5, initial:45, format:v=>v+'% of c'},
      readout: v => {
        const p = boost(5, 3, v / 100);
        const order = v === 60 ? 'A and B are simultaneous' : 'B occurs '+fixed(Math.abs(p.t))+' s '+(v < 60 ? 'after' : 'before')+' A';
        return order+'. Separation along the line is '+fixed(p.x)+' light-seconds. The squared interval stays 16.';
      },
      draw: frames,
      camera: {yaw:-.15, pitch:.26},
      quiz: {
        ask: 'Suppose B happens six seconds after A at the same five-light-second distance. Could a moving observer reverse the order?',
        options: ['No, B is inside the future cone', 'Yes, by moving closer to light speed'],
        correct: 0,
        why: ['Even light has a second to spare. The transformed time is positive since 6 − 5β stays positive for all physical observers.', 'Reversing the order would require β greater than 6/5. That exceeds light speed.']
      }
    },
    {
      title: 'How can light reach infinity?',
      lab: ['Put two masses in AdS₃', 'orbits/'],
      text: `<p>Move the beacon to the center of empty <strong>anti-de Sitter spacetime</strong> (AdS). We use two spatial dimensions and one time dimension, hence AdS₃. Gravity changes the rule for measuring intervals. A nearby light ray still travels at <i>c</i>.</p>
      <p>Draw each instant as a disk. Its radial coordinate ρ (rho) runs from zero toward π/2, a quarter turn. Global time τ (tau) increases by the same amount as ρ along an outgoing radial ray. Δ means change. How can a finite time cover infinitely many ruler lengths?</p>`,
      equation: 'Δτ = Δρ',
      proof: `<p>Here is the new measuring rule, or <strong>metric</strong>. Let <i>L</i> be the curvature radius, θ the angle around the disk, and τ (tau) global time. The clock at the center measures <i>L</i>τ/<i>c</i> seconds from zero. We use radians and let time run without repeating.</p>
      <p>In global AdS₃, the squared interval between nearby events is <i>ds</i>² = (<i>L</i>/cos ρ)² × [−<i>d</i>τ² + <i>d</i>ρ² + sin²ρ <i>d</i>θ²]. Each <i>d</i> means a tiny change in the following quantity. This is an exact vacuum geometry with negative cosmological constant, taken here as our starting model.</p>
      <p>A radial ray keeps θ fixed and has zero interval. The positive factor outside the brackets cancels. For outgoing light <i>d</i>τ = <i>d</i>ρ, so adding up the tiny steps gives equal changes Δτ and Δρ. The limiting central time is π<i>L</i>/(2<i>c</i>).</p>
      <p>Now lay rulers end to end at one time. Set <i>d</i>τ = <i>d</i>θ = 0. Each radial step costs <i>L d</i>ρ/cos ρ in physical length. Summing by integration gives <i>L</i> ln[(1 + sin ρ)/cos ρ], which diverges as ρ approaches π/2. The rim is an ideal boundary drawn by rescaling the metric. You could put a detector arbitrarily close to it in these coordinates, but never at the rim itself.</p>`,
      status: 'Exact · vacuum global AdS₃',
      legend: 'Height is global time τ. The gold wavefront expands from the center. Violet circles mark ruler distances L, 2L, 3L and 4L on the base.',
      control: {label:'Radial coordinate ρ', min:0, max:90, step:1, initial:60, format:x=>x+'°'},
      readout: degrees => {
        const {time, distance} = radial(degrees / 90);
        return degrees === 90 ? 'At the boundary limit the central time tends to πL/(2c). Ruler distance grows without bound.'
          : 'Central time is '+fixed(time)+' L/c. The ruler distance is '+fixed(distance)+' L. '+(degrees < 80 ? 'Try the last ten degrees.' : 'Watch the rulers near the rim.');
      },
      draw: outgoing,
      camera: {yaw:-.4, pitch:.43},
      quiz: {
        ask: 'Imagine another AdS universe with twice the curvature radius L. What happens to the limiting travel time in seconds?',
        options: ['It stays the same', 'It doubles', 'It becomes infinite'],
        correct: 1,
        why: ['The dimensionless time stays π/2. Converting to seconds introduces the length scale L.', 'Each unit of global time now costs twice as many central clock seconds.', 'The ruler distance is already infinite. Multiplying a finite time by two still gives a finite time.']
      }
    },
    {
      title: 'Is the interior a shortcut?',
      lab: ['Race light against a collapsing shell', 'labs/?lab=collapse'],
      text: `<p>Choose two opposite points on the rim. Start two light signals together in the rescaled geometry. One takes the diameter through the interior, called the <strong>bulk</strong>. The other follows the boundary. Before moving the slider to the end, pick a winner.</p>
      <p>The diameter looks shorter on a flat screen. Yet the radial and angular scales of this map differ. Compare arrival times, then ask what a boundary observer could infer about the route.</p>`,
      equation: 'π/2 + π/2 = π',
      proof: `<p>The factor (<i>L</i>/cos ρ)² blew up at the rim. Remove it in the interior and continue the remaining metric smoothly to the rim. This <strong>conformal rescaling</strong> leaves all light directions unchanged because multiplying zero by a positive number still gives zero.</p>
      <p>The radial ray takes π/2 units of global time to reach the center. Continuing straight, it emerges on the opposite radius and needs another π/2. The angle label changes at the center, where every angle describes the same point.</p>
      <p>At the rim, ρ = π/2 and sin ρ = 1. Staying there sets <i>d</i>ρ = 0. The boundary light rule is now −<i>d</i>τ² + <i>d</i>θ² = 0. Half a circle spans π radians, so the boundary signal also takes π.</p>
      <p>This tie holds for opposite points in empty global AdS. Matter can change travel times. The agreement tests a causal constraint on a possible duality. To relate a bulk field to a particular boundary measurement we need more information. Next, we will use correlations at different separations.</p>`,
      status: 'Exact · antipodes in vacuum AdS₃',
      legend: 'Height is global time. Gold follows the diameter, mint follows the rim. Dots share a time slice. Dashes show the remaining paths.',
      control: {label:'Global time τ', min:0, max:100, step:1, initial:50, format:x=>x === 0 ? '0' : x === 100 ? 'π' : x === 50 ? 'π/2' : fixed(x / 100)+'π'},
      readout: x => {
        const {bulk} = race(x / 100);
        if (x === 0) return 'Both rays leave the same boundary event.';
        if (x === 100) return 'A tie at τ = π. The arrival event alone cannot tell you which route was taken.';
        return (x === 50 ? 'The bulk ray crosses the center' : 'The bulk ray moves '+(x < 50 ? 'inward' : 'outward')+' at ρ = '+fixed(Math.abs(bulk[0]) * 90)+'°')+
          '. The boundary ray has swept '+fixed(1.8 * x)+'° of its 180° arc.';
      },
      draw: crossing,
      camera: {yaw:.33, pitch:.40},
      quiz: {
        ask: 'Move the goal to a quarter turn from the start. Can the same straight ray through the center hit it?',
        options: ['Yes, in half the time', 'Yes, in the same time', 'No, it exits opposite the start'],
        correct: 2,
        why: ['A quarter turn takes the boundary ray π/2. At that instant the radial ray has only reached the center.', 'The duration π applies to the diameter, but its endpoint is still a half turn away.', 'A straight diameter always ends at the antipode. Turning at the center would require a different experiment.']
      }
    }
  ]
};
