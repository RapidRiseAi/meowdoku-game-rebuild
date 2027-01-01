"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const E=require("../app/src/main/assets/engine.js");
const C=require("../app/src/main/assets/coach.js");
const Path=require("../app/src/main/assets/path.js");
require("../app/src/main/assets/course.js");
require("../app/src/main/assets/boards.js");
require("../app/src/main/assets/lessons.js");
const P=require("../app/src/main/assets/progress.js"),course=globalThis.DogDokuCourse;

function independentSolutions(map) {
  const answers=[];
  function search(row,columns,used,previous,chosen) {
    if(row===map.size){answers.push(chosen);return;}
    for(let col=0;col<map.size && answers.length<2;col++){
      const tile=row*map.size+col,colour=map.cells[tile];
      if((columns&(1<<col)) || (used&(1<<colour)) || Math.abs(previous-col)<=1)continue;
      search(row+1,columns|(1<<col),used|(1<<colour),col,chosen.concat(tile));
    }
  }
  search(0,0,0,-20,[]);return answers;
}
function checkRegions(map) {
  for(const colour of new Set(map.cells)){
    const cells=map.cells.map((c,i)=>c===colour?i:-1).filter(i=>i>=0);
    const seen=new Set([cells[0]]),queue=cells.slice(0,1);
    while(queue.length){
      const t=queue.pop();
      for(const at of [t-map.size,t+map.size,t%map.size?t-1:-1,t%map.size===map.size-1?-1:t+1]){
        if(map.cells[at]===colour && !seen.has(at)){seen.add(at);queue.push(at);}
      }
    }
    assert.equal(seen.size,cells.length);
  }
}
test("the eleven fixed boards are unique, connected and require progressively stronger rules",()=>{
  assert.deepEqual(course.stages.map(s=>s.rank),[0,0,1,2,3,4,5,6,7,8,9]);
  assert.equal(new Set(course.stages.map(s=>s.terrain)).size,11);
  for(const stage of course.stages){
    const map=course.map(stage);checkRegions(map);
    assert.deepEqual(independentSolutions(map),[map.solution],stage.id);
    assert.ok(stage.given.every(i=>map.solution.includes(i)));
    const model=C.makeModel({...map,solution:[]});
    const graded=Path.route(model,stage.given,stage.rank);
    assert.ok(graded.solved,stage.id);
    assert.equal(Math.max(...graded.moves.map(s=>s.rank)),stage.rank,stage.id);
    if(stage.rank)assert.equal(Path.route(model,stage.given,stage.rank-1).solved,false,stage.id);
    if(stage.number===1)assert.equal(graded.moves.length,1);
    if(stage.number===2){
      assert.equal(graded.moves.length,3);
      const noCorners={...model,peers:map.cells.map((_,i)=>map.cells.map((__,j)=>model.ids[i].some((id,axis)=>id===model.ids[j][axis])))};
      assert.equal(Path.route(noCorners,stage.given,0).solved,false);
      const first=C.steps(model,C.state(model,stage.given),true).filter(move=>move.kind==="only");
      assert.equal(new Set(first.map(s=>s.targets[0])).size,1);
    }
  }
});
test("every contextual hint explains a legal move and following the hints finishes all eleven boards",()=>{
  for(const stage of course.stages){
    const map=course.map(stage),model=C.makeModel({...map,solution:[]});
    const round=E.createRound(course.config(stage),{index:stage.number-1,orientation:0});
    round.placed=stage.given.slice();
    // Deliberately pencil out a real dog, as a learner might do.
    round.marks=[map.solution.find(i=>!round.placed.includes(i))];
    let moves=0;
    while(round.status==="playing"){
      const h=Path.hint(model,round,stage.rank);
      assert.ok(h && h.reason.text.includes(C.coord(h.cell,map.size)),stage.id);
      assert.equal(map.solution.includes(h.cell),h.action==="place",stage.id);
      assert.deepEqual(Path.hint(model,round,stage.rank),h);
      if(h.action==="mark")assert.equal(E.toggleMark(map,round,h.cell),"marked");
      else assert.ok(["dog","won"].includes(E.placeDog(map,round,h.cell)));
      assert.ok(++moves<=map.cells.length);
    }
    assert.equal(round.status,"won");assert.equal(round.misses.length,0);
  }
});
test("the final board exceeds the teaching rules needed by the original Expert pool",()=>{
  for(const [index] of DOG_DOKU_BOARDS[9].deep.slice(0,12).entries()){
    const map=E.mapFrom(DOG_DOKU_BOARDS,E.presets.Expert,{index,orientation:0});
    assert.ok(Path.route(C.makeModel(map),[],5).solved);
  }
  const final=course.stages[10];
  assert.equal(Path.route(C.makeModel(course.map(final)),final.given,8).solved,false);
});
test("each explained hypothetical branch ends in the stated contradiction",()=>{
  function assume(model,state,tile){
    assert.ok(state.live[tile]);
    const copy={used:new Set(state.used),placed:state.placed.slice(),live:state.live.slice()};
    C.apply(model,copy,{action:"place",targets:[tile]});return copy;
  }
  function verify(model,state,proof){
    assert.ok(!state.used.has(proof.group));
    const options=model.groups[proof.group].filter(i=>state.live[i]);
    if(proof.kind==="dead"){assert.deepEqual(options,[]);return 0;}
    if(proof.kind==="forced"){
      assert.deepEqual(options,[proof.tile]);
      return verify(model,assume(model,state,proof.tile),proof.next);
    }
    assert.deepEqual(proof.branches.map(b=>b.tile),options);
    return 1+Math.max(...proof.branches.map(b=>verify(model,assume(model,state,b.tile),b.proof)));
  }
  for(const stage of course.stages.filter(s=>s.rank>=5)){
    const model=C.makeModel(course.map(stage)),state=C.state(model,stage.given);
    let depth=0;
    for(const move of Path.route(model,stage.given,stage.rank).moves){
      if(move.kind==="trial")depth=Math.max(depth,verify(model,assume(model,state,move.targets[0]),move.proof));
      C.apply(model,state,move);
    }
    if(stage.rank===8)assert.equal(depth,1);
    if(stage.rank===9)assert.ok(depth>=2);
  }
});
test("level saves retain each board, skip starter dogs in accuracy and keep replay attempts",()=>{
  const a=course.stages[0],b=course.stages[1];
  function saved(level){const r=E.createRound(course.config(level),{index:level.number-1,orientation:0});r.courseId=level.id;r.placed=level.given.slice();return r;}
  const first=saved(a);first.placed=course.map(a).solution;first.status="won";first.misses=[1];first.ms=3510;
  const two=saved(b);two.ms=2110;two.clock={pace:"brisk",limitMs:240000};
  const data={history:{},practice:{levels:{[a.id]:first,[b.id]:two}}};
  let report=P.report(data,"levels");assert.equal(report.summary.ms,5620);
  assert.equal(report.summary.correct,1);assert.equal(P.accuracy(report.summary),"50%");
  assert.equal(report.levels.length,2);assert.equal(report.summary.open,1);
  assert.equal(P.report(data,"levels","all","timed").summary.played,1);
  P.archive(data.history,"levels",first);data.practice.levels[a.id]=saved(a);
  report=P.report(data,"levels");assert.equal(report.summary.won,1);assert.equal(report.summary.played,3);
  assert.equal(P.report(data,"play").summary.played,0);
});
