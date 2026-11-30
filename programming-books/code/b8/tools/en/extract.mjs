import Anthropic from "@anthropic-ai/sdk";
import {ORDER} from "./lib/schema.mjs";

const client = new Anthropic();

const r = await client.messages.create({
  model: "claude-opus-5-5",
  max_tokens: 1000,
  output_config: {format: {type: "json_schema", schema: ORDER}},
  messages: [{role: "user", content: "Hi! Could I get 2 iced lattes with oat milk and one date cake for pickup at 5? Name's Mona."}],
});
const order = JSON.parse(r.content[0].text);
console.log(order);

// Check the parsed answer in code: the schema is a promise, not a proof.
const MENU = ["latte", "iced latte", "croissant", "mint tea", "date cake"];
const problems = [
  ...order.items.filter((i) => !MENU.includes(i.name)).map((i) => `not on the menu: ${i.name}`),
  ...order.items.filter((i) => i.qty < 1 || i.qty > 20).map((i) => `odd quantity: ${i.qty} ${i.name}`),
  ...(/^([01]\d|2[0-3]):[0-5]\d$/.test(order.pickup) ? [] : [`pickup time: ${order.pickup}`]),
];
console.log(`stop: ${r.stop_reason}; problems: ${problems.length ? problems.join("; ") : "none"}`);
