import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {lessons,route} from '../site/guided.js';

const root=new URL('../site/',import.meta.url);
const home=readFileSync(new URL('index.html',root),'utf8');
// course.py builds practice.html from this standalone edition after unit tests.
const practice=readFileSync(new URL('Holography-Lab.html',root),'utf8');
const films=['foundations','holography'].map(name=>JSON.parse(readFileSync(new URL('assets/'+name+'.json',root),'utf8')).course);
test('every lesson is reachable and each step has a stable address',()=>{
  for(const [i,l] of lessons.entries()){
    assert.ok(home.includes('href="guided.html#'+l.id+'/1"'));
    assert.equal(typeof l.mount,'function');
    assert.ok(l.status && l.teaser && l.title);
    assert.deepEqual(route('#'+l.id),{i,j:0});
    for(const [j,step] of l.steps.entries()){
      assert.deepEqual(route('#'+l.id+'/'+(j+1)),{i,j});
      assert.ok(step.title && step.body);
      const q=step.challenge;
      if(!q)continue;
      assert.ok(q.prompt && q.answers.length>1 && q.answers[q.correct]);
      for(const [choice,why] of q.answers)assert.ok(choice && why);
    }
  }
  assert.deepEqual(route('#review'),{review:true});
  for(const hash of ['','#bell/0','#nope/2','#partners/555','#clock/foo','#constructor']){
    assert.equal(route(hash).j,0);
  }
});
test('primary references and film entry points are present for each lesson',()=>{
  for(const l of lessons){
    assert.ok(l.sources.length>=2);
    for(const [label,u] of l.sources)assert.ok(label && new URL(u).protocol==='https:');
    let movie=false;
    for(const [label,u] of l.links){
      const path=new URL(u,root);
      assert.ok(label,u);
      if(path.pathname.endsWith('/practice.html')){
        assert.match(path.hash,/^#[a-z]+$/);
        assert.ok(practice.includes("id:'"+path.hash.slice(1)+"'"),u);
        continue;
      }
      assert.ok(existsSync(path),u);
      if(!u.startsWith('watch.html'))continue;
      const p=path.searchParams;
      assert.equal(p.get('guided'),'1',u);
      const film=films[Number(p.get('part'))-1];
      assert.ok(film && (film.chapters[p.get('chapter')] || film.lessons[p.get('lesson')]),u);
      movie=true;
    }
    assert.ok(movie,l.id);
  }
});
