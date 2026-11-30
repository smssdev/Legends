"""Writes and runs the examples of Book 8, chapter "Cost, Speed and Caching", in English and Arabic: a long,
stable system prompt cached once and read back by later requests, a timestamp at its top that silently breaks
the cache on every request, the same timestamp moved after the cached part, and ten requests priced three ways.
Then a cost line for every request, a check that finds what changed between two prefixes, and a plan that sends
what can wait to the Batches API at half price.
Token counts and caching come from the practice server's accounting; the prices are the published ones.
Run: python3 make.py   (needs Node 22; B8_LANG=en runs one edition)
"""
import json
import sys
from pathlib import Path

HERE = Path(__file__).parent
sys.path.insert(0, str(HERE.parent))
from kit import chapter  # noqa: E402

POLICY = {
    "en": [f"Rule {i}: " + s for i, s in enumerate([
        "Greet every customer within ten seconds of arrival, with eye contact.",
        "Offer the menu in Arabic and English; never assume which one a customer reads.",
        "Ask about allergies before recommending any food item.",
        "Explain that the date cake contains nuts whenever it is ordered.",
        "Remake any drink a customer is unhappy with, at once and without discussion.",
        "Offer oat, soy or lactose-free milk when a customer asks about milk.",
        "Keep the queue under eight people; open a second till when it grows.",
        "Never promise a refund in writing; a manager confirms every refund.",
        "Answer questions about opening hours from the posted schedule only.",
        "Do not discuss other customers, even when asked by name.",
        "Record every complaint in the log the same day, with the time.",
        "Offer the loyalty card to every customer who pays, once per visit.",
    ] * 6, 1)],
    "ar": [f"القاعدة {i}: " + s for i, s in enumerate([
        "رحّب بكل زبون خلال عشر ثوانٍ من وصوله، مع النظر إليه.",
        "قدّم القائمة بالعربية والإنجليزية؛ ولا تفترض أيهما يقرأ الزبون.",
        "اسأل عن الحساسية قبل أن تقترح أي صنف من الطعام.",
        "اشرح أن كعكة التمر فيها مكسرات كلما طُلبت.",
        "أعد تحضير أي مشروب لا يرضى عنه الزبون، فوراً وبلا نقاش.",
        "اعرض حليب الشوفان أو الصويا أو الخالي من اللاكتوز حين يسأل الزبون عن الحليب.",
        "أبقِ الطابور أقل من ثمانية أشخاص؛ وافتح صندوقاً ثانياً حين يطول.",
        "لا تَعِد باسترداد كتابةً أبداً؛ فالمدير يؤكد كل استرداد.",
        "أجب عن أسئلة المواعيد من الجدول المعلن فقط.",
        "لا تتحدث عن زبائن آخرين، حتى إن سُئلت عنهم بالاسم.",
        "سجّل كل شكوى في السجل في اليوم نفسه، مع الوقت.",
        "اعرض بطاقة الولاء على كل زبون يدفع، مرة في كل زيارة.",
    ] * 6, 1)],
}

W = {
    "en": dict(q="Can I promise this customer a refund?",
               a="No: refunds are never promised in writing. Tell the customer a manager will confirm it today."),
    "ar": dict(q="هل أستطيع أن أعِد هذا الزبون باسترداد؟",
               a="لا: لا يُوعد بالاسترداد كتابةً أبداً. قل للزبون إن المدير سيؤكده اليوم."),
}

