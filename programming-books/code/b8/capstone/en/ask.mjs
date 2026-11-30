import {answer} from "./lib/assistant.mjs";

const STATUS = {sent: "sent", held: "held", declined: "declined",
  unavailable: "unavailable"};

for (const question of process.argv.slice(2)) {
  const r = await answer(question);
  console.log(`? ${question}`);
  for (const t of r.tools) {
    console.log(`  ${t.name}(${JSON.stringify(t.input)})`);
    console.log(`    → ${JSON.stringify(t.output)}`);
  }
  if (r.draft) console.log(`  [${r.problems.join(", ")}] ${r.draft}`);
  console.log(`${STATUS[r.status]}: ${r.text}`);
  const u = r.usage;
  console.log(`  tokens: in ${u.input_tokens ?? 0}, written ${u.cache_creation_input_tokens ?? 0}`
    + `, read ${u.cache_read_input_tokens ?? 0}, out ${u.output_tokens ?? 0} · $${r.cost}`);
}
