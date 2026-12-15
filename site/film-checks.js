// Lesson indices are zero-based in the original film manifests. Each pair
// belongs to one of that lesson's three existing caption windows.
import {trials} from './book/trials.js';

export const filmChecks = [
  {
    part:1, lesson:35, title:'Hear the ingredients of a wave', lab:'reconstruction',
    action:'Reveal the waves between flashes',
    href:'labs/?lab=reconstruction&wave=ground&frames=1&clock=0#timing',
    steps:[
      ['A string looks perfectly straight in one photo. Can it still be vibrating?',
       'Yes. A standing wave can pass through zero displacement everywhere while the string is moving. The photo tells you position. To predict the next shape you also need velocity.'],
      ['How could you pick one note out of a mixture without hearing the others?',
       'Multiply the shape by the sine pattern you want and add along the string. Other allowed notes cancel. The chosen sine times itself gives a positive weight. Divide by that weight to get its amplitude at this instant.'],
      ['A second note oscillates twice as fast. Will six equally spaced photos always tell the two notes apart?',
       'Imagine taking one photo per full cycle of the slower note. The faster one completes two cycles per photo. Both can look frozen. The AdS lab uses different spatial patterns, but its boundary measurements can miss motion in exactly this way.']
    ]
  },
  {
    part:1, lesson:103, title:'What changes at the horizon?', lab:'collapse',
    action:'Compare Early and Late in the AdS₃ shell',
    steps:[
      ['If dr/dt approaches zero, what speed does a nearby freely falling observer measure for light?',
       'Still c. The radius r and distant clock label t are coordinates. Their ratio can approach zero while a local measurement with rulers and clocks gives the speed of light.'],
      ['On an incoming ray, dr = −cf dt. What happens to the new time label v?',
       'Outside the horizon, substitute into dv = dt + dr/(cf). The two contributions cancel. An entire incoming light ray has one label v, which continues smoothly across the horizon.'],
      ['For outgoing light, dr/dv = cf/2. If f becomes negative inside, which way does the radius change?',
       'It decreases even for the outward light ray. The film uses Schwarzschild geometry. The experiment uses a collapsing shell in AdS₃. There, whether a flash escapes depends on where it meets the shell and on the future geometry.']
    ]
  },
  {
    part:2, lesson:32, title:'Two operators worth remembering', lab:'orbit',
    action:'Merge two peaks and check the energy total',
    steps:[
      ['Charge inside a fixed box drops by three units. Where must those units have gone?',
       'For a conserved current, the net outward flow through the walls carries three units. A local density can change even when the total charge in a closed system stays fixed.'],
      ['On a one-dimensional rim, how does doubling the length scale affect a density with scaling dimension two?',
       'It multiplies the density by 2⁻² = ¼. Integrating over twice the length gives half the energy, as expected for inverse length in natural units. This compares rescaled systems. The orbit lab keeps the rim fixed.'],
      ['Can a stress tensor have zero trace and a large energy peak at the same point?',
       'Yes. In flat 1+1 dimensions the trace is pressure minus energy density. They can cancel even when both are large. In the lab, follow the integrated energy as the peaks move. Conservation explains the fixed total.']
    ]
  },
  {
    part:2, lesson:89, title:'When two intervals change partners', lab:'entanglement',
    action:'Break the tie on a circle',
    steps:[
      ['Two intervals each have length 2, with a gap of 1. What lengths does the connected pairing span?',
       'Its inner cut spans the gap, 1. The outer cut spans both intervals and the gap, 2 + 1 + 2 = 5. Each separate cut spans 2.'],
      ['The lengths enter through logarithms. Which is cheaper, the pair (1, 5) or (2, 2)?',
       'Adding logs gives the log of the product. The same cutoff terms occur on both sides. Since 2 × 2 = 4 is below 1 × 5 = 5, the separate cuts win at leading order.'],
      ['Call the gap divided by the interval length u. At the switch the products tie. What positive u solves u(2 + u) = 1?',
       'Add 1 to both sides to get (u + 1)² = 2. The positive solution is √2 − 1 ≈ 0.414 on the line. On a circle, compare chord lengths. Four equal arcs tie. A tie leaves the leading geometry undecided.']
    ]
  },
  {
    part:2, lesson:94, title:'Replay a wave at a different depth', lab:'reconstruction',
    action:'Compare the fundamental and overtone at the rim',
    steps:[
      ['Two tones have the same amplitude near the boundary. Must they have the same amplitude deeper in?',
       'No. The radial profile depends on the tone. In the film, changing the radial wave number q changes the argument qz of the Bessel function, even at the same depth z.'],
      ['Take boundary dimension d = 2 and scaling dimension Δ = 2. What power of depth z survives near the boundary?',
       'The prefactor contributes z¹. The order ν = Δ − d/2 is 1, so the Bessel function contributes another power of z for fixed nonzero q. Multiplying gives z². This power alone cannot identify the tone.'],
      ['If two waves agree all around the rim now, what extra measurement might separate them?',
       'Listen again at a different time. The film combines boundary data with a kernel that weights each point. The lab instead solves a finite linear system in global AdS₃. Two snapshots can separate its chosen pair while leaving many mixtures possible.']
    ]
  },
  {
    part:2, lesson:97, title:'A decoder that never reads the digits', lab:'code',
    action:'Apply Z on A and compare the two partner tests',
    steps:[
      ['The first two digits are a and b. How do you recover their step and predict the third digit?',
       'The step is b − a. Add it to b to get 2b − a. Wrap each result into 0, 1 or 2 by adding or subtracting multiples of three. This is arithmetic modulo three.'],
      ['Decode (1, 2). Then try (2, 0). Which output stays the same?',
       'The first pair gives (1, 0). The second gives (−2, −2), which wraps to (1, 1). Both carry logical digit 1. The other output tracks the missing share.'],
      ['Why can a decoder that gets every digit right still fail a quantum test?',
       'Changing a relative phase can leave digit probabilities unchanged. A reversible decoder must also preserve superpositions. The toy code corrects one known erasure. An extra phase fault on a surviving share can spoil entanglement with a partner.']
    ]
  },
  {
    part:2, lesson:110, title:'Give away twelve qubits', lab:'information',
    action:'Start at six qubits and collect the last six',
    href:'labs/?lab=information&model=qubits&qubits=12&emitted=6',
    steps:[
      ['Nine of twelve qubits have escaped. Why can their entropy be at most three bits?',
       'The whole state is pure, so the two sides have the same nonzero eigenvalues and the same entropy. The three remaining qubits have only 2³ = 8 basis states. Their entropy is at most log₂ 8 = 3 bits.'],
      ['At six qubits the ceiling is six bits. Is a typical random state exactly at that ceiling?',
       'No. The maximum needs 64 equal eigenvalues. For a uniformly random pure state of all twelve qubits, Page’s mean for either half is about 5.279 bits, roughly 0.721 below the ceiling. Individual states vary.'],
      ['You receive one more qubit at the very end. Why can the entropy fall by nearly a bit?',
       'That qubit purifies the other eleven. Before the transfer, the collector lacks their correlations with it. Afterwards the collector has the entire pure state. This entropy calculation gives no procedure for decoding a message.']
    ]
  },
  {
    part:2, lesson:113, title:'Two answers compete', lab:'information',
    action:'Check the switch on the lifetime axis',
    steps:[
      ['If a tiny displacement gives zero first-order change, have you already found the winning surface?',
       'No. Even the top of a hill has zero slope. Stationarity identifies candidates. Compare the generalized entropies of all admissible candidates, including the empty island.'],
      ['In the lab’s slow evaporation model, let a be the fraction of horizon area left. When do 2(1 − a) and a tie?',
       'Set 2 − 2a = a, so a = ⅔. One third of the area is gone. For collection from the start in this semiclassical model, area scales as mass squared and remaining lifetime as mass cubed. The elapsed fraction is 1 − (⅔) × √(⅔) ≈ 0.456.'],
      ['If the island belongs to the radiation wedge, should you count its degrees of freedom a second time?',
       'No. The same information can already be encoded in the radiation. Treating the island as another independent copy would double count it. The semiclassical entropy comparison alone does not supply a practical decoder.']
    ]
  }
];

export function guidedFilm({part,lesson}){
  return 'watch.html?part='+part+'&lesson='+lesson+'&guided=1';
}

export function workedStep(part,lesson,index){
  const entry=filmChecks.find(e=>e.part===part && e.lesson===lesson);
  if(!entry?.steps[index])return null;
  const [question,answer]=entry.steps[index];
  return {question,answer,action:entry.action,href:entry.href || trials[entry.lab].href};
}
