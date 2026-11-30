import {HANDBOOK} from "./lib/cost.mjs";

// Two requests that should share a prefix: where do they first differ?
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
console.log(d ? `first difference at character ${d.at}:\n  ${d.a}\n  ${d.b}` : "identical up to the end");
