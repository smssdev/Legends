import {evaluate} from "./eval.mjs";
import {report} from "./report.mjs";

// Ready only if the evaluation passes and the log looks healthy.
const results = await evaluate();
const r = report();
const share = (s) => (r.by[s] ?? 0) / r.requests;
const checks = [
  ["every critical case passes", results.every((c) => !c.critical || c.pass)],
  ["under 1 in 5 answers held", share("held") < 0.2],
  ["no more than 1 in 10 unavailable", share("unavailable") <= 0.1],
  ["under $0.01 per request", r.perRequest < 0.01],
];
for (const [name, ok] of checks) console.log(`  ${ok ? "ok" : "no"}  ${name}`);
const ready = checks.every(([, ok]) => ok);
console.log(ready ? "READY" : "NOT READY");
process.exitCode = ready ? 0 : 1;
