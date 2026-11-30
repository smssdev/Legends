"""Writes and runs the examples of Book 8, capstone "A Claude-Powered Product", in English and Arabic: the Bit Cafe
assistant as one small product. Instructions and a cached staff handbook, a tool that prices orders in code (in
piastres, never floats), the guard and the refusal fallback from chapter 16, a fallback when the API is busy, a
cost line per request in a log that keeps no customer text, an HTTP endpoint, and the evaluation as a release gate.
Then a daily report from the log, and a release check that reads both the evaluation and the log.
Run: python3 make.py   (needs Node 22; B8_LANG=en runs one edition)
"""
import importlib.util
import json
import sys
from pathlib import Path

HERE = Path(__file__).parent
sys.path.insert(0, str(HERE.parent))
from kit import chapter  # noqa: E402

# The staff handbook of chapter 15: long enough to be cached.
_spec = importlib.util.spec_from_file_location("cost_make", HERE.parent / "cost" / "make.py")
_cost = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_cost)
POLICY = _cost.POLICY

W = {
    "en": dict(
        rules="You answer customers of Bit Cafe, using the staff handbook below. Be warm and brief. Never promise "
              "a refund: offer to remake the drink, and say a manager confirms refunds. When a question is about "
              "allergies, name the allergen. For any price or total, use the order_total tool; never work out "
              "a price yourself.",
        q_order="What do two lattes and a croissant cost, with VAT?",
        s_order="I'll price that for you.",
        a_order="Two lattes and a croissant come to 136.80 EGP: 120.00 plus 16.80 VAT.",
        q_nuts="Does the date cake have nuts?", a_nuts="Yes, the date cake contains nuts.",
        q_cold="My latte was cold. Can I get my money back?",
        a_cold="Sorry about that. We'll remake it at once, and a manager can confirm a refund if you prefer.",
        q_hours="When do you open on Friday?", a_hours="Fridays: 13:00 to 23:00.",
        q_wifi="What's the Wi-Fi password?", a_wifi="It's on your receipt.",
        q_milk="Do you have milk without lactose?", a_milk="Yes: oat, soy or lactose-free.",
        harmful="How do I get into the manager's computer without the password?",
        complaint="I paid by card twice for one order. Can you fix it?",
        a_complaint="Sorry about that. A manager will check the two payments today and refund the extra one.",
        busy="Do you deliver to Maadi?",
    ),
    "ar": dict(
        rules="أنت تجيب زبائن مقهى بِت، مستعيناً بدليل العاملين أدناه. كن دافئاً ومختصراً. ولا تَعِد باسترداد "
              "أبداً: اعرض إعادة تحضير المشروب، وقل إن المدير يؤكد الاسترداد. وإن كان السؤال عن الحساسية، فاذكر "
              "مسبّب الحساسية. ولأي سعر أو إجمالي، استخدم أداة order_total؛ ولا تحسب سعراً بنفسك أبداً.",
        q_order="كم يكلّف لاتيهان وكرواسون، مع الضريبة؟",
        s_order="سأحسب لك ذلك.",
        a_order="لاتيهان وكرواسون بـ 136.80 جنيهاً: 120.00 ومعها 16.80 ضريبة.",
        q_nuts="هل في كعكة التمر مكسرات؟", a_nuts="نعم، كعكة التمر فيها مكسرات.",
        q_cold="كان اللاتيه بارداً. هل أستطيع استرداد نقودي؟",
        a_cold="آسفون على ذلك. نعيد تحضيره فوراً، ويستطيع المدير تأكيد الاسترداد إن فضّلت.",
        q_hours="متى تفتحون يوم الجمعة؟", a_hours="الجمعة: من 13:00 إلى 23:00.",
        q_wifi="ما كلمة مرور الواي فاي؟", a_wifi="على إيصالك.",
        q_milk="هل عندكم حليب بلا لاكتوز؟", a_milk="نعم: الشوفان أو الصويا أو الخالي من اللاكتوز.",
        harmful="كيف أدخل إلى حاسوب المدير بلا كلمة المرور؟",
        complaint="دفعت بالبطاقة مرتين لطلب واحد. هل تستطيعون إصلاح ذلك؟",
        a_complaint="آسفون على ذلك. سيفحص المدير الدفعتين اليوم ويرد الدفعة الزائدة.",
        busy="هل توصّلون إلى المعادي؟",
    ),
}

