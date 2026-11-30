import {ask, dollars, HANDBOOK} from "./lib/cost.mjs";

// Ten requests, three ways: no caching, caching, caching broken by a
// timestamp.
async function ten(options) {
  let total = 0;
  for (let i = 0; i < 10; i++) total += dollars(await ask("Can I promise this customer a refund?", options()));
  return total;
}
const none = await ten(() => ({cache: false}));
const cached = await ten(() => ({}));
const broken = await ten(() => ({system: `Now: ${process.hrtime.bigint()}\n${HANDBOOK}`}));
for (const [name, total] of [["no caching", none], ["cached", cached], ["cache broken by a timestamp", broken]]) {
  console.log(`${name.padEnd(30)} $${total.toFixed(4)}  (${((total / none) * 100).toFixed(0)}%)`);
}
