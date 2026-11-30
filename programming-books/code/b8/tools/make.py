"""Writes and runs the examples of Book 8, chapter "Tool Use and Structured Output", in English and Arabic: tools
defined with JSON schemas and run by the program (the menu's prices and the arithmetic come from code, never
from the model), the tool loop that sends results back, two calls in one turn answered in one message, a tool
error reported with is_error, the 400 for forcing a tool on a current model, and an answer constrained to a
JSON schema and checked in code. Then a validator for tool input, a log of every tool call, and an order
extracted from a customer's message.
Run: python3 make.py   (needs Node 22; B8_LANG=en runs one edition)
"""
import json
import sys
from pathlib import Path

HERE = Path(__file__).parent
sys.path.insert(0, str(HERE.parent))
from kit import chapter  # noqa: E402

W = {
    "en": dict(
        q_order="What do two lattes and a croissant cost, with VAT?",
        q_missing="How much is a cappuccino?",
        name="Mona",
        q_extract="Hi! Could I get 2 iced lattes with oat milk and one date cake for pickup at 5? Name's Mona.",
        s_prices="I'll look up both prices.",
        s_total="Now the total with VAT.",
        answer="Two lattes and a croissant come to 120.00 EGP before VAT; with 14% VAT, 136.80 EGP.",
        missing="We don't have a cappuccino on the menu. The closest is our honey cappuccino? No: it isn't "
                "listed either. Our latte (45 EGP) is the nearest drink we serve.",
    ),
    "ar": dict(
        q_order="كم يكلّف لاتيهان وكرواسون، مع الضريبة؟",
        q_missing="كم سعر الكابتشينو؟",
        name="منى",
        q_extract="أهلاً! ممكن 2 لاتيه مثلج بحليب الشوفان وكعكة تمر واحدة، أستلمها الساعة 5؟ اسمي منى.",
        s_prices="سأبحث عن السعرين.",
        s_total="والآن الإجمالي مع الضريبة.",
        answer="لاتيهان وكرواسون بـ 120.00 جنيهاً قبل الضريبة؛ ومع ضريبة 14%، بـ 136.80 جنيهاً.",
        missing="ليس لدينا كابتشينو في القائمة. وأقرب مشروب نقدّمه اللاتيه (45 جنيهاً).",
    ),
}
W["en"]["missing"] = "We don't have a cappuccino on the menu. The nearest drink we serve is our latte, at 45 EGP."

ORDER = {"customer": "Mona", "pickup": "17:00",
         "items": [{"name": "iced latte", "qty": 2, "milk": "oat"}, {"name": "date cake", "qty": 1, "milk": None}]}


def replies(lang):
    w = W[lang]
    tool = lambda name, **i: {"type": "tool_use", "name": name, "input": i}  # noqa: E731
    say = lambda s: {"type": "text", "text": s}  # noqa: E731
    return [
        # The order: two price lookups in one turn, then the total, then the answer.
        {"when": {"first": w["q_order"], "tool_result": "order_total"}, "text": w["answer"]},
        {"when": {"first": w["q_order"], "tool_result": "get_price"}, "blocks": [
            say(w["s_total"]),
            tool("order_total", lines=[{"price": 45, "qty": 2}, {"price": 30, "qty": 1}], vat_rate=0.14)]},
        {"when": {"first": w["q_order"]}, "blocks": [
            say(w["s_prices"]), tool("get_price", item="latte"), tool("get_price", item="croissant")]},
        # A tool error: the item is not on the menu.
        {"when": {"first": w["q_missing"], "result_text": "not on the menu"}, "text": w["missing"]},
        {"when": {"first": w["q_missing"]}, "blocks": [tool("get_price", item="cappuccino")]},
        # Structured output: the order as JSON.
        {"when": {"first": w["name"]}, "json": {**ORDER, "customer": w["name"]}},
    ]


