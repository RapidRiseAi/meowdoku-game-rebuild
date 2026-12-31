(() => {
  "use strict";
  const P = globalThis.DogDokuProgress;
  const $ = id => document.getElementById(id);
  const scopes = {play:"Play",levels:"Levels",free:"Free practice",lesson:"Lessons"};
  const count = (n,one,many=one+"s") => n+" "+(n===1?one:many);
  function create(data,openMode) {
    let scope="play",filtersOpen=false,byLevel=false;
    const clockFilters={play:"all",levels:"all"};
    for (const [value,label] of Object.entries(scopes)) $("stat-activity").add(new Option(label,value));
    $("stat-activity").onchange=()=>{
      if(scope in clockFilters)clockFilters[scope]=$("stat-pace").value;
      scope=$("stat-activity").value;$("stat-pace").value=clockFilters[scope] || "all";
      filtersOpen=false;byLevel=scope==="levels" || scope==="lesson";render();
    };
    $("stat-filter-toggle").onclick=()=>{filtersOpen=!filtersOpen;render();};
    $("stat-group-title").onclick=()=>{byLevel=false;render();};
    $("stat-level-title").onclick=()=>{byLevel=true;render();};
    $("stat-difficulty").onchange=render;
    $("stat-pace").onchange=render;
    function list(target,rows,isLesson) {
      const container=$(target);
      container.textContent="";
      for(const row of rows){
        const item=document.createElement("li"), left=document.createElement("div"), right=document.createElement("div");
        const label=document.createElement("strong"), detail=document.createElement("small"), time=document.createElement("b");
        label.textContent=row.context ? row.label+" · "+row.context : row.label;
        const totals=row.totals;
        detail.textContent=totals.played+" played · "+totals.won+(isLesson?" completed":" won · "+count(totals.mistakes,"mistake"));
        time.textContent=P.duration(totals.ms);time.setAttribute("aria-label","Active time "+time.textContent);
        left.appendChild(label);left.appendChild(detail);right.appendChild(time);
        if(totals.bestMs!==null){
          const best=document.createElement("small");best.textContent="Best "+P.duration(totals.bestMs);right.appendChild(best);
        }
        item.appendChild(left);item.appendChild(right);container.appendChild(item);
      }
    }
    function render() {
      const lesson=scope==="lesson",play=scope==="play",levels=scope==="levels";
      const canFilter=play || levels;
      $("stat-filter-toggle").hidden=!canFilter;
      $("stat-filter-toggle").setAttribute("aria-expanded",String(canFilter && filtersOpen));
      $("stat-filters").hidden=!canFilter || !filtersOpen;$("stat-difficulty").parentElement.hidden=!play;
      const filterCount=Number(play && $("stat-difficulty").value!=="all")+Number(canFilter && $("stat-pace").value!=="all");
      $("stat-filter-name").textContent=filterCount?"Filters ("+filterCount+")":"Filters";
      const report=P.report(data,scope,$("stat-difficulty").value,$("stat-pace").value),s=report.summary;
      $("stat-played").textContent=s.played;$("stat-wins").textContent=s.won;
      $("stat-win-label").textContent=lesson?"Completed":"Wins";
      $("stat-accuracy-box").hidden=lesson;$("stat-accuracy").textContent=P.accuracy(s);
      $("stat-time").textContent=P.duration(s.ms);
      $("stat-cards").hidden=!s.played;$("stat-empty-wrap").hidden=!!s.played;
      const emptyCopy={play:"Play a puzzle to start tracking your time and accuracy.",levels:"Play a guided level to see how you do at each technique.",free:"Start a practice board to track your guesses and playing time.",lesson:"Try a short lesson to start tracking your learning time."};
      $("stat-empty").textContent=filterCount?"No games match these filters.":emptyCopy[scope];
      $("stat-empty-action").textContent=filterCount?"Clear filters":{play:"Go to Play",levels:"Explore levels",free:"Open free practice",lesson:"Explore lessons"}[scope];
      $("stat-empty-action").onclick=()=>{
        if(!filterCount){openMode(scope);return;}
        if(play)$("stat-difficulty").value="all";
        $("stat-pace").value="all";render();
      };
      $("stat-breakdown").hidden=!s.played;
      $("stat-skill").hidden=lesson;
      $("stat-skill").textContent=count(s.mistakes,"mistake")+" · "+count(s.clean,"mistake-free win")+" · "+count(s.hints,"hint");
      const outcomes=[];
      if(s.open)outcomes.push(s.open+" in progress");
      if(s.lost)outcomes.push(s.lost+" out of tries");
      if(s.expired)outcomes.push(s.expired+" timed out");
      if(s.replaced)outcomes.push(s.replaced+" replaced");
      $("stat-outcomes").textContent=outcomes.join(" · ");$("stat-outcomes").hidden=!outcomes.length;
      $("stat-group-title").textContent=levels?"By chapter":lesson?"By topic":play?"By difficulty":"By deduction";
      $("stat-level-title").textContent=levels?"By level":lesson?"By lesson":"By board";
      $("stat-group-title").setAttribute("aria-pressed",String(!byLevel));$("stat-level-title").setAttribute("aria-pressed",String(byLevel));
      $("stat-groups").hidden=byLevel;$("stat-levels").hidden=!byLevel;
      const key=byLevel?$("stat-level-title").textContent:$("stat-group-title").textContent;
      $("stat-row-label").textContent=key.charAt(3).toUpperCase()+key.slice(4);
      list("stat-groups",report.groups,lesson);list("stat-levels",report.levels,lesson);
      $("stat-method").textContent=lesson?"Time counts while a lesson is open and unfinished.":
        "Accuracy is correct dog placements divided by all dog guesses. Pencil marks are free.";
    }
    return {render};
  }
  globalThis.DogDokuStats={create};
})();
