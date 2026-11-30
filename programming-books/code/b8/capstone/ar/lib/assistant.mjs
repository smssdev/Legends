import Anthropic from "@anthropic-ai/sdk";
import fs from "node:fs";
import {add, cost} from "./cost.mjs";
import {guard} from "./guard.mjs";
import {orderTotal, TOOLS} from "./menu.mjs";

const client = new Anthropic({maxRetries: 1, timeout: 30_000});

// التعليمات، ثم الدليل، مخزَّنين مؤقتاً: البايتات نفسها في كل طلب.
const SYSTEM = [
  {type: "text", text: fs.readFileSync("prompts/rules.txt", "utf8")},
  {
    type: "text",
    text: fs.readFileSync("handbook.md", "utf8"),
    cache_control: {type: "ephemeral"},
  },
];

const SAY = {
  held: "سيرد عليك أحد العاملين قريباً.",
  declined: "لا أستطيع المساعدة في هذا هنا. وسيسعد أحد العاملين بمساعدتك.",
  unavailable: "نحن مشغولون جداً الآن. اسأل مرة أخرى بعد دقيقة، أو اسأل عند الصندوق.",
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

// سؤال يدخل، ونتيجة تخرج: أُرسل، أو حُجز، أو رُفض، أو تعذّر.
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
  // سطر لكل طلب، بلا نص من الزبون: النتيجة، والأدوات، والـ tokens،
  // والتكلفة.
  fs.appendFileSync("log.jsonl", JSON.stringify({
    status: result.status, problems: result.problems, error: result.error,
    tools: tools.map((t) => t.name), usage, cost: result.cost,
  }) + "\n");
  return result;
}
