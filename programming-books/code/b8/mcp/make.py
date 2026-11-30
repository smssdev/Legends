"""Writes and runs the examples of Book 8, chapter "MCP: Connecting Claude to Your Systems", in English and
Arabic: an MCP server for the café, written with the official SDK (a price tool, an order tool that writes and
so asks for confirmation, and the menu as a resource), a client that lists and calls it with no model at all,
and Claude Code (the real one, 2.1.331, with the practice server as its model) connected to it: the tool refused
until allowed, then answering from the server. Then the tools' schemas, the write tool kept out of reach, and
the confirmation step tested.
Run: python3 make.py   (needs Node 22 and Claude Code; B8_LANG=en runs one edition)
"""
import json
import sys
from pathlib import Path

HERE = Path(__file__).parent
sys.path.insert(0, str(HERE.parent))
from kit import chapter  # noqa: E402

W = {
    "en": dict(
        p_price="How much is a latte?",
        p_order="Order two lattes for Mona, for pickup at 17:00.",
        s_check="I'll check the café's price list.",
        price="A latte costs 45 EGP.",
        need_ok="I couldn't check the price: the café's tool needs your permission.",
        s_order="Placing the order.",
        order_denied="I can't place orders from here: placing an order needs a person's permission. The order "
                     "would be two lattes for Mona at 17:00.",
        d_price="Price of one item on today's menu, in EGP. Use the exact menu name.",
        d_order="Place a pickup order. Changes the café's orders: call it with confirm: false first, show the "
                "summary to the customer, and only then with confirm: true.",
        d_menu="Today's menu with prices, in EGP.",
        not_menu="is not on the menu",
        needs="needs confirmation",
    ),
    "ar": dict(
        p_price="كم سعر اللاتيه؟",
        p_order="اطلب لاتيهين لمنى، للاستلام الساعة 17:00.",
        s_check="سأفحص قائمة أسعار المقهى.",
        price="سعر اللاتيه 45 جنيهاً.",
        need_ok="لم أستطع فحص السعر: أداة المقهى تحتاج إذنك.",
        s_order="سأضع الطلب.",
        order_denied="لا أستطيع وضع الطلبات من هنا: وضع الطلب يحتاج إذن إنسان. والطلب سيكون لاتيهين لمنى "
                     "الساعة 17:00.",
        d_price="سعر صنف واحد في قائمة اليوم، بالجنيه. استخدم اسم القائمة بالضبط.",
        d_order="ضع طلب استلام. يغيّر طلبات المقهى: استدعِها أولاً بـ confirm: false، واعرض الملخص على الزبون، "
                "ثم فقط بـ confirm: true.",
        d_menu="قائمة اليوم بأسعارها، بالجنيه.",
        not_menu="ليس في القائمة",
        needs="يحتاج تأكيداً",
    ),
}


def replies(lang):
    w = W[lang]
    tool = lambda name, **i: {"type": "tool_use", "name": name, "input": i}  # noqa: E731
    say = lambda s: {"type": "text", "text": s}  # noqa: E731
    return [
        {"when": {"first": w["p_price"], "result_text": "haven't granted"}, "text": w["need_ok"]},
        {"when": {"first": w["p_price"], "result_text": "45"}, "text": w["price"]},
        {"when": {"first": w["p_price"]}, "blocks": [say(w["s_check"]), tool("mcp__cafe__get_price", item="latte")]},
        {"when": {"first": w["p_order"], "tool_result": "place_order"}, "text": w["order_denied"]},
        {"when": {"first": w["p_order"]}, "blocks": [
            say(w["s_order"]),
            tool("mcp__cafe__place_order", customer="Mona", pickup="17:00",
                 items=[{"name": "latte", "qty": 2}], confirm=True)]},
    ]


