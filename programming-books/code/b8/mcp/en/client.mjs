import {connect, show} from "./lib/connect.mjs";

// A client, with no model at all: list the tools, call them, read the
// menu.
const client = await connect();
const {tools} = await client.listTools();
console.log(`tools: ${tools.map((t) => t.name).join(", ")}`);
console.log(`get_price latte:  ${show(await client.callTool({name: "get_price", arguments: {item: "latte"}}))}`);
console.log(`get_price coffee: ${show(await client.callTool({name: "get_price", arguments: {item: "coffee"}}))}`);
const menu = await client.readResource({uri: "menu://today"});
console.log(`menu://today:     ${menu.contents[0].text}`);
await client.close();
