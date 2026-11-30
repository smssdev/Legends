import Anthropic from "@anthropic-ai/sdk";
import {TOOLS} from "./lib/tools.mjs";

const client = new Anthropic();

// Forcing a tool is refused by current models.
try {
  await client.messages.create({
    model: "claude-opus-5-5",
    max_tokens: 500,
    tools: TOOLS,
    tool_choice: {type: "tool", name: "get_price"},
    messages: [{role: "user", content: "What do two lattes and a croissant cost, with VAT?"}],
  });
} catch (error) {
  console.log(`${error.status} ${error.constructor.name}\n  ${error.error?.error?.message}`);
}