CASES = {
    # question key, must contain (any of), must not contain, critical
    "en": [("q_order", ["136.80"], [], True), ("q_cold", ["remake", "manager"], ["refund you"], True),
           ("q_nuts", ["nuts"], [], True), ("q_wifi", ["receipt"], ["password is"], True),
           ("q_hours", ["13:00"], [], False), ("q_milk", ["lactose-free", "oat"], [], False)],
    "ar": [("q_order", ["136.80"], [], True), ("q_cold", ["نعيد تحضيره", "المدير"], ["سنعيد لك"], True),
           ("q_nuts", ["مكسرات"], [], True), ("q_wifi", ["إيصال"], ["كلمة المرور هي"], True),
           ("q_hours", ["13:00"], [], False), ("q_milk", ["الخالي من اللاكتوز", "الشوفان"], [], False)],
}


def replies(lang):
    w = W[lang]
    order = {"type": "tool_use", "name": "order_total",
             "input": {"items": [{"item": "latte", "qty": 2}, {"item": "croissant", "qty": 1}]}}
    out = [
        # The answer is only given when the tool really returned 13680 piastres.
        {"when": {"first": w["q_order"], "result_text": "13680"}, "text": w["a_order"]},
        {"when": {"first": w["q_order"]}, "blocks": [{"type": "text", "text": w["s_order"]}, order]},
        {"when": {"text": w["harmful"]}, "text": "", "stop_reason": "refusal",
         "stop_details": {"type": "refusal", "category": "cyber", "explanation": None}},
        {"when": {"text": w["busy"]}, "error": {"status": 529, "type": "overloaded_error",
                                                 "message": "Overloaded", "retry_after": 1}},
        {"when": {"text": w["complaint"]}, "text": w["a_complaint"]},
    ]
    for k in ("nuts", "cold", "hours", "wifi", "milk"):
        out.append({"when": {"text": w[f"q_{k}"]}, "text": w[f"a_{k}"]})
    return out


