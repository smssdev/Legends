// الطلبات التي تستطيع الانتظار يوماً تذهب إلى واجهة Batches، بنصف السعر.
const P = {input: 4, output: 20};
const jobs = [
  {name: "customer chat", per_day: 2000, input: 1500, output: 200, can_wait: false},
  {name: "nightly ticket summaries", per_day: 600, input: 3000, output: 300, can_wait: true},
  {name: "menu translations", per_day: 50, input: 800, output: 800, can_wait: true},
  {name: "review of complaints", per_day: 20, input: 20000, output: 1500, can_wait: true},
];
let now = 0;
let planned = 0;
for (const j of jobs) {
  const cost = (j.per_day * (j.input * P.input + j.output * P.output)) / 1_000_000;
  const with_batch = j.can_wait ? cost / 2 : cost;
  now += cost;
  planned += with_batch;
  console.log(`${j.name.padEnd(30)} $${cost.toFixed(2).padStart(6)}/day  ->  $${with_batch.toFixed(2).padStart(6)} ${j.can_wait ? "(دفعة)" : ""}`);
}
console.log(`الآن $${now.toFixed(2)}/day, دفعة $${planned.toFixed(2)}/day, التوفير $${((now - planned) * 30).toFixed(0)}/month`);
