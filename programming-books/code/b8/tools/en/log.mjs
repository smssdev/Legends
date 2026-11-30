import fs from "node:fs";
import {ask} from "./lib/loop.mjs";

// Every tool call, its input and its result, one line each.
fs.rmSync("tools.log", {force: true});
const log = (call, output) =>
  fs.appendFileSync("tools.log", JSON.stringify({tool: call.name, input: call.input, output}) + "\n");
await ask("What do two lattes and a croissant cost, with VAT?", {log});
await ask("How much is a cappuccino?", {log});
console.log(fs.readFileSync("tools.log", "utf8").trim());
