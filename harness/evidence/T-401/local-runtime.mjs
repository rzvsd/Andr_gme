// The count server in Cloudflare's local runtime (T-401): npm i miniflare@5 in an empty folder, copy this file there, run it.
import { Miniflare, convertV4MiniflareOptions as v4 } from "miniflare";
import { readFileSync } from "node:fs";
const R="/home/user/Andr_gme/server/play-counts/";
const mf = new Miniflare(v4({ modules: [{ type:"ESModule", path:"worker.js", contents: readFileSync(R+"worker.js","utf8") }], compatibilityDate:"2026-01-01", d1Databases:{ DB:"counts" }, ratelimits:{ LIMIT:{ namespace_id:"4010", simple:{ limit:300, period:60 } } } }));
const db = await mf.getD1Database("DB");
await db.exec(readFileSync(R+"schema.sql","utf8").replace(/--.*$/gm,"").replace(/\s+/g," ").trim());
const post=(b,o="https://rzvsd.github.io")=>mf.dispatchFetch("http://x/add",{method:"POST",headers:{Origin:o,"Content-Type":"application/json"},body:JSON.stringify(b)});
const c={level:3,result:"win",seconds:61,hero:"dot",version:"1.0.0 r4",platform:"web"};
console.log("insert",(await post([c,{...c,level:"daily",result:"quit"},{bad:1}])).status);
console.log("other origin",(await post([c],"https://evil.example")).status);
console.log("read",(await mf.dispatchFetch("http://x/add")).status);
console.log(JSON.stringify((await db.prepare("SELECT *, typeof(level) t, typeof(seconds) s FROM counts").all()).results));
const full=Array(200).fill(c); const codes=[]; for (let i=0;i<5;i++) codes.push((await post(full)).status);
console.log("5 batches of 200", codes.join(" "), "rows", (await db.prepare("SELECT count(*) n FROM counts").first()).n);
const w=await mf.getWorker(); await w.scheduled({cron:"0 3 1 7 *"}); console.log("after the yearly clean-up", (await db.prepare("SELECT count(*) n FROM counts").first()).n);
await mf.dispose();
