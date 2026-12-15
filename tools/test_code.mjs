import test from "node:test";
import assert from "node:assert/strict";
import {
  settings, prepare, encode, phaseFault, reduce, permutation, decode, inspect, codeClaim, codeWorkings, partnerTrial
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

test('Partner trial agrees with the analytic phase rotation or replacement channel',()=>{
  for(const [p0,p1] of [[150,150],[300,0],[0,0],[0,300],[100,100],[22,181],[59,0]]) {
    const p=[p0,p1,300-p0-p1].map(x=>x/300);
    const squares=p.reduce((s,x)=>s+x*x,0);
    // |p0 + ω p1 + ω² p2|², also valid for the conjugate rotation.
    const rotated=(3*squares-1)/2;
    for(const kept of ['','A','B','C','AB','BC','AC','ABC']) for(const fault of ['none','A','B','C']) {
      const result=partnerTrial({p0,p1,f1:83,f2:-139,kept,fault});
      if(!kept){
        assert.equal(result.match,null);
        assert.equal(result.fidelity,null);
      }else if(kept.length===1){
        near(result.match,1/3);
        near(result.fidelity,squares/3);
      }else{
        const used=kept==='ABC'?'AB':kept;
        near(result.match,1);
        near(result.fidelity,used.includes(fault)?rotated:1);
      }
    }
  }
});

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

test("A phase fault is harmless only when its physical share is erased",()=>{
  const equal=prepare(read("p0=100&p1=100&f1=0&f2=0"));
  for(const [a,b] of pairs){
    const kept=letters([a,b]),lost=3-a-b;
    const clean=inspect(equal,kept);
    const discarded=inspect(equal,kept,"ABC"[lost]);
    near(discarded.fidelity,1);near(discarded.plus,1);
    for(const i of D)for(const j of D)complex(discarded.out[i][j],clean.out[i][j]);
    for(const used of [a,b]){
      const corrupted=inspect(equal,kept,"ABC"[used]);
      near(corrupted.fidelity,0);near(corrupted.plus,0);
    }
  }
});

test("Local phase faults preserve the no-information result of every single share",()=>{
  const state=prepare(read("p0=73&p1=121&f1=37&f2=-91"));
  for(const kept of "ABC")for(const fault of "ABC"){
    const result=inspect(state,kept,fault);
    near(result.fidelity,1/3);near(result.plus,1/3);
  }
  const clean=encode(state),faulted=phaseFault(clean,0);
  faulted.forEach((word,i)=>near(Math.hypot(...word.amplitude),Math.hypot(...clean[i].amplitude)));
  assert.throws(()=>phaseFault(clean,3),RangeError);
});

test("Live code claims distinguish erasure recovery from unsupported corruption",()=>{
  assert.equal(codeClaim("AB").tone,"toy");
  assert.equal(codeClaim("AB","C").tone,"exact");
  assert.match(codeClaim("AB","C").text,/exactly unchanged/);
  assert.equal(codeClaim("AB","A").tone,"caution");
  assert.match(codeClaim("AB","A").text,/not guaranteed/);
  assert.equal(codeClaim("A","A").tag,"Exact no-information result");
  assert.throws(()=>codeClaim("AX","none"),RangeError);
  assert.match(codeClaim("ABC").text,/share C remains unused/);
  assert.doesNotMatch(codeClaim("ABC").text,/erased/);
  assert.equal(codeClaim("ABC","C").tag,"Fault outside the decoder");
  assert.match(codeClaim("ABC","C").text,/ignores faulty share C/);
});

test("The channel audit separates whole-code identities from a current-state calculation",()=>{
  const equal={...read("p0=100&p1=100&f1=0&f2=0")};
  for(const kept of ["AB","BC","AC","ABC"]){
    const clean=codeWorkings({...equal,kept});
    near(clean.trace,1);near(clean.purity,1);near(clean.deviation,0);
    assert.equal(clean.logicalDimension,3);assert.equal(clean.physicalDimension,27);
    assert.equal(clean.codeDimension,3);assert.equal(clean.supportSlots,9);
    assert.match(clean.scope,/Exact channel identity for every logical density matrix/);
    assert.match(clean.theorem,/= id₃$/);
  }
  for(const kept of "ABC")for(const fault of ["none","A","B","C"]){
    const one=codeWorkings({...equal,kept,fault});
    near(one.trace,1);near(one.purity,1/3);near(one.deviation,0);
    assert.match(one.scope,/completely depolarizing channel for every logical density matrix/);
    assert.match(one.theorem,/I₃\/3 for every logical ρ/);
  }
  const discarded=codeWorkings({...equal,kept:"AB",fault:"C"});
  near(discarded.deviation,0);assert.match(discarded.theorem,/ZC ∘ V = id₃/);
  const corrupted=codeWorkings({...equal,kept:"AB",fault:"A"});
  near(corrupted.trace,1);near(corrupted.purity,1);
  assert.ok(corrupted.deviation>.3);
  assert.match(corrupted.scope,/only this input/);
  assert.match(corrupted.theorem,/≠ id₃ in general/);
  const gone=codeWorkings({...equal,kept:""});
  assert.equal(gone.matrix,null);assert.equal(gone.trace,null);assert.equal(gone.deviation,null);
  assert.match(gone.scope,/No state or recovery channel/);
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
                   {kept:"",fault:"none",p0:0,p1:300,f1:180,f2:-180});
  const almost=read("kept=AC&p0=299.6&p1=200&f1=0.6&f2=-1.9");
  assert.deepEqual(almost,{kept:"AC",fault:"none",p0:300,p1:0,f1:1,f2:-2});
  assert.deepEqual(read("kept=%3Cscript%3E&p0=Infinity&p1=NaN&f1=wrong&f2="),read(""));
  for(const kept of ["none","A","B","C","AB","BC","AC","ABC"]) {
    assert.equal(read("kept="+kept).kept,kept==="none"?"":kept);
  }
  for(const fault of ["A","B","C"])assert.equal(read("fault="+fault).fault,fault);
  assert.equal(read("fault=unknown").fault,"none");
  for(const invalid of ["","AB","BC","ABC"]) {
    assert.equal(read("fault="+invalid).fault,"none");
    assert.throws(()=>inspect(basis(0),"AB",invalid),RangeError);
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

