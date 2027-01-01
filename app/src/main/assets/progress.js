/* Active time and lifetime totals. The three current saves remain live until replaced. */
(() => {
  "use strict";
  const E = globalThis.DogDoku;
  const paces = {relaxed:"Relaxed", brisk:"Brisk", sprint:"Sprint", custom:"Custom"};
  const minute = 60000;
  function clockSettings(value) {
    const prefs = value || {};
    return {
      enabled:prefs.enabled === true,
      pace:Object.keys(paces).includes(prefs.pace) ? prefs.pace : "brisk",
      minutes:Number.isInteger(prefs.minutes) && prefs.minutes >= 1 && prefs.minutes <= 120 ? prefs.minutes : 5
    };
  }
  function clockFor(config, prefs) {
    if (!prefs.enabled) return {pace:"untimed", limitMs:0};
    const base = config.size - 1 + {direct:0,layered:2,chains:3,sets:4,deep:5}[config.logic];
    const minutes = {relaxed:base*2, brisk:base, sprint:Math.ceil(base/2), custom:prefs.minutes};
    return {pace:prefs.pace, limitMs:minutes[prefs.pace]*minute};
  }
  function restoreClock(value) {
    if (value && Object.keys(paces).includes(value.pace) && Number.isInteger(value.limitMs/minute) &&
        value.limitMs >= minute && value.limitMs <= 120*minute) return {pace:value.pace, limitMs:value.limitMs};
    return {pace:"untimed", limitMs:0};
  }
  function advance(round, deltaMs) {
    if (round.status !== "playing" || round.lessonComplete) return;
    round.ms += Math.max(0,deltaMs);
    const limit = round.clock && round.clock.limitMs;
    if (limit && round.ms >= limit) {
      round.ms = limit;
      round.status = "expired";
    }
  }
  function clockFace(ms, remaining=false) {
    const secs = Math.max(0,remaining ? Math.ceil(ms/1000) : Math.floor(ms/1000));
    return String(Math.floor(secs/60)).padStart(2,"0")+":"+String(secs%60).padStart(2,"0");
  }
  function duration(ms) {
    const secs = Math.floor(ms/1000);
    const hours = Math.floor(secs/3600), mins = Math.floor(secs/60)%60;
    return (hours ? hours+"h " : "") + (hours || mins ? mins+"m " : "") + (secs%60)+"s";
  }
  const boardName = index => "Board "+String(index+1).padStart(2,"0");
  function boardTitle(ref){
    if(!ref.variant)return boardName(ref.index);
    let number=0;for(const c of ref.variant)number=(Math.imul(number,31)+c.charCodeAt(0))>>>0;
    return "Fresh "+number.toString(36).toUpperCase();
  }
  function newTotals() {
    return {played:0,won:0,lost:0,expired:0,replaced:0,open:0,correct:0,mistakes:0,hints:0,clean:0,ms:0,bestMs:null};
  }
  function addTotals(total, source) {
    for (const key of Object.keys(total)) {
      if (key !== "bestMs") total[key] += source[key];
    }
    if (source.bestMs !== null && (total.bestMs === null || source.bestMs < total.bestMs)) total.bestMs = source.bestMs;
    return total;
  }
  function snapshot(scope, round, replacing=false) {
    if (!round) return null;
    const {size,logic} = round.config;
    const lesson = round.lessonId || "";
    const difficulty = scope === "play" ? E.presetName(round.config) : "";
    const stage = scope==="levels" ? globalThis.DogDokuCourse.get(round.courseId) : null;
    const pace = (scope === "play" || stage) && round.clock ? round.clock.pace : "untimed";
    const totals = newTotals();
    let outcome = round.status;
    if (scope === "lesson") outcome = round.lessonComplete ? "won" : "playing";
    if (outcome === "playing") outcome = replacing ? "replaced" : "open";
    totals.played = 1;
    totals[outcome] = 1;
    totals.ms = round.ms;
    if (scope !== "lesson") {
      totals.correct = round.placed.length-(stage ? stage.given.length : 0);
      totals.mistakes = round.misses.length;
      totals.hints = round.hintsUsed;
      totals.clean = outcome === "won" && !totals.mistakes ? 1 : 0;
    }
    if (outcome === "won" && !round.partialTime) totals.bestMs = round.ms;
    return {scope,difficulty,size,logic,index:round.ref.index,variant:round.ref.variant || "",pace,lesson,courseId:stage?stage.id:"",totals};
  }
  function archive(history, scope, round) {
    const entry = snapshot(scope,round,true);
    if (!entry) return;
    const key = [scope,entry.difficulty,entry.size,entry.logic,entry.index,entry.pace,entry.lesson,entry.courseId].join("/")+(entry.variant?"/"+entry.variant:"");
    if (history[key]) addTotals(history[key].totals,entry.totals);
    else history[key] = entry;
  }
  function report(data, scope, difficulty="all", pace="all") {
    const entries = Object.values(data.history).concat([
      snapshot("play",data.round),snapshot("free",data.practice.free),snapshot("lesson",data.practice.lesson)
    ], Object.values(data.practice.levels || {}).map(r=>snapshot("levels",r)));
    const summary = newTotals(), groups = new Map(), levels = new Map();
    const lessons = globalThis.DOG_DOKU_LESSONS;
    for (const entry of entries) {
      if (!entry || entry.scope !== scope) continue;
      if (scope === "play" && difficulty !== "all" && entry.difficulty !== difficulty) continue;
      if ((scope === "play" || scope==="levels") && pace !== "all" && !(pace === "timed" ? entry.pace !== "untimed" : entry.pace === pace)) continue;
      const lesson = scope === "lesson" && lessons.find(item => item.id === entry.lesson);
      const stage = scope === "levels" && globalThis.DogDokuCourse.get(entry.courseId);
      const group = stage ? stage.chapter : lesson ? lesson.group : scope === "play" ? entry.difficulty : E.logicNames[entry.logic];
      const key = stage ? stage.id : lesson ? lesson.id : [entry.size,entry.logic,entry.index,entry.variant || ""].join("/");
      if (!groups.has(group)) groups.set(group,{label:group,totals:newTotals()});
      if (!levels.has(key)) levels.set(key,{
        label:stage ? globalThis.DogDokuCourse.label(stage) : lesson ? lesson.title : boardTitle(entry),
        context:stage ? stage.title : lesson ? lesson.group : entry.size+" × "+entry.size+" · "+E.logicNames[entry.logic],
        order:stage ? stage.number : lesson ? lessons.indexOf(lesson) : entry.size*1000+Object.keys(E.logicNames).indexOf(entry.logic)*100+entry.index,
        totals:newTotals()
      });
      addTotals(summary,entry.totals);
      addTotals(groups.get(group).totals,entry.totals);
      addTotals(levels.get(key).totals,entry.totals);
    }
    const groupOrder=scope === "play" ? Object.keys(E.presets).concat("Custom") :
      scope === "free" ? Object.values(E.logicNames) : scope === "levels" ? globalThis.DogDokuCourse.all.map(s=>s.chapter) : ["Basics","Combine clues","Deeper moves"];
    return {summary,groups:Array.from(groups.values()).sort((a,b)=>groupOrder.indexOf(a.label)-groupOrder.indexOf(b.label)),
      levels:Array.from(levels.values()).sort((a,b)=>a.order-b.order)};
  }
  function accuracy(totals) {
    const attempts=totals.correct+totals.mistakes;
    return attempts ? Math.round(totals.correct/attempts*100)+"%" : "No guesses";
  }
  const api = {paces,clockSettings,clockFor,restoreClock,advance,clockFace,duration,boardName,boardTitle,archive,report,accuracy};
  globalThis.DogDokuProgress = api;
  if (typeof module !== "undefined") module.exports = api;
})();
