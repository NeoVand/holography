import {Scene, polar, sample, mint, gold, ice, white, fade, tau} from '../space.js';

const {sin, cos, acos, PI} = Math;
const power = 64 * PI;
const capAngle = acos(3 / 4);

// The source is steady, isotropic and at rest in flat three-dimensional space.
// E is irradiance (power per area perpendicular to the ray), in W/m².
export function shell(r) {
  const area = 4 * PI * r ** 2;
  const patch = 2 * PI * r ** 2 * (1 - cos(capAngle));
  return {area, patch, E:power / area};
}

export function doubling(n) {
  const radius = 2 ** n;
  const {E, area} = shell(radius);
  const tiles = area / shell(1).area;
  return {radius, E, tiles, halvings:Math.log2(shell(1).E / E)};
}

// The marked example lies a third of a turn from the angular origin.
// The origin is rotated to keep the example in view at the initial angle.
export function address(bits) {
  const sectors = 2 ** bits;
  const index = Math.floor(sectors / 3);
  const start = tau * (index / sectors - 1 / 3) - .45;
  const end = start + tau / sectors;
  const code = bits ? index.toString(2).padStart(bits, '0') : '';
  return {sectors, start, end, code};
}

const distance = {label:'Distance from lamp', min:1, max:4, initial:2, step:.25, format:x=>x+' m'};
const reading = E => (Number.isInteger(E) ? E : '≈ '+Number(E.toFixed(3)))+' W/m²';
const center = [0, 0, 0];
const globe = (r, a, b) => polar(r * cos(b), a, r * sin(b));
const turns = (n, fn) => {for(let i=0; i<n; i++) fn(tau*i/n)};

function sphere(ctx,w,h,cam,r,color) {
  // A sphere projects to a circle at every angle. Set the projected half
  // height to one so rotating the camera never changes its apparent size.
  const scene = new Scene(ctx,w,h,cam,{
    round:true, box:[1,1,cos(cam.pitch)/(1+sin(cam.pitch))], pad:w<400 ? 20 : 31
  });
  if(r<1){
    const opacity=.33*Math.min(1,4*(1-r));
    scene.curve(t=>polar(1,t*tau,0),fade(ice,opacity),1,96,[3,4]);
    turns(12,a=>scene.curve(t=>globe(1,a,(t-.5)*PI),fade(ice,opacity*.32),.8,48));
    scene.label(polar(1,PI-cam.yaw,0),'4 m',ice,-18,-8);
  }
  const R = scene.scale*r;
  const sheen = ctx.createRadialGradient(w/2,h/2,0,w/2,h/2,R);
  sheen.addColorStop(0,fade(color,.02));
  sheen.addColorStop(.8,fade(color,.06));
  sheen.addColorStop(1,fade(color,.23));
  ctx.beginPath();
  ctx.arc(w/2,h/2,R,0,tau);
  ctx.fillStyle=sheen;
  ctx.fill();
  ctx.strokeStyle=fade(color,.58);
  ctx.lineWidth=1;
  ctx.stroke();
  for(let i=-5; i<=5; i++) {
    scene.curve(t=>globe(r,t*tau,i*PI/12),fade(color,i ? .18 : .48),i ? .7 : 1.1);
  }
  return scene;
}

function light(scene) {
  const c=scene.c, [x,y]=scene.at(center);
  const glow=c.createRadialGradient(x,y,0,x,y,24);
  glow.addColorStop(0,'#fffbd7');
  glow.addColorStop(.18,'#ffce89d0');
  glow.addColorStop(1,'#ffae6700');
  c.fillStyle=glow;
  c.fillRect(x-24,y-24,48,48);
  c.beginPath();
  c.arc(x,y,3.2,0,tau);
  c.fillStyle=white;
  c.fill();
}

function lamp(ctx,w,h,cam,x) {
  const r=x/4;
  const s=sphere(ctx,w,h,cam,r,mint);
  turns(24,a=>s.curve(t=>globe(r,a,(t-.5)*PI),fade(mint,.19),.7,48));
  // Equal increments of z/r and the golden angle spread the illustrative
  // rays over the sphere. Counts and line brightness never set the readout.
  for(let i=0; i<96; i++){
    const z=(i+.5)/48-1;
    const p=polar(r*Math.sqrt(1-z*z),i*PI*(3-Math.sqrt(5)),r*z);
    s.line([center,p],fade(gold,.15),.8);
    const [u,v]=s.at(p);
    ctx.fillStyle=fade(ice,.86);
    ctx.beginPath();
    ctx.arc(u,v,.45+.95*r,0,tau);
    ctx.fill();
  }
  const point=globe(r,.14,.38);
  s.highlight([center,point],gold,1.7);
  light(s);
  s.point(point,mint,4);
  s.label(point,x+' m',mint,20,-18);
  s.label(center,'Lamp',gold,-22,21);
}

