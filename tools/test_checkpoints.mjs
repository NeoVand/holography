import test from 'node:test';
import assert from 'node:assert/strict';

const modules=Object.entries({
  collapse:await import('../site/labs/collapse.js'),
  entanglement:await import('../site/labs/entanglement.js'),
  reconstruction:await import('../site/labs/reconstruction.js'),
  code:await import('../site/labs/code.js'),
  information:await import('../site/labs/information.js')
});

for(const [name,mod] of modules)test(name+' has a well-formed conceptual checkpoint',()=>{
  const item=mod.checkpoint;
  assert.deepEqual(Object.keys(item),['prompt','options','answer','explanation']);
  assert.ok(item.prompt.length>=45);
  assert.equal(item.options.length,3);
  assert.equal(new Set(item.options).size,3);
  assert.ok(Number.isInteger(item.answer) && item.answer>=0 && item.answer<item.options.length);
  assert.ok(item.explanation.length>=120);
  assert.doesNotMatch(item.explanation,/proves? (AdS\/CFT|holography)/i);
});

test('checkpoints do not collapse into one repeated answer position',()=>{
  assert.ok(new Set(modules.map(([,mod])=>mod.checkpoint.answer)).size>=2);
});