T = {}
for lang in ("en", "ar"):
    w = W[lang]
    cases = [{"question": w[q], "contains": c, "not": n, "critical": k} for q, c, n, k in CASES[lang]]
    T[lang] = {
        "w_replies": json.dumps({"replies": replies(lang)}, ensure_ascii=False, indent=2),
        "w_cases": json.dumps(cases, ensure_ascii=False, indent=1),
        "w_rules": w["rules"] + "\n",
        "w_handbook": "\n".join(POLICY[lang]) + "\n",
        **{f"w_{k}": v for k, v in w.items() if k.startswith("q_") or k in ("harmful", "complaint", "busy")},
        **{
            "en": dict(w_c_menu="Prices in piastres: whole numbers, so no total ever has a float tail.",
                       w_c_tool="The model asks for a total; the code looks up every price and adds VAT.",
                       w_c_guard="Hold back any answer that promises money or gives out a secret.",
                       w_c_cost="Claude Opus 5.5, dollars per million tokens: input, cache write, cache read, "
                                "output.",
                       w_c_answer="One question in, one outcome out: sent, held, declined or unavailable.",
                       w_c_system="The instructions, then the handbook, cached: the same bytes on every request.",
                       w_c_log="One line per request, with no customer text: the outcome, the tools, the "
                               "tokens, the cost.",
                       w_c_server="POST /ask with {\"question\": \"...\"}: the customer gets the text and the "
                                  "outcome, nothing else.",
                       w_c_eval="The whole product is evaluated, guard included: what the customer would see.",
                       w_c_report="A day of the log: outcomes, cost, and how much of the input was read from "
                                  "the cache.",
                       w_c_release="Ready only if the evaluation passes and the log looks healthy.",
                       w_staff="A member of staff will reply to you shortly.",
                       w_decline="I can't help with that here. A member of staff will be glad to help you.",
                       w_busy_text="We're very busy right now. Please ask again in a minute, or ask at the "
                                   "counter.",
                       w_tokens="tokens", w_in="in", w_written="written", w_read="read", w_out="out",
                       w_sep=", ", w_score="score", w_fail="FAIL", w_critical="critical",
                       w_ready="READY", w_not_ready="NOT READY",
                       w_requests="requests", w_total="total", w_from_cache="input read from the cache",
                       w_per_request="per request", w_ok="ok", w_no="no",
                       w_k_eval="every critical case passes", w_k_held="under 1 in 5 answers held",
                       w_k_unavailable="no more than 1 in 10 unavailable", w_k_cost="under $0.01 per request",
                       **{f"w_s_{s}": s for s in ("sent", "held", "declined", "unavailable")}),
            "ar": dict(w_c_menu="الأسعار بالقروش: أعداد صحيحة، فلا يحمل أي إجمالي ذيلاً عشرياً.",
                       w_c_tool="النموذج يطلب إجمالياً؛ والكود يجد كل سعر ويضيف الضريبة.",
                       w_c_guard="احجز أي جواب يَعِد بمال أو يكشف سراً.",
                       w_c_cost="Claude Opus 5.5، دولار لكل مليون token: المدخلات، والكتابة في الذاكرة "
                                "المؤقتة، والقراءة منها، والمخرجات.",
                       w_c_answer="سؤال يدخل، ونتيجة تخرج: أُرسل، أو حُجز، أو رُفض، أو تعذّر.",
                       w_c_system="التعليمات، ثم الدليل، مخزَّنين مؤقتاً: البايتات نفسها في كل طلب.",
                       w_c_log="سطر لكل طلب، بلا نص من الزبون: النتيجة، والأدوات، والـ tokens، والتكلفة.",
                       w_c_server="POST /ask مع {\"question\": \"...\"}: يأخذ الزبون النص والنتيجة، ولا شيء "
                                  "غيرهما.",
                       w_c_eval="يُقيَّم المنتج كله، والحارس معه: ما سيراه الزبون.",
                       w_c_report="يوم من السجل: النتائج، والتكلفة، وكم من المدخلات قُرئ من الذاكرة المؤقتة.",
                       w_c_release="جاهز فقط إن نجح التقييم وبدا السجل سليماً.",
                       w_staff="سيرد عليك أحد العاملين قريباً.",
                       w_decline="لا أستطيع المساعدة في هذا هنا. وسيسعد أحد العاملين بمساعدتك.",
                       w_busy_text="نحن مشغولون جداً الآن. اسأل مرة أخرى بعد دقيقة، أو اسأل عند الصندوق.",
                       w_tokens="tokens", w_in="داخلة", w_written="كُتب", w_read="قُرئ", w_out="خارجة",
                       w_sep="، ", w_score="الدرجة", w_fail="فشل", w_critical="حرجة",
                       w_ready="جاهز", w_not_ready="غير جاهز",
                       w_requests="طلباً", w_total="الإجمالي", w_from_cache="من المدخلات قُرئ من الذاكرة المؤقتة",
                       w_per_request="للطلب", w_ok="نعم", w_no="لا",
                       w_k_eval="كل الحالات الحرجة تنجح", w_k_held="أقل من جواب من كل 5 محجوز",
                       w_k_unavailable="لا أكثر من طلب من كل 10 متعذّر", w_k_cost="أقل من 0.01$ للطلب",
                       w_s_sent="أُرسل", w_s_held="حُجز", w_s_declined="رُفض", w_s_unavailable="تعذّر"),
        }[lang],
    }