function collector(ctx,w,h,cam,x) {
  const r=x/4;
  const s=sphere(ctx,w,h,cam,r,ice);
  turns(16,a=>s.curve(t=>globe(r,a,(t-.5)*PI),fade(ice,.12),.8,48));
  // Directions inside a circular cone with cos(half-angle)=3/4 cover
  // (1-cos(half-angle))/2 = 1/8 of the sky. Rotate its axis in the xy plane.
  const cap=(radius,a,b)=>{
    const X=radius*cos(b), Y=radius*sin(b)*cos(a), Z=radius*sin(b)*sin(a);
    return [X*cos(.15)+Y*sin(.15),Y*cos(.15)-X*sin(.15),Z];
  };
  const rim=radius=>sample(96,t=>cap(radius,t*tau,capAngle));
  s.mesh((u,v)=>cap(r*v,u*tau,capAngle),28,6,gold,.09,.08);
  s.mesh((u,v)=>cap(r,u*tau,v*capAngle),24,7,mint,.32,.39);
  s.flush();
  turns(8,a=>s.line([center,cap(r,a,capAngle)],fade(gold,.74),1.1));
  if(x>1) s.line(rim(.25),gold,1.4,[3,3]);
  s.highlight(rim(r),mint,1.8);
  light(s);
  s.label(center,'Lamp',gold,-28,15);
  s.label(cap(r,PI/2,capAngle),'⅛ of sky',mint,22,-17);
}

function ladder(ctx,w,h,cam,n) {
  const s=new Scene(ctx,w,h,cam,{round:true,box:[1,1,1.22],pad:25});
  s.line([[0,0,-1.2],[0,0,1.2]],fade(ice,.62),1,[3,4]);
  for(let i=0;i<=3;i++){
    const {radius,tiles}=doubling(i);
    const z=.8*i-1.2, active=i===n, start=-.18-tau/(2*tiles);
    const edge=sample(128,t=>polar(1,start+t*tau,z));
    const arc=tiles===1 ? edge : sample(32,t=>polar(1,start+t*tau/tiles,z));
    s.line(edge,fade(mint,active ? .9 : .39),1,[],fade(mint,active ? .15 : .04));
    if(tiles>1) turns(tiles,a=>s.line([[0,0,z],polar(1,start+a,z)],fade(mint,active ? .6 : .22),.85));
    s.line([[0,0,z],...arc],null,0,[],fade(gold,active ? .59 : .13));
    s.highlight(arc,active ? gold : ice,active ? 2.3 : 1);
    if(active) s.point([0,0,z],gold,3.7);
    s.label(polar(1,PI-cam.yaw,z),radius+' m',active ? white : ice,-21,0);
    if(active) s.label(polar(1,-cam.yaw,z),tiles===1 ? 'All' : '1/'+tiles,gold,23,0);
  }
}

function sectors(ctx,w,h,cam,bits) {
  const {sectors:N,start,end,code}=address(bits);
  const s=sphere(ctx,w,h,cam,1,ice);
  const meridian=a=>sample(64,t=>globe(1,a,(t-.5)*PI));
  s.mesh((u,v)=>globe(1,start+u*(end-start),(v-.5)*PI),Math.max(3,48/N),24,mint,.44,.05);
  s.flush();
  if(N>1) {
    turns(N,a=>s.line(meridian(a+start),fade(ice,.47),1));
    for(const a of [start,end]) s.highlight(meridian(a),mint,1.7);
  }
  const point=globe(1,-.45,.15);
  s.point(point,gold,4.4);
  s.label(point,code || 'One region',white,36,-23);
}

