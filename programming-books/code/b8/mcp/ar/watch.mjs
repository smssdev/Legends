import readline from "node:readline";

// أحداث Claude Code، سطر لكل حدث.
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
    console.log(`  الأدوار: ${event.num_turns}، رُفض: ${denied}، ` +
      `التكلفة: $${event.total_cost_usd.toFixed(4)}، ${event.subtype}`);
  }
}
