import assert from 'node:assert/strict';
import {test} from 'node:test';

const slugs=['collapse','entanglement','reconstruction','code','information'];
const fields=['tag','title','result','method','assumptions','limits','source','sourceLabel'];

for(const slug of slugs) {
  test(slug+' explains the authority and limits of its result',async()=>{
    const mod=await import('../site/labs/'+slug+'.js');
    assert.deepEqual(Object.keys(mod.status).sort(),fields.slice().sort());
    for(const field of fields) {
      assert.equal(typeof mod.status[field],'string');
      assert.ok(mod.status[field].trim().length>=8,slug+' has a useful '+field);
    }
    assert.match(mod.status.source,/^https:\/\/doi\.org\//);
    assert.doesNotMatch(mod.status.result,/\b(proves?|confirms?) (AdS\/CFT|holography)\b/i);
    assert.match(mod.status.limits,/\b(omit|exclude|outside|does not|neither)\w*\b/i);
  });
}

test('all five labs use visibly distinct epistemic labels',async()=>{
  const labels=[];
  for(const slug of slugs)labels.push((await import('../site/labs/'+slug+'.js')).status.tag);
  assert.equal(new Set(labels).size,labels.length);
});

test('entanglement live claims distinguish a phase from a degenerate switch',async()=>{
  const {entanglementClaim}=await import('../site/labs/entanglement.js');
  assert.equal(entanglementClaim('split').tone,'semiclassical');
  assert.match(entanglementClaim('joined').text,/connected/);
  assert.deepEqual(entanglementClaim('tie').tone,'caution');
  assert.match(entanglementClaim('tie').text,/does not select a unique wedge/);
  assert.throws(()=>entanglementClaim('maybe'),RangeError);
});

test('reconstruction live claims track rank and noise authority',async()=>{
  const {reconstructionClaim}=await import('../site/labs/reconstruction.js');
  for(let frames=1;frames<6;frames++){
    const claim=reconstructionClaim(frames,0);
    assert.equal(claim.tone,'caution');
    assert.match(claim.text,new RegExp(String(42-7*frames)+' independent'));
  }
  assert.equal(reconstructionClaim(6,0).tone,'exact');
  assert.equal(reconstructionClaim(12,0).tone,'exact');
  assert.equal(reconstructionClaim(6,.5).tone,'numerical');
  assert.throws(()=>reconstructionClaim(0,0),RangeError);
});

test('information live claims separate exact averages from controlled and endpoint saddles',async()=>{
  const {informationClaim}=await import('../site/labs/information.js');
  assert.equal(informationClaim('qubits',100).tone,'exact');
  assert.match(informationClaim('qubits',50).text,/not a decoder/);
  assert.equal(informationClaim('islands',97.99).tone,'semiclassical');
  assert.equal(informationClaim('islands',98).tone,'caution');
  assert.match(informationClaim('islands',100).text,/formal extrapolation/);
  assert.throws(()=>informationClaim('diagram',50),RangeError);
});
