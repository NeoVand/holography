import {Scene, sample, polar, tau, mint, gold, lilac, ice, white, fade} from '../space.js';
import {pageBits, islandInterval} from '../labs/information.js';

// Keep the finite state, the Haar ensemble and the gravity calculation separate.
const pairs = [[1,8],[2,7],[3,6],[4,5]];
export function splitPairs(k) {
  if (!Number.isInteger(k) || k<0 || k>8) throw new RangeError('Collect 0 to 8 qubits');
  return pairs.filter(([a,b]) => a<=k && k<b);
}
export const agree = degrees => (1+Math.cos(degrees*tau/360))/2;

// All radiation since formation. The lab's independent variable is time.
// Here area loss a is a better coordinate for seeing the exact crossing.
export function compareAreas(a) {
  if (!Number.isFinite(a) || a<0 || a>1) throw new RangeError('Area loss must be a fraction');
  const time = 1-(1-a)**1.5;
  const {costs:[hawking,island],entropy} = islandInterval(0,time);
  return {time,hawking,island,entropy};
}
const bits = n => n+(n===1?' bit':' bits');
const percent = n => Number((100*n).toFixed(1))+'%';
const collected = {label:'Qubits collected',min:0,max:8,step:1,initial:5,format:k=>k+' of 8'};

function drawPairs(c,w,h,cam,k) {
  const s = new Scene(c,w,h,cam,{box:[1.36,.48,.68],pad:19});
  const pos = i => (i-4.5)*.32;
  const z = -.55, cut = pos(k+.5);
  const split = splitPairs(k);
  const deck = (u,v) => [pos(.5+8*u),.9*(v-.5),z];
  const screen = (u,v) => [cut,.9*(u-.5),z+1.21*v];
  s.mesh(deck,8,5,u=>8*u<k?mint:lilac,.26,.22);
  s.mesh(screen,6,12,ice,.22,.15);
  s.flush();
  s.line([screen(0,0),screen(0,1),screen(1,1),screen(1,0)],fade(ice,.65));
  s.line([deck(0,.5),deck(1,.5)],fade(white,.4));
  for (const pair of pairs) {
    const [a,b] = pair, radius = pos(b);
    const arc = t => [-radius*Math.cos(t),0,z+radius*Math.sin(t)];
    const bridge = sample(60,u=>arc(Math.PI*u));
    if (split.includes(pair)) {
      s.highlight(bridge,gold,2.2);
      s.point(arc(Math.acos(-cut/radius)),white,3.6);
    } else s.line(bridge,b<=k?mint:lilac,1.65,[4,4]);
    for (const i of pair) s.point([pos(i),0,z],i<=k?mint:lilac,w>390?6:4);
  }
  s.label([pos(1),0,z],'1',ice,0,19);
  s.label([pos(8),0,z],'8',ice,0,19);
  s.label(screen(.5,1),'Cut',white);
}

// A point on the base circle sets a relative phase. Its vertical lift is
// exactly proportional to the probability of equal X-basis signs.
function drawPhase(c,w,h,cam,degrees) {
  const s = new Scene(c,w,h,cam,{box:[1,1,.75],round:true,pad:22});
  const p = (d,v=1) => polar(1,d*tau/360,-.72+v*1.44*agree(d));
  const rim = sample(120,u=>p(360*u));
  s.mesh((u,v)=>p(360*u,v),64,14,mint,.33,.2);
  s.flush();
  s.curve(u=>p(u*360,0),fade(ice,.62),1.1);
  s.highlight(rim,mint,2.3);
  for (let d=0;d<360;d+=15) {
    s.line([polar(.92,d*tau/360,-.72),p(d,0)],fade(ice,.7));
  }
  s.line([p(180,0),p(0,0)],fade(ice,.45),1,[4,4]);
  s.highlight([[0,0,-.72],p(degrees,0),p(degrees)],gold,2.5);
  s.point(p(degrees,0),gold,4);
  s.point(p(degrees),white,5);
  s.label(p(degrees),percent(agree(degrees))+' agree',white);
  s.label(p(0,0),'0°',ice,0,17);
  s.label(p(180,0),'180°',ice,0,17);
}

