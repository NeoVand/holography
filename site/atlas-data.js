// Each film chapter lives in exactly one learning route. A linked experiment
// demonstrates a particular idea in that chapter, not the entire chapter.
export const experiments = Object.freeze({
  powers: ['Powers and logs', 'Holography-Lab.html#powers'],
  tangent: ['Tangent and Taylor', 'Holography-Lab.html#tangent'],
  phase: ['Complex phases', 'Holography-Lab.html#phase'],
  modes: ['Standing waves', 'Holography-Lab.html#modes'],
  action: ['Stationary action', 'Holography-Lab.html#action'],
  thermal: ['Thermal odds', 'Holography-Lab.html#thermal'],
  interference: ['Quantum interference', 'Holography-Lab.html#interference'],
  trace: ['Partial trace', 'Holography-Lab.html#trace'],
  cones: ['Light cones', 'Holography-Lab.html#cones'],
  gravity: ['Gravitational clocks', 'Holography-Lab.html#gravity'],
  quanta: ['Field quanta', 'Holography-Lab.html#quanta'],
  gaussian: ['Gaussian sources', 'Holography-Lab.html#gaussian'],
  gauge: ['Loop phases', 'Holography-Lab.html#gauge'],
  scale: ['Changing scale', 'Holography-Lab.html#scale'],
  geometry: ['Geodesics', 'Holography-Lab.html#geometry'],
  couplings: ['Couplings', 'Holography-Lab.html#couplings'],
  dimensions: ['Dimensions', 'Holography-Lab.html#dimensions'],
  waves: ['Bulk waves', 'Holography-Lab.html#waves'],
  intervals: ['Intervals', 'Holography-Lab.html#intervals'],
  page: ['Page curve', 'Holography-Lab.html#page'],
  btz: ['Thermal interval', '#thermal-interval'],
  branes: ['String endpoints', 'branes.html'],
  cardy: ['Counting states', 'cardy.html'],
  orbit: ['Orbit lab', 'orbits/'],
  collapse: ['Collapse lab', 'labs/?lab=collapse'],
  entanglement: ['Entanglement wedge', 'labs/?lab=entanglement'],
  reconstruction: ['Reconstruction lab', 'labs/?lab=reconstruction'],
  code: ['Error correction lab', 'labs/?lab=code'],
  information: ['Information lab', 'labs/?lab=information']
});