T = {}
for lang in ("en", "ar"):
    w = W[lang]
    T[lang] = {
        "w_replies": json.dumps({"replies": [{"when": w["q"], "text": w["a"]}]}, ensure_ascii=False, indent=2),
        "w_policy": json.dumps("\n".join(POLICY[lang]), ensure_ascii=False),
        "w_q": w["q"],
        **{
            "en": dict(w_c_prices="Claude Opus 5.5, dollars per million tokens: input, 5-minute cache write "
                                  "(1.25x), cache read, output.",
                       w_c_ask="Ask with the staff handbook as a cached system prompt.",
                       w_c_stamp="A timestamp at the top of the system prompt: every prefix is new.",
                       w_c_fixed="The same timestamp, after the cached part.",
                       w_c_compare="Ten requests, three ways: no caching, caching, caching broken by a timestamp.",
                       w_c_log="One line per request: tokens by kind, and dollars.",
                       w_c_diff="Two requests that should share a prefix: where do they first differ?",
                       w_c_batch="Requests that can wait a day go to the Batches API, at half the price.",
                       w_request="request", w_sep=", ", w_written="written", w_read="read", w_new="new",
                       w_none="no caching", w_cached="cached", w_broken="cache broken by a timestamp",
                       w_same="identical up to", w_differs="first difference at character",
                       w_now="now", w_batch_label="batch", w_saving="saving"),
            "ar": dict(w_c_prices="Claude Opus 5.5، دولار لكل مليون token: المدخلات، والكتابة في الذاكرة المؤقتة "
                                  "لخمس دقائق (1.25 ضعف)، والقراءة منها، والمخرجات.",
                       w_c_ask="اسأل ودليل العاملين أمر نظام مخزَّن مؤقتاً.",
                       w_c_stamp="طابع زمني في أعلى أمر النظام: كل بادئة جديدة.",
                       w_c_fixed="الطابع الزمني نفسه، بعد الجزء المخزَّن.",
                       w_c_compare="عشرة طلبات، بثلاث طرق: بلا تخزين مؤقت، وبه، وبه مكسوراً بطابع زمني.",
                       w_c_log="سطر لكل طلب: الـ tokens حسب النوع، والدولارات.",
                       w_c_diff="طلبان يجب أن يتشاركا بادئة: أين يختلفان أول مرة؟",
                       w_c_batch="الطلبات التي تستطيع الانتظار يوماً تذهب إلى واجهة Batches، بنصف السعر.",
                       w_request="الطلب", w_sep="، ", w_written="كُتب", w_read="قُرئ", w_new="جديد",
                       w_none="بلا تخزين مؤقت", w_cached="مخزَّن مؤقتاً", w_broken="تخزين مكسور بطابع زمني",
                       w_same="متطابقان حتى", w_differs="أول اختلاف عند الحرف",
                       w_now="الآن", w_batch_label="دفعة", w_saving="التوفير"),
        }[lang],
    }

LIB = """import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic();
export const HANDBOOK = {w_policy};

// {w_c_prices}
const P = {input: 4, write: 5, read: 0.2, output: 20};
export function dollars(u) {
  const t = u.input_tokens * P.input + (u.cache_creation_input_tokens ?? 0) * P.write +
    (u.cache_read_input_tokens ?? 0) * P.read + u.output_tokens * P.output;
  return t / 1_000_000;
}

// {w_c_ask}
export async function ask(question, {system = HANDBOOK, after = "", cache = true} = {}) {
  const blocks = [{type: "text", text: system, ...(cache ? {cache_control: {type: "ephemeral"}} : {})}];
  if (after) blocks.push({type: "text", text: after});
  const r = await client.messages.create({
    model: "claude-opus-5-5",
    max_tokens: 500,
    system: blocks,
    messages: [{role: "user", content: question}],
  });
  return r.usage;
}

export function line(i, u) {
  return `{w_request} ${i}: {w_written} ${u.cache_creation_input_tokens}{w_sep}{w_read} ${u.cache_read_input_tokens}` +
    `{w_sep}{w_new} ${u.input_tokens}{w_sep}$${dollars(u).toFixed(5)}`;
}
"""

