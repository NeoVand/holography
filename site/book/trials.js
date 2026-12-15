import {transfer} from './transfer.js';

// The gallery and course search share the same launch settings. Use the
// book's links where possible so readers can return to the worked example.
export const trials = {
  orbit: {
    title:'One mass, two peaks',
    href:'orbits/?mode=single&a=0.45&b=0.45&d=0.2&t='+Math.PI/2+'#lab',
    keywords:'radial orbit single particle boundary energy center centre inverse'
  },
  collapse: {
    title:'Follow the critical flash',
    href:'labs/?lab=collapse&mass=1&emit=0&view=cylinder&clock=0',
    keywords:'light ray escape threshold mass mu horizon shell BTZ'
  },
  entanglement: {
    title:'Break a tie between cuts',
    href:transfer('#emergence/4',90).href,
    keywords:'equal gaps arcs wedge transition RT cross ratio Ryu Takayanagi'
  },
  reconstruction: {
    title:'Two waves, one snapshot',
    href:transfer('#dictionary/3',3).href,
    keywords:'standing waves fundamental overtone radial node massless scalar rim HKLL delta AdS3'
  },
  code: {
    title:'Test an entangled pair',
    href:transfer('#quantum/4',50).href,
    keywords:'partner test phase fault Z reference qutrit joint entanglement fidelity digit match'
  },
  information: {
    title:'Locate the Page time',
    href:transfer('#blackholes/4',10).href,
    keywords:'Page time islands horizon area lifetime one third evaporation entropy radiation'
  }
};
