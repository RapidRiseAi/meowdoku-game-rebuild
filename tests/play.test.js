"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const E = require("../app/src/main/assets/engine.js");
require("../app/src/main/assets/boards.js");
const bank = globalThis.VELD_BOARDS;
test("all sizes and difficulties can be selected and won with every map orientation", () => {
  let games=0;
  for (const [size,modes] of Object.entries(bank)) {
    for (const [logic,entries] of Object.entries(modes)) {
      const config=E.settings({size:Number(size),logic});
      for(let index=0;index<entries.length;index++) {
        for(let orientation=0;orientation<8;orientation++){
          const ref={index,orientation},map=E.mapFrom(bank,config,ref),r=E.createRound(config,ref);
          assert.equal(new Set(map.cells).size,config.size);
          for(const cell of map.solution) {
            assert.ok(!r.placed.some(i=>E.conflict(map,i,cell)));
            E.play(map,r,cell);
          }
          assert.equal(r.placed.length,config.size);
          assert.equal(r.status,"won");
          games++;
        }
      }
    }
  }
  assert.ok(games>=1728);
});
test("map draws visit every base layout before recycling and avoid immediate repeats",()=>{
  const c=E.settings(E.presets.Ranger),bags={};
  const count=bank[c.size][c.logic].length;
  const sequence=Array.from({length:count*2},()=>E.drawMap(bank,c,bags).index);
  assert.equal(new Set(sequence.slice(0,count)).size,count);
  assert.equal(new Set(sequence.slice(count)).size,count);
  assert.notEqual(sequence[count-1],sequence[count]);
});
test("custom mistake and hint limits, reversible marks, and automatic exclusion",()=>{
  const c=E.settings({size:10,logic:"deep",lives:1,hints:1,auto:false});
  const ref={index:0,orientation:0}, map=E.mapFrom(bank,c,ref), r=E.createRound(c,ref);
  const correct=map.solution[0], wrong=map.cells.findIndex((_,i)=>!map.solution.includes(i));
  assert.equal(E.presetName(c),"Custom");
  r.tool="mark"; assert.equal(E.play(map,r,correct),"marked"); assert.equal(E.play(map,r,correct),"cleared");
  r.tool="sight"; const clue=E.hint(map,r); assert.ok(map.solution.includes(clue.cell));
  assert.deepEqual(E.hint(map,r),clue); assert.equal(r.hintsUsed,1);
  E.play(map,r,clue.cell); assert.equal(E.hint(map,r),null);
  assert.equal(E.play(map,r,wrong),"lost"); assert.equal(E.play(map,r,correct),"ignored");
  const unlimited=E.createRound({...c,lives:0,hints:-1},ref);
  assert.equal(E.play(map,unlimited,wrong),"miss"); assert.equal(E.play(map,unlimited,wrong),"occupied");
  assert.equal(unlimited.status,"playing");
  for (let i=0;i<3;i++) E.play(map,unlimited,E.hint(map,unlimited).cell);
  assert.equal(unlimited.hintsUsed,3);
  const survey=E.createRound({...c,auto:true,hints:0},ref);
  assert.equal(E.hint(map,survey),null); E.play(map,survey,correct);
  const barred=map.cells.findIndex((_,i)=>i!==correct && E.conflict(map,i,correct));
  assert.equal(E.play(map,survey,barred),"occupied"); assert.equal(survey.misses.length,0);
  assert.equal(E.autoExcluded(map,unlimited,correct),false);
});
