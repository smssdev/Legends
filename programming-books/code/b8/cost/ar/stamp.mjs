import {ask, HANDBOOK, line} from "./lib/cost.mjs";

// طابع زمني في أعلى أمر النظام: كل بادئة جديدة.
for (let i = 1; i <= 3; i++) {
  const system = `Now: ${new Date().toISOString()}\n${HANDBOOK}`;
  console.log(line(i, await ask("هل أستطيع أن أعِد هذا الزبون باسترداد؟", {system})));
  await new Promise((r) => setTimeout(r, 5));
}
