"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const E = require("../app/src/main/assets/engine.js");
const C = require("../app/src/main/assets/coach.js");
require("../app/src/main/assets/boards.js");
require("../app/src/main/assets/lessons.js");
require("../app/src/main/assets/practice.js");
const bank = globalThis.DOG_DOKU_BOARDS;
const lessons = globalThis.DOG_DOKU_LESSONS;
const P = globalThis.DogDokuPractice;

test("every lesson starts from a valid position and accepts only sound answers", () => {
  assert.equal(new Set(lessons.map(l => l.id)).size, 13);
  for (const l of lessons) {
    const map = E.mapFrom(bank, l.cfg, l.ref), m = C.makeModel(map);
    const s = C.state(m, l.placed, l.excluded);
    assert.ok(l.placed.every(i => map.solution.includes(i)), l.id);
    assert.ok(l.excluded.every(i => !map.solution.includes(i)), l.id);
    assert.ok(P.prompt(m,l).length > 20, l.id);
    const candidates = C.steps(m,s,true);
    const instruction = candidates.find(step => step.kind === l.id &&
      l.step.targets.every(i => step.targets.includes(i)) && step.refs.every(i => l.step.refs.includes(i)));
    if (["row","column","colour","corner"].includes(l.id)) {
      const dog = l.placed[0];
      const axes = {row:0, column:1, colour:2};
      const eligible = map.cells.map((_,i) => i).filter(i => {
        if (i === dog) return false;
        if (l.id === "corner") return Math.abs(i % m.n - dog % m.n) === 1 &&
          Math.abs(Math.floor(i/m.n) - Math.floor(dog/m.n)) === 1;
        return m.ids[i][axes[l.id]] === m.ids[dog][axes[l.id]];
      });
      assert.deepEqual(l.step.targets, eligible);
    } else if (l.id !== "assume") {
      assert.ok(instruction, l.id);
    }
    for (const t of l.step.targets) {
      assert.ok(!l.excluded.includes(t) && !l.placed.includes(t));
      assert.equal(map.solution.includes(t), l.step.action === "place", l.id);
      const explanation = P.lessonReason(m,l,t);
      assert.ok(explanation.text.includes(C.coord(t,m.n)), l.id);
      assert.ok(!/undefined|NaN/.test(explanation.text));
      if (l.id === "assume") {
        assert.equal(explanation.valid, false);
        assert.ok(explanation.details.some(line => line.includes("No legal tile")));
      }
    }
    if (l.excluded.length) {
      const r = E.createRound(l.cfg,l.ref);r.givenMarks = l.excluded;
      assert.equal(E.toggleMark(map,r,l.excluded[0]), "occupied");
      assert.equal(E.placeDog(map,r,l.excluded[0]), "occupied");
      assert.equal(r.misses.length, 0);
    }
  }
});

test("per-tile deductions match every unique board both before and after placing a dog", () => {
  let boards = 0;
  for (const [size, modes] of Object.entries(bank)) for (const [logic, entries] of Object.entries(modes)) {
    for (let index = 0; index < entries.length; index++) {
      const map = E.mapFrom(bank, {size:Number(size),logic}, {index,orientation:index % 8});
      const m = C.makeModel(map);
      const missed = map.cells.findIndex((_, i) => !map.solution.includes(i));
      for (const [placed, misses] of [[[],[]],[[map.solution[1]],[missed]]]) {
        const read = C.analyse(m,placed,misses);
        for (let i = 0; i < map.cells.length; i++) {
          const reason = read(i);
          assert.equal(reason.valid,map.solution.includes(i),[size,logic,index,i].join("/"));
          assert.ok(reason.title && reason.text && Array.isArray(reason.refs));
          assert.ok(!/undefined|NaN/.test(reason.text));
        }
      }
      boards++;
    }
  }
  assert.equal(boards,Object.values(bank).flatMap(Object.values).reduce((sum,a)=>sum+a.length,0));
});
