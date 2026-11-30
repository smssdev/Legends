import Anthropic from "@anthropic-ai/sdk";
import {RUN, TOOLS} from "./tools.mjs";

const client = new Anthropic();

// Ask; while Claude calls tools, run them and send every result back in
// one message.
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
