(() => {
  "use strict";
  const E=globalThis.DogDoku,C=globalThis.DogDokuCoach,lessons=globalThis.DOG_DOKU_LESSONS;
  const $=id=>document.getElementById(id);
  const basics=["row","column","colour","corner"];
  const getLesson=id=>lessons.find(l=>l.id===id);
  function prompt(m,l){
    const step=l.step,t=step.targets[0],dog=step.refs[0],at=i=>C.coord(i,m.n);
    if(basics.includes(l.id)){
      if(l.id==="corner")return "Mark a tile that would touch the dog at "+at(dog)+" diagonally.";
      const axis=["row","column","colour"].indexOf(l.id);
      return "The dog at "+at(dog)+" uses "+C.name(m,m.ids[dog][axis])+". Mark another tile in that "+l.id+".";
    }
    if(l.id==="only")return "Find the last available tile in "+C.name(m,step.g)+" and double-tap it to place its dog.";
    if(l.id==="assume")return "Imagine a dog at "+at(t)+". Follow its consequences, then mark the tile if the board stops working.";
    if(l.id==="overlap")return "Look at all remaining options in "+C.name(m,step.g)+". Mark one outside tile that every option would block.";
    if(l.id==="pair" || l.id==="triple")return "The dogs in "+step.groups.map(g=>C.name(m,g)).join(", ")+" reserve "+step.bins.map(g=>C.name(m,g)).join(", ")+". Mark one outside tile that would take a reserved space.";
    return C.name(m,step.g)[0].toUpperCase()+C.name(m,step.g).slice(1)+" is confined to "+C.name(m,step.dest)+". Mark another tile in "+C.name(m,step.dest)+" that must stay empty.";
  }
  function lessonReason(m,l,t){
    const step=l.step;
    if(basics.includes(l.id))return C.direct(m,step.refs[0],t,l.id);
    if(l.id==="assume")return C.assumption(m,l.placed,l.excluded,t);
    return C.wording(m,step,t);
  }
  function create(api){
    const p=api.data,bank=globalThis.DOG_DOKU_BOARDS;
    const course=globalThis.DogDokuCourse,path=globalThis.DogDokuPath,progress=globalThis.DogDokuProgress;
    p.layout=E.layout(p.layout);p.generated=Array.isArray(p.generated)?p.generated:[];
    p.levelClock=progress.clockSettings(p.levelClock);
    p.completedLevels=Array.from(new Set((Array.isArray(p.completedLevels)?p.completedLevels:[]).filter(id=>course.get(id))
      .concat(Object.values(p.levels).filter(r=>r.status==="won").map(r=>r.courseId))));
    p.explain=p.explain===true;p.letters=p.letters!==false;
    p.done=Array.isArray(p.done)?p.done.filter(id=>getLesson(id)):[];
    p.bags=p.bags && typeof p.bags==="object"?p.bags:{};
    p.config=E.settings(p.config || api.normalConfig());
    let topic=["Basics","Combine clues","Deeper moves"].includes(p.topic)?p.topic:"Basics";
    let panel="",openedChapter=null,makeRequest=0;
    function practicePanel(name){
      makeRequest++;panel=name;
      $("short-panel").hidden=name!=="lessons";$("lessons-toggle").setAttribute("aria-expanded",String(name==="lessons"));
      $("free-panel").hidden=name!=="free";$("free-toggle").setAttribute("aria-expanded",String(name==="free"));
    }
    $("lessons-toggle").onclick=()=>practicePanel(panel==="lessons"?"":"lessons");
    $("free-toggle").onclick=()=>practicePanel(panel==="free"?"":"free");
    let model=null,readProof=null,cacheKey="",inspecting=false,selected=null,related=[],hintTile=null,ignoreTile=null,courseHint=null;
    const lesson=()=>api.round() && getLesson(api.round().lessonId);
    const stage=()=>api.round() && course.get(api.round().courseId);
    const current=()=>p.last==="lesson"?p.lesson:p.last==="levels"?p.levels[p.activeLevel]:p.free;
    function setExplain(value){
      p.explain=value;$("school-explain").setAttribute("aria-checked",String(value));$("auto-explain").setAttribute("aria-checked",String(value));
      if(!value)clearProof();api.save();
    }
    function clearProof(){
      selected=null;related=[];$("proof-card").hidden=true;$("proof-details").open=false;paint();
    }
    function paint(){
      Array.from($("board").children).forEach((cell,i)=>{
        cell.classList.toggle("proof-target",selected===i || hintTile===i);
        cell.classList.toggle("proof-source",related.includes(i) && selected!==i);
      });
      $("inspect").setAttribute("aria-pressed",String(inspecting));$("inspect").textContent=inspecting?"Tap a tile…":"Why this tile?";
    }
    function resetInspect(){inspecting=false;ignoreTile=null;hintTile=null;clearProof();}
    function prepare(m){
      model=C.makeModel(m);readProof=null;cacheKey="";courseHint=null;resetInspect();setExplain(p.explain);
      $("axis-top").textContent="";$("axis-side").textContent="";
      for(let i=0;i<m.size;i++){
        const col=document.createElement("span"),row=document.createElement("span");
        col.textContent=String.fromCharCode(65+i);row.textContent=String(i+1);
        $("axis-top").appendChild(col);$("axis-side").appendChild(row);
      }
      $("board-frame").style.setProperty("--axis-count",m.size);
    }
    function proof(t){
      const r=api.round(),l=lesson();
      if(l && l.step.targets.includes(t))return lessonReason(model,l,t);
      if(courseHint && courseHint.cell===t)return courseHint.reason;
      const k=r.placed.join(",")+"/"+r.misses.join(",");
      if(!readProof || k!==cacheKey){readProof=stage()?path.examine(model,r,stage().rank):C.analyse(model,r.placed,r.misses);cacheKey=k;}
      return readProof(t);
    }
    function display(t,reason){
      selected=t;related=reason.refs || [];hintTile=null;
      $("proof-title").textContent=C.coord(t,model.n)+" · "+reason.title;$("proof-text").textContent=reason.text;
      $("proof-list").textContent="";$("proof-details").open=false;
      const detail=reason.details || [];$("proof-details").hidden=!detail.length;
      for(const line of detail){const item=document.createElement("li");item.textContent=line;$("proof-list").appendChild(item);}
      $("proof-card").hidden=false;paint();
    }
    function intercept(t){
      if(inspecting){
        inspecting=false;display(t,proof(t));ignoreTile={cell:t,time:performance.now()};api.gestures.reset();
        $("proof-card").scrollIntoView({block:"nearest"});
        api.note("");return true;
      }
      if(ignoreTile && ignoreTile.cell===t && performance.now()-ignoreTile.time<350)return true;
      ignoreTile=null;
      if(lesson() && api.round().lessonComplete)return true;
      return false;
    }
    function place(m,r,t){
      const l=lesson();
      if(l && (l.step.action!=="place" || !l.step.targets.includes(t)))return "lessonPlacement";
      return E.placeDog(m,r,t);
    }
    function before(t){return p.explain?proof(t):null;}
    function after(t,result,why){
      hintTile=null;courseHint=null;
      const l=lesson(),r=api.round(),wins=l && l.step.targets.includes(t) &&
        ((l.step.action==="mark" && result==="marked") || (l.step.action==="place" && ["dog","won"].includes(result)));
      if(stage() && result==="won" && !p.completedLevels.includes(r.courseId))p.completedLevels.push(r.courseId);
      if(wins){
        r.lessonComplete=true;if(!p.done.includes(l.id))p.done.push(l.id);
        hintTile=null;api.note("Lesson complete. You can ask why, replay it or pick another.");
      }else if(l && !r.lessonComplete){
        if(result==="lessonPlacement")api.note(l.step.action==="mark"?"This puzzle asks for a mark. Tap a tile once.":"Try the dog that satisfies this lesson’s clue.");
        else if(result==="marked")api.note(l.step.action==="place"?"This lesson asks you to place a dog with a double-tap.":"That mark does not finish this lesson. Try another tile or ask why.");
      }
      if(why)display(t,wins?lessonReason(model,l,t):why);
      else if(!inspecting && !(stage() && selected===t && (result==="marked" || result==="cleared")))clearProof();
      board();api.save();
    }
    function board(){
      const l=lesson(),r=api.round();
      $("coach-tools").hidden=false;$("lesson-task").hidden=!l;
      if(l){
        $("game-title").textContent=l.title;$("game-subtitle").textContent=l.group+" · Short lesson";
        $("lesson-task-title").textContent=r.lessonComplete?"Lesson complete":"Your move";
        $("lesson-prompt").textContent=r.lessonComplete?(l.step.action==="mark"?"You found a tile that can be crossed out.":"You found the forced dog."):prompt(model,l)+(l.excluded.length?" Starting crosses show tiles already ruled out.":"");
        $("lesson-follow").hidden=!r.lessonComplete;
        $("next-lesson").textContent=lessons.indexOf(l)===lessons.length-1?"Back to practice":"Next lesson";
        $("hint-count").textContent="∞";$("hint-tool").disabled=!!r.lessonComplete || !l.step.targets.length;
        $("undo-tool").disabled=!!r.lessonComplete || !r.markHistory.length;
      }else if(stage()){
        const level=stage();$("game-title").textContent=level.title;
        $("game-subtitle").textContent=course.label(level)+" · "+level.size+" × "+level.size+" · "+level.skill;
      }else{$("game-title").textContent="Practice puzzle";$("game-subtitle").textContent=progress.boardTitle(r.ref)+" · "+r.config.size+" × "+r.config.size+" · "+E.logicNames[r.config.logic];}
      paint();
    }
    function hint(){
      if(stage()){
        const r=api.round(),level=stage();courseHint=path.hint(model,r,level.rank);
        if(!courseHint)return true;
        const key=courseHint.action+"/"+courseHint.cell;
        if(r.lastLevelHint!==key){r.hintsUsed++;r.lastLevelHint=key;}
        inspecting=false;api.gestures.reset();display(courseHint.cell,courseHint.reason);
        api.note((courseHint.action==="place"?"Double-tap ":"Mark ")+C.coord(courseHint.cell,model.n)+" when you’re ready.");
        $("proof-card").scrollIntoView({block:"nearest"});api.save();return true;
      }
      const l=lesson();if(!l)return false;
      const available=l.step.targets.find(i=>!api.round().marks.includes(i));
      const t=available===undefined?l.step.targets[0]:available;
      hintTile=t;inspecting=false;api.gestures.reset();
      if(p.explain)display(t,lessonReason(model,l,t));else{clearProof();hintTile=t;paint();}
      api.note((l.step.action==="mark"?"Try marking ":"Try placing a dog at ")+C.coord(t,model.n)+".");return true;
    }
    function startLesson(l,reset=false){
      practicePanel("lessons");topic=l.group;p.topic=l.group;
      if(!reset && p.lesson && p.lesson.lessonId===l.id && !p.lesson.lessonComplete){p.last="lesson";api.open();return;}
      api.archive("lesson",p.lesson);
      const round=E.createRound(l.cfg,l.ref);round.placed=l.placed.slice();round.givenMarks=l.excluded.slice();
      round.lessonId=l.id;round.lessonComplete=false;p.lesson=round;p.last="lesson";api.open();
    }
    async function newFree(){
      if(p.freeSource==="fresh" && !api.schoolVisible()){practicePanel("free");api.home();}
      const c=E.settings({...p.config,lives:0,hints:-1,auto:false}),prefs={...p.layout},request=++makeRequest;
      let ref;
      if(p.freeSource==="fresh"){
        $("free-start").disabled=true;$("practice-count").textContent="Making a fresh puzzle…";
        ref=await E.generateMap(bank,c,prefs,p.generated);
        if(request!==makeRequest || !api.schoolVisible() || panel!=="free")return;
        $("free-start").disabled=false;
        if(!ref){$("practice-count").textContent="No fresh layout found. Try again or choose Shuffle boards.";return;}
      }else ref=E.drawMap(bank,c,p.bags,Math.random,prefs);
      if(!ref)return;
      api.archive("free",p.free);
      p.free=E.createRound(c,ref);p.free.layout=prefs;p.last="free";api.open();
    }
    function replaceFree(){if(p.free && p.free.status==="playing")api.confirmFree(newFree);else newFree();}
    function freeSame(){
      const r=p.free;
      return r && r.status==="playing" && r.config.size===p.config.size && r.config.logic===p.config.logic &&
        E.layout(r.layout).shape===p.layout.shape && E.layout(r.layout).free===p.layout.free && !!r.ref.variant===(p.freeSource==="fresh");
    }
    function startLevel(level,retry=false){
      openedChapter=level.chapter;p.levelCollection=level.pack?"packs":"path";
      const previous=p.levels[level.id];
      if(!previous || previous.status!=="playing" || retry){
        api.archive("levels",previous);
        const cfg=course.config(level),round=E.createRound(cfg,{index:level.number-1,orientation:0});
        round.courseId=level.id;round.placed=level.given.slice();
        round.clock=retry && previous?progress.restoreClock(previous.clock):progress.clockFor(cfg,p.levelClock);
        p.levels[level.id]=round;
      }
      p.activeLevel=level.id;p.last="levels";api.open();
    }
    function levelMenu(){
      const packs=p.levelCollection==="packs",stages=packs?course.extras:course.stages,done=stages.filter(s=>p.completedLevels.includes(s.id)).length;
      $("path-tab").setAttribute("aria-pressed",String(!packs));$("packs-tab").setAttribute("aria-pressed",String(packs));
      $("course-progress-text").textContent=done+" of "+stages.length+" complete";
      $("course-progress").max=stages.length;$("course-progress").value=done;
      $("course-pace").value=p.levelClock.enabled?p.levelClock.pace:"untimed";
      $("course-custom").hidden=$("course-pace").value!=="custom";
      $("course-minutes").value=String(p.levelClock.minutes);
      const recent=course.get(p.activeLevel);
      const levelToPlay=recent && stages.includes(recent) && p.levels[recent.id] && p.levels[recent.id].status==="playing"?recent:
        stages.find(s=>!p.completedLevels.includes(s.id)) || stages[0];
      const saved=p.levels[levelToPlay.id];
      const verb=saved && saved.status==="playing"?"Resume":p.completedLevels.includes(levelToPlay.id)?"Replay":"Start";
      $("course-next-label").textContent=verb+" "+course.label(levelToPlay).toLowerCase()+" · "+levelToPlay.title;
      $("course-next").onclick=()=>startLevel(levelToPlay);
      const list=$("course-list");list.textContent="";let chapter="",section;
      for(const level of stages){
        if(chapter!==level.chapter){
          chapter=level.chapter;
          const members=stages.filter(s=>s.chapter===level.chapter);
          section=document.createElement("details");section.className="chapter";section.dataset.chapter=chapter;
          section.open=(openedChapter===null?levelToPlay.chapter:openedChapter)===chapter;
          const heading=document.createElement("summary"),name=document.createElement("strong"),count=document.createElement("small");
          name.textContent=chapter;count.textContent=members.filter(s=>p.completedLevels.includes(s.id)).length+" / "+members.length;
          heading.appendChild(name);heading.appendChild(count);section.appendChild(heading);list.appendChild(section);
          heading.onclick=e=>{
            e.preventDefault();const target=heading.parentElement;openedChapter=target.open?"":target.dataset.chapter;
            for(const item of list.children)item.open=item.dataset.chapter===openedChapter;
          };
        }
        const button=document.createElement("button"),number=document.createElement("b"),copy=document.createElement("span"),title=document.createElement("strong"),skill=document.createElement("small"),status=document.createElement("small");
        const r=p.levels[level.id],open=r && r.status==="playing",done=p.completedLevels.includes(level.id);
        button.className="course-level";button.dataset.stage=level.id;button.classList.toggle("complete",done);
        number.textContent=String(level.number).padStart(2,"0");title.textContent=level.title;skill.textContent=level.size+" × "+level.size+" · "+level.skill;
        const clock=open?r.clock:progress.clockFor(course.config(level),p.levelClock);
        if(clock && clock.limitMs)skill.textContent+=" · "+progress.clockFace(clock.limitMs-(open?r.ms:0),true)+(open?" left":"");
        status.textContent=open?"Resume":done?"Replay":r?"Retry":"Start";
        copy.appendChild(title);copy.appendChild(skill);button.appendChild(number);button.appendChild(copy);button.appendChild(status);
        button.onclick=()=>startLevel(level);section.appendChild(button);
      }
    }
    function selectCollection(which){p.levelCollection=which;openedChapter=null;levelMenu();api.save();}
    $("path-tab").onclick=()=>selectCollection("path");$("packs-tab").onclick=()=>selectCollection("packs");
    $("course-pace").onchange=()=>{
      const pace=$("course-pace").value;p.levelClock.enabled=pace!=="untimed";
      if(p.levelClock.enabled)p.levelClock.pace=pace;
      levelMenu();api.save();
    };
    $("course-minutes").onchange=()=>{
      const n=$("course-minutes").valueAsNumber;
      if(Number.isFinite(n))p.levelClock.minutes=Math.max(1,Math.min(120,Math.round(n)));
      levelMenu();api.save();
    };
    function home(){
      $("practice-levels-summary").textContent=p.completedLevels.length?p.completedLevels.length+" of "+course.all.length+" complete · Guided puzzle path":"Guided puzzle path · "+course.all.length+" levels";
      $("lesson-progress").textContent=p.done.length?p.done.length+" / "+lessons.length+" completed":lessons.length+" single-move exercises";
      $("topic-tabs").textContent="";$("lesson-list").textContent="";
      for(const name of ["Basics","Combine clues","Deeper moves"]){
        const b=document.createElement("button");b.textContent=name;b.setAttribute("aria-pressed",String(name===topic));
        b.onclick=()=>{topic=name;p.topic=name;home();api.save();};$("topic-tabs").appendChild(b);
      }
      for(const l of lessons.filter(l=>l.group===topic)){
        const b=document.createElement("button");b.className="lesson-option";b.dataset.lesson=l.id;
        const title=document.createElement("strong"),action=document.createElement("small");
        title.textContent=l.title;action.textContent=p.done.includes(l.id)?"Completed · Replay":l.step.action==="place"?"Find the dog":"Find a mark";
        b.appendChild(title);b.appendChild(action);b.onclick=()=>startLesson(l);$("lesson-list").appendChild(b);
      }
      const existing=current();$("school-resume").hidden=!existing || existing.status!=="playing" || existing.lessonComplete;
      if(!$("school-resume").hidden)$("school-resume-label").textContent=existing.courseId?course.label(course.get(existing.courseId))+" · "+course.get(existing.courseId).title:existing.lessonId?getLesson(existing.lessonId).title:existing.config.size+" × "+existing.config.size+" · Full board";
      $("free-start").textContent=freeSame()?"Continue full board":"Practise a full board";$("free-new").hidden=!freeSame();
      const choices=api.layoutOptions("practice",p.config,p.layout);
      $("free-source").value=p.freeSource==="fresh"?"fresh":"shuffle";
      $("practice-count").textContent=choices.length?choices.length+" matching boards. Free dogs have a one-tile colour.":"No matching boards. Adjust free dogs, layout or difficulty.";
      $("free-start").disabled=!choices.length && !freeSame();
      $("free-size").value=String(p.config.size);$("free-logic").value=p.config.logic;
      $("school-explain").setAttribute("aria-checked",String(p.explain));
    }
    for(let n=5;n<=E.maxSize;n++)$("free-size").add(new Option(n+" × "+n,String(n)));
    Object.entries(E.logicNames).forEach(([value,label])=>$("free-logic").add(new Option(label,value)));
    $("practice-shape").onchange=()=>{makeRequest++;p.layout.shape=$("practice-shape").value;home();api.save();};
    $("practice-free").onchange=()=>{makeRequest++;p.layout.free=Number($("practice-free").value);home();api.save();};
    $("free-source").onchange=()=>{makeRequest++;p.freeSource=$("free-source").value;home();api.save();};
    $("free-size").onchange=()=>{makeRequest++;p.config.size=Number($("free-size").value);home();api.save();};
    $("free-logic").onchange=()=>{makeRequest++;p.config.logic=$("free-logic").value;home();api.save();};
    $("free-start").onclick=()=>{if(freeSame()){p.last="free";api.open();}else replaceFree();};$("free-new").onclick=replaceFree;
    $("school-resume").onclick=api.open;
    $("school-explain").onclick=()=>setExplain(!p.explain);$("auto-explain").onclick=()=>{api.gestures.reset();setExplain(!p.explain);api.note(p.explain?"Reasons will appear after your moves.":"Automatic explanations off.");};
    $("inspect").onclick=()=>{api.gestures.reset();inspecting=!inspecting;clearProof();paint();api.note(inspecting?"Choose a tile to see its reasoning. This will not mark it.":"");};
    $("close-proof").onclick=()=>{inspecting=false;clearProof();};
    $("all-lessons").onclick=api.home;$("retry-lesson").onclick=()=>startLesson(lesson(),true);
    $("next-lesson").onclick=()=>{const next=lessons[lessons.indexOf(lesson())+1];if(next)startLesson(next,true);else api.home();};
    return {home,practicePanel,cancelGeneration:()=>{makeRequest++;},levelMenu,startLevel,prepare,board,before,after,intercept,place,hint,current,newFree,lesson,resetInspect,letters:()=>p.letters,toggleLetters:()=>{p.letters=!p.letters;return p.letters;}};
  }
  globalThis.DogDokuPractice={create,prompt,lessonReason};
})();