function drawMean(c,w,h,cam,k) {
  const s = new Scene(c,w,h,cam,{box:[1.22,.62,.65],pad:24});
  const plot = (x,y,z) => [(x-4)*.3,y,(z-2)*.32];
  const points = (y,fn) => sample(8,(_,j)=>plot(j,y,fn(j)));
  // Depth separates comparisons. Do not sample fractional qubit counts.
  const bound = points(.45,j=>Math.min(j,8-j));
  const mean = points(-.45,j=>pageBits(8,j));
  for (let j=0;j<=8;j++) {
    const u=plot(j,.45,0),v=plot(j,-.45,0);
    s.line([u,v],fade(ice,.21));
    for (const [p,q,tint] of [[u,bound[j],gold],[v,mean[j],mint]]) {
      s.line([p,q],fade(tint,.34),1.3);
    }
  }
  for (const [y,row,tint] of [[.45,bound,gold],[-.45,mean,mint]]) {
    s.line(points(y,()=>0),fade(tint,.56));
    s.highlight(row,tint,1.8);
    for (let j=0;j<=8;j++) s.point(row[j],tint,j===k?5:2.6);
  }
  // Carry the ceiling across at constant height. Only the vertical
  // remainder, never the separation in depth, measures the deficit.
  const cap=plot(k,-.45,Math.min(k,8-k));
  s.line([bound[k],cap],white,1.4,[4,4]);
  s.line([cap,mean[k]],white,2);
  s.point(mean[k],mint,5);
  s.label(bound[k],bits(Math.min(k,8-k)),gold);
  s.label(mean[k],Number(pageBits(8,k).toFixed(3))+' bits',mint,0,19);
  s.label(plot(0,-.45,0),'0',ice,0,18);
  s.label(plot(8,-.45,0),'8',ice,0,18);
}

function drawIsland(c,w,h,cam,x) {
  const s = new Scene(c,w,h,cam,{box:[1.23,.46,.84],pad:20});
  const level = (a,y,z) => [2.4*(a-.5),y,(z-1)*.82];
  const up = (a,v) => level(a,(v-.5)*.8,2*a);
  const down = (a,v) => level(a,(v-.5)*.8,1-a);
  s.mesh(up,30,6,gold,.31,.24);
  s.mesh(down,30,6,lilac,.45,.28);
  s.flush();
  for (const [fn,color] of [[up,gold],[down,lilac]]) {
    s.curve(u=>fn(u,1),color,1.45);
    s.line([fn(0,0),fn(0,1)],fade(color,.6));
    s.line([fn(1,0),fn(1,1)],fade(color,.6));
  }
  s.line([up(1/3,0),up(1/3,1)],white,1.5);
  s.line([up(0,0),down(1,0)],fade(ice,.4),1,[3,4]);
  s.highlight([up(0,0),up(1/3,0),down(1,0)],mint,2.7);
  const a = x/30, {entropy} = compareAreas(a);
  const low = level(a,-.4,entropy);
  s.line([level(a,-.4,0),level(a,-.4,Math.max(2*a,1-a))],white,1.4,[4,4]);
  s.point(up(a,0),gold,4);
  s.point(down(a,0),lilac,4);
  s.point(low,mint,5);
  s.label(low,'Lower cost '+Number(entropy.toFixed(3)),mint,0,20);
  s.label(up(1,1),'No island',gold);
  s.label(down(0,1),'Island',lilac);
}

