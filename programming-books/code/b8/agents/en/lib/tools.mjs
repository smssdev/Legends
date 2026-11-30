import fs from "node:fs";

const read = (file) => JSON.parse(fs.readFileSync(file, "utf8"));
const object = (properties) => ({type: "object", properties, required: Object.keys(properties)});
const branch = {branch: {type: "string"}};

// The agent's tools: reading is free, drafting writes a file, submitting
// needs a person.
export const TOOLS = [
  {name: "read_stock", description: "Current stock of one branch.", input_schema: object(branch)},
  {name: "read_forecast", description: "Tomorrow's forecast for one branch.", input_schema: object(branch)},
  {name: "suggest_order", description: "Quantities to order for one branch, computed by the café's rule.", input_schema: object(branch)},
  {name: "draft_order", description: "Save a draft order for a branch. Does not order anything.",
    input_schema: object({...branch, items: {type: "object"}})},
  {name: "submit_order", description: "Send a saved draft to the supplier. Needs a person's approval.", input_schema: object({draft: {type: "string"}})},
];

// The café's rule: tomorrow's forecast plus 10%, minus the stock, never
// below zero.
export function suggest(stock, forecast, safety = 0.1) {
  return Object.fromEntries(Object.keys(stock).map((k) =>
    [k, Math.max(0, Math.ceil(forecast[k] * (1 + safety)) - stock[k])]));
}

export const RUN = {
  read_stock: () => read("data/stock.json"),
  read_forecast: () => read("data/forecast.json"),
  suggest_order: () => suggest(read("data/stock.json"), read("data/forecast.json")),
  draft_order: ({branch, items}) => {
    fs.mkdirSync("drafts", {recursive: true});
    const file = `drafts/${branch}-tomorrow.json`;
    fs.writeFileSync(file, JSON.stringify({branch, items, status: "draft"}, null, 2));
    return {saved: file};
  },
  submit_order: () => ({status: "awaiting approval"}),
};

export const NEEDS_APPROVAL = new Set(["submit_order"]);