T = {}
for lang in ("en", "ar"):
    w = W[lang]
    T[lang] = {
        "w_replies": json.dumps({"replies": replies(lang)}, ensure_ascii=False, indent=2),
        **{f"w_{k}": v for k, v in w.items()},
        **{
            "en": dict(w_c_server="The café as an MCP server: two tools and a resource, over standard input and "
                                  "output.",
                       w_c_client="A client, with no model at all: list the tools, call them, read the menu.",
                       w_c_schemas="What a client sees of each tool: its description and its input schema.",
                       w_c_confirm="The order tool, called as a careful client would: first without, then with "
                                   "confirmation.",
                       w_c_watch="Claude Code's events, one line each.",
                       w_turns="turns", w_sep=", ", w_denied="denied", w_cost="cost", w_order="order"),
            "ar": dict(w_c_server="المقهى كخادم MCP: أداتان ومورد، عبر المدخل والمخرج القياسيين.",
                       w_c_client="عميل، بلا نموذج أصلاً: اسرد الأدوات، واستدعِها، واقرأ القائمة.",
                       w_c_schemas="ما يراه العميل من كل أداة: وصفها ومخطط مدخلاتها.",
                       w_c_confirm="أداة الطلب، مستدعاة كما يستدعيها عميل حريص: أولاً بلا تأكيد، ثم بتأكيد.",
                       w_c_watch="أحداث Claude Code، سطر لكل حدث.",
                       w_turns="الأدوار", w_sep="، ", w_denied="رُفض", w_cost="التكلفة", w_order="الطلب"),
        }[lang],
    }

SERVER = """import {McpServer} from "@modelcontextprotocol/sdk/server/mcp.js";
import {StdioServerTransport} from "@modelcontextprotocol/sdk/server/stdio.js";
import {z} from "zod";

// {w_c_server}
const MENU = {latte: 45, croissant: 30, "mint tea": 30, "date cake": 40};
const server = new McpServer({name: "cafe", version: "1.0.0"});
const text = (value) => ({content: [{type: "text", text: JSON.stringify(value)}]});
const error = (message) => ({content: [{type: "text", text: message}], isError: true});

server.registerTool(
  "get_price",
  {description: "{w_d_price}", inputSchema: {item: z.string()}},
  async ({item}) => (item in MENU ? text({item, price: MENU[item]}) : error(`${item} {w_not_menu}`)),
);

let next = 1001;
server.registerTool(
  "place_order",
  {
    description: "{w_d_order}",
    inputSchema: {
      customer: z.string(),
      pickup: z.string().regex(/^([01]\\d|2[0-3]):[0-5]\\d$/),
      items: z.array(z.object({name: z.string(), qty: z.number().int().min(1).max(20)})),
      confirm: z.boolean(),
    },
  },
  async ({customer, pickup, items, confirm}) => {
    const unknown = items.filter((i) => !(i.name in MENU));
    if (unknown.length) return error(`${unknown.map((i) => i.name).join(", ")} {w_not_menu}`);
    const total = items.reduce((sum, i) => sum + MENU[i.name] * i.qty, 0);
    const summary = {customer, pickup, items, total};
    if (!confirm) return text({status: "{w_needs}", summary});
    return text({status: "placed", order: next++, ...summary});
  },
);

server.registerResource(
  "menu",
  "menu://today",
  {description: "{w_d_menu}", mimeType: "application/json"},
  async (uri) => ({contents: [{uri: uri.href, mimeType: "application/json", text: JSON.stringify(MENU)}]}),
);

await server.connect(new StdioServerTransport());
"""

CONNECT = """import {Client} from "@modelcontextprotocol/sdk/client/index.js";
import {StdioClientTransport} from "@modelcontextprotocol/sdk/client/stdio.js";

export async function connect() {
  const client = new Client({name: "book-client", version: "1.0.0"});
  await client.connect(new StdioClientTransport({command: "node", args: ["mcp/cafe.mjs"]}));
  return client;
}

export const show = (result) => `${result.isError ? "(error) " : ""}${result.content[0].text}`;
"""

