import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {pages,routes,experiments,chapterKey} from '../site/atlas-data.js';

const window={};
runInNewContext(readFileSync(new URL('../site/assets/catalog.js',import.meta.url),'utf8'),{window});
const chapters=window.CATALOG.flatMap(part=>part.chapters.map(ch=>chapterKey(part.part,ch.id)));
const rows=routes.flatMap(route=>route.rows);

test('Every film chapter has exactly one place in the atlas',()=>{
  assert.equal(routes.length,6);
  assert.equal(new Set(routes.map(r=>r.id)).size,routes.length);
  const keys=rows.map(([part,id])=>chapterKey(part,id));
  assert.equal(keys.length,chapters.length);
  assert.equal(new Set(keys).size,chapters.length);
  assert.deepEqual(keys.sort(),Array.from(chapters).sort());
  for(const [, , demos,note] of rows){
    assert.ok(note.length>20);
    assert.ok(Array.isArray(demos));
    for(const demo of demos)assert.ok(Object.hasOwn(experiments,demo),demo);
  }
  assert.ok(rows.some(row=>row[2].length===0),'coverage gaps must remain visible');
});

test('Practice exercises, the thermal interval and companion labs are discoverable',()=>{
  assert.equal(Object.keys(experiments).length,29);
  assert.deepEqual([...new Set(rows.flatMap(row=>row[2]))].sort(),Object.keys(experiments).sort());
  const practice=readFileSync(new URL('../site/Holography-Lab.html',import.meta.url),'utf8');
  const practiceIds=new Set([...practice.matchAll(/\bid:'([^']+)',name:/g)].map(match=>match[1]));
  for(const [name,[label,href]] of Object.entries(experiments)){
    assert.ok(label.length>3);
    if(href.startsWith('Holography-Lab.html#'))assert.ok(practiceIds.has(href.split('#')[1]),name);
    else assert.ok(href==='branes.html'||href==='cardy.html'||href==='#thermal-interval'||href==='orbits/'||/^labs\/\?lab=(collapse|entanglement|reconstruction|code|information)$/.test(href),href);
  }
});

import {depth,excess} from '../site/thermal.js';

test('Book links match the player for both films',()=>{
  for(const [part,name] of [[1,'foundations'],[2,'holography']]){
    const {course}=JSON.parse(readFileSync(new URL('../site/assets/'+name+'.json',import.meta.url),'utf8'));
    assert.deepEqual(pages[part],course.chapters.map(ch=>ch.page));
  }
});

test('Planar BTZ geodesic and thermal entropy across every slider setting',()=>{
  let last=0;
  for(let i=10;i<=250;i++){
    const u=i/100;
    assert.equal(depth(u,-u),0);
    assert.equal(depth(u,u),0);
    assert.ok(Math.abs(depth(u)-Math.tanh(u))<1e-13);
    assert.ok(depth(u)<1 && depth(u)>depth(u,u/2));
    assert.ok(excess(u)>last);
    last=excess(u);
    // Compare to two separately regulated interval entropies at z_h = 1.
    for(const cutoff of [1e-5,1e-7]){
      const hot=Math.log(2*Math.sinh(u)/cutoff)/3;
      const vacuum=Math.log(2*u/cutoff)/3;
      assert.ok(Math.abs(hot-vacuum-last)<1e-13);
    }
  }
  assert.equal(excess(0),0);
  assert.ok(Math.abs(excess(.001)*18e6-1)<1e-6);
  assert.ok(depth(1.47)<.9 && depth(1.48)>.9);
});
