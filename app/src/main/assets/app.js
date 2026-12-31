(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const E = globalThis.DogDoku;
  const bank = globalThis.DOG_DOKU_BOARDS;
  const taps = E.taps();
  const storeKey = "dogdoku.game.v2", oldKey = "veldwatch.survey.v1";
  const colours = ["#37c4bb","#ff9978","#ffd067","#8fc8f5","#b193ee","#ff9fbe","#9ad674","#ffb45c","#79d9eb","#c7a4d8"];
  const descriptions = {
    direct:"Find the only possible tile in a row, column or colour.",
    layered:"Combine clues from different groups to rule out tiles.",
    deep:"Try a possible dog in your head and follow its consequences."
  };
  const svg = body => '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">'+body+'</svg>';
  const lines = body => svg('<g stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+body+'</g>');
  const icons = {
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
  data.letters = data.letters === true;
  if (!data.bags || typeof data.bags !== "object" || Array.isArray(data.bags)) data.bags = {};
  if (!data.practice || typeof data.practice!=="object" || Array.isArray(data.practice)) data.practice={};
  let map, activeRound=null, mode="play", screen="setup", dialog=null, oldFocus=null, lastTick=null, foreground=true;
  const learning=()=>screen==="game" && mode==="practice";
  function restore(r) {
    if (!r || !r.config || !r.ref) return false;
    const c=E.settings(r.config), ref=r.ref;
    if (!Object.keys(c).every(k=>c[k]===r.config[k]) || !Number.isInteger(ref.index) ||
        !bank[c.size][c.logic][ref.index] || !Number.isInteger(ref.orientation) || ref.orientation<0 || ref.orientation>7) return false;
    const m=E.mapFrom(bank,c,ref);
    const cell=i=>Number.isInteger(i) && i>=0 && i<m.cells.length;
    if (!["placed","marks","misses"].every(k=>Array.isArray(r[k]) && r[k].every(cell) && new Set(r[k]).size===r[k].length)) return false;
    if (!r.placed.every(i=>m.solution.includes(i)) || !r.misses.every(i=>!m.solution.includes(i)) ||
        !r.marks.every(i=>!r.misses.includes(i) && !r.placed.includes(i))) return false;
    if (!Number.isFinite(r.ms) || r.ms<0 || !Number.isInteger(r.hintsUsed) || r.hintsUsed<0) return false;
    if (r.hint && (!m.solution.includes(r.hint.cell) || r.placed.includes(r.hint.cell))) r.hint=null;
    if (r.hint && (typeof r.hint.reason!=="string" || /habitat|sighting|caracal/i.test(r.hint.reason))) r.hint.reason="This tile holds a dog.";
    r.markHistory=Array.isArray(r.markHistory)?r.markHistory.filter(s=>s && cell(s.cell) && typeof s.wasMarked==="boolean" && !r.placed.includes(s.cell) && !r.misses.includes(s.cell)).slice(-200):[];
    r.status=r.placed.length===c.size?"won":c.lives && r.misses.length>=c.lives?"lost":"playing";
    map=m;return true;
  }
  if (!restore(data.round)) data.round=null;
  if (!restore(data.practice.free)) data.practice.free=null;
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
  function save(){try{localStorage.setItem(storeKey,JSON.stringify(data));}catch(_){/* Keep this session playable when storage is full. */}}
  function elapsed(ms){const s=Math.floor(ms/1000);return Math.floor(s/60).toString().padStart(2,"0")+":"+(s%60).toString().padStart(2,"0");}
  function tick(){
    if (!activeRound || mode!=="play") return;
    if (lastTick!==null){const now=performance.now();activeRound.ms+=Math.max(0,now-lastTick);lastTick=now;}
    const label=elapsed(activeRound.ms);if($("elapsed").textContent!==label)$("elapsed").textContent=label;
  }
  function clockState(){
    tick();lastTick=screen==="game" && mode==="play" && activeRound && activeRound.status==="playing" && !dialog && !document.hidden && foreground?performance.now():null;save();
  }
  let ticks=0;
  setInterval(()=>{if(lastTick!==null){tick();if(++ticks%5===0)save();}},1000);
  window.dogDokuLifecycle=active=>{foreground=active;taps.reset();clockState();};
  document.addEventListener("visibilitychange",()=>{taps.reset();clockState();});
  window.addEventListener("pagehide",()=>{taps.reset();tick();save();});

  function option(group,label,value,activate){
    const b=document.createElement("button");b.textContent=label;b.dataset.value=String(value);
    b.onclick=()=>activate(value);$(group).appendChild(b);return b;
  }
  Object.keys(E.presets).forEach((name,i)=>{
    const b=option("presets",name,name,v=>{data.config=E.settings(E.presets[v]);renderSetup();});
    b.className="preset";b.innerHTML='<span class="level-paws" aria-hidden="true">'+icons.paw.repeat(i+1)+'</span>'+name;
  });
  function change(k,v){data.config[k]=v;renderSetup();}
  for(const [k,v] of Object.entries(E.logicNames))option("logic",v,k,value=>change("logic",value));
  for(const v of [1,3,5,0])option("lives",v?String(v):"Unlimited",v,value=>change("lives",value));
  for(const v of [0,1,3,-1])option("hints",v<0?"Unlimited":String(v),v,value=>change("hints",value));
  $("smaller").onclick=()=>change("size",Math.max(5,data.config.size-1));
  $("larger").onclick=()=>change("size",Math.min(10,data.config.size+1));
  $("auto").onclick=()=>change("auto",!data.config.auto);
  $("assist-toggle").onclick=()=>{const open=$("assists").hidden;$("assists").hidden=!open;$("assist-toggle").setAttribute("aria-expanded",String(open));};
  function select(id,v){$(id).querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.value===String(v))));}
  function renderSetup(){
    const c=data.config,p=E.presetName(c);
    select("presets",p);select("logic",c.logic);select("hints",c.hints);select("lives",c.lives);
    $("custom").hidden=p!=="Custom";$("auto").setAttribute("aria-checked",String(c.auto));
    $("size-value").textContent=c.size+" × "+c.size;$("size-caption").textContent=c.size+" dogs to find";
    $("smaller").disabled=c.size===5;$("larger").disabled=c.size===10;$("logic-caption").textContent=descriptions[c.logic];
    const lives=c.lives?c.lives+" mistake"+(c.lives===1?"":"s"):"Unlimited mistakes";
    const hints=c.hints<0?"unlimited hints":c.hints===0?"no hints":c.hints+" hint"+(c.hints===1?"":"s");
    $("assist-summary").textContent=lives+" · "+hints+" · auto "+(c.auto?"on":"off");
    const r=data.round;$("resume").hidden=!r || r.status!=="playing";
    if(!$("resume").hidden)$("resume-summary").textContent=r.config.size+" × "+r.config.size+" · "+E.logicNames[r.config.logic]+" · "+r.placed.length+"/"+r.config.size+" dogs";
    save();
  }
  function layoutBoard(){
    const board=$("board"),n=map.size;
    board.style.setProperty("--n",n);
    board.style.setProperty("--gap",n>=9?"3px":"4px");
    board.style.setProperty("--tile-radius",n>=9?"7px":n>=7?"9px":"12px");
    if(!CSS.supports("aspect-ratio","1"))board.style.height=board.getBoundingClientRect().width+"px";
  }
  window.addEventListener("resize",()=>{if(screen==="game")layoutBoard();});
  function buildBoard(){
    const board=$("board");board.textContent="";layoutBoard();
    map.cells.forEach((colour,i)=>{
      const cell=document.createElement("button");cell.className="tile";cell.dataset.cell=String(i);
      cell.style.setProperty("--cell-colour",colours[colour]);cell.setAttribute("aria-keyshortcuts","D");
      const id=document.createElement("span"),token=document.createElement("span");
      id.className="region";id.textContent=letter(colour);id.setAttribute("aria-hidden","true");
      token.className="token";token.setAttribute("aria-hidden","true");cell.appendChild(id);cell.appendChild(token);
      board.appendChild(cell);
    });
  }
  function renderGame(){
    const r=activeRound,c=r.config;
    $("game-title").textContent=E.presetName(c)+" puzzle";$("game-subtitle").textContent=c.size+" × "+c.size+"  ·  "+E.logicNames[c.logic];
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
      else if(r.givenMarks && r.givenMarks.includes(i)){state="dot";description="starting exclusion";}
      else if(r.marks.includes(i)){state="cross";description="marked";}
      else if(E.autoExcluded(map,r,i)){state="dot";description="automatically marked";}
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
    tick();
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
    save();
    if((result==="won" || result==="lost") && !activeRound.lessonId){taps.reset();clockState();showResult();}
  }
  function tapCell(cell,keyboardDog=false){
    if(dialog || screen!=="game" || (learning() && trainer.intercept(cell)))return;
    const reason=learning()?trainer.before(cell):null;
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
    tick();lastTick=null;mode=which;activeRound=which==="practice"?trainer.current():data.round;
    if(!activeRound){showHome(which);return;}
    map=E.mapFrom(bank,activeRound.config,activeRound.ref);screen="game";
    document.body.classList.add("in-game");document.body.classList.toggle("in-practice",learning());
    document.body.classList.toggle("in-lesson",!!activeRound.lessonId);
    $("back").hidden=false;$("back").setAttribute("aria-label",learning()?"Back to practice":"Back to puzzle setup");
    $("mode-tabs").hidden=true;$("school").hidden=true;$("setup").hidden=true;$("game").hidden=false;
    $("coach-tools").hidden=!learning();$("lesson-task").hidden=!activeRound.lessonId;
    taps.reset();pointer=null;lastPointer=null;
    buildBoard();if(learning())trainer.prepare(map);renderGame();
    note(activeRound.hint?hintText(activeRound.hint):"");window.scrollTo(0,0);clockState();
  }
  function showHome(which="play"){
    tick();lastTick=null;activeRound=null;mode=which;screen=which==="practice"?"school":"setup";
    taps.reset();pointer=null;lastPointer=null;document.body.classList.remove("in-game","in-practice","in-lesson");
    $("back").hidden=true;$("game").hidden=true;$("mode-tabs").hidden=false;
    $("setup").hidden=screen!=="setup";$("school").hidden=screen!=="school";
    $("play-tab").setAttribute("aria-pressed",String(screen==="setup"));$("practice-tab").setAttribute("aria-pressed",String(screen==="school"));
    if(screen==="school")trainer.home();else renderSetup();
    window.scrollTo(0,0);clockState();
  }
  const showSetup=()=>showHome("play"),showSchool=()=>showHome("practice");
  function start(retry=false){
    const c=retry?data.round.config:E.settings(data.config),ref=retry?data.round.ref:E.drawMap(bank,c,data.bags);
    data.round=E.createRound(c,ref);map=E.mapFrom(bank,c,ref);showGame();
  }
  function popup(kind,title,html,actions){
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
    if(was==="result" && fallback)showHome(mode);else if(oldFocus && !oldFocus.closest("[hidden]"))oldFocus.focus();
  }
  function showResult(){
    const r=activeRound,won=r.status==="won";
    if(learning()){
      popup("result","All pups found!","<p>You found all "+map.size+" dogs on this practice board.</p>",[["Another practice puzzle",trainer.newFree],["Back to practice",showSchool]]);return;
    }
    const text=won?"You found all "+map.size+" dogs in "+elapsed(r.ms)+".":"You used all your tries. Have another go or change the settings.";
    const stats=r.misses.length+" mistake"+(r.misses.length===1?"":"s")+" · "+r.hintsUsed+" hint"+(r.hintsUsed===1?"":"s");
    popup("result",won?"All pups found!":"Out of tries","<p>"+text+"</p><p>"+stats+"</p>",
      won?[["New puzzle",()=>{data.config=E.settings(r.config);start();}],["Change difficulty",showSetup]]:
          [["Retry puzzle",()=>start(true)],["Change difficulty",showSetup]]);
  }
  $("start").onclick=()=>{if(data.round && data.round.status==="playing")popup("replace","Start a fresh puzzle?","<p>Starting a new puzzle replaces the one you can currently continue.</p>",[["Start new puzzle",()=>start()],["Keep current puzzle",()=>{}]]);else start();};
  $("resume").onclick=()=>showGame("play");$("back").onclick=()=>showHome(mode);
  $("play-tab").onclick=showSetup;$("practice-tab").onclick=showSchool;
  $("hint-tool").onclick=()=>{taps.reset();if(learning() && trainer.hint())return;const h=E.hint(map,activeRound);if(h){note(hintText(h));renderGame();save();}};
  $("undo-tool").onclick=()=>{taps.reset();if(E.undoMark(activeRound)){if(learning())trainer.resetInspect();note("Last mark undone.");renderGame();save();}};
  $("labels-tool").onclick=()=>{taps.reset();const on=learning()?trainer.toggleLetters():(data.letters=!data.letters);renderGame();save();note(on?"Colour letters on.":"Colour letters off.");};
  $("help").onclick=()=>popup("help","How to play",'<ul><li>Find one dog in each colour.</li><li>Each row and each column holds one dog.</li><li>Dogs cannot touch, even at a corner.</li></ul><h3>Tap to play</h3><p>Tap a tile once to add or clear a mark. Double-tap the same tile to place a dog, even on a mark. On a keyboard, press D on a focused tile to place a dog.</p><p><strong>Hint</strong> highlights a correct tile. <strong>Undo mark</strong> reverses a pencil mark. <strong>Letters</strong> labels each colour group.</p>',[["Got it",()=>{}]]);
  $("close-sheet").onclick=()=>close();$("veil").onclick=e=>{if(dialog!=="result" && e.target===$("veil"))close();};
  window.dogDokuBack=()=>{if(dialog){close();return true;}if(screen==="game"){showHome(mode);return true;}if(screen==="school"){showSetup();return true;}return false;};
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
    home:showSchool,gestures:taps,save,note,
    confirmFree:startNew=>popup("replace","Replace your practice board?","<p>A new full board will take the place of your saved practice puzzle.</p>",[["Start new board",startNew],["Keep current board",()=>{}]])
  });
  renderSetup();
})();
