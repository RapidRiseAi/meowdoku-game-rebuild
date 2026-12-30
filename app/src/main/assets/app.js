(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const E = globalThis.Veld;
  const bank = globalThis.VELD_BOARDS;
  const key = "veldwatch.survey.v1";
  const palette = ["#dcb788","#a4c1aa","#e1cc82","#bdb4d3","#e3ab98","#a6c6d1","#c6c897","#d8afb9","#b1c6c2","#dfc5a5"];
  const cat = '<path fill="currentColor" d="M5 2 7.5 6 10 9a10 10 0 0 1 4 0l2.5-3L19 2l-.4 4.5 1.6-2.1-.8 6.8c1.8 2.7 1.3 5.6-.5 7.4-1.6 1.6-4.2 2.8-6.9 3.5-2.7-.7-5.3-1.9-6.9-3.5-1.8-1.8-2.3-4.7-.5-7.4l-.8-6.8 1.6 2.1z"/><path fill="#f7e7bc" d="m6.2 11-.4-3 2 2.4zm11.6 0 .4-3-2 2.4zM6.7 15l3.1.1.9 1.2-2.2-.2zm10.6 0-3.1.1-.9 1.2 2.2-.2zm-6.6 3h2.6L12 19.5z"/>';
  const svg = (contents, view = "0 0 24 24") => '<svg viewBox="' + view + '" fill="none" aria-hidden="true" focusable="false">' + contents + '</svg>';
  const stroke = p => '<g stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + p + '</g>';
  const icons = {
    cat:svg(cat),
    book:svg(stroke('<path d="M3 5.6c3.2-1.4 6.1-.8 9 1.1 2.9-1.9 5.8-2.5 9-1.1v13c-3.2-1.4-6.1-.8-9 1.1-2.9-1.9-5.8-2.5-9-1.1zM12 7v12"/>')),
    arrow:svg(stroke('<path d="M4 12h15m-6-6 6 6-6 6"/>')), back:svg(stroke('<path d="M19 12H4m6-6-6 6 6 6"/>')),
    chevron:svg(stroke('<path d="m5 9 7 6 7-6"/>')), cross:svg(stroke('<path d="m6 6 12 12M18 6 6 18"/>')),
    sliders:svg(stroke('<path d="M3 6h7m4 0h7M3 17h11m5 0h2"/><circle cx="12" cy="6" r="2"/><circle cx="16.5" cy="17" r="2.5"/>')),
    bulb:svg(stroke('<path d="M8.6 16c-.2-1.3-.7-2.1-1.5-3A6 6 0 1 1 17 13c-1 1.1-1.4 1.9-1.6 3zM9.8 19h4.4M11 21h2"/>')),
    compass:svg(stroke('<circle cx="12" cy="12" r="9"/><path d="m15.6 8.5-2 5-5 2 2-5z"/>')),
    paw:svg('<g fill="currentColor"><ellipse cx="5" cy="9" rx="2" ry="3" transform="rotate(-25 5 9)"/><ellipse cx="10" cy="6.5" rx="2" ry="3"/><ellipse cx="15.2" cy="6.9" rx="2" ry="3"/><ellipse cx="19.6" cy="10" rx="2" ry="3" transform="rotate(23 19.6 10)"/><path d="M6.2 17c0-2 3.4-6.2 5.8-6.2s5.8 4.1 5.8 6.2c0 3.5-3.6 2-5.8 2s-5.8 1.5-5.8-2z"/></g>')
  };
  icons.badge = svg('<path fill="currentColor" d="M3 4 12 1l9 3v8c0 5-4 8.9-9 11-5-2.1-9-6-9-11z"/><g transform="translate(3.7 2.8) scale(.69)" color="#f4e8c3">' + cat.replace(/#f7e7bc/g,"#203d31") + '</g>');
  document.querySelectorAll("[data-icon]").forEach(el => { el.innerHTML = icons[el.dataset.icon]; });
  const descriptions = {
    direct: "Single choices solve the map. Look for a row, column or habitat with one possible cell.",
    layered: "Combine clues across habitats. Cells can be ruled out before any new sighting is certain.",
    deep: "Test a possible sighting in your head and follow its consequences to find a contradiction."
  };
  const shortDifficulty = { Scout:"Gentle", Tracker:"Balanced", Ranger:"Expert" };
  const startNote = "Choose Sight to place a caracal, or Rule out to mark a cell.";
  let data;
  try { data = JSON.parse(localStorage.getItem(key)) || {}; } catch (_) { data = {}; }
  if (!data || typeof data !== "object" || Array.isArray(data)) data = {};
  data.config = E.settings(data.config || E.presets.Scout);
  if (!data.bags || typeof data.bags !== "object" || Array.isArray(data.bags)) data.bags = {};
  let map = null;
  function restoreRound(round) {
    if (!round || typeof round !== "object" || !round.ref) return false;
    const c = E.settings(round.config || {});
    const entries = bank[c.size][c.logic];
    if (!Object.keys(c).every(k => round.config && c[k] === round.config[k]) ||
        !Number.isInteger(round.ref.index) || !entries[round.ref.index] ||
        !Number.isInteger(round.ref.orientation) || round.ref.orientation < 0 || round.ref.orientation > 7) return false;
    const restored = E.mapFrom(bank, c, round.ref);
    const isCell = v => Number.isInteger(v) && v >= 0 && v < c.size*c.size;
    if (!["placed", "marks", "misses"].every(k => Array.isArray(round[k]) && round[k].every(isCell) && new Set(round[k]).size === round[k].length)) return false;
    if (!round.placed.every(v => restored.solution.includes(v)) || !round.misses.every(v => !restored.solution.includes(v)) ||
        !round.marks.every(v => !round.placed.includes(v) && !round.misses.includes(v))) return false;
    if (!Number.isFinite(round.ms) || round.ms < 0 || !Number.isInteger(round.hintsUsed) || round.hintsUsed < 0) return false;
    if (round.hint && (!isCell(round.hint.cell) || !restored.solution.includes(round.hint.cell) || typeof round.hint.reason !== "string")) round.hint = null;
    round.status = round.placed.length === c.size ? "won" : c.lives > 0 && round.misses.length >= c.lives ? "lost" : "playing";
    round.tool = round.tool === "mark" ? "mark" : "sight";
    map = restored;
    return true;
  }
  if (!restoreRound(data.round)) data.round = null;
  let screen = "setup", ticking = null, sheetKind = null, returnFocus = null, foreground = true;
  function persist() { try { localStorage.setItem(key, JSON.stringify(data)); } catch (_) { /* A full store still permits this session. */ } }
  function timeText(ms) {
    const seconds = Math.floor(ms/1000);
    return Math.floor(seconds/60).toString().padStart(2,"0") + ":" + (seconds%60).toString().padStart(2,"0");
  }
  function clock() {
    if (ticking !== null && data.round) {
      const now = performance.now();
      data.round.ms += Math.max(0, now-ticking);
      ticking = now;
    }
    if (data.round) $("elapsed").textContent = timeText(data.round.ms);
  }
  function clockState() {
    clock();
    ticking = screen === "game" && data.round && data.round.status === "playing" && !sheetKind && !document.hidden && foreground ? performance.now() : null;
    persist();
  }
  let secondsSinceSave = 0;
  setInterval(() => { if (ticking !== null) { clock(); if (++secondsSinceSave % 5 === 0) persist(); } }, 1000);
  document.addEventListener("visibilitychange",clockState);
  window.addEventListener("pagehide",()=>{ clock(); persist(); });
  window.veldLifecycle = active => { foreground = active; clockState(); };

  function option(label, value, parent, handler) {
    const b = document.createElement("button");
    b.textContent = label;
    b.dataset.value = String(value);
    b.addEventListener("click", () => { handler(value); });
    $(parent).appendChild(b);
    return b;
  }
  for (const [i, name] of Object.keys(E.presets).entries()) {
    const b = option(name, name, "presets", k => { data.config = E.settings(E.presets[k]); renderSetup(); });
    b.className = "preset";
    b.innerHTML = '<span aria-hidden="true">' + [0,1,2].map(k => '<i class="' + (k<=i?"lit":"") + '"></i>').join("") + '</span><strong>' + name + '</strong><small>' + shortDifficulty[name] + '</small>';
  }
  function change(k,v) { data.config[k]=v; renderSetup(); }
  for (const [v,l] of Object.entries(E.logicNames)) option(l,v,"logic",value=>change("logic",value));
  [1,3,5,0].forEach(v=>option(v===0?"Unlimited":String(v),v,"lives",value=>change("lives",value)));
  [0,1,3,-1].forEach(v=>option(v===-1?"Unlimited":String(v),v,"hints",value=>change("hints",value)));
  $("smaller").onclick = () => change("size",Math.max(5, data.config.size-1));
  $("larger").onclick = () => change("size",Math.min(10, data.config.size+1));
  $("auto").onclick = () => change("auto",!data.config.auto);
  $("assist-toggle").onclick = () => {
    const expanded = $("assist-settings").hidden;
    $("assist-settings").hidden = !expanded;
    $("assist-toggle").setAttribute("aria-expanded",String(expanded));
  };
  function select(id,value) { $(id).querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.value===String(value)))); }
  function renderSetup() {
    const c=data.config, name=E.presetName(c);
    select("presets",name); select("logic",c.logic); select("lives",c.lives); select("hints",c.hints);
    $("auto").setAttribute("aria-checked",String(c.auto));
    $("preset-label").textContent="Custom"; $("preset-label").hidden=name!=="Custom";
    $("size-value").textContent=c.size+" × "+c.size;
    $("size-caption").textContent=c.size+" habitats, "+c.size+" caracals";
    $("smaller").disabled=c.size<=5; $("larger").disabled=c.size>=10;
    $("logic-caption").textContent=descriptions[c.logic];
    const mistakes = c.lives ? c.lives+" mistake"+(c.lives===1?"":"s") : "Unlimited mistakes";
    const hints = c.hints===-1?"unlimited hints":c.hints===0?"no hints":c.hints+" hint"+(c.hints===1?"":"s");
    $("assist-summary").textContent=mistakes+" · "+hints+" · auto "+(c.auto?"on":"off");
    const r=data.round;
    $("resume-area").hidden = !r || r.status!=="playing";
    if (!$("resume-area").hidden) $("resume-summary").textContent = r.config.size+" × "+r.config.size+" · "+E.logicNames[r.config.logic]+" · "+r.placed.length+"/"+r.config.size+" sighted";
    persist();
  }
  function letter(i){return String.fromCharCode(65+i);}
  function position(cell){return letter(cell%map.size)+(Math.floor(cell/map.size)+1);}
  function cellsForMap() {
    const n=map.size, board=$("board");
    document.querySelector(".map-layout").style.setProperty("--n",n);
    $("col-axis").innerHTML=""; $("row-axis").innerHTML=""; board.innerHTML="";
    for (let i=0;i<n;i++) {
      const column=document.createElement("span"), row=document.createElement("span");
      column.textContent=letter(i); row.textContent=String(i+1);
      $("col-axis").appendChild(column); $("row-axis").appendChild(row);
    }
    map.cells.forEach((region,i)=>{
      const cell=document.createElement("button"), label=document.createElement("span"), token=document.createElement("span");
      cell.className="cell"; cell.dataset.cell=String(i); cell.style.backgroundColor=palette[region];
      if (i%n<n-1 && map.cells[i+1]!==region) cell.classList.add("edge-r");
      if (i+n<map.cells.length && map.cells[i+n]!==region) cell.classList.add("edge-b");
      label.className="region-id"; label.textContent=letter(region); label.setAttribute("aria-hidden","true");
      token.className="token"; token.setAttribute("aria-hidden","true");
      cell.appendChild(label); cell.appendChild(token);
      cell.onclick=()=>tap(i); board.appendChild(cell);
    });
  }
  function fitLegacyBoard() {
    if (screen === "game" && !CSS.supports("aspect-ratio", "1")) {
      const board = $("board");
      board.style.height = board.getBoundingClientRect().width + "px";
    }
  }
  window.addEventListener("resize", fitLegacyBoard);
  function note(message) { $("note").textContent = message; }
  function renderGame() {
    const r=data.round,c=r.config;
    $("survey-preset").textContent=E.presetName(c)+" / "+E.logicNames[c.logic];
    $("survey-dims").textContent=c.size+" × "+c.size;
    $("found").textContent=r.placed.length+"/"+c.size;
    $("remaining").textContent=c.lives ? (Math.max(0,c.lives-r.misses.length))+" mistake"+(c.lives-r.misses.length===1?"":"s")+" left" : "Unlimited mistakes";
    $("sight-tool").setAttribute("aria-pressed",String(r.tool==="sight")); $("mark-tool").setAttribute("aria-pressed",String(r.tool==="mark"));
    const hintsLeft=c.hints===-1?"∞":Math.max(0,c.hints-r.hintsUsed);
    $("hint-label").textContent="Hint · "+hintsLeft;
    $("hint-tool").disabled=r.status!=="playing" || (!r.hint && hintsLeft===0);
    Array.from($("board").children).forEach((cell,i)=>{
      const token=cell.lastElementChild;
      let style="",description="open";
      if (r.placed.includes(i)){style="cat";description="caracal sighted";}
      else if (r.misses.includes(i)){style="miss";description="incorrect sighting";}
      else if (r.marks.includes(i)){style="cross";description="ruled out by you";}
      else if (E.autoExcluded(map,r,i)){style="dot";description="automatically ruled out";}
      if (token.dataset.state!==style) {
        token.className="token "+style; token.dataset.state=style;
        if (style==="cat") token.innerHTML=icons.cat;
        else token.textContent=style==="cross"?"×":style==="miss"?"!":"";
      }
      const marked=!!r.hint && r.hint.cell===i && !r.placed.includes(i);
      cell.classList.toggle("is-hint",marked);
      cell.setAttribute("aria-label",position(i)+", habitat "+letter(map.cells[i])+", "+description+(marked?", hint":""));
    });
    clock();
  }
  function hintMessage(h){return position(h.cell)+" · "+h.reason+" Tap Sight, then the outlined cell.";}
  function tap(cell) {
    const r=data.round, result=E.play(map,r,cell);
    const messages={
      occupied:"That cell is already accounted for.",markedAlready:"You marked this cell. Choose Rule out and tap it to clear the mark.",
      sighted:"Sighting logged in habitat "+letter(map.cells[cell])+".", miss:"No caracal at "+position(cell)+". That cell is now ruled out.",
      marked:position(cell)+" ruled out. Tap it again with Rule out to clear it.", cleared:"Mark cleared at "+position(cell)+"."
    };
    if (messages[result]) note(messages[result]);
    renderGame(); persist();
    if (result==="won" || result==="lost") {clockState();showResult();}
  }
  function enterGame() {
    screen="game"; $("setup").hidden=true; $("game").hidden=false;
    cellsForMap(); fitLegacyBoard(); renderGame(); note(data.round.hint?hintMessage(data.round.hint):startNote);
    window.scrollTo(0,0); clockState();
  }
  function enterSetup() {
    clock(); screen="setup"; $("game").hidden=true; $("setup").hidden=false; renderSetup(); window.scrollTo(0,0);clockState();
  }
  function start(retry=false) {
    const c=retry?data.round.config:E.settings(data.config);
    const ref=retry?data.round.ref:E.drawMap(bank,c,data.bags);
    data.round=E.createRound(c,ref); map=E.mapFrom(bank,c,ref); enterGame();
  }
  function modal(kind,title,html,actions) {
    returnFocus=document.activeElement; sheetKind=kind; clockState();
    $("sheet-title").textContent=title; $("sheet-body").innerHTML=html; $("sheet-actions").innerHTML="";
    actions.forEach(([label,action],i)=>{
      const b=document.createElement("button"); b.className=i?"secondary":"primary"; b.textContent=label;
      b.onclick=()=>{closeModal(false);action();}; $("sheet-actions").appendChild(b);
    });
    $("veil").hidden=false; $("sheet").focus();
  }
  function closeModal(fallback=true){
    const old=sheetKind; sheetKind=null; $("veil").hidden=true; clockState();
    if (old==="result" && fallback) enterSetup();
    else if (returnFocus && !returnFocus.closest("[hidden]")) returnFocus.focus();
  }
  function showResult() {
    const r=data.round, won=r.status==="won";
    const body=won?"You found all "+map.size+" caracals in "+timeText(r.ms)+".":"You used the mistake allowance for this survey.";
    const stats=r.misses.length+" mistake"+(r.misses.length===1?"":"s")+" · "+r.hintsUsed+" hint"+(r.hintsUsed===1?"":"s")+" used";
    modal("result",won?"Survey complete":"Survey ended","<p>"+body+"</p><p>"+stats+"</p>",
      won?[["Another map",()=>{data.config=E.settings(r.config);start();}],["Change difficulty",enterSetup]]:
          [["Retry this map",()=>start(true)],["Change difficulty",enterSetup]]);
  }
  $("start").onclick=()=>{
    if (data.round && data.round.status==="playing") modal("replace","Start a new map?","<p>Your current survey is saved until you start another map.</p>",[["Start new map",()=>start()],["Keep current survey",()=>{}]]);
    else start();
  };
  $("resume").onclick=enterGame; $("back").onclick=enterSetup;
  $("sight-tool").onclick=()=>{data.round.tool="sight";renderGame();persist();note("Tap an open cell to record a sighting.");};
  $("mark-tool").onclick=()=>{data.round.tool="mark";renderGame();persist();note("Tap a cell to rule it out. Tap it again to clear the mark.");};
  $("hint-tool").onclick=()=>{const h=E.hint(map,data.round); if(h){note(hintMessage(h));renderGame();persist();}};
  $("help").onclick=()=>modal("help","Field guide",'<h3>Read the habitat map</h3><ol><li>Find exactly one caracal in every row and every column.</li><li>Each coloured habitat, marked with a letter, also holds exactly one caracal.</li><li>Caracals cannot touch, even at a corner. A gap of one cell is enough.</li></ol><h3>Make a sighting</h3><p><strong>Sight</strong> checks a cell. <strong>Rule out</strong> adds or removes a pencil mark for free. A dot is an automatic exclusion. An exclamation mark records an incorrect sighting.</p><h3>Choose your challenge</h3><p>Each map has one solution. Pick any size and difficulty in Setup. Field assists let you change the mistake allowance, hints and automatic markings.</p>',[["Got it",()=>{}]]);
  $("close-sheet").onclick=()=>closeModal();
  $("veil").onclick=e=>{if(e.target===$("veil"))closeModal();};
  window.veldBack=()=>{if(sheetKind){closeModal();return true;}if(screen==="game"){enterSetup();return true;}return false;};
  document.addEventListener("keydown",e=>{
    if(e.key==="Escape" && window.veldBack())e.preventDefault();
    if(e.key==="Tab" && sheetKind){
      const nodes=Array.from($("sheet").querySelectorAll("button")),first=nodes[0],last=nodes[nodes.length-1];
      if(e.shiftKey && (document.activeElement===first || document.activeElement===$("sheet"))){e.preventDefault();last.focus();}
      else if(!e.shiftKey && document.activeElement===last){e.preventDefault();first.focus();}
    }
  });
  renderSetup();
})();
