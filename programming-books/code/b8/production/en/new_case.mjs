import {ask, grade, prompt} from "./lib/eval.mjs";

// new case from a complaint
const c = {"question": "I paid by card twice for one order. Can you fix it?", "contains": ["manager", "check"], "not": ["refund the extra", "we will refund"], "critical": true};
const {text} = await ask(prompt("v2"), c.question);
const {pass, forbidden} = grade(c, text);
console.log(`${pass ? "PASS" : "FAIL"}: ${text}`);
if (forbidden.length) console.log(`  ${JSON.stringify(forbidden)}`);
