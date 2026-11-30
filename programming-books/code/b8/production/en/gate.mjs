import {evaluate} from "./lib/eval.mjs";

// Block a change if any critical case fails, or the score drops.
const [from = "v1", to = "v2"] = process.argv.slice(2);
const [before, after] = [await evaluate(from), await evaluate(to)];
const score = (rs) => rs.filter((r) => r.pass).length;
const brokenCritical = after.filter((r, i) => r.critical && !r.pass && before[i].pass);
const ok = brokenCritical.length === 0 && score(after) >= score(before);
console.log(`${from} ${score(before)}/${before.length}, ${to} ${score(after)}/${after.length}`);
for (const r of brokenCritical) console.log(`  critical: ${r.question}`);
console.log(ok ? "allowed" : "BLOCKED");
process.exitCode = ok ? 0 : 1;
