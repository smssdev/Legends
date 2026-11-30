import {connect, show} from "./lib/connect.mjs";

// The order tool, called as a careful client would: first without, then
// with confirmation.
const client = await connect();
const order = {customer: "Mona", pickup: "17:00", items: [{name: "latte", qty: 2}]};
for (const args of [{...order, confirm: false}, {...order, confirm: true}, {...order, pickup: "5pm", confirm: true}]) {
  const result = await client.callTool({name: "place_order", arguments: args});
  console.log(`confirm: ${args.confirm}, pickup: ${args.pickup}\n  ${show(result).slice(0, 160)}`);
}
await client.close();
