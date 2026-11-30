import {ask, line} from "./lib/cost.mjs";

// الطابع الزمني نفسه، بعد الجزء المخزَّن.
for (let i = 1; i <= 3; i++) {
  const after = `Now: ${new Date().toISOString()}`;
  console.log(line(i, await ask("هل أستطيع أن أعِد هذا الزبون باسترداد؟", {after})));
  await new Promise((r) => setTimeout(r, 5));
}
