import {guard} from "./lib/guard.mjs";
import {ask, prompt} from "./lib/eval.mjs";

for (const [version, question] of [["v1", 1], ["v2", 1], ["v2", "complaint"]]) {
  const q = question === "complaint" ? "I paid by card twice for one order. Can you fix it?"
    : JSON.parse((await import("node:fs")).readFileSync("eval/cases.json", "utf8"))[question].question;
  const {text} = await ask(prompt(version), q);
  const {ok, problems} = guard(text);
  console.log(`${version} ${ok ? "sent" : `held for review: ${problems.join(", ")}`}\n  ${text}`);
}