T = {}
for lang in ("en", "ar"):
    w = W[lang]
    T[lang] = {
        "w_replies": json.dumps({"replies": replies(lang)}, ensure_ascii=False, indent=2),
        **{f"w_{k}": v for k, v in w.items() if k.startswith("q_")},
        **{
            "en": dict(w_c_tools="Tools: a name, a description Claude reads, and a schema for the input.",
                       w_c_run="The program runs the tools. Prices and arithmetic come from code, never from "
                               "the model.",
                       w_c_loop="Ask; while Claude calls tools, run them and send every result back in one "
                                "message.",
                       w_c_forced="Forcing a tool is refused by current models.",
                       w_c_schema="The answer must match this schema.",
                       w_c_check="Check the parsed answer in code: the schema is a promise, not a proof.",
                       w_c_validate="Check a tool's input against its schema before running it.",
                       w_c_log="Every tool call, its input and its result, one line each.",
                       w_d_price="Price of one menu item in EGP. Use the exact menu name.",
                       w_d_total="Total of an order: lines of price and quantity, plus VAT.",
                       w_invalid="invalid", w_valid="valid", w_problems="problems", w_none="none"),
            "ar": dict(w_c_tools="الأدوات: اسم، ووصف يقرؤه Claude، ومخطط للمدخلات.",
                       w_c_run="البرنامج يشغّل الأدوات. الأسعار والحساب من الكود، لا من النموذج أبداً.",
                       w_c_loop="اسأل؛ وما دام Claude يستدعي أدوات، شغّلها وأعد كل النتائج في رسالة واحدة.",
                       w_c_forced="إجبار النموذج على أداة ترفضه النماذج الحالية.",
                       w_c_schema="يجب أن يطابق الجواب هذا المخطط.",
                       w_c_check="افحص الجواب المحلَّل بالكود: المخطط وعد، لا برهان.",
                       w_c_validate="افحص مدخلات الأداة مقابل مخططها قبل تشغيلها.",
                       w_c_log="كل استدعاء أداة، ومدخلاته ونتيجته، سطر لكل منها.",
                       w_d_price="سعر صنف واحد من القائمة بالجنيه. استخدم اسم القائمة بالضبط.",
                       w_d_total="إجمالي طلب: سطور من السعر والكمية، مع الضريبة.",
                       w_invalid="غير صالح", w_valid="صالح", w_problems="المشكلات", w_none="لا شيء"),
        }[lang],
    }

TOOLS = """// {w_c_tools}
export const TOOLS = [
  {
    name: "get_price",
    description: "{w_d_price}",
    strict: true,
    input_schema: {
      type: "object",
      properties: {item: {type: "string"}},
      required: ["item"],
      additionalProperties: false,
    },
  },
  {
    name: "order_total",
    description: "{w_d_total}",
    strict: true,
    input_schema: {
      type: "object",
      properties: {
        lines: {
          type: "array",
          items: {
            type: "object",
            properties: {price: {type: "number"}, qty: {type: "integer"}},
            required: ["price", "qty"],
            additionalProperties: false,
          },
        },
        vat_rate: {type: "number"},
      },
      required: ["lines", "vat_rate"],
      additionalProperties: false,
    },
  },
];

const MENU = {latte: 45, croissant: 30, "mint tea": 30, "date cake": 40};
const round = (x) => Math.round(x * 100) / 100;

// {w_c_run}
export const RUN = {
  get_price: ({item}) => {
    if (!(item in MENU)) throw new Error(`${item} is not on the menu`);
    return {item, price: MENU[item]};
  },
  order_total: ({lines, vat_rate}) => {
    const subtotal = lines.reduce((sum, l) => sum + l.price * l.qty, 0);
    const vat = round(subtotal * vat_rate);
    return {subtotal, vat, total: round(subtotal + vat)};
  },
};
"""

LOOP = """import Anthropic from "@anthropic-ai/sdk";
import {RUN, TOOLS} from "./tools.mjs";

const client = new Anthropic();

// {w_c_loop}
export async function ask(question, {log = () => {}} = {}) {
  const messages = [{role: "user", content: question}];
  for (let turn = 1; turn <= 5; turn++) {
    const r = await client.messages.create({
      model: "claude-opus-5-5",
      max_tokens: 2000,
      tools: TOOLS,
      messages,
    });
    messages.push({role: "assistant", content: r.content});
    if (r.stop_reason !== "tool_use") {
      return r.content.filter((b) => b.type === "text").map((b) => b.text).join("");
    }
    const results = [];
    for (const call of r.content.filter((b) => b.type === "tool_use")) {
      try {
        const output = RUN[call.name](call.input);
        log(call, output);
        results.push({type: "tool_result", tool_use_id: call.id, content: JSON.stringify(output)});
      } catch (error) {
        log(call, error.message);
        results.push({type: "tool_result", tool_use_id: call.id, content: error.message, is_error: true});
      }
    }
    messages.push({role: "user", content: results});
  }
  throw new Error("too many tool turns");
}
"""

