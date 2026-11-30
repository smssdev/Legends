import fs from "node:fs";

// افحص مسودة الوكيل مقابل كميات حُسبت بشكل مستقل.
// The quantities the manager works out by hand for this stock and
// forecast.
const expected = {beans_kg: 10, milk_l: 25, croissants: 34};
const {items} = JSON.parse(fs.readFileSync("drafts/zamalek-tomorrow.json", "utf8"));
for (const k of new Set([...Object.keys(expected), ...Object.keys(items)])) {
  const ok = expected[k] === items[k];
  const row = `${k.padEnd(11)} باليد ${String(expected[k] ?? "-").padStart(3)}  المسودة ${String(items[k] ?? "-").padStart(3)}`;
  console.log(`${row}  ${ok ? "تطابق" : "تختلف"}`);
}
console.log(`50 * 1.1 = ${50 * 1.1}; Math.ceil(50 * 1.1) = ${Math.ceil(50 * 1.1)}; Math.ceil(50 * 110 / 100) = ${Math.ceil(50 * 110 / 100)}`);
