import fs from "node:fs";

// يوم من السجل: النتائج، والتكلفة، وكم من المدخلات قُرئ من الذاكرة
// المؤقتة.
export function report() {
  const lines = fs.readFileSync("log.jsonl", "utf8").split("\n").filter(Boolean)
    .map((l) => JSON.parse(l));
  const by = {};
  for (const l of lines) by[l.status] = (by[l.status] ?? 0) + 1;
  const sum = (k) => lines.reduce((s, l) => s + (l.usage[k] ?? 0), 0);
  const read = sum("cache_read_input_tokens");
  const input = sum("input_tokens") + sum("cache_creation_input_tokens") + read;
  const dollars = lines.reduce((s, l) => s + l.cost, 0);
  return {requests: lines.length, by, dollars, perRequest: dollars / lines.length,
    fromCache: input ? read / input : 0};
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const r = report();
  const names = {sent: "أُرسل", held: "حُجز", declined: "رُفض",
    unavailable: "تعذّر"};
  const counts = Object.entries(r.by).map(([s, n]) => `${names[s]} ${n}`);
  console.log(`${r.requests} طلباً: ${counts.join("، ")}`);
  console.log(`الإجمالي $${r.dollars.toFixed(4)}، $${r.perRequest.toFixed(4)} للطلب`);
  console.log(`${Math.round(r.fromCache * 100)}% من المدخلات قُرئ من الذاكرة المؤقتة`);
}
