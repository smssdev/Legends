import {ask, line} from "./lib/cost.mjs";

// The same timestamp, after the cached part.
for (let i = 1; i <= 3; i++) {
  const after = `Now: ${new Date().toISOString()}`;
  console.log(line(i, await ask("Can I promise this customer a refund?", {after})));
  await new Promise((r) => setTimeout(r, 5));
}
