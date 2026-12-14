import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {shotAt} from '../site/labs/scene.js';

for(const slug of ['collapse','entanglement','reconstruction','code','information']){
  test(slug+' film maps every frame to a valid set of lab parameters',()=>{
    const shots=JSON.parse(readFileSync(new URL('./film_'+slug+'.json',import.meta.url)));
    assert.equal(shots.length,6);
    for(let i=0;i<shots.length;i++){
      const t=i*7, shot=shots[i], at=shotAt(shots,t);
      assert.equal(at.i,i);
      assert.equal(at.clock,shot.start);
      assert.deepEqual(at.params,shot.params);
      assert.deepEqual(shotAt(shots,t+6.75).params,{...shot.params,...shot.to});
      for(let frame=0;frame<7*24;frame++){
        const x=shotAt(shots,t+frame/24);
        assert.equal(x.i,i);
        assert.ok(Math.abs(x.clock-(shot.start+(shot.end-shot.start)*frame/168))<1e-10);
        for(const key of Object.keys(shot.to||{})){
          const actual=x.params[key];
          assert.ok(actual>=Math.min(shot.params[key],shot.to[key])-1e-9);
          assert.ok(actual<=Math.max(shot.params[key],shot.to[key])+1e-9);
          if(shot.ints?.includes(key))assert.ok(Number.isInteger(actual));
        }
      }
    }
    assert.deepEqual(shotAt(shots,42),shotAt(shots,42-1/24));
  });
}
