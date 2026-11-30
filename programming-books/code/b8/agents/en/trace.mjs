import fs from "node:fs";
import {runAgent} from "./lib/agent.mjs";

fs.rmSync("trace.jsonl", {force: true});
const trace = (turn, b) => fs.appendFileSync("trace.jsonl", JSON.stringify({turn, ...b}) + "\n");
await runAgent("Prepare tomorrow's supplier order for the Zamalek branch, and submit it.", {trace});
const lines = fs.readFileSync("trace.jsonl", "utf8").trim().split("\n").map((l) => JSON.parse(l));
for (const l of lines.filter((l) => l.type === "tool_use")) console.log(`${l.turn} ${l.name}`);
console.log(`${lines.length} events`);
