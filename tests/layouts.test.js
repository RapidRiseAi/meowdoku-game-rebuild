"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const L=require("../app/src/main/assets/layouts.js"),E=require("../app/src/main/assets/engine.js");
const colours=require("../app/src/main/assets/palette.js"),C=require("../app/src/main/assets/coach.js"),path=require("../app/src/main/assets/path.js");
require("../app/src/main/assets/boards.js");require("../app/src/main/assets/course.js");require("../app/src/main/assets/lessons.js");
const P=require("../app/src/main/assets/progress.js"),bank=globalThis.DOG_DOKU_BOARDS;
function seeded(seed){return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);}
function light(hex){
  const channels=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4);
  return channels[0]*.2126+channels[1]*.7152+channels[2]*.0722;
}
test("all region swatches are separated, labels contrast, and borders favour distinctly different neighbours",()=>{
  for(let i=0;i<12;i++){
    const s=colours.swatches[i],lum=[light(s.fill),light(s.ink)].sort((a,b)=>a-b);
    assert.ok((lum[1]+.05)/(lum[0]+.05)>=4.5,s.fill);
    for(let j=0;j<i;j++)assert.ok(colours.distance[i][j]>=.20);
  }
  const ex=globalThis.DogDokuCourse.all.map(s=>globalThis.DogDokuCourse.map(s));
  for(const [n,tiers] of Object.entries(bank))for(const [logic,entries] of Object.entries(tiers)){
    entries.forEach((_,i)=>ex.push(E.mapFrom(bank,{size:+n,logic},{index:i,orientation:i%8})));
  }
  for(const m of ex){
    const ids=colours.assign(m.cells,m.size);assert.equal(new Set(ids).size,m.size);
    const edges=colours.neighbours(m.cells,m.size);
    for(let k=0;k<m.size;k++)for(const j of edges[k])assert.ok(colours.distance[ids[k]][ids[j]]>=.20);
  }
});
test("draws respect actual tiers, symmetry and exact free dogs on every size",()=>{
  for(let size=5;size<=E.maxSize;size++)for(const logic of Object.keys(E.logicNames)){
    const config=E.settings({size,logic});
    for(const shape of Object.keys(E.shapes))for(const free of [-2,-1,0,1,2,3,4]){
      const prefs={shape,free},indices=E.matching(bank,config,prefs),ref=E.drawMap(bank,config,{},seeded(size*927+free),prefs);
      assert.equal(!!ref,indices.length>0);
      for(const i of indices){const e=bank[size][logic][i];assert.equal(e[4],logic);
        assert.ok(shape==="any" || e[2]===shape);assert.ok(free===-1 || (free===-2?e[3]<=2:e[3]===free));}
    }
  }
  for(const name of ["Medium","Medium+","Tricky","Expert"])assert.ok(E.matching(bank,E.presets[name],{shape:"any",free:0}).length);
});
test("fresh generation changes geometry, preserves filters, resumes, and records individual boards",async()=>{
  const recent=[],generated=[];
  for(const [size,logic,shape,free] of [[8,"chains","turn",0],[8,"sets","any",0],[12,"chains","diagonal",-2],[11,"layered","any",1]]){
    const c=E.settings({size,logic}),prefs={shape,free};
    assert.ok(E.matching(bank,c,prefs).length,JSON.stringify([size,logic,shape,free]));
    for(let repeat=0;repeat<2;repeat++){
      const ref=await E.generateMap(bank,c,prefs,recent,seeded(1008+size+repeat));
      assert.ok(ref && ref.variant);
      const info=L.inspect(ref.variant,size);
      assert.equal(info.tier,logic);assert.ok(shape==="any" || info.shape===shape);
      assert.ok(free===-2?info.singles<=2:info.singles===free);
      assert.ok(L.unique(L.model(ref.variant,size)));
      const m=E.mapFrom(bank,c,ref),r=E.createRound(c,ref);
      for(const t of m.solution)E.placeDog(m,r,t);
      assert.equal(r.status,"won");assert.deepEqual(E.mapFrom(bank,c,JSON.parse(JSON.stringify(ref))),m);
      assert.equal(new Set(recent).size,recent.length);generated.push(r);
    }
  }
  const d={history:{},practice:{levels:{}},round:null};
  for(const round of generated)P.archive(d.history,"play",round);
  assert.equal(P.report(d,"play").levels.length,generated.length);
});
test("six skill packs use 36 distinct lessons and demonstrate the advertised deductions",()=>{
  const course=globalThis.DogDokuCourse;
  assert.equal(course.extras.length,36);assert.equal(new Set(course.extras.map(s=>s.chapter)).size,6);
  assert.equal(new Set(course.all.map(s=>s.id)).size,47);
  for(const level of course.extras){
    const map=course.map(level),model=C.makeModel(map);
    assert.equal(L.inspect(level.terrain,map.size).shape,level.shape);
    assert.ok(L.unique(L.model(level.terrain,map.size)));
    assert.ok(path.route(model,[],level.rank).solved);
    if(level.rank)assert.equal(path.route(model,[],level.rank-1).solved,false);
    const round=E.createRound(course.config(level),{index:level.number-1,orientation:0});
    const hint=path.hint(model,round,level.rank);
    assert.ok(hint && hint.reason.text && !hint.reason.text.includes("undefined"));
  }
});
