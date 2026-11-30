import {evaluate} from "./lib/eval.mjs";

// امنع التغيير إن فشلت أي حالة حرجة، أو انخفضت الدرجة.
const [from = "v1", to = "v2"] = process.argv.slice(2);
const [before, after] = [await evaluate(from), await evaluate(to)];
const score = (rs) => rs.filter((r) => r.pass).length;
const brokenCritical = after.filter((r, i) => r.critical && !r.pass && before[i].pass);
const ok = brokenCritical.length === 0 && score(after) >= score(before);
console.log(`${from} ${score(before)}/${before.length}, ${to} ${score(after)}/${after.length}`);
for (const r of brokenCritical) console.log(`  حرجة: ${r.question}`);
console.log(ok ? "مسموح" : "ممنوع");
process.exitCode = ok ? 0 : 1;
