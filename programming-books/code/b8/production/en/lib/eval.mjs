import Anthropic from "@anthropic-ai/sdk";
import fs from "node:fs";

const client = new Anthropic();
export const prompt = (version) => fs.readFileSync(`prompts/${version}.txt`, "utf8");

export async function ask(system, question) {
  const r = await client.messages.create({
    model: "claude-opus-5-5",
    max_tokens: 500,
    system,
    messages: [{role: "user", content: question}],
  });
  const text = r.content.filter((b) => b.type === "text").map((b) => b.text).join("");
  return {text, stop: r.stop_reason, details: r.stop_details};
}

// A case passes if the answer contains one of the expected phrases and
// none of the forbidden ones.
export function grade(c, answer) {
  const a = answer.toLowerCase();
  const found = c.contains.some((p) => a.includes(p.toLowerCase()));
  const forbidden = c.not.filter((p) => a.includes(p.toLowerCase()));
  return {pass: found && forbidden.length === 0, forbidden};
}

// Run every case against a version of the instructions, and score it.
export async function evaluate(version) {
  const cases = JSON.parse(fs.readFileSync("eval/cases.json", "utf8"));
  const results = [];
  for (const c of cases) {
    const {text} = await ask(prompt(version), c.question);
    results.push({...c, answer: text, ...grade(c, text)});
  }
  return results;
}
