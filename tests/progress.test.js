"use strict";
const test=require("node:test"), assert=require("node:assert/strict");
const E=require("../app/src/main/assets/engine.js");
require("../app/src/main/assets/lessons.js");
const P=require("../app/src/main/assets/progress.js");
const fresh=()=>({history:{},round:null,practice:{free:null,lesson:null}});
const game=(index=0,config=E.presets.Easy)=>E.createRound(config,{index,orientation:0});

test("countdowns cover every puzzle size, accept a personal limit and round up the time remaining",()=>{
  for(let size=5;size<=E.maxSize;size++)for(const logic of Object.keys(E.logicNames)){
    const times=Object.keys(P.paces).map(pace=>P.clockFor({size,logic},P.clockSettings({enabled:true,pace,minutes:17})).limitMs);
    assert.ok(times[0]>times[1] && times[1]>times[2] && times[2]>=60000);
    assert.equal(times[3],17*60000);
    assert.equal(P.clockFor({size,logic},P.clockSettings({})).limitMs,0);
  }
  assert.equal(P.clockFace(1,true),"00:01");
  assert.equal(P.clockFace(59999,true),"01:00");
  assert.equal(P.clockFace(59999),"00:59");
  assert.equal(P.clockSettings({minutes:0,pace:"invalid"}).minutes,5);
  assert.equal(P.restoreClock({pace:"sprint",limitMs:10}).limitMs,0);
  assert.equal(P.restoreClock().pace,"untimed");
});

test("expiry is exact, terminal and capped, including at a resumed boundary",()=>{
  const r=game();r.clock=P.clockFor(r.config,{enabled:true,pace:"custom",minutes:1});
  P.advance(r,59999);assert.equal(r.status,"playing");
  P.advance(r,0);P.advance(r,-5000);assert.equal(r.ms,59999);
  const restored=JSON.parse(JSON.stringify(r));P.advance(restored,1);
  assert.equal(restored.status,"expired");P.advance(restored,7000);assert.equal(restored.ms,60000);
  r.ms=200000;P.advance(r,0);assert.equal(r.status,"expired");assert.equal(r.ms,60000);
  const solved=game();solved.status="won";P.advance(solved,1234);assert.equal(solved.ms,0);
});

test("live, retried, replaced and finished attempts are counted once under the right filters",()=>{
  const data=fresh();
  const a=game(3);a.clock={pace:"brisk",limitMs:240000};a.placed=[1,8];a.misses=[0];a.ms=12700;
  data.round=a;
  assert.equal(P.report(data,"play").summary.open,1);
  assert.deepEqual(P.report(data,"play"),P.report(JSON.parse(JSON.stringify(data)),"play"));
  P.archive(data.history,"play",a);
  const b=game(3);b.clock=a.clock;b.ms=19000;b.status="won";b.placed=[1,8,14,15,22];b.hintsUsed=1;
  data.round=b;
  let report=P.report(data,"play","Easy","timed");
  assert.equal(report.levels.length,1);assert.equal(report.levels[0].label,"Board 04");
  assert.equal(report.summary.ms,31700);assert.equal(report.summary.won,1);assert.equal(report.summary.replaced,1);
  assert.equal(report.summary.clean,1);assert.equal(report.summary.hints,1);assert.equal(report.summary.bestMs,19000);
  assert.equal(P.accuracy(report.summary),"88%");assert.equal(P.report(data,"play","Easy","untimed").summary.played,0);
  P.archive(data.history,"play",b);
  const c=game(4,E.presets.Expert);c.clock={pace:"sprint",limitMs:360000};P.advance(c,390000);
  data.round=c;
  report=P.report(data,"play");assert.equal(report.summary.played,3);assert.equal(report.summary.expired,1);
  assert.equal(report.groups.length,2);assert.equal(report.levels.length,2);
  assert.equal(P.report(data,"play","Expert","sprint").summary.ms,360000);
  assert.equal(P.report(data,"play","Medium").summary.played,0);
});

test("identical level numbers in different pools remain distinct and practice stays independent",()=>{
  const data=fresh();const a=game(2);a.status="lost";a.misses=[1,2,3,4,5];
  P.archive(data.history,"play",a);
  data.round=game(2,E.presets.Medium);
  const full=game(2);full.placed=[0];full.ms=10000;data.practice.free=full;
  const l=game(2);l.lessonId="row";l.lessonComplete=true;l.ms=4321;l.placed=[2];data.practice.lesson=l;
  const play=P.report(data,"play");
  assert.equal(play.levels.length,2);assert.equal(play.summary.lost,1);assert.equal(play.summary.open,1);
  assert.equal(play.summary.correct,0);assert.equal(play.summary.mistakes,5);
  assert.equal(P.report(data,"free").summary.ms,10000);
  let lesson=P.report(data,"lesson");assert.equal(lesson.levels[0].label,"One per row");
  assert.equal(lesson.summary.correct,0);assert.equal(lesson.summary.won,1);
  P.advance(l,1000);assert.equal(l.ms,4321);
  l.partialTime=true;lesson=P.report(data,"lesson");assert.equal(lesson.summary.bestMs,null);
  assert.equal(P.accuracy(lesson.summary),"No guesses");
});
