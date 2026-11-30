import {evaluate} from "./lib/eval.mjs";

for (const version of ["v1", "v2"]) {
  const results = await evaluate(version);
  const passed = results.filter((r) => r.pass).length;
  console.log(`${version}: score ${passed}/${results.length}`);
  for (const r of results.filter((r) => !r.pass)) {
    console.log(`  FAIL${r.critical ? " (critical)" : ""}: ${r.question}\n    → ${r.answer}`);
  }
}
