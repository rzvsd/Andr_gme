import { createRequire } from "node:module";
const { chromium } = createRequire("/home/user/Andr_gme/")("playwright");
const out="/home/user/Andr_gme/harness/evidence/T-404"; const [w,h,tag]=[Number(process.argv[2]??844),Number(process.argv[3]??390),process.argv[4]??"844x390"];
const b = await chromium.launch(); const page = await b.newPage({ viewport: { width: w, height: h } });
const errs=[]; page.on("pageerror",e=>errs.push(String(e)));
await page.goto("http://localhost:5173/"); await page.waitForFunction(()=>window.__game,null,{timeout:60000}); await page.waitForTimeout(1500);
await page.evaluate(()=>window.__game.switchScene("versus",{level:1}));
await page.waitForFunction(()=>window.__game.currentScene?.world?.p1,null,{timeout:20000}); await page.waitForTimeout(700);
const S=()=>page.evaluate(()=>{const s=window.__game.currentScene; return {phase:s.phase, step:s.lesson?.step, roundT:+s.roundT.toFixed(1), asleep:+s.world.bots[0].asleep.toFixed(2), bx:+s.world.bots[0].x.toFixed(1), px:+s.world.p1.x.toFixed(1), weapons:[s.world.p1.weapon,s.world.bots[0].weapon], tips:JSON.parse(localStorage.getItem("bullet-dodge-arena:progress_v1")??"{}").seenTips};});
await page.screenshot({path:`${out}/1-intro-${tag}.png`});
await page.waitForFunction(()=>window.__game.currentScene.phase==="play",null,{timeout:15000}); await page.waitForTimeout(500);
await page.screenshot({path:`${out}/2-dark-${tag}.png`}); console.log("dark",JSON.stringify(await S()));
// real taps on the canvas, at the places of the two keys
const pos=await page.evaluate(async()=>{const T=await import("/src/theme/tokens.js"); const s=window.__game.currentScene; const m=(await import("/src/ui/uiUtils.js")).designBoxTransform ?? T.designBoxTransform; const t=m(s.width,s.height); const p=(c)=>[c.x*t.scale+t.offsetX,c.y*t.scale+t.offsetY]; return {jump:p(s.ctl.jump),shoot:p(s.ctl.shoot)};});
const tap=async(k)=>{ await page.mouse.move(...pos[k]); await page.mouse.down(); await page.waitForTimeout(40); await page.mouse.up(); };
if (tag==="844x390") { await page.keyboard.down("ArrowLeft"); await page.waitForTimeout(250); await page.keyboard.up("ArrowLeft"); await tap("shoot"); await page.waitForTimeout(900); await tap("shoot"); await page.waitForTimeout(700); console.log("two shots the other way",JSON.stringify(await S())); await page.screenshot({path:`${out}/3-missed-${tag}.png`}); await page.keyboard.down("ArrowRight"); await page.waitForTimeout(250); await page.keyboard.up("ArrowRight"); }
await tap("shoot");
await page.waitForTimeout(500); await page.screenshot({path:`${out}/4-light-${tag}.png`}); console.log("one shot",JSON.stringify(await S()));
await page.waitForFunction(()=>window.__game.currentScene.lesson?.step!=="light",null,{timeout:15000}); await page.waitForTimeout(400); await page.screenshot({path:`${out}/5-find-${tag}.png`}); console.log("find",JSON.stringify(await S()));
await page.waitForFunction(()=>window.__game.currentScene.lesson?.done!==false,null,{timeout:15000}); await page.waitForTimeout(1000); console.log("after",JSON.stringify(await S()));
console.log("errors",JSON.stringify(errs)); await b.close();
