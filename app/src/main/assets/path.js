/* The same deduction rules grade the fixed practice path and explain its live hints. */
(() => {
  "use strict";
  const C=globalThis.DogDokuCoach;
  function rank(step) {
    if(step.kind==="only")return 0;
    if(step.kind==="overlap")return 2;
    if(step.kind==="pair")return 3;
    if(step.kind==="triple")return 4;
    return 1;
  }
  function withDog(model,state,tile) {
    const next={placed:state.placed.slice(),used:new Set(state.used),live:state.live.slice()};
    C.apply(model,next,{action:"place",targets:[tile]});
    return next;
  }
  function frontier(model,state) {
    const singles=[],seen=new Set();
    let narrowest=null;
    for(let g=0;g<model.groups.length;g++){
      if(state.used.has(g))continue;
      const cells=model.groups[g].filter(i=>state.live[i]);
      if(!cells.length)return {dead:g};
      if(cells.length===1 && !seen.has(cells[0])){
        singles.push({group:g,tile:cells[0]});seen.add(cells[0]);
      }
      if(!narrowest || cells.length<narrowest.cells.length)narrowest={group:g,cells};
    }
    return {dead:null,singles,narrowest};
  }
  // Short proofs try every forced ordering within their budget. With unlimited
  // singles, their consequences commute, so one ordering suffices.
  function refute(model,state,budget,forks) {
    const f=frontier(model,state);
    if(f.dead!==null)return {kind:"dead",group:f.dead};
    if(!f.narrowest)return null;
    if(f.singles.length){
      if(!budget)return null;
      const choices=budget===Infinity?f.singles.slice(0,1):f.singles;
      for(const forced of choices){
        const proof=refute(model,withDog(model,state,forced.tile),budget-1,forks);
        if(proof)return {kind:"forced",group:forced.group,tile:forced.tile,next:proof};
      }
      return null;
    }
    if(!forks)return null;
    const branches=[];
    for(const tile of f.narrowest.cells){
      const proof=refute(model,withDog(model,state,tile),budget,forks-1);
      if(!proof)return null;
      branches.push({tile,proof});
    }
    return {kind:"fork",group:f.narrowest.group,branches};
  }
  const trials=[{rank:5,budget:1,forks:0},{rank:6,budget:3,forks:0},{rank:7,budget:Infinity,forks:0},
    {rank:8,budget:Infinity,forks:1},{rank:9,budget:Infinity,forks:Infinity}];
  function next(model,state,maxRank=9) {
    const options=C.steps(model,state,true);
    for(let r=0;r<=Math.min(4,maxRank);r++){
      const step=options.find(s=>rank(s)===r);
      if(step)return {...step,rank:r};
    }
    for(const rule of trials){
      if(rule.rank>maxRank)break;
      for(let tile=0;tile<state.live.length;tile++){
        if(!state.live[tile])continue;
        const proof=refute(model,withDog(model,state,tile),rule.budget,rule.forks);
        if(proof)return {kind:"trial",action:"mark",targets:[tile],refs:[],rank:rule.rank,proof};
      }
    }
    return null;
  }
  function route(model,placed=[],maxRank=9) {
    const state=C.state(model,placed),moves=[];
    while(state.placed.length<model.n){
      const move=next(model,state,maxRank);
      if(!move)break;
      moves.push(move);C.apply(model,state,move);
    }
    return {solved:state.placed.length===model.n,moves};
  }
  function reason(model,move,tile) {
    if(move.kind!=="trial")return C.wording(model,move,tile);
    const at=i=>C.coord(i,model.n),group=g=>C.name(model,g),details=[],related=new Set();
    function describe(proof,branch){
      function line(text){
        if(branch.length)text="With a dog at "+branch.map(at).join(" and at ")+", "+text[0].toLowerCase()+text.slice(1);
        details.push(text);
      }
      if(proof.kind==="dead"){
        line("No tile remains for "+group(proof.group)+".");return;
      }
      if(proof.kind==="forced"){
        related.add(proof.tile);
        line("Only "+at(proof.tile)+" can hold the dog in "+group(proof.group)+".");
        describe(proof.next,branch);return;
      }
      line("The dog in "+group(proof.group)+" must use "+proof.branches.map(b=>at(b.tile)).join(" or ")+".");
      for(const b of proof.branches){related.add(b.tile);describe(b.proof,branch.concat(b.tile));}
    }
    describe(move.proof,[]);
    const direct=move.proof.kind==="forced" && move.proof.next.kind==="dead";
    const result=direct?"That forces a dog at "+at(move.proof.tile)+" in "+group(move.proof.group)+", leaving "+group(move.proof.next.group)+" empty.":
      "Follow the alternatives below. Each ends with a group that has nowhere to put its dog.";
    return {title:"Test a possible dog",text:"Imagine a dog at "+at(tile)+". "+result+" You can cross out "+at(tile)+".",refs:Array.from(related),details};
  }
  function hint(model,round,maxRank) {
    const state=C.state(model,round.placed,round.misses),prior=[];
    while(state.placed.length<model.n){
      // An unusual correct placement may skip the intended route. Broaden the
      // proof rules only if the current position needs it.
      const move=next(model,state,maxRank) || (maxRank<9 && next(model,state,9));
      if(!move)return null;
      const target=move.action==="place"?move.targets[0]:move.targets.find(i=>!round.marks.includes(i));
      if(target!==undefined){
        const why=reason(model,move,target);
        if(move.action==="place"){
          const refs=new Set(),details=[];
          for(const other of model.groups[move.g]){
            if(other===target)continue;
            const dog=round.placed.find(i=>model.peers[i][other]);
            if(dog!==undefined){
              refs.add(dog);details.push(C.direct(model,dog,other).text);
            }else if(round.misses.includes(other)){
              details.push(C.coord(other,model.n)+" was already checked and is empty.");
            }
          }
          why.refs=Array.from(refs);why.details=details;
        }
        if(prior.length)why.details=prior.concat(why.details || []);
        if(move.action==="place" && round.marks.includes(target))why.text="Your pencil mark here can be cleared. "+why.text;
        return {cell:target,action:move.action,reason:why};
      }
      // Use a player's exclusions only after independently deriving this entire move.
      prior.push(reason(model,move,move.targets[0]).text+" The marked tiles are "+move.targets.map(i=>C.coord(i,model.n)).join(", ")+".");
      C.apply(model,state,move);
    }
    return null;
  }
  function examine(model,round,maxRank) {
    const state=C.state(model,round.placed,round.misses),proofs=new Map(),prior=[];
    for(let i=0;i<state.live.length;i++){
      if(round.placed.includes(i)){
        proofs.set(i,{title:"Dog already placed",text:"This dog fills its row, column and colour. Its diagonal neighbours also stay empty.",refs:[i]});
      }else if(round.misses.includes(i)){
        proofs.set(i,{title:"Previously checked",text:C.coord(i,model.n)+" was already checked and is empty.",refs:[]});
      }else if(!state.live[i]){
        proofs.set(i,C.direct(model,round.placed.find(dog=>model.peers[dog][i]),i));
      }
    }
    while(state.placed.length<model.n){
      const move=next(model,state,maxRank) || (maxRank<9 && next(model,state,9));
      if(!move)break;
      const first=move.targets[0],sample=reason(model,move,first);
      for(const t of move.targets){
        const why=reason(model,move,t);proofs.set(t,{...why,details:prior.concat(why.details || [])});
      }
      if(move.action==="place"){
        for(let i=0;i<state.live.length;i++){
          if(i===first || !state.live[i] || !model.peers[first][i])continue;
          const why=C.direct(model,first,i),at=C.coord(first,model.n),tile=C.coord(i,model.n);
          const conflict=why.kind==="corner"?"touch diagonally":"share a "+(why.kind==="colour"?"colour group":why.kind);
          proofs.set(i,{...why,text:"Only "+at+" can hold the dog in "+C.name(model,move.g)+". "+at+" and "+tile+" would "+conflict+", so "+tile+" can be crossed out.",details:prior.slice()});
        }
      }
      prior.push(sample.text);C.apply(model,state,move);
    }
    return t=>proofs.get(t) || C.assumption(model,round.placed,round.misses,t);
  }
  const api={next,route,reason,hint,examine};
  globalThis.DogDokuPath=api;
  if(typeof module!=="undefined")module.exports=api;
})();