// A row: [film part, chapter ID, demonstrations, precise relationship].
// No demonstration means the film/text still carries that topic.
export const routes = [
  {id:'math', title:'The language of change', question:'How do we turn a measurement into a mathematical law?',
    description:'Start here with no physics background. Build a vocabulary for scale, motion and information before asking a question about gravity.',
    color:'mint', rows:[
      [1,0,['orbit'],'Place two sensors on the rim. Could two different orbits give the same readings?'],
      [1,1,['powers'],'Double the distance. For an inverse square law, how much signal remains?'],
      [1,2,['tangent'],'Halve the step. Compare the errors with and without the curvature term.'],
      [1,3,['phase'],'Rotate by 90° twice. What changed while the arrow kept its length?'],
      [1,4,['modes'],'Run the clock for one string mode. Which points stay fixed throughout?'],
      [1,5,['action'],'Bend the path in opposite directions. Compare the two changes in action.']
    ]},
  {id:'quantum', title:'Quantum information', question:'How can a whole state be known while its parts look random?',
    description:'Learn amplitudes, measurement and density matrices. These ideas are the language of quantum fields, entropy and recovery.',
    color:'violet', rows:[
      [1,6,['thermal'],'Can enough excited states outweigh the energy penalty?'],
      [1,7,['interference'],'Keep the original odds fixed. Change the phase and measure in a new basis.'],
      [1,8,['quanta'],'Remove the last quantum. How much energy remains?'],
      [1,9,['trace'],'Change the phase of a Bell pair. Can one observer detect it alone?'],
      [1,13,['quanta','modes'],'Match a standing wave to one energy ladder in a free field.']
    ]},
  {id:'geometry', title:'Spacetime and gravity', question:'What does gravity do to clocks, light and paths?',
    description:'Follow the causal structure first, then see why the conformal boundary of anti-de Sitter space is special.',
    color:'peach', rows:[
      [1,10,['cones'],'Move the second event outside the light cone. Could a signal connect the events?'],
      [1,11,['gravity'],'Compare a stationary clock near a black hole with a distant clock.'],
      [1,12,['collapse'],'Trace a light ray back from the horizon to the region before the shell arrives.'],
      [2,3,['geometry','orbit'],'Compare a shortest path on a time slice with the history of a moving mass.']
    ]},
  {id:'dictionary', title:'The two descriptions', question:'How can a boundary theory encode a gravitational bulk?',
    description:'Connect sources, symmetry, scale and the holographic dictionary. The numerical orbit experiment makes a small, precise part of that dictionary tangible.',
    color:'mint', rows:[
      [1,14,['gaussian'],'Watch a source shift the mean of a Gaussian. This simple integral models one step in field theory.'],
      [1,15,['gauge'],'Change the phase convention at one corner. What happens around the full loop?'],
      [1,16,['scale'],'Which small perturbations grow as you zoom out?'],
      [1,17,['branes'],'Count the choices for the two ends of an oriented string on a stack of N branes. Why N²?'],
      [1,18,['orbit'],'Try to infer a bulk parameter from the stress signal. How much of the state does that leave unknown?'],
      [2,0,['orbit'],'Compare two detector readings before looking at the bulk.'],
      [2,2,[],'What would an entropy bound tell you about the number of distinguishable states?'],
      [2,4,['dimensions','scale'],'Compare the scaling dimension of a field with the effect of a perturbation at long distances.'],
      [2,5,['branes','couplings'],'Hold the stretched mass fixed as the string scale shrinks. Then compare curvature and splitting corrections.'],
      [2,6,['dimensions','waves','reconstruction'],'Compare the mass bound, radial decay of ripples and reconstruction from a finite set of modes.'],
      [2,7,['scale','waves'],'Compare two ripple wavelengths at the same depth. Which survives better?'],
      [2,8,[],'Identify one quantity that both sides predict independently.'],
      [2,18,['orbit','reconstruction'],'Compare what you can recover from boundary stress with what requires scalar field data.']
    ]},
  {id:'emergence', title:'Geometry from information', question:'When does access to information become access to space?',
    description:'Follow entanglement to extremal curves, then ask what parts of the bulk can be recovered and how redundancy can protect quantum data.',
    color:'violet', rows:[
      [2,11,['intervals','entanglement'],'Shrink the gap. Does the shortest pair of curves switch before the intervals touch?'],
      [2,12,['reconstruction','code'],'Compare finite free-field reconstruction with recovery after losing one of three qutrits.'],
      [2,17,['btz'],'How deep does the curve go when you double the interval length at fixed temperature?']
    ]},
  {id:'blackholes', title:'Black holes and the frontier', question:'Can information be lost when a black hole disappears?',
    description:'Separate thermodynamic entropy, quantum entropy, semiclassical saddles and open questions. No curve alone is a proof of microscopic recovery.',
    color:'peach', rows:[
      [2,1,['thermal'],'Explore how counting states changes thermal odds, then ask what the horizon area counts.'],
      [2,9,['collapse'],'Locate the horizon in classical collapse. The film adds the connection to fluid flow.'],
      [2,10,['cardy'],'Find the minimum for a large horizon. Does the argument still work for a small one?'],
      [2,13,['page','information'],'Compare the finite random-state average with a separate evaporation model.'],
      [2,14,['information'],'Compare two generalized entropies. The model takes their minimum and leaves the replica derivation to the film.'],
      [2,15,[],'How would you distinguish fast scrambling from a signal traveling faster than light?'],
      [2,16,[],'Which proposed tests could rule out a simple gravitational description?'],
      [2,19,[],'Pick one claim and locate the assumptions in the original paper.']
    ]}
];

export function chapterKey(part, chapter){return `${part}:${chapter}`}

// Textbook destinations from the two player manifests, checked by test_atlas.
export const pages = {1:[3,5,11,18,25,32,39,47,54,62,70,76,83,91,98,105,112,120,126],
  2:[144,146,151,156,160,164,174,185,188,194,200,204,212,220,225,232,236,242,246,249]};
