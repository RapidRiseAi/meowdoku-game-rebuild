/* Logical proofs for one board. Player pencil marks are never assumed to be true. */
(() => {
  "use strict";
  const E=globalThis.DogDoku;
  const letters="ABCDEFGHIJKL";
  const coord=(i,n)=>letters[i%n]+(Math.floor(i/n)+1);
  function makeModel(map){
    const n=map.size,groups=Array.from({length:n*3},()=>[]);
    const ids=map.cells.map((c,i)=>[Math.floor(i/n),n+i%n,2*n+c]);
    ids.forEach((list,i)=>list.forEach(g=>groups[g].push(i)));
    const peers=map.cells.map((_,i)=>map.cells.map((__,j)=>E.conflict(map,i,j)));
    return {map,n,groups,ids,peers};
  }
  function name(m,g){
    if(g<m.n)return "row "+(g+1);
    if(g<2*m.n)return "column "+letters[g-m.n];
    return "colour "+letters[g-2*m.n];
  }
  function relation(m,a,b){
    if(Math.floor(a/m.n)===Math.floor(b/m.n))return "row";
    if(a%m.n===b%m.n)return "column";
    if(m.map.cells[a]===m.map.cells[b])return "colour";
    return "corner";
  }
  function direct(m,a,b,preferred){
    const kind=preferred || relation(m,a,b),at=coord(a,m.n),tile=coord(b,m.n);
    const group=kind==="row"?name(m,m.ids[a][0]):kind==="column"?name(m,m.ids[a][1]):name(m,m.ids[a][2]);
    const text=kind==="corner"?"A dog on "+tile+" would touch the dog at "+at+" diagonally. Dogs need a gap at corners too.":
      at+" already has a dog in "+group+". A dog at "+tile+" would put two in the same "+(kind==="colour"?"colour group":kind)+".";
    return {title:kind==="corner"?"Touching corners":"One dog per "+kind,text,refs:[a],kind};
  }
  function state(m,placed=[],excluded=[]){
    const used=new Set([].concat(...placed.map(i=>m.ids[i])));
    const gone=new Set(excluded);
    const live=m.map.cells.map((_,i)=>!gone.has(i) && !placed.some(p=>m.peers[p][i]));
    return {placed:placed.slice(),used,live};
  }
  const active=(m,s,g)=>m.groups[g].filter(i=>s.live[i]);
  function options(m,s){
    return m.groups.map((_,g)=>s.used.has(g)?[]:active(m,s,g));
  }
  function steps(m,s,all=false){
    const opts=options(m,s),out=[];
    const add=step=>{out.push(step);return !all;};
    for(let g=0;g<opts.length;g++){
      if(opts[g].length===1 && add({kind:"only",action:"place",g,refs:opts[g],targets:opts[g]}))return out;
    }
    // Confinement and overlap. Every candidate in the source group forbids the target.
    for(let g=0;g<opts.length;g++){
      const ref=opts[g];if(ref.length<2)continue;
      const byKind=new Map();
      for(let t=0;t<s.live.length;t++){
        if(!s.live[t] || ref.includes(t) || !ref.every(i=>m.peers[i][t]))continue;
        const shared=[0,1,2].find(axis=>ref.every(i=>m.ids[i][axis]===m.ids[t][axis]));
        const dest=shared===undefined?-1:m.ids[t][shared];
        const key=dest<0?"overlap":Math.floor(g/m.n)+">"+shared;
        const k=key+"/"+dest;
        if(!byKind.has(k))byKind.set(k,{kind:key,action:"mark",g,dest,refs:ref,targets:[]});
        byKind.get(k).targets.push(t);
      }
      for(const move of byKind.values())if(add(move))return out;
    }
    // k distinct dogs restricted to k groups reserve those groups (Hall's rule).
    for(const count of [2,3]){
      for(let source=0;source<3;source++)for(let dest=0;dest<3;dest++){
        if(source===dest)continue;
        const small=[];
        for(let g=source*m.n;g<(source+1)*m.n;g++){
          const bins=new Set(opts[g].map(i=>m.ids[i][dest]));
          if(bins.size>=2 && bins.size<=count)small.push(g);
        }
        function choose(at,chosen){
          if(chosen.length!==count){
            for(let k=at;k<=small.length-(count-chosen.length);k++){
              if(choose(k+1,chosen.concat(small[k])))return true;
            }
            return false;
          }
          const ref=[].concat(...chosen.map(g=>opts[g])),bins=[...new Set(ref.map(i=>m.ids[i][dest]))];
          if(bins.length!==count)return false;
          const targets=[];
          for(const g of bins)for(const i of opts[g])if(!chosen.includes(m.ids[i][source]))targets.push(i);
          if(!targets.length)return false;
          return add({kind:count===2?"pair":"triple",action:"mark",groups:chosen,bins,refs:ref,targets});
        }
        if(choose(0,[]))return out;
      }
    }
    return out;
  }
  function apply(m,s,move){
    if(move.action==="place"){
      const t=move.targets[0];s.placed.push(t);m.ids[t].forEach(g=>s.used.add(g));
      for(let i=0;i<s.live.length;i++)if(m.peers[t][i])s.live[i]=false;
    }else move.targets.forEach(i=>{s.live[i]=false;});
  }
  function wording(m,step,t){
    const here=coord(t,m.n),positions=step.refs.map(i=>coord(i,m.n));
    const spots=positions.length<=5?positions.join(", "):positions.slice(0,4).join(", ")+" and "+(positions.length-4)+" more";
    if(step.kind==="only")return {title:"One tile left",text:"Only "+here+" is still open in "+name(m,step.g)+". That group needs a dog, so leave this tile open and double-tap it to place the dog.",refs:[t]};
    if(step.kind==="overlap"){
      const source=name(m,step.g),details=step.refs.map(i=>{
        const kind=relation(m,i,t),why=kind==="corner"?"touch it at a corner":"share its "+(kind==="colour"?"colour group":kind);
        return "If the dog is at "+coord(i,m.n)+", a dog at "+here+" would "+why+".";
      });
      return {title:"Every option blocks it",text:source[0].toUpperCase()+source.slice(1)+" needs a dog on one of "+spots+". Every choice rules out "+here+", so you can cross it out.",refs:step.refs,details};
    }
    if(step.kind==="pair" || step.kind==="triple"){
      const groups=step.groups.map(g=>name(m,g)).join(", "),bins=step.bins.map(g=>name(m,g)).join(", ");
      const details=step.groups.map(g=>{
        const options=step.refs.filter(i=>m.ids[i].includes(g)).map(i=>coord(i,m.n));
        return "The dog for "+name(m,g)+" must use one of "+options.join(", ")+".";
      });
      details.push("Each dog needs a different space in "+bins+". Another dog there would leave one group without a space.");
      return {title:step.kind==="pair"?"Two groups reserve two spaces":"Three groups reserve three spaces",text:"The dogs for "+groups+" must fit in "+bins+". They use all "+step.groups.length+" of those groups. "+here+" is outside the reserving groups, so it cannot take one of their spaces.",refs:step.refs,details};
    }
    return {title:"A group is confined",text:"Every remaining tile for "+name(m,step.g)+" ("+spots+") lies in "+name(m,step.dest)+". Its dog must use that "+["row","column","colour"][Math.floor(step.dest/m.n)]+", so cross out "+here+" outside "+name(m,step.g)+".",refs:step.refs};
  }
  function proofSearch(m,placed,excluded,extra){
    const s=state(m,placed,excluded),trail=[];
    if(!s.live[extra])return {possible:false,tracks:[],fork:null,empty:null};
    apply(m,s,{action:"place",targets:[extra]});
    let firstDead=null,firstFork=null;
    function visit(current){
      if(current.placed.length===m.n)return true;
      const opts=options(m,current);
      let group=-1;
      for(let g=0;g<opts.length;g++)if(!current.used.has(g) && (group<0 || opts[g].length<opts[group].length))group=g;
      const choices=opts[group];
      if(!choices.length){if(!firstDead)firstDead={tracks:trail.slice(),empty:group};return false;}
      if(!firstFork && choices.length>1)firstFork={group,choices:choices.slice()};
      for(const tile of choices){
        trail.push({group,tile,forced:choices.length===1});
        const next={placed:current.placed.slice(),used:new Set(current.used),live:current.live.slice()};
        apply(m,next,{action:"place",targets:[tile]});
        if(visit(next))return true;
        trail.pop();
      }
      return false;
    }
    const possible=visit(s);return {possible,fork:firstFork,tracks:firstDead?firstDead.tracks:[],empty:firstDead?firstDead.empty:null};
  }
  function assumption(m,placed,misses,t){
    const result=proofSearch(m,placed,misses,t),here=coord(t,m.n);
    if(result.possible)return {title:"Keep this tile open",text:"A dog at "+here+" can be part of a complete arrangement that satisfies every row, column and colour. Crossing it out would discard that arrangement.",refs:[t],valid:true};
    const next=result.tracks,empty=result.empty===null?"one of the required groups":name(m,result.empty);
    let text,detail=[];
    if(result.fork){
      text="Assume there is a dog at "+here+". Every continuation fails. One branch leaves "+empty+" with no tile for its dog.";
      detail.push("At the first fork, "+name(m,result.fork.group)+" can use "+result.fork.choices.map(i=>coord(i,m.n)).join(", ")+". Each option was checked.");
    }else{
      text="Assume there is a dog at "+here+". "+(next.length?"Following the forced placements leaves ":"This leaves ")+empty+" with no possible dog. Cross out "+here+".";
    }
    next.forEach(v=>detail.push((v.forced?"Only ":"Try ")+coord(v.tile,m.n)+(v.forced?" remains in ":" for ")+name(m,v.group)+"."));
    detail.push("No legal tile remains in "+empty+".");
    return {title:"An assumption reaches a dead end",text,details:detail,refs:next.length?[next[0].tile]:[],valid:false};
  }
  function analyse(m,placed,misses){
    const proofs=new Map(),s=state(m,placed,misses),history=[];
    const first=placed.slice();
    for(let i=0;i<m.map.cells.length;i++){
      if(first.includes(i)){proofs.set(i,{title:"Dog already placed",text:"This dog uses its row, column and colour. Neighbouring corners must also stay empty.",refs:[i],valid:true});continue;}
      if(misses.includes(i)){proofs.set(i,{title:"Previously checked",text:"An earlier guess already confirmed that "+coord(i,m.n)+" is empty.",refs:[],valid:false});continue;}
      const dog=first.find(p=>m.peers[p][i]);
      if(dog!==undefined)proofs.set(i,{...direct(m,dog,i),valid:false});
    }
    while(s.placed.length<m.n){
      const next=steps(m,s)[0];if(!next)break;
      const sample=wording(m,next,next.targets[0]);
      const before=history.slice();
      for(const t of next.targets)if(!proofs.has(t)){
        const reason=wording(m,next,t);
        proofs.set(t,{...reason,valid:next.action==="place",details:before.concat(reason.details || [])});
      }
      if(next.action==="place"){
        const f=next.targets[0];
        for(let t=0;t<s.live.length;t++)if(t!==f && s.live[t] && m.peers[f][t] && !proofs.has(t)){
          const reason=direct(m,f,t);
          const group=name(m,next.g),dog=coord(f,m.n),tile=coord(t,m.n);
          const conflict=reason.kind==="corner"?"touch it diagonally":"share its "+(reason.kind==="colour"?"colour group":reason.kind);
          proofs.set(t,{...reason,text:"Only "+dog+" can hold the dog in "+group+". A dog at "+tile+" would "+conflict+", so cross out "+tile+".",details:before,valid:false});
        }
      }
      history.push(sample.text);apply(m,s,next);
    }
    return t=>proofs.get(t) || assumption(m,first,misses,t);
  }
  const api={makeModel,state,steps,apply,wording,analyse,assumption,direct,relation,name,coord};
  globalThis.DogDokuCoach=api;
  if(typeof module!=="undefined")module.exports=api;
})();