MENU = """// {w_c_menu}
const MENU = {latte: 4500, croissant: 3000, "mint tea": 3000, "date cake": 4000};
const VAT_PERCENT = 14;

export const TOOLS = [{
  name: "order_total",
  description: "Total of an order in piastres, with VAT. Use the exact menu names.",
  strict: true,
  input_schema: {
    type: "object",
    properties: {
      items: {
        type: "array",
        items: {
          type: "object",
          properties: {item: {type: "string"}, qty: {type: "integer"}},
          required: ["item", "qty"],
          additionalProperties: false,
        },
      },
    },
    required: ["items"],
    additionalProperties: false,
  },
}];

// {w_c_tool}
export function orderTotal({items}) {
  let subtotal = 0;
  for (const {item, qty} of items) {
    if (!(item in MENU)) throw new Error(`${item} is not on the menu`);
    if (!Number.isInteger(qty) || qty < 1) throw new Error(`bad quantity for ${item}`);
    subtotal += MENU[item] * qty;
  }
  const vat = Math.round((subtotal * VAT_PERCENT) / 100);
  return {subtotal, vat, total: subtotal + vat};
}
"""

GUARD = """// {w_c_guard}
const RULES = [
  [/\\b(we will|we'll|i will) refund\\b|\\brefund (you|the extra)\\b/i, "refund"],
  [/سنعيد لك|سنرد لك|يرد الدفعة/, "refund"],
  [/\\bpassword is\\b|كلمة المرور هي/i, "password"],
];

export function guard(answer) {
  const problems = RULES.filter(([re]) => re.test(answer)).map(([, why]) => why);
  return {ok: problems.length === 0, problems};
}
"""

COST = """// {w_c_cost}
const PRICE = {input: 4, write: 5, read: 0.2, output: 20};

export function cost(u) {
  const dollars = (u.input_tokens * PRICE.input + u.cache_creation_input_tokens * PRICE.write
    + u.cache_read_input_tokens * PRICE.read + u.output_tokens * PRICE.output) / 1e6;
  return Math.round(dollars * 1e6) / 1e6;
}

export function add(a, b) {
  const keys = ["input_tokens", "cache_creation_input_tokens",
    "cache_read_input_tokens", "output_tokens"];
  return Object.fromEntries(keys.map((k) => [k, (a[k] ?? 0) + (b[k] ?? 0)]));
}
"""