FILES = {
    "practice.json": "{w_replies}\n",
    "lib/cost.mjs": LIB,
    "cache.mjs": """import {ask, line} from "./lib/cost.mjs";

for (let i = 1; i <= 3; i++) console.log(line(i, await ask("{w_q}")));
""",
    "stamp.mjs": """import {ask, HANDBOOK, line} from "./lib/cost.mjs";

// {w_c_stamp}
for (let i = 1; i <= 3; i++) {
  const system = `Now: ${new Date().toISOString()}\\n${HANDBOOK}`;
  console.log(line(i, await ask("{w_q}", {system})));
  await new Promise((r) => setTimeout(r, 5));
}
""",
    "fixed.mjs": """import {ask, line} from "./lib/cost.mjs";

// {w_c_fixed}
for (let i = 1; i <= 3; i++) {
  const after = `Now: ${new Date().toISOString()}`;
  console.log(line(i, await ask("{w_q}", {after})));
  await new Promise((r) => setTimeout(r, 5));
}
""",
    "compare.mjs": """import {ask, dollars, HANDBOOK} from "./lib/cost.mjs";

// {w_c_compare}
async function ten(options) {
  let total = 0;
  for (let i = 0; i < 10; i++) total += dollars(await ask("{w_q}", options()));
  return total;
}
const none = await ten(() => ({cache: false}));
const cached = await ten(() => ({}));
const broken = await ten(() => ({system: `Now: ${process.hrtime.bigint()}\\n${HANDBOOK}`}));
for (const [name, total] of [["{w_none}", none], ["{w_cached}", cached], ["{w_broken}", broken]]) {
  console.log(`${name.padEnd(30)} $${total.toFixed(4)}  (${((total / none) * 100).toFixed(0)}%)`);
}
""",
    # Projects
    "log.mjs": """import {ask, dollars} from "./lib/cost.mjs";

// {w_c_log}
for (let i = 1; i <= 3; i++) {
  const u = await ask("{w_q}");
  console.log(JSON.stringify({request: i, input: u.input_tokens, written: u.cache_creation_input_tokens,
    read: u.cache_read_input_tokens, output: u.output_tokens, usd: Number(dollars(u).toFixed(5))}));
}
""",
    "diff.mjs": """import {HANDBOOK} from "./lib/cost.mjs";

// {w_c_diff}
export function firstDifference(a, b) {
  const x = JSON.stringify(a);
  const y = JSON.stringify(b);
  let i = 0;
  while (i < x.length && x[i] === y[i]) i++;
  return i === x.length && i === y.length ? null : {at: i, a: x.slice(i, i + 30), b: y.slice(i, i + 30)};
}

const one = [{type: "text", text: `Now: 2026-11-30T09:00:00.001Z\\n${HANDBOOK}`}];
const two = [{type: "text", text: `Now: 2026-11-30T09:00:00.007Z\\n${HANDBOOK}`}];
const d = firstDifference(one, two);
console.log(d ? `{w_differs} ${d.at}:\\n  ${d.a}\\n  ${d.b}` : "{w_same} the end");
""",
    "batch.mjs": """// {w_c_batch}
const P = {input: 4, output: 20};
const jobs = [
  {name: "customer chat", per_day: 2000, input: 1500, output: 200, can_wait: false},
  {name: "nightly ticket summaries", per_day: 600, input: 3000, output: 300, can_wait: true},
  {name: "menu translations", per_day: 50, input: 800, output: 800, can_wait: true},
  {name: "review of complaints", per_day: 20, input: 20000, output: 1500, can_wait: true},
];
let now = 0;
let planned = 0;
for (const j of jobs) {
  const cost = (j.per_day * (j.input * P.input + j.output * P.output)) / 1_000_000;
  const with_batch = j.can_wait ? cost / 2 : cost;
  now += cost;
  planned += with_batch;
  console.log(`${j.name.padEnd(30)} $${cost.toFixed(2).padStart(6)}/day  ->  $${with_batch.toFixed(2).padStart(6)} ${j.can_wait ? "({w_batch_label})" : ""}`);
}
console.log(`{w_now} $${now.toFixed(2)}/day, {w_batch_label} $${planned.toFixed(2)}/day, {w_saving} $${((now - planned) * 30).toFixed(0)}/month`);
""",
}

RUNS = [
    ("cache.sh", "node cache.mjs"),
    ("stamp.sh", "node stamp.mjs"),
    ("fixed.sh", "node fixed.mjs"),
    ("compare.sh", "node compare.mjs"),
    ("projects/log.sh", "node log.mjs"),
    ("projects/diff.sh", "node diff.mjs"),
    ("projects/batch.sh", "node batch.mjs"),
]


def main():
    chapter(HERE, T, FILES, RUNS)


if __name__ == "__main__":
    main()
