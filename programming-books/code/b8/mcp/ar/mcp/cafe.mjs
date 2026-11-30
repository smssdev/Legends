import {McpServer} from "@modelcontextprotocol/sdk/server/mcp.js";
import {StdioServerTransport} from "@modelcontextprotocol/sdk/server/stdio.js";
import {z} from "zod";

// المقهى كخادم MCP: أداتان ومورد، عبر المدخل والمخرج القياسيين.
const MENU = {latte: 45, croissant: 30, "mint tea": 30, "date cake": 40};
const server = new McpServer({name: "cafe", version: "1.0.0"});
const text = (value) => ({content: [{type: "text", text: JSON.stringify(value)}]});
const error = (message) => ({content: [{type: "text", text: message}], isError: true});

server.registerTool(
  "get_price",
  {description: "سعر صنف واحد في قائمة اليوم، بالجنيه. استخدم اسم القائمة بالضبط.", inputSchema: {item: z.string()}},
  async ({item}) => (item in MENU ? text({item, price: MENU[item]}) : error(`${item} ليس في القائمة`)),
);

let next = 1001;
server.registerTool(
  "place_order",
  {
    description: "ضع طلب استلام. يغيّر طلبات المقهى: استدعِها أولاً بـ confirm: false، واعرض الملخص على الزبون، ثم فقط بـ confirm: true.",
    inputSchema: {
      customer: z.string(),
      pickup: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
      items: z.array(z.object({name: z.string(), qty: z.number().int().min(1).max(20)})),
      confirm: z.boolean(),
    },
  },
  async ({customer, pickup, items, confirm}) => {
    const unknown = items.filter((i) => !(i.name in MENU));
    if (unknown.length) return error(`${unknown.map((i) => i.name).join(", ")} ليس في القائمة`);
    const total = items.reduce((sum, i) => sum + MENU[i.name] * i.qty, 0);
    const summary = {customer, pickup, items, total};
    if (!confirm) return text({status: "يحتاج تأكيداً", summary});
    return text({status: "placed", order: next++, ...summary});
  },
);

server.registerResource(
  "menu",
  "menu://today",
  {description: "قائمة اليوم بأسعارها، بالجنيه.", mimeType: "application/json"},
  async (uri) => ({contents: [{uri: uri.href, mimeType: "application/json", text: JSON.stringify(MENU)}]}),
);

await server.connect(new StdioServerTransport());
