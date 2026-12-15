import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {promptFor}=require('../site/study.js');

// The player can hold on an explanation only if its captions finish while
// that step is still on screen. Check every transition in both original films.
for(const film of ['foundations','holography']){
  test(film+' has a silent pause window after every explanation',()=>{
    const url=new URL('../site/assets/'+film+'.json',import.meta.url);
    const {course:{lessons,fps,frames},cues}=JSON.parse(readFileSync(url,'utf8'));
    let cursor=0,previousEnd=0;
    for(const [i,lesson] of lessons.entries()){
      assert.equal(lesson.start,lesson.steps[0].at);
      for(const [j,step] of lesson.steps.entries()){
        const label=film+' lesson '+i+', step '+(j+1);
        const end=lesson.steps[j+1]?.at ?? lesson.end;
        assert.ok(step.at>=previousEnd && step.at<end && end<=frames,label);
        const first=cursor;
        while(cursor<cues.length && cues[cursor][0]<end/fps){
          const [start,finish,text]=cues[cursor++];
          assert.ok(start>=step.at/fps && finish>start && text.trim(),label);
          // The scheduled hold follows the last caption by 100 ms. Leave
          // another 150 ms for a media-clock sample, including at 2× speed.
          assert.ok(finish+.25<=end/fps,label+' overlaps the transition');
        }
        assert.ok(cursor>first,label+' needs a transcript');
        previousEnd=end;
      }
    }
    assert.equal(cursor,cues.length,'Each caption belongs to precisely one step');
  });
}

test('guided study prompts ask for prediction, reasoning and claim boundaries',()=>{
  assert.match(promptFor({head:'A pair of sensors',latex:'r=1\\longrightarrow2'},0),/^Prediction/);
  assert.match(promptFor({head:'Scale the volume',latex:'V\\to8V'},1),/^Change check/);
  assert.match(promptFor({head:'Read the mass',latex:'m^2L^2=\\Delta(\\Delta-3)'},1),/^Equation check/);
  assert.match(promptFor({head:'Infer a mass',latex:'m^2L^2=-2'},2),/^Claim check/);
  assert.throws(()=>promptFor({head:'',latex:'x'},0),/Invalid study step/);
});

for(const film of ['foundations','holography']){
  test(film+' gives every explanation a concise retrieval prompt',()=>{
    const url=new URL('../site/assets/'+film+'.json',import.meta.url);
    const {course:{lessons}}=JSON.parse(readFileSync(url,'utf8'));
    for(const [i,lesson] of lessons.entries())for(const [j,step] of lesson.steps.entries()){
      const prompt=promptFor(step,j);
      assert.ok(prompt.length>=55&&prompt.length<=180,film+' '+i+'/'+j+' '+prompt);
      assert.doesNotMatch(prompt,/[<>]/);
      if(j!==1)assert.ok(prompt.includes(step.head));
    }
  });
}

import {locate} from '../site/book/catalog.js';
import {correlation, inferDimension, massSquared, radialProfile} from '../site/book/dictionary.js';
import {filmChecks, sensorChecks, guidedFilm, workedStep} from '../site/film-checks.js';
import {pageBits, islandInterval, readSettings} from '../site/labs/information.js';
import {intervals, parseIntervals} from '../site/labs/entanglement.js';
import {solve} from '../site/labs/collapse.js';

test('worked pauses align with both film manifests and lead back to all six labs',()=>{
  const films=['foundations','holography'].map(name=>
    JSON.parse(readFileSync(new URL('../site/assets/'+name+'.json',import.meta.url),'utf8')).course);
  const seen=new Set(),labs=new Set();
  for(const item of filmChecks){
    const {part,lesson,title,lab,steps}=item;
    const address=guidedFilm(item);
    assert.ok(!seen.has(address));
    seen.add(address);
    assert.equal(address,'watch.html?part='+part+'&lesson='+lesson+'&guided=1');
    const scene=films[part-1].lessons[lesson];
    assert.equal(scene.title,title);
    assert.equal(steps.length,scene.steps.length);
    for(const j of scene.steps.keys()){
      const {question,answer,href}=workedStep(part,lesson,j);
      assert.match(question,/\?$/);
      assert.ok(answer.length>70 && answer.length<340);
      const url=new URL(href,'https://example.org/course/');
      if(!lab){
        assert.ok(sensorChecks.includes(item));
        assert.equal(url.pathname,'/course/book.html');
        const {leaf,value}=locate(url.hash);
        assert.equal(leaf.id,url.hash.split('?')[0]);
        assert.equal(value,Number(url.hash.split('?x=')[1]));
        continue;
      }
      assert.equal(url.pathname,'/course/'+(lab==='orbit'?'orbits/':'labs/'));
      if(lab!=='orbit')assert.equal(url.searchParams.get('lab'),lab);
    }
    if(lab)labs.add(lab);
  }
  assert.deepEqual(labs,new Set(['orbit','collapse','entanglement','reconstruction','code','information']));
  assert.equal(workedStep(1,0,0),null);
  assert.equal(workedStep(1,89,0),null);
});

test('film examples reproduce their stated limits and numerical values in the lab models',()=>{
  const params=(part,i)=>new URL(workedStep(part,i,2).href,'https://example.org/').searchParams;
  const ray=params(1,103);
  assert.equal(solve(+ray.get('mass'),+ray.get('emit')).outcome,'critical');
  const cuts=intervals(parseIntervals(params(2,89)));
  assert.equal(cuts.phase,'tie');
  const {qubits,emitted,model}=readSettings(params(2,110));
  assert.deepEqual([model,qubits,emitted],['qubits',12,6]);
  assert.ok(workedStep(2,110,1).answer.includes(pageBits(qubits,emitted).toFixed(3)));
  const {at,start}=readSettings(params(2,113));
  const result=islandInterval(start/100,at/100);
  assert.equal(result.winners.length,2);
  assert.ok(workedStep(2,113,1).answer.includes(result.turn.toFixed(3)));
});

test('the sensor sequence reproduces both scaling choices at one bulk mass',()=>{
  assert.deepEqual(sensorChecks.map(item=>item.lesson),[145,146,147,148,149,150]);
  const slow=inferDimension(16,4),fast=inferDimension(16,1);
  assert.deepEqual([slow,fast],[1,2]);
  assert.equal(correlation(4,fast),1/16);
  assert.match(workedStep(1,146,2).answer,/G\(4\) = 1\/16/);
  assert.equal(radialProfile(.5,fast),.25);
  assert.equal(massSquared(slow),-2);
  assert.equal(massSquared(fast),-2);
  assert.equal(massSquared(fast)-massSquared(1.5),.25);
  const {answer,href}=workedStep(1,150,2);
  const {value:r}=locate(new URL(href,'https://example.org/').hash);
  assert.equal(r,3);
  for(const delta of [slow,fast]){
    const denominator=Math.round(16/correlation(r,delta));
    assert.ok(answer.includes('Δ = '+delta+', G(3) = 16/'+denominator));
  }
});
