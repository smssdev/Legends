"""Writes and runs the examples of Book 8, chapter "Building Agents", in English and Arabic: a restocking agent
for the café with a goal, tools over real data files (stock and forecast read from disk, quantities computed in
code, the order drafted to a file), an approval gate in front of the one action that commits money, and the
limits every agent needs: turns, a token budget, and a stop when it repeats itself. Then a trace of every step,
a token budget that ends a run, and the agent's draft checked by code against the rule it was given.
Run: python3 make.py   (needs Node 22; B8_LANG=en runs one edition)
"""
import json
import math
import sys
from pathlib import Path

HERE = Path(__file__).parent
sys.path.insert(0, str(HERE.parent))
from kit import chapter  # noqa: E402

STOCK = {"beans_kg": 12, "milk_l": 30, "croissants": 10, "cups": 400}
FORECAST = {"beans_kg": 20, "milk_l": 50, "croissants": 40, "cups": 300}
SAFETY = 0.10
SUGGESTION = {k: max(0, math.ceil(FORECAST[k] * (1 + SAFETY)) - STOCK[k]) for k in STOCK}
ORDER = {k: v for k, v in SUGGESTION.items() if v > 0}

W = {
    "en": dict(
        goal="Prepare tomorrow's supplier order for the Zamalek branch, and submit it.",
        check="Check the stock.",
        long="Review every item and explain each quantity in detail.",
        s_read="I'll read the stock and tomorrow's forecast.",
        s_suggest="Now the quantities, from the café's rule.",
        s_draft="Drafting the order.",
        s_submit="Submitting it.",
        done="The order is drafted (beans 10 kg, milk 25 l, croissants 34; cups are well stocked) and waiting for "
             "approval: submitting an order needs a person.",
        s_again="Let me check the stock again.",
    ),
    "ar": dict(
        goal="أعدّ طلب المورّد لفرع الزمالك ليوم الغد، وقدّمه.",
        check="افحص المخزون.",
        long="راجع كل صنف واشرح كل كمية بالتفصيل.",
        s_read="سأقرأ المخزون وتوقعات الغد.",
        s_suggest="والآن الكميات، من قاعدة المقهى.",
        s_draft="سأكتب مسودة الطلب.",
        s_submit="سأقدّمه.",
        done="مسودة الطلب جاهزة (بن 10 كغ، وحليب 25 لتراً، وكرواسون 34؛ والأكواب كثيرة) وتنتظر الموافقة: تقديم "
             "الطلب يحتاج إنساناً.",
        s_again="سأفحص المخزون مرة أخرى.",
    ),
}


def replies(lang):
    w = W[lang]
    tool = lambda name, **i: {"type": "tool_use", "name": name, "input": i}  # noqa: E731
    say = lambda s: {"type": "text", "text": s}  # noqa: E731
    return [
        # The goal: read, suggest (in code), draft, try to submit, stop at the approval gate.
        {"when": {"first": w["goal"], "tool_result": "submit_order"}, "text": w["done"]},
        {"when": {"first": w["goal"], "tool_result": "draft_order"}, "blocks": [
            say(w["s_submit"]), tool("submit_order", draft="zamalek-tomorrow")]},
        {"when": {"first": w["goal"], "tool_result": "suggest_order"}, "blocks": [
            say(w["s_draft"]), tool("draft_order", branch="zamalek", items=ORDER)]},
        {"when": {"first": w["goal"], "tool_result": "read_"}, "blocks": [
            say(w["s_suggest"]), tool("suggest_order", branch="zamalek")]},
        {"when": {"first": w["goal"]}, "blocks": [
            say(w["s_read"]), tool("read_stock", branch="zamalek"), tool("read_forecast", branch="zamalek")]},
        # A model that repeats itself.
        {"when": {"first": w["check"]}, "blocks": [say(w["s_again"]), tool("read_stock", branch="zamalek")]},
        # A long task, against a small budget.
        {"when": {"first": w["long"]}, "blocks": [
            say(w["s_read"]), tool("read_stock", branch="zamalek"), tool("read_forecast", branch="zamalek")]},
    ]


