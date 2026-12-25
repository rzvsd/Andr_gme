import { levelFor } from "../../../../src/config/levels.js";
for (const n of [1,2,3,10,11,12,13,20,21,30,31,50,51,60,61,100,200]) { const l = levelFor(n); console.log(n, l.kind, l.hand, l.marks[l.hand] ?? 1, l.start); }
