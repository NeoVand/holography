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
