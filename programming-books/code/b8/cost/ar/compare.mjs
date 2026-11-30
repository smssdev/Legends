import {ask, dollars, HANDBOOK} from "./lib/cost.mjs";

// عشرة طلبات، بثلاث طرق: بلا تخزين مؤقت، وبه، وبه مكسوراً بطابع زمني.
async function ten(options) {
  let total = 0;
  for (let i = 0; i < 10; i++) total += dollars(await ask("هل أستطيع أن أعِد هذا الزبون باسترداد؟", options()));
  return total;
}
const none = await ten(() => ({cache: false}));
const cached = await ten(() => ({}));
const broken = await ten(() => ({system: `Now: ${process.hrtime.bigint()}\n${HANDBOOK}`}));
for (const [name, total] of [["بلا تخزين مؤقت", none], ["مخزَّن مؤقتاً", cached], ["تخزين مكسور بطابع زمني", broken]]) {
  console.log(`${name.padEnd(30)} $${total.toFixed(4)}  (${((total / none) * 100).toFixed(0)}%)`);
}
