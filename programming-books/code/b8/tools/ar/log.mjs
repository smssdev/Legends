import fs from "node:fs";
import {ask} from "./lib/loop.mjs";

// كل استدعاء أداة، ومدخلاته ونتيجته، سطر لكل منها.
fs.rmSync("tools.log", {force: true});
const log = (call, output) =>
  fs.appendFileSync("tools.log", JSON.stringify({tool: call.name, input: call.input, output}) + "\n");
await ask("كم يكلّف لاتيهان وكرواسون، مع الضريبة؟", {log});
await ask("كم سعر الكابتشينو؟", {log});
console.log(fs.readFileSync("tools.log", "utf8").trim());
