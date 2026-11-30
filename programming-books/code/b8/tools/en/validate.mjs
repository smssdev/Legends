import {TOOLS} from "./lib/tools.mjs";

// Check a tool's input against its schema before running it.
export function validate(schema, value, path = "input") {
  const problems = [];
  const types = [schema.type].flat();
  const type = value === null ? "null" : Array.isArray(value) ? "array"
    : Number.isInteger(value) && types.includes("integer") ? "integer" : typeof value;
  if (!types.includes(type) && !(type === "integer" && types.includes("number"))) {
    return [`${path}: expected ${types.join(" or ")}, got ${type}`];
  }
  if (type === "object") {
    for (const key of schema.required ?? []) if (!(key in value)) problems.push(`${path}.${key}: missing`);
    for (const [key, v] of Object.entries(value)) {
      if (!schema.properties?.[key]) problems.push(`${path}.${key}: not allowed`);
      else problems.push(...validate(schema.properties[key], v, `${path}.${key}`));
    }
  }
  if (type === "array") value.forEach((v, i) => problems.push(...validate(schema.items, v, `${path}[${i}]`)));
  return problems;
}

const total = TOOLS.find((t) => t.name === "order_total").input_schema;
for (const input of [
  {lines: [{price: 45, qty: 2}], vat_rate: 0.14},
  {lines: [{price: "45", qty: 2}], vat_rate: 0.14},
  {lines: [{price: 45, qty: 2.5}]},
]) {
  const problems = validate(total, input);
  console.log(`${problems.length ? "invalid" : "valid"}  ${JSON.stringify(input)}`);
  problems.forEach((p) => console.log(`    ${p}`));
}
