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