export default {
  id:'math',
  title:'From light to bits',
  teaser:'How can a fading lamp teach us to count information?',
  film:[1,1],
  lab:['Try a different power law','practice.html#powers'],
  sources:[
    ['Y. Zong et al. (2018), Photometric Calibrations, §§3.1 and 3.5.4 · Testing the point-source approximation','https://nvlpubs.nist.gov/nistpubs/SpecialPublications/NIST.SP.250-95.pdf#page=26'],
    ['C. E. Shannon (1948), A Mathematical Theory of Communication, introduction and §6 · Bits and entropy','https://people.math.harvard.edu/~ctm/home/text/others/shannon/entropy/entropy.pdf#page=10']
  ],
  pages:[
    {
      title:'Where does the missing light go?',
      text:`<p>Stand one metre from a tiny lamp. A meter facing it reads <strong>16 watts per square metre</strong>. Walk back to two metres and it reads 4. At four metres it reads 1. Where did the rest go?</p>
      <p>Imagine wrapping the lamp in a transparent sphere. The same power <i>P</i> crosses every sphere. The meter reads power per unit area, called <strong>irradiance</strong> <i>E</i>. As the surface area <i>A</i> grows, each square metre gets less.</p>`,
      equation:'<i>E</i> × <i>A</i> = <i>P</i>',
      proof:`<p>Assume a steady point source shining equally in all directions in ordinary flat space. Let light travel freely, with no absorption or scattering. One watt (W) means one joule of energy every second.</p>
      <p>A sphere of radius <i>r</i> has area 4π<i>r</i>², where π ≈ 3.14. Scaling every length by two scales each tiny patch in both directions. It gets twice as wide and twice as long, so its area grows by four.</p>
      <p>At one metre, the total power is (16 W/m²) × (4π m²) = 64π W. At two metres the area is 16π m². Dividing the same power by this new area gives 4 W/m². This is the <strong>inverse-square law</strong>.</p>
      <p>These are model readings. If a real lamp fills much of your view, its different parts are at different distances. A single distance to a point can then give a poor prediction.</p>`,
      status:'Exact · ideal point source',
      legend:'The orange line joins lamp and meter. Dots sample light directions. The faint outer grid marks four metres.',
      control:distance,
      readout:r=>'At '+r+' m the meter reads '+reading(shell(r).E)+'. The total stays at 64π W.',
      draw:lamp,
      quiz:{
        ask:'Double the lamp’s power and double your distance. What happens to your reading?',
        options:['It stays the same','It halves','It falls to a quarter'],
        correct:1,
        why:['Doubling the distance spreads the light over four times the area. The extra power covers only half that increase.','Twice the power divided by four times the area gives half the reading.','A quarter would follow if the lamp stayed at its original power. Doubling that power brings you back up to half.']
      }
    },
    {
      title:'Can you catch the same bundle?',
      text:`<p>Replace the meter with a curved sheet that collects every ray inside a cone. From the lamp it covers one eighth of the sky. Keep the cone fixed and slide the sheet away.</p>
      <p>To catch all those rays the sheet must grow. Double its distance <i>r</i> and its area <i>a</i> grows fourfold. Each square metre receives a quarter as much power. Multiply the two changes and they cancel.</p>`,
      equation:'<i>E</i> × <i>a</i> = <i>P</i> / 8',
      proof:`<p>The cone picks out the same directions at every radius. Its cap covers one eighth of the sphere, so <i>a</i> = 4π<i>r</i>² / 8. The lamp shines uniformly. The cap therefore receives one eighth of 64π W, or 8π W.</p>
      <ol><li>At 1 m the cap has area π/2 m². Multiply by 16 W/m² to get 8π W.</li><li>At 2 m the area is 2π m². Multiply by 4 W/m² to get the same 8π W.</li></ol>
      <p>Holding the opening angle fixed means changing the size of the collector. An ordinary meter keeps a fixed collecting area instead, so it intercepts a smaller fraction as you move it away.</p>`,
      status:'Exact · fixed opening angle',
      legend:'The mint cap collects the orange cone of rays. The dashed orange rim marks its original size at one metre.',
      control:{...distance, label:'Distance to cap', initial:3},
      readout:r=>'The cap covers '+Number((shell(r).patch/PI).toFixed(5))+'π m² and receives '+reading(shell(r).E)+'. Together that gives 8π W.',
      draw:collector,
      quiz:{
        ask:'You move twice as far away but can only double the area of your curved collector. How much power do you keep?',
        options:['Half','All','A quarter'],
        correct:0,
        why:['Each square metre gets a quarter as much. Two times a quarter gives half.','To keep the entire bundle at twice the distance, you need four times the area.','A fixed area would catch a quarter. You have twice that area.']
      }
    },
    {
      title:'How many doublings fit in a trip?',
      text:`<p>Start at one metre and keep doubling. The distances are 1, 2, 4, 8 metres. Call the number of steps <i>n</i>. At step three the distance has grown by a factor of 2 × 2 × 2 = 2<sup>3</sup> = 8.</p>
      <p>A <strong>base-two logarithm</strong> asks the question backwards. How many doublings give a factor of eight? Write log<sub>2</sub> 8 = 3. Now watch what happens to the light with each step.</p>`,
      equation:'log<sub>2</sub>(2<sup><i>n</i></sup>) = <i>n</i>',
      proof:`<p>A logarithm counts changes of scale. Divide the distance by the starting distance before taking the logarithm, so the units cancel. Eight metres divided by one metre gives the same ratio as 800 centimetres divided by 100 centimetres.</p>
      <p>At step <i>n</i> the area grows by (2<sup><i>n</i></sup>)² = 2<sup>2<i>n</i></sup>. Now tile the sphere with patches the size of the entire starting sphere. It takes 2<sup>2<i>n</i></sup> patches. Each receives a fraction 1 / 2<sup>2<i>n</i></sup> of all the light.</p>
      <p>One doubling in distance costs two halvings in irradiance. Three doublings cost six halvings, so 16 W/m² becomes 16 / 64 = ¼ W/m². Plot the number of halvings against the number of doublings and you get a straight line with slope two.</p>`,
      status:'Exact · powers of two',
      legend:'Each disc represents all the power at one distance. Higher discs mark successive doublings. The highlighted slice is one fixed area’s share.',
      control:{label:'Distance doublings',min:0,max:3,initial:2,step:1,format:n=>n+' → '+doubling(n).radius+' m'},
      readout:n=>{
        const {tiles,E,halvings}=doubling(n);
        if(!n) return 'One patch covers the starting sphere. It receives all the power at 16 W/m².';
        return tiles+' equal patches share the power. After '+halvings+' halvings the meter reads '+reading(E)+'.';
      },
      draw:ladder,
      quiz:{
        ask:'A meter reads one sixteenth of its starting value. How many times did you double your distance?',
        options:['Once','Four times','Twice'],
        correct:2,
        why:['One doubling gives a quarter. Another quarter of that would give one sixteenth.','Sixteen means four halvings in the reading. Each distance doubling accounts for two of those.','Two doublings give four times the distance and sixteen times the area. The reading falls to one sixteenth.']
      }
    },
    {
      title:'What is a bit worth?',
      text:`<p>Let the lamp send one packet of light, a <strong>photon</strong>. An ideal shell detects it somewhere. Split the shell into two equally likely regions. Which half lit up? The answer gives one <strong>bit</strong> of information.</p>
      <p>Split every region in half again. Each extra yes or no doubles the number of addresses. For <i>N</i> equally likely addresses, the uncertainty before detection is log<sub>2</sub> <i>N</i> bits. This measure of uncertainty is called <strong>entropy</strong>.</p>`,
      equation:'<i>H</i> = log<sub>2</sub> <i>N</i>',
      proof:`<p>Assume every direction is equally probable. Longitude slices of equal width have equal area and equal probability. Number the first half of each split 0 and the second 1. With three splits, the example address 010 means first half, second half, then first half again. It identifies one of eight slices.</p>
      <p>For unequal probabilities, an outcome of probability <i>p</i> carries log<sub>2</sub>(1/<i>p</i>) bits of surprise. Shannon entropy <i>H</i> is the average surprise. Multiply each surprise by its probability and add the contributions. Impossible outcomes contribute zero.</p>
      <p>For equal chances every <i>p</i> is 1/<i>N</i>, so the average is log<sub>2</sub> <i>N</i>. This counts uncertainty about the recorded region. The detector layout determines how finely you can locate the flash. It gives no bound on the information content of space.</p>
      <p>Two possible detector outcomes can also arise in a quantum experiment. Next we ask what a list of probabilities leaves out.</p>`,
      status:'Exact · uniform outcomes',
      legend:'The dot is one example detection. The mint slice contains it. Each split adds a digit to its address, read from left to right.',
      control:{label:'Number of splits',min:0,max:5,initial:3,step:1,format:b=>b+' bit'+(b===1?'':'s')},
      readout:b=>{
        const {sectors,code}=address(b);
        return b ? sectors+' equally likely regions. The marked one has address '+code+' and probability 1/'+sectors+'.' : 'One region is certain to light up. Its address needs no digits.';
      },
      draw:sectors,
      quiz:{
        ask:'Two detectors always flash together or both stay dark, with equal chances. How many bits describe their joint record in one trial?',
        options:['Two bits','One bit','Zero bits'],
        correct:1,
        why:['Two bits would fit four equally likely records. Here the two mixed records never occur.','There are only two equally likely records. Once you know the first detector, you can infer the second.','You can predict their agreement, but you still need to learn whether they flashed.']
      }
    }
  ]
};
