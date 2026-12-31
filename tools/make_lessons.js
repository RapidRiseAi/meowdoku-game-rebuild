/* Select reproducible teaching positions from the original single-solution catalogue. */
"use strict";
const fs=require("node:fs"),path=require("node:path");
const dir=path.join(__dirname,"../app/src/main/assets");
const E=require(path.join(dir,"engine.js"));
require(path.join(dir,"boards.js"));
const C=require(path.join(dir,"coach.js")),bank=globalThis.DOG_DOKU_BOARDS;
const topics=[
  ["row","One per row","Basics"],["column","One per column","Basics"],["colour","One per colour","Basics"],
  ["corner","Mind the corners","Basics"],["only","The last open tile","Basics"],
  ["2>0","A colour in one row","Combine clues"],["2>1","A colour in one column","Combine clues"],
  ["0>2","A row in one colour","Combine clues"],["1>2","A column in one colour","Combine clues"],
  ["overlap","Every option blocks it","Combine clues"],["pair","Two reserved groups","Deeper moves"],
  ["triple","Three reserved groups","Deeper moves"],["assume","Try an assumption","Deeper moves"]
];
const selected=new Map();
const training=(size,logic)=>E.settings({size,logic,lives:0,hints:-1,auto:false});
for(const [j,kind] of ["row","column","colour","corner"].entries()){
  const cfg=training(5,"direct"),ref={index:j+1,orientation:j},map=E.mapFrom(bank,cfg,ref),m=C.makeModel(map);
  for(const p of map.solution){
    const targets=map.cells.map((_,i)=>i).filter(i=>i!==p && (kind==="row"?m.ids[p][0]===m.ids[i][0]:kind==="column"?m.ids[p][1]===m.ids[i][1]:kind==="colour"?map.cells[p]===map.cells[i]:Math.abs(Math.floor(i/map.size)-Math.floor(p/map.size))===1 && Math.abs(i%map.size-p%map.size)===1));
    if(!targets.length)continue;
    selected.set(kind,{cfg,ref,placed:[p],excluded:[],step:{kind,action:"mark",refs:[p],targets}});break;
  }
}
function remember(kind,cfg,ref,s,step){
  const excluded=s.live.map((live,i)=>(!live && !s.placed.includes(i)?i:-1)).filter(i=>i>=0);
  selected.set(kind,{cfg,ref,placed:s.placed.slice(),excluded,step});
}
for(const size of [5,6,7,8,9,10])for(const logic of ["direct","layered","deep"]){
  const cfg=training(size,logic);
  for(let index=0;index<bank[size][logic].length && selected.size<topics.length;index++){
    const ref={index,orientation:(index+size)%8},map=E.mapFrom(bank,cfg,ref),m=C.makeModel(map),s=C.state(m);
    while(s.placed.length<size){
      const choices=C.steps(m,s,true);
      for(const step of choices){
        if(selected.has(step.kind) || !topics.some(t=>t[0]===step.kind))continue;
        if(step.kind==="only" && s.placed.length<1)continue;
        if(step.kind==="overlap" && step.refs.length>4)continue;
        if(step.action==="mark" && (step.refs.length>16 || s.placed.length>size-3))continue;
        remember(step.kind,cfg,ref,s,step);
      }
      if(!choices.length){
        if(!selected.has("assume")){
          const excluded=s.live.map((v,i)=>!v && !s.placed.includes(i)?i:-1).filter(i=>i>=0);
          for(let t=0;t<map.cells.length;t++){
            if(!s.live[t] || map.solution.includes(t))continue;
            const proof=C.assumption(m,s.placed,excluded,t);
            if(proof.details && proof.details.length<=8 && !proof.text.includes("One branch")){
              remember("assume",cfg,ref,s,{kind:"assume",action:"mark",targets:[t],refs:[]});break;
            }
          }
        }
        break;
      }
      C.apply(m,s,choices[0]);
    }
  }
}
const lessons=topics.map(([id,title,group])=>{
  if(!selected.has(id))throw new Error("Missing teaching position for "+id);
  return {id,title,group,...selected.get(id)};
});
fs.writeFileSync(path.join(dir,"lessons.js"),"globalThis.DOG_DOKU_LESSONS = "+JSON.stringify(lessons)+";\n");
console.log(lessons.map(l=>[l.id,l.cfg.size,l.step.targets.length,l.excluded.length].join(" ")).join("\n"));