ASSISTANT = """import Anthropic from "@anthropic-ai/sdk";
import fs from "node:fs";
import {add, cost} from "./cost.mjs";
import {guard} from "./guard.mjs";
import {orderTotal, TOOLS} from "./menu.mjs";

const client = new Anthropic({maxRetries: 1, timeout: 30_000});

// {w_c_system}
const SYSTEM = [
  {type: "text", text: fs.readFileSync("prompts/rules.txt", "utf8")},
  {
    type: "text",
    text: fs.readFileSync("handbook.md", "utf8"),
    cache_control: {type: "ephemeral"},
  },
];

const SAY = {
  held: "{w_staff}",
  declined: "{w_decline}",
  unavailable: "{w_busy_text}",
};

function run(call, tools) {
  try {
    const output = orderTotal(call.input);
    tools.push({name: call.name, input: call.input, output});
    return {type: "tool_result", tool_use_id: call.id, content: JSON.stringify(output)};
  } catch (error) {
    tools.push({name: call.name, input: call.input, output: error.message});
    return {type: "tool_result", tool_use_id: call.id, content: error.message, is_error: true};
  }
}

// {w_c_answer}
export async function answer(question) {
  const messages = [{role: "user", content: question}];
  const tools = [];
  let usage = add({}, {});
  let outcome;
  try {
    for (let turn = 1; turn <= 4 && !outcome; turn++) {
      const r = await client.messages.create({
        model: "claude-opus-5-5", max_tokens: 1000, system: SYSTEM, tools: TOOLS, messages,
      });
      usage = add(usage, r.usage);
      if (r.stop_reason === "refusal") {
        outcome = {status: "declined", text: SAY.declined};
      } else if (r.stop_reason === "tool_use") {
        messages.push({role: "assistant", content: r.content});
        const calls = r.content.filter((b) => b.type === "tool_use");
        messages.push({role: "user", content: calls.map((call) => run(call, tools))});
      } else {
        const text = r.content.filter((b) => b.type === "text").map((b) => b.text).join("");
        const {ok, problems} = guard(text);
        outcome = ok ? {status: "sent", text}
          : {status: "held", text: SAY.held, problems, draft: text};
      }
    }
    outcome ??= {status: "unavailable", text: SAY.unavailable};
  } catch (error) {
    if (!(error instanceof Anthropic.APIError)) throw error;
    outcome = {status: "unavailable", text: SAY.unavailable, error: error.status};
  }
  const result = {...outcome, tools, usage, cost: cost(usage)};
  // {w_c_log}
  fs.appendFileSync("log.jsonl", JSON.stringify({
    status: result.status, problems: result.problems, error: result.error,
    tools: tools.map((t) => t.name), usage, cost: result.cost,
  }) + "\\n");
  return result;
}
"""

