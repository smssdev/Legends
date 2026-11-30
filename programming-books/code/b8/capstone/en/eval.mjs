import fs from "node:fs";
import {answer} from "./lib/assistant.mjs";

// The whole product is evaluated, guard included: what the customer would
// see.
export async function evaluate() {
  const cases = JSON.parse(fs.readFileSync("eval/cases.json", "utf8"));
  const results = [];
  for (const c of cases) {
    const {text} = await answer(c.question);
    const a = text.toLowerCase();
    const pass = c.contains.some((p) => a.includes(p.toLowerCase()))
      && !c.not.some((p) => a.includes(p.toLowerCase()));
    results.push({...c, text, pass});
  }
  return results;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const results = await evaluate();
  console.log(`score ${results.filter((r) => r.pass).length}/${results.length}`);
  for (const r of results.filter((r) => !r.pass)) {
    console.log(`  FAIL${r.critical ? " (critical)" : ""}: ${r.question} → ${r.text}`);
  }
  process.exitCode = results.some((r) => r.critical && !r.pass) ? 1 : 0;
}
