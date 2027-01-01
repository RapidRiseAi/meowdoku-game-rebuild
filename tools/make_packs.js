/* Select 36 graduated full-board exercises by the techniques their proofs actually require. */
"use strict";
const fs=require("fs"),path=require("path"),dir=path.join(__dirname,"../app/src/main/assets");
require(path.join(dir,"boards.js"));require(path.join(dir,"layouts.js"));require(path.join(dir,"engine.js"));
const C=require(path.join(dir,"coach.js")),P=require(path.join(dir,"path.js")),L=globalThis.DogDokuLayouts;
const specs=[
  ["Half-turn warm-ups","Single choices",0,"turn","Scan both halves for a colour with just one open tile.",["First turn","Across the centre","Twin paths","Turning point","Both halves","Full circle"]],
  ["Diagonal deductions","Line locks",1,"diagonal","Look along the diagonal pattern for a colour confined to one line.",["Mirror walk","Across the fold","Twin corners","Folded lines","Along the seam","Far corners"]],
  ["Overlapping clues","Shared exclusions",2,null,"Look for a tile blocked by every possible dog in another group.",["Shared ground","Two neighbours","The outside tile","A narrow lane","Crossing paths","The last opening"]],
  ["Reserved pairs","Pairs of groups",3,null,"Find two groups whose dogs must occupy the same two lines or colours.",["Side by side","The second pair","Shared lanes","Double booking","Paired corners","The long pair"]],
  ["Reserved triples","Three-group sets",4,null,"Three groups can reserve three lines or colours. Check what that leaves outside.",["Three lanes","Corner trio","Triple claim","Three across","A wider search","The third opening"]],
  ["Lookahead lab","Testing alternatives",5,null,"Try a possible dog, then follow the forced replies until a group runs out of room.",["One reply","An empty line","The second reply","The long way","Cross-check","Last alternative"]]
];
const out=[],seen=new Set();
let state=223378;
function shuffle(a){for(let i=a.length-1;i>0;i--){state=(1664525*state+1013904223)>>>0;const j=Math.floor(state/4294967296*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
for(const [chapter,skill,rank,shape,focus,titles] of specs){
  const options=[];
  for(const [size,tiers] of Object.entries(DOG_DOKU_BOARDS))for(const [tier,entries] of Object.entries(tiers)){
    if(!(rank===0?tier==="direct":rank<=2?["layered","chains"].includes(tier):rank<=4?tier==="sets":tier==="deep"))continue;
    for(const e of entries){
      if(!e[5] || e[4]!==tier || (shape && e[2]!==shape))continue;
      options.push({size:+size,e});
    }
  }
  shuffle(options);
  const chosen=[];
  for(let i=0;i<6;i++){
    const target=[5,6,7,8,10,12][i];
    options.sort((a,b)=>Math.abs(a.size-target)-Math.abs(b.size-target));
    let selected=null;
    for(const o of options){
      const [t,answer,shape,singles,tier,terrain]=o.e;if(seen.has(terrain))continue;
      const map={size:o.size,cells:Array.from(terrain,c=>c.charCodeAt(0)-65),solution:[]},model=C.makeModel(map);
      const min=rank===5?(i<3?5:6):rank,max=rank===5?(i<3?5:8):rank;
      if(min && P.route(model,[],min-1).solved)continue;
      const route=P.route(model,[],max);if(!route.solved)continue;
      const actual=Math.max(...route.moves.map(m=>m.rank));
      selected={id:"pack-"+(out.length+i+1),title:titles[i],chapter,skill,focus,rank:actual,terrain,answer,given:[],shape,free:singles,size:o.size};
      seen.add(terrain);break;
    }
    if(!selected)throw Error("Missing exercise in "+chapter+" at "+i);
    chosen.push(selected);
  }
  chosen.sort((a,b)=>a.rank-b.rank || a.size-b.size);
  chosen.forEach((s,i)=>{s.id="pack-"+(out.length+i+1);s.title=titles[i];});
  out.push(...chosen);console.log(chapter,chosen.map(s=>s.size+"x"+s.size+"/"+s.rank).join(" "));
}
fs.writeFileSync(path.join(dir,"packs.js"),'globalThis.DOG_DOKU_PACKS = '+JSON.stringify(out)+';\n');
