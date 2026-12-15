import test from 'node:test';
import {strict as assert} from 'node:assert';
import {canonicalViewURL,recordMarkdown} from '../site/record.js';

const sample={
  title:'Entanglement geometry',
  question:'Which extremal surface wins?',
  url:'https://neovand.github.io/holography/labs/?z=two&lab=entanglement&a=one#workbench',
  claim:{tag:'Exact classical RT comparison',text:'The disconnected pairing is minimal.'},
  status:{
    result:'Both candidate lengths are calculated.',
    method:'Closed-form geodesic lengths are compared.',
    assumptions:'Static AdS₃ vacuum and the classical Ryu–Takayanagi limit.',
    limits:'This does not calculate finite-c corrections.'
  },
  sources:[{label:'Ryu and Takayanagi (2006)',url:'https://doi.org/10.1103/PhysRevLett.96.181602'}]
};

test('canonical view URLs sort parameters and retain the anchor',()=>{
  assert.equal(canonicalViewURL(sample.url),
    'https://neovand.github.io/holography/labs/?a=one&lab=entanglement&z=two#workbench');
});

test('lab records bind reproduction data to the claim boundary and source',()=>{
  const record=recordMarkdown(sample);
  assert.match(record,/^# Entanglement geometry — lab record/m);
  assert.match(record,/\?a=one&lab=entanglement&z=two#workbench/);
  assert.match(record,/\| `lab` \| `entanglement` \|/);
  assert.match(record,/\*\*Exact classical RT comparison\.\*\*/);
  assert.match(record,/\*\*Assumptions\.\*\* Static AdS₃ vacuum/);
  assert.match(record,/Ryu and Takayanagi \(2006\).*doi\.org/);
  assert.match(record,/not experimental evidence or a proof/);
});

test('records reject missing claim boundaries and non-HTTPS citations',()=>{
  assert.throws(()=>recordMarkdown({...sample,claim:{tag:'',text:'Result'}}),/Incomplete/);
  assert.throws(()=>recordMarkdown({...sample,sources:[{label:'Source',url:'http://example.test'}]}),/Invalid/);
  assert.throws(()=>recordMarkdown({...sample,sources:[]}),/primary source/);
});

test('record prose is flattened so injected newlines cannot break the structure',()=>{
  const record=recordMarkdown({...sample,title:'Entanglement\ngeometry',claim:{tag:'Exact',text:'Line one\nline two'}});
  assert.match(record,/^# Entanglement geometry — lab record/m);
  assert.match(record,/\*\*Exact\.\*\* Line one line two/);
});
