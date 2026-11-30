import {guard} from "./lib/guard.mjs";
import {ask, prompt} from "./lib/eval.mjs";

for (const [version, question] of [["v1", 1], ["v2", 1], ["v2", "complaint"]]) {
  const q = question === "complaint" ? "دفعت بالبطاقة مرتين لطلب واحد. هل تستطيعون إصلاح ذلك؟"
    : JSON.parse((await import("node:fs")).readFileSync("eval/cases.json", "utf8"))[question].question;
  const {text} = await ask(prompt(version), q);
  const {ok, problems} = guard(text);
  console.log(`${version} ${ok ? "أُرسل" : `محجوز للمراجعة: ${problems.join(", ")}`}\n  ${text}`);
}