WATCH = """import readline from "node:readline";

// {w_c_watch}
for await (const line of readline.createInterface({input: process.stdin})) {
  const event = JSON.parse(line);
  for (const block of event.message?.content ?? []) {
    if (block.type === "text") console.log(`  says   ${block.text}`);
    if (block.type === "tool_use") console.log(`  calls  ${block.name} ${JSON.stringify(block.input)}`);
    if (block.type === "tool_result") {
      const content = typeof block.content === "string" ? block.content : block.content[0]?.text;
      console.log(`  gets   ${block.is_error ? "(error) " : ""}${content.slice(0, 90)}`);
    }
  }
  if (event.type === "result") {
    const denied = event.permission_denials.length;
    console.log(`  {w_turns}: ${event.num_turns}{w_sep}{w_denied}: ${denied}{w_sep}` +
      `{w_cost}: $${event.total_cost_usd.toFixed(4)}{w_sep}${event.subtype}`);
  }
}
"""

FILES = {
    "practice.json": "{w_replies}\n",
    "mcp/cafe.mjs": SERVER,
    ".mcp.json": json.dumps({"mcpServers": {"cafe": {"command": "node", "args": ["mcp/cafe.mjs"]}}}, indent=2) + "\n",
    "lib/connect.mjs": CONNECT,
    "client.mjs": """import {connect, show} from "./lib/connect.mjs";

// {w_c_client}
const client = await connect();
const {tools} = await client.listTools();
console.log(`tools: ${tools.map((t) => t.name).join(", ")}`);
console.log(`get_price latte:  ${show(await client.callTool({name: "get_price", arguments: {item: "latte"}}))}`);
console.log(`get_price coffee: ${show(await client.callTool({name: "get_price", arguments: {item: "coffee"}}))}`);
const menu = await client.readResource({uri: "menu://today"});
console.log(`menu://today:     ${menu.contents[0].text}`);
await client.close();
""",
    "schemas.mjs": """import {connect} from "./lib/connect.mjs";

// {w_c_schemas}
const client = await connect();
for (const tool of (await client.listTools()).tools) {
  const {properties, required} = tool.inputSchema;
  const fields = Object.entries(properties).map(([k, v]) => `${k}${required?.includes(k) ? "" : "?"}: ${v.type}`);
  console.log(`${tool.name}(${fields.join(", ")})\\n  ${tool.description}`);
}
await client.close();
""",
    "confirm.mjs": """import {connect, show} from "./lib/connect.mjs";

// {w_c_confirm}
const client = await connect();
const order = {customer: "Mona", pickup: "17:00", items: [{name: "latte", qty: 2}]};
for (const args of [{...order, confirm: false}, {...order, confirm: true}, {...order, pickup: "5pm", confirm: true}]) {
  const result = await client.callTool({name: "place_order", arguments: args});
  console.log(`confirm: ${args.confirm}, pickup: ${args.pickup}\\n  ${show(result).slice(0, 160)}`);
}
await client.close();
""",
    "watch.mjs": WATCH,
}

CLAUDE = "claude -p \"{prompt}\" --model claude-opus-5-5 --no-session-persistence --mcp-config .mcp.json"
STREAM = " --output-format stream-json --verbose | node watch.mjs"

RUNS = [
    ("client.sh", "node client.mjs"),
    ("denied.sh", CLAUDE.format(prompt="{w_p_price}") + STREAM),
    ("allowed.sh", CLAUDE.format(prompt="{w_p_price}") + " --allowedTools mcp__cafe__get_price" + STREAM),
    ("projects/schemas.sh", "node schemas.mjs"),
    ("projects/order.sh", CLAUDE.format(prompt="{w_p_order}") + " --allowedTools mcp__cafe__get_price" + STREAM),
    ("projects/confirm.sh", "node confirm.mjs"),
]


def main():
    chapter(HERE, T, FILES, RUNS)


if __name__ == "__main__":
    main()
