(() => {
  "use strict";
  const P = globalThis.DogDokuProgress;
  const $ = id => document.getElementById(id);
  const scopes = {play:"Play",levels:"Levels",free:"Free practice",lesson:"Lessons"};
  const count = (n,one,many=one+"s") => n+" "+(n===1?one:many);
  function create(data) {
    let scope="play";
    for (const [value,label] of Object.entries(scopes)) {
      const button=document.createElement("button");
      button.textContent=label;button.dataset.value=value;
      button.onclick=()=>{scope=value;render();};
      $("stat-scopes").appendChild(button);
    }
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
      $("stat-filters").hidden=!play && !levels;$("stat-difficulty").parentElement.hidden=!play;
      Array.from($("stat-scopes").children).forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.value===scope)));
      const report=P.report(data,scope,$("stat-difficulty").value,$("stat-pace").value),s=report.summary;
      $("stat-played").textContent=s.played;$("stat-wins").textContent=s.won;
      $("stat-win-label").textContent=lesson?"Completed":"Wins";
      $("stat-accuracy-box").hidden=lesson;$("stat-accuracy").textContent=P.accuracy(s);
      $("stat-time").textContent=P.duration(s.ms);
      $("stat-empty").hidden=!!s.played;
      $("stat-empty").textContent=play || levels?"No games match these settings yet.":"Your "+(lesson?"short lessons":"practice boards")+" will appear here as you play.";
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
      list("stat-groups",report.groups,lesson);list("stat-levels",report.levels,lesson);
      $("stat-method").textContent=lesson?"Time counts while a lesson is open and unfinished.":
        "Accuracy is correct dog placements divided by all dog guesses. Pencil marks are free.";
    }
    return {render};
  }
  globalThis.DogDokuStats={create};
})();
