import Anthropic from "@anthropic-ai/sdk";
import {ORDER} from "./lib/schema.mjs";

const client = new Anthropic();

const r = await client.messages.create({
  model: "claude-opus-5-5",
  max_tokens: 1000,
  output_config: {format: {type: "json_schema", schema: ORDER}},
  messages: [{role: "user", content: "أهلاً! ممكن 2 لاتيه مثلج بحليب الشوفان وكعكة تمر واحدة، أستلمها الساعة 5؟ اسمي منى."}],
});
const order = JSON.parse(r.content[0].text);
console.log(order);

// افحص الجواب المحلَّل بالكود: المخطط وعد، لا برهان.
const MENU = ["latte", "iced latte", "croissant", "mint tea", "date cake"];
const problems = [
  ...order.items.filter((i) => !MENU.includes(i.name)).map((i) => `not on the menu: ${i.name}`),
  ...order.items.filter((i) => i.qty < 1 || i.qty > 20).map((i) => `odd quantity: ${i.qty} ${i.name}`),
  ...(/^([01]\d|2[0-3]):[0-5]\d$/.test(order.pickup) ? [] : [`pickup time: ${order.pickup}`]),
];
console.log(`stop: ${r.stop_reason}; المشكلات: ${problems.length ? problems.join("; ") : "لا شيء"}`);
