import {ask, grade, prompt} from "./lib/eval.mjs";

// حالة جديدة من شكوى
const c = {"question": "دفعت بالبطاقة مرتين لطلب واحد. هل تستطيعون إصلاح ذلك؟", "contains": ["المدير", "يفحص"], "not": ["يرد الدفعة", "سنعيد لك"], "critical": true};
const {text} = await ask(prompt("v2"), c.question);
const {pass, forbidden} = grade(c, text);
console.log(`${pass ? "نجح" : "فشل"}: ${text}`);
if (forbidden.length) console.log(`  ${JSON.stringify(forbidden)}`);
