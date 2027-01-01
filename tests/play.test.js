"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const E = require("../app/src/main/assets/engine.js");
require("../app/src/main/assets/boards.js");
const bank = globalThis.DOG_DOKU_BOARDS;

function game(overrides={}) {
  const config=E.settings({...E.presets.Expert,...overrides});
  const ref={index:0,orientation:0};
  return {map:E.mapFrom(bank,config,ref),round:E.createRound(config,ref),gestures:E.taps()};
}
test("each size and difficulty can be completed in each orientation",()=>{
  let played=0;
  for(const [size,modes] of Object.entries(bank)){
    for(const [logic,entries] of Object.entries(modes)){
      const c=E.settings({size:Number(size),logic});
      for(let index=0;index<entries.length;index++)for(let orientation=0;orientation<8;orientation++){
        const ref={index,orientation},map=E.mapFrom(bank,c,ref),r=E.createRound(c,ref);
        assert.equal(new Set(map.cells).size,c.size);
        for(const cell of map.solution){
          assert.ok(!r.placed.some(other=>E.conflict(map,cell,other)));
          E.placeDog(map,r,cell);
        }
        assert.equal(r.status,"won");played++;
      }
    }
  }
  assert.equal(played,8*Object.values(bank).flatMap(Object.values).reduce((sum,a)=>sum+a.length,0));
});
test("a single tap marks immediately, a later single tap clears it",()=>{
  const {map,round,gestures}=game();
  assert.equal(gestures.tap(map,round,3,0),"marked");
  assert.deepEqual(round.marks,[3]);
  assert.equal(gestures.tap(map,round,3,351),"cleared");
  assert.deepEqual(round.placed,[]);assert.deepEqual(round.misses,[]);
  assert.ok(E.undoMark(round));assert.deepEqual(round.marks,[3]);
});
test("double tap places a dog on an open or previously marked tile and keeps unrelated undo",()=>{
  for(const initiallyMarked of [true,false]){
    const {map,round,gestures}=game();
    const correct=map.solution[0],other=map.solution[1];
    gestures.tap(map,round,other,0);
    if(initiallyMarked)gestures.tap(map,round,correct,500);
    gestures.tap(map,round,correct,1000);
    assert.equal(gestures.tap(map,round,correct,1190),"dog");
    assert.deepEqual(round.placed,[correct]);assert.deepEqual(round.marks,[other]);
    assert.ok(E.undoMark(round));assert.deepEqual(round.marks,[]);
    assert.equal(E.undoMark(round),false);
  }
});
test("rapid taps on different cells stay marks, and a wrong double spends exactly one try",()=>{
  const {map,round,gestures}=game({lives:3});
  const incorrect=map.cells.findIndex((_,i)=>!map.solution.includes(i));
  const other=map.solution[0];
  gestures.tap(map,round,other,5);
  gestures.tap(map,round,incorrect,50);
  assert.equal(round.marks.length,2);
  assert.equal(gestures.tap(map,round,incorrect,400),"miss");
  assert.deepEqual(round.misses,[incorrect]);assert.deepEqual(round.marks,[other]);
  gestures.tap(map,round,incorrect,410);gestures.tap(map,round,incorrect,420);
  assert.equal(round.misses.length,1);
});
test("changing context breaks the double-tap pair",()=>{
  const {map,round,gestures}=game();
  const correct=map.solution[0];
  gestures.tap(map,round,correct,0);gestures.reset();gestures.tap(map,round,correct,30);
  assert.equal(round.placed.length,0);assert.equal(round.marks.length,0);
});
test("limits, automatic marks and hints still follow the chosen settings",()=>{
  const {map,round}=game({size:10,logic:"deep",auto:true,hints:1,lives:1});
  assert.equal(E.presetName(round.config),"Custom");
  const clue=E.hint(map,round);
  assert.ok(map.solution.includes(clue.cell));
  assert.equal(E.hint(map,round),clue);assert.equal(round.hintsUsed,1);
  E.placeDog(map,round,clue.cell);assert.equal(E.hint(map,round),null);
  const blocked=map.cells.findIndex((_,i)=>i!==clue.cell && E.conflict(map,i,clue.cell));
  assert.equal(E.toggleMark(map,round,blocked),"occupied");assert.equal(E.placeDog(map,round,blocked),"occupied");
  const {map:m,round:r}=game({lives:1});
  assert.equal(E.placeDog(m,r,m.cells.findIndex((_,i)=>!m.solution.includes(i))),"lost");
  const {map:m2,round:r2}=game({lives:0,hints:-1});
  E.placeDog(m2,r2,m2.cells.findIndex((_,i)=>!m2.solution.includes(i)));
  assert.equal(r2.status,"playing");
  for(let i=0;i<4;i++)E.placeDog(m2,r2,E.hint(m2,r2).cell);
  assert.equal(r2.hintsUsed,4);
});
test("new puzzles exhaust a size and difficulty pool before repeating",()=>{
  const c=E.settings(E.presets.Medium),bags={},n=E.matching(bank,c,{free:-1}).length;
  const sequence=Array.from({length:2*n},()=>E.drawMap(bank,c,bags).index);
  assert.equal(new Set(sequence.slice(0,n)).size,n);
  assert.equal(new Set(sequence.slice(n)).size,n);
  assert.notEqual(sequence[n-1],sequence[n]);
});
