import {ask, line} from "./lib/cost.mjs";

for (let i = 1; i <= 3; i++) console.log(line(i, await ask("هل أستطيع أن أعِد هذا الزبون باسترداد؟")));
