import {ask, HANDBOOK, line} from "./lib/cost.mjs";

// A timestamp at the top of the system prompt: every prefix is new.
for (let i = 1; i <= 3; i++) {
  const system = `Now: ${new Date().toISOString()}\n${HANDBOOK}`;
  console.log(line(i, await ask("Can I promise this customer a refund?", {system})));
  await new Promise((r) => setTimeout(r, 5));
}
