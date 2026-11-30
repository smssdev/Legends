import {HANDBOOK} from "./lib/cost.mjs";

// طلبان يجب أن يتشاركا بادئة: أين يختلفان أول مرة؟
export function firstDifference(a, b) {
  const x = JSON.stringify(a);
  const y = JSON.stringify(b);
  let i = 0;
  while (i < x.length && x[i] === y[i]) i++;
  return i === x.length && i === y.length ? null : {at: i, a: x.slice(i, i + 30), b: y.slice(i, i + 30)};
}

const one = [{type: "text", text: `Now: 2026-11-30T09:00:00.001Z\n${HANDBOOK}`}];
const two = [{type: "text", text: `Now: 2026-11-30T09:00:00.007Z\n${HANDBOOK}`}];
const d = firstDifference(one, two);
console.log(d ? `أول اختلاف عند الحرف ${d.at}:\n  ${d.a}\n  ${d.b}` : "متطابقان حتى the end");
