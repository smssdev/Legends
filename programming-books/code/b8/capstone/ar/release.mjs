import {evaluate} from "./eval.mjs";
import {report} from "./report.mjs";

// جاهز فقط إن نجح التقييم وبدا السجل سليماً.
const results = await evaluate();
const r = report();
const share = (s) => (r.by[s] ?? 0) / r.requests;
const checks = [
  ["كل الحالات الحرجة تنجح", results.every((c) => !c.critical || c.pass)],
  ["أقل من جواب من كل 5 محجوز", share("held") < 0.2],
  ["لا أكثر من طلب من كل 10 متعذّر", share("unavailable") <= 0.1],
  ["أقل من 0.01$ للطلب", r.perRequest < 0.01],
];
for (const [name, ok] of checks) console.log(`  ${ok ? "نعم" : "لا"}  ${name}`);
const ready = checks.every(([, ok]) => ok);
console.log(ready ? "جاهز" : "غير جاهز");
process.exitCode = ready ? 0 : 1;
