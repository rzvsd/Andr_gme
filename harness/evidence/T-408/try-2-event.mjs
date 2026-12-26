// T-408 try 2: node try-2-event.mjs <width> <height> <outdir> [case,case]. Its helpers are those of try-1-event.mjs.
import { readFileSync } from "node:fs";
const src = readFileSync(new URL("./try-1-event.mjs", import.meta.url), "utf8");
const head = src.slice(0, src.indexOf("const cases={")).replaceAll("/try-1-", "/try-2-").replace(/^import .*$/m, "");
const { createRequire } = await import("node:module");
const AF = Object.getPrototypeOf(async () => {}).constructor;
const cases = {
 // 1. saves whose week lies ahead or is no Monday; the clock really set forward once
 async ahead(h){const {open,say,done,base}=h;
  for(const week of ["2027-02-01","2026-12-28","2026-12-23","2026-99-99"].concat([])){const raw=JSON.stringify({version:2,...base,event:{week,wins:1,losses:4}});const x=await open({raw});await x.tap("event");await x.tap("play");const out=[];
   for(let j=0;j<4;j++){const m=await x.match();await x.finish(3,1,3500);const s=await x.saved();const w=await x.words();out.push([`duel ${m.duel}`,s,w.match(/(NEXT DUEL|PLAY|TRY AGAIN) \|[^|]*/)?.[0]]);if(j<2)await x.tap("rematch");else{await x.tap("menu");await x.tap("play");}}say(week,out);await done(x);}
 },
 async oddsaves(h){const {open,say,done,base}=h;for(const week of ["9999-99-99","0000-00-00"]){const x=await open({raw:JSON.stringify({version:2,...base,event:{week,wins:1}})});await x.tap("event");await x.tap("play");const m=await x.match();await x.finish(3,1,2500);say(week,[m.duel,await x.saved()]);await done(x);}},
 async clock(h){const {open,say,done,base}=h;
  const x=await open({at:"2027-02-03T09:00:00",save:{...base,gift:{day:"2027-02-03",taken:1}}});await x.tap("event");await x.tap("play");await x.match();await x.finish(3,1);say("clock ahead, one won",await x.saved());await x.time("2026-12-26T09:00:00");await x.go("menu");await x.w(1200);await x.tap("event");say("island, clock right",(await x.words()).slice(-200));await x.tap("play");
  for(let j=0;j<4;j++){const m=await x.match();await x.finish(3,1,5000);say(`clock right, win ${j+1}: duel ${m.duel}`,[await x.words(),await x.saved()]);if(j===2)await x.shot("ahead-won3");if(j<2)await x.tap("rematch");else if(j===2){await x.tap("menu");await x.tap("play");}}await done(x);},
 // 2. TRY AGAIN after a lost replay
 async replay(h){const {open,say,done,ev}=h;const W="2026-12-21";
  let x=await open({save:ev(W,2)});await x.tap("event");await x.tap("stop:1",900);say("stop 1 picked",(await x.words()).slice(-120));await x.tap("play");say("starts",(await x.match()).duel);
  for(let j=0;j<2;j++){await x.finish(1,3);say("lost replay of 1",[await x.words(),await x.bad(),await x.saved()]);if(!j)await x.shot("replay-lost");await x.tap("rematch");say("TRY AGAIN starts",(await x.match()).duel);}
  await x.finish(3,1);say("won replay of 1",[await x.words(),await x.saved()]);await x.tap("rematch");say("NEXT DUEL starts",(await x.match()).duel);
  await x.finish(1,3);say("lost the open duel",[await x.words(),await x.saved()]);await x.tap("rematch");say("TRY AGAIN starts",(await x.match()).duel);await done(x);
  x=await open({save:ev(W,3)});await x.tap("event");await x.tap("stop:2",900);await x.tap("play");say("all won, replay starts",(await x.match()).duel);await x.finish(1,3);say("lost replay, event won",[await x.words(),await x.bad()]);await x.shot("replay-lost-allwon");await x.tap("play");say("its key starts",await x.match());await done(x);},
 async playas(h){const {open,say,done,base}=h;
  for(const [n,wins,won] of [["event won with it",2,true],["duel 1 won",0,true],["duel 2 lost",1,false],["replay of all won, lost",3,false]]){const x=await open({save:{...base,event:{week:"2026-12-21",wins,losses:0}}});
   await x.go("event");await x.tap("play");const m=await x.match();await x.finish(won?3:0,won?1:3,7000);say(n,[`duel ${m.duel}`,await x.words(),await x.bad()]);await x.shot("playas-"+wins+won);
   if(await x.at("as")){await x.tap("as",2000);const q=await x.match();say("PLAY AS starts",[q,await x.page.evaluate(()=>window.__game.currentScene.playerKey)]);}else say("PLAY AS","no such key");await done(x);}},
 // 3. the COLOURS page
 async colours(h){const {open,say,done,base}=h;for(const at of ["2026-12-26","2026-12-27","2026-12-28","2027-01-04"]){const x=await open({at:at+"T09:00:00",save:{...base,gift:{day:at,taken:2}}});await x.go("workshop",{tab:"palette"});await x.w(1800);
   const ids=await x.page.evaluate(()=>window.__game.currentScene.controls.map(c=>c.id).filter(i=>/neon|melon|silver/.test(i)));const o={ids};for(const id of ids){await x.tap(id,900);const w=await x.words();o[id]=[w.match(/(COMES|WIN THE EVENT)[^|]*(\|[^|]*)?/g),await x.bad()];await x.shot(`colour-${at}-${id.replace(/\W/g,"")}`);}if(!ids.length)o.words=await x.words(),o.all=await x.page.evaluate(()=>window.__game.currentScene.controls.map(c=>c.id));say(at,o);await done(x);}},
 // 4. a Result open over midnight
 async midnight(h){const {open,say,done,ev,base}=h;for(const [n,wins,won] of [["lost duel 2",1,false],["won duel 1",0,true],["won duel 3",2,true]]){const x=await open({at:"2026-12-27T23:50:00",save:ev("2026-12-21",wins)});await x.tap("event");await x.tap("play");await x.match();await x.finish(won?3:1,won?1:3,5000);await x.time("2026-12-28T00:01:00");await x.w(500);const w=await x.words();const id=(await x.at("rematch"))?"rematch":"play";await x.tap(id,1800);const s=await x.scene();say(n,[w.slice(-90),id,"leads to "+s,s==="event"?await x.words():await x.match()]);
   if(s==="event"){if(wins===1)await x.shot("midnight-event");await x.tap("play");say("PLAY",await x.match());await x.finish(3,1);say("won",await x.saved());await x.tap("rematch");say("then duel",(await x.match()).duel);}await done(x);}
  const x=await open({at:"2026-12-27T23:59:30",save:ev("2026-12-21",1)});await x.tap("event");await x.tap("play");await x.match();await x.time("2026-12-28T00:01:00");await x.finish(1,3,3000);say("duel 2 lost after midnight",[await x.words(),await x.saved()]);await x.tap("rematch");say("key",[await x.scene(),(await x.match())]);await done(x);},
 // 5. the countdown
 async shut(h){const {open,say,done,base}=h;for(const m of [0,1,2]){const x=await open({save:{tutorialDone:true,matches:m,stars:4*m,coins:50*m,levels:"3".repeat(m),wins:m,gift:base.gift}});await x.go("event");say(m+" played",[(await x.words()).match(/PLAY \d[^|]*/)?.[0],await x.bad()]);await x.shot("shut-"+m);
   if(m===1)for(let j=0;j<2;j++){await x.tap("play",1500);await x.match();await x.finish(1,3,3000);await x.go("event");say(`after ${m+j+1}`,[(await x.words()).match(/PLAY \d[^|]*/)?.[0]??"open",await x.bad()]);}await done(x);}},
 // 6. SPY WEEK
 async spy(h){const {open,say,done,base}=h;const d="2027-01-25";const x=await open({at:d+"T09:00:00",save:{...base,gift:{day:d,taken:3}}});say("home",[(await x.words()).slice(0,200),await x.bad()]);await x.tap("event",2500);say("island",[await x.words(),await x.bad()]);await x.shot("spy-island");await x.tap("play",1200);await x.match();await x.shot("spy-match");await x.finish(3,1,3000);say("result",[(await x.words()).slice(0,160),await x.bad()]);await done(x);},
 // what the fixes could break: Result of the other matches
 async others(h){const {open,say,done,base}=h;const run=async(n,payload,a,z,key)=>{const x=await open();await x.go("versus",payload);await x.match();if(n.startsWith("friend"))await x.w(200);
    const r=await x.page.evaluate(([a,z])=>{const s=window.__game.currentScene;s.stats.rounds=[...Array(a).fill(true),...Array(z).fill(false)];return !!s.challenge;},[a,z]);await x.finish(a,z,5000);const w=await x.words();const bad=await x.bad();const ids=await x.page.evaluate(()=>window.__game.currentScene.controls.map(c=>c.id).join(" "));const id=await x.page.evaluate(()=>window.__game.currentScene.controls.find(c=>c.kind==="primary").id);
    const side=n.startsWith("friend: beaten")?"rematch":id;const out=[r,w.slice(-170),bad,ids,"primary "+id];if(side!=="share"){await x.tap(side,1800);out.push([await x.scene(),await x.page.evaluate(()=>{const s=window.__game.currentScene;return{level:s.level?.n??null,event:!!s.event,daily:!!s.daily,challenge:s.challenge??null,map:s.mapId,rank:s.botRank};})]);}else if(await x.at("play")){await x.tap("play",1800);out.push(["PLAY",await x.page.evaluate(()=>({level:window.__game.currentScene.level?.n}))]);}say(n,out);await done(x);};
  await run("level 13 won",{level:13},3,1);await run("level 13 lost",{level:13},1,3);await run("level 5 replayed, lost",{level:5},1,3);await run("level 5 replayed, won",{level:5},3,1);
  await run("daily won",{daily:true},3,1);await run("daily lost",{daily:true},1,3);await run("free duel won",{daily:false,map:"tower",botRank:1},3,1);
  const c={map:"tower",botHero:"zip",botRank:1,twist:null,score:[3,2],rounds:[true,false,true,false,true]};await run("friend: beaten",{challenge:c},3,0);await run("friend: lost",{challenge:c},1,3);},
};
const only = process.argv[5];
const body = `${head.replaceAll("process.argv","argv")}\n return {open,say,done,base,ev,b,live:()=>live};`;
const h = await new AF("createRequire", "argv", body)(createRequire, process.argv);
try { await cases[only](h); } catch (e) { console.log("  SCRIPT ERROR " + only, String(e).slice(0, 400)); }
console.log("requests that left localhost (all stopped here): " + h.live()); await h.b.close();