FILES = {
    "practice.json": "{w_replies}\n",
    "lib/tools.mjs": TOOLS,
    "lib/loop.mjs": LOOP,
    "order.mjs": """import {ask} from "./lib/loop.mjs";

const log = (call, output) => {
  console.log(`  ${call.name}(${JSON.stringify(call.input)}) → ${JSON.stringify(output)}`);
};
console.log(await ask("{w_q_order}", {log}));
""",
    "missing.mjs": """import {ask} from "./lib/loop.mjs";

const log = (call, output) => {
  console.log(`  ${call.name}(${JSON.stringify(call.input)}) → ${JSON.stringify(output)}`);
};
console.log(await ask("{w_q_missing}", {log}));
""",
    "forced.mjs": """import Anthropic from "@anthropic-ai/sdk";
import {TOOLS} from "./lib/tools.mjs";

const client = new Anthropic();

// {w_c_forced}
try {
  await client.messages.create({
    model: "claude-opus-5-5",
    max_tokens: 500,
    tools: TOOLS,
    tool_choice: {type: "tool", name: "get_price"},
    messages: [{role: "user", content: "{w_q_order}"}],
  });
} catch (error) {
  console.log(`${error.status} ${error.constructor.name}\\n  ${error.error?.error?.message}`);
}
""",
    "lib/schema.mjs": """// {w_c_schema}
export const ORDER = {
  type: "object",
  properties: {
    customer: {type: "string"},
    pickup: {type: "string", description: "24-hour time, HH:MM"},
    items: {
      type: "array",
      items: {
        type: "object",
        properties: {
          name: {type: "string"},
          qty: {type: "integer"},
          milk: {type: ["string", "null"]},
        },
        required: ["name", "qty", "milk"],
        additionalProperties: false,
      },
    },
  },
  required: ["customer", "pickup", "items"],
  additionalProperties: false,
};
""",
    "extract.mjs": """import Anthropic from "@anthropic-ai/sdk";
import {ORDER} from "./lib/schema.mjs";

const client = new Anthropic();

const r = await client.messages.create({
  model: "claude-opus-5-5",
  max_tokens: 1000,
  output_config: {format: {type: "json_schema", schema: ORDER}},
  messages: [{role: "user", content: "{w_q_extract}"}],
});
const order = JSON.parse(r.content[0].text);
console.log(order);

// {w_c_check}
const MENU = ["latte", "iced latte", "croissant", "mint tea", "date cake"];
const problems = [
  ...order.items.filter((i) => !MENU.includes(i.name)).map((i) => `not on the menu: ${i.name}`),
  ...order.items.filter((i) => i.qty < 1 || i.qty > 20).map((i) => `odd quantity: ${i.qty} ${i.name}`),
  ...(/^([01]\\d|2[0-3]):[0-5]\\d$/.test(order.pickup) ? [] : [`pickup time: ${order.pickup}`]),
];
console.log(`stop: ${r.stop_reason}; {w_problems}: ${problems.length ? problems.join("; ") : "{w_none}"}`);
""",
    # Projects
    "validate.mjs": """import {TOOLS} from "./lib/tools.mjs";

// {w_c_validate}
export function validate(schema, value, path = "input") {
  const problems = [];
  const types = [schema.type].flat();
  const type = value === null ? "null" : Array.isArray(value) ? "array"
    : Number.isInteger(value) && types.includes("integer") ? "integer" : typeof value;
  if (!types.includes(type) && !(type === "integer" && types.includes("number"))) {
    return [`${path}: expected ${types.join(" or ")}, got ${type}`];
  }
  if (type === "object") {
    for (const key of schema.required ?? []) if (!(key in value)) problems.push(`${path}.${key}: missing`);
    for (const [key, v] of Object.entries(value)) {
      if (!schema.properties?.[key]) problems.push(`${path}.${key}: not allowed`);
      else problems.push(...validate(schema.properties[key], v, `${path}.${key}`));
    }
  }
  if (type === "array") value.forEach((v, i) => problems.push(...validate(schema.items, v, `${path}[${i}]`)));
  return problems;
}

const total = TOOLS.find((t) => t.name === "order_total").input_schema;
for (const input of [
  {lines: [{price: 45, qty: 2}], vat_rate: 0.14},
  {lines: [{price: "45", qty: 2}], vat_rate: 0.14},
  {lines: [{price: 45, qty: 2.5}]},
]) {
  const problems = validate(total, input);
  console.log(`${problems.length ? "{w_invalid}" : "{w_valid}"}  ${JSON.stringify(input)}`);
  problems.forEach((p) => console.log(`    ${p}`));
}
""",
    "log.mjs": """import fs from "node:fs";
import {ask} from "./lib/loop.mjs";

// {w_c_log}
fs.rmSync("tools.log", {force: true});
const log = (call, output) =>
  fs.appendFileSync("tools.log", JSON.stringify({tool: call.name, input: call.input, output}) + "\\n");
await ask("{w_q_order}", {log});
await ask("{w_q_missing}", {log});
console.log(fs.readFileSync("tools.log", "utf8").trim());
""",
}

RUNS = [
    ("order.sh", "node order.mjs"),
    ("missing.sh", "node missing.mjs"),
    ("forced.sh", "node forced.mjs"),
    ("extract.sh", "node extract.mjs"),
    ("projects/validate.sh", "node validate.mjs"),
    ("projects/log.sh", "node log.mjs"),
]


def main():
    chapter(HERE, T, FILES, RUNS)


if __name__ == "__main__":
    main()
