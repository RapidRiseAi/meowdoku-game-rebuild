/* Build original regular, half-turn and diagonal layouts. Run one size at a time. */
"use strict";
const fs=require("fs"),path=require("path"),dir=path.join(__dirname,"../app/src/main/assets");
const L=require(path.join(dir,"layouts.js"));
require(path.join(dir,"boards.js"));
const n=Number(process.argv[2]),output=process.argv[3],attempts=Number(process.argv[4]||28000);
if(!Number.isInteger(n) || n<5 || n>12 || !output)throw Error("Use node tools/generate_layouts.js SIZE OUTPUT.json [ATTEMPTS]");
const shapes=["classic","turn","diagonal"],tiers=["direct","layered","chains","sets","deep"];
const archive=globalThis.DOG_DOKU_BOARDS[n],edges=L.geometry(n);
let randomState=839561+9719*n;
function random(){randomState=(Math.imul(1664525,randomState)+1013904223)>>>0;return randomState/4294967296;}
const pick=items=>items[Math.floor(random()*items.length)];
function shuffled(v){for(let i=v.length-1;i>0;i--){const k=Math.floor(random()*(i+1));[v[i],v[k]]=[v[k],v[i]];}return v;}
function permutation(shape){
  const all=Array.from({length:n},(_,i)=>i),half=Math.floor(n/2);
  for(let attempt=0;attempt<160;attempt++){
    let cols=all.slice();
    if(shape==="classic")shuffled(cols);
    else if(shape==="turn"){
      const reps=shuffled(all.slice(0,half));
      for(let r=0;r<half;r++){const i=reps[r];cols[r]=random()<.5?i:n-1-i;cols[n-1-r]=n-1-cols[r];}
    }else{
      const order=shuffled(all.slice()),fixed=n%2?pick([1,1,3]):pick([2,2,4]);
      for(let i=fixed;i<n;i+=2){const [a,b]=order.slice(i,i+2);cols[a]=b;cols[b]=a;}
    }
    if(cols.every((c,r)=>!r || Math.abs(c-cols[r-1])>1))return cols;
  }
  return null;
}
function grow(shape){
  const cols=permutation(shape);if(!cols)return null;
  const cells=new Int8Array(n*n).fill(-1),front=cols.map(()=>[]);
  const mate=cols.map((_,r)=>shape==="turn"?n-1-r:shape==="diagonal"?cols[r]:r);
  const bias=cols.map(()=>.02+Math.pow(random(),2)*1.7);
  for(let r=0;r<n;r++){cells[r*n+cols[r]]=r;if(mate[r]<r)bias[r]=bias[mate[r]];}
  for(let r=0;r<n;r++)front[r].push(...edges[r*n+cols[r]]);
  let filled=n;
  while(filled<n*n){
    let sum=0;for(let r=0;r<n;r++)if(front[r].length)sum+=bias[r];if(!sum)return null;
    let draw=random()*sum,label=0;
    while(label<n){if(front[label].length && (draw-=bias[label])<=0)break;label++;}
    if(label===n)return null;
    const work=front[label],j=Math.floor(random()*work.length),t=work[j];work[j]=work[work.length-1];work.pop();
    const u=L.transform(t,n,shape),other=mate[label];
    if(cells[t]>=0 || cells[u]>=0 || (u===t && label!==other))continue;
    cells[t]=label;front[label].push(...edges[t]);filled++;
    if(u!==t){cells[u]=other;front[other].push(...edges[u]);filled++;}
  }
  return [Array.from(cells,c=>String.fromCharCode(65+c)).join(""),cols.map(c=>L.alphabet[c]).join("")];
}
// A large region around isolated dogs supplies a connected unique starting point.
// Grow the small regions one tile at a time, keeping useful alternatives for later mutations.
function starter(shape){
  const cols=permutation(shape);if(!cols)return null;
  const solution=cols.map(c=>L.alphabet[c]).join("");
  let fill=0;
  if(shape==="diagonal"){fill=cols.findIndex((c,r)=>c===r);if(fill<0)return null;}
  if(shape==="turn")fill=n%2?Math.floor(n/2):Math.floor(random()*n/2);
  const chars=Array.from({length:n*n},(_,i)=>String.fromCharCode(65+(shape==="turn" && n%2===0 && i>=n*n/2?n-1-fill:fill)));
  cols.forEach((c,r)=>{chars[r*n+c]=String.fromCharCode(65+r);});
  if(!L.connected(chars,n,new Set(chars)))return null;
  let terrain=chars.join("");
  const reps=shuffled(cols.map((_,i)=>i)),keep=Math.floor(random()*Math.min(n,5));
  for(const r of reps.slice(keep)){
    const dog=r*n+cols[r],target=chars[dog];
    if(terrain.indexOf(target)!==terrain.lastIndexOf(target))continue;
    const choices=shuffled(edges[dog].slice());
    for(const t of choices){
      const old=terrain[t],v=L.transform(t,n,shape),oldMirror=terrain[v],other=chars[L.transform(dog,n,shape)];
      if(old===target || (t===v && target!==other) || cols[Math.floor(t/n)]===t%n)continue;
      const changed=terrain.split("");changed[t]=target;changed[v]=other;
      if(!L.connected(changed,n,new Set([old,oldMirror,other,target])))continue;
      const candidate=changed.join(""),m=L.model(candidate,n);
      if(!L.unique(m,900))continue;
      terrain=candidate;break;
    }
  }
  return [terrain,solution];
}
const counts={},out=Object.fromEntries(tiers.map(t=>[t,[]])),pools=Object.fromEntries(shapes.map(s=>[s,[]]));
const seen=new Set(),known=new Set(),countsBySingle={};
function include(terrain,solution,legacyTier){
  if(!legacyTier && seen.has(terrain))return;
  seen.add(terrain);
  const info=L.inspect(terrain,n);if(!info){if(legacyTier)throw Error("Invalid legacy puzzle");return;}
  const {shape,singles,tier}=info,key=shape+"/"+tier,sub=key+"/"+singles;
  const entry=[terrain,solution,shape,singles,tier];
  const pool=pools[shape];
  if(pool.length<120)pool.push(entry);else if(random()<.15)pool[Math.floor(random()*pool.length)]=entry;
  const target=shape==="classic"?28:15;
  // Keep some uncommon exact singleton settings even after a tier is full.
  if(!legacyTier && (counts[key]||0)>=target && (countsBySingle[sub]||0)>=2)return;
  if(!legacyTier && (countsBySingle[sub]||0)>=(shape==="classic"?9:6))return;
  const canonical=L.canonical(terrain,n);if(known.has(canonical))return;known.add(canonical);
  out[legacyTier || tier].push(entry);
  if(!legacyTier || legacyTier===tier){counts[key]=(counts[key]||0)+1;countsBySingle[sub]=(countsBySingle[sub]||0)+1;}
}
if(archive && n<=10)for(const tier of ["direct","layered","deep"])for(const [t,a] of archive[tier].slice(0,12))include(t,a,tier);
for(let i=0;i<attempts;i++){
  const shape=shapes[i%shapes.length],pool=pools[shape];
  if(pool.length && random()<.72){
    const symmetricPool=pools[pick(["turn","diagonal"])];
    const p=shape==="classic" && symmetricPool.length && random()<.22?pick(symmetricPool):pick(pool);
    const terrain=L.mutate(p[0],p[1],n,shape,random,3+Math.floor(random()*16));
    if(terrain!==p[0])include(terrain,p[1]);
  }else{
    const original=(i<90 || random()<.12)?starter(shape):grow(shape);if(original)include(...original);
  }
  if(i>0 && i%4000===0)fs.writeFileSync(output,JSON.stringify(out));
}
fs.writeFileSync(output,JSON.stringify(out));
console.log(n,JSON.stringify(counts));