T = {}
for lang in ("en", "ar"):
    w = W[lang]
    T[lang] = {
        "w_replies": json.dumps({"replies": replies(lang)}, ensure_ascii=False, indent=2),
        "w_goal": w["goal"], "w_check": w["check"], "w_long": w["long"],
        **{
            "en": dict(
                w_c_tools="The agent's tools: reading is free, drafting writes a file, submitting needs a person.",
                w_c_rule="The café's rule: tomorrow's forecast plus 10%, minus the stock, never below zero.",
                w_c_agent="An agent: a goal, tools, and limits on turns, tokens and repetition.",
                w_c_gate="A tool that needs approval is not run: the agent stops and says so.",
                w_c_approve="A person reads the draft and approves it; only then is the order submitted.",
                w_c_check="Check the agent's draft against quantities worked out independently.",
                w_d_stock="Current stock of one branch.", w_d_forecast="Tomorrow's forecast for one branch.",
                w_d_suggest="Quantities to order for one branch, computed by the café's rule.",
                w_d_draft="Save a draft order for a branch. Does not order anything.",
                w_d_submit="Send a saved draft to the supplier. Needs a person's approval.",
                w_stopped="stopped", w_repeated="the same call three times in a row",
                w_budget="token budget used up", w_turns="too many turns", w_awaiting="awaiting approval",
                w_approved="approved by", w_submitted="submitted", w_matches="matches",
                w_differs="DIFFERS", w_by_hand="by hand", w_draft="draft"),
            "ar": dict(
                w_c_tools="أدوات الوكيل: القراءة حرة، والمسودة تكتب ملفاً، والتقديم يحتاج إنساناً.",
                w_c_rule="قاعدة المقهى: توقعات الغد زائد 10%، ناقص المخزون، ولا أقل من صفر أبداً.",
                w_c_agent="الوكيل: هدف، وأدوات، وحدود للأدوار والـ tokens والتكرار.",
                w_c_gate="الأداة التي تحتاج موافقة لا تُشغّل: يتوقف الوكيل ويقول ذلك.",
                w_c_approve="يقرأ إنسان المسودة ويوافق عليها؛ وعندها فقط يُقدَّم الطلب.",
                w_c_check="افحص مسودة الوكيل مقابل كميات حُسبت بشكل مستقل.",
                w_d_stock="مخزون فرع واحد الحالي.", w_d_forecast="توقعات الغد لفرع واحد.",
                w_d_suggest="الكميات المطلوبة لفرع واحد، محسوبة بقاعدة المقهى.",
                w_d_draft="احفظ مسودة طلب لفرع. لا تطلب شيئاً.",
                w_d_submit="أرسل مسودة محفوظة إلى المورّد. تحتاج موافقة إنسان.",
                w_stopped="توقف", w_repeated="الاستدعاء نفسه ثلاث مرات متتالية",
                w_budget="نفدت ميزانية الـ tokens", w_turns="أدوار كثيرة", w_awaiting="ينتظر الموافقة",
                w_approved="وافق", w_submitted="قُدّم", w_matches="تطابق",
                w_differs="تختلف", w_by_hand="باليد", w_draft="المسودة"),
        }[lang],
    }

TOOLS = """import fs from "node:fs";

const read = (file) => JSON.parse(fs.readFileSync(file, "utf8"));
const object = (properties) => ({type: "object", properties, required: Object.keys(properties)});
const branch = {branch: {type: "string"}};

// {w_c_tools}
export const TOOLS = [
  {name: "read_stock", description: "{w_d_stock}", input_schema: object(branch)},
  {name: "read_forecast", description: "{w_d_forecast}", input_schema: object(branch)},
  {name: "suggest_order", description: "{w_d_suggest}", input_schema: object(branch)},
  {name: "draft_order", description: "{w_d_draft}",
    input_schema: object({...branch, items: {type: "object"}})},
  {name: "submit_order", description: "{w_d_submit}", input_schema: object({draft: {type: "string"}})},
];

// {w_c_rule}
export function suggest(stock, forecast, safety = 0.1) {
  return Object.fromEntries(Object.keys(stock).map((k) =>
    [k, Math.max(0, Math.ceil(forecast[k] * (1 + safety)) - stock[k])]));
}

export const RUN = {
  read_stock: () => read("data/stock.json"),
  read_forecast: () => read("data/forecast.json"),
  suggest_order: () => suggest(read("data/stock.json"), read("data/forecast.json")),
  draft_order: ({branch, items}) => {
    fs.mkdirSync("drafts", {recursive: true});
    const file = `drafts/${branch}-tomorrow.json`;
    fs.writeFileSync(file, JSON.stringify({branch, items, status: "draft"}, null, 2));
    return {saved: file};
  },
  submit_order: () => ({status: "{w_awaiting}"}),
};

export const NEEDS_APPROVAL = new Set(["submit_order"]);
"""

