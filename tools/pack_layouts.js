/* Assemble the per-size output and certify alternate layouts for the phone generator. */
"use strict";
const fs=require("fs"),path=require("path"),dir=path.join(__dirname,"../app/src/main/assets");
const L=require(path.join(dir,"layouts.js")),source=process.argv[2],bank={};
let seed=1964580;
const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
for(let n=5;n<=12;n++){
  const tiers=JSON.parse(fs.readFileSync(path.join(source,n+".json"),"utf8"));bank[n]=tiers;
  const entries=Object.values(tiers).flat(),known=new Set(entries.map(e=>L.canonical(e[0],n)));
  if(known.size!==entries.length)throw Error("Duplicate layout for "+n);
  let reserved=0;
  for(const [tier,items] of Object.entries(tiers))for(const entry of items){
    if(entry[4]!==tier)continue;
    for(let j=0;j<160;j++){
      const t=L.mutate(entry[0],entry[1],n,entry[2],random,7+Math.floor(random()*22));
      if(t===entry[0] || L.singletons(t)!==entry[3] || L.shapeOf(t,n)!==entry[2])continue;
      const key=L.canonical(t,n);if(known.has(key))continue;
      const check=L.inspect(t,n);
      if(check && check.tier===tier){entry[5]=t;known.add(key);reserved++;break;}
    }
  }
  console.log(n,entries.length,"numbered boards,",reserved,"reserve variations");
}
const header='if (typeof globalThis === "undefined") window.globalThis = window;\n';
fs.writeFileSync(path.join(dir,"boards.js"),header+'globalThis.DOG_DOKU_BOARDS = '+JSON.stringify(bank)+';\n');
