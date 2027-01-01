/* Pure puzzle rules shared by the Android screen and the test runner. */
(() => {
  "use strict";
  const L=globalThis.DogDokuLayouts || (typeof require==="function" && require("./layouts.js"));
  const maxSize=12;
  const presets = {
    Easy:   { size: 5, logic: "direct",  lives: 5, hints: 3, auto: true },
    Medium: { size: 7, logic: "layered", lives: 3, hints: 1, auto: true },
    "Medium+": { size: 8, logic: "chains", lives: 3, hints: 2, auto: true },
    Tricky: { size: 8, logic: "sets", lives: 3, hints: 2, auto: true },
    Expert:  { size: 9, logic: "deep",    lives: 1, hints: 0, auto: false }
  };
  const logicNames = { direct: "Direct", layered: "Layered", chains: "Linked clues", sets: "Reserved sets", deep: "Lookahead" };
  const allowed = (value, list, fallback) => list.includes(value) ? value : fallback;

  function settings(value = {}) {
    return {
      size: Number.isInteger(value.size) && value.size>=5 && value.size<=maxSize ? value.size : 5,
      logic: allowed(value.logic, Object.keys(logicNames), "direct"),
      lives: allowed(value.lives, [1, 3, 5, 0], 5),
      hints: allowed(value.hints, [0, 1, 2, 3, -1], 3),
      auto: typeof value.auto === "boolean" ? value.auto : true
    };
  }
  function presetName(config) {
    return Object.keys(presets).find(name => Object.keys(presets[name]).every(k => presets[name][k] === config[k])) || "Custom";
  }
  function shuffle(items, random = Math.random) {
    for (let i = items.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [items[i], items[j]] = [items[j], items[i]];
    }
    return items;
  }
  const shapes={any:"Any layout",classic:"Classic",turn:"Half-turn",diagonal:"Diagonal"};
  function layout(value={}){
    return {shape:allowed(value.shape,Object.keys(shapes),"any"),free:Number.isInteger(value.free) && value.free>=-2 && value.free<=maxSize?value.free:-2};
  }
  function matching(bank,c,prefs){
    const {shape,free}=layout(prefs);
    const result=[];
    bank[c.size][c.logic].forEach((entry,index)=>{
      if(entry[4]!==c.logic || (shape!=="any" && entry[2]!==shape))return;
      if((free===-2 && entry[3]>2) || (free>=0 && entry[3]!==free))return;
      result.push(index);
    });
    return result;
  }
  function drawMap(bank,config,bags,random=Math.random,prefs={free:-1}){
    const choices=matching(bank,config,prefs);
    if(!choices.length)return null;
    const {shape,free}=layout(prefs),key=[config.size,config.logic,shape,free].join("/");
    const bag=bags[key] || {left:[],last:-1};
    if(!Array.isArray(bag.left) || !bag.left.every(i=>choices.includes(i)))bag.left=[];
    if(!bag.left.length){
      bag.left=shuffle(choices,random);const last=bag.left.length-1;
      if(last>0 && bag.left[last]===bag.last)[bag.left[0],bag.left[last]]=[bag.left[last],bag.left[0]];
    }
    bag.last=bag.left.pop();bags[key]=bag;
    return {index:bag.last,orientation:Math.floor(random()*8)};
  }
  const stockKeys=new Map();
  function knownLayouts(bank,n){
    if(!stockKeys.has(n)){
      const keys=new Set();for(const entries of Object.values(bank[n]))for(const [terrain] of entries)keys.add(L.canonical(terrain,n));
      stockKeys.set(n,keys);
    }
    return stockKeys.get(n);
  }
  async function generateMap(bank,c,prefs,recents,random=Math.random){
    const indices=matching(bank,c,prefs);if(!indices.length)return null;
    const entries=bank[c.size][c.logic],old=Array.isArray(recents)?recents:[];
    const stock=knownLayouts(bank,c.size);
    function accept(terrain,index){
      const key=L.canonical(terrain,c.size);
      if(stock.has(key) || old.includes(key))return null;
      old.push(key);if(old.length>30)old.shift();
      return {index,orientation:Math.floor(random()*8),variant:terrain};
    }
    // Yield between bounded batches so taps and screen changes can still be handled.
    for(let batch=0;batch<18;batch++){
      await new Promise(done=>setTimeout(done,0));
      for(let attempt=0;attempt<16;attempt++){
        const index=indices[Math.floor(random()*indices.length)],entry=entries[index];
        const terrain=L.mutate(entry[0],entry[1],c.size,entry[2],random,5+Math.floor(random()*22));
        if(terrain===entry[0] || L.singletons(terrain)!==entry[3] || L.shapeOf(terrain,c.size)!==entry[2])continue;
        const info=L.inspect(terrain,c.size);
        if(info && info.tier===c.logic){const ref=accept(terrain,index);if(ref)return ref;}
      }
    }
    // These reserve mutations were also checked at build time, including their uniqueness.
    for(const index of shuffle(indices.slice(),random)){
      const entry=entries[index];
      if(entry[5]){const ref=accept(entry[5],index);if(ref)return ref;}
    }
    return null;
  }
  function mapFrom(bank, cfg, ref) {
    const n = cfg.size;
    const [source, solution] = bank[n][cfg.logic][ref.index];
    const regions=ref.variant || source;
    const names = new Map(), cells = Array(n * n), found = [];
    for (let cell = 0; cell < n * n; cell++) {
      let row = Math.floor(cell / n), col = cell % n;
      for (let k = 0; k < (ref.orientation & 3); k++) [row, col] = [n - 1 - col, row];
      if (ref.orientation & 4) col = n - 1 - col;
      const id = regions[row * n + col];
      if (!names.has(id)) names.set(id, names.size);
      cells[cell] = names.get(id);
      if (L.column(solution,row) === col) found.push(cell);
    }
    return { size: n, cells, solution: found };
  }
  function createRound(cfg, ref) {
    return { config: settings(cfg), ref, placed: [], marks: [], misses: [], hintsUsed: 0, hint: null, ms: 0, status: "playing", markHistory: [] };
  }
  function conflict(map, a, b) {
    const n = map.size, ar = Math.floor(a / n), br = Math.floor(b / n), ac = a % n, bc = b % n;
    return ar === br || ac === bc || map.cells[a] === map.cells[b] || (Math.abs(ar-br) === 1 && Math.abs(ac-bc) === 1);
  }
  function autoExcluded(map, round, cell) {
    return round.config.auto && round.placed.some(p => p !== cell && conflict(map, p, cell));
  }
  function isOpen(map, round, cell) {
    return round.status === "playing" && Number.isInteger(cell) && cell >= 0 && cell < map.cells.length &&
      !round.placed.includes(cell) && !round.misses.includes(cell) && !(round.givenMarks || []).includes(cell);
  }
  function toggleMark(map, round, cell) {
    if (!isOpen(map, round, cell)) return "occupied";
    const already = round.marks.indexOf(cell);
    if (already < 0 && autoExcluded(map, round, cell)) return "occupied";
    round.markHistory.push({cell, wasMarked: already >= 0});
    if (round.markHistory.length > 200) round.markHistory.shift();
    if (already >= 0) {
      round.marks.splice(already, 1);
      return "cleared";
    }
    round.marks.push(cell);
    return "marked";
  }
  function undoMark(round) {
    if (round.status !== "playing" || !round.markHistory.length) return false;
    const step = round.markHistory.pop();
    round.marks = round.marks.filter(i => i !== step.cell);
    if (step.wasMarked) round.marks.push(step.cell);
    return true;
  }
  function clearMarksAt(round, cell) {
    round.marks = round.marks.filter(i => i !== cell);
    round.markHistory = round.markHistory.filter(step => step.cell !== cell);
  }
  function placeDog(map, round, cell) {
    if (!isOpen(map, round, cell) || autoExcluded(map, round, cell)) return "occupied";
    clearMarksAt(round, cell);
    if (map.solution.includes(cell)) {
      round.placed.push(cell);
      if (round.hint && round.hint.cell === cell) round.hint = null;
      if (round.placed.length === map.size) round.status = "won";
      return round.status === "won" ? "won" : "dog";
    }
    round.misses.push(cell);
    if (round.config.lives && round.misses.length >= round.config.lives) round.status = "lost";
    return round.status === "lost" ? "lost" : "miss";
  }

  // The first tap always marks immediately. A second tap on the same tile replaces
  // only that provisional change with placement, including when the tile was marked.
  function taps() {
    let previous = null;
    function reset() { previous = null; }
    function tap(map, round, cell, now, place = placeDog) {
      const second = previous && previous.round === round && previous.cell === cell &&
        now >= previous.time && now - previous.time <= 350;
      if (second) {
        const changed = previous.changed;
        reset();
        if (changed) undoMark(round);
        return place(map, round, cell);
      }
      const result = toggleMark(map, round, cell);
      previous = {round, cell, time: now, changed: result === "marked" || result === "cleared"};
      return result;
    }
    return {tap, reset};
  }
  function hint(map, round) {
    if (round.status !== "playing") return null;
    if (round.hint) return round.hint;
    if (round.config.hints !== -1 && round.hintsUsed >= round.config.hints) return null;
    const n = map.size, groups = Array.from({ length: 3 * n }, () => []);
    for (let i = 0; i < map.cells.length; i++) {
      if (round.misses.includes(i) || round.placed.some(at => conflict(map, at, i))) continue;
      groups[Math.floor(i/n)].push(i);
      groups[n + i%n].push(i);
      groups[2*n + map.cells[i]].push(i);
    }
    const singleGroup = groups.findIndex(list => list.length === 1);
    let cell, reason;
    if (singleGroup !== -1) {
      cell = groups[singleGroup][0];
      let group;
      if (singleGroup < n) group = "row " + (singleGroup + 1);
      else if (singleGroup < 2*n) group = "column " + String.fromCharCode(65 + singleGroup % n);
      else group = "colour group " + String.fromCharCode(65 + singleGroup % n);
      reason = "Only one possible cell remains in " + group + ".";
    } else {
      cell = map.solution.find(i => !round.placed.includes(i));
      reason = "The dog for colour group " + String.fromCharCode(65 + map.cells[cell]) + " belongs on this tile.";
    }
    round.hintsUsed++;
    clearMarksAt(round, cell);
    round.hint = { cell, reason };
    return round.hint;
  }

  const api = { maxSize,presets,logicNames,shapes,layout,matching,generateMap,settings, presetName, drawMap, mapFrom, createRound, conflict, autoExcluded, toggleMark, undoMark, placeDog, taps, hint };
  globalThis.DogDoku = api;
  if (typeof module !== "undefined") module.exports = api;
})();
