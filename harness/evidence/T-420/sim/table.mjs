import { levelFor, powerName } from "../../../../src/config/levels.js";
const ns = JSON.parse(process.argv.at(-1));
for (const n of ns) { const l = levelFor(n); console.log(n, l.kind, l.rivals.map((r) => `${r.power.toFixed(2)} ${powerName(r.power)} ${r.hp}h`).join(" + ")); }
