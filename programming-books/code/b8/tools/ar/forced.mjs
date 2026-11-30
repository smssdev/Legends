import Anthropic from "@anthropic-ai/sdk";
import {TOOLS} from "./lib/tools.mjs";

const client = new Anthropic();

// إجبار النموذج على أداة ترفضه النماذج الحالية.
try {
  await client.messages.create({
    model: "claude-opus-5-5",
    max_tokens: 500,
    tools: TOOLS,
    tool_choice: {type: "tool", name: "get_price"},
    messages: [{role: "user", content: "كم يكلّف لاتيهان وكرواسون، مع الضريبة؟"}],
  });
} catch (error) {
  console.log(`${error.status} ${error.constructor.name}\n  ${error.error?.error?.message}`);
}