export default {
  id:'blackholes',
  title:'What radiation remembers',
  teaser:'How can collecting one more qubit lower the entropy?',
  lab:['Compare the two evaporation models','labs/?lab=information'],
  film:[2,14],
  sources:[
    ['D. N. Page (1993) · Average Entropy of a Subsystem, conjecture','https://doi.org/10.1103/PhysRevLett.71.1291'],
    ['S. Sen (1996) · Average Entropy of a Subsystem, proof, Eq. 9','https://arxiv.org/pdf/hep-th/9601132#page=2'],
    ['Hollowood, Kumar, Legramandi & Talwar (2021) · Islands in the stream of Hawking radiation, Eqs. 2.8–2.13 and 4.3–4.4','https://arxiv.org/pdf/2104.00052#page=21']
  ],
  pages:[
    {
      title:'Can one more qubit erase a bit of entropy?',
      text:`<p>A box releases eight qubits, one at a time. Store them without measuring. Qubit 1 is entangled with 8, 2 with 7, and so on. Each arch joins an independent Bell pair.</p>
        <p>Collect four. Every partner is still in the box. Now take the fifth. It completes a pair. Together those two qubits are in a pure state, even though either alone looks random. Watch the entropy <i>S</i> of your collection <i>R</i> as the cut moves.</p>`,
      equation:'<i>S</i>(<i>R</i>) = split pairs × 1 bit',
      proof:`<p>Take a pair in the state (|00⟩ + |11⟩)/√2. With one member missing, the other has two equally likely states. Its entropy is −2 × ½ × log<sub>2</sub>(½) = 1 bit. With both present, the pair’s density matrix has just one nonzero eigenvalue, 1. Its entropy is −1 × log<sub>2</sub>(1) = 0.</p>
        <p>The pairs are independent, so these entropies add. With five qubits collected, three pairs cross the cut and one is complete. The entropy is 3 bits. If you measured all five qubits in the 0/1 basis, the outcomes would still contain four random bits. Measurement records and the stored quantum state answer different questions.</p>
        <p>This box illustrates a pattern we might seek in radiation escaping a black hole. We supplied the pairs and their release order by hand.</p>`,
      status:'Exact · four Bell pairs',
      legend:'Read from 1 to 8. The sheet divides collected dots from those inside. Each bright arch crossing the sheet adds one bit. Heights separate pairs.',
      control:collected,
      readout:k=>{
        const count=splitPairs(k).length;
        return (count===1?'One pair straddles':count+' pairs straddle')+' the cut. Your entropy is '+bits(count)+
          (k===0?' before the first release.':k<=4?' because each new qubit lacks its partner.':' after completing '+(k-4)+(k===5?' pair.':' pairs.'));
      },
      draw:drawPairs,
      camera:{yaw:.3,pitch:.48},
      quiz:{
        ask:'Suppose the box releases both members of each pair together. What is your entropy after exactly two pairs arrive?',
        options:['Four bits','Zero','Two bits'],correct:1,
        why:['Four separate qubits can each look random while their joint state is pure.','Both arches are entirely on your side. The two complete pairs form a pure state.','Two bits would require two split pairs. Both partners arrived in each delivery.']
      }
    },
    {
      title:'What does the curve forget?',
      text:`<p>Hide a message in the last pair to be completed. Keep its two possibilities, 00 and 11, equally likely. Turn the arrow for 11 through an angle <i>φ</i>, its relative phase. Every entropy reading stays the same.</p>
        <p>Once you have qubits 1 and 8, test each in the <strong>plus/minus basis</strong>, where the two possibilities can interfere. Try 0° and 180°. A single comparison can distinguish those two messages.</p>`,
      equation:'<i>P</i>(agree) = (1 + cos <i>φ</i>)/2',
      proof:`<p>The state is (|00⟩ + <i>e</i><sup>iφ</sup>|11⟩)/√2. The factor <i>e</i><sup>iφ</sup> is a unit arrow rotated through <i>φ</i>. Either qubit alone still has probabilities ½ and ½ in every basis. Together they are still pure. So every cut gives the same entropy as before.</p>
        <p>The plus and minus states are (|0⟩ ± |1⟩)/√2. For outcome ++ the two contributions add to (1 + <i>e</i><sup>iφ</sup>)/(2√2). For −− two minus signs cancel, giving the same sum. Square each arrow’s length and add the two probabilities.</p>
        <p>The squared length of 1 + <i>e</i><sup>iφ</sup> is 2 + 2 cos <i>φ</i>. Thus agreement has probability 2 × (2 + 2 cos <i>φ</i>)/8. At 90° and 270° this test gives identical odds. To resolve arbitrary phases we would need additional measurements on fresh copies.</p>`,
      status:'Exact · joint measurement',
      legend:'The base circle tracks phase. The height of the upper rim is the probability of matching signs. The bright dot follows your chosen phase.',
      control:{label:'Relative phase φ',min:0,max:360,step:5,initial:60,format:x=>x+'°'},
      readout:x=>percent(agree(x))+' of trials are expected to agree. At every phase the two qubits together have zero entropy before measurement.',
      draw:drawPhase,
      camera:{yaw:-.29,pitch:.46},
      quiz:{
        ask:'The sender chooses 0° or 180°. You receive only qubit 8. What can you infer about the phase?',
        options:['A plus means 0°','A minus means 180°','Neither sign helps'],correct:2,
        why:['Plus occurs half the time for both messages.','Minus occurs half the time for both messages.','Only the relation between the signs changes. A lone detector always sees a fair split.']
      }
    },
    {
      title:'How typical are those perfect pairs?',
      text:`<p>Replace the four carefully prepared pairs by a random pure state of eight qubits. Give every direction in the complex state space the same weight. This is the <em>Haar</em> ensemble. Calculate the entropy for each state, then average.</p>
        <p>With <i>k</i> qubits collected, the smaller side of the cut caps the entropy in bits. Our pairs reached that ceiling at every step. Page’s average falls short whenever both sides contain qubits. Slide to the middle to see the gap.</p>`,
      equation:'<i>S</i>(<i>R</i>) ≤ min(<i>k</i>, 8 − <i>k</i>)',
      proof:`<p>A pure state across a cut can be written as a sum of matched, mutually distinguishable states on the two sides. This is the Schmidt decomposition. The squared weights form the same probability list on either side, so both entropies agree. A side with <i>k</i> qubits has room for at most 2<sup>k</sup> entries. Its largest entropy is log<sub>2</sub>(2<sup>k</sup>) = <i>k</i> bits.</p>
        <p>Write <i>m</i> and <i>n</i> for the smaller and larger state-space dimensions. Page conjectured the mean and Sen supplied one proof. Add the reciprocals from 1/(<i>n</i> + 1) through 1/(<i>mn</i>). Subtract (<i>m</i> − 1)/(2<i>n</i>). Divide by ln 2 to convert natural units to bits.</p>
        <p>At four qubits on each side, <i>m</i> = <i>n</i> = 16. The sum from 1/17 to 1/256, minus 15/32, gives about 3.282 bits after conversion. We evaluate the finite sum directly. The mean describes a collection of states. It leaves the dynamics of any individual black hole unspecified.</p>`,
      status:'Exact · finite Haar mean',
      legend:'Count qubits along each row. Height measures bits. The dashed line carries the gold ceiling to the front row. The vertical drop gives the gap.',
      control:{...collected,initial:2},
      readout:k=>{
        const ceiling=Math.min(k,8-k),mean=pageBits(8,k);
        return k===0||k===8?'The mean and ceiling both reach zero. One side of the cut is empty.':
          'The mean is '+mean.toFixed(3)+' bits, '+(ceiling-mean).toFixed(3)+' below the '+ceiling+'-bit ceiling.';
      },
      draw:drawMean,
      camera:{yaw:-.4,pitch:.43},
      quiz:{
        ask:'In a pure state of ten qubits, eight have escaped. How high can the entropy of those eight be?',
        options:['At most 2 bits','Exactly 2 bits','Up to 8 bits'],correct:0,
        why:['The two remaining qubits can support only four distinguishable states. The shared entropy is bounded by log₂ 4 = 2.','A product state could have zero entropy. Two bits is the maximum.','The whole state is pure, so the remaining pair gives a tighter bound.']
      }
    },
    {
      title:'Where does gravity put the turn?',
      text:`<p>Now collect all radiation from the formation of a slowly evaporating black hole. Measure entropy in units of its initial horizon entropy. Let <i>a</i> be the fraction of horizon area lost.</p>
        <p>Two calculations compete, as the curves did in the previous chapter. Counting outgoing fields alone costs 2<i>a</i> in this approximation. Including an interior region called an <strong>island</strong> costs 1 − <i>a</i>. Take the lower cost. How much area remains when the winner changes?</p>`,
      equation:'<i>S</i><sub>R</sub>/<i>S</i><sub>0</sub> ≈ min(2<i>a</i>, 1 − <i>a</i>)',
      proof:`<p>This example assumes an initially pure collapsing system, a slowly shrinking Schwarzschild black hole, many massless fields in radial channels, perfect transmission and long collection intervals. Horizon entropy is proportional to area. The remaining fraction of the initial entropy <i>S</i><sub>0</sub> is therefore 1 − <i>a</i>. In this radiation model each unit lost yields two units of thermal radiation entropy. The factor two depends on the assumptions.</p>
        <p>The island rule adds an area cost for the island boundary to the quantum entropy of radiation and island taken together. First find boundaries where a tiny displacement leaves that sum unchanged to first order. Then compare the resulting costs, including the empty island. With the full radiation history the island cost reduces at leading order to the remaining horizon entropy.</p>
        <p>Equating 2<i>a</i> and 1 − <i>a</i> gives <i>a</i> = ⅓. Two thirds of the area remain. The fraction of lifetime elapsed is 1 − (1 − <i>a</i>)<sup>3/2</sup>, about 46% at the switch. The late endpoint extrapolates beyond slow evaporation.</p>
        <p>Recall the two messages hidden behind identical entropy curves. A falling curve alone cannot reveal the message. Which correlations in realistic radiation would let an observer reconstruct what fell in? That remains an open problem.</p>`,
      status:'Leading semiclassical model',
      legend:'Area lost increases along the strips. Height is entropy divided by its initial horizon scale. Width separates edges for visibility. The lower edge glows mint.',
      control:{label:'Horizon area lost',min:0,max:30,step:1,initial:6,format:x=>x===10?'⅓':x===20?'⅔':percent(x/30)},
      readout:x=>{
        if (x===0) return 'The limiting formula starts at zero. Very short collection intervals lie outside the approximation.';
        if (x===30) return 'The formula extrapolates to zero. Slow evaporation fails near the endpoint.';
        if (x===10) return 'Both costs equal ⅔. The turn comes when two thirds of the area remain.';
        const v=compareAreas(x/30);
        return 'No island costs '+v.hawking.toFixed(3)+' and the island costs '+v.island.toFixed(3)+'. '+(v.hawking<v.island?'The radiation entropy rises here.':'The island wins and the radiation entropy falls.');
      },
      draw:drawIsland,
      camera:{yaw:.32,pitch:.41},
      quiz:{
        ask:'Suppose the outgoing cost were 3a instead. With the island cost unchanged, when would the switch occur?',
        options:['Half the area lost','One quarter lost','Three quarters lost'],correct:1,
        why:['At halfway the costs would already be 1.5 and 0.5. The switch came earlier.','Solving 3a = 1 − a gives 4a = 1. A faster rising cost meets the falling one earlier.','Three quarters is the area remaining at the switch. The slider counts area lost.']
      }
    }
  ]
};
