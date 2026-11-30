import {McpServer} from "@modelcontextprotocol/sdk/server/mcp.js";
import {StdioServerTransport} from "@modelcontextprotocol/sdk/server/stdio.js";
import {z} from "zod";

// The café as an MCP server: two tools and a resource, over standard
// input and output.
const MENU = {latte: 45, croissant: 30, "mint tea": 30, "date cake": 40};
const server = new McpServer({name: "cafe", version: "1.0.0"});
const text = (value) => ({content: [{type: "text", text: JSON.stringify(value)}]});
const error = (message) => ({content: [{type: "text", text: message}], isError: true});

server.registerTool(
  "get_price",
  {description: "Price of one item on today's menu, in EGP. Use the exact menu name.", inputSchema: {item: z.string()}},
  async ({item}) => (item in MENU ? text({item, price: MENU[item]}) : error(`${item} is not on the menu`)),
);

let next = 1001;
server.registerTool(
  "place_order",
  {
    description: "Place a pickup order. Changes the café's orders: call it with confirm: false first, show the summary to the customer, and only then with confirm: true.",
    inputSchema: {
      customer: z.string(),
      pickup: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
      items: z.array(z.object({name: z.string(), qty: z.number().int().min(1).max(20)})),
      confirm: z.boolean(),
    },
  },
  async ({customer, pickup, items, confirm}) => {
    const unknown = items.filter((i) => !(i.name in MENU));
    if (unknown.length) return error(`${unknown.map((i) => i.name).join(", ")} is not on the menu`);
    const total = items.reduce((sum, i) => sum + MENU[i.name] * i.qty, 0);
    const summary = {customer, pickup, items, total};
    if (!confirm) return text({status: "needs confirmation", summary});
    return text({status: "placed", order: next++, ...summary});
  },
);

server.registerResource(
  "menu",
  "menu://today",
  {description: "Today's menu with prices, in EGP.", mimeType: "application/json"},
  async (uri) => ({contents: [{uri: uri.href, mimeType: "application/json", text: JSON.stringify(MENU)}]}),
);

await server.connect(new StdioServerTransport());
