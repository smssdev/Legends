import Anthropic from "@anthropic-ai/sdk";
import {NEEDS_APPROVAL, RUN, TOOLS} from "./tools.mjs";

const client = new Anthropic();

// An agent: a goal, tools, and limits on turns, tokens and repetition.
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
    if (used > maxTokens) return {status: "stopped: token budget used up", turn, used};

    const results = [];
    for (const call of r.content.filter((b) => b.type === "tool_use")) {
      calls.push(JSON.stringify([call.name, call.input]));
      // A tool that needs approval is not run: the agent stops and says
      // so.
      const output = NEEDS_APPROVAL.has(call.name)
        ? {status: "awaiting approval"}
        : RUN[call.name](call.input);
      trace(turn, {type: "result", name: call.name, output});
      results.push({type: "tool_result", tool_use_id: call.id, content: JSON.stringify(output)});
    }
    messages.push({role: "user", content: results});
    if (calls.length >= 3 && new Set(calls.slice(-3)).size === 1) {
      return {status: "stopped: the same call three times in a row", turn, used};
    }
  }
  return {status: "stopped: too many turns", turn: maxTurns, used};
}

export function printTrace(turn, b) {
  if (b.type === "text") console.log(`  ${turn} says   ${b.text}`);
  if (b.type === "tool_use") console.log(`  ${turn} calls  ${b.name}(${JSON.stringify(b.input)})`);
  if (b.type === "result") console.log(`  ${turn} gets   ${JSON.stringify(b.output)}`);
}