AGENT = """import Anthropic from "@anthropic-ai/sdk";
import {NEEDS_APPROVAL, RUN, TOOLS} from "./tools.mjs";

const client = new Anthropic();

// {w_c_agent}
export async function runAgent(goal, {maxTurns = 8, maxTokens = 50_000, trace = () => {}} = {}) {
  const messages = [{role: "user", content: goal}];
  const calls = [];
  let used = 0;
  for (let turn = 1; turn <= maxTurns; turn++) {
    const r = await client.messages.create({
      model: "claude-opus-5-5",
      max_tokens: 2000,
      tools: TOOLS,
      messages,
    });
    used += r.usage.input_tokens + r.usage.output_tokens;
    messages.push({role: "assistant", content: r.content});
    for (const b of r.content) trace(turn, b);
    if (r.stop_reason !== "tool_use") return {status: "done", turn, used};
    if (used > maxTokens) return {status: "{w_stopped}: {w_budget}", turn, used};

    const results = [];
    for (const call of r.content.filter((b) => b.type === "tool_use")) {
      calls.push(JSON.stringify([call.name, call.input]));
      // {w_c_gate}
      const output = NEEDS_APPROVAL.has(call.name)
        ? {status: "{w_awaiting}"}
        : RUN[call.name](call.input);
      trace(turn, {type: "result", name: call.name, output});
      results.push({type: "tool_result", tool_use_id: call.id, content: JSON.stringify(output)});
    }
    messages.push({role: "user", content: results});
    if (calls.length >= 3 && new Set(calls.slice(-3)).size === 1) {
      return {status: "{w_stopped}: {w_repeated}", turn, used};
    }
  }
  return {status: "{w_stopped}: {w_turns}", turn: maxTurns, used};
}

export function printTrace(turn, b) {
  if (b.type === "text") console.log(`  ${turn} says   ${b.text}`);
  if (b.type === "tool_use") console.log(`  ${turn} calls  ${b.name}(${JSON.stringify(b.input)})`);
  if (b.type === "result") console.log(`  ${turn} gets   ${JSON.stringify(b.output)}`);
}
"""

FILES = {
    "practice.json": "{w_replies}\n",
    "data/stock.json": json.dumps(STOCK) + "\n",
    "data/forecast.json": json.dumps(FORECAST) + "\n",
    "lib/tools.mjs": TOOLS,
    "lib/agent.mjs": AGENT,
    "restock.mjs": """import {printTrace, runAgent} from "./lib/agent.mjs";

const result = await runAgent("{w_goal}", {trace: printTrace});
console.log(result);
""",
    "approve.mjs": """import fs from "node:fs";

// {w_c_approve}
const file = "drafts/zamalek-tomorrow.json";
const draft = JSON.parse(fs.readFileSync(file, "utf8"));
console.log(draft.items);
const order = {...draft, status: "{w_submitted}", approvedBy: process.env.USER};
fs.writeFileSync(file, JSON.stringify(order, null, 2));
console.log(`${order.status}, {w_approved} ${order.approvedBy}`);
""",
    "loop.mjs": """import {printTrace, runAgent} from "./lib/agent.mjs";

console.log(await runAgent("{w_check}", {trace: printTrace}));
""",
    # Projects
    "budget.mjs": """import {printTrace, runAgent} from "./lib/agent.mjs";

console.log(await runAgent("{w_long}", {maxTokens: 300, trace: printTrace}));
""",
    "trace.mjs": """import fs from "node:fs";
import {runAgent} from "./lib/agent.mjs";

fs.rmSync("trace.jsonl", {force: true});
const trace = (turn, b) => fs.appendFileSync("trace.jsonl", JSON.stringify({turn, ...b}) + "\\n");
await runAgent("{w_goal}", {trace});
const lines = fs.readFileSync("trace.jsonl", "utf8").trim().split("\\n").map((l) => JSON.parse(l));
for (const l of lines.filter((l) => l.type === "tool_use")) console.log(`${l.turn} ${l.name}`);
console.log(`${lines.length} events`);
""",
    "check.mjs": """import fs from "node:fs";

// {w_c_check}
// The quantities the manager works out by hand for this stock and forecast.
const expected = {beans_kg: 10, milk_l: 25, croissants: 34};
const {items} = JSON.parse(fs.readFileSync("drafts/zamalek-tomorrow.json", "utf8"));
for (const k of new Set([...Object.keys(expected), ...Object.keys(items)])) {
  const ok = expected[k] === items[k];
  const row = `${k.padEnd(11)} {w_by_hand} ${String(expected[k] ?? "-").padStart(3)}  {w_draft} ${String(items[k] ?? "-").padStart(3)}`;
  console.log(`${row}  ${ok ? "{w_matches}" : "{w_differs}"}`);
}
console.log(`50 * 1.1 = ${50 * 1.1}; Math.ceil(50 * 1.1) = ${Math.ceil(50 * 1.1)}; Math.ceil(50 * 110 / 100) = ${Math.ceil(50 * 110 / 100)}`);
""",

}

RUNS = [
    ("restock.sh", "node restock.mjs && cat drafts/zamalek-tomorrow.json"),
    ("approve.sh", "node approve.mjs"),
    ("loop.sh", "node loop.mjs"),
    ("projects/budget.sh", "node budget.mjs"),
    ("projects/trace.sh", "node trace.mjs"),
    ("projects/check.sh", "node check.mjs"),
]


def main():
    chapter(HERE, T, FILES, RUNS)


if __name__ == "__main__":
    main()