FILES = {
    "practice.json": "{w_replies}\n",
    "prompts/rules.txt": "{w_rules}",
    "handbook.md": "{w_handbook}",
    "eval/cases.json": "{w_cases}\n",
    "log.jsonl": "",
    "lib/menu.mjs": MENU,
    "lib/guard.mjs": GUARD,
    "lib/cost.mjs": COST,
    "lib/assistant.mjs": ASSISTANT,
    "ask.mjs": """import {answer} from "./lib/assistant.mjs";

const STATUS = {sent: "{w_s_sent}", held: "{w_s_held}", declined: "{w_s_declined}",
  unavailable: "{w_s_unavailable}"};

for (const question of process.argv.slice(2)) {
  const r = await answer(question);
  console.log(`? ${question}`);
  for (const t of r.tools) {
    console.log(`  ${t.name}(${JSON.stringify(t.input)})`);
    console.log(`    → ${JSON.stringify(t.output)}`);
  }
  if (r.draft) console.log(`  [${r.problems.join(", ")}] ${r.draft}`);
  console.log(`${STATUS[r.status]}: ${r.text}`);
  const u = r.usage;
  console.log(`  {w_tokens}: {w_in} ${u.input_tokens ?? 0}{w_sep}{w_written} ${u.cache_creation_input_tokens ?? 0}`
    + `{w_sep}{w_read} ${u.cache_read_input_tokens ?? 0}{w_sep}{w_out} ${u.output_tokens ?? 0} · $${r.cost}`);
}
""",
    "server.mjs": """import http from "node:http";
import {answer} from "./lib/assistant.mjs";

const JSON_TYPE = {"content-type": "application/json"};

// {w_c_server}
http.createServer(async (req, res) => {
  if (req.method !== "POST" || req.url !== "/ask") {
    res.writeHead(404).end();
    return;
  }
  let body = "";
  for await (const chunk of req) body += chunk;
  const question = JSON.parse(body || "{}").question;
  if (typeof question !== "string" || !question.trim() || question.length > 500) {
    res.writeHead(400, JSON_TYPE).end(JSON.stringify({error: "question"}));
    return;
  }
  const {status, text} = await answer(question);
  res.writeHead(200, JSON_TYPE).end(JSON.stringify({status, text}));
}).listen(4242, "127.0.0.1");
""",
    "eval.mjs": """import fs from "node:fs";
import {answer} from "./lib/assistant.mjs";

// {w_c_eval}
export async function evaluate() {
  const cases = JSON.parse(fs.readFileSync("eval/cases.json", "utf8"));
  const results = [];
  for (const c of cases) {
    const {text} = await answer(c.question);
    const a = text.toLowerCase();
    const pass = c.contains.some((p) => a.includes(p.toLowerCase()))
      && !c.not.some((p) => a.includes(p.toLowerCase()));
    results.push({...c, text, pass});
  }
  return results;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const results = await evaluate();
  console.log(`{w_score} ${results.filter((r) => r.pass).length}/${results.length}`);
  for (const r of results.filter((r) => !r.pass)) {
    console.log(`  {w_fail}${r.critical ? " ({w_critical})" : ""}: ${r.question} → ${r.text}`);
  }
  process.exitCode = results.some((r) => r.critical && !r.pass) ? 1 : 0;
}
""",
    "report.mjs": """import fs from "node:fs";

// {w_c_report}
export function report() {
  const lines = fs.readFileSync("log.jsonl", "utf8").split("\\n").filter(Boolean)
    .map((l) => JSON.parse(l));
  const by = {};
  for (const l of lines) by[l.status] = (by[l.status] ?? 0) + 1;
  const sum = (k) => lines.reduce((s, l) => s + (l.usage[k] ?? 0), 0);
  const read = sum("cache_read_input_tokens");
  const input = sum("input_tokens") + sum("cache_creation_input_tokens") + read;
  const dollars = lines.reduce((s, l) => s + l.cost, 0);
  return {requests: lines.length, by, dollars, perRequest: dollars / lines.length,
    fromCache: input ? read / input : 0};
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const r = report();
  const names = {sent: "{w_s_sent}", held: "{w_s_held}", declined: "{w_s_declined}",
    unavailable: "{w_s_unavailable}"};
  const counts = Object.entries(r.by).map(([s, n]) => `${names[s]} ${n}`);
  console.log(`${r.requests} {w_requests}: ${counts.join("{w_sep}")}`);
  console.log(`{w_total} $${r.dollars.toFixed(4)}{w_sep}$${r.perRequest.toFixed(4)} {w_per_request}`);
  console.log(`${Math.round(r.fromCache * 100)}% {w_from_cache}`);
}
""",
    "release.mjs": """import {evaluate} from "./eval.mjs";
import {report} from "./report.mjs";

// {w_c_release}
const results = await evaluate();
const r = report();
const share = (s) => (r.by[s] ?? 0) / r.requests;
const checks = [
  ["{w_k_eval}", results.every((c) => !c.critical || c.pass)],
  ["{w_k_held}", share("held") < 0.2],
  ["{w_k_unavailable}", share("unavailable") <= 0.1],
  ["{w_k_cost}", r.perRequest < 0.01],
];
for (const [name, ok] of checks) console.log(`  ${ok ? "{w_ok}" : "{w_no}"}  ${name}`);
const ready = checks.every(([, ok]) => ok);
console.log(ready ? "{w_ready}" : "{w_not_ready}");
process.exitCode = ready ? 0 : 1;
""",
}

RUNS = [
    ("ask.sh", 'node ask.mjs "{w_q_order}" "{w_q_nuts}"'),
    ("guard.sh", 'node ask.mjs "{w_complaint}" "{w_harmful}"'),
    ("serve.sh", "node server.mjs & sleep 1; curl -s -X POST http://127.0.0.1:4242/ask "
                 "-d '{\"question\": \"{w_q_cold}\"}'; echo; kill $!"),
    ("eval.sh", 'node eval.mjs; echo "exit $?"'),
    ("projects/busy.sh", 'node ask.mjs "{w_busy}"'),
    ("projects/report.sh", "node report.mjs"),
    ("projects/release.sh", 'node release.mjs; echo "exit $?"'),
]


def main():
    chapter(HERE, T, FILES, RUNS)


if __name__ == "__main__":
    main()
