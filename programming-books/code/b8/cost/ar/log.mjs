import {ask, dollars} from "./lib/cost.mjs";

// سطر لكل طلب: الـ tokens حسب النوع، والدولارات.
for (let i = 1; i <= 3; i++) {
  const u = await ask("هل أستطيع أن أعِد هذا الزبون باسترداد؟");
  console.log(JSON.stringify({request: i, input: u.input_tokens, written: u.cache_creation_input_tokens,
    read: u.cache_read_input_tokens, output: u.output_tokens, usd: Number(dollars(u).toFixed(5))}));
}
