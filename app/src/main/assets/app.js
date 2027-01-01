(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const E = globalThis.DogDoku;
  const P = globalThis.DogDokuProgress;
  const course = globalThis.DogDokuCourse;
  const bank = globalThis.DOG_DOKU_BOARDS;
  const taps = E.taps();
  const storeKey = "dogdoku.game.v2", oldKey = "veldwatch.survey.v1";
  const palettes=globalThis.DogDokuPalette, L=globalThis.DogDokuLayouts;
  const descriptions = {
    direct:"Find the only possible tile in a row, column or colour.",
    layered:"Combine clues from different groups to rule out tiles.",
    chains:"Follow two or more rounds of linked exclusions. Each deduction opens up the next one.",
    sets:"Reserve two or three rows, columns or colours for the same number of dogs.",
    deep:"Try a possible dog in your head and follow its consequences."
  };
  const svg = body => '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">'+body+'</svg>';
  const lines = body => svg('<g stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+body+'</g>');
  const icons = {
    steps:lines('<path d="M3 18h5v-5h5V8h7M16 4l4 4-4 4"/>'),
    book:lines('<path d="M3 5c3.3-.8 6-.4 9 1.6C15 4.6 17.7 4.2 21 5v14c-3.1-.8-5.9-.3-9 1.6C9 18.7 6.1 18.2 3 19zM12 6.6v14"/>'),
    grid:lines('<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>'),
    stats:lines('<path d="M4 20h17M6 16v-4m6 4V5m6 11V9"/>'),
    forward:lines('<path d="m9 5 7 7-7 7"/>'),
    flag:lines('<path d="M5 21V4m0 1c4-4 9 4 14-1v9c-5 5-10-3-14 1"/>'),
    target:lines('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>'),
    paw:svg('<g fill="currentColor"><ellipse cx="4.9" cy="9.1" rx="2.25" ry="3.05" transform="rotate(-25 4.9 9.1)"/><ellipse cx="9.8" cy="5.6" rx="2.15" ry="3.1" transform="rotate(-10 9.8 5.6)"/><ellipse cx="15.4" cy="5.9" rx="2.15" ry="3.1" transform="rotate(10 15.4 5.9)"/><ellipse cx="19.4" cy="10" rx="2.1" ry="3" transform="rotate(25 19.4 10)"/><path d="M5.4 17.6c.1-2 4-7.1 6.5-7.1 2.8 0 6.7 5 6.7 7.3 0 4-4.2 2.5-6.6 2.3-2.5.2-6.9 1.5-6.6-2.5z"/></g>'),
    help:lines('<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.7 2.7 0 0 1 5.2.8c0 1.8-2.7 2-2.7 4M12 16.8h.01"/>'),
    back:lines('<path d="M19 12H5m6-6-6 6 6 6"/>'),close:lines('<path d="m6.5 6.5 11 11m0-11-11 11"/>'),
    down:lines('<path d="m5.5 9 6.5 6 6.5-6"/>'),play:svg('<path fill="currentColor" d="M6 4.6c0-1.1 1.2-1.7 2.1-1.1l11.8 7.4c.9.5.9 1.7 0 2.2L8.1 20.5C7.2 21.1 6 20.4 6 19.4z"/>'),
    sliders:lines('<path d="M3 7h4m5 0h9M3 17h11m4 0h3"/><circle cx="9.5" cy="7" r="2.3"/><circle cx="16" cy="17" r="2.3"/>'),
    clock:lines('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
    heart:svg('<path fill="currentColor" d="M12 20.2 4.3 13C-1.2 7.8 5.8.5 11.2 5.6l.8.8.8-.8C18.2.5 25.2 7.8 19.7 13z"/>'),
    tap:lines('<path d="M9.1 11.9V5.8a1.7 1.7 0 1 1 3.4 0v5.6l1.2-.8 4.6 1.4c1.2.4 1.6 1.1 1.4 2.4l-.6 3.4c-.4 2-1.4 2.7-3.2 2.7h-3.9c-1.3 0-2.1-.6-2.8-1.6l-3.8-5a1.6 1.6 0 0 1 2.3-2.0l2.2 2.2"/><path d="M5 7a6 6 0 0 1 2-4"/>'),
    bulb:lines('<path d="M8.4 15.8c0-1.2-.6-2.1-1.3-2.9A6.2 6.2 0 1 1 17 13c-.7.8-1.3 1.7-1.4 2.8zM9.4 18.4h5.2m-4 2.5h2.8"/>'),
    undo:lines('<path d="M8.3 5 3.5 9.9l4.8 4.9M4 9.9h9.5a6.3 6.3 0 1 1 0 12" transform="translate(0 -1.8)"/>'),
    labels:lines('<path d="m2.6 17 4.5-12 4.5 12M4.2 13h5.9m4.2-.2a3.4 3.4 0 1 1 6.8 0v4m0-4a3.4 3.4 0 1 1-6.8 0"/>')
  };
  document.querySelectorAll("[data-icon]").forEach(el => { el.innerHTML = icons[el.dataset.icon]; });
  const letter = n => String.fromCharCode(65+n);
  const position = cell => letter(cell%map.size)+(Math.floor(cell/map.size)+1);
  let data;
  try { data = JSON.parse(localStorage.getItem(storeKey) || localStorage.getItem(oldKey) || "{}"); } catch (_) { data = {}; }
  if (!data || typeof data !== "object" || Array.isArray(data)) data = {};
  data.config = E.settings(data.config || E.presets.Easy);
  data.timeChoice = P.clockSettings(data.timeChoice);
  data.levelIndex=Number.isInteger(data.levelIndex) && data.levelIndex>=-1 && data.levelIndex<bank[data.config.size][data.config.logic].length?data.levelIndex:null;
  data.layout=E.layout(data.layout);data.generated=Array.isArray(data.generated)?data.generated:[];
  const importingHistory=!data.history || typeof data.history!=="object" || Array.isArray(data.history);
  if(importingHistory)data.history={};
  data.letters=data.paletteVersion===2?data.letters!==false:true;data.paletteVersion=2;
  if (!data.bags || typeof data.bags !== "object" || Array.isArray(data.bags)) data.bags = {};
  if (!data.practice || typeof data.practice!=="object" || Array.isArray(data.practice)) data.practice={};
  if(!data.practice.levels || typeof data.practice.levels!=="object" || Array.isArray(data.practice.levels))data.practice.levels={};
  let map, activeRound=null, mode="play", screen="setup", dialog=null, oldFocus=null, lastTick=null, foreground=true, pageShown=true;
  let courseOrigin="practice",configuringNew=false,makeRequest=0,enlarged=false;
  const learning=()=>screen==="game" && mode==="practice";
  function restore(r,stage=null) {
    if (!r || !r.config || !r.ref) return false;
    const c=E.settings(r.config), ref=r.ref;
    if (!Object.keys(c).every(k=>c[k]===r.config[k]) || !Number.isInteger(ref.index) || !Number.isInteger(ref.orientation) || ref.orientation<0 || ref.orientation>7) return false;
    if(stage){
      const fixed=course.config(stage);
      if(r.courseId!==stage.id || ref.index!==stage.number-1 || ref.orientation!==0 || !Object.keys(fixed).every(k=>c[k]===fixed[k]))return false;
    }else if(r.courseId || !bank[c.size][c.logic][ref.index])return false;
    if(ref.variant!==undefined){
      const t=ref.variant,n=c.size,source=bank[n][c.logic][ref.index];
      if(stage || typeof t!=="string" || t.length!==n*n || !Array.from(t).every(ch=>ch>="A" && ch<letter(n)) ||
        new Set(t).size!==n || !L.connected(t,n,new Set(t)))return false;
      const checked=L.inspect(t,n);
      if(!checked || checked.tier!==c.logic || checked.shape!==source[2] || checked.singles!==source[3])return false;
      const dogs=Array.from(source[1],(_,r)=>t[r*n+L.column(source[1],r)]);
      if(new Set(dogs).size!==n)return false;
    }
    const m=stage?course.map(stage):E.mapFrom(bank,c,ref);
    const cell=i=>Number.isInteger(i) && i>=0 && i<m.cells.length;
    if (!["placed","marks","misses"].every(k=>Array.isArray(r[k]) && r[k].every(cell) && new Set(r[k]).size===r[k].length)) return false;
    if (!r.placed.every(i=>m.solution.includes(i)) || !r.misses.every(i=>!m.solution.includes(i)) ||
        !r.marks.every(i=>!r.misses.includes(i) && !r.placed.includes(i))) return false;
    if(stage && !stage.given.every(i=>r.placed.includes(i)))return false;
    if (!Number.isFinite(r.ms) || r.ms<0 || !Number.isInteger(r.hintsUsed) || r.hintsUsed<0) return false;
    if (r.hint && (!m.solution.includes(r.hint.cell) || r.placed.includes(r.hint.cell))) r.hint=null;
    if (r.hint && (typeof r.hint.reason!=="string" || /habitat|sighting|caracal/i.test(r.hint.reason))) r.hint.reason="This tile holds a dog.";
    r.markHistory=Array.isArray(r.markHistory)?r.markHistory.filter(s=>s && cell(s.cell) && typeof s.wasMarked==="boolean" && !r.placed.includes(s.cell) && !r.misses.includes(s.cell)).slice(-200):[];
    r.clock=P.restoreClock(r.clock);
    r.status=r.placed.length===c.size?"won":c.lives && r.misses.length>=c.lives?"lost":"playing";
    P.advance(r,0);
    map=m;return true;
  }
  if (!restore(data.round)) data.round=null;
  if (!restore(data.practice.free)) data.practice.free=null;
  for(const [id,round] of Object.entries(data.practice.levels)){
    const stage=course.get(id);if(!stage || !restore(round,stage))delete data.practice.levels[id];
  }
  const savedLesson=data.practice.lesson;
  const checkpoint=savedLesson && globalThis.DOG_DOKU_LESSONS.find(l=>l.id===savedLesson.lessonId);
  if (!checkpoint || !restore(savedLesson) || checkpoint.cfg.size!==savedLesson.config.size ||
      checkpoint.cfg.logic!==savedLesson.config.logic || checkpoint.ref.index!==savedLesson.ref.index ||
      checkpoint.ref.orientation!==savedLesson.ref.orientation || !checkpoint.placed.every(i=>savedLesson.placed.includes(i))) {
    data.practice.lesson=null;
  } else {
    savedLesson.givenMarks=checkpoint.excluded.slice();
    savedLesson.lessonComplete=savedLesson.lessonComplete===true;
  }
  if(importingHistory){
    // Previous practice saves have completion and placements, but no measured time.
    for(const r of [data.practice.free,data.practice.lesson])if(r)r.partialTime=true;
  }
  function save(){try{localStorage.setItem(storeKey,JSON.stringify(data));}catch(_){/* Keep this session playable when storage is full. */}}
  const nativeClock=window.DogDokuClock;
  const nowMs=()=>nativeClock ? Number(nativeClock.now()) : performance.now();
  const visible=()=>foreground && pageShown && !document.hidden;
  function paintClock(){
    if(!activeRound || (mode!=="play" && !activeRound.courseId))return;
    const limit=activeRound.clock && activeRound.clock.limitMs;
    const remaining=limit?limit-activeRound.ms:0;
    const label=P.clockFace(limit?remaining:activeRound.ms,!!limit);
    const kind=limit?"Time left":"Elapsed";
    if($("elapsed").textContent!==label || $("clock-kind").textContent!==kind){
      $("elapsed").textContent=label;$("clock-kind").textContent=kind;
    }
    $("game-clock").setAttribute("aria-label",kind+" "+label);
    $("game-clock").classList.toggle("countdown",!!limit);
    $("game-clock").classList.toggle("near-end",!!limit && remaining<=30000);
  }
  function sampleTime(){
    if(lastTick===null || !activeRound)return;
    const now=nowMs();
    P.advance(activeRound,now-lastTick);
    lastTick=activeRound.status==="playing" && !activeRound.lessonComplete ? now : null;
  }
  function clockState(){
    sampleTime();
    const playing=screen==="game" && activeRound && activeRound.status==="playing" && !activeRound.lessonComplete;
    if(playing && visible() && !dialog){if(lastTick===null)lastTick=nowMs();}else lastTick=null;
    paintClock();save();
  }
  function presentTimeout(){
    if(screen!=="game" || !activeRound || activeRound.status!=="expired" || dialog || !visible())return false;
    paintClock();showResult();return true;
  }
  setInterval(()=>{
    if(lastTick===null)return;
    const second=Math.floor(activeRound.ms/1000);
    sampleTime();paintClock();
    if(!presentTimeout() && second!==Math.floor(activeRound.ms/1000))save();
  },250);
  function lifecycle(){taps.reset();clockState();presentTimeout();}
  window.dogDokuLifecycle=active=>{foreground=active;lifecycle();};
  document.addEventListener("visibilitychange",lifecycle);
  window.addEventListener("pagehide",()=>{pageShown=false;lifecycle();});
  window.addEventListener("pageshow",()=>{pageShown=true;lifecycle();});
  if(!nativeClock){
    window.addEventListener("blur",()=>{foreground=false;lifecycle();});
    window.addEventListener("focus",()=>{foreground=true;lifecycle();});
  }
  function archive(scope,round){
    if(round && round===activeRound){sampleTime();lastTick=null;}
    P.archive(data.history,scope,round);
  }

  function option(group,label,value,activate){
    const b=document.createElement("button");b.textContent=label;b.dataset.value=String(value);
    b.onclick=()=>activate(value);$(group).appendChild(b);return b;
  }
  Object.keys(E.presets).forEach(name=>{
    const b=option("presets",name,name,v=>{data.config=E.settings(E.presets[v]);renderSetup();});
    b.className="preset";b.setAttribute("aria-label",name);
    const size=document.createElement("small");size.textContent=E.presets[name].size+" × "+E.presets[name].size;b.appendChild(size);
  });
  function change(k,v){data.config[k]=v;renderSetup();}
  for(const [k,v] of Object.entries(E.logicNames))option("logic",v,k,value=>change("logic",value));
  for(const v of [1,3,5,0])option("lives",v?String(v):"Unlimited",v,value=>change("lives",value));
  for(const v of [0,1,2,3,-1])option("hints",v<0?"Unlimited":String(v),v,value=>change("hints",value));
  $("smaller").onclick=()=>change("size",Math.max(5,data.config.size-1));
  $("larger").onclick=()=>change("size",Math.min(E.maxSize,data.config.size+1));
  $("auto").onclick=()=>change("auto",!data.config.auto);
  function layoutOptions(prefix,c,prefs){
    const shape=$(prefix+"-shape"),free=$(prefix+"-free"),all=E.matching(bank,c,{shape:prefs.shape,free:-1});
    if(!shape.options.length)for(const [value,name] of Object.entries(E.shapes))shape.add(new Option(name,value));
    shape.value=prefs.shape;
    for(const option of shape.options)option.disabled=!E.matching(bank,c,{shape:option.value,free:-1}).length;
    const counts=new Set(all.map(i=>bank[c.size][c.logic][i][3]));
    free.options.length=0;
    for(const [value,name] of [[-2,"At most 2"],[-1,"Any number"],...Array.from({length:c.size+1},(_,n)=>[n,"Exactly "+n])]){
      if(value>3 && !counts.has(value) && value!==prefs.free)continue;
      const opt=new Option(name,String(value));
      opt.disabled=value>=0?!counts.has(value):value===-2 && ![...counts].some(n=>n<=2);free.add(opt);
    }
    free.value=String(prefs.free);
    return E.matching(bank,c,prefs);
  }
  $("play-shape").onchange=()=>{data.layout.shape=$("play-shape").value;renderSetup();};
  $("play-free").onchange=()=>{data.layout.free=Number($("play-free").value);renderSetup();};
  function setupMessage(message){$("setup-message").hidden=!message;$("setup-message").textContent=message;}
  function setCustomPanel(open){
    $("play-settings").hidden=!open;$("settings-toggle").setAttribute("aria-expanded",String(open));
  }
  $("settings-toggle").onclick=()=>setCustomPanel($("play-settings").hidden);
  $("settings-done").onclick=()=>{setCustomPanel(false);$("start").focus();window.scrollTo(0,0);};
  $("new-game-toggle").onclick=()=>{
    configuringNew=!configuringNew;setCustomPanel(false);renderSetup();window.scrollTo(0,0);
  };
  $("level-pick").onchange=()=>{
    const value=$("level-pick").value;data.levelIndex=value==="shuffle"?null:Number(value);renderSetup();
  };
  for(const b of $("clock-mode").children)b.onclick=()=>{data.timeChoice.enabled=b.dataset.value==="on";renderSetup();};
  for(const [pace,label] of Object.entries(P.paces)){
    const b=option("clock-paces",label,pace,choice=>{data.timeChoice.pace=choice;renderSetup();});
    b.appendChild(document.createElement("small"));
  }
  $("custom-minutes").oninput=()=>{
    const value=$("custom-minutes").valueAsNumber;
    if(Number.isInteger(value) && value>=1 && value<=120){data.timeChoice.minutes=value;renderClockOptions(false);save();}
  };
  $("custom-minutes").onchange=()=>{
    const value=$("custom-minutes").valueAsNumber;
    if(Number.isFinite(value))data.timeChoice.minutes=Math.min(120,Math.max(1,Math.round(value)));
    renderSetup();
  };
  function renderClockOptions(syncInput=true){
    const choice=data.timeChoice,custom=choice.pace==="custom";
    select("clock-mode",choice.enabled?"on":"off");select("clock-paces",choice.pace);
    $("clock-options").hidden=!choice.enabled;$("custom-clock").hidden=!custom;
    if(syncInput)$("custom-minutes").value=String(choice.minutes);
    for(const button of $("clock-paces").children){
      const setting=P.clockFor(data.config,{...choice,enabled:true,pace:button.dataset.value});
      button.lastElementChild.textContent=button.dataset.value==="custom"?"Set time":setting.limitMs/60000+" min";
    }
    const limit=P.clockFor(data.config,choice).limitMs;
    $("clock-caption").textContent=(limit/60000)+" min of play. The countdown pauses when you leave the board.";
  }
  function select(id,v){$(id).querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.value===String(v))));}
  function renderSetup(){
    const c=data.config,p=E.presetName(c);
    const skill={direct:"Find single choices",layered:"Combine clues",chains:"Link several deductions",sets:"Reserve pairs or triples",deep:"Test possible placements"}[c.logic];
    $("preset-summary").textContent=skill+" · "+(c.lives?c.lives+(c.lives===1?" try":" tries"):"Unlimited tries")+" · "+(c.hints<0?"Unlimited hints":c.hints+(c.hints===1?" hint":" hints"));
    select("presets",p);select("logic",c.logic);select("hints",c.hints);select("lives",c.lives);
    $("custom").hidden=p!=="Custom";$("auto").setAttribute("aria-checked",String(c.auto));
    $("size-value").textContent=c.size+" × "+c.size;$("size-caption").textContent=c.size+" dogs to find";
    $("smaller").disabled=c.size===5;$("larger").disabled=c.size===E.maxSize;$("logic-caption").textContent=descriptions[c.logic];
    const choices=layoutOptions("play",c,data.layout),levelPick=$("level-pick");
    if(data.levelIndex>=0 && data.levelIndex!==null && !choices.includes(data.levelIndex))data.levelIndex=null;
    levelPick.options.length=0;
    levelPick.add(new Option("Shuffle boards","shuffle"));levelPick.add(new Option("Generate a fresh layout","-1"));
    for(const index of choices)levelPick.add(new Option(P.boardName(index),String(index)));
    levelPick.value=data.levelIndex===null?"shuffle":String(data.levelIndex);
    $("board-count").textContent=choices.length+" matching numbered board"+(choices.length===1?"":"s");
    makeRequest++;$("start").disabled=!choices.length;
    setupMessage(choices.length?"":c.logic==="direct" && data.layout.free===0?
      "No boards match. Direct needs a one-tile colour to start. Choose at least one free dog or change the deduction.":
      "No boards match. Change the layout, free dogs or deduction difficulty in Customise puzzle.");
    renderClockOptions();
    const r=data.round,hasSaved=!!r && r.status==="playing",resumeFirst=hasSaved && !configuringNew;
    $("play-heading").textContent=resumeFirst?"Your puzzle":"New puzzle";
    $("new-game-options").hidden=resumeFirst;$("resume").hidden=!resumeFirst;$("start").hidden=resumeFirst;
    $("new-game-toggle").hidden=!hasSaved;$("new-game-toggle").textContent=resumeFirst?"New puzzle":"Back to saved puzzle";
    $("new-game-toggle").setAttribute("aria-expanded",String(!resumeFirst));
    $("resume-summary").hidden=!resumeFirst;$("new-summary").hidden=resumeFirst;
    const limit=P.clockFor(c,data.timeChoice).limitMs;
    $("new-summary").textContent=p+" · "+c.size+" × "+c.size+" · "+(limit?limit/60000+" min":"Untimed");
    if(resumeFirst)setupMessage("");
    if(resumeFirst)$("resume-summary").textContent=E.presetName(r.config)+" · "+P.boardTitle(r.ref)+" · "+r.placed.length+"/"+r.config.size+" dogs"+
      (r.clock && r.clock.limitMs?" · "+P.clockFace(r.clock.limitMs-r.ms,true)+" left":"");
    const completed=data.practice.completedLevels.length;
    $("play-levels-summary").textContent=completed?completed+" of "+course.all.length+" levels complete":course.all.length+" guided puzzles and skill challenges";
    save();
  }
  function layoutBoard(){
    const board=$("board"),n=map.size;
    board.style.setProperty("--n",n);
    board.style.setProperty("--gap",n>10?"2px":n>=9?"3px":"4px");
    board.style.setProperty("--tile-radius",n>=9?"7px":n>=7?"9px":"12px");
    if(!CSS.supports("aspect-ratio","1"))board.style.height=board.getBoundingClientRect().width+"px";
  }
  window.addEventListener("resize",()=>{if(screen==="game")layoutBoard();});
  function buildBoard(){
    const board=$("board");board.textContent="";layoutBoard();
    const mapping=palettes.assign(map.cells,map.size);
    map.cells.forEach((colour,i)=>{
      const cell=document.createElement("button");cell.className="tile";cell.dataset.cell=String(i);
      const swatch=palettes.swatches[mapping[colour]];cell.style.setProperty("--cell-colour",swatch.fill);cell.style.setProperty("--tile-ink",swatch.ink);cell.setAttribute("aria-keyshortcuts","D");
      const id=document.createElement("span"),token=document.createElement("span");
      id.className="region";id.textContent=letter(colour);id.setAttribute("aria-hidden","true");
      token.className="token";token.setAttribute("aria-hidden","true");cell.appendChild(id);cell.appendChild(token);
      board.appendChild(cell);
    });
  }
  function zoomBoard(on){
    enlarged=on;const viewport=$("board-viewport");
    viewport.classList.toggle("enlarged",on);viewport.style.setProperty("--large-width",(map.size*47+27)+"px");
    viewport.scrollLeft=0;$("zoom-board").setAttribute("aria-pressed",String(on));
    $("zoom-board").textContent=on?"Fit board":"Enlarge board";layoutBoard();
  }
  $("zoom-board").onclick=()=>zoomBoard(!enlarged);
  function renderGame(){
    const r=activeRound,c=r.config;
    $("game-title").textContent=E.presetName(c)+" puzzle";$("game-subtitle").textContent=P.boardTitle(r.ref)+" · "+c.size+" × "+c.size+" · "+E.logicNames[c.logic]+
      (r.clock && r.clock.limitMs?" · "+P.paces[r.clock.pace]:"");
    $("found").textContent=r.placed.length+"/"+c.size;
    const lives=c.lives-r.misses.length;
    $("remaining").textContent=c.lives?Math.max(0,lives)+" "+(lives===1?"try":"tries")+" left":"Unlimited tries";
    const left=c.hints===-1?"∞":Math.max(0,c.hints-r.hintsUsed);
    $("hint-count").textContent=String(left);$("hint-tool").disabled=r.status!=="playing" || (!r.hint && left===0);
    $("undo-tool").disabled=r.status!=="playing" || r.markHistory.length===0;
    const labels=learning()?trainer.letters():data.letters;
    $("labels-tool").setAttribute("aria-pressed",String(labels));$("board").classList.toggle("with-letters",labels);
    Array.from($("board").children).forEach((cell,i)=>{
      let state="",description="open";
      if(r.placed.includes(i)){state="dog";description="dog found";}
      else if(r.misses.includes(i)){state="miss";description="wrong guess";}
      else{
        if(r.givenMarks && r.givenMarks.includes(i))description="starting exclusion";
        else if(r.marks.includes(i))description="marked";
        else if(E.autoExcluded(map,r,i))description="automatically marked";
        if(description!=="open")state="cross";
      }
      const token=cell.lastElementChild;
      if(token.dataset.state!==state){
        token.className="token "+state;token.dataset.state=state;token.textContent="";
        if(state==="dog"){const pup=document.createElement("img");pup.src="puppy-tile.webp";pup.alt="";token.appendChild(pup);}
      }
      const highlight=!!r.hint && r.hint.cell===i;
      cell.classList.toggle("is-hint",highlight);
      cell.setAttribute("aria-label",position(i)+", colour "+letter(map.cells[i])+", "+description+(highlight?", hint":""));
    });
    if(learning())trainer.board();
    paintClock();
  }
  function note(s){$("note").textContent=s;}
  function hintText(h){return position(h.cell)+". "+h.reason+" Double-tap the highlighted tile.";}
  function act(cell,result,reason){
    if(result==="dog")note("Dog found in colour "+letter(map.cells[cell])+"!");
    else if(result==="miss")note("No dog at "+position(cell)+". Try another tile.");
    else if(result==="occupied")note("This tile is already accounted for.");
    else if(result==="marked")note(position(cell)+" marked.");
    else if(result==="cleared")note("Mark cleared at "+position(cell)+".");
    renderGame();
    if(learning())trainer.after(cell,result,reason);
    if(activeRound.lessonComplete)lastTick=null;
    save();
    if((result==="won" || result==="lost") && !activeRound.lessonId){taps.reset();clockState();showResult();}
  }
  let releaseBoardHeight=null;
  function releaseTapLayout(){
    clearTimeout(releaseBoardHeight);$("game").style.minHeight="";
  }
  function tapCell(cell,keyboardDog=false){
    if(dialog || screen!=="game" || !visible())return;
    sampleTime();if(presentTimeout() || (learning() && trainer.intercept(cell)))return;
    const reason=learning()?trainer.before(cell):null;
    // Closing an explanation below a scrolled board can move the tile away from
    // the second physical tap. Keep the page height through the gesture window.
    if(!keyboardDog){
      const game=$("game");clearTimeout(releaseBoardHeight);
      game.style.minHeight=Math.ceil(game.getBoundingClientRect().height)+"px";
      releaseBoardHeight=setTimeout(releaseTapLayout,390);
    }
    const place=learning()?trainer.place:E.placeDog;
    const result=keyboardDog?place(map,activeRound,cell):taps.tap(map,activeRound,cell,performance.now(),place);
    act(cell,result,reason);
  }
  const board=$("board");
  const tileFrom=target=>target.closest && target.closest("button.tile");
  let pointer=null,lastPointer=null;
  document.addEventListener("pointerdown",()=>{lastPointer=null;},true);
  // A tap that finishes a puzzle can open a dialog before Android dispatches
  // its synthetic click. Consume that click even if it now targets the dialog.
  document.addEventListener("click",e=>{
    if(!lastPointer || !e.detail || performance.now()-lastPointer.time>700) return;
    if(Math.hypot(e.clientX-lastPointer.x,e.clientY-lastPointer.y)>16) return;
    lastPointer=null;e.preventDefault();e.stopImmediatePropagation();
  },true);
  board.addEventListener("pointerdown",e=>{
    const tile=tileFrom(e.target);
    if(!e.isPrimary || e.button!==0 || !tile){pointer=null;taps.reset();return;}
    pointer={id:e.pointerId,cell:Number(tile.dataset.cell),x:e.clientX,y:e.clientY};
  });
  board.addEventListener("pointercancel",()=>{pointer=null;taps.reset();});
  board.addEventListener("pointerup",e=>{
    const tile=tileFrom(e.target),p=pointer;pointer=null;
    if(!tile)return;
    const cell=Number(tile.dataset.cell);
    lastPointer={x:e.clientX,y:e.clientY,time:performance.now()};
    if(!p || p.id!==e.pointerId || p.cell!==cell || Math.hypot(e.clientX-p.x,e.clientY-p.y)>12){taps.reset();return;}
    tapCell(cell);
  });
  board.addEventListener("click",e=>{
    const tile=tileFrom(e.target);if(!tile)return;
    const cell=Number(tile.dataset.cell);
    // Keyboard, accessibility actions and older devices can emit click alone.
    tapCell(cell);
  });
  board.addEventListener("dblclick",e=>e.preventDefault());
  board.addEventListener("keydown",e=>{
    const tile=tileFrom(e.target);
    if(!dialog && tile && (e.key==="d" || e.key==="D") && !e.repeat){
      e.preventDefault();taps.reset();tapCell(Number(tile.dataset.cell),true);
    }
  });
  function showGame(which="play"){
    releaseTapLayout();
    sampleTime();lastTick=null;mode=which;activeRound=which==="practice"?trainer.current():data.round;
    if(!activeRound){showHome(which);return;}
    const stage=course.get(activeRound.courseId);
    map=stage?course.map(stage):E.mapFrom(bank,activeRound.config,activeRound.ref);screen="game";
    document.body.classList.remove("at-hub");document.body.classList.add("in-game");document.body.classList.toggle("in-practice",learning());
    document.body.classList.toggle("in-lesson",!!activeRound.lessonId);
    document.body.classList.toggle("in-course",!!stage);
    $("back").hidden=false;$("back").setAttribute("aria-label",stage?"Back to levels":learning()?"Back to practice":"Back to puzzle setup");
    $("mode-tabs").hidden=true;$("school").hidden=true;$("course-screen").hidden=true;$("stats-screen").hidden=true;$("setup").hidden=true;$("game").hidden=false;
    $("course-focus").hidden=!stage;if(stage)$("course-focus").textContent=stage.focus;
    $("coach-tools").hidden=!learning();$("lesson-task").hidden=!activeRound.lessonId;
    taps.reset();pointer=null;lastPointer=null;
    buildBoard();$("zoom-board").hidden=map.size<10;zoomBoard(false);if(learning())trainer.prepare(map);renderGame();
    note(activeRound.hint?hintText(activeRound.hint):"");window.scrollTo(0,0);clockState();presentTimeout();
  }
  function showHome(which="play"){
    makeRequest++;trainer.cancelGeneration();releaseTapLayout();
    if(which==="practice")courseOrigin="practice";
    if(which==="play"){configuringNew=false;setCustomPanel(false);}
    sampleTime();lastTick=null;activeRound=null;mode=which;screen=which==="practice"?"school":which==="play"?"setup":which;
    taps.reset();pointer=null;lastPointer=null;document.body.classList.remove("in-game","in-practice","in-lesson","in-course");
    document.body.classList.toggle("at-hub",screen!=="levels");
    $("back").hidden=screen!=="levels";$("game").hidden=true;$("mode-tabs").hidden=screen==="levels";
    $("course-screen").hidden=screen!=="levels";if(screen==="levels")$("back").setAttribute("aria-label",courseOrigin==="stats"?"Back to stats":courseOrigin==="play"?"Back to puzzle setup":"Back to practice");
    $("setup").hidden=screen!=="setup";$("school").hidden=screen!=="school";$("stats-screen").hidden=screen!=="stats";
    $("play-tab").setAttribute("aria-pressed",String(screen==="setup"));$("practice-tab").setAttribute("aria-pressed",String(screen==="school"));
    $("stats-tab").setAttribute("aria-pressed",String(screen==="stats"));
    if(screen==="levels")trainer.levelMenu();else if(screen==="school")trainer.home();else if(screen==="stats")statsView.render();else renderSetup();
    window.scrollTo(0,0);clockState();
  }
  const showSetup=()=>showHome("play"),showSchool=()=>showHome("practice");
  const showLevels=()=>showHome("levels");
  function backFromBoard(){if(activeRound && activeRound.courseId)showLevels();else showHome(mode);}
  async function start(retry=false){
    const previous=data.round,c=retry?previous.config:E.settings(data.config),prefs=retry?E.layout(previous.layout):{...data.layout};
    let ref;
    if(retry)ref=previous.ref;
    else if(data.levelIndex===-1){
      const request=++makeRequest;$("start").disabled=true;setupMessage("Making a fresh puzzle…");
      ref=await E.generateMap(bank,c,prefs,data.generated);
      if(request!==makeRequest || screen!=="setup")return;
      $("start").disabled=false;
      if(!ref){setupMessage("Couldn’t make a new layout with these settings. Try again, or choose Shuffle boards.");return;}
    }else ref=data.levelIndex===null?E.drawMap(bank,c,data.bags,Math.random,prefs):{index:data.levelIndex,orientation:0};
    if(!ref)return;
    const clock=retry?P.restoreClock(previous.clock):P.clockFor(c,data.timeChoice);
    archive("play",previous);
    data.round=E.createRound(c,ref);data.round.clock=clock;data.round.layout=prefs;
    data.round.pickedLevel=retry?previous.pickedLevel===true:data.levelIndex!==null && data.levelIndex>=0;
    showGame();
  }
  function popup(kind,title,html,actions){
    if(kind!=="result" && screen==="game"){sampleTime();if(presentTimeout())return;}
    taps.reset();oldFocus=document.activeElement;dialog=kind;clockState();
    $("sheet-title").textContent=title;$("sheet-body").innerHTML=html;$("sheet-actions").textContent="";
    actions.forEach(([name,fn],i)=>{
      const b=document.createElement("button");b.className=i?"secondary":"primary";b.textContent=name;
      b.onclick=()=>{close(false);fn();};$("sheet-actions").appendChild(b);
    });
    $("veil").hidden=false;$("sheet").focus();document.querySelector(".shell").setAttribute("aria-hidden","true");
  }
  function close(fallback=true){
    const was=dialog;dialog=null;$("veil").hidden=true;document.querySelector(".shell").removeAttribute("aria-hidden");clockState();
    if(was==="result" && fallback)backFromBoard();else if(oldFocus && !oldFocus.closest("[hidden]"))oldFocus.focus();
  }
  function showResult(){
    const r=activeRound,won=r.status==="won";
    if(r.courseId){
      const stage=course.get(r.courseId),collection=course.collection(stage),next=collection[collection.indexOf(stage)+1];
      const finishedPath=collection.every(s=>data.practice.completedLevels.includes(s.id));
      const title=won?(finishedPath?(stage.pack?"Packs complete!":"Path complete!"):"Level complete!"):"Time’s up!";
      const text=won?"You solved "+stage.title+".":course.label(stage)+" ended with "+r.placed.length+" of "+map.size+" dogs found.";
      const summary=P.duration(r.ms)+" active · "+r.misses.length+" mistake"+(r.misses.length===1?"":"s")+" · "+r.hintsUsed+" hint"+(r.hintsUsed===1?"":"s");
      const actions=won && next && !finishedPath?[["Next level",()=>trainer.startLevel(next)],["All levels",showLevels]]:
        won?[["All levels",showLevels],["Replay level",()=>trainer.startLevel(stage,true)]]:[["Retry level",()=>trainer.startLevel(stage,true)],["All levels",showLevels]];
      popup("result",title,"<p>"+text+"</p><p>"+summary+"</p>",actions);return;
    }
    if(learning()){
      popup("result","All pups found!","<p>You found all "+map.size+" dogs on this practice board.</p>",[["Another practice puzzle",trainer.newFree],["Back to practice",showSchool]]);return;
    }
    const timedOut=r.status==="expired";
    const text=won?"You found all "+map.size+" dogs in "+P.clockFace(r.ms)+".":timedOut?
      "The countdown ended with "+r.placed.length+" of "+map.size+" dogs found.":"You used all your tries. Have another go or change the settings.";
    const stats=r.misses.length+" mistake"+(r.misses.length===1?"":"s")+" · "+r.hintsUsed+" hint"+(r.hintsUsed===1?"":"s");
    const nextPuzzle=()=>{
      data.config=E.settings(r.config);
      data.layout=E.layout(r.layout);const choices=E.matching(bank,r.config,data.layout);
      data.levelIndex=r.ref.variant?-1:r.pickedLevel && choices.length?choices[(choices.indexOf(r.ref.index)+1)%choices.length]:null;
      data.timeChoice.enabled=!!r.clock.limitMs;
      if(r.clock.limitMs)data.timeChoice.pace=r.clock.pace;
      if(r.clock.pace==="custom")data.timeChoice.minutes=r.clock.limitMs/60000;
      if(data.levelIndex===-1)showSetup();
      start();
    };
    popup("result",won?"All pups found!":timedOut?"Time’s up!":"Out of tries","<p>"+text+"</p><p>"+stats+"</p>",
      won?[[r.pickedLevel?"Next board":"New puzzle",nextPuzzle],["Change difficulty",showSetup]]:
          [["Retry puzzle",()=>start(true)],["Change difficulty",showSetup]]);
  }
  $("start").onclick=()=>{if(data.round && data.round.status==="playing")popup("replace","Start a fresh puzzle?","<p>Starting a new puzzle replaces the one you can currently continue.</p>",[["Start new puzzle",()=>start()],["Keep current puzzle",()=>{}]]);else start();};
  $("resume").onclick=()=>showGame("play");$("back").onclick=()=>{if(screen==="levels")showHome(courseOrigin);else backFromBoard();};
  $("play-levels").onclick=()=>{courseOrigin="play";showLevels();};
  $("practice-levels").onclick=()=>{courseOrigin="practice";showLevels();};
  $("play-tab").onclick=showSetup;$("practice-tab").onclick=showSchool;$("stats-tab").onclick=()=>showHome("stats");
  $("hint-tool").onclick=()=>{taps.reset();sampleTime();if(presentTimeout() || (learning() && trainer.hint()))return;const h=E.hint(map,activeRound);if(h){note(hintText(h));renderGame();save();}};
  $("undo-tool").onclick=()=>{taps.reset();sampleTime();if(presentTimeout())return;if(E.undoMark(activeRound)){if(learning())trainer.resetInspect();note("Last mark undone.");renderGame();save();}};
  $("labels-tool").onclick=()=>{taps.reset();const on=learning()?trainer.toggleLetters():(data.letters=!data.letters);renderGame();save();note(on?"Colour letters on.":"Colour letters off.");};
  $("help").onclick=()=>popup("help","How to play",'<ul><li>Find one dog in each colour.</li><li>Each row and each column holds one dog.</li><li>Dogs cannot touch, even at a corner.</li></ul><h3>Tap to play</h3><p>Tap a tile once to add or clear a mark. Double-tap the same tile to place a dog, even on a mark. On a keyboard, press D on a focused tile to place a dog.</p><p>On a Levels board, <strong>Hint</strong> explains a move you can make. In regular play it highlights a dog. <strong>Undo mark</strong> reverses a pencil mark. <strong>Letters</strong> labels each colour group.</p>',[["Got it",()=>{}]]);
  $("close-sheet").onclick=()=>close();$("veil").onclick=e=>{if(dialog!=="result" && e.target===$("veil"))close();};
  window.dogDokuBack=()=>{
    if(dialog){close();return true;}
    if(screen==="game"){backFromBoard();return true;}
    if(screen==="levels"){showHome(courseOrigin);return true;}
    if(screen==="school" || screen==="stats"){showSetup();return true;}
    if(!$("play-settings").hidden){setCustomPanel(false);$("settings-toggle").focus();return true;}
    if(configuringNew){showSetup();$("resume").focus();return true;}
    return false;
  };
  document.addEventListener("keydown",e=>{
    if(e.key==="Escape" && window.dogDokuBack())e.preventDefault();
    if(e.key==="Tab" && dialog){
      const nodes=$("sheet").querySelectorAll("button"),first=nodes[0],last=nodes[nodes.length-1];
      if(e.shiftKey && (document.activeElement===first || document.activeElement===$("sheet"))){e.preventDefault();last.focus();}
      else if(!e.shiftKey && document.activeElement===last){e.preventDefault();first.focus();}
    }
  });
  const trainer=globalThis.DogDokuPractice.create({
    data:data.practice,normalConfig:()=>data.config,round:()=>activeRound,open:()=>showGame("practice"),
    home:showSchool,layoutOptions,schoolVisible:()=>screen==="school",gestures:taps,save,note,archive,
    confirmFree:startNew=>popup("replace","Replace your practice board?","<p>A new full board will take the place of your saved practice puzzle.</p>",[["Start new board",startNew],["Keep current board",()=>{}]])
  });
  const statsView=globalThis.DogDokuStats.create(data,scope=>{
    if(scope==="levels"){courseOrigin="stats";showLevels();}
    else if(scope==="play")showSetup();
    else{trainer.practicePanel(scope==="lesson"?"lessons":"free");showSchool();}
  });
  renderSetup();
})();
