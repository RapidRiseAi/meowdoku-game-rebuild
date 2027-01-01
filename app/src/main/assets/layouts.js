/* Layout generation and verification use only the placement rules. */
(() => {
  "use strict";
  const alphabet="0123456789AB", letters="ABCDEFGHIJKL";
  const topology=new Map();
  function geometry(n) {
    if(!topology.has(n)){
      const edges=Array.from({length:n*n},(_,i)=>[i>=n?i-n:-1,i%n<n-1?i+1:-1,i+n<n*n?i+n:-1,i%n?i-1:-1].filter(j=>j>=0));
      topology.set(n,edges);
    }
    return topology.get(n);
  }
  const column=(code,row)=>alphabet.indexOf(code[row].toUpperCase());
  const randomInt=(random,n)=>Math.floor(random()*n);
  function canonical(grid,n) {
    let best=null;
    for(let orientation=0;orientation<8;orientation++){
      const ids=new Map(),out=[];
      for(let i=0;i<n*n;i++){
        let r=Math.floor(i/n),c=i%n;
        for(let k=0;k<(orientation&3);k++)[r,c]=[n-1-c,r];
        const label=grid[r*n+((orientation&4)?n-1-c:c)];
        if(!ids.has(label))ids.set(label,letters[ids.size]);
        out.push(ids.get(label));
      }
      const key=out.join("");if(best===null || key<best)best=key;
    }
    return best;
  }
  function transform(i,n,shape){
    return shape==="turn"?n*n-1-i:shape==="diagonal"?(i%n)*n+Math.floor(i/n):shape==="anti"?(n-1-i%n)*n+n-1-Math.floor(i/n):i;
  }
  function symmetric(grid,n,shape){
    const map=new Map();
    for(let i=0;i<grid.length;i++){
      const a=grid[i],b=grid[transform(i,n,shape)];
      if(map.has(a) && map.get(a)!==b)return false;
      map.set(a,b);
    }
    return true;
  }
  function shapeOf(grid,n){
    if(symmetric(grid,n,"turn"))return "turn";
    if(symmetric(grid,n,"diagonal") || symmetric(grid,n,"anti"))return "diagonal";
    return "classic";
  }
  function singletons(grid){
    const counts=new Map();
    for(const c of grid)counts.set(c,(counts.get(c)||0)+1);
    return [...counts.values()].filter(x=>x===1).length;
  }
  function connected(grid,n,labels){
    const edges=geometry(n);
    for(const c of labels){
      const start=grid.indexOf(c);if(start<0)return false;
      const seen=new Set([start]),queue=[start];
      for(let k=0;k<queue.length;k++)for(const t of edges[queue[k]]){
        if(grid[t]===c && !seen.has(t)){seen.add(t);queue.push(t);}
      }
      let count=0;for(const label of grid)if(label===c)count++;
      if(count!==queue.length)return false;
    }
    return true;
  }
  function mutate(grid,solution,n,shape,random=Math.random,steps=3){
    const dogs=new Set(Array.from(solution,(_,r)=>r*n+column(solution,r)));
    const edges=geometry(n),cells=grid.split("");
    const mirror=shape==="diagonal" && !symmetric(grid,n,"diagonal")?"anti":shape;
    for(let k=0;k<steps;k++){
      const t=randomInt(random,cells.length),u=edges[t][randomInt(random,edges[t].length)];
      const a=cells[t],b=cells[u],v=transform(t,n,mirror),w=transform(u,n,mirror);
      const otherA=cells[v],otherB=cells[w];
      if(a===b || dogs.has(t) || dogs.has(v) || (v===t && b!==otherB))continue;
      cells[t]=b;cells[v]=otherB;
      if(!connected(cells,n,new Set([a,otherA,b,otherB]))){cells[t]=a;cells[v]=otherA;}
    }
    return cells.join("");
  }

  // Each row, column and colour has a small candidate mask spread over 32-bit words.
  function model(terrain,n){
    const total=n*n,words=Math.ceil(total/32),ids=[],members=Array.from({length:3*n},()=>[]);
    for(let i=0;i<total;i++){
      const group=[Math.floor(i/n),n+i%n,2*n+terrain.charCodeAt(i)-65];
      ids.push(group);for(const g of group)members[g].push(i);
    }
    const conflicts=Array.from({length:total},(_,i)=>{
      const bits=new Uint32Array(words);
      for(const g of ids[i])for(const j of members[g])bits[j>>>5]|=1<<(j&31);
      const row=Math.floor(i/n),col=i%n;
      for(const r of [row-1,row+1])for(const c of [col-1,col+1]){
        if(r>=0 && r<n && c>=0 && c<n){const j=r*n+c;bits[j>>>5]|=1<<(j&31);}
      }
      return bits;
    });
    return {n,total,words,members,ids,conflicts};
  }
  function initial(m){
    const live=new Uint32Array(m.words).fill(0xffffffff);
    if(m.total%32)live[m.words-1]=0xffffffff>>>(32-m.total%32);
    return {live,used:new Uint8Array(3*m.n),placed:0};
  }
  function remaining(m,s){
    return m.members.map((cells,g)=>s.used[g]?null:cells.filter(i=>s.live[i>>>5]&(1<<(i&31))));
  }
  function place(m,s,t){
    for(let w=0;w<m.words;w++)s.live[w]&=~m.conflicts[t][w];
    for(const g of m.ids[t])s.used[g]=1;
    s.placed++;
  }
  function unique(m,limit=18000){
    let count=0,nodes=0;
    function visit(s){
      if(count>1 || ++nodes>limit)return;
      while(s.placed<m.n){
        let best=null;
        for(let g=0;g<m.members.length;g++){
          if(s.used[g])continue;
          const cells=m.members[g].filter(i=>s.live[i>>>5]&(1<<(i&31)));
          if(!cells.length)return;
          if(!best || cells.length<best.length)best=cells;
        }
        if(best.length===1){place(m,s,best[0]);continue;}
        for(const t of best){
          const branch={live:s.live.slice(),used:s.used.slice(),placed:s.placed};
          place(m,branch,t);visit(branch);if(count>1 || nodes>limit)return;
        }
        return;
      }
      count++;
    }
    visit(initial(m));return count===1 && nodes<=limit;
  }
  function overlaps(m,s,opts){
    const removed=new Uint32Array(m.words);
    for(const options of opts){
      if(!options)continue;
      const blocked=m.conflicts[options[0]].slice();
      for(let k=1;k<options.length;k++)for(let w=0;w<m.words;w++)blocked[w]&=m.conflicts[options[k]][w];
      for(const i of options)blocked[i>>>5]&=~(1<<(i&31));
      for(let w=0;w<m.words;w++)removed[w]|=blocked[w]&s.live[w];
    }
    if(!removed.some(Boolean))return false;
    for(let w=0;w<m.words;w++)s.live[w]&=~removed[w];
    return true;
  }
  function reservations(m,s,opts){
    for(const count of [2,3])for(let from=0;from<3;from++)for(let to=0;to<3;to++){
      if(from===to)continue;
      const choices=[];
      for(let g=from*m.n;g<(from+1)*m.n;g++){
        if(!opts[g])continue;
        const bins=new Set(opts[g].map(i=>m.ids[i][to]));
        if(bins.size>=2 && bins.size<=count)choices.push({g,bins:[...bins]});
      }
      function reserve(start,selected,bins){
        if(selected.length===count){
          if(bins.size!==count)return false;
          let changed=false;
          for(const g of bins)for(const i of opts[g]){
            if(!selected.includes(m.ids[i][from])){s.live[i>>>5]&=~(1<<(i&31));changed=true;}
          }
          return changed;
        }
        for(let k=start;k<=choices.length-(count-selected.length);k++){
          const union=new Set([...bins,...choices[k].bins]);
          if(union.size<=count && reserve(k+1,selected.concat(choices[k].g),union))return true;
        }
        return false;
      }
      if(reserve(0,[],new Set()))return true;
    }
    return false;
  }
  function grade(m){
    const state=initial(m);let layers=0,pairs=false;
    while(state.placed<m.n){
      const opts=remaining(m,state);
      if(opts.some(a=>a && !a.length))return null;
      const one=opts.find(a=>a && a.length===1);
      if(one){place(m,state,one[0]);continue;}
      if(overlaps(m,state,opts)){layers++;continue;}
      if(reservations(m,state,opts)){pairs=true;continue;}
      return "deep";
    }
    return pairs?"sets":layers>1?"chains":layers===1?"layered":"direct";
  }
  function inspect(terrain,n){
    const puzzle=model(terrain,n),tier=grade(puzzle);
    // Every completed deduction is sound and forces the whole solution.
    if(!tier || (tier==="deep" && !unique(puzzle)))return null;
    return {tier,shape:shapeOf(terrain,n),singles:singletons(terrain)};
  }
  globalThis.DogDokuLayouts={alphabet,column,canonical,transform,shapeOf,singletons,connected,geometry,mutate,model,grade,unique,inspect};
  if(typeof module!=="undefined")module.exports=globalThis.DogDokuLayouts;
})();
