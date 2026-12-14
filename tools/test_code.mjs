import test from "node:test";
import assert from "node:assert/strict";
import {
  settings, prepare, encode, reduce, permutation, decode, inspect
} from "../site/labs/code.js";

const D = [0,1,2];
const pairs = [[0,1],[1,2],[2,0]];
const letters = indices => indices.map(i=>"ABC"[i]).sort().join("");
const basis = s => D.map(i=>[Number(s===i),0]);

function near(actual,expected,tolerance=2e-13) {
  assert.ok(Number.isFinite(actual) && Math.abs(actual-expected) < tolerance,
            "Expected "+expected+" and saw "+actual);
}
function complex(actual,[x,y]) {near(actual[0],x);near(actual[1],y);}
const read=url=>settings(new URLSearchParams(url));

test("Each input is mapped to three distinct orthonormal code components",()=>{
  const all=encode(prepare(read("p0=100&p1=100&f1=0&f2=0")));
  assert.deepEqual(all.map(term=>term.digits.join("")),
                   ["000","111","222","012","120","201","021","102","210"]);
  for(const term of all) complex(term.amplitude,[1/3,0]);
  for(const i of D) for(const j of D) {
    // Trace out all three shares from |i_L><j_L| to get their inner product.
    complex(reduce(encode(basis(i)),[],encode(basis(j)))[0][0],[Number(i===j),0]);
  }
});

test("Each ordered pair's decoder permutes all nine states, restoring the label and the discarded digit",()=>{
  const words=encode(basis(1));
  for(const [x,y] of pairs) {
    const seen=new Set();
    for(const {i,digits} of words) {
      const result=permutation(digits[x],digits[y]);
      assert.deepEqual(result,[i,digits[3-x-y]]);
      seen.add(result.join(""));
    }
    assert.equal(seen.size,9);
  }
});

test("The recovered channel is the identity on every matrix unit, including coherences",()=>{
  // By linearity, this verifies even a message entangled with a reference.
  for(const [x,y] of pairs) for(const i of D) for(const j of D) {
    const reduced=reduce(encode(basis(i)),[x,y],encode(basis(j)));
    const output=decode(reduced);
    for(const a of D) for(const b of D) {
      complex(output[a][b],[Number(a===i && b===j),0]);
    }
  }
});

test("Every one-share channel is completely depolarizing, including for phase information",()=>{
  for(const k of D) for(const i of D) for(const j of D) {
    const reduced=reduce(encode(basis(i)),[k],encode(basis(j)));
    for(const a of D) for(const b of D) {
      complex(reduced[a][b],[Number(i===j && a===b)/3,0]);
    }
  }
});

test("Changing only phases flips the plus test with any pair and leaves every single share unchanged",()=>{
  const aligned=prepare(read("p0=100&p1=100&f1=0&f2=0"));
  const twisted=prepare(read("p0=100&p1=100&f1=120&f2=-120"));
  for(const kept of ["AB","BC","AC","ABC"]) {
    const a=inspect(aligned,kept),b=inspect(twisted,kept);
    near(a.plus,1); near(b.plus,0);
    near(a.fidelity,1); near(b.fidelity,1);
    for(const i of D) {
      near(a.out[i][i][0],1/3); near(b.out[i][i][0],1/3);
    }
    // Check the orientation as well as the magnitude of an arrow.
    complex(b.out[1][0],[-1/6,Math.sqrt(3)/6]);
  }
  for (const kept of "ABC") for(const state of [aligned,twisted]) {
    const result=inspect(state,kept);
    near(result.fidelity,1/3);near(result.plus,1/3);
  }
  const empty=inspect(twisted,"");
  assert.equal(empty.plus,null);assert.equal(empty.fidelity,null);assert.equal(empty.out,null);
});

test("Default example, degenerate probabilities, and independently generated complex states",()=>{
  const example=inspect(prepare(read("")),"AB");
  near(example.words[0].amplitude[0],Math.sqrt(1/6));
  complex(example.words[3].amplitude,[1/6,Math.sqrt(3)/6]);
  near(example.words[6].amplitude[0],Math.cos(-105*Math.PI/180)/Math.sqrt(18));
  for(let n=0;n<90;n++) {
    const p0=n%3===1 ? 0 : (n*47)%301;
    const p1=n%5===2 ? 300-p0 : (n*107)%(301-p0);
    const state=prepare({p0,p1,f1:n*27%361-180,f2:n*101%361-180});
    const [u,v]=state.reduce(([a,b],[x,y])=>[a+x,b+y],[0,0]);
    for(const pair of pairs) {
      const recovered=inspect(state,letters(pair));
      assert.deepEqual(recovered.pair,pair);
      near(recovered.fidelity,1);
      near(recovered.plus,(u*u+v*v)/3);
    }
    const last=inspect(state,"B");
    near(last.plus,1/3);near(last.fidelity,1/3);
  }
});

test("Copy-link parsing validates the share pattern and keeps the state normalized",()=>{
  assert.deepEqual(read("kept=none&p0=-123&p1=399&f1=1000&f2=-333"),
                   {kept:"",p0:0,p1:300,f1:180,f2:-180});
  const almost=read("kept=AC&p0=299.6&p1=200&f1=0.6&f2=-1.9");
  assert.deepEqual(almost,{kept:"AC",p0:300,p1:0,f1:1,f2:-2});
  assert.deepEqual(read("kept=%3Cscript%3E&p0=Infinity&p1=NaN&f1=wrong&f2="),read(""));
  for(const kept of ["none","A","B","C","AB","BC","AC","ABC"]) {
    assert.equal(read("kept="+kept).kept,kept==="none"?"":kept);
  }
});

test("All three pair-supported phase operations agree inside the code and can differ outside it",()=>{
  function factors(digits) {
    return pairs.map(([a,b])=>Math.cos(2*Math.PI*(digits[b]-digits[a])/3));
  }
  for(const {i,digits} of encode(basis(0))) {
    for(const factor of factors(digits)) near(factor,Math.cos(2*Math.PI*i/3));
  }
  const [x,y]=factors([0,0,1]);
  near(x,1);near(y,-.5);
});
