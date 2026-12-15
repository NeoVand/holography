import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {chapters, leaves, locate, tick, decode} from '../site/book/catalog.js';
import {experiments, pages, routes} from '../site/atlas-data.js';

test('The playable path connects all six labs, both films and the original book', () => {
  const home = readFileSync(new URL('../site/index.html', import.meta.url),'utf8');
  assert.deepEqual(chapters.map(c=>c.id),routes.map(r=>r.id));
  assert.equal(chapters.length,6);
  assert.equal(new Set(leaves.map(l=>l.id)).size,24);
  const links=new Set();
  for (const c of chapters) {
    const [part, ch]=c.film;
    assert.ok(pages[part][ch]>0);
    assert.equal(c.pages.length,4);
    assert.ok(home.includes('href="book.html#'+c.id+'/1"'));
    assert.ok(home.includes('<h3>'+c.title+'</h3>'));
    assert.ok(c.sources.length>=2);
    for (const [label,url] of c.sources) {
      assert.ok(label.length>12);
      assert.equal(new URL(url).protocol,'https:');
    }
    for (const page of c.pages) {
      const [name,path]=page.lab||c.lab;
      assert.ok(name.length>5);
      links.add(path);
    }
  }
  for (const key of ['orbit','collapse','entanglement','reconstruction','code','information'])
    assert.ok(links.has(experiments[key][1]),key);
  const player=readFileSync(new URL('../site/player.js',import.meta.url),'utf8');
  const readings=[...player.matchAll(/\d+:\['([a-z]+\/\d+)'/g)];
  assert.ok(readings.length>=15);
  for (const [,path] of readings) assert.ok(leaves.some(l=>l.id==='#'+path),path);
});

test('Every question has feedback and every slider setting survives sharing and storage', () => {
  for (const leaf of leaves) {
    const {id,page}=leaf;
    assert.equal(locate(id).leaf,leaf);
    assert.equal(locate('',id).leaf,leaf);
    assert.equal(typeof page.draw,'function');
    for (const key of ['text','title','equation','proof','status','legend']) assert.ok(page[key],id+' '+key);
    const {control,quiz}=page;
    assert.ok(quiz.ask);
    assert.ok(quiz.options[quiz.correct]);
    assert.equal(new Set(quiz.options).size,quiz.options.length);
    assert.equal(quiz.options.length,quiz.why.length);
    assert.ok(quiz.why.every(reason=>reason.length>10));
    const {min,max,step,initial}=control;
    assert.ok(step>0 && max>min);
    assert.equal(tick(control,initial),initial);
    assert.equal(tick(control,min-1),min);
    assert.equal(tick(control,max+1),max);
    const count=Math.round((max-min)/step);
    for(let i=0;i<=count;i++){
      const x=tick(control,min+i*step);
      const value=control.format(x), reading=page.readout(x);
      assert.ok(String(value).length && reading.length>10,id);
      assert.doesNotMatch(value+' '+reading,/undefined|Infinity|NaN|<[a-z]+>/,id);
      assert.equal(locate(id+'?x='+x).value,x);
      const setting={x,choice:quiz.correct};
      assert.deepEqual(decode(page,JSON.stringify(setting)),setting);
    }
  }
});

test('Invalid links, stale indices and damaged local answers have safe defaults', () => {
  assert.equal(locate('#geometry').leaf.id,'#geometry/1');
  assert.equal(locate('#geometry/5?x=3').leaf.id,'#math/1');
  assert.equal(locate('#other?x=4').value,undefined);
  for(const value of ['','%20','bad','Infinity','NaN']) assert.equal(locate('#math/1?x='+value).value,undefined);
  assert.equal(locate('#math/1?x=1.19').value,1.25);
  const {page}=leaves[0];
  for(const data of ['{','null','{"choice":-1}','{"x":"3","choice":"0"}','{"choice":500}'])
    assert.deepEqual(decode(page,data),{x:page.control.initial,choice:null});
});
